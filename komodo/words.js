// Every message in the game goes through here, so the screen stays calm in a fight. Four places:
// 1. next to an animal: damage numbers and one word. Never on top of you or of the one you fight
// 2. the counter under the map: combo, ambush, sprees, crits, frenzy
// 3. high in the middle: one headline or tip at a time. Danger shows at once. News and tips wait for the end of a fight, for 3 seconds without a hit and for 6 quiet seconds after the last one, and are dropped after 30
// 4. next to the day: the name of a place, once per life, and new pages of the dragon book
// A message that is not listed below still works: a word next to its animal, or a normal headline.
import * as T from 'three';
import * as Q from './qte.js';
import { clamp, smooth, POND } from './island.js';
import { In, say as tr } from './input.js';
const $ = i => document.getElementById(i), V = new T.Vector3(), hyp = Math.hypot;
let G, me; export const init = g => { G = g; me = g.me; };

/* a bar, a prompt, the name above the animal or the body itself already tells you this */
const QUIET = /^(out of breath|finished|netted|frozen|grabbed|kicked|tossed|winded|thrown|thrown off|dropped|lost your grip|lost you|free|shaken off|kicked off|broke free|too big|jaw lock|wrestle|rip|shielded|dodged|[-+]\d.*)$/i;
/* something you did well goes to the counter */
const SKILL = /^(ambush|perfect|perfect dodge|takedown|overpowered|thrown|rammed|parry|returned|through it|sheltered|phased|blocked|blur|overdose|core torn|stone and teeth)$/i;
const HINT = /^(empty|nothing in reach|too hurt)/i, LOW = /^(\?|!|reloading|net out|flank left|flank right|cooling|missed his shot|tired|power egg)$/i;
/* headlines. DANGER: it is about to hurt you. NOW: you are winning, or you hold on, right now. Both show at once. SMALL: nice to know, but never in a fight. KEEP: the second line stays, also in a fight */
const DANGER = /^(a wave is coming|an eagle has seen|something bigger|a dog has hold|a pack |a tiger$|an adult komodo|a tyrannosaur|the sea comes back|something (heard|roared|did|is behind)|the broken horn$|two eyes in|rockback$|cinder dogs$|the snow bull$|reef crab$)/i, NOW = /^(here it comes|the sea has gone|it missed|you are holding|it is down|he is down|the mask|its leg gives way|last stand|last breath|reborn|it is dying|the storm wakes|the colossus|buto is|naga tiga is|the tyrannosaur|he calls|he has stopped|he lowers his skull$|his wings are open$|three bites$|he bites from the side$)| has come$| king rages$| ha(s|ve) fallen$/i;
const SMALL = /^(golden |it got away|you beat an adult|the pack loses|the warlock shields|welcome back|power lab|new in your book|a new egg)|( down| is dead)$/i, SKIP = /^it has you$/i, KEEP = /^day \d|landed on the beach$| (is|are) here$|^(the great run|hard rain|wall of sand|the mountain throws fire|white cold|low tide|the sea comes back)$|^(the broken horn|two eyes in the grass|rockback|cinder dogs|the snow bull|reef crab)$/i;
/* warnings, the news of the day, and help against what is in front of you right now: they never wait for a quiet moment */
const WARN = /^((night|day) \d|badly hurt|out of breath|teeth slide off|its claws are|a wave of cold|it stops when|fire is afraid|lightning loves|you are cold|he cannot see you|he lost you|too big for you|in the dust|thin ice|it left an egg|you are (on fire|poisoned|holding on)|the cold slows|lightning drains|the void drains|boars protect|it missed$|he leaps at you|a dog has hold)/i;
/* tips about something that passes. Once it is over they are not shown any more, and the next time they get another chance */
const sick = k => () => me.stt?.[k] > 0, foe9 = k => () => G.beasts.some(b => b.kind === k && !b.dead && b.state !== 'gone' && b.nat9?.s !== 'calm' && dist(b) < 40), lost9 = () => G.beasts.some(b => b.role === 'mutant' && !b.dead && b.state === 'graze'), TRUE = { 'You are wearing out': () => me.well < .1 || me.siege > 40, 'Click or Space to bite': () => me.lastBite < 0, 'Looking for food?': () => !(me.scentCool > 0), 'Teeth slide off the stone': foe9('rockback'), 'Its claws are in the way': foe9('reefcrab'), 'A wave of cold': foe9('snowbull'), 'It stops when you look at it': foe9('shade'), 'Fire is afraid of water': foe9('cinder'), 'Lightning loves metal': () => me.law?.p && G.beasts.some(b => b.K.man && !b.dead && b.state !== 'gone'), 'You are cold': () => me.law?.p && me.stamina < 60, 'In the dust': () => me.law?.p, 'Thin ice': () => hyp(me.pos.x - POND.x, me.pos.z - POND.z) < POND.r + 12, 'He cannot see you': lost9, 'He lost you': lost9, 'Badly hurt': () => me.low9, 'Frenzy': () => G.frenzy(), 'Out of breath': () => me.spent, 'Something is behind you': () => G.behind(), 'It missed': () => G.beasts.some(b => b.K.sky && !b.dead && b.state === 'stun'), 'You are holding on': () => !!G.latch(), 'Boars protect their piglets': () => G.beasts.some(b => b.kind === 'boar' && !b.dead && HOT.includes(b.state)), 'You are on fire': sick('burn'), 'You are poisoned': sick('pois'), 'The cold slows you': sick('chil'), 'Lightning drains your stamina': sick('shok'), 'The void drains you': sick('hex') };

