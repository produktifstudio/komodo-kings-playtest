// Every message in the game goes through here, so the screen stays calm in a fight. Four places:
// 1. next to an animal: damage numbers and one word. Never on top of you or of the one you fight
// 2. the counter under the map: combo, ambush, sprees, crits, frenzy
// 3. high in the middle: one headline or tip at a time, the rest waits in line
// 4. next to the day: the name of a place, once per life
// A message that is not listed below still works: a word next to its animal, or a normal headline.
import * as T from 'three';
import * as Q from './qte.js';
import { clamp, smooth } from './island.js';
import { In, say as tr } from './input.js';
const $ = i => document.getElementById(i), V = new T.Vector3(), hyp = Math.hypot;
let G, me; export const init = g => { G = g; me = g.me; };

/* a bar, a prompt, the name above the animal or the body itself already tells you this */
const QUIET = /^(out of breath|finished|netted|frozen|grabbed|kicked|tossed|winded|thrown|thrown off|dropped|lost your grip|lost you|free|shaken off|kicked off|broke free|too big|jaw lock|wrestle|rip|shielded|dodged|[-+]\d.*)$/i;
/* something you did well goes to the counter */
const SKILL = /^(ambush|perfect|perfect dodge|takedown|overpowered|thrown|rammed|parry|returned|through it|sheltered|phased|blocked|blur|overdose|core torn|stone and teeth)$/i;
const HINT = /^(empty|nothing in reach)/i, LOW = /^(\?|!|reloading|missed his shot|tired|power egg)$/i;
/* headlines. DANGER: it is about to hurt you. NOW: you are winning, or you hold on, right now. Both show at once. SMALL: nice to know, but never in a fight. KEEP: the second line stays, also in a fight */
const DANGER = /^(a wave is coming|an eagle has seen|something bigger|a dog has hold|a pack |a tiger$|an adult komodo|a tyrannosaur)/i, NOW = /^(it missed|you are holding|it is down|he is down|the mask|last stand|reborn|it is dying|the storm wakes|the colossus|buto is|naga tiga is|the tyrannosaur|he calls|he has stopped)| has come$/i;
const SMALL = /^(golden |it got away|you beat an adult|the pack loses|the warlock shields|welcome back|power lab)|( down| is dead| powers)$/i, SKIP = /^it has you$/i, KEEP = /landed on the beach$| (is|are) here$/i;
/* tips about something that passes. Once it is over they are not shown any more, and the next time they get another chance */
const sick = k => () => me.stt?.[k] > 0, TRUE = { 'Frenzy': () => G.frenzy(), 'Out of breath': () => me.spent, 'It missed': () => G.beasts.some(b => b.K.sky && !b.dead && b.state === 'stun'), 'You are holding on': () => !!G.latch(), 'Boars protect their piglets': () => G.beasts.some(b => b.kind === 'boar' && !b.dead && HOT.includes(b.state)), 'You are on fire': sick('burn'), 'You are poisoned': sick('pois'), 'The cold slows you': sick('chil'), 'Lightning drains your stamina': sick('shok'), 'The void drains you': sick('hex') };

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
function panels9() { hud.length = 0; for (const i of ['top', 'map', 'combo', 'vit', 'act', 'boss', 'got', 'ban', 'say']) { const e = $(i); if (e.hidden || i === 'ban' && !cur || !e.textContent && i !== 'map') continue; const r = e.getBoundingClientRect(); if (r.width) hud.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } if (In.mode === 'touch') hud.push([fw - 270, fh - 185, fw, fh], [0, fh - 80, 135, fh]); if (document.body.classList.contains('grip')) hud.push([fw / 2 - 190, Q.low(fh) - (fh < 480 ? 75 : 115), fw / 2 + 190, fh]); }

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
  const low = LOW.test(text) || b === p && !b.K, o = live('word'); if (b.K ? dist(b) > 45 : hyp(b.x - me.pos.x, b.z - me.pos.z) > 45) return; if (o && low && !o.low) return; if (o) list.splice(list.indexOf(o), 1); put('word', b, text, color, clamp(size * .75, 18, 26), { low });
}
/* places to try: right of the animal, left of it, above it, then around both of you, four rows each */
function spots(f, w, h) { const o = f.o, P = box(me) || [fw / 2, fh / 2, fw / 2, fh / 2], l = []; let B; if (o === me || o.K) B = box(o); else { V.set(o.x, (o.y ?? G.height(o.x, o.z)) + 1, o.z).project(G.E.cam); B = V.z < 1 && Math.abs(V.x) < 1 ? [(V.x * .5 + .5) * fw - 20, (.5 - V.y * .5) * fh, (V.x * .5 + .5) * fw + 20, (.5 - V.y * .5) * fh] : null; } if (!B) return null; const U = [Math.min(B[0], P[0]), Math.min(B[1], P[1]), Math.max(B[2], P[2]), Math.max(B[3], P[3])], y = Math.max(B[1], 0) + h * .5 + 4, R = 34;
  for (const q of [B, U]) for (let i = 0; i < 4; i++) l.push([q[2] + 10 + w / 2, y + i * R], [q[0] - 10 - w / 2, y + i * R]); for (let i = 0; i < 3; i++) l.push([(B[0] + B[2]) / 2, B[1] - 34 - h / 2 - i * R]); l.c = [(B[0] + B[2]) / 2, y]; return l; }
