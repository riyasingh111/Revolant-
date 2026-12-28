// The person you love, in the fight beside you. Hold hands and your power runs through both of you.
import * as THREE from 'three';
import { Hero, ANIM } from './actors.js';
import { collide } from './shared.js';
import { DUO } from './tale.js';
import { ROAD, seatAt } from './road.js';
import { tell } from './tell.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s), UP = V(0, 1, 0), ARM = 0.7, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const MOVES = ['swing', 'throw', 'back']; // what the two of you can do together, taking turns

export class Pair {
  // o: scene, fx, snd, city, me, S, story, caption, bubble, targets(), nextTarget(), hit(o, d, k), colour(), name(), wanted(), count(k)
  constructor(o) { Object.assign(this, o); this.m = null; this.pos = V(); this.held = false; this.love = 0; this.hand = null; this.btn = $('#hand'); this.btn.onclick = () => this.press(); this.btn.addEventListener('pointerdown', e => e.stopPropagation()); }
  get on() { return !!this.m; }
  get ready() { return this.held && this.love >= 100 && !this.move; }
  say(k, gap = 0) { const now = performance.now() / 1000; if (gap && now - (this.spoke || -99) < gap) return; this.spoke = now; const l = tell(`duo.${this.who}.${k}`, DUO[this.who][k]); this.bubble('love', l); this.snd.as(this.who, l); }
  drop() { this.m?.dispose(); this.m = null; this.held = false; this.hand = null; this.move = null; this.btn.hidden = true; $('#again').textContent = 'Get back up'; }
  join() {
    this.who = this.story.d.who; this.m = new Hero(this.who); this.m.root.scale.setScalar(this.m.size || 1); this.scene.add(this.m.root); this.c = this.story.p.color; this.yaw = this.me.yaw; this.pos.copy(this.me.pos).add(V(-2, 0, 1)); this.love = 0; this.cd = 1; this.cast = 0; this.v = 0; this.n = 0; this.quiet = 0;
    this.btn.hidden = false; this.btn.querySelector('img').src = this.face(this.who); this.btn.style.setProperty('--c', this.c); this.take(true);
  }
  take(quiet) { if (!this.m || this.S.dead || this.me.car >= 0) return; this.held = true; this.from = this.pos.clone(); this.pull = 0; this.snd.play('chime'); this.fx.ring(this.me.pos.clone(), 2.6, this.c, 0.6); this.say('take', quiet ? 0 : 6); }
  press() { if (this.me.car >= 0) return; if (!this.m || this.S.dead || this.move) return; if (this.ready) this.together(); else if (this.held) { this.held = false; this.hand = null; } else this.take(); }

