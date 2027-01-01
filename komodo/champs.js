// Enemies that come to you. Champions: one big animal with a name and one or two tricks you can see, and relics when it falls. Raptors: they hunt in threes to fives, circle, and jump from two sides. False eggs.
import * as VG from './voyage.js'; import * as WT from './wits.js';
import * as A from './sound.js';
import * as BE from './beam.js';
import * as C0 from './titan.js';
import * as D from './pods.js';
import * as RL from './relics.js';
import * as RE from './react.js';
import { S as LA, far } from './laws.js';
import { FAM } from './gear.js';
import { height, wet, slope, clear, clamp, mix, rnd, reach, slide, V } from './island.js';
const { sin, cos, hypot: hyp, min, max, atan2, abs } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; }, to = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
const alive = b => b && !b.dead && b.state !== 'gone', dist = b => hyp(b.x - me.pos.x, b.z - me.pos.z), fam = () => Object.keys(FAM)[rnd(7) | 0];
/* a dry place between lo and hi metres from you, in front of the lens when it can be */
export function place(lo, hi, ahead = 1) { for (let i = 0; i < 90; i++) { const a = ahead && i < 45 ? G.view.yaw + rnd(-.9, .9) : rnd(6.28), r = rnd(lo, hi) + i * .06, x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (reach(x, z) && wet(x, z) < -.3 && slope(x, z) < .65 && clear(x, z, 1)) return [x, z]; } return null; }
/* an enemy made for you: n of your average hits, whatever you are. It never gives up while it is near */
export function foe(kind, x, z, n, o = {}) { const b = G.make(kind, x, z, o); b.max = b.hp = G.might() * n; b.lvMul = max(b.lvMul, G.need() * .011 * n / (b.K.xp * .4)); b.fit9 = 1; b.fair = 1; b.keen9 = 1; b.sly9 = 1; b.till = 0; if (me.form < 2) b.soft = [.55, .75][me.form]; wake(b); return b; }
const wake = b => { if (!alive(b) || b.state === 'stun') return; b.alarm = 1; if (b.kind === 'dog' || b.K.cat || b.K.rex) { if (b.state === 'graze' || b.state === 'stalk') { b.state = 'fight'; b.cool = rnd(.3, 1.2); } } else if (b.K.brave || b.K.kick) { if (!['fight', 'aim', 'rush'].includes(b.state)) b.anger(); b.t = max(b.t, 5); } };

/* ---------- champions ---------- */
/* what each trick is called over its head, what the announcement says about it, its light */
const TRICK = {
  mortar: ['Skybreaker', 'Fire falls where you stand. Keep moving', 'ember'], blink: ['the Unseen', 'Vanishes and comes out behind you', 'void'], ward: ['the Warded', 'Nothing hurts it while its guards live', 'spirit'],
  split: ['the Many', 'Breaks into smaller ones when it dies', 'venom'], pull: ['the Maw', 'Drags you in. Dash the other way', 'void'], quake: ['the Shaker', 'Dash through its waves', 'beast'] };
