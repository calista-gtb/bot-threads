from sqlalchemy import Column, Integer, String, Text, DateTime, UniqueConstraint, Boolean, JSON
from sqlalchemy.orm import DeclarativeBase
from datetime import datetime


class Base(DeclarativeBase):
    pass


class ThreadsUser(Base):
    """Stores the OAuth tokens and profile info for a connected Threads account."""
    __tablename__ = "threads_users"
    id = Column(Integer, primary_key=True, index=True)
    threads_user_id = Column(String(64), unique=True, nullable=False, index=True)
    username = Column(String(128), nullable=True)
    access_token = Column(Text, nullable=False)
    token_type = Column(String(32), default="bearer")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PostLike(Base):
    """Tracks which posts a user has liked locally."""
    __tablename__ = "post_likes"
    __table_args__ = (
        UniqueConstraint("threads_user_id", "post_id", name="uq_user_post_like"),
    )
    id = Column(Integer, primary_key=True, index=True)
    threads_user_id = Column(String(64), nullable=False, index=True)
    post_id = Column(String(64), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class BotSettings(Base):
    """Per-user bot configuration."""
    __tablename__ = "bot_settings"
    id = Column(Integer, primary_key=True, index=True)
    threads_user_id = Column(String(64), unique=True, nullable=False, index=True)
    auto_like = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ScheduledPost(Base):
    """
    A post queued for future publishing to Threads.
    The scheduler polls this table and calls create_threads_post when scheduled_at <= now.
    """
    __tablename__ = "scheduled_posts"
    id = Column(Integer, primary_key=True, index=True)
    threads_user_id = Column(String(64), nullable=False, index=True)
    text = Column(Text, nullable=False)
    media_type = Column(String(16), default="TEXT")
    image_url = Column(String(512), nullable=True)
    video_url = Column(String(512), nullable=True)
    scheduled_at = Column(DateTime, nullable=False, index=True)
    # status: scheduled | processing | done | failed | cancelled
    status = Column(String(32), default="scheduled", nullable=False)
    threads_post_id = Column(String(64), nullable=True)   # filled after successful publish
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PostingPreset(Base):
    """
    User-defined schedule preset (e.g. "3x per day at 08:00, 12:00, 19:00").
    times_json: JSON array of "HH:MM" strings.
    active_days_json: JSON array of weekday ints (0=Mon … 6=Sun).
    """
    __tablename__ = "posting_presets"
    id = Column(Integer, primary_key=True, index=True)
    threads_user_id = Column(String(64), nullable=False, index=True)
    name = Column(String(128), nullable=False)
    times_json = Column(JSON, nullable=False)         # e.g. ["08:00","12:00","19:00"]
    active_days_json = Column(JSON, nullable=False)   # e.g. [0,1,2,3,4,5,6]
    timezone = Column(String(64), default="Asia/Jakarta")
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
