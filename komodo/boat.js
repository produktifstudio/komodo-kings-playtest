// Hunters who come on foot land from a rubber boat: it runs in from the sea, slides up the sand, and they jump over the side one after the other.
// Nobody on board is in the list of animals yet, they are only counted (see E9.aboard). Without open water in front of a beach they stand on the sand, like before.
import * as T from 'three';
import { lit } from './engine.js';
import { weld } from './gear.js';
import { V, clamp, mix, smooth, rnd, height, near, slope, clear } from './island.js';
import * as A from './sound.js';
import * as JE from './jeep.js';
const { sin, cos, abs, min, max, exp, hypot: hyp, atan2 } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z), boats = [], UP = V(0, 1, 0), q0 = new T.Quaternion(), q1 = new T.Quaternion();
let parts = null; const RUN = 26;
/* a fat ring of rubber that is open at the back, a floor, a board across the stern and a motor */
export function hull() {
  if (!parts) { const c = new T.CatmullRomCurve3([[-.74, .34, -1.95], [-.76, .34, -.6], [-.74, .37, .9], [-.46, .50, 1.85], [0, .60, 2.2], [.46, .50, 1.85], [.74, .37, .9], [.76, .34, -.6], [.74, .34, -1.95]].map(p => V(...p))), std = o => lit(new T.MeshStandardMaterial(o)), box = (w, h, d, x, y, z, rx = 0) => [new T.BoxGeometry(w, h, d), M4(x, y, z, rx)], cone = s => [new T.ConeGeometry(.255, .42, 14).rotateX(-1.571), M4(s * .74, .34, -2.14)];
    const rope = [1, -1].map(s => [new T.TubeGeometry(new T.CatmullRomCurve3([[-1.5, .60], [-1.0, .54], [-.5, .60], [0, .55], [.5, .62], [1.0, .57], [1.5, .72]].map(([z, y]) => V(s * (z > 1.2 ? .80 : .97), y, z))), 30, .014, 5), M4(0, 0, 0)]);
    parts = [[weld('boatT', [[new T.TubeGeometry(c, 54, .255, 14), M4(0, 0, 0)], cone(1), cone(-1)]), std({ color: 0x454b36, roughness: .62 })], [weld('boatF', [box(1.10, .06, 3.3, 0, .20, -.25), box(1.12, .42, .07, 0, .40, -1.78), box(1.2, .06, .24, 0, .50, -.35), box(1.2, .06, .24, 0, .50, .75)]), std({ color: 0x8a6a42, roughness: .85 })], [weld('boatM', [box(.26, .34, .36, 0, .80, -2.02), box(.11, .72, .14, 0, .30, -2.0), box(.05, .05, .62, .10, .86, -1.58, .12), ...rope]), std({ color: 0x1e2022, roughness: .5, metalness: .4 })]]; }
  const g = new T.Group(); for (const [geo, m] of parts) { const q = new T.Mesh(geo, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); } return g;
}
const KNEEL = { p: [0, .40, -.10], q: [.10, 0, 0], c: [.26, 0, 0], h: [-.22, 0, 0], l: [.15, .09, .24, 0], r: [-.13, .10, -.34, .8], m: [.12, .72, .36], n: [-.18, .62, .10], g: [-.10, .66, .16, -.35, .75, 0] },
  UPR = { p: [0, .82, -.04], q: [.20, 0, 0], c: [.22, 0, 0], h: [-.28, 0, 0], l: [.13, .09, .10, 0], r: [-.12, .09, -.08, 0], m: [.20, 1.02, .30], n: [-.20, 1.06, .02], g: [-.12, 1.02, .16, -.35, .8, 0] },
  SEATS = [[.36, 1.10, 1], [-.36, .95, -1], [.38, .10, 1], [-.38, -.05, -1], [.10, -1.05, 1], [-.36, -.95, -1]];
