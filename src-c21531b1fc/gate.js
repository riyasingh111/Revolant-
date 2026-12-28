// The way between universes: a ring you can walk or fly through, and the tunnel on the other side of it.
import * as THREE from 'three';
import { metal } from './ships.js';

const SWIRL = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float f2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export class Gate {
  constructor(r, a = '#6fd8ff', b = '#b46bff') {
    this.r = r; const g = this.root = new THREE.Group(); this.u = { t: { value: 0 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, open: { value: 0 } };
    this.steel = metal('#4a525c', { metalness: 0.8, roughness: 0.5 }); this.ring = new THREE.Group(); g.add(this.ring);
    this.band = new THREE.TorusGeometry(r * 1.06, r * 0.045, 12, 90); this.claw = new THREE.BoxGeometry(r * 0.2, r * 0.34, r * 0.24); this.ring.add(new THREE.Mesh(this.band, this.steel));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(this.claw, this.steel), k = i / 9 * 6.283; m.position.set(Math.cos(k) * r * 1.1, Math.sin(k) * r * 1.1, 0); m.rotation.z = k - Math.PI / 2; this.ring.add(m); }
    this.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(a).multiplyScalar(3), fog: false }); this.thin = new THREE.TorusGeometry(r * 0.99, r * 0.014, 8, 90); g.add(new THREE.Mesh(this.thin, this.glow));
    this.disc = new THREE.CircleGeometry(r, 72); this.film = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float t,open;uniform vec3 a,b;${SWIRL}
      void main(){float r=length(p),k=atan(p.y,p.x);float tw=k+2.6/(r+.25)-t*.9;vec2 q=vec2(cos(tw),sin(tw))*(r*1.7+.4);float f=f2(q*2.1+t*.25),g=f2(q*5.+9.-t*.4);
        vec3 c=mix(a*.25,b*.5,smoothstep(.2,.8,f));c+=a*pow(g,3.)*2.6;c+=vec3(1.)*pow(f*g*2.1,5.)*1.4;c+=mix(a,vec3(1.),.5)*pow(1.-min(r,1.),3.)*2.2;c+=a*smoothstep(.8,1.,r)*1.5;gl_FragColor=vec4(c,(1.-smoothstep(.97,1.,r))*open*(.72+.28*f));}` }); g.add(new THREE.Mesh(this.disc, this.film));
  }
  tint(a, b) { this.u.a.value.set(a); this.u.b.value.set(b); this.glow.color.set(a).multiplyScalar(3); }
  update(dt, t) { this.u.t.value = t; this.u.open.value = Math.min(1, this.u.open.value + dt * 0.9); this.ring.rotation.z = t * 0.25; const k = 1 - (1 - this.u.open.value) ** 3; this.root.scale.setScalar(Math.max(0.01, k)); }
  dispose() { this.root.removeFromParent(); for (const o of [this.band, this.claw, this.thin, this.disc, this.film, this.glow, this.steel]) o.dispose(); }
}

// The jump itself: light pours past, everything behind it changes, and you come out somewhere else.
export class Warp {
  constructor(calm) {
    this.calm = calm; this.t = 9; this.len = 1.9; this.u = { t: { value: 0 }, k: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 60, 40, 1, true).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float t,k;uniform vec3 a,b;${SWIRL}
      void main(){float d=-p.z,an=atan(p.y,p.x)/6.2832+.5;float w=an+sin(d*.12+t)*.03;vec3 c=mix(a,b,f2(vec2(sin(an*6.2832)*2.,d*.16-t*5.)))*.32*(.35+f2(vec2(cos(an*6.2832)*3.,d*.3-t*9.)));
        for(int i=0;i<2;i++){float n=i==0?46.:90.;vec2 g=vec2(w*n,d*(i==0?.05:.09)-t*(i==0?2.6:4.));vec2 c0=floor(g);float h=h2(c0+float(i)*9.);vec2 f=fract(g);float s=step(.62,h)*(1.-smoothstep(.1,.5,abs(f.x-.5)))*smoothstep(0.,.25,f.y)*(1.-smoothstep(.5,1.,f.y));c+=mix(mix(a,b,fract(h*7.)),vec3(1.),.45)*s*1.5;}
        c+=mix(a,vec3(1.),.25)*(smoothstep(12.,30.,d)*.35+pow(smoothstep(14.,30.,d),4.)*(.5+k*1.6));c=mix(c,mix(a,vec3(1.),.5)*1.5,pow(k,16.));gl_FragColor=vec4(c,smoothstep(0.,.45,k));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 999; this.mesh.visible = false;
  }
  get busy() { return this.t < this.len; }
  // swap runs at the brightest moment, when nothing behind the light can be seen.
  go(scene, a, b, swap) { if (this.swap) this.swap(); this.u.a.value.set(a); this.u.b.value.set(b); this.t = 0; this.swap = swap; scene.add(this.mesh); this.mesh.visible = true; }
  update(camera, dt) {
    if (!this.mesh.visible) return 0; this.t += dt; const mid = this.len * 0.5; if (this.t >= mid && this.swap) { const f = this.swap; this.swap = null; f(); }
    const k = Math.max(0, 1 - Math.abs(this.t - mid) / mid); this.u.k.value = this.calm ? Math.min(k * 1.4, 0.8) : k; this.u.t.value += this.calm ? dt * 0.15 : dt; if (this.t > this.len) this.mesh.visible = false; this.mesh.position.copy(camera.position); this.mesh.quaternion.copy(camera.quaternion); return this.calm ? 0 : k;
  }
  stop() { this.swap = null; this.t = 9; this.mesh.visible = false; this.mesh.removeFromParent(); }
}
