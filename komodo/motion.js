// How real people walk, run and stand: recorded steps (Microsoft Rocketbox, MIT), sampled by tools/people/motion.py into motion.bin. jakabody.js and people.js ask for the
// curves at a speed and a phase, gait.js plants the feet. Without the file on() is false, and both of them move by their old formulas.
const { sin, cos, min, max, sqrt, exp } = Math, CH = 26, USE = 24, GO = ['walk0', 'walk1', 'walk2', 'run0', 'run1', 'run2'];
let D = null, V = null, L0 = .895;
export const on = () => !!D;
/* the waves of a clip written out once as a table: m the middle of every curve, tb what swings round it at n places of the cycle (and the first place again at the end) */
const bake = (c, n) => { const w = 1 + 2 * c.h, a = c.a; c.n = n; c.m = new Float32Array(USE); c.tb = new Float32Array((n + 1) * USE); for (let i = 0; i < USE; i++) { c.m[i] = a[i * w]; for (let j = 0; j <= n; j++) { let s = 0; for (let k = 1; k <= c.h; k++) { const x = j / n * 6.283185307 * k; s += a[i * w + 2 * k - 1] * cos(x) + a[i * w + 2 * k] * sin(x); } c.tb[j * USE + i] = s; } } c.a = null; return c; };
export async function load(u = 'komodo/motion.bin') {
  try { const r = await fetch(u); if (!r.ok) return 0; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = {}; if (J.v !== 1 || J.ch !== CH) return 0; let at = 4 + n; for (const k in J.clips) { const c = J.clips[k], w = 1 + 2 * c.h, q = new Int16Array(b, at, CH * w); at += CH * w * 2; o[k] = bake({ h: c.h, v: c.v, c: c.c, d: c.d, t: c.t, a: Float32Array.from(q, (v, i) => v * J.q[i / w | 0]), m: null, tb: null, n: 0 }, k === 'idle' ? 256 : 128); } if (GO.some(k => !o[k]) || !o.idle || !o.cool) return 0; L0 = J.leg; V = GO.map(k => o[k]); D = o; return 1; } catch { return 0; }
}
/* lays a clip into the middle m and the swing o: w how much of it, a how big the swing is, x where in the cycle (0..1) */
const lay = (g, x, w, a, m, o) => { const y = x * g.n, j = min(g.n - 1, y | 0), f = (y - j) * w * a, e = w * a - f, t = g.tb, q = g.m; for (let i = 0, p = j * USE; i < USE; i++, p++) { m[i] += q[i] * w; o[i] += t[p] * e + t[p + USE] * f; } };
/* somebody with other legs walks the same way at another speed: longer legs swing slower. i, u: which two gaits lie on both sides of this speed, and how far he is between them */
const at = { i: 0, u: 0, v: 0 }, find = (v, leg) => { v *= sqrt(L0 / leg); at.v = v; let i = 0; while (i < 4 && v > V[i + 1].v) i++; at.i = i; at.u = max(0, min(1, (v - V[i].v) / (V[i + 1].v - V[i].v))); return at; };
/* metres for two steps at this speed, and how much of them a foot stands */
export const stride = (v, leg) => { const a = find(v, leg), i = a.i, q = a.v, c = V[i].c + (V[i + 1].c - V[i].c) * a.u; return leg * (q < V[0].v ? max(.62, c * (.45 + .55 * q / V[0].v)) : q > V[5].v ? c + (q - V[5].v) * .28 : c); };
export const duty = (v, leg) => { const a = find(v, leg), i = a.i; return V[i].d + (V[i + 1].d - V[i].d) * a.u; };
/* the gait that belongs to a speed, 0 slow walk to 5 fast run. Follow this number softly: then nobody changes from walking into running within one picture */
export const gear = (v, leg) => { const a = find(v, leg); return a.i + a.u; };
/* the curves at phase ph (left foot down at 0) of gait g, see gear(): m gets the middle, o the swing, a times as big. What the numbers mean stands in tools/people/motion.py. cool: how much of the walk with an attitude */
export function walk(ph, g, a, m, o, cool = 0) { let x = ph * .159154943; x -= Math.floor(x); m.fill(0); o.fill(0); const i = max(0, min(4, g | 0)), e = max(0, min(1, g - i)), u = e * e * (3 - 2 * e), k = i < 2 ? cool * (i ? 1 - u : 1) : 0; lay(V[i], x, (1 - u) * (1 - k), a, m, o); if (u > 0) lay(V[i + 1], x, u * (i ? 1 : 1 - k), a, m, o); if (k > 0) lay(D.cool, x, i ? (1 - u) * k : k, a, m, o); }
/* ten seconds of standing, laid on top of o: he breathes and his weight goes over his feet. t in seconds, a how much of it */
export function stand(t, a, o) { const g = D.idle, x = t / g.t, y = (x - Math.floor(x)) * g.n, j = min(g.n - 1, y | 0), f = (y - j) * a, e = a - f, b = g.tb; for (let i = 0, p = j * USE; i < USE; i++, p++) o[i] += b[p] * e + b[p + USE] * f; }
/* something that follows softly: S[i] where it is, S[i + 1] how fast. It starts and stops without a jolt and never swings over. w: how quick, 2 / w seconds late. to moves with speed v */
export const soft = (S, i, to, w, dt, v = 0) => { const e = S[i] - to, s = S[i + 1] - v, j = s + w * e, k = exp(-w * dt); S[i] = to + (e + j * dt) * k; S[i + 1] = v + (s - w * j * dt) * k; return S[i]; };
