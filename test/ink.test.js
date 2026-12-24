// Living Ink: reading drawings, and the rules in fast forward and over a real connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { read, even, KINDS, BOOK } from '../public/src/ink.js';
import { Gestures } from '../public/src/gestures.js';
import { Room } from '../public/src/rooms.js';

const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), T = Math.PI * 2, corner = (...c) => c;
export const DRAW = {
  spear: [corner([-0.3, -0.1], [0.3, 0.15])], bolt: [corner([-0.3, 0.1], [-0.1, -0.12], [0.02, 0.14], [0.2, -0.1], [0.34, 0.12]), corner([0.05, 0.3], [-0.1, 0], [0.08, 0.02], [-0.06, -0.3])],
  ring: [arc(60, k => [Math.cos(k * T) * 0.2, Math.sin(k * T) * 0.2]), arc(60, k => [Math.cos(k * T * 1.06) * 0.28, Math.sin(k * T * 1.06) * 0.17])],
  heart: [arc(90, k => { const a = k * T; return [0.016 * Math.sin(a) ** 3 * 16, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }), arc(90, k => { const a = k * T + Math.PI; return [0.016 * Math.sin(a) ** 3 * 16, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; })],
  star: [arc(5, k => [Math.cos(k * T * 2 + 1.57) * 0.25, Math.sin(k * T * 2 + 1.57) * 0.25]), corner([-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2], [-0.2, -0.19]), corner([-0.2, -0.2], [0.22, -0.2], [0, 0.2], [-0.2, -0.18])],
  spiral: [arc(90, k => [Math.cos(k * T * 2.6) * 0.28 * k, Math.sin(k * T * 2.6) * 0.28 * k]), arc(90, k => [Math.cos(-k * T * 2) * 0.28 * (1.1 - k), Math.sin(-k * T * 2) * 0.28 * (1.1 - k)])],
  snake: [arc(60, k => [k * 0.7 - 0.35, Math.sin(k * T * 1.6) * 0.09]), arc(60, k => [k * 0.7 - 0.35, Math.sin(k * T) * 0.12])],
};
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
const shaky = (P, by) => even(P, 70).map(([x, y]) => [x + rnd() * by, y + rnd() * by]), wire = P => even(P, 56).flatMap(p => p.map(v => Math.round(v * 1000)));

test('drawings are read for what they are, at any size, tilt and with a shaky hand', () => {
  let n = 0, bad = []; for (const kind of KINDS) DRAW[kind].forEach((P, i) => { for (const s of [0.6, 1, 1.6]) for (const a of [0, 0.4, -0.5]) for (const back of [0, 1]) for (const by of [0, 0.006]) { let q = P.map(([x, y]) => [(x * Math.cos(a) - y * Math.sin(a)) * s, (x * Math.sin(a) + y * Math.cos(a)) * s]); if (back) q.reverse(); n++; const got = read(shaky(q, by))?.kind; if (got !== kind) bad.push(`${kind}${i} s${s} a${a} b${back} ~${by}: ${got}`); } });
  assert.ok(bad.length <= n * 0.04, bad.length + ' of ' + n + ' wrong\n' + bad.join('\n')); assert.equal(BOOK, 35);
});
test('nonsense is not a drawing', () => { for (const P of [null, [], [[0, 0]], [[0, 0], [0, 0]], [[0, 0], [0.01, 0]]]) assert.equal(read(P), null); });

function match(players = 1, hp = 220) { const r = new Room('TESTS', 'solo', false, 'ink'), log = []; for (let i = 1; i <= players; i++) r.players.set(i, { id: i, name: 'P' + i, hero: 'vex', ws: { readyState: 1, send: i === 1 ? m => { const o = JSON.parse(m); if (o.t !== 'snap') log.push(o); } : () => { } }, x: i * 2, y: 0, z: 30, yaw: 0, pitch: 0, a: 0, arms: 0, car: -1, hp, max: hp, kills: 0, deaths: 0, score: 0, crew: 0, shieldUntil: 0, safeUntil: 5, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000 }); const run = (sec, f) => { for (let i = 0; i < sec * 15; i++) { r.tick(1 / 15); if (f?.()) return true; } return false; }; return { r, log, me: r.players.get(1), run, draw: (kind, p = r.players.get(1), a = [0, 1, 5]) => r.rules.ink(r, p, { p: wire(DRAW[kind][0]), a }) }; }
const foe = (r, x, z, hp = 5000) => { r.spawn('husk', x, z); const m = [...r.mobs.values()].at(-1); m.hp = m.max = hp; return m; };

test('every shape does its own thing to an enemy', () => {
  for (const kind of KINDS) { const g = match(), r = g.r; r.timer = 99; const m = foe(r, 0, 12); g.me.hp = 100; const was = m.hp; g.draw(kind, g.me, [0, 1, 12]); assert.equal(g.log.find(q => q.t === 'mark')?.n[0], kind); g.run(2); if (kind !== 'heart') assert.ok(m.hp < was, kind + ' did nothing'); }
  const g = match(); g.r.timer = 99; g.me.hp = 100; g.me.lastHurt = 1e9; g.draw('heart', g.me, [0, 1, 26]); g.run(3); assert.ok(g.me.hp > 115, 'healed only to ' + g.me.hp);
});
test('a heart brings a fallen friend back', () => { const g = match(2), r = g.r, b = r.players.get(2); r.timer = 99; b.hp = 0; g.draw('heart', g.me, [4, 1, 28]); g.run(2); assert.ok(b.hp > 0); assert.ok(g.log.some(m => m.t === 'revive' && m.id === 2)); });
test('two drawings that meet fuse, and two artists make a stronger one', () => {
  const made = two => { const g = match(2), r = g.r; r.timer = 99; g.draw('ring', g.me, [0, 1, 12]); g.run(1.5); g.draw('bolt', two ? r.players.get(2) : g.me, [0, 1, 12]); assert.ok(g.run(3, () => g.log.some(m => m.t === 'fuse')), 'they never met'); const f = g.log.find(m => m.t === 'fuse'); assert.deepEqual(f.n, ['ring', 'bolt']); assert.equal(f.by.length, two ? 2 : 1); assert.equal([...r.marks.values()].length, 1); return [...r.marks.values()][0].pow; };
  assert.ok(made(true) > made(false));
});
test('ink runs out and comes back', () => { const g = match(), r = g.r; r.timer = 99; for (let i = 0; i < 9; i++) g.draw('star'); const n = g.log.filter(m => m.t === 'mark').length; assert.ok(n >= 2 && n < 6, n + ' drawings at once'); g.run(6); g.draw('star'); assert.equal(g.log.filter(m => m.t === 'mark').length, n + 1); });
test('three pages, and the Copycat throws your own drawing at you', () => {
  const g = match(), r = g.r; const kinds = ['star', 'bolt', 'snake', 'ring', 'spiral', 'spear']; let k = 0, cat = false;
  for (let page = 1; page <= 3; page++) { assert.ok(g.run(40, () => r.phase === 'fight')); assert.ok(g.run(240, () => { g.me.hp = Math.max(g.me.hp, 60); const c = [...r.mobs.values()].find(m => m.kind === 'copycat'); if (c) cat = true; const m = c && g.log.some(q => q.t === 'mark' && q.foe) ? c : [...r.mobs.values()].find(o => o.kind !== 'copycat') || c; if (m && g.me.ink > 0.5) g.draw(kinds[k++ % 6], g.me, [m.x, m.y + 1, m.z]); return r.phase === 'calm'; }), 'page ' + page + ' never ends, ' + r.mobs.size + ' left'); }
  assert.ok(cat); const stolen = g.log.find(m => m.t === 'mark' && m.foe); assert.ok(stolen, 'nothing was stolen'); assert.ok(g.log.some(m => m.t === 'mark' && !m.foe && String(m.pts) === String(stolen.pts)), 'it was not yours'); assert.equal(r.done, 3);
});
test('the Copycat has seen it before, but cannot copy a fusion', () => {
  const g = match(), r = g.r; r.timer = 99; r.spawn('copycat', 0, 10); const m = [...r.mobs.values()][0]; Object.assign(m, { hero: 'vex', hp: 1e5, max: 1e5, ult: 1e9, rush: 1e9, turn: 1, steal: 1e9 }); r.memo = []; const dent = () => { const was = m.hp; Object.assign(m, { x: 0, y: 0, z: 10, cd: 99 }); g.me.ink = 1; g.draw('star', g.me, [0, 1, 10]); g.run(1.2, () => { m.x = 0; m.y = 0; m.z = 10; return m.hp < was; }); const d = was - m.hp; r.marks.clear(); return d; };
  const first = dent(), again = dent(); assert.ok(first > 40, 'first ' + first); assert.ok(again < first * 0.4, again + ' after ' + first); assert.ok(g.log.some(q => q.t === 'cat' && q.k === 'seen'));
});
test('standing still leaves time to react, even to your own drawing', () => { const g = match(); g.run(40, () => g.r.phase === 'fight'); const t0 = g.r.time; g.run(90, () => g.me.hp <= 0); assert.ok(g.r.time - t0 > 12, 'down after ' + (g.r.time - t0)); });
test('body camera: left hand up is a brush for the right hand', () => {
  const g = new Gestures(), pose = (lw, rw) => { const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 })), set = (i, x, y) => { p[i] = { x, y, z: 0, visibility: 1 }; }; set(0, 0, -0.65); set(11, 0.18, -0.5); set(12, -0.18, -0.5); set(13, 0.25, -0.3); set(14, -0.25, -0.3); set(23, 0.1, 0); set(24, -0.1, 0); set(25, 0.1, 0.4); set(26, -0.1, 0.4); set(15, ...lw); set(16, ...rw); return [p, p.map(q => ({ x: 0.5 + q.x * 0.5, y: 0.5 + q.y * 0.6, visibility: 1 }))]; };
  let t = 0; const go = (...a) => g.update(...pose(...a), t += 1 / 30); for (let i = 0; i < 30; i++) go([0.25, -0.05], [-0.25, -0.05]); assert.equal(go([0.25, -0.05], [-0.25, -0.05]).pen, null); let a, b; for (let i = 0; i < 10; i++) a = go([0.25, -0.95], [-0.4, -0.4]); for (let i = 0; i < 3; i++) b = go([0.25, -0.95], [-0.6, -0.6]); assert.ok(a.pen && b.pen); assert.ok(b.pen[0] > a.pen[0] && b.pen[1] > a.pen[1], 'right and up'); assert.equal(go([0.25, -0.05], [-0.4, -0.4]).pen, null);
});
test('online: a friend sees your drawing, and bad ones are ignored', async () => {
  const PORT = 4994, srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, HOST: '127.0.0.1' } }); try {
    await new Promise((ok, no) => { srv.stdout.on('data', ok); srv.on('exit', no); }); const bot = j => { const b = { log: [], ws: new WebSocket('ws://127.0.0.1:' + PORT + '/play') }; b.send = m => b.ws.send(JSON.stringify(m)); b.ws.on('open', () => b.send({ t: 'join', hero: 'vex', ...j })); b.ws.on('message', d => b.log.push(JSON.parse(d))); b.wait = async f => { for (let i = 0; i < 400; i++) { const m = b.log.find(f); if (m) return m; await new Promise(k => setTimeout(k, 15)); } throw new Error('timed out ' + f); }; return b; };
    const a = bot({ mode: 'create', game: 'ink' }), hi = await a.wait(m => m.t === 'welcome'), b = bot({ mode: 'join', code: hi.code }); await b.wait(m => m.t === 'snap' && m.p.length === 2 && m.g.i.length === 2); for (const p of [null, 'x', [1], Array(4000).fill(9), [null, null, {}, []], ['a', 'b', 'c', 'd']]) a.send({ t: 'ink', p, a: [0, 0, 0] }); a.send({ t: 'ink', p: wire(DRAW.star[0]), a: 'x' }); a.send({ t: 'ink', p: wire(DRAW.star[0]), a: [0, 1, 5] }); const m = await b.wait(q => q.t === 'mark'); assert.equal(m.by, hi.id); assert.equal(m.n[0], 'star'); assert.equal(b.log.filter(q => q.t === 'mark').length, 1); a.ws.close(); b.ws.close();
  } finally { srv.kill(); }
});
