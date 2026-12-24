// What is under your feet: the sound of your steps, and the sea. It takes your speed bit by bit, and at the edge a wave carries you back.
import * as A from './sound.js';
import * as WD from './words.js';
import { Ed } from './edition.js';
import { wet, soil, tall, height, POND, LAND, clamp, mix, smooth } from './island.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
let G, me, last = 0, odd = 0, rate = 0, two = 0, t9 = 0, n = 0; export const init = g => { G = g; me = g.me; };

/* ---------- steps ---------- */
/* what the ground is made of here: earth, grass, sand, rock, snow or water */
export function ground(x, z, deep = wet(x, z)) {
  if (deep > .03) return 'water'; const [sand, rock] = soil(x, z), B = LAND.b; if (rock > .5) return 'rock'; if (sand > .5) return B.snow ? 'snow' : 'sand'; if (B.snow) return 'snow'; return tall(x, z) > (B.tall > .05 ? .10 : .22) ? 'grass' : 'earth';
}
/* one sound for each foot that comes down. A small body has such quick legs that it rattled, so there it is one sound for a pair of feet */
export function step(phase, deep, dt) {
  t9 += dt; const ph = Math.floor(phase / Math.PI); if (ph === last) return; const r = Math.abs(ph - last) / Math.max(t9, .02); last = ph; t9 = 0; if (me.speed < .5) { rate = 0; return; } rate = rate && r < 30 ? rate + (r - rate) * .3 : Math.min(r, 12); two = rate > (me.size < 1 ? 6.6 : 7.4) + (two ? -.4 : 0); odd++; if (two ? odd % 2 : rate > 6 && odd % 8 === 0) return; // never more than six a second
  n = (n + 1 + (Math.random() * 3 | 0)) % 5; const S = me.size, k = clamp(S / 1.4, .55, 1); A.foot(ground(me.pos.x, me.pos.z, deep), (me.sneak ? .07 : me.running ? .5 : .24) * k, S, n);
}

/* ---------- the edge of the sea ---------- */
const FAR = 4.5; let push = 0, wait = 0, gx = 0, gz = 0, told = 0, waves = 0, calm = 0; export const born = () => { told = push = wait = waves = 0; };
/* how much of your speed is left when you head for deep water: v: speed, deep: how deep you may go */
export function edge(v, deep, dt) {
  wait -= dt; calm += dt; if (calm > 9) waves = 0; const x = me.pos.x, z = me.pos.z; if (push > 0) { push -= dt; const w = Math.atan2(gx, gz), a = Math.atan2(sin(w - me.yaw), cos(w - me.yaw)); me.yaw += clamp(a, -1, 1) * dt * 5.5; return cos(a) > .3 ? 1 : 0; }
  if (v < .2 || height(x, z) > 3 || me.bite > 0 || me.air > .3 || hyp(x - POND.x, z - POND.z) < POND.r + 6 || me.law?.p && LAND.id === 'coral') return 1; const s = sin(me.yaw), c = cos(me.yaw); let d = 0; while (d < FAR && wet(x + s * (d + .5), z + c * (d + .5)) <= deep) d += .5; if (d >= FAR) return 1;
  { let a = 0, b = .5; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; wet(x + s * (d + m), z + c * (d + m)) <= deep ? a = m : b = m; } d += a; }
  if (d < .45 && wait <= 0) { gx = height(x + 1.5, z) - height(x - 1.5, z); gz = height(x, z + 1.5) - height(x, z - 1.5); const l = hyp(gx, gz); if (l > .02) { gx /= l; gz /= l; push = .65; wait = .8; calm = 0; const S = me.size, q = 7.5 + 2.2 * S; me.vx = gx * q; me.vz = gz * q; A.splash(clamp(.5 - .1 * waves, .16, .5) * clamp(.5 + S * .4)); spray(x, z, S); if (!waves++) G.shake(.12); if (!told) { told = 1; const T = G.saved.d.tips; if (!(T.sea >= 2)) { T.sea = (T.sea || 0) + 1; G.saved.save(); WD.tell(Ed.demo ? 'The current is too strong to swim here' : 'The current is too strong. Beat the giant of this island, then you can swim on', 5); } } return 0; } }
  return mix(wet(x, z) > .25 ? .66 : .42, 1, smooth(0, FAR, d)); // in the water you are slow already
}
function spray(x, z, S) { const f = G.fx, y = Math.max(height(x, z), 0) + .1; for (let i = -2; i < 3; i++) f.burst(x - gx * .7 * S + gz * i * .35 * S, y, z - gz * .7 * S - gx * i * .35 * S, [.86, .93, .95], 7, { v: 1.1 + S, up: 1.6 + S, g: 9, size: .11 + .07 * S, life: .6, k: 1 }); }
