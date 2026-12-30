// The ship of Sawit Corp. Nobody of them is on the island when you hatch: they come later, over the sea, and you hear the horn first.
// A landing ship with a flat nose runs up a beach, the ramp falls, a digger rolls down and hunters walk out beside it. It stays there as long as they want the island.
// One clock for all of it, H.t. The film only looks at it (first island of a life), on later islands the ship lands while you go on playing. sawit.js decides when.
import * as T from 'three';
import { V, clamp, mix, smooth, rnd, height, wet, near, slope, clear, reach, addSolid, dropSolid } from './island.js';
import { lit } from './engine.js'; import { plate, prof, cyl, zc, xc, tube, M4 } from './armor.js';
import * as MC from './mecha.js'; import * as XC from './digger.js'; import * as CL from './clash.js'; import * as A from './sound.js'; import * as PC from './pace.js';
const { sin, cos, abs, min, max, exp, PI, hypot: hyp, atan2 } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, $ = i => document.getElementById(i);
let G, me, fx, H = null, shipG, rampG, nameT, glow; export const init = g => { G = g; me = g.me; fx = g.fx; };
const FAR = 54, BOW = 12, LEN = 5.8, DECK = .78, TIN = 5.6, TDOWN = 6.0, OUT = 6.75; // how far off it starts, bow and ramp in metres, height of the deck, and when it touches the sand, drops the ramp and unloads

