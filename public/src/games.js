// The big games: Star Battle, City War and Universe Jump. Rules only, no drawing.
// rooms.js calls these for a room whose game is set, on the server and in solo play alike.
import { ink } from './ink.js';
import { epic, ARMY } from './kuru.js';
import { collide, rayCity, streetSpot, rocks, SPACE, SECTORS, POSTS, FRONT, UNIVERSES } from './shared.js';

const r2 = v => Math.round(v * 100) / 100, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), any = a => a[Math.floor(Math.random() * a.length)];
const spin = () => { const a = Math.random() * 6.283, u = Math.random() * 1.2 - 0.6, q = Math.sqrt(1 - u * u); return { x: Math.cos(a) * q, y: u, z: Math.sin(a) * q }; };

// Fighters the free city does not have. ally is on the players' side.
export const FOES = {
  dart: { hp: 60, speed: 44, rad: 3.6, dmg: 9, reach: 170, rate: 1.7, score: 15 },
  gunship: { hp: 420, speed: 15, rad: 9, dmg: 11, reach: 210, rate: 3.2, score: 60 },
  mother: { hp: 2600, speed: 5, rad: 32, dmg: 40, reach: 400, rate: 4.6, score: 400 },
  copycat: { hp: 640, speed: 11.5, rad: 0.6, dmg: 11, reach: 24, rate: 1.1, score: 300 },
  ally: { hp: 75, speed: 6.4, rad: 0.7, dmg: 8, reach: 26, rate: 1.5, score: 0 }, ...ARMY,
};

let nextMob = 1e6; // apart from the ids rooms.js hands out
function put(r, kind, k, x, y, z, more) { const id = nextMob++; const m = { id, kind, x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, hp: k.hp, max: k.hp, cd: 1 + Math.random(), adds: 8, side: Math.random() < 0.5 ? 1 : -1, ...more }; r.mobs.set(id, m); return m; }
function wipe(r) { for (const m of r.mobs.values()) r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); r.mobs.clear(); r.delayed = []; r.fields = []; }
const middle = r => { const a = r.alive(), c = { x: 0, y: 0, z: 0 }; for (const p of a) { c.x += p.x / a.length; c.y += p.y / a.length; c.z += p.z / a.length; } return c; };
const heal = (r, k) => { for (const p of r.players.values()) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * k); };

