// Shapes the thirteen faces of Volthaven from the MakeHuman base mesh (CC0, makehumancommunity.org).
// node tools/heads.mjs <path to base.obj>    writes public/models/head.bin (what all heads share) and head-<name>.bin
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { hypot, abs, min, max, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const EYE = { x: 0.0308, y: 0.01, z: -0.0765, r: 0.0128 }, SPAN = 0.25; // SPAN: positions are stored as 16-bit parts of this many metres
export const PATCH = { u0: 0.636, u1: 0.999, v0: 0.145, v1: 0.823 }; // the part of a MakeHuman skin that holds the head

// masc: 0 to 1. The rest is 1 for average; age and child run from 0 to 1.
export const HEADS = {
  tidewire: { nose: 1.08, lip: 1.3, cheek: 1.15 }, cinderjack: { masc: 1, jaw: 1.1, brow: 1.25, nose: 1.2, lip: 1.35 }, lumoth: { eye: 1.06, lip: 1.15, nose: 0.94, jaw: 0.96 }, basalt: { masc: 1, jaw: 1.2, brow: 1.7, nose: 1.2, lip: 0.85, cheek: 1.2 },
  vex: { masc: 0.8, jaw: 0.94, nose: 1.06, cheek: 1.3, lip: 0.8, long: 1.05, hollow: 0.8 }, galewright: { cheek: 1.35, nose: 1.08, lip: 0.88, age: 0.5, hollow: 0.5, jaw: 1.02 }, manyfold: { masc: 0.55, jaw: 0.95, cheek: 1.2, lip: 1.08, nose: 0.95, eye: 1.03 },
  wren: { lip: 1.1, nose: 0.92, jaw: 0.98 }, idris: { masc: 1, jaw: 1.03, nose: 1.14, lip: 1.25, brow: 1.05 }, mika: { cheek: 1.1, lip: 1.2, eye: 1.06, nose: 0.96, round: 0.5 }, nan: { age: 1, nose: 1.12, lip: 0.8, round: 0.4 }, pip: { child: 1, eye: 1.14, nose: 0.66, lip: 0.95, round: 1 },
  registrar: { masc: 0.5, jaw: 0.88, long: 1.09, cheek: 1.4, nose: 0.98, lip: 0.72, eye: 1.05, hollow: 1 },
};

function readObj(file) {
  const V = [], T = [], F = []; let g = '';
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const a = l.trim().split(/\s+/); if (a[0] === 'v') V.push(a.slice(1, 4).map(Number)); else if (a[0] === 'vt') T.push(a.slice(1, 3).map(Number)); else if (a[0] === 'g') g = a[1]; else if (a[0] === 'f' && g === 'body') F.push(a.slice(1).map(q => q.split('/').map(n => n - 1))); }
  // keep the head and neck; drop the body's own eyeballs. Half a turn, decimetres to metres, eyes where the game has them.
  const eyeball = q => T[q[1]][0] < 0.2 && T[q[1]][1] > 0.5 && T[q[1]][1] < 0.65, keep = F.filter(f => min(...f.map(q => V[q[0]][1])) > 5.3 && max(...f.map(q => abs(V[q[0]][0]))) < 1.1 && !f.some(eyeball));
  const pi = new Map(), ti = new Map(), P = [], U = [], get = (m, k, make) => { if (!m.has(k)) { m.set(k, m.size); make(); } return m.get(k); };
  const Q = keep.map(f => f.map(([v, t]) => [get(pi, v, () => { const [x, y, z] = V[v]; P.push([-x * 0.1, 0.01 + (y - 7.284) * 0.1, -0.0765 - (z - 1.245) * 0.1]); }), get(ti, t, () => { const [u, w] = T[t]; U.push([(u - PATCH.u0) / (PATCH.u1 - PATCH.u0), (PATCH.v1 - w) / (PATCH.v1 - PATCH.v0), w < 0.14 ? 2 : u > 0.6 ? 0 : 1]); })])); // third: 0 face, 1 neck, 2 inside the mouth
  return { P, U, Q };
}
// One round of Catmull-Clark smoothing.
function smooth({ P, U, Q }) {
  const np = P.map(() => [0, 0, 0]), avg = L => L[0].map((_, i) => L.reduce((s, v) => s + v[i], 0) / L.length), out = [], E = new Map(), UE = new Map(), val = P.map(() => ({ f: [], e: [], b: [] })), NP = [], NU = U.map(u => [...u]);
  const fp = Q.map(f => avg(f.map(q => P[q[0]]))); Q.forEach((f, i) => f.forEach((q, k) => { val[q[0]].f.push(fp[i]); const b = f[(k + 1) % 4][0], key = min(q[0], b) + '_' + max(q[0], b); if (!E.has(key)) E.set(key, { a: q[0], b, f: [] }); E.get(key).f.push(i); }));
  for (const e of E.values()) { const m = avg([P[e.a], P[e.b]]); val[e.a].e.push(m); val[e.b].e.push(m); if (e.f.length < 2) { val[e.a].b.push(m); val[e.b].b.push(m); } e.p = e.f.length < 2 ? m : avg([P[e.a], P[e.b], fp[e.f[0]], fp[e.f[1]]]); }
  P.forEach((p, i) => { const { f, e, b } = val[i], n = f.length; NP.push(b.length ? p.map((v, k) => v * 0.75 + (b[0][k] + (b[1] || b[0])[k]) * 0.125) : (() => { const F = avg(f), M = avg(e); return p.map((v, k) => (F[k] + 2 * M[k] + (n - 3) * v) / n); })()); });
  for (const e of E.values()) { e.i = NP.length; NP.push(e.p); } const fi = fp.map(p => NP.push(p) - 1);
  Q.forEach((f, i) => { const c = NU.push(avg(f.map(q => U[q[1]]))) - 1, mid = f.map((q, k) => { const r = f[(k + 1) % 4], key = min(q[1], r[1]) + '_' + max(q[1], r[1]); if (!UE.has(key)) UE.set(key, NU.push(avg([U[q[1]], U[r[1]]])) - 1); return [E.get(min(q[0], r[0]) + '_' + max(q[0], r[0])).i, UE.get(key)]; }); f.forEach((q, k) => out.push([q, mid[k], [fi[i], c], mid[(k + 3) % 4]])); });
  return { P: NP, U: NU, Q: out };
}

