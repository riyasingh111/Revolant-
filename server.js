// VOLTHAVEN server: serves the game and connects players to the rooms in public/src/rooms.js.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { connect, run } from './public/src/rooms.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4870;
// Local only by default. Set HOST=0.0.0.0 when you host it for other people.
const HOST = process.env.HOST || '127.0.0.1';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.json': 'application/json', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const packed = new Map(); // compressed copies of text and models, by path and time of last change
const MOUNTS = [
  ['/lib/three/', path.join(ROOT, 'node_modules/three/build')],
  ['/lib/addons/', path.join(ROOT, 'node_modules/three/examples/jsm')],
  ['/lib/pose/', path.join(ROOT, 'node_modules/@mediapipe/pose')],
  ['/', path.join(ROOT, 'public')],
];

const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (url === '/health') { res.end('ok'); return; }
  if (url === '/') url = '/index.html';
  const [prefix, base] = MOUNTS.find(([p]) => url.startsWith(p));
  const file = path.resolve(base, url.slice(prefix.length));
  if (!file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
    const type = TYPES[path.extname(file)] || 'application/octet-stream', head = { 'Content-Type': type, 'Cache-Control': prefix === '/' ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding' };
    if (!/\.(bin|js|css|html|json)$/.test(file) || !/\bgzip\b/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, { ...head, 'Content-Length': st.size }); fs.createReadStream(file).pipe(res); return; }
    const old = packed.get(file), out = z => { res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': z.length }); res.end(z); };
    if (old?.at === st.mtimeMs) { out(old.z); return; }
    fs.readFile(file, (e, raw) => { if (e) { res.writeHead(500).end(); return; } zlib.gzip(raw, { level: 6 }, (e2, z) => { if (e2) { res.writeHead(500).end(); return; } packed.set(file, { at: st.mtimeMs, z }); out(z); }); });
  });
});

const wss = new WebSocketServer({
  server, path: '/play', maxPayload: 32 * 1024,
  verifyClient: ({ req }) => { // only pages served by this server, our own site and CrazyGames may connect
    const o = req.headers.origin;
    if (!o) return true;
    try { const u = new URL(o); if (u.protocol === 'https:' && u.hostname.endsWith('.crazygames.com')) return true; return u.host === req.headers.host || (process.env.PUBLIC_HOST && u.host === process.env.PUBLIC_HOST); } catch { return false; }
  },
});

wss.on('connection', ws => {
  const player = connect(ws);
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', player.message);
  ws.on('close', player.close);
  ws.on('error', () => {});
});

run();
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) ws.terminate(); else { ws.isAlive = false; ws.ping(); } } }, 20000);

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. VOLTHAVEN may already be running: open http://localhost:${PORT}` : e);
  process.exit(1);
});
server.listen(PORT, HOST, () => console.log(`VOLTHAVEN is live: http://localhost:${PORT}`));
