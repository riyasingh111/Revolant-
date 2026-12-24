// Star Battle, City War and Universe Jump, over real connections and in fast forward.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { rocks, SECTORS, POSTS, UNIVERSES, REALMS } from '../public/src/shared.js';
import { blocked, road } from '../public/src/games.js';
import { Room } from '../public/src/rooms.js';
const PORT = 4993, sleep = ms => new Promise(r => setTimeout(r, ms)); let srv;
test.before(async () => { srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, HOST: '127.0.0.1' } }); await new Promise((ok, no) => { srv.stdout.on('data', ok); srv.on('exit', no); }); });
test.after(() => srv.kill());
function bot(j) { const b = { log: [], ws: new WebSocket('ws://127.0.0.1:' + PORT + '/play') }; b.send = m => b.ws.send(JSON.stringify(m)); b.ws.on('open', () => b.send({ t: 'join', mode: 'solo', hero: 'vex', ...j })); b.ws.on('message', d => { const m = JSON.parse(d); b.log.push(m); if (m.t === 'snap') b.snap = m; if (m.t === 'welcome') b.hi = m; }); b.wait = async (f, ms = 8000) => { const e = Date.now() + ms; while (Date.now() < e) { const m = b.log.find(f); if (m) return m; await sleep(15); } throw new Error('timed out ' + f); }; return b; }
// A match without a network, run as fast as the computer can.
function match(game, players = 1, hp = 200) { const r = new Room('TESTS', 'solo', false, game), log = []; for (let i = 1; i <= players; i++) { const s = r.rules.spawn(r); r.players.set(i, { id: i, name: 'P' + i, hero: 'vex', ws: { readyState: 1, send: i === 1 ? m => { const o = JSON.parse(m); if (o.t !== 'snap') log.push({ ...o, at_: r.time }); } : () => { } }, x: s.x, y: s.y || 0, z: s.z, yaw: 0, pitch: 0, a: 0, arms: 0, car: -1, hp, max: hp, kills: 0, deaths: 0, score: 0, crew: 0, shieldUntil: 0, safeUntil: 5, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000 }); } return { r, log, me: r.players.get(1), run: (sec, f) => { for (let i = 0; i < sec * 15; i++) { r.tick(1 / 15); if (f?.()) return true; } return false; } }; }

