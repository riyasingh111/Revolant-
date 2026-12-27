// Is every hero worth picking? Two equally good players, each with good and bad days, fight with the game's real powers and its real duel rules.
// node tools/duels.mjs [fights for each pair] [--old]    prints how often each hero (row) beats each other hero (column).
import * as THREE from 'three';
import { makePowers, KIT } from '../public/src/powers.js';
import { HEROES, LIFE, makeCity, indexCity, collide } from '../public/src/shared.js';
import { DUEL_HP, BLOCK, BACK, rule, toll, even } from '../public/src/duel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DT = 1 / 30, dice = Math.random, open = indexCity({ ...makeCity(), buildings: [] }); // an open crossing: no wall to help either side
const GROUND = { undertow: 10, maelstrom: 11, furnace: 13, landfall: 15, upheaval: 18, whitenight: 21, leviathan: 12, stasis: 18, slam: 7.5 };

const OLD = process.argv.includes('--old'); // the rules before 27 December 2026
class Clock { // the part of fx.js that keeps time; nothing is drawn
  constructor() { this.list = []; this.shake = 0; this.dummy = new THREE.Mesh(); this.stone = this.paper = this.paper2 = 0; }
  add(life, step, end) { this.list.push({ life, t: 0, step, end }); }
  after(t, fn) { this.add(t, () => { }, fn); }
  mesh(g, m, life, step) { const o = new THREE.Object3D(); o.material = { opacity: 1 }; this.list.push({ m: o, life, t: 0, step }); step(o, 0, 0); return o; }
  spark() { } burst() { } light() { } ring() { } boom() { } beam() { } bolt() { } warn() { } spike() { }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i]; o.t += dt; const f = Math.min(1, o.t / o.life), stop = o.step(o.m, f, dt); if (f >= 1 || stop) { this.list.splice(i, 1); o.end?.(); } } }
}

function fighter(hero, z, skill) { return { hero, pos: V(0, 0, z), vel: V(), hp: DUEL_HP, ult: 0, cd: { q: 1.5 + dice(), e: 2 + dice(), gun: 0, sword: 0 }, took: new Map(), side: dice() < 0.5 ? 1 : -1, turn: 0, hist: [], last: -9, shield: 0, fly: 0, slow: 0, flee: null, skill, dealt: {}, combo: 0, busy: 0 }; }

