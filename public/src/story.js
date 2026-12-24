// The people you love in Volthaven. Solo only. Progress is saved in this browser.
import * as THREE from 'three';
import { Hero, ANIM } from './actors.js';
import { groundAt, streetSpot, rayCity } from './shared.js';
import { FAMILY } from './horizon.js';

export const PEOPLE = {
  wren: {
    name: 'Wren Adair', job: 'Tram driver, 29', color: '#ff9d6b',
    chat: [
      ['You jumped over my tram. I had passengers. One of them clapped.', ['Tell them I bow', 1, 'She was eighty. She has asked for your number.'], ['Sorry about that', 1, 'Do not be sorry. It was the best Tuesday this line ever had.']],
      ['Last stop is empty at midnight. I turn the lights off and look at the harbour.', ['Save me a seat', 2, 'Front row. Bring something hot to drink.'], ['Sounds lonely', 1, 'It was. Then someone started landing on my roof.']],
      ['Do you ever get scared up there?', ['Every single time', 2, 'Good. I would worry about someone who was not.'], ['Only of losing people', 2, 'Then hold on tight. I plan to.']],
      ['I am on the high line tonight. If you look up, I am the one waving.', ['I always look up', 2, 'I know. That is sort of the problem. I like it.'], ['Be careful', 1, 'You first.']],
    ],
    fall: 'The high line snapped. I am falling. Please...', saved: 'You looked up.', bye: 'I was never afraid on your side of the sky. Go home. Someone else is waving.',
  },
  idris: {
    name: 'Idris Sol', job: 'Night paramedic, 31', color: '#7fd6c2',
    chat: [
      ['You left before I could check that shoulder. Heroes make terrible patients.', ['It only hurts a lot', 1, 'That is a medical term. It means sit down.'], ['You were worried?', 2, 'Professionally. Mostly.']],
      ['Sixteen hours on shift. I have eaten half a biscuit.', ['I am bringing noodles', 2, 'Okra and Sons, extra chilli. I may cry.'], ['Go to sleep', 1, 'You go to sleep.']],
      ['I keep a list of everyone who made it. It is longer because of you.', ['Because of us', 2, 'Us. I like how that looks written down.'], ['Who is at the top?', 1, 'A certain idiot with a bad shoulder.']],
      ['Rooftop evacuation tonight. When it is over, I want to say something in person.', ['Say it now', 1, 'No. I want to see your face.'], ['I will be there', 2, 'You always are.']],
    ],
    fall: 'The roof went. I got the others out. I could not...', saved: 'Put your name on my list again.', bye: 'You cannot save everyone. You taught me to try anyway. Keep the list going for me.',
  },
  mika: {
    name: 'Mika Rao', job: 'Radio 88 host, 27', color: '#d9ef6e',
    chat: [
      ['Caller on line two says you are a menace. I told him you have nice boots.', ['Tell him hello', 1, 'He hung up. Coward. The boots stand.'], ['You noticed my boots', 2, 'I notice everything. It is radio. I have no pictures.']],
      ['I play one song at 3 a.m. for whoever is still awake. It has been for you lately.', ['I heard it', 2, 'I hoped so. I nearly said your name.'], ['Play it again', 1, 'Every night, until you complain.']],
      ['If the city stopped needing you, what would you do?', ['Listen to the radio', 2, 'Wrong. You would be sitting next to me, off air.'], ['I do not know', 1, 'Then we will find out together.']],
      ['Broadcasting from the mast tonight. Best signal in the city. Worst ladder.', ['Hold the rail', 1, 'With both hands. Writing this with my nose.'], ['I will be listening', 2, 'Then I will say something worth hearing.']],
    ],
    fall: 'The mast is coming down and I am on it. If you can hear me...', saved: 'Dead air is over. Hello, you.', bye: 'This is Mika Rao, signing off. Leave the radio on. That is where I will be.',
  },
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s);
const el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };

