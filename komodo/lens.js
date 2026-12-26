// The lens. A cliff is a wall: the camera comes closer or climbs a little, as long as that leaves enough room. All other things, and a cliff
// at your back, turn to mist when they touch the lens or stand between it and you, so that the camera itself keeps still when you run past.
// A rock is not round, so every rock shape gets a grid once: each point of it knows the nearest corner of the rock.
// That gives the distance from any spot to the real rock for the price of eight lookups, and which side of its skin you are on. The island hands over its rocks in crowd().
import * as T from 'three';
import { U } from './engine.js';
import { clamp, mix, smooth, height } from './island.js';
const { sin, cos, abs, max, min, hypot: hyp, exp, sqrt, floor, atan2, tan } = Math, ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
// a spring that never overshoots: s = [value, speed], t: about how long it takes
const glide = (s, to, t, dt) => { const w = 2 / t, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = s[0] - to, q = (s[1] + w * c) * dt; s[1] = (s[1] - w * q) * e; return s[0] = to + (c + q) * e; };

/* the shape of a rock */
const grids = new Map();
function grid(geo) {
  let g = grids.get(geo); if (g) return g; const p0 = geo.attributes.position.array, n0 = geo.attributes.normal.array, ix = geo.index.array, b = geo.boundingBox, S = b.getSize(new T.Vector3()), L = max(S.x, S.y, S.z), c = L / (L > 5 ? clamp(L / .32, 40, 90) : 36), O = [b.min.x - c * 1.5, b.min.y - c * 1.5, b.min.z - c * 1.5], n = [S.x, S.y, S.z].map(v => Math.ceil(v / c) + 4), [X, Y] = n, XY = X * Y, N = XY * n[2], pts = Array.from(p0), nrm = Array.from(n0), h = c * .45, id = new Int32Array(N).fill(-1), D = new Float32Array(N).fill(1e9);
  for (let t = 0; t < ix.length; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, E = ix[t + 2] * 3, l = max(hyp(p0[A] - p0[B], p0[A + 1] - p0[B + 1], p0[A + 2] - p0[B + 2]), hyp(p0[B] - p0[E], p0[B + 1] - p0[E + 1], p0[B + 2] - p0[E + 2]), hyp(p0[E] - p0[A], p0[E + 1] - p0[A + 1], p0[E + 2] - p0[A + 2])), m = Math.ceil(l / h); if (m > 1) for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) if (i !== m && j !== m && i + j) { const u = i / m, v = j / m, w = 1 - u - v; for (let k = 0; k < 3; k++) { pts.push(p0[A + k] * w + p0[B + k] * u + p0[E + k] * v); nrm.push(n0[A + k] * w + n0[B + k] * u + n0[E + k] * v); } } } // wide faces get corners of their own
  const p = new Float32Array(pts);
  const at = (q, i, j, k, v) => { const dx = O[0] + i * c - p[v], dy = O[1] + j * c - p[v + 1], dz = O[2] + k * c - p[v + 2], d = dx * dx + dy * dy + dz * dz; if (d < D[q]) { D[q] = d; id[q] = v; } };
  for (let v = 0; v < p.length; v += 3) { const i = floor((p[v] - O[0]) / c), j = floor((p[v + 1] - O[1]) / c), k = floor((p[v + 2] - O[2]) / c); for (let a = 0; a < 8; a++) { const x = i + (a & 1), y = j + (a >> 1 & 1), z = k + (a >> 2); at(x + y * X + z * XY, x, y, z, v); } }
  for (const s of [1, -1]) for (let k0 = 0; k0 < n[2]; k0++) for (let j0 = 0; j0 < Y; j0++) for (let i0 = 0; i0 < X; i0++) { // pass the nearest corner on from point to point, once in each direction
    const i = s > 0 ? i0 : X - 1 - i0, j = s > 0 ? j0 : Y - 1 - j0, k = s > 0 ? k0 : n[2] - 1 - k0, q = i + j * X + k * XY; for (let z = -1; z < 1; z++) for (let y = -1; y <= (z ? 1 : 0); y++) for (let x = -1; x <= (z || y ? 1 : -1); x++) { const a = i + x * s, e = j + y * s, h = k + z * s; if (a < 0 || e < 0 || h < 0 || a >= X || e >= Y || h >= n[2]) continue; const v = id[a + e * X + h * XY]; if (v >= 0 && v !== id[q]) at(q, i, j, k, v); } }
  grids.set(geo, g = { L, O, c, n, id, p, w: new Float32Array(nrm), X, XY, mid: b.getCenter(new T.Vector3()), r: S.length() / 2 }); return g;
}
/* the rocks of this island */
const cells = new Map(), key = (i, j) => (i + 64) * 256 + j + 64, C = 8; let stamp = 0, near = [], all = 0; const mist = new Set(), im = new T.Matrix4(), mv = new T.Vector3();
export const clear = () => { cells.clear(); near = []; mist.clear(); all = 0; };
export function rocks(geo, list) { // the same shape many times: list of places, as given to the instanced mesh. bend: how much higher or lower a cliff is along its length (crag.js)
  const g = grid(geo); for (const q of list) { const m = q.m || q, e = m.elements, s = hyp(e[0], e[1], e[2]), r = g.r * s + (q.bend ? s * q.bend.a.reduce((m, v) => max(m, abs(v)), 0) : 0); if (r < .30) continue; mv.copy(g.mid).applyMatrix4(m); const o = { g, s, bend: q.bend, wall: g.L > 5, a: 1, at: [e[12], e[13], e[14]], x: mv.x, y: mv.y, z: mv.z, r, i: im.copy(m).invert().elements.slice(), t: 0 }; all++; for (let i = floor((o.x - r) / C); i <= floor((o.x + r) / C); i++) for (let j = floor((o.z - r) / C); j <= floor((o.z + r) / C); j++) { const k = key(i, j); cells.has(k) ? cells.get(k).push(o) : cells.set(k, [o]); } }
}
export function drop(x, z) { for (const l of cells.values()) for (let i = l.length - 1; i >= 0; i--) if (abs(l[i].at[0] - x) < .02 && abs(l[i].at[2] - z) < .02) { mist.delete(l[i]); l.splice(i, 1); all -= .5; } near.length = 0; } // a rock that broke
const gather = (x, z, r, wall = true) => { near.length = 0; stamp++; for (let i = floor((x - r) / C); i <= floor((x + r) / C); i++) for (let j = floor((z - r) / C); j <= floor((z + r) / C); j++) { const l = cells.get(key(i, j)); if (l) for (const o of l) if (o.t !== stamp && (wall === 2 || o.wall === wall)) { o.t = stamp; if (hyp(o.x - x, o.z - z) < r + o.r) near.push(o); } } };
/* how far the nearest rock is, below 0 inside one. Only looks at the rocks gathered last */
function gap(x, y, z) {
  let best = 9; for (const o of near) {
    const out = hyp(o.x - x, o.y - y, o.z - z) - o.r; if (out > best) continue; if (out > 1.5) { best = out; continue; } const e = o.i, g = o.g, a = e[0] * x + e[4] * y + e[8] * z + e[12], c = e[2] * x + e[6] * y + e[10] * z + e[14]; let b = e[1] * x + e[5] * y + e[9] * z + e[13]; if (o.bend) { const h = o.bend, t = clamp(a - h.x0, 0, h.a.length - 1.001), n = t | 0; b -= h.a[n] + (h.a[n + 1] - h.a[n]) * (t - n); }
    const u = clamp((a - g.O[0]) / g.c, 0, g.n[0] - 1.001), v = clamp((b - g.O[1]) / g.c, 0, g.n[1] - 1.001), w = clamp((c - g.O[2]) / g.c, 0, g.n[2] - 1.001), i = u | 0, j = v | 0, k = w | 0, q = i + j * g.X + k * g.XY, p = g.p; let d = 1e9, m = 0, mx = 0, my = 0, mz = 0;
    for (let h = 0; h < 8; h++) { const n = g.id[q + (h & 1) + (h & 2 ? g.X : 0) + (h & 4 ? g.XY : 0)], X = a - p[n], Y = b - p[n + 1], Z = c - p[n + 2], l = X * X + Y * Y + Z * Z; if (l < d) { d = l; m = n; mx = X; my = Y; mz = Z; } }
    d = sqrt(d) * o.s; if (mx * g.w[m] + my * g.w[m + 1] + mz * g.w[m + 2] < 0) d = -d; if (d < best) best = d;
  } return best;
}
const FAT = .58, THIN = .20, P = new T.Vector3(), aim9 = new T.Vector3(); let fat = 0, thin = 0;
/* send a ball from a along yaw and pitch: fat = how far before it brushes a rock, thin = how far before the lens itself would be in it. skip: how far from a it starts to count */
function send(a, yaw, pit, want, skip = 0) {
  const c = cos(pit), dx = -sin(yaw) * c, dy = sin(pit), dz = -cos(yaw) * c; let r = near.length ? .02 : want, soft = -1; thin = want;
  for (let i = 0; i < 70 && r < want; i++) { const x = a.x + dx * r, z = a.z + dz * r, l = a.y + dy * r, y = max(l, height(x, z) + .30), g = gap(x, y, z), need = min(1, .25 + r * .5); if (r > skip) { if (soft < 0 && g < FAT * need) soft = r; if (g < THIN * need) { thin = r; break; } } r += max(.07, (g - THIN) * .9); }
  for (let k = 1; k <= 8; k++) { const q = want * k / 8; if (q >= thin) break; if (a.y + dy * q < height(a.x + dx * q, a.z + dz * q) - .62) { thin = max(1.2, q - want / 8); break; } } // a hill in between
  fat = soft < 0 ? thin : min(soft, thin); return fat;
}
/* how much higher the camera must be to see you over the hill in between */
const over = (a, yaw, pit, want, S) => { const y0 = a.y - .22 - .22 * S, h = want * cos(pit), sx = -sin(yaw), sz = -cos(yaw); let m = -9; for (let k = 1; k < 8; k++) { const r = h * k / 8; m = max(m, (height(a.x + sx * r, a.z + sz * r) + .12 - y0) / r); } return clamp(atan2(m, 1) - atan2(a.y + sin(pit) * want - y0, h), 0, .8); };
/* the camera while you play */
const LIFT = [0, .15, .3, .45], up = [0, 0], part = [1, 0]; let pick = 0, wait = 0, oldY = 0, oldX = 0, oldZ = 0, first = 1, tight = false, calm = 0;
export const reset = () => { first = 1; calm = 0; };
export const lift = () => up[0];
export function hold(v, S, dt) { // v: at (what it looks at), yaw, pitch, d (how far it wants to be). Gives back how far it can be
  const a = v.at, want = v.d, fit = min(want, 1.1 + 1.55 * S), low = v.pitch + (v.gp || 0) + (v.fp || 0), roof = max(0, 1.25 - low); gather(a.x - sin(v.yaw) * want / 2, a.z - cos(v.yaw) * want / 2, want / 2 + 1.6);
  let best = 0, room = 0; if (near.length) { let bc = 1e9; for (let i = 0; i < LIFT.length; i++) { const l = min(LIFT[i], roof), d = send(a, v.yaw, low + l, want), c = 1.7 * max(0, 1 - d / fit) + .30 * (1 - d / want) + .42 * l - (i === pick ? .07 : 0); if (c < bc) { bc = c; best = i; room = d; } if (!i && d >= want && !pick) break; } if (room < fit * (tight ? 1.15 : .92)) { tight = true; calm = .8; } else if ((calm -= dt) < 0) tight = false; } else if ((calm -= dt) < 0) tight = false; if (tight) { near.length = 0; best = 0; } // no room: as if the wall was not there, and mists() opens it
  if (best < pick) { wait += dt; if (wait < .35 && !first) best = pick; } else wait = 0; pick = best; const goal = min(max(LIFT[pick], over(a, v.yaw, low, want, S)), roof); if (first) { up[0] = goal; up[1] = 0; } else glide(up, goal, goal > up[0] ? .30 : .60, dt);
  // where the camera will be in a moment, so that it starts to move before the wall is there
  let d = send(a, v.yaw, low + up[0], want); if (near.length && !first) { const w = clamp(turn(oldY, v.yaw) / dt, -2.5, 2.5) * .28; P.set(a.x + clamp((a.x - oldX) / dt, -14, 14) * .28, a.y, a.z + clamp((a.z - oldZ) / dt, -14, 14) * .28); d = min(d, mix(d, send(P, v.yaw + w, low + up[0], want), .8)); } oldY = v.yaw; oldX = a.x; oldZ = a.z;
  const to = max(d, min(want, 1.2)) / want; if (first) { part[0] = to; part[1] = 0; first = 0; } else glide(part, to, to < part[0] ? .30 : .75, dt);
  return want * part[0];
}
/* a film: keep looking at the same thing, but walk round it or climb until nothing is in between. No room anywhere: stay, and mists() opens the rock. way keeps its place from one picture to the next */
const WAY = [[0, 0], [.4, 0], [-.4, 0], [0, .3], [.85, .1], [-.85, .1], [.4, .5], [-.4, .5], [1.4, .1], [-1.4, .1], [0, .8], [2.1, .2], [-2.1, .2], [3.1, .3]]; let way = 0, wayOf = null, shut = false; const aimF = new T.Vector3();
export function film(of, at, p, dt) { // of: which film this is. at: what it looks at. p: where the camera wants to be, changed in place
  const dx = p.x - at.x, dy = p.y - at.y, dz = p.z - at.z, h = hyp(dx, dz), want = hyp(h, dy), yaw = atan2(-dx, -dz), pit = atan2(dy, h), cut = min(.9, want * .3); if (wayOf !== of) { wayOf = of; way = 0; shut = false; } aimF.copy(at); gather(at.x, at.z, want + 1); if (shut) near.length = 0; const cost = i => { const [y, l] = WAY[i], d = send(at, yaw + y, min(1.25, pit + l), want, cut); return 3 * (1 - d / want) + .22 * abs(y) + .4 * l - (i === way ? .12 : 0); };
  let bc = cost(way), b = way; if (bc > .02 || way) for (let i = 0; i < WAY.length; i++) { const c = cost(i); if (c < bc) { bc = c; b = i; } } way = b; if (!shut && near.length && send(at, yaw + WAY[b][0], min(1.25, pit + WAY[b][1]), want, cut) < want * .55) { shut = true; way = 0; return p; } if (!b && bc < 0) return p; const y = yaw + WAY[b][0], l = min(1.25, pit + WAY[b][1]), d = max(cut, send(at, y, l, want, cut)), c = cos(l); p.set(at.x - sin(y) * c * d, at.y + sin(l) * d, at.z - cos(y) * c * d); p.y = max(p.y, height(p.x, p.z) + .25); return p;
}
/* rocks: gone when they touch the lens, a thin mist when they only stand in between. A cliff in between gets a moment first, the camera is on its way. */
const row = U.rock.value; function mists(cam, me, film, dt) {
  const c = cam.position, f = film ? aimF : me.pos, ax = f.x - c.x, ay = f.y + (film ? 0 : .45 * me.size) - c.y, az = f.z - c.z, L = hyp(ax, ay, az), R = L / 2 + 1, no = film ? shut : tight; gather(c.x + ax / 2, c.z + az / 2, R, 2); const l = near; for (const o of l) mist.add(o);
  for (const o of mist) { let to = 1; if (l.includes(o)) { near = [o]; const g = gap(c.x, c.y, c.z), m = o.a < .7 ? 1.7 : 1; if (g < (o.wall ? no || film ? .16 : -.05 : .5) * m) to = 0; else { let cut = 0; for (let r = g * .8; r < L - .45 * me.size; r += .22) { const q = r / L, e = gap(c.x + ax * q, c.y + ay * q, c.z + az * q); if (e < .14 * m) { cut = 1; break; } r += max(0, e * .8 - .2); } o.cut = cut ? (o.cut || 0) + dt : 0; if (cut && (film ? shut : !o.wall || tight || o.cut > .22)) to = 0; /* six points of a hundred that stay look like a dirty screen */ } } o.a = ease(o.a, to, to < o.a ? o.wall ? 30 : 16 : 6, dt); if (o.a > .99 && to === 1) { o.a = 1; mist.delete(o); } } near = l;
  let i = 0; for (const o of mist) if (i < row.length && o.a < .99) row[i++].set(o.at[0], o.at[1], o.at[2], o.a < .02 ? 0 : o.a); U.rocks.value = i; while (i < row.length) row[i++].set(0, -999, 0, 1);
}
/* fading near the lens: x rocks, y plants, z animals and you, all in metres; w = on. Plants also open up on the line between the lens and you */
export const on = () => { const w = U.lens.value.w; U.lens.value.w = 1; return () => { U.lens.value.w = w; }; };
export function fade(cam, me, F, play, dt) { const c = cam.position; U.own.value = 1; if (!play && foggy.size) for (const b of foggy) solid(b); mists(cam, me, !play, dt); U.lens.value.set(.4, 2, play ? clamp(hyp(me.pos.x - c.x, me.pos.y + .4 * me.size - c.y, me.pos.z - c.z) * .85, .4, 1.75) : .02, 0); F.lens = 1; aim9.set(me.pos.x, me.pos.y + .35 * me.size, me.pos.z).applyMatrix4(cam.matrixWorldInverse); U.aim.value.set(aim9.x, aim9.y, aim9.z, play ? .35 + .5 * me.size : 0); }
/* the nest: only plants fade, so that no bush stands in front of the eggs */
export function nest(cam, F, N) { cam.updateMatrixWorld(); aim9.set(N.x, height(N.x, N.z) + .35, N.z).applyMatrix4(cam.matrixWorldInverse); U.lens.value.set(.02, max(1, aim9.length() * .9), .02, 0); U.aim.value.set(aim9.x, aim9.y, aim9.z, 1.6); U.rocks.value = 0; F.lens = 1; }
/* the shape of an animal: an egg round what each bone carries, and round every loose part (a jeep is only parts). [thing it hangs on, middle, half size] in the measure of that thing */
const eggs = new Map(), box9 = new T.Box3(); function shell(m) {
  const G = m.geometry; let l = eggs.get(G); if (l) return l; eggs.set(G, l = []); if (!m.isSkinnedMesh) { G.boundingBox || G.computeBoundingBox(); l.push([-1, G.boundingBox.getCenter(new T.Vector3()), G.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)]); return l; }
  const p = G.attributes.position, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, B = []; for (let i = 0; i < p.count; i++) { let k = 0, w = -1; for (let j = 0; j < 4; j++) { const q = sw.getComponent(i, j); if (q > w) { w = q; k = si.getComponent(i, j); } } (B[k] ||= new T.Box3().makeEmpty()).expandByPoint(mv.fromBufferAttribute(p, i).applyMatrix4(m.skeleton.boneInverses[k])); }
  B.forEach((q, i) => l.push([i, q.getCenter(new T.Vector3()), q.getSize(new T.Vector3()).multiplyScalar(.5)])); return l;
}
export const eggsOf = b => { const l = []; b.g.traverse(o => { if (o.isMesh) for (const [i, c, r] of shell(o)) l.push([i < 0 ? o : o.skeleton.bones[i], c, r]); }); return l; }; let wide9 = 1; const see9 = [0, 1, 2].map(() => new T.Vector3()), eye9 = new T.Vector3(), ray9 = new T.Vector3(), foggy = new Set(), solid = b => { b.mist = undefined; b.hole = b.cov9 = 0; b.fog9 = b.veil9 = false; b.body.u.seen.value = 1; thinner(b, 0); foggy.delete(b); };
/* a dog that runs between the lens and you: does the box round it cover you, or a big part of the picture? Only in a fight, and never the one that has hold of you */
const veil9 = (b, me, cam, L) => { if (b.K.boss || b.kind === 'king' || b.K.sky || b.dead || !b.K.dmg || b.state === 'graze' || b.clamp > 0) return false; const o = b.body.g.position, D = hyp(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z); if (D > L - .1 * me.size) return false; im.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; b.body.g.updateMatrixWorld(); for (const [w, q] of b.eggs9 ||= eggsOf(b.body)) { mv.copy(q).applyMatrix4(w.matrixWorld); if ((mv.x - cam.position.x) * (o.x - cam.position.x) + (mv.z - cam.position.z) * (o.z - cam.position.z) < 0) continue; mv.applyMatrix4(im); if (mv.z > 1) continue; x0 = min(x0, mv.x); x1 = max(x1, mv.x); y0 = min(y0, mv.y); y1 = max(y1, mv.y); } if (x1 < x0) return false; ray9.set(me.pos.x, me.pos.y + .25 * me.size, me.pos.z).applyMatrix4(im); const k = b.veil9 ? .8 : 1; return (min(1, x1) - max(-1, x0)) * (min(1, y1) - max(-1, y0)) / 4 > .11 * k && x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1 || ray9.x > x0 - .05 && ray9.x < x1 + .05 && ray9.y > y0 - .05 && ray9.y < y1 + .05; };
/* an animal turns to mist when the lens is in it. When it really hides you, for more than a moment, a soft window opens in it round you (seen above 1, see9() in engine.js). A giant that only stands near stays solid */
export function bodies(list, cam, me, dt) {
  const c = cam.position, S = wide9 = me.size, ax = me.pos.x - c.x, az = me.pos.z - c.z, ll = ax * ax + az * az, L = sqrt(ll + (me.pos.y - c.y) ** 2), end = max(.2, 1 - .5 * S / L); see9.forEach((q, i) => q.set(me.pos.x + sin(me.yaw) * S * (i - 1) * .42, me.pos.y + .35 * S, me.pos.z + cos(me.yaw) * S * (i - 1) * .42));
  for (const b of foggy) if (!list.includes(b)) solid(b); for (const b of list) {
    const g = b.body?.g, m = b.body?.mesh; if (!g?.visible) continue; const s = g.scale.x, B = m && (m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox)), R = (m ? max(B.max.x, B.max.y, B.max.z, -B.min.z) : b.body.wide9 || 2.2) * s, o = g.position, t = clamp(((o.x - c.x) * ax + (o.z - c.z) * az) / ll), was = b.mist < .8 ? 1.2 : 1; let wrap = false, hid = 0;
    if (R > .8 && hyp(c.x + ax * t - o.x, c.z + az * t - o.z) < R + .6) { g.updateMatrixWorld(true); for (const [w, q, r] of (b.n9e = (b.n9e || 0) + 1) % 45 === 1 ? b.eggs9 = eggsOf(b.body) : b.eggs9) { im.copy(w.matrixWorld); const e = im.elements, k = hyp(e[0], e[1], e[2]); if (max(r.x, r.y, r.z) * k < .12) continue; im.invert(); const f = .30 * was / k; eye9.copy(c).applyMatrix4(im).sub(q);
      if ((eye9.x / (r.x + f)) ** 2 + (eye9.y / (r.y + f)) ** 2 + (eye9.z / (r.z + f)) ** 2 < 1) { wrap = true; break; } eye9.divide(r); for (let i = 0; i < 3; i++) if (!(hid >> i & 1)) { ray9.copy(see9[i]).applyMatrix4(im).sub(q).divide(r).sub(eye9); const n = clamp(-eye9.dot(ray9) / ray9.lengthSq(), 0, end); if (mv.copy(eye9).addScaledVector(ray9, n).lengthSq() < .85 * was) hid |= 1 << i; } } }
    const veil = b.veil9 = R < 2.6 && veil9(b, me, cam, L); if (!wrap && !veil && hid < 3 && !foggy.has(b)) continue; foggy.add(b); b.cov9 = clamp((b.cov9 || 0) + (hid === 3 || hid > 4 ? dt : -dt), 0, .16); if (b.cov9 > .10) b.fog9 = true; if (!b.cov9) b.fog9 = false;
    b.hole = ease(b.hole || 0, b.fog9 ? 1 : 0, 10, dt); b.mist = ease(b.mist ?? 1, wrap ? .10 : veil ? .34 : 1, wrap ? 9 : veil ? 16 : 7, dt); if (!wrap && !veil && b.mist > .88) b.mist = 1; if (!b.fog9 && b.hole < .10) b.hole = 0; // almost solid is solid: a few loose dots look like dirt
    if (b.mist === 1 && !b.hole && !b.cov9) { solid(b); if (b.fade9 < 1) b.body.u.seen.value = b.fade9; continue; } b.body.u.seen.value = b.mist < 1 ? b.mist : 1 + b.hole; thinner(b, b.mist < .55, b.hole > .5 && c);
  }
}
// eyes, fangs and lamps have no mist of their own: they go when the whole animal is mist, or when they hang in the window
const thinner = (b, all, c) => {
  if (!all && !c && !b.thin9) return; b.thin9 = all || !!c; const e = see9[1], m = b.body.mat; for (const [w, q] of b.eggs9) if (w.isMesh && w.material !== m && !w.material.userData.mist && !w.material.userData.el) {
    let off = all; if (!off && c) { mv.copy(q).applyMatrix4(w.matrixWorld).sub(c); ray9.copy(e).sub(c); const t = clamp(mv.dot(ray9) / ray9.lengthSq()); off = t < .97 && mv.addScaledVector(ray9, -t).length() < (.35 + .5 * wide9) * 1.6 * mix(.25, 1, t); } w.layers.set(off ? 7 : 0); }
};
/* a giant: step back and up until its face and you fit in one picture. First half: how far and how high. Second half: where to look */
const head = new T.Vector3(); let of9 = null; const high = B => B.hop9 > .5 || /leap|stomp|roar|turn|tide|slam|drum|rush/.test(B.act?.k); // it goes up now: be there in time
export function back(v, B, me, on, dt) {
  if (B) { const h = B.body.b.head || B.body.b.neck; mv.setFromMatrixPosition(h.matrixWorld); if (of9 !== B) { of9 = B; head.copy(mv); } head.lerp(mv, 1 - exp(-dt * (high(B) ? 10 : 5))); } else of9 = null;
  let d = 0, p = 0; if (B && on > .02) { const low = v.pitch, tp = max(low, .30 + .06 * smooth(5, 14, head.y - me.pos.y)), up9 = head.y + .24 * B.size - me.pos.y, gx = head.x - me.pos.x, gz = head.z - me.pos.z, f = gx * sin(v.yaw) + gz * cos(v.yaw); p = tp - low; for (d = 1.2; d < 8.5; d += .6) { const r = v.d + d, y = sin(tp) * r + .6 * me.size, x = cos(tp) * r; if (atan2(up9 - y, max(2, x + f)) + atan2(y, x) < .86) break; } }
  v.gd = ease(v.gd || 0, d * on, 2.2, dt); v.gp = ease(v.gp || 0, p * on, 2.2, dt); return v.gd;
}
export function face(v, B, me, p, dt) { // sets v.ba (how high to look), v.bf (how wide), v.bp (how far aside)
  const hx = head.x - p.x, hz = head.z - p.z, h = max(2.5, hx * sin(v.yaw) + hz * cos(v.yaw)), eh = atan2(head.y + .24 * B.size - p.y, h), ep = atan2(me.pos.y - .1 - p.y, max(1, hyp(me.pos.x - p.x, me.pos.z - p.z))), f = clamp((eh - ep) * 1.10 + .12, .98, B.hop9 > .5 ? 1.46 : 1.34), hi = high(B) ? 7 : 3; v.bf = ease(v.bf ?? f, f, hi, dt); v.ba = ease(v.ba ?? 0, min((eh + ep) / 2 + .02, ep + f * .46), hi + 1, dt); v.bp = ease(v.bp || 0, clamp(turn(v.yaw, atan2(hx, hz)) * .55, -.42, .42), 2.6, dt);
}

export const probe = (x, y, z, r = 2) => { gather(x, z, r); return { gap: gap(x, y, z), n: near.length }; }, state = () => ({ up: up[0], tight, part: part[0], pick, fat, thin, all, grids: [...grids.values()].map(g => [g.n.join('x'), g.p.length / 3, g.c.toFixed(3)]) }); // for the tests