export function fight(h1, h2, o = {}) {
  const fx = new Clock(), day = () => 0.86 + dice() * 0.28, f = [fighter(h1, 14, day()), fighter(h2, -14, day())]; let t = 0;
  for (const a of f) {
    const b = a.foe = f[f[0] === a ? 1 : 0], body = () => ({ w: 'p', id: 1, x: b.pos.x, y: b.pos.y, z: b.pos.z, h: 1.9, rad: 0.55 });
    a.hit = (d, k, how) => { if (b.hp <= 0) return; let p = OLD ? d * 0.6 * LIFE / (HEROES[b.hero].hp * LIFE) * 100 : toll(b.took, 1, how, d, t) * even(a.hero, b.hero); if (t < b.shield) p *= OLD ? 0.25 : BLOCK; const r = rule(how); a.ult = Math.min(100, a.ult + Math.min(d * r.k, r.cap / 2) * 0.8 * (t < a.ulting ? 0.15 : 1)); b.ult = Math.min(100, b.ult + p * 0.4); b.hp -= p / 100 * DUEL_HP; b.last = t; a.dealt[how] = (a.dealt[how] || 0) + p; b.vel.add(V(Math.max(-40, Math.min(40, k[0])), k[1], Math.max(-40, Math.min(40, k[2])))); };
    a.P = makePowers({ fx, snd: { play() { } }, city: open, hear: () => 0,
      area: (p, r, d, k, how) => { const e = body(); if (Math.hypot(e.x - p.x, e.z - p.z) < r + e.rad && e.y < p.y + r && e.y + e.h > p.y - 2.5) a.hit(d, k(e), how); },
      segment: (p, q, r, d, how) => { const e = body(), x = q.x - p.x, z = q.z - p.z, L = x * x + z * z || 1, k = Math.max(0, Math.min(1, ((e.x - p.x) * x + (e.z - p.z) * z) / L)); if (Math.hypot(p.x + x * k - e.x, p.z + z * k - e.z) < r + e.rad && Math.abs(e.y + 0.95 - p.y) < 2.95) a.hit(d, [0, 4, 0], how); },
      nearTargets: (p, r) => { const e = body(); return Math.hypot(e.x - p.x, e.z - p.z) < r + e.rad && p.y > e.y - 0.3 && p.y < e.y + e.h + 0.5; },
      nextTarget: (p, r, used) => { const e = body(); return used.has(1) || Math.hypot(e.x - p.x, e.y + 0.95 - p.y, e.z - p.z) - e.rad > r ? null : e; } });
  }
  const cast = (a, slot) => {
    const b = a.foe, k = KIT[a.hero][slot], from = a.pos.clone().setY(a.pos.y + 1.3), lead = 0.25 + dice() * 0.25, aim = b.pos.clone().addScaledVector(b.vel, lead).add(V((dice() - 0.5) * 2.4, 0, (dice() - 0.5) * 2.4)), d = aim.clone().setY(b.pos.y + 1).sub(from).normalize(), flat = d.clone().setY(0).normalize(), c = '#ffffff';
    if (slot === 'r') { a.ult = 0; a.ulting = t + 6; } else a.cd[slot] = HEROES[a.hero][slot].cd; let o_ = a.pos.clone(), dir = d, extra;
    if (['undertow', 'maelstrom', 'furnace', 'landfall'].includes(k)) o_ = aim.clone().setY(0);
    else if (k === 'comet') o_ = from; else if (k === 'lantern') { o_ = from; dir = dice() < 0.8 ? b.pos.clone().setY(b.pos.y + 1) : aim; }
    else if (k === 'updraft') { a.vel.set(flat.x * -9, 26, flat.z * -9); }
    else if (k === 'foldbear') { a.vel.x = flat.x * 15; a.vel.z = flat.z * 15; dir = flat; } else if (k === 'leviathan') { dir = flat; a.busy = 0; }
    else if (k === 'swarm') { o_ = from; dir = aim; extra = [{ get x() { return b.pos.x; }, get y() { return b.pos.y; }, get z() { return b.pos.z; }, h: 1.9 }]; }
    else if (k === 'afterimage') { dir = a.pos.clone().addScaledVector(flat, 14.2); a.pos.copy(dir); }
    else if (k === 'rewind') { const p = a.hist[0]; dir = a.pos.clone(); if (p) { a.pos.copy(p.pos); a.hp = Math.max(a.hp, Math.min(p.hp, a.hp + DUEL_HP * BACK / 100)); } }
    else if (k === 'slipstream') { const s = V(-flat.z * a.side, 0, flat.x * a.side); a.vel.copy(s).multiplyScalar(56); a.dash = 0.26; }
    else if (k === 'leap') { a.vel.set(flat.x * 15, 24, flat.z * 15); a.slam = true; } else if (k === 'wings' || k === 'foldheron') { a.fly = 4; a.vel.y = 9; } else if (k === 'bulwark') a.shield = t + 4;
    if (k === 'stasis' && a.pos.distanceTo(b.pos) < 18) b.slow = t + 1.8;
    a.P[k](o_, dir, true, c, extra);
    if (GROUND[k] && k !== 'slam') { const see = 0.3 + dice() * 0.35, at = o_.clone(); fx.after(see, () => { b.flee = { at, r: GROUND[k] + 3, until: t + (['maelstrom', 'landfall', 'furnace'].includes(k) ? 4.5 : 1) }; }); }
  };
  for (; t < 90 && f[0].hp > 0 && f[1].hp > 0; t += DT) {
    for (const a of (dice() < 0.5 ? f : [f[1], f[0]])) {
      const b = a.foe, x = b.pos.x - a.pos.x, z = b.pos.z - a.pos.z, L = Math.hypot(x, z) || 1, nx = x / L, nz = z / L, air = a.pos.y > 0.05, kit = KIT[a.hero];
      for (const k in a.cd) a.cd[k] -= DT; a.ult = Math.min(100, a.ult + 0.9 * DT); if (t - a.last > 3.5) a.hp = Math.min(DUEL_HP, a.hp + DUEL_HP * 0.12 * DT);
      a.histT = (a.histT || 0) - DT; if (a.histT < 0) { a.histT = 0.5; a.hist.push({ pos: a.pos.clone(), hp: a.hp }); if (a.hist.length > 7) a.hist.shift(); }
      // Everyone wants the distance their own kit likes, and everyone sidesteps.
      const like = { tidewire: 8, cinderjack: 11, lumoth: 14, basalt: 6, vex: 7, galewright: 12, manyfold: 6 }[a.hero]; if ((a.turn -= DT) < 0) { a.turn = 0.35 + dice() * 0.9; a.side *= dice() < 0.65 ? -1 : 1; if (!air && dice() < 0.3) a.vel.y = 11.5; }
      let mx = nx * Math.max(-1, Math.min(1, (L - like) / 4)) - nz * a.side, mz = nz * Math.max(-1, Math.min(1, (L - like) / 4)) + nx * a.side; if (a.slam) { mx = nx; mz = nz; } else if (a.flee && t < a.flee.until) { const dx = a.pos.x - a.flee.at.x, dz = a.pos.z - a.flee.at.z, q = Math.hypot(dx, dz) || 1; if (q < a.flee.r) { mx = dx / q; mz = dz / q; } }
      const m = Math.hypot(mx, mz) || 1, top = (a.fly > 0 ? 15 : 12) * (t < a.slow ? 0.35 : 1), g = 1 - Math.exp(-(air && a.fly <= 0 ? 3.2 : 11) * DT); a.dash = (a.dash || 0) - DT; if (a.dash <= 0) { a.vel.x += (mx / m * top - a.vel.x) * g; a.vel.z += (mz / m * top - a.vel.z) * g; }
      a.fly -= DT; if (a.fly > 0) a.vel.y += ((5 + Math.sin(t * 2) * 2 - a.pos.y) * 2 - a.vel.y) * 0.2; else a.vel.y -= 28 * DT; a.pos.addScaledVector(a.vel, DT); a.pos.x = Math.max(-60, Math.min(60, a.pos.x)); a.pos.z = Math.max(-60, Math.min(60, a.pos.z)); if (a.pos.y <= 0) { a.pos.y = 0; a.vel.y = 0; if (a.slam) { a.slam = false; a.P.slam(a.pos.clone(), null, true, '#fff'); } }
      if (t < 1) continue;
      // Hands: the sword when close, otherwise the gun. Fast and flying targets are harder to hit, for everybody.
      const sp = Math.hypot(b.vel.x, b.vel.z), hard = 0.52 - L * 0.007 - Math.min(20, sp) * 0.006 - (b.pos.y > 0.5 ? 0.06 : 0);
      if (L < 5.5 && a.cd.sword <= 0 && Math.abs(a.pos.y - b.pos.y) < 2 && a.fly <= 0) { a.cd.sword = 0.36; a.cd.gun = 0.3; a.combo = (a.combo + 1) % 3; if (dice() < 0.62 * a.skill) a.hit(a.combo ? 27 : 46, [nx * (a.combo ? 6 : 14), 2, nz * (a.combo ? 6 : 14)], 'sword'); }
      else if (a.cd.gun <= 0 && a.cd.sword <= 0) { a.cd.gun = 0.15; if (dice() < hard * a.skill) a.hit(dice() < 0.16 ? 19 : 12, [nx * 2, 0.5, nz * 2], 'gun'); }
      if (a.think > t) continue; a.think = t + 0.12 + dice() * 0.12;
      const near = { undertow: 26, comet: 24, swarm: 28, faultline: 15, afterimage: 12, lantern: 26, foldbear: 9.5 }[kit.q]; if (a.cd.q <= 0 && L < near && b.pos.y < (kit.q === 'foldbear' || kit.q === 'faultline' ? 3 : 9)) cast(a, 'q');
      else if (a.ult >= 100 && L < { maelstrom: 26, furnace: 26, whitenight: 15, upheaval: 13, stasis: 14, landfall: 26, leviathan: 13 }[kit.r]) cast(a, 'r');
      else if (a.cd.e <= 0) { const e = kit.e; if (e === 'leap' ? L > 6 && L < 16 : e === 'updraft' ? L < 6 : e === 'rewind' ? a.hp < DUEL_HP * 0.6 && a.hist[0] && a.hist[0].hp > a.hp + DUEL_HP * 0.12 : e === 'bulwark' ? t - a.last < 0.3 : e === 'slipstream' ? a.flee && t < a.flee.until || dice() < 0.1 : t - a.last < 0.5 && dice() < 0.4) cast(a, 'e'); }
    }
    fx.update(DT);
  }
  const win = f[0].hp > 0 === f[1].hp > 0 ? 0.5 : f[0].hp > 0 ? 1 : 0; return { win, t, dealt: f.map(a => a.dealt) };
}

