import json

import httpx
import pytest

from app import llm, pipeline

NOTES = "Acids\nAcids taste sour. They turn blue litmus red.\nBases\nBases feel soapy."


def ai_answer(evidence="Acids taste sour"):
    trick = {"phrase": "Sour Red", "meaning": "Sour taste, Red litmus", "firstLetters": True}
    node = {"link": "has", "section": 1, "evidence": evidence, "explanation": "x", "confidence": "high"}
    subs = [
        {**node, "label": "Sour taste", "icon": "flask"},
        {**node, "label": "Made up", "icon": "not-an-icon", "evidence": "acids are blue"},
    ]
    return {"ideas": [{**node, "label": "Acids", "trick": trick, "subtopics": subs}], "chapterTrick": trick}


@pytest.fixture
def fake_ai(monkeypatch):
    """Answers each AI call with the next (status, content) pair."""
    replies, seen = [], []

    def handler(request):
        seen.append(json.loads(request.content))
        status, content = replies.pop(0)
        return httpx.Response(status, json={"choices": [{"message": {"content": content}}]})

    real = httpx.AsyncClient
    monkeypatch.setattr(
        llm.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(handler), **k)
    )
    return replies, seen


def new_chapter(client):
    res = client.post("/api/teacher/chapters", json={"title": "Acids and bases", "notes": NOTES})
    assert res.status_code == 201
    return res.json()["id"]


def test_split_with_and_without_hashes():
    assert [s["h"] for s in pipeline.split_notes(NOTES)] == ["Acids", "Bases"]
    assert pipeline.split_notes("## A\ntext\n## Empty\n## B\nmore")[1] == {"h": "B", "t": "more", "id": 2}
    assert pipeline.split_notes("Just one sentence.")[0]["h"] == "Introduction"


def test_seed_chapters_are_fully_supported_by_their_notes(client):
    chapters = client.get("/api/chapters").json()
    assert {c["id"] for c in chapters} == {"photo", "water", "french"}
    for c in chapters:
        data = client.get(f"/api/chapters/{c['id']}/map").json()
        assert "stats" not in data
        assert not [n["label"] for n in pipeline.flat(data["ideas"]) if n["bad"]]


def test_teacher_routes_need_the_key(client):
    assert client.get("/api/teacher/chapters").status_code == 401
    assert client.get("/api/teacher/chapters", headers={"X-Teacher-Key": "नमस्ते".encode()}).status_code == 401


def test_ai_draft_flags_invented_nodes_and_hides_them(teacher, fake_ai):
    replies, seen = fake_ai
    replies.append((200, json.dumps(ai_answer())))
    cid = new_chapter(teacher)
    assert teacher.get(f"/api/chapters/{cid}/map").status_code == 404
    draft = teacher.post(f"/api/teacher/chapters/{cid}/draft", json={"mode": "ai"}).json()["draft"]
    good, invented = draft["ideas"][0]["subs"]
    assert good["bad"] == "" and good["icon"] == "flask"
    assert invented["bad"]
    assert seen[0]["response_format"]["json_schema"]["strict"] is True
    done = teacher.post(f"/api/teacher/chapters/{cid}/approve").json()
    assert done["stats"]["kept"] == 67 and done["stats"]["linked"] == 100
    ideas = teacher.get(f"/api/chapters/{cid}/map").json()["ideas"]
    assert [s["label"] for s in ideas[0]["subs"]] == ["Sour taste"]


def test_ai_wrong_shape_is_retried_once(teacher, fake_ai):
    replies, seen = fake_ai
    cid = new_chapter(teacher)
    replies += [(200, "not json"), (200, json.dumps(ai_answer()))]
    assert teacher.post(f"/api/teacher/chapters/{cid}/draft", json={}).status_code == 200
    replies += [(200, "{}"), (200, "{}")]
    assert teacher.post(f"/api/teacher/chapters/{cid}/draft", json={}).status_code == 502
    assert len(seen) == 4


@pytest.mark.parametrize(("status", "word"), [(429, "limit"), (401, "key"), (500, "error")])
def test_ai_errors_become_clear_messages(teacher, fake_ai, status, word):
    fake_ai[0].append((status, ""))
    cid = new_chapter(teacher)
    res = teacher.post(f"/api/teacher/chapters/{cid}/draft", json={})
    assert res.status_code == 502 and word in res.json()["detail"]


def test_teacher_can_edit_and_confirm(teacher):
    cid = new_chapter(teacher)
    url = f"/api/teacher/chapters/{cid}/draft"
    draft = teacher.post(url, json={"mode": "rules"}).json()["draft"]
    node = draft["ideas"][0]["subs"][0]
    node.update(ev="", sec=2)
    body = {"ideas": draft["ideas"], "trick": {"t": "A B", "h": "", "k": ""}}
    assert teacher.put(url, json=body).json()["draft"]["ideas"][0]["subs"][0]["bad"]
    node.update(confirmed=True)
    assert not teacher.put(url, json=body).json()["draft"]["ideas"][0]["subs"][0]["bad"]
    # The browser cannot mark an unsupported node as fine.
    node.update(sec=99, bad="")
    assert teacher.put(url, json=body).json()["draft"]["ideas"][0]["subs"][0]["bad"]


def test_approving_nothing_is_refused(teacher):
    cid = new_chapter(teacher)
    assert teacher.post(f"/api/teacher/chapters/{cid}/approve").status_code == 409
    teacher.post(f"/api/teacher/chapters/{cid}/draft", json={"mode": "rules"})
    teacher.put(f"/api/teacher/chapters/{cid}/draft", json={"ideas": []})
    assert teacher.post(f"/api/teacher/chapters/{cid}/approve").status_code == 422
