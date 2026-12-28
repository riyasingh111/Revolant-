// The four sectors of open space: gas clouds, stars, a sun, planets, a black hole, rocks and dust.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, rocks } from './shared.js';
import { metal } from './ships.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
const N3 = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n3(p);p=p*2.07+3.7;a*=.5;}return s;}`;

// cloud colours a and b, sun colour, place and strength, planet kind, its place and size, rock colour, gate colours
export const LOOK = [
  { a: '#1c5a78', b: '#3a2a6a', gas: 0.55, sun: '#fff0d8', at: [-0.62, 0.34, -0.7], si: 4, planet: 0, dir: [0.62, -0.34, -0.71], size: 420, rock: '#8d8378', gate: ['#6fd8ff', '#ff9a4a'], station: true },
  { a: '#a8401c', b: '#5a1a3a', gas: 1, sun: '#ffc48a', at: [0.75, 0.22, -0.62], si: 4.4, planet: 1, dir: [-0.6, -0.1, -0.79], size: 330, rock: '#6a4a40', gate: ['#ffb05a', '#7fe0d8'] },
  { a: '#2f7a72', b: '#6a4a9a', gas: 0.7, sun: '#eaf4ff', at: [-0.4, 0.5, 0.2], si: 3.8, planet: 2, dir: [0.28, 0.1, -0.95], size: 300, rock: '#a9b4bc', gate: ['#8fffd8', '#ff6a5a'] },
  { a: '#5a3a24', b: '#1a2a5a', gas: 0.5, sun: '#ffd9a8', at: [0.2, 0.25, -0.95], si: 3.2, planet: 3, dir: [0.12, 0.13, -0.98], size: 300, rock: '#5a5458', gate: ['#c9a2ff', '#6fd8ff'] },
];

const WORLD_V = 'varying vec3 o,n,e;void main(){o=position;n=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';

export class Sky {
  constructor(renderer, scene, small) {
    this.renderer = renderer; this.scene = scene; this.small = small; this.sector = -1; const OCT = `#define OCT ${small ? 4 : 5}\n`;
    this.sun = new THREE.DirectionalLight('#ffffff', 4); scene.add(this.sun, this.sun.target);
    if (!small) { this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; }
    this.rim = new THREE.DirectionalLight('#88aaff', 0.9); scene.add(this.rim);
    this.clouds(); this.stars_(); this.sunDisc(); this.planets(OCT); this.rocks_(); this.dust_(); this.station_();
  }
  // The gas clouds are painted once per sector onto a cube around everything, so they cost nothing while flying.
  clouds() {
    this.cube = new THREE.WebGLCubeRenderTarget(this.small ? 512 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.eye = new THREE.CubeCamera(0.1, 10, this.cube); this.studio = new THREE.Scene(); this.pm = new THREE.PMREMGenerator(this.renderer);
    this.paint = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: V() }, sc: { value: new THREE.Color() }, gas: { value: 1 }, seed: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: '#define OCT 6\nvarying vec3 d;uniform vec3 a,b,s,sc;uniform float gas,seed;' + N3 + `
      void main(){vec3 n=normalize(d),q=n*1.7+seed;vec3 w=vec3(f3(q+1.7),f3(q+9.2),f3(q+4.4))-.5;float c=f3(q*1.3+w*2.4),e=f3(q*2.6-w*1.8+20.),dk=f3(q*3.4+w*3.+40.);
        float m=smoothstep(.38,.78,c)*gas,m2=smoothstep(.45,.85,e)*gas;vec3 o=vec3(.0035,.005,.011)+a*m*(.25+e*1.1)*.55+b*m2*(.3+c)*.5;o+=mix(a,vec3(1.),.35)*pow(m*e*1.55,4.)*1.1;o*=mix(1.,1.-smoothstep(.36,.62,dk),.75*gas);
        float g=max(dot(n,s),0.);o+=sc*(pow(g,9.)*.1+pow(g,90.)*.35);float bd=dot(n,normalize(vec3(.3,1.,.42)));float band=exp(-bd*bd*22.);o+=vec3(.5,.55,.7)*band*(.02+.27*pow(f3(n*9.+3.),2.5))*(1.-smoothstep(.3,.7,dk));gl_FragColor=vec4(o,1.);}` });
    this.studio.add(new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), this.paint));
  }
  stars_() {
    const R = rng(31), n = this.small ? 2200 : 4200, p = [], c = [], s = [], cc = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u), k = R() ** 7; p.push(Math.cos(a) * q * 1400, u * 1400, Math.sin(a) * q * 1400); cc.set(['#cfe0ff', '#ffffff', '#ffe2b8', '#ffc49a'][R() * 4 | 0]).multiplyScalar(0.5 + k * 5); c.push(cc.r, cc.g, cc.b); s.push(1.1 + k * 2.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 } }, vertexShader: 'attribute vec3 tint;attribute float s;uniform float px;varying vec3 c;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*px;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*(1.-smoothstep(.1,.5,d)),1.);}' })); this.stars.frustumCulled = false; this.stars.renderOrder = -9; this.scene.add(this.stars);
  }
  sunDisc() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), k = x.createRadialGradient(128, 128, 0, 128, 128, 128); k.addColorStop(0, '#fff'); k.addColorStop(0.06, '#fff'); k.addColorStop(0.1, 'rgba(255,255,255,.42)'); k.addColorStop(0.3, 'rgba(255,255,255,.1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 256, 256);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.disc.scale.setScalar(620); this.disc.renderOrder = -8; this.scene.add(this.disc);
  }
  planets(OCT) {
    const u = this.u = { l: { value: V(0, 0, 1) }, kind: { value: 0 }, t: { value: 0 }, sc: { value: new THREE.Color() } }, ball = new THREE.SphereGeometry(1, 96, 64); this.planet = new THREE.Group(); this.scene.add(this.planet);
    this.globe = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: u, vertexShader: WORLD_V, fragmentShader: OCT + 'varying vec3 o,n,e;uniform vec3 l,sc;uniform float kind,t;' + N3 + `
      void main(){vec3 N=normalize(n),E=normalize(e);float day=dot(N,l),li=smoothstep(-.08,.5,day);vec3 c,g=vec3(0.);float rim=pow(1.-max(dot(N,E),0.),3.);
        if(kind<.5){float h=f3(o*2.3+4.),h2=f3(o*7.+h*2.);float land=smoothstep(.485,.51,h+(h2-.5)*.16);vec3 sea=mix(vec3(.008,.035,.08),vec3(.02,.12,.17),smoothstep(.4,.49,h));vec3 gr=mix(vec3(.07,.12,.045),vec3(.27,.21,.12),smoothstep(.45,.7,h2));gr=mix(gr,vec3(.75,.78,.8),smoothstep(.72,.86,abs(o.y)+(h2-.5)*.25));c=mix(sea,gr,land);vec3 H=normalize(l+E);c+=sc*pow(max(dot(N,H),0.),90.)*(1.-land)*.9;
          vec3 q=o*3.1+vec3(t*.004,0.,0.);float w=f3(q+f3(q*2.)*1.3);float cl=smoothstep(.5,.72,w);c=mix(c,vec3(.8,.83,.86),cl*.92);float ct=smoothstep(.6,.75,n3(o*42.))*smoothstep(.52,.66,n3(o*13.+5.))*land*(1.-cl*.8);g=vec3(1.,.62,.28)*ct*(1.-smoothstep(-.14,.08,day))*1.6;c=c*li*sc*1.25+g+vec3(.25,.55,1.)*rim*(.12+li)*.85;}
        else if(kind<1.5){float h=f3(o*3.),h2=f3(o*9.+h*3.);float cr=1.-smoothstep(0.,.055,abs(h-.5+(h2-.5)*.18)),pool=smoothstep(.6,.72,h);c=mix(vec3(.05,.035,.032),vec3(.16,.1,.08),h2)*li*1.5*sc;float pu=.8+.2*sin(t*.5+h*20.);g=(vec3(3.2,.62,.1)*cr+vec3(2.4,.8,.16)*pool*(.4+h2))*pu;c+=g+vec3(1.,.32,.08)*rim*.7;}
        else{float w=f3(vec3(o.x*1.6,o.y*5.,o.z*1.6)),y=o.y*7.+(w-.5)*1.7;float b1=n3(vec3(y*1.5,1.,1.)),b2=n3(vec3(y*4.,7.,1.));float fine=f3(vec3(o.x*5.+w*2.,o.y*26.,o.z*5.));c=mix(vec3(.3,.46,.5),vec3(.78,.76,.68),b1);c=mix(c,vec3(.46,.4,.55),b2*.55)*(.75+fine*.5);float st=1.-smoothstep(0.,.17,length(vec2((atan(o.x,o.z)-.5)*.6,(o.y+.32)*1.7)));c=mix(c,vec3(.75,.42,.32),st*.7);c=c*li*sc*.95+vec3(.5,.85,.95)*rim*(.05+li)*.6;}
        gl_FragColor=vec4(c,1.);}` }));
    this.halo = new THREE.Mesh(ball, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, c: { value: new THREE.Color() } }, vertexShader: WORLD_V, fragmentShader: 'varying vec3 o,n,e;uniform vec3 l,c;void main(){float f=max(0.,-dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*pow(f*2.4,3.)*smoothstep(-.35,.6,dot(normalize(n),l)),1.);}' })); this.halo.scale.setScalar(1.07);
    this.rings = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.5, 160, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { l: u.l, sc: u.sc }, vertexShader: 'varying vec3 o,w;void main(){o=position;w=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 o,w;uniform vec3 l,sc;float h(float n){return fract(sin(n)*4375.5);}float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){float r=length(o.xy);float d=n1(r*34.)*.5+n1(r*110.)*.3+n1(r*9.)*.4;d*=smoothstep(1.35,1.42,r)*(1.-smoothstep(2.36,2.5,r))*(1.-(1.-smoothstep(0.,.02,abs(r-1.98)))*.95);float s=length(w)/length(o),k=dot(w,l);float sh=k<0.?smoothstep(.96,1.03,length(w-l*k)/s):1.;gl_FragColor=vec4(mix(vec3(.62,.58,.55),vec3(.86,.84,.8),n1(r*20.))*sc*(.05+sh*.85),d*.85);}` })); this.rings.rotation.set(-1.25, 0.32, 0);
    this.planet.add(this.globe, this.halo, this.rings);
    // A hole in the sky: light bends around it, and its disc shines both in front and over the top.
    this.hole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: u.t }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: OCT + 'varying vec2 u;uniform float t;' + N3 + `
      vec3 heat(float x){return mix(vec3(1.,.28,.06),mix(vec3(1.,.7,.34),vec3(1.,.95,.88),smoothstep(.55,1.,x)),smoothstep(0.,.55,x));}
      void main(){vec2 p=u*3.4;p=mat2(.97,-.24,.24,.97)*p;float r=length(p);
        vec2 q=vec2(p.x,p.y*7.2);float R=length(q),an=atan(q.y,q.x),tw=an-t*.5/(R*.35+.3);float sw=f3(vec3(cos(tw)*R*1.5,sin(tw)*R*1.5,R*2.));float front=(1.-smoothstep(1.9,3.25,R))*smoothstep(1.12,1.35,R)*(.35+1.3*sw);float dop=1.+.62*clamp(-p.x/1.6,-1.,1.);
        float a1=(r-1.24)*5.2,a2=(r-1.05)*30.;float arc=exp(-a1*a1)*(.55+.8*n3(vec3(p*3.,t*.3)))+exp(-a2*a2)*1.4;float hole=1.-smoothstep(.97,1.03,r);vec3 c=heat(.75-abs(r-1.2))*arc*dop*1.5*(1.-hole);float al=max(hole,clamp(arc,0.,1.));
        float hid=(p.y>0.&&r<1.05)?0.:1.;c+=heat(1.5-R*.45)*front*dop*2.2*hid;al=max(al,clamp(front*2.,0.,1.)*hid);c+=vec3(1.,.5,.2)*exp(-r*1.5)*.16*(1.-hole);gl_FragColor=vec4(c,al*(1.-smoothstep(2.9,3.4,max(abs(u.x),abs(u.y))*3.4)));}` })); this.hole.renderOrder = -5; this.scene.add(this.hole);
  }
  rocks_() {
    const R = rng(77), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3800; i++) { const k = R() ** 3 * 26 + 1, a = R() * 512, b = R() * 512, g = x.createRadialGradient(a, b, 0, a, b, k), v = R() < 0.55 ? 0 : 255; g.addColorStop(0, `rgba(${v},${v},${v},.34)`); g.addColorStop(0.8, `rgba(${255 - v},${255 - v},${255 - v},.1)`); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.fillRect(a - k, b - k, k * 2, k * 2); }
    const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 2); this.rockMat = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0.02, bumpMap: bump, bumpScale: 7, vertexColors: true });
    const dir = () => V(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    this.rockGeo = [0, 1, 2].map(() => {
      let g = new THREE.IcosahedronGeometry(1, this.small ? 9 : 16); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
      const p = g.attributes.position, q = V(), pits = Array.from({ length: 9 }, () => ({ d: dir(), r: 0.12 + R() * 0.36 })), f = Array.from({ length: 14 }, () => ({ d: dir(), w: 2 + R() * 9, o: R() * 6 })), cs = [], uv = [], st = V(0.75 + R() * 0.5, 0.7 + R() * 0.4, 0.8 + R() * 0.5);
      for (let i = 0; i < p.count; i++) {
        q.fromBufferAttribute(p, i); uv.push(Math.atan2(q.x, q.z) / 6.283 + 0.5, Math.acos(clamp(q.y, -1, 1)) / 3.14159); let h = 1, sh = 1; for (const o of f) h += Math.abs(Math.sin(q.dot(o.d) * o.w + o.o)) * 0.5 / o.w - 0.05;
        for (const o of pits) { const d = q.distanceTo(o.d) / o.r; if (d < 1.25) { if (d < 1) { h -= (1 - d * d) * o.r * 0.34; sh = Math.min(sh, 0.7 + d * 0.3); } h += Math.exp(-(((d - 1) * 8) ** 2)) * o.r * 0.07; } }
        const v = sh * (0.72 + R() * 0.2); cs.push(v, v, v); q.multiply(st).multiplyScalar(h); p.setXYZ(i, q.x, q.y, q.z);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
    }); this.belts = new THREE.Group(); this.scene.add(this.belts); this.list = [];
  }
  dust_() { // streaks past, so speed can be felt
    const R = rng(5), n = this.small ? 260 : 520, p = [], e = []; for (let i = 0; i < n; i++) { const a = [R() * 160, R() * 160, R() * 160]; p.push(...a, ...a); e.push(0, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1)); this.du = { c: { value: V() }, v: { value: V() } };
    this.dust = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.du, vertexShader: 'attribute float e;uniform vec3 c,v;varying float a;void main(){vec3 q=mod(position-c,160.)-80.;float L=length(q);a=(1.-smoothstep(45.,80.,L))*smoothstep(4.,12.,L)*(1.-e*.9);q+=c+(e-.5)*(v*.03+vec3(0.,.12,0.));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.55,.65,.75)*a,1.);}' })); this.dust.frustumCulled = false; this.scene.add(this.dust);
  }
  station_() { // the ring station above Volthaven, always too far to touch
    const R = rng(9), idx = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }, put = (g, x, y, z) => idx(g.translate(x, y, z));
    const hulls = [idx(new THREE.TorusGeometry(100, 9, 14, 120)), idx(new THREE.TorusGeometry(100, 3, 8, 120).scale(1.12, 1.12, 2.4)), idx(new THREE.CylinderGeometry(13, 13, 74, 24).rotateX(Math.PI / 2)), put(new THREE.SphereGeometry(21, 28, 20), 0, 0, -8)], lights = [];
    for (let i = 0; i < 6; i++) hulls.push(idx(new THREE.CylinderGeometry(3, 3, 100, 10).translate(0, 50, 0).rotateZ(i / 6 * 6.283)));
    for (let i = 0; i < 260; i++) { const a = i / 260 * 6.283, k = i % 3 - 1; if (R() < 0.7) lights.push(new THREE.BoxGeometry(1.6, 0.7, 0.7).translate(0, 91.3, k * 3.4).rotateZ(a)); if (R() < 0.6) lights.push(new THREE.BoxGeometry(1.5, 0.8, 0.8).translate(0, 100 + k * 3, 9).rotateZ(a)); }
    this.station = new THREE.Group(); this.station.add(new THREE.Mesh(mergeGeometries(hulls), metal('#b9bfc4', { metalness: 0.5 })), new THREE.Mesh(mergeGeometries(lights), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(2) }))); this.station.position.set(-470, 130, -520); this.station.rotation.set(0.5, 0.7, 0); this.scene.add(this.station);
  }

  set(i) {
    if (i === this.sector) return; this.sector = i; const L = this.look = LOOK[i], l = this.light = V(...L.at).normalize(), u = this.paint.uniforms, r = this.renderer; u.a.value.set(L.a); u.b.value.set(L.b); u.s.value.copy(l); u.sc.value.set(L.sun); u.gas.value = L.gas; u.seed.value = i * 7.3 + 2;
    const tone = r.toneMapping, was = r.getRenderTarget(); r.toneMapping = THREE.NoToneMapping; this.eye.update(r, this.studio); this.env?.dispose(); this.env = this.pm.fromCubemap(this.cube.texture); r.toneMapping = tone; r.setRenderTarget(was);
    this.scene.background = this.cube.texture; this.scene.environment = this.env.texture; this.scene.environmentIntensity = 3.2;
    this.sun.color.set(L.sun); this.sun.intensity = L.si; this.rim.color.set(L.a).lerp(new THREE.Color('#ffffff'), 0.4); this.rim.position.copy(l).multiplyScalar(-1).setY(0.5); this.disc.material.color.set(L.sun).multiplyScalar(3.2); this.disc.visible = L.planet !== 3; this.u.l.value.copy(l); this.u.kind.value = L.planet; this.u.sc.value.set(L.sun); this.planet.visible = L.planet < 3; this.hole.visible = L.planet === 3; this.rings.visible = L.planet === 2; this.halo.material.uniforms.c.value.set(['#5aa8ff', '#ff6a2a', '#9fe0e8', '#000'][L.planet]); this.station.visible = !!L.station; this.rockMat.color.set(L.rock);
    for (const m of [...this.belts.children]) { m.removeFromParent(); m.dispose(); } this.list = rocks(i); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), by = [[], [], []]; this.list.forEach((o, k) => by[k % 3].push(o));
    by.forEach((a, k) => { const m = new THREE.InstancedMesh(this.rockGeo[k], this.rockMat, a.length); a.forEach((o, j) => { E.set(o.s * 20, o.s * 47, o.s * 9); m.setMatrixAt(j, M.compose(V(o.x, o.y, o.z), Q.setFromEuler(E), V(o.r, o.r, o.r))); }); m.frustumCulled = false; this.belts.add(m); });
  }
  // After the camera has settled: far things keep their distance.
  place(camera, me, vel, t) {
    const c = camera.position, L = this.look, d = V(...L.dir).normalize(); this.u.t.value = t; this.stars.position.copy(c); this.stars.material.uniforms.px.value = this.renderer.getPixelRatio() * 1.25; this.disc.position.copy(c).addScaledVector(this.light, 1300); this.planet.position.copy(d).multiplyScalar(1080).addScaledVector(c, 0.86); this.planet.scale.setScalar(L.size); this.globe.rotation.y = t * 0.004; this.hole.position.copy(d).multiplyScalar(1000).addScaledVector(c, 0.9); this.hole.quaternion.copy(camera.quaternion); this.hole.scale.setScalar(L.size * 3.4); this.station.rotation.z = t * 0.02; this.du.c.value.copy(c); this.du.v.value.copy(vel); this.sun.target.position.copy(me); this.sun.position.copy(me).addScaledVector(this.light, 30);
  }
  // How far a straight line gets before a rock stops it.
  ray(a, d, max) { let best = max; for (const o of this.list) { const x = o.x - a.x, y = o.y - a.y, z = o.z - a.z, b = x * d.x + y * d.y + z * d.z; if (b < 0) continue; const q = x * x + y * y + z * z - b * b, r = o.r * 0.95; if (q < r * r) best = Math.min(best, Math.max(0, b - Math.sqrt(r * r - q))); } return best; }
}
