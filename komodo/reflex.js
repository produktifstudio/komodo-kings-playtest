// Your own controls: a press that comes a moment too early is kept, jaws and tail take turns, and a bite into the air stays where the meat is.
import { clamp, smooth } from './island.js'; import { bite as C, spin } from './contact.js'; import { flat } from './knock.js';
const { sin, cos, abs, min, max, exp, atan2, hypot: hyp } = Math, KEEP = .2, turn = (a, b) => atan2(sin(b - a), cos(b - a)), far = (b, me) => hyp(b.x - me.pos.x, b.z - me.pos.z);
/* ---- the memory. One place for each of the three, the oldest press comes out first ---- */
const kept = { bite: 0, tail: 0, dash: 0 }, order = []; let way = null, out = 0, shut = 0, cut = 0, jaw = null; const R = { a: 0, w: 0, u: 1 };
export function keep(k, w) { kept[k] = KEEP; const i = order.indexOf(k); if (i >= 0) order.splice(i, 1); order.push(k); if (k === 'dash') way = w; }
export const drop = () => { order.length = kept.bite = kept.tail = kept.dash = 0; way = null; };
/* the direction of a dash that was kept: the keys may be up again by now. Only while that dash comes out, a new press has its own */
export const heading = () => out ? way : null;
/* is this the last step in which the tail hits? At its end, or as soon as it has passed in front of you and the jaws are waiting */
export const last = me => me.whip < .10 || !!(cut = order.includes('bite') && me.whip < .30 && !(me.cool > 0) && !(me.stun > 0));
/* once per step, right after the timers have run. do9: the three actions of play.js, free: nothing else has hold of the keys */
export function step(dt, me, do9, free) {
  if (!free) { drop(); shut = cut = 0; return; } if (!(me.bite > 0)) shut = 0; else if (me.hit) shut += dt; if (!order.length) { cut = 0; return; }
  // the tail waits until the teeth have closed, and then takes over. The jaws wait until the tail has passed in front of you
  const u = me.bite > 0 ? 1 - me.bite / me.bdur : 0, turnT = order.includes('tail') && !(me.whipCool > 0) && !flat(me), turnB = order.includes('bite') && me.whip > 0; if (turnT && me.bite > 0 && (shut > .003 || !me.hit && u > .92 || !C.b && u > .43)) { me.bite = 0; jaw = jaw && { ...jaw, k: 1 }; }
  if (turnB && cut) { const w = 1 - me.whip / .46; R.a = (spin(w) - 1) * 6.283; R.w = sin(w * 6.28) * .8; R.u = 0; me.whip = 0; } cut = 0;
  // the same rules as for a press of this moment
  for (const k of order.slice()) { if (k === 'tail' && turnT && me.bite > 0 || k === 'bite' && me.whip > 0) continue; const now = k === 'bite' ? !(me.cool > 0) && !(me.stun > 0) : k === 'tail' ? !(me.whipCool > 0) && !(me.bite > 0) && !flat(me) : !(me.dashCool > 0) && !(me.stun > 0); if (now) { order.splice(order.indexOf(k), 1); out = k === 'dash'; do9[k](); out = 0; } else if ((kept[k] -= dt) < 0) order.splice(order.indexOf(k), 1); }
}
/* the head comes back softly when the tail has cut a bite short, and the last bit of the turn when a bite has cut the tail short */
const OFF = { bite: 0, gape: 0, side: 0, over: 0, down: 0 };
export function mouth(b, dt) { if (b) return jaw = { ...b }; if (!jaw?.k) { jaw = null; return OFF; } jaw.k *= exp(-dt * 15); if (jaw.k < .03) { jaw = null; return OFF; } const o = {}; for (const n in OFF) o[n] = jaw[n] * jaw.k; return o; }
export const home = dt => { if (R.u >= 1) return R.a = R.w = 0; R.u += dt / .13; return R.a * back(); }, bend = () => R.w * back(), back = () => R.u < 1 ? (1 - R.u) ** 1.4 : 0;
/* ---- a bite with nothing alive in reach ---- */
const A = { id: 0, k: 1, b: null }, FRESH = 1, long = (me, body) => (body.rest.head.z + .15 - body.rest.t5.z) * me.size;
/* meat you have just killed, close by, and you are not walking away from it */
const fresh = (me, body, all, go) => { let m = null, s = 3 * long(me, body); for (const b of all) if (b.dead && b.state === 'dead' && b.t > 70 - FRESH && !b.K.boss) { const d = far(b, me), a = atan2(b.x - me.pos.x, b.z - me.pos.z); if (d < s && (go === null || abs(turn(go, a)) < 1.3)) { s = d; m = b; } } return m; };
const edge = (b, me, body) => b.K.r * (b.size || 1) * .55 + (body.rest.head.z + .15) * .8 * me.size;
/* something alive that you go for comes before any meat: in front of you, less than n metres too far for a normal bite, or where the keys point, up to twice as far */
const prey = (me, all, n, go) => all.some(b => { if (b.dead || b.state === 'gone' || b.air > 1.6) return false; const d = far(b, me) - b.K.r * (b.size || 1) - 2.2 * me.size - 1, a = atan2(b.x - me.pos.x, b.z - me.pos.z); return d < n && abs(turn(me.yaw, a)) < 1.1 && (go === null || abs(turn(go, a)) < 1.3) || go !== null && d < 2 * n && abs(turn(go, a)) < .6; });
/* how far a leap at nothing may go: to the meat, or one length of the body */
export const leap = (me, body, all, go) => { if (prey(me, all, 5, go)) return 5; const b = fresh(me, body, all, go); return b ? clamp(far(b, me) - edge(b, me, body), 0, 5) : min(5, long(me, body)); };
/* the speed of a bite at nothing. v: how fast you go yourself, full: the old lunge. Something alive just out of reach is still jumped at with all of it */
export function blind(me, body, all, u, v, full, go, dt) {
  if (A.id !== me.lastBite) { A.id = me.lastBite; const all9 = full * me.bdur * .56, on = prey(me, all, all9, go); A.k = on ? 1 : min(1, .5 * long(me, body) / all9); A.b = on ? null : fresh(me, body, all, go); }
  const push = full * A.k * (1 - smooth(.55, .95, u)); if (!A.b) return u < .20 ? min(v, 1.5) : max(v, push);
  const b = A.b, d = far(b, me), need = d - edge(b, me, body), a = turn(me.yaw, atan2(b.x - me.pos.x, b.z - me.pos.z)), f = exp(-dt * 12); if (d > .3 * me.size) me.yaw += clamp(a, -1, 1) * min(1, dt * 12); me.vx *= f; me.vz *= f; return u < .20 ? min(v, max(0, need * 8), 1.5) : clamp(need * 9, 0, full) * max(0, cos(a));
}
