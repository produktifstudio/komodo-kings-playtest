// Power eggs lying around the island. The light above one tells how rare it is, never what is inside.
import * as T from 'three';
import { FAM } from './gear.js';
import { RARE, MUT } from './powers.js';
import { egg } from './nest.js';
import { V, height, wet, slope, clear, clamp, rnd, spot } from './island.js';
import * as A from './sound.js';
export const RGB = [[1, .90, .74], [.22, .60, 1], [.72, .26, 1], [1, .62, .10], [1, .16, .34]], pods = [];
let G, beamG; const beams = [], hyp = Math.hypot;
export function init(g) {
  G = g; const n = 20, P = [], C = [], H = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (t, y, r) => { P.push(Math.cos(t) * r, y, Math.sin(t) * r); const k = (1 - y / H) ** 2.2; C.push(k, k, k); }; for (let j = 0; j < 6; j++) { const y0 = H * j / 6, y1 = H * (j + 1) / 6, r0 = .20 + y0 * .012, r1 = .20 + y1 * .012; q(a, y0, r0); q(a, y1, r1); q(b, y1, r1); q(a, y0, r0); q(b, y1, r1); q(b, y0, r0); } }
  beamG = new T.BufferGeometry(); beamG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); beamG.setAttribute('color', new T.Float32BufferAttribute(C, 3));
}
export function put(x, z, r, curse) {
  const f = Object.keys(FAM)[Math.random() * 7 | 0], m = egg(f, r > 2 ? 2 : r > 0 ? 1 : 0), c = curse ? [.75, .02, .10] : RGB[r]; if (curse) { m.userData.u.ca.value.set('#0d0709'); m.userData.u.cb.value.set('#5a0a14'); m.userData.u.tr.value = 1; } m.material.userData.key = 'egg'; const y = height(x, z); m.position.set(x, y - .03, z); m.scale.setScalar(1.5); m.rotation.set(rnd(-.2, .2), rnd(6), rnd(-.2, .2)); m.userData.u.gl.value.setRGB(...c); m.userData.u.hv.value = 1.2;
  const b = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(r > 2 || curse ? 1.1 : .75), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); b.position.set(x, y, z); b.renderOrder = 4; b.frustumCulled = false; G.E.scene.add(m, b); const p = { x, z, r, m, b, c, curse, t: 0 }; pods.push(p); return p;
}
export const drop = p => { G.E.scene.remove(p.m, p.b); p.m.material.dispose(); p.b.material.dispose(); const i = pods.indexOf(p); if (i >= 0) pods.splice(i, 1); }, clearAll = () => { while (pods.length) drop(pods[0]); };
export const place = (lo, hi) => spot((x, z, h) => { const d = hyp(x - G.me.pos.x, z - G.me.pos.z); return h > 1.4 && d > lo && d < hi && wet(x, z) < -.4 && slope(x, z) < .5 && clear(x, z, 1) && !pods.some(p => hyp(p.x - x, p.z - z) < 18); }, 900);
export const rare = (w = [60, 29, 9.5, 1.5]) => { let q = Math.random() * w.reduce((a, b) => a + b), k = 0; while ((q -= w[k]) > 0 && k < w.length - 1) k++; return k; };
export const at = () => pods.find(p => hyp(p.x - G.me.pos.x, p.z - G.me.pos.z) < .75 + .62 * G.me.size);
export function step(dt, time) {
  for (const p of pods) { p.t += dt; const d = hyp(p.x - G.me.pos.x, p.z - G.me.pos.z); p.m.visible = d < 90; p.m.rotation.z = Math.sin(time * 2.2 + p.x) * .05 + (d < 5 ? Math.sin(time * 21) * .035 : 0); p.b.material.opacity = (.55 + .2 * Math.sin(time * 1.9 + p.x)) * clamp((d - 2) / 8, .15, 1); p.b.rotation.y = time * .2; if (d < 45 && rnd() < dt * (4 + p.r * 4)) G.fx.spark(p.x + rnd(-.5, .5), height(p.x, p.z) + rnd(.1, .7), p.z + rnd(-.5, .5), p.c, { v: .15, up: .9, size: .14, life: 1.5 }); }
}
