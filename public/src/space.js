// Star Battle: flying a ship, its guns and tricks, and what the server says about the fight.
import * as THREE from 'three';
import { SPACE, HEROES } from './shared.js';
import { HeroShip, metal } from './ships.js';
import { Sky } from './sky.js';
import { Gate } from './gate.js';
import { glowMat, col, shell } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, UP = V(0, 1, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const SHIPKIT = { q: { n: 'Seekers', cd: 6, icon: 'swarm' }, e: { n: 'Barrel roll', cd: 9, icon: 'rewind' }, r: { n: 'Nova', icon: 'whitenight' } };

function label(name, color) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 48; x.font = '700 30px Bahnschrift, sans-serif'; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillStyle = color; x.fillText(name, 128, 34); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, sizeAttenuation: false })); s.scale.set(0.2, 0.0375, 1); s.position.y = 4; return s; }

export class Space {
  // g is what the game lends us: renderer, camera, me, S, people, mobs, keys, mouse, pad, snd, send, hit, caption, number, cross, streak, fx, bodycam, small, calm, id(), hero(), touch()
  constructor(g) { Object.assign(this, g); this.on = false; this.scene = new THREE.Scene(); this.sky = new Sky(this.renderer, this.scene, this.small); this.gate = null; this.seekers = []; this.wrecks = []; this.lock = null; this.pt = V(); this.now = 0; }
  get color() { return HEROES[this.hero()].color; }

  enter(sector) { this.on = true; this.sky.set(sector); this.fx.move(this.scene, true); this.ship = new HeroShip(this.color); this.scene.add(this.ship.root); Object.assign(this, { bank: 0, roll: 0, ready: 0, edge: 0, lead: 0, turnY: 0, turnX: 0, boost: false, last: { cy: this.me.cy, p: 0 } }); Object.assign(this, { rings: null, flown: 0, turned: 0, boosted: 0, shots: 0, seeked: false, keyT: -9, kx: 0, ky: 0, thin: 0, warm: 0.4 }); this.mouse.at = null; this.home(); }
  home(at = [0, 0, 150]) { const m = this.me; m.pos.set(...at); m.vel.set(0, 0, -30); m.pitch = 0; m.cy = m.yaw = 0; if (this.last) this.last = { cy: 0, p: 0 }; }
  exit(city) { if (!this.on) return; this.on = false; this.unring(); this.arrow?.removeFromParent(); const h = document.querySelector('#hint'); h.textContent = ''; h.hidden = true; this.fx.move(city, false); this.ship?.dispose(); this.ship = null; this.shut(); for (const s of this.seekers.splice(0)) { s.m.removeFromParent(); s.m.material.dispose(); } for (const w of this.wrecks.splice(0)) w.m.removeFromParent(); this.lock = null; }
  drop(p) { p.ship?.dispose(); p.ship = null; }
  shut() { this.gate?.dispose(); this.gate = null; }
  openAt(p) { this.shut(); this.gate = new Gate(15, ...this.sky.look.gate); this.gate.root.position.set(...p); this.gate.root.lookAt(this.me.pos); this.scene.add(this.gate.root); this.snd.play('ult', 0.6); }

