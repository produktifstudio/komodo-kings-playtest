// How you behave while a film of the game runs: you look at what comes, shift your weight, take a small step, flinch at a blow, slide back from a shock and spread your wings.
// play.js mixes this into the pose on every step. Nobody is hurt or pushed here
import * as T from 'three';
import * as SO from './sound.js'; import { clamp, mix, smooth, rnd, height, clear, wet } from './island.js';
const { sin, cos, exp, atan2, hypot: hyp, max, min, abs, PI } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; };
const v = new T.Vector3(); let A = null;
const spring = (n, to, w, z, dt) => { const s = A.s[n] ||= { x: 0, v: 0 }, m = max(1, Math.ceil(dt * w * 3)), h = dt / m; for (let i = 0; i < m; i++) { s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; };
/* where the one we look at has its head */
const head = b => { if (b.see9) return v.copy(b.see9); const h = b.body?.b.head; if (h) { h.getWorldPosition(v); return v; } return v.set(b.x, (b.y ?? height(b.x, b.z)) + .7 * (b.size || 1), b.z); };
/* a step to the side or back, over the ground, if there is room */
function go(me, b, d, a, time) { const x = me.pos.x + sin(a) * d, z = me.pos.z + cos(a) * d; if (!b.lock9 || wet(x, z) > .05 || !clear(x, z, .5 * me.size) || abs(height(x, z) - me.pos.y) > .5 * d + .1) return; A.go = { x: b.lock9[0], z: b.lock9[1], dx: x - me.pos.x, dz: z - me.pos.z, t: 0, d: time }; }
export function step(dt, me, c, shake, time) {
  const b = c?.b; if (!b || b.reel && !b.reel.act || dt <= 0) { if (!b) A = null; return b ? A?.o : null; } if (!A || A.b !== b) A = { b, s: {}, t: 0, sh: shake, jolt: 0, next: rnd(.5, 1), low: rnd(2, 3), go: null, o: {}, k: 0 }; const S = me.size, o = A.o; A.t += dt; A.k = min(1, A.k + dt * 2.5);
  /* blows are felt: the picture shakes, so does the ground under you */
  const up = shake - A.sh; A.sh = shake; A.jolt = max(0, A.jolt - dt * 1.25); if (up > .45 && A.jolt < .45) { A.jolt = clamp(up * .8, .5, 1.1); (A.s.cr ||= { x: 0, v: 0 }).v += 7 * A.jolt; (A.s.wg ||= { x: 0, v: 0 }).v += 9 * A.jolt; const h = head(b), w = atan2(me.pos.x - h.x, me.pos.z - h.z); go(me, b, (.35 + .75 * A.jolt * smooth(26, 10, hyp(h.x - me.pos.x, h.z - me.pos.z))) * S, w + rnd(-.25, .25), .55); A.next = rnd(1.1, 1.8); }
  if ((A.next -= dt) < 0 && !A.go) { A.next = rnd(1.3, 2.6); go(me, b, rnd(.22, .42) * S, me.yaw + (rnd() < .5 ? 1 : -1) * rnd(1.2, 2.4), rnd(.5, .7)); }
  let sp = 0; if (A.go) { const g = A.go; g.t += dt; const u = smooth(0, 1, g.t / g.d), l = hyp(g.dx, g.dz); b.lock9[0] = g.x + g.dx * u; b.lock9[1] = g.z + g.dz * u; me.pos.x = b.lock9[0]; me.pos.z = b.lock9[1]; sp = l / g.d * sin(min(1, g.t / g.d) * PI) * 1.5; if (g.t >= g.d) A.go = null; }
  /* eyes on it: the head goes first, the body follows when the neck does not reach */
  const h = head(b), dx = h.x - me.pos.x, dz = h.z - me.pos.z, d = hyp(dx, dz) || 1, off = turn(me.yaw, atan2(dx, dz)), hi = atan2(h.y - me.pos.y - .8 * S, d); if (abs(off) > .22) me.yaw += (off - Math.sign(off) * .22) * (1 - exp(-1.6 * dt));
  const t = time, quiet = 1 - .6 * A.jolt, lo = (A.low -= dt) < 0; if (A.low < -1.1) A.low = rnd(2.4, 4.2);
  o.look = spring('lk', clamp(off, -1, 1) + .16 * sin(t * .83) + .08 * sin(t * 2.1), 5, .75, dt); const pt = spring('pt', clamp(hi, -.2, 1.0) + .05 * sin(t * 1.3), 5.5, .7, dt); o.nod = -.55 * pt - .06 * sin(t * 2.4); o.rise = clamp(.62 * pt - .12 * (lo ? 1 : 0) + .05 * sin(t * 1.05), 0, .8);
  const cr = spring('cr', lo ? .35 : .08 + .08 * sin(t * .9), 7, .42, dt); o.crouch = clamp(cr, 0, 1.2); o.spread = clamp(spring('wg', A.jolt > .3 ? .95 : lo ? .35 : .10 + .10 * sin(t * .7), 6.5, .5, dt), 0, 1); o.fly = .35 * smooth(.35, .8, A.jolt); o.gape = max(lo ? .34 * sin(clamp(-A.low / 1.1) * PI) : 0, .5 * smooth(.5, .9, A.jolt));
  o.whip = (.20 * sin(t * 1.25) + .10 * sin(t * 2.9 + 1)) * quiet + .35 * A.jolt * sin(t * 9); o.curve = .14 * sin(t * .72) + .05 * sin(t * 1.9); o.speed = sp; o.shake = .25 * smooth(.7, 1, A.jolt); o.k = A.k;
  if (b.dare9) { /* you roar back at it */ A.dare = (A.dare || 0) + dt; if (!A.cry) { A.cry = 1; SO.cry.komodo(1); } const r = smooth(.05, .30, A.dare) * (1 - smooth(1.0, 1.35, A.dare)); o.gape = max(o.gape, .95 * r); o.spread = mix(o.spread, 1, r); o.fly = max(o.fly, .5 * r); o.rise = max(o.rise, .75 * r); o.nod = mix(o.nod, -.15 + .05 * sin(t * 23), r); o.crouch *= 1 - r; o.look += .10 * r * sin(t * 6); }
  return o;
}
