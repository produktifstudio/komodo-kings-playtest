// The lea: one wide field of tall silver grass on every island where Giling sleeps. It is part of the island, there from your first step to the last (island.js, LEA), and you can hide in it. Here: where it lies, and what weight does to it. It is pressed flat where something heavy goes and stands up again slowly.
// Also the ink that shoots in from the edges of the picture when a blow is about to land, and the print of two colours when you hit back
import * as T from 'three';
import { U } from './engine.js'; import { height, slope, wet, clamp, mix, rnd, LEA, START } from './island.js';
const { max, min, exp, floor, ceil, hypot: hyp, sin, cos } = Math, N = 192, WIDE = 96; // dots, and metres they stand for
let G, E, fx, me, data, tex, F = null, ink = { a: 0, to: 0, r: 0, n: 0 };
export const init = g => { G = g; E = g.E; fx = g.fx; me = g.me; if (!tex) { data = new Uint8Array(N * N * 4); blank(); tex = new T.DataTexture(data, N, N, T.RGBAFormat, T.UnsignedByteType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; } U.trm.value = tex; };
const blank = () => { for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = 128; data[i + 2] = data[i + 3] = 0; } };
/* the best place for the lea on this island: dry, flat, not at your feet when you land and not at the edge. Always the same place on the same island */
export const spot = () => { let best = null; for (const R of [46, 36, 26]) { for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 125 * Math.sqrt((i + .5) / 90), x = sin(a) * r, z = cos(a) * r, d = hyp(x - START.x, z - START.z); if (d < R + 4) continue; let ok = 0; for (let k = 0; k < 60; k++) { const w = k * 2.39996, q = R * Math.sqrt(k / 60), X = x + sin(w) * q, Z = z + cos(w) * q; ok += height(X, Z) > 2 && slope(X, Z) < .5 && wet(X, Z) < -.6 ? 1 : 0; } const v = ok / 60 - .0012 * d; if (ok > (R > 30 ? 48 : 42) && (!best || v > best.v)) best = { x, z, r: R, v }; } if (best) break; } return best; };
let want = 0; const flat = () => { if (F) return; U.fld.value.set(LEA.x, LEA.z, LEA.r || -1, LEA.r ? 1 : 0); };
/* called on every step: does an island like this need the lea? Then it lies there before the first picture */
export function tend(on) { if (!on) { if (LEA.r) { LEA.set(0, 0, 0); flat(); } want = 0; return; } if (LEA.r || want === LEA.n) return; want = LEA.n; const q = lea9 || spot(); if (q) LEA.set(q.x, q.z, q.r); flat(); }
let lea9 = null; export const film = { at(x, z, r) { lea9 = { x, z, r }; LEA.set(x, z, r); flat(); } }; // for films: where it lies
/* how many metres you stand inside the lea. No lea on this island: 99 */
export const inside = () => LEA.r ? LEA.r - hyp(me.pos.x - LEA.x, me.pos.z - LEA.z) : 99, lies = () => LEA.r ? LEA : null;
/* from now on weight counts: on the whole lea, or, on an island without one, on R metres round x, z */
export function mark(x, z, R) { blank(); tex.needsUpdate = true; const l = LEA.r && hyp(x - LEA.x, z - LEA.z) < LEA.r + 10; F = l ? { x: LEA.x, z: LEA.z, R: LEA.r, lea: 1 } : { x, z, R, lea: 0 }; F.k = F.to = 1; F.t = 0; }
export const here = (x, z) => !!F && F.to > 0 && hyp(x - F.x, z - F.z) < F.R - 1.5;
export const fade = () => { if (F) F.to = 0; };
/* weight on the grass: r metres wide, it falls towards dx, dz. */
export function press(x, z, r, dx, dz, k = 1) {
  if (!F || !F.to) return; const c = (x - F.x) / WIDE * N + N / 2, d = (z - F.z) / WIDE * N + N / 2, q = r / WIDE * N + .7, l = hyp(dx, dz) || 1; for (let j = max(0, floor(d - q)); j <= min(N - 1, ceil(d + q)); j++) for (let i = max(0, floor(c - q)); i <= min(N - 1, ceil(c + q)); i++) { const e = hyp(i + .5 - c, j + .5 - d) / q; if (e > 1) continue; const w = min(1, 1.5 * (1 - e * e)) * k, o = (j * N + i) * 4, sx = (i + .5 - c) / q * .55, sz = (j + .5 - d) / q * .55, a = clamp(w * 1.2); data[o] = mix(data[o], 128 + 120 * clamp(dx / l * .8 + sx, -1, 1), a); data[o + 1] = mix(data[o + 1], 128 + 120 * clamp(dz / l * .8 + sz, -1, 1), a); data[o + 2] = max(data[o + 2], 255 * w); } F.dirty = 1;
}
/* blades and seeds that fly up where it is torn */
export function chaff(x, z, n, vx = 0, vz = 0, up = 3) { if (!here(x, z)) return; for (let i = 0; i < n; i++) { const a = rnd(6.28), r = rnd(1.4), X = x + sin(a) * r, Z = z + cos(a) * r; fx.spark(X, height(X, Z) + rnd(.2, 1.1), Z, i % 3 ? [.86, .70, .36] : [.98, .93, .78], { v: 1.1, dx: vx * rnd(.2, .7) + sin(a) * 1.4, dz: vz * rnd(.2, .7) + cos(a) * 1.4, up: rnd(.4, 1) * up, g: 3.2, size: rnd(.07, .20), life: rnd(.8, 1.9), k: .9 }); } }

