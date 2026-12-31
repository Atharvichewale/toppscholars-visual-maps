export const flat = (ideas) => ideas.flatMap((idea) => [idea, ...idea.subs]);
export const words = (text) => String(text || '').match(/[\p{L}\p{M}\p{N}'’-]+/gu) || [];

/** Do the first letters of the trick stand for these labels, in the same order? */
export function fits(phrase, labels) {
  const first = (text) => String(text).trim().toLowerCase()[0];
  const list = words(phrase);
  return list.length === labels.length && list.every((word, i) => first(word) === first(labels[i]));
}

/** A first-letter trick that no longer matches, because a node was renamed, moved or deleted. */
export const stale = (trick, labels) => labels.length > 0 && trick?.k === 'L' && !!trick.t && !fits(trick.t, labels);

export const newNode = (label) => ({
  id: 'n' + crypto.getRandomValues(new Uint32Array(2)).join(''),
  label,
  link: 'includes',
  sec: 0,
  ev: '',
  note: '',
  low: false,
  icon: '',
  confirmed: false,
  bad: 'No notes section chosen yet.',
});

/** Move a node up or down. A subtopic at the edge of its idea moves into the next idea. */
export function move(ideas, id, step) {
  const next = structuredClone(ideas);
  const top = next.findIndex((i) => i.id === id);
  const swap = (list, a) => {
    if (!list[a + step]) return false;
    [list[a], list[a + step]] = [list[a + step], list[a]];
    return true;
  };
  if (top >= 0) return swap(next, top) ? next : ideas;
  const p = next.findIndex((i) => i.subs.some((s) => s.id === id));
  const list = next[p].subs;
  const at = list.findIndex((s) => s.id === id);
  if (swap(list, at)) return next;
  const target = next[p + step];
  if (!target || target.subs.length >= 6) return ideas;
  const [node] = list.splice(at, 1);
  if (step < 0) target.subs.push(node);
  else target.subs.unshift(node);
  return next;
}

const BEST = 'visual-maps-best';
export function bestScores() {
  try {
    return JSON.parse(localStorage.getItem(BEST)) || {};
  } catch {
    return {};
  }
}
export function saveScore(id, knew, total) {
  try {
    localStorage.setItem(BEST, JSON.stringify({ ...bestScores(), [id]: [knew, total] }));
  } catch {
    /* private window */
  }
}
