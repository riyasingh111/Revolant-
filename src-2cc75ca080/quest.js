// What the player sees of the missions: the path in the menu, the card before, the markers during, and the stars after.
import * as THREE from 'three';
import { MISSIONS, WORLDS } from './missions.js';
import { glowMat, col } from './fx.js';
import { medal } from './rank.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), PLAIN = { g: 1, sp: 1, size: 1, cool: 1, gray: 0 };
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; }, clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const KEYS = { climb: ['hold Space', 'hold Jump'], g: ['press G', 'tap Drive'], jump: ['press Space', 'tap Jump'], swing: ['hold Shift', 'hold Swing'], run: ['Hold Shift', 'Push the stick all the way'], ult: ['(R)', '(the big round icon)'], q: ['Q', 'The two round icons'], e: ['E', 'both of them'], sword: ['Right click', 'The Sword button'], car: ['Press G', 'Tap Drive'], fire: ['left click', 'hold the target button'] };
const words = (s, touch) => { const t = s.replace(/\{(\w+)\}/g, (_, k) => KEYS[k][touch ? 1 : 0]); return t[0].toUpperCase() + t.slice(1); };
const STEPS = [['Walk into the yellow light: W A S D', 'Walk into the yellow light: left thumb'], ['Shoot all three: left click', 'Shoot all three: hold the target button'], ['Use your sword: right click', 'Use your sword: the Sword button'], ['Use your power: Q', 'Use your power: a round green icon'], ['Now for real. Beat them all', 'Now for real. Beat them all']];
const OFF = { sword: 'Only your sword works tonight.', power: 'Only your powers work here.', none: 'No weapons. Just do not get hit.' };
const WHY = { time: 'The clock ran out.', falls: 'Three falls. The city needs you standing.', lamp: 'They put out the lamp.' };

const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return s; })();

// How to get onto a roof, one step at a time.
export function climb(w, me, touch, what = 'flag') {
  const y = Math.max(0, me.pos.y), s = n => words(n, touch); if (w.there) return `Walk into the ${what}`; if (w.air) return s(`Run and jump towards the gold arrows. In the air, {swing} to fly`); if (!w.wall) return `Follow the gold arrows, ${Math.round(w.walk || 0)} m`;
  if (w.near && y > 1.5) return s(`Keep going: {climb}. ${Math.max(1, Math.round(w.b.h - y))} m to the top`); if (w.on) return s('This is the wall. Walk into it and {climb}'); return `Follow the gold arrows to the glowing building, ${Math.round(w.walk)} m`;
}

export class QuestPlay {
  // g: scene, fx, snd, me, S, mobs, people, send, caption, card, rank, arcade(), town(), id(), touch(), hold(on), leave(), shop(back), number, join, small
  constructor(g) { Object.assign(this, g); this.on = false; this.marks = []; this.root = new THREE.Group(); g.scene.add(this.root); }
  get M() { return MISSIONS[this.n]; }
  start(n, mode = 'solo') { this.join(mode, { quest: n, versus: false, traitor: false, realm: MISSIONS[n].realm }); }
  enter(n) { this.on = true; document.body.classList.add('quest'); this.n = n; this.boomed = 0; }
  clear() { this.on = false; document.body.classList.remove('quest'); const b = $('#score'); b.replaceChildren(); b.dataset.k = ''; b.removeAttribute('aria-label'); this.v = null; this.wipe(); this.shut?.(); this.sea && (this.sea.visible = false); $('#powers').classList.remove('shut'); for (const m of this.mobs.values()) m.root.visible = true; }
  wipe() { for (const k of this.marks.splice(0)) k.g.removeFromParent(); this.sig = ''; }
  may(how) { const a = this.on ? this.M.arms : 'all'; if (a === 'all' || a === how) return true; const now = performance.now(); if (now - (this.told || 0) > 3500) { this.told = now; this.caption(OFF[a], 2.5); } return false; }

