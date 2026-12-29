// Instincts: the engine of a life. An egg gives you a power, an instinct changes how everything you own works together: a dash that casts, a kill that counts twice.
// You choose one of three when you hatch and one of three again when the first King of an island falls. Nobody owns the same one twice.
import * as A from './sound.js';
import * as BE from './beam.js';
import * as RL from './relics.js';
import * as VG from './voyage.js';
import * as DD from './deeds.js';
import * as FT from './fate.js';
import * as DEN from './den.js';
import * as AX from './apex.js';
import { FAM } from './gear.js';
import { rnd } from './island.js';
const $ = i => document.getElementById(i), { min, max } = Math, C = f => FAM[f].c;
/* [name, what it does, drawing, element of its light, 1: strikes by itself, so your enemies get a little more health] */
export const LIST = {
  echo: ['Echo', 'Every third power you use is free and ready again at once', 'k_echo', 'void', 1],
  reaper: ['Second death', 'Whatever a kill sets off, it sets off twice. Kills also heal 3%', 'k_reaper', 'spirit', 1],
  jaws: ['Quick jaws', 'Your big third bite comes as the second one', 'k_jaws', 'beast', 1],
  reflex: ['Reflex', 'A dash fires your first power for free, every 5 seconds. Without one it sends out a shock wave', 'k_reflex', 'storm', 1],
  domino: ['Domino', 'A critical hit cools every power by 1 second and gives back breath', 'k_domino', 'storm', 1],
  temper: ['Bad temper', 'When something hurts you, your next three bites are critical', 'k_temper', 'ember', 1],
  allin: ['All in', '50% more damage, 30% less health', 'k_allin', 'ember', 0],
  wide: ['Wide jaws', 'Bites also hit three enemies beside your prey, for a third', 'k_wide', 'beast', 1],
  hoard: ['Hoarder', '9% more damage for every relic you carry', 'k_hoard', 'ember', 0],
  eat: ['Big eater', 'Every meal adds 1% health for this life, 60% at most', 'k_eat', 'venom', 0],
  snow: ['Snowball', 'Every kill adds 2% damage, 50% at most. A hit takes half of it away', 'k_snow', 'frost', 0],
  pure: ['Purist', 'With three powers or fewer, everything hits 45% harder', 'k_pure', 'spirit', 0],
  beat: ['Slow pulse', 'Every 7 seconds your next bite hits three times as hard', 'k_beat', 'beast', 1],
  dice: ['High roller', 'Power eggs open one step rarer, but take longer to turn up', 'k_dice', 'void', 0],
  dance: ['Dancer', 'A dodge makes your next two bites critical and gives back breath', 'k_dance', 'spirit', 1],
  slow: ['Cold eye', 'A dodge slows everything else down for a second and a half', 'k_slow', 'frost', 1],
  prism: ['Prism', 'Every bite strikes once more, each time with another element', 'k_prism', 'void', 1],
  /* these five open by a deed first, see deeds.js */
  stand: ['Last stand', 'Below a third of your health everything hits 60% harder', 'k_stand', 'beast', 0],
  blood: ['Blood magic', 'A power that is not ready yet still works, for 7% of your health', 'k_blood', 'ember', 1],
  crowd: ['Crowd killer', '6% more damage for every enemy near you, 48% at most', 'k_crowd', 'storm', 0],
  starve: ['Empty belly', 'The hungrier you are, the harder you hit. Up to 60%', 'k_starve', 'venom', 0],
  crown: ['Bone crown', 'Every King you killed in this life adds 7% damage and 3% health', 'k_crown', 'spirit', 0] };
