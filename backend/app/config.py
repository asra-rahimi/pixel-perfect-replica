import os
import secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VAR = Path(os.environ.get("APP_VAR_DIR", ROOT / "var"))
SEED = ROOT.parent / "data" / "seed.json"
DB_PATH = VAR / "app.db"
UPLOADS = VAR / "uploads"


def jwt_secret() -> str:
    """JWT_SECRET from the environment, else a random key kept outside git."""
    if value := os.environ.get("JWT_SECRET"):
        return value
    VAR.mkdir(parents=True, exist_ok=True)
    path = VAR / "secret"
    if not path.exists():
        path.write_text(secrets.token_hex(32))
    return path.read_text().strip()
