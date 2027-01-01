// The animals of the elements, and their levels. Everything larger than a jungle fowl is born with both.
// Where: the island has seven places of the elements (sites in play.js). The land around each of them belongs to it, so a herd has one element
//   and you learn where the cold ones live. They keep it when they wander, and a few strangers come from somewhere else.
// Two ranks. Common (b.el9): the look, the immunity and the weak spot (affin.js). Mutant (b.mut, as before): bigger, richer, attacks with its element.
// Death (spill): an animal lets go of its element. It never touches you, it hits what stands around it, and if that kills the next one, the next one lets go too.
// Level (b.lev9): yours, minus two to plus two, more for the big ones and far from the nest. It moves health, bite and XP a little (DEV) around the average of today.
// How it looks is in pelt.js.
import { V, clamp, rnd, height, wet, slope, clear, slide, tall, spot } from './island.js';
import { FAM } from './gear.js';
import { KINDS, form, TWIST } from './rules.js';
import * as PL from './pelt.js';
import * as EL from './elements.js';
import * as AF from './affin.js';
import * as DS from './dust.js';
import * as A from './sound.js';
const { sin, cos, min, max, round, hypot: hyp, abs } = Math, IDS = Object.keys(FAM), live = b => !b.dead && b.state !== 'gone', near = (a, b) => hyp(a.x - b.x, a.z - b.z), YOUNG = new Set(['piglet', 'fawn', 'calf']);
let G, me, fx, W, sites = [], nest = { x: 0, z: 0 }; export const init = (g, w, s, n) => { G = g; me = g.me; fx = g.fx; W = w; sites = s; nest = n; }, mid = b => V(b.x, height(b.x, b.z) + (b.air || 0) + .55 * b.size * (b.K.gulp ? .4 : 1), b.z);

/* ---------- names: "Ember boar" is a common one, a mutant carries the stronger word of its element ---------- */
export const WORD = { ember: 'Inferno', frost: 'Glacier', storm: 'Thunder', venom: 'Plague', void: 'Abyss', spirit: 'Radiant', beast: 'Primal' };
const SHORT = { boar: 'boar', dog: 'dog', eagle: 'eagle', buffalo: 'buffalo', bull: 'bull', rival: 'komodo', chicken: 'fowl' }, short = b => SHORT[b.kind] || b.K.name.toLowerCase();
const title = (b, o) => { if (b.alpha) return 'Alpha ' + (o.breed && o.breed !== 'plain' ? b.title.replace(/^Alpha /, '') : short(b)); if (o.breed && o.breed !== 'plain') return b.mut ? WORD[b.mut] + b.title.slice(FAM[b.mut].name.length) : b.title; return b.mut ? `${WORD[b.mut]} ${short(b)}` : b.el9 ? `${FAM[b.el9].name} ${short(b)}` : b.title; };

/* ---------- whose land is this? The nearest of the seven places, with a border that winds ---------- */
export function landOf(x, z) { const X = x + sin(z * .071 + 1.7) * 7 + sin(x * .13 + z * .05) * 3, Z = z + sin(x * .063 - .6) * 7 + sin(z * .11 - x * .06) * 3; let f = 'beast', m = 1e9; for (const q of sites) { const d = (q.x - X) ** 2 + (q.z - Z) ** 2; if (d < m) { m = d; f = q.f; } } return f; }
const other = f => { let q = f; while (q === f) q = IDS[rnd(IDS.length) | 0]; return q; }, STRANGE = .09;
/* a herd, a family or a pack has one element: that of the nearest one of its own */
const mate = b => { const K = b.K, r = K.herd ? K.herd + 6 : b.kind === 'dog' ? 45 : 0; let m = null, d = r; if (r) for (const o of G.beasts) if (o !== b && o.el9 && !o.gold && (o.kind === b.kind || o.kind === K.mom || o.K.mom === b.kind) && live(o) && near(o, b) < d) { d = near(o, b); m = o; } return m?.el9; };

