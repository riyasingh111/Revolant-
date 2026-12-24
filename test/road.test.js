import test from 'node:test';
import assert from 'node:assert/strict';
import { connect, run } from '../public/src/rooms.js';
import { ROAD, SEATS, seatAt } from '../public/src/road.js';
import { crisp } from '../public/src/voice.js';

run();
class Bot { constructor(j) { this.log = []; this.line = connect({ readyState: 1, send: s => { const m = JSON.parse(s); this.log.push(m); if (m.t === 'cars') this.cars = m.cars; if (m.t === 'snap') this.snap = m; if (m.t === 'welcome') this.id = m.id; } }); this.send({ t: 'join', ...j }); this.w = this.log.find(m => m.t === 'welcome'); } send(m) { this.line.message(JSON.stringify(m)); } at(x, z, yaw = 0) { this.send({ t: 'st', p: [x, 0, z], y: yaw, h: 0, a: 0 }); } }
const wait = async (f, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 20)); } throw new Error('timed out: ' + f); };

test('friends share a car: riders follow it, talk, and take over the wheel', async () => {
  const a = new Bot({ mode: 'create', name: 'Ana', hero: 'vex' }), b = new Bot({ mode: 'join', code: a.w.code, name: 'Bo', hero: 'basalt', crew: 1 }), c = new Bot({ mode: 'join', code: a.w.code, name: 'Cy', hero: 'lumoth' }), car = a.w.cars[3];
  for (const p of [a, b, c]) { p.at(car.x, car.z); p.send({ t: 'car', id: 3 }); }
  assert.equal(a.cars[3].driver, a.id); assert.deepEqual(a.cars[3].riders, [b.id, c.id]);
  a.at(40, 50, 1); b.at(200, 200); const seat = seatAt({ x: 40, z: 50, yaw: 1 }, 0), snap = await wait(() => a.snap?.p.find(p => p[0] === b.id && Math.abs(p[1] - seat.x) < 0.1)); assert.ok(Math.abs(snap[2] - SEATS[0][1]) < 0.01, 'a rider stays on the roof');
  const joke = await wait(() => c.log.find(m => m.t === 'road')); assert.equal(joke.a, a.id); assert.ok([b.id, c.id].includes(joke.b));
  a.send({ t: 'car', id: -1 }); assert.equal(c.cars[3].driver, b.id); assert.deepEqual(c.cars[3].riders, [c.id]); b.line.close(); assert.equal(c.cars[3].driver, c.id); c.line.close(); assert.equal(a.cars[3].driver, 0); a.line.close();
});
test('in versus only your own crew can climb on', () => {
  const a = new Bot({ mode: 'create', versus: true, name: 'A', hero: 'vex', crew: 0 }), b = new Bot({ mode: 'join', code: a.w.code, name: 'B', hero: 'vex', crew: 1 }), car = a.w.cars[5];
  for (const p of [a, b]) { p.at(car.x, car.z); p.send({ t: 'car', id: 5 }); } assert.deepEqual(a.cars[5].riders, []); a.line.close(); b.line.close();
});
test('road jokes are pairs and none repeats', () => { for (const l of ROAD) assert.ok(l.length === 2 && l.every(s => s.length > 3 && s.length < 90)); assert.equal(new Set(ROAD.map(String)).size, ROAD.length); });
test('voice asks for clear speech without breaking the handshake', () => {
  const sdp = 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111 0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:0 PCMU/8000\r\n', out = crisp(sdp);
  assert.match(out, /a=fmtp:111 minptime=10;maxaveragebitrate=64000;useinbandfec=1;usedtx=0;stereo=0\r\n/); assert.equal(out.split('\r\n').length, sdp.split('\r\n').length); assert.match(crisp(sdp.replace(/a=fmtp.*\r\n/, '')), /a=rtpmap:111 opus\/48000\/2\r\na=fmtp:111 max/); assert.equal(crisp('nothing'), 'nothing');
});
test.after(() => setTimeout(() => process.exit(), 50));
