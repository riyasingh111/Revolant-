// City life as you see it: market stalls and money, tasks and their people, secret messages, villains on your side,
// your drone, and the traitor's private news. The rules are in life.js, the words in gossip.js.
import * as THREE from 'three';
import { SHOPS, GOODS, TWISTS, CHORE, priceOf } from './life.js';
import { TASK, AGENT, SECRET, GONE, PALS, QUIPS, DRONE, KEEPER, POOR, ROLE, MOM, PASS, AFTER } from './gossip.js';
import { cow, hen, thing } from './farm.js';
import { Hero } from './actors.js';
import { family } from './flesh.js';
import { HEROES, groundAt, collide } from './shared.js';
import { tell } from './tell.js';
import { glowMat, col } from './fx.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
const WHO = { nan: 'Nan', pip: 'Pip', mika: 'Mika', wren: 'Wren', idris: 'Idris' }, PLAIN = { g: 1, sp: 1, size: 1, cool: 1, gray: 0 }, clock = s => Math.floor(s / 60) + ':' + String(Math.max(0, Math.floor(s % 60))).padStart(2, '0');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), put = (e, s) => { if (e.textContent !== s) e.textContent = s; };

const T = c => TASK[c.k][c.v];
export class Town {
  // g: scene, fx, snd, me, S, mobs, people, world, store, send, caption, card, bubble, feed, faces(), id(), hit, nextTarget, arcade(), close()
  constructor(g) {
    Object.assign(this, g); this.gear = {}; this.cash = 0; this.agent = 0; this.open = false; this.job = null; this.secret = null; this.stalls = []; this.marks = []; this.tags = new Map(); this.waits = []; this.twist = 0; this.gary = null; this.pos = V(); this.moms = new Map(); this.pops = []; this.walk = null; this.load = null; this.prey = null;
    $('#shop').addEventListener('click', e => { const b = e.target.closest('[data-good]'); if (b) this.buy(b.dataset.good); else if (e.target.closest('.out')) this.close(); });
  }
  has(k) { return this.gear[k] || 0; }
  get purse() { try { return JSON.parse(this.store.get('purse', 'null')) || undefined; } catch { return undefined; } }
  save() { if (this.S.room && !this.S.room.versus) this.store.set('purse', JSON.stringify({ cash: this.cash, gear: this.gear, agent: this.agent })); }
  after(s, fn) { this.waits.push(setTimeout(() => this.S.playing && fn(), s * 1000)); }