let G, me, X, sure = 0, casts = 0, dashT = 0, pulse = 0, warned = 0, el = 0, wait = 0, row = ''; const EL = Object.keys(FAM);
export const init = (g, x) => { G = g; me = g.me; X = x; };
/* cores: what you own, core9: how many choices still wait, eat9 and snow9: what two of them have collected, corew: the last island that paid one */
export const fresh = () => ({ cores: [], core9: 0, eat9: 0, snow9: 0, corew: 0 });
export const has = k => !!me?.cores?.includes(k), MOST = 5;
export function clear() { sure = casts = dashT = pulse = warned = el = near = 0; wait = 0; row = ''; const e = $('cor'); if (e) e.innerHTML = ''; }
/* a fresh life. The very first one learns to walk and bite before it has to choose */
export const born = () => { me.core9 = 1; wait = 1.6; };
/* the first King of an island pays one too */
export const king = () => { if (me.lab || me.corew === me.world || (me.cores?.length || 0) + (me.core9 || 0) >= MOST) return; me.corew = me.world; me.core9 = (me.core9 || 0) + 1; wait = 7; };
export const due = runs => me.core9 > 0 && wait <= 0 && !(runs < 1 && me.level < 2 && !me.cores.length);
export function deal(n = 3 + (me.cores.length ? 0 : DEN.n('mind'))) { const l = Object.keys(LIST).filter(k => !has(k) && DD.open(k) && !FT.gone(k) && !(k === 'pure' && me.mut.length > 3)), o = [], h = l.indexOf(me.hot9); if (h >= 0) { o.push(...l.splice(h, 1)); me.hot9 = ''; } /* what you have just unlocked lies there the next time, for sure */ while (o.length < n && l.length) o.push(l.splice(rnd(l.length) | 0, 1)[0]); return o; }
export const card = (k, i) => { const [n, t, p, f] = LIST[k]; return `<button class="evo core" data-i="${i}" style="--r:${FAM[f].css};--f:${FAM[f].css}"><i>${i + 1}</i>${VG.medal(p, f, 2)}<b>${n}</b><u>Instinct</u><span>${t}</span></button>`; };
export function take(k) { if (!LIST[k] || has(k)) return; me.core9 = max(0, me.core9 - 1); wait = 1; me.cores.push(k); X.recalc(); const [n, t, p, f] = LIST[k], q = me.pos; G.got(FAM[f].css, VG.medal(p, f, 2), 'Instinct', n, t); BE.ring(q.x, q.z, 4 + me.size, { c1: C(f), c2: BE.GOLD }); G.fx.burst(q.x, q.y + .5, q.z, C(f), 80, { v: 4, up: 3, g: 2, size: .28, life: 1.2 }); A.gong([0, 5, 7, 12], .24); G.shake(.4); show(); }

/* ---------- numbers ---------- */
export const pow = () => !me?.cores?.length ? 1 : (has('allin') ? 1.5 : 1) * (has('hoard') ? 1 + .09 * RL.count() : 1) * (has('snow') ? 1 + .02 * min(25, me.snow9 || 0) : 1) * (has('pure') && me.mut.length <= 3 ? 1.45 : 1) * (has('stand') && me.hp < me.max / 3 ? 1.6 : 1) * (has('crowd') ? 1 + .06 * min(8, near) : 1) * (has('starve') ? 1 + .6 * (1 - max(0, me.hunger) / 100) : 1) * (has('crown') ? 1 + .07 * reign() : 1);
let near = 0, nearT = 0; const reign = () => (me.kings || 0) + 3 * (me.world - 1);
export const hp = () => !me?.cores?.length ? 1 : (has('crown') ? 1 + .03 * reign() : 1) * (has('allin') ? .7 : 1) * (has('eat') ? 1 + .01 * min(60, me.eat9 || 0) : 1);
/* what the ones that strike by themselves are worth to the health of your enemies, less than they give */
export const worth = () => .07 * (me?.cores || []).reduce((a, k) => a + (LIST[k]?.[4] || 0), 0);
export const eggs = () => has('dice') ? 1.4 : 1, better = r => has('dice') ? min(4, r + 1) : r;
/* the third bite one bite sooner */
export const chain = n => n === 1 && has('jaws') ? 2 : n;

