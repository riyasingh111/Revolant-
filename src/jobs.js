// Small jobs inside a chapter: optional, quick, and somebody always has something to say about them.
import * as THREE from 'three';
import { JOBS, HINTS } from './tale.js';
import { streetSpot, collide } from './shared.js';

const $ = s => document.querySelector(s), el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
export const jobsFor = (ids, paired) => ids.map(k => (JOBS[k].swap && !paired ? JOBS[k].swap : k)).filter((k, i, a) => a.indexOf(k) === i);

export class Jobs {
  // o: scene, fx, snd, me, city, store, caption, label(who), reward()
  constructor(o) { Object.assign(this, o); this.list = []; this.item = null; this.box = $('#jobs'); }
  clear() { this.list = []; this.item?.removeFromParent(); this.item = this.tower = this.tall = null; this.box.replaceChildren(); this.box.hidden = true; }
  set(ids) {
    this.clear(); this.free = 1; this.list = ids.map(id => ({ id, ...JOBS[id], got: 0 })); this.box.hidden = !this.list.length; const f = this.list.find(j => j.k === 'fetch'); if (f) this.place(f); this.draw();
  }
  place(j) {
    const m = this.me.pos; let s = streetSpot(Math.random); for (let i = 0; i < 200; i++) { const q = Math.hypot(s.x - m.x, s.z - m.z); if (q > 34 && q < 62) break; s = streetSpot(Math.random); }
    const g = new THREE.Group(), c = new THREE.Color(j.item), a = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.4 })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.32, 34, 10, 1, true), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.7), transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    a.position.y = 1.2; b.position.y = 17; g.add(a, b); g.position.set(s.x, 0, s.z); collide(this.city, g.position, 1); this.scene.add(g); this.item = g; g.userData.job = j;
  }
  get open() { return this.list.find(j => j.got < j.n); }
  get target() {
    if (this.item) return { x: this.item.position.x, y: 1.5, z: this.item.position.z }; if (!this.list.some(j => j.k === 'high' && j.got < j.n)) return null;
    if (!this.tower) this.tower = this.city.buildings.filter(b => b.h > 58).sort((a, b) => Math.hypot(a.x - this.me.pos.x, a.z - this.me.pos.z) - Math.hypot(b.x - this.me.pos.x, b.z - this.me.pos.z))[0]; const b = this.tower; return b && { x: b.x, y: b.h, z: b.z, say: 'Climb this' };
  }
  // Stuck? One job in every chapter can be finished for you, and lucky stars from the shop finish more.
  star() { const j = this.open; if (!j || (!this.free && !this.stars())) return false; if (this.free) this.free = 0; else this.spend(); if (j.k === 'fetch') { this.item?.removeFromParent(); this.item = null; } this.note(j.k, j.n); return true; }
  note(k, n = 1) { for (const j of this.list) if (j.k === k && j.got < j.n) { j.got = Math.min(j.n, j.got + n); if (j.got === j.n) this.done(j); this.draw(); } }
  done(j) {
    this.store.set('jobs', (+this.store.get('jobs', 0) || 0) + 1); this.snd.play('chime'); this.reward(); this.fx.ring(this.me.pos.clone(), 4, '#ffe27a', 0.8); this.fx.burst(this.me.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#ffe27a', 34, 6, 0.28, 0.9);
    clearTimeout(this.wait); this.wait = setTimeout(() => { if (!this.list.length) return; this.caption(j.line, 4.5, this.label(j.who)); this.snd.as(j.who === 'love' ? this.love() : j.who === 'other' ? this.hero() : j.who, j.line); }, 700);
  }
  step(dt, t) {
    if (this.item) { const g = this.item, a = g.children[0]; a.rotation.y = t * 1.8; a.position.y = 1.2 + Math.sin(t * 2.4) * 0.15; if (Math.hypot(g.position.x - this.me.pos.x, g.position.z - this.me.pos.z) < 2.6 && this.me.pos.y < 3.5) { const j = g.userData.job; g.removeFromParent(); this.item = null; this.note(j.k); } }
    const up = this.list.find(j => j.k === 'high' && j.got < j.n); if (up) { const y = Math.max(0, Math.round(this.me.pos.y)); if (y >= 55) this.note('high'); else if (this.tall && this.tall.textContent !== y + ' of 55 m') this.tall.textContent = y + ' of 55 m'; }
    if (this.left !== this.stars()) { this.left = this.stars(); this.draw(); }
  }
  draw() { const now = this.open, n = this.free + this.stars(), T = this.touch(); this.tall = null; this.box.replaceChildren(...this.list.map(j => { const p = el('p', undefined, j.got === j.n ? 'done' : ''); p.append(el('i', j.got === j.n ? '✓' : ''), el('span', j.s), ...(j.n > 1 && j.got < j.n ? [el('b', `${j.got} of ${j.n}`)] : [])); if (j.k === 'high' && j.got < j.n) p.append(this.tall = el('b', '0 of 55 m')); if (j === now) p.append(el('small', HINTS[j.k][T ? 1 : 0])); return p; }), ...(now && n ? [this.button(n, T)] : [])); }
  button(n, T) { const b = el('button', `${T ? '' : 'J: '}Stuck? Finish it for me (${n})`, 'star'); b.type = 'button'; b.onclick = () => this.star(); return b; }
}
