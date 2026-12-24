import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, connect } from '../public/src/rooms.js';
import { Life, SHOPS, GOODS, TASKS, STORIES, TWISTS, priceOf } from '../public/src/life.js';
import { TASK, AGENT, SECRET, QUIPS, KEEPER } from '../public/src/gossip.js';
import { JOBS, HINTS } from '../public/src/tale.js';
import { makeCity, indexCity, collide } from '../public/src/shared.js';

// A room whose clock the test turns, with players who only listen.
function room(n = 1, o = {}) {
  const r = new Room('TESTS', n > 1 ? 'friends' : 'solo', !!o.versus, o.game || ''); if (o.traitor) r.life.betray();
  const ps = Array.from({ length: n }, (_, i) => { const log = [], p = { id: i + 1, ws: { readyState: 1, send: s => log.push(JSON.parse(s)) }, log, name: 'P' + (i + 1), hero: 'vex', crew: 0, max: 190, hp: 190, x: i * 2, y: 0, z: 30, yaw: 0, pitch: 0, a: 0, car: -1, arms: 0, kills: 0, deaths: 0, score: 0, shieldUntil: 0, safeUntil: 0, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000, cds: {} }; r.life.arrive(p, { purse: o.purse }); r.players.set(p.id, p); return p; });
  return { r, ps, p: ps[0], go(sec) { for (let i = 0; i < sec * 15; i++) r.tick(1 / 15); }, until(f, sec = 200) { for (let i = 0; i < sec * 15; i++) { if (f()) return true; r.tick(1 / 15); } return false; } };
}
const has = (p, f) => p.log.some(f);

