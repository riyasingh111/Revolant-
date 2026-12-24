// Living Ink on screen: the brush in your hand, and every drawing that is alive in the city. The rules are in ink.js.
import * as THREE from 'three';
import { SHAPES, BOOK, read, even, length, cost } from './ink.js';
import { col } from './fx.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), X = V(1, 0, 0), THEFT = '#ff3524';
const any = a => a[Math.floor(Math.random() * a.length)], LINES = {
  steal: ['I made this.', 'Mine now. Lovely work, me.', 'Traced it!', 'Inspired by nobody.', 'Look what I came up with!'], seen: ['Seen it.', 'I drew that yesterday.', 'Repeating yourself?', 'That one is mine already.'],
  dare: ['Draw something. I am out of ideas.'], beaten: ['It was... a homage...'],
};
const pairs = p => { const a = []; for (let i = 0; i < p.length; i += 2) a.push([p[i] / 1000, p[i + 1] / 1000]); return a; };

export class Pen {
  // g: scene, camera, fx, snd, me, S, send, caption, bubble, comic, store, aim(assist), colour(player id), id(), touch(), people, mobs, small, calm, hear
  constructor(g) {
    Object.assign(this, g); this.on = this.armed = false; this.P = []; this.x = this.y = 0; this.pot = 1; this.marks = new Map(); this.c = $('#pen'); this.book = new Set((this.store.get('book', '') || '').split(',').filter(Boolean));
    let finger = null; this.c.addEventListener('pointerdown', e => { if (!this.armed || finger !== null) return; e.preventDefault(); finger = e.pointerId; try { this.c.setPointerCapture(finger); } catch { } this.begin(); this.spot(e); });
    this.c.addEventListener('pointermove', e => { if (e.pointerId !== finger) return; const all = e.getCoalescedEvents?.(); for (const q of all?.length ? all : [e]) this.spot(q); }); const up = e => { if (e.pointerId !== finger) return; finger = null; this.end(); this.arm(false); }; this.c.addEventListener('pointerup', up); this.c.addEventListener('pointercancel', up);
  }
  get live() { return this.S.game === 'ink'; }
  get slow() { return this.on && this.S.room?.kind === 'solo'; }
  arm(on) { if (on && !this.ready()) return; this.armed = on; document.body.classList.toggle('drawing', on); if (!on && !this.on) this.wipe(); }
  ready() { if (this.live && this.pot >= cost(0.45) && !this.S.dead) return true; if (this.live && !this.S.dead) { this.snd.play('tick', 0.6); this.caption('Your ink is filling up', 1.2); } return false; }
  begin() { if (this.on || !this.ready()) return; this.on = true; this.P = []; this.x = this.y = this.len = 0; this.guess = null; this.max = Math.max(0.3, (this.pot - 0.16) / 0.17 * 1.5); this.snd.play('whoosh', 0.25); if (this.S.room.kind === 'solo') this.send({ t: 'pen', on: true }); }
  add(x, y) { if (!this.on) return; const q = this.P.at(-1), d = q ? Math.hypot(x - q[0], y - q[1]) : 1; if (d < 0.006 || this.P.length > 700 || (q && this.len + d > Math.min(2.6, this.max))) return; if (q) this.len += d; this.P.push([x, y]); if (this.P.length % 4 === 0) this.guess = read(this.wire()); }
  wire() { return even(this.P, 56).map(p => p.map(v => Math.round(v * 1000) / 1000)); }
  move(dx, dy) { const h = innerHeight, w = innerWidth / h / 2; this.x = Math.max(-w, Math.min(w, this.x + dx / h)); this.y = Math.max(-0.5, Math.min(0.5, this.y - dy / h)); this.add(this.x, this.y); }
  spot(e) { this.add((e.clientX - innerWidth / 2) / innerHeight, (innerHeight / 2 - e.clientY) / innerHeight); }
  end(keep = true) {
    if (!this.on) return; this.on = false; if (this.S.room?.kind === 'solo') this.send({ t: 'pen', on: false }); const P = this.P.length > 1 ? this.wire() : []; this.P = []; this.wipe(); if (!keep || this.S.dead || !this.live) return; const s = read(P); if (!s) { this.caption('Draw it bigger', 1.2); return; }
    const a = this.aim(this.touch() || this.hand); this.me.castT = 0.45; this.send({ t: 'ink', p: P.flatMap(p => p.map(v => Math.round(v * 1000))), a: a.toArray().map(v => Math.round(v * 100) / 100) }); this.hand = false;
  }
  // Drawing in the air: the left hand up holds the brush down, the right hand moves it.
  body(b) { if (b?.pen) { if (!this.on && !this.wait) { this.begin(); this.hand = this.on; this.wait = true; } if (this.hand) this.add(b.pen[0] * 0.22, b.pen[1] * 0.22); return true; } this.wait = false; if (this.hand && this.on) this.end(); return false; }

