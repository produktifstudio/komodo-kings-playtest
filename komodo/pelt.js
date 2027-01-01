// How an element looks on an animal. Nothing is put on the body and nothing new is drawn: the coat that is there is dyed by its own light and dark, so every
// stripe, belly and strand stays, and one pattern belongs to each element. The numbers sit in the uniforms of the body, the code is a piece of its one shader.
//   ember  coal with cracks that still glow        frost  slate under a back full of rime, hooves and horns of ice
//   storm  a thundercloud with lightning in it     venom  wet acid green with the black spots of a poison frog
//   void   the night sky, stars and a violet edge  spirit ivory with fine lines of gold        beast  old blood, black stripes, a black mane
import * as T from 'three';
import { U } from './engine.js';
import * as GZ from './gaze.js';
const { sin, cos, abs, min, max, floor, hypot, exp, sqrt, PI } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const NO = { ember: 1, frost: 2, storm: 3, venom: 4, void: 5, spirit: 6, beast: 7, ward: 8 }; // ward: no element, the coat of an alpha that powers slide off
/* dark, middle, light: what the shadows, the coat and the belly become. glow: its light. horn: horns and hooves at the root. eye: iris. tip: how far the tips of horns and hair take the colour of the glow, and how much they shine */
export const INK = {
  ember: { c: [0x1b1516, 0x463936, 0xa66038], glow: [1, .30, .045], horn: 0x171210, eye: 0xff7d1c, tip: [.85, .9] },
  frost: { c: [0x30455b, 0x6687a6, 0xe9f4fc], glow: [.42, .78, 1], horn: 0x86b4d2, eye: 0x9fdcff, tip: [.55, .16] },
  storm: { c: [0x1a2734, 0x506a80, 0xb9ccd8], glow: [.40, .80, 1], horn: 0x232b38, eye: 0xa8e6ff, tip: [.70, .5] },
  venom: { c: [0x161b10, 0x66783a, 0xd9d8a4], glow: [.40, .92, .12], horn: 0x1d2612, eye: 0xb4ee45, tip: [.60, .3] },
  void: { c: [0x131124, 0x343258, 0x7f84ac], glow: [.58, .24, 1], horn: 0x0e0a16, eye: 0xb77cff, tip: [.60, .45] },
  spirit: { c: [0x7d5c33, 0xcfbc93, 0xfff5de], glow: [1, .72, .24], horn: 0xb4843a, eye: 0xffd873, tip: [.35, .2] },
  beast: { c: [0x1a0b09, 0x7a3020, 0xc4805e], glow: [1, .13, .07], horn: 0xa89070, eye: 0xff3520, tip: [.55, .10] },
  ward: { c: [0x2f3740, 0x747f8c, 0xc3ccd4], glow: [.75, .78, .80], horn: 0x6a6e73, eye: 0xe9edf0, tip: [.10, 0] } };
/* one over the size of a kind, so a pattern is as big on a dog as on a buffalo, against its body */
const BIG = { deer: 1, hind: 1, fawn: .95, boar: .82, piglet: .8, cow: 1.35, buffalo: 1.4, bull: 1.4, dog: .78, tiger: .95, lion: 1, lioness: .97, trex: 2.3, eagle: .8, ptero: .85, komodo: .85 }, LUM = { tiger: .29, komodo: .105 }, HORNS = new Set(['deer', 'hind', 'boar', 'cow', 'buffalo', 'bull']);

