// Jaka's last card: a rain of keris. He plants his blade, hundreds of them grow out of the ground, rise into a ring over his head and come down where the ground turns red.
// At the end they melt into one as tall as a house, and he rides it down. Then he has no breath left, and that is your moment. Once in a visit, when he is losing: jaka.js asks start().
// One clock, R.t, moved by step() (jaka.js calls it from world(), so it also runs while the game stands still for a film). The script (waves, red circles) decides what happens to you,
// the pool P is only what you see of it. Four pictures, one draw call each: the blades, their tails of light, the red circles, the great one. Made once at the start.
import * as T from 'three';
import { U } from './engine.js';
import { V, clamp, mix, smooth, rnd, height, wet, clear, near, SIZE, N as GN, POND, SEA } from './island.js';
import * as DS from './dust.js';
import * as BE from './beam.js';
import * as SL from './slash.js';
import * as A from './sound.js';
const { sin, cos, abs, min, max, PI, sqrt, atan2, exp } = Math, hyp = (x, y, z = 0) => sqrt(x * x + y * y + z * z) /* Math.hypot is ten times slower, and this runs for 300 blades */, TAU = PI * 2, turn = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const TEAL = [.45, .95, 1], GOLD = [1, .60, .12];
let G, me, fx, E, K, R = null; export const init = (g, k) => { G = g; me = g.me; fx = g.fx; E = g.E; K = k; };

