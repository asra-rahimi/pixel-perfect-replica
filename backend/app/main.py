"""AutoTech API. Run from the backend folder:  python -m uvicorn app.main:app --port 8000"""
import json
import sqlite3
import time
import uuid
from contextlib import asynccontextmanager

from pydantic import ValidationError
from starlette.applications import Starlette
from starlette.exceptions import HTTPException
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from . import catalog, config, db, schemas, security

PAGE = 12
MAX_PHOTO = 3 * 1024 * 1024
_failed_logins: dict[str, list[float]] = {}


def fail(status: int, message: str, **extra):
    return JSONResponse({"ok": False, "error": message, **extra}, status)


async def body(request: Request, model):
    raw = b""
    async for chunk in request.stream():
        raw += chunk
        if len(raw) > 64_000:
            raise HTTPException(413, "درخواست بیش از حد بزرگ است.")
    return model.model_validate_json(raw or b"{}")


def current_user(request: Request, admin: bool = False) -> dict:
    user = security.user_from_token(request.headers.get("authorization"))
    if not user:
        raise HTTPException(401, "ابتدا وارد حساب شوید.")
    if admin and not user["is_admin"]:
        raise HTTPException(403, "دسترسی ندارید.")
    return user


# ---------- catalogue ----------
def cached(data) -> Response:
    return JSONResponse(data, headers={"Cache-Control": "public, max-age=300"})


def get_catalog(request):
    return cached(catalog.catalog())


def get_car(request):
    found = catalog.car(request.path_params["slug"])
    return cached(found) if found else fail(404, "خودرو پیدا نشد.")


# ---------- accounts ----------
def session(user_id: str, status: int = 200):
    return JSONResponse({"ok": True, "token": security.make_token(user_id)}, status)


async def register(request):
    data = await body(request, schemas.Register)
    user_id = str(uuid.uuid4())
    try:
        with db.connect() as con:
            con.execute("insert into users(id,email,password,full_name,phone) values(?,?,?,?,?)",
                        (user_id, data.email, security.hash_password(data.password), data.full_name, data.phone))
    except sqlite3.IntegrityError:
        return fail(409, "این ایمیل قبلاً ثبت شده است.")
    return session(user_id, 201)


async def login(request):
    data = await body(request, schemas.Login)
    now = time.monotonic()
    recent = [t for t in _failed_logins.get(data.email, []) if now - t < 300]
    if len(recent) >= 5:
        return fail(429, "چند دقیقه بعد دوباره تلاش کنید.")
    with db.connect() as con:
        row = con.execute("select id,password from users where email=?", (data.email,)).fetchone()
    if not row or not security.check_password(data.password, row["password"]):
        _failed_logins[data.email] = [*recent, now]
        return fail(401, "ایمیل یا رمز نادرست است.")
    _failed_logins.pop(data.email, None)
    return session(row["id"])


def me(request):
    return JSONResponse(current_user(request))


# ---------- listings ----------
def listing_out(row) -> dict:
    doc = json.loads(row["doc"])
    return {**doc, "id": row["id"], "status": row["status"], "rejection_reason": row["rejection_reason"],
            "created_at": row["created_at"], "photos": [f"/uploads/{p}" for p in doc["photos"]]}