/* ---------- is something trying to kill you? ---------- */
const HOT = ['fight', 'aim', 'rush', 'pounce', 'dive', 'mark'], dist = b => hyp(b.x - me.pos.x, b.z - me.pos.z), ok = b => b && !b.dead && b.state !== 'gone'; let hot = 0, foe = null;
function look(dt) { foe = G.latch()?.b || null; let m = 14; if (!foe) for (const b of G.beasts) if (ok(b) && (b.tag > 0 || HOT.includes(b.state))) { const d = dist(b) - (b.K.boss ? 16 : 0); if (d < m) { m = d; foe = b; } } hot = foe && (foe.K.dmg || Q.on()) || me.sinceHit < 1 ? 2 : hot - dt; }

/* ---------- where the animals are on the screen ---------- */
let fw = 1, fh = 1; const boxes = new Map(), hud = []; let hudT = 0;
function box(o) { // o: me or a beast. From the bones, so a tail or a long neck counts too
  if (boxes.has(o)) return boxes.get(o); const b = o === me ? G.body() : o.body, r = [9e9, 9e9, -9e9, -9e9]; let n = 0; b.in.updateWorldMatrix(true, false); const add = p => { V.copy(p).applyMatrix4(b.in.matrixWorld).project(G.E.cam); if (V.z > 1) return; n++; const x = (V.x * .5 + .5) * fw, y = (.5 - V.y * .5) * fh; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); };
  for (const i in b.b) add(b.b[i].position); if (!n) for (const x of [-.8, .8]) for (const y of [0, 2]) for (const z of [-1.7, 1.7]) add({ x, y, z }); const p = clamp((r[3] - r[1]) * .10, 3, 14), q = n > 1 && r[2] > 0 && r[0] < fw && r[3] > 0 && r[1] < fh ? [r[0] - p, r[1] - p, r[2] + p, r[3] + p] : null; boxes.set(o, q); return q;
}
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
function panels9() { hud.length = 0; for (const i of ['top', 'map', 'combo', 'vit', 'act', 'boss', 'got', 'ban', 'say']) { const e = $(i); if (e.hidden || i === 'ban' && !cur || !e.textContent && i !== 'map') continue; const r = e.getBoundingClientRect(); if (r.width) hud.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); if (i === 'ban') hud.ban = hud.at(-1); } if (In.mode === 'touch') hud.push([fw - 270, fh - 185, fw, fh], [0, fh - 80, 135, fh]); if (document.body.classList.contains('grip')) hud.push([fw / 2 - 190, Q.low(fh) - (fh < 480 ? 75 : 115), fw / 2 + 190, fh]); }

