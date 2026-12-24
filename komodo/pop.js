// What your always-on powers do, made visible: when one fires, its icon pops up over the power bar for a moment.
// Also the venom marks over an animal and the thin charge bar under stamina. All of it is made once and used again.
import { MUT, RARE, icon } from './powers.js';
import * as A from './sound.js';
const $ = i => document.getElementById(i), LIFE = .8, ORDER = [1, 2, 0, 3];
let G, me; const slots = [], last = {}; let full = 0;
export function init(g) { G = g; me = g.me; const p = document.createElement('div'); p.id = 'pops'; for (let i = 0; i < 4; i++) { const e = document.createElement('i'); p.append(e); slots.push({ e, t: 9, id: '' }); } $('act').append(p); const c = document.createElement('div'); c.id = 'chg'; c.hidden = true; c.append(document.createElement('b')); $('st').closest('.v').after(c); }
export const clear = () => { for (const k in last) delete last[k]; for (const s of slots) if (s.t < LIFE) { s.t = 9; s.e.style.opacity = 0; } };
/* id: the power that just did something. gap: how many seconds until it may show again. A key power flashes on its own key */
export function pulse(id, gap = .6) {
  const now = G.time(), m = me.mut?.find(q => q.id === id); if (!m || !G.playing() || now - (last[id] ?? -99) < gap) return; last[id] = now;
  if (MUT[id][4]) { $('powers').querySelector(`[data-p="${id}"]:not(.pas)`)?.animate?.([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.2)', filter: 'brightness(1.9)' }, { transform: 'none', filter: 'none' }], 380); return; }
  const s = slots.find(q => q.id === id && q.t < LIFE) || ORDER.map(i => slots[i]).find(q => q.t >= LIFE) || slots.reduce((a, b) => b.t > a.t ? b : a); if (s.id !== id) { s.id = id; s.e.style.cssText = `background-image:url(komodo/icons.jpg);${icon(id)}`; } s.e.style.setProperty('--f', RARE[m.r][1]); s.t = 0;
}
export function step(dt) {
  for (const s of slots) if (s.t < LIFE) { s.t += dt; const u = s.t / LIFE, k = u < .14 ? .5 + .8 * u / .14 : u < .34 ? 1.3 - .3 * (u - .14) / .2 : 1; s.e.style.opacity = u >= 1 ? 0 : u > .72 ? (1 - u) / .28 : Math.min(1, u * 12); s.e.style.transform = `scale(${k.toFixed(3)})`; }
  const has = me.mut?.some(m => m.id === 'overcharge'), c = $('chg'), v = Math.round(50 * (me.charge || 0)); if (c.hidden === !!has) c.hidden = !has; if (has && c._v !== v) { c._v = v; c.firstElementChild.style.transform = `scaleX(${v / 100})`; c.classList.toggle('full', v >= 100); if (v >= 100 && !full) { A.zap(.6); pulse('overcharge'); } full = v >= 100; }
}
/* Lucky bones: two dice of bone tumble over what is left of the carcass */
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export function dice(X, project) { const q = me.dice; if (!q) return; const p = project(q.x, G.height(q.x, q.z) + 1.1, q.z); if (!p) return; const on = q.t < .8, u = Math.min(1, q.t / .8), a = Math.min(1, (1.7 - q.t) * 4); X.globalAlpha = Math.max(0, a);
  for (let i = 0; i < 2; i++) { const s = 34, n = on ? 1 + (Math.floor(q.t * 14 + i * 3) * 7 + i) % 6 : q.n[i], six = !on && q.win && n === 6, x = p[0] + (i ? 25 : -25), y = p[1] - 26 - Math.abs(Math.sin(u * 9.4 + i)) * 46 * (1 - u); X.save(); X.translate(x, y); X.rotate(on ? (1 - u) * (i ? 9 : -8) : i ? .10 : -.08); if (six) X.scale(1.15, 1.15); X.fillStyle = six ? '#ffd66b' : '#f3e7cc'; X.strokeStyle = '#1a0f08'; X.lineWidth = 3; X.beginPath(); X.roundRect(-s / 2, -s / 2, s, s, 8); X.stroke(); X.fill(); X.fillStyle = '#3a2412'; for (const k of PIPS[n]) { X.beginPath(); X.arc((k % 3 - 1) * 9.5, (Math.floor(k / 3) - 1) * 9.5, 3.4, 0, 7); X.fill(); } X.restore(); } X.globalAlpha = 1; }
/* a mad animal: a green swirl turns over its head */
const swirl = (X, q) => { const t = G.time() * 7, y = q[1] - 40; X.lineCap = 'round'; for (const [w, c] of [[6, '#1a0f08c0'], [3, '#b4ff3a']]) { X.lineWidth = w; X.strokeStyle = c; X.beginPath(); for (let i = 0; i <= 26; i++) { const a = i * .42 + t, r = 1.5 + i * .5; i ? X.lineTo(q[0] + Math.cos(a) * r, y + Math.sin(a) * r * .62) : X.moveTo(q[0] + Math.cos(a) * r, y + Math.sin(a) * r * .62); } X.stroke(); } };
/* venom marks: four small drops over the animal, filled ones are your bites */
export function over(X, b, q) { if (!q || b.dead) return; if (b.fool?.mad) swirl(X, q); if (!(b.vm > 0)) return; const y = q[1] - (b.shield > 0 ? 54 : 37), n = b.vm, a = Math.min(1, (b.vmT - G.time()) * 1.5); if (a <= 0) return; X.globalAlpha = a; for (let i = 0; i < 4; i++) { X.beginPath(); X.arc(q[0] + (i - 1.5) * 15, y, i < n ? 5.4 : 4, 0, 7); X.lineWidth = 3; X.strokeStyle = '#1a0f08d0'; X.stroke(); X.fillStyle = i < n ? '#a6f03a' : '#1a0f0890'; X.fill(); } X.globalAlpha = 1; }
