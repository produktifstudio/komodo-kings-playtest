// Relics: rare things that change how a life plays. Walk over one and the game waits: two or three cards, you keep one (due() and card(), play.js opens them).
// About one in four minutes: whatever would have left another one before that leaves Amber (shop.js) instead. What a card or a path promised you always gets (sure).
// They come from what is hard or rare: an event of the sky, a champion, a rift, the first of an elite, an alpha, an adult. Below: the small lights that some enemies leave, which last ten seconds.
import * as T from 'three'; import { lit } from './engine.js';
import * as A from './sound.js';
import { FAM } from './gear.js';
import { height, wet, slope, clear, clamp, rnd, reach, V } from './island.js';
import * as BE from './beam.js';
import { card9 } from './pods.js';
import { ART } from './medals.js';
import * as VG from './voyage.js';
import * as DD from './deeds.js';
const { sin, cos, hypot: hyp, min, max, floor } = Math, $ = i => document.getElementById(i);
/* [name, what it does, how rare 0 to 2, element of its light]. The drawing stands in medals.js. S: what it adds to a number of yours for each one you own */
export const LIST = {
  fang: ['Cracked fang', 'Bites hit 22% harder', 0, 'ember'],
  shell: ['Turtle shell', 'Take 14% less damage', 0, 'frost'],
  heart: ['Buffalo heart', '25% more health', 0, 'beast'],
  feather: ['Eagle feather', 'Run 12% faster', 0, 'spirit'],
  eye: ['Cat eye', '14% more critical hits', 0, 'void'],
  gland: ['Viper gland', 'Poison burns 60% harder', 0, 'venom'],
  idol: ['Stone idol', '18% more damage from everything', 1, 'beast'],
  coin: ['Old coin', '30% more experience', 0, 'ember'],
  drum: ['War drum', 'Every 4th bite shakes the ground around you', 1, 'beast'],
  glass: ['Storm glass', 'One bite in three calls lightning', 1, 'storm'],
  coal: ['Live coal', 'Dashing sets the ground on fire', 1, 'ember'],
  tooth: ['Cold tooth', 'A dodge freezes whoever stands near you', 1, 'frost'],
  leech: ['Fat leech', 'Kills heal 9% of your health', 1, 'venom'],
  skull: ['Dog skull', 'Each kill in a row adds 12% damage, five times at most', 1, 'void'],
  honey: ['Wild honey', 'Kills give back stamina and cool your powers by 2 seconds', 1, 'beast'],
  keg: ['Powder keg', 'Two kills in three explode', 1, 'ember'],
  thorn: ['Thorn crown', 'Whoever hits you gets hurt worse', 1, 'venom'],
  sand: ['Hourglass', 'Powers are ready 25% sooner', 1, 'spirit'],
  spark: ['Last spark', 'Close to death you burst with light and heal 50%, once a minute', 2, 'spirit'],
  twin: ['Two-headed coin', 'One bite in three hits twice', 2, 'void'],
  moon: ['Moon shard', '30% more damage, and you run 8% faster', 2, 'frost'],
  /* these six open by a deed first, see deeds.js */
  claw: ['Saw claw', 'The first bite into an unhurt enemy hits four times as hard', 2, 'beast'],
  skin: ['Champion scale', 'Every 7 seconds one hit does nothing at all', 2, 'frost'],
  warm: ['Warm yolk', 'Every power egg heals 30% and makes you furious for ten seconds', 1, 'ember'],
  moth: ['Night moth', '60% more damage after dark', 1, 'void'],
  pearl: ['Black pearl', '50% more damage for every curse you carry', 2, 'void'],
  bell: ['Ship bell', 'One more relic to choose from, every time', 2, 'spirit'] };
