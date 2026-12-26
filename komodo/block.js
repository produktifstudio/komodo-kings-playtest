// The block of ice round everything that is frozen: it climbs up the body from the feet, holds it in clear ice, cracks where it was hit, and flies apart along those cracks.
// One shape, made once: a rough-hewn hull with few broad facets, cut into cells. The same cells are the web of cracks on the clear block and the pieces that fly, so what you see cracking is what comes down.
// Two meshes: clear ice (every block twice, first its far side and then its near side, sorted from far to near) and the pieces. The graphics card does the moving. Who is frozen, and for how long, stays in play.js, powers.js and elements.js: frost.js says it here.
// Ice that is broken too early leaves a stump round the feet, as long as the animal is still frozen (cap: how high it reaches).
import * as T from 'three';
import { V, height, wet, clamp, mix, smooth, rnd } from './island.js';
import * as DS from './dust.js'; import * as A from './sound.js';
const { sin, cos, min, max, hypot: hyp, sqrt, PI, abs, acos, exp, floor } = Math, TAU = PI * 2, NB = 14, F = 32, KN = 46, LOW = 26, GR = 12.5; export const CAP = .30;
let E, fx, K, glass, bits, CELL = [], HP = [], nLow = 0, now = 0, RB = 1; const gd = new Float32Array(NB * 2 * F), pd = new Float32Array(NB * 3 * F);
/* the ground, or the water that lies on it */
export const land = (x, z) => height(x, z) + max(0, wet(x, z));

/* ---- the shape. Space: x and z from -1 to 1, y from 0 (ground) to 1. MT: what that means in metres for a body of middle proportions, so that the pieces are about as wide as high ---- */
const MT = [.55, 1.15, .85], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hyp(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, met = a => [a[0] * MT[0], a[1] * MT[1], a[2] * MT[2]];
/* cuts a polygon. Every corner knows what lies on the line that starts there: l < 100 another facet, l >= 100 another cell */
const clip = (g, n, d, l) => { const o = []; for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length], u = dot(n, a.p) - d, v = dot(n, b.p) - d; if (u <= 0) { o.push(a); if (v > 0) o.push({ p: lerp(a.p, b.p, u / (u - v)), l }); } else if (v <= 0) o.push({ p: lerp(a.p, b.p, u / (u - v)), l: a.l }); } return o; };
function shape() {
  let s = 4711; const R = () => (s = s * 16807 % 2147483647) / 2147483647, P = [];
  const side = (deg, up, d, y = 0) => { const a = deg * PI / 180, h = sqrt(1 - up * up); P.push([cos(a) * h, up, sin(a) * h, h * d + up * y]); }, top = (x, y, z, X, Y, Z) => { const n = unit([x, y, z]); P.push([...n, n[0] * X + n[1] * Y + n[2] * Z]); };
  for (const q of [[8, .02, .98], [52, -.10, 1.05], [97, .04, .97], [140, -.06, 1.10], [184, .07, 1], [228, 0, 1.08], [275, -.09, 1], [318, .05, 1.10], [30, .36, .98, .66], [75, .40, .97, .74], [118, .30, .99, .56], [165, .36, .97, .70], [212, .45, 1, .74], [250, .28, .97, .58], [345, .34, .96, .74]]) side(...q);
  for (const q of [[.16, 1, .05, 0, .965, 0], [-.62, .78, .12, -1, .72, 0], [.10, .80, -.58, 0, .70, -1], [-.25, .85, .50, -.2, .84, 1]]) top(...q); HP = P.slice(); P.push([0, -1, 0, 0]);
  const facets = P.map((q, i) => { const t = unit(cross(abs(q[1]) > .8 ? [1, 0, 0] : [0, 1, 0], q)), b = cross(q, t), c = [q[0] * q[3], q[1] * q[3], q[2] * q[3]]; let g = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => ({ p: [0, 1, 2].map(j => c[j] + t[j] * u + b[j] * v), l: -1 })); P.forEach((w, j) => { if (j !== i && g.length) g = clip(g, w, w[3], j); }); return g; }), floor9 = facets.pop();
  /* where the cells begin: spread evenly over the skin, but not too evenly, so that there are big and small ones */
  const tri = []; let all = 0; facets.forEach((g, i) => { for (let k = 1; k < g.length - 1; k++) { const a = g[0].p, b = g[k].p, c = g[k + 1].p; all += hyp(...cross(sub(met(b), met(a)), sub(met(c), met(a)))); tri.push([all, a, b, c]); } });
  const spot = () => { const u = R() * all, t = tri.find(q => q[0] >= u); let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } return lerp(lerp(t[1], t[2], a), lerp(t[1], t[3], a), a + b > 0 ? b / max(a, 1e-6) > 1 ? 1 : b / max(a, 1e-6) : 0); }, S = [];
  while (S.length < KN) { let best = null, q = -1; for (let i = 0; i < 14; i++) { const p = met(spot()); let d = 9; for (const o of S) d = min(d, hyp(...sub(p, o))); d *= .30 + R(); if (d > q) { q = d; best = p; } } S.push(best); }
  const cells = S.map((_, k) => ({ g: [], a: 0, k }));
  facets.forEach((g, i) => { if (g.length < 3) return; const m = g.map(q => ({ p: met(q.p), l: q.l })); /* the same facet in metres, or the walls would not stand between the cells */
    S.forEach((a, k) => { let w = m; S.forEach((b, j) => { if (j === k || w.length < 3) return; const n = sub(b, a), h = lerp(a, b, .5); w = clip(w, n, dot(n, h), 100 + j); }); if (w.length < 3) return; let ar = 0; for (let j = 1; j < w.length - 1; j++) ar += .5 * hyp(...cross(sub(w[j].p, w[0].p), sub(w[j + 1].p, w[0].p))); if (ar < 1e-5) return; cells[k].g.push({ i, w, ar, m }); cells[k].a += ar; }); });
  return { cells: cells.filter(c => c.a > .004).sort((a, b) => b.a - a.a), P, R, floor9 };
}
/* how far a point of a facet is from a set of its lines, in metres */
const far = (p, g, ok) => { let d = 9; for (let i = 0; i < g.length; i++) { if (!ok(g[i].l)) continue; const a = g[i].p, b = g[(i + 1) % g.length].p, e = sub(b, a), l = dot(e, e) || 1, t = clamp(dot(sub(p, a), e) / l), q = [a[0] + e[0] * t, a[1] + e[1] * t, a[2] + e[2] * t]; d = min(d, hyp(...sub(p, q))); } return d; };
const hash = v => { v = sin(v) * 43758.5453; return v - floor(v); };
function make() {
  const { cells, P, R, floor9 } = shape(), back = p => [p[0] / MT[0], p[1] / MT[1], p[2] / MT[2]], G = { p: [], n: [], c: [], f: [], k: [] }, B = { p: [], c: [], r: [], n: [], e: [] }, big = cells[0].a; RB = sqrt(big / PI) / Math.cbrt(MT[0] * MT[1] * MT[2]);
  const info = cells.map(c => { let w = 0; const mid = [0, 0, 0], nk = [0, 0, 0]; for (const g of c.g) { const n = P[g.i]; let m = [0, 0, 0]; for (const q of g.w) m = m.map((v, j) => v + q.p[j] / g.w.length); g.m9 = m; for (let j = 0; j < 3; j++) { mid[j] += m[j] * g.ar; nk[j] += n[j] / MT[j] * g.ar; } w += g.ar; }
    for (let j = 0; j < 3; j++) mid[j] /= w; const th = .40 + .24 * R(), axis = p => [0, mix(p[1], .5 * MT[1], .45), p[2] * .55], piv = lerp(mid, axis(mid), th * .5), r = [R(), R(), R(), R()]; r[3] = R(); /* the last one belongs to the piece on the block as well: it says which pieces stay when only the upper part breaks */
    const q = { mid, th, axis, piv, r, c: back(piv), m: clamp(sqrt(c.a / big)), n: unit(nk) }; CELL.push(q); return q; });
  /* first a soft shadow for every piece, so that it lies under all of them */
  info.forEach((q, id) => { for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) { B.p.push(x, y, id); B.c.push(...q.c, q.m); B.r.push(...q.r); B.n.push(...q.n); B.e.push(x, y, 3); } });
  cells.forEach((c, id) => {
    const { mid, th, axis, piv, r, c: u9, m: mass, n: n9 } = info[id], inn = p => { const q = lerp(p, axis(p), th); return lerp(q, lerp(mid, axis(mid), th), .34); };
    const add = (tris, e, h) => { tris.forEach((t, k) => { const a = met(back(t[0])), m = cross(sub(t[1], a), sub(t[2], a)), q = [0, 1, 2].map(j => (t[0][j] + t[1][j] + t[2][j]) / 3 - piv[j]), o = dot(m, q) < 0 ? [0, 2, 1] : [0, 1, 2]; for (const j of o) { const w = e[k][j]; B.p.push(...back(t[j])); B.c.push(...u9, mass); B.r.push(...r); B.n.push(...n9); B.e.push(w[0], w[1], w[2] + .9 * h); } }); };
    const wall = l => l >= 100 || l === P.length - 1;
    for (const g of c.g) { const W = g.w, n = P[g.i], L = W.length, d1 = p => far(p, g.m, l => l < P.length - 1), d2 = p => far(p, W, wall);
      const put = (q, k) => { G.p.push(...back(q)); G.n.push(n[0], n[1], n[2]); G.c.push(...u9, r[3]); G.f.push(d1(q), d2(q), 0, g.i / 20); G.k.push(k ? k.h : 0, k ? dot(sub(q, k.a), k.d) : 0, k ? k.l : 0); };
      for (let i = 0; i < L; i++) { const a = W[i].p, b = W[(i + 1) % L].p, h = lerp(a, b, .5), l = W[i].l, cut = !wall(l); let k = null;
        /* a line between two pieces: both know the same number for it, from where to where it runs, and on which side of it they are */
        if (l >= 100) { const j = l - 100, turn = dot(sub(a, b), [1.7, 3.1, 1]) > 0, p = turn ? b : a, q = turn ? a : b; k = { h: (c.k < j ? 1 : -1) * (.03 + .97 * hash(min(c.k, j) * 12.9898 + max(c.k, j) * 78.233 + 4.1)), a: p, d: unit(sub(q, p)), l: hyp(...sub(q, p)) }; }
        for (const t of cut ? [[g.m9, a, h], [g.m9, h, b]] : [[g.m9, a, b]]) { const o = dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), [n[0] / MT[0], n[1] / MT[1], n[2] / MT[2]]) < 0 ? [0, 2, 1] : [0, 1, 2]; for (const j of o) put(t[j], k); }
        const E0 = [.5, .5, 0], e0 = cut ? [.5, .5, 0] : [0, .5, 0], h9 = hash(id * 7.13 + g.i * 3.31 + i * 1.97); add([[g.m9, a, b]], [[E0, e0, e0]], h9); /* the skin */
        const ia = inn(a), ib = inn(b), im = lerp(inn(g.m9), axis(mid), .10 * (g.ar / c.a) * (r[0] - .2)); add([[im, ia, ib]], [[[.5, .5, 2], cut ? [.5, .5, 2] : [0, .5, 2], cut ? [.5, .5, 2] : [0, .5, 2]]], h9); /* its broken inner side */
        if (!cut) add([[a, b, ib], [a, ib, ia]], [[[0, 0, 1], [1, 0, 1], [1, 1, 1]], [[0, 0, 1], [1, 1, 1], [0, 1, 1]]], h9); /* the walls between the pieces */ } }
    if (id === LOW - 1) nLow = B.p.length / 3; });
  floor9.forEach((q, i) => { for (const p of [[0, 0, 0], floor9[(i + 1) % floor9.length].p, q.p]) { G.p.push(p[0], 0, p[2]); G.n.push(0, -1, 0); G.c.push(0, 0, 0, .5); G.f.push(9, 9, 0, .97); G.k.push(0, 0, 0); } }); /* the ground inside, blue ice as well */
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { G.p.push(x, y, 0); G.n.push(0, 0, 1); G.c.push(0, 0, 0, 0); G.f.push(0, 0, 5, 0); G.k.push(0, 0, 0); } /* one card for the flash when it bursts */
  return { G, B };
}

