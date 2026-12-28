import * as THREE from 'three';
import { PITCH, HALF, rng } from './shared.js';
import { GLSL, RELIEF, PHOTO, TINT } from './surface.js';
import { crown, trunk, crowd } from './street.js';
import { walker } from './flesh.js';
import { dressStreets } from './dress.js';
export { carMesh } from './street.js';

export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
uniform sampler2D uNoise;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNoise,(i+f+.5)/256.).r;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

export const SUN = new THREE.Vector3(-0.72, 0.42, -0.62).normalize();

// Shared by the ground and buildings so realms can snow on them, bleach them or crack them open.
// Random grid read by vn() above. The graphics card blends neighbours for free, so this replaces a lot of arithmetic per pixel.
const uNoise = (() => { const R = rng(4711), t = new THREE.DataTexture(Uint8Array.from({ length: 65536 }, () => R() * 256), 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { value: t }; })();
// Skip a flash light's whole calculation on pixels it does not reach (most of them, most of the time).
{ const c = THREE.ShaderChunk, k = c.lights_fragment_begin, i = k.indexOf('RE_Direct( directLight', k.indexOf('PointLight pointLight;')); if (i > 0) c.lights_fragment_begin = k.slice(0, i) + 'directLight.color *= 5. / max( 5., max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) );\n if ( directLight.visible ) ' + k.slice(i); }
const RU = { uNoise, uSnow: { value: 0 }, uPale: { value: 0 }, uCrack: { value: 0 }, uTime: { value: 0 }, uWet: { value: 1 }, uRelief: RELIEF, uPhoto: PHOTO };
const WET = [1, 0.35, 0.5, 0, 0, 1, 0, 1, 0, 0];
const REALM = [
  { sky: [1, 0, 0, 0], fog: 0x59606e, den: 0.0036, sun: 0xffbd86, si: 5.2, a: 0x8fb4e0, b: 0x3a3230, hi: 0.62, u: [0, 0, 0] },
  { sky: [0, 1, 0, 0], fog: 0x12313a, den: 0.0042, sun: 0x9fd8ff, si: 1.6, a: 0x5aa79c, b: 0x2c3654, hi: 0.8, u: [1, 0, 0] },
  { sky: [0, 0, 1, 0], fog: 0x24101c, den: 0.003, sun: 0xff7a55, si: 2.8, a: 0x5c4d80, b: 0x4a1a12, hi: 0.6, u: [0, 0, 1] },
  { sky: [0, 0, 0, 1], fog: 0xb4bfbf, den: 0.0085, sun: 0xfff0d2, si: 2.0, a: 0xe3ecec, b: 0xc7b498, hi: 1.5, u: [0, 1, 0] },
  { sky: [0, 0, 0, 0], day: 1, fog: 0x8fd0ee, den: 0.002, sun: 0xfff1d8, si: 5, a: 0xa9cdea, b: 0xa89a8e, hi: 0.6, u: [0, 0, 0] },
  { sky: [0.5, 0.12, 0.75, 0], fog: 0x4a2c4c, den: 0.0025, sun: 0xffa0b4, si: 2.6, a: 0x8674b0, b: 0x4a2a34, hi: 0.5, u: [0, 0, 0.3] },
  { sky: [0, 0, 0, 0], fog: 0x07080c, den: 0.0012, sun: 0xfff6ea, si: 3.4, a: 0x4a5f96, b: 0x22222a, hi: 0.22, u: [0, 0.55, 0] },
  { sky: [0.22, 0, 0.55, 0], fog: 0x3a1040, den: 0.0062, sun: 0xff5fc0, si: 1.7, a: 0x4a7cff, b: 0x7a1c66, hi: 1.05, u: [0, 0, 0] },
  { sky: [0.42, 0, 0, 0], day: 0.42, fog: 0xb98f63, den: 0.0024, sun: 0xffcf90, si: 3.9, a: 0xa9bacb, b: 0x86643f, hi: 0.6, u: [0, 0, 0] },
  { sky: [1, 0, 0.12, 0], fog: 0x8a4a34, den: 0.0028, sun: 0xff8a4c, si: 4.2, a: 0x9a7f8c, b: 0x6a3c26, hi: 0.75, u: [0, 0, 0] },
];

function skyMesh() {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uNoise, t: { value: 0 }, sun: { value: SUN }, flash: { value: 0 }, rm: { value: new THREE.Vector4(1, 0, 0, 0) }, day: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float t,flash;uniform vec3 sun;uniform vec4 rm;uniform float day;${NOISE}
    vec3 noon(vec3 n,float y){vec3 c=mix(vec3(.62,.86,.96),vec3(.05,.3,.78),smoothstep(0.,.65,y));float a=atan(n.x,n.z);a=abs(a)+.6*sin(a);
      for(int i=0;i<2;i++){float k=float(i);vec2 u=vec2(a*(2.2+k*1.3)+k*5.+t*.006*(k+1.),y*(5.-k));float top=.30-.10*k+.34*fbm(vec2(u.x,k*9.));float puff=fbm(u*2.6+vec2(0.,k*7.));float d=top-y+puff*.17-.08;float m=smoothstep(.0,.012,d);
        float lit=smoothstep(.02,.03,fbm(u*2.6+vec2(.22,-.25+k*7.))-puff+.06);vec3 cc=mix(vec3(.52,.66,.9),vec3(1.,.99,.96),lit);cc=mix(cc,vec3(1.,.86,.88),smoothstep(.2,.0,y)*.5);c=mix(c,cc,m*smoothstep(-.02,.08,y+.02));}
      return c;}
    float stars(vec3 n,float k){vec3 q=n*k;vec2 g=abs(n.y)>.7?q.xz:(abs(n.x)>.7?q.yz:q.xy);vec2 i=floor(g),f=fract(g)-.5;float r=h21(i);return step(.93,r)*smoothstep(.16*fract(r*57.)+.05,.0,length(f+(vec2(fract(r*91.),fract(r*37.))-.5)*.5))*(.6+.4*sin(t*3.+r*90.));}
    vec3 aurora(vec3 n,float y){vec3 c=mix(vec3(.02,.075,.1),vec3(.008,.014,.045),smoothstep(0.,.6,y))+stars(n,60.)*.9;
      vec2 u=n.xz/(n.y+.22);
      for(int i=0;i<3;i++){float k=float(i),w=fbm(vec2(u.x*.55+k*4.1+t*.012,u.y*.18+k+t*.02))*2.6-1.3;float dd=u.y*.55-w-(k-1.)*1.1;
        float cur=exp(-abs(dd)*(dd>0.?2.2:9.));float ray=.35+.65*vn(vec2(u.x*7.+w*5.,k*7.+t*.35));ray*=.6+.4*vn(vec2(u.x*31.,t*.9+k));
        vec3 q=mix(vec3(.12,1.,.5),mix(vec3(.15,.75,.9),vec3(.85,.2,.65),k*.5),clamp(dd*1.1+.12*k,0.,1.));c+=q*cur*ray*.62*smoothstep(.02,.2,n.y);}
      return c;}
    vec3 ending(vec3 n,float y){float nb=fbm(n.xz*2.2/(abs(n.y)+.45)+3.),nb2=fbm(n.xy*3.1+9.);
      vec3 c=vec3(.012,.008,.022)+vec3(.42,.09,.16)*pow(nb,3.)*1.6+vec3(.1,.13,.42)*pow(nb2,3.)*1.5+stars(n,70.)+stars(n.zxy,130.)*.5+vec3(.4,.1,.04)*exp(-y*9.);
      vec3 P=normalize(vec3(-.2,.34,-1.));vec3 X=normalize(cross(vec3(0.,1.,0.),P)),Y=cross(P,X);vec2 q=vec2(dot(n,X),dot(n,Y))/max(dot(n,P),.001);float r=length(q)/.36;
      if(dot(n,P)>0.){vec2 sp=q+normalize(q+.0001)*(.06*smoothstep(-.1,.4,q.x+q.y));float R=length(sp)/.36;
        if(r<1.&&!(q.x+q.y*.7>.16&&vn(q*26.)>.42)){vec3 s=vec3(q/.36,sqrt(max(0.,1.-r*r)));float li=max(0.,dot(s,normalize(vec3(-.75,.3,.45))));float f=fbm(q*11.+2.),cr=smoothstep(.035,.0,abs(fbm(q*7.)-.47));
          c=mix(vec3(.13,.11,.13),vec3(.5,.36,.3),f)*(li*1.5+.04)+vec3(2.2,.55,.12)*cr*(1.1-r*.4);}
        c+=vec3(1.,.4,.16)*exp(-abs(R-1.)*22.)*.55*step(1.,r);
        vec2 e=vec2(q.x*.93+q.y*.36,(q.y*.93-q.x*.36)*4.2);float rr=length(e);c+=vec3(.95,.66,.5)*smoothstep(.5,.54,rr)*smoothstep(.86,.7,rr)*(.35+.65*vn(vec2(rr*90.,1.)))*step(.0,max(r-1.,-e.y))*.5;}
      return c;}
    vec3 after(vec3 n,float y){float s=max(n.y,0.);vec3 c=mix(vec3(.74,.7,.62),vec3(.42,.55,.6),smoothstep(0.,.8,y));vec2 u=n.xz/(n.y+.3);
      c=mix(c,vec3(.86,.8,.7),smoothstep(.35,.8,fbm(u*1.1+t*.01))*.6);c+=vec3(.55,.45,.28)*exp(-abs(length(u-vec2(0.,-1.1))-.62)*16.)*(.6+.4*fbm(u*6.));return c+vec3(.35,.3,.2)*pow(max(0.,dot(n,normalize(vec3(0.,.5,-1.)))),24.);}
    // No air: hard stars, and the world you left hanging over the roofs.
    vec3 airless(vec3 n){vec3 c=vec3(.003,.004,.008)+stars(n,60.)*1.1+stars(n.zxy,130.)*.6+vec3(.05,.07,.12)*pow(fbm(n.xy*2.4+n.z),3.);
      vec3 P=normalize(vec3(.3,.4,-1.)),X=normalize(cross(vec3(0.,1.,0.),P)),Y=cross(P,X);float w=dot(n,P);if(w>0.){vec2 q=vec2(dot(n,X),dot(n,Y))/w;float r=length(q)/.27;
        vec3 L=normalize(vec3(-.75,.35,.5));if(r<1.){vec3 s=vec3(q/.27,sqrt(1.-r*r));float li=smoothstep(-.1,.9,dot(s,L));vec2 u=s.xy/(.6+s.z)*3.;float land=smoothstep(.49,.53,fbm(u+4.)),cl=smoothstep(.45,.75,fbm(u*1.7+vec2(t*.004,9.)));
          vec3 g=mix(vec3(.02,.1,.28),mix(vec3(.09,.2,.07),vec3(.38,.29,.16),fbm(u*2.)),land);g=mix(g,vec3(.9),cl*.85);c=g*li*1.7+vec3(.25,.5,1.)*pow(r,5.)*li*.7+vec3(1.,.6,.25)*step(.72,vn(u*17.))*land*(1.-smoothstep(0.,.12,li))*.7;}
        c+=vec3(.25,.5,1.)*exp(-max(r-1.,0.)*16.)*step(1.,r)*.5*smoothstep(-1.,1.,dot(normalize(q),L.xy));}
      float g=max(dot(n,sun),0.);return c+vec3(1.,.96,.88)*(pow(g,2600.)*9.+pow(g,90.)*.35);}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.),none=max(0.,1.-1.8*(rm.x+rm.y+rm.z+rm.w+day));
      vec3 c=vec3(0.); if(rm.x>.001){c=mix(vec3(.86,.46,.28),vec3(.3,.38,.5),smoothstep(0.,.24,y));
      c=mix(c,vec3(.04,.11,.21),smoothstep(.15,.75,y));
      float s=max(dot(n,sun),0.);
      c+=vec3(1.,.5,.2)*pow(s,7.)*.55+vec3(1.4,.9,.5)*pow(s,350.)*3.;
      vec2 uv=n.xz/(n.y+.16);
      // Clouds with a lit side and a dark belly: denser towards the sun means shade.
      vec2 cp=uv*.85+t*.005;vec2 sd=normalize(sun.xz)*.16;float d0=fbm(cp)*.72+fbm(cp*3.1+4.)*.34,d1=fbm(cp+sd)*.72+fbm((cp+sd)*3.1+4.)*.34;
      float cl=smoothstep(.46,.74,d0),li=clamp(.5+(d0-d1)*3.4,0.,1.);
      vec3 cc=mix(vec3(.1,.13,.2),mix(vec3(.62,.44,.42),vec3(1.5,.82,.45),pow(s,1.6)),li);cc=mix(cc,vec3(1.7,1.,.55),pow(s,5.)*(1.-cl)*.9);
      c=mix(c,cc,cl*smoothstep(.015,.16,n.y)*.92);
      c+=flash*vec3(.5,.65,.7)*(.3+cl);
      c*=rm.x;} if(rm.y>.001)c+=aurora(n,y)*rm.y; if(rm.z>.001)c+=ending(n,y)*rm.z; if(rm.w>.001)c+=after(n,y)*rm.w; if(day>.001)c+=noon(n,y)*day; if(none>.001)c+=airless(n)*none;
      gl_FragColor=vec4(c,1.);}`,
  }));
}

function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, RU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uSnow,uPale,uCrack,uTime,uWet;' + NOISE + GLSL + TINT)
      .replace('#include <color_fragment>', `
      vec2 p=mod(vW.xz+30.,60.)-30.; vec2 a=abs(p);
      float road=1.-step(8.,min(a.x,a.y)), walk=(1.-step(11.,min(a.x,a.y)))*(1.-road);
      float n=fbm(vW.xz*.35), fine=vn(vW.xz*9.);
      float puddle=(road>.5?smoothstep(.5,.62,fbm(vW.xz*.11+3.)):smoothstep(.62,.7,fbm(vW.xz*.2+9.))*walk)*uWet;vec4 rl=face(vW,vec3(0.,1.,0.),8.,road>.5?2.4:1.6);vec3 ph=tint(vW,vec3(0.,1.,0.),1.,road>.5?2.4:1.6);vec4 rs=face(vW+7.3,vec3(0.,1.,0.),6.,9.);
      vec3 g=mix(vec3(.115,.14,.12),vec3(.17,.18,.16),n);
      vec2 tile=abs(fract(vW.xz/1.5)-.5);
      vec3 pave=vec3(.24,.25,.262)*(.75+.35*n)*(1.-.35*smoothstep(.46,.5,max(tile.x,tile.y)));
      vec3 asph=vec3(.082,.086,.094)*ph*(.6+.35*rl.w+.45*rs.w)*mix(1.,.62,uWet);pave*=ph*(.72+.42*rl.w);pave*=mix(1.,.72,uWet*smoothstep(.35,.7,n));
      g=mix(g,pave,walk); g=mix(g,asph,road);
      // lane paint along the longer free axis, crossings at junctions
      bool junction=a.x<8.&&a.y<8.;
      float along=a.x<8.?vW.z:vW.x, across=a.x<8.?p.x:p.y, end=a.x<8.?a.y:a.x;
      float dash=step(abs(across),.12)*step(.45,fract(along/6.));
      float edge=step(abs(abs(across)-7.4),.07);
      float cross_=step(8.6,end)*step(end,11.4)*step(.5,fract(across/1.3))*step(abs(across),7.);
      float paint=(junction||road<.5)?0.:max(max(dash,edge)*step(12.,end),cross_);
      g=mix(g,vec3(.5,.49,.45),paint*smoothstep(.22,.62,rl.w+.25*fine)*.8);{vec2 mh=vec2(across+(h21(vec2(floor(along/31.),4.))-.5)*5.,mod(along,31.)-15.5);float md=length(mh);if(road>.5&&!junction&&md<.42){float gr=step(.5,fract(mh.x*9.))*step(.5,fract(mh.y*9.));g=mix(vec3(.07),vec3(.022),gr);g*=1.-.7*smoothstep(.02,.0,abs(md-.37));}}
      float curb=smoothstep(.16,.0,abs(min(a.x,a.y)-8.1))*step(8.,max(a.x,a.y)); g=mix(g,vec3(.4),curb*.6);
      // pools of sodium light under the lamps
      vec2 lz=vec2(a.x-7.,mod(vW.z,20.)-10.), lx=vec2(a.y-7.,mod(vW.x,20.)-10.);
      float pool=exp(-dot(lz,lz)/26.)+exp(-dot(lx,lx)/26.);
      // tar seams and patched asphalt
      float jog=(vn(vec2(along*.6,3.))-.5)*.16,seam=road>.5&&!junction?max(smoothstep(.07,.02,abs(abs(across)-3.7+jog)),smoothstep(.06,.02,abs(mod(along+across*.05+jog,17.)-8.5))*step(.45,h21(vec2(floor(along/17.),step(0.,across))))):0.; g*=1.-.42*seam;
      vec2 pt=floor(vW.xz/7.); float patch_=road*step(.86,h21(pt))*step(.12,fract(vW.x/7.))*step(.2,fract(vW.z/7.)); g=mix(g,g*.88,patch_);
      float sn=uSnow<.001?0.:uSnow*smoothstep(.2,.55,fbm(vW.xz*.3+7.)+(1.-road)*.5)*(1.-.75*road*smoothstep(1.2,.5,abs(abs(road>.5?(a.x<8.?p.x:p.y):9.)-3.4)));
      g=mix(g,vec3(.78,.86,.93)*(.86+.14*fine),sn); puddle*=1.-sn;
      g=mix(g,vec3(.72,.7,.64)*(.75+.3*n),uPale*.85);
      float cr=0.,cg=0.; if(uCrack>.001){float ck=abs(fbm(vW.xz*.075+11.)-.49); cr=uCrack*smoothstep(.028,.0,ck); cg=uCrack*smoothstep(.13,.0,ck);}
      diffuseColor.rgb=g*(1.-puddle*.45)*(1.-cr*.9);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float near=1.-smoothstep(5.,42.,length(vViewPosition));normal=bend(normal,-vViewPosition,vW,(rl.xyz*vec3(1.,0.,1.)*1.6+rs.xyz*vec3(1.,0.,1.)*.5)*near*(1.-puddle*.97)*(1.-sn));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.93,mix(.5,.62,rl.w),uWet*(road*.8+.35)*(.55+.45*n)),.035,puddle);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(g*3.+.01)*vec3(1.,.6,.3)*pool*.5*(1.-uPale*.8)+vec3(2.6,.62,.12)*cr*(.8+.3*sin(uTime*2.+vW.x*.2))+vec3(.5,.09,.02)*cg*cg;');
  };
  return m;
}

function buildingMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, RU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;varying float vS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN2=normal;vS=fract(instanceMatrix[3].x*.1371+instanceMatrix[3].z*.0713);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;varying float vS;uniform float uSnow,uPale,uCrack;' + NOISE + GLSL + TINT)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float side=1.-step(.5,abs(vN2.y));
      float u=abs(vN2.x)>.5?vW.z:vW.x; bool base=vW.y<3.2; float bay=base?3.9:(vS<.35?1.6:(vS<.7?2.4:4.8));
      vec2 q=vec2(u/bay,vW.y/3.2), id=floor(q), f=fract(q);
      float fw=max(fwidth(u)/bay,fwidth(vW.y)/3.2), aa=clamp(fw,.004,.5);
      vec2 lo=vec2(vS<.35?.05:.2,vS<.7?.22:.34), hi=vec2(vS<.35?.95:.8,.88); if(base){lo=vec2(.05,.15);hi=vec2(.95,.77);}
      vec2 b=smoothstep(lo-aa,lo+aa,f)*(1.-smoothstep(hi-aa,hi+aa,f));
      float win=b.x*b.y*side, far=smoothstep(.3,1.,fw);
      // The glass sits a hand's width behind the wall.
      vec3 vd=normalize(vW-cameraPosition); vec3 rd=vec3(abs(vN2.x)>.5?vd.z:vd.x,vd.y,max(.04,-dot(vd,vN2)));
      vec2 rf=f+rd.xy/rd.z*(vS<.35&&!base?.07:.24)/vec2(bay,3.2); vec2 bi=smoothstep(lo-aa,lo+aa,rf)*(1.-smoothstep(hi-aa,hi+aa,rf)); float reveal=win*(1.-bi.x*bi.y)*(1.-far)*side; win*=mix(bi.x*bi.y,1.,far); vec2 f0=f; if(side>.5&&far<.999)f=mix(f,clamp(rf,lo,hi),step(.001,win));
      bool brick=side>.5&&vColor.r>vColor.b*3.; if(side<.5)diffuseColor.rgb=vec3(.13,.125,.12); vec4 rl=face(vW,vN2,brick?7.:9.,brick?1.2:3.4);vec3 ph=mix(vec3(1.),tint(vW,vN2,brick?0.:2.,brick?1.2:3.4),side);
      float ground=step(vW.y,3.2);
      float rnd=h21(id+vS*91.), lit=step(base?.25:.7,rnd)*win;
      float floorLit=step(.93,h21(vec2(id.y,vS*37.)))*win; lit=max(lit,floorLit*.8);
      lit=mix(lit,.1*side,far);
      float grime=fbm(vec2(u*.25,vW.y*.12)+vS*20.);
      diffuseColor.rgb*=mix(.55,1.15,grime)*ph*(brick?mix(.62,1.16,rl.w):mix(.72,1.12,rl.w));if(brick)diffuseColor.rgb=mix(vec3(.2,.19,.175)*ph,diffuseColor.rgb,mix(smoothstep(.2,.55,rl.w),1.,far));
      float streak=side*fbm(vec2(u*1.9,vW.y*.07+vS*9.));diffuseColor.rgb*=mix(1.,.62,smoothstep(.45,.8,streak));diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,1.4,vW.y));
      float under=side*(1.-win)*(1.-reveal)*(1.-far)*step(lo.x,f0.x)*step(f0.x,hi.x)*smoothstep(lo.y-.16,lo.y-.055,f0.y)*step(f0.y,lo.y-.05);diffuseColor.rgb*=1.-.35*under;diffuseColor.rgb*=1.-reveal*.55;
      diffuseColor.rgb=mix(diffuseColor.rgb,vS<.35?vec3(.3,.36,.39):vec3(.13,.15,.16),win*mix(.95,.6,far));
      // Look into the rooms: trace the view ray inside a box behind each pane.
      vec3 room=vec3(.5); if(side>.5&&far<.999&&win>.001){
      vec3 rp=vec3(f.x*bay,f.y*3.2,0.); vec3 rt=vec3((rd.x>0.?bay-rp.x:-rp.x)/(abs(rd.x)<1e-4?1e-4:rd.x),(rd.y>0.?3.2-rp.y:-rp.y)/(abs(rd.y)<1e-4?1e-4:rd.y),4.2/rd.z);
      float tt=min(rt.x,min(rt.y,rt.z)); vec3 hp=rp+rd*tt; vec3 wall=mix(vec3(.75,.62,.48),vec3(.5,.62,.62),fract(rnd*17.));
      room=tt==rt.z?wall*(.75+.25*step(1.05,hp.y)):(tt==rt.y?(rd.y>0.?vec3(.95)+smoothstep(.5,.2,abs(hp.z-2.)+abs(hp.x-bay*.5)*.5)*2.2:vec3(.3,.2,.14)):wall*.62);
      if(tt==rt.z){float fx=hp.x/bay; room=mix(room,vec3(.13,.1,.09),step(hp.y,.95+.5*step(.5,fract(rnd*23.)))*step(.18,fx)*step(fx,.42+.4*fract(rnd*41.))); room=mix(room,vec3(.2,.32,.36)+fract(rnd*7.)*.3,step(abs(fx-.65),.12)*step(abs(hp.y-1.9),.35));}
      room*=mix(1.15,.45,hp.z/4.2);
      if(base&&tt==rt.z){float sh=step(.12,fract(hp.y/.55))*step(hp.y,2.4);room=mix(room*.6,mix(vec3(.5,.2,.12),vec3(.2,.4,.45),h21(floor(vec2(hp.x/.22,hp.y/.55))+rnd*9.))*1.2,sh*step(.25,h21(floor(vec2(hp.x/.22,hp.y/.55))+3.)));}
      float blind=base?0.:step(1.-fract(rnd*5.)*.6,f.y)*step(.5,fract(rnd*3.)); room=mix(room,vec3(.5,.46,.39)*(.7+.3*step(.35,fract(vW.y*14.))),blind*.9);}
      float bar=(1.-smoothstep(.0,aa+.012,abs(f.x-.5)-.008))+(bay>2.?0.:0.)+(1.-smoothstep(.0,aa+.012,abs(f.y-.66)-.008)); bar=clamp(bar,0.,1.)*win*(1.-far);
      float frame=side*(1.-reveal)*(smoothstep(lo.x-.035-aa,lo.x-.035,f0.x)*(1.-smoothstep(hi.x+.035,hi.x+.035+aa,f0.x))*smoothstep(lo.y-.05-aa,lo.y-.05,f0.y)*(1.-smoothstep(hi.y+.05,hi.y+.05+aa,f0.y))-b.x*b.y)*(1.-far);frame=clamp(frame,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,base?vec3(.035,.04,.042):vec3(.3,.285,.26)*(.6+.6*rl.w),frame*.85);
      float band=base?side*step(.83,f0.y)*step(f0.y,.98):0.; {float sid=h21(vec2(floor(u/7.8),vS*11.));diffuseColor.rgb=mix(diffuseColor.rgb,(sid<.25?vec3(.2,.035,.03):(sid<.5?vec3(.03,.09,.1):(sid<.75?vec3(.03,.03,.034):vec3(.24,.17,.06))))*(.7+.5*rl.w),band);}
      if(!brick)diffuseColor.rgb*=1.-.35*side*(1.-win)*(1.-frame)*max(step(.982,fract(vW.y/.8)),step(.99,fract(u/1.6+.5*mod(floor(vW.y/.8),2.))))*(1.-far);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,.94),uSnow*(1.-side)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.72,.67)*(.8+.3*grime),uPale*.8*(1.-win*.6));
      win*=1.-bar; vec3 seen=mix(room,vec3(.5),far);
      vec3 lamp=mix(vec3(1.,.62,.3),mix(vec3(.75,.9,.95),vec3(1.,.8,.55),step(.4,fract(rnd*7.))),step(.35,fract(rnd*13.)));
      float shop=base?side*smoothstep(.012,.0,abs(f0.y-.815))*step(.35,h21(vec2(floor(u/7.8),vS*11.))):0.;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor+(.5-rl.w)*.3,.3,1.),.045,win*(1.-far*.5));')
      .replace('#include <normal_fragment_maps>', '{float near=1.-smoothstep(12.,70.,length(vViewPosition));normal=bend(normal,-vViewPosition,vW,rl.xyz*(brick?1.5:.9)*near*(1.-win)*(1.-reveal));vec3 wob=vec3(vn(vec2(id.x*3.7,id.y*5.1)+vS*40.)-.5,vn(vec2(id.y*2.3,id.x*4.9)+vS*17.)-.5,0.)*.035;normal=normalize(normal+(viewMatrix*vec4(abs(vN2.x)>.5?wob.zyx:wob,0.)).xyz*win);}')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.95,win);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lamp*seen*lit*(base?.95:.42+.6*fract(rnd*31.))+seen*win*.02*(1.-far)+lamp*shop*1.5+lamp*band*.05;');
  };
  return m;
}

