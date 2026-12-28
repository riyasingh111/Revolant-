// Music and effects are synthesised here. Voices are recordings made with tools/voices.mjs.
import { tell } from './tell.js';
import { Human } from './human.js';
import { Spoken } from './spoken.js';
const LINES = {
  enter: ['Volthaven. The lights are on. The danger is real.', 'Welcome to Volthaven. Try to leave it standing.', 'Another quiet night in Volthaven. That was a joke.', 'The city remembers you. So does the insurance company.', 'You came back. Good. Something else did too.'],
  wave: ['The sky is tearing. Move!', 'A rift has opened. They are coming through!', 'Hold the street. Hold it with everything you have!', 'Here they come. Stand tall!', 'The sky has opened its mouth again!', 'More of them. Fewer of you. Those are the good odds!', 'Somebody left the universe open!', 'This is the part they write songs about. Go!'],
  boss: ['The Warden walks. Pray your crew is ready.', 'Something enormous just stepped into our world. Warden incoming!', 'That is not a building. Buildings do not breathe. Warden!', 'Forty feet of bad mood. The Warden is here!'],
  clear: ['Silence. You have earned it.', 'The rift is closed. The city breathes again.', 'And that is how you hold a city!', 'Sweep the glass. Breathe. You did it.', 'Somewhere, a kettle is going on. You won.', 'The sky has closed for repairs.', 'They came with an army. They left with a lesson.'],
  bossdown: ['The Warden has fallen! Remember this night!', 'Timber! The Warden is down!', 'He was the end of all things. He was wrong.'],
  down: ['You are down. The city needs you up!', 'Not like this. Get up!', 'Heroes fall. It is what comes next that counts.', 'One more time. For the people at the window.'],
  low: ['You are breaking. Find cover!', 'You are hurt. Move, breathe, then hit back!', 'Careful. The city only has one of you!', 'That was most of your blood. Dodge!'],
  ult: ['Your power is ready. Unleash it!', 'You are glowing. Do something about it!', 'Full power. No excuses!', 'It is time. Show them who you are!'],
  streak3: ['Three down!', 'A hat trick!', 'Three in a row!'], streak6: ['Unstoppable!', 'Somebody call their mothers!', 'Six! Leave some for the rest of the week!'], streak10: ['They will tell stories about this!', 'Ten! That is not a fight, that is housekeeping!'],
  win: ['It is over. The streets have chosen their crew!', 'Final whistle! The city has its champions!'],
};

// who: [voice, pitch, rate, names to look for first]. Pitch stays near 1: that is where a voice sounds like a person.
const CAST = {
  sutradhar: ['f', 0.98, 0.94, ['Neerja', 'Heera', 'Veena', 'Ava', 'Samantha', 'Sonia']],
  narrator: ['m', 0.9, 0.96, ['Christopher', 'Ryan', 'Guy', 'Google UK English Male', 'Daniel', 'George', 'David']],
  tidewire: ['f', 1.02, 1.04, ['Aria', 'Ava', 'Samantha', 'Google US English', 'Zira']], cinderjack: ['m', 0.9, 1.05, ['Andrew', 'Guy', 'Alex', 'Mark']], lumoth: ['f', 1.14, 1.06, ['Neerja', 'Jenny', 'Veena', 'Tessa']], basalt: ['m', 0.72, 0.88, ['William', 'Connor', 'Rishi', 'David']],
  vex: ['m', 1, 1, ['Ryan', 'Thomas', 'Daniel', 'Google UK English Male', 'Mark']], galewright: ['f', 0.86, 0.94, ['Sonia', 'Serena', 'Moira', 'Google UK English Female', 'Hazel']], manyfold: ['m', 1.12, 1.1, ['Eric', 'Brian', 'Liam', 'Alex']],
  husk: ['m', 1.08, 1.08, ['Roger', 'Steffan', 'Fred', 'Mark']], warden: ['m', 0.6, 0.82, ['Christopher', 'David']], lancer: ['m', 0.82, 0.94, ['Steffan', 'Mark']], registrar: ['m', 0.86, 0.9, ['Thomas', 'Arthur', 'Daniel']],
  wren: ['f', 1.04, 1.04, ['Emily', 'Molly', 'Moira', 'Libby']], idris: ['m', 0.96, 1, ['Prabhat', 'Mitchell', 'Rishi', 'Brian']], mika: ['f', 1.08, 1.12, ['Michelle', 'Emma', 'Karen', 'Natasha']], nan: ['f', 0.84, 0.9, ['Libby', 'Maisie', 'Hazel', 'Susan', 'Google UK English Female']], pip: ['f', 1.22, 1.08, ['Ana', 'Maisie', 'Junior']], mom: ['f', 0.98, 1.08, ['Neerja', 'Jenny', 'Karen', 'Susan']],
};
const HERS = /Aria|Ava|Jenny|Emma|Michelle|Ana\b|Sonia|Libby|Maisie|Natasha|Neerja|Emily|Molly|Clara|Samantha|Karen|Moira|Tessa|Serena|Veena|Fiona|Victoria|Kate|Allison|Susan|Zira|Hazel|Heera|Catherine|Linda|Female|Google US English/i;
const sexOf = v => (HERS.test(v.name) ? 'f' : 'm');
// The recorded, natural kind first; the old robot kind only when there is nothing else.
const fine = v => (/Natural|Neural|Premium/i.test(v.name) ? 3 : /Enhanced|Siri|Google/i.test(v.name) ? 2 : /Microsoft|Samantha|Daniel|Karen|Moira|Serena/i.test(v.name) ? 1 : /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Organ|Superstar|Ralph|Trinoids|Whisper|Wobble|Zarvox|eSpeak/i.test(v.name) ? -2 : 0);