/* ---------- the ship ---------- */
/* colours: 0 black green of the hull, 1 steel, 2 dark, 3 hazard orange, 4 red under water, 5 worn white, 6 glass */
const COL = [[.045, .062, .050], [.17, .17, .17], [.035, .035, .036], [.62, .24, .02], [.22, .035, .022], [.46, .45, .40], [.02, .035, .045]];
function build() {
  if (shipG) return; const l = [], p = (g, m, c) => l.push([g, m || M4(), c]);
  p(prof([[-13, -.62], [10.2, -.62], [11.6, .10], [-13, .10]], 8.3, .06), M4(), 4); p(prof([[-13.05, .02], [11.75, .02], [11.9, .22], [-13.05, .22]], 8.5, .03), M4(), 5);
  p(plate(7.4, .3, 23.6, .03), M4(0, DECK - .15, -.6), 1); for (let i = 0; i < 13; i++) p(plate(6.6, .05, .10, .01), M4(0, DECK + .02, -7.2 + i * 1.45), 2);
  for (const s of [1, -1]) { p(prof([[-13, .15], [11.8, .15], [12.0, 3.1], [9.6, 3.5], [7.8, 2.9], [-5.6, 2.9], [-7.0, 3.6], [-13, 3.8]], .5, .06), M4(s * 3.95, 0, 0), 0); p(prof([[-13.05, 3.72], [-7.0, 3.52], [-5.6, 2.82], [7.8, 2.82], [9.6, 3.42], [12.05, 3.02], [12.05, 3.22], [9.6, 3.62], [7.8, 3.02], [-5.6, 3.02], [-7.0, 3.72], [-13.05, 3.92]], .72, .04), M4(s * 3.95, 0, 0), 1);
    for (let i = 0; i < 12; i++) p(plate(.16, 2.4, .20, .03), M4(s * 4.24, 1.55, -11.8 + i * 1.95), 0); for (let i = 0; i < 5; i++) p(plate(.10, .9, 1.0, .03), M4(s * 4.30, .70, -9 + i * 4.4), 2); /* tyres and plates that take the knocks */
    p(plate(.70, 5.5, 1.0, .05), M4(s * 3.9, 2.9, 11.4), 0); p(plate(.74, .42, 1.04, .03), M4(s * 3.9, 5.3, 11.4), 3); p(plate(.74, .22, 1.04, .03), M4(s * 3.9, 4.7, 11.4), 3); p(xc(.36, .36, .5, 18), M4(s * 3.9, 5.75, 11.4), 1); p(prof([[7.6, 2.8], [11.2, 2.9], [11.2, 5.2]], .3, .03), M4(s * 3.95, 0, 0), 0); for (let i = 0; i < 6; i++) p(cyl(.05, .05, .9, 6), M4(s * 3.9, 4.1, -12.4 + i * 1.0), 1); p(tube([[s * 3.9, 4.5, -12.5], [s * 3.9, 4.5, -7.3]], .04, 6), M4(), 1); }
  /* the house at the back: engine room, bridge, funnel, mast */
  p(plate(7.9, 3.4, 3.6, .08), M4(0, 2.3, -11.1), 0); p(plate(8.1, .25, 3.9, .04), M4(0, 4.05, -11.1), 1); p(plate(5.0, 2.7, 3.0, .10), M4(.9, 5.45, -11.0), 5); p(plate(5.06, .82, 3.06, .02), M4(.9, 6.0, -11.0), 6); for (let i = 0; i < 6; i++) p(plate(.14, .86, 3.12, .02), M4(-1.55 + i * .98, 6.0, -11.0), 5); for (const s of [1, -1]) p(plate(5.12, .86, .14, .02), M4(.9, 6.0, -11 + s * .75), 5);
  p(plate(5.6, .24, 3.6, .05), M4(.9, 6.92, -10.9), 0); p(plate(5.62, .10, .2, .02), M4(.9, 6.86, -9.1), 3); p(cyl(.55, .68, 3.0, 20), M4(-2.7, 5.6, -11.6), 0); p(cyl(.60, .62, .5, 20), M4(-2.7, 6.3, -11.6), 3); p(cyl(.46, .46, .5, 16), M4(-2.7, 7.2, -11.6), 2); p(cyl(.16, .16, 1.6, 10), M4(-2.0, 7.0, -12.0, .15), 2);
  p(cyl(.07, .12, 4.6, 8), M4(1.2, 9.2, -11.4), 1); p(plate(2.2, .10, .10, .02), M4(1.2, 10.2, -11.4), 1); p(plate(1.5, .24, .12, .03), M4(1.2, 8.3, -11.0), 5); p(tube([[1.2, 11.3, -11.4], [0, 7.2, 0], [0, 4.2, 9]], .018, 5), M4(), 2); p(cyl(.42, .10, .2, 14), M4(2.8, 7.5, -10.6), 5);
  for (const [x, y] of [[-1.2, 7.35], [3.0, 7.35]]) p(plate(.62, .44, .34, .04), M4(x, y, -9.5, .25), 2); /* flood lights */
  /* what lies on deck: drums of poison, young palms under a net, a winch */
  for (let i = 0; i < 6; i++) p(cyl(.36, .36, 1.0, 16), M4(-3.0 + (i % 2) * .8, DECK + .5, -8.2 + (i >> 1) * .82), i % 3 ? 3 : 2); p(plate(1.5, 1.3, 2.6, .06), M4(2.7, DECK + .65, -7.4), 1); p(plate(1.56, .16, 2.66, .03), M4(2.7, DECK + .9, -7.4), 3); p(xc(.42, .42, 1.6, 18), M4(0, DECK + .6, -8.9), 1); for (const s of [1, -1]) p(xc(.62, .62, .12, 20), M4(s * .8, DECK + .6, -8.9), 2);
  shipG = MC.weld9(l, COL); l.length = 0;
  /* the ramp: it hangs in two chains and lies on the sand later. Its joint is at z = 0 */
  p(plate(6.9, .22, LEN, .04), M4(0, 0, LEN / 2), 1); for (let i = 0; i < 7; i++) p(plate(6.3, .07, .14, .02), M4(0, .14, .6 + i * .74), 2); for (const s of [1, -1]) { p(plate(.34, .34, LEN, .04), M4(s * 3.4, .06, LEN / 2), 0); for (let i = 0; i < 4; i++) p(plate(.36, .06, .62, .02), M4(s * 3.4, .25, .7 + i * 1.4), 3); } p(plate(6.9, .10, .5, .03), M4(0, .10, LEN - .2, .1), 3);
  p(plate(6.7, .12, LEN - .3, .03), M4(0, -.16, LEN / 2), 0); for (const s of [1, -1]) p(plate(.5, .16, LEN - .5, .03), M4(s * 2.95, -.24, LEN / 2), 1); for (const z of [.35, LEN - .5]) p(plate(6.5, .16, .42, .03), M4(0, -.24, z), 1); for (let i = 0; i < 9; i++) p(plate(.34, .03, .30, .005), M4(-2.72 + i * .68, -.325, LEN - .5, 0, .5), 3);
  rampG = MC.weld9(l, COL);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); if (x) { x.fillStyle = '#d8d2c0'; x.font = '900 132px "Barlow Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.fillText('S A W I T   C O R P', 512, 124); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.globalAlpha = rnd(.15, .8); x.fillRect(rnd(0, 1024), rnd(0, 160), rnd(2, 34), rnd(1, 5)); } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; nameT = lit(new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  glow = new T.MeshBasicMaterial({ color: new T.Color(5, 3.6, 1.9), fog: false });
}
function make() {
  build(); const g = new T.Group(), paint = MC.paint9(), h = new T.Mesh(shipG, paint), ramp = new T.Mesh(rampG, paint); h.castShadow = h.receiveShadow = ramp.castShadow = ramp.receiveShadow = true; ramp.position.set(0, DECK - .18, BOW - .2); g.add(h, ramp);
  for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(11, 1.72), nameT); m.position.set(s * 4.36, 1.75, -1.6); m.rotation.y = s * PI / 2; g.add(m); } const lg = new T.PlaneGeometry(.5, .32); for (const x of [-1.2, 3.0]) { const m = new T.Mesh(lg, glow); m.position.set(x, 7.31, -9.30); m.rotation.x = .25; g.add(m); } const f = new T.Mesh(new T.PlaneGeometry(5.3, 1.5), nameT); f.position.set(0, -.235, LEN * .53); f.rotation.set(PI / 2, 0, 0); f.scale.x = 1; ramp.add(f); g.ramp = ramp; return g;
}
export const warm = () => [make()];

