// What the hunters leave on the ground: a net on four pegs and a pair of iron jaws. Never more than two on the island, open on trampled grass, each with a small light.
// Whoever is heavy enough and steps on one sets it off: you, a buffalo, a King. Your tail, your breath or any heavy blow nearby breaks it, and when the group is gone the traps go too.
// Also in here: the circle a warlock draws his strength from. tactics.js decides who lays what, and when.
import * as T from 'three';
import { lit, shine } from './engine.js';
import { weld } from './gear.js';
import { V, clamp, mix, smooth, rnd, height, wet, slope, clear } from './island.js';
import * as A from './sound.js';
import * as SH from './shots.js';
import { also } from './smash.js';
const { sin, cos, hypot: hyp, PI, min, max, exp } = Math, M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; also.push(blow); };
/* arm: seconds until it can bite. hold: seconds it holds you (a tough one gets out sooner), hurt: against what a bullet does */
export const N = { max: 2, arm: .9, hold: 1, hurt: .4 }, list = [];

/* ---- shapes. Two of each, made once and used again ---- */
const pool = { jaw: [], net: [] }; let steel, dark, rope, wood, red, amber;
const mats = () => { steel ||= lit(new T.MeshStandardMaterial({ color: 0x8d8f90, roughness: .38, metalness: .85 })); dark ||= lit(new T.MeshStandardMaterial({ color: 0x3d2a20, roughness: .75, metalness: .45 })); rope ||= lit(new T.MeshStandardMaterial({ color: 0xc9a468, roughness: .95 })); wood ||= lit(new T.MeshStandardMaterial({ color: 0x6d4a2b, roughness: .9 })); red ||= new T.MeshBasicMaterial({ fog: false, color: new T.Color(7, .7, .25) }); amber ||= new T.MeshBasicMaterial({ fog: false, color: new T.Color(6, 3.2, .7) }); };
const R0 = .56, mesh = (k, l, m, g) => { const q = new T.Mesh(weld(k, l), m); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
function build(k) {
  mats(); const g = new T.Group(), o = { g, k }; if (k === 'jaw') {
    /* a flat ring, a plate in the middle, two springs at the ends, a chain to a peg */
    mesh('trJ0', [[new T.TorusGeometry(R0 * .98, .026, 6, 34).rotateX(PI / 2), M4(0, .035, 0)], [new T.BoxGeometry(.07, .03, R0 * 1.9), M4(0, .03, 0)], [new T.BoxGeometry(R0 * 1.9, .03, .07), M4(0, .03, 0)], ...[1, -1].flatMap(s => [[new T.TorusGeometry(.085, .022, 6, 14, 5).rotateX(PI / 2), M4(s * (R0 + .13), .055, 0, 0, s > 0 ? 0 : PI, 0)], [new T.BoxGeometry(.20, .022, .05), M4(s * (R0 + .05), .085, .05, 0, 0, s * -.22)], [new T.BoxGeometry(.20, .022, .05), M4(s * (R0 + .05), .085, -.05, 0, 0, s * -.22)]])], dark, g);
    mesh('trJ1', [[new T.CylinderGeometry(.155, .17, .035, 18), M4(0, .075, 0)], [new T.TorusGeometry(.155, .012, 5, 20).rotateX(PI / 2), M4(0, .095, 0)], ...Array.from({ length: 7 }, (_, i) => [new T.TorusGeometry(.034, .011, 5, 9), M4(R0 * .55 + i * .052, .03, R0 * .86 + i * .062, i % 2 ? PI / 2 : .25, -.9, 0)]), [new T.CylinderGeometry(.022, .012, .30, 7), M4(R0 * .55 + .40, .08, R0 * .86 + .46, .25, 0, -.2)]], steel, g);
    /* each half turns round the line through both springs. The teeth stand up while it is open */
    o.half = [1, -1].map(s => { const h = new T.Group(), tooth = []; for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; tooth.push([new T.ConeGeometry(.034, i % 2 ? .15 : .19, 5), M4(cos(a) * R0 * .90, .09, sin(a) * R0 * .90 * s, s * .18, 0, 0)]); } mesh('trJ2' + s, [[new T.TorusGeometry(R0 * .90, .030, 6, 26, PI).rotateX(s * PI / 2), M4(0, .03, 0)], ...tooth], steel, h); h.position.y = .05; g.add(h); return h; });
    const l = o.lamp = new T.Mesh(weld('trL', [[new T.SphereGeometry(.032, 8, 6), M4(0, 0, 0)]]), red); l.position.set(-(R0 + .20), .14, 0); g.add(l);
  } else {
    /* a rope net held up by four pegs, one of them carries the light */
    const L = [], n = 6, S = .82, sag = (x, z) => .30 - .23 * (1 - min(1, hyp(x, z) / (S * 1.25))) + .035 * sin(x * 9 + z * 5), line = f => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => f(i / 4 - 1))), 16, .0165, 5); for (let i = 0; i <= n; i++) { const u = (i / n * 2 - 1) * S; L.push([line(v => V(u * (1 - .10 * (1 - v * v)), sag(u, v * S), v * S)), M4(0, 0, 0)], [line(v => V(v * S, sag(v * S, u) + .012, u * (1 - .10 * (1 - v * v)))), M4(0, 0, 0)]); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) L.push([new T.SphereGeometry(.027, 6, 5), M4((i / n * 2 - 1) * S, sag((i / n * 2 - 1) * S, (j / n * 2 - 1) * S) + .006, (j / n * 2 - 1) * S)]);
    o.web = mesh('trN0', L, rope, g); mesh('trN1', [1, -1].flatMap(a => [1, -1].flatMap(b => [[new T.CylinderGeometry(.030, .022, .54, 7), M4(a * (S + .05), .22, b * (S + .05), b * .16, 0, a * -.16)], [new T.TorusGeometry(.036, .012, 5, 10).rotateX(PI / 2), M4(a * (S + .04), .33, b * (S + .04))]])), wood, g);
    const l = o.lamp = new T.Mesh(weld('trL2', [[new T.SphereGeometry(.040, 8, 6), M4(0, 0, 0)]]), amber); l.position.set(S + .09, .53, S + .09); g.add(l);
  }
  g.visible = false; g.traverse(m => { if (m.isMesh) m.frustumCulled = true; }); return o;
}
const BIG = 1.2; /* a little larger than life, or nobody sees it beside a body of three metres */
const take = k => pool[k].find(o => !o.on) || (pool[k].push(build(k)), pool[k].at(-1));

