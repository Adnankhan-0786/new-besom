"""Consumer page: runs the Datvis consumer query and returns its rows as they are.
The page works out its figures from these rows only."""
from datetime import date, datetime
from decimal import Decimal

from .. import db, sample_data
from ..config import get_settings
from ..queries import consumer as sql


def daily_events(account_id: str | None, meter_no: str | None, from_date: date, to_date: date) -> dict:
    s = get_settings()
    if s.use_sample_data:
        rows = sample_data.consumer_daily_events(account_id, meter_no, from_date, to_date)
    else:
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
        "sample": s.use_sample_data,
        "truncated": len(rows) >= s.max_event_rows,
        "rows": [{k: _plain(v) for k, v in r.items()} for r in rows],
    }


def _plain(v):
    """Dates as 'YYYY-MM-DD', numbers as int, so the answer is plain JSON."""
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, (float, Decimal)):  # Oracle NUMBER can come back as float or Decimal
        return int(v)
    return v

