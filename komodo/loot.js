// Where power eggs come from. Two easy ones lie near the nest. After that every egg is guarded, carried by something strong, or thrown out of a King or a giant.
import * as D from './pods.js';
import * as A from './sound.js';
import { TUNE } from './rules.js';
import { FAM } from './gear.js';
import * as TA from './tales.js';
import { CURSES } from './fuse.js';
import { V, LAND, height, wet, slope, clear, clamp, mix, rnd, reach } from './island.js';
const hyp = Math.hypot, sin = Math.sin, cos = Math.cos, BIG = ['boar', 'cow', 'buffalo', 'bull', 'tiger', 'lion'], FADE = 150, STAY = 25; // an egg that nothing guards is gone after 150 seconds. A dead giant waits 25 seconds for you
let G, me, X, fly = null; export const init = (g, x) => { G = g; me = g.me; X = x; };
/* what this life has had so far. It lives in me.loot, so it is saved with the life. kit: how many of the easy eggs were laid, lie: the eggs on the ground, prize: 1 the giant's egg is waiting, 2 you are reading its cards. open: how rare the egg is whose cards you are reading, plus 1. rex, gold: the island and the day of their last egg */
export const fresh = () => { fly = null; return { on: 0, t: 0, kit: 0, grown: 0, elite: [], big: [], alphas: 0, lie: [], prize: 0, open: 0, rex: 0, gold: 0, leg: 0, last: -400 }; };
const put = (q, r, why, o) => q && Object.assign(D.put(...q, r, o?.curse), { why }, o);
/* a new nest, a new island, or a life you go on with */
export function start() {
  const f = fresh(), l = { ...f, ...me.loot }; for (const k in f) if (typeof l[k] !== typeof f[k] || Array.isArray(l[k]) !== Array.isArray(f[k])) l[k] = f[k]; me.loot = l; if (l.on) { for (const q of l.lie) if (q?.length > 3 && q.slice(0, 3).every(Number.isFinite)) q[4] === 'guard' || q[4] === 'camp' ? guarded(0, 0, q) : (q[4] === 'bones' && TA.grave(q, G.saved.d.last), 0) || put([q[0], q[1]], clamp(q[2] | 0, 0, 4), q[4], { ...CURSES[q[3]] ? { curse: q[3] } : {}, ...q[4] === 'king' ? { big: 1 } : q[4] === 'drop' ? { till: FADE } : {} }); return; }
  l.on = 1; if (me.t > 200 && !l.kit) l.kit = 3; l.t = TUNE.podEvery; if (l.kit >= 3 || me.world > 1) { l.kit = 3; l.grown = 1; guarded(45, 80); return; }
  l.kit = 3; l.t = every(); const w = [58, 34, 8, 0]; put(D.place(20, 34), D.rare(w), 'kit'); { const B = G.saved.d.last, at = B?.p && B.land === LAND.seed && hyp(B.p[0] - me.pos.x, B.p[1] - me.pos.z) > 26 && height(...B.p) > 1.3 && wet(...B.p) < -.4 && clear(...B.p, 1.2) ? B.p : null, s = B?.l && (B.land === undefined || B.land === LAND.seed) /* they lie on the island you died on, and where you fell if there is room */ && (at || D.place(34, 58) || D.place(40, 75) || D.place(30, 100)); if (s) { put(s, D.rare(w), 'bones'); TA.grave(s, B); l.kit = 3; l.t = every(); } }
}
export const save = () => { me.loot.lie = D.pods.filter(p => p.why !== 'boss').map(p => [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.r, p.curse || '', p.till ? 'drop' : p.why]); /* an egg in Jaka's hands lies where he stands when you come back */ for (const b of G.beasts) if (b.jaka?.egg !== undefined && !b.dead && b.state !== 'gone') me.loot.lie.push([...(firm(b.x, b.z) ? [b.x, b.z] : dry(b.x, b.z)).map(v => Math.round(v * 10) / 10), b.jaka.egg, '', 'drop']); };
/* one egg and the animal that watches it. An alpha watches the good ones. A cursed egg asks its own price on top */
export function guarded(lo = 45, hi = 90, old) {
  const q = old || D.place(lo, hi) || D.place(lo, 130); if (!q) return null; let r = old ? old[2] : X.rarity([0, 62, 28, 9, 1]), curse = old ? old[3] || undefined : undefined; const free = Object.keys(CURSES).filter(c => !me.curse.includes(c)); if (!old && me.form > 0 && me.curse.length < 2 && rnd() < .14) { curse = free[rnd(free.length) | 0]; r = Math.min(4, r + 1); }
  const p = put([q[0], q[1]], r, 'guard', { curse }), k = ['boar', 'boar', 'boar', 'buffalo', 'buffalo'][Math.min(4, me.form)], a = rnd(6.28), b = G.make(k, q[0] + sin(a) * 4, q[1] + cos(a) * 4, { mut: me.form > 1 ? Object.keys(FAM)[rnd(7) | 0] : undefined, hp: me.form < 2 ? .8 : r > 1 ? 1.4 : 1, alpha: me.form < 2 ? undefined : r > 2 && me.form > 2 ? ['armor', 'frenzied'] : r > 1 ? ['armor'] : undefined }); b.home = [q[0], q[1]]; b.guard = 1; if (me.form < 2) b.fair = 1; /* a Juvenile can win its first fight for an egg */ if (!old) me.loot.last = me.t; return p;
}
export function step(dt) { // the clock. A new egg comes only when none is left, or when you walked far away from the old one
  const l = me.loot; if (!l.grown && me.form > 0) { l.grown = 1; l.t = every(); guarded(45, 70); G.tip('eggs', 'Eggs are rare now', 'Something strong guards every egg. Kings, giants and the best hunters carry one'); }
  for (const p of [...D.pods]) if (p.till && p.t > p.till) { G.puff(p.x, p.z, 8, { size: .6 }); D.drop(p); }
  if ((l.t -= dt) > 0) return; if (l.kit < 3) { l.kit = 3; put(D.place(28, 60), D.rare([58, 34, 8, 0]), 'kit'); l.t = every(); return; }
  if (me.form < 1) return; const old = D.pods.filter(p => !p.big && p.why !== 'bones' && (p.t < 200 || hyp(p.x - me.pos.x, p.z - me.pos.z) < 60)); if (old.length) { l.t = 12; return; } for (const p of D.pods.filter(p => !p.big && p.why !== 'bones')) D.drop(p); l.t = guarded() ? every() : 5;
}
const every = () => TUNE.podEvery * X.slow();
/* an egg is only a find when the last one is long gone. Luck and streaks ask here first. Kings, giants and what a sign promised do not */
export const due = () => me.world > 3 || me.t - me.loot.last > (me.world < 2 ? 300 : 210) * X.slow();
/* the nearest dry ground you can walk to. A King may die in the water, a flying hunter over a cliff, and the egg must not be lost there */
const firm = (x, z) => reach(x, z) && wet(x, z) < -.15 && height(x, z) > .5 && slope(x, z) < .8 && clear(x, z, .5), dry = (x, z) => { for (let r = 1; r < 70; r += .8) for (let i = 0, n = 6 + r * 2 | 0, a = rnd(6.28); i < n; i++) { const w = a + i / n * 6.2832, X = x + sin(w) * r, Z = z + cos(w) * r; if (firm(X, Z)) return [X, Z]; } return [me.pos.x, me.pos.z]; };
/* an egg that falls out of something you killed. Only the egg that low tide leaves on the wet sand may lie outside the island */
export const fall = (x, z, r, why = 'drop', o) => { if (why !== 'sea' && !(reach(x, z) && wet(x, z) < .15 && slope(x, z) < 1 && clear(x, z, .2))) [x, z] = dry(x, z); const p = put([x, z], r, why, { till: FADE, ...o }); me.loot.last = me.t; me.loot.t = Math.max(me.loot.t, 240); G.fx.sky(x, z, D.RGB[r], .8); A.gong([5, 7, 9], .16); return p; };
/* what a kill is worth besides food. Sets b.pod, the egg it leaves behind */
export function killed(b) {
  const l = me.loot, d = due(); if (d && b.elite && b.pod === undefined) { const k = b.role || b.kind; if (!l.elite.includes(k)) { l.elite.push(k); b.pod = X.rarity([0, 0, 70, 26, 4]); } else if (rnd() < .08) b.pod = X.rarity([0, 60, 30, 10]); b.why9 = 'elite'; }
  if (b.alpha) { l.alphas++; if (l.alphas % 3 === 0) X.train(); if (d && b.pod === undefined && rnd() < .035) { b.pod = X.rarity([0, 46, 38, 16]); b.why9 = 'alpha'; } }
}
export const taught = () => me.loot.alphas % 3 === 0 ? 'That is three. You may train a power' : '', gold = b => rnd() < .25 && due() && me.loot.gold !== me.day ? (me.loot.gold = me.day, X.egg(b.x, b.z, X.rarity([0, 12, 46, 34, 8]), 'gold'), 1) : (X.gain(X.need() * .25, b), 0);
/* a new tyrannosaur walks in a minute after the last one, so only the first on each island has an egg. In the same way one golden animal a day carries one */
export const rex = b => { if (me.loot.rex === me.world) return 0; me.loot.rex = me.world; X.egg(b.x, b.z, 3, 'rex', { till: 0 }); return 1; };
/* the first big animal of each kind helps you grow */
export const ate = b => { const l = me.loot; if (!BIG.includes(b.kind) || l.big.includes(b.kind)) return; l.big.push(b.kind); X.gain(X.need() * .15, b); G.say(b, 'FIRST ' + b.K.name.toUpperCase(), '#ffd66b', 28, 2); };
/* the leader of the pack at night: an egg if the last one is long gone */
export function pack(b) { if (me.form < 2 || !due()) return 0; me.loot.last = me.t; b.pod = X.rarity([0, 60, 30, 10]); b.why9 = 'pack'; return 1; }
/* the egg behind a name on top of the screen: how rare it is, or -1 */
export const carries = b => !b || X.demo() && b.K.boss ? -1 : b.K.boss ? 4 : b.kind === 'king' ? me.kings >= 2 ? 4 : 3 : b.pod ?? -1;
/* which eggs the map shows */
export const onMap = p => { if (p.big || me.scent > 0 || G.stat('sen') >= 6) return true; const d = q => hyp(q.x - me.pos.x, q.z - me.pos.z), n = d(p); return n < 46 && !D.pods.some(q => q !== p && d(q) < n); };
/* ---------- the giant's egg: thrown out of its chest while it falls ---------- */
export function prize(b) { me.loot.prize = 1; fly = { b, t: 0, w: 0 }; }
function ground(b) { const c = G.E.cam.position, a0 = Math.atan2(c.x - b.x, c.z - b.z), S = b.size, ok = (x, z) => reach(x, z) && wet(x, z) < -.3 && height(x, z) > 1 && slope(x, z) < .55 && clear(x, z, .9); for (const far of [1, 1.6, 2.4]) for (let i = 0; i < 40; i++) { const a = a0 + (i % 2 ? 1 : -1) * i * .08, r = Math.min(12, S * 1.25 + (i % 5) * .8) * far, x = b.x + sin(a) * r, z = b.z + cos(a) * r; if (ok(x, z)) return [x, z]; } return dry(b.x, b.z); }
export function film(dt) { // runs during the film too
  const f = fly; if (!f) return; f.t += dt; if (f.down && X.film()) D.step(dt, G.time()); if (!f.p) { if (f.t < 3) return; const q = ground(f.b), h = f.b.body.b.chest || f.b.body.b.t2 || f.b.body.b.pelvis, o = h ? h.getWorldPosition(V()) : V(f.b.x, height(f.b.x, f.b.z) + 3, f.b.z); f.o = o; f.p = put(q, 4, 'boss', { big: 1, up: 1 }); f.p.b.visible = false; G.fx.boom(o.x, o.z, 4, D.RGB[4]); G.fx.burst(o.x, o.y, o.z, D.RGB[4], 70, { v: 5, up: 5, g: 7, size: .3, life: 1.1, k: 5 }); A.rip(1); A.whoosh(); G.shake(.8); }
  const p = f.p, u = clamp((f.t - 3) / 1.25), y = height(p.x, p.z); if (!f.down) { const x = mix(f.o.x, p.x, u), z = mix(f.o.z, p.z, u), h = mix(f.o.y, y, u) + 13 * u * (1 - u); p.m.position.set(x, h, z); p.m.rotation.x = u * 12.566; p.m.visible = true; for (let i = 0; i < 3; i++) G.fx.spark(x + rnd(-.2, .2), h + rnd(-.2, .2), z + rnd(-.2, .2), D.RGB[4], { v: .5, up: .3, size: .3, life: .9, k: 5 }); if (u < 1) return; f.down = 1; p.up = 0; p.m.position.y = y - .03; p.m.rotation.x = 0; p.b.visible = true; G.fx.sky(p.x, p.z, D.RGB[4], 1.4); G.fx.ring(p.x, p.z, 7, D.RGB[4], 1); G.fx.flash(p.x, y + 1.2, p.z, D.RGB[4], 160, .9); A.boom(.8); A.gong([0, 4, 7, 9, 12], .22); G.shake(.7); G.puff(p.x, p.z, 26, { size: 1.2, s: 3, v: 2 }); }
}
/* the end screen waits for you, but not for ever */
export const wait = dt => { const f = fly; if (!f || me.loot.prize !== 1) return false; if (!f.down) return true; if (!f.told) { f.told = 1; G.banner('It left an egg', 'The best one there is. Crack it'); } f.w += dt; if (f.w < STAY) return true; fly = null; return false; };
/* closing the game while the cards lie open must not cost you the egg: owed() says how rare it was, or -1 */
export const read = (p, R = 0) => { me.loot.open = R + 1; if (p.why === 'boss') me.loot.prize = 2; }, owed = () => me.loot.prize > 0 ? 4 : me.loot.open - 1, done = () => { me.loot.open = 0; if (me.loot.prize === 2) { me.loot.prize = 0; fly = null; } };
/* the next island: nothing you earned is lost. True when the giant's egg still has to be opened */
export const leave = () => { const o = me.loot?.prize > 0; Object.assign(me.loot, { on: 0, lie: [], prize: o ? 1 : 0 }); fly = null; return o; };
/* A giant takes a whole life of damage in no less than about a minute and a half, a King in no less than half a minute, whatever
   the build: what comes in faster than that counts 35 percent. A quick burst (3 or 6 percent of its health) and tearing out a
   core always count in full. */
export const tough = (b, d) => { const t = G.time(); b.tl9 = Math.max(0, (b.tl9 || 0) - (t - (b.tt9 ?? t)) * b.max / (b.K.boss ? 125 : 48)); b.tt9 = t; const a = Math.min(d, Math.max(0, b.max * (b.K.boss ? .03 : .06) - b.tl9)); b.tl9 += a; return a + (d - a) * .35; };
