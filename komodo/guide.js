// What a new player learns and when: how to run, how to creep up, and two goals that fit. And one rule for the big things on an island: they come one after the other.
import * as WD from './words.js';
import * as D from './pods.js';
import { TUNE, KINDS, form } from './rules.js';
let G, me, X; export const init = (g, x) => { G = g; me = g.me; X = x; document.fonts?.load?.('800 30px "Barlow Condensed"'); /* the words next to an animal are drawn, so nothing else asks for this font in time */ };
const hyp = Math.hypot, far = b => hyp(b.x - me.pos.x, b.z - me.pos.z), alive = b => !b.dead && b.state !== 'gone', DAY = TUNE.day + TUNE.night;

/* a lesson is told once and never again. Everything else a player may read twice, a warning is easily missed */
export const often = k => /^(bite|smell|creep|eggs|frenzy|tired|big|natsign.*)$/.test(k) ? 1 : 2;

/* ---------- running ---------- */
let ran = 0, walked = 0, prey = null, keep = 0, since = 0, on = 0, lost = 0; const T = () => G.saved.d.tips;
/* true while the run hint is on the screen, and a moment longer, because it comes and goes with the animal: the next lesson waits */
export const busy = () => on > 0;
function lessons(dt) {
  on -= dt; if (!T().bite && me.lastBite > 0 && me.score > 0) { T().bite = 1; G.saved.save(); } if (me.running && me.speed > 2) { ran += dt; walked = 0; } else if (me.speed > 1) walked += dt; if (T().ran) { creep(dt); return; } if (ran > 1) { T().ran = 1; G.saved.save(); since = 0; return; }
  if (me.form > 1 || walked < 1.5 || me.spent) return; const near = G.beasts.filter(b => alive(b) && b.state === 'flee' && !b.K.hunts && !b.gold && G.gap(b) <= 0 && far(b) < 24).sort((a, b) => far(a) - far(b))[0]; if (near && (!prey || !alive(prey) || far(prey) > 26 || keep < 0)) prey = near; if (near) keep = 9; else keep -= dt; if (!prey || !alive(prey) || keep < 0 || WD.fight() || WD.shown()) return;
  on = 1.5; const s = 'Hold Shift to run'; lost = WD.stick(prey, s) ? 0 : lost + dt; if (lost > .5) WD.tell(s, .3); // next to the animal you lost, or low on the screen while it is out of sight
}
/* the first time you ran and it got away: how to come closer */
function creep(dt) { if (T().creep || me.form > 1) return; since += dt; if (since < 25 || !(me.lastBite > 0) || WD.fight() || !G.beasts.some(b => alive(b) && !b.K.hunts && b.state === 'graze' && G.gap(b) <= 0 && far(b) < 26 && far(b) > 6)) return; since = -30; G.tip('creep', 'They hear you run', 'Hold C to creep up on them. In tall grass they see you last'); }

