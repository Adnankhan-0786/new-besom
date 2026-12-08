"""Home page: the Datvis hierarchy figures (KR_ACT_ADMIN_HIR) and total consumers / meters."""
from datetime import date, datetime, timedelta

from .. import db
from ..cache import cached
from ..queries import home as sql

NETWORK_TTL = 6 * 3600  # the list of areas and meters changes rarely


def _day(d: date) -> dict:
    return {"date_short": datetime(d.year % 100, d.month, d.day), "date_full": datetime(d.year, d.month, d.day)}


def _int(v):
    return None if v is None else int(v)


def network() -> dict:
    """KPI totals and the DISCOM / zone rows, with the Datvis queries on KR_ACT_ADMIN_HIR."""
    def compute():
        t = (db.fetch_all(sql.ADMIN_STATS, {}) or [{}])[0]
        c = (db.fetch_all(sql.CONSUMER_STATS, {}) or [{}])[0]
        rows = [{
            "discom": r["DISCOM"], "zone": r["ZONE"], "circles": int(r["CIRCLES"] or 0), "sections": int(r["SECTIONS"] or 0),
        } for r in db.fetch_all(sql.DISCOM_ZONE, {})]
        return {
            "totals": {
                "discoms": int(t.get("TOTAL_DISCOMS") or 0),
                "zones": int(t.get("TOTAL_ZONES") or 0),
                "circles": int(t.get("TOTAL_CIRCLES") or 0),
                "sections": int(t.get("TOTAL_SECTIONS") or 0),
                "consumers": int(c.get("TOTAL_CONSUMERS") or 0),
                "meters": int(c.get("TOTAL_METERS") or 0),
            },
            "rows": rows,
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
        seen = int((db.fetch_all(sql.METERS_SEEN, params) or [{}])[0].get("METERS") or 0)
        return {"days": [{"date": (first + timedelta(days=i)).isoformat(), "meters": by_day.get(first + timedelta(days=i), 0)}
                         for i in range(days)],
                "seen": seen}

    return cached(("home_reporting", last_day, days), compute)


def active(day: date) -> dict:
    """Active members on one day: consumers whose meter sent a load profile that day."""
    def compute():
        rows = db.fetch_all(sql.ACTIVE_CONSUMERS, _day(day))
        return {"date": day.isoformat(), "consumers": int((rows or [{}])[0].get("CONSUMERS") or 0)}

    return cached(("home_active", day), compute)
