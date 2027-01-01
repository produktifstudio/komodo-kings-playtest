// A fork in the road: every King that falls opens three paths. You see what each one asks and what it pays before you choose, and the one you take stands on the map.
// The island stays open. A path is an offer with a place: it waits, and the next King and the giant wait with it for a while.
import * as A from './sound.js';
import * as BE from './beam.js';
import * as D from './pods.js';
import * as RL from './relics.js';
import * as VG from './voyage.js';
import * as CH from './champs.js';
import * as SY from './storms.js';
import * as OD from './odd.js';
import * as FT from './fate.js';
import { CURSES } from './fuse.js';
import { FAM } from './gear.js';
import { height, clamp, rnd } from './island.js';
const { sin, cos, abs, min, max, hypot: hyp, atan2 } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
let G, me, X, light = null, pack = 0, held = 0; export const init = (g, x) => { G = g; me = g.me; X = x; };
/* fork: null, or s: 'wait' (the cards are still to come, t seconds from now), 'go' (you are on the way to x, z), 'on' (it has begun). k: which path, and what it promised. Plain data, so it is saved with the life */
export const fresh = () => ({ fork: null, forkN: 0 });
/* [drawing, element, how it feels in one word] */
const LOOK = { champ: ['t_champ', 'ember', 'Hard fight'], curse: ['f_curse', 'beast', 'No fight, but a price'], nest: ['f_nest', 'venom', 'Safe'], bones: ['f_bones', 'spirit', 'Five against one'], sky: ['t_sky', 'storm', 'A storm of your own'], fog: ['f_fog', 'void', 'Nobody knows'] };
const low = s => s[0].toLowerCase() + s.slice(1), pick = l => l[rnd(l.length) | 0], good = () => { let k = 'fang'; for (let i = 0; i < 30; i++) { k = RL.roll([], 1.2); if (RL.LIST[k][2] > 0) break; } return k; }, free9 = () => Object.keys(CURSES).filter(c => !me.curse.includes(c));
/* one path, with everything it promises already decided. What the card says is what you get */
const MAKE = {
  champ: () => { const a = pick(CH.TRICKS), b = pick(CH.TRICKS.filter(k => k !== a && !(a === 'ward' && k === 'split') && !(a === 'split' && k === 'ward'))); return { k: 'champ', tricks: [a, b], title: CH.named(a), rel: good() }; },
  curse: () => ({ k: 'curse', c: pick(free9()) }), nest: () => ({ k: 'nest', lift: me.curse.at(-1) || '' }), bones: () => ({ k: 'bones', n: 12 + 4 * me.world }), sky: () => ({ k: 'sky', id: pick(['rift', 'moon', 'thunder']) }), fog: () => ({ k: 'fog' }) };
const can = { curse: () => me.curse.length < 2 && free9().length > 0, bones: () => !me.daily9 };
export const cards = () => 3 + X.more();
export function deal() {
  const d = G.saved.d, n = cards(); let l; if (!d.fork9) l = ['champ', can.curse() ? 'curse' : 'fog', 'nest', 'sky'].slice(0, n);
  else { const all = Object.keys(MAKE).filter(k => !can[k] || can[k]()), some = q => { const i = q.length ? rnd(q.length) | 0 : -1; return i < 0 ? [] : q.splice(i, 1); }; l = some(['champ', 'bones', 'sky'].filter(k => all.includes(k))); if (me.hp < me.max * .45 && !l.includes('nest')) l.push('nest'); const left = all.filter(k => !l.includes(k)); while (l.length < n && left.length) l.push(...some(left)); l.sort(() => rnd() - .5); }
  return l.map(k => MAKE[k]());
}
const pay = q => ({ champ: () => [RL.icon(q.rel), RL.LIST[q.rel][0], RL.LIST[q.rel][1]], curse: () => [VG.medal('n_dark', 'ember', 2), 'A Legendary power', 'Or something even better'], nest: () => [VG.medal('c_blood', 'venom', 1), 'Full health', q.lift ? `And your curse ends: ${CURSES[q.lift][0].toLowerCase()}` : 'And one power grows'], bones: () => [VG.medal('bones', 'spirit', 1), `${q.n} bones`, 'And one more swap'], sky: () => [VG.medal('t_champ', 'ember', 1), 'Up to 3 relics', q.id === 'moon' ? 'Its champion carries them' : 'The better you do, the more'], fog: () => [VG.medal('f_fog', 'void', 2), 'Anything', 'The best things hide here too'] })[q.k]();
const says = q => ({ champ: () => [q.title, `${CH.about(q.tricks[0])[1]}. ${CH.about(q.tricks[1])[1]}`], curse: () => ['Cursed egg', `${CURSES[q.c][0]}: ${low(CURSES[q.c][1])}. It stays for this life`], nest: () => ['Old nest', 'Sleep until you are whole again'], bones: () => ['Raptor hoard', 'Five raptors sleep on a pile of bones'], sky: () => [SY.SKY[q.id].name, SY.SKY[q.id].line], fog: () => ['Fog', 'Something glows in there. It may bite'] })[q.k]();
export const card = (q, i) => { const [art, el, feel] = LOOK[q.k], [n, t] = says(q), [ic, a, b] = pay(q); return `<button class="evo core fork" data-i="${i}" style="--r:${FAM[el].css};--f:${FAM[el].css}"><i>${i + 1}</i>${VG.medal(art, el, 2)}<b>${n}</b><u>${feel}</u><span>${t}</span><em class="pay9">${ic}<span><b>${a}</b>${b}</span></em></button>`; };

