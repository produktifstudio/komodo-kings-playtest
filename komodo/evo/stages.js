// What grows at every level between two evolutions, so that a body is never finished and never stands still.
// All of it is worked out from level, form and food. Nothing is saved, so an old life simply looks right.
// Everything that builds your body asks step(): the game, the photographs on the cards, the twin, the next shape made ahead.
//   say    the line on the level card.   w: the same as a thing, for "Next level: ..."
//   rise   how big a part the body has anyway is, by place. 0: not there yet, 1: as big as this form allows (graft.js)
//   horn   { 3: .5 }: the horns that belong to form 3 are out already, half as big (years.js)
//   heads, late   how many heads, from which one on they are new, and how far those have grown (hydra.js)
import { form } from '../rules.js';
import { next, thing, BASE } from './genes.js';
const mix = (a, b, k) => a + (b - a) * k, GROW = [0, .46, .70, .86, 1, 1.12], LEAN = [.15, .15, .13, .11, .09, 0]; // LEAN: how far the bones go towards the next form with every level. The rest is left for the evolution
const ROWS = {
  drake: {
    1: [{ w: 'two small wings', rise: { wings: .35, crown: 0 } },
      { slot: 'crown', w: 'horns', say: 'Two horns break through', rise: { wings: .55, crown: .55 } },
      { slot: 'wings', w: 'bigger wings', say: 'Your wings are growing', rise: { wings: .80, crown: .70 } },
      { slot: 'wings', w: 'wings that beat', say: 'Your wings beat on their own', rise: { wings: 1, crown: 1 } }],
    2: [{ w: 'real wings', rise: { wings: 1.10, crown: .85 } },
      { slot: 'wings', w: 'longer wings', say: 'The wing tips reach your hips', rise: { wings: 1.18, crown: .85 } },
      { slot: 'crown', w: 'longer horns', say: 'Both horns curl back', rise: { wings: 1.15, crown: 1.10 } },
      { slot: 'wings', w: 'wider wings', say: 'You knock things over when you turn', rise: { wings: 1.22, crown: 1.10 } }],
    3: [{ w: 'a longer neck', rise: { wings: 1.12 } },
      { w: 'a deeper chest', say: 'Your chest fills out', rise: { wings: 1.12 } },
      { w: 'spikes on the shoulders', say: 'Spikes push out of your shoulders', rise: { wings: 1.12 }, horn: { 5: .25 } },
      { w: 'longer spikes', say: 'Careful with those shoulders', rise: { wings: 1.12 }, horn: { 5: .40 } },
      { slot: 'wings', w: 'wider wings', say: 'A big shadow follows you', rise: { wings: 1.14 }, horn: { 5: .45 } }],
    4: [{ w: 'the wings of a dragon', rise: { wings: 1.08 }, horn: { 5: .52 } },
      { w: 'a longer neck', say: 'Your neck stretches', rise: { wings: 1.08 }, horn: { 5: .58 } },
      { w: 'longer spikes', say: 'Every spike is out', rise: { wings: 1.08 }, horn: { 5: .68 } },
      { slot: 'wings', w: 'wider wings', say: 'Small animals duck when you open your wings', rise: { wings: 1.10 }, horn: { 5: .74 } },
      { w: 'longer spikes', say: 'Your shoulders look like a crown', rise: { wings: 1.08 }, horn: { 5: .84 } },
      { w: 'heavier claws', say: 'Deep claw marks wherever you walk', rise: { wings: 1.07 }, horn: { 5: .92 } }] },
  hydra: {
    1: [{ w: 'a second head', heads: 2, rise: { crown: .4 } },
      { slot: 'crown', w: 'wider hoods', say: 'Both hoods open', heads: 2, rise: { crown: .9 } },
      { w: 'something on your shoulder', say: 'Something moves on your shoulder', heads: 3, late: [2, .12] },
      { w: 'a small third head', say: 'It is a third head, and it is hungry', heads: 3, late: [2, .42] }],
    2: [{ w: 'a third head', heads: 3 },
      { w: 'longer necks', say: 'All three necks grow', heads: 3 },
      { w: 'two lumps on your shoulders', say: 'Two lumps move on your shoulders', heads: 5, late: [3, .12] },
      { w: 'two small heads', say: 'Two more heads open their eyes', heads: 5, late: [3, .42] }],
    3: [{ w: 'five heads', heads: 5 },
      { w: 'bones along your back', say: 'Your spine grows out of your back', heads: 5, horn: { 4: .30 } },
      { w: 'skin between them', say: 'Skin grows between the bones', heads: 5, horn: { 4: .48 } },
      { w: 'a small sail', say: 'You carry a small sail', heads: 5, horn: { 4: .66 } },
      { w: 'a taller sail', say: 'The sail stands up', heads: 5, horn: { 4: .82 } }],
    4: [{ w: 'a sail', heads: 5 },
      { w: 'longer necks', say: 'The necks stretch again', heads: 5 },
      { w: 'a heavier body', say: 'You are getting heavy', heads: 5 },
      { w: 'two lumps on your shoulders', say: 'More lumps. You know what that means', heads: 7, late: [5, .12] },
      { w: 'two small heads', say: 'Heads six and seven open their eyes', heads: 7, late: [5, .36] },
      { w: 'two bigger heads', say: 'All seven heads can bite', heads: 7, late: [5, .62] }] },
  raptor: {
    1: [{ w: 'a crest', rise: { crown: .5, tail: 0 } },
      { slot: 'tail', w: 'a blade on your tail', say: 'A blade grows on your tail', rise: { crown: .5, tail: .8 } },
      { w: 'blades down your neck', say: 'Small blades run down your neck', rise: { crown: .75 }, horn: { 3: .35 } },
      { w: 'longer blades', say: 'Your front feet hardly touch the ground', horn: { 3: .55 } }],
    2: [{ w: 'two legs', horn: { 3: .70 } },
      { w: 'longer legs', say: 'Those legs are getting long', horn: { 3: .80 } },
      { w: 'longer blades', say: 'Both arms are blades', horn: { 3: 1 } },
      { w: 'blades on your shoulders', say: 'Two sharp points break through your shoulders', horn: { 3: 1, 4: .35 } }],
    3: [{ w: 'longer blades', horn: { 4: .50 } },
      { w: 'longer legs', say: 'The grass looks lower from up here', horn: { 4: .60 } },
      { w: 'longer blades', say: 'Your shoulder blades are real blades', horn: { 4: .75 } },
      { w: 'a longer tail', say: 'Your tail needs more room', horn: { 4: .85 } },
      { w: 'blades on your back', say: 'Your back itches. Something sharp is coming', horn: { 4: 1, 5: .20 } }],
    4: [{ w: 'longer blades', horn: { 5: .35 } },
      { w: 'longer blades', say: 'A row of blades runs down your back', horn: { 5: .46 } },
      { w: 'longer legs', say: 'You stand taller than ever', horn: { 5: .56 } },
      { w: 'longer blades', say: 'Blades from neck to tail', horn: { 5: .68 } },
      { w: 'longer claws', say: 'Your claws click when you walk', horn: { 5: .78 } },
      { w: 'longer blades', say: 'Even your back can cut', horn: { 5: .90 } }] },
  goliath: {
    1: [{ w: 'plates on your back', rise: { back: .5, tail: 0 } },
      { slot: 'back', w: 'slabs on your back', say: 'Slabs of bone push up along your back', rise: { back: 1, tail: 0 }, horn: { 3: .32 } },
      { slot: 'tail', w: 'a lump on your tail', say: 'A lump grows on your tail', rise: { back: 1, tail: .85 }, horn: { 3: .42 } },
      { slot: 'tail', w: 'a club on your tail', say: 'The lump on your tail is a club now', rise: { back: 1.1, tail: 1.2 }, horn: { 3: .56 } }],
    2: [{ w: 'bigger slabs', rise: { tail: 1.05 }, horn: { 3: .75 } },
      { w: 'bigger slabs', say: 'Your back turns into a wall', rise: { tail: 1.05 }, horn: { 3: 1 } },
      { w: 'spikes on your sides', say: 'Spikes push out of your sides', rise: { tail: 1.05 }, horn: { 3: 1, 4: .30 } },
      { w: 'longer spikes', say: 'Nobody walks beside you now', rise: { tail: 1.05 }, horn: { 3: 1, 4: .48 } }],
    3: [{ w: 'heavier jaws', horn: { 4: .62 } },
      { w: 'longer spikes', say: 'Both sides are all spikes', horn: { 4: .78 } },
      { w: 'a thicker neck', say: 'Your neck is as thick as a tree', horn: { 4: .88 } },
      { w: 'horns on your shoulders', say: 'Two stumps on your shoulders. Horns soon', horn: { 4: 1, 5: .20 } },
      { w: 'longer horns', say: 'You carry more horn than a buffalo', horn: { 4: 1, 5: .32 } }],
    4: [{ w: 'longer horns', horn: { 5: .42 } },
      { w: 'longer horns', say: 'The shoulder horns keep growing', horn: { 5: .52 } },
      { w: 'thicker hide', say: 'Your hide is as hard as rock', horn: { 5: .60 } },
      { w: 'longer horns', say: 'You hardly fit between two trees', horn: { 5: .72 } },
      { w: 'heavier jaws', say: 'Your jaws can crack a skull', horn: { 5: .80 } },
      { w: 'longer horns', say: 'The horns on your shoulders are huge now', horn: { 5: .92 } }] } };
