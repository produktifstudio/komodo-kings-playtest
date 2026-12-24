// Who may shoot. Two of them at most, one after the other (sooner after a net, which does no harm by itself). A man behind a bush first steps out where you can see him. The others move, load and call.
import { clamp, rnd, clear, wet } from './island.js';
import * as A from './sound.js';
export const T = { max: 2, gap: [.95, 1.25], net: [.5, .65], out: 2.2, k: [1.16, 1.18, 1.54, 1.34], still: [.78, .78, .76] }; let G, me, next = 0, word = 0; export const init = g => { G = g; me = g.me; };
const live = b => !b.dead && b.state !== 'gone', dist = b => Math.hypot(b.x - me.pos.x, b.z - me.pos.z);
/* is he busy with an attack? The mutant and the jeep go by their own rules */
export const busy = b => live(b) && b.K.man && !b.K.car && b.role !== 'mutant' && (b.state === 'aim' || b.act && b.act.k !== 'ward' && b.act.k !== 'vent');
/* he wants to shoot but something stands between you. He keeps going the same way until he is clear of it, after T.out seconds he shoots all the same. b.at9: how old the answer of seen.js is, there is none for a man outside the picture */
export const out = b => G.time() - (b.dkL ?? -9) < .4, waits = b => out(b) ? G.time() - b.dk9 : 0;
const dark = b => b.hid9 > (out(b) ? .4 : .6) && dist(b) < 26 && G.time() - (b.at9 ?? -9) < .9, room = (b, s) => { let n = 0; const c = Math.cos(b.yaw) * s, f = -Math.sin(b.yaw) * s; for (const r of [1, 2, 3.2]) { if (!clear(b.x + c * r, b.z + f * r, .35) || wet(b.x + c * r, b.z + f * r) > .2) break; n++; } return n; };
/* the way is blocked: back the other way, not more than about once a second */
export const bump = b => { const t = G.time(); if (t - (b.bm9 ?? -9) > .9) { b.bm9 = t; b.side = -(b.side || 1); } };
export function ask(b) {
  const t = G.time(); if (next > t + 3) next = 0; if (dark(b)) { if (!out(b)) { b.dk9 = t; const s = b.dkS || b.side || (rnd() > .5 ? 1 : -1); b.side = room(b, -s) > room(b, s) ? -s : s; } b.dkS = b.side; b.dkL = t; if (t - b.dk9 < T.out) return false; } else b.dkS = 0; if (t < next) return false;
  let n = 0; for (const o of G.beasts) if (o !== b && busy(o)) n++; if (n >= T.max) return false; next = t + rnd(...b.role === 'net' ? T.net : T.gap); b.dkL = -9; return true;
}
/* what they shout to each other. One at a time */
export function call(b, w, v = .7) { const t = G.time(); if (word > t + 9) word = 0; if (t < word || !live(b)) return false; word = t + 3; G.say(b, w, '#ffd66b', 20, 2.1 * b.size + (b.air || 0)); A.shout(v * clamp(1.2 - dist(b) / 45)); return true; }
/* how many are after you: since only two may shoot, each shot counts more. T.k is for 1, 2, 3, 4 men, measured with hunters.py num pain against the game before */
export const men = () => { let n = 0; for (const o of G.beasts) if (live(o) && o.K.man && !o.K.car && o.role !== 'mutant' && o.state !== 'graze' && dist(o) < 40) n++; return n; };
/* a small lizard that stands still takes every one of these stronger shots, so they count a little less for it. T.still is for size 0 to 2, hunters.py num pain with HOW=still */
export const dmg = b => b.K.dmg * T.k[clamp(men() - 1, 0, 3)] * (me.form < 3 && Math.abs(me.speed || 0) < .6 ? T.still[me.form] : 1);
