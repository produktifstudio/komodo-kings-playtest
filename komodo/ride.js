// Up his tail and over his back: while the Colossus fights for breath a bite takes you onto him. He bucks, you lean against it (A and D), and at his neck you tear one of the three burning plates off.
// play.js asks due() when you bite him, wrath.js has the moves of his body (ACT.buck). Every ride costs him a tenth of his health, three in one fight.
import * as A from './sound.js';
import * as Q from './qte.js';
import * as GI from './giants.js';
import * as KN from './knock.js';
import { V, clamp, mix, smooth, rnd, height } from './island.js';
import { fire } from './aspects.js';
const { sin, cos, hypot: hyp, PI, atan2, max } = Math, HOT = fire([1, .4, .1]), WAY = ['t3', 't1', 'hip', 'belly', 'chest', 'neck'];
let G, me, fx, R = null; export const init = g => { G = g; me = g.me; fx = g.fx; }, on = () => !!R;
export const MOST = 3, SHARE = .10, WAIT = 18;
/* a share of his health, whatever your build is: this is a deed, not a bite */
export function blow(b, k, src, color) { const h = b.hp, n = b.max * k; b.hurt(n, { big: 1, crit: 1, magic: 1, src, color }); if (!b.dead && h - b.hp < n) b.hp = max(b.max * .01, h - n); }
export const due = b => b.kind === 'titan' && !b.fair && !b.dead && b.state === 'fight' && b.gasp9 > .25 && (b.rides || 0) < MOST && G.time() > (b.rideT || 0) && !R && !Q.on() && !me.held && !KN.down() && G.playing();
/* the line along the top of him. u 0 tail, 1 neck */
const bone = (b, n) => b.body.b[n] ? n : n === 'neck' ? 'head' : n === 't3' ? 't2' : 'belly';
function spot(b, u) { const k = clamp(u) * (WAY.length - 1), i = Math.min(WAY.length - 2, k | 0), f = k - i, p = GI.at(b, bone(b, WAY[i])).lerp(GI.at(b, bone(b, WAY[i + 1])), f), h = [.07, .15, .25, .31, .30, .19]; p.y += mix(h[i], h[i + 1], f) * b.size; return p; }
const off = () => { me.held = null; me.cam9 = null; me.grip9 = undefined; me.up = me.vy = me.top = 0; document.body.classList.remove('cine'); R = null; };
export function clear() { if (R) { if (Q.on() && Q.q.ride) Q.clear(); off(); } }
export function go(b) {
  R = { b, t: 0, u: 0, x: me.pos.x, y: me.pos.y, z: me.pos.z, lean: 0, side: 1 }; b.rideT = G.time() + 99; b.gasp9 = 0;
  if (!Q.start({ title: 'Hold on', kind: 'roll', need: 10, d: 5.4, b, hold: 1, ride: 1, color: '#ffb14a', step: dt => climb(dt), tap: q => { R.side = q.side; R.lean = 1; const p = me.pos; fx.burst(p.x, p.y, p.z, HOT, 10, { v: 3, up: 2, g: 8, size: .22, life: .5 }); G.shake(.3); }, win: () => tear(), lose: () => thrown() })) { R = null; b.rideT = 0; return false; }
  b.act = { k: 'buck', t: 0, d: 9 }; b.cool = 1; me.leap = null; me.tumble = 0; A.whoosh(); A.titan(.4); G.say(me.pos, 'UP HIS BACK', '#ffb14a', 42, 2.6); document.body.classList.add('cine'); return true;
}
function climb(dt) {
  const q = R, b = q.b, S = me.size; if (!q) return; q.t += dt; const to = smooth(0, .5, q.t) * .16 + .84 * clamp(Q.q.n / Q.q.need); q.u += (to - q.u) * (1 - Math.exp(-3.4 * dt)); q.lean = max(0, q.lean - dt * 3); b.body.g.updateMatrixWorld(true); const p = spot(b, q.u), n = spot(b, q.u + .06), j = smooth(0, .42, q.t);
  p.y += (1 - j) * j * 9; const x = mix(q.x, p.x, j), y = mix(q.y, p.y, j), z = mix(q.z, p.z, j), w = atan2(n.x - p.x, n.z - p.z), s = q.side * q.lean * .30 * S; me.held = b; me.inv = 1; me.vx = me.vz = 0; me.pos.x = x + cos(w) * s; me.pos.z = z - sin(w) * s; me.up = max(0, y - max(height(me.pos.x, me.pos.z), 0)); me.vy = 0; me.yaw = w + sin(G.time() * 9) * .10; me.speed = 5; me.grip9 = clamp(atan2(n.y - p.y, hyp(n.x - p.x, n.z - p.z)), -.9, .9) * .8;
  if (rnd() < dt * 30) fx.spark(x, y, z, HOT, { v: 1, up: 2, size: .25, life: .6 }); G.shake(.10); me.cam9 = { x: mix(x, b.x, .15), y: .30 * S + .10 * b.size, z: mix(z, b.z, .15), yaw: b.yaw + .85 + .35 * sin(q.t * .7), pitch: .30, d: b.size * (1.55 - .35 * q.u), own: 1 };
}
function tear() {
  const { b } = R, p = me.pos, a = b.yaw + 1.2 * (rnd() < .5 ? 1 : -1); b.rides = (b.rides || 0) + 1; b.rideT = G.time() + WAIT; const x = p.x, y = p.y, z = p.z; off(); me.inv = 1.4; me.vx = sin(a) * 15; me.vz = cos(a) * 15; me.up = max(0, y - max(height(x, z), 0)); me.vy = -5; me.softT = 1;
  b.act = null; const h = b.hp; b.state = 'fight'; blow(b, SHARE, 'Rides'); b.leg -= b.legM * .3; G.stop(.26); G.shake(1.8); A.rip(1); A.boom(1); A.titan(.9); fx.boom(x, z, 7, HOT); fx.flash?.(x, y, z, [1, .5, .1], 160, .35);
  for (let i = 0; i < 70; i++) fx.spark(x + rnd(-1, 1), y + rnd(-.3, 1), z + rnd(-1, 1), i % 3 ? HOT : [.4, .33, .27], { v: 6, up: rnd(2, 10), g: 13, size: rnd(.25, .8), life: rnd(.7, 1.5), k: i % 3 ? 3 : .7 }); for (let i = 0; i < 6; i++) fx.ribbon([V(x, y, z), V(x + rnd(-4, 4), y + rnd(2, 7), z + rnd(-4, 4))], [1, .5, .12], .22, .45, { k: 1.4 });
  if (!b.dead) { b.act = { k: 'daze', t: .5, d: 3.0, f: 1 }; b.gasp9 = 2.4; G.say(b, 'PLATE TORN OFF', '#ff8a3d', 48, 5.5); G.event('takedown'); G.rest?.(40); } me.stamina = 100; return h - b.hp;
}
function thrown() { const { b } = R, p = me.pos, a = b.yaw + rnd(-.8, .8), y = p.y; b.rideT = G.time() + 9; off(); me.inv = 0; b.act = null; b.cool = .8; me.up = max(0, y - max(height(p.x, p.z), 0)); me.vy = -4; me.softT = 1; me.vx = sin(a) * 22; me.vz = cos(a) * 22; me.tumble = me.tumbleT = .9; me.tdir = 1; me.stun = max(me.stun, .5); G.say(p, 'THROWN OFF', '#ff7a55', 36, 2); A.whoosh(); G.shake(.8); G.pure(.10, b, 0); }
