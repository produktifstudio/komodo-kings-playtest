// Hard parts: plates, quills, the club and the blade. Every one is a single mesh that bends with the skin (see wear.js).
import * as T from 'three';
import { lit } from '../../engine.js';
import { Hide, skin, wear, dice, clamp, mix, step, add, dot, cross, unit, lerp } from '../wear.js';
const PI = Math.PI, { sin, cos, abs, hypot, max, min, pow } = Math;
/* ---------- one material for all of it: bone and horn with growth rings, pits, cracks and worn edges, and banded quills ---------- */
const mats = {}, PATCH = u => s => {
  s.uniforms.el = u;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 full;attribute vec4 aux;varying vec3 vF;varying vec4 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=full;vA=aux;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vF;varying vec4 vA;uniform vec4 el;float hH,hW,hG;
    float h31(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    float sd=fract(vA.w),kind=floor(vA.w);hH=0.;hW=vA.y;hG=0.;
    if(kind<.5){ // plate and bone. vA.x: rings from the middle to the rim
      float a=n3(vF*46.),b=n3(vF*130.),d=n3(vF*vec3(300.,300.,240.));
      float rg=vA.x*5.5+a*.55+sd*3.,rl=abs(fract(rg)-.5)*2.,ring=smoothstep(.62,.98,rl)*smoothstep(.12,.35,vA.x);
      float pit=smoothstep(.68,.84,b)*(1.-vA.y*.6),ck=1.-smoothstep(.0,.045,abs(n3(vF*vec3(34.,34.,22.)+7.)-.5));ck*=smoothstep(.45,.7,a);
      hW=clamp(vA.y+(b-.5)*.30+(a-.5)*.26,0.,1.);hW=smoothstep(.34,.92,hW);
      vec3 bone=vec3(.60,.50,.35)*mix(.8,1.12,d);
      diffuseColor.rgb*=mix(.74,1.26,a)*mix(.86,1.14,d);diffuseColor.rgb=mix(diffuseColor.rgb,bone,hW*.80);
      diffuseColor.rgb*=1.-.26*ring*(1.-hW*.6)-.28*pit-.45*ck;diffuseColor.rgb*=mix(.16,1.,vA.z);
      hH=-ring*.35-ck*.30+a*.8;hG=ring*(1.-hW)*vA.z*smoothstep(.45,.75,vA.x);
    }else if(kind<1.5){ // quill. vA.x: root to tip
      float t=vA.x+(sd-.5)*.10,bd=smoothstep(.06,.20,t)*(1.-smoothstep(.44,.52,t))+smoothstep(.58,.63,t)*(1.-smoothstep(.78,.86,t))*.9;
      vec3 dk=diffuseColor.rgb,pl=vec3(.66,.56,.40)*mix(.62,1.15,sd);diffuseColor.rgb=mix(dk,pl,clamp(bd,0.,1.)*vA.y);diffuseColor.rgb*=mix(.12,1.,vA.z);hW=.45;hG=smoothstep(.86,1.,vA.x)*vA.y*1.6;
    }else{ // cutting edge. vA.y: 0 spine .. 1 edge
      float a=n3(vF*vec3(40.,40.,40.)),d=n3(vF*vec3(420.,420.,60.)),st=n3(vec3(vA.x*14.,vA.y*46.,sd*9.));
      hW=smoothstep(.50,.80,vA.y+(a-.5)*.22);vec3 bone=vec3(.70,.62,.47)*mix(.82,1.1,st);
      diffuseColor.rgb*=mix(.65,1.35,a)*mix(.78,1.2,st);diffuseColor.rgb=mix(diffuseColor.rgb,bone,hW*.92);float nk=smoothstep(.66,.86,n3(vec3(vA.x*60.,vA.y*24.,sd*9.)))*(.4+.6*a);
      diffuseColor.rgb*=1.-.35*nk*(1.-hW*.7);diffuseColor.rgb*=mix(.18,1.,vA.z);hH=st*.35+a*.4;hW*=1.35;hG=(1.-smoothstep(.0,.10,abs(vA.y-.56)))*vA.z*smoothstep(.05,.3,vA.x);
    }`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(.86,.42,hW),.22,1.);')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float dt=dot(sx,a)*faceDirection,kd=.0024*smoothstep(16.,2.,length(vViewPosition));vec3 gr=sign(dt)*(dFdx(hH)*a+dFdy(hH)*b);normal=normalize(abs(dt)*normal-kd*gr);}')
  .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=el.rgb*el.w*hG;')
  .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.35,1.,vA.z);reflectedLight.indirectSpecular*=vA.z*vA.z;');
};
const hard = c => { const id = c ? c.getHexString() : '-'; return mats[id] ||= (() => { const m = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), PATCH({ value: c ? new T.Vector4(c.r, c.g, c.b, .34) : new T.Vector4() })); m.userData.key = 'hard'; return m; })(); };
/* ---------- colours, linear light ---------- */
const ROOT = [.030, .019, .012], SHELL = [.088, .066, .047], HORN = [.260, .200, .135], KNOT = [.235, .182, .125], shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/* ---------- a horn: a curved, tapering spike that flares into the skin. bend: what the tip does, flat: how thin, side: which way it is wide ---------- */
function horn(H, base, small, dir, len, r, z, o = {}) {
  const { bend = [0, 0, 0], side = [0, 0, 1], flat = 1, seg = 7, rings = 6, col = HORN, sd = .5, wear: wr = .75, gz = z, ridge = .12, flare = 1.45, dark = .42 } = o, prev = []; let last;
  for (let i = 0; i <= rings; i++) { const t = i / rings, c = add(add(base, dir, len * t - r * (i ? .35 : 1.1)), bend, len * t * t), tan = unit(add(dir, bend, 2 * t)), u = unit(add(side, tan, -dot(side, tan))), v = cross(tan, u), rr = r * (i ? pow(1 - t, .82) * (1 + .10 * sin(t * 23 + sd * 40) * (1 - t)) : flare) * (i === 1 ? 1.12 : 1), a = []; const k = { col: lerp(shade(col, dark), col, step(0, .5, t)), x: [t, clamp(step(.25, 1, t) * wr), i ? mix(.5, 1, step(0, .35, t)) : .2, sd * .98] };
    if (i === rings) { const tip = H.put(add(small, dir, .002), c, gz, k.col, k.x); H.cap(last, seg, tip); break; }
    for (let q = 0; q < seg; q++) { const an = q / seg * 2 * PI, w = 1 + ridge * cos(an * 3 + sd * 9), p = add(add(c, u, cos(an) * rr * w), v, sin(an) * rr * flat * w); a.push(H.put(add(add(small, u, cos(an) * rr * .3), v, sin(an) * rr * flat * .3), p, gz, k.col, k.x)); }
    if (last !== undefined) H.strip(last, a[0], seg); last = a[0]; }
}
/* ---------- one bony plate lying on the skin like a roof tile: tucked in at the front, lifted at the back, with a keel that ends in a hook ---------- */
const COLS = [[-1, -.5, 0, .5, 1], [-1, -.58, -.17, 0, .17, .58, 1]], ROWS = [[1, .35, -.45, -1], [1, .5, 0, -.5, -1], [1, .62, .2, -.2, -.6, -1]];
function scute(H, z, a, L, wd, o) { // L: half length, wd: half width in metres
  const S = skin(), { h = .02, keel = .02, hook = .3, lift = .012, cols = 0, rows = 1, sd, tuck = 0, side = 0, col = SHELL } = o, r0 = max(.02, S.rad(z, a)), D = dice(sd * 99991 | 0), skew = (D() - .5) * .24, off = (D() - .5) * .10, c1 = shade([col[0] * (.92 + D() * .16), col[1], col[2] * (.9 + D() * .2)], .74 + D() * .55), C = COLS[cols], Rw = ROWS[rows], nc = C.length, nr = Rw.length, id = [], rim = [], rp = [];
  const spot = (u, v, hh, k = 1) => { const zz = z + u * L * k, aa = a + (v * wd + skew * wd * u) * k / r0, n = S.nor(clamp(zz, -1.70, .93), aa); return add(S.at(zz, aa), n, hh); }, bz = clamp(z, -1.73, .95);
  Rw.forEach((u, i) => { const w = mix(mix(.95, .60, step(.0, 1, u)), .50, step(-.45, -1, u)), row = []; C.forEach((v, j) => { const edge = i === 0 || i === nr - 1 || j === 0 || j === nc - 1, jt = edge ? .11 : .04, uu = u + (i === nr - 1 ? -.26 * (1 - abs(v)) : i === 0 ? .12 * (1 - v * v) : 0) + (D() - .5) * jt, vv = v * w + (abs(v) < .1 ? off * (1 - abs(u)) : (D() - .5) * jt);
    const kv = abs(v) < .1 ? 1 : abs(v) < .2 ? .46 : abs(v) < .7 ? .10 : 0, ku = u > -.55 ? pow((1 - u) / 1.55, 1.25) : mix(1, .62, (-.55 - u) / .45), hh = h * (edge ? .72 : 1) + lift * step(.6, -1, u) + keel * kv * ku - tuck * h * max(0, v * side), P = spot(uu, vv, hh); P[2] -= hook * keel * kv * ku;
    const wr = clamp((edge ? .42 + .22 * step(.2, -1, u) : 0) + (abs(v) < .1 ? .30 + .62 * ku * min(1, keel / .03) : abs(v) < .2 ? .20 * ku : 0)), q = H.put(spot(uu * .62, vv * .62, -.004), P, bz, c1, [clamp(hypot(uu - .1, vv) * .78), wr, mix(.86, 1, kv) * mix(1, .42, step(.55, 1, u)), sd * .98]); row.push(q); if (edge) rp[q] = [uu, vv]; }); id.push(row); });
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const A = id[i][j], B = id[i][j + 1], C1 = id[i + 1][j], E = id[i + 1][j + 1]; if ((j < nc / 2 - .5) === (i % 2 === 0)) H.i.push(A, B, C1, B, E, C1); else H.i.push(A, B, E, A, E, C1); }
  for (let j = 0; j < nc; j++) rim.push(id[0][j]); for (let i = 1; i < nr; i++) rim.push(id[i][nc - 1]); for (let j = nc - 2; j >= 0; j--) rim.push(id[nr - 1][j]); for (let i = nr - 2; i > 0; i--) rim.push(id[i][0]);
  const lo = rim.map(q => { const [u, v] = rp[q]; return H.put(spot(u * .60, v * .60, -.012), spot(u * .95, v * .95, -.014), bz, ROOT, [1, 0, 0, sd * .98]); }); rim.forEach((q, i) => { const j = (i + 1) % rim.length; H.i.push(q, lo[i], rim[j], rim[j], lo[i], lo[j]); });
}
const grown = p => pow(p.k, .75); // a young one shows its new part a little earlier than its size alone would
/* ---------- plates ---------- */
function platesG(t) {
  const H = new Hide(0), S = skin(), D = dice(7 + t), big = z => clamp(.50 + .58 * step(.90, .40, z) - .62 * step(-.25, -1.35, z), .2, 1.1);
  const tall = [0, .026, .052, .078][t], row = (a0, hw, z0, z1, gap, o) => { let z = z0; while (z > z1) { const b = big(z), L = gap * b * (1 + (D() - .5) * .22), r = S.rad(z, a0); for (const q of a0 ? [1, -1] : [1]) scute(H, z + (a0 ? (D() - .5) * .024 : 0), q * a0 + (D() - .5) * .04, L * .62, hw * r * (.95 + D() * .14), { ...o, side: -q, h: o.h * b, keel: o.keel * b * (.8 + D() * .4), lift: o.lift * b, sd: D() * .97 + .01 }); z -= L; } };
  row(1.16, .42, .58, -.80, .200, { h: .015, keel: tall * .42, hook: .5, lift: .010, tuck: 1, rows: 0 });
  row(.62, .40, .76, -1.12, .186, { h: .019, keel: tall * .72, hook: .5, lift: .012, tuck: .7, rows: 1 });
  row(0, .40, .84, -1.38, .178, { h: .026, keel: tall, hook: .5, lift: .014, cols: 1, rows: 2 });
  if (t > 1) for (const q of [1, -1]) for (const [z, l, r] of [[.72, .46, .7], [.52, 1, 1], [.36, .88, .95], [.18, .60, .8], [.0, .56, .75], [-.17, .74, .85], [-.33, .84, .85], [-.50, .56, .7], [-.68, .42, .55], [-.86, .32, .42]].slice(0, t > 2 ? 9 : 7)) { const a = q * (1.28 + D() * .08), n = S.nor(z, a), L = (t > 2 ? .36 : .20) * l * (.9 + D() * .2); horn(H, S.at(z, a), S.at(z, a, -.01), unit([n[0], n[1] * .6 + .34, n[2] - .10]), L, (t > 2 ? .042 : .034) * r, z, { bend: [q * .04, .16, -.24], side: [0, 0, 1], flat: .60, seg: 7, rings: 5, sd: D(), wear: 1 }); }
  return H.done();
}
export const plates = { slot: 'back', grow(p) { wear(p, 'plates' + p.tier, () => platesG(p.tier), hard(p.c), grown(p), grown(p)); } };
/* ---------- quills ---------- */
const WIN = [.70, .34, -.02, -.42], win = z => WIN.map((c, i) => z >= c ? (i ? clamp(1 - (z - c) / (WIN[i - 1] - c)) : 1) : i < 3 ? clamp(1 - (c - z) / (c - WIN[i + 1])) : 1);
function quillsG(t) {
  const H = new Hide(4), S = skin(), D = dice(31 + t), m = [0, .84, 1.04, 1.26][t];
  // long over the shoulders, a dip behind them, then a second, longer burst over the hips
  const env = z => .50 + .52 * step(.92, .55, z) * step(.02, .42, z) + .68 * step(.12, -.16, z) * step(-.78, -.34, z);
  const one = (z, a, L, r, lie, up, seg, bright, sd) => { const n = S.nor(z, a), base = S.at(z, a, -.008), back = unit(add([0, 0, -1], n, n[2])), out = [sin(a) * (a < 0 ? 1 : 1), 0, 0], jx = (D() - .5) * .46, jy = (D() - .5) * .30 + pow(D(), 3) * .7, W = win(z);
    const ray = (th, fan) => unit(add(add(add(add([0, 0, 0], n, sin(th)), back, cos(th)), out, fan), [1, 0, 0], jx)), d0 = ray(lie + jy, .50), d1 = ray(up + jy * .4, .62), u = unit(cross(d0, n)), v = cross(u, d0); let last;
    const c0 = lerp([.016, .011, .008], [.046, .030, .019], D()); for (let i = 0; i <= seg; i++) { const q = i / seg, P = add(add(base, d0, L * q), back, .22 * q * q * L * sin(lie)), Q = add(add(base, d1, L * q), back, .16 * q * q * L), rr = r * (q < .3 ? mix(.75, 1, q / .3) : pow(1 - (q - .3) / .7, .7)), x = [q, bright, step(-.02, .34, q), 1 + sd * .97], more = add(Q, P, -1), mm = W.map(w => shade(more, w));
      if (i === seg) { H.cap(last, 3, H.put(base, P, z, c0, x, mm)); break; } let first; for (let k = 0; k < 3; k++) { const an = k / 3 * 2 * PI + sd * 6, off = add(add([0, 0, 0], u, cos(an) * rr), v, sin(an) * rr), id = H.put(add(base, off, .5), add(P, off), z, c0, x, mm); if (!k) first = id; } if (last !== undefined) H.strip(last, first, 3); last = first; } };
  const pick = (n, z0, z1, a1, f) => { let x = D(), y = D(); for (let i = 0; i < n; i++) { x = (x + .7548776662) % 1; y = (y + .5698402910) % 1; const v = y * 2 - 1; f(mix(z0, z1, x), v * pow(abs(v), .3) * a1); } };
  pick([0, 150, 180, 196][t], .80, -.80, .90, (z, a) => { const e = env(z), mid = 1 - abs(a) / 1.25; one(z, a, (.20 + .16 * mid) * e * m * (.72 + D() * .5), (D() < .3 ? .0112 : .0088), .52 + .28 * mid, 1.02 + .36 * mid, 3, 1, D()); });
  pick([0, 80, 96, 100][t], .88, -1.20, .70, (z, a) => one(z, a, (.07 + .06 * D()) * m * mix(1, .6, step(-.5, -1.2, z)), .0085, .38 + D() * .3, .95, 2, .15, D())); // short dark bristles between them
  pick([0, 46, 60, 66][t], .90, -1.10, .13, (z, a) => one(z, a, (.13 + .11 * D()) * mix(env(z), 1, .3) * m, .0088, .80 + D() * .25, 1.38, 2, .35, D())); // the boar's crest down the middle
  // the dark, bristly hide they grow out of
  let last; for (let i = 0; i <= 34; i++) { const z = mix(.90, -1.22, i / 34), w = .40 * mix(.35, 1, step(.92, .6, z) * step(-1.25, -.4, z)); let first; for (let q = 0; q < 7; q++) { const v = q / 3 - 1, a = v * w * (1 + .32 * sin(i * 2.3 + (q > 3 ? 1.7 : 0)) * abs(v)), e = 1 - v * v, id = H.put(S.at(z, a, i === 0 || i === 34 || q === 0 || q === 6 ? -.006 : .0015), S.at(z, a, i === 0 || i === 34 || q === 0 || q === 6 ? -.006 : .008 + .006 * e + .004 * sin(i * 3.1 + q * 2.2)), z, [.050, .036, .026], [.3, 0, .8, .5], [0, 0, 0, 0].map(() => [0, 0, 0])); if (!q) first = id; } if (last !== undefined) for (let q = 0; q < 6; q++) H.i.push(last + q, last + q + 1, first + q, last + q + 1, first + q + 1, first + q); last = first; }
  return H.done();
}
export const quills = { slot: 'back', grow(p) {
  const m = wear(p, 'quills' + p.tier, () => quillsG(p.tier), hard(p.c), grown(p), grown(p)), I = m.morphTargetInfluences, k = grown(p); let r = 0;
  p.live((t, a, dt) => { const want = clamp(max((a.rise || 0) * 1.3, a.open || 0)); r += (want - r) * min(1, dt * (want > r ? 5 : 2.4)); const run = a.run9 || 0, mv = a.mv || 0; for (let i = 0; i < 4; i++) { const w = step(0, 1, r * 2.1 - i * .36); I[i + 2] = k * (w + sin(t * 1.5 - i * .7) * .025 + w * sin(t * 47 - i * 1.9) * .05 + mv * (.05 + run * .10) * sin(t * (17 + 9 * run) - i * 2.1)); } });
} };
/* ---------- club ---------- */
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); }, blob = (p, c, r) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], l = hypot(...q); return (l - 1) * min(...r) * (l > .3 ? 1 : 1); };
const AX = z => mix(.075, .058, step(-1.5, -1.8, z));
function clubG(t) {
  const H = new Hide(0), S = skin(), D = dice(53 + t), s = [0, 1.0, 1.42, 1.72][t], cz = -1.66, Y = .068;
  const lobes = [[[0, 0, 0], [.078, .062, .135]], [[.066, -.004, .012], [.066, .054, .088]], [[-.070, .002, .004], [.062, .056, .092]], [[.034, -.002, -.092], [.050, .046, .058]], [[-.036, .004, -.086], [.052, .048, .056]], [[0, .036, .03], [.034, .036, .10]]].map(([c, r]) => [[c[0] * s, c[1] * s, c[2] * s], r.map(v => v * s)]), kn = []; for (let i = 0; i < 9 + t * 3; i++) { const a = i * 2.4 + D(), z = (D() - .5) * .19 * s; kn.push([a, z, (.016 + D() * .018) * s]); }
  const body = p => { let d = 9; for (const [c, r] of lobes) d = smin(d, blob(p, c, r), .022 * s); const neck = hypot(p[0], p[1]) - mix(.030, .046, step(.40, .08, p[2])) * mix(1, 1.05 + .10 * sin(p[2] * 95), step(.1, .16, p[2])); return smin(d, max(neck, -p[2]), .035); }; const knob = []; for (const [a, z, r] of kn) { const dir = [sin(a), cos(a), 0]; let R = .3; while (R > .01 && body([dir[0] * R, dir[1] * R, z]) > 0) R -= .003; knob.push([[dir[0] * R, dir[1] * R, z], r]); }
  const sdf = p => { let d = body(p); for (const [c, r] of knob) d = smin(d, hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r, .012); return d + .004 * sin(p[0] * 70 + p[2] * 30) * sin(p[1] * 60 - p[2] * 44); };
  const surf = (z, a) => { let R = .36; const dx = sin(a), dy = cos(a); for (let i = 0; i < 60; i++) { const d = sdf([dx * R, dy * R, z]); if (d < .0006) break; R -= max(.0008, d * .75); if (R < .002) return .002; } return R; }, nor = p => { const e = .004; return unit([sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]), sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]), sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e])]); };
  const zA = .40, zB = -.158 * s, N = 38, M = 26; let last; for (let i = 0; i <= N; i++) { const q = i / N, z = q < .3 ? mix(zA, .13 * s, q / .3) : mix(.13 * s, zB, sin((q - .3) / .7 * PI / 2)), wz = cz + z, end = i === N; let first; for (let m = 0; m < (end ? 1 : M); m++) { const a = m / M * 2 * PI, R = end ? 0 : i ? surf(z, a) : S.rad(wz, a) * .7, dx = sin(a), dy = cos(a), P = [dx * R, Y + dy * R, wz], loc = [dx * R, dy * R, z], n = nor(loc), ao = clamp(sdf(add(loc, n, .024)) / .024) * (i ? 1 : 0), cv = clamp(-(sdf(add(loc, n, -.010)) + .010) / .006 + .2), wr = clamp(step(.35, .95, ao) * .72 * step(.16, .02, z) + cv * .4), B = S.at(max(wz, -1.72), a, -.008); if (wz < -1.72) { B[0] *= .5; B[2] = -1.72; } const mixY = step(.40, .12, z); P[1] = mix(S.mid(wz) + dy * R, P[1], mixY); const id = H.put(B, P, clamp(wz, -1.73, 0), lerp(ROOT, KNOT, step(.40, .10, z) * .85 + .12), [.10, wr, mix(.25, 1, ao) * step(.42, .30, z), .37]); if (!m) first = id; } if (last !== undefined) end ? H.cap(last, M, first) : H.strip(last, first, M); last = first; }
  const sp = t < 2 ? [] : [[1.45, .02, 1], [-1.5, .0, 1.05], [1.75, -.09, .8], [-1.7, -.085, .78], [.45, .03, .62], [-.6, -.04, .66], [2.5, -.02, .5], [-2.4, .02, .5], [1.05, .085, .72], [-1.0, .09, .7], [.1, -.10, .7], [3.1, -.08, .4]].slice(0, t > 2 ? 12 : 7);
  for (const [a, z0, l] of sp) { const z = z0 * s, R = surf(z, a), loc = [sin(a) * R, cos(a) * R, z], n = nor(loc), P = [loc[0], Y + loc[1], cz + z], L = (t > 2 ? .235 : .125) * l * (.9 + D() * .2); horn(H, P, S.at(max(-1.72, cz + z), a, -.006), unit(add(n, [0, .10, -.12])), L, (t > 2 ? .046 : .034) * pow(l, .6), clamp(cz + z, -1.73, 0), { bend: [0, .06, -.22], flat: .85, seg: 7, rings: 5, sd: D(), wear: .9, flare: .75, dark: .88 }); }
  // small plates lead the eye down the tail to the weight at its end
  for (let i = 0; i < 6; i++) { const z = -.98 - i * .062; for (const a of i % 2 ? [.55, -.62] : [0]) scute(H, z + D() * .01, a, .040, .021 + D() * .006, { h: .007, keel: .010 + .004 * t, lift: .005, hook: .6, rows: 0, sd: D() }); }
  return H.done();
}
// the tail carries its weapon clear of the ground: h is how high the tip is held
const carry = (p, h, tip) => p.live(() => { const B = p.b.b; B.t3.position.y += h * .18; B.t4.position.y += h * .52; B.t5.position.y += h; B.t3.rotateX(h * .9); B.t4.rotateX(h * 1.5 + tip * .3); B.t5.rotateX(h * 1.8 + tip); });
const lean = p => { const s = p.b.b.t5.scale, k = grown(p); return [k * mix(1, 1 / s.x, .92), k * mix(1, 1 / s.z, .92)]; }; // a fat tail must not blow the part up as well
export const club = { slot: 'tail', grow(p) { wear(p, 'club' + p.tier, () => clubG(p.tier), hard(p.c), ...lean(p)); carry(p, p.k * [0, .07, .12, .16][p.tier], 0); } };
/* ---------- blade ---------- */
function scythe(H, S, D, o) { // a bone blade: thick back, hollow side, thin saw edge
  const { at, dir, up, out, len, wide, thick, turn, n = 46, z, small, teeth = 15, sd } = o, wF = q => wide * (.42 + .58 * step(0, .22, q)) * pow(max(0, 1 - pow(q, 2.6)), .8), pr = [[-.30, .0, 0], [-.22, .62, .08], [.02, 1, .22], [.34, .74, .46], [.70, .34, .78], [1, .03, 1]], R = pr.length * 2 - 2; let last, p = at.slice(), an = 0;
  for (let i = 0; i <= n; i++) { const q = i / n, w = wF(q), th = thick * pow(1 - q, .7) * (1 + .10 * sin(q * 40 + sd * 9) * (1 - q)); an = turn[0] * q + turn[1] * q * q; const T1 = add(shade(dir, cos(an)), up, sin(an)), E = add(shade(up, cos(an)), dir, -sin(an)); if (i) p = add(p, T1, len / n); const saw = q > .10 && q < .97 ? (((q * teeth) % 1 < .30 ? ((q * teeth) % 1) / .30 : 1 - (((q * teeth) % 1) - .30) / .70) - .5) * .17 * (.6 + .4 * sin(q * 77)) : 0;
    if (i === n) { const tip = H.put(small, p, z, HORN, [1, 1, 1, 2 + sd]); H.cap(last, R, tip); break; } let first; for (let m = 0; m < R; m++) { const f = m < pr.length ? m : R - m, sg = m && m < pr.length - 1 ? 1 : f === 0 || f === pr.length - 1 ? 0 : -1, [e0, s0, wr] = pr[f], e = f === pr.length - 1 ? e0 + saw : e0, P = add(add(p, E, e * w), out, sg * s0 * th), id = H.put(small, P, z, lerp(ROOT, KNOT, step(-.02, .30, q) * .8), [q, wr, step(-.06, .16, q) * (f === 0 ? .8 : 1), 2 + sd]); if (!m) first = id; } if (last !== undefined) H.strip(last, first, R); last = first; }
}
function bladeG(t) {
  const H = new Hide(0), S = skin(), D = dice(77 + t), z0 = -1.58, root = [0, S.mid(z0) + .004, z0], two = t > 2;
  const set = (q, tilt, len, wide, sd) => { const out = [q * cos(tilt), sin(tilt), 0], up = [-q * sin(tilt) * -1, cos(tilt), 0]; const U = unit([q * sin(tilt), cos(tilt), 0]), O = unit(cross(U, [0, 0, -1])); scythe(H, S, D, { at: add(root, U, .004), dir: unit(add([0, 0, -1], U, .10)), up: U, out: O, len, wide, thick: .024 + .007 * t, turn: two ? [.20, .95] : [.25, 1.25], z: -1.62, small: [0, S.mid(-1.66), -1.68], sd, teeth: 11 + t * 3, n: two ? 40 : 50 }); };
  if (two) { set(1, 1.22, .84, .138, .31); set(-1, 1.12, .75, .130, .64); /* two blades lie out to the sides: upright they stood in the middle of the picture */ } else set(1, .45, [0, .58, .82][t], [0, .100, .142][t], .31);
  // the sheath: old skin split into ragged rings where the bone comes out
  for (let r = 0; r < 3; r++) { const zf = -1.40 - r * .055, M = 14; let last; for (const [dz, h, sh, k] of [[.05, -.004, .3, 0], [0, .012 + r * .004, 1, .3], [-.055, .022 + r * .005, 1, .6], [-.072, .010, .1, .2]]) { let first; for (let m = 0; m < M; m++) { const a = m / M * 2 * PI, zz = zf + dz * (1 + (dz < -.05 ? .5 * sin(m * 2.4 + r) : 0)), id = H.put(S.at(zz, a, -.004), S.at(zz, a, h * (1 + .2 * sin(m * 1.9 + r * 2))), max(zz, -1.72), lerp(ROOT, KNOT, .15 + k), [k, k * .8, sh, .2 + r * .2]); if (!m) first = id; } if (last !== undefined) H.strip(last, first, M); last = first; } }
  // smaller fins before it, each a bit bigger than the last
  const F = [0, 4, 5, 7][t]; for (let i = 0; i < F; i++) { const q = (i + 1) / F, z = mix([0, -1.12, -1.0, -.80][t], -1.42, i / (F - 1)), lean = (i % 2 ? 1 : -1) * (.12 + .10 * D()) * (two ? 2.4 : 1), U = unit([sin(lean), cos(lean), 0]), O = unit(cross(U, [0, 0, -1])), P = S.at(z, lean, -.010); scythe(H, S, D, { at: P, dir: unit(add(U, [0, 0, -1], .75)), up: unit(add([0, 0, 1], U, .75)), out: O, len: (.09 + .12 * q) * (.8 + .2 * t), wide: .030 + .026 * q, thick: .010, turn: [-.2, -.75], n: 8, z, small: S.at(z, lean, -.006), sd: D() * .97, teeth: 0 }); }
  return H.done();
}
export const blade = { slot: 'tail', grow(p) { wear(p, 'blade' + p.tier, () => bladeG(p.tier), hard(p.c), ...lean(p)); carry(p, p.k * [0, .10, .13, .15][p.tier], .10); } };