/* what one sees in clear ice, a tile made once. r: a net of cracks, coarse and fine. g: streaks, as in ice that froze in layers. b: curved cracks deep inside. a: bubbles */
function tile() {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 4242; const R = () => (s = s * 16807 % 2147483647) / 2147483647, sm = t => t * t * (3 - 2 * t);
  const soft = c => { const g = Float32Array.from({ length: c * c }, R), o = new Float32Array(n * n), I = [], K = []; for (let x = 0; x < n; x++) { const q = x * c / n; I.push(q | 0); K.push(sm(q - (q | 0))); } for (let y = 0, k = 0; y < n; y++) { const a = I[y] * c, b = (I[y] + 1) % c * c, v = K[y]; for (let x = 0; x < n; x++) { const i = I[x], j = (i + 1) % c, u = K[x]; o[k++] = (g[a + i] * (1 - u) + g[a + j] * u) * (1 - v) + (g[b + i] * (1 - u) + g[b + j] * u) * v; } } return o; };
  /* the same noise, longer one way, read at a place that may lie anywhere */
  const long = (c, r) => { const g = Float32Array.from({ length: c * r }, R); return (u, v) => { u = (u - floor(u)) * c; v = (v - floor(v)) * r; const i = u | 0, j = v | 0, p = sm(u - i), q = sm(v - j), a = j * c, b = (j + 1) % r * c, k = (i + 1) % c; return (g[a + i % c] * (1 - p) + g[a + k] * p) * (1 - q) + (g[b + i % c] * (1 - p) + g[b + k] * p) * q; }; }, L = [[3, 8], [6, 19], [13, 41], [30, 84]].map(q => long(...q));
  const A = soft(5), B = soft(5), C = soft(9), D = soft(18), Q = soft(37), Z = soft(74), P = soft(6), up = new Float32Array(n * n);
  /* cracks: the lines half way between two seeds, bent a little, fine ones between the coarse ones */
  const net = (c, k, w, m) => { const X = Float32Array.from({ length: c * c }, R), Y = Float32Array.from({ length: c * c }, R), F = Float32Array.from({ length: c * c }, R); for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) { const u = x / n * c + (A[o] - .5) * k, v = y / n * c + (B[o] - .5) * k, i = floor(u), j = floor(v); let a = 9, b = 9, ia = 0, ib = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const e = ((j + q + c) % c) * c + (i + p + c) % c, f = i + p + X[e] - u, g = j + q + Y[e] - v, l = f * f + g * g; if (l < a) { b = a; ib = ia; a = l; ia = e; } else if (l < b) { b = l; ib = e; } } const t = (F[ia] + F[ib]) % 1, l = (sqrt(b) - sqrt(a)) * n / c; /* some are strong, some are hardly there */ up[o] = max(up[o], max(0, 1 - l / (w * (.5 + t))) * m * (.12 + .88 * t * t)); } };
  net(6, 1.3, 2.3, 1); net(15, 2.2, 1.7, .62);
  for (let o = 0; o < n * n; o++) { const f = C[o] * .30 + D[o] * .30 + Q[o] * .24 + Z[o] * .16; d[o * 4] = clamp(up[o] * (.35 + 1.1 * P[o]) + (f - .42) * .55) * 255; const x = (o & 255) / n, y = (o >> 8) / n + x, u = x + (A[o] - .5) * .12 + (D[o] - .5) * .05, v = y + (B[o] - .5) * .15 + (C[o] - .5) * .07 + (Q[o] - .5) * .02, h = L[2](u, v), l = L[0](u, v) * .42 + L[1](u, v) * .30 + h * .17 + L[3](u, v) * .11 + (1 - abs(2 * h - 1)) * .05; d[o * 4 + 1] = clamp((l - .52) * 2.1 + .44 + (Z[o] - .5) * .16) * 255; }
  /* curved cracks deep inside: sharp on one side, fading into the clear ice on the other */
  for (let i = 0; i < 17; i++) { const cx = R() * n, cy = R() * n, r = (.05 + .19 * R() ** 1.4) * n, a0 = R() * TAU, wd = .5 + 1.1 * R(), l0 = (.010 + .040 * R()) * n, m = .45 + .55 * R(), sq = .5 + .5 * R(), tl = R() * PI, ct = cos(tl), st = sin(tl), e = r / sq + 2 | 0; for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) { const X = x * ct + y * st, Y = (y * ct - x * st) / sq, l = hyp(X, Y), g = r - l; if (g < -1.2) continue; let t = Math.atan2(Y, X) - a0; t -= TAU * Math.round(t / TAU); const f = 1 - abs(t) / wd; if (f <= 0) continue; const o = (((cy + y | 0) + n * 2) % n) * n + ((cx + x | 0) + n * 2) % n, v = sm(min(1, f * 1.6)) * m * (g < 0 ? 1 + g / 1.2 : exp(-g / l0) * (.70 + .5 * Q[o])); if (v * 255 > d[o * 4 + 2]) d[o * 4 + 2] = min(1, v) * 255; } }
  /* bubbles that rose one behind the other */
  for (let i = 0; i < 40; i++) { let x = R() * n, y = R() * n; for (let k = i < 9 ? 3 + R() * 7 : 1; k > 0; k--) { const r = .8 + 2.7 * R() ** 4, e = Math.ceil(r + 1.5); for (let q = -e; q <= e; q++) for (let p = -e; p <= e; p++) { const X = floor(x) + p, Y = floor(y) + q, l = hyp(X - x, Y - y) / r, o = ((Y + n * 4) % n) * n + (X + n * 4) % n, v = l < 1 ? .28 + .72 * l * l * l : max(0, 1 - (l - 1) * r); if (v * 255 > d[o * 4 + 3]) d[o * 4 + 3] = v * 255; } x += (R() - .5) * 11; y += 3 + 17 * R() ** 2; } }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---- what both meshes read. i0: middle on the ground, which way it looks. i1: half its width, height, half its length, a number of its own. i4.xy: how far it leans with every metre up
   clear ice: i2 how high it has grown (1 = to the top) + 10 for every hundredth of its height that a stump keeps, how far the cracks are, your own, 0 far side 1 near side 2 flash. i3 where it was hit, how much it shakes. i4.z how high it hangs over the ground, i4.w the gaps of the last moment. i5, i6 where a tail, a neck or a wing comes out, and how thick that is. i7.x how much the newest crack lights up, or how bright the flash is, i7.y 1 for a King
   pieces: i2 seconds since it burst, how fast, how big a piece is against its place in the wall, how long they lie. i3.xz how hard they are thrown and where to, i3.y where the lens was, i3.w only what is above (+) or below (-) this height. i4.zw how steep the ground is. i5 how high it hung, how far in the middle this lot begins, how much of the block the animal fills ---- */
