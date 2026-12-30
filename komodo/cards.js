// What a card says at one glance, and what waits behind Details. The words are here, the cards themselves are made in play.js
import { STATS, SCALE } from './rules.js';
import { MUT } from './powers.js';
import { In } from './input.js';
const $ = i => document.getElementById(i);
/* for each stat: what you will feel, which of its two numbers shows it, and its four steps in a few words */
const PLAIN = {
  str: ['Bite harder', 0, ['stagger what you bite', 'hunt bigger animals', 'finish off weak animals', 'every third bite is critical']],
  spd: ['Run faster', 1, ['dash much further', 'catch your breath faster', 'your dash cuts enemies', 'dodging restores stamina']],
  ven: ['Poison burns harder', 1, ['poison slows animals', 'your poison heals you', 'poison bursts', 'poison spreads']],
  tou: ['Take more hits', 1, ['eagles cannot lift you', 'survive one killing blow', 'attackers get hurt too', 'tougher when nearly dead']],
  sen: ['More critical hits', 1, ['see predators on the map', 'see power eggs on the map', 'critical from behind', 'one more power per egg']] };
/* what a body is like, for someone who has never seen it */
export const FEEL = { goliath: 'Hard to kill. It rams from level 8', raptor: 'The fastest one. Pounces from far away', hydra: 'Two heads now, seven later', drake: 'Small wings now. It glides from level 8' };
const one = (a, b) => a.endsWith(' m/s') ? a.slice(0, -4) : a, line = q => `<span class="num">${q[0]} <s>${one(q[1])}</s> <b>${q[2]}</b></span>`;
/* v: points now, l: the two number pairs. The first half is the glance, the second is everything else */
export function stat(k, v, l, mine = '') { const S = STATS[k], [feel, n, few] = PLAIN[k], i = S.m.findIndex(q => q[0] > v), nx = S.m[i], now = nx && v + 1 >= nx[0];
  return `<span>${feel}</span>${line(l[n])}${mine}${nx ? `<em class="${now ? 'now' : ''}">${now ? 'Now' : 'At ' + nx[0]}: ${few[i]}</em>` : '<em>Every step unlocked</em>'}<span class="dt">${S.t}. ${l[1 - n][0]} ${one(l[1 - n][1])} > <b>${l[1 - n][2]}</b>${nx ? `. ${nx[1]}: ${nx[2]}` : ''}</span>`; }

/* your very first life starts with the three stats that suit you. The others are one button away */
let rest = []; export const more = () => rest.length > 0, every = () => { rest = []; };
export function fit(l, me, first) { rest = []; if (!first || l.length < 4) return l; const s = { str: 1.6, tou: 1.4, spd: 1.2, sen: .4, ven: .2 }; for (const m of me.mut) s[SCALE[MUT[m.id][0]]] += 1; for (const k of l) { const v = me.st[k] || 0; if (STATS[k].m.some(q => q[0] === v + 1)) s[k] += 1; } if (me.hp < me.max * .5) s.tou += .6;
  const best = [...l].sort((a, b) => s[b] - s[a]).slice(0, 3); rest = l.filter(k => !best.includes(k)); return l.filter(k => best.includes(k)); }

/* details: under the card you point at or move to, or on all of them after the Details button. A panel that has just opened shows none */
/* the buttons under the cards all look alike: a small drawing, a word, and the key on a cap of its own. key: [keyboard, gamepad] */
const DRAW = { back: 'M10 5 3 12l7 7M3.5 12H21', deal: 'M20 11a8 8 0 1 0-2.2 6.3M20.5 5v6h-6', ban: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M5.8 5.8l12.4 12.4', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5.5M12 7.6v.2', shut: 'M6 6l12 12M18 6 6 18', all: 'M4 7h16M4 12h16M4 17h16' };
export const face = (b, art, word, key) => { const k = { kb: key?.[0], pad: key?.[1] }[In.mode], h = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${DRAW[art]}"/></svg><span>${word}</span>${k ? `<kbd>${k}</kbd>` : ''}`; if (b.h9 !== h) { b.h9 = h; b.innerHTML = h; } };
/* the way out in the corner. It is there on every screen that you may leave without choosing. does: what leaving does, or nothing */
export const exit = (does, say) => { const b = $('pickx'); b.hidden = !does; b.onclick = does || null; b.setAttribute('aria-label', say || 'Close'); if (does) face(b, 'shut', '', ['Esc']); };
let all = 0; const paint = () => { $('pick').classList.toggle('all', !!all); face($('det'), 'info', all ? 'Less' : 'Details', ['Q']); };
export const toggle = () => { all = !all; paint(); }, open = () => { $('pick').classList.remove('look'); paint(); }, key = ['R', 'Y'];
export function init() { const p = $('pick'), look = () => p.classList.add('look'); p.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) look(); }); $('cards').addEventListener('focusin', e => { if (e.relatedTarget?.closest?.('#pick')) look(); }); $('det').onclick = toggle; }
