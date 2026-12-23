// Parts made of skin: hood, sail, venom sacs and the scorpion tail.
// They are not stuck on the body: hood, sail, sacs and tail armor are skinned to the body's own bones with the weights of the skin they grow from,
// and they are coloured with the same scanned skin, so tint, hit flash and fading near the camera come along. Shapes are drawn once per tier. How big,
// how open and how much they sway are morph targets, so growing up costs no new geometry.
import * as T from 'three';
import { napes } from '../hydra.js';
import { lit } from '../../engine.js';
import { KIN } from '../../beasts.js';
import { clamp, mix, smooth } from '../../island.js';
const { sin, cos, abs, max, min, PI, hypot, sqrt, atan2, exp } = Math, h1 = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, wob = i => h1(i) * 2 - 1, bell = (x, w) => exp(-((x / w) ** 2));
const at = (L, x) => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const [a, u] = L[i - 1], [b, v] = L[i]; return mix(u, v, smooth(0, 1, clamp((x - a) / (b - a)))); }; // a smooth line through points

/* ---------- the body underneath ---------- */
const SPINE = ['head', 'neck', 'chest', 'belly', 'hip', 't1', 't2', 't3', 't4', 't5']; let F;
// every corner of the torso, neck and tail with its bones, sorted from the tail to the nose, and the middle of the body at each z
function flesh() {
  if (F) return F; const j = KIN.komodo, g = j.geo.attributes, p = g.position, n = g.normal, si = g.skinIndex, sw = g.skinWeight, on = j.bones.map(b => SPINE.includes(b[0])), v = [];
  for (let i = 0; i < p.count; i++) { const w = []; let s = 0; for (let q = 0; q < 4; q++) { const k = sw.getComponent(i, q), b = si.getComponent(i, q); if (k > .01 && on[b]) { w.push([b, k]); s += k; } } if (s < .55) continue; for (const q of w) q[1] /= s; v.push({ x: p.getX(i), y: p.getY(i), z: p.getZ(i), n: [n.getX(i), n.getY(i), n.getZ(i)], w }); }
  v.sort((a, b) => a.z - b.z); const mid = []; for (let z = -1.76; z < 1.1; z += .02) { let a = 9, b = -9; for (const q of near(v, z, .03)) if (abs(q.x) < .1) { a = min(a, q.y); b = max(b, q.y); } mid.push([z, a > b ? mid.at(-1)?.[1] || .07 : (a + b) / 2]); }
  return F = { v, mid };
}
function near(v, z, w) { let a = 0, b = v.length; while (a < b) { const m = a + b >> 1; v[m].z < z - w ? a = m + 1 : b = m; } let c = a; while (c < v.length && v[c].z <= z + w) c++; return v.slice(a, c); }
const core = z => { const { mid } = flesh(), f = clamp((z + 1.76) / .02, 0, mid.length - 1.001), i = f | 0; return mix(mid[i][1], mid[i + 1][1], f - i); };
// how far the skin is from the middle of the body, a: 0 on the back, half a turn on the belly
function girth(z, a) { const { v } = flesh(), y = core(z); let s = 0, r = 0; for (const q of near(v, z, .045)) { let d = abs(atan2(q.x, q.y - y) - a); if (d > PI) d = 2 * PI - d; if (d > .5) continue; const w = bell(d, .16) * bell(q.z - z, .025) + 1e-9; s += w; r += w * hypot(q.x, q.y - y); } return s ? r / s : .05; }
const spot = (z, a, up = 0) => { const r = girth(z, a) + up; return [sin(a) * r, core(z) + cos(a) * r, z]; };
// the bones that move the skin at a point, as a mix of the closest corners
function hold(x, y, z) { const { v } = flesh(), l = []; for (const q of near(v, z, .05)) l.push([(q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2, q.w]); l.sort((a, b) => a[0] - b[0]); const m = {}; for (const [d, w] of l.slice(0, 7)) for (const [b, k] of w) m[b] = (m[b] || 0) + k / (d + 2e-4); const s = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4), all = s.reduce((a, q) => a + q[1], 0) || 1; return s.map(([b, k]) => [+b, k / all]); }

