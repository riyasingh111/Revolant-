// The missions: twenty-four short games, one after the other, each with its own rule and one clear goal.
// Rules only: rooms.js runs this on the server for friends, and in the browser for solo play.
import { collide, groundAt, rayCity, HEROES } from './shared.js';

const r2 = v => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), any = a => a[Math.floor(Math.random() * a.length)];

export const WORLDS = [
  { n: 'Volthaven', d: 'Learn the job', realm: 0, c: '#e9b45c' }, { n: 'The Aurora', d: 'Things that explode', realm: 1, c: '#7fe0c4' }, { n: 'The World\'s End', d: 'Do not touch the floor', realm: 2, c: '#ff7a4a' },
  { n: 'Moonfall', d: 'Gravity has left', realm: 6, c: '#b9c6ff' }, { n: 'Neon Rain', d: 'Everything is louder', realm: 7, c: '#ff6fd0' }, { n: 'Two Skies', d: 'All of it at once', realm: 5, c: '#8fd0ff' },
];
// k: the kind of game. arms: what works tonight. par: seconds for the second star. limit: seconds until it is lost, or survived.
// Words in {braces} become the right key or button.
export const MISSIONS = [
  { n: 'First day', k: 'lesson', par: 75, goal: 'Learn to move, shoot and fight', how: ['One step at a time. Nobody is in a hurry.', 'Follow the yellow marker.'] },
  { n: 'Rooftop run', k: 'roofs', need: 5, par: 75, limit: 160, goal: 'Reach 5 rooftop flags', how: ['Gold arrows lead to a glowing building. That is the one.', 'Walk into its wall and {climb}: you go straight up.'] },
  { n: 'Stop that bag', k: 'chase', need: 1, par: 35, limit: 90, goal: 'Catch the thief', how: ['He never stops running. {run} to keep up.', 'Shoot him, or cut him off at a corner.'] },
  { n: 'The Warden', k: 'boss', hp: 0.85, par: 70, goal: 'Beat the Warden', how: ['A red circle means he is about to hit. Get out of it.', 'Your big power {ult} fills while you fight.'] },

  { n: 'Short fuses', k: 'fight', foes: [{ bomber: 6 }, { bomber: 8, husk: 2 }, { bomber: 11 }], par: 45, goal: 'Clear the bombers', how: ['They run at you and explode.', 'Shoot one next to its friends and they all go up.'] },
  { n: 'Sword night', k: 'fight', arms: 'sword', foes: [{ knight: 3, husk: 2 }, { knight: 5 }, { knight: 5, husk: 4 }], par: 60, goal: 'Win with only your sword', how: ['Guns and powers are off tonight.', '{sword} breaks shields. Every third swing hits hardest.'] },
  { n: 'Keep the light on', k: 'guard', limit: 70, foes: ['husk', 'tiny', 'tiny', 'bomber', 'husk', 'lancer'], second: 'Keep the lamp above half', goal: 'Protect the lamp', how: ['They want the lamp, not you.', 'Stand between it and them until the clock runs out.'] },
  { n: 'Mirror match', k: 'duel', par: 60, goal: 'Beat yourself', how: ['He has your suit, your powers and your temper.', 'Move when he glows: his big power is coming.'] },

  { n: 'The floor is lava', k: 'roofs', lava: true, loose: true, need: 7, par: 60, limit: 130, goal: 'Collect 7 stars without touching the street', how: ['The street burns. Roofs and walls are safe.', 'Fell down? Walk into the nearest wall and {climb}.'] },
  { n: 'Getaway', k: 'gates', need: 8, par: 50, limit: 100, goal: 'Drive through 8 gates', how: ['The street has cooled down. {car} at your car to get in.', 'Gates only count from the driver\'s seat.'] },
  { n: 'Two for one', k: 'fight', foes: [{ splitter: 4 }, { splitter: 5, lancer: 2 }, { splitter: 7 }], par: 80, goal: 'Clear them, and what comes out', how: ['Beat one and two small ones jump out.', 'Save your power for the small ones.'] },
  { n: 'Head nurse', k: 'boss', hp: 1.7, adds: ['nurse', 'husk', 'nurse'], par: 85, goal: 'Beat the Warden and his nurses', how: ['The green ones heal him.', 'Nurses first. Always.'] },

  { n: 'Moon hop', k: 'sky', loose: true, need: 10, par: 70, limit: 150, mod: { g: 0.36 }, goal: 'Catch 10 stars in the sky', how: ['You weigh almost nothing here.', '{jump} twice, and {swing} to go higher.'] },
  { n: 'Look up', k: 'snipers', need: 5, par: 90, limit: 200, goal: 'Take out 5 snipers', how: ['They sit on the roofs. The red line means move.', 'Climb, or shoot them from the street.'] },
  { n: 'Giant day', k: 'swarm', need: 110, par: 50, limit: 80, mod: { size: 4.5, sp: 1.25, soft: 0.45 }, goal: 'Stomp 110 small ones', how: ['You are four storeys tall.', 'Just run. Your feet do the work.'] },
  { n: 'Storm duel', k: 'duel', hero: 'galewright', mod: { g: 0.45 }, par: 70, goal: 'Beat Galewright on the moon', how: ['Jumps go very far here. For both of you.', 'Come down on top of him.'] },

  { n: 'Four bombs', k: 'bombs', need: 4, par: 65, limit: 120, foes: ['husk', 'lancer', 'husk', 'jumper'], goal: 'Switch off 4 bombs', how: ['Stand next to a bomb until the ring is full.', 'One clock for all four. Pick your route.'] },
  { n: 'Do not get hit', k: 'dodge', arms: 'none', limit: 45, foes: ['lancer', 'jumper', 'lancer', 'jumper', 'tiny'], second: 'Get hit 3 times or less', goal: 'Stay alive for 45 seconds', how: ['No weapons. No powers. Only your feet.', 'Keep moving and keep jumping.'] },
  { n: 'Powers only', k: 'fight', arms: 'power', mod: { cool: 5 }, foes: [{ husk: 8 }, { knight: 4, tiny: 8 }, { splitter: 4, jumper: 4 }], par: 70, goal: 'Win with only your powers', how: ['Gun and sword are off. Powers come back in no time.', '{q}, {e}, and {ult} when it is full.'] },
  { n: 'Overtime', k: 'boss', hp: 1.2, adds: ['bomber', 'bomber'], mod: { sp: 1.35, foe: 1.25 }, par: 80, goal: 'Beat the Warden at double speed', how: ['Everybody is faster. Including him.', 'Blow up bombers next to him: it hurts him too.'] },

  { n: 'Lights out', k: 'fight', dark: true, foes: [{ husk: 6 }, { jumper: 4, husk: 3 }, { splitter: 4, husk: 5 }], par: 85, goal: 'Fight what you cannot see', how: ['You only see them up close, or when they attack.', 'The map still knows where they are.'] },
  { n: 'Three thieves', k: 'chase', need: 3, par: 75, limit: 130, goal: 'Catch all 3 thieves', how: ['They run in different directions.', 'Swing over the roofs to cut them off.'] },
  { n: 'Everyone is here', k: 'fight', foes: [{ knight: 3, nurse: 2, bomber: 3 }, { jumper: 4, splitter: 3, lancer: 3 }, { knight: 3, nurse: 2, bomber: 4, tiny: 6 }], par: 130, goal: 'Beat every kind at once', how: ['Nurses first, then bombers.', 'Leave the shields for your sword.'] },
  { n: 'The last Warden', k: 'boss', hp: 1.9, adds: ['bomber', 'nurse', 'jumper', 'tiny', 'knight'], par: 150, goal: 'End this', how: ['He has brought everybody.', 'So have you.'] },
].map((m, i) => ({ arms: 'all', mod: {}, second: m.par && `Finish in ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}`, ...m, w: Math.floor(i / 4), realm: WORLDS[Math.floor(i / 4)].realm }));

