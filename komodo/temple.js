// Sealed temples: old stone houses, older than the hunters. Two on the first island, three on every later one.
// Each one is shut by a lock you can read off the stones: blood for the altar, four fires at once, or three seal stones. Then the door goes down and whoever slept behind it comes out. It carries what lay in there.
// me.temp9 is plain data and saved with the life. The stone is in places.js, the guardian is a champion (champs.js).
import * as A from './sound.js';
import * as BE from './beam.js';
import * as CH from './champs.js';
import * as DS from './dust.js';
import * as FL from './flame.js';
import * as PL from './places.js';
import * as RL from './relics.js';
import * as SP from './shop.js';
import { FAM } from './gear.js';
import { V, addSolid, clamp, dropSolid, height, rnd, trod } from './island.js';
const { sin, cos, min, max, PI, hypot: hyp, atan2 } = Math, M = PL.M, pick = l => l[rnd(l.length) | 0], mixed = l => l.map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
let G, me, fx, X; export const init = (g, x) => { G = g; me = g.me; fx = g.fx; X = x; }, fresh = () => ({ temp9: null });
/* [name, what the stones say, element of its light, the one who sleeps in there] */
const LOCK = {
  blood: ['Temple of teeth', 'The altar is thirsty. Kill beside it', 'ember', 'The Red Warden'],
  fire: ['Temple of embers', 'Four cold bowls. Walk up to them all before the first goes out', 'storm', 'The Sleepless'],
  stone: ['Temple of silence', 'Three stones hold the door. Break them', 'frost', 'The Pale Warden'],
  hunt: ['Temple of the pack', 'Its guards still walk around it', 'spirit', 'The Last Shepherd'] };
const need = () => 4 + min(3, me.world), BOWL = 26, WALL = ['Carved on the wall: a dragon on a throne, and no face', 'Carved on the wall: every king of this sea, all kneeling', 'Carved on the wall: an island with no sun over it', 'Carved on the wall: a small dragon walking towards a large one'];
const at = (t, x, z) => [t.x + sin(t.yaw) * z * M + cos(t.yaw) * x * M, t.z + cos(t.yaw) * z * M - sin(t.yaw) * x * M], altar = t => at(t, 0, 2.05), far = t => hyp(t.x - me.pos.x, t.z - me.pos.z), top = t => { const [x, z] = altar(t); return V(x, height(x, z) + .5, z); };

/* ---------- what stands there ---------- */
const run = {}; let solids = []; const R = i => run[i] ||= { up: 0, open: 0, seals: [], hit: 0, say: 0 };
const rays = t => t.kind === 'fire' ? [[-2.5, 1.4], [2.5, 1.4], [-2.1, 3.9], [2.1, 3.9]] : t.kind === 'stone' ? [[-2.3, 1.9], [2.3, 1.9], [0, 4.1]] : [];
function settle(t) { SP.open(t.x, t.z, 6.6); const [ax, az] = altar(t), [bx, bz] = at(t, 0, 3); SP.open(ax, az, 7); SP.open(bx, bz, 8.5); trod(t.x, t.z, 5.2); trod(ax, az, 3.4); for (const [x, z, r] of [[-.45, -.42, 2.1], [.45, -.42, 2.1], [-.45, .42, 2.1], [.45, .42, 2.1], [0, 1.02, 1.5]]) solids.push(addSolid(...at(t, x, z), r, 'cliff')); rays(t).forEach(([x, z], i) => { const [px, pz] = at(t, x, z), o = addSolid(px, pz, t.kind === 'fire' ? .5 : .45, 'cliff'); solids.push(o); (R(t.i).sol ||= [])[i] = o; }); t.set = 1; }
function build(t) {
  const r = R(t.i), el = LOCK[t.kind][2]; r.m = PL.shrine(t.kind, el); const g = r.m.g; g.position.set(t.x, height(t.x, t.z) - .12, t.z); g.rotation.y = t.yaw; /* it stands level: it sinks to the lowest ground under its foot */ { let y = 99; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1.4]]) y = min(y, height(...at(t, x, z))); g.position.y = max(y - .1, height(t.x, t.z) - 1.1); const [ax, az] = altar(t); r.m.altar.position.y = (height(ax, az) - .03 - g.position.y) / M; } G.E.scene.add(g); r.open = t.s === 'seal' ? 0 : 1; r.m.door.position.y = .42 - .50 * r.open;
  r.seals = rays(t).map(([x, z], i) => { if (t.kind === 'stone' && t.b >> i & 1) return null; const [px, pz] = at(t, x, z), q = PL.piece(t.kind === 'fire' ? 'bowl' : 'seal', el, px, pz, t.kind === 'fire' ? 1.15 : 1.05, t.yaw + (t.kind === 'fire' ? 0 : atan2(-x, 2 - z))); q.hp = 2; q.lit = t.s !== 'seal' && t.kind === 'fire' ? 1 : 0; G.E.scene.add(q.m); return q; });
}
function raze(i) { const r = run[i]; if (!r?.m) return; G.E.scene.remove(r.m.g); PL.drop(r.m.g); for (const q of r.seals) if (q) { G.E.scene.remove(q.m); PL.drop(q.m); } r.seals = []; r.m = null; }
export function clearAll() { for (const i in run) { raze(i); delete run[i]; } for (const s of solids) dropSolid(s); solids = []; }
const list = () => me.temp9?.w === me.world ? me.temp9.l : [];
function found() { if (me.temp9 && me.temp9.w !== me.world) { clearAll(); me.temp9 = null; } if (me.temp9 || !PL.ready() || G.act9() < 3 || !X.calm()) return; const l = [], n = me.world > 1 ? 3 : 2, kinds = mixed(Object.keys(LOCK)); for (let i = 0; i < n; i++) { const q = SP.ground(8.2, i ? 45 : 36, i ? 150 : 80, [...X.taken(), ...l]); if (!q) continue; l.push({ i: l.length, x: q[0], z: q[1], yaw: atan2(me.pos.x - q[0], me.pos.z - q[1]), kind: kinds[i], s: 'seal', n: 0, b: 0, t: 0, seen: 0 }); } me.temp9 = { w: me.world, l }; }

