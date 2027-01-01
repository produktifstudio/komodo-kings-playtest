// Aspects: the same six giants, but nobody knows which one waits on an island or what it is made of. Five elements, each with its own light, growths and one attack of its own.
// The element decides what hurts it, see affin.js. Everything the giants burn, throw and spit takes its colour from here
import * as T from 'three';
import * as A from './sound.js';
import * as BE from './beam.js';
import * as EL from './elements.js';
import { lit, U } from './engine.js';
import { BOSSES } from './rules.js';
import { Ed } from './edition.js';
import { V, rnd, height, wet, clamp, smooth } from './island.js';
const { sin, cos, hypot: hyp, min, max, atan2 } = Math;
/* c: its light. tint: over the whole skin. n: how the six are called. say: what its own attack looks like from outside */
export const ASPECT = {
  ember: { c: [1, .40, .10], tint: [1, .92, .86], n: ['The Colossus', 'Burning Buto', 'Ember Naga', 'The Burning Kraken', 'Burning Giling', 'Burning Arca'], say: 'Fire falls where you stand. Keep moving' },
  frost: { c: [.50, .86, 1], tint: [.50, 1.10, 1.55], n: ['The Frozen Colossus', 'Frozen Buto', 'Winter Naga', 'The Frozen Kraken', 'Frozen Giling', 'Frozen Arca'], say: 'Ice breaks out of the ground in three lines. Stand between them' },
  storm: { c: [.30, .70, 1], tint: [.52, .82, 1.45], n: ['The Thunder Colossus', 'Thunder Buto', 'Naga Tiga', 'The Thunder Kraken', 'Thunder Giling', 'Thunder Arca'], say: 'Lightning follows your steps. Turn around, it cannot' },
  venom: { c: [.36, 1, .16], tint: [.55, 1.20, .50], n: ['The Rotten Colossus', 'Rotten Buto', 'Plague Naga', 'The Rotten Kraken', 'Rotten Giling', 'Rotten Arca'], say: 'Its pools stay on the ground. Fight on clean earth' },
  void: { c: [.62, .25, 1], tint: [.56, .48, 1.30], n: ['The Hollow Colossus', 'Hollow Buto', 'Hollow Naga', 'The Hollow Kraken', 'Hollow Giling', 'Hollow Arca'], say: 'A hole opens and pulls. Dash out before it bursts' } };