/* ---------- levels ---------- */
/* OFF: how far above or below you a kind stands. Only the number: the kind itself is already that strong. DEV: what one level more than the average of its kind is worth */
const OFF = { dog: -1, eagle: -1, piglet: -1, fawn: -1, calf: -1, tiger: 1, lion: 1, buffalo: 1, bull: 1, rival: 1, ptero: 1, trex: 2 }, DEV = { hp: .06, bite: .04, xp: .07 }, SOFT = { ember: .88, venom: .90 }; // SOFT: what a burn or a poison costs you afterwards is taken off the bite of a common one (sting)
/* the same steps as grown() in play.js: a kind has its plain health at the level where you can first hunt it */
const base = K => max(me.level, form(min(4, K.t)).at);
function grade(b, o) { const K = b.K, far = clamp((hyp(b.x - nest.x, b.z - nest.z) - 108) / 62, -1, 1), v = b.dv9 = o.lev ? clamp(o.lev - base(K), -4, 6) : clamp(rnd(-1.15, 1.15) + rnd(-1.15, 1.15) + .8 * far, -2.6, 2.6); b.lev9 = o.lev || max(1, round(base(K) + v + (OFF[b.kind] || 0) + (b.alpha ? 2 : 0) + (b.mut ? 1 : 0) + (b.role === 'captain' ? 1 : b.elite || K.car ? 2 : 0))); const k = 1 + DEV.hp * v; b.hp *= k; b.max *= k; b.lvMul *= 1 + DEV.xp * v; b.lvB9 = 1 + DEV.bite * v; }
/* for whoever makes an animal or a man of his own: gives it this level, and nothing else changes */
export const level = (b, n) => { b.lev9 = max(1, round(n)); };
const T1 = [' ', '#ff5a3a', 1], T2 = [' ', '#ffab4a', 1], T3 = [' ', '#f1e6d2', .85], T4 = [' ', '#a89d8b', .62], NUM = []; // no new list for every name in every picture
/* the level beside a name: [text, colour, how clear]. Red: four or more above you, orange: two, dim: two below */
export function tag(b) { const n = b.lev9; if (!n || b.dead || b.jaka) return null; /* Jaka wears his level in his name */ const d = n - me.level, q = d > 3 ? T1 : d > 1 ? T2 : d > -2 ? T3 : T4; q[0] = NUM[n] ||= 'Lv ' + n; return q; }

/* ---------- born: called at the end of the constructor of a Beast. o.el: this element, o.lev: this level ---------- */
/* how bright it is: more with every body of yours, and a mutant always more */
const light = b => b.mut ? .95 + .05 * min(3, me.form) + (me.form > 3 ? .5 : 0) : YOUNG.has(b.kind) ? .35 : .50 + .09 * min(5, me.form);
export function born(b, o) {
  const K = b.K, k = b.kind; if (K.boss || K.mech || k === 'king' || K.gulp && !b.mut) return; if (K.nat) { b.lev9 = max(me.level, 8) + 3; return; } if (K.gulp) { b.title = title(b, o); return; } grade(b, o); if (K.man) return;
  if (b.gold) { b.el9 = ''; return; } if (b.alpha?.includes('warded')) { b.el9 = ''; b.title = title(b, o); ward(b); return; }
  const el = b.el9 = b.mut || o.el || mate(b) || (rnd() < STRANGE ? other(landOf(b.x, b.z)) : landOf(b.x, b.z)); b.title = title(b, o); if (b.mut && me.form > 3 && !/^(cow|buffalo|bull)$/.test(k)) { b.size *= 1.09; b.body.g.scale.setScalar(b.size); }
  PL.dye(b.body, el, b.mut ? 1 : YOUNG.has(k) ? .66 : k === 'rival' ? el === 'ember' ? .88 : .78 : .94, b.glo9 = light(b), rnd()); if (!b.mut && me.form > 1) b.lvB9 *= SOFT[el] || 1; }
/* powers slide off it: the coat has turned to dull metal */
const ward = b => { const m = b.body.mat; PL.dye(b.body, 'ward', 1, 0, rnd()); m.metalness = .30; m.roughness = .42; m.envMapIntensity = 1.2; b.body.u.glow2.value.set(.62, .74, .88, .34); /* the red veins of an alpha have gone cold */ };
/* the twists an alpha may get: 'warded' is rare and only from level 8 on. A list in a new order every time */
export const twists = () => { const l = Object.keys(TWIST).filter(t => t !== 'warded').sort(() => rnd() - .5); if (me.level >= 8 && rnd() < .16) l.unshift('warded'); return l; };

