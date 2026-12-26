// You are what you eat. Every meal feeds a bloodline, and at each evolution the strongest bloodline since the last one
// puts a part of that animal on your body. Four places for parts, so what you hunt in every stage decides what you end up as.
export const SLOTS = ['wings', 'crown', 'back', 'tail'];
// parts: the order in which a bloodline fills the four places. body: the evolution path it leads to
export const LINES = {
  bird: { name: 'Sky', from: 'chicks, jungle fowl and eagles', css: '#9fd8ff', body: 'drake', parts: { wings: 'feather', crown: 'crest', tail: 'fan', back: 'plume' } },
  dragon: { name: 'Dragon', from: 'pterodactyls', css: '#ff8a6a', body: 'drake', parts: { wings: 'leather', crown: 'horns', back: 'sail', tail: 'blade' } },
  stag: { name: 'Stag', from: 'fawns and deer', css: '#d9b27a', body: 'raptor', parts: { crown: 'antler', tail: 'fan', back: 'plume' } },
  bull: { name: 'Bull', from: 'cows, buffalo and bulls', css: '#c98f5e', body: 'goliath', parts: { crown: 'bull', back: 'plates', tail: 'club' } },
  boar: { name: 'Boar', from: 'piglets and wild boar', css: '#e0a07a', body: 'goliath', parts: { crown: 'tusk', back: 'quills', tail: 'club' } },
  fang: { name: 'Fang', from: 'dogs, big cats and other komodos', css: '#ff6a5a', body: 'raptor', parts: { crown: 'mane', tail: 'blade', back: 'sail' } },
  venom: { name: 'Venom', from: 'rats and anything poisonous', css: '#a6e34a', body: 'hydra', parts: { tail: 'stinger', crown: 'hood', back: 'sacs' } } };