/* ---- a keris: waves, a base that is longer on one side, a bent grip. y goes to the point, 0 is where it balances ---- */
const GUARD = -.35, TIP = .65, END = -.58;
function forge(luk, rings, sides, wide, wavy = 1, slim = .62) { // e9: across -1..1, along 0..1 (grip: 0..-1), part 0 blade 1 ring 2 grip
  const p = [], e = [], I = [], hoop = (y, x, a, n, part, v) => { const s = p.length / 3; for (const [dx, dz, u] of a) { p.push(x + dx, y, dz); e.push(u, v, part); } return [s, n]; }, sew = (a, b) => { const n = a[1]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a[0] + i, a[0] + j, b[0] + i, a[0] + j, b[0] + j, b[0] + i); } };
  let was = null; for (let i = 0; i <= rings; i++) { const v = i / rings, y = mix(GUARD, TIP, v), wave = sin(v * luk * PI) * .023 * wide * wavy * smooth(0, .12, v) * (1 - .55 * v), w = .070 * wide * (1 - v) ** slim + .0008, b = clamp(1 - v / .075), l = w + .085 * wide * b ** 1.4, r = w + .026 * wide * b * b, th = .0165 * (1 - .82 * v), g = th * .45; const h = hoop(y, wave, [[-l, 0, -1], [-w * .34, th, -.3], [w * .34, th, .3], [r, 0, 1], [w * .34, -th, .3], [-w * .34, -th, -.3]], 6, 0, v); if (was) sew(was, h); was = h; }
  const round = (y, x, r, part, v, q = 1) => { const a = []; for (let i = 0; i < sides; i++) { const k = i / sides * TAU; a.push([cos(k) * r, sin(k) * r * q, cos(k)]); } return hoop(y, x, a, sides, part, v); };
  was = null; for (const [y, x, r, part, v, q] of [[-.342, 0, .012, 1, 0], [-.346, 0, .040, 1, 0], [-.366, 0, .040, 1, 0], [-.370, 0, .020, 1, 0], [-.375, 0, .019, 2, 0, .9], [-.420, .004, .027, 2, -.2, .9], [-.470, .020, .029, 2, -.45, .85], [-.520, .050, .028, 2, -.7, .8], [-.555, .082, .030, 2, -.88, .8], [END, .108, .020, 2, -1, .8], [END - .006, .112, .001, 2, -1, .8]]) { const h = round(y, x, r, part, v, q || 1); if (was) sew(h, was); was = h; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e9', new T.Float32BufferAttribute(e, 3)); g.setIndex(I); return g;
}
const NOISE = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}`;
/* a9: light, heat (0 cold blue light, 1 molten gold), how much of it is gone, a number of its own */
const VB = `attribute vec4 a9;attribute vec3 e9;varying vec4 A;varying vec3 W,D;varying float n9;uniform float big;void main(){A=a9;D=e9;vec4 w=instanceMatrix*vec4(position,1.);W=w.xyz;n9=(1.-big)*smoothstep(3.7,2.5,distance(instanceMatrix[3].xyz,cameraPosition));if(n9>.99)w.xyz=instanceMatrix[3].xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FB = `varying vec4 A;varying vec3 W,D;varying float n9;uniform float t,nt,big;uniform vec3 lu,ls,sv;${NOISE}
vec3 rp(float h){return mix(mix(vec3(.045,.003,.001),vec3(.85,.085,.005),smoothstep(0.,.45,h)),mix(vec3(1.30,.36,.022),vec3(1.9,1.25,.42),smoothstep(.75,1.3,h)),smoothstep(.36,.88,h));}
void main(){float u=D.x,v=D.y,P=D.z,sd=A.w*61.,e=abs(u),n0=ns(vec2(u*2.6+sd,v*mix(17.,46.,big)+sd))*.62+ns(vec2(u*7.-sd,v*mix(41.,130.,big)))*.38;
if(big>.5)n0=mix(n0,clamp((v+.75)/1.75,0.,1.),.58); /* the great one falls apart from the grip down to the point */
float go=A.z*1.24-.12;if(A.z>.001&&n0<go)discard;if(n9>.01&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<n9*1.02)discard; /* close to the lens it thins out like every other body: that is not the end of a blade */
vec3 n=normalize(cross(dFdx(W),dFdy(W))),E9=normalize(cameraPosition-W);if(dot(n,E9)<0.)n=-n;
if(big>.5&&P<.5){vec3 dx=dFdx(W),dy=dFdy(W),r1=cross(dy,n),r2=cross(n,dx),g9=(dFdx(u)*r1+dFdy(u)*r2)*sign(dot(dx,r1));n=normalize(n+normalize(g9+1e-6)*sign(u)*.42*smoothstep(0.,.07,e));} /* a ridge down its middle: one half in the light, one in the shade */
float dl=max(dot(n,sv),0.),fr=pow(1.-abs(dot(n,E9)),3.),sp=pow(max(dot(n,normalize(sv+E9)),0.),38.);
/* the steel is folded: thin bright lines run down the blade and swing round its middle */
float f9=mix(1.,2.1,big),y=v*mix(15.,34.,big),q=u*3.1*f9+sin(y+sd)*.9+(ns(vec2(u*3.*f9,y*.7+sd))-.5)*2.6,fw=fwidth(D.x),dt=1.-smoothstep(.10,.42,fw),ra=abs(sin(q*1.7)),pm=mix(.30,smoothstep(.62,.98,ra),dt);
vec3 st=P<.5?mix(mix(vec3(.040,.044,.050),vec3(.118,.124,.132),pm*.8),mix(vec3(.026,.026,.028),vec3(.066,.067,.072),pm*.7),big):P<1.5?vec3(.62,.40,.13):vec3(.085,.036,.017)*(.6+.8*ns(vec2(u*3.,v*30.)));
vec3 c=st*(ls+(lu-ls)*dl*1.25+ls*.25)+lu*sp*(P<.5?.55:.35)*(.35+.65*pm);
/* its light: the edges first, then the lines in the steel. Hot: the same lines melt, the metal round them glows */
float ht=clamp(A.y*(1.+.9*big)-big*.9*(1.-clamp(v,0.,1.)),0.,1.),bl=P<.5?1.:.42,ed=mix(.22,smoothstep(mix(.74,.80,big),1.,e),dt)*bl,run=.62+.38*sin(v*mix(9.,22.,big)-t*mix(7.,11.,big)+sd+u*2.);
float m9=ns(vec2(u*2.2*f9+sd,v*mix(7.,13.,big)-t*mix(.8,1.7,big)));
vec3 cold=big>.5?vec3(.78,.052,.006)*(smoothstep(.15,1.,v)*(smoothstep(.92,.995,ra)*(.25+m9)+.6*ed*m9)+.02):vec3(.018,.30,.62)*(ed*1.9+pm*.42*bl*run+fr*.5*dt+.03+mix(.85,.30,dt)*bl*smoothstep(.35,1.,v)*mix(1.,.6,dt))+vec3(.55,.93,1.)*ed*ed*mix(.95,.62,dt);
/* molten: the tip is hottest. In the great one light runs only in its edges, down its middle and in a few thin lines, the rest is dark iron that glows from inside */
float h9=mix(.34+.55*m9+.40*ed+.30*v,-.06+.62*v*v+.62*smoothstep(.955,.999,ra)*(.4+m9)+1.0*ed+.75*smoothstep(.17,.02,e)*bl*(.55+.7*m9)+(m9-.5)*.42+.22*(1.-bl),big);
vec3 warm=rp(h9);
vec3 L=mix(cold,warm,ht)*A.x;float rim=A.z>.001?smoothstep(.10,.0,n0-go):0.;L+=mix(mix(vec3(.35,1.1,1.3),vec3(1.9,.55,.06),big),vec3(1.8,.75,.16),ht)*rim*1.5;
float l=max(L.r,max(L.g,L.b));c*=mix(1.,.10,ht*min(1.,A.x));gl_FragColor=vec4(c+L*mix(1.,.86,nt),1.+.333*l);}`;

/* ---- the tail of light behind a fast blade: a bent ribbon through three points, always turned to you ---- */
const VT = `attribute vec4 p0,p1,p2;uniform float px;varying vec4 v9;void main(){float s=position.y;vec3 a=mix(p0.xyz,p1.xyz,s),b=mix(p1.xyz,p2.xyz,s),q=mix(a,b,s),w=mat3(viewMatrix)*(a-b);vec4 m=viewMatrix*vec4(q,1.);float z=max(-m.z,.1),lw=z/px*.85,W=p0.w*(1.-.8*s);vec2 d=w.xy+m.xy*w.z/z;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);
float k=min(1.,W/lw);m.xy+=vec2(d.y,-d.x)*position.x*max(W,lw);gl_Position=projectionMatrix*m;v9=vec4(position.x,s,p1.w*mix(.35,1.,k)*smoothstep(.6,1.8,z),p2.w);}`;
const FT = `varying vec4 v9;uniform float nt;void main(){float g=max(0.,1.-abs(v9.x)),f=1.-v9.y;f*=f;vec3 L=(mix(vec3(.045,.38,.62),vec3(1.05,.27,.028),v9.w)*g*g*1.15+mix(vec3(.55,.95,1.),vec3(1.5,.95,.35),v9.w)*pow(g,7.)*.75*f)*f*v9.z;float l=max(L.r,max(L.g,L.b));if(l<.004)discard;gl_FragColor=vec4(L,min(.9,l*mix(.34,.60,nt)));}`;

/* ---- the red circles. iA: where, how wide, how full. iB: how strong, great one, number of its own, the flash when it lands. position.y: 0 to 1 from the middle to the rim, from there to 2 up a low curtain of light, so that you can read them in tall grass and across a slope ---- */
const VZ = `attribute vec4 iA,iB;varying vec4 v9;flat varying vec4 b9,a9;uniform sampler2D hT;uniform vec4 pond;uniform float sea;float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${GN})),0).r;}
/* the height of the very triangle that is drawn there, and more air under it where the ground is steep: a rounded height would cut through the ground */
float gy(vec2 w){vec2 q=(w/${SIZE}.+.5)*${GN}.;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float b=hx(i+ivec2(0,1)),d=hx(i+ivec2(1,0)),o=f.x+f.y<1.?hx(i):hx(i+1);vec2 g=f.x+f.y<1.?vec2(d-o,b-o):vec2(b-o,d-o);float h=o+dot(g,f.x+f.y<1.?f:1.-f)+.05+.15*min(length(g),1.6);return max(h,.06+max(sea,distance(w,pond.xy)<pond.w?pond.z:-99.));}
void main(){a9=iA;b9=iB;float a=position.x*6.28318,q=min(position.y,1.),up=position.y-q;vec2 w=vec2(cos(a),sin(a))*q;vec2 P=iA.xy+w*iA.z;vec4 m=viewMatrix*vec4(P.x,gy(P)+up*mix(.80,1.25,iB.y),P.y,1.);v9=vec4(w,position.y,position.x);m.z+=.10+.004*length(m.xyz);gl_Position=projectionMatrix*m;}`;
const FZ = `varying vec4 v9;flat varying vec4 b9,a9;uniform float t,nt;void main(){float up=v9.z-1.;if(up>0.){ /* the curtain: brightest at the ground, thin threads climb in it, stronger the nearer the blades are */
float x9=v9.w*6.28318,th=.72+.28*sin(x9*37.+t*1.7+b9.z*40.)*sin(x9*23.-t*2.3),u9=1.-up,c9=(u9*u9*.34+pow(u9,9.)*.40)*th*mix(.62,1.,a9.w)*b9.x;if(c9<.004)discard;gl_FragColor=vec4(vec3(1.,.040,.014)*c9*mix(1.05,.95,nt),min(1.,c9*mix(.55,.66,nt)));return;}
float r=length(v9.xy),R=a9.z,k=a9.w,m=R*(1.-r),an=atan(v9.y,v9.x),w=mix(.075,.13,b9.y);
float rim=smoothstep(0.,.02,m)*smoothstep(w+.05,w-.02,m),halo=smoothstep(.75,.0,m)*.34,fl=smoothstep(k+.004,k-.02,r),front=smoothstep(.055,.0,abs(r-k))*step(.03,k);
/* fine ticks inside the rim turn slowly. On the great one arrows run outwards: get out */
float no=smoothstep(.17,.11,abs(fract(an/6.28318*28.+t*.45+b9.z)-.5))*smoothstep(w+.24,w+.21,m)*smoothstep(w+.05,w+.08,m)*(1.-b9.y);
float s=abs(fract(an/6.28318*14.)-.5)*2.,ar=fract((r*R-s*.42)/1.25-t*1.15),ch=smoothstep(.30,.24,ar)*smoothstep(.0,.05,ar)*smoothstep(.92,.80,s)*smoothstep(.16,.30,r)*step(w+.05,m)*b9.y;
float g=(rim*1.25+halo*(1.-nt)+.075*(1.-nt)+fl*(.12+.17*r)*(1.+.4*nt)+front*.55+no*.9+ch*.55)*b9.x*step(0.,m);vec3 L=mix(vec3(1.,.030,.012),vec3(1.,.10,.02),front)*g*mix(.95,1.15,nt)+vec3(.35,.95,1.1)*b9.w*smoothstep(1.,.2,r);
float l=max(L.r,max(L.g,L.b));if(l<.004)discard;gl_FragColor=vec4(L,min(1.,mix(g*.62,1.-exp(-22.*g),nt)+b9.w*.3));}` /* at night it hides what is under it, or the green of poison turns it yellow */;

/* ---- the pool ---- */
const N = 320, NZ = 12, OFF = 0, GROW = 1, RISE = 2, RING = 3, DIVE = 4, STUCK = 5, MELT = 6, DUST = 7, FLOOR = 8, FAN = 9, NF = 15, P = Array.from({ length: N }, (_, i) => ({ i, s: OFF, sd: (i * .61803) % 1, t: 0, d: 1, x: 0, y: 0, z: 0, X: 0, Y: 1, Z: 0, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, a: new Float32Array(12), k: 1, g: 0, h: 0, o: 0, ro: 0, an: 0, r: 0, w: 0, tl: 1, c: null }));
const Z9 = Array.from({ length: NZ }, () => ({ on: 0, x: 0, z: 0, r: 1, t: 0, T: 1, big: 0, out: 0, fl: 0, hit: 0, s: 0 }));
let cap = N, mb, mt, mz, mg, live = 0, zoom = 0; const uni = { t: { value: 0 }, nt: { value: 0 }, lu: DS.LI, ls: DS.LS, sv: U.sun, px: { value: 700 }, hT: { value: null }, pond: { value: new T.Vector4(0, 0, -99, 0) }, sea: { value: 0 } };
const great = { on: 0, x: 0, y: 0, z: 0, X: 0, Y: -1, Z: 0, k: 6.2, g: 0, h: 1, o: 1, t: 0, sd: .37 };
const ins = (g, l, n) => { const q = new T.InstancedBufferGeometry(); q.setIndex(g.index); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); for (const k of l) q.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)); q.instanceCount = 1; return q; };
const grid = (nx, ny, f) => { const p = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(...f(i / nx, j / ny), 0); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; };
export function make(e, hT) {
  if (mb) return; E = e; uni.hT.value = hT; const steel = b => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...uni, big: { value: b } }, vertexShader: VB, fragmentShader: FB }), light = (v, f) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, uniforms: uni, vertexShader: v, fragmentShader: f });
  const blades = (g, m, n) => { const q = new T.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(T.DynamicDrawUsage); g.setAttribute('a9', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)); return q; };
  mb = blades(forge(5, 13, 4, 1.25, 1, .52), steel(0), N); mg = blades(forge(7, 63, 10, 1.75, .85, .66), steel(1), 1); mt = new T.Mesh(ins(grid(1, 7, (x, y) => [x * 2 - 1, y]), ['p0', 'p1', 'p2'], N), light(VT, FT)); mz = new T.Mesh(ins(grid(56, 11, (x, y) => [x, y * 11 < 8.1 ? y * 1.375 : (y * 11 - 5) / 3]), ['iA', 'iB'], NZ), light(VZ, FZ)); mt.renderOrder = 4; mz.renderOrder = 2.95; /* over the mist of a poison cloud */
  for (const m of parts()) { m.frustumCulled = false; m.visible = false; E.scene.add(m); }
}
export const parts = () => [mb, mg, mt, mz]; // one of everything, for warm.js