/* ---------- the picture of the patterns: R how far from a crack, G soft clouds, B spots, A how far from a jagged bolt. It repeats in both directions */
let tex; export function patterns() {
  if (tex) return tex; const N = 256, px = new Uint8Array(N * N * 4), dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const field = (n, seed) => { const R = dice(seed), g = Float32Array.from({ length: n * n }, R), S = t => t * t * (3 - 2 * t); return (x, y) => { x = (x % 1 + 1) % 1 * n; y = (y % 1 + 1) % 1 * n; const i = floor(x) % n, j = floor(y) % n, a = S(x - floor(x)), b = S(y - floor(y)), i1 = (i + 1) % n, j1 = (j + 1) % n; return (g[j * n + i] * (1 - a) + g[j * n + i1] * a) * (1 - b) + (g[j1 * n + i] * (1 - a) + g[j1 * n + i1] * a) * b; }; };
  const cells = (n, seed, jit) => { const R = dice(seed), P = Array.from({ length: n * n }, () => [R(), R(), R()].map((v, i) => i < 2 ? .5 + (v - .5) * jit : v)); return (x, y) => { x = (x % 1 + 1) % 1 * n; y = (y % 1 + 1) % 1 * n; const i = floor(x), j = floor(y); let a = 9, b = 9, id = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = (j + v + n) % n * n + (i + u + n) % n, p = P[k], d = hypot(i + u + p[0] - x, j + v + p[1] - y); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; } return [a, b, P[id][2]]; }; };
  const f = [[4, 11], [8, 23], [16, 37], [32, 41]].map(q => field(...q)), cloud = (x, y) => (f[0](x, y) + f[1](x, y) * .5 + f[2](x, y) * .25 + f[3](x, y) * .125) / 1.875, crack = cells(6, 71, .95), spot = cells(7, 97, .72), bolt = cells(3, 53, .9), j1 = field(13, 5), j2 = field(13, 6), j3 = field(29, 7), j4 = field(29, 8);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const u = x / N, v = y / N, n = cloud(u, v), a = j1(u, v) - .5, b = j2(u, v) - .5, c = j3(u, v) - .5, d = j4(u, v) - .5, k = crack(u + a * .035 + c * .012, v + b * .035 + d * .012), s = spot(u + a * .02, v + b * .02), z = bolt(u + a * .11 + c * .045, v + b * .11 + d * .045);
    px[i] = cl((k[1] - k[0]) * 1.5) * 255; px[i + 1] = st(.24, .76, n) * 255; px[i + 2] = cl(s[2] < .28 ? 0 : 1 - s[0] / (.10 + .44 * s[2])) * 255; px[i + 3] = cl((z[1] - z[0]) * 2.2) * 255;
  }
  tex = new T.DataTexture(px, N, N); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}

