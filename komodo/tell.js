// What a power says about itself on a card: one number, what the number is, and the stat it grows with. Worked out with the same functions the game hits with.
import { STATS, SCALE } from './rules.js';
import { MUT, COEF, PER, lvl, cap, soft, titanK, K9, VAMP, MAXLV } from './powers.js';
import * as FU from './fuse.js';
const pc = v => (v < .1 ? +(v * 100).toFixed(1) : Math.round(v * 100)) + '%', x1 = v => 'x' + v.toFixed(1), R0 = v => v < 10 ? v.toFixed(1) : Math.round(v) + '', min = Math.min;
/* powers whose number is not damage of their own. The stat is what their bite or tail or health grows with, '' means only the level */
const SAY = {
  hydra: ['str', () => pc(.65 * soft('hydra', 2.1)), 'of the bite, once more'], blink: ['str', () => pc(.5 * lvl('blink')), 'harder next bite'], phase: ['', () => pc(.3 * soft('phase', 2.1, 1)), 'chance to dodge'], warp: ['', () => (3 + 2 * cap('warp')).toFixed(1) + ' s', 'of slow time'],
  rift: ['str', () => pc(.25 * lvl('rift')), 'harder bite after the jump'], titan: ['str', () => pc(.25 * titanK()), 'more damage'], spiked: ['str', () => x1(1 + lvl('spiked')), 'tail damage'], heart: ['tou', () => pc(.035 * soft('heart', 2.1, 1)), 'of your health back for each bite'],
  berserk: ['str', () => pc(.5 * .75 * soft('berserk', 2.1)), 'more damage at half health'], raptor: ['', () => pc(1 - 1 / (1 + cap('raptor'))), 'less stamina used'], vampire: ['', () => pc(VAMP()), 'of your health a second while you bite'], ghost: ['str', () => x1(2 + lvl('ghost')), 'first bite'],
  lucky: ['', () => pc(soft('lucky', 2.3) / 6), 'chance for a power egg'], armor: ['', () => (11 / cap('armor')).toFixed(1) + ' s', 'until the ice is back'] };
let me, G; export const init = g => { G = g; me = g.me; }, statOf = id => SAY[id] ? SAY[id][0] : SCALE[MUT[id][0]];
/* f, as if you had the power at this rarity and level: family bonus and the strength of its rarity are in it */
const as = (id, r, lv, f) => { const old = me.mut, q = { id, r, lv, cd: 0 }; me.mut = old.some(m => m.id === id) ? old.map(m => m.id === id ? q : m) : [...old, q]; try { return f(); } finally { me.mut = old; } }, name = s => s ? `<b class="st" style="color:${STATS[s].c}">${STATS[s].n}</b>` : 'every level';
/* [number, what it is] */
export const num = (id, r, lv = 1) => as(id, r, lv, () => SAY[id] ? [SAY[id][1](), SAY[id][2]] : [R0(K9(id)), 'damage' + (PER[id] || '')]);
/* one sentence, for the note after you got it */
export const tell = (id, r, lv = 1) => { const n = num(id, r, lv); return `<b class="dm">${n[0]}</b> ${n[1]}. Grows with ${name(statOf(id))}`; };
/* the two lines on a card. old: what you have today, or null. best: the next level */
export function lines(id, r, lv, old) { const n = num(id, r, lv), o = old && num(id, old.r, old.lv)[0], up = lv < MAXLV && num(id, r, lv + 1)[0]; return `<span class="num${o ? ' up' : ''}">${o && o !== n[0] ? `<s>${o}</s> ` : ''}<b>${n[0]}</b> ${n[1]}</span><span class="gr">Grows with ${name(statOf(id))}${up && up !== n[0] ? `. Next level: ${up}` : ''}</span>`; }
export const share = (id, r, lv) => as(id, r, lv, () => COEF[id] ? `${Math.round(COEF[id] * lvl(id))}% ${STATS[SCALE[MUT[id][0]]].n} as damage${PER[id] || ''}` : '');

const wild = id => id === 'war' && !G.frenzy() ? 1.5 : 1; // Warblood only bursts in a frenzy, which makes all damage half as big again
const FS = { blood: [() => pc(FU.HEAL()), 'of your health for every bite'], glacier: [() => pc(FU.HIDE()), 'less damage taken'], soul: [() => '1%', 'stronger for every kill'] };
export const fnum = id => { const old = me.fuse; if (!old.includes(id)) me.fuse = [...old, id]; try { return FS[id] ? [FS[id][0](), FS[id][1]] : [R0(FU.K(id) * wild(id)), 'damage' + ({ napalm: ' a second', snakes: ' a bite', halo: ' twice a second' }[id] || '')]; } finally { me.fuse = old; } };
export const flines = id => { const n = fnum(id); return `<span class="num"><b>${n[0]}</b> ${n[1]}</span><span class="gr">${FS[id] ? '' : `${Math.round(FU.BASE[id] * FU.ripe(id) * wild(id) * 100)}% of your ${FU.stats9(id).map(name).join(' or ')}${FU.stats9(id).length > 1 ? ', the higher one' : ''}. `}Grows with ${id === 'soul' ? 'every kill' : 'both parent powers'}</span>`; };
/* on a stat card: what you own that one more point makes stronger. v: points now */
export const mine = (k, v) => { const l = me.mut.filter(m => statOf(m.id) === k).map(m => MUT[m.id][2]); return l.length ? `<em class="mine">${l.slice(0, 2).join(', ')}${l.length > 2 ? ` and ${l.length - 2} more` : ''}: ${k === 'tou' && me.mut.every(m => statOf(m.id) !== 'tou' || m.id === 'heart') ? 9 : Math.round(14 / (1 + .14 * v))}% stronger</em>` : ''; };