// ---------- Star Battle ----------
const fields = SECTORS.map((_, i) => rocks(i));
// How far along a to b the first rock stands, 0..1. Rocks are cover for everybody.
export function blocked(list, a, b) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L2 = x * x + y * y + z * z || 1; let best = 1;
  for (const o of list) {
    const k = Math.max(0, Math.min(1, ((o.x - a.x) * x + (o.y - a.y) * y + (o.z - a.z) * z) / L2)), d = Math.hypot(a.x + x * k - o.x, a.y + y * k - o.y, a.z + z * k - o.z);
    if (d < o.r) best = Math.min(best, Math.max(0, k - Math.sqrt(o.r * o.r - d * d) / Math.sqrt(L2)));
  }
  return best;
}
function steer(r, m, to, turn, speed, dt) {
  let x = to.x - m.x, y = to.y - m.y, z = to.z - m.z; const L = Math.hypot(x, y, z) || 1, k = Math.min(1, turn * dt);
  x /= L; y /= L; z /= L;
  for (const o of fields[r.sector]) { const dx = m.x - o.x, dy = m.y - o.y, dz = m.z - o.z, d = Math.hypot(dx, dy, dz), room = o.r + FOES[m.kind].rad + 14; if (d < room) { const w = (1 - d / room) * 3 / (d || 1); x += dx * w; y += dy * w; z += dz * w; } }
  m.dx += (x - m.dx) * k; m.dy += (y - m.dy) * k; m.dz += (z - m.dz) * k; const n = Math.hypot(m.dx, m.dy, m.dz) || 1; m.dx /= n; m.dy /= n; m.dz /= n;
  const drag = Math.exp(-3 * dt); m.vx *= drag; m.vy *= drag; m.vz *= drag;
  m.x += (m.dx * speed + m.vx) * dt; m.y += (m.dy * speed + m.vy) * dt; m.z += (m.dz * speed + m.vz) * dt;
  m.yaw = Math.atan2(-m.dx, -m.dz); m.pitch = Math.asin(Math.max(-1, Math.min(1, m.dy)));
}
function bolt(r, m, p, name) { // aims where you will be, so changing course is what saves you
  const k = FOES[m.kind], fly = far(m, p) / 150, v = p.pv || { x: 0, y: 0, z: 0 }, miss = 1.5 + Math.random() * 5, s = spin();
  const to = { x: p.x + v.x * fly + s.x * miss, y: p.y + v.y * fly + s.y * miss, z: p.z + v.z * fly + s.z * miss }, cut = blocked(fields[r.sector], m, to);
  if (cut < 1) { to.x = m.x + (to.x - m.x) * cut; to.y = m.y + (to.y - m.y) * cut; to.z = m.z + (to.z - m.z) * cut; }
  r.all({ t: 'shot', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly: r2(fly * cut) });
  r.later(fly * cut, () => { for (const q of r.alive()) if (far(q, to) < 4.2) r.hurt(q, k.dmg, { name }); });
}
function stepShip(r, m, dt) {
  const k = FOES[m.kind]; let t = null, best = 1e9; for (const p of r.alive()) { const d = far(p, m) - (p.id === m.aggro ? 60 : 0); if (d < best) { best = d; t = p; } }
  const slow = r.fields.some(f => flat(f, m) < f.r * 3) ? 0.2 : 1, sdt = dt * slow; m.slow = slow < 1; m.cd -= sdt; m.turnT -= sdt;
  if (!t) { steer(r, m, { x: 0, y: 40, z: 0 }, 0.6, k.speed * 0.6, dt); return; }
  const d = far(t, m);
  if (m.kind === 'dart') { // an attack run, a break, and round again
    if (m.away && m.turnT < 0) { m.away = null; m.off = spin(); m.turnT = 9; }
    else if (!m.away && (d < 34 || m.turnT < 0)) { const s = spin(); m.away = { x: t.x + s.x * 150, y: t.y + s.y * 150, z: t.z + s.z * 150 }; m.turnT = 2.6 + Math.random() * 1.6; }
    steer(r, m, m.away || { x: t.x + m.off.x * 10, y: t.y + m.off.y * 10, z: t.z + m.off.z * 10 }, m.away ? 1.7 : 2.1, k.speed * slow * (m.away ? 1.2 : 1), dt);
    const face = ((t.x - m.x) * m.dx + (t.y - m.y) * m.dy + (t.z - m.z) * m.dz) / (d || 1);
    if (!m.away && m.cd < 0 && d < k.reach && face > 0.9 && r.time >= t.next) { m.cd = k.rate * (0.8 + Math.random() * 0.5); t.next = r.time + Math.max(0.28, 0.62 - r.wave * 0.04); bolt(r, m, t, 'a Dart'); }
  } else if (m.kind === 'gunship') {
    const s = m.side; steer(r, m, d > 120 ? t : { x: m.x + (t.z - m.z) * s, y: t.y + 20 * s, z: m.z - (t.x - m.x) * s }, 0.7, k.speed * slow, dt);
    if (m.cd < 0 && d < k.reach) { m.cd = k.rate; for (let i = 0; i < 3; i++) r.later(i * 0.22, () => { if (r.mobs.has(m.id) && t.hp > 0) bolt(r, m, t, 'a Gunship'); }); }
  } else {
    steer(r, m, d > 190 ? t : { x: m.x + m.dx * 50 + (t.z - m.z) * 0.2, y: m.y * 0.9, z: m.z + m.dz * 50 - (t.x - m.x) * 0.2 }, 0.22, k.speed * slow, dt);
    if (m.cd < 0) { // the long gun: a thin line first, then the real thing
      m.cd = k.rate; const v = t.pv || { x: 0, y: 0, z: 0 }, a = { x: t.x + v.x * 0.7 - m.x, y: t.y + v.y * 0.7 - m.y, z: t.z + v.z * 0.7 - m.z }, L = Math.hypot(a.x, a.y, a.z) || 1, reach = 430, end = { x: m.x + a.x / L * reach, y: m.y + a.y / L * reach, z: m.z + a.z / L * reach }, cut = blocked(fields[r.sector], m, end), from = { x: m.x, y: m.y, z: m.z };
      for (const c of 'xyz') end[c] = from[c] + (end[c] - from[c]) * cut;
      r.all({ t: 'beam', id: m.id, from: [r2(from.x), r2(from.y), r2(from.z)], to: [r2(end.x), r2(end.y), r2(end.z)], fly: 1.7 });
      r.later(1.7, () => { if (!r.mobs.has(m.id)) return; const x = end.x - from.x, y = end.y - from.y, z = end.z - from.z, L2 = x * x + y * y + z * z || 1; for (const q of r.alive()) { const h = Math.max(0, Math.min(1, ((q.x - from.x) * x + (q.y - from.y) * y + (q.z - from.z) * z) / L2)); if (Math.hypot(from.x + x * h - q.x, from.y + y * h - q.y, from.z + z * h - q.z) < 9) r.hurt(q, k.dmg, { name: 'the Head Office' }); } });
    }
    if ((m.adds -= sdt) < 0) { m.adds = 10; for (let i = 0; i < 3; i++) if (r.mobs.size < 12) dart(r, { x: m.x, y: m.y - 14, z: m.z }); }
  }
}
function dart(r, p) { const s = spin(); put(r, 'dart', FOES.dart, p.x + s.x * 12, p.y + s.y * 12, p.z + s.z * 12, { dx: s.x, dy: s.y, dz: s.z, off: spin(), turnT: 9 + Math.random() * 3, pitch: 0 }); }
function openGate(r) {
  const c = middle(r), ok = p => Math.hypot(p.x, p.y, p.z) < SPACE * 0.75 && !fields[r.sector].some(o => far(o, p) < o.r + 30); let p = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < 60; i++) { const s = spin(), q = { x: c.x + s.x * 150, y: c.y + s.y * 90, z: c.z + s.z * 150 }; if (ok(q)) { p = q; break; } }
  r.gate = { x: r2(p.x), y: r2(p.y), z: r2(p.z) };
}
function nextSector(r) { r.sector = (r.sector + 1) % SECTORS.length; r.gate = null; r.phase = 'calm'; r.timer = 6; r.fields = []; heal(r, 0.5); for (const p of r.players.values()) { p.safeUntil = r.time + 5; p.score += 50; } r.all({ t: 'warp', to: r.sector, at: [0, 0, 150] }); }