/* ---------- where a point lies: horn (.1 at the root to 1 at the tip), tail or tip of a wing, leg (0 at the elbow to 1 at the hoof), ridge of the back. Measured once for every shape */
export function anatomy(j, id) {
  const g = j.geo, A = g.attributes; if (A.wl9 || !A.skinIndex) return g; const p = A.position, n = p.count, si = A.skinIndex, sw = A.skinWeight, N = j.bones.map(b => b[0]), at = Object.fromEntries(j.bones.map(b => [b[0], b.slice(1)])), o = new Uint8Array(n * 4), of = new Uint8Array(n), bird = !!at.wL, kom = !!at.t1;
  for (let i = 0; i < n; i++) { let m = 0; for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > sw.getComponent(i, m)) m = q; of[i] = si.getComponent(i, m); }
  const LEG = N.map(b => bird ? /^l[ab]/.test(b) : /^[fhr][abcdf][LR]$/.test(b)), TAIL = N.map(b => /^tail|^t\d/.test(b)), knee = kom ? .24 : bird ? 0 : at.rdL ? at.rbL[1] : ((at.fbL || at.rbL || [0, .4])[1] + (at.rbL || at.fbL || [0, .4])[1]) / 2 * 1.05, root = at.t1 || at.tail1 || at.tail || [0, 0, 0]; let wide = .05, far = .01, span = .01;
  for (let i = 0; i < n; i++) { const x = abs(p.getX(i)); if (!LEG[of[i]] && !bird) wide = max(wide, min(x, .5)); if (TAIL[of[i]]) far = max(far, hypot(p.getY(i) - root[1], p.getZ(i) - root[2])); span = max(span, x); }
  for (let i = 0; i < n; i++) {
    const x = abs(p.getX(i)), y = p.getY(i), z = p.getZ(i), b = of[i]; o[i * 4 + 1] = (bird ? st(.45, 1, x / span) : TAIL[b] ? st(.15, 1, hypot(y - root[1], z - root[2]) / far) : 0) * 255;
    if (LEG[b]) o[i * 4 + 2] = cl(1 - y / knee) * 255; if (!LEG[b] && !bird) o[i * 4 + 3] = exp(-((x / (wide * .30)) ** 2)) * st(.10, .65, A.normal.getY(i)) * 255;
  }
  if (HORNS.has(id)) { // horns, antlers and tusks are parts of their own, smaller than the body and no ears
    const ix = g.index.array, up = Int32Array.from({ length: n }, (_, i) => i), R = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map(), size = {}; for (let i = 0; i < n; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, q = same.get(k); if (q === undefined) same.set(k, i); else up[R(i)] = R(q); } const all = j.horn9 || ix.length; for (let i = 0; i < all; i += 3) { up[R(ix[i])] = R(ix[i + 1]); up[R(ix[i + 1])] = R(ix[i + 2]); } if (id !== 'hind') for (let i = all; i < ix.length; i += 3) { up[R(ix[i])] = R(ix[i + 1]); up[R(ix[i + 1])] = R(ix[i + 2]); }
    for (let i = 0; i < n; i++) { const r = R(i); size[r] = (size[r] || 0) + 1; } const most = max(...Object.values(size)), l = []; for (let i = 0; i < n; i++) { const s = size[R(i)]; if (s !== most && s !== 126 && s !== 84 && N[of[i]] === 'head') l.push(i); }
    for (const s of [1, -1]) { const q = l.filter(i => p.getX(i) * s > 0); if (!q.length) continue; const d = i => abs(p.getX(i)) + (id === 'deer' ? p.getY(i) : id === 'boar' ? p.getY(i) * .5 : 0), a = q.reduce((a, i) => d(i) < d(a) ? i : a, q[0]), D = i => hypot(p.getX(i) - p.getX(a), p.getY(i) - p.getY(a), p.getZ(i) - p.getZ(a)), m = max(...q.map(D)) || 1; for (const i of q) { o[i * 4] = (.10 + .90 * D(i) / m) * 255; o[i * 4 + 3] = 0; } }
  }
  g.setAttribute('wl9', new T.BufferAttribute(o, 4, true)); return g;
}
/* how light a coat is on the whole. The dye needs it to tell dark from light on every kind */
const mean = (j, id) => j.lm9 ||= (() => { if (j.map) return LUM[id] || .2; const c = j.geo.attributes.tone; let s = 0; for (let i = 0; i < c.count; i++) s += .3 * c.getX(i) ** 2 + .59 * c.getY(i) ** 2 + .11 * c.getZ(i) ** 2; return s / c.count * 1.12; })();

