"""GET /api/consumer/timeline: the Datvis consumer query, one row per meter per day with events.
GET /api/consumer/network:  power failures and restorations on one day over all consumers (default yesterday)."""
import re
from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query

from ..config import get_settings
from ..db import DatabaseError
from ..services import consumer_service

router = APIRouter(prefix="/api/consumer", tags=["consumer"])

# Account IDs and meter numbers: letters, digits and - / only.
ID_PATTERN = re.compile(r"^[A-Za-z0-9/-]{1,30}$")


def _clean(value: str | None, name: str) -> str | None:
    value = (value or "").strip().upper()
    if not value:
        return None
    if not ID_PATTERN.match(value):
        raise HTTPException(422, f"{name} can have only letters, digits, - and /.")
    return value


@router.get("/timeline")
def timeline(
    account_id: str | None = Query(None, description="Account ID"),
    meter_no: str | None = Query(None, description="Meter serial number"),
    from_date: date = Query(..., description="First day, YYYY-MM-DD"),
    to_date: date = Query(..., description="Last day, YYYY-MM-DD"),
):
    account_id = _clean(account_id, "Account ID")
    meter_no = _clean(meter_no, "Meter Sr. No.")
    if not account_id and not meter_no:
        raise HTTPException(422, "Enter an account ID or a meter serial number.")
    if from_date > to_date:
        raise HTTPException(422, "The From date must be on or before the To date.")
    if to_date > date.today():
        raise HTTPException(422, "The To date cannot be in the future.")
    days = get_settings().max_period_days
    if (to_date - from_date).days >= days:
        raise HTTPException(422, f"Choose a period of at most {days} days.")

    try:
        return consumer_service.daily_events(account_id, meter_no, from_date, to_date)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/network")
def network(day: date | None = Query(None, alias="date", description="The day, YYYY-MM-DD (default yesterday)")):
    day = day or date.today() - timedelta(days=1)
    if day > date.today():
        raise HTTPException(422, "The date cannot be in the future.")
    try:
        return consumer_service.network_day(day)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e