export const EK = Object.keys(ASPECT), HOME = ['ember', '', 'storm', '', '', ''], AMBER = [1, .62, .16], DEEP = [.42, 1, .22];
let G, me, fx; const now = { el: 'ember', hot: [1, .4, .1] }, grown = [];
export const init = g => { G = g; me = g.me; fx = g.fx; };
/* which giant waits here. The first life ever and the demo meet the Colossus as he always was */
export function draw(first) { const d = G.saved.d, p = d.gia9 || [-1, '']; let i = 0, el = 'ember'; if (!first && !Ed.demo) { do { i = rnd(BOSSES.length) | 0; el = rnd() < (me.world > 1 ? .15 : .4) ? HOME[i] : EK[rnd(5) | 0]; } while (i === 5 && (me.world || 1) < 2 || i === p[0] && (rnd() < .75 || el === p[1])); } if (me.world === 2 && !d.films?.arca && !Ed.demo && !first) { i = 5; el = ''; } /* the Watcher only stands on far islands, and the first second island shows him */ me.gia = [i, el]; d.gia9 = [i, el]; G.saved.save(); }
const pick = () => Array.isArray(me.gia) && BOSSES[me.gia[0]] && (!me.gia[1] || ASPECT[me.gia[1]]) ? me.gia : [(me.world - 1) % 3, HOME[(me.world - 1) % 3]];
export const last = () => { const [i, el] = pick(), B = BOSSES[i]; if (el === HOME[i] || !ASPECT[el]) return B; const n = ASPECT[el].n[i]; return { ...B, el, name: n, line: `${B.line}. ${ASPECT[el].say}`, dead: `${n} is dead`, won: `You killed ${n.replace('The ', 'the ')}` }; };
/* ---- light ---- */
export const light = b => b?.asp9 ? ASPECT[b.asp9]?.c || AMBER : b?.kind === 'kraken' ? DEEP : b?.kind === 'ape' || b?.kind === 'pango' || b?.kind === 'arca' ? AMBER : b?.kind === 'naga' ? ASPECT.storm.c : ASPECT.ember.c;
/* a colour of fire, from red to yellow, told in the light of the one who fights now */
export const hue = c => { const g = c[1]; switch (now.el) { case 'storm': return [.12 + g * .55, .42 + g * .5, 1]; case 'frost': return [.40 + g * .6, .80 + g * .25, 1]; case 'venom': return [.22 + g * .6, 1, .06 + g * .3]; case 'void': return [.48 + g * .55, .10 + g * .6, 1]; } return c; };
/* lists of numbers other files keep as their fire. They change with the giant */
const fires = []; export const fire = (c, to) => { fires.push([c, [...c], to]); return c; };
const set = el => { now.el = el; for (const [c, o, to] of fires) { const n = to === 'amber' ? el && ASPECT[el] ? ASPECT[el].c : o : hue(o); c[0] = n[0]; c[1] = n[1]; c[2] = n[2]; } };
/* ---- growths ---- */
const mats = {}; const mat = el => mats[el] ||= el === 'frost' ? lit(new T.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x2a7fb8, emissiveIntensity: .8, roughness: .12, transparent: true, opacity: .88 })) : el === 'venom' ? lit(new T.MeshStandardMaterial({ color: 0x5d7a1c, emissive: 0x66ff1a, emissiveIntensity: .75, roughness: .28 })) : el === 'void' ? lit(new T.MeshStandardMaterial({ color: 0x140a22, emissive: 0x7a2cff, emissiveIntensity: .9, roughness: .3, metalness: .4 })) : el === 'storm' ? lit(new T.MeshStandardMaterial({ color: 0x9fb6d0, emissive: 0x2f8cff, emissiveIntensity: 1.1, roughness: .25, metalness: .7 })) : lit(new T.MeshStandardMaterial({ color: 0x1c0f0a, emissive: 0xff4a08, emissiveIntensity: 1.5, roughness: .8 }));
let geo = {}; const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }, shape = el => geo[el] ||= (() => { if (el === 'venom') return new T.SphereGeometry(1, 14, 10); const g = el === 'void' ? new T.OctahedronGeometry(1) : new T.ConeGeometry(.42, 2.4, el === 'storm' ? 4 : 6, 3), p = g.attributes.position; if (el === 'void') return flat(g); { for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = (y + 1.2) / 2.4; p.setX(i, p.getX(i) + a * a * .35); } g.translate(0, 1.0, 0); } return flat(g); })();
/* they sit on the back and lean away from the middle */
function grow(b, el) {
  const B = b.body.b, S = b.size, W = V(), ape = b.kind === 'ape', list = ape ? [['chest', 6, .34], ['head', 2, .16], ['armL', 2, .16], ['armR', 2, .16]] : [['chest', 5, .30], ['belly', 5, .28], ['hip', 4, .24], ['neck', 3, .18], ['t1', 3, .15], ['t2', 2, .10]]; let k = 0;
  for (const [n, c, r] of list) { const bone = B[n]; if (!bone) continue; for (let i = 0; i < c; i++) { const m = new T.Mesh(shape(el), mat(el)), u = c > 1 ? i / (c - 1) * 2 - 1 : 0, s = r * (.34 + .30 * ((i * 7 + k * 3) % 5) / 4) * (el === 'venom' ? .62 : el === 'void' ? .7 : 1); m.position.set(u * r * .62, (ape ? .10 : .13) + r * (.42 - .30 * u * u) + (el === 'void' ? .10 + .05 * (i % 2) : 0), ((i % 2) - .5) * r * .7 - (ape ? r * .9 : 0)); m.scale.set(s, s * (el === 'venom' ? .8 : 1.15), s); m.rotation.set(-.45 - (ape ? .5 : 0), i * 1.7, -u * .85); m.castShadow = true; m.userData.p = m.position.y; m.userData.f = i * 1.9 + k; bone.add(m); grown.push({ m, el, b }); } k++; }
}
/* right after the giant is made: b.asp9 is its element, '' is Buto as he always was */
export function dress(b) { const el = Ed.demo ? 'ember' : pick()[1]; b.asp9 = el; if (el) b.el9 = el; b.sig = 9; if (!Ed.demo) b.title = last().name; set(el); const u = b.body.u, a = ASPECT[el]; b.tint9 = a ? a.tint : [1, 1, 1]; u.asp.value.set(...(a ? a.c : b.kind === 'ape' ? [1, .50, .10] : [1, 1, 1]), el && el !== 'ember' && el !== 'storm' ? 1 : 0); if (b.kind !== 'ape') u.cold.value = el === 'storm' ? 1 : 0; const nat = el === HOME[BOSSES.findIndex(q => q.k === b.kind)]; if (!nat && a) { if (b.kind !== 'ape') u.tint.value.setRGB(...b.tint9); u.glow.value.set(...a.c, b.kind === 'ape' ? 1.5 : .8); if (b.kind !== 'kraken' && b.kind !== 'pango' && b.kind !== 'arca' && b.kind !== 'ape') grow(b, el); } return el; }
export function clear() { for (const q of grown) q.m.removeFromParent(); grown.length = 0; for (const q of pits) end(q); pits.length = 0; set('ember'); }

