"""GET /api/health: is the backend up, and can it reach the database?"""
from fastapi import APIRouter

from .. import db
from ..config import get_settings

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health():
    if get_settings().use_sample_data:
        return {"status": "ok", "data": "sample", "database": "not used (USE_SAMPLE_DATA=true)"}
    try:
        db.ping()
        return {"status": "ok", "data": "oracle", "database": "connected"}
    except db.DatabaseError as e:
        return {"status": "error", "data": "oracle", "database": str(e)}
