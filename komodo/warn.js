// What you see before you are hit: the rings under the rockets, the lane in front of a charge, the red line of a rifle.
import * as T from 'three';
import { U, shine } from './engine.js';
import { FAM } from './gear.js';
import { V, clamp, mix, smooth, rnd, height, wet } from './island.js';
import * as A from './sound.js';
import * as EL from './elements.js';
const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, turn = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
let G, me, fx; export const init = g => { G = g; me = g.me; fx = g.fx; };

/* the lanes and the rifle lines live on the clock of the sparks (fx.step). That one runs on the death screen, in a film and while you evolve too, so nothing stays behind there. It runs before the animals, and whoever still aims draws his line again */
const live = () => G.playing() && !G.filming(), beat = { pts: [], up: l => { let n = 0; for (const o of rods) if (o.visible) { o.visible = false; n++; } lane(l.dt); for (const o of lanes) if (o.b) n++; if (!n) l.t = 0; } };
const wake = () => { beat.t = beat.d = 1e9; if (!fx.lines.includes(beat)) { beat.on = 0; fx.lines.push(beat); } };

/* ---- rockets ---- they go up, choose a spot on the ground, and come down on it. The ring lies there for the whole way down and does not move any more */
export const UP = .38, DOWN = 1.15, BLAST = 1.6; const flights = [];
/* p: where it leaves him, w: the way it leans at first, i: 0 for the first of a salvo, d: damage */
export function rocket(b, p, w, i, d) { EL.shoot({ x: p.x, y: p.y, z: p.z, vx: sin(w) * 5, vz: cos(w) * 5, vy: 8, r: .10, len: 3, c: [1, .5, .14], d, f: 'ember', by: b, t: UP + DOWN + .5, boom: BLAST, smoke: 1 }); flights.push({ q: EL.incoming[EL.incoming.length - 1], i, t: 0 }); }
/* the first one falls where you are, the others close by, never ahead of you: who keeps walking gets away from all of them */
function mark(o) {
  const a = rnd(6.28), r = (o.i ? rnd(.5, 1.0) : 0) + (me.hid > .5 ? rnd(2, 4) : 0); let x = sin(a) * r, z = cos(a) * r; if (me.speed > .5 && x * sin(me.yaw) + z * cos(me.yaw) > 0) { x = -x; z = -z; }
  const q = o.q; o.x = me.pos.x + x; o.z = me.pos.z + z; o.y = height(o.x, o.z); o.p = [q.x, q.y, q.z]; o.v = [q.vx * DOWN, q.vy * DOWN, q.vz * DOWN]; const l = hyp(o.x - q.x, o.z - q.z) || 1; o.w = [(o.x - q.x) / l * 5 * DOWN, -22 * DOWN, (o.z - q.z) / l * 5 * DOWN]; fx.ring(o.x, o.z, BLAST + .3 * me.size, FAM.ember.c.map(v => v * (1 + 2.2 * G.night())), DOWN, { hold: 1, w: o.i ? .13 : .28 }); o.ring = fx.rings[fx.rings.length - 1];
}
function fly(dt) {
  for (let i = flights.length - 1; i >= 0; i--) { const o = flights[i], q = o.q; o.t += dt; if (q.back || !EL.incoming.includes(q)) { if (o.ring) o.ring.t = Math.min(o.ring.t, .02); flights.splice(i, 1); continue; } if (o.t < UP) continue; if (!o.ring) mark(o);
    const u = clamp((o.t - UP + dt) / DOWN), u2 = u * u, u3 = u2 * u, k = dt > .001 ? 1 / dt : 0, at = (a, v, w, e) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * v + (3 * u2 - 2 * u3) * e + (u3 - u2) * w; q.vx = (at(o.p[0], o.v[0], o.w[0], o.x) - q.x) * k; q.vy = (at(o.p[1], o.v[1], o.w[1], o.y - .1) - q.y) * k; q.vz = (at(o.p[2], o.v[2], o.w[2], o.z) - q.z) * k; if (!k) q.vx = q.vy = q.vz = 0; }
}

