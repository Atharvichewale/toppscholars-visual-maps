import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { ICON, colr, iconOf } from './art.js';
import { flat, move, newNode, stale } from './lib.js';
import { Problem } from './parts.jsx';

const PICTURES = Object.keys(ICON).filter((name) => name !== 'question');
const goodLabels = (nodes) => nodes.filter((n) => !n.bad).map((n) => n.label);

export default function Review({ chapter, redraft, busy, approved }) {
  const { draft } = chapter;
  const [work, setWork] = useState({ ideas: draft.ideas, trick: draft.trick });
  const [past, setPast] = useState([]);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState('');
  const [approving, setApproving] = useState(false);
  const typing = useRef('');
  const first = useRef(true);
  const chain = useRef(Promise.resolve());

  // Saves run one after another, so an older one can never overwrite a newer one.
  const save = (value) => {
    chain.current = chain.current.catch(() => {}).then(() => api.saveDraft(chapter.id, value));
    return chain.current;
  };
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    let current = true;
    const timer = setTimeout(() => {
      save(work).then(
        () => {
          if (current) {
            setSaved(true);
            setError('');
          }
        },
        (e) => {
          if (current) setError('Not saved. ' + e.message);
        },
      );
    }, 700);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [work]);

  /** field groups fast typing in one box into a single undo step. */
  function change(next, field = '') {
    if (!field || typing.current !== field) setPast((p) => [...p.slice(-49), work]);
    typing.current = field;
    setSaved(false);
    setWork({ ...work, ...next });
  }
  const edit = (id, values, field) =>
    change(
      {
        ideas: work.ideas.map((i) => ({
          ...i,
          ...(i.id === id && values),
          subs: i.subs.map((s) => (s.id === id ? { ...s, ...values } : s)),
        })),
      },
      field,
    );
  const actions = {
    edit,
    move: (id, by) => {
      const ideas = move(work.ideas, id, by);
      if (ideas !== work.ideas) change({ ideas });
    },
    remove: (id) =>
      change({
        ideas: work.ideas.filter((i) => i.id !== id).map((i) => ({ ...i, subs: i.subs.filter((s) => s.id !== id) })),
      }),
  };
  function undo() {
    typing.current = '';
    setSaved(false);
    setWork(past.at(-1));
    setPast(past.slice(0, -1));
  }
  async function approve() {
    setApproving(true);
    setError('');
    try {
      await save(work);
      approved(await api.approve(chapter.id));
    } catch (e) {
      setError(e.message);
      setApproving(false);
    }
  }

  const nodes = flat(work.ideas);
  const bad = nodes.filter((n) => n.bad).length;
  const low = nodes.filter((n) => n.low && !n.bad).length;
  const count = work.ideas.length;
  return (
    <>
      <div className="row spread">
        <div>
          <h2>Review: {draft.title}</h2>
          <p className="mute">
            {draft.by}. {nodes.length} nodes, <span className={bad ? 'bad' : ''}>{bad} not supported</span>, {low} low
            confidence. {saved ? 'Saved.' : 'Saving…'}
          </p>
        </div>
        <div className="row">
          <button disabled={!past.length} onClick={undo}>
            Undo
          </button>
          <button className="go" disabled={approving || !!busy || bad === nodes.length} onClick={approve}>
            Approve map
          </button>
        </div>
      </div>
      <Problem>{error}</Problem>
      {(count < 4 || count > 7) && <p>This map has {count} main ideas. Aim for 4 to 7.</p>}
      <TrickRow
        id="all"
        what="the whole chapter"
        trick={work.trick}
        labels={goodLabels(work.ideas)}
        set={(trick, f) => change({ trick }, f)}
      />
      {work.ideas.map((idea, k) => (
        <div className="idea" key={idea.id} style={{ '--c': colr(k, chapter.art) }}>
          <NodeRow node={idea} sections={draft.sections} {...actions} />
          {idea.subs.map((s) => (
            <NodeRow key={s.id} sub node={s} sections={draft.sections} {...actions} />
          ))}
          <TrickRow
            id={idea.id}
            what={idea.label}
            trick={idea.trick}
            labels={goodLabels(idea.subs)}
            set={(trick, f) => edit(idea.id, { trick }, f)}
          />
          {idea.subs.length < 6 && (
            <div className="indent">
              <button onClick={() => edit(idea.id, { subs: [...idea.subs, newNode('New subtopic')] })}>
                Add subtopic
              </button>
            </div>
          )}
        </div>
      ))}
      <div className="row gap">
        {count < 10 && (
          <button onClick={() => change({ ideas: [...work.ideas, { ...newNode('New idea'), trick: null, subs: [] }] })}>
            Add main idea
          </button>
        )}
        <button disabled={!!busy || approving} onClick={() => redraft('ai')}>
          {busy === 'ai' ? 'AI is reading the notes…' : 'Replace with a new AI draft'}
        </button>
      </div>
    </>
  );
}

function NodeRow({ node, sub, sections, edit, move: shift, remove }) {
  const { id, label } = node;
  const text = (field) => ({ value: node[field], onChange: (e) => edit(id, { [field]: e.target.value }, id + field) });
  return (
    <div className={`node ${sub ? 'sub' : ''} ${node.bad ? 'f' : ''}`}>
      {node.bad ? (
        <p className="flag bad">
          Not supported: {node.bad} Choose the right section or delete it. Students will not see it.
        </p>
      ) : (
        node.low && <p className="flag">Low confidence. Please check this link.</p>
      )}
      <input aria-label="Label" maxLength={60} {...text('label')} />
      <textarea aria-label={`Explanation of ${label}`} maxLength={300} {...text('note')} />
      <div className="two2">
        <select
          aria-label={`Notes section for ${label}`}
          value={node.sec}
          onChange={(e) => edit(id, { sec: Number(e.target.value), ev: '', bad: '', low: false, confirmed: true })}
        >
          {!node.sec && <option value={0}>Choose section</option>}
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.h}
            </option>
          ))}
        </select>
        {sub && (
          <select
            aria-label={`Picture for ${label}`}
            value={iconOf(node)}
            onChange={(e) => edit(id, { icon: e.target.value })}
          >
            {PICTURES.map((name) => (
              <option key={name} value={name}>
                Picture: {name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="tools">
        <button aria-label={`Move ${label} up`} onClick={() => shift(id, -1)}>
          ↑
        </button>
        <button aria-label={`Move ${label} down`} onClick={() => shift(id, 1)}>
          ↓
        </button>
        <button aria-label={`Delete ${label}`} onClick={() => remove(id)}>
          ✕
        </button>
      </div>
    </div>
  );
}

function TrickRow({ id, what, trick, labels, set }) {
  const value = trick || { t: '', h: '', k: '' };
  return (
    <div className="trick">
      <label htmlFor={'trick-' + id}>Memory trick for {what}</label>
      <input
        id={'trick-' + id}
        maxLength={120}
        placeholder="A phrase, rhyme or picture"
        value={value.t}
        onChange={(e) => set({ ...value, t: e.target.value, k: '' }, id + 't')}
      />
      <input
        aria-label="What the trick stands for"
        maxLength={200}
        placeholder="What it stands for"
        value={value.h}
        onChange={(e) => set({ ...value, h: e.target.value }, id + 'h')}
      />
      {stale(value, labels) && (
        <p className="flag bad">
          The first letters no longer match: {labels.join(', ')}. Reword the trick or put the nodes back in order.
        </p>
      )}
    </div>
  );
}
