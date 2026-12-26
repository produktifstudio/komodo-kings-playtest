// What age itself puts on a body, on top of its proportions (ages.js) and of what it ate (graft.js). One new thing an age, made to be seen from behind.
// Nothing stands on the skin: every root is found on the sculpted hide with rays, a ring of that hide is lifted into a collar with its own pattern,
// and horn grows out of the middle. Each root keeps the bone weights of the spot it stands on, so it rides on the hide and cannot sink or float.
// The material is the hide itself with horn painted over it (coat() in parts/horn.js), so light, hits and invisibility are those of the animal.
// Lengths are true metres on a body of size 1: x out, y up, z to the nose. The stretch of the bones is taken out again.
import * as T from 'three';
import { U } from '../engine.js';
import { clamp, mix, smooth } from '../island.js';
import { coat } from './parts/horn.js';
const TAU = Math.PI * 2, { sin, cos, abs, max, min, hypot, PI } = Math, rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], hex = h => new T.Color(h).toArray();

/* ---------- the hide: where a ray from outside meets it, and what the skin is like there ---------- */
const hides = new WeakMap(), LEG = /^[fh][abf][LR]$/, B0 = -1.85, BW = .05;
function hideOf(b) {
  const g = b.mesh.geometry; if (hides.has(g)) return hides.get(g); const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, names = b.j9.bones.map(q => q[0]), leg = names.map(n => LEG.test(n)), extra = Object.keys(g.attributes).filter(n => !['position', 'normal', 'skinIndex', 'skinWeight'].includes(n)), bins = [[], []].map(() => Array.from({ length: 66 }, () => [])), lw = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { let l = 0, a = 0; for (let q = 0; q < 4; q++) { const w = sw.getComponent(i, q); a += w; if (leg[si.getComponent(i, q)]) l += w; } lw[i] = l / (a || 1); }
  for (let i = 0; i < ix.length; i += 3) { const z = [0, 1, 2].map(q => p.getZ(ix[i + q])), l = (lw[ix[i]] + lw[ix[i + 1]] + lw[ix[i + 2]]) / 3 > .5 ? 1 : 0; for (let k = max(0, Math.floor((min(...z) - B0) / BW)); k <= min(65, Math.floor((max(...z) - B0) / BW)); k++) bins[l][k].push(i); }
  const A = p.array, N = g.attributes.normal, S = { g, extra }, scan = (l, o, d, best) => { let hit = null; const [ox, oy, oz] = o, [dx, dy, dz] = d; for (let n = 0; n < l.length; n++) { const i = l[n], a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ax = A[a], ay = A[a + 1], az = A[a + 2], ex = A[b] - ax, ey = A[b + 1] - ay, ez = A[b + 2] - az, fx = A[c] - ax, fy = A[c + 1] - ay, fz = A[c + 2] - az, hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz; if (abs(det) < 1e-13) continue; const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < -.001 || u > 1.001) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < -.001 || u + v > 1.001) continue; const t = (fx * qx + fy * qy + fz * qz) / det; if (t > 0 && t < best) { best = t; hit = [i, u, v, t]; } } return hit; };
  // the triangles round a point, so that the many short rays of a collar look at a handful and not at the whole animal
  S.round = (q, r, l = 0) => { const out = []; for (let k = max(0, Math.floor((q[2] - r - B0) / BW)); k <= min(65, Math.floor((q[2] + r - B0) / BW)); k++) for (const i of bins[l][k]) { const a = ix[i] * 3; if (abs(A[a] - q[0]) < r && abs(A[a + 1] - q[1]) < r && abs(A[a + 2] - q[2]) < r) out.push(i); } return out; };
  S.ray = (o, d, l = 0, near = null) => { d = unit(d); let best = .8, hit = null; const z1 = o[2] + d[2] * .8; if (near) { hit = scan(near, o, d, best); if (hit) best = hit[3]; } else for (let k = max(0, Math.floor((min(o[2], z1) - B0) / BW)); k <= min(65, Math.floor((max(o[2], z1) - B0) / BW)); k++) { const h = scan(bins[l][k], o, d, best); if (h) { hit = h; best = h[3]; } }
    if (!hit) return null; const [i, u, v] = hit, src = [[ix[i], max(0, 1 - u - v)], [ix[i + 1], u], [ix[i + 2], v]], n = [0, 0, 0], W = {}; for (const [c, w] of src) { n[0] += N.getX(c) * w; n[1] += N.getY(c) * w; n[2] += N.getZ(c) * w; for (let q = 0; q < 4; q++) { const s = sw.getComponent(c, q) * w; if (s) W[si.getComponent(c, q)] = (W[si.getComponent(c, q)] || 0) + s; } }
    const w = Object.entries(W).map(([k, v]) => [+k, v]).sort((a, b) => b[1] - a[1]).slice(0, 4), all = w.reduce((s, q) => s + q[1], 0); return { p: add(o, d, best), n: unit(n), src, w: w.map(q => [q[0], q[1] / all]) }; };
  hides.set(g, S); return S;
}
const mid = z => [[-1.75, .05], [-1.27, .115], [-1, .18], [-.72, .26], [-.44, .33], [-.2, .355], [.12, .345], [.42, .36], [.7, .40], [.93, .41]].reduce((r, q, i, l) => { const e = l[i + 1]; return e && z >= q[0] ? mix(q[1], e[1], clamp((z - q[0]) / (e[0] - q[0]))) : r; }, .05);

