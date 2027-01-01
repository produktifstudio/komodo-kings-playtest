// Where a bite meets the skin: it finds the spot on the animal, brings the body to it, and bends the neck until the teeth are there.
import * as T from 'three';
import { clamp, mix, smooth, height, slide } from './island.js'; import { U } from './engine.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z); // its own: this file may load before island.js
const { sin, cos, max, min, abs, exp, hypot: hyp } = Math, X = V(1, 0, 0), eu = new T.Euler(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), I = new T.Quaternion(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V();
export const TEETH = .385; // height of the line between the teeth in the plain model
/* ---- the skin of an animal: about 260 points spread over its trunk, neck and head, found once per model ---- */
const seen = new WeakMap(), whole = new WeakMap(), SOFT = /^(pelvis|chest|neck|body|belly|hip|head)$/;
export function spots(b, g = b.mesh?.geometry) {
  if (!g?.attributes.skinIndex) return null; const mem = b.all9 ? whole : seen; let l = mem.get(g); if (l) return l; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = b.j9.bones.map(q => q[0]), n = g.attributes.position.count, all = []; l = [];
  for (let i = 0; i < n; i++) { let q = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, q)) q = j; const k = names[si.getComponent(i, q)]; if (b.all9 || SOFT.test(k)) all.push([i, k === 'head' ? 1 : 0]); }
  const st = max(1, all.length / 260); for (let i = 0; i < all.length; i += st) l.push(all[i | 0]); mem.set(g, l); return l;
}
const at = (m, i, o) => { o.fromBufferAttribute(m.geometry.attributes.position, i); m.applyBoneTransform(i, o); return o.applyMatrix4(m.matrixWorld); };
/* the spot that lies best for a mouth at x, y, z. from: where the attacker stands. Under a giant there is skin on every side, so there the nearest to the mouth is the best */
export function spot(body, x, y, z, fx, fz, S, hi = 99) {
  const l = body && spots(body), m = body?.mesh; if (!l?.length) return -1; body.g.updateMatrixWorld(true); let best = -1, bs = 1e9; const f = x - fx, g = z - fz, n = hyp(f, g) || 1;
  for (const [i, hd] of l) { at(m, i, v0); const a = ((v0.x - fx) * f + (v0.z - fz) * g) / n, s = abs((v0.x - fx) * g - (v0.z - fz) * f) / n, c = (body.all9 ? (a < n * .8 ? (n * .8 - a) * .7 : (a - n * .8) * 1.15) : a * 1.15) + s * 1.3 + abs(v0.y - y) * .9 + max(0, v0.y - hi) * 4 + (hd ? .10 * S : 0); if (c < bs) { bs = c; best = i; } } return best;
}
/* where that spot is now. Bodies without a skin of their own have a ball */
export function where(b, i, from, o) { const m = b.body?.mesh; if (i >= 0 && m) { b.body.g.updateMatrixWorld(true); return at(m, i, o); } if (b.body?.touch9) return b.body.touch9(b, from, o); /* a tank: the nearest place on its steel */ const r = (b.K?.r || .4) * .6, d = hyp(from.x - b.x, from.z - b.z) || 1; return o.set(b.x + (from.x - b.x) / d * r, (b.y ?? height(b.x, b.z)) + .5 * (b.size || 1), b.z + (from.z - b.z) / d * r); }
/* ---- the neck: called at the end of lizard(), or in the middle of the pose of a hydra. A neck gets longer only a little (LONG): what is still missing the whole body does, it leans up or down, rears and jumps ---- */
const LONG = 1.40, tip = (o, m, H) => o.copy(m).applyQuaternion(H.quaternion).add(H.position);
/* how far the body leans for a spot that is this much higher than its teeth (in body sizes). up is plus */
const lean = (b, up) => up > .22 ? min(.55, (up - .22) * .62) : up < -.12 ? -min(b?.bip ? .55 : .16, (-up - .12) * (b?.bip ? .75 : .30)) : 0;
/* the body goes up at once and falls like anything that jumps */
const hop = (b, y, dt) => { const h = b.hp9 || 0; if (y >= h - .001 || y < 0) { b.hp9 = y; b.hv9 = 0; } else { b.hv9 = (b.hv9 || 0) + 21 * dt / b.g.scale.y; b.hp9 = max(y, h - b.hv9 * dt); } return b.hp9; };
export function reach(b, a, dt = .016) {
  const A = a.aim, B = b.b, H = B.head, N = B.neck, C = B.chest, R0 = b.rest0, m = v0.set(0, TEETH - R0.head.y, 1.08 - R0.head.z).multiply(H.scale);
  if (!A || A.w < .003) { b.aim9 = null; if (!a.bite && !a.down && !a.dead) { b.nl9 = H.position.distanceTo(C.position); b.nt9 = tip(v1, m, H).y; } if (b.hp9) b.in.position.y += hop(b, 0, dt); return; }
  if (A.tl) { b.in.rotation.x -= A.tl; b.in.position.y -= (A.tl > 0 || b.bip ? b.rest.hfL.z : b.rest.ffL.z) * sin(A.tl); }
  b.in.updateWorldMatrix(true, false); const goal = b.in.worldToLocal(v5.copy(A.p)), open = (a.gape || 0) * .46; m.z = (A.mz - R0.head.z) * H.scale.z; m.applyAxisAngle(X, open);
  tip(v1, m, H); goal.sub(v1); goal.x = clamp(goal.x, -.62, .62); goal.y = clamp(goal.y, -1.2, 2.8); goal.z = clamp(goal.z, -.62, .80); goal.multiplyScalar(A.w);
  const L = max(LONG * b.rest.head.distanceTo(b.rest.chest), min(1.12 * (b.nl9 || 0), 1.48 * b.rest.head.distanceTo(b.rest.chest))), d9 = b.aim9 ||= V(); d9.copy(goal); d9.y = min(d9.y, .30); v3.copy(H.position).add(d9).sub(C.position); if (v3.length() > L) { v3.setLength(L); d9.copy(C.position).add(v3).sub(H.position); }
  v4.copy(goal).sub(d9); v4.x = clamp(v4.x, -.25, .25); v4.z = clamp(v4.z, -.20, .38); v4.y = hop(b, clamp(v4.y, -.14, 2.4), dt); b.in.position.add(v4.applyQuaternion(b.in.quaternion)); goal.copy(v1).add(d9); const ny = max(0, -d9.z) * .30;
  for (let k = 0; k < 3; k++) { const e = v2.copy(goal).sub(tip(v1, m, H)); v3.copy(H.position).sub(C.position); const l0 = v3.length() || 1; H.position.add(e); N.position.addScaledVector(e, .46); C.position.addScaledVector(e, .09); if (B.belly) B.belly.position.addScaledVector(e, .03); v4.copy(H.position).sub(C.position); const l1 = v4.length() || 1; q0.setFromUnitVectors(v3.divideScalar(l0), v4.divideScalar(l1)); q1.copy(I).slerp(q0, .50); H.quaternion.premultiply(q1); q1.copy(I).slerp(q0, .85); N.quaternion.premultiply(q1); }
  H.position.add(v2.copy(goal).sub(tip(v1, m, H))); N.position.y += ny; v3.copy(H.position).sub(C.position); if (v3.length() > L * 1.03) { v4.copy(v3).setLength(L * 1.03).sub(v3); H.position.add(v4); N.position.addScaledVector(v4, .46); } b.j('jaw', 'head', (a.gape || 0) * .92 + .015, 0, 0);
}
/* ---- the shape of a bite over time. u: 0..1, n: 0 left, 1 right, 2 from above, c: the moment the teeth arrive, far: 1 for a bite into the air ---- */
export const strike = (u, n, flip, c, far) => { const s = (n === 1) !== !!flip ? -1 : 1, fin = n === 2, a = smooth(-.02, c * .46, u), b = smooth(c * .44, c, u), g = smooth(c - .09, c + .03, u), r = smooth(c + .16, c + .52, u), top = far ? 1.05 : .62; return { bite: (-.62 * a + b * (top + .62)) * (1 - r), gape: a * (1 - g * (far ? 1 : .80)) * (1 - r), side: fin ? 0 : (-.85 * a + b * (far ? 1.75 : 1.15)) * s * (1 - r), over: fin ? a * (1 - b) : 0, down: fin ? b * (1 - r) * .40 : b * (1 - r) * .08 }; };
export const HIT = [.33, .33, .315]; // the moment of contact of bites 1, 2 and 3, as a part of the bite
/* ---- the bite of the player ---- */
const c = { b: null, i: -1, c: .33, w: 0, p: V(), p0: V(), aim: { p: V(), w: 0, mz: 1.08 }, need: 99, hit: 0, ok: 0, cap: 9, top: 0, tl: 0, va: 0, bd: null }; export const bite = c;
/* how far the teeth are from the middle of the body when the neck is at ease, in body sizes */
const long = b => b.rest.head.z + (1.08 - b.rest0.head.z) * b.b.head.scale.z + .13;
export function begin(b, n) { c.b = b; c.i = -2; c.c = c.c0 = HIT[n]; c.w = 0; c.hit = c.ok = c.bl = 0; c.need = 99; c.n = n; c.cap = 9; c.top = c.tl = c.va = 0; }
export function off() { c.b = null; c.w = 0; c.hit = 0; }
/* once per step before the body moves. Gives the speed towards the animal, or null when there is nothing in reach */
export function drive(me, body, dt, fast, near) {
  const b = c.b, S = me.size; if (!b || b.state === 'gone' && !c.hit) return null; const d = hyp(b.x - me.pos.x, b.z - me.pos.z), u = 1 - me.bite / me.bdur, t = u * me.bdur, L = long(body) * S;
  const i9 = c.i, px = c.p.x, pz = c.p.z; c.bd = body; if (c.i === -2 || !c.hit && c.t9 !== (u * 6 | 0)) { c.t9 = u * 6 | 0; const f = (b.x - me.pos.x) / (d || 1), g = (b.z - me.pos.z) / (d || 1), r = min(L, d), hy = (b.y ?? height(b.x, b.z)); if (b.K.boss && b.body) b.body.all9 = 1; c.i = spot(b.body, me.pos.x + f * r, mix(me.pos.y + .50 * S, hy + .62 * (b.K.body ? .5 : 1) * (b.size || 1), .45), me.pos.z + g * r, me.pos.x, me.pos.z, S, me.pos.y + 1.05 * S); }
  where(b, c.i, me.pos, c.p); const h = hyp(c.p.x - me.pos.x, c.p.z - me.pos.z), up = (c.p.y - me.pos.y) / S - (body.nt9 ?? .5), low = clamp(-up, 0, .5), tl = lean(body, up), n9 = c.need; c.tl = tl; c.need = h - (L * cos(tl) - ((body.nt9 ?? .5) * sin(tl) + low * .35 * (tl < 0 ? .5 : 1)) * S); c.bl = c.need > 0 && u > .2 && n9 - c.need < dt * 1.5 ? c.bl + dt : 0; c.last = b;
  // an animal that the old, blind bite would already hit is caught up with, also when it runs away
  const nr = near(b); if (i9 === c.i && dt > 0) c.va = mix(c.va, clamp(((c.p.x - px) * (b.x - me.pos.x) + (c.p.z - pz) * (b.z - me.pos.z)) / (d || 1) / dt, 0, 9), .5); c.top = nr ? 9 + 14 * S + c.va : 0; const sp = max(fast, c.top), tw = c.c0 * me.bdur - t, tn = c.need > 0 ? c.need / sp : 0; c.c = min(clamp(max(c.c0, u + tn / me.bdur * .9), c.c0, .52), c.cap); return c.need / max(.045, max(tw, tn)) + (nr ? c.va : 0);
}
/* how fast a lunge starts and how much later it fades for this size, so that a bite lands from as far as it always did */
export const pace = S => .80 + .16 * clamp((.95 - S) / .53);
export const late = S => .030 + .050 * clamp((.95 - S) / .53);
/* the teeth are there, or there is no more time to wait: WAIT seconds after the animal came into range, or the last step in which a bite still counts (.92) */
/* the bite has found its animal (it stays the one it goes for, if that is close enough). near: is it in range? Gives it back in the step in which the teeth arrive */
const big9 = b => b.K.boss || b.kind === 'king'; export function latch(all, near9, u, dt, me) { const near = b => near9(b) || b === c.b && c.i >= 0 && c.need < .12 * me.size + .04 && !b.dead && b.state !== 'gone' && !(b.air > 1.6); if (c.ok && (c.b.dead || c.b.state === 'gone')) c.ok = 0; if (!c.ok) { const b = c.b && near(c.b) ? c.b : all.find(q => near(q) && !(big9(q) && c.b && c.b !== q && !big9(c.b) && !c.b.dead && c.b.state !== 'gone' && u < .74)); /* you went for a small animal: a giant next to it does not get into the way of your teeth */ if (!b) return []; if (b !== c.b) { c.b = b; c.i = -2; c.need = 99; } c.ok = 1; c.cap = u + WAIT / me.bdur; } return there(u, dt, me) ? [c.b] : []; }
export const WAIT = .05, there = (u, dt, me) => { const e = u + dt / me.bdur * .5; return e >= min(c.cap, .92 - dt / me.bdur * .5) || e >= c.c && c.need < .12 * me.size + .02 || e >= c.c0 && c.bl > .03; };
/* the bitten animal lets the jaws come closer than its circle (a small one that bites up into a belly goes under it), and pushes the body out softly afterwards */
export const close = (b, me) => b === c.b && me.bite > 0 ? c.tl > .3 ? .54 : .74 : 1, push = (b, me, n, dt) => b === c.last ? min(n, dt * (3 + me.speed)) : n;
/* once per step for the pose: how far the neck follows the spot. Lets go when the bite is over */
export function pose(me, dt) {
  const u = me.bite > 0 ? 1 - me.bite / me.bdur : 1, b = c.b, A = c.aim; if (!b || me.bite <= 0) { A.w = max(0, A.w - dt * 9); A.tl = c.tl * A.w; if (!me.bite) c.b = null; return A.w > 0 ? A : null; }
  if (b.state !== 'gone') where(b, c.i, me.pos, c.p); if (u < c.c) c.p0.copy(c.p); A.p.copy(c.p).sub(c.p0).clampLength(0, .30 * me.size).add(c.p0); A.mz = mix(1.03, 1.09, clamp((b.K.r || .4) * (b.size || 1) / me.size * 1.4)); A.w = u < c.c ? (c.need < 1.2 * me.size ? smooth(c.c * mix(.40, .12, clamp(abs(c.tl) * 4)), c.c - .01, u) : 0) : 1 - smooth(c.c + .10, c.c + .30, u); A.tl = c.tl * A.w; return A.w > .003 ? A : null;
}
/* the middle of the open mouth, in the world */
export const mouth = (b, o = V()) => { const r = b.rest0.jaw; b.g.updateMatrixWorld(true); return b.b.jaw.localToWorld(o.set(0, TEETH - r.y + .01, 1.12 - r.z)); };
/* ---- a rival or a King that snaps at the player: its teeth reach the hide as well ---- */
export function foe(b, me, body) {
  const q = b.du, A = b.aim9 ||= { p: V(), w: 0, mz: 1.08, i: -2 }; if (!q || q.m !== 'snap' && q.m !== 'snap2' || q.hit === 2 || q.hit === 3) { A.i = -2; A.w = max(0, A.w - .12); return A.w > .003 ? A : null; }
  const M = q.m === 'snap' ? [.40, .17, .36] : [.20, .16, .46], t = q.t - M[0] * q.k; if (t < 0) { A.i = -2; A.w = 0; return null; }
  if (A.i === -2) { const S = b.size, d = hyp(me.pos.x - b.x, me.pos.z - b.z) || 1, r = min(d, 1.3 * S); if (d > 1.5 * S + .9 * me.size) return null; A.i = spot(body, b.x + (me.pos.x - b.x) / d * r, me.pos.y + .42 * me.size, b.z + (me.pos.z - b.z) / d * r, b.x, b.z, S, b.y + 1.05 * S); if (A.i < 0) return null; }
  body.g.updateMatrixWorld(true); at(body.mesh, A.i, A.p); A.w = smooth(0, M[1] * .42, t) * (1 - smooth(M[1] + .10, M[1] + .24, t)); A.tl = lean(b.body, (A.p.y - b.y) / b.size - (b.body.nt9 ?? .5)) * A.w; return A.w > .003 ? A : null;
}
/* ---- the light of a hit: along the outline and round the wound. The skin keeps its own colours. It is gone in a tenth of a second ---- */
const WARM = [1, .86, .70], RED = [1, .16, .07];
export function lightUp(b, o, me, time, el) {
  const u = b.body?.u?.wnd; if (!u) return; const soft = o.dot || o.magic; if (soft && time - (b.hlT ?? -9) < .5) return; b.hlT = time; const c = el || WARM, S = b.size || 1, p = b.wp9; if (p) { u.value.set(p.x, p.y, p.z, 1); b.wp9 = null; } else { const d = hyp(me.pos.x - b.x, me.pos.z - b.z) || 1, r = (b.K.body ? .22 * S : b.K.r * .7); u.value.set(b.x + (me.pos.x - b.x) / d * r, b.y + (b.air || 0) + (b.K.body ? .42 : .62) * S, b.z + (me.pos.z - b.z) / d * r, 1); }
  b.hl9 = soft ? .32 : o.big ? 1 : .85; b.body.u.wnc.value.set(...c, .30 + (b.K.body ? .26 : .55 * b.K.r) * S);
}
/* pushed n metres that way: it slides there, it does not jump */
export const shove = (b, a, n) => { b.sv9 = { x: sin(a) * n * 6, z: cos(a) * n * 6, t: 1 }; };
export function dim(b, dt) { const s = b.sv9; if (s) { const q = slide(b.x, b.z, s.x * dt, s.z * dt, b.K.r, .5), f = exp(-6 * dt); b.x = q[0]; b.z = q[1]; s.x *= f; s.z *= f; if ((s.t -= dt) < 0) b.sv9 = null; } if (!(b.hl9 > 0)) return; b.hl9 = max(0, b.hl9 - dt * 12.5); const u = b.body?.u?.wnd; if (u) u.value.w = b.hl9 * (1 + 1.3 * U.night.value); }
/* the same on the player, in red, and a mark at the edge of the picture on the side the hit came from */
export function struck(me, body, b, part) { const d = hyp(b.x - me.pos.x, b.z - me.pos.z) || 1, r = .28 * me.size; body.u.wnd.value.set(me.pos.x + (b.x - me.pos.x) / d * r, me.pos.y + .42 * me.size, me.pos.z + (b.z - me.pos.z) / d * r, 1); body.u.wnc.value.set(...RED, .55 * me.size); me.hl9 = 1; me.from9 = { x: b.x, z: b.z, t: 0, k: clamp(.24 + part * 2.0, .24, .72) }; }
export function mark(me, body, cam, F, dt) { if (me.hl9 > 0) { me.hl9 = max(0, me.hl9 - dt * 10); body.u.wnd.value.w = me.hl9 * .9; } const m = me.from9, o = F.dir ||= [0, 0, 0]; if (!m) { o[2] = 0; return; } m.t += dt; if (m.t > .55) { me.from9 = null; o[2] = 0; return; } v0.set(m.x - me.pos.x, 0, m.z - me.pos.z).transformDirection(cam.matrixWorldInverse); const l = hyp(v0.x, v0.z) || 1; o[0] = v0.x / l; o[1] = -v0.z / l; o[2] = m.k * 1.1 * smooth(-.004, .012, m.t) * (1 - smooth(.12, .55, m.t)); }
/* the part of the skin shader that shows it */
export const GLOW = 'if(wnd.w>.01){vec3 pw9=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);float rim9=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.2),g9=smoothstep(wnc.w,0.,distance(pw9,wnd.xyz));totalEmissiveRadiance+=wnc.rgb*wnd.w*(rim9*.85+g9*g9*1.5);}';
/* ---- the tail strike ---- */
export const spin = w => 1 - (1 - w) ** 2.3; // fast at first: it passes in front after a little more than a tenth of a second
let was = null;
/* where the tail is now. Gives back a test: has it just passed this animal? */
export function sweep(me, body, w, puff, last) {
  if (!w) { was = null; return null; } body.g.updateMatrixWorld(true); const S = me.size, e = body.b.t5.getWorldPosition(v0), n = body.b.t3.getWorldPosition(v1), a = Math.atan2(e.x - me.pos.x, e.z - me.pos.z), tip = e.clone().addScaledVector(v2.copy(e).sub(n), .5); let from = was === null || w < .03 ? a : was, d = a - from; while (d > Math.PI) d -= 6.28318; while (d < -Math.PI) d += 6.28318; was = a;
  if (w > .04 && w < .7) puff(tip.x, tip.z, 1, { size: .55 * S, s: .15, v: .7 });
  const lo = min(0, d) - .30, hi = max(0, d) + .30; return (x, z) => { let q = Math.atan2(x - me.pos.x, z - me.pos.z) - from; while (q > Math.PI) q -= 6.28318; while (q < -Math.PI) q += 6.28318; return last || q > lo && q < hi && w > .02; };
}
