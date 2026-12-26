// Ground that breaks open. Columns of rock shoot up out of it and slabs of earth tilt up round their feet. They stand, cool down, fall to pieces and sink back into the ground.
// One mesh for everybody: a ring of NS pieces that is written over. A piece knows when it was born, the graphics card does the moving, in the shadow too.
// It only makes pictures. Who is hit stays in the file that calls it, and no rock may come up where there was no red sign before.
import * as T from 'three';
import { lit, U } from './engine.js';
import { height, wet, rnd, mix, LAND } from './island.js';
import * as DS from './dust.js';
const { sin, cos, min, max, PI, ceil, sqrt } = Math, TAU = PI * 2, NS = 420, F = 16, FALL = 1.35;
let E, fx, m, buf, now = 0, i0 = 0, top = 0, end = -1, fresh = 0; const d = new Float32Array(NS * F).fill(-99), uni = { rn9: { value: 0 }, rk9: { value: new T.Vector3(.2, .17, .15) }, tK9: { value: null }, tD9: { value: null } }, wait = [];
const HOT = [1, .40, .09];

/* two shapes in one: position is a splinter of rock in three pieces that fit together (foot, middle, a head that runs out to a broken edge off its middle), flat9 the same corners as a slab of earth with a broad top.
   g9: which piece, how far across its side (edges are 0 and 1), 1 on top and 2 where it breaks */
