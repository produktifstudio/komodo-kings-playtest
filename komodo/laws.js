// The law of each island: one thing that happens there and nowhere else, about once a day. It shows itself first (sky, sound, animals), then it runs, then it goes.
// It changes what everybody can see and hear, you and your enemies, so there is always a way to win with it. The pictures are in weather.js.
//   savanna the great run    jungle hard rain    mesa wall of sand    ember fire from the mountain, and roasted meat    frost white cold, and ice on the pond    coral low tide
// me.law is all that is saved: which part (p), how far in it (t), the day it belongs to, a place and a number. Everything else is worked out from those, so a reload goes on in the middle.
import * as T from 'three';
import { U, SUN } from './engine.js';
import * as I from './island.js';
import * as W from './weather.js';
import * as D from './pods.js';
import * as DU from './duel.js';
import * as DS from './dust.js';
import * as SH from './shots.js';
import * as A from './sound.js';
const { height, wet, slope, near, clear, slide, clamp, mix, smooth, rnd, POND, SEA, ICE, LAND } = I, { sin, cos, hypot: hyp, min, max, abs, PI } = Math, turn = (a, b) => { const d = (b - a) % 6.28318; return d > PI ? d - 6.28318 : d < -PI ? d + 6.28318 : d; };
/* what the rest of the game reads. w: how strong the law is now. sight: nobody sees farther. hear: how well animals hear. hid: how much it hides you. lose: metres hunters are wrong about you. breath: how fast yours comes back */
const CALM = { w: 0, p: '', sight: 999, hear: 1, hid: 0, lose: 0, breath: 1, bolt: 1, fire: 1 };
export const S = { ...CALM }, far = v => min(v, S.sight), busy = () => S.p !== '';
let G, me, fx, X, L = null, o = {}, tm = 0, base = null, warmT = 0, cold = 0; const cr = [], Q = () => G.beasts.filter(b => !b.dead && b.state !== 'gone'), dist = b => hyp(b.x - me.pos.x, b.z - me.pos.z), grey = [1, 1, 1];
const say = (l, a, b) => { const k = 'law' + LAND.id, d = G.saved.d.tips; d[k] = (d[k] || 0) + 1; G.banner(a, d[k] > 3 ? '' : b); G.saved.save(); };
const dice = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, by = name => ({ x: me.pos.x, z: me.pos.z, title: name, K: { name } });
/* animals feel it before you do: those near run away from (x, z) */
const flee = (x, z, r, k = 1) => { for (const b of Q()) if (!b.K.hunts && !b.K.sky && b.state === 'graze' && !b.guard && dist(b) < r && dist(b) > 9 && rnd() < k) b.scare({ x, z }); };

/* ---------- the way of a herd: over a coarse map, from one side of the island to the other, past you ---------- */
function route(l) {
  const N = 90, at = i => [(i % N - N / 2) * 4, ((i / N | 0) - N / 2) * 4], cell = (x, z) => clamp(Math.round(z / 4 + N / 2), 0, N - 1) * N + clamp(Math.round(x / 4 + N / 2), 0, N - 1), cost = new Float32Array(N * N), D0 = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), Z = []; for (let i = 0; i < N * N; i++) { const [x, z] = at(i); if (!I.reach(x, z) || height(x, z) < 1 || wet(x, z) > -.3) continue; const s = slope(x, z); cost[i] = s > .75 ? 0 : 1 + 5 * s * s + .22 * near(x, z).length; }
  let s0 = cell(l.x, l.z); for (let r = 1; !cost[s0] && r < 12; r++) for (let a = 0; a < 6.28; a += .5) { const i = cell(l.x + sin(a) * r * 4, l.z + cos(a) * r * 4); if (cost[i]) { s0 = i; break; } } if (!cost[s0]) return null; D0[s0] = 0; Z.push([0, s0]);
  const pop = () => { const r = Z[0], q = Z.pop(); if (Z.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= Z.length) break; if (c + 1 < Z.length && Z[c + 1][0] < Z[c][0]) c++; if (Z[c][0] >= q[0]) break; Z[i] = Z[c]; i = c; } Z[i] = q; } return r; }, push = q => { let i = Z.length; Z.push(q); while (i > 0) { const p = i - 1 >> 1; if (Z[p][0] <= q[0]) break; Z[i] = Z[p]; i = p; } Z[i] = q; };
  while (Z.length) { const [d, i] = pop(); if (d > D0[i]) continue; const X0 = i % N; for (const [k, f] of [[1, 1], [-1, 1], [N, 1], [-N, 1], [N + 1, 1.41], [N - 1, 1.41], [1 - N, 1.41], [-N - 1, 1.41]]) { const j = i + k; if (j < 0 || j >= N * N || abs(j % N - X0) > 1 || !cost[j]) continue; const e = d + f * (cost[i] + cost[j]) * .5; if (e < D0[j]) { D0[j] = e; from[j] = i; push([e, j]); } } }
  const best = a => { let b = -1, bs = -1e9; for (let i = 0; i < N * N; i++) if (D0[i] < 1e8) { const [x, z] = at(i), dx = x - l.x, dz = z - l.z, r = hyp(dx, dz); if (r < 24) continue; const s = min(r, 85) * cos(turn(a, Math.atan2(dx, dz))) - .18 * max(0, D0[i] - r / 4 * 1.8) * 4; if (s > bs) { bs = s; b = i; } } return b; }, walk = i => { const q = []; while (i >= 0) { q.push(at(i)); i = from[i]; } return q; };
  const A0 = best(l.a), B0 = best(l.a + PI); if (A0 < 0 || B0 < 0) return null; let p = [...walk(A0).slice(-27), ...walk(B0).reverse().slice(1, 34)]; for (let n = 0; n < 5; n++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4] : q);
  const R = [p[0]]; for (let i = 1; i < p.length; i++) { let [x, z] = R[R.length - 1], d = hyp(p[i][0] - x, p[i][1] - z); while (d >= 2) { x += (p[i][0] - x) / d * 2; z += (p[i][1] - z) / d * 2; R.push([x, z]); d = hyp(p[i][0] - x, p[i][1] - z); } } return R.length > 24 ? R : null; // a point every 2 m
}
const along = (R, s) => { const u = clamp(s / 2, 0, R.length - 1.001), i = u | 0, f = u - i, a = R[i], b = R[i + 1], c = R[max(0, i - 2)], d = R[min(R.length - 1, i + 3)]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), Math.atan2(d[0] - c[0], d[1] - c[1])]; };
const V9 = 9.4, LONG = 34; // how fast the herd runs, and how long it is

