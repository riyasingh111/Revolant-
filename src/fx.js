import * as THREE from 'three';
import { TOON } from './surface.js';

const MAX = 3500;
const add = (color, opacity = 1, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...extra });
const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

// A pressure wave: bright and torn at its edge, clear in the middle, gone where it passes the lens.
// The comic look keeps the flat ball of colour.
export function shell(color, opacity) {
  const m = add(color, opacity);
  m.onBeforeCompile = s => {
    s.uniforms.uToon = TOON;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN,vE,vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvN=normalMatrix*normal;vE=mvPosition.xyz;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN,vE,vO;uniform float uToon;').replace('#include <color_fragment>', '#include <color_fragment>\n{float e=1.-abs(dot(normalize(vN),normalize(vE)));float w=.6+.4*sin(vO.x*9.+sin(vO.y*13.+vO.z*7.)*2.);diffuseColor.a*=mix((pow(e,3.)*w*.8+.02)*smoothstep(1.,7.,length(vE)),1.,uToon);}');
  };
  return m;
}
export class FX {
  constructor(scene) {
    this.scene = scene; this.list = []; this.i = 0; this.shake = 0;
    this.p = new Float32Array(MAX * 3); this.c = new Float32Array(MAX * 3); this.s = new Float32Array(MAX);
    this.v = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.max = new Float32Array(MAX); this.g = new Float32Array(MAX); this.size = new Float32Array(MAX); this.rgb = new Float32Array(MAX * 3);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uToon: TOON },
      vertexShader: 'uniform float uToon;attribute float size;attribute vec3 color;varying vec3 vc;void main(){vc=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*420./max(.5,-m.z),90.);gl_Position=projectionMatrix*m;vc*=mix(.6*smoothstep(.6,5.,-m.z),1.,uToon);}',
      fragmentShader: 'varying vec3 vc;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vc*(a*a+.8*smoothstep(.16,.0,d)),1.);}',
    }));
    pts.frustumCulled = false; scene.add(pts); this.pts = pts; this.free = false;
    this.geos = { ring: new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2), ball: new THREE.SphereGeometry(1, 24, 16), cyl: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), disc: new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), spike: new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), rock: new THREE.IcosahedronGeometry(1, 0), sheet: new THREE.PlaneGeometry(1, 1.3), wing: new THREE.ConeGeometry(0.16, 0.4, 3).rotateX(-Math.PI / 2) };
    this.stone = new THREE.MeshStandardMaterial({ color: 0x57524c, roughness: 0.95, flatShading: true });
    this.paper = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.9, side: THREE.DoubleSide }); this.paper2 = new THREE.MeshStandardMaterial({ color: 0xc8385a, roughness: 0.9, side: THREE.DoubleSide });
    // A small fixed pool: adding lights at runtime would recompile every material.
    this.lights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 26, 1.8); l.t = 0; scene.add(l); return l; });
  }

  // Into another scene and back. In open space nothing falls and there is no floor.
  move(scene, free) { for (const o of this.list) { o.m?.removeFromParent(); if (o.m && !o.keepMat) o.m.material.dispose(); } this.list = []; this.life.fill(0); this.scene = scene; this.free = free; scene.add(this.pts, ...this.lights); }
  spark(x, y, z, vx, vy, vz, color, size = 0.3, life = 0.6, grav = 0) {
    const i = this.i = (this.i + 1) % MAX, j = i * 3, c = this.tc ||= new THREE.Color();
    if (color !== this.lastC) { c.set(color); this.lastC = color; }
    this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.rgb[j] = c.r; this.rgb[j + 1] = c.g; this.rgb[j + 2] = c.b;
    this.life[i] = this.max[i] = life; this.size[i] = size; this.g[i] = grav;
  }
  burst(p, color, n = 30, sp = 8, size = 0.3, life = 0.6, grav = 9) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = sp * (0.3 + Math.random()), q = Math.sqrt(1 - u * u); this.spark(p.x, p.y, p.z, Math.cos(a) * q * s, (this.free ? u : Math.abs(u)) * s, Math.sin(a) * q * s, color, size * (0.5 + Math.random()), life * (0.5 + Math.random()), grav); }
  }
  light(p, color, power = 60, t = 0.35) {
    const l = this.lights.reduce((a, b) => (a.t < b.t ? a : b)); l.position.copy(p); l.position.y += 1; l.color.set(color); l.t = l.d = t; l.pw = power * 0.2;
  }
  mesh(geo, mat, life, step, keepMat) {
    const m = new THREE.Mesh(this.geos[geo], mat); this.scene.add(m);
    const o = { m, life, t: 0, step, keepMat }; this.list.push(o); step(m, 0, 0); return m;
  }
  add(life, step, end) { this.list.push({ life, t: 0, step, end }); }
  after(t, fn) { this.add(t, () => {}, fn); }

  ring(p, r, color, life = 0.5) { this.mesh('ring', add(col(color, 1.6)), life, (m, k) => { m.position.set(p.x, p.y + 0.12, p.z); m.scale.setScalar(0.3 + r * (1 - Math.pow(1 - k, 3))); m.material.opacity = 1 - k; }); }
  boom(p, r, color) {
    this.mesh('ball', shell(col(color, 1.4), 0.7), 0.35, (m, k) => { m.position.copy(p); m.scale.setScalar(r * (0.25 + 0.75 * Math.sqrt(k))); m.material.opacity = 0.65 * (1 - k); });
    this.ring(p, r * 1.4, color); this.burst(p, color, 46, r * 2.6, 0.38, 0.7); this.light(p, color, 130, 0.4);
  }
  beam(a, b, color, w = 0.035, life = 0.09) {
    const d = b.clone().sub(a), L = d.length();
    this.mesh('cyl', add(col(color, 2.2)), life, (m, k) => { m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, d.clone().normalize()); m.scale.set(w * (1 - k * 0.6), L, w * (1 - k * 0.6)); m.material.opacity = 1 - k; });
  }
  bolt(a, b, color, w = 0.09) { // jagged lightning with side branches
    const n = 9, L = a.distanceTo(b); let p = a.clone();
    for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(L * 0.13)); this.beam(p, q, color, w, 0.22); this.beam(p, q, '#ffffff', w * 0.4, 0.16); if (Math.random() < 0.35) this.beam(q, q.clone().add(new THREE.Vector3(Math.random() - 0.5, -Math.random(), Math.random() - 0.5).multiplyScalar(L * 0.25)), color, w * 0.4, 0.16); p = q; }
  }
  warn(p, r, life) {
    this.mesh('disc', add('#ff4a22', 0.3), life, (m, k) => { m.position.set(p.x, p.y + 0.09, p.z); m.scale.setScalar(Math.max(0.01, r * k)); });
    this.mesh('ring', add(col('#ff4a22', 2)), life, (m, k) => { m.position.set(p.x, p.y + 0.11, p.z); m.scale.setScalar(r); m.material.opacity = 0.5 + 0.5 * Math.sin(k * 30); });
  }
  spike(p, h, w, life = 1.1) {
    const rx = (Math.random() - 0.5) * 0.7, rz = (Math.random() - 0.5) * 0.7, ry = Math.random() * 6;
    const m = this.mesh('spike', this.stone, life, (m, k) => { const u = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1; m.position.set(p.x, p.y - 0.2, p.z); m.rotation.set(rx, ry, rz); m.scale.set(w, Math.max(0.01, h * u), w); }, true);
    m.castShadow = true; this.burst(p, '#a8937a', 5, 5, 0.3, 0.5);
  }

  update(dt) {
    for (let k = this.list.length - 1; k >= 0; k--) {
      const o = this.list[k]; o.t += dt; const f = Math.min(1, o.t / o.life);
      const stop = o.step(o.m, f, dt);
      if (f >= 1 || stop) { this.list.splice(k, 1); if (o.m) { o.m.removeFromParent(); if (!o.keepMat) o.m.material.dispose(); } o.end?.(); }
    }
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; continue; }
      this.life[i] -= dt; const j = i * 3, f = Math.max(0, this.life[i] / this.max[i]), dr = 1 - dt * 1.6;
      this.v[j] *= dr; this.v[j + 1] = this.v[j + 1] * dr - (this.free ? 0 : this.g[i] * dt); this.v[j + 2] *= dr;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      if (!this.free && this.g[i] > 0 && this.p[j + 1] < 0.05) { this.p[j + 1] = 0.05; this.v[j + 1] *= -0.35; }
      this.c[j] = this.rgb[j] * f * 1.7; this.c[j + 1] = this.rgb[j + 1] * f * 1.7; this.c[j + 2] = this.rgb[j + 2] * f * 1.7; this.s[i] = this.size[i] * (0.5 + 0.5 * f);
    }
    for (const n of ['position', 'color', 'size']) this.geo.attributes[n].needsUpdate = true;
    for (const l of this.lights) { l.t = Math.max(0, l.t - dt); l.intensity = l.d ? l.pw * (l.t / l.d) : 0; }
    this.shake = Math.max(0, this.shake - dt * 2.2);
  }
}
export { add as glowMat, col };
