// What a gun leaves behind: the fire at the barrel, the smoke, brass on the ground, and the gun itself when its owner falls. Also the flames that hold the exo hunter up.
// Everything is made once at the start and used again and again, so the first shot of a life costs nothing.
import * as T from 'three';
import { lit, shine } from './engine.js';
import { V, clamp, rnd, height } from './island.js';
import * as A from './sound.js';
const { sin, cos, exp } = Math, q0 = new T.Quaternion(), e0 = new T.Euler(), m0 = new T.Matrix4(), one = V(1, 1, 1), nil = V(0, 0, 0);
let G, fx, fire = [], brass, shells = [], ni = 0, nf = 0, jetM, jetG; const guns = [];
/* soft tongues of light that cross each other: a bright spine, black edges. L: [z, half width, spine colour] */
function tongues(L, planes, star) {
  const p = [], c = [], tri = (...v) => { for (const [x, y, z, k] of v) { p.push(x, y, z); c.push(...k); } }, K = [0, 0, 0]; for (let i = 0; i < planes; i++) { const a = i / planes * Math.PI, u = cos(a), w = sin(a); for (let j = 0; j + 1 < L.length; j++) for (const s of [1, -1]) { const [z0, r0, k0] = L[j], [z1, r1, k1] = L[j + 1], A0 = [0, 0, z0, k0], B0 = [0, 0, z1, k1], A1 = [u * r0 * s, w * r0 * s, z0, K], B1 = [u * r1 * s, w * r1 * s, z1, K]; tri(A0, A1, B1); tri(A0, B1, B0); } }
  for (let i = 0; i < star; i++) { const a = i / star * 6.283, r = i % 2 ? .36 : .24, at = (d, l) => [cos(a + d) * l, sin(a + d) * l, .05, K]; tri([0, 0, .05, L[1][2]], at(-.32, .09), at(0, r)); tri([0, 0, .05, L[1][2]], at(0, r), at(.32, .09)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
const glow = () => shine(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }));
export function init(g) {
  G = g; fx = g.fx; if (brass) return; const S = G.E.scene, geo = tongues([[0, .035, [3.4, 2.4, 1.2]], [.22, .15, [3.6, 2.1, .75]], [.55, .10, [1.9, .85, .2]], [1, .01, [.4, .12, .02]]], 2, 10); geo.boundingBox = new T.Box3(V(), V(.01, .01, .01)); // fire is no part of a body: without this lens.js takes a lens in the flash for a lens in the tank, and it turns to mist
  for (let i = 0; i < 8; i++) { const m = new T.Mesh(geo, glow()); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.t9 = 0; S.add(m); fire.push(m); }
  brass = new T.InstancedMesh(new T.CylinderGeometry(.011, .012, .055, 7), lit(new T.MeshStandardMaterial({ color: 0xd9a441, roughness: .3, metalness: .85, emissive: 0x3a2408 })), 12); brass.count = 0; brass.frustumCulled = false; S.add(brass); for (let i = 0; i < 12; i++) shells.push({ p: V(), v: V(), r: V(), w: V(), t: 0, n: 0 });
  jetM = glow(); jetG = tongues([[0, .30, [2.2, 4.4, 6.5]], [.18, .42, [2.6, 4.2, 5.6]], [.5, .30, [2.6, 1.7, .9]], [1, .03, [.5, .14, .02]]], 3, 0).rotateX(Math.PI / 2);
}
/* one shot. It hangs on the gun, so it is on the tip of the barrel however the gun moves. l: metres, c: colour */
export function shot(gun, z, l, c = [1, 1, 1], k = 18) {
  const m = fire[nf = (nf + 1) % fire.length], p = V(0, .022, z); gun.add(m); m.position.copy(p); m.rotation.set(0, 0, rnd(6.28)); m.scale.set(l * rnd(.8, 1.1), l * rnd(.8, 1.1), l * rnd(.9, 1.15)); m.material.color.setRGB(...c); m.visible = true; m.t9 = .03; gun.updateWorldMatrix(true, false); gun.localToWorld(p); if (k) fx.flash(p.x, p.y, p.z, [c[0], c[1] * .7, c[2] * .35], k, .09);
  const d = V(0, 0, 1).transformDirection(gun.matrixWorld); for (let i = 0; i < 9; i++) fx.spark(p.x + d.x * .1 * i * l, p.y + d.y * .1 * i * l, p.z + d.z * .1 * i * l, [.62, .60, .57], { v: .16, dx: d.x * rnd(.1, 1.1), dy: d.y * .5, dz: d.z * rnd(.1, 1.1), up: .22, size: .30 + .06 * i, life: 1.1, k: .8 }); for (let i = 0; i < 5; i++) fx.spark(p.x, p.y, p.z, [1, .72, .32], { v: .7, dx: d.x * rnd(3, 9), dy: d.y * 5, dz: d.z * rnd(3, 9), size: .09, life: .14, g: 3 }); return p;
}
/* a thin thread of smoke from a warm barrel */
export const wisp = (gun, z) => { const p = V(0, .03, z); gun.updateWorldMatrix(true, false); gun.localToWorld(p); fx.spark(p.x, p.y, p.z, [.66, .64, .62], { v: .04, up: .35, size: .15, life: .7, k: .7 }); };
/* an empty case flies out to the right and back, bounces once and lies there */
export function eject(gun, s = 1) {
  const q = shells[ni = (ni + 1) % 12], d = V(-1.6, 2, -.5).multiplyScalar(rnd(.85, 1.15)); gun.updateWorldMatrix(true, false); q.p.set(-.03, .04, .04); gun.localToWorld(q.p); const e = gun.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fz = e[10] / l, fxx = e[8] / l; q.v.set(fz * d.x + fxx * d.z, d.y, -fxx * d.x + fz * d.z); q.r.set(rnd(6), rnd(6), rnd(6)); q.w.set(rnd(-22, 22), rnd(-9, 9), rnd(-22, 22)); q.t = 3; q.n = 0; q.s = s;
}
/* the gun of a dead man flies out of his hands and stays on the ground until he goes */
export function drop(b, dx, dz) {
  const o = b.body.gun; if (b.gun9 || !o.children.length) return; b.gun9 = 1; G.E.scene.attach(o); const s = rnd() > .5 ? 1 : -1; guns.push({ o, b, v: V(dx * 1.1 + dz * 1.5 * s, 2.1, dz * 1.1 - dx * 1.5 * s), w: V(rnd(-1, 1), 4 * s, rnd(-3, 3)), y: rnd(6.28), n: 0 });
}
const gone = i => { G.E.scene.remove(guns[i].o); guns.splice(i, 1); };
export const clear = () => { while (guns.length) gone(guns.length - 1); for (const q of shells) q.t = 0; if (brass) brass.count = 0; };
export function step(dt) {
  for (const m of fire) if (m.visible && (m.t9 -= dt) < 0) m.visible = false;
  let n = 0; for (const q of shells) { if (q.t <= 0) continue; q.t -= dt; if (q.n < 2) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); const y = height(q.p.x, q.p.z) + .012; if (q.p.y < y) { q.p.y = y; if (q.n++) { q.r.set(1.571, q.r.y, 0); } else { q.v.set(q.v.x * .4, 1.1, q.v.z * .4); q.w.multiplyScalar(.5); A.hiss(.05 * clamp(1.3 - Math.hypot(q.p.x - G.me.pos.x, q.p.z - G.me.pos.z) / 22), .03, 6800, 6); } } } brass.setMatrixAt(n++, m0.compose(q.p, q0.setFromEuler(e0.set(q.r.x, q.r.y, q.r.z)), one.setScalar(q.s * clamp(q.t * 4)))); } if (n || brass.count) { brass.count = n; brass.instanceMatrix.needsUpdate = true; }
  for (let i = guns.length - 1; i >= 0; i--) { const g = guns[i], o = g.o; if (g.b.state === 'gone') { gone(i); continue; } if (g.n > 2) continue; g.v.y -= 11 * dt; o.position.addScaledVector(g.v, dt); const y = height(o.position.x, o.position.z) + .045, lie = q0.setFromEuler(e0.set(0, g.y, 1.45)); if (o.position.y < y + .25 && g.v.y < 0 || g.n) o.quaternion.slerp(lie, 1 - exp(-dt * 13)); else o.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(g.w.x * dt, g.w.y * dt, g.w.z * dt))); if (o.position.y < y) { o.position.y = y; g.v.set(g.v.x * .35, -g.v.y * .22, g.v.z * .35); if (!g.n) { G.puff(o.position.x, o.position.z, 3, { size: .6 }); A.play('rock', .25, 1.7); } if (++g.n > 2) o.quaternion.copy(lie); } }
}
/* one flame, pointing down the -y of whatever carries it */
export const jet = () => { const m = new T.Mesh(jetG, jetM); m.frustumCulled = false; m.renderOrder = 6; return m; };