/* ---------- the shader. SRC is read when a shader is built */
const NONE = Array.from({ length: 5 }, () => new T.Color()), sets = {}, set = el => sets[el] ||= (() => { const I = INK[el]; return [...I.c.map(h => new T.Color(h)), new T.Color(...I.glow), new T.Color(I.horn)]; })();
export const uniforms = () => ({ wE9: { value: new T.Vector4() }, wP9: { value: NONE }, wK9: { value: new T.Vector4(1, 0, .2, 0) }, wH9: { value: new T.Vector2() }, wQ9: { value: new T.Vector4() }, nt9: U.night });
export const VERT = ['attribute vec4 wl9;varying vec4 vW9;', 'vW9=wl9;'];
export const SRC = {
  head: `uniform vec4 wE9,wK9,wQ9;uniform vec3 wP9[5];uniform vec2 wH9;uniform float nt9;uniform sampler2D wT9;varying vec4 vW9;vec3 wG9=vec3(0.);vec2 wR9=vec2(0.);float wF9=0.;
vec4 wx9(vec3 p,vec3 w){return texture2D(wT9,p.zy)*w.x+texture2D(wT9,p.xz)*w.y+texture2D(wT9,p.xy)*w.z;}
void wild9(inout vec3 c,vec3 w,float h){
  float s=wE9.w,l=dot(c,vec3(.3,.59,.11))/wK9.z,q=l*sqrt(l),S=wK9.w>.5?1.-smoothstep(.16,.62,l):0.;q/=q+1.;vec3 p=vR*wK9.x+s*vec3(.37,.11,1.3);vec4 t=wx9(p*1.15,w),u=wx9(p*.46+.31,w);
  vec3 D=wP9[0],G=wP9[3],a=q<.5?mix(D,wP9[1],q*2.):mix(wP9[1],wP9[2],q*2.-1.);
  float leg=vW9.z,hoof=smoothstep(.78,.92,leg),hn=smoothstep(.02,.09,vW9.x),tip=smoothstep(.30,1.,vW9.x),tl=smoothstep(.45,1.,vW9.y),sp=vW9.w,n=u.g,near=smoothstep(30.,9.,length(vViewPosition)),day=mix(.42,1.,nt9),fw=length(fwidth(p)),far=smoothstep(.007,.03,fw),g=0.,z,m,fc=wQ9.w>0.?.88*(1.-smoothstep(.72,1.15,length(vR-wQ9.xyz)/wQ9.w)):0.; // fc: on the face the patterns step back, so eyes and mouth can be read
  if(wE9.x<5.5&&(wE9.x<1.5||wE9.x>2.5))a*=mix(1.30,.70,smoothstep(-.45,.75,vRn.y+(t.g-.5)*.5));
  if(wE9.x<1.5){ // ember: coal. The cracks open where the limbs work, thin ones run off from them, soot lies along them and the fire in them breathes
    vec4 v=wx9(p*3.1+.17,w);z=smoothstep(.42,.70,n+.30*leg+.16*sp);float br=smoothstep(.36,.56,v.g),e=max(mix(.035,.16,z)*mix(.30,1.35,v.g),min(.36,fw*11.)*z*br),k=(1.-smoothstep(e*.30,e,t.r))*mix(.12,1.,br),i=(1.-smoothstep(.03,.13,v.r))*smoothstep(.55,.10,t.r)*.55;m=max(k,i)*smoothstep(.0,.35,z)*(1.-.8*fc);float so=(1.-smoothstep(.0,.60,t.r))*z;
    if(wK9.w>.5){a*=.66;m=smoothstep(.35,.95,S)*mix(.55,1.,smoothstep(.2,.7,t.g))*mix(1.,.40+.60*z,nt9);so=S;k=m*.8*z;}a=mix(a,D*.5,so*.8);a=mix(a,mix(vec3(.26,.035,.008),vec3(.60,.17,.02),smoothstep(.35,.95,k)),m*.9);float pu=.60+.40*sin(kTime*1.4+n*17.+s*40.);g=((m*.55+k*k*.75)*pu*(.35+.65*near)*(.25+.75*z)+smoothstep(.90,1.,leg)*.30)*mix(1.,1.7,nt9);wG9+=vec3(1.,.62,.16)*k*k*k*pu*z*near*.55*day*wE9.z;
#ifdef FINE9
    pe9=-k*2.;
#endif

  }else if(wE9.x<2.5){ // frost: snow lies on everything that looks up and runs down the flanks in tongues, under it the coat is slate, below the knee it is ice
    float d=wx9(vec3(p.x*2.2,p.y*.55,p.z*2.6),w).g;m=smoothstep(.02,.44,vRn.y*.95+(d-.5)*.62+(t.g-.5)*.50+(h-.5)*.55+.25*sp-.34*leg-.04+.16*S);a=mix(a,wP9[2]*(.74+.42*h),m*(1.-.6*S));a*=mix(1.,.72,(1.-m)*smoothstep(.30,-.35,vRn.y)*(1.-leg));
    a=mix(a,wP9[4]*(.7+.5*h),smoothstep(.42,.9,leg)*.75);wR9=vec2(.34,max(hn,hoof));g=smoothstep(.55,1.,leg)*.10*nt9;
#ifdef FINE9
    pe9=m*1.6;
#endif

    float k=fract(sin(dot(floor(vR*150.),vec3(12.99,78.23,37.72)))*43758.5);k=step(.985,k)*pow(max(0.,sin(k*900.+vViewPosition.x*9.+vViewPosition.y*7.+vViewPosition.z*3.)),6.);wG9+=vec3(.75,.9,1.)*k*m*smoothstep(9.,3.,length(vViewPosition))*.8;
  }else if(wE9.x<3.5){ // storm: a cloud, and one bolt after another that runs from the shoulder to the tail
    a*=mix(.62,1.42,smoothstep(.22,.78,t.g*.7+u.g*.3))*mix(vec3(.84,1.,1.30),vec3(1.),nt9);z=smoothstep(.26,.66,n+.22*sp+.12*leg);float y=wx9(p*.92+.21,w).a,e=max(mix(.018,.062,z),min(.26,fw*10.)*z),i=(1.-smoothstep(.02,.06,wx9(p*2.5+.4,w).a))*smoothstep(.30,.03,y);m=1.-smoothstep(e*.40,e,y);if(wK9.w>.5){a=mix(a*.8,D,S*.9);m=max(m*.45*(1.-S),smoothstep(.70,1.,S)*(1.-smoothstep(.02,.09,wx9(p*1.5+.7,w).a)));}m=max(m,i*.55*(1.-S))*(.25+.75*z);a=mix(a,vec3(.40,.68,.92),m*.80);a+=vec3(.012,.040,.070)*(1.-smoothstep(.0,.30,y))*z;
    float r=fract(kTime*.31+s*7.),f=step(.42,fract(sin(floor(kTime*13.)+s*71.)*437.58)),b=exp(-pow(abs(vR.z*wK9.x+1.1-r*2.6)*3.2,2.));g=m*(.30+2.8*b*f)*(.4+.6*near);
  }else if(wE9.x<4.5){ // venom: the wet skin of a poison frog, acid green with black spots, thick on the back and gone at the belly
    
#ifdef FINE9
    float y=wx9(p*1.85+.13,w).b+(n-.5)*.34+(t.g-.5)*.30+(h-.5)*.20;
#else
    float y=wx9(p*1.25+.13,w).b+(n-.5)*.30+(t.g-.5)*.34;
#endif
    z=smoothstep(.10,.62,n*.30+.50*vRn.y+.25*sp-.15*leg+.42);float k=smoothstep(.16,.24,y),r=smoothstep(.02,.14,y)*(1.-k);
#ifdef FINE9
    k=smoothstep(.09,.36,y);r=smoothstep(-.16,.12,y)*(1.-k)*.42; // soft edges
#endif
    if(wK9.w<.5){k*=1.-fc;r*=1.-fc;}if(wK9.w>.5){a*=.8;k=S;r=0.;z=1.;}r*=1.-far*.6;a*=mix(.80,1.18,t.g);a=mix(a,vec3(.40,.44,.10)*(.7+.6*h),r*z*.7);
#ifdef FINE9
    pe9=(k*1.5-r)*z;a=mix(a,mix(D*.9,G*.22,.45*smoothstep(.45,.75,t.g)),k*z*.90);
#else
    a=mix(a,D*.75,k*z*.94);
#endif
    g=r*z*mix(.02,.55,nt9);wR9=vec2(.36,.60+.30*k*z);
  }else if(wE9.x<5.5){ // void: violet clouds in the black, stars in two sizes, legs that fade away, a rim of light
    a=mix(a,vec3(.016,.012,.12),smoothstep(.42,.75,n)*.70);a=mix(a,vec3(.006,.040,.13),smoothstep(.52,.82,t.g)*.60);a=mix(a,D*.5,max(leg*.8,S*.8));vec3 k=floor(vR*62.),e=floor(vR*27.);float i=fract(sin(dot(k,vec3(12.99,78.23,37.72)))*43758.5),j=fract(sin(dot(e,vec3(39.3,11.1,83.1)))*24634.6);
    float x=smoothstep(.45,.1,length(fract(vR*62.)-.5))*step(.962,i),y=smoothstep(.30,.0,length(fract(vR*27.)-.5))*step(.955,j);g=(x*.7+y*1.1*(.55+.45*sin(kTime*2.6+j*300.)))*near*(1.-hn);wG9+=vec3(.78,.78,1.)*g*mix(.7,1.,nt9);g*=.3;wF9=.55;
  }else if(wE9.x<6.5){ // spirit: gold drawn on ivory with a thin pen, line beside line, like the rings in wood
    float y=n*8.+t.g*.7,f=fract(y),e=max(fwidth(y),.02);z=smoothstep(.16,.42,u.r*.42+.24*sp+.30*leg+.20*vRn.y+.08)*(1.-smoothstep(.16,.42,e));m=(1.-smoothstep(e*.7+.04,e*1.8+.07,min(f,1.-f)))*z*(1.-.7*fc);if(wK9.w>.5)m=max(m*.4,S);a=mix(a,vec3(.40,.20,.035),m*.85);a=mix(a,wP9[2],.18*(1.-m));g=m*mix(.05,.95,nt9)*(.8+.2*sin(kTime*1.1+n*9.));wR9=vec2(.34,max(m,max(hn,hoof)));wF9=.05;
  }else if(wE9.x>7.5){ // warded: plates of dull iron with dark seams, worn bright where the body is round
    z=smoothstep(.05,.0,wx9(p*1.9+.6,w).r);a*=mix(.62,1.25,t.g)*(.80+.45*smoothstep(.15,.9,vRn.y)+.35*sp)*mix(vec3(.80,1.,1.42),vec3(1.),nt9);
#ifdef FINE9
    pe9=-z*1.8;
#endif
    a=mix(a,D*.35,z);a=mix(a,vec3(.16,.085,.045),smoothstep(.62,.92,u.g)*.35);wR9=vec2(mix(.34,.62,t.g)+z*.3,1.);if(wK9.w>.5)a=mix(a*.55,D*.5,S*.7);
  }else{ // beast: torn black stripes over the back, a black mane, socks of old blood
    float y=vR.z*wK9.x*30.+(t.g-.5)*7.+(n-.5)*5.+vR.y*wK9.x*4.;
#ifdef FINE9
    y=vR.z*wK9.x*44.+(t.g-.5)*4.5+(n-.5)*6.+vR.y*wK9.x*5.+(h-.5)*3.;
#endif
    m=smoothstep(.10,.62,sin(y)+.35*sin(y*.53+s*9.)-.15)*smoothstep(-.75,.10,vRn.y+.7*(t.g-.35))*(1.-leg);m=max(m,smoothstep(.22,.66,sp+(t.g-.5)*.55))*(1.-fc);if(wK9.w>.5)m=max(m*.25,S);a=mix(a,D,m*.92);a=mix(a,D*1.4,smoothstep(.15,.75,leg)*.85);g=m*(1.-smoothstep(.02,.10,t.r))*(.09+.50*nt9);
  }
  vec3 H=wP9[4]*(.62+.75*h);a=mix(a,mix(H,G*.62+.10,tip*tip*wH9.x),hn);a=mix(a,H,hoof*(wK9.w>.5?.45:.85));a=mix(a,mix(D,G*.55,wH9.x*.8),tl*.8*(1.-.5*S));
  g+=(tip*tip*tip*hn+tl*tl*.35)*wH9.y;wG9+=G*g*day*wE9.z;wF9=wF9*min(1.,wE9.z)*day+smoothstep(1.4,1.62,wE9.z)*mix(.55,.95,nt9);c=mix(c,a,wE9.y);wR9.y*=wE9.y;}`,
  color: 'if(wE9.x>.5)wild9(diffuseColor.rgb,w,kH);',
  rough: 'if(wE9.x>.5)roughnessFactor=mix(roughnessFactor,wR9.x,wR9.y);',
  glow: 'if(wE9.x>.5){totalEmissiveRadiance+=wG9*(1.-kRaw);if(wF9>.01){float r9=1.-max(dot(normal,normalize(vViewPosition)),0.);totalEmissiveRadiance+=wP9[3]*wF9*r9*r9*r9*1.6*(1.-kRaw);}}',
  // the same dye for hair cards: the root is the coat, the tip is the element
  hairHead: 'uniform vec4 wE9,wK9;uniform vec3 wP9[5];uniform vec2 wH9;uniform float nt9;vec3 wG9=vec3(0.);',
  hairColor: 'if(wE9.x>.5){vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11))/wK9.z,q=l*sqrt(l);q/=q+1.;vec3 a=q<.5?mix(wP9[0],wP9[1],q*2.):mix(wP9[1],wP9[2],q*2.-1.);float t=smoothstep(.30,1.,vH.y),k=wE9.x>1.5&&wE9.x<2.5?1.:0.;if(wE9.x>6.5)a=mix(a,wP9[0],.8);a=mix(a,mix(wP9[3]*.60,wP9[2],k)*mix(.6,1.25,h9.r),t*t*(wH9.x*.9+k*.4));wG9=wP9[3]*t*t*t*wH9.y*h9.r*mix(.30,1.1,nt9)*wE9.z*(.75+.25*sin(kTime*2.+vR.z*9.+vR.y*7.));diffuseColor.rgb=mix(c,a,wE9.y);}' };

