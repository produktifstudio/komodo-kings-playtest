// The dragon book: everything you have ever been, met and unlocked, and what to try next. It outlives every life.
// It has its own place in the browser (komodo-book), written the moment something is found and merged with what is already there, so closing the
// page or a second window loses nothing. The pictures are photographs of the real game, taken by tools/evo/book_pics.py (run it again when the art changes).
// For other screens: BK.next(2) gives the closest unlocks as data, BK.nextHTML() as ready HTML for any element.
import { Ed } from './edition.js';
import { LINES, LIDS, SLOTS, thing, does, next as nextPart } from './evo/genes.js';
import { BROOD, BIDS } from './brood.js';
import { PATHS, PIDS } from './shapes.js';
import { BREEDS, KINGS } from './breeds.js';
import { BOSSES, FORMS } from './rules.js';
import { BIOMES } from './island.js';
import { say as tr } from './input.js';
const $ = i => document.getElementById(i), KEY = 'komodo-book', ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];

/* ---------- every page and every entry ---------- */
// the shortest way to every part: what to eat between one evolution and the next. b birds, v rats, s deer, o boar, f dogs and cats, u cows, d pterodactyls. tools/test/book.py reach walks all of them
const WAY = {
  bird: { wings: 'b bbbbb bbbbbb', crown: 'bb bbbbbbb bbbbbbbb', tail: 'bbb bssdbb bssdbbb', back: 'bbbb vssdb vssdbb' },
  dragon: { wings: 'bbbd vvvdd vvvddd', crown: 'vvvdddd vvvddddd vvvdddddd', back: 'bbbdd vvfdddd vvfddddd', tail: 'bbodd bboddddd bbodddddd' },
  stag: { crown: 'bs vsss vssss', tail: 'bbs bbbbs bbbbss', back: 'vss vvss vvsss' },
  bull: { crown: 'vvvu vvvuu vvvuuu', back: 'bbbu bbbuu bbbuuu', tail: 'bbou bbouu bbouuu' },
  boar: { crown: 'bo vooo voooo', back: 'bbo vvoo vvooo', tail: 'bboo bbooooo bboooooo' },
  fang: { crown: 'bvf vvvff vvvfff', tail: 'bbf bbfff bbffff', back: 'vvf vvff vvfff' },
  venom: { tail: 'v vvvv vvvvv', crown: 'vv vvvvvv vvvvvvv', back: 'vvv bbbvv bbbvvv' } };
