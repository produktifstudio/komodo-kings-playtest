// Who comes when. Weak animals in crowds, hunters as an answer to what you did, and a word before everything strong: who it is, from which side, and a ring on the map that closes.
import { clamp, rnd, wet, clear, slope } from './island.js';
import { PACE, KINDS } from './rules.js';
import * as A from './sound.js';
import * as M from './humans.js'; import * as TC from './tactics.js';
import * as BT from './boat.js'; import * as CP from './corp.js';
import * as E9 from './elite.js';
import * as GU from './guide.js';
import * as PR from './prey.js';
const { sin, cos, abs, sqrt, min, max, ceil, PI, hypot: hyp } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; };
let G, me, X; export const init = (g, x) => { G = g; me = g.me; X = x; };
const at = () => min(5, me.form), alive = b => !b.dead && b.state !== 'gone', far = b => hyp(b.x - me.pos.x, b.z - me.pos.z);
const HOT = ['fight', 'aim', 'rush', 'stalk', 'pounce', 'swipe', 'reload', 'mark', 'dive', 'line', 'sweep', 'carry'];
/* is somebody at your throat within r metres? */
const hot9 = {}; /* when somebody last fought you within r metres: a buffalo stands still between two charges, that is still the same fight */
export const fight = (r = 30) => { if (G.beasts.some(b => alive(b) && (b.K.hunts || b.K.nat || b.K.brave || b.alpha) && HOT.includes(b.state) && far(b) < r)) hot9[r] = me.t; return me.t >= hot9[r] && me.t - hot9[r] < 5; };
/* is a strong one awake? Then the next group comes without one */
export const strong = () => G.beasts.some(b => alive(b) && far(b) < 60 && (b.elite || b.K.car || b.K.boss || b.kind === 'king' || b.K.nat && b.nat9?.on || (b.kind === 'rival' || b.K.cat || b.K.rex) && HOT.includes(b.state)));

/* ---------- 1. a word before ---------- */
export const coming = []; // what is on its way: { x, z, t, T, go, b }. arrows.js and the map draw it
export const side = (x, z) => { const a = turn(G.view.yaw, Math.atan2(x - me.pos.x, z - me.pos.z)), k = abs(a); return k < .6 ? 'Ahead of you' : k > 2.4 ? 'Behind you' : a > 0 ? 'On your left' : 'On your right'; };
/* the way in for everything strong. go: what happens when the ring has closed. b: an enemy that is there already, the ring stays on him */
export function call(title, what, x, z, go, T = PACE.lead, b) { coming.push({ x, z, t: T, T, go, b, K: { dmg: 1 }, state: 'rush', soon: 1 }); G.banner(title, side(x, z) + what); return 1; }

