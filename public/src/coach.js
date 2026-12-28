// The hero screen's teacher: what to do when the camera or microphone is blocked, the body moves with a tick
// for each one you manage, and the buttons for everybody who plays without a camera.
import { PORTAL } from './portal.js';
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };

// Drawn as in a mirror: your right hand is on the right. h: the hand comes towards the camera.
export const MOVES = [
  { k: 'fire', n: 'Shoot', d: 'Push your right hand at the camera', r: [15, 19, 1], l: [-11, 34] },
  { k: 'run', n: 'Run', d: 'Push your left hand forward, or jog on the spot', r: [11, 34], l: [-15, 19, 1] },
  { k: 'turn', n: 'Turn', d: 'Lean left or right', r: [18, 32], l: [-4, 35], lean: 7 },
  { k: 'jump', n: 'Jump', d: 'Hop', r: [14, 26], l: [-14, 26], up: 5 },
  { k: 'sword', n: 'Sword', d: 'Right hand up, then chop down fast', r: [15, 2], l: [-11, 34], cut: 1 },
  { k: 'q', n: 'First power', d: 'Push both hands at the camera', r: [13, 20, 1], l: [-13, 20, 1] },
  { k: 'e', n: 'Second power', d: 'Left hand up', r: [11, 34], l: [-15, 2] },
  { k: 'r', n: 'Big power', d: 'Both hands up, hold half a second', r: [14, 1], l: [-14, 1] },
];
// Which of the moves this moment shows.
export const made = o => (o?.ok ? MOVES.filter(m => o[m.k]).map(m => m.k) : []);

// What went wrong, in words a player can use. kind: camera or microphone
export function why(e, kind, state) {
  const n = e?.name, Kind = kind[0].toUpperCase() + kind.slice(1);
  if (n === 'NotAllowedError' || n === 'SecurityError') return state === 'denied' ? { blocked: true, s: `${Kind} is blocked in this browser.` } : { blocked: true, s: `The browser did not get a yes for the ${kind}.` };
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return { s: `No ${kind} was found. Plug one in, or play without it.` };
  if (n === 'NotReadableError' || n === 'AbortError') return { s: `Another app is using the ${kind}. Close video calls and other camera apps, then try again.` };
  if (n === 'Silent') return { s: 'I heard nothing. Come closer, and check that the microphone is not muted.' };
  return { s: e?.message || `The ${kind} could not start.` };
}
export const allowed = async kind => { try { return (await navigator.permissions.query({ name: kind })).state; } catch { return 'prompt'; } };

export function fixes(kind, touch) {
  return touch ? ['Tap the icon to the left of the web address.', `Open Permissions and set ${kind} to Allow.`, 'Reload this page.']
    : ['Click the icon to the left of the web address.', `Set ${kind} to Allow, then reload.`, 'No address bar, or no such icon? Copy the link and open it in Chrome or Edge.'];
}
export function blockedCard(kind, touch) {
  const box = el('div', undefined, 'fix'), ol = el('ol'); ol.append(...fixes(kind, touch).map(s => el('li', s)));
  const b = el('button', 'Copy the game link'); b.type = 'button';
  b.onclick = async () => { const link = location.origin + location.pathname; try { await navigator.clipboard.writeText(link); b.textContent = 'Copied. Paste it in Chrome or Edge'; } catch { const i = el('input'); i.readOnly = true; i.value = link; i.setAttribute('aria-label', 'Game link'); b.replaceWith(i); i.select(); } };
  box.append(ol, b); return box;
}

const NS = 'http://www.w3.org/2000/svg';
function figure(m) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-24 -6 48 62'); s.setAttribute('aria-hidden', 'true');
  const add = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); s.append(e); return e; }, L = m.lean || 0, u = -(m.up || 0);
  add('circle', { cx: L, cy: 8 + u, r: 5.2, class: 'fill' }); add('path', { d: `M${L * 0.7} ${15 + u}L0 ${33 + u}M0 ${33 + u}L-6 ${50 + u}M0 ${33 + u}L6 ${50 + u}` });
  for (const [x, y, near] of [m.r, m.l]) { const sx = L * 0.7 + Math.sign(x || 1) * 5, on = near || y < 5; add('path', { d: `M${sx} ${17 + u}L${x} ${y + u}`, class: on ? 'on' : '' }); if (on) add('circle', { cx: x, cy: y + u, r: near ? 5 : 3, class: 'fill on' }); }
  if (m.cut) add('path', { d: 'M20 4Q25 14 18 27M18 27L22 22M18 27L15 21', class: 'on' }); if (m.up) add('path', { d: 'M-9 54H9', class: 'on' }); if (m.lean) add('path', { d: 'M13 6H21M21 6L17 3M21 6L17 9', class: 'on' });
  return s;
}

export class Coach {
  // o: box, touch(), hero() -> { q, e, r } power names, win(key), all()
  constructor(o) { Object.assign(this, o); this.done = new Set(); }
  draw() {
    const t = this.touch(), P = this.hero(), keys = el('dl', undefined, 'keys');
    const rows = t ? [['Move', 'Left thumb, anywhere on the left half'], ['Look', 'Right thumb, slide'], ['Shoot', 'The big button. It aims for you'], ['Climb', 'Run into a wall and hold Jump'], ['Swing', 'Jump, then hold Swing'], ['Stuck?', 'Follow the gold arrows. A button to carry you there comes up']]
      : [['W A S D', 'Move. Shift to sprint'], ['Mouse', 'Look. Left click shoots, right click is the sword'], ['Space', 'Jump, twice for more. Hold it at a wall to climb'], ['Shift', 'Hold it in the air to swing'], ['Q E R', `${P.q}, ${P.e}, ${P.r}`], ['G', 'Get in a car, or out'], ['J', 'Stuck? It shows you, or carries you there']];
    for (const [a, b] of rows) keys.append(el('dt', a), el('dd', b));
    const list = el('ul', undefined, 'moves');
    for (const m of MOVES) { const li = el('li'), w = el('div'), nm = P[m.k] ? `${m.n}: ${P[m.k]}` : m.n; li.dataset.k = m.k; w.append(el('b', nm), el('span', m.d)); li.append(figure(m), w); if (this.done.has(m.k)) li.className = 'done'; list.append(li); }
    this.box.replaceChildren(el('h2', 'How to play'), el('p', 'Follow the gold arrows. The line under them always says what to do next.'), keys, ...(PORTAL ? [] : [el('h2', 'Moves for the camera'), this.line = el('p', this.score()), list]));
  }
  score() { const n = this.done.size; return n >= MOVES.length ? 'You know them all. Go and play.' : n ? `${n} of ${MOVES.length} done. Keep going.` : 'Turn on the camera and try them here. Each one gets a tick.'; }
  see(o) {
    for (const k of made(o)) { const li = this.box.querySelector(`[data-k=${k}]`); li?.classList.add('now'); clearTimeout(this['t' + k]); this['t' + k] = setTimeout(() => li?.classList.remove('now'), 500); if (this.done.has(k)) continue; this.done.add(k); li?.classList.add('done'); if (this.line) this.line.textContent = this.score(); this.win(k); if (this.done.size === MOVES.length) this.all(); }
  }
}
