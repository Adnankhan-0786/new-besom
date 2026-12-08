"""Consumer page: runs the Datvis consumer query and returns its rows as they are.
The page works out its figures from these rows only."""
from datetime import date, datetime
from decimal import Decimal

from .. import db
from ..cache import cached
from ..config import get_settings
from ..queries import consumer as sql


def daily_events(account_id: str | None, meter_no: str | None, from_date: date, to_date: date) -> dict:
    s = get_settings()
    # The same filters as the old project (_build_filters), as bind parameters.
    filters, params = [], {}
    if account_id:
        filters.append("AND TMP.ACCOUNT_ID = :account_id")
        params["account_id"] = account_id
    if meter_no:
        filters.append("AND TMP.METER_SERIALNO = :meter_no")
        params["meter_no"] = meter_no
    filters.append("AND EVT.EVENT_DATETIME >= TO_DATE(:from_date, 'YYYY-MM-DD')")
    filters.append("AND EVT.EVENT_DATETIME < TO_DATE(:to_date, 'YYYY-MM-DD') + 1")
    params["from_date"] = from_date.isoformat()
    params["to_date"] = to_date.isoformat()
    params["max_rows"] = s.max_event_rows
    rows = db.fetch_all(sql.CONSUMER_DAILY_EVENTS.format(filters=" ".join(filters)), params, max_rows=s.max_event_rows)

    return {
        "truncated": len(rows) >= s.max_event_rows,
        "rows": [{k: _plain(v) for k, v in r.items()} for r in rows],
    }


def network_day(day: date) -> dict:
    """Power failures and restorations on one day over all consumer meters (kept for a few minutes)."""
    def compute():
        rows = db.fetch_all(sql.NETWORK_DAY_EVENTS, {"day": day.isoformat()})
        r = rows[0] if rows else {}
        return {"date": day.isoformat(), "failures": int(r.get("FAILURE_CNT") or 0), "restored": int(r.get("RESTORE_CNT") or 0)}

    return cached(("network_day", day), compute)


def _plain(v):
    """Dates as 'YYYY-MM-DD', numbers as int, so the answer is plain JSON."""
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, (float, Decimal)):  # Oracle NUMBER can come back as float or Decimal
        return int(v)
    return v

