// Sculpts the one scanned komodo skin into the flesh of an age and a path: a baby's round face, a dragon's brow, a tank's hump.
// The skeleton does the big proportions (see shapes.js). This file moves the skin itself, paints it, and makes eyes, claws and small horns.
// Everything is made once per shape and shared. Numbers are metres on the plain komodo, nose at +z, feet on y = 0.
import * as T from 'three';
import { lit } from '../engine.js';
import { clamp, mix, smooth } from '../island.js';
const bell = (d, r) => Math.exp(-d * d / (r * r)), AX = [[-1.75, .05], [-1.27, .115], [-1, .18], [-.72, .26], [-.44, .33], [-.2, .355], [.12, .345], [.42, .36], [.7, .40], [.93, .41], [2, .41]];
const axis = z => { for (let i = 1; i < AX.length; i++) if (z < AX[i][0]) return mix(AX[i - 1][1], AX[i][1], clamp((z - AX[i - 1][0]) / (AX[i][0] - AX[i - 1][0]))); return .41; };
const wob = (x, y, z) => Math.sin(x * 31 + z * 17) * Math.sin(y * 27 - z * 23 + 1.3) * .6 + Math.sin(z * 41 + y * 37 + x * 9) * .4; // the same small irregularity everywhere, never a mirror image
const line = (x, y, z, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return [Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t), t]; };
const EYE = [.077, .455, 1.035];
/* what a shape can ask for:
   snout (length, 1 = adult) blunt dome (forehead) eye (how far the socket stands out) brow (ridge over the eye) nose (bump) jowl hump (shoulders)
   keel (ridge along the back) saw (how toothed that ridge is) lump (bony knobs on the back) sag (belly) breast (chest keel) dew (throat flap) claw (longer claws) */
