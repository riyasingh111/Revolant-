// Stands in for the network when no game server exists: same messages, same rules, one player.
import { connect, run } from './rooms.js';

let running = false;
export class LocalSocket {
  constructor() {
    if (!running) { running = true; run(); }
    this.readyState = 0;
    this.far = { readyState: 1, send: s => queueMicrotask(() => { if (this.readyState === 1) this.onmessage?.({ data: s }); }) };
    this.player = connect(this.far);
    setTimeout(() => { if (this.readyState) return; this.readyState = 1; this.onopen?.(); });
  }
  send(s) { if (this.readyState === 1) this.player.message(s); }
  close() { if (this.readyState === 3) return; this.readyState = this.far.readyState = 3; this.player.close(); this.onclose?.(); }
}
