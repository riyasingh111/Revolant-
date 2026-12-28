// Spaceships, built from smooth hull sections. Every ship points along -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './shared.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// A hull through a list of cross sections [z, half width, half height, y, squareness]. Squareness 2 is an ellipse, 6 nearly a box.
function hull(list, sides = 28, cap = true) {
  const p = [], uv = [], ix = [], n = sides + 1;
  list.forEach(([z, w, h, y = 0, q = 2.4], i) => { for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(Math.sign(c) * Math.abs(c) ** (2 / q) * w, y + Math.sign(s) * Math.abs(s) ** (2 / q) * h, z); uv.push(k / sides * 3, z * 0.22); } if (i) for (let k = 0; k < sides; k++) { const a = (i - 1) * n + k, b = i * n + k; ix.push(a, a + 1, b, b, a + 1, b + 1); } });
  if (cap) for (const [i, d] of [[0, 1], [list.length - 1, -1]]) { const c = p.length / 3, l = list[i]; p.push(0, l[3] || 0, l[0]); uv.push(0.5, l[0] * 0.22); for (let k = 0; k < sides; k++) { const a = i * n + k; if (d < 0) ix.push(c, a, a + 1); else ix.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const nm = g.attributes.normal; list.forEach((_, i) => { const a = i * n, b = a + sides, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), L = Math.hypot(x, y, z) || 1; for (const k of [a, b]) nm.setXYZ(k, x / L, y / L, z / L); }); // no seam
  return g;
}
// A wing or fin: a flat outline (x, z) with a thickness that thins to the tip.
function wing(pts, thick, lift = 0) {
  const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.7, bevelSize: thick * 0.7, bevelSegments: 3, steps: 1 }); g.rotateX(Math.PI / 2); g.translate(0, thick / 2, 0);
  const a = g.attributes.position, far = Math.max(...pts.map(q => Math.abs(q[0]))); for (let i = 0; i < a.count; i++) { const k = Math.abs(a.getX(i)) / far; a.setY(i, a.getY(i) * (1 - k * 0.72) + lift * k); } const uv = g.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, a.getX(i) * 0.3, a.getZ(i) * 0.22); g.computeVertexNormals(); return g.index ? g : index(g);
}
const index = g => { g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; };
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)));
const flip = g => { const m = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)), a = m.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } return m; };
const both = g => [g, flip(g)];
const tube = (r, l, r2 = r, n = 24) => new THREE.CylinderGeometry(r2, r, l, n, 1, true).rotateX(Math.PI / 2), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const join = list => mergeGeometries(list.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g : index(g); }));

// Panel lines, rivets, wear and stencils, drawn once and wrapped around every hull.
let skins;
function panels() {
  if (skins) return skins; const N = 1024, make = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, R = rng(81), a = make(), b = make(), m = make(), x = a.getContext('2d'), h = b.getContext('2d'), o = m.getContext('2d');
  x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N); o.fillStyle = 'rgb(0,120,190)'; o.fillRect(0, 0, N, N);
  const cut = (X, Y, W, H, d) => { if (d && (W > 90 || H > 90)) { const k = 0.3 + R() * 0.4; if (W > H) { cut(X, Y, W * k, H, d - 1); cut(X + W * k, Y, W * (1 - k), H, d - 1); } else { cut(X, Y, W, H * k, d - 1); cut(X, Y + H * k, W, H * (1 - k), d - 1); } return; }
    const v = 196 + R() * 50 | 0, g = 118 + R() * 22 | 0; x.fillStyle = `rgb(${v},${v},${v - 3})`; x.fillRect(X, Y, W, H); h.fillStyle = `rgb(${g},${g},${g})`; h.fillRect(X, Y, W, H); o.fillStyle = `rgb(0,${95 + R() * 70 | 0},${170 + R() * 60 | 0})`; o.fillRect(X, Y, W, H);
    x.strokeStyle = 'rgba(38,40,44,.85)'; x.lineWidth = 2.4; x.strokeRect(X, Y, W, H); h.strokeStyle = '#1c1c1c'; h.lineWidth = 3.4; h.strokeRect(X, Y, W, H); x.fillStyle = 'rgba(40,42,46,.5)'; h.fillStyle = '#b8b8b8'; for (let i = 8; i < W - 4; i += 15) for (const y of [Y + 7, Y + H - 7]) { x.fillRect(X + i, y, 2, 2); h.fillRect(X + i, y, 2.6, 2.6); }
    if (R() < 0.18) { x.fillStyle = 'rgba(30,33,38,.75)'; for (let i = 0; i < 5; i++) { x.fillRect(X + W * 0.2, Y + H * (0.25 + i * 0.1), W * 0.55, 3); h.fillStyle = '#222'; h.fillRect(X + W * 0.2, Y + H * (0.25 + i * 0.1), W * 0.55, 3); } } else if (R() < 0.12) { x.fillStyle = 'rgba(190,60,30,.8)'; x.font = '700 15px Bahnschrift, sans-serif'; x.fillText(['NO STEP', 'VH-07', 'RETURN BY', 'FUEL', 'MIND HEAD'][R() * 5 | 0], X + 9, Y + H / 2); } };
  cut(0, 0, N, N, 7); for (let i = 0; i < 260; i++) { const X = R() * N, Y = R() * N, l = 10 + R() * 70, g = x.createLinearGradient(X, Y, X, Y + l); g.addColorStop(0, `rgba(50,42,34,${0.1 + R() * 0.22})`); g.addColorStop(1, 'rgba(50,42,34,0)'); x.fillStyle = g; x.fillRect(X, Y, 2 + R() * 7, l); }
  const t = (c, srgb) => { const k = new THREE.CanvasTexture(c); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.anisotropy = 8; if (srgb) k.colorSpace = THREE.SRGBColorSpace; return k; }; return skins = { map: t(a, true), bumpMap: t(b), roughnessMap: t(m), metalnessMap: null };
}
const metal = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.35, bumpScale: 1.6, ...panels(), ...o });
const lit = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

