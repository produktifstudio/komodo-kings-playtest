// Power eggs lying around the island. The light above one tells how rare it is, never what is inside.
import * as T from 'three';
import { FAM } from './gear.js';
import { RARE, MUT } from './powers.js';
import { egg } from './nest.js';
import { V, height, wet, slope, clear, clamp, mix, rnd, spot, reach } from './island.js';
import * as A from './sound.js'; import { shine as glowing, U } from './engine.js';
export const RGB = [[1, .90, .74], [.22, .60, 1], [.72, .26, 1], [1, .62, .10], [1, .16, .34]], pods = [];
let G; const hyp = Math.hypot;
export function init(g) {
  G = g;
}
/* The light over an egg: one card that always turns to the lens, soft on both sides and upward, with slow specks that rise in it, and a pool of light on the ground. No light in a film */
const beamM = (c, H, s) => { const m = glowing(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: new T.Vector3(...c) }, H: { value: H }, k: { value: 0 }, s: { value: s }, t: U.time, nt: U.night, film: { value: 1 } },
  vertexShader: 'attribute vec3 q;uniform float H,film;varying vec3 u;void main(){u=q;vec4 m=modelMatrix*vec4(position,1.);if(q.z<.5){vec2 d=normalize(cameraPosition.xz-m.xz);m.xz+=vec2(d.y,-d.x)*q.x*.95;m.y+=q.y*H;}gl_Position=film<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*m;}',
  fragmentShader: 'uniform vec3 c;uniform float H,k,s,t,nt,film;varying vec3 u;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 o=c;float a;if(u.z>.5){float r=length(u.xy);a=(1.-r)*(1.-r)*(.62+.10*sin(t*1.9+s));}else{float x=u.x,e=1.-x*x,w=1.+.05*sin(u.y*H*1.7-t*1.3+s),y=(1.-u.y);y*=y;a=e*e*(.60*exp(-x*x*14.*w)+.20*exp(-x*x*5.))*y*(.93+.07*sin(t*1.9+s))*smoothstep(-.01,.05,u.y);float h=u.y*H*2.2-t*.75,i=floor(x*5.+.5),j=floor(h+hs(vec2(i,s))*7.),g=hs(vec2(i,j+s)),X=x*5.-i,Y=fract(h+hs(vec2(i,s))*7.)-.5;a+=step(.62,g)*smoothstep(.15,.0,length(vec2(X+.25*sin(t*.9+g*30.),Y*.85)))*e*y*1.1;}a*=k*film;float mx=max(o.r,max(o.g,o.b));vec3 y=o*vec3(3.06,2.07,1.17);y=(y-.58*dot(y,vec3(.2126,.7152,.0722)))/.42;y=max(y,vec3(-1.2*mx))*a*1.9;y*=1./(1.+max(y.r,max(y.g,y.b))*.42);o=mix(o*a,y,min(nt,1.));gl_FragColor=vec4(o,min(.6,.32*a*mx));}' })); m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.ZeroFactor; return m; }; // the last pass of engine.js turns the night blue in a straight line: y is the colour that comes out of it as o