/* ---------- it bites, and from your third body on a little of its element comes with it (mutants bring all of it, see powers() in play.js) ---------- */
export function sting(b) { const f = b.el9; if (!f || b.mut || me.form < 2 || YOUNG.has(b.kind) || G.time() < (b.sg9 || 0)) return; b.sg9 = G.time() + 3; const p = me.pos, y = p.y + .35 * me.size; fx.burst(p.x, y, p.z, FAM[f].c, 14, { v: 2.4, up: 1, size: .16, life: .5 }); if (f === 'storm') { if (!G.own(f)) G.tire(9); A.zap(.25); return; } EL.afflict(f, b, .35); }

/* ---------- it dies, and its element goes free ---------- */
/* PART: how much of its own health the first one gives to everybody around it, STEP: every link gives more, CAP: the most a kind can lose of its own health. With a half, a healthy herd lives through the first one and falls with the second */
const PART = .5, STEP = .15, free = [], waves = [], fires = [], clouds = [], pulls = [], souls = [], blows = [], dazed = []; let shot = 0;
const HOT = new Set(['fight', 'aim', 'rush', 'stalk', 'pounce']), cap = (o, k) => o.K.boss ? .012 : o.kind === 'king' ? .02 : o.K.nat ? .05 : o.K.car || o.elite ? .12 : o.K.man ? .5 * k : o.K.hunts ? .5 * k : k;
/* called by die(). The chain is the one of powers.js: one death and four more, whatever sets them off */
export function spill(b) { const f = b.el9; if (!f || b.K.gulp || b.K.man || b.K.nat || b.K.boss || b.K.sky || b.kind === 'king' || YOUNG.has(b.kind) || b.roast) return; const c = W.chained(b), n = c.n = (c.n || 0) + 1; free.push({ b, f, c, n, t: n > 1 ? .13 : .07 }); }
function each(x, z, r, not, g) { for (const o of G.beasts) if (o !== not && live(o) && !(o.air > 2.5) && !o.gold && !W.waits(o) && hyp(o.x - x, o.z - z) < r + o.K.r * o.size) g(o); }
/* k: the share of the dead one's health. Its own kind of element feels a plain blow, or no fire could ever run through a herd of fire */
function harm(o, q, k) {
  if (!live(o) || me.held === o || G.latch()?.b === o) return 0; G.fit9(o); /* its real health first, or the share below is a share of too little */ const a = AF.of(o), same = a === q.f || a === 'beast' && q.f === 'beast', e = AF.proof(o) ? 0 : same ? 1 : AF.factor(o, q.f); if (!e) return 0; let d = min(o.kind === q.b.kind && !o.alpha ? 1e9 /* in a herd the level of the dead one makes no difference */ : q.b.max * k, o.max * cap(o, k)) * e; const dies = d >= o.hp; if (dies && !W.join(o, q.c)) d = o.hp * .5;
  o.hurt(d, { plain: 1, src: 'Element bursts', color: FAM[q.f].css, el: q.f }); if (!live(o)) return 2; if (o.K.nat || o.K.boss || o.kind === 'king' || o.K.man) return 1; /* the blast frightens, it never sends a calm buffalo after you, and a tiger that stalks you gives up. Who already fights you goes on */ if (o.state === 'stalk' || !HOT.has(o.state) && o.state !== 'stun') o.scare(q.b); return 1; }
