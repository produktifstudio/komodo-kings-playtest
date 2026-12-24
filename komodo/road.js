// The way of a car over the whole island, on a grid of 4 metres. A driver who only looks a few metres ahead goes up and down the beach below a cliff for ever.
import { height, wet, slope, clear } from './island.js';
const N = 70, C = 4, UP = .55, INF = 1e9, { hypot: hyp, abs, min } = Math, X = i => (i % N - N / 2 + .5) * C, Z = i => ((i / N | 0) - N / 2 + .5) * C, cell = (x, z) => { const a = Math.floor(x / C + N / 2), b = Math.floor(z / C + N / 2); return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a; };
/* what a cell costs: 0 not looked at yet, 255 no way. Looked at again for every new car, because trees fall and islands change */
const price = new Uint8Array(N * N), high = new Float32Array(N * N), look = i => { const x = X(i), z = Z(i), s = Math.max(slope(x, z), slope(x - 1.3, z), slope(x + 1.3, z), slope(x, z - 1.3), slope(x, z + 1.3)) /* a lip in between counts too */; high[i] = height(x, z); return price[i] = wet(x, z) > -.12 || s > .75 || !clear(x, z, .9) ? 255 : (s > .5 ? 3 : s > .35 ? 2 : 1) + (clear(x, z, 1.4) ? 0 : 4) /* between trees only when there is no other way */; }, cost = i => price[i] || look(i);
export const fresh = () => price.fill(0);
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1], step = (i, k) => { const x = i % N + DX[k], z = (i / N | 0) + DZ[k]; return x < 0 || z < 0 || x >= N || z >= N ? -1 : z * N + x; };
/* the open cell at a place, or the best one beside it */
const open = (x, z, f) => { const i = cell(x, z); if (i < 0) return -1; let b = -1, bs = INF; const h = height(x, z); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const x9 = i % N + u, z9 = (i / N | 0) + v; if (x9 < 0 || z9 < 0 || x9 >= N || z9 >= N) continue; const q = z9 * N + x9, r = hyp(X(q) - x, Z(q) - z), s = (f ? f[q] >= INF : cost(q) === 255) || abs(high[q] - h) > .8 + UP * r /* on the other side of a cliff */ ? INF : r; if (s < bs) { bs = s; b = q; } } return b; };
/* how far every cell is from (x, z). more: what a cell costs besides, 1 is nothing */
const bins = Array.from({ length: 512 }, () => []);
export function field(f, x, z, more) {
  f ||= new Float32Array(N * N); f.fill(INF); const s = open(x, z); if (s < 0) return f; f[s] = 0; bins[0].push(s); let n = 1; for (let d = 0; n > 0; d++) { const l = bins[d & 511]; while (l.length) { const i = l.pop(); n--; if (f[i] !== d) continue; for (let k = 0; k < 8; k++) { const j = step(i, k); if (j < 0) continue; const c = cost(j); if (c === 255 || abs(high[j] - high[i]) > UP * C * (k & 1 ? 1.4 : 1)) continue; const e = d + Math.round((k & 1 ? 7 : 5) * min(12, c * (more ? more(X(j), Z(j)) : 1))); if (e < f[j]) { f[j] = e; bins[e & 511].push(j); n++; } } } } return f;
}
/* metres of easy ground from there to (x, z), null: no way */
export const reach = (f, x, z) => { const i = open(x, z); return i >= 0 && f[i] < INF ? f[i] / 1.25 : null; };
/* from (x, z) down the numbers: the farthest place on the way that he can drive to in a straight line. null: there is no way */
export function next(f, x, z) {
  let i = open(x, z, f), best = null; if (i < 0 || f[i] >= INF) return null; for (let n = 0; n < 5; n++) { let b = i; for (let k = 0; k < 8; k++) { const j = step(i, k); if (j >= 0 && f[j] < f[b] && abs(high[j] - high[i]) <= UP * C * (k & 1 ? 1.4 : 1)) b = j; } if (b === i) break; i = b; const u = X(i), v = Z(i), m = Math.ceil(hyp(u - x, v - z) / 2); let ok = 1; for (let t = 1; t < m && ok; t++) { const x9 = x + (u - x) * t / m, z9 = z + (v - z) * t / m, c = cell(x9, z9); if (c < 0 || cost(c) === 255 || !clear(x9, z9, 1.3)) ok = 0; } if (!best || ok) best = [u, v]; if (!ok) break; } return best || [X(i), Z(i)];
}
