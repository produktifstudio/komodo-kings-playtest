// Why you hatch again: the end screen offers two lives. The first one goes back to the island you died on: your bones lie where you fell, and whoever got you is still there.
// The second one is an island you do not know, with a rule of its own. Nothing here makes an enemy stronger.
import { BIOMES, LAND, anyLand } from './island.js';
import { MUT, pick } from './powers.js';
import { FAM } from './gear.js';
import { BROOD, BIDS } from './brood.js';
import { KINGS } from './breeds.js';
import { KINDS } from './rules.js';
import { PATHS, PIDS } from './shapes.js';
import * as BK from './book.js';
import * as SS from './screens.js';
import * as TA from './tales.js';
import * as VG from './voyage.js';
import * as WD from './words.js';
const $ = i => document.getElementById(i), R = Math.random, any = l => l[R() * l.length | 0], hyp = Math.hypot;
/* the bones a kill of revenge is worth, and the first win of a body on a danger level */
const PAY = { small: 8, king: 14, giant: 25, first: 15 };
let G, me, X, D, lives = [], next = null, look = 0; /* the home screen asks before the game itself is there */
export const know = d => { D = d; }, init = (g, x) => { G = g; me = g.me; X = x; D = g.saved.d; };

/* ---------- whoever got you ---------- */
const NAMES = new Set(Object.values(KINDS).map(k => k.name)), one = by => by === 'the pack' ? 'Wild dog' : by, kingOf = by => KINGS.findIndex(k => k.name === by), low = s => s[0].toLowerCase() + s.slice(1);
/* the name with its article in the middle of a sentence. Somebody without an article is somebody */
const the = by => by === 'the pack' ? 'the pack' : /^the /i.test(by) ? low(by) : NAMES.has(by) ? `the ${low(by)}` : by;
/* who will be there when you come back: an animal of this island, a King or the giant. Hunger, fire and people come and go */
export function foe() { const by = me.byK; if (!by || me.level < 3 || me.lab) return null; const k = kingOf(by); if (k >= 0) return { by, king: k, pay: PAY.king }; if (X.titan()?.title === by && Array.isArray(me.gia)) return { by, gia: [...me.gia], pay: PAY.giant }; return by === 'the pack' || NAMES.has(by) && !Object.values(KINDS).find(q => q.name === by).man ? { by, pay: PAY.small } : null; }

/* ---------- the two lives ---------- */
/* no rule comes back before you have seen all the others */
function rule(not) { const l = VG.births(), seen = Array.isArray(D.seen9) ? D.seen9.filter(k => l.includes(k)) : []; let o = l.filter(k => !seen.includes(k) && k !== not); if (!o.length) { seen.length = 0; o = l.filter(k => k !== not); } const k = any(o); D.seen9 = [...seen, k]; return k; }
const main = () => me.mut[0]?.id || pick(0), other = f => { let k = pick(0); for (let i = 0; i < 80 && MUT[k][0] === f; i++) k = pick(0); return k; };
const egg = l => BROOD[l.breed]?.name || `${FAM[MUT[l.id][0]].name} egg`, crimson = '#ff7a5c';
const back = l => { const m = l.foe, B = D.last, p = me.level >= 3 && B && MUT[B.m]; const a = m ? [`${TA.who(m.by === 'the pack' ? 'pack' : m.by).replace(/^An? /, 'The ')} is still here`, X.demo() ? 'Get even and you grow at once' : `Get even for ${m.pay} bones`, 'skull', 'ember'] : ['You know this island now', 'The same blood, one more try', 'bones', 'spirit']; return `<i class="tw">${VG.medal(a[2], a[3])}<span><em>${a[0]}</em>${p ? `Your bones hold ${p[2]}` : ''}<u>${a[1]}</u></span></i>`; };
export function offer() {
  const id = main(), f = MUT[id][0], land = anyLand([LAND.id]), own = BIDS.filter(b => BK.has('egg.' + b) && b !== me.breed);
  lives = [{ go: 1, land: [LAND.id, LAND.seed], id, breed: me.breed, foe: foe() }, { land, id: other(f), breed: own.length && R() < .3 ? any(own) : null, twist: rule() }];
  let e = $('two'); if (!e) { e = document.createElement('div'); e.id = 'two'; $('endb').before(e); e.onclick = q => { const b = q.target.closest('button'); if (b) X.go(+b.dataset.n); }; }
  e.hidden = false; e.innerHTML = `<h3>Your next life</h3>${lives.map((l, i) => `<button id="life${i}" class="isle" data-n="${i}"><i class="pic"></i><small>${egg(l)}</small><b>${l.go ? 'Go back' : BIOMES[l.land[0]].name}</b>${l.go ? back(l) : VG.say(l.twist)}</button>`).join('')}`;
  [...e.querySelectorAll('button')].forEach((b, i) => SS.poster(b, lives[i].land[0])); G.saved.save(); return e;
}
export const list = () => lives, hide = () => { lives = []; if ($('two')) $('two').hidden = true; };
/* a life is chosen: the nest asks for its island, and begin() for the rest */
export const choose = i => next = lives[i] || null;
export const land = () => next?.land, drop = () => { next = null; };
/* the first moment of that life. True when it has said its own headline */
export function born() {
  const l = next; next = null; me.back9 = l?.go ? 1 : 0; if (!l) return 0; if (l.twist) { me.twist = l.twist; return 1; }
  const m = l.foe; if (m) { me.mad9 = { by: m.by, pay: X.demo() ? 0 : m.pay }; if (m.king >= 0) me.kord = [m.king, ...me.kord.filter(k => k !== m.king)]; if (m.gia && !X.demo()) me.gia = m.gia; } return 1;
}
/* what the rule puts into the egg, once the animal is made */
export const gift = () => { if (!me.daily9 && !me.lab) VG.gift(X); };
export const headline = () => me.twist ? [`${LAND.b.name}: ${VG.rule()[0]}`, `${VG.rule()[1]}. ${VG.rule()[2]}`] : me.mad9 ? ['Back again', `${TA.who(me.mad9.by === 'the pack' ? 'pack' : me.mad9.by).replace(/^An? /, 'The ')} is still here`] : ['Back again', 'The same island, a new body'];