// Enemies the city did not have. Each one asks for a different answer.
export const KINDS = {
  bomber: { hp: 30, speed: 8.6, rad: 0.7, dmg: 24, reach: 3.2, rate: 1, score: 12 },
  splitter: { hp: 80, speed: 6.2, rad: 0.8, dmg: 10, reach: 2.4, rate: 1.2, score: 15 },
  tiny: { hp: 15, speed: 10, rad: 0.4, dmg: 4, reach: 1.9, rate: 0.9, score: 5 },
  nurse: { hp: 60, speed: 7, rad: 0.7, dmg: 0, reach: 0, rate: 1, score: 25 },
  knight: { hp: 95, speed: 4.8, rad: 0.85, dmg: 14, reach: 2.7, rate: 1.5, score: 25 },
  eye: { hp: 40, speed: 0, rad: 0.7, dmg: 22, reach: 95, rate: 3.4, score: 30 },
  jumper: { hp: 60, speed: 5, rad: 0.7, dmg: 13, reach: 22, rate: 3, score: 18 },
};
// Rifts in the free city take turns with these, so no two in a row feel the same.
export const EVENTS = [
  { n: 'Short fuses', d: 'They explode. Shoot them while they stand together.', mix: ['bomber', 'bomber', 'husk'] },
  { n: 'Shield wall', d: 'Bullets bounce off. Use your sword, or go round.', mix: ['knight', 'husk', 'lancer'], many: 0.75 },
  { n: 'Two for one', d: 'Beat one and two small ones jump out.', mix: ['splitter', 'splitter', 'lancer'], many: 0.65 },
  { n: 'House call', d: 'The green ones heal the others. Get them first.', mix: ['nurse', 'husk', 'husk', 'lancer'] },
  { n: 'Small problem', d: 'Tiny, fast, and there are a lot of them.', mix: ['tiny', 'tiny', 'tiny', 'husk'], many: 1.5 },
  { n: 'Hop to it', d: 'They land on you. Watch the circles.', mix: ['jumper', 'jumper', 'lancer'], many: 0.75 },
];
export const allows = (arms, how) => arms === 'all' || (arms === 'sword' ? how === 'sword' : arms === 'power' ? !['gun', 'auto', 'sword', 'boom'].includes(how) : false);

