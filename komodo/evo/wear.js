// The skin of the komodo as a surface you can build on, and a mesh that bends with it.
// skin().at(z, a) is the point on the hide at length z, a radians round from the top of the back (0) to the belly (PI), + is the left side.
// A Hide collects triangles as two shapes at once: where a corner starts on the skin (small) and where it ends when full grown. The body bones
// carry it exactly like the skin, so armor never hovers or cuts through when the animal bends, and one shape serves every size through a morph.
import * as T from 'three';
import { KIN } from '../beasts.js';
const SP = ['head', 'neck', 'chest', 'belly', 'hip', 't1', 't2', 't3', 't4', 't5'], NZ = 110, NA = 48, Z0 = -1.735, Z1 = .95, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
let made; export function skin() {
  if (made) return made; const j = KIN.komodo, g = j.geo, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, names = j.bones.map(b => b[0]), id = SP.map(n => names.indexOf(n)), line = SP.map(n => j.bones.find(b => b[0] === n)).map(b => [b[3], b[2]]);
  const leg = new Float32Array(p.count); for (let i = 0; i < p.count; i++) for (let q = 0; q < 4; q++) if (/^[fh][abf][LR]$/.test(names[si.getComponent(i, q)])) leg[i] += sw.getComponent(i, q);
  const mid = z => { if (z >= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (z >= line[i][0]) return mix(line[i][1], line[i - 1][1], (z - line[i][0]) / (line[i - 1][0] - line[i][0])); return mix(.042, line[9][1], clamp((z + 1.74) / .22)); };
  const zs = i => mix(Z0, Z1, i / (NZ - 1)), R = new Float32Array(NZ * NA), W = [];
  for (let t = 0; t < ix.length; t += 3) { const v = [ix[t], ix[t + 1], ix[t + 2]]; if (leg[v[0]] + leg[v[1]] + leg[v[2]] > 1.2) continue; const z = v.map(i => p.getZ(i)), lo = Math.min(...z), hi = Math.max(...z), i0 = Math.max(0, Math.ceil((lo - Z0) / (Z1 - Z0) * (NZ - 1))), i1 = Math.min(NZ - 1, Math.floor((hi - Z0) / (Z1 - Z0) * (NZ - 1)));
    for (let i = i0; i <= i1; i++) { const zz = zs(i), c = mid(zz), s = []; for (let e = 0; e < 3; e++) { const A = v[e], B = v[(e + 1) % 3], a = z[e] - zz, b = z[(e + 1) % 3] - zz; if (a * b <= 0 && a !== b) { const k = a / (a - b); s.push([mix(p.getX(A), p.getX(B), k), mix(p.getY(A), p.getY(B), k) - c]); } } if (s.length < 2) continue; const [P, Q] = s;
      for (let q = 0; q < NA; q++) { const a = q / NA * 2 * PI, dx = Math.sin(a), dy = Math.cos(a), h0 = P[0] * dy - P[1] * dx, h1 = Q[0] * dy - Q[1] * dx; if (h0 * h1 > 0 || h0 === h1) continue; const k = h0 / (h0 - h1), r = mix(P[0], Q[0], k) * dx + mix(P[1], Q[1], k) * dy; if (r > R[i * NA + q]) R[i * NA + q] = r; } } }
  for (let q = 0; q < NA; q++) { let last = -1; for (let i = 0; i <= NZ; i++) if (i === NZ || R[i * NA + q] > 0) { for (let m = last + 1; m < i; m++) R[m * NA + q] = last < 0 ? R[i * NA + q] : i === NZ ? R[last * NA + q] : mix(R[last * NA + q], R[i * NA + q], (m - last) / (i - last)); last = i; } } // the holes where the legs join
  for (let n = 0; n < 2; n++) { const o = R.slice(); for (let i = 1; i < NZ - 1; i++) for (let q = 0; q < NA; q++) R[i * NA + q] = o[i * NA + q] * .4 + .15 * (o[(i - 1) * NA + q] + o[(i + 1) * NA + q] + o[i * NA + (q + 1) % NA] + o[i * NA + (q + NA - 1) % NA]); }
  for (let i = 0; i < NZ; i++) { const w = new Float32Array(10), zz = zs(i); for (let v = 0; v < p.count; v++) if (Math.abs(p.getZ(v) - zz) < .022 && leg[v] < .12) for (let q = 0; q < 4; q++) { const b = id.indexOf(si.getComponent(v, q)); if (b >= 0) w[b] += sw.getComponent(v, q); } const o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = o.reduce((a, b) => a + w[b], 0) || 1; W.push([o.map(b => id[b]), o.map(b => w[b] / s)]); }
  const rad = (z, a) => { const f = clamp((z - Z0) / (Z1 - Z0)) * (NZ - 1), i = Math.min(NZ - 2, f | 0), g = ((a / (2 * PI)) % 1 + 1) % 1 * NA, q = g | 0, u = f - i, v = g - q, q1 = (q + 1) % NA; return mix(mix(R[i * NA + q % NA], R[i * NA + q1], v), mix(R[(i + 1) * NA + q % NA], R[(i + 1) * NA + q1], v), u); };
  const at = (z, a, h = 0) => { const zz = Math.max(z, Z0), r = rad(zz, a) + h; return [Math.sin(a) * r, mid(zz) + Math.cos(a) * r, z]; };
  const nor = (z, a) => { const e = .03, f = .14, u = add(at(z + e, a), at(z - e, a), -1), v = add(at(z, a + f), at(z, a - f), -1); return unit(cross(u, v)); };
  return made = { at, nor, rad, mid, wt: z => W[Math.round(clamp((z - Z0) / (Z1 - Z0)) * (NZ - 1))] };
}
export class Hide {
  constructor(n) { this.n = n; this.p0 = []; this.p1 = []; this.more = []; this.c = []; this.x = []; this.s = []; this.w = []; this.i = []; } // n: how many extra movements
  // small: where it starts, full: where it ends, z: which part of the body carries it, col: linear colour, x: [along 0..1, wear 0..1, shade 0..1, kind], more: extra movements
  put(small, full, z, col, x, more) { const [b, w] = skin().wt(z); this.p0.push(...small); this.p1.push(...full); this.c.push(...col); this.x.push(...x); this.s.push(...b); this.w.push(...w); if (more) this.more.push(more); return this.p0.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  strip(a, b, n, shut = true) { for (let i = 0; i < (shut ? n : n - 1); i++) { const j = (i + 1) % n; this.i.push(a + i, a + j, b + i, a + j, b + j, b + i); } }
  cap(a, n, top) { for (let i = 0; i < n; i++) this.i.push(a + i, a + (i + 1) % n, top); }
  // morphs: 0 grows sideways and up, 1 grows lengthwise, then the extra movements
  done() {
    const g = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n); g.setIndex(this.i); g.setAttribute('position', F(this.p1, 3)); g.computeVertexNormals(); const full = F(this.p1, 3); g.setAttribute('position', F(this.p0, 3)); g.setAttribute('full', full); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aux', F(this.x, 4)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.s, 4)); g.setAttribute('skinWeight', F(this.w, 4));
    const d = this.p1.map((v, i) => v - this.p0[i]), M = [F(d.map((v, i) => i % 3 === 2 ? 0 : v), 3), F(d.map((v, i) => i % 3 === 2 ? v : 0), 3)]; for (let q = 0; q < this.n; q++) M.push(F(this.more.flatMap(m => m[q]), 3)); g.morphAttributes.position = M; g.morphTargetsRelative = true; return g;
  }
}
const pool = {};
export function wear(p, key, make, mat, wide = 1, long = 1) { // one mesh, carried by the whole skeleton. wide, long: how far it has grown, 0 .. 1.15
  const b = p.b, g = pool[key] ||= make(), m = new T.SkinnedMesh(g, mat); m.castShadow = m.receiveShadow = true; m.evo = true; b.in.add(m); m.bind(b.mesh.skeleton, new T.Matrix4()); m.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 3.2); m.morphTargetInfluences[0] = wide; m.morphTargetInfluences[1] = long; b.limbs.push(m); return m;
}
