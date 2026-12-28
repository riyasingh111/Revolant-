// Rooms, enemies and damage. The server runs this for everyone; without a server the browser runs it for solo play.
import { makeCity, indexCity, collide, groundAt, streetSpot, HEROES, CREWS, LIFE, SPACE } from './shared.js';
import { RULES, FOES } from './games.js';
import { SEATS, seatAt } from './road.js';
import { Life, PAY } from './life.js';
import { Duel, DUEL_HP, BLOCK, BACK, toll } from './duel.js';
import { Quest, KINDS, EVENTS, allows, stepKind, guarded } from './missions.js';

const MAX_PLAYERS = 12, MAX_ROOMS = 150, KEEP = 5 * 60000, TICK = 1 / 15; // KEEP: how long an empty friends' city waits, in ms
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
const r2 = v => Math.round(v * 100) / 100;
const city = indexCity(makeCity());
const rooms = new Map();
let nextId = 1;

const MOBS = {
  husk: { hp: 55, speed: 7.5, rad: 0.7, dmg: 9, reach: 2.3, rate: 1.1, score: 10 },
  lancer: { hp: 42, speed: 5, rad: 0.7, dmg: 13, reach: 26, rate: 2.6, score: 15 },
  warden: { hp: 1400, speed: 4.2, rad: 2.6, dmg: 34, reach: 9, rate: 3.4, score: 250 },
  rival: { hp: 420, speed: 11.5, rad: 0.6, dmg: 11, reach: 24, rate: 1.1, score: 300 },
  ...FOES, ...KINDS,
};
const MELEE = { husk: 'a Husk', tiny: 'something very small', splitter: 'a Splitter', knight: 'a Knight' };

export class Room {
  constructor(code, kind, versus, game = '') {
    Object.assign(this, { code, kind, versus, players: new Map(), mobs: new Map(), wave: 0, phase: 'calm', timer: 9, rift: null, time: 0, delayed: [], fields: [], scores: [0, 0, 0, 0], realm: 0, realm0: 0, talk: new Map(), joke: Math.floor(Math.random() * 500) });
    this.cars = game === 'stars' ? [] : (RULES[game]?.cars?.() || city.cars).map(c => ({ ...c, driver: 0, riders: [] }));
    this.game = game; this.rules = RULES[game]; this.city = this.rules?.city || city; this.quick = this.soft = 1; this.life = new Life(this); this.duel = new Duel(this); this.bout = [0, 0]; this.rules?.start(this);
  }
  all(m, except) {
    const s = JSON.stringify(m);
    for (const p of this.players.values()) if (p.id !== except && p.ws.readyState === 1) p.ws.send(s);
  }
  later(t, fn) { this.delayed.push({ at: this.time + t, fn }); }
  // Everybody out. If it was the driver, whoever holds on longest slides behind the wheel.
  out(p) { for (const c of this.cars) { if (c.driver === p.id) c.driver = c.riders.shift() || 0; else if (c.riders.includes(p.id)) c.riders = c.riders.filter(k => k !== p.id); } p.car = -1; }
  // People who share a car talk. Everyone hears the same joke.
  chat(dt) { for (const c of this.cars) { if (!c.driver || !c.riders.length) { this.talk.delete(c.id); continue; } const left = (this.talk.get(c.id) ?? 3) - dt; if (left > 0) { this.talk.set(c.id, left); continue; } this.talk.set(c.id, 11 + Math.random() * 5); this.all({ t: 'road', a: c.driver, b: c.riders[Math.floor(Math.random() * c.riders.length)], n: this.joke++ }); } }
  foes() { let n = 0; for (const m of this.mobs.values()) if (m.kind !== 'ally') n++; return n; }
  alive() { return [...this.players.values()].filter(p => p.hp > 0); }

  spawn(kind, x, z) {
    const id = nextId++, k = MOBS[kind];
    const p = { x, y: 0, z };
    collide(city, p, k.rad);
    const hp = kind === 'warden' ? k.hp * (0.7 + 0.45 * this.players.size) : k.hp * (1 + this.wave * 0.05);
    this.mobs.set(id, { id, kind, ...p, vx: 0, vy: 0, vz: 0, yaw: 0, hp, max: hp, cd: 1 + Math.random(), adds: 9, side: Math.random() < 0.5 ? 1 : -1 });
  }

