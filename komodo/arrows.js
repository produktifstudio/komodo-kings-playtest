// The red arrows round the middle of the screen: an enemy that wants to hurt you and that you cannot see. On a phone you tap one and the lens turns to him.
import * as T from 'three';
import { clamp } from './island.js';
import { In } from './input.js';
import * as AS from './aside.js';
const { sin, cos, abs, max, min, hypot: hyp, atan2, PI } = Math, V = new T.Vector3(), turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; };
const HOT = new Set(['fight', 'aim', 'rush', 'mark', 'dive', 'stalk', 'pounce', 'swipe', 'away']);
export const list = []; // what is drawn now: { b, x, y, r }
let box = [0, 0, 0, 0], spin = null, eye, G; export const init = g => { G = g; };
/* where your own body is on the screen, from its bones */
function mine(body, cam, fw, fh) { const r = [9e9, 9e9, -9e9, -9e9]; body.in.updateWorldMatrix(true, false); for (const i in body.b) { V.setFromMatrixPosition(body.b[i].matrixWorld).project(cam); if (V.z > 1) continue; const x = (V.x * .5 + .5) * fw, y = (.5 - V.y * .5) * fh; r[0] = min(r[0], x); r[1] = min(r[1], y); r[2] = max(r[2], x); r[3] = max(r[3], y); } return r[2] > r[0] ? r : [0, 0, 0, 0]; }
/* skip: says no to an enemy that is no danger. a giant always counts */
export function draw(X, fw, fh, o) {
  const { beasts, me, view, cam, body, time, dt, skip } = o; list.length = 0; eye = view; const phone = In.mode === 'touch'; let n = 0;
  for (const b of beasts) {
    const big = b.K.boss; if (b.dead || !b.K.dmg || big && (me.cam9 || b.state === 'down') || !big && skip(b) || !HOT.has(b.state)) { b.arr9 = 0; continue; }
    V.set(b.x, G.height(b.x, b.z) + (b.air || 0) + .5, b.z).project(cam); if (V.z < 1 && abs(V.x) < (big ? .84 : .96) && abs(V.y) < .94) continue; if (!n++) box = mine(body, cam, fw, fh);
    const a = turn(view.yaw, atan2(b.x - me.pos.x, b.z - me.pos.z)), wind = big && b.act ? 1 : 0, r = big ? (phone ? 1.25 : 1.5) * (1 + .16 * wind * sin(time * 15)) : 1, R = min(fw, fh) * .36, pad = 24 * r + 4, low = fh - (phone ? 30 : 158); let x = fw / 2 - sin(a) * R * 1.25, y = min(low, fh / 2 - cos(a) * R);
    if (!b.arr9 || abs(sin(a)) > .3) b.arr9 = sin(a) > 0 ? -1 : 1; // which side it takes when your body is in the way
    if (x > box[0] - pad && x < box[2] + pad && y > box[1] - pad && y < box[3] + pad) { if (box[3] + pad <= low) y = box[3] + pad; else x = b.arr9 < 0 ? box[0] - pad : box[2] + pad; }
    if (phone && y > fh - 185 - pad && x > fw - 270 - pad) x = max(box[2] + pad < fw - 270 - pad ? box[2] + pad : fw / 2, fw - 270 - pad); x = clamp(x, pad, fw - pad); list.push({ b, x, y, r: pad });
    X.save(); X.translate(x, y); X.rotate(-a); X.scale(r, r); X.globalAlpha = big ? .85 + .15 * sin(time * 15) : .6 + .4 * sin(time * 12); X.fillStyle = b.soon ? '#ffb02e' : '#ff4326'; X.strokeStyle = '#1a0f08'; X.lineWidth = 4; X.beginPath(); X.moveTo(0, -20); X.lineTo(17, 13); X.lineTo(0, 5); X.lineTo(-17, 13); X.closePath(); X.stroke(); X.fill(); X.restore();
    if (phone && big) G.tip('arrow', 'Something is behind you', 'Tap the red arrow to look at it');
  }
  if (spin) { const s = spin, k = min(1, (s.t += dt) / s.d), e = k * k * (3 - 2 * k); if (view.idle < .15 && s.t > dt * 1.5 || s.b.state === 'gone') spin = null; else { const w = turn(view.yaw, atan2(s.b.x - me.pos.x, s.b.z - me.pos.z)); view.yaw += w * (k < 1 ? (e - s.e) / (1 - s.e) : 1); view.idle = .3; AS.sync(view); s.e = e; if (k === 1) spin = null; } } // the shortest way round, soft at both ends. A finger that turns the picture stops it
}
/* a finger on an arrow: look at him */
export function tap(x, y) { let q = null, d = 34; for (const o of list) { const e = hyp(o.x - x, o.y - y) - o.r + 24; if (e < d) { d = e; q = o; } } if (!q) return false; spin = { b: q.b, t: 0, e: 0, d: .7 }; AS.look(eye); return true; }
