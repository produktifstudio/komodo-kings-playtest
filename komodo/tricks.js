// The powers with a trick of their own: Spiked tail throws, Cold blood waits, Shatter breaks the ice, Shed skin and Maddening spit fool,
// Burning fangs spread, Second heart burns your own health, Lucky bones roll.
// powers.js calls these at the right moment and lends them its tools (P), so nothing here loads powers.js
import { V, clamp, rnd, height, slide, wet } from './island.js';
import * as A from './sound.js';
import * as FU from './fuse.js';
import * as DS from './dust.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, live = b => !b.dead && b.state !== 'gone', near = (a, b) => hyp(a.x - b.x, a.z - b.z);
let G, me, fx, P; export const init = (g, p) => { G = g; me = g.me; fx = g.fx; P = p; };

/* ---------- Spiked tail: what you whip flies, and what it meets gets hurt too ---------- */
const air = [], heavy = b => b.K.body || b.K.stomp || b.K.rex || b.elite;
export function fling(b, a, n) { // a: which way, n: what the tail did to it
  if (air.length >= 6 || b.state === 'gone' || b.K.boss || b.K.car || b.K.sky || b.kind === 'king' || G.latch()?.b === b || me.held === b || air.some(q => q.b === b)) return; const w = Math.max(.35, b.K.r * b.size * 1.9), v = Math.min(11 / w ** .6, heavy(b) ? 6.9 : 99);
  if (!b.dead) { P.stun(b, 1.1); b.act = null; } air.push({ b, n, vx: sin(a) * v, vz: cos(a) * v, t: .55, go: 0, hit: new Set([b]) }); G.pulse('spiked'); }
function flying(dt) {
  for (let i = air.length - 1; i >= 0; i--) {
    const q = air[i], b = q.b; q.t -= dt; if (b.state === 'gone') { air.splice(i, 1); continue; } const s = slide(b.x, b.z, q.vx * dt, q.vz * dt, b.K.r * .7, .5), want = hyp(q.vx, q.vz) * dt, went = hyp(s[0] - b.x, s[1] - b.z), y = height(s[0], s[1]); b.x = s[0]; b.z = s[1]; b.dvx = b.dvz = 0; if (b.re) b.re.vx = b.re.vz = 0; if (b.du) b.du.vx = b.du.vz = 0; if (!b.dead) { b.state = 'stun'; b.t = Math.max(b.t, .3); b.hy = sin(clamp(q.t / .55) * 3.14) * 1.1; }
    if (rnd() < dt * 60) G.puff(b.x, b.z, 1, { size: .7 + b.K.r, s: .3, v: .6 }); for (let k = 0; k < 2; k++) if (rnd() < dt * 40) fx.spark(b.x + rnd(-.3, .3), y + (b.hy || 0) + rnd(.1, .7) * b.size, b.z + rnd(-.3, .3), [.95, .78, .5], { v: .4, size: .24, life: .35, k: 2 });
    const thud = o => { A.fall(.8); G.shake(.4); G.puff(o.x, o.z, 9, { size: 1.1, s: .6, v: 1.5 }); }, sore = (o, k) => { if (!live(o)) return; o.hurt(q.n * k, { src: 'Thrown', big: 1, color: '#ffc08a' }); if (live(o)) G.provoke(o); };
    if (want > .02 && went < want * .35 && q.t < .5) { q.t = 0; A.play('rock', .9); thud(b); G.smash?.(b.x + q.vx * .06, b.z + q.vz * .06, .7, 0, 0, { max: 1 }); G.say(b, 'THROWN', '#ffc08a', 24, 2); sore(b, .7); if (live(b)) P.stun(b, 1.2); }
    for (const o of P.foes(b.x, b.z, b.K.r + .35)) if (!q.hit.has(o) && !(o.air > 1.2)) { q.hit.add(o); if (o.hitT > G.time()) continue; o.hitT = G.time() + .8; thud(o); fx.ring(o.x, o.z, .8 + 1.6 * o.K.r, [1, .75, .45], .3); sore(o, .6); sore(b, .3); if (live(o)) { P.stun(o, 1); if (o.re) { o.re.vx += q.vx * .3; o.re.vz += q.vz * .3; } } }
    if (q.t <= 0) { b.hy = b.dead ? b.hy : 0; if (b.re) { b.re.vx = q.vx * .25; b.re.vz = q.vz * .25; } G.puff(b.x, b.z, 8, { size: .8 + b.K.r, s: .5, v: 1.4 }); A.fall(.4); air.splice(i, 1); } } }

