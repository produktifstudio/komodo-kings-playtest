// Small rewards you feel: light that flies from what you beat into you, a push when you grow, a held breath when you dodge at the last instant, and the end of a whole group.
import { clamp, rnd, height } from './island.js'; import * as A from './sound.js'; import * as CO from './contact.js';
const { sin, cos, min, max, sqrt, atan2, hypot: hyp } = Math, CAP = 140, M = []; let G, me, fx, owe = 0, note = 0, noteT = 0, beat = 0, sure = 0, pfT = 0, lit = 0;
export const init = g => { G = g; me = g.me; fx = g.fx; };
export const clear = () => { for (const m of M) fx.mote(m.i); M.length = 0; owe = note = noteT = beat = sure = pfT = 0; };
/* ---------- 1. experience is light that comes to you ---------- */
/* n points leave b. The points count at once, only the bar waits until the light has arrived */
export function motes(b, n, c = [1, .74, .28]) {
  if (!b || b === me || b === me.pos || b.x === undefined && !b.pos || !G.playing()) return; const x = b.x ?? b.pos.x, z = b.z ?? b.pos.z, y = (b.y ?? height(x, z)) + .35 * (b.size || 1) * (b.K?.r ? 1 + b.K.r : 1), k = min(CAP - M.length, Math.round(clamp(2.5 + sqrt(n) * .8, 4, 26))); if (k < 1 || hyp(x - me.pos.x, z - me.pos.z) > 45) return;
  const used = new Set(M.map(m => m.i)); let i = 0; for (let j = 0; j < k; j++) { while (used.has(i)) i++; used.add(i); const a = rnd(6.28), v = rnd(1.2, 3.4) * (1 + .3 * (b.size || 1)); M.push({ i, x: x + sin(a) * .2, y, z: z + cos(a) * .2, vx: sin(a) * v, vy: rnd(2.4, 5), vz: cos(a) * v, t: -rnd(.26, .52) - j * .012, n: n / k, c, s: rnd(.20, .32) }); } owe += n;
}
/* what the bar has not got yet */
export const pending = () => owe;
function fly(dt) {
  if (noteT > 0 && (noteT -= dt) <= 0) note = 0; const S = me.size, tx = me.pos.x + sin(me.yaw) * .25 * S, ty = me.pos.y + .34 * S, tz = me.pos.z + cos(me.yaw) * .25 * S; let got = 0;
  for (let q = M.length - 1; q >= 0; q--) { const m = M[q]; m.t += dt; if (m.t < 0) { m.vy -= 9 * dt; const k = 1 - 2.2 * dt; m.vx *= k; m.vz *= k; const h = height(m.x, m.z) + .08; if (m.y < h) { m.y = h; m.vy = Math.abs(m.vy) * .4; } } else { const dx = tx - m.x, dy = ty - m.y, dz = tz - m.z, d = hyp(dx, dy, dz) || .01, v = 7 + 30 * m.t + 6 * S, k = 1 - Math.exp(-dt * (4 + 16 * m.t)); m.vx += (dx / d * v - m.vx) * k; m.vy += (dy / d * v + (d > 2 ? 1.2 : 0) - m.vy) * k; m.vz += (dz / d * v - m.vz) * k; if (d < .30 * S + .22 + v * dt || m.t > 1.6) { owe = max(0, owe - m.n); fx.mote(m.i); M.splice(q, 1); got++; continue; } }
    m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; fx.mote(m.i, m.x, m.y, m.z, m.c, m.s * (.85 + .15 * S)); }
  if (got) { note++; noteT = .7; beat = 1; lit = min(1, lit + .12 * got); if (note < 22) A.mote(note); if (!M.length) owe = 0; }
  if (beat > 0) { beat = max(0, beat - dt * 6); const e = lv9 ||= document.getElementById('lv'); if (e) e.style.transform = beat > 0 ? `scale(${(1 + .16 * beat).toFixed(3)})` : ''; } if (lit > 0) { lit = max(0, lit - dt * 2.4); const u = G.body()?.u.flash.value; if (u && u.w < .30 * lit) u.set(1, .80, .38, .30 * lit); }
}
let lv9 = null, up = 0;
/* called when a level card is taken. The push comes once the last card is closed */
export const grew = () => { up = .16; };
/* ---------- 2. you grew: everything small near you is thrown back, so a card in the middle of a fight buys you a breath ---------- */
export function surge(c = [1, .80, .34]) {
  const S = me.size, R = 4.5 + 2.6 * S, p = me.pos; let n = 0; for (const b of G.beasts) { if (b.dead || b.state === 'gone' || b.K.boss || b.K.car || b.K.sky || b.kind === 'king' || b.K.gulp || b.air > .8) continue; const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz); if (d > R || !(b.K.dmg || b.K.man)) continue; const k = 1 - d / R; CO.shove(b, atan2(dx, dz), (.7 + 1.1 * k) / (1 + (b.K.t || 0) * .25)); G.stun(b, .5 + .5 * k); n++; }
  fx.ring(p.x, p.z, R, c, .55, { w: .5 }); fx.ring(p.x, p.z, R * .62, [1, 1, .85], .38); fx.flash(p.x, p.y + 1, p.z, c, 60, .3); fx.burst(p.x, p.y + .2, p.z, c, 34, { v: 2 + 2.2 * S, up: 1.6, g: 5, size: .26, life: .7 }); G.puff?.(p.x, p.z, 14, { size: 1.2 }); G.shake(.4); A.surge(); return n;
}
/* ---------- 3. a dash that began just before the blow landed ---------- */
export function perfect(b) {
  if (pfT > 0 || !b || me.lab) return; pfT = 2.2; sure = 2.4; G.stop(.30); G.rest(35); G.rage(14); G.say(me.pos, 'PERFECT DODGE', '#9fe8ff', 30, 1.8); fx.ring(me.pos.x, me.pos.z, 1.6 + 1.5 * me.size, [.55, .85, 1], .45); A.perfect(); G.event('perfect');
}
/* the next bite after it always bites hard. Asks once */
export const strikes = () => { if (sure <= 0) return 0; sure = 0; return 1; };
/* ---------- 4. the last one of a group ---------- */
export function fell(b) {
  const g = b.squad || b.pk9; if (!g || b.few9 !== undefined) return; /* a crowd has its own word, see pace.js */ let n = 0; for (const o of G.beasts) if ((o.squad || o.pk9) === g) { if (!o.dead && o.state !== 'gone' && !o.gone9) return; if (o.dead && !o.K.car) n++; } if (g.n9) n = max(n, g.n9); if (n < 3 || g.done9) return; g.done9 = 1;
  G.stop(.42); G.shake(.3); G.rage(18); G.say(b, 'WIPED OUT', '#ffd66b', 38, 2.2); A.gong([0, 2, 4, 7], .2); G.event('wiped'); return n;
}
/* ---------- 5. hit it much harder than you had to, and the body flies. Whatever it hits falls over ---------- */
/* how much further it flies: 1 for a blow that was just enough, 2.2 for one that would have killed it three times */
export const force = b => b.K.boss || b.K.car || b.kind === 'king' ? 1 : 1 + 1.2 * clamp((-b.hp / b.max - .2) / 1.8, 0, 1);
export function thrown(b) {
  const v = hyp(b.dvx, b.dvz); if (!b.mi9 || v < 3.4 || b.K.gulp || (b.hy || 0) > 1.3 * b.size) return; for (const o of G.beasts) { if (o === b || o.dead || o.state === 'gone' || o.K.boss || o.K.car || o.K.sky || o.K.nat || o.kind === 'king' || o.kind === 'rival' || o.air > .8 || (o.K.t || 0) > (b.K.t || 0) + 1 || b.bow9?.has(o)) continue; if (hyp(o.x - b.x, o.z - b.z) > b.K.r * b.size + o.K.r * (o.size || 1) + .3) continue;
    (b.bow9 ||= new Set()).add(o); CO.shove(o, atan2(b.dvx, b.dvz), .35 + .10 * v); G.stun(o, 1); b.dvx *= .7; b.dvz *= .7; fx.burst(o.x, height(o.x, o.z) + .5, o.z, [1, .86, .6], 12, { v: 2.6, up: 1, g: 7, size: .16, life: .35 }); A.thump(.8); G.say(o, 'BOWLED OVER', '#ffd9a0', 22, 1.4); G.event('bowl'); o.hurt(min(o.max * .3, G.power() * 1.5), { plain: 1, src: 'Thrown bodies' }); if (b.bow9.size > 3) return; }
}
export function step(dt) { pfT -= dt; sure -= dt; if (up > 0 && (up -= dt) <= 0) surge(); if (M.length || beat > 0 || lit > 0 || noteT > 0) fly(dt); }
