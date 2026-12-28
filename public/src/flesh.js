// The people: loads bodies and hands (tools/sculpt.mjs), heads (tools/heads.mjs) and scanned skins (tools/skins.ps1),
// and dresses them in skin, hair and cloth.
import * as THREE from 'three';
import { TOON, RELIEF, GLSL, RIM, FINISH, LAYER, loadScans } from './surface.js';
import { simplify } from './rig.js';

const TILT = 0.95, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const EYE = { x: 0.0308, y: 0.01, z: -0.0765, r: 0.0128 };
const EYES = { lumoth: 1.06, manyfold: 1.03, mika: 1.06, pip: 1.14, registrar: 1.05 }, SPAN = 0.25; // both as in tools/heads.mjs
export const eyeSize = id => EYES[id] || 1;
const WHO = { tidewire: 'f', lumoth: 'f', galewright: 'f', cinderjack: 'm', basalt: 'm', vex: 'm', manyfold: 'm', wren: 'fc', mika: 'fc', nan: 'fc', idris: 'mc', pip: 'mc', registrar: 'mc' };

// ---------- Files ----------
const files = new Map();
async function fetchModel(name) {
  const r = await fetch(new URL('../models/' + name + '.bin', import.meta.url)); if (!r.ok) throw new Error('Missing model ' + name);
  const b = await r.arrayBuffer(), [n, t] = new Uint32Array(b, 0, 2); let o = 8; const take = (T, k) => { const a = new T(b, o, k); o += a.byteLength; return a; };
  files.set(name, { n, P: take(Float32Array, n * 3), N: take(Int8Array, n * 4), J: take(Uint8Array, n * 4), W: take(Uint8Array, n * 4), I: take(Uint16Array, t) });
}
// All heads share one set of points: where each point lies at rest, in the scan, and on the neck or inside the mouth.
const MADE = (b, o) => (T, k) => { const a = new T(b, o.at, k); o.at += a.byteLength; return a; };
async function fetchHead(id) {
  const r = await fetch(new URL('../models/head' + (id ? '-' + id : '') + '.bin', import.meta.url)); if (!r.ok) throw new Error('Missing head ' + id);
  const b = await r.arrayBuffer(); if (id) return b; const [n, t] = new Uint32Array(b, 0, 2), take = MADE(b, { at: 8 }); return { n, J: take(Uint8Array, n * 4), W: take(Uint8Array, n * 4), zone: take(Uint8Array, n * 4), ref: take(Int16Array, n * 4), spot: take(Uint16Array, n * 2), I: take(Uint16Array, t) };
}
async function fetchHeads() {
  const ids = Object.keys(WHO), [all, ...each] = await Promise.all([fetchHead(), ...ids.map(fetchHead)]);
  ids.forEach((id, i) => { const take = MADE(each[i], { at: 0 }), q = take(Int16Array, all.n * 4), P = new Float32Array(all.n * 3); for (let k = 0; k < P.length; k++) P[k] = q[(k / 3 | 0) * 4 + k % 3] / 32767 * SPAN; files.set('head-' + id, { ...all, P, N: take(Int8Array, all.n * 4) }); });
}
// Scanned skins, with the average colour of each face (linear), so that it can be brought to a person's own tone.
const SCAN = { tidewire: 'midtone', cinderjack: 'dark', lumoth: 'brown', vex: 'stubble', galewright: 'mature', manyfold: 'fair', wren: 'freckled', idris: 'dark', mika: 'young', nan: 'elder', pip: 'boy', registrar: 'lined' };
const MEAN = { midtone: [0.363, 0.166, 0.104], dark: [0.154, 0.05, 0.024], brown: [0.545, 0.266, 0.165], stubble: [0.541, 0.334, 0.237], mature: [0.696, 0.4, 0.266], fair: [0.724, 0.363, 0.245], freckled: [0.726, 0.36, 0.23], young: [0.725, 0.427, 0.293], elder: [0.656, 0.338, 0.211], boy: [0.722, 0.351, 0.228], lined: [0.627, 0.268, 0.136] };
const skins = new Map(), bare = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); bare.needsUpdate = true;
async function fetchSkin(name) {
  try { const r = await fetch(new URL('../skins/' + name + '.jpg', import.meta.url)); if (!r.ok) throw new Error('Missing skin ' + name); const t = new THREE.Texture(await createImageBitmap(await r.blob())); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; skins.set(name, t); } catch (e) { console.warn(e.message); } // without it a face is one plain tone
}
// A mother for a hero: heads share their points, so hers is a mix of an older face and the hero's own.
export function family(hero) {
  const id = 'mom-' + hero; if (WHO[id]) return id; const mix = [['nan', 0.42], ['galewright', 0.28], [hero, 0.3]].map(([k, w]) => [files.get('head-' + k), w]), a = mix[0][0], P = new Float32Array(a.P.length), N = new Int8Array(a.N.length);
  for (const [h, w] of mix) for (let i = 0; i < P.length; i++) P[i] += h.P[i] * w; for (let i = 0; i < N.length; i++) { let v = 0; for (const [h, w] of mix) v += h.N[i] * w; N[i] = Math.round(v); }
  files.set('head-' + id, { ...a, P, N }); WHO[id] = 'fc'; SCAN[id] = 'mature'; SKIN[id] = hero === 'basalt' ? '#8f6248' : SKIN[hero]; HAIR[id] = { ...HAIR.nan, c: '#3a2a26' }; SUIT[id] = { a: '#a8324a', b: '#3a3550', c: '#d98aa6', line: '#f1dfc0', la: W.wool, lb: W.wool, ra: 0.95, rb: 0.9 }; return id;
}
export const loadPeople = () => Promise.all([loadScans(), fetchHeads(), ...Object.keys(MEAN).map(fetchSkin), ...['body-m', 'body-f', 'body-mc', 'body-fc', 'hand'].map(fetchModel)]);

