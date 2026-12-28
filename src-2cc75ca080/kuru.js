// Mahayuddh: five chapters of the war in the Mahabharata, on an open plain. Rules only, no drawing.
// 1: bring down three war banners. 2: Bhishma, who lowers his bow only before Shikhandi. 3: a turning chakravyuh that shuts behind you.
// 4: Karna, whose curses find him in the middle of the fight. 5: the mace duel with Duryodhana.
// What falls stays fallen: a day that runs out of sun is fought again from where it stopped.
import { rng, collide } from './shared.js';

const r2 = v => Math.round(v * 100) / 100, any = a => a[Math.floor(Math.random() * a.length)], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cl = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- The field: the same for everybody ----------
export const HEART = { x: 0, z: -30 }, CAMP = 112; // the middle of the formation, and where our side starts
export const BANNERS = [{ x: -78, z: -46, n: 'Horse' }, { x: 0, z: -88, n: 'Elephant' }, { x: 78, z: -46, n: 'Bow' }];
export const STANDS = [{ k: 'fire', x: -44, z: 34 }, { k: 'water', x: 44, z: 34 }, { k: 'wind', x: -46, z: -88 }, { k: 'thunder', x: 46, z: -88 }];
const RATHS = [[-22, 104], [-11, 107], [11, 107], [22, 104]];
export const FIELD = (() => { // boulders and broken wheels to hide behind, never in the way of anything that matters
  const r = rng(1857), b = [], keep = [...BANNERS.map(o => ({ ...o, r: 22 })), ...STANDS.map(o => ({ ...o, r: 13 })), { ...HEART, r: 50 }, { x: 0, z: CAMP, r: 34 }];
  for (let i = 0; i < 4000 && b.length < 30; i++) { const o = { x: (r() * 2 - 1) * 200, z: (r() * 2 - 1) * 150, hx: 1.3 + r() * 2.4, h: 1.3 + r() * 2.2, c: r() }; o.hz = o.hx * (0.75 + r() * 0.4); if (keep.every(k => flat(k, o) > k.r + 4) && b.every(q => flat(q, o) > 17)) b.push(o); }
  return { buildings: b, parks: [], near: () => b };
})();

// ---------- Who fights ----------
export const ARMY = {
  footman: { hp: 58, speed: 6.6, rad: 0.6, dmg: 9, reach: 2.7, rate: 1.4, score: 10 },
  quiver: { hp: 44, speed: 5, rad: 0.6, dmg: 9, reach: 40, rate: 2.8, score: 15 },
  cavalry: { hp: 105, speed: 15, rad: 1.1, dmg: 14, reach: 3.4, rate: 2.2, score: 30 },
  ivory: { hp: 950, speed: 4.6, rad: 2.4, dmg: 24, reach: 9, rate: 3.6, score: 150 },
  palisade: { hp: 95, speed: 3, rad: 0.7, dmg: 11, reach: 3.3, rate: 1.7, score: 15 },
  upright: { hp: 480, speed: 0, rad: 1.4, dmg: 0, reach: 0, rate: 9, score: 100 },
  overlord: { hp: 2300, speed: 5.4, rad: 1.3, dmg: 30, reach: 10, rate: 3, score: 400 },
};
export const DAYS = [{ k: 'banners', n: 'The Three Banners', sun: 210 }, { k: 'bhishma', n: 'Pitamah Bhishma', sun: 200 }, { k: 'wheel', n: 'The Chakravyuh', sun: 220 }, { k: 'karna', n: 'Karna, son of Surya', sun: 200 }, { k: 'mace', n: 'The Mace Duel', sun: 220 }];
export const CHIEFS = { bhishma: { n: 'Pitamah Bhishma', hp: 1500 }, karna: { n: 'Karna', hp: 1900 }, mace: { n: 'Duryodhana', hp: 2300 } };
const kind = r => DAYS[r.day].k;
export const RINGS = [{ R: 40, n: 20, w: 0.11 }, { R: 26, n: 14, w: -0.16 }, { R: 13, n: 7, w: 0.22 }]; const GAP = 3, BREAK = 0.36, REST = 32, SHUT = 12; // SHUT: seconds a ring stays closed behind whoever walks in; GAP: places left open; BREAK: a ring gives up at this share of its men; REST: seconds before a stand is ready again
const OURS = m => m.kind === 'ally', STILL = new Set(['upright', 'palisade', 'overlord']);

