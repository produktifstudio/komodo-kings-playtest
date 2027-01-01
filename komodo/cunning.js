// How the Kings think. duel.js and kings.js know what a King can do, this file decides when he is clever about it:
//   1. he remembers how you fight (mem) and answers it with something you can see coming
//   2. once in a fight he breaks off, runs away, eats and gets health back. Stop him, or he waits for you in the grass
//   3. he calls something of his own for help (kin.js)
//   4. almost dead he puts everything into one last blow, and lies open after it
//   5. an adult you nearly killed runs. If it gets away, it comes back once
// An act is q.cu === q.m in duel.js, so every other go(), big() or topple() ends it by itself. While he runs, eats or hides his state is 'away' and away() moves him.
import { V, clamp, mix, smooth, rnd, height, wet, slope, tall, near, things, clear, reach as walkable } from './island.js';
import * as A from './sound.js'; import * as Q from './qte.js'; import * as KG from './kings.js'; import * as DU from './duel.js'; import * as RO from './road.js';
import * as AF from './affin.js'; import { opts } from './breeds.js'; import * as DS from './dust.js'; import * as H from './nest.js'; import * as KI from './kin.js';
const { sin, cos, hypot: hyp, PI, abs, max, min, atan2, sign, exp } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), out = u => 1 - (1 - u) ** 3;
let G, me, fx, E, K = null, way = null, from = null; const p9 = V(), q9 = V();
export const init = g => { G = g; me = g.me; fx = g.fx; E = g.E; KI.init(g); };
const dist = b => hyp(b.x - me.pos.x, b.z - me.pos.z), kind = b => b.king9 ?? 0, col = b => KG.C[kind(b)], reachOf = b => 1.42 * b.size + .80 * me.size, live = b => b && !b.dead && b.state !== 'gone', NAME = ['Bone', 'Storm', 'Rot', 'Pale', 'Hollow'];
/* brain: at and call are the health at which he runs and calls. ph: what he does while he is away. last: 1 he will give the last blow, 2 it is coming, 3 it is over */
const brain = b => b.cu9 ||= { cd: rnd(3.5, 5.5), at: rnd(.36, .45), brk: 0, calls: 0, call: [rnd(.68, .78), rnd(.24, .30)], last: 0, ph: null, t: 0, lost: 0, need: 0, goal: null, trap: 0, road: 0 };
export const of = b => b.cu9;
/* his eyes flash: the sign that he has thought of something. tick() keeps the light on them while he moves his head */
export const eyes = (b, k = 1) => { const c = brain(b); c.eye = .34; c.ek = k; for (const e of b.body.eyes || []) e.getWorldPosition(p9); fx.flash(p9.x, p9.y, p9.z, col(b), 26 * k, .32); };
const lamps = (b, k, life) => { const c = col(b); for (const e of b.body.eyes || []) { e.getWorldPosition(p9); fx.spark(p9.x, p9.y, p9.z, c, { v: 0, up: 0, size: .5 * k, life }); } };

/* ---------- 1. what he knows about you: the last half minute, no more ---------- */
export const mem = { dodge: [], chain: 0, chT: -9, arc: 0, back: 0, far: 0, run: 0, d8: 0 };
const forget = () => { mem.dodge.length = 0; mem.chain = mem.arc = mem.back = mem.far = mem.run = 0; };
function read(b, dt) {
  const M = mem, d = dist(b), a = atan2(me.pos.x - b.x, me.pos.z - b.z), R = reachOf(b), now = G.time();
  if (me.dash > 0 && !(M.d8 > 0) && d < R + 8) { const s = sin(turn(a, atan2(me.vx, me.vz))); if (abs(s) > .45) { M.dodge.push({ s: sign(s), t: now }); if (M.dodge.length > 8) M.dodge.shift(); } } M.d8 = me.dash; while (M.dodge.length && now - M.dodge[0].t > 28) M.dodge.shift();
  M.arc *= exp(-dt / 2.8); if (d < R + 5 && !(me.dash > 0)) M.arc += me.speed * sin(turn(a, me.yaw)) * dt / max(2, d); // how far you walked round him lately, in radians
  M.back = clamp(M.back + (abs(turn(b.yaw, a)) > 1.9 && d < R + 1.5 ? dt : -dt * .8), 0, 4); M.far = clamp(M.far + (d > R + 4 ? dt : -dt * 1.5), 0, 8); M.run = clamp(M.run + (me.running && d > R + 1 && cos(turn(a, me.yaw)) > .5 ? dt : -dt * 2), 0, 3); if (now - M.chT > 1.15) M.chain = 0;
}
/* the side you will go to: where most of your dodges went, or the way you walk round him. 0: he does not know */
export function habit() { const l = mem.dodge.slice(-5), n = l.length, s = l.reduce((a, q) => a + q.s, 0); if (n >= 3 && abs(s) >= n - 1) return { s: sign(s), p: .45 + .11 * n }; return abs(mem.arc) > 1.15 ? { s: sign(mem.arc), p: .5 } : null; }
/* asked by duel.js whenever he is free. Something is returned when he starts an act */
export function think(b, dt, d, off) {
  const c = brain(b), q = b.du; if (!b.met9 || b.half9 === 1 || Q.on() || me.held || me.up > 0 || me.ride9 || me.air9 || me.thru9 || b.open > 0) return 0;
  if (c.last === 1) { c.last = 2; return begin(b, 'stand'); }
  if (!c.brk && b.half9 === 2 && b.hp < b.max * c.at) { c.brk = 1; if (plan(b)) return begin(b, 'roar'); }
  if (c.calls < (b.rank > 0 && kind(b) !== 2 ? 2 : 1) && b.hp < b.max * c.call[c.calls] && d < 14 && abs(off) < .8 && KI.can(b)) { c.calls++; return begin(b, 'call'); }
  if (c.cd > 0) return 0; // tick() counts it down
  const R = reachOf(b), M = mem, h = d > .8 * R && d < R + 6.5 && habit(); let m = null, p = 0, s;
  if ((me.eating || me.spent) && d > R * .8 && d < 22) { m = 'rush'; p = .8; } else if (M.chain >= 3 && d < R + .8) { m = 'back'; p = min(.95, .62 + .12 * (M.chain - 3)); } else if (M.back > 1.5 && d < R + 1.5) { m = 'over'; p = .7; } else if (h && abs(off) < .8) { m = 'see'; p = h.p; s = h.s; } else if (M.far > 2.6 && d > R + 4 && d < 34) { m = 'weave'; p = .75; } else if (M.run > 1.1 && d > R + 2) { m = 'rush'; p = .6; }
  if (!m) return 0; if (rnd() > p) { c.cd = 1.3; return 0; } // he did not think of it this time
  c.cd = (m === 'back' ? rnd(4, 6) : rnd(6.5, 9.5)) * (b.half9 ? .8 : 1); if (m === 'back') M.chain = 0; if (m === 'see') { M.dodge.splice(0, 2); M.arc *= .4; } if (m === 'over') M.back = 0; if (m === 'weave') M.far = 0; if (m === 'rush') M.run = 0;
  c.said = (c.said || 0) + 1; if (c.said === 2 || m === 'see' || m === 'back') G.tip('cunning', 'He has seen that before', 'He learns how you fight. Do something new'); return begin(b, m, s);
}

