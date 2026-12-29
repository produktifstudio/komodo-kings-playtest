// The hunters' jeep: it brings a part of the squad, lets them jump out, and then its gunner keeps his distance. No ramming.
// b.jp holds everything a jeep remembers: k = drive, drop, cover or flee, men = who still sits in it, y p r = the body on its springs. The model itself is Car in elite.js.
// In here x is left, y is up, z is where the car or the man faces.
import * as T from 'three';
import { V, clamp, mix, smooth, rnd, height, wet, near, slide, clear, slope } from './island.js';
import * as A from './sound.js';
import * as EL from './elements.js';
import * as PP from './people.js';
import * as GT from './gait.js';
import * as FL from './flash.js';
import { far as seen9 } from './laws.js';
import * as RE from './react.js';
import * as RO from './road.js';
import { rut, soft } from './scars.js'; import * as CL from './clash.js';
const { sin, cos, abs, min, max, exp, hypot: hyp, atan2, PI } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
const J = b => b.jp ||= { k: 'drive', t: 0, men: [], gc: 1.6, y: undefined, vy: 0, p: 0, vp: 0, r: 0, vr: 0, acc: 0, yr: 0, lat: 0, dry: 0, hit: 0, wy: [0, 0, 0, 0] };
const far = (b, x, z) => hyp(b.x - x, b.z - z), hear = b => clamp(1.25 - far(b, me.pos.x, me.pos.z) / 48);

/* ---------- people as a list of numbers: hips, hips turn, chest, head, two feet, two hands, gun. Two lists mix, so nobody ever jumps from one pose to the next ---------- */
// p hips x y z | q hips turn | c chest | h head | l r feet x y z, tip | m n left and right hand x y z | g gun x y z, turn x y z
const KEY = 'pqchlrmng'; export const to9 = (a, b, k, o = {}) => { for (const n of KEY) o[n] = a[n].map((v, i) => mix(v, b[n][i], k)); return o; }, flip = f => ({ p: [-f.p[0], f.p[1], f.p[2]], q: [f.q[0], -f.q[1], -f.q[2]], c: [f.c[0], -f.c[1], -f.c[2]], h: [f.h[0], -f.h[1], -f.h[2]], l: [-f.r[0], f.r[1], f.r[2], f.r[3]], r: [-f.l[0], f.l[1], f.l[2], f.l[3]], m: [-f.n[0], f.n[1], f.n[2]], n: [-f.m[0], f.m[1], f.m[2]], g: [-f.g[0], f.g[1], f.g[2], f.g[3], -f.g[4], -f.g[5]] });
const eu = new T.Euler(0, 0, 0, 'YXZ'), qf = new T.Quaternion(), a9 = V(), b9 = V(), c9 = V(), bare = { dip: 0, short: 0, leg: 1 };
export function fig(B, o) {
  const N = B.b, R = B.rest, pe = N.pelvis; pe.position.set(...o.p); pe.quaternion.setFromEuler(eu.set(...o.q, 'YXZ')); B.j('chest', 'pelvis', ...o.c); B.j('head', 'chest', ...o.h);
  for (const [s, f, x] of [['L', o.l, 1], ['R', o.r, -1]]) GT.limb(B, 'th' + s, 'sh' + s, 'ft' + s, 'pelvis', a9.set(f[0], f[1], f[2]), qf.setFromEuler(eu.set(f[3], x * .15, 0, 'YXZ')), b9.set(x * .25, .1, 1).applyQuaternion(pe.quaternion), 1, .03, bare, false);
  B.gun.position.set(o.g[0], o.g[1], o.g[2]); B.gun.quaternion.setFromEuler(eu.set(o.g[3], o.g[4], o.g[5], 'YXZ')); const ch = N.chest; PP.arm(B, 'L', 1, c9.set(...o.m), b9.set(.7, -.9, -.4).applyQuaternion(ch.quaternion), ch.quaternion, 0); PP.arm(B, 'R', -1, c9.set(...o.n), b9.set(-.7, -.9, -.4).applyQuaternion(ch.quaternion), ch.quaternion, 0);
}
/* on the rim of the bed, boots on the wing, one hand on the bar. This is the man on the left (x > 0), the other one is his mirror */
export const SIT = { p: [-.04, .47, -.15], q: [-.10, 0, 0], c: [.24, .05, 0], h: [-.10, .25, 0], l: [.13, .09, .14, 0], r: [-.12, .09, .10, 0], m: [.10, .66, .30], n: [-.20, .84, -.20], g: [.02, .66, .20, -.55, 1.15, .1] },
  STAND = { p: [-.03, .80, -.10], q: [.22, 0, 0], c: [.24, 0, 0], h: [-.30, .1, 0], l: [.12, .09, .08, 0], r: [-.11, .09, .00, 0], m: [.24, .98, .28], n: [-.22, 1.10, -.18], g: [.16, .98, .24, -.35, .9, .1] },
  AIR = { p: [0, .98, .02], q: [.12, .1, 0], c: [.14, 0, .05], h: [.05, 0, 0], l: [.16, .34, .22, .1], r: [-.14, .22, -.14, .5], m: [.46, 1.34, .16], n: [-.40, 1.18, .02], g: [-.36, 1.18, .10, -.4, .3, 0] },
  LAND = { p: [0, .60, -.10], q: [.42, 0, 0], c: [.30, 0, 0], h: [-.45, 0, 0], l: [.17, .09, .16, 0], r: [-.15, .09, -.12, 0], m: [.10, .74, .42], n: [-.14, .78, .22], g: [-.06, .80, .26, .15, .75, 0] };
const DRIVE = { p: [0, .62, 0], q: [-.12, 0, 0], c: [.16, 0, 0], h: [-.04, 0, 0], l: [.11, .46, .44, .2], r: [-.11, .46, .46, .2], m: [.16, .84, .33], n: [-.16, .84, .33], g: [0, .4, 0, 0, 0, 0] },
  GUN = { p: [0, .86, -.06], q: [.16, 0, 0], c: [.24, -.05, 0], h: [-.30, .05, 0], l: [.17, .09, .10, 0], r: [-.17, .09, -.16, 0], m: [.10, 1.05, .20], n: [-.10, 1.05, .20], g: [0, .4, 0, 0, 0, 0] },
  THROWN = { p: [0, .95, 0], q: [0, 0, 0], c: [-.30, .1, 0], h: [.35, 0, 0], l: [.24, .42, .20, .5], r: [-.20, .26, -.10, .7], m: [.58, 1.52, .10], n: [-.60, 1.36, .14], g: [-.58, 1.34, .22, -.5, .4, .3] };
/* the driver at his wheel and the man behind the gun. They lean against the turn, the kick runs through his shoulders. s: steer, k: kick, l: lean sideways, f: lean to the front, sh: shake */
const tmp = {}; let tick = 0;
export function crew(car, dt, a) {
  const [d, g] = car.crew, t = a.time, l = a.lean || 0, f = a.nod || 0, sh = a.shake || 0, j = sin(t * 31) * sh, i = sin(t * 23 + 1) * sh; let o = to9(DRIVE, DRIVE, 0, tmp); const w = a.steer * 1.5, C = cos(w), S = sin(w); o.m = [.165 * C, .84 + .165 * S * .85, .33 + .165 * S * .5]; o.n = [-.165 * C, .84 - .165 * S * .85, .33 - .165 * S * .5]; o.q[2] = -l * .3; o.c = [.16 - f * .8 + j * .05, a.steer * .12, -l * .8]; o.h = [-.04 + f * .3 - j * .04, a.steer * .45 + (a.back || 0) * .9, l * .5]; o.p[1] += j * .012; fig(d, o);
  o = to9(GUN, GUN, 0, tmp); const k = a.kick || 0, y = 1.01, q = a.pitch || 0; o.m = [.09, y + .03 - .25 * sin(-q), .43 - .23 - k * .03]; o.n = [-.09, y + .03 - .25 * sin(-q), .43 - .23 - k * .03]; const cl = cos(a.aim || 0), sl = sin(a.aim || 0), lx = l * cl - f * sl, lz = f * cl + l * sl; o.p = [lx * -.10, .86 + j * .016 - k * .012 - abs(sh) * .03, -.06 - k * .02 - lz * .10]; o.q = [.16 + k * .03, 0, -lx * .5]; o.c = [.24 - k * .13 - lz * .7 + i * .04, -.05 + k * .05 * (tick++ % 2 ? 1 : -1), -lx * .6]; o.h = [-.30 + k * .10 + lz * .4 - i * .04, .05, lx * .6]; fig(g, o); g.g.rotation.y = a.aim; g.g.position.set(sin(a.aim) * -.42, .92, -1.02 - cos(a.aim) * .44);
}