// ---------- One face ----------
const G = (p, x, y, z, r) => exp(-(((abs(p[0]) - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) / (r * r)));
export function shape(P, o) {
  const { masc = 0, child = 0, age = 0, round = 0, hollow = 0, jaw = 1, brow = 1, nose = 1, lip = 1, cheek = 1, eye = 1, long = 1 } = o, seam = -0.0568;
  return P.map(p0 => {
    let [x, y, z] = p0; const s = x < 0 ? -1 : 1; let a = abs(x); const p = p0, front = step(-0.02, -0.06, z), eyeD = hypot(a - EYE.x, y - EYE.y, z - EYE.z), calm = step(0.014, 0.027, eyeD); // calm: leave the eyelids where the eyes are
    // jaw, chin and cheeks
    const low = step(-0.01, -0.07, y) * step(-0.125, -0.1, y); a *= 1 + ((jaw - 1) * 0.8 + 0.035 * masc) * low; a += 0.0025 * masc * G(p, 0.046, -0.062, -0.012, 0.024) * jaw; const chin = G(p, 0, -0.095, -0.09, 0.02); z -= (0.0032 * masc - 0.002 * child + 0.0012 * age) * chin; a *= 1 + (0.16 * masc + 0.12 * child) * chin; y -= (0.0035 * masc) * chin;
    const ck = G(p, 0.048, -0.012, -0.06, 0.02) * (cheek - 1) * calm; a += 0.0095 * ck; z -= 0.006 * ck; const hw = G(p, 0.047, -0.046, -0.05, 0.02) * (hollow + 0.35 * masc); a -= 0.0042 * hw; z += 0.0022 * hw; const rd = G(p, 0.04, -0.035, -0.066, 0.024) * round; a += 0.0045 * rd; z -= 0.0035 * rd;
    // brow: heavier in men; the forehead slopes back a little
    const br = exp(-(((y - 0.031) / 0.0105) ** 2)) * step(0.058, 0.036, a) * front * calm; z -= (0.0034 * masc * brow + 0.002 * (brow - 1)) * br; z += 0.0045 * masc * step(0.05, 0.1, y) * front;
    // nose
    const nz = G(p, 0, -0.016, -0.106, 0.021), nk = nose - 1 + 0.12 * masc; a *= 1 + nk * nz * 0.9; z -= 0.011 * nk * nz; y -= 0.004 * nk * G(p, 0, -0.022, -0.115, 0.013); z -= 0.0016 * masc * G(p, 0, 0.012, -0.095, 0.012);
    // lips open outwards from the line between them
    const lp = exp(-((a / 0.024) ** 4) - ((y - seam) / 0.0125) ** 4) * step(-0.07, -0.085, z), lk = lip - 1 - 0.12 * masc; y += (y - seam) * 0.75 * lk * lp; z -= 0.0052 * lk * lp; a *= 1 + 0.07 * masc * G(p, 0.012, -0.057, -0.097, 0.02);
    // years: jowls, folds, deeper temples
    if (age) { const j = G(p, 0.04, -0.075, -0.045, 0.017) * age; y -= 0.0045 * j; a += 0.003 * j; const fold = exp(-(((a - 0.0265 + (y + 0.045) * 0.45) / 0.004) ** 2)) * step(-0.075, -0.055, y) * step(-0.018, -0.032, y) * front * age; z += 0.0016 * fold; const bag = G(p, 0.031, -0.006, -0.09, 0.008) * age; z -= 0.0012 * bag; a -= 0.0025 * age * G(p, 0.064, 0.035, -0.04, 0.02); }
    if (eye !== 1) { const k = (eye - 1) * step(0.03, 0.0135, eyeD); a += (a - EYE.x) * k; y += (y - EYE.y) * k; z += (z - EYE.z) * k; }
    // a longer or shorter lower face, a child's rounder one
    const lower = step(0, -0.05, y) * step(-0.15, -0.11, y), len = long - 1 + 0.045 * masc - 0.24 * child; y -= 0.075 * len * step(-0.02, -0.095, y) * (lower > 0 ? 1 : 0) * step(0.03, -0.03, z); if (child) a *= 1 + 0.03 * step(-0.05, 0.05, y);
    // keep the lids just in front of the eyeball
    { const R = EYE.r * eye + 0.0005, d = hypot(a - EYE.x, y - EYE.y, z - EYE.z); if (d < R && z < EYE.z) { const k = R / d; a = EYE.x + (a - EYE.x) * k; y = EYE.y + (y - EYE.y) * k; z = EYE.z + (z - EYE.z) * k; } }
    // the skull our hats and hair were made for
    { const f = hypot(a / 0.0785, (y - 0.048) / 0.086, (z - 0.012) / 0.097), w = max(step(0.05, 0.085, y), step(-0.005, 0.03, z) * step(-0.05, -0.012, y)) * step(-0.012, 0.0, hypot(a - 0.08, y * 0.6, (z - 0.008) * 0.8) - 0.03), k = mix(1, (1 + (f - 1) * 0.15) / f, w); a *= k; y = 0.048 + (y - 0.048) * k; z = 0.012 + (z - 0.012) * k; }
    // and the neck our collars were made for
    { const t = step(-0.085, -0.13, y), cz = mix(0.02, 0.014, t), r = hypot(a, z - cz), R = (0.041 + 0.0055 * masc) * (1 - 0.1 * child), slim = 1 + 0.05 * masc * step(-0.06, -0.1, y) * step(-0.05, -0.02, z), k = mix(slim, min(1, R / max(r, 1e-6)), t); a *= k; z = cz + (z - cz) * k; }
    return [s * a, y, z];
  });
}
export function normals(P, Q) { const N = P.map(() => [0, 0, 0]); for (const f of Q) { const [a, b, c, d] = f.map(q => P[q[0]]), u = c.map((v, i) => v - a[i]), w = d.map((v, i) => v - b[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of f) n.forEach((v, i) => { N[q[0]][i] += v; }); } return N.map(n => { const l = hypot(...n) || 1; return n.map(v => v / l); }); }
// How enclosed each point is: short rays through a grid of filled cells.
function shade(P, N, Q) {
  const C = 0.0022, key = (x, y, z) => (Math.floor(x / C) + 100) + 256 * ((Math.floor(y / C) + 120) + 256 * (Math.floor(z / C) + 100)), full = new Set(), at = [0, 0, 0];
  for (const f of Q) { const [a, b, c, d] = f.map(q => P[q[0]]); for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) { const u = i / 3, v = j / 3; for (let k = 0; k < 3; k++) at[k] = mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v); full.add(key(...at)); } }
  const D = []; for (let i = 0; i < 40; i++) { const y = 1 - 2 * (i + 0.5) / 40, r = Math.sqrt(1 - y * y), t = i * 2.39996; D.push([r * Math.cos(t), y, r * Math.sin(t)]); }
  return P.map((p, i) => { const n = N[i]; let s = 0, w = 0; for (const d of D) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < 0.15) continue; w += c; let open = 1; for (let t = 0.0065; t < 0.034; t += 0.0021) if (full.has(key(p[0] + n[0] * 0.0025 + d[0] * t, p[1] + n[1] * 0.0025 + d[1] * t, p[2] + n[2] * 0.0025 + d[2] * t))) { open = t / 0.05; break; } s += c * open; } return clamp(s / w * 1.08, 0, 1); });
}
export function build(obj) {
  const base = smooth(readObj(obj)), pair = new Map(), I = []; const id = q => { const k = q[0] + '_' + q[1]; if (!pair.has(k)) pair.set(k, [pair.size, q[0], q[1]]); return pair.get(k)[0]; };
  for (const f of base.Q) { const [a, b, c, d] = f.map(id); I.push(a, b, c, a, c, d); }
  // how far each point is, along the surface, from where the face scan ends: the scan fades into plain skin there
  const kinds = base.P.map(() => new Set()), near = base.P.map(() => new Set()); for (const f of base.Q) f.forEach((q, k) => { kinds[q[0]].add(Math.round(base.U[q[1]][2])); near[q[0]].add(f[(k + 1) % 4][0]); near[q[0]].add(f[(k + 3) % 4][0]); });
  const far = base.P.map((p, i) => (kinds[i].has(1) ? 0 : 9)); for (let r = 0; r < 14; r++) base.P.forEach((p, i) => { for (const j of near[i]) far[i] = min(far[i], far[j] + hypot(p[0] - base.P[j][0], p[1] - base.P[j][1], p[2] - base.P[j][2])); });
  const L = [...pair.values()]; return { ...base, I, L, zone: L.map(([, p, u]) => [1 - step(0.002, 0.02, far[p]), base.U[u][2] > 1.5 ? 1 : 0, 0, 0]) };
}
export function face(b, o) { const P = shape(b.P, o), N = normals(P, b.Q); return { P, N, A: shade(P, N, b.Q) }; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models'), b = build(process.argv[2]), n = b.L.length, i16 = L => Int16Array.from(L, v => clamp(Math.round(v / SPAN * 32767), -32767, 32767)), bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  if (n > 65535) throw new Error('The head is too detailed'); const J = new Uint8Array(n * 4), W = new Uint8Array(n * 4); b.L.forEach(([, p], i) => { const w = Math.round(step(-0.075, -0.15, b.P[p][1]) * 255); J.set([3, 2, 0, 0], i * 4); W.set([255 - w, w, 0, 0], i * 4); });
  // shared: counts, joints, weights, zones (neck, mouth), resting position (4 parts, for the masks), place in the scan, triangles
  fs.writeFileSync(path.join(OUT, 'head.bin'), Buffer.concat([new Uint32Array([n, b.I.length]), J, W, Uint8Array.from(b.zone.flat(), v => v * 255), i16(b.L.flatMap(([, p]) => [...b.P[p], 0])), Uint16Array.from(b.L.flatMap(([, , u]) => [b.U[u][0], b.U[u][1]]), v => clamp(v, 0, 1) * 65535), Uint16Array.from(b.I)].map(bytes)));
  for (const [k, o] of Object.entries(HEADS)) { const f = face(b, o); fs.writeFileSync(path.join(OUT, `head-${k}.bin`), Buffer.concat([i16(b.L.flatMap(([, p]) => [...f.P[p], 0])), Int8Array.from(b.L.flatMap(([, p]) => [...f.N[p], f.A[p]]), v => Math.round(v * 127))].map(bytes))); }
  console.log(`${n} points, ${b.I.length / 3} triangles, ${Object.keys(HEADS).length} faces`);
}
