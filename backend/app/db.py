from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, String, Text, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

from .config import settings

_sqlite = settings.database_url.startswith("sqlite")
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    connect_args={"check_same_thread": False} if _sqlite else {},
)
Session = sessionmaker(engine, expire_on_commit=False)


def now() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class Chapter(Base):
    __tablename__ = "chapters"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    title: Mapped[str] = mapped_column(String(80))
    subject: Mapped[str] = mapped_column(String(60), default="")
    notes: Mapped[str] = mapped_column(Text)
    # Which built-in theme and centre diagram to draw: photo, water, french or custom.
    art: Mapped[str] = mapped_column(String(20), default="custom")
    draft: Mapped[dict | None] = mapped_column(JSON, default=None)
    live: Mapped[dict | None] = mapped_column(JSON, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class MapVersion(Base):
    """One row for every approved map, so an earlier version is never lost."""

    __tablename__ = "map_versions"

    id: Mapped[int] = mapped_column(primary_key=True)
    chapter_id: Mapped[str] = mapped_column(ForeignKey("chapters.id"), index=True)
    content: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


def get_db():
    with Session() as session:
        yield session