test('shops stand on the pavement and sell only what you can pay for', () => {
  const city = indexCity(makeCity()); for (const s of SHOPS) assert.equal(collide(city, { x: s.x, y: 0, z: s.z }, 1), null, s.n + ' is inside a wall');
  const { r, p } = room(1, { purse: { cash: 600, gear: { twin: 99, nonsense: 5, soup: 4 } } }); assert.deepEqual(p.gear, { twin: 1 }); p.x = 100; p.z = 100; r.life.buy(p, 'heart'); assert.equal(p.cash, 600, 'too far from a shop');
  p.x = SHOPS[0].x; p.z = SHOPS[0].z; r.life.buy(p, 'heart'); assert.equal(p.gear.heart, 1); assert.equal(p.cash, 600 - GOODS.heart.p); assert.equal(p.max, 228); assert.ok(priceOf('heart', 1) > priceOf('heart', 0)); r.life.buy(p, 'twin'); r.life.buy(p, '__proto__'); assert.equal(p.gear.twin, 1);
  p.hp = 10; r.life.buy(p, 'soup'); assert.equal(p.hp, p.max); r.life.buy(p, 'spare'); const cash = p.cash; r.life.buy(p, 'drone'); assert.equal(p.cash, cash, 'not enough money'); r.hurt(p, 9999, { name: 'x' }); assert.equal(p.hp, Math.round(p.max / 2)); r.go; r.time += 9; r.hurt(p, 9999, { name: 'x' }); assert.equal(p.hp, 0);
});
test('versus starts everybody equal', () => { const { p } = room(2, { versus: true, purse: { cash: 5000, gear: { twin: 1 } } }); assert.equal(p.cash, 0); assert.deepEqual(p.gear, {}); });
for (const k of TASKS) test('task: ' + k + ' can be won, pays everyone, and turns the world', () => {
  const { r, ps, p, go, until } = room(2); r.time = 1; r.life.begin(k); assert.ok(has(p, m => m.t === 'task' && m.s === 'go' && m.k === k)); const T = r.life.task, cash = p.cash; let ok;
  if (k === 'drive') { const c = r.cars[2]; c.driver = p.id; p.car = 2; Object.assign(c, T.pts[0]); go(0.2); assert.equal(T.got, 1); Object.assign(c, T.pts[1]); ok = until(() => !r.life.task, 2); }
  else if (k === 'chase') { const m = r.mobs.get(T.mob), a = { x: m.x, z: m.z }; go(4); assert.ok(Math.hypot(m.x - a.x, m.z - a.z) > 15, 'the thief runs'); r.hitMob(p, m, 9999, 0, 0, 0); ok = until(() => !r.life.task, 2); }
  else ok = until(() => { if (!r.life.task) return true; p.hp = p.max; const s = k === 'race' ? T.pts[T.got] : T.pts.find(q => !q.done); if (s) { p.x = s.x; p.z = s.z; } return false; }, 60);
  assert.ok(ok); assert.ok(has(p, m => m.t === 'task' && m.s === 'won'), 'won'); assert.ok(p.cash > cash && ps[1].cash > 0); assert.equal(r.foes(), 0); go(6); assert.ok(has(p, m => m.t === 'turn' && m.w > 0)); assert.ok(until(() => r.phase === 'fight', 20), 'the next fight still comes');
});
test('a task nobody does ends by itself', () => { const { r, p, until } = room(1); r.life.begin('parcels'); p.x = 235; p.z = 235; assert.ok(until(() => !r.life.task, 90)); assert.ok(has(p, m => m.s === 'lost')); });
test('a fight is followed by a task, and worlds do not repeat', () => {
  const { r, p, until } = room(1); assert.ok(until(() => r.phase === 'fight', 20)); assert.ok(until(() => { p.hp = p.max; for (const m of [...r.mobs.values()]) if (m.yield) r.mobs.delete(m.id); else r.hitMob(p, m, 999, 0, 0, 0); return r.life.task; }, 60)); r.life.finish(true); const seen = []; for (let i = 0; i < TWISTS.length - 1; i++) { r.life.turn(); seen.push(r.life.twist); } assert.equal(new Set(seen).size, seen.length);
});
test('a villain gives up, joins you, fights, and leaves or turns', () => {
  const { r, p, go, until } = room(1); r.phase = 'fight'; r.ready = Infinity; r.spawn('husk', p.x + 3, p.z); const m = [...r.mobs.values()][0]; r.life.waver(); assert.ok(m.waver); r.hitMob(p, m, 9999, 0, 0, 0); assert.ok(m.yield && r.mobs.has(m.id), 'he is not killed'); r.hitMob(p, m, 50, 0, 0, 0); assert.ok(r.mobs.has(m.id)); p.x = m.x; p.z = m.z; r.life.recruit(p, m.id);
  const a = [...r.mobs.values()].find(o => o.kind === 'ally'); assert.ok(a?.pal === p.id); assert.equal(r.foes(), 0); r.spawn('husk', p.x + 9, p.z); p.safeUntil = 1e9; assert.ok(until(() => !r.foes(), 30), 'the new friend shoots'); a.turns = true; a.until = 0; go(0.2); assert.ok(!r.mobs.has(a.id)); assert.equal(r.foes(), 1, 'and he was bad all along'); assert.ok(has(p, q => q.t === 'quip' && q.k === 'betray'));
});
test('secret missions: each kind can be finished', () => {
  for (const want of ['roof', 'stash', 'bug']) { const { r, p, until } = room(1); r.phase = want === 'bug' ? 'fight' : 'calm'; r.ready = Infinity; r.timer = 999; for (let i = 0; i < 4; i++) r.spawn('husk', 150 + i * 4, 120); p.safeUntil = 1e9; for (let i = 0; i < 80 && p.agent?.k !== want; i++) r.life.assign(p); assert.equal(p.agent.k, want); const a = p.agent; assert.ok(until(() => { if (!p.agent) return true; const q = a.at || r.mobs.get(a.id); p.x = q.x; p.z = q.z; p.y = q.y; if (want === 'stash') r.mobs.clear(); return false; }, 12), want); assert.ok(has(p, m => m.t === 'secret' && m.s === 'done')); assert.ok(p.cash > 0); }
});
test('traitor: secret role, friendly fire, right and wrong suspects', () => {
  const { r, ps, go } = room(3, { traitor: true }); go(35); const T = r.life.tr, bad = ps.find(p => p.id === T.who), good = ps.filter(p => p !== bad); assert.ok(bad); assert.equal(ps.filter(p => has(p, m => m.t === 'role' && m.bad)).length, 1); assert.ok(!has(good[0], m => JSON.stringify(m).includes('"bad":1')), 'nobody else is told');
  const kill = (a, b) => { b.hp = 0; r.life.felled(b, a); b.hp = b.max; }; good[0].cash = 300; kill(good[0], good[1]); assert.equal(good[0].cash, 200); assert.ok(has(bad, m => m.t === 'oops')); kill(bad, good[0]); assert.equal(T.got, 1); kill(good[1], bad); assert.ok(has(bad, m => m.t === 'verdict' && m.crew === 1 && m.how === 'caught')); assert.equal(T.who, 0); go(57); assert.ok(T.who && T.who !== bad.id, 'someone else next time');
});
test('over the wire: a hosted traitor game lets friends hurt each other only while there is a traitor', () => {
  const mk = j => { const b = { log: [] }; b.line = connect({ readyState: 1, send: s => b.log.push(JSON.parse(s)) }); b.send = m => b.line.message(JSON.stringify(m)); b.send({ t: 'join', ...j }); b.w = b.log.find(m => m.t === 'welcome'); return b; };
  const a = mk({ mode: 'create', traitor: true, name: 'A', hero: 'vex' }), b = mk({ mode: 'join', code: a.w.code, name: 'B', hero: 'vex' }); assert.ok(a.w.traitor && b.w.traitor); a.send({ t: 'hit', w: 'p', id: b.w.id, d: 20 }); assert.ok(!b.log.some(m => m.t === 'hurt')); a.line.close(); b.line.close();
});
test('every task has its stories, and every message its words', () => { for (const k of TASKS) { assert.equal(TASK[k].length, STORIES); for (const s of TASK[k]) { assert.ok(s.title && s.won && s.lost && s.open.length === 2); assert.equal(Array.isArray(s.goal), k === 'drive'); } } assert.ok(AGENT.every(a => a.length === 2)); for (const k of ['roof', 'stash', 'bug']) assert.ok(SECRET[k]); for (const k of ['yield', 'join', 'off', 'bye', 'betray']) assert.ok(QUIPS[k].length > 3); for (const s of SHOPS) assert.ok(KEEPER[s.who]); });
test('a lucky star finishes a task once, and everyone starts with one', () => { const { r, p } = room(1); assert.deepEqual(p.gear, { star: 1 }); r.life.star(p); assert.equal(p.gear.star, 1, 'nothing to finish'); r.life.begin('race'); r.life.star(p); assert.equal(r.life.task, null); assert.ok(has(p, m => m.t === 'task' && m.s === 'won')); assert.equal(p.gear.star, undefined); r.life.begin('hold'); r.life.star(p); assert.ok(r.life.task, 'no star left'); });
test('every job says how, and there are roofs high enough', () => { for (const j of Object.values(JOBS)) assert.equal(HINTS[j.k].length, 2, j.k); assert.ok(makeCity().buildings.some(b => b.h > 58)); });
test.after(() => setTimeout(() => process.exit(), 50));