/* a stun ends in a fight (play.js). One that was running away goes on running */
const daze = (o, t) => { const ran = o.state === 'flee'; W.stun(o, t); if (ran && o.state === 'stun') dazed.push(o); };
/* the blow runs outwards like a wave: near ones first. g: what else it does to one that lives */
const wave = (o, q, k, g) => waves.push({ o, q, k, g, t: hyp(o.x - q.b.x, o.z - q.b.z) / 13 });
function rolling(dt) { for (let i = waves.length - 1; i >= 0; i--) { const h = waves[i]; if ((h.t -= dt) > 0) continue; waves.splice(i, 1); if (harm(h.o, h.q, h.k) === 1) h.g?.(h.o, h.q); } }
const slow = (o, f) => o.K.boss || o.K.nat || o.kind === 'king' ? 0 : AF.holds(o, f) || AF.of(o) === f && !AF.proof(o);
function release(q) {
  const { b, f, n } = q, c = FAM[f].c, k = min(1, (b.mut ? 1 : PART) + STEP * (n - 1)), big = b.K.r * b.size, x = b.x, z = b.z, y = height(x, z), R = min(9, (3.4 + 2.1 * big) * (b.mut ? 1.3 : 1) + .45 * (n - 1)), d = hyp(x - me.pos.x, z - me.pos.z), v = clamp(1.15 - d / 45) * min(1, .55 + .12 * n), S = min(1.8, .7 + .5 * big);
  if (n > 1) { G.say(b, `CHAIN x${n}`, FAM[f].css, 24 + 5 * n, 2); G.stop(.05 + .05 * n); G.shake(min(.9, .25 + .14 * n)); A.gong(n > 4 ? [5, 7, 9, 12] : [3 + n * 2 - 2, 3 + n * 2], .09 + .02 * n); G.event('chain', n); } else G.shake(.18);
  fx.flash(x, y + 1.1, z, c, (34 + 20 * n) * S, .32);
  if (f === 'ember') { fx.boom(x, z, R * .8, c); A.boom(.55 * v); DS.put(x, y + .4, z, 0, 1.2, 0, [1, .42, .10], 1.6 * S, .8, DS.FIRE, -900, 1.2, 1.4); for (let i = 0; i < 9 + 4 * n; i++) { const a = rnd(6.28), s = rnd(1, 3.4) * S; DS.put(x + sin(a) * .3, y + rnd(.2, .7), z + cos(a) * .3, sin(a) * s, rnd(1.2, 3.2), cos(a) * s, [1, .34, .07], rnd(.6, 1.2) * S, rnd(.4, .8), DS.FIRE, -900, 1.5, 1.6); } flame(x, z, 1.5 + .9 * big, 4.5, 2); each(x, z, R, b, o => wave(o, q, k, scorch)); }
  if (f === 'frost') { fx.ring(x, z, R * 1.1, c, .5); A.shatter(.8 * v); EL.ground(x, z, R * .8, 5, 'frost'); for (let i = 0; i < 7 + n; i++) { const a = i / (7 + n) * 6.28 + rnd(.4), r = R * rnd(.28, .74); fx.spike(x + sin(a) * r, z + cos(a) * r, rnd(.45, .95) * S, 1.5, .34, a); } DS.chips(x, y + .3, z, 8 + 2 * n, { c: [.62, .84, 1], v: 4 * S, up: 4.5, size: .08 * S }); for (let i = 0; i < 9; i++) { const a = rnd(6.28); DS.put(x, y + .3, z, sin(a) * 3 * S, .3, cos(a) * 3 * S, [.72, .86, 1], rnd(.8, 1.4) * S, rnd(.8, 1.3), DS.MIST, -900, 1.7, -.2); } each(x, z, R, b, o => wave(o, q, k, chill)); }
  if (f === 'storm') { const l = []; each(x, z, R * 1.7 + 1.5, b, o => l.push(o)); l.sort((p, o) => near(p, b) - near(o, b)); const from = V(x, y + .7 * S, z); A.zap(.75 * v); fx.ring(x, z, R * .6, c, .35); fx.burst(x, y + .6, z, c, 14 + 4 * n, { v: 5, up: 1.6, g: 8, size: .18, life: .5, k: 4 }); l.slice(0, b.mut ? 3 : 2).forEach((o, i) => { const p = mid(o); fx.bolt(from, p, c, { w: .06 + .012 * n }); fx.burst(p.x, p.y, p.z, c, 9, { v: 3, size: .16, life: .4, k: 4 }); if (i < 1) fx.flash(p.x, p.y + .5, p.z, c, 40, .2); if (harm(o, q, k * 1.1) === 1 && slow(o, f)) daze(o, .7); }); if (!l.length) for (let i = 0; i < 2; i++) { const a = rnd(6.28); fx.bolt(from, V(x + sin(a) * R * .6, y + .1, z + cos(a) * R * .6), c, { w: .05 }); } }
  if (f === 'venom') { fx.ring(x, z, R, c, .55); A.hiss(.45 * v, .8, 1100, .7, 380); EL.ground(x, z, R * .72, 5, 'venom'); clouds.push({ q, x, z, y, r: R * .85, t: 4.2, n: 0 }); fx.burst(x, y + .4, z, c, 16 + 4 * n, { v: 3.4 * S, up: 3, g: 9, size: .2, life: .8 }); each(x, z, R, b, o => wave(o, q, k, sick)); }
  if (f === 'void') { A.blink(); A.boom(.25 * v); fx.ring(x, z, R * 1.45, c, .62); pulls.push({ q, k, x, z, y, r: R * 1.5, R, t: .62, S }); }
  if (f === 'spirit') { fx.ring(x, z, R * .8, c, .7); A.gong([7, 9, 12], .10 * v); fx.burst(x, y + .5, z, c, 18, { v: 1.5, up: 2.4, g: -.6, size: .2, life: 1.1 }); each(x, z, R, b, o => wave(o, q, k)); const m = (b.mut ? 3 : 1) + (n > 2 ? 1 : 0); for (let i = 0; i < m && souls.length < 8; i++) souls.push({ x, y: y + .7 * S, z, vx: rnd(-2, 2), vy: 3.4, vz: rnd(-2, 2), t: 3.4, w: i * .12, q }); }
  if (f === 'beast') { fx.ring(x, z, R * 1.5, c, .5, { w: .34 }); (A.cry[b.K.cry || b.K.body || b.kind] || A.growl)(.5 * v); A.growl(.9 * v); G.puff(x, z, 14, { out: .5 * S, v: 5, size: 1.1 * S }); const l = []; each(x, z, R * 1.6, b, o => { if (near(o, b) < R + o.K.r) wave(o, q, k); if (o.K.nat || o.K.boss || o.K.man || o.kind === 'king') return; if (o.K.dmg && !o.K.sky && !o.fool && G.latch()?.b !== o && me.held !== o) l.push(o); else o.scare(b); }); rage(l); }
  if (n === 2) G.tip('chain9', 'Chain reaction', 'Weaken a herd and one kill sets them all off'); else if (n === 1 && waves.some(h => h.q === q)) G.tip('burst9', 'Its element bursts out', 'Every animal around it takes the hit');
  G.scar?.(x, z, R * .45, EL.MARK[f] || 'burn', 0, .5); }
