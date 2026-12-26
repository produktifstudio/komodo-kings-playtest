// The streak: how many you killed without a pause. It stands right of your animal, in the free part of the picture, and it burns higher with every step.
// Numbers that burn: a small grid of heat rises from the shape of the number itself, so the digits are what is on fire.
// 96 by 88 cells, stretched by the browser. Patches of cold air drift up through the heat, that is what cuts it into tongues.
import * as A from './sound.js';
import { say as tr } from './input.js';
const W = 96, H = 88, FOOT = 70; // FOOT: the row the digits stand on
/* colours from cool to hot, for each step of a streak: edge, body, hot, core */
const HUE = [
  [[120, 22, 4], [232, 72, 10], [255, 158, 34], [255, 238, 170]],
  [[130, 20, 4], [244, 74, 8], [255, 174, 36], [255, 246, 190]],
  [[130, 4, 24], [250, 32, 40], [255, 126, 44], [255, 236, 170]],
  [[24, 30, 150], [36, 104, 255], [96, 204, 255], [238, 252, 255]],
  [[84, 12, 140], [196, 56, 250], [255, 164, 84], [255, 250, 220]] ];
const ramp = HUE.map(c => { const a = new Uint32Array(256), at = [30, 95, 165, 235], m = (p, q, t) => p + (q - p) * t; for (let i = 0; i < 256; i++) { let k = at.findIndex(q => i <= q); if (k < 0) k = 4; const p = c[Math.max(0, k - 1)], q = c[Math.min(3, k)], lo = k ? at[k - 1] : 0, t = Math.min(1, (i - lo) / ((at[k] ?? 255) - lo)), s = Math.min(1, Math.max(0, (i - 12) / 62)), al = 238 * s * s * (3 - 2 * s); a[i] = al << 24 | m(p[2], q[2], t) << 16 | m(p[1], q[1], t) << 8 | m(p[0], q[0], t); } return a; });
/* soft noise that repeats after 64 by 128 cells */
const NW = 64, NH = 128, cold = (() => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, n = new Float32Array(NW * NH); for (const [cx, cy, w] of [[8, 11, .62], [4, 5, .38]]) { const gw = NW / cx, gh = Math.round(NH / cy), g = Array.from({ length: gw * gh }, r), S = t => t * t * (3 - 2 * t); for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const u = x / cx, v = y / NH * gh, i = u | 0, j = v | 0, a = S(u - i), b = S(v - j), G = (p, q) => g[(q % gh) * gw + p % gw]; n[y * NW + x] += w * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b); } } for (let i = 0; i < n.length; i++) { const v = Math.min(1, Math.max(0, (n[i] - .22) / .56)); n[i] = v * v; } return n; })();
function fire(canvas) {
  canvas.width = W; canvas.height = H; const X = canvas.getContext('2d'), img = X.createImageData(W, H), px = new Uint32Array(img.data.buffer), mc = document.createElement('canvas'); mc.width = W; mc.height = H; const M = mc.getContext('2d', { willReadFrequently: true });
  let a = new Float32Array(W * H), b = new Float32Array(W * H), fuel = [], t = 0, n = 0, clean = true, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, dots = [];
  return {
    /* what burns: any short text, size in cells */
    shape(text, size, font) { M.clearRect(0, 0, W, H); M.font = `800 ${size}px ${font}`; M.textAlign = 'center'; M.fillStyle = M.strokeStyle = '#fff'; M.lineWidth = 7; M.lineJoin = 'round'; M.strokeText(text, W / 2, FOOT); M.fillText(text, W / 2, FOOT); const d = M.getImageData(0, 0, W, H).data; fuel = []; for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 100) fuel.push(i); },
    /* tall: how high the flames go, 0 to 1. hue: 0 to 4. gust: 1 when a kill blows into it */
    step(dt, tall, hue, gust = 0) {
      if (tall <= 0 && clean) return; t += dt; if (t < 1 / 36) return; t = Math.min(t - 1 / 36, 1 / 36); n++;
      const hot = 165 + 70 * Math.min(1, tall + gust), oy = n * 3.1 | 0, ox = Math.sin(n * .021) * 9 + 32 | 0; if (tall > 0) for (let k = 0; k < fuel.length; k++) { const i = fuel[k], q = cold[((i / W | 0) + (n * 2.3 | 0) & 127) * NW + (i % W * 2 + n & 63)]; const v = hot * (1.08 - .8 * q); if (a[i] < v) a[i] = v; }
      const q9 = Math.min(1, tall + gust * .35), cool = 33 - 24 * q9, loss = .9 + 26 * (1 - q9) ** 2; let live = 0; /* loss: what a flame loses on its way up. It decides how high it gets */
      for (let y = 0; y < H; y++) { const h = Math.max(0, FOOT - 22 - y) / (FOOT - 22), row = (y + oy & 127) * NW, bend = (y + (oy >> 1) + 40 & 127) * NW, up = Math.min(2, H - 1 - y) * W, up2 = Math.min(3, H - 1 - y) * W, k = cool * (.5 + 1.2 * h), g = loss + 22 * h * h * h, pull = h > .05 && y % 6 < 2 ? 1 : 0; for (let x = 3, i = y * W + 3; x < W - 3; x++, i++) { const z = cold[bend + (x + 20 & 63)], s = i + up + (z > .52 ? 1 : z < .16 ? -1 : 0) + (pull ? x > W / 2 ? 1 : -1 : 0), v = (a[s] * 1.7 + a[s - 1] + a[s + 1] + a[i + up2]) * .2115 - k * cold[row + (x + ox & 63)] - g; b[i] = v > 0 ? v : 0; if (v > 10) live = 1; } }
      [a, b] = [b, a]; const C = ramp[hue]; for (let i = 0; i < W * H; i++) px[i] = C[a[i] > 255 ? 255 : a[i] | 0]; X.putImageData(img, 0, 0);
      if (tall > .3 && rnd() < tall * .35 + gust * .5 && fuel.length) { const i = fuel[rnd() * fuel.length | 0]; dots.push({ x: i % W, y: (i / W | 0) - 4, u: .9 + rnd() * 1.1, w: rnd() * 6, t: 0, d: 14 + rnd() * 16 }); }
      for (let i = dots.length - 1; i >= 0; i--) { const q = dots[i]; if (++q.t > q.d) { dots.splice(i, 1); continue; } q.y -= q.u; q.x += Math.sin(q.w + q.t * .35) * .55; const k = 1 - q.t / q.d, c = HUE[hue][k > .5 ? 3 : 2]; X.fillStyle = `rgba(${c},${Math.min(1, k * 1.6)})`; X.fillRect(q.x, q.y, 1.1, 1.1); }
      clean = !live && tall <= 0; if (clean) { a.fill(0); b.fill(0); dots.length = 0; X.clearRect(0, 0, W, H); }
    } };
}