let nextMob = 2e6; // apart from the ids of rooms.js and games.js
function put(r, kind, x, z, more) { const k = r.kinds[kind], id = nextMob++, m = { id, kind, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: kind === 'ally' ? 0 : Math.PI, hp: k.hp, max: k.hp, cd: 0.6 + Math.random(), adds: 8, look: Math.random() * 0.5, side: Math.random() < 0.5 ? 1 : -1, lane: (Math.random() - 0.5) * 16, ...more }; r.mobs.set(id, m); return m; }
const fell = (r, m) => r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] });
function clear(r, f = () => true) { for (const m of [...r.mobs.values()]) if (f(m)) { r.mobs.delete(m.id); fell(r, m); } }
function wound(r, m, d) { if (!r.mobs.has(m.id)) return; m.hp -= d; if (m.hp > 0) return; r.mobs.delete(m.id); fell(r, m); epic.down(r, m); }
const crowd = r => Math.min(6, r.players.size), tough = r => 1 + (r.round - 1) * 0.1;
const up = (r, c) => (c.ws ? c.hp > 0 && r.players.has(c.id) : r.mobs.has(c.id)), hurt = (r, c, d, name) => (c.ws ? r.hurt(c, d, { name }) : wound(r, c, d));
const count = (r, k) => { let n = 0; for (const m of r.mobs.values()) if (m.kind === k) n++; return n; };