let said = ''; export function draw(X, W, H, label, dt) {
  if (!list.length) return; const q9 = $('say').textContent + document.body.className; if (said !== q9) { said = q9; hudT = 0; } fw = W; fh = H; boxes.clear(); if ((hudT -= dt) < 0) { hudT = .25; panels9(); } const used = [], P = box(me), F = ok(foe) && box(foe); list.sort((a, b) => (a.k === 'word') - (b.k === 'word'));
  for (let i = 0; i < list.length; i++) { const f = list[i]; f.t += dt; f.age += dt; if (f.t > (f.k === 'word' ? 1.15 : .95)) { list.splice(i--, 1); continue; } if (f.t < 0 || f.n < .5) continue;
    if (!f.w) { X.font = '800 100px "Barlow Condensed","Arial Narrow",sans-serif'; f.w = X.measureText(f.text).width / 100; } const Z = f.size * (f.cr ? 1.35 : 1.25), z = Z * (1 + .35 * smooth(.14, 0, f.t)), w = f.w * Z + 8, h = Z * .86 + 4, l = spots(f, w, h); if (!l) { f.px = null; continue; } const O = f.o !== me && f.o.K ? box(f.o) : null, foes = [F, O === F ? null : O].filter(Boolean);
    const N = O || (f.o === me ? P : null), far = r => N ? hyp(Math.max(0, N[0] - r[2], r[0] - N[2]), Math.max(0, N[1] - r[3], r[1] - N[3])) / fw : 0; let best = 0, bs = 9e9; for (let j = 0; j < l.length; j++) { const [x, y] = l[j], r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], a = w * h; let c = hyp(x - l.c[0], y - l.c[1]) / 420 + (j === f.s ? f.px == null ? -.45 : -1.4 : 0) + j * .01; if (r[0] < 8 || r[2] > fw - 8 || r[1] < 8 || r[3] > fh - 8) c += 20; if (P) c += 7 * over(r, P) / a; for (const q of foes) c += 3 * over(r, q) / a; for (const q of used) c += 12 * over(r, q) / a; for (const q of hud) { const v = over(r, q); if (v > 0) c += 3 + 9 * v / a; } if (far(r) > .1) c += f.k === 'word' ? 2 : 30; if (c < bs) { bs = c; best = j; } }
    if (bs > 19 && f.k !== 'word') { f.px = null; continue; } // no free place near its animal: leave the number out, the bar shows it too
    f.s = best; if (f.o.K) f.o.slot9 = best; const [x, y] = l[best], e = 1 - Math.exp(-dt * 16); if (f.px == null) { f.px = x; f.py = y; } else { f.px += (x - f.px) * e; f.py += (y - f.py) * e; } const at = () => [f.px - w / 2, f.py - h / 2, f.px + w / 2, f.py + h / 2]; if ([P, ...foes, ...used, ...hud].some(q => q && over(at(), q) > 1)) { f.px = x; f.py = y; } used.push(at()); label(f.text, f.px, f.py, z, f.color, smooth(f.k === 'word' ? 1.15 : .95, f.k === 'word' ? .85 : .65, f.t), 800);
  }
}

/* ---------- 2. the counter ---------- */
let sk = null, tag = ''; const nice = t => t.length > 1 ? t[0].toUpperCase() + t.slice(1).toLowerCase() : t;
/* p: 1 for a skill, 2 for a spree, 0 for crits in a row */
export const streak = (t, p = 1) => { if (sk && sk.p > p && sk.t > 0) return; sk = { text: nice(t), p, t: p > 1 ? 2.6 : 1.7 }; };
export const crits = n => { if (n > 2) streak(`${n} crits in a row`, 0); };
function counter(dt, combo, mult, mad) { if (sk && (sk.t -= dt) <= 0) sk = null; const a = combo > 1 ? `Combo ${combo}` : '', b = combo > 1 && mult > 1 ? 'x' + mult.toFixed(2).replace(/0$/, '') : '', c = sk ? sk.text : mad ? 'Frenzy' : '', k = a + b + c; if (k === tag) return; tag = k; hudT = 0; const e = $('combo'), h = (n, t) => { const q = document.createElement(n); q.textContent = t; return q; }; e.replaceChildren(...[a && h('b', a), b && h('em', b), c && h('i', c)].filter(Boolean)); }