export class Sound {
  constructor() { this.heat = 0; this.last = {}; this.vol = 0.8; this.voiceOn = true; this.spoken = new Spoken(); this.people = new Human(); this.queue = []; this.busy = null; }

  start() {
    this.spoken.load(); if (this.x) { this.x.resume(); return; }
    const x = this.x = new AudioContext();
    this.out = x.createGain(); this.out.gain.value = this.vol;
    // The way out: no rumble a small speaker can only rattle at, loud moments pressed together softly, and a rounded ceiling nothing gets past.
    const low = x.createBiquadFilter(), top = x.createBiquadFilter(), comp = x.createDynamicsCompressor(), trim = x.createGain(), stop = x.createDynamicsCompressor(), safe = x.createWaveShaper(), end = x.createGain();
    low.type = 'highpass'; low.frequency.value = 95; low.Q.value = 0.7; top.type = 'highshelf'; top.frequency.value = 5200; top.gain.value = -4.5;
    comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.22; trim.gain.value = 0.62;
    stop.threshold.value = -9; stop.knee.value = 4; stop.ratio.value = 20; stop.attack.value = 0.001; stop.release.value = 0.12; end.gain.value = 1.35;
    const c_ = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const v = (i / 1024 - 1), a = Math.abs(v); c_[i] = Math.sign(v) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } safe.curve = c_; safe.oversample = '2x';
    this.out.connect(low).connect(top).connect(comp).connect(trim).connect(stop).connect(end).connect(safe).connect(this.gate = x.createGain()).connect(x.destination); this.silence(this.mute);
    this.sfx = x.createGain(); this.sfx.connect(this.out);
    this.music = x.createGain(); this.music.gain.value = 0.34; this.music.connect(this.out);
    // Hall reverb from decaying noise
    const len = x.sampleRate * 2.2, ir = x.createBuffer(2, len, x.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.verb = x.createConvolver(); this.verb.buffer = ir;
    const wet = x.createGain(); wet.gain.value = 0.2; this.verb.connect(wet).connect(this.out); this.sfx.connect(this.verb);
    this.people.load(x);
    this.noiseBuf = x.createBuffer(1, x.sampleRate, x.sampleRate);
    const n = this.noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.step = 0; this.next = x.currentTime + 0.1;
    setInterval(() => this.sequence(), 60);
  }
  silence(on) { this.mute = !!on; if (this.gate) this.gate.gain.value = on ? 0 : 1; if (on) globalThis.speechSynthesis?.cancel(); } // the portal's own sound switch, above the volume in the menu
  setVolume(v) { this.vol = v; if (this.x) this.out.gain.value = v * (this.low ? 0.32 : 1); }
  duck(on) { if (this.low === !!on || !this.x) return; this.low = !!on; this.out.gain.setTargetAtTime(this.vol * (on ? 0.32 : 1), this.x.currentTime, on ? 0.05 : 0.45); if (on) this.hush(); }

