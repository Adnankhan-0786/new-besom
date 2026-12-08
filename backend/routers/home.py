"""Home page:
GET /api/home/network     totals (DISCOMs, zones, circles, sections, consumers) and one row per circle
GET /api/home/reporting   meters that sent a load profile, per day, and in all, for the last few days (default 14 up to yesterday)
GET /api/home/growth      meters installed till the end of each month (install-date column of the master table)
GET /api/home/active      active members: consumers whose meter sent a load profile on one day (default yesterday)
"""
from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query

from ..db import DatabaseError
from ..services import home_service

router = APIRouter(prefix="/api/home", tags=["home"])


@router.get("/network")
def network():
    try:
        return home_service.network()
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/growth")
def growth(months: int = Query(12, ge=2, le=36, description="How many months, this month last")):
    try:
        return home_service.growth(months)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/reporting")
def reporting(
    days: int = Query(14, ge=2, le=31, description="How many days"),
    end: date | None = Query(None, description="Last day, YYYY-MM-DD (default yesterday)"),
):
    end = end or date.today() - timedelta(days=1)
    if end > date.today():
        raise HTTPException(422, "The date cannot be in the future.")
    try:
        return home_service.reporting(end, days)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e


@router.get("/active")
def active(day: date | None = Query(None, alias="date", description="The day, YYYY-MM-DD (default yesterday)")):
    day = day or date.today() - timedelta(days=1)
    if day > date.today():
        raise HTTPException(422, "The date cannot be in the future.")
    try:
        return home_service.active(day)
    except DatabaseError as e:
        raise HTTPException(503, str(e)) from e
