"""Catalogue reads, in the same shape as src/lib/catalog-types.ts.

The catalogue only changes when the database is reseeded, so it is built once and kept in memory.
"""
import json
from functools import lru_cache

from . import db

DETAIL_ONLY = ("model_year", "import_year", "features", "summary", "images", "source_name", "source_url")


def _price(rows: list[dict]) -> dict | None:
    """rows are newest first. Mirrors the car_latest_prices SQL view."""
    market = [r for r in rows if r["market"] is not None]
    factory = [r for r in rows if r["factory"] is not None]
    if not market and not factory:
        return None
    m = market[0] if market else {}
    prev = market[1] if len(market) > 1 else {}
    f = factory[0] if factory else {}
    return {
        "market": m.get("market"), "marketAt": m.get("observed_at"),
        "marketHasTime": bool(m.get("has_time")), "marketSource": m.get("source_name"),
        "marketSourceUrl": m.get("source_url"),
        "previousMarket": prev.get("market"), "previousMarketAt": prev.get("observed_at"),
        "factory": f.get("factory"), "factoryAt": f.get("observed_at"),
        "factoryHasTime": bool(f.get("has_time")), "factorySource": f.get("source_name"),
        "factorySourceUrl": f.get("source_url"),
        "modelYear": m.get("model_year") or f.get("model_year"),
    }


@lru_cache(maxsize=1)
def load() -> dict:
    with db.connect() as con:
        brands = [json.loads(r["doc"]) for r in con.execute("select doc from brands order by sort_order, id")]
        docs = [json.loads(r["doc"]) for r in con.execute("select doc from cars order by slug")]
        history: dict[str, list[dict]] = {}
        for r in con.execute("select * from prices order by observed_at desc, id desc"):
            history.setdefault(r["slug"], []).append(dict(r))
    names = {b["id"]: b for b in brands}
    cars, details = [], {}
    for d in docs:
        brand = names.get(d["brand_id"], {})
        images = d.get("images") or []
        card = {k: v for k, v in d.items() if k not in DETAIL_ONLY}
        card.update(
            brand_fa=brand.get("name_fa", d["brand_id"]), brand_en=brand.get("name_en", d["brand_id"]),
            image=images[0] if images else None, price=_price(history.get(d["slug"], [])),
        )
        cars.append(card)
        details[d["slug"]] = {**card, **{k: d.get(k) for k in DETAIL_ONLY}, "images": images}
    return {"brands": brands, "cars": cars, "details": details, "history": history}


def catalog() -> dict:
    data = load()
    return {"brands": data["brands"], "cars": data["cars"]}


def car(slug: str) -> dict | None:
    data = load()
    detail = data["details"].get(slug)
    if not detail:
        return None
    brand = next((b for b in data["brands"] if b["id"] == detail["brand_id"]), None)
    if not brand:
        return None
    price = (detail["price"] or {}).get("market")

    def score(c: dict) -> float:
        p = (c["price"] or {}).get("market")
        near = max(0, 3 - abs(p - price) / price * 6) if price and p else 0
        return (3 * (c["body_type"] == detail["body_type"]) + 2 * (c["origin"] == detail["origin"])
                + (c["brand_id"] == detail["brand_id"]) + near + c["popularity"] / 100)

    similar, seen = [], {detail["model_key"]}
    for c in sorted(data["cars"], key=score, reverse=True):
        if c["model_key"] not in seen:
            seen.add(c["model_key"])
            similar.append(c)
        if len(similar) == 4:
            break
    prices = [
        {"id": r["id"], "market_price": r["market"], "factory_price": r["factory"],
         "model_year": r["model_year"], "observed_at": r["observed_at"], "has_time": bool(r["has_time"]),
         "source_name": r["source_name"], "source_url": r["source_url"]}
        for r in data["history"].get(slug, [])[:180]
    ]
    return {"car": detail, "brand": brand, "prices": prices[::-1],
            "siblings": [c for c in data["cars"] if c["model_key"] == detail["model_key"]],
            "similar": similar}
