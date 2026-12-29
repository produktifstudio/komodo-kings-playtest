// The dead ground under a plantation of Sawit Corp, and what lies on it. Four layers, no lines of light:
//   burnt crust     scanned rubble, darkened to coal, broken into curled plates of three sizes, with real depth in the cracks
//   ash             pale and dull, it lies on what stands up
//   tar             black, wet, mirrors the sky. It fills the ground from below: the cracks first, then the hollows
//   poison          a yellow crust where tar dried, and a dim glow deep in a few cracks near the palms
// People made this place, so it is square: four blocks with a ditch round each of them, two roads that cross between them, furrows, and the palms in rows (plan9). From a hill you see four black squares.
// On top: roots, heaps of cut leaves between the rows, black hoses along them, pegs at the corners, a pile of burnt trunks, all in one draw. oil.js asks for it, sawit.js says where.
import * as T from 'three';
import { V, height, slope, mix, smooth, LAND } from './island.js';
import { lit, U } from './engine.js';
import { PHONE } from './phone.js';
const { sin, cos, PI, max, min, abs, floor, hypot: hyp } = Math, grain = i => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
export const HALF = 18.5, ROW = [6, 13]; /* half the side of a plantation, and how far the rows are from its middle */ let E, crust, fieldM, rootM; const RIM = 3, CELL = 3.5; export const init = g => { E = g.E; };

/* ---------- the crust: painted once by the graphics card, 10 metres wide, repeats without a seam. rg: how it leans, b: the wide cracks, a: how high ---------- */
const TILE = `vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
float ns(vec2 u,float n){u*=n;vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1.,0.),n)),f.x),mix(h1(mod(i+vec2(0.,1.),n)),h1(mod(i+1.,n)),f.x),f.y);}
float fb(vec2 u,float n){return ns(u,n)*.5+ns(u+.13,n*2.)*.25+ns(u+.31,n*4.)*.125+ns(u+.57,n*8.)*.0625+.03;}
vec4 cells(vec2 u,float n,float s){vec2 p=u*n,i=floor(p),f=fract(p),mg=vec2(0.),mr=mg;float md=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+h2(mod(i+g,n)+s)*.86+.07-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}float bd=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(float(x),float(y)),r=g+h2(mod(i+g,n)+s)*.86+.07-f;if(dot(mr-r,mr-r)>1e-5)bd=min(bd,dot(.5*(mr+r),normalize(r-mr)));}vec2 id=h2(mod(i+mg,n)+s+7.);return vec4(bd,id.x,dot(mr,id-.5),sqrt(md));}`;
export const noise = { value: null }; /* baked with the crust, ready after mats() */
function paint() {
  const S = PHONE || E.high === false ? 512 : 1024, R = E.R, pass = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f });
  const a = new T.WebGLRenderTarget(S, S, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }), b = new T.WebGLRenderTarget(S, S, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: min(PHONE ? 2 : 4, R.capabilities.getMaxAnisotropy()) });
  const m1 = pass(TILE + `void main(){vec2 u=v,w=u+.030*(vec2(fb(u,7.),fb(u+.37,7.))-.5)+.007*(vec2(ns(u,41.),ns(u+.21,41.))-.5);
    vec4 A=cells(w,6.,0.),B=cells(w,17.,11.),C=cells(w,46.,23.),P=cells(u,64.,31.);float oA=smoothstep(.36,.60,fb(u+.2,3.)),oB=smoothstep(.34,.56,fb(u+.6,5.)),oC=smoothstep(.40,.58,fb(u+.8,6.));
    float wA=mix(.006,.105,oA)*(.45+1.1*ns(u,19.)),cA=1.-smoothstep(wA*.25,wA,A.x),wB=mix(.0,.105,oB)*(.4+1.2*ns(u+.4,37.))+.001,cB=1.-smoothstep(wB*.2,wB,B.x),cC=(1.-smoothstep(.0,.075,C.x))*oC;
    float h=.60+.42*(fb(u,5.)-.5)+.10*(fb(u+.5,40.)-.5);h+=.13*exp(-B.x*9.)*oB+.10*exp(-A.x*8.)*oA+.16*B.z*oB+.05*(B.y-.5);h-=.05*cC;h=mix(h,h-.24,cB);h=mix(h,.02+.10*ns(u,60.),cA);
    float st=step(.86,P.y)*smoothstep(.42,.12,P.w)*(1.-cA);h+=.13*st;gl_FragColor=vec4(h,cA,cB,1.);}`, {});
  const m2 = pass('uniform sampler2D t;uniform float e;void main(){vec4 c=texture2D(t,v);float x=texture2D(t,v-vec2(e,0.)).r-texture2D(t,v+vec2(e,0.)).r,y=texture2D(t,v-vec2(0.,e)).r-texture2D(t,v+vec2(0.,e)).r;vec2 n=vec2(x,y)*.16/(20.*e);n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,max(c.g,c.b*.45),clamp(c.r,0.,1.));}', { t: { value: a.texture }, e: { value: 1 / S } });
  const z = new T.WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), m3 = pass(TILE + 'float nz(float k){vec2 p=v*16.,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,16.)+k),h1(mod(i+vec2(1.,0.),16.)+k),f.x),mix(h1(mod(i+vec2(0.,1.),16.)+k),h1(mod(i+1.,16.)+k),f.x),f.y);}void main(){gl_FragColor=vec4(nz(0.),nz(37.),nz(71.),nz(113.));}', {});
  const old = R.getRenderTarget(); E.run(m1, a); E.run(m2, b); E.run(m3, z); R.setRenderTarget(old); a.dispose(); m1.dispose(); m2.dispose(); m3.dispose(); noise.value = z.texture; return b.texture;
}