/* ---------- one growing mesh for everything ---------- */
class Grow {
  constructor(b) { this.b = b; this.S = hideOf(b); this.P = []; this.N = []; this.H = []; this.C = []; this.I = []; this.J = []; this.W = []; this.X = this.S.extra.map(() => []); this.n = 0; this.k = 1; }
  at(n) { return this.k = n <= this.now ? 1 : this.bud?.[n] || 0; } // the horns of a later form come out before it does, but smaller
  put(p, n, h, c, src, w, ao = 1) { this.P.push(...p); this.N.push(...n); this.H.push(...h); this.C.push(...c); for (let q = 0; q < 4; q++) { this.J.push(w[q]?.[0] || 0); this.W.push(w[q]?.[1] || 0); } this.S.extra.forEach((k, q) => { const a = this.S.g.attributes[k], X = this.X[q], horn = h[0] >= 1; for (let i = 0; i < a.itemSize; i++) { if (k === 'tone' && horn) { X.push(i < 3 ? .7 : ao); continue; } let v = 0; for (const [id, m] of src) v += a.getComponent(id, i) * m; X.push(k === 'tone' && i === 3 ? v * ao : v); } }); return this.P.length / 3 - 1; }
  // rows of corners with their own smooth normals. ring: the last column lies on the first
  grid(L, ring, info, flip = 1) { const R = L.length, C = L[0].length, J = C - 1, o = this.P.length / 3; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const l = ring ? L[i][(j - 1 + J) % J] : L[i][max(0, j - 1)], r = ring ? L[i][(j + 1) % J] : L[i][min(J, j + 1)], u = L[min(R - 1, i + 1)][j], d = L[max(0, i - 1)][j]; let n = cross(sub(r, l), sub(u, d)); if (hypot(...n) < 1e-12) n = sub(u, d); const q = info(i, j); this.put(L[i][j], unit(n).map(v => v * flip), q.h, q.c, q.src, q.w, q.ao); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = o + i * C + j, b = a + 1, c = a + C, d = c + 1; flip > 0 ? this.I.push(a, b, c, b, d, c) : this.I.push(a, c, b, b, c, d); } }
  /* a spike that grows out of the hide.
     z, a: along the body and round it (0 = spine, PI/2 = flank, minus = right side), or from + way for a leg
     pts: its middle line, times L. r: half thickness. flat: how thin the other way. face: which way it is broad. shape(t): thickness along the way */
  spike(o) {
    const S = this.S, q = o.q || 1, id = this.n++, sd = id * 7.3 + 1, a = (o.a || 0) * q, from = o.from ? [o.from[0] * q, o.from[1], o.from[2]] : [sin(a) * .7, mid(o.z) + cos(a) * .7, o.z], in9 = o.way ? [-o.way[0] * q, -o.way[1], -o.way[2]] : [-sin(a), -cos(a), 0], h = S.ray(from, in9, o.leg || 0); if (!h) return null;
    const bones = this.b.mesh.skeleton.bones, sc = [0, 0, 0]; for (const [i, w] of h.w) { const s = bones[i].scale; sc[0] += s.x * w; sc[1] += s.y * w; sc[2] += s.z * w; } const e = sc.map(v => 1 / (v || 1));
    const { flat = 1, M = 7, N = 9, face = [0, 0, -1], look, sink = .5, neck = 1.5, lift = .34, wild = .05 } = o, L = o.L * this.k, r = o.r * (.45 + .55 * this.k), pts = o.pts.map((v, i) => [v[0] * q, v[1], v[2]].map((x, k) => (x + (i ? (rnd(sd + i * 5 + k) - .5) * wild * i / o.pts.length : 0)) * L)), shape = o.shape || (t => (1 - t) ** .72), sec = o.sec || ((t, a) => 1 + .10 * cos(3 * a + t * 5 * q) * (1 - t * .6));
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), v = new T.Vector3(), C = []; for (let i = 0; i <= N; i++) { cv.getPoint((i / N) ** .9, v); C.push(v.toArray()); } const len = [0]; for (let i = 1; i <= N; i++) len.push(len[i - 1] + hypot(...sub(C[i], C[i - 1])));
    let u = [face[0] * q, face[1], face[2]]; const F = C.map((c, i) => { const t = unit(sub(C[min(N, i + 1)], C[max(0, i - 1)])); u = unit(add(u, t, -dot(u, t))); return [u, cross(t, u)]; }), n0 = unit(mul(h.n, sc.map(s => 1 / s))), root = add(h.p, mul(n0, e), -r * sink), all = len[N];
    const T9 = i => { const t = i / N, k = r * max(.012, shape(t)); return Array.from({ length: M + 1 }, (_, j) => { const f = (j % M) / M * TAU, s = k * sec(t, f), x = cos(f) * s, y = sin(f) * s * (typeof flat === 'function' ? flat(t) : flat); return add(root, mul(add(add(C[i], F[i][0], x), F[i][1], y), e)); }); };
    // the collar: the hide itself, pulled up round the root. Every corner has its own spot on the skin, so it bends with it
    const g = cross(n0, abs(dot(n0, F[0][0])) > .9 ? F[0][1] : F[0][0]), vv = unit(g), uu = unit(cross(vv, n0)), f0 = max(.55, typeof flat === 'function' ? flat(0) : flat), K = [[neck + .75, -.10], [neck + .28, lift * .42], [1.16, lift]], src = [], near = S.round(h.p, r * 2.6 * max(...e, 1) + .07, o.leg || 0), rows = K.map(([k, up], i) => Array.from({ length: M + 1 }, (_, j) => { const f = (j % M) / M * TAU, w = 1 + .14 * sin(f * 3 + sd + i), R = r * shape(0) * k * w, c = add(h.p, mul(add(uu.map(x => x * cos(f) * R), vv, sin(f) * R * f0), e)), t = S.ray(add(c, h.n, .22), h.n.map(x => -x), 0, near), ok = t && hypot(...sub(t.p, c)) < .12 ? t : { ...h, p: c }; src.push(ok); return add(ok.p, mul(n0, e), r * up * (1 + .3 * sin(f * 2 + sd))); }));
    const B = (i, j) => src[i * (M + 1) + j]; this.grid([...rows, T9(0).map((p, j) => mix3(rows[2][j], p, .55))], 1, (i, j) => ({ h: [0, 0, 0, 0], c: [0, 0, 0, 0], src: B(min(2, i), j).src, w: i > 1 ? h.w : B(i, j).w, ao: [1, .92, .74, .4][i] }));
    const row = Array.from({ length: N + 1 }, (_, i) => T9(i)); this.grid(row, 1, (i, j) => { const t = i / N, l = look(t, (j % M) / M * TAU, len[i]); return { h: [l.type + .05 + .85 * clamp(l.gloss ?? .3), len[i], j / M, l.glow || 0], c: [...l.c, l.ring || 0], src: h.src, w: h.w, ao: mix(.4, 1, smooth(0, .16, t)) }; });
    return { h, e, root, cv, len: all, at: t => { cv.getPoint(clamp(t) ** .9, v); return add(root, mul(v.toArray(), e)); } };
  }
  /* thin skin between two spikes, both sides of it. to: how far up it reaches, sag: how deep the edge hangs */
  web(A, B, { to = .86, sag = .22, c, edge = [.05, .03, .025], glow = 0, R = 7, C = 6 }) {
    if (!A || !B) return; const Wt = (k => { const m = {}; for (const [h, w] of [[A.h, 1 - k], [B.h, k]]) for (const [i, v] of h.w) m[i] = (m[i] || 0) + v * w; const l = Object.entries(m).map(([i, v]) => [+i, v]).sort((a, b) => b[1] - a[1]).slice(0, 4), all = l.reduce((s, q) => s + q[1], 0); return l.map(q => [q[0], q[1] / all]); }), W = Array.from({ length: C + 1 }, (_, j) => Wt(j / C)), len = (A.len + B.len) / 2;
    const L = Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C + 1 }, (_, j) => { const k = j / C, v = i / R * to * (1 - sag * (4 * k * (1 - k)) ** .8), p = mix3(A.at(v), B.at(v), k); return i ? p : add(p, mul(A.h.n, A.e), -.03); }));
    for (const f of [1, -1]) this.grid(L, 0, (i, j) => { const v = i / R; return { h: [5.5, v * len * to, j / C, glow * v * .8], c: [...mix3(c, edge, smooth(.72, 1, v) * .75 + smooth(.25, 0, v) * .4), v], src: A.h.src, w: W[j], ao: mix(.55, 1, v) }; }, f);
  }
  done() { const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); F('position', this.P, 3); F('normal', this.N, 3); F('hn', this.H, 4); F('hc', this.C, 4); F('skinWeight', this.W, 4); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.J, 4)); this.S.extra.forEach((k, q) => F(k, this.X[q], this.S.g.attributes[k].itemSize)); g.setIndex(this.I); return g; }
}

