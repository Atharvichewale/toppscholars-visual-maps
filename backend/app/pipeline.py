"""The steps between a chapter's notes and a map that students can see."""

import re
from copy import deepcopy
from uuid import uuid4

from .schemas import AIMap


# ---- 1. Split
def split_notes(text: str) -> list[dict]:
    """Cut notes into numbered sections. Headings start with # or stand alone on a short line."""
    lines = [line.strip() for line in text.splitlines()]
    hashed = any(re.match(r"#{1,4}\s", line) for line in lines)
    sections: list[dict] = []
    for i, line in enumerate(lines):
        if not line:
            continue
        if hashed:
            heading = bool(re.match(r"#{1,4}\s", line))
        else:
            heading = (
                len(line) < 70
                and line[-1] not in ".!?,;:।"
                and line[0] not in "-•*"
                and any(lines[i + 1 :])
            )
        if heading:
            sections.append({"h": re.sub(r"^#+\s*", "", line), "t": ""})
        else:
            if not sections:
                sections.append({"h": "Introduction", "t": ""})
            sections[-1]["t"] = f"{sections[-1]['t']} {line}".strip()
    return [{**s, "id": i} for i, s in enumerate((s for s in sections if s["t"]), 1)]


# ---- 2. Draft
def _node(**values) -> dict:
    base = {"link": "", "sec": 0, "ev": "", "note": "", "low": False, "icon": ""}
    return {"id": "n" + uuid4().hex[:12], **base, "confirmed": False, "bad": "", **values}


def draft_with_rules(sections: list[dict]) -> dict:
    """A rough draft without AI: one branch per heading, its first sentences as subtopics."""

    def short(sentence: str) -> str:
        words = re.sub(r"^[-•*]\s*", "", sentence).rstrip(".!?।").split()
        return (" ".join(words[:5]) + ("…" if len(words) > 5 else ""))[:60]

    ideas = []
    for s in sections[:7]:
        found = re.findall(r"[^.!?।]+[.!?।]?", s["t"])
        sentences = [x.strip() for x in found if x.strip()] or [s["h"]]
        common = {"sec": s["id"]}
        subs = [
            _node(label=short(x), link="point", ev=x[:200], note=x[:300], low=True, **common)
            for x in sentences[:3]
        ]
        first = sentences[0]
        idea = _node(label=s["h"][:40], link="covers", ev=first[:200], note=first[:300], **common)
        ideas.append({**idea, "trick": None, "subs": subs})
    return {"ideas": ideas, "trick": None}


def draft_from_ai(answer: AIMap) -> dict:
    """Turn the model's answer into our own map format, trimming anything too long."""

    def node(n) -> dict:
        return _node(
            label=n.label.strip()[:60] or "Untitled",
            link=n.link.strip()[:40],
            sec=n.section,
            ev=n.evidence.strip()[:200],
            note=n.explanation.strip()[:300],
            low=n.confidence == "low",
            icon=getattr(n, "icon", ""),
        )

    def trick(t) -> dict | None:
        if not t.phrase.strip():
            return None
        kind = "L" if t.firstLetters else ""
        return {"t": t.phrase.strip()[:120], "h": t.meaning.strip()[:200], "k": kind}

    ideas = [
        {**node(i), "trick": trick(i.trick), "subs": [node(s) for s in i.subtopics[:4]]}
        for i in answer.ideas[:8]
    ]
    return {"ideas": ideas, "trick": trick(answer.chapterTrick)}


# ---- 3. Check
def normalise(text: str) -> str:
    text = text.lower().replace("‘", "'").replace("’", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", text).strip()


def flat(ideas: list[dict]) -> list[dict]:
    return [n for idea in ideas for n in (idea, *idea["subs"])]


def check(ideas: list[dict], sections: list[dict]) -> list[dict]:
    """Flag every node whose supporting phrase is not really in the notes."""
    text = {s["id"]: normalise(f"{s['h']} {s['t']}") for s in sections}
    for n in flat(ideas):
        phrase = normalise(n["ev"]).rstrip(".…")
        if n["sec"] not in text:
            n["bad"] = "It does not point to a section of the notes."
        elif n["confirmed"] or (phrase and phrase in text[n["sec"]]):
            n["bad"] = ""
        else:
            n["bad"] = "Its supporting phrase is not in the notes."
        if n["bad"]:
            n["sec"] = 0
            n["confirmed"] = False
    return ideas


# ---- 4. Approve
def approve(draft: dict, seconds: float) -> dict:
    """Build the student map. Unsupported nodes are left out; a branch stays if a subtopic is good."""
    ideas = []
    for idea in deepcopy(draft["ideas"]):
        idea["subs"] = [s for s in idea["subs"] if not s["bad"]]
        if not idea["bad"] or idea["subs"]:
            ideas.append(idea)
    if not ideas:
        raise ValueError("No supported nodes to publish.")
    current = {n["id"]: n for n in flat(draft["ideas"])}
    original = flat(draft["original"])
    same = ("label", "note", "sec")
    kept = sum(
        1
        for n in original
        if not n["bad"] and n["id"] in current and all(current[n["id"]][k] == n[k] for k in same)
    )
    nodes = flat(ideas)
    stats = {
        "kept": round(100 * kept / len(original)) if original else 0,
        "linked": round(100 * sum(1 for n in nodes if n["sec"]) / len(nodes)),
        "seconds": round(seconds),
        "by": draft["by"],
    }
    return {
        "title": draft["title"],
        "ideas": ideas,
        "trick": draft["trick"],
        "sections": draft["sections"],
        "stats": stats,
    }