/* ---- the lane of a charge ---- it swings with the animal while he aims, stands still for the last LOCK seconds, and he runs straight down it */
export const LOCK = .25; const NL = 22, NW = 2, lanes = []; let laneM;
const mat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.SrcAlphaFactor, blendDstAlpha: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { k: { value: 0 }, a: { value: 1 }, n: U.night, s: { value: new T.Vector2(1, 10) }, lk: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform float k,a,n,lk;uniform vec2 s;void main(){float x=abs(u.x*2.-1.)*s.x,d=u.y*s.y,e=s.x-x,end=smoothstep(1.,.72,u.y)*smoothstep(0.,.8,d);
    float rim=smoothstep(.0,.05,e)*smoothstep(.20,.09,e),in1=smoothstep(0.,.08,e),f=smoothstep(k,k-.04,u.y),fr=smoothstep(.05,0.,abs(u.y-k))*in1,c=fract((d-x*.9)/1.9),ch=smoothstep(.0,.06,c)*smoothstep(.30,.22,c)*in1;
    float g=(rim*(.75+.5*lk)+f*in1*(.30+.22*lk)+ch*(.16+.34*f)+fr*.5*(1.-lk))*end*a,dk=max(smoothstep(.0,.04,e)*smoothstep(min(.56,s.x*.7),.22,e)*.76,in1*(.18+.12*f)+ch*.24)*end*a;/* dk: it lies on burnt ground, or on glowing melt you would not see it */
    float q=min(n,1.);g*=mix(1.,min(1.15,.30+.62*g)*smoothstep(.03,.12,g),q);gl_FragColor=vec4(mix(vec3(1.,.21,.035),vec3(1.,.045,.015),q)*g*(1.+.35*n),max(mix(g*.42,1.-exp(-26.*g),q),dk));}` /* it is light, also in alpha, or the blue of the night turns the red into dusty pink */ });
const strip = () => new T.PlaneGeometry(1, 1, NW, NL);
export const warm = () => [new T.Mesh(strip(), laneM ||= mat()), new T.Mesh(rodG(), rodM()), new T.Mesh(bandG(), glow())];
const lay = o => { const p = o.m.geometry.attributes.position, f = sin(o.yaw), g = cos(o.yaw); for (let j = 0, i = 0; j <= NL; j++) for (let q = 0; q <= NW; q++, i++) { const r = (1 - j / NL) * o.L, w = (q / NW * 2 - 1) * o.w, x = o.x + f * r + g * w, z = o.z + g * r - f * w; p.setXYZ(i, x, height(x, z) + Math.max(0, wet(x, z)) + .08, z); /* on the water, like the rings in vfx.js */ } p.needsUpdate = true; };
/* the same stripe for somebody who lays it himself: see ram() in wrath.js */
export const bare = () => { const m = new T.Mesh(strip(), (laneM ||= mat()).clone()); m.material.uniforms.n = U.night; return m; }; export { lay };
/* half the width. As wide as the place where his body and yours touch, so whoever stands outside does not get hit */
export const wide = b => Math.max(b.K.r * b.size * .92, b.K.r + .06 + .25 * me.size);
/* does he run you down? Only when your body is on his line, or over its edge by no more than your own flank */
export const struck = (b, d) => { if (d > Math.max(b.K.r + .55 + me.size * .5, wide(b) + .3 * me.size)) return false; const x = me.pos.x - b.x, z = me.pos.z - b.z; return Math.abs(x * cos(b.yaw) - z * sin(b.yaw)) < wide(b) + .25 * me.size; };
/* called on every step while he aims. Returns the way he should turn to: a little ahead of you when you run across */
export function charge(b, dt) {
  let o = b.lane9; if (live() && (!o || o.b !== b || o.off)) { o = lanes.find(q => q.off && q.a <= 0) || (() => { const m = new T.Mesh(strip(), (laneM ||= mat()).clone()); m.material.uniforms.n = U.night; m.frustumCulled = false; m.renderOrder = 2.95; /* over the mist of a poison cloud */ G.E.scene.add(m); const q = { m }; lanes.push(q); return q; })(); Object.assign(o, { b, off: 0, a: 0, t: 0, T: Math.max(.3, b.t) }); o.m.visible = true; b.lane9 = o; scrape(b); wake(); }
  if (o?.b === b && !o.off) { o.t += dt; const lk = b.t <= LOCK; if (!lk || !o.lk) { o.x = b.x; o.z = b.z; o.yaw = b.yaw; o.w = wide(b); o.L = 1.42 * b.K.run * 1.56 + b.K.r; lay(o); } o.lk = lk; o.k = clamp(o.t / o.T); }
  if (rnd() < dt * 26) { const s = rnd() > .5 ? .3 : -.3, r = -.5 * b.K.r; G.puff(b.x + sin(b.yaw) * r + cos(b.yaw) * s, b.z + cos(b.yaw) * r - sin(b.yaw) * s, 1, { size: .8 + b.K.r }); }
  const d = hyp(me.pos.x - b.x, me.pos.z - b.z), t = Math.min(.8, d / (b.K.run * 1.42)) * (b.K.stomp ? .6 : .45), v = Math.min(me.speed || 0, 7); return Math.atan2(me.pos.x + sin(me.yaw) * v * t - b.x, me.pos.z + cos(me.yaw) * v * t - b.z);
}
/* the hoof goes over the ground: dust flies back, and you hear it */
function scrape(b) { const x = b.x + sin(b.yaw) * b.K.r * 1.3, z = b.z + cos(b.yaw) * b.K.r * 1.3; G.puff(x, z, b.K.r > .6 ? 9 : 5, { size: .9 + .6 * b.K.r, v: 1.3 }); G.scar?.(x, z, .3 + .35 * b.K.r, 'foot', b.yaw, .8); A.hiss(.28 * clamp(1.4 - hyp(me.pos.x - b.x, me.pos.z - b.z) / 26), .28, 620, .9, 210); }
const lane = dt => { for (const o of lanes) { const b = o.b; if (!b) continue; const on = !b.dead && live() && b.lane9 === o && (b.state === 'aim' || b.state === 'rush'); if (!on) o.off = 1; o.a = clamp(o.a + (on ? b.state === 'aim' ? 8 : o.a > .6 ? -1.6 : 0 : -5) * dt); if (o.off && o.a <= 0) { o.m.visible = false; if (b.lane9 === o) b.lane9 = null; o.b = null; continue; } const u = o.m.material.uniforms; u.k.value = b.state === 'aim' ? o.k : 1; u.a.value = o.a * (b.K.r < .6 ? .62 : 1); u.lk.value = o.lk || b.state === 'rush' ? 1 : 0; u.s.value.set(o.w, o.L); } };

/* ---- the rifle ---- a red line you can see from the side and from behind, a glint on the scope, and a white blink before the shot */
const PX = p => hyp(p.x - G.E.cam.position.x, p.y - G.E.cam.position.y, p.z - G.E.cam.position.z) * .00125 * (G.E.cam.fov / 60 + .1); // about the size of one point on a screen of 1080 lines
/* light added to bright sand only turns it pale, so the core of the line is a solid thin rod, and the glow is a flat band round it that faces you. Every hunter keeps his own pair (b.rod9) */
let rodQ, bandQ, bandM; const rods = [], X = V(), Y = V(), Z = V(), M4 = new T.Matrix4(), rodG = () => rodQ ||= new T.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(1.5708), rodM = () => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, depthWrite: false, fog: false });
const bandG = () => bandQ ||= new T.PlaneGeometry(2, 1).rotateX(1.5708), glow = () => { const m = (bandM ||= shine(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: new T.Vector3() } }, vertexShader: 'varying float u;void main(){u=position.x*3.4;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float u;uniform vec3 c;void main(){float x=abs(u);vec3 l=c*.095*max(0.,1.-x/3.4)+(c+.3)*.45*max(0.,1.-x/.85);gl_FragColor=vec4(l,.333*max(l.r,max(l.g,l.b)));}' }))).clone(); return m; };
const pair = () => { const o = new T.Mesh(rodG(), rodM()), g = new T.Mesh(bandG(), glow()); o.g = g; for (const m of [o, g]) { m.frustumCulled = false; m.renderOrder = m === g ? 5 : 2; m.matrixAutoUpdate = false; } return o; };
function rod(b, p, q, w, c, w2, c2) {
  let o = b.rod9; if (!o || o.b !== b) { o = rods.find(r => !r.visible && (r.b.dead || r.b.state === 'gone' || r.b.state !== 'aim')); if (!o) { o = pair(); o.add(o.g); G.E.scene.add(o); rods.push(o); } o.b = b; b.rod9 = o; }
  Z.subVectors(q, p); const l = Z.length() || 1; Z.divideScalar(l); Y.set(p.x + q.x, p.y + q.y, p.z + q.z).multiplyScalar(.5); X.subVectors(G.E.cam.position, Y).cross(Z).normalize(); const U9 = V().crossVectors(Z, X); o.visible = true;
  o.matrix.makeBasis(X.clone().multiplyScalar(w), U9.multiplyScalar(w), Z.clone().multiplyScalar(l)).setPosition(Y); o.g.matrix.makeScale(w2 * 3.4 / w, 1, 1); o.matrixWorldNeedsUpdate = true; o.material.color.setRGB(...c); o.g.material.uniforms.c.value.set(...c2); wake();
}
/* p: the barrel, q: where the line ends, k: 0 to 1 how sure he is, left: seconds to the shot, on: the line ends on you */
export function laser(b, p, q, k, left, on) {
  if (!live()) return;
  const dk = G.night(), hot = left < .25, c = hot ? (sin(left * 75) > -.2 ? [2.6, 2.3, 2.1] : [1.5, .10, .05]) : [1.25 + 3.6 * dk, .07 + .05 * dk, .035], w = Math.max(.030 + .014 * k, Math.max(PX(p), PX(q)) * (2.4 + .8 * k)); rod(b, p, q, w * .55, hot ? c : [1.1 + 1.6 * dk, .015, .02], w * (hot ? 1.4 : 1), c);
  const f = b.body.gun, g = f.localToWorld(V(0, .075, .20)), s = .20 + .22 * k + .05 * sin(G.time() * 23), far = clamp(hyp(p.x - G.E.cam.position.x, p.z - G.E.cam.position.z) / 14, .8, 2); fx.spark(g.x, g.y, g.z, hot ? [1, .95, .85] : [1, .62, .42], { v: 0, size: s * far, life: .05, k: 3 + 2 * k }); if (on) fx.spark(q.x, q.y, q.z, hot ? [1, .9, .8] : [1, .16, .07], { v: 0, size: (.26 + .16 * k) * Math.max(1, me.size), life: .05, k: 3 });
  if (dk > .3 && rnd() < .5) { const h = b.body.b.chest.getWorldPosition(V()); fx.flash(h.x + sin(b.yaw) * .5, h.y + .1, h.z + cos(b.yaw) * .5, [1, .62, .3], 7 * dk, .09); }
}
export const step = dt => fly(dt);
export const clearAll = () => { flights.length = 0; for (const o of rods) o.visible = false; for (const o of lanes) { o.m.visible = false; o.a = 0; o.off = 1; if (o.b) o.b.lane9 = null; o.b = null; } };
