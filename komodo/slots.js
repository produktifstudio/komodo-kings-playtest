// Your powers and their slots: what the strip under the cards shows, the marks NEW, UPGRADE and SWAP, and the question which power leaves.
// The rule: nothing you own ever leaves without you pointing at it. Hitting Space there keeps everything.
import { MUT, RARE, MAXLV } from './powers.js';
import { FAM } from './gear.js';
import { In } from './input.js';
const $ = i => document.getElementById(i);
let G, me, X; /* X: what play.js lends: slots(), acts(), pic(id), key() */
export const init = (g, x) => { G = g; me = g.me; X = x; };
export const full = () => me.mut.length >= X.slots();
/* 'any': every slot is taken. 'key': there is room, but four powers with a key is the most your paws can hold */
export const need = id => me.mut.some(m => m.id === id) ? '' : MUT[id][4] && X.acts().length >= 4 ? 'key' : full() ? 'any' : '';
export const leave = how => me.mut.filter(m => how !== 'key' || MUT[m.id][4]);
const weight = m => m.r * 4 + (m.lv || 1);
export const weakest = how => [...leave(how)].sort((a, b) => weight(a) - weight(b))[0];
export const mark = c => c.fuse ? '' : c.swap ? '<strong class="tag9 swap">Swap</strong>' : me.mut.some(m => m.id === c.id) ? '<strong class="tag9 up">Upgrade</strong>' : '<strong class="tag9 new">New</strong>';
export const says = c => c.swap ? `<em class="swap9">${c.swap === 'key' ? 'All four keys are taken' : 'Your slots are full'}. You choose which power leaves</em>` : '';
/* under the cards: everything you own, and the slots that are still empty */
export function strip(kind) {
  $('mine9')?.remove(); if (!['egg', 'evo', 'train'].includes(kind) || me.lab) return; const n = X.slots(), l = me.mut, d = document.createElement('div'); d.id = 'mine9';
  d.innerHTML = `<p>Your powers <b>${l.length} of ${Math.max(n, l.length)}</b>${l.length >= n ? `<span>${l.every(m => (m.lv || 1) >= MAXLV) ? 'Full, and all at their highest level' : 'Full. Now make them stronger'}</span>` : ''}</p><ul>${l.map(m => `<li style="--r:${RARE[m.r][1]}">${X.pic(m.id)}<em>${m.lv || 1}</em><u>${MUT[m.id][2]}</u></li>`).join('')}${'<li class="none"></li>'.repeat(Math.max(0, n - l.length))}</ul>`; $('cards').after(d);
}
/* a build you are happy with: when every card would cost you a power or give nothing, one more card lets you say no. It pays with damage, so a no is a choice too. me.mast9: how often you said it */
const MAST = .05, most = l => [...me.mut].sort((a, b) => weight(b) - weight(a))[0], done9 = c => { const m = me.mut.find(q => q.id === c.id); return !!m && !(c.r > m.r) && (m.lv || 1) >= MAXLV; };
export const mast = () => 1 + MAST * (me?.mast9 || 0), top = () => most()?.id, so9 = () => `${Math.round(MAST * 100 * (me.mast9 || 0))}%`;
export const spare = l => me.lab || !me.mut.length || !l.length || !l.every(c => !c.fuse && !c.keep && (c.swap || done9(c))) ? l : [...l.filter(c => c.swap), { keep: 1, r: 3 }];
export const stay = i => `<button class="evo stay9 r3" data-i="${i}" style="--r:#ffd27a;--f:#ffd27a"><i>${i + 1}</i><small class="six9">${me.mut.slice(0, 6).map(m => X.pic(m.id)).join('')}</small><b>Keep my powers</b><u>Nothing leaves</u><span>All your damage grows by ${MAST * 100}%</span>${me.mast9 ? `<em>${so9()} so far</em>` : '<em>Your build stays as it is</em>'}</button>`;
/* the second step of a swap: your own powers as cards */
let old = null; export const asking = () => old, stop = () => { old = null; };
export function ask(c, deck, cards) {
  old = { c, deck, cards, h: $('pickh').textContent, p: $('pickp').innerHTML, col: $('pickh').style.color }; $('mine9')?.remove(); $('pick').classList.add('ask9'); $('pickh').style.color = ''; $('pickh').textContent = 'Which one leaves?';
  $('pickp').innerHTML = `<span class="in9" style="--r:${RARE[c.r][1]}">${X.pic(c.id)}<span><u>Coming in</u><b>${MUT[c.id][2]}</b><small>It keeps the level of the power that leaves</small></span></span>`; return leave(c.swap).map(m => ({ id: m.id, r: m.r, gone: 1 }));
}
export function back() { const o = old; old = null; $('pick').classList.remove('ask9'); if (o) { $('pickh').textContent = o.h; $('pickp').innerHTML = o.p; $('pickh').style.color = o.col; } return o; }
export function card(c, i) { const m = me.mut.find(q => q.id === c.id), [f, , n, t] = MUT[c.id], w = old && weakest(old.c.swap)?.id === c.id; return `<button class="evo gone9 r${m.r}" data-i="${i}" style="--r:${RARE[m.r][1]};--f:${FAM[f].css}"><i>${i + 1}</i>${X.pic(c.id)}<b>${n}</b><u>${RARE[m.r][0]}, level ${m.lv || 1}</u><span>${t}</span>${w ? '<strong class="weak9">Your weakest</strong>' : ''}<em class="out9"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-4-4M20 16H7l4 4"/></svg>Swap out</em></button>`; }
export const keep = () => 'Keep my powers';
/* once, when the last slot fills */
export const told = () => { if (full()) setTimeout(() => G.playing() && G.tip('full9', 'All your slots are full', 'From now on cards make your powers stronger. A card marked Swap always asks which one leaves'), 6500); };