export const LAW = {
  savanna: {
    warn: 11, run: 46, end: 7, name: 'The great run', line: 'The whole herd runs. Hide in its dust, and bite the slow ones',
    sky: { fog: .0062, sun: .82, env: .95, mix: .5, s: [[.62, .50, .40], [1.5, .82, .38], [.36, .38, .50], [.80, .58, .42], [.10, .19, .40], [.9, .5, .2]] },
    begin(l) { const a = G.view.yaw + rnd(-.45, .45), d = rnd(12, 16); l.x = me.pos.x + sin(a) * d; l.z = me.pos.z + cos(a) * d; l.a = a + PI / 2 + rnd(-.6, .6); },
    make(l) {
      o.R = route(l); if (!o.R) return false; o.len = o.R.length * 2; o.hit = new WeakSet(); o.herd = []; const r = dice(1 + (l.n * 1e6 | 0)); W.makeHerd(V9).forEach((h, k) => { for (let i = 0; i < h.n; i++) { const u = r(); o.herd.push({ h, i, lag: k ? 5 + u * (LONG - 9) : u * LONG, o0: (r() - .5) * (k ? 7 : 11), o: 0, s: k ? .86 + .22 * r() : .84 + .26 * r(), w: r() * 6.28, r: h.r }); } }); for (const e of o.herd) e.o = e.o0;
      const q = soilTone(l.x, l.z); W.tone(q); o.slow = []; o.dT = 0; return true;
    },
    rumble(k) { A.weather(.55 * k, 120, .7); if (k > .05 && rnd() < .5 * k) A.play('dig', .28 * k * rnd(.6, 1), rnd(.5, .8)); },
    onwarn(l) { const [x, z] = along(o.R, 0); flee(x, z, 60, .7); },
    warnstep(dt, l, t) { S.at = along(o.R, 0); this.rumble(smooth(1, 11, t) * .4); if (t > 3) G.shake(.10 + .16 * smooth(3, 11, t)); if ((o.dT -= dt) < 0) { o.dT = .28; const [x, z] = along(o.R, rnd(0, 16)); W.cloud(x + rnd(-6, 6), height(x, z) + 1.5, z + rnd(-6, 6), { s: rnd(7, 12), life: 7, a: .5, vy: .8 }); } },
    step(dt, l, t) {
      const f = t * V9, R = o.R, S0 = me.size; S.at = along(R, f - 10); let nd = 99, md = 0; const mine = G.playing() && !me.held && !me.leap && !(me.air > .5) && me.inv <= 0; o.cd = (o.cd || 0) - dt;
      for (const e of o.herd) {
        const s = f - e.lag; if (s < 0 || s > o.len || e.out) { W.place(e.h, e.i, 0, -50, 0, 0, 0, .001); continue; } const [px, pz, a] = along(R, s), nx = cos(a), nz = -sin(a); let want = e.o0 + .7 * sin(t * .8 + e.w), x = px + nx * e.o, z = pz + nz * e.o;
        const [ax, az] = [x + sin(a) * 4, z + cos(a) * 4]; for (const q of near(ax, az)) { const dx = ax - q.x, dz = az - q.z, d = hyp(dx, dz), m = q.r + e.r + .9; if (d < m) want = e.o + (dx * nx + dz * nz >= 0 ? 1 : -1) * (m - d + .6); } if (wet(ax, az) > -.05) want = e.o * .4; if (S0 > e.r * 2.2) { const dx = ax - me.pos.x, dz = az - me.pos.z; if (hyp(dx, dz) < 2.2 + S0) want = e.o + (dx * nx + dz * nz >= 0 ? 2.4 : -2.4); } // a big komodo parts the herd
        const was = e.o; e.o += clamp(want - e.o, -3.2 * dt, 3.2 * dt); x = px + nx * e.o; z = pz + nz * e.o; const y = height(x, z), k = smooth(0, 7, s) * smooth(o.len, o.len - 7, s), yaw = a + clamp((e.o - was) / max(dt, .001) / V9, -.4, .4); e.x = x; e.z = z; e.a = yaw; W.place(e.h, e.i, x, y + max(0, wet(x, z)), z, yaw, -Math.atan2(height(x + sin(a) * .7, z + cos(a) * .7) - height(x - sin(a) * .7, z - cos(a) * .7), 1.4), e.s * max(.001, k));
        const d = hyp(x - me.pos.x, z - me.pos.z); nd = min(nd, d); md = max(md, smooth(9, 3.5, d)); if (mine && o.cd < 0 && d < e.r + .42 * S0 && S0 < e.r * 2.2) { o.cd = 1.5; G.damage(me.max * (e.r > .6 ? .17 : .10) / hard(), { x: x - sin(a), z: z - cos(a), title: 'the herd', K: { name: 'the herd' } }, 10); }
        if (d < 70) for (const b of o.near9 || []) if (!o.hit.has(b) && !b.dead && b.state !== 'gone' && !(b.air > 1) && hyp(b.x - x, b.z - z) < b.K.r * b.size + e.r + .25) { o.hit.add(b); b.yaw = yaw; b.hurt(b.max * (b.K.hunts || b.kind === 'boar' ? .5 : .3), { by: 'other', big: 1 }); if (!b.dead && b.state !== 'gone') { G.stun(b, 2.2); const q = slide(b.x, b.z, sin(a) * 1.6, cos(a) * 1.6, b.K.r, .5); b.x = q[0]; b.z = q[1]; } G.puff(b.x, b.z, 10, { size: 1.3, v: 2 }); A.fall(.5 * clamp(1.3 - d / 40)); if (b.dead && d < 45) fx.burst(b.x, height(b.x, b.z) + .5, b.z, [.75, .14, .08], 14, { v: 3, up: 3, g: 8, size: .12, life: .6, k: 1.6 }); }
        if (k > .5 && d < 34 && rnd() < dt * 3.4) G.puff(x, z, 1, { size: 1.5 * e.s, s: .5, v: 1.2 });
      }
      if (me.bite > (o.bite || 0) && (o.took || 0) < 4) { const h = G.mouth(); let e = null, ed = .7 + 1.1 * S0; for (const q of o.herd) if (!q.out && q.x !== undefined && (q.h.kind === 'deer' || me.form > 3)) { const d = hyp(q.x - h.x, q.z - h.z) - q.r; if (d < ed) { ed = d; e = q; } } if (e) { e.out = 1; o.took = (o.took || 0) + 1; const b = G.make(e.h.kind, e.x, e.z, { alpha: 0 }); b.hp *= .6; b.yaw = e.a; b.speed = V9 * .8; b.scare({ x: e.x - sin(e.a), z: e.z - cos(e.a) }); o.slow.push(b); o.hit.add(b); } } o.bite = me.bite;
      for (const h of W.herds) W.count(h, f - LONG < o.len ? h.n : 0); if ((o.nT = (o.nT || 0) - dt) < 0) { o.nT = .3; o.near9 = Q().filter(b => !b.K.boss && b.kind !== 'king' && !b.K.car && !['deer', 'buffalo', 'fawn', 'calf'].includes(b.kind) && !b.K.sky && b.nat9?.s !== 'calm'); for (const b of Q()) if (!b.K.hunts && b.state === 'graze' && !o.slow.includes(b)) { const [x, z, a] = along(R, f + 6); if (hyp(b.x - x, b.z - z) < 13) b.scare({ x: x - sin(a) * 5, z: z - cos(a) * 5 }); } }
      // the dust hangs over the way it came for some seconds
      if ((o.dT -= dt) < 0 && f - LONG < o.len) { o.dT = .085; const s = f - rnd(-1, LONG + 6), [x, z] = along(R, s), q = rnd(-8, 8); if (s > 0 && s < o.len) W.cloud(x + cos(along(R, s)[2]) * q, height(x, z) + rnd(.6, 2.2), z - sin(along(R, s)[2]) * q, { s: rnd(4.5, 9), life: rnd(4.5, 7), a: rnd(.34, .55), vx: sin(l.a) * -1.4, vz: cos(l.a) * -1.4, vy: .5 }); }
      let dd = 99, ds = 0; for (let i = 0; i < R.length; i += 2) { const d = hyp(R[i][0] - me.pos.x, R[i][1] - me.pos.z); if (d < dd) { dd = d; ds = i * 2; } } const lag = f - ds, in9 = smooth(11, 6, dd) * smooth(-3, 3, lag) * smooth(LONG + 44, LONG + 26, lag); S.hid = o.in9 = (o.in9 || 0) + (in9 - (o.in9 || 0)) * min(1, dt * 2.5); if (in9 > .5) G.tip('dust', 'In the dust', 'Nobody sees you in here');
      this.rumble(smooth(70, 12, nd)); if (nd < 40) G.shake(.12 + .34 * smooth(40, 5, nd));
      // the slow ones at the end are real animals
      if (!o.set9 && f > LONG + 12) { o.set9 = 1; const l9 = Q().filter(b => ['deer', 'fawn', 'cow'].includes(b.kind) && b.state === 'graze' && !b.mut && !b.gold && !b.alpha && dist(b) > 46).slice(0, 4); l9.forEach((b, i) => { const [x, z] = along(R, f - LONG - 2 - i * 3.5); if (hyp(x - me.pos.x, z - me.pos.z) < 14 || !clear(x, z, b.K.r) || wet(x, z) > -.2) return; b.x = x + rnd(-2, 2); b.z = z + rnd(-2, 2); b.hp *= .7; o.slow.push(b); }); }
      for (const b of o.slow) if (!b.dead && b.state !== 'gone' && !['fight', 'aim', 'rush', 'stun'].includes(b.state)) { let i9 = 0, d9 = 99; for (let i = 0; i < R.length; i += 2) { const d = hyp(R[i][0] - b.x, R[i][1] - b.z); if (d < d9) { d9 = d; i9 = i; } } const [x, z] = along(R, max(0, i9 * 2 - 6)); if (i9 < R.length - 12) { if (b.state !== 'flee') b.scare({ x, z }); b.from = { x, z }; b.t = 2; b.wind = min(b.wind, .15); } }
      if (f - LONG > o.len + 10) l.t = max(l.t, this.run);
    },
    look: k => ({ k, haze: (o.in9 || 0) * .055 }),
    stop() { S.hid = 0; for (const h of W.herds) W.count(h, 0); }
  },

  jungle: {
    warn: 12, run: 52, end: 9, name: 'Hard rain', line: 'Nobody hears you now, and lightning jumps further',
    sky: { fog: .0135, sun: .13, env: .60, tone: [.90, .99, 1.05], cloud: .45, s: [[.27, .32, .33], [.33, .37, .37], [.17, .205, .22], [.20, .235, .245], [.085, .105, .12], [.04, .04, .035]] },
    make() { o.b = 5; o.f = 0; return true; }, onwarn() { A.thunder(.35); },
    senses(k) { S.hear = mix(1, .42, k); S.sight = mix(60, 15, k); S.lose = 16 * k; S.bolt = 1 + .8 * k; S.fire = 1 - .4 * k; },
    pour(dt, k) { W.sky(k, { v: [2.6, -17, 1.4], len: 1, wid: .024, n: 1, c: [1.6, 1.8, 1.95], a: .50 }, dt); W.patter(k); A.weather(.40 * k, 2600, .3); U.rain.value = max(U.rain.value, k); },
    warnstep(dt, l, t) { this.pour(dt, .3 * smooth(6, 12, t)); if ((o.b -= dt) < 0) { o.b = rnd(3, 5); A.thunder(.3 + .3 * smooth(0, 12, t)); G.E.fx.flash = .05; } },
    step(dt, l, t) {
      this.pour(dt, smooth(-3, 4, t)); if (me.speed > .8 && (o.f += dt * me.speed) > 1.1) { o.f = 0; DS.puff(me.pos.x, me.pos.z, 5, { size: .34 * me.size + .14, v: 1.5 * me.size + .5, s: .3 * me.size, c: [.62, .70, .74] }); A.hiss(.09, .12, 1500, .7, 700); }
      if ((o.b -= dt) < 0 && t < 48) { o.b = rnd(6, 10); const l0 = Q().filter(b => dist(b) < 42 && (b.K.man || b.role === 'robo' || b.K.car || b.K.hunts && !b.K.sky)), b = l0[rnd(l0.length) | 0], a = rnd(6.28), d = rnd(5, 15), x = b ? b.x : me.pos.x + sin(a) * d, z = b ? b.z : me.pos.z + cos(a) * d; if (b) G.tip('metal', 'Lightning loves metal', 'In the rain it falls on hunters first. Keep away from them'); G.strike(x, z, 2.6, 1.5, 9 + 7 * me.form, 'storm', by('lightning'), 2); o.fl = 1.5; }
      if (o.fl > 0 && (o.fl -= dt) <= 0) G.E.fx.flash = .10;
    },
    look: k => ({ k: k * (1 - .55 * G.E.fx.night) }), endstep(dt, t, k) { this.pour(dt, k); }, stop() { }
  },

  mesa: {
    warn: 17, run: 40, end: 8, name: 'Wall of sand', line: 'Nobody can see in there. Follow the warm shapes',
    sky: { sun: .16, env: .72, tone: [1.05, .97, .88], cloud: .1, s: [[.80, .47, .25], [.98, .60, .32], [.70, .40, .21], [.85, .50, .27], [.52, .30, .16], [.20, .11, .04]] },
    begin(l) { l.a = G.view.yaw + PI + rnd(-.6, .6); }, make(l) { W.tone([.86, .52, .30]); o.dx = sin(l.a); o.dz = cos(l.a); o.s0 = (l.x || 0) * o.dx + (l.z || 0) * o.dz - 176; o.k = 0; return true; },
    wall(l) { if (o.cut) return o.s; const s = o.s0 + (l.p === 'warn' ? l.t : this.warn + l.t + (l.p === 'end' ? this.run : 0)) * 10.2; o.s = s; return s; },
    inside(x, z) { return smooth(-1, 13, o.s - x * o.dx - z * o.dz); },
    blow(dt, l, fade) { const s = this.wall(l), C = G.E.cam.position, k = this.inside(C.x, C.z) * fade, m = this.inside(me.pos.x, me.pos.z) * fade, d = me.pos.x * o.dx + me.pos.z * o.dz - s; W.front(smooth(0, 4, l.p === 'warn' ? l.t : 9) * fade * smooth(200, 150, s) * (1 - smooth(.25, .9, k)), o.dx, o.dz, s); W.sky(k, { v: [o.dx * 15, -.8, o.dz * 15], len: .7, wid: .022, wob: .5, n: 1, c: [1.6, 1.0, .62], a: .42 }, dt); A.weather(.10 + .42 * max(m, .8 * smooth(120, 0, d)) * fade, mix(260, 900, m), .5); o.k = k; S.w = m; S.at = [me.pos.x - o.dx * 60, me.pos.z - o.dz * 60]; return m; },
    senses(k) { S.sight = k > .02 ? mix(50, 9.5, k) : 999; S.hear = mix(1, .55, k); S.lose = 14 * k; },
    warnstep(dt, l, t) { this.blow(dt, l, 1); if (!o.fl9 && t > 9) { o.fl9 = 1; flee(me.pos.x - o.dx * 60, me.pos.z - o.dz * 60, 70, .75); } if (t > 12 && !o.howl) { o.howl = 1; A.gong([1, 0], .2); } this.smell(1); },
    step(dt, l, t) { const m = this.blow(dt, l, 1); this.smell(m); if (m > .6 && rnd() < dt * 7) { const a = rnd(6.28), d = rnd(4, 11); W.cloud(me.pos.x + sin(a) * d - o.dx * 5, me.pos.y + rnd(.5, 3), me.pos.z + cos(a) * d - o.dz * 5, { s: rnd(4, 8), life: 2.2, a: .30, vx: o.dx * 11, vz: o.dz * 11, vy: .3 }); } },
    endstep(dt, t, k, l) { this.blow(dt, l, k); this.smell(k); },
    smell(k) { const m = this.inside(me.pos.x, me.pos.z) * k, l = []; for (const b of Q()) { const d = dist(b), u9 = b.body.u?.scent?.value; if (u9) u9.w = 0; if (m < .1 || d > 50 || d < 1.5 || b.K.gulp && d > 26) continue; const e = clamp((d - 3) / 7) * clamp(1.25 - d / 46) * m * .85, g = G.gap(b); l.push({ x: b.x, y: height(b.x, b.z) + (b.air || 0) + .55 * b.size * (b.K.gulp ? .4 : 1), z: b.z, s: (b.K.r * 5 + 1.8) * b.size, c: (b.K.hunts || b.K.brave && g > -1 ? [1.6, .16, .05] : [1.25, .75, .12]).map(v => v * e * .8), d }); const c = l[l.length - 1].c; u9?.set(c[0], c[1], c[2], 2.2); } l.sort((a, b) => a.d - b.d); W.shapes(l); },
    look: () => ({ k: o.k, haze: o.k * .24 }),
    gift() { const r = [6, 22]; const p = D.place(...r); if (p) G.pod(p[0], p[1], D.rare([60, 30, 9, 1])); for (let i = 0; i < 2; i++) { const q = D.place(8, 34); if (!q) continue; const b = G.make([['chicken', 'fawn', 'deer', 'deer', 'cow'], ['chicken', 'piglet', 'deer', 'cow', 'deer']][i][min(4, me.form)], q[0], q[1], {}); b.die(false); b.meat = .85; b.title = 'Dead ' + b.K.name.toLowerCase(); } A.dawn(); G.tip('sandgift', 'The sand moved', 'It left things lying free'); },
    stop() { for (const b of G.beasts) if (b.body?.u?.scent) b.body.u.scent.value.w = 0; }
  },

  ember: {
    warn: 9, run: 28, end: 6, name: 'The mountain throws fire', line: 'What burns here is roasted, and roasted meat feeds you twice',
    sky: { fog: .0088, sun: .50, env: .74, tone: [1.10, .90, .84], cloud: .97, s: [[.20, .11, .11], [1.05, .30, .11], [.13, .08, .10], [.42, .15, .09], [.040, .034, .06], [1, .26, .07]] },
    make() { o.b = .4; return true; }, onwarn() { A.titan(.5); G.shake(1); const c = LAND.crater; if (c) flee(c.x, c.z, 60, .5); },
    senses(k) { S.hear = mix(1, .7, k); },
    warnstep(dt, l, t) { A.weather(.34 * smooth(0, 6, t), 90, .8); G.shake(.16 + .12 * sin(t * 2) ** 2); const c = LAND.crater; if (c && rnd() < dt * 9) fx.burst(c.x + rnd(-5, 5), c.y + 1, c.z + rnd(-5, 5), [1, .4, .08], 8, { v: 5, up: 14, g: 7, size: .9, life: 2.4, k: 5 }); },
    step(dt, l, t) {
      A.weather(.30, 100, .8); const c = LAND.crater; if (c && rnd() < dt * 6) fx.burst(c.x + rnd(-5, 5), c.y + 1, c.z + rnd(-5, 5), [1, .4, .08], 10, { v: 6, up: 16, g: 7, size: 1, life: 2.4, k: 5 });
      if ((o.b -= dt) < 0) { o.b = rnd(.8, 1.35); const near9 = Q().filter(b => dist(b) > 5 && dist(b) < 34 && !b.K.sky && !b.K.gulp), l0 = near9.filter(b => b.K.hunts), b = rnd() < .62 ? rnd() < .6 && l0.length ? l0[rnd(l0.length) | 0] : near9[rnd(near9.length) | 0] : null, a = rnd(6.28), d = rnd(6, 20), lead = b ? b.speed * 1.3 : 0, x = b ? b.x + sin(b.yaw) * lead : me.pos.x + sin(a) * d, z = b ? b.z + cos(b.yaw) * lead : me.pos.z + cos(a) * d; if (wet(x, z) < .3) { G.strike(x, z, 2.1, 1.5, 5 + 4.5 * me.form, 'ember', { x: LAND.crater?.x || 0, z: LAND.crater?.z || 0, title: 'the mountain', K: { name: 'the mountain' } }, 2); o.rocks ||= []; o.rocks.push({ x, z, t: 1.5 }); } }
      if (o.rocks) for (let i = o.rocks.length - 1; i >= 0; i--) { const q = o.rocks[i], y = height(q.x, q.z), a = LAND.crater ? Math.atan2(LAND.crater.x - q.x, LAND.crater.z - q.z) : 0, s = sin(a) * 13, c = cos(a) * 13; // a stone on fire, thrown out of the crater
        if (q.t > .02) SH.meteor(q.x + s * q.t, y + q.t * 26 + .3, q.z + c * q.t, v9.set(-s, -26, -c), 1.5 - q.t + q.x, .42, dt, 1);
        if ((q.t -= dt) < 0) { o.rocks.splice(i, 1); SH.shatter(q.x, y, q.z, v9.set(-s, -26, -c), .42); } }
    },
    look: k => ({ k }), endstep(dt, t, k) { A.weather(.3 * k, 90, .8); }, stop() { o.rocks = null; }
  },

  frost: {
    warn: 11, run: 48, end: 9, name: 'White cold', line: 'It takes your breath. Warm meat gives it back',
    sky: { sun: .16, env: 1.25, tone: [.98, 1, 1.04], cloud: .3, s: [[.80, .86, .93], [.95, .96, .97], [.72, .78, .87], [.80, .84, .90], [.58, .65, .76], [.08, .08, .08]] },
    begin(l) { l.a = G.view.yaw + PI + rnd(-1, 1); }, make(l) { o.dx = sin(l.a); o.dz = cos(l.a); return true; }, onwarn() { A.howl(.5); flee(me.pos.x - o.dx * 50, me.pos.z - o.dz * 50, 55, .4); },
    senses(k) { S.sight = mix(60, 12, k); S.hear = mix(1, .55, k); S.lose = 14 * k; S.breath = warmT > 0 ? 1.25 : mix(1, .34, k); },
    blow(dt, k) { W.sky(k, { v: [o.dx * 12, -3.4, o.dz * 12], len: .36, wid: .06, wob: .7, n: 1, c: [1.9, 1.95, 2.05], a: 1 }, dt); A.weather(.36 * k, 620 + 260 * sin(U.time.value * .7), 1.1); },
    warnstep(dt, l, t) { this.blow(dt, .35 * smooth(2, 11, t)); },
    step(dt, l, t) { this.blow(dt, smooth(-3, 4, t)); for (const b of Q()) { if (b.K.sky || b.K.boss) continue; if (!b.K.hunts) b.wind = min(b.wind, 1.6); else if (sin(U.time.value * .8 + b.x) > .1) b.chill = max(b.chill, .2); } if (t > 5 && warmT <= 0 && me.stamina < 45) G.tip('warm', 'You are cold', 'Your breath comes back slowly. Eat anything warm'); },
    look: k => ({ k, haze: k * k * .15 }), endstep(dt, t, k) { this.blow(dt, k); }, stop() { }
  },

  coral: {
    warn: 8, run: 50, end: 16, name: 'Low tide', line: 'Fish and an egg lie on the wet sand. Get out when the sea roars', LOW: -4.4, HIGH: .55,
    sky: { fog: .0034, sun: .86, env: .92, mix: .6, s: [[.40, .56, .66], [1.05, .90, .62], [.20, .42, .60], [.46, .60, .66], [.05, .19, .46], [1, .8, .5]] },
    make(l) { const r = dice(7 + (l.n * 1e6 | 0)); o.fish = []; const x0 = l.x, z0 = l.z; for (let i = 0; i < 1600 && o.fish.length < 9; i++) { const R = i < 900 ? 62 : 130, x = x0 + (r() * 2 - 1) * R, z = z0 + (r() * 2 - 1) * R, h = height(x, z); if (h > -.5 || h < -3.9 || hyp(x, z) > 168 || slope(x, z) > .5 || !clear(x, z, .8) || o.fish.some(f => hyp(f.x - x, f.z - z) < 5)) continue; const f = { x, z, a: r() * 6.28, w: 2 + r() * 2, s: .9 + r() * .9 }, n = o.fish.length; f.gone = (l.got || 0) >> n & 1; o.fish.push(f); } if (!l.ex) { const f = o.fish.filter(q => height(q.x, q.z) < -2).sort((a, b) => abs(hyp(a.x - x0, a.z - z0) - 34) - abs(hyp(b.x - x0, b.z - z0) - 34))[0]; if (f) { l.ex = f.x + 1.6; l.ez = f.z; } } o.was = level(l); return true; },
    begin(l) { l.x = me.pos.x; l.z = me.pos.z; l.got = 0; l.egg = 0; l.ex = 0; }, onwarn() { A.hiss(.5, 4, 700, .5, 120); flee(me.pos.x * 2, me.pos.z * 2, 50, .4); for (let i = 0; i < 5; i++) setTimeout(() => A.play(rnd() > .5 ? 'gull_a' : 'gull_b', .22, rnd(.9, 1.2)), i * 420); },
    warnstep(dt, l) { this.sea(dt, l); },
    sea(dt, l) { const y = level(l), v = (y - o.was) / max(dt, .001); o.was = y; SEA.set(y); o.v = v; if (y < -.2) W.catchOf(o.fish, U.time.value); else W.catchOf([], 0); A.weather(v > .06 ? .42 : v < -.06 ? .20 : 0, v > 0 ? 520 : 300, .4); return y; },
    step(dt, l, t) {
      const y = this.sea(dt, l), me9 = me.pos, S0 = me.size; if (t > 8 && t < 32) { if (l.ex && !l.egg) { l.egg = 1; G.pod(l.ex, l.ez, D.rare([48, 36, 14, 2]), 'sea'); } } if (l.egg === 1) { const p = D.pods.find(q => hyp(q.x - l.ex, q.z - l.ez) < 2); if (!p) l.egg = t > 8 && !o.saw ? 0 : 2; else { o.saw = 1; if (y > height(p.x, p.z) + .3) { fx.burst(p.x, y + .2, p.z, [.8, .95, 1], 20, { v: 2, up: 3, g: 7 }); D.drop(p); l.egg = 2; } } }
      if (y < -.2) o.fish.forEach((f, i) => { if (f.gone || height(f.x, f.z) < y - .15 || hyp(f.x - me9.x, f.z - me9.z) > .4 + .75 * S0 || !G.playing()) return; f.gone = 1; l.got |= 1 << i; X.eat(8 + 2 * me.form, 5 + 5 * me.form, f); A.gulp(1); fx.burst(f.x, height(f.x, f.z) + .3, f.z, [.7, .9, 1], 14, { v: 2, up: 2.4, g: 8, size: .12, life: .5 }); });
      if (t > 31.5 && !o.roar) { o.roar = 1; A.tide(); A.boom(.5); G.banner('The sea comes back', 'Run for the grass'); flee(me9.x * 2, me9.z * 2, 60, 1); }
      if (o.v > .1) for (const q of [me9, ...Q()]) { const mine = q === me9, w = wet(q.x, q.z), sz = mine ? S0 : q.size; if (w < .35 + .3 * sz || !mine && (q.K.sky || q.K.boss) || mine && (me.held || me.leap)) continue; const a = Math.atan2(-q.x, -q.z), u = up(q.x, q.z, a), s = slide(q.x, q.z, sin(u) * 3.4 * dt, cos(u) * 3.4 * dt, .4, 9); q.x = s[0]; q.z = s[1]; if (mine && !o.wash) { o.wash = 1; G.damage(me.max * .09 / hard(), { x: q.x - sin(u), z: q.z - cos(u), title: 'the sea', K: { name: 'the sea' } }, 6); A.splash(1); G.shake(.7); } if (!mine && !q.washed9) { q.washed9 = 1; q.hurt(q.max * .35, { by: 'other', big: 1 }); if (!q.dead && q.state !== 'gone') G.stun(q, 2.4); A.splash(.5); } }
    },
    look: k => ({ k }), endstep(dt, t, k, l) { this.sea(dt, l); if (l.egg === 1) { const p = D.pods.find(q => hyp(q.x - l.ex, q.z - l.ez) < 2); if (p) D.drop(p); l.egg = 2; } }, stop() { SEA.set(0); }
  }
};
/* the way up the beach from here */
const up = (x, z, a0) => { let b = a0, bs = -99; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, h = height(x + sin(a) * 4, z + cos(a) * 4) + .3 * cos(turn(a0, a)); if (h > bs) { bs = h; b = a; } } return b; };
const level = l => { const { LOW, HIGH } = LAW.coral, t = l.t; if (o.cut) return mix(o.cy, 0, smooth(13, 16, t)); return l.p === 'warn' ? -.35 * smooth(1, 8, t) : l.p === 'run' ? t < 32 ? mix(-.35, LOW, smooth(0, 9, t)) : mix(LOW, HIGH, smooth(32, 42.5, t)) : l.p === 'end' ? mix(HIGH, 0, smooth(5, 16, t)) : 0; };
const soilTone = (x, z) => DS.soil(x, z).map((q, j) => q * .55 + [.62, .50, .36][j] * .45);
const hard = () => X.hit(); // damage() multiplies with danger and the island. A law hurts the same everywhere