/* ---------- the acts ---------- */
const BACK = [.26, .36, .13], LAST = 2.45, begin = (b, m, s) => { const q = b.du; Object.assign(q, { m, cu: m, t0: G.time(), big: 0, t: 0, hit: 0, fx: 0, k: 1, last: m, lead9: 0, late: 0, sp: 0, aim9: null, at9: null, side: s ?? (rnd() < .5 ? 1 : -1) }); b.state = m === 'stand' ? 'aim' : 'fight'; b.t = m === 'stand' ? LAST : 1; b.firm = max(b.firm || 0, G.time() + (m === 'stand' ? LAST + 1 : 2)); return 1; };
/* a rock between you and him that he can use on his way to you */
function cover(b) { const d = dist(b), mx = mix(b.x, me.pos.x, .55), mz = mix(b.z, me.pos.z, .55); let r = null, bs = 5.5; for (const t of things(mx, mz, 9)) { if (!t.o || t.k === 'palm' || t.o.r < .7) continue; const a = atan2(t.x - me.pos.x, t.z - me.pos.z), w = t.o.r + .9 * b.size, x = t.x + sin(a) * w, z = t.z + cos(a) * w, more = hyp(x - b.x, z - b.z) + hyp(x - me.pos.x, z - me.pos.z) - d; if (more < bs && hyp(x - me.pos.x, z - me.pos.z) > 5 && wet(x, z) < -.2 && clear(x, z, .7)) { bs = more; r = { x, z }; } } return r; }
/* you did something else than he thought */
const fooled = b => { G.say(b, 'FOOLED HIM', '#7fd8ff', 32, 2.4 * b.size); G.event('dodge'); A.gong([7, 9, 11], .16); fx.ring(b.x, b.z, 2.2 * b.size, [.5, .85, 1], .4); };
/* for the bots and the tests: the blow that is on its way, how long it still takes and where to go */
export const tell = b => { const q = b.du; if (!q || !q.cu || q.cu !== q.m) return null; const a = atan2(b.x - me.pos.x, b.z - me.pos.z); return q.m === 'back' && q.t < BACK[0] + BACK[1] ? { m: 'back', id: 'back' + q.t0, left: BACK[0] + BACK[1] - q.t, dir: a + PI / 2 * q.side } : null; };
/* one frame of an act. T: the pose. Gives back speed, speed to the side, how fast he turns, how fast his pose follows */
export function act(b, dt, d, to, q, T) {
  const c = brain(b), S = b.size, R = reachOf(b), C = col(b), run = b.K.run * (b.legs9 || 1); q.t += dt; const t = q.t, s = q.side; let v = 0, sv = 0, tr = 4, fast = 12; const one = (n, at = 0) => q.fx < n && t > at && (q.fx = n), next = (m, x) => { q.m = q.cu = null; q.lead9 = 0; DU.go(b, m, x ?? s); }; if (!G.playing() || me.ghost > 0) { q.m = q.cu = null; q.lead9 = 0; return [0, 0, 3, 8]; }
  if (q.m === 'see') { // a look to the side you always take, one step there, and then he jumps to where you are going to be
    const L = .46, u = clamp(t / L), h = sin(min(1, u * 1.2) * PI); if (one(1)) { A.growl(.7); eyes(b); G.puff(b.x, b.z, 4, { size: .9 }); } T.look = 1.0 * s * smooth(0, .25, u); T.side = .35 * s * h; T.curve = -.36 * s * h; T.crouch = .9 * smooth(0, .4, u); T.down = .1; T.throat = 1; T.gape = .4 * h; T.whip = -.7 * s * h; sv = s * 5.6 * h; tr = 5; fast = 16;
    if (u >= 1) { next('pounce'); q.lead9 = s * atan2(3.6, max(2, d)); c.trap = 1; }
  }
  if (q.m === 'back') { // three quick bites: he springs back, and his jaws come down on whoever runs after him. The ring says where
    const [J, W, H] = BACK, h = clamp(t / J), u = clamp((t - J) / W), a = clamp((t - J - W) / H), r = clamp((t - J - W - H) / .6);
    if (t < J) { if (one(1)) { A.hiss(.45, .25, 1500, .9, 3600); A.whoosh(); G.puff(b.x, b.z, 8, { size: 1.1 }); eyes(b); } T.hop = sin(h * PI) * .26; T.crouch = 1 - .6 * h; T.back = 1.2 * h; T.bite = -.85 * h; T.gape = .85 * h; T.side = -.85 * s * h; T.curve = -.3 * s * h; v = -8.6 * (1 - .5 * h); tr = 8; fast = 22; }
    else if (t < J + W) { b.state = 'aim'; b.t = J + W - t; if (one(2)) { q.x0 = b.x + sin(b.yaw) * (1.05 * S + 1.3); q.z0 = b.z + cos(b.yaw) * (1.05 * S + 1.3); fx.ring(q.x0, q.z0, 1.12 * S, [1, .18, .05], W, { hold: 1 }); A.growl(.8); } const w = out(u); T.crouch = .5 + .9 * w; T.back = 1.4 * w; T.bite = -1.05 * w; T.gape = .6 + .4 * w; T.side = -1.05 * s * w; T.curve = -.4 * s * w; T.throat = 1; T.whip = sin(t * 19) * .4; tr = 0; fast = 24; }
    else if (a < 1) { b.state = 'fight'; if (one(3)) { A.whoosh(); fx.slash(b.x, height(b.x, b.z) + .45 * S, b.z, b.yaw, s, 1.25 * S, [1, .5, .3]); } T.side = .9 * s; T.bite = 1.4; T.gape = 1 - .8 * a; T.curve = .3 * s; v = 11; tr = 0; fast = 32; if (a > .4 && !q.hit) { const inn = hyp(me.pos.x - q.x0, me.pos.z - q.z0) < 1.12 * S + .2 * me.size; q.hit = 3; if (inn && (me.dash > 0 || me.leap || me.air > .4)) { q.hit = 2; DU.slip(b); } else if (inn && G.pure(.13, b, 9)) { q.hit = 1; b.body.b.head.getWorldPosition(p9); fx.jaws?.(me.pos.x, me.pos.y + .5 * me.size, me.pos.z, b.yaw, S, [1, .45, .25]); fx.burst(me.pos.x, me.pos.y + .5 * me.size, me.pos.z, [.85, .16, .08], 22, { v: 3.4, up: 1.8, g: 8, size: .15, life: .55, k: 1.6 }); A.bite(); } } }
    else { const e = 1 - r; if (one(4)) { G.puff(b.x, b.z, 7, { size: 1.1 }); if (q.hit !== 1) { b.open = max(b.open, 1.5); if (q.hit === 3 && d < R + 3) fooled(b); } } T.bite = .5 * e; T.crouch = .8 * e; T.down = .25 * e; T.side = .4 * s * e; T.gape = .2; T.shake = q.hit === 1 ? .8 * e : 0; tr = q.hit === 1 ? 3 : .8; fast = 14; if (r >= 1) { q.m = q.cu = null; q.cool = q.hit === 1 ? .5 : 1; } }
  }
  if (q.m === 'over') { // you stay behind him: a look over the shoulder, and he springs out and round
    const u = clamp((t - .34) / .36); if (one(1)) { A.growl(.6); eyes(b); q.side = turn(b.yaw, to) > 0 ? 1 : -1; } const w = q.side; if (t < .34) { const h = smooth(0, .2, t); T.look = 1.2 * w * h; T.side = .9 * w * h; T.curve = .6 * w * h; T.gape = .5 * h; T.crouch = .7 * h; T.throat = 1; tr = 0; } else { if (one(2)) { A.whoosh(); G.puff(b.x, b.z, 10, { size: 1.2, s: .5 }); } T.hop = sin(u * PI) * .28; T.curve = .75 * w * (1 - u); T.look = w * (1 - u); T.gape = .4; v = 8.6 * (1 - .55 * u); tr = 10; } fast = 17; if (u >= 1) next(d < R + .6 ? 'snap' : 'pounce', w);
  }
  if (q.m === 'rush') { // you eat, you are out of breath or you run: he comes at once, but you hear him first
    if (t < .42) { const u = t / .42; if (one(1)) { A.cry.komodo(.8); eyes(b, 1.3); G.scar?.(b.x, b.z, .5 * S, 'claw', b.yaw, .8); } T.rise = .6 * sin(u * PI); T.gape = .9 * (1 - smooth(.6, 1, u)); T.throat = 1; T.crouch = 1.2 * smooth(.45, 1, u); T.back = smooth(.45, 1, u); T.paw = u; v = -1; tr = 7; } else { if (one(2)) { A.whoosh(); G.puff(b.x, b.z, 12, { size: 1.4, s: .6, v: 1.4 }); } v = run * 1.5; T.crouch = .5; T.down = .24; T.gape = .45; T.whip = sin(t * 16) * .35; tr = 4.5; if (rnd() < dt * 26) G.puff(b.x, b.z, 1, { size: 1.3 }); if (d < R + 1.6 || t > 2.3) next(d < R + .2 ? 'snap' : 'pounce'); } fast = 14;
  }
  if (q.m === 'weave') { // you stay away and spit: from side to side, and behind a rock if there is one
    if (one(1)) { A.growl(.5); eyes(b); q.cov = cover(b); } const w = sin(t * 5.4) * s, z = q.cov && hyp(q.cov.x - b.x, q.cov.z - b.z); if (q.cov && (z < 1.2 || t > 2.2)) { q.cov = null; q.t = q.fx = 1; } if (q.cov) { q.lead9 = turn(to, atan2(q.cov.x - b.x, q.cov.z - b.z)); T.look = -clamp(q.lead9, -1, 1) * .9; } else { q.lead9 = .95 * w; T.curve = -.28 * cos(t * 5.4) * s; T.look = -.6 * w; }
    v = run * 1.28; T.crouch = .45; T.down = .3; T.throat = .5; tr = 5.5; fast = 13; if (rnd() < dt * 22) G.puff(b.x, b.z, 1, { size: 1.2 }); if (d < R + 3.8 || t > 3.6) { q.m = q.cu = null; q.lead9 = 0; q.cool = 0; if (q.bt < 5) q.bt = 0; else if (d < R + 6) next('pounce'); }
  }
  if (q.m === 'roar') { // enough. He throws you back with his voice and is gone
    const L = 1.1, u = clamp(t / L), r = smooth(.06, .28, u) * (1 - smooth(.8, 1, u)); T.stand = .95 * r; T.gape = r; T.paw = r; T.throat = r; T.shake = .35 * r; T.look = sin(t * 9) * .3 * r; T.lean = -.15 * r; tr = 3; fast = 13;
    if (one(1, .10)) { const g = c.goal; A.cry.komodo(1); A.titan(.4); glow(b, 60, .6); G.banner(`The ${NAME[kind(b)]} King runs`, g.o ? 'Stop him before he feeds' : 'Stop him before he heals'); G.stop(.16); } if (one(2, .22)) { G.shake(1); fx.ring(b.x, b.z, 3.6 * S, C, .5); G.puff(b.x, b.z, 22, { size: 1.5, s: 1.2, v: 2.4 }); if (d < 4.2 * S && !(me.dash > 0)) { const a = atan2(me.pos.x - b.x, me.pos.z - b.z), n = 15 * (1 - .5 * d / (4.2 * S)); me.vx += sin(a) * n; me.vz += cos(a) * n; me.bite = 0; } }
    if (u >= 1) { q.m = q.cu = null; b.state = 'away'; Object.assign(c, { ph: 'run', t: 0, n: 0, lost: 0, need: 5.6 * G.power(), best: 1e9, stk: 0, bl: 0, slow: 0, w0: 0 }); }
  }
  if (q.m === 'call') { const L = 1.2, u = clamp(t / L), r = smooth(.05, .25, u) * (1 - smooth(.82, 1, u)); T.stand = .85 * r; T.gape = r; T.paw = r; T.throat = r; T.look = sin(t * 7) * .35 * r; T.rise = .3 * r; tr = 3; fast = 12; if (one(1, .10)) { A.cry.komodo(1); glow(b, 40, .5); KI.call(b); } if (one(2, .25)) { G.shake(.7); fx.ring(b.x, b.z, 3 * S, C, .5); } if (u >= 1) { q.m = q.cu = null; q.cool = [3.8, 1.1, 2.4, 1.1, 1.4][kind(b)]; q.bt = max(q.bt || 0, q.cool + 1.5); b.sp = max(b.sp || 0, q.cool + 1.5); KI.start(b); } }
  if (q.m === 'stand') { [v, tr, fast] = stand(b, dt, d, q, T, t, one); }
  return [v, sv, tr, fast];
}
const glow = (b, k, t) => { b.body.b.head.getWorldPosition(p9); fx.flash(p9.x, p9.y, p9.z, col(b), k, t); };