/* ---- how each blade moves ---- */
const bez = (a, u, k) => { const v = 1 - u; return v * v * v * a[k] + 3 * v * v * u * a[k + 3] + 3 * v * u * u * a[k + 6] + u * u * u * a[k + 9]; }, der = (a, u, k) => { const v = 1 - u; return v * v * (a[k + 3] - a[k]) + 2 * v * u * (a[k + 6] - a[k + 3]) + u * u * (a[k + 9] - a[k + 6]); };
const aim = (q, x, y, z) => { const l = hyp(x, y, z); if (l > 1e-5) { q.X = x / l; q.Y = y / l; q.Z = z / l; } }, path = (q, a, b, c, d) => { q.a.set([...a, ...b, ...c, ...d]); }, along = (q, u) => { const a = q.a; q.x = bez(a, u, 0); q.y = bez(a, u, 1); q.z = bez(a, u, 2); aim(q, der(a, u, 0), der(a, u, 1), der(a, u, 2)); };
const RW = 1.5, HI = 8.4, WIDE = 6.5; // the ring: how fast it turns, how high and how wide
/* where a place in the ring is, and which way it goes. It leans towards you, so that you see it as a ring and not as a line */
const slot = (q, an, o) => { const r = R || last, c = cos(an), s = sin(an), y = q.w + (c * r.lx + s * r.lz) * q.r * q.tl; o[0] = r.x + c * q.r; o[1] = r.y + HI + y; o[2] = r.z + s * q.r; o[3] = -s; o[4] = (-s * r.lx + c * r.lz) * q.tl; o[5] = c; return o; }, s6 = new Float32Array(6); let last = { x: 0, y: 0, z: 0, lx: 0, lz: 0 };
function move(q, dt) {
  const was = q.t; q.t += dt; if (q.t < 0) return;
  if (q.s === GROW) { const u = q.t / .30, y = u < 1 ? mix(-.72, .44, 1 - (1 - u) ** 2.4) : .30 + .14 * exp(-(u - 1) * 5) * cos((u - 1) * 7); q.x = q.a[0] + q.X * y * q.k; q.y = q.a[1] + q.Y * y * q.k; q.z = q.a[2] + q.Z * y * q.k; q.g = 1.0 + 1.5 * exp(-u * 1.1) + .16 * sin(q.t * 5 + q.sd * 40); if (was < .02 && q.t >= .02) { if (q.i % 3 === 0) DS.puff(q.a[0], q.a[2], 1, { size: .55, v: .7, s: .3 }); if (q.i % 7 === 0) fx.spark(q.a[0], q.a[1] + .1, q.a[2], TEAL, { v: 1.4, up: 2.6, g: 6, size: .12, life: .5, k: 3 }); } }
  else if (q.s === RISE) { const u = min(1, q.t / q.d), e = u * u * (1.7 - .7 * u); along(q, e); q.ro += dt * 5; q.g = 1.5 + .6 * sin(PI * u); if (u >= 1) { q.s = RING; q.t = 0; } }
  else if (q.s === RING) { q.an += q.sp * dt; const o = slot(q, q.an, s6); q.x = o[0]; q.y = o[1]; q.z = o[2]; q.ro = 1.25 * sin(q.t * 2.3 + q.sd * 60); aim(q, o[3] * .9 + .16 * sin(q.t * 3 + q.sd * 50), o[4] + .13 * sin(q.t * 4.1 + q.sd * 90), o[5] * .9 + .16 * cos(q.t * 2.6 + q.sd * 70)); q.g = 1.7; if (q.c && (q.L -= dt) <= 0) go(q); }
  else if (q.s === DIVE) { const u = min(1, q.t / q.d); along(q, u * (.42 + .58 * u)); q.ro += dt * 9; q.g = 1.7 + .6 * u; if (u >= 1) hits(q); }
  else if (q.s === STUCK) { const w = .10 * exp(-q.t * 7) * sin(q.t * 58); aim(q, q.a[0] + w, q.a[1], q.a[2] - w); q.g = .34 + 1.7 * exp(-q.t * 3.2); }
  else if (q.s === MELT) { const u = min(1, q.t / q.d), e = u * u * (3 - 2 * u); along(q, e); q.h = smooth(.10, .62, u); q.g = 1.4 + .9 * u; if (u >= 1) q.s = OFF; }
  else if (q.s === FLOOR) { const r = R; if (!r || r.free || r.hop) { crumble(q, .5); return; } /* he jumps off: the blades under him fall apart */ const a = q.an + r.t * .5, k = smooth(0, .5, q.t); q.x = r.b.x + cos(a) * .42 * k; q.z = r.b.z + sin(a) * .42 * k; q.y = top(r.b) - .05 - .03 * (q.i % 2); aim(q, cos(a), -.08, sin(a)); q.g = 1.5; }
  else if (q.s === FAN) { /* they open behind his back like a peacock's tail and flare up with every order */
    const r = R; if (!r || r.free) { crumble(q, .5); return; } const b = r.b, u = q.an, fl = r.flare || 0, e = smooth(0, .75, q.t), y = b.yaw, sy = sin(y), cy = cos(y), a = u * mix(1.2, 1.95 + .16 * fl, e) + .035 * sin(r.t * 2.1 + u * 3), sa = sin(a), ca = cos(a), d = (.80 + .30 * (1 - u * u) + .05 * sin(r.t * 1.7 + abs(u) * 4) + .42 * fl) * mix(.4, 1, e), X = cy * sa - sy * .20, Y = ca, Z = -sy * sa - cy * .20;
    q.x = mix(q.a[0], b.x - sy * .34 + X * d, e); q.y = mix(q.a[1], top(b) + 1.06 + Y * d, e) + 1.2 * sin(PI * e); q.z = mix(q.a[2], b.z - cy * .34 + Z * d, e); aim(q, X * e, mix(1, Y, e), Z * e); q.ro = 0; q.g = 1.35 + 1.5 * fl + .2 * sin(r.t * 3 - abs(u) * 5); }
  else if (q.s === DUST) { const u = q.t / q.d; q.o = min(1, u); q.g = max(.1, q.g - dt * 1.2); q.y -= dt * .35 * u; if (rnd() < dt * 7) fx.spark(q.x, q.y, q.z, q.h > .5 ? GOLD : TEAL, { v: .5, up: 1.2, size: .11, life: .7, k: 2.6 }); if (u >= 1) q.s = OFF; }
}
const crumble = (q, d = .8) => { if (q.s === OFF || q.s === DUST) return; q.s = DUST; q.t = -rnd(.35); q.d = d * rnd(.7, 1.3); q.o = 0; q.c = null; };
/* out of the ring, down to its place in the circle */
function go(q) {
  const c = q.c, k = q.k, r = max(.1, c.T - c.t + q.late), o = slot(q, q.an, s6), sp = q.sp * q.r, tx = q.tx, tz = q.tz, ty = height(tx, tz); q.d = r; let bx = q.x - tx, bz = q.z - tz; const l = hyp(bx, bz) || 1; bx /= l; bz /= l; const dx = -bx * .42, dz = -bz * .42, dn = hyp(dx, 1, dz), ux = dx / dn, uy = -1 / dn, uz = dz / dn, X = tx - ux * .34 * k, Y = ty - uy * .34 * k, Z = tz - uz * .34 * k, f = min(6.5, 2.2 + l * .28);
  path(q, [q.x, q.y, q.z], [q.x + o[3] * sp * r * .42, q.y + .3, q.z + o[5] * sp * r * .42], [X - ux * f, Y - uy * f, Z - uz * f], [X, Y, Z]); q.s = DIVE; q.t = 0; q.c = c;
}
function hits(q) { q.a.set([q.X, q.Y, q.Z]); q.s = STUCK; q.t = 0; q.c = null; const y = height(q.x, q.z); if (q.i % 2 === 0) DS.puff(q.x, q.z, 1, { size: .7, v: 1.1, s: .4 }); for (let i = 0; i < 2; i++) fx.spark(q.x, y + .08, q.z, TEAL, { v: 2.2, up: 2.4, g: 9, size: .10, life: .4, k: 3 }); }

