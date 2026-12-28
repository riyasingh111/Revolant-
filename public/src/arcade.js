// What the big games look and sound like: City War's posts and sky battle, Universe Jump's shards and gates,
// the scoreboard for all three, and what the announcer says. The rules are in games.js, the flying in space.js.
import * as THREE from 'three';
import { GAMES, SECTORS, POSTS, UNIVERSES, HEROES } from './shared.js';
import { HeroShip, FoeShip } from './ships.js';
import { Gate, Warp } from './gate.js';
import { col } from './fx.js';
import { Epic } from './epic.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s), OURS = '#4fd0ff', THEIRS = '#ff5a34', NOBODY = '#cfd6dc', PLAIN = { g: 1, sp: 1, size: 1, cool: 1, gray: 0 };
const TINTS = [['#7fb0ff', '#7f8cff'], ['#ffd021', '#ff3d5e'], ['#ffb35a', '#6fd8ff'], ['#7dffb0', '#4fa8ff'], ['#ff5ad0', '#52e0ff'], ['#ffd27a', '#9aa8b0']];
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; }, any = a => a[Math.floor(Math.random() * a.length)];
const SAY = {
  stars: ['Launch! Launch! Launch!', 'You have the sky. Do something loud with it.'],
  war: ['Soldiers of Volthaven, hold those posts!', 'They brought an army. We brought you.'],
  jump: ['One city. Every universe. Try to keep up.', 'Three shards, one gate, no refunds.'],
  ink: ['The Copycat has stolen every colour in town. Draw some back.', 'If you can draw it, you can throw it.'], page: ['Here they come. Draw!', 'Blank faces, full street. Draw something!'], copy: ['The Copycat is here. Hide your sketchbook!'], colour: ['A little colour comes back.', 'Look at that. Colour!'], full: ['Every colour is home again!'],
  wave: ['Returns fleet inbound!', 'Contacts, dead ahead. Break them!', 'They want the sky back. Refuse.'], boss: ['Head Office has entered the sector. All of it.'], clear: ['Sector clear. The gate is open, fly through it!', 'That is the last of them. Find the gate!'],
  siege: ['Siege Warden on the field!'], won: ['Post taken!', 'That one is ours!'], lost: ['They hold a post. Go and take it!', 'They have taken a post. Take it back!'], victory: ['Victory! The city is ours!'], defeat: ['The city has fallen. Regroup!'],
  gate: ['The gate is open. Run!', 'There is your way out. Go!'], fell: ['Out of time. This universe has thrown you out.'], over: ['The road ends here. For now.'],
};

export class Arcade {
  // g: scene, camera, fx, snd, me, S, people, mobs, world, city, send, caption, card, id, hero, ink, small, calm, store, space()
  constructor(g) { Object.assign(this, g); this.game = ''; this.v = null; this.mod = PLAIN; this.warp = new Warp(this.calm); this.group = new THREE.Group(); this.scene.add(this.group); }
  say(k, who) { const s = any(SAY[k]); this.caption(s, 4, who); this.snd.speak(s, { pitch: 0.35, rate: 0.86, urgent: true }); }
  battle() { return this.epic ||= new Epic(this); }
  best(k, n) { const was = +this.store.get('best.' + k, 0) || 0; if (n > was) this.store.set('best.' + k, n); return n > was; }