/* ---- the attack of its own ---- */
const pits = [], end = q => { if (q.m) G.E.scene.remove(q.m); q.m = null; }, RED = [1, .16, .04], DO = {
  ember(b, k, dm) { for (let i = 0; i < 4 + 2 * k; i++) G.later(i * .24, () => { if (!live(b)) return; const a = rnd(6.28), r = i % 3 ? rnd(3, 8) : 0, x = me.pos.x + sin(a) * r + sin(me.yaw) * me.speed * .5, z = me.pos.z + cos(a) * r + cos(me.yaw) * me.speed * .5; G.strike(x, z, 2.1, 1.15, dm, 'ember', b); G.later(.75, () => live(b) && fx.bolt(V(x + 5, height(x, z) + 26, z + 3), V(x, height(x, z), z), [1, .5, .12], { life: .4, w: .5 })); if (!(i % 3)) G.later(1.2, () => live(b) && G.hazard(x, z, 1.9, 3.5, 'ember', dm * .22, b, .5)); }); },
  frost(b, k, dm) { const w = atan2(me.pos.x - b.x, me.pos.z - b.z), n = k > 2 ? 5 : 3; for (let l = 0; l < n; l++) { const a = w + (l - (n - 1) / 2) * .34; for (let i = 0; i < 10; i++) { const r = b.size * .8 + i * 2.7, x = b.x + sin(a) * r, z = b.z + cos(a) * r; if (wet(x, z) > .5) break; G.later(i * .07, () => live(b) && G.strike(x, z, 1.35, .95, dm, 'frost', b)); } } A.freeze?.(); },
  storm(b, k, dm) { for (let i = 0; i < 4 + 2 * k; i++) G.later(i * .42, () => { if (!live(b)) return; const t = .75, x = me.pos.x + sin(me.yaw) * me.speed * t * .8, z = me.pos.z + cos(me.yaw) * me.speed * t * .8; G.strike(x, z, 1.9, t, dm, 'storm', b); }); },
  venom(b, k, dm) { for (let i = 0; i < 2 + k; i++) { const a = rnd(6.28), r = i ? rnd(4, 9) : 0, x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (wet(x, z) > .3) continue; G.later(i * .3, () => { if (!live(b)) return; G.strike(x, z, 3, 1.2, dm * .8, 'venom', b); G.later(1.25, () => live(b) && G.hazard(x, z, 3, 8, 'venom', dm * .20, b, .6)); }); } },
  void(b, k, dm) { const a = me.yaw + rnd(-.7, .7), x = me.pos.x + sin(a) * 5.5, z = me.pos.z + cos(a) * 5.5; pits.push({ x, z, t: 0, d: 3, b, dm, m: fx.hole(.9, [.5, .15, 1]) }); fx.ring(x, z, 4.4, RED, 3, { hold: 1, real: 1 }); A.boom(.5); } };