const scorch = o => { if (slow(o, 'ember')) W.burn(o, 3, o.max * .035); }, chill = (o, q) => { if (!slow(o, 'frost')) return; o.chill = max(o.chill || 0, 3.5); if (q.n > 1 && o.K.r < .5) W.freeze(o, .5 + .15 * q.n); };
const sick = o => { if (!slow(o, 'venom') || AF.of(o) === 'venom') return; o.venom = min(4, (o.venom || 0) + 1); o.venomT = max(o.venomT || 0, 5); };
/* the call of the beast: two that can bite go for each other */
function rage(l) { for (let i = 0; i + 1 < l.length && i < 4; i += 2) for (const [a, o] of [[l[i], l[i + 1]], [l[i + 1], l[i]]]) { a.fool = { t: 4.5, o, wild: 1, ok: () => live(o), hit: () => { blows.push(a, o); } }; a.alarm = 1; a.state = 'fight'; a.rg9 = 1; fx.ring(a.x, a.z, 1 + a.K.r, FAM.beast.c, .4); } }
/* fire on the ground. gen: how many times it may still walk on through high grass */
function flame(x, z, r, t, gen) { if (fires.length > 7 || wet(x, z) > .05) return; fires.push({ x, z, r, t, gen, go: .55, n: 0 }); EL.ground(x, z, r, t, 'ember'); }
function burning(dt) { for (let i = fires.length - 1; i >= 0; i--) { const p = fires[i]; p.t -= dt; if (rnd() < dt * 9 * p.r) { const a = rnd(6.28), s = p.r * Math.sqrt(rnd()) * .85, X = p.x + sin(a) * s, Z = p.z + cos(a) * s; DS.put(X, height(X, Z) + .15, Z, 0, rnd(.6, 1.4), 0, [1, .36, .08], rnd(.5, 1), rnd(.45, .8), DS.FIRE, -900, 1.1, 1.2); } if ((p.n -= dt) < 0) { p.n = .45; each(p.x, p.z, p.r, null, o => { if (AF.holds(o, 'ember') && !o.K.boss && !o.K.nat && o.kind !== 'king') W.burn(o, 1.6, o.max * .03); }); } if (p.gen > 0 && (p.go -= dt) < 0) { p.go = 9; let m = 0; for (let j = 0; j < 8 && m < 1; j++) { const a = rnd(6.28), X = p.x + sin(a) * p.r * 1.5, Z = p.z + cos(a) * p.r * 1.5; if (tall(X, Z) > .4) { m++; flame(X, Z, p.r * .92, 3.6, p.gen - 1); } } } if (p.t <= 0) fires.splice(i, 1); } }
function fog(dt) { for (let i = clouds.length - 1; i >= 0; i--) { const p = clouds[i]; p.t -= dt; if (rnd() < dt * 7) { const a = rnd(6.28), s = p.r * rnd(.15, .8); G.puff(p.x + sin(a) * s, p.z + cos(a) * s, 1, { c: [.20, .36, .07], size: 1.5, y: p.y + .35, l: 1.5, v: .3, kind: DS.HAZE }); } if ((p.n -= dt) < 0) { p.n = .7; each(p.x, p.z, p.r, null, sick); } if (p.t <= 0) clouds.splice(i, 1); } }
/* the void draws them to one point, and lets go with a blow */
function pulling(dt) { for (let i = pulls.length - 1; i >= 0; i--) { const p = pulls[i], c = FAM.void.c; p.t -= dt; for (let j = 0; j < 2; j++) { const a = rnd(6.28), s = p.r * rnd(.4, .9); fx.spark(p.x + sin(a) * s, p.y + rnd(.2, 1.1), p.z + cos(a) * s, c, { v: .1, dx: -sin(a) * s * 2.6 + cos(a) * 2.4, dz: -cos(a) * s * 2.6 - sin(a) * 2.4, size: .22, life: .4, k: 4 }); }
  each(p.x, p.z, p.r, p.q.b, o => { if (o.K.boss || o.kind === 'king' || o.K.nat || o.K.car || G.latch()?.b === o || me.held === o || AF.proof(o)) return; const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz) || 1, v = min(9 * dt, max(0, d - .7 - o.K.r)) * min(1, .5 / o.K.r); const s = slide(o.x, o.z, dx / d * v, dz / d * v, o.K.r * .7, .5); o.x = s[0]; o.z = s[1]; });
  if (p.t <= 0) { pulls.splice(i, 1); fx.boom(p.x, p.z, p.R * .75, c); A.boom(.4); G.shake(.3); each(p.x, p.z, p.R, p.q.b, o => { if (harm(o, p.q, p.k) === 1 && !o.K.boss && o.kind !== 'king' && o.K.r < .6) daze(o, .5); }); } } }
