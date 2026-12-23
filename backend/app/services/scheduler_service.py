"""
Scheduler Service
=================
Polling scheduled_posts table every minute and publishing due posts to Threads.
"""

import asyncio
from datetime import datetime, timezone

from app.core.logger import get_logger
from app.db.database import SessionLocal
from app.models.user import ScheduledPost, ThreadsUser
from app.services.threads_service import create_threads_post

logger = get_logger("scheduler")


async def _publish_post(post: ScheduledPost, access_token: str) -> None:
    try:
        result = await create_threads_post(
            threads_user_id=post.threads_user_id,
            access_token=access_token,
            text=post.text,
            media_type=post.media_type or "TEXT",
            image_url=post.image_url or None,
            video_url=post.video_url or None,
        )
        post.status = "done"
        post.threads_post_id = result.get("id")
        logger.info("✅ Scheduled post published | id=%s user=%s threads_post=%s",
                    post.id, post.threads_user_id, post.threads_post_id)
    except Exception as exc:
        post.status = "failed"
        post.error_message = str(exc)
        logger.error("❌ Scheduled post failed | id=%s user=%s error=%s",
                     post.id, post.threads_user_id, exc)


def run_scheduler_tick():
    """
    Called by APScheduler every 60 seconds.
    Finds all 'scheduled' posts whose scheduled_at <= now and publishes them.
    """
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc).replace(tzinfo=None)  # DB stores naive UTC
        due_posts = (
            db.query(ScheduledPost)
            .filter(
                ScheduledPost.status == "scheduled",
                ScheduledPost.scheduled_at <= now,
            )
            .all()
        )

        if not due_posts:
            return

        logger.info("⏰ Scheduler tick | %d post(s) due", len(due_posts))

        for post in due_posts:
            # Mark as processing immediately to avoid double-publish
            post.status = "processing"
            db.commit()

            user = db.query(ThreadsUser).filter(
                ThreadsUser.threads_user_id == post.threads_user_id
            ).first()

            if not user:
                post.status = "failed"
                post.error_message = "User not found in DB"
                db.commit()
                logger.warning("Scheduled post skipped — user not found | post=%s", post.id)
                continue

            # Run async publish inside sync context
            asyncio.run(_publish_post(post, user.access_token))
            post.updated_at = datetime.utcnow()
            db.commit()

    except Exception as exc:
        logger.error("Scheduler tick error: %s", exc)
    finally:
        db.close()