/* ---------- 4. the last blow ---------- everything he has left, in a ring that fills. Whoever stands outside it, behind a rock or in a dash is safe, and then he lies there */
export const RING = b => 3.3 * b.size + 2.6;
const shelter = b => { const dx = me.pos.x - b.x, dz = me.pos.z - b.z, d = hyp(dx, dz) || 1; for (let r = 1.2 * b.size; r < d - .3; r += .7) for (const s of near(b.x + dx / d * r, b.z + dz / d * r)) if ((s.r > .5 || s.kind === 'slab') && hyp(s.x - b.x - dx / d * r, s.z - b.z - dz / d * r) < s.r) return 1; return 0; };
function stand(b, dt, d, q, T, t, one) {
  const k = kind(b), S = b.size, C = col(b), R = RING(b), u = clamp(t / LAST), f = sin(b.yaw), g = cos(b.yaw), e = smooth(.9, 1, u); let tr = u < .2 ? 4 : 0;
  if (one(1)) { G.banner('His last blow', 'Get out of the big ring'); A.cry.komodo(1); A.titan(.7); fx.ring(b.x, b.z, R, [1, .18, .05], LAST, { hold: 1 }); eyes(b, 1.6); G.shake(.8); q.x0 = b.x; q.z0 = b.z; b.fade9 !== undefined && (b.fade9 = 1); }
  if (t < LAST) { b.state = 'aim'; b.t = LAST - t; const h = smooth(.05, .34, u) * (1 - e); T.stand = (k === 1 ? 1 : .9) * h; T.gape = .5 + .5 * smooth(.3, .8, u); T.paw = h; T.throat = 1; T.rise = .4 * h; T.lean = -.25 * h; T.shake = .15 + .7 * smooth(.35, 1, u); T.look = sin(t * 11) * .16 * u; T.crouch = 1.3 * e; T.whip = sin(t * 10) * .5 * u; E.fx.sat = min(E.fx.sat, mix(1, .72, smooth(0, .3, u))); G.shake(.06 + .22 * u);
    if ((q.hb = (q.hb || 0) - dt) < 0) { q.hb = mix(.42, .12, u); const a = rnd(6.28), w = R * rnd(.55, 1), x = b.x + sin(a) * w, z = b.z + cos(a) * w, y = height(x, z) + .2; fx.ribbon([0, .3, .6, .85, 1].map(i => V(mix(x, b.x, i * .4), y + 1.1 * S * i * .4 + .5 * sin(i * PI), mix(z, b.z, i * .4))), C, .05, .34, { head: 1, k: .8, up: l => { for (const c of l.pts) { c.x += (b.x - c.x) * .13; c.z += (b.z - c.z) * .13; c.y += (height(b.x, b.z) + 1.1 * S - c.y) * .13; } } }); // strength is drawn in from the whole ring
      if (k === 0) { G.scar?.(x, z, rnd(.7, 1.2), 'crack', a, .8); G.chips?.(x, y, z, 3, { v: 2, up: 3 }); } else if (k === 1) { fx.bolt(V(x, y, z), V(b.x + rnd(-.5, .5), height(b.x, b.z) + 1.4 * S, b.z + rnd(-.5, .5)), C, { life: .18 }); A.zap(.2 + .3 * u); } else if (k === 2) { fx.burst(x, y, z, C, 5, { v: 1, up: 1.6, g: 4, size: .26 }); } else fx.spike(x, z, rnd(.25, .5) + .4 * u, LAST - t + .5, .3, a); }
    if (one(2, LAST * .5)) { A.growl(1); eyes(b, 1.5); } if (one(3, LAST * .8)) { A.charge?.(); glow(b, 110, .5); } return [0, tr, 11]; }
  if (one(9)) { // down
    b.state = 'fight'; const x = b.x + f * .6 * S, z = b.z + g * .6 * S; A.slam(); A.fall(1); A.boom?.(1); G.shake(1.6); G.stop(.22); fx.boom(b.x, b.z, R, C); fx.ring(b.x, b.z, R * 1.1, C, .55); G.scar?.(x, z, 2.2 * S, k === 1 ? 'burn' : k === 2 ? 'venom' : k === 3 ? 'frost' : 'crack', b.yaw, 1); G.puff(b.x, b.z, 34, { size: 2, s: R * .5, v: 2.6 }); G.wreck?.('slam', b, x, z);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + rnd(.3), w = R * (i % 2 ? .82 : .45), X = b.x + sin(a) * w, Z = b.z + cos(a) * w; if (k === 0) { G.scar?.(X, Z, 1.5, 'crack', a, 1); if (i % 2) G.debris?.(X, Z, 1, .8, 1.2); } if (k === 1 && i % 2) fx.sky(X, Z, C, .8); if (k === 2) { fx.burst(X, height(X, Z) + .3, Z, C, 9, { v: 2.4, up: 3, g: 8, size: .3 }); if (i % 2) G.scar?.(X, Z, 1.5, 'venom', a, 1); } if (k === 3) { fx.spike(X, Z, rnd(.8, 1.5), 2.4, .4, a); G.scar?.(X, Z, 1.3, 'frost', a, 1); } } if (k === 1) A.thunder?.(1); if (k === 3) A.shatter?.();
    const inn = d < R + .2 * me.size; if (inn && (me.dash > 0 || me.leap || me.air > .4)) DU.slip(b); else if (inn && shelter(b)) G.say(me.pos, 'SHELTERED', '#7fd8ff', 30, 2); else if (inn && G.pure(.36, b, 16, k === 1 ? 'storm' : k === 2 ? 'venom' : k === 3 ? 'frost' : 0)) { q.hit = 1; me.tumble = me.tumbleT = .9; me.stun = max(me.stun, .7); me.inv = max(me.inv, 1.5); me.bite = 0; }
  }
  T.down = .5; T.crouch = 1.4; T.gape = .3; if (t > LAST + .22) { brain(b).last = 3; b.firm = 0; if (q.hit !== 1) KG.openUp(b, 4.2, 'last', 'HE IS SPENT'); else { b.open = max(b.open, 1.4); if (t > LAST + 1.5) { q.m = q.cu = null; q.cool = .6; } } } return [0, 0, 30]; // all or nothing: he only lies there if it missed you
}
/* he does not die before that blow, but it only holds until it has landed */
export function cap(b, d) { const c = b.cu9; if (!c || c.last > 2 || !b.met9) return d; const lo = b.max * (c.last ? .03 : .115); if (b.hp - d < lo) { d = max(0, b.hp - lo); if (!c.last) hold(b); } return d; }
function hold(b) { const c = brain(b), q = b.du; c.last = 1; if (c.ph) { c.lost = 1e9; return; } if (!q || b.op9 || b.state === 'stun') return; if (q.big) KG.finish(b, q, 0); q.m = q.cu = null; q.cool = 0; }

