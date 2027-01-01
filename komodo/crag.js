// Cliffs that grow out of the hillside. The scanned cliffs are open shells: a face and a top, with nothing behind them. On a slope that open edge used to hang in the air.
// fit() makes a shape of its own for every cliff: it follows the ground at its foot up and down, and each open edge above the ground is pulled down into the earth.
// Place and size stay what they were, so an island stays the same island. Nothing here asks for a random number. block() closes the places where you could walk into the rock.
import * as T from 'three';
const { min, max, hypot: hyp, sin, round, ceil, abs } = Math, known = new Map(), v = new T.Vector3(), OUT = 1.8, WIDE = 3.2; // OUT: how far the pulled part may reach out, or animals would stand in it
/* the open edges of a shape: which corners lie on one, and the closed lines they make. Corners at the same spot count as one, an edge that belongs to a single triangle is open */
const edge = g => {
  let e = known.get(g); if (e) return e; const p = g.attributes.position, ix = g.index, id = new Map(), w = new Int32Array(p.count), used = new Map(), at = []; let n = 0;
  for (let i = 0; i < p.count; i++) { const k = ((round(p.getX(i) * 500) + 32768) * 65536 + round(p.getY(i) * 500) + 32768) * 65536 + round(p.getZ(i) * 500) + 32768; let j = id.get(k); if (j === undefined) { id.set(k, j = n++); at.push(p.getX(i), p.getY(i), p.getZ(i)); } w[i] = j; }
  for (let t = 0; t < ix.count; t += 3) { const c = [w[ix.getX(t)], w[ix.getX(t + 1)], w[ix.getX(t + 2)]]; for (let q = 0; q < 3; q++) { const a = c[q], b = c[(q + 1) % 3], k = min(a, b) * n + max(a, b); if (a !== b) { const u = used.get(k); if (u) u.n++; else used.set(k, { n: 1, a, b, c: c[(q + 2) % 3] }); } } }
  /* away: which way the shape ends there, along its own surface */
  const next = new Map(), away = new Float32Array(n * 3), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), r = new Uint8Array(n);
  for (const u of used.values()) if (u.n === 1) { r[u.a] = r[u.b] = 1; for (const [a, b] of [[u.a, u.b], [u.b, u.a]]) { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); } A.fromArray(at, u.a * 3); B.fromArray(at, u.b * 3).sub(A); C.fromArray(at, u.c * 3).sub(A); const l = B.length() || 1, k = C.dot(B) / (l * l); C.addScaledVector(B, -k).normalize().multiplyScalar(-l); for (const j of [u.a, u.b]) { away[j * 3] += C.x; away[j * 3 + 1] += C.y; away[j * 3 + 2] += C.z; } }
  const seen = new Uint8Array(n), rings = []; for (const a of next.keys()) { if (seen[a]) continue; const l = [a]; seen[a] = 1; for (let c = a; ;) { c = next.get(c).find(q => !seen[q]); if (c === undefined) break; seen[c] = 1; l.push(c); } rings.push(l); }
  e = { on: new Uint8Array(p.count), w, at, away, rings, any: rings.length > 0 }; for (let i = 0; i < p.count; i++) e.on[i] = r[w[i]]; known.set(g, e); return e;
};
/* g: the shape as scanned, M: where it stands. Gives the new shape, and bend: how much higher or lower it is at every metre from its left end, for the lens (lens.js) */
export function fit(g, M, height) {
  const p = g.attributes.position, b = g.boundingBox, open = edge(g), e = M.elements, s = hyp(e[0], e[1], e[2]), inv = M.clone().invert(), zf = b.max.z * .5, N = ceil(b.max.x - b.min.x) + 1, foot = x => { v.set(x, 0, zf).applyMatrix4(M); return height(v.x, v.z); };
  const H = Array.from({ length: N }, (_, i) => foot(b.min.x + i)), h0 = foot(0), a = new Float32Array(N); for (let i = 0; i < N; i++) { let q = 0; for (let j = -3; j < 4; j++) q += H[max(0, min(N - 1, i + j))]; a[i] = max(-14, min(14, q / 7 - h0)) / s; }
  const P = new Float32Array(p.count * 3), R = new Float32Array(p.count), N9 = new Float32Array(g.attributes.normal.array.length), rot = new T.Matrix3().setFromMatrix4(M), back = rot.clone().invert(), low = new Map(), lift = q => { const u = max(0, min(N - 1.001, q.x - b.min.x)), k = u | 0; q.y += a[k] + (a[k + 1] - a[k]) * (u - k); return q; };
  { const nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { N9[i * 3] = nn.getX(i); N9[i * 3 + 1] = nn.getY(i); N9[i * 3 + 2] = nn.getZ(i); } }
  /* where the open edge meets the earth: along a calmer line than the torn edge of the scan (WIDE metres to both sides), or the wall below it hangs like a curtain */
  for (const l of open.rings) { const n = l.length, W = l.map(j => lift(new T.Vector3().fromArray(open.at, j * 3)).applyMatrix4(M)), D = l.map(j => new T.Vector3().fromArray(open.away, j * 3).applyMatrix3(rot));
    for (let i = 0; i < n; i++) { const c = W[i], h9 = height(c.x, c.z); if (c.y - h9 <= -.4) continue; let x = c.x, z = c.z, k = 1, dx = D[i].x, dz = D[i].z; for (const way of [1, -1]) for (let j = 1, d = 0, was = c; j < n / 2; j++) { const q = W[(i + way * j + n * 2) % n]; d += hyp(q.x - was.x, q.z - was.z) + .02; if (d > WIDE) break; const f = 1 - d / WIDE; x += q.x * f; z += q.z * f; k += f; const m = D[(i + way * j + n * 2) % n]; dx += m.x * f; dz += m.z * f; was = q; }
      x = x / k - c.x; z = z / k - c.z; const s = min(1, 1.1 / (hyp(x, z) || 1)); x = c.x + x * s; z = c.z + z * s; let r = hyp(dx, dz); if (r < 1e-4) { dx = c.x - e[12]; dz = c.z - e[14]; r = hyp(dx, dz) || 1; } dx /= r; dz /= r;
      const o = min(OUT, max(0, c.y - h9) * (.34 + .16 * (sin(x * 1.7 + sin(z * 2.3) * 2) * .5 + sin(z * 3.1 + x * .6) * .5))); x += dx * o; z += dz * o; low.set(l[i], [x, height(x, z) - .6, z, dx, dz]); } }
  for (let i = 0; i < p.count; i++) {
    lift(v.fromBufferAttribute(p, i)); const q = open.on[i] && low.get(open.w[i]); if (q) { v.set(q[0], q[1], q[2]).applyMatrix4(inv); R[i] = 1; const m = new T.Vector3(q[3], .34, q[4]).applyMatrix3(back).normalize(); N9[i * 3] = m.x; N9[i * 3 + 1] = m.y; N9[i * 3 + 2] = m.z; }
    P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
  }
  const o = new T.BufferGeometry(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') o.setAttribute(k, g.attributes[k]); o.setAttribute('normal', new T.BufferAttribute(N9, 3)); o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('rim9', new T.BufferAttribute(R, 1)); o.setIndex(g.index); o.computeBoundingBox(); o.computeBoundingSphere(); o.userData.own9 = 1;
  return { geo: o, bend: { x0: b.min.x, a } };
}
/* rock you can see is rock you bump into. The big circles of a cliff follow it roughly, up to 4 m of rock stood outside of them. Small ones go wherever a piece stands at the height of an animal and
   nothing is in front of it yet. g: the shape from fit(), M: where it stands, near and add: the circles of the island, ok: may something solid stand here. Called last, when everything else has its place */
export function block(g, M, height, near, add, ok) {
  const p = g.attributes.position, ix = g.index.array, e = M.elements, n = p.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = .45;
  for (let i = 0; i < n; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); X[i] = e[0] * a + e[4] * b + e[8] * c + e[12]; Y[i] = e[1] * a + e[5] * b + e[9] * c + e[13]; Z[i] = e[2] * a + e[6] * b + e[10] * c + e[14]; }
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2], x = (X[a] + X[b] + X[c]) / 3, z = (Z[a] + Z[b] + Z[c]) / 3, u = (Y[a] + Y[b] + Y[c]) / 3 - height(x, z); if (u < .3 || u > 1.1 || near(x, z).some(s => hyp(s.x - x, s.z - z) < s.r + .1) || !ok(x, z)) continue;
    let q = (Y[b] - Y[a]) * (Z[c] - Z[a]) - (Z[b] - Z[a]) * (Y[c] - Y[a]), w = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]); const l = hyp(q, w) || 1; add(x - q / l * R * .8, z - w / l * R * .8, R).foot = 1; }
}
/* what you bump into is where you see rock. The row of big circles laid along a cliff before it has its shape stood up to 8 m out of it, on the hill above it and at both ends: a wall made of nothing.
   So once everything on the island has its place, they are taken away and this puts circles into the shape itself: every cell where rock stands at the height of an animal, and what it encloses, filled from the thickest place on */
