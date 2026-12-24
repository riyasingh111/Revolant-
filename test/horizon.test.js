import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../public/src/shared.js';
import { INTRO } from '../public/src/tale.js';
import { SEASON2, DINNERS, DATE, FAMILY, CAST } from '../public/src/horizon.js';
import { REALMS, makeCity, indexCity, collide, groundAt } from '../public/src/shared.js';
import { findAnchor, hook, swingStep, letGo } from '../public/src/swing.js';

test('every filmed scene has known actors, speakers and choices', () => {
  const poses = ['stand', 'sit', 'mourn', 'hold', 'fall', 'fly', 'run', 'hips', 'point', 'aim', 'shrug', 'facepalm', 'cheer', 'hug', 'sword', 'swing', 'handr', 'handl'], cast = new Set([...CAST, 'saved', 'missed']);
  const films = [...SEASON2.flatMap(c => [c.film.open, c.film.close, c.film.mid || []]), ...DINNERS, ...['wren', 'idris', 'mika'].flatMap(w => [0, 1, 2].map(n => DATE(w, n))), ...Object.keys(HEROES).map(INTRO)];
  for (const f of films) for (const s of f) {
    assert.match(s.cam, /^(close:\w+|two:\w+,\w+|two|hands|wide|low|crane|sky|hug|back|rise|plunge)$/); assert.ok(s.cast.length);
    for (const c of s.cast) { assert.ok(cast.has(c[0]), c[0]); assert.ok(poses.includes(c[1]), c[1]); }
    for (const id of (s.cam.split(':')[1] || '').split(',').filter(Boolean)) assert.ok(s.cast.some(c => c[0] === id), s.cam);
    for (const [who, line] of s.say) { assert.ok(cast.has(who), who); assert.ok(line.length < 140, line); assert.ok(!/\{(?!love|word)/.test(line)); }
    for (const c of s.choose || []) assert.ok(c.length === 2 || c.length === 4);
  }
  for (const c of SEASON2) { assert.ok(REALMS[c.realm] && c.goal); assert.ok(c.waves || c.beacons || c.fall || c.duel, c.name + ' can be finished'); }
  assert.ok(SEASON2.at(-1).boss && (SEASON2.at(-1).wave0 + 1) % 3 === 0);
  for (const f of Object.values(FAMILY)) for (const m of f.chat) assert.equal(m.length, 3);
});

test('swinging down an avenue covers ground and stays in control', () => {
  const city = indexCity(makeCity()), dt = 1 / 60; let covered = 0, hooks = 0, air = 0, frames = 0;
  for (const [x, z, fx, fz] of [[0, 200, 0, -1], [60, 200, 0, -1], [-200, 0, 1, 0]]) {
    const p = { x, y: 22, z }, v = { x: fx * 12, y: 0, z: fz * 12 }, f = { x: fx, z: fz }, from = { ...p }; let line = null, wait = 0;
    for (let i = 0; i < 60 * 14; i++) {
      wait -= dt; if (!line && wait < 0 && v.y < 5) { const a = findAnchor(city, p, f, false); if (a) { assert.ok(a.y > p.y + 7); line = hook(city, p, a); hooks++; } }
      if (line) { if (swingStep(line, p, v, f, dt)) { line = null; wait = 0.22; letGo(v); } } else v.y -= 30 * dt;
      p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; collide(city, p, 0.45); const g = groundAt(city, p.x, p.z, p.y); if (p.y <= g) { p.y = g; v.y = Math.max(0, v.y); if (!line) v.y = 11.5; } else air++; frames++;
      assert.ok(Math.hypot(v.x, v.y, v.z) < 80 && Number.isFinite(p.x + p.y + p.z));
    }
    covered += Math.hypot(p.x - from.x, p.z - from.z);
  }
  console.log('average distance', Math.round(covered / 3), 'hooks', hooks, 'time in the air', (air / frames).toFixed(2));
  assert.ok(hooks > 12); assert.ok(covered / 3 > 180); assert.ok(air / frames > 0.85);
});

test('there is always something to hook when a second city hangs overhead', () => { const none = { buildings: [] }, p = { x: 0, y: 40, z: 0 }, f = { x: 0, z: -1 }, a = findAnchor(none, p, f, true); assert.ok(a.sky && a.y > 60); assert.equal(findAnchor(none, p, f, false), null); });