/* ---- ink ---- */
/* k: how near the blow is, 0 to 1. Called on every step while the danger lasts */
export const danger = k => { ink.to = max(ink.to, k); }, wound = () => { ink.r = 1; };
/* two pictures in two colours */
export const print = (n = .10) => { ink.n = n; };
/* how fast time runs while the danger is near, 1 = as always. play.js reads it */
export const time = { k: 1 }, on = () => !!(F && F.to);
export function step(dt, real = dt) {
  ink.a += (ink.to - ink.a) * (1 - exp(-real * (ink.to > ink.a ? 16 : 9))); if (ink.a < .004) ink.a = 0; ink.to = 0; ink.r = max(0, ink.r - real * 2.4); const p = ink.n > .05 ? 1 : ink.n > 0 ? 2 : 0; ink.n = max(0, ink.n - real); time.k = min(1, time.k + real * 5); if (document.body.classList.contains('steady')) E.fx.ink = null; else if (ink.a || ink.r || p) { const v = E.fx.ink ||= [0, 0, 0, 0]; v[0] = ink.a; v[1] = ink.r; v[2] = p; v[3] = U.time.value; } else E.fx.ink = null;
  if (!F) return; F.t += dt; if (!F.to) F.k -= dt / (F.lea ? 28 : 5); if (F.k <= 0) { clear(); return; } U.fld.value.set(F.x, F.z, F.lea ? F.R : -20, F.lea ? 1 : F.k);
  if (rnd() < dt * 9) { const a = rnd(6.28), r = rnd(3, 16), x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (here(x, z)) fx.spark(x, height(x, z) + 1.1, z, [1, .94, .76], { v: .3, dx: .9, dz: .7, up: .35, g: -.05, size: rnd(.05, .11), life: 3, k: 1 }); }
  /* it stands up again: a quarter of the picture at a time */
  F.n = ((F.n ?? -1) + 1) % 24; if (F.n % 6 === 0) { const q = F.n / 6, o0 = q * N * N, o1 = (q + 1) * N * N, v = dt * 24 * 255 / 26; for (let o = o0; o < o1; o += 4) { if (data[o + 2]) data[o + 2] = max(0, data[o + 2] - v - rnd()); } F.dirty = 1; } if (F.dirty) { F.dirty = 0; tex.needsUpdate = true; }
}
export function clear() { F = null; flat(); ink.a = ink.r = ink.n = ink.to = 0; time.k = 1; if (E) E.fx.ink = null; }