const STARTS = [[0, 30], [60, -90], [-60, 90], [0, -30], [120, 30], [-120, -30], [60, 90], [0, 30]];
const RAMP = 14; // how many enemies may stand on the street at once

export class Quest {
  constructor(r, n) { this.r = r; this.s = 'wait'; this.set(n); }
  set(n) { this.n = Math.max(0, Math.min(MISSIONS.length - 1, Math.floor(n) || 0)); this.M = MISSIONS[this.n]; this.r.realm = this.r.realm0 = this.M.realm; }
  get home() { const [x, z] = this.n ? STARTS[this.n % STARTS.length] : STARTS[0], p = { x, y: 0, z }; collide(this.r.city, p, 0.6); return p; }

  // Everybody to the start, a clean street, and a moment to read.
  begin(n = this.n) {
    const r = this.r, M = (this.set(n), this.M); this.s = 'ready'; this.wait = r.kind === 'solo' ? 0.8 : 9; this.time = this.got = this.falls = this.hits = this.step_ = 0; this.pts = []; this.queue = []; this.lamp = null; this.wave = -1; this.feed = 0; this.i = 0; this.boss = 0;
    for (const m of r.mobs.values()) r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); r.mobs.clear(); r.delayed = []; r.fields = []; r.rift = null; r.phase = 'calm'; r.timer = 99; r.wave = Math.floor(this.n * 0.6); r.quick = M.mod.foe || 1; r.soft = (M.mod.soft || 1) * (0.85 + this.n * 0.035); this.lives = 2 + Math.max(1, r.players.size);
    const at = this.home; this.need = M.need || 1;
    if (M.k === 'roofs') { this.pts = this.roofs(at, this.need + (M.lava ? 1 : 0), M.lava ? 42 : 17); if (M.lava) { const s = this.pts.shift(); Object.assign(at, { x: s.x, y: s.y, z: s.z }); } }
    if (M.k === 'sky') { let s = at; for (let i = 0; i < this.need; i++) { s = r.life.spot(s, 26, 50); this.pts.push({ x: s.x, y: r2(Math.min(16, 7 + i * 0.8 + Math.random() * 2)), z: s.z }); } }
    if (M.k === 'gates') { let s = at; for (let i = 0; i < this.need; i++) { s = r.life.spot(s, 42, 66); this.pts.push({ x: s.x, y: 0, z: s.z }); } }
    if (M.k === 'bombs') for (let i = 0; i < 4; i++) { let s; for (let j = 0; j < 14; j++) { s = r.life.spot(at, 30, 95); if (this.pts.every(q => flat(q, s) > 34)) break; } this.pts.push({ x: s.x, y: 0, z: s.z, w: 0 }); }
    if (M.k === 'guard') { const s = r.life.spot(at, 14, 26); this.pts = [{ x: s.x, y: 0, z: s.z }]; this.lamp = { lamp: true, x: s.x, y: 0, z: s.z, hp: 100, next: 0, id: 0 }; }
    if (M.k === 'lesson') this.pts = [{ x: 0, y: 0, z: 14 }];
    if (M.k === 'fight') this.need = M.foes.length;
    for (const p of r.players.values()) this.place(p, at);
    if (M.k === 'gates') { r.cars.slice(0, Math.min(4, r.players.size)).forEach((c, i) => Object.assign(c, { x: at.x + 3, z: at.z - 7 - i * 6, yaw: 0, driver: 0, riders: [] })); } r.all({ t: 'cars', cars: r.cars });
    r.all({ t: 'quest', s: 'go', n: this.n, wait: this.wait });
  }
  place(p, at = this.home) { const r = this.r; r.out(p); let i = 0; for (const q of r.players.values()) { if (q === p) break; i++; } p.took?.clear(); Object.assign(p, { x: at.x + (i % 4) * 1.6, y: at.y, z: at.z, hp: p.max, hist: [], cds: {}, shieldUntil: 0, safeUntil: r.time + this.wait + 2 }); if (p.ws.readyState === 1) p.ws.send(JSON.stringify({ t: 'spawn', at: [p.x, p.y, p.z], y: 0, fresh: 1 })); }
  join(p) { if (this.s === 'wait') this.begin(); else { this.place(p, this.spot(p)); this.lives = Math.max(this.lives, 2 + this.r.players.size); p.ws.send(JSON.stringify({ t: 'quest', s: this.s === 'play' || this.s === 'ready' ? 'late' : 'go', n: this.n, wait: 9 })); } }
  // Where you come back after a fall: close to where you were, and on a roof when the street burns.
  spot(p) { if (this.M.lava) { const s = [...this.pts].sort((a, b) => flat(a, p) - flat(b, p))[0]; if (s) return { x: s.x, y: s.y, z: s.z }; } const s = this.r.life.spot(p, 8, 26); return { x: s.x, y: 0, z: s.z }; }
  // A trail of rooftops, each a jump or a swing from the last.
  roofs(from, n, low = 42) { // low: how high the first one may be. Each one after that may be a little higher
    const c = this.r.city, ok = c.buildings.filter(b => b.h > 11 && b.h < 42 && groundAt(c, b.x, b.z, 200) === b.h), out = []; let s = from;
    for (let i = 0; i < n; i++) { const far = b => Math.abs(flat(b, s) - 34) + Math.max(0, b.h - low - i * 5) * 2, free = ok.filter(b => !out.some(q => Math.hypot(q.x - b.x, q.z - b.z) < 9)).sort((a, b) => far(a) - far(b)), b = free[i || low > 20 ? Math.floor(Math.random() * Math.min(3, free.length)) : 0]; out.push(s = { x: r2(b.x), y: r2(b.h), z: r2(b.z) }); } return out;
  }
  near(min = 17, max = 33) { const p = any(this.r.alive()) || this.home; return this.r.life.spot(this.lamp && Math.random() < 0.7 ? this.lamp : p, min, max); }
  put(kind, s = this.near(), more) { this.r.spawn(kind, s.x, s.z); const m = [...this.r.mobs.values()].at(-1); Object.assign(m, more); return m; }
  // Lets them out a few at a time.
  drip(dt) { if ((this.feed -= dt) > 0 || !this.queue.length || this.r.foes() >= RAMP + this.r.players.size * 2) return; this.feed = 0.3; this.put(this.queue.shift()); }
  // Keeps some company on the street for as long as it takes.
  keep(dt, most, gap) { if ((this.feed -= dt) > 0) return; this.feed = gap; if (this.r.foes() < most + this.r.players.size * 2) this.put(this.M.foes[this.i++ % this.M.foes.length]); }

  tick(dt) {
    const r = this.r, M = this.M; if (this.s === 'ready') { if ((this.wait -= dt) <= 0) { this.s = 'play'; r.phase = 'fight'; this.open(); r.all({ t: 'quest', s: 'play', n: this.n }); } return; }
    if (this.s !== 'play' || !r.players.size) return; this.time += dt; const live = r.alive();
    if (M.limit && this.time >= M.limit) return this.end(M.k === 'guard' || M.k === 'dodge', 'time');
    if (M.lava) for (const p of live) if (p.y < 0.7 && r.time > p.safeUntil && r.time > (p.burn || 0)) { p.burn = r.time + 0.5; r.hurt(p, 13, { name: 'the floor' }); }
    if (this.s !== 'play') return;
    if (M.k === 'lesson') this.lesson(live);
    else if (['roofs', 'sky', 'gates'].includes(M.k)) {
      this.pts.forEach((s, i) => { if (s.done || (!M.loose && i !== this.got)) return; const by = live.find(p => (M.k === 'gates' ? r.cars[p.car]?.driver === p.id && flat(p, s) < 9 : M.k === 'sky' ? Math.hypot(p.x - s.x, p.y + 1 - s.y, p.z - s.z) < 5 : flat(p, s) < 5.5 && p.y > s.y - 1.2)); if (by) this.score(s, by); });
      if (this.got >= this.need) this.end(true);
    } else if (M.k === 'bombs') { this.keep(dt, 3, 3.4); for (const s of this.pts) { if (s.done) continue; const by = live.find(p => flat(p, s) < 4 && p.y < 4); s.w = by ? s.w + dt / 2.4 : Math.max(0, s.w - dt / 5); if (s.w >= 1) this.score(s, by); } if (this.got >= this.need) this.end(true); }
    else if (M.k === 'fight') { this.drip(dt); if (!this.queue.length && !r.foes()) { this.got = Math.max(0, ++this.wave); if (this.wave >= M.foes.length) return this.end(true); const k = 1 + 0.4 * (r.players.size - 1); this.queue = Object.entries(M.foes[this.wave]).flatMap(([kind, n]) => Array(Math.round(n * k)).fill(kind)).sort(() => Math.random() - 0.5); this.feed = this.wave ? 1.6 : 0; if (this.wave) r.all({ t: 'quest', s: 'wave', i: this.wave + 1, of: M.foes.length }); } }
    else if (M.k === 'guard') this.keep(dt, 5, Math.max(1, 2.6 - this.time / 40));
    else if (M.k === 'dodge') this.keep(dt, 6, 1.5);
    else if (M.k === 'swarm') { if ((this.feed -= dt) < 0) { this.feed = 0.18; if (r.foes() < 24) this.put('tiny', this.near(12, 34)); } }
    else if (M.k === 'boss' && M.adds && (this.feed -= dt) < 0) { this.feed = 7; if (r.foes() < 5 + r.players.size * 2) { const b = r.mobs.get(this.boss); if (b) this.put(M.adds[this.i++ % M.adds.length], { x: b.x + 5, z: b.z + 3 }); } }
  }
  // What stands on the street when the clock starts.
  open() {
    const r = this.r, M = this.M;
    if (M.k === 'chase') for (let i = 0; i < this.need; i++) this.put('husk', this.near(34, 52), { run: true, hp: 260 + 60 * r.players.size, max: 260 + 60 * r.players.size });
    if (M.k === 'boss') { const m = this.put('warden', this.near(30, 44)); m.hp = m.max = Math.round(m.hp * M.hp); this.boss = m.id; this.feed = 5; }
    if (M.k === 'duel') { const p = r.alive()[0] || [...r.players.values()][0], hero = M.hero && M.hero !== p?.hero ? M.hero : M.hero ? 'cinderjack' : p?.hero || 'vex', m = this.put('rival', this.near(20, 30), { hero, alias: M.hero ? HEROES[hero].name : 'yourself', ult: 9, rush: 3, turn: 1 }); m.hp = m.max = 300 + 10 * this.n + 160 * (r.players.size - 1); this.boss = m.id; }
    if (M.k === 'snipers') for (const s of this.roofs(this.home, this.need, 20)) { const m = this.put('eye', s, { cd: 2 + Math.random() * 3 }); Object.assign(m, { x: s.x, y: s.y, z: s.z }); }
  }
  score(s, by) { s.done = 1; this.got++; this.r.all({ t: 'quest', s: 'got', at: [s.x, s.y, s.z], got: this.got, need: this.need, by: by.id }); }
  // First day: walk, shoot, sword, power, and then the real thing.
  lesson(live) {
    const r = this.r, dummies = list => { for (const [x, z] of list) this.put('husk', { x, z }, { dummy: true, hp: 24, max: 24 }); }, next = () => { this.step_++; this.got = this.step_; r.all({ t: 'quest', s: 'step', i: this.step_ }); };
    if (this.step_ === 0) { if (live.some(p => flat(p, this.pts[0]) < 3.5)) { this.pts[0].done = 1; next(); dummies([[-3.5, -4], [0, -7], [3.5, -4]]); } }
    else if (!r.foes()) { next(); if (this.step_ === 2) dummies([[-2, -14], [2, -14]]); else if (this.step_ === 3) dummies([[-1.5, -24], [1.5, -24], [-1.5, -27], [1.5, -27]]); else if (this.step_ === 4) for (let i = 0; i < 4; i++) this.put('husk'); else this.end(true); }
  }
  // rooms.js reports back.
  down(m) { if (this.s !== 'play') return; if (this.M.k === 'chase' && m.run) { this.got++; this.r.all({ t: 'quest', s: 'got', at: [r2(m.x), 1, r2(m.z)], got: this.got, need: this.need, by: 0 }); if (this.got >= this.need) this.end(true); } if (m.id === this.boss) this.end(true); if ((this.M.k === 'swarm' && m.kind === 'tiny') || (this.M.k === 'snipers' && m.kind === 'eye')) if (++this.got >= this.need) this.end(true); }
  fell() { if (this.s === 'play' && ++this.falls >= this.lives) this.end(false, 'falls'); }
  harm(d) { if (this.s !== 'play' || !this.lamp) return; this.lamp.hp = Math.max(0, this.lamp.hp - d * 0.32); this.r.all({ t: 'quest', s: 'lamp', hp: Math.ceil(this.lamp.hp) }); if (!this.lamp.hp) this.end(false, 'lamp'); }
  end(won, why = '') {
    if (this.s !== 'play') return; const r = this.r, M = this.M, k = [won, won && (M.k === 'guard' ? this.lamp.hp >= 50 : M.k === 'dodge' ? this.hits <= 3 : this.time <= M.par), won && !this.falls], stars = k.filter(Boolean).length; this.s = won ? 'won' : 'lost'; r.phase = 'calm'; r.timer = 99; this.queue = []; r.delayed = [];
    for (const m of r.mobs.values()) r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); r.mobs.clear();
    for (const p of r.players.values()) { p.safeUntil = r.time + 60; if (won) { p.score += 100; r.life.pay(p, 40 + 30 * stars, 'Mission done'); } }
    r.all({ t: 'quest', s: this.s, n: this.n, stars, k, why, time: Math.round(this.time), falls: this.falls });
  }
  view() { const M = this.M; return { n: this.n, s: this.s, t: Math.ceil(M.limit ? Math.max(0, M.limit - this.time) : this.time), got: this.got, need: this.need, left: this.queue.length + this.r.foes(), life: this.lives - this.falls, hp: this.lamp ? Math.ceil(this.lamp.hp) : undefined, i: this.step_, b: this.wave, p: this.pts.map(s => [r2(s.x), r2(s.y), r2(s.z), s.done || 0, s.w ? r2(s.w) : 0]) }; }
}