/* ---------- Cold blood: lie still and you are not there. me.cold: nobody notices you, me.cr: seconds the frozen bite stays ready ---------- */
function waiting(dt) {
  if (!P.lvl('cold')) { me.cold = me.cr = 0; return; } const still = G.playing() && me.speed < .35 && me.bite <= 0 && me.sinceHit > 1.3 && !me.eating && !me.held && !(me.dash > 0 || me.whip > 0 || me.air > 0 || me.netT > 0) && !G.latch(), was = me.cold; me.ct = still ? (me.ct || 0) + dt : 0; me.cold = me.ct > 1.3 ? 1 : 0; me.cr = me.cold ? 3 : Math.max(0, (me.cr || 0) - dt);
  if (me.cold && !was) { A.gong([9, 11], .10); G.pulse('cold'); fx.ring(me.pos.x, me.pos.z, 1.6 * me.size, P.C('frost'), .7); } if (me.cr > 0) { const S = me.size; if (rnd() < dt * 8) fx.spark(me.pos.x + rnd(-.6, .6) * S, me.pos.y + rnd(.1, .5) * S, me.pos.z + rnd(-.6, .6) * S, [.75, .92, 1], { v: .15, up: .35, size: .15, life: 1 }); if ((me.br = (me.br || 0) - dt) < 0) { me.br = 1.5; const m = G.mouth(); for (let i = 0; i < 5; i++) G.puff(m.x, m.z, 1, { y: m.y, c: [.8, .9, 1], size: .3, s: .05, v: .2, dx: sin(me.yaw) * 1.2, dz: cos(me.yaw) * 1.2 }); } } }
const chillBite = b => { me.cr = me.ct = me.cold = 0; const r = 4 + .2 * P.cap('cold'), l = P.foes(b.x, b.z, r); G.pulse('cold'); fx.ring(b.x, b.z, r * 1.3, P.C('frost'), .55); A.shatter(.8); for (let i = 0; i < 8; i++) { const a = i * .785 + rnd(.3), q = r * rnd(.5, .85); fx.spike(b.x + sin(a) * q, b.z + cos(a) * q, rnd(.5, .95), 1.6, .3, a); } for (const o of l) { P.hit(o, P.K9('cold') * (o === b ? 1 : .5), 'frost', { src: 'Cold blood' }); P.freeze(o, 2); } };

/* ---------- Shatter: the first bite into each block of ice breaks it. Black ice breaks further ---------- */
let cracks = 0;
const crack = b => { b.cracked = 1; if (cracks >= 3) return; cracks++; const black = FU.has('black'), r = black ? 7 : 4.5, d = Math.max(P.lvl('shatter') ? P.K9('shatter') : 0, black ? FU.K('black') : 0), y = height(b.x, b.z); A.shatter(1); G.pulse('shatter'); fx.burst(b.x, y + .7 * b.size, b.z, [.75, .93, 1], 24, { v: 6, up: 2, g: 7, size: .24, life: .6, k: 2 }); fx.ring(b.x, b.z, r, [.7, .92, 1], .4); for (let i = 0; i < 6; i++) { const a = i * 1.047 + rnd(.5), q = b.K.r + .9; fx.spike(b.x + sin(a) * q, b.z + cos(a) * q, rnd(.45, .8), .9, .75, a); } for (const o of P.foes(b.x, b.z, r)) if (o !== b) { fx.ribbon([V(b.x, y + .7, b.z), P.mid(o)], [.7, .93, 1], .05, .16); P.hit(o, d, 'frost', { src: 'Shatter' }); if (live(o)) o.chill = Math.max(o.chill || 0, 2); } };

