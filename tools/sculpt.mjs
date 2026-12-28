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

// ---------- Animals for the battlefield, one unit high at the shoulder, facing -z ----------
// Joints: 0 body, 1-4 legs (front right, front left, back right, back left), 5-8 the same below the knee, 9 trunk, 10 ear, 11 tail, 12 tusk, 13 mane, 14 hoof.
const chain = (x, y, z, pts, k) => { let d = 9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; d = U(d, cone(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), k); } return d; };
const TRUNK = [[0, 0.92, -0.7, 0.105], [0, 0.74, -0.82, 0.084], [0, 0.52, -0.86, 0.066], [0, 0.33, -0.85, 0.052], [0, 0.2, -0.9, 0.043], [0, 0.15, -0.99, 0.036]], TUSK = [[0.085, 0.82, -0.7, 0.032], [0.125, 0.67, -0.87, 0.029], [0.12, 0.63, -1.04, 0.021], [0.09, 0.69, -1.17, 0.009]];
function elephantField() {
  const p = {}, f = (x0, y, z) => {
    const x = abs(x0), n = wob(x0 * 0.6, y * 0.6, z * 0.6) * 0.004;
    let d = ell(x, y, z, 0, 0.74, 0.1, 0.27, 0.27, 0.5); d = U(d, ell(x, y, z, 0, 0.83, -0.22, 0.21, 0.21, 0.24), 0.1); d = U(d, ell(x, y, z, 0, 0.79, 0.4, 0.22, 0.24, 0.23), 0.1); d = U(d, ell(x, y, z, 0, 0.98, 0.08, 0.09, 0.06, 0.4), 0.1);
    let h = ell(x, y, z, 0, 0.96, -0.55, 0.165, 0.19, 0.19); h = U(h, ball(x, y, z, 0.065, 1.09, -0.55, 0.095), 0.05); h = U(h, ell(x, y, z, 0.095, 0.86, -0.62, 0.075, 0.12, 0.11), 0.05); h = U(h, ell(x, y, z, 0, 0.75, -0.62, 0.055, 0.06, 0.11), 0.05); h = X(h, ell(x, y, z, 0.15, 0.93, -0.68, 0.03, 0.05, 0.05), 0.03); d = U(d, h, 0.1);
    const tr = chain(x, y, z, TRUNK, 0.03) - 0.0035 * sin(y * 190) * step(0.95, 0.8, y); p.trunk = tr; d = U(d, tr, 0.05);
    const fl = chain(x, y, z, [[0.15, 0.66, -0.24, 0.13], [0.15, 0.36, -0.25, 0.092], [0.15, 0.06, -0.24, 0.084]], 0.05), bl = chain(x, y, z, [[0.15, 0.66, 0.4, 0.15], [0.15, 0.36, 0.35, 0.098], [0.15, 0.06, 0.41, 0.08]], 0.05), feet = min(ell(x, y, z, 0.15, 0.045, -0.25, 0.1, 0.052, 0.108), ell(x, y, z, 0.15, 0.045, 0.4, 0.096, 0.052, 0.104)); p.leg = min(fl, bl); d = U(d, U(min(fl, bl), feet, 0.03), 0.06); d = max(d, 0.012 - y);
    const ax = x - 0.275, az = z + 0.4, c = cos(0.75), s = sin(0.75), ex = ax * c + az * s, ez = -ax * s + az * c, ey = y - 0.88, ear = ell(ex, ey + 0.35 * max(0, ex) , ez + 0.35 * ex * ex, 0, 0, 0, 0.17, 0.21, 0.028); p.ear = ear; d = U(d, ear, 0.018);
    const tail = U(chain(x, y, z, [[0, 0.88, 0.58, 0.028], [0, 0.66, 0.67, 0.018], [0, 0.42, 0.67, 0.014]], 0.02), ell(x, y, z, 0, 0.38, 0.67, 0.022, 0.07, 0.022), 0.02); p.tail = tail; d = U(d, tail, 0.02);
    p.body = d; const t = chain(x, y, z, TUSK, 0.01); p.tusk = t; return min(d - n, t);
  }; f.p = p; return f;
}
function elephantWeights(f, x, y, z) {
  f(x, y, z); const p = f.p, W = new Map(); if (p.tusk < 0.004 && p.tusk < p.body) return W.set(12, 1); if (p.tail < 0.012 && z > 0.58) return W.set(11, 1);
  const ear = step(0.02, 0, p.ear) * step(0.2, 0.32, abs(x)); if (ear > 0.02 && y > 0.6) { W.set(10, ear); W.set(0, 1 - ear); return W; } const tr = step(0.03, 0, p.trunk) * step(0.92, 0.3, y) * step(-0.7, -0.76, z); if (tr > 0.01) { W.set(9, tr); W.set(0, 1 - tr); return W; }
  const L = step(0.74, 0.5, y) * step(0.1, 0.02, p.leg), k = step(0.42, 0.3, y), j = (z > 0.08 ? 3 : 1) + (x < 0 ? 1 : 0); W.set(0, 1 - L); W.set(j, L * (1 - k)); W.set(j + 4, L * k); return W;
}
function horseField() {
  const p = {}, f = (x0, y, z) => {
    const x = abs(x0); let d = ell(x, y, z, 0, 0.8, 0.06, 0.155, 0.185, 0.4); d = U(d, ell(x, y, z, 0, 0.8, -0.25, 0.14, 0.18, 0.17), 0.07); d = U(d, ell(x, y, z, 0.05, 0.84, 0.33, 0.12, 0.165, 0.19), 0.07); d = U(d, ell(x, y, z, 0.06, 0.74, -0.36, 0.075, 0.1, 0.08), 0.05);
    d = U(d, chain(x * 1.45, y, z, [[0, 0.88, -0.3, 0.17], [0, 1.06, -0.46, 0.125], [0, 1.25, -0.57, 0.092]], 0.06), 0.09);
    let h = chain(x * 1.2, y, z, [[0, 1.28, -0.6, 0.084], [0, 1.18, -0.75, 0.066], [0, 1.06, -0.89, 0.05]], 0.03); h = U(h, ell(x, y, z, 0.02, 1.17, -0.64, 0.042, 0.085, 0.075), 0.03); h = U(h, ell(x, y, z, 0, 1.045, -0.9, 0.044, 0.05, 0.05), 0.02); h = X(h, ball(x, y, z, 0.045, 1.06, -0.94, 0.012), 0.012); h = U(h, ball(x, y, z, 0.056, 1.235, -0.685, 0.02), 0.012); d = U(d, h, 0.035); d = U(d, cone(x, y, z, 0.042, 1.34, -0.565, 0.056, 1.44, -0.57, 0.021, 0.004), 0.012);
    const a = chain(x, y, z, [[0.09, 0.74, -0.27, 0.088], [0.088, 0.44, -0.29, 0.043], [0.086, 0.14, -0.275, 0.028], [0.086, 0.06, -0.31, 0.034]], 0.018), b = chain(x, y, z, [[0.1, 0.8, 0.33, 0.13], [0.1, 0.56, 0.25, 0.072], [0.094, 0.37, 0.4, 0.04], [0.09, 0.13, 0.37, 0.03], [0.09, 0.06, 0.335, 0.035]], 0.02), kn = ell(x, y, z, 0.088, 0.43, -0.297, 0.042, 0.055, 0.042); p.leg = min(a, b); d = U(d, U(p.leg, kn, 0.02), 0.045);
    const hoof = max(min(cone(x, y, z, 0.086, 0.07, -0.312, 0.086, 0.0, -0.33, 0.036, 0.054), cone(x, y, z, 0.09, 0.07, 0.334, 0.09, 0.0, 0.315, 0.036, 0.052)), 0.006 - y); p.hoof = hoof; d = min(d, hoof);
    const mw = 0.004 * sin(z * 150 + y * 60), mane = chain(x * 2.3, y, z, [[0, 1.38, -0.58, 0.035], [0, 1.27, -0.45, 0.062], [0, 1.1, -0.33, 0.066], [0, 0.99, -0.2, 0.035]], 0.03) - mw; p.mane = mane; const tail = chain(x, y, z, [[0, 0.92, 0.49, 0.03], [0, 0.78, 0.6, 0.048], [0, 0.52, 0.64, 0.055], [0, 0.26, 0.62, 0.016]], 0.03) - 0.004 * sin(x0 * 210 + y * 20); p.tail = tail; p.body = d; return min(d, mane, tail);
  }; f.p = p; return f;
}
function horseWeights(f, x, y, z) {
  f(x, y, z); const p = f.p, W = new Map(), m = min(p.body, p.mane, p.tail); if (p.tail <= m + 1e-5) return W.set(11, 1); if (p.mane <= m + 1e-5) return W.set(13, 1); if (p.hoof < 0.004) return W.set((z > 0.05 ? 7 : 5) + (x < 0 ? 1 : 0), 0.5).set(14, 0.5);
  const b = z > 0.05, L = step(b ? 0.84 : 0.8, b ? 0.6 : 0.6, y) * step(0.08, 0.01, p.leg), k = b ? step(0.42, 0.33, y) : step(0.48, 0.38, y), j = (b ? 3 : 1) + (x < 0 ? 1 : 0); W.set(0, 1 - L); W.set(j, L * (1 - k)); W.set(j + 4, L * k); return W;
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
  elephant: () => { const f = elephantField(); return [mesh(f, axis(-0.52, 0.52, 0.0225), axis(-0.02, 1.26, 0.0225), axis(-1.24, 0.76, 0.0225)), (x, y, z) => elephantWeights(f, x, y, z)]; },
  horse: () => { const f = horseField(); return [mesh(f, axis(-0.22, 0.22, 0.0165, [[-0.07, 0.07, 0.013]]), axis(-0.02, 1.48, 0.0165), axis(-1, 0.74, 0.0165)), (x, y, z) => horseWeights(f, x, y, z)]; },
  hand: () => [mesh(handField(), axis(-0.075, 0.035, 0.0036), axis(-0.17, 0.045, 0.0038), axis(-0.075, 0.055, 0.0036)), () => new Map([[6, 1]])],
};
const ALL = [['body-m', 'body', {}], ['body-f', 'body', { fem: 1 }], ['body-mc', 'body', { civ: 1 }], ['body-fc', 'body', { fem: 1, civ: 1 }], ['hand', 'hand', {}], ['elephant', 'elephant', {}], ['horse', 'horse', {}]];

if (isMainThread) {
  fs.mkdirSync(OUT, { recursive: true }); const only = process.argv.slice(2), todo = ALL.filter(j => !only.length || only.some(o => j[0].startsWith(o))), t0 = Date.now();
  const next = () => { const j = todo.shift(); if (!j) return; const w = new Worker(fileURLToPath(import.meta.url), { workerData: j }); w.on('error', e => { console.error(j[0], e); process.exitCode = 1; }); w.on('exit', () => { next(); }); };
  for (let i = 0; i < 4; i++) next(); process.once('exit', () => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'));
} else { const [name, kind, o] = workerData, [m, w] = JOBS[kind](o); console.log(save(name, m, w)); }
