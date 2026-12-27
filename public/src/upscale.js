// Enlarges a smaller picture to the screen's own dots without the blur: it looks at which way each edge runs,
// then blends along the edge and stays sharp across it. Works on bright light too, so lamps get no dark rings.
export const UPSCALE = `
vec3 kd(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
float lu(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 enlarge(vec2 p){
  vec2 q=p/src-.5,f=fract(q),o=(floor(q)+.5)*src;
  vec3 b=kd(texture2D(tDiffuse,o+src*vec2(0.,-1.)).rgb),c=kd(texture2D(tDiffuse,o+src*vec2(1.,-1.)).rgb),e=kd(texture2D(tDiffuse,o+src*vec2(-1.,0.)).rgb),F=kd(texture2D(tDiffuse,o).rgb),g=kd(texture2D(tDiffuse,o+src*vec2(1.,0.)).rgb),h=kd(texture2D(tDiffuse,o+src*vec2(2.,0.)).rgb),i=kd(texture2D(tDiffuse,o+src*vec2(-1.,1.)).rgb),j=kd(texture2D(tDiffuse,o+src*vec2(0.,1.)).rgb),k=kd(texture2D(tDiffuse,o+src*vec2(1.,1.)).rgb),l=kd(texture2D(tDiffuse,o+src*vec2(2.,1.)).rgb),n=kd(texture2D(tDiffuse,o+src*vec2(0.,2.)).rgb),m=kd(texture2D(tDiffuse,o+src*vec2(1.,2.)).rgb);
  float lF=lu(F),lg=lu(g),lj=lu(j),lk=lu(k);
  vec2 d=vec2(mix(mix(lg-lu(e),lu(h)-lF,f.x),mix(lk-lu(i),lu(l)-lj,f.x),f.y),mix(mix(lj-lu(b),lk-lu(c),f.x),mix(lu(n)-lF,lu(m)-lg,f.x),f.y));
  float s=length(d),ed=smoothstep(.015,.22,s);d=s>.0005?d/s:vec2(1.,0.);vec2 z=vec2(mix(1.,1.22,ed),mix(1.,.6,ed));vec3 a=vec3(0.);float w=0.;
  #define TAP(C,X,Y) {vec2 v=vec2(X,Y)-f;v=vec2(dot(v,d),dot(v,vec2(-d.y,d.x)))*z;float x=min(dot(v,v),4.),t=.4*x-1.,y=.25*x-1.;t=(1.5625*t*t-.5625)*y*y;a+=C*t;w+=t;}
  TAP(b,0.,-1.) TAP(c,1.,-1.) TAP(e,-1.,0.) TAP(F,0.,0.) TAP(g,1.,0.) TAP(h,2.,0.) TAP(i,-1.,1.) TAP(j,0.,1.) TAP(k,1.,1.) TAP(l,2.,1.) TAP(n,0.,2.) TAP(m,1.,2.)
  a/=w;a+=(a-mix(mix(F,g,f.x),mix(j,k,f.x),f.y))*.45;a=clamp(a,min(min(F,g),min(j,k)),max(max(F,g),max(j,k)));
  return a/max(1.-max(a.r,max(a.g,a.b)),.002);
}`;