function warp(q, s, leg, n) {
  let [x, y, z] = q; const ax = Math.abs(x), sg = x < 0 ? -1 : 1, t = 1 - leg, x0 = x, y0 = y, z0 = z;
  if (t > .02) {
    const cy = axis(z), r = Math.hypot(x, y - cy) || 1e-5, ox = x / r, oy = (y - cy) / r, up = clamp(oy), dn = clamp(-oy), push = d => { x += ox * d * t; y += oy * d * t; };
    if (s.hump) push(s.hump * bell(z - .44, .32) * (.25 + .75 * up) * (1 + .12 * wob(x0, y0, z0)));
    if (s.sag) { const b = bell(z - .10, .30); y -= s.sag * b * dn * t; x += ox * s.sag * .55 * b * (1 - up) * t; }
    if (s.breast) { const b = bell(z - .46, .17) * smooth(.35, 1, dn); y -= s.breast * b * t; x *= 1 - .30 * b * t; }
    if (s.dew) { const b = bell(z - .80, .17) * dn ** 3; y -= s.dew * b * t; x *= 1 - .62 * b * t * clamp(s.dew / .05); }
    if (s.jowl) push(s.jowl * bell(z - .955, .085) * bell(y0 - .375, .055) * smooth(.04, .09, ax));
    if (s.dome) push(s.dome * bell(z - 1.02, .10) * up);
    if (s.nose) { y += s.nose * bell(z - 1.205, .035) * smooth(.40, .44, y0) * t; }
    if (s.brow) { const [d, u] = line(ax, y, z, [.074, .492, .955], [.057, .468, 1.100]); const b = s.brow * bell(d, .019) * (1 - .45 * u); x += sg * b * .62 * t; y += b * .80 * t; }
    if (s.eye) { const d = Math.hypot(ax - EYE[0], y0 - EYE[1], z0 - EYE[2]), b = s.eye * bell(d, .030 + s.eye); x += sg * b * .9 * t; y += b * .42 * t; }
    if (s.keel && z0 < 1.0) { const w = bell(x0, .020 + .012 * clamp(z0 + .4)), along = smooth(1.0, .80, z0) * smooth(-1.74, -1.35, z0) * (.55 + .45 * Math.sin(clamp((z0 + 1.7) / 2.6) * 3.14)); y += s.keel * w * along * smooth(.2, .75, up) * (1 + (s.saw || 0) * (Math.abs(((z0 * 13.5 + .2 * wob(0, 0, z0)) % 1 + 1) % 1 - .5) * 3 - .75)) * t; }
    if (s.lump && z0 < .86 && z0 > -1.55) { const row = Math.round(Math.atan2(x0, Math.max(.001, y0 - cy + .04)) / .52), a = Math.atan2(x0, Math.max(.001, y0 - cy + .04)) - row * .52, st = .092, o = ((row & 1) * .5 + 40.3) * st, c = ((z0 + o) % st) / st - .5; if (Math.abs(row) < 4) push(s.lump * Math.max(0, 1 - (a / .235) ** 2 - (c / .46) ** 2) ** .7 * smooth(-.05, .5, up) * smooth(.86, .74, z0) * (.55 + .45 * smooth(-1.4, -.3, z0)) * (1 + .25 * wob(row, 2, Math.floor((z0 + o) / st)))); }
    if (s.snout !== undefined && s.snout !== 1) { const c = 1.0; if (z > c) { const k = clamp((z - c) / .26); z = c + (z - c) * mix(1, s.snout, smooth(0, .35, k)); const f = 1 + (s.blunt || 0) * smooth(.1, .8, k); x *= f; y = .398 + (y - .398) * (1 + (s.blunt || 0) * 1.5 * smooth(.05, .7, k)); } }
  }
  if (s.claw && n >= 0) { const F = n === 2 ? [.41, -.235] : [.385, .42], dx = ax - F[0], dz = z0 - F[1], r = Math.hypot(dx, dz), k = smooth(n === 2 ? .085 : .115, .16, r) * smooth(.075, .02, y0); x += sg * dx / r * s.claw * k; z += dz / r * s.claw * k; y -= .010 * k * clamp(s.claw / .04); if (y < -.004) y = -.004; }
  q[0] = x; q[1] = y; q[2] = z; return q;
}
let base; const made = {}, LIMB = /^[fh][abf][LR]$/;
function prep(j) { // which corners share a spot, how much of each is leg, and the plain normals
  const p = j.geo.attributes.position, n = p.count, si = j.geo.attributes.skinIndex, sw = j.geo.attributes.skinWeight, id = new Uint16Array(n), map = new Map(), leg = new Float32Array(n), foot = new Int8Array(n).fill(-1), names = j.bones.map(b => b[0]); let m = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * 8e3) + ',' + Math.round(p.getY(i) * 8e3) + ',' + Math.round(p.getZ(i) * 8e3); let g = map.get(k); if (g === undefined) map.set(k, g = m++); id[i] = g; let b = 0, bw = 0; for (let q = 0; q < 4; q++) { const w = sw.getComponent(i, q), o = names[si.getComponent(i, q)]; if (LIMB.test(o)) leg[i] += w; if (w > bw) { bw = w; b = o; } } if (/^[fh]f[LR]$/.test(b)) foot[i] = b[0] === 'h' ? 2 : 1; }
  const o = { geo: j.geo, id, m, leg, foot }; o.nor = facing(o, p.array); return o;
}
function facing(o, P) { const ix = o.geo.index.array, id = o.id, N = new Float32Array(o.m * 3); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const g = id[ix[i + k]] * 3; N[g] += x; N[g + 1] += y; N[g + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
export function flesh(j, key, s) {
  if (made[key]) return made[key]; if (base?.geo !== j.geo) base = prep(j);
  const o = base, G = j.geo, p = G.attributes.position, n0 = G.attributes.normal, n = p.count, P = new Float32Array(p.array), N = new Float32Array(n * 3), paint = new Float32Array(n * 3), q = [0, 0, 0];
  for (let i = 0; i < n; i++) { q[0] = P[i * 3]; q[1] = P[i * 3 + 1]; q[2] = P[i * 3 + 2]; warp(q, s, o.leg[i], o.foot[i]); P.set(q, i * 3); }
  const F = facing(o, P), v = new T.Vector3(); // the scan's own fine normals stay, only bent the way the skin was bent
  for (let i = 0; i < n; i++) {
    const g = o.id[i] * 3; v.set(n0.getX(i) + F[g] - o.nor[g], n0.getY(i) + F[g + 1] - o.nor[g + 1], n0.getZ(i) + F[g + 2] - o.nor[g + 2]).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z;
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = 1 - o.leg[i], ny = o.nor[g + 1], cy = axis(z), a = Math.atan2(Math.abs(x), y - cy); // a: 0 on the back, 3.14 under the belly
    paint[i * 3] = clamp(smooth(1.75, 2.35, a) * t * (z > 1.0 ? smooth(.36, .33, y) : 1) + smooth(-.2, -.8, ny) * .5 * o.leg[i] * (y > .1 ? 1 : 0)); paint[i * 3 + 1] = clamp(smooth(2.0, 1.0, a) * mix(1, .75, o.leg[i])); paint[i * 3 + 2] = clamp(t * bell(z - .84, .16) * smooth(1.2, 2.2, a) + t * smooth(-1.2, -1.6, z) * .8);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('paint', new T.BufferAttribute(paint, 3)); for (const k of ['tone', 'skinIndex', 'skinWeight', 'uv', 'hid']) if (G.attributes[k]) g.setAttribute(k, G.attributes[k]); g.setIndex(G.index); g.computeBoundingSphere(); return made[key] = g;
}
/* the same bend for things that sit on the skull: teeth, tongue. c is the joint they hang from */
export const bend = (g0, key, s, c) => made[key] ||= (() => { const g = g0.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = warp([p.getX(i) + c.x, p.getY(i) + c.y, p.getZ(i) + c.z], s, 0, -1); p.setXYZ(i, q[0] - c.x, q[1] - c.y, q[2] - c.z); } g.computeVertexNormals(); return g; })();
export const spot = (s, x, y, z) => warp([x, y, z], s, 0, -1);
export const HEAD = s => ({ snout: s.snout, blunt: s.blunt, dome: s.dome, eye: s.eye, brow: s.brow, nose: s.nose, jowl: s.jowl }); // only what happens to a skull
export const brush = (x, y, z, cy) => { const a = Math.atan2(Math.abs(x), y - cy); return [clamp(smooth(1.75, 2.35, a) * (z > 1.0 ? smooth(.36, .33, y) : 1)), smooth(2.0, 1.0, a), bell(z - .84, .16) * smooth(1.2, 2.2, a)]; }; // belly, back, throat
/* height of this skin on the back, for parts that grow there */
export function roof(g, z, x = 0) { const c = g.roof9 ||= {}, k = z.toFixed(2) + ',' + x.toFixed(2); if (c[k] !== undefined) return c[k]; const p = g.attributes.position; let t = -1; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - z) < .05 && Math.abs(p.getX(i) - x) < .05 && p.getY(i) > t) t = p.getY(i); return c[k] = t < 0 ? .3 : t; }