// ---------- Joints as they were while sculpting ----------
const at = (x, y, z, r = 0) => new THREE.Matrix4().makeRotationZ(r).setPosition(x, y, z), under = (m, y) => m.clone().multiply(at(0, y, 0));
const RU = at(0.262, 1.46, 0, TILT), LU = at(-0.262, 1.46, 0, -TILT), RT = at(0.098, 0.95, 0), LT = at(-0.098, 0.95, 0);
const BIND = [at(0, 0.98, 0), at(0, 1.04, 0), at(0, 1.56, 0), at(0, 0, 0), RU, under(RU, -0.29), under(RU, -0.58), LU, under(LU, -0.29), under(LU, -0.58), RT, under(RT, -0.43), LT, under(LT, -0.43)];
const HEAD_NECK = at(0, -0.17, 0);
const NONE = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), I = new THREE.Matrix4();
class Frame extends THREE.Skeleton {
  constructor(bones, inv, top, wide) { super(bones, inv); this.top = top; this.wide = wide; }
  update() {
    const m = this.boneMatrices, on = this.top.visible, w = this.wide?.scale.x ?? 1;
    for (let i = 0; i < this.bones.length; i++) { if (!on) { NONE.toArray(m, i * 16); continue; } M.copy(this.bones[i].matrixWorld); if (i === 1 && w !== 1) M.multiply(NONE_S.makeScale(w, 1, 1)); M.multiply(this.boneInverses[i]).toArray(m, i * 16); }
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
const NONE_S = new THREE.Matrix4();

// ---------- Geometry ----------
const geos = new Map();
function geometry(P, Nn, J, W, A, I_) { const g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); set('position', P, 3); set('normal', Nn, 3, true); set('skinIndex', J, 4); set('skinWeight', W, 4, true); set('ao', A, 1, true); g.setIndex(new THREE.BufferAttribute(I_, 1)); return g; }
const three = N => { const o = new Int8Array(N.length / 4 * 3); for (let i = 0, k = 0; i < N.length; i += 4) { o[k++] = N[i]; o[k++] = N[i + 1]; o[k++] = N[i + 2]; } return o; };
const shade = N => { const o = new Uint8Array(N.length / 4); for (let i = 0; i < o.length; i++) o[i] = Math.max(0, N[i * 4 + 3]) * 2; return o; };
function bodyGeometry(kind) { // body plus two hands
  const b = files.get('body-' + kind), h = files.get('hand'), n = b.n + h.n * 2, P = new Float32Array(n * 3), N = new Int8Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), X = new Uint32Array(b.I.length + h.I.length * 2);
  P.set(b.P); N.set(b.N); if (kind.endsWith('c')) for (let i = 0; i < b.n; i++) { const y = P[i * 3 + 1], arm = b.J[i * 4] >= 4 && b.J[i * 4] <= 9; if (!arm && y > 0.95 && y < 1.4) { const e = Math.exp(-(((y - 1.13) / 0.105) ** 2)); P[i * 3] *= 1 + 0.24 * e; P[i * 3 + 2] *= 1 + 0.14 * e; } } J.set(b.J); W.set(b.W); X.set(b.I); const p = V(), q = new THREE.Matrix3();
  for (const s of [1, -1]) { const m = BIND[s > 0 ? 6 : 9], o = b.n + (s > 0 ? 0 : h.n), io = b.I.length + (s > 0 ? 0 : h.I.length); q.setFromMatrix4(m);
    for (let i = 0; i < h.n; i++) { p.set(h.P[i * 3] * s, h.P[i * 3 + 1], h.P[i * 3 + 2]).applyMatrix4(m).toArray(P, (o + i) * 3); p.set(h.N[i * 4] * s, h.N[i * 4 + 1], h.N[i * 4 + 2]).applyMatrix3(q); N[(o + i) * 4] = p.x; N[(o + i) * 4 + 1] = p.y; N[(o + i) * 4 + 2] = p.z; N[(o + i) * 4 + 3] = h.N[i * 4 + 3]; J[(o + i) * 4] = s > 0 ? 6 : 9; W[(o + i) * 4] = 255; }
    for (let i = 0; i < h.I.length; i += 3) { X[io + i] = o + h.I[i]; X[io + i + 1] = o + h.I[i + (s > 0 ? 1 : 2)]; X[io + i + 2] = o + h.I[i + (s > 0 ? 2 : 1)]; } }
  return geometry(P, three(N), J, W, shade(N), X);
}
function headGeometry(id) { const h = files.get('head-' + id), g = geometry(h.P, three(h.N), h.J, h.W, shade(h.N), h.I); g.setAttribute('ref', new THREE.BufferAttribute(h.ref, 4, true)); g.setAttribute('spot', new THREE.BufferAttribute(h.spot, 2, true)); g.setAttribute('zone', new THREE.BufferAttribute(h.zone, 4, true)); return g; }
// The same head with a quarter of the triangles: heads.mjs split every four-sided face in four, and wrote each part starting at its old corner.
function lightHead(g, mouth) {
  const ix = g.index.array, zone = g.attributes.zone.array, to = new Map(), I2 = [], at = i => { if (!to.has(i)) to.set(i, to.size); return to.get(i); };
  for (let f = 0; f < ix.length; f += 24) { const q = [ix[f], ix[f + 6], ix[f + 12], ix[f + 18]]; if (!mouth && q.some(i => zone[i * 4 + 1] > 127)) continue; const [a, b, c, d] = q.map(at); I2.push(a, b, c, a, c, d); }
  const out = new THREE.BufferGeometry(); for (const k in g.attributes) { const o = g.attributes[k], z = o.itemSize, a = new o.array.constructor(to.size * z); for (const [i, n] of to) for (let e = 0; e < z; e++) a[n * z + e] = o.array[i * z + e]; out.setAttribute(k, new THREE.BufferAttribute(a, z, o.normalized)); } out.setIndex(I2); return out;
}
const once = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };

