// Thrown across the island: a flight of two seconds with a film camera that you still play. Press on the beat and you land on your feet, miss it and you leave a crater.
import * as A from './sound.js';
import * as Q from './qte.js';
import * as BE from './beam.js';
import { V, rnd, height, wet, slope, reach, clamp, mix, smooth } from './island.js';
const { sin, cos, hypot: hyp, PI, atan2, max, min } = Math;
let G, me, fx, f = null; export const init = g => { G = g; me = g.me; fx = g.fx; }, on = () => !!f;
export function clear() { if (f && me.held === f.b) { me.held = null; me.up = me.vy = me.top = 0; } if (f) { me.cam9 = null; me.grip9 = undefined; if (Q.on() && Q.q.fly) Q.clear(); } f = null; }
/* a place to come down: dry, flat, inside the island, as far as it goes in that direction */
function goal(x, z, a) { let best = null; for (let i = 0; i < 70; i++) { const w = a + rnd(-.7, .7) * (1 + i / 50), r = rnd(24, 46), X = x + sin(w) * r, Z = z + cos(w) * r; if (height(X, Z) < .8 || wet(X, Z) > -.3 || slope(X, Z) > .55 || !reach(X, Z)) continue; const sc = r - 16 * Math.abs(w - a); if (!best || sc > best.sc) best = { sc, X, Z }; } return best; }
/* from: where the hand lets go. d: the damage of a bad landing. Returns false when there is nowhere to go */
export function go(b, from, a, d, name, part = 0) { // part: this share of your health a bad landing costs, in place of d
  const g = goal(from.x, from.z, a); if (!g || f) return false; const T = clamp(hyp(g.X - from.x, g.Z - from.z) / 21, 1.55, 2.1);
  f = { b, d, part, name, t: 0, T, x: from.x, y: from.y, z: from.z, X: g.X, Z: g.Z, a: atan2(g.X - from.x, g.Z - from.z), ok: null }; me.held = b; me.inv = T + .5; me.stt = {}; me.tdir = 1; A.whoosh(); A.boom(.7); G.shake(1.3); G.stop(.22); G.say(me.pos, 'THROWN', '#ff7a55', 44, 3); BE.ring(from.x, from.z, 7, { c1: [1, .8, .55] });
  Q.start({ title: 'Land on your feet', kind: 'beat', need: 1, lives: 0, v: 1 / (T - .10), b, hold: 1, fly: 1, color: '#7fd8ff', win: q => { if (f) f.ok = q.perfect ? 2 : 1; }, lose: () => { if (f) f.ok = 0; } }); fx.ring(g.X, g.Z, 3.4, [.5, .85, 1], T, { hold: 1 }); return true;
}
export function world(dt) {
  if (!f) return; const q = f; if (!G.playing()) { if (me.hp <= 0) clear(); return; } q.t += dt; const u = min(1, q.t / q.T), S = me.size, x = mix(q.x, q.X, u), z = mix(q.z, q.Z, u), top = 7 + .16 * hyp(q.X - q.x, q.Z - q.z), y = mix(q.y, height(q.X, q.Z), u) + 4 * top * u * (1 - u), g = height(x, z);
  me.pos.x = x; me.pos.z = z; me.up = max(0, y - max(g, 0)); me.vy = 0; me.held = q.b; me.vx = me.vz = 0; me.inv = max(me.inv, .2); const save = q.ok > 0; if (!(me.tumble > .06) && u < .8 && !save) me.tumble = me.tumbleT = .62; me.grip9 = save ? mix(-.2, .35, u) : mix(-.9, .7, u); me.yaw = q.a + (save ? 0 : sin(q.t * 7) * .5);
  for (let i = 0; i < 3; i++) fx.spark(x + rnd(-.5, .5) * S, y + rnd(0, .8) * S, z + rnd(-.5, .5) * S, [1, .93, .82], { v: .3, size: .5, life: .5, k: .7 }); if (rnd() < dt * 26) fx.ribbon([V(x - sin(q.a) * 2.6, y + rnd(0, S), z - cos(q.a) * 2.6), V(x, y + rnd(0, S), z)], [1, .95, .85], .05, .3, { k: .5 });
  /* first the giant gets small behind you, then you see where you are going to land */
  const s = smooth(.34, .62, u); me.cam9 = { x, y: .4 * S, z, yaw: q.a + PI * (1 - s) + .35 * sin(u * 5), pitch: mix(-.10, .42, s), d: 3.4 + 2.2 * S + 2.5 * smooth(0, .3, u), own: 1 }; G.E.fx.blur = max(G.E.fx.blur || 0, .4 * (1 - u));
  if (u < 1) return; f = null; me.held = null; me.cam9 = null; me.grip9 = undefined; me.up = me.vy = me.top = 0; if (Q.on() && Q.q.fly) Q.clear(); const c = [1, .82, .55]; G.puff(x, z, 34, { size: 2.2, s: 2.6, v: 2.4 }); G.scar?.(x, z, 3.2 + S, save ? 'crack' : 'crater', q.a, 1); G.smash?.(x, z, 3.4, sin(q.a), cos(q.a), { big: 1 }); fx.ring(x, z, 7 + S, c, .5); A.boom(1); A.slam();
  if (save) { const p = q.ok > 1; if (q.part && !p) { me.inv = 0; G.pure(q.part * .4, q.b, 0); } me.inv = 1; me.vx = sin(q.a) * 11; me.vz = cos(q.a) * 11; G.landed(1.4); G.event(p ? 'perfect' : 'dodge'); G.say(me.pos, p ? 'PERFECT LANDING' : 'ON YOUR FEET', '#7fd8ff', p ? 46 : 36, 2.6); G.explode(x, z, 6 + S, G.might() * (p ? 3 : 1.6), 'beast', { idle: 1, src: 'Landings' }); BE.dome(x, z, 3 + S, { c1: [.5, .85, 1], c2: BE.GOLD, cracks: 7, cool: 3, stones: 14, dust: 1 }); G.rest(p ? 60 : 25); G.shake(1.2); }
  else { me.inv = 0; G.shake(2); G.stop(.12); me.stun = max(me.stun, .8); me.tumble = me.tumbleT = .8; me.vx = sin(q.a) * 14; me.vz = cos(q.a) * 14; if (q.part) G.pure(q.part, q.b, 3); else G.damage(q.d, q.b, 3); }
}