  together() {
    const kind = MOVES[this.n++ % MOVES.length], me = this.me; this.move = { kind, t: 0, hits: 0, y0: me.yaw }; this.love = 0; this.count('together'); this.say('move'); this.snd.play('ult'); this.fx.shake = Math.max(this.fx.shake, 0.5);
    this.fx.ring(me.pos.clone(), 5, this.c, 0.7); this.fx.ring(me.pos.clone(), 8, this.colour(), 0.9); me.dash = me.fly = 0; me.slam = false;
    if (kind === 'throw') { const o = this.nextTarget(me.pos, 34, new Set()), f = V(-Math.sin(me.cy), 0, -Math.cos(me.cy)); this.move.a = me.pos.clone(); this.move.b = o ? V(o.x, Math.max(0, o.y), o.z) : me.pos.clone().addScaledVector(f, 12); collide(this.city, this.move.b, 0.5); }
  }
  blast(p, r, d) { for (const o of this.targets()) { const x = o.x - p.x, z = o.z - p.z, q = Math.hypot(x, z); if (q < r + o.rad && Math.abs(o.y - p.y) < 7) this.hit(o, d, [x / (q || 1) * 12, 7, z / (q || 1) * 12]); } }
  stepMove(dt) {
    const m = this.move, me = this.me, c = this.c; m.t += dt; const f = V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
    if (m.kind === 'swing') { // you spin them round, feet off the ground
      me.vel.set(0, me.vel.y, 0); me.yaw += dt * 15; this.oy = me.yaw; this.pos.copy(me.pos).add(this.side(me.yaw, 1.22)).add(V(0, 0.35 + Math.sin(m.t * 9) * 0.1, 0)); this.yaw = me.yaw - 0.5;
      this.fx.spark(this.pos.x, this.pos.y + 0.6, this.pos.z, 0, 0.6, 0, c, 0.4, 0.6); this.fx.spark(this.pos.x, this.pos.y + 1.2, this.pos.z, 0, 0.6, 0, this.colour(), 0.4, 0.6);
      if (m.t > 0.3 + m.hits * 0.32 && m.hits < 3) { m.hits++; this.blast(me.pos, 6.5, 42); this.fx.ring(me.pos.clone(), 6.5, m.hits % 2 ? c : this.colour(), 0.45); this.snd.play('slash'); } if (m.t > 1.25) this.finish(me.pos, 7, 40);
    } else if (m.kind === 'throw') { // up they go, and down they come
      const k = Math.min(1, m.t / 0.85); this.pos.lerpVectors(m.a, m.b, k); this.pos.y += Math.sin(k * Math.PI) * 7; this.yaw += dt * 9; this.hand = null; for (let i = 0; i < 2; i++) this.fx.spark(this.pos.x, this.pos.y + 1, this.pos.z, 0, 1, 0, c, 0.45, 0.7);
      if (k >= 1) { this.fx.boom(m.b.clone(), 7, c); this.finish(m.b, 8, 130); this.held = true; this.from = m.b.clone(); this.pull = -0.35; }
    } else { // back to back
      me.vel.x *= 0.8; me.vel.z *= 0.8; this.pos.copy(me.pos).addScaledVector(f, -0.42); this.yaw = me.yaw + Math.PI; this.hand = null; this.cast = 0.3;
      if (m.t > m.hits * 0.11 && m.hits < 14) { m.hits++; const all = this.targets().filter(o => Math.hypot(o.x - me.pos.x, o.z - me.pos.z) < 32); const a = (m.hits % 2 ? me.pos : this.pos).clone().add(V(0, 1.35, 0)), col = m.hits % 2 ? this.colour() : c; if (all.length) { const o = all[m.hits % all.length], at = V(o.x, o.y + o.h * 0.6, o.z); this.fx.beam(a, at, col); this.fx.burst(at, col, 8, 5, 0.22, 0.35); this.hit(o, 24, [0, 1.5, 0]); } else { const q = Math.random() * 6.28; this.fx.beam(a, a.clone().add(V(Math.sin(q) * 14, 1.5, Math.cos(q) * 14)), col); } this.snd.play('shot', 0.5); }
      if (m.t > 1.7) this.finish(me.pos, 6, 30);
    }
  }
  finish(p, r, d) { this.blast(p, r, d); this.fx.burst(V(p.x, p.y + 1, p.z), this.c, 60, 10, 0.4, 0.9); this.fx.ring(V(p.x, p.y, p.z), r + 1.5, '#fff1cf', 0.7); this.fx.shake = Math.max(this.fx.shake, 0.9); this.snd.play('boom', 0.7); this.move = null; }
  side(yaw, d) { return V(-Math.cos(yaw) * d, 0, Math.sin(yaw) * d); } // to your left

  killed() { if (!this.m || !this.held) return; this.love = Math.min(100, this.love + 21); this.count('hands'); if (this.love >= 100 && !this.told) { this.told = true; this.caption(this.touch() ? 'Tap your partner: a move together' : 'Press H: a move together', 3); } else this.say('kill', 11); }
  fell() { if (!this.m) return; this.held = false; this.hand = null; this.move = null; this.say('down'); $('#again').textContent = 'Take their hand'; }

