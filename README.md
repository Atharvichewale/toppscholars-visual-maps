# Toppscholars visual maps

Turns a chapter's notes into an illustrated map with memory tricks. This is a proof of concept.

1. A teacher adds a chapter's notes. They are split into sections by heading.
2. An AI model drafts main ideas, subtopics, pictures and memory tricks in one call.
3. The server checks that each node quotes a phrase that is really in the notes. Nodes that fail are flagged.
4. The teacher edits and approves the map. Flagged nodes are never shown to students.
5. Students explore the map, follow it step by step, and test their memory.

## Run it with Docker

```bash
cp .env.example .env    # then set TEACHER_KEY and POSTGRES_PASSWORD
docker compose up --build
```

Open http://localhost:8000. Three sample chapters are added on the first run.

## Run it for development

You need Python 3.13 and Node 22. This uses a local SQLite file, so PostgreSQL is not needed.

```bash
cp .env.example .env    # set TEACHER_KEY

cd backend
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload

# in a second terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Tests

```bash
cd backend && python -m pytest
cd frontend && npm test
```

The tests use a fake AI reply, so they need no key and cost nothing.

## AI model

The default is Sarvam 105B. Set `LLM_API_KEY` in `.env`. To compare models, change `LLM_URL` and
`LLM_MODEL` to any OpenAI-style chat endpoint that supports `response_format: json_schema`.

## Where things are

| Path | What it holds |
| --- | --- |
| `backend/app/pipeline.py` | Split, draft without AI, check, approve |
| `backend/app/llm.py` | The AI prompt and call |
| `backend/app/main.py` | API routes |
| `backend/app/seed.json` | Sample chapters, written for this demo |
| `frontend/src/art.js` | Draws the maps, pictures and centre diagrams |
| `frontend/src/MapView.jsx` | Student map, step-by-step view, memory test |
| `frontend/src/Review.jsx` | Teacher review and editing |
| `demo/index.html` | The earlier one-page demo. AI drafting in it works only inside Claude |

To add a picture, draw it in `ICON` in `art.js` and add its name to `backend/app/icons.json`.

## Before real use

- All teachers share one key. Replace this with Toppscholars sign-in.
- Use HTTPS, so the teacher key is not sent in the clear.
- Tables are created at start-up. Add migrations (such as Alembic) before changing them.
- Notes are typed or pasted in. They are not read from the Toppscholars CMS yet.
- Memory-test scores stay in the student's browser.
