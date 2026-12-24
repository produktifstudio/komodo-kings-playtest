// What a body does by itself: the tail and the head follow late and swing out, it breathes, blinks, looks around, shifts its weight, flicks its tail,
// and when it dies it buckles, tips over and comes to rest on the ground. beasts.js asks for these numbers and turns them into bones.
import * as T from 'three';
import { V, clamp, mix, smooth, rnd, height } from './island.js';
const { sin, cos, abs, min, max, PI, exp, sqrt, asin } = Math, wrap = d => { d %= 6.28318; return d > PI ? d - 6.28318 : d < -PI ? d + 6.28318 : d; };
/* a spring: S holds [where, how fast] pairs. f swings a second, z how soon it calms down (1: no swing) */
const spr = (S, i, to, f, z, dt) => { const w = f * 6.283, h = dt / 2; for (let q = 0; q < 2; q++) { S[i + 1] += ((to - S[i]) * w * w - 2 * z * w * S[i + 1]) * h; S[i] += S[i + 1] * h; } return S[i]; };
/* o: size, speed, curve or lean (how hard it turns), jx (a hit from the side), still 0..1 */
export function life(b, dt, size, speed, bend, jx, still) {
  const L = b.li9 ||= { s: new Float32Array(20), sp: speed, ac: 0, bp: rnd(6.28), ef: 0, br: 0, ba: .5, gy: 0, gp: 0, ty: 0, tp: 0, gt: rnd(2), wt: 0, ws: 0, wn: rnd(5), ft: rnd(6), fk: 0, fs: 1, flick: 0, bl: rnd(4), lid: 1, t1: 0, t2: 0, t3: 0, sur: 0, h1: 0, h2: 0 }, d = min(dt, .04); if (d <= 0) return L; const S = L.s, q = 1 / sqrt(sqrt(max(.15, size)));
  const ac = clamp((speed - L.sp) / d, -30, 30) / (9 * sqrt(size)); L.sp = speed; L.ac += (clamp(ac, -1, 1) - L.ac) * (1 - exp(-d * 11)); L.sur = spr(S, 0, L.ac, 2.0 * q, .42, d);
  L.t1 = spr(S, 2, bend, 2.5 * q, .55, d); L.t2 = spr(S, 4, L.t1, 2.2 * q, .45, d); L.t3 = spr(S, 6, L.t2, 2.0 * q, .40, d); L.h1 = spr(S, 8, jx, 5 * q, .45, d); L.h2 = spr(S, 10, L.h1, 4.2 * q, .38, d);
  const go = Math.max(clamp(speed / 6), b.pant9 || 0); L.ef += (go - L.ef) * (1 - exp(-d * (go > L.ef ? .35 : .16))); L.bp += d * 6.283 * (.30 + L.ef * 1.25) * q; L.br = sin(L.bp); L.ba = .6 + L.ef * 1.1;
  if ((L.gt -= d) < 0) { const far = rnd() < .65; L.ty = far ? rnd(-.75, .75) : 0; L.tp = far ? rnd(-.16, .20) : 0; L.gt = rnd(.7, far ? 2.4 : 4.5); } const e = 1 - exp(-d * 9 * q); L.gy += (L.ty * still - L.gy) * e; L.gp += (L.tp * still - L.gp) * e;
  if ((L.wn -= d) < 0) { L.wn = rnd(3, 8); L.wt = rnd() < .3 ? 0 : L.wt > 0 ? rnd(-1, -.4) : rnd(.4, 1); } L.ws = spr(S, 12, L.wt * still, .45 * q, .85, d);
  if ((L.ft -= d) < 0) { L.ft = rnd(2.2, 8); L.fk = 1; L.fs = rnd() < .5 ? -1 : 1; } L.fk = max(0, L.fk - d * 1.1 * q); L.flick = sin((1 - L.fk) * 9.42) * L.fk * L.fs;
  if ((L.bl -= d) < -.15) L.bl = rnd() < .2 ? .12 : rnd(1.5, 5.5); L.lid = L.bl < 0 ? max(.07, abs(L.bl + .075) / .075) : 1; return L;
}
export const lids = (b, k, wide = 0) => { const w = 1 + .16 * wide; for (const e of b.eyes) { const y = e.y9 ||= e.scale.y; if (e.x9 !== w) { e.x9 = w; e.scale.x = e.scale.z = y * w; } e.scale.y = y * k * w; } if (b.fur9?.fL) b.fur9.fL.value = b.dy9 ? 1 - k : 0; }; // wide: how frightened, 0 to 1
/* swells a bone with the breath, whatever size its shape gave it */
export function breathe(b, n, x, y) { const c = b.b[n].scale, M = (b.bs9 ||= {})[n] ||= { x: 1, y: 1, wx: NaN, wy: NaN }; if (c.x !== M.wx || c.y !== M.wy) { M.x = c.x; M.y = c.y; } c.x = M.wx = Math.fround(M.x * (1 + x)); c.y = M.wy = Math.fround(M.y * (1 + y)); }
/* half the width of the trunk, how high its middle is, half the width of the skull: measured from the skin, once for every model */
export function girth(j) {
  if (j.gi9) return j.gi9; const p = j.geo.attributes.position, si = j.geo.attributes.skinIndex, sw = j.geo.attributes.skinWeight, names = j.bones.map(b => b[0]), t = [], h = [], y = []; for (let i = 0; i < p.count; i += 2) { let m = 0; for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > sw.getComponent(i, m)) m = q; const n = names[si.getComponent(i, m)]; if (/^(pelvis|chest|body|belly|hip)$/.test(n)) { t.push(abs(p.getX(i))); y.push(p.getY(i)); } if (n === 'head') h.push(abs(p.getX(i))); }
  const at = (l, k) => (l.sort((a, b) => a - b), l[Math.floor((l.length - 1) * k)] || .1); return j.gi9 = { w: at(t, .96), y: (at(y, .04) + at(y, .96)) / 2, y0: at(y, .03), h: at(h, .75) };
}
/* dying: t seconds since. Gives how far it has buckled, tipped and gone limp. It runs back when somebody lives again */
export function dying(b, dt, on, s, heavy) {
  let D = b.dy9; if (!D) { if (!on) return null; D = b.dy9 = { x: b.g.position.x, z: b.g.position.z, t: 0, s, buck: 0, tip: 0, limp: 0, head: 0 }; } if (!on && Math.hypot(b.g.position.x - D.x, b.g.position.z - D.z) > 1.5) { b.dy9 = null; return null; } D.x = b.g.position.x; D.z = b.g.position.z; D.t = on ? min(3, D.t + dt) : min(1, D.t) - dt * 1.7; if (D.t <= 0) { b.dy9 = null; return null; }
  const T0 = .08, T1 = .34 * heavy, u = clamp((D.t - T0) / T1), v = max(0, D.t - T0 - T1); D.buck = smooth(0, .20 * heavy, D.t); D.tip = u * (.30 + .70 * u) - .085 * exp(-v * 7) * abs(sin(v * 13)); D.limp = smooth(.12, .75 * heavy, D.t); D.head = smooth(.10, .16 + T1 * 1.25, D.t) - .16 * exp(-max(0, D.t - .16 - T1 * 1.25) * 7) * abs(sin(max(0, D.t - .16 - T1 * 1.25) * 12)); D.kick = D.t > .55 ? exp(-(D.t - .55) * 2.2) * sin(D.t * 21) * .10 : 0; return D;
}
/* tips the whole body over the side it falls to, and lays it along the slope */
export function lay(b, D, to = 1.5, k = 1, w, mid) { const G = girth(b.j9), g = b.g, a = D.tip * to, S = g.scale.x, W = (w ?? G.w) * .90, Y = mid ?? G.y, l = .5 * S + .2, sy = sin(g.rotation.y), cy = cos(g.rotation.y), x = g.position.x, z = g.position.z; b.in.rotation.set(0, 0, D.s * a); b.in.position.set(D.s * Y * .5 * sin(a), W * sin(a) * k - Y * .30 * D.buck * cos(a), 0); g.rotation.z = Math.atan2(height(x + cy * l, z - sy * l) - height(x - cy * l, z + sy * l), 2 * l) * D.tip; }
/* how steep the ground is under something, along its body and across it */
export const slant = (g, l) => { const s = sin(g.rotation.y), c = cos(g.rotation.y), x = g.position.x, z = g.position.z; return [-Math.atan2(height(x + s * l, z + c * l) - height(x - s * l, z - c * l), 2 * l), Math.atan2(height(x + c * l, z - s * l) - height(x - c * l, z + s * l), 2 * l)]; };
/* how far a neck of this length has to bend so that the head lies on the ground */
export const drop = (b, n = 'neck') => { const G = girth(b.j9), R = b.rest0; return asin(clamp((G.w * .9 - G.h) / max(.05, R.head ? R.head.distanceTo(R[n]) : .2), 0, .75)); };
/* the nearest thing worth a look, as an angle from straight ahead, and how much it matters */
const E = { a: 0, k: 0 }; export function eyeing(me, list, dt, busy) { let best = null, bs = 1; const S = me.size, R = 7 + 3 * S; for (const b of list) { if (b.dead && !(b.meat > 0) || b.state === 'gone' || b.lift > 6) continue; const dx = b.x - me.pos.x, dz = b.z - me.pos.z, d = Math.hypot(dx, dz); if (d > R) continue; const a = abs(wrap(Math.atan2(dx, dz) - me.yaw)); if (a > 1.9) continue; const s = d / R + a * .28 + (b.dead ? .35 : 0) - (b === E.b ? .15 : 0); if (s < bs) { bs = s; best = b; } } E.b = best; const e = 1 - exp(-dt * 7), to = best ? clamp(wrap(Math.atan2(best.x - me.pos.x, best.z - me.pos.z) - me.yaw), -1.2, 1.2) : 0; E.k += ((best && !busy ? 1 : 0) - E.k) * (1 - exp(-dt * 4)); if (best) E.a += (to - E.a) * e; return E; }
/* a komodo in any shape: the four-legged ones sink on their belly with the legs out, the ones on two legs fall on their side */
export const under = b => { if (b.ud9 && b.ug9 === b.len) return b.ud9; b.ug9 = b.len; const G = girth(b.j9), at = n => b.rest[n].y + (G.y0 - b.rest0[n].y) * b.b[n].scale.y; return b.ud9 = max(.02, min(at('belly'), at('chest'), at('hip'))); };
export const drape = (b, D) => b.bip ? lay(b, D, 1.42, 1, girth(b.j9).w * b.b.belly.scale.x, b.rest.hip.y) : lay(b, D, .24, .5, girth(b.j9).w * b.b.belly.scale.x, .10);