/* ---- the red circles and what comes down in them ---- */
const RED = () => 1.7 + .55 * me.size, share = n => max(5, Math.round(n * (cap < N ? .62 : 1)));
function circle(x, z, r, T9, n, o = {}) {
  let c = Z9.find(q => !q.on) || Z9.reduce((a, b) => (a.t > b.t ? a : b)); Object.assign(c, { on: 1, x, z, r, t: 0, T: T9, big: 0, out: 0, fl: 0, hit: 0, s: rnd(), v: 1 }, o); G.scar?.(x, z, r * 1.12, 'flat', c.s * 6, 1, T9 * 1.6 + 2); /* the grass in it lies down, or it would hide the sign */ if (!n) return c; n = share(n);
  /* the blades that pass the place nearest to it at the right moment leave the ring there, one behind the other */
  const A0 = atan2(z - R.z, x - R.x) - 1.15, D = clamp(.40 + hyp(x - R.x, z - R.z) * .010, .42, .62), at = T9 - D, l = []; for (const q of P) if (q.s === RING && !q.c) { let w = (A0 - q.an) % TAU; if (w < 0) w += TAU; w /= q.sp; l.push([abs(w - at + .10), w, q]); }
  l.sort((a, b) => a[0] - b[0]); n = min(n, l.length); for (let i = 0; i < n; i++) { const [, w, q] = l[i], a = i * 2.39996 + c.s * 6, e = r * .90 * sqrt((i + .35) / n); q.c = c; q.L = clamp(w, max(.02, at - .24), at); q.late = rnd(-.03, .12); q.tx = x + cos(a) * e + rnd(-.12, .12); q.tz = z + sin(a) * e + rnd(-.12, .12); } return c;
}
const lead = t => { const v = min(me.speed || 0, 9) * t; let x = me.pos.x + sin(me.yaw) * v, z = me.pos.z + cos(me.yaw) * v; return [x, z]; };
const WAVE = {
  one(r) { const [x, z] = lead(.30); circle(x, z, r * 1.12, 1.05, 18); return 1.15; },
  fork(r) { const [x, z] = lead(.25), a = atan2(x - R.x, z - R.z) + PI / 2; for (const s of [0, 1, -1]) circle(x + sin(a) * s * 2.1 * r, z + cos(a) * s * 2.1 * r, r, 1.05, 13); return 1.25; },
  line(r) { const [x, z] = lead(.20), a = atan2(x - R.x, z - R.z), d = hyp(x - R.x, z - R.z); for (let i = 0; i < 5; i++) { const e = max(2.6, d - 2.3 * r) + i * 1.35 * r; circle(R.x + sin(a) * e, R.z + cos(a) * e, r * .92, .95 + .12 * i, 11, { v: .7 }); } return 1.45; },
  chase(r) { for (let i = 0; i < 6; i++) R.late.push([R.t + i * .30, () => { const [x, z] = lead(.12); circle(x, z, r * .86, .80, 10, { v: .65 }); }]); return 2.45; },
  ring(r) { const x = me.pos.x, z = me.pos.z; let g = 0, best = -9; for (let i = 0; i < 7; i++) { let s = rnd(.4); for (const e of [2.4, 3.6, 5]) for (const w of [-.3, 0, .3]) { const a = (i + .5) / 7 * TAU + w; s += K.fine(x + sin(a) * e * r, z + cos(a) * e * r, .4) ? 1 : -.4; } if (s > best) { best = s; g = i; } } for (let i = 0; i < 7; i++) if (i !== g && i !== (g + 1) % 7) { const a = i / 7 * TAU; circle(x + sin(a) * 2.5 * r, z + cos(a) * 2.5 * r, r * 1.10, .98, 11, { v: .7 }); } circle(x, z, r * 1.45, 1.85, 14); return 2.35; }
};
const WAVES = [['one', 'line'], ['one', 'chase', 'line'], ['one', 'fork', 'chase', 'ring'], ['one', 'line', 'fork', 'chase', 'ring']];
const inside = (c, more = 0) => hyp(me.pos.x - c.x, me.pos.z - c.z) < c.r + .15 * me.size + more, loud = c => clamp(1.2 - hyp(me.pos.x - c.x, me.pos.z - c.z) / 26);
function lands(c) { // the circle is full
  const b = R?.b, v = loud(c) * c.v, y = height(c.x, c.z); c.hit = 1; c.fl = 1; fx.flash(c.x, y + 2.6, c.z, [.14, .52, 1.5], 30 * c.v, .22); /* bluer than the blades: dry grass is yellow and would turn it green */ fx.boom(c.x, c.z, c.r * .8, TEAL, { dry: 1 }); G.puff(c.x, c.z, 9 * c.v | 0, { size: 1.15, v: 1.5, out: c.r * .5 }); G.scar?.(c.x, c.z, c.r * .72, 'crack', c.s * 6, .62); SL.sparks(V(c.x, y + .2, c.z), 12 * c.v | 0, TEAL); G.shake(.30 * v); A.slam(.55 * v); A.hiss(.34 * v, .12, 3600, 1.4, 1500); A.gong([5 + (c.s * 4 | 0)], .07 * v);
  if (!b || R.free) return; for (const o of G.beasts) if (o !== b && !o.dead && o.state !== 'gone' && !o.K.boss && o.kind !== 'king' && !o.vip && hyp(o.x - c.x, o.z - c.z) < c.r + .3 * o.K.r) o.hurt?.(o.max * .30 + 6, { by: 'other', quiet: 1 });
  if (inside(c) && !me.leap && !me.held && K.hit(b, R.t - (R.was ?? -9) < 1.5 ? .034 : .075, 5)) R.was = R.t; // whoever is slow pays for the first one, the next ones of the same wave cost half
}
function circles(dt) { for (const c of Z9) if (c.on) { c.t += dt; c.fl = max(0, c.fl - dt * 7); if (c.t >= c.T && !c.hit && !c.big && !c.out) lands(c); if (c.t >= c.T || c.out) c.out += dt; if (c.out > .30) c.on = 0; } }

