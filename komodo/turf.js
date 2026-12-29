// The grass round the camera, cut into patches. What a blade looks like stands in island.js, here is decided which blades are drawn at all.
// A lawn is a square of L metres that repeats without end and moves with the lens. It is cut into K x K patches with n blades each. Before every picture `pick` lists the patches the lens can see, the nearest first, so that what they hide is never painted. A patch is one entry in `pc`, the whole lawn is still one call.
// Where a blade stands in its patch and what it is like comes out of its number (`blade9`), nothing is stored for it. The same blades stand there after every start.
// Before this all 120 000 blades were worked out for every picture, also those behind the lens, and each with nine corners in place of five.
import * as T from 'three'; import { PHONE } from './phone.js';
const { max, min, sqrt } = Math;
/* sd: place in the square (x, z), how easily it grows (z: a low number even where grass is thin), its own dice (w) */
export const BLADE = `attribute vec3 pc;uniform int eB;uniform float pS;vec4 blade9(){uvec4 v=uvec4(uint(gl_InstanceID%eB),uint(pc.z),17u,71u)*1664525u+1013904223u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;v^=v>>16u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;vec4 r=vec4(v>>8u)*5.9604644775390625e-8;return vec4(pc.xy+r.xy*pS,r.zw);}`;
const lawns = [], side = new Float64Array(20), M = new T.Matrix4(), CELL = 6, OUT = 2.4, SLIP = .7; // OUT: how far beside the picture a root may stand and still show its tip. SLIP: tufts pull their blades together by so much
export function turf(L, K, n, inner) {
  const p = [], ix = []; if (PHONE && inner) for (let b = 0; b < 3; b++) { ix.push(b * 3, b * 3 + 1, b * 3 + 2); p.push(-1.3, 0, b, 1.3, 0, b, 0, 1, b); } /* far off on a phone a blade is one triangle */ else for (let b = 0; b < 3; b++) { for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) ix.push(b * 5 + i); for (const [s, y] of [[-1, 0], [1, 0], [1, .5], [-1, .5], [0, 1]]) p.push(s, y, b); } // three blades, five corners each
  const geo = new T.InstancedBufferGeometry(), S = L / K, q = { L, K, S, n, inner, geo, id: lawns.length * 1000, at: new Float32Array(K * K * 3), key: new Float64Array(K * K), ord: new Uint16Array(K * K), on: new Uint8Array(K * K), X: new Float64Array((K + 1) * 11), Z: new Float64Array((K + 1) * 11), eB: { value: n }, pS: { value: S } };
  geo.setIndex(ix); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); lawns.push(q); share(q, 1); return q;
}
/* v: which part of all blades stands there. The first ones of every patch stay */
function share(q, v) { q.geo.dispose(); q.eB.value = max(1, Math.round(q.n * v)); q.pc = new T.InstancedBufferAttribute(q.at, 3, false, q.eB.value).setUsage(T.DynamicDrawUsage); q.geo.setAttribute('pc', q.pc); for (let i = 0; i < q.K * q.K; i++) list(q, i, i); q.geo.instanceCount = q.K * q.K * q.eB.value; }
export const dense = v => { for (const q of lawns) share(q, v); };
const list = (q, c, i) => { q.at[c * 3] = (i / q.K | 0) * q.S; q.at[c * 3 + 1] = i % q.K * q.S; q.at[c * 3 + 2] = q.id + i; };
/* how low and how high the land is in every square of 6 m. Made new when the picture of the heights is */
let land, lo, hi, m = 0, seen = -1;
function heights() {
  const G = land.image.data, w = land.image.width, N = w - 1; m = Math.ceil(N / CELL); lo = new Float32Array(m * m).fill(1e9); hi = new Float32Array(m * m).fill(-1e9); seen = land.version;
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) { let l = 1e9, h = -1e9; for (let z = b * CELL; z <= min(N, b * CELL + CELL); z++) for (let x = a * CELL; x <= min(N, a * CELL + CELL); x++) { const v = G[z * w + x]; if (v < l) l = v; if (v > h) h = v; } lo[b * m + a] = l; hi[b * m + a] = h; }
}
/* The columns (or rows) of a square as they lie now: which one, from, to, how near and how far from the middle (squared), and what they add to the five sides of the picture. The one column that is cut by the edge comes out again on the other side: one more entry */
const W = 11, line = (o, q, e, k, more) => { const { K, S, L } = q; let c = 0; const put = (i, a, b) => { const p = c++ * W, n = max(a - e, 0, e - b), f = max(e - a, b - e); o[p] = i; o[p + 1] = a; o[p + 2] = b; o[p + 3] = n * n; o[p + 4] = f * f; for (let s = 0; s < 5; s++) { const v = side[s * 4 + k]; o[p + 5 + s] = v * (v > 0 ? b : a) + (more ? more[s] : 0); } };
  for (let i = 0; i < K; i++) { const a = ((i * S - e + L / 2) % L + L) % L - L / 2 + e, b = e + L / 2; if (a + S > b + 1e-6) { put(i, a, b); put(i, e - L / 2, a + S - L); } else put(i, a, a + S); } return c * W; }, rest = new Float64Array(5);