/* ---------- who sits in it ---------- */
// where the boots of a man stand on the wing, in the space of the car, and where he looks. s: 1 left, -1 right
const SEAT = s => [s * .86, .915, -.88, s * 1.22], out = [], v0 = V(), v1 = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), UP = V(0, 1, 0);
export const flyers = () => out.map(o => o.b), aboard = () => { let n = out.length; for (const b of G.beasts) if (b.K.car && !b.dead && b.state !== 'gone') n += b.jp?.men.length || 0; return n; };
/* they climb in. While they sit they are no targets of their own, so they are not in the list of animals */
export function board(b, l) { const j = J(b); j.spot = goal9; goal9 = null; for (const r of l.slice(0, 2)) { const i = G.beasts.indexOf(r); if (i >= 0) G.beasts.splice(i, 1); r.jp = { s: j.men.length ? -1 : 1, t: -1 }; r.x = b.x; r.z = b.z; r.see = 0; j.men.push(r); } b.body.men9 = j.men; b.body.g.position.set(b.x, height(b.x, b.z), b.z); b.body.g.rotation.set(0, b.yaw, 0, 'YXZ'); seats(b, .001, 0); }
function seats(b, dt, time) {
  const j = b.jp, car = b.body.in; if (!j.men.length) return; car.updateWorldMatrix(true, false); car.getWorldQuaternion(q0);
  for (const r of j.men) { const m = r.jp, S = SEAT(m.s), g = r.body.g, u = m.t < 0 ? 0 : smooth(0, .25, m.t); r.x = b.x; r.z = b.z; g.visible = b.body.g.visible; car.localToWorld(g.position.set(S[0], S[1], S[2])); g.quaternion.copy(q0).multiply(q1.setFromAxisAngle(UP, S[3])); r.body.u.seen.value = b.body.u.seen.value; const o = to9(SIT, STAND, u), l = j.lean || 0, f = j.nod || 0, c = cos(S[3]), e = sin(S[3]), w = j.jolt || 0, n = sin(time * 27 + m.s) * w; o.c[2] -= (l * c - f * e) * .9; o.c[0] -= (f * c + l * e) * .9 - n * .05; o.p[1] += n * .015; o.h[1] += .35 * sin(time * .9 + m.s * 2) * (1 - u); o.h[0] += .06 * sin(time * 1.3 + m.s); const F = m.s > 0 ? o : flip(o); r.body.in.position.set(0, 0, 0); r.body.in.rotation.set(0, 0, 0); r.body.live?.(time + r.body.tk); fig(r.body, F); }
}
/* off he goes: a short arc to the side, knees bent, and then he runs for cover */
export function leap(b, r, far9 = 1.1) {
  const j = b.jp, m = r.jp, g = r.body.g, c = cos(b.yaw) * m.s, f = -sin(b.yaw) * m.s; j.men.splice(j.men.indexOf(r), 1); let x = g.position.x + c * far9, z = g.position.z + f * far9; const q = slide(g.position.x, g.position.z, c * far9, f * far9, .3, .3); if (hyp(q[0] - x, q[1] - z) < .8) [x, z] = q;
  out.push({ b: r, t: 0, T: .45, h: .28, p: g.position.clone(), x, z, y0: atan2(sin(g.rotation.y), cos(g.rotation.y)), q: g.quaternion.clone(), yaw: atan2(c, f), car: b, s: m.s }); A.play('cloth', .3 * hear(b), 1.2);
}
/* thrown out of his seat. from: the man of the crew whose place he takes */
function thrown(b, from, dir, d, turn9) {
  from.g.updateWorldMatrix(true, true); const p = from.b.pelvis.getWorldPosition(V()), r = G.hire('rifle', p.x, p.z, b.squad), i = G.beasts.indexOf(r); if (i >= 0) G.beasts.splice(i, 1); const q = slide(p.x, p.z, sin(dir) * d, cos(dir) * d, .3, .3); r.jp = { t: 0 };
  out.push({ b: r, t: 0, T: .78, h: 1.1, p, x: q[0], z: q[1], tw: 1, y0: b.yaw + from.g.rotation.y, yaw: dir + turn9, S0: from.g.getWorldScale(V()).x, o: from.n === 'driver' ? DRIVE : GUN, car: b }); flyT(out[out.length - 1], 0);
}
const HIP0 = [0, .95, 0], HIP1 = [0, .227, -1.248]; // the hips of a man, standing and flat on his back, see 'down' in humans.js
function flyT(o, u) { // he turns over once in the air and comes down on his back
  const r = o.b, g = r.body.g, inn = r.body.in, a = 4.783 * smooth(0, 1, u) * .35 + 4.783 * u * .65, gy = height(o.x, o.z), F = u < .3 ? to9(o.o, THROWN, smooth(0, .3, u)) : to9(THROWN, THROWN, 0); if (u > .3) { const w = sin(o.t * 17) * .1; F.m[1] += w; F.n[1] -= w; F.l[2] += w; F.r[2] -= w; } const y = mix(o.y0, o.y0 + turn(o.y0, o.yaw), smooth(0, .8, u)), c = [0, 0, 0].map((_, i) => mix(u < .3 ? F.p[i] : HIP0[i], HIP1[i], smooth(.3, 1, u))), s = mix(o.S0, r.size, smooth(0, .6, u)); g.scale.setScalar(s);
  const ex = sin(y) * HIP1[2] * r.size, ez = cos(y) * HIP1[2] * r.size, hx = mix(o.p.x, o.x + ex, u), hz = mix(o.p.z, o.z + ez, u), hy = mix(o.p.y, gy + HIP1[1] * r.size, u) + 4 * o.h * u * (1 - u); inn.rotation.set(a, 0, 0); const P = F.p; inn.position.set(c[0] - P[0], c[1] - (P[1] * cos(a) - P[2] * sin(a)), c[2] - (P[1] * sin(a) + P[2] * cos(a))); g.rotation.set(0, y, 0, 'YXZ'); g.position.set(hx - (sin(y) * c[2] + cos(y) * c[0]) * s, hy - c[1] * s, hz - (cos(y) * c[2] - sin(y) * c[0]) * s); fig(r.body, F); r.yaw = y;
}
/* everybody in the air. Runs once a frame */
export function world(dt) {
  for (let i = out.length - 1; i >= 0; i--) {
    const o = out[i], r = o.b, g = r.body.g; o.t += dt; const u = min(1, o.t / o.T); r.body.live?.(G.time() + r.body.tk);
    if (o.tw) flyT(o, u); else { const y = o.y0 + turn(o.y0, o.yaw) * u, gy = height(o.x, o.z); g.position.set(mix(o.p.x, o.x, u), mix(o.p.y, gy, u * u) + 4 * o.h * u * (1 - u), mix(o.p.z, o.z, u)); q0.setFromAxisAngle(UP, y); g.quaternion.copy(o.q).slerp(q0, smooth(0, .6, u)); const F = u < .4 ? to9(STAND, AIR, smooth(0, .4, u)) : to9(AIR, LAND, smooth(.62, 1, u)); fig(r.body, o.s > 0 ? F : flip(F)); r.yaw = y; }
    if (u < 1) continue; out.splice(i, 1); if (o.car.state === 'gone') { r.drop(); continue; } // a giant comes: all hunters are gone
    r.x = o.x; r.z = o.z; r.home = [o.x, o.z]; g.scale.setScalar(r.size); g.rotation.set(0, r.yaw, 0, 'YXZ'); g.position.y = height(o.x, o.z); r.jp = { was: PP.keep(r), age: 0 }; r.speed = 0; G.beasts.push(r); G.puff(o.x, o.z, o.tw ? 12 : 6, { size: o.tw ? 1.2 : .8, v: 1 });
    if (o.tw) { A.fall(.5 * hear(r)); r.state = 'fight'; r.kv = 0; RE.knock(r, rnd(1.4, 1.9), 0); r.re.dd += .3; r.jp.was.p.set(0, 0, 0); r.jp.was.q.identity(); r.cool = 1.5; /* he lies already */ } else { A.thump(.25 * hear(r)); r.state = 'fight'; r.cool = rnd(.5, 1); r.jp.run = shelter(r, o.car); r.jp.car = o.car; }
  }
}
export const clearAll = () => { for (const o of out) if (o.b.state !== 'gone') o.b.drop(); out.length = 0; };
/* round the car, not through it: the corner to run to first. l is left of the middle, m before it */
const WX = .82, WZ = 1.78;
function around(c9, x, z, u, v) {
  const f = sin(c9.yaw), c = cos(c9.yaw), S = c9.size, H = [(WX + .28) * S, (WZ + .28) * S], P = [(x - c9.x) * c - (z - c9.z) * f, (x - c9.x) * f + (z - c9.z) * c], Q = [(u - c9.x) * c - (v - c9.z) * f, (u - c9.x) * f + (v - c9.z) * c], hit = (p, q) => { let a = 0, b = 1; for (let i = 0; i < 2; i++) { const d = q[i] - p[i], h = H[i] * .97; if (abs(d) < 1e-5) { if (abs(p[i]) > h) return false; continue; } let t = (-h - p[i]) / d, w = (h - p[i]) / d; if (t > w) [t, w] = [w, t]; a = max(a, t); b = min(b, w); } return a < b; }, len = (p, q) => hyp(p[0] - q[0], p[1] - q[1]);
  if (!hit(P, Q)) return null; let best = null, bs = 1e9; for (const i of [1, -1]) for (const k of [1, -1]) { const E = [i * H[0] * 1.04, k * H[1] * 1.04], s = len(P, E) + len(E, Q) + (hit(P, E) ? 9 : 0) + (hit(E, Q) ? 3 : 0); if (len(P, E) > .35 && s < bs) { bs = s; best = E; } } return best && [c9.x + best[0] * c + best[1] * f, c9.z - best[0] * f + best[1] * c];
}
/* a place to fight from: near something solid if there is one, not where another man stands, at the distance he likes */
function shelter(b, car) {
  const R = b.role === 'net' ? 10 : 14, T0 = { t: 2.6, x: b.x, z: b.z }; let bs = -9; for (let i = 0; i < 26; i++) { const a = rnd(6.28), r = rnd(3.5, 9), x = b.x + sin(a) * r, z = b.z + cos(a) * r, d = hyp(x - me.pos.x, z - me.pos.z); if (wet(x, z) > -.2 || slope(x, z) > .6 || !clear(x, z, .45)) continue; let s = -abs(d - R) * .16 - r * .05, h = 0; for (const q of near(x, z)) if (q.r > .3 && hyp(q.x - x, q.z - z) < q.r + 1.3) h = 1; s += h * 1.1; if (far(car, x, z) < 3.4) s -= 1; if (car.body?.wheels && around(car, b.x, b.z, x, z)) s -= 1.1; const w = turn(atan2(x - b.x, z - b.z), atan2(car.x - b.x, car.z - b.z)); if (abs(w) < .7 && far(car, b.x, b.z) < r + 1) s -= 1.4; for (const o of G.beasts) if (o !== b && o.K.man && (hyp(o.x - x, o.z - z) < 3.5 || o.jp?.run && hyp(o.jp.run.x - x, o.jp.run.z - z) < 4)) s -= .9; if (s > bs) { bs = s; T0.x = x; T0.z = z; } } return T0;
}
/* from the jeep to his place, head down. Called by humans.js as long as jp.run is there */
export function dash(b, dt, d) {
  const r = b.jp.run, q = far(b, r.x, r.z), up = b.jp.age > .15; r.t -= dt; /* both feet stay on the ground for a moment, then he runs */ b.see = 1; b.aimK = ease(b.aimK || 0, 0, 9, dt); b.ready = 0; b.stunK = ease(b.stunK || 0, 0, 9, dt); b.kickT = 0; b.t -= dt; b.sT = (b.sT ?? 9) + dt; if (b.state !== 'fight' || r.t < 0 || q < .7 || d < 4) { b.jp.run = null; b.cool = max(b.cool, rnd(.2, .6)); return; }
  if ((b.think -= dt) < 0) { b.think = .1; const c = b.jp.car, e = c?.K?.car && !c.dead && c.state !== 'gone' && far(c, b.x, b.z) < 6 && around(c, b.x, b.z, r.x, r.z); if (e) b.want = atan2(e[0] - b.x, e[1] - b.z); else b.steer(atan2(r.x - b.x, r.z - b.z), min(q, 1.6), min(q, 3.6)); } b.tv = ease(b.tv || 0, clamp(turn(b.yaw, b.want) * 1.6, -1, 1) * 7, 16, dt); b.yaw += b.tv * dt; b.speed = ease(b.speed, up ? b.K.run * smooth(-.3, 1.4, q) : 0, 8, dt); b.sv = ease(b.sv || 0, 0, 6, dt); b.gy = 0; b.shuffle = 0;
}
/* the last pose in the air goes over into the first one on the ground */
export const soft9 = (b, dt) => { const m = b.jp; m.age += dt; PP.settle(b, m.was, smooth(0, .24, m.age)); if (m.age > .24) m.was = null; };

