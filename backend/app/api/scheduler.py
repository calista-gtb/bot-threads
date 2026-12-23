"""
Scheduler API
=============
CRUD untuk ScheduledPost dan PostingPreset, plus AI content generation.

Endpoints:
  POST   /api/scheduler/posts               → buat jadwal baru (satu atau banyak)
  GET    /api/scheduler/posts               → list jadwal milik user
  PATCH  /api/scheduler/posts/{id}/cancel   → batalkan jadwal
  DELETE /api/scheduler/posts/{id}          → hapus jadwal

  GET    /api/scheduler/presets             → list preset user
  POST   /api/scheduler/presets             → buat preset baru
  PUT    /api/scheduler/presets/{id}        → edit preset
  DELETE /api/scheduler/presets/{id}        → hapus preset
  PATCH  /api/scheduler/presets/{id}/default → set sebagai default

  POST   /api/scheduler/ai/generate         → generate konten via AI
"""

import os
import json
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.logger import get_logger
from app.db.database import get_db
from app.models.user import ThreadsUser, ScheduledPost, PostingPreset

router = APIRouter(prefix="/scheduler", tags=["Scheduler"])
logger = get_logger("scheduler.api")


# ─────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────

def _require_user(threads_user_id: str, db: Session) -> ThreadsUser:
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    return user