// ---------- Hair: thousands of tapered locks, each grown from the scalp ----------
export const HAIR = {
  manyfold: { c: '#4a1420', n: 1500, w: 0.0062, len: p => (p.y > 0.085 ? 0.085 : 0.022), comb: p => V(-0.55 + p.x * 3, 0.25, 0.75), grav: 0.32, lift: 0.011, loose: 0.5 },
  galewright: { c: '#b9bcc4', n: 1000, w: 0.0055, len: () => 0.1, comb: p => V(p.x * 3, -0.5, 1), grav: 0.5, lift: 0.006 }, lumoth: { c: '#17110e', n: 1300, w: 0.0056, len: p => 0.075 + Math.max(0, p.y) * 0.2, comb: p => V(-p.x * 6, 0.6 - p.y * 4, 1), grav: 0.05, lift: 0.007 },
  cinderjack: { c: '#120d0b', n: 1500, w: 0.0045, len: () => 0.011, comb: p => p.clone(), grav: 0, lift: 0.004, curl: 1 }, vex: { c: '#241a14', n: 700, w: 0.0055, len: () => 0.05, comb: p => V(p.x * 2, 0.1, 1), grav: 0.3, lift: 0.004 },
  wren: { c: '#6b2c14', n: 1700, w: 0.0066, len: p => 0.2 + Math.max(0, p.y) * 1.5, comb: p => V((p.x + 0.02 > 0 ? 1 : -1) * 0.8, 0.1, 0.55), grav: 0.5, lift: 0.01, mess: 0.12 }, idris: { c: '#0f0b0a', n: 1700, w: 0.0046, len: () => 0.013, comb: p => p.clone(), grav: 0, lift: 0.004, curl: 1 },
  mika: { c: '#1b1310', n: 1300, w: 0.0056, len: p => 0.13 - p.y * 0.4, comb: p => V(-p.x * 9, 1.1 - p.y * 5, 0.5), grav: -0.04, lift: 0.006 }, nan: { c: '#a9a7ad', n: 1300, w: 0.0056, len: p => 0.12 - p.y * 0.3, comb: p => V(-p.x * 8, 0.9 - p.y * 4, 0.9), grav: 0, lift: 0.007 },
  pip: { c: '#2c1810', n: 1300, w: 0.0072, len: p => (p.y > 0.05 ? 0.062 : 0.034), comb: p => V(p.x * 6 + 0.5, 0.75, 0.3 + p.z * 5), grav: 0.42, lift: 0.012, mess: 0.7, loose: 0.4 }, registrar: { c: '#2a2438', n: 1200, w: 0.0055, len: () => 0.06, comb: p => V(p.x * 2 + 0.3, 0.15, 1), grav: 0.18, lift: 0.005 },
};
const hairline = (x, y, z) => { const a = Math.abs(x), line = z < -0.056 ? 0.0735 - a * a * 5.5 : z < 0.008 ? 0.0735 - a * a * 5.5 - (z + 0.056) / 0.064 * 0.046 : z < 0.03 ? 0.023 - a * 0.12 - (z - 0.008) / 0.022 * 0.05 : -0.035; return y - Math.max(line, z < 0.036 && a > 0.07 && z > -0.012 ? 0.03 : -9); };
export function hair(id) {
  const H = HAIR[id]; if (!H) return null;
  return once('hair ' + id, () => {
    const h = files.get('head-' + id), roots = []; for (let i = 0; i < h.n; i++) if (hairline(h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]) > 0) roots.push(i); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], Q = [], X = [], C = [];
    const K = id === 'wren' ? 11 : 6, p = V(), d = V(), o = V(), side = V(), nrm = V(), q = V(), centre = V(0, 0.03, 0.012), base = new THREE.Color(H.c);
    for (let k = 0; k < H.n; k++) {
      const i = roots[Math.floor(R() * roots.length)]; p.set(h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]); nrm.set(h.N[i * 4], h.N[i * 4 + 1], h.N[i * 4 + 2]).normalize(); const L = H.len(p) * (0.75 + R() * 0.45), mess = H.mess || 0.22, shade_ = 0.62 + R() * 0.65, wd = H.w * (0.7 + R() * 0.7), t0 = P.length / 3, lift = H.lift * (0.35 + R() * 0.9);
      d.copy(H.comb(p)).normalize().addScaledVector(q.set(R() - 0.5, R() - 0.5, R() - 0.5), mess).addScaledVector(nrm, 0.45).normalize(); if (H.curl) d.copy(nrm).add(q.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.9)).normalize();
      for (let j = 0; j <= K; j++) {
        const u = j / K; o.copy(p).sub(centre); const far = Math.hypot(o.x / 0.0785, (o.y - 0.018) / 0.086, o.z / 0.097), want = 1 + lift * 11 * Math.min(1, u * 3); const most = want + (H.loose ?? 0.05); if (!H.curl && o.y > -0.045 && (far < want || far > most)) p.addScaledVector(o, (far < want ? want : most) / far - 1); nrm.copy(o).normalize(); if (o.y > -0.045 && !H.loose && j) d.addScaledVector(nrm, -d.dot(nrm)).normalize();
        side.crossVectors(d, nrm).normalize(); const w = wd * (j === K ? 0.12 : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)));
        for (const e of [-1, 0, 1]) { P.push(p.x + side.x * w * e / 2 + nrm.x * (e ? 0 : w * 0.28), p.y + side.y * w * e / 2 + nrm.y * (e ? 0 : w * 0.28), p.z + side.z * w * e / 2 + nrm.z * (e ? 0 : w * 0.28)); q.copy(nrm).addScaledVector(side, e * 0.75).normalize(); Q.push(q.x, q.y, q.z); const g = shade_ * (0.32 + 0.6 * u) * (e ? 0.8 : 1.15); C.push(base.r * g, base.g * g, base.b * g); }
        if (j) for (const e of [0, 1]) { const a = t0 + (j - 1) * 3 + e, b = a + 3; X.push(a, b, a + 1, a + 1, b, b + 1); }
        p.addScaledVector(d, L / K); d.y -= H.grav * (0.35 + u); d.normalize(); if (H.curl) d.applyAxisAngle(nrm, 1.1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(X); return g;
  });
}