// ---------- Moving and hitting ----------
function walk(r, m, mx, mz, speed, dt) {
  const slow = !OURS(m) && r.fields.some(f => flat(f, m) < f.r) ? 0.12 : 1; m.slow = slow < 1;
  for (const o of r.mobs.values()) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, q = dx * dx + dz * dz, room = o.kind === 'ivory' ? 12 : 2.6; if (q < room && q > 1e-4) { mx += dx / q * 0.6; mz += dz / q * 0.6; } }
  const drag = Math.exp(-4 * dt), k = m.kind === 'ivory' || m.kind === 'overlord' ? 0.15 : 1; m.vx *= drag; m.vz *= drag; m.x += (mx * speed * slow + m.vx * k) * dt; m.z += (mz * speed * slow + m.vz * k) * dt; collide(FIELD, m, r.kinds[m.kind].rad); m.vy -= 26 * dt; m.y = Math.max(0, m.y + m.vy * k * dt); if (!m.y) m.vy = 0; m.x = cl(m.x, -235, 235); m.z = cl(m.z, -235, 235); return slow;
}
function nearest(r, m, far) { // whom to fight. Soldiers who already chose somebody stay with them a while
  let t = null, best = far; const ours = OURS(m), see = (o, d) => { if (o.id === m.aggro) d -= 14; if (d < best) { best = d; t = o; } };
  for (const o of r.mobs.values()) if (OURS(o) !== ours) see(o, flat(o, m) + (o.kind === 'upright' ? 10 : 0)); if (!ours) for (const p of r.alive()) see(p, flat(p, m)); return t;
}
const goal = r => (kind(r) === 'banners' ? BANNERS.filter((_, i) => r.banners[i] > 0) : [HEART]);
function man(r, m, dt) { // on foot, with a sword or a bow
  const k = r.kinds[m.kind], ours = OURS(m), bow = m.kind === 'quiver'; if (m.foe && !up(r, m.foe)) m.foe = null; if ((m.look -= dt) < 0) { m.look = 0.5 + Math.random() * 0.4; m.foe = nearest(r, m, bow ? 46 : 34); }
  const t = m.foe, keep = bow ? 24 : t?.kind === 'ivory' ? 3.6 : 1.7, w = t || (ours ? goal(r).sort((a, b) => flat(a, m) - flat(b, m))[0] : any(r.alive()) || HEART); m.cd -= dt;
  const dx = w.x + (t ? 0 : m.lane) - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz) || 1; let mx = 0, mz = 0; m.yaw = Math.atan2(-dx, -dz);
  if (d > keep) { mx = dx / d; mz = dz / d; } else if (bow) { const b = d < 12 ? -1 : 0; mx = dx / d * b - dz / d * m.side * 0.45; mz = dz / d * b + dx / d * m.side * 0.45; }
  if (walk(r, m, mx, mz, k.speed, dt) < 1 || !t || m.cd > 0 || (t.ws && r.time < t.next)) return;
  if (bow && d < k.reach) { m.cd = k.rate * (0.85 + Math.random() * 0.4); if (t.ws) t.next = r.time + 0.6; const to = { x: t.x, y: t.y + 1, z: t.z }, fly = 0.35 + d / 42; r.all({ t: 'arrow', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly: r2(fly) }); r.later(fly, () => { if (!t.ws) { if (up(r, t) && flat(t, to) < 2) wound(r, t, 14); } else for (const p of r.alive()) if (Math.hypot(p.x - to.x, p.y + 1 - to.y, p.z - to.z) < 1.8) r.hurt(p, k.dmg, { name: 'an archer' }); }); }
  else if (!bow && d < k.reach + (t.kind === 'ivory' ? 1.6 : 0) && Math.abs(t.y - m.y) < 2.5) { m.cd = k.rate * (0.85 + Math.random() * 0.4); if (t.ws) t.next = r.time + 0.55; r.all({ t: 'swing', id: m.id }); r.later(0.3, () => { if (r.mobs.has(m.id) && up(r, t) && flat(t, m) < k.reach + 2 && Math.abs(t.y - m.y) < 2.5) hurt(r, t, ours ? 11 : t.ws ? k.dmg : 13, 'a swordsman'); }); }
}
function horse(r, m, dt) { // rides at you, past you, and round again
  const k = ARMY.cavalry; m.cd -= dt; m.turn = (m.turn || 0) - dt; if (!m.foe || !up(r, m.foe) || (m.look -= dt) < 0) { m.look = 2; m.foe = nearest(r, m, 120); } const t = m.foe; if (!t) { walk(r, m, 0, 0, 0, dt); return; }
  const d = flat(t, m) || 1; if (m.turn < 0) { m.turn = 0; m.dir = { x: (t.x - m.x) / d, z: (t.z - m.z) / d }; if (d < 3.6) m.turn = 1.5 + Math.random() * 0.5; }
  m.h ||= { ...m.dir }; const s = Math.min(1, dt * 3.4); m.h.x += (m.dir.x - m.h.x) * s; m.h.z += (m.dir.z - m.h.z) * s; const L = Math.hypot(m.h.x, m.h.z) || 1; m.h.x /= L; m.h.z /= L; m.yaw = Math.atan2(-m.h.x, -m.h.z);
  if (walk(r, m, m.h.x, m.h.z, k.speed, dt) < 1 || m.cd > 0 || d > k.reach || Math.abs(t.y - m.y) > 3 || (t.ws && r.time < t.next)) return; m.cd = k.rate; if (t.ws) t.next = r.time + 0.6; r.all({ t: 'swing', id: m.id }); r.later(0.16, () => { if (up(r, t) && flat(t, m) < k.reach + 1.6 && Math.abs(t.y - m.y) < 3) hurt(r, t, t.ws ? k.dmg : 26, 'a rider'); });
}
function smash(r, m, at, rad, fly, d, name) { r.all({ t: 'slam', id: m.id, at: [r2(at.x), r2(at.y || 0), r2(at.z)], r: rad, fly }); r.later(fly, () => { if (!r.mobs.has(m.id)) return; for (const p of r.alive()) if (flat(p, at) < rad && p.y < (at.y || 0) + 3) r.hurt(p, d, { name }); for (const o of [...r.mobs.values()]) if (OURS(o) && flat(o, at) < rad) wound(r, o, 50); }); }
function elephant(r, m, dt) {
  const k = ARMY.ivory; m.cd -= dt; if ((m.look -= dt) < 0 || (m.foe && !up(r, m.foe))) { m.look = 1; m.foe = nearest(r, m, 90); } const t = m.foe; if (!t) { walk(r, m, 0, 0, 0, dt); return; }
  const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, want = Math.atan2(-dx, -dz), off = Math.atan2(Math.sin(want - m.yaw), Math.cos(want - m.yaw)); m.yaw += cl(off, -1.1 * dt, 1.1 * dt); m.held = (m.held || 0) - dt;
  const go = d > 5 && m.held < 0 ? 1 : 0, slow = walk(r, m, -Math.sin(m.yaw) * go, -Math.cos(m.yaw) * go, k.speed, dt);
  if (m.cd < 0 && d < k.reach && Math.abs(off) < 0.8 && slow === 1) { m.cd = k.rate; m.held = 1.5; smash(r, m, { x: m.x - Math.sin(m.yaw) * 5, z: m.z - Math.cos(m.yaw) * 5 }, 6, 1.15, k.dmg, 'a war elephant'); }
}

