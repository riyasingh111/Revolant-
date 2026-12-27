import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as script from '../public/src/script.js';
import { HEROES } from '../public/src/shared.js';
const PORT = +process.env.TEST_PORT || 4992; let srv; const sleep = ms => new Promise(r => setTimeout(r, ms));
test.before(async () => { srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, HOST: '127.0.0.1' } }); await new Promise((ok, no) => { srv.stdout.on('data', ok); srv.on('exit', no); }); });
test.after(() => srv.kill());
function bot(j) { const b = { log: [], ws: new WebSocket('ws://127.0.0.1:' + PORT + '/play') }; b.send = m => b.ws.send(JSON.stringify(m)); b.ws.on('open', () => b.send({ t: 'join', mode: 'solo', hero: 'vex', ...j })); b.ws.on('message', d => { const m = JSON.parse(d); b.log.push(m); if (m.t === 'snap') b.snap = m; }); b.wait = async (f, ms = 8000) => { const e = Date.now() + ms; while (Date.now() < e) { const m = b.log.find(f); if (m) return m; await sleep(15); } throw new Error('timed out ' + f); }; return b; }
test('every line in the script has a speaker in the cast list and every hero has an origin, rival lines and shouts', () => {
  const who = new Set([...Object.keys(HEROES), ...Object.keys(script.NAMES), 'me']); const pages = [...script.CHAPTERS.flatMap(c => [c.open, c.close]), ...Object.values(script.ORIGINS), ...Object.values(script.GAGS).flat(), script.CUP_END];
  for (const p of pages) { assert.ok(p.length >= 1 && p.length <= 4); for (const q of p) { for (const c of q.cast) assert.ok(who.has(c[0]), c[0]); for (const s of q.say) assert.ok(who.has(s[0]), s[0]); } }
  for (const h of Object.keys(HEROES)) assert.ok(script.ORIGINS[h] && script.RIVALS[h].length === 3 && script.LINES[h].length && script.RIVAL_ORDER.includes(h));
});
describe('modes', { concurrency: true }, () => {
  test('pause freezes solo play and nothing else', async () => { const a = bot({}); await a.wait(m => m.t === 'snap'); a.send({ t: 'pause', on: true }); await sleep(200); const n = a.log.length; await sleep(600); assert.equal(a.log.filter((m, i) => i >= n && m.t === 'snap').length, 0); a.send({ t: 'pause', on: false }); await sleep(300); assert.ok(a.log.slice(n).some(m => m.t === 'snap')); a.ws.close();
    const b = bot({ mode: 'create' }); await b.wait(m => m.t === 'snap'); b.send({ t: 'pause', on: true }); await sleep(200); const k = b.log.length; await sleep(300); assert.ok(b.log.slice(k).some(m => m.t === 'snap')); b.ws.close(); });
  test('a chapter keeps its realm and the finale brings the boss', async () => { const a = bot({ realm: 2, lock: 1, wave0: 5 }); assert.equal((await a.wait(m => m.t === 'welcome')).realm, 2); a.send({ t: 'hold', s: 0 }); const w = await a.wait(m => m.t === 'wave'); assert.ok(w.boss && w.realm === 2); a.ws.close(); });
  test('cup rival fights, telegraphs an ultimate and can be beaten', async t => { const a = bot({ realm: 4, lock: 1, rival: 'basalt', rung: 1, hero: 'lumoth' }); await a.wait(m => m.t === 'snap' && m.m[0]?.[9] === 'basalt'); const iv = setInterval(() => { a.send({ t: 'st', p: [0, 0, 24], y: 0, h: 0, a: 0 }); if (a.snap.p[0][7] <= 0) a.send({ t: 'respawn' }); }, 60); t.after(() => { clearInterval(iv); a.ws.close(); }); await a.wait(m => m.t === 'hurt'); await a.wait(m => m.t === 'rwarn', 14000); await a.wait(m => m.t === 'rult', 4000); const hits = setInterval(() => { if (a.snap.p[0][7] > 0) { const m = a.snap.m[0]; if (m) a.send({ t: 'hit', w: 'm', id: m[0], d: 46, a: 'sword' }); } }, 120); t.after(() => clearInterval(hits)); await a.wait(m => m.t === 'cupwin', 45000); clearInterval(hits); /* a downed player's hits do not count, so swing only while standing */ clearInterval(iv); assert.ok(!a.log.some(m => m.t === 'wave')); a.ws.close(); });
});
