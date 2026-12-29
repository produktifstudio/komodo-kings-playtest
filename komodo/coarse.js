// What a phone draws with fewer triangles: the ground (made here), rocks and cliffs (made by tools/thin.mjs).
// The ground: 361 x 361 corners make 259,200 triangles, and most of them are smaller than a dot on the screen: a graphics card pays for each of those four times. So the ground gets a new list of triangles
// with one corner in every 1, 2, 4 or 8 metres, whichever still looks the same from where you stand. The corners themselves stay, so everything that paints on them works as before. A computer keeps the full list.
import * as T from 'three';
export const TOL = .0034; // how far off something may be, for each metre between it and the lens: about one dot and a half
/* the same corners with a shorter list of triangles */
export const thin = (g, q) => { const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(q.index); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; o.userData = { ...g.userData, thin: null }; return o; };
const { max, min, abs, hypot: hyp } = Math, B = 8, NEAR = 14, GO = 5; // B: metres of one block, NEAR: always the full ground up to here, GO: a new list after so many metres
/* g: the ground, N: how many metres it is wide. h, w, lava: height, what grows there (4 numbers) and the lava map (3 numbers) of every corner. tol: how far off a corner may be, for each metre between it and the lens */
export function coarse(g, N, h, w, lava, tol = TOL, most = 40000) {
  const n = N / B, V = N + 1, off = new Float32Array(n * n * 4), hot = new Uint8Array(n * n), lamp = new Uint8Array(n * n), lv = new Uint8Array(n * n), way = new Float32Array(n * n), line = Array.from({ length: n * n }, (_, i) => i), geo = new T.BufferGeometry();
  for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]); const ix = new T.BufferAttribute(new Uint32Array(most * 3), 1); ix.setUsage(T.DynamicDrawUsage); geo.setIndex(ix); let stale = 1, X = 1e9, Z = 1e9;
  /* how much a block changes when only every s-th corner is left. A soft edge between grass and earth counts like half a metre, a normal like one */
  const weigh = () => { stale = 0; const nn = g.attributes.normal.array; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i; hot[o] = 0; for (let z = 0; z <= B; z++) for (let x = 0; x <= B; x++) if (lava[((j * B + z) * V + i * B + x) * 3 + 2] > .1) hot[o] = 1;
    for (let q = 1; q < 4; q++) { const s = 1 << q; let e = 0; for (let z = 0; z <= B; z++) for (let x = 0; x <= B; x++) { if (!(x % s || z % s)) continue; const x0 = min(B - s, x - x % s), z0 = min(B - s, z - z % s), u = (x - x0) / s, v = (z - z0) / s, a = (j * B + z0) * V + i * B + x0, b = a + s * V, c = b + s, d = a + s, p = (j * B + z) * V + i * B + x;
      /* the same two halves as in the list: a b d and b c d */
      const ka = u + v < 1 ? 1 - u - v : 0, kc = u + v < 1 ? 0 : u + v - 1, kb = u + v < 1 ? v : 1 - u, kd = u + v < 1 ? u : 1 - v, on = (A, m, f) => abs(A[a * m + f] * ka + A[b * m + f] * kb + A[c * m + f] * kc + A[d * m + f] * kd - A[p * m + f]);
      e = max(e, on(h, 1, 0), .5 * max(on(w, 4, 0), on(w, 4, 1), on(w, 4, 3)), .25 * on(w, 4, 2), on(nn, 3, 0), on(nn, 3, 2)); } off[o * 4 + q] = max(e, off[o * 4 + q - 1] * (q > 1)); } } };
  const put = (cx, cz, tol) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, dx = max(0, abs(i * B + B / 2 - cx) - B / 2), dz = max(0, abs(j * B + B / 2 - cz) - B / 2), d = max(0, hyp(dx, dz) - GO); way[o] = d; let l = 0; if (d > NEAR - GO) { const m = hot[o] ? (d < 70 ? 0 : 1) : lamp[o] ? (d < 45 ? 0 : 1) : d < 34 ? 1 : 3; while (l < m && off[o * 4 + l + 1] <= d * tol) l++; } lv[o] = l; }
    line.sort((a, b) => way[a] - way[b]); /* what is near first: it hides what lies behind it */ const A = ix.array; let k = 0;
    for (const o of line) { const i = o % n, j = (o - i) / n, s = 1 << lv[o], W = i ? 1 << lv[o - 1] : 1, E = i < n - 1 ? 1 << lv[o + 1] : 1, Nn = j ? 1 << lv[o - n] : 1, S = j < n - 1 ? 1 << lv[o + n] : 1; if (k + (B / s) ** 2 * 6 > A.length) return 0;
      /* on the seam to a coarser block a corner moves onto one that the neighbour has too, or you could look through the gap */
      const at = (x, z) => { if (!x) z -= z % W; else if (x === B) z -= z % E; if (!z) x -= x % Nn; else if (z === B) x -= x % S; return (j * B + z) * V + i * B + x; };
      for (let z = 0; z < B; z += s) for (let x = 0; x < B; x += s) { const a = at(x, z), b = at(x, z + s), c = at(x + s, z + s), d = at(x + s, z); if (a !== b && b !== d && a !== d) { A[k++] = a; A[k++] = b; A[k++] = d; } if (b !== c && c !== d && b !== d) { A[k++] = b; A[k++] = c; A[k++] = d; } } }
    return k; };
  return { geo, changed: () => { stale = 1; }, /* round these places the ground glows: they stay fine */ lamps(l) { lamp.fill(0); for (const [x, z, r] of l) for (let j = max(0, (z - r + N / 2) / B | 0); j < n && j * B <= z + r + N / 2; j++) for (let i = max(0, (x - r + N / 2) / B | 0); i < n && i * B <= x + r + N / 2; i++) lamp[j * n + i] = 1; X = 1e9; },
    from(x, z) { if (!stale && hyp(x - X, z - Z) < GO) return 0; if (stale) { weigh(); geo.boundingSphere = g.boundingSphere; } X = x; Z = z; let k = 0; for (let t = tol; !(k = put(x + N / 2, z + N / 2, t)); t *= 1.4); geo.setDrawRange(0, k); ix.clearUpdateRanges(); ix.addUpdateRange(0, k); ix.needsUpdate = true; return k / 3; } };
}
