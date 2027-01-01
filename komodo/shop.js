// Amber and Old Kura. Amber is what strong things leave behind, and Old Kura is the only one who takes it: a giant tortoise who carries her shop on her back.
// She stands at one place of every island from the second island on. The first one is for hunting: its amber is saved up for her. Walk onto her rug and the game waits: two modifiers for your powers (mods.js), a relic, and one favour. New goods after every King.
// The panel is the one of the cards: play.js opens it when due(), draws card() and calls buy(). Her body and her stall are in places.js.
import * as T from 'three';
import * as A from './sound.js';
import * as D from './pods.js';
import * as FT from './fate.js'; import * as CD from './cards.js';
import * as MO from './mods.js';
import * as PL from './places.js';
import * as RL from './relics.js';
import * as VG from './voyage.js';
import { In } from './input.js';
import { MUT, RARE, icon } from './powers.js';
import { CURSES } from './fuse.js';
import { FAM } from './gear.js';
import { START, STAGE, addSolid, clamp, clear, dropSolid, height, reach, rnd, slope, spot, things, trod, wet } from './island.js';
const { sin, cos, min, max, PI, hypot: hyp, atan2 } = Math, $ = i => document.getElementById(i), turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; }, COL = [1, .55, .10];
let G, me, X; export const init = (g, x) => { G = g; me = g.me; X = x; };
/* amber: what you carry. shop9: where she stands on this island, which goods lie there and how often she was asked for others */
export const fresh = () => ({ amber: 0, shop9: null });
export const has = () => me?.amber || 0;

/* ---------- amber on the ground: up to 40 pieces, one draw ---------- */
const MAX = 40, bits = []; let mesh = null, shown = -1, popT = 0; const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3();
export function amber(x, z, n = 1) {
  n = Math.round(n * VG.K('amber', 1)); if (n < 1 || me.lab) return; const k = min(n, 9); let left = n; for (let i = 0; i < k; i++) { const v = Math.ceil(left / (k - i)), a = rnd(6.28), s = rnd(1.2, 3.4); left -= v; if (bits.length >= MAX) give(bits.shift()); bits.push({ x, z, y: .6, vx: sin(a) * s, vz: cos(a) * s, vy: rnd(4, 7), n: v, t: 0, r: rnd(6.28), s: .13 + .035 * min(4, v) }); }
  G.tip('amber', 'Amber', me.world < 2 ? 'Save it up. Old Kura trades for it on the next island' : 'Old Kura takes it. She sells things that change your powers');
}
const give = q => { me.amber = (me.amber || 0) + q.n; popT = .25; A.pip?.(min(1, .3 + q.n * .08)); };
function pieces(dt, time) {
  if (!mesh) { if (!bits.length) return; mesh = new T.InstancedMesh(PL.amber(), PL.gem(), MAX); mesh.frustumCulled = false; mesh.castShadow = true; G.E.scene.add(mesh); }
  const p = me.pos, S = me.size; for (let i = bits.length - 1; i >= 0; i--) { const q = bits[i]; q.t += dt; const d = hyp(q.x - p.x, q.z - p.z); if (q.t > .45 && d < 7 + 2 * S && G.playing()) { const v = (7 + 22 * min(1.2, q.t - .45)) * dt / max(.25, d); q.x += (p.x - q.x) * min(1, v); q.z += (p.z - q.z) * min(1, v); q.y += (.4 * S - q.y) * min(1, dt * 7); } else { q.x += q.vx * dt; q.z += q.vz * dt; q.vy -= 17 * dt; q.y += q.vy * dt; if (q.y < q.s) { q.y = q.s; q.vy *= -.35; q.vx *= .5; q.vz *= .5; } } if (q.t > .45 && d < .55 + .4 * S && G.playing() || q.t > 60) { give(q); G.fx.burst(q.x, height(q.x, q.z) + q.y, q.z, COL, 6, { v: 1.4, up: 1, g: 3, size: .13, life: .4 }); bits.splice(i, 1); } }
  mesh.count = bits.length; mesh.visible = bits.length > 0; bits.forEach((q, i) => mesh.setMatrixAt(i, m4.compose(v4.set(q.x, height(q.x, q.z) + q.y + .05 * sin(time * 3 + q.r), q.z), q4.setFromEuler(e4.set(.4, q.r + time * 1.6, .2)), s4.setScalar(q.s)))); if (bits.length) mesh.instanceMatrix.needsUpdate = true;
}
/* who leaves how much. Small animals only now and then, so that a piece on the ground always means something */
export function killed(b) {
  if (me.lab || me.form < 1) return; const n = b.K.boss ? 30 : b.kind === 'king' ? 20 : b.champ && !b.part9 ? 7 : b.jaka ? 15 : b.boss9 ? 10 : b.kind === 'rival' || b.alpha ? 2 : b.elite || b.gold ? 2 : b.K.man && !b.K.car ? rnd() < .3 : b.K.gulp ? 0 : rnd() < .07 ? 1 : 0; if (n) amber(b.x, b.z, +n);
}
function hud(dt) { const n = has(); if (popT > 0 && (popT -= dt) <= 0) $('amb').classList.remove('pop'); if (n === shown) return; const up = n > shown && shown >= 0; shown = n; const e = $('amb'); e.hidden = n < 1 && !me.shop9; e.lastElementChild.textContent = n; if (!e.firstElementChild.innerHTML) e.firstElementChild.innerHTML = RL.face('s_amber'); if (up) { e.classList.add('pop'); popT = .25; } }

