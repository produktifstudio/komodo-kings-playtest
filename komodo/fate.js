// Your hand on the cards. Two swaps in every life, one more for every island, and one power you may ban so that it never comes up again in this life.
import * as A from './sound.js';
import { In } from './input.js';
import { MUT } from './powers.js';
import * as CR from './cores.js';
import * as SP from './shop.js'; import * as CD from './cards.js';
const $ = i => document.getElementById(i);
let G, me, X, mode = 0, was = null; export const init = (g, x) => { G = g; me = g.me; X = x; };
/* swap9: how often you may still deal again, bans9: how many bans are left, ban9: what is banned. An instinct has an @ in front, some share their name with a power */
export const fresh = () => ({ swap9: 2, bans9: 1, ban9: [], mast9: 0 });
/* what the nest adds */
export const born = () => { me.swap9 = 2 + X.n('dice'); me.bans9 = 1 + X.n('ban'); };
export const add = n => { me.swap9 = (me.swap9 || 0) + n; }, swaps = k => ['egg', 'evo', 'core', 'fork', 'wild'].includes(k) && !me.lab ? me.swap9 || 0 : 0;
export const use = () => { me.swap9 = Math.max(0, (me.swap9 || 0) - 1); };
export const out = () => (me.ban9 || []).filter(k => k[0] !== '@'), gone = k => !!me.ban9?.includes('@' + k);
export const word = (n, free) => free ? 'Deal again, free' : `Deal again, ${n} left`;
/* ---------- the ban ---------- */
const may = k => ['egg', 'evo', 'core'].includes(k) && (me.bans9 || 0) > 0 && !me.lab && G.saved.d.runs > 0;
export const on = () => !!mode;
export function button(k) { const b = $('banb'); if (k === 'shop') { SP.button(b); return; } b.hidden = !may(k); CD.face(b, mode ? 'back' : 'ban', mode ? 'Keep them all' : `Ban ${k === 'core' ? 'an instinct' : 'a power'}, ${me.bans9} left`, ['B', 'B']); if (mode || k !== 'swap') CD.exit(mode ? () => toggle(k) : null, 'Keep them all'); $('pick').classList.toggle('ban9', !!mode); }
export function off() { if (!mode) return; mode = 0; $('pick').classList.remove('ban9'); if (was) { $('pickh').textContent = was[0]; $('pickp').innerHTML = was[1]; $('pickh').style.color = was[2]; was = null; } }
export function toggle(k) { if (k === 'shop') { X.leave(); return; } if (mode) { off(); button(k); return; } if (!may(k)) return; was = [$('pickh').textContent, $('pickp').innerHTML, $('pickh').style.color]; mode = 1; $('pickh').style.color = ''; $('pickh').textContent = 'Which one never comes back?'; $('pickp').innerHTML = 'It is gone for this whole life, and another card takes its place'; A.gong([3, 0], .16); button(k); $('cards').firstElementChild?.focus({ preventScroll: true }); }
/* true: this card is banned now. What you own already, a fusion and a hidden power stay */
export function ban(c, k, own) { const id = k === 'core' ? '@' + c : c.id; if (k !== 'core' && (c.fuse || !id || own(id) || !MUT[id])) { A.play('dig', .5, 1.4); return false; } me.bans9--; (me.ban9 ||= []).push(id); off(); A.shatter?.(.7); G.side(`${k === 'core' ? CR.LIST[c][0] : MUT[id][2]} is banned for this life`, '#ff8a5c'); return true; }
export const lines = () => me.ban9?.length ? [['Banned', me.ban9.map(k => k[0] === '@' ? CR.LIST[k.slice(1)]?.[0] : MUT[k]?.[2]).filter(Boolean).join(', '), '#ff8a5c']] : [];
