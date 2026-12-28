import { Mouth } from './lips.js';
import * as THREE from 'three';
import { HEROES, CREWS } from './shared.js';
import { rig } from './rig.js';
import { dress, wingArt } from './suits.js';
import { TOON } from './surface.js';
import { wear, hair, hairKnot, loadPeople, prepareFar, EYE, eyeSize } from './flesh.js';

await loadPeople();

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);
const std = (c, rough = 0.6, metal = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const glow = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
// People from the story, dressed for an ordinary night.
const CIVIL = {
  wren: { suit: '#8a4b32', trim: '#e8d9b8', color: '#ff9d6b' }, idris: { suit: '#2d5f63', trim: '#e9efe6', color: '#7fd6c2' }, mika: { suit: '#56612c', trim: '#f0c9a8', color: '#d9ef6e' },
  nan: { suit: '#7d4668', trim: '#efe2c8', color: '#e9b87a' }, pip: { suit: '#2c78b4', trim: '#ffd24a', color: '#7ee0ff' },
  registrar: { suit: '#5d5a78', trim: '#f2f2f2', color: '#8dff9a' },
};
export const isPerson = id => Object.hasOwn(CIVIL, id);
export { TOON };
const MOM = { suit: '#a8324a', trim: '#f1dfc0', color: '#ff9db8' }, lookOf = id => HEROES[id] || CIVIL[id] || MOM, isMom = id => id.startsWith('mom-');

function rim(m) {
  m.userData.rim = true;
  return m;
}

// Drawn once per hero, however many players pick them.
const art = {}, once = (k, make) => (art[k] ||= make());
// Folded paper beasts, built from sharp facets with drawn creases.
function beast(kind) {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf5ecd9, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }), red = new THREE.MeshStandardMaterial({ color: 0xc8385a, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }), ink = new THREE.LineBasicMaterial({ color: 0x9a6a5c });
  const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, 1.4) }), p = g.userData.p = {};
  const f = (geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 12), ink)); par.add(m); return m; };
  const oct = new THREE.OctahedronGeometry(1), cone = new THREE.ConeGeometry(1, 1, 4), tri = new THREE.ConeGeometry(1, 1, 3), node = (x, y, z, par = g) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
  if (kind === 'bear') {
    f(oct, white, 0, 2, 0.4, 1.25, 1.3, 1.9, -0.25); f(oct, white, 0, 2.5, -0.7, 1.35, 1.1, 1.0); const h = p.head = node(0, 3.1, -1.6);
    f(oct, white, 0, 0, 0, 0.75, 0.68, 0.8, 0, 0, 0, h); f(cone, red, 0, -0.18, -0.75, 0.36, 0.8, 0.32, -1.57, 0.78, 0, h); for (const s of [-1, 1]) { f(tri, red, s * 0.5, 0.6, 0.1, 0.25, 0.42, 0.16, 0, 0, -s * 0.4, h); f(oct, eye, s * 0.3, 0.17, -0.58, 0.07, 0.07, 0.07, 0, 0, 0, h); }
    p.legs = [[-0.85, -1], [0.85, -1], [-0.8, 1.3], [0.8, 1.3]].map(([x, z]) => { const l = node(x, 2, z); f(cone, white, 0, -0.95, 0, 0.42, 1.9, 0.5, Math.PI, 0.78, 0, l); f(tri, red, 0, -1.9, -0.25, 0.32, 0.6, 0.18, -1.57, 0, 0, l); return l; });
  } else if (kind === 'heron') {
    f(oct, white, 0, 1.2, 0, 0.36, 0.34, 1.05); f(tri, red, 0, 1.2, 1.3, 0.34, 1.0, 0.07, 1.57); f(cone, white, 0, 1.55, -1.1, 0.15, 1.2, 0.15, -0.95); const h = node(0, 2.0, -1.65); f(oct, white, 0, 0, 0, 0.18, 0.17, 0.3, 0, 0, 0, h); f(cone, red, 0, -0.03, -0.62, 0.075, 0.85, 0.075, -1.57, 0.78, 0, h); for (const s of [-1, 1]) f(oct, eye, s * 0.13, 0.05, -0.13, 0.035, 0.035, 0.035, 0, 0, 0, h);
    p.wings = [-1, 1].map(s => { const w = node(s * 0.2, 1.35, 0), t1 = node(s * 1.3, 0, 0, w), mk = (pts, par, mat) => { const b = new THREE.BufferGeometry().setFromPoints(pts.map(q => new THREE.Vector3(...q))); b.computeVertexNormals(); return f(b, mat, 0, 0, 0, 1, 1, 1, 0, 0, 0, par); }; mk([[0, 0, -0.65], [s * 1.3, 0.12, -0.55], [0, 0, 0.7], [s * 1.3, 0.12, -0.55], [s * 1.3, 0, 0.75], [0, 0, 0.7]], w, white); mk([[0, 0.12, -0.55], [s * 1.9, 0, 0.35], [0, 0, 0.75]], t1, red); w.userData.t = t1; return w; });
  } else {
    p.seg = []; for (let i = 0; i < 10; i++) { const s = node(0, 0, 0), k = 1.5 - Math.abs(i - 6) * 0.12; f(oct, i % 3 ? white : red, 0, 0, 0, k, k, 1.25, 0, 0, i * 0.4, s); f(tri, red, 0, k + 0.35, 0, 0.14, 1.1, 0.65, 0.2, 0, 0, s); p.seg.push(s); }
    const h = p.head = node(0, 0, 0); f(cone, white, 0, 0.5, -1.5, 1.35, 3.6, 0.8, -1.57, 0.78, 0, h); p.jaw = node(0, -0.25, 0.1, h); f(cone, red, 0, -0.3, -1.3, 1.1, 3.1, 0.5, -1.57, 0.78, 0, p.jaw); for (const s of [-1, 1]) { f(oct, eye, s * 0.85, 0.85, -0.7, 0.2, 0.16, 0.3, 0, 0, 0, h); f(tri, red, s * 1.2, 1.1, 0.7, 0.3, 1.9, 0.12, 0.9, 0, -s * 0.6, h); for (let i = 0; i < 5; i++) { f(tri, white, s * (0.8 - i * 0.14), 0.0, -0.6 - i * 0.5, 0.11, 0.55, 0.11, Math.PI, 0, 0, h); f(tri, white, s * (0.7 - i * 0.12), 0.1, -0.7 - i * 0.45, 0.1, 0.45, 0.1, 0, 0, 0, p.jaw); } }
  }
  g.visible = false; return g;
}

export const ANIM = { idle: 0, run: 1, air: 2, climb: 3, fly: 4, car: 5, mourn: 6, cheer: 7, hold: 8, SHOOT: 16, SWORD: 32, CAST: 64, LINE: 128 };

