// What happens between the teeth: the shiver while the picture holds its breath, the jaws that worry whatever they hold, tufts and drops that fly, and your own body that takes part.
// Pictures only. Who is hit and how hard is decided in play.js, how far an animal is pushed in react.js
import { clamp, smooth, rnd, height } from './island.js';
import * as DS from './dust.js'; import * as A from './sound.js'; import { red } from './scars.js'; import { metal } from './clash.js'; import { PHONE } from './phone.js';
const { sin, cos, min, max, abs, exp, atan2, hypot: hyp } = Math, few = PHONE ? .6 : 1, LONG = .27; let G, me, fx;
export const init = g => { G = g; me = g.me; fx = g.fx; };
/* b: who hangs in your jaws, t: for how long in the time of the game, r: the same in real time, k: how much the animal is thrown about, s: how much of it your own body gets */
const c = { b: null, t: 9, r: 9, k: 0, s: 0, a: 0, way: 0, fin: 0, ends: 1 }, o = { t: 9, a: 0, k: 0 }; let room = 0, cryT = 0;
export const reset = () => { c.b = null; c.t = c.r = o.t = 9; c.ends = 1; room = cryT = 0; };
export const mass = b => max(.25, (b.K.body ? .42 : b.K.r) * (b.size || 1) * 2);
/* hair, feathers or scales, in the colour of the animal (linear) */
const COAT = { chicken: [.46, .13, .03], chick: [.75, .52, .12], rat: [.17, .14, .12], piglet: [.32, .18, .11], boar: [.12, .085, .06], fawn: [.38, .19, .08], deer: [.36, .19, .08], cow: [.34, .25, .18], buffalo: [.09, .075, .06], bull: [.12, .08, .06], dog: [.27, .17, .09], eagle: [.22, .13, .07], tiger: [.55, .22, .05], lion: [.42, .27, .11], lioness: [.42, .27, .11] }, SCALE = [.17, .15, .08], HAIR = [.24, .17, .11];
const BLOOD = [.34, .012, .008];
/* tufts in the air: light, so they turn and sink slowly. (dx, dz): the way the bite pulls */
function coat(b, p, n, dx, dz) { const K = b.K, bird = K.bird || K.sky, col = COAT[b.kind] || (K.body || K.raptor || K.rex ? SCALE : HAIR), q = fine(); n = Math.ceil(n * few); DS.chips(p.x, p.y, p.z, n, { v: .8, up: 1.5, size: (bird ? .026 : .013) * q, c: col.map(v => v * 1.5), flat: K.body ? .5 : .14, g: bird ? 2.2 : 5, life: bird ? 1.3 : .7, dx: dx * .6, dz: dz * .6, r: .07 }); if (!K.body) for (let i = 0; i < n * .6; i++) DS.put(p.x + rnd(-.06, .06), p.y + rnd(-.04, .08), p.z + rnd(-.06, .06), dx * rnd(.3, 1), rnd(.2, .9), dz * rnd(.3, 1), col.map(v => .10 + v * 1.1), rnd(.10, .22) * q, rnd(.35, .6), DS.DUST, -999, 4, .2); }
/* nearer lens, smaller body: pieces that suit a grown komodo are boulders next to a hatchling */
const fine = () => clamp(.62 + .42 * me.size, .7, 1.4);
function drops(p, n, dx, dz, up = 2.1) { if (red()) DS.chips(p.x, p.y, p.z, Math.ceil(n * few), { v: 1.1, up, size: .012 * fine(), c: BLOOD, flat: .8, life: .6, dx, dz, r: .06 }); }