/* a small light that was locked up in the animal: it goes to you if you are hurt, else to the next enemy */
function flying(dt) { for (let i = souls.length - 1; i >= 0; i--) { const s = souls[i]; if ((s.w -= dt) > 0) continue; s.t -= dt; const hurt = me.hp < me.max * .985; if (!hurt && !(s.o && live(s.o))) { let m = 14; s.o = null; for (const o of G.beasts) if (live(o) && o.K.dmg && !o.gold && o.state !== 'graze' && !(o.air > 2.5) && hyp(o.x - s.x, o.z - s.z) < m) { m = hyp(o.x - s.x, o.z - s.z); s.o = o; } } const o = hurt ? null : s.o, X = o ? o.x : me.pos.x, Z = o ? o.z : me.pos.z, Y = (o ? height(X, Z) + .6 * o.size : me.pos.y + .35 * me.size), dx = X - s.x, dy = Y - s.y, dz = Z - s.z, d = hyp(dx, dy, dz) || 1, e = 1 - Math.exp(-dt * (s.t < 2.7 ? 7 : 1.4)); s.vx += (dx / d * 11 - s.vx) * e; s.vy += (dy / d * 11 - s.vy) * e; s.vz += (dz / d * 11 - s.vz) * e; s.x += s.vx * dt; s.y = max(height(s.x, s.z) + .1, s.y + s.vy * dt); s.z += s.vz * dt; for (let j = 0; j < 2; j++) fx.spark(s.x, s.y, s.z, [1, .78, .32], { v: .12, size: .26, life: .42, k: 4 });
  if (d < .55 + .4 * (o ? o.size : me.size) || s.t <= 0) { souls.splice(i, 1); if (d > 3) continue; fx.burst(s.x, s.y, s.z, [1, .8, .35], 12, { v: 1.8, up: 1, size: .18 }); if (o) harm(o, s.q, .5); else if (me.hp < me.max) { G.heal(me.max * .035, 0); A.mend(.8); } } } }