const FOOD = { b: 'birds', v: 'rats', s: 'deer', o: 'wild boar', f: 'wild dogs and big cats', u: 'cows and buffalo', d: 'pterodactyls' }, EARLY = { stag: 'Eat fawns before your first evolution', boar: 'Eat piglets before your first evolution' };
// what a hatchling can already catch, and which body it leads to
const CALF = { raptor: 'Fawns', hydra: 'Rats', goliath: 'Piglets', drake: 'Chicks and jungle fowl' };
const way = w => { const l = []; [...w].forEach((c, i) => { if (l.at(-1)?.[0] === c) l.at(-1)[1] = i + 1; else l.push([c, i + 1]); }); return l.map(([c, n], i) => `${i ? '' : 'Eat '}${i && i === l.length - 1 ? 'then ' : ''}${FOOD[c]} until your ${ORD[n]}${i ? '' : ' evolution'}`).join(', '); };
const WHO = { plain: 'The one every hatchling runs from', runner: 'Pounces, jumps back, and pounces again', ring: 'Fights with its tail', scar: 'Old and slow. It slams the ground', night: 'It pretends to attack, and waits for you to dodge', iron: 'Runs straight at you like a bull', mouths: 'Two heads, and both of them bite', wing: 'Its wings blow you off your feet', pale: 'Rolls away and waits for your mistake' };
const NATIVE = { warden: ['The Broken Horn', 'only in the savanna', 'He guards his calves. On the side of his broken horn he does not see you'], shade: ['Night Tiger', 'only in the jungle', 'It comes closer while you look away, and stops while you look'], rockback: ['Rockback', 'only in the red canyons', 'Its stone breaks when it runs into a rock'], cinder: ['Cinder Dogs', 'only near the volcano', 'Water puts out their fire'], snowbull: ['The Snow Bull', 'only in the snow', 'Dash through the wave of cold, and his feet are stuck'], reefcrab: ['Reef Crab', 'only on the coral shore', 'Hit from the side, it falls on its back'] };
const SIZE9 = ['Small', 'Bigger', 'Full grown'], ENT = {}, add = (id, o) => { ENT[id] = { id, ...o }; return id; };
// name, css colour, one line about the page, entries. An entry: name, text once it is found, hint until then, demo: can be found in the free demo
export const PAGES = [
  { id: 'egg', rows: 4 /* the picture still has a tenth body, which is only for clips */, name: 'Special eggs', css: '#ffb938', text: 'Hard deeds and strange deeds put new eggs in your nest', l: BIDS.map(i => { const b = BROOD[i]; return add('egg.' + i, { name: b.name, text: `${b.good}. ${b.bad}. Leans to the ${LINES[b.line].name} bloodline`, hint: b.deed, demo: b.demo }); }) },
  { id: 'body', name: 'Bodies', css: '#f6f1e7', text: 'Chosen at your first evolution, and yours for that whole life', l: PIDS.map(i => add('body.' + i, { name: PATHS[i].name, text: PATHS[i].text, hint: `Choose the ${PATHS[i].name} at your first evolution. ${CALF[i]} lead there`, demo: 1 })) },
  ...LIDS.map(l => { const L = LINES[l]; return { id: l, name: L.name, css: L.css, text: `Comes from ${L.from}`, l: Object.entries(L.parts).flatMap(([s, p]) => WAY[l][s].split(' ').map((w, i) => add(`part.${l}.${s}.${i + 1}`, { name: thing(p), sub: SIZE9[i], text: does({ on: { [s]: p }, tier: { [s]: i + 1 } }, s), hint: way(w), way: w, early: !i && s === 'crown' && EARLY[l], demo: w.length === 1 || !i && s === 'crown' && !!EARLY[l] }))) }; }),
  { id: 'king', name: 'Kings and giants', css: '#ffc65a', text: 'Three Kings come to every island, and then a giant', l: [...KINGS.map((k, i) => add('king.' + i, { name: k.name, text: k.line, hint: k.from ? 'A King. He waits from the second island on' : 'A King. They come once you are a Dragon, after your fourth evolution', dark: 1 })), ...BOSSES.map((b, i) => add('giant.' + b.k, { name: b.name, text: b.line, hint: 'A giant. One of the six waits at the end of every island, in one of five elements', dark: 1 })), add('giant.mecha', { name: 'The Harvester', text: 'Sawit Corp built it to clear islands. Get behind it while the saw is stuck', hint: 'A machine. It falls from the sky on the second island, and again on every third one after that', dark: 1 }), add('giant.buster', { name: 'Komodo Buster', text: 'Every punch sends you flying. Bite the fuel drums while its fists are stuck', hint: 'Break two plantations on the second island, and Sawit Corp sends it', dark: 1 })] },
  { id: 'native', name: 'One of a kind', css: '#ff9a4a', text: 'Every island hides one creature that lives nowhere else', l: Object.entries(NATIVE).map(([i, [name, on, text]]) => add('native.' + i, { name, text, hint: `Lives ${on}. Follow the tracks once you have evolved twice`, dark: 1 })) },
  { id: 'adult', name: 'Adults', css: '#ff6a5a', text: 'Your own kind. Every one of them fights in its own way', l: Object.entries(BREEDS).map(([i, b]) => add('adult.' + i, { name: b.name, text: WHO[i], hint: b.from ? `An adult that comes once you are a ${FORMS[b.from].name}` : 'An adult that walks every island from your first day', dark: 1, demo: b.from < 2 })) },
  { id: 'isle', name: 'Islands', css: '#7ed07a', text: 'Every new egg hatches on another island', l: Object.entries(BIOMES).map(([i, b]) => add('isle.' + i, { name: b.name, text: b.text, hint: 'Hatch a new egg, and you wake up on another island', demo: 1 })) } ];
