// Near death, from 25% health: one alarm, then a quiet reminder. The edge of the picture, the heart, the sound, a wounded body, the way to food, one last chance.
import { clamp, mix, smooth } from './island.js';
import * as A from './sound.js';
const { sin, cos, max, min, exp, abs, hypot: hyp } = Math, $ = i => document.getElementById(i), IN = .25, OUT = .32, WAIT = 90; // it starts under IN and only ends over OUT, so it never flickers
let G, me, d9;
export const st = { on: false, k: 0, a: 9, calm: 0, q: 1, beat: 0, half: 0, hp: 1, alarms: 0, saved: -999, saves: 0, edge: 0, pu: 0, thump: 0, chest: 0, limp: 0, hint: 0 };
export const init = g => { G = g; me = g.me; d9 = g.saved.d; };
export const reset = () => { Object.assign(st, { on: false, k: 0, a: 9, calm: 0, q: 1, hp: 1, saved: -999, edge: 0, pu: 0, limp: 0, hint: 0 }); food = null; if (me) me.low9 = 0; A.muffle(1); };
const steady = () => d9.steady, deep = () => clamp((IN - me.hp / me.max) / IN); // 0 at 25% health, 1 at none

export function step(dt) {
  const h = me.hp / me.max, t = G.time(); if (h < st.hp - 1e-4) st.calm = 0; else st.calm += dt; st.hp = h;
  if (!st.on && h <= IN + 1e-4 && h > 0) { st.on = true; if (st.k < .3) { st.a = 0; st.alarms++; st.beat = .55; st.calm = 0; A.alarm(); G.rumble?.(.5, 220); G.tip('low', 'Badly hurt', 'Eat to heal. The small mark shows you food'); } } else if (st.on && h > OUT) st.on = false;
  me.low9 = st.on ? 1 : 0; st.k += ((st.on ? 1 : 0) - st.k) * (1 - exp(-dt * (st.on ? 9 : 1.8))); st.a += dt; st.hint = max(0, st.hint - dt); st.q += ((st.calm > 6 ? .5 : 1) - st.q) * (1 - exp(-dt * 1.2)); st.chest += dt * mix(7.5, 10, deep());
  const free = !(me.bite > 0 || me.whip > 0 || me.dash > 0 || me.leap || me.held || me.up > 0 || me.tumble > 0 || me.standK || G.latch()); st.limp += ((free ? st.k : 0) - st.limp) * (1 - exp(-dt * (free ? 4 : 16)));
  if (st.on) { const n = Math.floor(st.beat); st.beat += dt * mix(70, 100, clamp((IN - h) / .2)) / 60; if (Math.floor(st.beat) > n) { st.thump = 1; if (d9.heart) A.heart((st.calm > 8 ? .5 : 1) * mix(.62, 1, deep())); } } st.thump = max(0, st.thump - dt * 3.2);
  A.muffle(st.a < .6 ? 0 : 1 - .42 * st.k * st.q);
}
/* the picture. The edge swells with every second heartbeat, so less than once in a second */
export function view(F, on, dt) {
  const u = (st.beat % 2) * 60 / mix(70, 100, clamp((IN - me.hp / me.max) / .2)), pu = steady() || !st.on ? .5 : smooth(0, .22, u) * (1 - smooth(.22, 1.25, u)), al = steady() ? 0 : smooth(0, .06, st.a) * (1 - smooth(.10, .75, st.a)), k = on ? st.k * d9.low / 100 : 0; if (!on) { st.limp *= exp(-dt * 6); A.muffle(1); }
  st.pu = pu; F.peril = k * (mix(.22, .28, pu) * mix(1, 1.35, deep()) * st.q + al * .23); F.wide = al; if (k && F.peril < .001) F.peril = 0; return 1 - .17 * k * mix(.7, 1, st.q);
}
/* the wounded body: head low, mouth open, chest pumping, one leg that it does not trust */
export const pose = () => ({ down: .24 * st.limp, gape: st.limp * (.15 + .09 * sin(st.chest)), limp: st.limp });
/* a blow that would kill you before the alarm could warn you (from more than 25% health) leaves you one point and a second to get away. From 12% it made a bot's life 18% longer (lastchance.py). Fire and poison go out with it, and nothing eats at you in that second: with one point left they would kill you at once. Who starves gets none, hunger would do the same */
export const safe = () => G.time() - st.saved < 1;
export function last(n) { const t = G.time(); if (me.hp + n <= me.max * IN || t - st.saved < WAIT || me.hunger <= 0) return false; st.saved = t; st.saves++; me.hp = 1; me.inv = max(me.inv, 1); if (me.stt) me.stt.burn = me.stt.pois = 0; G.stop(.3); G.banner('Last breath', 'One second to get away'); A.gasp(); return true; }

