import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import WebSocket from 'ws';
import { makeCity, indexCity, collide, groundAt, rayCity, HALF } from '../public/src/shared.js';
import { Gestures } from '../public/src/gestures.js';

// ---- City ----
test('city is identical every time and roads stay clear', () => {
  const a = makeCity(), b = makeCity();
  assert.deepEqual(a, b);
  for (const q of a.buildings) for (let l = -HALF; l <= HALF; l += 60) {
    assert.ok(Math.abs(q.x - l) - q.hx >= 8, 'building on a road');
    assert.ok(Math.abs(q.z - l) - q.hz >= 8, 'building on a road');
  }
});
test('walls push out, roofs hold, rays stop', () => {
  const c = indexCity(makeCity()), b = c.buildings.find(q => !q.crown);
  const p = { x: b.x + b.hx - 0.1, y: 0, z: b.z };
  assert.ok(collide(c, p, 0.45)); assert.ok(p.x >= b.x + b.hx + 0.44);
  assert.ok(groundAt(c, b.x + b.hx - 0.2, b.z, b.h) >= b.h);
  const d = rayCity(c, { x: b.x + b.hx + 5, y: 2, z: b.z }, { x: -1, y: 0, z: 0 }, 50);
  assert.ok(Math.abs(d - 5) < 0.01);
});

// ---- Body camera ----
const pt = (x, y, z = 0) => ({ x, y, z, visibility: 1 });
function pose({ rw = [-0.2, 0.05, 0], lw = [0.2, 0.05, 0], re = [-0.2, -0.22, 0], le = [0.2, -0.22, 0], dx = 0, dy = 0 } = {}) {
  const w = Array.from({ length: 33 }, () => pt(0, 0)); // y is down, z negative is towards the camera
  w[0] = pt(0, -0.7); w[11] = pt(0.175, -0.5); w[12] = pt(-0.175, -0.5); w[13] = pt(...le); w[14] = pt(...re); w[15] = pt(...lw); w[16] = pt(...rw); w[23] = pt(0.1, 0); w[24] = pt(-0.1, 0); w[25] = pt(0.1, 0.4); w[26] = pt(-0.1, 0.4);
  return [w, w.map(p => ({ x: 0.5 + p.x * 0.6 + dx, y: 0.6 + p.y * 0.6 + dy, z: 0, visibility: 1 }))];
}
function ready() { const g = new Gestures(); let t = 0; const go = (p, n = 1) => { const all = []; for (let i = 0; i < n; i++) all.push(g.update(...pose(p), t += 1 / 30)); return all; }; go({}, 26); assert.ok(g.fit); return { g, go }; }
const RF = { rw: [-0.17, -0.5, -0.5], re: [-0.17, -0.5, -0.25] }, LF = { lw: [0.17, -0.5, -0.5], le: [0.17, -0.5, -0.25] };
const RU = { rw: [-0.2, -1.0, 0], re: [-0.2, -0.75, 0] }, LU = { lw: [0.2, -1.0, 0], le: [0.2, -0.75, 0] };
test('standing still triggers nothing', () => { const { go } = ready(); for (const o of go({}, 60)) assert.ok(!o.fire && !o.q && !o.e && !o.r && !o.sword && !o.jump && !o.run && !o.turn); });
test('right fist shoots and the avatar arm points forward', () => { const { go } = ready(); const o = go(RF, 12).at(-1); assert.ok(o.fire && !o.run); assert.ok(o.arms[2] < -0.95); });
test('left fist runs', () => { const { go } = ready(); const o = go(LF, 5).at(-1); assert.ok(o.run && !o.fire); });
test('both hands forward casts once', () => { const { go } = ready(); const a = go({ ...RF, ...LF }, 30); assert.equal(a.filter(o => o.q).length, 1); assert.ok(!a.some(o => o.fire)); });
test('both hands up is the ultimate, left alone is E', () => { let k = ready(); assert.equal(k.go({ ...RU, ...LU }, 40).filter(o => o.r).length, 1); k = ready(); const a = k.go(LU, 20); assert.equal(a.filter(o => o.e).length, 1); assert.ok(!a.some(o => o.r)); });
test('chop swings the sword, slow lowering does not', () => { let k = ready(); k.go(RU, 5); assert.ok(k.go({}, 4).some(o => o.sword)); k = ready(); k.go(RU, 5); const mid = { rw: [-0.3, -0.6, 0], re: [-0.3, -0.5, 0] }; k.go(mid, 30); assert.ok(!k.go({}, 5).some(o => o.sword)); });
test('lean turns the right way, hop jumps', () => { let k = ready(); assert.ok(k.go({ dx: -0.12 }, 3).at(-1).turn > 0, 'leaning to your right'); assert.ok(k.go({ dx: 0.12 }, 3).at(-1).turn < 0); k = ready(); assert.ok(k.go({ dy: -0.12 }, 2).some(o => o.jump)); });

