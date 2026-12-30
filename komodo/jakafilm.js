// Jaka's entrance, told like the arrival of the giants: something is wrong far away, boots, one cut, his name. Then he goes on hunting, and the animal he killed here counts.
// A shot is { d: seconds, on: once when it starts, go: every tick, cam: where the lens stands }. There is one clock for all of it, R.u, and step() moves it (jaka.js calls it from world(), also while the game stands still for a film).
// He and the animal really are where you see them. When he comes is not decided here: arrive() in jaka.js asks, and if there is no quiet moment for ten seconds the words alone have to do.
import { V, clamp, mix, smooth, height, wet, clear, slope, tall, near } from './island.js';
import * as A from './sound.js';
import * as EN from './entry.js';
import * as PC from './pace.js';
import { U } from './engine.js';
const { sin, cos, abs, min, max, PI, hypot: hyp, atan2 } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, $ = i => document.getElementById(i);
let G, me, fx, K, want = null, R = null; export const init = (g, k) => { G = g; me = g.me; fx = g.fx; K = k; };
const at = (q, a, f, s = 0) => [q[0] + sin(a) * f + cos(a) * s, q[1] + cos(a) * f - sin(a) * s], ground = (x, z) => max(0, height(x, z)), P = (q, h) => V(q[0], ground(q[0], q[1]) + h, q[1]);
const RUN = 5.4, WAY = 9.2; // how far his cut carries him, and how far off the animal starts

/* ---- where: a straight piece of open ground for the cut, and room for the lens on one side of it ---- */
const fine = (x, z) => height(x, z) > .6 && wet(x, z) < -.1 && slope(x, z) < .6 && clear(x, z, .7);
const shut = (c, ch, t, th) => { let s = 0; const y0 = ground(...c) + ch, y1 = ground(...t) + th; for (let i = 0; i < 6; i++) { const k = i / 6, x = mix(c[0], t[0], k), z = mix(c[1], t[1], k), y = mix(y0, y1, k); s += max(0, ground(x, z) + .12 - y) * 3 + (clear(x, z, .5) ? 0 : 1.6) + (tall(x, z) > .35 && y - ground(x, z) < 1 ? .5 : 0); } return s; };
const ROUND = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [10, 10], [-10, 10], [10, -10], [-10, -10], [17, 0], [-17, 0], [0, 17], [0, -17]]; // he hunts between crystals and trees: the film may move a few steps aside
function stage(b) {
  let best = null, v = 4.2; const h = b.jaka.home || [b.x, b.z], sun = atan2(U.sun.value.x, U.sun.value.z); for (const [ox, oz] of ROUND) { if (best && v < 1) break; const p = [h[0] + ox, h[1] + oz]; for (let i = 0; i < 24; i++) { const a = i * .2618, s = at(p, a, -2.6); let bad = 0, lo = 99, hi = -99; for (let f = -3; f < 10.5; f += 1.1) { const [x, z] = at(s, a, f), h = height(x, z); if (!fine(x, z)) bad++; lo = min(lo, h); hi = max(hi, h); } bad += max(0, hi - lo - .7) * 1.2 + .5 * (1 - cos(turn(a + PI, sun))); if (bad > v) continue; /* his back to the sun: a dark shape with two lights in it */
    for (const sd of [1, -1]) { const e = at(s, a, RUN), w = bad + shut(at(s, a, 2.6, 6.2 * sd), 1.1, at(s, a, 2.6), .8) + shut(at(s, a, -.7, 1.4 * sd), .3, s, .3) + shut(at(e, a, 2.4, .7 * sd), .8, e, 1.5); if (w < v) { v = w; best = { a, s, e, sd, v: w }; } } } } return best;
}
/* trees before the light: those near the lens hide the most */
function wood(c, t) { const dx = t[0] - c[0], dz = t[1] - c[1], L = hyp(dx, dz) || 1, seen = new Set(); let n = 0; for (let d = 2; d < L + 3; d += 4) for (const s of near(c[0] + dx * d / L, c[1] + dz * d / L)) if (s.kind === 'tree' && !seen.has(s)) { seen.add(s); const k = ((s.x - c[0]) * dx + (s.z - c[1]) * dz) / (L * L); if (k > 0 && k < 1.02 && hyp(s.x - c[0] - dx * k, s.z - c[1] - dz * k) < 2.8) n += k < .35 ? .5 : .25; } return min(n, 1.2); }
/* the first picture only when nothing stands between you and the place */
function over(q) { const to = atan2(q.s[0] - me.pos.x, q.s[1] - me.pos.z), S = me.size; let best = null, v = 1.7; for (const w of [0, .25, -.25, .5, -.5]) for (const sd of [1, -1]) { const c = at([me.pos.x, me.pos.z], to + w, -(1.5 + 2.5 * S), (.35 + .5 * S) * sd), s = shut(c, .5 + S, q.s, 5) + abs(w) + wood(c, q.s) + (fine(...c) ? 0 : .5); if (s < v) { v = s; best = { c, to }; } } return best; }