test('rocks are the same for everyone, never on the way in, and stop shots', () => {
  for (let s = 0; s < SECTORS.length; s++) { assert.deepEqual(rocks(s), rocks(s)); for (const o of rocks(s)) assert.ok(Math.hypot(o.x, o.y, o.z - 150) > o.r + 40); }
  const o = { x: 0, y: 0, z: 0, r: 10 }; assert.ok(Math.abs(blocked([o], { x: 50, y: 0, z: 0 }, { x: -50, y: 0, z: 0 }) - 0.4) < 0.01); assert.equal(blocked([o], { x: 50, y: 20, z: 0 }, { x: -50, y: 20, z: 0 }), 1);
});
test('every universe has a name, a line and a realm that exists', () => { for (const u of UNIVERSES) assert.ok(u.name && u.line && REALMS[u.realm]); });
test('soldiers find every post along the streets', () => { for (const g of POSTS) for (const start of [[0, 120], [0, -120], [60, 60], [-60, -60]]) { const m = { x: start[0] + 3, z: start[1] - 3, lane: 4 }; let n = 0; while (Math.hypot(m.x - g.x, m.z - g.z) > 9 && n++ < 4000) { const p = road(m, g), d = Math.hypot(p.x - m.x, p.z - m.z) || 1; m.x += (p.x - m.x) / d * 0.4; m.z += (p.z - m.z) / d * 0.4; } assert.ok(n < 4000, 'stuck on the way to ' + g.n); } });
test('Star Battle: three waves, a mothership, and a gate to the next sector', () => {
  const g = match('stars'), r = g.r; for (let w = 1; w <= 3; w++) {
    assert.ok(g.run(80, () => r.phase === 'fight'), 'wave ' + w + ' starts'); g.run(12); assert.ok(r.mobs.size > 0); if (w === 3) assert.ok([...r.mobs.values()].some(m => m.kind === 'mother'));
    assert.ok(g.run(90, () => { g.me.hp = 200; const m = [...r.mobs.values()].sort((a, b) => (b.kind === 'mother') - (a.kind === 'mother'))[0]; if (m) r.hitMob(g.me, m, 160, 0, 0, 0); return r.phase === 'calm'; }), 'wave ' + w + ' can be cleared');
    assert.ok(r.gate); const from = r.sector; r.rules.go(r, g.me); assert.equal(r.sector, from, 'too far away to use the gate'); Object.assign(g.me, r.gate); r.rules.go(r, g.me); assert.equal(r.sector, (from + 1) % 4); assert.ok(!r.gate);
  } assert.equal(g.log.filter(m => m.t === 'warp').length, 3);
});
test('Star Battle: hanging still under fire leaves time to react', () => { const g = match('stars'); assert.ok(g.run(80, () => g.r.phase === 'fight')); const t0 = g.r.time; g.run(120, () => g.me.hp <= 0); assert.ok(g.r.time - t0 > 14, 'down after ' + (g.r.time - t0).toFixed(1) + ' s'); });
test('City War: armies meet, posts change hands, and a war ends', () => {
  const g = match('war'), r = g.r; Object.assign(g.me, { x: 200, z: 200 }); assert.ok(g.run(20, () => r.phase === 'fight')); g.run(70); assert.ok([...r.mobs.values()].some(m => m.kind === 'ally') && [...r.mobs.values()].some(m => m.kind !== 'ally')); assert.ok(g.log.some(m => m.t === 'post'), 'nobody took a post'); assert.ok(g.log.some(m => m.t === 'mdie'), 'nobody fought');
  assert.ok(g.run(900, () => r.phase === 'over'), 'the war never ends ' + r.left); assert.ok(g.log.some(m => m.t === 'warend')); assert.ok(g.run(40, () => r.phase === 'fight'), 'the next war starts');
});
test('City War: a hero tips the balance', () => { const g = match('war', 1, 1e6), r = g.r; g.run(20, () => r.phase === 'fight'); g.run(600, () => { g.me.hp = 1e6; const i = r.posts.findIndex(p => p.own <= 0), p = POSTS[i < 0 ? 1 : i]; g.me.x += Math.sign(p.x - g.me.x) * Math.min(0.9, Math.abs(p.x - g.me.x)); g.me.z += Math.sign(p.z - g.me.z) * Math.min(0.9, Math.abs(p.z - g.me.z)); if (Math.random() < 0.2) { const m = [...r.mobs.values()].find(o => o.kind !== 'ally' && Math.hypot(o.x - g.me.x, o.z - g.me.z) < 40); if (m) r.hitMob(g.me, m, 25, 0, 0, 0); } return r.phase === 'over'; }); assert.ok(g.log.find(m => m.t === 'warend')?.win, 'lost ' + r.left); });
test('Universe Jump: three shards open a gate, and time running out costs a life', () => {
  const g = match('jump'), r = g.r; for (let k = 0; k < 7; k++) { const was = r.u; assert.equal(r.shards.length, 3); r.rules.go(r, g.me); assert.equal(r.u, was); r.shards.forEach((s, i) => { Object.assign(g.me, { x: s.x, y: 0, z: s.z }); r.rules.take(r, g.me, i); }); assert.ok(r.gate); Object.assign(g.me, { x: r.gate.x, z: r.gate.z }); r.rules.go(r, g.me); assert.equal(r.u, (was + 1) % UNIVERSES.length); assert.equal(r.realm, UNIVERSES[r.u].realm); }
  assert.equal(r.crossed, 7); assert.ok(g.run(400, () => { g.me.hp = 200; return r.phase === 'over'; })); assert.equal(r.lives, 0); assert.ok(g.run(20, () => r.phase === 'play')); assert.equal(r.crossed, 0);
});
describe('online', { concurrency: true }, () => {
  for (const game of ['stars', 'war', 'jump']) test(game + ': a friend joins by code and lands in the same game', async () => { const a = bot({ mode: 'create', game, versus: true }); await a.wait(m => m.t === 'snap'); assert.equal(a.hi.game, game); assert.equal(a.hi.versus, false); assert.ok(a.snap.g); const b = bot({ mode: 'join', code: a.hi.code }); await b.wait(m => m.t === 'snap' && m.p.length === 2); assert.equal(b.hi.game, game); a.ws.close(); b.ws.close(); });
  test('strangers meet in the game they chose', async () => { const a = bot({ mode: 'world', game: 'war' }), c = bot({ mode: 'world' }); await a.wait(m => m.t === 'welcome'); await c.wait(m => m.t === 'welcome'); const b = bot({ mode: 'world', game: 'war' }); await b.wait(m => m.t === 'welcome'); assert.equal(a.hi.code, b.hi.code); assert.notEqual(a.hi.code, c.hi.code); assert.equal(c.hi.game, ''); for (const o of [a, b, c]) o.ws.close(); });
  test('nobody can hurt their own soldiers or invent a game', async () => { const a = bot({ game: 'war' }); await a.wait(m => m.t === 'snap' && m.m.some(q => q[1] === 'a')); const m = a.snap.m.find(q => q[1] === 'a'); a.send({ t: 'st', p: [m[2], 0, m[4]], y: 0, h: 0, a: 0 }); a.send({ t: 'hit', w: 'm', id: m[0], d: 160 }); await sleep(300); assert.ok(!a.log.some(q => q.t === 'mhit' && q.id === m[0])); a.ws.close(); const b = bot({ game: 'constructor' }); await b.wait(q => q.t === 'snap'); assert.equal(b.hi.game, ''); b.ws.close(); });
});
