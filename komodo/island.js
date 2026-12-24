// The island: its shape, ground, cliffs, plants, grass and water.
import * as T from 'three';
import { U, SKY, SUN, lit, groundOf } from './engine.js';
import * as Kit from './kit.js';
import { BIOMES, biomes } from './biomes.js';
import * as LN from './lens.js';
import * as SH from './shore.js';
import { streams, pour, LAVA, CRACK } from './flow.js'; import { UNDO, POOL } from './night.js';
import { palm, palmMat, SORTS } from './palms.js';
export { BIOMES };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let seed = 11, loose = 0; export const seeded = (n, f) => { const a = seed, b = loose; seed = Math.max(1, n % 2147483646); loose = 0; try { return f(); } finally { seed = a; loose = b; } }, rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = loose ? Math.random() : seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1 + 9, y * 2.1) * .25 + noise(x * 4.3, y * 4.3 + 5) * .125 + noise(x * 8.7, y * 8.7) * .0625, ridge = (x, y) => { let s = 0, a = .55; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(noise(x, y) * 2 - 1)); x = x * 2.05 + 7; y = y * 2.05 + 3; a *= .5; } return s; };

export const SIZE = 360, N = 360, POND = { x: 16, z: -4, r: 10.5, y: 3.05 }, START = { x: 8, z: 98 };
export const LAND = { id: 'savanna', seed: 11, b: BIOMES.savanna, crater: null }; // the island you are on
const G = new Float32Array((N + 1) ** 2), line = q => new T.CatmullRomCurve3(q.map(p => V(p[0], 0, p[1]))).getPoints(40), pol = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
let trails = [], boxT = [], S = null; const trail = (x, z) => { let d = 9801; trails.forEach((t, i) => { const b = boxT[i], ex = Math.max(b[0] - x, 0, x - b[1]), ez = Math.max(b[2] - z, 0, z - b[3]); if (ex * ex + ez * ez >= d) return; for (const p of t) { const a = p.x - x, c = p.z - z, q = a * a + c * c; if (q < d) d = q; } }); return Math.sqrt(d); };
/* the plan of an island. The first one is drawn by hand, all others come from a number.
   peaks: x, z, width, squash, height, extra on the ridges, ridge size, sharpness, and where in the noise */
const FIRST = { sx: .94, sz: 1, r: 121, amp: 46, ox: 0, oz: 0, hill: 8, bays: [], step: 0, crater: null, peaks: [[-52, -50, 900, 1.25, 9, 36, .034, 1.35, 2, 0], [66, 40, 420, .7, 8, 6, .06, 1, 0, 4]], pond: { x: 16, z: -4, r: 10.5, y: 3.05 }, start: [8, 98],
  trails: [[[8, 104], [12, 70], [4, 40], [14, 12]], [[16, -14], [30, -40], [22, -78], [34, -112]], [[27, -4], [60, 4], [88, 22], [112, 20]], [[6, 0], [-22, 10], [-58, 26], [-104, 34]], [[-22, 10], [-34, -14], [-44, -30]]],
  // x, z, which way the face looks (0 = south, +z), size, how deep it sits
  cliffs: [['cliffC', -30, -22, .55, 1.05, 1.2], ['cliffB', -62, -18, -.15, 1.35, 1.5], ['cliffA', -20, -46, 1.45, 1.45, 1.6], ['cliffD', -44, -30, .3, 1.35, 2.2], ['cliffC', -66, -84, 3.0, 1.15, 1.5], ['cliffB', -90, -48, -1.7, 1.4, 1.5], ['cliffD', -34, -72, 2.3, 1.5, 2], ['cliffB', 56, 58, .5, 1.05, 1.2], ['cliffA', 78, 28, 1.3, 1.0, 1.1], ['cliffD', 52, 32, -1.4, .95, 1.4], ['cliffC', 70, -92, 2.2, .85, 1.3], ['cliffB', -100, 62, -.9, 1.1, 1.2], ['cliffA', -86, 78, -.3, .9, 1]] };