/* ---------- fooling: for one step an animal thinks you stand somewhere else ----------
b.fool: { t: seconds left, o: what it takes for you {x, z, size}, hit(n, b): its blow lands there, ok(): still true?, mad: its attacks come three times as fast, wild: it has no attack of its own and gets a simple one }
KEEP is everything about you that an attack can change. It is put back whatever happens, or you would be thrown across the island */
const KEEP = ['hp', 'inv', 'vx', 'vz', 'stun', 'tumble', 'tumbleT', 'tdir', 'netT', 'ice9', 'held', 'hurt', 'sinceHit', 'flinch', 'fd', 'bite', 'dash', 'size', 'yaw', 'speed', 'stamina', 'restT', 'spent', 'up', 'vy', 'ghost', 'hid', 'cold', 'clashT', 'leap', 'air', 'qcool', 'standK', 'cam9', 'by', 'byK'], WAS = {}, after = []; // after: blows wait until you are back in your own place
const wake = b => { if (b.K.man || b.K.cat || b.kind === 'dog' || b.K.rex) b.state = 'fight'; else b.anger(); b.alarm = 1; };
export function trick(b, dt) {
  const f = b.fool; if (b.dead || G.latch()?.b === b || me.held === b || b.clamp > 0 || (f.t -= dt) <= 0 || f.ok && !f.ok()) { b.fool = null; if (!b.dead && f.mad) { b.alarm = 1; b.body.u.flash.value.w = 0; } return b.step(dt); }
  if (f.mad) { b.cool -= dt * 2; if (b.du) b.du.cool -= dt * 2; if (b.state === 'flee' || b.state === 'graze' || b.state === 'stalk') wake(b); if (rnd() < dt * 6) fx.spark(b.x + rnd(-.4, .4), height(b.x, b.z) + b.size * rnd(.5, 1.3), b.z + rnd(-.4, .4), P.C('venom'), { v: .3, up: .9, size: .24, life: .7 }); }
  const o = f.o, x = me.pos.x, y = me.pos.y, z = me.pos.z, st = me.stt; for (const k of KEEP) WAS[k] = me[k]; me.pos.x = o.x; me.pos.z = o.z; me.pos.y = height(o.x, o.z); me.size = o.size || 1; me.inv = me.dash = me.ghost = me.hid = me.speed = me.air = me.cold = 0; me.leap = me.held = null; me.qcool = 9; me.stt = {}; me.fake = f;
  try { b.step(dt); } finally { me.fake = null; me.pos.x = x; me.pos.y = y; me.pos.z = z; const won = Math.max(0, me.hp - WAS.hp); /* a level up or a heal while it died: that health is yours */ for (const k of KEEP) me[k] = WAS[k]; me.hp = Math.min(me.max, me.hp + won); me.stt = st; } while (after.length) after.shift()();
  if (f.mad && b.state !== 'gone' && !b.dead) b.body.u.flash.value.set(.35, 1, .08, .30 + .22 * sin(G.time() * 11)); }
/* the simple attack: run at it, jump in, every 1.2 seconds. Called by the animal itself in place of its own mind */
export function wild(b, dt) { const f = b.fool, v = f.o, a = Math.atan2(v.x - b.x, v.z - b.z), d = near(b, v), R = b.K.r * b.size + (v.K ? v.K.r * v.size : 0) + .35, e = Math.atan2(sin(a - b.yaw), cos(a - b.yaw)); b.lift = 0; b.graze = 0; if (b.state === 'stun') { b.speed = 0; if ((b.t -= dt) < 0) b.state = 'fight'; return; } b.t = 1; b.state = 'fight'; b.yaw += clamp(e, -1, 1) * dt * 8; f.cd = (f.cd ?? .3) - dt;
  if (f.lu > 0) { f.lu -= dt; b.speed = d > R * .8 ? 11 : 0; b.lift = sin(clamp(f.lu / .32) * 3.14) * .35; b.gape = 1; if (!f.did && d < R + .5) { f.did = 1; f.hit(0, b); } } else { b.gape = .5; b.speed += ((d > R + .8 ? b.K.run * 1.45 : 0) - b.speed) * Math.min(1, dt * 7); if (f.cd < 0 && d < R + 2.4) { f.cd = 1.2; f.lu = .32; f.did = 0; A.whoosh(); } } }

