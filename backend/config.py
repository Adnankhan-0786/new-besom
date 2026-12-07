"""Settings, read from backend/.env. A value set in the real environment wins over the file."""
import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

ENV_FILE = Path(__file__).with_name(".env")


def _load_env_file() -> None:
    if not ENV_FILE.exists():
        return
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def _flag(name: str, default: str) -> bool:
    return os.environ.get(name, default).strip().lower() in ("1", "true", "yes", "on")


def _number(name: str, default: int) -> int:
    return int(os.environ.get(name, default))


@dataclass(frozen=True)
class Settings:
    use_sample_data: bool       # true: answer from sample_data.py, no database needed
    oracle_user: str
    oracle_password: str
    oracle_dsn: str             # host:port/service_name
    pool_min: int
    pool_max: int
    query_timeout_seconds: int  # a query running longer than this is stopped
    max_event_rows: int         # safety limit on events read for one search
    max_period_days: int        # longest period one search may ask for
    cors_origins: list


@lru_cache
def get_settings() -> Settings:
    _load_env_file()
    origins = os.environ.get("CORS_ORIGINS", "")
    return Settings(
        use_sample_data=_flag("USE_SAMPLE_DATA", "true"),
        oracle_user=os.environ.get("ORACLE_USER", ""),
        oracle_password=os.environ.get("ORACLE_PASSWORD", ""),
        oracle_dsn=os.environ.get("ORACLE_DSN", ""),
        pool_min=_number("POOL_MIN", 1),
        pool_max=_number("POOL_MAX", 5),
        query_timeout_seconds=_number("QUERY_TIMEOUT_SECONDS", 180),
        max_event_rows=_number("MAX_EVENT_ROWS", 50000),
        max_period_days=_number("MAX_PERIOD_DAYS", 366),
        cors_origins=[o.strip() for o in origins.split(",") if o.strip()],
    )
