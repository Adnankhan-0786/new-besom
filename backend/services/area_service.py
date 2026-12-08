"""Demand and Load pages: run the Datvis area queries for one date and return their rows as they are."""
import time
from datetime import date, datetime, timedelta
from decimal import Decimal

from .. import db
from ..cache import cached
from ..queries import area as sql

_hierarchy_cache: tuple[float, list[dict]] | None = None
HIERARCHY_TTL = 6 * 3600  # the list of areas changes rarely


def hierarchy() -> dict:
    global _hierarchy_cache
    if not _hierarchy_cache or time.time() - _hierarchy_cache[0] > HIERARCHY_TTL:
        _hierarchy_cache = (time.time(), db.fetch_all(sql.HIERARCHY, {}))
    return {"rows": _hierarchy_cache[1]}


def demand_daily(day: date, circle: str | None, division: str | None, subdivision: str | None) -> dict:
    return _run("demand", sql.DEMAND_DAILY, day, circle, division, subdivision)


def load_daily(day: date, circle: str | None, division: str | None, subdivision: str | None) -> dict:
    return _run("load", sql.LOAD_DAILY, day, circle, division, subdivision)


def demand_trend(last_day: date, days: int) -> dict:
    """Meters over contract demand over all circles, for each of `days` days ending on last_day (oldest first).
    A day with no row had no meter over the limit (or no readings loaded yet), so it shows 0."""
    first = last_day - timedelta(days=days - 1)

    def compute():
        params = {
            "from_short": _short(first), "to_short": _short(last_day),
            "from_full": _full(first), "to_full": _full(last_day),
        }
        totals: dict[date, int] = {}
        for r in db.fetch_all(sql.DEMAND_TREND, params):
            d = _real_day(r["DAYPROFILE_DATE"])
            totals[d] = totals.get(d, 0) + int(r["CNT"] or 0)  # a day loaded both as 0026 and 2026 adds up
        return {"days": [{"date": (first + timedelta(days=i)).isoformat(), "total": totals.get(first + timedelta(days=i), 0)}
                         for i in range(days)]}

    return cached(("demand_trend", last_day, days), compute)


def _run(kind: str, query: str, day: date, circle, division, subdivision) -> dict:
    def compute():
        params = {
            "circle": circle, "division": division, "subdivision": subdivision,
            # the date with a two-digit year (stored as 0026) and with the full year, as Datvis bound it
            "date_short": _short(day),
            "date_full": _full(day),
        }
        return {"rows": _merge([_plain(r, day) for r in db.fetch_all(query, params)])}

    return cached((kind, day, circle, division, subdivision), compute)


def _short(day: date) -> datetime:
    return datetime(day.year % 100, day.month, day.day)


def _full(day: date) -> datetime:
    return datetime(day.year, day.month, day.day)


def _real_day(value) -> date:
    """DAYPROFILE_DATE as a date, with a year stored as 0026 read as 2026."""
    d = value.date() if isinstance(value, datetime) else value
    return d.replace(year=d.year + 2000) if d.year < 100 else d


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