/* ---------- from the King to the end of the path ---------- */
export function king() { if (me.lab) return; clear(); me.fork = { s: 'wait', t: 9 }; }
/* are the cards due? His egg comes first, if you are near it */
export const due = () => me.fork?.s === 'wait' && me.fork.t <= 0 && (me.fork.t < -20 || !D.pods.some(p => p.why === 'king' && hyp(p.x - me.pos.x, p.z - me.pos.z) < 40));
export function take(q) {
  const d = G.saved.d; d.fork9 = 1; G.saved.save(); const p = CH.place(48, 74, 1) || CH.place(26, 60, 0) || [me.pos.x + 6, me.pos.z]; me.fork = { ...q, s: 'go', t: 0, x: p[0], z: p[1] }; held = 0; if (q.k === 'curse') X.egg(p[0], p[1], q.c);
  G.banner(says(q)[0], `${Math.round(hyp(p[0] - me.pos.x, p[1] - me.pos.z))} meters away. Follow the light`, 1); A.gong([0, 5, 7], .2); G.tip('fork', 'Your path', 'The gold arrow leads there. Nobody forces you to go');
}
/* the next King and the giant hold back while you are on it, but not for ever */
export const hold = () => !!me.fork && (me.fork.s === 'wait' ? me.fork.t > -40 : held < (me.world > 1 ? 80 : 170));
export const mark = () => me.fork?.s === 'go' && me.fork.k !== 'curse' ? [{ x: me.fork.x, z: me.fork.z, calm: 1 }] : [];
const unlight = () => { if (!light) return; G.E.scene.remove(light); light.material.dispose(); light.geometry.dispose(); light = null; };
export function clear() { unlight(); if (me) me.fork = null; pack = 0; held = 0; for (const p of D.pods.filter(p => p.why === 'fork')) D.drop(p); }
function done(t, l) { unlight(); me.fork = null; pack = 0; me.forkN = (me.forkN || 0) + 1; G.event('fork'); if (t) G.banner(t, l, 1); }
const glow = f => { const c = FAM[LOOK[f.k][1]].c, y = height(f.x, f.z); light = D.card9(f.x, y, f.z, c.map(v => v * 1.5), 26); G.E.scene.add(light); };
const START = {
  champ: f => { const b = CH.champion({ at: [f.x, f.z], tricks: [...f.tricks], title: f.title, hard: 1.25 }); if (!b) return 0; b.fork9 = 1; b.rel9 = f.rel; return 1; },
  bones: f => { const n = CH.raptors(me.form > 3 ? 5 : 4, 1, [f.x, f.z]); if (!n) return 0; pack = 0; for (const b of G.beasts) if (b.kin9 === 'raptor' && !b.dead && b.state !== 'gone' && !b.fork9) { b.fork9 = 1; pack++; } G.banner('They are awake', 'Kill all of them and the bones are yours'); return 1; },
  sky: f => { if (!SY.free()) return 0; SY.test(f.id); return SY.on() ? 1 : 0; },
  nest: f => { const p = me.pos; me.hp = me.max; me.hunger = 100; me.stamina = 100; me.stt = {}; me.inv = max(me.inv, 1.5); BE.beam(p.x, p.z, { c1: BE.PALE, c2: BE.GOLD, r: 1, h: 34, life: 1.1, ring: 9, cracks: 3, cool: 2 }); G.fx.burst(p.x, p.y + .5, p.z, FAM.venom.c, 80, { v: 3, up: 4, g: 2, size: .28, life: 1.4 }); A.gong([0, 4, 7, 9, 12], .22); if (f.lift && me.curse.includes(f.lift)) { me.curse.splice(me.curse.indexOf(f.lift), 1); X.recalc(); done('The curse is broken', `${CURSES[f.lift][0]} is gone, and you are whole again`); } else { X.train(); done('You slept like an egg', 'Full health, and one power is about to grow'); } return 1; },
  fog: f => {
    const { x, z } = f, r = rnd(); G.puff(x, z, 40, { size: 2.4, s: 4, v: 3 }); if (r < .34 && OD.star(1, [x, z])) { done(); return 1; }
    if (r < .56) { const k = X.gift(); if (k) { done('Somebody left a prize here', `${VG.CROWN[k][0]}: ${low(VG.CROWN[k][1])}`); return 1; } }
    if (r < .78) { done('Nobody is home', 'And they forgot these'); RL.offer(x, z, 3, 1.2); return 1; }
    const b = CH.champion({ at: [x, z], hard: 1.1, mute: 1 }); if (!b) return 0; b.rel9 = good(); done(`${b.title} lives here`, 'And it was asleep'); return 1; } };
