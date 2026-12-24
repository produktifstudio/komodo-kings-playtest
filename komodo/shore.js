// Where the sea meets the land: the waves that run up the beach, the lace they leave, the wet sand behind them. And the far hills that stand in the sea.
import * as T from 'three';
/* One piece of shader for the sea and for the ground, so that a wave runs from one onto the other without a seam.
   s: metres along the ground from the waterline, more is farther out. A beach drops .13 m a metre under water and climbs .075 above it (raw() in island.js), so depth and height give the metres.
   x: the solid front of a wave, y: lace, z: how wet the sand is. Needs ns() */
export const SHORE = `
  vec2 sh2(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
  float lace9(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+sh2(i+g+200.)*.92-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
  float foam9(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),k=sh2(i+g+200.),r=(g+k*.92-f);float d=dot(r,r)*(.75+.7*k.x);if(d<a){b=a;a=d;}else b=min(b,d);}a=sqrt(a);return 1.-2.*a/(a+sqrt(b));} // 0 on a thread, 1 in the middle of a round hole
  vec3 surf9(vec2 q,float s,float t){
    float P=t*.55+ns(q*.07)*5.;P+=.45*sin(P+2.);float run=.5+.5*sin(P),out9=smoothstep(-.3,.8,cos(P)),jag=(ns(q*.55)-.5)*1.5+(ns(q*1.9+7.)-.5)*.5,w=s-mix(-1.5,2.3,run)-jag;
    float wet=max(smoothstep(-.06,.08,w),smoothstep(-1.75,-1.45,s-jag)*.8*exp(min(w,0.)*.32));
    float bub=ns(q*6.5+t*.12),front=smoothstep(-.02,.05,w)*smoothstep(.36,.10,w+bub*.10)*mix(1.,.75,out9)*(.66+.34*smoothstep(.15,.65,bub));
    float L=mix(3.4,2.2,out9),on=smoothstep(.04,.2,w)*smoothstep(L,.3,w),far=w/L; // behind the front of the wave
    float ph=(s*.715+t*.9+ns(q*.045)*6.)/6.2832,m=fract(ph)*8.8,zone=smoothstep(2.4,4.2,s)*smoothstep(11.5,7.5,s)*smoothstep(.40,.66,ns(q*.33-t*.08)); // small breakers farther out
    front=max(front,zone*.85*smoothstep(0.,.08,m)*smoothstep(.36,.10,m+bub*.1)*(.55+.45*smoothstep(.15,.65,bub)));float tr=zone*smoothstep(.1,.35,m)*smoothstep(3.,.4,m);far=tr>on?m/3.:far;on=max(on,tr);
    float y=0.;if(on>.01){vec2 e=q*2.5+vec2(ns(q*1.2+t*.05),ns(q*1.2+9.-t*.05))*1.7+vec2(ns(q*4.1),ns(q*4.1+5.))*.55;float th=mix(.62,.07,pow(clamp(far,0.,1.),.6))*(.55+.9*ns(q*2.3+3.)),a=foam9(e),b=foam9(e*2.6+5.),bl=smoothstep(.2,.7,fwidth(e.x)+fwidth(e.y));
      y=mix(max(smoothstep(th,th*.45,a),smoothstep(th*.9,th*.3,b)*.62*smoothstep(1.,.1,far)),th*1.9,bl)*on*.60*(.62+.38*bub);}
    return vec3(front,y,wet);}`;
/* what a wave does to the ground it runs over. hs: height of the ground, c: its colour, kF: how much of it is under a film of water, kO: foam. Only down to the waterline: below it the sea draws the foam, and the sun plays on the sand as it always did */
export const SAND = `{float sq=-(hs-kSea)/.075;if(hs<kSea)sq=(kSea-hs)/.13;kF=0.;kO=0.;if(sq>-3.6&&sq<.6&&ks>.02){vec3 u9=surf9(q,sq,kTime)*smoothstep(.6,.1,sq);kF=u9.z*ks;kO=min(1.,u9.x+u9.y)*ks;c*=mix(1.,.80,kF);c*=1.-kO;kN*=1.-.75*kF;}}`;

/* a far hill: a plate of land wide enough for its flattest foot, its edge always deep under the sea */
export const hill = (a, r, h, noise, ridge) => {
  const n = 58, R = r * 1.42, geo = new T.PlaneGeometry(R * 2, R * 2, n, n).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z), e = q / r * (1 + .5 * (noise(x * .012 + a * 7, z * .012) - .5)); let k = Math.min(1, Math.max(0, (q / R - .84) / .14)); k = k * k * (3 - 2 * k);
    p.setY(i, (h * Math.pow(Math.max(0, 1 - e), .9) * (.45 + 1.1 * ridge(x * .009 + a * 5, z * .009)) - 3 * (e > 1 ? 1 : 0)) * (1 - k) - 12 * k);
  } geo.computeVertexNormals(); return geo;
};
/* a thin bright line of mist where the hills stand in the sea */
export const mist = m => {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
    {vec3 w9=transpose(mat3(viewMatrix))*(-vViewPosition);float y9=max(cameraPosition.y+w9.y,0.);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(normalize(vec3(w9.x,length(w9)*.012,w9.z)),kSun)*1.02,.62*exp(-y9*.13)+.16*exp(-y9*.035));}`); }; m.customProgramCacheKey = () => key() + 'mist';
};
