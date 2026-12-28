// Turns the player's own voice into their hero's, live, on this computer.
const FX = {
  tidewire: { ratio: 1.1, low: 5200, wobble: [5.5, 0.0012], echo: [0.09, 0.14] },   // speaking through water
  cinderjack: { ratio: 0.8, drive: 5, low: 6500 },                                  // iron and smoke
  lumoth: { ratio: 1.38, high: 260, echo: [0.16, 0.16] },                            // a small voice and its wings
  basalt: { ratio: 0.72, drive: 3, low: 5000, bass: 5 },                              // a talking bridge
  vex: { ratio: 0.96, echo: [0.24, 0.18], high: 180 },                                // half a second away
  galewright: { ratio: 0.9, wobble: [0.8, 0.0014], hall: 0.18 },                      // wind in a stone tower
  manyfold: { ratio: 1.22, ring: 38, high: 300 },                                    // creased paper
};
export const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: { ideal: 48000 } };
let ctx, loaded;

export async function heroVoice(stream, hero) {
  ctx ||= new AudioContext(); await ctx.resume();
  loaded ||= ctx.audioWorklet.addModule(new URL('./pitch-worklet.js', import.meta.url)); await loaded;
  const f = FX[hero], nodes = [], keep = [], add = n => { nodes.at(-1).connect(n); nodes.push(n); return n; };
  nodes.push(ctx.createMediaStreamSource(stream));
  add(new AudioWorkletNode(ctx, 'pitch', { processorOptions: { ratio: f.ratio }, outputChannelCount: [1] }));
  const filt = (type, hz, g = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.gain.value = g; add(b); };
  if (f.drive) { const s = ctx.createWaveShaper(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * f.drive) / Math.tanh(f.drive) * 0.7; } s.curve = c; add(s); }
  if (f.high) filt('highpass', f.high); if (f.low) filt('lowpass', f.low); if (f.bass) filt('lowshelf', 180, f.bass);
  const osc = hz => { const o = ctx.createOscillator(); o.frequency.value = hz; o.start(); keep.push(o); return o; };
  if (f.wobble) { const d = ctx.createDelay(0.1), g = ctx.createGain(); d.delayTime.value = 0.012; g.gain.value = f.wobble[1]; osc(f.wobble[0]).connect(g).connect(d.delayTime); add(d); }
  if (f.ring) { const g = ctx.createGain(), m = ctx.createGain(); g.gain.value = 0.84; m.gain.value = 0.16; osc(f.ring).connect(m).connect(g.gain); add(g); }
  const out = ctx.createDynamicsCompressor(), dest = ctx.createMediaStreamDestination(), dry = nodes.at(-1); dry.connect(out); out.connect(dest);
  if (f.echo) { const d = ctx.createDelay(1), g = ctx.createGain(); d.delayTime.value = f.echo[0]; g.gain.value = f.echo[1]; dry.connect(d); d.connect(g); g.connect(d); g.connect(out); nodes.push(d, g); }
  if (f.hall) { const n = ctx.sampleRate * 1.6, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0), c = ctx.createConvolver(), g = ctx.createGain(); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; c.buffer = b; g.gain.value = f.hall; dry.connect(c).connect(g).connect(out); nodes.push(c, g); }
  return { track: dest.stream.getAudioTracks()[0], stream: dest.stream, stop() { keep.forEach(o => o.stop()); nodes.forEach(n => n.disconnect()); out.disconnect(); } };
}

// Record a few seconds and play them back, so players can hear their hero before anyone else does.
export async function booth(hero, status, level = () => {}) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice needs localhost or an https address.');
  const raw = await navigator.mediaDevices.getUserMedia({ audio: MIC }); let v, tick, peak = 0;
  try {
    v = await heroVoice(raw, hero); const ear = ctx.createAnalyser(), src = ctx.createMediaStreamSource(raw), buf = new Uint8Array(512); ear.fftSize = 512; src.connect(ear);
    tick = setInterval(() => { ear.getByteTimeDomainData(buf); let m = 0; for (const b of buf) m = Math.max(m, Math.abs(b - 128) / 128); peak = Math.max(peak, m); level(Math.min(1, m * 2.4)); }, 50);
    const rec = new MediaRecorder(v.stream), bits = []; rec.ondataavailable = e => bits.push(e.data); const stopped = new Promise(r => { rec.onstop = r; });
    rec.start(); for (let i = 4; i > 0; i--) { status('Say something heroic... ' + i); await new Promise(r => setTimeout(r, 1000)); } rec.stop(); await stopped; clearInterval(tick); level(0); src.disconnect(); if (peak < 0.025) throw Object.assign(new Error('silent'), { name: 'Silent' });
    const blob = new Blob(bits, { type: rec.mimeType }); status('Playing it back');
    const heard = await ctx.decodeAudioData(await blob.arrayBuffer()), a = ctx.createBufferSource(); a.buffer = heard; a.connect(ctx.destination); await new Promise(r => { a.onended = r; setTimeout(r, 7000); a.start(); }); return blob.size;
  } finally { clearInterval(tick); level(0); v?.stop(); raw.getTracks().forEach(t => t.stop()); }
}
