import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { HEROES, LIFE, CREWS, REALMS, GAMES, HALF, makeCity, indexCity, collide, groundAt, rayCity } from './shared.js';
import { buildWorld, carMesh } from './world.js';
import { airPass } from './air.js';
import { Hero, Mob, Rival, ANIM, TOON } from './actors.js';
import { Comic } from './comic.js';
import { CHAPTERS, ORIGINS, GAGS, LINES, RIVAL_ORDER, vsPage, winPage, CUP_END, RIVALS, NAMES } from './script.js';
import { booth } from './herovoice.js';
import { FX, glowMat, col } from './fx.js';
import { makePowers, KIT } from './powers.js';
import { Story, PEOPLE } from './story.js';
import { Cinema } from './cinema.js';
import { SEASON2, DINNERS, DATE, WORDS } from './horizon.js';
import { TALES, INTRO, LEADS, JOBS, ALLY, CHATTER, BARKS } from './tale.js';
import { tell } from './tell.js';
import { Pair } from './pair.js';
import { Jobs, jobsFor } from './jobs.js';
import { findAnchor, hook, swingStep, letGo } from './swing.js';
import { LocalSocket } from './local.js';
import { icon } from './icons.js';
import { pad, thumbs, fullscreen } from './touch.js';
import { Sound } from './audio.js';
import { Voice } from './voice.js';
import { UPSCALE } from './upscale.js';
import { BodyCam } from './camera.js';
import { Coach, why, allowed, blockedCard } from './coach.js';
import { FoeShip } from './ships.js';
import { Space, SHIPKIT } from './space.js';
import { Arcade } from './arcade.js';
import { Pen } from './pen.js';
import { ROAD, SEATS, seatAt } from './road.js';
import { Town } from './town.js';
import { rule } from './duel.js';
import { EVENTS } from './missions.js';
import { QuestPlay, climb } from './quest.js';
import { Guide } from './guide.js';
import { onRoad } from './route.js';
import { Rank } from './rank.js';
import { PORTAL, portal } from './portal.js';