  enter(m) {
    this.clear(); this.shops = !m.game && this.S.run?.type !== 'cup' && m.quest === undefined; this.agent = this.purse?.agent || 0; if (!m.game && m.twist) this.bend(m.twist); if (this.shops) this.build(); $('#cash').hidden = false; if ((this.shops || m.quest > 4) && !m.versus) this.after(2.5, () => this.mother(this.id(), this.pick()));
    if (m.traitor) this.after(6, () => this.caption('One of you may turn on the others. Trust carefully.', 4));
  }
  clear() {
    this.waits.splice(0).forEach(clearTimeout); this.unmark(); this.walker(null); this.carry(null); for (const o of this.moms.values()) { o.h.dispose(); o.shoe?.removeFromParent(); } this.moms.clear(); for (const p of this.pops.splice(0)) p.o.removeFromParent(); this.stalls.splice(0).forEach(s => { s.keeper?.dispose(); s.g.removeFromParent(); }); this.gary?.removeFromParent(); this.gary = null; this.job = this.secret = null; this.S.role = null; this.S.mark = 0; this.S.c = undefined; this.twist = 0; this.gear = {}; this.cash = 0; this.bend(0); this.arcade()?.rain(false); $('#errand').hidden = $('#mark2').hidden = $('#shop').hidden = $('#suspect').hidden = $('#cash').hidden = true;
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
  visit() { return this.enterShop(SHOPS[1]); }
  // Whoever is on this street and is speaking right now.
  mouth(who) { const me = this.me.pos, all = who === 'mom' ? [...this.moms.values()].filter(o => o.on).map(o => o.h) : [...this.stalls.filter(s => s.keeper && s.s.who === who && flat(s.s, me) < 20).map(s => s.keeper), this.walk?.h, this.prey]; return all.find(h => h && (who === 'mom' || h.hero === who))?.mouth || null; }
  enterShop(at) { const s = at || this.shop; if (!s) return false; this.at = s; this.hello = tell('keep.' + s.who, KEEPER[s.who]); this.draw(); this.snd.as(s.who, this.hello); return true; }
  draw() {
    const s = this.at, box = $('#shop'); if (!s) return; const head = el('header'), im = el('img'), say = el('div'); im.src = this.faces()[s.who]; im.alt = ''; say.append(el('h2', s.n), el('p', this.hello)); head.append(im, say, el('strong', '$' + this.cash)); const focus = box.contains(document.activeElement) && document.activeElement.dataset.good, list = el('div', undefined, 'goods');
    for (const of of ['Health', 'Guns', 'Gadgets', 'Powers']) { const sec = el('section'); sec.append(el('h3', of)); for (const [k, g] of Object.entries(GOODS)) if (g.of === of) { const n = this.has(k), full = g.max && n >= g.max, cost = priceOf(k, n), b = el('button'); b.type = 'button'; b.dataset.good = k; b.className = full ? 'mine' : cost > this.cash ? 'poor' : ''; b.append(el('b', g.n), el('em', full ? 'Yours' : '$' + cost), el('span', g.d + (g.max > 1 && n && !full ? `. You have ${n}` : ''))); sec.append(b); } list.append(sec); }
    const out = el('button', 'Back to the street', 'out'); out.type = 'button'; box.replaceChildren(head, list, out); box.hidden = false; (focus ? box.querySelector(`[data-good=${focus}]`) : box.querySelector('[data-good]')).focus({ preventScroll: true });
  }
  buy(k) { const n = this.has(k), g = GOODS[k]; if (g.max && n >= g.max) return; if (priceOf(k, n) > this.cash) { this.hello = tell('poor', POOR); this.snd.play('ui'); this.draw(); return; } this.send({ t: 'buy', k }); }

  // ---------- News from the rules ----------
  line(who, s, sec = 4, x) { if (who === 'love') who = x?.who || 'pip'; this.caption(s, sec, who === 'mom' ? this.momOf(x?.hero) : WHO[who] || who); this.snd.as(who, s); }
  momOf(h) { return `${HEROES[h]?.name || 'Hero'}'s mom`; }
  hear(m) {
    switch (m.t) {
      case 'gear': this.gear = m.gear; this.cash = m.cash; this.me.max = m.max; this.save(); if (m.got === 'spared') { this.caption('Second wind! Do not waste it.', 3); this.fx.ring(this.me.pos, 5, '#ffe27a', 0.8); this.snd.play('chime'); } else if (m.got) { this.snd.play('chime'); this.hello = tell('keep.' + (this.at?.who || 'nan'), KEEPER[this.at?.who || 'nan']); } if (!$('#shop').hidden) this.draw(); return true;
      case 'cash': { const c = $('#cash'), e = el('em', (m.d < 0 ? '-$' : '+$') + Math.abs(m.d)); this.cash = m.n; this.save(); while (c.querySelectorAll('em').length > 2) c.querySelector('em').remove(); c.append(e); setTimeout(() => e.remove(), 1300); if (m.why) this.feed(`${m.why}: ${m.d < 0 ? '-$' : '$'}${Math.abs(m.d)}`); return true; }
      case 'task': this.task(m); return true;
      case 'mom': this.momSays(m); return true;
      case 'pass': this.passBy(m); return true;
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
    const T = TASK[m.k][m.v]; if (m.s === 'go') { this.job = { k: m.k, v: m.v, T, x: m, trip: m.k === 'chore' ? 25 : m.k === 'rescue' ? 16 : 0, n: 0 }; this.carry(null); this.card(m.k === 'chore' ? 'A message from your mother' : m.k === 'rescue' ? `${WHO[m.who]} has been taken` : 'Somebody needs you', T.title); if (m.k === 'rescue') this.feed(`Villains took ${WHO[m.who]}${m.rel === 'friend' ? '' : `, ${m.of}'s ${m.rel === 'love' ? 'partner' : 'crush'}`}`); this.snd.play(m.k === 'chore' ? 'chime' : 'horn', 0.4); const j = this.job; this.after(2.2, () => this.job === j && this.line(T.who, T.open[0], 5, m)); this.after(7, () => this.job === j && this.line(T.who, T.open[1], 5, m)); return; }
    if (m.s === 'on') { this.snd.play('chime'); if (this.job && m.k === 'drive') this.job.trip = 2; if (m.k === 'chore') this.did(m); if (m.k === 'rescue') { if (this.job) this.job.trip = 0; this.caption(`${WHO[m.who]} is free! Go to ${WHO[m.who]}!`, 3); } if (m.at) { const p = V(m.at[0], 1, m.at[1]); this.fx.burst(p, '#ffe27a', 50, 8, 0.35, 0.9); this.fx.ring(p, 5, '#ffe27a', 0.7); } return; }
    this.job = null; if (m.k === 'rescue' && m.s === 'won') this.thanks(m); this.unmark(); this.carry(null); this.line(T.who, m.s === 'won' ? T.won : T.lost, 5, m); this.snd.play(m.s === 'won' ? 'chime' : 'stone', 0.8); if (m.s === 'won') { this.fx.ring(this.me.pos, 8, '#ffe27a', 0.9); this.fx.burst(this.me.pos.clone().setY(this.me.pos.y + 2), '#ffe27a', 90, 11, 0.4, 1.3); }
  }
  name(k) { return PALS[k % PALS.length]; }
  quip(m) { const s = QUIPS[m.k][m.n % QUIPS[m.k].length], n = this.name(m.id); if (['yield', 'join'].includes(m.k)) this.after(0.2, () => { this.bubble(m.id, s); this.snd.as('husk', s); if (m.k === 'join') { const o = this.mobs.get(m.id); if (o) { this.fx.ring(o.pos, 4, '#4fd0ff', 0.8); this.snd.play('chime'); } this.feed(`${n} joined your side`); } }); else { this.caption(s, 3.5, m.k === 'off' ? 'A former villain' : n); this.snd.as('husk', s); if (m.k === 'betray') { this.snd.play('horn', 0.6); this.feed(`${n} has changed sides again`); } } }
  whisper(m) {
    if (m.s === 'gone') { this.secret = null; this.caption(tell('gone', GONE), 4, 'Unknown number'); return; } const A = AGENT[m.n % AGENT.length];
    if (m.s === 'new') { this.secret = { k: m.k, id: m.id, at: m.at && { x: m.at[0], y: m.at[1], z: m.at[2] } }; this.agent = m.n; this.snd.play('ui'); if (!this.job) this.caption(A[0], 6, 'Unknown number'); return; }
    this.secret = null; this.agent = m.n + 1; this.save(); this.snd.play('chime'); this.caption(A[1], 6, m.n % AGENT.length === AGENT.length - 1 ? 'Nan' : 'Unknown number');
  }

  // ---------- Mom ----------
  // Made early and kept out of sight, so that nothing stutters when she storms in.
  mother(pid, hero) {
    let o = this.moms.get(pid); if (o && o.hero === hero) return o; if (o) { o.h.dispose(); o.shoe?.removeFromParent(); } const h = new Hero(family(hero)); if (h.gun) h.gun.visible = false; h.root.scale.setScalar(h.size); h.root.visible = false; this.scene.add(h.root); o = { h, hero, pid, pos: V(), on: false, t: 0, face: V(), throws: [], left: 0 }; this.moms.set(pid, o); return o;
  }
  whose(pid) { return pid === this.id() ? this.me.pos : this.people.get(pid)?.pos; }
  momSays(m) {
    const p = this.whose(m.id), mine = m.id === this.id(); if (!p || this.quiet()) return; let o = this.moms.get(m.id); const close = mine || p.distanceTo(this.me.pos) < 45, pickOf = L => L[m.n % L.length], hero = m.hero || o?.hero, who = `${HEROES[hero]?.name || 'Hero'}'s mom`, talk = (s, sec) => { if (!close) return; this.caption(s, sec, who); this.snd.as('mom', s); };
    if (m.s === 'in') { o = this.mother(m.id, m.hero); const a = mine ? this.me.cy : 0; o.pos.set(p.x - Math.sin(a) * 2.6 + Math.cos(a) * 1.6, 0, p.z - Math.cos(a) * 2.6 - Math.sin(a) * 1.6); o.pos.y = groundAt(this.city, o.pos.x, o.pos.z, p.y); o.on = true; o.t = 0; o.left = 0; o.h.root.visible = true; o.h.setMood('angry'); if (o.h.slipper) o.h.slipper.visible = true; this.fx.ring(o.pos.clone().setY(o.pos.y + 0.2), 5, '#ff8fb4', 0.7); this.fx.burst(o.pos.clone().setY(o.pos.y + 1), '#ff8fb4', 60, 8, 0.35, 0.9); if (close) this.snd.play('horn', 0.7); if (mine) { this.card('Somebody told your mother', 'Mom'); this.fx.shake = Math.max(this.fx.shake, 0.4); } this.after(0.9, () => talk(m.n % 3 ? pickOf(MOM.in) : MOM.hero[m.hero] || pickOf(MOM.in), 2.8)); return; }
    if (!o?.on) return; if (m.s === 'bye') { o.h.setMood('happy'); o.left = 3.4; talk(pickOf(MOM.bye), 3.6); return; }
    if (m.s === 'bonk') { talk(pickOf(MOM.bonk), 2.8); this.fling(o, () => this.whose(m.id), () => { if (mine) { this.me.vel.y = Math.max(this.me.vel.y, 5); this.me.ground = false; this.fx.shake = Math.max(this.fx.shake, 0.35); } }); return; }
    if (m.s === 'slap') { if (!m.i) talk(pickOf(MOM.slap), 3.4); this.fling(o, () => this.mobs.get(m.m)?.pos, () => this.mobs.has(m.m) && close && this.bubble(m.m, MOM.foe[(m.n * 5 + m.i) % MOM.foe.length])); }
  }
  // The slipper always finds you, and it always comes back.
  fling(o, at, hit) {
    if (!o.shoe) { o.shoe = o.h.slipper.clone(); o.shoe.scale.setScalar(1.5); o.shoe.visible = false; this.scene.add(o.shoe); } o.throws.push({ at, hit, t: 0, from: V(o.pos.x, o.pos.y + 1.55, o.pos.z), to: V() }); this.snd.play('whoosh', 0.6);
  }
  pop(at, s) {
    const k = 'pop' + s; if (!this.tags.has(k)) this.tags.set(k, this.picture(512, 192, x => { x.translate(256, 106); x.rotate(-0.09); x.font = 'italic 900 118px Impact, Bahnschrift, sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = '#1a0d12'; x.strokeText(s, 0, 36); x.fillStyle = '#ffd84a'; x.fillText(s, 0, 36); }));
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tags.get(k), transparent: true, depthTest: false, depthWrite: false, fog: false })); o.position.copy(at); this.scene.add(o); this.pops.push({ o, t: 0 });
  }
  momStep(dt, t) {
    for (let i = this.pops.length - 1; i >= 0; i--) { const p = this.pops[i]; p.t += dt; const k = Math.min(1, p.t / 0.12), s = 2.1 * (k + Math.sin(k * Math.PI) * 0.35); p.o.scale.set(s, s * 0.375, 1); p.o.position.y += dt * 0.7; p.o.material.opacity = Math.min(1, (0.85 - p.t) * 4); if (p.t > 0.85) { p.o.removeFromParent(); p.o.material.dispose(); this.pops.splice(i, 1); } }
    for (const o of this.moms.values()) {
      if (!o.on) continue; const p = this.whose(o.pid), end = () => { o.on = false; o.h.root.visible = false; o.throws = []; if (o.shoe) o.shoe.visible = false; }; o.t += dt; if (!p || o.t > 16) { end(); continue; }
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz) || 1, go = !o.left && d > 3.2, v = go ? Math.min(24, 6 + (d - 3.2) * 4) : 0; if (d > 40) o.pos.set(p.x + 2, p.y, p.z + 1); else if (go) { o.pos.x += dx / d * v * dt; o.pos.z += dz / d * v * dt; } const g = groundAt(this.city, o.pos.x, o.pos.z, Math.max(o.pos.y, p.y) + 0.5); o.pos.y += (g - o.pos.y) * Math.min(1, dt * 10);
      const T = o.throws[0]; let look = p; if (T) {
        const q = T.at() || (T.last && T.last.clone().setY(T.last.y - 1.3)); if (!q) { o.throws.shift(); o.shoe.visible = false; o.h.slipper.visible = true; } else {
          look = q; T.t += dt; T.last = (T.last || V()).set(q.x, q.y + 1.3, q.z); const hand = T.from.set(o.pos.x, o.pos.y + 1.5, o.pos.z), there = 0.35, back = 0.27; if (!T.done && T.t >= there) { T.done = true; this.pop(T.last.clone().setY(T.last.y + 0.9), ['BONK!', 'SMACK!', 'THWAP!'][Math.floor(Math.random() * 3)]); this.fx.burst(T.last.clone(), '#ffd84a', 26, 7, 0.28, 0.5); this.snd.play('hit', 0.9); T.hit(); }
          const k = T.done ? 1 - Math.min(1, (T.t - there) / back) : T.t / there; o.shoe.position.lerpVectors(hand, T.last, k); o.shoe.position.y += Math.sin(k * Math.PI) * 0.9; o.shoe.rotation.set(T.t * 22, T.t * 9, 0); o.shoe.visible = true; o.h.slipper.visible = false; if (T.t > there + back) { o.throws.shift(); o.shoe.visible = false; o.h.slipper.visible = true; }
        }
      }
      const yaw = Math.atan2(o.pos.x - look.x, o.pos.z - look.z), turn = Math.atan2(Math.sin(yaw - o.h.root.rotation.y), Math.cos(yaw - o.h.root.rotation.y)); o.h.root.rotation.y += turn * Math.min(1, dt * 12); o.h.root.position.copy(o.pos); if (o.left) { o.left -= dt; if (o.left <= 0) { this.fx.burst(o.pos.clone().setY(o.pos.y + 1), '#ff8fb4', 60, 8, 0.35, 0.9); this.fx.ring(o.pos.clone(), 4, '#ff8fb4', 0.6); end(); continue; } }
      o.h.update(dt, t, { anim: (v > 2 ? 1 : 0) | (o.left ? 0 : 16), pitch: o.left ? 0 : Math.sin(t * 13) * 0.22 + 0.35, speed: Math.min(v, 16) });
    }
  }

  // ---------- Chores ----------
  chore(k, i, c, now, dt, t) {
    const seq = Array.isArray(T(c).goal), me = this.me; k.g.visible = k.item ? i >= c.got : seq || !now?.[2]; for (const m of k.lit) m.visible = (seq ? i === c.got : true) && !(k.what === 'hen' && m === k.lit[0]); if (!k.g.visible) return;
    if (k.what === 'hen' && now) { const dx = now[0] - k.x, dz = now[1] - k.z; if (Math.hypot(dx, dz) > 0.02) k.prop.rotation.y = Math.atan2(dx, dz); const q = 1 - Math.exp(-14 * dt); k.x += dx * q; k.z += dz * q; k.g.position.set(k.x, 0, k.z); if (now[3] && !k.was) this.snd.play('cluck', Math.max(0, 1 - flat(k, me.pos) / 40)); k.was = now[3]; }
    k.prop?.userData.step?.(k.what === 'cow' ? t : t + i, k.what === 'cow' ? c.got > 1 : now?.[3]); if (k.hero) { k.hero.root.rotation.y = Math.atan2(k.x - me.pos.x, k.z - me.pos.z); k.hero.update(dt, t, { anim: i === c.got ? 7 : 0, pitch: 0, speed: 0 }); }
  }
  did(m) { const kind = CHORE[m.v]; if (kind === 'cow') { this.carry(m.got === 1 ? 'hay' : m.got === 2 ? 'milk' : null, m.by); if (m.got === 2) { this.snd.play('moo', 0.9); this.pop(V(m.at[0], 2.9, m.at[1]), 'MOO!'); } } else if (kind === 'rubbish') this.carry(m.got < 3 ? 'bag' : null, m.by); else if (kind === 'hens') { this.snd.play('cluck'); this.pop(V(m.at[0], 1.9, m.at[1]), 'BAWK!'); } }
  carry(kind, by) { this.load?.g.removeFromParent(); this.load = null; if (kind) { this.load = { g: thing(kind), by }; this.load.g.scale.setScalar(0.78); this.scene.add(this.load.g); } }
  held(dt, t) { const l = this.load; if (!l) return; const p = this.whose(l.by); l.g.visible = !!p; if (p) { l.g.position.set(p.x, p.y + 2.12 + Math.abs(Math.sin(t * 6)) * 0.05, p.z); l.g.rotation.set(Math.sin(t * 5) * 0.05, l.by === this.id() ? this.me.yaw : t * 0.3, Math.sin(t * 3.1) * 0.07); } }

  // ---------- Over a villain's shoulder ----------
  taken(c, dt, t) {
    const o = this.mobs.get(c.m); if (!o) return; if (!this.prey) { this.prey = new Hero(c.x?.who || 'pip'); if (this.prey.gun) this.prey.gun.visible = false; this.prey.root.scale.setScalar(this.prey.size || 1); this.scene.add(this.prey.root); this.preyT = 3; }
    const h = this.prey, y = o.root?.rotation.y ?? 0; h.root.rotation.set(-1.35 + Math.sin(t * 9) * 0.08, y + Math.PI / 2, Math.sin(t * 7) * 0.12, 'YXZ'); h.root.position.set(o.pos.x - Math.cos(y) * 0.95, o.pos.y + 1.95, o.pos.z + Math.sin(y) * 0.95); h.setMood('shock'); h.update(dt, t, { anim: 1, pitch: 0, speed: 7 }); if ((this.preyT -= dt) < 0) { this.preyT = 5; this.pop(V(o.pos.x, o.pos.y + 3.2, o.pos.z), 'HELP!'); }
  }
  thanks(m) { const k = this.marks.find(q => q.hero); if (k) { const h = k.hero; k.hero = null; h.root.position.set(k.x, 0, k.z); h.setMood('happy'); this.scene.add(h.root); this.walker({ h, pos: V(k.x, 0, k.z), dir: V(Math.sign(m.who.length % 2 - 0.5), 0, 0), t: 0, y: 0, hold: 10.5 }); } const at = k ? V(k.x, 2, k.z) : this.me.pos.clone(), col_ = m.rel === 'friend' ? '#ffe27a' : '#ff6f9f'; this.fx.burst(at, col_, 80, 6, 0.4, 1.6); this.fx.ring(at.clone().setY(0.3), 6, col_, 0.9); if (m.rel !== 'friend') this.pop(at.clone().setY(3), 'MWAH!'); this.after(5.4, () => this.line('love', tell('after.' + m.rel, AFTER[m.rel]), 4.5, m)); }

  // ---------- Somebody walks past ----------
  walker(o) { this.walk?.h.dispose(); this.walk = o; }
  passBy(m) {
    const p = this.whose(m.id), me = this.me, mine = m.id === this.id(); if (!p || this.quiet() || (mine && this.beside()) || (!mine && p.distanceTo(me.pos) > 40)) return; const L = PASS[m.rel][m.why], say = L[m.n % L.length], a = mine ? me.cy : 0, f = V(-Math.sin(a), 0, -Math.cos(a)), r = V(Math.cos(a), 0, -Math.sin(a)), h = new Hero(m.who); if (h.gun) h.gun.visible = false; h.root.scale.setScalar(h.size || 1); h.setMood('happy'); this.scene.add(h.root); const s = m.n % 2 ? 1 : -1, pos = p.clone().addScaledVector(f, 5.5).addScaledVector(r, 9 * s); collide(this.city, pos, 0.4); this.walker({ h, pos, dir: r.multiplyScalar(-s), t: 0, y: p.y });
    const w = this.walk, on = fn => () => this.walk === w && fn(); this.after(1.6, on(() => { this.caption(say[0], 3.2, WHO[m.who]); this.snd.as(m.who, say[0]); this.fx.burst(w.pos.clone().setY(w.pos.y + 2), '#ff6f9f', 16, 2, 0.3, 1.4); })); this.after(4.9, on(() => { this.caption(say[1], 3.2, mine ? 'You, out loud' : this.people.get(m.id)?.name || 'Your friend'); if (mine) this.snd.as(this.pick(), say[1]); })); if (say[2]) this.after(8.2, () => { this.caption(say[2], 3.2, this.momOf(mine ? this.pick() : this.people.get(m.id)?.hero)); this.snd.as('mom', say[2]); });
    if (m.rel === 'love') this.after(3.2, on(() => { this.fx.ring(p.clone().setY(p.y + 0.2), 3, '#ffb07a', 0.6); this.snd.play('chime', 0.7); }));
  }
  walkStep(dt, t) {
    const w = this.walk; if (!w) return; w.t += dt; const stop = w.hold ? w.t < w.hold : w.t > 2 && w.t < 7.4, v = stop ? 0 : 2.6, me = this.me; w.pos.addScaledVector(w.dir, v * dt); collide(this.city, w.pos, 0.4); const g = groundAt(this.city, w.pos.x, w.pos.z, Math.max(w.pos.y, w.y) + 0.5); w.pos.y += (g - w.pos.y) * Math.min(1, dt * 9); const yaw = stop ? Math.atan2(w.pos.x - me.pos.x, w.pos.z - me.pos.z) : Math.atan2(-w.dir.x, -w.dir.z), d = yaw - w.h.root.rotation.y; w.h.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 8); w.h.root.position.copy(w.pos); w.h.update(dt, t, { anim: stop ? (w.hold && w.t < 4 ? 7 : 0) : 1, pitch: 0, speed: v }); if (w.t > (w.hold ? w.hold + 5 : 12)) this.walker(null);
  }

  // ---------- Friends you may have to turn on ----------
  suspect() {
    const S = this.S, me = this.me; if (!S.role || S.dead) return; let b = null, best = 0.35; for (const p of this.people.values()) if (p.id !== this.id() && p.pos && p.hp > 0) { const d = flat(p.pos, me.pos) || 1, k = ((p.pos.x - me.pos.x) * -Math.sin(me.cy) + (p.pos.z - me.pos.z) * -Math.cos(me.cy)) / d - d / 300; if (d < 70 && k > best) { best = k; b = p; } }
    if (!b || b.id === S.mark) { if (S.mark) this.caption('Weapons down.', 1.5); else this.caption('Look at a friend first.', 1.5); S.mark = 0; } else { S.mark = b.id; this.caption(`You turn on ${b.name}. Now your weapons hurt them.`, 3); this.snd.play('slash'); }
  }

  // ---------- What the task looks like ----------
  unmark() { for (const k of this.marks.splice(0)) { k.hero?.dispose(); k.prop?.userData.own?.dispose(); k.g.removeFromParent(); } this.sig = ''; this.prey?.dispose(); this.prey = null; }
  mark(c) {
    const sig = c.k + c.v + (c.k === 'chore' ? '' : c.p.map(p => p[0]).join()); if (sig === this.sig) return; this.unmark(); this.sig = sig; const T = TASK[c.k][c.v], beam = this.beamG ||= new THREE.CylinderGeometry(0.1, 0.3, 40, 12, 1, true).translate(0, 23.4, 0), light = this.beamM ||= new THREE.MeshBasicMaterial({ color: col('#ffd28a', 1), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), ring = this.ringG ||= new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(-Math.PI / 2);
    c.p.forEach(([x, z], i) => {
      const g = new THREE.Group(), k = { g, x, z }, r = { drive: i ? 12 : 3, parcels: 1.6, hold: 13, race: 9, chore: CHORE[c.v] === 'hens' ? 0.7 : 2.2, rescue: 2.6 }[c.k], who = T.who === 'mom' ? family(c.x?.hero) : T.who === 'love' ? c.x?.who || 'pip' : T.who; g.position.set(x, 0, z); const lit = new THREE.Mesh(beam, light); g.add(lit); const o = new THREE.Mesh(ring, this.ringM ||= glowMat(col('#ffd28a', 1.8), 0.9)); o.scale.setScalar(r); o.position.y = 0.15; g.add(o); if (c.k === 'chore') {
        const kind = CHORE[c.v], what = kind === 'cow' ? ['hay', 'cow', 'mom'][i] : kind === 'rubbish' ? ['bag', 'bag', 'bin'][i] : kind === 'hens' ? 'hen' : 'sheet'; k.lit = [lit, o]; k.item = what === 'hay' || what === 'bag'; k.what = what; if (kind === 'hens') { lit.visible = false; } if (what === 'mom') { k.hero = new Hero(who); k.hero.root.scale.setScalar(k.hero.size); g.add(k.hero.root); } else { k.prop = what === 'cow' ? cow() : what === 'hen' ? hen(i) : thing(what, i); if (what === 'cow') k.prop.position.x = 0.4; g.add(k.prop); if (what !== 'hen') k.prop.rotation.y = what === 'sheet' ? Math.atan2(this.me.pos.x - x, this.me.pos.z - z) : i * 1.3 + x; }
      } if (c.k === 'rescue') { k.hero = new Hero(who); k.hero.root.scale.setScalar(k.hero.size || 1); g.add(k.hero.root); }
      if (c.k === 'parcels') { const b = k.spin = new THREE.Mesh(this.boxG ||= new THREE.BoxGeometry(1, 1, 1), this.mats?.wood || light), s = new THREE.Mesh(this.boxG, this.ribbon ||= new THREE.MeshBasicMaterial({ color: col('#ffb02e', 1.5) })); b.scale.set(0.8, 0.55, 0.5); s.scale.set(0.16, 1.04, 1.04); b.add(s); b.position.y = 1.1; b.castShadow = true; g.add(b); }
      if ((c.k === 'drive' && !i) || c.k === 'hold') { k.hero = new Hero(who); if (k.hero.gun) k.hero.gun.visible = false; k.hero.root.scale.setScalar(k.hero.size || 1); g.add(k.hero.root); }
      if (c.k === 'hold') { const m = this.mats || {}, a = new THREE.Mesh(this.boxG, m.dark || light); a.position.set(1.4, 2.5, 0); a.scale.set(0.14, 5, 0.14); a.castShadow = true; g.add(a); }
      this.scene.add(g); this.marks.push(k);
    });
  }
  goal() {
    const c = this.S.c, T = c && TASK[c.k][c.v]; if (!c) return ''; const g = (Array.isArray(T.goal) ? T.goal[Math.min(c.got, T.goal.length - 1)] : T.goal).replace('{n}', WHO[c.x?.who] || ''), n = c.k === 'chore' && !Array.isArray(T.goal) ? `, ${c.got} of ${c.need}` : { parcels: `, ${c.got} of ${c.need}`, race: `, ${c.got} of ${c.need}`, hold: `, ${c.got}%` }[c.k] || ''; return `${g}${n} (${clock(c.t)})`;
  }
  where(realm) { return this.twist ? TWISTS[this.twist].n : realm; }
  get target() {
    const c = this.S.c; if (!c) return null; if (c.k === 'chase' || (c.k === 'rescue' && !c.got)) { const m = this.mobs.get(c.m); return m ? { x: m.pos.x, y: m.pos.y + 2, z: m.pos.z } : null; } if (c.k === 'rescue') return c.p[0] ? { x: c.p[0][0], y: 2, z: c.p[0][1] } : null; if (c.k === 'drive' || c.k === 'race' || (c.k === 'chore' && Array.isArray(T(c).goal))) { const p = c.p[c.got]; return p ? { x: p[0], y: 2, z: p[1] } : null; }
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
    this.momStep(dt, t); this.drone(dt, t); if (this.arcade() && !this.arcade().game && !this.S.run) this.arcade().rain(this.world.realm === 7, t);
    for (const s of this.stalls) { const d = flat(s.s, me.pos); s.g.visible = d < 170; if (d < 45 && !s.keeper) { s.keeper = new Hero(s.s.who); if (s.keeper.gun) s.keeper.gun.visible = false; s.keeper.root.scale.setScalar(s.keeper.size || 1); s.keeper.root.position.set(0, 0, -0.55); s.keeper.root.rotation.y = Math.PI; s.keeper.setMood('happy'); s.g.add(s.keeper.root); } if (s.keeper) { s.keeper.root.visible = d < 60; if (d < 60) s.keeper.update(dt, t, { anim: 0, pitch: 0, speed: 0 }); } }
    this.held(dt, t); this.walkStep(dt, t); if (c && c.k === 'rescue' && !c.got) this.taken(c, dt, t); else if (this.prey) { this.prey.dispose(); this.prey = null; }
    if (c && c.k !== 'chase' && c.p.length) { this.mark(c); this.marks.forEach((k, i) => { const now = c.p[i]; if (c.k === 'chore') { this.chore(k, i, c, now, dt, t); return; } k.g.visible = c.k === 'parcels' ? !c.p[i]?.[2] : c.k === 'hold' || c.k === 'rescue' ? true : i === c.got; if (k.spin) { k.spin.rotation.y = t * 1.5; k.spin.position.y = 1.1 + Math.sin(t * 2 + i) * 0.12; } if (k.hero && k.g.visible) { k.hero.root.rotation.y = Math.atan2(k.x - me.pos.x, k.z - me.pos.z); k.hero.update(dt, t, { anim: c.k === 'drive' || c.k === 'rescue' ? 7 : 0, pitch: 0, speed: 0 }); } }); } else if (this.marks.length) this.unmark();
    const j = this.job; if (j?.trip && (j.trip -= dt) <= 0) { j.trip = 9; if (j.n < j.T.trip.length) this.line(j.T.who, j.T.trip[j.n++], 3.6, j.x); else j.trip = 0; }
  }
  // Gold arrows to the secret, for whoever wants them.
  lead() { if (!this.hidden || this.hunt) return false; this.hunt = true; return true; }
  hud() {
    put($('#cash').firstElementChild, '$' + this.cash); const S = this.S, out = [], left = S.role && Math.max(0, S.role.end - performance.now() / 1000);
    if (S.role) out.push(['role', S.role.bad ? `You are the traitor. Take down ${S.role.need - S.role.got} more of your crew (${clock(left)})` : `Somebody here is a traitor. Find them (${clock(left)})`]); if (S.role) out.push(['aim', S.mark ? `Your weapons hurt ${this.people.get(S.mark)?.name || 'a friend'}` : S.touch ? 'Look at a friend, then tap Turn on' : 'Look at a friend and press Y to turn on them']);
    if (!this.secret) this.hunt = false; if (this.secret) out.push(['secret', 'Secret: ' + SECRET[this.secret.k]]); if (this.hidden && this.secret.k !== 'bug' && !this.hunt) out.push(['star', (S.touch || this.busyJ?.() ? '' : 'J: ') + 'Show me where']); const sig = JSON.stringify(out), box = $('#errand'); if (this.said !== sig) { this.said = sig; box.replaceChildren(...out.map(([k, s]) => { const e = el(k === 'star' ? 'button' : 'p', s, k); if (k === 'star') { e.type = 'button'; e.onclick = () => this.lead(); } return e; })); } box.hidden = !out.length; $('#suspect').hidden = !S.role;
  }
}
