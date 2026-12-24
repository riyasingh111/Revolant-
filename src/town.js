// City life as you see it: market stalls and money, tasks and their people, secret messages, villains on your side,
// your drone, and the traitor's private news. The rules are in life.js, the words in gossip.js.
import * as THREE from 'three';
import { SHOPS, GOODS, TWISTS, priceOf } from './life.js';
import { TASK, AGENT, SECRET, GONE, PALS, QUIPS, DRONE, KEEPER, POOR, ROLE } from './gossip.js';
import { Hero } from './actors.js';
import { tell } from './tell.js';
import { glowMat, col } from './fx.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
const WHO = { nan: 'Nan', pip: 'Pip', mika: 'Mika', wren: 'Wren', idris: 'Idris' }, PLAIN = { g: 1, sp: 1, size: 1, cool: 1, gray: 0 }, clock = s => Math.floor(s / 60) + ':' + String(Math.max(0, Math.floor(s % 60))).padStart(2, '0');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), put = (e, s) => { if (e.textContent !== s) e.textContent = s; };

export class Town {
  // g: scene, fx, snd, me, S, mobs, people, world, store, send, caption, card, bubble, feed, faces(), id(), hit, nextTarget, arcade(), close()
  constructor(g) {
    Object.assign(this, g); this.gear = {}; this.cash = 0; this.agent = 0; this.open = false; this.job = null; this.secret = null; this.stalls = []; this.marks = []; this.tags = new Map(); this.waits = []; this.twist = 0; this.gary = null; this.pos = V();
    $('#shop').addEventListener('click', e => { const b = e.target.closest('[data-good]'); if (b) this.buy(b.dataset.good); else if (e.target.closest('.out')) this.close(); });
  }
  has(k) { return this.gear[k] || 0; }
  get purse() { try { return JSON.parse(this.store.get('purse', 'null')) || undefined; } catch { return undefined; } }
  save() { if (this.S.room && !this.S.room.versus) this.store.set('purse', JSON.stringify({ cash: this.cash, gear: this.gear, agent: this.agent })); }
  after(s, fn) { this.waits.push(setTimeout(() => this.S.playing && fn(), s * 1000)); }

  enter(m) {
    this.clear(); this.shops = !m.game && this.S.run?.type !== 'cup'; this.agent = this.purse?.agent || 0; if (!m.game && m.twist) this.bend(m.twist); if (this.shops) this.build(); $('#cash').hidden = false;
    if (m.traitor) this.after(6, () => this.caption('One of you may turn on the others. Trust carefully.', 4));
  }
  clear() {
    this.waits.splice(0).forEach(clearTimeout); this.unmark(); this.stalls.splice(0).forEach(s => { s.keeper?.dispose(); s.g.removeFromParent(); }); this.gary?.removeFromParent(); this.gary = null; this.job = this.secret = null; this.S.role = null; this.S.mark = 0; this.S.c = undefined; this.twist = 0; this.gear = {}; this.cash = 0; this.bend(0); this.arcade()?.rain(false); $('#errand').hidden = $('#mark2').hidden = $('#shop').hidden = $('#suspect').hidden = $('#cash').hidden = true;
  }
  bend(i) { this.twist = i; const a = this.arcade(); if (a && !a.game) a.mod = i ? { ...PLAIN, ...TWISTS[i] } : PLAIN; }

