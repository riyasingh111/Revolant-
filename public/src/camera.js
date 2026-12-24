// Webcam body control. All tracking runs on this computer; no picture is ever sent anywhere.
import { Gestures } from './gestures.js';

const POSE = new URL('../lib/pose/', import.meta.url).href;
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26]];

export class BodyCam {
  constructor(canvas) { this.canvas = canvas; this.on = false; this.g = new Gestures(); this.out = null; this.queue = {}; }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs localhost or an https address.');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: 30 }, audio: false });
    try {
      if (!window.Pose) await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = POSE + 'pose.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load body tracking.'));
        document.head.append(s);
      });
      this.video = document.createElement('video');
      Object.assign(this.video, { srcObject: stream, muted: true, playsInline: true });
      await this.video.play();
      if (!this.pose) {
        this.pose = new window.Pose({ locateFile: f => POSE + f });
        this.pose.setOptions({ modelComplexity: 0, smoothLandmarks: true, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });
        this.pose.onResults(r => this.result(r));
      }
    } catch (e) { stream.getTracks().forEach(t => t.stop()); throw e; }
    this.stream = stream; this.on = true; this.g.reset(); this.fitSent = false;
    this.loop();
  }

  stop() {
    this.on = false; this.out = null;
    this.stream?.getTracks().forEach(t => t.stop());
  }

  async loop() {
    while (this.on) {
      const t0 = performance.now();
      try { if (this.video.readyState >= 2) await this.pose.send({ image: this.video }); }
      catch (e) { console.error('Body tracking stopped', e); this.stop(); this.onfail?.(); return; }
      // Leave time for the game to draw.
      await new Promise(r => setTimeout(r, Math.max(8, 40 - (performance.now() - t0))));
    }
  }

  result(r) {
    if (!this.on) return;
    const o = this.g.update(r.poseWorldLandmarks, r.poseLandmarks, performance.now() / 1000);
    for (const k of ['sword', 'q', 'e', 'r', 'jump']) if (o[k]) this.queue[k] = true;
    this.out = o; this.at = performance.now();
    if (this.g.fit && !this.fitSent) { this.fitSent = true; this.onfit?.(this.g.fit); }
    this.draw(r.poseLandmarks, o);
  }

  take(k) { const v = this.queue[k]; this.queue[k] = false; return !!v; }
  get live() { return this.on && this.out?.ok && performance.now() - this.at < 500 ? this.out : null; }

  draw(lm, o) {
    const c = this.canvas, x = c.getContext('2d'), W = c.width, H = c.height;
    x.save(); x.translate(W, 0); x.scale(-1, 1); // mirror, so it moves like you do
    x.drawImage(this.video, 0, 0, W, H);
    x.fillStyle = 'rgba(8,22,28,.45)'; x.fillRect(0, 0, W, H);
    if (lm) {
      x.strokeStyle = o.ok ? '#ffb02e' : '#e8efe9'; x.lineWidth = 4; x.lineCap = 'round';
      for (const [a, b] of BONES) if (lm[a].visibility > 0.4 && lm[b].visibility > 0.4) {
        x.beginPath(); x.moveTo(lm[a].x * W, lm[a].y * H); x.lineTo(lm[b].x * W, lm[b].y * H); x.stroke();
      }
    }
    x.restore();
    const label = !lm ? 'Step into view' : !o.ok ? 'Stand still, fitting ' + Math.round(o.progress * 100) + '%'
      : [o.fire && 'Shoot', o.run && 'Run', o.turn && (o.turn > 0 ? 'Turn right' : 'Turn left')].filter(Boolean).join(' + ') || 'Tracking you';
    x.fillStyle = '#fff'; x.font = '600 13px Bahnschrift, sans-serif'; x.fillText(label, 8, H - 9);
  }
}
