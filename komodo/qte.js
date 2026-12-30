// The struggles: short moments where you fight with your keys. Mash, roll side to side, or hit the beat.
import { clamp, mix, smooth, rnd } from './island.js';
import * as A from './sound.js';
import { say as tr, cap as keyName } from './input.js';
let G, me; export const init = g => { G = g; me = g.me; };
/* q: what is going on now. kind: mash, roll or beat */
export let q = null; export const on = () => !!q, clear = () => { q = null; };
export function start(o) { if (q || me.fake || !G.playing()) return false; q = { kind: 'mash', title: '', need: 8, n: 0, t: 0, d: 3, side: 0, pop: 0, bad: 0, drain: .9, hits: 0, ...o }; if (q.kind === 'beat') { q.k = 0; q.v ||= 1.35; } G.stop(.12); A.gong([2, 5], .12); return true; }
/* a struggle with an animal is something special: one, then none for REST seconds. Giants, Kings, machines and Jaka do not count */
const REST = 50; export const rests = (s = REST) => { me.rest9 = s; }, may = () => !q && !(me.qcool > 0) && !(me.rest9 > 0);
/* an animal clearly larger than you. Anything else goes down from your bites alone */
export const larger = b => b.K.r * b.size > .62 * me.size;
const done = ok => { const o = q; q = null; me.qcool = .35; if (o.wild) rests(); (ok ? o.win : o.lose)?.(o); if (ok) A.gong([4, 7, 9], .16); };
/* a key: Space, KeyA or KeyD. Returns true when it was used */
export function key(k) {
  if (!q || q.t < .12) return !!q; if (q.kind === 'mash') { if (k !== 'Space') return false; q.n++; q.pop = 1; q.tap?.(q); A.bite(); G.shake(.3); }
  if (q.kind === 'roll') { const s = k === 'KeyA' ? -1 : k === 'KeyD' ? 1 : 0; if (!s) return k === 'Space'; if (s !== q.side) { q.side = s; q.n++; q.pop = 1; q.tap?.(q); A.whoosh(); G.shake(.35); } else q.bad = .5; }
  if (q.kind === 'beat') { if (k !== 'Space') return false; const e = Math.abs(q.k - 1); if (e < .20) { q.n++; q.pop = 1; q.perfect = e < .07; q.tap?.(q); q.k = -.18; q.v *= 1.07; } else { q.miss = (q.miss || 0) + 1; q.bad = 1; q.k = -.25; A.hiss(.3, .15, 500); if (q.miss > (q.lives ?? 2)) { done(false); return true; } } }
  if (q && q.n >= q.need) done(true); return true;
}
export function step(dt) { me.qcool = Math.max(0, (me.qcool || 0) - dt); me.rest9 = Math.max(0, (me.rest9 || 0) - dt); if (!q) return; const Q = q; if (Q.b && (Q.b.state === 'gone' || Q.b.dead)) { q = null; return; } Q.t += dt; Q.pop = Math.max(0, Q.pop - dt * 5); Q.bad = Math.max(0, Q.bad - dt * 3); Q.step?.(dt, Q); if (q !== Q) return; if (Q.kind === 'beat') { Q.k += dt * Q.v; if (Q.k > 1.24) { Q.k = -.2; Q.bad = 1; Q.miss = (Q.miss || 0) + 1; if (Q.miss > (Q.lives ?? 2)) done(false); } } else if (Q.kind === 'mash') Q.n = Math.max(0, Q.n - dt * Q.drain); if (q === Q && Q.t > Q.d && Q.kind !== 'beat') done(false); }
/* all struggles sit at the bottom, below your animal. The powers step aside for them */
export const low = h => h - (h < 480 ? 46 : 62);
export function draw(X, w, h, label, time) {
  if (!q) return; const x = w / 2, y = low(h) - (q.kind === 'beat' ? 34 : 0), W = 250, S = h < 480; if (q.title && !S) label(q.title, x, y - (q.kind === 'roll' ? 28 : 58), 34 + q.pop * 6, q.color || '#ffd66b'); if (q.title && S && q.kind === 'beat') label(q.title, x - 118, y + 44, 20 + q.pop * 3, q.color || '#ffd66b');
  const pill = (a, b, c, d, f) => { X.fillStyle = f; X.beginPath(); X.roundRect(a, b, c, d, d / 2); X.fill(); }, cap = (t, a, b, on) => { const s = 46 * (on ? 1.14 : 1); X.fillStyle = on ? '#ffd66b' : '#1c1009e0'; X.strokeStyle = '#ffd66b'; X.lineWidth = 2.5; X.beginPath(); X.roundRect(a - s / 2, b - s / 2, s, s, 11); X.fill(); X.stroke(); X.lineWidth = 0; X.font = '900 24px "Barlow Condensed","Arial Narrow",sans-serif'; X.fillStyle = on ? '#1c1009' : '#fff4df'; X.fillText(keyName(t), a, b + 1); };
  if (q.kind === 'beat') { const r = 34, k = q.k; X.lineWidth = 7; X.strokeStyle = '#1c1009c0'; X.beginPath(); X.arc(x, y, r, 0, 7); X.stroke(); X.lineWidth = 4; X.strokeStyle = q.bad > .3 ? '#ff5a3a' : '#ffd66b'; X.beginPath(); X.arc(x, y, r + q.pop * 7, 0, 7); X.stroke(); if (k > 0) { X.lineWidth = 5; X.strokeStyle = '#fff'; X.globalAlpha = clamp(k * 1.6); X.beginPath(); X.arc(x, y, r + (1 - k) * 95 > 4 ? r + (1 - k) * 95 : 4, 0, 7); X.stroke(); X.globalAlpha = 1; } label(keyName('Space'), x, y + 1, 18, '#fff4df'); for (let i = 0; i < q.need; i++) { X.fillStyle = i < q.n ? '#ffd66b' : '#ffffff38'; X.beginPath(); X.arc(x + (i - (q.need - 1) / 2) * 20, y + r + 24, 6, 0, 7); X.fill(); } return; }
  if (q.kind === 'roll') { const nx = -q.side || -1, b = .5 + .5 * Math.sin(time * 16); cap('A', x - 150, y + 9, nx < 0 && b > .3); cap('D', x + 150, y + 9, nx > 0 && b > .3); } else if (!S) label(tr('Mash Space'), x, y - 24, 22, '#fff4df', .65 + .35 * Math.sin(time * 24));
  pill(x - W / 2 - 4, y - 4, W + 8, 26, '#1a0f08d8'); if (q.n > .05) pill(x - W / 2, y, Math.max(18, W * clamp(q.n / q.need)), 18, q.color || '#ffc65a'); const left = clamp(1 - q.t / q.d); X.fillStyle = left < .3 ? '#ff5a3a' : '#fff4df99'; X.fillRect(x - W / 2, y + 30, W * left, 4); if (S) label((q.title || '') + (q.kind === 'mash' ? (q.title ? '   ' : '') + tr('Mash Space') : ''), x, y + 10, 20 + q.pop * 3, '#fff4df'); // a phone has no room above the bar
}