  // ---------- Market stalls ----------
  build() {
    const box = this.boxG ||= new THREE.BoxGeometry(1, 1, 1), M = this.mats ||= { wood: new THREE.MeshStandardMaterial({ color: '#6d4a2e', roughness: 0.75 }), dark: new THREE.MeshStandardMaterial({ color: '#23282d', roughness: 0.5, metalness: 0.6 }), pot: new THREE.MeshStandardMaterial({ color: '#b4532f', roughness: 0.4 }), tin: new THREE.MeshStandardMaterial({ color: '#9aa7ae', roughness: 0.3, metalness: 0.8 }), bulb: new THREE.MeshBasicMaterial({ color: col('#ffd28a', 2.2) }) };
    for (const s of SHOPS) {
      const g = new THREE.Group(), add = (m, x, y, z, a, b, c, geo = box) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw;
      add(M.wood, 0, 0.5, 0.25, 3, 1, 0.55); add(M.wood, 0, 1.03, 0.25, 3.2, 0.07, 0.75); for (const x of [-1.5, 1.5]) for (const z of [-0.95, 0.5]) add(M.dark, x, 1.3, z, 0.07, 2.6, 0.07);
      const cloth = new THREE.Mesh(this.roofG ||= new THREE.PlaneGeometry(3.5, 2.1), this.cloth(s.who)); cloth.position.set(0, 2.62, 0); cloth.rotation.x = -Math.PI / 2 + 0.28; cloth.castShadow = true; g.add(cloth);
      const sign = new THREE.Mesh(this.signG ||= new THREE.PlaneGeometry(3.3, 0.55), this.sign(s.n)); sign.position.set(0, 2.2, 0.9); g.add(sign); for (let i = 0; i < 7; i++) add(M.bulb, -1.5 + i * 0.5, 2.5 - Math.sin(i / 6 * Math.PI) * 0.08, 0.96, 0.045, 0.045, 0.045, this.ballG ||= new THREE.SphereGeometry(1, 10, 8));
      const pot = this.potG ||= new THREE.CylinderGeometry(1, 0.85, 1, 20); if (s.who === 'nan') { add(M.pot, -0.9, 1.25, 0.25, 0.27, 0.36, 0.27, pot); for (let i = 0; i < 4; i++) add(M.tin, 0.1 + i * 0.36, 1.13, 0.3, 0.13, 0.13, 0.13, pot); } else for (let i = 0; i < 6; i++) add(i % 2 ? M.tin : M.dark, -1.2 + i * 0.47, 1.16 + (i % 3) * 0.04, 0.25, 0.2, 0.2 + (i % 3) * 0.08, 0.22).rotation.y = i;
      this.scene.add(g); this.stalls.push({ s, g, keeper: null });
    }
  }
  picture(w, h, draw) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  cloth(who) { const k = this.cloths ||= {}; return k[who] ||= new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, map: this.picture(256, 64, x => { for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#eee3cf' : who === 'nan' ? '#a8322a' : '#1f6f8f'; x.fillRect(i * 25.6, 0, 26, 64); } }) }); }
  sign(n) { const k = this.signs ||= {}; return k[n] ||= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: this.picture(768, 128, x => { x.fillStyle = '#14100c'; x.fillRect(0, 0, 768, 128); x.fillStyle = '#ffd89a'; x.font = '700 76px Bahnschrift, sans-serif'; x.textAlign = 'center'; x.fillText(n, 384, 90, 730); }) }); }
  get shop() { if (!this.shops || this.me.car >= 0 || this.me.pos.y > 4 || this.S.dead) return null; return SHOPS.find(s => flat(s, this.me.pos) < 5) || null; }
  enterShop() { const s = this.shop; if (!s) return false; this.at = s; this.hello = tell('keep.' + s.who, KEEPER[s.who]); this.draw(); this.snd.as(s.who, this.hello); return true; }
  draw() {
    const s = this.at, box = $('#shop'); if (!s) return; const head = el('header'), im = el('img'), say = el('div'); im.src = this.faces()[s.who]; im.alt = ''; say.append(el('h2', s.n), el('p', this.hello)); head.append(im, say, el('strong', '$' + this.cash)); const focus = box.contains(document.activeElement) && document.activeElement.dataset.good, list = el('div', undefined, 'goods');
    for (const of of ['Health', 'Guns', 'Gadgets', 'Powers']) { const sec = el('section'); sec.append(el('h3', of)); for (const [k, g] of Object.entries(GOODS)) if (g.of === of) { const n = this.has(k), full = g.max && n >= g.max, cost = priceOf(k, n), b = el('button'); b.type = 'button'; b.dataset.good = k; b.className = full ? 'mine' : cost > this.cash ? 'poor' : ''; b.append(el('b', g.n), el('em', full ? 'Yours' : '$' + cost), el('span', g.d + (g.max > 1 && n && !full ? `. You have ${n}` : ''))); sec.append(b); } list.append(sec); }
    const out = el('button', 'Back to the street', 'out'); out.type = 'button'; box.replaceChildren(head, list, out); box.hidden = false; (focus ? box.querySelector(`[data-good=${focus}]`) : box.querySelector('[data-good]')).focus({ preventScroll: true });
  }
  buy(k) { const n = this.has(k), g = GOODS[k]; if (g.max && n >= g.max) return; if (priceOf(k, n) > this.cash) { this.hello = tell('poor', POOR); this.snd.play('ui'); this.draw(); return; } this.send({ t: 'buy', k }); }

  // ---------- News from the rules ----------
  line(who, s, sec = 4) { this.caption(s, sec, WHO[who] || who); this.snd.as(who, s); }
  hear(m) {
    switch (m.t) {
      case 'gear': this.gear = m.gear; this.cash = m.cash; this.me.max = m.max; this.save(); if (m.got === 'spared') { this.caption('Second wind! Do not waste it.', 3); this.fx.ring(this.me.pos, 5, '#ffe27a', 0.8); this.snd.play('chime'); } else if (m.got === 'star') this.snd.play('ult', 0.4); else if (m.got) { this.snd.play('chime'); this.hello = tell('keep.' + (this.at?.who || 'nan'), KEEPER[this.at?.who || 'nan']); } if (!$('#shop').hidden) this.draw(); return true;
      case 'cash': { const c = $('#cash'), e = el('em', (m.d < 0 ? '-$' : '+$') + Math.abs(m.d)); this.cash = m.n; this.save(); while (c.querySelectorAll('em').length > 2) c.querySelector('em').remove(); c.append(e); setTimeout(() => e.remove(), 1300); if (m.why) this.feed(`${m.why}: ${m.d < 0 ? '-$' : '$'}${Math.abs(m.d)}`); return true; }
      case 'task': this.task(m); return true;
      case 'turn': { this.S.realm = m.realm; if (!this.quiet()) this.world.setRealm(m.realm); this.bend(m.w); const w = TWISTS[m.w]; this.card(w.line, w.n); this.snd.speak(w.n + '. ' + w.line, { pitch: 0.35, rate: 0.9, urgent: true }); return true; }
      case 'quip': this.quip(m); return true;
      case 'secret': this.whisper(m); return true;
      case 'role': { const S = this.S, now = performance.now() / 1000, first = !S.role || m.got === undefined; S.role = { bad: !!m.bad, need: m.need, got: m.got || 0, end: now + m.s }; if (first) { S.mark = 0; this.card(tell(m.bad ? 'role.bad' : 'role.good', ROLE[m.bad ? 'bad' : 'good']), m.bad ? 'Traitor' : 'Trust nobody'); } return true; }
      case 'verdict': { const S = this.S, mine = m.who === this.id(); S.role = null; S.mark = 0; const n = mine ? 'You' : m.name || 'The traitor', s = { ran: `${n} ran away. That settles it.`, time: `Time is up. It was ${mine ? 'you' : n}, and the crew still stands.`, caught: `It was ${mine ? 'you' : n}. The crew got it right.`, won: `It was ${mine ? 'you' : n} all along.` }[m.how]; this.card(s, m.crew ? 'Traitor caught' : 'Betrayed'); this.feed(s); return true; }
      case 'oops': { const n = k => this.people.get(k)?.name || 'Somebody'; this.feed(`${n(m.a)} took down ${n(m.b)}. ${n(m.b)} was innocent.`); this.caption(tell('oops', ROLE.oops), 3); return true; }
    }
    return false;
  }
  task(m) {
    const T = TASK[m.k][m.v]; if (m.s === 'go') { this.job = { k: m.k, v: m.v, T, trip: 0, n: 0 }; this.card('Somebody needs you', T.title); this.snd.play('horn', 0.4); const j = this.job; this.after(2.2, () => this.job === j && this.line(T.who, T.open[0], 5)); this.after(7, () => this.job === j && this.line(T.who, T.open[1], 5)); return; }
    if (m.s === 'on') { this.snd.play('chime'); if (this.job && m.k === 'drive') this.job.trip = 2; if (m.at) { const p = V(m.at[0], 1, m.at[1]); this.fx.burst(p, '#ffe27a', 50, 8, 0.35, 0.9); this.fx.ring(p, 5, '#ffe27a', 0.7); } return; }
    this.job = null; this.unmark(); this.line(T.who, m.s === 'won' ? T.won : T.lost, 5); this.snd.play(m.s === 'won' ? 'chime' : 'stone', 0.8); if (m.s === 'won') { this.fx.ring(this.me.pos, 8, '#ffe27a', 0.9); this.fx.burst(this.me.pos.clone().setY(this.me.pos.y + 2), '#ffe27a', 90, 11, 0.4, 1.3); }
  }
  star() { if (this.S.c && this.has('star')) this.send({ t: 'star' }); }
  name(k) { return PALS[k % PALS.length]; }
  quip(m) { const s = QUIPS[m.k][m.n % QUIPS[m.k].length], n = this.name(m.id); if (['yield', 'join'].includes(m.k)) this.after(0.2, () => { this.bubble(m.id, s); this.snd.as('husk', s); if (m.k === 'join') { const o = this.mobs.get(m.id); if (o) { this.fx.ring(o.pos, 4, '#4fd0ff', 0.8); this.snd.play('chime'); } this.feed(`${n} joined your side`); } }); else { this.caption(s, 3.5, m.k === 'off' ? 'A former villain' : n); this.snd.as('husk', s); if (m.k === 'betray') { this.snd.play('horn', 0.6); this.feed(`${n} has changed sides again`); } } }
  whisper(m) {
    if (m.s === 'gone') { this.secret = null; this.caption(tell('gone', GONE), 4, 'Unknown number'); return; } const A = AGENT[m.n % AGENT.length];
    if (m.s === 'new') { this.secret = { k: m.k, id: m.id, at: m.at && { x: m.at[0], y: m.at[1], z: m.at[2] } }; this.agent = m.n; this.snd.play('ui'); if (!this.job) this.caption(A[0], 6, 'Unknown number'); return; }
    this.secret = null; this.agent = m.n + 1; this.save(); this.snd.play('chime'); this.caption(A[1], 6, m.n % AGENT.length === AGENT.length - 1 ? 'Nan' : 'Unknown number');
  }

  // ---------- Friends you may have to turn on ----------
  suspect() {
    const S = this.S, me = this.me; if (!S.role || S.dead) return; let b = null, best = 0.35; for (const p of this.people.values()) if (p.id !== this.id() && p.pos && p.hp > 0) { const d = flat(p.pos, me.pos) || 1, k = ((p.pos.x - me.pos.x) * -Math.sin(me.cy) + (p.pos.z - me.pos.z) * -Math.cos(me.cy)) / d - d / 300; if (d < 70 && k > best) { best = k; b = p; } }
    if (!b || b.id === S.mark) { if (S.mark) this.caption('Weapons down.', 1.5); else this.caption('Look at a friend first.', 1.5); S.mark = 0; } else { S.mark = b.id; this.caption(`You turn on ${b.name}. Now your weapons hurt them.`, 3); this.snd.play('slash'); }
  }

  // ---------- What the task looks like ----------
  unmark() { for (const k of this.marks.splice(0)) { k.hero?.dispose(); k.g.removeFromParent(); } this.sig = ''; }
  mark(c) {
    const sig = c.k + c.p.map(p => p[0]).join(); if (sig === this.sig) return; this.unmark(); this.sig = sig; const T = TASK[c.k][c.v], beam = this.beamG ||= new THREE.CylinderGeometry(0.1, 0.3, 40, 12, 1, true).translate(0, 23.4, 0), light = this.beamM ||= new THREE.MeshBasicMaterial({ color: col('#ffd28a', 1), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), ring = this.ringG ||= new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(-Math.PI / 2);
    c.p.forEach(([x, z], i) => {
      const g = new THREE.Group(), k = { g, x, z }, r = { drive: i ? 12 : 3, parcels: 1.6, hold: 13, race: 9 }[c.k]; g.position.set(x, 0, z); g.add(new THREE.Mesh(beam, light)); const o = new THREE.Mesh(ring, this.ringM ||= glowMat(col('#ffd28a', 1.8), 0.9)); o.scale.setScalar(r); o.position.y = 0.15; g.add(o);
      if (c.k === 'parcels') { const b = k.spin = new THREE.Mesh(this.boxG ||= new THREE.BoxGeometry(1, 1, 1), this.mats?.wood || light), s = new THREE.Mesh(this.boxG, this.ribbon ||= new THREE.MeshBasicMaterial({ color: col('#ffb02e', 1.5) })); b.scale.set(0.8, 0.55, 0.5); s.scale.set(0.16, 1.04, 1.04); b.add(s); b.position.y = 1.1; b.castShadow = true; g.add(b); }
      if ((c.k === 'drive' && !i) || c.k === 'hold') { k.hero = new Hero(T.who); if (k.hero.gun) k.hero.gun.visible = false; k.hero.root.scale.setScalar(k.hero.size || 1); g.add(k.hero.root); }
      if (c.k === 'hold') { const m = this.mats || {}, a = new THREE.Mesh(this.boxG, m.dark || light); a.position.set(1.4, 2.5, 0); a.scale.set(0.14, 5, 0.14); a.castShadow = true; g.add(a); }
      this.scene.add(g); this.marks.push(k);
    });
  }
  goal() {
    const c = this.S.c, T = c && TASK[c.k][c.v]; if (!c) return ''; const g = Array.isArray(T.goal) ? T.goal[c.got ? 1 : 0] : T.goal, n = { parcels: `, ${c.got} of ${c.need}`, race: `, ${c.got} of ${c.need}`, hold: `, ${c.got}%` }[c.k] || ''; return `${g}${n} (${clock(c.t)})`;
  }
  where(realm) { return this.twist ? TWISTS[this.twist].n : realm; }
  get target() {
    const c = this.S.c; if (!c) return null; if (c.k === 'chase') { const m = this.mobs.get(c.m); return m ? { x: m.pos.x, y: m.pos.y + 2, z: m.pos.z } : null; } if (c.k === 'drive' || c.k === 'race') { const p = c.p[c.got]; return p ? { x: p[0], y: 2, z: p[1] } : null; }
    let b = null, d = 1e9; for (const p of c.p) if (!p[2]) { const q = Math.hypot(p[0] - this.me.pos.x, p[1] - this.me.pos.z); if (q < d) { d = q; b = p; } } return b && { x: b[0], y: 2, z: b[1] };
  }
  get hidden() { const s = this.secret; if (!s) return null; if (s.k !== 'bug') return s.at && { x: s.at.x, y: s.at.y + 1.5, z: s.at.z }; const m = this.mobs.get(s.id); return m ? { x: m.pos.x, y: m.pos.y + 2.4, z: m.pos.z } : null; }
  map(dot) { if (this.shops) for (const s of SHOPS) dot(s, '#ffd66b', 5); const c = this.S.c; if (c) for (const p of c.p) if (!p[2]) dot({ x: p[0], z: p[1] }, '#ffffff', 4.5); const h = this.hidden; if (h) dot(h, '#d59bff', 5); }

  // ---------- Villains on your side ----------
  get yielder() { if (this.me.car >= 0 || this.S.dead) return null; let b = null, d = 5; for (const o of this.mobs.values()) if (o.sur === 2) { const q = o.pos.distanceTo(this.me.pos); if (q < d) { d = q; b = o; } } return b; }
  recruit() { const o = this.yielder; if (!o) return false; this.send({ t: 'pal', id: o.id }); return true; }
  tag(o) {
    const s = o.sur || 0; if (o.tagged === s) return; o.tagged = s; o.tag?.removeFromParent(); o.tag = null; if (!s) return; const text = s === 1 ? '?' : s === 2 ? 'I give up!' : this.name(o.id), c = s === 1 ? '#ffd66b' : s === 2 ? '#ffffff' : '#8fe0ff';
    if (!this.tags.has(text)) { const t = this.picture(256, 64, x => { x.font = `700 ${s === 1 ? 60 : 40}px Bahnschrift, sans-serif`; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = '#0a0d11'; x.strokeText(text, 128, 50); x.fillStyle = c; x.fillText(text, 128, 50); }); this.tags.set(text, new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); }
    o.tag = new THREE.Sprite(this.tags.get(text)); o.tag.scale.set(2.4, 0.6, 1); o.tag.position.y = 2.75; o.root.add(o.tag);
  }

  drone(dt, t) {
    if (!this.has('drone')) { if (this.gary) { this.gary.removeFromParent(); this.gary = null; } return; } const me = this.me;
    if (!this.gary) { const g = this.gary = new THREE.Group(), a = new THREE.Mesh(this.ballG ||= new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#d9dfe3', roughness: 0.35, metalness: 0.5 })), e = new THREE.Mesh(this.ballG, new THREE.MeshBasicMaterial({ color: col('#7fe8ff', 2.4) })); g.scale.setScalar(0.72); a.scale.set(0.2, 0.14, 0.2); e.scale.setScalar(0.07); e.position.z = -0.17; g.add(a, e); g.userData.fans = [0, 1, 2, 3].map(i => { const f = new THREE.Mesh(this.boxG ||= new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#20262b' })); f.scale.set(0.3, 0.012, 0.035); f.position.set(i & 1 ? 0.24 : -0.24, 0.12, i & 2 ? 0.24 : -0.24); g.add(f); return f; }); this.scene.add(g); this.pos.copy(me.pos); this.gcd = 2; this.gtalk = 8; }
    const c = Math.cos(me.cy), s = Math.sin(me.cy); this.pos.lerp(V(me.pos.x - c * 1.15 + s * 0.5, me.pos.y + 2.25 + Math.sin(t * 2.3) * 0.12, me.pos.z + s * 1.15 + c * 0.5), 1 - Math.exp(-7 * dt)); if (this.pos.distanceTo(me.pos) > 30) this.pos.copy(me.pos); this.gary.position.copy(this.pos); this.gary.rotation.y = me.cy; this.gary.userData.fans.forEach((f, i) => { f.rotation.y = t * 38 * (i % 2 ? 1 : -1); });
    if (this.S.dead) return; this.gcd -= dt; this.gtalk -= dt; if (this.gcd < 0) { const o = this.nextTarget(this.pos, 26, new Set()); this.gcd = o ? 1.1 : 0.3; if (o && o.w === 'm') { this.fx.beam(this.pos.clone(), V(o.x, o.y + o.h * 0.6, o.z), '#7fe8ff'); this.snd.play('shot', 0.25); this.hit(o, 11, [0, 0.5, 0], 'pair'); if (this.gtalk < 0) { this.gtalk = 24 + Math.random() * 14; this.bubble('gary', tell('gary', DRONE)); } } }
  }
  step(dt, t) {
    const c = this.S.c, me = this.me; for (const o of this.mobs.values()) { this.tag(o); if (o.sur === 2 && o.body) { o.body.position.y = -0.3; o.arms?.forEach((a, i) => { a.rotation.x = 2.7 + Math.sin(t * 9 + i) * 0.12; }); } }
    this.drone(dt, t); if (this.arcade() && !this.arcade().game && !this.S.run) this.arcade().rain(this.world.realm === 7, t);
    for (const s of this.stalls) { const d = flat(s.s, me.pos); s.g.visible = d < 170; if (d < 45 && !s.keeper) { s.keeper = new Hero(s.s.who); if (s.keeper.gun) s.keeper.gun.visible = false; s.keeper.root.scale.setScalar(s.keeper.size || 1); s.keeper.root.position.set(0, 0, -0.55); s.keeper.root.rotation.y = Math.PI; s.keeper.setMood('happy'); s.g.add(s.keeper.root); } if (s.keeper) { s.keeper.root.visible = d < 60; if (d < 60) s.keeper.update(dt, t, { anim: 0, pitch: 0, speed: 0 }); } }
    if (c && c.k !== 'chase') { this.mark(c); this.marks.forEach((k, i) => { k.g.visible = c.k === 'parcels' ? !c.p[i]?.[2] : c.k === 'hold' ? true : i === c.got; if (k.spin) { k.spin.rotation.y = t * 1.5; k.spin.position.y = 1.1 + Math.sin(t * 2 + i) * 0.12; } if (k.hero && k.g.visible) { k.hero.root.rotation.y = Math.atan2(k.x - me.pos.x, k.z - me.pos.z); k.hero.update(dt, t, { anim: c.k === 'drive' ? 7 : 0, pitch: 0, speed: 0 }); } }); } else if (this.marks.length) this.unmark();
    const j = this.job; if (j?.trip && (j.trip -= dt) <= 0) { j.trip = 9; if (j.n < j.T.trip.length) this.line(j.T.who, j.T.trip[j.n++], 3.6); else j.trip = 0; }
  }
  hud() {
    put($('#cash').firstElementChild, '$' + this.cash); const S = this.S, out = [], left = S.role && Math.max(0, S.role.end - performance.now() / 1000);
    if (S.role) out.push(['role', S.role.bad ? `You are the traitor. Take down ${S.role.need - S.role.got} more of your crew (${clock(left)})` : `Somebody here is a traitor. Find them (${clock(left)})`]); if (S.role) out.push(['aim', S.mark ? `Your weapons hurt ${this.people.get(S.mark)?.name || 'a friend'}` : S.touch ? 'Look at a friend, then tap Turn on' : 'Look at a friend and press Y to turn on them']);
    if (this.secret) out.push(['secret', 'Secret: ' + SECRET[this.secret.k]]); if (S.c && this.has('star')) out.push(['star', `${S.touch ? '' : 'J: '}Stuck? Finish it for us (${this.has('star')})`]); const sig = JSON.stringify(out), box = $('#errand'); if (this.said !== sig) { this.said = sig; box.replaceChildren(...out.map(([k, s]) => { const e = el(k === 'star' ? 'button' : 'p', s, k); if (k === 'star') { e.type = 'button'; e.onclick = () => this.star(); } return e; })); } box.hidden = !out.length; $('#suspect').hidden = !S.role;
  }
}