const SHAPE = `attribute vec4 i0,i1,i2,i3,i4,i5,i6,i7;vec3 yaw9(vec3 v){float s=sin(i0.w),c=cos(i0.w);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}vec3 lay9(vec3 p){p*=i1.xyz;p.xz+=i4.xy*p.y;return p;}vec3 nor9(vec3 n){n/=i1.xyz;n.y-=dot(i4.xy,n.xz);return normalize(n);}
float foot9(float y){return 1.-smoothstep(0.,.55,y);}`; /* how much a height follows the slope: the foot of the walls all of it, the top nothing */
/* how far the cracks have come at a place: above 0 they are there */
const FRONT = 'float front9(vec3 p,vec3 h,float c,float M){return c*1.5-.10-distance(p,h)/(M*2.1);}';
const GV = K => `attribute vec3 n,k;attribute vec4 c,f;varying vec3 vP,vV,vO;varying vec4 vF;flat varying vec3 vC,vL;flat varying vec4 vN,vI,vJ,vH,vX,vY;${K.HEAD}${K.LIT}${K.LAND}${SHAPE}
void main(){float M=pow(i1.x*i1.y*i1.z,.3333),cap=floor(i2.x*.1)*.01;vI=vec4(i2.x-cap*1000.,i2.y,i1.w,i2.w);vJ=vec4(i2.z,M,i7.y,cap);vH=vec4(i3.xyz,atan(i3.x-i0.x,i3.z-i0.z));vL=vec3(k.x,k.z,i7.x);vX=i5;vY=i6;vN=vec4(0.,0.,1.,0.);vF=vec4(0.);vO=vec3(position.x,position.y*2.-1.,position.z);{float s=sin(i0.w),c=cos(i0.w);vec3 q=cameraPosition-i0.xyz;q=vec3(q.x*c-q.z*s,q.y,q.z*c+q.x*s);q.xz-=i4.xy*q.y;q/=i1.xyz;vC=vec3(q.x,q.y*2.-1.,q.z);}
if(i2.w>1.5||f.z>4.){if(i2.w<1.5||i2.w>2.5||f.z<4.){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 m=viewMatrix*vec4(i0.xyz,1.);float k=1.-min(.6,i1.z*1.5/max(-m.z,.1));m.xy+=position.xy*i1.x;m.xyz*=k;vP=i0.xyz;vV=m.xyz;vF=vec4(position.xy,0.,0.);lit9(vP);gl_Position=projectionMatrix*m;return;}
vec3 N=yaw9(nor9(n)),P=i0.xyz+yaw9(lay9(position)),B=i0.xyz+yaw9(lay9(c.xyz));if((dot(N,cameraPosition-P)>0.)!=(i2.w>.5)||cap>0.&&n.y>-.5&&c.y+(c.w-.5)*.26>cap){gl_Position=vec4(2.,2.,2.,1.);return;} /* a facet belongs to the near or to the far side as a whole */
P=mix(P,B,.06*i4.w)+N*.035*M*i4.w;P.xz+=vec2(sin(now*73.+i1.w*50.),sin(now*59.+i1.w*30.))*i3.w*position.y; /* it shakes as one piece. Only in the last moment do the pieces come loose, and then by more than a pixel */
if(n.y<-.5)P.y=gy(P.xz)+i4.z+.035;else P.y+=(gy(P.xz)-i0.y+i4.z-.06)*foot9(position.y);lit9(P);vP=P;vN=vec4(N,f.w);vF=vec4(f.xy,position.y,k.y);vec4 m=viewMatrix*vec4(P,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`;
const GF = K => `varying vec3 vP,vV,vO;varying vec4 vF;flat varying vec3 vC,vL;flat varying vec4 vN,vI,vJ,vH,vX,vY;uniform vec4 kAim,kFoe;uniform float snow;uniform sampler2D ice;${K.TAIL}${K.HOLE}${K.SIGN}${FRONT}
void ov(inout vec4 o,vec3 c,float a){a=clamp(a,0.,1.);o.rgb=o.rgb*(1.-a)+c*a;o.a+=a*(1.-o.a);}
float h9(float n){return fract(sin(n*91.3458)*47453.5453);}
/* a line of the width w (metres) at the distance e. pw: how wide a pixel is there. Thinner than a pixel it gets fainter, not thinner */
float ln(float e,float w,float pw){return (1.-smoothstep(w,w+pw*1.1,e))*clamp((w*2.+pw*.35)/pw,.0,1.);}
/* how much a number changes with every metre on the skin. a: how much from pixel to pixel, g: how far apart the pixels are */
float gm(vec2 a,vec3 g){return sqrt(max((g.z*a.x*a.x-2.*g.y*a.x*a.y+g.x*a.y*a.y)/max(g.x*g.z-g.y*g.y,1e-14),1e-4));}
float zg(float x){return abs(fract(x)-.5)*2.-.5;}float zs(float x){return fract(x)<.5?-2.:2.;} /* there and back in straight lines, and how steep that is */
void main(){float sd=vI.z,M=vJ.y,mine=vJ.x,cap=vJ.w;
if(vI.w>1.5){vec2 q=vF.xy;float u=vI.x,r=length(q),R=.22+.66*(1.-(1.-u)*(1.-u)*(1.-u)),n=texture2D(nz,vec2(atan(q.y,q.x)*.32,sd)).r,w=.034*(1.-u)+.010,g=smoothstep(w,.0,abs(r-R-(n-.5)*.045))*(1.-u)*step(r,1.)*(.35+1.3*n)*vI.y;
 float c=exp(-r*r*(7.+22.*u))*max(0.,1.-u*1.5),ry=texture2D(nz,vec2(atan(q.y,q.x)*1.3,sd+.4)).b,st=smoothstep(.030,.0,abs(q.y+q.x*.12))*exp(-q.x*q.x*4.)*max(0.,1.-u*1.6)+smoothstep(.50,.72,ry)*exp(-r*4.2)*smoothstep(.02,.16,r)*max(0.,1.-u*1.8)*.7;vec3 L=(vec3(.62,.95,1.10)*g*.95+vec3(.62,.92,1.10)*(c*1.5+st*1.1)*(1.-.45*vJ.x)*vL.z)*(1.-.6*calm);if(max(L.g,L.b)<.004)discard;gl_FragColor=vec4(L,min(max(L.g,L.b)*mix(.16,.9,nt),1.));return;}
vec3 Vw=normalize(vP-cameraPosition),N=normalize(vN.xyz);float near=vI.w;if(dot(N,Vw)>0.)N=-N;float nv=clamp(-dot(N,Vw),0.,1.),fr=pow(1.-nv,4.),s=dot(N,kSun);
vec3 T=normalize(vec3(N.z+.001,0.,-N.x+.002)),Bt=cross(N,T);float k9=.46/clamp(M,.40,1.3);vec2 ph=vec2(sd*7.3,sd*3.1)+vN.w*vec2(3.7,7.1),uv=vec2(dot(vP,T),dot(vP,Bt))*k9+ph;
/* distances on the skin in metres, whatever the block was stretched to */
vec3 px=dFdx(vP),py=dFdy(vP),g=vec3(dot(px,px),dot(px,py),dot(py,py));float pw=sqrt(max(g.x,g.z));vec2 dd=max(vF.xy,0.); /* at the rim of a small facet it comes out below 0, and exp() of that is a blue spark */
vec2 s1=vec2(dFdx(vF.x),dFdy(vF.x)),s2=vec2(dFdx(vF.y),dFdy(vF.y)),s3=vec2(dFdx(vF.w),dFdy(vF.w));float m1=max(gm(s1,g),.2),m2=max(gm(s2,g),.2),e1=dd.x/m1,e2=dd.y/m2,p1=max(length(s1)/m1,.0005),p2=max(length(s2)/m2,.0005); /* e: how far to the next edge and to the next line between two pieces. p: how wide a pixel is across it */
vec4 n1=texture2D(nz,uv),n2=texture2D(nz,uv*2.7+.4);
/* it climbs up in tongues, with a thick white edge */
vec2 rv=vec2(vP.x+vP.z*.6,vP.z-vP.x*.7)*k9;float rag=texture2D(nz,vec2(rv.x*1.3+sd,vP.y*k9*.5)).r*.5+texture2D(nz,vec2(rv.y*2.2,vP.y*k9*.8+sd)).b*.32+n2.r*.18,up=vI.x-vF.z-(rag-.5)*.62;if(up<0.)discard;float rim=vI.x<1.5?1.-smoothstep(.02,.13+.06*n2.b,up):0.;
/* in the evening the sun does not make the frost cream: what is warm in it comes through the ice from behind and along its edges */
float day=smoothstep(.10,.45,kSun.y);vec4 i1=texture2D(ice,uv*1.1);vec3 lt=cold(.05+.21*day)*(.90+.22*max(s,0.)),Lg=vec3(0.);vec4 o=vec4(0.);
/* the rind: streaks from deep blue to white where the ice is seen from the side, clear where one looks right through the middle. rr: how far the line of sight passes from the middle of the block, 1 at its outline. A King fills his block to the edges, so there it is thinner. win: the window in front of the animal, q9: how much may be drawn there, less when the whole block is small on the screen */
float rr=length(cross(normalize(vO-vC),vC)),g9=texture2D(ice,uv*vec2(1.5,2.1)+.13).g,g8=texture2D(ice,uv*3.9+.37).g,m9=g9*.62+g8*.38,ed=dd.x,z9=exp(-ed*13.),low=1.-smoothstep(-.02,.26,vF.z+(n1.r-.5)*.26),edge=smoothstep(.66,1.16,rr+(m9-.5)*.55),win=1.-smoothstep(.50,.92,rr),q9=mix(1.,.42,win)*mix(.55,1.,smoothstep(40.,150.,M/pw)),zone=clamp(edge+low*.26*smoothstep(.2,.8,rr)+z9*.24*q9,0.,1.)*(1.-.45*smoothstep(1.1,2.3,M)),t9=m9+i1.r*.34;
vec3 rind=mix(mix(vec3(.012,.170,.430),vec3(.050,.450,.860),smoothstep(.16,.42,t9)),mix(vec3(.280,.800,1.06),vec3(.90,1.08,1.15),smoothstep(.70,.95,t9)),smoothstep(.40,.72,t9));
float w1=(.0010+.0050*g8*g8)*clamp(M,.45,1.5),line=ln(e1,w1,p1)*(.35+.9*n1.b),sun9=pow(max(dot(Vw,kSun),0.),3.)*(1.-.6*nt),own=mine*snow;
if(near<.5){ /* the far side: how thick the ice is, and the light that comes through it. It is what stands behind the animal, so here is the most to see */
 float fl=step(.95,vN.w);vec3 c=mix(vec3(.004,.050,.180),vec3(.014,.190,.480),smoothstep(.22,.66,m9));c=mix(c,vec3(.10,.48,.82),smoothstep(.60,1.0,t9)*(.45+.40*edge)*(1.-.5*own));
 ov(o,c,mix(.84,mix(.28,.68,snow),mine)*(1.-.08*fl));ov(o,rind,edge*(.25+.45*t9)*(1.-.6*mine)*(1.-fl));ov(o,vec3(.36,.84,1.06),(i1.b*.40+i1.r*.45)*(1.-.6*mine)*mix(1.,.6,win));ov(o,vec3(.60,.96,1.10),line*mix(.62,.34,mine));
 Lg+=mix(vec3(.04,.32,.74),vec3(.50,.40,.36),(1.-day)*(1.-nt)*.55)*(sun9*(.75+.8*(1.-day)*(1.-nt))+.10+.05*nt)*(.4+m9)*(1.-.7*fl);}
else{ /* the near side: clear in the middle, bright at its edges. What lies inside is drawn on planes deeper than the skin, so it slides when you move */
 vec3 rf=refract(Vw,N,.76);rf/=max(-dot(rf,N),.42);vec3 q1=vP+rf*.10*M,q2=vP+rf*.34*M,q3=vP+rf*.66*M;vec2 u1=vec2(dot(q1,T),dot(q1,Bt))*k9+ph,u2=vec2(dot(q2,T),dot(q2,Bt))*k9+ph,u3=vec2(dot(q3,T),dot(q3,Bt))*k9+ph;
 vec4 a1=texture2D(ice,u1*.95+.21),a2=texture2D(ice,u2*.70+.57),a3=texture2D(ice,u3*.85+.11);float clear9=1.-.58*mine;
 ov(o,vec3(.020,.290,.690),mix(.07,.04,mine)*(1.-.6*win)+.18*fr);
 ov(o,vec3(.012,.210,.520),(1.-mine)*(1.-.6*nt)*max((mix(.11,.24,vJ.z)+.20*m9)*max(mix(.40,1.,smoothstep(40.,150.,M/pw)),vJ.z),ln(e1,mix(.013,.020,vJ.z)*M,p1)*mix(.48,.62,vJ.z))); /* a blue glass before it, and a dark seam under every edge. On a white animal white edges do not show, and it would stand before its ice. Less of it when the block is small on the screen, all of it for a King: his neck and his head are outside, and some are as pale as ice */
 ov(o,vec3(.30,.80,1.06),a3.b*mix(.26,.10,mine)*q9);ov(o,vec3(.55,.94,1.10),a2.b*mix(.38,.14,mine)*q9); /* old cracks deep in it */
 ov(o,vec3(.45,.90,1.08),a2.r*(.12+.40*zone)*clear9*q9);
 if(aa>.5)ov(o,vec3(.75,1.03,1.12),max(a3.a*.45,texture2D(ice,u2*1.75+.77).a*.6)*clamp(.0040/(pw*k9),0.,1.)*clear9*mix(1.,.7,win)); /* bubbles that rose one behind the other */
 ov(o,rind,zone*(.30+.70*t9)*clear9);Lg+=rind*zone*.14*clear9;ov(o,vec3(.72,1.02,1.12),a1.r*(.16+.52*zone)*clear9*q9);
 ov(o,vec3(.92,1.08,1.14),line*mix(.95,.55,mine)*mix(1.,.6,win));
 ov(o,vec3(.010,.170,.420),own*min(smoothstep(.62,1.02,rr)*.62+ln(e1,.030*M,p1)*.55+(1.-smoothstep(.06,.52,vF.z))*.36,.85));ov(o,vec3(.97,1.08,1.12),own*ln(e1,.011*M,p1)*smoothstep(.52,.74,vF.z)*.9); /* on snow your own ice needs a dark edge and a white rim along its top */
 /* what it mirrors: the sky, more of it the flatter you look at the facet. The sun flashes on whole facets */
 vec3 R=reflect(Vw,N),sk=mix(li*vec3(.30,.27,.22),skyCol(normalize(vec3(R.x,abs(R.y)+.02,R.z)),kSun),smoothstep(-.05,.10,R.y));float f9=(.014+.28*fr)*(1.-.5*mine);o.rgb*=1.-f9*.7;o.a+=f9*.7*(1.-o.a);Lg+=sk*f9*(1.-.5*nt)+mix(vec3(1.05,.70,.44),vec3(1.0,1.0,.92),day)*pow(max(dot(R,kSun),0.),16.)*(.06+.34*t9)*(1.-.7*nt)*(1.-.5*calm)*clear9;
 Lg+=li*vec3(.95,.55,.30)*(1.-day)*(1.-nt)*(fr*.34+line*.10+sun9*.10*zone)*clear9;
 float dusty=smoothstep(.50,.90,N.y)*smoothstep(.62,1.05,t9*.62+edge*.50+z9*.25);ov(o,vec3(.88,1.07,1.14),dusty*.75*clear9);
 /* a slow glint that wanders through it */
 float gx=dot(vP,vec3(.55,.62,.36))/M+sd*9.,gp=fract((gx-now*.55)*.20),gl9=smoothstep(.0,.05,gp)*smoothstep(.13,.05,gp);Lg+=vec3(.50,.86,1.02)*gl9*(.04+.55*line+.45*(a1.r+a2.b)*q9+.20*zone*t9)*(1.-.6*calm)*(1.-.5*mine);}
o.rgb*=1.-.46*own;Lg*=1.-.46*own; /* the light on snow makes even dark blue pale. Your own ice has to be darker than the snow behind it, only its cracks and its frost stay white */
/* where a tail or a neck comes out the wall is white and rough */
float ex=max(1.-distance(vP,vX.xyz)/max(vX.w,.001),1.-distance(vP,vY.xyz)/max(vY.w,.001)),fx9=smoothstep(-.42,.10,ex+(t9-.55)*1.3);if(fx9>0.)ov(o,mix(vec3(.34,.82,1.08),vec3(.97,1.08,1.13),smoothstep(.40,.72,t9)),fx9*(near<.5?.4:.80));
/* frost has settled on its foot, and leaves the signs on the ground free. Less of it before a small animal, or its legs are gone */
float sg9=sign9(vP.xz),foot=smoothstep(.0,.40,t9*.80+.06-vF.z*mix(6.2,4.6,smoothstep(.45,.85,M))+n1.r*.30)*smoothstep(-.1,.5,sg9)*step(vN.w,.95);ov(o,mix(vec3(.40,.86,1.08),vec3(.93,1.08,1.14),smoothstep(.30,.80,t9+.10*s)),foot*mix(near<.5?.5:.92,.45,mine)*mix(1.,.72,win));
/* a stump: the broken edge of the pieces that stayed */
if(cap>0.)ov(o,vec3(.95,1.08,1.13),ln(e2,.014*clamp(M,.5,1.6)*(.4+1.2*n2.b),p2)*smoothstep(cap*.45,cap*.85,vF.z+.10*(n1.r-.5)));
/* the cracks that will break it: a few long ones that run ahead from where it was hit, with side branches, and then the lines between the pieces, each as wide as it likes. A third of them stays dark until the last moment */
if(vI.y>0.){float c9=vI.y,M6=clamp(M,.5,1.6),d9=distance(vP,vH.xyz),fz=front9(vP,vH.xyz,c9,M)+(n1.r-.5)*.22,on=smoothstep(0.,.05,fz),hk=abs(vL.x),k=0.,dk=0.; /* they zigzag. How far a pixel is from the line and how wide it is across it (pz, p3) goes by the bent line: by the straight one it would fall apart into dots on a wall you see from its edge */
 if(hk>0.){float h2=h9(hk*13.7),x1=vF.w*4.3+hk*17.,x2=vF.w*11.+hk*31.,z2=1.-smoothstep(.2,.5,length(s3)*11.),am=.09*min(1.,vL.y*3.)*sin(3.1416*clamp(vF.w/max(vL.y,.01),0.,1.))*M,sg=vL.x>0.?1.:-1.;vec2 a=s2*sg/m2-s3*am*(2.58*zs(x1)+4.4*z2*zs(x2));
  float ge=max(gm(a,g),.3),pz=max(length(a)/ge,.0005),e=(e2*sg-(zg(x1)*.6+zg(x2)*.4*z2)*am)/ge,w=(.0012+.0053*c9*c9)*M6*mix(.12,3.,hk*hk)*smoothstep(0.,.50,fz)*(.55+.9*n2.b),l9=on*mix(smoothstep(.90,.97,c9),1.,step(.34,h2));w=max(w,pz*.75*mine*(.5+hk));k=ln(abs(e),w,pz)*l9;dk=ln(abs(e-w*1.5),w*.7,pz)*l9;}
 if(near>.5){vec3 q=vP-vH.xyz,Nh=vec3(sin(vH.w),0.,cos(vH.w)),Th=vec3(Nh.z,0.,-Nh.x);Th-=Nh*dot(N,Th);Nh=vec3(0.,1.,0.)-Nh*N.y;vec2 D=vec2(dot(q,Th),dot(q,Nh)),Dx=vec2(dot(px,Th),dot(px,Nh)),Dy=vec2(dot(py,Th),dot(py,Nh)); /* the wall unfolded: over its edges to the top and to the sides the cracks run on backwards */float far9=max(c9*1.5+mix(.10,-.03,mine),0.)*2.1*M;
  for(int i=0;i<4;i++){float fi=float(i),h=h9(sd*17.+fi*3.7),a=(fi+.15+.7*h)*1.5708+sd*6.28,re=far9*(.42+.75*h9(sd*5.+fi*9.1));vec2 d=vec2(cos(a),sin(a));float l=dot(D,d);if(l<0.||l>re)continue;
   vec2 a0=vec2(Dx.x*d.y-Dx.y*d.x,Dy.x*d.y-Dy.y*d.x),al=vec2(dot(Dx,d),dot(Dy,d));float u=l/M,x1=u*1.7+h*9.,x2=u*5.3+h*5.,z2=1.-smoothstep(.2,.5,length(al)*5.3/M),zu=smoothstep(0.,.35,u),y=D.x*d.y-D.y*d.x-(zg(x1)*.20+zg(x2)*.07*z2)*M*zu;vec2 b=a0-al*(.34*zs(x1)+.371*z2*zs(x2))*zu;
   float ge=max(gm(b,g),.1),p3=max(length(b)/ge,.0005),w=max((.0021+.0045*c9)*M6*(1.-l/re)*(.45+1.1*n2.b),p3*.9*mine),e=y/ge,ok=smoothstep(.12,.40,gm(a0,g))*smoothstep(.04,.17,nv);k=max(k,ln(abs(e),w,p3)*(1.-smoothstep(.85,1.,l/re))*ok);dk=max(dk,ln(abs(e-w*1.5),w*.7,p3)*(1.-l/re)*ok); /* ok: not on a facet that lies along the line, or all of it would be line, and not on one seen from its edge, where it would be a row of dots */
   float sb=.40*M,kb=floor(l/sb),x=l-kb*sb,hb=h9(fi*7.+kb*1.7+sd*5.),lb=sb*(.50+.48*hb),sb9=hb>.5?1.:-1.,y0=y-sb9*(x*(.7+.5*hb)+zg(x/M*7.+hb*7.)*.06*x);if(x<lb){b-=al*sb9*(.7+.5*hb);ge=max(gm(b,g),.1);k=max(k,ln(abs(y0)/ge,w*.62*(1.-x/lb),max(length(b)/ge,.0005))*smoothstep(0.,.1,re-l)*ok);}}}
 float halo=exp(-e2/(.040*M6))*on*(.04+.30*c9)*hk+exp(-d9/(.09*M6))*.5;
 ov(o,vec3(.62,.90,1.02),halo*(.4+.8*n2.r)*(near<.5?.4:1.));ov(o,vec3(.01,.13,.32),dk*.62);ov(o,vec3(.98,1.08,1.10),k*(near<.5?.5:1.));Lg+=vec3(.45,.86,1.05)*k*(.22+.70*(1.-smoothstep(.0,.30,fz))+1.6*vL.z*(1.-smoothstep(.0,.45,fz)))*(1.-.4*calm)*(near<.5?.4:1.);}
ov(o,vec3(.98,1.09,1.12),rim);Lg+=vec3(.30,.70,.95)*rim*.28;
/* it opens where it would stand between the lens and you, and close to the lens. The enemy you fight stays in it */
float op=smoothstep(.45,1.7,-vV.z);if(mine<.5)op=min(op,min(tube(kAim,vV),max(tube(kFoe,vV),.55)));op=mix(near<.5?.10:0.,1.,op)*mix(.45,1.,smoothstep(-.15,.35,sg9));
vec3 col=o.rgb*lt+Lg;float a=min(o.a+max(Lg.r,max(Lg.g,Lg.b))*.22,1.);col=haze(col/max(a,.02),vP)*a;gl_FragColor=vec4(col*op,a*op);}`;

