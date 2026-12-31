import { ICON, iconOf } from './art.js';
import { fits, words } from './lib.js';

/** Shows a trick, underlining the first letters when they match the items. */
export function Phrase({ trick, labels }) {
  if (!fits(trick.t, labels)) return trick.t;
  return words(trick.t).map((word, i) => {
    const [first, ...rest] = [...word];
    return (
      <span key={i}>
        {i > 0 && ' '}
        <b>{first}</b>
        {rest.join('')}
      </span>
    );
  });
}

export function Picture({ node, color }) {
  const art = `<circle r="56" fill="#fff"/><circle r="56" fill="${color}" fill-opacity=".13" stroke="${color}" stroke-width="5"/>${ICON[iconOf(node)]()}`;
  return <svg viewBox="-60 -60 120 120" className="pic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
}

export const Problem = ({ children }) =>
  children ? (
    <p className="bad" role="alert">
      {children}
    </p>
  ) : null;
