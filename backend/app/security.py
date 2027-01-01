import hashlib
import hmac
import os
import time

import jwt

from . import config, db

TOKEN_SECONDS = 7 * 24 * 3600


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    return salt.hex() + ":" + hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def check_password(password: str, stored: str) -> bool:
    salt, digest = stored.split(":")
    actual = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1)
    return hmac.compare_digest(actual.hex(), digest)


def make_token(user_id: str) -> str:
    return jwt.encode({"sub": user_id, "exp": int(time.time()) + TOKEN_SECONDS}, config.jwt_secret(), "HS256")


def user_from_token(header: str | None) -> dict | None:
    if not header or not header.lower().startswith("bearer "):
        return None
    try:
        claims = jwt.decode(header[7:], config.jwt_secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    with db.connect() as con:
        row = con.execute("select id,email,full_name,phone,is_admin from users where id=?",
                          (claims["sub"],)).fetchone()
    return dict(row) if row else None
