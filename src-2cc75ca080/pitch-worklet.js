// Real-time pitch shifter: two read heads sweep a short delay line and crossfade into each other.
class Pitch extends AudioWorkletProcessor {
  constructor(o) { super(); this.k = o.processorOptions.ratio; this.n = 8192; this.b = new Float32Array(this.n); this.w = 0; this.ph = 0; this.len = Math.round(sampleRate * 0.045); }
  read(d) { let p = this.w - d; while (p < 0) p += this.n; const i = Math.floor(p), f = p - i; return this.b[i % this.n] * (1 - f) + this.b[(i + 1) % this.n] * f; }
  process([input], [out]) {
    const x = input[0], y = out[0];
    for (let i = 0; i < y.length; i++) {
      this.b[this.w] = x ? x[i] : 0;
      if (this.k === 1) y[i] = this.b[this.w];
      else {
        this.ph = (this.ph + (1 - this.k) / this.len + 1) % 1; const q = (this.ph + 0.5) % 1;
        const a = Math.sin(Math.PI * this.ph) ** 2;
        y[i] = this.read(2 + this.ph * this.len) * a + this.read(2 + q * this.len) * (1 - a);
      }
      this.w = (this.w + 1) % this.n;
    }
    for (let c = 1; c < out.length; c++) out[c].set(y);
    return true;
  }
}
registerProcessor('pitch', Pitch);
