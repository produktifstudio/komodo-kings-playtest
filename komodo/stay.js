// One more night. The giant is dead and the boats are ready, but you may stay until dawn: every night puts more in the pot and sends worse things after you.
// The pot is yours when you sail or when you end the life here. If you die it is gone. What a night pays is decided before you stay, so you always know what you bet for.
import * as A from './sound.js';
import * as BE from './beam.js';
import * as RL from './relics.js';
import * as VG from './voyage.js';
import * as CH from './champs.js';
import * as SY from './storms.js';
import * as LA from './laws.js';
import * as FT from './fate.js';
import * as DD from './deeds.js';
import { FAM } from './gear.js';
import { height, clamp, rnd } from './island.js';
const $ = i => document.getElementById(i), { min, max } = Math;
let G, me, X, t = 0, wave = 0, last = '', red = 0; export const init = (g, x) => { G = g; me = g.me; X = x; $('stay').onclick = () => X.go(); };
/* stay9: null, or n: nights you have lived through here, on: 1 while one runs, pot: what lies in it, next: what the coming night adds */
export const fresh = () => ({ stay9: null, bone9: 0 });
export const on = () => !!me?.stay9?.on, n = () => me?.stay9?.n || 0, can = () => !me.lab && !me.daily9 && !X.demo();
/* every night bites harder than the one before. Only while it runs */
export const hard = () => on() ? 1 + .22 * (me.stay9.n + 1) : 1;
const good = not => { let k = 'fang'; for (let i = 0; i < 30; i++) { k = RL.roll(not, 1 + n() * .3); if (RL.LIST[k][2] > 0) break; } return k; };
const roll = () => { const i = n() + 1, o = { bones: 8 + 6 * i + 4 * me.world, rel: [good(me.stay9?.pot.rel || [])] }; if (i % 2 === 0) o.swap = 1; if (i % 3 === 0) o.crown = VG.some1(); return o; };
const pot0 = () => ({ bones: 0, rel: [], swap: 0, crown: [] }), ready = () => { me.stay9 ||= { n: 0, on: 0, pot: pot0(), next: null }; me.stay9.next ||= roll(); return me.stay9; };
const things = o => [...o.rel.map(k => [RL.icon(k), RL.LIST[k][0]]), ...[o.crown || []].flat().map(k => [VG.medal(VG.CROWN[k][3], VG.CROWN[k][4], 2), VG.CROWN[k][0]]), [VG.medal('bones', 'spirit', 1), `${o.bones} bones`], ...(o.swap ? [[VG.medal('n_dice', 'storm', 1), `${o.swap} swap${o.swap > 1 ? 's' : ''}`]] : [])];
const chips = o => things(o).map(([i, a]) => `<span>${i}${a}</span>`).join('');
/* the offer under the two islands */
export function offer(show) {
  const b = $('stay'), s = show && can() ? ready() : null; b.hidden = !s; if (!s) return;
  b.innerHTML = `${VG.medal('f_night', 'void', 2)}<div><b>${s.n ? 'Another night' : 'Stay one more night'}</b><em>${['Live until dawn and win this', 'Worse than last night, and it pays more', 'The island wants you gone'][min(2, s.n)]}</em></div><p>${chips(s.next)}</p>${s.n ? `<p class="pot"><u>In the pot</u>${chips(s.pot)}</p>` : ''}<small>${s.n ? 'Die, and the whole pot is gone with you' : 'It is yours when you sail. Die, and it is gone with you'}</small>`;
}
export const title = () => n() > 1 ? `You lived ${n()} nights` : 'You saw the sun again', text = () => 'Sail and the pot is yours. Or bet it on another night.';
/* ---------- the night ---------- */
export function start(again) { const s = ready(); s.on = 1; t = 0; wave = 3; last = ''; me.won = false; me.crownT = 0; me.inv = max(me.inv, 3.5); if (!again) me.hp = max(me.hp, me.max * .8); G.alarm(`Night ${s.n + 1}`, 'Live until dawn', 4); A.night(); A.gong([5, 3, 1, 0], .26); A.boom(.8); A.howl(1); G.shake(.9); }
const lit = b => { if (b) { b.body.u.glow2.value.set(1, .12, .06, .75); b.body.u.glow.value.w ||= .01; b.night9 = 1; b.kept9 = 1; } return b; };
const WAVE = {
  dogs: () => { const m = 3 + min(4, n()); for (let i = 0; i < m; i++) { const q = CH.place(14, 24, 0); if (q) lit(CH.foe('dog', q[0], q[1], 3 + n() * .5)); } G.say(me.pos, 'THE PACK', '#ff6a4a', 30, 2.4); A.howl(.8); return m; },
  raptors: () => { const m = CH.raptors(min(5, 3 + (n() >> 1)), 1); if (m) G.say(me.pos, 'RAPTORS', '#ff6a4a', 30, 2.4); return m; },
  champ: () => CH.here() && n() < 2 ? 0 : lit(CH.champion({ hard: .8 })) ? 1 : 0,
  heavy: () => { const l = n() > 1 ? ['bull', 'tiger', 'buffalo'] : ['buffalo', 'boar'], m = 1 + (n() > 0); let c = 0; for (let i = 0; i < m; i++) { const q = CH.place(16, 24, 0); if (q && lit(CH.foe(l[rnd(l.length) | 0], q[0], q[1], 10))) c++; } if (c) { G.say(me.pos, 'SOMETHING BIG', '#ff6a4a', 30, 2.4); A.boom(.5); } return c; },
  sky: () => { if (!SY.free()) return 0; SY.test('meteors'); return SY.on() ? 1 : 0; } };
