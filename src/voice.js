// Player-to-player voice over WebRTC. The server only passes the handshake along.
import { heroVoice } from './herovoice.js';
export class Voice {
  constructor(send, hero, change) { this.hero = hero; this.change = change; this.send = send; this.peers = new Map(); this.mic = null; this.on = false; }

  peer(id) {
    let p = this.peers.get(id);
    if (p) return p;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    p = { pc, polite: this.me > id, making: false, audio: new Audio(), pending: [] };
    p.audio.autoplay = true;
    this.peers.set(id, p);
    // Only one side opens the audio channel; the other answers on it. Two channels would let a silent one win.
    if (!p.polite) p.tx = pc.addTransceiver('audio', { direction: 'sendrecv' });
    if (this.track && p.tx) p.tx.sender.replaceTrack(this.track);
    pc.ontrack = e => { p.audio.srcObject = new MediaStream([e.track]); p.audio.play().catch(() => {}); };
    pc.onicecandidate = e => { if (e.candidate) this.send({ t: 'sig', to: id, d: { c: e.candidate } }); };
    pc.onnegotiationneeded = async () => {
      if (p.polite && !pc.remoteDescription) return; // the other side makes the first offer
      try { p.making = true; await pc.setLocalDescription(); this.send({ t: 'sig', to: id, d: { s: pc.localDescription } }); }
      catch (e) { console.warn('voice offer', e); } finally { p.making = false; }
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') pc.restartIce(); };
    return p;
  }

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
        await pc.setRemoteDescription(d.s);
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
    this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    await this.setChange(this.change); this.on = true; return true;
  }
  hush() { this.fx?.stop(); this.fx = this.track = null; this.mic?.getTracks().forEach(t => t.stop()); this.mic = null; }
  // Swap between your own voice and your hero's without dropping the call.
  async setChange(v) {
    this.change = v; if (!this.mic) return; const old = this.fx;
    this.fx = v ? await heroVoice(this.mic, this.hero) : null; this.track = this.fx ? this.fx.track : this.mic.getAudioTracks()[0];
    for (const p of this.peers.values()) p.tx?.sender.replaceTrack(this.track); old?.stop();
  }

  // Crew is always clear; everyone else fades with distance.
  volume(id, crew, dist) { const p = this.peers.get(id); if (p) p.audio.volume = crew ? 1 : Math.max(0, 1 - dist / 45); }
  drop(id) { const p = this.peers.get(id); if (p) { p.pc.close(); p.audio.srcObject = null; this.peers.delete(id); } }
  close() { for (const id of [...this.peers.keys()]) this.drop(id); this.hush(); this.on = false; }
}