export const LIDS = Object.keys(LINES);
const EAT = { chick: 'bird', chicken: 'bird', eagle: 'bird', ptero: 'dragon', fawn: 'stag', deer: 'stag', cow: 'bull', buffalo: 'bull', bull: 'bull', piglet: 'boar', boar: 'boar', dog: 'fang', tiger: 'fang', lioness: 'fang', lion: 'fang', trex: 'fang', rival: 'fang', king: 'fang', rat: 'venom', warden: 'bull', calf: 'bull', snowbull: 'bull', rockback: 'boar', reefcrab: 'boar', shade: 'fang', cinder: 'fang' };
// a bigger animal says more than a small one, but ten small ones still count
const WORTH = { rat: 1, chick: 1, chicken: 1.6, piglet: 2.4, fawn: 2.4, deer: 3.5, boar: 4, dog: 3, eagle: 4, cow: 5, rival: 5, bull: 6, tiger: 6, lioness: 6, buffalo: 7, lion: 8, ptero: 9, trex: 12, king: 9, warden: 7, calf: 2.4, snowbull: 7, rockback: 6, reefcrab: 5, shade: 7, cinder: 3 };
// what every body has anyway, at three quarters of the size, until a meal puts something better there
export const BASE = { goliath: { back: 'plates', tail: 'club' }, raptor: { crown: 'crest', tail: 'blade' }, hydra: { crown: 'hood' }, drake: { wings: 'leather', crown: 'horns' } };
export const fresh = () => ({ ate: {}, all: {}, on: {}, line: {}, tier: {} }); // ate: since the last evolution. on: slot -> part. line: slot -> bloodline. tier: slot -> 1..3
export const eat = (g, kind, element, land) => { /* element: a mutant's. land: what a common animal carries, it counts a third of that */ const add = (l, w) => { g.ate[l] = (g.ate[l] || 0) + w; g.all[l] = (g.all[l] || 0) + w; }, w = WORTH[kind] || 2; if (EAT[kind]) add(EAT[kind], w); if (element === 'venom') add('venom', w * 1.5); else if (land === 'venom') add('venom', w * .5); return EAT[kind] || null; };
export const share = g => { const l = Object.entries(g.ate).sort((a, b) => b[1] - a[1]), all = l.reduce((s, q) => s + q[1], 0) || 1; return l.map(([id, n]) => ({ id, n, part: n / all })); };
// what the next evolution would grow: the first place the leading bloodline has not filled, or a stronger version of one it owns
export function next(g) {
  if (share(g)[0]?.id === 'dragon' && g.on.wings === 'feather') return { line: 'dragon', slot: 'wings', part: 'leather', up: false, old: 'feather' }; // feathers first, then the wings of a dragon
  for (const { id } of share(g)) { const P = Object.entries(LINES[id].parts), free = P.find(([s]) => !g.on[s]), up = P.find(([s, p]) => g.on[s] === p && (g.tier[s] || 1) < 3), swap = P.find(([s, p]) => g.on[s] !== p); const q = free || up || swap; if (q) return { line: id, slot: q[0], part: q[1], up: !free && q === up, old: !free && q !== up ? g.on[q[0]] : null }; }
  return null;
}
export function grow(g) { const q = next(g); g.new = q && !q.up && !q.old ? q.slot : null; if (q) { g.on[q.slot] = q.part; g.line[q.slot] = q.line; g.tier[q.slot] = q.up ? Math.min(3, (g.tier[q.slot] || 1) + 1) : 1; } for (const l in g.ate) g.ate[l] *= .25; return q; }
// the bodies to choose from: two that your food leads to, and one that nobody expected
export function bodies(g, ids, rnd = Math.random) { const w = {}; for (const id of ids) w[id] = rnd() * .01; for (const l in g.all) w[LINES[l].body] += g.all[l]; const s = [...ids].sort((a, b) => w[b] - w[a]), wild = s.slice(2); return [s[0], s[1], wild[rnd() * wild.length | 0]]; }
// a name for what you have become: Antlered Hydra, Winged Goliath
const WORD = { feather: 'Winged', leather: 'Dragonwing', crest: 'Crested', horns: 'Horned', antler: 'Antlered', bull: 'Bullhorn', tusk: 'Tusked', mane: 'Maned', hood: 'Hooded', plume: 'Plumed', sail: 'Sailback', plates: 'Armored', quills: 'Quilled', sacs: 'Toxic', fan: 'Fantail', blade: 'Bladetail', club: 'Clubtail', stinger: 'Stinger' };
export const word = (g, id) => { const own = BASE[id] || {}, l = SLOTS.filter(s => g.on[s] && g.on[s] !== own[s]).sort((a, b) => (g.tier[b] || 1) - (g.tier[a] || 1)); return l.length ? WORD[g.on[l[0]]] : ''; };
export const partName = p => WORD[p];
export const kinds = (bodies = 4, elements = 8) => { const n = s => new Set(LIDS.map(l => LINES[l].parts[s]).filter(Boolean)).size + 1; return bodies * elements * SLOTS.reduce((a, s) => a * n(s), 1); };
// what a part does for you. One rule per place, so no animal is the right answer
const DOES = { wings: ['Dashes cost', -15, '% stamina'], crown: ['Bites hit', 8, '% harder'], back: ['You take', -8, '% damage'], tail: ['Tail hits', 25, '% harder'] };
export const bonus = (g, s) => g?.on[s] ? 1 + .5 * ((g.tier[s] || 1) - 1) : 0; // how many times the number above
export const mult = (g, s) => 1 + DOES[s][1] / 100 * bonus(g, s);
export const does = (g, s) => { const [a, n, b] = DOES[s], v = Math.round(Math.abs(n) * bonus(g, s)); return `${a} ${v}${n < 0 ? b.replace('% ', '% less ') : b}`; };
export const sign = (g, body) => [body, ...SLOTS.map(s => g.on[s] || '')].join('.'); // one shape, for the collection
const THING = { feather: 'Feathered wings', leather: 'Dragon wings', crest: 'Feather crest', horns: 'Dragon horns', antler: 'Antlers', bull: 'Bull horns', tusk: 'Tusks', mane: 'Mane', hood: 'Hood', plume: 'Plumes', sail: 'Sail', plates: 'Armor plates', quills: 'Quills', sacs: 'Venom sacs', fan: 'Tail feathers', blade: 'Tail blade', club: 'Tail club', stinger: 'Stinger' };
export const thing = p => THING[p];
// why a body is on offer
export function why(g, body) { const l = LIDS.filter(q => LINES[q].body === body).sort((a, b) => (g.all[b] || 0) - (g.all[a] || 0))[0], all = LIDS.reduce((s, q) => s + (g.all[q] || 0), 0), n = LIDS.reduce((s, q) => s + (LINES[q].body === body ? g.all[q] || 0 : 0), 0); return n ? `${Math.round(100 * n / all)}% of your food led here: ${LINES[l].from}` : 'A wild card: nothing you ate leads here'; }
// a saved set of genes that this version does not know counts as none
export const sane = g => g && typeof g === 'object' && ['ate', 'all', 'on', 'line', 'tier'].every(k => g[k] && typeof g[k] === 'object') && SLOTS.every(s => !g.on[s] || THING[g.on[s]] && LINES[g.line[s]]) ? g : fresh();
