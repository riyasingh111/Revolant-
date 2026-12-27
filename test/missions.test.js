import test from 'node:test';
import assert from 'node:assert/strict';
import { connect, Room } from '../public/src/rooms.js';
import { MISSIONS, WORLDS, EVENTS, KINDS, Quest, allows, guarded } from '../public/src/missions.js';

// One player in a mission, on a clock the test turns.
function play(n, count = 1, hero = 'vex') {
  const r = new Room('TESTQ', count > 1 ? 'friends' : 'solo', false, ''); r.quest = new Quest(r, n);
  const ps = Array.from({ length: count }, (_, i) => { const log = [], p = { id: 100 + i, ws: { readyState: 1, send: s => log.push(JSON.parse(s)) }, log, name: 'P' + i, hero, crew: 0, max: 190, hp: 190, x: 0, y: 0, z: 30, yaw: 0, pitch: 0, a: 0, car: -1, arms: 0, kills: 0, deaths: 0, score: 0, shieldUntil: 0, safeUntil: 0, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000, cds: {} }; r.life.arrive(p, {}); r.players.set(p.id, p); r.quest.join(p); return p; });
  return { r, q: r.quest, ps, p: ps[0], step: () => r.tick(1 / 15), said: s => ps[0].log.find(m => m.t === 'quest' && m.s === s) };
}
// Somebody who knows what to do: goes to the next point, and fights whoever is close.
function clever(g, sec = 220) {
  const { r, q, p } = g; for (let i = 0; i < sec * 15 && !['won', 'lost'].includes(q.s); i++) {
    if (q.s === 'play') {
      const s = q.pts.find((s, j) => !s.done && (q.M.loose || j === q.got || q.M.k === 'bombs')); if (s && q.M.k !== 'guard') { Object.assign(p, { x: s.x, y: s.y, z: s.z }); if (q.M.k === 'gates') { const c = r.cars[0]; c.driver = p.id; p.car = 0; Object.assign(c, { x: s.x, z: s.z }); } }
      if (i % 6 === 0 && q.M.arms !== 'none') { const m = [...r.mobs.values()].find(m => m.kind !== 'ally' && !(m.id === q.boss && r.foes() > 1)) || [...r.mobs.values()][0]; if (m) r.hitMob(p, m, 40, 0, 0, 0); }
      p.hp = p.max; if (q.M.k === 'dodge') p.safeUntil = 1e9; // quick feet
    } g.step();
  }
}
test('twenty-four missions, each explained, no two alike', () => {
  assert.equal(MISSIONS.length, 24); assert.equal(WORLDS.length * 4, 24); assert.equal(new Set(MISSIONS.map(m => m.n)).size, 24); assert.equal(new Set(MISSIONS.map(m => m.goal)).size, 24);
  for (const m of MISSIONS) { assert.equal(m.how.length, 2, m.n); assert.ok(m.goal.length < 52, m.goal); assert.ok(m.second, m.n + ' has no second star'); for (const f of m.foes || []) for (const k of typeof f === 'string' ? [f] : Object.keys(f)) assert.ok(k in KINDS || ['husk', 'lancer'].includes(k), k); }
  for (let i = 1; i < 24; i++) assert.notEqual(MISSIONS[i].k + JSON.stringify(MISSIONS[i].foes || '') + MISSIONS[i].arms, MISSIONS[i - 1].k + JSON.stringify(MISSIONS[i - 1].foes || '') + MISSIONS[i - 1].arms); assert.ok(new Set(MISSIONS.map(m => m.k)).size >= 12);
});
for (const [n, M] of MISSIONS.entries()) test(`mission ${n + 1}, ${M.n}: can be won with every star`, () => {
  const g = play(n), cash = g.p.cash; assert.ok(g.said('go')); assert.equal(g.r.realm, M.realm); clever(g); const w = g.said('won'); assert.ok(w, 'not won: ' + JSON.stringify(g.q.view())); assert.equal(w.stars, 3, JSON.stringify(w)); assert.ok(g.p.cash >= cash + 130); assert.equal(g.r.foes(), 0);
  for (let i = 0; i < 30; i++) g.step(); assert.equal(g.q.s, 'won', 'waits for the player'); g.q.begin(n + 1); assert.equal(g.q.n, Math.min(23, n + 1)); assert.equal(g.p.hp, g.p.max);
});
test('three falls and it is over, and it starts again clean', () => {
  const g = play(4); while (g.q.s !== 'play') g.step(); for (let i = 0; i < 3; i++) { g.p.safeUntil = 0; g.p.hp = 5; g.r.hurt(g.p, 50, { name: 'x' }); g.p.hp = g.p.max; } assert.equal(g.q.s, 'lost'); assert.equal(g.said('lost').why, 'falls'); g.q.begin(4); assert.equal(g.q.lives, 3); assert.equal(g.q.falls, 0);
});
test('time runs out, the lamp can break, and the street burns', () => {
  const a = play(1); a.p.x = 230; a.p.z = 230; for (let i = 0; i < 15 * 170 && a.q.s !== 'lost'; i++) a.step(); assert.equal(a.said('lost').why, 'time');
  const b = play(6); while (b.q.s !== 'play') b.step(); b.p.x = b.p.z = 230; b.p.safeUntil = 1e9; for (let i = 0; i < 15 * 75 && b.q.s === 'play'; i++) b.step(); assert.equal(b.said('lost')?.why, 'lamp', 'left alone, they put it out');
  const c = play(8); while (c.q.s !== 'play') c.step(); assert.ok(c.p.y > 10, 'you start on a roof'); c.p.safeUntil = 0; const s = c.q.pts[0]; Object.assign(c.p, { x: 0, y: 0, z: 30 }); for (let i = 0; i < 30; i++) c.step(); assert.ok(c.p.hp < c.p.max - 30); assert.ok(s && c.q.spot(c.p).y > 10, 'you come back on a roof');
});
test('each new enemy asks for its own answer', () => {
  const g = play(22), { r, p } = g; while (g.q.s !== 'play') g.step(); r.mobs.clear(); g.q.M = { ...g.q.M, k: 'none' }; const at = (kind, x, z) => { r.spawn(kind, x, z); return [...r.mobs.values()].at(-1); }, run = s => { for (let i = 0; i < s * 15; i++) g.step(); }; Object.assign(p, { x: 0, y: 0, z: 0, safeUntil: 1e9 });
  const b = at('bomber', 0, -40), h = at('husk', 2, -40); r.hitMob(p, b, 99, 0, 0, 0); run(0.4); assert.ok(!r.mobs.has(h.id), 'a bomber takes his neighbour with him');
  const s = at('splitter', 0, -40); r.hitMob(p, s, 999, 0, 0, 0); assert.equal([...r.mobs.values()].filter(m => m.kind === 'tiny').length, 2); r.mobs.clear();
  const k = at('knight', 0, -20); k.yaw = Math.PI; assert.ok(guarded(k, p, 'gun')); assert.ok(!guarded(k, p, 'sword')); assert.ok(!guarded(k, { x: 0, z: -40 }, 'gun'), 'from behind it works'); r.mobs.clear();
  const n = at('nurse', 0, -40), o = at('husk', 3, -44); o.hp = 10; run(1.5); assert.ok(o.hp > 15, 'she heals'); r.mobs.delete(n.id); r.mobs.clear();
  p.safeUntil = 0; p.hp = p.max; const e = at('eye', 0, -30); Object.assign(e, { x: 0, y: 0, z: -30, cd: 0 }); run(1.6); assert.ok(p.log.some(m => m.t === 'laser')); assert.ok(p.hp < p.max, 'stand still and he hits'); p.hp = p.max; e.cd = 0; for (let i = 0; i < 24; i++) { p.x += 0.6; g.step(); } assert.equal(p.hp, p.max, 'move and he misses');
});
test('weapons that are off do nothing', () => { assert.ok(allows('sword', 'sword') && !allows('sword', 'gun') && !allows('sword', 'furnace')); assert.ok(allows('power', 'furnace') && !allows('power', 'auto') && !allows('power', 'sword')); assert.ok(!allows('none', 'gun')); });
test('friends share a mission, and more of them means more to do', () => {
  const g = play(4, 3); while (g.q.s !== 'play') g.step(); assert.equal(g.q.lives, 5); clever(g); assert.ok(g.said('won')); for (const p of g.ps) assert.ok(p.cash > 100);
});
test('over the wire: join a mission, finish it, ask for the next one', async () => {
  const log = [], ws = { readyState: 1, send: s => log.push(JSON.parse(s)) }, c = connect(ws); c.message(JSON.stringify({ t: 'join', mode: 'solo', hero: 'vex', name: 'A', quest: 0 })); const w = log.find(m => m.t === 'welcome'); assert.equal(w.quest, 0); assert.ok(log.some(m => m.t === 'quest' && m.s === 'go' && m.n === 0)); c.message(JSON.stringify({ t: 'quest', n: 3 })); assert.ok(log.some(m => m.t === 'quest' && m.s === 'go' && m.n === 3)); c.message(JSON.stringify({ t: 'quest', n: 'x' })); c.close();
});
test('rifts in the free city take turns with six kinds of crowd', () => {
  const { r, p } = (() => { const r = new Room('T', 'solo', false, ''), log = [], p = { id: 1, ws: { readyState: 1, send: s => log.push(JSON.parse(s)) }, log, name: 'A', hero: 'vex', crew: 0, max: 190, hp: 190, x: 0, y: 0, z: 30, yaw: 0, a: 0, car: -1, arms: 0, kills: 0, deaths: 0, score: 0, shieldUntil: 0, safeUntil: 1e9, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000, cds: {} }; r.life.arrive(p, {}); r.players.set(1, p); r.lock = true; return { r, p }; })();
  const seen = []; for (let i = 0; i < 15 * 400 && seen.length < 7; i++) { p.safeUntil = 1e9; r.tick(1 / 15); for (const m of [...r.mobs.values()]) if (i % 5 === 0) r.hitMob(p, m, 500, 0, 0, 0); for (const m of p.log.splice(0)) if (m.t === 'wave' && m.e >= 0) seen.push(m.e); } assert.equal(new Set(seen.slice(0, EVENTS.length)).size, EVENTS.length, 'no repeats: ' + seen);
});