/* ---------- 2. hunters ---------- */
const NAME = { robo: ['Exo hunter incoming', '. Bite it when it lands to cool down'], wizard: ['Warlock incoming', '. Bite him while he is casting'], jeep: ['Hunter jeep incoming', '. Run sideways when its gun lights up'] }, WHO = { robo: 'an exo hunter', wizard: 'a warlock' };
let t = PACE.first, band = null, camp = null, was = null, turnN = 0;
export const start = () => { gT = 30; keep = null; for (const g of GUEST) g.soon9 = g.last9 = 0; t = PACE.first; crowdT = rnd(48, 62); band = camp = crowd = was = null; late = []; turnN = due9 = 0; coming.length = 0; };
export const dots = () => ceil(me.heat - .05);
/* he saw or heard something big die */
export const noise = b => { if (me.form > 1 && b.K.t > 1 && !b.K.man && !b.K.sky) me.heat += .06 * b.K.t; };
/* for tests: hunters in v seconds. A very large number keeps the crowds away too */
export const hunt = v => { t = v; crowdT = v > 1e6 ? v : min(crowdT, 60); };
export const quiet = s => { t = max(t, s); }, season = () => { t = min(t, 15); due9 = 1; }; let due9 = 0; export const due = () => due9 && X.many(); // the day of the hunters goes before the next King
/* every fourth group lies in the grass near something you want. Only the first of them is announced, later a glint by day or a lamp at night has to be enough. TC.quit: they go home when you never came by */
function lurk(q, l) { const s = TC.arrive(q, l), T9 = G.saved.d.tips; if (!s) return 0; band = { l: [s], n: l.length, t: 0, w: 0, lie: 1 }; if (!T9.lurk) { T9.lurk = 1; G.saved.save(); G.banner('Hunters in the grass', 'They wait for you somewhere near. Press Q to smell them'); } return 1; }
function send(more) {
  const d = more ? 1 : clamp(dots() + (X.many() ? 1 : 0), 1, 5), turn9 = !more && !camp && d > 1 ? ++turnN : 1, wait = turn9 % 4 === 3 && TC.may() && TC.place(); if (wait) return lurk(wait, M.ranks(min(d, 4), 1, X.hard()));
  const l = more ? ['rifle', 'rifle'] : M.ranks(d, strong(), X.hard() || me.world > 2), e = l.find(r => NAME[r]), rest = turn9 % 2 === 0, car = !more && !rest && G.tier9() > 2 && d > 4 && rnd() < .6 && E9.origin(), lane = car ? null : BT.lane(), q = car || (lane ? [lane.x - sin(lane.a) * (rest ? 9 : 0), lane.z - cos(lane.a) * (rest ? 9 : 0)] : M.beach()); if (!q) return 0; // a camp stands a little inland of its boat
  const T9 = G.saved.d.tips, k = car ? 'jeep' : e, n = l.length - (e ? 1 : 0), men = `${n} ${n > 1 ? 'men' : 'man'}`; A.horn(); if (k) T9['w' + k] = (T9['w' + k] || 0) + 1; T9.man = (T9.man || 0) + 1; G.saved.save();
  if (rest) { call('A hunter camp', `. ${e ? WHO[e][0].toUpperCase() + WHO[e].slice(1) + ` and ${men} guard` : men[0].toUpperCase() + men.slice(1) + ' guard'} a power egg`, ...q, () => { const s = M.party(l, q, lane, 1); if (s) { TC.hold(s, s.x, s.z); camp = { l: [s], x: s.x, z: s.z, t: PACE.camp, top: d > 3 }; X.egg(s.x, s.z, X.rarity([0, 60, 30, 9, 1])); } }); coming.at(-1).calm = 1; return 1; }
  call(more ? 'Reinforcements incoming' : k ? NAME[k][0] : 'Hunters incoming', k && T9['w' + k] < 3 ? NAME[k][1] : k ? `, with ${car && e ? WHO[e] + ' and ' : ''}${men}` : !more && T9.man < 3 ? '. Run sideways when the red line locks' : `. ${men[0].toUpperCase() + men.slice(1)} with guns`, ...q, () => { const s = M.party(l, q, lane, 0, !!car); if (s && !more) CP.band(...q); if (s && more && band) band.l.push(s); else if (s) band = { l: [s], n: l.length, t: 0, w: 0, top: d > 3, said: more }; }); return 1;
}
/* the men of one group that still stand, also those on the water or in the car */
const left = g => G.beasts.filter(b => g.l.includes(b.squad) && b.K.man && !b.K.car && alive(b));
/* the best they had is dead: they need time, and the dots start again */
const beaten = top => { if (!top) return; me.heat = 1; t = max(t, PACE.truce); if (camp) camp.t = max(camp.t, PACE.truce); G.banner('The hunters pull back', 'They have to find new men first'); };
function hunters(dt, stop) {
  if (was === null) was = me.form; if (me.form > was) { was = me.form; me.heat = max(1, me.heat + 1); t = max(t, PACE.first); } me.heat = clamp(me.heat - dt * .005 * (me.hid > .5 ? 4 : 1), PACE.floor[at()], PACE.dots[at()]);
  const aboard = E9.aboard(); if (stop) { if (band) { const l = left(band); for (const b of l) if (far(b) > 60 || b.elite && abs(turn(G.view.yaw, Math.atan2(b.x - me.pos.x, b.z - me.pos.z))) > 1) b.drop(); else if (!b.elite && b.state !== 'flee' && b.state !== 'stun') { b.state = 'flee'; b.t = 9; if (!band.ran) { band.ran = 1; G.say(b, 'Run!', '#ffd66b', 24, 2); } } const car = G.beasts.find(b => b.K.car && alive(b) && band.l.includes(b.squad)); if (car && (far(car) > 60 || abs(turn(G.view.yaw, Math.atan2(car.x - me.pos.x, car.z - me.pos.z))) > 1)) car.drop(); else if (!car && !l.length && !aboard) band = null; } return; }
  if (band?.lie) { band.t += dt; if (band.l[0].lie?.up) { band.lie = 0; band.t = 0; } else if (!left(band).length || band.t > 80 && TC.quit(band.l[0])) { band = null; t = max(t, 45); } }
  else if (band) { band.t += dt; const l = left(band); band.far = aboard || G.beasts.some(b => alive(b) && b.K.man && band.l.includes(b.squad) && far(b) < 45) ? 0 : (band.far || 0) + dt; if (band.far > 40) { for (const b of G.beasts) if (b.K.man && band.l.includes(b.squad)) b.drop(); G.tip('outrun', 'You lost them', 'Hunters go home when you stay far away'); band = null; t = max(t, 45); } else if (l.length || aboard || G.beasts.some(b => b.K.car && alive(b) && band.l.includes(b.squad))) { t = max(t, 45); } else if (band.t > 8 && !coming.length) { beaten(band.top); band = null; } }
  if (camp) { camp.t -= dt; const l = left(camp); if (!l.length && !aboard && !coming.length && camp.t < PACE.camp - 8) { t = max(t, 45); if (band) band.top ||= camp.top; else beaten(camp.top); camp = null; } else if (camp.t < 0 && l.length && !band && !fight(40)) { for (const s of camp.l) s.camp = null; band = { ...camp, n: l.length, t: 9, w: 0 }; call('Hunters incoming', '. They left their camp', l[0].x, l[0].z, 0, 6, l[0]); camp = null; } }
  if (me.form < 2 || G.tier9() < 1 || coming.length || dots() < 1 && !X.many() || (t -= dt) > 0 || band || fight(26) && t > -45 || !GU.may('men')) return; if (send()) { due9 = 0; t = (PACE.hunt - PACE.dot * dots()) * (X.many() ? .6 : 1) * (X.hard() ? .75 : 1) * rnd(.9, 1.1); } else t = 5;
}
export const places = () => camp ? [camp] : [], gone = () => { band = camp = null; };