export function body(g, M, height, add) {
  const p = g.attributes.position, ix = g.index.array, e = M.elements, n = p.count, h = .35, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), x = X[i] = e[0] * a + e[4] * b + e[8] * c + e[12], z = Z[i] = e[2] * a + e[6] * b + e[10] * c + e[14]; Y[i] = e[1] * a + e[5] * b + e[9] * c + e[13]; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  x0 -= 3 * h; z0 -= 3 * h; const W = Math.ceil((x1 - x0) / h) + 4, D = Math.ceil((z1 - z0) / h) + 4, on = new Uint8Array(W * D), hs = new Float32Array(W * D).fill(NaN), at = c => { if (hs[c] !== hs[c]) hs[c] = height(x0 + (c / D | 0) * h, z0 + c % D * h); return hs[c]; }, cell = (x, z) => round((x - x0) / h) * D + round((z - z0) / h);
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2], hi = max(Y[a], Y[b], Y[c]), lo = min(Y[a], Y[b], Y[c]), y = at(cell(X[a], Z[a])); if (hi < y || lo > y + 1.7) continue; const m = max(1, Math.ceil(max(hyp(X[a] - X[b], Z[a] - Z[b]), hyp(X[a] - X[c], Z[a] - Z[c]), hyp(X[c] - X[b], Z[c] - Z[b]), (hi - lo) * .5) / h * 1.3));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, k = cell(X[a] * u + X[b] * v + X[c] * w, Z[a] * u + Z[b] * v + Z[c] * w), q = Y[a] * u + Y[b] * v + Y[c] * w - at(k); if (q > .22 && q < 1.5) on[k] = 1; } }
  // outside: what can be reached from the rim of the picture. A gap of less than three cells is a crack, nobody goes in there
  const out = new Uint8Array(W * D), l = [0]; out[0] = 1; const D8 = [1, -1, D, -D, D + 1, D - 1, 1 - D, -1 - D], shut = c => on[c] || D8.some(d => on[c + d]); for (let i = 0; i < l.length; i++) for (const d of [1, -1, D, -D]) { const c = l[i] + d; if (c < 0 || c >= W * D || out[c] || abs(c % D - l[i] % D) > 1 || shut(c)) continue; out[c] = 1; l.push(c); } for (const c of l) for (const d of D8) if (!on[c + d]) out[c + d] = 1;
  // how deep inside every cell lies (two sweeps), then circles from the deepest cell on until no cell is left bare
  const f = new Float32Array(W * D), q2 = Math.SQRT2; for (let c = 0; c < W * D; c++) { const i = c / D | 0, j = c % D; f[c] = out[c] ? 0 : i && j ? min(f[c - 1], f[c - D], 1e9) + 1 : 0; if (!out[c] && i && j) f[c] = min(f[c], f[c - D - 1] + q2, j < D - 1 ? f[c - D + 1] + q2 : 1e9); } for (let c = W * D - 1; c >= 0; c--) { const i = c / D | 0, j = c % D; if (!f[c]) continue; if (i > W - 2 || j > D - 2) { f[c] = 1; continue; } f[c] = min(f[c], f[c + 1] + 1, f[c + D] + 1, f[c + D + 1] + q2, j ? f[c + D - 1] + q2 : 1e9); }
  const all = []; for (let c = 0; c < W * D; c++) if (f[c] > .9) all.push(c); all.sort((a, b) => f[b] - f[a]); const done = new Uint8Array(W * D); let k = 0;
  for (const c of all) { if (done[c]) continue; const r = min(4.2, f[c] * h + (f[c] < 2 ? -.02 : .06)), i0 = c / D | 0, j0 = c % D, m = Math.ceil(r / h) + 1; if (r < .24) break; add(x0 + i0 * h, z0 + j0 * h, r).thin = r < 1.4; k++; const r2 = max(r / h + .62, 1.5) ** 2; for (let i = max(0, i0 - m); i <= min(W - 1, i0 + m); i++) for (let j = max(0, j0 - m); j <= min(D - 1, j0 + m); j++) if ((i - i0) ** 2 + (j - j0) ** 2 < r2) done[i * D + j] = 1; }
  return k;
}
/* a boulder is no ball and does not lie round its own middle: the circle was up to 2 m beside the rock. Two or three circles along its longer side fit it. t: the thing, with its shape and place */
export function hug(t, height, add) {
  const p = t.geo.attributes.position, e = t.m.elements, X = [], Z = []; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), x = e[0] * a + e[4] * b + e[8] * c + e[12], z = e[2] * a + e[6] * b + e[10] * c + e[14], u = e[1] * a + e[5] * b + e[9] * c + e[13] - height(x, z); if (u > .1 && u < 1.5) { X.push(x); Z.push(z); } }
  const n = X.length; if (n < 8) return null; let best = null; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI, s = sin(a), c = Math.cos(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < n; i++) { const u = X[i] * s + Z[i] * c, v = X[i] * c - Z[i] * s; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } const w = (u1 - u0) * (v1 - v0); if (!best || w < best[0]) best = [w, s, c, u0, u1, v0, v1]; }
  let [, s, c, u0, u1, v0, v1] = best; if (v1 - v0 > u1 - u0) { [s, c, u0, u1, v0, v1] = [c, -s, v0, v1, -u1, -u0]; } const at = (u, v) => [u * s + v * c, u * c - v * s], r = (v1 - v0) / 2 * .95, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, L = (u1 - u0) / 2 - r, m = L > r * .9 ? 3 : L > r * .22 ? 2 : 1, l = []; if (r < .2) return null;
  for (let i = 0; i < m; i++) { const [x, z] = at(um + (m > 1 ? (i / (m - 1) * 2 - 1) * L : 0), vm); l.push(add(x, z, r)); } return l;
}
/* the new circles must not wall anything in. One look over the island, metre by metre from the place where a life starts: what an animal of radius R can only reach through circles of block() gets a way through.
   I: near, drop and wet of the island. A steep slope only slows an animal down */
