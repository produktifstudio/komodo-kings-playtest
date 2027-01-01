// When the island takes over: for half a minute one thing decides everything. Fire from the sky, a thunderstorm you can use, a red moon with waves, a hole that spits animals, a gold rush.
// Each one asks for something else (run, stand still, fight, stay inside, chase) and each one leaves relics when you did well. It never comes with a King, a giant, Jaka, the law of the island or a film.
// This file also keeps the clock of what comes to you by itself: champions, raptors and false eggs (champs.js).
import * as T from 'three';
import * as A from './sound.js';
import * as BE from './beam.js';
import * as SH from './shots.js';
import * as DS from './dust.js';
import * as W from './weather.js';
import * as LA from './laws.js';
import * as VG from './voyage.js';
import * as CH from './champs.js';
import * as RL from './relics.js';
import * as SP from './shop.js';
import * as WO from './wonders.js'; export { WO };
import { U } from './engine.js';
import { FAM } from './gear.js';
import { height, wet, clear, clamp, mix, smooth, rnd, reach, slide, V } from './island.js';
const { sin, cos, hypot: hyp, min, max, atan2, ceil } = Math, $ = i => document.getElementById(i);
let G, me, fx, X, S = null, o = {}, k0 = 0, sky0 = null, next = 45, waitT = 0, champT = 60, packT = 120, eggT = 150, last = '', seen = 0; const falls = [], v9 = new T.Vector3(); export const init = (g, x) => { G = g; me = g.me; fx = g.fx; X = x; WO.init(g); };
const alive = b => b && !b.dead && b.state !== 'gone', far = b => hyp(b.x - me.pos.x, b.z - me.pos.z), body = () => min(5, me.form), by = name => ({ x: me.pos.x, z: me.pos.z, title: name, K: { name } }), sting = k => me.max * k * (me.form < 1 ? .7 : 1), dry = (x, z) => reach(x, z) && wet(x, z) < .3;
/* where you will be in t seconds, and up to r metres beside it */
const ahead = (t, r) => { const a = rnd(6.28), q = r * Math.sqrt(Math.random()); return [me.pos.x + sin(me.yaw) * me.speed * t * .8 + sin(a) * q, me.pos.z + cos(me.yaw) * me.speed * t * .8 + cos(a) * q]; };
/* a stone from the sky. The ring closes while it falls */
function fall(x, z, r, t, d, big = 0) { if (!dry(x, z)) return; G.strike(x, z, r, t, d, 'ember', by(big ? 'the great meteor' : 'a meteor'), 1); falls.push({ x, z, t, T: t, r: big ? 1.5 : rnd(.38, .6), big, a: S.wind }); if (big) A.rise?.(.5); }
const light = (b, c, k = .9) => { b.body.u.glow2.value.set(...c, k); b.body.u.glow.value.w ||= .01; return b; };
/* a crowd that comes for you. n: hits each one takes */
function horde(kinds, m, n, lo, hi, c, more) { const l = []; for (let i = 0; i < m; i++) { const q = CH.place(lo, hi, 0); if (!q) continue; const k = kinds[rnd(kinds.length) | 0], b = CH.foe(k, q[0], q[1], n * rnd(.85, 1.2), { size: (G.kind(k).size || 1) * rnd(.86, 1.02), ...more }); b.sly9 = 0; b.horde9 = 1; b.kept9 = 1; b.soft = (b.soft || 1) * (me.form > 2 ? .9 : .72); light(b, c); l.push(b); } return l; }

