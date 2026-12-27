import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, connect } from '../public/src/rooms.js';
import { PVP, PAIR, even, toll, odds, pad, DUEL_HP, CLEAR } from '../public/src/duel.js';
import { KIT } from '../public/src/powers.js';
import { HEROES } from '../public/src/shared.js';
import { table } from '../tools/duels.mjs';

// Real connections to the real rules, with the clock in the test's hands.
const tick = Room.prototype.tick; let room = null; Room.prototype.tick = function (dt) { room = this; return tick.call(this, dt); };
const lines = []; test.after(() => lines.forEach(l => l.close()));
function join(m) { const log = [], ws = { readyState: 1, send: s => log.push(JSON.parse(s)) }, line = connect(ws); lines.push(line); const send = o => line.message(JSON.stringify(o)); send({ t: 'join', name: 'P', hero: 'vex', ...m }); const hi = log.find(o => o.t === 'welcome'); return { log, send, line, hi, id: hi?.id, last: t => log.findLast(o => o.t === t) }; }
function match(...crews) { // friends in Versus, found through the room their first message reaches
  const a = join({ mode: 'create', versus: true, crew: crews[0]?.crew ?? 0, ...crews[0] }), rest = crews.slice(1).map(c => join({ mode: 'join', code: a.hi.code, ...c })), all = [a, ...rest], seen = new Set(); const old = Room.prototype.roster; let r = null; Room.prototype.roster = function () { r = this; return old.call(this); }; a.send({ t: 'me', mic: false }); Room.prototype.roster = old; seen.add(r);
  return { r, all, a, b: rest[0], c: rest[1], p: q => r.players.get(q.id), go(s) { for (let i = 0; i < s * 15; i++) r.tick(1 / 15); } };
}

