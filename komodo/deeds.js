// What opens by a deed and then belongs to every life after it: six relics and five instincts. The special eggs work the same way (brood.js).
// None of it makes the game easier by itself. It makes the next life different, and that is what the nest used to miss.
import * as A from './sound.js';
import * as RL from './relics.js';
import * as CR from './cores.js';
import * as VG from './voyage.js';
import { FAM } from './gear.js';
const { min, max } = Math;
/* [relic or core, the deed, how often, of what]. The names and what they do stand in relics.js and cores.js */
export const LOCK = {
  claw: ['relic', 'Kill a King that never hit you', 1],
  skin: ['relic', 'Kill a champion that never hit you', 1],
  warm: ['relic', 'Crack 8 power eggs in one life', 8, 'eggs'],
  moth: ['relic', 'Live through one more night after a giant', 1],
  pearl: ['relic', 'Carry two curses at once', 2, 'curses'],
  bell: ['relic', 'Reach the third island', 3, 'islands'],
  stand: ['core', 'Kill a King with less than a quarter of your health left', 1],
  blood: ['core', 'Use powers 100 times in one life', 100, 'times'],
  crowd: ['core', 'Kill 25 in a row', 25, 'kills'],
  starve: ['core', 'Kill a herd leader while your belly is almost empty', 1],
  crown: ['core', 'Win on Danger 1 or higher', 1] };
export const IDS = Object.keys(LOCK);
let G, me, X, D, wait = 0, queue = []; export const init = (g, x) => { G = g; me = g.me; X = x; D = g.saved.d; for (const k of ['deed9', 'deedn']) if (!D[k] || typeof D[k] !== 'object' || Array.isArray(D[k])) D[k] = {}; };
export const fresh = () => { queue = []; return { dd9: {}, hot9: '' }; };
/* may it turn up? Everything that is not on the list always may. The daily egg is the same for everybody, so nothing extra there */
export const open = k => !Object.hasOwn(LOCK, k) || !!D?.deed9?.[k] && !me.daily9 && !X.demo();
const off = () => !D || !me || me.lab || X.demo();
export const face = k => LOCK[k][0] === 'relic' ? [RL.LIST[k][0], RL.LIST[k][1], k, RL.LIST[k][3]] : [CR.LIST[k][0], CR.LIST[k][1], CR.LIST[k][2], CR.LIST[k][3]];
export const count = () => IDS.filter(k => D?.deed9?.[k]).length;
/* v: how far you are in this life */
export function up(k, v = 1) { if (off() || D.deed9[k]) return; me.dd9 ||= {}; if (v > (D.deedn[k] || 0)) D.deedn[k] = v; me.dd9[k] = max(me.dd9[k] || 0, v); if (v < LOCK[k][2]) return; D.deed9[k] = 1; G.saved.save(); queue.push(k); wait = max(wait, 2.2); (me.new9 ||= []).push(k); }
const more = k => up(k, (me.dd9?.[k] || 0) + 1);
export function on(k, v, o) {
  if (off()) return; if (k === 'egg') more('warm'); else if (k === 'power') more('blood'); else if (k === 'combo') up('crowd', v);
  else if (k === 'kill' && o) { if (v === 'king') { if (!o.did9) up('claw'); if (me.hp < me.max * .25) up('stand'); } if (o.champ && !o.did9 && o.title !== 'False egg') up('skin'); if (o.alpha && me.hunger < 25) up('starve'); }
}
/* once a second for what is simply true, and the news when there is room for it */
let tick = 0; export function step(dt) {
  if (off() || !G.playing()) return; if ((tick -= dt) < 0) { tick = 1; if (me.curse.length) up('pearl', me.curse.length); up('bell', me.world); }
  if (!queue.length || (wait -= dt) > 0) return; const k = queue.shift(), [n, , art, el] = face(k), rel = LOCK[k][0] === 'relic', p = me.pos; wait = 7;
  G.banner(`${n} unlocked`, rel ? 'This one is yours. From now on it can turn up in every life' : 'It waits among your next instincts, in this life and every other', 1); A.gong([0, 4, 7, 12, 16, 19], .26); G.fx.sky(p.x, p.z, FAM[el].c, 1.2); G.shake(.5); G.stop(.35); if (rel) G.later(1.1, () => RL.gift(k)); else me.hot9 = k;
}
/* the list under the nest, and the one line on the end screen that says what was close */
const row = k => { const [n, t, art, el] = face(k), [, deed, of, unit] = LOCK[k], done = !!D.deed9[k], b = min(of, D.deedn[k] || 0); return `<li class="${done ? 'got' : ''}">${VG.medal(art, el, done ? 2 : 0)}<div><b>${n}</b><span>${done ? t : deed}</span>${done || of < 2 ? '' : `<em>Best: ${b} of ${of} ${unit}</em>`}</div></li>`; };
export const html = () => `<h3>Unlocks <em>${count()} of ${IDS.length}</em></h3><p>A deed opens them once, and then they can turn up in every life</p><ul>${[...IDS].sort((a, b) => !!D.deed9[a] - !!D.deed9[b]).map(row).join('')}</ul>`;
/* how much of it you had. The island you start on is no step towards the third one */
const part = (k, v) => k === 'bell' ? max(0, v - 1) / 2 : v / LOCK[k][2];
/* for the home screen: the lock that is closest, measured by your best life */
export const aim = () => { if (!D || X.demo()) return ''; const k = IDS.filter(k => !D.deed9[k]).sort((a, b) => part(b, D.deedn[b] || 0) - part(a, D.deedn[a] || 0))[0]; if (!k) return ''; const [, deed, of, unit] = LOCK[k], v = min(of, D.deedn[k] || 0); return `Next unlock, ${face(k)[0]}: ${deed[0].toLowerCase() + deed.slice(1)}${of > 1 && v > (k === 'bell' ? 1 : 0) ? `. Your best is ${v} of ${of}` : ''}.`; };
export function nextHTML() {
  if (off() || me.daily9) return ''; const won = (me.new9 || []).at(-1); if (won) { const [n, t, art, el] = face(won); return `<li class="won dd">${VG.medal(art, el, 2)}<div><u>Unlocked for good</u><b>${n}</b><span>${t}</span></div></li>`; }
  const l = IDS.filter(k => !D.deed9[k]).map((k, i) => [k, part(k, me.dd9?.[k] || 0), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2])[0]; if (!l) return ''; const [k, q] = l, [n, , art, el] = face(k), [, deed, of, unit] = LOCK[k];
  return `<li class="dd">${VG.medal(art, el, 0)}<div><u>Next unlock</u><b>${n}</b><span>${deed}</span>${of > 1 ? `<div class="b"><b style="transform:scaleX(${min(1, q).toFixed(3)})"></b></div><em>${min(of, me.dd9?.[k] || 0)} of ${of} ${unit}</em>` : ''}</div></li>`;
}