/* what the machines did to the ground. l: metres from the middle. Gives back how high it lies, how deep in a ditch, how far inside a block (0 at its edge), and how much of a wheel track */
const PLAN = `vec4 plan9(vec2 l,float f){vec2 q=abs(l);float a=min(q.x,q.y),b=max(q.x,q.y),d=min(a-2.6,16.4-b),di=smoothstep(.75,.18,abs(d)),in9=smoothstep(.5,1.3,d),c=abs(a-1.05),w=(1.-smoothstep(.20,.36,c))*step(a,2.3)+(1.-smoothstep(.14,.30,abs(b-17.55)))*step(17.,b),al=q.x<q.y?l.y:l.x;
  float h=-.62*di+in9*(.10+.13*cos((q.x-6.)*.8976)+.085*f*sin(l.x*5.385))-w*(.17+.05*f*sin(al*17.))+(1.-smoothstep(.3,.9,abs(d+1.)))*.06;return vec4(h,di,d,w);}`;
/* ---------- the materials ---------- */
const NOISE = 'vec4 z9(vec2 p){return texture2D(tZ9,p*.0625);}'; /* a baked picture of noise, 16 cells wide, four of them at once. Worked out on the spot it cost half the frame on a phone */
const mats = () => {
  if (fieldM) return; crust = paint(); const pics = LAND.pics;
  const hi = !PHONE && E.high !== false, G = (t, u, k = '') => hi ? `textureGrad(${t},${u},dx${k},dy${k})` : `texture2D(${t},${u})`; /* phones: no walk into the cracks, a third of the readings */ fieldM = lit(new T.MeshStandardMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, blendEquationAlpha: T.MaxEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, roughness: 1, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), s => {
    Object.assign(s.uniforms, { sw9: U.time, nt9: U.night, hi9: U.hi, tB9: { value: crust }, tZ9: noise, tC9: { value: pics.stone }, nC9: { value: pics.stoneN }, tE9: { value: pics.dirt } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float e9,g9;varying vec3 vW9,vN9;varying vec2 vL9;varying float vE9,vG9;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW9=(modelMatrix*vec4(position,1.)).xyz;vN9=normal;vE9=e9;vG9=g9;vL9=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float sw9,nt9,hi9;uniform sampler2D tB9,tC9,nC9,tE9,tZ9;varying vec3 vW9,vN9;varying vec2 vL9;varying float vE9,vG9;vec3 kn9=vec3(0.,1.,0.);float ro9=1.,ao9=1.,tar9=0.;vec3 em9=vec3(0.),lw9=vec3(0.);float h8(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}${NOISE}${PLAN}`)
      .replace('#include <color_fragment>', `
      vec2 p=vW9.xz,uv=p*.1,dx=dFdx(uv),dy=dFdy(uv);vec3 E9=cameraPosition-vW9;float ds=length(E9);E9/=ds;vec4 z1=z9(p*.15+3.),z2=z9(p*.45+9.),z3=z9(p*.85+31.),z4=z9(p*2.3);float m1=z1.r,m2=z2.r,m3=z4.r;
      /* the plan of the place. Nobody digs a perfect line */
      vec2 L9=vL9+(vec2(m2,z2.g)-.5)*.55+(vec2(m3,z4.g)-.5)*.16;float fu=smoothstep(34.,12.,ds);vec4 A9=plan9(L9,fu);vec2 q9=abs(L9);float b9=max(q9.x,q9.y),rd=1.-smoothstep(-.9,-.2,A9.z),til=smoothstep(.5,1.4,A9.z),rw=.5+.5*cos((q9.x-6.)*.8976);vec2 sl=vec2(plan9(L9+vec2(.07,0.),fu).x,plan9(L9+vec2(0.,.07),fu).x)-A9.x;
      /* into the cracks */
      ${hi ? `float near9=smoothstep(24.,13.,ds)*hi9*(1.-til)*(1.-A9.y);if(near9>.02){vec2 st=E9.xz/max(E9.y,.42)*.014*near9;float lod=log2(max(length(dx),length(dy))*1024.),H=.92,k=0.,k0=1.,q=.92/9.;for(int i=0;i<9;i++){k=textureLod(tB9,uv,lod).a;if(k>=H)break;k0=k;H-=q;uv-=st*q;}float a=k-H,b=(H+q)-k0;uv+=st*q*clamp(a/max(a+b,1e-3),0.,1.);p=uv*10.;}` : ''}
      vec4 B=${G('tB9', 'uv')};vec3 rk=${G('tC9', 'uv*2.3', '*2.3')}.rgb,so=${G('tE9', 'uv*2.4+.3', '*2.4')}.rgb;vec2 bn=(B.xy*2.-1.)*mix(1.,.62,til);float h=B.a,cr=B.b*(1.-.72*til)*(1.-.5*rd),l=dot(rk,vec3(.34)),ls=dot(so,vec3(.34));
      /* it ends in a line, only a little torn, and the soil in front of it is already sick */
      float e=vE9+(m2-.5)*.9+(m3-.5)*.5+(h-.6)*.7,in9=smoothstep(.0,.5,e),pre=smoothstep(-2.2,.3,e);if(pre<.01)discard;h=clamp(h+A9.x,0.,1.);
      float mid=smoothstep(20.,8.,b9);
      /* burnt crust: every tone of coal, never one flat black */
      float t=smoothstep(.05,.42,mix(l,ls,smoothstep(.35,.65,m1)));vec3 c=mix(vec3(.030,.0275,.027),vec3(.30,.275,.25),t*t*(.55+.9*m2));c*=mix(.62,1.18,smoothstep(.35,.8,h));c=mix(c,c*vec3(1.35,.82,.62),smoothstep(.55,.85,z1.b)*.7);
      /* ash */
      float as=smoothstep(.50,.72,m1*.42+z3.r*.30+(h-.5)*.55+(1.-mid)*.10+(l-.25)*.25)*(1.-cr);vec3 ac=mix(vec3(.17,.162,.155),vec3(.40,.38,.355),m3*.6+t*.5);c=mix(c,ac,as*.80*(1.-.55*til));
      /* the roads are pressed flat and pale, the beds are black, and between the rows lies old ash: that is what you see from a hill */
      c=mix(c,(ac*.62+c*.45)*vec3(1.10,.98,.84)*(1.-.45*A9.w),rd*.78*step(b9,16.6)+.35*smoothstep(16.6,17.,b9));c*=mix(1.,mix(1.22,.60,rw),til);
      /* tar comes from below */
      float lv=smoothstep(.50,.90,z1.g*.72+m2*.28)*.60*(1.-.75*til)*(1.-.6*rd)+.05+.17*A9.y+.10*A9.w*step(.52,z1.b),dp=lv-h;tar9=smoothstep(-.012,.035,dp)*in9;
      /* the yellow crust where it dried */
      float ys=smoothstep(-.17,-.02,dp)*(1.-tar9)*smoothstep(.30,.70,z3.g+m3*.25)*mid;c=mix(c,vec3(.30,.31,.035)*(.35+1.1*t)*(.6+.8*m3),ys*.62);
      ao9=mix(1.,.16,cr)*mix(.55,1.,smoothstep(.30,.72,h));c*=ao9;
      c=mix(c,vec3(.0070,.0075,.0055),tar9);ro9=mix(mix(.90,.60,smoothstep(.35,.0,h)),.10+.30*m3*m3+.18*smoothstep(.10,.0,dp),tar9);
      vec2 rn=${hi ? 'textureGrad(nC9,uv*2.3,dx*2.3,dy*2.3).xy*2.-1.' : 'vec2(0.)'};vec2 wv=vec2(0.);if(tar9>.01){float rp=sw9*.35;wv=(z9(p*1.1+rp).rg-z9(p*1.1-rp+vec2(.4,.1)).rg)*.06;}
      kn9=normalize(vN9+mix(vec3(bn.x*1.5+rn.x*.75*(1.-.6*as),0.,bn.y*1.5+rn.y*.75*(1.-.6*as)),vec3(wv.x,0.,wv.y),tar9)*mix(.35,1.,smoothstep(60.,18.,ds))-vec3(sl.x,0.,sl.y)*14.*(1.-tar9)*mix(.45,1.,fu));
      /* the glow: deep, dim, in few places, and it breathes */
      float sp=smoothstep(.50,.80,z2.b*.75+m2*.25)*max(A9.y,smoothstep(.2,1.,rw*til))*.9,fl=sp<.01?0.:z9(p*4.+vec2(sw9*.25,-sw9*.18)).r*z9(p*8.-sw9*.3).g,bt=.62+.38*sin(sw9*1.1-b9*.55+m1*6.);em9=(vec3(.085,.21,.016)*smoothstep(.35,1.,cr)*(.10+2.2*fl)*(1.-tar9*.55)+vec3(.018,.050,.003)*smoothstep(.20,.0,h-lv)*(1.-tar9))*sp*bt*1.5*in9;/* the fruit above lights the ground */ lw9=vec3(1.,.34,.075)*(c+vec3(.016))*vG9*mix(1.,4.6,nt9)*(.90+.10*sin(sw9*1.5+p.x))*mix(1.,.35,cr)*in9;em9+=lw9;
      /* bubbles in the tar */
      ${hi ? `if(tar9>.5&&sp>.01){vec2 bi=floor(p*2.2),bf=fract(p*2.2)-.5-(vec2(h8(bi),h8(bi+9.))-.5)*.5;float bl=fract(sw9*.23+h8(bi+4.)),br=.26*bl*step(.62,h8(bi+15.)),bd=length(bf);if(br>.02&&tar9>.5){float o=smoothstep(br,br*.82,bd)*step(bl,.93);kn9=normalize(mix(kn9,normalize(vec3(bf.x/br,.75,bf.y/br)),o*.9));em9+=vec3(.05,.13,.01)*o*(1.-smoothstep(0.,br,bd))*sp;}}` : ''}
      c=mix(c*1.15+vec3(.020,.017,.008),c,in9);diffuseColor.rgb=c;diffuseColor.a=max(in9,pre*.62);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro9;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(kn9,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em9;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(gl_FragColor.a>.99){float a=.333*lw9.r*nt9;gl_FragColor.a+=a;gl_FragColor.rgb/=1.+a;} /* say how much light was added, or the night colours turn it grey (engine.js) */').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(ao9*.35,1.,tar9);reflectedLight.directSpecular*=mix(ao9*.5,1.,tar9);');
  });
  rootM = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), s => { s.uniforms.nt9 = U.night; bark(s, 0); });
};
/* old wood that turned to stone. k9: what it is (0 wood, 1 only its colour), then where on the picture. The palms use it too, see oil.js */
export const BARKF = `vec3 rock9(vec2 u){return texture2D(tK9,u).rgb;}vec3 lean9(vec3 n,vec2 u,float k){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 s=dFdx(u),t=dFdy(u);vec3 q1=cross(b,n),q0=cross(n,a),X=q1*s.x+q0*t.x,Y=q1*s.y+q0*t.y;float d=max(dot(X,X),dot(Y,Y)),q=d==0.?0.:inversesqrt(d);vec3 m=texture2D(tN9,u).xyz*2.-1.;return normalize(X*(m.x*q*k)+Y*(m.y*q*k)+n*m.z);}`;
export const pics9 = s => Object.assign(s.uniforms, { tK9: { value: LAND.pics.rock }, tN9: { value: LAND.pics.rockN } });
function bark(s) {
  pics9(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 k9;varying vec3 vK9;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK9=k9;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK9;float rt9=0.;uniform float nt9;uniform sampler2D tK9,tN9;').replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + BARKF).replace('#include <color_fragment>', '#include <color_fragment>\nif(vK9.x<.5){float l=dot(rock9(vK9.yz),vec3(.34));diffuseColor.rgb*=.34+6.*l*l+1.*l;}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vK9.x<.5){rt9=mix(.55,1.5,nt9)*(.15+.85*max(0.,inverseTransformDirection(normal,viewMatrix).y));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.34,.07)*rt9;}').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(vK9.x<.5)gl_FragColor.a+=.333*diffuseColor.r*rt9*nt9;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vK9.x<.5)normal=lean9(normal,vK9.yz,1.7);');
}

/* ---------- a tube along a path: roots, branches, ribs. pts: [x, y, z, radius] ---------- */
export function tube(O, pts, K, c, kind = 0, rep = 1, tip) {
  const n = pts.length, base = O.P.length / 3; let len = 0, A = V(), B = V(), D = V(), q = V(); for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)]; D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!i) { A.set(0, 1, 0); if (abs(D.y) > .9) A.set(1, 0, 0); } A.addScaledVector(D, -A.dot(D)).normalize(); B.crossVectors(D, A); if (i) len += hyp(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    for (let k = 0; k <= K; k++) { const w = k / K * 2 * PI, g = 1 + (kind ? 0 : .22 * (grain(i * 13 + (k % K) * 5 + base) - .5)); q.copy(A).multiplyScalar(cos(w)).addScaledVector(B, sin(w)); O.P.push(p[0] + q.x * p[3] * g, p[1] + q.y * p[3] * g, p[2] + q.z * p[3] * g); O.N.push(q.x, q.y, q.z); const t = tip ? i / (n - 1) : 0; O.C.push(...c.map((v, j) => tip ? mix(v, tip[j], t) : v)); O.U.push(kind, k / K * rep * .5, len * .42 + base * .137 % 1); } }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < K; k++) { const a = base + i * (K + 1) + k, b = a + K + 1; O.I.push(a, a + 1, b, b, a + 1, b + 1); }
}
const geo = O => { const g = new T.BufferGeometry(); for (const [n, l, s] of [['position', O.P, 3], ['normal', O.N, 3], ['color', O.C, 3], ['k9', O.U, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(l, s)); g.setIndex(O.I); return g; };
const WOOD = [.105, .080, .076], BONE = [.42, .37, .28], CHAR = [.030, .025, .024], PEG = [.40, .33, .23], TAPE = [.95, .22, .03], HOSE = [.060, .062, .070];
/* spots: where the palms stand, in the order they are planted. What belongs to a palm that is not there yet is not drawn */
function litter(x, z, y0, spots) {
  const O = { P: [], N: [], C: [], U: [], I: [] }, hi = !PHONE && E.high !== false, K = hi ? 6 : 4, s0 = floor(x * 7 + z * 3), g = (() => { let i = 0; return () => grain(s0 + ++i * 1.37); })(), Y = (a, b) => height(x + a, z + b) - y0;
  const flat = (a, b, c, n, k) => { const o = O.P.length / 3; O.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { O.N.push(...n); O.C.push(...k[i]); O.U.push(1, 0, 0); } O.I.push(o, o + 1, o + 2, o + 1, o, o + 2); };
  /* burnt grass is left only outside the ditch */
  for (let i = 0; i < (hi ? 70 : 30); i++) { const e = 17 + 3 * g(), f = (g() * 2 - 1) * 19, [a, b] = [[e, f], [-e, f], [f, e], [f, -e]][i % 4], h = Y(a, b), n = 5 + (g() * 5 | 0), t = .5 + g(); for (let j = 0; j < n; j++) { const w = g() * 6.28, l = (.16 + .34 * g()) * t, d = l * (.35 + .9 * g()), px = a + (g() - .5) * .22, pz = b + (g() - .5) * .22, o = O.P.length / 3, sx = -sin(w) * .013, sz = cos(w) * .013, ash = g() > .7 ? [.17, .15, .125] : [.034, .028, .024]; O.P.push(px - sx, h - .02, pz - sz, px + sx, h - .02, pz + sz, px + cos(w) * d * .45 - sx * .7, h + l * .75, pz + sin(w) * d * .45 - sz * .7, px + cos(w) * d * .45 + sx * .7, h + l * .75, pz + sin(w) * d * .45 + sz * .7, px + cos(w) * d, h + l * (.7 + .4 * g()), pz + sin(w) * d); for (let q = 0; q < 5; q++) { O.N.push(cos(w) * .3, .9, sin(w) * .3); O.C.push(...CHAR.map((v, i) => mix(v, ash[i], q > 1 ? 1 : .3))); O.U.push(1, 0, 0); } O.I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4, o + 1, o, o + 2, o + 1, o + 2, o + 3, o + 3, o + 2, o + 4); } }
  /* what grew here before: trunks, burnt and stacked at the edge */
  { const sx = g() < .5 ? 1 : -1, sz = g() < .5 ? 1 : -1, L = 4.4, X0 = sx * 9.5, Z0 = sz * 18.3; [[-.62, 0, .24], [-.10, 0, .27], [.46, 0, .23], [-.36, .42, .22], [.18, .44, .24], [-.08, .84, .19]].forEach(([d, up, r], i) => { const l = L * (.75 + .35 * g()), P = []; for (let j = 0; j <= 4; j++) { const t = j / 4 - .5, u = X0 + t * l + (i % 2) * .4; P.push([u, Y(u, Z0) + r * .8 + up + .03 * sin(j * 2 + i), Z0 + d + .05 * sin(j * 3 + i), r * (1 - .18 * (t + .5))]); } tube(O, [[P[0][0] - .01, P[0][1], P[0][2], .01], ...P, [P[4][0] + .01, P[4][1], P[4][2], .01]], K + 1, CHAR.map(v => v * 1.8), 0, 2); }); }
  /* what lived here: ribs beside the road */
  { const a = (g() < .5 ? 1 : -1) * (12 + 3 * g()), b = 1.7, w = g() * .8, S = .7 + .4 * g(), h = Y(a, b), W = (u, y, v) => [a + (cos(w) * u - sin(w) * v) * S, h + y * S, b + (sin(w) * u + cos(w) * v) * S]; tube(O, [-1, -.5, 0, .5, 1, 1.5].map((t, j) => [...W(t, .10 + .05 * sin(j * 2), .04 * sin(j * 3)), .055 * S * (1 - .12 * j)]), 5, BONE, 1, 1, BONE.map(v => v * .5)); for (let j = 0; j < 7; j++) for (const o of [1, -1]) { if (g() < .22) continue; const u = -.8 + j * .24, H = (.62 - .06 * abs(j - 2)) * (.6 + .5 * g()), l = [0, .25, .5, .75, 1].map(t => [...W(u + .12 * t, .10 + H * sin(t * 2.3), o * .46 * sin(t * 1.9)), .026 * S * (1 - .6 * t)]); tube(O, l, 4, BONE.map(v => v * (.6 + .5 * g())), 1, 1, BONE.map(v => v * .35)); } }
  const first = O.I.length, ends = [first];
  spots.forEach(([sx, sz], i) => { const px = sx - x, pz = sz - z, fx = Math.sign(px), fz = Math.sign(pz);
    /* with the first palm of a block comes everything that belongs to the block */
    if (i % 4 === 0) {
      for (const [a, b] of [[2.6, 2.6], [16.4, 2.6], [2.6, 16.4], [16.4, 16.4]]) { const u = a * fx, v = b * fz, h = Y(u, v), l = .07 * (g() - .5), H = 1.0; tube(O, [[u, h - .1, v, .042], [u + l * .6, h + H * .72, v + l * .4, .040]], 4, PEG, 1); tube(O, [[u + l * .6, h + H * .72, v + l * .4, .050], [u + l, h + H, v + l * .6, .048], [u + l, h + H + .01, v + l * .6, .004]], 4, TAPE, 1); }
      /* a hose along every row, it brings the poison */ for (const r of ROW) { const P = []; for (let j = 0; j <= (hi ? 12 : 7); j++) { const v = mix(2.1, 16.2, j / (hi ? 12 : 7)), u = r + .72 + .05 * sin(j * 1.9 + r); P.push([u * fx, Y(u * fx, v * fz) + .035, v * fz, .034]); } tube(O, P, hi ? 5 : 3, HOSE, 1); }
      /* cut leaves in heaps between the two rows */ for (let q = 0; q < (hi ? 3 : 2); q++) { const v0 = (hi ? 5.2 + q * 4.3 : 6.5 + q * 6), n = hi ? 5 : 3; for (let f = 0; f < n; f++) { const w = (f % 2 ? 1 : -1) * .18 + (g() - .5) * .35 + PI / 2, l = 2.1 + .7 * g(), ox = (9.5 + (g() - .5) * .9) * fx, oz = v0 * fz, up = .05 + .075 * f, at = t => { const u = ox + cos(w) * l * (t - .5), v = oz + sin(w) * l * (t - .5); return [u, Y(u, v) + up + .16 * sin(t * PI), v]; }, L = [0, .35, .7, 1].map(t => [...at(t), .034 * (1 - .8 * t)]), base = f % 3 ? [.075, .052, .034] : [.135, .098, .058], tip = base.map(c => c * .55); tube(O, L, 3, base, 1); for (let j = 1; j <= (hi ? 9 : 5); j++) { const t = j / (hi ? 10 : 6), c = at(t), e = at(t + .05), m = (hi ? .62 : .72) * sin(PI * min(.95, .2 + t * .74)) * (.8 + .4 * g()); for (const o of [1, -1]) { const u = c[0] + (cos(w) * .5 - sin(w) * o) * m, v = c[2] + (sin(w) * .5 + cos(w) * o) * m; flat(c, e, [u, Y(u, v) + up * .7 + .02 + .06 * g(), v], [.1 * o, .98, .1], [base, base, tip]); } } } }
    }
    const n = hi ? 4 : 3, t0 = g() * 6.28; for (let k = 0; k < n; k++) {
    let a = t0 + k / n * 6.283 + (g() - .5) * .6, u = px + cos(a) * .30, v = pz + sin(a) * .30; const L = [], N = hi ? 9 : 6, l = 1.7 + 1.5 * g(), r0 = .16 + .09 * g(), ph = g() * 9; for (let j = 0; j <= N; j++) { const t = j / N, r = r0 * (1 - t) ** .8 + .012, up = j < 1 ? .30 : .55 * r + .14 * max(0, sin(t * 9 + ph)) * (1 - t) - .05 * t; L.push([u, Y(u, v) + up, v, r]); a += (g() - .5) * .85; u += cos(a) * l / N; v += sin(a) * l / N; }
    tube(O, L, K, WOOD, 0, 2, WOOD.map(v => v * .45)); }
    ends.push(O.I.length); });
  const m = new T.Mesh(geo(O), rootM); m.ends9 = ends; m.castShadow = hi; m.receiveShadow = true; return m;
}

/* ---------- the ground dies with every palm, one square after the other. It lies on the hill as it is ---------- */
export function field(x, z, n = 16, spots = []) {
  /* the same corners and the same triangles as the island itself (one every metre), or it would sink into the hills between them */
  mats(); const P = [], N9 = [], I = [], y0 = height(x, z), W = HALF + RIM, e = .5, x0 = Math.ceil(x - W), z0 = Math.ceil(z - W), K = floor(2 * W);
  for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const X = x0 + i, Z = z0 + j; P.push(X - x, height(X, Z) - y0 + .02, Z - z); const n = V(height(X - e, Z) - height(X + e, Z), 2 * e, height(X, Z - e) - height(X, Z + e)).normalize(); N9.push(n.x, n.y, n.z); }
  for (let j = 0; j < K - 1; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i, b = a + K, c = b + 1, d = a + 1; I.push(a, b, d, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N9, 3)); g.setAttribute('e9', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setAttribute('g9', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(I); const m = new T.Mesh(g, fieldM); m.spots9 = spots.map(([a, b]) => [a - x, b - z]); m.position.set(x, y0, z); m.receiveShadow = true; m.renderOrder = 1; m.root9 = litter(x, z, y0, spots); m.add(m.root9); spread(m, n); lamps(m, spots.map((_, i) => i < n ? 1 : 0)); return m;
}
/* n: how many palms are in the ground. Each one kills its own square, and the roads between them die on the way. gone: 0 to 1, the whole place goes back into the ground from its edges */
export function spread(m, n, gone = 0) {
  const key = n + gone * 100; if (m.u9 === key) return; m.u9 = key; const p = m.geometry.attributes.position, c = m.geometry.attributes.e9, S = m.spots9, all = n >= S.length, arm = 2 + 16.5 * n / S.length;
  for (let i = 0; i < p.count; i++) { const X = abs(p.getX(i)), Z = abs(p.getZ(i)), b = max(X, Z); let e = all ? HALF - b : -9; if (gone) e -= gone * 26; else if (!all) { if (n) e = max(e, min(2.9 - min(X, Z), arm - b)); for (let k = 0; k < n; k++) e = max(e, CELL + .3 - max(abs(p.getX(i) - S[k][0]), abs(p.getZ(i) - S[k][1]))); } c.array[i] = e; } c.needsUpdate = true;
  const e = m.root9.ends9; m.root9.geometry.setDrawRange(0, e[max(0, min(e.length - 1, n))]); m.root9.visible = gone < .3;
}
/* the pools of light under the palms that carry fruit. on: for each palm whether it stands */
export function lamps(m, on) { const key = on.join(); if (m.on9 === key) return; m.on9 = key; const p = m.geometry.attributes.position, c = m.geometry.attributes.g9; for (let i = 0; i < p.count; i++) { let v = 0; m.spots9.forEach(([a, b], k) => { if (on[k]) { const d = (p.getX(i) - a) ** 2 + (p.getZ(i) - b) ** 2; v += 1.15 * Math.exp(-d / 7); } }); c.array[i] = min(1.7, v); } c.needsUpdate = true; }
export const free = m => { if (!m?.root9) return 0; E.scene.remove(m); m.geometry.dispose(); m.root9.geometry.dispose(); return 1; };
