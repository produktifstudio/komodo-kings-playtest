// Sawit Corp. The hunters are not here for sport: a palm oil company bought the island and somebody has to clear it. You hear it on their radio, and what they send grows from island to island.
//   island 1  hired men, and at the end a word that the company takes over
//   island 2  engineers: Cutters walk with the hunters, crates and bombs come from the sky, the Harvester ends the island
//   island 3  security, and Jaka on the payroll
//   later     everything at once, a newer model every third island
// It only talks, drops and bombs. Who is in a group stays in pace.js, the machines are in mecha.js.
import { V, rnd, height, clear, wet, slope, reach } from './island.js'; import * as A from './sound.js'; import * as MC from './mecha.js'; import * as CH from './champs.js'; import * as RL from './relics.js'; import * as LO from './loot.js';
let G, me, fx, X, airT = 0, boxT = 0, S = null, crate = null, plane = null; export const init = (g, x) => { G = g; me = g.me; fx = g.fx; X = x; };
export const stage = () => Math.min(4, me.world);
/* what they send grows with what you did to them, and every step is told before it comes. 0: they are not here. 1: men with guns. 2: exo hunters and warlocks. 3: jeeps, crates, planes. 4: the tank */
const STEP = [0, 0, ['They send exo hunters', 'Now they have your attention, and you have theirs'], ['They send jeeps and planes', 'Men on foot were not enough for you'], ['They unload a tank', 'Nothing else has stopped you so far']];
const earned = () => me.lab ? 4 : !G.land9() ? 0 : me.world > 2 ? 4 : Math.min(4, 1 + (me.world > 1) * 2 + (G.won9() > 0 || me.kings > 0) + (G.won9() > 2 || me.kings > 0 && G.won9() > 0 || me.kings > 1) + (me.kings > 1 || G.won9() > 4));
export const tier = () => me.lab || X.demo() ? 4 : Math.min(me.tier9 || 0, earned());
function answer(dt) { const e = earned(); if ((me.tier9 || 0) >= e) return; if (!me.tier9 || me.world > 1) { me.tier9 = me.world > 1 ? e : 1; return; } if ((me.tierT = (me.tierT || 0) + dt) < 14 || X.busy() || X.block() || me.tierT < 45 && X.fight()) return; me.tierT = 0; const n = ++me.tier9; A.horn(); G.banner(...STEP[n]); G.event('tier'); if (n > 2) airT = Math.max(airT, 60); }
const SAY = { // one line each, once per island
  men: ['One lizard, four men. Easy money', 'The survey team stopped answering', 'Security is in charge now. Shoot on sight', 'It followed us to this island too'],
  king: ['It killed what?', 'Can we plant around it?', 'Who signed off on this island?', 'Legal says we cannot sue an animal'],
  king3: ['Stop calling it a lizard. Call head office', 'Warm up the Harvester', 'Get me the man with the keris', 'Send the new model'],
  cutter: ['', 'The Cutter is ready for a field test', 'Cutters go in first today', 'No more people. The Cutters do not ask for a raise'],
  box: ['', 'Supplies are on the way down', 'Drop the crate. Try not to feed it again', 'Another crate? Fine'] };
