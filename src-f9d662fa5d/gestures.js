// Turns MediaPipe body landmarks into game controls. No browser APIs here, so it can be tested in Node.
// World landmarks: metres, origin at the hips, x to image right, y down, z negative towards the camera.
// The avatar faces away from the viewer (-Z), so avatar = (-x, -y, z).

const L = { nose: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26 };
const seen = p => p && (p.visibility ?? 1) > 0.5;

function dir(a, b) {
  const x = -(b.x - a.x), y = -(b.y - a.y), z = b.z - a.z, n = Math.hypot(x, y, z) || 1;
  return [x / n, y / n, z / n];
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

export class Gestures {
  constructor() { this.reset(); }
  reset() {
    this.calib = []; this.base = null; this.fit = null; this.arms = null;
    this.pushT = 0; this.upT = 0; this.leftT = 0; this.penT = 0; this.wasUp = false; this.swordCd = 0; this.jumpCd = 0;
    this.latch = {}; this.knee = 0; this.jogT = 0; this.last = null;
  }

  // w: world landmarks, s: screen landmarks (0..1), t: seconds
  update(w, s, t) {
    const out = { ok: false, fire: false, sword: false, q: false, e: false, r: false, jump: false, run: false, turn: 0, arms: null, progress: 0, pen: null };
    if (!w || !s || ![L.ls, L.rs].every(i => seen(w[i]))) { this.last = null; return out; }
    const dt = this.last === null ? 0.033 : Math.min(0.2, Math.max(0.001, t - this.last));
    this.last = t;
    const mid = { x: (s[L.ls].x + s[L.rs].x) / 2, y: (s[L.ls].y + s[L.rs].y) / 2 };

    // Calibration: about a second of standing in view. Learns the player's build and neutral pose.
    if (!this.base) {
      const hips = seen(w[L.lh]) && seen(w[L.rh]);
      this.calib.push({
        x: mid.x, y: mid.y, sw: dist(w[L.ls], w[L.rs]),
        torso: hips ? Math.abs((w[L.lh].y + w[L.rh].y) / 2 - (w[L.ls].y + w[L.rs].y) / 2) : 0.5,
        arm: seen(w[L.re]) && seen(w[L.rw]) ? dist(w[L.rs], w[L.re]) + dist(w[L.re], w[L.rw]) : 0.52,
        sh: Math.abs(s[L.ls].x - s[L.rs].x),
      });
      out.progress = this.calib.length / 25;
      if (this.calib.length < 25) return out;
      const m = k => median(this.calib.map(c => c[k]));
      this.base = { x: m('x'), y: m('y'), sh: m('sh') };
      const c = v => Math.max(0.82, Math.min(1.22, v));
      this.fit = [c(m('sw') / 0.35), c(m('torso') / 0.5), c(m('arm') / 0.52)]; // shoulders, torso, arms
    }
    out.ok = true; out.progress = 1;

    // Arms drive the avatar directly.
    const arm = (sh, el, wr, prev) => {
      if (!seen(w[el]) || !seen(w[wr])) return prev;
      const now = [...dir(w[sh], w[el]), ...dir(w[el], w[wr])];
      return prev ? prev.map((v, i) => v + (now[i] - v) * 0.55) : now;
    };
    const hang = [0, -1, 0, 0, -1, 0];
    const p = this.arms || { r: hang, l: hang };
    this.arms = { r: arm(L.rs, L.re, L.rw, p.r), l: arm(L.ls, L.le, L.lw, p.l) };
    out.arms = [...this.arms.r, ...this.arms.l];

    const reach = (sh, wr) => (seen(w[wr]) ? w[sh].z - w[wr].z : 0); // hand pushed towards the camera
    const level = (sh, wr) => seen(w[wr]) && Math.abs(w[wr].y - w[sh].y) < 0.32;
    const above = wr => seen(w[wr]) && w[wr].y < w[L.nose].y - 0.08;
    const rf = reach(L.rs, L.rw) > 0.3 && level(L.rs, L.rw);
    const lf = reach(L.ls, L.lw) > 0.3 && level(L.ls, L.lw);
    const ru = above(L.rw), lu = above(L.lw);

    // Left hand up holds a brush; the right hand moves it. In shoulder widths, x to your right, y up.
    this.penT = lu && seen(w[L.rw]) ? this.penT + dt : 0;
    if (this.penT > 0.15) { const u = this.base.sh || 0.2; out.pen = [-(s[L.rw].x - mid.x) / u, -(s[L.rw].y - mid.y) * 0.75 / u]; }

    // A held pose fires once, then has to be released.
    const once = (k, on, held, need) => {
      if (!on) { this.latch[k] = false; return false; }
      if (held >= need && !this.latch[k]) { this.latch[k] = true; return true; }
      return false;
    };
    this.pushT = rf && lf ? this.pushT + dt : 0;
    this.upT = ru && lu ? this.upT + dt : 0;
    this.leftT = lu && !ru ? this.leftT + dt : 0;
    out.q = once('q', rf && lf, this.pushT, 0.12);
    out.r = once('r', ru && lu, this.upT, 0.45);
    out.e = once('e', lu && !ru, this.leftT, 0.22);
    out.fire = rf && !lf;
    out.run = lf && !rf;

    // Sword: right hand goes from overhead to below the shoulder quickly.
    this.swordCd -= dt; this.jumpCd -= dt;
    if (ru && !lu) { this.wasUp = true; this.upAt = t; }
    else if (this.wasUp && seen(w[L.rw]) && w[L.rw].y > w[L.rs].y) {
      if (t - this.upAt < 0.55 && this.swordCd <= 0) { out.sword = true; this.swordCd = 0.3; }
      this.wasUp = false;
    }

    // Lean to turn, hop to jump. Measured against shoulder width so distance from the camera does not matter.
    const lean = -(mid.x - this.base.x) / (this.base.sh || 0.2);
    out.turn = Math.abs(lean) < 0.22 ? 0 : Math.max(-1, Math.min(1, (lean - Math.sign(lean) * 0.22) * 1.6));
    const rise = (this.base.y - mid.y) / (this.base.sh || 0.2);
    if (rise > 0.42 && this.jumpCd <= 0) { out.jump = true; this.jumpCd = 0.6; }
    const settle = Math.min(1, dt * 0.25); // follow slow drift, such as sitting down
    this.base.y += (mid.y - this.base.y) * settle;

    // Jog on the spot: alternating knees.
    if (seen(w[L.lk]) && seen(w[L.rk])) {
      const k = w[L.lk].y - w[L.rk].y;
      const side = k > 0.1 ? 1 : k < -0.1 ? -1 : 0;
      if (side && side !== this.knee) { if (this.knee) this.jogT = t + 0.7; this.knee = side; }
    }
    if (t < this.jogT) out.run = true;
    return out;
  }
}
