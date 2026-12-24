// What a hit of a giant does to your body: the legs give way, you are thrown, you roll and slide through the dust, and you get up again. Nothing hits you while you lie there.
import { clamp, mix, smooth, height } from './island.js'; import * as A from './sound.js'; import { girth } from './life.js';
const { sin, cos, abs, max, min, PI } = Math, key = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) { const [a, x] = l[i - 1], [b, y] = l[i], u = (t - a) / (b - a); return x + (y - x) * u * u * (3 - 2 * u); } return l[l.length - 1][1]; };
let G, me, F = null; export const init = g => { G = g; me = g.me; }, stop = () => { F = null; };
/* more for the pose of the body: how low, how hard the head is shaken, which way it swings. All 0 when nothing happens */
export const P = { crouch: 0, shake: 0, side: 0, gape: 0, leap: 0 };
/* are you on the ground? Then nothing may hit you a second time, and it does not count as a dodge */
export const down = () => !!F && !F.big && F.t < F.d;
/* down, and not even the tail can move yet */
export const flat = me => down() && me.stun > 0;
/* protected until you stand again, for the throws that have a roll of their own */
export const safe = () => { me.inv = max(me.inv, me.tumble + .1); };
/* how: 'slam' (pressed flat, then rolled away) or 'bite' (shaken, then thrown on your side). dir: where to, m: how many metres. A huge body only staggers */
export function fall(how, dir, m) {
  if (!(me.hurt > .9 && me.sinceHit < .1) || me.hp <= 0 || me.held || me.up > 0 || G.latch()) return; const S = me.size, big = me.form > 4 || S > 1.62, l = sin(dir) * cos(me.yaw) - cos(dir) * sin(me.yaw), s = l > 0 ? -1 : 1;
  F = { how, dir, s, big, t: 0, d: big ? .55 : how === 'bite' ? .82 : .78, m: big ? min(m, 1.3) : clamp(m, 2.4, 5), w: .5 * PI * s - Math.atan2(sin(dir - me.yaw), cos(dir - me.yaw)), go: 0, n: 0 }; F.w = clamp(Math.atan2(sin(-F.w), cos(-F.w)), -.9, .9);
  me.bite = me.whip = me.dash = 0; me.vx = me.vz = 0; me.stun = max(me.stun, big ? .22 : F.d - .12); me.inv = max(me.inv, F.d + (big ? 0 : .10)); if (!big) me.tumble = me.tumbleT = F.d;
}
/* once per step before the body moves */
export function step(dt) {
  P.crouch = P.shake = P.side = P.gape = P.leap = 0; if (!F) return; if (me.held || me.hp <= 0 || G.latch()) { F = null; return; } F.t += dt; const f = F, t = f.t, S = me.size, u = t / f.d; if (u >= 1) { F = null; return; }
  if (f.big) { const e = sin(min(1, u * 1.3) * PI); P.crouch = 1.3 * smooth(0, .12, t) * (1 - smooth(.5, 1, u)); P.side = -f.s * 1.1 * e; P.gape = .5 * e; }
  else if (f.how === 'bite') { P.shake = 1.5 * (1 - smooth(.18, .5, u)); P.side = f.s * 1.3 * sin(min(1, t / .30) * 2 * PI); P.gape = .9 * (1 - smooth(.6, 1, u)); P.leap = u < .5 ? 2 : 0; P.crouch = 1.2 * smooth(.45, .6, u) * (1 - smooth(.8, 1, u)); }
  else { P.crouch = 2.6 * smooth(0, .07, t) * (1 - smooth(.16, .34, u)) + 1.4 * smooth(.6, .72, u) * (1 - smooth(.82, 1, u)); P.gape = .8 * (1 - smooth(.6, 1, u)); }
  if (!f.go && t > (f.big ? 0 : f.how === 'bite' ? .13 : .07)) { f.go = 1; me.vx = sin(f.dir) * f.m * 5; me.vz = cos(f.dir) * f.m * 5; G.puff(me.pos.x, me.pos.z, 6 + 8 * S, { size: .6 + .7 * S, s: .3 + .5 * S, v: 1.6 }); }
  if (!f.fell && !f.big && u > (f.how === 'bite' ? .46 : .30)) { f.fell = 1; A.fall?.(.25 + .3 * S); G.shake(.35); G.puff(me.pos.x, me.pos.z, 6 + 6 * S, { size: .7 + .6 * S, s: .4 * S, v: 1.2 }); }
  // the mark it leaves, and the dust behind it
  const v = Math.hypot(me.vx, me.vz); if (f.go && (f.fell || f.big) && v > 1.2 && (f.n -= dt) < 0) { f.n = .045; G.scar?.(me.pos.x, me.pos.z, (f.big ? .55 : .42) * S + .1, 'flat', f.dir, .6); G.puff(me.pos.x - sin(f.dir) * .3 * S, me.pos.z - cos(f.dir) * .3 * S, 2, { size: .45 + .45 * S, s: .3 * S, v: .7, dx: sin(f.dir) * v * .25, dz: cos(f.dir) * v * .25 }); }
}
/* the turn of the whole body. Called after play.js has set its own */
export function pose(b) {
  const f = F; if (!f) return; const u = f.t / f.d, R = b.in.rotation, L = girth(b.j9), w = L.w * b.b.belly.scale.x * .9, h = (b.bip ? b.rest.hip.y : L.y) + L.w * .55; let a, hop = 0;
  if (f.big) { const e = sin(min(1, u * 1.25) * PI) * (1 - .3 * u); R.z += f.s * .36 * e; R.x -= .14 * e * cos(f.dir - me.yaw); R.y += f.w * .22 * e; return; }
  if (f.how === 'bite') { a = key(u, [[0, 0], [.14, .30], [.48, 1.62], [.60, 1.42], [.70, 1.50], [1, 0]]); hop = .62 * sin(clamp(u / .48) * PI); } else { a = u < .10 ? 0 : 2 * PI * key(u, [[.10, 0], [.42, .50], [.66, .80], [.9, 1]]); hop = .26 * sin(clamp((u - .10) / .42) * PI); }
  R.z = f.s * a; R.y += f.w * smooth(.08, .4, u) * (1 - smooth(.66, 1, u)); b.in.position.y = w * abs(sin(a)) + h * max(0, -cos(a)) * 1.0 + hop;
}