export class Hero {
  constructor(id, tag) {
    const h = lookOf(id), g = this.root = new THREE.Group();
    this.hero = id; this.phase = 0; this.swing = 9; this.w = { run: 0, air: 0, climb: 0, fly: 0, mourn: 0, cheer: 0, hold: 0 };
    const suit = rim(std(h.suit, 0.6, 0.1)), trim = rim(std(h.trim, 0.32, 0.45)), light = this.light = glow(h.color, 1.9);
    const mom = isMom(id), civil = mom || !!CIVIL[id]; this.eyes = []; this.brows = [];
    const bulk = { tidewire: 0.95, cinderjack: 1.06, lumoth: 0.9, basalt: 1.32, vex: 0.92, galewright: 1.0, manyfold: 0.94, registrar: 0.98, wren: 0.88, idris: 1.0, mika: 0.87, nan: 0.98, pip: 0.84 }[id] || 0.97; this.bulk = bulk; this.size = { nan: 0.92, pip: 0.76 }[id] || (mom ? 0.95 : 1);
    const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const grp = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };

    this.hips = grp(g, 0, 0.98, 0);
    this.spine = grp(this.hips, 0, 0.06, 0);
    this.torso = new THREE.Object3D(); // its width follows the player's own shoulders
    this.neck = grp(this.spine, 0, 0.52, 0);
    this.head = grp(this.neck, 0, 0.17, 0);
    { // eyes: a wet white, a dark-edged iris, a pupil
      const white = std('#cfc6ba', 0.16, 0), col = new THREE.Color({ wren: '#4f6a3c', idris: '#2a170d', mika: '#3b2110', galewright: '#2f5fae', tidewire: '#1a7f90', lumoth: '#7d4c10', vex: '#2a7f50', manyfold: '#7a2338', registrar: '#2f9e4a', basalt: '#ff7a40', cinderjack: '#b0581a' }[id] || '#2c1b12'), iris = std(col, 0.08, 0), edge = std(col.clone().multiplyScalar(0.25), 0.1, 0), inner = std(col.clone().multiplyScalar(1.7), 0.1, 0), dark = std('#040303', 0.05, 0), k = eyeSize(id);
      for (const s of [-1, 1]) { const e = grp(this.head, s * EYE.x, EYE.y, EYE.z), disc = (r, a, m) => { const q = add(e, new THREE.SphereGeometry(EYE.r * k * r, 22, 5, 0, Math.PI * 2, 0, a).rotateX(-Math.PI / 2), m); q.castShadow = false; }; add(e, new THREE.SphereGeometry(EYE.r * k, 26, 18), white).castShadow = false; disc(1.004, 0.47, edge); disc(1.009, 0.42, iris); disc(1.013, 0.29, inner); disc(1.017, 0.19, dark); this.eyes.push(e); }
      const g = hair(id); if (g) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }); m.userData.hair = m.userData.rim = true; add(this.head, g, m); } this.hair = std({ nan: '#a9a7ad', mika: '#1b1310' }[id] || '#1c120d', 0.6, 0);
    }
    const skin = suit;
    this.gear = grp(this.spine, 0, 0, 0); // chest armour; widens with the torso
    const limb = (x, s) => {
      const upper = grp(this.spine, x, 0.42, 0);
      const fore = grp(upper, 0, -0.29, 0);
      const hand = grp(fore, 0, -0.29, 0);
      return { upper, fore, hand };
    };
    this.R = limb(0.262 * bulk, 1); this.L = limb(-0.262 * bulk, -1); this.head.scale.setScalar(civil ? 1.14 : 1.16);
    const leg = x => {
      const thigh = grp(this.hips, x, -0.03, 0);
      const shin = grp(thigh, 0, -0.43, 0);
      return { thigh, shin };
    };
    this.rl = leg(0.098 * bulk); this.ll = leg(-0.098 * bulk);

    // Each hero gets their own silhouette.
    if (id === 'tidewire') {
      add(this.head, new THREE.SphereGeometry(0.117, 40, 22, 0, 6.3, 0, 1.36).scale(0.86, 1, 0.98), trim, 0, 0.032, 0.012);
      add(this.head, new THREE.CylinderGeometry(0.106, 0.103, 0.03, 40, 1, true, Math.PI - 1.15, 2.3).scale(0.9, 1, 1.0), rim(Object.assign(std('#06222b', 0.05, 0.9), { side: THREE.DoubleSide })), 0, 0.05, 0.008); add(this.head, new THREE.TorusGeometry(0.105, 0.0022, 6, 50, 2.3).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + 1.15 - Math.PI).scale(0.9, 1, 1), light, 0, 0.034, 0.008).rotation.y = Math.PI;
      this.ribbons = [-1, 1].map(s => add(this.spine, new THREE.TorusGeometry(0.34, 0.022, 8, 40, 4.2), light, s * 0.05, 0.25, 0.12));
    } else if (id === 'cinderjack') {
      for (const s of [-1, 1]) add(this.spine, new THREE.CylinderGeometry(0.05, 0.07, 0.34, 10), trim, s * 0.1, 0.36, 0.19).rotation.x = 0.25;
      for (const s of [-1, 1]) add(this.spine, new THREE.SphereGeometry(0.045, 10, 8), light, s * 0.1, 0.53, 0.235);
    } else if (id === 'lumoth') {
      this.bun(id, 0, 0.105, 0.095, 0.04);
      for (const s of [-1, 1]) add(this.head, new THREE.CapsuleGeometry(0.008, 0.2, 3, 6), light, s * 0.06, 0.2, -0.05).rotation.set(-0.5, 0, -s * 0.5);
      const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(0.3, 0.5, 0.9, 0.55, 0.8, 0.1); wing.bezierCurveTo(0.75, -0.2, 0.5, -0.15, 0.4, -0.12); wing.bezierCurveTo(0.55, -0.5, 0.25, -0.7, 0, -0.1);
      const wm = new THREE.MeshBasicMaterial({ map: once('wing', wingArt), side: THREE.DoubleSide });
      const wg = new THREE.ShapeGeometry(wing, 16);
      this.wings = [1, -1].map(s => { const w = grp(this.spine, s * 0.05, 0.36, 0.13); const m = new THREE.Mesh(wg, wm); m.scale.x = s; w.add(m); return w; });
    } else if (id === 'basalt') {
    } else if (id === 'galewright') {
      const hair = std('#a5a8b0', 0.6), hat = rim(std('#141c33', 0.8)); this.braid = grp(this.head, 0, 0, 0.11); for (let i = 0; i < 6; i++) add(this.braid, new THREE.SphereGeometry(0.036 - i * 0.003, 10, 8), hair, 0, -0.05 - i * 0.055, 0.01 + i * 0.006);
      add(this.head, new THREE.CylinderGeometry(0.105, 0.125, 0.1, 20), hat, 0, 0.12, 0.012); add(this.head, new THREE.CylinderGeometry(0.21, 0.23, 0.014, 28).scale(0.86, 1, 1), hat, 0, 0.078, 0.02).rotation.x = 0.12; add(this.head, new THREE.TorusGeometry(0.121, 0.009, 6, 28).rotateX(Math.PI / 2), trim, 0, 0.09, 0.012);
      this.lamp = grp(this.L.hand, 0, -0.1, 0); add(this.lamp, new THREE.TorusGeometry(0.05, 0.007, 6, 18), trim); for (const y of [-0.06, -0.26]) add(this.lamp, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8), trim, 0, y, 0); for (let i = 0; i < 4; i++) add(this.lamp, new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5), trim, Math.cos(i * 1.57) * 0.064, -0.16, Math.sin(i * 1.57) * 0.064); this.flame = add(this.lamp, new THREE.IcosahedronGeometry(0.045, 0), glow(h.color, 4), 0, -0.16, 0);
      this.cape = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.12, 10, 12).translate(0, -0.56, 0), rim(new THREE.MeshStandardMaterial({ color: 0x8f2f3a, roughness: 0.8, side: THREE.DoubleSide }))); this.cape.position.set(0, 0.485, 0.205); this.cape.castShadow = true; this.spine.add(this.cape); this.capeBase = this.cape.geometry.attributes.position.array.slice();
    } else if (id === 'manyfold') {
    } else if (civil) {
      if (id !== 'pip') { const shirt = std({ wren: '#c9b48c', idris: '#c9ccc4', mika: '#c4a486', nan: '#cfc2aa', registrar: '#dcdcd6' }[id] || '#f1dfc0', 0.85, 0); shirt.userData.rim = true; add(this.spine, new THREE.TorusGeometry(0.069, 0.0135, 12, 40).rotateX(Math.PI / 2).scale(1, 1.5, 1.06), shirt, 0, 0.527, 0.004).rotation.x = 0.12; add(this.spine, new THREE.TorusGeometry(0.094, 0.017, 12, 40, 5.0).rotateZ(Math.PI / 2 - 2.5).rotateX(Math.PI / 2).rotateY(Math.PI).scale(1.12, 1.7, 0.98), suit, 0, 0.512, 0.014).rotation.x = 0.2; }
      const hr = this.hair; hr.roughness = 0.6;
      if (id === 'wren' || id === 'idris') ;
      else if (mom) { // rollers in her hair, and the slipper
        this.bun(id, 0, 0.1, 0.1, 0.036); const pink = std('#ff8fb4', 0.55, 0), pin = std('#ffe3ec', 0.5, 0), foam = std('#ff6f9f', 0.9, 0), sole = std('#5a3040', 0.8, 0), roll = new THREE.CylinderGeometry(0.021, 0.021, 0.062, 14).rotateZ(Math.PI / 2), cap = new THREE.CylinderGeometry(0.0225, 0.0225, 0.008, 14).rotateZ(Math.PI / 2);
        for (const [x, y, z] of [[0, 0.118, -0.045], [0, 0.132, 0.005], [-0.058, 0.098, -0.02], [0.058, 0.098, -0.02], [-0.06, 0.1, 0.035], [0.06, 0.1, 0.035]]) { add(this.head, roll.clone(), pink, x, y, z).rotation.z = -x * 9; for (const s of [-1, 1]) add(this.head, cap.clone(), pin, x + s * 0.028, y - x * s * 0.25, z).rotation.z = -x * 9; }
        roll.dispose(); cap.dispose(); const sl = this.slipper = grp(this.R.hand, 0, -0.22, -0.02), oval = r => new THREE.CylinderGeometry(r, r, 0.035, 28).scale(1, 1, 2.35).rotateX(Math.PI / 2); add(sl, oval(0.078).rotateX(0), foam); const under = add(sl, oval(0.08), sole, 0, 0, 0.022); under.scale.z = 0.5; add(sl, new THREE.TorusGeometry(0.072, 0.026, 10, 22, Math.PI).rotateX(Math.PI / 2), pink, 0, -0.07, -0.012); add(sl, new THREE.SphereGeometry(0.034, 14, 10), pin, 0, -0.07, -0.1);
      }
      else if (id === 'nan') { this.bun(id, 0, 0.1, 0.1, 0.038); const wire = std('#b89048', 0.25, 0.9); for (const s of [-1, 1]) { add(this.head, new THREE.TorusGeometry(0.0215, 0.0013, 8, 36), wire, s * 0.0325, 0.006, -0.107).rotation.y = -s * 0.22; add(this.head, new THREE.CylinderGeometry(0.0012, 0.0012, 0.105, 6).rotateX(Math.PI / 2), wire, s * 0.0655, 0.01, -0.05).rotation.y = s * 0.24; } add(this.head, new THREE.TorusGeometry(0.0115, 0.0013, 6, 14, Math.PI), wire, 0, 0.006, -0.112); }
      else if (id === 'pip') { this.head.scale.setScalar(1.34); add(this.spine, new THREE.TorusGeometry(0.1, 0.035, 8, 20).rotateX(1.35), suit, 0, 0.5, 0.04); }
      else if (id === 'registrar') { this.head.scale.set(1.08, 1.2, 1.08); add(this.R.hand, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14), std('#7a2f2f'), 0, -0.13, 0); add(this.R.hand, new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), std('#2a2130'), 0, -0.07, 0); }
      else { this.bun(id, 0, 0.155, 0.03, 0.043); const cup = std('#17181c', 0.45, 0.1), ring = std('#8d9a3a', 0.4, 0.2); add(this.head, new THREE.TorusGeometry(0.1, 0.0065, 10, 40, Math.PI).scale(0.93, 1.42, 1.6), cup, 0, 0.005, 0.012); for (const s of [-1, 1]) { add(this.head, new THREE.CylinderGeometry(0.03, 0.033, 0.024, 26).rotateZ(-s * Math.PI / 2), cup, s * 0.095, 0, 0.012); add(this.head, new THREE.TorusGeometry(0.024, 0.0022, 8, 28).rotateY(Math.PI / 2), ring, s * 0.107, 0, 0.012); } }
    } else {
      suit.side = THREE.DoubleSide;
      add(this.head, new THREE.TorusGeometry(0.06, 0.009, 6, 24), light, 0, 0.01, -0.112);
      this.halo = add(this.spine, new THREE.TorusGeometry(0.3, 0.009, 6, 48, 5.2), light, 0, 0.42, 0.2);
    }

    if (!civil) dress(this, id, { suit, trim, light: glow(h.color, 1.05), std, glow, rim });
    // Pistol in the right hand, sword that appears when swung
    this.gun = grp(this.R.hand, 0, -0.05, -0.02);
    add(this.gun, new THREE.BoxGeometry(0.035, 0.24, 0.055), std('#20282b', 0.3, 0.8), 0, -0.09, -0.02);
    add(this.gun, new THREE.BoxGeometry(0.016, 0.18, 0.012), light, 0, -0.1, -0.052);
    this.muzzle = grp(this.gun, 0, -0.24, -0.02);
    this.blade = grp(this.R.hand, 0, -0.04, 0);
    add(this.blade, new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), trim).rotation.x = Math.PI / 2;
    add(this.blade, new THREE.BoxGeometry(0.03, 0.18, 0.04), trim, 0, 0, -0.11);
    const bs = new THREE.Shape(); bs.moveTo(-0.035, 0); bs.lineTo(-0.04, 0.9); bs.lineTo(0.03, 1.15); bs.lineTo(0.035, 0);
    add(this.blade, new THREE.ExtrudeGeometry(bs, { depth: 0.012, bevelEnabled: false }).rotateY(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -0.12), glow(h.color, 1.5));
    this.blade.visible = false; if (civil) this.gun.scale.setScalar(0.0001);
    if (id === 'manyfold') { this.forms = {}; for (const k of ['bear', 'heron', 'leviathan']) g.add(this.forms[k] = beast(k)); }
    this.tip = grp(this.blade, 0, 0, -1.2);
    this.rig = rig(id, g, this.hips, { TOON, apart: this.cape ? [this.cape] : [], keep: [this.halo, this.flame, ...(this.ribbons || [])].filter(Boolean) });
    this.flesh = wear(this, id); { const d = this.rig.detail; this.rig.detail = m => { d(m); this.fleshDetail(m); }; } this.rig.skins.push(...this.flesh); this.mouth = new Mouth(); this.mood = [0, 0, 0, 0]; this.moodTo = [0, 0, 0, 0]; this.blinkT = 1 + Math.random() * 4; this.setMood('flat');

    this.shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 2), new THREE.MeshBasicMaterial({ color: h.color, transparent: true, opacity: 0.16, wireframe: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.shield.position.y = 1; this.shield.visible = false; g.add(this.shield);
    if (tag) this.setTag(tag.name, tag.crew);
  }

  setTag(name, crew) {
    if (this.tag) { this.root.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 48;
    const x = c.getContext('2d'); x.font = '600 28px Bahnschrift, sans-serif'; x.textAlign = 'center';
    x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(name, 128, 34); x.fillStyle = CREWS[crew].color; x.fillText(name, 128, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false }));
    this.tag.scale.set(2.2, 0.41, 1); this.tag.position.y = 2.25; this.root.add(this.tag);
  }

  setFit(f) { // camera calibration: shoulders, torso, arms
    if (!f) return;
    this.torso.scale.x = this.gear.scale.x = f[0]; this.R.upper.position.x = Math.abs(this.R.upper.position.x) * 0 + 0.262 * f[0] * (this.hero === 'basalt' ? 1.32 : 1); this.L.upper.position.x = -this.R.upper.position.x;
    this.spine.scale.y = f[1]; this.R.upper.scale.setScalar(f[2]); this.L.upper.scale.setScalar(f[2]);
  }

  setMood(k) { // happy, angry, sad, shock, flat
    this.moodTo = { happy: [1, 0.25, 0, 0.02], angry: [-0.45, -0.9, -0.75, 0.03], sad: [-0.75, 0.2, 0.95, 0.02], shock: [-0.1, 1.1, 0.2, 0.95], flat: [0.05, 0, 0, 0] }[k] || [0, 0, 0, 0];
  }
  fold(kind, sec) { if (this.forms) { for (const f of Object.values(this.forms)) f.visible = false; this.form = { f: this.forms[kind], kind, t: 0, sec }; } }
  updateForm(t, dt) {
    const o = this.form; if (!o) { this.hips.visible = true; return; } o.t += dt; const k = Math.min(1, o.t / 0.16, Math.max(0, (o.sec - o.t) / 0.16)), p = o.f.userData.p;
    if (o.t > o.sec) { o.f.visible = false; this.form = null; this.hips.visible = true; return; } this.hips.visible = false; o.f.visible = true; o.f.scale.set(Math.max(0.02, k), Math.max(0.02, k * k), Math.max(0.02, k));
    if (o.kind === 'bear') { const s = Math.min(1, o.t / 0.42), up = Math.sin(s * Math.PI * 0.5); o.f.rotation.x = o.t < 0.42 ? up * 0.75 : 0.75 - Math.min(1, (o.t - 0.42) * 14) * 0.95; o.f.position.y = o.t < 0.42 ? up * 0.8 : 0; p.legs.forEach((l, i) => { l.rotation.x = i < 2 ? (o.t < 0.42 ? up * 1.7 : 0.3) : -o.f.rotation.x * 0.7; }); }
    else if (o.kind === 'heron') p.wings.forEach((w, i) => { const a = Math.sin(t * 9) * 0.62; w.rotation.z = (i ? 1 : -1) * a; w.userData.t.rotation.z = (i ? 1 : -1) * Math.sin(t * 9 - 0.9) * 0.6; });
    else { const u = o.t / o.sec, reach = Math.min(1, u * 1.6); p.seg.forEach((s, i) => { const q = i / 9 * reach; s.position.set(Math.sin(t * 3 + i * 0.6) * 0.9, 1 + Math.sin(q * Math.PI) * 6.5 + Math.sin(t * 7 + i) * 0.25, 3 - q * 15); s.rotation.x = -Math.cos(q * Math.PI) * 0.9; }); const e = p.seg[9].position; p.head.position.set(e.x, e.y + 0.4, e.z - 1); p.head.rotation.x = -0.25; p.jaw.rotation.x = -0.15 - Math.abs(Math.sin(o.t * 5.7)) * 0.75; }
  }
  ghost() { this.root.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.material.color).lerp(new THREE.Color('#e9b87a'), 0.45), transparent: true, opacity: 0.62 }); if (o.isSkinnedMesh && o.geometry.attributes.color) { const m = o.material, c = new THREE.Color('#e9b87a'); m.color.set(1, 1, 1); m.vertexColors = true; m.onBeforeCompile = s => { s.uniforms.gold = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 gold;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,gold,.45);'); }; } o.castShadow = false; } }); }

  // The same hero, from a city where it went worse.
  dim() { this.own = this.rig.skins.map(s => { const m = s.material.clone(); m.onBeforeCompile = s.material.onBeforeCompile; m.customProgramCacheKey = s.material.customProgramCacheKey; m.color.multiply(new THREE.Color('#7a83c4')); return (s.material = m); }); }

  slash() { this.swing = 0; this.combo = ((this.combo || 0) + 1) % 3; }

  bun(id, x, y, z, r) { const g = hairKnot(id, r); if (g) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }); m.userData.hair = m.userData.rim = true; const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; this.head.add(o); } }
  // Small living movements: expressions ease in, eyes blink and wander.
  live(dt, t) {
    const k = 1 - Math.exp(-9 * dt), u = this.face; for (let i = 0; i < 4; i++) this.mood[i] += (this.moodTo[i] - this.mood[i]) * k; const M = this.mouth.step(dt); this.hush = (this.hush || 0) + ((M.on ? 1 : 0) - (this.hush || 0)) * k; u.uMood.value.set(this.mood[0] * (1 - 0.35 * this.hush), this.mood[1] + M.up * 0.35, this.mood[2], this.mood[3] * (1 - this.hush) + M.o * 0.74); u.uSay.value.set(M.w * 0.9, Math.max(M.p, 0.7 * (1 - Math.min(1, u.uMood.value.w * 5)))); // lips meet at rest
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 4; u.uBlink.value = this.blinkT < 0.16 ? Math.sin(this.blinkT / 0.16 * Math.PI) : 0;
    if ((this.lookT = (this.lookT || 0) - dt) < 0) { this.lookT = 0.6 + Math.random() * 2.2; this.gaze = [(Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.3]; } for (const e of this.eyes) { e.rotation.x += (this.gaze[0] - e.rotation.x) * Math.min(1, dt * 22); e.rotation.y += (this.gaze[1] - e.rotation.y) * Math.min(1, dt * 22); }
  }

  // s: { anim, pitch, speed, arms }
  update(dt, t, s) {
    const base = s.anim & 15, w = this.w, k = 1 - Math.exp(-12 * dt);
    for (const n of ['run', 'air', 'climb', 'fly', 'mourn', 'cheer', 'hold']) w[n] += ((base === ANIM[n] ? 1 : 0) - w[n]) * k;
    this.phase += dt * (base === ANIM.climb ? 13 : 5 + Math.min(s.speed, 24) * 0.62);
    const a = Math.sin(this.phase), run = Math.max(w.run, w.climb), lean = Math.min(s.speed / 22, 1);
    const idle = Math.sin(t * 1.8 + this.root.id) * 0.02, car = base === ANIM.car;
    this.hips.position.y = car ? 0.62 : 0.96 + idle * 0.4 + Math.abs(Math.cos(this.phase)) * 0.06 * run - 0.05 * run - 0.47 * w.mourn + Math.abs(Math.sin(t * 7)) * 0.16 * w.cheer;
    this.hips.rotation.x = -(0.12 + 0.3 * lean) * w.run - 1.15 * w.fly + 0.1 * w.climb - 0.12 * w.air;
    this.hips.rotation.y = a * 0.12 * run;
    this.spine.rotation.set(-0.04 - 0.1 * w.run, -a * 0.22 * run, 0);
    if (w.mourn > 0.01) { const sob = Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.3)) * 0.05; this.spine.rotation.x -= w.mourn * (0.62 + sob); }
    this.head.rotation.x = -0.65 * w.mourn - 0.25 * w.hold + THREE.MathUtils.clamp(s.pitch * 0.6, -0.6, 0.5) + 0.2 * w.run + 0.9 * w.fly;
    const legs = (l, d) => {
      const f = d * a;
      l.thigh.rotation.x = car ? 1.45 : f * (0.55 + 0.45 * lean) * run + 0.12 * run + (d > 0 ? 0.75 : -0.1) * w.air + 0.1 * w.fly * d;
      l.shin.rotation.x = car ? -1.3 : -(0.15 + Math.max(0, Math.sin(this.phase - 1.1) * d) * 1.35) * run - (d > 0 ? 1.2 : 0.45) * w.air - 0.15 * w.fly;
      l.thigh.rotation.x += w.mourn * (d > 0 ? 1.5 : 0.05); l.shin.rotation.x -= w.mourn * (d > 0 ? 1.55 : 1.62);
      l.thigh.rotation.z = d * (0.04 + 0.05 * (1 - run));
    };
    legs(this.rl, 1); legs(this.ll, -1);

    // Arms: procedural by default, then overridden by camera, aiming, casting or the sword.
    const q = this.q ||= { r: new THREE.Quaternion(), rf: new THREE.Quaternion(), l: new THREE.Quaternion(), lf: new THREE.Quaternion() };
    const e = this.eu ||= new THREE.Euler();
    const set = (k2, x, y, z) => q[k2].setFromEuler(e.set(x, y, z));
    if (car) { set('r', 1.2, 0, 0.1); set('l', 1.2, 0, -0.1); set('rf', 0.3, 0, 0); set('lf', 0.3, 0, 0); }
    else {
      const up = w.climb * 2.3 + w.fly * -0.5;
      set('r', -a * 0.9 * run + up + 0.05, 0, 0.14 + 0.9 * w.air + 0.5 * w.fly); set('l', a * 0.9 * run + up + 0.05, 0, -0.14 - 0.9 * w.air - 0.5 * w.fly);
      set('rf', 0.25 + 1.15 * w.run + 0.5 * w.air, 0, 0); set('lf', 0.25 + 1.15 * w.run + 0.5 * w.air, 0, 0);
    }
    if (w.mourn > 0.3) { set('r', 1.05, 0, -0.35); set('l', 1.05, 0, 0.35); set('rf', 1.75, 0, 0); set('lf', 1.75, 0, 0); }
    if (w.cheer > 0.3) { set('r', 2.9, 0, 0.35 + Math.sin(t * 14) * 0.12); set('l', 0.2, 0, -0.5); set('rf', 0.3, 0, 0); set('lf', 1.9, 0, 0); }
    if (w.hold > 0.3) { set('r', 1.25, 0, -0.42); set('l', 1.0, 0, 0.42); set('rf', 0.75, 0, -0.5); set('lf', 0.85, 0, 0.5); }
    const inv = this.iq ||= new THREE.Quaternion(), v = this.v3 ||= V(0, 0, 0);
    inv.setFromEuler(e.set(this.hips.rotation.x + this.spine.rotation.x, 0, 0)).invert(); // keep aim level while leaning
    if (s.arms) {
      const m = s.arms, put = (u, f, i) => {
        q[u].setFromUnitVectors(DOWN, v.set(m[i], m[i + 1], m[i + 2]).normalize().applyQuaternion(inv));
        q[f].setFromUnitVectors(DOWN, v.set(m[i + 3], m[i + 4], m[i + 5]).normalize().applyQuaternion(inv).applyQuaternion((this.tq ||= new THREE.Quaternion()).copy(q[u]).invert()));
      };
      put('r', 'rf', 0); put('l', 'lf', 6);
    } else {
      if (s.anim & ANIM.SHOOT) { q.r.setFromUnitVectors(DOWN, v.set(-0.12, Math.sin(s.pitch), -Math.cos(s.pitch)).normalize().applyQuaternion(inv)); set('rf', 0.04, 0, 0); }
      if (s.anim & ANIM.CAST) { q.l.setFromUnitVectors(DOWN, v.set(0.1, Math.sin(s.pitch) + 0.1, -Math.cos(s.pitch)).normalize().applyQuaternion(inv)); set('lf', 0.1, 0, 0); }
    }
    this.swing += dt;
    const sw = this.swing < 0.36; this.blade.visible = this.swing < 0.6; this.gun.visible = !this.blade.visible;
    if (sw && !s.arms) {
      const p = 1 - Math.pow(1 - this.swing / 0.36, 3), c = this.combo;
      if (c === 1) v.set(1.1 - 2.3 * p, 0.25 - 0.5 * p, -0.75); else if (c === 2) v.set(-1.1 + 2.4 * p, -0.35 + 0.7 * p, -0.75); else v.set(0.15, 1.3 - 2.3 * p, -0.5 - 0.5 * p);
      q.r.setFromUnitVectors(DOWN, v.normalize().applyQuaternion(inv)); set('rf', 0.15, 0, 0);
      this.spine.rotation.y += c === 1 ? -0.5 + p : c === 2 ? 0.5 - p : 0;
    }
    if (s.hand) { const l = s.hand.side === 'l'; q[l ? 'l' : 'r'].setFromUnitVectors(DOWN, v.copy(s.hand.d).applyQuaternion(inv)); set(l ? 'lf' : 'rf', 0.06, 0, 0); } // holding somebody's hand
    this.blade.rotation.x = -1.2; // blade continues the line of the arm
    const kk = 1 - Math.exp(-(sw ? 40 : 18) * dt);
    this.R.upper.quaternion.slerp(q.r, kk); this.R.fore.quaternion.slerp(q.rf, kk);
    this.L.upper.quaternion.slerp(q.l, kk); this.L.fore.quaternion.slerp(q.lf, kk);

    if (this.ribbons) this.ribbons.forEach((r, i) => { r.rotation.set(1.2 + Math.sin(t * 1.3 + i) * 0.4, t * (i ? -1.4 : 1.7), i * 1.5); });
    if (this.wings) this.wings.forEach((g, i) => { const f = Math.sin(t * (w.fly > 0.4 ? 26 : 5)) * (w.fly > 0.4 ? 0.7 : 0.18); g.rotation.y = (i ? 1 : -1) * (0.55 + f); g.scale.setScalar(0.75 + 0.75 * w.fly); });
    if (this.halo) this.halo.rotation.z = -Math.floor(t * 2) * 0.5;
    if (this.coat) this.coat.forEach((c, i) => { c.rotation.x = 0.1 + 0.75 * lean * w.run + 0.5 * w.air + Math.sin(t * 7 + i) * 0.08 * (0.3 + lean); });
    if (this.shield.visible) this.shield.rotation.y = t;
    { const m = w.mourn > 0.3 ? 'sad' : w.cheer > 0.3 ? 'happy' : (s.anim & (ANIM.SHOOT | ANIM.CAST)) || sw ? 'angry' : null; if (m !== this.autoMood) { if (m || this.autoMood) this.setMood(m || 'flat'); this.autoMood = m; } }
    if (this.flame) { this.flame.rotation.set(t * 2, t * 3, 0); this.flame.scale.setScalar(1 + Math.sin(t * 23) * 0.18 + Math.sin(t * 7) * 0.12); this.lamp.quaternion.copy(this.L.upper.quaternion).multiply(this.L.fore.quaternion).invert(); }
    if (this.braid) this.braid.rotation.x = 0.15 + 0.7 * lean * w.run + Math.sin(t * 5) * 0.06;
    if (this.cape) { const a = this.cape.geometry.attributes.position, b = this.capeBase, blow = 0.16 + 0.95 * lean * Math.max(w.run, w.air * 0.8) + 0.55 * w.air + 0.3 * w.fly; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = -b[i * 3 + 1]; a.setXYZ(i, x * (1 + y * 0.45), -y * Math.cos(blow * 0.8), 0.03 + y * Math.sin(blow * 0.8) + Math.sin(y * 6 - t * 7 + x * 4) * 0.055 * y * (0.4 + blow) - Math.abs(x) * 0.22 * (1 - y * 0.6)); } a.needsUpdate = true; this.cape.geometry.computeVertexNormals(); }
    this.updateForm(t, dt); this.live(dt, t);
  }

  dispose() { this.root.removeFromParent(); this.rig.skeleton.dispose(); this.frame.dispose(); this.frameHead.dispose(); this.faceMat.dispose(); this.own?.forEach(m => m.dispose()); this.root.traverse(o => { if (o.isSkinnedMesh || o.layers.mask === 0) return; if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); } // suits are shared between players
}