const S = { bite: { fang: .22 }, hide: { shell: .14 }, hp: { heart: .25 }, run: { feather: .12, moon: .08 }, crit: { eye: .14 }, pois: { gland: .60 }, pow: { idol: .18, moon: .30 }, xp: { coin: .30 } }, TOP = { hide: .4, run: .36 }, RARE9 = ['Common relic', 'Rare relic', 'Mythic relic'], RC = ['#f6e8cf', '#58b4ff', '#ffb52e'];
/* two relics that belong together wake a third thing: [one, the other, its name, what it does] */
export const PAIR = {
  vampire: ['fang', 'leech', 'Vampire', 'Every bite heals 1% of your health'],
  boom: ['keg', 'coal', 'Fireworks', 'Every kill explodes, with a bigger blast'],
  slip: ['feather', 'sand', 'Slipstream', 'A kill gives you your dash and your breath back'],
  hedge: ['shell', 'thorn', 'Hedgehog', 'Thorns hurt everyone around you'],
  war: ['skull', 'drum', 'War song', 'Your kill streak counts to ten and lasts longer'],
  rig: ['coin', 'twin', 'Rigged game', 'Better relics turn up'],
  cold: ['tooth', 'moon', 'Cold moon', 'Frozen enemies take 30% more damage'],
  stare: ['eye', 'idol', 'Stone stare', 'One bite in five stuns'],
  feast: ['heart', 'honey', 'Sweet meat', 'Meals fill and heal 60% more'],
  crown: ['glass', 'spark', 'Storm crown', 'Relic lightning jumps to two more'],
  plague: ['gland', 'leech', 'Plague', 'The poison of a kill spreads to everyone near'] };
/* the ten second lights. Everybody understands them without reading: red bites, blue shields, green runs, white bursts at once */
const FAST = { fury: ['FURY', 'ember', '+50% damage'], shield: ['STONE SKIN', 'frost', 'half the damage'], wind: ['TAILWIND', 'spirit', 'speed and endless stamina'], nova: ['NOVA', 'storm', ''], volt: ['CHARGED', 'storm', 'every bite calls lightning'] };
let G, me, fx, X, hand = null, given = 0, gifts = [], lie = [], bits = [], biteN = 0, row = '', streak = 0, streakT = 0, sparkT = 0, wasDash = 0, coalT = 0; const own = k => me?.rel?.[k] || 0, C = f => FAM[f].c;
export const init = (g, x) => { G = g; me = g.me; fx = g.fx; X = x; }, fresh = () => ({}), count = () => Object.values(me.rel || {}).reduce((a, b) => a + b, 0);
export const pair = k => own(PAIR[k][0]) > 0 && own(PAIR[k][1]) > 0, pairs = () => Object.keys(PAIR).filter(pair), mate = k => Object.values(PAIR).filter(p => p[0] === k || p[1] === k).map(p => ({ o: p[0] === k ? p[1] : p[0], n: p[2], t: p[3] })), gift = (k, quiet) => { if (!k || !LIST[k]) return; if (!quiet) me.relT = me.t || 0; if (quiet || me.lab) take(k); else gifts.push(k); };
/* what waits for you: the cards of a medal you walked over, or everything you were given at once. play.js opens the panel */
export const due = () => !!hand || gifts.length > 0; export function deal() { const l = hand || gifts.splice(0, 4); given = !hand && l.length; hand = null; return l; }
export const said = () => given ? given > 1 ? ['Yours to keep', 'All of them are yours'] : ['A relic for you', 'It is yours for this whole life'] : ['Choose a relic', 'It stays for this whole life. The others crumble'], all = () => given > 0;
export const card = (k, i) => { const [n, t, r, f] = LIST[k], h = own(k), m = mate(k).find(q => own(q.o)) || mate(k)[0], wakes = m && own(m.o) && !h; return `<button class="evo core rel9 r${r}" data-i="${i}" style="--r:${RC[r]};--f:${FAM[f].css}"><i>${i + 1}</i>${VG.medal(k, f, r)}<b>${n}</b><u>${RARE9[r]}${h ? `, you own ${h}` : ''}</u><span>${t}</span>${m ? `<em class="mt${wakes ? ' on' : ''}">${svg(m.o)}<span>${wakes ? `<b>Wakes ${m.n}</b>${m.t}` : `With the ${LIST[m.o][0].toLowerCase()}: ${m.n}`}</span></em>` : ''}</button>`; };
export const add = k => { const l = S[k]; if (!l || !me?.rel) return 0; let v = 0; for (const q in l) v += l[q] * own(q); if (k === 'run' && me.fast9?.wind > 0) v += .28; if (k === 'pow' && me.fast9?.fury > 0) v += .5; if (k === 'pow' && streak > 0) v += .12 * min(pair('war') ? 10 : 5, streak) * own('skull'); if (k === 'pow') v += .60 * own('moth') * (G.night() > .4) + .50 * own('pearl') * (me.curse?.length || 0); if (k === 'hide') { v = 1 - (1 - min(TOP.hide, v)) * (me.fast9?.shield > 0 ? .5 : 1); } return TOP[k] && k !== 'hide' && !(me.fast9?.wind > 0) ? min(TOP[k], v) : v; };
/* what the ones that strike by themselves are worth to the health of your enemies (play.js, might). Less than they give, or finding one would be no gain */
export const worth = () => me?.rel ? .06 * Object.keys(me.rel).reduce((a, k) => a + (LIST[k]?.[2] ? own(k) : 0), 0) : 0;

