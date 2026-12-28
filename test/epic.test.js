// Mahayuddh in fast forward: five chapters that can be won, alone and together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../public/src/rooms.js';
import { BANNERS, STANDS, HEART, FIELD, DAYS, RINGS } from '../public/src/kuru.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function match(players = 1, hp = 220) {
  const r = new Room('TESTS', 'solo', false, 'epic'), log = [], all = [];
  for (let i = 1; i <= players; i++) { const s = r.rules.spawn(r), p = { id: i, name: 'P' + i, hero: 'vex', ws: { readyState: 1, send: i === 1 ? m => { const o = JSON.parse(m); if (o.t !== 'snap') log.push({ ...o, at_: r.time }); else log.snap = o; } : () => { } }, x: s.x, y: 0, z: s.z, yaw: 0, pitch: 0, a: 0, arms: 0, car: -1, hp, max: hp, kills: 0, deaths: 0, score: 0, crew: 0, shieldUntil: 0, safeUntil: 5, lastHurt: -9, next: 0, hist: [], histT: 0, budget: 4000 }; r.players.set(i, p); all.push(p); }
  return { r, log, all, me: all[0], run: (sec, f) => { for (let i = 0; i < sec * 15; i++) { r.tick(1 / 15); if (f?.()) return true; } return false; } };
}
// Plays like a decent player: goes to the goal, hits what is near, steps out of what is about to land, and gets up again.
function hero(g, p, dps = 95) {
  const r = g.r; let cd = 0, away = null, up = 0; return () => {
    const dt = 1 / 15; if (p.hp <= 0) { if ((up += dt) > 3) { up = 0; const s = r.rules.spawn(r); Object.assign(p, { hp: p.max, x: s.x, z: s.z, safeUntil: r.time + 5 }); } return; }
    if (r.phase !== 'fight') return; const foes = [...r.mobs.values()].filter(m => m.kind !== 'ally'), aims = foes.filter(m => (m.kind === 'upright' && r.rules.guard(r, p, m, 1) > 0) || m.kind === 'overlord' || m.kind === 'palisade'), goal = aims.sort((a, b) => flat(a, p) - flat(b, p))[0]; if (!goal) return;
    for (let m = g.log.at(-1), i = g.log.length - 1; i >= 0 && m.at_ > r.time - 1.2; m = g.log[--i]) if (['slam', 'rain', 'sweep', 'rush'].includes(m?.t) && Math.random() < 0.05) away = r.time + 0.9;
    const near = foes.sort((a, b) => flat(a, p) - flat(b, p))[0], want = away > r.time ? { x: p.x + 9, z: p.z + 9 } : goal, d = Math.hypot(want.x - p.x, want.z - p.z) || 1, stop = goal.kind === 'palisade' ? 0 : 7, to = goal.kind === 'palisade' ? { x: HEART.x + RINGS[goal.ring].R - 8, z: HEART.z } : want, q = Math.hypot(to.x - p.x, to.z - p.z) || 1; if ((goal.kind === 'palisade' ? q : d) > stop + 0.5) { p.x += (to.x - p.x) / q * 11 * dt; p.z += (to.z - p.z) / q * 11 * dt; }
    if ((cd -= dt) < 0) { cd = 0.25; const t = flat(goal, p) < 26 ? goal : near; if (flat(t, p) < 26) r.hitMob(p, t, dps * 0.25, 0, 0, 0); } r.stands.forEach((s, i) => { if (!s.cd && flat(s, p) < 9) r.rules.take(r, p, i); });
  };
}