const stars = {
  start(r) { Object.assign(r, { sector: 0, phase: 'calm', timer: 14, gate: null }); },
  spawn: r => ({ x: (Math.random() - 0.5) * 60, y: (Math.random() - 0.5) * 20, z: 150 }),
  step(r, dt) {
    if (r.phase === 'calm') {
      r.timer -= dt; if (r.timer > 0 || !r.alive().length) return; if (r.gate) { nextSector(r); return; } // nobody flew in: the gate comes to you
      r.wave++; r.phase = 'fight'; const boss = r.wave % 3 === 0, n = r.players.size, darts = r.wave === 1 ? 2 + n : Math.min(14, Math.round((boss ? 2 : 3) + r.wave * 0.9 + n * 1.4)), guns = Math.min(4, Math.floor(r.wave / 2));
      r.all({ t: 'wave', n: r.wave, boss, rift: null, realm: r.realm }); const c = middle(r);
      for (let i = 0; i < darts; i++) r.later(1 + i * 0.5, () => { const s = spin(); dart(r, { x: c.x * 0.5 + s.x * 200, y: s.y * 120, z: c.z * 0.5 - Math.abs(s.z) * 220 }); });
      for (let i = 0; i < guns; i++) r.later(2 + i, () => { const s = spin(); put(r, 'gunship', FOES.gunship, c.x + s.x * 230, s.y * 120, c.z + s.z * 230, { dx: -s.x, dy: 0, dz: -s.z, turnT: 0, pitch: 0 }); });
      if (boss) r.later(1.5, () => { const hp = FOES.mother.hp * (0.65 + 0.4 * n); put(r, 'mother', FOES.mother, c.x * 0.3, 60, c.z * 0.3 - 270, { hp, max: hp, dx: 0, dy: 0, dz: 1, turnT: 0, pitch: 0, cd: 4 }); });
      r.ready = r.time + Math.max(darts * 0.5, guns) + 2.5;
    } else if (r.time > r.ready && !r.mobs.size) { r.phase = 'calm'; r.timer = 45; openGate(r); for (const p of r.alive()) p.score += 50; r.all({ t: 'clear', n: r.wave }); }
    for (const m of [...r.mobs.values()]) stepShip(r, m, dt);
  },
  down(r, m) { if (m.kind === 'mother') wipe(r); },
  go(r, p) { if (r.gate && p.hp > 0 && far(p, r.gate) < 45) nextSector(r); },
  view: r => ({ s: r.sector, gate: r.gate ? [r.gate.x, r.gate.y, r.gate.z] : 0, w: r.wave, i: r.phase === 'fight' && r.time < r.ready ? 1 : 0 }),
};