/* ---------- 3. crowds: many weak ones at once ---------- */
/* one or two bites each, whatever your build. They run in circles for a while instead of away, so you can take them one after the other. All of them together are worth PACE.worth of a level: the fun is the chain, the food and the frenzy */
const CROWD = [[['rat', 14, 'Rats everywhere'], ['chick', 12, 'Chicks everywhere']], [['chicken', 11, 'A flock of jungle fowl'], ['piglet', 8, 'A litter of piglets'], ['rat', 16, 'Rats everywhere']], [['piglet', 10, 'A litter of piglets'], ['dog', 6, 'Hungry strays'], ['chicken', 14, 'A flock of jungle fowl']], [['fawn', 10, 'A herd of young deer'], ['dog', 8, 'Hungry strays'], ['piglet', 12, 'A litter of piglets']], [['deer', 9, 'A herd of deer'], ['dog', 10, 'Hungry strays'], ['boar', 7, 'A gang of boars']], [['deer', 12, 'A herd of deer'], ['dog', 12, 'Hungry strays'], ['cow', 7, 'A herd of cows']]]; let crowdT = 55, crowd = null, last = '', late = [];
/* a clear spot at the edge of what you see: near for a small body, which sees little over the grass */
const open = () => { let b = null; for (let i = 0; i < 6; i++) { const q = PR.place9(13 + 3.2 * at(), (i % 2 ? 1 : -1) * rnd(.40, .85)); if (q && !clear(q[0], q[1], 3)) q[2] += .6; if (q && !(b && b[2] <= q[2])) b = q; } return b && b[2] < 1 ? b : null; };
/* n of them in one place. all: how many share the points */
function bring(k, n, q, all) {
  const K = KINDS[k], hp = G.power() * 1.25, l = [];
  if (k === 'dog') { const c = X.dogs(n); if (c) l.push(...G.beasts.slice(-c)); for (const b of l) { b.frail9 = 1; b.lead = 0; b.title = 'Stray'; b.K = { ...b.K, dmg: b.K.dmg * .5 }; } A.howl(.6); }
  else for (let i = 0; i < n * 3 && l.length < n; i++) { const a = i * 2.4, r = .8 + .8 * sqrt(i) * (1 + K.r), x = q[0] + sin(a) * r, z = q[1] + cos(a) * r; if (wet(x, z) > -.25 || !clear(x, z, K.r + .15) || slope(x, z) > .7) continue; const b = G.make(k, x, z, {}); b.pen = { x: q[0], z: q[1], r: 7.5 + 3 * K.r, t: 18 }; b.home = [...q]; b.alarm = -.6; b.in9 = 0; l.push(b); }
  for (const b of l) { b.max = b.hp = min(b.max, hp); b.prone9 = 0; b.few9 = b.lvMul = X.need() * PACE.worth[at()] / (all * K.xp); } return l;
}
export const herd9 = () => !!crowd && crowd.l.some(alive); // words.js asks: a headline about a crowd that is eaten already is not shown
function crowds(dt, stop) {
  late = late.filter(b => alive(b) && !(far(b) > 60 && (b.drop(), 1)));
  crowdT -= dt; // also while a crowd is here, or during a fight: only the start waits
  if (crowd) { const l = crowd.l.filter(alive); crowd.t -= dt; if (crowd.two && l.length < 4 && crowd.t > 14 && !stop) { const q = crowd.k === 'dog' ? [0, 0] : open(); if (q) { const m = bring(crowd.k, crowd.two, q, crowd.all); crowd.two = 0; if (m.length) { crowd.l.push(...m); G.say(m[0], 'More of them', '#ffd66b', 24, 2); } return; } } if (!l.length || crowd.t < 0) { if (!l.length && crowd.t > 0 && crowd.l.every(b => b.dead)) { G.say(me.pos, 'CLEAN SWEEP', '#ffd66b', 34, 2); G.rage(25); G.rest(60); G.event('sweep'); } for (const b of l) { b.pen = null; if (far(b) > 60) b.drop(); else late.push(b); } crowd = null; } }
  if (stop || crowd || coming.length || crowdT > 0 || fight(34) && crowdT > -45 || X.busy()) return; const L = CROWD[at()].filter(q => q[0] !== last), [k, n, name] = L[rnd(L.length) | 0], two = me.form > 1 ? ceil(n * .7) : 0, q = k === 'dog' ? [0, 0] : open(); if (!q) { crowdT = 3; return; }
  const l = bring(k, n, q, n + two); if (l.length < 4) { crowdT = 5; for (const b of l) b.drop(); return; } last = k; t = max(t, 14); gT = max(gT, 14); /* first the meal, then the men */ crowdT = rnd(...PACE.crowd[at()]); crowd = { l, t: 45, k, two, all: n + two }; G.banner(name, k === 'dog' ? `${l.length} of them, thin and weak` : `${l.length} in one place. Get them all`);
}
/* where a frightened one of a crowd runs to: round and round, never far, never straight into your mouth */
export function pen(b, dt) { const P = b.pen; if (!P || (P.t -= dt) < 0) return 0; b.t = max(b.t, .5); if ((b.think -= dt) < 0) { b.think = rnd(.35, .8); const a = rnd(6.28), r = rnd(1.5, P.r); let x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (hyp(x - me.pos.x, z - me.pos.z) < 2.2 + me.size) { x = 2 * P.x - me.pos.x; z = 2 * P.z - me.pos.z; } b.steer(Math.atan2(x - b.x, z - b.z), 1.5 + b.K.r * 2, 4); } return 1; }

