// Your powers and their slots: what the strip under the cards shows, the marks NEW, UPGRADE and SWAP, and the question which power leaves.
// The rule: nothing you own ever leaves without you pointing at it. Hitting Space there keeps everything.
import { MUT, RARE } from './powers.js';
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
  d.innerHTML = `<p>Your powers <b>${l.length} of ${Math.max(n, l.length)}</b>${l.length >= n ? '<span>Full. Now make them stronger</span>' : ''}</p><ul>${l.map(m => `<li style="--r:${RARE[m.r][1]}">${X.pic(m.id)}<em>${m.lv || 1}</em><u>${MUT[m.id][2]}</u></li>`).join('')}${'<li class="none"></li>'.repeat(Math.max(0, n - l.length))}</ul>`; $('cards').after(d);
}
/* the second step of a swap: your own powers as cards */
let old = null; export const asking = () => old, stop = () => { old = null; };
export function ask(c, deck, cards) {
  old = { c, deck, cards, h: $('pickh').textContent, p: $('pickp').innerHTML, col: $('pickh').style.color }; $('mine9')?.remove(); $('pick').classList.add('ask9'); $('pickh').style.color = ''; $('pickh').textContent = 'Which power leaves?';
  $('pickp').innerHTML = `<span class="in9" style="--r:${RARE[c.r][1]}">${X.pic(c.id)}<span><b>${MUT[c.id][2]}</b> takes its place and keeps its level</span></span>`; return leave(c.swap).map(m => ({ id: m.id, r: m.r, gone: 1 }));
}
export function back() { const o = old; old = null; $('pick').classList.remove('ask9'); if (o) { $('pickh').textContent = o.h; $('pickp').innerHTML = o.p; $('pickh').style.color = o.col; } return o; }
export function card(c, i) { const m = me.mut.find(q => q.id === c.id), [f, , n, t] = MUT[c.id], w = old && weakest(old.c.swap)?.id === c.id; return `<button class="evo gone9 r${m.r}" data-i="${i}" style="--r:${RARE[m.r][1]};--f:${FAM[f].css}"><i>${i + 1}</i>${X.pic(c.id)}<b>${n}</b><u>${RARE[m.r][0]}, level ${m.lv || 1}</u><span>${t}</span><em>${w ? 'Your weakest power' : 'Give this one up'}</em></button>`; }
export const keep = () => 'Keep my powers' + (In.mode === 'kb' ? ' (R or Space)' : X.key());
/* once, when the last slot fills */
export const told = () => { if (full()) setTimeout(() => G.playing() && G.tip('full9', 'All your slots are full', 'From now on cards make your powers stronger. A card marked Swap always asks which one leaves'), 6500); };