/* your teeth have closed on b at p. fin: the third bite, sneak: it did not see you */
export function bite(b, p, fin, sneak) {
  if (b.K.boss || b.K.tank || b.K.car || metal(b)) return; const S = me.size, m = mass(b), f = sin(me.yaw), g = cos(me.yaw), side = me.flip ? 1 : -1, heavy = clamp((.30 + S) / (m * 1.25), .34, 1.15);
  c.b = b; c.t = c.r = 0; c.k = heavy * (fin ? 1.25 : 1); c.s = clamp(1.25 - heavy, .22, .9); c.a = (.030 + .018 * (b.size || 1)) * (fin || sneak ? 1.5 : 1) * (.55 + .45 * heavy); c.way = side; c.fin = fin ? 1 : 0; c.ends = 0; c.yaw = me.yaw; watch(b);
  if (!b.K.man) { const n = (fin ? 9 : 5) + (sneak ? 3 : 0); coat(b, p, n, g * side * 1.5 - f * .5, -f * side * 1.5 - g * .5); drops(p, fin ? 15 : 8, g * side * 1.9 + f * .9, -f * side * 1.9 + g * .9); }
  /* both of you dig in */ DS.puff(b.x, b.z, Math.ceil((2 + 3 * min(1.4, m)) * few), { out: .3 * m, v: 1.3, size: .30 + .30 * min(1.4, m) }); DS.puff(me.pos.x - f * .5 * S, me.pos.z - g * .5 * S, 2, { v: .9, size: .28 * S + .14 });
}
/* small prey between your teeth: it kicks and flaps until the jaws close for good */
export function kick(m, K, dt, time) { const l = 1 - smooth(.30, .44, m.t), w = m.b.u.flash.value; w.w = max(0, w.w - dt * 9); /* the white of the hit fades, nobody else takes care of it any more */ if (K.bird) m.b.bird(dt, { time, speed: 7 * l, graze: 0, fly: l > .3, dead: 1 - l }); else m.b.four(dt, { time: time * 1.6, speed: 9 * l, run: 1, graze: 0, look: sin(time * 21) * l, charge: 0, dead: 1 - l, stride: K.stride, gape: .8 * l }); }
export const gulp = (b, p) => { coat(b, p, b.K.bird ? 9 : 5, sin(me.yaw) * .8, cos(me.yaw) * .8); drops(p, 5, sin(me.yaw), cos(me.yaw)); watch(b); };
/* the tail: what it hits loses hair, and dust stands up on the far side */
export function smack(b) { if (b.K.man || b.K.boss || metal(b)) return; const a = atan2(b.x - me.pos.x, b.z - me.pos.z), f = sin(a), g = cos(a), p = { x: b.x, y: height(b.x, b.z) + .45 * (b.size || 1), z: b.z }; coat(b, p, 7, f * 2.4, g * 2.4); DS.puff(b.x, b.z, Math.ceil(4 * few), { out: .3, v: 1.4, size: .4 + .2 * mass(b), dx: f * 1.5, dz: g * 1.5 }); watch(b); }
/* what stands near looks up when somebody is torn apart next to it */
function watch(b) { for (const o of G.beasts) if (o !== b && !o.dead && o.state === 'graze' && o.alarm >= 0 && !o.K.hunts && !o.K.boss && !o.K.body && hyp(o.x - b.x, o.z - b.z) < 13) o.alarm = max(o.alarm, o.K.gulp ? .42 : .62); }
/* you were hit by b, part: how much of your life it took */
export function hurt(b, part) {
  const d = atan2(b.x - me.pos.x, b.z - me.pos.z), l = sin(d - me.yaw); me.fd = l > 0 ? 1 : -1; /* you give way to the side the blow drives you to */ o.t = 0; o.k = clamp(.45 + part * 4, .5, 1.3); o.a = (.022 + .020 * me.size) * o.k; o.d = d;
  const S = me.size, x = me.pos.x + sin(d) * .3 * S, z = me.pos.z + cos(d) * .3 * S, p = { x, y: me.pos.y + .42 * S, z }; if (b.hurt && !b.K?.boss) { DS.chips(x, p.y, z, Math.ceil(5 * o.k * few), { v: 1.2, up: 2, size: .013 * fine(), c: SCALE, flat: .5, g: 7, life: .9, dx: -sin(d) * 1.6, dz: -cos(d) * 1.6, r: .1 }); drops(p, 8 * o.k, -sin(d) * 2, -cos(d) * 2); }
  DS.puff(me.pos.x, me.pos.z, Math.ceil(4 * few), { out: .3 * S, v: 1.6, size: .35 * S + .16, dx: -sin(d) * 1.2, dz: -cos(d) * 1.2 }); if (c.b) c.ends = 1;
}
/* raw: real seconds, dt: seconds of the game. In a held picture only raw runs on */
export function step(raw, dt) {
  c.r += raw; o.t += raw; cryT -= dt; if (!c.b) return; const b = c.b; c.t += dt;
  if (!c.ends && c.t > .05 && !c.said) { c.said = 1; if (!b.dead && b.state !== 'gone' && cryT < 0) { cryT = .85; A.cry[b.K.cry || b.K.body || b.kind]?.(.55); } }
  if (c.t > LONG || b.state === 'gone') { c.said = 0; if (b.state !== 'gone' && !c.ends) { c.ends = 1; /* the jaws let go: it tears itself loose, and you are set back by it when it is heavier than you */ if (c.fin && !me.held && !G.latch()) { const v = 1.5 * c.s; me.vx -= sin(me.yaw) * v; me.vz -= cos(me.yaw) * v; } } c.b = null; }
}
/* the wave of a head that worries its prey. It starts with a tug and dies away */
const env = t => smooth(0, .035, t) * (1 - smooth(.12, LONG, t)), wave = t => sin(t * 40) * env(t), shiver = (r, a, k = 1) => r < .16 ? a * (1 - r / .16) * sin(r * 230 * k) : 0;
/* how hard your own head is shaken, 0 when nothing is in the jaws */
export const shake = () => c.b && !c.b.dead ? 1.35 * env(c.t) : 0;
/* the animal, after its own pose. Its place and turn are set anew in every step, so nothing adds up */
export function victim(b) {
  if (b !== c.b || b.frozen > 0) return; const g = b.body.g, i = b.body.in, f = sin(c.yaw), q = cos(c.yaw), S = me.size, j = shiver(c.r, c.a); g.position.x += f * j + q * j * .5 * c.way; g.position.z += q * j - f * j * .5 * c.way; if (b.dead || c.ends) return;
  const w = wave(c.t) * c.k * c.way, l = w * .20 * (.35 + S) / max(.7, mass(b)); g.position.x += q * l; g.position.z -= f * l; /* it leans against the pull */ const a = sin(b.yaw - c.yaw), z = cos(b.yaw - c.yaw); i.rotation.z -= w * .46 * z; i.rotation.x += w * .30 * a; i.rotation.y += w * .30;
}
/* your own body, after its own pose: a heavy animal swings you as much as you swing it, and a blow goes through you */
export function mine(b) {
  const g = b.g, i = b.in; if (c.b && !c.ends) { const f = sin(c.yaw), q = cos(c.yaw), w = wave(c.t) * c.way, j = shiver(c.r, .012 * me.size + c.a * .25); g.position.x -= f * j; g.position.z -= q * j; i.rotation.y -= w * .30 * c.s; i.rotation.z += w * .26 * c.s; }
  if (o.t < .5) { const j = shiver(o.t, o.a), u = o.t; g.position.x -= sin(o.d) * j; g.position.z -= cos(o.d) * j; const k = o.k * smooth(0, .04, u) * (1 - smooth(.10, .45, u)), l = sin(o.d - me.yaw), h = cos(o.d - me.yaw); i.rotation.z += l * .42 * k; i.rotation.x -= h * .20 * k; i.rotation.y -= l * .30 * k; }
}
/* the animal you fight needs room in the picture when it is much larger than you. Metres for the lens to go back */
export function space(beasts, dt) { let w = 0; const S = me.size; if (S < 1.5) for (const b of beasts) if (!b.dead && !b.K.boss && !b.K.sky && !b.K.body && ['fight', 'aim', 'rush', 'pounce', 'swipe'].includes(b.state)) { const d = hyp(b.x - me.pos.x, b.z - me.pos.z); if (d < 9) w = max(w, clamp((b.K.man ? .9 : max(b.K.r * 2, .85) * (b.size || 1)) - S, 0, 1.5) * (1 - smooth(6, 9, d)) * .8); } return room += (w - room) * (1 - exp(-dt * (w > room ? 3 : 1.2))); }
/* a small body turns and starts faster than a grown one: 1 from the third form on */
export const nimble = S => 1 + .42 * smooth(1.0, .42, S);
/* how close the lens is behind a small body. A hatchling at the distance of a grown animal is a dot in the grass */
export const close = S => .22 * smooth(1.12, .44, S);
export const st = c;
