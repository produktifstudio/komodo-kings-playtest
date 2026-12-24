// The names over the animals and the hunters. A pack has one name: over its leader, or over the nearest one, and the others wear a small mark.
// Two different names never cover each other either: the nearer one stays, the other one becomes a mark until there is room.
import { clamp } from './island.js';
const hyp = Math.hypot, NEAR = 15, wide = new Map(); const all = [], dots = [], abs = Math.abs;
/* b: who, d: metres away, then what label() takes. mark: does it get one when the name is not shown */
export const want = (b, d, text, x, y, size, color, a, mark) => { if (text) all.push({ b, d, text, x, y, size, color, a, mark, s: d - (b.lead || b.alpha || b.gold || b.elite || b.K.car ? 9 : 0) - (b.K.car && b.state === 'aim' ? 30 : 0) /* who is about to shoot at you must have his name */ - (b.nm9 > .5 ? 3 : 0) + (b.dead ? 9 : 0) }); };
const width = (X, t, z) => { let w = wide.get(t); if (!w) { if (wide.size > 900) wide.clear(); X.font = '700 100px "Barlow Condensed","Arial Narrow",sans-serif'; wide.set(t, w = X.measureText(t).width / 100); } return w * z; };
export function draw(X, label, dt) {
  all.sort((a, b) => a.s - b.s); const on = []; for (const o of all) {
    const w = width(X, o.text, o.size) / 2 + 5, h = o.size * .55 + 2; let ok = 1; for (const q of on) if (q.b.title === o.b.title && !q.b.dead === !o.b.dead && hyp(q.b.x - o.b.x, q.b.z - o.b.z) < NEAR || abs(q.x - o.x) < q.w + w && abs(q.y - o.y) < q.h + h) { ok = 0; break; }
    if (ok) { o.w = w; o.h = h; on.push(o); } const b = o.b, k = b.nm9 = clamp((b.nm9 ?? ok) + (ok ? dt : -dt) * 7); // a name gives way before the next one is there, so they never show on top of each other
    if (k > .02 && (ok || k > .3)) label(o.text, o.x, o.y, o.size, o.color, o.a * k * (ok ? 1 : .6)); if (k < .98 && o.mark) dots.push([o, k]); } // marks last: never on top of a name
  for (const [o, k] of dots) { const y9 = o.y + 5; if (on.some(q => abs(q.x - o.x) < q.w + 6 && abs(q.y - y9) < q.h + 6)) continue; X.globalAlpha = o.a * (1 - k) * .85; X.fillStyle = o.color; X.strokeStyle = '#1a0f08cc'; X.lineWidth = 3; X.beginPath(); X.moveTo(o.x - 5, y9 - 3); X.lineTo(o.x + 5, y9 - 3); X.lineTo(o.x, y9 + 4); X.closePath(); X.stroke(); X.fill(); X.globalAlpha = 1; }
  all.length = 0; dots.length = 0;
}