/* ---- laying, watching, springing ---- */
const live = b => !b.dead && b.state !== 'gone', NM = new T.Vector3(), UP = new T.Vector3(0, 1, 0), q0 = new T.Quaternion(), q1 = new T.Quaternion();
/* may one lie here? Dry, flat, nothing in the way, not at your feet and not beside the other one */
export const good = (x, z, gap = 5) => list.length < N.max && wet(x, z) < -.15 && slope(x, z) < .5 && clear(x, z, .9) && hyp(x - me.pos.x, z - me.pos.z) > gap && !list.some(p => hyp(p.x - x, p.z - z) < 4);
/* s: the group it belongs to, b: the man who lays it */
export function lay(k, x, z, yaw, s, b) {
  if (list.length >= N.max) return null; const m = take(k), p = { k, x, z, yaw, s, b, m, t: 0, st: 'set', a: 0, own: 0, d: b ? b.K.dmg : 20 }; m.on = 1; const y = height(x, z); NM.set(height(x - .5, z) - height(x + .5, z), 1, height(x, z - .5) - height(x, z + .5)).normalize(); m.g.position.set(x, y, z); m.g.quaternion.copy(q0.setFromUnitVectors(UP, NM)).multiply(q1.setFromAxisAngle(UP, yaw)); m.g.scale.setScalar(.01); m.g.visible = true; if (m.half) m.half.forEach(h => { h.rotation.x = 0; }); if (m.web) m.web.scale.set(1, 1, 1); G.E.scene.add(m.g); G.scar?.(x, z, 1.15, 'flat', yaw, .9); list.push(p); return p;
}
const off = i => { const p = list[i]; p.m.on = 0; p.m.g.visible = false; G.E.scene.remove(p.m.g); list.splice(i, 1); };
export const clearAll = () => { while (list.length) off(0); for (const c of rings) { c.m.visible = false; c.on = 0; G.E.scene.remove(c.m); } };
/* broken before it could bite */
function smashed(p) { if (p.st === 'gone' || p.st === 'shut') return; p.st = 'gone'; p.t = 0; const y = height(p.x, p.z) + .15; fx.burst(p.x, y, p.z, p.k === 'jaw' ? [1, .8, .45] : [.75, .58, .32], 16, { v: 3.4, up: 2.8, g: 9, size: .13, life: .5, k: p.k === 'jaw' ? 3 : 1 }); G.puff(p.x, p.z, 7, { size: .9, v: 1.3 }); A.play(p.k === 'jaw' ? 'rock' : 'cloth', .6, p.k === 'jaw' ? 2.1 : 1.3); A.click(.8); if (hyp(p.x - me.pos.x, p.z - me.pos.z) < 18) G.say({ x: p.x, z: p.z }, 'Trap broken', '#bfe27a', 22, .8); }
/* a heavy blow on the ground: smash.js tells us about each one */
function blow(x, z, r) { for (const p of list) if (hyp(p.x - x, p.z - z) < r + .5) smashed(p); }
function snap(p, who) { // who: me, or an animal
  p.st = 'shut'; p.t = 0; p.who = who; const y = height(p.x, p.z), you = who === me; if (p.k === 'jaw') { A.real('jaw_trap', you ? 1.1 : .7, () => { A.play('rock', you ? 1 : .6, 2.4); A.click(1); A.zap(.12); }); fx.burst(p.x, y + .4, p.z, [1, .85, .55], 14, { v: 3, up: 2.4, g: 9, size: .11, life: .35, k: 3 }); } else A.real('net', you ? 1.1 : .7, () => A.play('cloth', you ? 1 : .6, .7)); G.puff(p.x, p.z, 8, { size: 1, v: 1.6 });
  const wrap = (r, o) => { const n = SH.net(p.x, y + .5, p.z, sin(p.yaw), cos(p.yaw), r); SH.drape(n, o); };
  if (you) { const h = N.hold * (G.stat('tou') >= 3 ? .5 : 1); me.stun = Math.max(me.stun, h); G.shake(.55); if (p.k === 'net') { me.netT = me.stun; me.ice9 = 0; G.say(me.pos, 'NETTED', '#ff9a4a', 30, 1.4); wrap(.55 + .5 * me.size, { on: () => me.netT > 0 && !me.dead, get pos() { return me.pos; }, get size() { return me.size; }, get yaw() { return me.yaw; }, get up() { return me.up; }, get top() { return G.body().b.chest.getWorldPosition(NM).y + .10 * me.size; } }); } else { G.say(me.pos, 'CAUGHT', '#ff9a4a', 30, 1.4); G.damage(p.d * N.hurt, { x: p.x, z: p.z, K: { name: 'Jaw trap' } }, 0); G.bleed?.(1); } me.inv = Math.max(me.inv || 0, .1); }
  else { const h = who.K.r * who.size; G.stun(who, who.kind === 'king' ? 1.2 : 2.4); G.say(who, 'CAUGHT', '#ffd66b', 24, 2 * who.size); if (p.k === 'jaw') who.hurt(p.d * .8, { by: 'other', plain: 1 }); else wrap(.5 + h * 1.2, { on: () => live(who) && who.state === 'stun', get pos() { return NM.set(who.x, height(who.x, who.z), who.z); }, get size() { return who.size * clamp(who.K.r * 1.6, .5, 2.2); }, get yaw() { return who.yaw; }, up: 0, get top() { return height(who.x, who.z) + 1.1 * who.size; } }); }
}
const heavy = b => live(b) && !b.K.man && !b.K.sky && !b.K.gulp && !b.K.boss && !b.K.nat && !(b.air > .5) && b.K.r > .2;
export function step(dt) {
  for (const c of rings) if (c.on) turn(c, dt); if (!list.length) return; let boss = 0, tick = (step.t = (step.t || 0) - dt) < 0; if (tick) { step.t = .4; for (const b of G.beasts) if (live(b) && (b.K.boss || b.role === 'mutant')) boss = 1; }
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i], m = p.m, d = hyp(me.pos.x - p.x, me.pos.z - p.z); p.t += dt; if (p.st === 'set') { m.g.scale.setScalar(BIG * smooth(0, .35, p.t) * (1 + .12 * sin(clamp(p.t / .5) * PI))); if (p.t > N.arm) { p.st = 'open'; p.t = 0; A.click(.6 * clamp(1.3 - d / 26)); } }
    if (tick && p.st !== 'gone' && (boss || !G.beasts.some(b => b.squad === p.s && live(b)))) { p.own += .4; if (boss || p.own > 3) { p.st = 'gone'; p.t = .1; } } // its people are gone, or a giant needs the ground
    if (p.st === 'open') { const near = (p.k === 'jaw' ? .48 : .68) + .28 * me.size; if (d < near && G.playing() && !(me.air > .5) && !(me.up > 0) && !(me.inv > .15) && !me.held) snap(p, me); else for (const b of G.beasts) if (hyp(b.x - p.x, b.z - p.z) < .45 + b.K.r * .6 && heavy(b)) { snap(p, b); break; }
      if (p.st === 'open' && (me.whip > 0 && me.whip < .34 && d < .9 + 1.15 * me.size || me.breath && d < 6.5 && d > .3 && cos(Math.atan2(p.x - me.pos.x, p.z - me.pos.z) - me.yaw) > .82)) smashed(p); }
    const on = p.st === 'open' && (G.time() * (p.k === 'jaw' ? 1.7 : 1.1) + p.x) % 1 < .55; m.lamp.visible = p.st !== 'shut' && p.st !== 'gone' && (on || p.st === 'set'); if (on && d < 60) { m.lamp.getWorldPosition(NM); const w = 2.6 - 1.6 * G.night(), j = p.k === 'jaw'; COL[0] = w; COL[1] = w * (j ? .16 : .62); COL[2] = w * (j ? .06 : .14); /* by day the light has to beat the sun */ SH.card(SH.ORB, NM.x, NM.y, NM.z, ZERO, .10, COL, LO); }
    if (m.half) { const u = p.st === 'shut' ? clamp(p.t / .07) : p.st === 'gone' ? .25 : 0, w = 1.35 * (1 - u) + u * (-.10 + .10 * exp(-p.t * 9) * cos(p.t * 40)); m.half.forEach((h, j) => { h.rotation.x = (j ? -1 : 1) * (w - 1.35) * 1.02; }); }
    if (m.web && p.st === 'shut') m.web.visible = false; else if (m.web) m.web.visible = true;
    if (p.st === 'gone' || p.st === 'shut' && p.t > 2.6) { const k = p.st === 'gone' ? p.t : p.t - 2.6; m.g.position.y = height(p.x, p.z) - .5 * smooth(.1, .8, k); if (k > .8) off(i); }
  }
}
const ZERO = V(), COL = [1, 1, 1], LO = { s: .4 };

