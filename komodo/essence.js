// What you keep of the animals you eat. An animal of an element leaves a very small, lasting trace of it in you.
// Big ones leave more, mutants twice as much, and every trace counts a little less than the one before. So hunting for one element pays, and never decides a fight alone.
import { FAM } from './gear.js';
import { of } from './affin.js';
import * as A from './sound.js'; import * as RL from './relics.js';
/* for each element: what it changes, its word, and the most it can ever give */
export const GIVES = { ember: ['bite', 'bite', .13], storm: ['run', 'speed', .07], frost: ['hide', 'armor', .11], beast: ['hp', 'health', .13], venom: ['pois', 'poison', .26], void: ['crit', 'crit chance', .06], spirit: ['pow', 'powers', .13] };
const EL = Object.fromEntries(Object.entries(GIVES).map(([f, q]) => [q[0], f])), SLOW = 34; // after this many points you have 63% of the most. A normal life has 10 to 13 points in its best element after ten minutes and about 40 after twenty, somebody who farms one element twice that: 4%, 9% and 12% bite
/* points an animal is worth. A deer is one */
const SIZE = { piglet: .6, fawn: .6, dog: .8, calf: .6, deer: 1, boar: 1.2, eagle: 1.2, rival: 2, cow: 1.8, tiger: 2.4, lion: 2.4, lioness: 2, bull: 2.4, buffalo: 2.6, ptero: 2.6, trex: 5, king: 8, cinder: 2 }, SMALL = new Set(['rat', 'chick', 'chicken']);
export const RANK = [5, 14, 28, 50], ROMAN = ['', 'I', 'II', 'III', 'IV']; // points for each rank of blood
let G, me; export const init = g => { G = g; me = g.me; };
const pts = f => me.ess?.[f] || 0, val = (f, p) => GIVES[f][2] * (1 - Math.exp(-p / SLOW)), rank = p => RANK.filter(q => p >= q).length;
/* how much of a thing you have gained: add('bite') is .05 for 5% */
export const add = k => (me?.ess && EL[k] ? val(EL[k], pts(EL[k])) : 0) + RL.add(k), k = q => 1 + add(q);
const pc = v => (v * 100 < 9.95 ? (v * 100).toFixed(1) : String(Math.round(v * 100))).replace(/\.0$/, '');
/* you finished one. Returns what it left, for the text beside you */
export function eat(b) {
  const f = of(b); if (!f || SMALL.has(b.kind) || b.K.man || me.lab) return null; me.ess ||= {}; const was = pts(f), now = was + (SIZE[b.kind] ?? (b.K.nat ? 6 : 1)) * (b.mut || b.alpha ? 2 : 1), a = val(f, was), z = val(f, now), r = rank(now); me.ess[f] = +now.toFixed(2);
  G.say(me.pos, `+${pc(z - a)}% ${GIVES[f][1]}`, FAM[f].css, 21, 2); G.event('blood', f); if (r > rank(was)) { const p = me.pos; G.fx.ring(p.x, p.z, 1.6 + me.size, FAM[f].c, .6); for (let i = 0; i < 26; i++) { const w = i * .24; G.fx.spark(p.x + Math.sin(w) * me.size * .8, p.y + .2, p.z + Math.cos(w) * me.size * .8, FAM[f].c, { v: .5, up: 2.2, size: .3 }); } A.gong([0, 3, 7, 10].slice(0, r + 1), .14); G.banner(`${FAM[f].name} blood ${ROMAN[r]}`, `${GIVES[f][1][0].toUpperCase() + GIVES[f][1].slice(1)} +${pc(z)}% from the animals you ate`, 1); }
  return f; }
/* for the pause page: [element, "Ember blood II", "+5% bite"] */
export const list = () => Object.keys(GIVES).filter(f => pts(f) > 0).sort((a, b) => pts(b) - pts(a)).map(f => [f, `${FAM[f].name} blood ${ROMAN[rank(pts(f))]}`.trim(), `+${pc(val(f, pts(f)))}% ${GIVES[f][1]}`]);
