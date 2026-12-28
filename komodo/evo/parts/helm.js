// The helmet of the Tin Knight, after a pencil drawing in a school notebook. The drawing shows it from the side, so the whole helmet is made from that side view:
// every line of the pencil is a point here, in the pixels of the drawing (PZ and PY turn them into metres), and x is how far the steel stands out from the middle.
// One mesh on the head and one collar. The slots are real holes: behind them is a black mask, and in it the animal's own eyes (see EYES in ages.js).
import * as T from 'three';
import { lit } from '../../engine.js';
const { sin, cos, abs, max, min, pow, hypot, floor } = Math, cl = v => max(0, min(1, v)), mix = (a, b, t) => a + (b - a) * t;
export const PZ = p => .80 + (p - 320) * .000543, PY = p => .385 + (500 - p) * .000543;
/* from the tip of the beak over the dome to the neck: outline in the middle, the edge below it, how wide it is there (metres) */
const ROW = [[1243, 474, 1240, 486, .014], [1214, 440, 1192, 494, .044], [1168, 390, 1128, 499, .070], [1100, 304, 1010, 508, .096], [1030, 206, 900, 520, .112], [930, 104, 780, 530, .136], [835, 58, 712, 556, .150], [742, 96, 652, 612, .156], [655, 100, 560, 640, .158], [566, 116, 486, 656, .157], [480, 196, 424, 628, .152], [380, 288, 370, 602, .148], [352, 400, 336, 586, .142], [352, 500, 314, 580, .136], [296, 572, 302, 579, .130]];
const at = u => { const f = cl(u) * (ROW.length - 1), i = min(ROW.length - 2, floor(f)), t = f - i, a = ROW[i], b = ROW[i + 1], p = ROW[max(0, i - 1)], n = ROW[min(ROW.length - 1, i + 2)]; return a.map((v, k) => { const l = mix(v, b[k], t), c = .5 * (2 * v + (b[k] - p[k]) * t + (2 * p[k] - 5 * v + 4 * b[k] - n[k]) * t * t + (3 * v - p[k] - 3 * b[k] + n[k]) * t * t * t); return mix(l, c, .55); }); };
/* the raised lines of the drawing, as [ax, ay, bx, by, half width, height] */
const seg = (x, y, a, b, c, d) => { const k = cl(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return hypot(x - a - (c - a) * k, y - b - (d - b) * k); };
const RIDGE = [[815, 62, 622, 290, 15, .0085], [622, 290, 575, 372, 15, .0085], [575, 372, 580, 516, 14, .0075], [1106, 306, 790, 424, 17, .0115], [790, 424, 706, 548, 17, .0115]];
const bump = (x, y) => { let h = 0; for (const [a, b, c, d, w, q] of RIDGE) h = max(h, q * pow(cl(1.25 - seg(x, y, a, b, c, d) / w), .5) * .9); return h; };
function sheet(o, U, S, inn, kind) { // one shell: both sides. inn: how much smaller, kind: 0 steel, 1 its dark inside, 2 the mask
  const base = o.p.length / 3, W = S * 2 + 1, end = kind > 1 ? .62 : 1; /* the mask only reaches as far back as the slots */
  for (let i = 0; i <= U; i++) { const [ox, oy, lx, ly, w] = at(i / U * end); for (let j = 0; j <= S * 2; j++) { const v = (j - S) / S, s = abs(v), t = 1 - pow(1 - s, 1.0), e = pow(t, 1.35) * (kind > 1 ? .8 : 1), px = mix(ox, lx, e), py = mix(oy, ly, e), full = pow(1 - pow(1 - t, 2.15), 1 / 2.15); /* a keel along the middle, as on a real visor */ const keel = kind ? 0 : .010 * pow(cl(1 - s * 9), 1.3) * cl((i / U) * 12) * cl((1 - i / U) * 8); let x = w * full, z = PZ(px), y = PY(py); const b = kind ? 0 : bump(px, py), cz = PZ(760), cy = PY(400), dz = z - cz, dy = y - cy, r = hypot(dz, dy) || 1, q = 1 - full; x += b * full; z += dz / r * (keel + b * q); y += dy / r * (keel + b * q); if (inn) { x = max(0, x - inn * full); z -= dz / r * inn * q; y -= dy / r * inn * q; }
    o.p.push(Math.sign(v) * x, y, z); o.s.push(px, py, kind, s); } }
  for (let i = 0; i < U; i++) for (let j = 0; j < S * 2; j++) { const a = base + i * W + j, b = a + W; kind !== 1 ? o.i.push(a, a + 1, b, a + 1, b + 1, b) : o.i.push(a, b, a + 1, a + 1, b, b + 1); }
  return [base, W];
}
const make = () => { const o = { p: [], s: [], i: [] }, U = 84, S = 26, [a, W] = sheet(o, U, S, 0, 0), [b, W2] = sheet(o, U, S, .0075, 1); sheet(o, 40, 12, .019, 2);
  for (const j of [0, S * 2]) for (let i = 0; i < U; i++) { const p = a + i * W + j, q = p + W, r = b + i * W2 + j, s = r + W2; j ? o.i.push(p, q, r, q, s, r) : o.i.push(p, r, q, q, r, s); } // the edge between both sides of the steel
  return done(o); };
const done = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('side', new T.Float32BufferAttribute(o.s, 4)); g.setIndex(o.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
/* the second plate under the helmet, round the neck. Drawn as the curve below the cheek */
const collar = () => { const o = { p: [], s: [], i: [] }, N = 48, LOW = [[688, 672, .098], [620, 706, .120], [545, 732, .132], [488, 742, .136], [420, 722, .132], [350, 698, .128], [304, 684, .118]], f = (t, l) => { const q = cl(t) * (l.length - 1), i = min(l.length - 2, floor(q)); return l[i].map((v, k) => mix(v, l[i + 1][k], q - i)); }, TOP = [[676, 596, .118], [610, 628, .138], [545, 640, .142], [488, 648, .142], [430, 620, .136], [362, 592, .132], [322, 568, .120]];
  for (const kind of [0, 1]) for (let r = 0; r <= 5; r++) for (let i = 0; i <= N; i++) { const v = i / N * 2 - 1, s = abs(v), k = cl(s / .86), a = f(1 - k, LOW), b = f(1 - k, TOP), h = r / 5; /* s 0: behind the neck, s 1: under the jaw */ const back = pow(cl(1 - s / .22), 2), x = mix(b[2], a[2], h) * pow(1 - pow(1 - cl(s / .24), 2.2), 1 / 2.2) + .007 * sin(h * 3.14) - kind * .007, px = mix(b[0], a[0], h) - back * 14, py = mix(b[1], a[1], h); o.p.push(Math.sign(v) * max(0, x), PY(py), PZ(px)); o.s.push(px, 900 + h * 60, kind, h); }
  const W = N + 1, Q = 6 * W; for (const kind of [0, 1]) for (let r = 0; r < 5; r++) for (let i = 0; i < N; i++) { const a = kind * Q + r * W + i, b = a + W; kind ? o.i.push(a, b, a + 1, a + 1, b, b + 1) : o.i.push(a, a + 1, b, a + 1, b + 1, b); }
  for (let i = 0; i < N; i++) { const a = 5 * W + i, b = Q + a; o.i.push(a, a + 1, b, a + 1, b + 1, b); } return done(o); };
let steel;
const mat = () => steel ||= (() => { const m = lit(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4, metalness: .82, envMapIntensity: 1.25 }), s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 side;varying vec4 vS;varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=side;vQ=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vS;varying vec3 vQ;float hB,hD,hR;
    float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float sg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
    float slot(vec2 p){float d=1e4;
      d=min(d,sg(p,vec2(868,140),vec2(974,250))-16.);d=min(d,sg(p,vec2(806,180),vec2(912,296))-16.);d=min(d,sg(p,vec2(752,230),vec2(856,344))-16.);
      d=min(d,sg(p,vec2(704,282),vec2(794,370))-15.);d=min(d,sg(p,vec2(660,332),vec2(744,412))-15.);d=min(d,sg(p,vec2(634,382),vec2(696,450))-14.);return d;}`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    vec2 sp=vS.xy;float ds=slot(sp);if(abs(vQ.x)<.012)ds=max(ds,30.);bool shell=vS.z<1.5;if(shell&&ds<0.&&sp.y<800.)discard;
    float n1=hn(vQ*38.),n2=hn(vQ*vec3(190.,120.,190.)),n3=hn(vQ*vec3(46.,420.,46.)),sc=0.;for(int i=0;i<3;i++){float a=float(i)*2.1+.5;vec2 c=vec2(cos(a),sin(a)),u=vec2(dot(sp,c),dot(sp,vec2(-c.y,c.x)))*vec2(.0105,.05)+float(i)*5.3,g=floor(u),f=fract(u);float r=hh(vec3(g,3.+step(0.,vQ.x)));sc=max(sc,step(.915,r)*smoothstep(7.,2.,length(vViewPosition))*(1.-smoothstep(.0,.045,abs(f.y-.5+(f.x-.5)*(r-.9)*2.)))*smoothstep(.04,.3,f.x)*smoothstep(.96,.6,f.x));}
    float rd=min(min(min(sg(sp,vec2(815,62),vec2(622,290)),sg(sp,vec2(622,290),vec2(575,372))),sg(sp,vec2(575,372),vec2(580,516))),min(sg(sp,vec2(1106,306),vec2(790,424)),sg(sp,vec2(790,424),vec2(706,548))));
    float ck=min(sg(sp,vec2(604,546),vec2(552,590)),sg(sp,vec2(552,590),vec2(640,616)));if(sp.y>800.){rd=1e3;ck=1e3;}
    float rim=smoothstep(.945,.965,vS.w)*step(sp.y,800.)+smoothstep(.80,.84,vS.w)*step(800.,sp.y),brass=max(1.-smoothstep(14.,17.,rd),rim);
    vec3 st=vec3(.50,.53,.57)*mix(.72,1.16,n1)*mix(.90,1.08,n3),br=vec3(.72,.45,.14)*mix(.72,1.15,n1);
    diffuseColor.rgb=mix(st,br,brass);
    float edge=(1.-smoothstep(1.,13.,abs(ds-7.)))*step(sp.y,800.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.80,.82),edge*.55*(1.-brass));
    diffuseColor.rgb*=1.-.75*(1.-smoothstep(.0,7.,ds))*step(sp.y,800.);
    float gr=smoothstep(14.,17.,rd)*(1.-smoothstep(17.,34.,rd));diffuseColor.rgb*=1.-.55*gr-.20*smoothstep(.45,.85,n1)*n2;
    float cc=1.-smoothstep(5.,9.,ck);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.030,.028),cc*.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.87,.88),sc*.5*(1.-brass));
    hR=mix(.30,.40,brass)+.22*n1-.10*sc;hB=(1.-smoothstep(0.,16.,ds))*-.6-cc*.7-gr*.4+n1*.5+n3*.05-sc*.25;hD=1.;
    if(vS.z>.5&&vS.z<1.5){diffuseColor.rgb*=.16;hD=.25;hR=.8;}if(vS.z>1.5){diffuseColor.rgb=vec3(.004,.004,.005);hD=0.;hR=1.;hB=0.;}`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(hR,.2,1.);')
  .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=hD;')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float dt=dot(sx,a)*faceDirection,kd=.0030*smoothstep(14.,1.5,length(vViewPosition));vec3 gr=sign(dt)*(dFdx(hB)*a+dFdy(hB)*b);normal=normalize(abs(dt)*normal-kd*gr);}')
  .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.15,1.,hD);reflectedLight.indirectSpecular*=hD;');
}); m.userData.key = 'helm'; return m; })();
export const helm = { slot: 'crown', grow(p) { p.mesh('head', 'helmet', make, mat()); p.mesh('head', 'collar', collar, mat()); } };