/* ---- the circle a warlock draws strength from. Lines and signs of light on the ground, the outer ring fills up while he drinks. Your eyes are low, so the rim also burns upwards a little: the last row of points stands on the rim (WALL high, uv 1 to 2) and shows the same thing from the side ---- */
const rings = []; let ringG, seg = 56, rows = [0, .35, .62, .80, 1, 2]; const CR = 2.3, WALL = .8; export const REACH = CR;
const FS = `varying vec2 q;uniform vec3 c;uniform float u,k,t,sd;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+sd)*43758.5453);}float ln(float d,float w){return smoothstep(w,w*.25,abs(d));}
void main(){float r=length(q),a=atan(q.x,q.y)/6.28318+.5;if(r>1.004){float h=r-1.,n=sin(a*188.5+t*1.3)*.5+sin(a*62.8-t*2.1+sin(a*25.1)*2.)*.5,w=pow(max(0.,1.-h/(.62+.38*n)),1.35)*(a<u?1.:.18);gl_FragColor=vec4(c*w*k*1.6,min(1.,w*k));return;}float on=ln(r-.965,.026)*(a<u?2.4:.42)+ln(r-.80,.016)*.8+ln(r-.33,.014)*.6;float g=a*20.+t*.05;vec2 cell=vec2(fract(g)*5.-1.,(r-.83)/.105*6.-.2);vec2 id=floor(cell);if(r>.83&&r<.935&&id.x>=0.&&id.x<3.&&id.y>=0.&&id.y<5.){float b=step(.46,hs(vec2(floor(g),id.x*7.+id.y)));vec2 f=abs(fract(cell)-.5);on+=b*smoothstep(.52,.40,max(f.x,f.y))*(.55+.7*step(hs(vec2(floor(g),3.)),u));}
 float s=9.;for(int j=0;j<7;j++){float w=t*.10+float(j)*.897598;s=min(s,abs(dot(q,vec2(sin(w),cos(w)))-.4926)+step(.80,r));}on+=smoothstep(.020,.005,s)*.85;
 float w=pow(max(0.,sin(a*37.7+sin(r*9.)*.6)),6.)*smoothstep(.75,1.,fract(r*1.3+t*.55+hs(vec2(floor(a*6.),1.))));on+=w*.55*smoothstep(.1,.3,r);on+=exp(-r*5.)*.5*u;gl_FragColor=vec4(c*on*k*1.5,min(1.,on*k));}`;