/* ---------- 1. next to an animal ---------- */
const list = [], live = k => list.find(f => f.k === k); // k: num, xp or word
const put = (k, o, text, color, size, x = {}) => { const f = { k, o, text, color, size, t: 0, age: 0, w: 0, s: o.slot9 ?? -1, ...x }; if (k !== 'word') { const l = list.filter(q => q.k !== 'word'); if (l.length > 2) { l.sort((a, b) => (a.o === foe) - (b.o === foe) || (a.cr || 0) - (b.cr || 0) || b.t - a.t); list.splice(list.indexOf(l[0]), 1); } } list.push(f); return f; };
/* damage: one number for each animal. Hits that land together add up, a critical hit starts a new one */
export function num(b, d, o = {}) {
  if (o.by === 'other' || o.dot && (d < b.max * .004 || b !== foe) || dist(b) > 60) return; let f = list.find(q => q.k === 'num' && q.o === b);
  if (f && f.t < .5 && f.age < 1.8 && (!o.cr || f.cr)) { f.n += d; f.t = o.cr ? 0 : Math.min(f.t, .12); if (!f.cr) f.size = Math.min(30, f.size + 1); } else { if (f) list.splice(list.indexOf(f), 1); f = put('num', b, '', '', 0, { n: d }); f.size = o.cr ? 36 : o.big ? 30 : 24; f.color = o.color || '#ffe2b0'; }
  if (o.cr) { f.cr = 1; f.size = Math.min(44, f.size + o.cr * 2); f.color = o.cr > 1 ? '#ff5d86' : '#ffd23a'; } f.text = Math.round(f.n).toLocaleString('en') + (f.cr ? '!' : ''); f.w = 0;
}
function xp(b, n) { let f = live('xp'); if (f && f.t < .5) { f.n += n; f.o = b; f.t = Math.min(f.t, .1); } else f = put('xp', b, '', '#ffd66b', 22, { n, t: -.22 }); f.text = '+' + f.n; f.w = 0; }
export function say(p, text, color = '#fff4df', size = 22) {
  const b = p === me.pos ? me : p; if (/^\+\d+$/.test(text) && b.K) return xp(b, +text); if (QUIET.test(text) && (b === me || !/^thrown$/i.test(text))) { if (/^out/i.test(text)) me.noB = 1; return; } if (HINT.test(text)) return hint(text); if (b === me || SKILL.test(text)) return streak(text, 1);
  const low = LOW.test(text) || b === p && !b.K, o = list.find(q => q.k === 'word' && !q.stay); if (b.K ? dist(b) > 45 : hyp(b.x - me.pos.x, b.z - me.pos.z) > 45) return; if (o && low && !o.low) return; if (o) list.splice(list.indexOf(o), 1); put('word', b, text, color, clamp(size * .75, 18, 26), { low });
}
/* places to try: right of the animal, left of it, above it, then around both of you, four rows each */
function spots(f, w, h) { const o = f.o, P = box(me) || [fw / 2, fh / 2, fw / 2, fh / 2], l = []; let B; if (o === me || o.K) B = box(o); else { V.set(o.x, (o.y ?? G.height(o.x, o.z)) + 1, o.z).project(G.E.cam); B = V.z < 1 && Math.abs(V.x) < 1 ? [(V.x * .5 + .5) * fw - 20, (.5 - V.y * .5) * fh, (V.x * .5 + .5) * fw + 20, (.5 - V.y * .5) * fh] : null; } if (!B) return null; const U = [Math.min(B[0], P[0]), Math.min(B[1], P[1]), Math.max(B[2], P[2]), Math.max(B[3], P[3])], y = Math.max(B[1], 0) + h * .5 + 4, R = 34;
  for (const q of [B, U]) for (let i = 0; i < 4; i++) l.push([q[2] + 10 + w / 2, y + i * R], [q[0] - 10 - w / 2, y + i * R]); for (let i = 0; i < 3; i++) l.push([(B[0] + B[2]) / 2, B[1] - 34 - h / 2 - i * R]); l.c = [(B[0] + B[2]) / 2, y]; return l; }