/* ---------- goals ---------- */
/* two at a time. The first one always leads to your next body, the other one fits what you are, the time of day and what is around you */
const count = f => G.beasts.filter(b => alive(b) && f(b)).length, seen = k => count(b => b.kind === k), left = () => TUNE.day - me.clock % DAY, food = (k, n) => count(b => b.kind === k && !b.guard) >= n && KINDS[k].t <= me.form;
const LATE = 160, old = []; // a goal that stands still for this long makes room for another one
const FIT = { small: () => me.form < 2, egg: () => D.pods.some(p => !p.curse && far(p) < 95 && !G.beasts.some(b => alive(b) && b.guard && hyp(b.x - p.x, b.z - p.z) < 14 && G.gap(b) > (b.fair ? 1 : 0))), hide: () => me.form < 4 && count(b => b.K.hunts && !b.K.sky && far(b) < 60) > 0, night: () => left() > 0 && left() < 90, 'kill:eagle': () => me.form > 0 && seen('eagle') > 0, mutant: () => count(b => b.mut && G.gap(b) <= 0) > 1, shot: () => me.form > 0, down: () => me.form < 5 && count(b => b.K.sky) > 0, combo: () => count(b => G.gap(b) <= 0 && !b.K.hunts && far(b) < 50) > 4, ambush: () => count(b => b.state === 'graze' && G.gap(b) <= 0 && far(b) < 50) > 2, dodge: () => me.form > 0, rival: () => count(b => b.kind === 'rival' && G.gap(b) < 2) > 0, stun: () => count(b => ['boar', 'bull', 'buffalo'].includes(b.kind) && G.gap(b) < 2) > 0, man: () => me.form > 2, alpha: () => count(b => b.alpha && G.gap(b) < 1) > 0, third: () => 1, gold: () => count(b => b.gold) > 0, power: () => X.powers(), 'kill:dog': () => left() < 40 || seen('dog') > 2, 'kill:king': () => seen('king') > 0 };
const fit = q => FIT[q.id] ? FIT[q.id]() : /^eat:/.test(q.id) ? food(q.id.slice(4), q.need - (q.n || 0)) : /^kill:/.test(q.id) ? seen(q.id.slice(5)) >= q.need - (q.n || 0) : 1;
/* once you have it, only these can become impossible */
const GONE = { gold: 1, 'kill:king': 1, 'kill:eagle': 1, 'kill:ptero': 1, down: 1, alpha: 1 }, dead = q => q.id === 'power' ? !X.powers() : q.id === 'small' ? me.form > 1 : GONE[q.id] || /^eat:/.test(q.id) ? !fit(q) : 0;
const FIRST = [['egg', 1, 'Eat a glowing power egg', 16], ['small', 4, 'Eat 4 small animals', 18], ['hide', 1, 'Lose a predator in tall grass', 30], ['night', 1, 'Survive the first night', 60]];
const grow = () => { const f = form(me.form + 1), m = X.missions; return { id: 'evolve', need: 1, text: me.form ? `Reach level ${f.at} and evolve` : `Reach level ${f.at} and choose your path`, xp: Math.round(me.form ? X.need() * .22 : 20) }; };
/* the next goal, given the list of what there is */
export function goal(pool) {
  const M = X.missions, L = { n: 0, age: 0 }, more = q => ({ ...q, ...L, n: Math.min(q.need - 1, me.goalN?.[q.id] || 0) }); if (!M.some(q => q.id === 'evolve')) return { ...grow(), ...L }; const has = id => M.some(q => q.id === id), done = G.saved.d.goals;
  for (const [id, need, text, xp] of FIRST) { const q = { id, need, text, xp }; if (!done[id] && !has(id) && !old.includes(id) && (id !== 'night' || me.day === 1) && fit(q)) return more(q); }
  const l = pool.map(f => f(me.form)).filter(Boolean).map(([id, need, text, k]) => ({ id, need, text, xp: Math.round(X.need() * .22 * k) })).filter(q => !has(q.id) && fit(q)); if (seen('king')) l.push({ id: 'kill:king', need: 1, text: 'Bring down the King', xp: Math.round(X.need() * .4) }); const w = l.filter(q => !old.includes(q.id)), c = w.length ? w : l, q = c[Math.random() * c.length | 0] || { id: 'ambush', need: 2, text: 'Bite 2 animals before they notice you', xp: Math.round(X.need() * .18) };
  return more(q);
}
export const did = m => { const d = G.saved.d.goals; d[m.id] = Math.min(999, (d[m.id] || 0) + 1); G.saved.save(); if (me.goalN) delete me.goalN[m.id]; note(m.id); };
const note = id => { old.push(id); if (old.length > 3) old.shift(); };
let look = 0;
function goals(dt) {
  if ((look -= dt) > 0) return; const s = 1 - look; look = 1; const M = X.missions; if (!M.some(q => q.id === 'evolve')) { const i = M.findIndex(q => !q.done && M.length > 1); if (i < 0) return; M.splice(i, 1); X.next(); return; }
  for (const q of M) { if (q.done || q.id === 'evolve') continue; if (q.was !== q.n) { q.was = q.n; q.age = 0; q.no = 0; } q.age += s; q.no = dead(q) ? (q.no || 0) + s : 0; if (q.age > (q.id === 'night' ? 240 : LATE) || q.no > 6) { note(q.id); if (q.n) (me.goalN ||= {})[q.id] = q.n; /* it comes back with what you had */ M.splice(M.indexOf(q), 1); X.next(); return; } }
}

/* ---------- one big thing after the other ---------- */
/* the King, what an island does once a day, hunters, dogs. Whoever wants to come asks here and waits until the last one began 40 seconds ago. The one with the higher rank goes first. Nothing comes at nightfall, that is a big thing too */
export const SPACE = 40;
const RANK = { king: 3, law: 2, men: 1, dogs: 0 }, asked = {}, was = {}; let last = -99;
export function may(k) {
  asked[k] = me.t; if (me.t < last) last = -99; const p = left(); if (me.t - last < SPACE || p < 14 && p > -12 || was.native && k !== 'king') return false; for (const j in RANK) if (RANK[j] > RANK[k] && me.t - (asked[j] ?? -9) < .3 && me.t >= asked[j]) return false; last = me.t; return true;
}
/* something big has only just begun, or the island itself is busy: a special animal waits with its entrance, and does not start a fight by itself */
export const fresh = (s = 22) => X.law() || me.t - last < s && me.t >= last;
/* one that still hides (the crab in the sand, the Night Tiger in the grass) is not here yet, or it would wait for itself */
const awake = b => b.nat9 && (b.nat9.act || !['calm', 'dug', 'dug0', 'lurk'].includes(b.nat9.s));
let lookT = 0; function watch(dt) { if ((lookT -= dt) > 0) return; lookT = .5; const now = { law: X.law(), men: count(b => b.K.man) > 0, dogs: count(b => b.kind === 'dog' && !b.nat9) > 0, king: seen('king') > 0, raung: X.raung(), native: count(b => b.K.nat && awake(b) && far(b) < 34) > 0, night: left() <= 0 }; for (const k in now) { if (now[k] && !was[k]) last = me.t; was[k] = now[k]; } }

export function born() { ran = walked = since = on = 0; prey = null; keep = 0; last = me.t - 20; look = 3; old.length = 0; for (const k in was) delete was[k]; for (const k in asked) delete asked[k]; }
export function step(dt) { if (me.lab) return; lessons(dt); goals(dt); watch(dt); }