/* the card, and a round piece that lies on the ground here */
function beamAt(x, y, z) { const P = [], Q = [], I = [], N = 6, R = 1.55; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { P.push(0, 0, 0); Q.push(s, i / N, 0); } for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const o = P.length / 3; for (let r = 0; r <= 4; r++) for (let j = 0; j < 20; j++) { const a = j / 20 * 6.2832, X = Math.cos(a) * r / 4, Z = Math.sin(a) * r / 4; P.push(X * R, height(x + X * R, z + Z * R) - y + .05, Z * R); Q.push(X, Z, 1); if (r < 4) { const b = o + r * 20, n = (j + 1) % 20; I.push(b + j, b + j + 20, b + n, b + n, b + j + 20, b + n + 20); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('q', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g; }
/* the light over a relic: the same column, in its own colour */
export const card9 = (x, y, z, c, H) => { const b = new T.Mesh(beamAt(x, y, z), beamM(c, H, rnd(6))); b.position.set(x, y, z); b.renderOrder = 4; b.frustumCulled = false; b.material.uniforms.k.value = 1; return b; };
export const sample = () => { const m = new T.Mesh(beamAt(0, 0, 0), beamM([1, 1, 1], 7, 0)); m.material.uniforms.k.value = 1; return m; };
export function put(x, z, r, curse) {
  const f = Object.keys(FAM)[Math.random() * 7 | 0], m = egg(f, r > 2 ? 2 : r > 0 ? 1 : 0), c = curse ? [.75, .02, .10] : RGB[r]; if (curse) { m.userData.u.ca.value.set('#0d0709'); m.userData.u.cb.value.set('#5a0a14'); m.userData.u.tr.value = 1; } m.material.userData.key = 'egg'; const y = height(x, z); m.position.set(x, y - .03, z); m.scale.setScalar(1.5); m.rotation.set(rnd(-.2, .2), rnd(6), rnd(-.2, .2)); m.userData.u.gl.value.setRGB(...c); m.userData.u.hv.value = 1.2;
  const hi = [7, 7, 10, 16, 16][r], b = new T.Mesh(beamAt(x, y, z), beamM(c.map(q => q * (r > 2 || curse ? 1.7 : 1.35)), hi, rnd(6))); b.position.set(x, y, z); b.renderOrder = 4; b.frustumCulled = false;  G.E.scene.add(m, b); const p = { x, z, r, m, b, c, curse, t: 0, H: hi }; b.onBeforeRender = () => { b.material.uniforms.film.value = !p.big && document.body.classList.contains('film') ? 0 : 1; }; /* the egg of a giant has its own film */ pods.push(p); return p;
}
export const drop = p => { G.E.scene.remove(p.m, p.b); p.m.material.dispose(); p.b.material.dispose(); p.b.geometry.dispose(); const i = pods.indexOf(p); if (i >= 0) pods.splice(i, 1); }, clearAll = () => { while (pods.length) drop(pods[0]); };
export const place = (lo, hi) => spot((x, z, h) => { const d = hyp(x - G.me.pos.x, z - G.me.pos.z); return h > 1.4 && d > lo && d < hi && reach(x, z) && wet(x, z) < -.4 && slope(x, z) < .5 && clear(x, z, 1) && !pods.some(p => hyp(p.x - x, p.z - z) < 18); }, 900);
export const rare = (w = [60, 29, 9.5, 1.5]) => { let q = Math.random() * w.reduce((a, b) => a + b), k = 0; while ((q -= w[k]) > 0 && k < w.length - 1) k++; return k; };
export const at = () => pods.find(p => !p.up && hyp(p.x - G.me.pos.x, p.z - G.me.pos.z) < .75 + .62 * G.me.size);
/* how far away the light can be seen. A good egg shines further, and the egg of a King or a giant from everywhere. One that nobody guards blinks before it goes.
   Only one light stands at a time: that of a King or a giant first, then the nearest. The others still glow, spark and stand on the map */
const FAR = [42, 42, 60, 100, 110], shine = (p, d) => p.big ? 1 : clamp((FAR[p.r] - d) / 8) * (p.till - p.t < 20 ? .35 + .65 * (Math.sin(p.t * 7) > 0) : 1);
export function step(dt, time) {
  let first = null, d9 = 1e9; for (const p of pods) if (!p.up) { const d = hyp(p.x - G.me.pos.x, p.z - G.me.pos.z) - (p.big ? 1e4 : 0); if (d < d9) { d9 = d; first = p; } }
  for (const p of pods) { p.t += dt; p.one = mix(p.one ?? 0, p === first ? 1 : 0, 1 - Math.exp(-dt * 3)); const d = hyp(p.x - G.me.pos.x, p.z - G.me.pos.z); p.m.visible = d < 90; p.m.rotation.z = Math.sin(time * 2.2 + p.x) * .05 + (d < 5 ? Math.sin(time * 21) * .035 : 0); const k = p.b.material.uniforms.k.value = clamp((d - 2) / 8, .22, 1) * shine(p, d) * p.one; p.b.visible = !p.up && k > .004; if (d < 45 && rnd() < dt * (4 + p.r * 4)) G.fx.spark(p.x + rnd(-.5, .5), height(p.x, p.z) + rnd(.1, .7), p.z + rnd(-.5, .5), p.c, { v: .15, up: .9, size: .14, life: 1.5 }); }
}