def get_listings(request):
    q = request.query_params
    where, args = ["status='active'"], []
    for key, column in (("brand", "brand_id"), ("city", "city"), ("condition", "condition")):
        if q.get(key):
            where.append(f"{column}=?")
            args.append(q[key])
    if q.get("max", "").isdigit():
        where.append("price<=?")
        args.append(min(int(q["max"]), 10**13))
    if q.get("q"):
        where.append("instr(lower(model), lower(?))>0")
        args.append(q["q"][:60])
    order = {"price_asc": "price asc", "price_desc": "price desc"}.get(q.get("sort"), "created_at desc")
    page = q.get("page", "1")
    page = min(max(int(page), 1), 500) if page.isdigit() else 1
    sql = " from listings where " + " and ".join(where)
    with db.connect() as con:
        total = con.execute("select count(*)" + sql, args).fetchone()[0]
        rows = con.execute(f"select *{sql} order by {order}, id limit ? offset ?",
                           [*args, PAGE, (page - 1) * PAGE]).fetchall()
    return JSONResponse({"total": total, "pages": max(1, -(-total // PAGE)),
                         "items": [listing_out(r) for r in rows]})


def get_listing(request):
    with db.connect() as con:
        row = con.execute("select l.*, u.full_name seller from listings l join users u on u.id=l.owner_id"
                          " where l.id=? and status='active'", (request.path_params["id"],)).fetchone()
    return JSONResponse({**listing_out(row), "seller": row["seller"]}) if row else fail(404, "آگهی پیدا نشد.")


def my_listings(request):
    user = current_user(request)
    with db.connect() as con:
        rows = con.execute("select * from listings where owner_id=? order by created_at desc", (user["id"],)).fetchall()
        items = []
        for r in rows:
            msgs = con.execute("select doc,created_at from messages where listing_id=? order by created_at desc", (r["id"],))
            items.append({**listing_out(r), "messages": [{**json.loads(m["doc"]), "created_at": m["created_at"]} for m in msgs]})
    return JSONResponse(items)


def own_photos(user_id: str, photos: list[str]) -> list[str] | None:
    """Accepts only files this user uploaded."""
    out = []
    for photo in photos:
        name = photo.removeprefix("/uploads/")
        owner, _, file = name.partition("/")
        if owner != user_id or not file or "/" in file or "\\" in file or not (config.UPLOADS / owner / file).is_file():
            return None
        out.append(name)
    return out


async def save_listing(request):
    user = current_user(request)
    data = await body(request, schemas.Listing)
    photos = own_photos(user["id"], data.photos)
    if photos is None:
        return fail(400, "یکی از عکس‌ها معتبر نیست.")
    listing_id = request.path_params.get("id")
    doc = json.dumps({**data.model_dump(), "photos": photos}, ensure_ascii=False)
    values = (data.brand_id, data.model, data.price, data.city, data.condition, doc)
    try:
        with db.connect() as con:
            if listing_id:
                # Any edit sends the listing back to review.
                done = con.execute(
                    "update listings set brand_id=?,model=?,price=?,city=?,condition=?,doc=?,"
                    "status='pending',rejection_reason=null where id=? and owner_id=?",
                    (*values, listing_id, user["id"])).rowcount
                if not done:
                    return fail(404, "آگهی پیدا نشد.")
            else:
                listing_id = str(uuid.uuid4())
                con.execute("insert into listings(brand_id,model,price,city,condition,doc,id,owner_id)"
                            " values(?,?,?,?,?,?,?,?)", (*values, listing_id, user["id"]))
    except sqlite3.IntegrityError:
        return fail(400, "برند نامعتبر است.")
    return JSONResponse({"ok": True, "id": listing_id}, 200 if request.method == "PUT" else 201)


def delete_listing(request):
    user = current_user(request)
    with db.connect() as con:
        row = con.execute("select doc from listings where id=? and owner_id=?",
                          (request.path_params["id"], user["id"])).fetchone()
        if not row:
            return fail(404, "آگهی پیدا نشد.")
        con.execute("delete from listings where id=?", (request.path_params["id"],))
        used = {p for r in con.execute("select doc from listings where owner_id=?", (user["id"],))
                for p in json.loads(r["doc"])["photos"]}
    for name in set(json.loads(row["doc"])["photos"]) - used:
        (config.UPLOADS / name).unlink(missing_ok=True)
    return JSONResponse({"ok": True})


async def upload_photo(request):
    user = current_user(request)
    length = request.headers.get("content-length", "")
    if not length.isdigit() or int(length) > MAX_PHOTO + 10_000:
        return fail(413, "حجم عکس باید کمتر از ۳ مگابایت باشد.")
    async with request.form(max_files=1, max_fields=1) as form:
        file = form.get("photo")
        if not hasattr(file, "read"):
            return fail(400, "عکسی ارسال نشده است.")
        content = await file.read()
    if content.startswith(b"\xff\xd8\xff"):
        ext = "jpg"
    elif content.startswith(b"\x89PNG\r\n\x1a\n"):
        ext = "png"
    elif content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        ext = "webp"
    else:
        return fail(400, "فقط عکس JPG، PNG یا WEBP.")
    folder = config.UPLOADS / user["id"]
    folder.mkdir(parents=True, exist_ok=True)
    if sum(1 for _ in folder.iterdir()) >= 100:
        return fail(400, "سقف تعداد عکس پر شده است.")
    name = f"{uuid.uuid4().hex}.{ext}"
    (folder / name).write_bytes(content)
    return JSONResponse({"ok": True, "url": f"/uploads/{user['id']}/{name}"}, 201)


# ---------- requests and messages ----------
async def listing_message(request):
    data = await body(request, schemas.ListingMessage)
    listing_id = request.path_params["id"]
    with db.connect() as con:
        if not con.execute("select 1 from listings where id=? and status='active'", (listing_id,)).fetchone():
            return fail(404, "این آگهی دیگر فعال نیست.")
        if not data.trap:
            con.execute("insert or ignore into messages(id,listing_id,doc) values(?,?,?)",
                        (str(data.id), listing_id, data.model_dump_json(exclude={"trap", "id"})))
    return JSONResponse({"ok": True})


async def contact(request):
    data = await body(request, schemas.Contact)
    if not data.trap:
        with db.connect() as con:
            con.execute("insert or ignore into messages(id,listing_id,doc) values(?,null,?)",
                        (str(data.id), data.model_dump_json(exclude={"trap", "id"})))
    return JSONResponse({"ok": True})


async def purchase(request):
    data = await body(request, schemas.Purchase)
    user = security.user_from_token(request.headers.get("authorization"))
    cars = catalog.load()["details"]
    lines = []
    for item in data.items:
        if car := cars.get(item.slug):
            price = car["price"] or {}
            lines.append({"slug": item.slug,
                          "title": " ".join(filter(None, [car["brand_fa"], car["model_fa"], car["trim_name"]])),
                          "qty": item.qty, "unit_price": price.get("market"),
                          "price_at": price.get("marketAt"), "price_source": price.get("marketSource")})
    if not lines:
        return fail(400, "خودروهای سبد دیگر در فهرست نیستند.")
    # Totals come from the server's prices, never from the browser.
    total = sum(l["unit_price"] * l["qty"] for l in lines if l["unit_price"])
    doc = {**data.model_dump(include={"full_name", "phone", "city", "note"}), "items": lines,
           "has_unpriced": any(not l["unit_price"] for l in lines)}
    if not data.trap:
        with db.connect() as con:
            con.execute("insert or ignore into purchases(id,user_id,total_toman,doc) values(?,?,?,?)",
                        (str(data.id), user and user["id"], total, json.dumps(doc, ensure_ascii=False)))
    return JSONResponse({"ok": True, "total_toman": total})


def purchase_out(row) -> dict:
    return {**json.loads(row["doc"]), "id": row["id"], "status": row["status"],
            "total_toman": row["total_toman"], "created_at": row["created_at"]}


def my_requests(request):
    user = current_user(request)
    with db.connect() as con:
        rows = con.execute("select * from purchases where user_id=? order by created_at desc limit 50", (user["id"],))
        return JSONResponse([purchase_out(r) for r in rows])


# ---------- admin ----------
def admin_inbox(request):
    current_user(request, admin=True)
    with db.connect() as con:
        return JSONResponse({
            "requests": [purchase_out(r) for r in con.execute("select * from purchases order by created_at desc limit 200")],
            "messages": [{**json.loads(r["doc"]), "id": r["id"], "created_at": r["created_at"]} for r in con.execute(
                "select * from messages where listing_id is null order by created_at desc limit 200")],
            "listings": [listing_out(r) for r in con.execute("select * from listings order by created_at desc limit 200")],
        })


async def review_listing(request):
    current_user(request, admin=True)
    data = await body(request, schemas.Review)
    with db.connect() as con:
        done = con.execute("update listings set status=?, rejection_reason=? where id=?",
                           (data.status, data.reason if data.status == "rejected" else None,
                            request.path_params["id"])).rowcount
    return JSONResponse({"ok": True}) if done else fail(404, "آگهی پیدا نشد.")


async def request_status(request):
    current_user(request, admin=True)
    data = await body(request, schemas.RequestStatus)
    with db.connect() as con:
        done = con.execute("update purchases set status=? where id=?",
                           (data.status, request.path_params["id"])).rowcount
    return JSONResponse({"ok": True}) if done else fail(404, "درخواست پیدا نشد.")


def on_invalid(_, exc: ValidationError):
    fields = {str(e["loc"][0] if e["loc"] else "form"): "مقدار این فیلد معتبر نیست." for e in exc.errors()}
    return fail(422, "اطلاعات را بررسی کنید.", fields=fields)


def on_http(_, exc: HTTPException):
    return fail(exc.status_code, exc.detail)


@asynccontextmanager
async def lifespan(_):
    db.init()
    catalog.load.cache_clear()
    catalog.load()  # warm the cache so the first visitor does not wait
    yield


config.UPLOADS.mkdir(parents=True, exist_ok=True)
app = Starlette(
    lifespan=lifespan,
    exception_handlers={ValidationError: on_invalid, HTTPException: on_http},
    middleware=[
        Middleware(CORSMiddleware, allow_origins=["http://localhost:8080", "http://127.0.0.1:8080"],
                   allow_methods=["*"], allow_headers=["authorization", "content-type"]),
        Middleware(GZipMiddleware, minimum_size=1000),
    ],
    routes=[
        Route("/api/catalog", get_catalog),
        Route("/api/cars/{slug}", get_car),
        Route("/api/auth/register", register, methods=["POST"]),
        Route("/api/auth/login", login, methods=["POST"]),
        Route("/api/me", me),
        Route("/api/me/listings", my_listings),
        Route("/api/me/requests", my_requests),
        Route("/api/listings", get_listings),
        Route("/api/listings", save_listing, methods=["POST"]),
        Route("/api/listings/{id}", get_listing),
        Route("/api/listings/{id}", save_listing, methods=["PUT"]),
        Route("/api/listings/{id}", delete_listing, methods=["DELETE"]),
        Route("/api/listings/{id}/messages", listing_message, methods=["POST"]),
        Route("/api/photos", upload_photo, methods=["POST"]),
        Route("/api/purchases", purchase, methods=["POST"]),
        Route("/api/contact", contact, methods=["POST"]),
        Route("/api/admin/inbox", admin_inbox),
        Route("/api/admin/listings/{id}", review_listing, methods=["PATCH"]),
        Route("/api/admin/requests/{id}", request_status, methods=["PATCH"]),
        Mount("/uploads", StaticFiles(directory=config.UPLOADS)),
    ],
)