// ---------- City War ----------
const TICKETS = 150, other = m => (m.kind === 'ally' ? -1 : 1), see = (r, a, b) => { const o = { x: a.x, y: a.y + 1.4, z: a.z }, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z) || 1; return rayCity(r.city, o, { x: x / L, y: y / L, z: z / L }, L) > L - 1.5; };
// Along the streets to a crossing: first to its street, then down it.
export function road(m, g) {
  const rx = Math.round(m.x / 60) * 60, rz = Math.round(m.z / 60) * 60, ns = Math.abs(m.x - rx) < 8.5, ew = Math.abs(m.z - rz) < 8.5, l = m.lane;
  if (ns && rx === g.x) return { x: g.x + l, z: g.z }; if (ew && rz === g.z) return { x: g.x, z: g.z + l };
  if (ew) return { x: g.x, z: rz + l }; if (ns) return { x: rx + l, z: g.z };
  return Math.abs(m.x - rx) < Math.abs(m.z - rz) ? { x: rx, z: m.z } : { x: m.x, z: rz };
}
function wound(r, m, d) { m.hp -= d; if (m.hp > 0 || !r.mobs.delete(m.id)) return; r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); war.down(r, m); }
function stepSoldier(r, m, dt, KINDS) {
  const k = KINDS[m.kind], ally = m.kind === 'ally', big = m.kind === 'warden', up = c => (c.ws ? c.hp > 0 && r.players.has(c.id) : r.mobs.has(c.id));
  if (m.foe && !up(m.foe)) m.foe = null;
  if ((m.look -= dt) < 0) {
    m.look = 0.4 + Math.random() * 0.4; m.foe = null; let best = big ? 55 : 32;
    const list = [...r.mobs.values()].filter(o => (o.kind === 'ally') !== ally); if (!ally) list.push(...r.alive());
    for (const o of list) { const d = far(o, m) - (o.id === m.aggro ? 14 : 0); if (d < best && see(r, m, o)) { best = d; m.foe = o; } }
    const mine = p => (ally ? p.own > 0 : p.own < 0); if ((m.think -= 1) < 0 || mine(r.posts[m.post])) { m.think = 9; const open = r.posts.map((p, i) => i).filter(i => !mine(r.posts[i])); if (open.length) m.post = open.sort((a, b) => flat(POSTS[a], m) - flat(POSTS[b], m))[Math.random() < 0.7 ? 0 : open.length - 1]; }
  }
  m.cd -= dt; let mx = 0, mz = 0; const slow = r.fields.some(f => flat(f, m) < f.r) && !ally ? 0.1 : 1; m.slow = slow < 1; const t = m.foe;
  if (t) {
    const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, keep = big ? 6 : m.kind === 'husk' ? 1.5 : 15; m.yaw = Math.atan2(-dx, -dz);
    if (d > keep) { mx = dx / d; mz = dz / d; } else if (keep > 10) { mx = -dz / d * m.side * 0.5; mz = dx / d * m.side * 0.5; }
    if (m.cd < 0 && d < k.reach && slow === 1 && (!t.ws || big || r.time >= t.next) && (m.kind !== 'husk' || Math.abs(t.y - m.y) < 2.5)) {
      m.cd = k.rate * (0.85 + Math.random() * 0.4); if (t.ws && !big) t.next = r.time + 0.6; const hurt = (c, n, by) => (c.ws ? r.hurt(c, n, { name: by }) : wound(r, c, n));
      if (m.kind === 'husk') { r.all({ t: 'swing', id: m.id }); r.later(0.28, () => { if (r.mobs.has(m.id) && up(t) && flat(t, m) < k.reach + 0.7 && Math.abs(t.y - m.y) < 2.5) hurt(t, k.dmg, 'a Husk'); }); }
      else if (big) { const at = { x: t.x, y: t.y, z: t.z }; r.all({ t: 'slam', id: m.id, at: [r2(at.x), r2(at.y), r2(at.z)], r: 7.5, fly: 1.25 }); r.later(1.25, () => { for (const p of r.alive()) if (flat(p, at) < 7.5 && Math.abs(p.y - at.y) < 3) r.hurt(p, k.dmg, { name: 'a Siege Warden' }); for (const o of [...r.mobs.values()]) if (o.kind === 'ally' && flat(o, at) < 7.5) wound(r, o, 45); }); }
      else { const to = { x: t.x, y: t.y + 1, z: t.z }, fly = 0.25 + d / 50; r.all({ t: 'shot', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly: r2(fly) }); r.later(fly, () => { if (!t.ws) { if (up(t) && Math.hypot(t.x - to.x, t.z - to.z) < 2.4 + (t.kind === 'warden' ? 2 : 0)) wound(r, t, k.dmg); } else for (const p of r.alive()) if (Math.hypot(p.x - to.x, p.y + 1 - to.y, p.z - to.z) < 1.9) r.hurt(p, k.dmg, { name: 'a Lancer' }); }); }
    }
  } else {
    const g = POSTS[m.post]; if (flat(m, g) > 9) { const p = road(m, g), dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; m.yaw = Math.atan2(-dx, -dz); }
  }
  for (const o of r.mobs.values()) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, q = dx * dx + dz * dz; if (q < 3 && q > 1e-4) { mx += dx / q * 0.6; mz += dz / q * 0.6; } }
  const drag = Math.exp(-4 * dt); m.vx *= drag; m.vz *= drag; m.x += (mx * k.speed * slow + m.vx) * dt; m.z += (mz * k.speed * slow + m.vz) * dt; collide(r.city, m, k.rad); m.vy -= 26 * dt; m.y = Math.max(0, m.y + m.vy * dt); if (!m.y) m.vy = 0;
}
function recruit(r, kind, KINDS) {
  const ally = kind === 'ally', from = [{ x: 0, z: ally ? FRONT : -FRONT }, ...POSTS.filter((p, i) => (ally ? r.posts[i].own > 0 : r.posts[i].own < 0) && ![...r.players.values()].some(q => flat(q, p) < 34 && !ally))], p = any(from), k = KINDS[kind];
  const hp = k.hp * (ally ? 1 : kind === 'warden' ? 0.5 + r.players.size * 0.25 : 1 + (r.round - 1) * 0.08);
  put(r, kind, k, p.x + (Math.random() - 0.5) * 9, 0, p.z + (Math.random() - 0.5) * 9, { hp, max: hp, lane: (Math.random() - 0.5) * 9, post: Math.floor(Math.random() * 3), think: 9, look: Math.random() });
}
const war = {
  start(r) { Object.assign(r, { round: r.round || 1, posts: POSTS.map(() => ({ v: 0, own: 0 })), left: [TICKETS, TICKETS], phase: 'calm', timer: 9, feed: 0, siege: 40 }); },
  spawn: r => { const mine = POSTS.filter((p, i) => r.posts[i].own > 0), p = mine.length && Math.random() < 0.8 ? any(mine) : { x: 0, z: FRONT }; return { x: p.x + (Math.random() - 0.5) * 8, y: 0, z: p.z + (Math.random() - 0.5) * 8 }; },
  step(r, dt, KINDS) {
    if (r.phase !== 'fight') { r.timer -= dt; if (r.timer < 0) { if (r.phase === 'over') { war.start(r); r.timer = 6; } else { r.phase = 'fight'; r.all({ t: 'warstart', n: r.round }); } } if (r.phase === 'over') return; }
    if ((r.feed -= dt) < 0) { r.feed = 0.45; let a = 0, f = 0; for (const m of r.mobs.values()) if (m.kind === 'ally') a++; else f++; if (a < 9) recruit(r, 'ally', KINDS); if (f < Math.min(15, 7 + r.players.size * 1.5 + r.round)) recruit(r, Math.random() < 0.42 ? 'lancer' : 'husk', KINDS); }
    for (const m of [...r.mobs.values()]) if (r.mobs.has(m.id)) stepSoldier(r, m, dt, KINDS);
    if (r.phase !== 'fight') return;
    if ((r.siege -= dt) < 0) { r.siege = 80; recruit(r, 'warden', KINDS); r.all({ t: 'siege' }); }
    r.posts.forEach((p, i) => { // whoever stands there in numbers takes it; a hero counts for three
      let n = 0; for (const m of r.mobs.values()) if (flat(m, POSTS[i]) < 14) n -= other(m) * (m.kind === 'warden' ? 3 : 1); for (const q of r.alive()) if (flat(q, POSTS[i]) < 14 && q.y < 12) n += 3;
      const was = p.own; if (n) p.v = Math.max(-1, Math.min(1, p.v + Math.sign(n) * Math.min(4, Math.abs(n)) * 0.055 * dt)); if (Math.abs(p.v) === 1) p.own = p.v; else if (p.own && Math.sign(p.v) !== p.own) p.own = 0;
      if (p.own !== was && p.own) { r.all({ t: 'post', i, own: p.own }); if (p.own > 0) for (const q of r.alive()) if (flat(q, POSTS[i]) < 14) q.score += 40; }
    });
    const lead = r.posts.reduce((s, p) => s + p.own, 0); if (lead) r.left[lead > 0 ? 1 : 0] -= Math.abs(lead) * 0.55 * dt;
    if (r.left[0] <= 0 || r.left[1] <= 0) { const win = r.left[1] <= 0; r.left = r.left.map(v => Math.max(0, v)); wipe(r); r.phase = 'over'; r.timer = 13; if (win) { r.round++; for (const p of r.players.values()) p.score += 200; } r.all({ t: 'warend', win }); }
  },
  down(r, m) { if (r.phase === 'fight') r.left[m.kind === 'ally' ? 0 : 1] -= m.kind === 'warden' ? 10 : 1; },
  lost(r) { if (r.phase === 'fight') r.left[0] -= 3; },
  view: r => ({ l: r.left.map(Math.ceil), n: r.round, on: r.phase === 'fight' ? 1 : 0, c: Math.max(0, Math.ceil(r.timer)), p: r.posts.map(p => [r2(p.v), p.own]) }),
};

