// Comic pages. Every panel is photographed live from the game's own models, so your hero is in the story.
import * as THREE from 'three';
import { Hero, Mob, ANIM, isPerson } from './actors.js';
import { HEROES } from './shared.js';
import { NAMES } from './script.js';

const el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; };
// Arms as directions: right upper, right fore, left upper, left fore. +x is the hero's right, -z is forward.
export const ARMS = {
  stand: null, run: null,
  hips: [0.75, -0.65, 0.1, -0.7, -0.7, -0.25, -0.75, -0.65, 0.1, 0.7, -0.7, -0.25],
  point: [0.15, 0.1, -1, 0, 0.12, -1, -0.75, -0.65, 0.1, 0.7, -0.7, -0.25],
  aim: [0.05, 0.05, -1, 0, 0.05, -1, -0.5, -0.8, 0.3, -0.1, 0.2, -1],
  shrug: [0.55, -0.8, -0.15, 0.8, 0.35, -0.5, -0.55, -0.8, -0.15, -0.8, 0.35, -0.5],
  facepalm: [0.2, -0.35, -0.9, -0.36, 0.95, 0.3, -0.35, -0.9, 0, 0.1, -1, -0.1],
  cheer: [0.45, 0.9, 0, 0.1, 1, -0.1, -0.45, 0.9, 0, -0.1, 1, -0.1],
  hug: [0.35, -0.7, -0.6, -0.9, 0.15, -0.35, -0.35, -0.7, -0.6, 0.9, 0.25, -0.35],
  sword: [0.6, 0.75, 0.2, 0.2, 0.9, -0.4, -0.6, -0.5, -0.6, 0.2, 0, -1],
  fall: [0.8, 0.6, 0.1, 0.5, 0.85, -0.2, -0.8, 0.5, 0.2, -0.6, 0.8, -0.3],
  handr: [0.36, -0.93, 0, 0.36, -0.93, -0.05, -0.12, 0.02, -1, -0.02, 0.1, -1], // your right hand in theirs, the other one busy
  handl: [0.12, 0.02, -1, 0.02, 0.1, -1, -0.36, -0.93, 0, -0.36, -0.93, -0.05],
  lie: [0.9, -0.4, 0, 0.9, -0.2, 0, -0.9, -0.4, 0, -0.9, 0.3, 0],
  sit: [0.1, -0.35, -0.95, -0.1, 0.1, -1, -0.1, -0.35, -0.95, 0.1, 0.1, -1],
};
const LEGS = { run: ANIM.run, fall: ANIM.air, mourn: ANIM.mourn, sit: ANIM.car };

export class Comic {
  constructor(o) { Object.assign(this, o); this.box = document.querySelector('#comic'); this.open = false; } // o: snd, hero()

