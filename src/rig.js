// Turns a character built from a hundred small meshes into one or two skinned meshes.
// The groups that animate stay as they are and become the joints, so animation code does not change.
// Why: the slow part of a crowd is the number of draw calls, not the number of triangles.
import * as THREE from 'three';
import { GLSL, RELIEF, RIM, FINISH } from './surface.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NONE = new THREE.Matrix4().makeScale(0, 0, 0), I = new THREE.Matrix4(), cache = new Map();

// A joint hidden with .visible (a holstered sword, an unused mouth) collapses to nothing.
class Joints extends THREE.Skeleton {
  constructor(bones, top) { super(bones, bones.map(() => I)); this.top = top; }
  update() {
    const m = this.boneMatrices;
    for (let i = 0; i < this.bones.length; i++) { let o = this.bones[i], on = true; while (o && on) { on = o.visible; if (o === this.top) break; o = o.parent; } (on ? this.bones[i].matrixWorld : NONE).toArray(m, i * 16); }
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

// One material for every plain part. Colour and surface travel with the vertices: mt = roughness, metalness, glow, inked.
let plain;
function plainMaterial(TOON) {
  if (plain) return plain;
  plain = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }); plain.userData.shared = true;
  plain.onBeforeCompile = s => {
    s.uniforms.uToon = TOON; s.uniforms.uRelief = RELIEF;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mt;varying vec4 vMt;varying vec3 vB,vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt=mt;vB=position;vBn=normal;');
    // Roughness and metalness say what a part is: metal scratches and dulls at its high spots, leather and cloth keep their grain.
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uToon;varying vec4 vMt;varying vec3 vB,vBn;' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat isH=step(.2,vMt.z)*step(vMt.z,.6),isG=step(.6,vMt.z),isM=smoothstep(.25,.45,vMt.y),mt_=isM>.5?(vMt.x>.42?11.:2.):(vMt.x>.86?6.:(vMt.x>.72?5.:1.));vec3 bn_=normalize(vBn);vec4 rl=vec4(0.,0.,0.,.5);float grime=.5;float isO=step(.1,vMt.z)*(1.-step(.2,vMt.z)),vein=0.;if(isO>.5){float a=abs(n3(vB*5.5)-.5),b=abs(n3(vB*13.+3.)-.5);vein=max(smoothstep(.022,.002,a),smoothstep(.02,.004,b)*.6*smoothstep(.12,.0,a));grime=n3(vB*30.);}else if(isH+isG<.5){rl=slope(vB,bn_,mt_,isM>.5?.34:.24);grime=n3(vB*26.)*.6+n3(vB*85.)*.4;diffuseColor.rgb=mix(diffuseColor.rgb,film(diffuseColor.rgb),1.-uToon);diffuseColor.rgb*=mix(mt_>5.5?mix(.74,1.12,rl.w):mix(mix(.5,1.42,rl.w),mix(.86,1.06,rl.w),uToon),mix(1.05,.55,smoothstep(.5,.78,grime)),isM*.6);}')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=1.-.72*isH;material.specularF90*=1.-.8*isH;')
      .replace('#include <normal_fragment_maps>', '{float near=smoothstep(14.,3.,length(vViewPosition))*(1.-isG);if(near>.001&&isH+isO<.5)normal=bend(normal,-vViewPosition,vB,rl.xyz*near*(isM>.5?.55:mix(1.3,.4,uToon)));}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMt.x+(isM>.5?(.55-rl.w)*.5+.22*smoothstep(.45,.75,grime)-.04:(.5-rl.w)*.25),.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=isM>.5?min(1.,vMt.y*1.55):vMt.y*.5;')
      .replace('#include <emissivemap_fragment>', RIM + 'totalEmissiveRadiance+=(diffuseColor.rgb*.7+.05)*rimK*.42*vMt.w*(1.-isH*.9)*(1.-isO*.5)+vec3(2.6,.62,.16)*vein*(1.-uToon);')
      .replace('#include <opaque_fragment>', FINISH.replaceAll('INKED', 'vMt.w') + 'if(vMt.z>.6)outgoingLight=diffuseColor.rgb;\n#include <opaque_fragment>');
  };
  return plain;
}