// ---------- The wheel: rings of shields that turn against each other. Whoever walks in finds the way out gone, as Abhimanyu did ----------
function wheel(r) { r.rings.forEach((g, i) => { if (g.broken) return; const n = RINGS[i].n; for (let s = 0; s < n; s++) if (!g.lost.includes(s)) { const m = put(r, 'palisade', HEART.x, HEART.z, { ring: i, slot: s }); m.hp = m.max *= tough(r); seat(r, m); } g.all = n; }); }
function seat(r, m) { const g = r.rings[m.ring], R = RINGS[m.ring], a = g.a + m.slot / (R.n + GAP * (1 - (g.c || 0))) * 6.2832; m.x = HEART.x + Math.cos(a) * R.R; m.z = HEART.z + Math.sin(a) * R.R; m.y = 0; m.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); }
function shield(r, m, dt) {
  const k = ARMY.palisade; seat(r, m); m.cd -= dt; const g = r.rings[m.ring], { R, n } = RINGS[m.ring], half = 3.1416 * R / (n + GAP * (1 - (g.c || 0))); // his squad fills the ring as far as the next one
  const off = p => { const a = Math.atan2(p.z - HEART.z, p.x - HEART.x) - Math.atan2(m.z - HEART.z, m.x - HEART.x); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * R; }, close = (p, d) => p.hp > 0 && p.y < 2.6 && Math.abs(flat(p, HEART) - R) < d && off(p) < half;
  for (const p of r.alive()) { if (!close(p, k.reach)) continue; const out = flat(p, HEART), away = { x: (p.x - HEART.x) / (out || 1), z: (p.z - HEART.z) / (out || 1) };
    if (Math.abs(out - R) < 1.3 && r.time > (p.shoved || 0)) { const s = out > R ? 11 : -9; p.shoved = r.time + 0.4; p.ws.send(JSON.stringify({ t: 'push', k: [r2(away.x * s), 3, r2(away.z * s)] })); } // a wall of shields: use the gap, or go over
    if (m.cd < 0 && r.time >= p.next) { m.cd = k.rate; p.next = r.time + 0.6; r.all({ t: 'swing', id: m.id }); r.later(0.35, () => { if (r.mobs.has(m.id) && close(p, k.reach + 0.5)) r.hurt(p, k.dmg, { name: 'the shield wall' }); }); } }
}
function turn(r, dt) { r.rings.forEach((g, i) => { if (g.broken) return; g.a += RINGS[i].w * dt; const R = RINGS[i].R, held = r.time < (g.shut || 0); g.c = cl((g.c || 0) + (held ? 1.4 : -0.7) * dt, 0, 1);
  if (!held && r.time > (g.free || 0) && r.alive().some(p => { const d = flat(p, HEART); return d < R - 3 && d > (RINGS[i + 1]?.R || 0); })) { g.shut = r.time + SHUT; g.free = g.shut + 16; r.all({ t: 'lock', i, s: SHUT }); } let n = 0; for (const m of r.mobs.values()) if (m.ring === i) n++; g.left = n; if (n <= RINGS[i].n * BREAK) { g.broken = true; g.left = 0; clear(r, m => m.ring === i); r.all({ t: 'ring', i, left: r.rings.filter(o => !o.broken).length }); for (const p of r.alive()) p.score += 80; if (r.rings.every(o => o.broken) && !r.six) { r.six = true; r.all({ t: 'six' }); for (let k = 0; k < 6; k++) { const m = put(r, 'footman', HEART.x + Math.cos(k * 1.0472) * 9, HEART.z + Math.sin(k * 1.0472) * 9, { great: 1 }); m.hp = m.max = 170 * tough(r); } } } }); }

