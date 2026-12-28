// Player-to-player voice over WebRTC. The server only passes the handshake along.
import { heroVoice, MIC } from './herovoice.js';
// Ask the other side for clear speech: more data, repair for lost packets, no gaps. (Their encoder reads this from our side of the handshake.)
export const crisp = sdp => { const id = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp || '')?.[1]; if (!id) return sdp; const want = 'maxaveragebitrate=64000;useinbandfec=1;usedtx=0;stereo=0'; return new RegExp(`a=fmtp:${id} `).test(sdp) ? sdp.replace(new RegExp(`(a=fmtp:${id} )([^\\r\\n]*)`), (_, a, b) => a + [...b.split(';').filter(x => x && !/^(maxaveragebitrate|useinbandfec|usedtx|stereo)=/.test(x.trim())), want].join(';')) : sdp.replace(new RegExp(`(a=rtpmap:${id} [^\\r\\n]*\\r?\\n)`), `$1a=fmtp:${id} ${want}\r\n`); };
let desk = null; // one audio context for everybody you hear
export class Voice {
  constructor(send, hero, change, o = {}) { this.loud = o.loud ?? 1.5; this.lost = o.lost || (() => {}); this.hero = hero; this.change = change; this.send = send; this.peers = new Map(); this.mic = null; this.on = false; }

  peer(id) {
    let p = this.peers.get(id);
    if (p) return p;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
    p = { pc, polite: this.me > id, making: false, audio: new Audio(), pending: [] };
    p.audio.autoplay = true;
    this.peers.set(id, p);
    // Only one side opens the audio channel; the other answers on it. Two channels would let a silent one win.
    if (!p.polite) p.tx = pc.addTransceiver('audio', { direction: 'sendrecv' });
    if (this.track && p.tx) p.tx.sender.replaceTrack(this.track);
    pc.ontrack = e => this.mix(p, e.track);
    pc.onicecandidate = e => { if (e.candidate) this.send({ t: 'sig', to: id, d: { c: e.candidate } }); };
    pc.onnegotiationneeded = async () => {
      if (p.polite && !pc.remoteDescription) return; // the other side makes the first offer
      try { p.making = true; await pc.setLocalDescription(); this.send({ t: 'sig', to: id, d: { s: pc.localDescription } }); }
      catch (e) { console.warn('voice offer', e); } finally { p.making = false; }
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { pc.restartIce(); if ((p.fails = (p.fails || 0) + 1) === 2) this.lost(id); } if (pc.connectionState === 'connected') p.fails = 0; };
    return p;
  }

  // Rumble out, consonants up, quiet and loud talkers evened out, then louder than a plain player can go.
  mix(p, track) {
    const s = new MediaStream([track]); p.audio.srcObject = s; p.vol = p.vol ?? 1;
    try {
      desk ||= new AudioContext({ latencyHint: 'interactive' }); desk.resume?.(); const x = desk, src = x.createMediaStreamSource(s), low = x.createBiquadFilter(), clear = x.createBiquadFilter(), even = x.createDynamicsCompressor(), out = x.createGain(), ear = x.createAnalyser();
      low.type = 'highpass'; low.frequency.value = 110; clear.type = 'peaking'; clear.frequency.value = 2900; clear.Q.value = 0.8; clear.gain.value = 5; even.threshold.value = -30; even.ratio.value = 4; even.attack.value = 0.004; even.release.value = 0.18; ear.fftSize = 512;
      src.connect(low).connect(clear).connect(even).connect(out).connect(x.destination); src.connect(ear); p.desk = { src, out, ear, buf: new Uint8Array(ear.fftSize) }; const swap = () => { p.audio.muted = x.state === 'running'; }; x.addEventListener('statechange', swap); p.unswap = () => x.removeEventListener('statechange', swap); swap();
    } catch (e) { console.warn('voice desk', e); }
    p.audio.play().catch(() => {}); this.level(p);
  }
  level(p) { p.audio.volume = Math.min(1, p.vol); if (p.desk) p.desk.out.gain.setTargetAtTime(p.vol * this.loud, desk.currentTime, 0.08); }
  setLoud(v) { this.loud = v; for (const p of this.peers.values()) this.level(p); }
  // Who is speaking right now. Holds for a moment, so it does not flicker between words.
  talking() { const now = performance.now(), a = []; for (const [id, p] of this.peers) { const d = p.desk; if (!d) continue; d.ear.getByteTimeDomainData(d.buf); let m = 0; for (const v of d.buf) m = Math.max(m, Math.abs(v - 128)); if (m > 7 && p.vol > 0.05) p.heard = now; if (now - (p.heard || -9e9) < 650) a.push(id); } return a; }

  // Everyone in the room gets a connection up front; the mic is attached only when switched on.
  sync(ids, me) {
    this.me = me;
    for (const id of ids) if (id !== me) this.peer(id);
    for (const id of [...this.peers.keys()]) if (!ids.includes(id)) this.drop(id);
  }

  async signal(from, d) {
    if (!d || !this.me) return;
    const p = this.peer(from), pc = p.pc;
    try {
      if (d.s) {
        const clash = d.s.type === 'offer' && (p.making || pc.signalingState !== 'stable');
        if (clash && !p.polite) return;
        await pc.setRemoteDescription({ type: d.s.type, sdp: crisp(d.s.sdp) });
        for (const c of p.pending.splice(0)) await pc.addIceCandidate(c);
        if (d.s.type === 'offer') {
          // The offer may have created its own transceiver: send our mic on that one.
          p.tx = pc.getTransceivers().find(t => t.mid !== null) || p.tx; p.tx.direction = 'sendrecv';
          if (this.track) await p.tx.sender.replaceTrack(this.track);
          await pc.setLocalDescription(); this.send({ t: 'sig', to: from, d: { s: pc.localDescription } });
        }
      } else if (d.c) { if (pc.remoteDescription) await pc.addIceCandidate(d.c); else p.pending.push(d.c); }
    } catch (e) { console.warn('voice signal', e); }
  }

  async toggle() {
    if (this.on) { this.on = false; this.hush(); for (const p of this.peers.values()) p.tx?.sender.replaceTrack(null); return false; }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice needs localhost or an https address.');
    this.mic = await navigator.mediaDevices.getUserMedia({ audio: MIC });
    await this.setChange(this.change); this.on = true; return true;
  }
  hush() { this.fx?.stop(); this.fx = this.track = null; this.mic?.getTracks().forEach(t => t.stop()); this.mic = null; }
  // Swap between your own voice and your hero's without dropping the call.
  async setChange(v) {
    this.change = v; if (!this.mic) return; const old = this.fx;
    this.fx = v ? await heroVoice(this.mic, this.hero) : null; this.track = this.fx ? this.fx.track : this.mic.getAudioTracks()[0]; try { this.track.contentHint = 'speech'; } catch { }
    for (const p of this.peers.values()) p.tx?.sender.replaceTrack(this.track); old?.stop();
  }

  // Crew is always clear; everyone else fades with distance.
  volume(id, crew, dist) { const p = this.peers.get(id); if (!p) return; const v = crew ? 1 : Math.max(0, 1 - dist / 60); if (Math.abs(v - (p.vol ?? -1)) > 0.03) { p.vol = v; this.level(p); } }
  drop(id) { const p = this.peers.get(id); if (p) { p.pc.close(); p.unswap?.(); p.desk?.src.disconnect(); p.desk?.out.disconnect(); p.audio.srcObject = null; this.peers.delete(id); } }
  close() { for (const id of [...this.peers.keys()]) this.drop(id); this.hush(); this.on = false; }
}
