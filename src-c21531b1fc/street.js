// Things that stand and move in the street: cars, trees and passers-by.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './shared.js';

const mix = (a, b, k) => a + (b - a) * k, cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------- Cars ----------
const belt = z => 0.76 + 0.2 * sm(-2.3, -0.9, z) + 0.02 * sm(-0.9, 1, z) - 0.05 * sm(1.7, 2.3, z);
const roofAt = z => (z < -1.05 ? 0 : z < -0.3 ? sm(-1.35, -0.2, z) ** 0.9 : z < 0.7 ? 1 : 1 - sm(0.45, 1.85, z)) * 0.47;
function shell(NZ = 56, NS = 30) {
  const P = [], X = [], ring = (z, squash) => {
    const b = belt(z), g = roofAt(z), k = Math.abs(z) / 2.28, hw = 0.9 * (1 - 0.13 * k ** 6) + 0.03 * (Math.exp(-(((z - 1.4) / 0.42) ** 2)) + Math.exp(-(((z + 1.4) / 0.42) ** 2))), lowY = 0.27 + 0.09 * k ** 8, row = [];
    for (let i = 0; i <= NS; i++) { const v = i / NS; let x, y; if (v < 0.42) { const q = v / 0.42; y = mix(lowY, b - 0.03, q); x = hw * (1 - 0.045 * ((y - 0.6) / 0.32) ** 2 - 0.07 * (1 - sm(0, 0.18, q))); } else if (v < 0.72) { const q = (v - 0.42) / 0.3, e = q ** 0.8; x = mix(hw - 0.045, hw * mix(0.86, 0.69, g / 0.47), e); y = b - 0.03 * (1 - sm(0, 0.15, q)) + (g + 0.012) * sm(-0.08, 1.12, q); } else { const q = (v - 0.72) / 0.28; x = hw * mix(0.86, 0.69, g / 0.47) * (1 - q); y = b + g + 0.012 + 0.035 * Math.sin(q * Math.PI / 2); } row.push([x * squash, mix(0.58, y, squash)]); }
    for (let i = 0; i < NS; i++) P.push(row[i][0], row[i][1], z); for (let i = NS; i >= 0; i--) P.push(-row[i][0], row[i][1], z);
  };
  const W = NS * 2 + 1; ring(-2.3, 0.02); ring(-2.3, 0.8); ring(-2.29, 0.94); for (let i = 0; i <= NZ; i++) ring(-2.24 + 4.48 * i / NZ, 1); ring(2.29, 0.94); ring(2.3, 0.8); ring(2.3, 0.02);
  const rows = P.length / 3 / W; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; X.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals(); return g;
}
const tint = (g, c, m, r) => { const n = g.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function wheel() {
  const s = [[0.24, -0.13], [0.35, -0.125], [0.385, -0.09], [0.39, 0], [0.385, 0.09], [0.35, 0.125], [0.24, 0.13]].map(p => new THREE.Vector2(...p)), parts = [tint(new THREE.LatheGeometry(s, 36).rotateZ(Math.PI / 2), '#0e0e0f')];
  for (const q of [-1, 1]) { parts.push(tint(new THREE.TorusGeometry(0.245, 0.014, 8, 36).rotateY(Math.PI / 2).translate(q * 0.115, 0, 0), '#b9bec4'), tint(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateZ(Math.PI / 2).translate(q * 0.11, 0, 0), '#9aa0a6'), tint(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 30).rotateZ(Math.PI / 2).translate(q * 0.06, 0, 0), '#1a1b1d')); for (let i = 0; i < 5; i++) for (const e of [-0.12, 0.12]) parts.push(tint(new THREE.BoxGeometry(0.022, 0.21, 0.026).translate(q * 0.1, 0.135, 0).rotateX(i * Math.PI * 0.4 + e), '#aab0b6')); }
  return mergeGeometries(parts);
}
// The same car in one piece with fewer points, for the ones that stay parked.
export function parkedCar() {
  const body = shell(20, 13), tyre = (r, w, c) => tint(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), c), mark = (g, k) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; g.setAttribute('wheel', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }, parts = [mark(body, 0)];
  for (const x of [-0.79, 0.79]) for (const z of [-1.4, 1.4]) for (const g of [tyre(0.385, 0.24, '#0e0e0f'), tyre(0.24, 0.26, '#7d8388'), tyre(0.07, 0.28, '#2a2c2e')]) parts.push(mark(g.translate(x, 0.385, z), 1)); return mergeGeometries(parts);
}
parkedCar.paint = () => { carMesh(0); const base = [...carMesh.mats.values()][0], m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.26, metalness: 0.4, side: THREE.DoubleSide }); m.onBeforeCompile = s => { base.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('varying vec3 vB,vBn;', 'varying vec3 vB,vBn;attribute float wheel;attribute vec3 color;varying float vWh;varying vec3 vCol;').replace('vB=position;vBn=normal;', 'vB=position;vBn=normal;vWh=wheel;vCol=color;\n#ifdef USE_INSTANCING_COLOR\nif(wheel<.5)vCol*=instanceColor;\n#endif\n'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vB,vBn;', 'varying vec3 vB,vBn;varying float vWh;varying vec3 vCol;').replace('if(ax>.5&&length', 'if(vWh<.5&&ax>.5&&length').replace('diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.018),glass);', 'diffuseColor.rgb=vCol;if(vWh>.5)glass=groove=head=tail=dark=chrome=plate=0.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.018),glass);').replace('totalEmissiveRadiance+=vec3(2.6', 'if(vWh<-1.)totalEmissiveRadiance+=vec3(2.6'); }; m.customProgramCacheKey = () => 'parked'; return m; };
const PAINT = ['#101215', '#d9dbda', '#5a0f12', '#e0a21a', '#8b9196', '#16263f', '#26382f', '#e0a21a', '#3b3e42', '#7a1a10'];
export function carMesh(c) {
  const g = new THREE.Group(), body = carMesh.shell ||= shell(), wheels = carMesh.wheel ||= wheel(), mats = carMesh.mats ||= new Map(), key = PAINT[Math.floor(c * PAINT.length) % PAINT.length];
  if (!mats.has(key)) {
    const m = new THREE.MeshPhysicalMaterial({ color: key, roughness: 0.34, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vBn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vBn;float bx(vec2 p,vec2 c,vec2 h,float r){vec2 d=abs(p-c)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}')
        .replace('#include <color_fragment>', `float ax=abs(vB.x),y=vB.y,z=vB.z,az=abs(abs(z)-1.4);if(ax>.5&&length(vec2(az,y-.37))<.445)discard;
        float rim_=ax>.5?smoothstep(.475,.455,length(vec2(az,y-.37))):0.;
        float k=clamp((y-.97)/.45,0.,1.),zf=-1.12+k*.8,zr=1.72-k*.92;bool sideW=abs(vBn.x)>.55;float sg=max(max(zf+.12-z,z-zr+.16),max(.985-y,y-1.385));sg=max(sg,.028-abs(z-.14));float wg=max(ax-mix(.76,.58,k),max(.97-y,y-1.425));if(!sideW&&z>.5)wg=max(wg,max(1.03-y,ax-mix(.72,.56,k)));float glass=smoothstep(.004,-.004,sideW?sg:(abs(vBn.z)>.18&&y>.95&&z>-1.25&&z<1.75?wg:1.));
        float groove=9.;if(ax>.55&&y>.33&&y<.985){groove=min(groove,min(abs(z+.8),min(abs(z-.14),abs(z-1.02))));groove=max(groove,step(z,-.82)*9.);}if(y>.7&&z<-1.02&&vBn.y>.5)groove=min(groove,min(abs(ax-.72),abs(z+1.08)));if(z>1.72&&vBn.y>.5)groove=min(groove,abs(ax-.68));if(ax>.55)groove=min(groove,abs(y-.36));groove=smoothstep(.009,.003,groove);
        float head=0.,tail=0.,dark=0.,chrome=0.,plate=0.;if(z<-1.98){head=smoothstep(.006,-.004,bx(vec2(ax,y),vec2(.64,.665),vec2(.2,.042),.03));dark=smoothstep(.006,-.004,bx(vec2(vB.x,y),vec2(0.,.5),vec2(.56,.075),.03));chrome=dark*step(.72,fract(y*32.));plate=smoothstep(.004,-.004,bx(vec2(vB.x,y),vec2(0.,.39),vec2(.2,.045),.01));}
        if(z>1.98){tail=smoothstep(.006,-.004,bx(vec2(ax,y),vec2(.6,.78),vec2(.26,.034),.02));plate=smoothstep(.004,-.004,bx(vec2(vB.x,y),vec2(0.,.62),vec2(.22,.05),.01));dark=smoothstep(.01,-.01,y-.44);}
        chrome=max(chrome,ax>.6?smoothstep(.006,.0,bx(vec2(z,y),vec2(z<.14?-.02:.86,.83),vec2(.085,.011),.01)):0.);dark=max(dark,max(rim_,step(y,.35)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.018),glass);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),max(dark,groove*.9)*(1.-glass));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65),max(chrome,plate*.8));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.02,.01),tail);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),head);if(!gl_FrontFacing)diffuseColor.rgb=vec3(.006);diffuseColor.rgb*=mix(.45,1.,smoothstep(.25,.7,y));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.05,max(glass,head)),.75,max(dark*(1.-chrome),groove));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(metalness,0.,max(max(glass,dark),max(head,tail)));metalnessFactor=max(metalnessFactor,chrome);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(2.6,2.3,1.8)*head*smoothstep(.16,.02,abs(ax-.64))+vec3(2.2,.09,.04)*tail;');
    };
    m.customProgramCacheKey = () => 'car'; mats.set(key, m);
  }
  const tyre = carMesh.tyre ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.5 });
  g.add(new THREE.Mesh(body, mats.get(key))); g.userData.wheels = [];
  for (const x of [-0.79, 0.79]) for (const z of [-1.4, 1.4]) { const w = new THREE.Mesh(wheels, tyre); w.position.set(x, 0.385, z); g.add(w); g.userData.wheels.push(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // Far away, a plainer body and plain wheels.
  const lowBody = carMesh.lowBody ||= shell(20, 13), lowWheel = carMesh.lowWheel ||= mergeGeometries([[0.385, 0.24, '#0e0e0f'], [0.24, 0.26, '#8d9398'], [0.07, 0.28, '#2a2c2e']].map(([r, w, c]) => tint(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), c)));
  let far = false; g.userData.detail = d => { const want = d > 30; if (want === far) return; far = want; g.children.forEach((o, i) => { if (o.isMesh && (o.geometry === body || o.geometry === lowBody)) o.geometry = far ? lowBody : body; else if (g.userData.wheels.includes(o)) o.geometry = far ? lowWheel : wheels; }); }; return g;
}

// ---------- Trees: one crown of a few hundred folded leaves ----------
export function crown(seed, count = 1000, big = 1) {
  const r = rng(seed), P = [], N = [], C = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), puffs = Array.from({ length: 9 }, () => [(r() - 0.5) * 1.5, (r() - 0.35) * 1.2, (r() - 0.5) * 1.5, 0.42 + r() * 0.34]);
  for (let i = 0; i < count; i++) { const f = puffs[i % 9]; n.set(r() - 0.5, r() - 0.42, r() - 0.5).normalize(); p.set(f[0], f[1], f[2]).addScaledVector(n, f[3] * (0.72 + r() * 0.4)); a.set(r() - 0.5, r() - 0.6, r() - 0.5).normalize(); b.crossVectors(a, n).normalize(); const L = (0.075 + r() * 0.075) * big, sh = (0.35 + 0.65 * cl((p.y + 0.9) / 1.9)) * (0.7 + r() * 0.6), q = [[0, 0], [0.5, 0.42], [1, 0], [0.5, -0.42]].map(([u, v]) => [p.x + a.x * L * u + b.x * L * v, p.y + a.y * L * u + b.y * L * v - Math.abs(v) * 0.03, p.z + a.z * L * u + b.z * L * v]); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); N.push(n.x * 0.8 + p.x * 0.3, n.y * 0.8 + 0.35, n.z * 0.8 + p.z * 0.3); C.push(sh, sh, sh * 0.8); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
export function trunk() { // tapers, leans and forks
  const parts = [], limb = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 8, 1, true); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); parts.push(g); }, v = (x, y, z) => new THREE.Vector3(x, y, z);
  limb(v(0, 0, 0), v(0.05, 0.62, 0.02), 0.15, 0.1); limb(v(0.05, 0.6, 0.02), v(-0.05, 1.05, 0.03), 0.1, 0.05); for (const [x, y, z] of [[0.6, 1.02, 0.2], [-0.55, 1, 0.3], [0.05, 1.04, -0.6], [-0.4, 1.08, -0.35]]) limb(v(0.04, 0.58, 0.02), v(x, y, z), 0.06, 0.02); return mergeGeometries(parts);
}

// ---------- Passers-by ----------
// g: a shape from flesh.js walker(). Stride follows the distance covered, so feet do not slide.
export function crowd(geo, count) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85 }), g = geo.clone(), step = new THREE.InstancedBufferAttribute(new Float32Array(count), 1), skin = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3), legs = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3), hair = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  g.setAttribute('aStep', step); g.setAttribute('aSkin', skin); g.setAttribute('aLegs', legs); g.setAttribute('aHair', hair);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aStep,tag;attribute vec3 aSkin,aLegs,aHair,limb;vec3 swing(vec3 p,vec2 o,float a){float c=cos(a),s=sin(a);p.yz-=o;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p.yz+=o;return p;}')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=tag<.5?aSkin:(tag<1.5?vColor.rgb:(tag<2.5?aLegs:(tag<3.5?vec3(.02,.016,.014):aHair)));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{float s=sin(aStep),sg=sign(limb.x);transformed=swing(transformed,vec2(.52,.0),-abs(limb.z)*max(0.,cos(aStep)*sg)*.95);transformed=swing(transformed,vec2(.95,0.),limb.x*s*.48);transformed=swing(transformed,vec2(1.46,0.),-limb.y*s*.42);transformed.y+=abs(cos(aStep))*.025-.02;}');
  };
  const mesh = new THREE.InstancedMesh(g, m, count); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return { mesh, step, skin, legs, hair };
}
