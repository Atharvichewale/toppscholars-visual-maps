import { useEffect, useState } from 'react';
import { api } from './api.js';
import { mini } from './art.js';
import { bestScores } from './lib.js';
import { Problem } from './parts.jsx';

const TINT = {
  photo: ['#dff0c8', '#24361c'],
  water: ['#cfe9fb', '#173247'],
  french: ['#ffdccf', '#43241b'],
  custom: ['#ece6ff', '#2c2547'],
};
const STEPS = [
  ['See', 'Look at the whole chapter in one map. Start at number 1.'],
  ['Remember', 'Learn a short, funny line for each part.'],
  ['Test', 'Hide the answers and check what you know.'],
];

export default function Home() {
  const [chapters, setChapters] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.chapters().then(setChapters, (e) => setError(e.message));
  }, []);
  const best = bestScores();
  return (
    <>
      <h2>Pick a chapter to start</h2>
      <p className="mute">Each chapter becomes one picture you can tap, with tricks to help you remember it.</p>
      <Problem>{error}</Problem>
      {!chapters && !error && <p>Loading chapters…</p>}
      {chapters?.length === 0 && <p>No chapters are ready yet. A teacher needs to approve one first.</p>}
      <div className="cards">
        {chapters?.map((c) => {
          const [light, dark] = TINT[c.art] || TINT.custom;
          const score = best[c.id];
          return (
            <a
              key={c.id}
              className="chcard"
              href={'#/map/' + encodeURIComponent(c.id)}
              style={{ background: `light-dark(${light},${dark})` }}
            >
              <span dangerouslySetInnerHTML={{ __html: mini(c.art, c) }} />
              <span className="ct">{c.title}</span>
              <span>{[c.subject, `${c.ideas.length} main ideas`].filter(Boolean).join(', ')}</span>
              <span className="st">{score ? `You remembered ${score[0]} of ${score[1]}` : 'Start learning'}</span>
            </a>
          );
        })}
      </div>
      <h2 className="gap">How it works</h2>
      <ol className="how">
        {STEPS.map(([title, text]) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