/* ---------- where it lands ---------- */
/* a wide free way in from the open sea, and sand before it that a digger can climb. near you, but not on top of you. l: the places they could dig */
export function lane(l = []) {
  let best = null; for (let i = 0; i < 90; i++) {
    const a = i / 90 * 2 * PI + .013, s = sin(a), c = cos(a); let r = 176; while (r > 20 && height(s * r, c * r) < -.55) r -= 1.5; if (r <= 20 || r >= 175) continue;
    for (const k of [0, .35, -.35]) { const S = sin(a + k), C = cos(a + k), x = s * r, z = c * r; /* here the nose stops */ let bad = 0; const d = hyp(x - me.pos.x, z - me.pos.z); if (d < 26 || d > 150) continue;
      for (let t = 3; t < FAR && bad < 3; t += 3) for (const w of [-4.5, 0, 4.5]) { const u = x + S * t + C * w, v = z + C * t - S * w; if (height(u, v) > (t < 7 ? .1 : -.5)) bad += 1; else if (t > 4) for (const o of near(u, v)) if (hyp(o.x - u, o.z - v) < o.r + 1.6) bad += 1; }
      for (let t = LEN - 1; t < 24 && bad < 3; t += 2) { const u = x - S * t, v = z - C * t, h = height(u, v); if (h < .05 && t > LEN || h > 1 + t * .34 || slope(u, v) > .62) bad += .7; if (!clear(u, v, 1.7)) bad += .5; } if (bad >= 3) continue;
      const e = [x - S * 24, z - C * 24], q = l.reduce((m, p) => min(m, abs(hyp(p.x - e[0], p.z - e[1]) - 34)), 60), v = -bad - abs(d - 62) * .02 - q * .02 - abs(k); if (!reach(...e)) continue; if (!best || v > best.v) best = { v, x, z, a: a + k }; }
  } return best;
}

