// Hero against hero. One set of numbers for Versus, the Skyline Cup and the traitor game, on the server and in solo play alike.
// Powers were made for crowds. Against one hero they count as a share of full health, so 300 health is worth no more than 180.
import { streetSpot, rayCity } from './shared.js';

export const DUEL_HP = 200, CLEAR = 48; // everybody's health in Versus, and how far from a rival you come back

// k: percent of full health for each point of damage. cap: the most one use can take from one rival, within win seconds.
export const PVP = {
  gun: { k: 0.215, cap: 22, win: 0.75 }, auto: { k: 0.11, cap: 10, win: 0.75 }, // auto: the game aimed for you, on a phone or with the camera
  sword: { k: 0.23, cap: 24, win: 1 }, ram: { k: 0.2, cap: 16, win: 2 }, boom: { k: 0.2, cap: 7, win: 0.5 },
  undertow: { k: 0.396, cap: 12.4, win: 4 }, comet: { k: 0.351, cap: 17.5, win: 3 }, swarm: { k: 0.053, cap: 7.2, win: 3 }, faultline: { k: 0.142, cap: 8.6, win: 4 }, afterimage: { k: 0.261, cap: 13.6, win: 2 }, lantern: { k: 0.291, cap: 13.5, win: 3 }, foldbear: { k: 0.358, cap: 22.2, win: 4 },
  slam: { k: 0.368, cap: 17.7, win: 4 }, updraft: { k: 0.4, cap: 10.4, win: 4 },
  maelstrom: { k: 0.32, cap: 32, win: 8 }, furnace: { k: 0.439, cap: 31.6, win: 8 }, whitenight: { k: 0.13, cap: 19.6, win: 8 }, upheaval: { k: 0.136, cap: 18.5, win: 8 }, stasis: { k: 0.249, cap: 18, win: 8 }, landfall: { k: 0.291, cap: 34.7, win: 8 }, leviathan: { k: 0.295, cap: 36.2, win: 8 },
  other: { k: 0.2, cap: 10, win: 0.5 },
};
// Some powers happen to be the perfect answer to others. The first hero of a pair hits the second this much harder, and is hit back this much softer, until both win about as often.
export const PAIR = {
  'tidewire cinderjack': 0.995, 'tidewire lumoth': 0.991, 'tidewire basalt': 0.982, 'tidewire vex': 1.005, 'tidewire galewright': 0.948, 'tidewire manyfold': 1.153,
  'cinderjack lumoth': 1.051, 'cinderjack basalt': 0.993, 'cinderjack vex': 1.034, 'cinderjack galewright': 0.958, 'cinderjack manyfold': 0.948,
  'lumoth basalt': 1.087, 'lumoth vex': 1.051, 'lumoth galewright': 0.994, 'lumoth manyfold': 0.861, 'basalt vex': 0.972, 'basalt galewright': 1.034, 'basalt manyfold': 1.1,
  'vex galewright': 0.979, 'vex manyfold': 1.086, 'galewright manyfold': 0.798,
};
export const even = (a, b) => PAIR[a + ' ' + b] ?? 1 / (PAIR[b + ' ' + a] ?? 1);
export const BLOCK = 0.45, BACK = 22; // Bulwark lets this share through between heroes; Rewind gives back at most this percent

export const rule = how => (Object.hasOwn(PVP, how) ? PVP[how] : PVP.other);
// How much of full health this hit takes, in percent. took: what the victim remembers, one entry for each attacker and attack.
export function toll(took, who, how, d, time) {
  const r = rule(how), key = who + ':' + (Object.hasOwn(PVP, how) ? how : 'other'); let m = took.get(key); if (!m || time - m.t > r.win) took.set(key, m = { t: time, sum: 0 });
  const give = Math.max(0, Math.min(d * r.k, r.cap - m.sum)); m.sum += give; return give;
}
// Two against one: the smaller side hits harder and stands longer.
export const odds = (mine, theirs) => Math.sqrt(Math.max(0.34, Math.min(3, theirs / Math.max(1, mine))));

