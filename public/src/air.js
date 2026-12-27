// The realistic look, worked out from the finished picture and its depth:
// contact shadows, reflections in wet streets, sunlit haze and the focus of a real lens.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { NOISE, SUN } from './world.js';

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PLACE = `varying vec2 u;uniform sampler2D tDepth;uniform mat4 vp;uniform vec3 eye,ra,rb,rc;uniform vec2 px,nf;
float zAt(vec2 p){return nf.x/(nf.y-textureLod(tDepth,p,0.).r);}
vec3 at(vec2 p){return eye+zAt(p)*(ra+p.x*rb+p.y*rc);}`;

export function airPass(camera, sceneRT, shared, fog, sunLight) {
  const common = { tDepth: { value: null }, ra: { value: new THREE.Vector3() }, rb: { value: new THREE.Vector3() }, rc: { value: new THREE.Vector3() }, nf: { value: new THREE.Vector2() }, vp: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() } };
  // Contact shadows at half size.
  const aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false });
  const ao = new ShaderPass({ uniforms: { ...common, px: { value: new THREE.Vector2() }, foc: { value: 1 } }, vertexShader: VERT, fragmentShader: PLACE + `uniform float foc;
  void main(){if(textureLod(tDepth,u,0.).r>=.99999){gl_FragColor=vec4(1.);return;}vec3 P=at(u);float k=distance(P,eye);if(k>90.){gl_FragColor=vec4(1.);return;}
    vec3 a=at(u+vec2(px.x,0.))-P,b=P-at(u-vec2(px.x,0.)),c=at(u+vec2(0.,px.y))-P,d=P-at(u-vec2(0.,px.y));vec3 N=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(c,c)<dot(d,d)?c:d));if(dot(N,eye-P)<0.)N=-N;
    vec2 g=mod(floor(gl_FragCoord.xy),4.);float n=fract((g.x*4.+g.y*7.+.5)*.0625+g.y*.31),R=mix(.38,1.5,smoothstep(3.,25.,k)),s=0.;float sr=min(.22,R*foc/k);
    for(int i=0;i<8;i++){float q=(float(i)+n)/8.,an=float(i)*2.399+n*6.283;vec2 o=vec2(cos(an),sin(an)*px.y/px.x)*sr*sqrt(q)*.9+px*sign(cos(an));vec3 v=at(u+o)-P;float l=length(v);s+=max(0.,dot(v,N)/(l+.0001)-.06-.0006*k)*(1.-smoothstep(R*.5,R*1.6,l));}
    gl_FragColor=vec4(clamp(1.-s*.25,0.,1.));}` });
  const air = new ShaderPass({ uniforms: { ...common, tDiffuse: { value: null }, tAo: { value: aoRT.texture }, px: { value: new THREE.Vector2() }, ...shared, sun: { value: SUN }, sunC: { value: sunLight.color }, sunI: { value: 1 }, fogC: { value: fog.color }, t: { value: 0 }, focus: { value: 4 }, lens: { value: 0 }, rich: { value: 1 } }, vertexShader: VERT, fragmentShader: PLACE + `uniform sampler2D tDiffuse,tAo;uniform vec3 sun,sunC,fogC;uniform float sunI,t,focus,lens,rich,uWet,uSnow;${NOISE}
  float blurAt(float k){return clamp(abs(1./focus-1./k)*focus*lens,0.,1.);}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;float dz=textureLod(tDepth,u,0.).r;bool sky=dz>=.99999;vec3 P=at(u);float k=sky?900.:distance(P,eye);vec3 V=normalize(P-eye);
    if(lens>.001){float b=blurAt(k),w=1.,R=15.;for(int i=0;i<22;i++){float q=sqrt((float(i)+.5)/22.),an=float(i)*2.39996;vec2 o=vec2(cos(an),sin(an))*q*R*px*(px.y*0.+1.)*(1./(900.*px.y));vec2 s=u+o;float ks=zAt(s);float bs=min(blurAt(ks),ks>k+.3?b:1.);float m=smoothstep(q-.12,q+.12,bs*1.05);vec3 e=min(texture2D(tDiffuse,s).rgb,vec3(9.));c+=e*m;w+=m;}c/=w;}
    if(rich>.5&&!sky){vec2 h=px*2.;float a=(texture2D(tAo,u+h*vec2(-1.,-1.)).r+texture2D(tAo,u+h*vec2(1.,-1.)).r+texture2D(tAo,u+h*vec2(-1.,1.)).r+texture2D(tAo,u+h).r)*.25;float l=dot(c,vec3(.3,.59,.11));c*=mix(vec3(1.),mix(vec3(a*a),vec3(a),smoothstep(.2,1.4,l)),1.-smoothstep(1.2,3.,l));
      if(P.y<.05&&P.y>-.2&&uWet>.02&&k<120.&&V.y<-.004){vec2 w=abs(mod(P.xz+30.,60.)-30.);float road=1.-step(8.,min(w.x,w.y)),walk=(1.-step(11.,min(w.x,w.y)))*(1.-road);float pud=max(road*smoothstep(.5,.62,fbm(P.xz*.11+3.)),walk*smoothstep(.62,.7,fbm(P.xz*.2+9.)))*uWet;
        float fr=pow(1.+V.y,5.),amt=max(pud*(.12+.88*fr),uWet*(road*.55+walk*.3)*(.03+.6*fr))*(1.-uSnow);
        if(amt>.012){float rough=mix(.026,.002,pud);vec2 j=vec2(h21(gl_FragCoord.xy)-.5,h21(gl_FragCoord.yx+7.)-.5);vec3 r=normalize(vec3(V.x+j.x*rough,-V.y*(1.+j.y*rough*3.),V.z+j.x*rough*.4));float st=.12+.02*k,d=st*(.5+h21(gl_FragCoord.xy+3.));
          vec4 qa=vp*vec4(P,1.),qr=vp*vec4(r,0.);for(int i=0;i<18;i++){vec4 q=qa+qr*d;vec2 s=q.xy/q.w*.5+.5;if((rich<.8&&i>10)||q.w<0.||s.x<0.||s.x>1.||s.y>1.)break;float zs=zAt(s);if(zs<1500.){float diff=q.w-zs;if(diff>0.&&diff<st*2.4+.25){vec2 bl=px*mix(6.,1.,pud);vec3 cap=vec3(mix(.55,2.2,pud));vec3 e=(min(texture2D(tDiffuse,s).rgb,cap)*2.+min(texture2D(tDiffuse,s+bl).rgb,cap)+min(texture2D(tDiffuse,s-bl).rgb,cap)+min(texture2D(tDiffuse,s+bl*vec2(-1.,1.)).rgb,cap)+min(texture2D(tDiffuse,s+bl*vec2(1.,-1.)).rgb,cap))/6.;float ed=smoothstep(0.,.08,s.x)*smoothstep(1.,.92,s.x)*smoothstep(1.,.9,s.y);c=mix(c,e,amt*ed*(1.-smoothstep(60.,120.,k)));break;}}d+=st;st*=1.27;}}}
      float hz=1.-exp(-k*.0075);float g=max(dot(V,sun),0.);c+=sunC*sunI*(.045*pow(g,5.)+.006)*hz;c=mix(c,fogC*1.15,hz*.12*smoothstep(26.,0.,P.y));}
    // Shafts of light: how much open sky lies between this pixel and the sun.
    if(rich>.8&&sunI>.5){vec4 q=vp*vec4(eye+sun*500.,1.);if(q.w>0.){vec2 s=q.xy/q.w*.5+.5;float on=smoothstep(.95,.3,length(s-.5));if(on>.01){vec2 st=(s-u)*.092,p=u+st*h21(gl_FragCoord.xy+t);float a=0.,w=1.;for(int i=0;i<10;i++){a+=step(.99999,textureLod(tDepth,p,0.).r)*w*step(0.,p.y)*step(p.y,1.)*step(0.,p.x)*step(p.x,1.);w*=.9;p+=st;}c+=sunC*min(sunI,2.9)*a*.0115*on*exp(-length((s-u)*vec2(px.y/px.x,1.))*1.9);}}}
    {float q=c.r+c.g+c.b;if(!(q<1e5&&q>-1e5))c=vec3(.02);}c=max(c,0.);float hi=max(c.r,max(c.g,c.b));if(hi>1.6)c*=(1.6+(hi-1.6)/(1.+(hi-1.6)*.4))/hi;gl_FragColor=vec4(c,1.);}` });
  const drawAo = ao.render.bind(ao), draw = air.render.bind(air), U = air.uniforms;
  for (const p of [ao, air]) for (const k of ['tDepth', 'ra', 'rb', 'rc', 'nf', 'vp', 'eye']) p.uniforms[k] = p.material.uniforms[k] = common[k];
  for (const k in shared) U[k] = air.material.uniforms[k] = shared[k]; U.fogC = air.material.uniforms.fogC = { value: fog.color }; U.sunC = air.material.uniforms.sunC = { value: sunLight.color }; // live values, not copies
  U.tAo.value = aoRT.texture;
  air.render = (r, w, read, ...a) => {
    common.tDepth.value = sceneRT.depthTexture; common.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); { const e = camera.matrixWorld.elements, ty = 1 / camera.projectionMatrix.elements[5], tx = 1 / camera.projectionMatrix.elements[0]; common.rb.value.set(e[0], e[1], e[2]).multiplyScalar(2 * tx); common.rc.value.set(e[4], e[5], e[6]).multiplyScalar(2 * ty); common.ra.value.set(-e[8], -e[9], -e[10]).addScaledVector(common.rb.value, -0.5).addScaledVector(common.rc.value, -0.5); const n = camera.near, f = camera.far; common.nf.value.set(n * f / (f - n), f / (f - n)); } common.eye.value.setFromMatrixPosition(camera.matrixWorld); U.sunI.value = sunLight.intensity; ao.uniforms.foc.value = camera.projectionMatrix.elements[5] * 0.5;
    if (U.rich.value) { const s = air.renderToScreen; ao.renderToScreen = false; drawAo(r, aoRT, read, ...a); air.renderToScreen = s; }
    draw(r, w, sceneRT, ...a);
  };
  air.size = (w, h) => { aoRT.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); ao.uniforms.px.value.set(1 / w, 1 / h); U.px.value.set(1 / w, 1 / h); };
  return air;
}