/* ---------- driving ---------- */
/* the best way to go: lines like a fan, looked at a little farther than the brakes need. blind: a driver in panic only sees what is right before him */
const crowd9 = [];
function way(b, to, blind) {
  crowd9.length = 0; for (const o of G.beasts) if (o.K.man && !o.K.car && !o.dead && o.state !== 'gone' && !(o.air > 1) && far(b, o.x, o.z) < 14) crowd9.push(o); let best = -99, w = b.want; const x0 = me.pos.x - b.x, z0 = me.pos.z - b.z, dm = hyp(x0, z0), am = atan2(x0, z0); for (let k = -8; k <= 8; k++) { const a = to + k * .33; let s = cos(k * .33) * (b.jp.rd ? 1.7 : 1) + .40 * cos(turn(b.yaw, a)), h0 = height(b.x, b.z), r0 = 0; for (const r of blind ? [2.6, 5] : [2.6, 5, 8, 12]) { const x = b.x + sin(a) * r, z = b.z + cos(a) * r, i = 1.15 - r * .05; if (wet(x, z) > .05) s -= (r < 6 ? 4 : 2.2) * i; for (const o of crowd9) if (hyp(o.x - x, o.z - z) < 1.7) s -= .9 * i; const h = height(x, z); if (slope(x, z) > .75) s -= .9 * i; if (abs(h - h0) > .6 * (r - r0)) s -= 1.6 * i; h0 = h; r0 = r; if (!clear(x, z, 1.25)) s -= 1.1 * i; if (hyp(x - me.pos.x, z - me.pos.z) < 5.5 + me.size) s -= .9 * i; } if (dm < 9) s -= .8 * max(0, cos(turn(am, a))); if (s > best) { best = s; w = a; } } b.want = w;
}
/* what stands between you and a gun at that place: trees, rocks, a hill. 0 is a free line */
export function shut(x, z) { const X = me.pos.x, Z = me.pos.z, n = Math.ceil(hyp(x - X, z - Z) / 1.1), y0 = me.pos.y + .5 * me.size, y1 = height(x, z) + 2.2; let k = 0; for (let i = 2; i < n; i++) { const t = i / n, u = mix(X, x, t), v = mix(Z, z, t); if (height(u, v) > mix(y0, y1, t)) k++; else for (const o of near(u, v)) if (o.r > .45 && hyp(o.x - u, o.z - v) < o.r * .85 + .1) { k++; break; } } return k; }
/* a place r0 to r1 metres from you, in the picture, that a car can stand on. wide: how far from the middle of the picture */
function place(b, r0, r1, wide, min9 = 0) {
  const go9 = (me.speed || 0) * 1.1, X = me.pos.x + sin(me.yaw) * go9, Z = me.pos.z + cos(me.yaw) * go9, V9 = G.view.yaw, aj = atan2(b.x - X, b.z - Z), dj = far(b, X, Z); let best = null, bs = -99; const F9 = b.jp.map9?.f;
  for (let i = 0; i < 44; i++) { const a = V9 + rnd(-wide, wide), r = rnd(r0, r1), x = X + sin(a) * r, z = Z + cos(a) * r; if (wet(x, z) > -.25 || slope(x, z) > .55 || !clear(x, z, 1.7)) continue; const go = far(b, x, z); if (go < min9 || F9 && RO.reach(F9, x, z) === null) continue; let s = -(min9 ? abs(turn(b.yaw, atan2(x - b.x, z - b.z))) * .35 : 0)  - abs(abs(turn(V9, a)) - .28) * .9 /* beside your own back, not behind it */ - go * .02 - abs(turn(aj, a)) * (dj < 34 ? .5 : .2); s -= min(3, shut(x, z)) * .9; { const u = (b.x + x) / 2, v = (b.z + z) / 2; if (hyp(u - X, v - Z) < 9) s -= 1.2; if (wet(u, v) > 0) s -= .7; } if (s > bs) { bs = s; best = [x, z]; } } return best;
}
/* a car is long: nose and tail stay out of trees and rocks too */
function fend(b) { const f = sin(b.yaw), c = cos(b.yaw), S = b.size; for (const e of [1.0, -1.0]) { const x = b.x + f * e * S, z = b.z + c * e * S; for (const o of near(x, z)) { if (o.low < .4) continue; const p = x - o.x, q = z - o.z, d = hyp(p, q), m = o.r + .70; if (d < m && d > .01) { const k = min(.12, m - d), l = (p * c - q * f) / d; b.x += p / d * k * .7; b.z += q / d * k * .7; b.yaw += l * k * .35 * e; } } } }
/* how fast, how it turns, dust and the marks of the tyres. v: metres a second it wants */
function roll(b, dt, v, w) {
  const j = b.jp, e = turn(b.yaw, w), s = abs(b.speed); b.st9 = ease(b.st9 || 0, clamp(e * 1.5, -1, 1), 7, dt); const yr = b.st9 * mix(2.1, 1.5, smooth(5, 11, s)) * clamp(s / 4.5) * (b.speed < 0 ? -1 : 1); b.yaw += yr * dt; const o = b.speed; b.speed += clamp(v - b.speed, -13.5 * dt, (b.speed < 0 ? 12 : 6.6 * (1 - s / 19)) * dt); j.acc = ease(j.acc, (b.speed - o) / max(dt, .001), 14, dt);
}
const chirp = (b, v) => A.engine(v * hear(b));
/* the next place on the road to (x, z). The numbers are made again when the goal or your view has moved */
function road(b, j, x, z) {
  const V9 = G.view.yaw, m = j.map9, in9 = j.k === 'drive'; if ((j.mt = (j.mt || 0) - dt9) < 0 && (!m || hyp(m.x - x, m.z - z) > 3 || in9 && abs(turn(m.v, V9)) > .2 || hyp(m.a - me.pos.x, m.b - me.pos.z) > 4)) { j.mt = .6; const X = me.pos.x, Z = me.pos.z, f = RO.field(m?.f, x, z, shy(X, Z, V9, in9 ? 10 : 15, in9)); j.map9 = { f, x, z, v: V9, a: X, b: Z }; } return j.map9 && RO.next(j.map9.f, b.x, b.z);
}
let dt9 = 0;
/* nobody stands in the car: who gets in its way is pushed to the side */
function apart(b, dt) { const f = sin(b.yaw), c = cos(b.yaw), S = b.size; for (const o of G.beasts) if (o.K.man && !o.K.car && !o.dead && o.state !== 'gone' && !(o.air > .8) && far(b, o.x, o.z) < 3) { const x = o.x - b.x, z = o.z - b.z, l = x * c - z * f, m = x * f + z * c, p = WX * S - abs(l), q = WZ * S - abs(m); if (p <= 0 || q <= 0) continue; const k = 7 * dt, e = p < q ? min(p, k) * (l < 0 ? -1 : 1) : 0, g = p < q ? 0 : min(q, k) * (m < 0 ? -1 : 1), w = slide(o.x, o.z, e * c + g * f, g * c - e * f, .3, .5); o.x = w[0]; o.z = w[1]; } }
export function step(b, dt, d) {
  dt9 = dt; if (b.state !== 'dead') apart(b, dt); const j = J(b), to = atan2(me.pos.x - b.x, me.pos.z - b.z), see = G.playing() && !(me.ghost > 0) && !me.held && d < seen9(me.hid > .5 ? 6 : 40); b.t -= dt; j.t += dt; j.lost = see ? 0 : (j.lost || 0) + dt; b.kickT = max(0, (b.kickT || 0) - dt * 12); if (b.state === 'dead') return;
  const s = b.squad || (b.squad = { x: me.pos.x, z: me.pos.z, t: 0 }); if (see) { s.x = me.pos.x; s.z = me.pos.z; } else if ((j.sT = (j.sT ?? 7) - dt) < 0) { j.sT = 7; const k = G.marked() ? 0 : 9 + 14 * me.hid; s.x = me.pos.x + rnd(-k, k); s.z = me.pos.z + rnd(-k, k); } // it follows your trail like the men do
  if (j.v0 !== undefined) j.v0 = max(abs(b.speed), j.v0 - dt * 14); else j.v0 = 0; const went = j.px === undefined ? 9 : far(b, j.px, j.pz) / max(dt, .001); j.px = b.x; j.pz = b.z;
  if (b.state === 'stun') { // against a rock, or a thunder call
    if (!j.st) { j.st = 1; j.gt = undefined; if (j.fast && !b.speed) { j.jolt9 = 1; j.vp += 2.6; b.hurt(b.max * .16, { src: 'Crash', plain: 1 }); if (b.dead) return; } } b.speed = ease(b.speed, 0, 6, dt); j.acc = 0; if (rnd() < dt * 20) G.puff(b.x + sin(b.yaw) * 1.3, b.z + cos(b.yaw) * 1.3, 2, { y: height(b.x, b.z) + 1, size: 1.2, c: [.8, .8, .8] }); if (b.t < 0) { j.st = 0; j.fast = 0; b.state = 'fight'; b.back9 = 1.1; j.spot = null; } return; } j.st = 0;
  if (b.back9 > 0) { b.back9 -= dt; if (wet(b.x - sin(b.yaw) * 3, b.z - cos(b.yaw) * 3) > .1) b.back9 = 0; roll(b, dt, -4.5, b.yaw - (j.side || 1) * .9); return; }
  if (abs(b.speed) > 3 && went < abs(b.speed) * .25 && j.k !== 'drop') { if ((j.jam = (j.jam || 0) + dt) > .45) { j.jam = 0; j.side = rnd() > .5 ? 1 : -1; b.back9 = 1; b.speed = 0; j.spot = null; } } else j.jam = 0;
  let v = 0, w = b.want; j.rd = false; const think = (a, blind) => { if ((b.think -= dt) < 0) { b.think = .16; way(b, a, blind); } return b.want; }, at = q => atan2(q[0] - b.x, q[1] - b.z), pain9 = b.hp < b.max * .4;
  if (j.lost > 3.5 && j.k !== 'drop' && (d < 46 || j.k !== 'drive')) { // you are hidden: it looks for you slowly, and lets its men out to search
    if (b.state !== 'graze') { b.state = 'graze'; j.gt = undefined; if (j.k !== 'drive') { G.say(b, '?', '#ffd66b', 32, 2.6); G.event('hide'); } } const q = far(b, s.x, s.z); if (j.men.length && q < 20) brake(b, j, to); else if (j.k === 'drive' && q > 16) { v = 11; w = think(at(road(b, j, s.x, s.z) || [s.x, s.z])); } else { if (!j.look || far(b, ...j.look) < 4 || (j.lookT -= dt) < 0) { const a = rnd(6.28), r = rnd(6, 16); j.look = [s.x + sin(a) * r, s.z + cos(a) * r]; j.lookT = 6; } v = 4.5; w = think(at(j.look)); } if (j.k === 'flee') { j.k = 'cover'; j.bend = undefined; j.fast = 0; } }
  else {
    if (b.state === 'graze' && see) { b.state = 'fight'; j.gc = max(j.gc, 1); G.say(b, '!', '#ff5a3a', 36, 2.8); A.shout(hear(b)); }
    if (j.k === 'drive') { if (!j.men.length) j.k = 'cover'; else { w = drive(b, j, dt, d, to, think, at); v = j.vd; } }
    if (j.k === 'drop') { drop(b, j, dt); return; }
    if (j.k === 'cover') { if (pain9 && (d < 15 || b.hp < (j.hp9 ?? 1e9) - b.max * .1)) { j.k = 'flee'; j.t = 0; j.hp9 = b.hp; j.gt = undefined; j.fast = 1; b.state = 'rush'; chirp(b, 1); } else [v, w] = cover(b, j, dt, d, to, think, at); }
    if (j.k === 'flee') { v = 12.5; w = think(to + PI + (j.bend ??= rnd(-.5, .5)), d < 17); b.state = 'rush'; if (d > 36 && j.t > 2 || j.t > 9) { j.k = 'cover'; j.bend = undefined; j.fast = 0; b.state = 'fight'; j.spot = null; j.stand = 0; j.gc = 2.5; } }
  }
  if (j.k === 'cover' && v > 3.5) { const r = 2.5 + abs(b.speed) * .5; if (wet(b.x + sin(b.yaw) * r, b.z + cos(b.yaw) * r) > 0) v = 3.5; } /* water before it: slow, so it can still turn away */
  if (wet(b.x, b.z) > .1) { v = min(v, 6); if (abs(b.speed) > 2 && rnd() < dt * 50) for (const s9 of [1, -1]) { const f = sin(b.yaw), c = cos(b.yaw); fx.spark(b.x + f * 1.1 + c * s9 * .9, .12 + height(b.x, b.z) + wet(b.x, b.z), b.z + c * 1.1 - f * s9 * .9, [.8, .88, .92], { v: .6, up: 2, dx: c * s9 * 1.6, dz: -f * s9 * 1.6, g: 7, size: .34, life: .5, k: .8 }); } }
  gunner(b, j, dt, d, to, see); roll(b, dt, v, w ?? b.yaw); if (b.state !== 'rush') fend(b); if (j.k !== 'flee') j.fast = 0;
}
/* what the ground costs a car that comes in: it goes round your picture, not through your back */
const shy = (X, Z, V9, near9 = 10, cone = 1) => (u, v) => { const p = u - X, q = v - Z, r = hyp(p, q); return r < near9 ? 6 : cone && r < 44 && abs(turn(V9, atan2(p, q))) > .5 ? 5 : 1; };
/* where it stops: 16 to 28 metres from you, in your picture, with a free line. Every place counts with the whole way there, so below a cliff it takes what it can reach */
function goal(b, j) {
  const V9 = G.view.yaw, go9 = (me.speed || 0) * 1.1, X = me.pos.x + sin(me.yaw) * go9, Z = me.pos.z + cos(me.yaw) * go9, f = j.from = RO.field(j.from, b.x, b.z, shy(me.pos.x, me.pos.z, V9)), at9 = (x, z) => { const r = hyp(x - X, z - Z), o = abs(turn(V9, atan2(x - X, z - Z))); if (r < 13 || r > 30 || wet(x, z) > -.25 || slope(x, z) > .55 || !clear(x, z, 1.7)) return -99; const c = RO.reach(f, x, z); return c === null ? -99 : -c * .012 - max(0, o - .5) * 2.4 - abs(o - .28) * .5 - abs(r - 21) * .06 - min(3, shut(x, z)) * .5; };
  let best = j.spot, bs = best ? at9(...best) + .5 : -98; for (let i = 0; i < 40; i++) { const a = V9 + (i < 24 ? rnd(-.55, .55) : rnd(-PI, PI)), r = rnd(16, 27), x = X + sin(a) * r, z = Z + cos(a) * r, s = at9(x, z); if (s > bs) { bs = s; best = [x, z]; } } return bs > -98 ? best : null;
}
/* where on the coast it comes from: a short way to an open place in your picture. null: no car can get there, then the men come on foot */
let goal9 = null; // the place in the picture that it can get to
export function origin() {
  const X = me.pos.x, Z = me.pos.z, V9 = G.view.yaw, l = []; let c9 = 0; RO.fresh();
  for (let i = 0; i < 70; i++) { const o = rnd(-.5, .5), r = rnd(16, 26), x = X + sin(V9 + o) * r, z = Z + cos(V9 + o) * r; if (wet(x, z) > -.25 || slope(x, z) > .55 || !clear(x, z, 1.7) || shut(x, z)) continue; l.push([x, z, abs(abs(o) - .28) + abs(r - 21) * .04]); } l.sort((a, b) => a[2] - b[2]);
  for (const e of l) { if (l.t9 && hyp(e[0] - l.t9[0], e[1] - l.t9[1]) < 6) continue; if (++c9 > 3) break; l.t9 = e; const f = RO.field(null, e[0], e[1], shy(X, Z, V9)); let best = null, bs = 1e9;
    for (let i = 0; i < 500; i++) { const x = rnd(-130, 130), z = rnd(-130, 130), h = height(x, z), d = hyp(x - X, z - Z); if (h < .7 || h > 3 || d < 50 || d > 150 || wet(x, z) > -.1 || slope(x, z) > .5 || !clear(x, z, 1.6)) continue; const c = RO.reach(f, x, z); const o = abs(turn(V9, atan2(x - X, z - Z))); if (c === null || c > 300 || o > 1.1) continue; const q = c + rnd(40) + 60 * max(0, o - .5); if (q < bs) { bs = q; best = [x, z]; } } if (best) { goal9 = [e[0], e[1]]; return best; } }
  return null;
}
/* on the way in. It comes in where you look, and drives around you first when it has to */
function drive(b, j, dt, d, to, think, at) {
  const V9 = G.view.yaw, off = turn(V9, to + PI); j.vd = d > 62 ? 13 : 11; if (d < 45 && !j.beep) { j.beep = 1; A.horn2(); chirp(b, .8); } if ((j.re = (j.re || 0) - dt) < 0 || !j.spot) { j.re = .7; j.spot = goal(b, j); }
  if (d > 14 && d < (j.t > 20 ? 28 : 23) && abs(off) < (j.t > 20 ? .8 : .5) && (j.ok = (j.ok || 0) - dt) < 0) { j.ok = .2; if (wet(b.x, b.z) < -.25 && slope(b.x, b.z) < .5 && clear(b.x, b.z, 1.5) && !shut(b.x, b.z)) { brake(b, j, to); return b.yaw; } } // a good place already
  if (j.spot && far(b, ...j.spot) < 4.9 || wet(b.x, b.z) < -.2 && (j.by9 > (d < 32 ? 3 : 7) || j.t > 24)) { brake(b, j, to); return b.yaw; } const S = j.spot, q = S && far(b, ...S), g = S && q > 11 ? road(b, j, ...S) || S : S, a = (j.rd = g && g !== S, think(g ? at(g) : to)); if (S && abs(turn(b.yaw, at(q < 14 ? S : g))) > .6) j.vd = 5.5; /* slow into a bend, or it goes round its goal for ever */ { const c = q > 11 && j.map9 ? RO.reach(j.map9.f, b.x, b.z) ?? 1e9 : q || 1e9; if (c < (j.low9 ?? 1e9) - 2) { j.low9 = c; j.by9 = 0; } else j.by9 = (j.by9 || 0) + dt; } /* no nearer for some seconds: the men get off here */ return a;
}
/* the brakes: the tail comes round, so that one side of the car looks at you */
const brake = (b, j, to) => { j.k = 'drop'; j.t = 0; j.v = abs(b.speed); j.dir = b.yaw; const e = [1.571, -1.571].map(a => turn(b.yaw, to + a)).sort((p, q) => abs(p) - abs(q))[0]; j.yaw0 = b.yaw; j.sk = clamp(e, -.87, .87); j.near = cos(b.yaw + j.sk) * sin(to) - sin(b.yaw + j.sk) * cos(to) > 0 ? 1 : -1; A.hiss(.5 * hear(b), .75, 1500, .7, 500); chirp(b, .4); };
function drop(b, j, dt) {
  const u = clamp(j.t / .8), v = j.v * (1 - u), y = b.yaw; b.yaw = j.yaw0 + j.sk * smooth(0, 1, u); b.st9 = ease(b.st9 || 0, u < 1 ? -clamp(j.sk * 1.4, -1, 1) : 0, 9, dt); const e = turn(b.yaw, j.dir), o = b.speed; b.speed = v * cos(e); j.lat = v * sin(e); j.acc = ease(j.acc, u < 1 ? -j.v / .8 : 0, 16, dt); const q = slide(b.x, b.z, cos(b.yaw) * j.lat * dt, -sin(b.yaw) * j.lat * dt, .76, .4); b.x = q[0]; b.z = q[1]; if (u < 1 && v > 2 && rnd() < dt * 60) G.puff(b.x - sin(b.yaw) * 1.1, b.z - cos(b.yaw) * 1.1, 3, { size: 2, s: .8, dx: sin(j.dir) * 2, dz: cos(j.dir) * 2 });
  b.gun = (b.gun || 0) + clamp(turn((b.gun || 0) + b.yaw, atan2(me.pos.x - b.x, me.pos.z - b.z)), -1, 1) * dt * 1.6;
  if (j.t > .7) { let i = 0; for (const r of [...j.men].sort((a, c) => (c.jp.s === j.near) - (a.jp.s === j.near))) { const m = r.jp; if (m.t < 0) { if (j.t > .74 + .35 * (j.gone = j.gone || 0)) { j.gone++; m.t = 0; } } else if ((m.t += dt) > .25) leap(b, r); } if (!j.men.length && (j.left = (j.left || 0) + dt) > .7) { j.k = 'cover'; j.t = 0; j.spot = null; j.stand = 0; j.gc = 1.2; j.lat = 0; if (b.state === 'graze' && j.lost < 3.5) b.state = 'fight'; } }
}
/* stands or crawls for four seconds, then somewhere else. When you come close it leaves at once, but the driver needs a moment: that is your chance to bite */
function cover(b, j, dt, d, to, think, at) {
  if (d < 12 && !(j.flap > 0) && !j.run) { j.flap = rnd(.85, 1.2); chirp(b, .5); } if (j.flap > 0 && (j.flap -= dt) <= 0) { j.stand = 0; j.spot = null; j.run = 1; }
  if (j.stand > 0) { j.stand -= dt; if (j.shut && j.gt === undefined && (j.blind = (j.blind || 0) + dt) > .7) { j.blind = 0; j.stand = 0; } else if (!j.shut) j.blind = 0; if (j.stand <= 0 || d > 31) { j.stand = 0; j.spot = null; } const c = j.crawl; if (c) { const x = b.x + sin(b.yaw) * 3.5, z = b.z + cos(b.yaw) * 3.5; if (wet(x, z) > -.1 || !clear(x, z, 1.2)) j.crawl = 0; } return [j.crawl ? 2 : 0, b.yaw]; }
  if (!j.spot) { if ((j.re = (j.re || 0) - dt) > 0) return [5, think(to + PI)]; j.re = .4; j.spot = place(b, 20, 26, .85, j.run ? 0 : 9) || place(b, 18, 30, 3.1, 6); if (!j.spot) return [6, think(to + PI)]; if (abs(b.speed) < 2) chirp(b, .6); j.late = 7; }
  j.late -= dt; const q = far(b, ...j.spot); if (q < 2.6 + abs(b.speed) * .22 || j.late < 0 && wet(b.x, b.z) < 0) { j.run = 0; j.stand = j.late < 0 ? 1.5 : 4; j.crawl = rnd() < .5; j.spot = null; return [0, b.yaw]; } const g = q > 9 && road(b, j, ...j.spot); j.rd = !!g; const a = think(at(g || j.spot)); return [abs(turn(b.yaw, a)) > .7 ? 5.5 : d < 13 ? 8.5 : 9.5, a];
}