  hurt(p, d, by) {
    if (p.lamp) { this.quest?.harm(d); return; }
    if (p.hp <= 0 || this.time < p.safeUntil) return;
    d *= this.soft; if (this.time < p.shieldUntil) d *= by.duel ? BLOCK : 0.25;
    p.hp -= d; p.lastHurt = this.time;
    this.all({ t: 'hurt', id: p.id, d: Math.round(d), by: by.id ?? 0 }); if (this.quest) this.quest.hits++;
    if (p.hp > 0 && p.hp < p.max * 0.35 && !by.ws) this.life.mom(p); if (p.hp > 0 || this.life.spared(p)) return;
    p.hp = 0; p.deaths++; if (p.car >= 0) { this.out(p); this.all({ t: 'cars', cars: this.cars }); }
    this.all({ t: 'down', id: p.id, by: by.name }); this.rules?.lost?.(this); this.quest?.fell(p); if (this.cup) this.fall();
    if (by.ws) {
      by.kills++; by.score += 100;
      if (this.versus && this.duel.on && !this.duel.over) { by.hp = Math.min(by.max, by.hp + (by.max - by.hp) * 0.5); if (++this.scores[by.crew] >= this.duel.goal) this.duel.won(by.crew); }
    }
  }

  hitMob(p, m, d, kx, ky, kz) {
    if (this.life.soft(m, d)) return; if (this.rules?.guard) { const n = this.rules.guard(this, p, m, d); if (n < d) this.all({ t: 'clank', id: m.id, by: p.id }); if (n <= 0) return; d = n; } m.hp -= d; m.aggro = p.id;
    const w = m.kind === 'warden' ? 0.08 : 1;
    m.vx += kx * w; m.vy += ky * w; m.vz += kz * w;
    this.all({ t: 'mhit', id: m.id, d: Math.round(d), by: p.id });
    if (m.hp <= 0) {
      this.mobs.delete(m.id);
      p.kills++; p.score += MOBS[m.kind].score; if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.06); // a takedown gives a little breath back
      this.all({ t: 'mdie', id: m.id, k: m.kind, by: p.id, p: [r2(m.x), r2(m.y), r2(m.z)] }); this.life.killed(p, m);
      if (m.kind === 'bomber') this.later(0.1, () => this.blast(m, p)); if (m.kind === 'splitter') for (const s of [-1, 1]) this.spawn('tiny', m.x + s * 0.9, m.z); this.quest?.down(m);
      this.rules?.down?.(this, m); if (m.kind === 'warden' && !this.game) for (const o of [...this.mobs.values()]) if (o.kind !== 'ally') { this.mobs.delete(o.id); this.all({ t: 'mdie', id: o.id, k: o.kind, by: p.id, p: [r2(o.x), r2(o.y), r2(o.z)] }); }
    }
  }

  // A bomber goes up: bad for you, worse for whoever stood next to him.
  blast(m, by) {
    this.all({ t: 'blast', at: [r2(m.x), r2(m.y), r2(m.z)] }); for (const p of this.alive()) if (Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z) < 4.4) this.hurt(p, MOBS.bomber.dmg, { name: 'a Bomber' }); if (this.quest?.lamp && Math.hypot(this.quest.lamp.x - m.x, this.quest.lamp.z - m.z) < 5) this.quest.harm(MOBS.bomber.dmg);
    by ||= this.alive()[0]; if (by) for (const o of [...this.mobs.values()]) { const x = o.x - m.x, z = o.z - m.z, d = Math.hypot(x, z) || 1; if (o.kind !== 'ally' && d < 6 && Math.abs(o.y - m.y) < 4) this.hitMob(by, o, o.max > 300 ? 70 : 140, x / d * 12, 7, z / d * 12); }
  }

  // Hero against hero: a share of the other one's full health, whoever they are.
  strike(me, o, how, d) { return toll(o.took ||= new Map(), me.id, how, d, this.time) / 100 * o.max; }
  // The cup is best of three. Same health, same numbers. Later rivals are quicker, never thicker.
  fall() { this.bout[1]++; const lost = this.bout[1] > 1; this.all({ t: 'bout', s: lost ? 'lost' : 'down', b: this.bout }); if (lost) this.bout = [0, 0]; }
  square() { for (const m of this.mobs.values()) if (m.kind === 'rival') { Object.assign(m, { x: 0, y: 0, z: 4, vx: 0, vy: 0, vz: 0, hp: m.max, ult: 9, rush: 3, cd: 1.5, casting: 0 }); m.took?.clear(); } this.delayed = []; this.fields = []; this.all({ t: 'bout', s: 'go', b: this.bout }); }

  // Skyline Cup: one rival hero who dashes, shoots, slashes and telegraphs an ultimate.
  stepRival(m, dt) {
    const p = (m.prey && this.alive().find(q => q.id === m.prey)) || this.alive()[0]; let mx = 0, mz = 0;
    const slow = this.fields.some(f => Math.hypot(f.x - m.x, f.z - m.z) < f.r) ? 0.35 : 1, sdt = dt * slow; m.slow = slow < 1;
    if (!p) { m.hp = Math.min(m.max, m.hp + m.max * dt * 0.25); m.ult = Math.max(m.ult, 3); }
    else {
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; m.yaw = Math.atan2(-dx, -dz);
      m.ult -= sdt; m.cd -= sdt; m.rush -= sdt; m.turn -= sdt; if (m.turn < 0) { m.turn = 1 + Math.random() * 1.6; m.side *= -1; if (m.y < 0.1 && Math.random() < 0.45) m.vy = 12; }
      if (m.casting > 0) { m.casting -= sdt; if (m.casting <= 0) { this.all({ t: 'rult', id: m.id, hero: m.hero, at: [r2(m.cx), 0, r2(m.cz)] }); for (const q of this.alive()) if (Math.hypot(q.x - m.cx, q.z - m.cz) < 10 && q.y < 5) this.hurt(q, q.max * 0.34, { name: m.alias || HEROES[m.hero].name }); } }
      else if (m.ult < 0) { m.ult = 13; m.casting = 1.5; m.cx = p.x; m.cz = p.z; this.all({ t: 'rwarn', id: m.id, hero: m.hero, at: [r2(p.x), 0, r2(p.z)] }); }
      else if (m.rush < 0) { mx = nx * 2.1; mz = nz * 2.1; if (d < 2.6) { m.rush = 3 + Math.random() * 1.5; if (Math.abs(p.y - m.y) < 2.5) { this.all({ t: 'swing', id: m.id }); this.hurt(p, p.max * 0.08, { name: m.alias || HEROES[m.hero].name }); } } else if (m.rush < -1.6) m.rush = 2.5; }
      else { const pull = d > 13 ? 1 : d < 7 ? -0.8 : 0; mx = nx * pull - nz * m.side * 0.8; mz = nz * pull + nx * m.side * 0.8;
        if (m.cd < 0 && d < 34) { m.cd = 0.95 - 0.07 * (this.rung || 0); const to = { x: p.x, y: p.y + 1, z: p.z }, fly = 0.22 + d / 70; this.all({ t: 'shot', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly }); this.later(fly, () => { for (const q of this.alive()) if (Math.hypot(q.x - to.x, q.y + 1 - to.y, q.z - to.z) < 1.5) this.hurt(q, q.max * 0.045, { name: m.alias || HEROES[m.hero].name }); }); } }
    }
    const drag = Math.exp(-5 * dt), v = MOBS.rival.speed * slow; m.vx *= drag; m.vz *= drag; m.x += (mx * v + m.vx * 0.5) * dt; m.z += (mz * v + m.vz * 0.5) * dt;
    if (collide(city, m, 0.6) && p && p.y > m.y + 2) m.vy = 13; const g = groundAt(city, m.x, m.z, m.y); m.vy -= 28 * dt; m.y += m.vy * dt; if (m.y <= g) { m.y = g; m.vy = 0; }
  }

  director(dt) {
    if (this.quest) { this.quest.tick(dt); return; }
    if (this.cup) { const live0 = [...this.players.values()][0];
      if (this.phase === 'calm' && (this.timer -= dt) <= 0) { this.phase = 'fight'; this.spawn('rival', 0, 4); const m = [...this.mobs.values()][0]; m.hero = this.cup; m.hp = m.max = live0?.max || DUEL_HP; m.ult = 9; m.rush = 3; m.turn = 1; }
      else if (this.phase === 'fight' && !this.mobs.size) { this.bout[0]++; if (this.bout[0] > 1) { this.phase = 'done'; this.all({ t: 'bout', s: 'won', b: this.bout }); this.all({ t: 'cupwin' }); } else { this.phase = 'calm'; this.timer = 4; if (live0?.hp > 0) live0.hp = live0.max; this.all({ t: 'bout', s: 'up', b: this.bout }); } }
      return;
    }
    if (this.versus && this.duel.step()) return;
    this.timer -= dt;
    const live = this.alive();
    if (this.phase === 'calm' && this.timer <= 0 && live.length) {
      const near = live[Math.floor(Math.random() * live.length)];
      let spot = streetSpot(Math.random);
      for (let i = 0; i < 40; i++) {
        const d = Math.hypot(spot.x - near.x, spot.z - near.z);
        if (d > 35 && d < 85) break;
        spot = streetSpot(Math.random);
      }
      this.wave++;
      this.rift = spot; this.phase = 'fight';
      const boss = this.wave % 3 === 0;
      if (!this.lock && !this.life.free) { const k = Math.floor((this.wave - 1) / 2); this.realm = k ? (this.realm0 + k) % 4 : this.realm0; }
      if (!this.deck?.length) this.deck = EVENTS.map((_, i) => i).sort(() => Math.random() - 0.5); const e = this.wave > 1 && !boss && !this.versus ? this.deck.pop() : -1, E = EVENTS[e];
      this.all({ t: 'wave', n: this.wave, boss, rift: spot, realm: this.realm, e });
      this.later(3, () => {
        const count = Math.min(22, Math.round((3 + this.wave * 1.6 + this.players.size * 1.6) * (E?.many || 1)));
        for (let i = 0; i < count; i++) this.later(i * 0.35, () => {
          const a = Math.random() * 6.28, q = 2 + Math.random() * 5;
          this.spawn(E ? E.mix[i % E.mix.length] : Math.random() < 0.3 ? 'lancer' : 'husk', spot.x + Math.cos(a) * q, spot.z + Math.sin(a) * q);
        });
        if (boss) this.spawn('warden', spot.x, spot.z);
        this.ready = this.time + count * 0.35 + 0.5; this.later(count * 0.35 + 1, () => this.life.waver());
      });
      this.ready = Infinity;
    } else if (this.phase === 'fight' && this.time > this.ready && !this.foes()) {
      this.phase = 'calm'; this.timer = 12; this.rift = null;
      for (const p of live) p.score += 50; for (const p of this.players.values()) this.life.pay(p, PAY.wave); this.life.due = this.life.free;
      this.all({ t: 'clear', n: this.wave });
    }
  }

  stepMob(m, dt) {
    const k = MOBS[m.kind];
    let t = null, best = 1e9;
    for (const p of this.players.values()) {
      if (p.hp <= 0) continue;
      const d = Math.hypot(p.x - m.x, p.z - m.z) + Math.abs(p.y - m.y) * 0.5 - (p.id === m.aggro ? 12 : 0);
      if (d < best) { best = d; t = p; }
    }
    if (this.quest?.lamp && best > 7) t = this.quest.lamp; let slow = 1;
    for (const f of this.fields) if (Math.hypot(f.x - m.x, f.z - m.z) < f.r) slow = m.kind === 'warden' ? 0.45 : 0.08;
    const sdt = dt * slow;
    m.slow = slow < 1; if (stepKind(this, m, t, sdt * this.quick, MOBS)) return;
    let mx = 0, mz = 0;
    if (t) {
      const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, dy = t.y - m.y;
      const face = Math.atan2(-dx, -dz); if (m.kind === 'knight') m.yaw += Math.max(-1.7 * sdt, Math.min(1.7 * sdt, Math.atan2(Math.sin(face - m.yaw), Math.cos(face - m.yaw)))); else m.yaw = face;
      const keep = m.kind === 'lancer' ? 15 : m.kind === 'warden' ? 5 : m.kind === 'jumper' ? 9 : 1.5, melee = MELEE[m.kind];
      if (m.kind === 'nurse') { const w = m.ward, q = w ? Math.hypot(w.x - m.x, w.z - m.z) || 1 : 0; if (d < 11) { mx = -dx / d; mz = -dz / d; } else if (q > 7) { mx = (w.x - m.x) / q; mz = (w.z - m.z) / q; } }
      else if (d > keep) { mx = dx / d; mz = dz / d; }
      else if (m.kind === 'lancer' && d < 9) { mx = -dx / d; mz = -dz / d; }
      const armed = melee || m.kind === 'lancer' || m.kind === 'warden'; if (armed) m.cd -= sdt;
      if (armed && m.cd <= 0 && d < k.reach && (!melee || Math.abs(dy) < 2.5) && (m.kind === 'warden' || this.time >= t.next)) {
        m.cd = k.rate; if (m.kind !== 'warden') t.next = this.time + Math.max(0.4, 0.85 - this.wave * 0.05); // a crowd takes turns, faster in later waves
        if (melee) { this.all({ t: 'swing', id: m.id }); this.later(0.28, () => { if (this.mobs.has(m.id) && t.hp > 0 && Math.hypot(t.x - m.x, t.z - m.z) < k.reach + 0.7 && Math.abs(t.y - m.y) < 2.5) this.hurt(t, k.dmg, { name: melee }); }); } // step back or jump and it misses
        else if (m.kind === 'lancer') {
          const to = { x: t.x, y: t.y + 1, z: t.z }, fly = 0.35 + d / 45;
          this.all({ t: 'shot', id: m.id, to: [r2(to.x), r2(to.y), r2(to.z)], fly });
          this.later(fly, () => { for (const p of this.alive()) if (Math.hypot(p.x - to.x, p.y + 1 - to.y, p.z - to.z) < 1.9) this.hurt(p, k.dmg, { name: 'a Lancer' }); if (t.lamp) this.hurt(t, k.dmg, {}); });
        } else {
          const at = { x: t.x, z: t.z, y: t.y };
          this.all({ t: 'slam', id: m.id, at: [r2(at.x), r2(at.y), r2(at.z)], r: 7.5, fly: 1.25 });
          this.later(1.25, () => { for (const p of this.alive()) if (Math.hypot(p.x - at.x, p.z - at.z) < 7.5 && Math.abs(p.y - at.y) < 3) this.hurt(p, k.dmg, { name: 'the Warden' }); });
        }
      }
      if (m.kind === 'warden' && (m.adds -= sdt) <= 0) {
        m.adds = 11;
        for (let i = 0; i < 3; i++) if (this.mobs.size < 24) this.spawn('husk', m.x + (Math.random() - 0.5) * 8, m.z + (Math.random() - 0.5) * 8);
      }
    }
    // Keep the pack from stacking up.
    for (const o of this.mobs.values()) if (o !== m) {
      const dx = m.x - o.x, dz = m.z - o.z, d2 = dx * dx + dz * dz;
      if (d2 < 2.6 && d2 > 1e-4) { mx += dx / d2 * 0.5; mz += dz / d2 * 0.5; }
    }
    if (m.dodge > 0) { m.dodge -= sdt; mx = m.tx; mz = m.tz; }
    const drag = Math.exp(-4 * dt);
    m.vx *= drag; m.vz *= drag;
    m.x += (mx * k.speed * this.quick * slow + m.vx) * dt;
    m.z += (mz * k.speed * this.quick * slow + m.vz) * dt;
    const hit = collide(city, m, k.rad);
    if (hit && t && t.y > m.y + 2 && Math.hypot(t.x - m.x, t.z - m.z) < 34 && m.kind !== 'warden') m.vy = 11; // climbs after you
    else if (hit && t && !(m.dodge > 0)) { // walk around the corner that gets closer to the target
      const along = hit.nx ? { x: 0, z: Math.sign(t.z - m.z) || m.side } : { x: Math.sign(t.x - m.x) || m.side, z: 0 };
      const open = hit.nx ? Math.abs(t.z - m.z) > 2 : Math.abs(t.x - m.x) > 2;
      m.tx = along.x * (open ? 1 : m.side); m.tz = along.z * (open ? 1 : m.side); m.dodge = open ? 0.25 : 2.2;
    }
    const g = groundAt(city, m.x, m.z, m.y);
    m.vy -= 26 * dt; m.y += m.vy * dt;
    if (m.y <= g) { m.y = g; m.vy = 0; }
    if (m.y > 130) m.vy = Math.min(m.vy, 0);
  }

  tick(dt) {
    if (this.paused) return; // solo only: a comic page or menu is open
    if (this.pen) dt *= 0.25; // solo only: time waits for the artist
    this.time += dt;
    const due = this.delayed.filter(d => d.at <= this.time);
    this.delayed = this.delayed.filter(d => d.at > this.time);
    for (const d of due) d.fn();
    this.fields = this.fields.filter(f => f.until > this.time); this.chat(dt);
    if (this.rules) this.rules.step(this, dt, MOBS);
    else { this.director(dt); for (const m of [...this.mobs.values()]) { if (m.yield) this.life.kneel(m); else if (m.kind === 'ally') this.life.friend(m, dt); else if (m.run) this.life.flee(m, dt); else if (m.kind === 'rival') this.stepRival(m, dt); else this.stepMob(m, dt); } }
    this.life.step(dt);
    for (const p of this.players.values()) {
      p.budget = Math.min(4000, p.budget + 900 * dt);
      if (p.hp > 0 && p.hp < p.max && this.time - p.lastHurt > 3.5) p.hp = Math.min(p.max, p.hp + p.max * 0.12 * dt);
      if (p.hp > 0 && (p.histT -= dt) <= 0) { p.histT = 0.5; p.hist.push(p.hp); if (p.hist.length > 7) p.hist.shift(); }
    }
    this.all({
      t: 'snap',
      p: [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), p.a, Math.ceil(p.hp), p.car, this.time < p.shieldUntil ? 1 : 0, p.arms]),
      m: [...this.mobs.values()].map(m => [m.id, m.kind[0], r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), Math.ceil(m.hp), Math.ceil(m.max), m.slow ? 1 : 0, m.hero, m.pitch === undefined ? undefined : r2(m.pitch), m.pal ? 3 : m.yield ? 2 : m.waver ? 1 : 0]),
      left: this.phase === 'fight' ? this.foes() : -1, c: this.life.view(),
      next: this.phase === 'calm' ? Math.max(0, Math.ceil(this.timer)) : 0,
      sc: this.versus ? this.scores : undefined, du: this.versus && this.duel.on ? this.duel.goal : undefined, g: this.rules?.view(this), q: this.quest?.view(),
    });
  }
  roster() {
    this.all({ t: 'roster', list: [...this.players.values()].map(p => ({ id: p.id, name: p.name, hero: p.hero, crew: p.crew, max: p.max, kills: p.kills, deaths: p.deaths, score: p.score, fit: p.fit, mic: p.mic })) });
  }
}

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do c = Array.from({ length: 5 }, () => abc[Math.floor(Math.random() * abc.length)]).join(''); while (rooms.has(c));
  return c;
}

