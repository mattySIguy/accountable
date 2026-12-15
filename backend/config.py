import os
import sys
from pathlib import Path

DEFAULT_DB = Path(__file__).parent / "data" / "accountable.db"


def db_path() -> Path:
    """Where the database file lives. Tests must pass their own file."""
    raw = os.environ.get("ACCOUNTABLE_DB")
    path = Path(raw).resolve() if raw else DEFAULT_DB.resolve()
    if os.environ.get("ACCOUNTABLE_TEST") == "1" and path == DEFAULT_DB.resolve():
        sys.exit("ACCOUNTABLE_TEST=1 but no test database set; refusing to touch the real data.")
    return path