export function open(from, I, R) {
  const N = 264, h = N / 2, st = new Uint8Array(N * N), far = new Int16Array(N * N).fill(-1), was = new Int32Array(N * N), x9 = c => (c / N | 0) - h, z9 = c => c % N - h, D = [1, -1, N, -N];
  const see = c => { if (st[c]) return st[c]; const x = x9(c), z = z9(c); let v = 1; for (const s of I.near(x, z)) if (hyp(s.x - x, s.z - z) < s.r + R) { if (!s.foot && !s.thin) return st[c] = 3; v = 2; } return st[c] = I.wet(x, z) > .15 ? 3 : v; }; // 1 open, 2 only new circles in the way, 3 shut
  let now = [(round(from.x) + h) * N + round(from.z) + h], next = []; far[now[0]] = 0; st[now[0]] = 1; let step = 0;
  while (now.length) { while (now.length) { const c = now.pop(); if (far[c] !== step) continue; for (const d of D) { const e = c + d; if (e < N || e >= N * N - N || far[e] === step || far[e] >= 0 && far[e] <= step) continue; const v = see(e); if (v === 3) continue; if (v === 1) { far[e] = step; was[e] = c; now.push(e); } else if (far[e] < 0) { far[e] = step + 1; was[e] = c; next.push(e); } } } now = next; next = []; step++; }
  const done = new Uint8Array(N * N); for (let c = 0; c < N * N; c++) { if (st[c] !== 1 || far[c] < 1 || done[c]) continue; const l = [c]; let best = c; done[c] = 1; for (let i = 0; i < l.length; i++) { const q = l[i]; if (far[q] < far[best]) best = q; for (const d of D) { const e = q + d; if (e >= 0 && e < N * N && st[e] === 1 && far[e] > 0 && !done[e]) { done[e] = 1; l.push(e); } } }
    if (l.length > 8) for (let q = best, n = 0; far[q] > 0 && n++ < 200; q = was[q]) for (const s of [...I.near(x9(q), z9(q))]) if ((s.foot || s.thin) && hyp(s.x - x9(q), s.z - z9(q)) < s.r + R + .1) I.drop(s); }
}
/* no holes behind the small circles: a hunter or an animal that is put into one never comes out again, and in a narrow pocket he runs on the spot. Every place near them where a man fits
   but an animal of radius .8 does not come close from outside is filled. I: solid, wet and add of the island */