/* ---------- 2. he breaks off ---------- */
const shy = (x, z) => hyp(x - H.N.x, z - H.N.z) < 15 ? 9 : hyp(x - me.pos.x, z - me.pos.z) < 5 ? 3 : 1;
const food = o => !o.K.man && !o.K.car && !o.K.boss && !o.K.sky && !o.K.nat && !o.K.body && !o.K.gulp && !o.K.hunts && !o.gold && !o.aid9 && o.state !== 'gone' && (o.dead ? o.state === 'dead' && o.meat > .4 : true) && o !== me.eating && o !== G.latch()?.b;
/* where he runs to: an animal he can eat, the ground of his own element, or a place behind rocks, 22 to 45 m away. Nothing there: he stays and fights */
function plan(b) {
  const c = brain(b), el = AF.of(b), N = H.N, S = b.size; if (!c.road) RO.fresh(); c.road = 1; from = RO.field(from, b.x, b.z, shy); const toMe = atan2(me.pos.x - b.x, me.pos.z - b.z); let best = null, bs = -1e9;
  const rate = (x, z, s, o, k) => { const w = hyp(x - b.x, z - b.z); if (w < 21 || w > 60 || hyp(x - N.x, z - N.z) < 18) return; const r = RO.reach(from, x, z); if (r === null || r > 80) return; s -= abs(w - 31) * .13 + max(0, w - 45, 25 - w) * 1.2 + max(0, r - w) * .10 + 2.4 * cos(turn(toMe, atan2(x - b.x, z - b.z))); if (s > bs) { bs = s; best = { x, z, o, k, fx: x, fz: z }; } };
  for (const o of G.beasts) if (food(o)) rate(o.x, o.z, 5 + (o.mut === el || o.el9 === el ? 1.5 : 0) + (o.dead ? .5 : 0), o, 'food');
  for (const q of G.sites || []) if (q.f === el) for (let i = 0; i < 8; i++) { const a = i * .785, x = q.x + sin(a) * q.r * .7, z = q.z + cos(a) * q.r * .7; if (wet(x, z) < -.3 && clear(x, z, 1.4)) rate(x, z, 4.5, null, 'home'); }
  let n = 0; for (const t of things(b.x, b.z, 44)) { if (!t.o || t.k === 'palm' || t.k === 'tree' || t.o.r < .85 || n > 60) continue; const a = atan2(t.x - me.pos.x, t.z - me.pos.z), w = t.o.r + .95 * S, x = t.x + sin(a) * w, z = t.z + cos(a) * w; if (hyp(x - b.x, z - b.z) < 21 || wet(x, z) > -.3 || slope(x, z) > .5 || !clear(x, z, .6 * S)) continue; n++; rate(x, z, 2.4 + min(1.2, t.o.r * .5), null, 'rock'); }
  for (let i = 0; i < 40; i++) { const a = rnd(6.28), w = rnd(24, 42), x = b.x + sin(a) * w, z = b.z + cos(a) * w; if (wet(x, z) < -.4 && slope(x, z) < .45 && clear(x, z, 1.5) && walkable(x, z)) rate(x, z, tall(x, z), null, 'grass'); }
  c.goal = best; if (best) way = RO.field(way, best.x, best.z, shy); return best;
}
/* a pose of our own while duel.js does not draw him */
const KEYS = ['bite', 'gape', 'side', 'over', 'rise', 'stand', 'whip', 'curve', 'crouch', 'back', 'down', 'look', 'shake', 'paw', 'spin', 'throat', 'hop', 'flip', 'lean'], T0 = {}, blank = () => { for (const k of KEYS) T0[k] = 0; return T0; }, follow = (b, fast, dt) => { const P = b.du?.P; if (P) for (const k of KEYS) P[k] = ease(P[k] || 0, T0[k], k === 'gape' ? fast * 1.4 : fast, dt); };
const open = (b, x, z) => { const w = hyp(x - b.x, z - b.z), n = Math.ceil(w / 1.5); for (let i = 1; i <= n; i++) { const X = mix(b.x, x, i / n), Z = mix(b.z, z, i / n); if (wet(X, Z) > -.1 || !clear(X, Z, i === n ? .1 : .9) || slope(X, Z) > .75) return 0; } return 1; };
/* strength goes from the meal into him, a thread of light at a time */
function thread(b, x, y, z) { const S = b.size, C = col(b), a = rnd(6.28), w = .5 * S, X = x + sin(a) * w, Z = z + cos(a) * w, tx = b.x, ty = height(b.x, b.z) + .62 * S, tz = b.z; fx.ribbon([0, .25, .5, .75, 1].map(i => V(mix(X, tx, i * .5) + .3 * sin(i * 6 + a), mix(y, ty, i * .5) + .55 * S * sin(i * 2.2), mix(Z, tz, i * .5) + .3 * cos(i * 6 + a))), C, .045 * S, .55, { head: 1, k: .9, up: l => { for (const c of l.pts) { c.x += (tx - c.x) * .09; c.y += (ty - c.y) * .09; c.z += (tz - c.z) * .09; } } }); }
const bar = on => document.getElementById('boss')?.classList.toggle('fed', !!on);
/* his skin glows while he feeds, and goes back to what it was */
function shineUp(b, k) { const u = b.body.u, c = b.cu9; if (!u.glow) return; if (c.g0 === undefined) { if (!k) return; c.g0 = u.glow.value.w; c.g2 = u.glow2?.value.w; } u.glow.value.w = max(.01, c.g0) * (1 + 1.6 * k) + .55 * k; if (u.glow2) u.glow2.value.w = max(.01, c.g2) * (1 + k) + .3 * k; if (!k) { u.glow.value.w = c.g0; if (u.glow2) u.glow2.value.w = c.g2; c.g0 = undefined; } }
const leave = (b, brk) => { const c = b.cu9; c.ph = null; c.brk = brk; shineUp(b, 0); bar(0); };
/* enough: you got him */
function broken(b) { const c = b.cu9; leave(b, 2); b.firm = 0; KG.openUp(b, 3, 'meal', 'CAUGHT HIM'); G.banner('You stopped his healing', 'He is open. Bite now'); G.stop(.3); G.shake(.8); const C = col(b); fx.boom(b.x, b.z, 2.4 * b.size, C); }
export const EAT = 5, HEAL = .18, PATIENCE = 38;
/* anger() asks this: a bite does not end his plan */
export const deaf = b => !!b.cu9?.ph && b.state === 'away';
/* the names, the map and the arrows ask this: he hides, and only your nose finds him */
export const hid = b => !!b.aid9 || b.cu9 && (b.cu9.ph === 'hide' || b.cu9.ph === 'wait' || b.cu9.ph === 'mirror') && !(me.scent > 0);
export const busy = b => { const c = b?.cu9, q = b?.du; return !!c && (!!c.ph || !!q && q.cu && q.cu === q.m || KI.busy(b) || KI.doing()?.t < 9); }; // no ordinary spells while he runs, thinks, or while his help has just come
export function away(b, dt, d) {
  const c = brain(b), q = b.du ||= {}, S = b.size, C = col(b), k = kind(b), T = blank(), g = c.goal, now = G.time(), t = c.t += dt; let v = 0, fast = 10, want = b.yaw, tr = 5; b.t = 9; b.rise = 0; b.open = 0; b.firm = max(b.firm || 0, now + .6); b.thaw9 = max(b.thaw9 || 0, now + .3); c.slow = max(0, c.slow - dt); const old = b.yaw;
  if (c.ph === 'mirror') { KI.away(b, dt, d, T); b.speed = 0; follow(b, 12, dt); return; }
  if (!g) { leave(b, 3); b.state = 'fight'; return; }
  if (c.ph === 'run') { // head low, blood on the ground, and now and then a look back at you
    const o = g.o; if (o && (o.state === 'gone' || o.dead && o.meat < .2)) g.o = null; const alive = g.o && !o.dead; if (g.o) { g.x = o.x; g.z = o.z; if (hyp(g.fx - o.x, g.fz - o.z) > 5 && c.t - c.w0 > .8) { c.w0 = c.t; g.fx = o.x; g.fz = o.z; way = RO.field(way, o.x, o.z, shy); c.best = 1e9; } }
    const w = hyp(g.x - b.x, g.z - b.z); if (alive) { o.alarm = 0; if (w < 9) { o.state = 'stun'; o.t = max(o.t, 1.2); o.speed = 0; } else if (o.state !== 'graze' && o.state !== 'stun') { o.state = 'graze'; o.t = 2; } } // it is too frightened to run
    if ((c.n -= dt) < 0) { c.n = .22; const p = w < 9 && open(b, g.x, g.z) ? null : RO.next(way, b.x, b.z); c.px = p ? p[0] : g.x; c.pz = p ? p[1] : g.z; const r = RO.reach(way, b.x, b.z) ?? w; if (r < c.best - .6) { c.best = r; c.stk = 0; } else c.stk += .22; }
    want = atan2(c.px - b.x, c.pz - b.z); if (c.stk > 1.1) want += sin(now * 2.2) * 1.3; v = clamp(1.98 * (me.pace || 3.4), 5.4, 7.6) * (c.slow > 0 ? .55 : 1) * smooth(0, .35, t) * (abs(turn(b.yaw, want)) > 1.2 ? .45 : 1); tr = 6;
    const a = atan2(me.pos.x - b.x, me.pos.z - b.z), lk = sin(now * 2.6) > .55 && d < 26 ? clamp(turn(b.yaw, a), -1.2, 1.2) : 0; T.look = lk; T.side = lk * .35; T.down = .16; T.crouch = .35; T.gape = .25 + .2 * sin(now * 5); T.whip = sin(now * 9) * .3; T.curve = sin(now * 4.6) * .12;
    if ((c.bl -= b.speed * dt) < 0) { c.bl = rnd(1.1, 1.7); G.spill?.(b.x + rnd(-.3, .3), b.z + rnd(-.3, .3), rnd(.16, .34) * S, .95); } if (rnd() < dt * 20) G.puff(b.x, b.z, 1, { size: 1.3 });
    const at = (g.o ? 1.05 * S + o.K.r * o.size : 1.1); if (w < at + .9 && alive) { c.ph = 'kill'; c.t = 0; c.hit = 0; A.cry.komodo(.6); } else if (w < at) feast(b); else if (c.stk > 3 || t > 13) { g.o = null; g.x = b.x; g.z = b.z; feast(b); }
  } else if (c.ph === 'kill') { const o = g.o, u = clamp(t / .5); want = atan2(o.x - b.x, o.z - b.z); tr = 9; fast = 20; T.hop = sin(min(1, u * 1.3) * PI) * .2; T.bite = u < .35 ? -.8 : 1.3; T.gape = u < .6 ? 1 : .1; T.crouch = .8; T.shake = u > .6 ? 1 : 0; v = u < .6 ? 5 : 0; if (u > .55 && !c.hit) { c.hit = 1; if (!o.dead && o.state !== 'gone') { o.die(false); o.t = 60; } A.bite(); A.tear?.(1); G.shake(.5); fx.burst(o.x, height(o.x, o.z) + .5, o.z, [.8, .1, .06], 26, { v: 3, up: 2, g: 8, size: .16 }); G.spill?.(o.x, o.z, .8 * S, 1, 1); } if (u >= 1) feast(b); }
  else if (c.ph === 'eat') {
    const o = g.o, u = clamp(t / EAT), gone = o && (o.state === 'gone' || o.meat <= .02); if (gone) g.o = null; if (g.o) { want = atan2(o.x - b.x, o.z - b.z); const w = hyp(o.x - b.x, o.z - b.z), r = .98 * S + .6 * o.K.r * o.size; v = clamp((w - r) * 3, -2, 2); o.meat = max(.12, o.meat - dt * .09); o.t = max(o.t, 20); const z = (t % 1.25) / 1.25, rip = z > .55 && z < .9 ? sin((z - .55) / .35 * PI) : 0; T.down = .62 - .3 * rip; T.bite = .75; T.gape = z < .5 ? .5 + .5 * sin(z * 24) : .1; T.side = .6 * rip * (t % 2.5 > 1.25 ? 1 : -1); T.shake = rip; T.crouch = .8; T.back = .6 * rip; T.whip = sin(now * 2.2) * .4; if (z < (c.z || 0)) { A.tear?.(.7); fx.burst(o.x, height(o.x, o.z) + .35, o.z, [.75, .12, .07], 8, { v: 1.8, up: 1.8, g: 8, size: .12 }); } c.z = z; }
    else { const l = sin(now * 6.2); tr = 0; T.crouch = 1.5; T.down = .12; T.side = 1.25; T.look = 1.1; T.curve = .8; T.bite = .35 + .25 * l; T.gape = .22 + .16 * l; T.throat = .5; T.whip = .4 + .1 * sin(now * 2); } // he licks the wounds on his flank
    b.hp = min(b.max, b.hp + b.max * HEAL * dt / EAT * (c.slow > 0 ? .4 : 1)); shineUp(b, smooth(0, .15, u) * (.75 + .25 * sin(now * 6))); if ((c.f = (c.f || 0) - dt) < 0) { c.f = .11; const x = g.o ? o.x : b.x + sin(now * 3) * 2 * S, z = g.o ? o.z : b.z + cos(now * 3) * 2 * S; thread(b, x, height(x, z) + .3, z); } if ((c.r = (c.r || 0) - dt) < 0) { c.r = 1.05; fx.ring(b.x, b.z, 2.3 * S, C, .7); glow(b, 46, .6); A.mend?.(clamp(1.6 - d / 30) * 1.6); if (k === 1) fx.sky(b.x + rnd(-1.5, 1.5), b.z + rnd(-1.5, 1.5), C, .55); if (k === 2) G.scar?.(b.x + rnd(-1.5, 1.5) * S, b.z + rnd(-1.5, 1.5) * S, 1.2, 'venom', rnd(6.28), .9); if (k === 3) for (let i = 0; i < 3; i++) { const a = rnd(6.28); fx.spike(b.x + sin(a) * 1.7 * S, b.z + cos(a) * 1.7 * S, rnd(.4, .8), 1.8, .3, a); } if (k === 0) { G.chips?.(b.x, height(b.x, b.z) + .3, b.z, 8, { v: 2.4, up: 3, r: S }); G.scar?.(b.x + rnd(-1, 1) * S, b.z + rnd(-1, 1) * S, 1.1, 'crack', rnd(6.28), .7); } }
    if (t > EAT || b.hp >= b.max * .98) { leave(b, 3); A.cry.komodo(.9); if (d < 17) { b.state = 'fight'; q.cool = .5; q.bt = max(q.bt || 0, 1.4); eyes(b, 1.4); } else { den(b); G.banner('He hides and waits', 'Look for his eyes, or smell him out'); } }
  } else if (c.ph === 'hide') { // low and slow to a place where you will not see him
    const w = hyp(g.x - b.x, g.z - b.z); if ((c.n -= dt) < 0) { c.n = .3; const p = open(b, g.x, g.z) ? null : RO.next(way, b.x, b.z); c.px = p ? p[0] : g.x; c.pz = p ? p[1] : g.z; } want = atan2(c.px - b.x, c.pz - b.z); v = min(4.2, 1.5 + w); T.crouch = 1; T.down = .2; T.throat = .3; if ((c.bl -= b.speed * dt) < 0) { c.bl = 1.9; G.spill?.(b.x, b.z, rnd(.12, .22) * S, .8); } if (w < .9 || t > 8) { c.ph = 'wait'; c.t = 0; c.f = 1; c.r = 2.5; } if (d < 7 && G.playing() && !(me.ghost > 0)) spring(b); fast = 8;
  } else if (c.ph === 'wait') { // two eyes, a breath, a tail that moves in the grass
    const a = atan2(me.pos.x - b.x, me.pos.z - b.z), tw = max(0, sin(now * 1.35)) ** 6; want = a; tr = d < 30 ? 1.2 : 0; T.crouch = 1.75; T.down = .26; T.back = .5; T.whip = .8 * tw * sin(now * 11); T.throat = .5 + .4 * sin(now * 2); T.look = clamp(turn(b.yaw, a), -1, 1) * .6; fast = 5; if (b.fade9 !== undefined || k === 3) b.fade9 = ease(b.fade9 ?? 1, .42, 2, dt); if (d < 46) { if ((c.f -= dt) < 0) { c.f = rnd(.7, 1.3); for (const e of b.body.eyes || []) { e.getWorldPosition(p9); fx.spark(p9.x, p9.y, p9.z, C, { v: .01, up: .02, size: .42, life: 1.3, k: 5 }); } } if (tw > .5 && rnd() < dt * 26) { const x = b.x - sin(b.yaw) * 1.5 * S + rnd(-.5, .5), z = b.z - cos(b.yaw) * 1.5 * S + rnd(-.5, .5); G.chips?.(x, height(x, z) + .5, z, 1, { v: 1.4, up: 1.6, size: .05 }); G.puff(x, z, 1, { size: .7 }); } if ((c.r -= dt) < 0) { c.r = rnd(3, 4.2); A.growl(.55 * clamp(1.45 - d / 34)); const h = b.body.b.head.getWorldPosition(p9); DS.breath(h, b.yaw, .35, 1.1, 1, [.8, .8, .78], 1, 5); } }
    if (d < 8.6 && G.playing() && !(me.ghost > 0) && !Q.on()) spring(b); else if (t > PATIENCE || d > 75) { leave(b, 3); shown(b); b.state = 'fight'; A.cry.komodo(1); eyes(b, 1.4); }
  }
  if (b.state !== 'away') return; b.yaw += clamp(turn(b.yaw, want), -1, 1) * dt * tr; b.speed = ease(b.speed, v, v > b.speed ? 6 : 10, dt); b.gait = b.speed; q.sv = 0; b.curve = ease(b.curve || 0, clamp(turn(old, b.yaw) / max(dt, .001) * .16, -.45, .45), 6, dt); follow(b, fast, dt); if (c.lost > c.need && (c.ph === 'run' || c.ph === 'kill' || c.ph === 'eat')) broken(b);
}
const shown = b => { if (b.fade9 !== undefined) b.fade9 = 1; };
function feast(b) { const c = b.cu9; c.ph = 'eat'; c.t = 0; c.f = c.r = 0; c.z = 0; bar(1); eyes(b); G.puff(b.x, b.z, 8, { size: 1.2 }); G.tip('meal', 'He is healing', 'Keep biting him and it stops'); if (!c.goal.o) A.pant?.(0); }
/* tall grass or the far side of a rock, a few steps from the meal and out of your sight */
function den(b) {
  const c = b.cu9; from = RO.field(from, b.x, b.z, shy); let best = null, bs = -9; for (let i = 0; i < 70; i++) { const a = rnd(6.28), r = rnd(4, 16), x = b.x + sin(a) * r, z = b.z + cos(a) * r, dm = hyp(x - me.pos.x, z - me.pos.z); if (dm < 9 || wet(x, z) > -.3 || slope(x, z) > .5 || !clear(x, z, .55 * b.size)) continue; const w = RO.reach(from, x, z); if (w === null || w > 26) continue; let s = 1.5 * tall(x, z) - .02 * r - .012 * dm, m = atan2(me.pos.x - x, me.pos.z - z); for (const o of near(x, z)) if (o.r > .7 && hyp(o.x - x, o.z - z) < o.r + 1.3 * b.size && abs(turn(m, atan2(o.x - x, o.z - z))) < .7) { s += 1.1; break; } if (s > bs) { bs = s; best = { x, z }; } }
  best ||= { x: b.x, z: b.z }; way = RO.field(way, best.x, best.z, shy); Object.assign(c, { goal: { ...best, o: null }, ph: 'hide', t: 0, n: 0, bl: 0 }); b.state = 'away';
}
/* you came close enough: a growl, the eyes, and he jumps */
function spring(b) { const q = b.du; leave(b, 3); shown(b); b.state = 'fight'; A.cry.komodo(.9); eyes(b, 1.8); G.puff(b.x, b.z, 12, { size: 1.3 }); G.shake(.4); DU.go(b, 'pounce'); q.k = 1.12; b.t = DU.MOVE.pounce.w * q.k; }
/* every hit on him, after kings.js has had its say */
export function hurt(b, d, o) {
  const c = brain(b), now = G.time(); if (!o.magic && !o.dot && !o.far) { if (b.op9 || b.open > .15 || b.state === 'stun') { if (now - mem.chT < 1.15) mem.chT = now; } /* biting when he is open is what you should do: it does not count, and it does not clear what you did before */ else if (now - mem.chT > .12) { mem.chain = now - mem.chT < 1.15 ? mem.chain + 1 : 1; mem.chT = now; if (mem.chain === 5) G.say(b, 'BRACED, WAIT', '#ffb27a', 26, 2.2 * b.size); if (mem.chain > 4) d *= .6; } /* the fifth bite without a pause meets a hard neck */ } else if (o.far) mem.far = min(8, mem.far + .7);
  if (!c.ph) return b.op9k === 'last' && b.op9 ? d * 1.15 : d; if (o.dot) return d;
  if (c.ph === 'mirror') return KI.found(b, d); if (c.ph === 'hide' || c.ph === 'wait') { leave(b, 3); shown(b); b.firm = 0; KG.openUp(b, 1.9, 'found', 'FOUND HIM'); G.event('ambush'); return d * 1.6; }
  d *= 1.25; if (c.ph !== 'run' || c.t > 1.2) { c.lost += d; c.slow = .4; } /* nobody stops him while he throws himself round */ c.stk = max(0, c.stk - .4); if (b.du) { b.du.jolt = 1; b.du.hurtS = rnd() < .5 ? 1 : -1; } return d;
}

