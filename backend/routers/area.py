"""Demand and Load pages:
GET /api/hierarchy        circles, divisions and subdivisions for the filters
GET /api/demand/daily     Datvis query 5 for one date (meters over contract demand per subdivision)
GET /api/load/daily       Datvis query 6 for one date (consumers and total consumption per subdivision)
GET /api/demand/trend     query 5 over all circles, one total per day, for the last few days (default 7 up to yesterday)
"""
import re
from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query

from ..db import DatabaseError
from ..services import area_service

router = APIRouter(prefix="/api", tags=["area"])

# Area names come from the database (/api/hierarchy), so any printable text is allowed: they are sent to the
# query as bind parameters, never pasted into the SQL. Control characters and very long values are refused.
# The value is passed on exactly as received (no trimming), so a name stored with a trailing space still matches.
BAD = re.compile(r"[\x00-\x1f\x7f]")


def _name(value: str | None, label: str) -> str | None:
    if value is None or not value.strip():
        return None
    if len(value) > 200 or BAD.search(value):
        raise HTTPException(422, f"{label} is not a valid name.")
    return value


def _checked(day: date, circle, division, subdivision):
    if day > date.today():
        raise HTTPException(422, "The date cannot be in the future.")
    return day, _name(circle, "Circle"), _name(division, "Division"), _name(subdivision, "Subdivision")


@router.get("/hierarchy")
def hierarchy():
    try:
        return area_service.hierarchy()
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/demand/daily")
def demand_daily(
    date_: date = Query(..., alias="date", description="The day, YYYY-MM-DD"),
    circle: str | None = Query(None), division: str | None = Query(None), subdivision: str | None = Query(None),
):
    try:
        return area_service.demand_daily(*_checked(date_, circle, division, subdivision))
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/load/daily")
def load_daily(
    date_: date = Query(..., alias="date", description="The day, YYYY-MM-DD"),
    circle: str | None = Query(None), division: str | None = Query(None), subdivision: str | None = Query(None),
):
    try:
        return area_service.load_daily(*_checked(date_, circle, division, subdivision))
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/demand/trend")
def demand_trend(
    days: int = Query(7, ge=2, le=31, description="How many days"),
    end: date | None = Query(None, description="Last day, YYYY-MM-DD (default yesterday)"),
):
    end = end or date.today() - timedelta(days=1)
    if end > date.today():
        raise HTTPException(422, "The date cannot be in the future.")
    try:
        return area_service.demand_trend(end, days)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e