const PADS = [{ x: 0, z: 58, yaw: 0 }, { x: 0, z: -58, yaw: Math.PI }, { x: 58, z: 0, yaw: Math.PI / 2 }, { x: -58, z: 0, yaw: -Math.PI / 2 }]; // the same distance from the middle
export const pad = (slot, i) => { const p = PADS[slot % 4], o = ((i % 5) - 2) * 2.2; return { x: p.x + (p.x ? 0 : o), y: 0, z: p.z + (p.z ? 0 : o), yaw: p.yaw }; };

export class Duel {
  constructor(room) { Object.assign(this, { r: room, on: false }); }
  sides() { const s = [0, 0, 0, 0]; for (const p of this.r.players.values()) s[p.crew]++; return s; }
  get goal() { return Math.min(25, 5 + 3 * Math.max(0, this.r.players.size - 2) + 2); } // 7 for two people, 3 more for everyone who joins
  // The crew you asked for, unless that would leave the sides more than one apart.
  crew(want, me) {
    const s = this.sides(); if (me) s[me.crew]--; const used = s.map((n, i) => i).filter(i => s[i]); if (!used.length) return want;
    const rivals = used.filter(i => i !== want), least = rivals.length ? Math.min(...rivals.map(i => s[i])) : 0; if (s[want] <= least) return want;
    if (used.length === 1) return used[0] ? 0 : 1; return used.sort((a, b) => s[a] - s[b])[0];
  }
  edge(a, b) { const s = this.sides(); return odds(s[a.crew], s[b.crew]) * even(a.hero, b.hero); }
  // Somewhere no rival is near or looking.
  spot(me) {
    const foes = [...this.r.players.values()].filter(p => p !== me && p.crew !== me.crew && p.hp > 0); let best = null, score = -1e9;
    for (let i = 0; i < 40; i++) {
      const s = streetSpot(Math.random); let near = 1e9, seen = false;
      for (const f of foes) { const x = f.x - s.x, y = f.y + 1.5 - 1.5, z = f.z - s.z, L = Math.hypot(x, y, z) || 1; near = Math.min(near, L); if (L < 130 && rayCity(this.r.city, { x: s.x, y: 1.5, z: s.z }, { x: x / L, y: y / L, z: z / L }, L) > L - 1.5) seen = true; }
      const q = (near < CLEAR ? near - 200 : -Math.abs(Math.min(near, 200) - 75) * 0.5) - (seen ? 60 : 0); if (q > score) { score = q; best = { ...s, y: 0, yaw: foes.length ? Math.atan2(s.x - foes[0].x, s.z - foes[0].z) : 0 }; }
    }
    return best;
  }
  // Everybody back to the start: full health, no charge, the same distance from the middle.
  begin() {
    const r = this.r, crews = [...new Set([...r.players.values()].map(p => p.crew))].sort(), n = {}; this.on = true; r.scores = [0, 0, 0, 0]; r.fields = []; r.delayed = []; r.rift = null; r.phase = 'calm'; r.timer = 60;
    for (const m of r.mobs.values()) r.all({ t: 'mdie', id: m.id, k: m.kind, by: 0, p: [m.x, m.y, m.z] }); r.mobs.clear();
    for (const p of r.players.values()) { r.out(p); const i = n[p.crew] = (n[p.crew] ?? -1) + 1, s = pad(crews.indexOf(p.crew), i); p.took?.clear(); Object.assign(p, { x: s.x, y: 0, z: s.z, hp: p.max, hist: [], cds: {}, shieldUntil: 0, safeUntil: r.time + 3.5, kills: 0, deaths: 0 }); if (p.ws.readyState === 1) p.ws.send(JSON.stringify({ t: 'spawn', at: [s.x, 0, s.z], y: s.yaw, fresh: 1 })); }
    r.all({ t: 'cars', cars: r.cars }); r.all({ t: 'duel', s: 'start', goal: this.goal, realm: r.realm });
  }
  // Rifts only keep you company until a rival arrives. Then it is heroes only.
  step() {
    const two = this.sides().filter(Boolean).length > 1; if (two && !this.on) this.begin(); else if (!two && this.on) { this.on = false; this.r.timer = 9; this.r.phase = 'calm'; this.r.scores = [0, 0, 0, 0]; this.r.all({ t: 'duel', s: 'wait' }); }
    return this.on;
  }
  won(crew) { const r = this.r; r.all({ t: 'win', crew }); this.over = true; r.later(5, () => { this.over = false; r.realm = (r.realm + 1) % 4; if (this.on) this.begin(); }); }
}
