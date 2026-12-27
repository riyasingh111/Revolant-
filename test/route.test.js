import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCity, indexCity, collide, streetSpot } from '../public/src/shared.js';
import { route, under } from '../public/src/route.js';

const city = indexCity(makeCity()), roofs = city.buildings;
// Walks like a player: always towards the next arrow, with the way drawn again every few steps.
const walk = (from, T) => {
  const p = { x: from.x, y: 0, z: from.z }; let w = route(city, p, T), first = w.walk;
  for (let n = 0; n < 4000; n++) {
    if (n % 5 === 0) w = route(city, p, T); if (w.wall && Math.hypot(w.wall.x - p.x, w.wall.z - p.z) < 1.2) return { w, p, n, first };
    const q = w.pts.slice(1).find(q => !q.up && Math.hypot(q.x - p.x, q.z - p.z) > 0.8) || w.pts.at(-1), d = Math.hypot(q.x - p.x, q.z - p.z) || 1; p.x += (q.x - p.x) / d * 0.35; p.z += (q.z - p.z) / d * 0.35; collide(city, p, 0.45);
  } return { w, p, stuck: true };
};
test('the arrows reach every roof you can be sent to, without running into a wall', () => {
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; assert.ok(roofs.length > 20);
  for (const b of roofs) for (let i = 0; i < 2; i++) {
    const s = streetSpot(r), e = [0, 9.6, -9.6][Math.floor(r() * 3)], from = s.x % 60 ? { x: s.x, y: 0, z: s.z + e } : { x: s.x + e, y: 0, z: s.z }; collide(city, from, 0.45); const T = { x: b.x, y: b.h, z: b.z }; assert.equal(under(city, T), b); const base = city.buildings.find(o => !o.crown && o.x === b.x && o.z === b.z); const { w, p, n, first, stuck } = walk(from, T); assert.ok(!stuck, 'stuck on the way'); assert.ok(w.wall, 'a wall to climb'); assert.ok(n * 0.35 < first * 1.25 + 15, 'no going back and forth');
    assert.ok(Math.abs(p.x - w.wall.x) < 1.5 && Math.abs(p.z - w.wall.z) < 1.5, 'ends at the wall'); assert.ok(w.pts.at(-1).up && w.pts.at(-1).y >= base.h); if (b.crown) { const up = route(city, { x: w.wall.x - w.wall.nx * 1.5, y: base.h, z: w.wall.z - w.wall.nz * 1.5 }, T); assert.ok(up.on && up.b === b && up.pts.at(-1).y > b.h, 'then the narrow part'); }
  }
});
test('on the roof the arrows are finished', () => { const b = roofs[0]; assert.equal(route(city, { x: b.x, y: b.h, z: b.z }, { x: b.x, y: b.h, z: b.z }).there, true); });
test('beside a building the arrows never lead through it', () => {
  for (const b of roofs.filter(b => !b.crown)) for (let a = 0; a < 24; a++) for (const r of [1, 3, 6]) {
    const p = { x: b.x + Math.max(-b.hx - r, Math.min(b.hx + r, Math.cos(a / 24 * 6.283) * 40)), y: 0, z: b.z + Math.max(-b.hz - r, Math.min(b.hz + r, Math.sin(a / 24 * 6.283) * 40)) }; if (collide(city, { ...p }, 0.45)) continue;
    const w = route(city, p, { x: b.x, y: b.h, z: b.z }); if (!w.near) continue; for (let k = 0; k <= 20; k++) { const x = p.x + (w.wall.x - p.x) * k / 20, z = p.z + (w.wall.z - p.z) * k / 20; assert.ok(Math.abs(x - b.x) > b.hx - 0.01 || Math.abs(z - b.z) > b.hz - 0.01, 'through the wall'); }
  }
});
test('the climbing job always has a wall you can walk to', () => { const high = city.buildings.filter(b => b.h > 58 && !b.crown); assert.ok(high.length > 5); for (const b of high) assert.ok(route(city, { x: 0, y: 0, z: 30 }, { x: b.x, y: b.h, z: b.z }).wall); });
