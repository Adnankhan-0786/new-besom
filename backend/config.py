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


def _number(name: str, default: int) -> int:
    value = os.environ.get(name, "").strip()
    return int(value) if value else default  # left empty in .env: the default


@dataclass(frozen=True)
class Settings:
    oracle_user: str
    oracle_password: str
    oracle_dsn: str             # host:port/service_name
    oracle_client_dir: str      # Oracle Instant Client folder: set only for old databases thin mode cannot reach
    pool_min: int
    pool_max: int
    query_timeout_seconds: int  # a query running longer than this is stopped
    max_event_rows: int         # safety limit on events read for one search
    max_period_days: int        # longest period one search may ask for
    meter_target: int           # smart meters to be installed in all (Home: Meter installation); 0 = not set
    cors_origins: list


@lru_cache
def get_settings() -> Settings:
    _load_env_file()
    origins = os.environ.get("CORS_ORIGINS", "")
    return Settings(
        oracle_user=os.environ.get("ORACLE_USER", ""),
        oracle_password=os.environ.get("ORACLE_PASSWORD", ""),
        oracle_dsn=os.environ.get("ORACLE_DSN", ""),
        oracle_client_dir=os.environ.get("ORACLE_CLIENT_DIR", ""),
        pool_min=_number("POOL_MIN", 1),
        pool_max=_number("POOL_MAX", 5),
        query_timeout_seconds=_number("QUERY_TIMEOUT_SECONDS", 180),
        max_event_rows=_number("MAX_EVENT_ROWS", 50000),
        max_period_days=_number("MAX_PERIOD_DAYS", 366),
        meter_target=_number("METER_TARGET", 0),
        cors_origins=[o.strip() for o in origins.split(",") if o.strip()],
    )