/* ---------- when things happen ---------- */
const word = (t, f, z = 26) => G.say(me.pos, t, FAM[f].css, z, 1.8);
/* true: the power that was just used costs nothing */
export function cast() { if (!has('echo') || ++casts % 3) return false; word('ECHO', 'void', 32); G.fx.ring(me.pos.x, me.pos.z, 2.5 + me.size, C('void'), .5); A.gong([7, 12], .16); return true; }
/* true: the power that is still cooling may be used all the same, you pay in blood. It never kills you */
export function bleed() { const n = me.max * .07; if (!has('blood') || me.hp < n + 1) return false; me.hp -= n; me.hurt = max(me.hurt || 0, .5); word('BLOOD MAGIC', 'ember', 28); G.fx.burst(me.pos.x, me.pos.y + .5, me.pos.z, [.9, .06, .04], 30, { v: 3, up: 3, g: 9, size: .24 }); return true; }
export function crit() { if (!has('domino')) return; for (const m of me.mut) m.cd = max(0, (m.cd || 0) - 1); G.rest(8); }
export const bitesure = () => { if (sure < 1) return false; sure--; show(); return true; };
/* how much harder this bite hits, and the pulse is used up */
export function strike(b) { if (!has('beat') || pulse < 7) return 1; pulse = warned = 0; G.say(b, 'PULSE', '#ffb45e', 34, 2.4); BE.dome(b.x, b.z, 2 + .8 * me.size, { c1: C('beast'), c2: BE.GOLD, cracks: 5, cool: 2, stones: 8 }); A.slam(); G.shake(.8); G.stop(.12); show(); return 3; }
export function bite(b, d) {
  if (!me.cores.length) return;
  if (has('wide')) for (const o of G.foes(b.x, b.z, 3 + 1.2 * me.size).filter(o => o !== b && !G.waits9(o)).slice(0, 3)) { G.fx.jaws(o.x, o.y + .5 * o.size, o.z, me.yaw, .7 * me.size, [1, .78, .5]); o.hurt(d * .33, { src: 'Wide jaws' }); if (!o.dead && o.state !== 'gone') G.provoke(o); }
  if (has('prism') && !b.dead && b.state !== 'gone') { const f = EL[el++ % EL.length], y = b.y + .6 * b.size; G.fx.burst(b.x, y, b.z, C(f), 16, { v: 3, up: 2, size: .26, life: .5 }); G.fx.flash(b.x, y + .5, b.z, C(f), 40, .16); G.hit(b, G.might() * .3, f, { src: 'Prism' }); }
}
/* again: everything a death sets off, once more */
export function killed(b, again) { if (me.lab && !me.cores.length || !me.cores.length) return; if (has('snow') && (me.snow9 = min(25, (me.snow9 || 0) + 1))) show(); if (has('reaper') && !b.K.gulp) { G.heal(me.max * .03); G.later(.3, () => { if (G.playing()) again(b); }); } }
export function hurt() { if (has('temper')) { if (sure < 3) word('BAD TEMPER', 'ember'); sure = 3; } if (has('snow') && me.snow9 > 1) me.snow9 = me.snow9 >> 1; show(); }
export function dodged() { if (has('dance')) { sure = max(sure, 2); G.rest(30); show(); } if (has('slow')) { me.warp = max(me.warp || 0, 1.5); G.fx.ring(me.pos.x, me.pos.z, 6, C('frost'), .5); A.blink?.(); } }
export function ate() { if (has('eat') && (me.eat9 || 0) < 60) { me.eat9 = (me.eat9 || 0) + 1; X.recalc(); show(); } }
export function dash() { if (!has('reflex') || dashT > 0) return; dashT = 5; G.later(.1, () => { if (!G.playing()) return; if (X.cast()) word('REFLEX', 'storm'); else { G.explode(me.pos.x, me.pos.z, 3 + 1.2 * me.size, G.might() * .7, 'beast', { idle: 1 }); BE.ring(me.pos.x, me.pos.z, 3 + me.size, { c1: C('beast'), c2: BE.GOLD }); } }); }
export function step(dt) { wait -= dt; dashT = max(0, dashT - dt); if (has('crowd') && (nearT -= dt) < 0) { nearT = .4; near = G.foes(me.pos.x, me.pos.z, 12).filter(b => !b.K.gulp).length; } if (has('beat') && (pulse += dt) >= 7) { if (!warned) { warned = 1; A.gong([0], .12); G.fx.ring(me.pos.x, me.pos.z, 1.6 * me.size, C('beast'), .4); show(); } if (rnd() < dt * 14) G.fx.spark(me.pos.x + rnd(-.4, .4) * me.size, me.pos.y + rnd(.2, .8) * me.size, me.pos.z + rnd(-.4, .4) * me.size, C('beast'), { v: .3, up: 1.2, size: .2, life: .6 }); } }

/* ---------- the row above your relics, the pause page and the end ---------- */
const tally = k => k === 'snow' ? me.snow9 * 2 : k === 'eat' ? me.eat9 : 0, lit = k => k === 'beat' && pulse >= 7 || ['temper', 'dance'].includes(k) && sure > 0;
export function show() { const e = $('cor'); if (!e) return; const s = (me.cores || []).map(k => k + tally(k) + lit(k)).join() + (me.apex || []); if (s === row) return; row = s; e.innerHTML = (me.cores || []).filter(k => LIST[k]).map(k => `<li class="r2${lit(k) ? ' lit' : ''}" style="--f:${FAM[LIST[k][3]].css}">${RL.svg(LIST[k][2])}${tally(k) ? `<b>${tally(k)}</b>` : ''}</li>`).join('') + AX.icons(); }
export const lines = () => (me.cores || []).filter(k => LIST[k]).map(k => [LIST[k][0], LIST[k][1], FAM[LIST[k][3]].css]);