let said = ''; export function draw(X, W, H, label, dt) {
  if (!list.length && !(cur && In.mode === 'touch')) return; const q9 = $('say').textContent + document.body.className + $('ban').className + $('ban').textContent; if (said !== q9) { said = q9; hudT = 0; } fw = W; fh = H; boxes.clear(); if ((hudT -= dt) < 0) { hudT = .25; panels9(); } const used = [], P = box(me), F = ok(foe) && box(foe); list.sort((a, b) => (a.k === 'word') - (b.k === 'word'));
  for (let i = 0; i < list.length; i++) { const f = list[i]; f.t += dt; f.age += dt; if (f.t > (f.k === 'word' ? 1.15 : .95)) { list.splice(i--, 1); continue; } if (f.t < 0 || f.n < .5) continue;
    if (!f.w) { X.font = '800 100px "Barlow Condensed","Arial Narrow",sans-serif'; f.w = X.measureText(f.text).width / 100; } const Z = f.size * (f.cr ? 1.35 : 1.25), z = Z * (1 + .35 * smooth(.14, 0, f.t)), w = f.w * Z + 8, h = Z * .86 + 4, l = spots(f, w, h); if (!l) { f.px = null; continue; } const O = f.o !== me && f.o.K ? box(f.o) : null, foes = [F, O === F ? null : O].filter(Boolean);
    const N = O || (f.o === me ? P : null), far = r => N ? hyp(Math.max(0, N[0] - r[2], r[0] - N[2]), Math.max(0, N[1] - r[3], r[1] - N[3])) / fw : 0; let best = 0, bs = 9e9; for (let j = 0; j < l.length; j++) { const [x, y] = l[j], r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], a = w * h; let c = hyp(x - l.c[0], y - l.c[1]) / 420 + (j === f.s ? f.px == null ? -.45 : -1.4 : 0) + j * .01; if (r[0] < 8 || r[2] > fw - 8 || r[1] < 8 || r[3] > fh - 8) c += 20; if (P) c += 7 * over(r, P) / a; for (const q of foes) c += 3 * over(r, q) / a; for (const q of used) c += 12 * over(r, q) / a; for (const q of hud) { const v = over(r, q); if (v > 0) c += 3 + (q === hud.ban ? 45 : 9) * v / a; } if (far(r) > .1) c += f.k === 'word' ? 2 : 30; if (c < bs) { bs = c; best = j; } }
    if (bs > 19 && f.k !== 'word') { f.px = null; continue; } // no free place near its animal: leave the number out, the bar shows it too
    f.s = best; if (f.o.K) f.o.slot9 = best; let [x, y] = l[best]; const e = 1 - Math.exp(-dt * 16); if (f.k === 'word') { x = clamp(x, w / 2 + 8, fw - w / 2 - 8); y = clamp(y, h / 2 + 8, fh - h / 2 - 8); } if (f.px == null) { f.px = x; f.py = y; } else { f.px += (x - f.px) * e; f.py += (y - f.py) * e; } const at = () => [f.px - w / 2, f.py - h / 2, f.px + w / 2, f.py + h / 2]; if ([P, ...foes, ...used, ...hud].some(q => q && over(at(), q) > 1)) { f.px = x; f.py = y; } used.push(at()); label(f.text, f.px, f.py, z, f.color, smooth(f.k === 'word' ? 1.15 : .95, f.k === 'word' ? .85 : .65, f.t), 800);
  }
}

