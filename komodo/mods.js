// Modifiers: what Old Kura (shop.js) does to a power you own. One for each power, and it stays with it for this life.
// me.mods: { power: modifier }. powers.js asks for them where a power happens: has(), wide(), on9().
import { MUT } from './powers.js';
import { FAM } from './gear.js';
import { face } from './relics.js';
let me, G; export const init = g => { G = g; me = g.me; }, fresh = () => ({ mods: {} });
/* [name, what it does to an active power, drawing, 1 if it is a strong one, what it does to one that is always on] */
export const LIST = {
  quick: ['Hummingbird heart', 'Ready again 35% sooner', 'm_quick', 0], heavy: ['Volcano stone', 'Hits 50% harder', 'm_heavy', 0], free: ['Whale breath', 'Costs no stamina, and is ready 15% sooner', 'm_free', 0], drain: ['Leech tooth', 'Every use heals 9% of your health', 'm_drain', 0],
  twice: ['Echo shell', 'It happens a second time by itself', 'm_twice', 1], split: ['Three horned skull', 'Goes in three directions at once', 'm_split', 1], wide: ['Giant clam', 'Reaches 45% further', 'm_wide', 1] };
/* which ones fit which power. What is not named here only knows how to hit harder */
const ACT = ['quick', 'free', 'drain'], FIT = {
  thunder: ['twice', 'wide', 'heavy', ...ACT], orb: ['twice', 'split', 'heavy', ...ACT], breath: ['twice', 'wide', 'heavy', ...ACT], frostbreath: ['twice', 'wide', 'heavy', ...ACT], meteor: ['twice', 'split', 'wide', 'heavy', ...ACT], spit: ['twice', 'split', 'heavy', ...ACT], spikes: ['twice', 'split', 'wide', 'heavy', ...ACT], cloud: ['wide', 'heavy', ...ACT], hole: ['wide', 'heavy', ...ACT], twin: ['twice', 'heavy', ...ACT], leap: ['twice', 'heavy', ...ACT], tongue: ['twice', ...ACT], blink: ACT, warp: ACT, ghost: ACT, scales: ['heavy', ...ACT], heart: ['quick'],
  chain: ['wide', 'heavy'], combust: ['wide', 'heavy'], plague: ['wide', 'heavy'], magma: ['wide', 'heavy'], blizzard: ['wide', 'heavy'], overcharge: ['wide', 'heavy'], stormcaller: ['twice', 'heavy'],
  phase: [], lucky: [], armor: [], cold: [], rift: [], raptor: [], titan: [], phoenix: [] };
export const fits = id => FIT[id] || (MUT[id][4] ? ['heavy', ...ACT] : ['heavy']), of = id => me?.mods?.[id], has = (id, m) => me?.mods?.[id] === m, wide = id => me?.mods?.[id] === 'wide' ? 1.45 : 1, strong = id => me?.mods?.[id] === 'heavy' ? 1.5 : 1, fast = id => ({ quick: .65, free: .85 })[me?.mods?.[id]] || 1;
/* what they are worth to the health of your enemies (play.js, might) */
export const worth = () => { let n = 0; for (const k in me?.mods || {}) n += LIST[me.mods[k]]?.[3] ? .10 : .06; return n; };
/* something to sell: up to n of them, each for another power of yours, and never what that power has already */
export function offers(n, not = []) { const l = []; for (const m of me.mut) for (const k of fits(m.id)) if (me.mods?.[m.id] !== k && !not.some(q => q.id === m.id && q.mod === k)) l.push({ id: m.id, mod: k, w: (me.mods?.[m.id] ? .35 : 1) * (LIST[k][3] ? .9 : .6) }); const out = []; while (out.length < n && l.length) { let q = Math.random() * l.reduce((a, b) => a + b.w, 0), i = 0; while ((q -= l[i].w) > 0 && i < l.length - 1) i++; const c = l[i]; out.push({ id: c.id, mod: c.mod }); for (let j = l.length - 1; j >= 0; j--) if (l[j].id === c.id || l[j].mod === c.mod && l.some(o => o.mod !== c.mod && o.id !== c.id)) l.splice(j, 1); } return out; }
export function put(id, mod) { (me.mods ||= {})[id] = mod; G.event('mod'); }
/* a power that left takes nothing with it: what sat on it comes loose. Gives back how many */
export function loose() { let n = 0; for (const k in me.mods || {}) if (!me.mut.some(m => m.id === k)) { delete me.mods[k]; n++; } return n; }
export const badge = id => { const k = of(id); return k ? `<s class="md9${LIST[k][3] ? ' st' : ''}">${face(LIST[k][2])}</s>` : ''; };
export const lines = () => Object.keys(me.mods || {}).filter(k => MUT[k] && LIST[me.mods[k]]).map(k => [`${MUT[k][2]}: ${LIST[me.mods[k]][0]}`, LIST[me.mods[k]][1], FAM[MUT[k][0]].css]);