/* ---- the first time in a save it is a film: beside his blade while the others grow, then under the ring as it closes. You stand still, the script runs on ---- */
const at = (x, z, a, f, s = 0) => [x + sin(a) * f + cos(a) * s, z + cos(a) * f - sin(a) * s], P9 = ([x, z], h) => V(x, max(0, height(x, z)) + h, z), CLOSE = 3.36;
const SHOTS = [
  { t: 0, cam: (r, u) => { const e = smooth(.1, 1.5, u); return { p: P9(at(r.x, r.z, r.to, mix(2.7, 3.3, e), mix(1.5, 1.0, e) * r.sd), mix(.34, .52, e)), look: V(r.b.x, mix(r.y + 1.1, top(r.b) + .9, .35), r.b.z), fov: 50, k: 6, aim: V(r.x, r.y + .8, r.z), r: 1.6 }; } },
  { t: 2.02, cam: (r, u) => { const e = smooth(0, 1.3, u); return { p: P9(at(r.x, r.z, r.to, mix(-4.2, -5.0, e), .9 * r.sd), .55), look: V(r.x, r.y + mix(2.2, 5.6, e), r.z), fov: mix(58, 68, e), k: 5, aim: V(r.x, r.y + 2.5, r.z), r: 2 }; } }];
const open9 = q => clear(q[0], q[1], .35) && height(...q) > .3;
function reel() {
  const r = R, b = r.b; r.new = 0; r.to = atan2(me.pos.x - r.x, me.pos.z - r.z); r.sd = open9(at(r.x, r.z, r.to, 3, 1.3)) || !open9(at(r.x, r.z, r.to, 3, -1.3)) ? 1 : -1; if (!open9(at(r.x, r.z, r.to, -4.6, .9 * r.sd)) || !G.reel?.(b, 4.6, 'Keris Rain', 'Stay out of the red')) return 0;
  r.film = { lock: [me.pos.x, me.pos.z], n: E.fx.night || 0, over: 0 }; r.next = FIRST + .45; ((G.saved.d.films ||= {})).rain = 1; G.saved.save?.();
  b.reel = { rain: 1, film: () => { const s = SHOTS[r.t < SHOTS[1].t ? 0 : 1], f = s.cam(r, r.t - (s.t || LEAP * .7)); f.s = s; f.end = r.t >= CLOSE || r.film?.over || R !== r; return f; }, skip: (c, k = 'Space') => { if (r.t < 1.7 || r.t < 2.6 && /^(Space|Key[^P]|Arrow|Shift|Control|Digit|Tab)/.test(k)) return false; if (r.film) r.film.over = 1; return true; }, end: () => { b.reel = null; if (r.film) r.film.over = 2; } }; return 1;
}
function filming(r) { const q = r.film; if (q.over < 2) { me.stun = max(me.stun || 0, .12); me.vx = me.vz = 0; [me.pos.x, me.pos.z] = q.lock; E.fx.night = max(q.n, E.fx.veil || 0); } else if (!G.filming()) { me.inv = min(me.inv, .25); r.film = 0; } } // the safety that every film leaves behind would last until after the first blades