/* ---------- it comes ---------- */
const at = (f, l = 0) => { const s = sin(H.a), c = cos(H.a); return [H.x - s * f + c * l, H.z - c * f - s * l]; }, gnd = (x, z) => max(0, height(x, z)), P = (f, l, h) => { const q = at(f, l); return V(q[0], gnd(...q) + h, q[1]); }; /* f metres inland from where the nose stops, l to the side */
/* done(): the ramp is down and they are out */
export function come(l, o = {}) {
  const q = l || lane(); if (!q) return 0; clearAll(); build(); H = { x: q.x, z: q.z, a: q.a, t: o.t || 0, d: FAR, v: 0, g: make(), men: [], rp: 1.30, pit: 0, done: o.done, sm: 0, film: 0 }; G.E.scene.add(H.g); place(0); return 1;
}
/* half a minute before it lands you can see it: a dark ship under black smoke, far out, and it comes closer. Swim out to it or run, both is fine */
export function sail(q) { clearAll(); build(); H = { x: q.x, z: q.z, a: q.a, t: 0, d: FAR + 92, v: 3, g: make(), men: [], rp: 1.30, pit: 0, far: 1 }; G.E.scene.add(H.g); place(0); }
/* it already lies there: a game that goes on */
export function lies(q) { clearAll(); build(); H = { x: q.x, z: q.z, a: q.a, t: 99, d: 0, v: 0, g: make(), men: [], rp: 0, pit: 0, end: 1 }; H.rp = low(); G.E.scene.add(H.g); hard(); place(0); }
const low = () => { const y = DECK - .18, [x, z] = at(LEN - .6); return -Math.asin(clamp((y + .35 - gnd(x, z)) / LEN, -.3, .5)); }, hard = () => { if (H.so) return; H.so = []; for (let t = -1; t < 26; t += 3) for (const w of [-3, 3]) { const [x, z] = at(-t, w); H.so.push(addSolid(x, z, 1.7, 'rock')); } };
function place(dt) { const T9 = G.time(), sw = H.d > .5 ? 1 : .12, y = .05 * sin(T9 * .9) * sw + (H.end || H.t > TIN ? .10 : 0), [x, z] = at(-H.d - BOW); H.pit = mix(H.pit, (H.t > TIN ? -.022 : .012 * clamp(H.v / 8)) + .010 * sin(T9 * .8) * sw, 1 - exp(-4 * dt)); H.g.position.set(x, y, z); H.g.rotation.set(H.pit, H.a + PI, .012 * sin(T9 * .7 + 1) * sw, 'YXZ'); H.g.ramp.rotation.x = -H.rp; H.g.visible = hyp(x - me.pos.x, z - me.pos.z) < 260; }
const loud = () => clamp(1.35 - hyp(H.x - me.pos.x, H.z - me.pos.z) / 130, H.film ? .75 : 0, 1);
export const horn = (v = 1) => A.real('ship_horn', v, () => { A.voice(78, 74, 2.6, .55 * v, 420, { type: 'sawtooth', rough: 4, depth: .12 }); A.voice(117, 111, 2.6, .34 * v, 520, { type: 'sawtooth' }); A.voice(39, 37, 2.9, .4 * v, 160); });
const deck = b => { const p = b.body.g.position, dx = p.x - H.x, dz = p.z - H.z, f = H.d - (dx * sin(H.a) + dz * cos(H.a)); /* on deck, on the ramp, on the sand */ const top = f < -.2 ? DECK : f < LEN ? mix(DECK, gnd(...at(LEN)), f / LEN) + .12 : 0; if (top > p.y) p.y = top; if (b.K.dig && f > -.8 && f < LEN + 1) b.body.g.rotation.x += .5 * smooth(-.8, 1.2, f) * smooth(LEN + 1, LEN - 1.4, f) * max(.12, DECK - gnd(...at(LEN))) / LEN; };
function crew() {
  if (H.crew) return; H.crew = 1; const [x, z] = at(-6.2), b = XC.make(x, z, 0, 12, .95); H.dig = b; b.tag = 0; b.yaw = H.a + PI; b.f9 = -6.2; b.step = dt => { if (b.dead) { delete b.step; return; } [b.x, b.z] = at(b.f9 - H.d); b.yaw = H.a + PI; b.vy = max(DECK, height(b.x, b.z)) - .3; XC.pose(b, dt, G.time()); deck(b); };
  for (const [l, f, w] of [[-2.7, -3.6, 0], [2.7, -4.4, .5], [-2.6, -6.6, 1.0], [2.6, -7.6, 1.4]]) { const [x, z] = at(f, l), m = G.hire('rifle', x, z, { x, z, t: 0, camp: null }); if (!m) continue; m.tag = 0; m.see = 0; m.f9 = f; m.l9 = l; m.w9 = w; m.g9 = 0; m.yaw = H.a + PI; m.step = dt => { if (m.dead) { delete m.step; return; } [m.x, m.z] = at(m.f9 - H.d, m.l9); m.speed = m.g9; m.yaw = H.a + PI + (m.o9 || 0); m.pose(dt, 20, m.g9 > 3 ? 1 : 0); deck(m); }; H.men.push(m); }
}
/* what happened while you were not looking is over at once */
function finish() { if (!H || H.end) return; H.end = 1; H.t = 99; H.d = 0; H.v = 0; H.rp = low(); hard(); for (const b of [H.dig, ...H.men]) if (b && b.state !== 'gone') { delete b.step; b.drop(); } H.men = []; H.dig = null; const f = H.done; H.done = null; f?.(); }
export function world(dt) {
  if (!H) return; if (H.out) { gone(dt); return; } if (H.far) { H.t += dt; H.d = max(FAR, H.d - 3 * dt); stack(.75, dt, 17, 4); if (rnd() < dt * 5) { const q = at(-H.d, rnd(-4, 4)); G.puff(q[0], q[1], 1, { size: 2.2, s: .5, v: .8, y: .1, c: [.74, .80, .82] }); } place(dt); return; } if (H.end) { if ((H.sm += dt) > .1 && hyp(H.x - me.pos.x, H.z - me.pos.z) < 120) { H.sm = 0; stack(.35, .1); } place(dt); return; }
  if (!G.playing() && !R) return; H.t += dt; const t = H.t, on = n => t >= n && t - dt < n; if (!H.crew && (H.d < 40 || R)) crew();
  /* full speed first, then the engines go back and it slides onto the sand */ const u = clamp(t / TIN), was = H.d; H.d = FAR * (1 - u) ** 1.55; H.v = dt > 0 ? (was - H.d) / dt : 0; if (t < TIN && rnd() < dt * 1.2) A.engine(.35 * loud());
  if (t < TIN) { const [x, z] = at(-H.d), s = sin(H.a), c = cos(H.a); const k = clamp(H.v / 9), W = [.74, .80, .82]; for (const w of [1, -1]) if (rnd() < dt * 34 * (.3 + k)) { const b = rnd(-.6, 1.2), g = (3.9 + b * .4) * w; G.puff(x + s * b + c * g, z + c * b - s * g, 1, { size: 1.5 + 1.8 * k, s: .5, v: 1.2 + 2 * k, y: .12, c: W }); const e = rnd(2, 24), h = (4.6 + e * .10) * w; G.puff(x + s * e + c * h, z + c * e - s * h, 1, { size: 1.6, s: .4, v: .5, y: .05, c: W }); } }
  stack(1, dt); if (on(TIN)) { A.real('ship_ground', loud(), () => { A.boom(.55 * loud()); A.play('dig', loud(), .6); }); A.splash(.8 * loud()); G.shake(.35 * loud()); for (let i = 0; i < 8; i++) { const q = at(rnd(-1, 2), rnd(-4, 4)); G.puff(q[0], q[1], 3, { size: 2.2, v: 2 }); } }
  if (t > TDOWN) { const k = low(); H.rv = (H.rv || 0) + dt * 3.4; H.rp = max(k, H.rp - H.rv * dt); if (H.rp <= k && !H.hit) { H.hit = 1; A.real('ship_ramp', loud(), () => { A.clang?.(1.2 * loud()); A.thump(1.2 * loud()); A.boom(.4 * loud()); }); G.shake(.6 * loud()); for (let i = 0; i < 16; i++) { const q = at(LEN + rnd(-1, .6), rnd(-4, 4)); G.puff(q[0], q[1], 3, { size: 2.4, v: 2.6 }); } } }
  if (H.dig && t > OUT) { const b = H.dig, v = 5.4 * smooth(OUT, OUT + .7, t); b.f9 += v * dt; b.run9 = v; b.o9.cy = 0; if (on(OUT)) A.engine(loud()); if (b.f9 > LEN - 1 && rnd() < dt * 26) { const q = at(b.f9 - 1.2, rnd(-1.2, 1.2)); G.puff(q[0], q[1], 2, { size: 1.3 }); } }
  for (const m of H.men) { const w = t - OUT + .4 - m.w9; if (w < 0) continue; m.g9 = 4.4 * smooth(0, .4, w); m.f9 += m.g9 * dt; if (m.f9 > LEN) { const s = Math.sign(m.l9); m.o9 = -s * .45 * smooth(LEN, LEN + 3, m.f9); m.l9 += s * dt * 2.1 * smooth(LEN, LEN + 3, m.f9); } }
  place(dt); if (t > 13 && !R) finish();
}
/* the contract is over: the ramp comes up and it goes back out */
export function leave() { if (!H || H.out) return; finish(); H.out = 1; H.t = 0; horn(.7); for (const o of H.so || []) dropSolid(o); H.so = []; }
function gone(dt) { H.t += dt; H.rp = min(1.30, H.rp + dt * .5); if (H.rp >= 1.3) { H.v = min(5, (H.v || 0) + dt * .7); H.d += H.v * dt; } stack(1, dt); place(dt); if (H.d > 170) clearAll(); }
/* its funnel smokes. You see it over the trees */
function stack(k, dt, s = 2.6, l = 1) { const p = v9.set(-2.7, 7.6, -11.6); H.g.localToWorld(p); CL.smoke(p, k * 1.5, dt, s, l); } const v9 = V();

