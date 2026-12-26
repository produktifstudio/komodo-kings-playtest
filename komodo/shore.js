// Where the sea meets the land: the waves that run up the beach, the lace they leave, the wet sand behind them. And the far hills that stand in the sea.
import * as T from 'three';
import { U } from './engine.js';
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
/* the face of the far hills, from the pictures of rock that are loaded anyway, laid on from three sides, 160 m and 48 m wide: rock, woods on the gentle slopes, snow on the ledges. hA9: colour of the woods, hB9: of the rock, hK9: how much wood, snow, and how rough */
export const face = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 hL9,hN9;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhL9=position;hN9=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 hL9,hN9;uniform vec3 hA9,hB9,hK9;uniform sampler2D tR,nR,nS;float hh9(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float hn9(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hh9(i),hh9(i+vec2(1,0)),f.x),mix(hh9(i+vec2(0,1)),hh9(i+1.),f.x),f.y);}
      vec3 bs9(sampler2D t,float s,float o,vec3 a){vec3 x=texture2D(t,hL9.zy*s+o).xyz*2.-1.,z=texture2D(t,hL9.xy*s+o).xyz*2.-1.,y=texture2D(t,hL9.xz*s+o).xyz*2.-1.;return a.x*vec3(0.,x.y,x.x)+a.z*vec3(z.x,z.y,0.)+a.y*vec3(y.x,0.,y.y);}
      float cs9(float s,float o,vec3 a){return dot(texture2D(tR,hL9.zy*s+o).rgb*a.x+texture2D(tR,hL9.xy*s+o).rgb*a.z+texture2D(tR,hL9.xz*s+o).rgb*a.y,vec3(2.165));}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 N9=normalize(hN9),a9=pow(abs(N9),vec3(2.));a9/=a9.x+a9.y+a9.z;float v9=clamp(.5+(cs9(.0062,.0,a9)-1.)*.9+(cs9(.021,.4,a9)-1.)*.8,0.,1.);
      vec3 n9=normalize(N9+bs9(nS,.0062,.0,a9)*hK9.z+bs9(nR,.0185,.4,a9)*hK9.z*1.1);float pa9=hn9(hL9.xz*.012+5.),hi9=smoothstep(35.,120.,hL9.y+(v9-.5)*70.+(pa9-.5)*40.);
      float wood9=smoothstep(.40,.66,n9.y+(.5-v9)*.35+(pa9-.5)*.25)*(1.-hi9)*hK9.x,cr9=hn9(hL9.xz*.33)*.6+hn9(hL9.xz*.71)*.4;
      vec3 k9=mix(diffuseColor.rgb*hB9*(.40+1.1*v9),diffuseColor.rgb*hA9*(.40+.95*cr9)*(.70+.5*v9),wood9);diffuseColor.rgb=mix(k9,vec3(.80,.86,.95),hK9.y*smoothstep(.50,.66,n9.y+(v9-.5)*.12)*smoothstep(4.,30.,hL9.y));`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(n9,0.)).xyz);');
};
/* a thin bright line of mist where the hills stand in the sea. In a storm they go to the colour of the sky right behind them (the same sum as in the dome, engine.js): the plain haze carries the glow of the sun, is brighter than the sky further up, and they stood before it like paper */
export const mist = m => {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.kStorm = U.storm; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kStorm;').replace('#include <fog_fragment>', `#include <fog_fragment>
    {vec3 w9=transpose(mat3(viewMatrix))*(-vViewPosition);float y9=max(cameraPosition.y+w9.y,0.);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(normalize(vec3(w9.x,length(w9)*.012,w9.z)),kSun)*1.02,(.62*exp(-y9*.13)+.16*exp(-y9*.035))*exp(-length(w9)*kStorm));
    if(kStorm>1e-5){vec3 n9=normalize(w9);float s9=1.-exp(-kStorm*16./(max(n9.y,0.)+.02));vec3 b9=mix(skyCol(n9,kSun),skyCol(normalize(vec3(n9.x,abs(n9.y)*.3+.015,n9.z)),kSun)*.88,s9);gl_FragColor.rgb=mix(gl_FragColor.rgb,b9*.96,1.-exp(-length(w9)*kStorm*1.3));}}`); }; m.customProgramCacheKey = () => key() + 'mist';
};
