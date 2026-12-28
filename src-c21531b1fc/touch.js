// Thumb controls for phones and tablets: a stick that appears under the left thumb,
// the rest of the screen to look around, and buttons that can be held while looking.
import { PORTAL } from './portal.js';
const $ = s => document.querySelector(s), REACH = 54;

export const pad = { x: 0, y: 0, size: 0, run: false };

// Follows one finger from the moment it lands on a node until it lifts.
function finger(node, { down, move, up }) {
  let id = null, x = 0, y = 0;
  node.addEventListener('pointerdown', e => {
    if (id !== null || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault(); id = e.pointerId; x = e.clientX; y = e.clientY; try { node.setPointerCapture(id); } catch { } down?.(e);
  });
  node.addEventListener('pointermove', e => { if (e.pointerId !== id) return; move?.(e.clientX - x, e.clientY - y, e); x = e.clientX; y = e.clientY; });
  const end = e => { if (e.pointerId !== id) return; id = null; up?.(e); };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(k, end);
}

// o: look(dx, dy) turns the camera; press(name) and release(name) for buttons and powers.
export function thumbs(o) {
  const stick = $('#stick'), knob = $('#stick i'), rest = () => { stick.style.left = stick.style.top = ''; stick.classList.remove('on'); knob.style.transform = ''; Object.assign(pad, { x: 0, y: 0, size: 0, run: false }); };
  let bx = 0, by = 0;
  finger($('#stickzone'), {
    down: e => { bx = e.clientX; by = e.clientY; stick.style.left = bx + 'px'; stick.style.top = by + 'px'; stick.classList.add('on'); },
    move: (_, __, e) => {
      let dx = e.clientX - bx, dy = e.clientY - by; const d = Math.hypot(dx, dy) || 1;
      if (d > REACH * 1.35) { const k = 1 - REACH * 1.35 / d; bx += dx * k; by += dy * k; stick.style.left = bx + 'px'; stick.style.top = by + 'px'; dx = e.clientX - bx; dy = e.clientY - by; } // the stick follows a thumb that wanders off
      const m = Math.min(1, d / REACH), n = Math.hypot(dx, dy) || 1; pad.size = m < 0.16 ? 0 : m; pad.x = pad.size ? dx / n * m : 0; pad.y = pad.size ? dy / n * m : 0; pad.run = m > 0.94;
      stick.classList.toggle('run', pad.run); knob.style.transform = `translate(${dx / n * m * REACH}px, ${dy / n * m * REACH}px)`;
    },
    up: () => { rest(); stick.classList.remove('run'); },
  });
  finger($('#lookzone'), { move: o.look });
  for (const b of document.querySelectorAll('#pad [data-k]')) finger(b, { down: () => { b.classList.add('held'); o.press(b.dataset.k); }, move: b.dataset.k === 'fire' ? o.look : null, up: () => { b.classList.remove('held'); o.release(b.dataset.k); } });
  $('#powers').addEventListener('pointerdown', e => { const p = e.target.closest('.pw'); if (!p || !document.body.classList.contains('touch')) return; e.preventDefault(); o.press(p.classList[1]); });
}

// Fills the screen and turns it sideways where the browser allows it. iPhones do not; the game works either way up.
export function fullscreen() {
  const d = document.documentElement; if (PORTAL || document.fullscreenElement || !d.requestFullscreen) return;
  d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { });
}