function findRoom(m) {
  const game = Object.hasOwn(RULES, m.game) ? m.game : '';
  if (m.mode === 'join') {
    const code = text(m.code, 5).toUpperCase(), r = rooms.get(code);
    if (r || !m.back || !/^[A-Z2-9]{5}$/.test(code) || rooms.size >= MAX_ROOMS) return r;
    const again = new Room(code, 'friends', !!m.versus && !game, game); if (!game) again.realm = again.realm0 = Math.floor(num(m.realm, 0, 5)); if (m.traitor && game !== 'stars') again.life.betray(); if (Number.isFinite(m.quest) && !game && !m.versus && !m.traitor) again.quest = new Quest(again, m.quest); rooms.set(code, again); return again; // the server restarted under a match: friends meet again under the same code
  }
  if (m.mode === 'world') {
    for (const r of rooms.values()) if (r.kind === 'world' && r.game === game && (game || r.versus === !!m.versus) && r.players.size < MAX_PLAYERS) return r;
  }
  if (rooms.size >= MAX_ROOMS) return null;
  const kind = ['solo', 'world'].includes(m.mode) ? m.mode : 'friends';
  const r = new Room(newCode(), kind, kind !== 'solo' && !!m.versus && !game, game);
  if (kind !== 'world' && !game) r.realm = r.realm0 = Math.floor(num(m.realm, 0, 5));
  if (kind === 'solo' && !game) { // story chapters and cup rounds
    r.lock = !!m.lock; r.wave = Math.floor(num(m.wave0, 0, 8));
    if (Number.isFinite(m.quest)) r.quest = new Quest(r, m.quest);
    if (Object.hasOwn(HEROES, m.rival)) { r.cup = m.rival; r.rung = Math.floor(num(m.rung, 0, 6)); r.timer = 4; }
  }
  if (kind === 'friends' && !game && !r.versus && !m.traitor && Number.isFinite(m.quest)) r.quest = new Quest(r, m.quest);
  if (m.traitor && kind === 'friends' && !r.versus && game !== 'stars') r.life.betray();
  rooms.set(r.code, r);
  return r;
}

