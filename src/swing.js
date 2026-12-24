// Swinging on a line. Plain numbers only, so it can be tested without a browser.
import { rayCity, groundAt } from './shared.js';

// The best wall to hook: ahead, above, and in plain sight. sky: true when a second city hangs overhead to hook instead.
export function findAnchor(city, p, f, sky) {
  const eye = { x: p.x, y: p.y + 1.6, z: p.z }, ax = p.x + f.x * 17, az = p.z + f.z * 17, list = [];
  for (const b of city.buildings) {
    if (Math.abs(b.x - ax) > b.hx + 34 || Math.abs(b.z - az) > b.hz + 34) continue;
    const x = Math.max(b.x - b.hx, Math.min(b.x + b.hx, ax)), z = Math.max(b.z - b.hz, Math.min(b.z + b.hz, az)), y = Math.min(b.h, p.y + 24);
    if (y < p.y + 8 || (x - p.x) * f.x + (z - p.z) * f.z < 2) continue;
    list.push({ x, y, z, s: Math.hypot(x - ax, z - az) + (p.y + 24 - y) * 0.8 });
  }
  list.sort((a, b) => a.s - b.s);
  for (const a of list.slice(0, 8)) {
    const dx = a.x - eye.x, dy = a.y - eye.y, dz = a.z - eye.z, L = Math.hypot(dx, dy, dz);
    if (rayCity(city, eye, { x: dx / L, y: dy / L, z: dz / L }, L) > L - 1.2) return { x: a.x, y: a.y, z: a.z };
  }
  return sky ? { x: p.x + f.x * 15, y: p.y + 25, z: p.z + f.z * 15, sky: true } : null;
}

export function hook(city, p, a) {
  const d = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
  return { ...a, len: d, want: Math.max(7, Math.min(d, a.y - groundAt(city, p.x, p.z, p.y) - 3.5)), t: 0 };
}

// One step on the line. Changes v; returns true when it is time to let go. steer: wanted direction (x, z), may be zero.
export function swingStep(line, p, v, steer, dt) {
  line.t += dt; line.len += Math.max(-16 * dt, Math.min(0, line.want - line.len));
  v.y -= 26 * dt; v.x += steer.x * 15 * dt; v.z += steer.z * 15 * dt;
  const rx = p.x - line.x, ry = p.y - line.y, rz = p.z - line.z, d = Math.hypot(rx, ry, rz) || 1, nx = rx / d, ny = ry / d, nz = rz / d;
  if (d > line.len) {
    const out = v.x * nx + v.y * ny + v.z * nz, pull = Math.min(18, (d - line.len) * 7);
    if (out > -pull) { const k = out + pull; v.x -= nx * k; v.y -= ny * k; v.z -= nz * k; }
  }
  const s = Math.hypot(v.x, v.y, v.z); if (s > 44) { v.x *= 44 / s; v.y *= 44 / s; v.z *= 44 / s; }
  const past = rx * v.x + rz * v.z > 0; // moving away from the point under the hook
  return line.t > 4 || (line.t > 0.35 && past && v.y > 0 && ny > -0.72);
}

// Letting go on the way up gives a push forward.
export function letGo(v) { const h = Math.hypot(v.x, v.z) || 1, k = Math.min(1.16, 38 / h); if (k > 1) { v.x *= k; v.z *= k; } if (v.y > -2) v.y = Math.min(21, v.y + 7); }
