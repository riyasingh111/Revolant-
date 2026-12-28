// The way there, along real streets and up the right wall. Plain numbers, so the tests can walk it too.
import { PITCH } from './shared.js';

const line = v => Math.round(v / PITCH) * PITCH, off = v => Math.abs(v - line(v)), len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - p[i].x, q.z - p[i].z), 0);
// The building whose roof you have to stand on, if there is one.
export const under = (city, T) => (T.y > 6 && city.buildings.filter(b => Math.abs(b.x - T.x) < b.hx && Math.abs(b.z - T.z) < b.hz && b.h <= T.y + 1).sort((a, b) => b.h - a.h)[0]) || null;
// Where a building can be climbed: the middle of each side that faces a street.
// If a parked car is in the way, a little further along the wall.
export const doors = (b, city) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => {
  const spot = k => ({ x: b.x + x * (b.hx + 0.9) + (x ? 0 : k), z: b.z + z * (b.hz + 0.9) + (z ? 0 : k), nx: x, nz: z }), room = (x ? b.hz : b.hx) - 1, free = d => !(city.parked || []).some(c => (x ? Math.abs(c.z - d.z) < c.hz + 0.8 && Math.abs(c.x - line(d.x)) < 9 && Math.abs(c.x - d.x) < 16 : Math.abs(c.x - d.x) < c.hx + 0.8 && Math.abs(c.z - line(d.z)) < 9 && Math.abs(c.z - d.z) < 16));
  return [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12, 14, -14].filter(k => Math.abs(k) <= room).map(spot).find(free) || spot(0);
}).filter(d => (d.nx ? off(d.x) : off(d.z)) < 15);