/* ---------- the sky slides from the island's own look to the look of the law, and exactly back ---------- */
const v9 = new T.Vector3(); function look(q, Y = L.sky) {
  const E = G.E, B = LAND.b, k = clamp(q.k) * (Y.mix ?? 1), h = q.haze || 0; if (k <= .0005 && h <= .0001) { if (base) { plain(); } return; } base = 1;
  B.sky.forEach((c, i) => U.sky.value[i].set(...c).lerp(v9.set(...Y.s[i]), k)); U.cloud.value = mix(B.cloud, Y.cloud ?? B.cloud, k); E.sun.intensity = B.sun[1] * mix(1, Y.sun, k); E.scene.environmentIntensity = B.env * mix(1, Y.env, k); E.scene.fog.density = max(mix(B.fog, Y.fog ?? B.fog, k), h); U.storm.value = max(0, E.scene.fog.density - B.fog); U.haze.value = clamp(h * 30); U.clear.value = h > 0 ? G.view.d * 1.15 * min(1, h * 12) : 0; if (Y.tone) E.fx.tone = B.tone.map((v, i) => mix(v, v * Y.tone[i], k));
}
/* storms.js paints its sky with the same brush. k 0: back to the island's own */
export const tint = (k, Y) => k > .0005 ? look({ k }, Y) : base && plain();
function plain() { const E = G.E, B = LAND.b; base = null; B.sky.forEach((c, i) => U.sky.value[i].set(...c)); U.cloud.value = B.cloud; E.sun.intensity = B.sun[1]; E.scene.environmentIntensity = B.env; E.scene.fog.density = B.fog; E.fx.tone = B.tone; U.clear.value = U.haze.value = U.storm.value = 0; }

