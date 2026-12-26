// The lens in a fight with an animal. A big body hides what stands in front of it, so the lens steps aside: to one shoulder, and only a little higher, because the horizon and the sky must stay in the picture.
// It asks one question: how much of him is behind you, from here and from a few places close by? Only when too much is hidden does it move,
// no further than needed, slowly, and never while the mouse moves. When you can see him it stands still.
// Giants, Kings, films, grips and the finishing moment have a lens of their own and are left alone.
import * as GH from './ghost.js'; import * as SLO from './slow.js'; import * as TG from './tongue.js';
import * as T from 'three';
import { clamp, smooth } from './island.js';
import * as LN from './lens.js';
import { U } from './engine.js';
const { sin, cos, abs, max, min, hypot: hyp, exp, atan2 } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
const HOT = new Set(['aim', 'mark', 'rush', 'pounce', 'swipe']), NEAR = new Set(['fight', 'stun', 'stalk', 'pin']);
// top: never looks further down than this by itself, or the horizon leaves the picture. much: hidden share that starts a move. fine: the share it looks for. turn, rise: most radians a second. wait: pause after the mouse. stay: how long it keeps a side. meet: a fight shorter than this moves nothing
export const SET = { much: .2, fine: .12, turn: 1, rise: .35, sink: .2, top: .4, wait: .5, stay: 1.5, meet: .5, pane: .7 };
const SIDE = [.4, .7, 1, 1.3, 1.6], UP = [0, .1, .2], N = 1 + SIDE.length * UP.length * 2, seen = new Float32Array(N), done = new Uint8Array(N), way = i => [(i - 1) % 2 ? -1 : 1, SIDE[(i - 1 >> 1) % 5], UP[(i - 1) / 10 | 0]];
let foe = null, side = 1, wide = 0, lift = 0, held = 9, away = 9, now = 0, turning = false, rate = 0, rise = 0, next = 0, bodyT = 0, mine = [], his = [], hisOf = null, was = null, rest = 9, met = 0, pause = SET.wait, last = 0, sum = 0, since = 9, dir = 1, down = 0, lastP = 0, lower = 0, ref = null, base = null, fade = 0, long = 0, blind = 0, open9 = 0; const high = [1, 1, 1];
export const state = () => ({ foe, open: open9, hidden: now, side, wide, lift, turning, rate, pause }); // for the tests
export const ask = (view, yaw, pit) => hidden(view, yaw, pit); export const on = () => !!foe, lean = (o, b) => b.kind !== 'king' && b === foe ? side : o >= 0 ? 1 : -1; // which shoulder a duel looks over
export const most = (o, b, idle) => b.kind === 'king' ? 1 : smooth(idle9(), idle9() + .5, idle) * (b === foe ? .385 + .615 * smooth(1.35, 2.2, abs(o)) : 1); // and how fast it may turn while he is in the picture
export const idle9 = () => clamp(pause, SET.wait, 1); // how long a duel leaves your hand alone: longer when you keep turning the picture back
const reset = v => { foe = null; now = wide = lift = rate = rise = 0; turning = false; v.fp = v.fk = sum = down = lower = fade = 0; ref = base = null; v.fw = .42; pause = SET.wait; since = 9; last = v.yaw; lastP = v.pitch; };
/* 0: not somebody you fight. Otherwise the smaller, the more important */
const fits = (b, me) => { if (!b || b.dead || b.state === 'gone' || b.K.boss || b.kind === 'king' || !b.K.dmg || (b.air || 0) > 1.6 || !b.body?.g.visible) return 0; const d = max(.1, hyp(b.x - me.pos.x, b.z - me.pos.z) - b.K.r * b.size); return d < 2.2 * me.size + 1.3 && (b.tag > 0 || HOT.has(b.state) || NEAR.has(b.state)) ? d : HOT.has(b.state) && d < 7 + me.size ? d + 9 : 0; };
/* what your body is made of, as eggs: for each one the way into its own measure, where it is a ball of size 1 */
const V = new T.Vector3(), F9 = new T.Vector3(), im = new T.Matrix4(), E = [], P = [], C9 = []; let en = 0, pn = 0;
function shape(fat) { // fat: how much thicker you count, so that he is not half behind your edge
  en = 0; for (const [w, q, r] of mine) { const m = w.matrixWorld.elements, k = hyp(m[0], m[1], m[2]); if (max(r.x, r.y, r.z) * k < .09) continue; const e = im.copy(w.matrixWorld).invert().elements, o = E[en++] ||= new Float32Array(12), g = fat / k; for (let j = 0; j < 3; j++) { const n = j ? j > 1 ? 'z' : 'y' : 'x', s = 1 / (r[n] + g); o[j * 4] = e[j] * s; o[j * 4 + 1] = e[j + 4] * s; o[j * 4 + 2] = e[j + 8] * s; o[j * 4 + 3] = (e[j + 12] - q[n]) * s; } }
  pn = 0; for (const [w, q] of his) (P[pn++] ||= new T.Vector3()).copy(q).applyMatrix4(w.matrixWorld);
}
/* the share of his points that is behind one of your eggs, seen from a place */
function hidden(view, yaw, pit) {
  const l = cos(pit), r = view.k || view.d, x = view.at.x - sin(yaw) * l * r, y = view.at.y + sin(pit) * r, z = view.at.z - cos(yaw) * l * r; let n = 0, last9 = 0;
  for (let i = 0; i < en; i++) { const o = E[i], c = C9[i] ||= new Float64Array(3); c[0] = o[0] * x + o[1] * y + o[2] * z + o[3]; c[1] = o[4] * x + o[5] * y + o[6] * z + o[7]; c[2] = o[8] * x + o[9] * y + o[10] * z + o[11]; } // the place of the lens is the same for all points
  for (let p = 0; p < pn; p++) { const q = P[p], dx = q.x - x, dy = q.y - y, dz = q.z - z; for (let j = 0; j < en; j++) { const i = j ? j <= last9 ? j - 1 : j : last9, o = E[i], e = C9[i], u = o[0] * dx + o[1] * dy + o[2] * dz, v = o[4] * dx + o[5] * dy + o[6] * dz, w = o[8] * dx + o[9] * dy + o[10] * dz, a = e[0], b = e[1], c = e[2], t = -(a * u + b * v + c * w) / (u * u + v * v + w * w); if (t > 0 && t < .97 && (a + u * t) ** 2 + (b + v * t) ** 2 + (c + w * t) ** 2 < 1) { n++; last9 = i; break; } } } // the egg that hid the last point is asked first
  return pn ? n / pn : 0;
}
const rock = (view, yaw, pit) => { const c = cos(pit), r = view.k || view.d; let n = 0; for (const k of [.55, 1]) if (LN.probe(view.at.x - sin(yaw) * c * r * k, view.at.y + sin(pit) * r * k, view.at.z - cos(yaw) * c * r * k, 1).gap < .5) n += .8; return n; };
/* Which way do your keys walk? While one is held you go on in the same direction, also when the lens turns by itself: view.fk is how far it turned, and walking and dashing take it off again.
   A new key or your hand on the picture gives the keys back to the picture. With nobody to fight the lens comes back behind you, and what it turns back is taken off too: else you would run after your own picture in circles */
