// Mouths that follow the words. The text becomes a row of mouth shapes, one per sound, and the voice tells us
// which word it has reached, so lips and speech stay together. No browser APIs here, so it can be tested in Node.
// A shape is [how far the jaw opens, wide (+) or round (-), lips pressed together, seconds].
const S = {
  a: [0.72, 0.15, 0, 0.1], e: [0.46, 0.55, 0, 0.085], i: [0.36, 0.6, 0, 0.08], o: [0.62, -0.7, 0, 0.1], u: [0.4, -0.55, 0, 0.085], y: [0.3, 0.5, 0, 0.07],
  ee: [0.3, 0.95, 0, 0.13], ea: [0.32, 0.9, 0, 0.13], ai: [0.55, 0.6, 0, 0.14], ay: [0.55, 0.6, 0, 0.14], oo: [0.28, -1, 0, 0.14], ou: [0.62, -0.75, 0, 0.14], ow: [0.62, -0.75, 0, 0.14], oa: [0.58, -0.85, 0, 0.14], igh: [0.7, 0.45, 0, 0.15], ie: [0.62, 0.5, 0, 0.13],
  m: [0, 0, 1, 0.075], b: [0, 0, 1, 0.06], p: [0, 0, 1, 0.06], f: [0.1, 0.1, 0.55, 0.07], v: [0.1, 0.1, 0.55, 0.06], w: [0.14, -0.95, 0, 0.06], wh: [0.14, -0.95, 0, 0.06], qu: [0.16, -0.9, 0, 0.08], r: [0.24, -0.4, 0, 0.055],
  sh: [0.18, -0.55, 0, 0.09], ch: [0.18, -0.5, 0, 0.08], j: [0.18, -0.45, 0, 0.07], th: [0.24, 0.1, 0, 0.065], s: [0.12, 0.45, 0, 0.075], z: [0.12, 0.45, 0, 0.065], c: [0.2, 0.2, 0, 0.055], x: [0.14, 0.35, 0, 0.08],
  l: [0.28, 0.1, 0, 0.05], d: [0.18, 0.15, 0, 0.05], t: [0.16, 0.15, 0, 0.045], n: [0.2, 0.15, 0, 0.055], ng: [0.22, 0.1, 0, 0.06], k: [0.26, 0.05, 0, 0.05], ck: [0.26, 0.05, 0, 0.05], g: [0.26, 0, 0, 0.055], gh: [0.2, 0, 0, 0.02], h: [0.3, 0, 0, 0.045],
};
const SPLIT = /igh|ee|ea|ai|ay|oo|ou|ow|oa|ie|wh|qu|sh|ch|th|ng|ck|gh|[a-z]|[,;:]|[.!?\u2026]+|\s+|[^a-z]/gi;
export function shapes(text) {
  const out = []; let t = 0, word = 0, m; SPLIT.lastIndex = 0;
  while ((m = SPLIT.exec(text))) {
    const raw = m[0], k = raw.toLowerCase(), at = m.index, next = text[at + raw.length] || ' ';
    if (/^\s/.test(k)) { out.push({ at, t, d: 0.03, o: 0.08, w: 0, p: 0 }); t += 0.03; word++; continue; }
    if (/^[,;:]/.test(k)) { out.push({ at, t, d: 0.2, o: 0.04, w: 0, p: 0 }); t += 0.2; continue; }
    if (/^[.!?\u2026]/.test(k)) { out.push({ at, t, d: 0.36, o: 0, w: 0, p: 0.15 }); t += 0.36; continue; }
    if (/\d/.test(k)) { out.push({ at, t, d: 0.13, o: 0.5, w: 0.3, p: 0 }, { at, t: t + 0.13, d: 0.12, o: 0.2, w: 0, p: 0 }); t += 0.25; continue; }
    const s = S[k]; if (!s || (k === 'e' && !/[a-z]/i.test(next) && /[a-z]/i.test(text[at - 1] || ''))) continue; // the silent e
    const loud = raw.length && raw === raw.toUpperCase() && /[A-Z]/.test(raw) && /[A-Z]/.test(text[at + 1] || text[at - 1] || ''); // a word in CAPITALS is shouted
    const last = out.at(-1); if (last && last.k === k && s[2] === 1) continue; // double m, b or p is one closing
    out.push({ at, t, d: s[3], o: Math.min(1, s[0] * (loud ? 1.35 : word % 3 === 1 ? 0.82 : 1)), w: s[1], p: s[2], k, loud }); t += s[3];
  }
  return { list: out, sec: t };
}

export class Mouth {
  constructor() { this.o = this.w = this.p = this.up = 0; this.run = null; this.wait = null; }
  // The line is known, the voice has not started yet. If no voice comes, the mouth speaks anyway.
  ready(text, sec) { const s = shapes(text); this.level = null; if (!s.list.length) return; this.run = null; this.wait = { ...s, text, rate: sec ? Math.max(0.2, s.sec - 0.3) / sec : s.sec / Math.max(0.6, text.length * 0.066), left: 0.7 }; }
  start() { if (this.wait) { this.run = { ...this.wait, t: 0, i: 0, real: 0, base: 0 }; this.wait = null; } }
  // The voice has reached this letter.
  sync(at) {
    this.start(); const r = this.run; if (!r) return; const q = r.list.find(s => s.at >= at); if (!q) return;
    if (r.real > 0.5 && q.t > 0.3) r.rate = Math.max(0.5, Math.min(2.4, r.rate * 0.5 + (q.t / r.real) * 0.5)); if (Math.abs(q.t - r.t) > 0.04) r.t = q.t;
  }
  stop() { this.run = this.wait = this.level = null; }
  get on() { return !!this.run; }
  step(dt) {
    if (this.wait && (this.wait.left -= dt) < 0) this.start();
    let o = 0, w = 0, p = 0, up = 0; const r = this.run;
    if (r) {
      r.t += dt * r.rate; r.real += dt; if (r.t > r.sec + 0.15) this.run = null; else {
        const L = r.list; let i = 0; while (i < L.length - 1 && L[i + 1].t <= r.t + 0.035) i++; // lips move a moment before the sound
        const a = L[i], b = L[i + 1] || a, f = Math.min(1, Math.max(0, (r.t + 0.035 - a.t) / a.d)), k = b.p > 0.5 || a.p > 0.5 ? 0 : f * 0.35; o = a.o + (b.o - a.o) * k; w = a.w + (b.w - a.w) * k; p = a.p; up = a.loud ? 1 : 0;
      }
    }
    if (r && this.level) { const l = this.level(); o *= l < 0.012 ? 0.1 : Math.min(1.15, 0.45 + l * 5); } // a recording: open as wide as it is loud, shut when it breathes
    const k = 1 - Math.exp(-dt * (p > 0.5 ? 38 : 26)); this.o += (o - this.o) * k; this.w += (w - this.w) * k; this.p += (p - this.p) * k; this.up += (up - this.up) * (1 - Math.exp(-dt * 8)); return this;
  }
}