const alive = () => G.beasts.filter(b => b.keen9 && !b.dead && b.state !== 'gone').length;
export function step(dt) {
  if (!me.stay9) return; const s = me.stay9; if (!s.on) { shade(dt, 0); return; } shade(dt, 1); if (!G.playing() || me.hp <= 0) return; t += dt;
  if (t > 2 && (wave -= dt) < 0) { if (alive() > 6 + s.n * 2) { wave = 1.5; return; } const first = !last, l = ['dogs', 'raptors', 'champ', ...(s.n ? ['heavy', 'sky'] : ['heavy'])].filter(k => k !== last), k = first ? s.n ? 'sky' : 'dogs' : t > 20 && !s.big9 && !CH.here() ? 'champ' : l[rnd(l.length) | 0]; if (WAVE[k]()) { last = k; if (k === 'champ') s.big9 = 1; wave = max(6, 13 - 1.6 * s.n); } else wave = 1; }
}
/* the red of these nights */
const LOOK = { fog: .006, sun: .5, env: .7, mix: .8, tone: [2.3, .72, .62], s: [[.30, .07, .07], [1.1, .25, .14], [.10, .05, .08], [.40, .09, .08], [.04, .02, .05], [1.1, .3, .16]] };
function shade(dt, k) { red += (k - red) * (1 - Math.exp(-dt * .9)); if (LA.busy() || SY.tinted()) return; if (red > .01) LA.tint(red * .8, LOOK); else if (red > 0) { red = 0; LA.tint(0); } }
/* the sun comes up: what hunted you burns, and the night goes into the pot */
export function dawn() {
  const s = me.stay9; if (!s?.on) return false; s.on = 0; s.big9 = 0; s.n++; const o = s.next, p = s.pot; p.bones += o.bones; p.rel.push(...o.rel); p.swap += o.swap || 0; if (o.crown) p.crown.push(o.crown); s.next = null; SY.stop9(); let i = 0; for (const b of [...G.beasts]) if ((b.keen9 || b.night9) && !b.dead && b.state !== 'gone') { if (i++ < 9) { G.fx.burst(b.x, height(b.x, b.z) + .6, b.z, [1, .7, .3], 26, { v: 3, up: 4, size: .3 }); BE.beam(b.x, b.z, { c1: BE.PALE, c2: BE.GOLD, r: .4, h: 24, life: .7, ring: 3, cool: 1 }); } b.drop(); }
  me.won = true; me.crownT = 4.6; me.inv = max(me.inv, 6); me.hp = max(me.hp, me.max * .6); A.dawn(); A.gong([0, 4, 7, 12, 16], .28); G.stop(.5); G.shake(.8); G.banner('Dawn', 'You lived. The night goes into the pot', 1); G.event('stay', s.n); DD.up('moth'); return true;
}
/* ---------- the pot ---------- */
/* you sail: everything in it is yours, one thing after the other */
export function sailed() { const s = me.stay9; me.stay9 = null; red = 0; LA.tint(0); if (!s?.n) return; const p = s.pot; if (p.swap) FT.add(p.swap); me.bone9 = (me.bone9 || 0) + p.bones; p.rel.forEach((k, i) => G.later(2.2 + 1.5 * i, () => RL.gift(k))); p.crown.filter(k => VG.CROWN[k]).forEach((k, i) => G.later(2.6 + 1.5 * (i + p.rel.length), () => { VG.grant(k); G.banner(VG.CROWN[k][0], VG.CROWN[k][1], 1); })); G.later(1.4, () => G.banner('The pot is yours', `${p.bones} bones and everything else you won`, 1)); }
/* you end the life here: the bones go home */
export const cash = () => { const s = me.stay9; if (!s?.n || s.on || !me.won) return; me.bone9 = (me.bone9 || 0) + s.pot.bones; me.stay9 = null; };
/* the sentence for whoever did not live to see the sun */
export const lost = () => { const s = me.stay9; if (!s?.on) return ''; const l = things(s.pot).filter(([, a]) => a !== '0 bones').map(q => q[1]); return s.n ? `The pot is gone: ${l.join(', ')}. ` : 'The night was too long. '; };
export const clearAll = () => { t = 0; if (red > 0) { red = 0; LA.tint(0); } };