// ---- Server, with real connections ----
const PORT = 4991; let srv;
test.before(async () => { srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, HOST: '127.0.0.1' } }); await new Promise((ok, no) => { srv.stdout.on('data', ok); srv.on('exit', no); }); });
test.after(() => srv.kill());
class Bot {
  constructor(j) { this.log = []; this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/play`); this.ws.on('open', () => this.send({ t: 'join', ...j })); this.ws.on('message', d => { const m = JSON.parse(d); this.log.push(m); if (m.t === 'snap') this.snap = m; if (m.t === 'welcome') this.id = m.id; }); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  async wait(f, ms = 5000, what = f) { const end = Date.now() + ms; while (Date.now() < end) { const m = this.log.find(f); if (m) return m; await new Promise(r => setTimeout(r, 15)); } throw new Error('timed out: ' + what); }
}
const status = path => new Promise(r => http.get({ port: PORT, path }, q => { q.resume(); r(q.statusCode); }));
describe('online', { concurrency: true }, () => {
test('serves the game and hides server files', async () => { assert.equal(await status('/'), 200); assert.equal(await status('/lib/three/three.module.js'), 200); assert.equal(await status('/lib/pose/pose.js'), 200); assert.notEqual(await status('/..%2fserver.js'), 200); assert.notEqual(await status('/lib/three/..%2f..%2f..%2fserver.js'), 200); });
test('the game on CrazyGames can connect, and sites that only look like it cannot', async () => { const go = origin => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/play`, { origin }); return new Promise(r => { w.on('open', () => { w.close(); r('open'); }); w.on('error', () => r('refused')); }); }; assert.equal(await go('https://volthaven.game-files.crazygames.com'), 'open'); for (const o of ['https://crazygames.com.evil.example', 'https://evilcrazygames.com', 'http://x.crazygames.com']) assert.equal(await go(o), 'refused', o); });
test('another website cannot connect', async () => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/play`, { origin: 'https://evil.example' }); assert.equal(await new Promise(r => { w.on('open', () => r('open')); w.on('error', () => r('refused')); }), 'refused'); });
test('friends: join by code, chat, crew chat, voice handshake, cars, leaving', async () => {
  const a = new Bot({ mode: 'create', name: 'Ana', hero: 'vex', crew: 0 }), w = await a.wait(m => m.t === 'welcome'), b = new Bot({ mode: 'join', code: w.code.toLowerCase(), name: 'Bo', hero: 'basalt', crew: 1 }), bw = await b.wait(m => m.t === 'welcome');
  assert.equal(bw.code, w.code); await a.wait(m => m.t === 'roster' && m.list.length === 2);
  a.send({ t: 'chat', s: 'hi' }); await b.wait(m => m.t === 'chat' && m.s === 'hi');
  await new Promise(r => setTimeout(r, 500)); a.send({ t: 'chat', s: 'secret', crew: true }); await a.wait(m => m.s === 'secret'); await new Promise(r => setTimeout(r, 100)); assert.ok(!b.log.some(m => m.s === 'secret'));
  a.send({ t: 'sig', to: b.id, d: { s: 1 } }); assert.equal((await b.wait(m => m.t === 'sig')).from, a.id);
  const c = w.cars[3]; a.send({ t: 'st', p: [c.x, 0, c.z], y: 0, h: 0, a: 0 }); a.send({ t: 'car', id: 3 }); await b.wait(m => m.t === 'cars' && m.cars[3].driver === a.id);
  b.send({ t: 'st', p: [c.x, 0, c.z], y: 0, h: 0, a: 0 }); b.send({ t: 'hit', w: 'p', id: a.id, d: 50 }); await new Promise(r => setTimeout(r, 250)); assert.ok(!a.log.some(m => m.t === 'hurt' && m.by === b.id), 'no friendly fire in co-op');
  a.ws.close(); await b.wait(m => m.t === 'bye' && m.id === a.id); b.ws.close();
});
test('friends can come back to a city that emptied for a moment', async () => { const a = new Bot({ mode: 'create', name: 'A', hero: 'vex' }), w = await a.wait(m => m.t === 'welcome'); a.ws.close(); await new Promise(r => setTimeout(r, 400)); const b = new Bot({ mode: 'join', code: w.code, name: 'B', hero: 'vex' }); assert.equal((await b.wait(m => m.t === 'welcome')).code, w.code); await b.wait(m => m.t === 'snap'); b.ws.close(); const c = new Bot({ mode: 'join', code: 'QQQQQ', back: true, versus: true, hero: 'vex' }), cw = await c.wait(m => m.t === 'welcome'); assert.ok(cw.code === 'QQQQQ' && cw.versus, 'a restarted server takes the match back'); c.ws.close(); });
test('wrong code is refused politely', async () => { const a = new Bot({ mode: 'join', code: 'ZZZZZ' }); assert.match((await a.wait(m => m.t === 'nojoin')).why, /code/); a.ws.close(); });
test('versus: world matchmaking, damage, takedown, respawn; bad input ignored', async () => {
  const a = new Bot({ mode: 'world', versus: true, name: 'A', hero: 'vex' }), aw = await a.wait(m => m.t === 'welcome'), b = new Bot({ mode: 'world', versus: true, name: 'B', hero: 'lumoth' }), bw = await b.wait(m => m.t === 'welcome'); assert.equal(aw.code, bw.code);
  a.ws.send('not json'); a.send(null); a.send({ t: 'st', p: ['x', NaN, {}] }); a.send({ t: 'hit', w: 'm', id: '__proto__', d: 1e9 });
  await new Promise(r => setTimeout(r, 4300)); // arrival protection
  a.send({ t: 'hit', w: 'p', id: b.id, d: 100, k: [1, 2, 3] }); await b.wait(m => m.t === 'push'); { const more = setInterval(() => a.send({ t: 'hit', w: 'p', id: b.id, d: 46, a: 'sword' }), 120); await a.wait(m => m.t === 'down' && m.id === b.id, 9000); clearInterval(more); }
  b.send({ t: 'respawn' }); await b.wait(m => m.t === 'spawn'); a.ws.close(); b.ws.close();
});
test('solo: a rift opens, enemies come, fight back and can be cleared', async () => {
  const a = new Bot({ mode: 'solo', name: 'S', hero: 'basalt' }); const w = await a.wait(m => m.t === 'wave', 12000); await a.wait(m => m.t === 'snap' && m.m.length >= 5, 7000);
  const timer = setInterval(() => { a.send({ t: 'st', p: [w.rift.x, 0, w.rift.z + 4], y: 0, h: 0, a: 0 }); }, 60);
  await a.wait(m => m.t === 'hurt' && m.id === a.id, 7000);
  const killer = setInterval(() => { for (const m of a.snap.m) a.send({ t: 'hit', w: 'm', id: m[0], d: 90, k: [0, 0, 0] }); if (a.snap.p[0][7] <= 0) a.send({ t: 'respawn' }); }, 120);
  await a.wait(m => m.t === 'clear', 24000); clearInterval(timer); /* one of them may give up, and kneels for 13 seconds before leaving */ clearInterval(killer); a.ws.close();
});
test('a friend can bring you back, realms start where chosen, story pauses only solo', async () => {
  const a = new Bot({ mode: 'create', name: 'A', hero: 'manyfold', crew: 0, versus: true, realm: 2 }), w = await a.wait(m => m.t === 'welcome'); assert.equal(w.realm, 2);
  const b = new Bot({ mode: 'join', code: w.code, name: 'B', hero: 'galewright', crew: 1 }), c = new Bot({ mode: 'join', code: w.code, name: 'C', hero: 'vex', crew: 0 }); await b.wait(m => m.t === 'welcome'); await c.wait(m => m.t === 'welcome');
  await a.wait(m => m.t === 'duel'); a.send({ t: 'hold', s: 100 }); await new Promise(r => setTimeout(r, 4000)); for (const q of [a, b, c]) q.send({ t: 'st', p: [0, 0, 30], y: 0, h: 0, a: 0 }); assert.ok(a.snap.next <= 60, 'hold is ignored with friends');
  { const more = setInterval(() => b.send({ t: 'hit', w: 'p', id: c.id, d: 46, a: 'sword' }), 120); await c.wait(m => m.t === 'down' && m.id === c.id, 12000); clearInterval(more); }
  b.send({ t: 'revive', id: c.id }); await new Promise(r => setTimeout(r, 200)); assert.ok(!c.log.some(m => m.t === 'revive'), 'rivals cannot revive');
  a.send({ t: 'revive', id: c.id }); await c.wait(m => m.t === 'revive' && m.id === c.id); for (const q of [a, b, c]) q.ws.close();
});
test('a crowd in the first wave gives you time to react', async () => {
  const a = new Bot({ mode: 'solo', name: 'S', hero: 'vex' }), w = await a.wait(m => m.t === 'wave', 12000); let until = 0;
  const timer = setInterval(() => a.send({ t: 'st', p: [w.rift.x, 0, w.rift.z + 4], y: 0, h: 0, a: 0 }), 60);
  await a.wait(m => m.t === 'hurt' && m.id === a.id, 9000); const t0 = Date.now(); await a.wait(m => m.t === 'down' && m.id === a.id, 75000); clearInterval(timer); until = (Date.now() - t0) / 1000; a.ws.close();
  console.log('standing still survives ' + until.toFixed(1) + ' s'); assert.ok(until > 9, 'standing still in the crowd lasts ' + until);
});
test('solo story can hold the next rift', async () => { const a = new Bot({ mode: 'solo', hero: 'vex' }); await a.wait(m => m.t === 'welcome'); a.send({ t: 'hold', s: 60 }); await a.wait(m => m.t === 'snap' && m.next > 50); a.ws.close(); });
});