export const ALL = Object.keys(ENT), entry = id => ENT[id], open9 = e => !Ed.demo || e.demo;

/* ---------- what you have found ---------- */
const plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, nums = o => Object.fromEntries(Object.entries(plain(o)).filter(q => typeof q[1] === 'number' && isFinite(q[1]) && q[1] > 0)), clean = s => { s = plain(s); return { v: 1, old: +(s.old === 1 && plain(s.got) === s.got), got: nums(s.got), beat: nums(s.beat), best: nums(s.best), hat: nums(s.hat), nest: nums(s.nest), new: nums(s.new) }; };
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return clean(0); } };
export let D = read(); let G, me, queue = [], wait = 0, scan = 0;
/* another window may have found something too: nothing that is stored is ever taken away */
export function save() { const o = read(); for (const k of ['got', 'beat', 'best', 'hat', 'nest']) for (const i in o[k]) D[k][i] = Math.max(D[k][i] || 0, o[k][i]); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { } }
export const has = id => !!D.got[id], count = (l = ALL) => l.filter(has).length;
/* quiet: credit for old lives, without a message and without the mark of something new */
function find(id, quiet) { if (!ENT[id] || D.got[id]) return false; D.got[id] = 1; if (!quiet) D.new[id] = 1; return true; }
const nameOf = id => { const e = ENT[id]; return (e.sub && e.sub !== SIZE9[0] ? (e.sub === SIZE9[1] ? 'Bigger ' : 'Full grown ') + e.name.toLowerCase() : e.name); };
const mark = l => { const s = S(); s.new9 = [...new Set([...Array.isArray(s.new9) ? s.new9 : [], ...l])]; };
function found(id) { if (find(id)) { mark([id]); queue.push(id); save(); return true; } return false; }
const parts = (g, f) => SLOTS.filter(s => g.on[s]).flatMap(s => Array.from({ length: g.tier[s] || 1 }, (_, i) => `part.${g.line[s]}.${s}.${i + 1}`)).filter(f);
/* old saves know every shape you had (body.wings.crown.back.tail), but not which animal a part came from when two bloodlines grow the same one: then the other parts decide, or else the body.
   This is a guess, so it happens once per book (old: 1): lives of this version write down the true animal themselves. An egg is never guessed: Patchwork only when all four parts have one possible animal */
function credit(d) {
  if (D.old) return; D.old = 1; const f = id => find(id, 1); for (const q of d.forms9 || []) { const [b, ...on] = q.split('.'), can = SLOTS.map((s, i) => on[i] ? LIDS.filter(l => LINES[l].parts[s] === on[i]) : []), sure = can.filter(c => c.length === 1).map(c => c[0]); f('body.' + b); const l = can.map(c => c.find(q => sure.includes(q)) || c.find(q => LINES[q].body === b) || c[0]); l.forEach((q, i) => q && f(`part.${q}.${SLOTS[i]}.1`)); if (new Set(sure).size > 3) f('egg.patch'); }
  if (d.wins > 0) { f('giant.titan'); f('egg.coal'); D.beat['giant.titan'] ||= 1; } if (d.island > 1) f('giant.titan'); if (d.island > 2) { f('giant.ape'); f('egg.far'); D.beat['giant.ape'] ||= 1; } if (d.island > 3) { f('giant.naga'); D.beat['giant.naga'] ||= 1; } if (d.runs > 0) f('isle.savanna'); if (d.runs > 0 && BIOMES[d.land]) f('isle.' + d.land); save();
}