function sign(text, sub, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 256);
  x.fillStyle = fg; x.textAlign = 'center';
  let size = 110;
  do x.font = `800 ${size -= 4}px Bahnschrift, Arial Narrow, sans-serif`; while (x.measureText(text).width > 460);
  x.fillText(text, 256, 140);
  x.font = '500 34px Bahnschrift, sans-serif'; x.fillText(sub, 256, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.8, 0.8, 0.8) });
}

export function buildWorld(scene, renderer, city) {
  const r = rng(99), up = [];
  const sky = skyMesh(); scene.add(sky);
  const envScene = new THREE.Scene(), es = skyMesh(), envSun = new THREE.DirectionalLight(), envHemi = new THREE.HemisphereLight(); envScene.add(es, envSun, envHemi);
  const pm = new THREE.PMREMGenerator(renderer); let env = null; scene.environmentIntensity = 1;
  const light = i => { const Z = REALM[i]; es.material.uniforms.rm.value.set(...Z.sky); es.material.uniforms.day.value = Z.day || 0; envSun.color.set(Z.sun); envSun.intensity = Z.si; envSun.position.copy(SUN); envHemi.color.set(Z.a); envHemi.groundColor.set(Z.b); envHemi.intensity = Z.hi * 2; const keep = {}; ['uSnow', 'uPale', 'uCrack'].forEach((n, k) => { keep[n] = RU[n].value; RU[n].value = Z.u[k]; }); const s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; const n = pm.fromScene(envScene, 0.015, 0.1, 1500, { position: new THREE.Vector3(1, 5, 30) }); renderer.shadowMap.autoUpdate = s; for (const k in keep) RU[k].value = keep[k]; scene.environment = n.texture; env?.dispose(); env = n; };
  light(0);
  scene.fog = new THREE.FogExp2(0x5a4a44, 0.0036);

  const sun = new THREE.DirectionalLight(0xffa868, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 320 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  const hemi = new THREE.HemisphereLight(0x7fa0ad, 0x3a2c22, 0.8); scene.add(sun, sun.target, hemi);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 22, HALF * 2 + 22).rotateX(-Math.PI / 2), groundMaterial());
  ground.receiveShadow = true; scene.add(ground); ground.renderOrder = 2; sky.renderOrder = 4; // draw near things first and the sky last, so covered pixels are never painted
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a1c24, roughness: 0.12, metalness: 0.3 }));
  sea.position.y = -1.6; sea.renderOrder = 3; scene.add(sea);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const inst = (geo, mat, list, shadow, blocks) => {
    if (list.length > 40 && !blocks) { const by = new Map(), all = new THREE.Group(); for (const o of list) { const k = Math.floor((o.x + HALF) / 120) * 9 + Math.floor((o.z + HALF) / 120); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } for (const part of by.values()) all.add(inst(geo, mat, part, shadow, true)); scene.add(all); return all; }
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => {
      Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, o.ry || 0);
      m.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q, S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)));
      if (o.c) m.setColorAt(i, C.set(o.c));
    });
    m.castShadow = !!shadow; m.receiveShadow = !!shadow; m.computeBoundingSphere();
    scene.add(m); return m;
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stone = ['#8a4a35', '#8f9396', '#b3a58c', '#3f4549', '#7c3f30', '#a79c8a', '#9c6a4c'];
  const twinWalls = buildingMaterial(); inst(box, twinWalls, city.buildings.map(b => ({ x: b.x, y: b.h / 2, z: b.z, sx: b.hx * 2, sy: b.h, sz: b.hz * 2, c: stone[Math.floor(b.c * stone.length)] })), true).children.forEach(m => { m.renderOrder = 1; });
  { const near = city.buildings.filter(b => Math.hypot(b.x, b.z - 30) < 170), m = inst(box, twinWalls, near.map(b => ({ x: b.x, y: b.h / 2, z: b.z, sx: b.hx * 2, sy: b.h, sz: b.hz * 2, c: stone[Math.floor(b.c * stone.length)] }))); envScene.add(m, new THREE.Mesh(ground.geometry, ground.material)); light(0); }

  // Ledges, piers and awnings break up the flat walls
  const ledge = [], awn = [];
  for (const b of city.buildings) {
    if (b.crown) continue; const step = b.h > 34 ? 5 : 3;
    for (let y = 3.2; y < b.h - 2; y += 3.2 * step) ledge.push({ x: b.x, y, z: b.z, sx: b.hx * 2 + 0.7, sy: 0.32, sz: b.hz * 2 + 0.7, c: stone[Math.floor(b.c * stone.length)] });
    ledge.push({ x: b.x, y: b.h - 0.5, z: b.z, sx: b.hx * 2 + 1, sy: 0.55, sz: b.hz * 2 + 1, c: stone[Math.floor(b.c * stone.length)] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ledge.push({ x: b.x + sx * (b.hx - 0.3), y: b.h / 2, z: b.z + sz * (b.hz - 0.3), sx: 1, sy: b.h, sz: 1, c: stone[Math.floor(b.c * stone.length)] });
    if (r() < 0.6) { const s = r() < 0.5 ? -1 : 1; if (b.c > 0.35) for (let k = -b.hx + 3; k < b.hx - 2; k += 5) awn.push({ x: b.x + k, y: 3.02, z: b.z + s * (b.hz + 0.75), sx: 3.6, sy: 0.1, sz: 1.5, c: ['#6e241c', '#1f453f', '#2a2d31', '#8d8268'][Math.floor(r() * 4)] }); }
  }
  // Rooftops: parapets, plant, tanks, masts
  const roof = [], tanks = [], masts = [], beacons = [], strips = [];
  const neon = ['#ff9a55', '#7fc4d0', '#ff6a55', '#ffd79a', '#ffb070'];
  for (const b of city.buildings) {
    const e = 0.35;
    for (const s of [-1, 1]) {
      roof.push({ x: b.x + s * (b.hx - e / 2), y: b.h + 0.3, z: b.z, sx: e, sy: 0.7, sz: b.hz * 2, c: '#5c5a55' });
      roof.push({ x: b.x, y: b.h + 0.3, z: b.z + s * (b.hz - e / 2), sx: b.hx * 2, sy: 0.7, sz: e, c: '#5c5a55' });
    }
    if (b.crown || r() < 0.5) roof.push({ x: b.x + b.hx * 0.4, y: b.h + 0.9, z: b.z - b.hz * 0.3, sx: 2.4, sy: 1.8, sz: 1.7, c: '#727a7a' });
    if (!b.crown && b.h < 40 && r() < 0.35) tanks.push({ x: b.x - b.hx * 0.45, y: b.h + 2.6, z: b.z + b.hz * 0.4, c: '#6d4a35' });
    if (b.crown) { masts.push({ x: b.x, y: b.h + 6, z: b.z, sy: 12, c: '#50585a' }); beacons.push({ x: b.x, y: b.h + 12.2, z: b.z }); }
    if (r() < 0.16) { // vertical light strip on a street-facing corner
      const h = Math.min(b.h - 5, 8 + r() * 16);
      strips.push({ x: b.x + (r() < 0.5 ? -1 : 1) * (b.hx + 0.12), y: 4.5 + h / 2, z: b.z + (r() < 0.5 ? -1 : 1) * (b.hz - 0.6), sx: 0.18, sy: h, sz: 0.18, c: neon[Math.floor(r() * neon.length)] });
    }
  }
  const plain = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  plain.onBeforeCompile = s => { s.uniforms.uRelief = RELIEF; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN2=normalize(mat3(instanceMatrix)*normal);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;' + GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nvec4 rl=slope(vW,normalize(vN2),6.,2.1);diffuseColor.rgb*=.55+.75*rl.w;').replace('#include <normal_fragment_maps>', 'normal=bend(normal,-vViewPosition,vW,rl.xyz*.9*(1.-smoothstep(10.,60.,length(vViewPosition))));'); };
  const steel = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.7 });
  // Fire escapes on brick fronts, air conditioners under windows, and what a pavement collects.
  { const iron = [], acs = [], bins = [], hyd = [], sig = [], red = [], amb = [], grn = [];
    for (const b of city.buildings) { if (b.crown) continue; const kind = Math.floor(b.c * stone.length), brick = [0, 4, 6].includes(kind);
      if (brick && b.h < 46 && r() < 0.75) { const s = r() < 0.5 ? -1 : 1, x = b.x + (r() - 0.5) * b.hx, z = b.z + s * (b.hz + 0.55); for (let y = 6.4, i = 0; y < b.h - 2; y += 3.2, i++) { iron.push({ x, y, z, sx: 4.4, sy: 0.05, sz: 1.05 }); for (const h of [0.5, 0.95]) iron.push({ x, y: y + h, z: z + s * 0.5, sx: 4.4, sy: 0.035, sz: 0.035 }); for (let k = -2.2; k <= 2.21; k += 0.55) iron.push({ x: x + k, y: y + 0.48, z: z + s * 0.5, sx: 0.025, sy: 0.95, sz: 0.025 }); for (let k = 0; k < 9; k++) iron.push({ x: x + (i % 2 ? 1 : -1) * (1.6 - k * 0.36), y: y - 0.35 * k, z: z - s * 0.1, sx: 0.3, sy: 0.04, sz: 0.6 }); } }
      if (b.h < 50) for (let i = 0; i < 9; i++) { const s = r() < 0.5 ? -1 : 1, e = r() < 0.5, k = (r() * 2 - 1), y = 3.2 * (2 + Math.floor(r() * (b.h / 3.2 - 3))) + 0.95; acs.push(e ? { x: b.x + s * (b.hx + 0.16), y, z: b.z + k * (b.hz - 2), sx: 0.42, sy: 0.4, sz: 0.62 } : { x: b.x + k * (b.hx - 2), y, z: b.z + s * (b.hz + 0.16), sx: 0.62, sy: 0.4, sz: 0.42 }); } }
    for (let i = 0; i < 260; i++) { const line = Math.floor(r() * 9) * PITCH - HALF, s = r() < 0.5 ? -1 : 1, a = (r() * 2 - 1) * (HALF - 4), o = line + s * (r() < 0.5 ? 8.7 : 10.6), v = r() < 0.5, x = v ? a : o, z = v ? o : a; if (Math.min(Math.abs(((a + 30) % 60 + 60) % 60 - 30)) < 13) continue; if (i % 4) bins.push({ x, y: 0.48, z, sx: 1, sy: 1, sz: 1 }); else hyd.push({ x, y: 0.4, z }); }
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const [sx, sz] of [[1, 1], [-1, -1]]) { const x = i * PITCH + sx * 8.5, z = j * PITCH + sz * 8.5; sig.push({ x, y: 2.7, z, sx: 0.14, sy: 5.4, sz: 0.14 }, { x: x - sx * 2.4, y: 5.3, z, sx: 4.8, sy: 0.1, sz: 0.1 }, { x: x - sx * 4.4, y: 4.75, z, sx: 0.36, sy: 1.05, sz: 0.3 }); const on = (i + j) & 1; for (const q of [-1, 1]) (on ? red : grn).push({ x: x - sx * 4.4, y: on ? 5.08 : 4.42, z: z + q * 0.16, sx: 0.22, sy: 0.22, sz: 0.03 }); }
    inst(box, Object.assign(steel.clone(), { color: new THREE.Color('#1f2224') }), iron, true); inst(box, Object.assign(steel.clone(), { color: new THREE.Color('#8e938f'), roughness: 0.6 }), acs, true); inst(box, Object.assign(steel.clone(), { color: new THREE.Color('#23282a') }), sig, true);
    inst(new THREE.CylinderGeometry(0.27, 0.24, 0.96, 16), Object.assign(steel.clone(), { color: new THREE.Color('#2f3a35') }), bins, true); inst(new THREE.LatheGeometry([[0.17, -0.4], [0.17, -0.34], [0.11, -0.32], [0.11, 0.14], [0.15, 0.16], [0.14, 0.24], [0.06, 0.36], [0, 0.38]].map(p => new THREE.Vector2(...p)), 16), Object.assign(steel.clone(), { color: new THREE.Color('#7a1f17'), metalness: 0.2 }), hyd, true);
    const lampOf = (c, list) => inst(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }), list); lampOf([3, 0.25, 0.15], red); lampOf([0.3, 2.4, 1], grn); }
  inst(box, plain, roof, true); inst(box, plain, ledge, true); inst(box, plain, awn, true);
  inst(new THREE.CylinderGeometry(1.4, 1.4, 3.4, 12), plain, tanks, true);
  inst(new THREE.CylinderGeometry(0.06, 0.16, 1, 6), plain, masts);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3a22 });
  inst(new THREE.SphereGeometry(0.3, 8, 6), beaconMat, beacons);
  inst(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.7, 1.7) }), strips);

  // Street lamps
  const poles = [], arms = [], bulbs = [];
  for (let line = -HALF; line <= HALF; line += PITCH) for (let a = -HALF + 10; a < HALF; a += 20) for (const s of [-1, 1]) {
    if (Math.abs(line) === HALF && Math.sign(line) === s) continue;
    if (((a + HALF) / 10) % 6 !== 3) continue; // one per block side, mid block
    poles.push({ x: line + s * 9, y: 3.2, z: a, sy: 6.4, c: '#2b3335' }, { x: a, y: 3.2, z: line + s * 9, sy: 6.4, c: '#2b3335' });
    arms.push({ x: line + s * 8, y: 6.4, z: a, sx: 2.2, sy: 0.1, sz: 0.12, c: '#2b3335' }, { x: a, y: 6.4, z: line + s * 8, sx: 0.12, sy: 0.1, sz: 2.2, c: '#2b3335' });
    bulbs.push({ x: line + s * 7, y: 6.32, z: a, sx: 0.8, sy: 0.1, sz: 0.3 }, { x: a, y: 6.32, z: line + s * 7, sx: 0.3, sy: 0.1, sz: 0.8 });
  }
  inst(new THREE.CylinderGeometry(0.07, 0.11, 1, 8), plain, poles, true);
  inst(box, plain, arms);
  inst(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.7, 0.75) }), bulbs);

  // Parks
  let groves = null; const trunks = [], leaves = [], benches = [], LEAF = ['#4a5a2c', '#5f6a30', '#7a6a2c', '#3c5030'];
  for (let line = -HALF; line <= HALF; line += PITCH) for (let a = -HALF + 20; a < HALF; a += 20) for (const s of [-1, 1]) { if (((a + HALF) % 60) === 0 || r() < 0.5 || (Math.abs(line) === HALF && Math.sign(line) === s)) continue; for (const v of [0, 1]) { if (r() < 0.45) continue; const h = 3.4 + r() * 1.4, o = line + s * 8.9, x = v ? a : o, z = v ? o : a, k = 1.5 + r() * 0.5; trunks.push({ x, y: 0, z, sx: 1, sy: h, sz: 1, ry: r() * 6, c: '#4a4038' }); leaves.push({ x, y: h + 0.7, z, sx: k, sy: k * 1.05, sz: k, ry: r() * 6, c: LEAF[Math.floor(r() * 4)] }); } }
  for (const p of city.parks) for (let i = 0; i < 15; i++) {
    const x = p.x + (r() * 2 - 1) * (p.s - 2), z = p.z + (r() * 2 - 1) * (p.s - 2), h = 3 + r() * 2.5;
    trunks.push({ x, y: 0, z, sx: 1.4, sy: h, sz: 1.4, ry: r() * 6, c: '#4a4038' }); { const s = 2 + r() * 0.9; leaves.push({ x, y: h + 0.8, z, sx: s, sy: s, sz: s, ry: r() * 6, c: LEAF[Math.floor(r() * 4)] }); }
    if (i < 4) benches.push({ x: p.x + (i - 1.5) * 6, y: 0.4, z: p.z, sx: 2, sy: 0.14, sz: 0.6, c: '#7a5638' });
  }
  if (trunks.length) {
    inst(trunk(), plain, trunks, true);
    groves = inst(crown(41), new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: true, side: THREE.DoubleSide }), leaves, true);
    inst(box, plain, benches, true); groves.near = groves.children[0].geometry; groves.far = crown(41, 300, 1.75);
  }

  // Billboards for shops that only exist in Volthaven
  const ads = [['OKRA & SONS', 'Noodles until dawn', '#f0b83a', '#20170c'], ['Kettlewell', 'Tram repairs since 1911', '#0f4a4f', '#f6ead2'], ['PIGEON POST', 'It gets there. Mostly.', '#e2543e', '#fff3e0'], ['Umbra Umbrellas', 'Rain or falling debris', '#e9e2d0', '#1c3038'], ['RADIO 88', 'The late frequency', '#1d2b22', '#b6f04a']].map(a => sign(...a));
  const talls = city.buildings.filter(b => !b.crown && b.h > 18);
  for (let i = 0; i < 16; i++) {
    const b = talls[Math.floor(r() * talls.length)], w = Math.min(b.hx * 1.5, 12);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), ads[i % ads.length]);
    const s = r() < 0.5 ? 1 : -1;
    m.position.set(b.x, 8 + r() * (b.h - 14), b.z + s * (b.hz + 0.2)); if (s < 0) m.rotation.y = Math.PI;
    scene.add(m);
  }

  const dressing = dressStreets(scene, city, uNoise, matchMedia('(hover: none) and (pointer: coarse)').matches);

  // Air trams crossing the skyline
  const trams = [];
  const tramMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.1, 8, 4, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.3, metalness: 0.7, emissive: 0xffa050, emissiveIntensity: 0.35 }), 28);
  tramMesh.frustumCulled = false; scene.add(tramMesh);
  for (let i = 0; i < 28; i++) trams.push({ line: (Math.floor(r() * 9)) * PITCH - HALF, y: 30 + Math.floor(r() * 4) * 13, off: r() * 700, v: (r() < 0.5 ? -1 : 1) * (14 + r() * 12), x: r() < 0.5 });

  // People on the sidewalks. They scatter when a fight comes close.
  const N = 70, folk = [];
  const men = crowd(walker('mc', 'idris'), N / 2), women = crowd(walker('fc', 'wren'), N / 2), at = i => (i % 2 ? women : men);
  const coats = ['#3a2f2a', '#22303a', '#5b4a36', '#2d332c', '#8b8478', '#1c1e22', '#4a2226'], skins = ['#4a2c1d', '#7a4c33', '#b57c5b', '#d6a283'], hairs = ['#0d0a09', '#24150d', '#4a2a16', '#77736d'], jeans = ['#141a26', '#1b1b1e', '#2c2a28', '#26313f'];
  for (let i = 0; i < N; i++) {
    folk.push({ line: Math.floor(r() * 9) * PITCH - HALF, s: r() < 0.5 ? -1 : 1, a: (r() * 2 - 1) * HALF, v: (r() < 0.5 ? -1 : 1) * (1 + r() * 0.7), x: r() < 0.5, ph: r() * 6 });
    if (Math.abs(folk[i].line) === HALF) folk[i].s = -Math.sign(folk[i].line);
    const c = at(i), j = i >> 1; c.mesh.setColorAt(j, C.set(coats[(i * 5) % coats.length])); C.set(skins[(i * 7) % 4]).toArray(c.skin.array, j * 3); C.set(hairs[(i * 11 >> 1) % 4]).toArray(c.hair.array, j * 3); C.set(jeans[(i * 3 >> 1) % 4]).toArray(c.legs.array, j * 3);
  }
  scene.add(men.mesh, women.mesh);

  // The other Volthaven, hanging upside down. Built the first time it is needed.
  let twin = null, loom = 275, snap = false;
  const second = () => {
    if (twin) return; twin = new THREE.Group(); twin.rotation.z = Math.PI; twin.position.y = 420; scene.add(twin);
    const keep = m => { twin.add(m); return m; }, land = new THREE.Mesh(ground.geometry, ground.material);
    keep(inst(box, twinWalls, city.buildings.map(b => ({ x: b.x, y: b.h / 2, z: b.z, sx: b.hx * 2, sy: b.h, sz: b.hz * 2, c: stone[Math.floor(b.c * stone.length)] })))); keep(land);
    keep(inst(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) }), strips)); twin.visible = false;
  };
  let flash = 0, nextFlash = 14, realm = 0; const cc = new THREE.Color(), v4 = new THREE.Vector4();
  const things = scene.children.filter(o => o !== sky && !o.isLight && o !== sun.target);
  return {
    things, get realm() { return realm; },
    setRealm(i) { if (i !== realm) { realm = i; light(i); if (i === 5) second(); } },
    loom(y) { loom = y; }, // how close the second city hangs
    snap() { snap = true; }, // change realm at once instead of drifting
    ambient(fx, f) { // snow, embers or drifting petals around the player
      if (!realm || realm >= 7) return; for (let k = 0; k < (realm === 1 ? 4 : 2); k++) { const x = f.x + (Math.random() - 0.5) * 44, z = f.z + (Math.random() - 0.5) * 44; if (realm === 1) fx.spark(x, f.y + 5 + Math.random() * 12, z, 1.5, -2, 0.6, '#dff2ff', 0.13, 4, 2.6); else if (realm === 2) fx.spark(x, f.y + Math.random() * 3, z, 0, 3 + Math.random() * 3, 0, '#ff8a4a', 0.15, 3, -2); else if (realm === 4) { if (k) fx.spark(x, f.y + 3 + Math.random() * 7, z, 2.4, -0.6, 0.8, '#ff9fc0', 0.17, 3.5, 0.35); } else fx.spark(x, f.y + Math.random() * 9, z, 0.6, 0.4, 0.3, '#fff0c4', 0.2, 4, -0.25); }
    },
    sun, shared: RU, sky: REALM, close: false,
    thunder: null,
    update(dt, t, focus, threats) {
      groves?.children.forEach(m => { const c = m.boundingSphere.center, near = Math.hypot(c.x - focus.x, c.z - focus.z) < 78; m.geometry = near ? groves.near : groves.far; m.castShadow = near; });
      dressing.update(t, scene.fog.color); sky.position.copy(focus); sky.material.uniforms.t.value = t; RU.uTime.value = t;
      { const R = REALM[realm], k = snap ? 1 : 1 - Math.exp(-1.3 * dt); if (twin) { const y = realm === 5 ? loom : 620; twin.position.y += (y - twin.position.y) * (snap ? 1 : 1 - Math.exp(-0.9 * dt)); twin.visible = twin.position.y < 560; } snap = false; sky.material.uniforms.rm.value.lerp(v4.set(...R.sky), k); sky.material.uniforms.day.value += ((R.day || 0) - sky.material.uniforms.day.value) * k; scene.fog.color.lerp(cc.set(R.fog), k); scene.fog.density += (R.den - scene.fog.density) * k; sun.color.lerp(cc.set(R.sun), k); sun.intensity += (R.si - sun.intensity) * k; hemi.color.lerp(cc.set(R.a), k); hemi.groundColor.lerp(cc.set(R.b), k); hemi.intensity += (R.hi - hemi.intensity) * k; ['uSnow', 'uPale', 'uCrack'].forEach((n, i) => { RU[n].value += (R.u[i] - RU[n].value) * k; }); RU.uWet.value += (WET[realm] - RU.uWet.value) * k; }
      nextFlash -= dt; if (nextFlash < 0 && [0, 2, 4, 7].includes(realm)) { nextFlash = 18 + Math.random() * 30; flash = 1; this.thunder?.(); }
      flash = Math.max(0, flash - dt * 2.4); sky.material.uniforms.flash.value = flash * (0.6 + 0.4 * Math.sin(t * 60));
      // Snap the shadow frustum so edges do not shimmer while moving.
      const wide = this.close ? 15 : this.reach || 46; if (sun.shadow.camera.right !== wide) { Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = this.close ? 0.02 : 0.05; }
      sun.target.position.set(Math.round(focus.x / 2) * 2, focus.y * (this.close ? 1 : 0.5), Math.round(focus.z / 2) * 2);
      sun.position.copy(sun.target.position).addScaledVector(SUN, 170);
      beaconMat.color.setRGB(0.4 + 2.4 * Math.max(0, Math.sin(t * 2.4)), 0.12, 0.06);
      trams.forEach((c, i) => {
        const a = ((c.off + c.v * t) % 700 + 700) % 700 - 350;
        Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, c.x ? Math.PI / 2 : 0);
        tramMesh.setMatrixAt(i, M.compose(P.set(c.x ? a : c.line, c.y, c.x ? c.line : a), Q, S.set(1, 1, 1)));
      });
      tramMesh.instanceMatrix.needsUpdate = true;
      folk.forEach((f, i) => {
        let x = f.x ? f.a : f.line + f.s * 9.8, z = f.x ? f.line + f.s * 9.8 : f.a, v = f.v;
        for (const m of threats) { const dx = x - m.x, dz = z - m.z; if (dx * dx + dz * dz < 500) { v = Math.sign((f.x ? dx : dz) || 1) * 6; f.v = Math.sign(v) * Math.abs(f.v); break; } }
        f.a += v * dt; if (f.a > HALF) f.a = -HALF; if (f.a < -HALF) f.a = HALF;
        const c = at(i), j = i >> 1, dir = f.x ? (v > 0 ? -Math.PI / 2 : Math.PI / 2) : v > 0 ? Math.PI : 0, size = 0.94 + (i % 7) * 0.02; f.w = (f.w || f.ph) + Math.abs(v) * dt * (Math.abs(v) > 3 ? 2.6 : 3.9); c.step.array[j] = f.w;
        Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, dir); c.mesh.setMatrixAt(j, M.compose(P.set(x + (f.x ? 0 : (i % 3 - 1) * 0.5), 0, z + (f.x ? (i % 3 - 1) * 0.5 : 0)), Q, S.setScalar(size)));
      });
      for (const c of [men, women]) c.mesh.instanceMatrix.needsUpdate = c.step.needsUpdate = true;
    },
  };
}
