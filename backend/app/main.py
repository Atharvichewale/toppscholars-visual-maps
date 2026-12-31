import json
import re
import secrets
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession

from . import pipeline
from .config import settings
from .db import Base, Chapter, MapVersion, Session, engine, get_db, now
from .llm import LLMError, draft_map
from .schemas import ChapterIn, DraftIn, DraftRequest


def seed() -> None:
    """Add the sample chapters to an empty database."""
    with Session() as db:
        if db.scalar(select(Chapter.id).limit(1)):
            return
        for c in json.loads((Path(__file__).parent / "seed.json").read_text(encoding="utf-8")):
            sections = pipeline.split_notes(c["notes"])
            live = {
                "title": c["title"],
                "ideas": pipeline.check(c["ideas"], sections),
                "trick": c["trick"],
                "sections": sections,
                "stats": None,
            }
            fields = {k: c[k] for k in ("id", "title", "subject", "notes", "art")}
            db.add(Chapter(**fields, live=live))
        db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    seed()
    yield


app = FastAPI(title="Toppscholars visual maps", lifespan=lifespan)


def require_teacher(x_teacher_key: str = Header("")) -> None:
    if not settings.teacher_key:
        raise HTTPException(503, "Teacher access is off. Set TEACHER_KEY on the server.")
    if not secrets.compare_digest(x_teacher_key.encode(), settings.teacher_key.encode()):
        raise HTTPException(401, "That teacher key is not right.")


def find(db: DbSession, chapter_id: str) -> Chapter:
    chapter = db.get(Chapter, chapter_id)
    if not chapter:
        raise HTTPException(404, "Chapter not found.")
    return chapter


# ---- Students
public = APIRouter(prefix="/api")


@public.get("/health")
def health() -> dict:
    return {"ok": True}


@public.get("/chapters")
def list_chapters(db: DbSession = Depends(get_db)) -> list[dict]:
    chapters = db.scalars(select(Chapter).order_by(Chapter.created_at, Chapter.id))
    return [
        {
            "id": c.id,
            "title": c.live["title"],
            "subject": c.subject,
            "art": c.art,
            "ideas": [{"label": i["label"]} for i in c.live["ideas"]],
        }
        for c in chapters
        if c.live
    ]


@public.get("/chapters/{chapter_id}/map")
def get_map(chapter_id: str, db: DbSession = Depends(get_db)) -> dict:
    chapter = find(db, chapter_id)
    if not chapter.live:
        raise HTTPException(404, "This chapter has no approved map yet.")
    # Review results are for teachers only.
    content = {k: v for k, v in chapter.live.items() if k != "stats"}
    return {"id": chapter.id, "art": chapter.art, **content}


# ---- Teachers
teacher = APIRouter(prefix="/api/teacher", dependencies=[Depends(require_teacher)])


def teacher_view(c: Chapter) -> dict:
    draft = {k: v for k, v in c.draft.items() if k != "original"} if c.draft else None
    return {
        "id": c.id,
        "title": c.title,
        "subject": c.subject,
        "notes": c.notes,
        "art": c.art,
        "sections": pipeline.split_notes(c.notes),
        "draft": draft,
        "live": bool(c.live),
        "stats": c.live["stats"] if c.live else None,
    }


@teacher.get("/chapters")
def teacher_chapters(db: DbSession = Depends(get_db)) -> list[dict]:
    chapters = db.scalars(select(Chapter).order_by(Chapter.created_at, Chapter.id))
    return [
        {"id": c.id, "title": c.title, "subject": c.subject, "draft": bool(c.draft), "live": bool(c.live)}
        for c in chapters
    ]


@teacher.get("/chapters/{chapter_id}")
def teacher_chapter(chapter_id: str, db: DbSession = Depends(get_db)) -> dict:
    return teacher_view(find(db, chapter_id))


@teacher.post("/chapters", status_code=201)
def create_chapter(body: ChapterIn, db: DbSession = Depends(get_db)) -> dict:
    slug = re.sub(r"[^a-z0-9]+", "-", body.title.lower()).strip("-")[:50] or "chapter"
    chapter = Chapter(id=f"{slug}-{uuid4().hex[:6]}", art="custom", **body.model_dump())
    db.add(chapter)
    db.commit()
    return teacher_view(chapter)


@teacher.put("/chapters/{chapter_id}")
def update_chapter(chapter_id: str, body: ChapterIn, db: DbSession = Depends(get_db)) -> dict:
    chapter = find(db, chapter_id)
    for key, value in body.model_dump().items():
        setattr(chapter, key, value)
    db.commit()
    return teacher_view(chapter)


@teacher.post("/chapters/{chapter_id}/draft")
async def create_draft(chapter_id: str, body: DraftRequest, db: DbSession = Depends(get_db)) -> dict:
    chapter = find(db, chapter_id)
    title, sections = chapter.title, pipeline.split_notes(chapter.notes)
    if not sections:
        raise HTTPException(422, "The notes need some text under each heading.")
    db.rollback()  # do not hold a database connection while the AI works
    if body.mode == "ai":
        started = now()
        try:
            made = pipeline.draft_from_ai(await draft_map(title, sections))
        except LLMError as e:
            raise HTTPException(502, str(e)) from e
        by = f"Drafted by AI in {max(1, round((now() - started).total_seconds()))} seconds"
    else:
        made, by = pipeline.draft_with_rules(sections), "Drafted by simple rules, not AI"
    ideas = pipeline.check(made["ideas"], sections)
    chapter = find(db, chapter_id)
    chapter.draft = {
        "title": title,
        "ideas": ideas,
        "original": ideas,
        "trick": made["trick"],
        "sections": sections,
        "by": by,
        "started_at": now().isoformat(),
    }
    db.commit()
    return teacher_view(chapter)


@teacher.put("/chapters/{chapter_id}/draft")
def save_draft(chapter_id: str, body: DraftIn, db: DbSession = Depends(get_db)) -> dict:
    chapter = find(db, chapter_id)
    if not chapter.draft:
        raise HTTPException(409, "There is no draft to save.")
    data = body.model_dump()
    ids = [n["id"] for n in pipeline.flat(data["ideas"])]
    if len(ids) != len(set(ids)):
        raise HTTPException(422, "Two nodes have the same id.")
    ideas = pipeline.check(data["ideas"], chapter.draft["sections"])
    chapter.draft = {**chapter.draft, "ideas": ideas, "trick": data["trick"]}
    db.commit()
    return teacher_view(chapter)


@teacher.post("/chapters/{chapter_id}/approve")
def approve_draft(chapter_id: str, db: DbSession = Depends(get_db)) -> dict:
    chapter = find(db, chapter_id)
    if not chapter.draft:
        raise HTTPException(409, "There is no draft to approve.")
    seconds = (now() - datetime.fromisoformat(chapter.draft["started_at"])).total_seconds()
    try:
        chapter.live = pipeline.approve(chapter.draft, seconds)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    chapter.draft = None
    db.add(MapVersion(chapter_id=chapter.id, content=chapter.live))
    db.commit()
    return teacher_view(chapter)


app.include_router(public)
app.include_router(teacher)
if Path(settings.static_dir).is_dir():
    app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="web")