/* ---------- the man behind the gun: a light in the barrel for .7 s, two rounds before your feet, then a stream of light ones at you, then a rest. Close to the jeep the rest is short and all of them are for you. Every round goes where the barrel points, and the gun turns slowly. He aims before a man who walks (lead: metres a second), never far enough for one who runs sideways ---------- */
export const GU = { warn: .7, n: 18, gap: .11, rest: [.8, 1.1], close: [.4, .6], v: 27, turn: 1.6, k: .38, far: 34, lead: 5.5 };
/* the way from the gun to you in the space of the car, which may stand on a slope: turn and rise of the barrel */
function sight9(b, x, y, z) { const g = b.body.g; v0.set(x, y, z).sub(g.position); q0.copy(g.quaternion).invert(); v0.applyQuaternion(q0).multiplyScalar(1 / b.size); v0.y -= 1.98; v0.z += 1.02; return [atan2(v0.x, v0.z), atan2(v0.y, hyp(v0.x, v0.z))]; }
function gunner(b, j, dt, d, to, see) {
  const run9 = j.k === 'flee' && d > 5 /* he shoots back while it gets away */, sp = min(GU.lead, me.speed || 0) * d / GU.v, T9 = G.time(), idle = .5 * sin(T9 * .5 + b.body.tk), L9 = see && sight9(b, me.pos.x + sin(me.yaw) * sp, me.pos.y + .35 * me.size, me.pos.z + cos(me.yaw) * sp), tgt = L9 ? L9[0] : j.k === 'drive' ? 0 : idle, g = (b.gun || 0) - (see ? clamp(turn(j.yg ?? b.yaw, b.yaw), -3 * dt, 3 * dt) : 0); j.yg = b.yaw; /* he holds the gun on you while the car turns under him */ b.gun = g + clamp(turn(g, tgt) * (1 - exp(-45 * dt)), -GU.turn * dt, GU.turn * dt); if (b.gun > PI) b.gun -= 6.28318; if (b.gun < -PI) b.gun += 6.28318;
  j.pit = ease(j.pit || 0, L9 ? clamp(L9[1], -.6, .5) : 0, 9, dt); if ((j.eye = (j.eye || 0) - dt) < 0) { j.eye = .25; j.shut = see ? shut(b.x, b.z) : 1; } if (j.gt === undefined) { if (j.k !== 'cover' && !run9 || !see || d > GU.far) return; if ((j.gc -= dt) > 0 || j.shut || abs(j.yr) > 1.2 || abs(turn(b.gun, tgt)) > 1.1) return; j.gt = 0; j.gn = 0; b.state = 'aim'; A.click(hear(b)); return; }
  j.gt += dt; if (!see || j.k !== 'cover' && !run9) { if (j.gt < GU.warn || j.k !== 'cover' && !run9) { j.gt = undefined; j.gc = 1; if (b.state === 'aim') b.state = 'fight'; return; } } b.state = 'aim'; if (j.gt < GU.warn) { j.glow = clamp(j.gt / GU.warn); return; } j.glow = 0; if (j.gn < GU.n && j.gt > GU.warn + j.gn * GU.gap) j.fire = 1; if (j.gn >= GU.n) { j.gt = undefined; j.gc = d > 11 ? rnd(...GU.rest) : rnd(...GU.close); b.state = 'fight'; }
}
/* after the pose, so that the fire is on the barrel and the round starts there */
function fire(b, j) {
  const P = b.body.tip, d = far(b, me.pos.x, me.pos.z), Z = 1.04; P.updateWorldMatrix(true, false); if (j.glow > 0) { const p = P.localToWorld(v0.set(0, .022, Z)); fx.spark(p.x, p.y, p.z, [1, .42 + .3 * j.glow, .08], { v: 0, size: .14 + .34 * j.glow + .04 * sin(G.time() * 40), life: .07, k: 2.4 }); } if (!j.fire) return; j.fire = 0; const n = j.gn++, p = FL.shot(P, Z, .62, [1, .8, .45], 40), D = v1.set(0, 0, 1).transformDirection(P.matrixWorld), a = atan2(D.x, D.z) + rnd(-.012, .012), low = n < 2 && d > 11, L = low ? max(2, d - 1.5 - 1.1 * me.size - (1 - n) * 1.2) : d, y = low ? height(p.x + sin(a) * L, p.z + cos(a) * L) : me.pos.y + .32 * me.size + rnd(-.1, .1), e = atan2(y - p.y, max(1, L - 1.2)); b.kickT = 1; FL.eject(P, 1.5);
  EL.shoot({ x: p.x, y: p.y, z: p.z, vx: sin(a) * cos(e) * GU.v, vy: sin(e) * GU.v, vz: cos(a) * cos(e) * GU.v, r: .06, len: 5, c: [1, .75, .3], d: b.K.dmg * GU.k * min(1, 1.3 - .1 * me.form) /* one round stays near an eighth of your health at every size */, by: b, t: 1.6 }); A.gun(.5 * clamp(1.3 - d / 40));
}