// ---------- Skin ----------
const SKIN = { registrar: '#a99ac4', wren: '#d6a283', idris: '#5a3725', mika: '#a86d49', nan: '#a97757', pip: '#a97757', galewright: '#c08f72', manyfold: '#d8a88b', tidewire: '#7d4e35', cinderjack: '#452b1e', lumoth: '#965f41', basalt: '#6f675e', vex: '#cfa283' };
const LIPS = { basalt: '#4a4642', registrar: '#6d5a86' }, MEN = { cinderjack: 0.4, idris: 0.8, vex: 0.4, manyfold: 0.12 };
const VERT_HEAD = `
varying vec3 vB,vBn;varying float vAo;varying vec2 vSpot,vZone;attribute float ao;attribute vec4 ref,zone;attribute vec2 spot;uniform vec4 uMood;uniform vec2 uSay;uniform float uBlink,uEye;`;
// Expressions are pushes on the face: smile or frown, brows up or down, brows tilted, mouth open.
// They are aimed with ref, the point's place on the face all heads were shaped from, so they fit every shape.
const MOVE = `vec3 rp=ref.xyz*${SPAN};vB=rp;vBn=normal;vAo=ao;vSpot=spot;vZone=zone.xy;{float ax=abs(rp.x),sg=sign(rp.x),front=smoothstep(-.03,-.07,rp.z);
 float c=exp(-pow((ax-.0245)/.012,2.)-pow((rp.y+.057)/.013,2.))*front;transformed.y+=uMood.x*.0058*c;transformed.x+=sg*uMood.x*.0026*c;transformed.z+=max(0.,uMood.x)*.002*c;
 float ck=exp(-pow((ax-.036)/.016,2.)-pow((rp.y+.026)/.016,2.))*front;transformed.y+=max(0.,uMood.x)*.0032*ck;transformed.z-=max(0.,uMood.x)*.0024*ck;
 float b=exp(-pow((rp.y-.031)/.0115,2.))*smoothstep(.066,.05,ax)*front;transformed.y+=(uMood.y*.0058+uMood.z*.0062*(1.-ax/.034))*b;transformed.z-=max(0.,-uMood.y)*.001*b;
 float bd=mix(.0003,.022,smoothstep(.0205,.036,ax)),jy=-.0576+.0008*smoothstep(.012,.022,ax);float low=smoothstep(jy+bd,jy-bd,rp.y)*smoothstep(.03,-.05,rp.z)*smoothstep(-.17,-.11,rp.y);transformed.y-=uMood.w*.0115*low*mix(.62,1.,smoothstep(.032,.008,ax));transformed.z+=uMood.w*.004*low;
 {float rd=max(0.,-uSay.x),wd=max(0.,uSay.x),lp=exp(-pow(ax/.027,4.)-pow((rp.y+.0572)/.0135,2.))*front;transformed.x+=sg*wd*.0034*c-rp.x*rd*.34*lp;transformed.z-=rd*.0058*lp;transformed.y-=(rp.y+.0572)*uSay.y*.42*lp;transformed.z+=uSay.y*.0016*lp;}
 float ex=(ax-.0319)/.0118,co=clamp(1.-ex*ex,0.,1.),up=.009+.0049*co;float lid=smoothstep(.0215,.0145,rp.y)*step(.0092,rp.y)*step(rp.z,-.076)*smoothstep(0.,.2,co);
 if(lid>0.){transformed.y-=max(uBlink,.1-.1*max(0.,uMood.y))*lid*.0088*co*uEye;vec3 e=vec3(sg*${EYE.x},${EYE.y},${EYE.z}),d=transformed-e;float r=${EYE.r}*uEye+.0007,l=length(d);if(l<r)transformed=e+d*r/l;}}`;
const FACE = `
 float ax=abs(vB.x),fz=smoothstep(-.03,-.06,vB.z);float mott=n3(vB*260.);vec3 sk=mix(texture2D(uFace,vSpot).rgb*uTone,diffuseColor.rgb*(.96+.08*mott),max(vZone.x,.7*uToon));
 float ear=smoothstep(.072,.08,ax);sk=mix(sk,sk*vec3(1.08,.92,.9),ear*.4);
 float my=-.0568,q=clamp(1.-pow(ax/.0245,2.),0.,1.),dy=vB.y-my;float lip=smoothstep(.0,.0022,.0105*pow(q,.7)-dy)*smoothstep(.0,.0025,dy+.0125*pow(q,.6))*step(ax,.0245)*fz*(1.-vZone.y);sk=mix(sk,uLip*(.85+.3*mott),lip*uLipK);
 // brows: short hairs drawn along their growth
 float by=.0288+.0034*smoothstep(.01,.036,ax)-.0075*smoothstep(.037,.058,ax),bw=mix(.0054,.0062,uMan)*smoothstep(.004,.02,ax)*smoothstep(.055,.031,ax)+.0002,bh=n3(vec3((vB.x-vB.y*sign(vB.x)*mix(.35,1.5,smoothstep(.012,.04,ax)))*1300.,vB.y*210.,3.));float brow=smoothstep(bw,0.,abs(vB.y-by)+(bh-.5)*.0016)*smoothstep(.0085,.0145,ax)*smoothstep(.055,.048,ax)*fz;sk=mix(sk,uHair*.5,clamp(brow*(.55+1.1*bh),0.,.86)*uBrow);
 // lashes round the eye opening
 float eu=(ax-.0319)/.0118,ec=1.-eu*eu,lu=vB.y-(.009+.0049*ec),ll=vB.y-(.009-.0025*ec);float rim=step(abs(eu),1.06)*step(vB.z,-.08);float lash=max(smoothstep(.0017,.0004,abs(lu)),.4*smoothstep(.0009,.0002,abs(ll)))*rim;sk=mix(sk,vec3(.03,.018,.015),lash*.88*(1.-uStone));
 float beard=uBeard*smoothstep(-.03,-.052,vB.y+.25*max(0.,.05-ax)*step(-.05,vB.y))*smoothstep(-.135,-.105,vB.y)*smoothstep(.05,.02,vB.z);beard=max(beard,uBeard*fz*smoothstep(.0045,.001,abs(vB.y+.0425-ax*.1))*step(ax,.027));beard*=1.-lip;sk=mix(sk,uHair*.6,beard*(.3+.5*smoothstep(.35,.75,n3(vB*1100.))));
 float hl=vB.y-max(vB.z<-.056?.0735-ax*ax*5.5:(vB.z<.008?.0735-ax*ax*5.5-(vB.z+.056)/.064*.046:(vB.z<.03?.023-ax*.12-(vB.z-.008)/.022*.05:-.035)),(vB.z<.036&&ax>.07&&vB.z>-.012)?.03:-9.);float sc=smoothstep(-.007,.009,hl+(n3(vB*420.)-.5)*.014)*uScalp;sk=mix(sk,uHair*.5,sc*.9);
 sk=mix(sk,vec3(.17,.045,.04),smoothstep(.15,.85,vZone.y));
 diffuseColor.rgb=sk*mix(.42,1.,vAo);float wet=max(lip*.7,vZone.y);`;
