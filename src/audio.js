// All sound is synthesised here: no samples, so nothing to license.
import { tell } from './tell.js';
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

export class Sound {
  constructor() { this.heat = 0; this.last = {}; this.vol = 0.8; this.voiceOn = true; }

  start() {
    if (this.x) { this.x.resume(); return; }
    const x = this.x = new AudioContext();
    this.out = x.createGain(); this.out.gain.value = this.vol;
    const comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    this.out.connect(comp).connect(x.destination);
    this.sfx = x.createGain(); this.sfx.connect(this.out);
    this.music = x.createGain(); this.music.gain.value = 0.34; this.music.connect(this.out);
    // Hall reverb from decaying noise
    const len = x.sampleRate * 2.2, ir = x.createBuffer(2, len, x.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.verb = x.createConvolver(); this.verb.buffer = ir;
    const wet = x.createGain(); wet.gain.value = 0.35; this.verb.connect(wet).connect(this.out); this.sfx.connect(this.verb);
    this.noiseBuf = x.createBuffer(1, x.sampleRate, x.sampleRate);
    const n = this.noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.step = 0; this.next = x.currentTime + 0.1;
    setInterval(() => this.sequence(), 60);
  }
  setVolume(v) { this.vol = v; if (this.x) this.out.gain.value = v * (this.low ? 0.32 : 1); }
  duck(on) { if (this.low === !!on || !this.x) return; this.low = !!on; this.out.gain.setTargetAtTime(this.vol * (on ? 0.32 : 1), this.x.currentTime, on ? 0.05 : 0.45); if (on) speechSynthesis?.cancel(); }

  tone(f0, f1, t, vol, type = 'sine', at = 0, dest = this.sfx) {
    const x = this.x; if (!x) return;
    const o = x.createOscillator(), g = x.createGain(), s = x.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0008, s + t);
    o.connect(g).connect(dest); o.start(s); o.stop(s + t + 0.02);
  }
  noise(t, vol, f0, f1, q = 0.8, type = 'lowpass', at = 0, dest = this.sfx) {
    const x = this.x; if (!x) return;
    const b = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), s = x.currentTime + at;
    b.buffer = this.noiseBuf; b.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), s + t);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0008, s + t);
    b.connect(f).connect(g).connect(dest); b.start(s, Math.random()); b.stop(s + t + 0.02);
  }

  play(k, near = 1) { // near: 0..1, quieter for distant events
    if (!this.x || near < 0.03) return;
    const v = near;
    switch (k) {
      case 'shot': this.noise(0.13, 0.4 * v, 5200, 500); this.tone(520, 90, 0.12, 0.28 * v, 'square'); break;
      case 'slash': this.noise(0.2, 0.4 * v, 900, 5200, 3, 'bandpass'); this.tone(1900, 2600, 0.25, 0.035 * v, 'triangle'); break;
      case 'hit': this.noise(0.07, 0.35 * v, 2600, 700); this.tone(210, 90, 0.09, 0.3 * v, 'triangle'); break;
      case 'hurt': this.tone(170, 60, 0.22, 0.5, 'sawtooth'); this.noise(0.15, 0.3, 900, 200); break;
      case 'boom': this.tone(110, 28, 0.9, 0.9 * v); this.noise(0.8, 0.8 * v, 2400, 90); break;
      case 'whoosh': this.noise(0.45, 0.45 * v, 300, 2600, 1.2, 'bandpass'); break;
      case 'water': this.noise(0.8, 0.5 * v, 400, 1500, 4, 'bandpass'); this.tone(90, 260, 0.6, 0.3 * v); break;
      case 'chime': [880, 1320, 1760].forEach((f, i) => this.tone(f, f * 1.01, 0.5, 0.09 * v, 'sine', i * 0.05)); break;
      case 'stone': this.noise(0.6, 0.9 * v, 700, 80); this.tone(70, 32, 0.6, 0.7 * v, 'triangle'); break;
      case 'tick': this.tone(2400, 1200, 0.05, 0.25 * v, 'square'); this.tone(60, 240, 0.5, 0.35 * v); break;
      case 'shatter': this.noise(0.35, 0.35 * v, 7000, 1800, 2, 'highpass'); this.tone(900, 140, 0.3, 0.15 * v, 'triangle'); break;
      case 'ult': this.tone(45, 180, 0.7, 0.8 * v, 'sawtooth'); this.tone(200, 28, 1.6, 0.9 * v, 'sine', 0.55); this.noise(1.6, 0.8 * v, 3000, 70, 0.8, 'lowpass', 0.55); break;
      case 'horn': [55, 82.4, 110].forEach(f => { this.tone(f, f * 0.97, 2.4, 0.3 * v, 'sawtooth'); }); this.noise(2, 0.25 * v, 500, 90); break;
      case 'thunder': this.noise(3.4, 0.3 * v, 260, 40); break;
      case 'zap': this.noise(0.28, 0.6 * v, 9000, 900, 2, 'highpass'); this.tone(1600, 60, 0.22, 0.3 * v, 'sawtooth'); this.noise(0.9, 0.4 * v, 500, 60, 0.8, 'lowpass', 0.08); break;
      case 'paper': for (let i = 0; i < 6; i++) this.noise(0.09, 0.3 * v, 5000 - i * 400, 2200, 1.5, 'bandpass', i * 0.055); break;
      case 'moo': this.tone(118, 172, 0.35, 0.34 * v, 'sawtooth'); this.tone(172, 96, 1.25, 0.34 * v, 'sawtooth', 0.32); this.tone(236, 200, 1.4, 0.1 * v, 'triangle', 0.1); break;
      case 'cluck': for (let i = 0; i < 4; i++) this.tone(i === 3 ? 620 : 760, i === 3 ? 1150 : 420, i === 3 ? 0.22 : 0.07, 0.16 * v, 'square', i * 0.11); break;
      case 'ui': this.tone(700, 900, 0.06, 0.12, 'triangle'); break;
    }
  }

  // Score: percussion, bass and brass come in as the fight heats up.
  sequence() {
    const x = this.x; if (x.state !== 'running') return;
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
      if (b % 8 === 0) this.tone(root, root, s16 * 7, 0.26, 'sine', at, m);
      if (h > 0.25) {
        if ([0, 6, 8].includes(b)) { this.tone(105, 34, 0.32, 0.75, 'sine', at, m); this.noise(0.05, 0.2, 900, 200, 1, 'lowpass', at, m); }
        if (b % 2 === 0) this.tone(root * 2 * (b === 14 ? 1.19 : 1), root * 2, s16 * 1.5, 0.13, 'sawtooth', at, m);
      }
      if (h > 0.5) { if (b % 8 === 4) this.noise(0.2, 0.5, 3200, 700, 0.7, 'lowpass', at, m); if (b % 2) this.noise(0.04, 0.12, 9000, 7000, 1, 'highpass', at, m); }
      if (h > 0.8 && [0, 3, 6, 10].includes(b)) for (const k of [4, 6, 7.14]) this.tone(root * k, root * k * 0.99, s16 * 2.4, 0.075, 'sawtooth', at, m);
      this.next += s16;
    }
  }

  voices() {
    const v = speechSynthesis.getVoices().filter(o => o.lang.startsWith('en'));
    return { deep: v.find(o => /(George|Ryan|Guy|David|Daniel|Mark)/i.test(o.name)) || v[0], all: v };
  }
  speak(s, { pitch = 1, rate = 1, voice, urgent, volume = 1 } = {}) {
    if (!this.voiceOn || this.low || !('speechSynthesis' in window)) return;
    if (urgent) speechSynthesis.cancel(); else if (speechSynthesis.speaking) return;
    const u = new SpeechSynthesisUtterance(s), v = this.voices();
    Object.assign(u, { pitch, rate, volume: volume * Math.min(1, this.vol + 0.15), voice: voice || v.deep || null });
    if (this.x) { // dip the music under the voice
      const g = this.music.gain, up = () => g.setTargetAtTime(0.34, this.x.currentTime, 0.5);
      g.setTargetAtTime(0.12, this.x.currentTime, 0.08); u.onend = u.onerror = up; setTimeout(up, 6000);
    }
    speechSynthesis.speak(u);
  }
  // The announcer. Returns the line so it can be shown as a subtitle.
  announce(k, gap = 0) {
    const now = performance.now() / 1000;
    if (gap && now - (this.last[k] || -99) < gap) return null;
    this.last[k] = now;
    const s = tell('an.' + k, LINES[k]);
    if (['wave', 'boss', 'win', 'bossdown'].includes(k)) this.play('horn');
    this.speak(s, { pitch: 0.35, rate: 0.86, urgent: true });
    return s;
  }
  // Comic and rival lines, queued so a page reads in order.
  as(who, s) {
    if (!this.voiceOn || this.low || !('speechSynthesis' in window)) return;
    const ids = ['tidewire', 'cinderjack', 'lumoth', 'basalt', 'vex', 'galewright', 'manyfold', 'husk', 'warden', 'lancer', 'registrar', 'wren', 'idris', 'mika', 'narrator', 'nan', 'pip', 'mom'], i = Math.max(0, ids.indexOf(who)), all = this.voices().all;
    const u = new SpeechSynthesisUtterance(s); Object.assign(u, { pitch: [1.15, 0.8, 1.4, 0.3, 0.95, 0.75, 1.3, 1.9, 0.1, 0.45, 0.6, 1.2, 0.9, 1.35, 0.7, 0.8, 1.75, 1.25][i], rate: [1.1, 1.15, 1.15, 0.85, 1, 0.95, 1.2, 1.3, 0.7, 0.85, 0.95, 1.1, 1.05, 1.25, 1, 0.88, 1.2, 1.22][i], volume: Math.min(1, this.vol + 0.1), voice: all[i % (all.length || 1)] || null }); speechSynthesis.speak(u);
  }
  bark(hero, s) {
    const all = this.voices().all, i = ['tidewire', 'cinderjack', 'lumoth', 'basalt', 'vex', 'galewright', 'manyfold'].indexOf(hero);
    this.speak(s, { pitch: [1.15, 0.8, 1.4, 0.3, 0.95, 0.75, 1.3][i], rate: [1.1, 1.15, 1.15, 0.85, 1, 0.9, 1.2][i], voice: all[i % (all.length || 1)], volume: 0.85 });
  }
}