const NAME = ['Guntur', 'Raksa', 'Lodra', 'Bara', 'Karang', 'Jagad', 'Wiru', 'Sangkala', 'Taring', 'Gempa'], BODY = [['piglet'], ['dog', 'boar'], ['boar', 'raptor', 'boar'], ['buffalo', 'raptor', 'cow'], ['buffalo', 'tiger', 'raptor', 'bull'], ['bull', 'lion', 'raptor', 'buffalo']], LIFE = [9, 14, 20, 26, 30, 33]; let last = [];
/* for whoever promises one: its full name, and [name, what it does, light] */
export const named = k => `${NAME[rnd(NAME.length) | 0]} ${TRICK[k][0]}`, about = k => TRICK[k];
export const TRICKS = Object.keys(TRICK), here = () => G.beasts.find(b => b.champ && alive(b)), boss = () => { const b = here(); return b && dist(b) < 48 ? b : null; };
export function champion(o = {}) {
  const f = min(5, me.form), q = o.at || place(13, 20); if (!q) return null; const l = TRICKS.filter(k => !last.includes(k) && (f > 1 || k !== 'pull')), m = o.tricks || []; for (let i = 0; i < 40 && m.length < (f > 2 ? 2 : 1) + (G.danger9(1) ? 1 : 0); i++) { const k = l[rnd(l.length) | 0]; if (!m.includes(k) && !(k === 'split' && m.includes('ward')) && !(k === 'ward' && m.includes('split'))) m.push(k); } last = m.slice(0, 2); if (l.length < 4) last = [];
  const T = TRICK[m[0]], el = T[2], kind = o.kind || BODY[f][rnd(BODY[f].length) | 0], z9 = kind === 'piglet' ? 1.5 : kind === 'dog' ? 1.45 : kind === 'raptor' ? 1.35 : 1.22, b = foe(kind === 'piglet' ? 'boar' : kind, q[0], q[1], (o.n || LIFE[f]) * (o.hard || 1) * (1 + .08 * (me.day - 1)), kind === 'piglet' ? { size: .62, geo: 'piglet' } : { size: (G.kind(kind).size || 1) * z9 }), c = FAM[el].c;
  b.champ = { m, t: 2.4, t2: 4.5, n: 0, el, c, was: 1 }; b.title = o.title || named(m[0]); b.lvMul = G.need() * .28 / b.K.xp / .4; b.body.u.glow2.value.set(...c, 1.15); b.body.u.glow.value.w ||= .01; b.home = [...q]; if (f > 0) b.soft = (b.soft || 1) * 1.12;
  if (m.includes('ward')) guards(b); BE.beam(q[0], q[1], { c1: c, c2: BE.rim(c), r: 1.1, h: 44, life: 1.1, ring: 9, cracks: 7, cool: 6, stones: 12, dust: 1 }); A.boom(.8); A.howl(.8); G.shake(.8); if (!o.mute) G.alarm(b.title, T[1], 4); return b;
}
function guards(b) { const n = me.form < 2 ? 2 : 3, k = me.form < 1 ? 'chicken' : me.form > 2 && rnd() < .5 ? 'raptor' : 'dog'; b.champ.g = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28, s = slide(b.x, b.z, sin(a) * 3, cos(a) * 3, .4, .3), g = foe(k, s[0], s[1], me.form < 2 ? 2.5 : 5); g.title = 'Guard'; g.body.u.glow2.value.set(...FAM.spirit.c, .8); g.body.u.glow.value.w ||= .01; b.champ.g.push(g); } }
/* true: the hit does nothing, its guards still stand */
export const warded = b => { const q = b.champ; if (!q?.g) return false; if (!(q.say > G.time())) { q.say = G.time() + .8; G.say(b, 'WARDED', FAM.spirit.css, 26, 2 * b.size); G.tip('ward9', 'Its guards protect it', 'Follow the light to them and kill them first'); } return true; };
const ring = (x, z, r, t, c = [1, .14, .05]) => fx.ring(x, z, r, c, t, { hold: 1, real: 1 });
function tricks(b, dt) {
  const q = b.champ, p = me.pos, S = me.size, d = dist(b), dm = me.max * (.13 + .012 * me.form), hot = G.playing() && !me.held && d < 34 && b.state !== 'stun' && !(b.frozen > 0) && !G.duel(); if (d < 60 && rnd() < dt * 14) fx.spark(b.x + rnd(-.6, .6) * b.size, height(b.x, b.z) + rnd(.2, 1.3) * b.size, b.z + rnd(-.6, .6) * b.size, q.c, { v: .3, up: 1.4, size: .26 });
  if (q.g) { q.g = q.g.filter(alive); for (const g of q.g) BE.line(g, V(g.x, height(g.x, g.z) + .6, g.z), V(b.x, height(b.x, b.z) + .9 * b.size, b.z), { c1: FAM.spirit.c, c2: BE.PALE, r: .07, k: .8 }); if (!q.g.length) { q.g = null; G.say(b, 'WARD BROKEN', '#fff3c4', 40, 2.2 * b.size); BE.dome(b.x, b.z, 2.4 * b.size, { c1: FAM.spirit.c, c2: BE.PALE, cracks: 4, cool: 2 }); A.shatter?.(1); G.stun(b, 3); G.stop(.12); } }
  if (!hot) return; const pull = q.pl; if (pull) { pull.t -= dt; if (pull.t > 0) { if (rnd() < dt * 70) { const a = rnd(6.28), r = rnd(3, pull.r); fx.spark(b.x + sin(a) * r, height(b.x, b.z) + rnd(.2, 1.4), b.z + cos(a) * r, q.c, { v: .1, dx: -sin(a) * r * 1.6, dz: -cos(a) * r * 1.6, size: .3, life: .5 }); } if (pull.t < 1.1 && d < pull.r && d > 1.8 && !(me.dash > 0) && !me.leap) { const v = (6.2 + 1.2 * S) * dt, s = slide(p.x, p.z, (b.x - p.x) / d * v, (b.z - p.z) / d * v, .3 * S, .5); p.x = s[0]; p.z = s[1]; } b.speed = 0; } else { q.pl = null; G.strike(b.x, b.z, 2.7 + .4 * b.size, .55, dm * 1.35, 'void', b); } }
  q.t -= dt; q.t2 -= dt; const quick = b.hp < b.max * .4 ? .72 : 1, turn9 = q.m[q.n % q.m.length]; if (q.t > 0 || q.pl) return; q.n++; q.t = 4.2 * quick;
  if (turn9 === 'mortar') for (let i = 0; i < (me.form > 2 ? 5 : 3); i++) { const k = .35 + i * .32, r = i ? rnd(0, 2.6) : 0, a = rnd(6.28); G.later(i * .22, () => alive(b) && G.strike(p.x + sin(me.yaw) * me.speed * k + sin(a) * r, p.z + cos(me.yaw) * me.speed * k + cos(a) * r, 1.9 + .3 * S, 1.05, dm, q.el === 'void' ? 'ember' : q.el, b)); }
  else if (turn9 === 'blink') { if (d < 4) { q.t = 1; return; } const a = me.yaw + 3.1416 + rnd(-.5, .5), s = slide(p.x, p.z, sin(a) * (2.6 + S), cos(a) * (2.6 + S), .5, .5); ring(s[0], s[1], 1.5 * b.size, .7, [.8, .2, 1]); A.blink(); G.later(.7, () => { if (!alive(b) || b.state === 'stun') return; fx.burst(b.x, height(b.x, b.z) + .8, b.z, FAM.void.c, 50, { v: 3 }); b.x = s[0]; b.z = s[1]; b.yaw = atan2(p.x - b.x, p.z - b.z); fx.burst(b.x, height(b.x, b.z) + .8, b.z, FAM.void.c, 50, { v: 3 }); A.blink(); b.cool = min(b.cool, .25); wake(b); }); }
  else if (turn9 === 'pull') { q.pl = { t: 1.9, r: 13 }; ring(b.x, b.z, 13, 1.9, [.8, .2, 1]); A.rise?.(.4); A.hiss(.5, 1.6, 300); q.t = 6.5 * quick; }
  else if (turn9 === 'quake') { b.speed = 0; RE.land(b, 1); G.puff(b.x, b.z, 22, { size: 2 }); A.slam(); G.shake(.7); C0.wave(b.x, b.z, 17, 9.5, dm, b, [1, .7, .35]); if (quick < 1 || me.form > 3) G.later(.6, () => alive(b) && C0.wave(b.x, b.z, 17, 9.5, dm, b, [1, .7, .35])); q.t = 5 * quick; }
  else if (turn9 === 'ward' && !q.g && b.hp < b.max * .45 && !q.w2) { q.w2 = 1; guards(b); A.howl(1); G.say(b, 'NEW GUARDS', FAM.spirit.css, 32, 2.2 * b.size); } else q.t = 1.2;
}
export function killed(b) {
  if (b.kin9 === 'raptor') { const n = G.beasts.filter(o => o.kin9 === 'raptor' && alive(o)).length; if (!n && !here()) { G.banner('Raptors down', 'Not one of them got away'); if (rnd() < .5) RL.offer(b.x, b.z, 1); else RL.spill(b.x, b.z); G.event('wiped'); } }
  if (!b.champ) return; const q = b.champ; if (q.m.includes('split') && !b.part9) { G.say(b, 'IT SPLITS', '#ffd66b', 34, 2); for (let i = 0; i < 3; i++) { const a = i * 2.1, s = slide(b.x, b.z, sin(a) * 2, cos(a) * 2, .4, .4), k = foe(b.kind, s[0], s[1], me.form < 2 ? 2 : 4, { size: b.size * .58 }); k.title = 'Piece of ' + b.title.split(' ')[0]; k.body.u.glow2.value.set(...q.c, .9); k.body.u.glow.value.w ||= .01; k.lvMul = .6; } }
  G.stop(.5); G.shake(1.4); G.banner(`${b.title} is dead`, 'Take what it carried'); A.gong([0, 4, 7, 12], .24); BE.beam(b.x, b.z, { c1: q.c, c2: BE.GOLD, r: 1, h: 40, life: .9, ring: 10, cracks: 6, cool: 4, stones: 14, dust: 1, sparks: 1.4 }); G.rage(40); G.event('champion'); const { x, z } = b; me.champN9 = (me.champN9 || 0) + 1; G.later(.7, () => { RL.offer(x, z, q.m.length > 1 ? 3 : 2, .3 * q.m.length, VG.n('trophy') + VG.K('trophy', 0)); });
}