/* ---------- what stands on the screen ---------- */
export const STEP = { 3: 'Feeding spree', 6: 'Rampage', 10: 'Unstoppable', 18: 'Island terror', 25: 'Living legend' };
/* what a step gives. After 25 every fifth animal is a Frenzy. The egg comes once a day */
const GIFT = { 3: 'Full stamina', 6: 'Frenzy', 10: 'Healing', 18: 'Powers ready', 25: 'A power egg' }; export const gift = n => n === 25 && me.loot?.leg === me.day ? 'Frenzy' : GIFT[n] || (n > 25 && n % 5 === 0 ? 'Frenzy' : '');
const AT = [0, 3, 6, 10, 18, 25], TALL = [.10, .20, .45, .68, .85, 1], $ = i => document.getElementById(i), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), level = n => { let s = 0; while (AT[s + 1] && n >= AT[s + 1]) s++; return s; };
let G, me, E = null, F = null, tag = '', was = 0, gust = 0, fall = 0, wild = 0, news = '', newT = 0; export const init = g => { G = g; me = g.me; };
const make = () => { const e = $('combo'); e.innerHTML = '<canvas></canvas><div class="n"><b class="o"></b><b class="f"></b></div><div class="t"><b></b></div><i></i><em></em>'; const q = s => e.querySelector(s); E = { e, c: q('canvas'), n: q('.n'), o: q('.o'), f: q('.f'), t: q('.t b'), i: q('i'), x: q('em') }; F = fire(E.c); };
const calm = () => !!G.saved.d.steady, kick = (e, k, o) => e.animate?.(k, o);
/* one more. The number jumps, the fire blows up, and every note is one higher than the last */
/* the promise under the number: how many more until the next gift */
const soon = n => { for (let i = 1; i < 9; i++) if (gift(n + i)) return `${i} more: ${gift(n + i)}`; return ''; };
export function kill(n, gift = '') {
  if (n < 2) { me.sx9 = 0; me.sb9 = 0; return; } A.gong([14 + (n < 10 ? n : 10 + (n - 10 >> 1))], .05 + .004 * Math.min(12, n)); gust = 1; fall = 0; if (!E) make(); if (!calm()) kick(E.n, [{ transform: 'scale(1.5) rotate(-5deg)' }, { transform: 'scale(.93) rotate(1deg)', offset: .5 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  const d = G.saved.d; if (!me.lab && n > (d.streak || 0)) { if ((d.streak || 0) >= 5 && !me.sb9) { me.sb9 = 1; gift = gift ? 'New best, ' + gift[0].toLowerCase() + gift.slice(1) : 'New best'; } d.streak = n; } if (gift) { news = gift; newT = 2.4; } }
/* n: the streak, left: how much of its time is left, mult: what it does to your XP, sk: a word about something you just did well, mad: frenzy */
export function step(dt, n, left, mult, mad, sk) {
  newT -= dt; const hold = G.waits();
  gust = Math.max(0, gust - dt * 3.2); if (was > 1 && n < 2) { fall = was >= 5 ? 1.7 : .35; wild = was; } const on = n > 1; if (!on && !sk && !mad && fall <= 0) { if (tag) { tag = ''; if (E) { E.e.className = 'hud'; for (const q of [E.o, E.f, E.i, E.x]) q.textContent = ''; } } was = n; if (E) F.step(dt, 0, 0); return; }
  if (!E) make(); if (n !== was) { if (on) F.shape(String(n), n > 99 ? 24 : 32, '"Barlow Condensed","Arial Narrow",sans-serif'); G.saved.save?.(); } was = n; fall -= dt; const s = on ? level(n) : fall > 0 ? level(wild) : 0, name = STEP[AT[s]] || 'Combo';
  const a = on ? String(n) : fall > 0 && wild >= 5 ? String(wild) : '', b = sk || (on ? name : fall > 0 && wild >= 5 ? 'Streak over' : mad ? 'Frenzy' : ''), c = on ? newT > 0 ? news : mad ? 'Frenzy' : soon(n) || mult > 1 ? soon(n) || `x${mult.toFixed(2).replace(/\.?0+$/, '')} XP` : '' : fall > 0 && wild >= 5 && me.sx9 ? `+${Math.round(me.sx9)} XP` : '', hurry = on && !hold && me.comboT < 3.5, k = [a, b, c, s, hurry, on, mad, hold].join('|');
  if (k !== tag) { tag = k; E.e.className = `hud s${s}${hold ? ' hold' : ''}${a ? '' : ' bare'}${on ? '' : ' over'}${hurry ? ' hurry' : ''}`; for (const [q, t] of [[E.o, a], [E.f, a], [E.i, tr(b)], [E.x, tr(c)]]) if (q.textContent !== t) q.textContent = t; }
  if (on) E.t.style.transform = `scaleX(${clamp(left)})`; if (!calm()) F.step(dt, on ? clamp(TALL[s] * (.55 + .45 * smooth9(left)) + (mad ? .3 : 0)) : 0, Math.max(0, s - 1), gust); }
const smooth9 = v => { const t = clamp(v / .45); return t * t * (3 - 2 * t); };
export const clear = () => { newT = 0; was = 0; fall = 0; tag = ''; gust = 0; if (E) { E.e.className = 'hud'; E.e.replaceChildren(); E = null; F = null; } };
