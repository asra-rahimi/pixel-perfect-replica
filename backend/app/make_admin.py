"""python -m app.make_admin you@example.com  (register that account first)."""
import sys

from . import db

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m app.make_admin EMAIL")
    db.init()
    with db.connect() as con:
        done = con.execute("update users set is_admin=1 where email=?", (sys.argv[1].lower(),)).rowcount
    print("Done." if done else "No account with that email. Register first.")