/* ---------- 4. somebody with a name ---------- */
/* the rival, the tank. Each tells: may() he wants to come, by his own rules. place() a good spot ([x, z] or { x, z, ... }) or null. arrive(spot) now he is here. here() he is on the island. word(spot) the title and the line, without it he makes his own entrance. horn: the hunters' horn sounds. rank: who goes first the first time, later it is whoever has been away longest.
   Never two strong ones at once, and after each of them the island stays quiet for a while */
const GUEST = []; let gT = 0, keep = null; export const guest = g => { if (GUEST.some(q => q.place === g.place)) return; /* once each, or one of them comes more often than its turn */ GUEST.push(g); GUEST.sort((a, b) => (b.rank || 0) - (a.rank || 0)); };
/* a strong visitor is here or announced: Kings, giants and Raung wait */
export const visit = () => GUEST.some(g => g.here() || g.soon9);
function guests(dt, stop) {
  if (was !== null && me.form > was) gT = max(gT, 25); /* first a look at your new body, then the visitor */
  if (GUEST.some(g => g.here())) { gT = PACE.guest * rnd(.85, 1.2); t = max(t, 40); crowdT = max(crowdT, 20); return; }
  if (GUEST.some(g => g.calm?.())) gT = max(gT, 60); /* somebody is on the island but wants nothing from you yet: the hunters come as usual, only no second guest */
  gT = stop ? max(gT, 70) : gT - dt; /* a rest after a King */ if (stop || band || coming.length || gT > 0 || X.busy() || fight(34) && gT > -60 || strong()) return; /* looking for a spot reads a map of the whole island, and the queue of big events may say no for 40 seconds: once in 5 s is enough, and once more at the moment he comes */
  if (!keep || !keep.g.may() || me.t > keep.t || me.t < keep.t - 6) { keep = null; let q; for (const g of GUEST.filter(g => g.may()).sort((a, b) => (a.last9 || 0) - (b.last9 || 0))) if (q = g.place()) { keep = { g, q, t: me.t + 5 }; break; } if (!keep) { gT = 2; return; } }
  if (!GU.may('guest')) return; const g = keep.g, q = g.place() || keep.q; keep = null;
  gT = 30; g.last9 = me.t; const w = g.word?.(q); if (!w) return g.arrive(q); /* he makes his own entrance */ g.soon9 = 1; if (g.horn) A.horn(); call(w[0], w[1], q.x ?? q[0], q.z ?? q[1], () => { g.soon9 = 0; g.arrive(q); }, g.lead || PACE.lead);
}
/* the radio call of a group (tactics.js): two more men, once for each group. Returns 1 when they are on their way */
export const backup = s => { if (!band || band.said || !band.l.includes(s)) return 0; band.said = 1; return send(1); };

/* stop: a King, a giant or Raung is here, or on his way */
export function step(dt, stop) { for (let i = coming.length - 1; i >= 0; i--) { const q = coming[i]; if (q.b) { if (!alive(q.b)) q.t = 0; q.x = q.b.x; q.z = q.b.z; } if ((q.t -= dt) <= 0) { coming.splice(i, 1); if (q.go && !stop) q.go(); else for (const g of GUEST) g.soon9 = 0; } } guests(dt, stop); hunters(dt, stop); crowds(dt, stop); }
export const debug = () => ({ t, band: band && { n: band.n, t: band.t, left: left(band).length }, camp: camp && { t: camp.t, left: left(camp).length }, crowd: crowd && { n: crowd.l.length, left: crowd.l.filter(alive).length, t: crowd.t }, crowdT, coming: coming.length, gT });
/* only for tests: 0 a group, 1 a camp, 2 a crowd, 3 a guest */
export const test = k => { if (k === 2) crowdT = -1; else if (k === 3) gT = -1; else if (!coming.length) { turnN = k === 4 ? 2 : k ? 1 : 0; band = camp = null; send(); t = 60; } };