// ---------- Bhishma, Karna and Duryodhana ----------
function fan(r, m, t, n, d, name) { // several arrows at once, spread around the one they are meant for
  for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * 3.4, L = flat(t, m) || 1, to = { x: t.x - (t.z - m.z) / L * w, y: t.y + 1, z: t.z + (t.x - m.x) / L * w }, fly = 0.6 + L / 46; r.all({ t: 'arrow', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly: r2(fly) }); r.later(fly, () => { for (const p of r.alive()) if (Math.hypot(p.x - to.x, p.y + 1 - to.y, p.z - to.z) < 1.8) r.hurt(p, d, { name }); for (const o of [...r.mobs.values()]) if (OURS(o) && flat(o, to) < 1.8) wound(r, o, o.ward ? 22 : 30); }); }
}
function ward(r, m, dt) { // Shikhandi: walks up to Bhishma, who will not raise a bow then; steps back; comes again
  const c = [...r.mobs.values()].find(o => o.kind === 'overlord'); if (!c) { walk(r, m, 0, 0, 0, dt); return; } const d = flat(c, m) || 1, back = r.time < (m.back || 0), s = back ? (d < 40 ? -1 : 0) : d > 11 ? 1 : 0, x = (c.x - m.x) / d, z = (c.z - m.z) / d; m.yaw = Math.atan2(-x * (back && s ? -1 : 1), -z * (back && s ? -1 : 1)); walk(r, m, x * s, z * s, 5.6, dt);
  if (!back && d < 13) { m.back = r.time + 13; c.open = 7; c.busy = r.time; r.all({ t: 'lower', id: c.id }); }
}
function archer(r, m, dt, stage) { // Bhishma and Karna fight with the bow, from a distance
  const bhishma = kind(r) === 'bhishma', name = bhishma ? 'Bhishma' : 'Karna', far = bhishma ? 27 : 17; let t = null, best = 1e9; for (const p of r.alive()) { const d = flat(p, m) - (p.id === m.aggro ? 8 : 0); if (d < best) { best = d; t = p; } }
  if (!t || m.open > 0 || m.busy > r.time) { walk(r, m, 0, 0, 0, dt); return; } const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, s = d > far + 5 ? 1 : d < far - 6 ? -0.7 : 0, home = flat(m, HEART) > 34 ? 0.6 : 0, side = Math.sin(r.time * 0.35) * 0.5; m.yaw = Math.atan2(-dx, -dz);
  if (walk(r, m, dx / d * s - dz / d * side + (HEART.x - m.x) / 40 * home, dz / d * s + dx / d * side + (HEART.z - m.z) / 40 * home, bhishma ? 4 : 5.6, dt) < 1 || m.cd > 0) return;
  m.turn = (m.turn || 0) + 1; if (m.turn % 3 === 0) { rain(r, t); m.cd = 2.8 - stage * 0.3; } else { fan(r, m, t, bhishma ? 7 : 5, bhishma ? 13 : 16, name); m.cd = 2.5 - stage * 0.35; }
}
function general(r, m, dt) {
  const k = ARMY.overlord; m.cd -= dt; m.open = Math.max(0, m.open - dt); r.chief = m.hp / m.max; const stage = r.chief > 0.66 ? 0 : r.chief > 0.33 ? 1 : 2;
  if (stage > r.stage) { r.stage = stage; r.all({ t: 'stage', n: stage });
    if (kind(r) === 'bhishma') { for (let i = -2; i < 3; i++) put(r, 'footman', m.x + i * 4, m.z - 14); return; }
    if (kind(r) === 'karna') { m.busy = r.time + 1.4; r.all({ t: 'curse', n: stage, id: m.id, at: [r2(m.x), 0, r2(m.z)], fly: 1.4 }); r.later(1.4, () => { m.open = 6; }); return; }
    if (stage === 1) { put(r, 'ivory', m.x + 24, m.z - 24); for (let i = -1; i < 2; i++) put(r, 'cavalry', m.x + i * 9, m.z - 40); } else for (let i = 0; i < 5; i++) r.later(1 + i * 1.1, () => { const p = any(r.alive()); if (p && kind(r) === 'mace') rain(r, p); }); }
  if (kind(r) !== 'mace') { archer(r, m, dt, stage); return; }
  let t = null, best = 1e9; for (const p of r.alive()) { const d = flat(p, m) - (p.id === m.aggro ? 8 : 0); if (d < best) { best = d; t = p; } }
  if (m.rush) { const s = Math.min(dt, m.rush.t); m.rush.t -= dt; m.x = cl(m.x + m.rush.x * s, -200, 200); m.z = cl(m.z + m.rush.z * s, -200, 200); collide(FIELD, m, 1.3); if (m.rush.t <= 0) m.rush = null; return; }
  if (!t || m.open > 0 || m.busy > r.time) { walk(r, m, 0, 0, 0, dt); return; }
  const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1; m.yaw = Math.atan2(-dx, -dz); const go = d > 4 ? 1 : 0, slow = walk(r, m, dx / d * go, dz / d * go, k.speed * (1 + stage * 0.12), dt); if (m.cd > 0 || slow < 1) return;
  const rest = (after, open) => { m.busy = r.time + after; r.later(after, () => { m.open = open; }); m.cd = k.rate - stage * 0.45 + after + open; };
  if (d > 13) { const L = Math.min(30, d + 5), x = dx / d, z = dz / d, from = { x: m.x, z: m.z }; r.all({ t: 'rush', id: m.id, from: [r2(m.x), 0, r2(m.z)], to: [r2(m.x + x * L), 0, r2(m.z + z * L)], fly: 1 }); m.busy = r.time + 1; r.later(1, () => { if (!r.mobs.has(m.id)) return; m.rush = { x: x * L / 0.4, z: z * L / 0.4, t: 0.4 }; for (const p of r.alive()) { const h = cl((p.x - from.x) * x + (p.z - from.z) * z, 0, L); if (Math.hypot(from.x + x * h - p.x, from.z + z * h - p.z) < 2.8 && p.y < 3) r.hurt(p, k.dmg, { name: 'Duryodhana' }); } }); r.later(1.4, () => { m.open = 1.9; }); m.cd = k.rate + 3.3 - stage * 0.45; }
  else if (m.last !== 'sweep' && (!m.swept || Math.random() < 0.5)) { m.last = 'sweep'; m.swept = true; r.all({ t: 'sweep', id: m.id, at: [r2(m.x), 0, r2(m.z)], r: 11, fly: 1.1 }); r.later(1.1, () => { if (r.mobs.has(m.id)) for (const p of r.alive()) if (flat(p, m) < 11 && p.y < 1.3) r.hurt(p, k.dmg * 0.9, { name: 'Duryodhana' }); }); rest(1.1, 1.7); }
  else { m.last = 'slam'; smash(r, m, { x: t.x, y: 0, z: t.z }, 7, 1.25, k.dmg, 'Duryodhana'); rest(1.25, 2.2); }
}

