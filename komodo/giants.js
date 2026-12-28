// What the three giants share: poses on a time line, a back that bends, feet that land, skin that can be bitten, a body you cannot walk through.
import * as T from 'three';
import { V, clamp, mix, smooth, rnd, height, wet } from './island.js';
import { light } from './aspects.js'; import * as A from './sound.js'; import * as RI from './rift.js';
import { bite as C9 } from './contact.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
export const turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; }, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* a line of [time, value, how]: how 1 speeds up, 2 slows down, else both */
export const key = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) { const [a, x] = l[i - 1], [b, y, h] = l[i], u = (t - a) / (b - a); return x + (y - x) * (h === 1 ? u * u : h === 2 ? u * (2 - u) : u * u * (3 - 2 * u)); } return l[l.length - 1][1]; };
/* every channel of a body at time t. Hips first, then the neck, then the head, the tail last: nothing arrives together */
const LATE = { np: .05, ny: .05, hp: .10, hy: .10, gape: .06, tp: .16, ty: .16, whip: .10 };
export const act = (o, tab, t, k = 1) => { for (const n in tab) o[n] = (o[n] || 0) + k * key(t - (LATE[n] || 0), tab[n]); };
/* ---- the back. rear: the front half swings up round the hips, arch: more at the chest, np ny: neck up and aside, hp hy hr: head, tp ty: tail, dy dz: the whole body. In radians and body lengths. beasts.js calls it before the legs, so the feet stay where they stand ---- */
export const BONES = ['rear', 'arch', 'np', 'ny', 'hp', 'hy', 'hr', 'tp', 'ty', 'dy', 'dz', 'roll']; const Q = new T.Quaternion(), q1 = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), p0 = V(), p1 = V(), p2 = V(), seg = V();
export function flex(b, a) {
  const B = b.b, g = n => a[n] || 0, rear = g('rear'), dy = g('dy'), dz = g('dz'), bend = (l, tail) => { p0.copy(B.hip.position); p1.copy(p0); Q.copy(q0); for (const [n, x, y, z] of l) { const o = B[n]; p2.copy(o.position); seg.copy(p2).sub(p0).applyQuaternion(Q); p0.copy(p2); o.position.copy(p1).add(seg); if (tail) o.position.y = Math.max(o.position.y, .06); p1.copy(o.position); Q.multiply(q1.setFromEuler(eu.set(x, y, z || 0))); o.quaternion.premultiply(Q); } };
  for (const n of ['hip', 'belly', 'chest', 'neck', 'head', 't1', 't2', 't3', 't4', 't5']) { const k = n[0] === 't' ? Math.max(0, 1 - (+n[1]) * .3) : 1; B[n].position.y += dy * k; B[n].position.z += dz * (n[0] === 't' ? 1 - (+n[1]) * .12 : 1); }
  const h = rear * .45, q0 = new T.Quaternion().setFromEuler(eu.set(-h, 0, g('roll')));
  bend([['belly', -rear * .30, 0], ['chest', -rear * .25 - g('arch'), 0], ['neck', -g('np'), g('ny') * .6], ['head', -g('hp'), g('ny') * .4 + g('hy'), g('hr')]]);
  const tp = g('tp') + h * .9, ty = g('ty'); bend([['t1', -h * .2 + tp * .34, ty * .28], ['t2', tp * .28, ty * .26], ['t3', tp * .20, ty * .22], ['t4', tp * .10, ty * .16], ['t5', 0, ty * .12]], 1); B.hip.quaternion.premultiply(q0);
}
/* a point that hangs on a bone, in the world */
export const at = (b, n, x = 0, y = 0, z = 0, B) => V(x, y, z).applyMatrix4((B || b.body.b)[n].matrixWorld), over = p => p.y - height(p.x, p.z);
export const drops = b => b.kind === 'ape' && !b.asp9 ? [.55, .05, .03] : light(b);
/* ---- a foot comes down ---- */
export function land(b, x, z, k = 1, kind = 'foot', yaw = b.yaw) {
  const d = hyp(x - me.pos.x, z - me.pos.z), S = b.size; G.shake(clamp((.62 - d / 80) * k)); A.play('dig', clamp(1.25 - d / 60) * Math.min(1, .6 + .4 * k), .52 - .08 * k);
  if (wet(x, z) > 0) { A.splash(clamp(.6 - d / 90) * k); fx.ring(x, z, 2.6 * k, [.7, .85, .9], .7); for (let i = 0; i < 14 * k; i++) fx.spark(x + rnd(-.8, .8), .1, z + rnd(-.8, .8), [.86, .94, .96], { v: 2.4, up: rnd(2, 6) * k, g: 10, size: rnd(.4, 1), life: .8, k: 1.2 }); return d; }
  G.puff(x, z, 8 + 8 * k, { size: 1.6 + .7 * k, s: 1.1 + .4 * k, v: 1 + .5 * k }); G.scar?.(x, z, S * (b.kind === 'ape' ? .20 : .23) * (.8 + .2 * k), kind, yaw, .7 + .3 * Math.min(1, k)); if (k > .6) G.smash?.(x, z, 1.2, sin(b.yaw), cos(b.yaw)); return d;
}
/* the real steps of the four legs: see gait.js. each(L, i): 0 and 2 are the front feet */
export function steps(b, each) { const s = b.body.fs9; if (!s || s.w < .5) return; for (let i = 0; i < s.l.length; i++) { const L = s.l[i]; if (L.u < 1) L.up9 = 1; else if (L.up9) { L.up9 = 0; each(L, i); } } }
/* something hits the ground with all its weight */
export function crash(x, z, r, c, o = {}) { G.shake(o.shake ?? 1.6); if (o.stop) G.stop(o.stop); A.boom(o.v ?? 1); if (o.slam !== 0) A.slam(); fx.boom(x, z, r, c); G.wave(x, z, r * .8); if (o.big || o.kind === 'crater') RI.crown(x, z, r * .8, { heat: c[0] - c[2] > .6 && c[1] < .57 * c[0] ? .9 : 0, hold: .45 + .03 * r }); /* the ground gives way */ for (let i = 0; i < 10 + r * 2; i++) { const a = rnd(6.28), h = height(x, z); fx.spark(x + sin(a) * r * .4, h + .2, z + cos(a) * r * .4, [.42, .34, .26], { v: .8, dx: sin(a) * rnd(3, 8), dz: cos(a) * rnd(3, 8), up: rnd(3, 8), g: 14, size: rnd(.2, .55), life: 1, k: .7 }); } G.scar?.(x, z, r, o.kind || 'crack', o.yaw ?? rnd(6.28), 1); G.smash?.(x, z, o.smash ?? r * .7, o.dx || 0, o.dz || 0, o.big ? { big: 1 } : {}); }
/* a wave or a blow that comes a moment later, in the time of the game */
const wait = []; export const later = (t, b, f) => wait.push({ t, b, f }), clearAll = () => { wait.length = 0; me.lift9 = 0; };
export function world(dt) { for (let i = wait.length - 1; i >= 0; i--) { const w = wait[i]; if (w.b?.dead || w.b?.state === 'gone') { wait.splice(i, 1); continue; } if ((w.t -= dt) <= 0) { wait.splice(i, 1); w.f(); } } }
/* ---- the skin: the point of it nearest to a place, no higher than you can reach ---- */
const spots = new Map(); function sample(geo) { let l = spots.get(geo); if (l) return l; l = {}; const p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight; for (let i = 0; i < p.count; i += 9) { let m = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, m)) m = j; (l[si.getComponent(i, m)] ||= []).push(i); } spots.set(geo, l); return l; }
export const ready = b => sample(b.mesh.geometry);
export function skin(b, x, y, z, top = 99, only) {
  const l = [b.body.mesh]; if (b.body.twins.length) for (const w of b.body.twins) l.push(w.m); let best = null, bd = 1e9, n = 0; b.body.g.updateMatrixWorld(true);
  for (const m of l) { const s = sample(m.geometry), bones = m.skeleton.bones, near = []; for (const i in s) { if (only && !only.test(b.body.j9.bones[i]?.[0])) continue; p0.setFromMatrixPosition(bones[i].matrixWorld); near.push([hyp(p0.x - x, (p0.y - y) * .8, p0.z - z), i]); } near.sort((p, q) => p[0] - q[0]);
    for (const [d, i] of near.slice(0, 5)) { if (d > 4.2 + bd * .3) break; const v = s[i], st = Math.max(1, Math.ceil(v.length / 90)); for (let j = n % st; j < v.length; j += st) { p1.fromBufferAttribute(m.geometry.attributes.position, v[j]); m.applyBoneTransform(v[j], p1); p1.applyMatrix4(m.matrixWorld); const e = hyp(p1.x - x, p1.y - y, p1.z - z) + Math.max(0, p1.y - top) * 3; n++; if (e < bd) { bd = e; best = { p: p1.clone(), n: b.body.j9.bones[i]?.[0] || 'neck', m, d: e }; } } } }
  if (best) best.d = hyp(best.p.x - x, best.p.y - y, best.p.z - z); return best;
}
/* about n points of its skin, and n of every other head: what it hides from a lens */
export const cloud = (b, n = 1700) => { const o = []; b.body.g.updateMatrixWorld(true); for (const m of [b.body.mesh, ...b.body.twins.map(w => w.m)]) { const p = m.geometry.attributes.position, st = Math.max(1, Math.ceil(p.count / n)); for (let i = 0; i < p.count; i += st) { const v = V().fromBufferAttribute(p, i); m.applyBoneTransform(i, v); o.push(v.applyMatrix4(m.matrixWorld)); } } return o; };
/* ---- you and the giant ---- */
const SPINE = { ape: [['pelvis', .20], ['chest', .20], ['ftL', .13], ['ftR', .13]], titan: [['t1', .20], ['hip', .27], ['belly', .29], ['chest', .27], ['ffL', .09], ['ffR', .09], ['hfL', .09], ['hfR', .09]] };
/* it runs over you: you are level with its chest and not beside it */
export const under = (b, c) => { const dx = me.pos.x - c.x, dz = me.pos.z - c.z, f = dx * sin(b.yaw) + dz * cos(b.yaw), l = abs(dx * cos(b.yaw) - dz * sin(b.yaw)); return f < .3 && f > -.6 * b.size && l < .30 * b.size + .3 * me.size; };
/* free space between your body and its skin, below zero when it touches: head, middle and hip of yours count */
export const touch = b => { const S = me.size, f = sin(me.yaw) * S, g = cos(me.yaw) * S; let d = 9; for (const [k, r] of [[.85, .16], [.1, .26], [-.7, .16]]) { const q = skin(b, me.pos.x + f * k, me.pos.y + .32 * S, me.pos.z + g * k); if (q) d = Math.min(d, q.d - r * S); } return d; };
/* nobody walks through it. A dash may, and what is in the air does not count */
export function wall(b, dt) { if (me.dash > 0 || me.leap || me.held || b.hop9 > .8 || me.up > 0 || b.act?.free) return; const S = b.size, l = SPINE[b.kind === 'ape' ? 'ape' : 'titan']; for (const [n, r] of l) { p0.setFromMatrixPosition(b.body.b[n].matrixWorld); const dx = me.pos.x - p0.x, dz = me.pos.z - p0.z, d = hyp(dx, dz) || .01, R = r * S + .26 * me.size; if (d < R) { const k = (R - d) / d * Math.min(1, dt * 14); me.pos.x += dx * k; me.pos.z += dz * k; } } }
/* the place contact.js brings the teeth to, with the bone under it */
const bone = (b, i) => { const g = b.body.mesh.geometry.attributes, w = g.skinWeight; let m = 0; for (let j = 1; j < 4; j++) if (w.getComponent(i, j) > w.getComponent(i, m)) m = j; return b.body.j9.bones[g.skinIndex.getComponent(i, m)]?.[0] || 'neck'; };
const aimed = b => C9.b === b && C9.i >= 0 && me.bite > 0 && { p: C9.p.clone(), n: bone(b, C9.i), m: b.body.mesh };
/* you bite: contact.js picks the place and brings your neck to it, here your whole body jumps to the same place. One place for both, or they pull against each other */
export function reach(b, dt) {
  const S = me.size, u = me.bite > 0 ? 1 - me.bite / me.bdur : 1, near = hyp(b.x - me.pos.x, b.z - me.pos.z) < 1.75 * b.size + 2 * S; if (me.bite > (b.lb9 || 0) + .02 && near && !me.held && !b.dead) { const f = sin(me.yaw), g = cos(me.yaw), k = skin(b, me.pos.x + f * S * .75, me.pos.y + .45 * S, me.pos.z + g * S * .75, me.pos.y + 1.15 * S + .45); b.bt9 = null; if (k && abs(turn(me.yaw, Math.atan2(k.p.x - me.pos.x, k.p.z - me.pos.z))) < 1.5 && k.d < 2.2 + S) b.bt9 = k; } b.lb9 = me.bite;
  const k9 = !b.dead && !me.held && aimed(b); if (k9) b.bt9 = k9; const q = b.bt9; let up = 0; if (q && me.bite > 0) { if (u < .5) { const a = Math.atan2(q.p.x - me.pos.x, q.p.z - me.pos.z); me.yaw += clamp(turn(me.yaw, a), -1, 1) * Math.min(1, dt * 16); const tx = q.p.x - sin(me.yaw) * S * .75 - me.pos.x, tz = q.p.z - cos(me.yaw) * S * .75 - me.pos.z, l = hyp(tx, tz), m = Math.min(l, 1.5 + .3 * S) * Math.min(1, dt * 24); if (l > .01) { me.pos.x += tx / l * m; me.pos.z += tz / l * m; } } up = clamp(q.p.y - height(me.pos.x, me.pos.z) - .45 * S, 0, .5 + .7 * S); if (u > .7) up *= 1 - smooth(.7, 1, u); } me.lift9 = ease(me.lift9 || 0, up, up > (me.lift9 || 0) ? 34 : 12, dt); if (me.lift9 < .004) me.lift9 = 0;
}
/* and it feels it. n: 0, 1, 2 for the three bites, 3 a tail, 4 a shot. Called for every bite that lands, from play.js */
export function bitten(b, n) {
  const S = me.size, c = drops(b), k = aimed(b) || b.bt9 || skin(b, me.pos.x + sin(me.yaw) * S * .75, me.pos.y + .45 * S, me.pos.z + cos(me.yaw) * S * .75, me.pos.y + 1.4 * S + .5); if (!k) return null; const p = k.p, a = Math.atan2(p.x - b.x, p.z - b.z), side = sin(turn(b.yaw, a)) >= 0 ? 1 : -1, big = [.45, .7, 1, 1][n] * Math.min(1.4, .55 + .5 * S);
  b.body.u.hitP.value.set(p.x, p.y, p.z, 1.1 + .55 * S + (n === 2 ? .5 : 0)); b.hp9 = .4; b.wound9 = { o: k.m.skeleton.bones[b.body.j9.bones.findIndex(q => q[0] === k.n)] || b.body.b[k.n], n: k.n }; if (b.wound9.o) b.wound9.l = b.wound9.o.worldToLocal(p.clone());
  fx.burst(p.x, p.y, p.z, c, 10 + 10 * n + 8 * S, { v: 2 + S, up: 1.6, g: 9, size: .16 + .07 * S, life: .6, k: b.kind === 'ape' ? 1.6 : 3 }); if (n >= 2) { fx.flash(p.x, p.y, p.z, c, 50, .18); G.puff(p.x, p.z, 8, { y: p.y, size: 1 }); }
  const t = G.time(); if (t - (b.fl9?.at ?? -9) < .3 && n < 2 || b.act?.hard) return k; const leg = /^(f|h|th|sh|ft|la|ha)/.test(k.n) && k.n !== 'head'; b.fl9 = { at: t, t: 0, d: leg ? .5 : .55, k: leg ? 'leg' : /head|jaw|neck/.test(k.n) ? 'head' : 'body', n: k.n, s: side, p: big * (b.act ? .55 : 1), f: cos(turn(b.yaw, a)) >= 0 ? 1 : -1 };
  if (!b.act && b.state === 'fight') { if (leg) { const i = { ffL: 0, fbL: 0, faL: 0, hfR: 1, hbR: 1, haR: 1, ffR: 2, fbR: 2, faR: 2, hfL: 3, hbL: 3, haL: 3 }[k.n], L = b.body.fs9?.l[i]; if (b.kind !== 'ape' && L && L.u >= 1) { L.u = 0; L.sx = L.x; L.sy = L.y; L.sz = L.z; L.sa = L.a; L.lo = .75 * big; } } const m = (n === 2 && S > 1.6 ? .9 : .4) * big, e = Math.atan2(b.x - me.pos.x, b.z - me.pos.z); b.push9 = [sin(e) * m, cos(e) * m, .22]; if (n === 2 && S > 1.6) { G.puff(b.x, b.z, 20, { size: 2, s: 3 }); A.play('dig', 1, .4); } }
  return k;
}
/* what the last bite does to the pose: a swing with one overshoot */
export function wince(b, dt, o) { const f = b.fl9; if (b.push9) { const q = b.push9, k = Math.min(dt, q[2]) / .22; b.x += q[0] * k; b.z += q[1] * k; if ((q[2] -= dt) <= 0) b.push9 = null; } b.hp9 = Math.max(0, (b.hp9 || 0) - dt); if (!b.hp9) b.body.u.hitP.value.w = 0; if (!f?.k) return; f.t += dt; const u = f.t / f.d; if (u >= 1) { f.k = 0; return; } const w = key(u, [[0, 0], [.24, 1, 2], [.60, -.24], [1, 0]]) * f.p; o.ny = (o.ny || 0) - f.s * (f.k === 'leg' ? .16 : .50) * w; o.hy = (o.hy || 0) - f.s * (f.k === 'head' ? .5 : .12) * w; o.np = (o.np || 0) + (f.k === 'leg' ? .06 : .20) * w; o.hr = (o.hr || 0) + f.s * .22 * w; o.roll = (o.roll || 0) + f.s * .05 * w * (f.k === 'head' ? .4 : 1); o.dy = (o.dy || 0) - .030 * Math.max(0, w); o.ty = (o.ty || 0) + f.s * .35 * w; if (f.k === 'head') o.gape = (o.gape || 0) * (1 - .8 * clamp(w)); }
/* fire, venom and blood come out of the last wound, not out of the middle of the body */
export function ooze(b, dt) { const w = b.wound9; if (!w?.l || b.dead) return; const hot = b.venomT > 0 ? [.45, 1, .15] : null; if (hot && rnd() < dt * 16) { const p = w.l.clone().applyMatrix4(w.o.matrixWorld); fx.spark(p.x, p.y, p.z, hot, { v: .4, up: -.2, g: 5, size: .2, life: .8 }); } }
