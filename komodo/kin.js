// Who comes when a King calls. Few and weak: they are food and streak for you, and they take your eyes off him.
//   Bone   three dead boars climb out of the ground and charge, one after the other
//   Storm  his own shadow, made of light. It does what he did a second ago, and its blows land too
//   Rot    a handful of rats that carry his poison, two of them jump at a time
//   Pale   he stands before you three times, side by side. Only one of him breathes, and only that one can bite
// cunning.js starts it (call, start). Animals that belong to a King carry aid9, play.js lets aide() move them. The shadow and the copies are his own skin drawn once more, there is no second body.
import * as T from 'three';
import { V, clamp, mix, smooth, rnd, height, wet, slope, clear as free, slide } from './island.js';
import { shine } from './engine.js';
import * as A from './sound.js'; import * as KG from './kings.js'; import * as DU from './duel.js'; import * as DS from './dust.js';
const { sin, cos, hypot: hyp, PI, abs, max, min, atan2, exp } = Math, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > PI) d -= 6.28318; if (d < -PI) d += 6.28318; return d; }, ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
let G, me, fx, E, now = null; export const init = g => { G = g; me = g.me; fx = g.fx; E = g.E; }; // now: what is going on, { k, b, t }
const kind = b => b.king9 ?? 0, live = b => b && !b.dead && b.state !== 'gone', p9 = V(), q9 = V(), dry = (x, z, r = 1) => wet(x, z) < -.25 && slope(x, z) < .6 && free(x, z, r);
const SAY = [['He calls the dead', 'Let them run into the rocks'], ['His shadow stands up', 'It repeats every blow'], ['Here come the rats', 'Eat them. They are food'], ['There are two of him', 'Only one of them breathes']];
const LONG = [26, 15, 22, 14], RATS = 7, BOARS = 3, LAG = 1.0;
export const busy = b => now?.k === 3 && now.b === b;
export const doing = () => now;
/* is there room for it here */
export const can = b => !now && kind(b) < 4 /* the Hollow King brings his own shadows, hollow.js */ && (kind(b) !== 3 || !!ground(b)) && (kind(b) !== 0 || pits(b).length > 1);
export function call(b) { G.banner(...SAY[kind(b)]); }
export function start(b) {
  const k = kind(b); clear(); now = { k, b, t: 0, l: [] };
  if (k === 0) pits(b).slice(0, BOARS).forEach(([x, z], i) => { const o = G.make('boar', x, z, { hp: .34, tint: [1.5, 1.36, 1.12], size: rnd(1.32, 1.46) }); o.aid9 = { k, t: -.25 - i * .75, i }; o.title = 'Dead boar'; o.meat = .5; o.lvMul = .5; o.lift = -2; o.body.eat(.52, i % 2 ? .35 : -.3); const u = o.body.u; if (u.glow2) u.glow2.value.set(...KG.C[0], 1.2); if (u.glow) u.glow.value.set(...KG.C[0], 1.5); o.yaw = atan2(me.pos.x - x, me.pos.z - z); now.l.push(o); });
  if (k === 1) shadow(b);
  if (k === 2) { const a0 = b.yaw + PI; for (let i = 0; i < RATS; i++) { let x, z, n = 0; do { const a = a0 + rnd(-1.9, 1.9), r = rnd(1.2, 2.6) * b.size * .8; x = b.x + sin(a) * r; z = b.z + cos(a) * r; } while (!dry(x, z, .2) && ++n < 12); if (n >= 12) continue; const o = G.make('rat', x, z, { mut: 'venom', hp: .8, size: rnd(1.7, 2.1) }), u = o.body.u; if (u.glow2) u.glow2.value.set(...KG.C[2], 1.1); if (u.glow) u.glow.value.w ||= .01; /* large and bright, or the tall grass hides them */ o.aid9 = { k, t: -i * .09, i, s: 'out', c: rnd(.8, 2.2) + i * .22, side: i % 2 ? 1 : -1 }; o.lvMul = .5; o.lift = -.4; now.l.push(o); G.scar?.(x, z, .8, 'venom', rnd(6.28), .9); } fx.boom(b.x, b.z, 2.4, KG.C[2]); A.hiss(.6, .8, 900, .8, 260); }
  if (k === 3) { b.state = 'away'; b.cu9.ph = 'mirror'; b.cu9.t = 0; Object.assign(now, { ph: 'mist', u: 0, n: 0, most: 2, g: [copy(b, 0), copy(b, 1)] }); A.blink(); }
}
export function tick(dt, king) {
  if (!now) return; const b = now.b, k = now.k; if (!live(b) || b !== king) return clear(1); now.t += dt;
  if (k === 0 || k === 2) { now.l = now.l.filter(live); if (!now.l.length) { now = null; return; } if (now.t > LONG[k]) clear(1); return; }
  if (k === 1) echo(dt, b); else mirror(dt, b);
}
/* slow: they fall apart where you can see it */
export function clear(slow) {
  const o = now; now = null; hide(); if (!o) return; for (const a of o.l) { if (!live(a)) continue; if (slow && hyp(a.x - me.pos.x, a.z - me.pos.z) < 60) { if (o.k === 0) { G.chips?.(a.x, height(a.x, a.z) + .5, a.z, 14, { v: 2.4, up: 2, r: .5 }); G.puff(a.x, a.z, 12, { size: 1.3 }); } else G.puff(a.x, a.z, 3, { size: .6 }); } a.drop(); }
  if (o.k === 3 && live(o.b)) { if (o.b.fade9 !== undefined) o.b.fade9 = 1; if (o.b.cu9?.ph === 'mirror') { o.b.cu9.ph = null; if (o.b.state === 'away') o.b.state = 'fight'; } }
}
/* moves one of them. false: play.js goes on with the normal animal */
export function aide(b, dt, d) {
  const a = b.aid9; a.t += dt; if (a.k === 0) return dead(b, a, dt, d); return rat(b, a, dt, d);
}
/* ---------- Bone: the dead boars ---------- */
/* three places in a row on one side of you, dry and with nothing in between */
function pits(b) { const a0 = atan2(b.x - me.pos.x, b.z - me.pos.z); for (const s of rnd() < .5 ? [1, -1] : [-1, 1]) { const l = []; for (let i = 0; i < BOARS + 2 && l.length < BOARS; i++) for (const r of [11, 9, 13]) { const a = a0 + s * (.38 + i * .25), x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (!dry(x, z, 1.1) || l.some(q => hyp(q[0] - x, q[1] - z) < 2.4)) continue; let ok = 1; for (let u = .15; u < .9 && ok; u += .1) { const X = mix(x, me.pos.x, u), Z = mix(z, me.pos.z, u); if (wet(X, Z) > -.05 || !free(X, Z, .55)) ok = 0; } if (ok) { l.push([x, z]); break; } } if (l.length > 1) return l; } return []; }
function dead(b, a, dt, d) {
  if (a.t > 0 && rnd() < dt * 15) fx.spark(b.x + rnd(-.3, .3) * b.size, height(b.x, b.z) + rnd(.4, .9) * b.size, b.z + rnd(-.3, .3) * b.size, KG.C[0], { v: .3, up: .9, size: .55, life: .7 }); // embers, or you do not see it at night
  if (a.t > .62) { const q = now?.b?.du; if (b.state === 'fight' && q?.m && now.b.state === 'aim') b.cool = max(b.cool, .3); /* never while he himself is winding up */ if (!a.up) { a.up = 1; b.state = 'aim'; b.t = .85; b.lift = 0; A.cry.boar(.8); } if (b.state === 'aim' && b.t < .12) { let n = 0; for (const o of now?.l || []) if (o.state === 'rush') n++; if (n > 1) b.t = .12; } /* two at a time */ return false; } const u = clamp(a.t / .55); b.graze = 0; b.speed = 0; b.yaw += turn(b.yaw, atan2(me.pos.x - b.x, me.pos.z - b.z)) * min(1, dt * 6); b.state = 'fight'; b.cool = 2; b.lift = a.t < 0 ? -2.2 : mix(-1.25, 0, 1 - (1 - u) ** 2) * b.size + .16 * sin(u * PI); b.body.g.visible = a.t > 0;
  if (a.t > 0) { if (!a.o) { a.o = 1; G.scar?.(b.x, b.z, 1.7, 'crack', rnd(6.28), 1); G.debris?.(b.x, b.z, 1, .8, 1.2); G.puff(b.x, b.z, 16, { size: 1.6, s: .8, v: 1.8 }); G.chips?.(b.x, height(b.x, b.z) + .3, b.z, 16, { v: 3, up: 4, r: .6 }); A.play('rock', .8, .9); G.shake(.4); } if (rnd() < dt * 40) G.puff(b.x + rnd(-.5, .5), b.z + rnd(-.5, .5), 1, { size: 1.2 }); } else if (rnd() < dt * 20) G.puff(b.x + rnd(-.6, .6), b.z + rnd(-.6, .6), 1, { size: .8 });
  return true;
}
/* ---------- Rot: the rats ---------- a ring that runs round you, two at a time crouch and jump */
function rat(b, a, dt, d) {
  const S = me.size, to = atan2(me.pos.x - b.x, me.pos.z - b.z), l = now?.l || []; b.state = 'fight'; b.graze = 0; b.alarm = 0; b.t = 9; let v = 0, w = b.yaw, k = 9;
  if (a.s === 'out') { const u = clamp(a.t / .4); b.lift = mix(-.45, 0, u) + .5 * sin(u * PI); b.body.g.visible = a.t > 0; w = to; if (u >= 1) { a.s = 'run'; a.t = 0; } }
  else if (a.s === 'run') { const e = a.i * .9 + G.time() * .75 * a.side, r = 1.9 + 1.0 * S + .5 * sin(G.time() * 2 + a.i), x = me.pos.x + sin(e) * r, z = me.pos.z + cos(e) * r, q = hyp(x - b.x, z - b.z); w = atan2(x - b.x, z - b.z); v = clamp(q * 3, 0, 8.2); if (q < .6) w = to; b.lift = .07 * abs(sin(G.time() * 13 + a.i)) * clamp(v / 3); if ((a.c -= dt) < 0 && d < 2.6 + 1.2 * S && G.playing() && !(me.ghost > 0) && !me.held && l.filter(o => o.aid9.s === 'sit' || o.aid9.s === 'hop').length < 2) { a.s = 'sit'; a.t = 0; A.cry.rat?.(.5); fx.spark(b.x, height(b.x, b.z) + .4 * b.size, b.z, KG.C[2], { v: .05, up: .2, size: .8, life: .45 }); } }
  else if (a.s === 'sit') { w = to; k = 14; v = -.8; b.lift = 0; if (a.t > .36) { a.s = 'hop'; a.t = 0; a.hit = 0; a.v = clamp((d - .2) / .30, 3, 11); } }
  else { const u = clamp(a.t / .32); b.lift = .62 * sin(u * PI) * (.7 + .3 * S); v = a.v; if (!a.hit && u > .45 && d < .55 * S + .35) { a.hit = 1; if (me.dash > 0 || me.leap || me.air > .4) G.event('dodge'); else { G.damage(4.4, b, 1, 'venom', .3); A.cry.rat?.(.7); } } if (u >= 1) { a.s = 'run'; a.t = 0; a.c = rnd(2.2, 4); a.side *= rnd() < .3 ? -1 : 1; } }
  if (rnd() < dt * 9 && a.t > 0) fx.spark(b.x, height(b.x, b.z) + b.lift + .42 * b.size, b.z, KG.C[2], { v: .15, up: .5, size: .26, life: .6 }); b.yaw += turn(b.yaw, w) * min(1, dt * k); b.speed = a.s === 'hop' ? v : ease(b.speed, v, 9, dt); return true;
}