/* ---------- 2. the counter ---------- */
let sk = null, tag = ''; const nice = t => t.length > 1 ? t[0].toUpperCase() + t.slice(1).toLowerCase() : t;
/* p: 1 for a skill, 2 for a spree, 0 for crits in a row */
export const streak = (t, p = 1) => { if (sk && sk.p > p && sk.t > 0) return; sk = { text: nice(t), p, t: p > 1 ? 2.6 : 1.7 }; };
export const crits = n => { if (n > 2) streak(`${n} crits in a row`, 0); };
function counter(dt, combo, mult, mad) { if (sk && (sk.t -= dt) <= 0) sk = null; const a = combo > 1 ? `Combo ${combo}` : '', b = combo > 1 && mult > 1 ? 'x' + mult.toFixed(2).replace(/0$/, '') : '', c = sk ? sk.text : mad ? 'Frenzy' : '', k = a + b + c; if (k === tag) return; tag = k; hudT = 0; const e = $('combo'), h = (n, t) => { const q = document.createElement(n); q.textContent = t; return q; }; e.replaceChildren(...[a && h('b', a), b && h('em', b), c && h('i', c)].filter(Boolean)); }

/* ---------- 3. one headline at a time ---------- */
let cur = null, rest = 0, tipT = 0; const line = [], past = new Map(), gap = () => me.t < 150 && me.day < 2 && me.world < 2 ? 14 : 6, BASIC = /^(click or space|eggs are rare|you are what|looking for)/i; // past: a tip does not come twice in a row. gap: the first minutes of a life are calmer still
/* low: a tip. seen: runs once it stood there long enough to be read, three seconds */
export function banner(a, b = '', low = 0, seen) {
  if (SKIP.test(a)) return; const w = DANGER.test(a), p = w || NOW.test(a) ? 3 : SMALL.test(a) ? 0 : low ? 1 : 2, h = p > 2 || KEEP.test(a) || WARN.test(a), ok = TRUE[a] || (/^golden /i.test(a) ? () => G.beasts.some(b => b.gold && !b.dead && b.state !== 'gone') : 0), m = { a, b, p, w, h, ok, low: low || !p, seen, wait: p > 2 ? w ? 4 : 9 : /^(night|day) \d/i.test(a) ? 30 : h ? 14 : p || ok ? 30 : 9 }; if (cur?.a === a || line.some(q => q.a === a) || (!h || low) && me.t - (past.get(a) ?? -99) < (h ? 40 : 90) && me.t >= past.get(a)) return; if (!p && hot > 0) return;
  if (p > 2 ? !cur || cur.p < 3 && !/^something/i.test(a) || cur.age > 1.6 : p > 1 && !cur && rest <= 0 && can(m)) { back(); show(m); return; } queue(m);
}
const queue = m => { line.push(m); line.sort((x, y) => y.p - x.p || BASIC.test(y.a) - BASIC.test(x.a)); if (line.length > 4) line.pop(); };
/* something more important takes the place of the headline. If nobody can have read it yet, it goes back in line */
const back = () => { if (cur && cur.age < (cur.p > 2 ? 1.2 : cur.seen ? 3 : cur.h ? 2 : 1.2) && (!cur.ok || cur.ok())) queue({ ...cur, wait: cur.p > 2 ? cur.wait : cur.seen ? 45 : 20 }); };
const can = m => m.p > 2 || !Q.on() && !((In.mode === 'touch' || m.low && !m.h) && !$('got').hidden) && (m.h || tipT <= (/^click or/i.test(m.a) ? gap() - 6 : 0) && teach <= 0 && hot <= 0 && me.sinceHit > 3 && (m.p > 1 || $('boss').hidden));
function show(m) { for (const f of list) if (f.stay) f.t = Math.max(f.t, .95); cur = m; m.age = 0; past.set(m.a, me.t); m.t = m.low ? 4.2 : hot > 0 && m.p < 3 && !KEEP.test(m.a) ? 2.2 : 3.2; const e = $('ban'), h = document.createElement('b'), p = document.createElement('span'); h.textContent = tr(m.a); p.textContent = hot > 0 && m.p === 2 && !KEEP.test(m.a) && !(me.day < 2 && /^night/i.test(m.a)) ? '' : tr(m.b).replace('Press Tap', 'Tap'); e.replaceChildren(h, p); e.classList.toggle('low', !!m.low); e.classList.toggle('now', m.w); e.dataset.rank = m.h ? 'now' : 'news'; e.classList.add('on'); hudT = 0; }
export const shown = () => !!cur;
function headline(dt) {
  tipT -= dt; for (let i = line.length - 1; i >= 0; i--) if ((line[i].wait -= dt) < 0 || line[i].ok && !line[i].ok()) line.splice(i, 1);
  let late = 0; if (cur) { cur.age += dt; if (cur.seen && cur.age > 3) { cur.seen(); cur.seen = null; } late = cur.age > 1.6 && line.some(m => m.p > 2 || m.h && !cur.h && !cur.seen && !Q.on()); const over = cur.age > 2.4 && cur.ok && !cur.ok(); if ((cur.t -= dt) > 0 && !(cur.low && Q.on()) && !late && !over) return; if (late) back(); if (!cur.h) tipT = gap(); cur = null; rest = late ? 0 : .45; $('ban').classList.remove('on'); hudT = 0; } rest -= dt;
  if (rest > 0) return; const i = line.findIndex(can); if (i >= 0) show(line.splice(i, 1)[0]);
}