/* ---------- where she stands ---------- */
let k9 = null, light = null, solids = [], away = 1, T0 = 0, said = 0, talk = 0; const RUG = 7.4; /* metres from her middle to the rug */
const rug = s => [s.x + sin(s.yaw) * RUG, s.z + cos(s.yaw) * RUG], far = s => hyp(s.x - me.pos.x, s.z - me.pos.z);
const flat = (x, z, r) => { const h = height(x, z); for (let i = 0; i < 8; i++) if (Math.abs(height(x + sin(i * .785) * r, z + cos(i * .785) * r) - h) > .22 * r) return false; return true; };
/* a free place of r metres, lo to hi from you. Trees and stones that are in the way are pulled out by whoever builds there, only cliffs and water are not */
export function ground(r, lo, hi, not = []) { const ok = (x, z, h, k) => { const d = hyp(x - me.pos.x, z - me.pos.z); return h > .9 && d > lo && d < hi && reach(x, z) && wet(x, z) < -.6 && slope(x, z) < .30 * k && hyp(x - START.x, z - START.z) > 26 && not.every(q => hyp(q.x - x, q.z - z) > 34) && flat(x, z, r * .9) && !cliff(x, z, r * .8); }; return spot((x, z, h) => ok(x, z, h, 1), 1500) || spot((x, z, h) => ok(x, z, h, 1.8), 1500); }
const cliff = (x, z, r) => { const l = things(x, z, r + 2); return !clear(x, z, r) && !l.length; };
export function open(x, z, r) { for (const t of things(x, z, r)) STAGE.uproot?.(t); }
function settle() { const s = me.shop9, [rx, rz] = rug(s); open(s.x, s.z, 5.4); open(rx, rz, 3.6); trod(s.x, s.z, 3.4); trod(rx, rz, 2.9); for (const [d, r] of [[1.6, 2.35], [-1.5, 2.35]]) solids.push(addSolid(s.x + sin(s.yaw) * d, s.z + cos(s.yaw) * d, r, 'cliff')); solids.push(addSolid(s.x + sin(s.yaw) * 4.6, s.z + cos(s.yaw) * 4.6, .8, 'cliff')); }
function stand() { const s = me.shop9; k9 = PL.kura(); const y = height(s.x, s.z), f = sin(s.yaw), c = cos(s.yaw), tilt = atan2(height(s.x + f * 2.4, s.z + c * 2.4) - height(s.x - f * 2.4, s.z - c * 2.4), 4.8), roll = atan2(height(s.x + c * 1.6, s.z - f * 1.6) - height(s.x - c * 1.6, s.z + f * 1.6), 3.2); k9.g.position.set(s.x, y - .04, s.z); k9.g.rotation.set(-tilt, s.yaw, roll, 'YXZ'); const [rx, rz] = rug(s), g = k9.rug; g.position.set(rx, height(rx, rz) + .02, rz); g.rotation.set(-atan2(height(rx + f, rz + c) - height(rx - f, rz - c), 2), s.yaw, atan2(height(rx + c, rz - f) - height(rx - c, rz + f), 2), 'YXZ'); G.E.scene.add(k9.g, k9.rug); }
const leave9 = () => { if (k9) { G.E.scene.remove(k9.g, k9.rug); k9 = null; } if (light) { G.E.scene.remove(light); light.material.dispose(); light.geometry.dispose(); light = null; } };
export function clearAll() { leave9(); for (const s of solids) dropSolid(s); solids = []; bits.length = 0; if (mesh) mesh.visible = false; shown = -1; away = 1; said = 0; }

