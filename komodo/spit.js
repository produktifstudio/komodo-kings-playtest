// The ranged attack. Right click or R fires it, and it takes the element of your strongest family.
// Bites load it again, so fights go close, far, close. Venom points make it hit harder, Strength points are for bites.
import { V, clamp, rnd, height, slide } from './island.js';
import { FAM } from './gear.js'; import { holds } from './affin.js';
import { shown } from './natives.js';
import * as A from './sound.js'; import * as SH from './shots.js'; import * as DS from './dust.js'; import * as FL from './flame.js'; import { hid } from './cunning.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
let G, me, fx; const shots = []; let flame = null;
export const init = g => { G = g; me = g.me; fx = g.fx; }, clearAll = () => { shots.length = 0; flame = null; };
export const KIND = { venom: ['Acid spit', 'poison splash'], ember: ['Fire breath', 'short range, burns groups'], storm: ['Lightning bolt', 'instant, stuns for a moment'], frost: ['Ice shards', 'three fast shards that slow'], void: ['Void orb', 'slow, pulls and pierces'], spirit: ['Soul bolts', 'follow the target and heal you'], beast: ['Shockwave', 'throws everything back'] };
export const max = () => me.path === 'drake' ? 4 : 3, cost = 1;
const mid = b => V(b.x, height(b.x, b.z) + (b.air || 0) + .55 * b.size * (b.K.gulp ? .4 : 1), b.z), live = b => !b.dead && b.state !== 'gone' && b.state !== 'rise0';
const mouth = () => V(me.pos.x + sin(me.yaw) * .95 * me.size, me.pos.y + (me.up || 0) + .50 * me.size, me.pos.z + cos(me.yaw) * .95 * me.size);
const near = (p, r) => G.beasts.filter(b => live(b) && hyp(b.x - p.x, b.z - p.z) < r + b.K.r * (b.K.boss ? 1.4 : 1) && Math.abs(mid(b).y - p.y) < r + .9 * b.size);
/* the animal closest to where you look, flying ones too */
export function target(yaw, R = 22) { let best = null, s = 9; for (const b of G.beasts) { if (!live(b) || b.K.nat && !shown(b) || b.kind === 'king' && hid(b) || b.tc?.k === 'lie') continue; const dx = b.x - me.pos.x, dz = b.z - me.pos.z, d = hyp(dx, dz) - b.K.r; if (d > R || d < .2) continue; const a = Math.abs(turn(yaw, Math.atan2(dx, dz))); if (a > .42 && !(d < 4 && a < .8)) continue; const q = a * 2.4 + d / R - (b.K.hunts ? .25 : 0); if (q < s) { s = q; best = b; } } return best; }
function hurt(b, k, f, o = {}) {
  let d = G.ranged() * k * (b.alpha?.includes('armor') ? .5 : 1); const up = b.K.sky && b.air > 1, open = b.kind === 'titan' && b.act?.k === 'beam' && b.act.t < 1.5;
  if (open) { b.act = null; b.cool = 2.4; b.leg -= b.legM * .3; d *= 4; G.say(b, 'BACKFIRE', '#ffd66b', 40, 5); fx.boom(b.x, b.z, 7, [1, .5, .12]); A.boom(1); G.shake(1); G.event('backfire'); }
  if (b.K.man && b.state === 'aim') { b.state = 'fight'; b.cool = 1.2; G.say(b, 'Missed his shot', '#ffd66b', 20, 2.1); }
  G.hit(b, d, f, { src: KIND[f][0], far: 1, ...o }); if (!live(b)) return;
  if (up) { if (b.ring) { b.ring.t = 0; b.ring = null; } if (me.held === b) return; G.stun(b, b.K.big ? 2.2 : 2.8); b.speed = 0; G.say(b, 'KNOCKED DOWN', '#ffd66b', 30, 1.6); fx.burst(b.x, mid(b).y, b.z, FAM[f].c, 20, { v: 3 }); G.event('down'); }
}
/* the shot as the pictures want it */
const put = s => { s.x = s.p.x; s.y = s.p.y; s.z = s.p.z; s.vx = s.v.x; s.vy = s.v.y; s.vz = s.v.z; };
export function fire(yaw) {
  const f = G.main(), c = FAM[f].c; if (me.sac < 1) { A.click(.5); G.say(me.pos, 'Empty. Bite to reload', '#ffe2b0', 18, 1.2); me.shotCool = .3; return; }
  if (me.spent || me.stamina < 2) { A.click(.5); G.say(me.pos, 'Out of breath', '#cfe6c8', 18, 1.2); me.shotCool = .3; return; } G.tire(8); me.sac -= 1; me.shotCool = f === 'ember' ? .75 : .5; me.spitT = me.spitD = f === 'ember' ? .62 : .34; const t = target(yaw), a = t ? Math.atan2(t.x - me.pos.x, t.z - me.pos.z) : yaw; me.yaw += clamp(turn(me.yaw, a), -1.4, 1.4); me.speed *= .5; const h = mouth(), e = t ? mid(t) : V(h.x + sin(yaw) * 16, 0, h.z + cos(yaw) * 16); if (!t) e.y = height(e.x, e.z) + .5; const D = Math.max(.5, h.distanceTo(e)), u = e.clone().sub(h).divideScalar(D), S = me.size; G.event('shot'); fx.flash(h.x, h.y, h.z, c, 26, .18);
  const shot = (o, r) => { const s = { f, r, one: 1, c, p: h.clone(), n: new Set(), t: 1.6, b: t, ...o }; put(s); shots.push(s); SH.launch(s, 1); };
  if (f === 'venom') { const tt = clamp(D / 19, .15, .85); shot({ v: V(u.x * D / tt, (e.y - h.y) / tt + 7 * tt, u.z * D / tt), g: 14 }, .13 + .09 * S); A.play('dig', .8, 1.7); A.hiss(.35, .25, 1500, .8, 500); }
  if (f === 'ember') { flame = { t: .55, k: 0, n: 0 }; A.beam?.(.5); A.hiss(.5, .6, 700, .6, 300); }
  if (f === 'frost') for (let i = -1; i < 2; i++) { const w = u.clone().applyAxisAngle(V(0, 1, 0), i * .10); shot({ v: w.multiplyScalar(29) }, .07 + .06 * S); A.ricochet?.(.25); }
  if (f === 'void') { shot({ v: u.clone().multiplyScalar(10), t: 2.1, z0: 0 }, .22 + .16 * S); A.blink(); }
  if (f === 'spirit') for (let i = -1; i < 2; i += 2) shot({ v: u.clone().applyAxisAngle(V(0, 1, 0), i * .8).multiplyScalar(13), home: 1, t: 2 }, .09 + .07 * S), A.blink();
  if (f === 'storm') { A.zap(1); const hitp = t ? e : h.clone().addScaledVector(u, 16); fx.bolt(h, hitp, c, { w: .012 + .055 * S, jag: .07, life: .3 }); SH.pop(SH.STAR, h.x, h.y, h.z, .3 + .25 * S, c, .12, { mine: 1 }); SH.pop(SH.STAR, hitp.x, hitp.y, hitp.z, .5 + .4 * S, c, .16, { mine: 1 }); fx.flash(hitp.x, hitp.y, hitp.z, c, 60, .2); if (t) { hurt(t, .95, f); if (live(t) && !t.K.boss && !(t.K.sky)) G.stun(t, .45); let q = t; for (const o of near(e, 6).filter(o => o !== t).slice(0, 2)) { fx.bolt(mid(q), mid(o), c, { w: .01 + .035 * S }); hurt(o, .5, f); q = o; } } }
  if (f === 'beast') { A.cry.komodo(1); A.slam(); G.shake(.6); const R = 5.5 + 2.2 * S; SH.roar(me.pos.x, me.pos.z, me.yaw, .62, R, .5 * S, c); for (const b of G.beasts) { if (!live(b)) continue; const d = hyp(b.x - me.pos.x, b.z - me.pos.z), w = Math.atan2(b.x - me.pos.x, b.z - me.pos.z); if (d > R + b.K.r || Math.abs(turn(me.yaw, w)) > .62) continue; hurt(b, .75, f); if (!live(b) || b.K.boss || b.K.sky || b.kind === 'king') continue; const q = slide(b.x, b.z, sin(w) * 2.8, cos(w) * 2.8, b.K.r, .5); b.x = q[0]; b.z = q[1]; G.stun(b, .7); } }
}
export function step(dt) {
  me.shotCool = Math.max(0, (me.shotCool || 0) - dt); me.spitT = Math.max(0, (me.spitT || 0) - dt); me.sac = Math.min(max(), (me.sac ?? 3) + dt * .10);
  if (flame) { const F = flame; F.t -= dt; const h = mouth(), S = me.size, R = 4.6 + 2.6 * S; DS.breath(h, me.yaw, .27, R * 2.1, R * 1.05, FAM.ember.c, 0, dt * 85 + rnd() | 0, -.05); FL.breath('spit', h.x, h.y, h.z, me.yaw, -.05, FL.fan(.95 * S, .42, R - .95 * S), R - .95 * S, dt, 0, 0); if (rnd() < dt * 50) { const w = me.yaw + rnd(-.26, .26), v = rnd(9, 13) * (.7 + .3 * S); fx.spark(h.x, h.y, h.z, [1, .6, .18], { v: .8, dx: sin(w) * v, dz: cos(w) * v, dy: rnd(-.6, 1.4), size: .07, life: R / v, g: 2 }); } if ((F.k -= dt) < 0) { F.k = .13; fx.flash(h.x + sin(me.yaw) * 2, h.y, h.z + cos(me.yaw) * 2, [1, .45, .1], 40, .16); for (const b of G.beasts) { if (!live(b) || b.air > 5) continue; const d = hyp(b.x - me.pos.x, b.z - me.pos.z), w = Math.atan2(b.x - me.pos.x, b.z - me.pos.z); if (d < R + b.K.r && Math.abs(turn(me.yaw, w)) < .42 + b.K.r / Math.max(1, d)) { hurt(b, .30, 'ember', { quiet: F.n > 0 }); G.burn(b, 3, G.ranged() * .16); } } F.n++; } if (F.t < 0) flame = null; }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], p = s.p; s.t -= dt; if (s.g) s.v.y -= s.g * dt; if (s.home && s.b && live(s.b)) { const w = mid(s.b).sub(p).normalize().multiplyScalar(17); s.v.lerp(w, 1 - Math.exp(-dt * 6)); } p.addScaledVector(s.v, dt); put(s); SH.fly(s, dt, 1); let on = 0, end = s.t < 0 || p.y < height(p.x, p.z) - .05;
    if (s.f === 'void') { for (const b of near(p, 3.2)) if (!b.K.boss && b.kind !== 'king' && !b.K.sky) { const q = slide(b.x, b.z, (p.x - b.x) * dt * 2.2, (p.z - b.z) * dt * 2.2, b.K.r, .5); b.x = q[0]; b.z = q[1]; } if ((s.z0 -= dt) < 0) { s.z0 = .24; for (const b of near(p, 1.5)) hurt(b, .34, 'void'); } }
    else if (!end) for (const b of near(p, .35 + .1 * me.size)) { if (s.n.has(b)) continue; s.n.add(b); end = true; on = 1; if (s.f !== 'venom') { hurt(b, s.f === 'frost' ? .42 : .50, s.f); if (s.f === 'frost' && live(b) && holds(b, 'frost')) b.chill = Math.max(b.chill || 0, 3); if (s.f === 'spirit') G.heal(me.max * .02); A.bite(.4); } break; }
    if (end) { if (s.f === 'venom') { fx.boom(p.x, p.z, 1.7, FAM.venom.c); A.play('dig', .7, 1.3); for (const b of near(p, 1.7)) hurt(b, .62, 'venom', { venom: 2 }); } else SH.hit(s, on, 1); shots.splice(i, 1); }
  }
}
export const reload = n => { const a = me.sac | 0; me.sac = Math.min(max(), me.sac + n); if ((me.sac | 0) > a) A.gong([7 + (me.sac | 0) * 2], .06); };
