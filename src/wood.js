// Procedural solid wood: rings are computed from where a point sits inside the log,
// so every sawn face shows the grain that cut would really expose.
import { MeshStandardMaterial, DoubleSide } from 'three';

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.53+ns(p*2.03)*.27+ns(p*4.1)*.14+ns(p*8.3)*.06;}
vec2 gBump;
float barkH(vec3 p){float a=atan(p.z,p.y);vec3 q=vec3(p.x*1.7,cos(a)*7.,sin(a)*7.);
 float w=fbm(q*.6)*2.2;float r=1.-abs(2.*ns(q*vec3(1.,2.1,2.1)+w)-1.);return r*r*.75+fbm(q*vec3(5.,3.,3.))*.35;}
vec3 bark(vec3 p){float h=barkH(p);vec3 c=mix(vec3(.030,.021,.014),vec3(.235,.185,.135),smoothstep(.12,.95,h));
 c=mix(c,vec3(.30,.29,.25),smoothstep(.58,.8,fbm(p*vec3(1.5,4.,4.)+9.))*.55);
 return mix(c,vec3(.10,.135,.045),smoothstep(.5,.8,fbm(p*2.3+4.))*smoothstep(.0,.7,p.y)*.5);}
vec3 timber(vec3 p,float end){
 vec2 c=p.yz+.05*(vec2(ns(p*vec3(.7,1.5,1.5)),ns(p*vec3(.7,1.5,1.5)+7.))-.5);
 c-=vec2(-.05,.06);float r=length(c),a=atan(c.y,c.x);
 r+=.022*(ns(vec3(cos(a)*2.,sin(a)*2.,r*3.+p.x*.3))-.5);
 float x=r*30.+1.5*ns(vec3(r*9.,1.,2.)),fw=fwidth(x),f=fract(x);
 float late=smoothstep(.3,.9,f)*(1.-smoothstep(.93,1.,f));late=mix(late,.35,clamp(fw*1.3-.15,0.,1.));
 vec3 col=mix(vec3(.80,.55,.265),vec3(.52,.275,.095),late*.72);
 col=mix(col,col*vec3(.66,.50,.40),smoothstep(.36,.25,r+.05*ns(vec3(a*2.,r*4.,p.x)))*.75);
 float fib=ns(p*vec3(5.,120.,120.))-.5;col*=1.+fib*.16*(1.-end);
 col*=1.-end*.10*smoothstep(.62,.9,ns(vec3(a*38.,r*2.,1.)));
 col*=1.-(1.-end)*.055*smoothstep(.2,1.,sin(p.x*95.+ns(p*3.)*2.));
 return col*(.93+.14*ns(p*3.));}
`;

export function woodMaterial(uniforms = {}) {
  const u = { uCut: { value: 9 }, uCutX: { value: 9 }, uR: { value: 0.8 }, ...uniforms };
  const m = new MeshStandardMaterial({ roughness: 0.82, metalness: 0, side: DoubleSide });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 wood;varying vec4 vW;varying vec3 vVx,vVy,vVz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=wood;vVx=normalMatrix[0];vVy=normalMatrix[1];vVz=normalMatrix[2];');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vW;varying vec3 vVx,vVy,vVz;uniform float uCut,uCutX,uR;\n${NOISE}`)
      .replace('#include <color_fragment>', `
        vec3 wp=vW.xyz;float isBark=step(.5,vW.w)*step(vW.w,1.5),isEnd=step(1.5,vW.w);
        float rim=smoothstep(uR-.055,uR-.035,length(wp.yz));
        vec3 wc=isBark>.5?bark(wp):mix(timber(wp,isEnd),bark(wp)*.8,rim);
        float kerf=(1.-smoothstep(.006,.011,abs(wp.y-uCut)))*step(uCutX,wp.x);
        diffuseColor.rgb=wc*(1.-kerf*.93);`)
      // Solid pieces carry correct outward normals; skip three's back-face flip.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <normal_fragment_maps>', `
        if(vW.w>.5&&vW.w<1.5){vec3 bp=vW.xyz;float e=.006+.6*length(fwidth(bp)),b0=barkH(bp);
        vec3 g=vec3(barkH(bp+vec3(e,0,0)),barkH(bp+vec3(0,e,0)),barkH(bp+vec3(0,0,e)))-b0;
        g=normalize(vVx)*g.x+normalize(vVy)*g.y+normalize(vVz)*g.z;g*=.05/e;g-=normal*dot(g,normal);normal=normalize(normal-g);}`);
  };
  return m;
}