  studio() {
    if (this.r) return;
    const c = document.createElement('canvas'); c.width = 760; c.height = 520; this.c = c;
    this.r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, c.width / c.height, 0.1, 60);
    const key = new THREE.DirectionalLight(0xfff2dc, 4.2), rim = new THREE.DirectionalLight(0xffffff, 4); key.position.set(-3, 4, -5); rim.position.set(4, 3, 4); this.s.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x5a4a70, 1.7));
  }

  shot(panel, me = this.hero()) {
    this.studio(); const made = [];
    for (const [who, pose, x, turn = 0, mood] of panel.cast) {
      const id = who === 'me' ? me : who; let a;
      if (HEROES[id] || isPerson(id)) {
        a = new Hero(id); a.setMood(mood || 'flat'); a.gun.visible = false;
        const s = { anim: LEGS[pose] ?? 0, pitch: 0, speed: pose === 'run' ? 16 : 0, arms: pose === 'mourn' ? null : ARMS[pose] || null };
        if (pose === 'run') a.phase = 1.2;
        for (let i = 0; i < 12; i++) a.update(pose === 'run' ? 0.0001 + (i < 11 ? 0.02 : 0) : 0.25, 1.1, s);
        a.gun.visible = pose === 'aim'; a.blade.visible = pose === 'sword'; if (a.gun.visible) a.blade.visible = false;
        if (pose === 'fall') a.root.rotation.z = 0.5; if (pose === 'lie') { a.root.rotation.x = -1.5; a.root.position.y = 0.7; }
      } else { a = new Mob(id); if (id === 'husk') a.intern(); if (id !== 'warden') a.root.scale.setScalar(0.86); a.act = pose === 'swing' || pose === 'cheer' ? 0.2 : 9; a.update(0, 1, 0); }
      a.root.position.x = -x; a.root.rotation.y = turn; if (pose === 'lie') { a.root.rotation.order = 'YXZ'; a.root.rotation.y = 1.2; a.root.position.x += 0.85; }
      this.s.add(a.root); made.push(a);
    }
    const C = this.cam, view = { wide: [0, 1.25, -5, 1.02, 27], mid: [0.35, 1.5, -3.5, 1.3, 25], close: [0.3, 1.64, -2.3, 1.55, 23], low: [-0.7, 0.45, -3.6, 1.2, 32], huge: [0, 2, -15, 5.9, 44] }[panel.cam];
    const beast = panel.cam !== 'huge' && panel.cast.length === 1 && !HEROES[panel.cast[0][0]] && !isPerson(panel.cast[0][0]) && panel.cast[0][0] !== 'me'; if (beast) { view[1] += 0.25; view[2] *= panel.cam === 'close' ? 1.45 : 1.25; view[3] += panel.cam === 'close' ? 0 : 0.12; if (panel.sfx) view[0] -= 0.1; }
    if (panel.cast.every(c => c[1] === 'mourn' || c[1] === 'lie')) { view[1] = 1.1; view[3] = panel.cast[0][1] === 'lie' ? 0.55 : 0.8; }
    C.position.set(view[0], view[1], view[2]); C.fov = view[4]; C.updateProjectionMatrix(); C.lookAt(0, view[3], 0); C.rotateZ(panel.cam === 'low' ? 0.09 : 0);
    this.r.render(this.s, C); const url = this.c.toDataURL('image/webp', 0.92); for (const a of made) a.dispose(); return url;
  }

  voice(who) { const id = who === 'me' ? this.hero() : who; return id; }
  nameOf(who) { const id = this.voice(who); return HEROES[id]?.name || NAMES[id] || id; }

  // Shows a page one panel at a time. Resolves when the reader is done.
  show(page, { title, last = 'Continue' } = {}) {
    if (this.open) return Promise.resolve(false);
    this.open = true; this.box.hidden = false; const grid = el('div', undefined, 'page n' + page.length + (page.some(p => p.top) ? ' meme' : ''));
    const next = el('button', 'Next', 'next'), skip = el('button', 'Skip', 'skip'), bar = el('footer'); next.type = skip.type = 'button'; bar.append(skip, next);
    this.box.replaceChildren(...(title ? [el('h2', title)] : []), grid, bar);
    // Take the photos first so panels land without a hitch.
    const shots = page.map(p => this.shot(p)); let i = 0;
    return new Promise(done => {
      const end = ok => { removeEventListener('keydown', key, true); this.open = false; this.box.hidden = true; speechSynthesis?.cancel(); done(ok); };
      const step = () => {
        if (i >= page.length) return end(true);
        const p = page[i], f = el('figure', undefined, 'panel ' + p.cam); f.style.setProperty('--bg', p.bg); const im = el('img'); im.src = shots[i]; im.alt = p.cast.map(c => this.nameOf(c[0])).join(' and '); f.append(im);
        if (p.cap) f.append(el('figcaption', p.cap)); if (p.sfx) f.append(el('strong', p.sfx, 'sfx')); if (p.top) f.append(el('b', p.top, 'mt'), el('b', p.bottom, 'mb'));
        const talk = el('div', undefined, 'talk'); (p.say || []).forEach(([who, s], k) => { const c = p.cast.find(q => q[0] === who), b = el('p', undefined, c && c[2] > 0.2 ? 'right' : c && c[2] < -0.2 ? 'left' : k % 2 ? 'right' : 'left'); b.append(el('small', this.nameOf(who)), s); talk.append(b); }); f.append(talk);
        grid.append(f); i++; next.textContent = i >= page.length ? last : 'Next';
        this.snd.play(p.sfx ? 'boom' : 'paper', p.sfx ? 0.6 : 1); speechSynthesis?.cancel();
        (p.say || []).forEach(([who, s]) => this.snd.as(this.voice(who), s)); if (p.top) this.snd.as('narrator', p.top + '. ' + p.bottom + '.');
      };
      const key = e => { if (['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) step(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); } else if (e.code !== 'Tab') e.stopPropagation(); };
      addEventListener('keydown', key, true); next.onclick = step; skip.onclick = () => end(false); step(); next.focus();
    });
  }

  // The slash of eyes and speed lines before a big move.
  cutin(id, text) {
    const b = document.querySelector('#cutin'); this.eyes ||= {}; const url = this.eyes[id] ||= this.shot({ cast: [[id, 'aim', 0, 0.12, 'angry']], cam: 'close' }, id);
    b.style.setProperty('--bg', HEROES[id].color); const im = el('img'); im.src = url; im.alt = ''; b.replaceChildren(im, el('b', text)); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  }
}