// ---------- Arrows from the sky, and the astras ----------
function rain(r, at) { const p = { x: at.x, z: at.z }; r.all({ t: 'rain', at: [r2(p.x), 0, r2(p.z)], r: 8, fly: 2 }); r.later(2, () => { for (const q of r.alive()) if (flat(q, p) < 8 && q.y < 8) r.hurt(q, 15, { name: 'a rain of arrows' }); for (const o of [...r.mobs.values()]) if (OURS(o) && flat(o, p) < 8) wound(r, o, 35); }); }
function astra(r, p, k) {
  const foes = [...r.mobs.values()].filter(m => !OURS(m) && !(m.kind === 'upright' && epic.guard(r, p, m, 1) <= 0)), near = d => foes.filter(m => flat(m, p) < d).sort((a, b) => flat(a, p) - flat(b, p)), at = m => [r2(m.x), 0, r2(m.z)], hit = (m, d, x = 0, y = 0, z = 0) => { if (r.mobs.has(m.id)) r.hitMob(p, m, d, x, y, z); }; let to = [];
  if (k === 'fire') { const l = near(60).slice(0, 9); to = l.map(at); l.forEach((m, i) => r.later(0.7 + i * 0.1, () => hit(m, 130, 0, 6))); }
  else if (k === 'thunder') { const l = near(80).sort((a, b) => b.hp - a.hp).slice(0, 4); to = l.map(at); l.forEach((m, i) => r.later(0.5 + i * 0.16, () => hit(m, 250))); }
  else if (k === 'wind') r.later(0.3, () => { for (const m of near(32)) { const d = flat(m, p) || 1; hit(m, 60, (m.x - p.x) / d * 30, 12, (m.z - p.z) / d * 30); } });
  else for (const q of r.players.values()) if (q.hp > 0) q.hp = Math.min(q.max, q.hp + q.max * 0.6);
  r.all({ t: 'astra', k, by: p.id, at: [r2(p.x), r2(p.y), r2(p.z)], to });
}