const $ = s => document.querySelector(s);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: (k, d) => { try { return localStorage.getItem('vh.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('vh.' + k, v); } catch {} } };
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };

// Phones and tablets get thumb controls and lighter settings. ?touch shows them on a computer.
let touch = new URLSearchParams(location.search).has('touch') || matchMedia('(hover: none) and (pointer: coarse)').matches; const small = touch;
document.body.classList.toggle('touch', touch);

// ---------- Renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = small ? 1.45 : 1.3; // phones are used in brighter places
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.1, 1600);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
// The scene is drawn once into its own smoothed buffer; every effect after that works on plain ones.
const sceneRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
const scenePass = new RenderPass(scene, camera); { const draw = scenePass.render.bind(scenePass); scenePass.render = (r, w, read, ...a) => draw(r, w, sceneRT, ...a); scenePass.setSize = (w, h) => sceneRT.setSize(w, h); }
// Ink: contour lines wherever depth breaks, plus printed dots in the shadows.
const ink = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2(1, 1) }, w: { value: 1.4 }, on: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse,tDepth;uniform vec2 px;uniform float w,on;
  float z(vec2 p){float d=texture2D(tDepth,p).r;return .1*1600./(1600.-d*(1600.-.1));}
  float lm(vec2 p){return sqrt(min(dot(texture2D(tDiffuse,p).rgb,vec3(.3,.59,.11)),1.));}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(on<.5){gl_FragColor=vec4(c,1.);return;}float k=z(u);vec2 e=px*w;
    float a=abs(z(u+vec2(e.x,0.))+z(u-vec2(e.x,0.))-2.*k),b=abs(z(u+vec2(0.,e.y))+z(u-vec2(0.,e.y))-2.*k);
    float gx=lm(u+vec2(e.x,0.))-lm(u-vec2(e.x,0.)),gy=lm(u+vec2(0.,e.y))-lm(u-vec2(0.,e.y));float line=max(smoothstep(.012,.035,max(a,b)/k)*(1.-smoothstep(90.,240.,k)),smoothstep(.16,.32,length(vec2(gx,gy)))*(1.-smoothstep(25.,70.,k))*.85);
    float l=dot(c,vec3(.3,.59,.11));if(k<600.){float v=sqrt(min(l,1.6))*5.,q=(floor(v)+smoothstep(.42,.58,fract(v))+.35)/5.;c*=q*q/max(l,.004);c=max(mix(vec3(q*q),c,1.55),0.);}
    vec2 g=mat2(.707,-.707,.707,.707)*(u/px)/5.;float dots=smoothstep(-.03,.03,length(fract(g)-.5)-.36*smoothstep(.2,.02,l));
    if(k<600.)c*=mix(1.,dots*.5+.5,smoothstep(.22,.08,l));
    gl_FragColor=vec4(mix(c,vec3(.006,.004,.014),line*.94),1.);}` });
{ const draw = ink.render.bind(ink); ink.render = (r, w, read, ...a) => { ink.uniforms.tDepth.value = sceneRT.depthTexture; draw(r, w, sceneRT, ...a); }; }
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 1.0);
composer.addPass(scenePass); composer.addPass(ink); composer.addPass(bloom); { const size = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => size(w / 2, h / 2); } let air = null; // the realistic pass joins once the city exists
// Tone mapping and the final grade in one step: contrast, vignette, and colour that drains away in grief or near death.
const grade = new OutputPass(); Object.assign(grade.uniforms, { sad: { value: 0 }, keep: { value: 0 }, hurt: { value: 0 }, real: { value: 1 }, seed: { value: 0 }, sharp: { value: 0 }, src: { value: new THREE.Vector2() } }); {
  const f = grade.material.fragmentShader.replace('void main() {', 'uniform float sad,keep,hurt,real,seed,sharp;uniform vec2 src;' + UPSCALE + 'vec4 tx(vec2 p){if(sharp>.5)return vec4(enlarge(p),1.);vec4 c=texture2D(tDiffuse,p);if(sharp<.01)return c;vec3 a=texture2D(tDiffuse,p+vec2(src.x,0.)).rgb,b=texture2D(tDiffuse,p-vec2(src.x,0.)).rgb,d=texture2D(tDiffuse,p+vec2(0.,src.y)).rgb,e=texture2D(tDiffuse,p-vec2(0.,src.y)).rgb;return vec4(clamp(c.rgb+(c.rgb*4.-a-b-d-e)*sharp,min(c.rgb,min(min(a,b),min(d,e))),max(c.rgb,max(max(a,b),max(d,e)))),c.a);}vec3 shade(vec2 p){vec4 px;').replace('texture2D( tDiffuse, vUv )', 'tx(p)').replaceAll('gl_FragColor', 'px');
  grade.material.fragmentShader = f.slice(0, f.lastIndexOf('}')) + 'return px.rgb;}void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*(mix(.006,.0022,real)+mix(.05,.016,real)*hurt);vec3 c=shade(vUv);if(real<.5||hurt>.02){c.r=shade(vUv+o).r;c.b=shade(vUv-o).b;}c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),mix(.32,.5,real));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.22,1.1,real));c=mix(c,c*mix(vec3(.9,1.,1.09),vec3(1.05,1.,.93),smoothstep(.08,.7,l)),real*.75);{float s=0.;if(keep>.5){vec3 q=texture2D(tDiffuse,vUv).rgb;float M=max(q.r,max(q.g,q.b)),m=min(q.r,min(q.g,q.b)),b=max(c.r,max(c.g,c.b)),d=b-min(c.r,min(c.g,c.b)),g=c.g/max(c.r,.01),brick=step(c.g,c.r)*step(c.b,c.g)*smoothstep(.12,.25,g)*smoothstep(.86,.78,g);s=max(smoothstep(.75,1.3,M)*smoothstep(.55,.8,(M-m)/max(M,.001)),smoothstep(.2,.42,d)*smoothstep(.4,.62,d/max(b,.01))*(1.-brick));}c=mix(c,vec3(l)*mix(vec3(.86,.95,1.05),vec3(1.),keep),sad*(1.-s));c=clamp(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+s*.7),0.,1.);}c+=(vec3(.02,.0,-.015))*(1.-l)*(1.-real);{float g=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233))+seed)*43758.5453);c+=(g-.5)*.022*real*(1.-l*.6);}c*=1.-r*(.75+sad*.6);gl_FragColor=vec4(c,1.);}'; }
composer.addPass(grade);
let look = store.get('look', 'film'), gfx = store.get('gfx', 'auto'), scale = 0.85, slowT = 0;
let guide = null, quest = null, rank = null, town = null, space = null, arcade = null, pen = null, drawn = false; // the big games: open space, everything else, and a universe that is drawn in ink
// Automatic quality on phones: [scene pixels per screen point, light: 1 all of it, .6 lighter reflections and no sun shafts, 0 none, finished pixels per screen point].
// The best level that ran well is remembered. Effects go before sharpness does.
const LEVELS = [[2.25, 1, 3], [2, 1, 2.5], [1.75, 1, 2.5], [1.75, 0.6, 2.5], [1.5, 0.6, 2], [1.5, 0, 2], [1.3, 0, 2]];
// A first guess from the name of the graphics chip, so a good phone starts with a good picture.
const chip = (() => { try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return ''; } })();
const guess = /Apple|Adreno.*[78]\d\d|Mali-G(7[178]|[67]1\d|720|925)|Immortalis|Xclipse/i.test(chip) ? 1 : /Adreno.*[345]\d\d|Mali-(T|G5|G31)|PowerVR/i.test(chip) ? 3 : 2;
let level = clamp(Math.round(+store.get('quality', guess)) || 0, 0, LEVELS.length - 1), best = 0;
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, base = Math.min(devicePixelRatio || 1, small ? 3 : gfx === 'high' ? 2 : 1.25), lv = LEVELS[level];
  const pr = small ? Math.min(base, gfx === 'low' ? 1.2 : gfx === 'high' ? 2.25 : lv[0]) : gfx === 'low' ? 0.7 : gfx === 'high' ? base : base * scale, out = Math.max(pr, small ? Math.min(base, gfx === 'auto' ? lv[2] : gfx === 'high' ? 3 : 2) : gfx === 'low' ? Math.min(base, 1) : base); // the finished picture is enlarged and sharpened to the screen's own pixels
  grade.uniforms.sharp.value = out > pr * 1.04 ? 1 : small ? 0.12 : 0; grade.uniforms.src.value.set(1 / (w * pr), 1 / (h * pr)); renderer.setPixelRatio(out); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h);
  ink.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr)); ink.uniforms.w.value = Math.max(1, pr * 1.15); const inked = look === 'comic' || drawn, out_ = !!space?.on; ink.uniforms.on.value = TOON.value = inked ? 1 : 0; ink.enabled = inked || !air || out_; grade.uniforms.real.value = inked ? 0 : 1; document.body.classList.toggle('real', !inked); if (air) { air.enabled = !inked && !out_; air.uniforms.rich.value = gfx === 'low' ? 0 : small && gfx === 'auto' ? lv[1] : 1; air.size(Math.floor(w * pr), Math.floor(h * pr)); } bloom.enabled = gfx !== 'low'; camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const city = indexCity(makeCity()), world = buildWorld(scene, renderer, city), fx = new FX(scene), snd = new Sound(); await portal.start(on => snd.silence(on));
air = airPass(camera, sceneRT, world.shared, scene.fog, world.sun); composer.insertPass(air, 2); resize();
world.thunder = () => snd.play('thunder'); if (small) { world.sun.shadow.mapSize.set(1536, 1536); world.reach = 34; }
const fill = small ? new THREE.PointLight('#ffe6cc', 0, 9, 1.6) : null; if (fill) scene.add(fill); // on a small screen your hero needs to stand out from the street
snd.face = who => { if (!S.playing || S.film) return null; if (who === pick && !S.dead) return me.model?.mouth; for (const p of people.values()) if (p.hero === who && p.model) return p.model.mouth; if (pair?.on && pair.who === who) return pair.m?.mouth; for (const m of mobs.values()) if (m.m?.hero === who) return m.m.mouth; return town?.mouth?.(who) || null; };
snd.vol = +store.get('vol', 0.8); snd.voiceOn = store.get('narr', '1') === '1';

// ---------- State ----------
const S = { game: '', g: null, run: null, comic: false, gagT: 40, phone: false, realm: 0, playing: false, room: null, menu: false, chat: false, dead: false, crew: 0, rift: null, boss: null, left: -1, next: 0, streak: 0, streakT: 0 };
let ws = null, voice = null, id = 0, t = 0;
const people = new Map(), mobs = new Map(), cars = new Map();
let pick = HEROES[store.get('hero')] ? store.get('hero') : 'tidewire';
const me = { pos: V(0, 0, 30), vel: V(), yaw: 0, cy: 0, pitch: -0.08, ground: true, jumps: 0, hp: 100, max: 100, ult: 0, cd: { q: 0, e: 0, gun: 0, sword: 0 }, line: null, freeT: 0, swings: 0, shootT: 0, castT: 0, fly: 0, dash: 0, slam: false, car: -1, seat: 0, spd: 0, slowT: 0, hist: [], anim: 0, model: null };
const keys = new Set(), mouse = { fire: false };
const bodycam = new BodyCam($('#cam canvas'));
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const hear = p => clamp(1 - Math.hypot(p.x - me.pos.x, p.z - me.pos.z) / 90, 0, 1);
const heroColor = h => HEROES[h].color;

// ---------- Targets and damage ----------
function targets() {
  const a = [];
  for (const m of mobs.values()) if (m.kind !== 'ally' && m.sur !== 2) a.push({ w: 'm', id: m.id, x: m.pos.x, y: m.pos.y, z: m.pos.z, h: m.h, rad: m.rad });
  if (S.role && S.mark) { const p = people.get(S.mark); if (p?.pos && p.hp > 0) a.push({ w: 'p', id: p.id, x: p.pos.x, y: p.pos.y, z: p.pos.z, h: 1.9, rad: 0.55 }); }
  if (S.room?.versus) for (const p of people.values()) if (p.id !== id && p.hp > 0 && p.crew !== S.crew && p.pos) a.push({ w: 'p', id: p.id, x: p.pos.x, y: p.pos.y, z: p.pos.z, h: 1.9, rad: 0.55 });
  return a;
}
function hit(o, d, k, how = 'power') { const b = o.w === 'm' && mobs.get(o.id); if (b) { if (how === 'sword') b.cut = true; if (how !== 'pair' && !me.ground && me.car < 0) b.high = true; } send({ t: 'hit', w: o.w, id: o.id, d, a: how, k: k.map(v => Math.round(clamp(v, -40, 40) * 10) / 10) }); const duel = o.w === 'p' || b?.kind === 'rival'; me.ult = Math.min(100, me.ult + (duel ? Math.min(d * rule(how).k, rule(how).cap / 2) * 0.8 : Math.min(d, 60) / 7) * (me.ulting > t ? 0.15 : 1) * (1 + 0.35 * town.has('ult'))); }
const big = () => arcade?.mod.size || 1; // how many times your own size you are
function area(p, r, d, k, how) { r *= Math.min(3, big()); for (const o of targets()) if (Math.hypot(o.x - p.x, o.z - p.z) < r + o.rad && o.y < p.y + r && o.y + o.h > p.y - 2.5) hit(o, d, k(o), how); }
function segment(a, b, r, d, how) {
  const x = b.x - a.x, z = b.z - a.z, L = x * x + z * z || 1;
  for (const o of targets()) { const k = clamp(((o.x - a.x) * x + (o.z - a.z) * z) / L, 0, 1); if (Math.hypot(a.x + x * k - o.x, a.z + z * k - o.z) < r + o.rad && Math.abs(o.y + o.h / 2 - a.y) < o.h / 2 + 2) hit(o, d, [0, 4, 0], how); }
}
const nearTargets = (p, r) => targets().some(o => Math.hypot(o.x - p.x, o.z - p.z) < r * big() + o.rad && p.y > o.y - 0.3 && p.y < o.y + o.h + 0.5);
const comic = new Comic({ snd, hero: () => pick });
// Shows a comic page. In solo play the whole game waits.
async function page(p, o) { if (S.comic) return false; S.comic = true; keys.clear(); mouse.fire = false; pauseSolo(); document.exitPointerLock?.(); const ok = await comic.show(p, o); S.comic = false; pauseSolo(); $('#view').focus?.(); lock(); return ok; }
document.addEventListener('visibilitychange', () => pauseSolo());
const frozen = () => !S.film && S.playing && S.room.kind === 'solo' && (S.comic || document.hidden || ((S.menu || S.phone) && !story.phase));
function pauseSolo() { if (S.playing && S.room.kind === 'solo') send({ t: 'pause', on: !!(S.film || frozen()) }); }
// Plays a filmed scene in the city. Solo play waits for it.
async function film(shots, o) { if (S.film || S.comic) return false; S.film = true; me.line = null; keys.clear(); mouse.fire = false; pauseSolo(); document.exitPointerLock?.(); for (const m of mobs.values()) m.root.visible = false; if (ally) ally.m.root.visible = false; const ok = await cinema.play(shots, o); S.film = false; for (const m of mobs.values()) m.root.visible = true; if (ally) ally.m.root.visible = true; pauseSolo(); lock(); return ok; }
function gag(k, chance = 1) {
  if (!S.playing || S.game || quest?.on || S.room.kind !== 'solo' || S.gagT > 0 || S.comic || S.menu || S.phone || S.chat || story.phase || !$('#jokes').checked || Math.random() > chance) return;
  S.gagT = 45; const g = tell('gag.' + k, GAGS[k]); setTimeout(() => S.playing && !quest?.on && !story.phase && page(g, { last: 'Back to it' }), 450);
}
// Speech bubbles over heads
const bubbles = [];
function bubble(pid, s) { const was = bubbles.findIndex(o => o.pid === pid); if (was >= 0) bubbles.splice(was, 1)[0].b.remove(); const b = el('p', s, 'bubble'); $('#nums').append(b); bubbles.push({ b, pid, t: Math.min(6, 2 + s.length * 0.05) }); while (bubbles.length > 6) bubbles.shift().b.remove(); }
function stepBubbles(dt) { for (let i = bubbles.length - 1; i >= 0; i--) { const o = bubbles[i], p = o.pid === id ? me.pos : o.pid === 'gary' ? town.gary && tmp2.copy(town.pos).setY(town.pos.y - 1.8) : o.pid === 'love' ? pair.on && pair.pos : (people.get(o.pid)?.pos || mobs.get(o.pid)?.pos); if ((o.t -= dt) < 0 || !p) { o.b.remove(); bubbles.splice(i, 1); continue; } tmp.set(p.x, p.y + 2.25 * big(), p.z).project(camera); o.b.hidden = tmp.z > 1; o.b.style.left = (tmp.x + 1) * 50 + '%'; o.b.style.top = (1 - tmp.y) * 50 + '%'; } }
function shout() {  if (t < (me.lineT || 0)) return; me.lineT = t + 2.5; send({ t: 'chat', s: tell('shout.' + pick, LINES[pick]), act: 1 }); }

// ---------- Story chapters and the cup ----------
const progress = { get ch() { return Math.min(CHAPTERS.length - 1, +store.get('chapter', 0) || 0); }, set ch(v) { store.set('chapter', v); }, get cup() { return Math.min(5, +store.get('cup', 0) || 0); }, set cup(v) { store.set('cup', v); }, get two() { return Math.min(SEASON2.length - 1, +store.get('two', 0) || 0); }, set two(v) { store.set('two', v); } };
const ladder = () => RIVAL_ORDER.filter(h => h !== pick).slice(0, 6);
function startRun(type, i) {
  if (type === 'two' && !partnered()) return;
  if (S.playing) leave(); S.run = { type, i, done: 0, got: 0 }; me.line = null;
  if (type === 'two') { const c = SEASON2[i]; world.loom([340, 300, 275, 268, 262, 250][i]); store.set('season', 2); join('solo', c.duel ? { realm: 5, lock: 1, rival: pick, rung: 3 } : { realm: c.realm, lock: 1, wave0: c.wave0 }); return; } if (type === 'story') store.set('season', 1);
  if (type === 'story') { const c = CHAPTERS[i]; join('solo', { realm: c.realm, lock: 1, wave0: c.wave0 }); } else join('solo', { realm: 4, lock: 1, rival: ladder()[i], rung: i });
}
let parcels = [], lights = [], falls = null, ally = null;
const other = () => 'The other ' + HEROES[pick].name;
const PATH = [[0, -20, 24], [0, -70, 32], [0, -120, 40], [55, -120, 44], [118, -112, 48], [120, -66, 52], [120, -14, 50], [68, 0, 54], [12, 0, 60]];
function rope(a, b, color, w) { const m = new THREE.Mesh(ropeGeo, glowMat(col(color, 2.2), 0.95)); layRope(m, a, b, w); scene.add(m); return m; }
function layRope(m, a, b, w = 0.03) { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(w, a.distanceTo(b), w); m.quaternion.setFromUnitVectors(UP, ropeV.copy(b).sub(a).normalize()); }
const ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), ropeV = V(), UP = V(0, 1, 0);
function clearRun() { if (falls) document.body.classList.remove('cine'); for (const g of parcels) g.removeFromParent(); parcels = []; for (const l of lights) { l.g.removeFromParent(); l.rope?.removeFromParent(); } lights = []; if (falls) for (const f of falls.list) f.m.dispose(); falls = null; ally?.m.dispose(); ally = null; pair.drop(); jobs.clear(); }
function setLights() { const geo = new THREE.TorusGeometry(7, 0.26, 10, 56); PATH.forEach(([x, z, y], i) => { const g = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col('#ffd28a', 2.4), fog: false })), n = PATH[i + 1] || PATH[i], q = PATH[i - 1] || PATH[i]; g.position.set(x, y, z); g.rotation.y = Math.atan2(n[0] - q[0], n[1] - q[1]); scene.add(g); lights.push({ g, on: false }); }); send({ t: 'hold', s: 120 }); }
function setFalls() {
  if (falls) for (const f of falls.list) f.m.dispose(); const r = cinema.sets.roof; if (!S.dead) { me.pos.set(r.x, r.y, r.z); me.vel.set(0, 0, 0); } send({ t: 'hold', s: 120 });
  const spot = (min, max, from) => { let b = { x: 0, z: 0 }; for (let i = 0; i < 300; i++) { const a = Math.random() * 6.28, d = min + Math.random() * (max - min), x = Math.round((r.x + Math.cos(a) * d) / 60) * 60, z = r.z + Math.sin(a) * d, q = Math.hypot(x - r.x, z - r.z); b = { x, z }; if (q > min && q < max && Math.abs(x) < 200 && Math.abs(z) < 200 && (!from || Math.hypot(x - from.x, z - from.z) > 90)) break; } return b; }, a = spot(58, 82), b = spot(58, 100, a);
  falls = { t: 0, list: [['saved', a], ['missed', b]].map(([k, p]) => { const id = cinema.who(k), m = new Hero(id); m.root.scale.setScalar(m.size); m.setMood('shock'); scene.add(m.root); return { k, id, m, pos: V(p.x, 146, p.z) }; }) }; snd.play('horn'); caption('Catch ' + NAMES[cinema.who('saved')] + '!', 3);
}
function stepFalls(dt) {
  const [f, g] = falls.list; falls.t += dt; const v = Math.min(12.5, 4 + falls.t * 4) * dt;
  for (const o of falls.list) { if (o === f && falls.held) { o.pos.copy(me.pos).add(V(-Math.sin(me.yaw) * 0.45, 0, -Math.cos(me.yaw) * 0.45)); o.m.root.rotation.set(0, me.yaw + Math.PI, 0); o.m.update(dt, t, { anim: ANIM.hold, pitch: 0, speed: 0 }); } else if (o.m.root.visible) { o.pos.y -= v; o.m.root.rotation.set(Math.sin(falls.t * 1.7) * 0.6 + 1.2, falls.t, 0); o.m.update(dt, t, { anim: ANIM.air, pitch: 0, speed: 4 }); fx.spark(o.pos.x, o.pos.y + 1, o.pos.z, 0, 5, 0, '#ffb0c8', 0.3, 0.9); } o.m.root.position.copy(o.pos); }
  if (g.m.root.visible && g.pos.y < 48) { g.m.root.visible = false; fx.burst(g.pos, '#8a94ff', 90, 9, 0.4, 1.2); fx.light(g.pos, '#8a94ff', 90, 0.5); snd.play('chime'); caption('Somebody else moved.', 2.5, '???'); }
  if (falls.held) return; const gap = f.pos.distanceTo(me.pos);
  if (gap < 24 && !S.dead) { // close enough: the line goes to them and time slows
    if (!falls.reach) { falls.reach = true; snd.play('whoosh'); caption('GOT YOU', 1.2); } me.line = null; me.lineCd = 1; me.lineEnd = f.pos; me.ground = false; me.freeT = 1; me.car = -1; me.seat = 0; me.vel.copy(f.pos).sub(me.pos).normalize().multiplyScalar(34); me.cy += Math.atan2(Math.sin(Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z) - me.cy), Math.cos(Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z) - me.cy)) * Math.min(1, dt * 7);
  }
  if (gap < 4 && !S.dead) { falls.held = true; falls.reach = false; me.vel.multiplyScalar(0.15); document.body.classList.add('cine'); fx.ring(me.pos, 6, '#ffb0c8', 0.9); snd.play('chime'); caption('I have got you. I have got you.', 4); finishRun(); }
  else if (f.pos.y < 0.5) { S.hurt = 1; snd.play('boom'); caption('No! Again. I can turn it back once more. GO!', 4, other()); setFalls(); }
}
function setAlly() { const m = new Hero(pick); m.dim(); scene.add(m.root); ally = { m, pos: me.pos.clone().add(V(3, 0, 2)), yaw: 0, cd: 2, said: 0 }; }
function stepAlly(dt) { // your other self fights at your side
  const a = ally, want = tmp.set(me.pos.x + Math.cos(me.cy) * 3.2, me.pos.y, me.pos.z - Math.sin(me.cy) * 3.2), was = a.pos.clone(); a.pos.lerp(want, 1 - Math.exp(-3.4 * dt)); collide(city, a.pos, 0.45); const v = was.distanceTo(a.pos) / dt; a.v = (a.v || 0) * 0.85 + v * 0.15;
  const o = nextTarget(a.pos, 38, new Set()); a.cd -= dt; a.shot = (a.shot || 0) - dt; const to = o ? Math.atan2(a.pos.x - o.x, a.pos.z - o.z) : a.v > 1 ? Math.atan2(was.x - a.pos.x, was.z - a.pos.z) : a.yaw; a.yaw += Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)) * (1 - Math.exp(-10 * dt));
  if (o && a.cd < 0 && !S.dead) { a.cd = 0.55; a.shot = 0.3; const from = a.m.muzzle.getWorldPosition(V()), at = V(o.x, o.y + o.h * 0.6, o.z); fx.beam(from, at, '#8a94ff'); snd.play('shot', 0.35); send({ t: 'hit', w: o.w, id: o.id, d: 14, k: [0, 0.5, 0] }); if (t > a.said) { a.said = t + 16; caption(tell('ally', ALLY), 2.5, other()); } }
  a.m.root.position.copy(a.pos); a.m.root.rotation.y = a.yaw; a.m.update(dt, t, { anim: (me.pos.y > 0.4 && !me.ground ? ANIM.air : a.v > 1 ? ANIM.run : ANIM.idle) | (a.shot > 0 ? ANIM.SHOOT : 0), pitch: 0, speed: Math.min(a.v, 18) });
}
async function beginRun() {
  const r = S.run; if (!r) return;
  if (r.type !== 'cup') { if (!store.get('met.' + pick)) { store.set('met.' + pick, '1'); await film(INTRO(pick)); if (S.run !== r) return; } const go = await brief(r); if (S.run !== r) return; if (!go) { leave(); return; } }
  if (r.type === 'two') { const c = SEASON2[r.i]; await film(c.film.open); if (S.run !== r) return; r.live = true; jobs.set(r.jobs); me.pos.set(0, 0, 30); caption(c.goal + (c.beacons || c.fall ? (touch ? '. Jump, then hold Swing' : '. Jump, then hold Shift') : ''), 5); if (c.beacons) setLights(); if (c.fall) setFalls(); if (c.boss) setAlly(); return; }
  if (r.type === 'story') {
    const c = CHAPTERS[r.i]; await page(c.open, { title: `Chapter ${r.i + 1}: ${c.name}`, last: 'Start' }); if (S.run !== r) return; r.live = true; jobs.set(r.jobs); caption(c.goal, 4);
    if (c.parcels) for (let k = 0; k < c.parcels; k++) { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: 0xc98a4b })), s = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.74, 0.2), new THREE.MeshBasicMaterial({ color: col('#ff4f6d', 1.6) })); g.add(b, s); const a = k / c.parcels * 6.283 + 0.4, q = 60 + (k % 3) * 45, x = Math.round(Math.cos(a) * q / 60) * 60, z = Math.sin(a) * q; g.position.set(x, 1.1, clamp(z, -220, 220)); collide(city, g.position, 1); scene.add(g); parcels.push(g); }
  } else { const h = ladder()[r.i]; await page(vsPage(h, r.i), { title: 'The Skyline Cup', last: 'Fight!' }); if (S.run === r) caption('Round ' + (r.i + 1) + '. ' + HEROES[h].name + '!', 3); }
}
async function finishRun() {
  const r = S.run; if (!r || r.over) return; r.over = true; if (r.type !== 'cup') { rank.count('chapter'); rank.xp(80); } await new Promise(k => setTimeout(k, 1800)); if (S.run !== r) return;
  if (r.type === 'two') {
    const c = SEASON2[r.i], end = r.i === SEASON2.length - 1; progress.two = end ? 0 : Math.max(progress.two, r.i + 1); if (end) store.set('horizon', 1); story.more(); await film(c.film.close); if (S.run !== r) return; if (end) leave(); else startRun('two', r.i + 1);
  } else if (r.type === 'story') {
    const c = CHAPTERS[r.i], end = r.i === CHAPTERS.length - 1; progress.ch = end ? 0 : Math.max(progress.ch, r.i + 1); await page(c.close, { title: end ? 'The end, for now' : 'Meanwhile...', last: end ? 'Back to the menu' : 'Go on' });
    if (S.run !== r) return; if (end) leave(); else startRun('story', r.i + 1);
  } else {
    const end = r.i === 5; progress.cup = end ? 0 : r.i + 1; if (end) rank.count('cup'); await page(winPage(ladder()[r.i]), { last: end ? 'The final' : 'Next round' }); if (S.run !== r) return;
    if (end) { await page(CUP_END, { title: 'Champion', last: 'Back to the menu' }); leave(); } else startRun('cup', r.i + 1);
  }
}
// Between chapters: what just happened, what changed, and what you are here to do.
function brief(r) {
  const two = r.type === 'two', c = (two ? SEASON2 : CHAPTERS)[r.i], l = LEADS[r.type][r.i], love = story.d.who && story.d.state === 'alive' && (!two || c.pair) ? story.d.who : null, box = $('#brief'); r.jobs = jobsFor(l.jobs, !!love);
  S.comic = true; keys.clear(); mouse.fire = false; pauseSolo(); document.exitPointerLock?.(); const face = (k, name) => { const f = el('figure'), i = el('img'); i.src = faces[k]; i.alt = ''; f.append(i, el('figcaption', name)); return f; }, faces2 = el('div', undefined, 'who'); faces2.append(face(pick, HEROES[pick].name), ...(love ? [face(love, PEOPLE[love].name.split(' ')[0])] : []));
  const dl = el('dl'), row = (a, b, k) => dl.append(el('dt', a, k), el('dd', b, k)); row(r.i ? 'Last time' : 'Before this', l.before); row('Now', l.now); row('Your mission', l.mission, 'go');
  const words = el('div', undefined, 'words'), go = el('button', 'Begin', 'go'), out = el('button', 'Back to the menu'), foot = el('footer'); go.type = out.type = 'button'; foot.append(go, out); words.append(el('small', `${two ? 'Season two' : 'Season one'}, chapter ${r.i + 1} of ${(two ? SEASON2 : CHAPTERS).length}`), el('h2', c.name), dl);
  if (r.jobs.length) { const ul = el('ul'); ul.append(...r.jobs.map(k => el('li', JOBS[k].s))); words.append(el('p', 'If you have a minute', 'extra'), ul); } words.append(foot); const i = el('i', undefined, 'bar'); box.replaceChildren(i, faces2, words); box.hidden = false; go.focus({ preventScroll: true }); snd.play('horn', 0.5); snd.as('narrator', l.mission);
  return new Promise(k => { const end = ok => { removeEventListener('keydown', key, true); box.hidden = true; snd.hush(); S.comic = false; pauseSolo(); if (ok) lock(); k(ok); }, key = e => { if (e.code === 'Tab') return; e.stopPropagation(); if (e.code === 'Escape') end(false); else if (['Enter', 'Space'].includes(e.code) && !e.repeat) { e.preventDefault(); end(document.activeElement !== out); } }; go.onclick = () => end(true); out.onclick = () => end(false); addEventListener('keydown', key, true); });
}
// One big scene in the middle of a fight, when the fight has one.
function middle() {
  const r = S.run, c = r?.type === 'two' && SEASON2[r.i]; if (!c || !c.film.mid || r.mid || !r.live || r.over || S.dead || !S.boss || S.boss.hp > S.boss.max * 0.55) return; r.mid = true;
  film(c.film.mid).then(() => { if (S.run !== r) return; pair.love = 100; pair.told = true; if (!pair.held) pair.take(true); me.ult = 100; caption(touch ? 'Tap your partner. Together!' : 'Press H. Together!', 4); });
}
let chatT = 12;
function chatter(dt) { // the other side has opinions too
  if ((chatT -= dt) > 0) return; chatT = 13 + Math.random() * 12; if (S.room.kind !== 'solo' || S.game || S.dead || story.phase) return; let b = null, d = 26; for (const [k, m] of mobs) { const q = m.pos.distanceTo(me.pos); if (m.kind === 'husk' && q > 3 && q < d) { d = q; b = k; } } if (b === null) { chatT = 4; return; }
  const l = tell('chatter', CHATTER); bubble(b, l); if (!snd.talking) snd.as('husk', l);
}
function stepRun(dt) {
  middle(); chatter(dt); jobs.step(dt, t);
  if (falls) stepFalls(dt); if (ally) stepAlly(dt);
  if (lights.length) { const i = lights.findIndex(l => !l.on), l = lights[i];
    if (l && !me.ground) { // lean the flight towards the next light
      const d = tmp2.copy(l.g.position).sub(me.pos), L = d.length(), sp = me.vel.length(); if (L < 48 && sp > 8) { d.divideScalar(L || 1); if (d.dot(me.vel) / sp > -0.2) me.vel.lerp(d.multiplyScalar(sp), 1 - Math.exp(-(2.6 - L / 26) * dt)); }
    } lights.forEach((q, k) => { q.g.material.opacity = 1; q.g.scale.setScalar(k === i ? 1 + Math.sin(t * 5) * 0.06 : 0.8); }); if (l && !S.run.over && l.g.position.distanceTo(me.pos) < 9.5) { l.on = true; S.run.got++; l.g.material.color.copy(col('#8af0ff', 2.6)); if (i) l.rope = rope(lights[i - 1].g.position, l.g.position, '#fff0c0', 0.16); fx.burst(l.g.position, '#ffe6b0', 80, 12, 0.4, 1); fx.light(l.g.position, '#ffe6b0', 120, 0.5); snd.play('chime'); me.vel.y = Math.max(me.vel.y, 9); send({ t: 'hold', s: 120 }); world.loom(275 + S.run.got * 6); if (S.run.got === lights.length) { caption('The line holds!', 4); finishRun(); } } }
  for (let i = parcels.length - 1; i >= 0; i--) { const g = parcels[i]; g.rotation.y = t * 1.4; g.position.y = 1.1 + Math.sin(t * 2 + i) * 0.15; if (Math.random() < 0.2) fx.spark(g.position.x, 1.5, g.position.z, 0, 5, 0, '#ff6f8a', 0.4, 1.2); if (Math.hypot(g.position.x - me.pos.x, g.position.z - me.pos.z) < (me.car >= 0 ? 3.4 : 2.2) && me.pos.y < 3) { fx.burst(g.position, '#ffc21a', 40, 7, 0.35, 0.8); snd.play('chime'); g.removeFromParent(); parcels.splice(i, 1); S.run.got++; caption(['A left sock.', 'A sandwich. Still warm.', 'A birthday card.', 'A tram ticket.', 'A photo. That is all of them!'][S.run.got - 1], 2.5); if (!parcels.length) finishRun(); } }
}
function runGoal() {
  const r = S.run; if (!r) return ''; if (r.type === 'cup') return S.left > 0 ? HEROES[ladder()[r.i]].name : 'Get ready';
  if (r.type === 'two') { const c = SEASON2[r.i]; return c.beacons ? `${c.goal}: ${r.got}` : c.fall ? (falls ? 'Catch ' + NAMES[falls.list[0].id] : c.goal) : c.duel ? c.goal : S.left > 0 ? `${c.goal}: ${S.left} left` : c.goal; }
  const c = CHAPTERS[r.i]; return c.parcels ? `${c.goal}: ${r.got} found` : '';
}
const runTarget = () => { if (falls) return falls.held ? null : falls.list[0].pos; const l = lights.find(o => !o.on); if (l) return l.g.position; let b = null, d = 1e9; for (const g of parcels) { const q = g.position.distanceTo(me.pos); if (q < d) { d = q; b = g.position; } } return b; };
function nextTarget(p, r, used) { let b = null, d = r; for (const o of targets()) { const q = Math.hypot(o.x - p.x, o.y + o.h * 0.5 - p.y, o.z - p.z) - o.rad; if (!used.has(o.id) && q < d) { d = q; b = o; } } return b; }
const powers = makePowers({ fx, snd, city, area, segment, nearTargets, nextTarget, hear });
const story = new Story({ hero: () => pick, scene, fx, snd, city, me, S, send, store, caption: (s, n, who) => caption(s, n, who), realm: i => world.setRealm(i ?? S.realm) });
const cinema = new Cinema({ scene, camera, world, fx, snd, city, cast: () => ({ me: pick, love: story.d.who || 'wren', word: store.get('word', 'partner') }), name: who => HEROES[who]?.name || NAMES[who] || who });

const aimDir = V(), aimPt = V(), tmp = V(), tmp2 = V();
// What is under the crosshair. Body-camera play picks the nearest enemy ahead, since a fist is not a mouse.
function aim(assist) {
  camera.getWorldDirection(aimDir);
  const o = camera.position, skip = tmp.copy(me.pos).sub(o).setY(0).length();
  let far = rayCity(city, o, aimDir, 140), best = null;
  if (assist) {
    let score = 1e9; const eye = tmp2.copy(me.pos); eye.y += 1.4 * big();
    for (const e of targets()) {
      const dx = e.x - eye.x, dy = e.y + e.h * 0.55 - eye.y, dz = e.z - eye.z, L = Math.hypot(dx, dy, dz) || 1;
      const dot = (dx * -Math.sin(me.cy) + dz * -Math.cos(me.cy)) / (Math.hypot(dx, dz) || 1);
      if (dot < (e.w === 'p' ? 0.93 : 0.72) || L > (e.w === 'p' ? 45 : 60) || L * (2 - dot) > score || rayCity(city, eye, { x: dx / L, y: dy / L, z: dz / L }, L) < L - 1.5) continue;
      score = L * (2 - dot); best = e;
    }
    if (best) { aimPt.set(best.x, best.y + best.h * 0.55, best.z); return best; }
  }
  const h2 = aimDir.x ** 2 + aimDir.z ** 2;
  if (h2 > 1e-4) for (const e of targets()) {
    const k = ((e.x - o.x) * aimDir.x + (e.z - o.z) * aimDir.z) / h2; if (k < skip || k > far) continue;
    const y = o.y + aimDir.y * k;
    if (Math.hypot(o.x + aimDir.x * k - e.x, o.z + aimDir.z * k - e.z) < e.rad + (e.w === 'p' ? 0.4 : 0.25) && y > e.y - 0.2 && y < e.y + e.h + 0.25) { far = k; best = { ...e, head: y > e.y + e.h * 0.76 }; }
  }
  aimPt.copy(o).addScaledVector(aimDir, far); return best;
}

const tone = () => rank.glow(t) || heroColor(pick); // the colour of your shots
function shoot(assist) {
  if (me.cd.gun > 0 || !quest.may('gun')) return;
  me.cd.gun = town.has('quick') ? 0.1 : 0.15; me.shootT = 0.35;
  const o = aim(assist), from = me.model.muzzle.getWorldPosition(V());
  const twin = town.has('twin'); if (twin) { const q = V(Math.cos(me.cy) * 0.09, 0.03, -Math.sin(me.cy) * 0.09); fx.beam(from.clone().add(q), aimPt.clone().add(q), tone()); from.sub(q); } fx.beam(from, aimPt.clone(), tone()); fx.light(from, tone(), 14, 0.06); if (!TOON.value) { fx.puff(from.x, from.y, from.z, aimDir.x * 3, aimDir.y * 3 + 0.4, aimDir.z * 3, heroColor(pick), 0.34, 0.22, 1.1, 0.5); if (aimPt.distanceTo(from) < 100) fx.puff(aimPt.x, aimPt.y, aimPt.z, -aimDir.x * 1.4, 0.9, -aimDir.z * 1.4, heroColor(pick), 0.55, 0.7, 0.5, 0.45); } snd.play('shot', 0.8);
  if (o) { const d = (o.head ? 19 : 12) * (twin ? 1.5 : 1); aimDir.copy(aimPt).sub(from).normalize(); hit(o, d, [aimDir.x * 2, 0.5, aimDir.z * 2], assist ? 'auto' : 'gun'); } else fx.burst(aimPt, '#ffd9a0', 6, 4, 0.18, 0.3); me.miss = o ? 0 : (me.miss || 0) + 1; if (me.miss > 28 && mobs.size) { me.miss = 0; gag('miss', 0.8); }
  if (town.has('boom') && (me.shots = (me.shots || 0) + 1) % 6 === 0) { const p = aimPt.clone(); fx.boom(p, 2.6, '#ff9a4a'); snd.play('boom', 0.3); area(p, 3.6, 30, q => [(q.x - p.x) * 3, 5, (q.z - p.z) * 3], 'boom'); }
  me.pitch += 0.003;
  send({ t: 'fx', k: 'shot', o: from.toArray(), d: aimPt.toArray() });
}
const pair = new Pair({ mine: () => id, hero: () => pick, scene, fx, snd, city, me, S, story, caption, bubble, targets, nextTarget, hit: (o, d, k) => hit(o, d, k, 'pair'), colour: () => heroColor(pick), face: k => faces[k], count: k => jobs.note(k), touch: () => touch, wanted: () => S.room?.kind === 'solo' && !S.game && S.c?.k !== 'rescue' && !!story.d.who && story.d.state === 'alive' && !story.phase && (S.run ? !!S.run.live && (S.run.type === 'story' || (S.run.type === 'two' && !!SEASON2[S.run.i].pair)) : story.d.fell) });
const jobs = new Jobs({ touch: () => touch, scene, fx, snd, me, city, store, caption, love: () => story.d.who || 'wren', hero: () => pick, label: k => (k === 'other' ? other() : k === 'love' ? NAMES[story.d.who] || '' : NAMES[k]), reward: () => { me.ult = Math.min(100, me.ult + 35); pair.love = Math.min(100, pair.love + 40); } });
function slash() {
  if (space?.on) { space.cast('q', touch); return; } if (me.cd.sword > 0 || me.car >= 0 || pair.move || !quest.may('sword')) return; const G = big();
  me.cd.sword = 0.36; me.model.slash(); snd.play('slash'); send({ t: 'fx', k: 'slash' });
  const heavy = me.model.combo === 0; snd.human(pick, heavy ? 'heavy' : 'swing'); let near = null, nd = 7 * G;
  for (const o of targets()) { const dx = o.x - me.pos.x, dz = o.z - me.pos.z, d = Math.hypot(dx, dz) - o.rad; if (d < nd && (dx * -Math.sin(me.cy) + dz * -Math.cos(me.cy)) / (d + o.rad + 0.01) > 0.3) { nd = d; near = o; } }
  me.yaw = near ? Math.atan2(me.pos.x - near.x, me.pos.z - near.z) : me.cy; me.shootT = 0.3;
  const fxx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  if (near && nd > 1.6 * G) { me.vel.x = fxx * 20; me.vel.z = fz * 20; }
  fx.after(0.12, () => { for (const o of targets()) { const dx = o.x - me.pos.x, dz = o.z - me.pos.z, d = Math.hypot(dx, dz); if (d < 3.4 * G + o.rad && (dx * fxx + dz * fz) / (d || 1) > 0.1 && Math.abs(o.y + o.h / 2 - me.pos.y - G) < o.h / 2 + 2 * G) hit(o, heavy ? 46 : 27, [fxx * (heavy ? 14 : 6), heavy ? 6 : 2, fz * (heavy ? 14 : 6)], 'sword'); } });
}
function cast(slot, assist) {
  if (space?.on) { space.cast(slot, assist); return; } if (me.car >= 0 || S.dead || story.busy || !quest.may('power')) return;
  const h = HEROES[pick], k = KIT[pick][slot];
  if (slot === 'r') { if (me.ult < 100) return; me.ult = 0; me.ulting = t + 6; S.ultSaid = false; } else { if (me.cd[slot] > 0) return; me.cd[slot] = h[slot].cd; }
  me.castT = 0.4; if (slot === 'r') jobs.note('ult');
  const best = aim(assist), c = h.color, chest = me.pos.clone(); chest.y += 1.3;
  let o = me.pos.clone(), d = aimPt.clone().sub(chest).normalize(), extra;
  if (['undertow', 'maelstrom', 'furnace', 'landfall'].includes(k)) {
    o = aimPt.clone(); const f = tmp.copy(o).sub(me.pos).setY(0), L = f.length(); if (L > 34) o.copy(me.pos).addScaledVector(f, 34 / L);
    o.y = groundAt(city, o.x, o.z, Math.max(me.pos.y, best ? best.y : 0) + 0.7);
  } else if (k === 'comet') o = chest;
  else if (k === 'lantern') { me.model.lamp.getWorldPosition(o); d = best ? V(best.x, best.y + best.h * 0.6, best.z) : aimPt.distanceTo(chest) > 32 ? chest.clone().addScaledVector(d, 32) : aimPt.clone(); }
  else if (k === 'updraft') { me.vel.set(-Math.sin(me.cy) * 9, 26, -Math.cos(me.cy) * 9); me.ground = false; me.jumps = 1; }
  else if (k === 'foldbear' || k === 'leviathan') { d = V(-Math.sin(me.cy), 0, -Math.cos(me.cy)); me.yaw = me.cy; me.castT = k === 'foldbear' ? 0.9 : 2.8; me.model.fold(k === 'foldbear' ? 'bear' : 'leviathan', me.castT); if (k === 'foldbear') { me.vel.x = d.x * 15; me.vel.z = d.z * 15; } }
  else if (k === 'foldheron') { me.fly = 4; me.vel.y = 10; me.model.fold('heron', 4); }
  else if (k === 'swarm') {
    o = chest; d = aimPt.clone();
    extra = targets().map(e => ({ e, s: Math.hypot(e.x - me.pos.x, e.z - me.pos.z) - ((e.x - me.pos.x) * -Math.sin(me.cy) + (e.z - me.pos.z) * -Math.cos(me.cy)) * 0.7 })).filter(q => q.s < 32).sort((a, b) => a.s - b.s).slice(0, 6).map(q => (q.e.w === 'm' ? liveMob(q.e.id) : q.e));
    if (extra[0]) d.set(extra[0].x, extra[0].y + 1, extra[0].z);
  } else if (k === 'afterimage') {
    const eye = chest.clone(), f = V(-Math.sin(me.cy), 0, -Math.cos(me.cy)), L = Math.max(0, rayCity(city, eye, f, 15) - 0.8);
    d = me.pos.clone().addScaledVector(f, L); me.pos.copy(d); collide(city, me.pos, 0.45); me.yaw = me.cy; me.model.slash();
  } else if (k === 'rewind') { const p = me.hist[0]; d = p ? p.clone() : me.pos.clone(); me.pos.copy(d); me.vel.set(0, 0, 0); }
  else if (k === 'slipstream') { d = moveDir().lengthSq() ? moveDir() : V(-Math.sin(me.cy), 0, -Math.cos(me.cy)); d.y = 0.08; me.dash = 0.26; me.vel.copy(d).multiplyScalar(56); }
  else if (k === 'leap') { me.vel.set(-Math.sin(me.cy) * 15, 24, -Math.cos(me.cy) * 15); me.ground = false; me.slam = true; }
  else if (k === 'wings') { me.fly = 4; me.vel.y = 9; }
  powers[k](o, d, true, c, extra);
  send({ t: 'fx', k, o: o.toArray(), d: d.toArray() });
  if (slot === 'r') { const l = tell('bark.r.' + pick, BARKS[pick].r); snd.bark(pick, l); comic.cutin(pick, h.r.n); bubble(id, l); } else if (slot === 'q' && Math.random() < 0.3) snd.bark(pick, tell('bark.q.' + pick, BARKS[pick].q)); else snd.human(pick, 'heavy');
}
const liveMob = mid => { const m = mobs.get(mid); return { get x() { return m.pos.x; }, get y() { return m.pos.y; }, get z() { return m.pos.z; }, h: m.h }; };

// ---------- Movement ----------
function moveDir() {
  const f = (keys.has('KeyW') || bodycam.live?.run ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - pad.y, r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + pad.x, s = Math.sin(me.cy), c = Math.cos(me.cy);
  const v = V(-s * f + c * r, 0, -c * f - s * r); return v.lengthSq() ? v.normalize() : v;
}
function jump() {
  if (me.car >= 0 || space?.on) return;
  if (me.ground) { me.vel.y = 11.5 * (big() > 1 ? 1.5 : 1); me.jumps = 1; } else if (me.jumps < 2 + town.has('boots')) { me.vel.y = 15; me.jumps = Math.max(2, me.jumps + 1); fx.ring(me.pos, 1.6, heroColor(pick), 0.35); snd.play('whoosh', 0.4); } else return;
  me.ground = false; snd.human(pick, 'jump');
}
function toggleCar() {
  if (me.car >= 0) { const s = me.cy + Math.PI / 2; me.pos.x -= Math.sin(s) * -2.2; me.pos.z -= Math.cos(s) * -2.2; collide(city, me.pos, 0.45); send({ t: 'car', id: -1 }); me.car = -1; me.seat = 0; return; }
  const c = nearCar(); if (c) send({ t: 'car', id: c.id });
}
function roundCall([a, b] = S.bout || [0, 0]) { if (S.run?.type !== 'cup') return; snd.call(a && b ? 'final' : a || b ? 'round2' : 'round1', true); snd.call('fight'); }
const nearCar = () => { let b = null, d = 4.5; if (space?.on || big() > 1) return null; for (const c of cars.values()) { const q = Math.hypot(c.pos.x - me.pos.x, c.pos.z - me.pos.z); if ((!c.driver || room4(c)) && q < d && me.pos.y < 2) { d = q; b = c; } } return b; };
const room4 = c => { const p = people.get(c.driver); return !!p && p.id !== id && c.riders.length < SEATS.length && (!S.room.versus || p.crew === S.crew); };
const rideWith = c => (c?.driver ? people.get(c.driver)?.name || 'a friend' : '');

function dropLine(kick) { if (!me.line) return; me.line = null; me.lineCd = 0.22; me.freeT = 1.6; if (kick) { letGo(me.vel); snd.play('whoosh', 0.3); } }
// Arms while swinging: one hand on the line, the other thrown back.
function lineArms(yaw, from, to) { const d = ropeV.copy(to).sub(from).normalize(), s = Math.sin(yaw), c = Math.cos(yaw), x = d.x * c - d.z * s, z = d.x * s + d.z * c; return [x, d.y, z, x, d.y, z, -0.7, -0.35, 0.6, -0.5, -0.7, 0.5]; }
const ropes = new Map();
function drawRope(k, hero, model, end) { let m = ropes.get(k); if (!end) { if (m) m.visible = false; return; } if (!m) { m = rope(V(), V(0, 1, 0), heroColor(hero)); ropes.set(k, m); } m.visible = true; layRope(m, model.R.hand.getWorldPosition(V()), end); }
function stepMe(dt) {
  if (story.busy) { me.line = null; me.shootT = me.castT = me.fly = me.dash = 0; for (const k of ['q', 'e', 'r', 'sword', 'jump']) bodycam.take(k); return; }
  const B = bodycam.live, busy = S.chat || S.menu || S.phone;
  const mod = arcade.mod, girth = 0.45 * Math.min(3.6, mod.size); for (const k in me.cd) me.cd[k] = Math.max(0, me.cd[k] - dt * (k === 'q' || k === 'e' ? mod.cool * (1 + 0.25 * town.has('cool')) : 1));
  me.shootT -= dt; me.castT -= dt; me.fly -= dt; me.dash -= dt; me.slowT -= dt;
  me.ult = Math.min(100, me.ult + dt * 0.9 * mod.cool * (1 + 0.35 * town.has('ult')));
  if (S.dead) { me.line = null; me.vel.multiplyScalar(0.9); return; }
  if (B && S.game === 'ink') { if (pen.body(B)) { for (const k of ['q', 'e', 'r', 'sword']) bodycam.take(k); B.turn = 0; B.fire = B.run = false; } else bodycam.take('e'); } else if (pen.hand) pen.body(null);
  if (B) { me.cy -= B.turn * 2.1 * dt; me.pitch += (-0.06 - me.pitch) * dt; for (const k of ['q', 'e', 'r']) if (bodycam.take(k)) cast(k, true); if (bodycam.take('sword')) slash(); if (bodycam.take('jump')) jump(); }
  if (!busy && (me.car < 0 || me.seat || S.game === 'epic')) { if (pen.on) { } else if (mouse.fire) shoot(touch); else if (B?.fire) shoot(true); }

  if (me.car >= 0 && me.seat) { // holding on: the driver steers, you shoot
    const c = cars.get(me.car), p = c && seatAt({ x: c.pos.x, z: c.pos.z, yaw: c.yaw, k: c.k }, me.seat - 1); if (p) me.pos.set(p.x, p.y, p.z); me.vel.set(0, 0, 0); me.yaw = me.cy; me.ground = true; me.anim = ANIM.idle | (me.shootT > 0 ? ANIM.SHOOT : 0); return;
  }
  if (me.car >= 0) {
    const c = cars.get(me.car), f = busy ? 0 : clamp((keys.has('KeyW') || B?.run ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - pad.y * 1.3, -1, 1), st = busy ? 0 : (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0) - (B?.turn || 0) - pad.x;
    me.spd += f * (me.spd * f < 0 ? 46 : 20) * dt; me.spd *= Math.exp(-(keys.has('Space') ? 2.4 : 0.45) * dt); me.spd = clamp(me.spd, -12, 40);
    me.yaw += st * clamp(me.spd / 9, -1, 1) * 1.9 * dt;
    if (!mouse.recent) me.cy += Math.atan2(Math.sin(me.yaw - me.cy), Math.cos(me.yaw - me.cy)) * Math.min(1, dt * 3.5);
    me.vel.set(-Math.sin(me.yaw) * me.spd, 0, -Math.cos(me.yaw) * me.spd); me.pos.addScaledVector(me.vel, dt); me.pos.y = 0;
    const h = collide(city, me.pos, 1.7);
    if (h) { const into = Math.abs(Math.sin(me.yaw) * h.nx + Math.cos(me.yaw) * h.nz); if (Math.abs(me.spd) * into > 9) { gag('crash', 0.7); snd.play('boom', 0.5); fx.shake = 0.5; fx.burst(tmp.copy(me.pos).setY(0.8), '#ffcf8a', 24, 8, 0.2, 0.5); } me.spd *= 1 - into * 0.8; }
    // Wedged between a wall and a parked car: back to the middle of the road.
    me.jam = f && S.game !== 'epic' && Math.abs(me.spd) < 2 && Math.hypot(me.pos.x - (me.jamX || 0), me.pos.z - (me.jamZ || 0)) < 2.5 ? (me.jam || 0) + dt : 0; if (!me.jam) { me.jamX = me.pos.x; me.jamZ = me.pos.z; }
    if (me.jam > 1) { const w = guide.way?.pts, r = onRoad(me.pos, w?.at(-1)); me.jam = 0; me.spd = 0; me.pos.set(r.x, 0, r.z); me.yaw = me.cy = r.yaw; fx.ring(me.pos, 4, '#ffd66b', 0.6); snd.play('whoosh', 0.6); caption('Back on the road.', 1.6); }
    me.ram = (me.ram || 0) - dt;
    if (Math.abs(me.spd) > 9 && me.ram < 0) { const n = me.ult; area(me.pos, 2.6, Math.min(90, Math.abs(me.spd) * 2.4), () => [me.vel.x * 0.7, 7, me.vel.z * 0.7], 'ram'); if (me.ult !== n) { me.ram = 0.35; snd.play('hit'); fx.shake = 0.4; me.spd *= 0.86; } }
    if (c) { c.pos.copy(me.pos); c.yaw = me.yaw; }
    me.anim = c?.k === 'rath' ? ANIM.idle | (me.shootT > 0 ? ANIM.SHOOT : 0) : ANIM.car; return;
  }

  const dir = busy ? V() : moveDir(), grip = keys.has('ShiftLeft') || B?.run, sprint = grip || pad.run, slow = me.slowT > 0 ? 0.35 : 1;
  const top = (sprint ? 16 : 8.5) * (S.room.versus ? 1 : HEROES[pick].speed) * slow * mod.sp * (pad.size ? Math.min(1, pad.size * 1.3) : 1), flying = me.fly > 0;
  if (flying) {
    const p = clamp(me.pitch + 0.1, -1.2, 1.2), v = tmp.set(dir.x * 23, dir.lengthSq() ? Math.sin(p) * 23 * (keys.has('KeyS') || pad.y > 0.3 ? -1 : 1) : 0, dir.z * 23); if (keys.has('Space')) v.y += 12;
    me.vel.lerp(v, 1 - Math.exp(-5 * dt));
    dropLine();
  } else if (me.dash > 0) { me.vel.y = Math.max(me.vel.y - 6 * dt, -2); dropLine(); }
  else if (me.line) { if (!grip || swingStep(me.line, me.pos, me.vel, dir, dt)) dropLine(true); }
  else {
    const k = 1 - Math.exp(-(me.ground ? 11 : me.freeT > 0 ? 0.45 : 3.2) * dt); me.vel.x += (dir.x * top - me.vel.x) * k; me.vel.z += (dir.z * top - me.vel.z) * k;
    me.vel.y = Math.max(-55, me.vel.y - (me.vel.y < 0 ? 32 : 26) * mod.g * dt);
  }
  me.freeT -= dt; me.lineCd = (me.lineCd || 0) - dt;
  if (!busy && !me.ground && !me.line && !flying && grip && !me.slam && me.lineCd < 0 && me.vel.y < 5 && me.pos.y > groundAt(city, me.pos.x, me.pos.z, me.pos.y) + 2.5) {
    const f = dir.lengthSq() ? dir : V(-Math.sin(me.cy), 0, -Math.cos(me.cy)), a = findAnchor(city, me.pos, f, S.realm === 5); me.lineCd = 0.2;
    if (a) { me.line = hook(city, me.pos, a); me.jumps = 1; me.swings++; jobs.note('swing'); const h = Math.hypot(me.vel.x, me.vel.z), w = Math.max(h, 17); me.vel.x = f.x * w * 0.7 + me.vel.x * 0.3; me.vel.z = f.z * w * 0.7 + me.vel.z * 0.3; snd.play('whoosh', 0.55); me.lineEnd = V(a.x, a.y, a.z); if (a.sky) me.lineEnd.sub(me.pos).multiplyScalar(5).add(me.pos); send({ t: 'fx', k: 'line', o: me.pos.toArray(), d: me.lineEnd.toArray() }); }
  }
  const n = Math.max(1, Math.ceil(me.vel.length() * dt / 0.4)); let wall = null;
  for (let i = 0; i < n; i++) { me.pos.addScaledVector(me.vel, dt / n); wall = collide(city, me.pos, girth) || wall; }
  if (wall && me.line) { me.vel.x += wall.nx * 7; me.vel.z += wall.nz * 7; if (me.line.t > 0.25) dropLine(true); }
  const climbing = wall && !me.line && dir.x * -wall.nx + dir.z * -wall.nz > 0.35 && (keys.has('Space') || B?.run) && !flying;
  if (climbing) { me.vel.y = 15 * slow; me.jumps = 1; me.climbT = 0.12; } else if (me.climbT > 0 && !wall) { me.vel.y = 8; me.climbT = 0; } // vault over the ledge
  me.climbT = (me.climbT || 0) - dt;
  me.pos.y = Math.min(me.pos.y, 150);
  const g = groundAt(city, me.pos.x, me.pos.z, me.pos.y);
  if (me.pos.y <= g && me.vel.y <= 0) {
    if (!me.ground && me.vel.y < -36 && !S.run) gag('bigfall', 0.6);
    if (!me.ground && me.vel.y < -24) { fx.ring(tmp.set(me.pos.x, g, me.pos.z), 3, '#d9c7a8'); fx.shake = 0.35; snd.play('hit', 0.7); }
    me.pos.y = g; me.vel.y = 0; me.ground = true; me.jumps = 0; me.freeT = 0; dropLine();
    if (me.slam) { me.slam = false; powers.slam(me.pos.clone(), null, true, heroColor(pick)); send({ t: 'fx', k: 'slam', o: me.pos.toArray() }); }
  } else if (me.pos.y > g + 0.12) me.ground = false;
  const hs = Math.hypot(me.vel.x, me.vel.z), aiming = me.shootT > 0 || me.castT > 0;
  const want = climbing ? Math.atan2(wall.nx, wall.nz) : aiming && me.cd.sword <= 0 ? me.cy : hs > 1 && dir.lengthSq() ? Math.atan2(-me.vel.x, -me.vel.z) : B ? me.cy : me.yaw;
  me.yaw += Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)) * (1 - Math.exp(-14 * dt));
  if (falls?.held) { me.vel.set(0, me.ground ? 0 : -4, 0); me.jumps = 2; }
  me.anim = (falls?.held ? ANIM.hold : flying ? ANIM.fly : climbing ? ANIM.climb : !me.ground ? ANIM.air : hs > 1 ? ANIM.run : ANIM.idle) | (me.shootT > 0 && me.model.swing > 0.4 ? ANIM.SHOOT : 0) | (me.castT > 0 ? ANIM.CAST : 0) | (me.line ? ANIM.LINE : 0);
  if (!busy && me.ground && !dir.lengthSq() && (keys.has('KeyZ') || keys.has('KeyX'))) {
    me.anim = keys.has('KeyZ') ? ANIM.mourn : ANIM.cheer; if (keys.has('KeyX')) { me.party = (me.party || 0) + dt; if (me.party > 3) { me.party = 0; gag(Math.random() < 0.5 ? 'cheer' : 'noparty'); } }
    if (keys.has('KeyZ')) { // tears, and a way back for a fallen friend
      if (Math.random() < dt * 5) { const s = Math.random() < 0.5 ? -0.05 : 0.05; me.model.head.getWorldPosition(tmp); fx.spark(tmp.x + Math.cos(me.yaw) * s - Math.sin(me.yaw) * 0.12, tmp.y, tmp.z - Math.sin(me.yaw) * s - Math.cos(me.yaw) * 0.12, 0, 0, 0, '#bfe4ff', 0.07, 0.9, 7); }
      const f = fallen(); me.care = f ? (me.care || 0) + dt : 0; if (f && me.care > 2) { me.care = 0; send({ t: 'revive', id: f.id }); }
    }
  } else me.care = 0;
  if (mod.size > 1 && me.ground && hs > 4 && (me.stomp = (me.stomp || 0) - dt) < 0) { me.stomp = 5 / hs; me.foot = -(me.foot || 1); const q = V(me.pos.x + Math.cos(me.yaw) * me.foot * 0.8, me.pos.y, me.pos.z - Math.sin(me.yaw) * me.foot * 0.8); fx.ring(q, 3.2, '#d9c7a8', 0.45); snd.play('stone', 0.35); if (!calm) fx.shake = Math.max(fx.shake, 0.3); area(q, 1.1, 24, o => [(o.x - q.x) * 3, 8, (o.z - q.z) * 3]); } // giants do not need to aim
  if (sprint && me.ground && hs > 12 && Math.random() < 0.5) fx.spark(me.pos.x, me.pos.y + 0.1, me.pos.z, 0, 0.8, 0, heroColor(pick), 0.2, 0.4);
  me.histT = (me.histT || 0) - dt; if (me.histT <= 0) { me.histT = 0.25; me.hist.push(me.pos.clone()); if (me.hist.length > 12) me.hist.shift(); }
}

const fallen = () => !space?.on && [...people.values()].find(p => p.id !== id && p.pos && p.hp <= 0 && p.pos.distanceTo(me.pos) < 3.5 && (!S.room.versus || p.crew === S.crew));
// Anybody standing between the lens and your hero steps out of the picture, so a crowd never hides you.
function veil() {
  const e = camera.position, ax = me.pos.x - e.x, az = me.pos.z - e.z, L = Math.hypot(ax, az) || 1, big_ = big() > 1; for (const m of mobs.values()) {
    const x = m.pos.x - e.x, z = m.pos.z - e.z, k = (x * ax + z * az) / (L * L), side = Math.abs(x * az - z * ax) / L, hid = !big_ && m.kind !== 'warden' && Math.abs(m.pos.y - me.pos.y) < 2 && k > -0.4 && k < (m.veiled ? 0.86 : 0.74) && side < (m.veiled ? 1.5 : 1.15); if (hid) m.root.visible = false; else if (m.veiled) m.root.visible = true; m.veiled = hid;
  }
}
function stepCamera(dt) {
  if (story.camera(camera, dt, t)) return;
  if (falls?.held) { // the catch: a slow turn around both of them
    falls.turn = (falls.turn || 0) + dt; const a = me.yaw + 1.1 + falls.turn * 0.5, eye = tmp.copy(me.pos).setY(me.pos.y + 1.4), dir = tmp2.set(Math.sin(a), 0.08, Math.cos(a)).normalize(); camera.position.copy(eye).addScaledVector(dir, Math.max(1, Math.min(2.7, rayCity(city, eye, dir, 3) - 0.3))); camera.lookAt(eye); camera.fov += (42 - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); return;
  }
  const G = big(), car = me.car >= 0, form = me.model.form?.kind, dist = (G > 1 ? 0.92 * G : 1) * (car ? 8.5 : form === 'leviathan' ? 15 : form === 'bear' ? 8.5 : me.fly > 0 ? 6 : pair.move ? 7.4 : me.line || me.freeT > 0 ? 6.4 : pair.held ? 5 : 4.4), side = (car ? 0 : camera.aspect < 1 ? 0.4 : 0.75) * Math.sqrt(G), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
  const piv = tmp.set(me.pos.x + Math.cos(me.cy) * side, me.pos.y + (car ? 2.3 : 1.75 * G), me.pos.z - Math.sin(me.cy) * side);
  const back = tmp2.set(Math.sin(me.cy) * cp, -sp, Math.cos(me.cy) * cp);
  let d = Math.max(0.5, Math.min(dist, rayCity(city, piv, back, dist + 0.3) - 0.3));
  me.cd3 = me.cd3 === undefined || d < me.cd3 ? d : me.cd3 + (d - me.cd3) * Math.min(1, dt * 6);
  camera.position.copy(piv).addScaledVector(back, me.cd3); camera.position.y = Math.max(0.25, camera.position.y);
  camera.rotation.set(me.pitch, me.cy, 0, 'YXZ');
  const sh = calm ? 0 : fx.shake ** 2; camera.rotation.x += (Math.random() - 0.5) * 0.05 * sh; me.roll = (me.roll || 0) + ((me.line && !calm ? clamp((me.vel.x * Math.cos(me.cy) - me.vel.z * Math.sin(me.cy)) * -0.012, -0.2, 0.2) : 0) - (me.roll || 0)) * Math.min(1, dt * 4); camera.rotation.z = me.roll + (Math.random() - 0.5) * 0.06 * sh;
  const fov = (camera.aspect < 1 ? 80 : 68) + clamp((Math.hypot(me.vel.x, me.vel.z) - 9) * 0.7, 0, me.line || me.freeT > 0 ? 24 : 16); camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix();
}

// ---------- Network ----------
// Where matches run: empty is the server that sent this page, a wss:// address is another one, 'none' is this browser.
const SERVER = document.querySelector('meta[name=game-server]')?.content || '', ALONE = SERVER === 'none';
let joinN = 0; // which attempt to join is the current one
function join(mode, extra, back) { // back: the code of a match to return to after a lost connection
  if (S.film) return; if (ALONE) mode = 'solo'; if (!extra || extra.game) { S.run = null; world.loom(275); }
  const code = back || $('#code').value.trim();
  if (mode === 'join' && code.length !== 5) { $('#msg').textContent = 'Type the 5-letter code your friend sent you.'; $('#code').focus(); return; }
  snd.start(); snd.play('ui'); store.set('name', $('#name').value); store.set('hero', pick);
  $('#msg').textContent = back ? 'The connection dropped. Going back in...' : 'Entering the city...'; if (touch) fullscreen();
  const solo = mode === 'solo', until = Date.now() + 90000, mine = joinN = Math.random(); if (!solo) setTimeout(() => { if (joinN === mine && ws && !S.playing) Waiting.show('Waking the game server. This can take a minute.', () => { joinN = 0; const s = ws; ws = null; s?.close(); $('#msg').textContent = ''; }); }, 3000);
  const dial = () => {
    const old = ws; ws = null; old?.close();
    const sock = ws = ALONE || (SERVER && solo) ? new LocalSocket() : new WebSocket(SERVER || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play');
    sock.onopen = () => send({ t: 'join', mode, code, name: $('#name').value, hero: pick, crew: S.crew, versus: $('[name=rule]:checked').value === 'versus', traitor: $('[name=rule]:checked').value === 'traitor', quest: mode === 'create' && $('[name=rule]:checked').value === 'missions' ? rank.next : undefined, purse: town.purse, ...crush(), realm: +$('#realm').value, ...extra });
    sock.onmessage = e => { if (sock === ws) on(JSON.parse(e.data)); };
    sock.onclose = () => {
      if (sock !== ws) return;
      if (S.playing) { const r = S.room; leave(); if (r.kind === 'solo') $('#msg').textContent = 'The match stopped. Start again when you are ready.'; else join(r.kind === 'friends' ? 'join' : 'world', { back: true, game: r.game, versus: r.versus, traitor: r.traitor, realm: r.realm, quest: r.quest !== undefined ? quest.n : undefined }, r.code); return; }
      if (!solo && Date.now() < until) { $('#msg').textContent = 'Waking the game server. It sleeps when nobody plays, so this can take a minute.'; setTimeout(() => { if (sock === ws) dial(); }, 2500); return; }
      ws = null; if (Waiting.on) Waiting.hide(); $('#msg').textContent = 'The game server is not answering. Try again in a minute, or play solo.';
    };
  }; dial();
}
// A sleeping server starts to wake as soon as somebody opens the page.
if (SERVER.startsWith('wss://')) fetch(SERVER.replace(/^wss/, 'https').replace(/\/play$/, '/health'), { mode: 'no-cors' }).catch(() => { });
function leave() {
  quest.clear(); guide.off(); S.back = null; { const k = S.game && S.best; if (k && +store.get('best.' + k[0], 0) > k[1]) rank.xp(60); }
  S.run = null; if (S.game) { arcade.stop(); $('#realmcard').classList.remove('go'); space?.exit(scene); scenePass.scene = scene; S.game = ''; S.g = null; resize(); $('#pad .swing').lastChild.textContent = 'Swing'; $('#lock').hidden = true; } if (cinema.on) { cinema.end(false); S.film = false; } clearRun(); me.line = null; for (const m of ropes.values()) m.removeFromParent(); ropes.clear(); $('#camspot').append($('#cam')); drawHome(); for (const o of bubbles.splice(0)) o.b.remove(); drawModes();
  town.clear(); story.end(); story.dropMemorial(); S.phone = false; $('#phone').hidden = true; $('#log').replaceChildren(); $('#feed').replaceChildren(); capT = 0; $('#caption').classList.remove('on');
  const s = ws; ws = null; s?.close(); voice?.close(); voice = null;
  for (const p of people.values()) if (p.id !== id) { p.model?.dispose(); space?.drop(p); } for (const m of mobs.values()) m.dispose();
  for (const c of cars.values()) c.mesh.removeFromParent(); cars.clear(); people.clear(); mobs.clear(); S.playing = S.dead = S.menu = false; S.rift = null; $('#dead').hidden = true; me.car = -1; me.seat = 0; snd.duck(false); mouse.fire = false; keys.clear();
  document.exitPointerLock?.(); $('#hud').hidden = $('#menu').hidden = true; $('#lobby').hidden = false; $('#msg').textContent = ''; $('#nums').replaceChildren(); showHero();
}
function syncCars(list) {
  for (const c of list) {
    let o = cars.get(c.id); if (!o) { o = { id: c.id, pos: V(), k: c.k, mesh: c.k === 'rath' ? arcade.battle().rath(c.id) : carMesh(c.c) }; cars.set(c.id, o); scene.add(o.mesh); }
    o.driver = c.driver; o.riders = c.riders || []; if (c.driver !== id || me.car !== c.id) { o.pos.set(c.x, 0, c.z); o.yaw = c.yaw; }
    const sit = o.riders.indexOf(id) + 1; if (sit) { if (me.car !== c.id) { snd.play('whoosh', 0.6); jobs.note('car'); caption(touch ? 'Hold the target to shoot' : 'Click to shoot. G to get off', 3); } me.car = c.id; me.seat = sit; continue; }
    if (c.driver === id && me.car === c.id && me.seat) { me.seat = 0; me.spd = 0; me.pos.set(o.pos.x, 0, o.pos.z); me.yaw = me.cy = o.yaw; caption('Nobody is driving. You are driving!', 3); }
    if (c.driver !== id && me.car === c.id) { me.car = -1; me.seat = 0; }
    if (c.driver === id && me.car !== c.id) { me.seat = 0; me.car = c.id; me.pos.set(c.x, 0, c.z); me.yaw = c.yaw; me.spd = 0; snd.play('whoosh', 0.6); jobs.note('car'); }
  }
}
const SNAPS = { b: 'bomber', s: 'splitter', t: 'tiny', n: 'nurse', k: 'knight', e: 'eye', j: 'jumper', r: 'rival', h: 'husk', l: 'lancer', w: 'warden', a: 'ally', d: 'dart', g: 'gunship', m: 'mother', f: 'footman', q: 'quiver', c: 'cavalry', i: 'ivory', p: 'palisade', u: 'upright', o: 'overlord' };
const SHIPS = ['dart', 'gunship', 'mother'];
// Star Battle, City War and Universe Jump: the same room and the same friends, other rules.
function startGame(k) {
  S.g = null; me.guard = false; if (k === 'stars') { space ||= new Space({ renderer, camera, me, S, people, mobs, keys, mouse, pad, snd, send, hit, caption, number, cross: () => cross(), streak, fx, bodycam, small, calm, id: () => id, hero: () => pick, touch: () => touch }); guide.off(); space.enter(0); scenePass.scene = space.scene; me.ground = true; $('#pad .swing').lastChild.textContent = 'Boost'; }
  arcade.start(k); buildPowers(); resize();
}
const gameMark = () => { if (S.game !== 'stars') return arcade.target(); return space.goal(); };
// Everything that counts towards your level, whichever mode it happens in.
function tally(m) {
  if (m.t === 'mdie' && m.by === id) { const o = mobs.get(m.id); rank.s.kill = (rank.s.kill || 0) + 1; if (o?.cut) rank.count('sword'); if (o?.high) rank.count('air'); rank.xp({ warden: 25, rival: 25, mother: 40, copycat: 25, gunship: 6 }[m.k] || 2); rank.check(); quest.chained(); }
  else if (m.t === 'task' && m.s === 'won') { rank.count('task'); rank.xp(40); } else if (m.t === 'clear') rank.xp(25); else if (m.t === 'cash' && m.n >= 200) rank.count('rich', m.n, true); else if (m.t === 'mom' && m.s === 'in' && m.id === id) rank.count('mom'); else if (m.t === 'quip' && m.k === 'join' && m.by === id) rank.count('pal'); else if (m.t === 'win' && m.crew === S.crew) { rank.count('versus'); rank.xp(100); } else if (m.t === 'bout' && m.s === 'won') rank.xp(60);
}
function on(m) {
  tally(m); if (quest.hear(m)) return; if (town.hear(m)) return;
  if (S.game) { const h = arcade.hear(m); if (h === 'gone') { const o = mobs.get(m.id); mobs.delete(m.id); if (m.by === id) { streak(); if (o?.cut) jobs.note('sword'); if (o?.high) jobs.note('air'); pair.killed(); } } if (h) return; }
  switch (m.t) {
    case 'nojoin': { const s = ws; ws = null; s.close(); $('#msg').textContent = m.why; return; }
    case 'welcome': {
      if (Waiting.on) Waiting.hide();
      id = m.id; S.room = m; S.playing = true; S.streak = 0; S.rift = m.rift; me.pos.set(...m.at); me.vel.set(0, 0, 0); me.ult = 0; me.fly = 0; me.slam = false; me.hist = []; me.cd = { q: 0, e: 0, gun: 0, sword: 0 }; me.pitch = -0.08; me.cy = me.yaw = 0; S.realm = m.realm; world.setRealm(m.realm); S.wave = m.wave; S.game = m.game || ''; if (m.quest !== undefined) quest.enter(m.quest); else if (!S.game) story.enter(); S.best = S.game && [S.game, +store.get('best.' + S.game, 0) || 0]; if (S.game) { rank.s.games = { ...rank.s.games, [S.game]: 1 }; rank.check(); } me.max = me.hp = m.max || HEROES[pick].hp * LIFE; S.bout = null; town.enter(m);
      S.gagT = 35; S.idle = 0; voice = new Voice(send, pick, $('#change').checked, { loud: +$('#pals').value, lost: k => note(`Voice cannot reach ${people.get(k)?.name || 'a friend'}. One of you is on a network that blocks calls. Try other Wi-Fi or mobile data.`) }); syncCars(m.cars); $('#lobby').hidden = true; $('#phone').hidden = true; S.phone = false; $('#hud').append($('#cam')); $('#hud').hidden = false; document.documentElement.style.setProperty('--hero', heroColor(pick)); buildPowers();
      $('#mcode').textContent = m.kind === 'solo' ? '(solo)' : m.code; $('#invite-row').hidden = m.kind === 'solo'; $('#switch').hidden = m.kind === 'solo' || !!S.game || (m.versus && m.kind === 'world');
      if (S.game) startGame(S.game); else if (S.run) { story.end(); beginRun(); } else if (!quest.on) welcome(m); if (m.kind === 'friends') note('City code ' + m.code + (touch ? (m.kind === 'friends' && $('#code').value.trim().toUpperCase() !== m.code ? '. Tap Invite to send it.' : '.') : '. Press Tab to copy the invite link.')); if (S.game || (!S.run && !quest.on)) note(touch ? 'The menu shows what every button does.' : 'Tab shows all controls.');
      lock(); return;
    }
    case 'roster': {
      for (const r of m.list) {
        let p = people.get(r.id); if (!p) people.set(r.id, p = { id: r.id, tgt: V(), hp: 1 });
        if (r.id === id) { p.model = me.model; if (S.crew !== r.crew) { S.crew = r.crew; crewUI(); } }
        else if (!p.model) { p.model = new Hero(r.hero, r); scene.add(p.model.root); } else if (p.crew !== r.crew) p.model.setTag(r.name, r.crew);
        if (r.id !== id && r.fit && String(r.fit) !== String(p.fit)) p.model.setFit(r.fit);
        Object.assign(p, r);
      }
      voice?.sync(m.list.map(r => r.id), id); drawPeople(); return;
    }
    case 'snap': {
      for (const a of m.p) {
        const p = people.get(a[0]); if (!p) continue; p.hp = a[7];
        if (a[0] === id) { me.hp = a[7]; me.guard = me.model.shield.visible = !!a[9]; continue; }
        if (!p.pos) p.pos = V(a[1], a[2], a[3]); p.tgt.set(a[1], a[2], a[3]); if (p.pos.distanceTo(p.tgt) > (space?.on ? 70 : 12)) p.pos.copy(p.tgt);
        p.tyaw = a[4]; p.pitch = a[5]; p.anim = a[6]; p.car = a[8]; p.guard = p.model.shield.visible = !!a[9]; p.arms = a[10] || null;
      }
      const seen = new Set(); S.boss = null;
      for (const a of m.m) {
        seen.add(a[0]); let o = mobs.get(a[0]);
        if (!o) { const kind = SNAPS[a[1]], ship = SHIPS.includes(kind); if (ship && !space?.on) continue; o = S.game === 'epic' ? arcade.epic.fighter(kind) : a[11] === 3 ? Object.assign(new Mob('husk'), { kind: 'ally' }) : a[9] ? new Rival(a[9]) : ship ? new FoeShip(kind) : new Mob(kind); if (a[9] && S.run?.type === 'two') o.m.dim(); o.id = a[0]; o.tgt = V(a[2], a[3], a[4]); o.pos.copy(o.tgt); (ship ? space.scene : scene).add(o.root); mobs.set(a[0], o); if (ship) { o.yaw = a[5]; fx.burst(o.pos, '#ff8a4a', 26, 24, 1.4, 0.7); } else if (S.game !== 'epic') fx.burst(tmp.copy(o.pos).setY(1.2), kind === 'ally' ? '#4fd0ff' : '#ff6a3a', 18, 6, 0.4, 0.5); }
        o.tgt.set(a[2], a[3], a[4]); o.tyaw = a[5]; o.hp = a[6]; o.max = a[7]; o.slow = a[8]; o.tpitch = a[10]; o.sur = a[11] || 0; if (o.kind === 'warden' || o.kind === 'rival' || o.kind === 'mother' || o.kind === 'overlord') S.boss = o; if (o.kind === 'rival' && !o.called) { o.called = true; roundCall(); }
      }
      for (const [k, o] of mobs) if (!seen.has(k)) { o.dispose(); mobs.delete(k); }
      S.c = m.c; S.left = m.left; S.next = m.next; S.sc = m.sc; S.du = m.du; S.g = m.g; if (quest.on && m.q) quest.v = m.q; return;
    }
    case 'bye': { ropes.get(m.id)?.removeFromParent(); ropes.delete(m.id); const p = people.get(m.id); p?.model?.dispose(); if (p) space?.drop(p); people.delete(m.id); voice?.drop(m.id); return; }
    case 'wave': S.rift = m.rift; S.wave = m.n; S.waveT = t; if (m.realm !== S.realm) { S.realm = m.realm; if (!story.phase) world.setRealm(m.realm); realmCard(); } if (m.e >= 0) { const E = EVENTS[m.e]; snd.announce('wave'); caption(E.d, 5, E.n); } else caption(snd.announce(m.boss ? 'boss' : 'wave'), 4); return;
    case 'clear': S.rift = null; caption(snd.announce('clear'), 3.5); if (S.run) { const c = (S.run.type === 'two' ? SEASON2 : CHAPTERS)[S.run.i]; if (c.waves && ++S.run.done >= c.waves) finishRun(); } else story.waveCleared(m.n); return;
    case 'cupwin': snd.call(S.bout?.[1] ? 'winner' : 'flawless', true); finishRun(); return;
    case 'rwarn': { const o = mobs.get(m.id), h = HEROES[m.hero]; if (!o) return; o.castT = 1.5; comic.cutin(m.hero, h.r.n); fx.warn(V(...m.at), 10, 1.5); snd.as(m.hero, h.bark.r); bubble(m.id, h.bark.r); snd.play('ult', 0.6); return; }
    case 'rult': { const o = mobs.get(m.id); if (!o) return; const k = KIT[m.hero].r, p = V(...m.at), at = ['whitenight', 'upheaval', 'stasis', 'maelstrom', 'furnace', 'landfall'].includes(k) ? p : o.pos.clone(); powers[k](at, V(p.x - o.pos.x, 0, p.z - o.pos.z).normalize(), false, heroColor(m.hero)); if (k === 'leviathan') o.m.fold('leviathan', 2.8); fx.boom(p, 8, heroColor(m.hero)); fx.shake = 1; return; }
    case 'revive': { const p = people.get(m.id), b = people.get(m.by); feed(`${b?.name ?? 'A friend'} brought ${p?.name ?? 'someone'} back`); fx.ring(V(...m.at), 4, '#fff1cf', 0.9); fx.burst(V(...m.at), '#fff1cf', 50, 5, 0.3, 1.2, -2); snd.play('chime', hear(V(...m.at))); if (m.id === id) { S.dead = false; $('#dead').hidden = true; caption('You are not alone.', 2.5); lock(); } return; }
    case 'win': realmCard(m.crew === S.crew ? 'Victory' : 'Defeat', CREWS[m.crew].name + ' wins'); if (m.crew !== S.crew) snd.call('lose', true); caption(m.crew === S.crew ? snd.announce('win') || 'That was yours!' : 'Next one is yours. New city in five seconds.', 5); return;
    case 'duel': if (m.s === 'start') { S.rift = null; if (m.realm !== S.realm) { S.realm = m.realm; world.setRealm(m.realm); } realmCard('First to ' + m.goal, 'Fight!'); snd.play('horn', 0.6); snd.call('ready', true); snd.call('fight'); caption('Same health for everyone. Attacking ends your shield.', 4); } else caption('Your rival left. The city keeps you busy until the next one.', 4); return;
    case 'bout': { S.bout = m.b; const h = S.boss?.hero || S.run?.i !== undefined && ladder()[S.run.i]; if (m.s === 'up') realmCard('Round to you', m.b[0] + ' : ' + m.b[1]); else if (m.s === 'down') realmCard('Round to ' + (S.run?.type === 'two' ? other() : HEROES[h]?.name || 'your rival'), m.b[0] + ' : ' + m.b[1]); else if (m.s === 'lost') { realmCard('Two rounds lost', 'Rematch'); S.bout = [0, 0]; snd.call('lose', true); } else if (m.s === 'go') { roundCall(m.b); caption('Full health, both of you. Fight!', 2.5); } return; }
    case 'mhit': {
      const o = mobs.get(m.id); if (!o) return; o.flash = 0.07; const p = tmp.copy(o.pos); p.y += o.h * 0.6; fx.burst(p, '#ffb27a', 5, 5, 0.2, 0.3); if (o.kind === 'rival') snd.human(o.hero, 'hurt', hear(p) * 0.75, 'rival');
      if (m.by === id) { snd.play('hit', 0.6); number(p, m.d); cross(); } return;
    }
    case 'mdie': {
      const o = mobs.get(m.id), p = V(...m.p), big = m.k === 'warden'; p.y += big ? 4 : 1.2; fx.burst(p, { lancer: '#c8f04a', ally: '#4fd0ff', bomber: '#ffc21a', splitter: '#c66bff', nurse: '#4dff9a', knight: '#6fb4ff', jumper: '#2affc8' }[m.k] || '#ff6a3a', big ? 250 : 34, big ? 20 : 9, big ? 0.8 : 0.35, big ? 2 : 0.7); if (big) { fx.boom(p, 14, '#ff6a3a'); fx.shake = 1.3; if (!S.game) caption(snd.announce('bossdown', 5) || '', 4); }
      for (let i = 0; i < (big ? 24 : 5); i++) { const v = V((Math.random() - 0.5) * 12, 4 + Math.random() * 7, (Math.random() - 0.5) * 12), q = p.clone(), s = (big ? 0.5 : 0.17) * (0.5 + Math.random()); fx.mesh('rock', fx.stone, 1.4, (n, k, dt) => { v.y -= 24 * dt; q.addScaledVector(v, dt); if (q.y < s) { q.y = s; v.multiplyScalar(0.5); v.y = Math.abs(v.y); } n.position.copy(q); n.rotation.x += v.z * dt; n.rotation.z += v.x * dt; n.scale.setScalar(Math.max(0.001, s * Math.min(1, (1 - k) * 4))); }, true); }
      snd.play(big ? 'boom' : 'shatter', hear(p)); if (o?.kind === 'rival') snd.human(o.hero, 'down', hear(p), 'rival'); o?.dispose(); mobs.delete(m.id); if (m.by === id) { streak(); if (o?.cut) jobs.note('sword'); if (o?.high) jobs.note('air'); pair.killed(); } return;
    }
    case 'swing': { const o = mobs.get(m.id); if (o) { o.act = 0; if (o.kind === 'rival') snd.human(o.hero, 'swing', hear(o.pos) * 0.75, 'rival'); } return; }
    case 'shot': {
      const o = mobs.get(m.id); if (!o) return; if (o.kind === 'rival') o.shotT = 0; else o.act = 0; const a = o.pos.clone(), b = V(...m.to); a.y += 1.6; if (o.kind === 'ally') { snd.play('shot', hear(a) * 0.12); const c = '#4fd0ff', d = b.clone().sub(a).normalize(); a.y -= 0.35; fx.mesh('cyl', glowMat(col(c, 2.6)), Math.max(0.05, m.fly), (n, k) => { n.position.lerpVectors(a, b, k); n.quaternion.setFromUnitVectors(UP, d); n.scale.set(0.045, 1.5, 0.045); }); fx.after(m.fly, () => fx.burst(b, c, 6, 4, 0.18, 0.25)); return; } snd.play('whoosh', hear(a) * (S.game === 'war' ? 0.16 : 0.35));
      fx.mesh('ball', new THREE.MeshBasicMaterial({ color: col('#c8f04a', 2.4) }), m.fly, (n, k) => { n.position.lerpVectors(a, b, k); n.scale.set(0.2, 0.2, 0.2); fx.spark(n.position.x, n.position.y, n.position.z, 0, 0, 0, '#c8f04a', 0.3, 0.25); }); fx.after(m.fly, () => fx.burst(b, '#c8f04a', 12, 5, 0.25, 0.35)); return;
    }
    case 'slam': { const o = mobs.get(m.id), p = V(...m.at); if (o) o.act = 0; if (!S.metBoss && !S.game) { S.metBoss = true; gag('boss'); } snd.human('villain', 'laugh', Math.max(0.5, hear(p))); fx.warn(p, m.r, m.fly); snd.play('horn', hear(p) * 0.4); fx.after(m.fly, () => { fx.boom(p, 6, '#ff4a22'); fx.ring(p, m.r + 2, '#ff8a4a'); snd.play('boom', hear(p)); fx.shake = Math.max(fx.shake, hear(p)); for (let i = 0; i < 10; i++) fx.spike(p.clone().add(V((Math.random() - 0.5) * 10, 0, (Math.random() - 0.5) * 10)), 1.5 + Math.random() * 1.5, 0.6); }); return; }
    case 'hurt': if (m.id === id) { if (S.room.versus || S.run?.type === 'cup') me.ult = Math.min(100, me.ult + m.d / me.max * 40); snd.play('hurt'); if (!space?.on) snd.human(pick, 'hurt'); S.hurt = 1; fx.shake = Math.max(fx.shake, 0.4); if (me.hp - m.d < me.max * 0.25 && me.hp - m.d > 0) { const l = snd.announce('low', 14); if (l) caption(l, 2); } } else { const p = people.get(m.id); if (p?.pos) { fx.burst(tmp.copy(p.pos).setY(p.pos.y + 1.2), '#ff8a6a', 8, 4, 0.2, 0.3); snd.human(p.hero, 'hurt', hear(p.pos) * 0.7, m.id); if (m.by === id) { number(tmp, m.d); cross(); snd.play('hit', 0.6); } } } return;
    case 'down': feed(`${people.get(m.id)?.name ?? 'Someone'} was taken down by ${m.by}`); if (space?.on) { const q = m.id === id ? me.pos : people.get(m.id)?.pos; if (q) space.blast(q.clone(), 'dart'); } if (m.id === id) { S.dead = true; S.streak = 0; me.car = -1; me.seat = 0; me.fly = 0; me.slam = false; $('#dead').hidden = false; snd.human(pick, 'down'); caption(snd.announce('down'), 3); if (S.run?.type === 'cup') { const h = ladder()[S.run.i]; bubble([...mobs.keys()][0], RIVALS[h][2]); } setTimeout(() => S.dead && gag('death', 0.75), 1500); setTimeout(() => { if (S.dead) $('#again').focus(); }, 300); } else { const p = people.get(m.id); if (p?.pos) { fx.boom(p.pos.clone(), 2.5, '#ff6a4a'); if (!space?.on) snd.human(p.hero, 'down', hear(p.pos), m.id); } if (m.by === people.get(id)?.name) streak(); } return;
    case 'spawn': if (m.y !== undefined) { me.cy = me.yaw = m.y; me.pitch = -0.08; } if (m.fresh) { me.ult = 0; me.car = -1; me.seat = 0; me.cd = { q: 0, e: 0, gun: 0, sword: 0 }; me.line = null; me.fly = 0; people.get(id).kills = 0; } me.pos.set(...m.at); me.vel.set(0, 0, 0); if (space?.on) space.home(m.at); me.hist = []; S.dead = false; $('#dead').hidden = true; if (S.run?.type === 'cup' || S.run?.type === 'two') me.pos.set(0, 0, 30); lock(); return;
    case 'push': me.vel.x += m.k[0] || 0; me.vel.y += m.k[1] || 0; me.vel.z += m.k[2] || 0; me.ground = false; return;
    case 'cars': syncCars(m.cars); return;
    case 'road': { const [a, b] = ROAD[m.n % ROAD.length], say_ = (k, s) => { const p = people.get(k); if (!p || !S.playing) return; bubble(k, s); if (k === id || (p.pos && hear(p.pos) > 0.5)) snd.as(p.hero, s); }; say_(m.a, a); setTimeout(() => say_(m.b, b), 2300); return; }
    case 'note': feed(m.s); return;
    case 'chat': { const p = el('p'), b = el('b', m.name + (m.only ? ' (crew)' : '') + ': '); b.style.color = CREWS[m.crew].color; p.append(b, m.s); say(p); bubble(m.id, m.s); const h = people.get(m.id)?.hero; if (h) snd.as(h, m.s); return; }
    case 'sig': voice?.signal(m.from, m.d); return;
    case 'fx': {
      const p = people.get(m.id); if (!p?.model) return; const o = m.o && V(...m.o), d = m.d && V(...m.d);
      if (m.k === 'shot' && o && d) { fx.beam(o, d, heroColor(p.hero)); snd.play('shot', hear(o) * 0.5); }
      else if (m.k === 'line') { if (d) p.line = d; }
      else if (m.k === 'slash') { p.model.slash(); if (p.pos) { snd.play('slash', hear(p.pos) * 0.6); snd.human(p.hero, 'swing', hear(p.pos) * 0.7, m.id); } }
      else if (Object.hasOwn(powers, m.k) && o) {
        powers[m.k](o, d || V(0, 0, -1), false, heroColor(p.hero)); if (m.k === 'afterimage') p.model.slash(); const fo = { foldbear: ['bear', 0.9], foldheron: ['heron', 4], leviathan: ['leviathan', 2.8] }[m.k]; if (fo) p.model.fold(...fo);
        if (KIT[p.hero].r === m.k && hear(o) > 0.2) snd.bark(p.hero, HEROES[p.hero].bark.r);
        if (m.k === 'stasis' && S.room.versus && p.crew !== S.crew && o.distanceTo(me.pos) < 18) me.slowT = 1.8;
      }
    }
  }
}
function streak() { S.streak = t - S.streakT < 6 ? S.streak + 1 : 1; S.streakT = t; const k = { 3: 'streak3', 6: 'streak6', 10: 'streak10' }[S.streak]; rank.count('streak', S.streak, true); if (k) caption(snd.announce(k), 1.8); if (S.streak === 7) gag('streak'); }

// ---------- Interface ----------
let capT = 0, mt = 0;
function realmCard(small_ = 'You have crossed into', name = REALMS[S.realm]) { const c = $('#realmcard'); c.replaceChildren(el('small', small_), el('b', name)); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); snd.play('ult', 0.5); }
function caption(s, sec, who) { if (!s) return; $('#caption').replaceChildren(...(who ? [el('small', who)] : []), s); $('#caption').classList.add('on'); capT = sec; }
function fade(node, box, max, ms) { box.append(node); while (box.children.length > max) box.firstChild.remove(); setTimeout(() => node.remove(), ms); }
const feed = s => fade(el('div', s), $('#feed'), 5, 6000), say = p => fade(p, $('#log'), 7, 16000), note = s => say(el('p', s));
function number(p, n) { const v = p.clone().project(camera); if (v.z > 1 || $('#nums').children.length > 40) return; const b = el('b', n, n >= 40 || n === 19 ? 'crit' : ''); b.style.left = (v.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * 40 + 'px'; b.style.top = (1 - v.y) / 2 * innerHeight + 'px'; $('#nums').append(b); b.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-46px)', opacity: 0 }], { duration: 750, easing: 'ease-out' }).onfinish = () => b.remove(); }
// Friends who are speaking: their names light up and the game gets quieter.
let palT = 0;
function pals(dt) { if ((palT -= dt) > 0) return; palT = 0.12; const on = voice?.talking() || []; snd.duck(on.length); const s = on.join(), box = $('#talkers'); if (box.dataset.s !== s) { box.dataset.s = s; box.replaceChildren(...on.slice(0, 4).map(k => el('span', people.get(k)?.name || 'Friend'))); } }
let crossT = 0; const cross = () => { crossT = 0.1; };
const kit = k => (space?.on ? SHIPKIT[k] : { n: HEROES[pick][k].n, cd: HEROES[pick][k].cd, icon: KIT[pick][k] });
function buildPowers() { $('#powers').replaceChildren(...['q', 'e', 'r'].map(k => { const d = el('div', undefined, 'pw ' + k); d.append(el('u'), icon(kit(k).icon), el('b', k.toUpperCase()), el('em', kit(k).n)); return d; })); }
const mapImg = (() => { const c = el('canvas'); c.width = c.height = 1000; const x = c.getContext('2d'), s = 2; x.translate(500, 500); x.fillStyle = '#24434a'; x.fillRect(-HALF * s - 16, -HALF * s - 16, HALF * 2 * s + 32, HALF * 2 * s + 32); x.fillStyle = '#4c6b45'; for (const p of city.parks) x.fillRect((p.x - p.s) * s, (p.z - p.s) * s, p.s * 2 * s, p.s * 2 * s); x.fillStyle = '#0d2127'; for (const b of city.buildings) x.fillRect((b.x - b.hx) * s, (b.z - b.hz) * s, b.hx * 2 * s, b.hz * 2 * s); return c; })();
function drawMap() {
  if (space?.on) { space.radar($('#map').getContext('2d'), t); return; }
  const x = $('#map').getContext('2d'), k = 0.95; x.save(); x.fillStyle = '#0a1a20'; x.fillRect(0, 0, 190, 190); x.translate(95, 95); x.rotate(me.cy); x.scale(k, k); x.translate(-me.pos.x, -me.pos.z); x.drawImage(S.game === 'epic' ? arcade.epic.map || mapImg : mapImg, -250, -250, 500, 500);
  const dot = (p, c, r) => { x.fillStyle = c; x.beginPath(); x.arc(p.x, p.z, r, 0, 7); x.fill(); };
  for (const c of cars.values()) if (!c.driver) dot(c.pos, '#6f8e93', 1.6); if (S.game) arcade.map(dot, x); if (quest.on) quest.map(dot); else town.map(dot); for (const m of mobs.values()) dot(m.pos, m.kind === 'ally' ? '#4fd0ff' : '#ff5d3c', m.kind === 'warden' || m.kind === 'overlord' ? 7 : m.kind === 'ivory' ? 5 : 3); for (const p of people.values()) if (p.id !== id && p.pos) dot(p.pos, CREWS[p.crew].color, 4);
  if (S.rift) { x.strokeStyle = '#ffb02e'; x.lineWidth = 2; x.beginPath(); x.arc(S.rift.x, S.rift.z, 8 + Math.sin(t * 5) * 2, 0, 7); x.stroke(); }
  x.restore(); x.fillStyle = '#f1ead9'; x.beginPath(); x.moveTo(95, 87); x.lineTo(100, 101); x.lineTo(95, 98); x.lineTo(90, 101); x.fill();
}
const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
function hud(dt) {
  drawMap(); capT -= dt; if (capT < 0) $('#caption').classList.remove('on'); crossT -= dt; $('#cross').classList.toggle('hit', crossT > 0); $('#cross').hidden = me.car >= 0 && !me.seat; pals(dt); S.touch = touch; town.hud();
  put($('#hpn'), String(Math.max(0, me.hp))); const f = me.hp / me.max; $('#hp').classList.toggle('low', f < 0.3); $('#hp s').style.transform = `scaleX(${clamp(f, 0, 1)})`;
  S.hurt = Math.max(0, (S.hurt || 0) - dt * 2); $('#hurt').style.opacity = Math.max(S.hurt * 0.6, f < 0.3 ? 0.25 : 0);
  const pw = $('#powers').children; ['q', 'e', 'r'].forEach((k, i) => { const v = k === 'r' ? me.ult / 100 : 1 - me.cd[k] / kit(k).cd; pw[i].firstChild.style.transform = `scaleY(${v})`; pw[i].classList.toggle('off', v < 1); pw[i].classList.toggle('ready', k === 'r' && v >= 1); });
  if (me.ult >= 100 && !S.ultSaid) { S.ultSaid = true; const l = snd.announce('ult', 25); if (l) caption(l, 2); }
  put($('#where'), quest.on ? quest.where() : S.game ? arcade.where() : town.where(REALMS[world.realm])); put($('#goal'), quest.on ? quest.goal() : S.game ? arcade.goal() : runGoal() ? runGoal() : story.objective ? (touch ? story.objective.replace('Hold Z', 'Hold the button') : story.objective) : S.c ? town.goal() : S.left > 0 ? `Rift ${S.wave || ''}: ${S.left} left` : S.rift ? 'A rift is opening' : S.room.versus && [...people.values()].some(p => p.id !== id && p.crew !== S.crew) ? 'Find your rival' : S.next ? `Next rift in ${S.next}` : '');
  if (quest.on) { const n = quest.lives(), b = $('#score'), k = 'q' + n; if (b.dataset.k !== k) { b.dataset.k = k; b.replaceChildren(...Array.from({ length: n }, () => el('i', undefined, 'heart'))); if (n) b.setAttribute('aria-label', n + ' lives'); } } else if (!S.sc && !S.bout) { put($('#score'), ''); $('#score').dataset.k = ''; } if (quest.on) { } else if (S.sc) $('#score').replaceChildren(...S.sc.map((n, i) => { const b = el('span', CREWS[i].name + ' ' + n); b.style.color = CREWS[i].color; return b; }).filter((b, i) => S.sc[i] || [...people.values()].some(p => p.crew === i)), ...(S.du ? [el('small', 'First to ' + S.du)] : [])); else if (S.bout) $('#score').replaceChildren(el('span', 'You ' + S.bout[0]), el('span', (S.run?.type === 'two' ? other() : HEROES[ladder()[S.run?.i]]?.name || 'Rival') + ' ' + S.bout[1]), el('small', 'Best of three'));
  $('#boss').hidden = !S.boss; if (S.boss) put($('#boss b'), S.game === 'ink' ? 'The Copycat' : S.boss.kind === 'rival' ? (S.run?.type === 'two' ? other() : HEROES[S.boss.hero].name) : S.boss.kind === 'mother' ? 'Head Office' : S.boss.kind === 'overlord' ? arcade.epic.chief() : S.game ? 'Siege Warden' : 'The Warden'); if (S.boss) $('#boss s').style.transform = `scaleX(${clamp(S.boss.hp / S.boss.max, 0, 1)})`;
  $('#phonebtn').classList.toggle('new', !!story.unread); $('#phonebtn').hidden = S.room.kind !== 'solo' || !!S.game || quest.on; { const g = document.body.classList.contains('grief') ? 1 : S.dead ? 0.8 : f < 0.25 ? 0.4 : arcade.mod.gray; grade.uniforms.keep.value = S.game === 'ink' && !S.dead ? 1 : 0; grade.uniforms.sad.value += (g - grade.uniforms.sad.value) * Math.min(1, dt * 1.5); grade.uniforms.hurt.value = calm ? 0 : S.hurt; }
  if (touch) thumbHud(); else put($('#prompt'), fallen() ? 'Hold Z to bring them back' : town.yielder ? 'G to take them on' : town.shop ? 'B to shop at ' + town.shop.n : me.car >= 0 ? (me.seat ? 'G to get off' : 'G to get out') : nearCar() ? (rideWith(nearCar()) ? 'G to ride with ' + rideWith(nearCar()) : 'G to drive') : !me.ground && !me.line && me.swings < 8 && me.pos.y > 5 && S.game !== 'epic' ? 'Hold Shift to swing' : ''); put($('#mic'), (voice?.on ? 'Mic on' : 'Mic off') + (touch ? '' : ' (T)')); $('#mic').classList.toggle('on', !!voice?.on); $('#talk').hidden = S.room.kind === 'solo';
  { const L = $('#lock'), o = space?.on && !S.dead && space.lock; L.hidden = !o; if (o) { const v = tmp.copy(o.pos).project(camera), s = clamp(o.rad * innerHeight / (o.pos.distanceTo(camera.position) * 1.1), 22, innerHeight * 0.6); L.style.left = (v.x + 1) * 50 + '%'; L.style.top = (1 - v.y) * 50 + '%'; L.style.width = L.style.height = s + 'px'; L.style.margin = -s / 2 + 'px'; } }
  const least = touch ? (innerHeight > innerWidth ? 27 : 25) : 17, pin = (mk, T, up) => { if (T) { const d = up ? tmp2.copy(T).distanceTo(me.pos) : Math.hypot(T.x - me.pos.x, T.z - me.pos.z), v = tmp.set(T.x, T.y + 1, T.z).project(camera), behind = v.z > 1; mk.hidden = d < (up ? 4 : 22); let x = behind ? -v.x : v.x; const side = T.say ? (innerWidth < 600 ? 0.58 : 0.84) : 0.92; x = behind ? (Math.sign(x) || 1) * side : clamp(x, -side, side); mk.style.left = (x + 1) * 50 + '%'; mk.style.top = clamp((1 - (behind ? 0 : v.y)) * 50, least, 78) + '%'; put(mk, (T.say ? T.say + ', ' : '') + Math.round(d) + ' m' + (T.say ? ' away' : '')); } else mk.hidden = true; }, job = quest.on ? quest.target : !S.game && !story.target && town.target;
  pin($('#mark'), S.game ? (arcade.warp.busy ? null : gameMark()) : story.target || runTarget() || job || (S.rift && { x: S.rift.x, y: 11, z: S.rift.z }), S.game ? !['war', 'epic'].includes(S.game) : story.target || falls || lights.length || job); pin($('#mark2'), S.game || quest.on ? null : town.hidden || jobs.target, true);
}
// What the button at the bottom does depends on where you stand.
let ctx = '';
function thumbHud() {
  const near = me.car < 0 && nearCar(), s = /Hold Z/.test(story.objective || '') ? 'Hold to mourn' : fallen() ? 'Hold to bring them back' : town.yielder ? 'Take them on' : town.shop ? 'Shop' : me.car >= 0 ? (me.seat ? 'Get off' : 'Get out') : near ? (rideWith(near) ? 'Ride with ' + rideWith(near) : 'Drive') : ''; ctx = s.startsWith('Hold') ? 'kneel' : s === 'Shop' ? 'shop' : s === 'Take them on' ? 'pal' : 'car';
  $('#ctx').hidden = !s; if (s) put($('#ctx'), s); put($('#prompt'), !s && !me.ground && !me.line && me.swings < 8 && me.pos.y > 5 && S.game !== 'epic' ? 'Hold Swing' : ''); document.body.classList.toggle('driving', me.car >= 0 && !me.seat);
  const solo = S.room.kind === 'solo'; $('#chatbtn').style.display = $('#mic').style.display = solo ? 'none' : ''; $('#invitebtn').style.display = S.room.kind === 'friends' && people.size < 2 ? '' : 'none';
}
const turn = (dx, dy) => { me.cy -= dx; me.pitch = clamp(me.pitch - dy, -1.35, 1.3); mouse.recent = true; clearTimeout(mt); mt = setTimeout(() => { mouse.recent = false; }, 1200); };
thumbs({
  look: (dx, dy, e) => { // slow drags aim finely, a quick flick still turns you around
    if (!S.playing || S.film || S.menu || S.phone || S.dead) return; const ms = clamp(e.timeStamp - (S.lookT || 0), 4, 50); S.lookT = e.timeStamp;
    const s = 0.0028 * (1 + 0.6 * clamp(Math.hypot(dx, dy) / ms / 1.6 - 0.25, 0, 1)) * (mouse.fire ? 0.75 : 1) * +$('#sens').value; turn(dx * s, dy * s * 0.7);
  },
  press: k => {
    if (!S.playing || S.comic || S.film || S.menu || S.phone || S.dead || (story.busy && k !== 'ctx')) return; if (S.chat) closeChat(false);
    ({ draw: () => pen.arm(!pen.armed), fire: () => { mouse.fire = true; }, sword: slash, q: () => cast('q', true), e: () => cast('e', true), r: () => cast('r', true), jump: () => { keys.add('Space'); jump(); }, swing: () => { keys.add('ShiftLeft'); if (me.ground && !space?.on) { jump(); me.vel.y = 17; } }, ctx: () => { if (ctx === 'kneel') keys.add('KeyZ'); else if (ctx === 'shop') shopping(); else if (ctx !== 'pal' || !town.recruit()) toggleCar(); } })[k]?.();
  },
  release: k => { if (k === 'fire') mouse.fire = false; if (k === 'jump') keys.delete('Space'); if (k === 'swing') keys.delete('ShiftLeft'); if (k === 'ctx') keys.delete('KeyZ'); },
});
// Lobby: one thing at a time. data-in says which tabs a panel belongs to.
function tab(k) { $('#lobby').dataset.tab = k; document.querySelectorAll('#lobby [data-in]').forEach(e => { e.hidden = !e.dataset.in.split(' ').includes(k); }); if (rank) { if (k === 'badges') rank.draw($('#badges')); if (k === 'play') { quest.pick = undefined; quest.draw($('#road')); } } document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k)); }
document.querySelectorAll('#tabs button').forEach(b => { b.onclick = () => tab(b.dataset.tab); }); tab('play');
function setTouch(on) { touch = on; document.body.classList.toggle('touch', on); if (on) $('#play').append($('#games')); else { $('#lobby').append($('#games')); if (S.playing) lock(); } }
if (touch) setTouch(true);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch) setTouch(true); }, true);
$('#menubtn').onclick = () => menu(true); $('#chatbtn').onclick = () => openChat(false); $('#sayline').onclick = () => { menu(false); shout(); }; $('#cheer').onclick = () => { menu(false); keys.add('KeyX'); setTimeout(() => keys.delete('KeyX'), 2200); }; $('#say').addEventListener('blur', () => { if (touch && S.chat) closeChat(false); });
function drawPeople() { $('#people').replaceChildren(...[...people.values()].filter(p => p.name).sort((a, b) => b.score - a.score).map(p => { const r = el('tr'), c = el('td', CREWS[p.crew].name); c.style.color = CREWS[p.crew].color; r.append(el('td', p.name + (p.id === id ? ' (you)' : '') + (p.mic ? ', mic on' : '')), c, el('td', p.score), el('td', p.kills), el('td', p.deaths)); return r; })); }
function crewUI() { document.querySelectorAll('.crews').forEach((box, n) => { if (!box.children.length) CREWS.forEach((c, i) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'crew' + n; r.onchange = () => { S.crew = i; if (S.playing) send({ t: 'me', crew: i }); crewUI(); }; const s = el('span', c.name); s.style.setProperty('--c', c.color); l.append(r, s); box.append(l); }); [...box.querySelectorAll('input')].forEach((r, i) => { r.checked = i === S.crew; }); }); }
function shopping() { if (S.menu || S.comic || S.film || !town.enterShop()) return; S.menu = 'shop'; pauseSolo(); mouse.fire = false; keys.clear(); document.exitPointerLock?.(); }
function menu(on) { $('#shop').hidden = true; if (!S.playing || S.menu === on || (on && (S.comic || S.film))) return; S.menu = on; pauseSolo(); $('#menu').hidden = !on; mouse.fire = false; keys.clear(); if (on) { document.exitPointerLock?.(); drawPeople(); } else lock(); if (!on && S.back) { const f = S.back; S.back = null; f(); } }
function lock() { if (!touch && S.playing && !S.menu && !S.dead && !S.chat && !S.phone && !S.comic && !S.film) { const r = $('#view').requestPointerLock?.(); r?.catch?.(() => {}); } }
async function toggleMic() { if (PORTAL || !voice || S.room.kind === 'solo') return; try { send({ t: 'me', mic: await voice.toggle() }); snd.play('ui'); } catch (e) { const w = why(e, 'microphone', await allowed('microphone')); note(w.blocked ? w.s + ' Allow it with the icon beside the web address, then reload.' : w.s); } }
let camBusy = false;
const camSay = s => { put($('#camsay'), s); if (S.playing) note(s); };
const camLabel = () => { put($('#camtoggle'), bodycam.on ? 'Turn off body camera' : 'Turn on body camera'); put($('#camgo'), bodycam.on ? 'Turn off camera' : 'Turn on camera'); $('#cambtn').classList.toggle('on', bodycam.on); $('#cam').hidden = !bodycam.on; document.querySelector('.t6').classList.toggle('on', bodycam.on); };
async function toggleCam() {
  if (camBusy || PORTAL) return; camBusy = true; 
  if (bodycam.on) { bodycam.stop(); put($('#camsay'), ''); }
  else { put($('#camtoggle'), 'Starting camera...'); put($('#camgo'), 'Starting camera...'); $('#camfix').replaceChildren(); put($('#camsay'), 'Choose Allow when the browser asks.'); try { await bodycam.start(); camSay('Getting body tracking ready. The first time takes a few seconds.'); } catch (e) { console.warn('camera', e); const w = why(e, 'camera', await allowed('camera')); camSay(w.s + (w.blocked && S.playing ? ' Allow it with the icon beside the web address, then reload.' : '')); if (w.blocked) $('#camfix').replaceChildren(blockedCard('Camera', touch)); } }
  camLabel(); camBusy = false;
}
bodycam.onready = () => camSay('Step back until your shoulders and hands are in view, then stand still.');
bodycam.onmove = o => { if (S.playing) return; coach.see(o); for (const k of ['q', 'e', 'r', 'sword', 'jump']) bodycam.take(k); };
const coach = new Coach({ box: $('#coach'), touch: () => touch, hero: () => ({ q: HEROES[pick].q.n, e: HEROES[pick].e.n, r: HEROES[pick].r.n }), win: k => { snd.play(['q', 'e'].includes(k) ? 'whoosh' : k === 'r' ? 'ult' : k === 'sword' ? 'slash' : k === 'fire' ? 'shot' : 'chime', 0.5); }, all: () => { snd.play('chime'); camSay('All eight moves done. You are ready.'); } });
bodycam.onfit = f => { me.model.setFit(f); send({ t: 'me', fit: f }); snd.play('chime'); camSay(S.playing ? 'Ready. Push your right hand forward to shoot, your left to run, lean to turn.' : 'Ready. Your hero has your build now. Try the moves in the list.'); };
bodycam.onfail = () => { camLabel(); camSay('Body tracking stopped. Keyboard and mouse still work.'); };
function phone(on) { if ((on && S.game) || S.phone === on || S.film || (on && story.busy)) return; S.phone = on; pauseSolo(); $('#phone').hidden = !on; keys.clear(); mouse.fire = false; if (on) { document.exitPointerLock?.(); story.draw(); $('#phone-body button')?.focus(); } else lock(); }
function openChat(crew) { if (PORTAL) return; S.chat = crew ? 'crew' : 'all'; const i = $('#say'); i.hidden = false; i.placeholder = crew ? 'Message your crew' : 'Message everyone'; keys.clear(); mouse.fire = false; i.focus(); }
function closeChat(sendIt) { const i = $('#say'); if (sendIt && i.value.trim()) send({ t: 'chat', s: i.value, crew: S.chat === 'crew' }); i.value = ''; i.hidden = true; i.blur(); S.chat = false; }

addEventListener('keydown', e => {
  if (S.phone && !S.playing) { if (e.code === 'Escape') phone(false); return; }
  if (!S.playing || S.comic || S.film) return;
  if (S.phone) { if (e.code === 'Escape' || (e.code === 'KeyP' && e.target.tagName !== 'INPUT')) { e.preventDefault(); phone(false); } return; }
  if (story.busy) return;
  if (S.chat) { if (e.key === 'Enter') { e.preventDefault(); closeChat(true); lock(); } else if (e.key === 'Escape') closeChat(false); return; }
  if (e.code === 'Tab' && !e.repeat && !S.menu) { e.preventDefault(); menu(true); return; }
  if (S.menu) { if (e.code === 'Escape') menu(false); return; }
  if (S.dead || e.ctrlKey || e.metaKey) return; if (touch && e.code === 'KeyW') setTouch(false); // somebody plugged in a keyboard
  keys.add(e.code); if (['Space', 'Enter'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
  ({ KeyQ: () => cast('q'), KeyE: () => cast('e'), KeyR: () => cast('r'), KeyF: slash, KeyG: () => { if (!town.recruit()) toggleCar(); }, KeyY: () => town.suspect(), KeyJ: () => { if (guide.help) guide.lift(); else if (!jobs.lead()) town.lead(); }, KeyB: () => { if (S.game === 'ink') pen.begin(); else shopping(); }, KeyT: toggleMic, KeyP: () => phone(true), KeyV: shout, KeyH: () => pair.press(), KeyC: toggleCam, Space: jump, Enter: () => openChat(false), KeyU: () => { e.preventDefault(); openChat(true); }, Escape: () => menu(true) })[e.code]?.();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyB') pen.end(); }); addEventListener('blur', () => { pen.end(false); keys.clear(); mouse.fire = false; });
addEventListener('mousemove', e => { mouse.at = document.pointerLockElement || touch ? null : [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; if (!S.playing || S.film || S.menu || S.phone || S.dead || touch || !(document.pointerLockElement || e.buttons)) return; if (pen.on && !pen.hand) { pen.move(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); return; } const s = 0.0016 * +$('#sens').value; turn(clamp(e.movementX, -160, 160) * s, clamp(e.movementY, -160, 160) * s); }); // some mice report a sudden huge jump
$('#view').addEventListener('mousedown', e => { if (!S.playing || S.menu || S.phone || S.dead || !$('#choice').hidden) return; lock(); if (e.button === 0) mouse.fire = true; if (e.button === 2) { if (S.game === 'ink') pen.begin(); else slash(); } });
addEventListener('mouseup', e => { if (e.button === 0) mouse.fire = false; if (e.button === 2 && !pen.hand) pen.end(); }); $('#view').addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.playing && !S.chat && !S.dead && !S.menu && !S.phone && !S.comic && !S.film && !story.busy) menu(true); });
$('#suspect').onclick = () => town.suspect(); { const SAY = { missions: 'Play the missions together, one after another.', coop: 'Roam the free city on the same side.', versus: 'Hero against hero, crew against crew.', traitor: 'One of you is secretly on the other side.' }, f = () => { const k = $('[name=rule]:checked').value; put($('#rulesay'), SAY[k]); $('#crew-pick').hidden = k !== 'versus'; }; document.querySelectorAll('[name=rule]').forEach(r => { r.onchange = f; }); f(); } $('#phonebtn').onclick = () => phone(true); $('#cambtn').onclick = $('#camgo').onclick = toggleCam; $('#phoneclose').onclick = () => phone(false); $('#realm').onchange = e => { world.setRealm(+e.target.value); };
$('#resume').onclick = () => menu(false); $('#leave').onclick = () => { leave(); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }; $('#again').onclick = () => send({ t: 'respawn' }); $('#mic').onclick = toggleMic; $('#camtoggle').onclick = toggleCam;
$('#invite').onclick = $('#invitebtn').onclick = async () => { const u = portal.link(S.room.code) || location.origin + location.pathname + '?room=' + S.room.code; if (touch && navigator.share) { try { await navigator.share({ title: 'VOLTHAVEN', text: 'Join my city in Volthaven. Code: ' + S.room.code, url: u }); } catch { } return; } note('Invite link copied. City code ' + S.room.code + '.'); try { await navigator.clipboard.writeText(u); put($('#invite'), 'Link copied'); } catch { put($('#invite'), u); } setTimeout(() => put($('#invite'), 'Copy invite link'), 5000); };
$('#vol').value = snd.vol; $('#vol').oninput = e => { snd.setVolume(+e.target.value); store.set('vol', e.target.value); };
$('#sens').value = store.get('sens', 1); $('#sens').oninput = e => store.set('sens', e.target.value);
$('#narr').checked = snd.voiceOn; $('#narr').onchange = e => { snd.voiceOn = e.target.checked; store.set('narr', e.target.checked ? '1' : '0'); if (!snd.voiceOn) snd.hush(); };
$('#look').value = look; $('#look').onchange = e => { look = e.target.value; store.set('look', look); resize(); };
$('#jokes').checked = store.get('jokes', '1') === '1'; $('#jokes').onchange = e => store.set('jokes', e.target.checked ? '1' : '0');
$('#pals').value = store.get('pals', 1.5); $('#pals').oninput = e => { store.set('pals', e.target.value); voice?.setLoud(+e.target.value); };
$('#change2').checked = $('#change').checked = store.get('herovoice', '0') === '1'; $('#change2').onchange = $('#change').onchange = e => { $('#change').checked = $('#change2').checked = e.target.checked; store.set('herovoice', e.target.checked ? '1' : '0'); voice?.setChange(e.target.checked).catch(() => note('The voice changer could not start.')); };
document.querySelectorAll('.booth').forEach(b => { b.onclick = async () => { const was = b.textContent; b.disabled = true; const home = !!b.closest('.t7'), M = $('#meter'), tell_ = s => { if (home) put($('#voicesay'), s); else note(s); }; $('#micfix').replaceChildren(); put(b, 'Choose Allow when asked'); if (home) tell_('Speak now. You hear it back in a moment.'); snd.start(); snd.duck(true);
  try { await booth(pick, s => put(b, s), v => { M.hidden = !home; M.firstChild.style.transform = `scaleX(${v})`; }); tell_(`That was you as ${HEROES[pick].name}. With friends, press ${touch ? 'the microphone button' : 'T'} to talk.`); }
  catch (e) { console.warn('voice', e); const w = why(e, 'microphone', await allowed('microphone')); tell_(w.s); if (w.blocked && home) $('#micfix').replaceChildren(blockedCard('Microphone', touch)); }
  snd.duck(false); M.hidden = true; put(b, was); b.disabled = false; }; });
$('#storygo').onclick = () => { store.set('hero', pick); const [a, b] = $('#chapter').value.split(':'); startRun(a === '2' ? 'two' : 'story', +b); }; $('#cupgo').onclick = () => startRun('cup', progress.cup); $('#origin').onclick = async () => { snd.start(); if (await film(INTRO(pick))) await page(ORIGINS[pick], { title: HEROES[pick].name + ': origin', last: 'Close' }); };
function drawModes() {
  if (rank) { $('#chip').replaceChildren(rank.chip()); tab($('#lobby').dataset.tab || 'play'); }
  const part = (label, list, n) => { const g = el('optgroup'); g.label = label; g.append(...list.map((c, i) => { const o = el('option', `${i + 1}. ${c.name}`); o.value = n + ':' + i; return o; })); return g; };
  $('#chapter').replaceChildren(part('Season two: Horizon', SEASON2, 2), part('Season one: The Returns Department', CHAPTERS, 1)); $('#chapter').value = store.get('season', '2') === '1' ? '1:' + progress.ch : '2:' + progress.two; put($('#cupnow'), 'Round ' + (progress.cup + 1) + ' of 6');
}
// Home: who you love, and the evenings you get with them.
let choosing = false;
function partnered() { if (story.d.who && story.d.state === 'alive') return true; choosing = true; drawHome(); tab('home'); $('#msg').textContent = 'First, choose who you come home to.'; $('#homebox button')?.focus(); return false; }
async function evening(shots, line) { if (!partnered()) return; snd.start(); store.set('hero', pick); $('#msg').textContent = ''; if (await film(shots)) { story.d.bond++; story.save(); story.more(); $('#msg').textContent = line; } drawHome(); }
function drawHome() {
  const box = $('#homebox'), d = story.d, face = k => { const i = el('img'); i.src = faces[k]; i.alt = ''; return i; }, btn = (s, f) => { const b = el('button', s); b.type = 'button'; b.onclick = f; return b; };
  if (!d.who || d.state === 'lost' || choosing) {
    const row = el('div', undefined, 'faces'); for (const [k, p] of Object.entries(PEOPLE)) { const b = btn(undefined, () => { choosing = false; story.choosePartner(k); $('#msg').textContent = ''; snd.start(); snd.play('chime'); drawHome(); $('#homebox select').focus(); }); b.append(face(k), el('b', p.name.split(' ')[0]), el('small', p.job.split(',')[0])); row.append(b); }
    box.replaceChildren(el('p', d.state === 'lost' && d.who ? `You lost ${PEOPLE[d.who].name.split(' ')[0]}. Messages keeps what you wrote. Choosing someone starts over.` : choosing && d.who ? 'Choosing someone new starts the love story over.' : 'Who do you come home to?'), row, ...(d.state === 'lost' ? [btn('Messages', () => phone(true))] : [])); return;
  }
  const p = PEOPLE[d.who], top = el('div', undefined, 'love'), who = el('div'), w = el('select'); w.setAttribute('aria-label', 'What you call each other'); w.append(...WORDS.map(x => { const o = el('option', 'Your ' + x); o.value = x; return o; })); w.value = store.get('word', 'partner'); w.onchange = () => store.set('word', w.value); who.append(el('b', p.name), w); top.append(face(d.who), who, face('nan'), face('pip'));
  const two = el('div', undefined, 'two'); two.append(btn('Family dinner', () => evening(DINNERS[tell('dinner', [0, 1, 2])].map(s => ({ ...s, extra: store.get('horizon') === '1' })), tell('fed', ['Nan has packed you leftovers.', 'Pip has hidden peas in your boots.', 'You are taking home four jars of something.']))), btn('Date night', () => evening(DATE(d.who, tell('date', [0, 1, 2])), tell('after', ['You are still humming.', 'You have walked into a lamp post. Twice.', 'You forgot your cape up there. On purpose.']))), btn('Messages', () => phone(true)), btn('Someone else', () => { choosing = true; drawHome(); })); box.replaceChildren(top, two);
}
story.changed = () => { if (!S.playing) drawHome(); };
$('#gfx').value = gfx; $('#gfx').onchange = e => { gfx = e.target.value; scale = 1; store.set('gfx', gfx); resize(); };
// The big games: a card opens a short description and the ways to play it.
function pickGame(k) {
  const box = $('#gamego'), open = k && (box.hidden || box.dataset.game !== k); document.querySelectorAll('#games [data-game]').forEach(b => b.setAttribute('aria-expanded', !!open && b.dataset.game === k)); box.hidden = !open; if (!open) return; box.dataset.game = k;
  const n = +store.get('best.' + k, 0) || 0, row = el('div', undefined, 'row'), go = (mode, label, cls) => { const b = el('button', label, cls); b.type = 'button'; b.onclick = () => { const sly = !!box.querySelector('#gamesly')?.checked; pickGame(null); join(mode, { game: k, traitor: sly }); }; return b; }, sly = el('label', undefined, 'gametraitor'); { const c = el('input'); c.type = 'checkbox'; c.id = 'gamesly'; sly.append(c, 'With friends: one of us is a traitor'); } row.append(go('solo', 'Play solo', 'go'), ...(ALONE ? [] : [go('create', 'Host friends'), ...(PORTAL ? [] : [go('world', 'Join players online')])]));
  box.replaceChildren(el('h2', GAMES[k].name), el('p', GAMES[k].line), ...(k === 'stars' ? [el('p', touch ? 'Left stick: steer. Hold Fire: lasers. Hold Boost: go fast.' : 'Mouse, or A and D: steer. Space or left click: fire. Shift: boost.', 'best')] : []), ...(n ? [el('p', { stars: `Your best: wave ${n} cleared`, war: `Your best: round ${n} won`, jump: `Your best: ${n} universe${n > 1 ? 's' : ''} in one run`, epic: `Your best: war ${n} won`, ink: `Your best: page ${n}. Sketchbook: ${pen.found}` }[k], 'best')] : []), row, ...(ALONE || k === 'stars' ? [] : [sly])); row.firstChild.focus({ preventScroll: true });
}
document.querySelectorAll('#games [data-game]').forEach(b => { b.onclick = () => pickGame(b.dataset.game); });
$('#name').value = store.get('name', '') || portal.name; $('#code').value = portal.room || (new URLSearchParams(location.search).get('room') || '').slice(0, 5).toUpperCase();
document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => join(b.dataset.mode); });
if (ALONE) { // files only: say so instead of offering buttons that cannot work
  for (const k of ['.t4 > .seg', '#crew-pick', '.t4 .two', '.t4 .join']) $(k).style.display = 'none'; $('#code').value = '';
  $('.t4').append(el('p', 'This version plays solo: the story, the cup and the free city. Playing with friends needs a game server.'));
}
$('#play').onsubmit = e => { e.preventDefault(); join($('#code').value || PORTAL ? 'join' : 'world'); };
if ($('#code').value) { S.guest = true; tab('friends'); $('#msg').textContent = 'Your friend is waiting. Pick a hero, then press Join.'; }

// Portraits are shot once, from the real models, in a tiny studio.
const faces = (() => {
  const c = el('canvas'); c.width = 220; c.height = 264; const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 220 / 264, 0.1, 20), out = {};
  r.toneMapping = THREE.ACESFilmicToneMapping; const key = new THREE.DirectionalLight(0xffd9b0, 4), back = new THREE.DirectionalLight(0xffffff, 5); key.position.set(-2, 3, -4); back.position.set(3, 2, 3); s.add(key, back, new THREE.HemisphereLight(0xbcd4da, 0x40322a, 1.1)); cam.position.set(-0.55, 1.68, -1.95); cam.lookAt(0, 1.55, 0);
  for (const [k, h] of [...Object.entries(HEROES), ...Object.entries(PEOPLE), ['nan', { color: '#e9b87a' }], ['pip', { color: '#7ee0ff' }]]) { const m = new Hero(k); m.gun.visible = false; s.background = new THREE.Color(h.color).lerp(new THREE.Color('#0b0e12'), 0.82); m.setMood(k === 'basalt' || k === 'vex' || k === 'galewright' ? 'angry' : 'happy'); back.color.set(h.color); s.add(m.root); m.update(0.5, 1, { anim: 0, pitch: 0, speed: 0 }); r.render(s, cam); out[k] = c.toDataURL('image/jpeg', 0.86); m.dispose(); }
  r.dispose(); r.forceContextLoss(); return out;
})();
const faceOf = k => (['basalt', 'vex', 'galewright', 'cinderjack'].includes(k) ? 'angry' : 'happy');
const POSE = { // right upper, right fore, left upper, left fore
  tidewire: [0.7, -0.6, -0.3, 0.2, 0.7, -0.7, -0.7, -0.65, 0.2, 0.7, -0.7, -0.2], cinderjack: [0.75, -0.65, 0.1, -0.6, 0.3, -0.75, -0.8, -0.4, -0.3, 0.1, 0.9, -0.4], lumoth: [0.8, 0.3, -0.2, 0.3, 0.9, -0.2, -0.75, -0.5, 0, -0.7, 0.2, -0.6], basalt: [0.75, -0.65, 0.1, -0.7, -0.7, -0.25, -0.75, -0.65, 0.1, 0.7, -0.7, -0.25], vex: [0.25, -0.95, 0.1, 0.1, -0.9, -0.3, -0.6, -0.4, -0.65, 0.5, 0.75, -0.3], galewright: [0.7, -0.7, 0.1, -0.6, -0.7, -0.3, -0.85, 0.35, -0.4, -0.3, 0.6, -0.75], manyfold: [0.85, 0.2, -0.2, 0.5, 0.85, -0.2, -0.85, -0.3, -0.2, -0.6, 0.6, -0.5],
};
function showHero() {
  const h = HEROES[pick]; me.model?.dispose(); me.model = new Hero(pick); scene.add(me.model.root); if (bodycam.g.fit) me.model.setFit(bodycam.g.fit);
  document.documentElement.style.setProperty('--hero', h.color); const dl = el('dl'); for (const k of ['q', 'e', 'r']) dl.append(icon(KIT[pick][k]), el('dd', h[k].n), el('dd', h[k].d)); const w = TALES[pick], tale = el('div', undefined, 'tale'); for (const [a, b] of [['From', w.world + ', ' + w.where], ['Vision', w.vision], ['Mission', w.mission]]) { const q = el('p'); q.append(el('b', a), ' ' + b); tale.append(q); } $('#dossier').replaceChildren(el('small', `${h.real}, ${h.role}`), el('p', h.bio), tale, dl); $('#heroname').textContent = h.name; coach.draw();
  const row = $('#roster-pick'), seen = row.scrollLeft; row.replaceChildren(...Object.entries(HEROES).map(([k, v]) => { const b = el('button'); b.type = 'button'; b.style.setProperty('--c', v.color); b.setAttribute('aria-pressed', k === pick); b.setAttribute('aria-label', `${v.name}, ${v.role}, ${v.hp} health`); const im = el('img'); im.alt = ''; im.src = faces[k]; b.append(im, el('b', v.name)); b.onclick = () => { pick = k; showHero(); $('#roster-pick [aria-pressed=true]').focus({ preventScroll: touch }); if (touch) $('#roster-pick [aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' }); fx.ring(stage, 2.4, v.color, 0.6); fx.burst(tmp.copy(stage).setY(stage.y + 1), v.color, 40, 4, 0.25, 0.8); }; return b; })); { const s = row.querySelector('[aria-pressed=true]'); row.scrollLeft = seen || (s ? s.offsetLeft + s.offsetWidth / 2 - row.clientWidth / 2 : 0); }
}
// The menu scene stands on a real street corner of the city.
const stage = V(0, 0, 34);
// Parked cars dress the street while nobody is playing on it.
const parked = new THREE.Group(); [[-5.9, 27.5, 0.05], [6.1, 24, 0.33], [-6, 19.5, 0.62], [6, 16.5, 0.15], [6, 11, 0.95], [-5.9, 43, 0.45]].forEach(([x, z, c], i) => { const m = carMesh(c); m.position.set(x, 0, z); m.rotation.y = i % 2 ? Math.PI : 0; parked.add(m); }); scene.add(parked);
showHero(); crewUI(); drawHome(); $('#camspot').append($('#cam'));

const rift = new THREE.Group(); { const a = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glowMat(col('#ff6a3a', 1.8), 0.75)), b = new THREE.Mesh(a.geometry, new THREE.MeshBasicMaterial({ color: 0x050303 })); a.scale.set(1.9, 7, 0.7); b.scale.set(1.2, 6, 0.75); rift.add(a, b); rift.position.y = 6; rift.visible = false; scene.add(rift); }

pen = new Pen({ scene, camera, fx, snd, me, S, send, caption, bubble, comic, store, people, mobs, small, calm, hear, aim: a => { aim(a); return aimPt.clone(); }, colour: k => heroColor(people.get(k)?.hero || pick), id: () => id, touch: () => touch });
arcade = new Arcade({ cars: () => cars, open: (b, k, wait) => quest.open(b, k, wait), shut: () => quest.shut?.(), pen, colour: k => heroColor(people.get(k)?.hero || pick), scene, camera, fx, snd, me, S, people, mobs, world, city, send, caption, card: (a, b) => realmCard(a, b), id: () => id, ink: on => { drawn = on; resize(); }, small, calm, store, space: () => space });
// Whoever you are with, or the one you blush about until you choose. After a loss, nobody.
const crush = () => { const d = story.d; if (d.who) return d.state === 'alive' ? { love: d.who, dating: 1 } : {}; let k = store.get('crush', ''); if (!PEOPLE[k]) { const all = Object.keys(PEOPLE); k = all[Math.floor(Math.random() * all.length)]; store.set('crush', k); } return { love: k }; };
town = new Town({ beside: () => pair.on, city, pick: () => pick, scene, fx, snd, me, S, mobs, people, world, store, send, caption, bubble, feed, hit, nextTarget, card: (a, b) => realmCard(a, b), faces: () => faces, id: () => id, arcade: () => arcade, quiet: () => !!story.phase, close: () => menu(false) });

rank = new Rank({ store, snd, playing: () => S.playing, perk: () => send({ t: 'perk' }) });
{ const n = jobs.note.bind(jobs); jobs.note = (k, c) => { if (['swing', 'ult'].includes(k)) rank.count(k); n(k, c); }; }
quest = new QuestPlay({ scene, fx, snd, me, S, mobs, people, send, caption, join, leave, small, rank, alone: ALONE, card: (a, b) => realmCard(a, b), arcade: () => arcade, camera, street: () => { S.back = null; if (S.menu === 'shop') menu(false); }, realm: i => { if (S.realm !== i) { S.realm = i; world.setRealm(i); } }, id: () => id, touch: () => touch, car: () => { let b = null, d = 1e9; for (const c of cars.values()) if (c.id < 4 && !c.driver) { const q = c.pos.distanceTo(me.pos); if (q < d) { d = q; b = c.pos; } } return b; },
  hold: on => { S.comic = on; keys.clear(); mouse.fire = false; if (S.playing) pauseSolo(); if (on) document.exitPointerLock?.(); else lock(); }, shop: back => { S.back = back; if (town.visit()) { S.menu = 'shop'; pauseSolo(); document.exitPointerLock?.(); } else back(); } });
// Where the gold arrows go: the mission first, then what you asked to be shown, then the city's own tasks.
guide = new Guide({ scene, city, camera, me, fx, snd, caption, touch: () => touch, find: () => {
  if (!S.playing || S.dead || S.film || S.game || S.du || story.busy) return null; const Y = T => ({ ...T, y: T.foot ?? T.y }), far = w => `Follow the gold arrows, ${Math.round(w.walk || 0)} m`;
  if (quest.on) { const T = quest.target; if (T && quest.M.k === 'gates' && me.car >= 0) return { ...Y(T), tip: (w, d) => quest.tip(w, d) }; return T ? { ...Y(T), still: !T.moves, tip: (w, d) => quest.tip(w, d) || quest.advice() } : quest.advice() ? { x: me.pos.x, y: me.pos.y, z: me.pos.z, tip: () => quest.advice() } : null; }
  if (jobs.show && jobs.target) { const T = jobs.target; return { ...T, still: true, tip: w => (T.y > 20 ? climb({ ...w, b: w.b && { ...w.b, h: Math.min(56, w.b.h) } }, me, touch, 'edge and wave') : far(w)) }; }
  if (town.hunt && town.hidden && !S.c) { const T = town.hidden; return { ...T, y: T.y - 1.5, still: true, tip: w => (T.y > 7 ? climb(w, me, touch, 'purple light') : far(w)) }; }
  const T = story.target ? null : runTarget() || town.target; if (T) return { ...Y(T), still: !['chase', 'rescue'].includes(S.c?.k), tip: (w, d) => (T.y > 6 ? climb(w, me, touch, 'light') : d > 9 ? far(w) : '') };
  if (S.rift && Math.hypot(S.rift.x - me.pos.x, S.rift.z - me.pos.z) > 34) return { x: S.rift.x, y: 1, z: S.rift.z, tip: far }; return null;
} });
town.busyJ = () => !!(jobs.open && !jobs.show && jobs.target);
quest.look = () => { guide.wait = 0; guide.turn = true; };
drawModes(); if (S.guest) { tab('friends'); S.guest = false; }
// The first minute in a new mode: what this place is, in three lines.
const HELLO = {
  solo: ['Free city', 'No end and no hurry. Fight, help, earn, spend.', ['A rift opens: walk to the marker and clear it.', 'Between rifts somebody needs a favour. It pays.', 'Yellow dots on the map are shops.']],
  friends: ['Free city, together', 'Everybody is on the same side.', ['Clear each rift as a team.', 'Between rifts there is a job for all of you.', 'Kneel next to a fallen friend to bring them back.']],
  versus: ['Versus', 'Hero against hero. Same health for everybody.', ['Take down the other crew.', 'First crew to reach the score wins.', 'You get a new city after every match.']],
  traitor: ['Traitor', 'One of you is secretly on the other side.', ['Fight together, but watch each other.', 'The game tells the traitor, and only the traitor.', 'Find them before the clock runs out.']],
};
function welcome(m) {
  const k = m.traitor ? 'traitor' : m.versus ? 'versus' : m.kind === 'solo' ? 'solo' : 'friends', [n, line, list] = HELLO[k]; if (store.get('hello.' + k)) { realmCard(n, REALMS[S.realm]); return; } store.set('hello.' + k, '1');
  quest.open(box => { const w = el('div', undefined, 'words'), ul = el('ul'), foot = el('footer'), go = el('button', 'Go', 'go'); go.type = 'button'; go.onclick = () => quest.shut?.(); ul.append(...list.map(s => el('li', s))); foot.append(go); w.append(el('small', 'How this works'), el('h2', n), el('p', line, 'goal'), ul, foot); box.replaceChildren(el('i', undefined, 'bar'), w); }, () => quest.shut?.());
}

// ---------- Loop ----------
let last = performance.now(), sendT = 0, flow = 1;
// Phones aim for a steady 31 to 60 frames. A lower level is kept only if it really made the game faster:
// when the phone's processor is the slow part, a blurrier picture would gain nothing.
let pace = 0, trial = null;
function tune(raw) {
  pace = pace ? pace + (raw - pace) * Math.min(1, raw * 2) : raw; const go = n => { level = n; slowT = 0; store.set('quality', n); resize(); };
  if (trial) { if ((trial.t += raw) < 3) return; const gained = pace < trial.was * 0.93; if (gained) best = level; else { best = trial.from; go(trial.from); } S.tuned = !gained; trial = null; return; }
  slowT += ((raw > 0.032 ? 1 : raw < 0.0205 ? -0.2 : 0) - slowT * 0.02) * raw * 1.2;
  if (slowT > 2 && level < LEVELS.length - 1 && !S.tuned) { trial = { from: level, was: pace, t: 0 }; go(level + 1); } else if (slowT < -2 && level > best) go(level - 1);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (Waiting.on || S.comic || (frozen() && !S.film)) return; tick(Math.min(0.05, Math.max(0.001, raw)));
  // Automatic quality: trade resolution for smoothness.
  if (small) { if (gfx === 'auto' && S.playing && !S.film && raw < 0.2) tune(raw);
  } else if (gfx === 'auto' && raw < 0.12 && now > 6000) { slowT += ((raw > 0.024 ? 1 : raw < 0.0175 ? -0.35 : 0) - slowT * 0.02) * raw * 3; if (slowT > 2 && scale > 0.65) { scale -= 0.1; slowT = 0; resize(); } else if (slowT < -2 && scale < 1) { scale += 0.1; slowT = 0; resize(); } }
}
function tick(dt) {
  if (camera.view?.enabled && (S.playing || S.film)) camera.clearViewOffset();
  const real = dt; dt *= flow; t += dt; const inked = look === 'comic' || drawn; bloom.strength = inked ? 0.12 : space?.on ? 0.5 : 0.2; parked.visible = !S.playing; world.close = !S.playing || !!S.film; grade.uniforms.seed.value = (t * 60 | 0) % 97; air.uniforms.lens.value = 0;
  if (S.film) { // a scene is playing: only its actors move
    dt = real; bloom.strength = 0.16; air.uniforms.lens.value = 0.55; air.uniforms.focus.value = cinema.focus || 3; me.model.root.visible = rift.visible = false; for (const m of ropes.values()) m.visible = false; if (cinema.on) cinema.update(dt, t); const g = document.body.classList.contains('grief') ? 0.5 : 0; grade.uniforms.sad.value += (g - grade.uniforms.sad.value) * Math.min(1, dt * 1.5); grade.uniforms.hurt.value = 0; snd.heat = 0;
    if (S.playing) { drawMap(); capT -= dt; }
  } else if (S.playing && space?.on) {
    flow = 1; space.step(dt, t); arcade.step(dt, t); for (const p of people.values()) if (p.id !== id) voice?.volume(p.id, true, 1); // ship radio
    if ((sendT -= dt) < 0) { sendT = 1 / 15; send({ t: 'st', p: me.pos.toArray().map(v => Math.round(v * 100) / 100), y: me.cy, h: me.pitch, a: me.anim }); }
    let heat = 0; for (const m of mobs.values()) if (m.pos.distanceTo(me.pos) < 260) heat += m.kind === 'mother' ? 1 : 0.2; snd.heat += (Math.min(1, heat) - snd.heat) * Math.min(1, dt * 0.8); hud(dt); stepBubbles(dt);
  } else if (S.playing) {
    S.gagT -= dt; stepRun(dt); { const far = Math.hypot(me.pos.x - (S.ix || 0), me.pos.y - (S.iy || 0), me.pos.z - (S.iz || 0)) > 0.6; if (far) { S.ix = me.pos.x; S.iy = me.pos.y; S.iz = me.pos.z; } const still = !far && !keys.size && [...mobs.values()].every(o => o.kind === 'ally' || o.pos.distanceTo(me.pos) > 25) && !mouse.fire && !mouse.recent && me.car < 0 && !S.chat && !bodycam.on; S.idle = still ? S.idle + dt : 0; if (S.idle > 28) { S.idle = 0; gag('idle'); } if (me.car >= 0) { me.drive = (me.drive || 0) + dt; if (me.drive > 14) { me.drive = -400; gag('car'); } } }
    { const k = S.menu ? 1 : pen.slow ? 0.25 : falls?.reach ? 0.4 : falls?.held ? 0.7 : S.game ? 1 : story.update(dt, t); flow += (k - flow) * Math.min(1, real * 8); } world.ambient(fx, me.pos);
    stepMe(dt); pair.step(dt, t); const G = big(); const reins = me.car >= 0 && cars.get(me.car)?.k === 'rath'; me.model.root.scale.setScalar(me.car >= 0 && !me.seat && !reins ? 0.68 : G); me.model.root.position.copy(me.pos); if (reins && !me.seat) me.model.root.position.y += 0.67; me.model.root.rotation.y = me.yaw; me.model.root.rotation.x = 0; me.lean = (me.lean || 0) + ((me.line ? clamp(me.vel.y * -0.018, -0.45, 0.45) : 0) - (me.lean || 0)) * Math.min(1, dt * 7); me.model.root.rotation.order = 'YXZ'; me.model.root.rotation.x = me.lean; me.model.root.visible = story.busy || !(me.cd3 < 1.1 * G);
    const L = bodycam.live, roped = me.line || falls?.reach, arms = roped ? lineArms(me.yaw, me.pos, me.lineEnd) : me.car < 0 ? L?.arms : null; me.model.update(dt, t, { anim: me.anim, pitch: me.pitch, speed: me.car >= 0 ? 0 : Math.hypot(me.vel.x, me.vel.z), arms, hand: pair.hand }); me.model.root.updateMatrixWorld(true); drawRope(id, pick, me.model, roped && me.lineEnd);
    if (S.dead) { me.model.root.rotation.x = 1.45; me.model.root.position.y += 0.25; }
    for (const p of people.values()) {
      if (p.id === id || !p.pos || !p.model) continue; const k = 1 - Math.exp(-13 * dt), before = tmp.copy(p.pos); p.pos.lerp(p.tgt, k); p.spd = (p.spd || 0) * 0.85 + before.distanceTo(p.pos) / dt * 0.15; p.yaw = (p.yaw || 0) + Math.atan2(Math.sin(p.tyaw - (p.yaw || 0)), Math.cos(p.tyaw - (p.yaw || 0))) * k;
      const r = p.model.root; const pc = p.car >= 0 && cars.get(p.car)?.driver === p.id && cars.get(p.car); r.scale.setScalar(pc && pc.k !== 'rath' ? 0.68 : G); r.position.copy(p.pos); if (pc?.k === 'rath') r.position.y += 0.67; r.rotation.set(p.hp > 0 ? 0 : 1.45, p.yaw, 0, 'YXZ'); p.model.rig.detail(p.pos.distanceTo(camera.position)); p.model.update(dt, t, { anim: p.anim || 0, pitch: p.pitch || 0, speed: p.car >= 0 ? 0 : p.spd, arms: p.arms }); if (p.line || ropes.has(p.id)) { r.updateMatrixWorld(true); drawRope(p.id, p.hero, p.model, p.hp > 0 && p.anim & ANIM.LINE ? p.line : null); } voice?.volume(p.id, !S.room.versus || p.crew === S.crew, p.pos.distanceTo(me.pos)); const c = cars.get(p.car); if (c?.driver === p.id) { c.pos.copy(p.pos); c.yaw = p.yaw; } else if (c && c.riders.includes(p.id)) { const q = seatAt({ x: c.pos.x, z: c.pos.z, yaw: c.yaw }, c.riders.indexOf(p.id)); r.position.set(q.x, q.y, q.z); }
    }
    for (const m of mobs.values()) { const k = 1 - Math.exp(-12 * dt), b = tmp.copy(m.pos); m.pos.lerp(m.tgt, k); const v = b.distanceTo(m.pos) / dt; m.v = (m.v || 0) * 0.85 + v * 0.15; m.yaw += Math.atan2(Math.sin(m.tyaw - m.yaw), Math.cos(m.tyaw - m.yaw)) * k; m.root.position.copy(m.pos); m.root.rotation.y = m.yaw; m.m?.rig.detail(m.pos.distanceTo(camera.position)); m.update(dt, t, m.v); } town.step(dt, t); quest.step(dt, t); guide.step(dt, t);
    for (const c of cars.values()) { c.mesh.position.copy(c.pos); c.mesh.rotation.y = c.yaw; c.mesh.userData.detail?.(c.pos.distanceTo(camera.position)); }
    rift.visible = !!S.rift; if (S.rift) { const g = Math.min(1, (t - (S.waveT ?? -9)) / 3); rift.position.set(S.rift.x, 6.5, S.rift.z); rift.rotation.y = t * 0.5; rift.scale.set(g * (1 + Math.sin(t * 13) * 0.05), Math.min(1, g * 2), g); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, q = 5 * Math.random(); fx.spark(S.rift.x + Math.cos(a) * q, Math.random() * 11, S.rift.z + Math.sin(a) * q, -Math.cos(a) * q, 1, -Math.sin(a) * q, '#ff7a3a', 0.4, 0.8); } }
    if ((sendT -= dt) < 0) { sendT = 1 / 15; send({ t: 'st', p: me.pos.toArray().map(v => Math.round(v * 100) / 100), y: me.yaw, h: me.pitch, a: me.anim, r: arms || undefined }); }
    let heat = 0; for (const m of mobs.values()) { const d = m.pos.distanceTo(me.pos); if (d < 60 && m.kind !== 'ally') heat += m.kind === 'warden' ? 1 : 0.14; } if (S.room.versus && t - me.shootT < 0) heat += 0.3; snd.heat += (Math.min(1, heat) - snd.heat) * Math.min(1, dt * 0.8);
    stepCamera(dt); veil(); if (S.game) arcade.step(dt, t); hud(dt); stepBubbles(dt);
  } else {
    rift.visible = false; flow = 1; grade.uniforms.sad.value = grade.uniforms.hurt.value = 0; world.ambient(fx, stage); me.model.root.visible = true; me.model.root.position.copy(stage); me.model.root.rotation.set(0, Math.PI + 0.35 + Math.sin(t * 0.35) * 0.35, 0); me.model.setMood(faceOf(pick)); me.model.update(dt, t, { anim: 0, pitch: 0, speed: 0, arms: bodycam.live?.arms || POSE[pick] });
    camera.position.set(Math.sin(t * 0.22) * 0.3, 1.02, 38.1); camera.fov = !touch ? 34 : camera.aspect < 1 ? 56 : 38; if (touch) { const w = innerWidth, h = innerHeight; camera.aspect = w / h; if (w < h) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.setViewOffset(w, h, w * 0.23, h * 0.05, w, h); } camera.updateProjectionMatrix(); camera.lookAt(0, 0.86, 34); air.uniforms.lens.value = 0.5; air.uniforms.focus.value = 3.95; snd.heat = 0;
  }
  fx.high = composer._height * composer._pixelRatio * 0.9; fx.update(dt); if (!space?.on) world.update(dt, t, S.film && cinema.o ? cinema.o : S.playing ? me.pos : stage, S.playing ? [...mobs.values()].map(m => m.pos) : []);
  if (S.film || !S.playing) { const l = fx.lights[0], q = S.film ? 3.2 : 8; l.color.set('#ffe0bd'); l.position.set(S.film ? -0.9 : -1.9, S.film ? 0.5 : 1.35, S.film ? 0.2 : -0.6).applyQuaternion(camera.quaternion).add(camera.position); l.intensity = q; } // a soft key light beside the lens
  if (small && S.playing && !S.film) { const sh = world.sun.shadow; sh.autoUpdate = false; sh.needsUpdate = (S.odd = !S.odd); } else world.sun.shadow.autoUpdate = true; // half the shadow work on phones
  if (fill) { fill.intensity = S.playing && !S.film ? 9 : 0; if (fill.intensity) fill.position.copy(camera.position).lerp(me.pos, 0.35).setY(me.pos.y + 2.4); }
  composer.render(); portal.playing(S.playing && !S.menu && !S.film && !S.comic && !S.phone && !S.dead);
}
if (new URLSearchParams(location.search).has('debug')) window.game = { fx, guide, quest, rank, tab, town, shopping, pen, get space() { return space; }, arcade, join, scene, S, me, mobs, people, cars, keys, mouse, bodycam, snd, tick, comic, cinema, film, startRun, get lights() { return lights; }, get falls() { return falls; }, get ally() { return ally; }, pair, jobs, INTRO, send, leave, gag, page, tune, get level() { return level; }, set level(v) { level = v; best = 0; trial = null; S.tuned = false; slowT = pace = 0; resize(); }, get parcels() { return parcels; }, cast, slash, shoot, story, world, renderer, camera, city, get voice() { return voice; } };
requestAnimationFrame(frame); portal.loaded(); dispatchEvent(new Event('volthaven')); Waiting.ready();
