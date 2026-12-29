// Which version of every plant is drawn, and whether it is drawn at all. The same for rocks and pebbles: they have only one version, on a phone two. Where plants stand is decided in island.js, what they look like in trees.js, palms.js and bush.js.
// Every shape has a near, a middle and a far version, and each version is one InstancedMesh for all plants of that shape. Its list holds only what the lens can see, nearest first (less is painted over).
// The lists are made new after a step or a small turn, not in every picture. Where two versions meet a plant is in both lists, and the shader shares the dots between them (LV in engine.js).
import * as T from 'three';
import { U } from './engine.js';
const { hypot: hyp, max, abs, cos } = Math;
/* for each sort of plant: which version, up to how many metres (0: as far as you can see), half the way the change takes. In the two lightest settings the middle version stands in for the near one */
export const STEPS = { tree: [[0, 17, 2], [1, 58, 5], [2, 0, 0]], palm: [[0, 17, 2], [1, 55, 5], [2, 0, 0]], shrub: [[0, 10, 1.5], [2, 82, 7]], bush: [[0, 9, 1.5], [1, 26, 3], [2, 110, 9]], rock: [[0, 0, 0]] };
const STEP = 1.5, TURN = .078, EYE = 3; // a new list after so many metres, or after 4.5 degrees. EYE: how far above its foot the distance to a plant is measured, the same as in LV
let groups = [], sets = new Map(), scene, dirty = 1, was = -1; const last = { x: 1e9, y: 0, z: 0, a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, p: 1, q: 1 }, P = new T.Matrix4(), side = new Float64Array(20), ranges = {};
export const init = s => { scene = s; };
/* the smallest upright can round a shape: from where to where it reaches, and how wide. The same whichever way the plant is turned */
const can = parts => { let a = 1e9, b = -1e9, w = 0; for (const p of parts) { let c = p.geometry.userData.can9; if (!c) { const v = p.geometry.attributes.position; c = [1e9, -1e9, 0]; for (let i = 0; i < v.count; i++) { const y = v.getY(i); if (y < c[0]) c[0] = y; if (y > c[1]) c[1] = y; const r = hyp(v.getX(i), v.getZ(i)); if (r > c[2]) c[2] = r; } p.geometry.userData.can9 = c; } a = Math.min(a, c[0]); b = max(b, c[1]); w = max(w, c[2]); } return b < a ? [0, 0, 0] : [a, b, w]; };
/* Plants of one shape. lods: for each version its parts [{ geometry, material, customDepthMaterial }]. items: { x, z, m matrix, far: the matrix for the lightest version, if it is another one, c colour of the leaves, b colour of the bark }. Two shapes may share a version: then it is one list */
export function plant(k, lods, items, more) {
  const [a, b, w] = can(lods.flat()), g = { k, lods, items, plan: [], sets: [], y: (a + b) / 2, r: hyp(w, (b - a) / 2), top: b, wide: w, ...more };
  for (const it of items) { const e = it.m.elements; it.x = e[12]; it.y = e[13]; it.z = e[14]; it.q = max(hyp(e[0], e[1], e[2]), hyp(e[4], e[5], e[6])); it.d = 0; it.thick = .75 * (g.info?.r ?? .28) * hyp(e[4], e[5], e[6]) /* thinner than at its foot */; it.no = false; it.a = 1; }
  g.sets = lods.map((parts, v) => { if (!parts.length) return null; const id = parts[0].geometry.uuid + (parts[0].material.userData.key === 'stone' ? parts[0].material.uuid : ''); let s = sets.get(id); if (!s) sets.set(id, s = { parts, k, v, end: v === lods.length - 1, max: 0, n: 0, ms: null, all: [] }); s.max += items.length; if (s.end) s.all.push(...items); return s; });
  if (k === 'rock') pack(g); if (g.off9) g.far9 = g.off9 / g.r; /* off9: from how many metres on a rock of size 1 may be the lighter one */ groups.push(g); dirty = 1; was = -1; return g;
}
/* rocks: 23 numbers for each, one after the other: place, turn and size (16), colour (3), and the ball round it (4). They need no order, so a new list of all rocks takes a few hundredths of a millisecond */
const pack = g => { const f = g.f = new Float32Array(g.items.length * 23); g.items.forEach((it, i) => { f.set(it.m.elements, i * 23); f.set(it.c, i * 23 + 16); f.set([it.x, it.y + g.y * it.q, it.z, g.r * it.q], i * 23 + 19); }); };
/* the same plants as things that never move, in their lightest version, for the big shadow picture. Every plant remembers its places there (at), so that it can be taken out again */
export function still() { const l = []; for (const s of sets.values()) if (s.all.length) for (const p of s.parts) { const f = new T.InstancedMesh(p.geometry, p.material, s.all.length); s.all.forEach((it, i) => { f.setMatrixAt(i, it.far || it.m); (it.at ||= []).push([f, i]); }); l.push(f); } return l; }
/* the version that stands right in front of you: it is the one that falls and leaves a stump */
export const near = g => g.lods[U.hi.value > .5 ? 0 : Math.min(1, g.lods.length - 1)], sorts = all => groups.filter(g => g.k === 'tree' || g.k === 'palm').flatMap(g => (all ? g.lods.slice(0, 2) : [near(g)]).map(l => l.map(p => [p.geometry, p.material, p.customDepthMaterial])));
export const drop = (g, it) => { const i = g.items.indexOf(it); if (i >= 0) g.items.splice(i, 1); if (g.f) pack(g); dirty = 1; };
export const again = () => { dirty = 1; };
export function clear() {
  for (const s of sets.values()) { for (const m of s.ms || []) { scene.remove(m); m.dispose(); m.geometry.dispose(); } for (const p of s.parts) p.geometry.dispose(); } // what the graphics card holds goes, the shapes stay. Both must go together: they share their corners
  sets = new Map(); groups = []; dirty = 1; was = -1; lot.length = 0; U.woods.value = 0;
}
/* who takes over from whom, and where */
function plan() {
  const hi = was; for (const k in STEPS) { const l = ranges[k] = []; for (const [v0, to, w] of STEPS[k]) { const v = hi ? v0 : max(1, v0), q = l.at(-1); if (q && q.v === v) { q.to = to; q.w = w; } else l.push({ v, from: q ? q.to : 0, wf: q ? q.w : 0, to, w }); } }
  for (const g of groups) g.plan = g.f ? g.sets.map(set => ({ v: 0, from: 0, wf: 0, to: 0, w: 0, set })) : ranges[g.k].map(q => ({ ...q, set: g.sets[Math.min(q.v, g.sets.length - 1)] })).filter(q => q.set);
  for (const g of groups) for (const q of g.plan) { if (!q.set.ms) build(q.set); q.set.lv.set([q.from, q.to, q.wf, max(q.w, .01) * (g.k === 'tree' || g.k === 'palm' ? 1 : -1)]); q.set.lvA.needsUpdate = true; }
}
/* the meshes of one version. The numbers for the change (lv9) are one entry that all plants of the mesh share. Trunk and leaves read the same list of places */
function build(s) {
  const at = new T.InstancedBufferAttribute(new Float32Array(s.max * 16), 16), c = new T.InstancedBufferAttribute(new Float32Array(s.max * 3), 3), b = new T.InstancedBufferAttribute(new Float32Array(s.max * 3), 3); for (const q of [at, c, b]) q.setUsage(T.DynamicDrawUsage); s.at = at; s.c = c; s.b = b; s.lv = new Float32Array(4); s.lvA = new T.InstancedBufferAttribute(s.lv, 4, false, 8192);
  s.ms = s.parts.map(p => { const g = new T.BufferGeometry(); for (const n in p.geometry.attributes) g.setAttribute(n, p.geometry.attributes[n]); g.setIndex(p.geometry.index); g.setAttribute('lv9', s.lvA); g.boundingSphere = p.geometry.boundingSphere;
    const m = new T.InstancedMesh(g, p.material, 0); m.instanceMatrix = at; m.instanceColor = p.material.userData.key === 'bark' ? b : c; if (p.customDepthMaterial) m.customDepthMaterial = p.customDepthMaterial; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; m.userData.lv9 = s.k + s.v; scene.add(m); return m; });
}
const byWay = (a, b) => a.d - b.d, put = (s, it) => { const n = s.n++; s.at.array.set((s.end && it.far || it.m).elements, n * 16); s.c.array.set(it.c, n * 3); s.b.array.set(it.b, n * 3); }, send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };
/* A trunk that touches the lens, or stands between it and you, goes as a whole. It comes back only when it is a good step farther away, so wherever you stand still it is either there or gone. The change takes .15 s, no longer. How far the line from the lens to you is from a trunk is measured across the trunk */
const row = U.wood.value, lot = [], ss = (a, b, x) => { const t = Math.min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let then = 0;
function trunks(cam) {
  const now = performance.now(), step = Math.min(1, (now - then) / 150), near = U.lens.value.y * .55, A = U.aim.value, e = cam.matrixWorld.elements, ax = e[0] * A.x + e[4] * A.y + e[8] * A.z, ay = e[1] * A.x + e[5] * A.y + e[9] * A.z, az = e[2] * A.x + e[6] * A.y + e[10] * A.z; then = now; let n = 0;
  for (const it of lot) {
    const m = it.m.elements, s = hyp(m[4], m[5], m[6]), ux = m[4] / s, uy = m[5] / s, uz = m[6] / s, fx = m[12] - e[12], fy = m[13] - e[13], fz = m[14] - e[14], f = fx * ux + fy * uy + fz * uz, px = fx - ux * f, py = fy - uy * f, pz = fz - uz * f; let d = hyp(px, py, pz) - it.thick - near;
    if (A.w > 0) { const a = ax * ux + ay * uy + az * uz, qx = ax - ux * a, qy = ay - uy * a, qz = az - uz * a, t = (px * qx + py * qy + pz * qz) / max(qx * qx + qy * qy + qz * qz, .01), c = Math.min(1, max(0, t)); d = Math.min(d, hyp(px - qx * c, py - qy * c, pz - qz * c) - (it.thick + .5 * A.w * (.55 + .45 * c)) * (1 - ss(.86, 1, t)) * ss(-.1, .05, t)); }
    it.no = d < (it.no ? .25 : 0); it.a = it.no ? max(0, it.a - step) : Math.min(1, it.a + step); if (it.a < 1 && n < row.length) row[n++].set(m[12], m[14], it.a);
  }
  U.woods.value = n;
}
/* t: the lighter version of the same rock, for one that is more than F times its own size away. Only phones have it */
function rocks(f, s, t, F, all, X, Y, Z, S) {
  const A = s.at.array, C = s.c.array, B = t && t.at.array, D = t && t.c.array, e = side; let n = s.n, m = t ? t.n : 0; for (let o = 0; o < f.length; o += 23) {
    if (!all) { const x = f[o + 19], y = f[o + 20], z = f[o + 21], a = x - X, b = y - Y, c = z - Z, R = -f[o + 22] - S - TURN * 1.1 * Math.sqrt(a * a + b * b + c * c);
      if (e[0] * x + e[1] * y + e[2] * z + e[3] < R || e[4] * x + e[5] * y + e[6] * z + e[7] < R || e[8] * x + e[9] * y + e[10] * z + e[11] < R || e[12] * x + e[13] * y + e[14] * z + e[15] < R || e[16] * x + e[17] * y + e[18] * z + e[19] < R) continue; }
    if (t) { const a = f[o + 19] - X, b = f[o + 20] - Y, c = f[o + 21] - Z, r = f[o + 22] * F; if (a * a + b * b + c * c > r * r) { for (let i = 0, p = m * 16; i < 16; i++) B[p + i] = f[o + i]; for (let i = 0, p = m * 3; i < 3; i++) D[p + i] = f[o + 16 + i]; m++; continue; } }
    for (let i = 0, p = n * 16; i < 16; i++) A[p + i] = f[o + i]; for (let i = 0, p = n * 3; i < 3; i++) C[p + i] = f[o + 16 + i]; n++;
  } s.n = n; if (t) t.n = m;
}
/* cam: what is drawn for this camera. { x, y, z }: everything round a place, in all directions (the picture in the waterhole) */
export function sort(cam) {
  const hi = U.hi.value > .5 ? 1 : 0; if (hi !== was) { was = hi; plan(); dirty = 1; } const all = !cam.isCamera; let X = cam.x, Y = cam.y, Z = cam.z;
  if (all) dirty = 1; else {
    if (!cam.parent) cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, l = last; X = e[12]; Y = e[13]; Z = e[14];
    if (!dirty && hyp(X - l.x, Y - l.y, Z - l.z) < STEP && hyp(e[8] - l.a, e[9] - l.b, e[10] - l.c) < TURN && hyp(e[0] - l.d, e[1] - l.e, e[2] - l.f) < TURN && abs(p[0] / l.p - 1) < .02 && abs(p[5] / l.q - 1) < .02) return trunks(cam);
    l.x = X; l.y = Y; l.z = Z; l.a = e[8]; l.b = e[9]; l.c = e[10]; l.d = e[0]; l.e = e[1]; l.f = e[2]; l.p = p[0]; l.q = p[5]; dirty = 0;
    const v = P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; for (let i = 0; i < 5; i++) { const r = i >> 1, s = i & 1 ? -1 : 1, x = v[3] + s * v[r], y = v[7] + s * v[4 + r], z = v[11] + s * v[8 + r], w = v[15] + s * v[12 + r], n = hyp(x, y, z) || 1; side[i * 4] = x / n; side[i * 4 + 1] = y / n; side[i * 4 + 2] = z / n; side[i * 4 + 3] = w / n; }
  }
  for (const s of sets.values()) s.n = 0; const S = STEP + .2, by = max(16, U.aim.value.length() + 4); if (!all) lot.length = 0;
  for (const g of groups) { if (g.f) { rocks(g.f, g.plan[0].set, g.plan[1]?.set, g.far9, all, X, Y, Z, S); continue; } const L = g.items, end = g.plan.at(-1); if (!end) continue; /* nothing to show: a fern without the leaf picture */ for (const it of L) { const x = it.x - X, y = it.y + EYE - Y, z = it.z - Z; it.d = Math.sqrt(x * x + y * y + z * z); } L.sort(byWay); if (!all && (g.k === 'tree' || g.k === 'palm')) for (const it of L) { if (it.d > by) break; lot.push(it); }
    for (const it of L) { const d = it.d; if (end.to && d > end.to + end.w + S) break; if (!all) { const R = g.r * it.q + S + TURN * 1.1 * d, y = it.y + g.y * it.q; let out = 0; for (let i = 0; i < 20; i += 4) if (side[i] * it.x + side[i + 1] * y + side[i + 2] * it.z + side[i + 3] < -R) { out = 1; break; } if (out) continue; }
      for (const q of g.plan) if ((!q.from || d > q.from - q.wf - S) && (!q.to || d < q.to + q.w + S)) put(q.set, it); } }
  for (const s of sets.values()) if (s.ms) { const n = s.n; for (const m of s.ms) { m.count = n; m.visible = n > 0; } if (n) { send(s.at, n * 16); send(s.c, n * 3); if (s.k !== 'rock') send(s.b, n * 3); } }
  if (!all) trunks(cam);
}
/* every plant is a little lighter or darker, warmer or cooler than the next. i: its number in the list */
const dice = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
export const tint = (i, v = .30, w = .20) => { const a = 1 - v * .52 + v * dice(i, 1), b = (dice(i, 2) - .5) * w; return [a * (1 + b), a, a * (1 - b * .7)]; };
