import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lines } from '../tools/lines.mjs';
import { keyOf } from '../public/src/spoken.js';
import { shapes, Mouth } from '../public/src/lips.js';
import { MOVES, made, why, fixes } from '../public/src/coach.js';
import { onRoad, clear, route } from '../public/src/route.js';
import { makeCity, indexCity } from '../public/src/shared.js';

test('lips close on m, b and p, round on oo, spread on ee', () => {
  const of = (w, k) => shapes(w).list.find(s => s.k === k);
  for (const [w, k] of [['mom', 'm'], ['bib', 'b'], ['pip', 'p']]) assert.equal(of(w, k).p, 1);
  assert.ok(of('moon', 'oo').w < -0.8); assert.ok(of('see', 'ee').w > 0.8); assert.ok(of('father', 'a').o > 0.6);
  assert.equal(shapes('late').list.filter(s => s.k === 'e').length, 0, 'the silent e is silent');
});

test('the mouth runs with the voice, catches up with it, and always shuts', () => {
  const m = new Mouth(); m.ready('You came back for me. I never doubted it.');
  for (let i = 0; i < 10; i++) m.step(0.033); assert.equal(m.on, false, 'waits for the voice'); assert.ok(m.o < 0.05);
  m.start(); let most = 0; for (let i = 0; i < 20; i++) { m.step(0.033); most = Math.max(most, m.o); } assert.ok(most > 0.3);
  m.sync(22); const at = m.run.t; assert.ok(Math.abs(at - m.run.list.find(s => s.at >= 22).t) < 0.01);
  for (let i = 0; i < 200; i++) m.step(0.033); assert.equal(m.on, false); assert.ok(m.o < 0.02);
  m.ready('No voice came.'); for (let i = 0; i < 40; i++) m.step(0.033); assert.ok(m.run, 'speaks without a voice too');
  m.ready('Odd: 12 \u2026 ?!'); m.start(); m.stop(); m.ready('   '); m.ready('');
});

test('every line in the game has a recording, and no two share a name', () => {
  const dir = new URL('../public/voices/', import.meta.url), all = lines(), list = JSON.parse(fs.readFileSync(new URL('list.json', dir), 'utf8')); assert.ok(all.length > 2000); assert.equal(new Set(all.map(l => keyOf(...l))).size, all.length);
  assert.deepEqual(all.filter(l => !list[keyOf(...l)]).slice(0, 5), [], 'record them with tools/voices.mjs');
  for (const l of all) { const k = keyOf(...l), [sec, ...marks] = list[k]; assert.ok(fs.statSync(new URL(k + '.mp3', dir)).size > 1000); assert.ok(sec > 0.2 && sec < 30, l[1]); for (let i = 0; i < marks.length; i += 2) assert.ok(marks[i] < l[1].length && marks[i + 1] < sec + 0.1); }
});

test('a recorded mouth opens with the sound and shuts when it breathes', () => {
  const m = new Mouth(); let loud = 0.15, most = 0; m.ready('Father has gone far away', 2); m.level = () => loud; m.start(); for (let i = 0; i < 20; i++) { m.step(0.033); most = Math.max(most, m.o); } assert.ok(most > 0.3);
  loud = 0; for (let i = 0; i < 8; i++) m.step(0.033); assert.ok(m.o < 0.12, 'shut in a pause'); m.stop(); assert.equal(m.level, null);
});

test('every body move is named, drawn and recognised', () => {
  assert.equal(MOVES.length, 8); for (const m of MOVES) { assert.ok(m.n && m.d && m.r && m.l); assert.deepEqual(made({ ok: true, [m.k]: 1 }), [m.k]); }
  assert.deepEqual(made({ ok: false, fire: true }), []); assert.deepEqual(made(null), []);
});

test('a blocked or busy camera is explained, with a way out', () => {
  const e = name => Object.assign(new Error('x'), { name });
  assert.ok(why(e('NotAllowedError'), 'camera', 'denied').blocked); assert.match(why(e('NotReadableError'), 'camera').s, /Another app/); assert.match(why(e('Silent'), 'microphone').s, /heard nothing/);
  assert.ok(fixes('Camera', false).length >= 3 && fixes('Camera', true).length >= 3);
});

test('a wedged car is put back on an open road, facing where it has to go', () => {
  const city = indexCity(makeCity());
  for (const [x, z] of [[84.8, -110.6], [-37, 50], [12, 171], [-200, -98]]) { const r = onRoad({ x, z }, { x: x + 40, z: z + 40 }); assert.ok(clear(city, { x: r.x, z: r.z }, { x: r.x + 0.1, z: r.z }, 1.7), `${x},${z}`); assert.ok(Number.isFinite(r.yaw)); }
  assert.ok(route(city, { x: 0, y: 0, z: 0 }, { x: 60, y: 0, z: 60 }, 1.9).pts.length > 1);
});
