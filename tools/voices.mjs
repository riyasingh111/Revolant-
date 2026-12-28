// Records every spoken line into public/voices with Kokoro-82M (Apache 2.0), one voice per character.
// The model is not part of the game. Install it anywhere else and point at it:
//   npm install kokoro-js@1.2.1 @breezystack/lamejs          (in a folder of its own)
//   node tools/voices.mjs <that folder> [part] [parts]       records what is missing; run parts side by side
// Lines in tools/own-voice.json are a real person, recorded for this game. They are kept as they are.
//   node tools/voices.mjs list                               writes the list the game reads, and removes lines nobody says any more
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { lines } from './lines.mjs';
import { keyOf } from '../public/src/spoken.js';

const out = path.join(import.meta.dirname, '../public/voices'); fs.mkdirSync(out, { recursive: true });
// who: [voice, pitch, pace]. Pitch moves the whole voice, so one actor can be several people.
export const VOICES = {
  narrator: ['am_michael', 0.92, 0.98], tidewire: ['af_bella', 1, 1.04], cinderjack: ['am_fenrir', 1, 1.05], lumoth: ['af_aoede', 1.05, 1.05], basalt: ['am_fenrir', 0.8, 0.92], vex: ['bm_fable', 1, 1], galewright: ['bf_emma', 0.95, 0.96], manyfold: ['am_puck', 1.05, 1.08],
  husk: ['bm_fable', 1.13, 1.06], warden: ['bm_george', 0.72, 0.9], lancer: ['bm_george', 0.86, 0.96], registrar: ['bm_george', 1.03, 0.94], wren: ['af_heart', 1, 1.03], idris: ['am_michael', 1.03, 1], mika: ['af_kore', 1.02, 1.08], nan: ['bf_isabella', 0.9, 0.9], pip: ['af_sky', 1.22, 1.03], mom: ['af_sarah', 0.97, 1.08], sutradhar: ['hf_alpha', 0.91, 1],
};

// How the storyteller says the names of the Mahabharata.
const SAID = { Mahabharata: 'Muhha-bhaaruhta', Shishupala: 'Shishoo-paal', Krishna: 'Krishnuh', Sudarshana: 'Soo-dur-shun', Chakravyuh: 'Chukruh-vyooh', Chakra: 'Chukruh', Pandavas: 'Paan-dovs', Draupadi: 'Drow-puh-dee', Bhima: 'Bheem', Duryodhana: 'Door-yodhun', Arjuna: 'Urjoon', Pitamah: 'Pitaamuh', Bhishma: 'Bheeshmuh', Shikhandi: 'Shi-khun-dee', Drona: 'Dronuh', Abhimanyu: 'Ubhi-munyoo', Karna: 'Kurnuh', Parashurama: 'Purushoo-raam', brahmin: 'braahmin', astra: 'ustruh', Ashwatthama: 'Ush-vut-thaamaa', Gandhari: 'Gaan-dhaaree' };

