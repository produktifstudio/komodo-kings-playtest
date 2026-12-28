// Opening the cards of an egg or an evolution. Every card is a reel of powers that slows down and stops, and the frame climbs
// from Common up to what you really got. Plain cards run together and are quick. Good ones run alone, last, and slower each step.
import * as A from './sound.js';
import { RARE, IDS, icon } from './powers.js';
const $ = i => document.getElementById(i), LONG = [480, 720, 1350, 2100, 2800], rnd = (a, b) => a + Math.random() * (b - a), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let X, raf = 0, last = 0, glows = [], bits = [], white = 0, live = [];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join();

/* light behind the cards: turning rays, a ring and sparks */
function paint(t) {
  const c = $('rays'), dt = Math.min(.05, (t - last) / 1000 || .016); last = t; raf = 0; if (!X || $('pick').hidden) { clear(); return; }
  const w = c.width = innerWidth, h = c.height = innerHeight; X.globalCompositeOperation = 'lighter';
  for (const g of glows) {
    g.t += dt; const b = g.el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, up = Math.min(1, g.t * 5), stay = g.R > 2 ? .34 + .06 * Math.sin(g.t * 3) : 0, k = Math.max(stay, (g.R > 1 ? .8 : .35) * Math.exp(-g.t * 1.5)) * up, L = (g.R > 1 ? 300 + 130 * g.R : 230) * (.7 + .3 * up);
    if (k > .01) { const f = X.createRadialGradient(x, y, 40, x, y, L); f.addColorStop(0, `rgba(${g.c},${k})`); f.addColorStop(1, `rgba(${g.c},0)`); X.fillStyle = f; if (g.R > 1) { const n = 8 + g.R * 2; X.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + g.t * (i % 2 ? .22 : .16), s = .07 + .06 * (i % 3); X.moveTo(x, y); X.lineTo(x + Math.cos(a - s) * L, y + Math.sin(a - s) * L); X.lineTo(x + Math.cos(a + s) * L, y + Math.sin(a + s) * L); } X.fill(); } X.globalAlpha = .5; X.fillRect(x - L, y - L, L * 2, L * 2); X.globalAlpha = 1; }
    const q = g.t * (1.9 - .15 * g.R); if (q < 1) { X.strokeStyle = `rgba(${g.c},${(1 - q) * .9})`; X.lineWidth = 2 + 9 * (1 - q); X.beginPath(); X.arc(x, y, 110 + (220 + 120 * g.R) * (1 - (1 - q) ** 3), 0, 6.283); X.stroke(); }
  }
  bits = bits.filter(p => (p.t -= dt) > 0); for (const p of bits) { p.vy += 620 * dt; p.vx *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.min(1, p.t * 1.6), v = Math.atan2(p.vy, p.vx); X.fillStyle = `rgba(${p.c},${a})`; X.save(); X.translate(p.x, p.y); X.rotate(v); X.fillRect(-p.s * 2.4, -p.s / 2, p.s * 4.8, p.s); X.restore(); }
  if (white > .01) { X.fillStyle = `rgba(255,246,226,${white})`; X.fillRect(0, 0, w, h); white *= Math.exp(-dt * 6); }
  if (glows.some(g => g.t < 4 || g.R > 2) || bits.length || white > .01) raf = requestAnimationFrame(paint);
}
const wake = () => { X ||= $('rays').getContext('2d'); if (!raf) { last = performance.now(); raf = requestAnimationFrame(paint); } };
export function clear() { for (const r of live) r.dead = 1; live = []; glows = []; bits = []; white = 0; const c = $('rays'); if (X) X.clearRect(0, 0, c.width, c.height); for (const e of document.querySelectorAll('.slam')) e.remove(); }