export function say(k) { const i = stage() - 1, t = SAY[k]?.[i], d = me.corp9 ||= {}, id = k + me.world; if (!t || d[id] || me.lab || X.demo()) return; d[id] = 1; A.real('radio', .8, () => A.pip(.35)); G.later(.5, () => G.side(`Sawit Corp radio: ${t}`, '#7fe0a0')); }
/* a group of hunters lands at x, z. From the second island on the machines walk beside them */
export function band(x, z) {
  say('men'); const s = stage(), n = me.lab || X.demo() ? 0 : s < 2 ? +(me.form > 4 && rnd() < .3) : Math.min(3, (rnd() < .75) + (s > 2) * (rnd() < .5) + (s > 3)); if (!n || G.beasts.filter(b => b.kind === 'cutter' && !b.dead && b.state !== 'gone').length > 1) return 0; say('cutter'); let k = 0; for (let i = 0; i < 40 && k < n; i++) { const a = rnd(6.28), r = 3 + i * .3, X9 = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (!reach(X9, Z) || wet(X9, Z) > -.1 || slope(X9, Z) > .7 || !clear(X9, Z, 1)) continue; MC.bot(X9, Z, 6 + s); k++; } if (k) G.tip('cutter', 'A Cutter', 'Storm hits machines hard. Its weak spot is the glow on its back'); return k;
}
export const king = n => say(n > 2 ? 'king3' : 'king');
/* ---- bombs in a lane. It hits everybody, so lead them into it ---- */
export function raid() {
  const a = rnd(6.28), n = 2 + (stage() > 2); S = { t: 0, n, i: 0, a, l: [] }; G.alarm('Air raid', 'Sawit Corp is clearing the land. Get out of the red lanes', 4); A.engine?.(.6); if (!plane) { plane = MC.plane9(); G.E.scene.add(plane); } return 1;
}
function lane() { const a = S.a + S.i * 1.9 + rnd(-.3, .3), s = Math.sin(a), c = Math.cos(a), px = me.pos.x + Math.sin(me.yaw) * me.speed * .9, pz = me.pos.z + Math.cos(me.yaw) * me.speed * .9, by = { K: { name: 'an air raid' }, title: 'an air raid', x: px, z: pz, yaw: a, hurt() { } }; for (let i = -4; i <= 4; i++) { const x = px + s * i * 3.9, z = pz + c * i * 3.9; if (wet(x, z) < 1) G.strike(x, z, 2.5, 1.55 + (i + 4) * .085, me.max * (me.form < 3 ? .11 : .15), 'ember', by, 1); } S.l.push({ x: px, z: pz, s, c, a, t: 0 }); A.whoosh(); }
/* ---- a crate from the sky. Four things may be inside ---- */
export function drop() {
  const q = CH.place(13, 24, 1); if (!q) return 0; if (crate) lift(); crate = { x: q[0], z: q[1], t: 0, y: 60, m: MC.chest9(1.5, 1.3), life: 75 }; crate.m.rotation.y = rnd(6.28); G.E.scene.add(crate.m); fx.ring(q[0], q[1], 2.2, [1, .7, .2], 2.4, { hold: 1 }); G.banner('A supply crate is coming down', 'It is theirs. Take it'); say('box'); A.hiss(.4, 2, 2600, .5, 400); return 1;
}
const lift = () => { if (!crate) return; G.E.scene.remove(crate.m); crate.m.geometry.dispose(); crate = null; };
function open() { const { x, z } = crate; lift(); fx.boom(x, z, 2.2, [1, .7, .3]); G.puff(x, z, 24, { size: 1.6, s: 1.4 }); G.debris?.(x, z, 1.2, 1, 1.5); A.boom(.5); G.shake(.5); const r = Math.random(); if (r < .38) RL.offer(x, z, 2); else if (r < .64) LO.fall(x, z, Math.max(1, X.rarity()), 'luck'); else if (r < .84) for (let i = 0; i < 4; i++) RL.spill(x + rnd(-1.4, 1.4), z + rnd(-1.4, 1.4)); else { MC.bot(x, z, 6 + stage()); G.say({ x, z }, 'IT WAS A TRAP', '#ff7a55', 36, 3); } }
export const clearAll = () => { lift(); S = null; if (plane) plane.visible = false; airT = rnd(110, 200); boxT = rnd(80, 150); };
export function step(dt) {
  if (!G.playing()) return; if (S) { S.t += dt; if (S.i < S.n && S.t > .7 + S.i * 2.3) { lane(); S.i++; } plane.visible = false; for (const q of S.l) { q.t += dt; const u = (q.t - 1.35) * 46; if (q.t < 3) { plane.visible = true; plane.position.set(q.x + q.s * u, height(q.x, q.z) + 17, q.z + q.c * u); plane.rotation.set(0, q.a, .12 * Math.sin(q.t * 3)); if (q.t > .7 && !q.w) { q.w = 1; A.real('plane', 1, () => { A.engine?.(1); A.hiss(.7, 1.4, 900, .5, 300); }); } } } if (S.i >= S.n && S.t > .7 + S.n * 2.3 + 2) { S = null; plane.visible = false; G.banner('The planes turn round', 'Bombs do not care who they hit. Eat what they left'); } }
  if (crate) { const q = crate; q.t += dt; if (q.y > 0) { q.y = Math.max(0, q.y - (q.y > 14 ? 34 : 12) * dt); if (rnd() < dt * 50) fx.spark(q.x, height(q.x, q.z) + q.y, q.z, [1, .6, .2], { v: .6, up: 5, size: .7, life: .5 }); if (!q.y) { A.slam(); G.shake(.6); G.puff(q.x, q.z, 26, { size: 1.6, s: 1.6 }); } } else { if (rnd() < dt * 5) fx.spark(q.x + rnd(-.8, .8), height(q.x, q.z) + 1.3, q.z + rnd(-.8, .8), [1, .75, .3], { v: .2, up: 1.6, size: .28, life: 1 }); if (Math.hypot(me.pos.x - q.x, me.pos.z - q.z) < 1.5 + .7 * me.size) open(); else if (q.t > q.life) lift(); } if (crate) crate.m.position.set(q.x, height(q.x, q.z) + q.y - .05, q.z); }
  if (me.lab || X.demo()) return; answer(dt); if (X.block() || X.sky()) return; const s = tier() > 2; if (me.form < 2 || !s) return; if (s && (airT -= dt) < 0) { if (!S && !X.busy() && !X.fight()) { raid(); airT = rnd(190, 320); } else airT = 6; } if ((boxT -= dt) < 0) { if (!X.busy() && drop()) boxT = rnd(150, 240); else boxT = 8; }
}
/* where the map and the arrow point */
export const spot = () => crate && !crate.y ? crate : null;
export const test = k => k === 'raid' ? raid() : k === 'box' ? drop() : k === 'bot' ? MC.bot(me.pos.x + 6, me.pos.z) : 0;