// ---------- How the new ones move ----------
// Returns true when it has done everything this step needs.
export function stepKind(r, m, t, dt, K) {
  const k = K[m.kind];
  if (m.dummy) { m.y = 0; m.yaw = Math.PI; return true; }
  if (m.kind === 'eye') { // a red line first, then the shot. Moving is enough
    if (!t) return true; m.yaw = Math.atan2(m.x - t.x, m.z - t.z); if ((m.cd -= dt) > 0) return true; const eye = { x: m.x, y: m.y + 1.6, z: m.z }, dx = t.x - eye.x, dy = t.y + 1.1 - eye.y, dz = t.z - eye.z, L = Math.hypot(dx, dy, dz) || 1; if (L > k.reach || rayCity(r.city, eye, { x: dx / L, y: dy / L, z: dz / L }, L) < L - 2) { m.cd = 0.5; return true; }
    m.cd = k.rate + Math.random(); let at = null; r.all({ t: 'laser', id: m.id, p: t.id, s: 1.3 }); r.later(1.05, () => { at = { x: t.x, y: t.y, z: t.z }; }); r.later(1.3, () => { if (r.mobs.has(m.id) && at && t.hp > 0 && Math.hypot(t.x - at.x, t.y - at.y, t.z - at.z) < 1.5) r.hurt(t, k.dmg, { name: 'a sniper' }); }); return true;
  }
  if (m.kind === 'bomber') {
    if (m.fuse > 0) { if ((m.fuse -= dt) <= 0) { r.mobs.delete(m.id); r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [r2(m.x), r2(m.y), r2(m.z)] }); r.blast(m, r.players.get(m.aggro)); } return true; }
    if (t && flat(t, m) < k.reach && Math.abs(t.y - m.y) < 3) { m.fuse = 0.75; r.all({ t: 'fuse', id: m.id }); return true; }
  }
  if (m.kind === 'nurse') { let o = null, w = 1; for (const q of r.mobs.values()) if (q !== m && q.kind !== 'ally' && q.kind !== 'nurse' && !q.yield && flat(q, m) < 60) { const h = q.hp / q.max - (q.kind === 'warden' ? 0.3 : 0); if (h < w) { w = h; o = q; } } m.ward = o; if (o && o.hp < o.max && flat(o, m) < 15) { o.hp = Math.min(o.max, o.hp + (o.kind === 'warden' ? 24 : 15) * dt); if ((m.cd -= dt) < 0) { m.cd = 0.5; r.all({ t: 'mend', id: m.id, to: o.id }); } } }
  if (m.kind === 'jumper') {
    if (m.hop > 0) { m.hop -= dt; m.x += m.hx * dt; m.z += m.hz * dt; collide(r.city, m, k.rad); const g = groundAt(r.city, m.x, m.z, m.y); m.vy -= 26 * dt; m.y = Math.max(g, m.y + m.vy * dt); return true; }
    if (t && (m.cd -= dt) < 0 && flat(t, m) < k.reach) { m.cd = k.rate + Math.random(); m.hop = 1; m.hx = t.x - m.x; m.hz = t.z - m.z; m.vy = 13; const at = { x: t.x, y: t.y, z: t.z }; r.all({ t: 'hop', id: m.id, at: [r2(at.x), r2(at.y), r2(at.z)], r: 3.6, fly: 1 }); r.later(1, () => { if (!r.mobs.has(m.id)) return; for (const p of r.alive()) if (flat(p, at) < 3.6 && Math.abs(p.y - at.y) < 2) r.hurt(p, k.dmg, { name: 'something that jumped' }); if (r.quest?.lamp && flat(r.quest.lamp, at) < 3.6) r.quest.harm(k.dmg); }); return true; }
  }
  return false;
}
// A knight's shield stops bullets from the front.
export function guarded(m, me, how) { if (m.kind !== 'knight' || !['gun', 'auto', 'boom', 'pair'].includes(how)) return false; const x = me.x - m.x, z = me.z - m.z, d = Math.hypot(x, z) || 1; return (x * -Math.sin(m.yaw) + z * -Math.cos(m.yaw)) / d > 0.3; }
