"""
Auto Like endpoints.

GET  /api/auto-like/settings          → baca status auto_like user
PUT  /api/auto-like/settings          → ubah status auto_like
POST /api/auto-like/run               → jalankan satu siklus (dry-run)
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.logger import get_logger
from app.db.database import get_db
from app.models.user import ThreadsUser, BotSettings
from app.services.auto_like_service import run_auto_like_cycle

router = APIRouter(prefix="/auto-like", tags=["Auto Like"])
logger = get_logger("auto_like.api")


def _get_or_create_settings(db: Session, threads_user_id: str) -> BotSettings:
    """Return existing BotSettings row, or create a default one."""
    settings = db.query(BotSettings).filter(
        BotSettings.threads_user_id == threads_user_id
    ).first()
    if not settings:
        settings = BotSettings(threads_user_id=threads_user_id, auto_like=False)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("/settings")
def get_auto_like_settings(
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Baca status auto_like untuk user yang sedang login."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    settings = _get_or_create_settings(db, threads_user_id)
    return {
        "threads_user_id": threads_user_id,
        "auto_like":       settings.auto_like,
        "updated_at":      settings.updated_at,
    }


class AutoLikeUpdate(BaseModel):
    auto_like: bool


@router.put("/settings")
def update_auto_like_settings(
    body: AutoLikeUpdate,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Ubah status auto_like."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    settings = _get_or_create_settings(db, threads_user_id)
    old = settings.auto_like
    settings.auto_like = body.auto_like
    db.commit()
    db.refresh(settings)

    status = "ON" if body.auto_like else "OFF"
    logger.info(
        "⚙️  Auto Like %s | user=%s (@%s) | %s → %s",
        status, threads_user_id, user.username, old, body.auto_like,
    )
    return {
        "threads_user_id": threads_user_id,
        "auto_like":       settings.auto_like,
        "updated_at":      settings.updated_at,
    }


@router.post("/run")
async def run_auto_like(
    threads_user_id: str = Query(...),
    dry_run: bool = Query(True, description="True = hanya log, tidak like sungguhan"),
    db: Session = Depends(get_db),
):
    """
    Jalankan satu siklus Auto Like secara manual.
    Berguna untuk test tanpa menunggu scheduler.
    dry_run=true  → hanya log
    dry_run=false → (belum tersedia — menunggu dukungan API Threads)
    """
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    settings = _get_or_create_settings(db, threads_user_id)
    if not settings.auto_like:
        return {"message": "Auto Like sedang OFF. Aktifkan terlebih dahulu.", "ran": False}

    summary = await run_auto_like_cycle(
        threads_user_id=user.threads_user_id,
        username=user.username or "",
        access_token=user.access_token,
        dry_run=dry_run,
    )
    return {"ran": True, "dry_run": dry_run, "summary": summary}