/* ---------- lying on the ground ---------- */
/* a medal: dark stone, a rim of metal that says how rare it is, and the drawing raised on both sides in the light of its element */
const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }, RIM = [[.62, .50, .36], [.62, .78, .98], [1, .70, .24]], R0 = .44; let ring = null, disc = null; const pics = {}, mats = {}; /* the sun code of the game needs a real normal, flatShading has none */
const picG = k => pics[k] ||= (() => { const P = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new T.Vector2((a[i] - 128) / 256 * .62, (128 - a[i + 1]) / 256 * .62)); return r; }, l = ART[k].map(([o, ...h]) => { const s = new T.Shape(P(o)); s.holes = h.map(q => new T.Path(P(q))); return s; }), g = new T.ExtrudeGeometry(l, { depth: .13, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -.065); g.clearGroups(); g.deleteAttribute('uv'); return flat(g); })();
const mat = (n, f) => mats[n] ||= lit(new T.MeshStandardMaterial(f())), stoneM = () => mat('stone', () => ({ color: 0x17130f, roughness: .55, metalness: .1 })), rimM = r => mat('rim' + r, () => { const c = new T.Color(...RIM[r]); return { color: c, emissive: c, emissiveIntensity: .10 + .10 * r, roughness: .3, metalness: .55 }; }), picM = f => mat('pic' + f, () => { const c = new T.Color(...C(f)); return { color: c.clone().lerp(new T.Color(1, .95, .85), .55), emissive: c, emissiveIntensity: .75, roughness: .4, metalness: .1 }; });
function medal(k) { ring ||= new T.TorusGeometry(R0, .042, 10, 40); disc ||= (() => { const g = new T.CylinderGeometry(R0, R0, .085, 40); g.rotateX(Math.PI / 2); g.deleteAttribute('uv'); return g; })(); const q = LIST[k], m = new T.Group(); for (const [g, t] of [[disc, stoneM()], [ring, rimM(q[2])], [picG(k), picM(q[3])]]) { const o = new T.Mesh(g, t); o.castShadow = true; m.add(o); } return m; }
export const sample = () => ['fang', 'glass', 'spark', 'tooth', 'gland', 'skull', 'shell'].flatMap(k => medal(k).children.slice());
const good = (x, z) => reach(x, z) && wet(x, z) < -.1 && slope(x, z) < .8 && clear(x, z, .5), spotNear = (x, z) => { if (good(x, z)) return [x, z]; for (let r = 1; r < 26; r += 1) for (let i = 0; i < 10; i++) { const a = i * .628 + r, X = x + sin(a) * r, Z = z + cos(a) * r; if (good(X, Z)) return [X, Z]; } return [me.pos.x, me.pos.z]; };
/* which one. Nobody gets the same one more than three times, and what you own already comes a little more often, so that a build can grow */
const LIM = { spark: 1, coal: 2, tooth: 2, claw: 1, skin: 1, warm: 1, moth: 1, pearl: 2, bell: 1, drum: 2, glass: 2, keg: 1, sand: 2, moon: 2, honey: 2 }; export function roll(not = [], lift = 0) { if (me.rel && pair('rig')) lift += .6; const w = Object.keys(LIST).filter(k => !not.includes(k) && DD.open(k) && own(k) < (LIM[k] || 3)).map(k => [k, ([42, 40 + 14 * lift, 12 + 10 * lift][LIST[k][2]]) / (LIST[k][2] === 0 ? 8 : LIST[k][2] === 1 ? 10 : 3) * (own(k) ? 1.35 : 1) * (mate(k).some(q => own(q.o)) && !own(k) ? 1.5 : 1)]); /* the other half of a pair turns up a little more often */ let q = Math.random() * w.reduce((a, b) => a + b[1], 0); for (const [k, v] of w) if ((q -= v) <= 0) return k; return w.at(-1)?.[0] || 'fang'; }
/* one medal with n cards behind it. sure: something promised it. Otherwise only when the last one is long enough ago, and until then the same source pays in Amber. calm9: how many seconds that is */
export const calm9 = 480, ready = () => (me.t || 0) - (me.relT ?? -60) > calm9;
export function offer(x, z, n = 1, lift = 0, sure = 0) {
  if (!sure && !ready()) { X.amber(x, z, 3 + 2 * n); return []; } me.relT = me.t || 0;
  n = clamp(n + 1, 2, 3) + own('bell'); [x, z] = spotNear(x, z); const ks = []; for (let i = 0; i < n; i++) ks.push(roll(ks, lift + .15 * n)); const best = [...ks].sort((a, b) => LIST[b][2] - LIST[a][2])[0]; lay(x, z, best, ks); fx.sky(x, z, C(LIST[best][3]), .7); A.gong([4, 7, 11], .18); return ks;
}
function lay(x, z, k, ks) { const q = LIST[k], c = C(q[3]), y = height(x, z), m = medal(k), b = card9(x, y, z, c.map(v => v * 1.2), [5, 8, 13][q[2]]); m.position.set(x, y + 1, z); m.scale.setScalar(clamp(.55 + .45 * me.size, .8, 1.35)); G.E.scene.add(m, b); lie.push({ x, z, k, ks, m, b, c, t: 0, y }); }
const lift9 = q => { G.E.scene.remove(q.m, q.b); q.b.material.dispose(); q.b.geometry.dispose(); };
export const clearAll = () => { for (const q of lie) lift9(q); lie = []; hand = null; gifts = []; bits = []; for (const e of [$('rel')]) if (e) e.innerHTML = ''; row = ''; streak = biteN = 0; sparkT = scaleT = 0; };
export const spots = () => lie, near = () => { let b = null, d = 5.5; for (const q of lie) { const e = hyp(q.x - me.pos.x, q.z - me.pos.z); if (e < d) { d = e; b = q; } } return b ? `A relic. Walk over it and choose one of ${b.ks.length}` : ''; };
const line9 = {}, svg = k => `<svg viewBox="-6 -6 268 268"><path fill-rule="evenodd" d="${line9[k] ||= ART[k].flat().map(a => { let s = ''; for (let i = 0; i < a.length; i += 2) s += `${i ? 'L' : 'M'}${a[i]} ${a[i + 1]}`; return s + 'z'; }).join('')}"/></svg>`;
export { svg }; export const face = svg; /* any drawing of medals.js */
export const icon = k => `<s class="rl9 r${LIST[k][2]}" style="--f:${FAM[LIST[k][3]].css}">${svg(k)}</s>`;
export function take(k, seen) { const was = pairs(), q = LIST[k], n = (me.rel ||= {})[k] = own(k) + 1, p = me.pos; X.recalc(); if (!seen) G.got(RC[q[2]], icon(k), n > 1 ? `${RARE9[q[2]]}, you own ${n}` : RARE9[q[2]], q[0], q[1] + (n < 2 && mate(k)[0] && !mate(k).some(m => own(m.o)) ? `<em class="mt">${svg(mate(k)[0].o)}With the ${LIST[mate(k)[0].o][0].toLowerCase()}: ${mate(k)[0].n}</em>` : '')); BE.ring(p.x, p.z, 4 + me.size, { c1: C(q[3]), c2: BE.GOLD }); fx.burst(p.x, p.y + .5, p.z, C(q[3]), 50 + 30 * q[2], { v: 3.4, up: 3, g: 2, size: .26, life: 1.1 }); fx.flash(p.x, p.y + 1, p.z, C(q[3]), 90, .4); A.gong([2, 5, 9, 12].slice(0, 2 + q[2]), .2); A.flip?.(q[2] + 1); G.shake(.35); G.event('relic'); show(); const nw = pairs().find(i => !was.includes(i)); if (nw) { const w = PAIR[nw]; G.later(.9, () => { G.banner(w[2], w[3], 4); const p = me.pos; BE.ring(p.x, p.z, 7 + me.size, { c1: C(LIST[w[0]][3]), c2: C(LIST[w[1]][3]) }); fx.burst(p.x, p.y + .5, p.z, BE.GOLD, 90, { v: 4, up: 4, g: 2, size: .3, life: 1.3 }); A.gong([0, 4, 7, 12, 16], .24); G.stop(.3); }); } }