const live = b => G.playing() && !b.dead && b.state !== 'gone', NAME = { ember: 'Firefall', frost: 'Ice lines', storm: 'Thunder steps', venom: 'Rot pools', void: 'Hollow' };
export function step(b, dt) {
  if (!b.asp9 || b.state === 'rise' || b.fair) return; const a = ASPECT[b.asp9], k = b.phase || 1, t = G.time();
  for (const q of grown) if (q.el === 'void' && q.b === b) { q.m.position.y = q.m.userData.p + .035 * sin(t * 1.6 + q.m.userData.f); q.m.rotation.y += dt * .8; }
  if (rnd() < dt * 14) { const s = b.size, e = rnd(6.28), x = b.x + sin(e) * s * .5, z = b.z + cos(e) * s * .5, y = height(b.x, b.z); if (b.asp9 === 'venom') fx.spark(x, y + rnd(.3, .9) * s, z, a.c, { v: .3, up: -1, g: 6, size: .4, life: .8 }); else if (b.asp9 === 'void') fx.spark(x, y + rnd(.1, 1) * s, z, a.c, { v: .2, dx: (b.x - x) * .8, dz: (b.z - z) * .8, up: .4, size: .3, life: 1 }); else if (b.asp9 === 'frost') fx.spark(x, y + rnd(.2, 1) * s, z, [.86, .95, 1], { v: .5, up: -.5, size: .34, life: 1.6, k: .8 }); else if (b.asp9 === 'storm' && rnd() < .16) fx.bolt(V(x, y + s * rnd(.3, .9), z), V(b.x - sin(e) * s * .5, y + s * rnd(.2, .9), b.z - cos(e) * s * .5), a.c, { life: .16, w: .10 }); }
  if (b.state !== 'fight' || b.grip || !G.playing() || (b.sig -= dt) > 0 || hyp(b.x - me.pos.x, b.z - me.pos.z) > 34) return;
  b.sig = [0, 14, 11.5, 9.5][k] * rnd(.85, 1.2); const h = height(b.x, b.z) + b.size * .7; G.say({ x: b.x, z: b.z, y: h }, NAME[b.asp9], `rgb(${a.c.map(v => 90 + v * 165 | 0)})`, 34, 5); fx.ring(b.x, b.z, b.size * 1.5, a.c, .6); fx.burst(b.x, h, b.z, a.c, 60, { v: 7, up: 4, size: .5, life: .9 }); A.titan(.45); G.tip('asp' + b.asp9, NAME[b.asp9], a.say); DO[b.asp9](b, k, b.K.dmg * .52);
}
export function world(dt) {
  for (let i = pits.length - 1; i >= 0; i--) { const q = pits[i], y = height(q.x, q.z) + 1.5; q.t += dt; const u = min(1, q.t * 2.5), ok = live(q.b), dx = q.x - me.pos.x, dz = q.z - me.pos.z, d = hyp(dx, dz) || 1; q.m.position.set(q.x, y, q.z); q.m.scale.setScalar(u * (1 + .04 * sin(G.time() * 9))); fx.bend(q.m, .9 * u, .8); for (let j = 0; j < 3; j++) { const e = rnd(6.28), r = rnd(2, 9); fx.spark(q.x + sin(e) * r, y + rnd(-1, 1), q.z + cos(e) * r, [.6, .25, 1], { v: .1, dx: -sin(e) * r * 1.7 + cos(e) * 4, dz: -cos(e) * r * 1.7 - sin(e) * 4, size: .24, life: .55, k: 3 }); }
    if (ok && d < 12 && !(me.dash > 0) && !me.leap && !me.held) { const v = 4.6 * smooth(12, 4, d) * dt; me.pos.x += dx / d * min(v, d); me.pos.z += dz / d * min(v, d); }
    if (q.t > q.d || !ok) { end(q); G.E.fx.hole = null; pits.splice(i, 1); if (ok) { fx.boom(q.x, q.z, 5, [.6, .25, 1]); G.shake(1); A.boom(.9); if (d < 4.4) { if (me.inv > 0 || me.leap) G.event('dodge'); else { G.damage(q.dm * 1.3, q.b, 9); EL.afflict('void', q.b); } } } } }
}
