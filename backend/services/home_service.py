"""Home page: the size of the network and how many meters report each day."""
from datetime import date, datetime, timedelta

from .. import db
from ..cache import cached
from ..queries import home as sql

NETWORK_TTL = 6 * 3600  # the list of areas and meters changes rarely


def network() -> dict:
    """Totals, and one row per division (the page adds them up per circle)."""
    def compute():
        rows = db.fetch_all(sql.NETWORK_BY_DIVISION, {})
        totals = (db.fetch_all(sql.NETWORK_TOTALS, {}) or [{}])[0]
        divisions = [{
            "circle": r["CIRCLE"], "division": r["DIVISION"],
            "subdivisions": int(r["SUBDIVISIONS"] or 0), "consumers": int(r["CONSUMERS"] or 0), "meters": int(r["METERS"] or 0),
        } for r in rows]
        return {
            "totals": {
                "circles": len({d["circle"] for d in divisions}),
                "divisions": len(divisions),
                "subdivisions": sum(d["subdivisions"] for d in divisions),
                "consumers": int(totals.get("CONSUMERS") or 0),
                "meters": int(totals.get("METERS") or 0),
            },
            "divisions": divisions,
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
        rows = db.fetch_all(sql.ACTIVE_CONSUMERS, {
            "date_short": datetime(day.year % 100, day.month, day.day), "date_full": datetime(day.year, day.month, day.day),
        })
        return {"date": day.isoformat(), "consumers": int((rows or [{}])[0].get("CONSUMERS") or 0)}

    return cached(("home_active", day), compute)