  hear(m) {
    const o = this.mobs.get(m.id);
    switch (m.t) {
      case 'fuse': if (o) { o.fuse = 0.75; this.snd.play('ui', 0.8); } return true;
      case 'blast': { const p = V(...m.at); this.fx.boom(p.clone().setY(p.y + 0.8), 5, '#ffb13a'); this.fx.ring(p, 6, '#ffd23a'); const d = p.distanceTo(this.me.pos); this.snd.play('boom', Math.max(0.1, 1 - d / 80)); if (d < 30) this.fx.shake = Math.max(this.fx.shake, 0.7 - d / 50); this.chain = 0; this.chainT = 0.6; return true; }
      case 'mend': { const q = this.mobs.get(m.to); if (o && q) { const a = o.pos.clone().setY(o.pos.y + 1.4), b = q.pos.clone().setY(q.pos.y + q.h * 0.6); this.fx.beam(a, b, '#5dffa0', 0.06, 0.45); this.fx.burst(b, '#5dffa0', 6, 3, 0.2, 0.5, -3); } return true; }
      case 'clank': if (o) { const p = o.pos.clone().setY(o.pos.y + 1.4); this.fx.burst(p, '#cfe4ff', 7, 6, 0.16, 0.25); if (m.by === this.id()) { this.snd.play('stone', 0.5); if (!((this.clanks = (this.clanks || 0) + 1) % 9)) this.caption('Bullets bounce off the shield. Use your sword, or get behind it.', 3); } } return true;
      case 'hop': this.fx.warn(V(...m.at), m.r, m.fly); this.fx.after(m.fly, () => { this.fx.ring(V(...m.at), m.r, '#3affd0'); this.snd.play('hit', 0.4); }); return true;
      case 'laser': { if (!o) return true; const mine = m.p === this.id(), who = () => mine ? this.me.pos : this.people.get(m.p)?.pos, d = V(), a = V(), b = V(); if (mine) this.snd.play('ui', 0.9); this.fx.mesh('cyl', glowMat(col('#ff2a2a', 2.6)), m.s, (n, k) => { const p = who(); if (!p) return; a.copy(o.pos).setY(o.pos.y + 1.7); b.copy(p).setY(p.y + 1.1); n.position.copy(a).add(b).multiplyScalar(0.5); d.copy(b).sub(a); const w = 0.012 + (k > 0.8 ? 0.03 : 0); n.scale.set(w, d.length(), w); n.quaternion.setFromUnitVectors(UP, d.normalize()); }); this.fx.after(m.s, () => { if (who() && this.mobs.has(m.id)) { this.fx.beam(a.clone(), b.clone(), '#ff5a3a', 0.07, 0.2); this.snd.play('shot', 0.7); } }); return true; }
      case 'quest': this.news(m); return true;
    }
    return false;
  }
  news(m) {
    if (m.s === 'go' || m.s === 'late') { this.street(); this.n = m.n; this.wipe(); this.v = null; this.shut?.(); this.boomed = 0; const M = this.M, a = this.arcade(); this.realm(M.realm); a.mod = { ...PLAIN, ...M.mod }; $('#powers').classList.toggle('shut', !['all', 'power'].includes(M.arms)); this.S.gagT = this.n < 4 ? 1e9 : 40; if (m.s === 'go') this.before(m.wait); return; }
    if (m.s === 'play') { this.turn = 1; this.look?.(); this.rank.fresh.length = 0; this.shut?.(true); this.snd.play('horn', 0.6); } // the goal already stands in the corner: nothing over the street
    else if (m.s === 'got') { const p = V(...m.at); this.fx.burst(p.clone().setY(p.y + 1.5), '#ffd66b', 60, 9, 0.35, 0.9); this.fx.ring(p, 4, '#ffd66b', 0.7); this.snd.play('chime'); this.caption(m.got >= m.need ? 'That is all of them!' : `${m.got} of ${m.need}`, 1.6); }
    else if (m.s === 'wave') this.caption(`Wave ${m.i} of ${m.of}`, 2.5); else if (m.s === 'step') this.snd.play('chime');
    else if (m.s === 'lamp') { this.snd.play('hit', 0.5); if (m.hp < 40 && m.hp > 30) this.caption('The lamp is going out!', 2); }
    else if (m.s === 'won' || m.s === 'lost') this.after(m);
  }

