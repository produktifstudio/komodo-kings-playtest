// A hole that bends the world round it. The picture behind it is pulled in and turned, grass and trees lean towards it, stones and leaves lift off the ground and fall into it.
// Whoever has a hole calls hold() on every picture while it is open. shock() sends one wave through the picture. Only pictures: nobody is pushed or hurt here.
import * as T from 'three';
import { lit, U } from './engine.js';
import { height, rnd, clamp, mix, smooth } from './island.js';
const { sin, cos, min, max, exp, hypot: hyp, PI } = Math, NR = 110, NL = 130, NB = 9;
let E, fx, rock, big, leaf, S = null, wave = null; const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), v = new T.Vector3(), C = new T.Color();
const stone = n => { const g = new T.IcosahedronGeometry(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); let k = .80 + .26 * sin(v.x * 3.1 + 1) * cos(v.y * 2.7 + v.z * 3.9); if (n > 1) k += .10 * Math.abs(sin(v.x * 7.3 + 2 * sin(v.z * 5)) * cos(v.y * 8.1)) + .035 * sin(v.x * 19 + v.y * 23) * sin(v.z * 21); a.setXYZ(i, v.x * k, v.y * k * .74, v.z * k * .9); } g.deleteAttribute('uv'); const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); return h; };
/* a blade of dry grass: pointed at both ends and a little bent */
const blade = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -.13, .02, -.018, -.03, 0, .018, -.03, 0, -.014, .06, 0, .014, .06, 0, 0, .14, .035], 3)); g.setIndex([0, 2, 1, 1, 2, 4, 1, 4, 3, 3, 4, 5]); g.computeVertexNormals(); return g; };
function make() {
  if (rock) return; const m9 = lit(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .95 })); rock = new T.InstancedMesh(stone(1), m9, NR); big = new T.InstancedMesh(stone(4), m9, NB); leaf = new T.InstancedMesh(blade(), lit(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: T.DoubleSide })), NL);
  for (const m of [rock, big, leaf]) { m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < m.count; i++) m.setColorAt(i, m !== leaf ? C.setRGB(.30, .235, .18).multiplyScalar(rnd(.6, 1.35)) : C.setRGB(rnd(.22, .55), rnd(.24, .40), .07)); E.scene.add(m); } rock.castShadow = big.castShadow = true;
}
let last = 0; const eye = new T.Vector3(); /* nothing flies right in front of the lens */ const far = (a, b) => smooth(a, b, p.distanceTo(eye));
export const init = g => { E = g.E; fx = g.fx; E.bend9 = cam => { const t = U.time.value, dt = clamp(t - last, 0, .1); last = t; eye.setFromMatrixPosition(cam.matrixWorld); if (dt > 0) step(dt); screen(cam); }; };
/* for warm.js: the same programs, but things of their own */
export const warm = () => { make(); return [rock, big, leaf].map(m => { const o = new T.InstancedMesh(m.geometry, m.material, 1); o.setColorAt(0, C); o.castShadow = m.castShadow; return o; }); };
/* id: whose hole. R: half its height in metres, k: 0 to 1 how hard it pulls, c: its light */
export function hold(id, x, y, z, R, k, c) { if (!S || S.id !== id) { if (S && S.on && S.k > k) return; make(); const d = () => ({ a: rnd(2 * PI), r: rnd(.9, 4.2) ** 1.15, T: rnd(2.2, 4.6), h: rnd(), y: rnd(-.5, .5), s: rnd(), w: rnd(-3, 3), f: rnd(6) }); S = { id, k: 0, P: Array.from({ length: NR }, d), L: Array.from({ length: NL }, d), B: Array.from({ length: NB }, (_, i) => ({ a: i / NB * 2 * PI + rnd(-.3, .3), r: rnd(1.25, 1.75), y: rnd(-.55, .75), s: rnd(.09, .20), w: rnd(-.5, .5), f: rnd(6) })) }; } Object.assign(S, { x, y, z, R, to: k, c, on: 2, p9: k < .5 ? .2 : 1 }); }
export const shock = (k = 1) => { wave = { t: 0, k }; };
export const clear = () => { S = null; wave = null; if (rock) rock.visible = big.visible = leaf.visible = false; U.pull.value.w = 0; if (E) E.fx.warp = null; };
function step(dt) {
  if (!S) { if (U.pull.value.w) clear(); return; } if (S.on-- <= 0) S.to = 0; S.k += (S.to - S.k) * (1 - exp(-(S.to > S.k ? 5 : 3) * dt)); if (S.k < .004 && !S.to) { clear(); return; } if (wave && (wave.t += dt) > 1.3) wave = null;
  const { x, y, z, R, k, c } = S, t = U.time.value; U.pull.value.set(x, z, R * 7, k); fx.fire('hole9', x, y, z, c, 30 * k, .15, 1.2);
  const put = (m, i, o, size, thin) => { const u = ((t / o.T + o.h) % 1 + 1) % 1, r = o.r * R * (1 - u ** 2.4), a = o.a + 2.6 * u ** 2.2, X = x + sin(a) * r, Z = z + cos(a) * r, g = height(x + sin(o.a) * o.r * R, z + cos(o.a) * o.r * R), up = smooth(.02, .85, u), n = min(1, u * 9) * (1 - smooth(.86, 1, u)) * smooth(o.f / 6 - .15, o.f / 6 + .1, k); p.set(X, mix(max(g, -.1), y + o.y * R, up) + .25 * R * sin(u * PI) * (o.s - .3), Z); q.setFromEuler(e.set(o.f + t * o.w, t * o.w * .7 + o.f, thin ? t * o.w * 1.6 : o.f)); s.setScalar(size * n * far(1.2, 3)); m.setMatrixAt(i, M.compose(p, q, s)); };
  S.P.forEach((o, i) => put(rock, i, o, R * (.012 + .055 * o.s ** 3))); S.L.forEach((o, i) => put(leaf, i, o, .7 + .9 * o.s, 1));
  S.B.forEach((o, i) => { const a = o.a + t * .16, w = smooth(.35, .9, k); p.set(x + sin(a) * o.r * R, mix(height(x, z) - 1, y + o.y * R + .12 * R * sin(t * .8 + o.f), w), z + cos(a) * o.r * R); q.setFromEuler(e.set(o.f + t * o.w * .4, t * o.w * .3, o.f)); s.setScalar(o.s * R * w * far(4, 7)); big.setMatrixAt(i, M.compose(p, q, s)); });
  rock.visible = big.visible = leaf.visible = k > .02; rock.instanceMatrix.needsUpdate = big.instanceMatrix.needsUpdate = leaf.instanceMatrix.needsUpdate = true;
}
/* where it is in the picture. Called right before the picture is finished */
function screen(cam) {
  if (!S || S.k < .004) { E.fx.warp = null; return; } v.set(S.x, S.y, S.z).applyMatrix4(cam.matrixWorldInverse); const d = -v.z; if (d < S.R * .5) { E.fx.warp = null; return; } const f = 1 / Math.tan(cam.fov * PI / 360), r = S.R * f / d * .5; v.applyMatrix4(cam.projectionMatrix); const X = v.x * .5 + .5, Y = v.y * .5 + .5, w = wave ? wave.t / 1.3 : 1;
  E.fx.warp = [X, Y, r, S.k * smooth(2.6, 1.1, max(Math.abs(v.x), Math.abs(v.y))) * smooth(.03, .10, r) * mix(1, .35, smooth(.42, .85, r)), d, wave ? r + (1 - (1 - w) ** 2) * 1.5 : 0, wave ? wave.k * S.p9 * (1 - w) ** 1.4 : 0];
}
