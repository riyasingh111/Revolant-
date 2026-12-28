// Real people: the breath, shout and pain of every hero, a villain's laugh and a ring announcer. Recorded by actors who gave it away (CC0), see music/CREDITS.txt.
// Each file holds its clips one after the other; index.json says where each begins and how long it is.
const OFTEN = { hurt: [0.55, 1], swing: [0.9, 0.5], heavy: [0.7, 0.9], jump: [1.2, 0.4], down: [0.5, 1], laugh: [20, 1], fall: [0.35, 0.65] }; // seconds between two of a kind, and how often it is heard at all
const LOUD = { hurt: 0.5, swing: 0.3, heavy: 0.42, jump: 0.24, down: 0.6, laugh: 0.55, fall: 0.4 }, PITCH = { basalt: 0.86, manyfold: 1.04, villain: 0.76 };
export const MEN = ['cinderjack', 'vex', 'manyfold', 'basalt'];

export class Human {
  constructor(base = new URL('../human/', import.meta.url).href) { this.base = base; this.index = null; this.buf = {}; this.last = {}; this.before = {}; }
  load(x) { // asked for once, quietly; until it is here the game simply sounds as it did before
    return (this.asked ||= Promise.all([fetch(this.base + 'index.json').then(r => r.json()), ...['efforts', 'calls', 'shouts'].map(n => fetch(this.base + n + '.mp3').then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(b => x.decodeAudioData(b)).then(b => { this.buf[n] = b; }))]).then(([i]) => { this.index = i; }).catch(e => { console.warn('Human voices: ' + e.message); }));
  }
  // Which clip, and how: null when it is too soon, or left out so that nobody shouts at every step.
  pick(who, kind, key, now, dice = Math.random) {
    const list = this.index?.efforts[who]?.[kind === 'fall' ? 'down' : kind]; if (!list) return null; const [gap, odds] = OFTEN[kind], k = key + kind;
    if (now - (this.last[k] ?? -99) < gap || dice() > odds) return null; this.last[k] = now;
    let i = Math.floor(dice() * list.length); if (list.length > 1 && i === this.before[k]) i = (i + 1) % list.length; this.before[k] = i; return { at: list[i][0], len: list[i][1], vol: LOUD[kind], rate: (PITCH[who] || 1) * (0.96 + dice() * 0.08) };
  }
  play(x, to, who, kind, near = 1, key = who) {
    if (near < 0.05 || !this.buf.efforts) return false; const c = this.pick(who, kind, key, x.currentTime); if (!c) return false;
    const s = x.createBufferSource(), g = x.createGain(); s.buffer = this.buf.efforts; s.playbackRate.value = c.rate; g.gain.value = c.vol * near; s.connect(g).connect(to); s.start(0, c.at, c.len + 0.06); return true;
  }
  // The announcer's word, or a shout of Mahayuddh spoken by the game's own maker, as the voice queue wants it.
  call(name) { for (const n of ['calls', 'shouts']) { const c = this.index?.[n]?.[name]; if (c && this.buf[n]) return { buf: this.buf[n], at: c[0], len: c[1] + 0.06 }; } return null; }
}
