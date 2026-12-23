import time
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.logger import setup_logging, get_logger
from app.api.routes import router as api_router
from app.db.database import init_db
from app.services.scheduler_service import run_scheduler_tick

setup_logging()
logger = get_logger("app")

_scheduler = BackgroundScheduler(timezone="UTC")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("=== Bot Threads API starting up ===")
    init_db()
    logger.info("Database tables verified/created.")
    _scheduler.add_job(run_scheduler_tick, "interval", minutes=1, id="post_scheduler")
    _scheduler.start()
    logger.info("⏰ Post scheduler started (every 60s).")
    yield
    _scheduler.shutdown(wait=False)
    logger.info("=== Bot Threads API shutting down ===")


app = FastAPI(title=settings.app_name, lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log every incoming request and its response status + duration."""
    start = time.monotonic()
    response = await call_next(request)
    duration_ms = (time.monotonic() - start) * 1000
    logger.info(
        "%s %s → %s (%.1fms) | client=%s",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
        request.client.host if request.client else "unknown",
    )
    return response


app.include_router(api_router, prefix="/api")


@app.get("/health")
def health_check():
    logger.debug("Health check called.")
    return {"status": "ok"}