// ---------- The days ----------
function dawn(r, first) { r.phase = 'calm'; r.timer = first ? 12 : 8; r.sun = DAYS[r.day].sun; r.fields = []; r.delayed = []; for (const p of r.players.values()) { if (p.hp > 0) p.hp = p.max; p.safeUntil = r.time + r.timer; } r.stands.forEach(s => { s.cd = 0; }); r.all({ t: 'dawn', d: r.day, n: r.round, s: r.timer }); }
function begin(r) {
  r.phase = 'fight'; r.feed = 0; r.volley = 14; const k = (0.7 + 0.3 * crowd(r)) * tough(r); r.all({ t: 'conch', d: r.day, n: r.round });
  if (kind(r) === 'banners') BANNERS.forEach((b, i) => { if (r.banners[i] > 0) { const m = put(r, 'upright', b.x, b.z, { post: i }); m.max *= k; m.hp = m.max * r.banners[i]; } });
  if (kind(r) === 'wheel') { r.six = r.rings.every(g => g.broken); wheel(r); const m = put(r, 'upright', HEART.x, HEART.z, { drum: 1 }); m.max *= k * 1.1; m.hp = m.max; for (let i = 0; i < 3; i++) put(r, 'quiver', HEART.x + Math.cos(i * 2.1) * 6, HEART.z + Math.sin(i * 2.1) * 6); }
  const c = CHIEFS[kind(r)]; r.wardAt = 0; if (c) { const m = put(r, 'overlord', HEART.x, HEART.z, { open: 0, busy: r.time + 3 }); m.max = c.hp * (0.6 + 0.4 * crowd(r)) * tough(r); m.hp = m.max * r.chief; }
}
function won(r) {
  clear(r, m => !OURS(m)); const last = r.day === DAYS.length - 1; r.all({ t: 'dusk', win: true, d: r.day, n: r.round, last }); for (const p of r.players.values()) p.score += last ? 300 : 120;
  if (last) { r.phase = 'over'; r.timer = 16; } else { r.day++; r.chief = 1; r.stage = 0; clear(r); r.phase = 'dusk'; r.timer = 6; }
}
function fresh(r) { Object.assign(r, { day: 0, banners: [1, 1, 1], rings: RINGS.map(() => ({ a: Math.random() * 6, lost: [], left: 0, broken: false, c: 0 })), chief: 1, stage: 0 }); }
function feed(r) {
  const n = crowd(r), live = r.alive(); if (kind(r) === 'bhishma' && ![...r.mobs.values()].some(m => m.ward)) { if (!r.wardAt) r.wardAt = r.time + (r.stood ? 7 : 1); else if (r.time > r.wardAt) { r.wardAt = 0; r.stood = true; const m = put(r, 'ally', HEART.x + (Math.random() - 0.5) * 20, HEART.z + 58, { ward: 1 }); m.hp = m.max = 620; r.all({ t: 'shikhandi', id: m.id }); } }
  if (count(r, 'ally') < { banners: 10, wheel: 8 }[kind(r)] || count(r, 'ally') < 6) { const z = live.length ? cl(live.reduce((s, p) => s + p.z, 0) / live.length + 34, -20, 130) : 90; put(r, 'ally', (Math.random() - 0.5) * 110, z); }
  let foes = 0; for (const m of r.mobs.values()) if (!OURS(m) && !STILL.has(m.kind)) foes++; if (foes >= (kind(r) === 'banners' ? 8 : 4) + n * 2 + Math.min(5, r.round)) return;
  if (kind(r) === 'banners') { const i = any(BANNERS.map((_, k) => k).filter(k => r.banners[k] > 0)), b = BANNERS[i]; if (!b) return; const what = i === 1 ? (count(r, 'ivory') < 1 + (n > 3) ? 'ivory' : 'footman') : i === 0 ? ((!count(r, 'cavalry') || Math.random() < 0.5) && count(r, 'cavalry') < 3 + n ? 'cavalry' : 'footman') : Math.random() < 0.6 ? 'quiver' : 'footman'; const m = put(r, what, b.x + (Math.random() - 0.5) * 30, b.z - 16 - Math.random() * 12); m.hp = m.max *= tough(r); }
  else { const m = put(r, kind(r) !== 'wheel' && Math.random() < 0.3 && count(r, 'cavalry') < 2 ? 'cavalry' : Math.random() < 0.35 ? 'quiver' : 'footman', (Math.random() - 0.5) * 120, HEART.z - 74); m.hp = m.max *= tough(r); }
}

