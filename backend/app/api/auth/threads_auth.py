"""
Threads OAuth endpoints.

Flow:
  1. GET /api/auth/threads/login        → redirect user to Threads authorization page
  2. GET /api/auth/threads/callback     → Meta redirects here with ?code=&state=
  3. GET /api/auth/threads/me           → return stored profile for connected account
  4. POST /api/auth/threads/logout      → remove stored token
"""

import secrets
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logger import get_logger
from app.db.database import get_db
from app.models.user import ThreadsUser, PostLike
from app.services.threads_service import (
    build_authorization_url,
    exchange_code_for_token,
    get_threads_profile,
    get_threads_posts,
    create_threads_post,
    get_threads_replies,
    search_threads_posts,
    get_post_replies,
    reply_to_post,
    lookup_user_profile,
    get_mentions,
    get_post_insights,
    get_single_post,
)

router = APIRouter(prefix="/auth/threads", tags=["Threads OAuth"])
logger = get_logger("auth.threads")

# In-memory state store (good enough for single-process dev).
# Replace with Redis or DB for multi-process / production.
_pending_states: set[str] = set()


@router.get("/login")
def threads_login():
    try:
        state = secrets.token_urlsafe(32)
        _pending_states.add(state)
        auth_url = build_authorization_url(state)
        logger.info("✅ LOGIN SUCCESS | OAuth URL dibuat | state=%s | redirect_uri=%s", state[:8] + "...", settings.threads_redirect_uri)
        return {"auth_url": auth_url}
    except Exception as exc:
        logger.error("❌ LOGIN FAILED | Gagal membuat OAuth URL | error=%s", exc)
        raise HTTPException(status_code=500, detail=f"Login failed: {exc}")