// The fire behind an engine: a soft cone that flickers and stretches with thrust.
const flameGeo = new THREE.CylinderGeometry(0.12, 1, 1, 20, 8, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
export function flame(color) {
  const m = new THREE.Mesh(flameGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec3 n,e;varying float l;varying vec3 o;void main(){l=position.z;o=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e;varying float l;varying vec3 o;uniform vec3 c;uniform float t,k;void main(){float f=abs(dot(n,normalize(e)))/(length(n)+1e-4),l1=max(0.,1.-l);float w=.75+.25*sin(l*22.-t*60.)*sin(o.x*9.+t*31.);float a=pow(f+1e-5,1.6)*pow(l1+1e-5,1.7)*w*k;gl_FragColor=vec4((c+vec3(1.)*pow(l1+1e-5,6.)*f)*a*2.6,1.);}' })); return m;
}

const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
function heroParts() { // the Kestrel: a long nose, forward-swept wings, two big engines
  const body = join([hull([[-5.6, 0.06, 0.05, -0.12], [-5.2, 0.2, 0.13, -0.1], [-4.2, 0.4, 0.27, -0.05], [-2.8, 0.62, 0.46, 0.02], [-1.2, 0.86, 0.62, 0.05], [0.6, 1.02, 0.66, 0.04, 2.8], [2.2, 0.98, 0.58, 0.02, 3], [3.4, 0.7, 0.42, 0.02, 3]]), ...both(at(hull([[-1.9, 0.18, 0.26, 0, 4], [-1.7, 0.42, 0.5, 0, 4], [0.2, 0.56, 0.6, 0, 3.4], [2.4, 0.58, 0.58, 0, 2.6], [3.7, 0.5, 0.5, 0, 2.2]], 24), 1.28, 0.02, 0.2))]);
  const wings = join([...both(wing([[1.3, -0.6], [3.4, -1.5], [6.4, -2.9], [6.9, -2.8], [6.7, -1.7], [4.4, 1.2], [1.5, 2.9]], 0.2, -0.35)), ...both(at(wing([[0, -0.2], [1.75, 1.1], [1.95, 2.1], [0, 1.9]], 0.12), 1.15, 0.5, 1.6, 0, 0, 1.05))]);
  const dark = join([...both(at(tube(0.44, 0.9, 0.5), 1.28, 0.02, 4.1)), ...both(at(tube(0.12, 2.8, 0.09, 14), 5.0, -0.33, -2.9)), ...both(at(tube(0.2, 1.4, 0.2, 16), 5.0, -0.31, -1.2)), at(box(0.5, 0.16, 2.6), 0, 0.68, 1.6), ...both(at(box(0.1, 0.34, 1), 0.62, 0.52, 2.2, 0, 0, -0.5)), ...both(at(box(0.36, 0.7, 0.1), 1.28, 0.02, -1.68)), ...both(at(tube(0.1, 1.2, 0.1, 10), 0.5, -0.5, -2.2))]);
  const stripe = join([...both(at(wing([[1.9, -0.82], [2.5, -1.08], [2.5, 2.2], [1.9, 2.58]], 0.215, -0.13), 0, 0.012, 0)), at(hull([[-4.22, 0.41, 0.28, -0.05], [-3.7, 0.49, 0.35, -0.02]], 28, false), 0, 0, 0, 0, 0, 0, [1.03, 1.03, 1]), ...both(at(tube(0.6, 0.35, 0.6), 1.28, 0.02, 2.6))]);
  const glass = hull([[-2.75, 0.05, 0.03, 0.5], [-2.2, 0.27, 0.24, 0.52], [-1.3, 0.4, 0.4, 0.56], [-0.3, 0.38, 0.38, 0.6], [0.7, 0.2, 0.18, 0.62], [1, 0.04, 0.03, 0.62]], 24), ring = join(both(at(new THREE.TorusGeometry(0.45, 0.05, 10, 28), 1.28, 0.02, 4.5)));
  return { body, wings, dark, stripe, glass, ring };
}
const shared = {};
function mats() {
  if (shared.dark) return shared;
  return Object.assign(shared, { white: metal('#c9ced2'), dark: metal('#3a3f45', { metalness: 0.75, roughness: 0.5 }), black: metal('#1a1820', { metalness: 0.85, roughness: 0.42, bumpScale: 3 }), plate: metal('#35323d', { metalness: 0.7, roughness: 0.55, bumpScale: 3 }), glass: new THREE.MeshPhysicalMaterial({ color: '#0b141b', roughness: 0.04, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.8 }), ember: lit('#ff5a24', 4), eye: lit('#fff2cf', 1.5), pupil: lit('#120a10', 1), window: lit('#ffc27a', 1.7), hit: lit('#ffffff', 1.6) });
}
// Your ship and your friends'. color is the hero's.
export class HeroShip {
  constructor(color) {
    const G = once('hero', heroParts), M = mats(); this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.paint = metal(new THREE.Color(color).lerp(new THREE.Color('#888'), 0.12), { metalness: 0.3, roughness: 0.5 }); this.own = [this.paint];
    for (const [g, m] of [[G.body, M.white], [G.wings, M.white], [G.dark, M.dark], [G.stripe, this.paint], [G.glass, M.glass]]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; this.tilt.add(o); }
    const glow = lit(color, 3); this.own.push(glow); this.tilt.add(new THREE.Mesh(G.ring, glow)); this.flames = [1.28, -1.28].map(x => { const f = flame(color); f.position.set(x, 0.02, 4.35); f.scale.set(0.42, 0.42, 3); this.tilt.add(f); this.own.push(f.material); return f; });
    this.shield = new THREE.Mesh(once('bubble', () => new THREE.SphereGeometry(1, 40, 24)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 } }, vertexShader: 'varying vec3 n,e,o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=p.xyz;o=position;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e,o;uniform vec3 c;uniform float t;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));vec2 h=vec2(atan(o.x,o.z)*7.,o.y*9.);h.x+=mod(floor(h.y),2.)*.5;vec2 g=abs(fract(h)-.5);float hx=smoothstep(.4,.5,max(g.x,g.y));gl_FragColor=vec4(c*(pow(f,3.)*1.8+hx*.22*(.6+.4*sin(o.y*6.-t*5.)))*1.3,1.);}' })); this.shield.scale.set(7.6, 3.4, 7); this.shield.visible = false; this.root.add(this.shield); this.own.push(this.shield.material);
    this.guns = [V(5, -0.33, -4.4), V(-5, -0.33, -4.4)]; this.side = 0;
  }
  muzzle(out) { this.side ^= 1; return this.tilt.localToWorld(out.copy(this.guns[this.side])); }
  thrust(k, t) { for (const f of this.flames) { f.scale.z = 1.2 + k * 5.4 + Math.random() * 0.4; f.scale.x = f.scale.y = 0.4 + k * 0.08; f.material.uniforms.t.value = t; f.material.uniforms.k.value = 0.55 + k * 0.6; } this.shield.material.uniforms.t.value = t; }
  dispose() { this.root.removeFromParent(); for (const m of this.own) m.dispose(); }
}

