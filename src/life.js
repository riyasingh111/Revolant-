// City life: money, shops, tasks between fights, worlds that change, secret missions, villains who switch sides,
// and one friend who might not be a friend. Rules only: rooms.js runs this on the server and in solo play alike.
import { DUEL_HP } from './duel.js';
import { collide, groundAt, streetSpot, HEROES, LIFE } from './shared.js';

const r2 = v => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), any = a => a[Math.floor(Math.random() * a.length)], dice = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = dice(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const SHOPS = [{ x: 9.6, z: 14, yaw: -Math.PI / 2, who: 'nan', n: 'Nan\'s Kitchen' }, { x: -9.6, z: -74, yaw: Math.PI / 2, who: 'pip', n: 'Pip\'s Gadgets' }, { x: 129.6, z: 46, yaw: -Math.PI / 2, who: 'pip', n: 'Pip, Unsupervised' }, { x: -129.6, z: 46, yaw: Math.PI / 2, who: 'nan', n: 'Nan\'s Other Kitchen' }];
export const GOODS = {
  soup: { of: 'Health', n: 'Nan\'s soup', p: 40, max: 0, d: 'Full health, right now' },
  heart: { of: 'Health', n: 'Second breakfast', p: 160, max: 3, d: '20% more health, for good' },
  spare: { of: 'Health', n: 'Second wind', p: 140, max: 1, d: 'Once, you do not fall. Buy it again after' },
  twin: { of: 'Guns', n: 'Twin barrels', p: 260, max: 1, d: 'Two bolts at once, half as much damage again' },
  quick: { of: 'Guns', n: 'Itchy trigger', p: 240, max: 1, d: 'Shoot a third faster' },
  boom: { of: 'Guns', n: 'Rude bullets', p: 340, max: 1, d: 'Every sixth shot explodes' },
  drone: { of: 'Gadgets', n: 'Gary the drone', p: 420, max: 1, d: 'Follows you, shoots, has opinions' },
  boots: { of: 'Gadgets', n: 'Moon boots', p: 180, max: 1, d: 'A third jump in the air' },
  magnet: { of: 'Gadgets', n: 'Coin magnet', p: 200, max: 1, d: 'A quarter more money for everything' },
  cool: { of: 'Powers', n: 'Cold brew', p: 280, max: 2, d: 'Q and E come back faster' },
  star: { of: 'Powers', n: 'Lucky star', p: 120, max: 3, d: 'Finishes one job or task for you' },
  ult: { of: 'Powers', n: 'Drama lessons', p: 300, max: 2, d: 'Your big power fills faster' },
};
export const priceOf = (k, have = 0) => Math.round(GOODS[k].p * (1 + 0.6 * (GOODS[k].max > 1 ? have : 0)) / 10) * 10;
// What the city is like until the next change. g gravity, sp your speed, foe enemy speed, cool how fast powers return, pay money.
export const TWISTS = [
  { n: 'An ordinary evening', line: 'Suspicious.' },
  { n: 'Moon Night', line: 'Gravity has gone home early.', g: 0.38, realm: 6 },
  { n: 'Rush Hour', line: 'Everybody is late. Including the villains.', sp: 1.4, foe: 1.25 },
  { n: 'Payday', line: 'Everything pays double. Try to look employed.', pay: 2 },
  { n: 'Power Surge', line: 'Your powers come back in no time.', cool: 2.4, realm: 7 },
  { n: 'Black and White', line: 'Somebody forgot to pay the colour bill.', gray: 0.85, foe: 0.8, realm: 3 },
  { n: 'Lazy Sunday', line: 'The villains are awake. Technically.', foe: 0.6, realm: 4 },
];
export const TASKS = ['drive', 'parcels', 'hold', 'chase', 'race', 'chore', 'rescue'], STORIES = 3, COUNT = { chore: 4 }; // stories for each, in gossip.js
export const LOVES = ['wren', 'idris', 'mika'], CHORE = ['cow', 'washing', 'rubbish', 'hens'];
export const PAY = { husk: 6, lancer: 9, warden: 120, rival: 150, copycat: 120, dart: 8, gunship: 25, mother: 250, wave: 40, task: 110, secret: 90, traitor: 200 };

let nextId = 5e6;
export class Life {
  constructor(r) { this.r = r; this.task = null; this.twist = 0; this.due = false; this.deck = []; this.worlds = []; this.told = {}; this.tr = null; }
  get shops() { return !this.r.game && !this.r.cup && !this.r.quest; }
  get free() { return this.shops && !this.r.lock && !this.r.versus; } // the open city, alone or together
  tell(p, m) { if (p.ws.readyState === 1) p.ws.send(JSON.stringify(m)); }

  // ---------- Money ----------
  arrive(p, m) {
    const mine = !this.r.versus && m.purse && typeof m.purse === 'object' ? m.purse : {}, n = v => (Number.isFinite(v) ? v : 0); p.cash = Math.max(0, Math.min(9999, Math.floor(n(mine.cash)))); p.gear = {};
    for (const k in GOODS) if (GOODS[k].max) { const v = Math.max(0, Math.min(GOODS[k].max, Math.floor(n(mine.gear?.[k])))); if (v) p.gear[k] = v; }
    if (!this.r.versus && !m.purse) p.gear.star = 1; // everybody starts with one
    p.agentN = Math.max(0, Math.min(999, Math.floor(n(mine.agent)))); p.agent = null; p.agentT = this.r.time + 25; p.momT = this.r.time + 6; p.love = LOVES.includes(m.love) ? m.love : ''; p.rel = p.love ? (m.dating ? 'love' : 'crush') : ''; p.passT = this.r.time + 40; this.fit(p); p.hp = p.max;
  }
  fit(p) { p.max = this.r.versus ? DUEL_HP : Math.round(HEROES[p.hero].hp * LIFE * (1 + 0.2 * (p.gear.heart || 0))); }
  gear(p, got) { this.tell(p, { t: 'gear', gear: p.gear, cash: p.cash, max: p.max, got }); }
  pay(p, n, why = '') { if (n > 0) n = Math.round(n * (p.gear?.magnet ? 1.25 : 1) * (TWISTS[this.twist].pay || 1)); p.cash = Math.max(0, Math.min(9999, (p.cash || 0) + n)); this.tell(p, { t: 'cash', n: p.cash, d: n, why }); }
  buy(p, k) {
    const q = this.r.quest; if (!Object.hasOwn(GOODS, k) || p.hp <= 0 || !(q ? q.s !== 'play' : this.shops && SHOPS.some(s => flat(s, p) < 8))) return; const have = p.gear[k] || 0, cost = priceOf(k, have); if (p.cash < cost || (GOODS[k].max && have >= GOODS[k].max)) return this.gear(p);
    p.cash -= cost; if (k === 'soup') p.hp = p.max; else p.gear[k] = have + 1; if (k === 'heart') { const was = p.max; this.fit(p); p.hp += p.max - was; } this.gear(p, k);
  }
  // A lucky star finishes the crew's task, or (job) one of your own small jobs, which only your browser counts.
  star(p, job) { if (!p.gear.star || p.hp <= 0 || (!job && !this.task)) return; if (--p.gear.star < 1) delete p.gear.star; this.gear(p, 'star'); if (!job) this.finish(true); }
  spared(p) { if (!p.gear?.spare) return false; delete p.gear.spare; p.hp = Math.round(p.max / 2); p.safeUntil = this.r.time + 2.5; this.gear(p, 'spared'); return true; }
  killed(p, m) { this.pay(p, PAY[m.kind] || 5); }

  // ---------- Tasks between fights ----------
  spot(from, min, max) { let s = streetSpot(Math.random), best = s, off = 1e9; for (let i = 0; i < 300; i++) { const d = flat(s, from), miss = d < min ? min - d : d > max ? d - max : 0; if (miss < off) { off = miss; best = s; } if (!miss) break; s = streetSpot(Math.random); } return { x: r2(best.x), z: r2(best.z) }; }
  begin(k) {
    const r = this.r, p = any(r.alive()); this.due = false; if (!p) return; if (!this.deck.length) this.deck = shuffle([...TASKS, 'chore']); k ||= this.deck.pop(); const many = COUNT[k] || STORIES, v = this.told[k] = ((this.told[k] ?? dice(many)) + 1) % many, T = this.task = { k, v, t: 75, got: 0, need: 1, pts: [], car: -1, mob: 0, feed: 2 };
    if (k === 'drive') { const a = this.spot(p, 22, 48); T.pts = [a, this.spot(a, 120, 210)]; T.need = 2; T.t = 110; }
    if (k === 'parcels') { T.need = 4; for (let i = 0; i < 4; i++) { let s; for (let j = 0; j < 12; j++) { s = this.spot(p, 26, 90); if (T.pts.every(q => flat(q, s) > 24)) break; } T.pts.push(s); } }
    if (k === 'hold') { T.pts = [this.spot(p, 26, 60)]; T.need = 100; T.t = 90; }
    if (k === 'chase') { const s = this.spot(p, 20, 34); r.spawn('husk', s.x, s.z); const m = [...r.mobs.values()].at(-1); m.hp = m.max = 150 + 60 * r.players.size; m.run = true; T.mob = m.id; T.t = 70; }
    if (k === 'race') { let s = p; T.need = 6; for (let i = 0; i < 6; i++) T.pts.push(s = this.spot(s, 38, 66)); T.t = 80; }
    if (k === 'chore') {
      T.t = 100; T.kind = CHORE[v]; T.x = { hero: p.hero }; T.wait = 0; T.pass = 11; T.for = p.id;
      if (T.kind === 'cow') { const a = this.spot(p, 18, 40), b = this.spot(a, 34, 66); T.pts = [a, b, this.spot(b, 26, 50)]; T.need = 3; }
      else if (T.kind === 'rubbish') { const a = this.spot(p, 18, 40), b = this.spot(a, 28, 50); T.pts = [a, b, this.spot(b, 28, 50)]; T.need = 3; }
      else if (T.kind === 'hens') { const a = this.spot(p, 16, 30); T.need = 4; for (let i = 0; i < 4; i++) { const h = { x: a.x + (i % 2 ? 3 : -3), z: a.z + (i > 1 ? 3 : -3), dir: i * 1.6 }; collide(r.city, h, 0.4); T.pts.push(h); } }
      else { T.need = 4; for (let i = 0; i < 4; i++) { let s; for (let j = 0; j < 12; j++) { s = this.spot(p, 18, 64); if (T.pts.every(q => flat(q, s) > 15)) break; } T.pts.push(s); } }
    }
    if (k === 'rescue') { // a villain runs off with somebody you know
      const s = this.spot(p, 18, 30); T.x = { who: p.love || 'pip', rel: p.rel || 'friend', of: p.name }; T.need = 2; T.t = 95; r.spawn('husk', s.x, s.z); const m = [...r.mobs.values()].at(-1); m.hp = m.max = 150 + 60 * r.players.size; m.run = true; T.mob = m.id; for (let i = 0; i < 2 + r.players.size; i++) r.later(2.5 + i * 0.6, () => { if (this.task === T && !T.got) r.spawn(i % 3 ? 'husk' : 'lancer', s.x + i * 2 - 2, s.z + (i % 2) * 3); });
    }
    r.phase = 'task'; r.all({ t: 'task', s: 'go', k, v, ...T.x });
  }
  stepTask(dt) {
    const r = this.r, T = this.task, live = r.alive(); if (!r.players.size) return; T.t -= dt;
    if (T.k === 'drive') {
      if (!T.got) { const c = r.cars.find(c => c.driver && flat(c, T.pts[0]) < 10); if (c) { T.got = 1; T.car = c.id; r.all({ t: 'task', s: 'on', k: T.k, v: T.v }); } }
      else { const c = r.cars[T.car]; if (c && flat(c, T.pts[1]) < 12) T.got = 2; }
    } else if (T.k === 'parcels') T.pts.forEach(s => { if (!s.done && live.some(p => flat(p, s) < 3.4 && p.y < 5)) { s.done = 1; T.got++; r.all({ t: 'task', s: 'on', k: T.k, v: T.v, left: T.need - T.got, at: [s.x, s.z] }); } });
    else if (T.k === 'race') { const s = T.pts[T.got]; if (s && live.some(p => flat(p, s) < 9)) { T.got++; if (T.got < T.need) r.all({ t: 'task', s: 'on', k: T.k, v: T.v, left: T.need - T.got, at: [s.x, s.z] }); } }
    else if (T.k === 'hold') {
      const s = T.pts[0], here = live.filter(p => flat(p, s) < 13 && p.y < 14).length; if (here) T.got = Math.min(100, T.got + dt * 2.7 * (1 + 0.15 * (here - 1))); if ((T.feed -= dt) < 0) { T.feed = 3.2; if (r.foes() < 4 + r.players.size * 2) { const a = Math.random() * 6.28, q = 24 + Math.random() * 10; r.spawn(Math.random() < 0.3 ? 'lancer' : 'husk', s.x + Math.cos(a) * q, s.z + Math.sin(a) * q); } }
    } else if (T.k === 'chase' && !r.mobs.has(T.mob)) T.got = 1;
    else if (T.k === 'chore') this.stepChore(T, live, dt);
    else if (T.k === 'rescue') {
      if (!T.got) { const m = r.mobs.get(T.mob); if (m) T.last = { x: r2(m.x), z: r2(m.z) }; else { T.got = 1; T.pts = [T.last]; T.t = Math.max(T.t, 25); r.all({ t: 'task', s: 'on', k: T.k, v: T.v, at: [T.last.x, T.last.z], ...T.x }); } }
      else if (live.some(p => flat(p, T.pts[0]) < 3.4 && p.y < 5)) T.got = 2;
    }
    if (T.got >= T.need) this.finish(true); else if (T.t <= 0) this.finish(false);
  }
  stepChore(T, live, dt) {
    const r = this.r, on = (s, by) => r.all({ t: 'task', s: 'on', k: T.k, v: T.v, left: T.need - T.got, at: [r2(s.x), r2(s.z)], by: by.id, got: T.got, ...T.x }); if (T.pass > 0 && (T.pass -= dt) <= 0) { const p = r.players.get(T.for); if (p) this.pass(p, 'chore'); }
    if (T.kind === 'cow' || T.kind === 'rubbish') { const s = T.pts[T.got], by = s && live.find(p => flat(p, s) < 4 && p.y < 5); T.wait = by ? T.wait + dt : 0; if (T.wait > 0.7) { T.wait = 0; T.got++; on(s, by); } return; }
    T.pts.forEach((s, i) => {
      if (s.done) return; const by = live.find(p => flat(p, s) < (T.kind === 'hens' ? 2.4 : 3.4) && p.y < 4); if (by) { s.done = 1; T.got++; on(s, by); return; } if (T.kind !== 'hens') return;
      const p = [...live].sort((a, b) => flat(a, s) - flat(b, s))[0], d = p ? flat(p, s) : 99, run = d < 9; s.run = run ? 1 : 0; if (run) { const w = Math.atan2(s.x - p.x, s.z - p.z) + Math.sin(r.time * 3 + i * 2) * 0.9; s.dir += Math.atan2(Math.sin(w - s.dir), Math.cos(w - s.dir)) * Math.min(1, dt * 7); } else s.dir += Math.sin(r.time * 0.8 + i * 2) * dt * 1.6; // a frightened hen zigzags, so she can be cut off
      const v = run ? 7.6 : 1.1; s.x = Math.max(-232, Math.min(232, s.x + Math.sin(s.dir) * v * dt)); s.z = Math.max(-232, Math.min(232, s.z + Math.cos(s.dir) * v * dt)); if (collide(r.city, s, 0.4)) s.dir += 1.9;
    });
  }
  finish(won) {
    const r = this.r, T = this.task; this.task = null; r.phase = 'calm'; r.timer = 11; for (const m of [...r.mobs.values()]) if (m.kind !== 'ally') { r.mobs.delete(m.id); r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); }
    r.all({ t: 'task', s: won ? 'won' : 'lost', k: T.k, v: T.v, ...T.x }); if (won) for (const p of r.players.values()) { p.score += 60; this.pay(p, PAY.task, T.k === 'chore' ? 'Pocket money' : 'Task done'); } r.later(4.5, () => this.turn());
  }
  turn() { // the city slips into another one
    const r = this.r; if (!this.free) return; if (!this.worlds.length) this.worlds = shuffle(TWISTS.map((_, i) => i).filter(i => i && i !== this.twist)); this.twist = this.worlds.pop(); const w = TWISTS[this.twist]; r.quick = w.foe || 1; r.realm = w.realm ?? any([0, 1, 2, 3, 5].filter(k => k !== r.realm)); r.all({ t: 'turn', realm: r.realm, w: this.twist });
  }

  // ---------- Villains who have had enough ----------
  waver() { const r = this.r; if (!this.free || [...r.mobs.values()].some(m => m.waver)) return; const list = [...r.mobs.values()].filter(m => m.kind === 'husk' || m.kind === 'lancer'); if (list.length) any(list).waver = true; }
  // True when the blow does not count: he has already put his hands up.
  soft(m, d) { if (m.yield) return true; if (!m.waver || m.hp - d > m.max * 0.45) return false; m.hp = Math.max(1, Math.min(m.hp, m.max * 0.45)); m.yield = this.r.time + 13; m.vx = m.vz = 0; this.r.all({ t: 'quip', id: m.id, k: 'yield', n: dice(99) }); return true; }
  kneel(m) { m.vx = m.vz = 0; m.y = groundAt(this.r.city, m.x, m.z, m.y); if (this.r.time > m.yield) { this.r.all({ t: 'quip', id: m.id, k: 'off', n: dice(99) }); this.r.mobs.delete(m.id); } }
  recruit(p, id) {
    const r = this.r, m = r.mobs.get(id); if (!m?.yield || p.hp <= 0 || flat(p, m) > 5.5) return; r.mobs.delete(id); const old = [...r.mobs.values()].filter(o => o.pal); if (old.length > 1) this.part(old[0], 'bye');
    const n = { id: nextId++, kind: 'ally', pal: p.id, x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0, yaw: m.yaw, hp: 100, max: 100, cd: 1, side: any([-1, 1]), until: r.time + 80 + Math.random() * 70, turns: Math.random() < 0.3 }; r.mobs.set(n.id, n); r.all({ t: 'quip', id: n.id, k: 'join', n: dice(99), by: p.id }); this.pay(p, 30, 'New friend');
  }
  part(m, k) { this.r.all({ t: 'quip', id: m.id, k, n: dice(99), at: [r2(m.x), r2(m.y), r2(m.z)] }); this.r.mobs.delete(m.id); }
  friend(m, dt) {
    const r = this.r, p = r.players.get(m.pal) || r.alive()[0]; if (!p) return;
    if (r.time > m.until) { // everyone has a price
      this.part(m, m.turns ? 'betray' : 'bye'); if (m.turns) { r.spawn('husk', m.x, m.z); const o = [...r.mobs.values()].at(-1); o.hp = o.max = 130; } return;
    }
    let o = null, best = 24; for (const q of r.mobs.values()) if (q.kind !== 'ally' && !q.yield) { const d = flat(q, m); if (d < best) { best = d; o = q; } }
    const back = { x: p.x + Math.cos(p.yaw) * 2.6 * m.side, z: p.z - Math.sin(p.yaw) * 2.6 * m.side }, dx = back.x - m.x, dz = back.z - m.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d > 1.2 ? 20 : 0, d * 3); if (d > 55) { m.x = back.x; m.z = back.z; } else { m.x += dx / d * v * dt; m.z += dz / d * v * dt; }
    collide(r.city, m, 0.6); m.y = groundAt(r.city, m.x, m.z, Math.max(m.y, p.y)); const a = o || (d > 1.2 ? { x: m.x + dx, z: m.z + dz } : null); if (a) m.yaw = Math.atan2(m.x - a.x, m.z - a.z);
    if (o && (m.cd -= dt) < 0) { m.cd = 0.9; const fly = 0.12 + best / 60; r.all({ t: 'shot', id: m.id, to: [r2(o.x), r2(o.y + 1), r2(o.z)], fly: r2(fly) }); r.later(fly, () => { if (r.mobs.has(o.id) && r.players.has(p.id)) r.hitMob(p, o, 13, 0, 1, 0); }); }
  }
  // The courier with the bag: never stands still, never looks back.
  flee(m, dt) {
    const r = this.r, p = r.alive().sort((a, b) => flat(a, m) - flat(b, m))[0]; if (!m.to || flat(m, m.to) < 6 || (p && flat(p, m.to) < 16)) { const all = [[60, 0], [-60, 0], [0, 60], [0, -60]].map(([x, z]) => ({ x: Math.round(m.x / 60) * 60 + x, z: Math.round(m.z / 60) * 60 + z })).filter(s => Math.abs(s.x) < 230 && Math.abs(s.z) < 230); m.to = p ? all.sort((a, b) => flat(b, p) - flat(a, p))[dice(2)] || all[0] : all[0]; }
    const rx = Math.round(m.x / 60) * 60, rz = Math.round(m.z / 60) * 60, ns = Math.abs(m.x - rx) < 7, ew = Math.abs(m.z - rz) < 7, t = (ns && rx === m.to.x) || (ew && rz === m.to.z) ? m.to : ns && Math.abs(m.z - rz) > 2 ? { x: m.x, z: rz } : ew && Math.abs(m.x - rx) > 2 ? { x: rx, z: m.z } : m.to;
    const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, slow = r.fields.some(f => flat(f, m) < f.r) ? 0.15 : 1, v = 11.5 * slow, drag = Math.exp(-4 * dt); m.slow = slow < 1; m.vx *= drag; m.vz *= drag; m.x += (dx / d * v + m.vx) * dt; m.z += (dz / d * v + m.vz) * dt; m.yaw = Math.atan2(-dx, -dz); if (collide(r.city, m, 0.7)) m.to = null; m.y = 0;
  }

  // ---------- Mom ----------
  // Badly hurt by a villain, or just back on your feet: she arrives, tells you off, feeds you, and goes through the villains with a slipper.
  mom(p) {
    const r = this.r; if (!(this.shops || (r.quest?.s === 'play' && r.quest.n > 4 && r.quest.M.k !== 'dodge')) || r.versus || !p.gear || p.hp <= 0 || !(r.time > p.momT)) return false; p.momT = r.time + 80; p.safeUntil = Math.max(p.safeUntil, r.time + 4.5); this.scold = (this.scold ?? dice(500)) + 1;
    const say = (s, o) => r.all({ t: 'mom', s, id: p.id, n: this.scold, ...o }), here = () => r.players.has(p.id), near = () => [...r.mobs.values()].filter(m => m.kind !== 'ally' && !m.yield && !m.run && !m.slapped && flat(m, p) < 42).sort((a, b) => flat(a, p) - flat(b, p))[0]; say('in', { hero: p.hero });
    r.later(2.6, () => { if (!here()) return; say('bonk'); r.later(0.35, () => { if (p.hp > 0) p.hp = Math.max(p.hp, Math.round(p.max * 0.6)); }); });
    for (let i = 0; i < 5; i++) r.later(5.2 + i * 0.75, () => { const m = here() && near(); if (!m) return; m.slapped = true; say('slap', { m: m.id, i }); r.later(0.35, () => { if (here() && r.mobs.has(m.id)) { const d = flat(m, p) || 1; r.hitMob(p, m, 60, (m.x - p.x) / d * 26, 9, (m.z - p.z) / d * 26); } }); });
    r.later(9.4, () => { for (const m of r.mobs.values()) m.slapped = false; if (here()) say('bye'); }); if (Math.random() < 0.6) r.later(13.4, () => here() && this.pass(p, 'mom')); return true;
  }

  // ---------- Somebody walks past ----------
  // Your partner, or the person you would like to be your partner. Always at the worst moment.
  pass(p, why) {
    const r = this.r; if (!this.shops || r.versus || !p.love || p.hp <= 0 || !(r.time > p.passT) || (this.task?.k === 'rescue')) return false; p.passT = r.time + 85; this.seen = (this.seen ?? dice(300)) + 1; r.all({ t: 'pass', id: p.id, who: p.love, rel: p.rel, why, n: this.seen });
    if (p.rel === 'love') r.later(3.2, () => { if (r.players.has(p.id) && p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.35); }); return true; // a partner brings something hot to drink
  }

  // ---------- Secret missions: only you know ----------
  assign(p) {
    const r = this.r, foes = [...r.mobs.values()].filter(m => m.kind !== 'ally' && !m.yield && !m.run && m.kind !== 'warden'), k = any(r.phase === 'fight' && foes.length > 2 ? ['bug', 'bug', 'roof', 'stash'] : ['roof', 'stash']), a = p.agent = { k, got: 0, need: k === 'stash' ? 1 : 2.5 };
    if (k === 'bug') { const m = any(foes); a.id = m.id; } else if (k === 'stash') a.at = { ...this.spot(p, 40, 110), y: 0 };
    else { const c = r.city, ok = c.buildings.filter(b => b.h > 14 && b.h < 52 && flat(b, p) > 24 && flat(b, p) < 120 && groundAt(c, b.x, b.z, 200) === b.h); const b = any(ok); if (!b) { p.agent = null; return; } a.at = { x: r2(b.x), y: r2(b.h), z: r2(b.z) }; }
    this.tell(p, { t: 'secret', s: 'new', k, n: p.agentN, id: a.id, at: a.at && [a.at.x, a.at.y, a.at.z] });
  }
  stepSecret(p, dt) {
    const r = this.r, a = p.agent; if (!a) { if (r.time > p.agentT && p.hp > 0 && r.phase !== 'task') { p.agentT = r.time + 20; this.assign(p); } return; } if (p.hp <= 0) return; let near = false;
    if (a.k === 'bug') { const m = r.mobs.get(a.id); if (!m) { p.agent = null; p.agentT = r.time + 15; this.tell(p, { t: 'secret', s: 'gone' }); return; } near = flat(m, p) < 5 && Math.abs(m.y - p.y) < 4; }
    else if (a.k === 'roof') near = flat(a.at, p) < 6 && p.y > a.at.y - 1.5;
    else near = flat(a.at, p) < 3.4 && p.y < 5 && (r.players.size > 1 ? ![...r.players.values()].some(q => q !== p && flat(q, p) < 22) : ![...r.mobs.values()].some(m => m.kind !== 'ally' && flat(m, p) < 12));
    a.got = near ? a.got + dt : Math.max(0, a.got - dt); if (a.got < a.need) return; p.agent = null; p.agentN++; p.agentT = r.time + 45; p.score += 50; this.tell(p, { t: 'secret', s: 'done', k: a.k, n: p.agentN - 1 }); this.pay(p, PAY.secret, 'Secret mission');
  }

  // ---------- One of you works for the other side ----------
  betray() { this.tr = { who: 0, wait: 30, got: 0, need: 2, t: 0 }; }
  stepTraitor(dt) {
    const T = this.tr, r = this.r, n = r.players.size; if (!T.who) { if (n < 2) { T.wait = Math.max(T.wait, 20); return; } if ((T.wait -= dt) > 0) return; const list = [...r.players.values()].filter(p => p.id !== T.last || n === 2), p = any(list); Object.assign(T, { who: p.id, last: p.id, got: 0, need: Math.max(2, Math.min(4, n - 1)), t: 240 }); for (const q of r.players.values()) this.tell(q, { t: 'role', bad: q === p ? 1 : 0, need: T.need, s: T.t }); return; }
    T.t -= dt; if (!r.players.has(T.who)) this.verdict(true, 'ran'); else if (n < 2) { T.who = 0; T.wait = 25; } else if (T.t <= 0) this.verdict(true, 'time');
  }
  // A friend fell to a friend.
  felled(o, by) { const T = this.tr; if (!T?.who) return; if (by.id === T.who) { T.got++; this.tell(by, { t: 'role', bad: 1, need: T.need, got: T.got, s: Math.ceil(T.t) }); if (T.got >= T.need) this.verdict(false, 'won'); } else if (o.id === T.who) this.verdict(true, 'caught', by); else { this.pay(by, -100, 'Wrong friend'); this.r.all({ t: 'oops', a: by.id, b: o.id }); } }
  verdict(crew, how, by) { const T = this.tr, r = this.r, who = T.who; r.all({ t: 'verdict', who, name: r.players.get(who)?.name || '', crew: crew ? 1 : 0, how, by: by?.id || 0 }); T.who = 0; T.wait = 55; for (const p of r.players.values()) if ((p.id === who) !== crew) { this.pay(p, PAY.traitor, crew ? 'Traitor caught' : 'Perfect betrayal'); p.score += 100; } }

  step(dt) {
    if (this.tr) this.stepTraitor(dt); if (!this.free) return; const r = this.r; if (this.task) this.stepTask(dt); else if (this.due && r.phase === 'calm' && r.timer <= 8 && r.alive().length) this.begin();
    for (const p of r.players.values()) if (p.gear) { this.stepSecret(p, dt); if (p.love && r.time > p.passT + 25 && r.phase !== 'task') this.pass(p, 'idle'); }
  }
  view() { const T = this.task; return T ? { k: T.k, v: T.v, t: Math.max(0, Math.ceil(T.t)), got: Math.floor(T.got), need: T.need, x: T.x, p: T.pts.map(s => [r2(s.x), r2(s.z), s.done || 0, s.run]), c: T.car, m: T.mob } : undefined; }
}