  fire(o, k) { this.cd = k ? 0.5 : 0.95; this.cast = 0.32; const a = this.pos.clone().add(V(-Math.sin(this.yaw) * 0.55 - Math.cos(this.yaw) * 0.15, 1.35, -Math.cos(this.yaw) * 0.55 + Math.sin(this.yaw) * 0.15)), at = V(o.x, o.y + o.h * 0.6, o.z); this.fx.beam(a, at, k ? this.c : '#ffffff'); this.fx.light(a, this.c, 10, 0.08); this.fx.burst(at, this.c, 6, 4, 0.18, 0.3); this.snd.play('shot', 0.3); this.hit(o, k ? 15 : 8, [0, 0.8, 0]); }
  // You drive, they ride on the roof and shoot. Both of you complain.
  ride(dt, t) {
    const me = this.me, p = seatAt({ x: me.pos.x, z: me.pos.z, yaw: me.yaw }, 0), o = this.nextTarget(this.pos, 40, new Set()); this.held = false; this.hand = null; this.move = null; this.rode = true; this.pos.set(p.x, p.y, p.z);
    this.yaw += turnTo(this.yaw, o ? Math.atan2(this.pos.x - o.x, this.pos.z - o.z) : me.yaw) * (1 - Math.exp(-12 * dt)); if (o && this.cd < 0) this.fire(o, true);
    if ((this.road = (this.road ?? 4) - dt) < 0) { this.road = 12 + Math.random() * 5; const [a, b] = tell('road', ROAD), who = this.who; this.bubble(this.mine(), a); this.snd.as(this.hero(), a); setTimeout(() => { if (this.m && this.who === who && me.car >= 0) { this.bubble('love', b); this.snd.as(who, b); } }, 2300); }
    this.m.root.visible = true; this.m.root.position.copy(this.pos); this.m.root.rotation.set(0, this.yaw, 0); this.m.update(dt, t, { anim: ANIM.idle | (this.cast > 0 ? ANIM.CAST : 0), pitch: 0, speed: 0 }); this.draw();
  }

