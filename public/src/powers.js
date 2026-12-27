// Every power has one function for its look. When `mine` is true it also deals damage,
// so other players see the same effect without counting it twice.
import * as THREE from 'three';
import { rayCity } from './shared.js';
import { glowMat, shell, col } from './fx.js';

const v3 = a => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));
const rand = (r, p, y = 0) => { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r; return new THREE.Vector3(p.x + Math.cos(a) * q, p.y + y, p.z + Math.sin(a) * q); };

export function makePowers({ fx, snd, city, area: spread, segment: cut, nearTargets, nextTarget, hear }) {
  const shake = (p, k) => { fx.shake = Math.max(fx.shake, k * hear(p)); };
  const make = (area, segment) => ({
    // Tidewire
    undertow(o, d, mine, c) {
      snd.play('water', hear(o));
      for (let i = 0; i < 90; i++) { const p = rand(10, o, Math.random() * 1.5); fx.spark(p.x, p.y, p.z, (o.x - p.x) * 2.6, 2.5, (o.z - p.z) * 2.6, c, 0.4, 0.6); }
      for (let i = 0; i < 3; i++) fx.mesh('ring', glowMat(col(c, 1.5)), 0.5 + i * 0.12, (m, k) => { m.position.set(o.x, o.y + 0.15 + i * 0.3, o.z); m.scale.setScalar(Math.max(0.1, 10 * (1 - k))); m.material.opacity = k; });
      fx.light(o, c, 90, 0.5);
      if (mine) area(o, 10, 32, t => [(o.x - t.x) * 2.6, 5, (o.z - t.z) * 2.6]);
    },
    slipstream(o, d, mine, c) { snd.play('whoosh', hear(o)); for (let i = 0; i < 70; i++) { const k = Math.random() * 14; fx.spark(o.x + d.x * k, o.y + 0.5 + Math.random() * 1.2 + d.y * k, o.z + d.z * k, (Math.random() - 0.5) * 4, 1.5, (Math.random() - 0.5) * 4, c, 0.35, 0.6, 4); } },
    maelstrom(o, d, mine, c) {
      snd.play('ult', hear(o)); shake(o, 0.8); let tick = 0;
      for (let i = 0; i < 5; i++) fx.mesh('ring', glowMat(col(i % 2 ? '#d8f3f0' : c, 1.2)), 5, (m, k) => { m.position.set(o.x, o.y + 0.3 + i * 1.5, o.z); m.scale.setScalar((3 + i * 1.9) * Math.min(1, k * 12) * Math.min(1, (1 - k) * 8) + 0.01); m.rotation.set(Math.sin(k * 40 + i) * 0.12, k * 60, 0); m.material.opacity = 0.7; });
      fx.add(5, (m, k, dt) => {
        for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, h = Math.random() * 8, r = 2.5 + h * 1.1; fx.spark(o.x + Math.cos(a) * r, o.y + h, o.z + Math.sin(a) * r, -Math.sin(a) * 17 - Math.cos(a) * 3, 2, Math.cos(a) * 17 - Math.sin(a) * 3, i % 3 ? c : '#ffffff', 0.42, 0.55); }
        if (mine && (tick -= dt) < 0) { tick = 0.4; area(o, 11, 24, t => [(o.x - t.x) * 1.7, 3, (o.z - t.z) * 1.7]); }
      });
    },
    // Cinderjack
    comet(o, d, mine, c) {
      snd.play('whoosh', hear(o)); const p = v3(o), reach = rayCity(city, o, d, 90); let gone = 0;
      const m = fx.mesh('rock', new THREE.MeshBasicMaterial({ color: col(c, 2.6) }), 2.5, (m, k, dt) => {
        const s = 52 * dt; gone += s; p.addScaledVector(d, s); m.position.copy(p); m.rotation.x += dt * 9; m.scale.setScalar(0.42);
        for (let i = 0; i < 3; i++) fx.spark(p.x, p.y, p.z, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, i ? c : '#ffd27a', 0.5, 0.45);
        if (gone < reach && k < 1 && !nearTargets(p, 1.1)) return false;
        fx.boom(p, 5, c); snd.play('boom', hear(p)); shake(p, 0.6);
        if (mine) area(p, 5.5, 58, t => [(t.x - p.x) * 3, 7, (t.z - p.z) * 3]);
        return true;
      });
      m.position.copy(p);
    },
    leap(o, d, mine, c) { snd.play('boom', hear(o) * 0.6); fx.ring(o, 4, c); fx.burst(o, c, 40, 8, 0.4, 0.7); fx.light(o, c, 90); },
    slam(o, d, mine, c) { snd.play('boom', hear(o)); fx.boom(v3(o), 5.5, c); fx.ring(o, 9, '#ffd27a', 0.6); shake(o, 0.9); for (let i = 0; i < 8; i++) fx.spike(rand(5, o), 1 + Math.random(), 0.5, 0.9); if (mine) area(o, 7.5, 48, t => [(t.x - o.x) * 2.5, 10, (t.z - o.z) * 2.5]); },
    furnace(o, d, mine, c) {
      snd.play('ult', hear(o)); fx.warn(o, 13, 1.2);
      for (let i = 0; i < 15; i++) fx.after(0.6 + i * 0.2, () => {
        const t = i % 3 === 1 && nextTarget(o, 15, new Set()), e = t ? rand(2.5, new THREE.Vector3(t.x, o.y, t.z)) : rand(12, o), s = e.clone().add(new THREE.Vector3(-14, 46, 9));
        fx.mesh('rock', new THREE.MeshBasicMaterial({ color: col(c, 2.4) }), 0.55, (m, k) => { m.position.lerpVectors(s, e, k); m.scale.setScalar(0.8); const p = m.position; for (let j = 0; j < 3; j++) fx.spark(p.x, p.y, p.z, 0, 1, 0, j ? c : '#ffe0a0', 0.8, 0.5); });
        fx.after(0.55, () => { fx.boom(e, 4.2, c); snd.play('boom', hear(e) * 0.7); shake(e, 0.5); if (mine) area(e, 5, 50, t => [(t.x - e.x) * 2, 8, (t.z - e.z) * 2]); });
      });
    },
    // Lumoth: d is the point the swarm flies to
    swarm(o, d, mine, c, targets = []) {
      snd.play('chime', hear(o));
      for (let i = 0; i < 6; i++) {
        const t = targets[i % (targets.length || 1)], s = v3(o), bend = new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9), e = v3(d);
        fx.mesh('wing', new THREE.MeshBasicMaterial({ color: col(c, 2.2) }), 0.55 + i * 0.09, (m, k) => {
          if (t) e.set(t.x, t.y + t.h * 0.55, t.z);
          m.position.lerpVectors(s, e, k * k).addScaledVector(bend, Math.sin(k * Math.PI)); m.rotation.set(k * 14, k * 20 + i, 0); m.scale.set(1.3 + Math.sin(k * 60), 1, 1);
          fx.spark(m.position.x, m.position.y, m.position.z, 0, 0.4, 0, c, 0.28, 0.4);
        });
        fx.after(0.55 + i * 0.09, () => { fx.burst(e, c, 12, 5, 0.25, 0.4, 0); if (mine && t) area(e, 1.8, 22, () => [0, 2, 0]); });
      }
    },
    wings(o, d, mine, c) { snd.play('chime', hear(o)); fx.burst(v3(o), c, 50, 6, 0.3, 0.9, -1); },
    whitenight(o, d, mine, c) {
      snd.play('ult', hear(o)); const p = v3(o); p.y += 1.2;
      fx.add(0.55, (m, k) => { for (let i = 0; i < 8; i++) { const q = rand(12, p, (Math.random() - 0.3) * 6), w = 3.4; fx.spark(q.x, q.y, q.z, (p.x - q.x) * w, (p.y - q.y) * w, (p.z - q.z) * w, c, 0.35, 0.35); } }, () => {
        fx.mesh('ball', shell(col('#fff3cf', 1.7), 0.8), 0.8, (m, k) => { m.position.copy(p); m.scale.setScalar(21 * Math.sqrt(k) + 0.1); m.material.opacity = 0.75 * (1 - k) ** 2; });
        for (let i = 0; i < 3; i++) fx.ring(o, 18 + i * 4, c, 0.7 + i * 0.2);
        fx.burst(p, c, 220, 24, 0.5, 1.4, 1); fx.light(p, c, 260, 0.9); shake(o, 1.2);
        if (mine) area(o, 21, 150, t => [(t.x - o.x) * 1.2, 9, (t.z - o.z) * 1.2]);
      });
    },
    // Basalt
    faultline(o, d, mine) {
      const f = new THREE.Vector3(d.x, 0, d.z).normalize();
      for (let i = 0; i < 11; i++) fx.after(i * 0.045, () => {
        const p = v3(o).addScaledVector(f, 2 + i * 2); for (let j = -1; j < 2; j++) fx.spike(new THREE.Vector3(p.x - f.z * j * 1.1, p.y, p.z + f.x * j * 1.1), 1.6 + Math.random() * 1.6 - Math.abs(j) * 0.5, 0.55);
        if (i % 3 === 0) { snd.play('stone', hear(p) * 0.7); shake(p, 0.4); }
        if (mine) area(p, 2.7, 21, () => [f.x * 5, 9, f.z * 5]);
      });
    },
    bulwark(o, d, mine, c) { snd.play('stone', hear(o)); fx.ring(o, 3, c); },
    upheaval(o, d, mine, c) {
      snd.play('ult', hear(o)); snd.play('stone', hear(o)); shake(o, 1.3);
      for (let r = 1; r < 6; r++) fx.after(r * 0.09, () => { const n = r * 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r; fx.spike(new THREE.Vector3(o.x + Math.cos(a) * r * 3.2, o.y, o.z + Math.sin(a) * r * 3.2), 2 + r * 0.7 * Math.random() + r * 0.3, 0.8, 1.6); } });
      fx.ring(o, 20, c, 0.8); fx.light(o, c, 200, 0.7);
      fx.warn(o, 18, 0.5); if (mine) fx.after(0.5, () => area(o, 18, 135, t => [(t.x - o.x) * 0.8, 17, (t.z - o.z) * 0.8])); // the stones need a moment, and so do you
    },
    // Echo Vex: d is where the blink ends
    afterimage(o, d, mine, c) {
      snd.play('slash', hear(o)); snd.play('tick', hear(o)); const a = v3(o), b = v3(d); a.y += 1.1; b.y += 1.1;
      fx.beam(a, b, c, 0.22, 0.35); fx.beam(a, b, '#ffffff', 0.05, 0.5);
      for (let i = 0; i < 60; i++) { const k = Math.random(); fx.spark(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + (Math.random() - 0.5) * 1.4, a.z + (b.z - a.z) * k, 0, 0.6, 0, c, 0.25, 0.8); }
      if (mine) segment(a, b, 2.2, 52);
    },
    rewind(o, d, mine, c) { snd.play('tick', hear(o)); const p = v3(o); p.y += 1; for (let i = 0; i < 3; i++) fx.mesh('ring', glowMat(col(c, 1.6)), 0.6, (m, k) => { m.position.copy(p); m.rotation.set(i * 1.05, k * -5, i); m.scale.setScalar(2.2 * (1 - k) + 0.05); m.material.opacity = 1 - k * 0.5; }); fx.burst(v3(d), c, 40, 4, 0.3, 0.8, -2); },
    stasis(o, d, mine, c) {
      snd.play('ult', hear(o)); shake(o, 0.5); const p = v3(o);
      fx.mesh('ball', shell(c, 0.1), 5, (m, k) => { m.position.copy(p); m.scale.setScalar(18 * Math.min(1, k * 14) + 0.1); m.material.opacity = 0.1 * Math.min(1, (1 - k) * 6); });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fx.mesh('cyl', glowMat(col(c, 1.5)), 5, (m, k) => { const b = a + Math.floor(k * 10) * 0.52; m.position.set(p.x + Math.cos(b) * 17, p.y + 0.15, p.z + Math.sin(b) * 17); m.rotation.set(Math.PI / 2, 0, b + Math.PI / 2, 'XYZ'); m.scale.set(0.12, i % 3 ? 1.5 : 3.4, 0.12); m.material.opacity = Math.min(1, (1 - k) * 5); }); }
      fx.add(5, () => { const q = rand(17, p, Math.random() * 6); fx.spark(q.x, q.y, q.z, 0, 0, 0, c, 0.22, 1.3); });
      if (mine) area(o, 18, 60, () => [0, 0, 0]);
    },
    // Galewright
    lantern(o, d, mine, c) {
      snd.play('zap', hear(o)); let from = v3(o), aim = v3(d), used = new Set();
      for (let i = 0; i < 5; i++) {
        const t = nextTarget(i ? from : aim, i ? 14 : 5, used); if (!t && i) break;
        const to = t ? new THREE.Vector3(t.x, t.y + t.h * 0.6, t.z) : aim; const a = from.clone();
        fx.after(i * 0.07, () => { fx.bolt(a, to, c); fx.burst(to, c, 14, 7, 0.3, 0.4); fx.light(to, c, 70, 0.15); });
        if (!t) break; used.add(t.id); if (mine) area(new THREE.Vector3(t.x, t.y, t.z), 0.6, 46 - i * 5, () => [0, 4, 0]); from = to;
      }
    },
    updraft(o, d, mine, c) { snd.play('whoosh', hear(o)); fx.ring(o, 7, c); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3; fx.spark(o.x + Math.cos(a) * r, o.y + Math.random() * 3, o.z + Math.sin(a) * r, -Math.sin(a) * 11, 12 + Math.random() * 14, Math.cos(a) * 11, c, 0.32, 0.8); } if (mine) area(o, 7, 26, t => [(t.x - o.x) * 5, 9, (t.z - o.z) * 5]); },
    landfall(o, d, mine, c) {
      snd.play('ult', hear(o)); shake(o, 0.9); fx.warn(o, 15, 0.9); let tick = 0.7;
      for (let i = 0; i < 4; i++) fx.mesh('ring', glowMat(col(c, 0.5)), 5.5, (m, k) => { m.position.set(o.x, o.y + 17 + i * 1.6, o.z); m.scale.setScalar((17 - i * 3) * Math.min(1, k * 9) + 0.01); m.rotation.y = k * (30 + i * 9); m.material.opacity = 0.5 * Math.min(1, (1 - k) * 6); });
      fx.add(5.5, (m, k, dt) => {
        for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = Math.random() * 15; fx.spark(o.x + Math.cos(a) * r, o.y + 16, o.z + Math.sin(a) * r, -Math.sin(a) * 9, -26, Math.cos(a) * 9, '#9fb8d8', 0.14, 0.6); }
        if ((tick -= dt) < 0) { tick = 0.3; const t = nextTarget(rand(9, o), 12, new Set()), e = t ? new THREE.Vector3(t.x, t.y, t.z) : rand(13, o); fx.bolt(new THREE.Vector3(e.x + 3, e.y + 19, e.z - 2), e, c, 0.16); fx.boom(e, 2.6, c); snd.play('zap', hear(e)); shake(e, 0.45); if (mine) area(e, 4, 58, () => [0, 9, 0]); }
      });
    },
    // Manyfold: the hero's own model changes shape, see Hero.fold
    foldbear(o, d, mine, c) { snd.play('paper', hear(o)); paper(o, 26); const f = new THREE.Vector3(d.x, 0, d.z).normalize(); fx.after(0.42, () => { const p = v3(o).addScaledVector(f, 5); snd.play('stone', hear(p)); shake(p, 0.8); fx.ring(p, 8, c); fx.burst(p, '#fff3df', 40, 9, 0.35, 0.7); paper(p, 24); if (mine) area(p, 6.5, 62, t => [f.x * 11 + (t.x - p.x), 9, f.z * 11 + (t.z - p.z)]); }); },
    foldheron(o, d, mine) { snd.play('paper', hear(o)); paper(o, 34); },
    leviathan(o, d, mine, c) {
      snd.play('ult', hear(o)); snd.play('paper', hear(o)); shake(o, 1); const f = new THREE.Vector3(d.x, 0, d.z).normalize();
      for (let i = 0; i < 4; i++) fx.after(0.5 + i * 0.55, () => { const p = v3(o).addScaledVector(f, 5 + i * 3.6); snd.play('boom', hear(p)); shake(p, 0.8); fx.ring(p, 12, c, 0.6); paper(p, 30); fx.burst(p, c, 60, 14, 0.45, 0.8); if (mine) area(p, 9, 74, t => [f.x * 6, 12, f.z * 6]); });
    },
  });
  // Every power signs its damage, so that the rules know what hit whom.
  const P = {}; for (const k of Object.keys(make())) P[k] = (...a) => make((p, r, d, f) => spread(p, r, d, f, k), (x, y, r, d) => cut(x, y, r, d, k))[k](...a);
  function paper(o, n) { for (let i = 0; i < n; i++) { const p = rand(1.5, o, 0.5 + Math.random() * 2), v = new THREE.Vector3((Math.random() - 0.5) * 13, 2 + Math.random() * 7, (Math.random() - 0.5) * 13), s = 0.12 + Math.random() * 0.3; fx.mesh('sheet', i % 4 ? fx.paper : fx.paper2, 1.5, (m, k, dt) => { v.multiplyScalar(1 - dt * 1.7); v.y -= 4 * dt; p.addScaledVector(v, dt); if (p.y < 0.05) p.y = 0.05; m.position.copy(p); m.rotation.set(k * 13 + i, k * 9, i); m.scale.setScalar(Math.max(0.001, s * Math.min(1, (1 - k) * 3))); }, true); } }
  return P;
}
export const KIT = {
  tidewire: { q: 'undertow', e: 'slipstream', r: 'maelstrom' },
  cinderjack: { q: 'comet', e: 'leap', r: 'furnace' },
  lumoth: { q: 'swarm', e: 'wings', r: 'whitenight' },
  basalt: { q: 'faultline', e: 'bulwark', r: 'upheaval' },
  galewright: { q: 'lantern', e: 'updraft', r: 'landfall' },
  manyfold: { q: 'foldbear', e: 'foldheron', r: 'leviathan' },
  vex: { q: 'afterimage', e: 'rewind', r: 'stasis' },
};