// Streets run along every multiple of PITCH. From one point to another without cutting a corner.
export function street(a, b, exit) {
  const starts = [['x', off(a.x)], ['z', off(a.z)]].sort((p, q) => p[1] - q[1]), from = starts.filter((s, i) => !i || s[1] < 9).map(s => s[0]), ends = exit ? [exit] : [['x', off(b.x)], ['z', off(b.z)]].sort((p, q) => p[1] - q[1]).filter((s, i) => !i || s[1] < 9).map(s => s[0]); let best = null, L = 1e9;
  for (const s of from) for (const e of ends) {
    const A = s === 'x' ? { x: line(a.x), z: a.z } : { x: a.x, z: line(a.z) }, B = e === 'x' ? { x: line(b.x), z: b.z } : { x: b.x, z: line(b.z) }, tries = [];
    if (s === e && A[s] === B[s]) tries.push([]); else if (s !== e) tries.push([s === 'x' ? { x: A.x, z: B.z } : { x: B.x, z: A.z }]);
    else for (let k = -4; k <= 4; k++) tries.push(s === 'x' ? [{ x: A.x, z: k * PITCH }, { x: B.x, z: k * PITCH }] : [{ x: k * PITCH, z: A.z }, { x: k * PITCH, z: B.z }]);
    for (const mid of tries) { const p = [{ x: a.x, z: a.z }, A, ...mid, B, { x: b.x, z: b.z }], l = len(p); if (l < L) { L = l; best = p; } }
  }
  return best.filter((p, i) => !i || Math.hypot(p.x - best[i - 1].x, p.z - best[i - 1].z) > 0.5);
}
// The middle of the nearest road, looking along it towards q.
export function onRoad(p, q) { const x = off(p.x) < off(p.z), at = x ? { x: line(p.x), z: p.z } : { x: p.x, z: line(p.z) }; return { ...at, yaw: x ? (q && q.z > p.z ? Math.PI : 0) : q && q.x > p.x ? -Math.PI / 2 : Math.PI / 2 }; }
// Nothing solid between two points on the ground.
export function clear(city, a, b, w = 0.42) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.8); for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; for (const o of city.near(x, z)) if (Math.abs(x - o.x) < o.hx + w && Math.abs(z - o.z) < o.hz + w) return false; } return true; }
// The way as you would walk it: straight on to the furthest corner you can already see.
const ahead = (city, p, w) => { for (let k = p.length - 1; k > 1; k--) if (Math.hypot(p[k].x - p[0].x, p[k].z - p[0].z) < 90 && clear(city, p[0], p[k], w)) return [p[0], ...p.slice(k)];
  // A parked car between you and the road: round it.
  if (p.length > 2 && !clear(city, p[0], p[1], w)) for (const s of [2, 4, 6, 8, 10, 13, 16]) for (const g of [s, -s]) for (const out of [1, 0.55, 0]) { const x = Math.abs(p[1].x - p[0].x) > Math.abs(p[1].z - p[0].z), q = x ? { x: p[0].x + (p[1].x - p[0].x) * out, z: p[1].z + g } : { x: p[1].x + g, z: p[0].z + (p[1].z - p[0].z) * out }; if (clear(city, p[0], q, w)) return [p[0], q, ...(clear(city, q, p[2], w) ? p.slice(2) : p.slice(1))]; }
  return p;
};
// Points with a height. wall: the side you climb. air: you are already up, so it goes straight there.
export function route(city, me, T, w) { // w: half as wide as you are, for a car
  let b = under(city, T); const flat = Math.hypot(T.x - me.x, T.z - me.z), high = me.y > 6;
  if (b && Math.abs(me.x - b.x) < b.hx + 0.5 && Math.abs(me.z - b.z) < b.hz + 0.5 && me.y > b.h - 1) return { b, there: true, pts: [] };
  // A stepped tower: first the wide part, then the narrow one that stands on its roof.
  const base = b?.crown && city.buildings.find(o => !o.crown && o.x === b.x && o.z === b.z);
  if (base) { if (me.y > base.h - 1 && Math.abs(me.x - b.x) < base.hx + 0.5 && Math.abs(me.z - b.z) < base.hz + 0.5) {
    const x = Math.abs(me.x - b.x) - b.hx > Math.abs(me.z - b.z) - b.hz, s = Math.sign(x ? me.x - b.x : me.z - b.z) || 1, d = x ? { x: b.x + s * (b.hx + 0.5), z: Math.max(b.z - b.hz + 0.6, Math.min(b.z + b.hz - 0.6, me.z)), nx: s, nz: 0 } : { x: Math.max(b.x - b.hx + 0.6, Math.min(b.x + b.hx - 0.6, me.x)), z: b.z + s * (b.hz + 0.5), nx: 0, nz: s };
    return { b, wall: d, near: true, on: true, walk: Math.hypot(d.x - me.x, d.z - me.z), pts: [{ x: me.x, y: me.y, z: me.z }, { x: d.x, y: me.y, z: d.z }, { x: d.x, y: b.h + 1, z: d.z, up: 1 }] };
  } b = base; }
  if (b) {
    const all = doors(b, city), out = d => (d.nx ? (me.x - d.x) * d.nx : (me.z - d.z) * d.nz), over = d => Math.max(0, d.nx ? Math.abs(me.z - b.z) - b.hz : Math.abs(me.x - b.x) - b.hx), near = all.filter(d => out(d) > -0.7 && out(d) < 8 && over(d) < 8 && (out(d) < 2 || clear(city, me, { x: d.nx ? d.x + d.nx * 0.2 : Math.max(b.x - b.hx + 1, Math.min(b.x + b.hx - 1, me.x)), z: d.nz ? d.z + d.nz * 0.2 : Math.max(b.z - b.hz + 1, Math.min(b.z + b.hz - 1, me.z)) }))).sort((p, q) => over(p) * 2 + out(p) - over(q) * 2 - out(q))[0]; // only a side you stand in front of
    if (!high || near) {
      let best = null; for (const d of near ? [near] : all) { const q = near ? { ...d, ...(d.nx ? { z: Math.max(b.z - b.hz + 1, Math.min(b.z + b.hz - 1, me.z)) } : { x: Math.max(b.x - b.hx + 1, Math.min(b.x + b.hx - 1, me.x)) }) } : d, p = near ? [{ x: me.x, z: me.z }, q] : ahead(city, street(me, q, d.nx ? 'x' : 'z')), l = len(p); if (!best || l < best.l) best = { d: q, p, l }; }
      if (best) { const y = near ? Math.max(0, me.y) : 0, pts = best.p.map(p => ({ x: p.x, y: 0, z: p.z })); if (near && y > 1) pts.splice(0, 9, { x: best.d.x, y, z: best.d.z }); pts.push({ x: best.d.x, y: b.h + 1, z: best.d.z, up: 1 }); return { b, wall: best.d, near: !!near, on: !!near && over(near) < 0.1 && out(near) < 3, pts, walk: best.l }; }
    }
  }
  if (high || (T.y > 6 && !b && flat < 8)) { const pts = [], n = 12; for (let i = 0; i <= n; i++) { const k = i / n; pts.push({ x: me.x + (T.x - me.x) * k, y: me.y + 1 + (T.y - me.y - 1) * k + Math.sin(k * Math.PI) * Math.min(12, flat * 0.16), z: me.z + (T.z - me.z) * k, air: 1 }); } return { b, air: true, pts, walk: flat }; }
  const p = flat < 26 && (off(me.x) < 9 && off(T.x) < 9 && line(me.x) === line(T.x) || off(me.z) < 9 && off(T.z) < 9 && line(me.z) === line(T.z)) ? [{ x: me.x, z: me.z }, { x: T.x, z: T.z }] : ahead(city, street(me, T), w), pts = p.map(q => ({ x: q.x, y: 0, z: q.z })); if (T.y > 6) pts.push({ x: T.x, y: T.y - 1, z: T.z, up: 1 }); return { b: null, pts, walk: len(p) };
}