// ---------- The Returns Department fleet ----------
function dartParts() { // a hook-nosed splinter with ember seams and tired eyes
  const blade = [[0.4, -2.2], [1.2, -3.6], [2.6, -5.6], [3.0, -5.7], [2.9, -2.4], [2.3, 0.6], [0.6, 2.1]];
  const shell = join([hull([[-3.4, 0.1, 0.08, -0.25, 1.5], [-2.4, 0.5, 0.34, -0.12, 1.5], [-0.8, 0.95, 0.72, 0.05, 1.5], [1, 0.9, 0.7, 0.05, 1.5], [2.6, 0.45, 0.4, 0, 1.5], [3.2, 0.1, 0.1, 0, 1.5]], 8), ...both(at(wing(blade, 0.22), 0.15, 0.12, 0, 0, 0, 0.42)), ...both(at(wing(blade, 0.2), 0.15, -0.14, 0, 0, 0, -0.5, 0.82))]), dark = join([at(tube(0.6, 0.8, 0.45, 8), 0, 0, 3), ...both(at(box(0.16, 0.16, 2.4), 0.55, -0.42, -2.4)), at(box(0.18, 0.5, 2.2), 0, 0.78, 0.4)]);
  const seams = join([...both(at(box(0.07, 0.07, 4.4), 2.35, 1.12, -2.4, 0, 0.42)), ...both(at(box(0.07, 0.07, 3.6), 1.85, -1.02, -2, 0, 0.42)), at(new THREE.SphereGeometry(0.42, 16, 12), 0, 0, 3.05), ...both(at(box(0.05, 0.3, 1.5), 0.86, 0.2, 0.3))]);
  const eyes = join(both(at(new THREE.SphereGeometry(0.24, 16, 12), 0.36, 0.34, -1.9, 0, 0, 0, [1, 0.85, 0.8]))), pupils = join(both(at(new THREE.SphereGeometry(0.1, 12, 10), 0.33, 0.32, -2.09))), lids = join(both(at(box(0.52, 0.12, 0.42), 0.37, 0.5, -1.95, 0.2, 0, -0.32)));
  return [[shell, 'black'], [join([dark, lids]), 'plate'], [seams, 'ember'], [eyes, 'eye'], [pupils, 'pupil']];
}
function gunshipParts() {
  const pod = hull([[-7, 0.6, 0.7, 0, 5], [-6, 1.6, 1.5, 0, 5], [0, 2, 1.8, 0, 5], [6, 1.8, 1.6, 0, 4], [8, 1, 1, 0, 3]], 20), shell = join([...both(at(pod, 5.2, 0, 0)), hull([[-9, 0.5, 0.4, 0.4, 4], [-6, 1.9, 1.2, 0.3, 4], [0, 2.4, 2, 0.4, 4], [6, 2, 1.7, 0.4, 4], [8.5, 0.8, 0.8, 0.3, 4]], 20), at(box(11, 0.8, 5), 0, 0, 1)]);
  const plate = join([at(box(1.6, 2.6, 3), 0, 2.9, 2), at(box(3.4, 0.5, 4), 0, 4.2, 2), ...[-4, 0, 4].flatMap(z => both(at(box(0.5, 4.2, 1.2), 7.1, 0, z))), ...both(at(tube(0.3, 7, 0.24, 14), 5.2, -1.4, -8.6)), ...both(at(tube(0.55, 2, 0.55, 14), 5.2, -1.4, -6)), ...both(at(tube(1.25, 1.6, 1.4), 5.2, 0, 8.4))]);
  const glow = join([...both(at(new THREE.CircleGeometry(1.15, 24), 5.2, 0, 8.9)), ...[-3, -1, 1, 3].flatMap(z => both(at(box(0.08, 0.22, 1.3), 7.28, 0.6, z))), at(box(2.6, 0.16, 0.1), 0, 4.2, 0)]), windows = join([...Array(10)].map((_, i) => at(box(0.24, 0.3, 0.06), -1.3 + i * 0.29, 3.7, 0.46)));
  return [[shell, 'black'], [plate, 'plate'], [glow, 'ember'], [windows, 'window']];
}
function motherParts() { // the Head Office: a filing cabinet the size of a city block, with a crown of rings
  const R = rng(12), shell = [], plate = [], glow = [], win = [];
  shell.push(hull([[-46, 1, 3, 0, 5], [-42, 8, 6, 0, 5], [-20, 17, 9, 0, 6], [10, 21, 11, 0, 7], [34, 19, 10, 0, 6], [44, 12, 7, 0, 5]], 32)); for (let i = 0; i < 5; i++) shell.push(at(box(26 - i * 4, 6, 26 - i * 3), 0, 12 + i * 5.6, 12 + i * 1.6));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { plate.push(at(box(3, 7, 15), s * (16.6 + i * 0.6), 1, -13 + i * 15.5)); plate.push(at(box(0.7, 1, 6), s * (18.8 + i * 0.7), 1, -13 + i * 15.5)); glow.push(at(box(0.2, 0.5, 13), s * (18.3 + i * 0.6), 5, -13 + i * 15.5)); }
  for (let i = 0; i < 260; i++) { const z = -34 + R() * 74, x = (R() * 2 - 1) * 13; plate.push(at(box(0.6 + R() * 3, 0.5 + R() * 2, 0.6 + R() * 4), x, (R() < 0.5 ? 1 : -1) * (8.6 + R() * 1.4), z)); } for (let i = 0; i < 420; i++) { const f = R() * 5 | 0, w = 26 - f * 4, d = 26 - f * 3, s = R() < 0.5 ? -1 : 1, y = 12 + f * 5.6 + (R() * 4 | 0) * 1.2 - 1.8; if (R() < 0.5) win.push(at(box(0.7, 0.5, 0.1), (R() - 0.5) * (w - 2), y, 12 + f * 1.6 + s * (d / 2 + 0.03))); else win.push(at(box(0.1, 0.5, 0.7), s * (w / 2 + 0.03), y, 12 + f * 1.6 + (R() - 0.5) * (d - 2))); }
  for (const x of [-9, 0, 9]) { plate.push(at(tube(4.2, 7, 4.8, 28), x, 0, 46)); glow.push(at(new THREE.CircleGeometry(3.7, 32), x, 0, 48.6)); } plate.push(at(tube(1.8, 34, 1.4, 20), 0, -11, -34)); glow.push(at(new THREE.SphereGeometry(1.5, 20, 14), 0, -11, -51));
  return [[join(shell), 'black'], [join(plate), 'plate'], [join(glow), 'ember'], [join(win), 'window']];
}
const SHAPES = { dart: dartParts, gunship: gunshipParts, mother: motherParts }, SIZE = { dart: 3.6, gunship: 9, mother: 30 };
export class FoeShip { // same face to the rest of the game as a creature on the street
  constructor(kind) {
    const M = mats(); this.kind = kind; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.body = new THREE.Group(); this.root.add(this.body); this.parts = once(kind, SHAPES[kind]).map(([g, m]) => { const o = new THREE.Mesh(g, M[m]); o.userData.m = M[m]; this.body.add(o); return o; });
    this.flame = flame('#ff6a2a'); this.flame.position.z = { dart: 3.1, gunship: 8.8, mother: 48 }[kind]; const s = { dart: 0.45, gunship: 5.6, mother: 11 }[kind]; this.flame.scale.set(s, s * (kind === 'dart' ? 1 : 0.24), { dart: 4, gunship: 9, mother: 34 }[kind]); this.body.add(this.flame);
    if (kind === 'mother') this.rings = [34, 41].map((q, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(q, 0.5, 8, 96), M.ember); m.position.set(0, 22, 14); m.rotation.x = 1.35 + i * 0.25; this.body.add(m); return m; });
    this.pos = V(); this.tgt = V(); this.yaw = 0; this.pitch = 0; this.hp = this.max = 1; this.flash = 0; this.act = 9; this.rad = SIZE[kind]; this.h = SIZE[kind] * 1.2; this.ph = Math.random() * 6;
  }
  update(dt, t) {
    this.flash -= dt; this.act += dt; const hot = this.flash > 0, w = this.kind === 'dart'; if (hot !== this.hot) { this.hot = hot; this.parts[0].material = hot ? mats().hit : this.parts[0].userData.m; }
    const d = Math.atan2(Math.sin(this.tyaw - this.yaw), Math.cos(this.tyaw - this.yaw)); this.bank = (this.bank || 0) + ((w ? THREE.MathUtils.clamp(d * 5, -1.2, 1.2) : 0) - (this.bank || 0)) * Math.min(1, dt * 3); this.body.rotation.z = this.bank + (w ? Math.sin(t * 2 + this.ph) * 0.08 : 0); this.flame.material.uniforms.t.value = t + this.ph; this.rings?.forEach((r, i) => { r.rotation.z += dt * (i ? -0.3 : 0.45); });
  }
  dispose() { this.root.removeFromParent(); this.flame.material.dispose(); this.rings?.forEach(r => r.geometry.dispose()); }
}
export { panels, hull, metal };