if (process.argv[2] === 'list') {
  const list = {}, want = new Set(); let bytes = 0; for (const [w, t] of lines()) { const k = keyOf(w, t); want.add(k); const f = path.join(out, k + '.json'); if (fs.existsSync(f)) { list[k] = JSON.parse(fs.readFileSync(f, 'utf8')); bytes += fs.statSync(path.join(out, k + '.mp3')).size; } else { const old = path.join(out, 'list.json'), had = fs.existsSync(old) && JSON.parse(fs.readFileSync(old, 'utf8'))[k]; if (had) list[k] = had; else console.log('missing', w, t); } }
  for (const f of fs.readdirSync(out)) if (f !== 'list.json' && (f.endsWith('.json') || !want.has(f.replace('.mp3', '')))) fs.rmSync(path.join(out, f));
  fs.writeFileSync(path.join(out, 'list.json'), JSON.stringify(list)); console.log(Object.keys(list).length, 'of', want.size, 'lines,', (bytes / 1e6).toFixed(1), 'MB,', Math.round(Object.values(list).reduce((s, l) => s + l[0], 0) / 60), 'minutes');
} else if (process.argv[2]) {
  const req = createRequire(path.join(path.resolve(process.argv[2]), 'x.js')), from = async n => import(pathToFileURL(req.resolve(n)).href), part = +process.argv[3] || 0, parts = +process.argv[4] || 1, most = +process.argv[5] || Infinity;
  const at = n => pathToFileURL(path.join(path.resolve(process.argv[2]), 'node_modules', n)).href;
  const { StyleTextToSpeech2Model, AutoTokenizer } = await import(at('@huggingface/transformers/dist/transformers.node.mjs')), { KokoroTTS } = await import(at('kokoro-js/dist/kokoro.js')), lame = await import(at('@breezystack/lamejs/dist/lamejs.js')), Mp3 = lame.Mp3Encoder || lame.default.Mp3Encoder;
  const id = 'onnx-community/Kokoro-82M-v1.0-ONNX', tts = new KokoroTTS(await StyleTextToSpeech2Model.from_pretrained(id, { dtype: 'q8', device: 'cpu', session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 } }), await AutoTokenizer.from_pretrained(id));
  const known = tts._validate_voice.bind(tts); tts._validate_voice = v => (v.startsWith('h') ? 'b' : known(v)); // the Hindi voices read English with an Indian accent
  const had = path.join(out, 'list.json'), listed = fs.existsSync(had) ? JSON.parse(fs.readFileSync(had, 'utf8')) : {}; const seen = new Set(); let all = lines(); if (most < 99) all = all.filter(([w]) => !seen.has(w) && seen.add(w)); all = all.filter((_, i) => i % parts === part); let n = 0, sec = 0; const t0 = Date.now();
  for (const [who, text] of all) {
    const k = keyOf(who, text), mp3 = path.join(out, k + '.mp3'), json = path.join(out, k + '.json'); if (fs.existsSync(mp3) && (fs.existsSync(json) || listed[k])) continue;
    const [voice, pitch, pace] = VOICES[who], RATE = 24000, words = text.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/\u2026/g, '...').replace(/[A-Za-z]+/g, w => (who === 'sutradhar' && SAID[w]) || w); // capitals are for reading: spoken, they would be spelled out
    const shout = /!/.test(text) && !/[.?]/.test(text), { audio: a } = await tts.generate(words, { voice, speed: pace / pitch * (shout ? 1.05 : 1) });
    // pitch: read the sound faster or slower
    let s = new Float32Array(Math.floor(a.length / pitch)); for (let i = 0; i < s.length; i++) { const p = i * pitch, j = Math.floor(p), f = p - j; s[i] = a[j] + ((a[j + 1] ?? 0) - a[j]) * f; }
    // how loud each hundredth of a second is; quiet ends are cut
    const step = RATE / 100, env = []; for (let i = 0; i + step <= s.length; i += step) { let e = 0; for (let j = 0; j < step; j++) e += s[i + j] ** 2; env.push(Math.sqrt(e / step)); }
    const top = Math.max(...env), hush = top * 0.035; let i0 = env.findIndex(e => e > hush), i1 = env.findLastIndex(e => e > hush); i0 = Math.max(0, i0 - 3); i1 = Math.min(env.length - 1, i1 + 9); s = s.slice(i0 * step, (i1 + 1) * step); const E = env.slice(i0, i1 + 1);
    // everybody equally loud, and nothing clipped
    const loud = E.filter(e => e > top * 0.15), rms = Math.sqrt(loud.reduce((q, e) => q + e * e, 0) / loud.length), g = 0.13 / rms; for (let i = 0; i < s.length; i++) { const v = s[i] * g, b = Math.abs(v), edge = Math.min(1, i / 120, (s.length - 1 - i) / 960); s[i] = Math.sign(v) * (b < 0.6 ? b : 0.6 + 0.35 * Math.tanh((b - 0.6) / 0.35)) * edge; }
    // where each later sentence begins: the pause nearest to where the letters say it should be
    const gaps = []; for (let i = 0, from = -1; i < E.length; i++) { if (E[i] < hush * 1.6) { if (from < 0) from = i; } else { if (from > 0 && i - from >= 9) gaps.push([from / 100, i / 100]); from = -1; } }
    const dur = s.length / RATE, marks = []; let last = 0; for (const m of text.matchAll(/[.!?\u2026]+["')]*\s+/g)) { const at = m.index + m[0].length, guess = at / text.length * dur, b = gaps.filter(q => q[1] > last + 0.15).sort((p, q) => Math.abs(p[1] - guess) - Math.abs(q[1] - guess))[0]; if (b && Math.abs(b[1] - guess) < 0.3 + dur * 0.14) { marks.push(at, +(b[1] + 0.045).toFixed(2)); last = b[1]; } }
    const pcm = new Int16Array(s.length); for (let i = 0; i < s.length; i++) pcm[i] = s[i] * 32767; const enc = new Mp3(1, RATE, 32), bits = []; for (let i = 0; i < pcm.length; i += 576) { const b = enc.encodeBuffer(pcm.subarray(i, i + 576)); if (b.length) bits.push(Buffer.from(b)); } bits.push(Buffer.from(enc.flush()));
    fs.writeFileSync(mp3, Buffer.concat(bits)); fs.writeFileSync(json, JSON.stringify([+dur.toFixed(2), ...marks])); n++; sec += dur;
    if (most < 99) { let best = 0, f0 = 0, m = Math.floor(s.length / 2), W = 2400; for (let L = 48; L < 400; L++) { let c = 0; for (let i = 0; i < W; i++) c += (s[m + i] || 0) * (s[m + i + L] || 0); if (c > best) { best = c; f0 = RATE / L; } } console.log(who.padEnd(11), dur.toFixed(2) + 's', 'pitch~' + Math.round(f0), 'marks', JSON.stringify(marks), Math.round(Buffer.concat(bits).length / 1024) + 'KB', text.slice(0, 70)); }
    else if (n % 25 === 0) console.log(`part ${part}: ${n} recorded, ${Math.round(sec)} s of speech in ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  console.log(`part ${part} finished: ${n} lines, ${Math.round(sec)} s of speech in ${Math.round((Date.now() - t0) / 1000)} s`);
}