test('every hero is worth picking: equal players win about half the time', () => {
  const t = table(70); for (const h of t.H) assert.ok(t.all[h] > 0.41 && t.all[h] < 0.59, `${h} wins ${Math.round(t.all[h] * 100)}%`); for (const a of t.H) for (const b of t.H) if (a !== b) assert.ok(t.W[a][b] > 0.12 && t.W[a][b] < 0.88, `${a} against ${b}: ${Math.round(t.W[a][b] * 100)}%`);
  assert.ok(t.mid > 8 && t.mid < 16, 'a fight takes long enough to answer, and not forever: ' + t.mid); assert.ok(t.quick > 5, 'nobody is gone in a moment: ' + t.quick);
});
test('no single use of any power takes more than its share, and no ultimate takes half', () => {
  for (const h of Object.keys(HEROES)) for (const s of ['q', 'e', 'r']) { const r = PVP[KIT[h][s]]; if (s !== 'e') assert.ok(r, h + ' ' + s); if (r) assert.ok(r.cap < (s === 'r' ? 40 : 25), KIT[h][s]); }
  const took = new Map(); let sum = 0; for (let i = 0; i < 40; i++) sum += toll(took, 1, 'landfall', 58, i * 0.1); assert.ok(Math.abs(sum - PVP.landfall.cap) < 1e-6); assert.ok(toll(took, 1, 'landfall', 58, 30) > 0, 'the next one counts again'); assert.ok(toll(took, 2, 'landfall', 58, 1) > 0, 'another rival is counted apart');
  const odd = new Map(); let bad = 0; for (let i = 0; i < 50; i++) bad += toll(odd, 1, ['__proto__', 'nonsense' + i, 'constructor'][i % 3], 160, 0); assert.ok(bad <= PVP.other.cap + 1e-6, 'made-up attacks share one small limit');
});
test('two friends who both picked the same crew still get a fight, on even ground', () => {
  const { r, a, b, p, go } = match({ crew: 0, hero: 'basalt' }, { crew: 0, hero: 'lumoth' }); assert.notEqual(p(a).crew, p(b).crew); go(0.2); assert.ok(r.duel.on); assert.equal(p(a).max, DUEL_HP); assert.equal(p(b).max, DUEL_HP); assert.equal(a.hi.max, DUEL_HP); assert.equal(r.mobs.size, 0);
  assert.equal(Math.round(Math.hypot(p(a).x, p(a).z) / 3), Math.round(Math.hypot(p(b).x, p(b).z) / 3), 'the same way to the middle'); assert.ok(Math.hypot(p(a).x - p(b).x, p(a).z - p(b).z) > 70); go(80); assert.equal(r.mobs.size, 0, 'heroes only'); assert.equal(a.last('duel').goal, 7);
  b.send({ t: 'me', crew: p(a).crew }); assert.notEqual(p(a).crew, p(b).crew, 'nobody can hide in the other crew');
});
test('the same blow costs every hero the same share, and an attacker drops the shield of a fresh start', () => {
  const lost = h => { const { r, a, b, p, go } = match({ hero: 'vex' }, { hero: h }); go(0.2); const A = p(a), B = p(b); B.x = A.x; B.z = A.z + 5; a.send({ t: 'hit', w: 'p', id: b.id, d: 12, a: 'gun' }); assert.equal(B.hp, B.max, 'protected'); assert.ok(A.safeUntil <= r.time, 'no shooting from behind the shield'); r.time += 5; a.send({ t: 'hit', w: 'p', id: b.id, d: 12, a: 'gun' }); return (B.max - B.hp) / B.max / even('vex', h); }; // apart from the small correction for the pairing
  const [x, y] = [lost('basalt'), lost('lumoth')]; assert.ok(x > 0.01 && Math.abs(x - y) < 1e-9);
});
test('no pairing is corrected by more than a quarter, and both directions cancel out', () => { for (const k in PAIR) { const [a, b] = k.split(' '); assert.ok(PAIR[k] > 0.75 && PAIR[k] < 1.25, k); assert.ok(Math.abs(even(a, b) * even(b, a) - 1) < 1e-9); } assert.equal(Object.keys(PAIR).length, 21); assert.equal(even('vex', 'vex'), 1); });
test('you come back away from your rivals, and a takedown counts', () => {
  const { r, a, b, p, go } = match({}, {}); go(5); const A = p(a), B = p(b); for (let k = 0; k < 6; k++) { B.x = A.x; B.z = A.z; B.safeUntil = 0; r.hurt(B, 999, Object.assign(A, { duel: 1 })); assert.equal(B.hp, 0); r.time += 3; b.send({ t: 'respawn' }); assert.equal(B.hp, B.max); assert.ok(Math.hypot(A.x - B.x, A.z - B.z) > CLEAR, 'too close'); assert.ok(Number.isFinite(b.last('spawn').y)); }
  assert.equal(r.scores[A.crew], 6); B.safeUntil = 0; r.hurt(B, 999, A); assert.ok(a.last('win')); assert.equal(a.last('win').crew, A.crew); go(5.5); assert.deepEqual(r.scores, [0, 0, 0, 0]); assert.equal(B.hp, B.max, 'and off we go again'); assert.equal(A.kills, 0);
});
test('a smaller crew gets help, exactly as much as the bigger one gives', () => {
  assert.equal(odds(1, 1), 1); assert.ok(odds(1, 2) > 1.3 && odds(2, 1) < 0.75); assert.ok(Math.abs(odds(1, 2) * odds(2, 1) - 1) < 1e-9); const { r, a, b, c, p } = match({ crew: 0 }, { crew: 1 }, { crew: 1 }); const s = r.duel.sides(); assert.deepEqual([...s].sort(), [0, 0, 1, 2]); assert.ok(p(c)); void a; void b;
  for (let i = 0; i < 4; i++) { const q = pad(i, 0); assert.ok(Math.abs(Math.hypot(q.x, q.z) - 58) < 1); }
});
test('when the last rival leaves, the rifts keep you company again', () => { const { r, a, b, go } = match({}, {}); go(1); b.line.close(); go(0.2); assert.equal(r.duel.on, false); assert.equal(a.last('duel').s, 'wait'); go(14); assert.ok(a.last('wave')); });
test('the cup is best of three between equals', () => {
  const a = join({ mode: 'solo', hero: 'lumoth', lock: 1, rival: 'basalt', rung: 5 }); let r = null; const old = Room.prototype.roster; Room.prototype.roster = function () { r = this; return old.call(this); }; a.send({ t: 'me', mic: false }); Room.prototype.roster = old; const p = r.players.get(a.id), go = s => { for (let i = 0; i < s * 15; i++) r.tick(1 / 15); }, rival = () => [...r.mobs.values()][0];
  go(4.5); assert.equal(rival().max, p.max, 'the same health in the last round too'); const blow = () => { rival().x = p.x; rival().z = p.z + 3; r.time += 9; rival().hp = 1; a.send({ t: 'hit', w: 'm', id: rival().id, d: 46, a: 'sword' }); };
  p.safeUntil = 0; r.hurt(p, 9999, { name: 'x' }); assert.deepEqual(r.bout, [0, 1]); rival().hp = 5; r.time += 3; a.send({ t: 'respawn' }); assert.equal(rival().hp, rival().max, 'both start fresh'); go(0.1); blow(); go(0.2); assert.deepEqual(r.bout, [1, 1]); assert.ok(!a.last('cupwin')); assert.equal(p.hp, p.max); go(4.5); blow(); go(0.2); assert.ok(a.last('cupwin'));
});
