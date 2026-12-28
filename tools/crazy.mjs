// Builds dist-crazy/ from dist/: the version for CrazyGames. Run tools/pages.mjs first.
// Their limits: 1500 files, 250 MB, 50 MB before the first play (20 MB for the phone front page), relative paths, their own full screen button.
// Left out here: camera, microphone, chat and strangers. A portal's page has no permission for the first two, and chat needs a moderator.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), from = path.join(root, 'dist'), out = path.join(root, 'dist-crazy'), EACH = 4;
if (!fs.existsSync(path.join(from, 'index.html'))) throw new Error('Run node tools/pages.mjs first');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(from, out, { recursive: true, filter: f => !/[\\/]dist[\\/](voices|lib[\\/]pose|\.nojekyll)/.test(f) });

// Voices: a few to a file, in the order of list.json. Each pack begins with the length of every recording in it.
const list = JSON.parse(fs.readFileSync(path.join(from, 'voices/list.json'), 'utf8')), keys = Object.keys(list); fs.mkdirSync(path.join(out, 'voices'));
for (let i = 0; i < keys.length; i += EACH) {
  const parts = keys.slice(i, i + EACH).map(k => fs.readFileSync(path.join(from, 'voices', k + '.mp3'))), head = Buffer.alloc(EACH * 4); parts.forEach((b, n) => head.writeUInt32LE(b.length, n * 4));
  fs.writeFileSync(path.join(out, 'voices', `pack${i / EACH}.mp3`), Buffer.concat([head, ...parts]));
}
fs.writeFileSync(path.join(out, 'voices/list.json'), JSON.stringify({ ...list, '#': EACH }));

const page = path.join(out, 'index.html'); let html = fs.readFileSync(page, 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('index.html: expected once: ' + a); html = html.replace(a, () => b); };
swap('<title>VOLTHAVEN</title>', '<title>VOLTHAVEN</title>\n<meta name="portal" content="crazygames">\n<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>');
swap('</head>', `<style>
.t6,.t7,#cambtn,#camtoggle,#chatbtn,#talk,.booth,.keys .body,label:has(#change),label:has(#pals),h3:has(+[data-mode=world]),[data-mode=world]{display:none!important}
body{-webkit-user-select:none;user-select:none}input{-webkit-user-select:text;user-select:text}
</style>
</head>`);
for (const s of ['<dt>T</dt><dd>Microphone</dd>', '<dt>Enter / U</dt><dd>Chat to all / crew</dd>', '<dt>C</dt><dd>Body camera</dd>', '<dt>Body camera</dt><dd>Left hand up holds the brush, right hand draws</dd>']) html = html.replaceAll(s, '');
fs.writeFileSync(page, html);

const all = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name)), size = all.reduce((n, f) => n + fs.statSync(f).size, 0);
for (const f of all) if (/\.(html|css)$/.test(f) && /(src|href)="\//.test(fs.readFileSync(f, 'utf8'))) throw new Error('Absolute path in ' + f);
if (all.length > 1500 || size > 250e6) throw new Error(`Too big for CrazyGames: ${all.length} files, ${size} bytes`);
console.log(`dist-crazy/: ${all.length} files, ${(size / 1e6).toFixed(1)} MB`);
