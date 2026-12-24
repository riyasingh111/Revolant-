// Living Ink: whatever a player draws becomes a power. This file reads the drawing and runs the rules; pen.js draws it.
// Nothing is matched against stored pictures. The line itself is measured: how straight, how closed, how it bends.
import { streetSpot, groundAt, rayCity } from './shared.js';

const r2 = v => Math.round(v * 100) / 100, any = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const SHAPES = {
  spear: { hue: '#2f8dff', how: 'A straight line', does: 'flies through everyone in its way', words: ['Breadstick', 'Toothpick', 'Javelin', 'Spaghetti'] },
  bolt: { hue: '#ffe100', how: 'A zigzag', does: 'jumps from enemy to enemy', words: ['Thunder', 'Staircase', 'Signature', 'Cardiogram'] },
  ring: { hue: '#00dcff', how: 'A circle', does: 'holds enemies still', words: ['Donut', 'Halo', 'Pancake', 'Hula Hoop'] },
  heart: { hue: '#ff2f78', how: 'A heart', does: 'heals your team and gets them back up', words: ['Valentine', 'Crush', 'Love Letter', 'Hug'] },
  star: { hue: '#8f3dff', how: 'A star or box', does: 'explodes', words: ['Starfish', 'Pizza', 'Snowflake', 'Tax Form'] },
  spiral: { hue: '#ff35e6', how: 'A spiral', does: 'pulls everyone in', words: ['Cinnamon Roll', 'Whirlpool', 'Snail', 'Plughole'] },
  snake: { hue: '#2dff55', how: 'A wave', does: 'hunts enemies down', words: ['Noodle', 'Eel', 'Garden Hose', 'Moustache'] },
};
export const KINDS = Object.keys(SHAPES), BOOK = KINDS.length + KINDS.length * (KINDS.length + 1) / 2; // every shape, and every pair
const MOOD = ['Angry', 'Royal', 'Unpaid', 'Haunted', 'Emotional', 'Forbidden', 'Premium', 'Unlicensed', 'Grandma\'s', 'Dramatic', 'Second-hand', 'Legendary'];

// n points at equal steps along a line of [x, y].
export function even(P, n) {
  const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = d.at(-1), out = []; let j = 1;
  for (let i = 0; i < n; i++) { const s = L * i / (n - 1); while (j < P.length - 1 && d[j] < s) j++; const k = d[j] > d[j - 1] ? (s - d[j - 1]) / (d[j] - d[j - 1]) : 0; out.push([P[j - 1][0] + (P[j][0] - P[j - 1][0]) * k, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * k]); }
  return out;
}
export const length = P => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);

// What a drawing is and how strong it is. Points are in screen heights. Null when there is too little of it.
export function read(P) {
  if (!Array.isArray(P) || P.length < 2) return null; const len = length(P); if (!(len > 0.1)) return null;
  const N = 48; let q = even(P, N); for (let k = 0; k < 2; k++) q = q.map((p, i) => (i && i < N - 1 ? [(q[i - 1][0] + p[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + p[1] * 2 + q[i + 1][1]) / 4] : p)); // a shaky hand is not a zigzag
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), chord = Math.hypot(q[N - 1][0] - q[0][0], q[N - 1][1] - q[0][1]), closed = chord < len * 0.2 && len > diag * 1.9;
  const turn = q.map((p, i) => { if (!i || i === N - 1) return 0; const a = Math.atan2(p[1] - q[i - 1][1], p[0] - q[i - 1][0]), b = Math.atan2(q[i + 1][1] - p[1], q[i + 1][0] - p[0]); return Math.atan2(Math.sin(b - a), Math.cos(b - a)); });
  const sum = (i, w) => { let s = 0; for (let k = Math.max(0, i - w); k <= Math.min(N - 1, i + w); k++) s += turn[k]; return s; }, corners = [];
  for (let i = 1; i < N - 1; i++) { const s = sum(i, 1); if (Math.abs(s) < 1.1) continue; /* a curve never turns this fast */ const last = corners.at(-1); if (last && i - last.i < 4 && Math.sign(s) === Math.sign(last.s)) { if (Math.abs(s) > Math.abs(last.s)) corners[corners.length - 1] = { i, s }; } else corners.push({ i, s }); }
  const whole = turn.reduce((a, b) => a + b, 0) / 6.283, n = corners.length, spread = n > 1 && corners[n - 1].i - corners[0].i > N * 0.4; /* the tight middle of a spiral is all at one end */ let bends = 0, way = 0; for (let i = 3; i < N - 3; i++) { const s = sum(i, 3); if (Math.abs(s) > 0.22 && Math.sign(s) !== way) { bends++; way = Math.sign(s); } }
  let kind; if (chord > length(q) * 0.93) kind = 'spear'; else if (Math.abs(whole) > 2.4 || (Math.abs(whole) > 1.4 && (n < 3 || !spread))) kind = 'spiral'; else if (closed && n >= 3) kind = 'star';
  else if (closed) kind = n === 2 && Math.sign(corners[0].s) === Math.sign(corners[1].s) ? 'star' : n ? 'heart' : 'ring'; else kind = n >= (bends > 1 || n > 1 ? 2 : 1) ? 'bolt' : bends < 2 && chord > len * 0.86 ? 'spear' : 'snake';
  const seed = Math.abs(Math.round(len * 977 + diag * 3571 + n * 31)); return { kind, corners: n, pow: r2(clamp(len / 1.5, 0.45, 1.5)), size: r2(clamp(diag / 0.55, 0.65, 1.6)), word: SHAPES[kind].words[seed % 4], mood: MOOD[(seed >> 2) % MOOD.length] };
}
export const cost = pow => 0.16 + pow * 0.17; // of a full pot of ink

