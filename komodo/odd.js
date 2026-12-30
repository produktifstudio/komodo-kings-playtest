// Things nobody announces. A life has a clock of big events (pace.js, storms.js), and after a few lives you know it. These come on top, by chance:
//   on a kill    it splits into two, it swells and blows up, or it leaves far more than it should
//   on a meal    somebody smells the meat and wants it
//   by itself    a star falls. What lies in the crater may be a hidden power, and something strong got there first
import { V, rnd, height, clamp } from './island.js'; import * as A from './sound.js'; import * as BE from './beam.js'; import * as CH from './champs.js'; import * as RL from './relics.js'; import * as LO from './loot.js'; import { FAM } from './gear.js';
let G, me, fx, X, starT = 0, thief = 0, meal = 0, lastK = 0, fall = null; export const init = (g, x) => { G = g; me = g.me; fx = g.fx; X = x; };
const dist = b => Math.hypot(b.x - me.pos.x, b.z - me.pos.z), { sin, cos, max, min } = Math;
/* chance of one surprise when something of size falls. LUCK: what it is, out of 1 */
/* Danger 2: one kill in four swells up, whatever else chance has in mind */
const bomb = () => G.danger9(2) && Math.random() < .25;
export const ODDS = .13, LUCK = { split: .30, swell: .28, feast: .20, egg: .12, jackpot: .10 };
const roll = () => { let r = Math.random(); for (const k in LUCK) if ((r -= LUCK[k]) < 0) return k; return 'feast'; };
/* chance has a floor. The first surprise of a life falls in minute 5 at the latest and is a good one, and after four minutes without any the next kill of some size is sure */
const owed = () => me.odd9 === undefined ? me.t > 265 : me.t - me.odd9 > 240;
export function killed(b, want) {
  if (!want && (me.lab || X.demo() || b.K.gulp && me.form > 0 || b.K.boss || b.kind === 'king' || b.K.nat || b.champ || b.odd9 || b.K.car || b.few9 || !(want = bomb() ? 'swell' : want) && (G.time() - lastK < 14 || !owed() && Math.random() > ODDS))) return; const k = want || (me.odd9 === undefined || owed() && Math.random() < .5 ? LO.due() && Math.random() < .5 ? 'egg' : 'jackpot' : roll()), { x, z } = b, can = b.K.dmg && !b.K.man && !b.K.sky && !b.K.mech; lastK = G.time(); if (k !== 'swell' || !want) me.odd9 = me.t;
  if (b.K.gulp && k !== 'jackpot' && k !== 'egg') { G.heal(me.max * .3); G.rage(25); G.say(b, 'RICH MEAT', '#bfe27a', 32, 1.2); fx.ring(x, z, 1.6, [.6, 1, .4], .5); return 'feast'; }
  if (k === 'split' && can && !X.block()) { G.later(.55, () => { if (!G.playing()) return; b.meat = min(b.meat, .25); G.say(b, 'IT SPLITS', '#d9b3ff', 34, 2); fx.burst(x, height(x, z) + .7, z, FAM.void.c, 50, { v: 4, up: 4, size: .3 }); A.tear?.(.8); for (const s of [1, -1]) { const w = b.yaw + s * 1.57, o = CH.foe(b.kind, x + sin(w) * 1.1, z + cos(w) * 1.1, 2.2 + .3 * me.form, { size: (b.K.size || 1) * .62, mut: b.mut }); o.odd9 = 1; o.horde9 = 1; o.kept9 = 1; o.yaw = w; o.soft = (o.soft || 1) * .6; o.lvMul *= .7; } }); return k; }
  if (k === 'swell') { const r = 3.2 + .5 * b.K.r + .2 * me.form, c = FAM[b.el9 || b.mut]?.c || FAM.ember.c; G.say(b, 'IT SWELLS', '#ffb45e', 34, 2); fx.ring(x, z, r, [1, .2, .05], 1.35, { hold: 1, real: 1 }); A.charge(); b.meat = min(b.meat, .4); G.later(1.35, () => { fx.boom(x, z, r, c); fx.burst(x, height(x, z) + .8, z, c, 70, { v: 8, up: 6, g: 9, size: .3 }); BE.dome(x, z, r * .7, { c1: c, c2: BE.PALE, cracks: 5, cool: 3, stones: 9 }); A.boom(.8); G.shake(.8); G.explode(x, z, r + .6, G.might() * 2.2, b.el9 && b.el9 !== 'beast' ? b.el9 : 'ember', { idle: 1 }); if (G.playing() && Math.hypot(me.pos.x - x, me.pos.z - z) < r && !(me.inv > 0) && !me.leap) G.damage(me.max * .13, { K: { name: 'a swollen body' }, x, z, title: 'a swollen body', yaw: 0 }, 9); }); return k; }
  /* good luck shows before it falls: the body burns gold and three notes climb */ if (k === 'egg' || k === 'jackpot') { for (let i = 0; i < 3; i++) G.later(.2 * i, () => { A.gong([[0], [4], [7]][i], .24); fx.flash(x, height(x, z) + .5, z, [1, .75, .2], 14 + 16 * i, .28); fx.ring(x, z, 1.1 + .7 * i, [1, .78, .25], .35); }); G.later(.62, () => lucky(k, b, x, z)); return k; }
  G.heal(me.max * .22); G.rage(18); G.say(b, 'RICH MEAT', '#bfe27a', 32, 2); fx.ring(x, z, 3, [.6, 1, .4], .5); return 'feast';
}
function lucky(k, b, x, z) {
  if (k === 'egg') { LO.fall(x, z, max(1, X.rarity()), 'luck'); G.say(b, 'LUCKY', '#ffd66b', 32, 2); return k; }
  if (k === 'jackpot') { G.banner('Jackpot', 'Pick it all up'); A.gong([0, 4, 7, 12, 16], .22); for (let i = 0; i < 5; i++) G.later(.08 * i, () => RL.spill(x + rnd(-1.6, 1.6), z + rnd(-1.6, 1.6))); fx.burst(x, height(x, z) + .6, z, [1, .75, .2], 60, { v: 5, up: 6, g: 8, size: .3 }); G.rage(30); return k; }
}
/* ---- by itself ---- */
export function star(sure, at) {
  const q = at || CH.place(16, 27, 1); if (!q) return 0; const [x, z] = q; fall = { x, z, t: 3.2, sure }; G.strike(x, z, 5.5, 3.2, me.max * .3, 'void', { K: { name: 'a falling star' }, title: 'a falling star', x, z, yaw: 0, hurt() { } }, 1); G.banner('A star is falling', 'Something is inside it'); A.rise?.(.5); return 1;
}
function landed(q) {
  const { x, z } = q; BE.beam(x, z, { c1: BE.PALE, c2: FAM.void.c, r: 1.3, h: 60, life: 1.6, ring: 10, cracks: 9, cool: 9, stones: 18, dust: 1 }); A.boom(1); G.shake(1.4); G.smash?.(x, z, 5, 0, 0, { big: 1, max: 3 }); LO.fall(x, z, 3, 'star', { till: 0 }); const g = rnd() < .6 && !CH.here() ? CH.champion({ at: [x + 2.5, z + 1.5] }) : 0; G.banner('It cracked open', g ? 'Something strong got there first' : 'Take what is inside'); 
}
/* somebody smells your meal */
function thieves() {
  const f = me.form, n = f < 2 ? 0 : CH.raptors(min(4, 1 + (f >> 1)), 1); if (!n && !G.dogs(min(5, 2 + f))) return 0; G.banner('Something smells your kill', 'Keep eating, or stand and fight for it'); if (!n) A.howl(.8); return 1;
}
export const clearAll = () => { starT = rnd(170, 330); thief = rnd(60, 100); meal = 0; fall = null; };
export function step(dt) {
  if (!G.playing() || me.lab || X.demo()) return; if (fall) { const q = fall; q.t -= dt; const y = height(q.x, q.z) + q.t * 24, p = V(q.x - q.t * 11, y, q.z - q.t * 5); for (let i = 0; i < 3; i++) fx.spark(p.x + rnd(-.4, .4), p.y + rnd(-.4, .4), p.z + rnd(-.4, .4), i ? FAM.void.c : [1, 1, 1], { v: .8, dx: -9, up: 14, size: rnd(.6, 1.7), life: .8 }); if (q.t <= 0) { fall = null; landed(q); } return; }
  const stop = X.block() || X.sky(); thief -= dt; if (me.eating && me.eating.K.r > .35 && me.form > 0) meal += dt; else meal = max(0, meal - dt * .3); if (meal > 1.4 && thief < 0 && !stop && !X.busy() && !X.fight()) { meal = 0; thief = thieves() ? rnd(95, 160) : 15; }
  if (me.form > 1 && !stop && (starT -= dt) < 0) { if (!X.busy() && !X.fight() && star()) starT = rnd(300, 520); else starT = 6; }
}
export const test = k => k === 'star' ? star(1) : k === 'thieves' ? thieves() : 0;
