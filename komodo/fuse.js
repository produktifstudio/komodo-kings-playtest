// Fusions: carry powers from two families and they can melt into a Mythic one. Curses: a stronger power with a price.
import { FAM } from './gear.js';
import { SCALE } from './rules.js';
import { MUT } from './powers.js';
import { V, rnd, height, clamp } from './island.js';
import * as A from './sound.js'; import * as BE from './beam.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
export const FUSE = {
  plasma: [['storm', 'ember'], 'Plasma heart', 'Every third bite bursts into plasma'], cell: [['storm', 'frost'], 'Supercell', 'Bites chill, and lightning keeps hitting anything chilled, frozen or stunned'], rail: [['storm', 'void'], 'Lightning step', 'Dashing strikes everything in your path'],
  napalm: [['ember', 'venom'], 'Napalm blood', 'Poisoned animals catch fire'], halo: [['ember', 'spirit'], 'Sunfire', 'A ring of fire burns everything near you and heals you'], rot: [['venom', 'void'], 'Blight', 'Kills open a poison rift that drags others in'],
  black: [['venom', 'frost'], 'Black ice', 'At 5 stacks of poison an animal freezes solid. Your bite breaks the ice and cuts everything near'], soul: [['void', 'spirit'], 'Soul eater', 'Every kill makes you 1% stronger for the rest of this life'], war: [['beast', 'ember'], 'Warblood', 'Frenzy comes twice as often, and frenzied bites explode'],
  quake: [['beast', 'storm'], 'Thunder tail', 'Your tail whip calls a ring of thunder'], glacier: [['beast', 'frost'], 'Glacier hide', 'Take 25% less damage. Attackers freeze'], snakes: [['spirit', 'venom'], 'Serpent spirits', 'Three spirit serpents circle you and bite'],
  blood: [['beast', 'spirit'], 'Immortal blood', 'Every bite heals 3% of your health'], steam: [['ember', 'frost'], 'Steam burst', 'Biting a burning or frozen animal makes it explode'] };