/* ---------- shapes ---------- */
const fold = x => { x = abs(x) % 2; return x > 1 ? 2 - x : x; }, scan = (s, t) => [.17 + .33 * fold(s), .570 + .080 * fold(t / .27 + .5)]; // a clean patch of the scanned back skin, in metres
// q: P corners, I triangles, A and B four free numbers per corner, uv, G where each corner holds on to the body, to: the same corners in other poses, turn: how many of those also turn the light
function bake(q) {
  const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n), nor = P => { const t = new T.BufferGeometry(); t.setAttribute('position', f(P, 3)); t.setIndex(q.I); t.computeVertexNormals(); return t.attributes.normal.array; }, N = nor(q.P);
  g.setAttribute('position', f(q.P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('aux', f(q.A, 4)); g.setAttribute('bux', f(q.B, 4)); g.setAttribute('uv', f(q.uv, 2)); g.setIndex(q.I);
  if (q.G) { const si = [], sw = [], seen = {}; for (let i = 0; i < q.G.length; i += 3) { const k = q.G.slice(i, i + 3), w = seen[k.map(v => v.toFixed(3))] ||= hold(...k); for (let j = 0; j < 4; j++) { si.push(w[j]?.[0] || 0); sw.push(w[j]?.[1] || 0); } } g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', f(sw, 4)); }
  if (q.to) { g.morphTargetsRelative = true; g.morphAttributes.position = q.to.map(P => f(P.map((v, i) => v - q.P[i]), 3)); if (q.turn) g.morphAttributes.normal = q.to.map((P, k) => { const M = q.turn(k, nor, N); return f(M ? Array.from(M, (v, i) => v - N[i]) : new Float32Array(N.length), 3); }); }
  g.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 3); return g;
}
const grid = (I, a, w, h, wrap = 0, flip = 0) => { for (let r = 0; r < h - 1; r++) for (let c = 0; c < w - (wrap ? 0 : 1); c++) { const d = (c + 1) % w, p = a + r * w + c, q = a + r * w + d, s = p + w, t = q + w; flip ? I.push(p, q, s, q, t, s) : I.push(p, s, q, q, s, t); } };

/* ---------- colour ---------- */
const NOISE = `
  float h9(vec2 p){p=fract(p*vec2(.1031,.1130)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float n9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h9(i),h9(i+vec2(1.,0.)),f.x),mix(h9(i+vec2(0.,1.)),h9(i+vec2(1.,1.)),f.x),f.y);}
  float vein(vec2 p){p.x+=(n9(p*vec2(1.1,1.7))-.5)*1.3+(n9(p*vec2(3.1,4.3)+9.)-.5)*.35;float a=abs(fract(p.x+.35*n9(vec2(floor(p.x)*3.7,p.y*.9)))-.5),b=abs(fract(p.x*.5+p.y*.62+.3*n9(p*2.3+4.))-.5);return max(smoothstep(.075,.0,a),.6*smoothstep(.05,.0,b));}`;
// one material per body and part. It shares the body's own tint, flash and fade, and goes when the body goes.
// paint sets: hide (colour), thin 0..1 and glowc (light through it), rgh, emi, ao, bmp (relief in metres), soft (less of the scales in the scanned skin)
function coat(b, name, c, paint, o = {}, move = '') {
  const L = b.coats ||= {}, old = L[name]; if (old) { old.userData.ac.value.copy(c || GREEN); old.userData.el.value = c ? 1 : 0; return old; }
  const j = b.j9, own = { ac: { value: new T.Color().copy(c || GREEN) }, el: { value: c ? 1 : 0 }, sl: { value: new T.Vector4() } }, u = b.u;
  const m = L[name] = lit(new T.MeshStandardMaterial({ roughness: .6, ...(j.map ? { map: j.map, normalMap: j.nmap } : {}), ...o }), s => {
    Object.assign(s.uniforms, { tint: u.tint, flash: u.flash, seen: u.seen, eaten: u.eaten }, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux,bux;varying vec4 vA,vB;varying vec3 vR;uniform vec4 sl;uniform float kTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvA=aux;vB=bux;vR=position;${move}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vA,vB;varying vec3 vR;uniform vec3 tint,ac;uniform vec4 flash,sl;uniform float seen,eaten,el,kTime;float ao=1.,thin=0.,soft=0.,rgh=.62,bmp=0.;vec3 emi=vec3(0.),glowc=vec3(0.);${NOISE}`)
      .replace('#include <color_fragment>', `vec3 hide=${j.map ? 'diffuseColor.rgb' : 'vec3(.13,.11,.09)'}*tint;vec3 t9=mix(vec3(1.),tint,.55);{${paint}}
        if(eaten>.02&&h9(floor(vR.xz*90.)+floor(vR.y*90.))<eaten*1.4)discard;diffuseColor.rgb=mix(hide,flash.rgb,flash.w);float sn9=see9(seen);if(sn9<.99){float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(dz>sn9)discard;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi*(1.-flash.w)+flash.rgb*smoothstep(.70,1.,flash.w)*3.2;')
      .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale', 'mapN.xy *= normalScale*(1.-soft)') + '\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float dt=dot(sx,a)*faceDirection;vec3 gr=sign(dt)*(dFdx(bmp)*a+dFdy(bmp)*b)*smoothstep(26.,3.,length(vViewPosition))*smoothstep(.05,.45,abs(dot(normal,normalize(vViewPosition))));normal=normalize(abs(dt)*normal-gr);}')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao*1.25;{vec3 s8=normalize((viewMatrix*vec4(kSun,0.)).xyz);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.80,.60)*max(0.,.45+.55*dot(normal,s8))*(1.-max(0.,dot(normal,s8)))*.10*ao;}reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=.35+.65*ao;reflectedLight.directSpecular*=ao;
        #if NUM_DIR_LIGHTS > 0
        {vec3 sv=normalize((viewMatrix*vec4(kSun,0.)).xyz),vv=normalize(vViewPosition);vec3 li=directionalLights[0].color*farSun(vNormal);float bk=max(dot(-normal,sv),0.),th=pow(max(dot(-sv,vv),0.),4.);
        reflectedLight.directDiffuse+=li*glowc*thin*(bk*.55+th*.35+.05)*.3183*(1.-flash.w);reflectedLight.directDiffuse+=li*(hide+.03)*pow(1.-max(dot(normal,vv),0.),3.)*max(.25-dot(vv,sv),0.)*.30*ao;}
        #endif`);
  }); m.userData = { key: 'sk' + name + (j.map ? 1 : 0), ...own }; b.mat.addEventListener('dispose', () => m.dispose()); return m;
}
const GREEN = new T.Color(.42, .95, .10), pool = {};
// puts a skinned part on the body, or on one of the extra necks (their bones are in the same order)
function drape(b, key, make, m, sk = b.mesh.skeleton) { const q = new T.SkinnedMesh(pool[key] ||= make(), m); q.castShadow = q.receiveShadow = true; q.bind(sk, new T.Matrix4()); q.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 3.2); b.in.add(q); b.limbs.push(q); return q; }

// what the body grows in the same place by itself (blades, slabs) gives way to a part. A slab body keeps its pale thorns
const clear = (b, bones, id) => { for (const n of bones) for (const o of b.b[n].children) if (o.isMesh && b.limbs.includes(o) && !o.position.lengthSq() && !(id === 'goliath' && o.material.color.r > .3)) o.visible = false; };
// the same goes for the small crystals, balls and frill of an element where a bigger part now stands (its glowing veins stay). One look at the list each time the body is dressed
const outdo = (b, test) => { let was; return () => { if (b.parts !== was || b.parts.length !== was.n9) { was = b.parts; was.n9 = was.length; for (const o of was) if (o.material && test(o)) o.visible = false; } }; };

// a young body shows its first part clearly: small, but never just a nub
const size = k => k ** .5;
const onBack = b => o => (o.parent === b.b.chest || o.parent === b.b.belly || o.parent === b.b.hip) && o.material.blending !== T.AdditiveBlending;

/* ---------- hood: ribs around the neck with skin between them ---------- */
const HOOD = [0, { len: .235, ribs: 11, arc: 2.15, tip: .10 }, { len: .30, ribs: 13, arc: 2.35, tip: .16 }, { len: .36, ribs: 15, arc: 2.5, tip: .24 }];
function hoodG(tier) {
  const H = HOOD[tier], N = 10, C = [], q = { I: [], A: [], B: [], uv: [], G: [] }, S = { root: [], shut: [], half: [], open: [] };
  for (let i = 0; i < H.ribs; i++) { C.push([i, 0, 1]); if (i < H.ribs - 1) for (const g of [.16, .5, .84]) C.push([i, g, g === .5 ? 0 : .35]); }
  const len = a => at([[0, .60], [.55, .80], [1.1, 1], [1.65, .95], [2.1, .66], [2.5, .34]], abs(a));
  for (let r = 0; r < N; r++) for (const [i, g, rib] of C) {
    const v = max(0, r - 2) / (N - 3), f = (i + g) / (H.ribs - 1) * 2 - 1, a = f * H.arc, sg = Math.sign(f), sag = sin(g * PI), even = 1 + .05 * wob(i * 3 + tier) * (1 - g) + .05 * wob(i * 3 + 3 + tier) * g;
    const L = H.len * len(a) * even * (1 + (rib === 1 ? H.tip : -.13 * sag * (tier > 2 && h1(i * 7) > .62 ? 2.1 : 1)) * v), z0 = .805 + .035 * sin(abs(a) * 1.2), b0 = girth(z0, a), y0 = core(z0), dir = [sin(a), cos(a)], put = (l, rr, z) => l.push(dir[0] * rr, y0 + dir[1] * rr, z);
    if (r < 2) { const u = [-.006, .008][r], z = z0 + [.060, .024][r]; put(S.root, girth(z, a) - .010, z); for (const l of [S.shut, S.half, S.open]) put(l, girth(z, a) + u, z); q.A.push(0, r * .02 - .04, a, L); q.B.push(g, i, sag, H.len * len(a)); q.uv.push(...scan(a * .16 + .5, r * .03 - .06)); q.G.push(...spot(z, a)); continue; }
    put(S.root, b0 - .010, z0);
    { const z = z0 - L * v * .985, a2 = a * (1 - .10 * v), rr = max(b0 - .012, girth(z, a2) - .012) + .026 + .020 * min(1, v * 4) + .030 * v - sag * .020 * v + rib * .007 * (1 - v), yy = mix(y0, core(z), min(1, v * 1.5)); S.shut.push(sin(a2) * rr, yy + cos(a2) * rr, z); }
    for (const [l, t0, bend, bil] of [[S.half, .88, .42, .016], [S.open, 1.56, .50, .026]]) { let x = 0, z = 0; const n = 10; for (let s = 0; s < n; s++) { const t = t0 + bend * (s + .5) / n * v; x += sin(t) * L * v / n; z += cos(t) * L * v / n; } const e = rib * .008 * (1 - v * .8) - sag * bil * sin(v * PI * .75); put(l, b0 + .014 + x, z0 - z - e); }
    q.A.push(rib, v, a, L); q.B.push(g, i, sag, H.len * len(a)); q.uv.push(...scan(a * .16 + .5, L * v)); q.G.push(...spot(z0, a));
  }
  grid(q.I, 0, C.length, N, 0, 1); const c = S.half.map((v, i) => 2 * v - (S.shut[i] + S.open[i]) / 2); // so the ribs swing round in an arc instead of a straight line
  q.P = S.shut; q.to = [S.root, c, S.open]; q.turn = (k, nor, N0) => k === 2 ? nor(S.open) : k === 1 ? (() => { const h = nor(S.half), o = nor(S.open); return h.map((v, i) => 2 * v - (N0[i] + o[i]) / 2); })() : null; return bake(q);
}
const HOODC = `float rib=vA.x,v=vA.y,a=abs(vA.z),L=max(vA.w,.01);bool out9=gl_FrontFacing;vec2 e=vec2((a-.98)*(.13+v*vB.w)*1.05,(v-.56)*vB.w)/max(vB.w,.02);
  float nz=n9(vec2(vA.z*9.,v*7.)),n2=n9(vec2(vA.z*34.,v*26.)),ve=vein(vec2(vA.z*4.5,v*3.2+3.))*smoothstep(.05,.25,v);vec3 skin=hide;
  vec3 web=mix(vec3(.23,.085,.035),vec3(.44,.21,.065),nz)*t9;float w=smoothstep(.10,.46,v+nz*.16-.06);
  hide=mix(skin,mix(skin*vec3(1.1,.75,.55),web,out9?.62:.92),w);
  float d=length(e*vec2(1.,1.12))+(nz-.5)*.05,ring=smoothstep(.40,.36,d)*smoothstep(.255,.285,d),pal=smoothstep(.29,.265,d)*smoothstep(.185,.205,d),pup=smoothstep(.13,.115,length(e*vec2(1.7,.8))),iris=smoothstep(.205,.185,d);
  float brow=smoothstep(.045,.03,abs(v-.40-.10*cos(a*3.2)))*smoothstep(.95,.7,a)*step(.02,v);
  hide=mix(hide,vec3(.012,.009,.008),max(ring,brow)*.93);hide=mix(hide,vec3(.62,.47,.24),pal*.92);vec3 ey=mix(vec3(.60,.26,.03),ac*.75,.35+.4*el);hide=mix(hide,ey,iris);hide=mix(hide,vec3(.008),pup);
  float rim=smoothstep(.80,.96,v+n2*.05);hide=mix(hide,vec3(.030,.018,.013),rim*.85*(1.-rib*.5));hide*=1.-.45*ve*(1.-iris);hide=mix(hide,vec3(.50,.40,.25)*t9,rib*smoothstep(.82,.98,v)*.8);hide*=mix(.72,1.25,rib*.5+n2*.5);
  thin=w*(1.-rib*.8)*(1.-.6*ve)*(1.-max(ring,pup)*.95);glowc=mix(vec3(.95,.24,.06),ey*2.,iris)*1.05;emi=ac*iris*(1.-pup)*(.10+.35*sl.x)*(.5+.5*el)+ac*ve*w*.05*(1.+3.*sl.x);
  rgh=mix(.62,.42,w);soft=w*.7;bmp=(ve*.0012+n2*.0012)*w;ao=mix(.80,1.,smoothstep(0.,.35,v))*mix(1.,.62,vB.z*(1.-sl.y)*smoothstep(0.,.3,v));`;
export const hood = { slot: 'crown', grow(p) {
  const b = p.b, m = coat(b, 'hood', p.c, HOODC, { side: T.DoubleSide }), sl = m.userData.sl.value, key = 'hood' + p.tier, make = () => hoodG(p.tier), one = drape(b, key, make, m), pose = (q, o, k) => { const l = q.morphTargetInfluences; l[0] = 1 - k; l[1] = k * 2 * o * (1 - o); l[2] = k * o * o; }; let o = 0;
  let tied = 0; const tidy = outdo(b, o => o.parent === b.b.neck && o.material.blending === T.AdditiveBlending); p.live((t, a, dt) => {
    tidy(); const show = max(a.open || 0, a.gape * 1.25 || 0, a.rise || 0), k = size(p.k), rest = mix(.30 + .06 * sin(t * 1.4), .10 + .03 * sin(b.phase * 2), a.mv) * (1 - (a.dead || 0)); o += (max(rest, min(1, show)) - o) * min(1, dt * (show > o ? 15 : 5)); if (b.heads9 && !tied) { tied = 1; one.bind(napes(b)[0], new T.Matrix4()); } if (b.heads9 && show < .1) o = min(o, max(.14, o - dt * 2)); const buzz = o > .7 ? sin(t * 47) * .025 * (o - .7) * 3 : 0; pose(one, o + buzz, k); sl.x = o; sl.y = o;
    for (const w of b.heads9?.heads.slice(1) || []) { let h = w.hood; if (!h) { h = w.hood = drape(b, key, make, m, napes(b)[w.i]); h.o = 0; } const s = max(w.open * 1.2, a.open || 0, a.rise || 0), r = rest * (.45 + .3 * sin(t * .8 + w.ph)); h.o += (max(r, min(1, s)) - h.o) * min(1, dt * (s > h.o ? 13 : 4)); pose(h, h.o + buzz, k); }
  });
} };

/* ---------- sail: spines from the shoulders to the hips with skin between them ---------- */
const SAIL = [0, { n: 8, z: [.50, -.26], h: .30, tip: .022 }, { n: 10, z: [.57, -.36], h: .41, tip: .038 }, { n: 12, z: [.64, -.52], h: .52, tip: .060 }];
function sailG(tier) {
  const S = SAIL[tier], R = 13, C = [], q = { P: [], I: [], A: [], B: [], uv: [], G: [] }, to = [[], [], [], []], z = i => mix(S.z[0], S.z[1], i / (S.n - 1)) + (i && i < S.n - 1 ? .014 * wob(i * 5 + tier) : 0);
  for (let i = 0; i < S.n; i++) { if (i) C.push([i, -.10, .35]); C.push([i, 0, 1]); if (i < S.n - 1) for (const g of [.10, .3, .5, .7]) C.push([i, g, g < .2 ? .35 : 0]); }
  const env = i => { const u = i / (S.n - 1); return (at([[0, .24], [.16, .66], [.42, 1], [.62, .93], [.82, .66], [1, .22]], u) - (tier > 2 ? .20 * bell(u - .60, .10) : 0)) * (1 + .06 * wob(i * 11 + tier)); }, lean = i => mix(-.12, .62, i / (S.n - 1)) + .05 * wob(i * 13), top = {};
  for (const s of [1, -1]) for (let r = 0; r < R; r++) for (const [i, g, rib] of C) {
    const f = i + g, i0 = g < 0 ? i - 1 : i, gg = f - i0, sag = sin(gg * PI), zr = mix(z(i0), z(min(S.n - 1, i0 + 1)), gg), end = f === 0 || f === S.n - 1, H = S.h * mix(env(i0), env(min(S.n - 1, i0 + 1)), gg), ln = mix(lean(i0), lean(min(S.n - 1, i0 + 1)), gg), tear = tier > 2 && (i0 === 4 || i0 === 8) ? .20 : tier > 1 && i0 === 6 ? .12 : 0;
    const v = (max(0, r - 3) / (R - 4)) ** 1.15, foot = r < 3, hh = H * (1 - (.13 + .07 * h1(i0 * 3) + tear) * sag * v) + (rib === 1 ? S.tip * v ** 3 : rib ? S.tip * .15 * v : 0), y0 = (top[zr.toFixed(4)] ||= core(zr) + girth(zr, 0)) + (end ? -.006 : .024), bow = .55 + .45 * h1(i * 9);
    const lay = (l, back, wx) => { if (foot) { const x = [.088, .054, .026][r] * (end ? .35 : 1) * (.85 + .3 * rib), t = y0 - (end ? -.006 : .024), g = t - core(zr); l.push(s * x, r ? t + (end ? -.01 : [0, .003, .014][r]) : core(zr) + sqrt(max(0, g * g - x * x)) - .006, zr); return; } const th = (rib === 1 ? .0125 * (1 - .75 * v) : rib ? .0070 * (1 - .75 * v) : .0026) + .006 * exp(-hh * v / .02), th2 = r === R - 1 || end && v > .3 ? .0008 : th, k = ln * v ** 1.5 * bow + back * v, y = hh * v * (1 - .30 * back * back) * (1 - .10 * abs(ln) * v), swell = sag * sin(v * PI * .8) * (.016 * wob(i0 * 17 + 1) * (H / .3)) * (1 + back), curve = .035 * wob(i0 * 23) * (1 - gg) * v * v * H / .3 + .035 * wob(i0 * 23 + 23) * gg * v * v * H / .3; l.push(s * th2 + swell + curve + wx * v ** 1.6 * H, y0 + y, zr - hh * k); };
    lay(q.P, 0, 0); lay(to[1], .62, 0); lay(to[2], 0, .22 * sin(f * 1.15)); lay(to[3], 0, .22 * cos(f * 1.15)); to[0].push(s * (foot ? .02 : .006), y0 - .036, zr);
    q.A.push(foot ? 0 : rib, v, f / (S.n - 1), foot ? r * .004 - .012 : hh * v); q.B.push(gg, i0, sag, H); q.uv.push(...scan(zr * .8 + .9, foot ? r * .02 - .06 : hh * v)); q.G.push(0, y0 + .02, zr);
  }
  const w = C.length; grid(q.I, 0, w, R, 0, 1); grid(q.I, w * R, w, R, 0, 0); for (let c = 0; c < w - 1; c++) { const a = (R - 1) * w + c, b = a + w * R; q.I.push(a, b, a + 1, a + 1, b, b + 1); } q.to = to; return bake(q);
}
const SAILC = `float rib=vA.x,v=vA.y,u=vA.z,g=vB.x,H=vB.w;vec2 q=vec2(vB.y+g,vA.w*9.);float nz=n9(q*vec2(1.7,1.9)),n2=n9(q*vec2(9.,11.)),n3=n9(q*vec2(3.1,.55)+5.);
  float ve=vein(vec2(q.x*1.5+v*.6,vA.w*7.))*smoothstep(1.05,.2,v)*smoothstep(.02,.12,vA.w);vec3 skin=hide;float w=smoothstep(.012,.075,vA.w+(nz-.5)*.035)*(1.-rib*.55);
  vec3 web=mix(vec3(.20,.070,.032),vec3(.42,.185,.060),smoothstep(.15,.85,nz*.6+v*.4))*t9;hide=mix(skin,web,w*.90);
  float bar=smoothstep(.50,.62,n3+.10*sin(v*9.+vB.y))*smoothstep(.12,.45,v),spot9=smoothstep(.20,.14,length(vec2((g-.5)*1.1,(v-.70)*2.6))+(nz-.5)*.12);hide=mix(hide,vec3(.028,.017,.013),bar*.80*(1.-rib*.4));
  hide=mix(hide,vec3(.55,.36,.14)*t9,spot9*.85*(1.-rib));hide=mix(hide,mix(vec3(.55,.20,.05),ac*.7,.55*el),smoothstep(.13,.07,length(vec2((g-.5)*1.1,(v-.70)*2.6))+(nz-.5)*.1));
  float rim=smoothstep(.86,.99,v+n2*.05);hide=mix(hide,vec3(.030,.018,.014),rim*.75*(1.-rib));hide=mix(hide,vec3(.40,.33,.23)*mix(.7,1.2,n2)*t9,rib*smoothstep(.25,.9,v)*.75);hide=mix(hide,vec3(.09,.06,.04),rib*smoothstep(.93,1.,v)*.7);hide*=1.-.40*ve*(1.-rib);
  thin=w*(1.-rib*.9)*(1.-.65*ve)*(1.-bar*.80);glowc=mix(vec3(.80,.23,.07),vec3(.85,.44,.14),v);emi=ac*ve*w*(.04+.30*sl.x)*el;rgh=mix(.60,.44,w);bmp=(ve*.0012+n2*.0014)*w+rib*n2*.002;ao=1.;soft=w*.75;emi+=ac*el*(1.-rib)*(smoothstep(.13,.06,length(vec2((g-.5)*1.1,(v-.70)*2.6))+(nz-.5)*.1)*.30+rim*.10);`;
export const sail = { slot: 'back', grow(p) {
  clear(p.b, ['chest', 'belly', 'hip', ...(p.tier > 2 ? ['t1'] : [])], p.body); const m = coat(p.b, 'sail', p.c, SAILC), sl = m.userData.sl.value, q = drape(p.b, 'sail' + p.tier, () => sailG(p.tier), m), l = q.morphTargetInfluences, tidy = outdo(p.b, onBack(p.b)); let o = 0;
  p.live((t, a, dt) => { tidy(); const show = min(1, max(a.open || 0, a.gape || 0, a.rise || 0)), k = size(p.k), run = a.mv; o += (show - o) * min(1, dt * (show > o ? 11 : 3)); const w = (.10 + .30 * run) * (1 - o * .6), f = (.42 + .22 * run + .05 * sin(t * 1.2)) * (1 - o) + (a.dead || 0) * .5; sl.x = o; l[0] = 1 - k; l[1] = k * f; const s = run > .2 ? b9(p.b) : t * 1.3; l[2] = k * w * cos(s); l[3] = k * w * sin(s) + k * o * sin(t * 40) * .02; });
} };
const b9 = b => b.phase * 1.0;

/* ---------- sacs: swollen glands full of venom ---------- */
// z along the back, a angle from the top, r size, tier it shows up at
const SACS = [[.455, -.62, .070, 1], [.17, .46, .088, 1], [.535, .30, .044, 1], [-.17, -.34, .066, 1], [.06, -.16, .040, 1], [-.04, .82, .048, 1], [.30, .06, .052, 1], [-.30, .30, .044, 1],
  [.20, -.66, .062, 2], [-.12, .22, .050, 2], [.635, -.22, .036, 2], [.47, .98, .040, 2], [-.40, -.18, .040, 2], [.02, -1.02, .044, 2], [.66, .34, .034, 3], [-.52, .16, .036, 3], [.37, -1.12, .046, 3], [.13, 1.12, .040, 3], [-.62, -.24, .028, 3]];
const DOME = [[1.80, -.05, 0], [1.45, .08, 0], [1.16, .25, .05], [1.0, .24, .30], [1.08, .50, .8], [1.06, .84, 1], [.88, 1.16, 1], [.54, 1.38, 1], [0, 1.47, 1]];
function sacsG(tier) {
  const q = { P: [], I: [], A: [], B: [], uv: [], G: [] }, root = [], grow = [0, 1.04, 1.14, 1.26][tier], all = SACS.filter(s => s[3] <= tier).map((s, i) => [s[0], s[1], s[2] * grow, i, s[2] > .068 ? 20 : s[2] > .048 ? 14 : 11]);
  const n0 = all.length, small = [0, 9, 11, 10][tier]; for (let i = 0; i < small; i++) { const s = all[i * 5 % n0], w = h1(i * 3.3) * 2 * PI, d = s[2] * (1.75 + .7 * h1(i * 5.1)); all.push([s[0] + cos(w) * d, s[1] + sin(w) * d / .19, .012 + .012 * h1(i * 7.7), 40 + i, 8]); }
  for (const [z0, a0, R, id, W] of all) {
    const c = spot(z0, a0, -.004), y0 = core(z0), e = .03, A = spot(z0 + e, a0), B = spot(z0 - e, a0), tz = new T.Vector3(A[0] - B[0], A[1] - B[1], A[2] - B[2]).normalize(), up = new T.Vector3(sin(a0), cos(a0) + .20, 0).normalize(), tx = new T.Vector3().crossVectors(up, tz).normalize(), nn = new T.Vector3().crossVectors(tz, tx).normalize(), D = W > 9 ? DOME : [DOME[0], DOME[1], DOME[2], DOME[4], DOME[6], DOME[8]], from = q.P.length / 3, long = 1 + .22 * h1(id * 2.1);
    D.forEach(([r, h, mem], ri) => { for (let s = 0; s < W; s++) {
      const f = s / W * 2 * PI + id, lump = 1 + .11 * sin(f * 2 + id * 1.7) + .07 * sin(f * 3 - id) * (ri < 6 ? 1 : .4), x = cos(f) * r * R * lump, zz = sin(f) * r * R * lump * long, hh = h * R * (1 + .10 * wob(id * 3)), az = z0 + zz, aa = a0 + x / max(.05, girth(z0, a0)), s0 = spot(az, aa, ri ? hh : -.006), k = smooth(.15, .8, h);
      const P = [0, 1, 2].map(i => mix(s0[i], c[i] + tx.getComponent(i) * x + tz.getComponent(i) * zz + nn.getComponent(i) * hh, k)); P[1] -= abs(sin(a0)) * R * .22 * k * h; q.P.push(...P); const g = ri < 3 ? s0 : c; root.push(...[0, 1, 2].map(i => mix(c[i], s0[i], .3) - nn.getComponent(i) * .006));
      q.A.push(mem, h, R, id * 1.37); q.B.push(x / R, zz / R, W > 8 ? 1 : .4, h * k); q.uv.push(...scan(az * .8 + .9, aa * .19)); q.G.push(...g);
    } }); grid(q.I, from, W, D.length - 1, 1, 0); const e0 = from + W * (D.length - 2); for (let s = 0; s < W; s++) q.I.push(e0 + s, e0 + W, e0 + (s + 1) % W);
  }
  q.to = [root]; return bake(q);
}
const SACC = `float h=vA.y,id=vA.w,sz=vB.z;vec2 q=vB.xy;vec3 vv=normalize(vViewPosition),nn=normalize(vNormal);float fc=max(dot(nn,vv),0.),nz=n9(q*2.6+id),n2=n9(q*9.+id*3.);vec3 skin=hide;float rr=length(q)+.001,m=smoothstep(.40,1.02,vA.x+(nz-.45)*1.05*(1.-smoothstep(.9,1.3,h)));
  vec2 dir=q/rr;float ve=vein(vec2(dir.x*2.1+dir.y*1.3*sign(q.x+.2)+id*3.1,h*1.1+id))*smoothstep(1.45,.55,h);vec3 sore=skin*vec3(1.20,.66,.50)+vec3(.045,.005,.004);hide=mix(skin,sore,smoothstep(-.05,.24,h)*(.5+.5*nz));hide=mix(hide,vec3(.13,.012,.014),ve*(1.-m)*smoothstep(.02,.2,h)*.55);
  vec3 juice=mix(mix(ac,vec3(.95,.80,.16),.34-.20*el),vec3(.75,.42,.08),smoothstep(1.0,.2,h)*.55*(1.-.4*el));vec2 dp=nn.xy*1.9+vec2(id*1.7,id-kTime*.10)+vec2(sl.x,sl.z)*.25;float clot=smoothstep(.52,.78,n9(dp*1.6)),egg=smoothstep(.17,.12,length(fract(dp*1.5)-.5+(vec2(h9(floor(dp*1.5)),h9(floor(dp*1.5)+3.))-.5)*.45))*step(.45,h9(floor(dp*1.5)+7.))*step(.5,sz);
  vec3 dk=mix(vec3(.12,.050,.020),ac*.13,.28)*(.65+.8*nz);hide=mix(hide,dk,m);hide=mix(hide,vec3(.075,.010,.010),ve*m*.85);float pul=.78+.22*sin(kTime*2.1+id*2.),deep=pow(fc,2.6),pool=smoothstep(1.35,.35,h+(q.x*sl.x+q.y*sl.z)*.45);
  emi=m*mix(.6,1.,sz)*pul*(1.-.85*ve)*(ac*ac*.10+juice*(.05+.80*deep*(.45+.55*pool))*(1.-.72*clot)*(1.-.85*egg)+vec3(.9,.75,.35)*juice*smoothstep(.75,1.,fc)*.16);
  thin=m;glowc=juice*.32;rgh=mix(.55,.10,smoothstep(.1,.45,m))+n2*.07;soft=m*.93;bmp=n2*.0007*(1.-m*.6);ao=mix(1.,.34,smoothstep(.10,.24,h)*(1.-smoothstep(.24,.62,h)));`;
const SACV = 'float pu=sin(kTime*2.1+aux.w*2.),bh=max(bux.w,0.);transformed+=objectNormal*aux.z*aux.x*(.045*pu+.05*sl.y*sin(sl.w*2.+aux.w));transformed+=vec3(sl.x,sl.y*.5*sin(sl.w*2.+aux.w*.7),sl.z)*aux.z*bh*bh*.34;';
export const sacs = { slot: 'back', grow(p) {
  clear(p.b, ['neck', 'chest', 'belly', 'hip', 't1'], p.body); const b = p.b, tidy = outdo(b, onBack(b)), m = coat(b, 'sacs', p.c, SACC, { envMapIntensity: 1.5 }, SACV), sl = m.userData.sl.value, q = drape(b, 'sacs' + p.tier, () => sacsG(p.tier), m), l = q.morphTargetInfluences; let vx = 0, vz = 0, was = 0;
  l[0] = 1 - size(p.k); p.live((t, a, dt) => { tidy(); dt = min(dt, .05); const lean = (a.curve || 0) * 1.2 + sin(b.phase) * .7 * a.mv + (a.side || 0) * 1.4 + (a.whip || 0), sp = a.mv, acc = (sp - was) * -9 + cos(b.phase * 2) * .5 * a.mv - (a.bite || 0) * 1.2; was = sp; vx += ((-lean - sl.x) * 90 - vx * 7) * dt; vz += ((acc - sl.z) * 90 - vz * 7) * dt; sl.x = clamp(sl.x + vx * dt, -1.2, 1.2); sl.z = clamp(sl.z + vz * dt, -1.2, 1.2); sl.y += (a.mv - sl.y) * min(1, dt * 4); sl.w = b.phase; });
} };

/* ---------- stinger: a scorpion's tail ---------- */
const STING = [0, { s: 1, n: 5, z: -1.08 }, { s: 1.22, n: 6, z: -.98 }, { s: 1.45, n: 7, z: -.86 }], RING = [[0, .30, 0], [.05, .95, 0], [.40, 1.12, 1], [.74, 1.30, 1], [.95, 1.62, 1], [1.05, 1.50, .6], [1.02, .55, 0]];
function armorG(tier) { // overlapping rings of horn, each with keels and thorns along its back edge
  const S = STING[tier], W = 18, q = { P: [], I: [], A: [], B: [], uv: [], G: [] }, root = [], z1 = -1.66;
  for (let i = 0; i < S.n; i++) { const a = i / S.n, za = mix(S.z, z1, a ** .93), zb = mix(S.z, z1, ((i + 1) / S.n) ** .93), L = zb - za, from = q.P.length / 3, th = mix(.013, .036, a) * (1 + .12 * wob(i * 3 + tier));
    RING.forEach(([f, r, sh], ri) => { for (let c = 0; c < W; c++) { const g = c / W * 2 * PI, z = za + L * f, keel = max(0, cos(g * 5)) ** 3 * .32 * (cos(g) > -.35 ? 1 : .3), dor = g < PI ? g : g - 2 * PI, thorn = ri === 4 || ri === 5 ? (abs(dor) < .01 ? 1.15 + .3 * a : abs(abs(dor) - 2 * PI / 18 * 4) < .01 ? .75 : 0) * (.75 + .5 * h1(i * 5 + c)) : 0, up = th * (r - .35 + keel * sh + thorn * (tier > 1 ? 1.15 : .8)), s0 = spot(z, dor, up), s1 = spot(z, dor, -.004);
      q.P.push(s0[0], s0[1], z + L * (thorn * .30)); root.push(...s1); q.A.push(0, f, sh, a); q.B.push(abs(dor), i, thorn, keel); q.uv.push(...scan(z * 1.6 + 3, abs(dor) * .06)); q.G.push(...s1); } }); grid(q.I, from, W, RING.length, 1, 1); }
  q.to = [root]; return bake(q);
}
function bulbG(tier) { // from the last ring: a bulb with a window on its fluid, a hooked barb, and a drop on the point. One unit long, tail end at 0, going to -z and curling up
  const q = { P: [], I: [], A: [], B: [], uv: [], G: null }, still = []; const tube = (kind, n, W, rad, path) => { const from = q.P.length / 3; let y = path.y, z = path.z; for (let r = 0; r < n; r++) { const s = r / (n - 1), th = path.dir(s), R = rad(s); for (let c = 0; c < W; c++) { const g = c / W * 2 * PI, k = path.rib ? path.rib(g, s) : 0, rr = R * (1 + k), px = sin(g) * rr * (path.wide || 1) + path.x * (1 + s * (path.out || 0)), u = cos(g) * rr; q.P.push(px, y + cos(th) * u, z + sin(th) * u); q.A.push(kind, s, k, g); q.B.push(sin(g), cos(g), R, 0); q.uv.push(...scan(s * .35 + .5, abs(sin(g)) * .1)); } const d = path.len / (n - 1); y += sin(th) * d; z -= cos(th) * d; } grid(q.I, from, W, n, 1, 1); return [path.x * (1 + (path.out || 0)), y, z, path.dir(1)]; };
  const ribs = (g, s) => .13 * max(0, cos(g * 4 + PI)) ** 6 * sin(s * PI) + .035 * sin(s * 26) * max(0, cos(g * 4 + PI)) ** 2 * sin(s * PI), e = tube(1, 17, 24, s => .30 * at([[0, .50], [.12, .66], [.42, 1.06], [.62, 1.0], [.85, .56], [1, .32]], s), { x: 0, y: 0, z: .04, len: .86, dir: s => -.10 + .55 * s, rib: ribs, wide: 1.06 });
  const barb = (x, y, z, L, r0, d0, d1, out = 0) => tube(2, 15, 10, s => r0 * (1 - s) ** .72 * mix(.72, 1.06, smooth(0, .12, s)) + .0035, { x, y, z, len: L, dir: s => d0 + d1 * s ** 1.15, out }), tip = barb(0, e[1] - .02, e[2] + .05, .92, .115, .42, 1.75);
  if (tier > 1) for (const g of tier > 2 ? [1, -1] : [1]) barb(g * .17, .13, -.52, tier > 2 ? .42 : .30, .062, .75, 1.1, .45); // young barbs growing in beside the big one
  { const from = q.P.length / 3, [x, y, z] = tip, n = 7, W = 9; for (let r = 0; r < n; r++) for (let c = 0; c < W; c++) { const f = r / (n - 1) * PI, g = c / W * 2 * PI, R = .036, k = f < PI / 2 ? 1 : 1; q.P.push(x + sin(f) * sin(g) * R * k, y - .004 - (1 - cos(f)) * R, z + sin(f) * cos(g) * R); q.A.push(3, r / (n - 1), 0, g); q.B.push(0, 0, R, 0); q.uv.push(.3, .6); } grid(q.I, from, W, n, 1, 0); still.push(from, x, y, z); }
  const small = q.P.slice(), long = q.P.slice(); for (let i = still[0]; i < q.P.length / 3; i++) { const s = q.A[i * 4 + 1]; small[i * 3] = still[1]; small[i * 3 + 1] = still[2] + .004; small[i * 3 + 2] = still[3]; long[i * 3 + 1] -= .10 * s * s; for (const o of [0, 2]) long[i * 3 + o] = mix(still[1 + o], long[i * 3 + o], .45 + .75 * s * s); }
  q.to = [small, long]; return bake(q);
}
const HORNC = `float f=vA.y,sh=vA.z,g=vB.x;float nz=n9(vec2(g*3.,vR.z*60.)),n2=n9(vec2(g*11.,vR.z*190.));vec3 skin=hide;vec3 horn=mix(vec3(.050,.028,.018),vec3(.155,.082,.040),nz)*t9;horn=mix(horn,skin*.8,.30);
  hide=mix(skin*vec3(.85,.62,.5),horn,sh);hide=mix(hide,vec3(.36,.24,.12)*t9,smoothstep(.80,1.,f)*sh*.55+vB.z*.45);hide=mix(hide,vec3(.42,.32,.19),smoothstep(.12,.32,vB.w)*sh*.30);hide=mix(hide,hide*.35,smoothstep(.25,.02,f));rgh=mix(.60,.30,sh)+n2*.14;bmp=n2*.0009+nz*.001;ao=mix(.35,1.,smoothstep(.0,.32,f))*mix(1.,.5,step(1.01,f));emi=ac*(1.-sh)*.03;`;
const BULBC = `float kd=vA.x,s=vA.y,g=abs(atan(vB.x,vB.y));vec3 vv=normalize(vViewPosition);float fc=max(dot(normalize(vNormal),vv),0.),nz=n9(vec2(vB.x*3.+s*2.,s*7.)),n2=n9(vec2(g*9.,s*34.));vec3 horn=mix(vec3(.050,.028,.018),vec3(.17,.09,.042),nz)*t9;
  if(kd<1.5){float bar=smoothstep(.10,.42,pow(max(0.,-cos(g*4.)),2.)+(nz-.5)*.25),cap=max(smoothstep(.20,.06,s+nz*.06),smoothstep(.70,.88,s+nz*.06)),win=(1.-bar)*(1.-cap);vec3 juice=mix(ac,vec3(.95,.85,.20),.22-.14*el),nn=normalize(vNormal);float ve=vein(vec2(g*1.6,s*1.6));
    vec2 dp=nn.xy*1.8+vec2(sl.x*.3,s-kTime*.16);float clot=smoothstep(.50,.80,n9(dp*1.7)),bub=smoothstep(.13,.09,length(fract(dp*1.7)-.5))*step(.55,h9(floor(dp*1.7))),deep=pow(fc,2.);
    hide=mix(horn,mix(vec3(.12,.05,.02),ac*.12,.5)*(.7+.6*nz),win);hide=mix(hide,vec3(.05,.012,.008),ve*win*.7);emi=win*(1.-.8*ve)*(.80+.20*sin(kTime*2.4))*(ac*ac*.10+juice*(.05+.85*deep)*(1.-.55*clot)*(1.+.6*bub))*(.85+1.1*sl.y);thin=win;glowc=juice*.6;rgh=mix(.40,.10,win);soft=win*.95;bmp=n2*.0006*(1.-win);ao=mix(.45,1.,smoothstep(0.,.15,s));}
  else if(kd<2.5){hide=mix(mix(vec3(.24,.14,.070),vec3(.38,.25,.13),n2)*t9,vec3(.014,.010,.009),smoothstep(.22,.75,s+nz*.12));hide=mix(hide,horn,smoothstep(.14,.0,s));rgh=mix(.38,.14,s);bmp=n2*.002*(1.-s);emi=ac*smoothstep(.90,1.,s)*.25;ao=mix(.5,1.,smoothstep(0.,.1,s));}
  else{hide=ac*.35;emi=ac*(.25+.9*pow(fc,2.));rgh=.06;thin=1.;glowc=ac;}`;
const TAIL = ['t2', 't3', 't4', 't5'], BEND = [.30, .56, .74, .78], q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), eul = new T.Euler();
function curl(b, k, turn) { // rolls the tail up over the back, on top of whatever lizard() just did with it
  const B = b.b; v0.copy(B.t1.position); v1.copy(v0); q0.copy(B.t1.quaternion); q1.copy(q0);
  for (let i = 0; i < 4; i++) { const o = B[TAIL[i]]; q2.copy(q0).invert(); v2.copy(o.position).sub(v0).applyQuaternion(q2).applyQuaternion(q1); q3.copy(q2).multiply(o.quaternion); v0.copy(o.position); q0.copy(o.quaternion); v1.add(v2); o.position.copy(v1); eul.set(BEND[i] * k, turn * BEND[i], 0); q1.multiply(q3).multiply(q2.setFromEuler(eul)); o.quaternion.copy(q1); }
}
export const stinger = { slot: 'tail', grow(p) {
  const b = p.b, S = STING[p.tier], bs = b.b.t5.scale, fat = sqrt(bs.x * bs.y), thick = fat > 1.3 ? .34 : fat < .85 ? 1.35 : 1.1; for (const n of ['t4', 't5']) for (const o of b.b[n].children) if (b.limbs.includes(o)) o.visible = false; // blades and thorns the body has there by itself would cut through the armor
  const m = coat(b, 'sting', p.c, HORNC, { envMapIntensity: 1.3 }), M = coat(b, 'bulb', p.c, BULBC, { envMapIntensity: 1.6 }), ring = drape(b, 'sting' + p.tier, () => armorG(p.tier), m); ring.morphTargetInfluences[0] = 1 - size(p.k) * thick * S.s;
  const z = .285 * size(p.k) * S.s * mix(1, fat, .08), bulb = p.mesh('t5', p.tier, () => bulbG(p.tier), M, [0, .068, -1.655], [z / bs.x, z / bs.y, z / bs.z]), l = bulb.morphTargetInfluences, sl = M.userData.sl.value; let c = .8, sting = 0, sway = 0; const tidy = outdo(b, o => o.parent === b.b.t5), roll = fat > 1.3 ? .84 : 1;
  p.live((t, a, dt) => {
    tidy();     const w = abs(a.whip || 0), dead = a.dead || 0, show = max(a.open || 0, a.gape || 0, a.rise || 0), goal = (w > .05 ? .12 : mix(1, .60, a.mv) + show * .14) * (1 - dead) * (a.sneak ? .55 : 1); c += (goal - c) * min(1, dt * (w > .05 ? 22 : 4)); sting += ((w > .05 ? 1 : 0) - sting) * min(1, dt * 16); sway += ((a.curve || 0) * .5 + sin(t * .9) * .10 * (1 - a.mv) - sway) * min(1, dt * 5);
    curl(b, roll * c * (1 + .035 * sin(t * 1.7)) + show * .03 * sin(t * 31), .42 + sway * .5); bulb.rotation.x = mix(.35 + .10 * sin(t * 1.7 - .6), -.35, sting); sl.x = sway * 2 + sin(b.phase) * a.mv; sl.y = max(sting, show * .7);
    const d = t * .32 % 1; l[0] = clamp(1 - d * 1.5); l[1] = clamp((d - .62) / .3); if (d > .95) l[0] = 1, l[1] = 0; });
} };