/* ---------- the short lights ---------- */
export function spill(x, z, k) { bits.push({ x: x + rnd(-.6, .6), z: z + rnd(-.6, .6), k: k || ['fury', 'shield', 'wind', 'nova'][rnd(4) | 0], t: 0, y: .3, vy: 4 }); if (bits.length > 6) bits.shift(); }
export function boost(k, t = 10) { const q = FAST[k], p = me.pos; G.say(p, q[0], FAM[q[1]].css, 40, 2.2); A.gong([7, 12], .16); fx.ring(p.x, p.z, 2.5 + me.size, C(q[1]), .5); if (q[2]) G.side(`${q[0][0]}${q[0].slice(1).toLowerCase()}: ${q[2]}`, FAM[q[1]].css); if (k === 'nova') { BE.dome(p.x, p.z, 4 + me.size, { c1: C('storm'), c2: BE.rim(C('storm')), cracks: 6, cool: 2 }); G.explode(p.x, p.z, 7 + me.size, G.might() * 2.6, 'storm', { idle: 1 }); G.heal(me.max * .12, 0, 1); G.shake(.9); return; } (me.fast9 ||= {})[k] = max(me.fast9[k] || 0, t); }

/* ---------- when things happen ---------- */
const bolt = (b, k, n = pair('crown') ? 2 : 0) => { if (n) for (const o of G.foes(b.x, b.z, 8).filter(o => o !== b && !G.waits9(o)).slice(0, n)) G.later(.12, () => { if (!o.dead && o.state !== 'gone') bolt(o, k * .6, 0); }); fx.sky(b.x, b.z, C('storm'), .9); A.zap?.(.6); G.hit(b, G.might() * k, 'storm', { src: 'Relics' }); };
export function bite(b, d) {
  if (!me.rel) return; biteN++; const p = me.pos; if (own('claw') && !b.claw9) { b.claw9 = 1; if (b.hp + d >= b.max * .98 && !b.dead && b.state !== 'gone' && !b.K.gulp) { G.say(b, 'TORN OPEN', '#ffb45e', 32, 2.2); fx.jaws?.(b.x, b.y + .5 * b.size, b.z, me.yaw, 1.1 * me.size, [1, .6, .3]); b.hurt(d * 3, { src: 'Relics', plain: 1 }); G.stop(.08); } } if (pair('vampire')) G.heal(me.max * .01, 1); if (pair('stare') && biteN % 5 === 0 && !b.K.boss && b.kind !== 'king' && !b.dead) G.stun(b, 1); if (own('drum') && biteN % 4 === 0) { BE.dome(b.x, b.z, 2.2 + .3 * own('drum'), { c1: C('beast'), c2: BE.GOLD, cracks: 5, cool: 2, stones: 8 }); G.explode(b.x, b.z, 4.6, G.might() * (.7 + .5 * own('drum')), 'beast', { idle: 1 }); G.shake(.7); A.slam(); }
  if (own('glass') && rnd() < .33 * own('glass')) bolt(b, .9); if (me.fast9?.volt > 0) for (const o of [b, ...G.foes(p.x, p.z, 11).filter(o => o !== b && !G.waits9(o))].slice(0, 3)) bolt(o, .55);
  if (own('twin') && rnd() < 1 / 3 * own('twin') && !b.dead && b.state !== 'gone') { G.say(b, 'TWICE', '#c9a2ff', 26, 1.8); b.hurt(d * .8, { src: 'Relics', plain: 1 }); }
}
/* what a kill sets off. An instinct calls it twice */
export function burst(b) {
  const small = b.K.gulp; if (own('skull')) { streak = min(pair('war') ? 10 : 5, streak + 1); streakT = pair('war') ? 9 : 6; } if (own('leech')) G.heal(me.max * .09 * own('leech') * (small ? .4 : 1)); if (own('honey')) { G.rest(25 * own('honey')); for (const m of me.mut) m.cd = max(0, (m.cd || 0) - 2 * own('honey') * (small ? .4 : 1)); }
  if (pair('slip') && !small) { me.dashCool = 0; me.stamina = 100; me.spent = false; } if (pair('plague') && b.venom > 0) { let n = 0; for (const o of G.foes(b.x, b.z, 6)) if (o !== b && !o.dead && n++ < 6) G.hit(o, G.might() * .1, 'venom', { venom: min(4, b.venom), src: 'Relics', quiet: 1 }); }
  if (own('keg') && !small && !b.noBoom && rnd() < (pair('boom') ? 1 : .67)) { const { x, z } = b, R = pair('boom') ? 1.4 : 1; G.later(.14, () => { fx.boom(x, z, 3.8 * R, C('ember')); G.explode(x, z, 4.4 * R, G.might() * 1.1, 'ember', { idle: 1 }); A.boom(.5); }); }
}
export function killed(b) {
  if (me.lab) return; const small = b.K.gulp; burst(b);
  if (me.form > 0 && rnd() < (small ? .03 : b.few9 || b.frail9 ? .05 : .13)) spill(b.x, b.z); if (b.champ || b.K.boss || b.kind === 'king') return;
  if (b.kind === 'rival' && rnd() < .5 || b.alpha && rnd() < VG.K('alpharelic', .16) || b.K.man && !b.K.car && rnd() < VG.K('manrelic', 0) || b.elite && rnd() < .2 || b.gold && rnd() < .4 || b.lead && b.sly9 === 1 && rnd() < .22 || me.relT === undefined && me.t > 480 && b.K.r > .35 && !b.K.sky /* nobody waits longer than eight minutes for the first one */) { const vow = b.alpha && VG.K('alpharelic', 0) || b.K.man && VG.K('manrelic', 0); if (vow) me.relT = Math.min(me.relT ?? -120, (me.t || 0) - calm9 * .45); /* a twist that promises relics: twice as often */ offer(b.x, b.z, 1); }
}
export function hurt(n, b) { if (own('thorn') && pair('hedge')) for (const o of G.foes(me.pos.x, me.pos.z, 4.5).slice(0, 8)) if (o !== b && !o.dead) o.hurt(G.might() * .5 * own('thorn'), { src: 'Relics', magic: 1, el: 'venom', color: '#a6e34a' }); if (own('thorn') && b?.hurt && !b.dead) b.hurt(G.might() * .8 * own('thorn'), { src: 'Relics', magic: 1, el: 'venom', color: '#a6e34a' }); if (own('spark') && sparkT <= 0 && me.hp > 0 && me.hp < me.max * .3) { sparkT = 60; me.hp = min(me.max, me.hp + me.max * .5); me.inv = max(me.inv, 1.2); const p = me.pos; G.say(p, 'LAST SPARK', '#fff3c4', 38, 2.2); BE.beam(p.x, p.z, { c1: BE.PALE, c2: BE.GOLD, r: .8, h: 30, life: .8, ring: 9, cracks: 4, cool: 2 }); G.explode(p.x, p.z, 8, G.might() * 2, 'spirit', { idle: 1 }); for (const o of G.foes(p.x, p.z, 8)) if (!o.K.boss) G.stun(o, 1.6); G.stop(.35); A.gong([4, 7, 11, 14], .22); } }
/* true: this hit does nothing. egg: a power egg was opened */
let scaleT = 0; export const guard = () => { if (!own('skin') || scaleT > 0) return false; scaleT = 7; const p = me.pos; G.say(p, 'BLOCKED', '#bfe6ff', 34, 2.2); BE.ring(p.x, p.z, 3 + me.size, { c1: C('frost'), c2: BE.PALE }); fx.burst(p.x, p.y + .6 * me.size, p.z, C('frost'), 40, { v: 4, up: 2, g: 5, size: .26 }); A.shatter?.(.6); G.shake(.4); return true; };
export const egg = () => { if (!own('warm')) return; G.heal(me.max * .3); boost('fury', 10); };
export const dodged = () => { if (!own('tooth')) return; const p = me.pos; fx.ring(p.x, p.z, 4.5, C('frost'), .5); A.shatter?.(.6); for (const o of G.foes(p.x, p.z, 4.5)) if (!o.K.boss && !G.waits9(o)) G.freeze(o, .9 + .5 * own('tooth')); };