export class Story {
  constructor(o) { // o: scene, fx, snd, city, me, S, send, caption, realm, store
    Object.assign(this, o); this.scene3 = null; this.npc = null; this.memorial = null;
    try { this.d = JSON.parse(this.store.get('story', '')) || null; } catch { this.d = null; }
    if (!this.d || (this.d.who && !Object.hasOwn(PEOPLE, this.d.who))) this.reset();
    try { this.f = JSON.parse(this.store.get('family', '')); } catch { } if (!this.f?.nan) this.f = { open: 1, nan: { step: 0, log: [] }, pip: { step: 0, log: [] } };
  }
  reset() { this.d = { who: null, bond: 0, step: 0, open: 1, state: 'alive', fell: false, log: [] }; this.save(); }
  save() { this.store.set('story', JSON.stringify(this.d)); }
  saveFamily() { this.store.set('family', JSON.stringify(this.f)); }
  more() { this.f.open = Math.min(4, this.f.open + 1); this.saveFamily(); if (this.d.who && this.d.state === 'alive') { this.d.open = Math.min(this.p.chat.length, this.d.open + 1); this.save(); } } // everyone writes again
  waiting(k) { return this.f[k].step < Math.min(this.f.open, FAMILY[k].chat.length); }
  get p() { return PEOPLE[this.d.who]; }
  get busy() { return this.phase === 'held' || this.phase === 'bye' || this.phase === 'hold'; }
  get target() { return this.phase === 'fall' ? this.npc.pos : this.phase === 'lost' ? this.npc.pos : null; }
  get unread() { return this.S.room?.kind === 'solo' && (this.waiting('nan') || this.waiting('pip') || !this.d.who || (this.d.state === 'alive' && this.d.step < Math.min(this.d.open, this.p.chat.length))); }

  // ---------- Phone ----------
  draw() {
    const box = $('#phone-body'), d = this.d; box.replaceChildren();
    if (this.S.playing && this.S.room.kind !== 'solo') { box.append(el('p', 'The story of the people you love happens in solo play.', 'hint')); return; }
    const nav = el('nav'); for (const [k, name, dot] of [['love', d.who ? this.p.name.split(' ')[0] : 'Someone', d.who ? d.state === 'alive' && d.step < Math.min(d.open, this.p.chat.length) : true], ['nan', 'Nan', this.waiting('nan')], ['pip', 'Pip', this.waiting('pip')]]) { const b = el('button', name, dot ? 'dot' : ''); b.type = 'button'; b.setAttribute('aria-pressed', (this.tab || 'love') === k); b.onclick = () => { this.tab = k; this.draw(); }; nav.append(b); } box.append(nav);
    if (this.tab === 'nan' || this.tab === 'pip') return this.drawFamily(box, this.tab);
    if (!d.who) {
      box.append(el('p', 'Three people have your number. Who do you write back to?', 'hint'));
      for (const [k, p] of Object.entries(PEOPLE)) { const b = el('button', undefined, 'person'); b.type = 'button'; b.style.setProperty('--c', p.color); b.append(el('b', p.name), el('small', p.job), el('span', p.chat[0][0])); b.onclick = () => { this.choosePartner(k); this.draw(); }; box.append(b); }
      return;
    }
    const p = this.p; const head = el('header'); head.style.setProperty('--c', p.color); head.append(el('b', p.name), el('small', d.state === 'lost' ? 'Last seen: the night of the fall' : p.job));
    const hearts = el('i', undefined, 'bond'); hearts.style.setProperty('--b', Math.min(1, d.bond / 10)); hearts.title = 'Bond'; head.append(hearts); box.append(head);
    const log = el('div', undefined, 'thread'); for (const [who, s] of d.log) log.append(el('p', s, who)); box.append(log);
    if (d.state === 'lost') {
      const f = el('form', undefined, 'unsent'), i = el('input'), b = el('button', 'Send'); i.maxLength = 160; i.placeholder = 'Say what you did not get to say'; i.setAttribute('aria-label', 'Unsent message'); f.append(i, b);
      f.onsubmit = e => { e.preventDefault(); if (!i.value.trim()) return; d.log.push(['me unsent', i.value.trim()]); d.log = d.log.slice(-60); this.save(); this.draw(); $('.unsent input').focus(); };
      const again = el('button', 'Begin a new story', 'quiet'); again.type = 'button'; again.onclick = () => { this.reset(); this.dropMemorial(); this.changed?.(); this.draw(); };
      box.append(f, el('p', 'Only you can read these. They stay on this computer.', 'hint'), again);
    } else if (d.step < Math.min(d.open, p.chat.length)) {
      const [them, ...opts] = p.chat[d.step]; log.append(el('p', them, 'them'));
      const c = el('div', undefined, 'choices'); for (const [you, n, back] of opts) { const b = el('button', you); b.type = 'button'; b.onclick = () => { d.log.push(['them', them], ['me', you], ['them', back]); d.bond += n; d.step++; this.save(); this.snd.play('ui'); this.draw(); }; c.append(b); } box.append(c);
    } else box.append(el('p', d.step < p.chat.length ? 'Close another rift. They will write again.' : 'They are thinking of you.', 'hint'));
    log.scrollTop = log.scrollHeight;
  }

