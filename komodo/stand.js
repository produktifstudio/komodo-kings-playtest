// The big grass eaters fight back. Before this you bit a buffalo, it ran in a circle and died.
//   The herd     bite one and two or three others of its kind turn round and charge, one after the other
//   The rage     at half its health it stands, stamps and comes twice without a pause. Its eyes are red while it lasts
// Every charge still draws its lane first (warn.js), and only one of them runs at a time, so there is always a side to jump to.
import { rnd } from './island.js'; import * as A from './sound.js';
let G, me, fx, next = 0, said = -99; export const init = g => { G = g; me = g.me; fx = g.fx; };
const big = b => !b.K.hunts && !b.K.nat && !b.K.boss && !b.gold && (b.K.brave || b.K.kick), alive = b => !b.dead && b.state !== 'gone', dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HOT = ['aim', 'rush'];
/* you bit it */
export function hurt(b) {
  if (!big(b) || !alive(b) || me.lab) return; const t = G.time();
  if (!b.mad9 && b.hp < b.max * .55 && b.hp > b.max * .12 && me.form > 0) { b.mad9 = 1; b.runs9 = 2; b.anger(); b.cool = .5; b.body.u.glow2.value.set(1, .10, .03, 1.1); b.body.u.glow.value.w ||= .01; A.cry[b.K.cry || b.kind]?.(1); G.say(b, 'ENRAGED', '#ff6a3a', 30, 2.1 * b.size); fx.ring(b.x, b.z, 2.2 + b.K.r, [1, .25, .05], .4); G.puff(b.x, b.z, 14, { size: 1.4, s: 1.1 }); }
  if (t < next || me.form < 1) return; const l = G.beasts.filter(o => o !== b && o.kind === b.kind && alive(o) && big(o) && !['fight', 'aim', 'rush', 'stun'].includes(o.state) && dist(o, b) < 18).slice(0, me.form > 3 ? 3 : me.form); next = t + 9; if (!l.length) return;
  l.forEach((o, i) => { o.bold9 = 1; o.anger(); o.cool = .7 + 1.5 * i + rnd(.3); o.lock = t + 5; }); next = t + 16; if (t - said > 45) { said = t; G.banner('The herd turns on you', 'Jump aside, one charge at a time'); A.stamp?.(.6); G.shake(.4); }
}
/* asked before a charge starts: may it run now? One lane at a time, except for the one that is enraged */
export const may = b => b.runs9 > 0 || !G.beasts.some(o => o !== b && big(o) && alive(o) && HOT.includes(o.state) && dist(o, b) < 24);
/* a charge is over. True: it turns round and comes again */
export function again(b) { if (!(b.runs9 > 0) || !alive(b)) return false; b.runs9--; if (!b.runs9) { b.body.u.glow2.value.w = 0; b.cool = 1.8; return false; } G.puff(b.x, b.z, 16, { size: 1.6, s: 1.2 }); b.cool = .15; return true; }
export const clearAll = () => { next = 0; said = -99; };