export const epic = {
  city: FIELD,
  cars: () => RATHS.map(([x, z], id) => ({ id, x, z, yaw: 0, c: id / 4, k: 'rath' })),
  start(r) { r.round = 1; r.kinds = { ...ARMY, ally: { hp: 80, speed: 6.6, rad: 0.6, dmg: 11, reach: 2.7, rate: 1.4 } }; r.stands = STANDS.map(s => ({ ...s, cd: 0 })); fresh(r); dawn(r, true); },
  spawn: r => ({ x: (Math.random() - 0.5) * 14, y: 0, z: r.phase === 'fight' && r.time > 20 ? (r.day ? 34 : 30) : CAMP, yaw: 0 }),
  step(r, dt) {
    for (const s of r.stands) s.cd = Math.max(0, s.cd - dt);
    if (r.phase !== 'fight') { if (!r.players.size) return; r.timer -= dt; for (const m of [...r.mobs.values()]) if (OURS(m)) man(r, m, dt); if (r.timer > 0) return; if (r.phase === 'calm') begin(r); else { if (r.phase === 'over') { r.round++; fresh(r); clear(r); } dawn(r); } return; }
    if ((r.sun -= dt) < 0) { r.rings.forEach((g, i) => { if (kind(r) === 'wheel' && !g.broken) { const here = [...r.mobs.values()].filter(m => m.ring === i).map(m => m.slot); g.lost = Array.from({ length: RINGS[i].n }, (_, s) => s).filter(s => !here.includes(s)); } }); clear(r); r.phase = 'dusk'; r.timer = 6; r.all({ t: 'dusk', win: false, d: r.day, n: r.round }); return; }
    if ((r.feed -= dt) < 0) { r.feed = 0.7; feed(r); } if (['banners', 'mace'].includes(kind(r)) && (r.volley -= dt) < 0) { r.volley = 17; const p = any(r.alive()); if (p) rain(r, p); }
    for (const m of [...r.mobs.values()]) if (r.mobs.has(m.id)) { if (m.ward) ward(r, m, dt); else if (m.kind === 'cavalry') horse(r, m, dt); else if (m.kind === 'ivory') elephant(r, m, dt); else if (m.kind === 'palisade') shield(r, m, dt); else if (m.kind === 'overlord') general(r, m, dt); else if (m.kind === 'upright') { m.vx = m.vy = m.vz = 0; if (m.post !== undefined) r.banners[m.post] = m.hp / m.max; } else man(r, m, dt); }
    if (kind(r) === 'wheel') turn(r, dt);
  },
  // How much of a blow gets through: shields face outwards, the drum is safe behind them, and the general lowers his guard only after a swing.
  guard(r, p, m, d) {
    if (m.kind === 'palisade') return flat(p, HEART) > RINGS[m.ring].R + 0.3 ? d * 0.3 : d; if (m.drum) return r.rings.some(g => !g.broken) ? 0 : d; if (m.kind === 'overlord') return d * (m.open > 0 ? 1.35 : { bhishma: 0.12, karna: 0.45 }[kind(r)] || 0.4); return d;
  },
  down(r, m) {
    if (r.phase !== 'fight') return; if (m.post !== undefined) { r.banners[m.post] = 0; const left = r.banners.filter(b => b > 0).length; r.all({ t: 'banner', i: m.post, left }); for (const p of r.alive()) p.score += 60; if (!left) won(r); }
    else if (m.drum || m.kind === 'overlord') won(r);
  },
  take(r, p, i) { const s = r.stands[i]; if (r.phase !== 'fight' || !s || s.cd > 0 || p.hp <= 0 || flat(s, p) > 9 || p.y > 8) return; s.cd = REST; p.score += 10; astra(r, p, s.k); },
  view(r) { const chief = [...r.mobs.values()].find(m => m.kind === 'overlord'); return { d: r.day, n: r.round, f: r.phase === 'fight' ? 1 : 0, ph: r.phase, c: Math.max(0, Math.ceil(r.phase === 'fight' ? r.sun : r.timer)), b: r.banners.map(r2), k: r.rings.map((g, i) => (g.broken ? 0 : r2(g.left / RINGS[i].n) || 1)), s: r.stands.map(s => Math.ceil(s.cd)), o: chief?.open > 0 ? 1 : 0, h: r2(r.chief), l: r.rings.map(g => (!g.broken && r.time < (g.shut || 0) ? 1 : 0)), w: [...r.mobs.values()].find(m => m.ward)?.id || 0 }; },
};
