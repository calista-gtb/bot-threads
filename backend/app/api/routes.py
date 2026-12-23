from fastapi import APIRouter

from app.api.auth.threads_auth import router as threads_auth_router
from app.api.auto_like import router as auto_like_router
from app.api.scheduler import router as scheduler_router

router = APIRouter()

router.include_router(threads_auth_router)
router.include_router(auto_like_router)
router.include_router(scheduler_router)


@router.get("/")
def api_root():
    return {"message": "Bot Threads API is running"}


@router.get("/threads/status")
def threads_status():
    return {
        "connected": False,
        "message": "Threads OAuth belum dikonfigurasi."
    }
