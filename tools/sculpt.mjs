// Sculpts the people of Volthaven: continuous bodies, faces and hands, carved from distance fields.
// Run `node tools/sculpt.mjs` after changing a shape. It writes public/models/*.bin, which the game loads.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData } from 'node:worker_threads';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models');
const { hypot, abs, min, max, sin, cos, exp, sqrt, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const U = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }; // smooth union
const X = (a, b, k) => -U(-a, b, k); // smooth a minus b
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = hypot(a, b, c), k1 = hypot(a / rx, b / ry, c / rz); return k0 < 1e-6 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cone = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => { const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(r1, r2, t); };
const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
const lerpTable = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y < T[i][0]) { const t = (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return mix(T[i - 1][1], T[i][1], t * t * (3 - 2 * t)); } return T.at(-1)[1]; };

// ---------- Meshing: surface nets on a grid whose lines may be packed tighter where detail matters ----------
function axis(a, b, big, zones = []) { const o = [a]; let v = a; while (v < b) { let s = big; for (const [lo, hi, f] of zones) { const d = v < lo ? lo - v : v > hi ? v - hi : 0; s = min(s, f + d * 0.35); } v += s; o.push(v); } return Float64Array.from(o); }
function mesh(sdf, X_, Y_, Z_) {
  const nx = X_.length, ny = Y_.length, nz = Z_.length, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  const B = 6; // test the middle of each block first; blocks far from the surface are filled without looking closer
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const i1 = min(nx, i0 + B), j1 = min(ny, j0 + B), k1 = min(nz, k0 + B), a = [X_[i0], X_[min(nx - 1, i1)], Y_[j0], Y_[min(ny - 1, j1)], Z_[k0], Z_[min(nz - 1, k1)]], c = sdf((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2), far = abs(c) > hypot(a[1] - a[0], a[3] - a[2], a[5] - a[4]) * 0.8 + 0.012;
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) F[at(i, j, k)] = far ? c : sdf(X_[i], Y_[j], Z_[k]);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { const f = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(f); if (f < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += mix(X_[i + (a & 1)], X_[i + (b & 1)], t); y += mix(Y_[j + (a >> 1 & 1)], Y_[j + (b >> 1 & 1)], t); z += mix(Z_[k + (a >> 2)], Z_[k + (b >> 2)], t); n++; }
    id[at(i, j, k)] = P.length / 3; P.push(x / n, y / n, z / n);
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const e = 0.0006, n = P.length / 3, N = new Float32Array(P.length), A = new Float32Array(n);
  const grad = (x, y, z) => { const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; };
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], g; for (let q = 0; q < 2; q++) { g = grad(x, y, z); const d = clamp(sdf(x, y, z) / max(0.5, g[3]), -0.003, 0.003); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    g = grad(x, y, z); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N.set(g.slice(0, 3), i * 3);
    let o = 0; for (const d of [0.006, 0.014, 0.03]) o += max(0, d - sdf(x + g[0] * d, y + g[1] * d, z + g[2] * d)) / d; A[i] = clamp(1 - o * 0.42, 0, 1); // how enclosed this point is
  }
  return { P: Float32Array.from(P), N, A, I: Uint32Array.from(I) };
}

// ---------- The body, arms held out so nothing fuses. Metres, feet at 0, facing -z. ----------
export const TILT = 0.95; // how far the arms are raised while sculpting
const SH = [0.262, 1.46], CT = cos(TILT), ST = sin(TILT);
const LIMB = { upper: [0.072, 0.05, 0.28, 0.17], fore: [0.053, 0.04, 0.24, 0.24], thigh: [0.095, 0.062, 0.4, 0.1], shin: [0.066, 0.045, 0.38, 0.2] };
const limbR = ([r1, r2, len, belly], y) => { const t = clamp(1 + y / len, 0, 1); return r2 + (r1 - r2) * t + belly * r1 * sin(PI * t ** 0.85); };
const CHEST = [[-0.05, 0.128], [0, 0.128], [0.08, 0.132], [0.25, 0.18], [0.36, 0.22], [0.42, 0.205], [0.49, 0.125], [0.56, 0.066], [0.7, 0.05]];
const hill = (x, y, cx, cy, rx, ry, k) => k * exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
const wob = (x, y, z) => sin(x * 61 + 1.3 * sin(y * 47)) * sin(y * 53 + 1.7 * sin(z * 41)) * sin(z * 57 + 1.1 * sin(x * 37));