/* ---------- one law from the first sign to the last ---------- */
export function init(g, x, hT) { G = g; me = g.me; fx = g.fx; X = x; W.init(g, hT); W.makeHerd(V9); }
/* another island, another life: everything back to how it was */
export function reset() { if (!G) return; if (L && o.on) L.stop(); o = {}; if (base) plain(); Object.assign(S, CALM); W.off(); A.weather(0); U.rain.value = 0; SEA.set(0); me.law = null; warmT = cold = 0; cr.length = 0; ICE.holes.length = 0; L = LAW[LAND.id]; ICE.on = LAND.id === 'frost' ? 1 : 0; W.frozen(ICE.on); if (ICE.on) W.ices(cr); }
const go = (l, p) => { l.p = p; l.t = 0; S.p = p; };
function close(l) { if (L.stop) L.stop(); go(l, ''); o = {}; Object.assign(S, CALM); W.front(0); W.sky(0); W.patter(0); W.shapes([]); W.catchOf([], 0); A.weather(0); if (base) plain(); }
export function step(dt) {
  tm += dt; W.step(); if (U.rain.value > 0) U.rain.value = max(0, U.rain.value - dt / 22); rules(dt); const on = X.on(); if (!L || !on && !S.p) return; const l = me.law ||= { p: '', t: 0, day: 0, n: 0, x: 0, z: 0, a: 0 };
  if (!on) { A.weather(0); return; } // dead, a film: it stands still
  if (!l.p) { if (l.day >= me.day || !X.day(me) || X.block(1)) return; l.day = me.day; l.n = rnd(); l.x = me.pos.x; l.z = me.pos.z; L.begin?.(l); o = { on: 1 }; go(l, 'warn'); if (!L.make(l)) { close(l); return; } L.onwarn?.(l); say(l, L.name, L.line); }
  else if (!o.on) { o = { on: 1 }; S.p = l.p; if (!L.make(l)) { close(l); return; } } // came back in the middle of it
  if (X.block(0) && l.p !== 'end') { if (l.p === 'warn') l.day--; go(l, 'end'); l.t = max(0, L.end - 3); o.cut = 1; o.cy = SEA.y; } // a King, a giant or a film: it leaves within three seconds
  l.t += dt; const t = l.t; let k = l.p === 'warn' ? .42 * smooth(0, L.warn, t) : l.p === 'run' ? mix(.42, 1, smooth(0, 5, t)) : (o.k0 ?? 1) * smooth(L.end, L.end * .2, t); if (l.p !== 'end') o.k0 = k; S.w = k; L.senses?.(l.p === 'warn' ? k * .5 : k);
  if (l.p === 'warn') { L.warnstep(dt, l, t); if (t > L.warn) go(l, 'run'); } else if (l.p === 'run') { L.step(dt, l, t); if (l.t >= L.run) go(l, 'end'); } else { if (L.endstep) L.endstep(dt, t, k, l); else { S.hid = 0; A.weather(0); } if (t >= L.end) { const cut = o.cut; if (!cut) L.gift?.(l); close(l); return; } } if (L === LAW.mesa) L.senses(S.w); look(L.look(k, l));
}