/* ---------- 3. one headline at a time ---------- */
let cur = null, rest = 0, tipT = 0; const line = [];
/* low: a tip. seen: runs when the player really gets to see it */
export function banner(a, b = '', low = 0, seen) {
  if (SKIP.test(a)) return; const w = DANGER.test(a), p = w || NOW.test(a) ? 3 : SMALL.test(a) ? 0 : low ? 1 : 2, ok = TRUE[a], m = { a, b, p, w, ok, low: low || !p, seen, wait: p === 1 && !seen ? 25 : [6, 3, 14, w ? 4 : 9][p] }; if (cur?.a === a || line.some(q => q.a === a)) return; if (!p && hot > 0) return;
  if (p > 2 ? !cur || cur.p < 3 && !/^something/i.test(a) || cur.age > 1.6 : p > 1 && !cur && rest <= 0 && can(m)) { if (cur?.age < 1.2) line.push({ ...cur, seen: null }); show(m); return; } line.push(m); line.sort((x, y) => y.p - x.p); if (line.length > 4) line.pop();
}
const can = m => m.p > 2 || !Q.on() && !(In.mode === 'touch' && !$('got').hidden) && (m.p > 1 || m.p === 1 && (m.ok || tipT < 0) && $('boss').hidden || !m.p && hot <= 0);
function show(m) { cur = m; m.age = 0; m.t = m.low ? 4.2 : hot > 0 && m.p < 3 && !KEEP.test(m.a) ? 2.2 : 3.2; const e = $('ban'), h = document.createElement('b'), p = document.createElement('span'); h.textContent = tr(m.a); p.textContent = hot > 0 && m.p === 2 && !KEEP.test(m.a) ? '' : tr(m.b).replace('Press Tap', 'Tap'); e.replaceChildren(h, p); e.classList.toggle('low', !!m.low); e.classList.toggle('now', m.w); e.classList.add('on'); hudT = 0; m.seen?.(); }
function headline(dt) {
  tipT -= dt; for (let i = line.length - 1; i >= 0; i--) if ((line[i].wait -= dt) < 0 || line[i].ok && !line[i].ok()) line.splice(i, 1);
  let late = 0; if (cur) { cur.age += dt; late = cur.age > 1.6 && line.some(m => m.p > 2 || m.ok && cur.p === 1 && !Q.on()); const over = cur.age > 2.4 && cur.ok && !cur.ok(); if ((cur.t -= dt) > 0 && !(cur.low && Q.on()) && !late && !over) return; if (cur.p === 1) tipT = hot > 0 ? 7 : 1.5; cur = null; rest = late ? 0 : .45; $('ban').classList.remove('on'); hudT = 0; } rest -= dt;
  if (rest > 0) return; const i = line.findIndex(can); if (i >= 0) show(line.splice(i, 1)[0]);
}

/* ---------- 4. places, and a short line at the bottom ---------- */
const been = new Set(); let zT = 0, hi = null; const told = {};
export function zone(f) { if (been.has(f.place)) return 0; been.add(f.place); zT = 6; const e = $('zone'); e.textContent = f.place; e.style.color = f.css; $('isl').hidden = true; e.hidden = false; return 1; }
const hint = t => { const q = told[t] ||= { t: 0, n: 0 }; if (q.t > 0) return; q.t = 8 * 2 ** q.n++; hi = { t, d: 1.6 }; }; export const note = () => hi ? hi.t : '';

/* combo, its multiplier, frenzy on or off, and is a film running? */
export function step(dt, combo, mult, mad, film) { if (film) return; look(dt); counter(dt, combo, mult, mad); headline(dt); for (const k in told) told[k].t -= dt; if (hi && (hi.d -= dt) < 0) hi = null; if (zT > 0 && (zT -= dt) <= 0) { $('zone').hidden = true; $('isl').hidden = false; } }
/* a new island: nothing from the old one is left on the screen or in the line */
export function hush() { list.length = line.length = 0; cur = sk = hi = foe = null; hot = rest = tipT = 0; $('ban').classList.remove('on'); }
export function clear() { hush(); been.clear(); for (const k in told) delete told[k]; zT = 0; $('zone').hidden = true; $('isl').hidden = false; }
