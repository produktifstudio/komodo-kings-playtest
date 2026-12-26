// The pictures of the island laws (laws.js): rain, snow and sand in the air, drops on the ground, big clouds, a wall of sand, a running herd, ice on a pond, shapes you smell.
// Everything moves on the graphics card. A picture that is not in use is not drawn.
import * as T from 'three';
import { lit, U, SKY, shine } from './engine.js';
import { Body } from './beasts.js';
import { height, rnd, POND, ICE, SEA, SIZE } from './island.js';
import { LI, SD } from './dust.js';
const NS = 'float h1(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}', v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cards = (n, o) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k in o) g.setAttribute(k, o[k]); g.instanceCount = n; return g; };
let E, G;
const show = (geo, mat, order = 3) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; E.scene.add(m); return m; };

/* ---------- what flies past the lens: drops, flakes, grains. One box of them travels with you ---------- */
const FALL = 2200; let fall; export const air = { eye: { value: v3() }, off: { value: v3() }, vel: { value: v3(0, -1, 0) }, shp: { value: new T.Vector4(.5, .01, 0, 1) }, k: { value: 0 }, col: { value: v3(1, 1, 1) }, time: U.time }; // shp: length, width, how much they wander, share of them
const BOX = v3(26, 15, 26); function makeFall() {
  const a = new Float32Array(FALL * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  fall = show(cards(FALL, { o: new T.InstancedBufferAttribute(a, 4) }), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: air, vertexShader: `attribute vec4 o;uniform vec3 eye,off,vel;uniform vec4 shp;uniform float time;varying float a;varying vec2 q;
    void main(){vec3 L=vec3(26.,15.,26.),p=o.xyz*L+off+shp.z*vec3(sin(time*1.3+o.y*40.),sin(time*.9+o.z*50.)*.4,cos(time*1.1+o.x*40.));p=mod(p-eye+L*.5,L)-L*.5+eye;vec3 d=normalize(vel),e=normalize(p-cameraPosition),s=normalize(cross(d,e)+1e-4);float n=length(p-cameraPosition);
    a=step(o.w,shp.w)*smoothstep(1.2,3.2,n)*smoothstep(13.,8.,n)*(.45+.55*fract(o.w*37.));q=position.xy*2.;p+=d*position.y*shp.x*(.7+.6*o.w)+s*position.x*shp.y*(1.+n*.10);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'uniform vec3 col;uniform float k;varying float a;varying vec2 q;void main(){float b=max((1.-q.x*q.x)*(1.-q.y*q.y),0.);gl_FragColor=vec4(col,a*b*sqrt(b)*k);}' }), 4);
}
/* o: v how it flies, len, wid, wob, n share, c colour, a how strong */
export function sky(k, o, dt) { fall.visible = k > .01; if (!fall.visible) return; const L = LI.value; air.vel.value.set(...o.v); air.off.value.addScaledVector(air.vel.value, dt); for (const [q, s] of [['x', 26], ['y', 15], ['z', 26]]) air.off.value[q] %= s; air.eye.value.copy(E.cam.position); air.shp.value.set(o.len, o.wid, o.wob || 0, o.n * k); air.k.value = o.a * Math.min(1, k * 1.6); air.col.value.set(o.c[0] * L.x, o.c[1] * L.y, o.c[2] * L.z); }

/* ---------- drops that hit the ground and the water ---------- */
let drops; const dU = { eye: air.eye, time: U.time, k: { value: 0 }, sea: { value: 0 }, pond: { value: new T.Vector4() }, col: air.col, hT: { value: null } };
function makeDrops(hT) {
  dU.hT.value = hT; const N = 700, a = new Float32Array(N * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  drops = show(cards(N, { o: new T.InstancedBufferAttribute(a, 3) }), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: dU, vertexShader: `attribute vec3 o;uniform vec3 eye;uniform float time,k,sea;uniform vec4 pond;uniform sampler2D hT;varying float a,u;varying vec2 q;
    float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${SIZE})),0).r;}float hgt(vec2 w){vec2 u=w+${SIZE / 2}.;ivec2 i=ivec2(floor(u));vec2 f=fract(u);return mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+1),f.x),f.y);}
    void main(){float t=time*2.4+o.z*9.;float n=floor(t);u=t-n;vec2 L=vec2(20.),r=fract(o.xy+vec2(n*.7548,n*.5698)),p=mod(r*L-eye.xz+L*.5,L)-L*.5+eye.xz;float h=max(hgt(p),sea);if(distance(p,pond.xy)<pond.w+4.)h=max(h,pond.z);
    q=position.xy*2.;float s=.05+.20*u;vec3 w=vec3(p.x+position.x*s,h+.035,p.y+position.y*s);float d=distance(w,cameraPosition);a=k*(1.-u)*smoothstep(11.,6.,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'uniform vec3 col;varying float a,u;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(col*1.25,a*(smoothstep(.55,.8,r)*smoothstep(1.,.85,r)+.8*smoothstep(.35,.0,r)*step(u,.3)));}' }), 3);
}
export function patter(k) { drops.visible = k > .02; dU.k.value = k * .62; dU.sea.value = SEA.y; dU.pond.value.set(POND.x, POND.z, POND.y, POND.r); }

