// The shell of an egg in the nest. From the first tap on it is made of real pieces, cut out of the shape in nest.js along cracks that are drawn new for every egg:
// what you see opening at the first two taps is what breaks at the third. Pieces fall, turn, rock on their round side and stay in the straw until you go on.
// Everything is one mesh in one draw. Its corners are moved here, in the memory that init() takes once.
import * as T from 'three';
import { height, clamp, mix, smooth } from './island.js';
import * as DS from './dust.js';
const CH = 15, { sin, cos, min, max, sqrt, abs, hypot: hyp, PI } = Math, R = Math.random, rd = (a, b) => a + R() * (b - a), MV = 9000, MI = 42000, MP = 64, TH = .0062, DOT = 13; // room for corners, triangles and pieces; how thick the shell is; points of a piece that can touch the ground
let way = 0, first, E, fx, mesh, geo, pos, nor, hm, fr, home, hnor, nv = 0, ni = 0, P = [], n = 0, on = 0, egg = null, S9 = 1, G9 = 0, at9 = 0, lv = 0, low9 = 0, age9 = 0, hot = 0, hc = [1, 1, 1], hd = 1, live = 0, base = 0, look = 0; const N = { x: 0, y: 0, z: 0 }, pip = new T.Vector3();
/* the shape of the egg: a direction gives a place on it, and which way is out */
export const face = (x, y, z, o, m) => { const k = 1 - .17 * y - .06 * y * y; o.set(.2 * x * k, .262 * y + .245, .2 * z * k); m?.set(.262 * x, .2 * (k * y + (.17 + .12 * y) * (1 - y * y)), .262 * z).normalize(); return o; };
const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), qe = new T.Quaternion(), pe = new T.Vector3(), se = new T.Vector3(), m3 = new T.Matrix4();
export function init(e, f) {
  E = e; fx = f; geo = new T.BufferGeometry(); home = new Float32Array(MV * 3); hnor = new Float32Array(MV * 3); const at = (k, w, dyn) => { const q = new T.BufferAttribute(new Float32Array(MV * w), w); if (dyn) q.setUsage(T.DynamicDrawUsage); geo.setAttribute(k, q); return q; };
  pos = at('position', 3, 1); nor = at('normal', 3, 1); hm = at('hm', 3); fr = at('fr', 3); geo.setIndex(new T.BufferAttribute(new Uint16Array(MI), 1)); geo.boundingSphere = new T.Sphere(new T.Vector3(), 9);
  for (let i = 0; i < MP; i++) P.push({ c: new T.Vector3(), o: new T.Vector3(), p: new T.Vector3(), v: new T.Vector3(), w: new T.Vector3(), q: new T.Quaternion(), l: new T.Quaternion(), ax: new T.Vector3(), t: Array.from({ length: DOT }, () => new T.Vector3()) });
  mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ fog: false })); /* stands in until the first egg gives its own. Our fog needs a lit material, and the warm-up shows everything */ mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; E.scene.add(mesh);
}
const V = (x, y, z) => new T.Vector3(x, y, z);
/* a crack from a to b on a ball: broken in the middle again and again, always a little to one side */
const crack = (p, q, k = .17) => { let l = [p, q]; for (let g = 0; g < 4; g++) { const o = [l[0]]; let any = 0; for (let i = 0; i < l.length - 1; i++) { const u = l[i], w = l[i + 1], L = u.distanceTo(w); if (L > .15) { any = 1; const s = rd(.36, .64), m = u.clone().multiplyScalar(1 - s).addScaledVector(w, s), t = V().crossVectors(m, V().subVectors(w, u)).normalize(); o.push(m.addScaledVector(t, rd(-k, k) * L).normalize()); } o.push(w); } l = o; k *= .8; if (!any) break; } return l; };
const vert = (p, m, side, ed, ak, i) => { const j = nv++; home.set([p.x, p.y, p.z], j * 3); hnor.set([m.x, m.y, m.z], j * 3); hm.array.set([p.x, p.y, p.z], j * 3); fr.array.set([side, ed, ak], j * 3); return j; }, tri = (x, y, z) => { geo.index.array[ni++] = x; geo.index.array[ni++] = y; geo.index.array[ni++] = z; };
/* cuts a new egg. to: from where the lens looks at it (radians, as the egg stands now). Small pieces where the beak knocks, large ones on the far side */
/* how high the bowl may stand where the hatchling climbs out (low) and behind it. c: 1 on its way, -1 behind it */
const rim = v => { const c = (v.x * sin(way) + v.z * cos(way)) / (hyp(v.x, v.z) + 1e-4); return mix(-.80, .02, smooth(.55, -.35, c)); };
export function cut(to) {
  nv = ni = n = 0; at9 = to; const S = [], up = V(0, 1, 0); pip.set(sin(to) * .93, .36, cos(to) * .93).normalize(); const u = V().crossVectors(up, pip).normalize(), w = V().crossVectors(pip, u), put = (r, t) => S.push(V().copy(pip).multiplyScalar(cos(r)).addScaledVector(u, sin(r) * cos(t)).addScaledVector(w, sin(r) * sin(t)).normalize());
  { const g = rd(0, 6.28); put(rd(0, .05), 0); for (const [m, r, j] of [[4, .24, .05], [6, .58, .07], [7, 1.02, .10], [6, 1.55, .12], [5, 2.10, .14], [3, 2.66, .16]]) { const h = g + rd(0, 6.28); for (let i = 0; i < m; i++) put(r + rd(-j, j), h + (i + rd(-.26, .26)) / m * 6.2832); } }
  // which three points have no other point between them: their middle is where three cracks meet
  const M = S.length, C = S.map(() => []), k = V(); for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) for (let l = j + 1; l < M; l++) { k.crossVectors(a.subVectors(S[j], S[i]), b.subVectors(S[l], S[i])).normalize(); let s = 0, ok = 1; const h = k.dot(S[i]); for (let g = 0; g < M && ok; g++) if (g !== i && g !== j && g !== l) { const e = k.dot(S[g]) - h, z = e > 0 ? 1 : -1; if (!s) s = z; else if (s !== z) ok = 0; } if (ok) { const m = k.clone().multiplyScalar(-s), o = { m, i: [i, j, l] }; C[i].push(o); C[j].push(o); C[l].push(o); } }
  { const l = S.map((s, i) => i).sort((x, y) => S[x].angleTo(pip) - S[y].angleTo(pip)); first = l.slice(0, 4).map(i => S[i]); }
  const lines = new Map(), p = V(), m = V(), o = V(), g = V();
  S.forEach((s, i) => {
    const L = C[i]; if (L.length < 3) return; const e1 = V().crossVectors(abs(s.y) < .9 ? up : V(1, 0, 0), s).normalize(), e2 = V().crossVectors(s, e1); for (const t of L) t.a = Math.atan2(t.m.dot(e2), t.m.dot(e1)); L.sort((x, y) => x.a - y.a);
    const B = []; L.forEach((t, j) => { const z = L[(j + 1) % L.length], other = t.i.find(v => v !== i && z.i.includes(v)), key = i < other ? i * 99 + other : other * 99 + i; let l = lines.get(key); if (!l) lines.set(key, l = crack(t.m, z.m)); if (l[0] !== t.m) l = [...l].reverse(); for (let v = 0; v < l.length - 1; v++) B.push(l[v]); });
    const mid = B.reduce((x, y) => x.add(y), V()).normalize(), K = B.length, far = B.reduce((x, y) => max(x, y.distanceTo(mid)), 0), ang = s.angleTo(pip), I = n++, q = P[I]; q.i0 = nv; let area = 0; for (let j = 0; j < K; j++) area += k.crossVectors(a.subVectors(B[j], mid), b.subVectors(B[(j + 1) % K], mid)).length() / 2;
    // when a crack gets here: near the beak at the first tap, all round at the second
    const when = v => clamp(v.angleTo(pip) / 2.6 + .10 * sin(v.x * 9 + v.z * 7) * sin(v.y * 8 + v.x * 5)), ring = (f, side, kk) => B.map((v, j) => { const t = typeof f === 'function' ? f(v) : f, D = v.distanceTo(mid); p.copy(v).lerp(mid, t).normalize(); face(p.x, p.y, p.z, o, g); if (side === 1) { o.addScaledVector(g, -TH); g.negate(); } return vert(o, g, side, t * D * .19, side && first.includes(s) ? 2 : when(p), I); });
    const band = (x, y, f) => { for (let j = 0; j < K; j++) { const h = (j + 1) % K; if (f) { tri(x[j], y[h], x[h]); tri(x[j], y[j], y[h]); } else { tri(x[j], x[h], y[h]); tri(x[j], y[h], y[j]); } } }, cap = (x, v, f) => { for (let j = 0; j < K; j++) f ? tri(x[(j + 1) % K], x[j], v) : tri(x[j], x[(j + 1) % K], v); };
    const middle = side => { face(mid.x, mid.y, mid.z, o, g); if (side) { o.addScaledVector(g, -TH); g.negate(); } return vert(o, g, side, far * .19, side && first.includes(s) ? 2 : when(mid), I); };
    const r0 = ring(0, 0), r1 = ring(v => min(.3, .030 / max(.03, v.distanceTo(mid))), 0), r2 = ring(far > .42 ? .36 : .5, 0); band(r0, r1); band(r1, r2); if (far > .42) { const r3 = ring(.68, 0); band(r2, r3); cap(r3, middle(0)); } else cap(r2, middle(0));
    const s0 = ring(0, 1), s1 = ring(.45, 1); band(s0, s1, 1); cap(s1, middle(1), 1);
    const x = [], y = []; for (const v of B) { face(v.x, v.y, v.z, o, g); m.subVectors(v, mid); m.addScaledVector(g, -m.dot(g)).normalize(); x.push(vert(o, m, 2, 0, when(v), I)); o.addScaledVector(g, -TH); y.push(vert(o, m, 2, 1, when(v), I)); } band(x, y, 1);
    // the piece as a thing that falls: its middle, and the points that can touch something
    face(mid.x, mid.y, mid.z, q.c, g); q.d9 = mid.clone(); q.s9 = s; q.ang = ang; q.top = B.reduce((v, t) => max(v, t.y - rim(t)), -9); q.area = area; q.far = far; q.kind = 0; q.nt = DOT; q.t.forEach((t, j) => { if (!j) { t.set(0, 0, 0); return; } const v = B[(j < 9 ? (j - 1) / 8 : (j - 9) / 4 + .06) * K | 0]; p.copy(v).lerp(mid, j < 9 ? 0 : .5).normalize(); face(p.x, p.y, p.z, t).sub(q.c); }); q.r = q.t.reduce((v, t) => max(v, t.length()), 0);
  });
  base = n; for (let i = 0; i < CH; i++) chip(n++, S); for (let i = 0; i < 15 && n < MP; i++) straw(n++); for (const k of [hm, fr, geo.index]) k.needsUpdate = true; geo.setDrawRange(0, ni); on = 1; lv = 0; live = 0; hot = 0; low9 = age9 = 0;
  for (let i = 0; i < n; i++) { const q = P[i]; q.on = q.off = 0; q.stay = 0; q.d = 9; q.go = 0; q.z = 0; q.q.identity(); q.l.identity(); q.o.set(0, 0, 0); q.ax.set(rd(-1, 1), rd(-1, 1), rd(-1, 1)).normalize(); q.k = 0; q.e = rd(0, 1); q.s = 1; }
  // the three nearest the beak go at the first two taps
  first.forEach((s, i) => { const q = P.find((v, j) => j < base && v.s9 === s); if (q) q.go = i < 2 ? 1 : 2; });
}
/* a splinter from the edge of a crack: a small plate with four or five corners. It is not there until it jumps off */
function chip(i, S) { const q = P[i]; q.i0 = nv; const s = S[i % 3 ? R() * 11 | 0 : R() * S.length | 0], K = 4 + (R() * 2 | 0), sz = rd(.05, .13), m = V().copy(s).add(V(rd(-.2, .2), rd(-.2, .2), rd(-.2, .2))).normalize(), e1 = V().crossVectors(m, V(rd(-1, 1), rd(-1, 1), rd(-1, 1))).normalize(), e2 = V().crossVectors(m, e1), g = V(), o = V(), g0 = V(), A = [], B = [], C = [], D = []; q.kind = 2; face(m.x, m.y, m.z, q.c, g0); q.d9 = m; q.ang = m.angleTo(pip);
  for (let j = 0; j < K; j++) { const t = (j + rd(-.3, .3)) / K * 6.2832, l = sz * rd(.6, 1.15), v = V().copy(m).addScaledVector(e1, cos(t) * l).addScaledVector(e2, sin(t) * l * .8).normalize(); face(v.x, v.y, v.z, o, g); A.push(vert(o, g, 0, .003, 2, i)); const w = V().subVectors(v, m).normalize(); C.push(vert(o, w, 2, 0, 2, i)); q.t[j + 1].copy(o).sub(q.c); o.addScaledVector(g, -TH * .8); D.push(vert(o, w, 2, 1, 2, i)); g.negate(); B.push(vert(o, g, 1, .02, 2, i)); }
  q.nt = K + 1; q.t[0].set(0, 0, 0); q.r = sz * .2; q.area = sz; for (let j = 1; j < K - 1; j++) { tri(A[0], A[j], A[j + 1]); tri(B[0], B[j + 1], B[j]); } for (let j = 0; j < K; j++) { const h = (j + 1) % K; tri(C[j], D[h], C[h]); tri(C[j], D[j], D[h]); } }
