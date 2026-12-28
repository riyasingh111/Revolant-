// A game portal, such as CrazyGames, that shows the game inside its own page. Everywhere else all of this does nothing.
// tools/crazy.mjs builds that version: it adds the portal tag and the portal's own script to index.html.
export const PORTAL = typeof document !== 'undefined' && document.querySelector('meta[name=portal]')?.content || '';
let sdk = null, busy = false, loading = false, told = -1e9;
const safe = f => { try { return f(); } catch (e) { console.warn('Portal: ' + (e?.message || e)); return null; } };

export const portal = {
  room: '', name: '',
  // Ready in a moment, or not at all: the game must start even when the portal's script is blocked.
  async start(mute) {
    const s = PORTAL && globalThis.CrazyGames?.SDK; if (!s) return;
    const up = await Promise.race([s.init().then(() => true, e => { console.warn('Portal: ' + (e?.message || e)); return false; }), new Promise(r => setTimeout(r, 4000, false))]); if (!up) return;
    sdk = s; loading = true; safe(() => sdk.game.loadingStart());
    const hear = o => mute(!!o?.muteAudio); safe(() => { hear(sdk.game.settings); sdk.game.addSettingsChangeListener(hear); });
    this.room = String(safe(() => sdk.game.getInviteParam('room')) || '').slice(0, 5).toUpperCase();
    const u = await Promise.race([Promise.resolve(safe(() => sdk.user.getUser())).catch(() => null), new Promise(r => setTimeout(r, 1500, null))]); this.name = String(u?.username || '').slice(0, 16);
  },
  loaded() { if (sdk && loading) { loading = false; safe(() => sdk.game.loadingStop()); } },
  // Called every frame; the portal only hears about a change, and drops one that comes within a second of the last.
  playing(on, now = performance.now()) { if (on === busy || now - told < 1100) return; busy = on; told = now; if (sdk) safe(() => (on ? sdk.game.gameplayStart() : sdk.game.gameplayStop())); },
  link(room) { return (sdk && safe(() => sdk.game.inviteLink({ room }))) || ''; },
};