/* ---------- the body on its springs ---------- */
const WH = [[.78, 1.02], [-.78, 1.02], [.78, -1.02], [-.78, -1.02]], TR = .16;
function springs(b, j, dt) {
  const S = b.size, f = sin(b.yaw), c = cos(b.yaw), g = WH.map(([x, z]) => height(b.x + (c * x + f * z) * S, b.z + (c * z - f * x) * S)), ym = (g[0] + g[1] + g[2] + g[3]) / 4, pm = -(g[0] + g[1] - g[2] - g[3]) / (4 * 1.02 * S), rm = (g[0] + g[2] - g[1] - g[3]) / (4 * .78 * S); if (j.y === undefined || abs(j.y - ym) > 6) { j.y = j.ym = ym; j.p = j.pm = pm; j.r = j.rm = rm; j.y9 = b.yaw; }
  const D = max(dt, .001), v = abs(b.speed), wy = clamp((ym - j.ym) / D, -9, 9), wp = clamp((pm - j.pm) / D, -5, 5), wr = clamp((rm - j.rm) / D, -5, 5); j.ym = ym; j.pm = pm; j.rm = rm; j.yr = ease(j.yr, clamp(turn(j.y9, b.yaw) / D, -3, 3), 9, dt); j.y9 = b.yaw; const pe = clamp(-.010 * j.acc, -.07, .11), re = clamp(.030 * j.yr * b.speed / 5 + .012 * (j.lat || 0), -.14, .14); j.lean = ease(j.lean || 0, re * 1.4, 8, dt); j.nod = ease(j.nod || 0, pe * 1.8, 8, dt); j.jolt = ease(j.jolt || 0, clamp(v / 11) * .6 + min(1, abs(j.vy) * .25), 6, dt); j.dry -= dt;
  if (!(j.air > 0) && v > 9 && j.dry < 0 && j.vy - wy > 1.3 && j.y > ym - .03) { j.air = .35; j.dry = 1.6; j.vy = max(j.vy, .9); }
  if ((j.kd = (j.kd || 0) - dt) < 0 && b.kv > (j.kv || 0) + .3) { j.kd = .22; const x = me.pos.x - b.x, z = me.pos.z - b.z, l = hyp(x, z) || 1; j.vr = clamp(j.vr + (x * c - z * f) / l * 1.5, -2, 2); j.vp = clamp(j.vp - (x * f + z * c) / l * 1.0, -1.4, 1.4); j.vy += .5; } j.kv = b.kv; // a bite rocks the car on its springs, away from you
  let n = Math.ceil(dt * 120), h = dt / (n || 1); while (n-- > 0) { if (j.air > 0) { j.air -= h; j.vy -= 13 * h; j.vp += .5 * h; if (j.y + j.vy * h < ym - .02 || j.air <= 0) { j.air = 0; j.vy = -2.1; j.land9 = 1; } } else { j.vy += (90 * (ym - j.y) + 11 * (wy - j.vy)) * h; j.vp += (90 * (pm + pe - j.p) + 11 * (wp - j.vp)) * h; j.vr += (90 * (rm + re - j.r) + 11 * (wr - j.vr)) * h; } j.y += j.vy * h; j.p += j.vp * h; j.r += j.vr * h; }
  if (!(j.air > 0)) { let e = 0; WH.forEach(([x, z], i) => { e = max(e, g[i] - (j.y - j.p * z * S + j.r * x * S) - TR * S); }); if (e > 0) { e = min(e, dt * 9); j.y += e; j.vy = max(j.vy, wy); } } if (j.land9) { j.land9 = 0; for (const [x, z] of WH) G.puff(b.x + (c * x + f * z) * S, b.z + (c * z - f * x) * S, 3, { size: 1.3, v: 1.4 }); A.thump(.6 * hear(b)); }
  j.on = 0; WH.forEach(([x, z], i) => { const q = (g[i] - (j.y - j.p * z * S + j.r * x * S)) / S, t = j.air > 0 ? -TR : clamp(q, -TR, TR); j.wy[i] = ease(j.wy[i], t, j.air > 0 ? 14 : 75, dt); if (!(j.air > 0) && q > -TR - .02) j.on |= 1 << i; });
  /* dust under the wheels that touch, marks when they slip */
  if (v > 4.5 || abs(j.lat) > 2) for (const i of [2, 3]) if (j.on >> i & 1) { const [x, z] = WH[i], X = b.x + (c * x + f * z) * S, Z = b.z + (c * z - f * x) * S; if (rnd() < dt * 15) G.puff(X - f * .4, Z - c * .4, 2, { size: 1.6, s: .35 }); const slip = abs(j.lat) > 2 || j.k === 'drop' && v > 1 || j.acc > 5.5 && v < 4; if (slip && ((j.rt ||= [0, 0])[i - 2] += hyp(b.speed, j.lat || 0) * dt) > .28) { j.rt[i - 2] = 0; const so = soft(X, Z); if (so > .1) rut(X, Z, .13 * S, .30, atan2(sin(b.yaw) * b.speed + cos(b.yaw) * (j.lat || 0), cos(b.yaw) * b.speed - sin(b.yaw) * (j.lat || 0)), min(1, so * 1.2)); } }
}
export function pose(b, dt, time) {
  const j = J(b), B = b.body, g = B.g, y = height(b.x, b.z), k = b.dead ? 1 : 0; springs(b, j, dt); g.position.set(b.x, j.y + (b.hy || 0), b.z); g.rotation.set(j.p, b.yaw, j.r, 'YXZ'); B.u.flash.value.w = b.flash * .32; if (k) lie(b, j, dt, time, y); else { B.in.rotation.set(0, 0, 0); B.in.position.set(0, 0, 0); }
  B.drive(dt, { speed: b.speed, steer: b.st9 || 0, time: time + B.tk, aim: b.gun || 0, pitch: j.pit || 0, kick: b.kickT, wreck: k, wy: j.wy, lean: j.lean, nod: j.nod, shake: j.jolt, back: b.speed < -1 ? 1 : 0 }); if (!k) { seats(b, dt, time); fire(b, j); if (b.hp < b.max * .5) { const f = sin(b.yaw), c = cos(b.yaw), l = b.hp / b.max, p = b.hood9 ||= V(); p.set(b.x + f * .95 * b.size, j.y + 1.15 * b.size, b.z + c * .95 * b.size); CL.smoke(p, l < .25 ? 1.7 : 1, dt, 1.05); if (l < .25) CL.fire(b, p, .55, dt); } }
}

