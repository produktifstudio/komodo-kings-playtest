// What a hit does to a body: it gets pushed, twists away, loses its footing, rolls, and scrambles back up. For everything that is not a komodo.
import { clamp, smooth, rnd, height, slide } from './island.js';
import * as A from './sound.js'; import * as Q from './qte.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, PI = Math.PI, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), out = u => 1 - (1 - clamp(u)) ** 3;
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
const S = b => b.re ||= { p: 100, vx: 0, vz: 0, j: 0, js: 1, jf: 0, dn: 0, dd: 1, ds: 1, roll: 0, land: 0, lean: 0, y: b.yaw, was: 0, safe: 0 };
const mass = b => Math.max(.3, b.K.r * b.size * 2), off = b => b.dead || b.state === 'gone' || b.K.body || b.K.boss || b.K.sky || b.K.car || b.K.gulp || me.held === b, stiff = b => b.elite || b.K.rex || b.K.nat;
/* your bites and your tail */
export function hit(b, fin, tail) {
  if (off(b)) return false; const r = S(b), m = mass(b), a = Math.atan2(b.x - me.pos.x, b.z - me.pos.z), v = (fin ? 8 : tail ? 8.5 : 3.8) / (.55 + m * 1.5) * (stiff(b) ? .35 : 1); r.j = fin || tail ? 1.15 : .9; r.js = sin(a - b.yaw) >= 0 ? 1 : -1; r.jf = cos(a - b.yaw); r.vx += sin(a) * v; r.vz += cos(a) * v; r.jv = Math.max(r.jv || 0, .15); if (tail) r.tw = 9 / (.6 + m); if (stiff(b) || Q.on()) return false;
  r.p -= (fin ? 52 : tail ? 46 : 17) / (.6 + m * .75) * (b.K.stomp ? .5 : 1); r.pt = 2; if ((r.p > 0 && !((fin || tail) && m < .8)) || r.safe > 0) return false; knock(b, clamp(1.7 - m * .3, .95, 1.5), fin || tail); return true;
}
export function knock(b, t, hard) {
  if (off(b) || stiff(b) || b.hk > 0 || b.sq > 0) return; const r = S(b), m = mass(b); r.p = 100; r.dn = r.dd = t; r.ds = r.js; r.safe = t + 3.5 + m * 2; r.roll = hard && m < .95 && !b.K.man ? 1 : 0; if (b.ring) { b.ring.t = 0; b.ring = null; } b.act = null; b.lift = 0; b.clamp = b.skid = 0; b.sw = 0; b.lunge = 0; b.t = b.state === 'stun' ? Math.max(b.t, t) : t; b.state = 'stun'; b.open = Math.max(b.open || 0, t); G.puff(b.x, b.z, Math.round(3 + m * 2), { size: .8 + m * .4, s: .5, v: 1.2 }); A.fall(clamp(m * .45)); if (m > .8) { G.say(b, 'KNOCKED DOWN', '#ffd66b', 30, 1.9 * b.size); G.shake(.5); }
}
export const land = (b, k = 1) => { S(b).land = k; };
export const down = b => (b.re?.dn || 0) > 0;
/* dogs that hang on slow you down */
export const drag = () => { let n = 0; for (const b of G.beasts) if (b.clamp > 0 && !b.dead && b.state !== 'gone') n++; return 1 - .2 * Math.min(2, n); };
export function step(b, dt) {
  if (b.K.body || b.K.boss || b.K.sky) return; const r = S(b); b.open = Math.max(0, (b.open || 0) - dt); r.safe = Math.max(0, r.safe - dt); r.pt = (r.pt || 0) - dt; if (r.pt < 0) r.p = Math.min(100, r.p + dt * 22); r.j = Math.max(0, r.j - dt * 2.8); r.jv = Math.min(r.j, (r.jv || 0) + dt * 13); r.land = Math.max(0, r.land - dt * 3.2);
  if (r.dn > 0) { r.dn -= dt; if (G.latch()?.b === b || Q.on() && Q.q.b === b || me.held === b) r.dn = 0; else { b.state = 'stun'; b.t = Math.max(b.t, .05); b.speed = 0; if (r.dn > r.dd - .5 && rnd() < dt * 9) G.puff(b.x, b.z, 1, { size: .9 }); } }
  if (Math.abs(r.vx) + Math.abs(r.vz) > .05) { const q = slide(b.x, b.z, r.vx * dt, r.vz * dt, b.K.r * .8, (b.K.hunts || b.K.brave || b.K.kick) && !b.K.man ? Math.max(.5, .65 * me.size) : .5); b.x = q[0]; b.z = q[1]; } if (r.tw > .05) { b.yaw += r.tw * dt; r.tw *= Math.exp(-dt * 7); } const f = Math.exp(-dt * (r.dn > 0 ? 3.4 : 6)); r.vx *= f; r.vz *= f;
  const rate = turn(r.y, b.yaw) / Math.max(dt, .001); r.y = b.yaw; r.lean = ease(r.lean, clamp(rate * Math.min(1, b.speed / 5) * .22, -.55, .55), 7, dt); if (r.was > .25 && (b.lift || 0) < .06) { r.land = 1; G.puff(b.x, b.z, 6, { size: 1.1 }); } r.was = b.lift || 0;
}
/* numbers for the animation. jv follows j: the body stays in the jaws while the picture is frozen and is thrown when it goes on */
export function shape(b) { const r = S(b); if (b.dead) return { lean: 0, jx: 0, jf: 0, down: 0, land: 0, spin: 0, ds: 1, hop: 0, up: 0 }; const u = r.dd - r.dn, d = r.dn > 0 ? out(u / .22) * (1 - smooth(.42, .02, r.dn)) : 0, e = r.dn > 0 && r.roll ? 1 - (1 - clamp(u / .6)) ** 2 : 0; return { lean: r.lean, jx: (r.jv || 0) * r.js, jf: (r.jv || 0) * r.jf, down: d, land: r.land, spin: e * 6.283, ds: r.ds, hop: e ? sin(e * PI) * .55 : 0, up: r.dn > 0 && r.dn < .42 ? sin(smooth(.42, 0, r.dn) * PI) : 0 }; }
