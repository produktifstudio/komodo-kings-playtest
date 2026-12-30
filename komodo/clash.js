// Teeth on steel. What you see when you hit a machine or an armoured hunter: a jet of white hot sparks away from your teeth, flakes of paint,
// gouges that glow and cool down to bare metal, torn covers, oil, fire in the engine. The sparks live in embers.js (one draw, worked out on the graphics card), the gouges in the paint of armor.js.
import * as T from 'three';
import { clamp, rnd, height, wet } from './island.js';
import { U } from './engine.js'; import { PHONE } from './phone.js';
import * as EM from './embers.js'; import * as SH from './shots.js'; import * as DS from './dust.js'; import * as A from './sound.js'; import { red } from './scars.js';
const { sin, cos, max, min, abs, atan2, hypot: hyp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), few = PHONE ? .5 : 1;
export const N9 = 5; /* so many gouges can be seen on one machine, see armor.js */ const HOT = [1, .80, .45], tri = [V(), V(), V()], v0 = V(), v1 = V(), v2 = V(), m0 = new T.Matrix4(), OIL = [.030, .026, .022];
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
export const metal = b => !!(b.K.car || b.K.tank || b.K.mech || b.kind === 'digger' || b.role === 'robo');
/* sparks out of one place. (dx, dy, dz): the way they fly, wide: how far the jet opens */
export function jet(x, y, z, dx, dy, dz, n, v = 8, wide = .45, o = {}) {
  const g = height(x, z), l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; for (n = Math.ceil(n * few); n > 0; n--) { const k = v * (.25 + 1.0 * Math.random() ** 1.6), w = wide * (1.25 - .6 * k / v); EM.one(x, y, z, (dx + rnd(-w, w)) * k, (dy + rnd(-w, w) + .15) * k, (dz + rnd(-w, w)) * k, (o.life ?? .75) * rnd(.45, 1.2), (o.size ?? .016) * rnd(.6, 1.6), 2, g); }
}
/* where a point in the world lies on a machine at rest: the nearest place on the steel of the bone that is closest */
const lists = new WeakMap();
function rest(b, p, out, nor) {
  const m = b.body?.hull9 || b.body?.mesh, g = m?.geometry; if (!g) return false; const bones = m.skeleton && g.attributes.skinIndex; let l = lists.get(g); const P = g.attributes.position; if (!l) { l = new Map(); const S = g.attributes.skinIndex, I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, k = S ? S.getX(a) : 0; let q = l.get(k); if (!q) l.set(k, q = []); q.push(a, I ? I.getX(i + 1) : i + 1, I ? I.getX(i + 2) : i + 2); } lists.set(g, l); }
  let best = 1e9; const t = rest.t ||= new T.Triangle(), n = rest.n ||= V(), s = b.size || 1; b.body.g.updateMatrixWorld(true);
  for (const [k, q] of l) { if (bones) { const o = m.skeleton.bones[k]; if (!o || o.scale.x < .01) continue; m0.multiplyMatrices(o.matrixWorld, m.skeleton.boneInverses[k]).invert(); } else m0.copy(m.matrixWorld).invert(); v0.copy(p).applyMatrix4(m0); for (let i = 0; i < q.length; i += 3) { tri[0].fromBufferAttribute(P, q[i]); const d0 = tri[0].distanceToSquared(v0); if (d0 > 5 || d0 > best + 4) continue; tri[1].fromBufferAttribute(P, q[i + 1]); tri[2].fromBufferAttribute(P, q[i + 2]); t.set(tri[0], tri[1], tri[2]); t.closestPointToPoint(v0, v1); const d = v1.distanceToSquared(v0); if (d < best) { best = d; out.copy(v1); t.getNormal(n); nor.copy(n); } } }
  return best < 2.5;
}
/* a gouge in the steel. big: how long, kind 1: teeth, 2: a cover that has been torn off */
export function gouge(b, p, big = 1, kind = 1) {
  const u = (b.body?.hull9 || b.body?.mesh)?.material?.userData.gouge; if (!u) return null; const o = rest.o ||= V(), n = rest.q ||= V(); if (!rest(b, p, o, n)) return null; return cut(b, o, n, big, kind);
}
export function cut(b, o, n, big = 1, kind = 1) {
  const u = (b.body?.hull9 || b.body?.mesh)?.material?.userData.gouge; if (!u) return null; if (u.of !== b) { u.of = b; u.i = 0; for (const q of u.a.value) q.w = -99; } const i = u.i = (u.i + 1) % N9; u.a.value[i].set(o.x, o.y, o.z, U.time.value); const a = rnd(-.9, .9) + (rnd() < .5 ? 0 : 3.14); v1.set(abs(n.y) > .8 ? 1 : 0, abs(n.y) > .8 ? 0 : 1, 0).cross(n).normalize(); v2.crossVectors(n, v1); u.r.value[i].set(v1.x * cos(a) + v2.x * sin(a), v1.y * cos(a) + v2.y * sin(a), v1.z * cos(a) + v2.z * sin(a), kind === 2 ? -big : big); u.n.value = 1; return i;
}
/* called for everything that hurts a machine (play.js). The bite has left the place of its teeth in b.wp9 */
export function hit(b, d, o = {}) {
  if (o.dot) return; if (!metal(b)) { if (b.K.man) man(b, d, o); return; } const t = U.time.value; if (t - (b.clk9 ?? -9) < .05) return; b.clk9 = t; const S = b.size || 1, p = b.wp9 || at(b), w = o.by === 'other' ? rnd(6.28) : atan2(p.x - me.pos.x, p.z - me.pos.z), k = clamp(.55 + d / max(1, b.max) * 5, .6, 1), hard = o.big || o.crit || o.cr || k > .9 ? 1.5 : 1, soft = o.magic && !o.big ? .5 : 1, low = b.role === 'robo' ? .35 : 1, /* white armour throws much of the light back */ side = rnd() < .5 ? 1 : -1;
  /* along the steel to one side, and back past your head */ jet(p.x, p.y, p.z, cos(w) * side - sin(w) * .5, .35, -sin(w) * side - cos(w) * .5, 46 * k * hard * soft, 10.5, .30); jet(p.x, p.y, p.z, -sin(w), .8, -cos(w), 24 * k * hard * soft, 6, .8);
  if (soft === 1) { SH.pop(SH.STAR, p.x, p.y, p.z, (.34 + .20 * k) * hard * (.4 + .6 * low) * clamp(.6 + .4 * me.size, .7, 1.3), HOT, .09); fx.flash(p.x - sin(w) * .4, p.y + .2, p.z - cos(w) * .4, [1, .62, .26], 9 * hard * low, .14); const c = tint(b); DS.chips(p.x, p.y, p.z, Math.ceil((3 + 4 * k) * hard * few), { v: 3.2, up: 3, size: .055 + .02 * S, c, flat: .22, life: 1.3, dx: -sin(w) * 2, dz: -cos(w) * 2 }); if (b.wp9) gouge(b, p, (.75 + .5 * k) * hard ** .5); oil(b, p, w, hard); A.clang(.30 * hard + .2 * k); }
  if (b.K.mech || b.kind === 'digger') state(b, p);
}
/* a hunter: dust out of his clothes, bits of cloth, a buckle, and blood unless it is switched off */
function man(b, d, o) {
  if (o.magic && !o.big) return; const t = U.time.value; if (t - (b.clk9 ?? -9) < .06) return; b.clk9 = t; const p = b.wp9 || at(b), w = o.by === 'other' ? rnd(6.28) : atan2(b.x - me.pos.x, b.z - me.pos.z), k = clamp(d / max(1, b.max) * 2, .4, 1.3) * (o.big || o.cr ? 1.35 : 1), f = sin(w), g = cos(w);
  /* the blow goes right through him: a flash at your teeth, a fan of dust and cloth out of his back */
  SH.pop(SH.STAR, p.x, p.y, p.z, .34 + .26 * k, [1, .82, .58], .09); if (b.armor9 || b.role === 'captain') jet(p.x, p.y, p.z, f, .5, g, 16 * k, 7, .5); fx.flash(p.x - f * .3, p.y + .2, p.z - g * .3, [1, .66, .36], 7 * k, .12);
  for (let i = 0, n = Math.ceil(8 * k * few); i < n; i++) { const u = rnd(1.5, 6) * k, c = rnd(-.55, .55); DS.put(p.x + f * .22, p.y + rnd(-.18, .18), p.z + g * .22, (f + g * c) * u, rnd(.1, .8), (g - f * c) * u, [.50, .42, .32], rnd(.22, .50), rnd(.35, .7), DS.DUST, -999, 5, 0); }
  DS.chips(p.x + f * .15, p.y, p.z + g * .15, Math.ceil(7 * k * few), { v: 1.5, up: 2.8, size: .05, c: [.20, .18, .12], flat: .18, life: 1.2, dx: f * 3.6, dz: g * 3.6 }); if (red()) { DS.chips(p.x + f * .1, p.y, p.z + g * .1, Math.ceil(14 * k * few), { v: 1.3, up: 2.0, size: .030, c: [.34, .012, .008], flat: .8, life: .8, dx: f * 5, dz: g * 5 }); DS.chips(p.x, p.y, p.z, Math.ceil(6 * k * few), { v: 1.6, up: 2.4, size: .022, c: [.34, .012, .008], flat: .8, life: .7 }); }
}
const at = b => { const d = hyp(me.pos.x - b.x, me.pos.z - b.z) || 1, r = b.K.r * (b.size || 1) * .8; return V(b.x + (me.pos.x - b.x) / d * r, (b.y ?? height(b.x, b.z)) + (b.air || 0) + rnd(.6, 1.2) * (b.size || 1), b.z + (me.pos.z - b.z) / d * r); };
/* the colour of its own paint, for the flakes */
const tint = b => { const c = b.body?.mesh?.geometry?.attributes.color; if (b.flake9) return b.flake9; b.flake9 = [.34, .33, .31]; if (c && (b.kind === 'digger' || b.K.mech)) { let k = 0, l = 0; for (let i = 0; i < 60; i++) { const j = rnd(c.count) | 0, x = c.getX(j), y = c.getY(j), z = c.getZ(j), s = max(x, y, z) - min(x, y, z) + .1 * max(x, y, z); if (s > l) { l = s; k = j; } } b.flake9 = [c.getX(k) * 1.25, c.getY(k) * 1.25, c.getZ(k) * 1.25]; } return b.flake9; };
/* hydraulic oil: black drops, and a stain that stays */
function oil(b, p, w, k) { if (b.role === 'robo' || rnd() > .6 && k < 1.2) return; DS.chips(p.x, p.y, p.z, Math.ceil(6 * k * few), { v: 2.6, up: 2.2, size: .035, c: OIL, flat: .8, life: 1.1, dx: -sin(w) * 1.4, dz: -cos(w) * 1.4 }); const r = rnd(.3, 1.1), a = w + 3.14 + rnd(-.8, .8), x = p.x + sin(a) * r, z = p.z + cos(a) * r; if (wet(x, z) < .02) G.scar?.(x, z, rnd(.22, .42) * k, 'burn', rnd(6.28), .85); }
/* two times in its life something big comes off */
function state(b, p) { const l = b.hp / b.max, n = l < .34 ? 2 : l < .67 ? 1 : 0; if (b.hp <= 0 || (b.torn9 || 0) >= n) return; b.torn9 = n; b.tear9?.(n); }
/* a cover flies off at (x, y, z), pushed that way */
export function burst(x, y, z, dx, dz, k = 1) { jet(x, y, z, dx, .7, dz, 46 * k, 11, .6, { size: .019, life: 1.0 }); SH.pop(SH.STAR, x, y, z, .95 * k, HOT, .12); fx.flash(x + dx, y + .4, z + dz, [1, .55, .2], 24 * k, .26); EM.burst(x, y, z, 50 * k * few, { v: 3.2, up: 3.4, r: .3, life: 1.1, hard: .2 }); for (let i = 0; i < 5; i++) DS.put(x + rnd(-.2, .2), y, z + rnd(-.2, .2), dx * rnd(1, 2.4), rnd(.6, 1.8), dz * rnd(1, 2.4), [.10, .095, .09], rnd(.7, 1.2), rnd(.9, 1.5), DS.SMOKE, -999, 1.6, .5); A.boom(.35 * k); }
/* black smoke, one cloud after the other */
export function smoke(p, k, dt, S = 1, L = 1) { if (rnd() < dt * 11 * k * (.4 + .6 * few)) DS.put(p.x, p.y, p.z, rnd(-.25, .25) * L, rnd(1.1, 1.9) * L, rnd(-.25, .25) * L, [.075, .07, .066], rnd(.55, .95) * (.6 + .5 * k) * S, rnd(1.4, 2.4) * L, DS.SMOKE, -999, .8, .9); }
/* teeth against a bucket that comes down: the loudest hit there is */
export function clash(p, yaw, S = 1) {
  const f = sin(yaw), g = cos(yaw); for (const s of [1, -1]) jet(p.x, p.y, p.z, g * s, .30, -f * s, 58, 15, .28, { size: .021, life: 1.0 }); jet(p.x, p.y, p.z, -f * .4, 1, -g * .4, 40, 10, .7, { life: .9 }); SH.pop(SH.STAR, p.x, p.y, p.z, 1.5 * S, [1, .86, .58], .13); SH.pop(SH.WAVE, p.x, p.y, p.z, 1.7 * S, [1, .70, .36], .26); fx.flash(p.x, p.y + .3, p.z, [1, .66, .30], 60, .28);
  DS.puff(p.x, p.z, 14, { out: 1.2, v: 5, size: 1.1 }); DS.chips(p.x, p.y, p.z, Math.ceil(10 * few), { v: 5, up: 4, size: .07, c: [.30, .29, .27], flat: .3 }); G.stop(.13); G.shake(1.1); A.clang(1);
}
/* a bullet in the ground: earth stands up like a post for a moment, and stones hop away from the gun */
export function strike(x, h, z, dx, dz) { const c = DS.soil(x, z).map(v => v * 1.25); for (let i = 0, n = Math.ceil(7 * few); i < n; i++) DS.put(x + rnd(-.05, .05), h + .05, z + rnd(-.05, .05), dx * .8 + rnd(-.3, .3), 1.2 + i * .62, dz * .8 + rnd(-.3, .3), c, .16 + .05 * i, rnd(.45, .8), DS.DUST, -999, 3.6, 0); DS.chips(x, h, z, Math.ceil(9 * few), { v: 1.2, up: 4.6, size: .045, life: 1, dx: dx * 1.6, dz: dz * 1.6 }); jet(x, h + .06, z, dx * .5, 1, dz * .5, 6, 6, .5, { life: .4 }); }
/* an engine that burns: small, near, and only while somebody can see it */
export function fire(id, p, k, dt) { fx.fire(id, p.x, p.y + .2, p.z, [1, .46, .12], 5 * k); if (rnd() < dt * 34 * k * few) EM.one(p.x + rnd(-.25, .25), p.y, p.z + rnd(-.25, .25), rnd(-.5, .5), rnd(1.4, 3), rnd(-.5, .5), rnd(.6, 1.3), rnd(.014, .03), 0); if (rnd() < dt * 7 * k) jet(p.x, p.y, p.z, rnd(-1, 1), .8, rnd(-1, 1), 7, 5, .5); }