/* Shed skin: a golden copy of you stays and takes the blows. It is built when you get the power, not in the middle of a fight */
let skin = null; const GOLD = [1, .76, .24];
export function sync() { if (!P.lvl('scales')) return; const was = skin?.g.visible, b = skin = G.copy(skin); b.u.gold.value = 1; b.mat.metalness = .92; b.mat.roughness = .24; b.mat.envMapIntensity = 1.9; if (!b.g.parent) { b.g.name = 'skin9'; G.E.scene.add(b.g); } b.g.visible = !!was; }
export function shed(CP) {
  if (!skin) sync(); if (skin.on) burst(); const S = me.size, o = skin.on = { x: me.pos.x, z: me.pos.z, size: S, t: 4 + .3 * CP, n: 0, wob: 0 }, g = skin.g, bg = G.body().g; g.visible = true; g.position.copy(bg.position); g.rotation.copy(bg.rotation); g.scale.copy(bg.scale); for (let i = 0; i < 6; i++) skin.lizard(.05, { time: G.time(), speed: 0, curve: me.curve, size: S, gape: .5, rise: .3, look: 0 });
  me.stt = {}; me.netT = me.ice9 = me.stun = 0; me.inv = Math.max(me.inv, .4); for (const b of G.beasts) if (live(b) && near(b, o) < (b.elite ? 24 : 16) + b.K.r && (b.elite || !(b.air > 2.5)) && !b.K.boss && !b.K.sky && G.latch()?.b !== b) { b.clamp = 0; if (['graze', 'flee'].includes(b.state)) continue; b.fool = { t: o.t, o, ok: () => skin.on === o, hit() { if (G.time() - (o.at || 0) < .25) return; o.at = G.time(); o.n++; o.wob = 1; fx.burst(o.x, height(o.x, o.z) + .5 * S, o.z, GOLD, 14, { v: 3, up: 1.5, g: 7, size: .16 }); A.crack(1); } }; }
  const a = me.speed > .5 ? me.yaw : G.view.yaw + 3.1416; me.vx += sin(a) * 9; me.vz += cos(a) * 9; fx.burst(o.x, me.pos.y + .5 * S, o.z, GOLD, 50, { v: 4, up: 2, g: 5, size: .22, life: .8, r: .5 * S }); fx.ring(o.x, o.z, 2 * S, GOLD, .45); A.tear(1.1); A.gong([9, 11], .10); }
function burst() { const o = skin.on; if (!o) return; skin.on = null; skin.g.visible = false; const y = height(o.x, o.z); P.explode(o.x, o.z, 4, P.K9('scales'), 'spirit', { src: 'Shed skin', color: '#ffd66b' }); fx.burst(o.x, y + .5 * o.size, o.z, GOLD, 60, { v: 7, up: 4, g: 8, size: .26, life: .9 }); fx.ring(o.x, o.z, 4, GOLD, .5); A.shatter(1); G.pulse('scales'); }
function molt(dt) { const o = skin?.on; if (!o) return; o.t -= dt; o.wob = Math.max(0, o.wob - dt * 4); skin.in.rotation.z = sin(G.time() * 38) * .12 * o.wob; if (rnd() < dt * 7) fx.spark(o.x + rnd(-.7, .7) * o.size, height(o.x, o.z) + rnd(.1, .6) * o.size, o.z + rnd(-.7, .7) * o.size, GOLD, { v: .1, up: .4, size: .16, life: .8 }); if (o.t <= 0 || o.n >= 6) burst(); }

