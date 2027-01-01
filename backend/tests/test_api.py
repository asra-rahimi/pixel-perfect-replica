"""Starts the real server on a free port and calls it over HTTP."""
import json
import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def server(tmp_path_factory):
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    env = {**os.environ, "APP_VAR_DIR": str(tmp_path_factory.mktemp("var"))}
    proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--port", str(port)],
                            cwd=BACKEND, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    base = f"http://127.0.0.1:{port}"
    for _ in range(100):
        try:
            urllib.request.urlopen(base + "/api/catalog")
            break
        except OSError:
            time.sleep(0.1)
    yield base, env
    proc.terminate()
    proc.wait()


def call(base, method, path, data=None, token=None, raw=None, ctype="application/json"):
    req = urllib.request.Request(base + path, method=method,
                                 data=raw if raw is not None else (json.dumps(data).encode() if data else None))
    req.add_header("content-type", ctype)
    if token:
        req.add_header("authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


def register(base, email):
    status, out = call(base, "POST", "/api/auth/register",
                       {"email": email, "password": "secret-123", "full_name": "کاربر آزمایشی"})
    assert status == 201
    return out["token"]


def test_catalog_and_car(server):
    base, _ = server
    _, data = call(base, "GET", "/api/catalog")
    assert len(data["cars"]) == 205 and len(data["brands"]) == 53
    slug = next(c["slug"] for c in data["cars"] if c["price"])
    status, car = call(base, "GET", f"/api/cars/{slug}")
    assert status == 200 and car["car"]["slug"] == slug and len(car["similar"]) == 4
    assert call(base, "GET", "/api/cars/nope")[0] == 404


def test_listing_flow_and_permissions(server):
    base, env = server
    owner, other = register(base, "owner@example.com"), register(base, "other@example.com")
    boss = register(base, "boss@example.com")
    subprocess.run([sys.executable, "-m", "app.make_admin", "boss@example.com"], cwd=BACKEND, env=env, check=True)

    boundary = "xx"
    form = (f'--{boundary}\r\nContent-Disposition: form-data; name="photo"; filename="a.jpg"\r\n'
            "Content-Type: image/jpeg\r\n\r\n").encode() + b"\xff\xd8\xff\xe0test" + f"\r\n--{boundary}--\r\n".encode()
    status, photo = call(base, "POST", "/api/photos", token=owner, raw=form,
                         ctype=f"multipart/form-data; boundary={boundary}")
    assert status == 201

    listing = {"brand_id": "ikco", "model": "تارا", "calendar": "jalali", "year": 1402, "price": 900_000_000,
               "mileage": 1000, "fuel_type": "petrol", "transmission": "manual", "body_type": "sedan",
               "condition": "used", "city": "تهران", "description": "خودرو سالم و بدون رنگ است و فنی بسیار خوب.",
               "photos": [photo["url"]]}
    assert call(base, "POST", "/api/listings", listing)[0] == 401
    assert call(base, "POST", "/api/listings", listing, other)[0] == 400  # someone else's photo
    status, made = call(base, "POST", "/api/listings", listing, owner)
    assert status == 201
    path = f"/api/listings/{made['id']}"
    assert call(base, "GET", path)[0] == 404  # hidden until approved
    assert call(base, "PATCH", f"/api/admin/listings/{made['id']}", {"status": "active"}, owner)[0] == 403
    assert call(base, "PATCH", f"/api/admin/listings/{made['id']}", {"status": "active"}, boss)[0] == 200
    assert call(base, "GET", "/api/listings?city=%D8%AA%D9%87%D8%B1%D8%A7%D9%86")[1]["total"] == 1
    assert call(base, "DELETE", path, token=other)[0] == 404
    assert call(base, "DELETE", path, token=owner)[0] == 200


def test_purchase_uses_server_prices_and_ignores_retries(server):
    base, _ = server
    car = next(c for c in call(base, "GET", "/api/catalog")[1]["cars"] if c["price"] and c["price"]["market"])
    token = register(base, "buyer@example.com")
    order = {"id": str(uuid.uuid4()), "full_name": "علی رضایی", "phone": "۰۹۱۲۱۲۳۴۵۶۷", "city": "تهران",
             "items": [{"slug": car["slug"], "qty": 2}]}
    for _ in range(2):
        status, out = call(base, "POST", "/api/purchases", order, token)
        assert status == 200 and out["total_toman"] == 2 * car["price"]["market"]
    mine = call(base, "GET", "/api/me/requests", token=token)[1]
    assert len(mine) == 1 and mine[0]["phone"] == "09121234567"


def test_bad_input_and_wrong_password(server):
    base, _ = server
    status, out = call(base, "POST", "/api/contact", {"id": "x"})
    assert status == 422 and "full_name" in out["fields"]
    assert call(base, "POST", "/api/auth/login", {"email": "owner@example.com", "password": "wrong"})[0] == 401