/* ---- the script ---- */
const LEAP = .80, CALL = 2.15, FIRST = 3.35, DROP = 1.95, REST = .42, OFF9 = .62;
const top = b => height(b.x, b.z) + (b.air || 0), face = (b, dt, k = 5) => { b.yaw += clamp(turn(b.yaw, atan2(me.pos.x - b.x, me.pos.z - b.z)), -k * dt, k * dt); }, play = (J, k, t = 0) => { J.k = k; J.kt = t; };
/* how many trees stand round a place or between you and it: he floats, and their leaves would hide him */
function leaves(x, z) { const px = me.pos.x, pz = me.pos.z, dx = x - px, dz = z - pz, L2 = dx * dx + dz * dz, seen = new Set(); let n = 0; for (const u of [.35, .7, 1, 1.35]) for (const s of near(px + dx * u, pz + dz * u)) if (s.kind === 'tree' && !seen.has(s)) { seen.add(s); const k = clamp(((s.x - px) * dx + (s.z - pz) * dz) / L2, 0, 1.25), d = hyp(s.x - px - dx * k, s.z - pz - dz * k); if (d < 3.4) n += k > .9 ? .5 : 1; } return n; }
/* open ground 9 to 13 m from you, near him and where you look */
function place(b) { let best = null, v = 9; const to = atan2(b.x - me.pos.x, b.z - me.pos.z); for (let i = 0; i < 70; i++) { const a = to + rnd(-1.7, 1.7) * (.35 + i / 70), r = rnd(9, 13), x = me.pos.x + sin(a) * r, z = me.pos.z + cos(a) * r; if (!K.fine(x, z, 1.0) || abs(height(x, z) - me.pos.y) > 4) continue; const s = hyp(x - b.x, z - b.z) * .10 + abs(turn(G.view.yaw, a)) * .8 + (K.sees(x, z) ? 0 : 2.2) + min(2, .55 * leaves(x, z)); if (s < v) { v = s; best = [x, z]; } } return best; }
export function start(b, J) {
  if (R || !mb || G.filming?.() || !G.playing()) return 0; const p = place(b); if (!p) return 0; wipe(); cap = E.high ? N : 180; const a = atan2(me.pos.z - p[1], me.pos.x - p[0]);
  R = last = { b, t: 0, x: p[0], z: p[1], y: height(...p), x0: b.x, z0: b.z, y0: top(b), W: WAVES[J.k9] || WAVES[0], i: 0, next: FIRST, late: [], one: null, free: 0, up: 3.5 + .55 * me.size, flare: 0, lx: .27 * cos(a), lz: .27 * sin(a), film: 0, new: !G.saved.d.films?.rain && G.reel };
  K.stop(b, J); K.thin(b, 1); J.mode = 'rain'; J.mt = 0; J.fight = 1; J.free = 1; J.lift = 0; J.rain = 1; J.vx = J.vz = J.vy = 0; b.burnT = 0; b.venom = 0; b.state = 'aim'; b.t = .3; play(J, 'jump', .08); A.whoosh(); A.voice(210, 340, .35, .14, 1500, { rough: 16, depth: .3 }); G.puff(b.x, b.z, 12, { size: 1.2 }); return 1;
}
/* clusters, dense near him, thin at the edge. They lean away from each other */
function plant() {
  let i = 0; const r = R; const most = cap - 6 - NF; for (let g = 0; g < 400 && i < most; g++) { const a = rnd(TAU), e = 2.1 + 13.2 * rnd() ** .72, x = r.x + sin(a) * e, z = r.z + cos(a) * e, n = 2 + (rnd(5) | 0), S = me.size; if (hyp(x - me.pos.x, z - me.pos.z) < 1.0 + .8 * S || wet(x, z) > .3 || !clear(x, z, .25)) continue; for (let j = 0; j < n && i < most; j++, i++) { const q = P[i], w = rnd(TAU), l = j ? rnd(.14, .46) : 0, X = x + sin(w) * l, Z = z + cos(w) * l, tilt = j ? rnd(.10, .34) : rnd(.08); Object.assign(q, { s: GROW, t: -(e / 14 + rnd(.05)), k: (j ? rnd(.72, 1.02) : rnd(1.05, 1.42)), h: 0, o: 0, g: 0, c: null, ro: rnd(-.6, .6), e }); aim(q, sin(w) * tilt, 1, cos(w) * tilt); q.a[0] = X; q.a[1] = height(X, Z); q.a[2] = Z; q.x = X; q.y = q.a[1] - 2; q.z = Z; q.ax = q.bx = X; q.ay = q.by = q.y; q.az = q.bz = Z; } }
  R.n = i;
}
function rise() { // everything leaves the ground, the nearest first
  const r = R; for (const q of P) if (q.s === GROW) { const T9 = .78 + rnd(.22), d = q.e / 24 + rnd(.10); q.tl = q.i % 5 < 3 ? 1 : -1.55; q.r = (q.tl > 0 ? WIDE : WIDE * .74) + (rnd() + rnd() - 1) * (q.tl > 0 ? 1.0 : .7); q.w = (rnd() + rnd() - 1) * .5; q.sp = RW * rnd(.90, 1.12) * (q.tl > 0 ? 1 : 1.18); const a = atan2(q.z - r.z, q.x - r.x) + rnd(.5, 1.2); q.an = a + q.sp * (d + T9); const o = slot(q, q.an, s6), f = 3.4; path(q, [q.x, q.y, q.z], [q.x + q.X * 1.5, q.y + 4.2, q.z + q.Z * 1.5], [o[0] - o[3] * f, o[1] - 1.1 - o[4] * f, o[2] - o[5] * f], [o[0], o[1], o[2]]); q.s = RISE; q.t = -d; q.d = T9; }
  for (let i = 0; i < 6; i++) { const q = P[cap - 1 - i]; Object.assign(q, { s: FLOOR, t: 0, k: .95, h: 0, o: 0, g: 1.5, an: i / 6 * TAU, ro: 1.4, c: null }); q.x = r.b.x; q.z = r.b.z; q.y = r.y; q.ax = q.bx = q.x; q.ay = q.by = q.y; q.az = q.bz = q.z; }
  for (let i = 0; i < NF; i++) { const q = P[cap - 7 - i], u = i / (NF - 1) * 2 - 1, a = r.b.yaw + PI + u * 1.6, l = rnd(1.6, 2.6), X = r.x + sin(a) * l, Z = r.z + cos(a) * l; Object.assign(q, { s: FAN, t: -.10 - .30 * abs(u), k: mix(1.18, .86, abs(u)), h: 0, o: 0, g: 1.5, an: u, ro: 0, c: null }); q.x = q.a[0] = X; q.y = q.a[1] = height(X, Z) - .5; q.z = q.a[2] = Z; q.ax = q.bx = X; q.ay = q.by = q.y; q.az = q.bz = Z; }
}
/* they all fly into one: round it, up and down its length, from blue to gold */
function melt(o) { for (const q of P) if (q.s === RING || q.s === STUCK || q.s === DIVE || q.s === RISE || q.s === GROW || q.s === FAN) { const v = rnd(-.5, .62), a = rnd(TAU), y = o.y - v * great.k, s = atan2(q.z - o.z, q.x - o.x), D = rnd(.55, .85), w = s + rnd(1.0, 1.9), l = rnd(1.6, 3.0); path(q, [q.x, q.y, q.z], q.s === STUCK ? [q.x, q.y + 3.2, q.z] : [q.x + q.X * 2.6, q.y + q.Y * 2.6, q.z + q.Z * 2.6], [o.x + cos(w) * l, y + rnd(-.6, .6), o.z + sin(w) * l], [o.x + cos(a) * .12, y, o.z + sin(a) * .12]); q.t = -(q.s === STUCK ? rnd(.05, .34) : rnd(.40)); q.s = MELT; q.d = D; q.c = null; } }
function script(dt) {
  const r = R, b = r.b, J = b.jaka, c = r.t, t = r.t += dt, on = n => c < n && t >= n; if (r.film) filming(r); J.power = 1.5; b.roll = .3; b.state = 'aim'; b.t = .3; J.kt += dt; for (const q of r.late) if (q[1] && t >= q[0]) { q[1](); q[1] = null; }
  if (r.new && t > LEAP * .7) { reel(); }
  if (t < LEAP) { // over, and down with the point first
    const u = t / LEAP, y = mix(r.y0, r.y, u) + 4 * 2.9 * u * (1 - u); b.x = mix(r.x0, r.x, u); b.z = mix(r.z0, r.z, u); b.air = max(.05, y - height(b.x, b.z)); face(b, dt, 9); const f = clamp((u - .08) / .56); J.turn = f < 1 ? TAU * smooth(0, 1, f) : 0; if (u < .64) { if (J.k !== 'tuck' && u > .12) play(J, 'tuck'); } else if (J.k !== 'dive') play(J, 'dive', .56); return;
  }
  if (on(LEAP)) { J.turn = 0; b.x = r.x; b.z = r.z; b.air = 0; J.free = 0; play(J, 'land'); A.slam(); A.boom(.5); A.gong([0, 2, 4], .24); G.shake(.55); G.stop(.04); BE.ring(r.x, r.z, 8, { c1: TEAL, c2: [.8, 1, 1], k: .9 }); fx.boom(r.x, r.z, 2.2, TEAL, { dry: 1 }); G.puff(r.x, r.z, 22, { size: 1.6 }); G.scar?.(r.x, r.z, 1.6, 'crack', b.yaw, 1); plant(); A.surge(); if (!r.film) G.alarm('Keris Rain', 'Stay out of the red', 4, () => !!R && !R.free, () => b); }
  if (t < CALL) { J.kt = min(J.kt, .62); face(b, dt, 2); for (let i = 0; i < 4; i++) if (on(LEAP + .10 + i * .22)) A.hiss(.20 - .03 * i, .30, 900 + 260 * i, 1.6, 2600); return; }
  if (on(CALL)) { play(J, 'call'); J.lift = 1; rise(); A.whoosh(); A.charge(); A.gong([4, 5, 7, 9], .20); G.shake(.3); G.puff(r.x, r.z, 16, { size: 1.5, v: 2 }); }
  if (!r.one) { b.air = r.up * smooth(CALL, CALL + 1.0, t) + .07 * sin(t * 2.1); r.flare = max(0, (r.flare || 0) - dt * 1.5); face(b, dt, 4); if (J.k === 'order' && J.kt > .95) play(J, 'call', 1); if ((r.hum = (r.hum || 0) - dt) < 0 && t > CALL + .5) { r.hum = .42; A.hiss(.09, .55, 1500, 1.3, 760); } }
  if (t >= r.next && !r.one) { const far = hyp(me.pos.x - r.x, me.pos.z - r.z) > 36; if (r.i < r.W.length && !far) { play(J, 'order'); r.flare = 1; A.whoosh(); A.gong([9 - r.i], .16); r.next += WAVE[r.W[r.i++]](RED()); } else theOne(far); }
  if (r.one) ride(dt);
}
function theOne(far) {
  const r = R, [x, z] = far ? [r.x + sin(r.b.yaw) * 9, r.z + cos(r.b.yaw) * 9] : lead(.30), y = height(x, z), w = atan2(r.x - x, r.z - z), tip = .11, S = me.size, dn = hyp(sin(w) * tip, 1, cos(w) * tip); const o = r.one = { t: 0, x, z, g: y, w }; o.c = circle(x, z, 4.2 + .9 * S, DROP, 0, { big: 1 });
  Object.assign(great, { on: 1, X: -sin(w) * tip / dn, Y: -1 / dn, Z: -cos(w) * tip / dn, g: 1.5, h: 1, o: 1, t: 0 }); o.lo = y - great.Y * (.65 * great.k - 1.75); o.hi = y + .65 * great.k + 3.3; o.y = o.hi; hang(o, o.hi); melt({ x: great.x, y: great.y, z: great.z }); play(r.b.jaka, 'call', .3); A.rise(.9); A.gong([0, 0], .3); A.surge();
}
/* the great one with its point over the middle of the circle, y: how high its middle is */
const hang = (o, y) => { const l = y - o.g; great.y = y; great.x = o.x + great.X / great.Y * l; great.z = o.z + great.Z / great.Y * l; }, pommel = () => [great.x - great.X * .60 * great.k, great.y - great.Y * .60 * great.k, great.z - great.Z * .60 * great.k];
function ride(dt) {
  const r = R, o = r.one, b = r.b, J = b.jaka, c = o.t, t = o.t += dt, on = n => c < n && t >= n; great.o = 1 - smooth(.30, 1.12, t); great.g = 1.25 + .5 * smooth(.9, 1.3, t);
  if (t < DROP) { const up = .75 * smooth(1.18, 1.60, t), f = clamp((t - 1.62) / (DROP - 1.62)); hang(o, mix(o.hi + up, o.lo, f * f * f)); if (on(1.62)) { A.whoosh(); A.hiss(.5, .4, 500, .7, 3000); } if (rnd() < dt * 90) fx.spark(great.x + rnd(-.5, .5), great.y - rnd(-3.2, 4), great.z + rnd(-.5, .5), GOLD, { v: .8, up: -1.2, size: .16, life: .7, k: 3 }); }
  if (on(.60)) { o.p = [b.x, top(b), b.z]; play(J, 'tuck'); J.lift = 0; A.whoosh(); }
  if (t >= .60 && t < DROP + REST) { const q = pommel(), u = clamp((t - .60) / .60), e = u * u * (3 - 2 * u); b.x = mix(o.p[0], q[0], e); b.z = mix(o.p[2], q[2], e); b.air = max(.05, mix(o.p[1], q[1], e) + 4 * 1.7 * u * (1 - u) - height(b.x, b.z)); J.turn = u < 1 ? TAU * smooth(.1, .9, u) : 0; if (u >= 1 && J.k !== 'ride') { play(J, 'ride'); J.lift = 1; A.foot('rock', .6, 1, 1); } face(b, dt, u < 1 ? 3 : 6); }
  if (on(DROP)) strikes(o);
  if (on(DROP + REST)) { R.hop = 1; o.p = [b.x, top(b), b.z]; o.to = off(o); play(J, 'tuck'); J.lift = 0; A.whoosh(); }
  if (t >= DROP + REST) { const u = clamp((t - DROP - REST) / OFF9), [x, z] = o.to; b.x = mix(o.p[0], x, u); b.z = mix(o.p[2], z, u); b.air = max(0, mix(o.p[1], height(x, z), u * u) + 4 * .9 * u * (1 - u) - height(b.x, b.z)); J.turn = u < .8 ? TAU * smooth(0, .8, u) : 0; face(b, dt, 8); if (u >= 1) hand(b, J); }
}
/* down beside the crater, in reach, never on top of you */
const off = o => { let best = [o.x, o.z], v = 99; for (let i = 0; i < 40; i++) { const a = atan2(me.pos.x - o.x, me.pos.z - o.z) + rnd(-1.3, 1.3), e = rnd(2.6, 6.5), x = o.x + sin(a) * e, z = o.z + cos(a) * e, d = hyp(x - me.pos.x, z - me.pos.z), s = abs(d - 2.6 - me.size) + (K.fine(x, z, .5) ? 0 : 6); if (s < v) { v = s; best = [x, z]; } } return best; };
function strikes(o) {
  const b = R.b, c = o.c, y = o.g, r = c.r; c.hit = 1; c.out = .01; hang(o, o.lo); great.t = 0; E.fx.sat = document.body.classList.contains('steady') ? E.fx.sat : .10; BE.dome(o.x, o.z, r * .62, { c1: GOLD, c2: [1, .86, .42], ring: r * 1.9, cracks: r * 1.55, cool: 5.5, stones: 26, dust: 1, sparks: 1, lamp: 300, k: 1 }); fx.boom(o.x, o.z, r, GOLD, { dry: 1 }); G.puff(o.x, o.z, 34, { size: 2.2, v: 2.4, out: r * .4 }); G.scar?.(o.x, o.z, r * .95, 'crack', o.w, 1); G.smash?.(o.x, o.z, r * .8, 0, 0); SL.sparks(V(o.x, y + .5, o.z), 60, GOLD); A.slam(); A.boom(1); A.thunder(.5); A.gong([0, 2, 4, 7], .3); G.shake(1.5); G.stop(.10);
  for (const q of G.beasts) if (q !== b && !q.dead && q.state !== 'gone' && !q.K.boss && q.kind !== 'king' && !q.vip && hyp(q.x - o.x, q.z - o.z) < r + .3 * q.K.r) q.hurt?.(q.max * .6 + 12, { by: 'other' });
  if (inside(c) && !me.leap && !me.held) { if (me.inv > 0) G.damage(1, b, 0); /* a dash in the last moment counts */ else if (G.pure(.30 * mix(1, .6, b.jaka.soft || 0), b, 11)) b.jaka.touch = 0; }
}
/* he comes down with nothing left. From here on jaka.js has him again */
function hand(b, J) { R.free = 1; R.f = 0; b.air = 0; J.turn = 0; J.lift = 0; J.free = 0; J.vx = J.vz = J.vy = 0; K.thin(b, 0); b.roll = 0; J.mode = 'fight'; J.big = 15; J.st = 30; J.power = 0; J.tough = 3; b.state = 'fight'; K.start(b, J, 'drained'); G.puff(b.x, b.z, 12, { size: 1.1 }); A.fall(.3); }
function after(dt) { const r = R; r.f += dt; great.h = 1 - .92 * smooth(.1, 2.0, r.f); great.g = 1.6 * (1 - .6 * smooth(.3, 2.4, r.f)) + .1; great.o = max(great.o, clamp((r.f - 1.35) / 2.1)); /* it turns to dark steel from the grip down and falls apart the same way, while its foot still glows */ if (great.o > .02 && rnd() < dt * 130) { const y = mix(3.5, -3.2, great.o) + rnd(-.7, .7); fx.spark(great.x + rnd(-.4, .4), great.y + y, great.z + rnd(-.4, .4), GOLD, { v: .7, up: 1.6, size: .15, life: 1, k: 2.6 }); } if (great.o >= 1) { great.on = 0; R = null; } }
/* cut off: he left, he fell, or you did. Everything crumbles and nothing more comes down */
function stop() { const b = R.b, J = b.jaka; if (J.mode === 'rain' && !b.dead && b.state !== 'gone') { K.stop(b, J); J.mode = 'fight'; } if (R.film) R.film.over = 2; if (!b.dead && b.state !== 'gone') { K.thin(b, 0); J.lift = 0; J.turn = 0; J.power = 0; if (b.air > 0 && J.mode !== 'bye') { J.free = 1; J.vy = -.5; } } if (b.reel?.rain) b.reel = null; for (const q of P) crumble(q); for (const c of Z9) if (c.on && !c.hit) c.out = max(c.out, .01); R.free = 1; R.f = 1.35; if (!great.on) R = null; }
const wipe = () => { for (const q of P) { q.s = OFF; q.c = null; } for (const c of Z9) c.on = 0; great.on = 0; live = 0; };
export const clearAll = () => { wipe(); if (R?.b?.reel?.rain) R.b.reel = null; R = null; zoom = 0; if (E) E.fx.veil = 0; if (mb) for (const m of parts()) m.visible = false; }, on = () => !!R, busy = () => !!R && !R.free, lift = () => zoom, info = () => ({ R, P, Z9, great });