/* ---------- puts an element on a body. strong: how much of the old coat goes, light: how much it shines (0 to 1 a common one, over 1.4 with an aura) */
const EYE = { ember: .9, frost: .5, storm: .9, venom: .7, void: .9, spirit: .7, beast: 1, ward: .25 };
export function dye(b, el, strong = .9, light = .6, seed = Math.random()) {
  const u = b.u; if (!u.wE9) return; if (!el || !NO[el]) { u.wE9.value.x = 0; return; } const id = b.geo9; anatomy(b.j9, id); if (b.mesh.geometry !== b.j9.geo) anatomy({ ...b.j9, geo: b.mesh.geometry }, id);
  u.wE9.value.set(NO[el], b.kind === 'tiger' ? 1 : strong /* a trace of its orange turns every blue into violet */, light, seed); u.wP9.value = set(el); u.wQ9.value.copy(face(b.j9, b.kind)); u.wH9.value.set(...INK[el].tip); u.wK9.value.set(1 / (BIG[id] || BIG[b.kind] || 1), 0, mean(b.j9, id), b.kind === 'tiger' ? 1 : 0); eyes(b, el);
}
/* the ball around the face: from the joint of the head to the tip of the nose */
const NOFACE = new T.Vector4(), face = (j, kind) => j.fc9 ||= (() => { const H = j.bones.find(q => q[0] === 'head'); if (!H || !(kind in GRAZE)) return NOFACE; const p = j.geo.attributes.position; let k = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) > p.getZ(k)) k = i; const y = p.getY(k), z = p.getZ(k); return new T.Vector4(0, (H[2] + y) / 2, (H[3] + z) / 2, Math.hypot(y - H[2], z - H[3]) * .62); })(), GRAZE = { deer: 1, hind: 1, fawn: 1, boar: 1, piglet: 1, cow: 1, buffalo: 1, bull: 1, dog: 1, lion: 1, lioness: 1 };
export const shine = (b, light) => { if (b.u.wE9?.value.x) b.u.wE9.value.z = light; };
function eyes(b, el) { if (!b.eyes?.length) return; const I = INK[el]; if (b.kind === 'komodo') { const m = GZ.royal(I.eye, .45 * EYE[el]); b.eyes.forEach(e => { e.material = m; }); return; } const L = GZ.LOOK[b.geo9] ? b.geo9 : b.kind; if (!GZ.LOOK[L]) return; const old = b.eyes[0].material.userData.uF?.value, m = GZ.eyeMat(L, I.eye, { lit: .10, glow: EYE[el] }); if (old && m.userData.uF) m.userData.uF.value.copy(old); b.eyes.forEach(e => { e.material = m; }); }
/* everything measured while the game loads */
export function ready(KIN) { patterns(); for (const id of Object.keys(BIG)) if (KIN[id]?.geo) { anatomy(KIN[id], id); mean(KIN[id], id); } }
