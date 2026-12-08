"""Home page: the size of the network and how many meters report each day."""
from datetime import date, datetime, timedelta

from .. import db
from ..cache import cached
from ..queries import home as sql

NETWORK_TTL = 6 * 3600  # the list of areas and meters changes rarely


def _columns() -> dict:
    """Which column the master table uses for DISCOM, zone, section and install date (None when it has none)."""
    def compute():
        rows = db.fetch_all(sql.MASTER_COLUMNS, {})
        have = {r["COLUMN_NAME"] for r in rows}
        dates = {r["COLUMN_NAME"] for r in rows if str(r.get("DATA_TYPE") or "").startswith(("DATE", "TIMESTAMP"))}
        return {level: next((c for c in names if c in (dates if level == "installed" else have)), None)
                for level, names in sql.LEVEL_COLUMNS.items()}

    return cached(("home_columns",), compute, ttl=NETWORK_TTL)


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
                "meters": int(t.get("METERS") or 0),
            },
            "circles": circles,
        }

    return cached(("home_network",), compute, ttl=NETWORK_TTL)


def growth(months: int) -> dict:
    """Meters installed till the end of each of the last `months` months (this month last), from the master
    table's install-date column. { column, months: [{ month, total, added }] }; column is None when there is none."""
    def compute():
        col = _columns()["installed"]
        if not col:
            return {"column": None, "months": []}
        today = date.today()
        starts = []
        y, m = today.year, today.month
        for _ in range(months):
            starts.append(date(y, m, 1))
            y, m = (y - 1, 12) if m == 1 else (y, m - 1)
        starts.reverse()
        after = date(today.year + (today.month == 12), today.month % 12 + 1, 1)
        params = {"first_month": datetime(starts[0].year, starts[0].month, 1)}
        before = int((db.fetch_all(sql.installed_before(col), params) or [{}])[0].get("METERS") or 0)
        params["after_month"] = datetime(after.year, after.month, 1)
        added = {}
        for r in db.fetch_all(sql.installed_by_month(col), params):
            d = r["MONTH"].date() if isinstance(r["MONTH"], datetime) else r["MONTH"]
            added[(d.year, d.month)] = int(r["METERS"] or 0)
        out, total = [], before
        for s in starts:
            n = added.get((s.year, s.month), 0)
            total += n
            out.append({"month": s.isoformat(), "total": total, "added": n})
        return {"column": col, "months": out}

    return cached(("home_growth", months, date.today()), compute, ttl=NETWORK_TTL)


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