  // ---------- The line while you draw it ----------
  wipe() { const c = this.c; if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  sketch() {
    if (!this.on && !this.armed) return; const c = this.c, w = innerWidth, h = innerHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.clearRect(0, 0, w, h); const hue = this.guess ? SHAPES[this.guess.kind].hue : '#ffffff', P = this.P, line = () => { x.beginPath(); P.forEach((p, i) => { const X = w / 2 + p[0] * h, Y = h / 2 - p[1] * h; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); };
    x.lineCap = x.lineJoin = 'round'; if (P.length > 1) { x.globalAlpha = 0.28; x.strokeStyle = hue; x.lineWidth = 26; line(); x.globalAlpha = 0.6; x.lineWidth = 13; line(); x.globalAlpha = 1; x.strokeStyle = '#fff'; x.lineWidth = 5; line(); }
    const q = P.at(-1); if (q && !this.touch()) { x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2 + q[0] * h, h / 2 - q[1] * h, 7, 0, 7); x.fill(); }
    const s = this.guess && SHAPES[this.guess.kind], say = s ? `${this.guess.word}: ${s.does}` : 'Draw anything. A line, a circle, a star, a heart...'; x.textAlign = 'center'; x.font = `700 ${Math.round(Math.max(16, Math.min(24, w / 34)))}px Bahnschrift, sans-serif`; x.lineWidth = 5; x.strokeStyle = 'rgba(4,7,10,.85)'; x.fillStyle = '#fff'; const Y = h * (w < h ? 0.3 : 0.24); x.strokeText(say, w / 2, Y, w * 0.92); x.fillText(say, w / 2, Y, w * 0.92);
  }

  // ---------- Living drawings ----------
  tube(P, colour, size, kind, foe) {
    P = even(P, this.small ? 40 : 56); const xs = P.map(p => p[0]), ys = P.map(p => p[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, big = Math.max(0.01, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))), k = 4 * size / big, line = kind === 'spear' || kind === 'snake', a = line ? -Math.atan2(P.at(-1)[1] - P[0][1], P.at(-1)[0] - P[0][0]) : 0, ca = Math.cos(a), sa = Math.sin(a);
    const pts = P.map(([px, py]) => { const u = (px - cx) * k, v = (py - cy) * k; return V(u * ca - v * sa, u * sa + v * ca, 0); }), closed = pts[0].distanceTo(pts.at(-1)) < 0.35 * size; if (closed) pts.pop(); const curve = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), g = new THREE.Group(), n = this.small ? 90 : 160, wig = kind === 'snake' ? 1 : 0, u = { c: { value: col(colour, 1) }, t: { value: 0 }, show: { value: 0 }, wig: { value: wig }, foe: { value: foe ? 1 : 0 } };
    const vert = 'uniform float t,wig,show;varying vec3 n,e;varying float s;void main(){s=uv.x;vec3 p=position;p.y+=sin(t*9.-p.x*3.)*.28*wig;vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=q.xyz;gl_Position=projectionMatrix*q;}';
    const core = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: 'uniform vec3 c;uniform float t,show,foe;varying vec3 n,e;varying float s;void main(){if(s>show)discard;float f=clamp(abs(dot(n,e))/max(1e-3,length(n)*length(e)),1e-3,1.);float run=.5+.5*sin(s*40.-t*(foe>.5?-22.:14.));vec3 hot=mix(vec3(1.),vec3(.05,0.,0.),foe);gl_FragColor=vec4(mix(c*(.62+.5*run),hot*1.1,pow(f,7.)*(.15+.5*run)),1.);}' });
    const glow = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: 'uniform vec3 c;uniform float t,show;varying vec3 n,e;varying float s;void main(){if(s>show)discard;float f=clamp(abs(dot(n,e))/max(1e-3,length(n)*length(e)),1e-3,1.);gl_FragColor=vec4(c*pow(f,2.5)*(.2+.06*sin(t*7.+s*18.))*smoothstep(1.,4.,length(e)),1.);}' });
    const r = foe ? 0.15 : kind === 'ring' || kind === 'spiral' ? 0.055 : 0.1, inner = new THREE.Mesh(new THREE.TubeGeometry(curve, n, r * (0.8 + size * 0.3), 8, closed), core), outer = new THREE.Mesh(new THREE.TubeGeometry(curve, n, r * 4, 10, closed), glow); inner.frustumCulled = outer.frustumCulled = false; g.add(inner, outer); return { g, u, pts, kind, colour, drop() { for (const m of [inner, outer]) { m.geometry.dispose(); m.material.dispose(); } g.removeFromParent(); } };
  }
  born(m) {
    const colour = m.foe ? THEFT : SHAPES[m.n[0]].hue, root = new THREE.Group(), P = pairs(m.pts), part = this.tube(P, colour, m.size, m.n[0], m.foe); root.add(part.g); root.position.set(...m.at); this.scene.add(root);
    const k = { id: m.id, by: m.by, foe: m.foe, root, parts: [part], P: [P], size: m.size, pos: V(...m.at), tgt: V(...m.at), dir: V(...m.to).sub(V(...m.at)).normalize(), t: 0, on: 0, name: m.name, n: m.n, cat: m.cat }; if (!k.dir.lengthSq()) k.dir.set(0, 0, -1); this.marks.set(m.id, k);
    if (m.foe) { this.cat(m.cat, 'steal'); this.snd.play('horn', 0.5); return; }
    this.fx.burst(k.pos, colour, 30, 7, 0.3, 0.6, 2); this.fx.light(k.pos, colour, 50, 0.3); this.snd.play('ult', this.hear(k.pos) * 0.35); if (m.by === this.id()) { this.learn(m.n[0]); this.card(m.name, SHAPES[m.n[0]].does, [[P, colour]]); if (!m.join) this.snd.speak(m.name + '!', { pitch: 0.7, rate: 1.05 }); }
  }
  learn(k) { if (this.book.has(k)) return; this.book.add(k); this.store.set('book', [...this.book].join(',')); }
  cat(id, k) { const s = any(LINES[k]); if (this.mobs.has(id)) this.bubble(id, s); this.snd.speak(s, { pitch: 0.2, rate: 1.1, urgent: k !== 'seen' }); }
  card(name, does, pics) {
    const box = $('#sketch'), c = $('#sketch canvas'), x = c.getContext('2d'), n = c.width; x.clearRect(0, 0, n, n); x.lineCap = x.lineJoin = 'round';
    for (const [P, hue] of pics) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), k = n * 0.7 / Math.max(0.05, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; for (const [w, s, a] of [[16, hue, 0.4], [6, '#fff', 1]]) { x.globalAlpha = a; x.strokeStyle = s; x.lineWidth = w; x.beginPath(); P.forEach((p, i) => { const X = n / 2 + (p[0] - cx) * k, Y = n / 2 - (p[1] - cy) * k; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); } } x.globalAlpha = 1;
    $('#sketch b').textContent = name; $('#sketch small').textContent = does[0].toUpperCase() + does.slice(1); box.classList.remove('go'); void box.offsetWidth; box.classList.add('go');
  }
  fuse(m) {
    const a = this.marks.get(m.a), b = this.marks.get(m.b), at = V(...m.at), mine = m.by.includes(this.id()); if (!a) return; const hues = [a.parts[0].colour, b?.parts[0].colour || a.parts[0].colour];
    if (b) { a.root.add(b.parts[0].g); a.parts.push(b.parts[0]); a.P.push(b.P[0]); b.root.removeFromParent(); this.marks.delete(m.b); } a.big = true; a.n = m.n; a.name = m.name; a.t = 0; for (let i = 0; i < 3; i++) this.fx.after(i * 0.12, () => { this.fx.ring(at, 7 + i * 5, hues[i % 2], 0.8); }); this.fx.boom(at, 6, hues[0]); this.fx.burst(at, hues[1], 120, 16, 0.45, 1.2, 3); if (!this.calm) this.fx.shake = Math.max(this.fx.shake, 0.9 * this.hear(at)); this.snd.play('boom', this.hear(at)); this.snd.play('ult', this.hear(at));
    const names = m.by.map(i => this.people.get(i)?.name).filter(Boolean); if (mine) { this.learn([...m.n].sort().join('+')); this.card(m.name, m.n[0] === m.n[1] ? SHAPES[m.n[0]].does + ', twice as hard' : SHAPES[m.n[0]].does + ' and ' + SHAPES[m.n[1]].does, a.P.map((P, i) => [P, hues[i]])); } this.caption(m.name + '!', 2.6, names.length > 1 ? names.join(' and ') + ' made' : 'Fusion'); this.snd.speak(m.name + '!', { pitch: 0.35, rate: 0.9, urgent: true });
  }
  zap(m) {
    const k = this.marks.get(m.id), hue = m.foe ? THEFT : k?.parts.at(-1).colour || '#ffffff', from = k?.pos.clone(), to = m.to.map(p => V(...p)), fx = this.fx, at = to[0], h = this.hear(at);
    if (m.k === 'bolt') { let a = from || at; for (const p of to) { fx.bolt(a, p, hue, 0.07); a = p; } fx.light(at, hue, 80, 0.25); this.snd.play('zap', h * 0.5); }
    else if (m.k === 'spear') { if (from) fx.beam(from, at, hue, 0.12, 0.25); fx.burst(at, hue, 18, 8, 0.3, 0.4); this.snd.play('zap', h * 0.35); }
    else if (m.k === 'star') { fx.boom(at, m.r, hue); if (!this.calm) fx.shake = Math.max(fx.shake, h * 0.5); this.snd.play('boom', h * 0.6); if (m.foe) fx.after(0, () => this.kill(m.id)); }
    else if (m.k === 'heart') { fx.ring(at.clone().setY(Math.max(0.1, at.y - 1.2)), 9, '#ff8fb8', 0.8); for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, q = Math.random() * 4; fx.spark(at.x + Math.cos(a) * q, at.y - 1, at.z + Math.sin(a) * q, 0, 3, 0, '#ff8fb8', 0.35, 1.1); } }
    else { fx.burst(at, hue, 14, 7, 0.28, 0.4); this.snd.play('hit', h * 0.4); }
  }
  kill(id, quiet) { const k = this.marks.get(id); if (!k) return; this.marks.delete(id); if (!quiet) { k.root.updateMatrixWorld(true); const v = V(); for (const p of k.parts) for (let i = 0; i < p.pts.length; i += 2) { v.copy(p.pts[i]); p.g.localToWorld(v); this.fx.spark(v.x, v.y, v.z, 0, 1, 0, p.colour, 0.35, 0.9); } } for (const p of k.parts) p.drop(); k.root.removeFromParent(); }
  // True when the message is dealt with here.
  hears(m) {
    switch (m.t) {
      case 'mark': this.born(m); return true; case 'fuse': this.fuse(m); return true; case 'zap': this.zap(m); return true;
      case 'clash': this.kill(m.id); this.fx.boom(V(...m.at), 5, '#ffffff'); this.snd.play('shatter'); this.caption('Rejected!', 1.4); return true;
      case 'warnink': this.fx.warn(V(...m.at), 5, Math.max(0.2, m.fly)); return true;
      case 'cat': this.cat(m.id, m.k); if (m.k === 'beaten') { const p = V(...m.at); for (let i = 0; i < 5; i++) this.fx.after(i * 0.18, () => { this.fx.ring(p, 10 + i * 12, ['#ff5ad0', '#ffd021', '#4fd0ff', '#b6f04a', '#ff7a2f'][i], 1.4); this.fx.burst(p.clone().setY(2 + i * 2), ['#ff5ad0', '#ffd021', '#4fd0ff', '#b6f04a', '#ff7a2f'][i], 80, 20, 0.6, 1.8, 3); }); } return true;
    } return false;
  }
  step(dt, t, v) {
    if (this.S.dead || this.S.menu) { if (this.on) this.end(false); if (this.armed) this.arm(false); } this.sketch(); if (!v) return; this.pot = v.i.find(p => p[0] === this.id())?.[1] ?? this.pot; const seen = new Set(), q = this.q ||= new THREE.Quaternion(), e = this.e ||= new THREE.Euler();
    for (const a of v.k) { seen.add(a[0]); const k = this.marks.get(a[0]); if (k) { k.tgt.set(a[1], a[2], a[3]); k.on = a[4]; k.met = true; } }
    for (const k of [...this.marks.values()]) {
      k.t += dt; if (!seen.has(k.id) && (k.met || k.t > 1)) { this.kill(k.id); continue; } const was = k.pos.clone(); k.pos.lerp(k.tgt, 1 - Math.exp(-14 * dt)); if (k.foe && k.cat && k.t < 1) { const m = this.mobs.get(k.cat); if (m) k.pos.set(m.pos.x, m.pos.y + 4.6, m.pos.z); } const step = was.sub(k.pos).negate(); if (step.lengthSq() > 1e-4) k.dir.lerp(step.normalize(), Math.min(1, dt * 12)).normalize(); k.root.position.copy(k.pos);
      k.parts.forEach((p, i) => {
        const g = p.g, kind = p.kind; p.u.t.value = t; p.u.show.value = Math.min(1.01, k.big ? 1.01 : k.t * 3.2); const s = Math.min(1, 0.35 + k.t * 2.5), quick = 1 - Math.exp(-9 * dt);
        if (k.big) { g.rotation.set(t * (i ? -1.3 : 0.9) + i * 1.5, t * (i ? 1.7 : -1.2), i * 0.8); g.scale.setScalar(1.25 + Math.max(0, 0.8 - k.t) + Math.sin(t * 5 + i * 3) * 0.05); return; }
        if (k.foe) { g.rotation.y = Math.atan2(this.camera.position.x - k.pos.x, this.camera.position.z - k.pos.z); g.rotation.z = Math.sin(t * 5) * 0.12; g.scale.setScalar(s * (1 + Math.sin(t * 14) * 0.04)); return; }
        if (kind === 'spear' || kind === 'snake') { q.setFromUnitVectors(X, k.dir); g.quaternion.slerp(q, k.t < 0.05 ? 1 : quick); g.scale.setScalar(s); return; }
        const flat = k.on && (kind === 'ring' || kind === 'spiral'); e.set(flat ? -Math.PI / 2 : 0, flat ? 0 : kind === 'heart' && k.on ? t * 1.6 : Math.atan2(-k.dir.x, -k.dir.z), kind === 'spiral' ? t * -5 : kind === 'star' ? t * 4 : flat ? t * 0.8 : 0, flat ? 'XYZ' : 'YXZ'); q.setFromEuler(e); g.quaternion.slerp(q, k.t < 0.05 || kind === 'spiral' || kind === 'star' || (kind === 'heart' && k.on) ? 1 : quick);
        const want = flat ? (kind === 'ring' ? 3.2 : 2.4) : kind === 'heart' ? 1 + Math.max(0, Math.sin(t * 7)) * 0.16 : 1; k.sc = (k.sc || 1) + (want - (k.sc || 1)) * quick; g.scale.setScalar(s * k.sc);
      });
      if (Math.random() < dt * (k.big ? 60 : 24)) { const p = any(k.parts), o = p.g.localToWorld(any(p.pts).clone()); this.fx.spark(o.x, o.y, o.z, (Math.random() - 0.5) * 1.5, 0.6, (Math.random() - 0.5) * 1.5, p.colour, 0.26, 0.8); }
      if (k.n.includes('spiral') && k.on && Math.random() < dt * 50) { const a = Math.random() * 6.28, d = 6 + Math.random() * 6; this.fx.spark(k.pos.x + Math.cos(a) * d, 0.4 + Math.random() * 3, k.pos.z + Math.sin(a) * d, -Math.cos(a) * d * 1.6 - Math.sin(a) * 6, 0, -Math.sin(a) * d * 1.6 + Math.cos(a) * 6, k.parts[0].colour, 0.3, 0.7); }
    }
  }
  stop() { if (this.on) { this.on = false; this.P = []; } this.armed = this.hand = false; this.wipe(); document.body.classList.remove('drawing'); $('#sketch').classList.remove('go'); for (const id of [...this.marks.keys()]) this.kill(id, true); this.pot = 1; }
  get found() { return `${this.book.size} of ${BOOK}`; }
}
