// The great evolutions. The fifth, seventh and ninth evolution give your body something it could never do before, and you choose which one of three.
// Each age has its own four, so a life never sees them all. play.js asks at the right moment (bite, kill, dash, tail, dodge, hurt), and nothing here knows about cards or films.
import * as A from './sound.js';
import * as BE from './beam.js';
import * as RI from './rift.js';
import * as RL from './relics.js';
import * as VG from './voyage.js';
import { FAM } from './gear.js';
import { rnd, height } from './island.js';
const { sin, cos, min, max, hypot: hyp } = Math, C = f => FAM[f].c;
/* [name, what it does, drawing, element of its light ('' is your own strongest one), 1: strikes by itself] */
export const LIST = {
  tread: ['Earthshaker', 'Run into animals and they die under your feet. Bigger ones fly aside', 'a_tread', 'beast', 1],
  gulp: ['Unhinged jaw', 'Whatever is under a quarter of its health dies at your next bite, and you heal', 'a_gulp', 'venom', 0],
  twice: ['Second leap', 'Dash twice in a row. The second dash cuts everything it passes', 'a_twice', 'spirit', 1],
  quake: ['Broken ground', 'Your tail breaks the ground open in a long line', 'a_quake', 'ember', 1],
  nova: ['Counterblast', 'A dodge makes your strongest element burst out of you', 'a_nova', 'storm', 1],
  roar: ['King\'s roar', 'Every fifth kill you roar. Everything near you freezes in fear and you bite 50% harder', 'a_roar', 'spirit', 0],
  ground: ['Living element', 'Your third bite sets the ground alight with your strongest element', 'a_ground', 'ember', 1],
  thick: ['Mountain hide', 'No single hit can take more than a fifth of your health', 'a_thick', 'frost', 0],
  avatar: ['Avatar', 'Frenzy lasts twice as long, and every bite in it calls your element from the sky', 'a_avatar', 'storm', 1],
  sky: ['Falling stars', 'While you fight, a meteor falls on your strongest enemy every 6 seconds', 'a_sky', 'ember', 1],
  world: ['World eater', 'Kill something big and you grow to twice your size for 9 seconds', 'a_world', 'beast', 0],
  ring: ['Storm of teeth', 'Your third bite hits everything within 5 meters', 'a_ring', 'void', 1] };
/* which evolution offers which of them */
export const AGE = { 5: ['tread', 'gulp', 'twice', 'quake'], 7: ['nova', 'roar', 'ground', 'thick'], 9: ['avatar', 'sky', 'world', 'ring'] };
let G, me, X, kills = 0, killT = 0, skyT = 3, bigT = 0, tailT = 0, novaT = 0, treadT = 0, dash2 = 0; const hitAt = new WeakMap();
export const init = (g, x) => { G = g; me = g.me; X = x; };
export const fresh = () => ({ apex: [] }), has = k => !!me?.apex?.includes(k), clear = () => { kills = killT = bigT = tailT = novaT = treadT = dash2 = 0; skyT = 3; };
export const el = k => LIST[k][3], own = () => G.main();
/* is the next evolution a great one? */
export const due = f => !!AGE[f] && !AGE[f].some(has);
export function deal(f, n = 3) { const l = [...AGE[f]], o = []; while (o.length < n && l.length) o.push(l.splice(rnd(l.length) | 0, 1)[0]); return o; }
export const card = (k, i) => { const [n, t, p, f] = LIST[k]; return `<button class="evo core apex9" data-i="${i}" style="--r:${FAM[f].css};--f:${FAM[f].css}"><i>${i + 1}</i>${VG.medal(p, f, 2)}<b>${n}</b><u>New ability</u><span>${t}</span></button>`; };
export function take(k) { if (LIST[k] && !has(k)) (me.apex ||= []).push(k); }
/* what they are worth to the health of your enemies, less than they give */
export const worth = () => .08 * (me?.apex || []).reduce((a, k) => a + (LIST[k]?.[4] || 0), 0);
export const lines = () => (me?.apex || []).filter(k => LIST[k]).map(k => [LIST[k][0], LIST[k][1], FAM[LIST[k][3]].css]);
export const icons = () => (me?.apex || []).filter(k => LIST[k]).map(k => `<li class="r2 ap9" style="--f:${FAM[LIST[k][3]].css}">${RL.svg(LIST[k][2])}</li>`).join('');

