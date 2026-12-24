// A big cat has you. Small bodies lie on their side under its paws and kick, a body bigger than the cat stands and shakes it off its flank.
// The jaws of the cat are led to your neck from where the two bodies really are, so it fits every size and never stands inside you.
import { clamp, V } from './island.js'; import * as Q from './qte.js'; import { girth } from './life.js'; import { P } from './knock.js';
const { sin, cos, abs, max, min, exp, atan2 } = Math, turn = (a, b) => atan2(sin(b - a), cos(b - a)), to = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
let G, me, H = null, k = 0; export const init = g => { G = g; me = g.me; }; const n = V(), j = V();
/* can it hold you down, or only hang on? */
export const small = b => me.form < 5 && me.size < 1.12 * b.size;
export function start(b) { const a = turn(me.yaw, b.yaw + Math.PI), s = sin(a) >= 0 ? 1 : -1; H = { b, down: small(b), s, a: me.yaw + s * (small(b) ? clamp(abs(a), .7, 1.5) : clamp(abs(a), 1.5, 2)) + Math.PI, t: 0, v: 0, up: 0, w: girth(G.body().j9).w * G.body().b.belly.scale.x * me.size }; b.hug9 = { }; }
/* once per step of the struggle. pop: 1 at a press, then it falls */
export function hold(dt, pop) {
  const h = H, b = h.b, B = G.body(), z = b.size; h.t += dt; h.pop = pop; b.yaw += clamp(turn(b.yaw, h.a), -1, 1) * min(1, dt * 9); B.g.updateMatrixWorld(true); b.body.g.updateMatrixWorld(true); n.setFromMatrixPosition((h.down ? B.b.neck : B.b.chest || B.b.neck).matrixWorld); j.setFromMatrixPosition((b.body.b.jaw || b.body.b.head).matrixWorld);
  const f = sin(b.yaw), c = cos(b.yaw), bite = max(0, sin(h.t * 7)), back = h.w * (h.down ? .75 : 1.25) + (.10 + .05 * (1 - bite)) * z, up = h.w * (h.down ? .8 : 1) + (.06 + .07 * (1 - bite) + (h.down ? 0 : .10)) * z, q = min(1, dt * (h.t < .3 ? 20 : 11)); b.x += clamp(n.x - f * back - j.x, -1, 1) * q; b.z += clamp(n.z - c * back - j.z, -1, 1) * q;
  h.v = clamp(h.v + clamp(n.y + up - j.y, -.5, .5) / z * dt * 14, -1.3, 1); h.up = to(h.up, pop, 30, dt); const s = h.t;
  Object.assign(b.hug9, { rear: max(0, h.v) + .30 * h.up + (h.down ? .10 : .45), graze: max(0, -h.v) * .9 * (1 - .5 * h.up), charge: max(0, -h.v) * .8 * (1 - .5 * h.up), stun9: 0, speed: 0, look: .35 * sin(s * 5.2) + .25 * sin(s * 11), crouch: h.down ? (.3 + .7 * max(0, -h.v)) * (1 - .8 * h.up) : 0, pounce: h.down ? .16 : .30, gape: .25 + .6 * (1 - bite), lean: .16 * sin(s * 3.7) - .10 * h.up, lift: .10 * z * h.up });
}
/* while it holds you, and the moment after */
export const cat = (b, dt) => { const g = b.hug9; if (!g) return 0; if (H?.b === b && Q.on() && Q.q.b === b) return g.lift || 0; for (const m in g) g[m] *= exp(-dt * 12); if ((g.off = (g.off || 0) + dt * exp(dt * 12)) > .3) b.hug9 = null; return g.lift || 0; };
export function step(dt) {
  const on = H && Q.on() && Q.q.b === H.b; k = to(k, on ? 1 : 0, on ? 16 : 9, dt); if (!H) return; if (!on) { H.pop = 0; if (k < .02) { H = null; k = 0; return; } } const t = H.t, p = H.pop || 0;
  P.gape = max(P.gape, k * (.45 + .3 * sin(t * 9))); P.side += k * (.5 * sin(t * 6.3) - H.s * .3); P.shake = max(P.shake, k * (H.down ? .12 : .35 + .5 * p));
}
const L = { faL: [0, 0, 0, 0], faR: [0, 0, 0, 0], haL: [0, 0, 0, 0], haR: [0, 0, 0, 0] };
/* your legs: all four kick at it while you lie there */
export function paws() { if (!H?.down || k < .02) return undefined; const t = H.t, p = H.pop || 0; let i = 0; for (const m in L) { const q = L[m], w = sin(t * 14 + i * 2.2), c = cos(t * 14 + i++ * 2.2), r = m[0] === 'h'; q[0] = k; q[1] = .11 + .05 * c; q[2] = -(r ? .23 : .18) - .06 * p - .09 * c; q[3] = (r ? .02 : .08) + .20 * w; } return L; }
/* the whole body: on its side with the belly to the cat, or upright and swinging */
export function pose(b) {
  if (!H || k < .01) return; const R = b.in.rotation, t = H.t, p = H.pop || 0, w = girth(b.j9).w * b.b.belly.scale.x; if (H.down) { const a = k * (1.35 + .16 * sin(t * 5.1) - .22 * p); R.z += H.s * a; R.y += k * .14 * sin(t * 4.3); b.in.position.y += w * abs(sin(a)) * .95; } else { R.z += k * H.s * (.10 + .16 * sin(t * 8.5) - .12 * p); R.y += k * .22 * sin(t * 8.5 + 1); b.in.position.y -= .03 * k; }
}