/* ---------- raptors ---------- */
export function raptors(n = 3, mute, at) { const q = at || place(24, 34, 0); if (!q) return 0; for (let i = 0; i < n; i++) { const s = slide(q[0], q[1], rnd(-2, 2), rnd(-2, 2), .4, .4), b = foe('raptor', s[0], s[1], me.form < 2 ? 3 : (i ? 4.6 : 6.5) * (1 + .12 * (me.form - 2)), { size: rnd(.52, .58) * (i ? 1 : 1.12) }); b.kin9 = 'raptor'; b.sp9 = i % 2 ? 1 : -1; if (!i) b.title = 'Raptor mother'; } A.screech(1); if (!mute) G.banner('Raptors', `${n} of them. They jump on the red ring`); return n; }
const party = () => G.beasts.filter(o => o.kind === 'raptor' && alive(o));
export function raptor(b, dt, d) {
  const S = me.size, a = atan2(me.pos.x - b.x, me.pos.z - b.z), e0 = turn(b.yaw, a), sees = G.playing() && !(me.ghost > 0) && !me.held && d < far(me.hid > .5 ? 4 : 60), P = b.pose9 ||= {}, T0 = { gape: d < 9 ? .3 : 0, roar: 0, down: 0, whip: 0, stomp: 0, crouch: 0, side: 0, shake: 0, look: clamp(e0, -.9, .9) }, pals = party(), hot = pals.filter(o => ['aim', 'pounce'].includes(o.state)).length; b.t -= dt; b.sp9 ||= 1; let v = 0, w = b.yaw; b.lift = 0;
  if (b.state === 'flee') { b.state = 'fight'; b.cool = .5; }
  if (b.state === 'stun') { T0.down = .4; T0.gape = .4; if (b.t < 0) { b.state = 'fight'; b.cool = rnd(.3, .8); } }
  else if (b.state === 'graze') { if ((b.think -= dt) < 0) { b.think = rnd(1, 2); b.steer(d < 90 ? a + rnd(-.8, .8) : rnd(6.28), 3, 8); } v = b.K.walk * 2; w = b.want; if (sees) { b.state = 'fight'; b.cool = rnd(.6, 2); A.screech(.6 * clamp(1.3 - d / 40)); } }
  else if (b.state === 'aim') { w = a; T0.crouch = 1; T0.gape = .8; v = 0; if (b.ring && b.t > .16) { b.tx = me.pos.x + sin(me.yaw) * me.speed * .34; b.tz = me.pos.z + cos(me.yaw) * me.speed * .34; b.ring.x = b.tx; b.ring.z = b.tz; } if (b.t < 0) { if (b.feint) { b.feint = 0; if (b.ring) { b.ring.t = 0; b.ring = null; } b.state = 'fight'; b.sp9 *= -1; b.cool = rnd(.5, .9); b.hop9 = .3; const o = pals.find(o => o !== b && o.state === 'fight'); if (o) o.cool = 0; } else { b.state = 'pounce'; b.t = b.t0 = clamp(hyp(b.tx - b.x, b.tz - b.z) / 17, .30, .58); b.fx = b.x; b.fz = b.z; A.whoosh(); A.screech(.5); } } }
  else if (b.state === 'pounce') { const k = clamp(1 - b.t / b.t0), x = mix(b.fx, b.tx, k), z = mix(b.fz, b.tz, k); T0.gape = 1; T0.stomp = 1; T0.look = 0; b.lift = sin(k * 3.14) * (1 + .07 * d); if (clear(x, z, .4) && wet(x, z) < max(.4, .6 * S)) { b.x = x; b.z = z; } b.speed = 0; if (b.t <= 0) { b.ring = null; RE.land(b, .7); G.puff(b.x, b.z, 10, { size: 1 }); b.state = 'fight'; if (hyp(me.pos.x - b.x, me.pos.z - b.z) < 1.1 + .55 * S && !(me.inv > 0) && !me.leap && G.playing()) { G.damage(b.K.dmg, b, 6, b.mut); b.cool = rnd(1.4, 2.4); b.hop9 = .35; } else { G.event('dodge'); b.state = 'stun'; b.t = .95; b.open = 1; } } }
  else {
    if (!sees) { if ((b.lost = (b.lost || 0) + dt) > 2) { b.state = 'graze'; b.lost = 0; } } else b.lost = 0; if (b.hop9 > 0) { b.hop9 -= dt; const s = slide(b.x, b.z, -sin(a + b.sp9 * .8) * 9 * dt, -cos(a + b.sp9 * .8) * 9 * dt, .35, .5); b.x = s[0]; b.z = s[1]; b.lift = sin(clamp(1 - b.hop9 / .35) * 3.14) * .5; }
    const i = pals.indexOf(b), R = 5.6 + 1.2 * S, sa = i / max(1, pals.length) * 6.283 + G.time() * .55 * (pals[0]?.sp9 || 1), sx = me.pos.x + sin(sa) * R, sz = me.pos.z + cos(sa) * R, ds = hyp(sx - b.x, sz - b.z); if (wet(sx, sz) > .3 && i === 0) b.sp9 *= -1; w = d > R + 6 ? a : atan2(sx - b.x, sz - b.z); v = d > R + 6 ? b.K.run : clamp(ds * 2.2, 1.5, b.K.run); if (ds < .9) w = a;
    if (b.cool < 0 && sees && WT.turnOf(b, pals) && hot < (pals.length > 3 && me.form > 2 ? 2 : 1 + (rnd() < dt * .8 && pals.length > 2)) && d > 2.2 && d < R + 4) { b.state = 'aim'; b.feint = me.form > 1 && rnd() < .24 ? 1 : 0; b.t = b.feint ? .30 : .56; b.tx = me.pos.x; b.tz = me.pos.z; b.ring = { x: b.tx, z: b.tz, r: 1.1 + .5 * S, c: [1, .12, .05], t: 1.2, d: 1.2, hold: 1 }; fx.rings.push(b.ring); } }
  for (const k in T0) P[k] = to(P[k] || 0, T0[k], 13, dt); b.yaw += clamp(turn(b.yaw, w), -1, 1) * dt * (b.state === 'aim' ? 9 : 6); b.speed = to(b.speed, v, 7, dt);
}