/* ---- the four pictures ---- */
function shots(q, o, w) {
  const { a, s, e, sd } = q, b = o.b, J = b.jaka, put = (f, l = 0) => { [b.x, b.z] = at(s, a, f, l); }, l = [];
  if (o.far) l.push({ d: 1.9, // far away: birds go up, a thin light stands over the trees
    on() { put(-3); b.yaw = a; A.gong([0, 1], .26); A.hiss(.22, 1.5, 420, .6, 160); }, go(u, dt, on) { if (on(.2)) { EN.birds(s[0], s[1], a + sd * 1.9); A.play('gull_b', .10); } J.omen = .75 * smooth(.25, .8, u) * smooth(1.9, 1.6, u); },
    cam(u, k) { const { c, to } = o.far, p = P(at(c, to, .5 * k), .45 + 1.0 * me.size); return { p, look: P(s, 3.4), fov: 36, k: 2, aim: P(s, 4), r: 3 }; } });
  if (!o.seen) l.push({ d: 1.75, // boots
    on() { J.omen = 0; put(-2.75); b.yaw = a; }, go(u, dt, on) { put(-2.75 + 1.6 * min(u, 1.7)); for (const n of [.12, .66, 1.18]) if (on(n)) { A.foot('earth', .9, 1, 1); G.puff(b.x, b.z, 3, { size: .5, v: .5 }); } },
    cam(u) { return { p: P(at(s, a, -.55, 1.45 * sd), .24), look: V(b.x, ground(b.x, b.z) + mix(.20, 1.05, smooth(.75, 1.7, u)), b.z), fov: 40, k: 6, aim: V(b.x, ground(b.x, b.z) + .4, b.z), r: 1.2 }; } });
  l.push({ d: 2.85, // a grown komodo comes at him. One cut, a breath of silence, and it falls
    on() { J.omen = 0; put(0); b.yaw = a; J.fight = 1; J.k = 'cut'; J.kt = 0; const [x, z] = at(s, a, WAY); const k = o.o = G.make('rival', x, z, { size: 1.3 }); o.f = WAY; k.yaw = a + PI; k.tag = 0; k.step = dt => { [k.x, k.z] = at(s, a, o.f); k.yaw = a + PI; k.speed = o.v; k.flash = max(0, k.flash - dt * 6); k.bite = max(0, k.bite - dt); k.pose(dt, 30, o.v > 3 ? 1 : 0); }; o.v = 6.4; A.growl?.(.7); },
    go(u, dt, on) {
      const cut = 1.02, k = o.o; if (u < cut) { J.kt = min(.70, u); o.f -= o.v * dt; if (on(.80)) { k.bite = .34; A.voice?.(150, 70, .35, .22, 700, { rough: 30, depth: .5 }); } } else if (!k.dead) { o.v *= Math.exp(-dt * 4.2); o.f -= o.v * dt; }
      if (on(cut)) { J.k = 'slash'; J.kt = 0; A.whoosh(); A.real('blade', 1.2, () => A.hiss(.6, .26, 1300, .7, 5600), { rate: .85 }); } J.arc = u >= cut && (u < cut + .17 || J.arc && J.arc.p < 1) ? { p: min(1, (u - cut) / .15), s, a, sd, l: RUN } : null; if (u >= cut) { put(RUN * smooth(0, .13, u - cut)); if (J.k === 'slash' && (J.kt += dt) >= .24) { J.k = 'after'; J.kt = 0; } else if (J.k === 'after') { J.kt = u < cut + .85 ? min(.30, J.kt + dt) : J.kt + dt; if (J.kt > .93) J.k = null; } }
      if (on(cut + .06)) { G.stop(.07); A.hit(.6, .5); const x = P(at(s, a, o.f), .5); fx.flash(x.x, x.y, x.z, [1, .95, .85], 40, .12); } if (on(cut + .62)) { delete k.step; K.kill(b, J, k); A.fall(.8); A.hurt?.(); G.puff(k.x, k.z, 14, { size: 1.4 }); G.shake(.25); }
    },
    cam(u, k) { const f = mix(2.5, 3.3, smooth(1.0, 1.5, u)); return { p: P(at(s, a, f - .3, (6.3 - .7 * k) * sd), 1.0), look: P(at(s, a, f), .82), fov: 42, k: 5, aim: P(at(s, a, f), .8), r: 3 }; } });
  l.push({ d: 3.5, // his name
    on() { put(RUN); b.yaw = a + .29 * sd + .42; /* his blade is on the side of the lens */ J.k = J.arc = null; J.fight = 0; J.power = -1.3; }, go(u, dt, on) {
      const c = at(e, a, 2.3, .62 * sd); J.see = [clamp(turn(b.yaw, atan2(c[0] - b.x, c[1] - b.z)), -.9, .9) * smooth(.1, .8, u), -.12]; J.power = mix(-1.3, 1.5, smooth(.55, .95, u)) - .7 * smooth(1.1, 2.4, u); if (on(.5)) A.charge?.(); if (on(.9)) { $('filmt').textContent = 'Jaka'; $('films').innerHTML = '<p class="slay">Komodo Slayer</p>'; A.gong([9, 7, 4], .20); A.thump?.(.7); } if (on(1.5)) { J.spin = .001; A.hiss(.3, .5, 900, 1, 2600); } if (J.spin > 0) { J.spin += dt / .62; if (J.spin >= 1) J.spin = 0; } if (on(1.75)) $('films').innerHTML += `<p>${w[1]}</p>`;
    },
    cam(u, k) { return { p: P(at(e, a, 2.55 - .35 * smooth(0, 1, k), .72 * sd), .92), look: V(e[0], ground(...e) + 1.40, e[1]), fov: 36, k: 3, aim: V(e[0], ground(...e) + 1.4, e[1]), r: 1.6 }; } }); return l;
}

