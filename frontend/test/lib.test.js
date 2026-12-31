import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ICON, mini, scene } from '../src/art.js';
import { fits, flat, move, stale } from '../src/lib.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const seed = read('../../backend/app/seed.json');

test('the server and the page know the same pictures', () => {
  assert.deepEqual(
    read('../../backend/app/icons.json').sort(),
    Object.keys(ICON)
      .filter((n) => n !== 'question')
      .sort(),
  );
});

test('first-letter tricks match their items', () => {
  assert.ok(fits('Sunny Weather Counts', ['Sunlight', 'Water', 'Carbon dioxide']));
  for (const c of seed) {
    assert.ok(
      !stale(
        c.trick,
        c.ideas.map((i) => i.label),
      ),
      c.id,
    );
    for (const i of c.ideas)
      assert.ok(
        !stale(
          i.trick,
          i.subs.map((s) => s.label),
        ),
        i.label,
      );
  }
});

test('every chapter draws in every layout, and text is escaped', () => {
  for (const c of seed)
    for (const layout of ['wide', 'mid', 'one']) {
      const svg = scene(c, c.art, layout);
      assert.ok(!/NaN|undefined/.test(svg), `${c.id} ${layout}`);
      for (const n of flat(c.ideas)) assert.ok(svg.includes(`data-v="${n.id}"`));
    }
  const evil = structuredClone(seed[0]);
  evil.title = evil.ideas[0].label = evil.ideas[0].subs[0].label = '<img src=x onerror=1>';
  assert.ok(!(scene(evil, 'custom', 'wide') + mini('custom', evil)).includes('<img'));
});

test('a map with one idea and no subtopics still draws', () => {
  const small = { title: 'Small', ideas: [{ ...seed[0].ideas[0], subs: [] }] };
  for (const layout of ['wide', 'mid', 'one']) assert.ok(!scene(small, 'custom', layout).includes('NaN'));
});

test('moving a subtopic past the edge puts it in the next idea', () => {
  const { ideas } = seed[0];
  const last = ideas[0].subs.at(-1).id;
  assert.equal(move(ideas, last, 1)[1].subs[0].id, last);
  assert.equal(move(ideas, ideas[0].id, -1), ideas);
});