const PV = K => `attribute vec4 c,r;attribute vec3 n,e;varying vec3 vP,vQ,vF;flat varying vec4 vI;uniform float aa;${K.HEAD}${K.LIT}${K.LAND}${K.SIGN}${SHAPE}
vec3 turn(vec3 v,vec3 a,float t){float s=sin(t),c=cos(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
/* the same opening as in hole(), but for a thing with a size: open as soon as its edge would come into it */
float tub9(vec4 A,vec3 p,float q){if(A.w<.01)return 1.;float t=clamp(dot(p,A.xyz)/max(dot(A.xyz,A.xyz),.01),0.,1.),r=max(A.w*1.8*mix(.25,1.,t),.001);return max(smoothstep(.55,1.,(length(p-A.xyz*t)-q)/r),smoothstep(.95,1.,t));}
/* how far the block reaches along a direction of the picture */
float ext9(vec3 a){return length(vec3(dot(a,yaw9(vec3(1.,0.,0.)))*i1.x,a.y*i1.y*.5,dot(a,yaw9(vec3(0.,0.,1.)))*i1.z));}
void main(){float M=pow(i1.x*i1.y*i1.z,.3333),sd=i1.w,m=c.w,S=i2.z,V=i2.y,kd=floor(e.z+.001),up9=c.y+(r.w-.5)*.26-abs(i3.w);
if(V<=0.||i3.w>0.&&up9<=0.||i3.w<0.&&up9>0.||kd>2.5&&aa<.5&&position.z>${LOW - 1}.5){gl_Position=vec4(2.,2.,2.,1.);return;}
vec4 q=fract(r+sd*vec4(1.,.7,.3,.9));float t=i2.x-.008-m*(.015+.045*q.x),T=max(t,0.),rp=${RB.toFixed(3)}*M*S*(.25+.75*m);vec2 gr=i4.zw;vec3 pl=lay9(c.xyz),p0=yaw9(pl*vec3(i5.y,1.,i5.y)),d=yaw9(lay9(position)-pl)*S,nk=yaw9(nor9(n));float ft=foot9(c.y);p0.y+=(dot(gr,p0.xz)-.06)*ft;d.y+=dot(gr,d.xz)*ft; /* here it stood in the wall, which follows the slope */
vec3 u=normalize(vec3(pl.x,(pl.y-.36*i1.y)*.75,pl.z*.75)+vec3(.001,.0,.0)),v=yaw9(u)*V*(1.3+1.9*q.y)*(1.45-.85*m);v.y+=V*(.9+1.7*q.z)*(1.3-.65*m);
/* the pieces that stood before the animal go to the sides and down, like a curtain */
vec2 dc=vec2(sin(i3.y),cos(i3.y)),rt=vec2(dc.y,-dc.x);float fr=smoothstep(-.15,.55,dot(p0.xz,dc)/max(length(p0.xz),.05));v.xz+=(rt*(dot(p0.xz,rt)>0.?1.:-1.)*V*(1.1+1.2*q.w)-dc*max(dot(v.xz,dc),0.)*.7)*fr;v.y*=1.-.6*fr;
v+=vec3(i3.x,.12*length(i3.xz),i3.z)*(.65+.7*q.w);
float hr=.13*min(i1.x,i1.z)*S,h0=p0.y+i5.x-dot(gr,p0.xz)-hr,vy=v.y-dot(gr,v.xz),tl=h0>0.?(vy+sqrt(max(vy*vy+${(2 * GR).toFixed(1)}*h0,0.)))/${GR.toFixed(1)}:.02,b=min((${GR.toFixed(1)}*tl-vy)*.26,1.5),tb=2.*b/${GR.toFixed(1)},te=tl+tb;
float t1=min(T,tl),t2=clamp(T-tl,0.,tb),t3=clamp(T-te,0.,.25);vec3 P=p0+v*t1;P.y-=${(GR / 2).toFixed(2)}*t1*t1;vec2 vh=v.xz*.42;P.xz+=vh*(t2+t3*(1.-t3*2.));
vec2 w9=i0.xz+P.xz;float g9=gy(w9);if(T>tl)P.y=g9-i0.y+hr+b*t2-${(GR / 2).toFixed(2)}*t2*t2;else P.y=max(P.y,g9-i0.y+hr*.6);
/* it lies, sinks and melts */
float lie=te+(.10+.38*m)*i2.w,ml=smoothstep(lie,lie+.34+.40*m,T);vec3 mv=(viewMatrix*vec4(i0.xyz+P,1.)).xyz,cv=(viewMatrix*vec4(i0.xyz+yaw9(lay9(vec3(0.,.5,0.))),1.)).xyz;
/* what still is between the lens and the animal is gone within a sixth of a second, and nothing covers a sign on the ground or you */
vec2 at9=(mv.xy/max(-mv.z,.1)-cv.xy/max(-cv.z,.1))*-cv.z,ex=vec2(ext9(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),ext9(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])))*i5.z+rp*.8;
float sc=(1.-ml)*smoothstep(.55,2.3,-mv.z)*min(tub9(kAim,mv,rp),tub9(kFoe,mv,rp))*(1.-(1.-smoothstep(1.,1.22,length(at9/ex)))*smoothstep(-.30,.10,(mv.z-cv.z)/M)*smoothstep(.02,.15,T))*mix(.3,1.,smoothstep(-.3,.2,sign9(w9)));if(sc<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
if(kd>2.5){vec3 W=vec3(w9.x+position.x*rp*1.5*sc,0.,w9.y+position.y*rp*1.5*sc);W.y=gy(W.xz)+.03;float hg=i0.y+P.y-g9-hr;lit9(W);vP=W;vF=vec3(position.xy,3.);vQ=vec3(0.);vI=vec4((1.-smoothstep(0.,.35+M*.6,hg))*(1.-ml),M,0.,m);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);return;}
/* it turns over while it flies and comes to lie flat on the slope */
vec3 up=normalize(vec3(-gr.x,1.,-gr.y)),ax=cross(nk,up);float al=length(ax);ax=al>.05?ax/al:vec3(1.,0.,0.);float fi=acos(clamp(dot(nk,up),-1.,1.))-3.14159*step(.62,q.z),tn=fi+6.28318*(floor(q.x*2.99)-1.)*step(m,.86),k=T<tl?.84*T/max(tl,.05):.84+.16*(1.-(1.-t2/max(tb,.01))*(1.-t2/max(tb,.01)));
d=turn(d,ax,tn*k);d=turn(d,up,(q.w-.5)*3.*min(T,te));d*=sc;if(T>te)d.y*=1.-.35*ml;P.y-=ml*hr*.8;
vec3 W=i0.xyz+P+d;lit9(i0.xyz+P);vP=W;vQ=lay9(position);vF=e;vI=vec4(fract(sd+r.x*7.),M*S,exp(-T*7.),m);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`;
const PF = K => `varying vec3 vP,vQ,vF;flat varying vec4 vI;uniform sampler2D ice;${K.TAIL}
void ov(inout vec4 o,vec3 c,float a){a=clamp(a,0.,1.);o.rgb=o.rgb*(1.-a)+c*a;o.a+=a*(1.-o.a);}
void main(){float kd=floor(vF.z+.001),hk=fract(vF.z+.001)*1.11;if(kd>2.5){float a=(1.-smoothstep(.10,1.,length(vF.xy)))*vI.x*.46;if(a<.004)discard;gl_FragColor=vec4(vec3(.004,.030,.060)*a,a);return;} /* the dark spot under it */
vec3 Vw=normalize(vP-cameraPosition),N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,Vw)>0.)N=-N;float s=dot(N,kSun),fr=pow(1.-clamp(-dot(N,Vw),0.,1.),3.),M=vI.y,sd=vI.x,k9=.62/clamp(M,.30,1.1),day=smoothstep(.10,.45,kSun.y);
vec3 ip=vP+refract(Vw,N,.76)*.16*M;vec3 q=vQ+(ip-vP)*.6;vec2 iq=vec2(q.x*.8+q.z*.6,q.y*.75+q.z*.35)*k9+sd*3.;vec4 n1=texture2D(nz,iq),n2=texture2D(nz,vec2(vQ.x*.7-vQ.z*.6,vQ.y+vQ.x*.3)*k9*2.6+sd),a1=texture2D(ice,iq*vec2(1.2,1.7)+.13),a2=texture2D(ice,iq*3.1+.37);
float wall=step(.5,kd)*step(kd,1.5),inn=step(1.5,kd),e=min(min(vF.x,1.-vF.x),min(vF.y,1.-vF.y)),t9=a1.g*.62+a2.g*.38,back=pow(max(dot(Vw,kSun),0.),3.)*(1.-.5*nt);
/* clear where it was the skin of the block, half clear inside, white and rough where it broke. You see its far sides through it, fainter */
float bk=gl_FrontFacing?1.:.6,fc=fract(hk*7.31)-.5;vec4 o=vec4(0.);vec3 deep=mix(vec3(.004,.095,.330),vec3(.030,.430,.930),smoothstep(.20,.74,t9+.20*s+fc*.34+(sd-.5)*.10)); /* fc: every facet a little darker or lighter than the next, or it looks like paper */
ov(o,deep,(mix(.60,.72,inn)+.20*fr)*bk);ov(o,vec3(.16,.70,1.06),smoothstep(.50,.86,t9)*mix(.36,.44,inn)*bk);ov(o,vec3(.62,1.0,1.12),(a1.r*.40+a2.b*.34*(1.-wall))*bk);
float rough=n2.b*.55+t9*.55+n1.b*.25;ov(o,mix(vec3(.36,.80,1.06),vec3(.92,1.08,1.14),smoothstep(.42,.84,rough)),(wall*(.26+.44*smoothstep(.45,.85,rough))+inn*smoothstep(.74,1.0,rough)*.40)*bk);
/* not every edge is white, and none is as wide as the next */
float fe=max(fwidth(e),1e-4),on=smoothstep(.30,.42,hk),w=(.006+.060*hk*hk*hk)*(.35+1.1*n2.b),l=(1.-smoothstep(w,w+fe*1.3+.010,e))*clamp(w*3./fe+.2,0.,1.)*on;ov(o,vec3(.95,1.10,1.15),l*(.4+.55*bk));
vec3 R=reflect(Vw,N),lt=cold(.05+(.22+.22*smoothstep(.2,.9,s))*day)*(.74+.72*smoothstep(-.15,.9,s))*(1.+(.40+.55*nt)*fc)*mix(vec3(1.),vec3(.34,.52,.68),nt),Lg=vec3(.14,.60,1.)*(.06+.015*nt)*o.a+vec3(.20,.62,1.)*nt*(l*.16+fr*.10)+vec3(.12,.60,1.)*back*.55*(1.-wall)+li*vec3(.90,.52,.28)*(1.-day)*(1.-nt)*(fr*.30+l*.12+back*.25)+vec3(.25,.74,1.05)*vI.z*(.26-.18*calm)*(.4+l+a1.r)*o.a;
Lg+=mix(li*vec3(.30,.27,.22),skyCol(normalize(vec3(R.x,abs(R.y)+.02,R.z)),kSun),smoothstep(-.05,.10,R.y))*(.03+.30*fr)*(1.-.5*nt)*bk;
Lg+=mix(vec3(1.05,.70,.44),vec3(1.05,1.0,.90),day)*(pow(max(dot(R,kSun),0.),12.)*.45+pow(max(dot(R,kSun),0.),60.)*1.6)*(1.-.55*nt)*(1.-.6*calm)*bk;
vec3 col=o.rgb*lt+Lg;float a=min(o.a+max(Lg.r,max(Lg.g,Lg.b))*.22,1.);col=haze(col/max(a,.02),vP)*a;gl_FragColor=vec4(col,a);}`;