/* ---------- the row under your bars ---------- */
export function show() { const e = $('rel'); if (!e) return; const s = JSON.stringify(me.rel || {}); if (s === row) return; row = s; e.innerHTML = Object.keys(me.rel || {}).filter(k => LIST[k] && own(k)).map(k => `<li class="r${LIST[k][2]}" style="--f:${FAM[LIST[k][3]].css}">${svg(k)}${own(k) > 1 ? `<b>${own(k)}</b>` : ''}</li>`).join(''); }
/* for the pause page and the end */
export const lines = () => [...pairs().map(k => [PAIR[k][2], PAIR[k][3], '#ffc04d']), ...Object.keys(me.rel || {}).filter(k => LIST[k] && own(k)).map(k => [LIST[k][0] + (own(k) > 1 ? ` x${own(k)}` : ''), LIST[k][1], FAM[LIST[k][3]].css])];
let fastS = ''; export function step(dt, time) {
  const p = me.pos; sparkT -= dt; scaleT -= dt; if (streak && (streakT -= dt) < 0) streak = 0; if (own('sand')) for (const m of me.mut) m.cd = max(0, (m.cd || 0) - dt * .33 * own('sand')); const F = me.fast9 ||= {}; for (const k in F) if (F[k] > 0) { F[k] = max(0, F[k] - dt); if (rnd() < dt * 16) fx.spark(p.x + rnd(-.5, .5) * me.size, p.y + rnd(.1, .9) * me.size, p.z + rnd(-.5, .5) * me.size, C(FAST[k][1]), { v: .3, up: 1.6, size: .22, life: .7 }); } if (F.wind > 0) G.rest(dt * 40);
  { const s = Object.keys(F).filter(k => F[k] > 0).map(k => `${k}${Math.ceil(F[k])}`).join(); if (s !== fastS) { fastS = s; $('fast').innerHTML = Object.keys(F).filter(k => F[k] > 0).map(k => `<li style="--c:${FAM[FAST[k][1]].css}">${FAST[k][0][0]}${FAST[k][0].slice(1).toLowerCase()} ${Math.ceil(F[k])}</li>`).join(''); } }
  const d9 = me.dash > 0; if (d9 && own('coal') && (coalT -= dt) < 0) { coalT = .16; G.zone({ f: 'ember', x: p.x, z: p.z, r: 1.1 + .4 * me.size, t: 2.6, d: .3 * own('coal'), burn: .3 }); } wasDash = d9;
  for (const q of lie) { q.t += dt; const d = hyp(q.x - p.x, q.z - p.z); q.m.position.y = q.y + .35 + .62 * q.m.scale.x + .07 * sin(time * 2 + q.x); q.m.rotation.y = Math.atan2(G.E.cam.position.x - q.x, G.E.cam.position.z - q.z) + .55 * sin(time * 1.1 + q.x); /* always readable, never edge on */ { const cx = q.x - G.E.cam.position.x, cz = q.z - G.E.cam.position.z, c = (hyp(cx, cz) || 1) / .7; q.b.position.x = q.x + cx / c; q.b.position.z = q.z + cz / c; } /* the light stands behind the medal, or it would cut it in two */ q.b.material.uniforms.k.value = clamp(d / 5, .35, 1); q.m.visible = q.b.visible = d < 95; if (d < 40 && rnd() < dt * 9) fx.spark(q.x + rnd(-.4, .4), q.y + rnd(.2, 1), q.z + rnd(-.4, .4), q.c, { v: .2, up: 1, size: .16, life: 1.2 }); }
  const got = G.playing() && lie.find(q => q.t > .5 && hyp(q.x - p.x, q.z - p.z) < .75 + .45 * me.size); if (got && !hand) { lie = lie.filter(q => q !== got); lift9(got); hand = got.ks; fx.burst(got.x, got.y + .7, got.z, got.c, 40, { v: 3, up: 3, g: 3, size: .24 }); A.real('relic', 1); A.gong([4, 9], .2); }
  if (lie.length) G.tip('relic', 'A relic', 'Walk over it. The game waits until you have chosen');
  for (let i = bits.length - 1; i >= 0; i--) { const q = bits[i], c = C(FAST[q.k][1]), d = hyp(q.x - p.x, q.z - p.z); q.t += dt; q.vy -= 14 * dt; q.y = max(.55 + .1 * sin(time * 5 + q.x), q.y + q.vy * dt); if (d < 4.5 + me.size && q.t > .35) { const v = 9 * dt / max(.3, d); q.x += (p.x - q.x) * min(1, v); q.z += (p.z - q.z) * min(1, v); } const y = height(q.x, q.z) + q.y; if (rnd() < dt * 60) fx.spark(q.x, y, q.z, c, { v: .25, up: .3, size: .46, life: .32 }); fx.fire(q, q.x, y, q.z, c, 3 * (q.t > 11 ? .5 + .5 * sin(q.t * 14) : 1), .1); if (d < .8 + .45 * me.size && q.t > .3 && G.playing()) { bits.splice(i, 1); boost(q.k); } else if (q.t > 14) bits.splice(i, 1); }
}