// ---------- Rules ----------
const SPEED = { spear: 62, bolt: 46, ring: 26, heart: 24, star: 34, spiral: 17, snake: 18 }, LIFE = { spear: 7, bolt: 7, ring: 7, heart: 8, star: 7, spiral: 7.5, snake: 8 };
const foes = r => [...r.mobs.values()], at = (m, y = 1) => ({ x: m.x, y: m.y + y, z: m.z }), xyz = p => [r2(p.x), r2(p.y), r2(p.z)], MINE = 4; // living drawings a player may have
const near = (r, k, R, skip) => { let b = null, d = R; for (const m of foes(r)) { if (skip?.has(m.id)) continue; const q = far(at(m), k); if (q < d) { d = q; b = m; } } return b; };
const REALM = [0, 5, 1, 7, 2];

function strike(r, k, m, d, push = [0, 2, 0]) {
  const p = r.players.get(k.by) || r.alive()[0]; if (!p || !r.mobs.has(m.id)) return;
  if (m.kind === 'copycat' && k.n.length === 1) { // it has already copied your last two ideas; what two drawings make together it cannot copy
    if (k.fresh === undefined) { k.fresh = !r.memo.includes(k.n[0]); if (k.fresh) { r.memo.push(k.n[0]); if (r.memo.length > 2) r.memo.shift(); } else if (r.time > (r.bored || 0)) { r.bored = r.time + 3; r.all({ t: 'cat', id: m.id, k: 'seen' }); } }
    if (!k.fresh) d *= 0.3;
  }
  r.hitMob(p, m, d, ...push);
}
const PULSE = { // [seconds between, what happens]; hard: the first time, and every time once fused
  spear: [1.2, (r, k) => { const m = near(r, k, 30); if (!m) return; r.all({ t: 'zap', id: k.id, k: 'spear', to: [xyz(at(m))] }); strike(r, k, m, (k.big ? 85 : 34) * k.pow); }],
  bolt: [1.1, (r, k, hard) => { const seen = new Set(), to = []; let from = k; for (let i = 0; i < (hard ? 3 + Math.min(5, k.corners) : 2); i++) { const m = near(r, from, i ? 15 : hard ? 18 : 14, seen); if (!m) break; seen.add(m.id); from = at(m); to.push(xyz(from)); strike(r, k, m, (hard ? 58 : 26) * k.pow, [0, 5, 0]); } if (to.length) r.all({ t: 'zap', id: k.id, k: 'bolt', to }); }],
  ring: [0.5, (r, k) => { const R = 4.6 * k.size * (k.big ? 1.3 : 1); r.fields.push({ x: k.x, z: k.z, r: R, until: r.time + 0.7 }); for (const m of foes(r)) if (flat(m, k) < R && Math.abs(m.y - k.y) < 7) strike(r, k, m, 11 * k.pow, [0, 0, 0]); }],
  heart: [0.8, (r, k) => {
    for (const p of r.players.values()) { if (far(p, k) > 13) continue; if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.05 * k.pow); else { Object.assign(p, { hp: Math.round(p.max / 2), safeUntil: r.time + 3, hist: [] }); r.all({ t: 'revive', id: p.id, by: k.by, at: [p.x, p.y, p.z] }); } }
    for (const m of foes(r)) { const d = flat(m, k); if (d < 6) strike(r, k, m, 13 * k.pow, [(m.x - k.x) / (d || 1) * 10, 3, (m.z - k.z) / (d || 1) * 10]); } r.all({ t: 'zap', id: k.id, k: 'heart', to: [xyz(k)] });
  }],
  star: [1.5, (r, k, hard) => { const R = (hard ? 4.6 + Math.min(8, k.corners) * 0.45 : 4) * (0.7 + k.size * 0.3); let hit = hard; for (const m of foes(r)) { const d = far(at(m), k); if (d < R + 1) { hit = true; strike(r, k, m, (hard ? 105 : 34) * k.pow, [(m.x - k.x) / (d || 1) * 13, 7, (m.z - k.z) / (d || 1) * 13]); } } if (hit) r.all({ t: 'zap', id: k.id, k: 'star', r: r2(R), to: [xyz(k)] }); }],
  spiral: [0.3, (r, k) => { for (const m of foes(r)) { const d = flat(m, k); if (d > 13 || Math.abs(m.y - k.y) > 9) continue; const w = m.kind === 'copycat' ? 2.5 : 7; m.vx += (k.x - m.x) / (d || 1) * w; m.vz += (k.z - m.z) / (d || 1) * w; if (d < 5.5) strike(r, k, m, 8 * k.pow, [0, 0, 0]); } }],
  snake: [0.4, (r, k) => { const m = near(r, k, k.big ? 5 : 3.4); if (m) { r.all({ t: 'zap', id: k.id, k: 'snake', to: [xyz(at(m))] }); strike(r, k, m, 34 * k.pow); } }],
};
function fly(k, to, v, dt) { const d = far(k, to), s = v * dt; if (d <= s || d < 0.01) { k.x = to.x; k.y = to.y; k.z = to.z; return true; } for (const c of 'xyz') k[c] += (to[c] - k[c]) / d * s; return false; }

