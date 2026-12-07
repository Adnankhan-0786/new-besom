"""Demand and Load pages: run the Datvis area queries for one date and return their rows as they are."""
import time
from datetime import date, datetime
from decimal import Decimal

from .. import db, sample_data
from ..config import get_settings
from ..queries import area as sql

_hierarchy_cache: tuple[float, list[dict]] | None = None
HIERARCHY_TTL = 6 * 3600  # the list of areas changes rarely


def hierarchy() -> dict:
    global _hierarchy_cache
    s = get_settings()
    if s.use_sample_data:
        return {"sample": True, "rows": sample_data.area_hierarchy()}
    if not _hierarchy_cache or time.time() - _hierarchy_cache[0] > HIERARCHY_TTL:
        _hierarchy_cache = (time.time(), db.fetch_all(sql.HIERARCHY, {}))
    return {"sample": False, "rows": _hierarchy_cache[1]}


def demand_daily(day: date, circle: str | None, division: str | None, subdivision: str | None) -> dict:
    return _run("demand", sql.DEMAND_DAILY, day, circle, division, subdivision)


def load_daily(day: date, circle: str | None, division: str | None, subdivision: str | None) -> dict:
    return _run("load", sql.LOAD_DAILY, day, circle, division, subdivision)


def _run(kind: str, query: str, day: date, circle, division, subdivision) -> dict:
    s = get_settings()
    if s.use_sample_data:
        rows = sample_data.area_daily(kind, day, circle, division, subdivision)
    else:
        params = {
            "circle": circle, "division": division, "subdivision": subdivision,
            # the date with a two-digit year (stored as 0026) and with the full year, as Datvis bound it
            "date_short": datetime(day.year % 100, day.month, day.day),
            "date_full": datetime(day.year, day.month, day.day),
        }
        rows = db.fetch_all(query, params)
    return {"sample": s.use_sample_data, "rows": _merge([_plain(r, day) for r in rows])}


def _merge(rows: list[dict]) -> list[dict]:
    """One row per subdivision. The query matches the date stored both as 0026 and as 2026, so if a day
    was loaded both ways a subdivision comes back twice; add the two together."""
    out: dict[tuple, dict] = {}
    for r in rows:
        k = (r.get("CIRCLE"), r.get("DIVISION"), r.get("SUBDIVISION"))
        if k not in out:
            out[k] = r
            continue
        m = out[k]
        m["CNT"] += r["CNT"]
        if "TOT_CONS" in r:
            m["TOT_CONS"] = (m.get("TOT_CONS") or 0) + (r.get("TOT_CONS") or 0)
    return list(out.values())


def _plain(row: dict, day: date) -> dict:
    """DAYPROFILE_DATE as 'YYYY-MM-DD' (year 0026 read as 2026), CNT as int, TOT_CONS as float."""
    out = dict(row)
    out["DAYPROFILE_DATE"] = day.isoformat()
    out["CNT"] = int(out["CNT"] or 0)
    if "TOT_CONS" in out and out["TOT_CONS"] is not None:
        out["TOT_CONS"] = float(out["TOT_CONS"]) if isinstance(out["TOT_CONS"], Decimal) else out["TOT_CONS"]
    return out
