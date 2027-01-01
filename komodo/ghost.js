// You as a ghost: skin, horns, spikes, claws, teeth and tail blade, all of it in one see-through look. Weak in the middle, strong along the outline, with slow veils from head to tail.
import * as T from 'three';
import { U } from './engine.js';
import * as DS from './dust.js';
const IN = .26, { min, max, sin, cos } = Math, rnd = (a, b) => a + Math.random() * (b - a);
/* at: feet and size. to: which way you look. k: 0 solid and bright, 1 all ghost; between them the wave runs from head to tail. pale: how bright it is behind you by day, in front of the near ground (1 on snow and white sand) and in front of the sea, the sky and the far land */
const Q = { t: U.time, nt: U.night, li: DS.LI, sd: DS.SD, at: { value: new T.Vector4(0, 0, 0, 1) }, to: { value: new T.Vector2(0, 1) }, k: { value: 0 }, calm: { value: 0 }, lo: { value: 1 }, pale: { value: new T.Vector2(1, 1) } };
const VERT = `#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
uniform vec4 at;uniform vec2 to;varying vec3 vN,vP,vQ;
void main(){
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <project_vertex>
vN=transformedNormal;vP=mvPosition.xyz;vec3 d=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition-at.xyz;vQ=vec3(dot(d.xz,vec2(to.y,-to.x)),d.y,dot(d.xz,to))/at.w;}`;
const FRAG = `uniform float t,nt,k,calm,eye,lo;uniform vec2 sd,pale;varying vec3 vN,vP,vQ;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(1.,0.);return mix(mix(mix(hs(i),hs(i+o.xyy),f.x),mix(hs(i+o.yxy),hs(i+o.xxy),f.x),f.y),mix(mix(hs(i+o.yyx),hs(i+o.xyx),f.x),mix(hs(i+o.yxx),hs(i+o.xxx),f.x),f.y),f.z);}
void main(){vec3 V=normalize(-vP),N=normalize(vN);float e=1.-abs(dot(N,V)),s=vQ.z,dy=1.-min(nt*1.6,1.),pl=mix(pale.x,max(pale.x,pale.y*max(0.,1.-nt*5.)),smoothstep(-.20,-.07,dot(viewMatrix[1].xyz,-V))),dp=dy*pl,th=clamp(length(fwidth(N))*.9-.15,0.,1.);
 float n1=ns(vec3(vQ.xy*vec2(2.3,2.7),s*1.25+t*.62)),n2=ns(vec3(vQ.xy*5.2+n1*2.4,s*2.4+t*1.15)+9.);
 float veil=smoothstep(.72,.97,1.-abs(2.*n1-1.))*(.35+.65*n2)+.45*smoothstep(.55,.85,n2);
 float rim=mix(max(e*e*(.35+.65*e)*.95,smoothstep(.55,.86,e)*.88),.30,th),edge=mix(smoothstep(.80,.96,e)*(1.-th)*.80,max(smoothstep(.58,.84,e)*(1.-th),.74*th)*.92,pl)*dy; /* by day a light outline is lost on sand and snow: there it is dark and the light one lies inside it */
 vec3 c=mix(mix(vec3(.030,.200,.215),vec3(.012,.135,.155),dp),mix(vec3(.22,.78,.70),vec3(.10,.58,.55),dp),veil);float a=.27+.09*dy+.23*dp+.24*veil;
 c=mix(c,mix(vec3(.42,1.25,1.60),mix(vec3(.62,1.45,1.30),vec3(.40,1.35,1.22),pl),dy),rim*(1.-.35*dp));a=mix(a,.92,rim);c=mix(c,mix(vec3(.05,.30,.33),vec3(.006,.090,.120),pl),edge);a=max(a,edge);
 c=mix(c,vec3(1.1,1.9,1.75),eye);a=max(a,eye*.95);
 float p=1.5-3.9*k+(n1-.5)*.5,q=s-p,sol=1.-smoothstep(-.05,.05,q);if(k>.999)sol=0.;
 float d=.55+.45*dot(N,normalize(vec3(sd,.55)));vec3 b=(mix(vec3(.050,.215,.235),vec3(.62,1.06,.95),smoothstep(.22,1.,d))*(.72+.5*veil)+vec3(.40,.72,.68)*rim)*(1.-.35*calm)*mix(vec3(.60,.85,1.10),vec3(1.),dy);c=mix(c,b,sol);a=mix(a,1.,sol);
 float w=exp(-q*q*26.)*step(.001,k)*step(k,.999)*(1.-.6*calm);c+=vec3(.9,1.7,1.55)*w;a=max(a,w);
 c*=a;float gl=max(smoothstep(.34,.78,rim),max(eye,min(1.,w*1.5)));c*=1.+(1.-dy)*(1.-sol)*(1.-gl)*vec3(.7,1.3,2.5);gl_FragColor=vec4(c,mix(mix(.012+.020*veil,.82,gl),a,max(dy,sol)))*lo;}`;