/* ---------- rules that hold all day: warm blood, roasted meat, thin ice ---------- */
/* you ate n: on the cold island that keeps you warm for a while */
export const fed = n => { if (LAND.id !== 'frost' || n < 1 && warmT <= 0) return; warmT = min(45, warmT + n * 1.7); };
export const rich = b => b.roast ? 2.2 : 1; // roasted meat
export function died(b) { // called for every animal that dies
  if (LAND.id !== 'ember' || b.K.man || b.K.boss || b.kind === 'king' || b.roast) return; const c = LAND.crater; if (!(b.burnT > 0 || G.time() - (b.hotAt ?? -9) < 1.2 || c && hyp(b.x - c.x, b.z - c.z) < c.r + 6)) return;
  b.roast = 1; b.smk9 = 40; b.body.u.tint.value.multiplyScalar(.30); b.body.u.tint.value.r *= 1.35; b.title = 'Roasted ' + b.K.name.toLowerCase(); if (dist(b) < 40) { A.hiss(.4, 1.1, 3600, .8, 1500); G.tip('roast', 'Roasted meat', 'It feeds you twice as much, but others smell it too'); }
  if (me.form > 0) { let n = 0; for (const q of Q().sort((p, r) => hyp(p.x - b.x, p.z - b.z) - hyp(r.x - b.x, r.z - b.z))) if (n < 2 && (q.K.hunts || q.kind === 'boar') && !q.K.man && !q.K.sky && !q.K.boss && q.kind !== 'king' && q.state === 'graze' && hyp(q.x - b.x, q.z - b.z) < 55 && hyp(q.x - b.x, q.z - b.z) > 12) { n++; q.smell9 = { b, t: 24 }; } }
}
const heavy = b => b.K.boss ? 3 : b.K.r * b.size; // from .72 on the ice does not hold
function crash(x, z, r) { ICE.holes.push({ x, z, r: .1, R: r, k: 1, t: 0 }); if (ICE.holes.length > 6) ICE.holes.shift(); const y = POND.y; A.shatter?.(); A.splash(1); A.crack(5); A.boom(.4); G.shake(.9 * clamp(1.5 - hyp(x - me.pos.x, z - me.pos.z) / 26)); fx.burst(x, y + .3, z, [.8, .95, 1], 46, { v: 3 + r, up: 5, g: 10, size: .22, life: .9, k: 1.6 }); DS.chips(x, y + .2, z, 16, { v: 3 + r, up: 5, size: .16, r: r * .7, c: [.75, .88, .95] }); for (let i = 0; i < 6; i++) DS.put(x + rnd(-r, r) * .6, y + .3, z + rnd(-r, r) * .6, rnd(-1, 1), rnd(1.5, 3), rnd(-1, 1), [.8, .9, 1], 1.2, .9, DS.MIST); }
function rules(dt) {
  if (LAND.id === 'ember') for (const b of G.beasts) { if (b.roast && b.state === 'dead' && b.smk9 > 0) { b.smk9 -= dt; if (dist(b) < 45 && rnd() < dt * 7) DS.put(b.x + rnd(-.4, .4) * b.size, height(b.x, b.z) + .5 * b.size, b.z + rnd(-.4, .4) * b.size, rnd(-.2, .2), 1.1, rnd(-.2, .2), rnd() < .5 ? [.20, .17, .15] : [.42, .37, .33], .45 + .55 * b.K.r, 2.2, DS.DUST, -999, .7, .6); if (b.smk9 > 30 && rnd() < dt * 9) fx.spark(b.x + rnd(-.5, .5), height(b.x, b.z) + rnd(.2, .7), b.z + rnd(-.5, .5), [1, .4, .08], { v: .2, up: 1, size: .16, life: .9, k: 3 }); } const q = b.smell9; if (q) { if ((q.t -= dt) < 0 || b.dead || b.state !== 'graze' || q.b.state !== 'dead') b.smell9 = null; else if (hyp(q.b.x - b.x, q.b.z - b.z) > 2.5) { b.want = Math.atan2(q.b.x - b.x, q.b.z - b.z); b.t = 1; b.stroll = 1; b.graze = 0; b.home = [q.b.x, q.b.z]; } } }
  if (LAND.id !== 'frost') return; const S0 = me.size, there = X.alive();
  if (warmT > 0 && there) { warmT -= dt; if (rnd() < dt * (7 + 6 * min(1, warmT / 15))) { const m = rnd() < .45 ? G.mouth() : null, x = m ? m.x : me.pos.x - sin(me.yaw) * rnd(-.5, .7) * S0, z = m ? m.z : me.pos.z - cos(me.yaw) * rnd(-.5, .7) * S0; DS.put(x, m ? m.y : me.pos.y + .42 * S0, z, sin(me.yaw) * (m ? 1.2 : 0), .5, cos(me.yaw) * (m ? 1.2 : 0), [.66, .69, .74], (m ? .16 : .24) + .36 * S0, m ? .9 : 1.5, DS.DUST, -999, 1.4, .7); } }
  for (let i = ICE.holes.length - 1; i >= 0; i--) { const h = ICE.holes[i]; h.t += dt; h.r = h.R * smooth(0, .12, h.t) * smooth(52, 38, h.t); h.k = smooth(60, 40, h.t); if (h.t > 52) ICE.holes.splice(i, 1); }
  // who stands on it. A small one is safe, a heavy one hears it crack and then falls in
  cr.length = 0; const load = (q, w, run) => { const p = q === me ? me.pos : q, d = hyp(p.x - POND.x, p.z - POND.z); const was = q.crk9 || 0; if (d > POND.r + 1 || w < .72 || height(p.x, p.z) > POND.y + .06 || wet(p.x, p.z) > 0 || q.air > .3 || q.up > 0) { q.crk9 = max(0, was - dt * .5); return; } q.crk9 = was + dt * (q === me ? .35 + .6 * (w - .72) + run * .03 : .5 + .9 * min(1.6, w - .72) + run * .08); cr.push({ x: p.x, z: p.z, r: 1.2 + 2.2 * min(2, w) * smooth(0, 1, q.crk9), k: smooth(.1, .5, q.crk9) }); if (was < .3 && q.crk9 >= .3) { A.crack(3); if (q === me || d < 40) G.tip('ice', 'Thin ice', 'It carries small feet. Heavy ones break through'); } if (q.crk9 > 1) { q.crk9 = q === me ? -5 : -4; crash(p.x, p.z, clamp(.7 + 1.35 * w, 1.5, 4.6)); fell(q); } };
  if (there && !me.held && !me.leap) load(me, S0 * .62, me.speed); for (const b of G.beasts) if (!b.dead && b.state !== 'gone' && !b.K.sky && (b.K.r > .6 || b.K.body)) load(b, heavy(b), b.speed); W.ices(cr);
}
function fell(q) { if (q === me) { G.damage(me.max * .05 / hard(), { x: me.pos.x, z: me.pos.z, title: 'the ice', K: { name: 'the ice' } }, 0); warmT = 0; me.stt ||= {}; me.stt.chil = max(me.stt.chil || 0, 2.5); return; }
  G.say(q, 'BROKE THROUGH', '#a8dcf5', 32, 2.4 * min(3, q.size)); G.event('stun'); if (q.K.boss) { if (q.state === 'fight' && !q.grip && !me.held) { q.leg = 0; q.hurt(1, { by: 'other' }); } return; } q.hurt(q.max * (q.kind === 'king' ? .04 : .16), { plain: 1, src: 'Thin ice', magic: !!q.K.nat }); if (q.dead || q.state === 'gone') return; q.chill = max(q.chill, 7); if (q.kind === 'king' || q.kind === 'rival') DU.topple(q, 2.2); else { q.state = 'stun'; q.t = 3.6; q.speed = 0; q.charge = 0; } }
export const path = () => o.R, fish = () => o.fish || [], parts = n => W.part(n); // for the tests
