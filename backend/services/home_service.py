"""Home page: the Datvis hierarchy figures (KR_ACT_ADMIN_HIR) and total consumers / meters."""
from datetime import date, datetime, timedelta

from .. import db
from ..config import get_settings
from ..cache import cached
from ..queries import home as sql

NETWORK_TTL = 6 * 3600  # the list of areas and meters changes rarely
REPORTING_TTL = 3 * 3600  # past days do not change; read the big load profile table rarely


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
        circles = sorted(({"circle": r["CIRCLE"], "meters": int(r["METERS"] or 0)} for r in db.fetch_all(sql.METERS_BY_CIRCLE, {})),
                         key=lambda c: -c["meters"])
        return {
            "circles": circles,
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


def _install_column() -> str | None:
    have = {r["COLUMN_NAME"] for r in db.fetch_all(sql.MASTER_DATE_COLUMNS, {})}
    return next((c for c in sql.INSTALL_DATE_NAMES if c in have), None)


def growth(months: int = 12) -> dict:
    """Smart meters installed, total at the end of each of the last `months` months (oldest first), from the
    installation date in KR_CONSUMER_MTR_MASTER; and the target from METER_TARGET in backend/.env.
    column is None when the table has no installation date: then there are no months."""
    def compute():
        today = date.today()
        y, m = divmod(today.year * 12 + today.month - 1 - (months - 1), 12)
        start = date(y, m + 1, 1)
        target = get_settings().meter_target or None
        col = _install_column()
        if not col:
            return {"column": None, "months": [], "target": target}
        params = {"start_month": datetime(start.year, start.month, 1)}
        total = int((db.fetch_all(sql.INSTALLED_BEFORE.format(col=col), params) or [{}])[0].get("METERS") or 0)
        added = {}
        for r in db.fetch_all(sql.INSTALLED_BY_MONTH.format(col=col), params):
            d = r["MONTH"].date() if isinstance(r["MONTH"], datetime) else r["MONTH"]
            added[(d.year, d.month)] = int(r["METERS"] or 0)
        out = []
        for i in range(months):
            yy, mm = divmod(start.year * 12 + start.month - 1 + i, 12)
            n = added.get((yy, mm + 1), 0)
            total += n
            out.append({"month": f"{yy}-{mm + 1:02d}", "added": n, "total": total})
        return {"column": col, "months": out, "target": target}

    return cached(("home_growth", date.today(), months), compute, ttl=NETWORK_TTL)


def reporting(last_day: date, days: int) -> dict:
    """Meters that sent a load profile on each of `days` days ending on last_day (oldest first); 0 if none or not loaded yet."""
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

    return cached(("home_reporting", last_day, days), compute, ttl=REPORTING_TTL)


def active(day: date) -> dict:
    """Active members on one day: consumers whose meter sent a load profile that day."""
    def compute():
        rows = db.fetch_all(sql.ACTIVE_CONSUMERS, _day(day))
        return {"date": day.isoformat(), "consumers": int((rows or [{}])[0].get("CONSUMERS") or 0)}

    return cached(("home_active", day), compute)