function column() {
  const n = 6, A = [0, .96, 2.02, 3.05, 4.22, 5.20], K = [1, .84, .98, 1.08, .80, .96], Y = [[0, 0, 0, 0, 0, 0], [.30, .37, .33, .40, .30, .35], [.64, .57, .68, .61, .66, .58], [.84, .93, 1, .97, .88, .80]], R = [1.10, 1, .88, .70], P = [], G = [], B = [];
  /* the splinter: the same rings, but narrower towards the top, and there each corner ends at a height of its own */
  const R1 = [1.14, 1, .74, .30], S1 = [0, .04, .13, .34], Y1 = [.80, .93, 1.04, .97, .84, .74], flat = (r, j) => [cos(A[j]) * K[j] * R[r], Y[r][j], sin(A[j]) * K[j] * R[r]], tip = [.04, .93, -.03];
  const at = (r, j) => { j %= n; return [cos(A[j]) * K[j] * R1[r] + S1[r] * .82, r < 3 ? Y[r][j] : Y1[j], sin(A[j]) * K[j] * R1[r] - S1[r] * .57, r, j]; }, put = (p, c, u, t) => { P.push(p[0], p[1], p[2]); B.push(...(p.length > 3 ? flat(p[3], p[4]) : tip)); G.push(c, u, t); };
  for (let j = 0; j < n; j++) { for (let r = 0; r < 3; r++) { const a = at(r, j), b = at(r, j + 1), c = at(r + 1, j), e = at(r + 1, j + 1); put(a, r, 0, 0); put(c, r, 0, 0); put(b, r, 1, 0); put(b, r, 1, 0); put(c, r, 0, 0); put(e, r, 1, 0); } put(at(3, j), 2, 0, 1); put([.29, .93, -.20], 2, .5, 1); put(at(3, j + 1), 2, 1, 1); }
  for (const [r, c, up] of [[1, 0, 1], [1, 1, 0], [2, 1, 1], [2, 2, 0]]) for (let j = 1; j < n - 1; j++) { const t = [at(r, 0), at(r, j), at(r, j + 1)]; if (up) t.reverse(); for (const p of t) put(p, c, .5, 2); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('g9', new T.Float32BufferAttribute(G, 3)); g.setAttribute('flat9', new T.Float32BufferAttribute(B, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g;
}
/* a0: place, birth. a1: where it points, length. a2: radius, seed, seconds until it falls, kind (0 column, 1 slab, 2 slab in a wave: then a1 is the way its high side looks away from, y how far it tilts). a3: colour of the earth, heat */
const HEAD = `attribute vec3 g9,flat9;attribute vec4 a0,a1,a2,a3;uniform float rn9;varying vec4 vR,vS;varying vec3 vQ;varying vec2 vE;varying float vG9;
float r1(float n){return fract(sin(n*91.3458)*47453.5453);}
mat3 rt(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
vec3 rise9(vec3 p){if(a2.w>.5)p=flat9;float t=rn9-a0.w,L=a2.z,sd=a2.y,ln=a1.w,R=a2.x,ch=g9.x;if(t<0.||t>L+${FALL.toFixed(2)})return vec3(0.,-999.,0.);
 float k=1.-pow(1.-clamp(t/(.09+.05*r1(sd+2.)),0.,1.),3.);k+=.055*sin(min(t*23.,6.2832))*exp(-t*6.);p.x*=.82+.42*r1(sd+.1);p.z*=.82+.42*r1(sd+.7);p.xz*=mix(1.,.62+.62*r1(floor((atan(p.z,p.x)+3.2)*2.1)+sd*17.),a2.w>.5?1.:.35);
 if(a2.w>.5){float qk=step(1.5,a2.w),gone=smoothstep(L,L+mix(.45,.26,qk),t),ti=a1.y*k*(1.-gone),s=sin(ti),c=cos(ti);vec3 o=vec3(a1.x,0.,a1.z),sd9=vec3(o.z,0.,-o.x),n=o*s+vec3(0.,c,0.);
  return a0.xyz+vec3(0.,R*s*.82+mix(.05,.02,qk)+.22*R*sin(min(t*8.,3.1416))-smoothstep(L+mix(.3,.12,qk),L+mix(1.2,.50,qk),t)*ln*1.6,0.)+(o*c-vec3(0.,s,0.))*p.x*R+sd9*p.z*R+n*(p.y-1.)*ln;}
 vec3 ax=a1.xyz,sx=normalize(cross(ax,vec3(.312,.201,.929))),sz=cross(sx,ax);float ro=sd*43.;vec3 X=sx*cos(ro)+sz*sin(ro),Z=sz*cos(ro)-sx*sin(ro);float w=R*(1.-.34*p.y*r1(sd+5.));
 vec3 q=a0.xyz+ax*(p.y-1.+k)*ln+(X*p.x+Z*p.z)*w;float b=t-L-(2.-ch)*(.05+.07*r1(sd*7.));
 if(b>0.){vec3 c=a0.xyz+ax*((ch<.5?.18:ch<1.5?.50:.82)-1.+k)*ln,e=q-c;if(ch<.5)q.y-=ln*.55*smoothstep(0.,1.05,b);
  else{vec3 v=vec3(ax.x,0.,ax.z)*(.9+1.5*ch)+vec3(r1(sd+ch*3.1)-.5,0.,r1(sd+ch*5.3)-.5)*1.8;v.y=.22*ch;float lo=a0.y+R*.5,tl=(v.y+sqrt(v.y*v.y+22.*max(c.y-lo,0.)))/11.,b2=min(b,tl);c+=v*b2-vec3(0.,5.5*b2*b2,0.);
   q=c+rt(normalize(vec3(ax.z+.02,0.,-ax.x+.01)),b2*(2.2+3.4*r1(sd+ch*4.)))*e;q.y-=smoothstep(.50,1.20,b)*(R*2.2+.1);}}
 return q;}`;
const NOI = `uniform sampler2D tK9,tD9;uniform vec3 rk9;varying vec4 vR,vS;varying vec3 vQ;varying vec2 vE;varying float vG9;float hg9;float r3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 hot9(float h){return mix(mix(vec3(.05,.004,.001),vec3(.90,.095,.008),smoothstep(0.,.42,h)),mix(vec3(1.35,.36,.028),vec3(1.8,1.0,.28),smoothstep(.78,1.4,h)),smoothstep(.34,.86,h));}vec3 gl9;
vec3 tri9(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}`;
function stone() {
  const patch = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', `vec3 transformed=rise9(position);{float t=rn9-a0.w,K=a2.w;vec3 P9=K>.5?flat9:position;vR=vec4(P9.y,a2.y,a3.w*(exp(-t*(.75+.95*P9.y))*(1.02-.52*P9.y)+.62*exp(-t*7.)),K);vG9=a3.w;vS=vec4(a3.rgb,g9.z);vQ=vec3(P9.x*a2.x,P9.y*a1.w,P9.z*a2.x);vE=vec2(g9.y,a2.x);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOI)
      .replace('#include <color_fragment>', `vec3 w9=vQ*2.6+vR.y*41.;float a9=n3(w9),b9=n3(w9*3.3+7.),e9=min(vE.x,1.-vE.x),tp=step(.5,vS.w)*step(vS.w,1.5),br=step(1.5,vS.w),sl=step(.5,vR.w);
      vec3 o9=abs(normalize(cross(dFdx(vQ),dFdy(vQ))+1e-7));o9*=o9*o9;o9/=o9.x+o9.y+o9.z;vec3 p9=vQ*.55+vR.y*vec3(17.,5.,29.),R9=tri9(tK9,p9,o9);float l9=dot(R9,vec3(6.54/3.)),l8=dot(tri9(tK9,p9*2.9+.37,o9),vec3(6.54/3.)),d9=dot(tri9(tD9,p9*1.3+.61,o9),vec3(5.32/3.)),ro=l9*l8; /* the same pictures of rock and earth as on the ground, laid on from three sides */
      vec3 bs=mix(vec3(.80,.74,.69),vec3(1.05,1.,.95),br),rk=mix(vec3(.022,.020,.022),vec3(.115,.100,.090),smoothstep(.45,1.5,ro));rk=mix(rk9*bs*mix(vec3(1.),R9/max(l9*.153,1e-3),.30)*clamp(.10+.72*ro,.07,1.35)*(.62+.55*a9),rk,clamp(vG9*4.,0.,1.));rk*=1.+.35*smoothstep(.07,.0,e9)*step(vS.w,.5)*b9*l8;hg9=(a9-.5)*.075+(b9-.5)*.020+clamp(l9-1.,-.6,.6)*.012*(1.-sl);
      vec3 er=vS.rgb*clamp(.22+.62*d9*(.55+.45*l8),.10,1.2);if(sl>.5)rk=mix(rk,er*vec3(.50,.44,.40)*(.55+.75*smoothstep(.35,.7,a9)),.72*(1.-clamp(vG9*4.,0.,1.))); /* a slab is earth with stones in it, dark and damp where it broke */
      float so=sl>.5?max(tp*smoothstep(.10,.30,a9*.7+b9*.3),smoothstep(.80,.97,vR.x+(b9-.5)*.25)):max(tp*smoothstep(.50,.80,a9+.1)*.5,smoothstep(.80,1.1,vR.x+(a9-.5)*.8)*.30*(1.-br)); /* earth still lies on its head */
      diffuseColor.rgb=mix(rk,er*.92,so);`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));nonPerturbedNormal=normal;{vec3 a=-dFdx(vViewPosition),b=-dFdy(vViewPosition),p=cross(b,normal),q=cross(normal,a);float D=dot(a,p);normal=normalize(abs(D)*normal-sign(D)*(dFdx(hg9)*p+dFdy(hg9)*q));} /* it is rough, not polished */')
      .replace('#include <emissivemap_fragment>', `{float wd=mix(.006,.085,a9*a9)*(1.15-.7*vR.x),f9=abs(n3(w9*1.15+3.+b9*.35)-.5),z9=abs(n3(w9*2.9-5.)-.5),v9=max((1.-smoothstep(wd*.25,wd,f9)),(1.-smoothstep(.004,.030,z9))*smoothstep(.45,.75,a9)*.75),u9=(1.-smoothstep(.0,.05+.10*b9,e9))*smoothstep(.30,.62,a9),h=vR.z;if(vR.w>.5)h*=.8*(1.-tp)*(1.-.5*vR.x);
      h=h*(1.15*max(v9,u9*.85*step(vS.w,.5))+.45*br*b9)+pow(h,2.4)*(.30+.45*a9)*(1.-.45*vR.x);h*=1.-.9*so;gl9=hot9(h)*smoothstep(.03,.20,h);totalEmissiveRadiance+=gl9;}`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a+=.333*max(gl9.r,max(gl9.g,gl9.b));');
  };
  const mat = lit(new T.MeshStandardMaterial({ roughness: .94, side: T.DoubleSide }), patch); mat.userData.key = 'rift'; return mat;
}
const DV = HEAD + 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(rise9(position),1.);}';
export function init(e, f) {
  if (m) return; E = e; fx = f; uni.tK9.value = LAND.pics?.rock || null; uni.tD9.value = LAND.pics?.dirt || null; const g = column(); buf = new T.InstancedInterleavedBuffer(d, F, 1).setUsage(T.DynamicDrawUsage); ['a0', 'a1', 'a2', 'a3'].forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = NS;
  m = new T.Mesh(g, stone()); m.customDepthMaterial = new T.ShaderMaterial({ uniforms: uni, side: T.DoubleSide, vertexShader: DV, fragmentShader: '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; E.scene.add(m);
}
function put(x, y, z, t, ax, ay, az, ln, R, hold, K, c, h) { const o = i0 * F; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = now + t; d[o + 4] = ax; d[o + 5] = ay; d[o + 6] = az; d[o + 7] = ln; d[o + 8] = R; d[o + 9] = Math.random(); d[o + 10] = hold; d[o + 11] = K; d[o + 12] = c[0]; d[o + 13] = c[1]; d[o + 14] = c[2]; d[o + 15] = h; i0 = (i0 + 1) % NS; top = max(top, i0 || NS); end = max(end, now + t + hold + FALL); fresh = 1; }
export function step(dt) {
  if (!m) return; now += dt; for (let i = wait.length; i--;) if ((wait[i].t -= dt) <= 0) wait.splice(i, 1)[0].f();
  const on = end > now; m.visible = on; if (on) { const c = LAND.b.map.rock; ['x', 'y', 'z'].forEach((q, i) => { uni.rk9.value[q] = (c[i] / 255) ** 2.2; }); uni.rn9.value = now; m.geometry.instanceCount = top; if (fresh) { buf.needsUpdate = true; fresh = 0; } } else { i0 = top = 0; if (now > 90 && !wait.length) { d.fill(-99); now = 0; end = -1; } } /* nothing stands: the clock starts again, so that it never gets too long for the graphics card */
}
export function clear() { d.fill(-99); i0 = top = 0; end = -1; fresh = 1; wait.length = 0; if (m) m.visible = false; }
export const cost = () => ({ pieces: end > now ? top : 0, wait: wait.length }), parts = () => [m];
const later = (t, f) => t > .005 ? wait.push({ t, f }) : f();

/* one column. h: how high, r: how thick. o: lean and yaw (where to), wait, hold (seconds it stands), heat 0..1 */
export function spire(x, z, h, r, o = {}) { if (!m || wet(x, z) > .3) return; const l = o.lean || 0, a = o.yaw || 0; put(x, height(x, z) - .05, z, o.wait || 0, sin(a) * sin(l), cos(l), cos(a) * sin(l), h + .3 * r + .05, r, o.hold ?? .9, 0, DS.soil(x, z), o.heat || 0); }
/* a slab of earth. Its high side looks back along yaw, tilt: how steep */
export function slab(x, z, yaw, r, o = {}) { if (!m || wet(x, z) > .05) return; put(x, height(x, z), z, o.wait || 0, sin(yaw), o.tilt ?? .6, cos(yaw), max(.06, r * .30), r, o.hold ?? .8, o.quick ? 2 : 1, DS.soil(x, z), o.heat || 0); }
/* what flies up when a group breaks through */
function pop(x, z, h, heat, big) { const y = height(x, z); if (wet(x, z) > .05) return; DS.puff(x, z, 2 + h * 2 | 0, { size: .8 + .35 * h, s: h * .3, v: 1 + h * .5 }); DS.chips(x, y + .1, z, 2 + h * 1.6 | 0, { v: 1.4 + h, up: 3 + h * 1.2, size: .05 + .02 * h, r: h * .25 }); if (heat > .1) { fx.burst?.(x, y + .2, z, HOT, 4 + h * 4 * heat | 0, { v: 1.6 + h, up: 2.6 + h * 1.6, g: 9, size: .11, life: .75, k: 3 }); if (big) fx.flash?.(x, y + h * .5, z, HOT, (13 + 15 * min(1, E.fx.night || 0)) * h * heat, .5); } }
/* the ground bursts open along a line: from x, z along yaw, n groups over len metres, each a moment later and higher than the last one. o: h height of the last one, gap: seconds from group to group, wait, hold, heat, from: height of the first one as a share of h */
export function row(x, z, yaw, len, n, o = {}) {
  if (!m) return; const q = E.high ? 1 : .5, H = o.h || 1.8, gap = o.gap ?? .05, s = sin(yaw), k = cos(yaw), heat = o.heat || 0;
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 1, w = (o.wait || 0) + i * gap, l = len * (i + .55) / n, X = x + s * l + k * rnd(-.10, .10) * H, Z = z + k * l - s * rnd(-.10, .10) * H, h = H * mix(o.from ?? .32, 1, u ** 1.4), hold = (o.hold ?? .85) + u * .22;
    spire(X, Z, h * rnd(.92, 1.08), h * .5 ** (h / 6) * rnd(.17, .21), { lean: rnd(.16, .34), yaw: yaw + rnd(-.35, .35), wait: w, hold, heat });
    for (let j = 0, c = ceil((2.2 + 2 * u) * q); j < c; j++) { const a = yaw + (j % 2 ? 1 : -1) * rnd(.5, 1.7), e = h * rnd(.20, .40), g = h * rnd(.34, .68); spire(X + sin(a) * e, Z + cos(a) * e, g, g * rnd(.18, .26), { lean: rnd(.35, .8), yaw: a, wait: w + rnd(.015, .06), hold: hold * rnd(.8, .98), heat }); }
    for (let j = 0, c = E.high ? 2 : i % 2; j < c; j++) { const b = j % 2 ? 1 : -1, e = h * rnd(.34, .46) + .12; slab(X + k * b * e + s * rnd(-.2, .2), Z - s * b * e + k * rnd(-.2, .2), yaw + b * PI / 2 + rnd(-.4, .4), .16 + h * rnd(.16, .24), { tilt: rnd(.4, .85), wait: w - .01, hold: hold * rnd(.9, 1.1), heat: heat * .8 }); }
    later(w, () => { pop(X, Z, h, heat, i === n - 1 || i % 2 === 0); o.each?.(i, X, Z, h); }); if (heat > .3) for (let j = 0; j < 2; j++) later(w + rnd(.5, 1.1), () => { const y = height(X, Z); DS.put(X + rnd(-.2, .2), y + h * rnd(.6, 1), Z + rnd(-.2, .2), rnd(-.2, .2), rnd(.5, 1), rnd(-.2, .2), [.34, .32, .31], h * rnd(.5, .8), rnd(1, 1.6), DS.VAPOUR, y, .6, .2); }); }
}
/* the ground gives way under a weight: a ring of slabs and rocks that lean outwards. The side towards the lens stays low, you see into it. r: how far out, s: how large its pieces are, see grain in dust.js. Small ones are more, still lower on the side of the lens, and right at the lens there is none */
export function crown(x, z, r, o = {}) {
  if (!m) return; const g = o.s ?? 1, q = (E.high ? 1 : .55) * min(1.7, 1 / g), c = E.cam.position, l = Math.hypot(c.x - x, c.z - z) || 1, open = (a, e) => g >= 1 || Math.hypot(x + sin(a) * e - c.x, z + cos(a) * e - c.z) > 1.4, fx9 = (c.x - x) / l, fz9 = (c.z - z) / l, a0 = rnd(TAU), heat = o.heat || 0, hold = o.hold ?? .55, H = o.h || r * .42, low = a => { const f = max(0, sin(a) * fx9 + cos(a) * fz9); return 1 - min(.85, .55 + .6 * (1 - g)) * f * f; };
  for (let i = 0, n = max(5, Math.round((5 + r * 1.9) * q)); i < n; i++) { const a = a0 + (i + rnd(-.25, .25)) / n * TAU, e = r * rnd(.40, .54); if (open(a, e)) slab(x + sin(a) * e, z + cos(a) * e, a, r * rnd(.13, .19) * g * (g < 1 ? low(a) ** .5 : 1), { tilt: rnd(.45, .85) * low(a), wait: rnd(.03), hold: hold * rnd(.9, 1.2), heat }); }
  for (let i = 0, n = max(5, Math.round((6 + r * 2.4) * q)); i < n; i++) { const a = a0 + (i + rnd(-.3, .3)) / n * TAU, e = r * rnd(.62, .80), h = H * g * (i % 3 ? rnd(.42, .72) : rnd(.85, 1.15)) * low(a); if (open(a, e)) spire(x + sin(a) * e, z + cos(a) * e, h, h * rnd(.17, .25), { lean: rnd(.45, .85), yaw: a, wait: .02 + rnd(.05), hold: hold * rnd(.9, 1.25), heat }); }
  for (let i = 0; i < 4; i++) { const a = a0 + i * 1.57; later(.02, () => pop(x + sin(a) * r * .6, z + cos(a) * r * .6, r * .22 * g * g, heat, i === 0)); }
}
/* a wave runs through the ground and lifts it: one ring of slabs, r metres round x, z, only near p. Call it again each time the wave has come a little more than a metre further */
export function ripple(x, z, r, p, heat = 0) {
  if (!m) return; const st = E.high ? 1.25 : 2.2, n = ceil(TAU * r / st), a0 = rnd(TAU); for (let i = 0; i < n; i++) { const a = a0 + (i + rnd(-.3, .3)) / n * TAU, q = r + rnd(-.25, .25), X = x + sin(a) * q, Z = z + cos(a) * q, l = Math.hypot(X - p.x, Z - p.z); if (l > 17 || rnd() < .12 + l * .02) continue; slab(X, Z, a, rnd(.36, .66), { tilt: rnd(.30, .62), hold: rnd(.05, .11), wait: rnd(.03), heat, quick: 1 }); }
}
export const lab = L => { init(L.E, L.fx); return 1; };