export const hand = (In, key) => { const x = In.x || (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0), y = In.y || (key.KeyW ? 1 : 0) - (key.KeyS ? 1 : 0); return x || y ? atan2(-x, y) : null; };
export const ahead = view => view.yaw - (fade > 0 ? 0 : view.fk || 0); // for a dash: a new direction counts at once
export const look = view => { if (ref !== null) base = view.yaw - (view.fk || 0); }, sync = view => { if (base !== null) view.fk = turn(base, view.yaw); }; // you tapped an arrow: the picture spins, you run on
function walk(view, dt, o) {
  if (o.go === null) { view.fk = fade = 0; ref = base = null; return; } if (ref === null) ref = o.go; const own = view.idle < dt * 1.5;
  if (abs(turn(ref, o.go)) > (base === null ? .45 : .8)) { ref = o.go; base = null; if (o.stick) fade = .5; else view.fk = 0; } if (own || o.own) { fade = .5; base = null; }
  if (base !== null) { sync(view); return; } if (fade > 0) { fade -= dt; view.fk *= exp(-9 * dt); } if (foe || !view.fk) return;
  const e = own ? 0 : turn(last, view.yaw), f = e * view.fk < 0 ? abs(e) : 0, n = max(0, abs(view.fk) - max(f, .5 * dt)); view.fk = view.fk > 0 ? n : -n;
}
let pan = null; const bits = []; // eyes, teeth and the inside of the mouth have no window of their own, they are switched off while they hang in it
/* Your hand holds the picture and your own body stands in front of him: then a soft window of dots opens in you, round him (a raptor is too thin for one). After the lens is placed */
export function pane(cam, me, body, dt) {
  while (bits.length) bits.pop().layers.set(0); if (!open9) pan = foe; /* a window belongs to one animal until it has closed */ const can = pan && me.path !== 'raptor' && !(me.ghost > 0) && !me.cam9, ok = can && pan === foe && !away; const many = me.path === 'hydra' && me.form > 3; /* five or seven necks: a step aside is not enough, so the window opens sooner and stays longer */ blind = !ok || now < (many ? .2 : .5) ? 0 : many ? now > .3 ? blind + dt : blind : now > .76 && !turning ? blind + dt : blind; open9 = can ? clamp(open9 + (blind > (many ? .25 : .5) ? 3 : -3) * dt) : 0; if (!open9) { U.foe.value.w = 0; /* ice also leaves a hole there: close it */ return; }
  const b = pan, r = min(b.K.r * b.size * 1.25 + .15, .55 * me.size) / 1.8; U.foe.value.w = r; V.set(b.x, b.y + .45 * b.size, b.z).applyMatrix4(cam.matrixWorldInverse); U.foe.value.x = V.x; U.foe.value.y = V.y; U.foe.value.z = V.z; body.u.seen.value = 3 + SET.pane * smooth(0, 1, open9); if (!b.K.body) U.own.value = body.u.seen.value;
  const c = cam.position; F9.set(b.x, b.y + .45 * b.size, b.z).sub(c); if (open9 > .5) for (const [w, q] of mine) if (w.isMesh && !w.isInstancedMesh && w.material !== body.mat && !w.material.userData.mist && w.material.userData.key !== 'hard') { V.copy(q).applyMatrix4(w.matrixWorld).sub(c); const t = V.dot(F9) / F9.lengthSq(); if (t > 0 && t < .95 && V.addScaledVector(F9, -t).length() < r * 1.6) { w.layers.set(7); bits.push(w); } }
}
/* an egg, an evolution: the window shuts at once, and the eyes and teeth come back */
export const shut = body => { GH.off(); SLO.off(); TG.hide(); while (bits.length) bits.pop().layers.set(0); blind = open9 = U.foe.value.w = 0; U.own.value = 1; body.u.seen.value = min(1, body.u.seen.value); };
/* once per picture, before the lens is placed. o: hold (a grip or a mash: stay where you are), free (nobody else has the lens), own (somebody borrows it), duel (the komodo you fight: he has his own turning), go (the direction of your keys or stick, null when there is none), stick (it is a stick) */
export function step(view, me, body, beasts, dt, o) {
  if (view.k === undefined || view.fp === undefined) reset(view); walk(view, dt, o); const go = o.go !== null; if (o.hold) { rate = rise = 0; last = view.yaw; return; } const duel = o.duel && o.duel.kind !== 'king';
  if (was !== body.mesh.geometry || (bodyT -= dt) < 0) { was = body.mesh.geometry; bodyT = 2; mine = LN.eggsOf(body); }
  held += dt; rest += dt; // whoever turns the picture back by hand does not want this: wait longer every time
  since += dt; { const e = turn(last, view.yaw); if (duel && view.idle > dt * 1.5 && abs(e) > .15 * dt) { since = 0; dir = e > 0 ? 1 : -1; } } if (view.idle < dt * 1.5 && since < 3) { const d = turn(last, view.yaw) * -dir; if (d > 0 && (sum += d) > .4) { pause = min(4, pause * 2); sum = 0; wide = 0; turning = false; } } if (view.idle < dt * 1.5 && foe && view.pitch < lastP && (down += lastP - view.pitch) >= .15) lift = 0; if (view.idle > 1) { sum = 0; pause = max(SET.wait, pause - dt * .06); }
  const calm = smooth(pause, pause + .5, view.idle), old = view.yaw;
  // whom do you fight?
  let d = fits(foe, me), b = d ? foe : null; if (!o.free || o.duel && !duel) { foe = b = null; away = 9; } else if (duel) b = o.duel; else if (!d || held > SET.stay) { d = d ? d - 1.5 : 99; for (const q of beasts) { const e = fits(q, me); if (e && e < d) { d = e; b = q; } } }
  away = b ? 0 : away + dt; if (b && b !== foe) { foe = b; done.fill(0); now = met = down = 0; high.fill(1); } met += dt; if (away > .8) { foe = null; lift = wide = now = 0; turning = false; }
  if (foe && !away) {
    if (hisOf !== foe) { hisOf = foe; his = LN.eggsOf(foe.body).sort((a, b) => b[2].length() - a[2].length()).slice(0, 22); }
    body.g.updateMatrixWorld(); foe.body.g.updateMatrixWorld(); shape(.03 * (view.k || view.d) + .025); const a = atan2(foe.x - me.pos.x, foe.z - me.pos.z), off = turn(a, view.yaw), low = view.pitch, most = max(0, SET.top - low - (view.gp || 0) - LN.lift()); now += (hidden(view, view.yaw, low + view.fp) - now) * (1 - exp(-dt * 7)); if (!turning && held > SET.stay) side = duel && abs(off) < .3 && done[3] && done[4] && abs(seen[3] - seen[4]) > .08 ? seen[3] < seen[4] ? 1 : -1 : off >= 0 ? 1 : -1;
    { const u = next % 3, i = UP.indexOf(lift); high[u] += (hidden(view, view.yaw, low + min(most, UP[u])) - high[u]) * (1 - exp(-dt * 20)); if (!lift && met > SET.meet && now > .2 && high[1] < now - .12 && down < .15) lift = UP[1]; // a little higher already helps
      else if (i > 0 && !turning && (high[i - 1] < SET.fine + .06 || high[i - 1] < now + .03)) { if ((lower += dt) > 1) { lift = UP[i - 1]; lower = 0; } } else lower = 0; } // and down again as soon as he can be seen from there, or when it does not help
    for (let n = 0; n < 4; n++) { next = next % (N - 1) + 1; const [s, w, u] = way(next), c = hidden(view, a + s * w, low + min(most, u)); seen[next] = done[next] ? (seen[next] + c) / 2 : c; done[next] = 1; }
    long = now > (lift ? .16 : SET.much) ? long + dt : 0; // one bite in which your heads close round him is no reason to move
    if (long > .3 && view.idle > SET.wait && met > SET.meet && held > .8 && rest > .35 && done.every((q, i) => !i || q)) { // too much of him is hidden: the nearest place that shows him
      let best = 99, to = null; for (let i = 1; i < N; i++) { const [s, w, u] = way(i); if (duel && (s !== side || w > 1.3)) continue; const c = 7 * max(0, seen[i] - SET.fine) + .42 * abs(turn(view.yaw, a + s * w)) + .3 * abs(u - view.fp) + 1.2 * u + (s === side ? 0 : held < SET.stay ? 9 : side * off > .3 ? 2.2 : .25) + rock(view, a + s * w, low + u); if (c < best) { best = c; to = [s, w, u]; } }
      for (let u = 1; u < 3 && down < .15; u++) { const c = 7 * max(0, (abs(UP[u] - view.fp) < .05 ? max(high[u], now) : high[u]) - SET.fine) + .3 * abs(UP[u] - view.fp) + 1.2 * UP[u] - (pause > 1 ? 1.5 : 0); if (c < best) { best = c; to = null; lift = UP[u]; rest = 0; } } // no need to turn: higher is enough
      if (to) { if (to[0] !== side || held > SET.stay) held = 0; [side, wide, lift] = to; if (down >= .15) lift = 0; turning = !duel && calm > 0; }
    }
    if (turning) { const e = turn(view.yaw, a + side * wide); if (abs(e) < .05 || side * off > wide || now < SET.fine && held > .5) { turning = false; rest = 0; } else rate += (clamp(e * 2.6, -SET.turn, SET.turn) * calm - rate) * (1 - exp(-dt * 7)); }
  }
  if (!turning || duel || away) rate *= exp(-dt * 7); if (view.idle < SET.wait || abs(rate) < .002) rate = 0; if (!duel) view.yaw += rate * dt; if (abs(rate) > .08) { since = 0; dir = rate > 0 ? 1 : -1; }
  { const w = view.fw, to = foe && duel ? max(.42, wide) : .42; if (view.idle > SET.wait || !foe) { const g = clamp((to - w) * 2.4, -.7, .7) * (foe ? calm : 1); view.fw += g * dt; if (g > .08) since = 0; } } // a duel turns by itself, it only gets a wider angle
  { const to = foe ? min(lift, max(0, SET.top - view.pitch - (view.gp || 0) - LN.lift())) : 0; if (foe && view.idle < SET.wait) rise = 0; else rise += (clamp((to - view.fp) * 3, -SET.sink, SET.rise) * (foe ? smooth(SET.wait, SET.wait + .5, view.idle) : 1) - rise) * (1 - exp(-dt * 7)); view.fp = max(0, view.fp + rise * dt); if (o.own) view.fp *= exp(-6 * dt); if (!foe && view.fp < .002) view.fp = 0; }
  last = view.yaw; lastP = view.pitch; if (base !== null) sync(view); else if (go && view.idle > SET.wait) view.fk = turn(0, view.fk + turn(old, view.yaw)); // while you hold a key you keep walking where you were going, only the picture turns
}
