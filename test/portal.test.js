import test from 'node:test';
import assert from 'node:assert/strict';
import { Spoken, keyOf } from '../public/src/spoken.js';

const withFetch = async (files, f) => { const was = globalThis.fetch; globalThis.fetch = async u => { const b = files[u.split('/').pop()]; return { ok: !!b, status: b ? 200 : 404, json: async () => JSON.parse(b), arrayBuffer: async () => Uint8Array.from(b).buffer }; }; try { return await f(); } finally { globalThis.fetch = was; } };
const ear = { decodeAudioData: async b => Buffer.from(b).toString() };

test('a packed voice comes back as exactly the recording it was', async () => {
  const says = ['one', 'two two', 'three', 'four!', 'five, the last'], list = {}, files = {}, N = 4; says.forEach(s => { list[keyOf('a', s)] = [1]; });
  const keys = Object.keys(list), text = k => says.find(s => keyOf('a', s) === k);
  for (let i = 0; i < keys.length; i += N) { const p = keys.slice(i, i + N).map(k => Buffer.from(text(k))), h = Buffer.alloc(N * 4); p.forEach((b, n) => h.writeUInt32LE(b.length, n * 4)); files[`pack${i / N}.mp3`] = Buffer.concat([h, ...p]); }
  files['list.json'] = JSON.stringify({ ...list, '#': N });
  await withFetch(files, async () => { const v = new Spoken('http://x/'); await v.load(); assert.equal(Object.keys(v.list).length, 5); for (const s of says) assert.equal(await v.get(ear, 'a', s), s); assert.equal(await v.get(ear, 'a', 'never said'), null); });
});

test('voices in files of their own still work', async () => {
  const k = keyOf('a', 'hello'); await withFetch({ 'list.json': JSON.stringify({ [k]: [1] }), [k + '.mp3']: Buffer.from('hello') }, async () => { const v = new Spoken('http://x/'); await v.load(); assert.equal(await v.get(ear, 'a', 'hello'), 'hello'); });
});

test('the portal hears each start and stop once, and its switch silences the game', async () => {
  const heard = [], game = { settings: { muteAudio: true }, addSettingsChangeListener: f => { game.f = f; }, getInviteParam: () => 'abcde', inviteLink: o => 'https://portal/?room=' + o.room }; for (const k of ['loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop']) game[k] = () => heard.push(k);
  globalThis.document = { querySelector: () => ({ content: 'crazygames' }) }; globalThis.CrazyGames = { SDK: { init: async () => { }, game, user: { getUser: async () => ({ username: 'Mira' }) } } };
  const { portal } = await import('../public/src/portal.js?on'), mute = []; await portal.start(m => mute.push(m)); game.f({ muteAudio: false });
  assert.deepEqual(mute, [true, false]); assert.equal(portal.room, 'ABCDE'); assert.equal(portal.name, 'Mira'); assert.equal(portal.link('QWERT'), 'https://portal/?room=QWERT');
  portal.loaded(); portal.loaded(); [[false, 0], [true, 10], [true, 20], [false, 30], [true, 40], [false, 1200], [false, 1210], [true, 1300], [true, 2400]].forEach(([on, t]) => portal.playing(on, t));
  assert.deepEqual(heard, ['loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop', 'gameplayStart']); delete globalThis.document; delete globalThis.CrazyGames;
});

test('without a portal nothing happens', async () => {
  const { portal, PORTAL } = await import('../public/src/portal.js?off'); assert.equal(PORTAL, ''); await portal.start(() => assert.fail()); portal.loaded(); portal.playing(true); assert.equal(portal.link('ABCDE'), '');
});