/* skin colours on top of the scan. The paint attribute says where: x belly, y back and sides, z throat and tail end */
export const coat = () => ({ cB: { value: new T.Color(0, 0, 0) }, cS: { value: new T.Color(0, 0, 0) }, cM: { value: new T.Color(0, 0, 0) }, cA: { value: new T.Color(0, 0, 0) }, cW: { value: new T.Vector4(0, 0, 0, 0) }, cK: { value: 0 } }); // cW: belly, skin, marks, accent. cK: which marks
export function wrap(m, u) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old(s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 paint;varying vec3 vP9;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP9=paint;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP9;uniform vec3 cB,cS,cM,cA;uniform vec4 cW;uniform float cK;').replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      if(cW.x+cW.y+cW.z+cW.w>.001&&gold<.5){vec3 tn=mix(vec3(1.),tint,.6);vec2 rg=diffuseColor.rg/max(tint.rg,.05);float on=(1.-flash.w)*(1.-kRaw)*smoothstep(3.0,2.1,rg.x/max(rg.y,.002)),l9=clamp(dot(diffuseColor.rgb,vec3(.33))*8.,.25,2.),sc=.55+.9*kH;
        float a9=atan(vR.x,vR.y-.34),mk=0.,n9=sin(vR.x*23.+vR.z*11.)*sin(vR.z*19.-vR.y*17.);
        diffuseColor.rgb=mix(diffuseColor.rgb,cS*tn*l9*mix(.75,1.25,kH),cW.y*on);
        if(cK>.5&&cK<1.5){vec2 g=vec2(vR.z*15.+n9*.25,a9*3.4),i=floor(g),f=fract(g)-.5;vec2 h=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*437.58)-.5;float d=length(f-h*.42);mk=smoothstep(.36,.24,d+(kH-.5)*.18)*(.45+.55*step(-.32,h.x+h.y));float bd=smoothstep(.15,.6,sin(vR.z*21.+n9*.9));diffuseColor.rgb*=mix(1.,.50,bd*vP9.y*cW.z*on*(1.-mk)*smoothstep(.98,.80,vR.z));}
        else if(cK<2.5){float w=sin(vR.z*27.+n9*1.5+abs(a9)*1.6);mk=smoothstep(.15,.95,w+(kH-.5)*1.3)*smoothstep(2.1,1.0,abs(a9))*smoothstep(1.1,.85,vR.z);}
        else if(cK<3.5){float e=abs(sin(vR.z*15.+vR.x*9.+n9)*sin(a9*4.2+vR.z*5.));mk=smoothstep(.42,.02,e+(kH-.5)*.35)*(.35+.65*smoothstep(-.7,.5,n9));}
        else if(cK<4.5){mk=smoothstep(1.5,.35,abs(a9)+n9*.35+(kH-.5)*.6);}
        else mk=smoothstep(-.1,.55,n9+(kH-.5)*1.2);
        diffuseColor.rgb=mix(diffuseColor.rgb,cM*tn*sc,mk*vP9.y*cW.z*on);
        diffuseColor.rgb=mix(diffuseColor.rgb,cA*sc,vP9.z*cW.w*on*smoothstep(-.6,.4,n9+.4));
        float b9=vP9.x*cW.x;diffuseColor.rgb=mix(diffuseColor.rgb,cB*tn*sc,b9*.9*on);float sq=abs(fract(vR.z*21.)-.5)*2.;kH=mix(kH,smoothstep(0.,.32,sq)*.9+.1*kH,b9*.75);diffuseColor.rgb*=mix(1.,smoothstep(-.12,.22,sq),b9*.45*on);}`); };
  m.userData.key += 'f';
}

/* an eyeball with a pupil, an iris and a light in it. look: which way it points (the +z of the ball) */
const balls = {}; let eyeM; const EC = { dark: [.012, .009, .007], ring: [.05, .028, .012], glint: [3.2, 3.1, 2.9] };
export const eyeMat = () => eyeM ||= lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .06, envMapIntensity: 1.6 }), s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*vColor*.30;'); });
export function eyeball(r, pupil, slit, iris, side, lid) { // lid: [how far the upper lid hangs, how much it frowns, its colour]
  const key = [r.toFixed(4), pupil, slit, iris, side, lid].join(); if (balls[key]) return balls[key]; const A = [0, pupil * .5, pupil * .97, pupil * 1.03, pupil * 1.03 + (1.0 - pupil) * .5, .98, 1.06, 1.35, 1.8, 2.4, Math.PI], n = 22, P = [], C = [], I = [], hot = iris.map(v => Math.min(1.4, v * 1.7)), low = iris.map(v => v * .55), col = [EC.dark, EC.dark, EC.dark, hot, iris, low, EC.ring, EC.dark, lid[2], lid[2], lid[2]];
  A.forEach((a, i) => { for (let k = 0; k < n; k++) { const f = k / n * 6.2832, sl = i > 0 && i < 4 ? mix(1, Math.hypot(Math.cos(f) * slit, Math.sin(f) * 1.35), clamp(1 - slit)) * (slit < 1 ? 1 : 1) : 1, b = i > 0 && i < 4 ? Math.min(a * sl, .9) : a; P.push(Math.sin(b) * Math.cos(f) * r, Math.sin(b) * Math.sin(f) * r, Math.cos(b) * r); const s = i > 2 && i < 6 ? 1 + .22 * Math.sin(k * 2.7) * Math.sin(k * 1.3 + i) : 1; C.push(...col[i].map(v => v * s)); if (i < A.length - 1) { const u = i * n + k, w = i * n + (k + 1) % n; I.push(u, u + n, w, w, u + n, w + n); } } });
  for (const [ax, ay, sz] of [[.42, .50, .17], [-.30, -.34, .07]]) { const c = new T.Vector3(Math.sin(ax), Math.sin(ay), .85).normalize(), u = new T.Vector3(1, 0, 0).cross(c).normalize(), w = c.clone().cross(u), o = P.length / 3; P.push(c.x * r * 1.012, c.y * r * 1.012, c.z * r * 1.012); C.push(...EC.glint.map(v => v * (sz > .1 ? 1 : .35))); for (let k = 0; k < 9; k++) { const f = k / 9 * 6.283, d = c.clone().addScaledVector(u, Math.cos(f) * sz).addScaledVector(w, Math.sin(f) * sz).normalize().multiplyScalar(r * 1.008); P.push(d.x, d.y, d.z); C.push(...EC.glint.map(v => v * (sz > .1 ? 1 : .35))); I.push(o, o + 1 + k, o + 1 + (k + 1) % 9); } }
  for (const [cover, ax, thick] of [[lid[0], new T.Vector3(side * lid[1], 1, -.42).normalize(), 1.10], [.80, new T.Vector3(0, -1, -.50).normalize(), 1.07]]) { // two lids: shells over the ball, thicker at the rim
    const u = new T.Vector3(1, 0, 0).cross(ax).normalize(), w = ax.clone().cross(u), o = P.length / 3, m = 6, k9 = 18; for (let i = 0; i <= m; i++) for (let k = 0; k < k9; k++) { const a = Math.min(i, m - 1) / (m - 1) * cover, f = k / k9 * 6.2832, d = ax.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.cos(f) * Math.sin(a)).addScaledVector(w, Math.sin(f) * Math.sin(a)).multiplyScalar(r * (i === m ? .99 : thick + (i === m - 1 ? .025 : 0))); P.push(d.x, d.y, d.z); const s = (i > m - 2 ? .55 : i > m - 3 ? 1.25 : 1) * (1 + .18 * Math.sin(k * 4.1 + i * 2.3)); C.push(lid[2][0] * s, lid[2][1] * s, lid[2][2] * s); if (i < m) { const p = o + i * k9 + k, q = o + i * k9 + (k + 1) % k9; I.push(p, p + k9, q, q, p + k9, q + k9); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return balls[key] = g;
}

/* small horn: claws, cheek spikes, brow buds. path: points of its middle line, r: thickness at the root. It starts wide in the skin, bends, and ends worn and pale */
export function horn(L, path, r, o = {}) { L.push({ path: path.map(p => new T.Vector3(...p)), r, flat: 1, twist: 0, ...o }); }
let hornM; export const hornMat = () => hornM ||= lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, envMapIntensity: 1.1 }));
export function weldHorns(key, list, c) {
  if (made[key]) return made[key]; const P = [], C = [], I = [], up = new T.Vector3(0, 1, 0), S = 8, R = 9, t = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), q = new T.Vector3();
  list.forEach((h, hi) => { const cv = new T.CatmullRomCurve3(h.path), o = P.length / 3, dk = h.dark || [.055, .038, .028], lt = h.light || [.52, .42, .27];
    for (let i = 0; i <= R; i++) { const k = i / R, a = cv.getPoint(k); cv.getTangent(k, t); u.crossVectors(Math.abs(t.y) > .95 ? new T.Vector3(1, 0, 0) : up, t).normalize(); w.crossVectors(t, u); const rr = h.r * (i === R ? .02 : (1 - k) ** .72 * (1 + .55 * Math.exp(-k * 11)) * (1 + .05 * Math.sin(i * 2.6 + hi))); for (let s = 0; s < S; s++) { const f = s / S * 6.2832 + h.twist * k; q.copy(a).addScaledVector(u, Math.cos(f) * rr).addScaledVector(w, Math.sin(f) * rr * h.flat); P.push(q.x - c.x, q.y - c.y, q.z - c.z); const m = smooth(.10, .95, k) * (.85 + .15 * Math.sin(s * 2.1 + hi)), g = 1 + .16 * Math.sin(i * 3.1 + s); C.push(...dk.map((v, z) => mix(v, lt[z], m) * g)); if (i < R) { const x = o + i * S + s, y = o + i * S + (s + 1) % S; I.push(x, y, x + S, y, y + S, x + S); } } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return made[key] = g;
}
/* the back of the mouth. The scan is open there, so with a wide open jaw you could look right through the cheeks */
let gulpG, gulpM; export function throat() { gulpG ||= (() => { const g = new T.SphereGeometry(1, 14, 10).scale(.074, .062, .064), p = g.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const k = clamp(p.getZ(i) / .064), e = clamp(1.25 - Math.hypot(p.getX(i) / .074, p.getY(i) / .062)); C.push(.26 - .20 * k * e, .035 - .027 * k * e, .030 - .022 * k * e); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; })(); gulpM ||= lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .38 })); const m = new T.Mesh(gulpG, gulpM); m.position.set(0, -.022, .030); return m; }