/* ---------- 4. places, and a short line at the bottom ---------- */
const been = new Set(); let zT = 0, hi = null; const told = {};
export function zone(f) { if (been.has(f.place)) return 0; been.add(f.place); side(`${f.place}, ${f.name.toLowerCase()} mutants`, f.css); return 1; }
/* a small line where the name of the island stands. seen: runs when it shows */
const aside = []; export const side = (t, css = '', seen) => { if (aside.some(q => q.t === t)) return; aside.push({ t, css, seen }); if (aside.length > 4) aside.shift(); };
function sides(dt) { if (zT > 0 && (zT -= dt) <= 0) { $('zone').hidden = true; $('isl').hidden = false; } if (zT > 0 || !aside.length || hot > 0) return; const q = aside.shift(), e = $('zone'); zT = 6; e.textContent = q.t; e.style.color = q.css; $('isl').hidden = true; e.hidden = false; q.seen?.(); }
const hint = t => { const q = told[t] ||= { t: 0, n: 0 }; if (q.t > 0) return; q.t = 8 * 2 ** q.n++; hi = { t, d: 1.6 }; }; export const note = () => hi ? hi.t : '';
/* a line at the bottom for so many seconds. And words that stay next to an animal for as long as you call this every frame: false while it is out of sight */
/* a small screen: is this word behind the headline? Then it is left out, two texts on top of each other are none */
export const under = (t, x, y, s) => { if (In.mode !== 'touch' || !cur) return false; const q = hud.ban, w = String(t).length * s * .22; return !!q && x + w > q[0] && x - w < q[2] && y + s * .4 > q[1] && y - s * .4 < q[3]; };
let teach = 0; // a lesson stands next to an animal or at the bottom: the next one waits
export const tell = (t, d) => { hi = { t, d }; teach = d + .4; }, stick = (b, t) => { teach = .7; let f = list.find(q => q.stay); if (!f) f = put('word', b, '', '#ffd66b', 25, { stay: 1 }); f.o = b; f.text = tr(t); f.w = f.lw === f.text ? f.w : 0; f.lw = f.text; f.t = Math.min(f.t, .5); return f.px != null; }, fight = () => hot > 0;

/* combo, its multiplier, frenzy on or off, and is a film running? */
export function step(dt, combo, mult, mad, film) { if (film) return; teach -= dt; look(dt); counter(dt, combo, mult, mad); headline(dt); for (const k in told) told[k].t -= dt; if (hi && (hi.d -= dt) < 0) hi = null; sides(dt); }
/* a new island: nothing from the old one is left on the screen or in the line */
export function hush() { list.length = line.length = 0; cur = sk = hi = foe = null; aside.length = 0; hot = rest = tipT = teach = 0; $('ban').classList.remove('on'); }
export function clear() { hush(); been.clear(); past.clear(); for (const k in told) delete told[k]; zT = 0; $('zone').hidden = true; $('isl').hidden = false; }