  // ---------- Flight school: rings to follow, an arrow to the next thing, one line that says what to do ----------
  school() {
    const me = this.me, f = V(-Math.sin(me.cy), 0, -Math.cos(me.cy)), r = V(Math.cos(me.cy), 0, -Math.sin(me.cy)), G = this.ringG ||= new THREE.TorusGeometry(11, 0.55, 8, 44), P = [];
    [[70, 0, 0], [145, 20, 5], [220, 4, 12], [295, -24, 3], [370, -6, -4]].forEach(([d, x, y]) => {
      const p = V().copy(me.pos).addScaledVector(f, d).addScaledVector(r, x); p.y += y; if (p.length() > SPACE - 30) return;
      for (let k = 0; k < 8; k++) { const o = this.sky.list.find(o => p.distanceTo(o) < o.r + 15); if (!o) break; const n = V().copy(p).sub(o); if (n.lengthSq() < 0.01) n.set(0, 1, 0); p.copy(o).addScaledVector(n.normalize(), o.r + 16); }
      P.push(p);
    });
    this.rings = P.map((p, i) => { const m = new THREE.Mesh(G, glowMat(col('#ffc93a', 0.95), 0.9)); m.material.fog = false; m.position.copy(p); m.lookAt(i ? P[i - 1] : me.pos); this.scene.add(m); return m; });
  }
  unring() { for (const m of this.rings || []) { m.removeFromParent(); m.material.dispose(); } this.rings = []; }
  // What to head for: the next ring, the gate, or the nearest ship.
  goal() { if (this.rings?.length) return this.rings[0].position; if (this.gate) return this.gate.root.position; let b = null, d = 1e9; for (const m of this.mobs.values()) { const q = m.pos.distanceTo(this.me.pos); if (q < d) { d = q; b = m; } } const o = this.prey; if (!o || !this.mobs.has(o.id) || (b !== o && o.pos.distanceTo(this.me.pos) > d * 2 + 60)) this.prey = b; return this.prey?.pos || null; }
  tell(k, f, r) {
    const T = this.touch(), me = this.me, g = this.goal(), foe = this.mobs.size > 0; if (this.S.dead) return '';
    if (this.turned < 0.5) return T ? 'Left stick steers. The ship flies forward by itself.' : 'Steer with the mouse, or with A and D. The ship flies forward by itself.';
    if (g) {
      const d = V().copy(g).sub(me.pos), L = d.length() || 1, a = d.dot(f) / L, s = d.dot(r), what = this.rings.length ? 'The ring is' : foe && !this.gate ? 'Enemy' : 'The gate is';
      if (a < 0.72) return a < -0.3 ? `${what} behind you. Keep turning ${s < 0 ? 'left' : 'right'}.` : Math.abs(d.y) > Math.abs(s) ? `${what} ${d.y > 0 ? 'above' : 'below'} you. Steer ${d.y > 0 ? 'up' : 'down'}.` : `${what} on your ${s < 0 ? 'left. Turn left' : 'right. Turn right'}.`;
      if (this.rings.length) return this.boosted < 0.5 ? (T ? 'Fly through the gold rings. Hold Boost to go faster.' : 'Fly through the gold rings. Hold Shift to boost.') : 'Fly through the gold rings.';
      if (this.gate) return `Fly into the gate, ${Math.round(L / 10) * 10} m.`;
      if (L > 230) return T ? 'Straight ahead. Hold Boost to catch them.' : 'Straight ahead. Hold Shift to catch them.';
      if (this.shots < 8) return T ? 'Hold Fire. The orange frame is your target.' : 'Hold Space or left click to fire. The orange frame is your target.';
      if (me.ult >= 100) return T ? 'Nova is ready: the big button.' : 'Nova is ready. Press R.';
      if (!this.seeked && me.cd.q <= 0) return T ? 'Tap Seekers: six homing missiles.' : 'Press Q: six homing missiles.'; return '';
    }
    return this.boosted < 0.5 ? (T ? 'Hold Boost to go faster.' : 'Hold Shift to boost, S to slow down.') : 'The fleet is on its way. Get ready to fire.';
  }
  lead_(dt, t, f, r) {
    if (this.rings === null) { if ((this.warm -= dt) < 0) this.school(); else return; }
    if (this.mobs.size && this.rings.length) this.unring();
    const q = this.rings[0]; if (q) {
      for (const [i, m] of this.rings.entries()) { m.scale.setScalar(i ? 0.92 : 1 + Math.sin(t * 6) * 0.05); m.material.opacity = (i ? 0.4 : 0.95) * clamp(m.position.distanceTo(this.me.pos) / 34, 0.25, 1); }
      const d = V().copy(this.me.pos).sub(q.position), n = V(0, 0, 1).applyQuaternion(q.quaternion), z = d.dot(n), was = this.side0 ?? z; this.side0 = z; const off = Math.sqrt(Math.max(0, d.lengthSq() - z * z));
      if (z < 0 && was >= 0 && off < 12.5) { this.flown++; this.fx.burst(q.position, '#ffd66b', 60, 26, 0.8, 0.7); this.snd.play('ui'); this.next(); if (!this.rings.length) this.caption('That is flying. Now guns up.', 2.6); } else if (z < -45) this.next();
    }
    const g = this.S.dead ? null : this.goal(), A = this.arrow ||= (() => { const s = new THREE.Shape(); s.moveTo(0, 1.5); s.lineTo(0.95, -0.9); s.lineTo(0, -0.35); s.lineTo(-0.95, -0.9); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI), glowMat(col('#ffc93a', 1.8), 0.95)); m.material.side = THREE.DoubleSide; m.material.depthTest = false; m.renderOrder = 5; return m; })();
    if (A.parent !== this.scene) this.scene.add(A); A.visible = !!g; if (g) { A.position.copy(this.me.pos).addScaledVector(f, 2); A.position.y += 4.6; A.lookAt(g); A.material.color.copy(col(this.rings.length || this.gate ? '#ffc93a' : '#ff7a4a', 1.8)); }
    if ((this.thin -= dt) < 0) { this.thin = 0.25; const h = document.querySelector('#hint'), s = this.tell(t, f, r); if (h.textContent !== s) { h.textContent = s; this.thin = 1.1; } h.hidden = !s; } // long enough to read
  }
  next() { const m = this.rings.shift(); m.removeFromParent(); m.material.dispose(); this.side0 = undefined; }

  // ---------- Weapons ----------
  aim(assist) {
    const c = this.camera, f = c.getWorldDirection(this.f ||= V()), T = this.T ||= V(), free = this.sky.ray(c.position, f, 330); let best = null, score = 1;
    for (const m of this.mobs.values()) { T.copy(m.pos).sub(c.position); const L = T.length(), k = T.dot(f) / L; if (k < 0.5 || L > 330) continue; const miss = Math.sqrt(Math.max(0, 1 - k * k)) * L - m.rad, lim = L * (assist ? 0.16 : 0.025) + 1.5, s = Math.max(0, miss) / lim + L / 1500; if (miss < lim && s < score && this.sky.ray(c.position, T.divideScalar(L), L) >= L - m.rad) { score = s; best = m; } }
    if (best) { this.pt.copy(c.position).addScaledVector(f, V().copy(best.pos).sub(c.position).dot(f)); if (this.pt.distanceTo(best.pos) > best.rad * 0.8) this.pt.copy(best.pos); } else this.pt.copy(c.position).addScaledVector(f, free);
    return this.lock = best;
  }
  fire(assist) {
    const me = this.me; if (me.cd.gun > 0) return; me.cd.gun = 0.125; this.shots++; const m = this.aim(assist), a = this.ship.muzzle(V()), c = this.color; this.fx.beam(a, this.pt.clone(), c, 0.09, 0.1); this.fx.light(a, c, 40, 0.07); this.snd.play('shot', 0.55); this.fx.shake = Math.max(this.fx.shake, 0.12);
    if (m) { this.fx.burst(this.pt, '#ffd9a0', 6, 9, 0.7, 0.35); const d = V().copy(this.pt).sub(a).normalize(); this.hit({ w: 'm', id: m.id }, 13, [d.x * 3, d.y * 3, d.z * 3]); } this.send({ t: 'fx', k: 'shot', o: a.toArray(), d: this.pt.toArray() });
  }
  seek(from, target, color, mine) { const m = new THREE.Mesh(this.dartG ||= new THREE.ConeGeometry(0.28, 1.6, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col(color, 3) })); m.position.copy(from); this.scene.add(m); this.seekers.push({ m, v: V(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(46).add(this.me.vel), target, t: 0, mine, color }); }
  cast(k, assist) {
    const me = this.me, c = this.color; if (this.S.dead) return;
    if (k === 'r') { if (me.ult < 100) return; me.ult = 0; me.ulting = this.now + 4; this.S.ultSaid = false; } else { if (me.cd[k] > 0) return; me.cd[k] = SHIPKIT[k].cd; }
    if (k === 'q') { this.seeked = true;
      const f = this.camera.getWorldDirection(V()), a = [...this.mobs.values()].map(m => { const d = V().copy(m.pos).sub(me.pos), L = d.length(); return { m, s: L * (1.6 - d.dot(f) / L), L }; }).filter(o => o.L < 330).sort((x, y) => x.s - y.s).slice(0, 6); if (!a.length) { me.cd.q = 0.6; this.caption('Nothing in range.', 1.2); return; }
      for (let i = 0; i < 6; i++) this.fx.after(i * 0.07, () => this.on && this.seek(me.pos, a[i % a.length].m, c, true)); this.snd.play('whoosh'); this.send({ t: 'fx', k: 'seek', o: me.pos.toArray(), d: a[0].m.pos.toArray() });
    } else if (k === 'e') { this.roll = 1; this.side = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.pad.x < -0.3 ? 1 : -1; me.vel.add(V(Math.cos(me.cy), 0, -Math.sin(me.cy)).multiplyScalar(-62 * this.side)); this.snd.play('whoosh'); this.send({ t: 'fx', k: 'bulwark', o: me.pos.toArray() }); }
    else { this.nova(me.pos, c); for (const m of [...this.mobs.values()]) if (m.pos.distanceTo(me.pos) < 170 + m.rad) { const d = V().copy(m.pos).sub(me.pos).normalize(); for (let i = 0; i < (m.kind === 'mother' ? 3 : 1); i++) this.hit({ w: 'm', id: m.id }, 150, [d.x * 40, d.y * 40, d.z * 40]); } this.send({ t: 'fx', k: 'nova', o: me.pos.toArray() }); this.snd.bark(this.hero(), HEROES[this.hero()].bark.r); }
  }
  nova(p, c) {
    const o = p.clone(), fx = this.fx; fx.mesh('ball', shell(col(c, 2.4), 0.9), 1.1, (m, k) => { m.position.copy(o); m.scale.setScalar(4 + 170 * (1 - (1 - k) ** 3)); m.material.opacity = 1 - k; });
    for (let i = 0; i < 3; i++) fx.mesh('ring', glowMat(col(c, 2.4)), 0.9 + i * 0.25, (m, k) => { m.position.copy(o); m.rotation.set(i * 1.05, i, 0); m.scale.setScalar(2 + 150 * k); m.material.opacity = 1 - k; }); fx.burst(o, c, 160, 90, 1.4, 1.3); fx.light(o, c, 900, 0.6); fx.shake = 1.4; this.snd.play('ult');
  }
  pop(q, r) {
    const fx = this.fx; fx.mesh('ball', new THREE.MeshBasicMaterial({ color: col('#fff0c8', 5), transparent: true }), 0.16, (m, k) => { m.position.copy(q); m.scale.setScalar(r * (0.3 + k * 0.5)); m.material.opacity = 1 - k; }); fx.mesh('ball', shell(col('#ff8a3a', 2.2), 0.9), 0.5, (m, k) => { m.position.copy(q); m.scale.setScalar(r * (0.4 + 1.7 * Math.sqrt(k))); m.material.opacity = 1 - k; });
    fx.burst(q, '#ff9a4a', Math.min(150, 26 + r * 5), r * 5, 0.5 + r * 0.16, 1); fx.burst(q, '#ffe6b0', 14, r * 9, 0.4 + r * 0.08, 0.6); fx.light(q, '#ff9a4a', 60 + r * 40, 0.4);
  }
  blast(p, kind) { // ships do not vanish, they come apart
    const fx = this.fx, big = kind === 'mother', mid = kind === 'gunship', s = big ? 34 : mid ? 12 : 5.5, near = clamp(1.2 - p.distanceTo(this.me.pos) / 380, 0.05, 1), off = (x, y, z) => p.clone().add(V((Math.random() - 0.5) * x, (Math.random() - 0.5) * y, (Math.random() - 0.5) * z));
    if (big) { for (let i = 0; i < 16; i++) fx.after(i * 0.16, () => { this.pop(off(34, 30, 80), 6 + Math.random() * 7); this.snd.play('boom', 0.35); }); fx.after(2.6, () => { this.pop(p, 60); this.nova(p, '#ff8a3a'); }); } else { this.pop(p, s); if (mid) for (let i = 1; i < 5; i++) fx.after(i * 0.12, () => this.pop(off(12, 6, 14), 5)); this.snd.play('boom', near * 0.7); }
    this.bitG ||= [new THREE.BoxGeometry(1, 0.16, 1.7), new THREE.TetrahedronGeometry(0.8), new THREE.BoxGeometry(0.3, 0.3, 2.4)]; this.bitM ||= metal('#2a2730', { metalness: 0.8 });
    for (let i = 0; i < (big ? 46 : mid ? 16 : 8); i++) { const m = new THREE.Mesh(this.bitG[i % 3], this.bitM); m.position.copy(p); m.scale.setScalar(s * (0.1 + Math.random() * 0.16)); this.scene.add(m); this.wrecks.push({ m, t: 0, life: 2.5 + Math.random() * 2, v: V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(s * (0.8 + Math.random() * 3.4)), r: V(Math.random() * 5, Math.random() * 5, 0), s: m.scale.x }); }
    if (near > 0.6) fx.shake = Math.max(fx.shake, near * (big ? 1.5 : 0.6));
  }

  // What the server tells us about the battle. True when the message was for us.
  hear(m) {
    const fx = this.fx, me = this.me;
    switch (m.t) {
      case 'shot': { const o = this.mobs.get(m.id); if (!o) return true; const a = o.pos.clone(), b = V(...m.to), d = b.clone().sub(a).normalize(); this.snd.play('zap', clamp(1 - a.distanceTo(me.pos) / 260, 0, 1) * 0.16); fx.mesh('ball', new THREE.MeshBasicMaterial({ color: col('#ff6a2a', 4) }), Math.max(0.05, m.fly), (n, k) => { n.position.lerpVectors(a, b, k); n.quaternion.setFromUnitVectors(UP, d); n.scale.set(0.3, 4.4, 0.3); }); fx.after(m.fly, () => fx.burst(b, '#ff8a4a', 10, 10, 0.8, 0.4)); return true; }
      case 'beam': {
        const a = V(...m.from), b = V(...m.to), d = b.clone().sub(a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), line = (w, life, c, f) => fx.mesh('cyl', glowMat(col(c, 3)), life, (n, k) => { n.position.copy(a).addScaledVector(d, 0.5); n.quaternion.copy(q); const s = Math.max(0.001, f(k)); n.scale.set(w * s, L, w * s); n.material.opacity = Math.min(1, s); });
        this.snd.play('horn', 0.35); line(0.5, m.fly, '#ff3a1a', k => 0.4 + 0.6 * Math.abs(Math.sin(k * 26))); if (this.near(a, b, me.pos) < 24) this.caption('Head Office is aiming at you. Move!', 1.6);
        fx.after(m.fly, () => { if (!this.on) return; line(7.5, 0.7, '#ff6a2a', k => (1 - k) ** 0.6); line(3, 0.55, '#fff0d0', k => (1 - k) ** 0.5); this.snd.play('ult', 0.7); fx.shake = Math.max(fx.shake, this.near(a, b, me.pos) < 60 ? 1 : 0.3); }); return true;
      }
      case 'mhit': { const o = this.mobs.get(m.id); if (o) { o.flash = 0.06; if (m.by === this.id()) { this.snd.play('hit', 0.4); this.number(o.rad > 20 ? this.pt : o.pos, m.d); this.cross(); } } return true; }
      case 'mdie': { const o = this.mobs.get(m.id); this.blast(o ? o.pos.clone() : V(...m.p), m.k); o?.dispose(); this.mobs.delete(m.id); if (m.by === this.id()) this.streak(); if (m.k === 'mother') { this.caption('Head Office is closed. Permanently.', 5); this.snd.speak('Head Office is closed. Permanently.', { pitch: 0.35, rate: 0.86, urgent: true }); } return true; }
      case 'fx': {
        const P = this.people.get(m.id), o = m.o && V(...m.o), d = m.d && V(...m.d); if (!P || !o) return true; const c = HEROES[P.hero].color;
        if (m.k === 'shot' && d) { fx.beam(o, d, c, 0.09, 0.1); this.snd.play('shot', clamp(1 - o.distanceTo(me.pos) / 200, 0, 0.3)); } else if (m.k === 'nova') this.nova(o, c); else if (m.k === 'bulwark') P.roll = 1;
        else if (m.k === 'seek' && d) { const aim = [...this.mobs.values()].sort((x, y) => x.pos.distanceTo(d) - y.pos.distanceTo(d))[0]; if (aim) for (let i = 0; i < 4; i++) this.seek(o, aim, c, false); } return true;
      }
    }
    return false;
  }
  near(a, b, p) { const d = b.clone().sub(a), k = clamp(p.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1); return a.clone().addScaledVector(d, k).distanceTo(p); }

  // ---------- Flight ----------
  // Keys and the thumb stick turn the ship itself. Where the browser will not hold the mouse, the pointer's place on screen steers.
  steer(dt, t) {
    const { me, S, keys, pad, mouse } = this, idle = S.chat || S.menu || S.dead, on = (...k) => (!idle && k.some(c => keys.has(c)) ? 1 : 0), T = this.touch(); let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + (idle ? 0 : pad.x), y = on('ArrowUp') - on('ArrowDown') - (idle ? 0 : pad.y);
    if (x || y) this.keyT = t; const p = !T && !idle && mouse.at; if (p) { const e = v => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - 0.12) / 0.6); x += e(p[0]) * 0.8; y += e(p[1]) * 0.8; if (e(p[0]) || e(p[1])) this.keyT = t; }
    const a = 1 - Math.exp(-7 * dt); this.kx += (clamp(x, -1, 1) - this.kx) * a; this.ky += (clamp(y, -1, 1) - this.ky) * a; me.cy -= this.kx * 1.9 * dt; me.pitch += this.ky * 1.3 * dt; this.easy = T || t - this.keyT < 3;
    // Without a mouse the nose drifts onto whatever is nearly ahead: a ring, the gate, an enemy. Steering the other way always wins.
    const g = this.easy && !S.dead && this.goal(); if (g) { const d = V().copy(g).sub(me.pos), L = d.length() || 1, da = wrap(Math.atan2(-d.x, -d.z) - me.cy), w = Math.min(1, dt * (T ? 1.1 : 2)); if (Math.abs(da) < 1 && L > 12) { if (x * -da >= 0) me.cy += da * w; if (!y) me.pitch += (Math.asin(clamp(d.y / L, -1, 1)) - me.pitch) * w; } }
  }
  fly(dt, t, f, r) {
    const { me, S, keys, pad, fx } = this, B = this.bodycam.live, busy = S.chat || S.menu, on = k => !busy && keys.has(k) ? 1 : 0;
    const thr = this.touch() ? 0.5 : clamp(on('KeyW') - on('KeyS'), -1, 1), side = this.kx, boost = !busy && !!(on('ShiftLeft') || B?.run), sp = boost ? 108 : 44 + thr * 34; if (boost) this.boosted += dt;
    if (boost && !this.boost) { this.snd.play('whoosh', 0.7); fx.shake = Math.max(fx.shake, 0.35); } this.boost = boost; const want = f.clone().multiplyScalar(sp).addScaledVector(r, side * 9); me.vel.lerp(want, 1 - Math.exp(-(boost ? 2.2 : 2.8) * dt)); me.pos.addScaledVector(me.vel, dt);
    for (const o of this.sky.list) { const d = me.pos.distanceTo(o), R = o.r * 1.02 + 2.6; if (d >= R) continue; const n = V().copy(me.pos).sub(o).divideScalar(d || 1), v = me.vel.dot(n); me.pos.copy(o).addScaledVector(n, R); if (v < 0) { me.vel.addScaledVector(n, -v * 1.5); if (v < -18) { fx.shake = 0.8; this.snd.play('stone', 0.7); fx.burst(V().copy(me.pos).addScaledVector(n, -2.6), '#ffcf9a', 26, 16, 0.6, 0.6); } } }
    for (const m of this.mobs.values()) if (m.kind === 'mother') for (const [y, z, a, b, c] of [[5, 0, 26, 20, 53], [25, 15, 19, 19, 18]]) { // the Head Office is solid: a hull, and an office tower on top
      const q = m.root.worldToLocal(V().copy(me.pos)), e = V(q.x / a, (q.y - y) / b, (q.z - z) / c), d = e.length(); if (d >= 1) continue; if (d < 0.001) e.set(0, 1, 0); else e.divideScalar(d);
      me.pos.copy(m.root.localToWorld(V(e.x * a, e.y * b + y, e.z * c + z))); const n = V(e.x / a, e.y / b, e.z / c).transformDirection(m.root.matrixWorld), v = me.vel.dot(n); if (v < 0) { me.vel.addScaledVector(n, -v * 1.4); if (v < -18) { fx.shake = Math.max(fx.shake, 0.7); this.snd.play('stone', 0.7); } }
    }
    if (me.pos.length() > SPACE) { me.pos.setLength(SPACE); if (t > this.edge) { this.edge = t + 5; this.caption('Nothing out there but the dark. Turn back.', 2.5); } }
    if (!busy) { if (this.mouse.fire || on('Space')) this.fire(this.easy); else if (B?.fire) this.fire(true); else this.aim(this.easy); }
    if (this.gate && this.gate.u.open.value > 0.6 && me.pos.distanceTo(this.gate.root.position) < 15 && t > this.ready) { this.ready = t + 1; this.send({ t: 'go' }); }
    return boost ? 1 : 0.3 + thr * 0.25;
  }
  step(dt, t) {
    this.now = t; const { me, S, camera, fx } = this, B = this.bodycam.live; for (const k in me.cd) me.cd[k] = Math.max(0, me.cd[k] - dt); me.ult = Math.min(100, me.ult + dt * 0.8);
    if (B) { me.cy -= B.turn * 1.6 * dt; for (const k of ['q', 'e', 'r']) if (this.bodycam.take(k) && !S.dead && !S.menu) this.cast(k, true); const o = this.lock; if (o) { const d = V().copy(o.pos).sub(me.pos); me.pitch += (Math.asin(clamp(d.y / (d.length() || 1), -1, 1)) - me.pitch) * Math.min(1, dt * 1.6); } } this.steer(dt, t); me.pitch = clamp(me.pitch, -1.35, 1.35);
    const cp = Math.cos(me.pitch), f = V(-Math.sin(me.cy) * cp, Math.sin(me.pitch), -Math.cos(me.cy) * cp), r = V(Math.cos(me.cy), 0, -Math.sin(me.cy)); let k = 0.3; if (!S.dead) k = this.fly(dt, t, f, r); else me.vel.multiplyScalar(Math.exp(-2 * dt));
    // The ship leans into turns; the camera follows a little late.
    const dy = clamp(wrap(me.cy - this.last.cy) / dt, -2.5, 2.5), dp = clamp((me.pitch - this.last.p) / dt, -2, 2), e = Math.min(1, dt * 6); this.turned += Math.abs(wrap(me.cy - this.last.cy)) + Math.abs(me.pitch - this.last.p); this.last = { cy: me.cy, p: me.pitch }; this.turnY += (dy - this.turnY) * e; this.turnX += (dp - this.turnX) * e; this.bank += (clamp(this.turnY * 0.55 - me.vel.dot(r) / 26 * 0.45, -1.15, 1.15) - this.bank) * Math.min(1, dt * 5); this.roll = Math.max(0, this.roll - dt * 1.5);
    const s = this.ship, wide = camera.aspect < 1; s.root.visible = !S.dead; s.root.position.copy(me.pos).addScaledVector(r, -this.turnY * 0.7); s.root.position.y += this.turnX * 0.5; s.root.rotation.set(me.pitch + this.turnX * 0.09, me.cy + this.turnY * 0.13, 0, 'YXZ'); s.tilt.rotation.z = this.bank + (this.roll > 0 ? (this.side || 1) * (1 - this.roll ** 2) * 6.283 : 0); s.shield.visible = !!me.guard; s.thrust(k, t); me.yaw = me.cy; me.anim = this.boost ? 1 : 0;
    this.lead += ((this.boost ? 1 : 0) - this.lead) * Math.min(1, dt * 3); const up = V().crossVectors(r, f), sh = this.calm ? 0 : fx.shake ** 2; camera.position.copy(me.pos).addScaledVector(f, -(wide ? 19 : 13.5) - this.lead * 3.5).addScaledVector(up, wide ? 5 : 3.7);
    camera.rotation.set(me.pitch + (Math.random() - 0.5) * 0.03 * sh, me.cy + (Math.random() - 0.5) * 0.03 * sh, this.calm ? 0 : this.bank * 0.1, 'YXZ'); camera.fov += ((wide ? 82 : 66) + this.lead * 16 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); s.root.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    if (this.boost && !S.dead) for (const x of [1.28, -1.28]) { const q = s.tilt.localToWorld(V(x, 0, 7)); fx.spark(q.x, q.y, q.z, 0, 0, 0, this.color, 0.9, 0.35); }
    this.lead_(dt, t, f, r); this.others(dt, t); this.debris(dt); this.gate?.update(dt, t); this.sky.place(camera, me.pos, me.vel, t);
  }
  others(dt, t) {
    const a = 1 - Math.exp(-11 * dt), fx = this.fx;
    for (const p of this.people.values()) {
      if (p.id === this.id() || !p.pos) continue; if (!p.ship) { p.ship = new HeroShip(HEROES[p.hero].color); p.ship.root.add(label(p.name, HEROES[p.hero].color)); this.scene.add(p.ship.root); }
      p.pos.lerp(p.tgt, a); const d = wrap(p.tyaw - (p.yaw || 0)), o = p.ship; p.yaw = (p.yaw || 0) + d * a; p.pit = (p.pit || 0) + ((p.pitch || 0) - (p.pit || 0)) * a; p.bk = (p.bk || 0) + (clamp(d * 5, -1.1, 1.1) - (p.bk || 0)) * Math.min(1, dt * 4); p.roll = Math.max(0, (p.roll || 0) - dt * 1.5);
      o.root.visible = p.hp > 0; o.root.position.copy(p.pos); o.root.rotation.set(p.pit, p.yaw, 0, 'YXZ'); o.tilt.rotation.z = p.bk + p.roll * 6.283; o.shield.visible = !!p.guard; o.thrust(p.anim ? 1 : 0.35, t);
    }
    for (const m of this.mobs.values()) { m.pos.lerp(m.tgt, a); m.update(dt, t); m.yaw += wrap(m.tyaw - m.yaw) * a; m.pitch += ((m.tpitch || 0) - m.pitch) * a; m.root.position.copy(m.pos); m.root.rotation.set(m.pitch, m.yaw, 0); if (m.hp < m.max * 0.4 && Math.random() < 0.5) fx.spark(m.pos.x, m.pos.y, m.pos.z, 0, 0, 0, '#ff7a3a', m.rad * 0.35, 0.8); }
  }
  debris(dt) {
    const fx = this.fx;
    for (let i = this.seekers.length - 1; i >= 0; i--) {
      const o = this.seekers[i], q = o.m.position, live = this.mobs.has(o.target.id), d = V().copy(o.target.pos).sub(q), L = d.length(); o.t += dt; if (o.t > 0.18) o.v.lerp(d.divideScalar(L || 1).multiplyScalar(120 + o.t * 60), Math.min(1, dt * (2 + o.t * 7))); q.addScaledVector(o.v, dt); o.m.lookAt(V().copy(q).sub(o.v)); fx.spark(q.x, q.y, q.z, 0, 0, 0, o.color, 0.9, 0.4);
      if (!live || L < o.target.rad + 3 || o.t > 3.4) { fx.boom(q.clone(), 3.4, o.color); if (live && o.mine && L < o.target.rad + 8) this.hit({ w: 'm', id: o.target.id }, 46, [0, 0, 0]); this.snd.play('boom', 0.25); o.m.removeFromParent(); o.m.material.dispose(); this.seekers.splice(i, 1); }
    }
    for (let i = this.wrecks.length - 1; i >= 0; i--) { const o = this.wrecks[i], q = o.m.position; o.t += dt; q.addScaledVector(o.v, dt); o.v.multiplyScalar(1 - dt * 0.35); o.m.rotation.x += o.r.x * dt; o.m.rotation.y += o.r.y * dt; o.m.scale.setScalar(Math.max(0.001, o.s * Math.min(1, (o.life - o.t) * 1.4))); if (Math.random() < dt * 9) fx.spark(q.x, q.y, q.z, 0, 0, 0, '#ff7a3a', 1.1, 0.6); if (o.t > o.life) { o.m.removeFromParent(); this.wrecks.splice(i, 1); } }
  }
  radar(x, t) { // seen from above; the little stalks show who is higher or lower
    const me = this.me, s = Math.sin(me.cy), c = Math.cos(me.cy); x.save(); x.fillStyle = '#07131a'; x.fillRect(0, 0, 190, 190); x.strokeStyle = 'rgba(130,200,220,.28)'; x.lineWidth = 1; for (const r of [30, 60, 90]) { x.beginPath(); x.arc(95, 95, r, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(35, 0); x.lineTo(95, 95); x.lineTo(155, 0); x.stroke();
    const dot = (p, ink, r) => { const dx = p.x - me.pos.x, dz = p.z - me.pos.z, a = dx * c - dz * s, b = dx * s + dz * c, L = Math.hypot(a, b) || 1, k = Math.min(88, L * 0.32) / L, X = 95 + a * k, Y = 95 + b * k; x.fillStyle = x.strokeStyle = ink; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - clamp((p.y - me.pos.y) * 0.12, -16, 16)); x.stroke(); };
    for (const o of this.sky.list) if (o.r > 9) dot(o, '#2c4650', o.r * 0.18); for (const m of this.mobs.values()) dot(m.pos, '#ff6a3c', m.kind === 'mother' ? 8 : m.kind === 'gunship' ? 5 : 3); for (const p of this.people.values()) if (p.id !== this.id() && p.pos) dot(p.pos, HEROES[p.hero].color, 4); if (this.gate) dot(this.gate.root.position, '#fff', 4 + Math.sin(t * 6) * 1.5); if (this.rings?.length) dot(this.rings[0].position, '#ffc93a', 4 + Math.sin(t * 6) * 1.5);
    x.fillStyle = '#f1ead9'; x.beginPath(); x.moveTo(95, 87); x.lineTo(101, 102); x.lineTo(95, 98); x.lineTo(89, 102); x.fill(); x.restore();
  }
}