export function init(e, f, hT, k) {
  if (!k) return; E = e; fx = f; K = k; K.U9 = { ...K.Q, ice: { value: tile() } }; const { G, B } = make(), geo = (o, names, d) => { const g = new T.InstancedBufferGeometry(); for (const [n, a, s] of names) g.setAttribute(n, new T.Float32BufferAttribute(o[a], s)); const b = new T.InstancedInterleavedBuffer(d, F, 1).setUsage(T.DynamicDrawUsage); for (let i = 0; i < 8; i++) g.setAttribute('i' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.instanceCount = 1; g.b9 = b; return g; };
  /* both are see-through. The water has the order 2: ice stands in front of it */
  const mesh = (g, vs, fs, z) => { const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: K.U9, vertexShader: vs, fragmentShader: fs, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ConstantAlphaFactor, blendDstAlpha: T.OneFactor, blendAlpha: 0 })); m.frustumCulled = false; m.visible = false; m.renderOrder = z; E.scene.add(m); return m; };
  gd.fill(0); pd.fill(0); gd[11] = 9; glass = mesh(geo(G, [['position', 'p', 3], ['n', 'n', 3], ['c', 'c', 4], ['f', 'f', 4], ['k', 'k', 3]], gd), GV(K), GF(K), 2.2);
  bits = mesh(geo(B, [['position', 'p', 3], ['c', 'c', 4], ['r', 'r', 4], ['n', 'n', 3], ['e', 'e', 3]], pd), PV(K), PF(K), 2.1);
}

/* ---- the blocks. on: 0 free, 1 it stands, 2 it flies apart. cap: 0 all of it, above 0 a stump that high (flying: what was above it), below 0 the stump itself flies ---- */
const O = Array.from({ length: NB }, () => ({ on: 0, b: null, x: 0, y: 0, z: 0, yaw: 0, by: 0, f: 1, hx: 1, H: 1, hz: 1, lx: 0, lz: 0, dx: 0, dz: 0, M: 1, s: 0, t0: 0, tf: 0, end: 0, grow: .3, cap: 0, lift: 0, hp: 0, hit: 0, ck: 0, c: 0, fl: 0, pa: 0, ph: .6, px: 0, py: 0, pz: 0, mist: 0, mine: 0, n: 0, full: 1, tb: 0, ring: 0, flash: 1, king: 0, V: 1, ps: 1, lots: 1, lie: 1, dir: 0, k: 0, kx: 0, kz: 0, gx: 0, gz: 0, d9: 0, qx: 0, qz: 0, v: 0, jolt: 0, still: 0, t9: 0, to: 0, T: new Float32Array(7), X: new Float32Array(16), N: new Float32Array(12), kb: new Float32Array(18) })), LIST = [], P9 = V(), PF9 = Array.from({ length: 40 }, () => ({ t: -1, x: 0, z: 0, s: 0 })); let pf = 0;
const FROST = [.60, .80, 1.05], MIST = [.52, .76, 1.02], FC = [0, 0, 0], MC = [0, 0, 0], DIMS = ['hx', 'H', 'hz', 'lx', 'lz', 'dx', 'dz'], calm = () => typeof document !== 'undefined' && !!document.body?.classList?.contains('steady');
/* powder takes the strength of the light and hardly any of its colour, or snow is pink in the evening */
const cool = () => { const l = DS.LI.value, y = l.x * .3 + l.y * .45 + l.z * .25; [l.x, l.y, l.z].forEach((v, i) => { const q = mix(1, y / max(v, .05), .85); FC[i] = FROST[i] * q; MC[i] = MIST[i] * q; }); };

