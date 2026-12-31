import { useCallback, useEffect, useState } from 'react';
import { api, teacherKey } from './api.js';
import { Problem } from './parts.jsx';
import Review from './Review.jsx';

export default function Teacher({ id }) {
  const [ready, setReady] = useState(!!teacherKey.get());
  const signOut = useCallback(() => {
    teacherKey.clear();
    setReady(false);
  }, []);
  if (!ready) return <SignIn done={() => setReady(true)} />;
  if (id === 'new') return <NewChapter />;
  if (id) return <Editor key={id} id={id} signOut={signOut} />;
  return <List signOut={signOut} />;
}

function SignIn({ done }) {
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    teacherKey.set(new FormData(event.target).get('key'));
    try {
      await api.teacherChapters();
      done();
    } catch (e) {
      teacherKey.clear();
      setError(e.message);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <h2>Teacher sign in</h2>
      <label htmlFor="key">Teacher key</label>
      <input id="key" name="key" type="password" autoComplete="current-password" required />
      <Problem>{error}</Problem>
      <button className="go">Sign in</button>
    </form>
  );
}

const status = (c) => (c.draft ? 'Draft to review' : c.live ? 'Students can see it' : 'No map yet');

function List({ signOut }) {
  const [chapters, setChapters] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.teacherChapters().then(setChapters, (e) => (e.status === 401 ? signOut() : setError(e.message)));
  }, [signOut]);
  return (
    <>
      <div className="row spread">
        <h2>Your chapters</h2>
        <div className="row">
          <a className="btn go" href="#/teacher/new">
            Add a chapter
          </a>
          <button onClick={signOut}>Sign out</button>
        </div>
      </div>
      <Problem>{error}</Problem>
      <ul className="list">
        {chapters?.map((c) => (
          <li key={c.id}>
            <a href={'#/teacher/' + encodeURIComponent(c.id)}>
              <b>{c.title}</b>
              <span>{c.subject}</span>
              <span>{status(c)}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function ChapterForm({ chapter, save, label }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await save(Object.fromEntries(new FormData(event.target)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <label htmlFor="title">Chapter title</label>
      <input id="title" name="title" required maxLength={80} defaultValue={chapter?.title} />
      <label htmlFor="subject">Subject</label>
      <input id="subject" name="subject" maxLength={60} defaultValue={chapter?.subject} />
      <label htmlFor="notes">
        Notes <span className="mute">Put each heading on its own line, or start it with ##</span>
      </label>
      <textarea id="notes" name="notes" required maxLength={20000} rows={16} defaultValue={chapter?.notes} />
      <Problem>{error}</Problem>
      <button className={chapter ? '' : 'go'} disabled={busy}>
        {label}
      </button>
    </form>
  );
}

function NewChapter() {
  return (
    <>
      <p>
        <a href="#/teacher">Your chapters</a>
      </p>
      <h2>Add a chapter</h2>
      <ChapterForm
        label="Save chapter"
        save={async (body) => {
          window.location.hash = '#/teacher/' + (await api.create(body)).id;
        }}
      />
    </>
  );
}

function Editor({ id, signOut }) {
  const [chapter, setChapter] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    api.teacherChapter(id).then(setChapter, (e) => (e.status === 401 ? signOut() : setError(e.message)));
  }, [id, signOut]);

  async function draft(mode) {
    setBusy(mode);
    setError('');
    try {
      setChapter(await api.draft(id, mode));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }
  if (!chapter) return error ? <Problem>{error}</Problem> : <p>Loading…</p>;
  const back = (
    <p>
      <a href="#/teacher">Your chapters</a>
    </p>
  );
  if (chapter.draft) {
    return (
      <>
        {back}
        <Review key={chapter.draft.started_at} chapter={chapter} redraft={draft} busy={busy} approved={setChapter} />
        <Problem>{error}</Problem>
      </>
    );
  }
  const { stats } = chapter;
  return (
    <>
      {back}
      <h2>{chapter.title}</h2>
      {chapter.live && (
        <p>
          Students can see this map. <a href={'#/map/' + encodeURIComponent(id)}>Open it</a>
        </p>
      )}
      {stats && (
        <div className="nums">
          <div>
            <b>{stats.kept}%</b>of draft nodes kept without edits (target: 90%)
          </div>
          <div>
            <b>{stats.linked}%</b>of map nodes linked to a notes section (target: 95%)
          </div>
          <div>
            <b>{Math.max(1, Math.round(stats.seconds / 60))} min</b>from draft to approval (target: 15 min)
          </div>
        </div>
      )}
      <div className="row gap">
        <button className="go" disabled={!!busy} onClick={() => draft('ai')}>
          {busy === 'ai' ? 'AI is reading the notes…' : 'Draft map with AI'}
        </button>
        <button disabled={!!busy} onClick={() => draft('rules')}>
          Draft without AI
        </button>
      </div>
      <p className="mute">
        {chapter.sections.length} sections found by their headings. Without AI, each heading becomes a rough branch.
      </p>
      <Problem>{error}</Problem>
      <details>
        <summary>Edit the chapter and its notes</summary>
        <ChapterForm
          chapter={chapter}
          label="Save changes"
          save={async (body) => setChapter(await api.update(id, body))}
        />
      </details>
    </>
  );
}
