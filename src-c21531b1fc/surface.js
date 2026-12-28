// What things are made of. Tiling reliefs, some scanned from real materials (public/scans) and some computed, are shared by
// every character and building. Each texel stores the slope of the surface and its height, so light catches real grain.
import * as THREE from 'three';

export const TOON = { value: 0 }; // 1 = inked comic light, 0 = realistic
export const LAYER = { weave: 0, leather: 1, metal: 2, skin: 3, scale: 4, wool: 5, stone: 6, brick: 7, asphalt: 8, concrete: 9, hide: 10, worn: 11 };
const SCANS = { leather: 'leather', metal: 'metal', wool: 'fabric', brick: 'brick', asphalt: 'asphalt', concrete: 'concrete', hide: 'blackhide', worn: 'worn' }, PHOTOS = ['brick', 'asphalt', 'concrete'];
const SPARE = { asphalt: 6, concrete: 6, hide: 1, worn: 2 }; // the computed relief to use if a scan cannot be loaded
const N = 256, BIG = 512, sm = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function lattice(seed, cells) { const r = rand(seed), g = Float32Array.from({ length: cells * cells }, r), at = (i, j) => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells]; return (u, v) => { u *= cells; v *= cells; const i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }
const cloud = (seed, base, oct = 4) => { const l = Array.from({ length: oct }, (_, i) => lattice(seed + i * 91, base << i)); return (u, v) => { let s = 0, a = 0.5; for (const f of l) { s += a * f(u, v); a *= 0.5; } return s; }; };
function cells(seed, n) { const r = rand(seed), p = Array.from({ length: n * n }, () => [r(), r()]); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = p[(((j + y) % n) + n) % n * n + (((i + x) % n) + n) % n], d = Math.hypot(i + x + q[0] - u, j + y + q[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; }; }

function relief() {
  const T = Math.PI * 2, c1 = cloud(3, 4), c2 = cloud(17, 16, 3), c3 = cloud(29, 2, 5), pebble = cells(7, 22), pore = cells(11, 34), rock = cells(13, 7), crack = cells(19, 4), r = rand(5);
  const scr = Array.from({ length: 70 }, () => [r(), r(), r() * T, 0.05 + r() * 0.3, 0.3 + r() * 0.7]);
  const near = (d) => d - Math.round(d);
  return [
    (u, v) => { const x = u * 32, y = v * 32, k = (Math.floor(x) + Math.floor(y)) % 2, a = x % 1, b = y % 1; return 0.35 + 0.5 * (k ? Math.sin(a * Math.PI) : Math.sin(b * Math.PI)) ** 0.7 + 0.15 * c2(u, v); }, // technical weave
    (u, v) => { const [a, b] = pebble(u, v); return clamp((b - a) * 1.3, 0, 0.75) + 0.35 * c1(u, v); }, // leather
    (u, v) => { let h = 0.7 + 0.1 * c2(u, v); for (const [x, y, q, L, k] of scr) { const dx = near(u - x), dy = near(v - y), a = dx * Math.cos(q) + dy * Math.sin(q), b = Math.abs(-dx * Math.sin(q) + dy * Math.cos(q)); if (Math.abs(a) < L / 2 && b < 0.004) h -= k * 0.35 * (1 - b / 0.004); } return h - 0.45 * clamp((c1(u, v) - 0.62) * 5, 0, 1); }, // scratched, dented metal
    (u, v) => { const [a, b] = pore(u, v); return clamp(0.25 + (b - a) * 0.9, 0, 0.8) - 0.5 * clamp(1 - a * 5, 0, 1) + 0.3 * c1(u, v); }, // skin
    (u, v) => { const x = u * 12, y = v * 14, X = x + (Math.floor(y) % 2) * 0.5, a = X - Math.floor(X) - 0.5, b = y - Math.floor(y) - 0.5, d = Math.max(Math.abs(a) * 1.0, Math.abs(a) * 0.5 + Math.abs(b) * 0.86); return clamp((0.5 - d) * 7, 0, 0.8) + 0.12 * c2(u, v); }, // armoured hex mesh
    (u, v) => 0.5 + 0.3 * Math.sin((u * 26 + v * 26) * T) * Math.sin((u - v) * 13 * T * 0.5) + 0.55 * (c2(u, v) - 0.45), // twill
    (u, v) => { const [a, b] = rock(u, v), [e, g] = crack(u, v); return 0.55 * c3(u, v) + 0.35 * clamp((b - a) * 1.5, 0, 1) + 0.3 * clamp((g - e) * 9, 0, 1) + 0.15 * c2(u, v); }, // rock, concrete
    (u, v) => { const y = v * 16, x = u * 6 + (Math.floor(y) % 2) * 0.5, a = Math.abs(x - Math.floor(x) - 0.5), b = Math.abs(y - Math.floor(y) - 0.5), m = Math.min((0.5 - a) * 18, (0.5 - b) * 6.2); return clamp(m, 0, 0.7) + 0.35 * c2(u, v); }, // brickwork
  ];
}
const scans = new Map(); let photos;
// Reads the scans. The game waits for this before it builds anything; a missing scan falls back to the computed relief.
export async function loadScans() {
  const read = async name => {
    const r = await fetch(new URL('../scans/' + name + '.jpg', import.meta.url)); if (!r.ok) throw new Error('Missing scan ' + name);
    const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', imageOrientation: 'flipY' }), c = document.createElement('canvas'); c.width = c.height = BIG; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, BIG, BIG); b.close(); return x.getImageData(0, 0, BIG, BIG).data;
  };
  const get = (key, name) => read(name).then(d => scans.set(key, d)).catch(e => console.warn(e.message));
  await Promise.all([...Object.entries(SCANS).map(([k, n]) => get(LAYER[k], n)), ...PHOTOS.map((n, i) => get('photo' + i, n + '-photo'))]);
}
function pictures() {
  if (photos) return photos;
  const L = BIG * BIG * 4, out = new Uint8Array(L * PHOTOS.length).fill(137); // 137 is quarter grey: no tint
  PHOTOS.forEach((_, i) => { const d = scans.get('photo' + i); if (d) out.set(d, i * L); });
  photos = new THREE.DataArrayTexture(out, BIG, BIG, PHOTOS.length); photos.colorSpace = THREE.SRGBColorSpace; tiled(photos); return photos;
}
function tiled(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; }
let tex; // built the first time something needs it
export function reliefs() {
  if (tex) return tex;
  const F = relief(), count = Object.keys(LAYER).length, L = BIG * BIG * 4, out = new Uint8Array(L * count), h = new Float32Array(N * N), small = new Uint8Array(N * N * 3);
  const paint = (f, l) => { // computed at half size, then smoothly enlarged
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = clamp(f(i / N, j / N), 0, 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 3, dx = h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N], dy = h[(j + 1) % N * N + i] - h[(j + N - 1) % N * N + i]; small[o] = clamp(128 + dx * 127, 0, 255); small[o + 1] = clamp(128 + dy * 127, 0, 255); small[o + 2] = h[j * N + i] * 255; }
    for (let j = 0; j < BIG; j++) for (let i = 0; i < BIG; i++) { const a = i >> 1, b = j >> 1, a2 = i & 1 ? (a + 1) % N : a, b2 = j & 1 ? (b + 1) % N : b, o = l * L + (j * BIG + i) * 4; for (let e = 0; e < 3; e++) out[o + e] = (small[(b * N + a) * 3 + e] + small[(b * N + a2) * 3 + e] + small[(b2 * N + a) * 3 + e] + small[(b2 * N + a2) * 3 + e]) / 4; out[o + 3] = 255; }
  };
  for (const [name, l] of Object.entries(LAYER)) { const d = scans.get(l); if (d) out.set(d, l * L); else paint(F[SPARE[name] ?? l], l); }
  tex = new THREE.DataArrayTexture(out, BIG, BIG, count); tiled(tex); return tex;
}
export const RELIEF = { get value() { return reliefs(); } }, PHOTO = { get value() { return pictures(); } };