/* points all over the skin, found once per model. all: what the ice holds, without tail and wings and without antlers. body: a King's trunk, his neck and head stay free. out: what looks out of the ice, one list for each (neck, left wing, right wing, tail). root: the bone it hangs on. key: the bones that say whether he has moved */
const seen = new WeakMap();
export function skin(j, g = j.geo) {
  if (!g?.attributes.skinIndex) return null; let l = seen.get(g); if (l) return l; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, at = g.attributes.position, nm = j.bones.map(q => q[0]), eye = j.eye?.[0], lizard = nm.includes('t1');
  const kind = nm.map(q => /^(tail|t\d+$)/.test(q) ? 4 : /^[wx]L$/.test(q) ? 2 : /^[wx]R$/.test(q) ? 3 : /^(head|jaw|neck)/.test(q) ? 1 : 0), all = [], body = [], head = [], out = [[], [], [], []];
  for (let i = 0; i < at.count; i += 2) { let q = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, q)) q = k; const b = si.getComponent(i, q), k = kind[b]; if (k > 1) { out[k - 1].push(i); continue; } if (!k) body.push(i); else out[0].push(i); if (k && eye && nm[b] !== 'neck' && (at.getY(i) > eye[1] + .25 || abs(at.getX(i)) > max(.27, 3 * eye[0]))) continue; all.push(i); if (k && nm[b] !== 'neck') head.push(i); }
  /* spread over the list, and the points that lie furthest out in fourteen directions, or the snout looks through the wall */
  const some = (a, n) => Array.from({ length: min(n, a.length) }, (_, i) => a[i * a.length / min(n, a.length) | 0]), ends = a => { const o = []; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) { let q = -1e9, w = -1; for (const i of a) { const d = at.getX(i) * x + at.getY(i) * y + at.getZ(i) * z; if (d > q) { q = d; w = i; } } if (w >= 0) o.push(w); } return o; };
  l = { all: Uint16Array.from([...new Set([...some(all, 150), ...ends(all), ...ends(head)])]), body: lizard ? Uint16Array.from([...new Set([...some(body, 120), ...ends(body)])]) : null, out: out.map(a => Uint16Array.from(some(a, 40))), root: [/^neck$/, /^wL$/, /^wR$/, /^(tail1?|t1)$/].map(q => nm.findIndex(n => q.test(n))), key: nm.map((q, i) => /^(head|neck|chest|belly|hip|pelvis)$/.test(q) ? i : -1).filter(i => i >= 0).slice(0, 6) };
  seen.set(g, l); return l;
}
/* the block has to hold the real body: its trunk, neck and head as they stand now, and a little more. Tails, wings and antlers look out. again: he moved, the same block takes a new measure */
const PT = new Float32Array(190 * 3), OT = new Float32Array(3), NECK = [0, 3, 1, 2], WING = [1, 2, 3]; /* the glass draws a white rim round the first two of them */
function at(o, b, m, k, A, n) { P9.fromBufferAttribute(m.geometry.attributes.position, k); m.applyBoneTransform(k, P9); P9.applyMatrix4(m.matrixWorld); const dx = P9.x - b.x, dz = P9.z - b.z, s = sin(o.by), c = cos(o.by); A[n] = dx * c - dz * s; A[n + 1] = P9.y - o.y - o.lift; A[n + 2] = dx * s + dz * c; return hyp(A[n], A[n + 1], A[n + 2]) < 40; }
function key(o, b, l, m, far) { let d = 0, i = 0; for (const k of l.key) { const e = m.skeleton.bones[k].matrixWorld.elements, x = e[12] - b.x, y = e[13] - o.y, z = e[14] - b.z; if (far) d = max(d, hyp(x - o.kb[i], y - o.kb[i + 1], z - o.kb[i + 2])); else { o.kb[i] = x; o.kb[i + 1] = y; o.kb[i + 2] = z; } i += 3; } return d; }
function fit(o, b, again) {
  const s = b.size || 1, r = (b.K?.r || .4), m = b.body?.mesh, l = m && b.body.j9 && skin(b.body.j9, m.geometry), sn = sin(o.by), cs = cos(o.by), man = b.K?.man || b.jaka || b.role === 'jaka', king = b.kind === 'king' && l?.body; o.king = king ? 1 : 0; let n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = -1e9, zt = 0, zn = 0; const box = i => { const x = PT[i], y = PT[i + 1], z = PT[i + 2]; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); y1 = max(y1, y); };
  if (l?.all.length) { b.body.g.updateMatrixWorld(true); for (const k of king || l.all) if (at(o, b, m, k, PT, n * 3)) { box(n * 3); n++; } key(o, b, l, m, 0); }
  else if (b.body?.g) { b.body.g.updateMatrixWorld(true); b.body.g.traverseVisible(q => { const u = q.isMesh && !q.isInstancedMesh && q.geometry; if (!u || n > 180 || q.material.transparent) return; if (!u.boundingBox) u.computeBoundingBox(); const e = u.boundingBox; for (let i = 0; i < 8; i++) { P9.set(i & 1 ? e.max.x : e.min.x, i & 2 ? e.max.y : e.min.y, i & 4 ? e.max.z : e.min.z).applyMatrix4(q.matrixWorld); const dx = P9.x - b.x, dz = P9.z - b.z, x = (dx * cs - dz * sn) * .92, y = (P9.y - o.y) * .92, z = (dx * sn + dz * cs) * .92; if (!(hyp(x, y, z) < 9 * s)) continue; PT[n * 3] = x; PT[n * 3 + 1] = y; PT[n * 3 + 2] = z; box(n * 3); n++; } }); }
  if (n < 9 || !(y1 > .02)) { n = 0; x0 = -r * .9; x1 = r * .9; z0 = -r; z1 = r; y1 = 1.1 * s; } for (let i = 0; i < n; i++) if (PT[i * 3 + 1] > y1 * .72) { zt += PT[i * 3 + 2]; zn++; }
  const e = man ? .10 * s : .05 * s, cx = (x0 + x1) / 2, zc = (z0 + z1) / 2, H0 = y1 + (man ? b.role === 'jaka' ? .17 : .12 : .09) * s, a0 = max((x1 - x0) / 2 + e, H0 * .27, (z1 - z0) * .16), c0 = max((z1 - z0) / 2 + e * 1.4, H0 * .27), lz = zn ? clamp((zt / zn - zc) / H0 * .5, -.30, .30) : 0, lx = (o.s - .5) * .12, D = o.T; let q = 1e9;
  /* the facets cut the corners off: it grows until nothing of him looks through. It may also stand the other way round, whichever fits closer */
  for (const f of again ? [o.f] : [1, -1]) { let a = a0, c = c0, h = H0; for (let k = 0; k < 7 && n; k++) { let g = 1, w = null; for (let i = 0; i < n; i++) { const y = max(0, PT[i * 3 + 1]), u = f * (PT[i * 3] - cx - lx * y) / a, v = y / h, t = f * (PT[i * 3 + 2] - zc - lz * y) / c; for (const p of HP) { const d = 1.03 * (p[0] * u + p[1] * v + p[2] * t) / p[3]; if (d > g) { g = d; w = p; } } } if (g < 1.012) break; g = min(g, 1.25); a *= g ** (w[0] * w[0] * 1.15); h *= g ** (w[1] * w[1] * 1.15); c *= g ** (w[2] * w[2] * 1.15); } const v = a * c * h * (n ? 1 : f > 0 === o.s > .5 ? 1 : 2); if (v < q) { q = v; D[0] = a; D[1] = h; D[2] = c; D[3] = lx * f; D[4] = lz * f; if (!again) o.f = f; } }
  D[5] = cx * cs + zc * sn; D[6] = zc * cs - cx * sn; o.yaw = o.by + (o.f < 0 ? PI : 0); o.tf = now; if (!again) { DIMS.forEach((k, i) => o[k] = D[i]); o.to = 0; } else o.to = 1; o.M = Math.cbrt(o.hx * o.H * o.hz);
  /* where he looks out of it: the place next to the root of his tail (neck, wing) that lies in the wall, how thick it is there, and which way that wall looks */
  o.X.fill(0); if (!l?.all.length) return; let z = 0; const deep = k => { if (!at(o, b, m, k, OT, 0)) return 9; const y = max(0, OT[1]), u = o.f * (OT[0] - cx - lx * y) / D[0], v = y / D[1], t = o.f * (OT[2] - zc - lz * y) / D[2]; let d = 0; for (const p of HP) d = max(d, (p[0] * u + p[1] * v + p[2] * t) / p[3]); return d; }, away = (x, y, t) => hyp(OT[0] - x, OT[1] - y, OT[2] - t);
  for (const i of king ? NECK : WING) {
    const w = l.out[i], e = m.skeleton.bones[l.root[i]]?.matrixWorld.elements; if (!w.length || !e) continue; const ex = e[12] - b.x, ez = e[14] - b.z, rx = ex * cs - ez * sn, ry = e[13] - o.y - o.lift, rz = ex * sn + ez * cs, R = (i ? .20 : .42) * s; let d1 = 0, q0 = 1e9, X = 0, Y = 0, Z = 0, c = 0, x = 0, y = 0, t = 0, r9 = 0;
    for (const k of w) { const d = deep(k); if (d > 8) continue; d1 = max(d1, d); if (abs(d - 1) < .20) { const h = away(rx, ry, rz); if (h < q0) { q0 = h; X = OT[0]; Y = OT[1]; Z = OT[2]; } } } if (d1 < 1.12 || q0 > 99) continue;
    for (const k of w) if (abs(deep(k) - 1) < .20 && away(X, Y, Z) < R) { x += OT[0]; y += OT[1]; t += OT[2]; c++; } x /= c; y /= c; t /= c; const al = hyp(x - rx, y - ry, t - rz) || 1, ax = (x - rx) / al, ay = (y - ry) / al, az = (t - rz) / al;
    for (const k of w) if (abs(deep(k) - 1) < .20 && away(X, Y, Z) < R) { const q = (OT[0] - x) * ax + (OT[1] - y) * ay + (OT[2] - t) * az; r9 = max(r9, away(x + ax * q, y + ay * q, t + az * q)); }
    const u = o.f * (x - cx - lx * y) / D[0], v = y / D[1], g = o.f * (t - zc - lz * y) / D[2]; let d = -1, h = HP[0]; for (const p of HP) { const q = (p[0] * u + p[1] * v + p[2] * g) / p[3]; if (q > d) { d = q; h = p; } }
    let nx = o.f * h[0] / D[0], nz = o.f * h[2] / D[2], ny = h[1] / D[1] - lx * nx - lz * nz; const to = nx * ax + ny * ay + nz * az, go = abs(to) > 1e-3 ? clamp((1 - d) * h[3] / to, -.25 * s, .25 * s) : 0, nl = hyp(nx, ny, nz) || 1; x += ax * go; y += ay * go; t += az * go;
    const p = z * 4, n9 = z++ * 3; o.X[p] = x * cs + t * sn; o.X[p + 1] = y; o.X[p + 2] = t * cs - x * sn; o.X[p + 3] = clamp(r9 * 1.05, .045 * s, .34 * s); o.N[n9] = (nx * cs + nz * sn) / nl; o.N[n9 + 1] = ny / nl; o.N[n9 + 2] = (nz * cs - nx * sn) / nl;
  }
}
/* the wall of a block in a direction (of the world) at a height from 0 to 1: how far it is from the middle */
export const wall = (o, a, h) => { const u = sin(a - o.yaw) / o.hx, v = cos(a - o.yaw) / o.hz; let r = 9; for (const p of HP) { const d = p[0] * u + p[2] * v; if (d > 1e-4) r = min(r, (p[3] - p[1] * h) / d); } return r; };
/* how far a place beside the wall has to go back, against (nx, ny, nz), until it lies on it. 9: there is no wall behind it */
export function back(o, x, y, z, nx, ny, nz) { const D = o.T, s = sin(o.yaw), c = cos(o.yaw), X = x - o.x - D[5], Y = y - o.y - o.lift, Z = z - o.z - D[6], u = (X * c - Z * s - D[3] * Y) / D[0], v = Y / D[1], t = (X * s + Z * c - D[4] * Y) / D[2], a = (nx * c - nz * s - D[3] * ny) / D[0], b = ny / D[1], e = (nx * s + nz * c - D[4] * ny) / D[2]; let r = 0; for (const p of HP) { const d = p[0] * u + p[1] * v + p[2] * t - p[3], g = p[0] * a + p[1] * b + p[2] * e; if (d > 0) r = max(r, g > .05 ? d / g : 9); } return r; }
/* where the cracks start: on the wall, in the direction pa at the height ph */
const seat = o => { const r = wall(o, o.pa, o.ph), h = o.ph * o.H, s = sin(o.yaw), c = cos(o.yaw); o.px = o.dx + sin(o.pa) * r + (o.lx * c + o.lz * s) * h; o.py = h; o.pz = o.dz + cos(o.pa) * r + (o.lz * c - o.lx * s) * h; };