/* ---------- looks: dark where it leaves the skin, worn and pale at the tip. hot: how much of the way the tip glows ---------- */
const horny = (root, body, tip, o = {}) => (hot = 0) => (t, a, s) => ({ type: 1, c: mix3(mix3(root, body, smooth(0, .34, t + .04 * sin(a * 3))), tip, smooth(o.from ?? .55, 1, t) * (o.k ?? .85)), gloss: .16 + .6 * smooth(.35, .95, t), ring: (o.ring ?? .7) * (1 - smooth(.5, .85, t)), glow: hot ? smooth(1 - hot, 1, t) : 0 });
const LOOK = {
  goliath: horny(hex(0x2c241d), hex(0x57493a), hex(0xb7a27c)), raptor: horny(hex(0x1c1511), hex(0x4a3320), hex(0xd8b67a), { ring: .4 }),
  hydra: horny(hex(0x17150f), hex(0x3a3324), hex(0xcdbb8e), { ring: .5 }), drake: horny(hex(0x1b1110), hex(0x43231b), hex(0xc99a68), { ring: .5 }) }, SKIN9 = { hydra: hex(0x7a3a1e), drake: hex(0x7a2c1c), raptor: hex(0x8a5a2a), goliath: hex(0x5b4a38) };
const two = f => { f(1); f(-1); }, plate = (t, w = .55) => (.70 + .30 * smooth(0, w, t)) * (1 - smooth(w, 1, t)) ** .62, blade = t => (.80 + .24 * sin(t * 2.6)) * (1 - t) ** .60;