function design(id) {
  const a = rnd(6.283), peak = (q, r, w, b, h) => [...pol(q, r), w, rnd(.75, 1.3), b, h, .034, 1.35, rnd(90), rnd(90)], back = a + Math.PI, side = rnd() < .5 ? 1 : -1, P = { sx: rnd(.88, 1.06), sz: rnd(.88, 1.06), r: rnd(118, 126), amp: rnd(34, 60), ox: rnd(400), oz: rnd(400), hill: rnd(6, 10), bays: [], step: 0, crater: null, cliffs: null };
  P.peaks = [peak(back + rnd(-.7, .7), rnd(48, 70), rnd(700, 1100), 9, rnd(28, 38)), [...pol(a + side * rnd(1.2, 1.9), rnd(62, 80)), rnd(320, 480), rnd(.7, 1.2), 8, 6, .06, 1, rnd(90), rnd(90)]]; let pond = pol(rnd(6.283), rnd(4, 24)), pr = rnd(9.5, 12);
  if (id === 'mesa') { P.step = rnd(5, 6.5); P.hill = rnd(15, 19); P.peaks.push(peak(a + rnd(-1, 1) - side * 1.5, rnd(55, 75), 520, 7, 16)); pr = 8.5; }
  if (id === 'ember') { const c = pol(back + rnd(-.4, .4), rnd(24, 34)); P.peaks = [[...c, 1500, 1, 24, 20, .034, 1.2, rnd(90), rnd(90)], P.peaks[1]]; P.crater = { x: c[0], z: c[1], r: 12, y: 20 }; pond = pol(a + side * rnd(.9, 1.3), rnd(58, 70)); pr = 9; }
  if (id === 'frost') { const q = back + rnd(-.3, .3); P.peaks = [peak(q, 66, 620, 9, 34), peak(q + .75, 74, 460, 7, 28), peak(q - .75, 74, 460, 7, 30)]; pr = rnd(12, 15); }
  if (id === 'jungle') pr = rnd(12, 15);
  if (id === 'coral') { P.hill = 3.2; P.r = rnd(124, 130); P.amp = rnd(20, 30); P.sx = rnd(.92, 1.02); P.sz = rnd(.92, 1.02); const c = pol(back, rnd(6, 18)); P.bays.push([...c, rnd(40, 48)]); P.peaks = [[...pol(back + rnd(-.5, .5), 92), 260, 1, 7, 8, .06, 1, rnd(90), rnd(90)], [...pol(a + side * 1.6, 88), 200, 1, 5, 5, .06, 1, rnd(90), rnd(90)]]; pond = pol(a - side * rnd(.9, 1.3), 88); pr = 7; }
  else for (let i = rnd(3) | 0; i > 0; i--) P.bays.push([...pol(a + side * rnd(.7, 1.1) * (i > 1 ? -1 : 1) + (i > 1 ? 1.2 : 0), rnd(118, 132)), rnd(24, 38)]);
  S = P; let y = raw(...pond); P.pond = { x: pond[0], z: pond[1], r: pr, y: clamp(y - 2.4, 1.7, 5.5) };
  let best = 99; for (let i = 0; i < 24; i++) { const q = a + (i - 12) * .035; for (let r = 150; r > 40; r -= 2) { const [x, z] = pol(q, r); if (raw(x, z) < 1) continue; const [X, Z] = pol(q, r - 15), s = Math.abs(raw(X, Z) - raw(x, z)) / 15 + Math.abs(i - 12) * .004 + (raw(X, Z) < 1.6 ? 9 : 0); if (s < best) { best = s; P.start = [X, Z]; P.sea = pol(q, r + 2); } break; } } if (!P.start) return null;
  const mid = (p, q, t, w) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = rnd(-w, w); return [mix(p[0], q[0], t) - (q[1] - p[1]) * k, mix(p[1], q[1], t) + (q[0] - p[0]) * k]; }, edge = q => { const d = Math.atan2(q[1] - pond[1], q[0] - pond[0]); return [pond[0] + Math.cos(d) * (pr + 3), pond[1] + Math.sin(d) * (pr + 3)]; }, path = (p, q) => [p, mid(p, q, .33, .16), mid(p, q, .67, .16), q];
  P.trails = [path(P.sea, edge(P.start))]; if (id === 'coral') { const c = P.bays[0], q0 = Math.atan2(P.start[1] - c[1], P.start[0] - c[0]), ring = f => [...Array(6)].map((_, i) => { const g = q0 + f * i * .52, r = c[2] + 24 + rnd(-6, 6); return [c[0] + Math.cos(g) * r, c[1] + Math.sin(g) * r]; }); P.trails = [ring(1), ring(-1)]; } else for (const q of [a + 1.6, a + 3.14, a - 1.6]) { const e = pol(q + rnd(-.4, .4), rnd(92, 108)); P.trails.push(path(edge(e), e)); }
  return P;
}
const raw = (x, z) => {
  const r = Math.hypot(x * S.sx, z * S.sz), a = Math.atan2(z, x), edge = S.r + S.amp * (noise(Math.cos(a) * 1.5 + 5 + S.ox, Math.sin(a) * 1.5 + 5 + S.oz) - .5) + 13 * (noise(Math.cos(a) * 5 + 9 + S.ox, Math.sin(a) * 5 + S.oz) - .5); let d = edge - r;
  for (const b of S.bays) d = Math.min(d, Math.hypot(x - b[0], z - b[1]) - b[2] + 9 * (noise(x * .05 + S.ox, z * .05) - .5));
  if (d < 0) return Math.max(-9, d * .13);
  let h = Math.min(d * .075, 1.25) + smooth(10, 60, d) * (2.0 + S.hill * fbm(x * .017 + 3 + S.ox, z * .017 + 8 + S.oz)), m = 0;
  for (const p of S.peaks) { const px = x - p[0], pz = z - p[1], e = Math.exp(-(px * px + pz * pz * p[3]) / p[2]); if (e > 1e-5) m += e * (p[4] + p[5] * ridge(x * p[6] + p[8], z * p[6] + p[9]) ** p[7]); } h += S === FIRST ? m : m * smooth(4, 34, d);
  if (S.step && h > 3.4) { const q = (h - 3.4) / S.step, f = q - Math.floor(q); h = mix(h, 3.4 + (Math.floor(q) + smooth(.30, .72, f + (noise(x * .11, z * .11) - .5) * .22)) * S.step, .88); }
  h += smooth(6, 24, d) * (.7 * (noise(x * .22, z * .22) - .5) + .25 * (noise(x * .8, z * .8) - .5));
  if (S.crater) { const c = S.crater, q = Math.hypot(x - c.x, z - c.z) + 3 * (noise(x * .3, z * .3) - .5); h = mix(Math.min(h, c.y), h, smooth(c.r * .7, c.r * 1.25, q)); }
  if (!S.pond) return h; const O = S.pond, p = Math.hypot(x - O.x, z - O.z) + 2.4 * (noise(x * .3 + 2, z * .3) - .5); return mix(O.y - 1.5 + 1.5 * smooth(2, O.r, p) + .22 * Math.max(0, p - O.r), h, smooth(O.r + 1, O.r + 15, p));
};
/* which places you can walk to from the beach, on a 4 m grid. An island where too much is cut off is thrown away */
const WN = 90; let walk = new Uint8Array(WN * WN); const cellW = (x, z) => Math.round(z / 4 + WN / 2) * WN + Math.round(x / 4 + WN / 2);
export const reach = (x, z) => walk[cellW(x, z)] === 2;
const sound = () => { const q = [cellW(START.x, START.z)]; let land = 0, got = 0; for (let i = 0; i < WN * WN; i++) { const x = (i % WN - WN / 2) * 4, z = ((i / WN | 0) - WN / 2) * 4; walk[i] = height(x, z) > .2 && slope(x, z) < 1 ? 1 : 0; land += walk[i]; } if (!walk[q[0]]) return false; walk[q[0]] = 2; while (q.length) { const i = q.pop(); got++; for (const j of [i - 1, i + 1, i - WN, i + WN]) if (walk[j] === 1) { walk[j] = 2; q.push(j); } } return got > land * .93 && land > 2000; };
const S9 = () => S;
function survey(id, n) { // works out the ground. Same id and number, same island
  LAND.id = id; LAND.b = BIOMES[id]; LAND.seed = n; let tries = 0; seed = n;
  for (; ;) {
    S = id === 'savanna' && n === 11 ? FIRST : design(id); if (!S) continue; trails = S.trails.map(line); boxT = trails.map(t => [Math.min(...t.map(p => p.x)), Math.max(...t.map(p => p.x)), Math.min(...t.map(p => p.z)), Math.max(...t.map(p => p.z))]);
    Object.assign(POND, S.pond); START.x = S.start[0]; START.z = S.start[1]; LAND.crater = S.crater; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) G[j * (N + 1) + i] = raw((i / N - .5) * SIZE, (j / N - .5) * SIZE);
    if (sound() || S === FIRST || ++tries > 6) return;
  }
}
/* two things a law may move (laws.js): the level of the sea, and ice on the pond that carries you, with holes in it */
export const SEA = { y: 0, set(y) { this.y = y; this.m.position.y = y; this.m.material.uniforms.lvl.value = y; } }, ICE = { on: 0, holes: [] };
export const height = (x, z) => { const h = ground(x, z); return ICE.on && h < POND.y + .05 && Math.hypot(x - POND.x, z - POND.z) < POND.r + 5 && !ICE.holes.some(q => Math.hypot(x - q.x, z - q.z) < q.r) ? POND.y + .05 : h; };
const ground = (x, z) => { const u = clamp((x / SIZE + .5) * N, 0, N - .001), v = clamp((z / SIZE + .5) * N, 0, N - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (N + 1) + i; return mix(mix(G[k], G[k + 1], f), mix(G[k + N + 1], G[k + N + 2], f), g); };
export const slope = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2;
export const wet = (x, z) => { const h = height(x, z); return Math.max(SEA.y - h, Math.hypot(x - POND.x, z - POND.z) < POND.r + 5 ? POND.y - h : -9); }; // how deep the water is here
/* grass that was trampled, burnt or dug up, per metre: 255 is gone for good. And what the ground is made of: sand, rock, tall grass, bare earth. Both for scars.js */
export const CUT = new Uint8Array((N + 1) ** 2); let GROUND = new Uint8Array((N + 1) ** 2 * 4); const cutAt = (x, z) => 1 - CUT[clamp(Math.round((z / SIZE + .5) * N), 0, N) * (N + 1) + clamp(Math.round((x / SIZE + .5) * N), 0, N)] / 255;
export const soil = (x, z) => { const o = (clamp(Math.round((z / SIZE + .5) * N), 0, N) * (N + 1) + clamp(Math.round((x / SIZE + .5) * N), 0, N)) * 4; return [GROUND[o] / 255, GROUND[o + 1] / 255, GROUND[o + 2] / 255, GROUND[o + 3] / 255]; };
export const tall = (x, z, tr = trail(x, z), sl = slope(x, z), h = height(x, z)) => cutAt(x, z) * smooth(.53 - LAND.b.tall, .64 - LAND.b.tall, noise(x * .042 + 20 + S.ox, z * .042 + 4 + S.oz) * .8 + noise(x * .13, z * .13) * .2) * (LAND.crater && hot(x, z) ? 0 : 1) * smooth(1.6, 3, h) * smooth(.7, .38, sl) * smooth(2, 4.5, tr) * smooth(POND.r + 1, POND.r + 5, Math.hypot(x - POND.x, z - POND.z));

/* the light that crystals and lava throw on ground and grass, per metre: colour, and how bare and cracked the ground is. And where lava runs (flow.js): metres to its middle, metres along, half as wide as it is */
const GLOW = new Uint8Array((N + 1) ** 2 * 4), BASE = new Uint8Array((N + 1) ** 2 * 4), LAVE = new Float32Array((N + 1) ** 2 * 3), cold = () => { LAVE.fill(0); for (let i = 2; i < LAVE.length; i += 3) LAVE[i] = -20; }; cold(); // -20: no lava near, and none in between
export const hot = (x, z, r = 0) => { const o = (clamp(Math.round((z / SIZE + .5) * N), 0, N) * (N + 1) + clamp(Math.round((x / SIZE + .5) * N), 0, N)) * 3; return LAVE[o + 2] > 0 && Math.abs(LAVE[o]) < LAVE[o + 2] + r; };

/* things you bump into: circles, and boxes for the cliffs */
export const solid = [], boxes = [], cells = {};
const cell = (x, z) => (Math.floor(x / 8) + 40) * 100 + Math.floor(z / 8) + 40;
export const near = (x, z) => cells[cell(x, z)] || [];
export const addSolid = (x, z, r, kind) => { const s = { x, z, r, kind }; solid.push(s); for (let i = Math.floor((x - r - 2) / 8); i <= Math.floor((x + r + 2) / 8); i++) for (let j = Math.floor((z - r - 2) / 8); j <= Math.floor((z + r + 2) / 8); j++) (cells[(i + 40) * 100 + j + 40] ||= []).push(s); return s; };
export const dropSolid = s => { const i = solid.indexOf(s); if (i >= 0) solid.splice(i, 1); for (let i = Math.floor((s.x - s.r - 2) / 8); i <= Math.floor((s.x + s.r + 2) / 8); i++) for (let j = Math.floor((s.z - s.r - 2) / 8); j <= Math.floor((s.z + s.r + 2) / 8); j++) { const l = cells[(i + 40) * 100 + j + 40], k = l ? l.indexOf(s) : -1; if (k >= 0) l.splice(k, 1); } };
/* what can break: k kind, x z, s size, o its solid circle, at: [instanced mesh, number] for every picture of it, and for trees the group and item they are drawn from. See smash.js */
const loot = {}; export const STAGE = { uproot: null, bits: null }; const thing = t => { (loot[cell(t.x, t.z)] ||= []).push(t); return t; };
export const things = (x, z, r) => { const l = []; for (let i = Math.floor((x - r - 1) / 8); i <= Math.floor((x + r + 1) / 8); i++) for (let j = Math.floor((z - r - 1) / 8); j <= Math.floor((z + r + 1) / 8); j++) for (const t of loot[(i + 40) * 100 + j + 40] || []) if (Math.hypot(t.x - x, t.z - z) < r + (t.o?.r || 0)) l.push(t); return l; };
export const clear = (x, z, r) => near(x, z).every(s => Math.hypot(s.x - x, s.z - z) > s.r + r);
export function slide(x, z, dx, dz, r, deep, over = r, slip = 0) { // over: how high a lying trunk (low) may be to step over it. slip: an animal that runs into one goes along it
  const k = clamp(1.3 - slope(x, z) * .62, .3, 1); let X = x + dx * k, Z = z + dz * k;
  for (const s of near(X, Z)) { if (s.low < over) continue; const a = X - s.x, b = Z - s.z, d = Math.hypot(a, b), m = s.r + r; if (d < m && d > 1e-4) { X = s.x + a / d * m; Z = s.z + b / d * m; if (slip && s.low) { const g = (dx * s.dx + dz * s.dz < 0 ? -slip : slip) * Math.hypot(dx, dz); X += s.dx * g; Z += s.dz * g; } } }
  if (wet(X, Z) > deep && wet(X, Z) > wet(x, z)) { if (wet(X, z) <= deep) Z = z; else if (wet(x, Z) <= deep) X = x; else return [x, z]; } return [X, Z];
}
const free = (x, z, r) => solid.every(s => Math.hypot(s.x - x, s.z - z) > s.r + r);
export const spot = (ok, n = 500) => { while (n--) { const x = rnd(-130, 130), z = rnd(-130, 130); if (ok(x, z, height(x, z))) return [x, z]; } return null; };
const at = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));