export function table(n) {
  const H = Object.keys(HEROES), W = {}, T = [], D = {}; for (const a of H) { W[a] = {}; D[a] = {}; }
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { let w = 0; for (let k = 0; k < n; k++) { const r = fight(H[i], H[j]); w += r.win; T.push(r.t); [H[i], H[j]].forEach((h, q) => { for (const [d, v] of Object.entries(r.dealt[q])) D[h][d] = (D[h][d] || 0) + v / n / (H.length - 1); }); } W[H[i]][H[j]] = w / n; W[H[j]][H[i]] = 1 - w / n; }
  T.sort((a, b) => a - b); return { H, W, D, all: Object.fromEntries(H.map(h => [h, Object.values(W[h]).reduce((s, v) => s + v, 0) / (H.length - 1)])), mid: T[T.length >> 1], quick: T[Math.floor(T.length * 0.05)], long: T[Math.floor(T.length * 0.95)] };
}
if (process.argv[1]?.endsWith('duels.mjs')) {
  const n = +process.argv[2] || 60, r = table(n), p = v => (v === undefined ? '  - ' : String(Math.round(v * 100)).padStart(3) + ' ');
  console.log(' '.repeat(12) + r.H.map(h => h.slice(0, 3)).join(' ') + '  overall'); for (const h of r.H) console.log(h.padEnd(12) + r.H.map(g => p(r.W[h][g])).join('') + '  ' + p(r.all[h]) + '  ' + Object.entries(r.D[h]).map(([k, v]) => k + ' ' + Math.round(v)).join(', '));
  console.log(`a fight lasts ${r.mid.toFixed(1)} s (from ${r.quick.toFixed(1)} to ${r.long.toFixed(1)})`);
}