const HEADS = f => f >= 5 ? 7 : f >= 3 ? 5 : f >= 2 ? 3 : 2;
export const heads = (path, f) => path === 'hydra' ? HEADS(f) : 1;
/* which level of its form a body is at. A form that came early (the present on the last day of the demo) starts at its first level */
export const at = (m, f = m.form, l = m.level) => { const a = form(f).at, n = form(f + 1).at - a; return [Math.max(0, Math.min(n - 1, l - a)), n]; };
export const key = (m, l = m.level) => `${m.path}|${m.form}|${at(m, m.form, l)[0]}`;
/* look: your genes as brood.js shows them. f: the form to show, if it is not the one you are. l: the level to show, as long as the card of the last one is still waiting */
export function step(m, look = m.genes, f = m.form, l = m.level) {
  const [i, n] = at(m, f, l), g = Math.min(5, f), p = m.path, r = p && ROWS[p][g]?.[i] || {}, base = BASE[p] || {}, own = look.on || {}; let say = r.say || '', o = look, rise = null;
  if (p) { rise = {}; const was = s => base[s] ? (base[s] === 'leather' && f > 1 ? 1 : .75) * (r.rise?.[s] ?? 1) : 0; for (const s in base) rise[s] = own[s] ? Math.max(1, was(s)) : r.rise?.[s] ?? 1; const s = m.genes.new; if (s && own[s] && f <= m.form + 1) rise[s] = Math.max(was(s), Math.min(1, .6 + .15 * i)); // the part of the last evolution comes out small and grows with you, but never smaller than what stood there before
    if (r.slot && own[r.slot]) say = `${thing(own[r.slot])}, a little bigger`; }
  else if (i && !look.nub) { const q = next(m.genes); if (q && !own[q.slot]) { o = { ...o, lvl9: 1, nub: q.slot, nubK: i > 1 ? 1 : .6, on: { ...own, [q.slot]: q.part }, line: { ...o.line, [q.slot]: q.line }, tier: { ...o.tier, [q.slot]: 1 } }; say = i > 1 ? 'You carry a bit of what you eat' : 'Something grows under your skin'; } } // a hatchling shows a bud of what its food will give it
  o = { ...o, bud9: rise, sprout9: r.late || null, thorn9: r.horn || null };
  return { k: Math.round(mix(GROW[g], GROW[Math.min(5, g + 1)], f > 4 ? 0 : LEAN[g] * i) * 1000) / 1000, heads: r.heads || heads(p, f), look: o, age: f > 8 ? 9 : +(Math.min(9, f) + LEAN[g] * i).toFixed(2), say, w: r.w || '', i, n };
}
/* what the next level brings, for the small line on the card */
export const soon = (m, l = m.level) => { const [i, n] = at(m, m.form, l); const q = m.path && ROWS[m.path][Math.min(5, m.form)]?.[i + 1], t = q?.slot && m.genes.on[q.slot] && thing(m.genes.on[q.slot]).toLowerCase(); return !m.path ? '' : i === n - 1 ? 'you evolve' : t ? `${/s$/.test(t) ? '' : 'a '}bigger ${t}` : q?.w || ''; };