/* the marks on the ground, see scars.js: the sharp picture near you, the coarse one of the whole island behind it */
const MARKS = { kS0: U.s0, kD0: U.d0, kS1: U.s1, kD1: U.d1, kSw: U.sw };
const READ = `uniform sampler2D kS0,kD0,kS1,kD1;uniform vec4 kSw;`, READV = READ + `void scarAt(vec2 q,out vec4 a,out vec4 b){vec2 e=abs(q-kSw.xy)/kSw.z;float n=kSw.w*smoothstep(.49,.41,max(e.x,e.y));vec2 v=q/${SIZE}.+.5,u=q/kSw.z;a=b=vec4(0.);if(n>.5)b=textureLod(kD0,u,2.);else b=textureLod(kD1,v,1.);if(b.b>.01){if(n>.5)a=textureLod(kS0,u,2.);else a=textureLod(kS1,v,1.);}}`;
const SCAR = `vec4 s0=vec4(0.),s1=s0;vec2 u9=q/kSw.z,dx9=dFdx(u9),dy9=dFdy(u9),v0=q/${SIZE}.+.5,dx7=dx9*kSw.z/${SIZE}.,dy7=dy9*kSw.z/${SIZE}.,e7=abs(q-kSw.xy)/kSw.z;float n7=kSw.w*smoothstep(.49,.41,max(e7.x,e7.y));if(n7<1.)s1=textureGrad(kD1,v0,dx7,dy7);if(n7>0.)s1=mix(s1,textureGrad(kD0,u9,dx9,dy9),n7);if(s1.b>0.){if(n7<1.)s0=textureGrad(kS1,v0,dx7,dy7);if(n7>0.)s0=mix(s0,textureGrad(kS0,u9,dx9,dy9),n7);}if(s0.a+s1.a+s1.g+abs(s1.r)*50.+s1.b>.004){
        float gr9=(dot(c,vec3(.45))-.18)*1.4+(m3-.5)*.5,dg9=smoothstep(.12,.72,s1.a+gr9*s1.a*(1.-s1.a)*2.);float f9=mix(.62,.96,smoothstep(.03,.22,abs(s1.r)));vec3 so9=mix(mix(di*f9,sa*(f9+.04),ks),rk*rK*.62,kr*.85);if(snow>.01)so9=mix(so9,vec3(.46,.50,.56),kW*(1.-smoothstep(.25,.8,s1.a))*.8);c=mix(c,so9,dg9);
        c*=1.-(snow>.01?.24:.42)*(1.-.6*smoothstep(.15,.5,-s1.r))*(1.-exp(min(s1.r,0.)*mix(26.,3.2,smoothstep(.0,.25,-s1.r))));c*=1.+min(max(s1.r,0.)*3.,.14);
        float a9=clamp(s0.a+gr9*s0.a*(1.-s0.a)*2.4,0.,1.);c=mix(c,s0.rgb/max(s0.a,.01),a9);kR=max(kR*(1.-dg9),clamp(s1.g,0.,1.)*1.02);kB=a9*smoothstep(4.,9.,s0.r/max(s0.g,.0005));kR=mix(kR,.94,kB*smoothstep(.12,.36,s1.g));kW*=1.-max(dg9,a9);kL*=1.-.8*max(dg9*.5,a9);kN*=1.-.75*clamp(s1.g,0.,1.);
        vec2 e9=abs(q-kSw.xy)/kSw.z;float n9=kSw.w*smoothstep(.49,.41,max(e9.x,e9.y));if(n9<1.){float t8=${SIZE}./float(textureSize(kD1,0).x);vec2 v9=q/${SIZE}.+.5,o8=vec2(t8/${SIZE}.,0.),dx8=dx9*kSw.z/${SIZE}.,dy8=dy9*kSw.z/${SIZE}.;sG=vec3(textureGrad(kD1,v9-o8.xy,dx8,dy8).r-textureGrad(kD1,v9+o8.xy,dx8,dy8).r,0.,textureGrad(kD1,v9-o8.yx,dx8,dy8).r-textureGrad(kD1,v9+o8.yx,dx8,dy8).r)/(2.*t8)*(1.-n9)*1.25;}if(n9>0.){float t9=kSw.z/float(textureSize(kD0,0).x);vec2 o9=vec2(t9/kSw.z,0.);sG+=vec3(textureGrad(kD0,u9-o9.xy,dx9,dy9).r-textureGrad(kD0,u9+o9.xy,dx9,dy9).r,0.,textureGrad(kD0,u9-o9.yx,dx9,dy9).r-textureGrad(kD0,u9+o9.yx,dx9,dy9).r)/(2.*t9)*n9*1.25;}}`;
/* Where grass is thin it stands in tufts, short and dry, and does not stick out of the bare earth one blade at a time. thin: 1 on bare ground, 0 in full and in tall grass, where nothing changes.
   gT: the light of crystals and lava, at night it falls on the blades too */
const EARTH = [.28, .186, .115]; // the middle colour of the picture of the bare ground: tufts take some of the colour of the earth they stand in
const TUFT = `float r8=length(o-eye.xz);if(sd.z>max(.23,dens)*min(1.,smoothstep(L*.5,L*.36,r8)*smoothstep(inn-2.,inn+3.,r8)+.1)){gl_Position=vec4(2.,2.,2.,1.);return;} // most blades end here
        float thin=0.;vec2 fan9=vec2(0.);if(dens<.34&&w.b<.10){thin=(1.-smoothstep(.10,.34,dens))*(1.-smoothstep(.0,.10,w.b));
          vec2 c9=floor(o/.85),j9=vec2(h21(c9+3.),h21(c9+17.)),m9=(c9+.5+(j9-.5)*.80)*.85,f9=o-m9;float full=dens*(1.+.6*j9.x)/.18*1.5*smoothstep(.28,.62,ns(o*.27+31.));o=mix(o,m9+f9*mix(.13,.24,j9.y),thin);fan9=f9*1.1*thin;dens=mix(dens,h21(c9+41.)<full?.16+.06*j9.x:0.,thin);
          if(hx(ivec2((o/${SIZE}.+.5)*${N}.+.5))<kSea+.1)dens=0.;} // none in the sea`;
/* the lake in the crater: big plates of crust that drift and turn, wide open cracks between them, the same as in the streams */
const LAKE = `void main(){vec2 u=q*.36+vec2(ns(q*.21+time*.018),ns(q*.21+7.-time*.015))*1.7+time*vec2(.012,-.009),e=u+vec2(ns(u*3.1),ns(u*3.1+9.))*.30;float a=lace9(e),b=lace9(e*2.7+3.),o=.06+.24*smoothstep(.42,.75,ns(q*.23-time*.03)),k=smoothstep(o+.09,o-.04,a),f=smoothstep(.085,.0,b)*.45*(1.-k),h=max(k,f)*(.85+.15*sin(time*.9+q.x*.5));
        vec3 c=vec3(.040,.030,.030)*(.5+1.2*ns(q*2.3))*(1.+.6*smoothstep(.1,.5,a))+vec3(.35,.035,.0)*smoothstep(o+.26,o,a);gl_FragColor=vec4(c+mix(vec3(1.2,.05,.002),vec3(6.,2.1,.30),h*h)*h,1.);}`;
/* cracked ground at the foot of a crystal, then lava, and how high all of that stands out of the ground */
const LAVA9 = `if(vGl.a>.02&&kF+kJ<.5&&lava<.01||vGl.a>.02&&vV.z<.1){float k9=smoothstep(.02,.6,vGl.a);kC=kJ=k9*crack9(q*1.7,.075);c*=1.-.35*k9;c*=1.-.8*kJ;hL=-.03*kJ;}if(lava>.01)${LAVA}
        {vec2 d9=dFdx(q),f9=dFdy(q);float t9=d9.x*f9.y-d9.y*f9.x,hx9=dFdx(hL),hy9=dFdy(hL);if((vGl.a>.02||kJ>0.)&&abs(t9)>1e-9)sL=-vec3(hx9*f9.y-hy9*d9.y,0.,hy9*d9.x-hx9*f9.x)/t9;sL*=min(1.,2.5/max(length(sL),1e-3))*smoothstep(30.,8.,ds);}`;