/* ice that never breaks, for the animals that stand frozen on the island (tales.js). It is there as long as somebody asks for it in every step */
export function keep(b) { const o = hold(b, 9); if (!o) return; if (!o.still) { o.still = 1; o.grow = .01; o.mist = rnd(1); } o.end = now + 9; o.t9 = now; }
/* a whole herd that comes free at once makes one sound and one ring, not twelve. Those that follow within a third of a second flash only weakly: never more than three bright flashes a second */
let heard = -1, loud = 0, ring = -1; const quiet = v => (abs(now - heard) > .09 || v > loud + .25) && (heard = now, loud = v, true);
const slot = b => { for (const o of O) if (o.on === 1 && o.b === b) return o; }, room = () => O.find(q => !q.on) || O.filter(q => q.on === 2).sort((a, c) => c.tb - a.tb).pop(), PL = { x: 0, z: 0 };
/* somebody is frozen for t seconds. Called again the same block stands longer. mine: your own, clear enough to see yourself in it. cap: only a stump round the feet */
export function hold(b, t, mine = 0, cap = 0) {
  if (!E) return; let o = slot(b); if (o && (cap || !o.cap)) { if (now + t > o.end + .2) o.c = min(o.c, o.hit); /* frozen anew: its cracks close */ o.end = max(o.end, now + t); return o; } if (o) { o.on = 0; o.b = null; } /* the stump becomes a whole block again */
  o = room(); if (!o) return null; o.on = 1; o.b = b; o.s = Math.random(); o.by = b.yaw || 0; o.x = b.x; o.z = b.z; o.y = land(b.x, b.z); o.lift = 0; o.cap = cap; fit(o, b); o.mine = mine; o.t0 = now; o.end = now + t; o.grow = min(.32 + .06 * o.M, t * .45); o.hp = b.hp || 0; o.ck = o.c = o.hit = o.mist = o.k = o.jolt = o.still = o.fl = o.n = o.v = 0; o.full = max(t, .3); const g = b.body?.g?.position; o.qx = g ? g.x : b.x; o.qz = g ? g.z : b.z;
  const c = E.cam.position; o.pa = Math.atan2(c.x - o.x - o.dx, c.z - o.z - o.dz) + (mine ? rnd(-.25, .25) : rnd(-.7, .7)); o.ph = mine ? rnd(.58, .70) : rnd(.45, .75); seat(o); cool();
  if (!cap) for (let i = E.high ? 5 : 2; i > 0; i--) { const a = rnd(TAU); DS.put(o.x + o.dx + sin(a) * o.hx, o.y + .15 * o.H, o.z + o.dz + cos(a) * o.hz, sin(a) * .7, .5 * o.H, cos(a) * .7, FC, .55 * o.M + .15, rnd(.4, .7), DS.DUST, o.y, 1.6, -.6); } return o;
}
/* where a piece comes down: the same sums as in the shader */
function fall(o, c) {
  const m = c.m, f = (v, k) => { v += o.s * k; return v - floor(v); }, q0 = f(c.r[0], 1), q1 = f(c.r[1], .7), q2 = f(c.r[2], .3), q3 = f(c.r[3], .9), sn = sin(o.yaw), cs = cos(o.yaw), ds = sin(o.dir), dc = cos(o.dir), ly = c.c[1] * o.H, lx = c.c[0] * o.hx + o.lx * ly, lz = c.c[2] * o.hz + o.lz * ly, X = lx * cs + lz * sn, Z = lz * cs - lx * sn, uy = (ly - .36 * o.H) * .75, sp = o.V * (1.3 + 1.9 * q1) * (1.45 - .85 * m) / (hyp(lx, uy, lz * .75) || 1), fr = smooth(-.15, .55, (X * ds + Z * dc) / max(hyp(X, Z), .05)), to = X * dc - Z * ds, sd = (to > 0 ? 1 : -1) * o.V * (1.1 + 1.2 * q3) * fr, kk = o.k * (.65 + .7 * q3);
  let vx = (lx * cs + lz * .75 * sn) * sp, vz = (lz * .75 * cs - lx * sn) * sp; const cam = max(vx * ds + vz * dc, 0) * .7 * fr; vx += dc * sd - ds * cam + o.kx * kk; vz += -ds * sd - dc * cam + o.kz * kk; const vy = (uy * sp + o.V * (.9 + 1.7 * q2) * (1.3 - .65 * m)) * (1 - .6 * fr) + .12 * kk - o.gx * vx - o.gz * vz, h0 = max(0, ly + o.lift - .13 * min(o.hx, o.hz) * o.ps), tl = h0 > 0 ? (vy + sqrt(max(0, vy * vy + 2 * GR * h0))) / GR : 0;
  if (tl < .12 || fr > .5 && abs(to + (vx * dc - vz * ds) * tl) < o.M * .8) return; const p = PF9[pf = (pf + 1) % PF9.length]; p.t = now + tl + .008 + m * (.015 + .045 * q0); p.x = o.x + o.dx + X + vx * tl; p.z = o.z + o.dz + Z + vz * tl; p.s = (.22 + .34 * o.M * o.ps) * (.6 + .6 * m); /* what falls before the animal is gone before it lands */
}
/* it bursts now. kick: where the blow came from, the pieces fly away from there, and there are more of them. If the animal is still frozen the ice round its feet stays, and it says true. all: nothing stays */
export function burst(b, kick, all) {
  let o = slot(b); if (!o) return; const alive = !b.dead && b.state !== 'gone' && !(b.hp <= 0), stay = !all && alive && !o.mine && !o.still && b.frozen > .02; if (o.cap && stay) return true;
  const H = E.high ? 1 : .5, cm = calm(), x = o.x + o.dx, z = o.z + o.dz, y = o.y + o.lift, M = o.M, big = b.kind === 'king' || b.K?.rex || M > 1.25 ? 1 : 0, half = clamp((now - o.t0) / max(o.grow, .05)), e = max(.5, (o.hx + o.hz) * .5), was = o.cap; cool();
  if (half < .35) { o.on = 0; o.b = null; K.chips(x, y + .2, z, 6, 1.6, 2, .05); return; } /* it had not closed yet */
  if (stay && b.frozen > .30) { const q = room(); o.cap = CAP; o.hit = max(o.hit, .5); o.full = max(.3, o.end - now); if (q) { for (const k in o) if (typeof o[k] === 'number') q[k] = o[k]; q.on = 1; o = q; } else return true; } /* two of them from now on: the stump, and what flies */
  const left = o.b !== b; o.on = 2; o.b = null; o.tb = now; const g9 = now - ring; o.ring = g9 > .34 || g9 < 0 ? 1 : 0; o.flash = o.ring || g9 < .05 ? 1 : .25; if (o.ring) ring = now; o.cap = left ? CAP : -was; o.V = clamp(.70 + .62 * M, .55, 2.0) * (cm ? .75 : 1) * (was ? .7 : 1); o.gx = (height(x + e, z) - height(x - e, z)) / (2 * e); o.gz = (height(x, z + e) - height(x, z - e)) / (2 * e); o.k = 0; o.lie = o.mine ? .45 : 1; o.dir = Math.atan2(E.cam.position.x - x, E.cam.position.z - z);
  /* no piece is much larger than half a metre: a big block breaks into two or three times as many */
  o.ps = clamp(.68 / M, .28, 1); o.lots = E.high ? min(3, (M > 1.5 ? 3 : M > .95 ? 2 : 1) + (kick && M <= 1.5 ? 1 : 0)) : M > 1.3 ? 2 : 1; if (was) o.lots = 1;
  if (kick) { const a = x - kick.x, c = z - kick.z, l = hyp(a, c) || 1; o.kx = a / l; o.kz = c / l; o.k = 4 + 1.7 * M; }
  const top = left ? CAP + .10 : 0, end = was || 1, ht = q => y + o.H * (top + (end - top) * q);
  fx.flash(x, ht(.8) + .4, z, [.16, .46, 1], (5 + 9 * M) * o.flash * (cm ? .5 : 1) * (1 - .45 * K.Q.nt.value) * (was ? .4 : 1), .22); const v9 = clamp(.45 + .35 * M, .4, 1) * clamp(1.3 - hyp(x - E.cam.position.x, z - E.cam.position.z) / 34) * (was ? .5 : 1); if (!kick && v9 > .08 && quiet(v9)) { A.shatter(v9); if (M > .55 && v9 > .35) A.crack(big ? 0 : 1); } /* the trick has its own sound */
  for (let i = 0; i < 3; i++) K.chips(x, ht(.25 + .3 * i), z, (3 + 5 * M * (kick ? 2 : 1)) * (was ? .5 : 1) | 0, (2.6 + 2.2 * M) * (o.mine ? .8 : 1), 2.2 + 1.3 * M, .030 + .030 * min(M, 1.3), .8 + .2 * M, o.kx * o.k * .8, o.kz * o.k * .8);
  /* powder, but not between the lens and the animal */
  for (let i = (5 + 4 * min(M, 1.4)) * H * (was ? .5 : 1) | 0; i > 0; i--) { const a = o.dir + PI + rnd(-1.65, 1.65), v = rnd(.6, 1.6) * (1 + M), h = rnd(.1, .8), r = wall(o, a, h) * .75, lo = h < .4, X = x + sin(a) * r, Z = z + cos(a) * r, g = land(X, Z); DS.put(X, max(ht(h), g + .1), Z, sin(a) * v + o.kx * o.k * .5, rnd(-.1, .9), cos(a) * v + o.kz * o.k * .5, lo ? FC : MC, (.14 + .48 * min(M, 1.3)) * rnd(.8, 1.3), rnd(.35, .70), lo ? DS.DUST : DS.MIST, lo ? g : -999, 1.8, -.4); }
  for (let i = 0, n = E.high ? 9 : 4; i < n; i++) { const c = CELL[i * (E.high ? 2 : 3) % CELL.length], u = c.c[1] + (c.r[3] - .5) * .26; if (o.cap > 0 ? u > o.cap : o.cap < 0 ? u <= -o.cap : 1) fall(o, c); }
  return left;
}
/* your own ice. left: seconds until it lets you go, 0 when you are free */
const ME = { x: 0, z: 0, size: 1, yaw: 0, body: null, K: { r: .5 }, frozen: 0, t9: 0, up: 0 };
export function own(me, body, left) {
  if (!E) return; PL.x = me.pos.x; PL.z = me.pos.z; let o = slot(ME); if (!(left > 0) || !(me.hp > 0)) { if (o) burst(ME); ME.frozen = 0; return; } /* gives back the block as long as there is one */
  const hit = o && ME.frozen - left > .12; ME.x = me.pos.x; ME.z = me.pos.z; ME.size = me.size; ME.yaw = me.yaw; ME.body = body; ME.frozen = left; ME.t9 = now; ME.up = max(0, me.pos.y - land(ME.x, ME.z)); if (!o) return ME.up < .45 ? hold(ME, left, 1) : undefined; /* in the air there is nothing it could stand on */
  o.full = max(o.full, left); if (hit) { o.jolt = o.fl = 1; o.n++; const h = rnd(.4, .9), a = o.pa + rnd(-.8, .8), r = wall(o, a, h); K.chips(o.x + o.dx + sin(a) * r, o.y + o.H * h, o.z + o.dz + cos(a) * r, E.high ? 7 : 3, 2.2, 1.8, .035 + .015 * o.M, .7, sin(a) * 1.8, cos(a) * 1.8); }
  return o;
}
/* the rime on a body: strong when the cold takes it, light in the block, or nobody could say who stands in there. v: the colour that is laid over the body. It gives back how much of it */
export const tint = (b, v) => { const o = E && slot(b === 'me' ? ME : b), w = o ? o.cap ? .20 : mix(.50, .26, clamp((now - o.t0) / .35)) : b.rime9 === null ? .17 : .32; v?.set(.62, .86, 1.05, w); return w; };