/* ---------- what lies on the rug ---------- */
const PRICE = { quick: 30, heavy: 32, free: 25, drain: 28, twice: 54, split: 50, wide: 42 }, REL = [34, 48, 68];
/* the favours: [name, what it does, drawing, element, price, when she offers it, what happens] */
const FAVOUR = {
  heal: ['Bitter tea', 'Full health and a full belly', 's_heal', 'venom', 12, () => me.hp < me.max * .6, () => { me.hp = me.max; me.hunger = 100; me.stt = {}; }],
  curse: ['Salt and smoke', () => `Ends your curse: ${CURSES[me.curse.at(-1)]?.[0].toLowerCase()}`, 's_altar', 'spirit', 22, () => me.curse?.length > 0, () => { me.curse.pop(); X.recalc(); }],
  swap: ['Loaded dice', 'Two more swaps for your cards', 's_swap', 'storm', 18, () => true, () => FT.add(2)],
  train: ['Old lessons', 'One of your powers grows', 'n_mind', 'ember', 30, () => me.mut?.length > 0, () => X.train()] };
function stock() { const s = me.shop9, l = MO.offers(2, s.goods?.filter(q => q.k === 'mod') || []).map(q => ({ k: 'mod', ...q, p: PRICE[q.mod] })), r = RL.roll([], .5 + .25 * me.world); l.push({ k: 'rel', id: r, p: REL[RL.LIST[r][2]] }); const f = FAVOUR.curse[5]() && rnd() < .7 ? 'curse' : FAVOUR.heal[5]() ? 'heal' : rnd() < .5 && FAVOUR.train[5]() ? 'train' : 'swap'; l.push({ k: 'fav', id: f, p: FAVOUR[f][4] }); s.goods = l; s.kings = me.kings; }
export const due = () => !!me.shop9?.open; export function deal() { me.shop9.open = 0; talk = 1; const s = me.shop9; if (!s.goods?.length || s.kings !== me.kings) stock(); return s.goods; }
const LINES = ['I was here before the palm oil', 'Everything has a price. Mine are fair', 'I carried this shop up from the sea', 'You were smaller last time', 'The dark one bought here too, once', 'Do not eat the goods'];
export const head = () => ['Old Kura', `You carry ${has()} Amber<span class="dt">${LINES[(me.shop9.n = (me.shop9.n || 0) + 1) % LINES.length]}</span>`], again = () => 6 + 4 * (me.shop9?.rr || 0), word = () => `Other goods <em>${again()} Amber</em>`, can = () => has() >= again();
const tag = q => q.sold ? '<em class="cost9 sold">Yours</em>' : `<em class="cost9${has() < q.p ? ' no' : ''}">${RL.face('s_amber')}<b>${q.p}</b></em>`;
export function card(q, i) {
  const wrap = (cls, col, f, inner) => `<button class="evo core shop9 ${cls}${q.sold ? ' sold9' : has() < q.p ? ' poor' : ''}" data-i="${i}" style="--r:${col};--f:${f}"><i>${i + 1}</i>${inner}${tag(q)}</button>`;
  if (q.k === 'mod') { const [n, t, art, st] = MO.LIST[q.mod], f = FAM[MUT[q.id][0]], old = me.mods?.[q.id]; return wrap('mod9', st ? RARE[3][1] : RARE[1][1], f.css, `<span class="on9">${VG.medal(art, MUT[q.id][0], st ? 2 : 1)}<s style="background-image:url(komodo/icons.jpg);${icon(q.id)}"></s></span><b>${n}</b><u>For ${MUT[q.id][2]}</u><span>${t}${old && !q.sold ? `. Replaces ${MO.LIST[old][0]}` : ''}</span>`); }
  if (q.k === 'rel') { const [n, t, r, f] = RL.LIST[q.id]; return wrap('r' + r, ['#d9cdb8', '#8ec5ff', '#ffc04d'][r], FAM[f].css, `${VG.medal(q.id, f, r)}<b>${n}</b><u>Relic</u><span>${t}</span>`); }
  const [n, t, art, f] = FAVOUR[q.id]; return wrap('', FAM[f].css, FAM[f].css, `${VG.medal(art, f, 1)}<b>${n}</b><u>Favour</u><span>${typeof t === 'function' ? q.sold ? 'It is gone' : t() : t}</span>`);
}
/* true: something changed hands */
export function buy(i) { const q = me.shop9?.goods[i]; if (!q || q.sold) return false; if (has() < q.p) { A.play('dig', .5, 1.4); const e = $('cards').children[i]; e?.classList.remove('shake9'); void e?.offsetWidth; e?.classList.add('shake9'); return false; } me.amber -= q.p; q.sold = 1; if (q.k === 'mod') MO.put(q.id, q.mod); else if (q.k === 'rel') RL.take(q.id, 1); else FAVOUR[q.id][6](); X.changed(); G.event('bought'); A.real('trade', 1); A.gong([4, 7, 11, 14], .22); A.flip?.(q.k === 'mod' && MO.LIST[q.mod][3] ? 3 : 2); if (k9) k9.nod = 1; return true; }
export function reroll() { if (!can()) { A.play('dig', .5, 1.4); return false; } me.amber -= again(); me.shop9.rr = (me.shop9.rr || 0) + 1; stock(); A.gong([2, 5], .16); return true; }
export const left = () => { away = 0; talk = 0; me.inv = max(me.inv, 1.2); A.gong([4, 0], .14); };
export const button = b => { b.hidden = false; CD.face(b, 'back', 'Leave Old Kura', ['B', 'B']); CD.exit(b.onclick, 'Leave Old Kura'); };