/* ---------- a little life on those that are close: a spark, a cold breath. One animal at a time, so it costs the same for five and for fifty ---------- */
let turnN = 0, wait = 0, look = 0;
function breathe(dt) {
  if ((wait -= dt) > 0) return; const night = G.night(), L = G.beasts, m = L.length; wait = .13 - .06 * night; if (!m) return; for (let j = 0; j < 7; j++) { const b = L[turnN = (turnN + 1) % m], f = b.el9; if (!f || !live(b) || b.K.gulp || b.K.boss /* a giant is so large that its little breath would hang in the air as a ball of fire: it has its own, in titan.js and aspects.js */ || !b.body.g.visible) continue; const dx = b.x - me.pos.x, dz = b.z - me.pos.z, d = hyp(dx, dz); if (d > 24 || d > 6 && dx * sin(G.view.yaw) + dz * cos(G.view.yaw) < 0) continue; const hot = HOT.has(b.state), S = b.size; if (YOUNG.has(b.kind) && rnd() < .6 || !hot && rnd() > .55 + .3 * night) return; const c = FAM[f].c, y = height(b.x, b.z) + (b.air || 0), r = b.K.r * S, h = (hot || rnd() < .4) && !b.K.sky ? EL.mouth(b) : null, w = b.yaw, back = rnd(-.9, .7) * S, X = b.x + sin(w) * back + rnd(-.5, .5) * r, Z = b.z + cos(w) * back + rnd(-.5, .5) * r, Y = y + (.55 + r * 1.1) * min(1.4, S) * rnd(.8, 1.15);
    if (f === 'frost') { if (h) for (let i = 0; i < (hot ? 4 : 2); i++) DS.put(h.x, h.y, h.z, sin(w) * rnd(.5, 1.3) + rnd(-.2, .2), rnd(-.05, .2), cos(w) * rnd(.5, 1.3) + rnd(-.2, .2), [.80, .90, 1], rnd(.35, .6) * S, rnd(.7, 1.2), DS.MIST, -900, 1.3, -.1); else fx.spark(X, Y, Z, [.7, .88, 1], { v: .15, up: -.2, g: .5, size: .12, life: 1.2, k: 2 }); }
    else if (f === 'ember') { if (h && hot) for (let i = 0; i < 2; i++) DS.put(h.x, h.y, h.z, sin(w) * rnd(.6, 1.4), rnd(.1, .4), cos(w) * rnd(.6, 1.4), [1, .4, .1], rnd(.25, .45) * S, rnd(.25, .45), DS.FIRE, -900, 1.4, 1.2); for (let i = 0; i < 2; i++) fx.spark(X, Y, Z, [1, .42, .08], { v: .25, up: .9, size: .10, life: .9, k: 3.2 }); }
    else if (f === 'storm') { const a = V(X, Y, Z), q = V(b.x + sin(w) * (back + rnd(.4, .8) * S), y + rnd(.25, .8) * S, b.z + cos(w) * (back + rnd(.4, .8) * S)); fx.bolt(a, q, c, { w: .016 + (hot ? .012 : 0), fork: 0, life: .13, jag: .22 }); }
    else if (f === 'venom') { const p = h || V(X, y + .4 * S, Z); fx.spark(p.x, p.y, p.z, c, { v: .12, g: 5, size: .11, life: .7, k: 1.8 }); fx.spark(p.x, p.y, p.z, c, { v: .1, g: 6, size: .09, life: .7, k: 1.8 }); }
    else if (f === 'void') for (let i = 0; i < 2; i++) fx.spark(X, Y - rnd(.1, .5), Z, c, { v: .12, up: .35, size: .13, life: 1.3, k: 2.6 });
    else if (f === 'spirit') for (let i = 0; i < 2; i++) fx.spark(X, Y, Z, [1, .80, .36], { v: .10, up: .45, size: .10, life: 1.6, k: 2.4 });
    else if (h) for (let i = 0; i < 2; i++) DS.put(h.x, h.y, h.z, sin(w) * rnd(.4, 1), rnd(0, .3), cos(w) * rnd(.4, 1), [.62, .34, .30], rnd(.3, .5) * S, rnd(.5, .8), DS.VAPOUR, -900, 1.2, .4); else fx.spark(X, Y, Z, [1, .16, .08], { v: .2, up: .4, size: .09, life: .8, k: 2 });
    return; } }