def _post_to_dict(p: ScheduledPost) -> dict:
    return {
        "id": p.id,
        "threads_user_id": p.threads_user_id,
        "text": p.text,
        "media_type": p.media_type,
        "image_url": p.image_url,
        "video_url": p.video_url,
        "scheduled_at": p.scheduled_at.isoformat() + "Z" if p.scheduled_at else None,
        "status": p.status,
        "threads_post_id": p.threads_post_id,
        "error_message": p.error_message,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


def _preset_to_dict(p: PostingPreset) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "times": p.times_json,
        "active_days": p.active_days_json,
        "timezone": p.timezone,
        "is_default": p.is_default,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


# ─────────────────────────────────────────────
#  Scheduled Posts
# ─────────────────────────────────────────────

class ScheduledPostCreate(BaseModel):
    text: str
    scheduled_at: str          # ISO8601 datetime string
    media_type: str = "TEXT"
    image_url: str = ""
    video_url: str = ""


class BulkScheduleRequest(BaseModel):
    posts: List[ScheduledPostCreate]


@router.post("/posts")
def create_scheduled_posts(
    body: BulkScheduleRequest,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Create one or more scheduled posts."""
    _require_user(threads_user_id, db)
    created = []
    for item in body.posts:
        try:
            dt = datetime.fromisoformat(item.scheduled_at.replace("Z", "+00:00"))
            dt_naive = dt.astimezone(timezone.utc).replace(tzinfo=None)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid datetime: {item.scheduled_at}")
        post = ScheduledPost(
            threads_user_id=threads_user_id,
            text=item.text.strip(),
            media_type=item.media_type.upper(),
            image_url=item.image_url.strip() or None,
            video_url=item.video_url.strip() or None,
            scheduled_at=dt_naive,
            status="scheduled",
        )
        db.add(post)
        created.append(post)
    db.commit()
    for p in created:
        db.refresh(p)
    logger.info("Created %d scheduled post(s) for user=%s", len(created), threads_user_id)
    return {"created": [_post_to_dict(p) for p in created]}


@router.get("/posts")
def list_scheduled_posts(
    threads_user_id: str = Query(...),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """List scheduled posts for user, optionally filtered by status."""
    _require_user(threads_user_id, db)
    q = db.query(ScheduledPost).filter(
        ScheduledPost.threads_user_id == threads_user_id
    )
    if status:
        q = q.filter(ScheduledPost.status == status)
    posts = q.order_by(ScheduledPost.scheduled_at).all()
    return {"posts": [_post_to_dict(p) for p in posts]}


@router.patch("/posts/{post_id}/cancel")
def cancel_scheduled_post(
    post_id: int,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Cancel a scheduled post (only if still 'scheduled')."""
    _require_user(threads_user_id, db)
    post = db.query(ScheduledPost).filter(
        ScheduledPost.id == post_id,
        ScheduledPost.threads_user_id == threads_user_id,
    ).first()
    if not post:
        raise HTTPException(status_code=404, detail="Scheduled post not found.")
    if post.status != "scheduled":
        raise HTTPException(status_code=400, detail=f"Cannot cancel post with status '{post.status}'.")
    post.status = "cancelled"
    db.commit()
    db.refresh(post)
    logger.info("Cancelled scheduled post id=%s user=%s", post_id, threads_user_id)
    return _post_to_dict(post)


@router.delete("/posts/{post_id}")
def delete_scheduled_post(
    post_id: int,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    post = db.query(ScheduledPost).filter(
        ScheduledPost.id == post_id,
        ScheduledPost.threads_user_id == threads_user_id,
    ).first()
    if not post:
        raise HTTPException(status_code=404, detail="Scheduled post not found.")
    db.delete(post)
    db.commit()
    return {"deleted": True}


# ─────────────────────────────────────────────
#  Posting Presets
# ─────────────────────────────────────────────

DEFAULT_PRESETS = [
    {
        "name": "3 Kali Sehari",
        "times": ["08:00", "12:00", "19:00"],
        "active_days": [0, 1, 2, 3, 4, 5, 6],
    },
    {
        "name": "2 Kali Sehari",
        "times": ["09:00", "17:00"],
        "active_days": [0, 1, 2, 3, 4, 5, 6],
    },
    {
        "name": "1 Kali Sehari",
        "times": ["19:00"],
        "active_days": [0, 1, 2, 3, 4, 5, 6],
    },
]


class PresetCreate(BaseModel):
    name: str
    times: List[str]            # e.g. ["08:00", "12:00"]
    active_days: List[int]      # 0=Mon … 6=Sun
    timezone: str = "Asia/Jakarta"
    is_default: bool = False


@router.get("/presets")
def list_presets(
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    presets = db.query(PostingPreset).filter(
        PostingPreset.threads_user_id == threads_user_id
    ).order_by(PostingPreset.created_at).all()

    # Seed defaults for first-time users
    if not presets:
        for i, dp in enumerate(DEFAULT_PRESETS):
            preset = PostingPreset(
                threads_user_id=threads_user_id,
                name=dp["name"],
                times_json=dp["times"],
                active_days_json=dp["active_days"],
                timezone="Asia/Jakarta",
                is_default=(i == 0),
            )
            db.add(preset)
        db.commit()
        presets = db.query(PostingPreset).filter(
            PostingPreset.threads_user_id == threads_user_id
        ).order_by(PostingPreset.created_at).all()

    return {"presets": [_preset_to_dict(p) for p in presets]}


@router.post("/presets")
def create_preset(
    body: PresetCreate,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    if body.is_default:
        # Unset current default
        db.query(PostingPreset).filter(
            PostingPreset.threads_user_id == threads_user_id,
            PostingPreset.is_default == True,
        ).update({"is_default": False})
    preset = PostingPreset(
        threads_user_id=threads_user_id,
        name=body.name,
        times_json=body.times,
        active_days_json=body.active_days,
        timezone=body.timezone,
        is_default=body.is_default,
    )
    db.add(preset)
    db.commit()
    db.refresh(preset)
    logger.info("Created preset '%s' for user=%s", body.name, threads_user_id)
    return _preset_to_dict(preset)


@router.put("/presets/{preset_id}")
def update_preset(
    preset_id: int,
    body: PresetCreate,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    preset = db.query(PostingPreset).filter(
        PostingPreset.id == preset_id,
        PostingPreset.threads_user_id == threads_user_id,
    ).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found.")
    if body.is_default:
        db.query(PostingPreset).filter(
            PostingPreset.threads_user_id == threads_user_id,
            PostingPreset.is_default == True,
        ).update({"is_default": False})
    preset.name = body.name
    preset.times_json = body.times
    preset.active_days_json = body.active_days
    preset.timezone = body.timezone
    preset.is_default = body.is_default
    db.commit()
    db.refresh(preset)
    return _preset_to_dict(preset)


@router.delete("/presets/{preset_id}")
def delete_preset(
    preset_id: int,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    preset = db.query(PostingPreset).filter(
        PostingPreset.id == preset_id,
        PostingPreset.threads_user_id == threads_user_id,
    ).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found.")
    db.delete(preset)
    db.commit()
    return {"deleted": True}


@router.patch("/presets/{preset_id}/default")
def set_default_preset(
    preset_id: int,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    _require_user(threads_user_id, db)
    db.query(PostingPreset).filter(
        PostingPreset.threads_user_id == threads_user_id,
    ).update({"is_default": False})
    preset = db.query(PostingPreset).filter(
        PostingPreset.id == preset_id,
        PostingPreset.threads_user_id == threads_user_id,
    ).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found.")
    preset.is_default = True
    db.commit()
    db.refresh(preset)
    return _preset_to_dict(preset)


# ─────────────────────────────────────────────
#  AI Content Generator
# ─────────────────────────────────────────────

class AIGenerateRequest(BaseModel):
    category: str
    prompt: str
    tone: str = "formal"        # formal | lucu | edukasi
    count: int = 5              # 5 | 10 | 15


class AIGenerateResponse(BaseModel):
    posts: List[str]
    provider: str
    note: Optional[str] = None


@router.post("/ai/generate")
async def ai_generate(
    body: AIGenerateRequest,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """
    Generate post ideas using AI.
    API keys are read from backend/.env via pydantic-settings.
    Keys are never logged or returned to the frontend.
    """
    from app.core.config import settings as app_settings

    _require_user(threads_user_id, db)

    openai_key = (app_settings.openai_api_key or "").strip()
    gemini_key = (app_settings.gemini_api_key or "").strip()

    # Log presence only — never log the actual key value
    logger.info("AI generate request | user=%s | openai=%s | gemini=%s",
                threads_user_id,
                "set" if openai_key else "not set",
                "set" if gemini_key else "not set")

    if not openai_key and not gemini_key:
        raise HTTPException(
            status_code=503,
            detail={
                "message": "AI API key belum dikonfigurasi.",
                "instructions": (
                    "Tambahkan salah satu key berikut ke file backend/.env:\n"
                    "  OPENAI_API_KEY=sk-...\n"
                    "  GEMINI_API_KEY=AIzaSy...\n"
                    "Kemudian restart backend.\n\n"
                    "Catatan: Gemini API key yang valid dimulai dengan 'AIzaSy'.\n"
                    "Dapatkan key di: https://aistudio.google.com/app/apikeys"
                ),
            },
        )

    tone_map = {
        "formal":  "formal dan profesional",
        "lucu":    "santai, lucu, dan menghibur",
        "edukasi": "edukatif, informatif, dan mudah dipahami",
    }
    tone_desc = tone_map.get(body.tone, body.tone)

    system_prompt = (
        f"Kamu adalah content creator Threads berbahasa Indonesia. "
        f"Buat tepat {body.count} postingan pendek (maks 500 karakter per postingan) "
        f"untuk kategori '{body.category}'. "
        f"Gaya bahasa: {tone_desc}. "
        f"Instruksi tambahan dari pengguna: {body.prompt}. "
        f"PENTING: Output harus berupa JSON array of strings saja, "
        f"tanpa penomoran, tanpa markdown, tanpa penjelasan tambahan. "
        f'Contoh format: ["postingan pertama", "postingan kedua"]'
    )

    # ── Try OpenAI ──────────────────────────────────────────────────────────
    if openai_key:
        try:
            import httpx
            headers = {
                "Authorization": f"Bearer {openai_key}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": system_prompt}],
                "temperature": 0.8,
                "response_format": {"type": "json_object"},
            }
            async with httpx.AsyncClient(timeout=30) as client:
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers=headers,
                    json=payload,
                )
            if r.status_code == 200:
                raw = r.json()["choices"][0]["message"]["content"]
                # Handle both array and object responses
                parsed = json.loads(raw)
                posts = parsed if isinstance(parsed, list) else list(parsed.values())[0]
                logger.info("AI generated %d posts via OpenAI | user=%s", len(posts), threads_user_id)
                return {"posts": posts[:body.count], "provider": "openai"}
            else:
                err_detail = r.json().get("error", {}).get("message", r.text)
                logger.error("OpenAI error (status %s): %s", r.status_code, err_detail)
                raise HTTPException(status_code=502,
                    detail=f"OpenAI error: {err_detail}")
        except HTTPException:
            raise
        except Exception as exc:
            logger.error("OpenAI generation failed: %s", exc)
            raise HTTPException(status_code=502, detail=f"OpenAI gagal: {exc}")

    # ── Try Gemini ──────────────────────────────────────────────────────────
    if gemini_key:
        import asyncio as _asyncio

        # Free-tier models available December 2026, ordered by preference
        GEMINI_MODELS = [
            "gemini-3.8-flash",
            "gemini-3.5-flash-lite",
            "gemini-3.6-flash",
        ]

        def _gemini_error_message(status: int, body: str) -> str:
            """Return a user-friendly error message based on HTTP status."""
            try:
                api_msg = json.loads(body).get("error", {}).get("message", "")
            except Exception:
                api_msg = body[:200]

            if status == 400:
                return f"Permintaan tidak valid (400). Detail: {api_msg}"
            if status in (401, 403):
                return f"Autentikasi/izin Gemini gagal ({status}). Periksa GEMINI_API_KEY di .env."
            if status == 404:
                return f"Model tidak ditemukan (404). Detail: {api_msg}"
            if status == 429:
                return "Batas kuota/penggunaan Gemini tercapai (429). Coba lagi nanti."
            if status == 503:
                return "Layanan Gemini sedang sibuk (503). Akan dicoba ulang otomatis."
            return f"Gemini error ({status}): {api_msg or body[:200]}"

        last_error = None
        for model_name in GEMINI_MODELS:
            MAX_RETRIES = 3  # 1 attempt + 2 retries for 503
            for attempt in range(MAX_RETRIES):
                try:
                    import httpx
                    url = (
                        "https://generativelanguage.googleapis.com/v1/models/"
                        f"{model_name}:generateContent"
                    )
                    headers = {
                        "x-goog-api-key": gemini_key,
                        "Content-Type": "application/json",
                    }
                    payload = {
                        "contents": [{"parts": [{"text": system_prompt}]}],
                        "generationConfig": {"temperature": 0.8},
                    }
                    async with httpx.AsyncClient(timeout=60) as client:
                        r = await client.post(url, headers=headers, json=payload)

                    if r.status_code == 404:
                        logger.warning("Gemini model not found: %s — trying next", model_name)
                        last_error = _gemini_error_message(404, r.text)
                        break  # try next model

                    if r.status_code == 503:
                        wait = 2 ** attempt  # 1s, 2s, 4s
                        logger.warning("Gemini 503 (model=%s, attempt=%d/%d) — retry in %ds",
                                       model_name, attempt + 1, MAX_RETRIES, wait)
                        last_error = _gemini_error_message(503, r.text)
                        if attempt < MAX_RETRIES - 1:
                            await _asyncio.sleep(wait)
                            continue
                        else:
                            break  # exhausted retries for this model

                    if r.status_code != 200:
                        last_error = _gemini_error_message(r.status_code, r.text)
                        logger.error("Gemini error (status=%s, model=%s): %s",
                                     r.status_code, model_name, last_error)
                        break  # non-retryable error — try next model

                    # ── Success ──────────────────────────────────────────
                    raw = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                    raw = raw.strip()
                    # Strip markdown code fences
                    if raw.startswith("```"):
                        lines = raw.split("\n")
                        raw = "\n".join(lines[1:])          # drop first line (```json)
                        raw = raw.rsplit("```", 1)[0].strip()

                    parsed = json.loads(raw)
                    posts = parsed if isinstance(parsed, list) else list(parsed.values())[0]
                    if not isinstance(posts, list):
                        raise ValueError("Unexpected AI response format")

                    logger.info("✅ AI generated %d posts via Gemini model=%s | user=%s",
                                len(posts), model_name, threads_user_id)
                    return {
                        "posts": [str(p).strip() for p in posts[:body.count]],
                        "provider": f"gemini/{model_name}",
                    }

                except HTTPException:
                    raise
                except json.JSONDecodeError as exc:
                    logger.error("Gemini JSON parse failed (model=%s): %s", model_name, exc)
                    last_error = f"Format respons tidak valid dari {model_name}. Coba lagi."
                    break  # try next model
                except Exception as exc:
                    logger.error("Gemini request exception (model=%s, attempt=%d): %s",
                                 model_name, attempt + 1, exc)
                    last_error = str(exc)
                    break

        raise HTTPException(
            status_code=502,
            detail=f"Semua model Gemini gagal. Error terakhir: {last_error}",
        )

    raise HTTPException(status_code=502, detail="Semua provider AI gagal.")