/* ---------- when things happen ---------- */
const tough = b => b.K.boss || b.kind === 'king' || b.K.car || b.K.tank || b.jaka, live = b => b && !b.dead && b.state !== 'gone';
const shove = (b, x, z, t) => { const l = hyp(x, z) || 1; b.far9 = { x: x / l, z: z / l, t }; };
export function bite(b, d, third) {
  if (!me.apex?.length) return; const p = me.pos;
  if (has('gulp') && live(b) && !tough(b) && b.hp < b.max * .25 && !(G.gap(b) > 0)) { G.say(b, 'SWALLOWED', '#d6f08a', 34, 2.2); G.fx.jaws?.(b.x, b.y + .5 * b.size, b.z, me.yaw, 1.3 * me.size, [.8, 1, .4]); b.hurt(b.hp * 3 + 9, { src: 'Unhinged jaw', plain: 1 }); G.heal(me.max * .08, 0, 1); A.gulp?.(1); G.stop(.07); }
  if (third && has('ground')) { const f = own(); G.zone({ f, x: b.x, z: b.z, r: 2.4 + .6 * me.size, t: 5, d: .34, venom: f === 'venom' ? 1 : 0, burn: f === 'ember' ? .25 : 0 }); G.fx.ring(b.x, b.z, 2.4 + .6 * me.size, C(f), .5); }
  if (third && has('ring')) { const R = 5 + .4 * me.size; BE.ring(p.x, p.z, R, { c1: C('void'), c2: BE.PALE }); let n = 0; for (const o of G.foes(p.x, p.z, R)) if (o !== b && !G.waits9(o) && n++ < 9) { G.fx.jaws?.(o.x, o.y + .5 * o.size, o.z, me.yaw, .8 * me.size, [.85, .6, 1]); o.hurt(d * .6, { src: 'Storm of teeth' }); if (live(o)) G.provoke(o); } if (n) { A.bite(); G.shake(.5); } }
  if (has('avatar') && G.frenzy()) { const f = own(); let n = 0; for (const o of [b, ...G.foes(p.x, p.z, 11).filter(o => o !== b && !G.waits9(o))].slice(0, 3)) G.later(.05 + .08 * n++, () => { if (!live(o)) return; G.fx.sky(o.x, o.z, C(f), .9); G.hit(o, G.might() * .55, f, { src: 'Avatar' }); }); A.zap?.(.5); G.shake(.3); }
}
export function killed(b) {
  if (!me.apex?.length || me.lab) return; const p = me.pos;
  if (has('roar') && killT <= 0 && ++kills >= 5) { kills = 0; killT = 5; me.roar = 1; G.later(.35, () => { if (!G.playing()) return; const q = me.pos, R = 12; A.cry.komodo(1); A.boom(.5); BE.ring(q.x, q.z, R, { c1: C('spirit'), c2: BE.GOLD }); G.fx.ring(q.x, q.z, R, BE.GOLD, .6); G.say(q, 'KING\'S ROAR', '#ffe2a8', 38, 2.4); for (const o of G.foes(q.x, q.z, R)) if (!G.waits9(o) && !o.K.boss) G.stun(o, 2.2); RL.boost('fury', 7); G.shake(.9); }); }
  if (has('world') && bigT <= 0 && !b.K.gulp && (b.K.t >= 3 || b.kind === 'king' || b.champ || b.elite)) { bigT = 34; G.later(.3, () => { if (G.playing()) X.swell(9); }); }
}
/* a dash: does another one follow at once? Gives the seconds until the next */
export function cool(t) { if (!has('twice')) return t; if (dash2 > 0) { dash2 = 0; return t * 1.5; } dash2 = .9; return .16; }
export const second = () => has('twice') && dash2 <= 0;
export function tail() { if (!has('quake') || tailT > 0) return; tailT = 2.6; const p = me.pos, S = me.size, a = X.aim(), got = new Set(), H = 1.3 + .55 * S; G.later(.16, () => { if (!G.playing()) return; A.slam(); G.shake(.8); RI.row(p.x + sin(a) * S, p.z + cos(a) * S, a, 14, 8, { h: H, gap: .035, heat: .5, each: (i, x, z) => { for (const o of G.foes(x, z, 1.9 + .2 * S)) if (!got.has(o) && !G.waits9(o)) { got.add(o); o.hurt(G.might() * 1.1, { src: 'Broken ground', magic: 1, el: 'beast', color: '#ffb45e' }); if (live(o)) { if (!tough(o)) G.stun(o, .9); G.provoke(o); } } } }); }); }
export function dodged() { if (!has('nova') || novaT > 0) return; novaT = 1.6; const p = me.pos, f = own(), R = 5.5 + me.size; BE.dome(p.x, p.z, R * .55, { c1: C(f), c2: BE.rim(C(f)), cracks: 5, cool: 2, stones: 8 }); G.explode(p.x, p.z, R, G.might() * 1.5, f, { idle: 1, src: 'Counterblast' }); G.say(p, 'COUNTERBLAST', FAM[f].css, 34, 2.2); G.stop(.08); }
/* the most one hit may take */
export const cap = n => has('thick') ? min(n, me.max * .2) : n;
export const rage = () => has('avatar') ? 2 : 1;
export function step(dt) {
  if (me.roar > 0 && !(me.pyre > 0)) me.roar = max(0, me.roar - dt * .9); if (!me.apex?.length) return; const p = me.pos, S = me.size; killT -= dt; bigT -= dt; tailT -= dt; novaT -= dt; dash2 = max(0, dash2 - dt);
  if (has('tread') && me.running && me.speed > 4 && !(me.air > .3)) { const now = G.time(); for (const b of G.foes(p.x + sin(me.yaw) * .5 * S, p.z + cos(me.yaw) * .5 * S, .55 * S)) { if (G.waits9(b) || b.K.boss || now - (hitAt.get(b) ?? -9) < 1.3) continue; hitAt.set(b, now); b.hurt(G.might() * (b.K.gulp ? 4 : .8), { src: 'Earthshaker', plain: 1 }); G.puff(b.x, b.z, 8, { size: .9, v: 2 }); if (treadT <= 0) { treadT = .12; A.hit(.5, .4); G.shake(.35); } if (live(b)) { if (!tough(b)) shove(b, b.x - p.x + sin(me.yaw) * .6, b.z - p.z + cos(me.yaw) * .6, .3); G.provoke(b); } } } treadT -= dt;
  if (has('sky') && (skyT -= dt) < 0) { const l = G.foes(p.x, p.z, 22).filter(b => (['fight', 'aim', 'rush', 'pounce', 'swipe', 'stun'].includes(b.state) || b.K.boss) && !G.waits9(b)).sort((a, b) => b.max - a.max); if (l.length) { skyT = 6; X.meteor(l[0].x, l[0].z, G.might() * 2); } else skyT = .8; }
}