function bodyField({ fem = 0, civ = 0 }) {
  const slim = 1 - 0.07 * fem, D = -0.004 + civ * 0.009; // D: how far cloth stands off the skin
  const parts = [0, 0, 0, 0, 0, 0];
  const f = (x0, y, z) => {
    const x = abs(x0), ty = y - 1.04;
    // torso
    const r = lerpTable(CHEST, ty) * mix(1, 0.93 - 0.1 * exp(-(((ty - 0.12) / 0.1) ** 2)), fem) - 0.004, front = z < 0;
    let d = (hypot(x / 1.14, z / 0.7) - r) * 0.8; d = d * mix(1, 0.6, step(0.36, 0.5, ty)); d = U(max(d, -ty - 0.09, ty - 0.6), 9, 0.01);
    const relief = front ? hill(x, ty, 0.085, 0.345, 0.075, 0.062, 0.03 + 0.012 * fem) - hill(x, ty, 0, 0.34, 0.013, 0.09, 0.012) + (1 - civ) * (hill(x, ty, 0.04, 0.215, 0.027, 0.024, 0.01) + hill(x, ty, 0.04, 0.15, 0.027, 0.024, 0.01) + hill(x, ty, 0.038, 0.08, 0.027, 0.03, 0.008) - hill(x, ty, 0, 0.13, 0.008, 0.12, 0.007) + hill(x, ty, 0.12, 0.2, 0.03, 0.04, 0.008) - hill(x, ty, 0.09, 0.27, 0.05, 0.012, 0.01)) : hill(x, ty, 0.1, 0.37, 0.07, 0.08, 0.018) - hill(x, ty, 0, 0.25, 0.014, 0.2, 0.012) + hill(x, ty, 0.13, 0.25, 0.05, 0.08, 0.012);
    d -= relief * step(0, 0.05, abs(z));
    d = U(d, cone(x, y, z, 0.025, 1.6, 0.02, 0.2, 1.478, 0.012, 0.034, 0.045), 0.07); // trapezius
    d = U(d, cone(x, y, z, 0.02, 1.525, -0.055, 0.2, 1.5, -0.02, 0.008, 0.01), 0.025); // collarbone
    d = U(d, cone(x, y, z, 0, 1.5, 0.012, 0, 1.63, 0.0, 0.06, 0.05), 0.03); // neck stump, under the head mesh
    // pelvis
    let h = ell(x, y, z, 0, 0.985, 0.004, 0.172 + 0.012 * fem, 0.115, 0.122); h = U(h, ell(x, y, z, 0.075, 0.95, 0.07, 0.085, 0.09, 0.075), 0.05); 
    // arm frame: a runs along the arm (0 at the shoulder, negative towards the hand), c across it
    const sx = x - SH[0], sy = y - SH[1], a = -(sx * ST - sy * CT), c = sx * CT + sy * ST;
    let u = hypot(c, z) - limbR(LIMB.upper, a) * slim + 0.003; u -= (hill(z, a, -0.045, -0.15, 0.04, 0.06, 0.012) + hill(z, a, 0.045, -0.12, 0.04, 0.075, 0.012)) * (1 - 0.6 * fem); u = max(u, -a - 0.3); if (a > -0.03) u = hypot(max(0, u + 0.07), a + 0.03) - 0.07;
    u = U(u, ell(c, a, z, 0.0, 0.005, 0, 0.08 * slim, 0.1, 0.085 * slim), 0.04); // deltoid
    const fa = a + 0.29; let w = hypot(c, z) - limbR(LIMB.fore, fa) * slim + 0.003; w -= hill(c, fa, 0.03, -0.07, 0.03, 0.06, 0.007); w = max(w, -fa - 0.285); if (fa > 0) w = hypot(max(0, w + 0.045), fa) - 0.045; w = U(w, ell(c, fa, z, 0, 0, 0.004, 0.05 * slim, 0.07, 0.052 * slim), 0.04);
    // legs
    const lx = x - 0.098, ly = y - 0.95; let g = hypot(lx, z - 0.004) - limbR(LIMB.thigh, ly) + 0.003; g -= hill(lx, ly, 0.03, -0.18, 0.05, 0.12, 0.01) * (front ? 1 : 0.5) + hill(lx, ly, -0.03, -0.33, 0.03, 0.05, front ? 0.01 : 0); if (ly > -0.02) g = hypot(max(0, g + 0.09), ly + 0.02) - 0.09; { const o = -ly - 0.4; if (o > 0) g = hypot(max(0, g + 0.055), o) - 0.055; }
    const ky = y - 0.52, back = z > 0 ? 1 : 0; let s = hypot(lx, z - 0.006 - 0.012 * step(-0.35, -0.05, ky)) - limbR(LIMB.shin, ky) + 0.004; s -= back * (hill(lx, ky, 0.02, -0.12, 0.035, 0.08, 0.016) + hill(lx, ky, -0.025, -0.14, 0.03, 0.08, 0.014)); s = max(s, -ky - 0.42); if (ky > 0) s = hypot(max(0, s + 0.05), ky) - 0.05;
    s = U(s, ell(lx, ky, z, 0, 0.006, -0.026, 0.047, 0.062, 0.042), 0.045); // knee cap
    let q = cone(lx, y, z, 0, 0.075, 0.025, 0.004, 0.06, -0.12, 0.045, 0.036); q = U(q, ell(lx, y, z, 0.004, 0.05, -0.075, 0.05, 0.04, 0.12), 0.03); q = U(q, cone(lx, y, z, 0, 0.17, 0.008, 0, 0.09, 0.01, 0.046, 0.05), 0.03); q = max(q, 0.022 - y); // shoe
    if (civ) { // cloth: a jacket that hangs, sleeves and trousers that crease where joints bend
      const n = wob(x0, y, z);
      d -= D + 0.006 * step(0.2, 0, ty) + n * 0.003 + 0.004 * sin(ty * 90 + x * 40 + z * 30) * exp(-(((ty - 0.06) / 0.07) ** 2));
      h -= 0.018 + n * 0.003; u -= D + n * 0.004 + 0.004 * sin(a * 150 + c * 50) * exp(-(((a + 0.27) / 0.06) ** 2)); w -= D + 0.004 + n * 0.004 + 0.0045 * sin(fa * 150 + z * 60) * exp(-((fa / 0.07) ** 2)) + 0.004 * step(-0.2, -0.25, fa);
      g -= D + n * 0.004 + 0.004 * sin(ly * 120 + lx * 60) * exp(-(((ly + 0.02) / 0.06) ** 2)); s -= D + 0.006 + n * 0.005 + 0.004 * sin(ky * 110 + z * 60) * exp(-((ky / 0.08) ** 2)) + 0.008 * step(-0.2, -0.38, ky) + 0.004 * sin(ky * 130) * step(-0.28, -0.36, ky);
    } else { d -= D; h -= D; u -= D; w -= D; g -= D; s -= D; }
    parts[0] = d; parts[1] = h; parts[2] = u; parts[3] = w; parts[4] = min(g, 9); parts[5] = min(s, q);
    let e = U(d, h, civ ? 0.012 : 0.05); if (civ) { const hem = max(abs(ty + 0.05) - 0.012, hypot(x / 1.14, z / 0.8) - 0.158); e = U(e, hem, 0.01); }
    e = U(e, U(u, w, 0.03), 0.045); e = U(e, U(g, s, 0.045), 0.05); return U(e, q, civ ? 0.004 : 0.02);
  };
  f.parts = parts; return f;
}
// Joints: 0 hips, 1 spine, 2 neck, 3 head, 4 R upper, 5 R fore, 6 R hand, 7 L upper, 8 L fore, 9 L hand, 10 R thigh, 11 R shin, 12 L thigh, 13 L shin
function bodyWeights(f, x0, y, z) {
  f(x0, y, z); const [d, , u] = f.parts, x = abs(x0), R = x0 > 0, W = new Map(), add = (j, w) => { if (w > 0.004) W.set(j, (W.get(j) || 0) + w); };
  const sx = x - SH[0], sy = y - SH[1], a = -(sx * ST - sy * CT), arm = step(-0.035, 0.03, d - u) * step(0.1, 0.17, x) * step(1.15, 1.25, y + x * 0.4), el = step(0.05, -0.05, a + 0.29), U_ = R ? 4 : 7, T = R ? 10 : 12;
  add(U_, arm * (1 - el)); add(U_ + 1, arm * el); const b = 1 - arm, leg = step(1.0, 0.84, y - 0.25 * max(0, 0.098 - x)) , side = step(0.0, 0.05, x), kn = step(0.575, 0.465, y), nk = step(1.52, 1.6, y) * step(0.12, 0.07, x), sp = step(0.98, 1.1, y);
  const l = b * leg; add(T, l * (1 - kn) * (0.5 + 0.5 * side)); add(R ? 12 : 10, l * (1 - kn) * (0.5 - 0.5 * side)); add(T + 1, l * kn); const r = b * (1 - leg); add(0, r * (1 - sp)); add(1, r * sp * (1 - nk)); add(2, r * sp * nk); return W;
}

