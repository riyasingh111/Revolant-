// Your level, your badges and what they unlock. Kept in this browser, counted from everything you do in any mode.
import { MISSIONS, WORLDS } from './missions.js';

const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; }, $ = s => document.querySelector(s);
export const TITLES = [[1, 'Rookie'], [3, 'Sidekick'], [5, 'Street hero'], [8, 'City guard'], [11, 'Headliner'], [15, 'Legend'], [20, 'Myth']];
export const GLOWS = [{ at: 1, n: 'Your own', c: '' }, { at: 2, n: 'Gold', c: '#ffc23a' }, { at: 4, n: 'Ice', c: '#7fe8ff' }, { at: 6, n: 'Rose', c: '#ff6f9f' }, { at: 8, n: 'Toxic', c: '#a8ff3a' }, { at: 10, n: 'Violet', c: '#b07aff' }, { at: 12, n: 'Ember', c: '#ff5a2a' }, { at: 15, n: 'Rainbow', c: 'rainbow' }];
// Points needed to stand at the start of a level.
export const need = level => 180 * (level - 1) + 28 * (level - 1) * (level - 2);
export const levelOf = xp => { let l = 1; while (l < 99 && xp >= need(l + 1)) l++; return l; };
export const titleOf = level => TITLES.filter(t => t[0] <= level).at(-1)[1];

const world = i => s => MISSIONS.every((m, n) => m.w !== i || s.stars[n]), sum = s => Object.values(s.stars).reduce((a, b) => a + b, 0);
// t: 1 bronze, 2 silver, 3 gold. of: how far along you are, and how far there is to go.
export const BADGES = [
  { k: 'first', t: 1, n: 'First day done', d: 'Finish mission 1', of: s => [s.stars[0] ? 1 : 0, 1] },
  { k: 'perfect', t: 1, n: 'Show-off', d: 'Get all three stars in one mission', of: s => [Object.values(s.stars).includes(3) ? 1 : 0, 1] },
  ...WORLDS.map((w, i) => ({ k: 'w' + i, t: i < 2 ? 1 : i < 5 ? 2 : 3, n: ['Local hero', 'Bomb squad', 'Hot feet', 'Moonwalker', 'Louder', 'The last word'][i], d: `Finish every mission in ${w.n}`, of: s => [MISSIONS.filter((m, n) => m.w === i && s.stars[n]).length, 4], ok: world(i) })),
  { k: 'stars30', t: 2, n: 'Stargazer', d: 'Collect 30 stars', of: s => [sum(s), 30] }, { k: 'stars72', t: 3, n: 'Nothing left to prove', d: 'Collect all 72 stars', of: s => [sum(s), 72] },
  { k: 'kill50', t: 1, n: 'Warm-up', d: 'Beat 50 enemies', of: s => [s.kill || 0, 50] }, { k: 'kill500', t: 2, n: 'Crowd control', d: 'Beat 500 enemies', of: s => [s.kill || 0, 500] }, { k: 'kill2000', t: 3, n: 'Quiet neighbourhood', d: 'Beat 2,000 enemies', of: s => [s.kill || 0, 2000] },
  { k: 'sword', t: 1, n: 'Old school', d: 'Beat 40 enemies with the sword', of: s => [s.sword || 0, 40] }, { k: 'air', t: 2, n: 'Look, no feet', d: 'Beat 40 enemies while in the air', of: s => [s.air || 0, 40] }, { k: 'ult', t: 1, n: 'Drama', d: 'Use your big power 20 times', of: s => [s.ult || 0, 20] },
  { k: 'boom', t: 2, n: 'Chain reaction', d: 'Blow up 4 enemies with one bomber', of: s => [s.boom || 0, 4] }, { k: 'swing', t: 1, n: 'Frequent flyer', d: 'Swing 150 times', of: s => [s.swing || 0, 150] }, { k: 'high', t: 1, n: 'Nice view', d: 'Climb to 100 metres', of: s => [Math.round(s.high || 0), 100] },
  { k: 'streak', t: 2, n: 'Do not stop', d: 'Beat 10 enemies in a row', of: s => [s.streak || 0, 10] }, { k: 'pal', t: 1, n: 'Better together', d: 'Take on a villain who gives up', of: s => [s.pal || 0, 1] }, { k: 'mom', t: 1, n: 'Yes, Mom', d: 'Get told off by your mother', of: s => [s.mom || 0, 1] },
  { k: 'task', t: 1, n: 'Helpful', d: 'Finish 10 tasks in the free city', of: s => [s.task || 0, 10] }, { k: 'chapter', t: 2, n: 'Page turner', d: 'Finish 6 story chapters', of: s => [s.chapter || 0, 6] }, { k: 'cup', t: 3, n: 'Champion', d: 'Win the Skyline Cup', of: s => [s.cup || 0, 1] },
  { k: 'friend', t: 1, n: 'Not alone', d: 'Finish a mission with a friend', of: s => [s.friend || 0, 1] }, { k: 'versus', t: 2, n: 'Nothing personal', d: 'Win 3 Versus matches', of: s => [s.versus || 0, 3] }, { k: 'tour', t: 2, n: 'Tourist', d: 'Play all four big games', of: s => [Object.keys(s.games || {}).length, 4] }, { k: 'rich', t: 2, n: 'Comfortable', d: 'Have $2,000 at once', of: s => [s.rich || 0, 2000] },
];
export const earned = (b, s) => { const [a, n] = b.of(s); return a >= n; };