export const SKY = {
  meteors: {
    name: 'Meteor storm', line: 'Stay out of the rings. Let the stones hit your enemies', run: 27, col: '#ff8a3a', say: () => o.big ? 'The big one is coming' : 'Keep moving', first: 1,
    look: { fog: .0075, sun: .42, env: .62, mix: .8, veil: .42, tone: [1.10, .95, .84], s: [[.52, .20, .10], [1.7, .60, .16], [.16, .09, .12], [.62, .24, .12], [.07, .04, .07], [1.2, .45, .1]] },
    start() { S.wind = rnd(6.28); o.b = 1.6; A.boom(.7); },
    step(dt, t) { A.weather(.34 * k0, 90, .8); if ((o.b -= dt) < 0 && t < this.run - 5.5) { const f = clamp(t / 16); o.b = mix(1.15, .50, f) * (me.form < 1 ? 1.5 : me.form < 2 ? 1.2 : 1) * rnd(.8, 1.2); const T9 = rnd(1.15, 1.45), near = G.beasts.filter(b => alive(b) && far(b) < 30 && !b.K.sky && !b.K.gulp && !b.K.boss), b = rnd() < .34 && near.length ? near[rnd(near.length) | 0] : null; const [x, z] = b ? [b.x + sin(b.yaw) * b.speed * T9 * .7, b.z + cos(b.yaw) * b.speed * T9 * .7] : rnd() < .5 ? ahead(T9, 1.2) : ahead(T9, 13); fall(x, z, rnd(1.9, 2.5) + .12 * me.form, T9, sting(.15)); }
      if (t > this.run - 4.6 && !o.big) { o.big = 1; const q = CH.place(6, 10) || [me.pos.x, me.pos.z]; o.at = q; fall(q[0], q[1], 7.5, 3.6, sting(.45), 1); G.alarm('The big one', 'Get out of the great ring', 3.4); } },
    end() { if (o.at) RL.offer(o.at[0], o.at[1], me.form < 1 ? 1 : 2); }
  },
  thunder: {
    name: 'Thunderstorm', line: 'Dodge the blue rings. Stand in a gold one and the lightning is yours', run: 31, col: '#7ee7ff', say: () => `Lightning caught: ${o.got}`,
    look: { fog: .0105, sun: .14, env: .52, mix: 1, veil: .5, cloud: .5, tone: [.86, .95, 1.10], s: [[.20, .25, .32], [.30, .36, .46], [.10, .13, .18], [.14, .18, .24], [.05, .065, .09], [.05, .06, .08]] },
    start() { o.b = 2.2; o.g = 3.2; o.got = 0; A.thunder(.7); }, pour(dt, k) { W.sky(k, { v: [3.4, -18, 1.8], len: 1.1, wid: .026, n: 1, c: [1.5, 1.8, 2.1], a: .5 }, dt); W.patter(k); A.weather(.42 * k, 2600, .3); U.rain.value = max(U.rain.value, k); },
    step(dt, t) { this.pour(dt, k0); if ((o.b -= dt) < 0) { o.b = (me.form < 1 ? 1.6 : 1.0) * rnd(.6, 1.25); const n = me.form > 2 && rnd() < .4 ? 3 : 1, [x, z] = rnd() < .45 ? ahead(1.1, 1) : ahead(1.1, 11), a = rnd(6.28); for (let i = 0; i < n; i++) if (dry(x + sin(a) * i * 3.4, z + cos(a) * i * 3.4)) G.strike(x + sin(a) * i * 3.4, z + cos(a) * i * 3.4, 2.1, 1.05 + i * .16, sting(.14), 'storm', by('lightning'), 1); if (rnd() < .3) G.E.fx.flash = .08; }
      if ((o.g -= dt) < 0 && !o.ring && t < this.run - 3) { const q = CH.place(4, 8.5); if (q) { o.ring = { x: q[0], z: q[1], t: 3.1, r: 1.9 + .35 * me.size }; fx.ring(q[0], q[1], o.ring.r, [1, .78, .22], 3.1, { hold: 1, real: 1 }); A.gong([9], .1); G.tip('goldring', 'A gold ring', 'Stand in it when it closes. The lightning charges you'); } else o.g = 1; }
      const q = o.ring; if (q) { q.t -= dt; BE.column(q, q.x, height(q.x, q.z), q.z, .5 + .5 * smooth(3.1, 0, q.t), .16, 9, [1, .72, .2], BE.PALE); if (rnd() < dt * 26) { const a = rnd(6.28); fx.spark(q.x + sin(a) * q.r, height(q.x, q.z) + .1, q.z + cos(a) * q.r, [1, .8, .3], { v: .2, up: 2.4, size: .26, life: .8 }); } if (q.t <= 0) { fx.sky(q.x, q.z, [1, .85, .4], 1.3); A.thunder(.8); G.shake(.8); if (hyp(me.pos.x - q.x, me.pos.z - q.z) < q.r + .3 && me.hp > 0) { o.got++; RL.boost('volt', 9); G.heal(me.max * .15, 0, 1); G.rage(18); G.explode(q.x, q.z, 6, G.might() * 1.6, 'storm', { idle: 1 }); G.event('lightning'); } o.ring = null; o.g = rnd(2.6, 4.2); } } },
    end() { if (o.got) { const q = CH.place(4, 8) || [me.pos.x, me.pos.z]; RL.offer(q[0], q[1], o.got > 2 ? 3 : o.got > 1 ? 2 : 1); } else G.banner('The storm moves on', 'You caught no lightning this time'); }, stop() { this.pour(0, 0); }
  },
  moon: {
    name: 'Blood moon', line: 'They come in waves, and their champion comes last', run: 80, col: '#ff4d4d', say: () => o.boss ? alive(o.boss) ? 'Kill the champion' : '' : `Wave ${o.n} of 3`, form: 1,
    look: { fog: .0068, sun: .34, env: .55, mix: 1, veil: .72, tone: [1.16, .82, .82], s: [[.34, .05, .06], [.95, .14, .10], [.10, .02, .05], [.36, .07, .08], [.05, .01, .03], [1.1, .12, .1]] },
    start() { o.n = 0; o.b = 1.8; o.l = []; A.howl(1); A.real('blood_moon', 1); },
    step(dt, t) { A.weather(.2 * k0, 70, .9); o.b -= dt; const left = o.l.filter(alive).length; if (o.n < 3 && (o.b < 0 || o.n && !left && o.b < 11)) { o.n++; o.b = 14; const f = body(); o.l.push(...horde(f < 2 ? ['dog'] : f < 4 ? ['dog', 'raptor', 'boar'] : ['raptor', 'dog', 'boar', 'cow'], 2 + o.n + (f > 1) + (f > 3), 1.7 + .4 * f, 15, 25, [1, .06, .05])); A.howl(.8); G.shake(.4); if (o.n > 1) G.banner(`Wave ${o.n}`, ''); } else if (o.n === 3 && !o.boss && (o.b < 0 || !left && o.b < 12)) { o.boss = CH.champion({ n: undefined }) || { dead: 1 }; } else if (o.boss && !alive(o.boss)) { o.won = 1; S.t = max(S.t, this.run); } },
    end() { for (const b of G.beasts) if (b.horde9 && alive(b) && far(b) > 14) b.drop(); if (!o.won) G.banner('The moon turns white again', 'The rest of them run off'); }
  },
  rift: {
    name: 'Rift', line: 'Stay inside and keep killing. More kills, better prize', run: 20, col: '#d08bff', say: () => `Kills ${o.k}. Prize ${o.k > 13 ? 3 : o.k > 7 ? 2 : o.k > 2 ? 1 : 0} of 3`, form: 1,
    look: { fog: .0060, sun: .55, env: .70, mix: .85, veil: .45, tone: [1.0, .86, 1.12], s: [[.24, .09, .36], [.62, .20, .85], [.08, .04, .16], [.30, .12, .42], [.04, .02, .09], [.7, .2, .9]] },
    start() { const q = CH.place(6, 11) || [me.pos.x, me.pos.z]; o.x = q[0]; o.z = q[1]; o.r = 2.5; o.b = .6; o.k = 0; o.end = this.run; o.ring = { x: o.x, z: o.z, r: o.r, c: [.85, .25, 1], t: 99, d: 99, hold: 2, w: .7 }; fx.rings.push(o.ring); BE.beam(o.x, o.z, { c1: FAM.void.c, c2: BE.rim(FAM.void.c), r: 1.2, h: 46, life: 1.3, ring: 9, cracks: 9, cool: 20, stones: 14, dust: 1 }); A.boom(1); A.real('rift_open', .9); A.rise?.(.2); },
    step(dt, t) { A.weather(.26 * k0, 160, .9); o.r = min(15.5, o.r + dt * 2.1); o.ring.r = o.r; o.ring.t = 99; const y = height(o.x, o.z), inside = hyp(me.pos.x - o.x, me.pos.z - o.z) < o.r + 1; BE.column(o, o.x, y, o.z, .8, .5, 30, FAM.void.c, BE.rim(FAM.void.c)); for (let i = 0; i < 3; i++) if (rnd() < dt * 45) { const a = rnd(6.28); fx.spark(o.x + sin(a) * o.r, height(o.x + sin(a) * o.r, o.z + cos(a) * o.r) + .1, o.z + cos(a) * o.r, FAM.void.c, { v: .3, up: 2.2, size: .34, life: .9 }); }
      if (!inside) { o.out = (o.out || 0) + dt; o.end -= dt * 1.5; if (o.out > 1.5) G.tip('riftout', 'Back into the ring', 'The rift shrinks faster without you'); } else o.out = 0;
      const live = G.beasts.filter(b => b.rift9 && alive(b)).length, f = body(); if ((o.b -= dt) < 0 && live < 4 + f && t < o.end - 3) { o.b = mix(1.5, .75, clamp(o.k / 10)); const a = rnd(6.28), r = rnd(3, max(3.5, o.r - 1)), x = o.x + sin(a) * r, z = o.z + cos(a) * r; if (reach(x, z) && wet(x, z) < -.1 && clear(x, z, .7)) { const l = f < 2 ? ['dog', 'dog', 'boar'] : f < 4 ? ['dog', 'raptor', 'boar'] : ['raptor', 'raptor', 'dog', 'boar', 'cow'], k = l[rnd(l.length) | 0], b = CH.foe(k, x, z, (k === 'cow' ? 3.4 : k === 'boar' ? 2.4 : 1.7) + .35 * f, { size: (G.kind(k).size || 1) * .92 }); b.sly9 = 0; b.horde9 = b.rift9 = b.kept9 = 1; b.soft = (b.soft || 1) * (me.form > 2 ? .9 : .72); light(b, FAM.void.c, 1.1); fx.boom(x, z, 1.8, FAM.void.c, { bare: 1 }); fx.burst(x, height(x, z) + .5, z, FAM.void.c, 26, { v: 3, up: 3, g: 4 }); } }
      S.left = o.end - t; if (t >= o.end) S.t = 1e3; },
    kill(b) { if (!b.rift9) return; o.k++; o.end = min(48, o.end + 1.9); G.say(b, `+2 s`, '#d9b3ff', 26, 1.6); },
    end() { o.ring.t = .3; o.ring.d = .3; for (const b of G.beasts) if (b.rift9 && alive(b)) { fx.burst(b.x, height(b.x, b.z) + .5, b.z, FAM.void.c, 20, { v: 2, up: 3 }); b.drop(); } fx.boom(o.x, o.z, 7, FAM.void.c); BE.dome(o.x, o.z, 5, { c1: FAM.void.c, c2: BE.PALE, cracks: 5, cool: 4 }); A.boom(1); G.shake(1); const n = o.k > 13 ? 3 : o.k > 7 ? 2 : o.k > 2 ? 1 : 0; if (n) RL.offer(o.x, o.z, n, .2 * n); else G.banner('The rift is closed', 'Too few kills for a prize'); }, stop() { if (o.ring) o.ring.t = 0; }
  },
  gold: {
    name: 'Gold rush', line: 'Golden animals everywhere. Eat as many as you can', run: 26, col: '#ffcf4a', say: () => `${o.k} caught${o.k < 5 ? `. ${5 - o.k} more for a relic` : ''}`, first: 1,
    look: { fog: .0045, sun: 1.12, env: 1.1, mix: .55, tone: [1.10, 1.03, .82], s: [[.95, .66, .28], [1.9, 1.15, .40], [.42, .40, .42], [1.05, .74, .36], [.14, .20, .34], [1.2, .7, .2]] },
    start() { o.k = 0; o.b = 0; A.gong([0, 4, 7, 12], .2); },
    step(dt, t) { if ((o.b -= dt) < 0) { o.b = .5; const l = G.beasts.filter(b => b.rush9 && alive(b)); if (l.length < 8) { const q = CH.place(6, 17); if (q) { const f = body(), k = f < 2 ? ['chicken', 'chick', 'rat'][rnd(3) | 0] : ['chicken', 'chicken', 'piglet', 'fawn'][rnd(4) | 0], b = G.make(k, q[0], q[1], { gold: 1 }); b.rush9 = 1; b.gt = this.run - t + 2; b.jinks = 0; b.max = b.hp = min(b.max, G.might() * .9); b.wind = 1.4; b.lvMul = G.need() * (.045 + .01 * (f < 2)) / b.K.xp / (b.K.gulp ? 1 : .4); b.scare(); fx.burst(b.x, height(b.x, b.z) + .4, b.z, [1, .75, .2], 24, { v: 3, up: 3, g: 5 }); } } } },
    kill(b) { if (!b.rush9) return; o.k++; A.gong([min(14, o.k * 2)], .16); G.heal(me.max * .02, 1, 1); fx.burst(b.x, height(b.x, b.z) + .5, b.z, [1, .75, .2], 30, { v: 4, up: 4, g: 7, size: .24 }); },
    end() { for (const b of G.beasts) if (b.rush9 && alive(b)) { fx.burst(b.x, height(b.x, b.z) + .4, b.z, [1, .75, .2], 14, { v: 2 }); b.drop(); } if (o.k > 4) { const q = CH.place(3, 6) || [me.pos.x, me.pos.z]; RL.offer(q[0], q[1], o.k > 11 ? 3 : o.k > 7 ? 2 : 1); } else G.banner('The gold is gone', `You caught ${o.k}`); }
  }, ...WO.MORE };

