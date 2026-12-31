import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { colr, scene } from './art.js';
import { flat, saveScore } from './lib.js';
import { Phrase, Picture, Problem } from './parts.jsx';

const layoutFor = (width) => (width >= 940 ? 'wide' : width >= 520 ? 'mid' : 'one');

export default function MapView({ id }) {
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.map(id).then(setMap, (e) => setError(e.message));
  }, [id]);
  if (error)
    return (
      <>
        <Problem>{error}</Problem>
        <p>
          <a href="#/">Back to all chapters</a>
        </p>
      </>
    );
  return map ? <Loaded map={map} /> : <p>Drawing the map…</p>;
}

function Loaded({ map }) {
  const { ideas, art } = map;
  const [sel, setSel] = useState(null);
  const [tour, setTour] = useState(-1); // idea shown step by step, -1 when off
  const [rec, setRec] = useState(null); // memory test: { node id: 0 shown, 1 knew it, 2 not yet }
  const [zoom, setZoom] = useState(1);
  const [layout, setLayout] = useState(null);
  const box = useRef(null);
  const notes = useRef(null);

  useLayoutEffect(() => {
    const measure = () => setLayout(layoutFor(box.current.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const drawing = useMemo(
    () => ({ __html: layout ? scene(map, art, layout, { sel, rec, tour }) : '' }),
    [map, art, layout, sel, rec, tour],
  );
  // Redrawing replaces the picture, so put keyboard focus back where it was.
  const focused = useRef(null);
  useLayoutEffect(() => {
    if (focused.current) document.getElementById(focused.current)?.focus({ preventScroll: true });
    focused.current = null;
  }, [drawing]);
  useEffect(() => {
    if (tour < 0) return;
    const top = document.getElementById('g' + tour)?.getBoundingClientRect().top;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (top !== undefined) window.scrollBy({ top: top - 90, behavior: calm ? 'auto' : 'smooth' });
  }, [tour]);

  const subs = ideas.flatMap((i) => i.subs);
  const node = flat(ideas).find((n) => n.id === sel);
  const parentOf = (n) => ideas.findIndex((i) => i === n || i.subs.includes(n));

  function choose(event) {
    const target = event.target.closest('[data-v]');
    if (!target || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    const picked = target.dataset.v;
    if (tour >= 0) return setTour(ideas.findIndex((i) => i.id === picked || i.subs.some((s) => s.id === picked)));
    focused.current = target.id;
    setSel(picked);
    if (rec && !(picked in rec) && subs.some((s) => s.id === picked)) setRec({ ...rec, [picked]: 0 });
  }
  function toggleTest() {
    setTour(-1);
    setRec(rec ? null : {});
    setSel(rec ? null : ideas[0].id);
  }
  function mark(value) {
    const next = { ...rec, [sel]: value };
    setRec(next);
    const waiting = ideas.find((i) => i.subs.some((s) => !(s.id in next)));
    if (waiting) setSel(waiting.id);
    if (subs.every((s) => next[s.id])) saveScore(map.id, subs.filter((s) => next[s.id] === 1).length, subs.length);
  }
  function step(by) {
    if (tour + by >= ideas.length) {
      setTour(-1);
      window.scrollTo(0, 0);
    } else setTour(tour + by);
  }

  let dock = null;
  if (rec) dock = <TestDock {...{ ideas, art, subs, node, rec, mark, parentOf }} finish={toggleTest} />;
  else if (tour >= 0)
    dock = (
      <TourDock idea={ideas[tour]} index={tour} color={colr(tour, art)} last={tour === ideas.length - 1} step={step} />
    );
  else if (node) {
    const at = parentOf(node);
    dock = (
      <>
        {ideas[at] !== node && <Picture node={node} color={colr(at, art)} />}
        <div>
          <p className="mute">
            {ideas[at] === node ? map.title : ideas[at].label}, {node.link || 'includes'}
          </p>
          <h3>{node.label}</h3>
          <p>{node.note}</p>
        </div>
        <div className="row">
          {node.sec > 0 && (
            <button onClick={() => notes.current.querySelector('.on')?.scrollIntoView({ block: 'center' })}>
              See in notes
            </button>
          )}
          <button
            onClick={() => {
              focused.current = 'm' + sel;
              setSel(null);
            }}
          >
            Close
          </button>
        </div>
      </>
    );
  }
  const tricks = ideas.map((idea, k) => [idea, k]).filter(([idea]) => idea.trick?.t);

  return (
    <>
      <p>
        <a href="#/">All chapters</a>
      </p>
      <div className="row spread">
        <div>
          <h2>{map.title}</h2>
          <p className="mute">
            {rec
              ? 'Tap a “?” to see the answer.'
              : tour >= 0
                ? 'One part at a time.'
                : 'Start at number 1. Tap any picture to see what it means.'}
          </p>
        </div>
        <div className="row">
          {!rec && (
            <button
              className={tour < 0 ? 'go' : ''}
              onClick={() => {
                setSel(null);
                setTour(tour < 0 ? 0 : -1);
              }}
            >
              {tour < 0 ? 'Explain step by step' : 'Show whole map'}
            </button>
          )}
          {tour < 0 && subs.length > 0 && <button onClick={toggleTest}>{rec ? 'End test' : 'Test my memory'}</button>}
          <button aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.25)}>
            −
          </button>
          <button aria-label="Zoom in" disabled={zoom >= 2.5} onClick={() => setZoom(zoom + 0.25)}>
            +
          </button>
        </div>
      </div>
      <div className="stage">
        <div id="mapbox" ref={box}>
          <div
            style={{ width: zoom * 100 + '%' }}
            onClick={choose}
            onKeyDown={choose}
            dangerouslySetInnerHTML={drawing}
          />
        </div>
        {dock && (
          <div className="dock" role="status">
            {dock}
          </div>
        )}
      </div>
      {!rec && (map.trick?.t || tricks.length > 0) && (
        <section className="tricks">
          <h2>Memory tricks</h2>
          {map.trick?.t && (
            <div className="big">
              <p className="ph">
                <Phrase trick={map.trick} labels={ideas.map((i) => i.label)} />
              </p>
              <p>{map.trick.h}</p>
            </div>
          )}
          <div className="tips">
            {tricks.map(([idea, k]) => (
              <div className="tip" key={idea.id} style={{ '--c': colr(k, art) }}>
                <p>
                  {k + 1}. {idea.label}
                </p>
                <p className="ph">
                  <Phrase trick={idea.trick} labels={idea.subs.map((s) => s.label)} />
                </p>
                <p>{idea.trick.h}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {!rec && (
        <section className="gap">
          <h2>Chapter notes</h2>
          <div className="notes cols" ref={notes}>
            {map.sections.map((s) => (
              <section key={s.id} className={node?.sec === s.id ? 'on' : ''}>
                <h4>{s.h}</h4>
                <p>
                  <Marked text={s.t} phrase={node?.sec === s.id ? node.ev : ''} />
                </p>
              </section>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Marked({ text, phrase }) {
  const at = phrase ? text.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + phrase.length)}</mark>
      {text.slice(at + phrase.length)}
    </>
  );
}

function TourDock({ idea, index, color, last, step }) {
  return (
    <>
      <div>
        <h3>
          {index + 1}. {idea.label}
        </h3>
        <p>{idea.note}</p>
        <ul className="steps">
          {idea.subs.map((s) => (
            <li key={s.id}>
              <Picture node={s} color={color} />
              <span>
                <b>{s.label}</b> {s.note}
              </span>
            </li>
          ))}
        </ul>
        {idea.trick?.t && (
          <p>
            Memory trick:{' '}
            <span className="ph">
              <Phrase trick={idea.trick} labels={idea.subs.map((s) => s.label)} />
            </span>
          </p>
        )}
      </div>
      <div className="row">
        <button disabled={index === 0} onClick={() => step(-1)}>
          Back
        </button>
        <button className="go" onClick={() => step(1)}>
          {last ? 'Finish' : 'Next'}
        </button>
      </div>
    </>
  );
}

function TestDock({ ideas, art, subs, node, rec, mark, parentOf, finish }) {
  const checked = subs.filter((s) => rec[s.id]).length;
  const knew = subs.filter((s) => rec[s.id] === 1).length;
  const at = Math.max(0, parentOf(node));
  const idea = ideas[at];
  if (checked === subs.length) {
    return (
      <>
        <div>
          <h3>
            You knew {knew} of {subs.length}
          </h3>
          <p>
            {knew < subs.length
              ? 'Read the tricks again for the ones marked “Not yet”.'
              : 'You remembered the whole chapter.'}
          </p>
        </div>
        <button className="go" onClick={finish}>
          Finish
        </button>
      </>
    );
  }
  if (node && rec[node.id] === 0) {
    return (
      <>
        <Picture node={node} color={colr(at, art)} />
        <div>
          <h3>{node.label}</h3>
          <p>{node.note}</p>
        </div>
        <div className="row">
          <button className="go" onClick={() => mark(1)}>
            I knew it
          </button>
          <button onClick={() => mark(2)}>Not yet</button>
        </div>
      </>
    );
  }
  return (
    <>
      <div>
        <h3>Say it, then tap a “?” to check</h3>
        {idea.trick?.t && (
          <p>
            Hint for {idea.label}:{' '}
            <span className="ph">
              <Phrase trick={idea.trick} labels={idea.subs.map((s) => s.label)} />
            </span>
          </p>
        )}
      </div>
      <p className="mute">
        {checked} of {subs.length} checked, {knew} known
      </p>
    </>
  );
}
