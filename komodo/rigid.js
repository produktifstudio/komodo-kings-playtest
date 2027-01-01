// Loose pieces of a machine that fall like real ones: they hit the ground with their corners, tip over, slide, knock into each other and come to rest on a side.
// Our own small solver (impulses at the corners, friction, sleep). Jolt Physics was compared with it: see docs/MODULES.md. No drawing in here, so node can test it.
import * as T from 'three';
const DIR = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIR.push([x, y, z]); // 26 ways to look at a shape
const G0 = 20, H = 1 / 120, V = () => new T.Vector3(), a = V(), b = V(), c = V(), n = V(), u = V(), r1 = V(), w1 = V(), q1 = new T.Quaternion(), sq = Math.sqrt, max = Math.max, min = Math.min, abs = Math.abs;
// the outermost corners of a shape, its middle and its size. Kept with the shape: only the first piece of a kind pays for it
export function hull(g) {
  if (g.userData.hull9) return g.userData.hull9; const P = g.attributes.position, far = DIR.map(() => -1e9), at = DIR.map(() => 0), L = DIR.map(d => 1 / Math.hypot(...d)), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], X = g.index ? g.index.array : null, N = X ? X.length : P.count;
  for (let j = 0; j < N; j++) { const i = X ? X[j] : j, x = P.getX(i), y = P.getY(i), z = P.getZ(i); lo[0] = min(lo[0], x); hi[0] = max(hi[0], x); lo[1] = min(lo[1], y); hi[1] = max(hi[1], y); lo[2] = min(lo[2], z); hi[2] = max(hi[2], z); for (let k = 0; k < 26; k++) { const d = DIR[k], s = (x * d[0] + y * d[1] + z * d[2]) * L[k]; if (s > far[k]) { far[k] = s; at[k] = i; } } }
  const mid = lo.map((l, i) => (l + hi[i]) / 2), half = lo.map((l, i) => max(.02, (hi[i] - l) / 2)), pts = [...new Set(at)].map(i => [P.getX(i) - mid[0], P.getY(i) - mid[1], P.getZ(i) - mid[2]]);
  return g.userData.hull9 = { mid, half, pts };
}
// takes over a piece: q.m is its picture, q.vx.. how it flies, q.rx q.ry q.rz how it turns
export function start(q) {
  const h = hull(q.m.geometry), s = q.m.scale.x, e = h.half.map(v => v * s), k = e[0] * e[1] * e[2] * 8; q.R = { h, s, P: V(), v: new T.Vector3(q.vx, q.vy, q.vz), w: new T.Vector3(q.rx || 0, q.ry || 0, q.rz || 0), Q: q.m.quaternion.clone(), M: k, I: [3 / (e[1] ** 2 + e[2] ** 2), 3 / (e[0] ** 2 + e[2] ** 2), 3 / (e[0] ** 2 + e[1] ** 2)], r: (e[0] + e[1] + e[2] - max(...e) - min(...e)) * .8, calm: 0, left: 0, hit: 0, c: h.pts.map(() => [0, 0, 0]) };
  const R = q.R; a.fromArray(h.mid).multiplyScalar(s).applyQuaternion(R.Q); R.P.copy(q.m.position).add(a); return R;
}
const turn = (R, v) => { q1.copy(R.Q).conjugate(); v.applyQuaternion(q1); v.x *= R.I[0]; v.y *= R.I[1]; v.z *= R.I[2]; return v.applyQuaternion(R.Q); }; // what a push at the edge does to the spin
function push(R, r, d, j) { R.v.addScaledVector(d, j); R.w.add(turn(R, w1.crossVectors(r, d).multiplyScalar(j))); }
const give = (R, r, d) => { turn(R, w1.crossVectors(r, d)); return 1 / (1 + w1.cross(r).dot(d)); };
function one(R, ground) {
  R.v.y -= G0 * H; const gy = ground(R.P.x, R.P.z), near = R.P.y - gy < Math.hypot(...R.h.half) * R.s + .5; let deep = 0;
  if (near) {
    n.set(gy - ground(R.P.x + .25, R.P.z), .25, gy - ground(R.P.x, R.P.z + .25)).normalize(); const C = []; R.h.pts.forEach((p, i) => { a.fromArray(p).multiplyScalar(R.s).applyQuaternion(R.Q); const d = (gy - R.P.y - a.y) * n.y - (R.P.x + a.x - R.P.x) * n.x - a.z * n.z; if (d > -.01) { deep = max(deep, d); const r = a.clone(), vn = b.crossVectors(R.w, r).add(R.v).dot(n); C.push({ r, e: vn < -2.2 ? -vn * .28 : 0, j: 0, t: 0 }); R.hit = max(R.hit, -vn); } });
    for (let k = 0; k < 6; k++) for (const q of C) { // the corners share the load: six rounds
      b.crossVectors(R.w, q.r).add(R.v); const vn = b.dot(n), g = give(R, q.r, n), j = max(0, q.j + (q.e - vn) * g), d = j - q.j; q.j = j; if (d) push(R, q.r, n, d);
      b.crossVectors(R.w, q.r).add(R.v); u.copy(b).addScaledVector(n, -b.dot(n)); const l = u.length(); if (l > 1e-4) { u.multiplyScalar(-1 / l); const f = min(l * give(R, q.r, u), max(0, q.j * .62 - q.t)); q.t += f; if (f > 0) push(R, q.r, u, f); }
    }
    if (deep > .01) R.P.addScaledVector(n, (deep - .01) * .3); if (C.length) { R.w.multiplyScalar(1 - 1.6 * H); R.v.multiplyScalar(1 - .5 * H); }
  }
  R.P.addScaledVector(R.v, H); const l = R.w.length(); if (l > 22) R.w.multiplyScalar(22 / l); if (l > 1e-5) { q1.setFromAxisAngle(c.copy(R.w).multiplyScalar(1 / l), min(l, 22) * H); R.Q.premultiply(q1).normalize(); }
  const e = R.v.lengthSq() + R.w.lengthSq() * .15; R.calm = near && e < .10 ? R.calm + H : 0; return R.calm > .35;
}
// two pieces that run into each other push each other away. One that lies still wakes up only from a real blow
function meet(x, y) {
  const A = x.R, B = y.R, d = A.P.distanceTo(B.P), m = A.r + B.r; if (d >= m || d < 1e-3) return; c.copy(A.P).sub(B.P).multiplyScalar(1 / d); const vn = a.copy(A.v).sub(B.v).dot(c), ia = x.rest ? 0 : 1 / A.M, ib = y.rest ? 0 : 1 / B.M; if (!ia && !ib) return; const s = ia + ib;
  if (vn < 0) { const j = -1.2 * vn / s; A.v.addScaledVector(c, j * ia); B.v.addScaledVector(c, -j * ib); A.w.addScaledVector(r1.crossVectors(c, a), .12 * ia / s); B.w.addScaledVector(r1, -.12 * ib / s); if (vn < -4) for (const q of [x, y]) if (q.rest && !q.fix) { q.rest = 0; q.R.calm = 0; q.R.v.addScaledVector(c, (q === x ? 1 : -1) * -vn * .3); } } const o = (m - d) * .12; A.P.addScaledVector(c, o * ia / s); B.P.addScaledVector(c, -o * ib / s);
}
// all pieces, once a frame. bang(q, speed): it hit the ground
export function step(L, dt, ground, bang) {
  for (const q of L) if (!q.roll && !q.R) start(q);
  const on = L.filter(q => q.R && !q.rest), all = L.filter(q => q.R); if (!on.length) return;
  on[0].R.left += min(dt, .05); let k = Math.floor(on[0].R.left / H); for (const q of on) q.R.left = on[0].R.left - k * H; k = min(k, 6);
  for (; k > 0; k--) { for (const q of on) if (!q.rest && one(q.R, ground)) q.rest = 1; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) meet(all[i], all[j]); }
  for (const q of on) { const R = q.R; q.m.quaternion.copy(R.Q); a.fromArray(R.h.mid).multiplyScalar(R.s).applyQuaternion(R.Q); q.m.position.copy(R.P).sub(a); if (R.hit > 3.5 && !(q.b9 > 0)) { bang?.(q, R.hit); q.b9 = .18; } q.b9 = (q.b9 || 0) - dt; R.hit = 0; }
}