export async function build(E) {
  const scene = E.scene, S = o => Kit.pic(o[0], o[1]), A = 'assets/', col = { color: 1 }, sc = { scan: 1, color: 1 }, sn = { scan: 1 };
  const maxT = E.R.capabilities.maxTextureSize, fail = (p, d) => p.catch(e => { console.warn('missing', e.message); return d; });
  const [sky, gG, gN, dG, dN, rG, rN, sG, sN, wav, R, trees, ta0, ta1, ta2, ta3, ta4, ta5, c1, cn1, c2, cn2, p0, n0, p1, n1, p2, p3, p6, ...bark] = await Promise.all([
    S([A + 'sky.webp', { nomip: 1, max: maxT < 8192 ? [4096, 640] : null }]), S([A + 'withered_grass_d.jpg', col]), S([A + 'withered_grass_n.jpg']), S([A + 'dry_ground_rocks_d.webp', col]), fail(S([A + 'dry_ground_rocks_n.jpg'])), S([A + 'rock_face_03_d.webp', col]), fail(S([A + 'rock_face_03_n.jpg'])), fail(S([A + 'rocks_ground_02_d.jpg', col])), fail(S([A + 'rocks_ground_02_n.jpg'])), S([A + 'waves.webp']),
    Kit.rocks(), fail(Kit.trees(), null), ...[0, 1, 2, 3, 4, 5].map(i => fail(S([A + `ta_${i}.webp`, sc]), null)), S([A + 'cd_1.webp', sc]), S([A + 'cn_1.jpg', sn]), S([A + 'cd_2.webp', sc]), fail(S([A + 'cn_2.jpg', sn])), S([A + 'pd_0.webp', sc]), fail(S([A + 'pn_0.jpg', sn])), S([A + 'pd_1.webp', sc]), fail(S([A + 'pn_1.jpg', sn])), S([A + 'pd_2.webp', sc]), S([A + 'pd_3.webp', sc]), S([A + 'pd_6.webp', sc]),
    ...[7, 9, 11, 13, 14, 15, 16, 17, 18].map(i => fail(S([A + `pd_${i}.${[13, 15, 17, 18].includes(i) ? 'webp' : 'jpg'}`, sc]), null))]);
  const ta = [ta0, ta1, ta2, ta3, ta4, ta5], barks = {}; [7, 9, 11, 13, 14, 15, 16, 17, 18].forEach((n, i) => { barks[n] = bark[i]; });
  E.skyLight(sky); groundOf(height);
  let still = [], bag = []; const add = m => { scene.add(m); bag.push(m); return m; }, tint = (c, v) => c.value.set(...v), c3 = () => ({ value: V() });

  /* pictures the shaders read: ground height, and what grows where */
  const hT = new T.DataTexture(G, N + 1, N + 1, T.RedFormat, T.FloatType), wd = GROUND, g = new T.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2), P = g.attributes.position, W = new Float32Array(P.count * 4);
  const paint = () => { for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), h = G[i], s = slope(x, z), n = noise(x * .2, z * .2) - .5, pd = Math.hypot(x - POND.x, z - POND.z), tr = trail(x, z); P.setY(i, h);
    const rock = smooth(.55, .95, s + n * .3), sand = Math.max(smooth(2.1, 1.1, h + (noise(x * .25, z * .25) - .5) * .9), smooth(POND.r + 4.5, POND.r + .5, pd + n * 3) * .8), dirt = smooth(2.6, .7, tr + n * 1.8) * .95, t = tall(x, z, tr, s, h);
    W.set([sand * (1 - rock), rock, t, Math.max(dirt, smooth(.6, .78, noise(x * .09 + 40, z * .09)) * .75) * (1 - rock)], i * 4); wd.set([sand * 255, rock * 255, t * 255, W[i * 4 + 3] * 255], i * 4);
  } g.computeVertexNormals(); P.needsUpdate = g.attributes.normal.needsUpdate = true; if (g.attributes.w) g.attributes.w.needsUpdate = true; g.computeBoundingSphere(); hT.needsUpdate = wT.needsUpdate = true; };
  g.setAttribute('w', new T.BufferAttribute(W, 4)); const wT = new T.DataTexture(wd, N + 1, N + 1); wT.magFilter = wT.minFilter = T.LinearFilter;
  const gU = { gA: c3(), gB: c3(), dK: c3(), sK: c3(), rK: c3(), snow: { value: 0 }, lava: { value: 0 }, kNi: U.night, kRain: U.rain }; let land0;
  Object.assign(gU, { kFoam: null, kSea: null }); // the colour of foam and how high the sea stands: water() puts its own numbers here
  const glT = new T.DataTexture(GLOW, N + 1, N + 1); glT.magFilter = glT.minFilter = T.LinearFilter; g.setAttribute('gl9', new T.BufferAttribute(GLOW, 4, true)); g.setAttribute('lv9', new T.BufferAttribute(LAVE, 3)); let glows = [], flows = [];
  /* l: [x, z, radius, colour, size of the crystal] */
  const bare = (o, v) => { GROUND[o + 1] = Math.max(GROUND[o + 1], v); GROUND[o + 2] = Math.min(GROUND[o + 2], 255 - v); }; // no blade of grass there, tall or short
  const glow = (l = glows) => { glows = l; GLOW.set(BASE); for (const [x, z, r, c, big] of l) for (let j = Math.max(0, Math.ceil(z - r + SIZE / 2)); j <= Math.min(N, z + r + SIZE / 2); j++) for (let i = Math.max(0, Math.ceil(x - r + SIZE / 2)); i <= Math.min(N, x + r + SIZE / 2); i++) { const d = Math.hypot(i - SIZE / 2 - x, j - SIZE / 2 - z), k = (1 - smooth(0, r, d)) * 200, o = (j * (N + 1) + i) * 4; for (let q = 0; q < 3; q++) GLOW[o + q] = Math.min(255, Math.max(GLOW[o + q], c[q] * k) + Math.min(GLOW[o + q], c[q] * k) * .25); const v = 255 * smooth(.62 * big + .9, .30 * big, d); GLOW[o + 3] = Math.max(GLOW[o + 3], v); bare(o, v); } wT.needsUpdate = glT.needsUpdate = g.attributes.gl9.needsUpdate = true; };
  /* lava: only on the island with a crater, after everything else stands, so that it can run round it. far: places it keeps away from, see sites9() in play.js. No plant is left standing in it */
  const erupt = (far = []) => { cold(); BASE.fill(0); glows = []; flows = []; const c = LAND.crater; if (c) { pour(flows = streams(c, height, { start: START, pond: POND, far, near, busy: (x, z) => near(x, z).some(s => Math.hypot(s.x - x, s.z - z) < s.r + 2.6) ? 160 : things(x, z, 1.8).some(t => t.k === 'shrub' || t.k === 'bush') ? 12 : 0 }), LAVE, height, (o, e, m) => { const k = Math.exp(-Math.max(0, e) * .62) * 235 * smooth(-.2, 1, G[o]); BASE.set([k, k * .30, k * .03, 255 * smooth(3.2, 2.1, m)], o * 4); bare(o * 4, 255 * smooth(3.2, 2.1, m)); if (m < 2.4) W[o * 4 + 2] = 0; }); const burnt = things(0, 0, 260).filter(t => (t.k === 'shrub' || t.k === 'bush') && flows.some(f => f.some(q => Math.hypot(q[0] - t.x, q[1] - t.z) < q[3] + .6))); burnt.forEach(STAGE.uproot); if (burnt.length) E.bakeShadow(still, 170); g.attributes.w.needsUpdate = wT.needsUpdate = true; } g.attributes.lv9.needsUpdate = true; glow([]); };
  {
    const m = lit(new T.MeshStandardMaterial({ roughness: .96, envMapIntensity: .9 }), s => {
      Object.assign(s.uniforms, gU, { tG: { value: gG }, nG: { value: gN }, tD: { value: dG }, nD: { value: dN || gN }, tR: { value: rG }, nR: { value: rN || gN }, tS: { value: sG || dG }, nS: { value: sN || dN || gN } }, MARKS);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 w;varying vec4 vK;varying vec3 vP,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=w;vP=position;vNw=normal;').replace('varying vec4 vK;', 'attribute vec4 gl9;attribute vec3 lv9;varying vec4 vK,vGl;varying vec3 vV;').replace('vK=w;', 'vK=w;vGl=gl9;vV=lv9;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vK;varying vec3 vP,vNw;uniform sampler2D tG,tD,tR,tS,nG,nD,nR,nS;uniform vec3 gA,gB,dK,sK,rK;uniform float snow,lava,kTime,kNi,kRain;vec3 kN;float kR,kW=0.,kL=0.,kB=0.;${READ}vec3 sG=vec3(0.),sL=vec3(0.);
        float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
        vec3 two(sampler2D t,vec2 u,float f){return mix(texture2D(t,u).rgb,texture2D(t,u.yx*.27+.37).rgb,f);}vec3 nm(sampler2D t,vec2 u){return texture2D(t,u).xyz*2.-1.;}`)
        .replace('#include <color_fragment>', `
        vec2 q=vP.xz;float ds=distance(cameraPosition,vP),fa=mix(.30,.72,smoothstep(8.,60.,ds)),m1=ns(q*.05),m2=ns(q*.31),m3=ns(q*1.7);
        vec3 gr=two(tG,q*.30,fa),di=two(tD,q*.24,fa),st=two(tS,q*.22,fa);vec3 an=pow(abs(vNw),vec3(3.));an/=an.x+an.y+an.z;
        vec3 rk=two(tR,vP.zy*.16,.35)*an.x+two(tR,vP.xy*.16,.35)*an.z+two(tR,q*.16,.35)*an.y;
        gr*=mix(gA,gB,clamp(vK.z*.8+m1*.7-.25,0.,1.))*(.78+.45*m2);di=mix(vec3(dot(di,vec3(.33))),di,.72)*dK*(.8+.4*m2);
        float l=dot(di,vec3(.33));float rip=sin(dot(q,vec2(1.4,3.7))+m2*7.+m1*9.);vec3 sa=mix(di,vec3(l),.35)*sK*(.94+.06*rip);float hs=vP.y;float wetk=smoothstep(.75,.06,hs+m2*.25);
        float lg=dot(gr,vec3(.4)),ld=dot(di,vec3(.5));float kd=smoothstep(.25,.75,vK.w+(ld-lg)*1.6+(m3-.5)*.35),ks=smoothstep(.3,.7,vK.x+(m3-.5)*.4),kr=smoothstep(.3,.7,vK.y+(dot(rk,vec3(.6))-.2)+(m3-.5)*.3),ke=smoothstep(.12,.5,vK.y+m3*.3)*(1.-kr);
        vec3 c=mix(gr,di,kd);c=mix(c,st*rK*vec3(.82,.81,.76),ke*.8);c=mix(c,sa*mix(vec3(1.),vec3(.42,.40,.40),wetk),ks);c=mix(c,rk*rK*(.75+.5*m2),kr);
        if(snow>.01){float up=vNw.y+(m3-.5)*.16+(m2-.5)*.14;kW=snow*smoothstep(.60,.82,up)*smoothstep(.55,1.5,hs+(m2-.5)*1.1)*(1.-.55*kd)*(1.-.35*vK.z);c=mix(c,vec3(.80,.86,.95)*(.90+.14*m3),kW);}
        ${LAVA9}
        kN=mix(nm(nG,q*.30),nm(nD,q*.24),kd);kN=mix(kN,nm(nS,q*.22)*1.2,ke);kN=mix(kN,nm(nD,q*.24)*.55+vec3(cos(dot(q,vec2(1.4,3.7))+m2*7.+m1*9.)*.09,.12*cos(dot(q,vec2(1.4,3.7))+m2*7.+m1*9.),0.),ks);
        vec3 nk=nm(nR,q*.16);kN=mix(kN,nk*1.5,kr);kN*=smoothstep(90.,14.,ds);kN*=1.-.6*kW;kR=max(ks*wetk*step(hs,1.4),0.);${SCAR}if(kRain>.01){float p9=smoothstep(.55,.64,ns(q*.38+3.)*.62+ns(q*1.7+8.)*.28+ns(q*5.3)*.10+clamp((normalize(vNw).y-.985)*7.,-.6,.05))*(1.-kW)*(1.-.8*vK.z),w9=kRain*mix(.42,1.,p9);c*=mix(1.,.50,w9);kR=max(kR,w9*mix(.62,1.42,p9));kN*=1.-.97*kRain*p9;}diffuseColor.rgb=c;`)
        .replace('vec3 two(sampler2D t', 'varying vec4 vGl;varying vec3 vV;uniform vec3 kFoam;uniform float kSea;float kF=0.,kO=0.,kJ=0.,kC=0.,hL=0.;' + SH.SHORE + CRACK + UNDO + 'vec3 two(sampler2D t').replace('diffuseColor.rgb=c;', SH.SAND + 'diffuseColor.rgb=c;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.10,kF*.9),.8,kO);') // waves on the beach
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=1.-.86*kB;reflectedLight.directSpecular=mix(reflectedLight.directSpecular,min(reflectedLight.directSpecular*.12,vec3(.035)),kB);') // blood stays red under a bright sky
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(mix(roughness,.22,kR),.05);')
        .replace('#include <emissivemap_fragment>', `float n9=min(kNi,1.);if(kL>.001)totalEmissiveRadiance+=mix(vec3(1.,.045,.002),vec3(1.,.36-.10*n9,.045-.03*n9),kL*kL)*kL*(5.+6.*n9)*(1.+.22*sin(kTime*.8+vV.y*.6+vV.x));
          totalEmissiveRadiance+=kFoam*kO*.8;${POOL}`)
        .replace('#include <normal_fragment_maps>', `vec3 kn3=normalize(vNw+vec3(kN.x,0.,-kN.y)*.95);if(an.y<.55)kn3=normalize(vNw+vec3(kN.x*.6,kN.y*.8,kN.x*.5));kn3=normalize(kn3+sG+sL);normal=normalize((viewMatrix*vec4(kn3,0.)).xyz);`);
    }); m.userData.key = 'land'; land0 = new T.Mesh(g, m); land0.receiveShadow = true; scene.add(land0);
  }

  /* scanned cliffs, boulders and stones */
  const stones = [], stone = (d, n) => { const m = lit(new T.MeshStandardMaterial({ map: d, normalMap: n || null, normalScale: new T.Vector2(1.2, -1.2), roughness: .92 }), s => { s.uniforms.snow = gU.snow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp=normalize(mat3(instanceMatrix)*objectNormal).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;uniform float snow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.95),snow*smoothstep(.35,.8,vUp+dot(diffuseColor.rgb,vec3(.2))));'); }); m.userData.key = 'stone'; stones.push(m); return m; }, crowd = (geo, mat, list, o = {}) => { if (!list.length) return null; if (stones.includes(mat)) LN.rocks(geo, list); const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { m.setMatrixAt(i, q.m || q); if (q.c) m.setColorAt(i, q.c); }); m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); add(m); if (o.still !== false) still.push(m); return m; };
  const tone = (a = .82, b = 1.12) => new T.Color(1, 1, 1).multiplyScalar(rnd(a, b));
  const mc1 = stone(c1, cn1), mc2 = stone(c2, cn2), mb0 = stone(p0, n0), mb1 = stone(p1, n1), mb2 = stone(p2, null), mb3 = stone(p3, null);
  const crags = () => { // cliffs stand where the hillside is steep, and look down it
    const l = [], K = ['cliffA', 'cliffB', 'cliffC', 'cliffD']; for (let i = 0; i < 15; i++) { const q = spot((x, z, h) => h > 2.6 && slope(x, z) > .34 && slope(x, z) < 1.5 && trail(x, z) > 8 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 11 && Math.hypot(x - START.x, z - START.z) > 26 && !(S9().crater && Math.hypot(x - S9().crater.x, z - S9().crater.z) < 24) && l.every(c => Math.hypot(c[1] - x, c[2] - z) > 19), 700); if (!q) break; const [x, z] = q; l.push([K[rnd(4) | 0], x, z, Math.atan2(height(x - 3, z) - height(x + 3, z), height(x, z - 3) - height(x, z + 3)) + rnd(-.2, .2), rnd(.9, 1.4), rnd(1.3, 2)]); } return l; };
  const rocks = () => { const cliffs = S9().cliffs || crags();
  const by = {}; for (const [k, x, z, a, s, d] of cliffs) {
    const y = height(x, z) - d; (by[k] ||= []).push({ m: at(x, y, z, 0, a, 0, s), c: tone(.9, 1.08) }); const b = R[k].boundingBox, w = (b.max.x - b.min.x) / 2 * s, c = Math.cos(a), q = Math.sin(a); const dep = Math.min(3.2, (b.max.z - b.min.z) / 2 * .8) * s, zc = (b.max.z * .35 + b.min.z * .65) * s * .5; for (let t = -w + dep * .7; t <= w - dep * .6; t += dep * .8) addSolid(x + t * c + zc * q, z - t * q + zc * c, dep * .92, 'cliff');
  } for (const k in by) crowd(R[k], k === 'cliffC' ? mc2 : mc1, by[k]); };
  const put = (k, n, mat, lo, hi, ok, solidR, sink = .12) => { const l = []; for (let i = 0; i < n; i++) { const s = rnd(lo, hi), q = spot((x, z, h) => ok(x, z, h) && (!solidR || free(x, z, s * solidR + .8)) && Math.hypot(x - START.x, z - START.z) > 9); if (!q) continue; const o9 = solidR ? addSolid(q[0], q[1], s * solidR, 'rock') : null; const e = .5; l.push({ o9, x: q[0], z: q[1], s, m: at(q[0], height(...q) - s * sink, q[1], (height(q[0], q[1] - e) - height(q[0], q[1] + e)) * -.7, rnd(6.28), 0, s), c: tone() }); } const m9 = crowd(R[k], mat, l); l.forEach((q, i) => thing({ k: solidR ? 'boulder' : k.startsWith('rock') ? 'rock' : 'stone', x: q.x, z: q.z, s: q.s, o: q.o9, at: [[m9, i]], m: q.m, geo: R[k], mat, c: q.c })); };
  const land = (x, z, h) => h > .4 && wet(x, z) < 0 && trail(x, z) > 2.5;
  const rocky = (x, z, h) => land(x, z, h) && (slope(x, z) > .45 || noise(x * .05 + 60, z * .05) > .6 || h < 1.6);
  const pebbles = () => { put('boulA', 26, mb0, 1.2, 3.1, rocky, .72); put('boulB', 24, mb1, .9, 2.5, rocky, 1.0); put('rockA', 90, mb2, .9, 3.4, rocky, 0, .06); put('rockB', 90, mb2, .9, 3.4, land, 0, .06); put('stoneA1', 420, mb3, .6, 1.8, land, 0, .02); put('stoneB1', 420, mb3, .6, 1.8, land, 0, .02); put('stoneC1', 380, mb3, .6, 1.8, rocky, 0, .02); };

  /* trees, in full nearby and simpler farther off */
  let groups = []; const leafM = {}, barkM = {}, sway = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;float k=clamp(transformed.y*.12,0.,1.);transformed.xz+=vec2(sin(kTime*1.3+ph+position.y*.6),cos(kTime*1.1+ph+position.x*.8))*.045*k+vec2(sin(kTime*4.1+position.x*3.+position.y*4.),cos(kTime*3.7+position.z*3.))*.012*k;}\n#endif'); };
  const leafMat = i => leafM[i] ||= (() => { const m = lit(new T.MeshStandardMaterial({ map: ta[i], alphaTest: .36, side: T.DoubleSide, roughness: .8, envMapIntensity: 1.1, color: new T.Color(1.75, 1.6, 1.05) }), s => { sway(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=1.+.36*clamp(.5*log2(max(dot(dFdx(vMapUv),dFdx(vMapUv)),dot(dFdy(vMapUv),dFdy(vMapUv)))*4194304.),0.,3.)*.5;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, 1.5); m.userData.key = 'leaf'; m.shadowSide = T.DoubleSide; return m; })();
  const barkMat = i => barkM[i] ||= (() => { const m = lit(new T.MeshStandardMaterial({ map: barks[i] || p6, roughness: .95, color: new T.Color(1.35, 1.25, 1.1) })); m.userData.key = 'bark'; return m; })();
  const matOf = l => l.startsWith('leaf') ? (ta[+l.slice(4)] ? leafMat(+l.slice(4)) : null) : barkMat(+l.slice(4)), depthOf = m => { if (!m.alphaTest) return null; return m.userData.depth ||= new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: m.map, alphaTest: .4 }); };
  const forest = (names, list, d0, d1) => { for (const [k, items] of Object.entries(list)) { const lods = names(k).map(q => Object.entries(q).map(([l, geo]) => { const mat = matOf(l); if (!mat) return null; const m = new T.InstancedMesh(geo, mat, items.length); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; const dm = depthOf(mat); if (dm) m.customDepthMaterial = dm; add(m); return m; }).filter(Boolean)); groups.push({ lods, items, d0, d1 }); const last = lods[lods.length - 1] || []; for (const m of last) { const f = new T.InstancedMesh(m.geometry, m.material, items.length); items.forEach((q, i) => f.setMatrixAt(i, q.m)); still.push(f); items.forEach((q, i) => (q.at ||= []).push([f, i])); } const G9 = groups[groups.length - 1]; for (const q of items) thing({ k: q.o ? 'tree' : 'shrub', x: q.x, z: q.z, s: q.s, o: q.o, at: q.at || [], g: G9, it: q, m: q.m }); } };
  const grow = (n, ok, r, gap) => { const l = []; for (let i = 0; i < n; i++) { const q = spot((x, z, h) => ok(x, z, h) && wet(x, z) < -.3 && free(x, z, gap) && Math.hypot(x - START.x, z - START.z) > 10 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 2.5 && trail(x, z) > 2.2); if (!q) continue; if (r) q.o = addSolid(q[0], q[1], r, 'tree'); l.push(q); } return l; };
  const woods = (x, z, h) => h > 1.7 && slope(x, z) < .62 && noise(x * .028 + 70, z * .028 + 3) > LAND.b.wood, bald = q => Object.fromEntries(Object.entries(q).filter(([l]) => !l.startsWith('leaf')));
  const plant = () => { const B = LAND.b, bare = k => k.startsWith('tree') && (B.bare >= 1 || B.bare > 0 && +k.slice(4) % 2 === 0), of = k => [trees[k], trees[k + '1']].map(q => bare(k) ? bald(q) : q); if (trees) {
    const li = {}, sh = {}; grow(B.trees, woods, .42, 4.2).forEach((q, i) => { const k = 'tree' + [4, 1, 2, 4, 3, 5, 4, 2][i % 8], s = rnd(.72, 1.08); (li[k] ||= []).push({ x: q[0], z: q[1], s, o: q.o, m: at(q[0], height(...q) - .15, q[1], 0, rnd(6.28), 0, s, s * rnd(.92, 1.1), s) }); });
    grow(B.shrubs, (x, z, h) => h > 1.4 && slope(x, z) < .8, 0, .3).forEach((q, i) => { const s = rnd(.7, 1.5); (sh['shrub' + (1 + i % 6)] ||= []).push({ x: q[0], z: q[1], s, m: at(q[0], height(...q) - .05, q[1], 0, rnd(6.28), 0, s) }); });
    forest(of, li, 17, 999); forest(of, sh, 9, 80);
  } else { // no models: crossed pictures of the same trees
    const cards = [[0, .001, .002, .139, .149], [1, .322, .0, .472, .122], [3, .0, .0, .155, .15], [3, .34, .0, .507, .15]], li = {}; const geo = c => { const w = (c[3] - c[1]) / (c[4] - c[2]), gs = []; const p = [], n = [], u = [], I = []; for (let k = 0; k < 3; k++) { const a = k * 1.047, x = Math.cos(a) * w / 2, z = Math.sin(a) * w / 2, b = p.length / 3; p.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); for (let j = 0; j < 4; j++) n.push((j % 3 ? 1 : -1) * x, .7, (j % 3 ? 1 : -1) * z); u.push(c[1], c[4], c[3], c[4], c[3], c[2], c[1], c[2]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); q.setIndex(I); return q; };
    grow(B.trees, woods, .42, 4.2).forEach((q, i) => { const s = rnd(6.5, 9.5); (li[i % 4] ||= []).push({ x: q[0], z: q[1], s: s / 8, o: q.o, m: at(q[0], height(...q) - .15, q[1], 0, rnd(6.28), 0, s) }); }); forest(k => [{ ['leaf' + cards[k][0]]: geo(cards[k]) }], li, 999, 999);
  }
  { const l = grow(B.bushes, (x, z, h) => h > 1.5 && slope(x, z) < .7, 0, .5).map(q => ({ q, m: at(q[0], height(...q) - .04, q[1], 0, rnd(6.28), 0, rnd(.8, 1.35)) })); const m9 = crowd(R.bushB, bushM, l); l.forEach((b, i) => thing({ k: 'bush', x: b.q[0], z: b.q[1], s: 1, at: [[m9, i]], m: b.m, geo: R.bushB, mat: bushM })); }
    const pl = grow(B.palms, (x, z, h) => h > 1.3 && h < 7 && slope(x, z) < .5, .3, 3.5).map((q, i) => ({ q, k: [0, 1, 2, 0, 2, 1][i % 6] % SORTS, m: at(q[0], height(...q) - .1, q[1], rnd(-.09, .09), rnd(6.28), rnd(-.09, .09), rnd(.7, 1.12)) })); const pm = palmG.map((geo, k) => crowd(geo, palmM, pl.filter(b => b.k === k))), pn = palmG.map(() => 0); for (const b of pl) thing({ k: 'palm', x: b.q[0], z: b.q[1], s: Math.hypot(b.m.elements[4], b.m.elements[5], b.m.elements[6]), o: b.q.o, at: [[pm[b.k], pn[b.k]++]], m: b.m, geo: palmG[b.k], mat: palmM }); };
  const bushM = lit(new T.MeshStandardMaterial({ map: p6, side: T.DoubleSide, roughness: .7 }), null, .7); bushM.userData.key = 'bush'; let palmG, palmM;
seeded(77, () => { palmG = [...Array(SORTS)].map((_, k) => palm(k, rnd)); palmM = palmMat(sway); }); // see palms.js

  /* grass that grows round the camera wherever it goes: a dense ring close by and a sparse one farther out */
  const grassU = { hT: { value: hT }, wT: { value: wT }, eye: { value: V() }, bA: c3(), bB: c3(), bC: c3(), bD: c3(), bK: c3(), bE: c3(), ...HUNT }, grassMeshes = [];
  const lawn = (L, count, w0, h0, inner) => {
    const p = [], q = []; for (let b = 0; b < 3; b++) for (const [s, y] of [[-1, 0], [1, 0], [1, .5], [-1, 0], [1, .5], [-1, .5], [-1, .5], [1, .5], [0, 1]]) { p.push(s, y, b); } const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const s = new Float32Array(count * 4); for (let i = 0; i < count; i++) s.set([Math.random() * L, Math.random() * L, Math.random(), Math.random()], i * 4); geo.setAttribute('sd', new T.InstancedBufferAttribute(s, 4)); geo.instanceCount = count;
    const m = lit(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .85, envMapIntensity: .85 }), sh => {
      Object.assign(sh.uniforms, grassU, MARKS, { L: { value: L }, inn: { value: inner }, bw: { value: new T.Vector2(w0, h0) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 sd;uniform sampler2D hT,wT;uniform vec3 eye;uniform float L,inn,kTime;uniform vec2 bw;uniform vec4 kMe;uniform vec3 bA,bB,bC,bD,bK;uniform vec4 kQ[2],kT[3];uniform float kR[2];varying vec3 vG;varying float vY;${READV}
        float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${N})),0).r;}float hgt(vec2 w){vec2 u=(w/${SIZE}.+.5)*${N}.;ivec2 i=ivec2(floor(u));vec2 f=fract(u);return mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+1),f.x),f.y);}
        float hh(float n){return fract(sin(n)*43758.5453);}float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}`)
        .replace('#include <beginnormal_vertex>', `
        vec2 o=mod(sd.xy-eye.xz+L*.5,L)-L*.5+eye.xz;float bid=position.z+sd.w*17.;o+=(vec2(hh(bid*3.1),hh(bid*7.7))-.5)*.32;vec4 w=texture2D(wT,(o/${SIZE}.+.5)*${(N / (N + 1)).toFixed(6)}+${(.5 / (N + 1)).toFixed(6)});
        float cl=ns(o*.55),big=ns(o*.13+9.),dens=clamp(.16+1.15*smoothstep(.36,.75,cl*.6+big*.5),0.,1.)*(1.-w.r*.97)*(1.-smoothstep(.25,.7,w.g))*(1.-w.a*.93);dens=max(dens*bK.x,w.b);${TUFT}
        float r=length(o-eye.xz),fade=smoothstep(L*.5,L*.36,r)*smoothstep(inn-2.,inn+3.,r);float on=step(sd.z,dens*fade+.0001*step(.5,fade));if(on<.5){gl_Position=vec4(2.,2.,2.,1.);return;} // no blade here: skip the rest
        vec4 s0,s1;scarAt(o,s0,s1);if(s1.a>.25+.6*hh(bid*9.3)){gl_Position=vec4(2.,2.,2.,1.);return;} // dug up
        float hgtk=mix(.17+.34*cl*big*2.,0.80+.26*cl,w.b)*(.65+.7*hh(bid*1.7))*bK.y;float a=hh(bid)*6.283;vec2 dr=vec2(cos(a),sin(a));vec2 em=kMe.xz-eye.xz,oe=o-eye.xz;float tt=clamp(dot(oe,em)/max(dot(em,em),.01),0.,1.);float H=hgtk*bw.y*on*(1.-.30*thin)*mix(.2,1.,smoothstep(.7,3.,length(oe)))*mix(mix(.20,.36,smoothstep(.45,.9,kMe.w)),1.,max(smoothstep(.3,1.25,length(oe-em*tt)/max(kMe.w,.8)),step(9.,length(em)))),y=position.y;
        vec3 wp=vec3(o.x,hgt(o)-.03,o.y);float gust=ns(o*.09-vec2(kTime*.55,kTime*.3));vec2 bend=dr*(.20+.35*hh(bid*2.3))*y*y+vec2(.75,.62)*(gust*.62+.10*sin(kTime*5.+o.x*2.+bid)*gust)*y*y+fan9*y;
        vec2 aw=o-kMe.xz;float push=(1.-smoothstep(.25,.95,length(aw)/kMe.w))*smoothstep(1.6,.4,abs(wp.y-kMe.y));bend+=normalize(aw+1e-3)*push*1.1*y;float fl=1.-.55*push;{float f9=clamp(s1.b,0.,1.)*(.75+.25*hh(bid*6.1));H*=1.-.86*f9;bend=mix(bend,normalize(vec2(hh(bid*4.4),hh(bid*8.8))-.5+1e-3)*1.3*y,f9*.8);}
        if(r<26.&&kT[1].z>.01&&length(o-kT[0].xy)<length(kT[0].xy-kT[2].xy)+kT[0].w)for(int i=0;i<2;i++){vec2 ab=kT[i].xy-kT[i+1].xy,ap=o-kT[i+1].xy;float qt=clamp(dot(ap,ab)/max(dot(ab,ab),.001),0.,1.);vec2 of=ap-ab*qt;float qk=mix(kT[i+1].z,kT[i].z,qt)*(1.-smoothstep(.22,.72,length(of)/kT[i].w));if(qk>.01){bend+=(normalize(ab+1e-4)*.9+normalize(of+1e-4)*.55)*qk*y;fl*=1.-.40*qk;}}
        if(r<26.)for(int i=0;i<2;i++)if(kQ[i].w>0.){vec2 qe=kQ[i].xz-eye.xz,ql=o-kQ[i].xz;float qt=clamp(dot(oe,qe)/max(dot(qe,qe),.01),0.,1.),qk=kQ[i].w*(1.-smoothstep(.55,1.3,length(oe-qe*qt)/(kR[i]*mix(.4,1.,qt))));H=mix(H,min(H,max(mix(eye.y,kQ[i].y,qt)-wp.y,.05)),qk);bend+=normalize(ql+1e-3)*(1.-smoothstep(.3,1.5,length(ql)/kR[i]))*kQ[i].w*.5*y;} // only as low as the line from your eye to its feet
        vec2 sdv=vec2(-dr.y,dr.x)*position.x*bw.x*(1.-y*.85)*(1.+.9*w.b)*(1.+r*.022);vec3 tp=wp+vec3(sdv.x+bend.x*H,y*H*fl*(1.-.22*dot(bend,bend)),sdv.y+bend.y*H);
        vY=y;float hue=ns(o*.21+3.);vec3 dry=mix(bA,bB,hh(bid*5.)),gre=mix(bC,bD,hh(bid*4.));vG=mix(dry,gre,clamp(w.b*.62+hue*.75-.42+bK.z-.45*thin,0.,1.))*mix(mix(.30,1.05,thin),1.12+.22*thin,y);if(kNi>.01){vec3 g9=texture2D(gT,(o/${SIZE}.+.5)*${(N / (N + 1)).toFixed(6)}+${(.5 / (N + 1)).toFixed(6)}).rgb;vG*=1.+g9*g9*22.*min(kNi,1.);}vG=mix(vG,bE*mix(.75,1.55,y)*(1.-.30*min(kNi,1.)),thin*.62);vG=mix(vG,s0.rgb/max(s0.a,.01),smoothstep(.12,.8,s0.a)*.92);
        vec3 objectNormal=normalize(vec3(dr.x*.42-bend.x*.3,1.,dr.y*.42-bend.y*.3));`)
        .replace('#include <begin_vertex>', 'vec3 transformed=on>.5?tp:vec3(0.,-900.,0.);');
      Object.assign(sh.uniforms, { gT: { value: glT }, kNi: U.night, kSea: gU.kSea }); sh.vertexShader = sh.vertexShader.replace('varying vec3 vG;', 'varying vec3 vG;uniform sampler2D gT;uniform vec3 bE;uniform float kNi,kSea;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vY;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    }, .72); m.userData.key = 'lawn'; const q2 = new T.Mesh(geo, m); q2.frustumCulled = false; q2.receiveShadow = true; q2.userData.full = count; scene.add(q2); grassMeshes.push(q2);
  };
  lawn(30, 46000, .0085, 1, 0); lawn(92, 74000, .020, 1.04, 13);

  /* sea and waterhole */
  const wU = { wA: c3(), wB: c3(), wF: c3() };
  const water = (geo, o) => {
    const m = new T.ShaderMaterial({
      transparent: true, uniforms: { ...wU, kS: U.sky, sun: U.sun, time: U.time, hT: grassU.hT, wv: { value: wav }, farMap: U.farMap, farMat: U.farMat, lvl: { value: o.y }, calm: { value: o.calm } }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: SKY + `uniform vec3 sun,wA,wB,wF;uniform float time,lvl,calm;uniform sampler2D hT,wv,farMap;uniform mat4 farMat;varying vec3 p;
        float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${N})),0).r;}float hgt(vec2 w){vec2 u=(w/${SIZE}.+.5)*${N}.;if(u.x<0.||u.y<0.||u.x>${N}.||u.y>${N}.)return -9.;ivec2 i=ivec2(floor(u));vec2 f=fract(u);return mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+1),f.x),f.y);}
        float h1(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
        ${SH.SHORE}
        void main(){vec3 V=normalize(cameraPosition-p);float dist=length(cameraPosition-p),d=lvl-hgt(p.xz);vec2 q=p.xz;
        vec3 a=texture2D(wv,q*.021+time*vec2(.006,.0035)).xyz-.5,b=texture2D(wv,q*.057-time*vec2(.011,-.006)).xyz-.5,c0=texture2D(wv,q.yx*.17+time*vec2(.021,.017)).xyz-.5;float far=1./(1.+dist*.010),shal=mix(.35,1.,smoothstep(.1,2.5,d));
        vec2 sl=(a.xy*1.5+b.xy*1.25*far+c0.xy*.85*far*far)*mix(.62,.16,calm)*shal*mix(1.,far,.45);vec3 n=normalize(vec3(sl.x,1.,sl.y));float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F*=mix(1.,.72,smoothstep(60.,400.,dist));vec3 r=reflect(-V,n);r.y=abs(r.y)+.01;r=normalize(r);
        vec4 sp=farMat*vec4(p.x,p.y+.1,p.z,1.);vec2 su=sp.xy*.5+.5+sl*.004;float sh=1.;if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){float z9=sp.z*.5+.5-.001;if(dist>70.)sh=step(z9,texture2D(farMap,su).r);else{vec2 t9=su*vec2(textureSize(farMap,0))-.5,i9=floor(t9),f9=t9-i9;ivec2 e9=ivec2(i9);vec4 r9=step(vec4(z9),vec4(texelFetch(farMap,e9,0).r,texelFetch(farMap,e9+ivec2(1,0),0).r,texelFetch(farMap,e9+ivec2(0,1),0).r,texelFetch(farMap,e9+1,0).r));sh=mix(mix(r9.x,r9.y,f9.x),mix(r9.z,r9.w,f9.x),f9.y);}} // soft, and broken by the ripples
        vec3 body=mix(wA,wB,smoothstep(.05,5.,d));body=mix(body,vec3(.13,.12,.06),calm*.75)*(.45+.55*sh);body+=vec3(.05,.13,.10)*max(a.z,0.)*far*(1.-calm);
        vec3 c=mix(body,skyCol(r,sun)*mix(1.,.8,calm),F);float g=max(dot(r,sun),0.);c+=kS[5]*vec3(1.,1.15,1.35)*(pow(g,900.)*46.+pow(g,120.)*1.6)*sh;
        float fo=calm*smoothstep(.14,.0,d)*.12;if(calm<.5&&d<1.9){vec3 u9=surf9(q,d/.13,time);fo=min(1.,u9.x+u9.y);}
        float al=max(mix(mix(.15,.45,calm),.97,smoothstep(.0,mix(2.6,.8,calm),d)),max(fo,F));c=mix(c,wF*(.4+.6*sh),fo/max(al,.01)*.95);vec3 hz=normalize(vec3(-V.x,.012,-V.z));c=mix(c,skyCol(hz,sun)*.88,1.-exp(-pow(dist*.00115,1.6)));
        gl_FragColor=vec4(c,al*smoothstep(-.02,.06,d));}`
    }); const s = new T.Mesh(geo.rotateX(-Math.PI / 2), m); s.position.set(o.x || 0, o.y, o.z || 0); s.renderOrder = 2; scene.add(s); if (!o.calm) { gU.kSea = m.uniforms.lvl; gU.kFoam = m.uniforms.wF; } return s;
  };
  SEA.m = water(new T.CircleGeometry(2300, 96), { y: 0, calm: 0 }); const pool = water(new T.CircleGeometry(1, 48), { y: 0, calm: 1 }), hills = lit(new T.MeshStandardMaterial({ roughness: 1 })); hills.userData.key = 'hills';
  SH.mist(hills); for (const [a, d, r, h] of [[.45, 760, 170, 105], [.95, 900, 230, 130], [2.35, 820, 180, 120], [2.62, 1050, 240, 160], [3.35, 980, 260, 125], [5.35, 780, 150, 80]]) {
    const m = new T.Mesh(SH.hill(a, r, h, noise, ridge), hills); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(m);
  }
  /* what drifts in the air: snow, ash, dust, fireflies. All of it moves on the graphics card */
  const airU = { eye: grassU.eye, time: U.time, ac: c3(), av: c3(), as: { value: 0 }, h: { value: 1 } }, airG = new T.BufferGeometry(); { const p = new Float32Array(1500 * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random(); airG.setAttribute('position', new T.BufferAttribute(p, 3)); }
  const airM = new T.Points(airG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: airU, vertexShader: 'uniform vec3 eye,av;uniform float time,as,h;varying float v;void main(){vec3 L=vec3(34.,16.,34.);vec3 q=position*L+av*time+vec3(sin(time*.9+position.y*40.),sin(time*.7+position.z*50.)*.4,cos(time*.8+position.x*40.))*.5;q=mod(q-eye+L*.5,L)-L*.5+eye;vec4 m=viewMatrix*vec4(q,1.);float d=-m.z;v=smoothstep(.6,2.,d)*smoothstep(17.,11.,d)*(.55+.45*sin(time*3.+position.x*90.));gl_Position=projectionMatrix*m;gl_PointSize=clamp(as*(.6+position.y*.8)*h*1.1/max(d,.3),1.,14.);}', fragmentShader: 'uniform vec3 ac;varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(ac,smoothstep(1.,.2,r)*v);}' })); airM.frustumCulled = false; airM.renderOrder = 3; airM.visible = false; scene.add(airM);
  /* the volcano: a lake of lava in the top and smoke you can see from every beach */
  const fire = new T.Group(); { const n = 'float h1(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}uniform float time;varying vec2 q;';
    const lake = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { time: U.time }, vertexShader: 'varying vec2 q;void main(){q=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: n + SH.SHORE + LAKE }));
    lake.name = 'lake9'; const smoke = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 12).translate(0, .5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time, kS: U.sky }, vertexShader: 'varying vec2 q;uniform float time;void main(){q=uv;vec3 o=modelMatrix[3].xyz,r=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));float w=mix(16.,64.,uv.y);vec3 p=o+r*position.x*w+vec3(uv.y*uv.y*46.,uv.y*120.,uv.y*uv.y*30.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: n + 'uniform vec3 kS[6];void main(){vec2 p=vec2(q.x*2.6,q.y*4.-time*.10);float a=ns(p*1.6)*.5+ns(p*3.7+3.)*.3+ns(p*8.1)*.2,e=1.-abs(q.x-.5)*2.;float d=smoothstep(.30,.75,a*e*1.7+.12)*smoothstep(0.,.05,q.y)*smoothstep(1.,.45,q.y);vec3 c=mix(vec3(1.5,.34,.08),mix(vec3(.075,.06,.07),kS[0]*.7,q.y*.7)*(.7+.7*a),smoothstep(.0,.22,q.y+a*.08));gl_FragColor=vec4(c,d*.86);}' })); smoke.frustumCulled = false; smoke.renderOrder = 3; fire.add(lake, smoke); fire.visible = false; scene.add(fire); fire.userData = { lake, smoke }; }

  let lx = 1e9, lz = 1e9; // which trees are drawn in full
  /* makes the island called id (see biomes.js) from the number n: the ground, everything on it, the sky and the light */
  const make = (id, n) => {
    E.fresh?.(); SEA.set(0); ICE.on = 0; ICE.holes.length = 0; const was = [seed, loose]; loose = 0; survey(id, n); const B = LAND.b; for (const m of bag) { scene.remove(m); m.dispose?.(); } bag = []; still = [land0]; groups = []; solid.length = 0; LN.clear(); for (const k in cells) delete cells[k]; for (const k in loot) delete loot[k]; lx = 1e9;
    for (const [u, v] of [[gU.gA, B.grass[0]], [gU.gB, B.grass[1]], [gU.dK, B.dirt], [gU.sK, B.sand], [gU.rK, B.rock], [grassU.bA, B.blade[0]], [grassU.bB, B.blade[1]], [grassU.bC, B.blade[2]], [grassU.bD, B.blade[3]], [grassU.bK, B.lawn], [grassU.bE, B.dirt.map((v, i) => v * EARTH[i])], [wU.wA, B.water[0]], [wU.wB, B.water[1]], [wU.wF, B.foam]]) tint(u, v); gU.snow.value = B.snow; gU.lava.value = B.lava;
    for (const m of stones) m.color.setRGB(...B.stone); for (let i = 0; i < 6; i++) if (ta[i]) leafMat(i).color.setRGB(...B.leaf); bushM.color.setRGB(B.leaf[0] * .8, B.leaf[1] * .81, B.leaf[2]); palmM.color.setRGB(...B.palm); hills.color.setHex(B.far);
    cold(); paint(); if (S !== FIRST) seed = n + 5; rocks(); pebbles(); plant(); for (const k in barkM) barkM[k].color.setRGB(...B.bark);
    pool.position.set(POND.x, POND.y, POND.z); pool.material.uniforms.lvl.value = POND.y; pool.scale.set(POND.r + 6, 1, POND.r + 6); const a = B.air; airM.visible = !!a; if (a) { airG.setDrawRange(0, a.n); tint(airU.ac, a.c.map(v => v * a.glow)); tint(airU.av, a.v); airU.as.value = a.size; } const c = LAND.crater; fire.visible = !!c; if (c) { const { lake, smoke } = fire.userData; lake.position.set(c.x, c.y + .5, c.z); lake.scale.setScalar(c.r * 1.15); smoke.position.set(c.x, c.y, c.z); }
    E.air(B); E.bakeShadow(still, 170); [seed, loose] = was;
  };
  /* takes one thing out of the world: what you see, what you bump into, what the lens knows, and its shade */
  const zero = new T.Matrix4().makeScale(0, 0, 0); STAGE.uproot = t => {
    const l = loot[cell(t.x, t.z)], i = l ? l.indexOf(t) : -1; if (i < 0) return false; l.splice(i, 1); if (t.o) dropSolid(t.o); if (t.g) { const k = t.g.items.indexOf(t.it); if (k >= 0) t.g.items.splice(k, 1); lx = 1e9; } for (const [m, k] of t.at) if (m) { m.setMatrixAt(k, zero); m.instanceMatrix.addUpdateRange(k * 16, 16); m.instanceMatrix.needsUpdate = true; }
    if (t.mat && stones.includes(t.mat)) LN.drop(t.x, t.z); E.unshade(still, t.x, t.z, t.k === 'tree' || t.k === 'palm' ? 11 * t.s : 2.5 * t.s, t.k === 'tree' ? 5 * t.s : 2 * t.s); return true; }; STAGE.warm = () => { E.unshade(still, 0, 0, 1, 1); E.goneT = 1; E.mend(); }; STAGE.bits = [R.stoneA1, R.stoneB1, R.stoneC1]; STAGE.rock = mb3; STAGE.depth = depthOf; STAGE.sorts = () => [...groups.map(g => (g.lods[0] || []).map(m => [m.geometry, m.material, m.customDepthMaterial])), ...palmG.map(q => [[q, palmM]])];
  const update = (cam) => {
    grassU.eye.value.copy(cam); airU.h.value = E.H || 720; if (Math.hypot(cam.x - lx, cam.z - lz) < 3) return; lx = cam.x; lz = cam.z;
    for (const f of groups) { const c = f.lods.map(() => 0); for (const it of f.items) { const d = Math.hypot(it.x - lx, it.z - lz); if (d > f.d1) continue; const l = Math.min(d < f.d0 ? 0 : 1, f.lods.length - 1); for (const m of f.lods[l]) m.setMatrixAt(c[l], it.m); c[l]++; } f.lods.forEach((L, i) => L.forEach(m => { m.count = c[i]; m.instanceMatrix.needsUpdate = true; })); }
  };
  return { update, make, hT, glow, erupt, get flows() { return flows; }, relight: () => { E.air(LAND.b); E.bakeShadow(still, 170); }, lawns: grassMeshes, trees: !!trees, trail };
}
export const anyLand = (not = []) => { const l = biomes.filter(k => !not.includes(k)); return [l[Math.random() * l.length | 0], 1 + Math.random() * 1e9 | 0]; };
/* where the grass gives way so you can see the animal you hunt: foot of the animal and how far open, and how wide. Set by prey.js */
export const HUNT = { kQ: { value: [new T.Vector4(), new T.Vector4()] }, kR: { value: [1, 1] }, kT: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, 0)) } }; // kT: where you were in the last second and a half, x z how much, size (trail.js)
export const free4all = () => { loose = 1; };
