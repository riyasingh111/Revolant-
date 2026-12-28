import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Human, MEN } from '../public/src/human.js';
import { HEROES } from '../public/src/shared.js';

const dir = new URL('../public/human/', import.meta.url), src = new URL('../public/src/', import.meta.url), index = JSON.parse(fs.readFileSync(new URL('index.json', dir), 'utf8'));
const seconds = f => fs.statSync(new URL(f, dir)).size * 8 / 96000; // constant 96 kbit

test('every hero has a real voice for every moment, inside the file', () => {
  const end = seconds('efforts.mp3') + 0.1;
  for (const h of Object.keys(HEROES)) for (const k of ['hurt', 'swing', 'heavy', 'jump', 'down']) { const l = index.efforts[h]?.[k]; assert.ok(l?.length, h + ' ' + k); for (const [a, n] of l) assert.ok(a >= 0 && n > 0.08 && n < 1.8 && a + n < end, `${h} ${k} ${a} ${n}`); }
  for (const m of MEN) assert.ok(HEROES[m]); assert.ok(index.efforts.villain.laugh.length);
});

test('every word the announcer is asked for exists', () => {
  const asked = new Set(), end = seconds('calls.mp3') + 0.1;
  for (const f of fs.readdirSync(src)) for (const m of fs.readFileSync(new URL(f, src), 'utf8').matchAll(/(?:snd|this)\.call\((.*?)\);/g)) for (const w of m[1].matchAll(/'(\w+)'/g)) asked.add(w[1]);
  assert.ok(asked.size >= 12, [...asked].join()); for (const w of asked) assert.ok(index.calls[w] || index.shouts[w], 'missing word ' + w);
  for (const [a, n] of Object.values(index.calls)) assert.ok(a + n < end);
});

test('every shout of Mahayuddh is recorded and used', () => {
  const code = fs.readFileSync(new URL('epic.js', src), 'utf8'), end = seconds('shouts.mp3') + 0.1; assert.equal(Object.keys(index.shouts).length, 8);
  for (const [k, [a, n]] of Object.entries(index.shouts)) { assert.ok(a + n < end); assert.ok(code.includes(`'${k}'`), k + ' is never heard'); }
});

test('nobody shouts at every step or repeats the same shout', () => {
  const h = new Human('http://x/'), got = []; h.index = index;
  for (let t = 0; t < 20; t += 0.1) { const c = h.pick('cinderjack', 'hurt', 'me', t, () => 0.3); if (c) got.push([t, c.at]); }
  assert.ok(got.length > 20 && got.length < 40, String(got.length));
  for (let i = 1; i < got.length; i++) { assert.ok(got[i][0] - got[i - 1][0] > 0.5); assert.notEqual(got[i][1], got[i - 1][1]); }
  assert.equal(h.pick('nobody', 'hurt', 'x', 50), null);
});