function put(d, n, o) { const p = n * F; d[p] = o.x + o.dx; d[p + 1] = o.y + o.lift; d[p + 2] = o.z + o.dz; d[p + 3] = o.yaw; d[p + 4] = o.hx; d[p + 5] = o.H; d[p + 6] = o.hz; d[p + 7] = o.s; d[p + 16] = o.lx; d[p + 17] = o.lz; return p; }
let was = 0; const farst = (a, b) => b.d9 - a.d9;
/* once per picture, from frost.js */
export function step(dt, t) {
  if (!E) return; now = t; let n = 0, q = 0; LIST.length = 0; const cam = E.cam.position; for (const o of O) if (o.on) { LIST.push(o); o.d9 = hyp(o.x + o.dx - cam.x, o.z + o.dz - cam.z); } if (!LIST.length && !was) return 0; if (LIST.length > 1) LIST.sort(farst); const cm = calm();
  for (const o of LIST) { if (o.still && now - o.t9 > .3) { o.on = 0; continue; } if (o.mine && o.on === 1 && now - ME.t9 > .3) { burst(ME); if (o.on !== 2) continue; } /* nobody speaks of it any more: you died in it */
    const u = now - (o.on === 1 ? o.t0 : o.tb);
    if (o.on === 1) {
      const b = o.b, m = b.body?.mesh, left = b.frozen > 0 ? b.frozen : o.end - now, full = max(.3, o.end - o.t0), T9 = min(.75, full * .42), g = b.body?.g?.position || b, dx = g.x - o.qx, dz = g.z - o.qz; if (dx || dz) { o.x += dx; o.z += dz; o.y = land(o.x, o.z); } o.v = mix(o.v, hyp(dx, dz) / max(dt, .001), .5); o.qx = g.x; o.qz = g.z; /* it stands where the body is drawn, on the ground that is there */
      if (o.mine) o.lift = mix(o.lift, ME.up > .15 ? ME.up : 0, min(1, dt * 22));
      /* he still moved after it had taken his measure: it takes it again */
      if (!o.still && u > .02 && now - o.tf > .06 && o.c < .5 && m && b.body.j9) { const l = skin(b.body.j9, m.geometry); if (l && key(o, b, l, m, 1) > (u < o.grow + .3 ? .10 : .22) * (b.size || 1)) { b.yaw !== undefined && (o.by = b.yaw); fit(o, b, 1); } }
      if (o.to) { const k = min(1, dt * 14); let far = 0; for (let i = 0; i < 7; i++) { const d = o.T[i] - o[DIMS[i]]; far = max(far, abs(d)); o[DIMS[i]] += d * k; } o.M = Math.cbrt(o.hx * o.H * o.hz); seat(o); if (far < .004) o.to = 0; }
      if (!o.mine && b.hp < o.hp - .5) { o.hit = min(.5, o.hit + .16); o.fl = 1; if (o.ck < .06) { const h = b.body?.u?.hitP?.value, a = h?.w > 0 ? h : PL; if (hyp(a.x - o.x, a.z - o.z) < 9) { o.pa = Math.atan2(a.x - o.x - o.dx, a.z - o.z - o.dz); o.ph = h?.w > 0 ? clamp((h.y - o.y) / o.H, .15, .85) : rnd(.45, .65); seat(o); } } } o.hp = b.hp || 0; /* every bite leaves its cracks, and they start where the teeth were */
      const c = o.mine ? clamp(.12 + .36 * (1 - left / o.full) + .03 * o.n + .6 * clamp(1 - left / .3)) : max(o.hit, left < T9 ? .30 + .70 * (1 - left / T9) : 0); if (c > o.c + .001) { if (!o.mine && o.c < .3 && c >= .3 && o.d9 < 22 && quiet(.5)) A.crack(1); o.c = c; } o.ck += (o.c - o.ck) * min(1, dt * 18);
      o.jolt = max(0, o.jolt - dt * 6); o.fl = max(0, o.fl - dt * 9); const G = u / o.grow, lv = G >= 1.5 ? 9 : 1.40 * min(1, G) ** .85 + max(0, G - 1) * .9, tr = (o.ck > .3 ? .003 + .008 * o.ck : 0) * min(1.5, o.M + .3) * (cm ? .4 : 1) * (1 + 2.5 * o.jolt), gap = left < .08 ? 1 - max(0, left) / .08 : 0;
      for (let i = 0; i < 2; i++) { const p = put(gd, n++, o); gd[p + 8] = lv + 10 * Math.round(o.cap * 100); gd[p + 9] = o.ck; gd[p + 10] = o.mine; gd[p + 11] = i; gd[p + 12] = o.x + o.px; gd[p + 13] = o.y + o.lift + o.py; gd[p + 14] = o.z + o.pz; gd[p + 15] = tr; gd[p + 18] = o.lift; gd[p + 19] = gap; for (let k = 0; k < 8; k += 4) { gd[p + 20 + k] = o.x + o.X[k]; gd[p + 21 + k] = o.y + o.lift + o.X[k + 1]; gd[p + 22 + k] = o.z + o.X[k + 2]; gd[p + 23 + k] = o.X[k + 3]; } gd[p + 28] = o.fl; gd[p + 29] = o.king; }
      if ((o.mist -= dt) < 0 && o.d9 < 45) { o.mist = E.high ? .20 : .42; cool(); const a = rnd(TAU), r = wall(o, a, .05) * rnd(.95, 1.25), X = o.x + o.dx + sin(a) * r, Z = o.z + o.dz + cos(a) * r, h = land(X, Z), s = (.55 + .5 * o.M) * rnd(.8, 1.2); DS.put(X, h + .10 * o.M + .05 + .08 * s, Z, sin(a) * .35, .01, cos(a) * .35, MC, s, rnd(.9, 1.5), DS.HAZE, h + .10 * s, .8, 0); } /* cold air creeps away from its foot. It has to be gone a hand above the ground, or the ground cuts it off in a straight line */
    } else {
      const f = u / .15; if (f < 1 && !(o.cap < 0)) { const p = put(gd, n++, o), h = .52 * o.H, sn = sin(o.yaw), cs = cos(o.yaw); gd[p + 8] = f; gd[p + 9] = o.ring; gd[p + 10] = o.mine; gd[p + 15] = 0; gd[p + 28] = o.flash; gd[p + 11] = 2; gd[p] += (o.lx * cs + o.lz * sn) * h; gd[p + 1] += h; gd[p + 2] += (o.lz * cs - o.lx * sn) * h; gd[p + 4] = 1.40 * o.M + .25; gd[p + 6] = max(o.hx, o.hz) * 1.05; }
      if (u > (o.M > 1.7 ? 4 : 2.9)) { o.on = 0; continue; }
      for (let i = 0; i < o.lots; i++) { const p = put(pd, q++, o); if (i === 1) { pd[p + 3] += PI; pd[p + 16] = -o.lx; pd[p + 17] = -o.lz; } if (i) pd[p + 7] = (o.s + .37 * i) % 1; /* the second lot is the same wall turned round, the third comes out of the middle */
        const k = o.k * (1 + .15 * i); pd[p + 8] = u; pd[p + 9] = o.V * (1 + .16 * i); pd[p + 10] = o.ps * (1 - .10 * i); pd[p + 11] = o.lie * (1 - .2 * i); pd[p + 12] = o.kx * k; pd[p + 13] = o.dir; pd[p + 14] = o.kz * k; pd[p + 15] = o.cap; pd[p + 18] = o.gx; pd[p + 19] = o.gz; pd[p + 20] = o.lift; pd[p + 21] = i > 1 ? .62 : 1; pd[p + 22] = .86; }
    }
  }
  for (const p of PF9) if (p.t >= 0 && now >= p.t) { p.t = -1; const h = land(p.x, p.z); cool(); for (let i = E.high ? 2 : 1; i > 0; i--) { const a = rnd(TAU); DS.put(p.x, h + p.s * .16, p.z, sin(a) * p.s * 1.7, rnd(.1, .5), cos(a) * p.s * 1.7, FC, p.s * rnd(.7, 1.1), rnd(.35, .60), DS.DUST, h, 2.4, -.2); } }
  glass.visible = n > 0; bits.visible = q > 0; glass.material.blendAlpha = bits.material.blendAlpha = .08 * K.Q.nt.value; /* by night a third of it counts as light, or it would be grey */ if (n) { glass.geometry.instanceCount = n; glass.geometry.b9.needsUpdate = true; } if (q) { bits.geometry.instanceCount = q; bits.geometry.b9.needsUpdate = true; bits.geometry.setDrawRange(0, E.high ? Infinity : nLow); } return was = n + q;
}
export function clear() { for (const o of O) { o.on = 0; o.b = null; } for (const p of PF9) p.t = -1; ME.frozen = 0; if (glass) glass.visible = bits.visible = false; was = 0; }
export const cost = () => ({ blocks: O.filter(o => o.on === 1).length, bursts: O.filter(o => o.on === 2).length, draws: glass ? glass.visible + bits.visible : 0 });
