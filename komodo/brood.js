// The special eggs. Each breed is a look the body can already make (a colour, a skin, one small part), one small advantage and one small drawback.
// They differ in style, not in strength: tools/test/book.py fair lets a scripted player live with each of them.
// line: the bloodline it leans to (worth about three rats, so what you eat still decides). shell: the two colours of the egg. nub: a small part (place, part, size) that
// makes way as soon as an evolution grows a real one there, and that does nothing for you
// do: hp health, run speed, dash what a dash costs, hear how far animals notice you, bite, pow powers, pois poison, hunger how fast it falls, breath how fast stamina returns: all 1 is normal. crit is added
// deed: how to earn the egg. n: how often. demo: can be done in the free demo
import { BASE } from './evo/genes.js';
export const BROOD = {
  sky: { name: 'Skycrest', line: 'bird', shell: ['#dfe9ef', '#4f7f9e'], tint: [.86, 1.02, 1.22], nub: ['crown', 'crest', .7], do: { dash: .85, hp: .93 }, good: 'Dashes cost 15% less', bad: '7% less health', deed: 'Eat 10 birds in one life', n: 10, unit: 'birds', demo: 1 },
  sun: { name: 'Sunscale', line: 'stag', shell: ['#f6dfa0', '#c07a18'], tint: [1.75, 1.32, .72], nub: ['tail', 'fan', .8], do: { hunger: .8, run: .97 }, good: 'Hunger falls 20% slower', bad: '3% slower', deed: 'Catch a golden animal', n: 1, demo: 1 },
  grass: { name: 'Grasstail', line: 'boar', shell: ['#b9c98a', '#3f5a22'], tint: [.72, 1.14, .52], nub: ['back', 'quills', .8], do: { run: 1.04, breath: .88 }, good: '4% faster', bad: 'Stamina returns 12% slower', deed: 'Shake off 5 predators in one life', n: 5, unit: 'predators', demo: 1 },
  night: { name: 'Nightling', line: 'fang', shell: ['#2b2a3a', '#7f86c8'], tint: [.17, .19, .36], nub: ['back', 'sail', .7], do: { hear: .85, bite: .96 }, good: 'Animals notice you 15% later', bad: 'Bites 4% softer', deed: 'Survive a night at level 3 or lower', n: 1, demo: 1 },
  scar: { name: 'Scarback', line: 'bull', shell: ['#c9a48c', '#6d2a1e'], tint: [1.05, .42, .32], nub: ['crown', 'bull', 1.5], do: { bite: 1.05, hunger: 1.2 }, good: 'Bites 5% harder', bad: 'Hunger falls 20% faster', deed: 'Beat an adult komodo before your second evolution', n: 1, demo: 1 },
  patch: { name: 'Patchwork', line: 'boar', shell: ['#e8dcc4', '#8a4f2c'], tint: [.98, .92, .92], nub: ['crown', 'tusk', 1.2], do: { hp: 1.08, dash: 1.2 }, good: '8% more health', bad: 'Dashes cost 20% more', deed: 'Wear parts of four different animals at once', n: 4, unit: 'animals' },
  rot: { name: 'Rotfang', line: 'venom', shell: ['#aebf4a', '#3a2f52'], tint: [.80, 1.10, .62], nub: ['crown', 'hood', .7], do: { pois: 1.25, bite: .97 }, good: 'Your poison is 25% stronger', bad: 'Bites 3% softer', deed: 'Beat a King as a Hydra', n: 1 },
  coal: { name: 'Coalheart', line: 'dragon', shell: ['#1d1716', '#ff5a1c'], tint: [.62, .34, .30], nub: ['crown', 'horns', .7], do: { pow: 1.08, hp: .93 }, good: 'Powers hit 8% harder', bad: '7% less health', deed: 'Kill the Colossus', n: 1 },
  far: { name: 'Farborn', line: 'stag', shell: ['#eef7fb', '#86b9d4'], tint: [1.85, 1.95, 2.15], nub: ['back', 'plume', 1.1], do: { crit: .03, run: .97 }, good: '3% more critical hits', bad: '3% slower', deed: 'Win on a second island in one life', n: 2, unit: 'islands' },
  knight: { name: 'Tin Knight', line: 'bull', shell: ['#cfd3d8', '#9a6a22'], tint: [1, 1, 1], nub: ['crown', 'helm', 1], do: { hp: 1.10, breath: .88 }, good: '10% more health', bad: 'Stamina returns 12% slower', deed: 'Survive two nights in one life', n: 2, unit: 'nights', demo: 1, film: 1 } };
/* film: a body for clips only, no egg of it lies in the nest */
export const BIDS = Object.keys(BROOD).filter(k => !BROOD[k].film), of = m => m && Object.hasOwn(BROOD, m.breed || '') ? BROOD[m.breed] : null;
let me; export const init = m => { me = m; };
/* one number of the breed you are, or the normal one */
export const BD = (k, d = 1) => of(me)?.do[k] ?? d;
export const lean = m => { const b = of(m); if (b) m.genes.ate[b.line] = m.genes.all[b.line] = 3; };
/* what your body shows: your own genes, plus the small part you were born with while its place is empty */
export function look(m) { const b = of(m), g = m.genes; if (!b) return g; const [s, p, z] = b.nub, free = !g.on[s] && (m.breed === 'knight' || !BASE[m.path]?.[s]), add = (o, v) => free ? { ...o, [s]: v } : o; return { ...g, kid9: m.breed === 'knight', young: .25, nub: free ? s : null, nubK: z, on: add(g.on, p), line: add(g.line, b.line), tier: add(g.tier, 1) }; }