export const FIDS = Object.keys(FUSE), MYTH = '#ff5d86';
export const CURSES = {
  glass: ['Glass bones', '45% more damage and 35% less health'], hunger: ['Endless hunger', 'You starve twice as fast. Food grows you 40% more'], marked: ['Marked', 'Humans always know where you are. Kills grow you 30% more'],
  thin: ['Thin blood', 'Wounds only close when you bite something'], heavy: ['Heavy heart', 'Dashing costs twice the stamina, but bites hit 30% harder'] };
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
export const has = id => (me?.fuse || []).includes(id), cursed = id => me?.curse?.includes(id);
/* Steam burst needs something of yours that burns or chills */
const HOT = new Set('breath burnbite magma combust meteor frostbreath armor spikes cold blizzard'.split(' '));
export const ready = (mut, MUT) => { const o = {}; for (const m of mut) { const f = MUT[m.id][0]; o[f] = Math.max(o[f] || 0, m.r + (m.lv >= 3 ? 1 : 0)); } return FIDS.filter(i => !has(i) && (i !== 'steam' || mut.some(m => HOT.has(m.id))) && FUSE[i][0].every(f => o[f] >= 1)); };
/* What a fusion hits with, as a share of the better stat of its two families. It grows by a tenth for every level its two parents have on average */
export const BASE = { plasma: .95, cell: .4, rail: 1.2, napalm: .3, halo: .1, rot: 1.2, black: .7, war: .65, quake: 1.0, snakes: .11, steam: .8 };
const LV = f => Math.max(1, ...me.mut.filter(m => MUT[m.id][0] === f).map(m => m.lv || 1)); export const ripe = id => 1 + .10 * ((LV(FUSE[id][0][0]) + LV(FUSE[id][0][1])) / 2 - 1), stats9 = id => [...new Set(FUSE[id][0].map(f => SCALE[f]))], K = id => BASE[id] * ripe(id) * Math.max(...stats9(id).map(s => G.amp(s))), HEAL = () => .03 * Math.min(1.5, ripe('blood')), HIDE = () => .25 * Math.min(1.5, ripe('glacier'));
let t1 = 0, t2 = 0, cdS = 0, cdR = 0, orb = 0; const C = f => FAM[f].c, foes = (x, z, r) => G.foes(x, z, r), mid = b => V(b.x, height(b.x, b.z) + .5 * b.size, b.z);
export const reset = () => { cdS = cdR = 0; };
export const on = {
  bite(b, d, third) {
    if (third && has('plasma')) { G.explode(b.x, b.z, 4.6, K('plasma'), 'ember', { src: 'Plasma heart', idle: 1, bare: .55 }); BE.beam(b.x, b.z, { c1: BE.GOLD, c2: C('storm'), r: .42, h: 34, life: .36, k: .85, ring: 3.1, cracks: 2.2, cool: 1.3, stones: 7, dust: .5, sparks: .7, front: .3, lamp: 130, mark: 0 }); }
    if (has('cell')) b.chill = Math.max(b.chill || 0, 4); if (has('blood')) G.heal(me.max * HEAL()); if (cursed('thin')) G.heal(me.max * .018, 1);
    if (has('steam') && cdS <= 0 && (b.burnT > 0 || b.frozen > 0 || b.chill > 0)) { cdS = .55; b.frozen = Math.min(b.frozen, .05); G.explode(b.x, b.z, 3.8, K('steam'), 'frost', { src: 'Steam burst', idle: 1 }); fx.burst(b.x, height(b.x, b.z) + .6, b.z, [.9, .93, 1], 50, { v: 3, up: 2.5, size: 1.1, life: 1.1, k: 1.2 }); }
    if (has('war') && G.frenzy()) G.explode(b.x, b.z, 3.2, K('war'), 'ember', { src: 'Warblood', idle: 1 }); },
  kill(b) { if (has('soul')) { me.souls = Math.min(100, (me.souls || 0) + 1); for (let i = 0; i < 8; i++) fx.spark(b.x, height(b.x, b.z) + .6, b.z, [.8, .5, 1], { dx: (me.pos.x - b.x) * 1.6, dz: (me.pos.z - b.z) * 1.6, up: 1, v: .6, size: .3, life: .8 }); } if (has('rot') && cdR <= 0) { cdR = 1.6; G.jump(b, () => G.rift(b.x, b.z, K('rot'))); } },
  hurt(n, b) { if (has('glacier')) { n *= 1 - HIDE(); if (b?.hurt && !b.K.sky) G.numb(b, 1.6); } return n; },
  dash(x, z, a, len) { if (!has('rail')) return; const X = x + sin(a) * len, Z = z + cos(a) * len; fx.bolt(V(x, height(x, z) + .5, z), V(X, height(X, Z) + .5, Z), C('storm'), { w: .14, life: .4 }); A.zap(.7); for (const b of foes((x + X) / 2, (z + Z) / 2, len * .5 + 2)) { const k = clamp(((b.x - x) * sin(a) + (b.z - z) * cos(a)) / len) * len; if (hyp(b.x - x - sin(a) * k, b.z - z - cos(a) * k) < 1.7 + b.K.r) { G.hit(b, K('rail'), 'storm', { src: 'Lightning step' }); fx.sky(b.x, b.z, C('storm'), .7); } } },
  whip() { if (!has('quake')) return; const l = foes(me.pos.x, me.pos.z, 7.5); fx.ring(me.pos.x, me.pos.z, 8, C('storm'), .5); for (const b of l.slice(0, 6)) { fx.sky(b.x, b.z, C('storm')); G.hit(b, K('quake'), 'storm', { src: 'Thunder tail' }); G.stun(b, .8); } if (l.length) A.thunder(.8); },
  step(dt, time) {
    if (!me.fuse?.length) return; t1 -= dt; t2 -= dt; cdS -= dt; cdR -= dt; const x = me.pos.x, z = me.pos.z, S = me.size;
    if (t1 < 0) { t1 = .5; if (has('napalm')) for (const b of foes(x, z, 30)) if (b.venom > 0) G.burn(b, 1.2, K('napalm')); if (has('halo')) for (const b of foes(x, z, 3.6 + S)) if (b.state !== 'graze' || G.easy(b)) { G.hit(b, K('halo'), 'ember', { src: 'Sunfire', quiet: 1 }); G.heal(me.max * .004, 1); } if (has('black')) for (const b of foes(x, z, 24)) if (b.venom >= 5 && !(b.frozen > 0) && !(b.bi9 > time)) { b.bi9 = time + 6; G.freeze(b, 2.4); } }
    if (has('halo')) for (let i = 0; i < 3; i++) { const a = time * 2.6 + i * 2.09, r = 2.4 + S; fx.spark(x + sin(a) * r, me.pos.y + .3, z + cos(a) * r, i ? [1, .4, .08] : [1, .8, .3], { v: .3, up: 1.2, size: .5, life: .6 }); }
    if (has('cell') && t2 < 0) { t2 = 1.1; const l = foes(x, z, 18).filter(b => b.chill > 0 || b.frozen > 0 || b.state === 'stun').slice(0, 4); for (const b of l) { fx.sky(b.x, b.z, C('storm'), .8); G.hit(b, K('cell'), 'storm', { src: 'Supercell' }); } if (l.length) A.thunder(.4); }
    if (has('snakes')) { orb -= dt; for (let i = 0; i < 3; i++) { const a = time * 3 + i * 2.094, r = 2.6 + S * .8, X = x + sin(a) * r, Z = z + cos(a) * r, y = height(X, Z) + .5 + .25 * sin(time * 5 + i * 2); for (let q = 0; q < 2; q++) fx.spark(X, y, Z, q ? [.45, 1, .2] : [1, .9, .5], { v: .1, size: .34 - q * .1, life: .5, k: 3 }); if (orb < 0) for (const b of foes(X, Z, 1.2)) G.hit(b, K('snakes'), 'venom', { venom: 1, src: 'Serpent spirits', quiet: b.state === 'graze' }); } if (orb < 0) orb = .35; }
  } };
