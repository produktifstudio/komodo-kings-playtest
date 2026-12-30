// How far this life came: one line on the death screen with every step of an island on it, where you fell and what was missing. Only real numbers.
import { FORMS } from './rules.js';
let me, X; export const init = (g, x) => { me = g.me; X = x; };
/* the steps in the order they really happened. What is still to come stands behind them in its usual order */
const USUAL = ['e1', 'e2', 'k1', 'e3', 'k2', 'k3', 'g'], LATE = ['k1', 'k2', 'k3', 'g'];
const NAME = { e1: FORMS[1].name, e2: FORMS[2].name, e3: FORMS[3].name, k1: 'King 1', k2: 'King 2', k3: 'King 3', g: 'Giant' }, NTH = { k1: 'the first King', k2: 'the second King', k3: 'the last King', g: 'the giant' };
const all = () => me.world > 1 ? LATE : USUAL, has = k => k === 'g' ? !!me.won : k[0] === 'k' ? me.kings >= +k[1] : me.form >= +k[1];
/* call it after every King and every evolution */
export const note = () => { const w = me.way9 ||= []; for (const k of all()) if (has(k) && !w.includes(k)) w.push(k); }, mark = () => { note(); X.far?.(base(me.world) + all().filter(has).length); };
const list = () => { note(); const a = all(), d = me.way9.filter(k => a.includes(k)); return [d, a.filter(k => !d.includes(k))]; };
/* the big one you were fighting, if you did hurt it */
const foe = () => [X.king(), X.titan()].find(b => b && !b.dead && b.state !== 'gone' && b.hp > 0 && b.hp < b.max * .995);
/* how much of the next step you had */
function share(k) {
  if (!k) return 1; const f = foe(); if (k[0] !== 'e') return f && (k === 'g') === (f === X.titan()) ? 1 - f.hp / f.max : 0;
  const n = +k[1], a = FORMS[n - 1].at, b = FORMS[n].at; return Math.min(.97, Math.max(0, (me.level - a + Math.min(1, me.xp / X.need())) / (b - a)));
}
const base = w => w < 2 ? 0 : 7 + 4 * (w - 2);
/* what was missing, in one short sentence */
function short(k) {
  const f = foe(); if (f) return `${f.title || f.K.name} had ${Math.max(1, Math.ceil(f.hp / f.max * 100))}% left`; if (!k) return '';
  if (k[0] !== 'e') return `Next: ${NTH[k]}`; const n = FORMS[+k[1]], l = n.at - me.level; return l > 1 ? `${l} levels from ${n.name}` : me.xp < X.need() * .01 ? `One level from ${n.name}` : `${Math.max(1, Math.round((1 - Math.min(.99, me.xp / X.need())) * 100))}% of a level from ${n.name}`;
}
export function html(d) {
  const [done, todo] = list(), l = [...done, ...todo], n = l.length, x = done.length + share(todo[0]), at = base(me.world) + x, best = d.far || 0; d.far = Math.max(best, at);
  const pos = v => (100 * Math.min(1, v / n)).toFixed(1), b = best - base(me.world), first = best < .01, rec = !first && at > best + .02;
  return `<div class="bar"><i style="--w:${pos(x) / 100}"></i>${l.map((k, i) => `<s class="${i < done.length ? 'on' : ''} ${k[0]}" style="left:${pos(i + 1)}%"><em>${NAME[k]}</em></s>`).join('')}${!rec && !first && b > 0 && b <= n && b > x + .04 ? `<u class="best" style="left:${pos(b)}%"></u>` : ''}<u class="here" style="left:${pos(x)}%"></u></div><p><b>${short(todo[0])}</b><span>${rec ? 'Farther than ever before' : first ? '' : b > n ? `Your best life reached island ${2 + Math.floor((best - 7) / 4)}` : b > x + .04 ? 'The white line is your best life' : ''}</span></p>`;
}