/* ---------- the locks ---------- */
function unlock(t) { if (t.s !== 'seal') return; t.s = 'door'; t.t = 2.6; const el = LOCK[t.kind][2], c = FAM[el].c, [x, z] = altar(t); BE.beam(x, z, { c1: c, c2: BE.GOLD, r: 1, h: 46, life: 1.6, ring: 10, cracks: 7, cool: 6, stones: 10, dust: 1 }); A.gong([0, 3, 7, 12], .26); A.boom(.8); A.slab(1); G.shake(1); G.event('temple'); G.banner('The seal is broken', 'Something behind the door is awake', 1); }
function lift(t, dt) { const r = R(t.i), was = r.open, to = t.s === 'seal' ? 0 : 1; if (was === to) return; r.open = clamp(was + dt / 2.2 * (to ? 1 : -1)); r.m.door.position.y = .42 - .50 * r.open + (r.open < 1 ? .003 * sin(r.open * 160) : 0); G.shake(.12); if (rnd() < dt * 26) { const [x, z] = at(t, rnd(-.2, .2), .9); G.puff(x, z, 2, { size: 1, s: .5, v: .8 }); } if (rnd() < dt * 9) A.play('rock', .4, .7); }
function wake(t) {
  const f = min(5, me.form), [x, z] = at(t, 0, 1.95), T = mixed(CH.TRICKS), m = [T[0], T.find(k => k !== T[0] && !(T[0] === 'ward' && k === 'split') && !(T[0] === 'split' && k === 'ward'))]; if (f < 2) m.pop(); const b = CH.champion({ at: [x, z], tricks: m, title: LOCK[t.kind][3], hard: 1.3 + .08 * me.world, mute: 1 }); if (!b) return; b.temple9 = t.i + 1; b.yaw = t.yaw; const c = FAM[LOCK[t.kind][2]].c;
  b.stone9 = 1; b.body.u.tint?.value.setRGB?.(.40, .40, .43); b.body.u.glow2.value.set(...c, 1.7); t.s = 'fight'; G.alarm(b.title, CH.line(b), 4); A.real('guardian', 1.1, () => A.howl(1)); G.puff(x, z, 30, { size: 2.2, s: 2, v: 3 }); DS.chips(x, height(x, z) + 1, z, 30, { v: 6, up: 6, size: .16, r: 1, c: [.20, .19, .17] }); G.shake(1.2);
}
const swing = () => me.dash > 0 || me.leap || me.whip > 0 || me.bite > 0;
function locked(t, dt, time) {
  const r = R(t.i), p = me.pos, S = me.size, el = LOCK[t.kind][2], c = FAM[el].c; if (t.kind === 'blood' || t.kind === 'hunt') r.m.glow.value.w += (.7 + 2.0 * t.n / (t.kind === 'hunt' ? 1 : need()) - r.m.glow.value.w) * min(1, dt * 3);
  if (t.kind === 'hunt' && far(t) < 26 && !t.pack && X.calm()) { const [x, z] = at(t, 0, 3.2), n = CH.raptors(min(5, 3 + (me.form > 3) + (me.world > 1)), 1, [x, z]); if (n) { t.pack = 1; r.pack = G.beasts.filter(b => b.kin9 === 'raptor' && !b.dead && hyp(b.x - x, b.z - z) < 7); for (const b of r.pack) { b.temple9 = -1 - t.i; b.body.u.glow2.value.set(...c, 1); b.body.u.tint?.value.setRGB?.(.5, .52, .55); } G.banner('They still guard it', 'Kill the pack', 1); } }
  if (t.kind === 'hunt' && t.pack) { if (!r.pack) { t.pack = 0; return; } const l = r.pack.filter(b => !b.dead && b.state !== 'gone'), dead = r.pack.some(b => b.dead); r.pack = l.length || dead ? r.pack : null; if (!l.length) { if (dead) { t.n = 1; unlock(t); } else t.pack = 0; } }
  if (t.kind === 'fire') { let on = 0; for (const q of r.seals) { const d = hyp(q.x - p.x, q.z - p.z); if (!q.lit && d < 1.5 + .5 * S && G.playing()) { q.lit = 1; q.f9 = 0; if (!t.t) t.t = BOWL + 2 * me.world; A.gong([on * 2 + 2], .2); A.boom?.(.3); fx.flash(q.x, height(q.x, q.z) + 1.6, q.z, c, 70, .4); fx.burst(q.x, height(q.x, q.z) + 1.4, q.z, c, 40, { v: 2.4, up: 4, g: 1, size: .26, life: .9 }); G.rest(20); } on += q.lit; }
    t.n = on; if (on === 4) { t.t = 0; unlock(t); } else if (t.t > 0 && (t.t -= dt) <= 0) { t.t = 0; for (const q of r.seals) q.lit = 0; A.hiss(.6, .8, 900); G.side('The fires went out. Try again', FAM[el].css); } }
  if (t.kind === 'stone') { r.hit -= dt; const sw = swing(); if (!sw) r.was = 0; r.seals.forEach((q, i) => { if (!q) return; q.m.rotation.z = q.k > 0 ? sin(q.k * 40) * .05 * q.k : 0; q.k = max(0, (q.k || 0) - dt * 2); if (hyp(q.x - p.x, q.z - p.z) > 1.35 + .75 * S || !sw || r.was || r.hit > 0 || !G.playing()) return; r.was = 1; r.hit = .3; q.k = 1; q.hp--; const y = height(q.x, q.z); DS.chips(q.x, y + 1, q.z, q.hp ? 14 : 40, { v: 5, up: 5, size: .15, r: .4, c: [.22, .21, .19] }); G.stop(.06); G.shake(.5); A.crack?.(1); A.play('rock', .7, q.hp ? 1.2 : .8); if (q.hp > 0) return;
    G.E.scene.remove(q.m); PL.drop(q.m); r.seals[i] = null; if (r.sol?.[i]) dropSolid(r.sol[i]); t.b |= 1 << i; t.n++; BE.dome(q.x, q.z, 2.6, { c1: c, c2: BE.rim(c), cracks: 6, cool: 3, stones: 12, dust: 1 }); A.shatter?.(1); if (t.n > 2) { unlock(t); return; } G.side(`${3 - t.n} more to break`, FAM[el].css); /* what was held in it jumps out: rings to dodge */ for (let k = 0; k < 2 + me.world; k++) G.later(.5 + k * .55, () => { if (G.playing()) G.strike(p.x + sin(me.yaw) * me.speed * .5 + rnd(-1, 1), p.z + cos(me.yaw) * me.speed * .5 + rnd(-1, 1), 2 + .3 * S, .95, me.max * (.10 + .01 * me.form), el, { x: q.x, z: q.z, title: 'Seal stone', K: { name: 'Seal stone' } }); }); }); }
}
/* who is dead: blood for the altar, or the one that carried the prize */
export function killed(b) {
  if (me.lab) return; for (const t of list()) {
    if (t.s === 'seal' && t.kind === 'blood' && !b.temple9 && R(t.i).m) { const [x, z] = altar(t); if (hyp(b.x - x, b.z - z) > 17) continue; t.n += b.K.gulp ? .5 : 1; const q = top(t), y = height(b.x, b.z) + .4; for (let i = 0; i < 14; i++) { const k = i / 14; G.later(k * .5, () => fx.spark(b.x + (q.x - b.x) * k, y + (q.y - y) * k + sin(k * PI) * 2.4, b.z + (q.z - b.z) * k, [1, .10, .06], { v: .2, up: .2, size: .42, life: .7 })); } G.later(.5, () => { fx.flash(q.x, q.y + .6, q.z, FAM.ember.c, 60, .4); fx.ring(q.x, q.z, 2.2, FAM.ember.c, .6); A.gong([min(12, t.n * 2)], .2); if (t.n >= need()) unlock(t); else G.say({ x: q.x, z: q.z }, `${Math.floor(t.n)} of ${need()}`, FAM.ember.css, 34, 2.4); }); }
    if (b.temple9 === t.i + 1 && t.s === 'fight') { t.s = 'open'; const [x, z] = altar(t); me.templeN = (me.templeN || 0) + 1; G.event('temple2'); G.later(1.2, () => { RL.offer(x, z + .01, 2, 1.1, 1); SP.amber(x, z, 10 + 2 * me.world); BE.beam(x, z, { c1: FAM[LOCK[t.kind][2]].c, c2: BE.GOLD, r: 1.1, h: 46, life: 1.4, ring: 10, cracks: 5, cool: 5 }); }); G.later(5, () => { if (G.playing()) G.side(WALL[(me.templeN - 1) % WALL.length], '#f0d9a0'); }); }
  }
}
export function step(dt, time) {
  if (me.lab) return; if (me.form > 0 && !PL.ready()) { PL.load(); return; } if (!me.temp9 || me.temp9.w !== me.world) { found(); if (!me.temp9) return; } if (!solids.length) for (const t of list()) settle(t);
  for (const t of list()) { const r = R(t.i), d = far(t); if (d < 128 ? !r.m : false) build(t); else if (d > 150 && r.m) raze(t.i); if (!r.m) continue; const el = LOCK[t.kind][2], c = FAM[el].c, [ax, az] = altar(t), da = hyp(ax - me.pos.x, az - me.pos.z);
    if (!t.seen && d < 34 && X.calm()) { t.seen = 1; G.banner(LOCK[t.kind][0], LOCK[t.kind][1], 1); A.gong([0, 3, 7], .16); }
    if (t.s === 'seal') locked(t, dt, time); lift(t, dt); if (t.s === 'door') { if ((t.t -= dt) <= 0 && da < 24 && !CH.here()) wake(t); } else if (t.s === 'fight' && !G.beasts.some(b => b.temple9 === t.i + 1 && !b.dead && b.state !== 'gone')) { t.s = 'door'; t.t = 1; }
    const w = t.s === 'seal' ? .8 : t.s === 'open' ? .7 : 2.4; r.m.eye.value.w += (w - r.m.eye.value.w) * min(1, dt * 2); if (t.s !== 'seal') r.m.glow.value.w += (1.4 - r.m.glow.value.w) * min(1, dt * 2);
    for (const q of r.seals) if (q) { const lit = t.kind === 'fire' ? q.lit : 1; q.glow.value.w += ((lit ? 1.6 : .2) - q.glow.value.w) * min(1, dt * 4); if (t.kind === 'fire' && q.lit && d < 60) { const y = height(q.x, q.z) + 1.35; q.f9 = (q.f9 || 0) - dt; if (q.f9 < 0) { q.f9 = .9; FL.burning(q.x, q.z, .34, 1.1, .7, 1.25); } const low = t.t > 0 && t.t < 6 ? .55 + .45 * sin(time * 16) : 1; fx.fire(q, q.x, y + .5, q.z, [1, .52, .16], 5 * low, .15); if (rnd() < dt * 14) fx.spark(q.x + rnd(-.3, .3), y, q.z + rnd(-.3, .3), [1, .5, .12], { v: .3, up: 2, size: .16, life: .9 }); } }
    if (d < 45 && t.s !== 'seal' && rnd() < dt * 12) { const [x, z] = at(t, rnd(-.14, .14), .75); fx.spark(x, r.m.g.position.y + rnd(1.7, 3), z, c, { v: .3, up: .7, size: .22, life: 1.4 }); } }
}
/* the line over the ground: what the lock still wants */
export const near = () => { for (const t of list()) { if (t.s !== 'seal' || !R(t.i).m || far(t) > 27) continue; if (t.kind === 'blood') return `The altar drank ${Math.floor(t.n)} of ${need()}. Kill close to it`; if (t.kind === 'fire') return t.t > 0 ? `${t.n} of 4 bowls burn. ${Math.ceil(t.t)} seconds` : 'Walk up to the four bowls, one after the other'; if (t.kind === 'stone') return `Hit the seal stones. ${3 - t.n} left`; } return ''; };
export const at9 = () => list(), locks = LOCK;
/* on the map: a small gate. Bright while it is shut, dark when it is empty */
export function map(C, u, yaw) { for (const t of list()) { let x = (t.x - me.pos.x) * u, y = (t.z - me.pos.z) * u; const r = hyp(x, y), done = t.s === 'open'; if (r > 128) { if (done) continue; x *= 128 / r; y *= 128 / r; } C.save(); C.translate(x, y); C.rotate(PI - yaw); C.globalAlpha = done ? .5 : 1; C.fillStyle = '#17120c'; C.beginPath(); C.arc(0, 0, 15, 0, 7); C.fill(); C.fillStyle = done ? '#9a9184' : FAM[LOCK[t.kind][2]].css; C.fillRect(-10, -8, 20, 4); C.fillRect(-7, -4, 4, 12); C.fillRect(3, -4, 4, 12); C.fillRect(-3, -12, 6, 4); C.restore(); } }

