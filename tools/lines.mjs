// Every line somebody says out loud in the game, with who says it: [who, text]. tools/voices.mjs records them, and a test
// checks that none is missing.
import fs from 'node:fs';
import { CHAPTERS, ORIGINS, GAGS, LINES as SHOUTS, RIVAL_ORDER, vsPage, winPage, CUP_END, NAMES } from '../public/src/script.js';
import { INTRO, LEADS, JOBS, DUO, ALLY, CHATTER, BARKS } from '../public/src/tale.js';
import { TASK, AFTER, PASS, QUIPS, KEEPER, MOM } from '../public/src/gossip.js';
import { WORDS, SEASON2, DINNERS, DATE } from '../public/src/horizon.js';
import { TWISTS } from '../public/src/life.js';
import { MISSIONS } from '../public/src/missions.js';
import { HEROES } from '../public/src/shared.js';
import { ROAD } from '../public/src/road.js';
import { KATHA } from '../public/src/katha.js';

// Tables inside files that only run in a browser are read out of the source.
function table(file, name) {
  const s = fs.readFileSync(new URL('../public/src/' + file, import.meta.url), 'utf8'), at = s.indexOf(name + ' = {'); if (at < 0) throw new Error(`${file} has no ${name}`);
  let i = s.indexOf('{', at), n = 0, q = ''; const from = i;
  for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '\'' || c === '"' || c === '`') q = c; else if (c === '{') n++; else if (c === '}' && !--n) break; }
  return new Function('return ' + s.slice(from, i + 1))();
}

export function lines() {
  const out = new Map(), H = Object.keys(HEROES), P = table('story.js', 'PEOPLE'), LOVES = Object.keys(P), first = k => P[k].name.split(' ')[0];
  const put = (who, text) => { text = text?.trim(); if (text && /[a-z0-9]/i.test(text)) out.set(who + '|' + text, [who, text]); };
  const speakers = w => (w === 'me' || w === 'other' ? H : w === 'love' ? LOVES : w === 'saved' || w === 'missed' ? [...LOVES, 'pip'] : [w]);
  // {love} and {word} are filled in while you play, so each way it can be filled is a line of its own
  const say = (w, text) => { for (const who of speakers(w)) { let all = [text]; if (text.includes('{word}')) all = WORDS.map(x => text.replaceAll('{word}', x)); if (text.includes('{love}')) all = all.flatMap(t => (LOVES.includes(who) && w === 'love' ? [who] : LOVES).map(l => t.replaceAll('{love}', first(l)))); for (const t of all) put(who, t); } };
  const scenes = v => { // pages and film shots, however deep they are
    if (Array.isArray(v)) return v.forEach(scenes); if (!v || typeof v !== 'object') return;
    if (Array.isArray(v.say)) v.say.forEach(([w, t]) => say(w, t)); if (v.top) put('narrator', v.top + '. ' + v.bottom + '.'); if (v.choose) v.choose.forEach(([, , w, reply]) => reply && say(w, reply));
    for (const [k, x] of Object.entries(v)) if (!['say', 'choose', 'cast'].includes(k)) scenes(x);
  };
  scenes([CHAPTERS, ORIGINS, GAGS, CUP_END, SEASON2, DINNERS]); RIVAL_ORDER.forEach((r, i) => scenes([vsPage(r, i), winPage(r)])); H.forEach(h => scenes(INTRO(h))); LOVES.forEach(l => [0, 1, 2].forEach(n => scenes(DATE(l, n))));
  for (const l of [...LEADS.story, ...LEADS.two]) put('narrator', l.mission); for (const j of Object.values(JOBS)) say(j.who, j.line);
  for (const [w, d] of Object.entries(DUO)) Object.values(d).flat().forEach(t => put(w, t)); for (const h of H) { Object.values(BARKS[h]).flat().forEach(t => put(h, t)); put(h, HEROES[h].bark.r); SHOUTS[h].forEach(t => put(h, t)); ROAD.flat().forEach(t => put(h, t)); put(h, 'No. No, no, no.'); }
  for (const l of LOVES) { ROAD.forEach(([, b]) => put(l, b)); const p = P[l]; [p.fall, p.saved, p.bye, 'I know. I have known since the first rooftop. I love you too.', 'Then do not let go yet.', 'Goodbye, love.', 'You came. That is all I saw.'].forEach(t => put(l, t)); }
  CHATTER.forEach(t => put('husk', t)); Object.values(QUIPS).flat().forEach(t => put('husk', t)); for (const [w, a] of Object.entries(KEEPER)) a.forEach(t => put(w, t));
  const kin = [...LOVES, 'pip', 'nan'];
  for (const T of Object.values(TASK).flat()) for (const w of T.who === 'love' ? kin : [T.who]) [...T.open, ...(T.trip || []), T.won, T.lost].forEach(t => put(w, t));
  for (const [rel, a] of Object.entries(AFTER)) for (const w of rel === 'friend' ? kin : LOVES) a.forEach(t => put(w, t));
  for (const [rel, why] of Object.entries(PASS)) for (const say3 of Object.values(why).flat()) { for (const w of rel === 'friend' ? kin : LOVES) put(w, say3[0]); H.forEach(h => put(h, say3[1])); if (say3[2]) put('mom', say3[2]); }
  for (const [k, a] of Object.entries(MOM)) if (k !== 'foe') Object.values(a).flat().forEach(t => put('mom', t));
  Object.values(table('audio.js', 'LINES')).flat().forEach(t => put('narrator', t)); Object.values(table('arcade.js', 'SAY')).flat().forEach(t => put('narrator', t)); Object.values(table('pen.js', 'LINES')).flat().forEach(t => put('husk', t));
  TWISTS.slice(1).forEach(w => put('narrator', w.n + '. ' + w.line)); MISSIONS.forEach(m => put('narrator', `${m.n}. ${m.goal}.`)); put('narrator', 'Head Office is closed. Permanently.');
  Object.values(table('epic.js', 'EPIC')).flat().forEach(t => put('sutradhar', t)); KATHA.flat().forEach(k => put('sutradhar', k.t));
  return [...out.values()];
}
export { NAMES };
if (process.argv[1]?.endsWith('lines.mjs')) { const L = lines(), by = {}; for (const [w, t] of L) { (by[w] ||= [0, 0])[0]++; by[w][1] += t.length; } console.log(L.length, 'lines,', L.reduce((s, l) => s + l[1].length, 0), 'letters', by); }