/* ---------- 5. an adult that got away ---------- it runs when it is nearly dead, and it bleeds. Once it is out of sight it is gone, and one day it is back */
export function flee(b, dt, d) {
  if (b.flee9 === undefined) { b.flee9 = 0; b.drip9 = 0; G.say(b, 'IT RUNS', '#ffd66b', 26, 2 * b.size); A.cry.komodo(.5); } b.flee9 += dt; if ((b.drip9 -= b.speed * dt) < 0) { b.drip9 = rnd(1.4, 2.2); G.spill?.(b.x + rnd(-.2, .2), b.z + rnd(-.2, .2), rnd(.14, .28) * b.size, .9); } if (b.flee9 > 4 && d > 38 || b.flee9 > 15 && d > 24) { escape(b); return -1; } b.t = 1; return clamp(1.95 * (me.pace || 3), 4.6, 7) * (b.flee9 > 6 ? .8 : 1);
}
function escape(b) { if (!me.grud9 && b.breed && !b.again9) { me.grud9 = { breed: b.breed, size: +b.size.toFixed(2), mut: b.mut || '', t: Math.round(me.t + rnd(100, 170)) }; G.tip('grudge', 'It got away hurt', 'It will remember you'); } b.drop(); }
/* for pace.js: may it come now, by its own rules. Where. And there it is */
export const may = () => G.act9() > 1 && !!me.grud9?.breed && !me.lab && me.t > me.grud9.t && !G.beasts.some(b => live(b) && (b.kind === 'king' || b.kind === 'rival' || b.K.boss || b.role === 'mutant' || b.K.car) && dist(b) < 70);
export function place(r0 = 34, r1 = 52) { from = RO.field(from, me.pos.x, me.pos.z); for (let i = 0; i < 300; i++) { const a = rnd(6.28), r = rnd(r0, r1), x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (wet(x, z) > -.4 || slope(x, z) > .5 || !clear(x, z, 1.2) || hyp(x - H.N.x, z - H.N.z) < 16) continue; const w = RO.reach(from, x, z); if (w !== null && w < r * 1.8) return [x, z]; } return null; }
export function arrive(x, z, g = me.grud9) {
  const id = g?.breed || 'plain', b = G.make('rival', x, z, { ...opts(id), ...(g?.size ? { size: g.size } : {}), ...(g?.mut ? { mut: g.mut } : {}) }); b.again9 = g?.breed ? g : 1; b.angry = 1; b.max *= 1.15; b.hp = b.max; b.yaw = atan2(me.pos.x - x, me.pos.z - z); const u = b.body.u; if (u.glow2) u.glow2.value.set(1, .10, .04, max(.5, u.glow2.value.w)); if (u.glow) u.glow.value.w ||= .01; me.grud9 = { done: 1 }; A.cry.komodo(1); return b;
}
export const SAY = ['It remembers you', 'The adult that got away is back'];
/* the same as one entry for the list of visitors in pace.js: PA.guest(CU.visitor) */
export const visitor = { rank: 1, may, place, arrive: q => arrive(q.x ?? q[0], q.z ?? q[1]), here: () => G.beasts.some(b => b.again9 && live(b) && dist(b) < 60), word: () => SAY };
/* for the lab: the five Kings by name, and everything he can think of, right now */
export const lab = (king, ahead) => [...NAME.map((n, k) => [n + ' King', () => { king(k); }]), ['He runs', () => { const b = king(); now9(b, { at: .99, brk: 0 }, .44); }], ['He calls', () => { const b = king(); KI.clear(); now9(b, { calls: 0, call: [.99, .99] }, .7); }], ['Last blow', () => { const b = king(); now9(b, { last: 0 }, .13); hold(b); }], ['The one you let go', () => { me.grud9 = { breed: 'scar', size: 1.4, mut: '', t: 0 }; const [x, z] = ahead(); G.alarm(...SAY, 5, () => arrive(x, z), [x, z]); }]];
const now9 = (b, o, hp) => { b.anger(); DU.ready(b, G.power(), 0); b.met9 = 1; b.half9 = 2; b.hp = b.max * hp; const c = Object.assign(brain(b), { ph: null, cd: 3 }, o); if (b.du) b.du.m = b.du.cu = null; b.op9 = b.open = 0; if (b.state === 'away' || b.state === 'stun') b.state = 'fight'; return c; };