// ---------- Heads. Origin between the ears, facing -z. ----------
const HEADS = {
  tidewire: { fem: 1, nose: 1.05, lip: 1.25, cheek: 1.1 }, cinderjack: { jaw: 1.12, brow: 1.2, nose: 1.15, lip: 1.3 }, lumoth: { fem: 1, eye: 1.08, lip: 1.15, nose: 0.92 }, basalt: { jaw: 1.25, brow: 1.5, nose: 1.2, lip: 0.8 },
  vex: { jaw: 0.94, nose: 0.95, cheek: 1.25, lip: 0.85, long: 1.03 }, galewright: { fem: 1, cheek: 1.25, nose: 1.05, lip: 0.9, age: 0.5 }, manyfold: { jaw: 0.94, cheek: 1.12, lip: 1.05, nose: 0.93, eye: 1.05 },
  wren: { fem: 1, lip: 1.1, nose: 0.92 }, idris: { jaw: 1.05, nose: 1.12, lip: 1.25 }, mika: { fem: 1, cheek: 1.12, lip: 1.15, eye: 1.05 }, nan: { fem: 1, age: 1, cheek: 0.9, nose: 1.08, lip: 0.8 }, pip: { child: 1, eye: 1.16, nose: 0.72, lip: 1, jaw: 0.86, cheek: 0.7 },
  registrar: { jaw: 0.88, long: 1.05, cheek: 1.35, nose: 0.85, lip: 0.7, eye: 1.1 },
};
export const EYE = { x: 0.0315, y: 0.01, z: -0.0765, r: 0.0148 };
function headField(o) {
  const { fem = 0, child = 0, jaw = 1, brow = 1, nose = 1, lip = 1, cheek = 1, age = 0, eye = 1, long = 1 } = o, soft = max(fem, child), ex = EYE.x, ey = EYE.y, ez = EYE.z, er = EYE.r * eye;
  return (x0, y0, z) => {
    const x = abs(x0), y = y0 > 0 ? y0 : y0 / long;
    let d = ell(x, y, z, 0, 0.048, 0.012, 0.0785, 0.086, 0.097); d = U(d, ell(x, y, z, 0, -0.008, -0.022, 0.0605, 0.088, 0.069), 0.03);
    d = U(d, cone(x, y, z, 0.0465 * jaw, -0.042, 0.004, 0.015 * jaw, -0.093, -0.06, 0.019, 0.014), 0.028); d = U(d, ell(x, y, z, 0, -0.094, -0.066, 0.02 * jaw, 0.0155 + 0.003 * (1 - soft), 0.0175), 0.022); // jaw, chin
    d = U(d, ell(x, y, z, 0.046, -0.015, -0.055, 0.02, 0.0165, 0.02 * cheek), 0.026); d = U(d, ell(x, y, z, 0.034, -0.042, -0.053, 0.019, 0.022, 0.02), 0.03); // cheekbone, cheek
    d = U(d, cone(x, y, z, 0.004, 0.032, -0.0855, 0.05, 0.034, -0.0615, 0.0085 + 0.0025 * brow * (1 - 0.7 * soft), 0.0075), 0.02); // brow ridge
    d = X(d, ell(x, y, z, ex + 0.001, ey + 0.0005, -0.1, 0.0195, 0.0145, 0.0155), 0.017); // eye socket
    // nose
    const nw = nose * (1 - 0.1 * soft); d = U(d, cone(x, y, z, 0, 0.026, -0.084, 0, -0.018, -0.103 - 0.004 * nose, 0.0068 * nw, 0.0088 * nw), 0.017); d = U(d, ball(x, y, z, 0, -0.0225, -0.1065 - 0.004 * nose, 0.0096 * nw), 0.01); d = U(d, ell(x, y, z, 0.0112 * nw, -0.0262, -0.0975, 0.0062 * nw, 0.0068, 0.0095), 0.0085);
    d = X(d, ell(x, y, z, 0.0056 * nw, -0.0335, -0.1045, 0.003 * nw, 0.0042, 0.0048), 0.0025);
    // mouth: a gentle mound, two lips and the line between them
    d = U(d, ell(x, y, z, 0, -0.057, -0.063, 0.031, 0.026, 0.0275), 0.018); const my = -0.0565 + 1.6 * x * x - 0.0009 * exp(-((x / 0.005) ** 2)), mz = -0.0925 + 13 * x * x;
    const up = ell(x, y, z, 0.0055, my + 0.004 - 0.09 * x, mz + 0.0025, 0.0185, 0.0043 * lip, 0.0062 * sqrt(lip)), lo = ell(x, y, z, 0.0, my - 0.0056, mz + 0.0025, 0.0185, 0.0052 * lip, 0.0068 * sqrt(lip)); d = U(d, up, 0.0035); d = U(d, lo, 0.0035);
    d = X(d, max(hypot((y - my) * 1.0, (z - mz + 0.002) * 0.3) - 0.0011, x - 0.0235), 0.002); d = X(d, cone(x, y, z, 0, -0.0375, -0.1045, 0, -0.047, -0.1005, 0.0022, 0.003), 0.005); d = X(d, ell(x, y, z, 0, -0.0745, -0.0985, 0.014, 0.0045, 0.005), 0.009);
    // eyelids: a shell round the eyeball with an almond opening
    const u = (x - ex) / (0.0148 * eye), v = y - ey - 0.0012 * u, ball_ = ball(x, y, z, ex, ey, ez, er); d = U(d, max(ball_ - 0.0024, z - ez + 0.001), 0.0055);
    if (z < -0.06) d += 0.0013 * exp(-(((hypot((x - ex) * 0.86, (y - ey) * 1.02) - er * 0.84) / 0.0016) ** 2)) * step(ey + 0.003, ey + 0.008, y); // fold above the lid
    const open = v > 0 ? 0.0062 * eye : 0.0052 * eye, alm = max((abs(v) - open * (1 - u * u)) * 0.8, z - ez + 0.004); d = X(d, max(alm, abs(u) - 1.05, -(ball_ + 0.0014)), 0.0014);
    // ears
    const q = 0.16, ax = x - 0.0765, ay = y - 0.0, az = z - 0.01, rx = ax * cos(q) - az * sin(q), rz = ax * sin(q) + az * cos(q), tz = rz + ay * 0.22; let e = ell(rx, ay, tz, 0.003, 0.002, 0.004, 0.0085, 0.031, 0.019); e = X(e, ell(rx, ay, tz, 0.0105, 0.005, 0.002, 0.0065, 0.022, 0.0125), 0.003); e = U(e, cone(rx, ay, tz, 0.006, 0.014, 0.008, 0.006, -0.012, 0.01, 0.0022, 0.0028), 0.004); e = U(e, ell(rx, ay, tz, 0.003, -0.027, -0.004, 0.0055, 0.0085, 0.0075), 0.006); d = U(d, e, 0.005);
    if (age) { d += age * (0.0009 * exp(-(((y - 0.062) / 0.016) ** 2)) * sin(y * 620) * step(0.06, 0.03, x) + 0.0016 * exp(-(((x - 0.028 + (y + 0.045) * 0.5) / 0.0035) ** 2)) * step(-0.075, -0.06, y) * step(-0.02, -0.035, y) + 0.0009 * sin((y - 0.01) * 480 + x * 200) * exp(-(((x - 0.056) / 0.008) ** 2 + ((y - 0.01) / 0.012) ** 2))) * step(0, -0.05, z); }
    // neck
    let n = cone(x, y0, z, 0, -0.05, 0.022, 0, -0.2, 0.014, 0.0425 - 0.007 * soft, 0.047 - 0.007 * soft); n = U(n, cone(x, y0, z, 0.047, -0.035, 0.03, 0.012, -0.185, -0.028, 0.0095, 0.008), 0.016); if (!soft) n = U(n, ell(x, y0, z, 0, -0.128, -0.022, 0.009, 0.014, 0.0095), 0.03); n = max(n, -y0 - 0.19); return U(d, n, 0.022);
  };
}
function headWeights(y) { const n = step(-0.075, -0.15, y); return new Map([[3, 1 - n], [2, n]].filter(e => e[1] > 0.004)); }