function part(mesh, matrix, joint, textured) {
  const src = mesh.geometry, mat = mesh.material; let g = mat.flatShading && src.index ? src.toNonIndexed() : src.clone();
  for (const k of Object.keys(g.attributes)) if (!(k === 'position' || k === 'normal' || (textured && k === 'uv') || (k === 'color' && !textured && mat.vertexColors))) g.deleteAttribute(k);
  g.morphAttributes = {}; g.clearGroups(); g.applyMatrix4(matrix); const n = g.attributes.position.count;
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  if (matrix.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
  if (mat.flatShading) g.computeVertexNormals();
  const fill = (k, size, T, v, norm) => { const a = new T(n * size); for (let i = 0; i < n; i++) a.set(v, i * size); g.setAttribute(k, new THREE.BufferAttribute(a, size, norm)); };
  fill('skinIndex', 4, Uint8Array, [joint, 0, 0, 0]); fill('skinWeight', 4, Uint8Array, [255, 0, 0, 0], true);
  if (!textured) { const c = mat.color, glow = !!mat.isMeshBasicMaterial; if (!g.attributes.color) fill('color', 3, Float32Array, [c.r, c.g, c.b]); fill('mt', 4, Uint8Array, [(mat.roughness ?? 1) * 255, (mat.metalness ?? 0) * 255, glow ? 255 : mat.userData.hair ? 110 : mat.userData.glass ? 38 : 0, mat.userData.rim ? 255 : 0], true); }
  return g;
}

// A lighter copy for distance: points that land in the same small cell become one, and triangles that collapse disappear.
export function simplify(g, cell) {
  const p = g.attributes.position.array, nm = g.attributes.normal.array, uv = g.attributes.uv?.array, c = g.attributes.color?.array, j = g.attributes.skinIndex.array, ix = g.index.array, n = p.length / 3, to = new Uint32Array(n), first = [], sum = [], seen = new Map(), q = v => Math.round(v / cell);
  for (let i = 0; i < n; i++) {
    const a = i * 3, k = j[i * 4] + ',' + q(p[a]) + ',' + q(p[a + 1]) + ',' + q(p[a + 2]) + (c ? ',' + c[a].toFixed(2) + ',' + c[a + 1].toFixed(2) + ',' + c[a + 2].toFixed(2) : uv ? ',' + Math.round(uv[i * 2] * 12) : '');
    let t = seen.get(k); if (t === undefined) { seen.set(k, t = first.length); first.push(i); sum.push([0, 0, 0, 0, 0, 0, 0]); } to[i] = t;
    const s = sum[t]; for (let e = 0; e < 3; e++) { s[e] += p[a + e]; s[e + 3] += nm[a + e]; } s[6]++;
  }
  const out = new THREE.BufferGeometry(), m = first.length;
  for (const k in g.attributes) { const o = g.attributes[k], z = o.itemSize, a = new o.array.constructor(m * z); for (let i = 0; i < m; i++) for (let e = 0; e < z; e++) a[i * z + e] = k === 'position' ? sum[i][e] / sum[i][6] : k === 'normal' ? sum[i][e + 3] / (Math.hypot(sum[i][3], sum[i][4], sum[i][5]) || 1) * (o.array instanceof Int8Array ? 127 : 1) : o.array[first[i] * z + e]; out.setAttribute(k, new THREE.BufferAttribute(a, z, o.normalized)); }
  const I2 = [], done = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], d = to[ix[i + 2]]; if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (done.has(k)) continue; done.add(k); I2.push(a, b, d); }
  out.setIndex(I2); return out;
}

// top: the group holding the body. keep: meshes that are moved or hidden by name; they become joints too.
// apart: meshes that must stay ordinary (cloth that ripples, a core that changes material).
export function rig(key, host, top, { keep = [], apart = [], radius = 2.4, height = 1.1, TOON }) {
  const named = new Set(keep), alone = new Set(apart), bones = [], at = new Map(), meshes = [];
  top.traverse(o => { if (o.isMesh && !alone.has(o)) meshes.push(o); });
  const joint = o => { if (!at.has(o)) { at.set(o, bones.length); bones.push(o); } return at.get(o); };
  const plan = meshes.map(m => { const own = named.has(m) || m.children.length > 0; return [m, own, joint(own ? m : m.parent)]; });
  let made = cache.get(key);
  if (!made) {
    const by = new Map();
    for (const [m, own, j] of plan) { const tex = !!m.material.map, k = tex ? m.material : 'plain'; if (!own) m.updateMatrix(); if (!by.has(k)) by.set(k, []); by.get(k).push(part(m, own ? I : m.matrix, j, tex)); }
    made = [...by].map(([k, list]) => { const mat = k === 'plain' ? plainMaterial(TOON) : k; mat.userData.shared = true; const g = mergeGeometries(list); list.forEach(p => p.dispose()); return [g, mat, []]; }); cache.set(key, made);
    const jobs = made.flatMap(e => [1, 2].map(n => () => { e[2][n] ||= simplify(e[0], [0, 0.024, 0.05][n]); })), step = () => { jobs.shift()?.(); if (jobs.length) later(step); }, later = globalThis.requestIdleCallback || (f => setTimeout(f, 60)); later(step); // ready before they are needed
  }
  const skeleton = new Joints(bones, top), sphere = new THREE.Sphere(new THREE.Vector3(0, height, 0), radius);
  for (const [m, own] of plan) if (own) m.layers.disableAll(); else m.removeFromParent();
  const skins = made.map(([g, mat]) => { const s = new THREE.SkinnedMesh(g, mat); s.bind(skeleton, I); s.boundingSphere = sphere; s.castShadow = s.receiveShadow = true; host.add(s); return s; });
  // Simpler shapes are made the first time someone is seen from that far away.
  let level = 0; const own = [...skins], cell = [0, 0.024, 0.05], detail = distance => { const want = distance > 26 ? 2 : distance > 11 ? 1 : 0; if (want === level) return; level = want; own.forEach((s, i) => { const [g, , far] = made[i]; s.geometry = want ? (far[want] ||= simplify(g, cell[want])) : g; s.castShadow = want < 2 || distance < 45; }); };
  return { skeleton, skins, detail };
}