const cell = t => max(0, min(m - 1, Math.floor((t + wide / 2) * per))); let wide = 1, per = 1;
/* map: the picture of the heights, size: how wide the land is. eye: the middle of the lawns, sea: how high the water stands */
export function pick(cam, eye, map, size, sea) {
  if (!cam.isCamera) return; if (!cam.parent) cam.updateMatrixWorld(); if (map !== land || seen !== map.version) { land = map; heights(); wide = size; per = (map.image.width - 1) / size / CELL; }
  const v = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, ex = eye.x, ez = eye.z;
  for (let i = 0; i < 5; i++) { const r = i >> 1, s = i & 1 ? -1 : 1, x = v[3] + s * v[r], y = v[7] + s * v[4 + r], z = v[11] + s * v[8 + r], w = v[15] + s * v[12 + r], n = sqrt(x * x + y * y + z * z) || 1; side[i * 4] = x / n; side[i * 4 + 1] = y / n; side[i * 4 + 2] = z / n; side[i * 4 + 3] = w / n; rest[i] = w / n + OUT; }
  for (const q of lawns) {
    const { K, X, Z, key, ord, on } = q, h = (q.L / 2 + SLIP) ** 2, near = q.inner ? (q.inner - 2 - SLIP) ** 2 : -1, nx = line(X, q, ex, 0), nz = line(Z, q, ez, 2, rest); let c = 0; on.fill(0);
    for (let a = 0; a < nx; a += W) for (let b = 0; b < nz; b += W) {
      const r = X[a + 3] + Z[b + 3]; if (r > h || X[a + 4] + Z[b + 4] < near) continue;
      let l = 1e9, t = -1e9; for (let u = cell(Z[b + 1] - SLIP), u1 = cell(Z[b + 2] + SLIP); u <= u1; u++) for (let w = cell(X[a + 1] - SLIP), w1 = cell(X[a + 2] + SLIP); w <= w1; w++) { const o = u * m + w; if (lo[o] < l) l = lo[o]; if (hi[o] > t) t = hi[o]; }
      if (t < sea - .3) continue; let s = 0; while (s < 5) { const B = side[s * 4 + 1]; if (X[a + 5 + s] + Z[b + 5 + s] + B * (B > 0 ? t : l) < 0) break; s++; } if (s < 5) continue;
      const id = X[a] * K + Z[b]; if (on[id]) { if (r < key[id]) key[id] = r; } else { on[id] = 1; key[id] = r; ord[c++] = id; } }
    for (let i = 1; i < c; i++) { const id = ord[i], d = key[id]; let o = i; while (o > 0 && key[ord[o - 1]] > d) { ord[o] = ord[o - 1]; o--; } ord[o] = id; }
    for (let i = 0; i < c; i++) list(q, i, ord[i]); q.geo.instanceCount = c * q.eB.value; if (c) { q.pc.clearUpdateRanges(); q.pc.addUpdateRange(0, c * 3); q.pc.needsUpdate = true; } q.c = c;
  }
}
/* for measuring */
export const info = () => lawns.map(q => ({ patches: q.c ?? q.K * q.K, of: q.K * q.K, blades: q.geo.instanceCount * 3 }));