function headMaterial(id) {
  const m = new THREE.MeshPhysicalMaterial({ color: SKIN[id], roughness: 0.52, metalness: 0, specularIntensity: 0.55 }), hairC = new THREE.Color(HAIR[id]?.c || '#1a1412'), stone = id === 'basalt', skin = new THREE.Color(SKIN[id]), scan = SCAN[id], mean = MEAN[scan], face = skins.get(scan), own = id === 'registrar' ? 0.8 : 1; // own: how far the scan is brought to this person's tone
  m.userData.u = { uFace: { value: face || bare }, uTone: { value: face ? new THREE.Vector3(...['r', 'g', 'b'].map((k, i) => (skin[k] / mean[i]) ** own)) : new THREE.Vector3(skin.r, skin.g, skin.b) }, uMan: { value: MEN[id] ? 1 : 0 }, uLipK: { value: LIPS[id] || !face ? 0.6 : 0.18 }, uToon: TOON, uRelief: RELIEF, uMood: { value: new THREE.Vector4(0, 0, 0, 0) }, uSay: { value: new THREE.Vector2() }, uBlink: { value: 0 }, uEye: { value: eyeSize(id) }, uLip: { value: LIPS[id] ? new THREE.Color(LIPS[id]) : skin.clone().multiply(new THREE.Color(0.92, 0.5, 0.48)) }, uHair: { value: hairC }, uBeard: { value: MEN[id] || 0 }, uScalp: { value: HAIR[id] ? 1 : 0 }, uBrow: { value: stone ? 0 : 1 }, uStone: { value: stone ? 1 : 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vBn;varying float vAo;varying vec2 vSpot,vZone;uniform sampler2D uFace;uniform float uToon,uEye,uBeard,uScalp,uBrow,uStone,uLipK,uMan;uniform vec4 uMood;uniform vec3 uLip,uHair,uTone;' + GLSL)
      .replace('#include <color_fragment>', FACE + 'float crk=0.;if(uStone>.5){vec4 z=slope(vB,normalize(vBn),6.,.16);diffuseColor.rgb*=.55+.8*z.w;float a=abs(n3(vB*34.)-.5);crk=smoothstep(.03,.0,a);diffuseColor.rgb*=1.-crk*.8;}')
      .replace('#include <normal_fragment_maps>', '{vec3 bn=normalize(vBn);vec4 z=slope(vB,bn,uStone>.5?6.:3.,uStone>.5?.16:.034);float near=smoothstep(3.2,.5,length(vViewPosition));normal=bend(normal,-vViewPosition,vB,z.xyz*(uStone>.5?1.6:.42*near));}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.5+.16*mott,.32,wet),.9,uStone);roughnessFactor-=.1*fz*exp(-pow(ax/.02,2.)-pow((vB.y-.04)/.05,2.))*(1.-uStone);')
      // light that enters the skin and leaves warm along the edge of shadow
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90*=mix(.25,.75,vAo*smoothstep(-.115,-.05,vB.y));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{float w=dot(normal,directionalLights[0].direction);float sss=smoothstep(-.4,.12,w)*(1.-smoothstep(.12,.6,w));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.42,.28)*sss*.045*directionalLights[0].color*(1.-uStone);}\n#endif')
      .replace('#include <emissivemap_fragment>', `${RIM}totalEmissiveRadiance+=(diffuseColor.rgb*.7+.05)*rimK*.45*mix(vAo*smoothstep(-.115,-.03,vB.y)*.6,1.,uToon)+uStone*crk*vec3(2.4,.5,.2);`).replace('#include <opaque_fragment>', FINISH.replaceAll('INKED', '1.') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'head'; return m;
}

// ---------- Suits and clothes ----------
// a: main cloth, b: panels, c: boots and gloves, line: piping; la/lb: what each is made of (see surface.js), ra/rb: roughness, ma/mb: metal.
const W = LAYER, SUIT = {
  tidewire: { a: '#0d2f3b', b: '#1c5f70', c: '#0a1a20', line: '#27c4d9', la: W.scale, lb: W.weave, ra: 0.42, rb: 0.5, ma: 0.25, mb: 0.1, glow: 0.8 }, cinderjack: { a: '#2a211e', b: '#5a2a18', c: '#191315', line: '#d9a040', la: W.wool, lb: W.leather, ra: 0.75, rb: 0.55, ma: 0, mb: 0 },
  lumoth: { a: '#2f3b22', b: '#6d5426', c: '#3d2818', line: '#d9b04a', la: W.wool, lb: W.leather, ra: 0.85, rb: 0.6, ma: 0, mb: 0 }, basalt: { a: '#35373c', b: '#5a544b', c: '#26272c', line: '#ff5a30', la: W.stone, lb: W.stone, ra: 0.88, rb: 0.92, ma: 0, mb: 0, crack: 1 },
  vex: { a: '#141c1a', b: '#1d3a31', c: '#0d1412', line: '#c79d46', la: W.wool, lb: W.leather, ra: 0.8, rb: 0.5, ma: 0, mb: 0, stripe: 1 }, galewright: { a: '#17223f', b: '#4d3021', c: '#33211a', line: '#c89a48', la: W.wool, lb: W.leather, ra: 0.85, rb: 0.58, ma: 0, mb: 0 },
  manyfold: { a: '#b9ab94', b: '#7a1a33', c: '#2a1c2c', line: '#c79a3c', la: W.wool, lb: W.leather, ra: 0.7, rb: 0.5, ma: 0, mb: 0 },
  wren: { a: '#5d2f20', b: '#1f2733', c: '#2b1d15', line: '#c9b48c', la: W.leather, lb: W.wool, ra: 0.6, rb: 0.9 }, idris: { a: '#1f3f42', b: '#22242a', c: '#1c1512', line: '#c9ccc4', la: W.wool, lb: W.wool, ra: 0.9, rb: 0.9 }, mika: { a: '#3d4520', b: '#1c2029', c: '#24201d', line: '#c4a486', la: W.wool, lb: W.wool, ra: 0.75, rb: 0.9 },
  nan: { a: '#5a324b', b: '#332a33', c: '#2a1d1a', line: '#cfc2aa', la: W.wool, lb: W.wool, ra: 0.95, rb: 0.9 }, pip: { a: '#1f5a8a', b: '#27303d', c: '#a03a2a', line: '#d8a93c', la: W.wool, lb: W.wool, ra: 0.7, rb: 0.9 }, registrar: { a: '#3a384c', b: '#2c2b3a', c: '#15131c', line: '#dcdcd6', la: W.wool, lb: W.wool, ra: 0.85, rb: 0.85 },
};
const BODY = `
 vec3 bn=normalize(vBn);float ax=abs(vB.x),ty=vB.y-1.04,arm=vZ.x,leg=vZ.y,hand=step(.5,vZ.z);vec2 rel=vec2(ax-.262,vB.y-1.46);float al=-(rel.x*${Math.sin(TILT).toFixed(5)}-rel.y*${Math.cos(TILT).toFixed(5)}),ac=rel.x*${Math.cos(TILT).toFixed(5)}+rel.y*${Math.sin(TILT).toFixed(5)};
 float isA=step(.5,arm),isL=step(.5,leg)*(1.-isA),isT=(1.-isA)*(1.-isL);float ln=9.,B=0.,boot=0.,bare=0.,shirt=0.;
 float ta=atan(ax/1.14,-vB.z/.7),ang=atan(vB.z,ac),lx=ax-.098,la_=atan(vB.z,lx);
 #ifdef CIVIL
  float open_=uOpen.x+uOpen.y*smoothstep(uOpen.z,.52,ty);float jf=isT*step(-.075,ty);shirt=jf*step(vB.z,0.)*step(ax,open_);B=isT*step(ty,-.075)+isL;B=min(B,1.);
  if(isT>.5){ln=min(ln,vB.z<0.?abs(ax-open_-.004):9.);ln=min(ln,abs(ty+.075));ln=min(ln,vB.z<0.?max(abs(ty-.05-.25*(ax-.09)),abs(ax-.09)-.035):9.);}
  if(isA>.5){ln=min(ln,abs(al+.535));}
  if(isL>.5){ln=min(ln,abs(lx-.0)*step(0.,vB.z)*9.+step(vB.z,0.)*9.);boot=step(vB.y,.105);}
  bare=max(hand,0.);
 #else
  if(isT>.5){float e1=ta-(.82+.34*sin((ty-.06)*7.2)),e2=ty-(.405-.055*cos(ta*2.));B=max(step(0.,e1)*step(e1,1.05),step(0.,e2));ln=min(abs(e1)*.12,min(abs(e1-1.05)*.12,abs(e2)));ln=min(ln,max(ax-.0,0.)+step(0.,e2)*9.+step(0.,vB.z)*.0);}
  if(isA>.5){float e=abs(ang)-.62,k1=al+.115+.02*cos(ang*2.),k2=al+.43;B=max(step(e,0.)*step(al,-.115),step(0.,k1));B=max(B,step(k2,0.));ln=min(step(al,-.115)*abs(e)*.055+step(-.115,al)*9.,min(abs(k1),abs(k2)));}
  if(isL>.5){float e=abs(la_)-.6,k=vB.y-(.56+.03*cos(la_*2.));B=step(e,0.);B=mix(B,1.,step(abs(k+.035),.075)*step(vB.z,0.));ln=min(abs(e)*.075,min(abs(k-.04),abs(k+.11))+step(0.,vB.z)*9.);boot=step(vB.y,.33+.03*cos(la_));ln=min(ln,abs(vB.y-.33-.03*cos(la_)));if(boot>.5)ln=min(ln,min(abs(vB.y-.12-.1*max(0.,vB.z+.05)),abs(vB.y-.045)));}
  boot=max(boot,hand);
 #endif
 float groove=smoothstep(.0042,.0012,ln),stitch=smoothstep(.0011,.0004,abs(ln-.0065))*step(.42,fract((vB.y+vB.x*.7+vB.z*.9)*150.));
 float lay=mix(mix(uL.x,uL.y,B),${W.hide}.,boot);lay=mix(lay,${W.weave}.,shirt);lay=bare>.5?${W.skin}.:lay;float tile=bare>.5?.034:(lay==${W.leather}.||lay==${W.hide}.?.24:(lay==${W.stone}.?.2:(lay==${W.scale}.?.085:(lay==${W.wool}.?.26:.05))));
 vec4 rl=slope(vB,bn,lay,tile);vec3 col=mix(mix(uA,uBc,B),uC,boot);col=mix(col,uLine*.8,shirt);col=mix(col,uSkin,bare);
 if(uStripe>.5&&B<.5&&boot<.5)col=mix(col,uLine,.16*smoothstep(.0016,.0006,abs(fract((isA>.5?ang*.06:(isL>.5?la_*.07:ta*.14))/.016)-.5)*.016));
 float wear=smoothstep(.45,.75,n3(vB*23.)*.6+n3(vB*90.)*.4);bool scan=bare<.5&&(lay==${W.wool}.||lay==${W.leather}.||lay==${W.hide}.);col*=(scan?mix(mix(.42,1.5,rl.w),mix(.92,1.04,rl.w),uToon):mix(.8,1.1,rl.w))*mix(1.,.86,wear*(1.-bare)*(1.-uToon));col=mix(col,col*.32,groove*.85);col=mix(col,mix(uLine,vec3(.6),.3),stitch*.4*(1.-bare));
 float ck=0.;if(uCrack>.5){ck=smoothstep(.026,.004,abs(n3(vB*15.)-.5));col*=.6+.7*rl.w;col*=1.-.85*ck;}
 diffuseColor.rgb*=col*mix(.38,1.,vAo);`;
const bodyMats = new Map();
function bodyMaterial(id) {
  if (bodyMats.has(id)) return bodyMats.get(id);
  const S = SUIT[id], c = k => ({ value: new THREE.Color(k) }), m = new THREE.MeshStandardMaterial({ color: 0xffffff }), civil = WHO[id].endsWith('c');
  const u = { uToon: TOON, uRelief: RELIEF, uA: c(S.a), uBc: c(S.b), uC: c(S.c), uLine: c(S.line), uSkin: c(SKIN[id]), uL: { value: new THREE.Vector2(S.la, S.lb) }, uR: { value: new THREE.Vector4(S.ra, S.rb, S.ma || 0, S.mb || 0) }, uStripe: { value: S.stripe || 0 }, uCrack: { value: S.crack || 0 }, uGlow: { value: S.glow || 0 }, uOpen: { value: new THREE.Vector3(...({ idris: [0.004, 0.075, 0.26], mika: [0.05, 0.05, 0.1], nan: [0.03, 0.05, 0.05], pip: [0.002, 0.03, 0.4], registrar: [0.004, 0.09, 0.2] }[id] || [0.012, 0.1, 0.12])) } };
  if (civil) m.defines = { ...m.defines, CIVIL: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vBn,vZ;varying float vAo;attribute float ao;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vBn=normal;vAo=ao;vZ=vec3(0.);for(int i=0;i<4;i++){float j=skinIndex[i],w=skinWeight[i];if(j>3.5&&j<9.5)vZ.x+=w;if(j>9.5)vZ.y+=w;if(j==6.||j==9.)vZ.z+=w;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vBn,vZ;varying float vAo;uniform float uToon,uStripe,uCrack,uGlow;uniform vec3 uA,uBc,uC,uLine,uSkin;uniform vec2 uL;uniform vec4 uR;uniform vec3 uOpen;' + GLSL)
      .replace('#include <color_fragment>', 'if(vZ.x<.5&&vB.y>' + (civil ? '1.572' : '1.605') + ')discard;' + BODY)
      .replace('#include <normal_fragment_maps>', '{float near=scan?smoothstep(16.,3.5,length(vViewPosition)):smoothstep(9.,1.2,length(vViewPosition));vec3 g=rl.xyz*(bare>.5?.4:(uCrack>.5?1.5:(scan?mix(1.5,.3,uToon):.85)))*near;normal=bend(normal,-vViewPosition,vB,g);float hgt=-.0016*groove-.004*ck;vec2 dh=vec2(dFdx(hgt),dFdy(hgt));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec3 o=abs(d)*normal-sign(d)*(dh.x*r1+dh.y*r2);if(dot(o,o)>1e-20)normal=normalize(o);}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(uR.x,uR.y,B),.48,boot);roughnessFactor=mix(roughnessFactor,.8,shirt);roughnessFactor=bare>.5?.55:roughnessFactor;roughnessFactor=clamp(roughnessFactor+(.5-rl.w)*.22+wear*.1,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(uR.z,uR.w,B)*(1.-boot)*(1.-bare);')
      .replace('#include <emissivemap_fragment>', `${RIM}totalEmissiveRadiance+=(diffuseColor.rgb*.7+.05)*rimK*.42+uLine*ck*1.9+uLine*groove*uGlow*.55*(1.-boot);`).replace('#include <opaque_fragment>', FINISH.replaceAll('INKED', '1.') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => (civil ? 'civil' : 'suit'); m.userData.shared = true; bodyMats.set(id, m); return m;
}

// ---------- Put it on ----------
// Lighter copies of a body (i = 0) or head (1), for middle distance (level 1) and far away (2).
const bodyOf = kind => once('body ' + kind, () => bodyGeometry(kind)), headOf = id => once('head ' + id, () => headGeometry(id));
const farther = (i, id, level) => once(`lod ${i ? id : WHO[id]} ${i} ${level}`, () => !i ? simplify(bodyOf(WHO[id]), level > 1 ? 0.042 : 0.02) : level > 1 ? simplify(lightHead(headOf(id)), 0.014) : lightHead(headOf(id), true));
export function wear(h, id) {
  const b = h.bulk, kind = WHO[id], S = new THREE.Matrix4().makeScale(b, 1, b), bones = [h.hips, h.spine, h.neck, h.head, h.R.upper, h.R.fore, h.R.hand, h.L.upper, h.L.fore, h.L.hand, h.rl.thigh, h.rl.shin, h.ll.thigh, h.ll.shin];
  const inv = BIND.map((m, i) => { const q = m.clone().invert(); return i === 3 ? q : S.clone().multiply(q); }), hinv = inv.map((m, i) => (i === 3 ? I.clone() : i === 2 ? HEAD_NECK.clone().invert() : m));
  const sphere = new THREE.Sphere(V(0, 1.1, 0), 2.4), out = [], body = bodyOf(kind), head = headOf(id), hm = headMaterial(id);
  h.frame = new Frame(bones, inv, h.hips, h.torso); h.frameHead = new Frame(bones, hinv, h.hips);
  for (const [g, m, f] of [[body, bodyMaterial(id), h.frame], [head, hm, h.frameHead]]) { const s = new THREE.SkinnedMesh(g, m); s.bind(f, I); s.boundingSphere = sphere; s.castShadow = s.receiveShadow = true; h.root.add(s); out.push(s); }
  h.face = hm.userData.u; h.faceMat = hm; let level = 0; const full = [body, head], far = once('far ' + kind + id, () => [[], []]);
  h.fleshDetail = d => { const want = d > 24 ? 2 : d > 9 ? 1 : 0; out[1].castShadow = d < 26; if (want === level) return; level = want; out.forEach((s, i) => { s.geometry = want ? (far[i][want] ||= farther(i, id, want)) : full[i]; }); };
  return out;
}
// Prepare the distant versions while nothing else is happening.
export function prepareFar(ids) { const jobs = []; for (const id of ids) for (const i of [0, 1]) for (const w of [1, 2]) jobs.push(() => farther(i, id, w)); const later = globalThis.requestIdleCallback || (f => setTimeout(f, 60)), step = () => { jobs.shift()?.(); if (jobs.length) later(step); }; later(step); }

// A coil of hair, for buns.
export function hairKnot(id, r) {
  const H = HAIR[id]; if (!H) return null; let s = 31; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], Q = [], C = [], X = [], c = new THREE.Color(H.c), p = V(), n = V(), d = V(), e = V();
  for (let k = 0; k < 90; k++) { const a = R() * 6.3, tilt = (R() - 0.5) * 1.5, rr = r * (0.86 + R() * 0.2), sh = 0.6 + R() * 0.7, t0 = P.length / 3, L = 1.6 + R() * 1.6; for (let j = 0; j <= 9; j++) { const u = a + L * j / 9, y = Math.sin(tilt + Math.sin(u * 2 + k) * 0.15); p.set(Math.cos(u) * Math.sqrt(1 - y * y), y * 0.85, Math.sin(u) * Math.sqrt(1 - y * y)); n.copy(p).normalize(); d.set(-Math.sin(u), 0, Math.cos(u)); e.crossVectors(d, n).normalize(); const w = r * 0.17 * Math.sin(Math.PI * (0.08 + 0.84 * j / 9)); for (const q of [-1, 0, 1]) { P.push(p.x * rr + e.x * w * q + (q ? 0 : n.x * w * 0.4), p.y * rr + e.y * w * q + (q ? 0 : n.y * w * 0.4), p.z * rr + e.z * w * q + (q ? 0 : n.z * w * 0.4)); Q.push(n.x + e.x * q * 0.7, n.y + e.y * q * 0.7, n.z + e.z * q * 0.7); const g = sh * (q ? 0.8 : 1.1); C.push(c.r * g, c.g * g, c.b * g); } if (j) for (const q of [0, 1]) { const A = t0 + (j - 1) * 3 + q, B = A + 3; X.push(A, B, A + 1, A + 1, B, B + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(X); return g;
}
// A light figure for crowds: arms lowered, each point tagged as skin, coat, trousers, shoe or hair.
export function walker(kind, id, fine = 0.052, face = 0.022) {
  const b = simplify(bodyGeometry(kind), fine), h = simplify(lightHead(headOf(id)), face), n = b.attributes.position.count, m = h.attributes.position.count, P = new Float32Array((n + m) * 3), N = new Float32Array((n + m) * 3), T = new Float32Array(n + m), L = new Float32Array((n + m) * 3), bp = b.attributes.position.array, bn = b.attributes.normal, j = b.attributes.skinIndex.array, w = b.attributes.skinWeight.array;
  for (let i = 0; i < n; i++) { let x = bp[i * 3], y = bp[i * 3 + 1], nx = bn.getX(i), ny = bn.getY(i), arm = 0, leg = 0, shin = 0, hand = 0; for (let k = 0; k < 4; k++) { const q = j[i * 4 + k], v = w[i * 4 + k] / 255; if (q >= 4 && q <= 9) arm += v; if (q >= 10) leg += v; if (q === 11 || q === 13) shin += v; if (q === 6 || q === 9) hand += v; }
    const s = Math.sign(x) || 1; if (arm > 0.02) { const a = -s * (TILT - 0.1) * arm, c = Math.cos(a), d = Math.sin(a), px = x - s * 0.262, py = y - 1.46; x = s * 0.262 + px * c - py * d; y = 1.46 + px * d + py * c; const t = nx; nx = nx * c - ny * d; ny = t * d + ny * c; }
    P.set([x, y, bp[i * 3 + 2]], i * 3); N.set([nx, ny, bn.getZ(i)], i * 3); T[i] = hand > 0.5 || (arm < 0.1 && y > 1.55) ? 0 : leg < 0.5 && y > 0.965 || arm > 0.4 ? 1 : y < 0.1 ? 3 : 2; L.set([leg * s, arm * s, shin], i * 3); }
  const hp = h.attributes.position.array, hn = h.attributes.normal; for (let i = 0; i < m; i++) { const x = hp[i * 3], y = hp[i * 3 + 1], z = hp[i * 3 + 2], hair_ = hairline(x, y, z) > -0.004, k = hair_ ? 1.09 : 1; P.set([x * 1.14 * k, 1.73 + y * 1.14 * k, z * 1.14 * k], (n + i) * 3); N.set([hn.getX(i), hn.getY(i), hn.getZ(i)], (n + i) * 3); T[n + i] = hair_ ? 4 : 0; }
  const X = [...b.index.array, ...Array.from(h.index.array, v => v + n)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tag', new THREE.BufferAttribute(T, 1)); g.setAttribute('limb', new THREE.BufferAttribute(L, 3)); g.setIndex(X); return g;
}
