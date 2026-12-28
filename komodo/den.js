// What stays when a life is over: bones, and what you build from them in the nest. Below: the daily egg, ten minutes on an island that is the same for everybody that day.
import * as A from './sound.js';
import * as VG from './voyage.js';
import { BIOMES } from './island.js';
import { MUT, IDS } from './powers.js';
import { STATS } from './rules.js';
const $ = i => document.getElementById(i), { min, max, floor } = Math;
/* [name, what one step does, steps, price of the first step, drawing, element of its light]. Every step costs one price more than the one before */
export const NEST = {
  shell: ['Thick eggshell', '4% more health', 5, 6, 'n_shell', 'frost'],
  tooth: ['Milk teeth', 'Bites hit 4% harder', 5, 6, 'n_tooth', 'beast'],
  grow: ['Good yolk', 'Grow 5% faster', 5, 8, 'n_grow', 'ember'],
  start: ['Slow hatching', 'Hatch one level older', 2, 14, 'n_start', 'venom'],
  dice: ['Loaded dice', 'Swap the cards of an egg once', 1, 30, 'n_dice', 'storm'],
  relic: ['Buried treasure', 'Hatch with a relic', 2, 25, 'n_relic', 'spirit'],
  life: ['Stubborn blood', 'Come back from death once per life', 1, 70, 'c_life', 'beast'],
  slot: ['Big skull', 'Carry one more power', 1, 90, 'c_slot', 'void'] };
let G, me, X, D; export const init = (g, x) => { G = g; me = g.me; X = x; D = g.saved.d; D.den ||= {}; D.bones ||= 0; D.day9 ||= {}; };
const lv = k => min(NEST[k][2], D?.den?.[k] | 0), price = k => NEST[k][3] * (lv(k) + 1);
/* what you own of it in this life. The daily egg is the same for everybody, so the nest does not count there, and neither does it in the free demo */
export const n = k => !D || me.daily9 || me.lab || X.demo() ? 0 : lv(k);
export const bite = () => 1 + .04 * n('tooth'), hp = () => 1 + .04 * n('shell'), xp = () => (1 + .05 * n('grow')) * (me.daily9 ? 2 : 1);
/* what a life was worth */
export const worth = () => floor(me.level + 5 * ((me.kings || 0) + 3 * (me.world - 1)) + 20 * (me.world - 1) + (me.won ? 20 : 0) + 3 * (me.champN9 || 0));
/* the end of a life: the bones are yours, once */
export function pay() { if (me.lab || me.paid9 || X.demo()) return 0; const v = me.daily9 ? daily().done === today() ? 0 : 15 : worth(); me.paid9 = 1; if (me.daily9) daily().done = today(); D.bones += v; G.saved.save(); return v; }
const open9 = () => Object.keys(NEST).filter(k => lv(k) < NEST[k][2]), can = () => open9().some(k => price(k) <= D.bones);
export const label = b => { b.innerHTML = `Nest <em class="bn">${D.bones}</em>`; b.classList.toggle('hot9', can()); b.hidden = X.demo(); };
/* once a life has hatched */
export function born() { for (let i = 0; i < n('start'); i++) X.older(); for (let i = 0; i < n('relic'); i++) X.relic(); }
export function rise() { if (me.lab || !n('life') || me.up9 === 1) return false; me.up9 = 1; VG.up('STUBBORN BLOOD', .5); return true; }

/* ---------- the nest: spending bones ---------- */
export function draw() {
  $('denb').innerHTML = `${VG.medal('bones', 'spirit')}<b>${D.bones}</b> bones`;
  $('dens').innerHTML = Object.keys(NEST).map(k => { const [a, t, m, , p, f] = NEST[k], l = lv(k), full = l >= m, c = price(k); return `<button data-n="${k}" class="${full ? 'full' : c <= D.bones ? 'can' : 'no'}">${VG.medal(p, f, full ? 2 : l ? 1 : 0)}<div><b>${a}</b><span>${t}</span><i>${Array.from({ length: m }, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i></div><em>${full ? 'Done' : c}</em></button>`; }).join('');
}
export function click(e) { const b = e.target.closest('[data-n]'), k = b?.dataset.n; if (!k || lv(k) >= NEST[k][2]) return; if (price(k) > D.bones) { A.play('dig', .4, 1.5); return; } D.bones -= price(k); D.den[k] = lv(k) + 1; G.saved.save(); A.gong([0, 4, 7, 12], .22); draw(); $('dens').querySelector(`[data-n="${k}"]`)?.focus({ preventScroll: true }); X.changed(); }

/* ---------- the daily egg ---------- */
export const LONG = 600; const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, daily = () => D.day9, seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const before = s => { const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d - 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
export function plan(day = today()) { let s = seedOf('komodo' + day); const r = k => { s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 >>> 0; return s % k; }, B = Object.keys(BIOMES), p = IDS.filter(i => MUT[i][1] < 2 && i !== 'phoenix'), id = p[r(p.length)], o = p.filter(i => MUT[i][0] !== MUT[id][0]); return { day, land: B[r(B.length)], seed: 100 + r(9000), id, two: o[r(o.length)], stat: Object.keys(STATS)[r(Object.keys(STATS).length)], twist: Object.keys(VG.TWIST)[r(Object.keys(VG.TWIST).length)] }; }
export const button = b => { const d = daily(), p = plan(), done = d.last === p.day; b.hidden = X.demo(); b.innerHTML = `${VG.medal('day', 'ember', 2)}<span><b>Daily egg</b><small>${done ? `Your best today: ${d.best}` : `10 minutes on ${BIOMES[p.land].name}. ${VG.TWIST[p.twist][0]}`}${d.row > 1 ? `. ${d.row} days in a row` : ''}</small></span>`; };
/* the time is up, or somebody got you: the score of the day */
export function result() { const d = daily(), t = me.daily9, s = me.score; if (d.last !== t) { d.row = d.last === before(t) ? (d.row || 0) + 1 : 1; d.last = t; d.best = 0; } const rec = s > d.best; if (rec) d.best = s; G.saved.save(); return { s, rec, best: d.best, row: d.row, text: `Komodo Kings, daily egg ${t}: ${s} points, level ${me.level}${me.left9 <= 0 ? ', made it to the end' : ''}. Can you beat that?` }; }
let shown = ''; export function step(dt) { const e = $('clk'); if (!me.daily9) { if (shown) { shown = ''; e.hidden = true; } return; } if (G.playing() && me.hp > 0 && me.left9 > 0 && (me.left9 -= dt) <= 0) { me.left9 = 0; X.over(); } const s = Math.ceil(max(0, me.left9)), t = `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (t !== shown) { shown = t; e.hidden = false; e.textContent = t; e.classList.toggle('late', s <= 30); if (s <= 10 && s > 0) A.pip?.(.4); } }