function stepMark(r, k, dt) {
  if ((k.life -= dt) < 0) { r.marks.delete(k.id); return; }
  if (k.foe) { // hangs over the Copycat's head, then comes down where you stood
    if ((k.wait -= dt) > 0) return; if (!k.sent) { k.sent = true; const p = r.players.get(k.prey); k.to = p ? { x: p.x, y: Math.max(1, p.y + 0.8), z: p.z } : { x: k.x, y: 1, z: k.z }; r.all({ t: 'warnink', at: xyz({ ...k.to, y: k.to.y - 0.8 }), fly: r2(far(k, k.to) / 25) }); }
    if (fly(k, k.to, 25, dt)) { r.marks.delete(k.id); r.all({ t: 'zap', id: k.id, k: 'star', r: 5, foe: 1, to: [xyz(k)] }); for (const p of r.alive()) if (far(p, k) < 5) r.hurt(p, 22, { name: 'your own drawing' }); } return;
  }
  for (const o of r.marks.values()) if (o.foe && far(o, k) < 5) { r.marks.delete(o.id); const p = r.players.get(k.by); if (p) p.score += 25; r.all({ t: 'clash', id: o.id, at: xyz(o) }); }
  const n = k.n[0];
  if (k.big) { const m = near(r, k, 90); if (m) fly(k, at(m, 1.6), 12, dt); }
  else if (k.join) { const o = r.marks.get(k.join); if (!o || o.big) k.join = 0; else { if (fly(k, o, 42, dt) || far(k, o) < 2.5) fuse(r, o, k); return; } }
  else if (n === 'snake') { const m = near(r, k, 60); if (m) fly(k, at(m), SPEED.snake, dt); else if (!k.on) fly(k, k.to, SPEED.snake, dt); k.on = true; }
  else if (!k.on) {
    if (n !== 'spear' && n !== 'heart') { const m = near(r, { ...k.to }, 9); if (m) Object.assign(k.to, { x: m.x, z: m.z }); } // enemies walk on while it is in the air
    const was = { x: k.x, y: k.y, z: k.z }, there = fly(k, k.to, SPEED[n], dt);
    if (n === 'spear') for (const m of foes(r)) { if (k.hits.has(m.id)) continue; const a = at(m), x = k.x - was.x, y = k.y - was.y, z = k.z - was.z, u = clamp(((a.x - was.x) * x + (a.y - was.y) * y + (a.z - was.z) * z) / (x * x + y * y + z * z || 1), 0, 1); if (Math.hypot(was.x + x * u - a.x, was.y + y * u - a.y, was.z + z * u - a.z) < 1.5 + k.size * 0.6) { k.hits.add(m.id); strike(r, k, m, 95 * k.pow, [k.d.x * 12, 4, k.d.z * 12]); } }
    if (there || n === 'spiral') { k.on = true; if (n !== 'spear') PULSE[n][1](r, k, true); }
  } else if (n === 'spiral') fly(k, k.to, SPEED.spiral, dt);
  if (k.on) k.n.forEach((q, i) => { if ((k.t[i] -= dt) < 0) { k.t[i] = PULSE[q][0]; PULSE[q][1](r, k, k.big); } });
}
function fuse(r, a, b) {
  r.marks.delete(b.id); const two = a.by !== b.by, who = [...new Set([a.by, b.by])]; Object.assign(a, { big: true, on: true, n: [a.n[0], b.n[0]], t: [0.2, 0.5], corners: a.corners + b.corners, pow: r2((a.pow + b.pow) * (two ? 1.05 : 0.8)), size: Math.max(a.size, b.size), life: two ? 12 : 9.5, by: b.by, name: b.mood + ' ' + a.word + (a.word === b.word ? ' Deluxe' : ' ' + b.word) });
  for (const i of who) { const p = r.players.get(i); if (p) p.score += two ? 60 : 30; } r.fused++; r.all({ t: 'fuse', a: a.id, b: b.id, n: a.n, name: a.name, by: who, at: xyz(a) });
}
function throwBack(r, m) { // the Copycat picks up one of your drawings
  const s = any(r.stolen), p = any(r.alive()); if (!p) return; if (!s) { r.all({ t: 'cat', id: m.id, k: 'dare' }); m.steal = 3; return; }
  const k = { id: ++r.count, foe: 1, by: s.by, n: s.n, pts: s.pts, x: m.x, y: m.y + 4.6, z: m.z, life: 9, wait: 1.1, prey: p.id, pow: s.pow, size: 1.5 }; r.marks.set(k.id, k); m.prey = p.id;
  r.all({ t: 'mark', id: k.id, foe: 1, by: s.by, n: k.n, pts: k.pts, size: k.size, at: xyz(k), to: xyz(k), cat: m.id });
}
function round(r) {
  const n = r.players.size; r.wave++; r.phase = 'fight'; const boss = r.wave % 3 === 0, count = Math.min(16, Math.round((boss ? 1 : 3) + r.wave * 0.7 + n * 1.5)); if (r.wave % 3 === 1) r.realm = REALM[Math.floor(r.wave / 3) % REALM.length];
  r.all({ t: 'wave', n: r.wave, boss, rift: null, realm: r.realm });
  const place = R => { const p = any(r.alive()) || { x: 0, z: 30 }; for (let i = 0; i < 60; i++) { const s = streetSpot(Math.random), d = flat(s, p); if (d > 20 && d < R) return s; } return { x: 0, z: 0 }; };
  for (let i = 0; i < count; i++) r.later(1 + i * 0.6, () => { const s = place(44); r.spawn(Math.random() < 0.28 ? 'lancer' : 'husk', s.x, s.z); });
  if (boss) r.later(1.5, () => { const s = place(32), p = any([...r.players.values()]); r.spawn('copycat', s.x, s.z); const m = foes(r).at(-1), hp = 640 * (0.6 + 0.4 * n) * (1 + r.wave * 0.04); Object.assign(m, { hero: p?.hero || 'vex', alias: 'the Copycat', hp, max: hp, ult: 1e9, rush: 4, turn: 1, steal: 3.5 }); r.memo = []; });
  r.ready = r.time + 2 + count * 0.6;
}
export const ink = {
  start(r) { Object.assign(r, { phase: 'calm', timer: 9, marks: new Map(), stolen: [], memo: [], count: 0, fused: 0, done: 0, realm: 0 }); },
  spawn: () => ({ x: (Math.random() - 0.5) * 8, y: 0, z: 30 + (Math.random() - 0.5) * 8 }),
  step(r, dt) {
    const live = r.alive(); for (const p of r.players.values()) p.ink = Math.min(1, (p.ink ?? 1) + dt * 0.14);
    if (r.phase === 'calm') { if (live.length && (r.timer -= dt) < 0) round(r); }
    else if (r.time > r.ready && !r.mobs.size) { r.phase = 'calm'; r.timer = r.wave % 3 ? 7 : 12; r.done++; for (const p of live) { p.hp = Math.min(p.max, p.hp + p.max * 0.35); p.score += 50; } r.all({ t: 'clear', n: r.wave }); }
    for (const m of foes(r)) {
      if (m.kind === 'copycat') { r.stepRival(m, dt); if ((m.steal -= dt) < 0) { m.steal = Math.max(3.2, 5.2 - r.wave * 0.15); throwBack(r, m); } } else r.stepMob(m, dt);
      if (live.length && !live.some(p => flat(p, m) < 95)) { const p = live[0]; for (let i = 0; i < 40; i++) { const s = streetSpot(Math.random), d = flat(s, p); if (d > 24 && d < 50) { m.x = s.x; m.z = s.z; m.y = 0; break; } } } // nobody gets lost
    }
    for (const k of [...r.marks.values()]) if (r.marks.has(k.id)) stepMark(r, k, dt);
  },
  ink(r, p, m) { // a new drawing: m.p is x, y, x, y... in thousandths of the screen height, m.a is where it is thrown
    if (p.hp <= 0 || !Array.isArray(m.p) || m.p.length < 4 || m.p.length > 128 || m.p.length % 2 || !Array.isArray(m.a)) return; const f = (v, l) => (Number.isFinite(v) ? clamp(v, -l, l) : 0), P = [];
    for (let i = 0; i < m.p.length; i += 2) P.push([f(m.p[i], 2500) / 1000, f(m.p[i + 1], 2500) / 1000]); const s = read(P); if (!s) return; const price = cost(s.pow); if ((p.ink ?? 1) < price - 0.02) return; p.ink = Math.max(0, (p.ink ?? 1) - price);
    const from = { x: p.x, y: p.y + 1.5, z: p.z }, to = { x: f(m.a[0], 250), y: clamp(f(m.a[1], 160), 0, 160), z: f(m.a[2], 250) }; let d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }; const L = Math.hypot(d.x, d.y, d.z) || 1; d = { x: d.x / L, y: d.y / L, z: d.z / L };
    const mine = [...r.marks.values()].filter(k => !k.foe && !k.big && k.by === p.id); if (mine.length >= MINE) r.marks.delete(mine[0].id);
    let join = 0, best = 8; for (const k of r.marks.values()) { if (k.foe || k.big || k.join) continue; const u = clamp((k.x - from.x) * d.x + (k.y - from.y) * d.y + (k.z - from.z) * d.z, 0, 75), q = Math.min(far(k, to), Math.hypot(from.x + d.x * u - k.x, from.y + d.y * u - k.y, from.z + d.z * u - k.z) * 1.4); if (q < best) { best = q; join = k.id; } } // thrown at a living drawing: they will meet
    if (s.kind === 'spear') { const u = Math.max(4, Math.min(70, rayCity(r.city, from, d, 70) - 0.6)); for (const c of 'xyz') to[c] = from[c] + d[c] * u; } else { const u = Math.min(1, 45 / L); for (const c of 'xyz') to[c] = from[c] + (to[c] - from[c]) * u; const g = groundAt(r.city, to.x, to.z, to.y + 0.7); to.y = Math.max(g + (s.kind === 'ring' || s.kind === 'spiral' ? 0.5 : 1.5), to.y); }
    const k = { id: ++r.count, by: p.id, n: [s.kind], pts: m.p.map(v => Math.round(f(v, 2500))), ...from, to, d, pow: s.pow, size: s.size, corners: s.corners, word: s.word, mood: s.mood, name: s.mood + ' ' + s.word, life: LIFE[s.kind], hits: new Set(), t: [PULSE[s.kind][0]], join, on: false };
    r.marks.set(k.id, k); r.stolen.push({ by: p.id, n: k.n, pts: k.pts, pow: k.pow }); if (r.stolen.length > 5) r.stolen.shift(); r.all({ t: 'mark', id: k.id, by: p.id, n: k.n, pts: k.pts, size: k.size, pow: k.pow, name: k.name, at: xyz(from), to: xyz(to), join });
  },
  down(r, m) { if (m.kind !== 'copycat') return; for (const k of [...r.marks.values()]) if (k.foe) r.marks.delete(k.id); for (const o of foes(r)) { r.mobs.delete(o.id); r.all({ t: 'mdie', id: o.id, k: o.kind, by: 0, p: xyz(o) }); } r.delayed = []; r.all({ t: 'cat', id: m.id, k: 'beaten', at: xyz(m) }); },
  view: r => ({ w: r.wave, d: r.done, f: r.phase === 'fight' ? 1 : 0, i: [...r.players.values()].map(p => [p.id, r2(p.ink ?? 1)]), k: [...r.marks.values()].map(k => [k.id, r2(k.x), r2(k.y), r2(k.z), k.on ? 1 : 0]) }),
};
