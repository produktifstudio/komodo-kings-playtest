// Three things a player would miss: health that comes back, an empty stomach, no breath left. Each has a small sign on the body, one in the bars and a quiet sound.
import { clamp, mix, rnd } from './island.js';
import * as A from './sound.js'; import * as DS from './dust.js'; import * as PE from './peril.js';
const { sin, cos, max, abs } = Math, $ = i => document.getElementById(i); let G, me, hp = 1, soon = 0, slow = 0, noteT = 0, growl = 2, pant = 0, inn = 0, was = '';
export const st = { t: 0, puff: 0, lick: 0, mends: 0, growls: 0 };
export const init = g => { G = g; me = g.me; }; export const reset = () => { hp = 1; soon = slow = 0; growl = 2; st.lick = 0; };
/* out of breath: the whole front of the body goes up and down */
export const heave = () => st.puff * (.13 + .11 * sin(st.t));
export function step(dt) {
  const S = me.size, h = me.hp / me.max, d = h - hp; hp = h; noteT -= dt; st.lick = max(0, st.lick - dt); if (dt <= 0) return;
  // healing: warm motes rise from the back, two soft notes, and the bar shines while it grows
  if (d > 0 && d < .2) { soon += d; slow = .6; } slow -= dt; if (soon > .012) { if (noteT < -1.5) { st.mends++; A.mend(PE.st.on ? 1 : .7); } const n = noteT < -.5 ? 3 : Math.min(4, Math.ceil(soon * 60)); noteT = 0; for (let i = 0; i < n; i++) G.fx.spark(me.pos.x + rnd(-.34, .34) * S, me.pos.y + rnd(.30, .75) * S, me.pos.z + rnd(-.34, .34) * S, [1, .74, .26], { v: .12, up: .55 + .25 * S, size: .08 + .08 * S, life: 1.0, k: 1.3 + 2.4 * G.night() }); soon = 0; } if (slow < 0) soon *= Math.exp(-dt * 1.2); // the usual healing is slow, 1.3% in a second: it adds up as long as it goes on
  // hungry: the stomach growls, the tongue looks for food, and the small mark shows the way for a few seconds
  if (me.hunger < 25 && !me.eating && !me.lab) { if ((growl -= dt) < 0 && me.sinceHit > 3) { growl = mix(9, 24, me.hunger / 25); st.growls++; st.lick = 1.6; PE.st.hint = 4.5; A.growl(mix(1, .7, me.hunger / 25)); const e = $('hu').parentNode.parentNode; e.classList.remove('growl'); void e.offsetWidth; e.classList.add('growl'); } } else growl = .4;
  st.t += dt * 10.1; st.puff += ((me.spent && !(me.bite > 0 || me.whip > 0 || me.up > 0) ? 1 : 0) - st.puff) * (1 - Math.exp(-dt * 5));
  // out of breath: you hear it and see it leave the mouth
  if (me.spent) { if ((pant -= dt) < 0) { inn = 1 - inn; pant = inn ? .26 : .36; A.pant(inn); if (!inn) { const p = G.mouth(), a = me.yaw, v = 1.1 + max(0, me.speed) * .7, z = Math.min(.20 + .26 * S, .46 * S ** 1.25); for (let i = 0; i < (S < .7 ? 4 : 6); i++) DS.put(p.x + rnd(-.03, .03) * S, p.y - .02 * S, p.z + rnd(-.03, .03) * S, sin(a) * v * rnd(.7, 1.2), -.10, cos(a) * v * rnd(.7, 1.2), [1.5, 1.46, 1.38], z * rnd(.8, 1.2), .95, DS.VAPOUR, -999, 2.2, .55); } } } else pant = 0;
  const c = slow > 0 && h < .999 ? 'mend' : ''; if (c !== was) { was = c; $('hp').parentNode.classList.toggle('mend', !!c); }
}