// ---------- A right hand, half closed as if round a grip. Origin at the wrist, fingers down, palm towards -x. ----------
function handField() {
  const fingers = [[-0.03, 0.074, 0.0088], [-0.0095, 0.08, 0.0092], [0.0115, 0.075, 0.0088], [0.031, 0.061, 0.0078]].map(([z, L, r]) => { // knuckle z, length, radius
    const p = [[0.006, -0.088 + abs(z) * 0.12, z]]; let a = 0.35; for (const [k, bend] of [[0.44, 0.75], [0.31, 0.95], [0.25, 0]]) { const q = p.at(-1); p.push([q[0] - sin(a) * L * k * 1.25, q[1] - cos(a) * L * k * 1.25, q[2] * 0.985]); a += bend; } return { p, r };
  });
  return (x, y, z) => {
    let d = cone(x, y, z, 0, 0.04, 0, 0, -0.01, 0, 0.0305, 0.0285); d = U(d, ell(x, y, z, 0.001, -0.052, 0.001, 0.0165, 0.05, 0.044), 0.022); d = max(d, y - 0.035);
    d = U(d, ell(x, y, z, -0.012, -0.038, -0.026, 0.0145, 0.03, 0.0165), 0.012); d = U(d, ell(x, y, z, -0.01, -0.045, 0.026, 0.012, 0.03, 0.013), 0.012); // thumb and heel pads
    let f = 9; for (const { p: q, r } of fingers) { let g = 9; for (let i = 0; i < 3; i++) g = U(g, cone(x, y, z, ...q[i], ...q[i + 1], r * (1.04 - i * 0.07), r * (0.99 - i * 0.08)), 0.004); g = U(g, ball(x, y, z, q[0][0] + 0.004, q[0][1] + 0.004, q[0][2], r * 0.95), 0.008); f = min(f, g); }
    d = U(d, f, 0.0075); const t = U(cone(x, y, z, -0.008, -0.03, -0.034, -0.02, -0.062, -0.053, 0.0125, 0.0105), cone(x, y, z, -0.02, -0.062, -0.053, -0.034, -0.088, -0.047, 0.0102, 0.0085), 0.005); return U(d, t, 0.009);
  };
}