/* where each path begins, in metres */
const NEAR = { champ: 24, bones: 20, sky: 9, nest: 3, fog: 5 };
export function step(dt) {
  const f = me.fork; if (!f) return; if (f.s === 'wait') { f.t -= dt; return; } held += dt; const d = hyp(f.x - me.pos.x, f.z - me.pos.z);
  if (f.k === 'curse') { if (!D.pods.some(p => p.why === 'fork')) done(); return; }
  if (f.s === 'go') { if (!light) glow(f); light.material.uniforms.k.value = clamp((d - 2) / 8, .25, 1); if (d < 60 && rnd() < dt * 10) G.fx.spark(f.x + rnd(-1, 1), height(f.x, f.z) + rnd(.2, 1.6), f.z + rnd(-1, 1), FAM[LOOK[f.k][1]].c, { v: .2, up: 1.2, size: .2, life: 1.2 }); if (d < NEAR[f.k] + .5 * me.size && X.calm() && START[f.k](f) && me.fork === f) { f.s = 'on'; unlight(); } return; }
  /* it has begun. Whoever runs away, or comes back later, finds it waiting where it was */
  const left = G.beasts.filter(b => b.fork9 && !b.dead && b.state !== 'gone').length; if (f.k === 'sky') { if (!SY.on()) done(); } else if (!left) f.s = 'go'; else if (f.k === 'bones' && left < pack) pack = left;
}
export function killed(b) {
  const f = me.fork; if (b.rel9) { const k = b.rel9; G.later(.8, () => RL.gift(k)); } if (!b.fork9 || !f || f.s !== 'on') return; b.fork9 = 0;
  if (f.k === 'champ') done(); else if (f.k === 'bones' && !G.beasts.some(o => o.fork9 && o !== b && !o.dead && o.state !== 'gone')) { me.bone9 = (me.bone9 || 0) + f.n; FT.add(1); const { x, z } = b; BE.beam(x, z, { c1: BE.PALE, c2: BE.GOLD, r: .8, h: 30, life: .9, ring: 8, cracks: 4, cool: 3 }); A.gong([0, 4, 7, 12], .22); done(`${f.n} bones for your nest`, 'And one more swap for your cards'); }
}
/* the gold arrow: over the place when you see it, at the edge when you do not */
export function draw(C, fw, fh, project, yaw, phone, label) {
  const f = me.fork; if (f?.s !== 'go') return; const d = hyp(f.x - me.pos.x, f.z - me.pos.z); if (d < 12) return; const y = height(f.x, f.z), q = project(f.x, y + 3.2, f.z), a = turn(yaw, atan2(f.x - me.pos.x, f.z - me.pos.z)); C.save(); C.fillStyle = '#ffc65a'; C.strokeStyle = '#1a0f08'; C.lineWidth = 4;
  const on = q && abs(a) < 1.2 && q[0] > 60 && q[0] < fw - 60 && q[1] > 90 && q[1] < fh - 150, s = phone ? .85 : 1; let x, v; if (on) { [x, v] = q; C.translate(x, v); } else { const R = min(fw, fh) * .40; x = clamp(fw / 2 - sin(a) * R * 1.35, 46, fw - 46); v = clamp(fh / 2 - cos(a) * R, 96, fh - (phone ? 96 : 170)); C.translate(x, v); C.rotate(-a + 3.1416); }
  C.scale(s, s); C.beginPath(); C.moveTo(0, 13); C.lineTo(12, -7); C.lineTo(0, -1); C.lineTo(-12, -7); C.closePath(); C.stroke(); C.fill(); C.restore(); label(`${Math.round(d)} m`, x, v - (on ? 22 : 0) + (on ? 0 : cos(a) > 0 ? 30 : -24), phone ? 14 : 16, '#ffe2a8', .95);
}