/* ---------- big soft clouds: the dust of a herd, sand, smoke ---------- */
const NC = 130, ca = new Float32Array(NC * 4), cb = new Float32Array(NC * 4), cv = new Float32Array(NC * 3); let clouds, ci = 0, cEnd = 0; const cU = { time: U.time, li: LI, sd: SD, col: { value: v3(.8, .6, .4) } };
function makeClouds() {
  const D = (q, n) => new T.InstancedBufferAttribute(q, n).setUsage(T.DynamicDrawUsage); for (let i = 0; i < NC; i++) cb[i * 4] = -99;
  clouds = show(cards(NC, { a: D(ca, 4), b: D(cb, 4), v: D(cv, 3) }), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: cU, vertexShader: `attribute vec4 a,b;attribute vec3 v;uniform float time;varying vec2 q;varying vec4 k;varying float y9;
    void main(){float g=time-b.x,u=g/b.y;q=position.xy*2.;float s=a.w*(.45+.75*sqrt(clamp(u,0.,1.)));vec3 p=a.xyz+v*(1.-exp(-g*.8))/.8;vec4 m=viewMatrix*vec4(p,1.);m.xy+=q*s*.5;gl_Position=projectionMatrix*m;y9=q.y*s*.5+p.y-a.y+a.w*.30;k=vec4(u,b.z,b.w*smoothstep(1.4,4.5,-m.z)*smoothstep(0.,.10,u)*(1.-smoothstep(.45,1.,u)),s);if(u>=1.||u<0.||k.z<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: NS + `uniform vec3 li,col;uniform vec2 sd;varying vec2 q;varying vec4 k;varying float y9;void main(){float r=dot(q,q);if(r>1.)discard;vec2 z=q*1.5+k.y*37.+vec2(0.,-k.x*.5);float n=ns(z)*.55+ns(z*2.6+5.)*.30+ns(z*6.1)*.15,b=1.-sqrt(r)*1.02+(n-.5)*1.05;float a=smoothstep(.10,.62,b)*k.z*smoothstep(-.1,.5,y9);if(a<.004)discard;
    gl_FragColor=vec4(col*li*(1.35+.42*dot(q,sd)+.5*(n-.5))*a+vec3(.045,.030,.020)*a,a);}` }), 3);
}
/* o: s size, life, a how dense, vx vy vz */
export function cloud(x, y, z, o = {}) { const i = ci = (ci + 1) % NC, t = U.time.value, L = o.life ?? 5; ca.set([x, y, z, o.s ?? 5], i * 4); cb.set([t, L, Math.random(), o.a ?? .5], i * 4); cv.set([o.vx || 0, o.vy ?? .3, o.vz || 0], i * 3); for (const k of ['a', 'b', 'v']) { const q = clouds.geometry.attributes[k]; q.addUpdateRange(i * q.itemSize, q.itemSize); q.needsUpdate = true; } cEnd = Math.max(cEnd, t + L); }
export const tone = c => cU.col.value.set(...c);

/* ---------- a wall that rolls over the island. s: how far it has come along (dx, dz) from the middle ---------- */
let wall; const wU = { time: U.time, li: LI, kS: U.sky, sun: U.sun, dir: { value: new T.Vector3(1, 0, 0) }, k: { value: 0 }, col: cU.col, hT: dU.hT };
function makeWall() {
  const g = new T.PlaneGeometry(1, 1, 72, 14), g2 = g.clone(), a = n => new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(n), 1); g.setAttribute('l', a(0)); g2.setAttribute('l', a(1)); const P = new Float32Array([...g.attributes.position.array, ...g2.attributes.position.array]), N = g.attributes.position.count, L = new Float32Array(N * 2).fill(1, N), ix = [...g.index.array].concat([...g.index.array].map(i => i + N)), m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('l', new T.BufferAttribute(L, 1)); m.setIndex(ix);
  wall = show(m, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: wU, vertexShader: NS + `attribute float l;uniform vec3 dir;uniform float time;uniform sampler2D hT;varying vec3 q,w;varying float fc,y9;
    float hx(vec2 p){return texelFetch(hT,ivec2(clamp(p+${SIZE / 2}.,vec2(0.),vec2(${SIZE}.))),0).r;}
    vec3 at9(float u,float v){vec2 d=normalize(dir.xy),s=vec2(-d.y,d.x);float H=mix(66.,52.,l)*(1.-.35*u*u);float b=ns(vec2(u*9.+l*7.,v*4.-time*.35))-.5,c=ns(vec2(u*23.,v*9.-time*.7+l*3.))-.5;float f=dir.z-l*9.-u*u*34.+(b*13.+c*5.)*smoothstep(0.,.3,v)+sin(v*3.)*5.;
    vec2 p=d*f+s*u*190.;return vec3(p.x,v*H*(1.+.30*b)-1.,p.y);}/* one smooth sheet with a level top: the ground covers its foot. Lifted by the ground it drew every cliff into the sky as a hard edge */
    void main(){float u=position.x*2.,v=position.y+.5;w=at9(u,v);vec3 n=cross(at9(u+.010,v)-at9(u-.010,v),at9(u,v+.026)-at9(u,v-.026));y9=w.y-max(hx(w.xz),0.);fc=dot(n,cameraPosition-w)/(length(n)*distance(w,cameraPosition)+1e-3);q=vec3(u*17.,v,l);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: SKY + NS + `uniform vec3 li,col,sun,dir;uniform float k,time;varying vec3 q,w;varying float fc,y9;void main(){vec2 p=vec2(q.x*1.3+q.z*9.,q.y*7.-time*.5);float n=ns(p)*.5+ns(p*2.3+4.)*.3+ns(p*5.1-time*.4)*.2,e=smoothstep(1.03,.72,q.y+(n-.5)*.66),a=e*smoothstep(1.,.86,abs(q.x)/17.)*mix(.96,.80,q.z);float dist=distance(w,cameraPosition);a*=k*smoothstep(3.,16.,dist)*smoothstep(.02,.40,abs(dot(normalize(w.xz-cameraPosition.xz),normalize(dir.xy))));a*=max(smoothstep(.01,.16,y9/46.+(n-.45)*.16),smoothstep(25.,110.,dist))*smoothstep(.02,.55,abs(fc));/* where a fold is seen from the side it fades */if(a<.01)discard;
    vec3 c=col*li*(.62+1.05*smoothstep(.25,.8,n)*(.55+.45*q.y)+.25*q.y);c=mix(skyCol(normalize(vec3(w.x-cameraPosition.x,.02,w.z-cameraPosition.z)),sun)*.88,c,exp(-dist*.0018));gl_FragColor=vec4(c,a);}` }), 3);
}
export function front(k, dx = 1, dz = 0, s = 0) { wall.visible = k > .01; wU.k.value = k; wU.dir.value.set(dx, dz, s); }