  choosePartner(k) { if (this.d.who !== k || this.d.state === 'lost') { this.reset(); this.dropMemorial(); this.d.who = k; this.save(); } this.changed?.(); }
  drawFamily(box, k) {
    const p = FAMILY[k], f = this.f[k], head = el('header'), log = el('div', undefined, 'thread'); head.style.setProperty('--c', p.color); head.append(el('b', p.name), el('small', p.job)); box.append(head, log); for (const [who, s] of f.log) log.append(el('p', s, who));
    if (this.waiting(k)) { const [them, ...opts] = p.chat[f.step], c = el('div', undefined, 'choices'); log.append(el('p', them, 'them')); for (const [you, back] of opts) { const b = el('button', you); b.type = 'button'; b.onclick = () => { f.log.push(['them', them], ['me', you], ['them', back]); f.step++; this.saveFamily(); this.snd.play('ui'); this.draw(); }; c.append(b); } box.append(c); }
    else box.append(el('p', f.step < p.chat.length ? 'Finish a chapter, a dinner or a rift. They will write again.' : 'All quiet at home. That is a good thing.', 'hint'));
    log.scrollTop = log.scrollHeight;
  }

  // ---------- Events ----------
  enter() { this.end(); if (this.S.room.kind === 'solo' && this.d.state === 'lost') this.placeMemorial(); }
  waveCleared(n) {
    if (this.S.room.kind !== 'solo') return; this.more(); if (!this.d.who || this.d.state !== 'alive') return;
    if (n >= 2 && this.d.step >= 2 && !this.d.fell) { this.send({ t: 'hold', s: 75 }); setTimeout(() => this.S.playing && !this.S.dead && this.S.room.kind === 'solo' && this.startFall(), 3500); }
  }
  startFall() {
    if (this.phase || !this.d.who) return;
    const m = this.me.pos; let s = streetSpot(Math.random); for (let i = 0; i < 200; i++) { const q = Math.hypot(s.x - m.x, s.z - m.z); if (q > 48 && q < 72) break; s = streetSpot(Math.random); }
    this.d.fell = true; this.save(); this.phase = 'fall'; this.t = 0;
    this.npc = { m: new Hero(this.d.who), pos: V(s.x, 125, s.z) }; this.scene.add(this.npc.m.root);
    this.say(this.p.fall, 5); this.snd.play('horn'); this.objective = 'Catch ' + this.p.name.split(' ')[0];
  }
  say(s, sec, ghost) { this.caption(s, sec, this.p.name); this.snd.speak(s, { pitch: ghost ? 0.85 : 1.1, rate: ghost ? 0.78 : 0.98, urgent: true }); }
  letterbox(on) { document.body.classList.toggle('cine', on); }
  choose(opts) { const b = $('#choice'); b.hidden = false; document.exitPointerLock?.(); b.replaceChildren(...opts.map(([s, f]) => { const x = el('button', s); x.type = 'button'; x.onclick = () => { b.hidden = true; f(); }; return x; })); b.firstChild.focus(); }