  // Runs after you have moved and before anybody is drawn, so the hands always meet.
  step(dt, t) {
    const want = this.wanted(); if (!want || (this.m && this.who !== this.story.d.who)) { if (this.m) this.drop(); return; } if (!this.m) this.join();
    const me = this.me, S = this.S, was = this.pos.clone(); this.cd -= dt; this.cast -= dt; let anim = ANIM.idle;
    if (me.car >= 0) { this.ride(dt, t); return; } if (this.rode) { this.rode = false; if (!S.dead) this.take(); }
    if (S.dead) { if (!this.wasDead) this.fell(); this.wasDead = true; const to = me.pos.clone().add(V(0.9, 0, 0.3)); this.pos.lerp(to, 1 - Math.exp(-6 * dt)); this.yaw += turnTo(this.yaw, Math.atan2(this.pos.x - me.pos.x, this.pos.z - me.pos.z)) * Math.min(1, dt * 9); anim = this.pos.distanceTo(to) > 0.6 ? ANIM.run : ANIM.mourn; }
    else {
      if (this.wasDead) { this.wasDead = false; $('#again').textContent = 'Get back up'; this.pos.copy(me.pos).add(V(-1, 0, 0)); this.take(true); }
      if (this.pos.distanceTo(me.pos) > 60) this.pos.copy(me.pos).add(V(-2, 0, 1));
      const o = this.nextTarget(this.pos, 34, new Set());
      if (this.move) { this.stepMove(dt); anim = this.move?.kind === 'back' || !this.move ? ANIM.idle : ANIM.air; }
      else if (this.held) {
        this.oy = (this.oy ?? me.yaw) + turnTo(this.oy ?? me.yaw, me.yaw) * (1 - Math.exp(-16 * dt)); const at = me.pos.clone().add(this.side(this.oy, 0.92)); this.pull = Math.min(1, this.pull + dt * 3.2); if (this.pull < 1) at.lerpVectors(this.from, at, Math.max(0, this.pull) ** 0.6);
        this.pos.copy(at); collide(this.city, this.pos, 0.3); this.yaw += turnTo(this.yaw, me.yaw) * (1 - Math.exp(-14 * dt)); anim = me.ground ? Math.hypot(me.vel.x, me.vel.z) > 1 || this.pull < 1 ? ANIM.run : ANIM.idle : ANIM.air; if (S.boss) this.love = Math.min(100, this.love + dt * 4);
      } else { // on their own feet, never far
        const to = me.pos.clone().add(this.side(me.cy, 3)); to.y = me.pos.y; this.pos.lerp(to, 1 - Math.exp(-3.2 * dt)); collide(this.city, this.pos, 0.45); const v = this.pos.distanceTo(was) / Math.max(dt, 1e-3); this.yaw += turnTo(this.yaw, o ? Math.atan2(this.pos.x - o.x, this.pos.z - o.z) : v > 1 ? Math.atan2(was.x - this.pos.x, was.z - this.pos.z) : this.yaw) * (1 - Math.exp(-10 * dt)); anim = !me.ground && me.pos.y > 0.4 ? ANIM.air : v > 1 ? ANIM.run : ANIM.idle;
      }
      if (o && this.cd < 0 && !this.move) this.fire(o, this.held);
      if (me.hp < me.max * 0.3) this.say('hurt', 30); this.quiet = o ? 0 : this.quiet + dt; if (this.quiet > 16) { this.quiet = 0; this.say('idle', 20); }
    }
    const v = Math.hypot(this.pos.x - was.x, this.pos.z - was.z) / Math.max(dt, 1e-3); this.v = this.v * 0.85 + Math.min(30, v) * 0.15; const run = this.held ? Math.hypot(me.vel.x, me.vel.z) : this.v;
    const hold = this.held && this.pull >= 1 && !(this.move && this.move.kind !== 'swing') && !S.dead; let theirs = null; this.hand = null;
    if (hold) { // both arms reach for the same point
      const size = this.m.size || 1, a = me.pos.clone().add(this.side(me.yaw, 0.2)).add(V(0, 1.42, 0)), b = this.pos.clone().sub(this.side(this.yaw, 0.2 * size)).add(V(0, 1.42 * size, 0)), half = a.distanceTo(b) / 2, j = a.clone().add(b).multiplyScalar(0.5); j.y -= Math.sqrt(Math.max(0, ARM * ARM - half * half)); this.joint = j;
      if (half < 0.8) { this.hand = { side: 'l', d: j.clone().sub(a).normalize().applyAxisAngle(UP, -me.yaw) }; theirs = { side: 'r', d: j.clone().sub(b).normalize().applyAxisAngle(UP, -this.yaw) }; if (Math.random() < dt * 14) this.fx.spark(j.x, j.y, j.z, (Math.random() - 0.5) * 0.6, 0.7, (Math.random() - 0.5) * 0.6, Math.random() < 0.5 ? this.c : this.colour(), 0.13 + this.love / 700, 0.7); }
    }
    this.m.root.position.copy(this.pos); this.m.root.rotation.set(0, this.yaw, 0); this.m.update(dt, t, { anim: anim | (this.cast > 0 ? ANIM.CAST : 0), pitch: 0, speed: Math.min(run, 18), hand: theirs }); this.draw();
  }
  draw() { const b = this.btn, k = this.ready ? 'on' : this.held ? 'held' : ''; b.style.setProperty('--k', this.love / 100); if (b.dataset.k !== k) { b.dataset.k = k; b.lastElementChild.textContent = this.ready ? 'Together!' : this.held ? 'Holding on' : 'Take their hand'; } }
}
