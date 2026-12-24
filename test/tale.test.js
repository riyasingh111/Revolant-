import test from 'node:test';
import assert from 'node:assert/strict';
import { tell } from '../public/src/tell.js';
import { TALES, INTRO, LEADS, JOBS, DUO, BARKS, CHATTER, ALLY } from '../public/src/tale.js';
import { HEROES, REALMS } from '../public/src/shared.js';
import { CHAPTERS, LINES, GAGS, NAMES } from '../public/src/script.js';
import { SEASON2 } from '../public/src/horizon.js';

test('no line comes back before all the others were heard, and never twice in a row', () => {
  for (const n of [1, 2, 3, 7, 26]) {
    const list = Array.from({ length: n }, (_, i) => 'line ' + i); let last = null;
    for (let round = 0; round < 40; round++) { const heard = new Set(); for (let i = 0; i < n; i++) { const l = tell('t' + n, list); if (n > 1) assert.notEqual(l, last); heard.add(last = l); } assert.equal(heard.size, n); }
  }
  assert.ok(['a', 'b'].includes(tell('t7', ['a', 'b']))); // a list that got shorter starts over
});

test('every hero has their own world, vision, mission and introduction', () => {
  const seen = new Set();
  for (const h of Object.keys(HEROES)) {
    const t = TALES[h]; assert.ok(t && REALMS[t.realm]); for (const k of ['world', 'where', 'vision', 'mission', 'first', 'ask', 'answer', 'hope', 'vow']) { assert.ok(t[k], h + ' ' + k); assert.ok(!seen.has(t[k]), t[k]); seen.add(t[k]); assert.ok(t[k].length < 140, t[k]); }
    assert.ok(INTRO(h).length >= 4 && INTRO(h)[0].title === HEROES[h].name);
  }
});

test('every chapter opens with what happened, what changed and a mission, and its jobs exist', () => {
  for (const [k, list] of [['story', CHAPTERS], ['two', SEASON2]]) {
    assert.equal(LEADS[k].length, list.length);
    LEADS[k].forEach((l, i) => { for (const f of ['before', 'now', 'mission']) assert.ok(l[f].length > 20 && l[f].length < 200, l[f]); for (const j of l.jobs) { assert.ok(JOBS[j], j); if (JOBS[j].swap) assert.ok(JOBS[JOBS[j].swap] && !JOBS[JOBS[j].swap].swap); if (JOBS[j].k === 'hands' || JOBS[j].k === 'together') assert.ok(JOBS[j].swap && (k === 'story' || list[i].pair), j + ' needs a partner'); } });
  }
  for (const j of Object.values(JOBS)) assert.ok(j.n > 0 && j.line && (NAMES[j.who] || ['love', 'other'].includes(j.who)) && (j.k !== 'fetch' || j.item));
  const last = SEASON2.at(-1); assert.ok(last.pair && last.boss && last.film.mid.some(s => s.cam === 'hands'));
});

test('there is plenty to say, and nothing is written twice', () => {
  for (const w of ['wren', 'idris', 'mika']) for (const k of ['take', 'kill', 'move', 'hurt', 'down', 'idle']) assert.ok(DUO[w][k].length >= 2, w + k);
  for (const h of Object.keys(HEROES)) { assert.ok(LINES[h].length >= 8); assert.ok(BARKS[h].q.length >= 3 && BARKS[h].r.length >= 3); }
  for (const g of Object.values(GAGS)) assert.ok(g.length >= 2); const all = [...CHATTER, ...ALLY, ...Object.values(LINES).flat(), ...Object.values(DUO).flatMap(d => Object.values(d).flat())]; assert.equal(new Set(all).size, all.length);
});
