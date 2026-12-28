// Never lost: gold arrows along the street and up the wall, the right building in lights, a line that says what to do now,
// and somebody to carry you if it still will not work. All of it free.
import * as THREE from 'three';
import { glowMat, col } from './fx.js';
import { route } from './route.js';
import { groundAt } from './shared.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), GAP = 3.4, MANY = 64, STUCK = 18;

export class Guide {
  // g: scene, city, camera, me, fx, snd, caption, touch(), find() -> { x, y, z, still, tip(way, d) } or null
  constructor(g) {
    Object.assign(this, g); const s = new THREE.Shape(); s.moveTo(0, 0.85); s.lineTo(0.8, -0.05); s.lineTo(0.8, -0.6); s.lineTo(0, 0.28); s.lineTo(-0.8, -0.6); s.lineTo(-0.8, -0.05); s.closePath();
    this.gold = glowMat(col('#ffc93a', 1.7), 0.95); this.gold.side = THREE.DoubleSide; this.gold.fog = false; this.arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(s), this.gold, MANY); this.arrows.frustumCulled = false; this.arrows.count = 0; g.scene.add(this.arrows);
    const box = new THREE.BoxGeometry(1, 1, 1); this.house = new THREE.Group(); this.rods = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(box, this.gold); this.house.add(m); return m; });
    this.skin = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: col('#ffc23a', 1), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.house.add(this.skin); this.tip = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.6, 4).rotateX(Math.PI), this.gold); this.house.add(this.tip); g.scene.add(this.house); this.house.visible = false; this.wait = 0; this.stuck = 0; this.turn = false; this.best = 1e9; this.line = $('#hint'); this.btn = $('#carry'); this.btn.onclick = () => this.lift();
  }
  off() { this.arrows.count = 0; this.house.visible = false; this.T = this.way = this.ride = null; this.stuck = 0; this.key = ''; this.write('', false); }
  write(s, help) { const T = this.touch(), home = T ? '#hud' : '#top'; if (T) s = s.replace('the gold arrows', 'the arrows'); if (this.home !== home) { this.home = home; $(home).append(this.btn); } if (this.said !== s) { this.said = s; this.line.textContent = s; this.line.hidden = !s; } if (this.help !== help) { this.help = help; this.btn.hidden = !help; this.btn.textContent = this.touch() ? 'Stuck? Carry me there' : 'J: Stuck? Carry me there'; if (help) this.snd.play('ui'); } }
  // A mission starts looking along the arrows, not away from them.
  face() { const p = this.way?.pts, me = this.me; if (!p || p.length < 2 || this.me.car >= 0) return; const q = p.slice(1).find(q => Math.hypot(q.x - me.pos.x, q.z - me.pos.z) > 3); if (q) me.cy = me.yaw = Math.atan2(me.pos.x - q.x, me.pos.z - q.z); }
  dress(b) {
    const { x, z, hx, hz, h } = b, w = 0.3, put = (m, px, py, pz, a, c, d) => { m.position.set(px, py, pz); m.scale.set(a, c, d); }; let i = 0; for (const s of [-1, 1]) for (const q of [-1, 1]) put(this.rods[i++], x + s * (hx + 0.1), h / 2, z + q * (hz + 0.1), w, h, w);
    for (const s of [-1, 1]) { put(this.rods[i++], x, h + 0.1, z + s * (hz + 0.1), hx * 2 + 0.4, w, w); put(this.rods[i++], x + s * (hx + 0.1), h + 0.1, z, w, w, hz * 2 + 0.4); } put(this.skin, x, h / 2, z, hx * 2 + 0.5, h + 0.3, hz * 2 + 0.5); this.tip.position.set(x, h + 11, z);
  }
  // Up and over, to right beside the thing itself.
  lift() { if (!this.help || !this.T || this.me.car >= 0 || this.ride) return; const T = this.T, g = groundAt(this.city, T.x, T.z, T.y + 2), sky = T.y - 1.5 > g + 3; this.ride = { t: 0, a: this.me.pos.clone(), b: V(T.x, sky ? T.y - 1 : g + 0.1, T.z), top: Math.max(this.me.pos.y, T.y) + 9 }; this.snd.play('whoosh', 0.8); this.caption('Hold tight.', 1.6); this.stuck = 0; this.write(this.said, false); }
  carried(dt) {
    const r = this.ride; if (!r) return false; r.t += dt / 1.9; const k = Math.min(1, r.t), e = k * k * (3 - 2 * k), p = this.me.pos; p.lerpVectors(r.a, r.b, e); p.y += Math.sin(k * Math.PI) * Math.max(0, r.top - Math.max(r.a.y, r.b.y)); this.me.vel.set(0, 0, 0); this.me.ground = false; this.me.line = null; for (let i = 0; i < 2; i++) this.fx.spark(p.x + (Math.random() - 0.5), p.y + 0.3, p.z + (Math.random() - 0.5), 0, -4, 0, '#ffd66b', 0.3, 0.6);
    if (k >= 1) { this.ride = null; this.fx.ring(p, 3, '#ffd66b', 0.6); } return true;
  }
  step(dt, t) {
    if ((this.tidy = (this.tidy || 0) - dt) < 0) { this.tidy = 0.3; const j = $('#jobs'), e = $('#errand'), top = j.hidden || e.hidden ? '' : j.offsetTop + j.offsetHeight + 6 + 'px'; if (e.style.top !== top) e.style.top = top; } // one list under the other
    if (this.carried(dt)) { this.arrows.count = 0; return; } const T = this.find(), me = this.me.pos; if (!T) { if (this.T || this.said) this.off(); return; } this.T = T;
    if ((this.wait -= dt) < 0 || !this.way) { this.wait = 0.2; const w = this.way = route(this.city, me, T, this.me.car >= 0 ? 1.9 : undefined); this.house.visible = !!w.b && !w.there; if (w.b && this.dressed !== w.b) { this.dressed = w.b; this.dress(w.b); } if (this.turn) { this.turn = false; this.face(); } const d = Math.hypot(T.x - me.x, T.y - me.y, T.z - me.z); this.write(T.tip?.(w, d) || '', !!T.still && this.stuck > STUCK && d > 5 && this.me.car < 0); }
    // Getting closer keeps the help away. A new place starts again.
    if (T.still) { const key = Math.round(T.x) + ',' + Math.round(T.z), d = (this.way.walk || 0) + Math.abs(T.y - me.y) * 2; if (key !== this.key) { this.key = key; this.best = d; this.stuck = 0; } if (d < this.best - 5) { this.best = d; this.stuck = 0; } else this.stuck += dt; }
    this.gold.opacity = 0.75 + Math.sin(t * 5) * 0.2; if (this.house.visible) { this.skin.material.opacity = 0.09 + Math.sin(t * 3) * 0.05; this.tip.position.y = this.way.b.h + 11 + Math.sin(t * 3) * 1.2; this.tip.rotation.y = t; }
    this.lay(t);
  }
  lay(t) {
    const P = this.way.pts, M = this.M ||= new THREE.Matrix4(), f = V(), n = V(), s = V(), p = V(), size = V(); let i = 0, left = 2.6 + (t * 3.2) % GAP;
    for (let k = 1; k < P.length && i < MANY; k++) {
      const a = P[k - 1], b = P[k], L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (L < 0.01) continue; f.set(b.x - a.x, b.y - a.y, b.z - a.z).divideScalar(L);
      for (; left < L && i < MANY; left += GAP) {
        p.set(a.x, a.y, a.z).addScaledVector(f, left); if (b.up && this.way.wall) n.set(this.way.wall.nx, 0, this.way.wall.nz); else if (b.up || b.air) { n.copy(this.camera.position).sub(p); n.addScaledVector(f, -n.dot(f)); if (n.lengthSq() < 0.01) n.copy(UP); n.normalize(); } else { n.copy(UP); p.y += 0.28; }
        s.crossVectors(f, n).normalize(); const near = p.distanceTo(this.me.pos), k_ = Math.min(1, Math.max(0, (near - 1.5) / 3)) * 1.3; size.setScalar(k_); M.makeBasis(s, f, n).scale(size).setPosition(p); this.arrows.setMatrixAt(i++, M);
      } left -= L;
    }
    this.arrows.count = i; this.arrows.instanceMatrix.needsUpdate = true;
  }
}