/* the moment a card shows what it is */
export function land(el, R, quiet) {
  el.querySelector('.reel')?.remove(); el.classList.remove('back', 'hum'); el.classList.add('open'); if (!quiet) A.flip(R); if (calm()) return;
  const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, c = rgb(RARE[R][1]); glows.push({ el, R, c, t: 0 });
  for (let i = 0; i < [10, 22, 60, 120, 200][R]; i++) { const a = rnd(0, 6.283), v = rnd(140, 420 + 190 * R); bits.push({ x: x + Math.cos(a) * b.width * .4, y: y + Math.sin(a) * b.height * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, s: rnd(1.4, 2.4 + R * .7), t: rnd(.5, .9 + R * .22), c: R > 3 && i % 3 ? rgb(RARE[1 + i % 4][1]) : i % 4 ? c : '255,240,205' }); }
  if (R > 1) { const s = document.createElement('div'); s.className = 'slam'; s.textContent = RARE[R][0]; s.style.cssText = `left:${x / innerWidth * 100}%;top:${(b.bottom + 16) / innerHeight * 100}%;--r:${RARE[R][1]};--z:${1 + R * .16}`; $('pick').append(s); setTimeout(() => s.remove(), 1500 + R * 250); const k = $('cards'); k.style.setProperty('--kick', R * 3 + 'px'); k.classList.remove('kick'); void k.offsetWidth; k.classList.add('kick'); }
  if (R > 2) white = .08 + .09 * R; wake();
}

/* one reel. done() is called when it stops */
function spin(el, R, stop, done) {
  const n = 9 + R * 7, h = 92, box = document.createElement('div'), strip = document.createElement('div'), time = LONG[R], r = { dead: 0 }, t0 = performance.now(); box.className = 'reel'; let at = -1, tier = -1;
  for (let i = 0; i <= n; i++) { const s = document.createElement('s'); s.style.cssText = 'background-image:url(komodo/icons.jpg);' + (i === n && stop ? icon(stop) : icon(IDS[Math.random() * IDS.length | 0])); strip.append(s); } box.append(strip); el.append(box); el.classList.add('hum'); live.push(r);
  const step = t => { if (r.dead) return; const k = Math.min(1, (t - t0) / time), e = 1 - (1 - k) ** 3.2, p = e * n; strip.style.transform = `translateY(${-p * h}px)`; const q = Math.min(R, Math.floor(k * (R + 1) * 1.08)); if (q !== tier) { tier = q; el.style.setProperty('--q', RARE[q][1]); el.style.setProperty('--shake', 1 + q * 1.3 + 'px'); if (q) A.gong([q * 2 - 1, q * 2 + 1], .10 + q * .03); } if ((p | 0) !== at) { at = p | 0; A.rise(k * .7 + .1 * R * k); } if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); return setTimeout(done, time + (R > 1 ? 160 + 90 * R : 40));
}

/* all cards: plain ones side by side, then the good ones from worst to best. Returns the timers, so a key press can skip */
export function play(els, list, timers, end) {
  clear(); if (calm()) { els.forEach((el, i) => land(el, list[i].R)); end(); return; } els.forEach(el => el.classList.add('back'));
  const go = (i, next) => timers.push(spin(els[i], list[i].R, list[i].id, () => { land(els[i], list[i].R); next?.(); })), low = els.map((_, i) => i).filter(i => list[i].R < 2), top = els.map((_, i) => i).filter(i => list[i].R > 1).sort((a, b) => list[a].R - list[b].R), good = () => { const i = top.shift(); if (i === undefined) timers.push(setTimeout(end, 220)); else timers.push(setTimeout(() => go(i, good), 120)); };
  timers.push(setTimeout(() => { if (!low.length) { good(); return; } let left = low.length; low.forEach((i, j) => timers.push(setTimeout(() => go(i, () => { if (!--left) good(); }), j * 130))); }, 240));
}

/* the picture of the power you took flies to its place at the bottom of the screen */
export function fly(el, R, home) {
  const s = el?.querySelector('s,.fus'); if (!s || calm()) return; const a = s.getBoundingClientRect(), c = s.cloneNode(true); c.className += ' fly'; c.style.cssText += `;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;--r:${RARE[R][1]}`; document.body.append(c);
  requestAnimationFrame(() => { const b = home()?.getBoundingClientRect(), x = b?.width ? b.left + b.width / 2 : innerWidth / 2, y = b?.width ? b.top + b.height / 2 : innerHeight - 60, m = c.animate([{ transform: 'none' }, { transform: `translate(${(x - a.left - a.width / 2) * .3}px,${(y - a.top - a.height / 2) * .15 - 50}px) scale(1.25)`, offset: .35 }, { transform: `translate(${x - a.left - a.width / 2}px,${y - a.top - a.height / 2}px) scale(.62)` }], { duration: 560, easing: 'cubic-bezier(.5,0,.4,1)' }); m.onfinish = () => { c.remove(); const h = home(); if (h) { h.classList.remove('in9'); void h.offsetWidth; h.classList.add('in9'); } }; });
}
