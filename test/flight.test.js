// Star Battle must be flyable by somebody who has only a keyboard, only a mouse that cannot be held, or only a thumb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from 'three';
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s,c,n){return n(s.startsWith('three/addons/')?s.replace('three/addons/','three/examples/jsm/'):s,c)}"));
const { Space } = await import('../public/src/space.js');

const craft = o => Object.assign(Object.create(Space.prototype), { me: { cy: 0, pitch: 0, pos: new THREE.Vector3(), cd: { q: 0 }, ult: 0 }, S: {}, keys: new Set(), pad: { x: 0, y: 0 }, mouse: { at: null }, touch: () => false, mobs: new Map(), rings: [], gate: null, lock: null, keyT: -9, kx: 0, ky: 0, turned: 1, boosted: 1, shots: 9, seeked: true }, o);
const hold = (s, sec = 1) => { for (let i = 0; i < sec * 30; i++) s.steer(1 / 30, i / 30); return s.me; };

test('the letter and arrow keys turn the ship', () => {
  assert.ok(hold(craft({ keys: new Set(['KeyD']) })).cy < -1); assert.ok(hold(craft({ keys: new Set(['KeyA']) })).cy > 1);
  assert.ok(hold(craft({ keys: new Set(['ArrowRight']) })).cy < -1); assert.ok(hold(craft({ keys: new Set(['ArrowUp']) })).pitch > 0.6);
});
test('the thumb stick turns the ship', () => {
  const T = { touch: () => true }; assert.ok(hold(craft({ ...T, pad: { x: 1, y: 0 } })).cy < -1); assert.ok(hold(craft({ ...T, pad: { x: 0, y: -1 } })).pitch > 0.6, 'pushed up, it climbs');
});
test('a mouse the browser will not hold steers by where it points, and rests in the middle', () => {
  assert.ok(hold(craft({ mouse: { at: [0.7, 0] } })).cy < -0.8); assert.equal(hold(craft({ mouse: { at: [0.05, 0.05] } })).cy, 0);
});
test('nothing turns while the menu is open', () => { const m = hold(craft({ S: { menu: true }, keys: new Set(['KeyD']), mouse: { at: [1, 1] } })); assert.equal(m.cy, 0); assert.equal(m.pitch, 0); });
test('there is always a line that says which way to go', () => {
  const f = new THREE.Vector3(0, 0, -1), r = new THREE.Vector3(1, 0, 0), foe = (x, y, z) => new Map([[1, { id: 1, pos: new THREE.Vector3(x, y, z), rad: 3 }]]), say = o => craft(o).tell(0, f, r);
  assert.match(say({ turned: 0 }), /A and D/); assert.match(say({ mobs: foe(80, 0, 0) }), /Turn right/); assert.match(say({ mobs: foe(-80, 0, 0) }), /Turn left/); assert.match(say({ mobs: foe(0, 80, 0) }), /Steer up/);
  assert.match(say({ mobs: foe(5, 0, 90) }), /behind you/); assert.match(say({ mobs: foe(0, 0, -90), shots: 0 }), /fire/); assert.match(say({ gate: { root: { position: new THREE.Vector3(0, 0, -300) } } }), /gate, 300 m/);
});