@router.get("/callback")
async def threads_callback(
    code: str = Query(..., description="Authorization code from Meta"),
    state: str = Query(..., description="CSRF state token"),
    db: Session = Depends(get_db),
):
    """
    Meta redirects here after the user grants permission.
    Validates state, exchanges code for token, persists the user record,
    then redirects the browser to the frontend dashboard.
    """
    # 1. Validate CSRF state
    if state not in _pending_states:
        logger.warning("OAuth callback failed: invalid state token | state=%s", state[:8] + "...")
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state.")
    _pending_states.discard(state)

    # 2. Exchange authorization code → access token
    try:
        token_data = await exchange_code_for_token(code)
    except Exception as exc:
        logger.error("Token exchange failed: %s", exc)
        raise HTTPException(status_code=502, detail=f"Token exchange failed: {exc}")

    access_token = token_data.get("access_token")
    if not access_token:
        logger.error("No access_token in Meta response: %s", token_data)
        raise HTTPException(status_code=502, detail="No access_token in Meta response.")

    # 3. Fetch Threads profile
    try:
        profile = await get_threads_profile(access_token)
    except Exception as exc:
        logger.error("Failed to fetch Threads profile: %s", exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch Threads profile: {exc}")

    threads_user_id = str(profile.get("id", ""))
    username = profile.get("username", "")

    if not threads_user_id:
        logger.error("Missing user_id in profile response: %s", profile)
        raise HTTPException(status_code=502, detail="Missing user_id in profile response.")

    # 4. Upsert user record in DB
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()

    if user:
        user.access_token = access_token
        user.username = username
        logger.info("OAuth callback: token refreshed for user=%s (@%s)", threads_user_id, username)
    else:
        user = ThreadsUser(
            threads_user_id=threads_user_id,
            username=username,
            access_token=access_token,
        )
        db.add(user)
        logger.info("OAuth callback: new user connected | user=%s (@%s)", threads_user_id, username)

    db.commit()
    db.refresh(user)

    # 5. Redirect browser to the frontend, passing the Threads user_id as a query param
    frontend_url = f"{settings.frontend_origin}/dashboard?threads_user_id={threads_user_id}"
    logger.info("✅ CALLBACK SUCCESS | Login berhasil | user=%s (@%s) → redirect ke dashboard", threads_user_id, username)
    return RedirectResponse(url=frontend_url)


@router.get("/me")
async def threads_me(
    threads_user_id: str = Query(..., description="Threads user ID"),
    db: Session = Depends(get_db),
):
    """Return basic profile for the connected Threads account."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    # Fetch live profile data from Threads API
    try:
        from app.services.threads_service import get_threads_profile
        profile = await get_threads_profile(user.access_token)
    except Exception:
        profile = {}

    return {
        "threads_user_id": user.threads_user_id,
        "username": user.username,
        "followers_count": profile.get("followers_count"),
        "threads_count": profile.get("threads_count"),
        "connected_at": user.created_at,
    }


@router.post("/logout")
def threads_logout(
    threads_user_id: str = Query(..., description="Threads user ID"),
    db: Session = Depends(get_db),
):
    """Remove the stored token (disconnect the Threads account)."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        logger.warning("Logout attempted for unknown user=%s", threads_user_id)
        raise HTTPException(status_code=404, detail="Threads account not found.")
    db.delete(user)
    db.commit()
    logger.info("User disconnected | user=%s (@%s)", threads_user_id, user.username)
    return {"message": "Threads account disconnected successfully."}


@router.get("/posts")
async def threads_posts(
    threads_user_id: str = Query(..., description="Threads user ID"),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Fetch recent posts from the connected Threads account."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        logger.warning("Posts fetch failed: user not found | user=%s", threads_user_id)
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    try:
        posts = await get_threads_posts(user.threads_user_id, user.access_token, limit)
        logger.info("Posts fetched | user=%s (@%s) count=%d", threads_user_id, user.username, len(posts))
    except Exception as exc:
        logger.error("Failed to fetch posts | user=%s error=%s", threads_user_id, exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch posts: {exc}")
    return {"posts": posts}


class CreatePostRequest(BaseModel):
    text: str = ""
    media_type: str = "TEXT"   # TEXT | IMAGE | VIDEO
    image_url: str = ""
    video_url: str = ""


@router.post("/create-post")
async def threads_create_post(
    body: CreatePostRequest,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Publish a new thread on behalf of the connected user."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    media_type = body.media_type.upper()
    if media_type not in ("TEXT", "IMAGE", "VIDEO"):
        raise HTTPException(status_code=400, detail="media_type must be TEXT, IMAGE, or VIDEO.")
    if media_type == "TEXT" and not body.text.strip():
        raise HTTPException(status_code=400, detail="Post text cannot be empty.")
    if media_type == "IMAGE" and not body.image_url.strip():
        raise HTTPException(status_code=400, detail="image_url is required for IMAGE posts.")
    if media_type == "VIDEO" and not body.video_url.strip():
        raise HTTPException(status_code=400, detail="video_url is required for VIDEO posts.")

    try:
        result = await create_threads_post(
            user.threads_user_id,
            user.access_token,
            body.text.strip(),
            media_type=media_type,
            image_url=body.image_url.strip() or None,
            video_url=body.video_url.strip() or None,
        )
        logger.info(
            "✅ POST CREATED | user=%s (@%s) type=%s",
            threads_user_id, user.username, media_type,
        )
        return {"success": True, "post_id": result.get("id")}
    except Exception as exc:
        logger.error("❌ POST FAILED | user=%s | error=%s", threads_user_id, exc)
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/replies")
async def threads_replies(
    threads_user_id: str = Query(...),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Fetch replies to the connected user's posts."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    try:
        replies = await get_threads_replies(user.threads_user_id, user.access_token, limit)
        logger.info("Replies fetched | user=%s count=%d", threads_user_id, len(replies))
        return {"replies": replies}
    except Exception as exc:
        logger.error("Failed to fetch replies | user=%s | error=%s", threads_user_id, exc)
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/search")
async def threads_search(
    threads_user_id: str = Query(...),
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """
    Search posts by keyword.
    Without Meta App Review, only the authenticated user's own posts are returned.
    Public posts from other users require approved threads_keyword_search permission.
    """
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    try:
        posts = await search_threads_posts(user.access_token, q, limit)
        logger.info(
            "Keyword search | user=%s q=%s results=%d", threads_user_id, q, len(posts)
        )
        return {
            "posts": posts,
            "scope_note": (
                "Tanpa App Review Meta, hasil pencarian hanya menampilkan "
                "postingan milik akun kamu sendiri."
            ),
        }
    except Exception as exc:
        logger.error("Search failed | user=%s q=%s error=%s", threads_user_id, q, exc)
        raise HTTPException(status_code=502, detail=str(exc))


# ── Like endpoints ──────────────────────────────────────────────────────────
# NOTE: Threads API has no like/unlike endpoint. Likes are stored locally in
# our own database so state persists across refreshes.

@router.get("/likes")
def get_likes(
    threads_user_id: str = Query(...),
    post_ids: str = Query(..., description="Comma-separated post IDs"),
    db: Session = Depends(get_db),
):
    """Return which post IDs the user has liked (from local DB)."""
    ids = [p.strip() for p in post_ids.split(",") if p.strip()]
    liked = db.query(PostLike.post_id).filter(
        PostLike.threads_user_id == threads_user_id,
        PostLike.post_id.in_(ids),
    ).all()
    return {"liked_post_ids": [row.post_id for row in liked]}


@router.post("/likes/{post_id}")
def like_post(
    post_id: str,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Like a post (stored locally — Threads API has no like endpoint)."""
    existing = db.query(PostLike).filter(
        PostLike.threads_user_id == threads_user_id,
        PostLike.post_id == post_id,
    ).first()
    if existing:
        return {"liked": True, "message": "Already liked."}
    db.add(PostLike(threads_user_id=threads_user_id, post_id=post_id))
    db.commit()
    logger.info("❤ LIKED | user=%s post=%s", threads_user_id, post_id)
    return {"liked": True}


@router.delete("/likes/{post_id}")
def unlike_post(
    post_id: str,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Unlike a post (removes from local DB)."""
    existing = db.query(PostLike).filter(
        PostLike.threads_user_id == threads_user_id,
        PostLike.post_id == post_id,
    ).first()
    if not existing:
        return {"liked": False, "message": "Not liked."}
    db.delete(existing)
    db.commit()
    logger.info("💔 UNLIKED | user=%s post=%s", threads_user_id, post_id)
    return {"liked": False}


# ── Reply endpoints ─────────────────────────────────────────────────────────

@router.get("/posts/{post_id}")
async def get_post(
    post_id: str,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Fetch a single post by its Threads media ID."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    try:
        post = await get_single_post(post_id, user.access_token)
        return post
    except Exception as exc:
        logger.error("Get post failed | post=%s | error=%s", post_id, exc)
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/posts/{post_id}/replies")
async def get_replies(
    post_id: str,
    threads_user_id: str = Query(...),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Fetch top-level replies for a post. Requires threads_read_replies scope."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    try:
        replies = await get_post_replies(post_id, user.access_token, limit)
        logger.info(
            "Replies fetched | user=%s post=%s count=%d",
            threads_user_id, post_id, len(replies),
        )
        return {"replies": replies}
    except Exception as exc:
        logger.error("Get replies failed | post=%s | error=%s", post_id, exc)
        raise HTTPException(status_code=502, detail=str(exc))


class ReplyRequest(BaseModel):
    text: str


@router.post("/posts/{post_id}/replies")
async def post_reply(
    post_id: str,
    body: ReplyRequest,
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """Post a reply to a specific Threads post via the official API."""
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Reply text cannot be empty.")
    try:
        result = await reply_to_post(
            user.threads_user_id,
            user.access_token,
            post_id,
            body.text.strip(),
        )
        logger.info(
            "✅ REPLY SENT | user=%s (@%s) post=%s",
            threads_user_id, user.username, post_id,
        )
        return {"success": True, "reply_id": result.get("id")}
    except Exception as exc:
        logger.error(
            "❌ REPLY FAILED | user=%s post=%s | error=%s",
            threads_user_id, post_id, exc,
        )
        raise HTTPException(status_code=502, detail=str(exc))


# ── User profile lookup ──────────────────────────────────────────────────────

@router.get("/user-lookup")
async def user_lookup(
    threads_user_id: str = Query(...),
    username: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
):
    """
    Look up a public Threads profile by exact username.
    Requires threads_profile_discovery permission.
    Only works for public profiles with 100+ followers or official Meta accounts.
    Without that permission, only the authenticated user's own profile is returned.
    """
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    # If searching for own username, return from DB directly
    if username.lower() == (user.username or "").lower():
        profile = await get_threads_profile(user.access_token)
        logger.info("User lookup (self) | user=%s q=%s", threads_user_id, username)
        return {
            "found": True,
            "is_self": True,
            "profile": {
                "username": profile.get("username"),
                "name": profile.get("name"),
                "biography": profile.get("threads_biography"),
                "is_verified": profile.get("is_verified", False),
            },
        }

    # Try profile_lookup for other users
    try:
        profile = await lookup_user_profile(username, user.access_token)
        logger.info("User lookup success | user=%s q=%s", threads_user_id, username)
        return {"found": True, "is_self": False, "profile": profile}
    except RuntimeError as exc:
        # 400 means not found or no permission
        logger.warning("User lookup failed | user=%s q=%s | %s", threads_user_id, username, exc)
        return {
            "found": False,
            "is_self": False,
            "profile": None,
            "note": (
                "Profil tidak ditemukan. Kemungkinan: username tidak tepat, "
                "profil privat/kurang dari 100 followers, atau butuh permission "
                "threads_profile_discovery yang belum di-review Meta."
            ),
        }


# ── Activity endpoint ────────────────────────────────────────────────────────

@router.get("/activity")
async def get_activity(
    threads_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    """
    Aggregate activity for the user:
    - replies received on their posts
    - mentions (@username in other posts)
    - per-post insights (likes, replies, reposts) for recent posts
    """
    user = db.query(ThreadsUser).filter(
        ThreadsUser.threads_user_id == threads_user_id
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Threads account not connected.")

    token = user.access_token
    result = {
        "replies": [],
        "mentions": [],
        "post_insights": [],
        "errors": [],
    }

    # 1. Replies to user's posts
    try:
        result["replies"] = await get_threads_replies(threads_user_id, token, limit=30)
    except Exception as exc:
        result["errors"].append({"source": "replies", "detail": str(exc)})

    # 2. Mentions
    try:
        result["mentions"] = await get_mentions(token, limit=20)
    except Exception as exc:
        result["errors"].append({"source": "mentions", "detail": str(exc)})

    # 3. Per-post insights for the 5 most recent posts
    try:
        posts = await get_threads_posts(threads_user_id, token, limit=5)
        insights_list = []
        for post in posts:
            try:
                ins = await get_post_insights(post["id"], token)
                insights_list.append({
                    "post_id":   post["id"],
                    "text":      post.get("text", ""),
                    "timestamp": post.get("timestamp"),
                    "likes":     ins.get("likes", 0),
                    "replies":   ins.get("replies", 0),
                    "reposts":   ins.get("reposts", 0),
                    "quotes":    ins.get("quotes", 0),
                })
            except Exception:
                pass   # skip posts where insights aren't available
        result["post_insights"] = insights_list
    except Exception as exc:
        result["errors"].append({"source": "post_insights", "detail": str(exc)})

    logger.info(
        "Activity fetched | user=%s replies=%d mentions=%d insights=%d errors=%d",
        threads_user_id,
        len(result["replies"]),
        len(result["mentions"]),
        len(result["post_insights"]),
        len(result["errors"]),
    )
    return result