export function fill(from, I) {
  const h = .5, N = 536, m = N * h / 2, W = 1.7, cl = new Float32Array(N * N).fill(W), is = new Uint8Array(N * N), X = c => (c / N | 0) * h - m, Z = c => c % N * h - m, D = [1, -1, N, -N], all = [], fs = I.solid.filter(s => s.foot);
  const round9 = (x, z, r, f) => { for (let i = max(0, Math.ceil((x - r + m) / h)); i <= min(N - 1, Math.floor((x + r + m) / h)); i++) for (let j = max(0, Math.ceil((z - r + m) / h)); j <= min(N - 1, Math.floor((z + r + m) / h)); j++) { const d = hyp(i * h - m - x, j * h - m - z); if (d < r) f(i * N + j, d); } };
  for (const s of I.solid) if (!s.low) round9(s.x, s.z, s.r + W, (c, d) => { if (d - s.r < cl[c]) cl[c] = d - s.r; });
  const deep = new Uint8Array(N * N), dry = c => (deep[c] ||= I.wet(X(c), Z(c)) > .15 ? 2 : 1) === 1, flood = (c0, k, ok) => { const l = [c0]; is[c0] = k; for (let i = 0; i < l.length; i++) for (const d of D) { const e = l[i] + d; if (e >= N && e < N * N - N && is[e] !== k && ok(e)) { is[e] = k; l.push(e); } } return l; };
  const wide = c => cl[c] >= .8 && dry(c), c0 = round((from.x + m) / h) * N + round((from.z + m) / h); flood(c0, 1, wide); /* 1: open ground */
  for (const s of fs) round9(s.x, s.z, s.r + 1.6, c => { if (!is[c] && wide(c)) { const l = flood(c, 2, e => !is[e] && wide(e)); if (l.length < 48) for (const e of l) is[e] = 3; } }); /* 2: another large place, 3: a hole */
  const at = new Set(); for (const s of fs) round9(s.x, s.z, s.r + 1.6, c => { if (cl[c] >= .18 && is[c] !== 1 && is[c] !== 2 && dry(c)) at.add(c); });
  for (const c of at) { let d9 = 2; const x = X(c), z = Z(c); round9(x, z, 2, (e, d) => { if (d < d9 && (is[e] === 1 || is[e] === 2)) d9 = d; }); if (d9 > .95) all.push([cl[c] + min(d9, 2) * .3, c, min(.85, max(.3, d9 - .7))]); }
  all.sort((a, b) => b[0] - a[0]); const put = []; for (const [, c, r] of all) { const x = X(c), z = Z(c); if (put.some(q => hyp(q.x - x, q.z - z) < q.r + .22)) continue; const s = I.add(x, z, r); s.foot = 1; put.push(s); } return put.length;
}
/* the look of the pulled part: the rock picture of the ground laid on from three sides, in the middle colour of this cliff. Which side counts comes from the wall itself, not from the soft normal: under an overhang that one points down, and the picture ran down the wall in streaks. rk: { d, n } the picture and its bumps */
export const look = (s, rk) => {
  s.uniforms.tR = { value: rk.d }; s.uniforms.nR = { value: rk.n };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rim9;varying float vRm9;varying vec3 vPw9,vNq9;').replace('#include <project_vertex>', 'vRm9=rim9;vPw9=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vNq9=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;\n#include <project_vertex>');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vRm9;varying vec3 vPw9,vNq9;uniform sampler2D tR,nR;vec3 cn9=vec3(0.);float cr9=0.;
vec3 rk9(sampler2D t,vec3 P,vec3 a,vec3 ex,vec3 ey,float s,float o,float bump){vec3 r=vec3(0.),q;if(a.x>.03){q=textureGrad(t,P.zy*s+o,ex.zy*s,ey.zy*s).rgb;r+=a.x*(bump>.5?vec3(0.,q.y*2.-1.,q.x*2.-1.):q);}if(a.z>.03){q=textureGrad(t,P.xy*s+o,ex.xy*s,ey.xy*s).rgb;r+=a.z*(bump>.5?vec3(q.xy*2.-1.,0.):q);}if(a.y>.03){q=textureGrad(t,P.xz*s+o,ex.xz*s,ey.xz*s).rgb;r+=a.y*(bump>.5?vec3(q.x*2.-1.,0.,q.y*2.-1.):q);}return r;}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 ex=dFdx(vPw9),ey=dFdy(vPw9);cr9=smoothstep(0.,.022,vRm9);if(cr9>0.){vec3 fn=normalize(vNq9),a=pow(mix(abs(fn),abs(normalize(cross(ex,ey)+fn*1e-9)),.9),vec3(4.));a/=a.x+a.y+a.z;
        vec3 A=rk9(tR,vPw9,a,ex,ey,.12,0.,0.),B=rk9(tR,vPw9,a,ex,ey,.41,.3,0.),m9=textureLod(map,vec2(.5),14.).rgb;float la=dot(A,vec3(.333))/.154,lb=dot(B,vec3(.333))/.154,lm=dot(m9,vec3(.333));
        vec3 t=mix(A*lm/.154,m9*la,.65)*clamp(.25+.75*lb,.35,1.5)*(1.-.30*smoothstep(.55,1.,vRm9));diffuseColor.rgb=mix(diffuseColor.rgb,t*diffuse,cr9);cn9=normalize(fn+rk9(nR,vPw9,a,ex,ey,.12,0.,1.)*1.25+rk9(nR,vPw9,a,ex,ey,.41,.3,1.)*.9);}}`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(cr9>0.)normal=normalize(mix(normal,normalize((viewMatrix*vec4(cn9,0.)).xyz),cr9));');
};
/* a boulder is one shape many times. Each one lies on another side and is a little longer or flatter, worked out from its place alone. shut: a shape without a hole at the bottom may lie on any of its six sides */
const fr = v => v - Math.floor(v), SIDES = [[0, 0], [1.571, 0], [0, 1.571], [3.1416, 0], [-1.571, 0], [0, -1.571]], q9 = new T.Quaternion(), e9 = new T.Euler(), pos = new T.Vector3(), rot = new T.Quaternion(), big = new T.Vector3();
export function lay(g, M, height) {
  const u = i => fr(sin(pos.x * 12.9898 + pos.z * 78.233 + i * 37.7) * 43758.5453), shut = !edge(g).any, p = g.attributes.position; M.decompose(pos, rot, big); const S = big.x, x = pos.x, z = pos.z, a = SIDES[u(1) * 6 | 0];
  if (shut) { e9.set(a[0] + (u(2) - .5) * .62, 0, a[1] + (u(3) - .5) * .62); big.set(.80 + .45 * u(4), .80 + .45 * u(5), .80 + .45 * u(6)); } else { e9.set((u(1) - .5) * .5, 0, (u(2) - .5) * .4); big.set(.70 + .42 * u(4), .85 + .7 * u(5), .80 + .5 * u(6)); }
  big.multiplyScalar(S); rot.multiply(q9.setFromEuler(e9)); let lo = 1e3, hi = -1e3, rim = -1e3; for (let i = 0; i < p.count; i += shut ? 3 : 1) { v.fromBufferAttribute(p, i).multiply(big).applyQuaternion(rot); lo = min(lo, v.y); hi = max(hi, v.y); if (!shut && edge(g).on[i]) rim = max(rim, v.y); }
  const low = min(height(x, z), height(x + .7 * S, z), height(x - .7 * S, z), height(x, z + .7 * S), height(x, z - .7 * S)); pos.y = shut ? low - lo - (hi - lo) * .30 : min(height(x, z) - lo - (hi - lo) * .12, low - rim - .05); return M.compose(pos, rot, big);
}