  tone(f0, f1, t, vol, type = 'sine', at = 0, dest = this.sfx) {
    const x = this.x; if (!x) return;
    const o = x.createOscillator(), g = x.createGain(), s = x.currentTime + at;
    const harsh = type === 'sawtooth' || type === 'square', up = Math.min(0.006, t * 0.2), lo = Math.max(48, f1);
    o.type = type; o.frequency.setValueAtTime(Math.max(48, f0), s); o.frequency.exponentialRampToValueAtTime(lo, s + t);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol * (harsh ? 0.7 : 1), s + up); g.gain.exponentialRampToValueAtTime(0.0008, s + t);
    if (harsh) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(2600, Math.max(420, Math.max(f0, f1) * 4)); f.Q.value = 0.4; o.connect(f).connect(g); } else o.connect(g);
    g.connect(dest); o.start(s); o.stop(s + t + 0.02);
  }
  noise(t, vol, f0, f1, q = 0.8, type = 'lowpass', at = 0, dest = this.sfx) {
    const x = this.x; if (!x) return;
    const b = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), s = x.currentTime + at;
    b.buffer = this.noiseBuf; b.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), s + t);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol * 0.8, s + Math.min(0.004, t * 0.1)); g.gain.exponentialRampToValueAtTime(0.0008, s + t);
    b.connect(f).connect(g).connect(dest); b.start(s, Math.random()); b.stop(s + t + 0.02);
  }

  play(k, near = 1) { // near: 0..1, quieter for distant events
    if (!this.x || near < 0.03) return;
    const now = this.x.currentTime, had = this.when ||= {}, gap = { shot: 0.05, hit: 0.05, slash: 0.07, zap: 0.09, hurt: 0.12, boom: 0.09, horn: 1.5, thunder: 2, ult: 0.5, stone: 0.12, shatter: 0.1 }[k] ?? 0.03; if (now - (had[k] ?? -9) < gap) return; had[k] = now;
    this.load = (this.load || 0) * Math.exp(-(now - (this.loadAt || 0)) / 0.35); this.loadAt = now; const v = near / (1 + this.load * 0.28); this.load += { boom: 2, ult: 2.5, stone: 1.5, horn: 1.5 }[k] || 1;
    switch (k) {
      case 'shot': this.noise(0.13, 0.4 * v, 5200, 500); this.tone(420, 110, 0.1, 0.2 * v, 'triangle'); break;
      case 'slash': this.noise(0.2, 0.4 * v, 900, 5200, 3, 'bandpass'); this.tone(1900, 2600, 0.25, 0.035 * v, 'triangle'); break;
      case 'hit': this.noise(0.07, 0.35 * v, 2600, 700); this.tone(210, 90, 0.09, 0.3 * v, 'triangle'); break;
      case 'hurt': this.tone(190, 85, 0.2, 0.36, 'triangle'); this.noise(0.15, 0.3, 900, 200); break;
      case 'boom': this.tone(170, 58, 0.55, 0.6 * v); this.noise(0.9, 0.75 * v, 1900, 110); this.noise(0.12, 0.35 * v, 3200, 600); break;
      case 'whoosh': this.noise(0.45, 0.45 * v, 300, 2600, 1.2, 'bandpass'); break;
      case 'water': this.noise(0.8, 0.5 * v, 400, 1500, 4, 'bandpass'); this.tone(90, 260, 0.6, 0.3 * v); break;
      case 'chime': [880, 1320, 1760].forEach((f, i) => this.tone(f, f * 1.01, 0.5, 0.09 * v, 'sine', i * 0.05)); break;
      case 'stone': this.noise(0.6, 0.9 * v, 700, 80); this.tone(120, 60, 0.45, 0.5 * v, 'triangle'); break;
      case 'tick': this.tone(2400, 1200, 0.05, 0.25 * v, 'square'); this.tone(60, 240, 0.5, 0.35 * v); break;
      case 'shatter': this.noise(0.35, 0.35 * v, 7000, 1800, 2, 'highpass'); this.tone(900, 140, 0.3, 0.15 * v, 'triangle'); break;
      case 'ult': this.tone(70, 260, 0.6, 0.4 * v, 'triangle'); this.tone(240, 60, 1.1, 0.6 * v, 'sine', 0.55); this.noise(1.5, 0.65 * v, 2400, 110, 0.8, 'lowpass', 0.55); break;
      case 'horn': [110, 164.8, 220].forEach((f, i) => { this.tone(f, f * 0.985, 2.1, [0.26, 0.17, 0.12][i] * v, 'sawtooth'); }); this.noise(1.6, 0.12 * v, 500, 120); break;
      case 'thunder': this.noise(3.4, 0.3 * v, 260, 40); break;
      case 'zap': this.noise(0.28, 0.6 * v, 9000, 900, 2, 'highpass'); this.tone(1600, 60, 0.22, 0.3 * v, 'sawtooth'); this.noise(0.9, 0.4 * v, 500, 60, 0.8, 'lowpass', 0.08); break;
      case 'paper': for (let i = 0; i < 6; i++) this.noise(0.09, 0.3 * v, 5000 - i * 400, 2200, 1.5, 'bandpass', i * 0.055); break;
      case 'moo': this.tone(118, 172, 0.35, 0.34 * v, 'sawtooth'); this.tone(172, 96, 1.25, 0.34 * v, 'sawtooth', 0.32); this.tone(236, 200, 1.4, 0.1 * v, 'triangle', 0.1); break;
      case 'cluck': for (let i = 0; i < 4; i++) this.tone(i === 3 ? 620 : 760, i === 3 ? 1150 : 420, i === 3 ? 0.22 : 0.07, 0.16 * v, 'square', i * 0.11); break;
      case 'ui': this.tone(700, 900, 0.06, 0.12, 'triangle'); break;
    }
  }

  // A hero's own breath and shout. Never on top of the same hero's words.
  human(who, kind, near = 1, key) { if (!this.x || !this.voiceOn || this.low || this.busy?.who === who) return false; return this.people.play(this.x, this.sfx, who, kind, near, key); }
  // The ring announcer, in line with everybody else who speaks.
  call(name, urgent) { const clip = this.people.call(name); if (!clip) return; if (urgent) this.hush(); if (!this.voiceOn || this.low) return; this.queue.push({ who: 'announcer', text: '', clip, volume: 0.8, at: performance.now() }); this.pump(); }

  // Score: percussion, bass and brass come in as the fight heats up.
  sequence() {
    const x = this.x; if (x.state !== 'running' || this.war) return;
    const s16 = 60 / 104 / 4;
    if (this.next < x.currentTime - 0.5) this.next = x.currentTime + 0.05;
    while (this.next < x.currentTime + 0.18) {
      const n = this.step++, b = n % 16, bar = Math.floor(n / 16), at = this.next - x.currentTime, h = this.sad ? 0 : this.heat, m = this.music;
      if (this.sad) { // grief: a slow line over held low strings
        const s = [[220, 0], [261.6, 6], [329.6, 12], [311.1, 18], [246.9, 24], [220, 30], [196, 36], [207.7, 42]], q = n % 48, hit = s.find(o => o[1] === q);
        if (hit) { this.tone(hit[0] * 2, hit[0] * 2, 2.6, 0.16, 'sine', at, m); this.tone(hit[0], hit[0], 3, 0.1, 'triangle', at, m); }
        if (q % 24 === 0) for (const k of [110, 130.8, 164.8]) this.tone(k * (q ? 0.89 : 1), k * (q ? 0.89 : 1), 4.4, 0.08, 'triangle', at, m);
        this.next += s16; continue;
      }
      const root = [41.2, 41.2, 49, 36.7][bar % 4]; // E E G D
      if (b === 0 && bar % 2 === 0) for (const k of [2, 3, 4.76]) this.tone(root * k, root * k * 1.002, s16 * 30, 0.07, 'triangle', at, m);
      if (b % 8 === 0) this.tone(root * 2, root * 2, s16 * 7, 0.2, 'triangle', at, m);
      if (h > 0.25) {
        if ([0, 6, 8].includes(b)) { this.tone(150, 62, 0.24, 0.55, 'sine', at, m); this.noise(0.05, 0.2, 900, 200, 1, 'lowpass', at, m); }
        if (b % 2 === 0) this.tone(root * 2 * (b === 14 ? 1.19 : 1), root * 2, s16 * 1.5, 0.13, 'sawtooth', at, m);
      }
      if (h > 0.5) { if (b % 8 === 4) this.noise(0.2, 0.5, 3200, 700, 0.7, 'lowpass', at, m); if (b % 2) this.noise(0.04, 0.12, 9000, 7000, 1, 'highpass', at, m); }
      if (h > 0.8 && [0, 3, 6, 10].includes(b)) for (const k of [4, 6, 7.14]) this.tone(root * k, root * k * 0.99, s16 * 2.4, 0.075, 'sawtooth', at, m);
      this.next += s16;
    }
  }

  // Everybody gets a voice of their own: right for who they are, and never bent far from how it was recorded.
  voices() { const v = speechSynthesis.getVoices().filter(o => /^en/i.test(o.lang)); if (v.length !== this.heard) { this.heard = v.length; this.given = new Map(); this.book = v.sort((a, b) => fine(b) - fine(a)); } return this.book || []; }
  voiceOf(who) {
    const all = this.voices(); if (this.given?.has(who)) return this.given.get(who); const [sex, , , wish] = CAST[who] || CAST.narrator; let v = null;
    for (const n of wish) if ((v = all.find(o => new RegExp('\\b' + n + '\\b', 'i').test(o.name) && fine(o) >= fine(all[0]) - 2))) break;
    if (!v) { const own = all.filter(o => sexOf(o) === sex), best = own.filter(o => fine(o) === fine(own[0])), order = Object.keys(CAST).filter(k => CAST[k][0] === sex); v = best[order.indexOf(who) % (best.length || 1)] || own[0] || all[0] || null; }
    this.given?.set(who, v); return v;
  }
  // Lines wait their turn, like people. A line the game wrote was recorded beforehand; what a friend types is read by the browser's own voice.
  get talking() { return !!this.busy || !!globalThis.speechSynthesis?.speaking; }
  hush() { const j = this.busy; this.busy = null; this.queue = []; if (j) { clearTimeout(j.timer); j.marks?.forEach(clearTimeout); try { j.src?.stop(); } catch { } j.mouth?.stop(); } globalThis.speechSynthesis?.cancel(); this.dip(false); }
  say(who, text, { mouth, urgent, volume = 1 } = {}) {
    mouth ||= this.face?.(who) || null; if (urgent) this.hush(); if (!this.voiceOn || this.low) { mouth?.ready(text); return; }
    (this.queue ||= []).push({ who, text, mouth, volume, at: performance.now() }); if (this.queue.length > 6) this.queue.shift(); if (this.x) this.spoken.get(this.x, who, text); this.pump();
  }
  async pump() {
    if (this.busy) return; let j; do j = this.queue?.shift(); while (j && performance.now() - j.at > 16000); if (!j) return; this.busy = j; j.mouth?.ready(j.text);
    if (j.clip) { this.shout(j); return; } const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]); if (!this.spoken.list) await within(this.spoken.load(), 2000);
    const info = this.x && this.spoken.has(j.who, j.text), buf = info && await within(this.spoken.get(this.x, j.who, j.text), 3500); if (this.busy !== j) return; if (!buf) { this.read(j); return; }
    const x = this.x, src = j.src = x.createBufferSource(), g = x.createGain(), ear = x.createAnalyser(), wave = new Float32Array(ear.fftSize = 512); src.buffer = buf; g.gain.value = 1.25 * j.volume; src.connect(ear); src.connect(g).connect(this.out);
    if (j.mouth) { j.mouth.ready(j.text, info[0]); j.mouth.start(); j.mouth.level = () => { ear.getFloatTimeDomainData(wave); let e = 0; for (const v of wave) e += v * v; return Math.sqrt(e / 512); }; j.marks = []; for (let i = 1; i < info.length; i += 2) j.marks.push(setTimeout(() => this.busy === j && j.mouth.sync(info[i]), info[i + 1] * 1000)); }
    src.onended = () => this.over(j); j.timer = setTimeout(() => this.over(j), (buf.duration + 1.5) * 1000); this.dip(true); src.start();
  }
  shout(j) { const x = this.x, s = j.src = x.createBufferSource(), g = x.createGain(); s.buffer = j.clip.buf; g.gain.value = j.volume; s.connect(g).connect(this.out); s.onended = () => this.over(j); j.timer = setTimeout(() => this.over(j), j.clip.len * 1000 + 800); this.dip(true); s.start(0, j.clip.at, j.clip.len); }
  over(j) { if (this.busy !== j) return; clearTimeout(j.timer); this.busy = null; j.mouth?.stop(); if (!this.queue.length) this.dip(false); this.pump(); }
  // Not recorded: sentence by sentence, a question rises, a shout is quicker, a pause is a pause.
  read(j) {
    const { who, text, mouth, volume } = j; j.timer = setTimeout(() => this.over(j), 2500 + text.length * 110); if (this.mute || !globalThis.speechSynthesis || !this.voices().length) return;
    const [, pitch, rate] = CAST[who] || CAST.narrator, voice = this.voiceOf(who), kid = who === 'pip' && !/Ana|Maisie/i.test(voice?.name || '') ? 0.32 : 0;
    const bits = [...text.matchAll(/[^.!?\u2026]+[.!?\u2026]*["')]*\s*/g)], parts = bits.length ? bits.map(m => [m[0], m.index]) : [[text, 0]];
    parts.forEach(([p, from], i) => {
      const ask = /\?/.test(p), shout = /!/.test(p), slow = /\u2026|\.\.\./.test(p), u = new SpeechSynthesisUtterance(p.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase())), wave = Math.sin((from + text.length) * 2.7) * 0.035; // capitals would be spelled out
      Object.assign(u, { voice, lang: voice?.lang || 'en-US', volume: volume * Math.min(1, this.vol + 0.12), pitch: Math.max(0.5, Math.min(1.6, pitch + kid + wave + (ask ? 0.05 : shout ? 0.06 : 0))), rate: rate * (shout ? 1.05 : slow ? 0.88 : 1) + wave * 0.6 });
      u.onstart = () => { if (this.busy !== j) return; if (!i) mouth?.start(); else mouth?.sync(from); this.dip(true); }; u.onboundary = e => { if (e.name !== 'sentence' && this.busy === j) mouth?.sync(from + e.charIndex); }; u.onend = u.onerror = () => { if (i === parts.length - 1) this.over(j); }; (this.keep ||= new Set()).add(u); setTimeout(() => this.keep.delete(u), 30000); // browsers forget lines nobody holds on to
      speechSynthesis.speak(u);
    });
  }
  dip(on) { if (!this.x || this.dipped === on) return; this.dipped = on; const t = this.x.currentTime; this.music.gain.setTargetAtTime(on ? 0.12 : 0.34, t, on ? 0.08 : 0.5); this.sfx.gain.setTargetAtTime(on ? 0.62 : 1, t, on ? 0.06 : 0.3); }
  speak(s, { urgent, volume, who = 'narrator' } = {}) { if (!urgent && this.talking) return; this.say(who, s, { urgent, volume }); }
  // The announcer. Returns the line so it can be shown as a subtitle.
  announce(k, gap = 0) {
    const now = performance.now() / 1000;
    if (gap && now - (this.last[k] || -99) < gap) return null;
    this.last[k] = now;
    const s = tell('an.' + k, LINES[k]);
    if (['wave', 'boss', 'win', 'bossdown'].includes(k)) this.play('horn');
    if (k === 'win' && this.x) { this.call('win', true); this.say('narrator', s); } else this.speak(s, { urgent: true });
    return s;
  }
  // Comic and rival lines, queued so a page reads in order.
  as(who, s, mouth) { this.say(who, s, { mouth }); }
  bark(hero, s) { this.speak(s, { who: hero, volume: 0.9 }); }
}