// Somebody joining mid-fight arrives down the street from the rift, not inside it.
function beside(f) {
  const road = v => Math.abs(v - Math.round(v / 60) * 60) < 5, in_ = v => Math.abs(v) < 235;
  return [[0, 24], [0, -24], [24, 0], [-24, 0]].map(([x, z]) => ({ x: f.x + x, z: f.z + z })).find(p => in_(p.x) && in_(p.z) && (road(p.x) || road(p.z))) || f;
}

// One player's line to the city. ws needs readyState and send(); the caller passes on what arrives.
export function connect(ws) {
  let room = null, me = null, msgs = 0;
  const refill = setInterval(() => { msgs = 0; }, 1000);
  const send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));

  const message = raw => {
    if (++msgs > 160) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (!me) {
      if (m.t !== 'join') return;
      const r = findRoom(m);
      if (!r) return send({ t: 'nojoin', why: m.mode === 'join' ? 'No city has that code. Check it with your friend.' : 'Every city is full right now. Try again in a few minutes.' });
      if (r.players.size >= (r.kind === 'solo' ? 1 : MAX_PLAYERS)) return send({ t: 'nojoin', why: 'That city is full.' });
      const hero = Object.hasOwn(HEROES, m.hero) ? m.hero : 'tidewire';
      let crew = Math.floor(num(m.crew, 0, CREWS.length - 1));
      if (r.versus) crew = r.kind === 'world' ? (n => (n[0] <= n[1] ? 0 : 1))(r.duel.sides()) : r.duel.crew(crew); // two friends who both picked Amber still get a fight
      const s = r.rules ? r.rules.spawn(r) : r.rift ? beside(r.rift) : { x: 0, z: 30 };
      room = r;
      me = { id: nextId++, ws, name: text(m.name, 16) || 'Rookie', hero, crew, max: r.versus ? DUEL_HP : HEROES[hero].hp * LIFE, hp: r.versus ? DUEL_HP : HEROES[hero].hp * LIFE, x: s.x, y: s.y || 0, z: s.z, yaw: 0, pitch: 0, a: 0, car: -1, arms: 0, kills: 0, deaths: 0, score: 0, shieldUntil: 0, safeUntil: r.time + (r.versus ? 4 : 6), lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000, cds: {}, fit: 0, mic: false };
      if (r.versus && r.duel.on) Object.assign(me, (({ x, z }) => ({ x, z }))(r.duel.spot(me))); r.life.arrive(me, m); r.players.set(me.id, me);
      send({ t: 'welcome', id: me.id, code: r.code, kind: r.kind, versus: r.versus, game: r.game, goal: r.duel.goal, max: me.max, cars: r.cars, wave: r.wave, rift: r.rift, realm: r.realm, at: [me.x, me.y, me.z], twist: r.life.twist, traitor: !!r.life.tr, quest: r.quest?.n }); r.life.gear(me);
      r.roster(); r.quest?.join(me);
      r.all({ t: 'note', s: me.name + ' entered Volthaven' }, me.id);
      return;
    }

    const cool = (k, sec) => { if (room.time < (me.cds[k] || 0)) return false; me.cds[k] = room.time + sec; return true; };
    switch (m.t) {
      case 'st': {
        if (me.hp <= 0 || !Array.isArray(m.p)) return;
        if (room.game === 'stars') { // ships also need a speed, so that enemies can aim ahead of them
          const now = performance.now(), gap = Math.max(0.03, (now - (me.seen || 0)) / 1000), v = me.pv ||= { x: 0, y: 0, z: 0 }, S = SPACE + 20;
          ['x', 'y', 'z'].forEach((c, i) => { const n = num(m.p[i], -S, S); v[c] += (gap > 0.5 ? -v[c] : Math.max(-110, Math.min(110, (n - me[c]) / gap)) - v[c]) * 0.35; me[c] = n; }); me.seen = now;
        } else { me.x = num(m.p[0], -250, 250); me.y = num(m.p[1], 0, 160); me.z = num(m.p[2], -250, 250); }
        me.yaw = num(m.y, -1e4, 1e4); me.pitch = num(m.h, -2, 2); me.a = num(m.a, 0, 255) | 0;
        me.arms = Array.isArray(m.r) && m.r.length === 12 ? m.r.map(v => r2(num(v, -1, 1))) : 0;
        const c = room.cars[me.car];
        if (c && c.driver === me.id) { c.x = me.x; c.z = me.z; c.yaw = me.yaw; } else if (c) Object.assign(me, seatAt(c, c.riders.indexOf(me.id)));
        return;
      }
      case 'hit': {
        if (me.hp <= 0) return;
        const d = num(m.d, 0, 160);
        if (d <= 0 || me.budget < d) return;
        const k = Array.isArray(m.k) ? m.k.map(v => num(v, -40, 40)) : [0, 0, 0];
        const o = m.w === 'p' ? room.players.get(m.id) : room.mobs.get(m.id);
        if (!o || o === me || o.kind === 'ally' || Math.hypot(o.x - me.x, o.z - me.z) > (room.game === 'stars' ? 460 : 130)) return;
        me.budget -= d; const how = text(m.a, 12); if (room.versus) me.safeUntil = Math.min(me.safeUntil, room.time); // the shield of a fresh start ends when you attack
        if (m.w === 'p') {
          const sly = room.life.tr?.who; if (sly && o.hp > 0 && room.time >= o.safeUntil) { room.hurt(o, room.strike(me, o, how, d), { duel: 1, name: me.id === sly ? 'somebody you trust' : me.name }); if (o.hp <= 0) room.life.felled(o, me); if (o.ws.readyState === 1) o.ws.send(JSON.stringify({ t: 'push', k })); return; }
          if (!room.versus || o.crew === me.crew || o.hp <= 0 || room.time < o.safeUntil) return;
          me.duel = 1; room.hurt(o, room.strike(me, o, how, d) * room.duel.edge(me, o), me);
          if (o.ws.readyState === 1) o.ws.send(JSON.stringify({ t: 'push', k }));
        } else if (room.quest && (!allows(room.quest.M.arms, how) || room.quest.s !== 'play')) return;
        else if (guarded(o, me, how)) { room.all({ t: 'clank', id: o.id, by: me.id }); room.hitMob(me, o, d * 0.1, 0, 0, 0); }
        else room.hitMob(me, o, o.kind === 'rival' ? room.strike(me, o, how, d) : d, k[0] || 0, k[1] || 0, k[2] || 0);
        return;
      }
      case 'fx': {
        if (me.hp <= 0) return;
        if (m.k === 'bulwark' && cool('bulwark', 9)) me.shieldUntil = room.time + 4;
        if (m.k === 'rewind' && cool('rewind', 9)) me.hp = Math.max(me.hp, Math.min(me.hist[0] || me.hp, room.versus || room.cup ? me.hp + me.max * BACK / 100 : 1e9));
        if (m.k === 'stasis' && cool('stasis', 12) && Array.isArray(m.o)) room.fields.push({ x: num(m.o[0], -250, 250), z: num(m.o[2], -250, 250), r: 18, until: room.time + 5 });
        const vec = v => (Array.isArray(v) ? v.slice(0, 3).map(x => r2(num(x, -600, 600))) : undefined);
        room.all({ t: 'fx', id: me.id, k: text(m.k, 12), o: vec(m.o), d: vec(m.d), n: num(m.n, 0, 9) }, me.id);
        return;
      }
      case 'car': {
        const c = room.cars[m.id | 0];
        room.out(me);
        if (m.id >= 0 && c && me.hp > 0 && Math.hypot(c.x - me.x, c.z - me.z) < 9) { const d = room.players.get(c.driver); if (!d) { c.driver = me.id; me.car = c.id; } else if (c.riders.length < SEATS.length && (!room.versus || d.crew === me.crew)) { c.riders.push(me.id); me.car = c.id; } }
        room.all({ t: 'cars', cars: room.cars });
        return;
      }
      case 'respawn': {
        if (me.hp > 0 || !cool('respawn', 2)) return;
        const s = room.rules ? room.rules.spawn(room) : room.versus ? room.duel.spot(me) : room.cup ? { x: 0, z: 30 } : room.quest ? room.quest.spot(me) : streetSpot(Math.random);
        Object.assign(me, { hp: me.max, x: s.x, y: s.y || 0, z: s.z, safeUntil: room.time + (room.versus ? 3 : 5), hist: [] });
        send({ t: 'spawn', at: [me.x, me.y, me.z], y: s.yaw }); if (room.cup) { room.square(); me.safeUntil = room.time + 2; } room.later(1.2, () => room.players.has(me.id) && room.life.mom(me));
        return;
      }
      case 'buy': room.life.buy(me, m.k); return;
      case 'quest': if (room.quest && Number.isFinite(m.n) && (room.quest.s !== 'play' || room.kind === 'solo') && cool('quest', 0.5)) { room.paused = false; room.quest.begin(m.n); } return; // the next mission, or this one again
      case 'perk': if (!room.versus && cool('perk', 3)) room.life.pay(me, 60, 'Level up'); return;

      case 'pal': room.life.recruit(me, m.id); return; // a hand for a villain who gave up
      case 'go': room.rules?.go?.(room, me); return; // through a gate
      case 'ink': room.rules?.ink?.(room, me, m); return; // a drawing
      case 'pen': if (room.kind === 'solo') room.pen = !!m.on; return;
      case 'take': room.rules?.take?.(room, me, m.i | 0); return; // a shard
      case 'revive': { // kneel beside a fallen friend to bring them back
        const o = room.players.get(m.id);
        if (!o || o === me || me.hp <= 0 || o.hp > 0 || (room.versus && o.crew !== me.crew) || Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z) > 5 || !cool('revive', 2)) return;
        Object.assign(o, { hp: Math.round(o.max / 2), safeUntil: room.time + 3, hist: [] }); me.score += 50;
        room.all({ t: 'revive', id: o.id, by: me.id, at: [o.x, o.y, o.z] });
        return;
      }
      case 'pause': {
        if (room.kind === 'solo') room.paused = !!m.on;
        return;
      }
      case 'hold': { // story scenes in solo play pause the next rift
        if (room.kind === 'solo' && room.phase === 'calm') room.timer = num(m.s, 0, 120);
        return;
      }
      case 'chat': {
        const s = text(m.s, 160);
        if (!s || !cool('chat', 0.4)) return;
        for (const p of room.players.values()) if ((!m.crew || p.crew === me.crew) && p.ws.readyState === 1) p.ws.send(JSON.stringify({ t: 'chat', id: me.id, name: me.name, crew: me.crew, only: !!m.crew, act: !!m.act, s }));
        return;
      }
      case 'me': {
        if (m.crew !== undefined && !(room.versus && room.kind === 'world')) { const want = Math.floor(num(m.crew, 0, CREWS.length - 1)); me.crew = room.versus ? room.duel.crew(want, me) : want; }
        if (Array.isArray(m.fit) && m.fit.length === 3) me.fit = m.fit.map(v => r2(num(v, 0.8, 1.25)));
        if (m.mic !== undefined) me.mic = !!m.mic;
        room.roster();
        return;
      }
      case 'sig': { // WebRTC voice handshake, passed only to someone in the same room
        const o = room.players.get(m.to);
        if (o && o.ws.readyState === 1) o.ws.send(JSON.stringify({ t: 'sig', from: me.id, d: m.d }));
      }
    }
  };

  const close = () => {
    clearInterval(refill);
    if (!me) return;
    const rode = me.car >= 0; room.out(me); room.players.delete(me.id); if (rode) room.all({ t: 'cars', cars: room.cars });
    room.all({ t: 'bye', id: me.id });
    room.all({ t: 'note', s: me.name + ' left the city' });
    room.roster();
    if (!room.players.size) { if (room.kind === 'friends') room.empty = performance.now(); else rooms.delete(room.code); } // phones drop the line when someone switches apps
  };
  return { message, close };
}

export function run() {
  let lastTick = performance.now();
  setInterval(() => { // timers can fire late, so use the time that really passed
    const now = performance.now(), dt = Math.min(0.2, (now - lastTick) / 1000);
    lastTick = now;
    for (const r of rooms.values()) { if (r.players.size) r.tick(dt); else if (now - r.empty > KEEP) rooms.delete(r.code); }
  }, TICK * 1000);
  setInterval(() => { for (const r of rooms.values()) r.roster(); }, 4000);
}
