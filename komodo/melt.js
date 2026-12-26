// What burns under your feet, and what lives in the lava: the trail of the dragon, the pools of its enemies, blisters that swell and burst, clots, sparks, steam where a stream runs into the sea.
// How the melt itself looks is in lava.js.
import * as T from 'three';
import { U, lit } from './engine.js'; import { SHORE } from './shore.js'; import { ROCK, PAN, GLOW, NOISE, BL, STEAM } from './lava.js';
import { height as H, hot, LAND } from './island.js'; import * as EM from './embers.js';
const { sin, cos, min, max, hypot: hyp, random, sqrt } = Math; let G, L, at, pi = 0;

/* ---- burning ground ----
   One flat piece of melt each, as a mean exactly as wide as the ground that burns, with an outline of its own. Two kinds:
   The trail of the dragon. It is born nearly white, the crust closes over it from the rim inwards, the seams glow as long as it burns, then black stones crumble.
   A pool. It can hurt YOU until its last moment, so it stays open and bright until then, with a hot rim that never breaks. Then it is black within a third of a second.
   What one animal leaves behind on its way is one stream: a piece that follows another one is its next stretch, from there to here, and every place in it knows when the front came by. Pieces that lie over each other have no rim between them */
const NP = 64, SEG = 16, RG = [.3, .58, .82, 1], VP = 1 + 4 * SEG, IC = SEG * 21, WIDE = 1.32, BACK = [[.5, 1], [1, 1], [1, .5], [1, 0], [1, -.5], [1, -1], [.5, -1]], spots = Array.from({ length: NP }, () => ({ x: 0, z: 0, r: 0, t0: -9, end: -9, on: null, more: 0 })), P = [];
/* the warning rings lie on the melt too: under their line it is dark, inside of them it is no longer so hot. The four nearest to the lens: x, z, r, 1 */
const SG = { value: Array.from({ length: 4 }, () => new T.Vector4()) }, far = [0, 0, 0, 0];
function signs() { const e = G.E.cam.position, v = SG.value; let n = 0; if (G.fx) for (const o of G.fx.rings) { if (!o.hold || o.r < .5) continue; const d = hyp(o.x - e.x, o.z - e.z) - o.r; let i = -1; if (n < 4) i = n++; else for (let j = 0, m = d; j < 4; j++) if (far[j] > m) { m = far[j]; i = j; } if (i >= 0) { far[i] = d; v[i].set(o.x, o.z, o.r, 1); } } for (; n < 4; n++) v[n].w = 0; }
const patch = s => {
  s.uniforms.kNi = U.night; s.uniforms.kHi = U.hi; s.uniforms.sg = SG;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 a,b,c;varying vec4 vA,vB,vC;varying vec3 vP,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=a;vB=b;vC=c;vP=position;vNw=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vA,vB,vC;varying vec3 vP,vNw;uniform vec4 sg[4];uniform float kTime,kNi,kHi;float kL=0.;vec3 kLi=vec3(0.),sL=vec3(0.);${NOISE}${SHORE}${ROCK}${PAN}
    /* how far the outline stands out here: two and three lobes, turned by the moment of birth s, as a mean nothing. o: which way from the middle */
    float lobe9(vec2 o,float s){vec2 a=vec2(o.x*o.x-o.y*o.y,2.*o.x*o.y),b=vec2(a.x*o.x-a.y*o.y,a.x*o.y+a.y*o.x);return .090*dot(a,vec2(cos(s*7.3),sin(s*7.3)))+.060*dot(b,vec2(cos(s*11.9),sin(s*11.9)));}`)
    .replace('#include <color_fragment>', `vec2 q=vP.xz,p=vA.xy,o9=p,nn;vec3 n0=normalize(vNw),v0=normalize(vP-cameraPosition),c;float c0=-dot(v0,n0),px=.5*max(length(dFdx(q)),length(dFdy(q)));vec2 s9=(v0.xz+c0*n0.xz)/max(c0,.2);
      const float th=.085;float R=abs(vB.y),born=vA.z,rp=length(p),te=(ns(q*1.7)-.5)*.13+(ns(q*5.+3.)-.5)*.07,sd;bool foe=vB.y<0.;o9=p/max(rp,.01);
      float D=(1.+lobe9(o9,vA.z)+te-rp)*R,k2=foe?smoothstep(-.14,.04,vB.w-kTime):smoothstep(.0,.6,vB.w-kTime); /* metres to the rim. k2: 1 as long as the piece it hangs on is there */
      if(vB.x>.5&&vB.x<1.5){ /* the band from the last piece to this one, narrower in the middle when they lie far apart */
        vec2 e=-vC.xy;float l=max(length(e),.01);e/=l;vec2 d=vec2(-e.y,e.x);float s=dot(p-vC.xy,e)/l,y=dot(p,d),s1=min(s,1.),m9=s1*s1*(3.-2.*s1);if(s<0.)discard;d*=y<0.?-1.:1.;
        float h=min(1.,max(1.06*sqrt(max(0.,1.-l*l*.25)),foe?.56:.80)),w=mix(vC.z*(1.+lobe9(d,vC.w)),1.+lobe9(d,vA.z),m9)*(1.-(1.-h)*4.*s1*(1.-s1))+te,D2=(w-abs(y))*R;
        if(s<1.&&D2>D){D=foe?mix(D,D2,k2):D2;o9=d;}born+=vB.z*(s-sqrt(max(w*w-y*y,0.))/l);}
      else born+=.14*(rp-1.);
      if(vB.x>.5){vec2 e=p-vC.xy;float l=length(e),d2=(vC.z*(1.+lobe9(e/max(l,.01),vC.w)+te)-l)*R;if(D<0.&&d2>0.&&k2>.5)discard;if(vB.x>1.5)born=mix(born,min(vC.w,born),smoothstep(.0,.6,d2)*smoothstep(.8,.0,D)*k2);D=mix(D,max(D,d2),k2);}
      float age=kTime-born,left=vA.w-age,in0=-dot(o9,s9),wall=D<0.?-D/max(in0*th,.0001):0.;if(age<0.||left<-.9||D<0.&&(wall>1.||left<0.))discard; /* outside of the rim: only the side of it that looks at you */
      float u=clamp(age/max(vA.w,.1),0.,1.),in9=1.-clamp(D/R,0.,1.),new9=exp(-age*6.5),gone=clamp(-left/.9,0.,1.),hr=0.,op,f=1.-.12*kNi;
      if(foe){op=mix(.72-.05*smoothstep(.85,1.,u),1.,new9*new9);f*=1.05*smoothstep(-.30,-.02,left);gone=clamp(-left/.65-.38,0.,1.);float a=ns(q*2.1+1.),b=ns(q*6.3+8.),w=.05+(.05+.04*min(R,2.5))*(1.5*a*a+.9*b);hr=D>0.?smoothstep(w+.09,w-.03,D):0.;op=max(op,hr);}
      else{float e=1.22-1.52*smoothstep(-.04,.60,u);op=min(mix(.29,mix(.66,1.,new9*new9),smoothstep(e+.14,e-.24,in9)),smoothstep(-.03,.26,D));f*=mix(1.02,.84,u)*smoothstep(-.02,.30,left);}
      op=mix(op,1.35,gone*gone);
      kL=pan9(q,2.1,op,th,s9,kTime,f,px,nn,c,sd);if(sd<.5&&((foe?left*2.4+.36-.32*hr:left)+.6*ns(q*2.3+7.)<.02||!foe&&D<.05&&D>0.&&u>.1))discard;kL=mix(kL,.48+.50*kL,new9);
      if(foe){kL=mix(kL,(kL*.72+(.20+.14*ns(q*2.7+kTime*.2))*f)*mix(.55,1.,smoothstep(.0,.055,D)),hr);kL+=f*mix(.03,.11+.14*ns(q*2.9+3.),sd)*(1.-hr);} /* its slabs are thin, they glow through */
      nn-=o9*.9*smoothstep(.09,.0,D);c*=smoothstep(-.02,.05,D);if(D<0.){c=vec3(.030,.022,.019);nn=-o9*1.6;kL=.34*wall*wall*f*ns(vec2(dot(q,vec2(6.,5.)),wall));}
      for(int i=0;i<4;i++){if(sg[i].w<.5)break;float d=distance(q,sg[i].xy)-sg[i].z,k=max(.90*smoothstep(.36,.17,abs(d+.03)),.38*smoothstep(.06,-.06,d));kL*=1.-k;c*=1.-.6*k;}
      sL=-vec3(nn.x,0.,nn.y);kLi=vec3(3.2,.92,.12)*c*sd*(.60-.25*u)*f;diffuseColor.rgb=c;`)
    .replace('#include <emissivemap_fragment>', GLOW).replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(n0+sL),0.)).xyz);')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.+.333*max(max(kLi.r,max(kLi.g,kLi.b)),max(fyr9.r,max(fyr9.g,fyr9.b)));');
};
function pools() {
  const n = NP * VP, ix = [], q = {}, N3 = { position: 3, normal: 3, a: 4, b: 4, c: 4 }; at = {};
  for (const k in N3) { at[k] = new Float32Array(n * N3[k]); q[k] = new T.BufferAttribute(at[k], N3[k]).setUsage(T.DynamicDrawUsage); } for (let i = 0; i < n; i++) at.a[i * 4 + 2] = -99;
  for (let p = 0; p < NP; p++) { const o = p * VP; for (let s = 0; s < SEG; s++) { const a = 1 + s, b = 1 + (s + 1) % SEG; ix.push(o, o + b, o + a); for (let k = 0; k < 3; k++) { const c = o + k * SEG, d = c + SEG; ix.push(c + a, c + b, d + a, d + a, c + b, d + b); } } }
  const m = lit(new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .9, transparent: true, blending: T.NoBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), patch); m.userData.key = 'pool';
  /* the pieces lie in a ring and the newest has to be drawn last, so sometimes the list is drawn in two halves */
  for (let j = 0; j < 2; j++) { const g = new T.BufferGeometry(); for (const k in q) g.setAttribute(k, q[k]); g.setIndex(j ? P[0].geometry.index : ix); g.setDrawRange(0, IC); const s = new T.Mesh(g, m); s.name = 'pools9'; s.frustumCulled = false; s.receiveShadow = true; s.renderOrder = .8 + j * .01; /* on top of the frost, under the red signs (1) */ s.visible = false; G.E.scene.add(s); P.push(s); }
}
/* r: as wide as it burns, t: seconds. on: true, the next stretch of the trail. Else a pool, and on is the animal that left it: where it ran, or where two of its pools touch, they are one */
export function pool(x, z, r, t, on) {
  if (!at) return; const now = U.time.value, up = .06 + .04 * max(0, r - 2), /* a wide one has its points far apart, bumps of the ground would come through */ i = pi, o = i * VP, q = spots[i], foe = on !== true; pi = (pi + 1) % NP; q.end = -9; q.on = null;
  let n = null, k = 0, b = 0; if (on) { for (const s of spots) if (s.on === on && (!n || s.t0 > n.t0)) n = s; const d = n ? hyp(n.x - x, n.z - z) : 0; if (n && !n.more && now - n.t0 < (foe ? .62 : .5) && d > .15 && d < r * (!foe ? 3.4 : hyp(on.x - x, on.z - z) < r + 2 ? 2.5 : 1.9)) { k = 1; n.more = 1; } else n = null; }
  if (!n) for (const s of spots) if (s.end > now + .6) { const l = s.r + r - hyp(s.x - x, s.z - z); if (l > b) { b = l; n = s; k = 2; } }
  const ax = k === 1 ? Math.atan2(z - n.z, x - n.x) : 0, ca = cos(ax), sa = sin(ax), l = k === 1 ? hyp(n.x - x, n.z - z) / r : 0, { position: p, normal: m, a: A, b: B, c: C } = at;
  const put = (j, f, e) => { const X = x + (ca * f - sa * e) * r, Z = z + (sa * f + ca * e) * r, d = .4, dx = (H(X + d, Z) - H(X - d, Z)) / (2 * d), dz = (H(X, Z + d) - H(X, Z - d)) / (2 * d), v = 1 / hyp(dx, 1, dz); j += o; p[j * 3] = X; p[j * 3 + 1] = H(X, Z) + up; p[j * 3 + 2] = Z; m[j * 3] = -dx * v; m[j * 3 + 1] = v; m[j * 3 + 2] = -dz * v; j *= 4; A[j] = (X - x) / r; A[j + 1] = (Z - z) / r; A[j + 2] = now; A[j + 3] = t; B[j] = k; B[j + 1] = foe ? -r : r; B[j + 2] = k === 1 ? min(foe ? .12 : 9, now - n.t0) : 0; /* what hurts at once is there at once */ B[j + 3] = n ? n.end : 0; C[j] = n ? (n.x - x) / r : 0; C[j + 1] = n ? (n.z - z) / r : 0; C[j + 2] = n ? n.r / r : 0; C[j + 3] = n ? n.t0 : 0; };
  put(0, 0, 0); for (let s = 0; s < SEG; s++) { let f, e; if (k === 1 && s > 8) { [f, e] = BACK[s - 9]; f *= -l; e *= WIDE; } else { const a = k === 1 ? (s / 8 - .5) * 3.14159 : s / SEG * 6.28319; f = WIDE * cos(a); e = WIDE * sin(a); } for (let j = 0; j < 4; j++) put(1 + j * SEG + s, f * RG[j], e * RG[j]); }
  q.x = x; q.z = z; q.r = r; q.t0 = now; q.end = now + t; q.on = on; q.more = 0; for (const k in at) { const b = P[0].geometry.attributes[k]; b.addUpdateRange(o * b.itemSize, VP * b.itemSize); b.needsUpdate = true; } span(now);
}
/* only the pieces that are still there are drawn */
function span(now) { let n = 0; for (let j = 0; j < NP; j++) if (spots[(pi - 1 - j + NP) % NP].end + .9 > now) n = j + 1; const a = (pi - n + NP) % NP, h = min(n, NP - a); P[0].visible = n > 0; P[1].visible = n > h; P[0].geometry.setDrawRange(a * IC, h * IC); P[1].geometry.setDrawRange(0, (n - h) * IC); }

/* ---- life ----
   Now and then a blister swells in the melt near you, bursts with a ring and throws one or two clots. Never between you and the one you fight, nor between you and the lens. Small ones boil in the pools */
const BN = 6, CN = 8, bl = Array.from({ length: BN }, () => ({ d: 0, t: 0 })), cl = Array.from({ length: CN }, () => ({ s: 0 })), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(), EU = new T.Euler(), UP = new T.Vector3(0, 1, 0), spot = [0, 0, 0, 0]; let D, h9, st, next = 2, spk = 0, boil = 0, had = null, ends = []; const SN = 6;
const skin = s => {
  s.uniforms.kNi = U.night; s.uniforms.kHi = U.hi;
  /* h9: 0 blister, 1 clot or 2 small bubble, how far it has swollen, a number, how hot */
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 h9;varying vec4 vH;varying vec3 vO;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=h9;vO=normalize(position);vR=length(instanceMatrix[0].xyz);float k9=h9.x>.5&&h9.x<1.5?1.:0.;transformed*=1.+(.10+.09*k9)*dot(sin(vO*vec3(3.3,2.9,3.9)+h9.z*vec3(17.,11.,23.)),vec3(1.))+(.030+.035*k9)*dot(sin(vO*vec3(8.3,7.1,9.7)+h9.z*vec3(29.,37.,13.)),vec3(1.));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vH;varying vec3 vO;varying float vR;uniform float kTime,kNi,kHi;float kL=0.;vec3 kLi=vec3(0.);float hg=0.;${NOISE}${SHORE}${ROCK}`)
    .replace('#include <color_fragment>', `vec3 o=normalize(vO);float u=vH.y,up=max(o.y,0.),fa=max(dot(normalize(vViewPosition),normalize(vNormal)),0.);vec2 p=o.xz/(1.+abs(o.y))*mix(2.1,1.1,min(vH.x,1.))+vH.z*vec2(31.,17.),g,id;float px=max(fwidth(p.x),fwidth(p.y));vec2 p0=p;p+=(vec2(ns(p*2.2),ns(p*2.2+5.))-.5)*.62;float rg=ns(p0*5.)*.62+ns(p0*13.)*.38;
      float j9=smoothstep(.28,.74,ns(p*1.6+11.)),d=cel9(p,g,id),w=vH.x<.5?(.004+.105*u*u)*j9+.42*smoothstep(.99,1.2,u):vH.x>1.5?9.:(.01+.05*j9)+.44*smoothstep(.30,1.,vH.w),st=smoothstep(w-px,w+px,d),fi=0.,
      m=.30+.24*smoothstep(.3,.8,ns(p*2.2+kTime*.4))+.30*smoothstep(.72,.95,1.-abs(2.*ns(p*1.7+3.)-1.))+(vH.x<.5?.10*u:.08); /* the same melt as in the stream */
      if(vH.x<.5&&px<.09){vec2 g2,i2;float e=cel9(mix(p0,p,.35)*2.9+4.,g2,i2)/2.9,v=.017*u*smoothstep(.52,.86,ns(p*1.9+21.));fi=smoothstep(v+px,v-px,e)*step(.003,v);} /* fine cracks between the seams */
      kL=mix(m,max(.04+.30*exp(-max(d-w,0.)/.035)*(.35+.65*j9),fi*.52)+(vH.x<.5?(.02+.34*up)*smoothstep(.32,.78,ns(p0*2.3+kTime*.25))*u*u*u*smoothstep(.78,.22,rg):0.),st);if(vH.x<.5)kL=max(kL,.52*smoothstep(.24,.0,o.y+(ns(p*3.1+2.)-.5)*.30));kL*=vH.w*(.60+.40*fa); /* the skin is thinnest on top, there the heat shines through. The foot stands in the melt */
      hg=smoothstep(w,w+.14,d)*.60+rg*.60-fi*.12;diffuseColor.rgb=mix(vec3(.03,.02,.017),vec3(.055,.048,.048)*(.25+1.5*hg*hg),st)*mix(vec3(1.),vec3(1.,.66,.46),min(kL*5.,1.));kLi=vec3(3.2,.92,.12)*diffuseColor.rgb*(1.-.6*o.y)*.5*vH.w;`)
    .replace('#include <emissivemap_fragment>', GLOW).replace('#include <normal_fragment_maps>', '{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),A=cross(Y,normal),B=cross(normal,X);float e=dot(X,A);normal=normalize(abs(e)*normal-sign(e)*(dFdx(hg)*A+dFdy(hg)*B)*vR*.20);}')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.+.333*max(max(kLi.r,max(kLi.g,kLi.b)),max(fyr9.r,max(fyr9.g,fyr9.b)));');
};
export function init(g, land) {
  G = g; L = land; pools(); const q = new T.IcosahedronGeometry(1, 4); q.setAttribute('h9', h9 = new T.InstancedBufferAttribute(new Float32Array((BN + CN) * 4), 4).setUsage(T.DynamicDrawUsage));
  D = new T.InstancedMesh(q, lit(new T.MeshStandardMaterial({ roughness: .85 }), skin), BN + CN); D.material.userData.key = 'blister'; D.name = 'blister9'; D.instanceMatrix.setUsage(T.DynamicDrawUsage); D.frustumCulled = false; D.receiveShadow = true; D.visible = false; D.count = 0; G.E.scene.add(D);
  st = new T.InstancedMesh(new T.PlaneGeometry(1, 1, 1, 8).translate(0, .5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time, kS: U.sky, kSun: U.sun, nt: U.night }, ...STEAM }), SN); st.name = 'steam9'; st.frustumCulled = false; st.renderOrder = 4; st.visible = false; G.E.scene.add(st); /* where the streams run into the sea */
}
const calm = () => typeof document !== 'undefined' && !!document.body?.classList?.contains('steady');
/* how far a place is from the way between two others, on the map */
const off = (x, z, a, b) => { const X = b.x - a.x, Z = b.z - a.z, t = max(0, min(1, ((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z || 1))); return hyp(x - a.x - X * t, z - a.z - Z * t); };
/* a place in the melt near you, in front of the lens. Into spot: x, z, half as wide as the melt is there, how fast it runs */
function find(near, far) {
  const m = G.me.pos, c = G.E.cam.position, vx = m.x - c.x, vz = m.z - c.z, k = LAND.crater; let n = 0;
  for (const w of L.flows) for (let i = 8; i < w.length - 6; i++) { const q = w[i], d = hyp(q[0] - m.x, q[1] - m.z); if (d < near || d > far || (q[0] - c.x) * vx + (q[1] - c.z) * vz < 0 || random() * ++n > 1) continue; spot[0] = q[0]; spot[1] = q[1]; spot[2] = q[3]; spot[3] = Math.atan2(w[i + 1][0] - q[0], w[i + 1][1] - q[1]); }
  if (k && hyp(k.x - m.x, k.z - m.z) < k.r + 16 && random() * (n + 40) > n) { const a = random() * 6.283, r = k.r * .8 * sqrt(random()); spot[0] = k.x + sin(a) * r; spot[1] = k.z + cos(a) * r; spot[2] = 3; spot[3] = -9; return 2; } return n ? 1 : 0;
}
/* a blister in slot j (0 and 1 are the big ones, with a ring in the melt): r wide, bursts after d seconds, drifts towards a */
export function swell(j, x, z, y, r, d, a) { const b = bl[j]; Object.assign(b, { x, z, y, r, d, a, t: 0, n: random(), big: j < 2, open: 0 }); }
function burst(b) {
  const n = b.big ? 1 + (random() < .5 ? 1 : 0) : 0; EM.burst(b.x, b.y + b.r * .4, b.z, b.big ? 12 : 3, b.big ? { v: 1.5, up: 3.6, r: b.r * .6, life: 1.1, size: .016, hard: .5 } : { v: .6, up: 1.7, r: b.r * .5, life: .7, size: .010, hard: .4 });
  for (let i = 0; i < n; i++) { const c = cl.reduce((a, q) => (a.s <= q.s ? a : q)), a = random() * 6.283, v = .5 + 1.1 * random(); Object.assign(c, { x: b.x + sin(a) * b.r * .4, y: b.y + b.r * .4, z: b.z + cos(a) * b.r * .4, vx: sin(a) * v, vy: 2.6 + 1.8 * random(), vz: cos(a) * v, s: b.r * (.07 + .17 * random() ** 2), h: 1, n: random(), t: 0 }); }
}
export function step(dt) {
  if (!at) return; const now = U.time.value, me = G.me.pos, slow = calm() || !G.E.high ? 1.8 : 1; if (P[0].visible) { span(now); signs(); }
  /* sparks over burning ground, and small bubbles in it */
  if (P[0].visible) { let k = null, n = 0; for (const s of spots) { if (s.end < now || hyp(s.x - me.x, s.z - me.z) > 40) continue; if (now > s.t0 + .15 && s.end > now + .8 && random() * ++n < 1) k = s; if (random() < s.r * s.r * .85 * dt / slow) { const a = random() * 6.283, r = s.r * .95 * sqrt(random()), x = s.x + sin(a) * r, z = s.z + cos(a) * r; EM.one(x, H(x, z) + .08, z, random() - .5, 1 + 1.6 * random(), random() - .5, .5 + .8 * random(), .009 + .013 * random() ** 3, random() < .2 ? 1 : 0); } }
    if ((boil -= dt) < 0 && k) { boil = (.10 + .16 * random()) * slow; const j = 2 + (random() * (BN - 2) | 0), a = random() * 6.283, r = k.r * .8 * sqrt(random()), x = k.x + sin(a) * r, z = k.z + cos(a) * r; if (!(bl[j].d > 0)) swell(j, x, z, H(x, z) + .05, .07 + .09 * random(), .35 + .3 * random(), -9); } }
  if (!L.flows.length) st.visible = false; else {
    if ((next -= dt) < 0) { next = (1.3 + 2.4 * random()) * slow; const j = bl[0].d > 0 ? 1 : 0, k = bl[j].d > 0 ? 0 : find(3.5, 17); if (k) { const f = spot[3], e = k > 1 ? 0 : (random() - .5) * spot[2] * .9, x = spot[0] + cos(f) * e, z = spot[1] - sin(f) * e, r = k > 1 ? .5 + .6 * random() : min(spot[2] * .34, .20 + .26 * random()); let ok = off(x, z, me, G.E.cam.position) > 1.4; for (const b of G.beasts) if (!b.dead && b.K.dmg && hyp(b.x - me.x, b.z - me.z) < 16 && off(x, z, me, b) < 1.8) ok = false; if (ok) swell(j, x, z, k > 1 ? LAND.crater.y + .5 : H(x, z), r, (k > 1 ? 2.6 : 1.7) + .9 * random(), f); else next = .3; } }
    if ((spk -= dt) < 0) { spk = .09 * slow; if (find(0, 26)) { const x = spot[0] + (random() - .5) * spot[2] * 1.4, z = spot[1] + (random() - .5) * spot[2] * 1.4, y = spot[3] < -8 ? LAND.crater.y + .5 : H(x, z); EM.one(x, y + .1, z, (random() - .5) * .7, .7 + 1.5 * random(), (random() - .5) * .7, .9 + 1.4 * random(), .009 + .014 * random() ** 3, random() < .12 ? 1 : 0); } }
    if (had !== L.flows) { had = L.flows; ends = had.slice(0, SN).map(w => w.find(q => H(q[0], q[1]) < .12) || w[w.length - 1]); ends.forEach((e, i) => st.setMatrixAt(i, M4.makeTranslation(e[0], max(H(e[0], e[1]), 0) - .35, e[1]))); st.count = ends.length; st.instanceMatrix.needsUpdate = true; }
    if (st) st.visible = ends.some(e => hyp(e[0] - me.x, e[1] - me.z) < 110);
  }
  /* where the blisters and the clots are now */
  let n = 0; const put = (x, y, z, sx, sy, k, u, s, h) => { V1.set(x, y, z); V2.set(sx, sy, sx); D.setMatrixAt(n, M4.compose(V1, Q4, V2)); h9.setXYZW(n++, k, u, s, h); };
  for (let j = 0; j < BN; j++) { const b = bl[j], R = j < 2 ? BL.value[j] : null; if (b.d > 0) {
      b.t += dt; const u = b.t / b.d, e = min(1, u), g = e * e * (3 - 2 * e); if (b.a > -8) { b.x += sin(b.a) * .30 * dt; b.z += cos(b.a) * .30 * dt; b.y = H(b.x, b.z); }
      if (u >= 1 && !b.open) { b.open = 1; burst(b); } if (R) R.set(b.x, b.z, b.r * (.35 + .75 * g), .34 * g);
      if (u < 1 + .13 / b.d) { const s = b.r * (.22 + .78 * g) * (1 + .03 * sin(now * 11 + j) * g), v = b.open ? (b.t - b.d) / .13 : 0; EU.set(0, b.n * 6, 0); Q4.setFromEuler(EU); put(b.x, b.y - s * .10, b.z, s * (1 + .10 * v), s * (.40 + .32 * g) * (1 - .55 * v), b.big ? 0 : 2, g + .28 * v, b.n, 1); } else { b.d = 0; b.t = 0; b.f = R ? 1 : 0; } }
    else if (R && b.f) { b.t += dt; const v = b.t / 1.0; R.set(b.x, b.z, b.r * 1.1 + 1.5 * v, .75 * (1 - v) * (1 - v)); if (v >= 1) { b.f = 0; R.w = 0; } } }
  for (const c of cl) if (c.s > 0) { c.h = max(0, c.h - dt * .8); /* a dark skin closes over it while it flies */ if (!c.t) { c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const y = H(c.x, c.z); if (random() < dt * 22) EM.one(c.x, c.y, c.z, c.vx * .3, .3, c.vz * .3, .35 + .3 * random(), .009, 0); if (c.y < y + c.s * .3 && c.vy < 0) { if (hot(c.x, c.z)) { EM.burst(c.x, y + .05, c.z, 4, { v: .8, up: 1.8, r: .05, life: .6, size: .010, hard: .6 }); c.s = 0; continue; } c.t = .001; c.y = y + c.s * .3; } } else if ((c.t += dt) > 2.6) { c.s -= dt * .25; if (c.s <= 0) { c.s = 0; continue; } } if (c.t) { EU.set(0, c.n * 6, 0); Q4.setFromEuler(EU); } else Q4.setFromUnitVectors(UP, V1.set(c.vx, c.vy, c.vz).normalize()); put(c.x, c.y, c.z, c.s * (c.t ? 1.15 : .85), c.s * (c.t ? .55 : 1.1 + .22 * hyp(c.vx, c.vy, c.vz)), 1, 0, c.n, c.h); /* a drop in the air, a flat lump on the ground */ }
  D.count = n; if (D.visible = n > 0) { D.instanceMatrix.needsUpdate = true; h9.needsUpdate = true; }
}
export const clear = () => { if (!at) return; for (const s of spots) { s.t0 = s.end = -9; s.on = null; } span(U.time.value); for (const b of bl) b.d = b.t = b.f = 0; for (const c of cl) c.s = 0; for (const r of BL.value) r.w = 0; D.count = 0; D.visible = false; };
