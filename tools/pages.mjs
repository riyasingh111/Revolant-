// Builds dist/: the whole game as plain files for GitHub Pages. Solo play runs in the browser.
// node tools/pages.mjs [wss://your-server/play]   give a server address to switch friends and voice back on
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), out = path.join(root, 'dist'), mod = path.join(root, 'node_modules');
const copy = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });

for (const f of ['three.module.js', 'three.core.js']) copy(path.join(mod, 'three/build', f), path.join(out, 'lib/three', f));
const jsm = path.join(mod, 'three/examples/jsm'), seen = new Set();
const follow = f => { // an addon and whatever it imports in turn
  if (seen.has(f)) return; seen.add(f); copy(f, path.join(out, 'lib/addons', path.relative(jsm, f)));
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/from\s+['"](\.[^'"]+)['"]/g)) follow(path.resolve(path.dirname(f), m[1]));
};
for (const f of fs.readdirSync(path.join(root, 'public/src'))) for (const m of fs.readFileSync(path.join(root, 'public/src', f), 'utf8').matchAll(/from 'three\/addons\/([^']+)'/g)) follow(path.join(jsm, m[1]));
const pose = path.join(mod, '@mediapipe/pose');
for (const f of fs.readdirSync(pose)) if (/^pose/.test(f) && !/full|heavy/.test(f)) copy(path.join(pose, f), path.join(out, 'lib/pose', f)); // camera.js uses the small body model

const page = path.join(out, 'index.html'), html = fs.readFileSync(page, 'utf8'), tag = '<meta name="game-server" content="">', server = process.argv[2] || 'none';
if (!html.includes(tag)) throw new Error('index.html has no game-server tag');
if (server !== 'none' && !/^wss:\/\/[\w.:/-]+$/.test(server)) throw new Error('The server address must start with wss://');
// The code lives in a folder named after its contents. A browser keeps files for ten minutes, and a page must never mix new code with old.
const code = path.join(out, 'src'), sum = createHash('sha256'); for (const f of fs.readdirSync(code).sort()) sum.update(f).update(fs.readFileSync(path.join(code, f))); const v = sum.digest('hex').slice(0, 10), main = '<script type="module" src="src/main.js"></script>';
if (!html.includes(main)) throw new Error('index.html does not load src/main.js'); fs.renameSync(code, path.join(out, 'src-' + v));
fs.writeFileSync(page, html.replace(tag, tag.replace('content=""', `content="${server}"`)).replace(main, main.replace('src/', `src-${v}/`)).replace(/href="(\w+\.css)"/g, `href="$1?v=${v}"`));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(path.join(out, 'lib/LICENSES.txt'), 'three.js (lib/three, lib/addons)\n' + fs.readFileSync(path.join(mod, 'three/LICENSE'), 'utf8') + '\nMediaPipe Pose (lib/pose), Copyright The MediaPipe Authors, Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0\n\nMaterial scans (scans/) from ambientCG.com, CC0 1.0: Fabric085, Leather026, Leather037, Metal049A, Metal063, Bricks105, Asphalt033, Concrete048\n\nHeads (models/head*.bin) from the MakeHuman base mesh and skins (skins/) from the MakeHuman community packs Skins 01 and Skins 02 by callharvey3d, mindfront, cutoff3d, jartur69, onlytheghosts and toigo, CC0 1.0\n\nVoices (voices/) recorded with Kokoro-82M by hexgrad, Apache License 2.0: https://huggingface.co/hexgrad/Kokoro-82M\n\nMusic, field recordings and human voices (music/, human/)\n' + fs.readFileSync(path.join(out, 'music/CREDITS.txt'), 'utf8'));
let n = 0, size = 0; for (const f of fs.readdirSync(out, { recursive: true, withFileTypes: true })) if (f.isFile()) { n++; size += fs.statSync(path.join(f.parentPath, f.name)).size; }
console.log(`dist/: ${n} files, ${(size / 1e6).toFixed(1)} MB, server: ${server}`);