  // ---------- Cards ----------
  open(build, key, wait = true) { // one card at a time; the game waits behind it
    this.shut?.(); const box = $('#brief'); box.className = 'quest'; build(box); box.hidden = false; if (wait) this.hold(true); const f = e => { if (e.code === 'Tab') return; e.stopPropagation(); if (e.code === 'Escape' && !e.repeat) key('esc'); else if (['Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) (document.activeElement?.closest('#brief button') || box.querySelector('.go'))?.click(); } }; addEventListener('keydown', f, true); box.querySelector('.go')?.focus({ preventScroll: true });
    this.shut = play => { this.shut = null; removeEventListener('keydown', f, true); clearInterval(this.tick); box.hidden = true; box.className = ''; if (wait) this.hold(false); };
  }
  btn(s, f, cls) { const b = el('button', s, cls); b.type = 'button'; b.onclick = f; return b; }
  before(wait) {
    const M = this.M, touch = this.touch(), W = WORLDS[M.w], solo = this.S.room.kind === 'solo', best = this.rank.s.stars[this.n] || 0;
    this.open(box => {
      const w = el('div', undefined, 'words'), ul = el('ul'), foot = el('footer'), go = this.btn(solo ? 'Start' : 'Ready', () => { if (solo) this.snd.call('go', true); this.shut?.(true); }, 'go'); foot.append(go, this.btn('Menu', () => this.leave())); ul.append(...M.how.map(s => el('li', words(s, touch))));
      const st = el('p', undefined, 'aim'); st.append('Stars: finish it', el('i'), M.second.toLowerCase(), el('i'), 'no falls'); w.append(el('small', `Mission ${this.n + 1} of ${MISSIONS.length}, ${W.n}`), el('h2', M.n), el('p', M.goal, 'goal'), ul, st, ...(best ? [stars(best, 'small')] : []), foot); box.replaceChildren(el('i', undefined, 'bar'), w); box.style.setProperty('--w', W.c);
      if (!solo) { let s = Math.ceil(wait); this.tick = setInterval(() => { s--; go.textContent = s > 0 ? `Ready, ${s}` : 'Go'; }, 1000); }
    }, () => this.leave()); this.snd.play('horn', 0.4); this.snd.as('narrator', `${M.n}. ${M.goal}.`);
  }
  after(m) {
    const M = MISSIONS[m.n], won = m.s === 'won', R = this.rank, l0 = R.level; R.mute = true; R.queue.length = 0; const got = won ? R.mission(m.n, m.stars, this.S.room.kind !== 'solo' && this.people.size > 1) : 10; if (!won) R.xp(10); R.mute = false; const news = R.fresh.splice(0), last = m.n === MISSIONS.length - 1; this.snd.play(won ? 'ult' : 'hurt', 0.7); this.snd.call(won ? 'done' : 'failed', true); if (R.level > l0) this.snd.call('level');
    const show = () => this.open(box => {
      const w = el('div', undefined, 'words'), foot = el('footer'), again = () => { this.shut?.(); this.send({ t: 'quest', n: m.n }); }, on = () => { this.shut?.(); this.send({ t: 'quest', n: m.n + 1 }); };
      if (won && !last) foot.append(this.btn('Next mission', on, 'go'), this.btn('Again', again)); else foot.append(this.btn(won ? 'Again' : 'Try again', again, 'go')); foot.append(this.btn('Shop', () => { this.shut?.(); this.shop(show); }), this.btn('Menu', () => this.leave()));
      const dl = el('div', undefined, 'why'), row = (ok, s) => { const p = el('p', s, ok ? 'yes' : 'no'); dl.append(p); }; if (won) { row(true, 'Finished in ' + clock(m.time)); row(m.k[1], M.second); row(m.k[2], m.falls ? `You fell ${m.falls === 1 ? 'once' : m.falls + ' times'}` : 'No falls'); } else dl.append(el('p', WHY[m.why] || 'Not this time.'), el('p', words(M.how[1], this.touch()), 'tip'));
      const won_ = el('div', undefined, 'news'); for (const b of news) { const d = el('div'); d.append(medal(b, true), el('b', b.n)); won_.append(d); }
      w.append(el('small', `Mission ${m.n + 1}, ${M.n}`), el('h2', won ? (last ? 'You saved both cities' : m.stars === 3 ? 'Perfect' : 'Mission done') : 'So close'), ...(won ? [stars(m.stars, 'huge')] : []), dl, el('p', `+${got} points` + (R.level > l0 ? `. Level ${R.level}!` : ''), 'xp'), R.chip(), ...(news.length ? [won_] : []), foot); box.replaceChildren(el('i', undefined, 'bar'), w); box.style.setProperty('--w', WORLDS[M.w].c);
    }, () => this.leave());
    const n = this.n; setTimeout(() => { if (this.on && this.n === n && !this.shut) show(); }, won ? 1500 : 1100);
    this.caption(won ? 'Mission done!' : WHY[m.why] || 'Not this time.', 2);
  }

  // ---------- In play ----------
  where() { return `Mission ${this.n + 1}: ${this.M.n}`; }
  goal() {
    const v = this.v, M = this.M; if (!v) return ''; if (v.s === 'ready') return 'Get ready'; if (v.s !== 'play') return M.n; const of = `${v.got} of ${v.need}`, t = M.limit ? `, ${clock(v.t)} left` : '';
    return ({ lesson: () => STEPS[Math.min(4, v.i)][this.touch() ? 1 : 0], roofs: () => (M.lava ? 'Stars ' : 'Flags ') + of, sky: () => 'Stars ' + of, gates: () => (this.me.car < 0 ? 'Get in the car' : 'Gates ' + of), bombs: () => 'Bombs off: ' + of, chase: () => 'Caught ' + of, fight: () => `Wave ${Math.max(1, v.b + 1)} of ${v.need}: ${v.left} left`, guard: () => `Lamp ${v.hp}%, hold on`, dodge: () => 'Do not get hit', swarm: () => 'Stomped ' + of, snipers: () => 'Snipers ' + of, boss: () => M.goal, duel: () => M.goal }[M.k])() + t;
  }
  lives() { const v = this.v; return v && v.s === 'play' ? Math.max(0, v.life) : 0; }
  get target() {
    const v = this.v, M = this.M; if (!v || v.s !== 'play') return null; const at = p => ({ x: p[0], y: p[1] + 1.5, z: p[2] }), me = this.me.pos, close = list => { let b = null, d = 1e9; for (const p of list) { const q = Math.hypot(p[0] - me.x, p[1] - me.y, p[2] - me.z); if (q < d) { d = q; b = p; } } return b && at(b); };
    if (M.k === 'gates' && this.me.car < 0) { const c = this.car?.(); return c && { x: c.x, y: 1, z: c.z, say: 'Your car' }; } if (M.k === 'guard') return v.p[0] && at(v.p[0]); const open = v.p.filter(p => !p[3]); if (open.length) return M.loose || M.k === 'bombs' ? close(open) : at(open[0]);
    let b = null, d = 1e9; for (const m of this.mobs.values()) if (m.kind !== 'ally' && (!['boss', 'duel'].includes(M.k) || m === this.S.boss) && (M.k !== 'snipers' || m.kind === 'eye')) { const q = m.pos.distanceTo(me); if (q < d) { d = q; b = m; } } return b && (d > 14 || M.k === 'chase' || M.k === 'snipers') ? { x: b.pos.x, y: b.pos.y + b.h, z: b.pos.z, foot: b.pos.y + 1, moves: M.k !== 'snipers' } : null;
  }
  // What to do this very second, seen from where you stand.
  tip(w, d) {
    const v = this.v, M = this.M, T = this.touch(), me = this.me, say = s => words(s, T); if (!v || v.s !== 'play' || M.k === 'lesson') return '';
    const near = kind => { let q = 1e9; for (const m of this.mobs.values()) if (m.kind === kind) q = Math.min(q, m.pos.distanceTo(me.pos)); return q; }, armed = me.ult >= 100 && (M.arms === 'all' || M.arms === 'power');
    if (M.k === 'roofs') return climb(w, me, T, M.lava ? 'star' : 'flag');
    if (M.k === 'sky') return w.walk > 9 && me.pos.y < 6 ? `Follow the gold arrows to the star, ${Math.round(w.walk)} m` : say(me.pos.y < 6 ? 'It is right above you: {jump}, and again in the air' : me.pos.y < w.pts.at(-1).y - 5 && me.vel.y < 1 ? '{jump} again now' : 'Fly into it. In the air, {swing} to go further');
    if (M.k === 'gates') return me.car < 0 ? say(d > 7 ? `Follow the gold arrows to your car, ${Math.round(w.walk || d)} m` : '{g} to get in') : 'Drive through the big gold ring';
    if (M.k === 'bombs') return d > 5 ? `Follow the gold arrows to the bomb, ${Math.round(w.walk || d)} m` : 'Stay inside the ring until it is full';
    if (M.k === 'chase') return d > 25 ? say(`Follow the gold arrows. {run}: he is ${Math.round(d)} m away`) : say('Shoot him: {fire}');
    if (M.k === 'guard') return d > 22 ? 'Go back! Follow the gold arrows to the lamp' : 'Stay near the lamp. Stop whoever comes close';
    if (M.k === 'snipers') return w.b && !w.there && d < 75 ? say('He is on the glowing roof. Aim up and shoot, or climb') : 'Follow the gold arrows to the sniper';
    return '';
  }
  // The same, for fights: what beats whoever is closest.
  advice() {
    const v = this.v, M = this.M, T = this.touch(); if (!v || v.s !== 'play') return ''; const say = s => words(s, T), close = {}; for (const m of this.mobs.values()) if (m.kind !== 'ally') close[m.kind] = Math.min(close[m.kind] ?? 1e9, m.pos.distanceTo(this.me.pos)); const at = (k, n) => close[k] < n;
    if (M.k === 'dodge') return at('jumper', 25) ? 'Red circle under you? Run out of it' : 'Keep running. Do not stand still'; if (M.k === 'swarm') return 'Just run over them'; if (!['fight', 'boss', 'duel'].includes(M.k)) return '';
    if (M.arms === 'sword') return say('Get close. {sword} to swing'); if (this.me.ult >= 100) return T ? 'Your big power is ready: tap the biggest round button' : 'Your big power is ready: press R'; if (M.arms === 'power') return T ? 'Tap the round green buttons as soon as they light up' : 'Press Q and E as soon as they light up';
    if (close.nurse < 60) return 'Shoot the green nurse first: she heals the others'; if (at('bomber', 14)) return 'Bomber! Shoot him, or back away'; if (at('knight', 16)) return say('Bullets bounce off the shield. {sword}, or get behind him'); if (M.k === 'boss') return 'Keep shooting. Leave the red circles'; if (M.k === 'duel') return 'Keep moving sideways while you shoot'; if (M.dark) return 'Red dots on the round map are enemies'; if (at('splitter', 30)) return 'Two small ones jump out when he falls'; return '';
  }
  map(dot) { const v = this.v; if (v) v.p.forEach((p, i) => { if (!p[3]) dot({ x: p[0], z: p[2] }, this.M.loose || i === v.got || this.M.k === 'bombs' || this.M.k === 'guard' ? '#ffd66b' : '#7d7455', 5); }); }
  // An enemy died to me while a bomber was going off.
  chained() { if (this.chainT > 0) { this.chain++; if (this.chain > 1) this.rank.count('boom', this.chain, true); } }

  build() {
    const v = this.v, M = this.M, sig = this.n + ':' + v.p.map(p => p[0]).join(); if (sig === this.sig) return; this.wipe(); this.sig = sig; const A = this.A ||= { beam: new THREE.CylinderGeometry(0.12, 0.42, 46, 12, 1, true).translate(0, 23, 0), lit: new THREE.MeshBasicMaterial({ color: col('#ffd28a', 1), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), ring: new THREE.TorusGeometry(1, 0.04, 8, 64).rotateX(-Math.PI / 2), gate: new THREE.TorusGeometry(6.4, 0.24, 12, 56), gold: glowMat(col('#ffd05a', 1.9), 1), dim: glowMat(col('#ffd05a', 0.5), 0.5), star: new THREE.ExtrudeGeometry(starShape, { depth: 0.28, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -0.14), metal: new THREE.MeshStandardMaterial({ color: '#e8b23a', metalness: 0.85, roughness: 0.28, emissive: '#7a4a08' }), iron: new THREE.MeshStandardMaterial({ color: '#2a2f35', metalness: 0.7, roughness: 0.4 }), red: glowMat(col('#ff3a2a', 2.6), 1), cloth: new THREE.MeshStandardMaterial({ color: '#d8402f', side: THREE.DoubleSide, roughness: 0.8, emissive: '#5a120a' }), pole: new THREE.CylinderGeometry(0.05, 0.06, 1, 10).translate(0, 0.5, 0), ball: new THREE.SphereGeometry(1, 24, 18), flag: new THREE.PlaneGeometry(1.7, 1, 10, 4).translate(0.85, 0, 0), glass: glowMat(col('#ffdf9a', 2.4), 1) };
    v.p.forEach((p, i) => {
      const g = new THREE.Group(), k = { g }, add = (geo, m, x = 0, y = 0, z = 0, s = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s); o.castShadow = m.isMeshStandardMaterial; g.add(o); return o; }; g.position.set(p[0], p[1], p[2]);
      if (M.k !== 'sky') k.beam = add(A.beam, A.lit); if (M.lava || M.k === 'sky') k.spin = add(A.star, A.metal, 0, M.k === 'sky' ? 0 : 1.7, 0, M.k === 'sky' ? 1.5 : 1.05);
      else if (M.k === 'roofs') { add(A.pole, A.iron, 0, 0, 0, [1, 4.2, 1]); k.flag = add(A.flag, A.cloth, 0.05, 3.6, 0); k.ring = add(A.ring, A.gold, 0, 0.15, 0, 3); }
      else if (M.k === 'gates') { const q = v.p[i - 1] || [this.me.pos.x, 0, this.me.pos.z]; k.gate = add(A.gate, A.gold, 0, 2.2, 0); g.rotation.y = Math.atan2(p[0] - q[0], p[2] - q[2]); }
      else if (M.k === 'bombs') { add(A.ball, A.iron, 0, 0.75, 0, 0.75); k.red = add(A.ball, A.red, 0, 1.62, 0, 0.16); k.ring = add(A.ring, A.gold, 0, 0.15, 0, 4); k.fill = add(A.ring, A.red, 0, 0.2, 0, 0.01); }
      else if (M.k === 'guard') { add(A.pole, A.iron, 0, 0, 0, [4, 3.4, 4]); add(A.ball, A.iron, 0, 0.1, 0, [0.7, 0.35, 0.7]); k.lamp = add(A.ball, A.glass.clone(), 0, 3.9, 0, 0.62); k.ring = add(A.ring, A.gold, 0, 0.15, 0, 7); }
      else k.ring = add(A.ring, A.gold, 0, 0.15, 0, 3.4);
      this.root.add(g); this.marks.push(k);
    });
  }
  // The street, on the day it burns.
  lava(t) {
    if (!this.M.lava) { if (this.sea) this.sea.visible = false; return; }
    if (!this.sea) { const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 w;uniform float t;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}void main(){vec2 p=w.xz*.22;float a=n(p+vec2(t*.11,t*.05)),b=n(p*2.3-vec2(t*.09,-t*.13)+a*2.),c=n(p*6.+a*3.);float v=abs(a*.6+b*.4-.5)*2.;float k=1.-smoothstep(.0,.42,v);vec3 crust=vec3(.05,.016,.010)*(.6+c*.9);vec3 hot=mix(vec3(1.5,.2,.02),vec3(3.2,1.25,.18),k);vec3 q=mix(crust,hot,smoothstep(.18,.75,k+c*.12));float d=length(w-cameraPosition);q=mix(q,vec3(.62,.2,.09),smoothstep(60.,260.,d)*.8);gl_FragColor=vec4(q,1.);}' }); this.sea = new THREE.Mesh(new THREE.PlaneGeometry(620, 620).rotateX(-Math.PI / 2), m); this.sea.position.y = 0.3; this.scene.add(this.sea); }
    this.sea.visible = true; this.sea.material.uniforms.t.value = t; this.sea.position.y = 0.3 + Math.sin(t * 0.8) * 0.05; const p = this.me.pos; if (Math.random() < 0.35) this.fx.spark(p.x + (Math.random() - 0.5) * 50, 0.4, p.z + (Math.random() - 0.5) * 50, 0, 3 + Math.random() * 3, 0, '#ff8a3a', 0.3, 1.5, -1);
  }
  step(dt, t) {
    this.chainT = (this.chainT || 0) - dt; const v = this.v; if (this.me.pos.y > (this.rank.s.high || 0) + 4) this.rank.count('high', this.me.pos.y, true); const eye = this.camera.position; for (const m of this.mobs.values()) m.root.visible = m.pos.distanceTo(eye) > 2.6 * (m.big || 1) || m.kind === 'warden'; // nobody stands in front of the lens
    if (!this.on || !v) return; if (this.turn && v.s === 'play') { const o = this.target; if (o) this.me.cy = this.me.yaw = Math.atan2(this.me.pos.x - o.x, this.me.pos.z - o.z); if (o || (this.turn += dt) > 4) this.turn = 0; } this.build(); this.lava(t); const M = this.M;
    this.marks.forEach((k, i) => {
      const p = v.p[i]; if (!p) return; const now = M.loose || i === v.got || M.k === 'bombs' || M.k === 'guard', next = i === v.got + 1; k.g.visible = !p[3] && (now || next || M.k === 'gates'); if (k.beam) k.beam.visible = now; if (k.spin) { k.spin.rotation.y = t * 1.8 + i; if (M.k === 'sky') k.spin.position.y = Math.sin(t * 1.6 + i) * 0.4; }
      if (k.flag) { const a = k.flag.geometry.attributes.position, o = k.wave ||= a.array.slice(); if (i === v.got) { k.flag.geometry = k.flag.geometry === this.A.flag ? this.A.flag.clone() : k.flag.geometry; const b = k.flag.geometry.attributes.position; for (let j = 0; j < b.count; j++) b.setZ(j, Math.sin(t * 7 - o[j * 3] * 4) * 0.13 * o[j * 3]); b.needsUpdate = true; } }
      if (k.gate) { k.gate.material = i === v.got ? this.A.gold : this.A.dim; k.gate.scale.setScalar(i === v.got ? 1 + Math.sin(t * 5) * 0.03 : 0.94); } if (k.red) { k.red.visible = Math.sin(t * (v.t < 20 ? 18 : 8)) > 0; k.fill.scale.setScalar(Math.max(0.01, 4 * p[4])); } if (k.lamp) { k.lamp.material.color.set('#ffdf9a').multiplyScalar(0.5 + 2.2 * v.hp / 100 * (v.hp < 40 && Math.sin(t * 17) > 0.4 ? 0.4 : 1)); if (!this.small && Math.random() < 0.1) this.fx.spark(p[0], 3.9, p[2], 0, 1, 0, '#ffd28a', 0.3, 0.9); }
    });
    if (M.dark) for (const m of this.mobs.values()) if (m.kind !== 'ally' && m.root.visible) m.root.visible = m.pos.distanceTo(this.me.pos) < 11 || m.act < 0.55 || m.flash > -0.5;
  }

  // ---------- The path in the menu ----------
  draw(box, pick) {
    const R = this.rank, n = pick ?? this.pick ?? R.next, M = MISSIONS[n], W = WORLDS[M.w], head = el('div', undefined, 'now'), go = this.btn(R.done ? 'Play' : 'Start here', () => this.start(n), 'go'), two = el('div', undefined, 'two'); this.pick = n; head.style.setProperty('--w', W.c);
    two.append(go); if (!this.alone) two.append(this.btn('With friends', () => this.start(n, 'create'))); const top = el('p', undefined, 'top'); top.append(`Mission ${n + 1}, ${W.n}`, stars(R.s.stars[n] || 0, 'small')); head.append(top, el('h2', M.n), el('p', M.goal + '.'), two);
    const path = el('div', undefined, 'path'); WORLDS.forEach((w, i) => { const row = el('div'), nodes = el('div', undefined, 'nodes'), name = el('span'); row.style.setProperty('--w', w.c); name.append(el('b', w.n), el('small', w.d)); for (let k = i * 4; k < i * 4 + 4; k++) { const ok = R.open(k), s = R.s.stars[k] || 0, b = this.btn(undefined, () => { this.pick = k; this.snd.play('ui'); this.draw(box); box.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }, s ? 'done' : ok ? 'next' : 'locked'); b.disabled = !ok; b.setAttribute('aria-pressed', k === n); b.setAttribute('aria-label', `Mission ${k + 1}, ${MISSIONS[k].n}, ${ok ? s + ' of 3 stars' : 'locked'}`); b.append(el('b', String(k + 1)), ok ? stars(s, 'tiny') : lockIcon()); nodes.append(b); } row.append(name, nodes); path.append(row); });
    box.replaceChildren(head, path);
  }
}
function lockIcon() { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'lk'); p.setAttribute('d', 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3'); s.append(p); return s; }
export function stars(n, cls) { const NS = 'http://www.w3.org/2000/svg', w = el('span', undefined, 'stars ' + cls); w.setAttribute('role', 'img'); w.setAttribute('aria-label', n + ' of 3 stars'); for (let i = 0; i < 3; i++) { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); if (i < n) s.setAttribute('class', 'on'); s.style.setProperty('--i', i); p.setAttribute('d', 'M12 1.800l3.100 6.700 7.300.900-5.400 5 1.400 7.200L12 18l-6.400 3.600L7 14.400l-5.400-5 7.300-.900z'); s.append(p); w.append(s); } return w; }