/* every step of the game */
export function step(dt) {
  if (G.filming()) return empty(); if (shot > 0) shot -= dt; if (free.length && shot <= 0 && G.playing()) /* while you pick a card it waits */ for (let i = 0; i < free.length; i++) if ((free[i].t -= dt) <= 0) { release(free.splice(i, 1)[0]); shot = .11; break; }
  if (waves.length) rolling(dt); while (blows.length) { const o = blows.pop(), b = blows.pop(); if (!live(o) || !live(b)) continue; const p = mid(o); fx.jaws(p.x, p.y, p.z, b.yaw, b.size, [1, .5, .3]); A.hit(.4, clamp(b.K.r * b.size)); o.hurt(min(o.max * .22, b.K.dmg * 2.2 * (b.max / b.K.hp)), { by: 'other' }); }
  if (fires.length) burning(dt); if (clouds.length) fog(dt); if (pulls.length) pulling(dt); if (souls.length) flying(dt); for (let i = dazed.length - 1; i >= 0; i--) { const o = dazed[i]; if (live(o) && o.state === 'stun') continue; dazed.splice(i, 1); if (live(o) && o.state === 'fight') o.scare(); } if (!G.playing()) return; breathe(dt);
  if ((look -= dt) < 0) { look = 1; for (const b of G.beasts) if (b.glo9 && live(b)) { if (b.rg9 && !b.fool) { b.rg9 = 0; if (b.state === 'fight' && !(b.tag > 3)) b.scare(); } /* its rage is over: it runs, it does not turn on you */ const l = light(b); if (abs(l - b.glo9) > .02) PL.shine(b.body, b.glo9 = l); } } }
const empty = () => { free.length = waves.length = fires.length = clouds.length = pulls.length = souls.length = blows.length = dazed.length = 0; }; export { empty as clear }; // a new life, a new island, a film

/* ---------- the map: the land of each element as a breath of its colour ---------- */
let sheet = null, old = true; export const redraw = () => { old = true; };
export function map() {
  if (!old && sheet) return sheet; old = false; sheet ||= document.createElement('canvas'); const N = 110, w = 320; sheet.width = sheet.height = N; const x = sheet.getContext('2d'), d = x.createImageData(N, N), rgb = Object.fromEntries(IDS.map(f => [f, FAM[f].css.match(/\w\w/g).map(h => parseInt(h, 16))])), at = new Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = (i / (N - 1) - .5) * w, Z = (j / (N - 1) - .5) * w; at[j * N + i] = height(X, Z) > .9 && wet(X, Z) < 0 ? landOf(X, Z) : ''; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = at[j * N + i]; if (!f) continue; const r = at[j * N + i + 1], u = at[(j + 1) * N + i], line = i < N - 1 && r && r !== f || j < N - 1 && u && u !== f; d.data.set([...rgb[f], line ? 120 : 52], (j * N + i) * 4); } x.putImageData(d, 0, 0); return sheet; }

/* ---------- for the scheduler and the power lab: a herd of one element ---------- */
const HERD = ['chicken', 'fawn', 'deer', 'cow', 'buffalo', 'buffalo'];
/* is there room for one now? */
export const may = () => G.playing() && !G.filming() && me.form > 0 && G.beasts.length < 46;
/* a place for it, from 34 to 78 m away. el: in the land of this element */
export const place = el => spot((x, z, h) => { const d = hyp(x - me.pos.x, z - me.pos.z); return d > 34 && d < 78 && h > 1.6 && wet(x, z) < -.4 && slope(x, z) < .45 && clear(x, z, 2) && (!el || landOf(x, z) === el); }, 900);
/* it stands there. o: el, kind, n, mut (how many of them are mutants, never birds: their bones carry no pieces). Returns the animals */
export function herd(x, z, o = {}) { const f = o.el || landOf(x, z), k = o.kind || HERD[min(5, me.form)], l = []; for (let i = 0; i < (o.n || 7); i++) for (let t = 0; t < 14; t++) { const a = rnd(6.28), r = i ? 1.6 + rnd(1.5 + i * .7) : 0, X = x + sin(a) * r, Z = z + cos(a) * r; if (wet(X, Z) < -.3 && clear(X, Z, .8) && l.every(b => hyp(b.x - X, b.z - Z) > 1.5)) { l.push(G.make(k, X, Z, i < (o.mut || 0) && !KINDS[k].sky ? { mut: f } : { el: f })); break; } } return l; }