/* Maddening spit: it attacks whatever is closest, and that one fights back. MAD: what a blow does, in shares of the spit itself */
const MAD = .85;
export function mad(b, L) {
  if (!live(b) || b.K.boss || b.K.sky || b.K.car) return; let v = null, look = 0; const own = b.kind === 'king', air9 = { x: b.x + sin(b.yaw) * 3, z: b.z + cos(b.yaw) * 3, size: 1 }, pick = () => v = G.beasts.filter(q => q !== b && live(q) && !q.K.boss && !q.K.sky && !(q.air > 1) && near(q, b) < 18).sort((p, q) => near(p, b) - near(q, b))[0], d = () => P.K9('spit') * MAD; pick(); /* a charge goes straight past a neighbour, and a rival circles too long, so only a King keeps his own attack */
  const blow = (by, to) => { const p = P.mid(to); to.hurt(d(), { magic: 1, src: 'Mad spit', color: '#a6e34a', el: 'venom', big: 1 }); fx.jaws(p.x, p.y, p.z, by.yaw, by.size, [.6, 1, .3]); A.hit(.4, clamp(by.K.r * by.size)); G.pulse('spit', .3); };
  b.fool = { t: b.kind === 'king' ? 3 : 6, mad: 1, wild: !own, get o() { if (!v || !live(v) || G.time() > look && near(v, b) > 4) { look = G.time() + .7; pick(); } return v || air9; }, hit() { const w = v; if (w && live(w)) after.push(() => { blow(b, w); if (live(w) && !w.K.dmg) w.scare(b); else if (live(w) && !w.fool && !w.K.car) { w.fool = { t: 4, o: b, wild: w.kind !== 'king', ok: () => live(b), hit: () => after.push(() => live(b) && blow(w, b)) }; wake(w); } }); } }; wake(b); A.cry[b.K.cry || b.K.body || b.kind]?.(.9); fx.ring(b.x, b.z, 1.4 + b.K.r, P.C('venom'), .5); }

/* ---------- Burning fangs: the fire walks through a herd ----------
b.gen: how many more times this fire may leap, b.lit: it can not catch fire again before then, b.pyre: seconds a burning body goes on */
let tick = 0, roar = 0; const burns = b => b.gen !== undefined && (b.dead ? b.pyre > 0 : b.burnT > 0);
export const kindle = b => { P.chained(b); b.gen = 3; b.lit = G.time() + 8; if (b.dead) b.pyre = 4; };
export const ash = b => { if (P.lvl('burnbite') && b.gen !== undefined && b.burnT > 0) b.pyre = 4; };
function fires(dt) {
  roar -= dt; if (!P.lvl('burnbite')) return; const l = G.beasts.filter(b => b.state !== 'gone' && b.state !== 'bones' && burns(b)); if (!l.length) return; for (const b of l) if (b.dead) { b.pyre -= dt; if (me.eating === b) b.pyre = 0; }
  l.sort((a, b) => near(a, me.pos) - near(b, me.pos)); for (const b of l.slice(0, 6)) for (let n = dt * 40 + rnd(); n >= 1; n--) { const r = b.K.r * b.size * .9, x = b.x + rnd(-r, r), z = b.z + rnd(-r, r), y = height(x, z), h = b.dead ? rnd(.1, .5) : rnd(.35, 1.1) * b.size; if (rnd() < .5) fx.spark(x, y + h, z, rnd() > .5 ? [1, .36, .06] : [1, .68, .16], { v: .35, up: 2.1, size: rnd(.5, .8), life: .5, k: 2.2 }); else DS.put(x, y + h, z, rnd(-.3, .3), rnd(1, 2), rnd(-.3, .3), [1, .45, .1], rnd(.6, 1), rnd(.5, .8), DS.FIRE, -900, 1.1, 1.6); }
  if ((tick -= dt) > 0) return; tick = .25; let n = l.length; for (const b of l) if (b.gen > 0) for (const o of P.foes(b.x, b.z, b.K.r + 2.2)) { if (n >= 8) return; if (o === b || o.burnT > 0 || o.lit > G.time() || o.K.boss || o.state === 'graze' && !G.easy(o) || !P.join(o, P.chained(b))) continue; n++; o.gen = b.gen - 1; o.lit = G.time() + 7; P.burn(o, 3, (b.burnD || 0) * .8); const p = P.mid(b), q = P.mid(o), m = p.clone().lerp(q, .5); m.y += .7; fx.ribbon([p, p.clone().lerp(m, .55), m, m.clone().lerp(q, .5), q], [1, .5, .12], .11, .28); fx.burst(q.x, q.y, q.z, P.C('ember'), 14, { v: 2, up: 2, g: -1, size: .4 }); if (roar <= 0) { roar = .33; A.whoosh(); } G.pulse('burnbite'); if (o.K.hunts || o.K.brave || o.K.body) G.provoke(o); else o.scare(b); break; } }

