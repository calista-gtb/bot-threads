"""
Threads OAuth + API service.

Uses only Meta's official Threads API endpoints.
Passwords are never requested or stored.
"""

import httpx
from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger("threads.service")

THREADS_AUTH_URL = "https://threads.net/oauth/authorize"
THREADS_TOKEN_URL = "https://graph.threads.net/oauth/access_token"
THREADS_PROFILE_URL = "https://graph.threads.net/v1.0/me"


def build_authorization_url(state: str) -> str:
    """Return the Threads OAuth authorization URL the user must visit."""
    params = {
        "client_id": settings.threads_app_id,
        "redirect_uri": settings.threads_redirect_uri,
        "scope": "threads_basic",
        "response_type": "code",
        "state": state,
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return f"{THREADS_AUTH_URL}?{query}"


async def exchange_code_for_token(code: str) -> dict:
    """
    Exchange the authorization code for a short-lived access token.
    Returns the full token response dict from Meta.
    """
    payload = {
        "client_id": settings.threads_app_id,
        "client_secret": settings.threads_app_secret,
        "grant_type": "authorization_code",
        "redirect_uri": settings.threads_redirect_uri,
        "code": code,
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(THREADS_TOKEN_URL, data=payload)
        if response.status_code >= 400:
            logger.error(
                "Token exchange failed | status=%s | response=%s",
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                f"Meta token exchange error ({response.status_code}): {response.text}"
            )
        return response.json()


async def get_threads_profile(access_token: str) -> dict:
    """
    Fetch basic profile info (user_id, username) from the Threads Graph API.
    """
    params = {
        "fields": "id,username",
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(THREADS_PROFILE_URL, params=params)
        if response.status_code >= 400:
            logger.error(
                "Profile fetch failed | status=%s | response=%s",
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                f"Meta profile error ({response.status_code}): {response.text}"
            )
        return response.json()


async def get_threads_posts(threads_user_id: str, access_token: str, limit: int = 10) -> list:
    """
    Fetch recent posts for the authenticated user.
    Returns a list of post dicts with id, text, timestamp, like_count,
    replies_count, media_type, media_url, username.
    """
    url = f"https://graph.threads.net/v1.0/{threads_user_id}/threads"
    params = {
        "fields": "id,text,timestamp,like_count,replies_count,media_type,media_url,username",
        "limit": limit,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Posts fetch failed | status=%s | response=%s",
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                f"Meta posts error ({response.status_code}): {response.text}"
            )
        data = response.json()
        return data.get("data", [])


async def create_threads_post(
    threads_user_id: str,
    access_token: str,
    text: str,
    media_type: str = "TEXT",
    image_url: str = None,
    video_url: str = None,
) -> dict:
    """
    Publish a new thread. Two-step: create container → publish.
    media_type: TEXT | IMAGE | VIDEO
    image_url/video_url: must be a publicly accessible URL.
    Requires threads_basic + threads_content_publish.
    """
    container_url = f"https://graph.threads.net/v1.0/{threads_user_id}/threads"
    container_payload = {
        "media_type": media_type,
        "access_token": access_token,
    }
    if text:
        container_payload["text"] = text
    if media_type == "IMAGE" and image_url:
        container_payload["image_url"] = image_url
    if media_type == "VIDEO" and video_url:
        container_payload["video_url"] = video_url

    async with httpx.AsyncClient() as client:
        r = await client.post(container_url, data=container_payload)
        if r.status_code >= 400:
            logger.error(
                "Create container failed | status=%s | response=%s",
                r.status_code, r.text,
            )
            raise RuntimeError(
                f"Meta create container error ({r.status_code}): {r.text}"
            )
        container_id = r.json().get("id")

    # Step 2: publish
    publish_url = f"https://graph.threads.net/v1.0/{threads_user_id}/threads_publish"
    publish_payload = {
        "creation_id": container_id,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        r = await client.post(publish_url, data=publish_payload)
        if r.status_code >= 400:
            logger.error(
                "Publish failed | status=%s | response=%s",
                r.status_code, r.text,
            )
            raise RuntimeError(
                f"Meta publish error ({r.status_code}): {r.text}"
            )
        return r.json()


async def get_threads_replies(threads_user_id: str, access_token: str, limit: int = 20) -> list:
    """
    Fetch replies to the user's posts.
    """
    url = f"https://graph.threads.net/v1.0/{threads_user_id}/replies"
    params = {
        "fields": "id,text,timestamp,username",
        "limit": limit,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error("Replies fetch failed | status=%s | response=%s", response.status_code, response.text)
            raise RuntimeError(f"Meta replies error ({response.status_code}): {response.text}")
        return response.json().get("data", [])


async def search_threads_posts(access_token: str, keyword: str, limit: int = 20) -> list:
    """
    Search posts by keyword via the Threads keyword_search endpoint.

    NOTE: Without Meta App Review approval for threads_keyword_search,
    this endpoint only searches posts owned by the authenticated user.
    Public posts from other users require approved access.
    """
    url = "https://graph.threads.net/v1.0/keyword_search"
    params = {
        "q": keyword,
        "fields": "id,text,timestamp,like_count,replies_count,media_type,media_url,username",
        "limit": limit,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Keyword search failed | status=%s | response=%s",
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                f"Meta keyword search error ({response.status_code}): {response.text}"
            )
        return response.json().get("data", [])


async def get_post_replies(post_id: str, access_token: str, limit: int = 20) -> list:
    """
    Fetch top-level replies for a specific post.
    Requires threads_read_replies scope.
    Fields: id, text, timestamp, username, is_reply_owned_by_me
    """
    url = f"https://graph.threads.net/v1.0/{post_id}/replies"
    params = {
        "fields": "id,text,timestamp,username,is_reply_owned_by_me",
        "limit": limit,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Get replies failed | post=%s | status=%s | response=%s",
                post_id, response.status_code, response.text,
            )
            raise RuntimeError(
                f"Meta replies error ({response.status_code}): {response.text}"
            )
        return response.json().get("data", [])


async def reply_to_post(
    threads_user_id: str,
    access_token: str,
    reply_to_id: str,
    text: str,
) -> dict:
    """
    Post a reply to a specific Threads post.
    Two-step: create container → publish.
    Requires threads_basic + threads_content_publish.
    """
    # Step 1: create reply container
    container_url = f"https://graph.threads.net/v1.0/{threads_user_id}/threads"
    container_payload = {
        "media_type": "TEXT",
        "text": text,
        "reply_to_id": reply_to_id,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        r = await client.post(container_url, data=container_payload)
        if r.status_code >= 400:
            logger.error(
                "Reply container failed | post=%s | status=%s | response=%s",
                reply_to_id, r.status_code, r.text,
            )
            raise RuntimeError(
                f"Meta reply container error ({r.status_code}): {r.text}"
            )
        container_id = r.json().get("id")

    # Step 2: publish
    publish_url = f"https://graph.threads.net/v1.0/{threads_user_id}/threads_publish"
    publish_payload = {
        "creation_id": container_id,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        r = await client.post(publish_url, data=publish_payload)
        if r.status_code >= 400:
            logger.error(
                "Reply publish failed | post=%s | status=%s | response=%s",
                reply_to_id, r.status_code, r.text,
            )
            raise RuntimeError(
                f"Meta reply publish error ({r.status_code}): {r.text}"
            )
        return r.json()


async def lookup_user_profile(username: str, access_token: str) -> dict:
    """
    Look up a public Threads profile by exact username.
    Requires threads_profile_discovery permission.
    Only returns public profiles with 100+ followers or official Meta accounts.
    """
    url = "https://graph.threads.net/v1.0/profile_lookup"
    params = {
        "username": username,
        "fields": "username,name,biography,is_verified,follower_count,likes_count,reposts_count,views_count",
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Profile lookup failed | username=%s | status=%s | response=%s",
                username, response.status_code, response.text,
            )
            raise RuntimeError(
                f"Meta profile lookup error ({response.status_code}): {response.text}"
            )
        return response.json()


async def get_mentions(access_token: str, limit: int = 20) -> list:
    """
    Fetch posts that mention the authenticated user (@username).
    Requires threads_basic + threads_manage_mentions.
    """
    url = "https://graph.threads.net/v1.0/me/mentions"
    params = {
        "fields": "id,text,timestamp,username,media_type",
        "limit": limit,
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Mentions fetch failed | status=%s | response=%s",
                response.status_code, response.text,
            )
            raise RuntimeError(
                f"Meta mentions error ({response.status_code}): {response.text}"
            )
        return response.json().get("data", [])


async def get_post_insights(post_id: str, access_token: str) -> dict:
    """
    Fetch likes, replies, reposts, quotes for a single post.
    Requires threads_manage_insights.
    """
    url = f"https://graph.threads.net/v1.0/{post_id}/insights"
    params = {
        "metric": "likes,replies,reposts,quotes",
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Post insights failed | post=%s | status=%s | response=%s",
                post_id, response.status_code, response.text,
            )
            raise RuntimeError(
                f"Meta insights error ({response.status_code}): {response.text}"
            )
        result = {}
        for item in response.json().get("data", []):
            name = item.get("name")
            # total_value metric
            if "total_value" in item:
                result[name] = item["total_value"].get("value", 0)
            elif "values" in item:
                values = item["values"]
                result[name] = values[0].get("value", 0) if values else 0
        return result


async def get_single_post(post_id: str, access_token: str) -> dict:
    """
    Fetch a single Threads post by its media ID.
    Fields: id, text, timestamp, like_count, replies_count, media_type, media_url, username
    """
    url = f"https://graph.threads.net/v1.0/{post_id}"
    params = {
        "fields": "id,text,timestamp,like_count,replies_count,media_type,media_url,username",
        "access_token": access_token,
    }
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        if response.status_code >= 400:
            logger.error(
                "Get post failed | post=%s | status=%s | response=%s",
                post_id, response.status_code, response.text,
            )
            raise RuntimeError(
                f"Meta get post error ({response.status_code}): {response.text}"
            )
        return response.json()