test('the field: nothing stands on a banner, a stand, the formation or the start', () => { assert.ok(FIELD.buildings.length > 20); for (const b of FIELD.buildings) { for (const o of [...BANNERS, ...STANDS]) assert.ok(flat(o, b) > 12); assert.ok(flat(HEART, b) > 40); } });
test('a day starts with a conch, and whoever does nothing sees the sun go down, not the end of the war', () => {
  const g = match(1, 1e6), r = g.r; assert.equal(r.phase, 'calm'); assert.ok(g.run(14, () => r.phase === 'fight')); assert.ok(g.log.some(m => m.t === 'conch')); g.run(20); assert.ok([...r.mobs.values()].some(m => m.kind === 'ally')); for (const k of ['footman', 'cavalry', 'ivory', 'quiver', 'upright']) assert.ok(g.run(30, () => [...r.mobs.values()].some(m => m.kind === k)), 'no ' + k);
  r.mobs.get([...r.mobs.values()].find(m => m.post === 0).id).hp = 0.01; g.me.x = BANNERS[0].x; g.me.z = BANNERS[0].z; r.hitMob(g.me, [...r.mobs.values()].find(m => m.post === 0), 5, 0, 0, 0); assert.equal(r.banners[0], 0);
  assert.ok(g.run(DAYS[0].sun + 5, () => g.log.some(m => m.t === 'dusk')) || r.day > 0); if (r.day === 0) { assert.ok(g.run(20, () => r.phase === 'fight')); assert.equal(r.banners[0], 0, 'a fallen banner stays down'); assert.equal([...r.mobs.values()].filter(m => m.kind === 'upright').length, r.banners.filter(b => b > 0).length); }
});
for (const n of [1, 3]) test(n + ' player' + (n > 1 ? 's' : '') + ' can win all five chapters, each with its own fight', () => {
  const g = match(n), r = g.r, play = g.all.map(p => hero(g, p)); const ok = g.run(1500, () => { play.forEach(f => f()); return r.phase === 'over'; }); assert.ok(ok, `stuck on day ${r.day + 1}, ${JSON.stringify(r.rules.view(r))}`);
  const wins = g.log.filter(m => m.t === 'dusk' && m.win); assert.deepEqual(wins.map(m => m.d), [0, 1, 2, 3, 4]); for (const t of ['banner', 'ring', 'sweep', 'slam', 'rain', 'astra', 'shikhandi', 'lower', 'lock', 'six', 'curse']) assert.ok(g.log.some(m => m.t === t), 'never saw ' + t); console.log(`${n} player(s): won in ${Math.round(r.time)} s, fell ${g.log.filter(m => m.t === 'down').length} times, days lost ${g.log.filter(m => m.t === 'dusk' && !m.win).length}`);
  assert.ok(g.run(40, () => r.round === 2 && r.phase === 'fight'), 'the next war begins');
});
test('shields turn blows from outside, not from inside, and the drum is safe until both rings break', () => {
  const g = match(1, 1e6), r = g.r; r.day = 2; g.run(14, () => r.phase === 'fight'); const p = g.me, m = [...r.mobs.values()].find(o => o.ring === 0), drum = [...r.mobs.values()].find(o => o.drum); p.x = HEART.x + 60; p.z = HEART.z; assert.ok(r.rules.guard(r, p, m, 100) < 40); p.x = HEART.x + 32; assert.equal(r.rules.guard(r, p, m, 100), 100); assert.equal(r.rules.guard(r, p, drum, 100), 0);
  const before = drum.hp; r.hitMob(p, drum, 100, 0, 0, 0); assert.equal(drum.hp, before); assert.ok(g.log.some(o => o.t === 'clank')); for (const g_ of r.rings) g_.broken = true; r.hitMob(p, drum, 100, 0, 0, 0); assert.ok(drum.hp < before);
});
test('there is a gap in each ring wide enough to walk through', () => { const g = match(1, 1e6), r = g.r; r.day = 2; g.run(14, () => r.phase === 'fight'); for (const i of [0, 1, 2]) { const a = [...r.mobs.values()].filter(m => m.ring === i).map(m => Math.atan2(m.z - HEART.z, m.x - HEART.x)).sort((x, y) => x - y), R = flat([...r.mobs.values()].find(m => m.ring === i), HEART); let gap = 0; a.forEach((v, k) => { gap = Math.max(gap, ((a[(k + 1) % a.length] - v) % 6.2832 + 6.2832) % 6.2832); }); assert.ok(gap * R > 8, 'gap ' + gap * R); } });
test('every astra does what it says, once, and then rests', () => {
  for (const [i, s] of STANDS.entries()) { const g = match(1), r = g.r, p = g.me; g.run(20, () => r.phase === 'fight'); g.run(6); Object.assign(p, { x: s.x, z: s.z, hp: 60 }); const foe = [...r.mobs.values()].find(m => m.kind === 'footman') || [...r.mobs.values()].find(m => m.kind === 'upright'); foe.x = s.x + 8; foe.z = s.z; foe.hp = foe.max = 900; r.rules.take(r, p, i); assert.ok(r.stands[i].cd > 20); const n = g.log.filter(m => m.t === 'astra').length; r.rules.take(r, p, i); assert.equal(g.log.filter(m => m.t === 'astra').length, n); if (s.k === 'water') assert.ok(p.hp > 150); else { g.run(2.5); assert.ok(foe.hp < 900, s.k + ' did nothing'); } }
});
test('the general can only be hurt badly after he swings, and jumping clears his sweep', () => {
  const g = match(1, 1e6), r = g.r; r.day = 4; g.run(14, () => r.phase === 'fight'); const m = [...r.mobs.values()].find(o => o.kind === 'overlord'); m.open = 0; assert.ok(r.rules.guard(r, g.me, m, 100) < 50); m.open = 1; assert.ok(r.rules.guard(r, g.me, m, 100) > 100);
  Object.assign(g.me, { x: m.x + 5, z: m.z }); let seen = 0; g.run(120, () => { g.me.x = m.x + 5; g.me.z = m.z; if (g.log.some(o => o.t === 'sweep')) seen = 1; return seen; }); assert.ok(seen); for (const o of [...r.mobs.values()]) if (o !== m) r.mobs.delete(o.id); g.me.y = 2; const hp = g.me.hp = 1e6; g.run(1.25, () => { for (const o of [...r.mobs.values()]) if (o !== m) r.mobs.delete(o.id); }); assert.ok(g.me.hp >= hp - 1);
});
test('four chariots wait at the camp', () => { const r = match().r; assert.equal(r.cars.length, 4); for (const c of r.cars) assert.ok(c.k === 'rath' && c.z > 90 && !c.driver); });
test('the ring shuts behind whoever walks in, and opens again', () => {
  const g = match(1, 1e6), r = g.r; r.day = 2; g.run(14, () => r.phase === 'fight'); const p = g.me, widest = () => { const a = [...r.mobs.values()].filter(m => m.ring === 0).map(m => Math.atan2(m.z - HEART.z, m.x - HEART.x)).sort((x, y) => x - y); return Math.max(...a.map((v, k) => ((a[(k + 1) % a.length] - v) % 6.2832 + 6.2832) % 6.2832)); }; const before = widest();
  p.x = HEART.x + 33; p.z = HEART.z; g.run(3); assert.ok(g.log.some(m => m.t === 'lock' && m.i === 0)); assert.ok(widest() < before * 0.45, 'still open'); g.run(14, () => widest() > before * 0.9); assert.ok(widest() > before * 0.9, 'never opened again');
});
test('Bhishma barely feels a blow until Shikhandi stands before him', () => {
  const g = match(1, 1e6), r = g.r; r.day = 1; g.run(14, () => r.phase === 'fight'); const b = [...r.mobs.values()].find(m => m.kind === 'overlord'); assert.ok(r.rules.guard(r, g.me, b, 100) < 20); assert.ok(g.run(60, () => g.log.some(m => m.t === 'lower')), 'Shikhandi never arrived'); assert.ok(r.rules.guard(r, g.me, b, 100) > 100);
});