/* ---------- Second heart: 15% of your health for six seconds without limits. me.beat: how long it still beats ---------- */
export function heart() { if (me.hp < me.max * .2) { G.say(me.pos, 'Too hurt for that', '#ff9a8a', 20, 1.4); return false; } me.hp -= me.max * .15; me.beat = 6; me.hbT = 0; me.spent = false; me.stamina = Math.max(me.stamina, 60); fx.burst(me.pos.x, me.pos.y + .5 * me.size, me.pos.z, [1, .16, .1], 40, { v: 3.5, up: 1.5, size: .26, life: .8 }); fx.ring(me.pos.x, me.pos.z, 2.6 * me.size, [1, .2, .12], .5); A.thump(1); G.shake(.4); return true; }
function beating(dt) { if (!(me.beat > 0)) return; me.beat = Math.max(0, me.beat - dt); me.hbT -= dt; if (me.hbT <= 0) { const k = 1 - me.beat / 6; me.hbT = .72 - .30 * k; me.hbP = 1; me.hurt = Math.max(me.hurt, .55); A.thump(.75); } me.hbP = Math.max(0, (me.hbP || 0) - dt * 2.6); if (rnd() < dt * 20) fx.spark(me.pos.x + rnd(-.5, .5) * me.size, me.pos.y + rnd(.1, .6) * me.size, me.pos.z + rnd(-.5, .5) * me.size, [1, .15, .1], { v: .2, up: .9, size: .2, life: .7 }); }
/* what one bite gives back while it beats, in shares of full health. At most five bites a second count */
export const beat = () => { if (!(me.beat > 0) || G.time() - (me.hbA || 0) < .2) return 0; me.hbA = G.time(); return .035 * P.soft('heart', 2.1, 1); };

/* ---------- Lucky bones: finish a carcass and roll. A six is a power egg. The sixth roll always wins, and there is one egg in 90 seconds at most ---------- */
export function bones(b) { if (!P.lvl('lucky') || me.t < (me.bonesT || 0) || me.dice) return; const win = rnd() < P.soft('lucky', 2.3) / 6 || (me.miss || 0) >= 5, r = () => 1 + (rnd(5) | 0), a = r(); me.miss = win ? 0 : (me.miss || 0) + 1; if (win) me.bonesT = me.t + 90; me.dice = { x: b.x, z: b.z, t: 0, win, n: win ? rnd() > .5 ? [6, a] : [a, 6] : [a, r()], k: 0 }; }
function rolling(dt) { const q = me.dice; if (!q) return; q.t += dt; if (q.t < .7 && (q.k -= dt) < 0) { q.k = .11; A.crack(0); } if (!q.done && q.t >= .8) { q.done = 1; if (q.win) { const w = rnd(100); G.pod(q.x, q.z, w < 70 ? 0 : w < 95 ? 1 : 2); G.pulse('lucky'); A.gong([7, 9, 11], .16); } else A.crack(1); } if (q.t > 1.7) me.dice = null; }

/* a bite has landed. side: one of the other heads */
export function bite(b, d, side) { if (b.frozen > 0 && !b.cracked && (P.lvl('shatter') || FU.has('black'))) crack(b); if (!side && me.cr > 0 && P.lvl('cold')) chillBite(b); }
/* how your own skin glows */
export function paint(body) { const u = body.u.flash.value; if (u.w > 0) return; if (me.beat > 0) u.set(1, .12, .06, .12 + .34 * (me.hbP || 0)); else if (me.cr > 0) u.set(.5, .82, 1, .2 + .06 * sin(G.time() * 3)); }
export function step(dt) { cracks = 0; molt(dt); fires(dt); beating(dt); rolling(dt); if (air.length) flying(dt); waiting(dt); }
/* a new island: the skin, the heart and the dice stay behind */
export function ashore() { for (const q of air) q.b.hy = 0; air.length = 0; if (skin) { skin.on = null; skin.g.visible = false; } me.beat = 0; me.dice = null; }
export function reset() { ashore(); me.fake = null; Object.assign(me, { cold: 0, cr: 0, ct: 0, beat: 0, dice: null, miss: 0, bonesT: 0 }); }