  start(game) {
    this.stop(); this.game = game; this.v = null; this.u = -1; this.post = null; this.flew = 0; document.body.classList.add('gaming'); document.body.classList.toggle('space', game === 'stars'); document.body.classList.toggle('inking', game === 'ink'); document.body.classList.toggle('epic', game === 'epic'); if (game === 'epic') this.battle(); this.bar(); if (game === 'epic') this.epic.start(); else this.say(game);
    if (game === 'war') this.front(); if (game === 'jump') { this.shardG ||= new THREE.OctahedronGeometry(1, 0); this.beamG ||= new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0); }
  }
  stop() {
    this.epic?.stop(); this.rain(false); this.pen?.stop(); this.warp.stop(); this.shards?.forEach(o => { o.g.removeFromParent(); o.m.dispose(); o.b.dispose(); }); this.shards = null; this.gate?.dispose(); this.gate = null; this.planes?.forEach(p => p.s.dispose()); this.planes = null; this.posts?.forEach(p => { p.g.removeFromParent(); p.own.forEach(m => { m.map?.dispose(); m.dispose(); }); }); this.posts = null; this.smoke?.forEach(s => { s.m.removeFromParent(); s.m.material.dispose(); }); this.smoke = null;
    if (this.mod.look) this.ink(false); this.mod = PLAIN; this.game = ''; this.v = null; $('#gamebar').replaceChildren(); $('#gamebar').hidden = true; document.body.classList.remove('gaming', 'space', 'inking', 'epic');
  }

  // ---------- Scoreboard ----------
  bar() {
    const b = $('#gamebar'); b.hidden = false; b.className = this.game;
    if (this.game === 'epic') this.epic.bar(b); else if (this.game === 'war') { const side = (c, n) => { const d = el('div', undefined, 'side ' + c), t = el('b', '150'), i = el('i'), s = el('s'); i.append(s); d.append(el('small', n), t, i); return { d, t, s }; }, a = side('us', 'Volthaven'), z = side('foes', 'The Returns'), mid = el('div', undefined, 'posts'), p = POSTS.map(o => { const e = el('span', o.n), u = el('u'); e.prepend(u); mid.append(e); return { e, u }; }); b.replaceChildren(a.d, mid, z.d); this.ui = { a, z, p }; }
    else if (this.game === 'jump') { const lives = el('span', '', 'lives'), clock = el('b'), got = el('span', '', 'got'), n = el('span', '', 'n'); b.replaceChildren(lives, clock, got, n); this.ui = { lives, clock, got, n }; } else if (this.game === 'ink') { const n = el('span', 'Ink'), i = el('i'), s = el('s'), hues = el('span', '', 'hues'), book = el('span', '', 'n'); i.append(s); hues.append(...[0, 1, 2].map(() => el('u'))); b.replaceChildren(n, i, hues, book); this.ui = { s, hues, book }; } else { const w = el('span', '', 'n'); b.replaceChildren(w); this.ui = { w }; }
  }
  draw() {
    const v = this.v, u = this.ui, put = (e, s) => { if (e.textContent !== s) e.textContent = s; }; if (!v) return;
    if (this.game === 'epic') this.epic.draw(); else if (this.game === 'war') { put(u.a.t, String(v.l[0])); put(u.z.t, String(v.l[1])); u.a.s.style.transform = `scaleX(${v.l[0] / 150})`; u.z.s.style.transform = `scaleX(${v.l[1] / 150})`; v.p.forEach(([k, own], i) => { u.p[i].e.className = own > 0 ? 'us' : own < 0 ? 'foes' : ''; u.p[i].u.style.height = Math.abs(k) * 100 + '%'; u.p[i].u.style.background = k > 0 ? OURS : THEIRS; }); }
    else if (this.game === 'jump') { put(u.lives, '♥'.repeat(v.v) + '♡'.repeat(Math.max(0, 3 - v.v))); u.lives.setAttribute('aria-label', v.v + ' lives'); put(u.clock, Math.floor(v.c / 60) + ':' + String(v.c % 60).padStart(2, '0')); u.clock.classList.toggle('low', v.c <= 10 && !v.over); put(u.got, v.s.map(s => (s[3] ? '◆' : '◇')).join('')); put(u.n, v.n + (v.n === 1 ? ' universe crossed' : ' universes crossed')); }
    else if (this.game === 'ink') { u.s.style.transform = `scaleX(${this.pen.pot})`; const k = this.colours(); [...u.hues.children].forEach((e, i) => e.classList.toggle('on', i < k)); u.hues.setAttribute('aria-label', k + ' of 3 colours back'); put(u.book, 'Sketchbook ' + this.pen.found); }
    else put(u.w, (v.w ? 'Wave ' + v.w + ', ' : '') + Math.round(this.me.vel.length()) * 10 + ' km/h');
  }
  colours() { const v = this.v; return !v || (!v.d && !v.f) ? 0 : v.d % 3 || (v.f ? 0 : 3); }
  goal() {
    if (this.game === 'epic') return this.epic.goal(); const v = this.v, S = this.S; if (!v) return GAMES[this.game].name;
    if (this.game === 'ink') return S.boss ? 'Beat the Copycat. Fuse two drawings!' : S.left > 0 ? `${S.left} left` : v.f ? 'Get ready to draw' : S.next ? (v.d ? `More in ${S.next}` : `They come in ${S.next}. Try drawing!`) : 'Get ready to draw';
    if (this.game === 'stars') return v.gate ? 'Fly through the gate' : S.boss ? 'Break the Head Office' : v.i ? 'Fleet inbound' : S.left > 0 ? `${S.left} ship${S.left > 1 ? 's' : ''} left` : S.next ? `Fleet arrives in ${S.next}` : 'Get ready';
    if (this.game === 'war') { if (!v.on) return v.c ? `The battle starts in ${v.c}` : 'Get ready'; const mine = v.p.filter(p => p[1] > 0).length, n = this.standing(); return n >= 0 && v.p[n][1] <= 0 ? `Taking post ${POSTS[n].n}` : n >= 0 && mine < 3 ? `Post ${POSTS[n].n} is ours. Take another` : mine === 3 ? 'All posts ours. Hold them!' : 'Take and hold the posts'; }
    return v.over ? `A new run starts in ${v.over}` : v.gate ? 'Reach the gate!' : `Shards: ${v.s.filter(s => s[3]).length} of 3`;
  }
  where() { if (this.game === 'epic') return this.epic.where(); const v = this.v; return this.game === 'stars' ? SECTORS[v?.s || 0] : this.game === 'ink' ? `Living Ink, page ${Math.max(1, v?.w || 1)}` : this.game === 'war' ? `City War, round ${v?.n || 1}` : UNIVERSES[v?.u || 0].name; }
  standing() { return POSTS.findIndex(p => Math.hypot(p.x - this.me.pos.x, p.z - this.me.pos.z) < 14); }
  // Where the marker points.
  target() {
    if (this.game === 'epic') return this.epic.target(); const v = this.v, p = this.me.pos; if (!v) return null; if (this.game === 'ink') { const b = this.S.boss; return b ? { x: b.pos.x, y: b.pos.y + 2, z: b.pos.z } : null; } const near = a => a.reduce((b, o) => (!b || Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? o : b), null);
    if (this.game === 'war') return this.standing() >= 0 ? null : near(POSTS.filter((o, i) => v.p[i][1] <= 0).map(o => ({ x: o.x, y: 10, z: o.z })));
    if (v.over || this.warp.busy) return null; return v.gate ? { x: v.gate[0], y: 5, z: v.gate[2] } : near(v.s.filter(s => !s[3]).map(s => ({ x: s[0], y: s[1], z: s[2] })));
  }
  map(dot, x) {
    if (this.game === 'epic') return this.epic.dots(dot, x); const v = this.v; if (!v || this.game === 'stars') return; if (this.game === 'ink') { for (const k of this.pen.marks.values()) dot(k.pos, k.parts[0].colour, k.big ? 8 : 5); return; }
    if (this.game === 'war') POSTS.forEach((p, i) => { const own = v.p[i][1]; x.strokeStyle = own > 0 ? OURS : own < 0 ? THEIRS : NOBODY; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.z, 14, 0, 7); x.stroke(); });
    else { for (const s of v.s) if (!s[3]) dot({ x: s[0], z: s[2] }, '#7fe8ff', 5); if (v.gate) dot({ x: v.gate[0], z: v.gate[2] }, '#ffffff', 7); }
  }

  // ---------- City War ----------
  front() {
    const flag = (n, c) => { const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = 256; k.height = 160; x.fillStyle = c; x.fillRect(0, 0, 256, 160); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 160); x.lineTo(150, 160); x.fill(); x.fillStyle = '#fff'; x.font = '700 124px Bahnschrift, sans-serif'; x.textAlign = 'center'; x.fillText(n, 100, 124); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.ringG ||= new THREE.CircleGeometry(14, 72).rotateX(-Math.PI / 2); this.poleG ||= new THREE.CylinderGeometry(0.07, 0.11, 11, 12).translate(0, 5.5, 0); this.footG ||= new THREE.CylinderGeometry(0.9, 1.2, 0.5, 8).translate(0, 0.25, 0); this.lightG ||= new THREE.CylinderGeometry(1.1, 1.6, 150, 24, 1, true).translate(0, 75, 0); this.bagG ||= (() => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.52, 0.2, 0.3); return g; })(); this.bagM ||= new THREE.MeshStandardMaterial({ color: '#8a7a5c', roughness: 1 }); this.poleM ||= new THREE.MeshStandardMaterial({ color: '#8d949a', roughness: 0.4, metalness: 0.8 });
    this.posts = POSTS.map(p => {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); this.group.add(g);
      const disc = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(NOBODY) }, k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform vec3 c;uniform float k,t;void main(){float r=length(p),a=atan(p.x,p.y)/6.2832+.5;float edge=smoothstep(.22,.0,abs(r-13.6)),arc=smoothstep(.45,.3,abs(r-12.7))*step(a,k),dash=smoothstep(.12,.0,abs(r-11.8))*step(.5,fract(a*40.+t*.12));float wave=pow(fract(r/14.-t*.35),6.)*.16*smoothstep(14.,9.,r);gl_FragColor=vec4(c*(edge*1.6+arc*2.4+dash*.7+wave),1.);}' });
      const light = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(NOBODY) } }, vertexShader: 'varying float y;varying vec3 n,e;void main(){y=position.y/150.;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float y;varying vec3 n,e;uniform vec3 c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*pow(f,2.)*pow(max(1e-5,1.-y),1.6)*smoothstep(3.,16.,length(e))*.6,1.);}' });
      const cloth = new THREE.MeshStandardMaterial({ map: flag(p.n, '#5f676d'), side: THREE.DoubleSide, roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 0.55 }), flagG = new THREE.PlaneGeometry(3.6, 2.2, 14, 6).translate(1.9, 9.6, 0), banner = new THREE.Mesh(flagG, cloth), ring = new THREE.Mesh(this.ringG, disc); ring.position.y = 0.07; cloth.emissiveMap = cloth.map; banner.castShadow = true;
      const pole = new THREE.Mesh(this.poleG, this.poleM), foot = new THREE.Mesh(this.footG, this.bagM), beam = new THREE.Mesh(this.lightG, light); pole.castShadow = true; g.add(ring, pole, foot, beam, banner);
      const bags = new THREE.InstancedMesh(this.bagG, this.bagM, 144), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); let n = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { const a = (i + (row % 2) * 0.5) / 9 * 1.35 + 0.1, r = 2.9, x = sx * (9.4 - Math.cos(a) * r + 1.6), z = sz * (9.4 - Math.sin(a) * r + 1.6); Q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-Math.cos(a) * sz, Math.sin(a) * sx) + Math.PI / 2 + (i * 7 % 3 - 1) * 0.12); bags.setMatrixAt(n++, M.compose(V(x, 0.18 + row * 0.31, z), Q, V(1, 1, 1))); } bags.castShadow = bags.receiveShadow = true; g.add(bags);
      return { g, disc, light, cloth, banner, flagG, name: p.n, flag, own: [disc, light, cloth], base: flagG.attributes.position.array.slice(), is: 0 };
    });
    // Ships fight overhead, and smoke stands over the roofs.
    this.planes = Array.from({ length: this.small ? 4 : 7 }, (_, i) => { const ours = i % 2 === 0, s = ours ? new HeroShip('#3fbfff') : new FoeShip('dart'); s.root.scale.setScalar(1.7); this.group.add(s.root); return { s, ours, a: Math.random() * 6.28, r: 55 + Math.random() * 60, y: 58 + Math.random() * 45, v: (ours ? 1 : -1) * (0.36 + Math.random() * 0.2), cx: Math.random() * 60 - 30, cz: Math.random() * 60 - 30, cd: Math.random() * 3, ph: Math.random() * 6 }; });
    const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = k.height = 128; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = Math.random() * 30, r = 14 + Math.random() * 22, X = 64 + Math.cos(a) * d, Y = 64 + Math.sin(a) * d, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } this.puff ||= new THREE.CanvasTexture(k);
    this.smoke = []; for (const [sx, sz] of [[4, -112], [96, 2], [-104, -3], [62, -100]]) for (let i = 0; i < (this.small ? 5 : 9); i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puff, color: '#2a2624', transparent: true, depthWrite: false, rotation: Math.random() * 6 })); this.group.add(m); this.smoke.push({ m, x: sx, z: sz, t: i / (this.small ? 5 : 9) }); }
  }
  stepWar(dt, t) {
    const v = this.v, fx = this.fx;
    this.posts.forEach((p, i) => {
      const [k, own] = v ? v.p[i] : [0, 0], c = own > 0 ? OURS : own < 0 ? THEIRS : Math.abs(k) > 0.03 ? (k > 0 ? OURS : THEIRS) : NOBODY; p.disc.uniforms.c.value.set(c); p.disc.uniforms.k.value = Math.abs(k); p.disc.uniforms.t.value = t; p.light.uniforms.c.value.set(own ? c : NOBODY);
      if (p.is !== own) { p.is = own; p.cloth.map.dispose(); p.cloth.map = p.cloth.emissiveMap = p.flag(p.name, own > 0 ? '#1583b8' : own < 0 ? '#b8371a' : '#5f676d'); } const a = p.flagG.attributes.position, b = p.base; for (let j = 0; j < a.count; j++) { const x = b[j * 3], w = Math.max(0, x - 0.1); a.setXYZ(j, x - w * 0.06, b[j * 3 + 1] - w * w * 0.02 + Math.sin(t * 4 - x * 1.7) * 0.05 * w, Math.sin(t * 5 - x * 2.1 + i) * 0.13 * w); } a.needsUpdate = true; p.flagG.computeVertexNormals(); p.banner.rotation.y = Math.sin(t * 0.3 + i) * 0.25;
    });
    for (const p of this.planes) {
      p.a += p.v * dt; const y = p.y + Math.sin(t * 0.5 + p.ph) * 13, q = p.s.root.position; q.set(p.cx + Math.cos(p.a) * p.r, y, p.cz + Math.sin(p.a) * p.r); const s = Math.sign(p.v), yaw = Math.atan2(Math.sin(p.a) * s, -Math.cos(p.a) * s); p.s.root.rotation.set(Math.cos(t * 0.5 + p.ph) * 0.2, yaw, 0, 'YXZ'); (p.s.tilt || p.s.body).rotation.z = s * -0.75; if (p.ours) p.s.thrust(0.8, t); else p.s.flame.material.uniforms.t.value = t;
      if ((p.cd -= dt) < 0) { p.cd = 1.4 + Math.random() * 3; const o = any(this.planes.filter(z => z.ours !== p.ours)), b = o.s.root.position; for (let i = 0; i < 4; i++) fx.after(i * 0.09, () => { if (this.game !== 'war') return; fx.beam(q.clone(), b.clone().add(V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9)), p.ours ? OURS : THEIRS, 0.14, 0.12); }); this.snd.play('zap', 0.05); if (Math.random() < 0.16) { fx.boom(b.clone(), 9, '#ff9a4a'); fx.burst(b, '#ff9a4a', 40, 16, 1, 1.3); this.snd.play('boom', 0.22); o.a += 2.4; } }
    }
    for (const s of this.smoke) { s.t = (s.t + dt * 0.045) % 1; s.m.position.set(s.x + s.t * 26, 6 + s.t * 105, s.z + s.t * 9); s.m.scale.setScalar(12 + s.t * 52); s.m.material.opacity = Math.min(1, s.t * 6) * (1 - s.t) * 0.95; s.m.material.rotation += dt * 0.05; }
  }

  // ---------- Universe Jump ----------
  arrive(u, quick) { // everything the new universe changes about you and the city
    const U = UNIVERSES[u], was = !!this.mod.look; this.u = u; this.mod = { ...PLAIN, ...U }; this.world.snap(); this.world.setRealm(U.realm); this.S.realm = U.realm; if (was !== !!U.look) this.ink(!!U.look); this.shut(); this.me.model.fresh = true; if (!quick) this.fx.burst(this.me.pos, TINTS[u][0], 90, 14, 0.4, 1); this.card(U.line, U.name);
  }
  shut() { this.shards?.forEach(o => { o.g.removeFromParent(); o.m.dispose(); o.b.dispose(); }); this.shards = null; this.gate?.dispose(); this.gate = null; }
  // Streaks of rain in a box that travels with the camera.
  rain(on, t) {
    if (!on) { if (this.wet) this.wet.visible = false; return; }
    if (!this.wet) {
      const n = this.small ? 700 : 1500, P = new Float32Array(n * 6), E = new Float32Array(n * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const p = [Math.random(), Math.random(), Math.random()]; P.set([...p, ...p], i * 6); E[i * 2 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('end', new THREE.BufferAttribute(E, 1));
      this.wet = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: V() } }, vertexShader: 'attribute float end;uniform float t;uniform vec3 c;varying float a;varying vec3 k;void main(){vec3 B=vec3(44.,24.,44.);vec3 p=position*B;p.y-=t*(24.+position.x*8.);p=mod(p-c+B*.5,B)-B*.5+c;p+=vec3(.05,.75,.02)*end;vec4 q=viewMatrix*vec4(p,1.);float d=-q.z;a=(1.-end*.8)*smoothstep(1.,5.,d)*smoothstep(24.,12.,d)*step(.05,p.y);k=mix(vec3(.45,.72,1.),vec3(1.,.4,.85),step(.7,position.z));gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float a;varying vec3 k;void main(){gl_FragColor=vec4(k*a*.7,1.);}' })); this.wet.frustumCulled = false; this.group.add(this.wet);
    }
    this.wet.visible = true; this.wet.material.uniforms.t.value = t % 1000; this.wet.material.uniforms.c.value.copy(this.camera.position);
  }
  haloM(c) { const k = this.halos ||= {}; return k[c] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 n,e;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,e;uniform vec3 c;void main(){float f=max(0.,-dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*1.5,pow(f,3.)*.5+smoothstep(.35,.0,f)*smoothstep(.0,.2,f)*.5);}' }); }
  stepJump(dt, t) {
    const v = this.v, me = this.me; if (!v) return; if (v.u !== this.u && !this.warp.busy) this.arrive(v.u, this.u < 0); this.rain(this.mod.realm === 7, t); if (v.u !== this.u) return; const [a, b] = TINTS[this.u], big = this.mod.size, dead = this.S.dead;
    if (!this.shards) this.shards = v.s.map(([x, y, z]) => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: a, emissive: a, emissiveIntensity: 1.7, roughness: 0.08, metalness: 0, clearcoat: 1, flatShading: true }), bm = new THREE.MeshBasicMaterial({ color: col(a, 1.4), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), c = new THREE.Mesh(this.shardG, m), beam = new THREE.Mesh(this.beamG, bm); c.scale.set(0.55, 1.15, 0.55).multiplyScalar(Math.min(2.4, big)); c.castShadow = true; beam.scale.set(0.14 * Math.sqrt(big), 90, 0.14 * Math.sqrt(big)); const halo = new THREE.Mesh(this.ballG ||= new THREE.SphereGeometry(1, 24, 16), this.haloM(a)); halo.scale.setScalar(2.4 * Math.min(2, big)); g.add(c, beam, halo); g.position.set(x, y, z); this.group.add(g); return { g, c, m, b: bm, sent: 0 }; });
    v.s.forEach(([x, y, z, got], i) => { const o = this.shards[i]; if (!o) return; o.g.visible = !got; if (got) return; o.c.rotation.y = t * 1.6 + i; o.c.position.y = Math.sin(t * 2 + i) * 0.2; if (Math.random() < dt * 9) this.fx.spark(x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 1.6, 0, 1.2, 0, a, 0.2, 0.9); if (!dead && t > o.sent && Math.hypot(x - me.pos.x, z - me.pos.z) < 2.4 + big * 1.1 && y > me.pos.y - 2.2 && y < me.pos.y + 1.9 * big + 2.2) { o.sent = t + 0.4; this.send({ t: 'take', i }); } });
    if (v.gate && !this.gate) { this.gate = new Gate(5.2, a, b); this.gate.root.position.set(v.gate[0], 6, v.gate[2]); this.gate.root.rotation.y = Math.atan2(me.pos.x - v.gate[0], me.pos.z - v.gate[2]); this.group.add(this.gate.root); this.snd.play('ult', 0.5); } if (!v.gate && this.gate && !this.warp.busy) { this.gate.dispose(); this.gate = null; }
    if (this.gate) { this.gate.update(dt, t); if (!dead && !this.warp.busy && t > (this.asked || 0) && this.gate.u.open.value > 0.5 && Math.hypot(v.gate[0] - me.pos.x, v.gate[2] - me.pos.z) < 3.6 + big && me.pos.y < 12) { this.asked = t + 0.7; this.send({ t: 'go' }); } }
    if (v.c <= 10 && v.c !== this.tick && !v.over) { this.tick = v.c; this.snd.play('tick', 0.5); }
  }

  // ---------- Every frame, and every message ----------
  step(dt, t) {
    this.v = this.S.g || this.v; const sp = this.space(); if (this.game === 'epic') this.epic.step(dt, t); else if (this.game === 'war') this.stepWar(dt, t); else if (this.game === 'jump') this.stepJump(dt, t);
    else if (this.game === 'ink') { this.pen.step(dt, t, this.v); this.mod = this.inkMod ||= { ...PLAIN }; this.mod.gray = [0.93, 0.62, 0.3, 0][this.colours()]; if (this.v) this.rain(this.world.realm === 7, t); }
    else if (sp?.on && this.v && !this.warp.busy) { if (this.v.s !== sp.sky.sector) sp.sky.set(this.v.s); if (this.v.gate && !sp.gate) sp.openAt(this.v.gate); if (!this.v.gate && sp.gate) sp.shut(); }
    const k = this.warp.update(this.camera, dt); if (k > 0) { this.camera.fov += (150 - this.camera.fov) * k * 0.35; this.camera.updateProjectionMatrix(); } this.draw();
  }
  // True when the message is dealt with here.
  hear(m) {
    const sp = this.space(), fx = this.fx, me = this.me; if (this.game === 'epic') return this.epic.hear(m); if (this.game === 'stars' && sp.hear(m)) return true;
    if (this.game === 'ink') { if (this.pen.hears(m)) return true;
      if (m.t === 'wave') { this.S.wave = m.n; if (this.world.realm !== m.realm) { this.world.setRealm(this.S.realm = m.realm); } this.say(m.boss ? 'copy' : 'page'); this.snd.play('horn'); return true; }
      if (m.t === 'clear') { this.best('ink', m.n); const full = m.n % 3 === 0; this.say(full ? 'full' : 'colour'); if (full) this.card('You drew it all back', 'In full colour'); this.snd.play('chime'); fx.ring(me.pos, 60, this.colour(this.id()), 1.6); return true; } }
    switch (m.t) {
      case 'wave': this.S.wave = m.n; this.say(m.boss ? 'boss' : 'wave'); this.snd.play('horn'); return true;
      case 'clear': if (this.best('stars', m.n)) this.newBest = m.n; this.say('clear'); return true;
      case 'warp': { const at = m.at; me.line = null; me.car = -1; this.snd.play('ult', 0.8);
        if (this.game === 'stars') { const L = sp.sky.look.gate; this.warp.go(sp.scene, L[0], L[1], () => { sp.shut(); sp.sky.set(m.to); sp.home(at); this.card('You have crossed into', SECTORS[m.to]); }); }
        else { const [a, b] = TINTS[m.to]; if (m.fell) this.say('fell'); this.warp.go(this.scene, a, b, () => { me.pos.set(at[0] + (Math.random() - 0.5) * 6, 0, at[2]); me.vel.set(0, 0, 0); me.cy = me.yaw = 0; me.fly = 0; this.arrive(m.to); this.best('jump', this.S.g?.n || 0); }); } return true; }
      case 'warstart': this.card(`Round ${m.n}`, 'City War'); this.say('war'); this.snd.play('horn'); if (this.world.realm !== [0, 2, 5][(m.n - 1) % 3]) this.world.setRealm(this.S.realm = [0, 2, 5][(m.n - 1) % 3]); return true;
      case 'siege': this.say('siege'); this.snd.play('horn', 0.7); return true;
      case 'post': { const p = POSTS[m.i], c = m.own > 0 ? OURS : THEIRS, q = V(p.x, 0.2, p.z); for (let i = 0; i < 3; i++) fx.after(i * 0.16, () => fx.ring(q, 15 + i * 5, c, 0.9)); fx.burst(V(p.x, 9, p.z), c, 90, 13, 0.45, 1.3); this.say(m.own > 0 ? 'won' : 'lost', 'Post ' + p.n); this.snd.play(m.own > 0 ? 'chime' : 'horn', 0.8); return true; }
      case 'warend': this.card(m.win ? 'The posts are yours' : 'They took the city this time', m.win ? 'Victory' : 'Defeat'); this.say(m.win ? 'victory' : 'defeat'); if (m.win) { this.best('war', this.v?.n || 1); for (let i = 0; i < 14; i++) fx.after(i * 0.25, () => { const q = V(me.pos.x + (Math.random() - 0.5) * 70, 30 + Math.random() * 25, me.pos.z - 20 - Math.random() * 40), c = any(['#ffd021', OURS, '#ff6fa8', '#b6f04a']); fx.burst(q, c, 90, 17, 0.55, 1.5, 4); this.snd.play('boom', 0.12); }); } return true;
      case 'shard': { const p = V(...m.p); fx.burst(p, TINTS[Math.max(0, this.u)][0], 80, 10, 0.4, 1); fx.ring(p, 5, TINTS[Math.max(0, this.u)][0], 0.7); this.snd.play('chime'); const who = this.people.get(m.by); if (m.left) this.caption(`${m.by === this.id() ? 'Shard!' : (who?.name || 'A friend') + ' found a shard.'} ${m.left} to go.`, 2); return true; }
      case 'gate': this.say('gate'); return true;
      case 'jumpend': { const top = this.best('jump', m.n); if (top) this.snd.call('best', true); this.card(top ? 'Your best run yet' : `Your best is ${this.store.get('best.jump', 0)}`, m.n + (m.n === 1 ? ' universe' : ' universes')); this.say('over'); return true; }
    }
    return false;
  }
}
export const heroColour = h => HEROES[h].color;
