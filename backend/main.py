"""MDM Suite backend. Run from the project folder:

    python -m uvicorn backend.main:app --port 8000
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .config import get_settings
from .routers import area, consumer, health

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    logging.getLogger("backend").info("Data: %s", "SAMPLE (no database, USE_SAMPLE_DATA=true)" if s.use_sample_data else "Oracle database, as set in backend/.env")
    yield
    db.close_pool()


app = FastAPI(title="MDM Suite API", version="1.0.0", lifespan=lifespan)

# Not needed when the page is opened through Vite (it forwards /api). Only for other origins.
if get_settings().cors_origins:
    app.add_middleware(CORSMiddleware, allow_origins=get_settings().cors_origins, allow_methods=["GET"], allow_headers=["*"])

app.include_router(health.router)
app.include_router(consumer.router)
app.include_router(area.router)