// A splinter of volcanic glass: an eight-sided spike whose faces have been struck off in chips.
function splinter() {
  const base = new THREE.OctahedronGeometry(1).attributes.position, P = [], a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), S = 7, cuts = Array.from({ length: 34 }, (_, i) => { const k = i * 2.39996, y = 1 - (i + 0.5) / 17, r = Math.sqrt(1 - y * y); return [V(Math.cos(k) * r, y * 0.8, Math.sin(k) * r).normalize(), 0.585 + 0.09 * Math.abs(Math.sin(i * 12.9))]; });
  const chip = p => { for (const [n, d] of cuts) { const o = p.dot(n) - d; if (o > 0 && Math.abs(p.y) < 0.86) p.addScaledVector(n, -o * 0.75); } return p; };
  for (let f = 0; f < base.count; f += 3) { a.fromBufferAttribute(base, f); b.fromBufferAttribute(base, f + 1); c.fromBufferAttribute(base, f + 2); const at = (i, j) => chip(V(0, 0, 0).addScaledVector(a, 1 - (i + j) / S).addScaledVector(b, i / S).addScaledVector(c, j / S)); for (let i = 0; i < S; i++) for (let j = 0; j < S - i; j++) { P.push(...at(i, j), ...at(i + 1, j), ...at(i, j + 1)); if (i + j < S - 1) P.push(...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); return g;
}
// The core: dark crust drifting over fire.
function molten(c, k) { const m = glow(c, k); m.onBeforeCompile = s => { s.uniforms.uT = MOLT; s.uniforms.uToon = TOON; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position*9.;vV=normalize((modelViewMatrix*vec4(normal,0.)).xyz);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vV;uniform float uT,uToon;float h3(vec3 p){p=fract(p*vec3(.1031,.103,.0973)+7.);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\n{float n=nn(vB*1.6+vec3(0.,-uT*.7,uT*.2))*.65+nn(vB*4.+vec3(uT*.4))*.35;float hot=smoothstep(.36,.66,n);vec3 q=diffuseColor.rgb;vec3 l=mix(q*vec3(.05,.025,.03),q*vec3(1.,.62,.5),hot);l+=q*pow(hot,5.)*1.3;l*=.45+.75*max(0.,vV.z);diffuseColor.rgb=mix(l,q,uToon);}'); }; return m; }
const MOLT = { value: 0 };
// Rift creatures: broken black glass around a burning core.
const G = {}, MM = {};
// A heater shield: flat top, pointed foot, bowed towards you.
const shieldGeo = () => { if (G.shield) return G.shield; const h = new THREE.Shape(); h.moveTo(-0.6, 0.82); h.quadraticCurveTo(0, 0.7, 0.6, 0.82); h.bezierCurveTo(0.68, -0.1, 0.42, -0.6, 0, -0.95); h.bezierCurveTo(-0.42, -0.6, -0.68, -0.1, -0.6, 0.82); const g = new THREE.ExtrudeGeometry(h, { depth: 0.07, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 0.5); g.computeVertexNormals(); return G.shield = g; };
// What each new kind is made of: light, shell, size.
const LOOK = { bomber: ['#ffc21a', '#4a1710', 1], splitter: ['#c66bff', '#33205a', 1.2], tiny: ['#ff9a3a', '#5e3414', 0.55], nurse: ['#4dff9a', '#dfe9e4', 1], knight: ['#6fb4ff', '#7d8d9c', 1.22], eye: ['#ff3a3a', '#1d2128', 1], jumper: ['#2affc8', '#0f4a43', 1.05] };
function mobAssets() {
  if (G.core) return;
  G.core = new THREE.IcosahedronGeometry(0.26, 5); G.shard = splinter(); G.ring = new THREE.TorusGeometry(1, 0.02, 8, 72);
  MM.shell = rim(new THREE.MeshStandardMaterial({ color: 0x1b1822, roughness: 0.16, metalness: 0.05 })); MM.shell.userData.glass = true;
  MM.eye = glow('#fffbe8', 1.15); MM.pupil = glow('#0b0612', 1); MM.tie = std('#ff3d5e', 0.6, 0); MM.card = glow('#ffffff', 1); G.ball = new THREE.SphereGeometry(1, 18, 14); G.box = new THREE.BoxGeometry(1, 1, 1);
  for (const [k, [c, s]] of Object.entries(LOOK)) { MM[k] = glow(c, 2.3); MM['c_' + k] = molten(c, 2.8); MM['s_' + k] = rim(new THREE.MeshStandardMaterial({ color: s, roughness: k === 'knight' ? 0.34 : 0.55, metalness: k === 'knight' ? 0.75 : 0.05 })); }
  { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 128; c.height = 96; x.fillStyle = '#ff3d5e'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#fff'; x.fillRect(5, 28, 118, 63); x.font = '22px Impact'; x.textAlign = 'center'; x.fillText('HELLO, I AM', 64, 22); x.fillStyle = '#0b0612'; x.font = '56px Impact'; x.fillText('No. 4', 64, 80); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; MM.badge = new THREE.MeshBasicMaterial({ map: t }); }
  MM.husk = glow('#ff5a2a', 2.6); MM.lancer = glow('#c8f04a', 2.2); MM.warden = glow('#ff3b3b', 2.8); MM.hit = glow('#ffffff', 3); MM.ice = glow('#9be8a0', 1.6); MM.c_husk = molten('#ff5a2a', 3.4); MM.c_lancer = molten('#b8f04a', 2.6); MM.c_warden = molten('#ff3b2b', 3.6); MM.c_ally = molten('#4fd0ff', 2.8); MM.armour = rim(new THREE.MeshStandardMaterial({ color: 0xb9c7cf, roughness: 0.42, metalness: 0.5 })); MM.gun = new THREE.MeshStandardMaterial({ color: 0x23282d, roughness: 0.4, metalness: 0.8 }); MM.stripe = glow('#4fd0ff', 1.8);
}
// A rival hero, wearing the same interface as a rift creature.
export class Rival {
  constructor(hero) { this.kind = 'rival'; this.hero = hero; this.m = new Hero(hero); this.root = this.m.root; this.pos = V(0, 0, 0); this.yaw = 0; this.hp = this.max = 1; this.h = 2; this.rad = 0.65; this.act = this.shotT = 9; this.flash = 0; this.castT = 0; }
  update(dt, t, speed) { this.shotT += dt; this.castT -= dt; if (this.act === 0) this.m.slash(); this.act += dt; this.m.update(dt, t, { anim: (this.castT > 0 ? ANIM.cheer : this.pos.y > 0.3 ? ANIM.air : speed > 1 ? ANIM.run : ANIM.idle) | (this.shotT < 0.3 ? ANIM.SHOOT : 0), pitch: 0, speed: Math.min(speed, 18), arms: null }); }
  dispose() { this.m.dispose(); }
}
export class Mob {
  constructor(kind) {
    mobAssets(); this.kind = kind; this.flash = 0; this.act = 9;
    const g = this.root = new THREE.Group(), n = this.body = new THREE.Group(), look = LOOK[kind], floats = kind === 'lancer' || kind === 'eye' || kind === 'nurse', skin = look ? MM['s_' + kind] : kind === 'ally' ? MM.armour : MM.shell; g.add(n);
    const sh = (x, y, z, sx, sy, sz, rx = 0, rz = 0, p = n) => { const m = new THREE.Mesh(G.shard, skin); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); m.castShadow = true; p.add(m); return m; };
    this.core = new THREE.Mesh(G.core, MM['c_' + kind]); this.core.position.set(0, 1.25, 0); n.add(this.core);
    this.legs = [];
    if (floats) {
      sh(0, 1.7, 0.1, 0.22, 0.6, 0.22); sh(0, 0.75, 0.1, 0.2, 0.65, 0.2);
      this.bow = [sh(0.55, 1.3, -0.2, 0.09, 0.85, 0.14, 0.3, -0.3), sh(-0.55, 1.3, -0.2, 0.09, 0.85, 0.14, 0.3, 0.3)];
      this.halo = new THREE.Mesh(G.ring, MM[kind]); this.halo.scale.setScalar(0.5); this.halo.position.set(0, 1.25, -0.25); n.add(this.halo);
    } else {
      sh(0, 1.65, 0.05, 0.42, 0.34, 0.36); sh(0.3, 1.45, 0, 0.3, 0.42, 0.28, 0, -0.5); sh(-0.3, 1.45, 0, 0.3, 0.42, 0.28, 0, 0.5); sh(0, 0.9, 0.05, 0.24, 0.3, 0.2);
      this.jaw = sh(0, 1.98, -0.18, 0.17, 0.22, 0.24, 0.5);
      for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.2, 0.85, 0); sh(0, -0.4, 0, 0.12, 0.48, 0.14, 0, 0, l); n.add(l); this.legs.push(l); }
      this.arms = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.55, 1.5, 0); sh(0, -0.35, -0.05, 0.11, 0.42, 0.13, 0.2, 0, l); sh(0, -0.9, -0.2, 0.06, 0.5, 0.12, 0.35, 0, l); n.add(l); return l; });
    }
    if (kind === 'ally') { // the city's own soldiers: same workshop, better employer
      const b = (m, x, y, z, a, c, d, p = n) => { const o = new THREE.Mesh(G.box, m); o.position.set(x, y, z); o.scale.set(a, c, d); p.add(o); }; b(MM.gun, 0, -0.98, -0.42, 0.09, 0.14, 0.85, this.arms[1]); b(MM.gun, 0, -1.08, -0.2, 0.07, 0.2, 0.1, this.arms[1]); b(MM.stripe, 0, -0.93, -0.5, 0.1, 0.03, 0.4, this.arms[1]); b(MM.stripe, 0.42, 1.62, -0.2, 0.05, 0.22, 0.05); b(MM.stripe, -0.42, 1.62, -0.2, 0.05, 0.22, 0.05); b(MM.gun, 0, 1.45, 0.34, 0.42, 0.5, 0.2);
    }
    if (look) { // props, so you can tell them apart from across the street
      const b = (m, x, y, z, a, c, d, r = 0, geo = G.box) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(a, c, d); o.rotation.z = r; o.castShadow = true; n.add(o); return o; }, L = MM[kind];
      if (kind === 'bomber') { b(MM.gun, 0, 1.4, 0.52, 0.46, 0.46, 0.46, 0, G.ball); b(L, 0, 1.4, 0.52, 0.475, 0.07, 0.475, 0, G.ball); b(L, 0, 1.4, 0.52, 0.07, 0.475, 0.475, 0, G.ball); b(MM.gun, 0, 1.92, 0.52, 0.09, 0.16, 0.09); b(L, 0.05, 2.08, 0.52, 0.06, 0.06, 0.06, 0, G.ball); }
      if (kind === 'knight') { const S = shieldGeo(); b(MM.gun, 0, 1.2, -0.72, 0.98, 1, 1, 0, S); b(skin, 0, 1.22, -0.8, 0.86, 0.88, 1, 0, S); for (const s of [-1, 1]) for (const y of [1.5, 1.2]) b(L, s * 0.17, y, -0.93, 0.44, 0.075, 0.04, s * 0.6); b(skin, 0, 2.25, -0.15, 0.4, 0.26, 0.44); b(L, 0, 2.5, -0.05, 0.07, 0.26, 0.42); }
      if (kind === 'nurse') { b(MM.tie, 0, 1.3, -0.42, 0.13, 0.4, 0.05); b(MM.tie, 0, 1.3, -0.42, 0.4, 0.13, 0.05); b(skin, 0, 2.12, -0.05, 0.46, 0.16, 0.36); b(MM.tie, 0, 2.13, -0.24, 0.13, 0.05, 0.03); b(MM.tie, 0, 2.13, -0.24, 0.05, 0.13, 0.03); }
      if (kind === 'splitter') { for (const s of [-1, 1]) { b(skin, s * 0.36, 2.0, -0.08, 0.25, 0.29, 0.25, 0, G.ball); b(MM.eye, s * 0.36, 2.04, -0.3, 0.1, 0.12, 0.05, 0, G.ball); b(MM.pupil, s * 0.36, 2.03, -0.345, 0.04, 0.05, 0.02, 0, G.ball); } b(L, 0, 1.45, -0.32, 0.045, 0.85, 0.04); }
      if (kind === 'jumper') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const r = b(L, s * 0.2, 0.12 + i * 0.13, 0, 0.15, 0.15, 0.6, 0, G.ring); r.rotation.x = Math.PI / 2 + 0.16; }
      if (kind === 'eye') { b(MM.gun, 0.34, 1.62, -0.55, 0.1, 0.13, 1.5); b(L, 0.34, 1.62, -1.32, 0.07, 0.07, 0.05); b(MM.gun, 0.34, 1.78, -0.35, 0.08, 0.1, 0.4); }
      n.scale.setScalar(look[2]); this.big = look[2];
    }
    if (kind === 'warden') {
      n.scale.setScalar(4);
      this.rings = [1.1, 1.45].map((r, i) => { const m = new THREE.Mesh(G.ring, MM.warden); m.scale.setScalar(r); m.position.y = 1.35; m.rotation.x = 1.3 + i * 0.3; n.add(m); return m; });
      for (let i = 0; i < 5; i++) sh(Math.cos(i * 0.5 + 0.57) * 0.55, 2.35 + Math.sin(i * 0.5 + 0.57) * 0.25, 0.05, 0.07, 0.36, 0.07, 0, (2 - i) * 0.3);
    }
    // Faces: they are office staff, and it shows.
    const ball = (m, x, y, z, a, b = a, c = a) => { const o = new THREE.Mesh(G.ball, m); o.position.set(x, y, z); o.scale.set(a, b, c); n.add(o); return o; };
    if (floats) { ball(kind === 'eye' ? MM.eye_ ||= glow('#ff3a3a', 2) : MM.eye, 0, 1.86, -0.12, 0.17, 0.17, 0.12); ball(MM.pupil, 0, 1.86, -0.225, 0.07, 0.085, 0.03); const lid = new THREE.Mesh(G.box, MM.shell); lid.position.set(0, 1.97, -0.17); lid.scale.set(0.38, 0.1, 0.2); n.add(lid); }
    else if (kind !== 'splitter') for (const s of [-1, 1]) { const w = kind === 'warden'; ball(w ? MM.warden : MM.eye, s * 0.115, 2.02, -0.33, 0.105, w ? 0.07 : 0.13, 0.07); ball(MM.pupil, s * 0.1, 2.01, -0.392, 0.036, w ? 0.04 : 0.05, 0.02); if (w) { const b = new THREE.Mesh(G.box, MM.shell); b.position.set(s * 0.12, 2.12, -0.36); b.scale.set(0.26, 0.07, 0.12); b.rotation.z = s * 0.45; n.add(b); } }
    this.rig = rig(kind, g, n, { TOON, apart: [this.core], keep: [this.halo, ...(this.rings || [])].filter(Boolean), radius: kind === 'warden' ? 11 : 2.6, height: kind === 'warden' ? 5 : 1.2 });
    this.pos = V(0, 0, 0); this.yaw = 0; this.hp = this.max = 1;
    this.h = kind === 'warden' ? 8.4 : 2.1 * (this.big || 1); this.rad = kind === 'warden' ? 2.8 : 0.75 * (this.big || 1);
  }
  // Intern 4's uniform, used in the comics.
  intern() { this.core.scale.setScalar(0.5); this.core.visible = false; const put = (g, m, x, y, z, a, b, c, r = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.z = r; this.body.add(o); }; put(G.shard, MM.tie, 0, 1.6, -0.34, 0.06, 0.06, 0.05); put(G.shard, MM.tie, 0.01, 1.32, -0.33, 0.085, 0.26, 0.03); put(G.box, MM.badge, 0.27, 1.5, -0.32, 0.24, 0.18, 0.01, 0.12); }
  update(dt, t, speed) {
    const n = this.body, k = this.slow ? 0.1 : 1;
    this.ph = (this.ph || this.root.id) + dt * k * (this.kind === 'warden' ? 3 : 4 + speed);
    this.act += dt; this.flash -= dt;
    const a = Math.sin(this.ph);
    this.legs.forEach((l, i) => { l.rotation.x = a * (i ? -0.8 : 0.8) * Math.min(1, speed / 3); });
    const hit = this.act < 0.4 ? Math.sin(this.act / 0.4 * Math.PI) : 0;
    this.arms?.forEach((l, i) => { l.rotation.x = 0.5 + a * (i ? 0.3 : -0.3) + hit * 1.8; });
    if (this.halo) { n.position.y = 0.35 + Math.sin(this.ph * 0.5) * 0.12; this.halo.rotation.z = t * 2; this.halo.scale.setScalar(0.5 + hit * 0.4); }
    this.rings?.forEach((r, i) => { r.rotation.z += dt * k * (i ? -0.9 : 1.2); r.rotation.y = Math.sin(t * 0.7 + i) * 0.4; });
    n.rotation.x = -Math.min(0.35, speed * 0.04);
    if (this.fuse > 0) { this.fuse -= dt; this.flash = Math.sin(t * 60) > 0 ? 0.02 : 0; n.scale.setScalar(this.big * (1.35 - this.fuse * 0.45)); }
    this.core.scale.setScalar(1 + Math.sin(t * 6) * 0.1);
    this.core.material = this.flash > 0 ? MM.hit : this.slow ? MM.ice : MM['c_' + this.kind]; MOLT.value = t;
  }
  dispose() { this.root.removeFromParent(); this.rig.skeleton.dispose(); } // geometry and materials are shared
}
prepareFar([...Object.keys(HEROES), ...Object.keys(CIVIL)]);
