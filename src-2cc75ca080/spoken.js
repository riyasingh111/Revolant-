// Recorded lines. Every line the game writes itself is recorded once, by tools/voices.mjs, and kept in public/voices.
// tools/crazy.mjs packs a few recordings into each file, for portals that count files. list['#'] is then how many: a pack begins with their lengths.
// A recording is found by who speaks and what they say, so changing a line in the game simply means recording it again.
export const keyOf = (who, text) => { let a = 2166136261, b = 5381; for (const c of who + '|' + text.trim()) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 16777619); b = Math.imul(b, 33) ^ n; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

export class Spoken {
  constructor(base = new URL('../voices/', import.meta.url).href) { this.base = base; this.list = null; this.files = new Map(); }
  // list: key -> [seconds, letter, second, letter, second...]: when the voice reaches the start of each later sentence
  load() { return (this.asked ||= fetch(this.base + 'list.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(l => { const n = l['#']; delete l['#']; if (n) this.place = new Map(Object.keys(l).map((k, i) => [k, [Math.floor(i / n), i % n, n]])); return (this.list = l); })); }
  has(who, text) { return this.list?.[keyOf(who, text)] || null; }
  file(k) {
    const p = this.place?.get(k), load = f => fetch(this.base + f + '.mp3').then(r => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); }); if (!p) return load(k);
    return load('pack' + p[0]).then(b => { const v = new DataView(b); let at = p[2] * 4; for (let i = 0; i < p[1]; i++) at += v.getUint32(i * 4, true); return b.slice(at, at + v.getUint32(p[1] * 4, true)); });
  }
  // The sound itself, decoded. The last sixty stay in memory; the browser keeps the rest.
  get(x, who, text) {
    const k = keyOf(who, text); if (!this.list?.[k]) return Promise.resolve(null); let p = this.files.get(k); if (p) this.files.delete(k);
    p ||= this.file(k).then(b => x.decodeAudioData(b)).catch(() => { this.files.delete(k); return null; });
    this.files.set(k, p); if (this.files.size > 60) this.files.delete(this.files.keys().next().value); return p;
  }
}