/* ---------- getting even ---------- */
export const mad = b => !!me.mad9 && !me.even9 && b.mad9 === 1;
export const tag = b => mad(b) ? 'It got you last time' : '';
/* the bones of revenge. They are counted into this life like the bones of a champion */
export function even() { const v = me.mad9?.pay || 0; if (v) me.bone9 = (me.bone9 || 0) + v; me.mad9 = null; return v; }
export function step(dt) {
  if (!me.mad9 || me.even9 || (look -= dt) > 0) return; look = .6; const n = one(me.mad9.by); let b = X.beasts().find(q => q.mad9 === 1 && !q.dead && q.state !== 'gone');
  if (!b) { let d = 90; for (const q of X.beasts()) { if (q.dead || q.state === 'gone' || X.name(q) !== n && q.title !== n || q.rot9) continue; const e = hyp(q.x - me.pos.x, q.z - me.pos.z) - (q.lead ? 40 : 0); if (e < d) { d = e; b = q; } } if (b) b.mad9 = 1; }
  if (b && !me.met9 && hyp(b.x - me.pos.x, b.z - me.pos.z) < 34) { me.met9 = 1; WD.side(`${TA.who(n).replace(/^An? /, 'The ')} that got you is close`, crimson); }
}

/* ---------- farther than ever, said while it happens ---------- */
export function far(at, best) { if (me.far9 || me.lab || me.daily9 || !(best > .5) || at <= best + .01) return; me.far9 = 1; WD.side('Farther than ever before', '#ffcf73'); }

/* ---------- which body has won where ---------- */
const marks = () => D.marks9 && typeof D.marks9 === 'object' && !Array.isArray(D.marks9) ? D.marks9 : D.marks9 = {}, bit = p => 1 << PIDS.indexOf(p);
/* a giant is dead. The first time of a body on a danger level pays bones */
export function won() { if (me.danger < 1 || !PIDS.includes(me.path) || X.demo() || me.lab || me.daily9) return 0; const m = marks(), k = me.danger; if (m[k] & bit(me.path)) return 0; m[k] = (m[k] | 0) | bit(me.path); me.bone9 = (me.bone9 || 0) + PAY.first; me.mark9 = `${PATHS[me.path].name}, first win on ${X.level(k)}: ${PAY.first} bones. `; return PAY.first; }
export const word = () => me.mark9 || '';
export const row = k => k < 1 || !Object.keys(marks()).length ? '' : `<span>Won here</span>${PIDS.map(p => `<s class="${marks()[k] & bit(p) ? 'on' : ''}">${PATHS[p].name}</s>`).join('')}`;
/* for the home screen, once every lock is open: the first body without a win on the highest level you have opened */
export function aim(k) { const p = PIDS.find(p => !(marks()[k] & bit(p))); return k > 0 && p && Object.keys(marks()).length ? `${PATHS[p].name} has not won on ${X.level(k)} yet.` : ''; }