let stand = null; // the workshop page has no jaka.js: a body of its own stands in for him
export function step(dt, he = stand) {
  if (R) { if (R.free) after(dt); else if (R.b !== he || R.b.dead || R.b.state === 'gone' || R.b.jaka.mode !== 'rain' || me.hp <= 0) stop(); else { script(dt); he.lift = he.air || 0; } }
  const up = R && !R.free && R.t > LEAP * .5 ? 1 : 0, v = E.fx.veil || 0; zoom += (up - zoom) * (1 - exp(-dt * (up ? 2.2 : 1.6))); if (zoom < .002) zoom = 0; const want = R && !R.free && R.t > LEAP && !(R.one?.t > DROP) ? .86 : 0; E.fx.veil = want ? min(want, v + dt * 1.1) : max(0, v - dt * .55); if (v && !G.playing()) E.fx.night = max(G.night?.() || 0, E.fx.veil); /* days() stands still when you are dead */
  let n = 0; for (const q of P) if (q.s) { move(q, dt); n++; } circles(dt); live = n || great.on || Z9.some(c => c.on); show(dt);
}

/* ---- to the graphics card ---- */
const put = (a, i, x, y, z, w) => { a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; };
/* the flat side is turned to you, more or less */
function matrix(a, i, q, k, c) { let vx = c.x - q.x, vy = c.y - q.y, vz = c.z - q.z; const d = vx * q.X + vy * q.Y + vz * q.Z; vx -= d * q.X; vy -= d * q.Y; vz -= d * q.Z; const l = hyp(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; let sx = q.Y * vz - q.Z * vy, sy = q.Z * vx - q.X * vz, sz = q.X * vy - q.Y * vx; const C = cos(q.ro || 0), S = sin(q.ro || 0), zx = vx * C + sx * S, zy = vy * C + sy * S, zz = vz * C + sz * S; sx = sx * C - vx * S; sy = sy * C - vy * S; sz = sz * C - vz * S; i *= 16; a[i] = sx * k; a[i + 1] = sy * k; a[i + 2] = sz * k; a[i + 3] = 0; a[i + 4] = q.X * k; a[i + 5] = q.Y * k; a[i + 6] = q.Z * k; a[i + 7] = 0; a[i + 8] = zx * k; a[i + 9] = zy * k; a[i + 10] = zz * k; a[i + 11] = 0; a[i + 12] = q.x; a[i + 13] = q.y; a[i + 14] = q.z; a[i + 15] = 1; }
function show(dt) {
  if (!mb) return; if (!live) { if (mb.visible || mg.visible || mt.visible || mz.visible) for (const m of parts()) m.visible = false; return; }
  const c = E.cam.position, M = mb.instanceMatrix.array, a9 = mb.geometry.attributes.a9, tg = mt.geometry, t0 = tg.attributes.p0, t1 = tg.attributes.p1, t2 = tg.attributes.p2, e1 = 1 - exp(-dt * 24), e2 = 1 - exp(-dt * 8); let n = 0, m = 0; uni.t.value = U.time.value; uni.nt.value = E.fx.night || 0; uni.px.value = E.H * .5 / Math.tan(E.cam.fov * .00873); uni.sea.value = SEA.y; uni.pond.value.set(POND.x, POND.z, POND.y ?? -99, POND.r ?? 0);
  for (const q of P) if (q.s) { q.ax += (q.x - q.ax) * e1; q.ay += (q.y - q.ay) * e1; q.az += (q.z - q.az) * e1; q.bx += (q.ax - q.bx) * e2; q.by += (q.ay - q.by) * e2; q.bz += (q.az - q.bz) * e2; if (q.t < 0 && (q.s === GROW || q.s === FAN)) continue; matrix(M, n, q, q.k, c); put(a9.array, n * 4, q.g, q.h, q.o, q.sd); n++; const l = hyp(q.x - q.bx, q.y - q.by, q.z - q.bz); if (l > .35 && q.s !== STUCK && q.s !== DUST) { const k = clamp((l - .35) * .9) * (q.s === RING ? .9 : 1), f = .30 * q.k; put(t0.array, m * 4, q.x - q.X * f, q.y - q.Y * f, q.z - q.Z * f, .085 * q.k); put(t1.array, m * 4, q.ax - q.X * f, q.ay - q.Y * f, q.az - q.Z * f, k); put(t2.array, m * 4, q.bx, q.by, q.bz, q.h); m++; } }
  mb.count = n; mb.visible = n > 0; if (n) { mb.instanceMatrix.needsUpdate = true; a9.needsUpdate = true; } tg.instanceCount = m; mt.visible = m > 0; if (m) t0.needsUpdate = t1.needsUpdate = t2.needsUpdate = true;
  const zg = mz.geometry, iA = zg.attributes.iA, iB = zg.attributes.iB; let z = 0; for (const o of Z9) if (o.on) { put(iA.array, z * 4, o.x, o.z, o.r, clamp(o.t / o.T)); put(iB.array, z * 4, smooth(0, .10, o.t) * (1 - clamp(o.out / .16)), o.big, o.s, o.fl * .55); z++; } zg.instanceCount = z; mz.visible = z > 0; if (z) iA.needsUpdate = iB.needsUpdate = true;
  mg.visible = !!great.on && great.o < .999; if (mg.visible) { matrix(mg.instanceMatrix.array, 0, great, great.k, c); mg.instanceMatrix.needsUpdate = true; put(mg.geometry.attributes.a9.array, 0, great.g, great.h, great.o, great.sd); mg.geometry.attributes.a9.needsUpdate = true; fx.fire('rain1', great.x, great.y - 1.4, great.z, GOLD, 9 * great.h * (1 - great.o)); }
  if (R && !R.free && R.t > CALL + .4 && !R.one) fx.fire('rain0', R.x - sin(R.b.yaw) * 1.4, R.y + R.up + 2.5, R.z - cos(R.b.yaw) * 1.4, TEAL, 7 + 5 * R.flare);
}

/* the workshop page: a stand-in for the game and for him, so that the whole script runs without either */
export function lab(L) {
  const no = () => 0, m = { pos: V(), size: 1.4, speed: 0, yaw: 0, inv: 0, max: 100, hp: 100 }; fx = L.fx; E = L.E; init({ E: L.E, fx: L.fx, me: m, playing: () => 1, beasts: [], saved: { d: { films: { rain: 1 } } }, view: { yaw: 0 }, puff: (x, z, n, o) => DS.puff(x, z, n, o), shake: no, stop: no, scar: no, smash: no, alarm: no, damage: no, pure: no }, { hit: no, fine: () => 1, sees: () => 1, thin: no, stop: no, start: (b, J, k) => { J.k = k; J.kt = 0; } }); make(L.E, L.hT); L.me = m;
  L.jaka = (d = 11, k9 = 3) => { clearAll(); m.pos.set(L.x, L.y, L.z); G.view.yaw = 0; const b = { x: L.x + .01, z: L.z + d - 3, yaw: PI, air: 0, size: .97, K: {}, state: 'fight', jaka: { mode: 'fight', k9 } }; G.beasts = [b]; stand = b; const old = Math.random; let s = 9; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; const ok = start(b, b.jaka); Math.random = old; if (!L.man) { L.man = new T.Mesh(new T.CapsuleGeometry(.24, 1.1, 5, 10), L.EN.lit(new T.MeshStandardMaterial({ color: 0x1a1d2c, roughness: .8 }))); L.E.scene.add(L.man); } L.b = b; L.R = R; if (L.M.hero) { L.M.hero(b, k9); L.man.visible = false; } return ok; };
  L.step = dt => { if (!L.b) return; L.E.fx.sat += (1 - L.E.fx.sat) * (1 - exp(-4 * dt)); L.E.fx.night = max(L.night0 || 0, L.E.fx.veil || 0); L.man.position.set(L.b.x, height(L.b.x, L.b.z) + (L.b.air || 0) + .8, L.b.z); L.man.rotation.y = L.b.yaw; const J = L.b.jaka; if (L.M.hero) { if (J.k) J.kt = (J.kt || 0) + dt; L.M.draw(L.b, dt); } }; return L;
}
