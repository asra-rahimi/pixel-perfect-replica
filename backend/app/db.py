"""SQLite storage. The catalogue is seeded from data/seed.json on first start."""
import json
import sqlite3
import uuid
from contextlib import contextmanager

from . import config

SCHEMA = """
create table if not exists brands(id text primary key, sort_order int, doc text not null);
create table if not exists cars(slug text primary key, brand_id text not null, doc text not null);
create table if not exists prices(
  id integer primary key, slug text not null, market int, factory int, model_year int,
  observed_at text not null, has_time int not null default 0,
  source_name text not null, source_url text,
  unique(slug, observed_at, source_name));
create index if not exists prices_slug on prices(slug, observed_at desc);
create table if not exists users(
  id text primary key, email text unique not null, password text not null,
  full_name text not null, phone text, is_admin int not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
create table if not exists listings(
  id text primary key, owner_id text not null references users(id) on delete cascade,
  brand_id text not null references brands(id), model text not null, price int not null,
  city text not null, condition text not null, status text not null default 'pending',
  rejection_reason text, doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
create index if not exists listings_status on listings(status, created_at desc);
create index if not exists listings_owner on listings(owner_id, created_at desc);
create table if not exists messages(
  id text primary key, listing_id text references listings(id) on delete cascade, doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
create table if not exists purchases(
  id text primary key, user_id text references users(id) on delete set null,
  status text not null default 'new', total_toman int not null, doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
"""


@contextmanager
def connect():
    con = sqlite3.connect(config.DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("pragma foreign_keys=on")
    try:
        with con:
            yield con
    finally:
        con.close()


def init() -> None:
    config.UPLOADS.mkdir(parents=True, exist_ok=True)
    with connect() as con:
        con.execute("pragma journal_mode=wal")
        con.executescript(SCHEMA)
        if con.execute("select 1 from cars limit 1").fetchone():
            return
        seed = json.loads(config.SEED.read_text(encoding="utf-8"))
        con.executemany(
            "insert into brands values(?,?,?)",
            [(b["id"], b.get("sort_order", 100), json.dumps(b, ensure_ascii=False)) for b in seed["brands"]],
        )
        for car in seed["cars"]:
            car = {"model_year": None, "import_year": None, "features": [],
                   "id": str(uuid.uuid5(uuid.NAMESPACE_URL, car["slug"])), **car}
            con.execute("insert into cars values(?,?,?)",
                        (car["slug"], car["brand_id"], json.dumps(car, ensure_ascii=False)))
        for p in seed["prices"]:
            con.execute(
                "insert or ignore into prices(slug,market,factory,model_year,observed_at,has_time,source_name,source_url)"
                " values(?,?,?,?,?,?,?,?)",
                (p["slug"], p.get("market"), p.get("factory"), p.get("model_year"), p["observed_at"],
                 int(bool(p.get("has_time"))), p["source_name"], p.get("source_url")),
            )