/* alpha is how much light a pixel gives (engine.js, end). By day all of it, or the shading of corners draws dark strokes on thin spikes. At night only the outline gives light, the middle none, or the ground behind you would keep its colour of the day */
const mats = {}, mat = (key, eye, deep) => mats[key + eye + deep] ||= new T.ShaderMaterial({ uniforms: { ...Q, eye: { value: eye } }, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, transparent: true, depthWrite: true, colorWrite: !deep, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.SrcAlphaFactor, blendDstAlpha: T.OneFactor });
const kind = o => (o.isInstancedMesh ? o.instanceColor ? 'c' : 'i' : o.isSkinnedMesh ? 's' : 'p') + (o.morphTargetInfluences?.length || 0) + (o.geometry.morphAttributes.normal ? 'n' : '');
/* the skin is first drawn into depth alone: without that you would see the far legs and the inside of the mouth through the near ones. Only what throws a shadow gets this, and the shadow is not drawn meanwhile: a ghost costs no call more than a solid body */
const l = []; let last = -1, of = null, tint = 0, mist = 0, look9 = 0;
const deep = (R, sc, cam) => { const f = R.info.render.frame; if (f === last) return; last = f; for (const q of l) { const o = q.o; if (!q.c || !seen(o)) continue; o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); o.normalMatrix.getNormalMatrix(o.modelViewMatrix); R.renderBufferDirect(cam, sc, o.geometry, q.d, o, null); } }; // with the scene, not null: its fog is part of the name of a program, without it every kind would be built a second time in the middle of the game
const seen = o => { while (o) { if (!o.visible) return false; if (o === of?.g) return true; o = o.parent; } return false; };
const free = T.Object3D.prototype.onBeforeRender;
function put(body) {
  of = body; body.g.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const k = kind(o); l.push({ o, m: o.material, d: o.castShadow ? mat(k, 0, 1) : null, c: o.castShadow, r: o.renderOrder }); o.material = mat(k, body.eyes.includes(o) ? 1 : 0, 0); o.material.blendSrcAlpha = U.night.value > .3 ? T.SrcAlphaFactor : T.OneFactor; o.renderOrder = o.castShadow ? 2.6 : 2.59; o.castShadow = false; o.onBeforeRender = deep; });
}
/* everything as it was. A body that is rebuilt, filmed or painted for a card must never keep the ghost: whoever does that calls this first */
export function off() { if (of) { for (const q of l) { q.o.material = q.m; q.o.castShadow = q.c; q.o.renderOrder = q.r; q.o.onBeforeRender = free; } l.length = 0; of = null; } Q.k.value = 0; }
export const on = () => !!of;
export function step(body, me, dt, live) {
  const calm = document.body.classList.contains('steady'), want = live && me.ghost > IN, S = me.size, x = me.pos.x, y = me.pos.y, z = me.pos.z, f = sin(me.yaw), g = cos(me.yaw), u = body.u.flash.value; if (of && of !== body) off(); if (!of && !want) { if (tint > 0) { tint -= dt * 6; if (u.w < tint * .8) u.set(.62, 1, .92, max(0, tint * .8)); } return; }
  if (!of) { put(body); look9 = 0; } if ((look9 -= dt) <= 0) { const s = DS.soil(x, z), l = DS.LI.value, b = .21 * s[0] * l.x + .72 * s[1] * l.y + .07 * s[2] * l.z, p = min(1, max(0, (b - .50) / .045)), h = Q.k.value > 0 ? .5 : 1; /* how bright the ground is in this light: snow and white sand yes, brown earth and red sand no. The far is bright everywhere but over ash and in the jungle */ Q.pale.value.x += (p - Q.pale.value.x) * h; Q.pale.value.y += (.85 * min(1, max(0, (b - .19) / .05)) - Q.pale.value.y) * h; look9 = .12; } Q.at.value.set(x, y, z, S); Q.to.value.set(f, g); Q.calm.value = calm ? 1 : 0; Q.k.value = min(1, max(0, Q.k.value + (want ? dt : -dt) / IN)); if (!want && Q.k.value <= 0) { off(); tint = 1; return; }
  /* mist stays behind where you walk */
  mist += dt * (3 + 9 * min(3, me.speed)); while (mist > 1) { mist--; const r = rnd(-1.7, .3) * S, w = rnd(-.26, .26) * S, v = .55 * me.speed; DS.put(x + f * r + g * w, y + rnd(.06, .40) * S, z + g * r - f * w, f * v + rnd(-.2, .2), rnd(0, .25), g * v + rnd(-.2, .2), COL, rnd(.22, .50) * S, rnd(.5, 1.1), DS.VAPOUR, -999, 1.6, .06); }
}
const COL = [.34, .80, .74];
/* the ghost army (army.js): the same look for any other body, with a place and a strength of its own. wear: once after the body is built. fade: every frame, k: how far it has come out of the ground, lo: how much of it is left */
export function wear(body) {
  const u = body.gh9 = { at: { value: new T.Vector4(0, 0, 0, 1) }, to: { value: new T.Vector2(0, 1) }, k: { value: 1 }, lo: { value: 0 }, pale: Q.pale }, own = {}; body.g.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; if (o.isInstancedMesh || o.material.transparent || o.material.blending === T.AdditiveBlending) { o.visible = false; o.no9 = 1; return; } const k = kind(o), e = body.eyes?.includes(o) ? 1 : 0, m = own[k + e] ||= (() => { const q = mat(k, e, 0).clone(); q.uniforms = { ...Q, ...u, eye: { value: e } }; q.blendSrcAlpha = U.night.value > .3 ? T.SrcAlphaFactor : T.OneFactor; return q; })(); o.material = m; o.castShadow = o.receiveShadow = false; o.renderOrder = 2.55; }); body.own9 = own;
}
export function fade(body, k, lo) { const u = body.gh9, g = body.g, S = g.scale.x; u.at.value.set(g.position.x, g.position.y, g.position.z, S); u.to.value.set(sin(g.rotation.y), Math.cos(g.rotation.y)); u.lo.value = k * lo; }
export const shed = body => { for (const k in body.own9) body.own9[k].dispose(); body.own9 = null; };
/* one of each, for warm.js: behind the title every version of the look is drawn once */
export function warm(bodies) { const seen = {}, out = []; for (const b of bodies) b.g.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const k = kind(o); if (seen[k]) return; seen[k] = 1; let q; if (o.isSkinnedMesh) { q = new T.SkinnedMesh(o.geometry, mat(k, 0, 0)); q.bind(o.skeleton, new T.Matrix4()); } else if (o.isInstancedMesh) { q = new T.InstancedMesh(o.geometry, mat(k, 0, 0), 1); q.setMatrixAt(0, new T.Matrix4()); if (o.instanceColor) q.instanceColor = o.instanceColor; } else q = new T.Mesh(o.geometry, mat(k, 0, 0)); out.push(q); }); return out; }
