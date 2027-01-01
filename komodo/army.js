// Ghost army: what you kill gets up again and fights for you, in its own body. The dead one stays where it lies, its ghost climbs out of it.
// A ghost is an animal of the same kind (G.beast) that is on no list: it does not think, this file moves it, and Beast.pose draws it. Men keep their guns and shoot, all others run up and bite, ram or swing.
import { V, clamp, rnd, height, slide, wet } from './island.js'; import * as A from './sound.js'; import * as GH from './ghost.js'; import * as F9 from './flash.js';
const { sin, cos, abs, min, max, hypot: hyp, atan2 } = Math, turn = (a, b) => atan2(sin(b - a), cos(b - a));
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; }; const C = [.45, 1, .88];
export const MAX = 5, LAST = 20, l = []; /* five at a time, twenty seconds each */
const GUNS = { rifle: [13, 1.5, 1], net: [9, 1.6, 1], captain: [14, 1.3, 1], gunner: [14, 1.5, 6], thrower: [12, 1.4, 4], sniper: [22, 2.4, 1], medic: [11, 1.5, 3], mortar: [12, 1.5, 3] }; /* how far, how often, how many shots */
/* machines have no ghost, and giants would fill the screen */
export const can = b => !b.K.boss && !b.K.mech && !b.K.car && !b.K.tank && !b.K.nat && !b.rot9 && b.role !== 'jaka' && b.kind !== 'cinder';
export function rise(b, d) {
  if (!can(b)) return 0; const on = l.filter(a => a.t > 0); if (on.length >= MAX) on[0].t = 0; const big = max(.5, min(b.size, b.kind === 'king' ? 1.7 : 9)), o = G.beast(b, big); o.yaw = b.yaw; o.hp = o.max = 1e9; o.state = 'fight'; o.ghost9 = 1; GH.wear(o.body);
  const g = b.K.man && GUNS[b.role]; l.push({ o, x: b.x, z: b.z, t: LAST, up: 0, cool: .9 + rnd(.3), d, g, n: 0, a: rnd(6), sp: clamp(b.K.run * (b.K.man ? 1.25 : 1), 5.5, 11), fly: b.K.sky ? 2.2 : 0 }); fx.ring(b.x, b.z, 1.2 + b.K.r, C, .6); A.gong?.([7, 12], .10); return 1;
}
const end = a => { const o = a.o; fx.burst(a.x, height(a.x, a.z) + .5 * o.size, a.z, C, 30, { v: 1.6, up: 2, size: .26, life: .9 }); GH.shed(o.body); G.E.scene.remove(o.body.g); o.body.free(); };
function fire(a, t, hit) { // one shot of a dead man's gun: a pale streak, and it counts at once
  const o = a.o, gun = o.body.gun; gun.updateWorldMatrix(true, false); const p = gun.localToWorld(V(0, .02, o.muz || .9)), y = height(t.x, t.z) + (t.air || 0) + .5 * t.size; fx.ribbon([p, V(t.x + rnd(-.2, .2), y, t.z + rnd(-.2, .2))], [.5, 1.3, 1.15], .05, .12); F9.shot(gun, o.muz || .9, .5, [.45, 1, .9], 0); o.sT = 0; o.kickT = .5; hit(t, a.d * (a.g[2] > 1 ? .30 : 1)); A.gun(.16);
}
function blow(a, t, hit) { const o = a.o, K = o.K; a.hit = .16; a.to = t; a.hitF = hit; if (K.man) { o.butt = .42; } else if (K.body) { o.bite = .34; } else if (K.cat || K.raptor) { a.sw = .5; } else if (K.kick || K.brave) { o.hk = .45; } else a.sw = .4; A.play('dig', .35, 1.1); }
const soar = (a, o, dt) => { const g = o.body.g; g.position.set(a.x, height(a.x, a.z) + a.fly * (a.hit > 0 ? .5 : 1) + o.hy, a.z); g.rotation.set(0, a.yaw, 0, 'YXZ'); o.body.raptor(dt, { time: G.time() + a.a, flap: 1, fold: 0, pitch: 0, grab: a.hit > 0 ? 1 : 0, down: 0, dead: 0 }); };
/* foes(x, z, r): whom it may hurt. hit(b, d): what it does to them */
export function step(dt, foes, hit) {
  for (let i = l.length - 1; i >= 0; i--) { const a = l[i], o = a.o, K = o.K, S = o.size; a.t -= dt; a.cool -= dt; a.up = min(1, a.up + dt / .7); if (a.t <= 0) { l.splice(i, 1); end(a); continue; }
    const d0 = hyp(a.x - me.pos.x, a.z - me.pos.z); if ((a.th = (a.th || 0) - dt) < 0 || a.tg?.dead || a.tg?.state === 'gone') { a.th = .4; const q = foes(me.pos.x, me.pos.z, 16).filter(b => b.state !== 'graze' || G.easy(b)); a.tg = q.find(b => !l.some(e => e !== a && e.tg === b)) || q[0] || null; } const t = a.up < 1 || me.sneak ? null : a.tg; if (d0 > 34) { a.x = me.pos.x - sin(me.yaw) * 2; a.z = me.pos.z - cos(me.yaw) * 2; }
    let gx = me.pos.x + sin(me.yaw + 2.2 + a.a) * (1.6 * me.size + 1.2 + K.r), gz = me.pos.z + cos(me.yaw + 2.2 + a.a) * (1.6 * me.size + 1.2 + K.r), v = clamp(hyp(gx - a.x, gz - a.z) * 2 - .6, 0, a.sp); o.aimK = max(0, (o.aimK || 0) - dt * 3);
    if (t) { gx = t.x; gz = t.z; const d = hyp(gx - a.x, gz - a.z), R = a.g ? a.g[0] : K.r * S + t.K.r + .7; v = d > R ? a.sp : a.g && d < 4 ? -2 : 0; if (d <= R + .3) { if (a.g) { o.aimK = min(1, (o.aimK || 0) + dt * 7); if (a.n > 0) { if (a.cool < 0) { a.cool = .09; a.n--; fire(a, t, hit); if (!a.n) a.cool = a.g[1]; } } else if (a.cool < 0 && o.aimK > .9) a.n = a.g[2]; } else if (a.cool < 0) { a.cool = 1.05; blow(a, t, hit); } } } else a.n = 0;
    if (a.up < 1) v = 0; if (a.hit > 0 && (a.hit -= dt) <= 0 && a.to && !a.to.dead && a.to.state !== 'gone') { hit(a.to, a.d); fx.burst(a.to.x, height(a.to.x, a.to.z) + .6, a.to.z, C, 10, { v: 2.4, size: .22 }); }
    const w = atan2(gx - a.x, gz - a.z), e = turn(a.yaw ?? o.yaw, w); a.yaw = (a.yaw ?? o.yaw) + (abs(v) > .3 || t ? clamp(e, -1, 1) * dt * 7 : 0); a.sp9 = (a.sp9 || 0) + (v - (a.sp9 || 0)) * min(1, dt * 7); const q = slide(a.x, a.z, sin(a.yaw) * a.sp9 * dt, cos(a.yaw) * a.sp9 * dt, .3 * S, .5); a.x = q[0]; a.z = q[1]; for (const b of l) if (b !== a) { const x = a.x - b.x, z = a.z - b.z, n = hyp(x, z), m = (K.r + b.o.K.r) * .9; if (n < m && n > .01) { a.x += x / n * (m - n) * .3; a.z += z / n * (m - n) * .3; } }
    /* what Beast.pose reads */
    o.x = a.x; o.z = a.z; o.yaw = a.yaw; o.speed = a.sp9; o.t = 5; o.air = a.fly; o.lift = 0; o.hy = -(1 - a.up) * 1.1 * S; o.curve = (o.curve || 0) + (clamp(e, -.4, .4) - (o.curve || 0)) * min(1, dt * 6); o.bite = max(0, o.bite - dt); o.hk = max(0, (o.hk || 0) - dt); o.butt = max(0, (o.butt || 0) - dt); o.sT = (o.sT ?? 9) + dt; o.ready = t ? 1 : 0; o.look = 0; a.sw = max(0, (a.sw || 0) - dt); o.poK = a.sw > 0 ? sin(a.sw / .5 * 3.14) * .8 : 0; o.charge = (o.charge || 0) + ((a.hit > 0 && !K.man ? 1 : 0) - (o.charge || 0)) * min(1, dt * 12); 
    if (a.fly) soar(a, o, dt); else o.pose(dt, d0, abs(a.sp9) > K.run * .42 ? 1 : 0); GH.fade(o.body, a.up, min(1, a.t / 1.5)); if (rnd() < dt * 7) fx.spark(a.x + rnd(-.4, .4) * S, height(a.x, a.z) + rnd(.1, 1) * S, a.z + rnd(-.4, .4) * S, C, { v: .2, up: .9, size: .2, life: .8 });
  }
}
export const clearAll = () => { for (const a of l) { GH.shed(a.o.body); G.E.scene.remove(a.o.body.g); a.o.body.free(); } l.length = 0; };