/* ---------- one life: what the eggs ask for. It lives in stats, so it is saved with the life ---------- */
const S = () => plain(G.stats.bk) === G.stats.bk ? G.stats.bk : G.stats.bk = {}, won = () => Array.isArray(S().won) ? S().won : S().won = [], up = (i, v) => { const s = S(), n = BROOD[i].n; s[i] = Math.max(+s[i] || 0, v); if (s[i] > (D.best[i] || 0)) { D.best[i] = s[i]; save(); } if (s[i] >= n && found('egg.' + i)) won().push(i); }, more = i => up(i, (+S()[i] || 0) + 1);
const kinds4 = g => new Set(SLOTS.filter(s => g.on[s]).map(s => g.line[s])).size; // how many different animals you wear
const kingOf = b => KINGS.findIndex(k => k.name === b.title);
export function on(k, v, o) {
  if (!me || me.lab) return;
  if (k === 'night') more('knight');
  if (k === 'eat' && /^(chick|chicken|eagle)$/.test(v)) more('sky'); else if (k === 'gold') up('sun', 1); else if (k === 'hide') more('grass'); else if (k === 'night' && me.level <= 3) up('night', 1); else if (k === 'evolve') up('patch', kinds4(me.genes));
  else if (k === 'kill' && o) { const id = v === 'rival' ? 'adult.' + (o.breed || 'plain') : v === 'king' ? 'king.' + kingOf(o) : o.K?.boss ? 'giant.' + (o.kin9 || v) : o.K?.nat ? 'native.' + v : null; if (!ENT[id]) return; found(id); D.beat[id] = (D.beat[id] || 0) + 1; save(); if (v === 'rival' && me.form < 2) up('scar', 1); if (v === 'king' && me.path === 'hydra') up('rot', 1); if (v === 'titan') up('coal', 1); if (o.K.boss) more('far'); }
}
/* right after an evolution, on the film: what is new */
export function grown() { const l = [`body.${me.path}`, ...parts(me.genes, () => 1)].filter(id => find(id)); if (l.length) { mark(l); save(); $('films').insertAdjacentHTML('beforeend', `<p class="new9">New in your book: ${l.map(nameOf).join(', ')}</p>`); } return l.length > 0; }
/* a life begins, or goes on */
export function born() { queue = []; wait = 0; found('isle.' + G.land()); if (me.breed) { D.hat[me.breed] = (D.hat[me.breed] || 0) + 1; delete D.new['egg.' + me.breed]; save(); } }
export function step(dt) {
  if (me.lab) return; if ((scan -= dt) < 0) { scan = .5; found('isle.' + G.land()); for (const b of G.beasts) { if (b.dead || b.state === 'gone' || b.state === 'rise') continue; const r = b.kind === 'rival' ? 24 : b.kind === 'king' ? 40 : b.K.boss ? 90 : b.K.nat && b.state === 'fight' ? 20 : 0; if (r && Math.hypot(b.x - me.pos.x, b.z - me.pos.z) < r) found(b.kind === 'rival' ? 'adult.' + (b.breed || 'plain') : b.kind === 'king' ? 'king.' + kingOf(b) : (b.K.nat ? 'native.' : 'giant.') + b.kind); } }
  if (!queue.length || me.t < 40 || (wait -= dt) > 0) return; wait = 9; const e = queue.filter(i => i.startsWith('egg.')), l = e.length ? e : queue.slice(0, 3); // words.js drops it in a fight, so it asks again later
  const seen = () => { queue = queue.filter(i => !l.includes(i)); }; if (e.length) G.side(`For your next life: ${l.map(nameOf).join(', ')}`, '#ffd66b', seen); else G.side(`New in your book: ${l.map(nameOf).join(', ')}`, '#ffd66b', seen);
}