// ---------- File: counts, then positions (float), normals (int8), joints and weights (4 each), how enclosed, triangles ----------
function save(name, m, weigh) {
  const n = m.P.length / 3, J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { const e = [...weigh(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2])].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((q, v) => q + v[1], 0); let left = 255; e.forEach(([j, w], k) => { const v = k === e.length - 1 ? left : Math.round(w / s * 255); left -= v; J[i * 4 + k] = j; W[i * 4 + k] = v; }); for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(m.N[i * 3 + k] * 127); N[i * 4 + 3] = Math.round(m.A[i] * 127); }
  if (n > 65535) throw new Error(name + ' is too detailed'); const I = Uint16Array.from(m.I);
  fs.writeFileSync(path.join(OUT, name + '.bin'), Buffer.concat([new Uint32Array([n, I.length]), m.P, N, J, W, I].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
  return `${name}: ${n} points, ${I.length / 3} triangles`;
}
const JOBS = {
  body: o => { const f = bodyField(o), m = mesh(f, axis(-0.86, 0.86, 0.0125), axis(0.005, 1.66, 0.0125, [[0.45, 0.6, 0.0105]]), axis(-0.24, 0.2, 0.011)); return [m, (x, y, z) => bodyWeights(f, x, y, z)]; },
  head: o => { const m = mesh(headField(o), axis(-0.1, 0.1, 0.0072, [[-0.05, 0.05, 0.0021]]), axis(-0.2, 0.145, 0.0078, [[-0.074, -0.03, 0.0021], [-0.004, 0.025, 0.0016]]), axis(-0.128, 0.122, 0.0074, [[-0.118, -0.078, 0.0023]])); return [m, (x, y) => headWeights(y)]; },
  hand: () => [mesh(handField(), axis(-0.075, 0.035, 0.0036), axis(-0.17, 0.045, 0.0038), axis(-0.075, 0.055, 0.0036)), () => new Map([[6, 1]])],
};
const ALL = [['body-m', 'body', {}], ['body-f', 'body', { fem: 1 }], ['body-mc', 'body', { civ: 1 }], ['body-fc', 'body', { fem: 1, civ: 1 }], ['hand', 'hand', {}], ...Object.entries(HEADS).map(([k, o]) => ['head-' + k, 'head', o])];

if (isMainThread) {
  fs.mkdirSync(OUT, { recursive: true }); const only = process.argv.slice(2), todo = ALL.filter(j => !only.length || only.some(o => j[0].startsWith(o))), t0 = Date.now();
  const next = () => { const j = todo.shift(); if (!j) return; const w = new Worker(fileURLToPath(import.meta.url), { workerData: j }); w.on('error', e => { console.error(j[0], e); process.exitCode = 1; }); w.on('exit', () => { next(); }); };
  for (let i = 0; i < 4; i++) next(); process.once('exit', () => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'));
} else { const [name, kind, o] = workerData, [m, w] = JOBS[kind](o); console.log(save(name, m, w)); }