/* a blade of straw that jumps with the shell: it lies in a corner of the memory until then */
function straw(i) { const q = P[i]; q.i0 = nv; const L = rd(.10, .24), r = rd(.0032, .005), B = [], h = rd(-.02, .02); q.kind = 1; q.nt = 3; q.r = L / 2; q.area = .02; q.tone = rd(.55, 1.15); for (const s of [-1, 0, 1]) for (let j = 0; j < 3; j++) { const t = j / 3 * 6.283; a.set(s * L / 2, sin(t) * r + (s ? 0 : h), cos(t) * r); b.set(0, sin(t), cos(t)); B.push(vert(a, b, 3, q.tone, 2, i)); } for (let s = 0; s < 2; s++) for (let j = 0; j < 3; j++) { const g = (j + 1) % 3, x = s * 3; tri(B[x + j], B[x + g], B[x + 3 + g]); tri(B[x + j], B[x + 3 + g], B[x + 3 + j]); } tri(B[0], B[2], B[1]); tri(B[6], B[7], B[8]); q.c.set(0, 0, 0); q.t.forEach((t, j) => t.set((j % 3 - 1) * L / 2, 0, 0)); }
/* the ground of the nest, with the ring of straw on it */
const floor = (x, z) => { const X = x - N.x, Z = z - N.z, g = height(x, z) + .012, r = (hyp(X / 1.12, Z / .72) - .98) / .21; return abs(r) < 1 ? g + .050 + .150 * sqrt(1 - r * r) : g; };
/* the way of the hatchling, from the bowl to where its head will be: how far a place is from it. o: the nearest point of that way */
const o9 = new T.Vector3(), path = p => { const X = p.x - pe.x, Z = p.z - pe.z, x = sin(turn9), z = cos(turn9), t = clamp(X * x + Z * z, 0, 1.0); o9.set(pe.x + x * t, 0, pe.z + z * t); return hyp(p.x - o9.x, p.z - o9.z); }; let turn9 = 0;
/* lets a piece go, from where it is. out, up: metres a second, spin: radians a second */
function loose(q, out, up, spin) { if (q.on) return; q.on = 1; q.z = 0; q.age = 0; a.copy(q.p).sub(pe); a.y = 0; const l = a.length(); if (l < .02) a.set(rd(-1, 1), 0, rd(-1, 1)); a.normalize(); b.copy(E.cam.position).sub(q.p); b.y = 0; b.normalize(); const f = max(0, a.dot(b)); out *= 1 - .45 * f; q.v.set(a.x * out + rd(-.16, .16), up, a.z * out + rd(-.16, .16)); q.w.set(a.z, rd(-.35, .35), -a.x).normalize().multiplyScalar(spin); q.w.x += rd(-.3, .3) * spin; q.w.z += rd(-.3, .3) * spin; live = 1; }
const cam9 = new T.Vector3();
/* tap number k on the egg e (1, 2: it cracks, 3: it opens). r: how rare it is, col: its light */
export function tap(e, k, r, col) {
  if (!on || egg !== e) return; const calm = document.body.classList.contains('steady'); lv = k; hc = col; hd = k > 2 ? [1.5, 1.9, 2.6, 3.4][r] : .55; hot = (k > 2 ? [1.0, 1.25, 1.55, 1.9][r] : .38 + .22 * k) * (calm ? .5 : 1); S9 = e.scale.x; G9 = height(e.position.x + N.x, e.position.z + N.z) + .030; e.updateWorldMatrix(true, false); settle(0); const y = pe.y;
  for (let i = 0; i < base; i++) { const q = P[i]; if (q.go === k) loose(q, rd(.55, .95), rd(.7, 1.5), rd(5, 11)); }
  splinters(k < 3 ? (k - 1) * 3 : 6, k < 3 ? k * 3 : CH, k);
  a.copy(pip).applyQuaternion(qe); const px = pe.x + a.x * .26 * e.scale.x, pz = pe.z + a.z * .26 * e.scale.x, py = y + .36 * e.scale.x;
  if (k < 3) { /* a little dust, that falls away from the hole and leaves the view free */ for (let i = 0; i < 2 + k; i++) DS.put(px + rd(-.05, .05), py - rd(.02, .12), pz + rd(-.05, .05), a.x * rd(.2, .5), -rd(.02, .25), a.z * rd(.2, .5), [.62, .54, .43], rd(.07, .15), rd(.4, .8), DS.DUST, -999, 2.6, -.02); glint(px, py, pz, col, 3 + k * 2, .10); return; }
  { const lx = sin(at9), lz = cos(at9), l = P.slice(0, base).map(q => q.on ? 9 : q.top).sort((u, v) => u - v), lim = max(.12, l[3]); for (let i = 0; i < base; i++) { const q = P[i], m = q.d9, h = hyp(m.x, m.z) + 1e-4, f = (m.x * lx + m.z * lz) / h; if (q.on) { if (path(q.p) < .30) { q.on = 0; q.off = 1; loose(q, rd(.8, 1.2), rd(.9, 1.5), rd(5, 9)); } continue; } q.stay = q.top <= lim; q.d = q.stay ? 0 : f > .3 && h > .4 ? rd(0, .03) : .01 + .17 * q.ang / PI + rd(0, .05); q.k9 = 0; } }
  for (let i = base + CH; i < n; i++) { const q = P[i], t = rd(0, 6.283), g = rd(.30, .42); q.s = 1; q.p.set(pe.x + sin(t) * g, 0, pe.z + cos(t) * g); q.p.y = floor(q.p.x, q.p.z) + .02; q.q.setFromAxisAngle(a.set(0, 1, 0), rd(0, 6.28)); loose(q, rd(.4, 1.5), rd(.9, 2.3), rd(3, 9)); }
  for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283 + rd(-.1, .1), g = rd(.12, .30), h = y + rd(.02, .5), u = rd(.15, .8); DS.put(pe.x + sin(t) * g, h, pe.z + cos(t) * g, sin(t) * u, rd(.05, .5), cos(t) * u, [.64, .56, .45], rd(.22, .52), rd(.9, 1.9), DS.DUST, -999, 2.4, .05); } DS.puff(pe.x, pe.z, 10, { out: .34, v: 1.1, size: .34, l: .8 }); glint(pe.x, y + .30, pe.z, col, [12, 20, 34, 54][r] * (calm ? .4 : 1), .30);
}
/* splinters number i to j - 1 jump off, out of the egg or from the place of the beak */
function splinters(i, j, k) { for (; i < j; i++) { const q = P[base + i]; if (!q || q.on) continue; q.s = se.x; q.p.copy(q.c).multiplyScalar(q.s).applyQuaternion(qe).add(pe); q.q.copy(qe); loose(q, k > 2 ? rd(.6, 1.5) : rd(.4, .9), k > 2 ? rd(.8, 2.4) : rd(.4, 1.3), rd(8, 20)); } }
const glint = (x, y, z, col, m, w) => { for (let i = 0; i < m; i++) fx.spark(x + rd(-w, w), y + rd(-w, w) * .8, z + rd(-w, w), col, { v: .22, up: rd(.12, .55), size: rd(.018, .040), life: rd(.9, 2.6), k: 3.4, g: -.05 }); };
/* where every piece is now */
function settle(dt) {
  egg.matrixWorld.decompose(pe, qe, se); if (lv > 2) { low9 += (1 - low9) * (1 - Math.exp(-dt * 32)); se.setScalar(S9); pe.y = mix(pe.y, G9, low9); /* the hatchling pushes the bowl back when it climbs out, and the bowl rocks */ const s = .06 * smooth(.35, 1, age9), r = .06 * smooth(.3, .8, age9) + .10 * smooth(.3, .6, age9) * Math.exp(-2.6 * max(0, age9 - .6)) * sin((age9 - .3) * 9); pe.x -= sin(turn9) * s; pe.z -= cos(turn9) * s; qe.premultiply(q1.setFromAxisAngle(d.set(cos(turn9), 0, -sin(turn9)), -r)); } const S = se.x; for (let i = 0; i < base; i++) { const q = P[i]; if (q.on) continue; q.s = S;
    // still in its place: the taps have moved it a little, more near the beak
    const near = lv > 1 ? smooth(2.7, .3, q.ang) : lv ? smooth(1.15, .1, q.ang) : 0, to = near * (lv > 1 ? 1 : .55) * (.35 + .65 * q.e); q.k += (to - q.k) * (dt ? 1 - Math.exp(-dt * 26) : 0); q.l.setFromAxisAngle(q.ax, q.k * .085); a.copy(q.d9).multiplyScalar(q.k * .0075); if (lv > 2 && !q.stay && (q.d -= dt) <= 0) { const m = q.d9, big = clamp(q.r / .12), up = m.y > .3 ? rd(1.5, 2.4) : m.y > -.1 ? rd(.7, 1.4) : rd(.2, .7); q.p.copy(q.c).add(a).multiplyScalar(S).applyQuaternion(qe).add(pe); q.q.copy(qe).multiply(q.l); loose(q, rd(.45, 1.35) * (1.15 - .35 * big), up * (1.2 - .45 * big), rd(2.5, 6.5) * (1.6 - .8 * big) * (q.e < .52 ? -1 : 1)); continue; } if (q.stay) { /* the bowl gives a little to all sides */ q.k9 += (1 - q.k9) * (1 - Math.exp(-dt * 9)); d.set(q.d9.z, 0, -q.d9.x).normalize(); q1.setFromAxisAngle(d, q.k9 * (.02 + .07 * q.e * q.e)); q.l.premultiply(q1); }
    q.p.copy(q.c).add(a).multiplyScalar(S).applyQuaternion(qe).add(pe); q.q.copy(qe).multiply(q.l); }
}
function fall(q, dt) {
  const h = dt / 4, I = 1 / (q.r * q.r * .30), fl = q.kind === 1; q.age += dt; let hit = 0; for (let s = 0; s < 4; s++) {
    q.v.y -= 7.6 * h; const dr = Math.exp(-h * (fl ? 1.5 : .5)); q.v.multiplyScalar(dr); q.w.multiplyScalar(Math.exp(-h * (fl ? 2 : .7))); q.p.addScaledVector(q.v, h);
    { const l = q.w.length(); if (l > .001) { q1.setFromAxisAngle(a.copy(q.w).multiplyScalar(1 / l), l * h); q.q.premultiply(q1); } }
    cam9.copy(q.p).sub(E.cam.position); const D = cam9.length(); if (D < .72) { cam9.y = 0; cam9.normalize(); const v = q.v.dot(cam9); if (v < .2) q.v.addScaledVector(cam9, .2 - v); }
    const X = q.p.x - pe.x, Z = q.p.z - pe.z, g = hyp(X, Z) + 1e-4; if (lv > 2 && q.p.y < pe.y + .40 && q.age > .12 && age9 < 1.6) { const w = path(q.p) + 1e-4; if (w < .34) { const x = (q.p.x - o9.x) / w, z = (q.p.z - o9.z) / w, v = q.v.x * x + q.v.z * z; if (v < .6) { q.v.x += x * (.6 - v) * h * 14; q.v.z += z * (.6 - v) * h * 14; } } } if (g > .92) { const v = (q.v.x * X + q.v.z * Z) / g; if (v > 0) { q.v.x -= X / g * v; q.v.z -= Z / g * v; } }
    for (let j = 0; j < DOT; j++) { if (j >= q.nt) break; a.copy(q.t[j]).multiplyScalar(q.s).applyQuaternion(q.q); const x = q.p.x + a.x, y = q.p.y + a.y, z = q.p.z + a.z, f = floor(x, z), deep = f - y; if (deep <= 0) continue; hit = 1;
      b.set(floor(x - .03, z) - floor(x + .03, z), .06, floor(x, z - .03) - floor(x, z + .03)).normalize(); c.crossVectors(q.w, a).add(q.v); const vn = c.dot(b); q.p.y += deep * .34; if (vn >= 0) continue;
      d.crossVectors(a, b); const k = 1 + d.lengthSq() * I, e = vn < -.5 ? .28 : 0, J = -(1 + e) * vn / k; q.v.addScaledVector(b, J); q.w.addScaledVector(d, J * I);
      c.crossVectors(q.w, a).add(q.v); c.addScaledVector(b, -c.dot(b)); const vt = c.length(); if (vt > .001) { c.multiplyScalar(1 / vt); d.crossVectors(a, c); const kt = 1 + d.lengthSq() * I, Jt = -min(vt / kt, .62 * J + .012); q.v.addScaledVector(c, Jt); q.w.addScaledVector(d, Jt * I); } }
    if (hit) { const k = 1.6 + max(0, q.age - .9) * 5; q.w.multiplyScalar(Math.exp(-h * k)); k > 3 && q.v.multiplyScalar(Math.exp(-h * (k - 3))); }
  }
  if (hit && q.v.lengthSq() < .012 && q.w.lengthSq() < .30 || q.age > 3.2) { if ((q.z += dt) > .25) q.on = 2; } else q.z = 0;
}
export function step(dt) {
  if (!on || !egg) return; look = 1; if (lv < 3 || (age9 += dt) < 2.4) { egg.updateWorldMatrix(true, false); settle(dt); } let any = lv < 3 || age9 < 2.5; for (let i = 0; i < n; i++) if (P[i].on === 1) { fall(P[i], dt); any = 1; }
  const u = egg.userData.u; hot = max(0, hot - dt / hd * (lv > 2 ? 1 : .55)); if (lv < 3 && lv) hot = max(hot, .10 + .08 * lv); u.lt.value.set(hc[0], hc[1], hc[2], hot * hot * (3 - 2 * min(1, hot))); u.ck.value += ((lv > 2 ? 1.4 : [0, .42, .86][lv]) - u.ck.value) * (1 - Math.exp(-dt * 13));
  if (any) write();
}
function write() {
  const A = pos.array, B = nor.array; let lo = nv, hi = 0; for (let i = 0; i < n; i++) { const q = P[i], end = i + 1 < n ? P[i + 1].i0 : nv; if (q.off === 2 || q.kind && !q.on && q.off) continue; q.off = q.on === 2 ? 2 : 1; lo = min(lo, q.i0); hi = max(hi, end);
    const { x, y, z, w } = q.q, s = q.kind && !q.on ? 0 : q.s, m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y - z * w), m2 = 2 * (x * z + y * w), m3 = 2 * (x * y + z * w), m4 = 1 - 2 * (x * x + z * z), m5 = 2 * (y * z - x * w), m6 = 2 * (x * z - y * w), m7 = 2 * (y * z + x * w), m8 = 1 - 2 * (x * x + y * y), px = q.p.x - mesh.position.x, py = q.p.y - mesh.position.y, pz = q.p.z - mesh.position.z, cx = q.c.x, cy = q.c.y, cz = q.c.z;
    for (let k = q.i0 * 3; k < end * 3; k += 3) { const X = (home[k] - cx) * s, Y = (home[k + 1] - cy) * s, Z = (home[k + 2] - cz) * s, u = hnor[k], v = hnor[k + 1], t = hnor[k + 2]; A[k] = px + m0 * X + m1 * Y + m2 * Z; A[k + 1] = py + m3 * X + m4 * Y + m5 * Z; A[k + 2] = pz + m6 * X + m7 * Y + m8 * Z; B[k] = m0 * u + m1 * v + m2 * t; B[k + 1] = m3 * u + m4 * v + m5 * t; B[k + 2] = m6 * u + m7 * v + m8 * t; } }
  if (hi > lo) for (const k of [pos, nor]) { k.addUpdateRange(lo * 3, (hi - lo) * 3); k.needsUpdate = true; }
}
/* the egg e begins to crack: its pieces take its place. x, z: the middle of the nest, to: from where the lens looks */
export function start(e, x, z, to, yaw = .55) { turn9 = yaw; way = yaw - e.rotation.y; egg = e; N.x = x; N.z = z; N.y = height(x, z); mesh.position.set(x, N.y, z); cut(to - e.rotation.y); e.updateWorldMatrix(true, false); settle(0); mesh.material = e.material; write(); mesh.visible = true; e.visible = false; }
export function clear() { on = 0; egg = null; if (mesh) mesh.visible = false; }
export const info = () => ({ on, n, base, nv, tris: ni / 3, live: P.slice(0, n).filter(q => q.on === 1).length, P });