/* ---------- every step ---------- */
let todo = null; export const warm9 = () => { if (!todo) { if (!PL.ready()) return 1; todo = PL.kinds(); } if (todo.length) { const o = todo.shift()(); if (o) { o.castShadow = o.receiveShadow = true; G.E.begin(o); } } return todo.length; }; /* how many are left */
export function step(dt, time) {
  if (me.t * 4 % 1 < dt * 4) warm9();
  hud(dt); pieces(dt, time); if ((T0 -= dt) < 0) { T0 = .5; const n = MO.loose(); if (n) { me.amber = has() + 12 * n; G.side(`What Kura put on it came loose: ${12 * n} Amber`, FAM.ember.css); X.changed(); } }
  if (me.lab) return; if (me.world < 2) { if (me.shop9) { clearAll(); me.shop9 = null; } return; } const s = me.shop9;
  if (s && s.w !== me.world) { clearAll(); me.shop9 = null; return; }
  if (!s) { if (me.form < 2 || !X.calm() || !PL.ready()) { if (me.form > 0) PL.load(); return; } if (T0 < .48) return; const q = ground(6.4, 34, 92, X.taken()); if (!q) { T0 = 6; return; } me.shop9 = { x: q[0], z: q[1], yaw: atan2(me.pos.x - q[0], me.pos.z - q[1]), w: me.world, goods: [], kings: -1, rr: 0, n: rnd(6) | 0 }; settle(); G.later(2.5, () => { if (me.shop9 && G.playing()) { G.banner('Old Kura is here', `${Math.round(far(me.shop9))} meters away. She trades for Amber`, 1); A.gong([0, 4, 7], .18); A.real('kura', .9); } }); return; }
  if (!PL.ready()) { PL.load(); return; } if (!solids.length) settle(); const d = far(s); if (d < 105) { if (!k9) stand(); } else if (d > 125 && k9) leave9();
  if (!light) { const y = height(s.x, s.z); light = D.card9(s.x, y, s.z, COL.map(v => v * 1.15), 24); G.E.scene.add(light); } light.visible = d > 13; light.material.uniforms.k.value = clamp((d - 13) / 30, 0, .9);
  if (!k9) return; const [rx, rz] = rug(s), r = hyp(rx - me.pos.x, rz - me.pos.z), a = turn(s.yaw, atan2(me.pos.x - s.x, me.pos.z - s.z)); PL.live(k9, dt, d < 26 && !(me.hid > .9) ? a : null, talk || clamp((13 - d) / 5)); if (d < 30 && rnd() < dt * 3) G.fx.spark(s.x + rnd(-2, 2), height(s.x, s.z) + rnd(3, 6), s.z + rnd(-2, 2), [1, .5, .15], { v: .1, up: .35, size: .10, life: 2.4 });
  /* the first visit opens by itself, so nobody walks past the shop without knowing what it is. After that only the key does */ if (r > 5) away = 1; if (r < REACH() * .7 && away && !G.saved.d.tips.kura) press();
}
const REACH = () => 2.4 + .4 * me.size, off = () => { const s = me.shop9; if (!s || !k9) return 99; const [x, z] = rug(s); return hyp(x - me.pos.x, z - me.pos.z); };
/* E on her rug. true: her goods are on the way */
export function press() { if (off() > REACH() || !X.calm() || me.dash || me.leap || me.shop9.open) return 0; if (X.hot()) { if (!said) { said = 1; G.side('Kura waits until nothing hunts you', FAM.ember.css); G.later(8, () => { said = 0; }); } return 0; } me.shop9.open = 1; if (!G.saved.d.tips.kura) { G.saved.d.tips.kura = 1; G.saved.save(); } return 1; }
export const near = () => { const d = off(); return d < REACH() ? 'Press E to trade with Old Kura' : d < 9 ? 'Old Kura. Step onto her rug to trade' : ''; };
/* on the map: a lamp. C is turned with the map already */
export function map(C, u, yaw) { const s = me.shop9; if (!s) return; let x = (s.x - me.pos.x) * u, y = (s.z - me.pos.z) * u; const r = hyp(x, y); if (r > 124) { x *= 124 / r; y *= 124 / r; } C.save(); C.translate(x, y); C.rotate(PI - yaw); C.fillStyle = '#2a1206'; C.beginPath(); C.arc(0, 0, 15, 0, 7); C.fill(); C.fillStyle = '#ffab2e'; C.beginPath(); C.moveTo(-3, -11); C.lineTo(3, -11); C.lineTo(8, -4); C.lineTo(8, 5); C.lineTo(3, 11); C.lineTo(-3, 11); C.lineTo(-8, 5); C.lineTo(-8, -4); C.closePath(); C.fill(); C.fillStyle = '#fff0c4'; C.beginPath(); C.arc(0, 0, 3.6, 0, 7); C.fill(); C.restore(); }
export const lines = () => MO.lines(); export const at = () => me.shop9 ? [me.shop9] : [];