/* ---------- his skin once more ---------- */
/* the shadow: light on the rim of his body, with lines that run up it, thin near the lens */
let lightM; const light = () => lightM ||= shine(new T.ShaderMaterial({ uniforms: { c: { value: new T.Vector3(.45, .82, 1) }, a: { value: 0 }, t: { value: 0 } }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vV;varying float vY,vZ;void main(){\n#include <skinbase_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nvec4 w=modelMatrix*vec4(transformed,1.),m=viewMatrix*w;vN=normalize(mat3(viewMatrix)*mat3(modelMatrix)*objectNormal);vV=normalize(-m.xyz);vY=w.y;vZ=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 vN,vV;varying float vY,vZ;uniform vec3 c;uniform float a,t;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV))),r=f*f,l=smoothstep(.55,1.,sin(vY*26.-t*9.)),g=smoothstep(.96,1.,sin(vY*3.1-t*5.));vec3 k=(c*(.10+1.5*r+.16*l+.7*g)+vec3(.9)*r*r*.55)*a*smoothstep(1.4,5.,vZ);gl_FragColor=vec4(k,.333*max(k.r,max(k.g,k.b)));}` }));
export const warm = b => { const m = new T.SkinnedMesh(b.mesh.geometry, light()); m.bind(b.mesh.skeleton, new T.Matrix4()); return [m, new T.Mesh(b.mesh.geometry, light())]; };
const skins = b => { const l = []; b.body.g.traverse(o => { if (o.isSkinnedMesh && o.visible) l.push(o); }); return l; };
/* poses of the last second: a ring of skeletons, one row for each frame */
const ROWS = 72; let film = null;
function shadow(b) {
  const l = skins(b); film = { l: l.map(o => { const sk = o.skeleton, n = sk.bones.length * 16, s = new T.Skeleton(sk.bones, sk.boneInverses), g = new T.SkinnedMesh(o.geometry, light()), f = { o, sk, n, s, g, buf: new Float32Array(n * ROWS) }; s.update = () => { if (f.at === undefined) return; s.boneMatrices.set(f.buf.subarray(f.at * n, f.at * n + n)); if (s.boneTexture) s.boneTexture.needsUpdate = true; }; g.bindMode = 'detached'; g.skeleton = s; g.bindMatrix.copy(o.bindMatrix); g.bindMatrixInverse.identity(); g.matrixAutoUpdate = false; g.updateMatrixWorld = () => { }; g.frustumCulled = false; g.renderOrder = 3; g.castShadow = g.receiveShadow = false; g.visible = false; g.name = 'echo9'; E.scene.add(g); return f; }), t: new Float32Array(ROWS).fill(-9), p: [], i: 0, hits: [], q: null };
  light().uniforms.a.value = 0; fx.sky(b.x, b.z, KG.C[1], 1.2); A.thunder?.(.8);
}
/* when and where each of his blows lands. The shadow does the same thing at the same place a moment later */
const BLOW = { snap: [.45, .95, 1.25], snap2: [.45, .95, 1.25], pounce: [.95, .8, 1.7], slam: [1, .9, 2.0], tail: [.45, 0, 2.0], roll: [.6, .8, 1.5], charge: [.6, .8, 1.5], gust: [.6, 2.2, 1.8] };
function echo(dt, b) {
  const f = film, S = b.size, C = KG.C[1], t = G.time(), q = b.du, u = light().uniforms; if (!f) return; f.i = (f.i + 1) % ROWS; f.t[f.i] = t; for (const w of f.l) { w.sk.update(); w.buf.set(w.sk.boneMatrices.subarray(0, w.n), f.i * w.n); } f.p[f.i] = [b.x, b.z, b.yaw];
  let j = f.i, n = 0; while (n++ < ROWS - 1) { const p = (j + ROWS - 1) % ROWS; if (f.t[p] < 0 || f.t[p] > f.t[j] || f.t[j] <= t - LAG) break; j = p; } const at = f.p[j], on = now.t > .55 && now.t < LONG[1]; u.t.value = t; u.a.value = ease(u.a.value, on ? .85 + .15 * sin(t * 23) : 0, on ? 4 : 7, dt); u.c.value.set(...C); for (const w of f.l) { w.at = j; w.g.visible = u.a.value > .02; }
  if (at && on) { if (rnd() < dt * 16) fx.spark(at[0] + rnd(-.8, .8) * S, height(at[0], at[1]) + rnd(.1, 1.1) * S, at[1] + rnd(-.8, .8) * S, C, { v: .3, up: .7, size: .24, life: .5 }); if (rnd() < dt * 2.2) { const a = rnd(6.28); fx.bolt(V(at[0] + sin(a) * S, height(at[0], at[1]) + rnd(.4, 1.2) * S, at[1] + cos(a) * S), V(at[0] - sin(a) * .8 * S, height(at[0], at[1]) + .1, at[1] - cos(a) * .8 * S), C, { life: .14 }); } }
  const M = DU.MOVE[q.m], B = !q.big && BLOW[q.m]; if (B && on && now.t < LONG[1] - LAG) { const w = M.w * q.k + M.a * B[0]; if (q.t >= w && f.q !== q.n + q.m) { f.q = q.n + q.m; const x = b.x + sin(b.yaw) * B[1] * S, z = b.z + cos(b.yaw) * B[1] * S; G.strike(x, z, B[2] * .62 * S + .35, LAG, b.K.dmg * .42, 'storm', b); } } if (q.big) f.q = null;
  if (on && !q.m && q.cool > .5) q.cool = .5; /* he uses the time his shadow is there */ if (now.t > LONG[1] && u.a.value < .03) clear();
}
/* ---------- Pale: he and two pictures of him, his own body turned round the place where you stand ---------- */
const spin = [new T.Matrix4(), new T.Matrix4()], m9 = new T.Matrix4(), n9 = new T.Matrix4(); let copies = [];
function copy(b, i) { const l = []; b.body.g.traverse(o => { if (!o.isMesh || !o.visible || o.layers.mask !== 1 && o.layers.mask !== 1 << 7) return; let g; if (o.isSkinnedMesh) { g = new T.SkinnedMesh(o.geometry, o.material); g.bindMode = 'detached'; g.skeleton = o.skeleton; g.bindMatrix.copy(o.bindMatrix); g.bindMatrixInverse.identity(); g.updateMatrixWorld = () => { g.matrixWorld.copy(spin[i]); }; } else { g = new T.Mesh(o.geometry, o.material); g.updateMatrixWorld = () => { g.matrixWorld.multiplyMatrices(spin[i], o.matrixWorld); }; } g.matrixAutoUpdate = false; g.frustumCulled = false; g.castShadow = o === b.body.mesh; g.receiveShadow = true; g.visible = false; g.name = 'ice9'; g.o9 = o; E.scene.add(g); l.push(g); }); const c = { l, on: 0, x: 0, z: 0, broken: 0 }; copies.push(c); return c; }
const APART = .72;
/* a place in front of your eyes where all three of him can stand side by side: the direction of the middle one and how far */
function ground(b) { const R = 2.35 * b.size + 1.5 * me.size; for (let i = 0; i < 14; i++) { const a = G.view.yaw + rnd(-.12, .12) * i * (i > 8 ? 3 : 1); let ok = 1; for (let j = -1; j < 2 && ok; j++) for (const w of [0, .2]) { const x = me.pos.x + sin(a + j * APART + w) * R, z = me.pos.z + cos(a + j * APART + w) * R; if (!dry(x, z, .5 * b.size) || abs(height(x, z) - height(me.pos.x, me.pos.z)) > 1.4) ok = 0; } if (ok) return { a, R }; } return null; }
const lay = (b) => { const o = now, h0 = height(b.x, b.z); for (let i = 0; i < 2; i++) { const a = o.off[i], c = o.g[i], dx = b.x - o.x, dz = b.z - o.z, s = sin(a), k = cos(a); c.x = o.x + dx * k + dz * s; c.z = o.z - dx * s + dz * k; spin[i].makeTranslation(o.x, height(c.x, c.z) - h0, o.z).multiply(m9.makeRotationY(a)).multiply(n9.makeTranslation(-o.x, 0, -o.z)); const v = c.on && !c.broken; for (const g of c.l) { g.visible = v; g.layers.mask = g.o9.layers.mask; } } };
/* cunning.js calls this while his state is away: he goes as mist to a new place, and all three of him walk round you */
export function away(b, dt, d, T9) {
  const o = now, S = b.size, C = KG.C[3]; if (!o || o.k !== 3) { b.cu9.ph = null; b.state = 'fight'; return; } o.u += dt; b.fade9 ??= 1;
  if (o.ph === 'mist') { T9.crouch = 1; T9.gape = .3; const u = o.u / .55; if (!o.f) { o.f = 1; fx.burst(b.x, height(b.x, b.z) + .6 * S, b.z, C, 34, { v: 2.4, up: .8, size: .36 }); A.hiss(.5, .6, 2400, .8, 700); for (const c of o.g) c.on = 0; } b.fade9 = mix(1, .03, smooth(0, .8, u)); if (u >= 1) { const g = ground(b); if (!g) return clear(1); Object.assign(o, { ph: 'stalk', u: 0, f: 0, x: me.pos.x, z: me.pos.z, R: g.R, s: rnd() < .5 ? 1 : -1, br: 0 }); const r = (rnd(3) | 0) - 1; o.a = g.a + r * APART; o.off = [-1, 0, 1].filter(j => j !== r).map(j => (j - r) * APART); b.x = o.x + sin(o.a) * o.R; b.z = o.z + cos(o.a) * o.R; b.yaw = o.a + PI; for (const c of o.g) { c.on = 1; c.broken = 0; } lay(b); A.crack?.(1); for (const p of [b, ...o.g]) { G.scar?.(p.x, p.z, 1.2, 'frost', rnd(6.28), 1); fx.burst(p.x, height(p.x, p.z) + .6 * S, p.z, C, 16, { v: 1.6, up: .5, size: .3 }); for (let i = 0; i < 2; i++) { const e = rnd(6.28); fx.spike(p.x + sin(e) * S, p.z + cos(e) * S, rnd(.35, .7), 1.6, .3, e); } } } return; }
  b.fade9 = mix(.03, 1, smooth(0, .45, o.u)); const L = o.n ? 1.55 : 2.0, w = .30 * smooth(.3, .7, o.u); o.a += o.s * w * dt; const x = o.x + sin(o.a) * o.R, z = o.z + cos(o.a) * o.R, p = slide(b.x, b.z, x - b.x, z - b.z, .5, .5); b.x = p[0]; b.z = p[1]; const a = atan2(o.x - b.x, o.z - b.z); b.yaw += turn(b.yaw, a) * min(1, dt * 12); b.gait = 1.4 * w / .30; T9.crouch = 1; T9.down = .16; T9.throat = .6 + .3 * sin(o.u * 9); T9.gape = .3 + .5 * smooth(L - .6, L, o.u); T9.curve = -.25 * o.s; T9.look = .3 * o.s; T9.whip = sin(o.u * 5) * .4;
  if ((o.br -= dt) < 0 && o.u > .35) { o.br = .42; const h = b.body.b.head.getWorldPosition(p9); DS.breath(h, b.yaw, .30, 1.5, 1.4, [.92, .95, 1], 1, 9); A.hiss(.10, .3, 1500, .8, 600); } // the only warm one
  if (o.u > L) { o.n++; b.cu9.ph = null; b.state = 'fight'; b.fade9 = 1; o.ph = 'jump'; o.u = 0; DU.go(b, 'pounce'); }
}
function mirror(dt, b) {
  const o = now, q = b.du; if (o.ph === 'stalk' || o.ph === 'jump') { lay(b); const bite = me.bite > 0 && !(o.w8 > 0); o.w8 = me.bite; if (bite) for (const c of o.g) if (c.on && !c.broken) { const x = me.pos.x + sin(me.yaw) * .9 * me.size, z = me.pos.z + cos(me.yaw) * .9 * me.size; if (hyp(c.x - x, c.z - z) < 1.15 * b.size + .5 * me.size) { shatter(c, b); G.say({ x: c.x, y: height(c.x, c.z), z: c.z }, 'ONLY ICE', '#bfeaff', 26, 2); G.pure(.09, b, 5, 'frost'); /* it breaks in your face, and the real one jumps at once: look first, then bite */ if (o.ph === 'stalk') o.u = 9; } } }
  if (o.ph === 'jump') { const M = DU.MOVE.pounce, gone = q.m !== 'pounce' || q.t > M.w * q.k + M.a; if (gone && !o.f) { o.f = 1; for (const c of o.g) if (c.on && !c.broken) shatter(c, b); } if (gone && (o.u += dt) > .1 && q.m !== 'pounce' && b.state === 'fight' && !q.big) { if (o.n < o.most && o.t < LONG[3] && !b.op9) { b.state = 'away'; b.cu9.ph = 'mirror'; b.cu9.t = 0; q.m = null; Object.assign(o, { ph: 'mist', u: 0, f: 0 }); } else { clear(); q.cool = .5; q.bt = min(q.bt || 0, .4); /* and then the attack he is known for */ } } }
}
function shatter(c, b) { c.broken = 1; for (const g of c.l) g.visible = false; const y = height(c.x, c.z), S = b.size, C = KG.C[3]; A.shatter?.(); fx.burst(c.x, y + .6 * S, c.z, C, 40, { v: 4, up: 1.8, g: 9, size: .26 }); G.chips?.(c.x, y + .6 * S, c.z, 12, { v: 3.4, up: 2.6, size: .07, r: .6 * S, c: [.7, .9, 1] }); for (let i = 0; i < 5; i++) { const a = rnd(6.28), w = rnd(.2, 1.1) * S; fx.spike(c.x + sin(a) * w, c.z + cos(a) * w, rnd(.4, .9), 1.7, .4, a); } fx.ring(c.x, c.z, 2 * S, C, .45); G.shake(.3); }
/* you bit the one that breathes */
export function found(b, d) { const o = now; b.cu9.ph = null; b.fade9 = 1; b.firm = 0; if (o?.k === 3) for (const c of o.g) if (c.on && !c.broken) shatter(c, b); clear(); KG.openUp(b, 2.4, 'mirror', 'FOUND HIM'); G.event('ambush'); return d * 1.5; }
function hide() { if (film) { for (const w of film.l) { E.scene.remove(w.g); w.s.dispose?.(); } film = null; } for (const c of copies) for (const g of c.l) E.scene.remove(g); copies = []; }