export const count = () => boats.reduce((n, b) => n + b.jp.men.length, 0);
export const live = () => boats;
/* where a boat can land: from you out to the coast in all directions, best where you look, near, with nothing between. Gives back x, z where the keel stops, and the direction to the sea */
export function lane() {
  let best = null; const X = me.pos.x, Z = me.pos.z; for (let i = -10; i <= 10; i++) { const w = i * .16 * (1 + abs(i) * .1), a = G.view.yaw + w + rnd(-.05, .05), s = sin(a), c = cos(a); let r = 34; if (height(X + s * r, Z + c * r) < .1) continue; while (r < 125 && height(X + s * r, Z + c * r) > -.12) r += 1.5; if (r >= 125) continue;
    const x = X + s * (r - 1.5), z = Z + c * (r - 1.5), v0 = -abs(abs(w) - .28) * 1.3 /* beside your own back, not behind it */ - abs(r - 46) * .014 + rnd(.12); if (best && v0 < best.v || slope(x - s * 4, z - c * 4) > .65 || !clear(x - s * 2, z - c * 2, .8) || !clear(x, z, 2.4)) continue;
    for (const k of [0, .4, -.4, .8, -.8]) { const S = sin(a + k), C = cos(a + k); let ok = 1; for (let t = 3; t < RUN + 3 && ok; t += 1.5) { const u = x + S * t, v = z + C * t; if (height(u, v) > (t < 7 ? -.10 : -.4)) ok = 0; else for (const o of near(u, v)) if (hyp(o.x - u, o.z - v) < o.r + 1.3) ok = 0; } if (!ok) continue; const v = v0 - min(3, JE.shut(x, z)) * .12 - abs(k) * .1; if (!best || v > best.v) best = { v, x, z, a: a + k }; break; }
  } return best;
}
/* men: fresh from hire(). Gives back true when they are on the water */
export function land(men, at) {
  const l = men.length && men.length <= SEATS.length && (at || lane()); if (!l) return false; const g = hull(), inn = new T.Group(), root = new T.Group(); inn.add(g); root.add(inn); G.E.scene.add(root);
  const b = { x: l.x + sin(l.a) * RUN, z: l.z + cos(l.a) * RUN, yaw: l.a + Math.PI, size: 1, state: 'boat', K: {}, body: { g: root, in: inn }, jp: { men: [], near: 1 }, l, v: 8.5, t: 0, gone: 0, pit: -.10, y: 0, wait: 0 };
  men.forEach((r, i) => { const n = G.beasts.indexOf(r); if (n >= 0) G.beasts.splice(n, 1); r.see = 0; r.jp = { s: SEATS[i][2], t: -1, at: SEATS[i] }; b.jp.men.push(r); }); boats.push(b); place(b, .001); A.engine(.7 * loud(b)); return true;
}
const loud = b => clamp(1.3 - hyp(b.x - me.pos.x, b.z - me.pos.z) / 75);
function place(b, dt) {
  const T9 = G.time(), f = sin(b.yaw), c = cos(b.yaw), wa = b.gone < 1 ? 1 - smooth(4, 0, b.left ?? 9) : 0, g0 = height(b.x + f * 1.4, b.z + c * 1.4), g1 = height(b.x - f * 1.4, b.z - c * 1.4), sea = .03 * sin(T9 * 2.1 + b.l.a * 9), y0 = max(sea - .13, g0 - .06), y1 = max(sea - .13, g1 - .06), p = -atan2(y0 - y1, 2.8) - .12 * clamp(b.v / 8.5) + (b.v > 4 ? .035 * sin(T9 * 9) : .008 * sin(T9 * 1.7)); b.pit = mix(b.pit, p, 1 - exp(-10 * dt)); b.y = mix(b.y, (y0 + y1) / 2 - .10, 1 - exp(-14 * dt)); b.body.g.position.set(b.x, b.y, b.z); b.body.g.rotation.set(b.pit, b.yaw, (b.v > 1 ? .03 : .012) * sin(T9 * 3.1), 'YXZ'); b.body.g.updateMatrixWorld(true); b.body.g.getWorldQuaternion(q0);
  for (const r of b.jp.men) { const m = r.jp, S = m.at, g = r.body.g, u = m.t < 0 ? 0 : smooth(0, .25, m.t), n = min(b.v, 8) * .0016 * sin(T9 * 23 + S[1] * 5); r.x = b.x; r.z = b.z; b.body.g.localToWorld(g.position.set(S[0], S[1] > .9 ? .37 : .25, S[1])); g.quaternion.copy(q0).multiply(q1.setFromAxisAngle(UP, u * S[2] * .9)); g.visible = hyp(b.x - me.pos.x, b.z - me.pos.z) < 150; const o = JE.to9(KNEEL, UPR, u); o.p[1] += n; o.c[0] += n * 3 - (b.jolt || 0) * .35; o.c[2] = -(b.jolt || 0) * .1 * S[2]; o.h[1] = .3 * sin(T9 * .8 + S[1]) * (1 - u); r.body.in.position.set(0, 0, 0); r.body.in.rotation.set(0, 0, 0); r.body.live?.(T9 + r.body.tk); JE.fig(r.body, o); r.jets?.forEach(j => j.visible = false); /* his feet jets are off in the boat, they shone through the floor */ }
}
export function world(dt) {
  for (let i = boats.length - 1; i >= 0; i--) {
    const b = boats[i], L = b.l, f = sin(b.yaw), c = cos(b.yaw); b.t += dt; b.jolt = (b.jolt || 0) * exp(-5 * dt); if (G.beasts.some(o => o.K.boss && !o.dead && o.state !== 'gone')) { sink(b, i); continue; } // a giant: no hunter stays
    if (!b.done) { const left = b.left = (b.x - L.x) * sin(L.a) + (b.z - L.z) * cos(L.a); b.v = left > 6 ? 8.5 : max(1.2, 3.4 + left * .85); b.x += f * b.v * dt; b.z += c * b.v * dt; if ((b.eng = (b.eng || 0) - dt) < 0 && left > 4) { b.eng = 1.1; A.engine(.45 * loud(b)); }
      if (left > 1 && rnd() < dt * 60) for (const s of [1, -1]) { const x = b.x + f * .9 + c * s * .9, z = b.z + c * .9 - f * s * .9; fx.spark(x, .15, z, [.80, .88, .92], { v: .5, up: 1.6, g: 6, size: .34, life: .55, k: .8 }); const X = b.x - f * 2.3 + c * s * .3, Z = b.z - c * 2.3 - f * s * .3; fx.spark(X, .10, Z, [.78, .86, .90], { v: .7, up: 1.1, g: 4, size: .5, life: .9, k: .7 }); }
      if (left < .05) { b.done = 1; b.v = 0; b.jolt = 1; A.play('dig', .7 * loud(b), .8); A.splash(.35 * loud(b)); G.puff(b.x + f * 2, b.z + c * 2, 9, { size: 1.3, v: 1.2 }); } }
    else { b.wait += dt; let k = 0; for (const r of [...b.jp.men]) { const m = r.jp; if (m.t < 0) { if (!k++ && b.wait > .35 + .34 * b.gone) { b.gone++; m.t = 0; } else k++; } else if ((m.t += dt) > .25) JE.leap(b, r, 1.35 - abs(m.at[0])); }
      if (!b.jp.men.length) { const d = hyp(b.x - me.pos.x, b.z - me.pos.z), off = abs(turn(G.view.yaw, atan2(b.x - me.pos.x, b.z - me.pos.z))); if (b.wait > 25 && (off > 1.1 || d > 80)) { sink(b, i); continue; } } } // it lies there until nobody looks
    place(b, dt); flare(b, dt);
  }
}
/* a red light goes up over the trees from the boat and sinks slowly: that is how you see where they land, even when the beach itself is hidden */
function flare(b, dt) {
  const o = b.fl ||= { t: -.5, x: b.x, y: 0, z: b.z, vy: 21 }; if (o.t < 0) { o.t += dt; if (o.t < 0) return; o.x = b.x + sin(b.yaw) * 3; o.z = b.z + cos(b.yaw) * 3; o.y = 1.4; A.whoosh(); } if ((o.t += dt) > 10) return; o.vy = max(-1.1, o.vy - 9.5 * dt); o.y += o.vy * dt; o.x -= sin(b.l.a) * dt * .4; const k = min(1, (10 - o.t) * .7), n = .85 + .15 * sin(o.t * 37), d = clamp(hyp(o.x - me.pos.x, o.z - me.pos.z) / 60, .7, 1.6);
  fx.spark(o.x, o.y, o.z, [1, .16, .07], { v: 0, size: 4.2 * k * n * d, life: .07, k: 5 }); fx.spark(o.x, o.y, o.z, [1, .75, .55], { v: 0, size: 1.4 * k * n * d, life: .07, k: 7 }); if (rnd() < dt * 34) fx.spark(o.x, o.y, o.z, [.42, .20, .17], { v: .25, up: o.vy > 2 ? -.4 : .5, size: 1.6 * d, life: 2.6, k: .8 });
}
function sink(b, i) { for (const r of b.jp.men) r.drop(); b.jp.men.length = 0; G.E.scene.remove(b.body.g); boats.splice(i, 1); }
export const clearAll = () => { for (let i = boats.length - 1; i >= 0; i--) sink(boats[i], i); };
