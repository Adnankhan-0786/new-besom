"""GET /api/health: is the backend up, and can it reach the database?"""
from fastapi import APIRouter

from .. import db

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health():
    try:
        db.ping()
        return {"status": "ok", "database": "connected"}
    except db.DatabaseError as e:
        return {"status": "error", "database": str(e)}