/* ---------- once per step, from kings.js ---------- */
export function tick(dt, king) {
  const b = live(king) ? king : null; if (b !== K) { K = b; forget(); bar(0); } KI.tick(dt, b); if (!b) return; const c = brain(b), q = b.du; if (!q) return; if (c.eye > 0) { c.eye -= dt; lamps(b, c.ek * min(1, .4 + c.eye * 5), max(.05, dt * 1.6)); }
  if (b.met9 && !c.ph) { read(b, dt); c.cd -= dt; } if (c.ph && b.state === 'fight') b.state = 'away'; // a stun or ice on the way does not make him forget where he wanted to go
  if (!c.road && b.half9) { c.road = 1; RO.fresh(); from = RO.field(from, b.x, b.z, shy); } // the first look over the island takes a moment, so it happens while he rages
  if (!c.last && b.hp < b.max * .118 && b.met9) hold(b); if (c.trap) { const M = DU.MOVE.pounce; if (q.m !== 'pounce') c.trap = 0; else if (q.t > M.w * q.k + M.a + .03) { c.trap = 0; q.lead9 = 0; if (q.hit !== 1) { q.late = .55; b.open = max(b.open, 1.9); fooled(b); } } }
}
export const fell = b => { if (b.cu9) { b.cu9.ph = null; shineUp(b, 0); } bar(0); KI.clear(1); };
export function clear9() { K = null; forget(); KI.clear(); if (typeof document !== 'undefined') bar(0); }
export const info = b => ({ ...b?.cu9, mem: { ...mem, dodge: mem.dodge.length } });
