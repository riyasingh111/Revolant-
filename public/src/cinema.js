// Plays filmed scenes inside the real city: actors, moving cameras, spoken lines and choices.
import * as THREE from 'three';
import { Hero, Mob, ANIM, isPerson } from './actors.js';
import { HEROES, rayCity } from './shared.js';
import { ARMS } from './comic.js';
import { crown } from './street.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s);
const el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
const MOVE = { run: ANIM.run, fall: ANIM.air, mourn: ANIM.mourn, sit: ANIM.car, hold: ANIM.hold, fly: ANIM.fly };
const SEATED = [0.12, -0.75, -0.6, -0.1, -0.1, -1, -0.12, -0.75, -0.6, 0.1, -0.1, -1];
const kindOf = s => s.cam.split(':')[0];
const ease = k => k * k * (3 - 2 * k);

export class Cinema {
  // o: scene, camera, world, fx, snd, city, cast(): { me, love, word }, name(who)
  constructor(o) { Object.assign(this, o); this.on = false; this.actors = new Map(); this.pick = {}; this.box = $('#film'); this.props = this.terrace(); this.scene.add(this.props); this.props.visible = false; this.extraChair = this.props.userData.fifth; }

  // A roof terrace with a long table and strings of lamps. Home, for this family.
  terrace() {
    const near = this.city.buildings.filter(b => !b.crown && b.h > 17 && b.h < 42 && b.hx > 7 && b.hz > 7 && !this.city.buildings.some(c => c.crown && c.x === b.x && c.z === b.z) && [-1, 1].every(d => rayCity(this.city, { x: b.x, y: b.h + 2, z: b.z }, { x: 0, y: 0, z: d }, 60) > 40)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    const b = near[0]; this.sets = { street: V(0, 0, 30), terrace: V(b.x, b.h, b.z), roof: V((near[1] || b).x, (near[1] || b).h, (near[1] || b).z) };
    const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x8a5a35, roughness: 0.75 }), cloth = new THREE.MeshStandardMaterial({ color: 0xf0e2c8, roughness: 0.9 }), pot = new THREE.MeshStandardMaterial({ color: 0xb5533a, roughness: 0.8 }), leaf = new THREE.MeshStandardMaterial({ color: 0x4d6a34, roughness: 0.8, vertexColors: true, side: THREE.DoubleSide }), bush = crown(12, 700), dish = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, 0.9) });
    const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
    this.table = new THREE.Group(); g.add(this.table); add(new THREE.BoxGeometry(3.6, 0.06, 0.85), wood, 0, 0.72, 0.12, this.table); add(new THREE.BoxGeometry(3.2, 0.015, 0.87), cloth, 0, 0.758, 0.12, this.table); for (const x of [-1.6, 1.6]) for (const z of [-0.2, 0.44]) add(new THREE.BoxGeometry(0.08, 0.7, 0.08), wood, x, 0.36, z, this.table);
    const place = (x, p) => { add(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 24), dish, x, 0.776, 0.3, p); add(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 14), dish, x + 0.21, 0.82, 0.22, p); };
    const chair = (x, z, back, p) => { add(new THREE.BoxGeometry(0.42, 0.05, 0.42), wood, x, 0.44, z, p); add(new THREE.BoxGeometry(0.42, 0.55, 0.05), wood, x, 0.75, z + back * 0.22, p); for (const a of [-0.17, 0.17]) for (const c of [-0.17, 0.17]) add(new THREE.BoxGeometry(0.04, 0.44, 0.04), wood, x + a, 0.22, z + c, p); };
    for (const x of [-1.2, -0.4, 0.4, 1.2]) { place(x, this.table); chair(x, 0.95, 1, this.table); }
    const fifth = new THREE.Group(); this.table.add(fifth); chair(2.15, 0.12, 1, fifth); fifth.children.forEach(m => { m.castShadow = true; }); add(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 24), dish, 1.62, 0.776, 0.05, fifth); g.userData.fifth = fifth;
    add(new THREE.CylinderGeometry(0.17, 0.12, 0.13, 20), pot, 0, 0.83, 0.02, this.table); add(bush, leaf, 0, 0.98, 0.02, this.table).scale.setScalar(0.14);
    for (const [x, z] of [[-3.4, 1.8], [3.4, 1.8], [-3.9, -1], [3.9, -1]]) { add(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 14), pot, x, 0.25, z); add(bush, leaf, x, 1.05, z).scale.setScalar(0.5); }
    for (const x of [-4, 4]) for (const z of [-1.6, 2.6]) add(new THREE.CylinderGeometry(0.04, 0.05, 3, 8), wood, x, 1.5, z);
    const bulb = new THREE.SphereGeometry(0.055, 10, 8), n = []; for (const [a, c] of [[[-4, -1.6], [4, 2.6]], [[4, -1.6], [-4, 2.6]], [[-4, 2.6], [4, 2.6]]]) for (let i = 0; i <= 14; i++) { const k = i / 14; n.push([a[0] + (c[0] - a[0]) * k, 2.95 - Math.sin(k * Math.PI) * 0.45, a[1] + (c[1] - a[1]) * k]); }
    const im = new THREE.InstancedMesh(bulb, lamp, n.length); n.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p))); im.frustumCulled = false; g.add(im);
    const glow = new THREE.PointLight(0xffc27a, 3.4, 12, 1.5); glow.position.set(0, 2.5, -0.8); this.glow = glow; g.position.copy(this.sets.terrace); return g;
  }

  who(id) { const c = this.cast(); return id === 'me' || id === 'other' ? c.me : id === 'love' ? c.love : id === 'saved' ? (this.pick.save === 'pip' ? 'pip' : c.love) : id === 'missed' ? (this.pick.save === 'pip' ? c.love : 'pip') : id; }
  label(id) { return id === 'other' ? 'The other ' + HEROES[this.cast().me].name : this.name(this.who(id)); }
  fill(s) { const c = this.cast(); return s.replaceAll('{love}', this.name(c.love).split(' ')[0]).replaceAll('{word}', c.word); }

  actor(id) {
    const key = id === 'other' ? 'other' : this.who(id); let a = this.actors.get(key);
    if (!a) {
      const w = this.who(id), person = HEROES[w] || isPerson(w); a = { m: person ? new Hero(w) : new Mob(w), person, pose: 'stand', mood: 'flat' }; if (w === 'husk') a.m.intern(); if (id === 'other') a.m.dim();
      a.size = a.m.size || 1; a.m.root.scale.setScalar(w === 'husk' ? 0.86 : a.size); this.scene.add(a.m.root); this.actors.set(key, a); a.fresh = true;
    }
    return a;
  }

  play(shots, { last } = {}) {
    if (this.on) return Promise.resolve(false);
    this.on = true; this.i = -1; this.shots = shots; this.back = this.world.realm; this.sadBefore = this.snd.sad; document.body.classList.add('cine', 'filming'); this.box.hidden = false; this.last = last;
    return new Promise(done => {
      const end = ok => { if (!this.on) return; removeEventListener('keydown', key, true); this.close(); done(ok); };
      const key = e => { if (!$('#film .pick').hidden && ['Enter', 'Space', 'Tab'].includes(e.code)) { e.stopPropagation(); return; } if (['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.skipLine(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); } else if (e.code !== 'Tab') e.stopPropagation(); };
      this.end = end; addEventListener('keydown', key, true); $('#film .skip').onclick = () => end(false); $('#film .next').onclick = () => this.skipLine(); this.cut();
    });
  }
  close() {
    this.on = false; for (const a of this.actors.values()) a.m.dispose(); this.actors.clear(); this.props.visible = false; this.scene.remove(this.glow); this.box.hidden = true; $('#film .pick').hidden = true; document.body.classList.remove('cine', 'filming', 'grief'); this.snd.sad = this.sadBefore; this.star?.removeFromParent(); this.star = null; speechSynthesis?.cancel(); this.world.setRealm(this.back);
  }

  cut() { // to the next shot
    const s = this.shot = this.shots[++this.i]; if (!s) return this.end(true);
    this.t = 0; this.skip = false; this.line = -1; this.lineT = 0; this.waiting = false; const set = s.set || 'street'; this.o = this.sets[set]; this.props.visible = set === 'terrace'; if (set === 'terrace') { this.glow.position.copy(this.o).add(V(0, 2.5, -0.8)); this.scene.add(this.glow); } else this.scene.remove(this.glow);
    this.extraChair.visible = !!s.extra; if (s.realm !== undefined) { this.world.setRealm(s.realm); if (!this.i) this.world.snap(); } this.snd.sad = !!s.sad; document.body.classList.toggle('grief', !!s.sad);
    const seen = new Set(); this.now = s.cast.map(([id, pose, x, z, turn = 0, mood]) => { const a = this.actor(id); seen.add(a); a.id = id; a.pose = pose; a.mood = mood || 'flat'; a.x = x; a.z = z; a.turn = turn; a.lift = pose === 'fall' ? 85 : 0; a.m.root.visible = true; if (a.fresh || pose !== a.was) { a.fresh = false; a.was = pose; if (a.person) for (let i = 0; i < 14; i++) this.act(a, 0.12, i * 0.1); } return a; });
    for (const a of this.actors.values()) if (!seen.has(a)) a.m.root.visible = false;
    const T = $('#film .title'); T.replaceChildren(...(s.title ? [el('b', s.title), ...(s.sub ? [el('small', s.sub)] : [])] : [])); T.classList.remove('go'); void T.offsetWidth; if (s.title) T.classList.add('go');
    const X = $('#film .bang'); X.textContent = s.sfx || ''; X.classList.remove('go'); void X.offsetWidth; if (s.sfx) X.classList.add('go');
    if (['crack', 'rumble'].includes(s.fx)) { this.fx.shake = s.fx === 'crack' ? 1.2 : 0.7; this.snd.play(s.fx === 'crack' ? 'boom' : 'thunder'); if (s.fx === 'crack') this.snd.play('thunder'); }
    if (s.fx === 'light') this.snd.play('chime'); if (s.fx === 'ascend') this.snd.play('horn');
    if (s.fx === 'star') { this.star = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3), fog: false })); this.star.position.copy(this.o).add(V(6, 118, 150)); this.scene.add(this.star); }
    this.say(''); this.nextLine();
  }
  say(text, who) { $('#film .line').replaceChildren(...(who ? [el('small', who)] : []), text); }
  nextLine() {
    const s = this.shot, l = s.say[++this.line]; this.lineT = 0; this.talking = null;
    if (l) { const text = this.fill(l[1]); this.say(text, this.label(l[0])); this.lineLen = 1.3 + text.length * 0.062; this.talking = l[0]; speechSynthesis?.cancel(); this.snd.as(l[0] === 'other' ? this.cast().me : this.who(l[0]), text); return; }
    if (s.choose && !this.waiting && !s.done) {
      this.waiting = true; document.exitPointerLock?.(); const b = $('#film .pick'); b.hidden = false; b.replaceChildren(...s.choose.map(([label, id, who, reply]) => { const x = el('button', this.fill(label)); x.type = 'button'; x.onclick = () => { b.hidden = true; this.waiting = false; this.pick.last = id; if (id === 'love' || id === 'pip') this.pick.save = id; this.onpick?.(id); if (reply) { this.shot = { ...s, say: [...s.say, [who, reply]], done: true }; this.line--; this.nextLine(); } else this.cut(); }; return x; })); b.firstChild.focus(); return;
    }
    if (this.skip || this.t >= (s.sec || (s.say.length ? 0 : 3.2))) this.cut(); else this.tail = true;
  }
  skipLine() { if (this.waiting) return; this.skip = this.line + 1 >= this.shot.say.length; this.tail = false; this.nextLine(); }

  act(a, dt, t) {
    const p = a.pose; if (!a.person) { if ((p === 'swing' || p === 'cheer') && a.m.act > 2.4) a.m.act = 0; a.m.update(dt, t, 0); return; }
    const arms = p === 'sit' ? SEATED : ['mourn', 'hold', 'fly', 'run'].includes(p) ? null : ARMS[p] || null, hero = !!HEROES[a.m.hero];
    a.m.update(dt, t, { anim: MOVE[p] ?? 0, pitch: 0, speed: p === 'run' ? 14 : p === 'fly' ? 6 : 0, arms }); a.m.gun.visible = hero && p === 'aim'; a.m.blade.visible = hero && p === 'sword';
    const talk = this.talking === a.id && this.lineT < this.lineLen - 0.7; const mood = talk && Math.sin(t * 17) > 0.1 ? 'shock' : a.mood; if (mood !== a.face) { a.face = mood; a.m.setMood(mood); }
  }

  // Runs every frame while a film is on. Only the film moves.
  update(dt, t) {
    this.t += dt; this.lineT += dt; const s = this.shot, o = this.o;
    for (const a of this.now) {
      this.act(a, dt, t); const r = a.m.root; if (s.fx === 'ascend' && a.id === 'other') { a.lift = Math.max(0, this.t - 0.8) ** 1.6 * 0.95; for (let i = 0; i < 2; i++) this.fx.spark(o.x + a.x + Math.random() - 0.5, o.y + a.lift + 1, o.z + a.z + Math.random() - 0.5, 0, -1, 0, '#ffe6b0', 0.3, 1.5); }
      const fall = a.pose === 'fall' ? this.t : 0; r.position.set(o.x + a.x, o.y + a.lift + (fall ? -fall * fall * 0.7 : 0) + (a.pose === 'sit' ? 0.02 : 0), o.z + a.z); r.rotation.set(fall ? 1.25 + fall * 0.12 : 0, a.turn + fall * 0.25, 0, 'YXZ');
    }
    if (s.fx === 'light' && Math.random() < 0.5) this.fx.spark(o.x + (Math.random() - 0.5) * 6, o.y + Math.random() * 3, o.z + (Math.random() - 0.5) * 4, 0, 0.7, 0, '#ffd9a0', 0.16, 2, -0.2);
    if (['crack', 'rumble'].includes(s.fx)) { this.fx.shake = Math.max(this.fx.shake, 0.35); if (s.fx === 'crack' && Math.random() < dt * 1.6) { const x = o.x + (Math.random() - 0.5) * 90, z = o.z + 40 + Math.random() * 60; this.fx.bolt(V(x, 170, z), V(x + (Math.random() - 0.5) * 30, 40, z), '#ff9ad0', 0.5); } }
    if (kindOf(s) === 'hands' || s.link) { const [a, b] = this.now.filter(q => q.pose === 'handr' || q.pose === 'handl'); if (a && b && Math.random() < dt * 60) this.fx.spark(o.x + (a.x + b.x) / 2, o.y + 0.8, o.z + (a.z + b.z) / 2 - 0.06, (Math.random() - 0.5) * 0.7, 0.8, (Math.random() - 0.5) * 0.7, Math.random() < 0.5 ? '#ffd9a0' : this.tint?.() || '#8feaff', 0.2, 1.1); }
    if (this.star) { this.star.rotation.y = t; this.star.scale.setScalar(1 + Math.sin(t * 3) * 0.25); }
    this.frameCamera(s, t);
    if (this.waiting) return; const l = s.say[this.line]; if (l ? this.lineT > this.lineLen && (!speechSynthesis?.speaking || this.lineT > this.lineLen + 4) : this.tail && this.t >= (s.sec || 3.2)) { this.tail = false; this.nextLine(); }
  }

  frameCamera(s, t) {
    const [kind, arg] = s.cam.split(':'), o = this.o, C = this.camera, find = id => this.now.find(a => a.id === id) || this.now[0], long = s.sec || 1 + s.say.reduce((n, l) => n + 1.3 + l[1].length * 0.062, 0), k = ease(Math.min(1, this.t / long)), at = V(), look = V(); let fov = 34, roll = 0;
    const tall = a => (a.person ? (a.pose === 'sit' ? 1.3 : a.pose === 'mourn' ? 1.1 : 1.6) : 1.75) * (a.person ? a.size : 1), pos = a => V(o.x + a.x, o.y + a.lift, o.z + a.z);
    const mid = this.now.reduce((v, a) => v.add(pos(a)), V()).divideScalar(this.now.length);
    if (kind === 'close') { const a = find(arg), h = tall(a), side = a.x > 0.1 ? -1 : 1, b = a.pose === 'sit' ? 0 : a.turn, d = (a.person ? 1.85 : 3) - 0.25 * k; at.copy(pos(a)).add(V(-Math.sin(b + side * 0.32) * d, h + 0.02, -Math.cos(b + side * 0.32) * d)); look.copy(pos(a)); look.y += h - 0.03; fov = 30; }
    else if (kind === 'two' || kind === 'hug') { const n = arg ? arg.split(',').map(find) : this.now, a = n[0], b = n[1] || a, m = pos(a).add(pos(b)).multiplyScalar(0.5), h = (tall(a) + tall(b)) / 2, w = Math.abs(a.x - b.x), d = kind === 'hug' ? 2.9 - 0.7 * k : 2.1 + w * 1.05 - 0.2 * k + (a.person && b.person ? 0 : 1), q = kind === 'hug' ? -0.7 + 1.1 * k : 0.16 - 0.3 * k; at.copy(m).add(V(-Math.sin(q) * d, h + 0.04, -Math.cos(q) * d)); look.copy(m); look.y += h - 0.12; fov = 33; }
    else if (kind === 'hands') { at.copy(mid).add(V(0.5 - 0.7 * k, 1.12 + 0.1 * k, -1.75 - 0.5 * k)); look.copy(mid); look.y += 0.98 + 0.22 * k; fov = 36; }
    else if (kind === 'wide') { at.copy(mid).add(V(-1.4 + 2.2 * k, 1.75, -5.4)); look.copy(mid); look.y += 1.05; fov = 38; }
    else if (kind === 'low') { at.copy(mid).setZ(o.z).add(V(1.1 - 0.7 * k, 0.35, -3.7 + 0.4 * k)); look.copy(mid).setZ(o.z); look.y += this.now.some(a => !a.person && a.m.kind === 'warden') ? (s.link ? 2.1 : 3.3) : 1.3; if (s.link) { at.z -= 1.3; at.y += 0.35; } fov = 46; roll = 0.06; }
    else if (kind === 'crane') { at.copy(mid).add(V(3 - 3 * k, 8 - 6.1 * k, -13 + 7.6 * k)); look.copy(mid); look.y += 1.2 + (1 - k) * 1.5; fov = 42; }
    else if (kind === 'back') { at.copy(mid).add(V(0.5 - 1 * k, 1.75, -3.4)); at.z = o.z + 2.4 - 0.5 * k; look.copy(mid); look.y += 1.55; look.z -= 3; fov = 40; for (const a of this.now) a.m.root.rotation.y = 0; }
    else if (kind === 'sky') { at.copy(mid).add(V(0.4, 0.45, -3.1)); look.copy(mid).add(V(0, 1.5 + 5.6 * k, 5)); fov = 62; roll = -0.05 + 0.1 * k; }
    else if (kind === 'plunge') { at.copy(mid).add(V(0.8, 5.2, -2.2)); look.copy(mid).add(V(0, -3, 0.6)); fov = 58; roll = 0.25 * k; } // falling, seen from above
    else { const a = find('other'); at.set(o.x + 1.4, o.y + 0.9 + a.lift * 0.55, o.z - 1.8); look.copy(pos(a)); look.y += 1.1; fov = 40; } // rise
    const sh = this.fx.shake ** 2; C.position.copy(at); this.focus = Math.max(0.8, at.distanceTo(look)); C.fov = fov; C.near = 0.1; C.updateProjectionMatrix(); C.lookAt(look); C.rotateZ(roll + (Math.random() - 0.5) * 0.03 * sh); C.rotateX((Math.random() - 0.5) * 0.02 * sh + Math.sin(t * 0.9) * 0.002);
  }
}