/* ---------- from calm to storm and back ---------- */
/* free: may somebody else start one. tinted: the sky still has its colour. stop9: it is over, without a prize */
export const free = () => !S && !X.block(), tinted = () => !!sky0, stop9 = () => { if (S) finish(1); };
export const sky = () => !!sky0, on = () => !!S, which = () => S ? S.id : '', heat = () => S ? S.id === 'gold' ? .5 : .95 : CH.boss() ? .85 : 0;
export function begin(id) { if (S) finish(1); const Q = SKY[id]; o = {}; S = { id, t: 0, Q }; me.wd9 = id; sky0 = Q.look; k0 = 0; last = id; if (Q.isl && !(me.wond9 ||= []).includes(id)) me.wond9.push(id); me.skyN = (me.skyN || 0) + 1; Q.start(); const d = G.saved.d.tips; d['sky' + id] = (d['sky' + id] || 0) + 1; G.alarm(Q.name, d['sky' + id] > 3 ? '' : Q.line, 4.5); G.shake(.6); G.event('sky'); G.saved.save(); }
function finish(cut) { const Q = S.Q; me.wd9 = null; if (!cut) { Q.end?.(); if (VG.K('skyrelic', 0)) RL.offer(me.pos.x + sin(G.view.yaw) * 6, me.pos.z + cos(G.view.yaw) * 6, 1, 0, 1); G.event('skydone', S.id); SP.amber(me.pos.x + sin(G.view.yaw) * 4, me.pos.z + cos(G.view.yaw) * 4, 6); G.heal(me.max * .15, 1, 1); } else for (const b of G.beasts) if ((b.horde9 || b.rush9) && alive(b)) b.drop(); Q.stop?.(); if (Q !== SKY.thunder) A.weather(0); S = null; next = rnd(46, 68) * busy9() * VG.K('sky') * (me.world < 2 && me.form < 2 ? 1.8 : 1); /* a small one knows only the gold rush, so not too often */ champT = max(champT, 24); packT = max(packT, 24); }
export const clearAll = () => { if (S) finish(1); falls.length = 0; if (sky0) { LA.tint(0); sky0 = null; } k0 = 0; next = me.world > 1 ? rnd(20, 28) : rnd(36, 50); waitT = 0; champT = me.world > 1 ? rnd(60, 80) : rnd(45, 70); packT = rnd(70, 110); eggT = rnd(120, 190); last = ''; hud(1); CH.clearAll(); };
export const killed = b => { S?.Q.kill?.(b); };
/* the first island opens them one by one: gold, then the moon, then the storm. Rifts and falling stones belong to the next islands */
const EARLY = ['gold', 'gold', 'moon', 'thunder'];
const pick = () => { const l = Object.keys(SKY).filter(k => k !== last && (me.world > 1 ? me.world >= (SKY[k].isl || 1) && me.form >= (SKY[k].form || 0) : EARLY.indexOf(k) >= 0 && EARLY.indexOf(k) <= me.form)); const n9 = l.filter(k => SKY[k].isl && !me.wond9?.includes(k)); if (n9.length && (me.world > 2 || rnd() < .8 || !me.wond9?.length)) return n9.sort((a, b) => SKY[b].isl - SKY[a].isl)[0]; /* what you have never seen comes first */ return !me.skyN || !l.length ? 'gold' : l[rnd(l.length) | 0]; };
/* the pauses get shorter as you grow */
const busy9 = () => (1 - .08 * min(5, max(0, me.form - 1))) * (me.world > 1 ? .72 : 2);
/* what comes by itself. block: a King, a giant, Raung, Jaka, a law, a film */
function clock(dt) {
  const stop = X.block() || X.calm(), c = CH.here(); if (stop) { next = max(next, me.world > 1 ? 9 : 22); champT = max(champT, 30); packT = max(packT, 30); return; } const a9 = G.act9(); if (a9 > 0 && me.t > 215) next -= dt; if (!c && a9 > 0) champT -= dt; if (a9 > 2) packT -= dt; if (a9 > 3) eggT -= dt; if (c && far(c) < 40) next = max(next, 12);
  if (X.king?.()) next = max(next, 3); if (next <= 0) { waitT += dt; if (!X.busy() && (X.may() || waitT > 25)) { waitT = 0; begin(pick()); return; } }
  if (next < 14 || X.busy()) return; if (champT <= 0 && (me.form > 0 || me.level > 2) && !X.strong()) { champT = rnd(85, 120) * busy9() * VG.K('champ'); CH.champion(); return; }
  if (packT <= 0 && me.form > 1 && !c && !X.strong()) { packT = rnd(95, 135) * busy9(); CH.raptors(min(5, 1 + me.form - (me.form > 3) + (rnd() < .4))); champT = max(champT, 25); return; }
  if (eggT <= 0 && me.form > 0) { eggT = CH.mimic() ? rnd(170, 260) * (G.danger9(5) ? .4 : 1) : 12; }
}
let hs = ''; function hud(off) { const s = off || !S ? '' : `${S.Q.name}|${S.Q.say()}|${S.Q.col}`, e = $('ev'); if (!e) return; if (s !== hs) { hs = s; e.hidden = !s; if (s) { const [n, t, c] = s.split('|'); e.style.setProperty('--c', c); e.innerHTML = `<b>${n}</b><span>${t}</span><i><u></u></i>`; } } if (s) e.querySelector('u').style.transform = `scaleX(${clamp(1 - S.t / (S.id === 'rift' ? o.end : S.Q.run)).toFixed(3)})`; }
export function step(dt) {
  const play = G.playing(); for (let i = falls.length - 1; i >= 0; i--) { const q = falls[i]; if (!play) break; q.t -= dt; if (!q.w9 && q.t < (q.big ? 1.3 : .75)) { q.w9 = 1; A.from(q); /* it is over when the stone lands */ A.real('meteor', q.big ? 1.2 : .6, null, { rate: q.big ? .8 : 1.35 }); A.from(null); } const s = (q.big ? 15 : 11) , a = sin(q.a || 0) * s, c = cos(q.a || 0) * s, v = q.big ? 13 : 26, y = height(q.x, q.z); if (q.t > .02 && q.t * v < 60) SH.meteor(q.x - a * q.t, y + v * q.t + .3, q.z - c * q.t, v9.set(a, -v, c), q.T - q.t + q.x, q.r, dt, q.big ? 0 : 1); if (q.t <= 0) { falls.splice(i, 1); if (q.big) { BE.dome(q.x, q.z, 3.6, { c1: FAM.ember.c, c2: BE.GOLD, cracks: 9, cool: 9, stones: 24, dust: 1 }); DS.chips(q.x, y, q.z, 40, { v: 9, up: 11, size: .22, r: 1.4, c: [.09, .075, .07] }); G.shake(1.8); G.stop(.5); A.boom(1.2); G.smash?.(q.x, q.z, 6, 0, 0, { big: 1, max: 3 }); } else { SH.shatter(q.x, y, q.z, v9.set(a, -v, c), q.r); A.boom(.32); G.shake(.25 * clamp(1.4 - hyp(q.x - me.pos.x, q.z - me.pos.z) / 16)); if (rnd() < .05 + .02 * me.form) RL.spill(q.x, q.z); } } }
  if (!play) { if (S) A.weather(0); if (me.hp <= 0 && S) finish(1); hud(me.hp <= 0); return; } CH.step(dt); if (me.lab) return;
  if (S) { if (X.block()) finish(1); else { S.t += dt; const e9 = S.Q.step(dt, S.t); if (!S) return; if (S.Q.isl && e9 || S.t >= (S.id === 'rift' ? 900 : S.Q.run)) finish(); } } else clock(dt);
  const want = S ? smooth(0, 3, S.t) : 0; k0 += (want - k0) * (1 - Math.exp(-dt * 1.5)); if (sky0 && !LA.busy()) { const E = G.E; if (!S && k0 < .01) { LA.tint(0); sky0 = null; k0 = 0; } else { LA.tint(k0, sky0); const v = (sky0.veil || 0) * k0; if (v > (E.fx.veil || 0)) E.fx.veil = v; if (!S && sky0 === SKY.thunder.look) SKY.thunder.pour(dt, k0); } } else if (!S) sky0 = null;
  hud();
}
export const test = id => { if (id === 'champ') champT = 0; else if (id === 'pack') packT = 0; else if (id === 'egg') eggT = 0; else begin(id || pick()); }, debug = () => ({ on: S?.id, t: S?.t, next, champT, packT, eggT, k0, o });