// ---------- Universe Jump ----------
const HOME = { x: 0, y: 0, z: 30 };
function land(r, fell) {
  wipe(r); const U = UNIVERSES[r.u], spots = []; for (let i = 0; i < 400 && spots.length < 3; i++) { const s = streetSpot(Math.random), d = flat(s, HOME); if (d > 34 && d < 92 && !spots.some(o => flat(o, s) < 34)) spots.push(s); }
  Object.assign(r, { phase: 'play', gate: null, clock: Math.max(65, 110 - r.crossed * 4), realm: U.realm, quick: U.foe || 1, soft: U.soft || 1, wave: Math.min(8, r.crossed), feed: 5, shards: spots.map(s => ({ x: r2(s.x), y: U.up || 1.6, z: r2(s.z), got: 0 })) });
  for (const p of r.players.values()) p.safeUntil = r.time + 5; r.all({ t: 'warp', to: r.u, at: [HOME.x, 0, HOME.z], fell: fell ? 1 : 0 });
}
const jump = {
  start(r) { Object.assign(r, { u: 0, crossed: 0, lives: 3 }); land(r); },
  spawn: () => ({ x: HOME.x + (Math.random() - 0.5) * 8, y: 0, z: HOME.z + (Math.random() - 0.5) * 8 }),
  step(r, dt) {
    if (r.phase === 'over') { if ((r.timer -= dt) < 0) jump.start(r); return; }
    const live = r.alive(), U = UNIVERSES[r.u];
    if ((r.clock -= dt) < 0) { r.lives--; if (r.lives <= 0) { wipe(r); r.phase = 'over'; r.timer = 12; r.all({ t: 'jumpend', n: r.crossed }); } else { r.u = (r.u + 1) % UNIVERSES.length; land(r, true); } return; }
    if ((r.feed -= dt) < 0 && live.length) { r.feed = 1.3; const most = Math.min(15, (3 + r.players.size * 1.4 + r.crossed * 0.7) * (U.many || 1)); if (r.mobs.size < most) { const p = any(live); let s = null; for (let i = 0; i < 30 && !s; i++) { const q = streetSpot(Math.random), d = flat(q, p); if (d > 24 && d < 46) s = q; } if (s) { r.spawn(Math.random() < 0.3 ? 'lancer' : 'husk', s.x, s.z); if (U.thin) { const m = [...r.mobs.values()].at(-1); m.hp = m.max *= U.thin; } } } }
    for (const m of [...r.mobs.values()]) if (flat(m, live[0] || HOME) > 110) r.mobs.delete(m.id); else r.stepMob(m, dt);
  },
  take(r, p, i) {
    const s = r.shards?.[i]; if (r.phase !== 'play' || !s || s.got || p.hp <= 0 || flat(s, p) > 14 || Math.abs(s.y - p.y) > 14) return; s.got = 1; p.score += 30; const left = r.shards.filter(o => !o.got).length; r.all({ t: 'shard', i, by: p.id, left, p: [s.x, s.y, s.z] });
    if (!left) { let g = { x: 0, z: 0 }; for (let k = 0; k < 200; k++) { const q = streetSpot(Math.random), d = flat(q, p); g = q; if (d > 30 && d < 62) break; } r.gate = { x: r2(g.x), y: 0, z: r2(g.z) }; r.clock = Math.max(r.clock, 25); r.all({ t: 'gate', at: [r.gate.x, 0, r.gate.z] }); }
  },
  go(r, p) { if (r.phase !== 'play' || !r.gate || p.hp <= 0 || flat(p, r.gate) > 16) return; r.crossed++; r.u = (r.u + 1) % UNIVERSES.length; heal(r, 0.4); for (const q of r.players.values()) q.score += 100; land(r); },
  view: r => ({ u: r.u, n: r.crossed, v: r.lives, c: Math.max(0, Math.ceil(r.clock)), over: r.phase === 'over' ? Math.ceil(r.timer) : 0, s: r.shards.map(o => [o.x, o.y, o.z, o.got]), gate: r.gate ? [r.gate.x, 0, r.gate.z] : 0 }),
};

export const RULES = { stars, war, jump, ink, epic };