/* ---------- the end of it ---------- */
const HULL = [[.92, .02], [.92, .42], [.88, .95], [.74, 1.24], [.64, 1.95], [.30, 2.12]];
export function wreck(b) {
  const j = J(b), v = max(j.v0 || 0, abs(b.speed)), dir = b.yaw, f = sin(dir), c = cos(dir), side = abs(j.yr) > .25 ? Math.sign(j.yr) : rnd() > .5 ? 1 : -1; fx.boom(b.x, b.z, 6, [1, .45, .1]); fx.burst(b.x, height(b.x, b.z) + 1, b.z, [1, .5, .1], 90, { v: 7, up: 6, g: 9, size: .5, life: 1.3 }); CL.burst(b.x, height(b.x, b.z) + 1.1, b.z, f * .5, c * .5, 1.5); A.boom(1); G.shake(1.4); G.stop(.2); EL.ground(b.x + f * v * .36, b.z + c * v * .36, 3.2, 8, 'ember'); G.scar?.(b.x, b.z, 2.2, 'burn', dir, .8); if (hyp(me.pos.x - b.x, me.pos.z - b.z) < 5) G.damage(b.K.dmg * .5, b, 9, 'ember');
  b.body.g.updateWorldMatrix(true, true); const [d, g] = b.body.crew; for (const r of [...j.men]) { const p = r.body.g.position; j.men.splice(j.men.indexOf(r), 1); const a = dir + r.jp.s * 1.2, q = slide(p.x, p.z, sin(a) * 2.6, cos(a) * 2.6, .3, .3); out.push({ b: r, t: 0, T: .7, h: .9, p: r.body.b.pelvis.getWorldPosition(V()), x: q[0], z: q[1], tw: 1, y0: b.yaw + SEAT(r.jp.s)[3], yaw: a, S0: r.size, o: r.jp.s > 0 ? SIT : flip(SIT), car: b }); }
  const L = 3 + .20 * v, w = v > 4 ? 1.05 : 1.7; thrown(b, d, dir - w, L * .95, rnd(-.4, .4)); thrown(b, g, dir + w, L * 1.05, rnd(-.4, .4)); // the driver sits on the right
  b.dvx = f * v * 1.05; b.dvz = c * v * 1.05; b.hop = 2.2; b.dw = side * rnd(.4, 1.1) * clamp(v / 6); const roll9 = v > 4 || rnd() < .6; j.w = { t: 0, side, to: roll9 ? rnd(1.50, 1.72) : rnd(.10, .2), T: .7, a: 0, lift: rnd(.95, 1.25) }; loose(b, side > 0 ? 1 : 0, dir, max(4.6, v * .75), side); j.gt = undefined; j.glow = j.fire = 0; b.speed = 0; j.lat = 0; j.acc = 0;
}
/* it rolls over its side. The hull always rests on the ground, whatever its angle */
/* a wreck below a steep bank slides away from it, or half of it would lie in the ground */
function bank(b, j, dt) { const f = sin(b.yaw), c = cos(b.yaw); let u = 0, v = 0; for (let k = 0; k < 8; k++) { const x = sin(k * .785) * 2.2, z = cos(k * .785) * 2.2, e = height(b.x + x, b.z + z) - (j.y - j.p * (f * x + c * z) + j.r * (c * x - f * z)) - .3; if (e > 0) { u -= x * e; v -= z * e; } } const l = hyp(u, v); if (l > .05) { const m = min(3, l * 3) * dt / l; b.x += u * m; b.z += v * m; } }
function lie(b, j, dt, time, y) {
  const w = j.w ||= { t: 9, side: 1, to: 1.6, T: .7, a: 1.6, lift: 1 }, B = b.body, I = B.in; w.t += dt; const u = clamp(w.t / w.T), e = u < 1 ? u * u * (1.7 - .7 * u) : 1, q = w.t - w.T, back = q > 0 ? .20 * exp(-q * 7) * abs(sin(q * 11)) : 0; w.a = w.to * e - back; if (w.t < 1.6) fend(b); if (w.t < 3.5) bank(b, j, dt); if (q > 0 && !w.hit) { w.hit = 1; A.play('rock', .8 * hear(b), .7); A.thump(.8 * hear(b)); G.puff(b.x, b.z, 14, { size: 1.8, v: 1.8 }); if (w.to > 1) G.scar?.(b.x, b.z, 1.5, 'flat', b.yaw, .8); }
  const a = -w.side * w.a, S = sin(a), C = cos(a); let lo = 9; for (const [x, h] of HULL) for (const s of [x, -x]) lo = min(lo, s * S + h * C); I.rotation.set(0, 0, a); I.position.y = -lo - .03 * smooth(.7, 1.2, w.t); if (B.hood) B.hood.rotation.x = -w.lift * (1 - exp(-w.t * 9) * cos(w.t * 17));
  const f = sin(b.yaw), c = cos(b.yaw), X = b.x + f * 1.0, Z = b.z + c * 1.0, fire9 = w.t < 8; if (rnd() < dt * (fire9 ? 34 : 9)) { const hot = fire9 && rnd() > .5; fx.spark(X + rnd(-.5, .5), y + rnd(.6, 1.2), Z + rnd(-.5, .5), hot ? [1, .5, .1] : [.12, .11, .10], { v: .4, up: 2.4, size: fire9 ? .9 : .7, life: 1.1, k: hot ? 3 : .5 }); }
  const o = B.off; if (!o) return; o.t += dt; if (o.v < .05 && o.tip >= 1) return; const R = .40 * b.size, m = o.m; if (o.hop > 0 || o.y > 0) { o.vy -= 11 * dt; o.y = max(0, o.y + o.vy * dt); if (!o.y && o.vy < -1) { o.vy *= -.4; G.puff(o.x, o.z, 3, { size: .7 }); } else if (!o.y) o.hop = 0; }
  o.v = max(0, o.v - dt * (o.v > 2 ? 2.6 : 3.6)); o.yaw += dt * .5 * o.side * smooth(5, 1, o.v); const p = slide(o.x, o.z, sin(o.yaw) * o.v * dt, cos(o.yaw) * o.v * dt, .3, .6); if (hyp(p[0] - o.x, p[1] - o.z) < o.v * dt * .4) o.v *= .5; o.x = p[0]; o.z = p[1]; o.spin += o.v * dt / R; if (o.v < 1.5) o.tip = min(1, o.tip + dt * (.5 + o.tip * 5)); const L = o.tip * o.tip * 1.571; m.position.set(o.x, height(o.x, o.z) + o.y + R * cos(L) + .14 * sin(L), o.z); m.rotation.set(0, o.yaw, o.side * (L + .12 * sin(o.t * 6) * smooth(4, 1, o.v) * (1 - o.tip)), 'YXZ'); m.children[0].rotation.x = o.spin;
}
/* one wheel goes its own way */
function loose(b, i, dir, v, side) { const B = b.body, m = B.wheels[i][0], p = m.getWorldPosition(V()); G.E.scene.attach(m); B.off = { m, x: p.x, z: p.z, y: max(0, p.y - height(p.x, p.z) - .4 * b.size), vy: 2.6, hop: 1, v, yaw: dir - side * rnd(.15, .5), spin: B.phase, tip: 0, t: 0, side: -side }; }