/* ---------- what each age grows. a: 2 Prowler, 3 Stalker, 4 Dragon, 5 Elder, 6 .. 9 Elder II to V. Everything older stays and gets bigger ---------- */
const GROWS = {};
/* the tank: slabs, side spikes, towers of horn */
GROWS.goliath = (G, a) => {
  const k = LOOK.goliath, hot = a > 5 ? .22 + .05 * (a - 6) : 0;
  if (G.at(3)) two(q => [[.62, .60], [.44, 1], [.24, 1.08], [.04, .92], [-.16, .72], [-.38, .52]].forEach(([z, s], i) => { const L = (.26 + .035 * (a - 3)) * s; G.spike({ z, a: .42, q, L, r: L * .40, flat: .30, shape: t => plate(t), M: 8, N: 7, pts: [[0, 0, 0], [.12, .45, -.05], [.20, 1, -.22]], look: k(hot * .5), neck: 1.25 }); }));
  if (G.at(4)) two(q => [[.50, 1], [.30, .80], [.10, .60]].forEach(([z, s], i) => { const L = (.46 + .05 * (a - 4)) * s; G.spike({ z, a: 1.18, q, L, r: .060 * s + .012, flat: .8, pts: [[0, 0, 0], [.42, .04, -.02], [.80, .10, -.16], [1.0, .28, -.34]], look: k(hot), N: 10 }); }));
  if (G.at(5)) two(q => { const L = .98 + .03 * (a - 5); G.spike({ z: .46, a: .70, q, L, r: .092, M: 9, N: 16, pts: [[0, 0, 0], [.22, .26, -.06], [.46, .56, -.10], [.48, .88, -.02], [.34, 1.12, .12]], look: k(hot), neck: 1.4 }); });
};
GROWS.raptor = (G, a) => {
  const k = LOOK.raptor, hot = a > 5 ? .22 + .05 * (a - 6) : 0;
  if (G.at(3)) two(q => { [[0, 1], [1, .74], [2, .5]].forEach(([i, s]) => { const L = (.34 + .05 * (a - 3)) * s; G.spike({ from: [.60, .30 - i * .055, .30], way: [1, 0, 0], leg: 1, q, L, r: .040 * s + .008, flat: .34, shape: blade, pts: [[0, 0, 0], [.38, .06, -.10], [.78, .24, -.30], [1, .56, -.52]], look: k(hot), N: 9 }); });
    [[.86, .8], [.76, 1], [.66, 1], [.56, .8]].forEach(([z, s]) => { const L = (.24 + .04 * (a - 3)) * s; G.spike({ z, a: .55, q, L, r: .030 * s, flat: .4, shape: blade, pts: [[0, 0, 0], [.22, .34, -.18], [.52, .66, -.46], [.70, .92, -.90]], look: k(hot), N: 8, M: 6 }); }); });
  if (G.at(4)) two(q => { const L = .62 + .05 * (a - 4); G.spike({ z: .50, a: .85, q, L, r: .066, flat: .30, shape: blade, pts: [[0, 0, 0], [.32, .16, -.16], [.72, .40, -.36], [.98, .84, -.48]], look: k(hot), N: 13, M: 8 }); });
  if (G.at(5)) two(q => [[.34, 1], [.16, .92], [-.02, .80], [-.22, .64]].forEach(([z, s]) => { const L = (.46 + .03 * (a - 5)) * s; G.spike({ z, a: .55, q, L, r: .044 * s, flat: .32, shape: blade, pts: [[0, 0, 0], [.28, .34, -.22], [.66, .60, -.60], [.90, .84, -1.0]], look: k(hot), N: 9 }); }));
};
GROWS.hydra = (G, a) => {
  const k = LOOK.hydra, hot = a > 5 ? .22 + .05 * (a - 6) : 0;
  if (G.at(4)) two(q => { const S = [[.20, .80, .10], [.04, 1, -.12], [-.12, .92, -.36], [-.26, .66, -.62]].map(([z, s, b]) => { const L = (.62 + .05 * (a - 4)) * s; return G.spike({ z, a: 1.02, q, L, r: .030, pts: [[0, 0, 0], [.42, .24, b * .4], [.84, .34, b * .8], [1.06, .20, b * 1.1]], look: k(hot), N: 11, M: 6 }); }); if (G.k > .4) for (let i = 0; i < 3; i++) G.web(S[i], S[i + 1], { c: SKIN9.hydra, glow: hot ? .5 : 0 }); });
};
GROWS.drake = (G, a) => {
  const k = LOOK.drake, hot = a > 5 ? .22 + .05 * (a - 6) : 0;
  if (G.at(5)) two(q => [[.62, .62], [.54, 1], [.46, .72]].forEach(([z, s]) => { const L = (.46 + .03 * (a - 5)) * s; G.spike({ z, a: 1.05, q, L, r: .046 * s + .008, pts: [[0, 0, 0], [.42, .10, -.10], [.78, .34, -.20], [.92, .74, -.22]], look: k(hot), N: 10 }); }));
};
/* the Elder ages. Each breaks the outline somewhere else: II at the hips, III over the shoulders, IV all along the spine, V as a burning ring */
const LATE = (G, a, id) => {
  const k = LOOK[id], e = a - 6, hot = .22 + .05 * e, up = 1 + .04 * e, two9 = (l, f) => two(q => f(l.map(o => G.spike({ ...o, q, L: o.L * up })), q)), tank = id === 'goliath', runs = id === 'raptor', web = id === 'hydra' || id === 'drake';
  // II: great spurs on the hips, with skin between them on the hydra and the drake
  two9((tank ? [[-.08, 1.06, .0], [-.28, .90, -.30], [-.46, .64, -.6]] : runs ? [[-.06, .92, -.1], [-.26, .70, -.5]] : [[-.04, .72, .10], [-.17, .98, -.10], [-.30, .94, -.42], [-.43, .72, -.80]]).map(([z, L, b], i) => ({ z, a: web ? 1.25 : 1.05, L, r: web ? .034 : tank ? .094 * L : .078 * L, flat: tank ? .85 : runs ? .36 : .8, shape: runs ? blade : undefined, N: 12, M: web ? 6 : 8, look: k(hot),
    pts: web ? [[0, 0, 0], [.42, .10, b * .3], [.82, .04, b * .7], [1.05, -.16, b]] : tank ? [[0, 0, 0], [.40, .06, -.04 + b * .3], [.80, .26, -.10 + b * .6], [.96, .64, -.16 + b * .8]] : [[0, 0, 0], [.46, .02, -.20], [.88, .16, -.50], [1.02, .50, -.86]] })), S => { if (web) for (let i = 0; i < 3; i++) G.web(S[i], S[i + 1], { c: SKIN9[id], glow: .28, to: .92 }); });
  // III: a second pair of horns, longer than anything before
  if (a > 6) two9([tank ? { z: .56, a: .98, L: 1.10, r: .128, flat: .9, pts: [[0, 0, 0], [.42, .12, .02], [.82, .34, .10], [.96, .74, .26], [.88, 1.0, .40]] } : runs ? { z: .34, a: .50, L: 1.14, r: .092, flat: .38, shape: blade, pts: [[0, 0, 0], [.18, .36, -.10], [.46, .70, -.16], [.86, .94, -.06]] } : id === 'hydra' ? { z: .12, a: .85, L: 1.16, r: .104, flat: .85, pts: [[0, 0, 0], [.40, .22, -.08], [.74, .52, -.12], [.80, .88, -.04], [.62, 1.12, .10]] } : { z: .60, a: .55, L: 1.12, r: .100, flat: .8, pts: [[0, 0, 0], [.16, .24, .16], [.44, .42, .40], [.62, .56, .70], [.58, .62, 1.04]] }].map(o => ({ M: 9, N: 18, look: k(hot), neck: 1.4, ...o })), () => { });
  // IV: the whole back stands up in two rows that lean apart, down to the end of the tail. Slabs, blades, or a double sail on long spines
  if (a > 7) two(q => { let last = null; for (let i = 0, z = (tank ? .30 : .36) - (q > 0 ? 0 : web ? 0 : .06); z > -1.42; i++) { const s = .50 + .50 * sin(clamp((z + 1.5) / 1.9) * PI * .88), L = (tank ? .74 : runs ? .60 : id === 'hydra' ? .86 : .66) * s * up * mix(.86, 1.1, rnd(i * 3 + q)), S = G.spike({ z, a: .50, q, L, r: tank ? L * .26 + .01 : runs ? L * .12 + .012 : .016 + L * .034, flat: tank ? .42 : runs ? .42 : .9, shape: tank ? t => plate(t, .4) : runs ? blade : undefined, pts: id === 'hydra' ? [[0, 0, 0], [.34, .40, -.04], [.74, .66, -.20], [1.0, .70, -.44]] : web ? [[0, 0, 0], [.16, .50, -.04], [.42, .90, -.20], [.62, 1.04, -.44]] : [[0, 0, 0], [.20, .48, -.10], [.52, .92, -.34]], look: k(.12), N: 8, M: 6 }); if (web && last) G.web(last, S, { c: SKIN9[id], to: .86, sag: .30, glow: .25, R: 5, C: 4 }); last = S; z -= (tank ? .20 : web ? .20 : .16) * mix(.85, 1.15, rnd(i + q)); } });
  // V: a ring of dark horns round the shoulders that burn at the tips and along one seam, low in the middle so that the way ahead stays free
  if (a > 8) for (let i = 0; i < 8; i++) { const f = (i - 3.5) / 3.5 * 1.32, L = (.56 + .58 * sin(min(1, abs(f) / 1.1) * PI * .62)) * (i % 2 === (i < 4 ? 1 : 0) ? 1 : .84) * (runs ? .9 : id === 'hydra' ? 1.2 : 1.15), S = sin(f), C = cos(f), n = f < 0 ? -1 : 1; G.spike({ z: id === 'hydra' ? .0 : .16, a: f * .9, L, r: tank ? .112 : .082, flat: tank ? .5 : runs ? .4 : .75, face: [C, -S, 0], shape: t => (1 - t) ** (tank ? .55 : .66) * (1 + .12 * sin(t * 7)), pts: [[0, 0, 0], [S * .42 - n * C * .06, C * .42, -.16], [S * .80, C * .80, -.20], [S * .92 - n * .10, C * .92 + .12, .02 + .1 * rnd(i)]], N: 14, M: 8, neck: 1.35,
    look: (t, x, s) => { const l = k(0)(t * .55, x, s), seam = max(0, cos(x + sin(s * 26 + i) * .35)) ** 9; return { ...l, c: l.c.map(v => v * .6), gloss: .6, glow: min(1.3, seam * smooth(.02, .25, t) * 1.1 + 1.2 * smooth(.62, 1, t)) }; } }); }
};