  // Returns how fast time should run.
  update(dt, t) {
    if (this.memorial) { const p = this.memorial.position; if (Math.random() < 0.25) this.fx.spark(p.x + (Math.random() - 0.5) * 0.7, 1.2, p.z + (Math.random() - 0.5) * 0.7, 0, 1.3, 0, this.p?.color || '#ffd9a0', 0.22, 1.8, -0.4); }
    if (!this.phase) return 1;
    const n = this.npc, me = this.me; this.t += dt; let speed = 1;
    if (this.phase === 'fall') {
      n.pos.y -= Math.min(14, 5 + this.t * 5) * dt; const d = n.pos.distanceTo(me.pos); n.m.root.rotation.set(Math.sin(this.t * 1.7) * 0.6 + 1.2, this.t * 0.9, 0);
      n.m.update(dt, t, { anim: ANIM.air, pitch: 0, speed: 4 }); this.fx.spark(n.pos.x, n.pos.y + 1, n.pos.z, 0, 5, 0, this.p.color, 0.25, 0.9);
      if (d < 16) speed = 0.45;
      if (d < 3.6 && !this.S.dead) this.caught(); else if (n.pos.y <= 0.3) this.lost();
    } else if (this.phase === 'held') {
      const g = groundAt(this.city, me.pos.x, me.pos.z, me.pos.y); me.pos.y = Math.max(g, me.pos.y - 5 * dt); me.vel.set(0, 0, 0); me.anim = me.pos.y > g ? ANIM.air : ANIM.hold;
      const f = V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); n.pos.copy(me.pos).addScaledVector(f, 0.44); n.m.root.rotation.set(0, me.yaw + Math.PI, 0); n.m.update(dt, t, { anim: ANIM.hold, pitch: 0.2, speed: 0 });
      if (Math.random() < 0.4) this.fx.spark(me.pos.x + (Math.random() - 0.5) * 3, me.pos.y + Math.random() * 2, me.pos.z + (Math.random() - 0.5) * 3, 0, 0.8, 0, this.p.color, 0.18, 1.6, -0.2);
    } else if (this.phase === 'lost') {
      n.m.update(dt, t, { anim: ANIM.idle, pitch: 0, speed: 0 }); const near = n.pos.distanceTo(me.pos) < 3.5;
      if (near && (me.anim & 15) === ANIM.mourn) { this.grief = (this.grief || 0) + dt; if (this.grief > 4) this.afterlife(); }
      this.objective = near ? 'Hold Z to mourn' : 'Go to ' + this.p.name.split(' ')[0];
    } else if (this.phase === 'bye') {
      me.vel.set(0, 0, 0); me.anim = ANIM.idle; const f = V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); n.pos.copy(me.pos).addScaledVector(f, 2.4 + (this.leaving ? (this.t - this.leaving) * 1.6 : 0)); n.pos.y = me.pos.y + 0.12 + Math.sin(t) * 0.06 + (this.leaving ? (this.t - this.leaving) * 0.7 : 0);
      n.m.root.rotation.set(0, me.yaw + (this.leaving ? 0 : Math.PI), 0); n.m.update(dt, t, { anim: ANIM.idle, pitch: 0, speed: 0 });
      if (Math.random() < 0.2) this.fx.spark(n.pos.x + (Math.random() - 0.5) * 1.6, n.pos.y + Math.random() * 1.8, n.pos.z + (Math.random() - 0.5), 0, 0.7, 0, '#fff1cf', 0.16, 1.4, -0.3);
      if (this.leaving && this.t - this.leaving > 6) this.finish();
    }
    if (this.npc) this.npc.m.root.position.copy(this.npc.pos);
    return speed;
  }
  caught() {
    this.phase = 'held'; this.t = 0; this.objective = ''; this.letterbox(true); this.me.fly = this.me.dash = 0; this.me.slam = false; this.me.car = -1; this.fx.ring(this.me.pos, 6, this.p.color, 0.9); this.snd.play('chime'); this.say(this.p.saved, 5); this.d.bond += 3; this.save();
    setTimeout(() => { if (this.phase !== 'held') return; this.choose([['I love you', () => this.home('I know. I have known since the first rooftop. I love you too.', 3)], ['I have got you', () => this.home('Then do not let go yet.', 2)]]); }, 4200);
  }
  home(s, n) { this.d.bond += n; this.d.log.push(['them', s]); this.save(); this.say(s, 5); this.snd.play('chime'); setTimeout(() => { this.end(); this.send({ t: 'hold', s: 6 }); }, 5200); }
  lost() {
    this.phase = 'lost'; this.t = 0; this.grief = 0; this.npc.pos.y = 0.18; this.npc.m.root.rotation.set(-1.52, 0.6, 0); this.fx.burst(this.npc.pos, '#ffffff', 60, 5, 0.3, 1.8, -0.5); this.fx.ring(this.npc.pos, 9, '#ffffff', 1.4);
    this.snd.sad = true; document.body.classList.add('grief'); this.caption('No. No, no, no.', 5); this.snd.speak('No. No, no, no.', { pitch: 0.7, rate: 0.7, urgent: true }); this.d.state = 'lost'; this.save(); this.send({ t: 'hold', s: 120 });
  }
  afterlife() {
    this.phase = 'bye'; this.t = 0; this.leaving = 0; this.objective = ''; this.place = this.npc.pos.clone(); document.body.classList.remove('grief'); this.letterbox(true); this.realm(3);
    this.npc.m.ghost(); setTimeout(() => this.phase === 'bye' && this.say(this.p.bye, 9, true), 2500);
    setTimeout(() => { if (this.phase === 'bye') this.choose([['Goodbye', () => this.part('Goodbye, love.')], ['I should have been faster', () => this.part('You came. That is all I saw.')]]); }, 10500);
  }
  part(s) { this.say(s, 5, true); this.leaving = this.t; }
  finish() { this.placeMemorial(this.place); this.end(); this.send({ t: 'hold', s: 10 }); this.caption('Their lantern will stay lit.', 5); }
  placeMemorial(p) {
    this.dropMemorial(); if (p) { this.d.at = [p.x, p.z]; this.save(); } const at = this.d.at || [12, 22], g = this.memorial = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.9 }), a = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.5, 8), stone), l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(this.p?.color || '#ffd9a0').multiplyScalar(2.2) })), h = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 8), stone);
    a.position.y = 0.25; l.position.y = 0.78; h.position.y = 1.15; g.add(a, l, h); g.position.set(at[0], 0, at[1]); g.traverse(o => { o.castShadow = o.isMesh; }); this.scene.add(g);
  }
  dropMemorial() { this.memorial?.removeFromParent(); this.memorial = null; }
  end() { this.npc?.m.dispose(); this.npc = null; this.phase = null; this.objective = ''; this.leaving = 0; this.snd.sad = false; this.letterbox(false); document.body.classList.remove('grief'); const c = $('#choice'); if (c) c.hidden = true; this.realm(null); }

  camera(cam, dt, t) {
    if (!['held', 'bye'].includes(this.phase)) return false;
    const m = this.me.pos, a = this.me.yaw + (this.phase === 'held' ? 1.25 + this.t * 0.14 : 0.62 + Math.sin(this.t * 0.12) * 0.25), eye = V(m.x, m.y + 1.45, m.z), dir = V(Math.sin(a), 0.05, Math.cos(a)).normalize(), r = this.phase === 'held' ? 2.5 : 3.6;
    cam.position.copy(eye).addScaledVector(dir, Math.max(1, Math.min(r, rayCity(this.city, eye, dir, r + 0.3) - 0.3)));
    const f = V(-Math.sin(this.me.yaw), 0, -Math.cos(this.me.yaw)); cam.lookAt(eye.addScaledVector(f, this.phase === 'held' ? 0.25 : 1.3)); cam.fov += (42 - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); return true;
  }
}