/* ---- the health bar breaks ---- */
let was = null, shook = 0, hs = 1;
export function bar() {
  const e = $('hp').parentNode.parentNode; if (was !== st.on) { was = st.on; e.classList.toggle('dying', st.on); } if (shook !== st.alarms) { shook = st.alarms; if (!steady()) { e.classList.remove('jolt'); void e.offsetWidth; e.classList.add('jolt'); } }
  const s = st.on && !steady() ? Math.round((1 + .30 * st.thump ** 2) * 50) / 50 : 1; if (s !== hs) { hs = s; e.firstElementChild.style.transform = s > 1 ? `scale(${s})` : ''; }
}
/* ---- the way to food ---- */
let food = null, look = 0, fx = 0, fy = 0, fa = 0; const MEAT = typeof Path2D === 'undefined' ? null : new Path2D('M15.500 3a5.500 5.500 0 0 0-5.300 7l-6 6a2 2 0 1 0 1.400 1.400A2 2 0 1 0 8 19.800l6-6A5.500 5.500 0 1 0 15.500 3z');
const far = b => hyp(b.x - me.pos.x, b.z - me.pos.z), good = b => !b.rot9 && b.state !== 'gone' && b.state !== 'bones' && !b.K.boss && !b.K.man && (b.dead ? b.meat > .05 : !b.K.hunts && !b.K.brave && !b.K.sky && !b.guard && !b.mut && !b.alpha && G.gap(b) <= 0) && far(b) < 40;
const live = b => !b.dead && b.state !== 'gone' && !b.K.boss && !b.K.man && !b.K.hunts && !b.K.sky && !b.guard && b.kind !== 'king' && G.gap(b) <= 0 && far(b) < 40; // the next one of a streak
export function way(X, fw, fh, project, yaw, touch, dt) {
  const nx = st.next && !st.on && !(st.hint > 0), fit = nx ? live : good, want = st.on || st.hint > 0 || nx;
  if ((look -= dt) < 0) { look = .25; let best = null, bs = 99; if (want) for (const b of G.beasts) if (fit(b)) { const s = far(b) - (b.dead ? 8 : 0) - (b === food ? 5 : 0); if (s < bs) { bs = s; best = b; } } if (best !== food) { food = best; fa = 0; } }
  const b = food; fa += ((b && want && !(nx && b.dead) && b.state !== 'gone' && b !== me.eating && b !== me.meal ? 1 : 0) - fa) * (1 - exp(-dt * 5)); if (!b || fa < .02) return; const y = G.height(b.x, b.z) + (b.dead ? .5 : 1.1 * b.size), q = project(b.x, y, b.z), on = q && q[0] > 70 && q[0] < fw - 70 && q[1] > 60 && q[1] < fh - 120; let x, z, a, s = mix(.95, .72, clamp(far(b) / 40));
  if (on) { x = q[0]; z = max(60, q[1] - 62); a = Math.PI; } else { a = Math.atan2(b.x - me.pos.x, b.z - me.pos.z) - yaw; x = fw / 2 - sin(a) * fw * .62; z = fh / 2 - cos(a) * fh * .62; x = clamp(x, 56, fw - 56); if (nx && x > fw - 300) x = fw - 56; /* never on the counter */ z = clamp(z, x > fw - 260 ? touch ? 170 : 330 : x < 340 ? touch ? 110 : 225 : 96, fh - (touch && x > fw - 290 ? 205 : x < 300 && touch ? 215 : 150)); a = Math.atan2(fw / 2 - x, fh / 2 - z); a = -Math.atan2(-(x - fw / 2), -(z - fh / 2)); }
  if (fa < .2) { fx = x; fy = z; } else { const e = 1 - exp(-dt * 14); fx += (x - fx) * e; fy += (z - fy) * e; } X.save(); X.translate(fx, fy); X.globalAlpha = fa * .92; const R = 17 * s; X.fillStyle = '#1a0f08a8'; X.beginPath(); X.arc(0, 0, R + 3, 0, 7); X.fill(); X.save(); X.rotate(a); X.fillStyle = '#ffe2a8'; X.strokeStyle = '#1a0f08b0'; X.lineWidth = 2.5; X.beginPath(); X.moveTo(0, -R - 13 * s); X.lineTo(8 * s, -R - 4 * s); X.lineTo(-8 * s, -R - 4 * s); X.closePath(); X.stroke(); X.fill(); X.restore(); X.scale(s, s); X.translate(-12, -11.6); X.fillStyle = '#ffe2a8'; X.fill(MEAT); X.restore(); X.globalAlpha = 1;
}