/* ---- the clock ---- */
const calm = () => G.playing() && !G.filming() && !PC.fight(30) && !K.busy() && !(me.air > 0) && !me.leap && !(me.dash > 0) && !(me.netT > 0) && !me.eating && !(me.stun > 0) && !(me.bite > 0) && me.hp > me.max * .3;
export const ask = (b, w) => { want = { b, w, t: 10 }; return 1; };
const words = q => { G.alarm(q.w[0], q.w[1], 5, () => !q.b.dead && q.b.state !== 'gone', () => q.b); K.farm(q.b); };
function begin(q) {
  const b = q.b, J = b.jaka, p = stage(b); if (!p) { q.t = 0; return 0; } const seen = G.saved.d.films?.jaka, o = { b, seen, far: seen ? null : over(p) }; if (!G.reel(b, 40, '', '')) return 0;
  R = { b, q: p, o, S: shots(p, o, q.w), i: 0, u: 0, t: 0, lock: [me.pos.x, me.pos.z] }; b.reel = { film, skip, end }; J.mode = 'film'; J.F = null; J.k = null; J.kt = J.vx = J.vz = J.vy = J.spin = J.turn = 0; b.air = b.lift = 0; b.state = 'graze'; J.power = -1.3; R.S[0].on?.(); return 1;
}
export function step(dt, he) {
  if (want) { const q = want; if (q.b !== he || he.jaka.mode !== 'farm') want = null; else if ((q.t -= dt) < 0) { want = null; words(q); } else if (calm() && begin(q)) want = null; }
  if (!R) return; const b = R.b; if (b !== he || b.dead || !G.filming()) { end(); return; } me.stun = max(me.stun, .12); me.vx = me.vz = 0; [me.pos.x, me.pos.z] = R.lock; b.roll = max(b.roll || 0, .3); if (R.over) return;
  R.t += dt; const s = R.S[R.i], c = R.u, u = R.u += dt; s.go(u, dt, n => c < n && u >= n); if (u >= s.d) { if (R.i + 1 < R.S.length) { R.i++; R.u = 0; R.S[R.i].on?.(); } else R.over = 1; }
}
const film = () => { const s = R.S[R.i], f = s.cam(R.u, clamp(R.u / s.d)); f.s = s; f.end = R.over; return f; };
/* a key ends it: not in the first second, and what you were pressing for the fight does not count at first */
const FIGHT = /^(Space|Key[^P]|Arrow|Shift|Control|Digit|Tab)/, skip = (c, k = 'Space') => { if (!R || R.t < 1 || R.t < 2.5 && FIGHT.test(k)) return false; R.over = 1; return true; };
function end() {
  if (!R) return; const { b, o, q } = R, J = b.jaka; R = null; me.inv = min(me.inv, 1.5); b.reel = null; J.omen = 0; J.see = J.arc = null; J.power = 0; J.spin = 0; J.k = null; J.fight = J.all9 = 0; if (!b.dead && b.state !== 'gone') { [b.x, b.z] = q.e; b.yaw = q.a; } if (o.o) { delete o.o.step; if (!o.o.dead && o.o.state !== 'gone') K.kill(b, J, o.o); } const D = G.saved.d; if (!D.films?.jaka) { (D.films ||= {}).jaka = 1; G.saved.save(); } K.farm(b, 1);
}
export const lab = b => { const p = stage(b); return p && { p, far: over(p) }; }, on = () => !!R, clearAll = () => { want = null; if (R) { const o = R.o.o; if (o) delete o.step; R.b.reel = null; R = null; } };