/* ---------- false eggs ---------- */
export function mimic() { const q = place(16, 30, 0); if (!q || D.pods.length > 3) return 0; const p = D.put(q[0], q[1], me.form > 2 ? 3 : 2); p.why = 'false'; p.till = 90; p.false9 = 1; p.up = 1; return 1; }
let keenT = 0; export function step(dt) {
  if ((keenT -= dt) < 0) { keenT = .7; for (const b of G.beasts) if (b.keen9 && alive(b)) { const d = dist(b); if (d > (b.champ ? 110 : 75)) { b.far99 = (b.far99 || 0) + .7; if (b.far99 > 14) { if (b.champ) G.banner(`${b.title} lost you`, 'You ran far enough'); b.drop(); } } else { b.far99 = 0; if (d < 46 && !(me.hid > .5 && d > 5) && !(me.ghost > 0)) wake(b); } } }
  for (const b of G.beasts) if (b.champ && alive(b)) tricks(b, dt);
  for (const p of [...D.pods]) if (p.false9) { const d = hyp(p.x - me.pos.x, p.z - me.pos.z); if (d < 12 && rnd() < dt * 5) p.m.rotation.z = rnd(-.25, .25); if (d < 2.6 + .4 * me.size && G.playing()) { const { x, z } = p; D.drop(p); fx.burst(x, height(x, z) + .5, z, [1, .2, .1], 60, { v: 5, up: 3, g: 6 }); G.say({ x, z }, 'IT BITES', '#ff5a3a', 44, 2); const b = champion({ at: [x, z], kind: me.form > 1 ? 'raptor' : me.form ? 'dog' : 'piglet', n: LIFE[min(5, me.form)] * .6, mute: 1 }); if (b) { b.title = 'False egg'; b.cool = .2; } G.banner('It was a trap', 'Kill the thing inside, relics drop'); } }
}
/* the line under its bar: what to do about it */
export const line = b => { const q = b.champ; return q.g ? 'Kill its guards first' : TRICK[q.m[0]][1]; };
export const clearAll = () => { last = []; keenT = 0; };