/* ---------- the film ---------- */
let R = null; const FIGHT = /^(Space|Key[^P]|Arrow|Shift|Control|Digit|Tab)/, open = (x, z) => height(x, z) > .3 && clear(x, z, .5);
/* where the lens stands for you: before your nose, on the side that is free */
function face() { const S = me.size, w = atan2(H.x - me.pos.x, H.z - me.pos.z); let b = null; for (const o of [.7, -.7, .4, -.4, 1.1, -1.1]) { const r = 1.5 + 1.7 * S, x = me.pos.x + sin(w + o) * r, z = me.pos.z + cos(w + o) * r, bad = abs(o) * .3 + (open(x, z) ? 0 : 1) + max(0, height(x, z) - me.pos.y - .3 * S); if (!b || bad < b.bad) b = { bad, x, z, w }; } return b; }
/* beside the ramp: where nothing stands before the lens */
const side = (f, l) => { let b = null; for (const s of [1, -1]) for (const k of [1, .8, 1.25]) for (const g of [0, 2, -2]) { const q = at(f + g, s * l * k); let bad = abs(k - 1) + abs(g) * .1 + (clear(...q, .6) ? 0 : 2); for (let i = 1; i < 5; i++) if (!clear(...at((f + g) * (1 - i / 5) + LEN * i / 5, s * l * k * (1 - i / 5)), .8)) bad += .6; if (!b || bad < b.bad) b = { bad, f: f + g, l: s * l * k }; } return b; };
function shots(first) {
  const S = me.size, fc = face(), a = side(13, 7.5), c = side(LEN + 6.5, 4.4), see = V(H.x, 6, H.z), y0 = me.yaw, L = [];
  if (first) L.push({ d: 2.3, on: () => horn(1), go: u => { me.yaw = y0 + turn(y0, fc.w) * smooth(.35, 1.5, u); }, cam: (u, k) => ({ p: V(fc.x, max(height(fc.x, fc.z) + .3, me.pos.y + (.55 + .15 * k) * S + .15), fc.z), look: V(me.pos.x, me.pos.y + .62 * S, me.pos.z), fov: 40 - 3 * k, k: 4, aim: V(me.pos.x, me.pos.y + .5 * S, me.pos.z), r: S }) });
  L.push({ d: first ? 3.5 : 1.9, on() { if (!first) horn(.8); $('filmt').textContent = 'Sawit Corp'; $('films').innerHTML = '<p>They have found your island</p>'; }, go() { }, cam(u, k) { const q = at(5 - 1.5 * k, a.l * 1.05); return { p: V(q[0], max(.9, gnd(...q) + .8) + .4 * k, q[1]), look: V(...(([x, z]) => [x, mix(3.0, 3.4, k), z])(at(-H.d - 5))), fov: mix(34, 46, k), k: 5, aim: V(H.g.position.x, 4, H.g.position.z), r: 9 }; } });
  if (first) L.push({ d: 1.55, on() { $('filmt').textContent = ''; $('films').innerHTML = ''; }, go() { }, cam(u, k) { return { p: P(LEN + 4.6 + .5 * k, 2.6 * Math.sign(a.l), .42), look: P(0, .3 * Math.sign(a.l), 3.1 - 1.5 * smooth(.35, .8, k)), fov: 60, k: 6, aim: P(3, 0, 2), r: 5 }; } });
  L.push({ d: first ? 3.3 : 2.9, on() { $('filmt').textContent = ''; $('films').innerHTML = ''; }, go() { }, cam(u, k) { const f = max(3, (H.dig?.f9 ?? 0)); return { p: P(c.f + 2.2 * k, c.l, .85), look: P(f - 1, 0, 1.7), fov: 48, k: 4, aim: P(f, 0, 1.4), r: 4 }; } }); void see; return L;
}
/* w: how long it has waited for you already. Somebody who never stops fighting still gets to see it */
const calm = (w = 0) => G.playing() && !G.filming() && (w > 40 ? me.sinceHit > .8 : !PC.fight(w > 14 ? 9 : 24)) && !(me.air > 0) && !me.leap && !(me.dash > 0) && !(me.netT > 0) && !me.held && !(me.stun > 0) && !(me.bite > 0);
/* give back 1 when it runs. It waits for a quiet moment */
export function play(l, done, w) {
  /* you know it already: the short cut, five seconds */ const first = !G.saved.d.films?.ship; if (R || !calm(w)) return 0; if (!come(l, { done, t: first ? 0 : 4.2 })) return 0; crew(); const b = H.dig; if (!G.reel(b, 40, '', '')) { finish(); return 1; } H.film = 1; R = { b, i: 0, u: 0, t: 0, lock: [me.pos.x, me.pos.z], S: shots(first) }; b.see9 = V(H.x, 4, H.z); b.lock9 = [...R.lock]; b.reel = { film, skip, end, act: 1 }; R.S[0].on(); return 1;
}
const film = () => { const s = R.S[R.i], f = s.cam(R.u, clamp(R.u / s.d)); f.s = s; f.end = R.over; return f; };
const skip = (c, k = 'Space') => { if (!R || R.t < 1 || R.t < 2.5 && FIGHT.test(k)) return false; R.over = 1; return true; };
export function step(dt) {
  if (!R) return; if (!G.filming() || !H) { end(); return; } me.stun = max(me.stun, .12); me.vx = me.vz = 0; if (R.over) return; R.t += dt; const s = R.S[R.i]; R.u += dt; s.go(R.u, dt); if (R.u >= s.d) { if (R.i + 1 < R.S.length) { R.i++; R.u = 0; R.S[R.i].on(); } else R.over = 1; }
}
function end() { if (!R) return; const b = R.b; R = null; me.inv = min(me.inv, 1.5); b.reel = null; const D = G.saved.d; if (!D.films?.ship) { (D.films ||= {}).ship = 1; G.saved.save(); } finish(); }
export const on = () => !!R, here = () => H, busy = () => !!H && !H.end && !H.far;
export function clearAll() { if (R) { R.b.reel = null; R = null; } if (!H) return; for (const o of H.so || []) dropSolid(o); for (const b of [H.dig, ...H.men]) if (b && b.state !== 'gone') { delete b.step; b.drop(); } G.E.scene.remove(H.g); H = null; }