function ring() {
  const g = ringG?.clone() || new T.BufferGeometry(); if (!ringG) { const P = [], U = [], I = []; for (const r of rows) for (let i = 0; i <= seg; i++) { const a = i / seg * 6.28318; P.push(sin(a) * min(1, r) * CR, 0, cos(a) * min(1, r) * CR); U.push(sin(a) * r, cos(a) * r); } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const n = seg + 1, a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); ringG = g.clone(); }
  const m = new T.Mesh(g, shine(new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { c: { value: new T.Vector3(1, 1, 1) }, u: { value: 0 }, k: { value: 0 }, t: { value: 0 }, sd: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FS }))); m.renderOrder = 3; m.frustumCulled = false; return { m, on: 0 };
}
/* it lies on the ground as the ground is, so its points are set once each time */
export function circle(x, z, c) { let o = rings.find(o => !o.on); if (!o) rings.push(o = ring()); o.on = 1; o.x = x; o.z = z; o.t = 0; o.u = 0; o.out = 0; o.y = height(x, z); const p = o.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(x + p.getX(i), z + p.getZ(i)) - o.y + .07 + (i >= (rows.length - 1) * (seg + 1) ? WALL : 0)); p.needsUpdate = true; o.m.position.set(x, o.y, z); const U = o.m.material.uniforms; U.c.value.set(...c); U.sd.value = rnd(9); o.m.visible = true; G.E.scene.add(o.m); return o; }
/* how: 1 he finished it, 2 you broke it */
export const close = (o, how) => { if (o?.on && !o.out) { o.out = how; o.t9 = 0; } };
function turn(o, dt) { const U = o.m.material.uniforms; o.t += dt; U.t.value = o.t; U.u.value = o.u; let k = smooth(0, .5, o.t) * (.85 + .15 * sin(o.t * 5)); if (o.out) { o.t9 += dt; k *= o.out === 2 ? (o.t9 < .30 ? (Math.floor(o.t9 * 26) % 2 ? .25 : 2.4) : 0) : (1 + 2 * exp(-o.t9 * 9)) * (1 - smooth(.1, .7, o.t9)); if (o.t9 > .75) { o.on = 0; o.m.visible = false; G.E.scene.remove(o.m); } } U.k.value = k * (2.1 - 1.1 * G.night()); }

/* one of each for warm.js, and all of them stay for the game */
export const warm = () => { for (const k of ['jaw', 'net']) while (pool[k].length < 2) pool[k].push(build(k)); if (!rings.length) rings.push(ring()); const g = new T.Group(); for (const k of ['jaw', 'net']) { const q = pool[k][0].g.clone(); q.visible = true; g.add(q); } const r = rings[0].m.clone(); r.visible = true; g.add(r); return [g]; };