// slope(): the relief at point p on a surface facing n, tile metres per repeat. xyz = slope, w = height.
// face(): the same with one read, for flat walls and roads. tint(): the colour of a scan there, as a factor around 1.
export const GLSL = `
uniform sampler2DArray uRelief;
float hh(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(hh(i),hh(i+e.yxx),f.x),mix(hh(i+e.xyx),hh(i+e.yyx),f.x),f.y),mix(mix(hh(i+e.xxy),hh(i+e.yxy),f.x),mix(hh(i+e.xyy),hh(i+e.yyy),f.x),f.y),f.z);}
vec4 slope(vec3 p,vec3 n,float layer,float tile){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z+1e-4;vec3 q=p/tile;
  vec4 a=texture(uRelief,vec3(q.zy,layer)),b=texture(uRelief,vec3(q.xz,layer)),c=texture(uRelief,vec3(q.xy,layer));a.xy-=.502;b.xy-=.502;c.xy-=.502;
  return vec4(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z,a.z*w.x+b.z*w.y+c.z*w.z);}
vec4 face(vec3 p,vec3 n,float layer,float tile){vec3 q=p/tile,w=abs(n);vec2 k=w.y>.5?q.xz:(w.x>.5?q.zy:q.xy);if(layer==7.)k.x*=.5;vec4 a=texture(uRelief,vec3(k,layer));a.xy-=.502;return vec4(w.y>.5?vec3(a.x,0.,a.y):(w.x>.5?vec3(0.,a.y,a.x):vec3(a.xy,0.)),a.z);}
vec3 bend(vec3 N,vec3 pos,vec3 q,vec3 g){vec3 sx=dFdx(pos),sy=dFdy(pos);vec2 dh=vec2(dot(g,dFdx(q)),dot(g,dFdy(q)));vec3 r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);
  vec3 o=abs(d)*N-sign(d)*(dh.x*r1+dh.y*r2);float l=length(o);return l>1e-12?o/l:N;}
vec3 film(vec3 c){float l=dot(c,vec3(.3,.59,.11));return max(vec3(0.),mix(vec3(l),c,.86))*mix(.9,.74,smoothstep(.25,.9,l));}`;
// The last step of every character material: comic bands when asked for, and a cool edge of light.
export const RIM = 'float rimK=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.5);';
export const TINT = 'precision highp sampler2DArray;uniform sampler2DArray uPhoto;vec3 tint(vec3 p,vec3 n,float layer,float tile){vec3 q=p/tile,w=abs(n);vec2 k=w.y>.5?q.xz:(w.x>.5?q.zy:q.xy);if(layer==0.)k.x*=.5;return texture(uPhoto,vec3(k,layer)).rgb*4.;}'; // 0 brick, 1 asphalt, 2 concrete
export const FINISH = `{float tl=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)/max(.08,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));float ts=tl<.42?.3:(tl<1.05?.86:(tl<2.6?1.3:2.1));vec3 tc=diffuseColor.rgb*ts*mix(vec3(.82,.8,1.12),vec3(1.05,1.,.96),step(.42,tl))+totalEmissiveRadiance*.35;outgoingLight=mix(outgoingLight,tc,uToon*INKED);
// Heroes are lit like people in a film: a soft light near the lens, and the sky along their edges, so nobody turns into a black shape.
vec3 hE=normalize(vViewPosition),hN=normalize(normal);float hf=saturate(dot(hN,hE)),up=.55+.45*saturate(dot(hN,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));outgoingLight+=((diffuseColor.rgb+.012)*(.10+.2*hf)+vec3(.62,.8,1.)*(diffuseColor.rgb*.8+.05)*pow(1.-hf,2.6)*1.25*up)*(1.-uToon)*INKED;}`;
