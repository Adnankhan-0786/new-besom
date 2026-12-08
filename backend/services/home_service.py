"""Home page: the size of the network and how many meters report each day."""
from datetime import date, datetime, timedelta

from .. import db
from ..cache import cached
from ..queries import home as sql

NETWORK_TTL = 6 * 3600  # the list of areas and meters changes rarely


def _columns() -> dict:
    """Which column the master table uses for DISCOM, zone and section (None when it has none)."""
    have = {r["COLUMN_NAME"] for r in db.fetch_all(sql.MASTER_COLUMNS, {})}
    return {level: next((c for c in names if c in have), None) for level, names in sql.LEVEL_COLUMNS.items()}


def _day(d: date) -> dict:
    return {"date_short": datetime(d.year % 100, d.month, d.day), "date_full": datetime(d.year, d.month, d.day)}


def _int(v):
    return None if v is None else int(v)


def network() -> dict:
    """Totals, and one row per circle with its DISCOM and zone: { totals, circles }."""
    def compute():
        cols = _columns()
        discom, zone, section = cols["discom"], cols["zone"], cols["section"] or "SUBDIVISION"
        rows = db.fetch_all(sql.network_by_circle(discom, zone, section), {})
        t = (db.fetch_all(sql.network_totals(discom, zone, section), {}) or [{}])[0]
        circle_discom = {}
        if not discom:  # take each circle's DISCOM from yesterday's load profile
            circle_discom = {r["CIRCLE"]: r["DISCOM"] for r in db.fetch_all(sql.CIRCLE_DISCOM, _day(date.today() - timedelta(days=1)))}
        circles = [{
            "discom": r["DISCOM"] or circle_discom.get(r["CIRCLE"]),
            "zone": r["ZONE"],
            "circle": r["CIRCLE"],
            "sections": int(r["SECTIONS"] or 0),
            "consumers": int(r["CONSUMERS"] or 0),
        } for r in rows]
        discoms = t.get("DISCOMS")
        if not discom:
            discoms = len({c["discom"] for c in circles if c["discom"]}) or None
        return {
            "totals": {
                "discoms": _int(discoms), "zones": _int(t.get("ZONES")), "circles": int(t.get("CIRCLES") or 0),
                "sections": int(t.get("SECTIONS") or 0), "consumers": int(t.get("CONSUMERS") or 0),
            },
            "circles": circles,
        }

    return cached(("home_network",), compute, ttl=NETWORK_TTL)


def reporting(last_day: date, days: int) -> dict:
    """Meters that sent a load profile on each of `days` days ending on last_day (oldest first); 0 if none."""
    first = last_day - timedelta(days=days - 1)

    def compute():
        params = {
            "from_short": datetime(first.year % 100, first.month, first.day),
            "to_short": datetime(last_day.year % 100, last_day.month, last_day.day),
            "from_full": datetime(first.year, first.month, first.day),
            "to_full": datetime(last_day.year, last_day.month, last_day.day),
        }
        by_day = {}
        for r in db.fetch_all(sql.REPORTING_BY_DAY, params):
            d = r["DAY"].date() if isinstance(r["DAY"], datetime) else r["DAY"]
            by_day[d] = int(r["METERS"] or 0)
        return {"days": [{"date": (first + timedelta(days=i)).isoformat(), "meters": by_day.get(first + timedelta(days=i), 0)}
                         for i in range(days)]}

    return cached(("home_reporting", last_day, days), compute)


def active(day: date) -> dict:
    """Active members on one day: consumers whose meter sent a load profile that day."""
    def compute():
        rows = db.fetch_all(sql.ACTIVE_CONSUMERS, _day(day))
        return {"date": day.isoformat(), "consumers": int((rows or [{}])[0].get("CONSUMERS") or 0)}

    return cached(("home_active", day), compute)
