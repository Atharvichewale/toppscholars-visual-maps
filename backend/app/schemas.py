import json
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ICONS: list[str] = json.loads((Path(__file__).parent / "icons.json").read_text())


class Trick(BaseModel):
    t: str = Field("", max_length=120)  # the phrase
    h: str = Field("", max_length=200)  # what it stands for
    k: Literal["", "L"] = ""  # "L": the first letters stand for the items


class Node(BaseModel):
    id: str = Field(min_length=1, max_length=60, pattern=r"^[A-Za-z0-9_-]+$")
    label: str = Field(max_length=60)
    link: str = Field("", max_length=40)
    sec: int = 0  # notes section that supports this node, 0 when none
    ev: str = Field("", max_length=200)  # phrase copied from that section
    note: str = Field("", max_length=300)
    low: bool = False
    icon: str = ""
    confirmed: bool = False  # a teacher chose the section by hand
    bad: str = ""  # why the node is not supported; set by the server

    @field_validator("icon")
    @classmethod
    def known_icon(cls, value: str) -> str:
        return value if value in ICONS else ""


class Idea(Node):
    trick: Trick | None = None
    subs: list[Node] = Field(default_factory=list, max_length=6)


class DraftIn(BaseModel):
    ideas: list[Idea] = Field(max_length=10)
    trick: Trick | None = None


class ChapterIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    subject: str = Field("", max_length=60)
    notes: str = Field(min_length=1, max_length=20000)

    @field_validator("title", "subject", "notes")
    @classmethod
    def strip(cls, value: str) -> str:
        return value.strip()


class DraftRequest(BaseModel):
    mode: Literal["ai", "rules"] = "ai"


# ---- The shape the AI model must answer in. All fields are required on purpose:
# strict structured output does not allow optional ones.
class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AITrick(_Strict):
    phrase: str
    meaning: str
    firstLetters: bool


class AISub(_Strict):
    label: str
    link: str
    section: int
    evidence: str
    explanation: str
    confidence: Literal["high", "low"]
    icon: str


class AIIdea(_Strict):
    label: str
    link: str
    section: int
    evidence: str
    explanation: str
    confidence: Literal["high", "low"]
    trick: AITrick
    subtopics: list[AISub]


class AIMap(_Strict):
    ideas: list[AIIdea]
    chapterTrick: AITrick