/* how high a body of size 1 stands with all that, so that the film of an evolution can step back far enough (ages.py prints it as tall; the raptor and the drake rear up in it, so they get more) */
const TALL = { goliath: [.4, .7, .7, 1.05, 1.1, 2, 2.15, 2.3], raptor: [.5, 1.1, 1.35, 1.7, 2.05, 2.35, 2.4, 2.5], hydra: [.5, 1.2, 1.3, 1.45, 1.55, 1.7, 1.75, 2.15], drake: [.5, 1.1, 1.35, 1.65, 1.95, 2.25, 2.3, 2.45] };
export const tall = (id, age) => TALL[id] ? TALL[id][min(7, age)] : .4;
const pool = {}, look9 = new T.Color();
export function years(b, id, age, c, css, bud) { // b wears the body of this age already. c: the colour of its strongest family
  if (!GROWS[id] || !(age > 1 || bud) || !b.mesh.geometry.attributes.paint) return; const a = min(9, bud ? Math.max(age, ...Object.keys(bud)) : age), key = id + age + (bud ? JSON.stringify(bud) : ''); if (bud && !pool[key]) { const o = Object.keys(pool).filter(q => q.includes('{')); if (o.length > 11) { pool[o[0]].dispose(); delete pool[o[0]]; } } /* the small horns of the last twelve levels stay */ const g = pool[key] ||= (() => { const G = new Grow(b); G.now = age; G.bud = bud; GROWS[id](G, a); G.k = 1; if (a > 5) LATE(G, a, id); return G.n ? G.done() : 0; })(); if (!g) return; if (a > 5) b.u.hG.value.z = 1 + .25 * (a - 5); // old skin breaks open and glows, see hide.js
  const m = new T.SkinnedMesh(g, coat(b, c || look9.setRGB(...css), 'year9')); m.castShadow = m.receiveShadow = true; m.renderOrder = -2; /* drawn first: it covers the body and the ground behind it, which saves up to a millisecond */ m.boundingSphere = new T.Sphere(new T.Vector3(0, .6, 0), 3.4); b.in.add(m); m.bind(b.mesh.skeleton, new T.Matrix4()); b.limbs.push(m);
  // tips swing after the body: they lag when it turns, bob when it runs
  const sw = m.material.userData.sw.value; let x = 0, vx = 0, y9 = null; b.organs.push((t, o, dt) => { dt = min(.05, dt || 0); const y = b.g.rotation.y; let d = y9 === null ? 0 : y - y9; y9 = y; if (d > PI) d -= TAU; if (d < -PI) d += TAU; const want = clamp(dt ? d / dt * .05 : 0, -.22, .22) + (o.side || 0) * .05; vx += ((want - x) * 90 - vx * 9) * dt; x += vx * dt; const run = o.run9 || 0, mv = o.mv || 0, live = 1 - (o.dead || 0); sw.set(x, (sin(t * 1.3) * .010 + sin((b.phase || 0) * 2) * (.015 + .035 * run) * mv) * live, (sin(t * 1.1 + 1) * .008 - run * .05) * live, 1 + 7 * U.night.value); });
}