export class Rank {
  // g: store, snd, faces, playing(), perk()
  constructor(g) { Object.assign(this, g); let s = null; try { s = JSON.parse(g.store.get('rank', 'null')); } catch { } this.s = { xp: 0, have: {}, glow: 0, ...(s && typeof s === 'object' ? s : {}) }; this.s.stars = { ...(this.s.stars || {}) }; this.queue = []; this.fresh = []; }
  save() { this.store.set('rank', JSON.stringify(this.s)); }
  get level() { return levelOf(this.s.xp); }
  get next() { let n = MISSIONS.findIndex((_, i) => !this.s.stars[i]); return n < 0 ? MISSIONS.length - 1 : n; } // the first one you have not finished
  get done() { return Object.keys(this.s.stars).length; }
  open(n) { return n <= this.next || !!this.s.stars[n]; }
  // What your shots look like. Empty means your hero's own colour.
  glow(t) { const g = GLOWS[this.s.glow]; return !g || g.at > this.level ? '' : g.c === 'rainbow' ? `hsl(${Math.round(t * 140) % 360},100%,62%)` : g.c; }
  xp(n) { const was = this.level; this.s.xp += Math.round(n); const now = this.level; if (now > was) { const g = GLOWS.find(o => o.at > was && o.at <= now); this.toast('up', `Level ${now}`, titleOf(now) !== titleOf(was) ? `You are now a ${titleOf(now)}` : g ? `New shot colour: ${g.n}` : '$60 for the shop'); if (this.playing()) this.perk(); } this.later(); }
  count(k, n = 1, most) { this.s[k] = most ? Math.max(this.s[k] || 0, n) : (this.s[k] || 0) + n; this.check(k); }
  check() { for (const b of BADGES) if (!this.s.have[b.k] && earned(b, this.s)) { this.s.have[b.k] = 1; this.fresh.push(b); this.toast('badge', b.n, b.d, b); this.s.xp += 40; } this.later(); }
  later() { this.wait ||= setTimeout(() => { this.wait = 0; this.save(); }, 800); }
  mission(n, stars, friends) { const was = this.s.stars[n] || 0, got = 30 + (was ? 0 : 70) + 40 * Math.max(0, stars - was); this.s.stars[n] = Math.max(was, stars); if (friends) this.count('friend'); this.xp(got); this.check(); this.save(); return got; }
  // One at a time, at the top of the screen, never over the fight.
  toast(kind, title, sub, b) { if (this.mute) return; this.queue.push([kind, title, sub, b]); if (!this.showing) this.pop(); }
  pop() { const o = this.queue.shift(), box = $('#toast'); this.showing = !!o; if (!o) { box.classList.remove('on'); return; } const [kind, title, sub, b] = o, w = el('div'); w.append(el('small', kind === 'up' ? 'Level up' : 'New badge'), el('b', title), el('span', sub)); box.replaceChildren(b ? medal(b, true) : el('i', String(this.level), 'lv'), w); box.classList.add('on'); this.snd.play('chime'); setTimeout(() => { box.classList.remove('on'); setTimeout(() => this.pop(), 350); }, 3200); }