/* ---------- a herd: one picture of a galloping animal, drawn many times. Its bones are kept in a small picture, one line for every step of the gallop ---------- */
/* the same body with about a third of its corners: corners that sit close together become one. In a running herd nobody sees it */
const thin = (g0, c) => { const g = g0.clone(), p = g.attributes.position, u = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, M = new Map(), to = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { let b = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, b)) b = j; const k = [p.getX(i) / c, p.getY(i) / c, p.getZ(i) / c, u ? u.getX(i) * 9 : 0, u ? u.getY(i) * 9 : 0].map(Math.round).join() + ',' + si.getComponent(i, b); if (!M.has(k)) M.set(k, i); to[i] = M.get(k); } const ix = g.index ? g.index.array : [...to.keys()], l = []; for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], d = to[ix[i + 2]]; if (a !== b && b !== d && a !== d) l.push(a, b, d); } g.setIndex(l); return g; };
const FR = 16, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), p3 = v3(), s3 = v3(); export const herds = [];
function runner(kind, n, speed) {
  const b = new Body(kind), g = b.g; let P = 0; const step = dt => b.four(dt, { time: 1, speed, run: 1, graze: 0, look: 0, charge: 0, dead: 0, stride: { deer: 1, buffalo: 1.25 }[kind] || 1, gz: [1.2, .4] }), B = b.mesh.skeleton.bones.length; for (let i = 0; i < 40; i++) step(.03);
  { const a = b.phase; step(.01); P = 6.28318 / ((b.phase - a) / .01); } const tex = new Float32Array(B * 4 * 4 * FR); for (let i = 0; i < FR; i++) { g.updateMatrixWorld(true); b.mesh.skeleton.update(); tex.set(b.mesh.skeleton.boneMatrices.subarray(0, B * 16), i * B * 16); step(P / FR); }
  const bt = new T.DataTexture(tex, B * 4, FR, T.RGBAFormat, T.FloatType); bt.needsUpdate = true; const geo = thin(b.j9.geo, kind === 'deer' ? .042 : .07), dat = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (let i = 0; i < n; i++) dat.setXYZ(i, Math.random(), rnd(.72, 1.06), 1 / P * rnd(.94, 1.06)); geo.setAttribute('i9', dat);
  const bend = s => { s.uniforms.bT = { value: bt }; s.uniforms.gT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 skinIndex,skinWeight;attribute vec3 i9;${s.vertexShader.includes('vK9') ? '' : 'varying vec3 vK9;'}uniform sampler2D bT;uniform float gT;mat4 b9(float i,int f){int c=int(i)*4;return mat4(texelFetch(bT,ivec2(c,f),0),texelFetch(bT,ivec2(c+1,f),0),texelFetch(bT,ivec2(c+2,f),0),texelFetch(bT,ivec2(c+3,f),0));}mat4 pose9(){float f=fract(gT*i9.z+i9.x)*${FR}.;int a=int(f),b=(a+1)%${FR};float t=fract(f);mat4 m=mat4(0.);for(int i=0;i<4;i++){float w=skinWeight[i];if(w>.01)m+=(b9(skinIndex[i],a)*(1.-t)+b9(skinIndex[i],b)*t)*w;}return m;}`); };
  const mat = lit(new T.MeshStandardMaterial({ roughness: .84, ...(b.j9.map ? { map: b.j9.map, normalMap: b.j9.nmap } : {}) }), s => { bend(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tone;varying vec3 vC9;').replace('#include <beginnormal_vertex>', 'mat4 M9=pose9();vec3 objectNormal=mat3(M9)*normal;').replace('#include <begin_vertex>', 'vec3 transformed=(M9*vec4(position,1.)).xyz;vK9=vec3(tone.a,i9.y,0.);vC9=tone.rgb*tone.rgb;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK9,vC9;').replace('#include <color_fragment>', `diffuseColor.rgb*=${b.j9.map ? 'vec3(1.)' : 'vC9'}*vK9.y*(.35+.65*vK9.x)*${(b.j9.gain || 1.12).toFixed(2)};`); }); mat.userData.key = 'herd';
  const dep = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dep.onBeforeCompile = s => { bend(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=(pose9()*vec4(position,1.)).xyz;vK9=vec3(1.);'); }; dep.customProgramCacheKey = () => 'herd9';
  const m = new T.InstancedMesh(geo, mat, n); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; E.scene.add(m); b.mesh.skeleton.dispose(); return { kind, m, n, r: kind === 'deer' ? .4 : .8 };
}
export const makeHerd = speed => { if (!herds.length) herds.push(runner('deer', 22, speed), runner('buffalo', 14, speed)); return herds; };
export function place(h, i, x, y, z, yaw, pitch, s) { h.m.setMatrixAt(i, m4.compose(p3.set(x, y, z), q4.setFromEuler(e4.set(pitch, yaw, 0, 'YXZ')), s3.setScalar(s))); }
export const count = (h, n) => { h.m.count = n; h.m.visible = n > 0; h.m.instanceMatrix.needsUpdate = true; };

/* ---------- ice on the pond, with holes where something heavy went through ---------- */
let ice; const iU = { hol: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)) }, crk: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) } };
function makeIce() {
  const mat = lit(new T.MeshStandardMaterial({ roughness: .2, envMapIntensity: .75, color: 0xffffff }), s => {
    Object.assign(s.uniforms, iU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vI;uniform vec4 hol[6],crk[4];float iR=0.;${NS}vec2 hh(vec2 p){return vec2(h1(p),h1(p+7.7));}float vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=hh(n+g);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}`)
      .replace('#include <color_fragment>', `float n1=ns(vI*.35),n2=ns(vI*1.9+3.),rim=0.,cr=0.,in9=0.;for(int i=0;i<6;i++){if(hol[i].z<.01)continue;float d=length(vI-hol[i].xy)+(ns(vI*2.3+hol[i].xy)-.5)*.7-hol[i].z;in9=max(in9,smoothstep(.05,-.05,d));rim=max(rim,smoothstep(.34,.0,abs(d+.05)));cr=max(cr,smoothstep(3.2,0.,d)*hol[i].w);}
        float big=smoothstep(.030,.0,vor(vI*.21+n2*.10)),fine=smoothstep(.05,.0,vor(vI*.9+n1*.2));for(int i=0;i<4;i++){if(crk[i].w<.01)continue;vec2 o=vI-crk[i].xy;float l=length(o),a=atan(o.y,o.x);cr=max(cr,crk[i].w*step(l,crk[i].z)*smoothstep(crk[i].z,crk[i].z*.3,l));rim=max(rim,crk[i].w*smoothstep(.07,.02,abs(sin(a*3.5+ns(o*1.3)*2.6+crk[i].x))*l*.32)*smoothstep(crk[i].z,crk[i].z*.6,l));}
        vec3 deep=vec3(.05,.15,.21),top=vec3(.50,.66,.76);vec3 c=mix(deep,top,.20+.42*n1*n2+.30*smoothstep(.45,.8,ns(vI*.7+9.)));c=mix(c,vec3(.80,.90,.97),clamp(big*.75+rim*.95+max(fine*cr*1.3,fine*.10),0.,1.));float sn=smoothstep(.56,.74,ns(vI*.23+20.)*.7+n2*.3);c=mix(c,vec3(.80,.86,.95),sn*.9);iR=max(sn,rim)*(1.-in9);c=mix(c,vec3(.008,.030,.045)+.02*ns(vI*1.6),in9*(1.-rim*.35));diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.13,.8,iR);');
  }); mat.userData.key = 'ice'; ice = new T.Mesh(new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2), mat); ice.receiveShadow = true; ice.visible = false; ice.frustumCulled = false; E.scene.add(ice);
}
export function frozen(on) { ice.visible = !!on; if (on) { ice.position.set(POND.x, POND.y + .05, POND.z); ice.scale.setScalar(POND.r + 5); } }
/* cr: cracks that run out from under heavy feet: x, z, how far, 0..1 */
export function ices(cr) { for (let i = 0; i < 6; i++) { const h = ICE.holes[i]; h ? iU.hol.value[i].set(h.x, h.z, h.r, h.k) : iU.hol.value[i].set(0, 0, 0, 0); } for (let i = 0; i < 4; i++) { const c = cr[i]; c ? iU.crk.value[i].set(c.x, c.z, c.r, c.k) : iU.crk.value[i].set(0, 0, 0, 0); } }

/* ---------- what you smell when you cannot see: warm shapes in the sand ---------- */
const NM = 20, sp = new Float32Array(NM * 3), sq = new Float32Array(NM * 4); let smells; const sU = { h: { value: 700 }, time: U.time };
function makeSmells() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(sp, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('a', new T.BufferAttribute(sq, 4).setUsage(T.DynamicDrawUsage)); smells = new T.Points(g, shine(new T.ShaderMaterial({ depthTest: false, uniforms: sU, vertexShader: 'attribute vec4 a;uniform float h;varying vec3 c;void main(){c=a.rgb;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(a.w*h/-m.z,420.);}', fragmentShader: NS + 'uniform float time;varying vec3 c;void main(){vec2 p=gl_PointCoord*2.-1.;p.y*=1.35;float r=length(p);float n=ns(p*2.4+vec2(0.,time*1.4))*.6+ns(p*5.+vec2(3.,time*2.2))*.4;float a=smoothstep(1.,.15,r+(n-.5)*.55);gl_FragColor=vec4(c*a*a*(.55+.6*n),a*.3);}' }))); smells.frustumCulled = false; smells.renderOrder = 6; smells.visible = false; E.scene.add(smells); }
export function shapes(l) { const n = Math.min(NM, l.length); smells.visible = n > 0; if (!n) return; sU.h.value = E.H * .5 / Math.tan(E.cam.fov * .00873); l.slice(0, NM).forEach((q, i) => { sp.set([q.x, q.y, q.z], i * 3); sq.set([...q.c, q.s], i * 4); }); smells.geometry.setDrawRange(0, n); smells.geometry.attributes.position.needsUpdate = smells.geometry.attributes.a.needsUpdate = true; }

/* ---------- a fish on dry sand, built from three shapes ---------- */
let fish; const NF = 10; function makeFish() {
  const b = new T.SphereGeometry(.17, 10, 8), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / .17; p.setXYZ(i, p.getX(i) * .42, p.getY(i) * (.86 - .22 * z), p.getZ(i) * 1.7); } const t = new T.ConeGeometry(.13, .17, 4).rotateX(Math.PI / 2).scale(.16, 1.1, 1).translate(0, 0, -.33), f = new T.ConeGeometry(.06, .13, 4).scale(.2, 1, 1.3).translate(0, .15, .02), P = [], N = [], K = []; for (const [g, k] of [[b, 1], [t, .7], [f, .7]]) { const q = g.toNonIndexed(); q.computeVertexNormals(); const a = q.attributes.position; for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); const y = a.getY(i), s = k * (y > .03 ? .45 : 1); K.push(.55 * s, .72 * s, .80 * s); } N.push(...q.attributes.normal.array); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); const m = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .25, envMapIntensity: 1.4 })); m.userData.key = 'fish'; fish = new T.InstancedMesh(g, m, NF); fish.castShadow = fish.receiveShadow = true; fish.frustumCulled = false; fish.count = 0; fish.visible = false; E.scene.add(fish);
}
export function catchOf(l, time) { let n = 0; for (const f of l) if (!f.gone && n < NF && height(f.x, f.z) > SEA.y - .15) { const j = Math.max(0, Math.sin(time * f.w + f.a * 9)) ** 6; fish.setMatrixAt(n++, m4.compose(p3.set(f.x, height(f.x, f.z) + .06 * f.s + j * .22, f.z), q4.setFromEuler(e4.set(.5 * Math.sin(time * 17 + f.a) * j, f.a + time * .3 * j, 1.45 + Math.sin(time * f.w * 2) * .25, 'YXZ')), s3.setScalar(f.s))); } fish.count = n; fish.visible = n > 0; fish.instanceMatrix.needsUpdate = true; }

export function init(g, hT) { G = g; E = g.E; makeFall(); makeDrops(hT); makeClouds(); makeWall(); makeIce(); makeSmells(); makeFish(); }
export const step = () => { clouds.visible = U.time.value < cEnd; };
export function off() { for (const m of [fall, drops, wall, smells, fish]) if (m) m.visible = false; for (const h of herds) count(h, 0); if (fish) fish.count = 0; cEnd = 0; for (let i = 0; i < NC; i++) cb[i * 4] = -99; { const q = clouds.geometry.attributes.b; q.clearUpdateRanges(); q.needsUpdate = true; } }
export const part = n => n === 'herds' ? herds.map(h => h.m) : [{ fall, drops, clouds, wall, ice, smells, fish }[n]]; // for the tests