/* ---------- what is closest ---------- */
export const mine = i => { const b = BROOD[i], s = Math.min(+S()[i] || 0, b.n); return { id: 'egg.' + i, k: s / b.n, name: b.name, text: b.deed, more: b.n > 1 ? `${s} of ${b.n} ${b.unit}` : 'Not yet', n: s, of: b.n }; };
export function next(n = 2) {
  const l = BIDS.filter(i => !has('egg.' + i) && open9(ENT['egg.' + i])).map(mine), q = me.path || me.t > 0 ? nextPart(me.genes) : null, id = q && `part.${q.line}.${q.slot}.${q.up ? Math.min(3, (me.genes.tier[q.slot] || 1) + 1) : 1}`, e = ENT[id];
  if (e && !has(id) && open9(e) && !(Ed.demo && me.form > 0)) { const a = G.form(me.form).at, b = G.form(me.form + 1).at, left = Math.max(0, b - me.level); l.push({ id, k: Math.min(.97, Math.max(0, 1 - left / (b - a))), name: nameOf(id), text: `From eating ${LINES[q.line].from}`, more: left ? `${left} level${left > 1 ? 's' : ''} short` : 'You were about to grow it' }); }
  return l.map((x, i) => [x, i]).sort((a, b) => b[0].k - a[0].k || a[1] - b[1]).slice(0, n).map(q => q[0]);
}
const esc = s => String(s).replace(/[<&"]/g, c => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' })[c]);
/* one card for the newest egg of this life, which also names the others, and one for what is next. When nothing is left to find, more of the new eggs */
/* the same on the end of the demo, which has room for a button and one line */
export const again = () => { const w = [...new Set(won())].filter(i => BIDS.includes(i)).pop(), q = next(1)[0]; return [w ? `Hatch your new egg, ${BROOD[w].name}` : 'Hatch a new egg', q ? `${q.id.startsWith('egg.') ? 'Next egg' : 'Next in your book'}: ${esc(q.name)}. ${esc(q.text)}` : '']; };
export function nextHTML(n = 2) {
  const w = [...new Set(won())].filter(i => BIDS.includes(i)).reverse(), l = next(w.length ? n - 1 : n), k = Math.max(1, n - l.length), and = w.slice(k).map(i => BROOD[i].name); return w.slice(0, k).map((i, j) => `<li class="won"><i style="${pic('egg.' + i)}"></i><div><u>${!j && and.length ? `${w.length} new eggs in your nest` : 'New egg'}</u><b>${BROOD[i].name}</b><span>${BROOD[i].good}${and.length ? '' : '. Pick it for your next life'}</span>${!j && and.length ? `<em>Also ${and.join(', ').replace(/, ([^,]+)$/, ' and $1')}</em>` : ''}</div></li>`).join('')
    + l.map(q => `<li><i style="${pic(q.id, !has(q.id))}"></i><div><u>${q.id.startsWith('egg.') ? 'Next egg' : 'Next in your book'}</u><b>${esc(q.name)}</b><span>${esc(q.text)}</span><div class="b"><b style="transform:scaleX(${q.k.toFixed(3)})"></b></div><em>${esc(q.more)}</em></div></li>`).join('');
}

/* what this life added, for the end screen. best: the longest streak, rec: is it a record */
export const added = (best, rec, eggs) => { const l = (Array.isArray(S().new9) ? S().new9 : []).filter(i => ENT[i]), n = l.length; return [n ? `<li class="bk"><b>${n}</b><span>new in your book</span><em>${esc(l.slice(-3).map(nameOf).join(', '))}</em></li>` : '', best > 2 ? `<li><b>${best}</b><span>kills in a row</span><em>${rec ? 'Your longest streak yet' : 'Your best is ' + D9best()}</em></li>` : '', eggs ? `<li><b>${eggs}</b><span>power egg${eggs > 1 ? 's' : ''}</span></li>` : ''].join(''); };
const D9best = () => G.store.d.streak || 0;
/* ---------- the book itself ---------- */
export function pic(id, dark) { const p = PAGES.find(q => q.l.includes(id)), i = p.l.indexOf(id), R = p.rows || Math.ceil(p.l.length / 3); return `background-image:url(komodo/book/${p.id}${dark ? '-d' : ''}.webp);background-size:300% ${R * 100}%;background-position:${i % 3 * 50}% ${R > 1 ? Math.floor(i / 3) / (R - 1) * 100 : 0}%`; }
let at = 'egg', sel = ''; export const pages = () => PAGES.map(p => p.id);
const drawList = () => { $('tomen').innerHTML = `${count()} of ${ALL.length} found${Ed.demo ? `<br>The demo has ${ALL.filter(i => ENT[i].demo).length} of the ${ALL.length}` : ''}`; $('tomel').innerHTML = PAGES.map(p => { const n = count(p.l); return `<button data-p="${p.id}" class="${p.id === at ? 'on' : ''}" style="--f:${p.css};--k:${n / p.l.length}"><b>${p.name}</b>${p.l.some(i => D.new[i]) ? '<i></i>' : ''}<em>${n} of ${p.l.length}</em></button>`; }).join(''); };
function drawPage() { const p = PAGES.find(q => q.id === at); $('tomeg').innerHTML = p.l.map(i => `<button data-e="${i}" class="${has(i) ? 'got' : ''}${D.new[i] ? ' new' : ''}" aria-label="${has(i) || !ENT[i].dark ? esc(nameOf(i)) : 'Not found yet'}" style="${pic(i, !has(i))}"></button>`).join(''); $('tomeg').style.setProperty('--f', p.css); }
function drawOne() {
  const p = PAGES.find(q => q.id === at), e = ENT[sel], g = has(sel), b = e.id.startsWith('egg.') ? BROOD[e.id.slice(4)] : null, best = b && !g && Math.min(b.n, D.best[e.id.slice(4)] || 0), full = !g && !open9(e), beat = D.beat[sel] || 0, hat = b && (D.hat[e.id.slice(4)] || 0);
  $('tomeo').style.setProperty('--f', p.css); $('tomep').style.cssText = pic(sel, !g); $('tomep').classList.toggle('got', g); $('tomet').innerHTML = `<h3>${g || !e.dark ? esc(e.name) : 'Not found yet'}</h3>${e.sub ? `<u>${e.sub}</u>` : ''}<p>${esc(tr(g ? e.text : Ed.demo && e.early || e.hint))}</p>` + (g ? /^(king|giant|adult|native)/.test(sel) ? `<em>${beat ? `Beaten ${beat === 1 ? 'once' : beat + ' times'}` : 'Met, not beaten yet'}</em>` : b ? `<em>${hat ? `Hatched ${hat === 1 ? 'once' : hat + ' times'}` : 'Waiting in your nest'}</em>` : '' : full ? '<em>In the full game</em>' : best && b.n > 1 ? `<em>Your best life: ${best} of ${b.n} ${b.unit}</em>` : '');
  for (const q of $('tomeg').children) q.classList.toggle('on', q.dataset.e === sel); if (D.new[sel]) { delete D.new[sel]; save(); for (const q of $('tomeg').children) if (q.dataset.e === sel) q.classList.remove('new'); drawList(); }
}
/* a page opens at something new, or at the last thing you found on it */
export function turn(p) { at = PAGES.some(q => q.id === p) ? p : at; const l = PAGES.find(q => q.id === at); sel = l.l.find(i => D.new[i]) || l.l.filter(has).at(-1) || l.l[0]; $('tomes').textContent = l.text; drawList(); drawPage(); drawOne(); $('tomeg').scrollTop = 0; $('tomel').querySelector('.on').scrollIntoView({ block: 'nearest' }); }
export function open(p) { const n = PAGES.find(q => q.l.some(i => D.new[i])); turn(p || n?.id || at); G.sheet('tome'); $('tomel').querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
export function init(g) {
  G = g; me = g.me; credit(g.store.d); $('tomex').onclick = g.shut; for (const i of ['bk1', 'bk2', 'bk3']) $(i).onclick = () => open();
  $('tomel').onclick = e => { const b = e.target.closest('button'); if (b) { turn(b.dataset.p); $('tomel').querySelector('.on').focus({ preventScroll: true }); } }; const pickOne = e => { const b = e.target.closest('button'); if (b && b.dataset.e !== sel) { sel = b.dataset.e; drawOne(); } }; $('tomeg').onclick = pickOne; $('tomeg').addEventListener('focusin', pickOne);
}
/* a saved life may own parts that an older version never wrote down */
export function sync() { if (me.lab) return; let n = 0; for (const id of [me.path && `body.${me.path}`, ...parts(me.genes, () => 1)]) n += find(id, 1); if (n) save(); up('patch', kinds4(me.genes)); }