  // ---------- Menu ----------
  chip() { const l = this.level, a = need(l), b = need(l + 1), d = el('div', undefined, 'chip'), bar = el('i'), s = el('s'); s.style.transform = `scaleX(${(this.s.xp - a) / (b - a)})`; bar.append(s); d.append(el('b', String(l), 'lv'), el('span', titleOf(l)), bar, el('small', `${b - this.s.xp} points to level ${l + 1}`)); return d; }
  draw(box) {
    const have = BADGES.filter(b => this.s.have[b.k]).length, glow = el('div', undefined, 'glows'), grid = el('div', undefined, 'medals');
    GLOWS.forEach((g, i) => { const b = el('button', undefined, g.at > this.level ? 'locked' : ''); b.type = 'button'; b.disabled = g.at > this.level; b.setAttribute('aria-pressed', i === this.s.glow); b.style.setProperty('--g', g.c === 'rainbow' ? 'conic-gradient(#ff5a5a,#ffd23a,#5dff8a,#5ab4ff,#c86bff,#ff5a5a)' : g.c || 'var(--hero)'); b.append(el('i'), el('span', g.at > this.level ? 'Level ' + g.at : g.n)); b.onclick = () => { this.s.glow = i; this.save(); this.draw(box); }; glow.append(b); });
    for (const b of [...BADGES].sort((a, c) => (this.s.have[c.k] || 0) - (this.s.have[a.k] || 0))) { const on = !!this.s.have[b.k], d = el('div', undefined, on ? 'on' : ''), w = el('div'), [a, n] = b.of(this.s); w.append(el('b', b.n), el('small', b.d + (on || n < 2 ? '' : `, ${Math.min(a, n)} of ${n}`))); d.append(medal(b, on), w); grid.append(d); }
    box.replaceChildren(this.chip(), el('h3', 'Shot colour'), glow, el('h3', `Badges, ${have} of ${BADGES.length}`), grid);
  }
}
// A struck medal: ribbon, rim, and a mark for what it is for.
const MARK = { first: 'M12 4v16M8 8l4-4', perfect: 'M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.700z', stars: 'M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.700z', kill: 'M5 5l14 14M19 5L5 19', sword: 'M20 4L8 16M6 12l6 6M4 20l4-4', air: 'M12 20V5m-6 6 6-6 6 6M5 21h14', ult: 'M13 2 5 14h6l-1 8 9-13h-6z', boom: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3', swing: 'M4 3h16M12 3c0 7-3 11-8 14', high: 'M3 20 10 6l4 8 2-4 5 10z', streak: 'M4 18l5-6 4 3 7-10', pal: 'M8 11a3 3 0 1 0 0-.1M16 11a3 3 0 1 0 0-.1M3 20c0-6 10-6 10 0M11 20c0-6 10-6 10 0', friend: 'M8 11a3 3 0 1 0 0-.1M16 11a3 3 0 1 0 0-.1M3 20c0-6 10-6 10 0M11 20c0-6 10-6 10 0', mom: 'M12 20C2 13 4 5 8.500 5c2 0 3 1.500 3.500 3 .5-1.500 1.500-3 3.500-3C20 5 22 13 12 20z', task: 'M4 12l5 5L20 6', chapter: 'M4 5h7v14H4zM13 5h7v14h-7z', cup: 'M7 4h10v6a5 5 0 0 1-10 0zM12 15v4M8 20h8', versus: 'M4 5l7 7-7 7M20 5l-7 7 7 7', tour: 'M12 3a9 9 0 1 0 .1 0M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', rich: 'M16 7c-6-4-9 3-4 5s2 9-5 5M12 3v18', w: 'M5 21V4M5 5h13l-3 4 3 4H5' };
export function medal(b, on) {
  const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), add = (t, a) => { const e = document.createElementNS(n, t); for (const k in a) e.setAttribute(k, a[k]); s.append(e); return e; }, c = on ? [, ['#f0a878', '#8a4a22'], ['#eef4f8', '#7d8c99'], ['#ffe28a', '#a8741a']][b.t] : ['#3a424b', '#20262c'], id = 'md' + b.k + (on ? 1 : 0);
  s.setAttribute('viewBox', '0 0 48 56'); s.setAttribute('class', 'medal'); s.setAttribute('aria-hidden', 'true'); const g = add('linearGradient', { id, x1: 0, y1: 0, x2: 0.7, y2: 1 }); for (const [o, k] of [[0, c[0]], [1, c[1]]]) { const e = document.createElementNS(n, 'stop'); e.setAttribute('offset', o); e.setAttribute('stop-color', k); g.append(e); }
  add('path', { d: 'M13 0h9l5 16-8 5zM35 0h-9l-5 16 8 5z', fill: on ? 'var(--hero)' : '#2a3138' }); add('circle', { cx: 24, cy: 35, r: 19, fill: `url(#${id})` }); add('circle', { cx: 24, cy: 35, r: 15, fill: 'none', stroke: on ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.12)', 'stroke-width': 1.5 }); add('path', { d: MARK[b.k] || MARK[b.k.replace(/\d+$/, '')] || MARK.w, transform: 'translate(12.500 23.500) scale(.96)', fill: 'none', stroke: on ? 'rgba(20,14,6,.82)' : '#59636d', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); return s;
}
