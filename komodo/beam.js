// Light from the sky: a beam with a white core, torn flames round it and lightning that climbs it, the ring of fire, the cracks that cool, the ball of fire, a slow column, and a black sun.
// Three pictures (beam, ground, ball). Each is one draw call for everything of its kind that is on at that moment, made once at the start. Nothing is made during play, and nothing is done while nothing is on.
// The colour covers what is behind it, or it would be lost in front of a bright sky. The same number says to the night colours of engine.js how much of a pixel is light.
import * as T from 'three';
import { U, SUN } from './engine.js';
import { V, height, wet, clamp, mix, smooth, rnd, SIZE, N as GN, POND, SEA } from './island.js';
import * as DS from './dust.js';
import * as SH from './shots.js';
const { sin, cos, min, max, hypot: hyp, abs, floor, exp, PI } = Math;

/* ---- two small pictures, always the same ones ---- */
let q0 = 7; const lot = (a = 1, b) => { q0 = (q0 * 16807) % 2147483647; const r = q0 / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
/* noise that repeats at its edges. r and b: soft clouds, g: thin bright folds, a: fine and torn */
function noise9() {
  const S = 256, d = new Uint8Array(S * S * 4), wave = p => { const g = new Float32Array(p * p * 2); for (let i = 0; i < p * p; i++) { const a = lot(6.2832); g[i * 2] = cos(a); g[i * 2 + 1] = sin(a); } return (x, y) => { x *= p / S; y *= p / S; const i = x | 0, j = y | 0, f = x - i, e = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = e * e * e * (e * (e * 6 - 15) + 10), at = (a, b, s, t) => { const o = ((b % p) * p + (a % p)) * 2; return g[o] * s + g[o + 1] * t; }, A = at(i, j, f, e), B = at(i + 1, j, f - 1, e), C = at(i, j + 1, f, e - 1), D = at(i + 1, j + 1, f - 1, e - 1); return A + (B - A) * u + (C + (D - C) * u - A - (B - A) * u) * v; }; };
  const soft = l => { const w = l.map(wave); return (x, y) => { let s = 0, k = 1; for (const f of w) { s += f(x, y) * k; k *= .52; } return s; }; }, a = soft([4, 8, 16, 32]), b = soft([4, 8, 16]), c = soft([16, 32, 64]), r = [4, 8, 16, 32].map(wave);
  for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { let g = 0, k = .56, w = 1; for (const f of r) { const v = (1 - min(1, abs(f(x, y)) * 2.1)) ** 2; g += v * k * w; w = .35 + .65 * v; k *= .5; } d[o] = clamp(a(x, y) * .78 + .5) * 255; d[o + 1] = clamp(g * 1.05) * 255; d[o + 2] = clamp(b(x, y) * .82 + .5) * 255; d[o + 3] = clamp(c(x, y) * .80 + .5) * 255; }
  const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/* cracks: arms like lightning with branches, two different ones. Each has two numbers: how far a point is from the next crack, and how late the crack gets there */
const FARD = .075;
function cracks9() {
  const S = 512, d = new Uint8Array(S * S * 4).fill(255), F = new Float32Array(S * S);
  for (let v = 0; v < 2; v++) {
    const l = [], walk = (x, y, a, len, s, deep, w) => { const n = Math.ceil(len / .020); let b = a, c = lot(-.35, .35); for (let i = 0; i < n; i++) { c = c * .86 + lot(-.17, .17); b = mix(b, a, .06) + c * .30; const k = b + lot(-.85, .85), q = len / n * lot(.7, 1.3), X = x + cos(k) * q, Y = y + sin(k) * q, u = 1 - i / n; l.push([x, y, X, Y, s, s + q, w * u ** .55]); s += q; x = X; y = Y; if (deep > 0 && i > 1 && i < n - 2 && lot() < (deep > 1 ? .085 : .06)) walk(x, y, b + (lot() > .5 ? 1 : -1) * lot(.45, 1.15), len * u * lot(.30, .62), s, deep - 1, w * u ** .55 * .72); } };
    const m = 7 + v; for (let i = 0; i < m; i++) { const a = (i + lot(-.28, .28)) / m * 6.2832 + v; walk(cos(a) * .03, sin(a) * .03, a, lot(.62, .92), .03, 2, 1); }
    F.fill(9); for (const [x, y, X, Y, s0, s1, w] of l) { const A = floor((min(x, X) - FARD) * S / 2 + S / 2), B = Math.ceil((max(x, X) + FARD) * S / 2 + S / 2), C = floor((min(y, Y) - FARD) * S / 2 + S / 2), D = Math.ceil((max(y, Y) + FARD) * S / 2 + S / 2), dx = X - x, dy = Y - y, L = dx * dx + dy * dy || 1e-9; for (let j = max(0, C); j < min(S, D); j++) for (let i = max(0, A); i < min(S, B); i++) { const px = (i + .5) / S * 2 - 1, py = (j + .5) / S * 2 - 1, u = clamp(((px - x) * dx + (py - y) * dy) / L), e = hyp(px - x - dx * u, py - y - dy * u) + (1 - w) * .011, o = j * S + i; if (e < F[o] && e < FARD) { F[o] = e; d[o * 4 + v * 2] = e / FARD * 255; d[o * 4 + v * 2 + 1] = clamp((s0 + (s1 - s0) * u) / 1.3) * 255; } } }
  }
  const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---- what all three share ---- */
const GROUND = `uniform sampler2D hT;uniform vec4 pond;uniform float sea;float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${GN})),0).r;}
float gr(vec2 w){vec2 q=(w/${SIZE}.+.5)*${GN}.;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float h=mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+1),f.x),f.y);return h;}float wy(vec2 w){return max(sea,distance(w,pond.xy)<pond.w?pond.z:-99.);}float gy(vec2 w){return max(gr(w),wy(w));}`;
const COMMON = `uniform sampler2D nz;uniform float t,nt,lo,calm;float LD;vec4 N(vec2 u,float f){return textureLod(nz,u,max(0.,LD+log2(f)));}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/* the white that goes with a colour: warm, but cool in blue fire, or it turns grey */
vec3 hw(vec3 c){return mix(vec3(1.,.94,.80),vec3(.80,.94,1.),smoothstep(.20,.50,c.b-c.r));}
/* the night colours of engine.js read the coverage as brightness. A thin flame must not say more than it gives, or the sky behind it stays as bright as by day */
float mark(vec3 o,float a){return mix(a,min(a,.34*max(o.r,max(o.g,o.b))),nt);}
/* a colour that burns: dark red, orange, yellow, white */
vec3 fire(float h){return mix(mix(vec3(.24,.010,.0),vec3(1.95,.40,.045),smoothstep(.04,.46,h)),vec3(5.6,3.9,1.7),smoothstep(.42,1.,h))*smoothstep(.015,.14,h);}`;

/* ---- 1: the beam. A card that turns to the lens, on which two shells of flame, the core and the threads are worked out as if it were round, and a real ring of flames round its foot ----
   iA: foot, radius. iB: top, how far it has come down. iC: colour, light. iD: second colour, a number of its own. iE: how wide (thins to a thread), flames at the foot, how much of them stands in front, 0 quick 1 slow. iF: from the sky or between two points, torn, threads, core */
const VS1 = `attribute vec4 iA,iB,iC,iD,iE,iF;varying vec4 p;flat varying vec4 c,d,e,f;flat varying vec3 l;varying vec3 wp;${GROUND}
void main(){float r=iA.w;vec3 A=iA.xyz,ax=iB.xyz-A;float L=max(length(ax),.01);ax/=L;float LL=L/r;c=iC;d=iD;e=iE;f=iF;l=vec3(LL,iB.w,iE.w>.5?1.:pow(max(1.,r/.8),.75));vec3 P;
 if(position.z<.5){float s=position.y,y=mix(-1.6,LL+1.6,s*s*.6+s*.4),fl=iE.y*exp(-max(y,0.)*.50),wd=(1.95+1.9*fl)*mix(.42,1.,iE.x);if(iF.x<.9)r*=mix(1.,iF.x,clamp(y/LL,0.,1.));P=A+ax*y*iA.w;vec3 sd=cross(ax,cameraPosition-P);sd/=max(length(sd),1e-4);P+=sd*position.x*wd*r;p=vec4(position.x*wd,y,(P.y-gy(P.xz))/r,position.x*.45);}
 else{if(iE.y<.02){gl_Position=vec4(2.,2.,2.,1.);return;}float a=position.x*6.2832,v=position.y;vec2 w=vec2(cos(a),sin(a)),o=normalize(cameraPosition.xz-A.xz+1e-4);float R=(.80+1.35*pow(v,1.25))*mix(.75,1.,min(iE.y,1.));P.xz=A.xz+w*R*r;P.y=gy(P.xz)-.04+v*2.7*iE.y*r;p=vec4(position.x,v,dot(w,o),1.);}
 wp=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const FS1 = `varying vec4 p;flat varying vec4 c,d,e,f;flat varying vec3 l;varying vec3 wp;uniform vec4 me;${COMMON}
void main(){float sd=d.w,slow=e.w,T=t*mix(1.,.55,calm)*mix(1.,.16,slow)+sd*31.,al=0.,co9=0.;vec3 c1=c.rgb,c2=d.rgb,o=vec3(0.);
if(p.w<.5){float x=p.x,y=p.y,LL=l.x,W=e.x,up=max(y,0.),px=max(fwidth(x),1e-5);LD=log2(px*256.);
 float ft=e.y*exp(-up*.52),ba=N(vec2(up*.045-T*.50,sd),.05).b-.5,bb=N(vec2(up*.045-T*.58,sd+.41),.05).r-.5,wo=mix(ba,bb,smoothstep(-.5,.5,x))*f.y;
 float w=(1.+.95*ft+.80*wo)*mix(.30,1.,W),X=x/w,ax=abs(X),an=ax<.96?asin(X):sign(X)*(1.287+(ax-.96)*1.45);
 float F=l.z;/* the flames: two shells. Dark and deep where they are thin, bright along the torn edges, and thin bright folds in between */
 for(int i=0;i<2;i++){float k=float(i);if(k<.5&&lo>.5)continue;vec2 u=vec2((k>.5?an:3.1416-an)*.3183*F+sd*3.7+(k-.5)*T*.15,up*.066*F-T*(.78+.20*k));vec4 m=N(u*vec2(.5,.62)+vec2(.13,.3-T*.13),.28*F);u+=(m.rb-.5)*vec2(.46,.28);
  vec4 n=N(u,.32*F),g=N(u*vec2(2.,1.5)+m.gr*.16+vec2(0.,-T*.30),.64*F),s=N(vec2((k>.5?an:3.1416-an)*1.35*F+(m.r-.5)*.62+(g.r-.5)*.20+sd*5.,up*.105*F-T*1.35+(m.b-.5)*.26),1.35*F*(ax<.96?1./sqrt(1.-ax*ax*.97):1.45));
  /* st: thin strands that run along it, 0 a gap, 1 bright. The slow column has none */
  float st=mix(clamp(s.a*.80+g.a*.45-.125,0.,1.),.5,slow),q=n.r*.78+g.r*mix(.42,.30,slow)-mix(.10,.05,slow)+mix(.17,.26,slow)*(1.-ax*ax)+.46*(st-.5)*f.y*(.45+.55*smoothstep(.1,.95,ax)),th=.50+mix(.10,.32,f.y)*smoothstep(.45,1.5,ax)+(1.-W)*.55-.10*ft-.20*slow*(1.-ax),dn=q-th,bd=smoothstep(.0,.10,dn),ed=bd*(1.-smoothstep(.02,.17,dn)),fo=mix(g.g*g.g*g.g*.55+s.g*s.g*s.g*1.25*smoothstep(.35,.62,g.r),g.g*g.g*g.g,slow)*smoothstep(.0,.2,dn);
  float bo=m.b+.62*(ax-.74)+.12*wo;vec3 kc=mix(c1,c2,mix(smoothstep(.44,.68,bo+.36*(st-.5)),smoothstep(.52,.585,bo),slow)),k2=kc*kc,kb=mix(k2*1.25,kc,.35+.15*nt);float lu=smoothstep(.06,.60,dn+.22*(n.b-.5));
  /* deep and saturated in the gaps, bright and full of colour in the strands, white only in thin lines */
  vec3 fa=mix(k2*kc*mix(.95,.55,nt),mix(k2,kc,mix(.36,.46,nt))*mix(2.6,2.4,nt),smoothstep(.12,.72,lu*.45+(st-.5)*1.25+.32)),q3=mix(fa,kb*(mix(.62,.36,nt)+mix(1.5,.95,nt)*lu),slow)+mix(kc,hw(kc),.16)*(ed*mix(1.25,.85,nt)*f.y*mix(.35+1.3*st,1.,slow))+mix(kc,hw(kc),mix(.34,.22,slow))*fo*2.6;float a=bd*mix(k>.5?.74:.60,k>.5?.93:.85,nt);o=mix(o,q3*(k>.5?1.:.60),a);al+=(1.-al)*a;}
 /* the core: thin, never quite straight, and light runs down in it */
 float x0=((N(vec2(up*.040+T*.42,sd+.63),.05).r-.5)*.60+(N(vec2(up*.16+T*1.1,sd+.13),.16).b-.5)*.20)*f.y*(1.-.7*ft),rn=N(vec2(up*.13+T*1.9,sd+.21),.14).r,cw=(.062+.17*max(0.,rn-.34)+.10*ft)*mix(.55,1.,W)*mix(1.,3.4,slow)*f.w,D=abs(x-x0)/max(cw,px*.7),st=N(vec2(x*.75+sd,up*.030+T*1.25),.8).g,hot=exp(-D*D*.7),ha=exp(-D*mix(.40,1.15,slow));co9=hot;
 vec3 wh=mix(c1,vec3(1.,.97,.92),mix(.88,.22,slow));o=mix(o,wh*(3.0+5.2*st*rn*1.6)*mix(1.,.46,slow),hot*mix(1.,.86,slow));al=max(al,hot*mix(1.,.90,slow));if(slow>.5){vec2 mq=vec2(an*1.9+sd*7.,up*1.15-T*3.4),mi=floor(mq);float mh=hs(mi+3.),md=length((fract(mq)-vec2(.2+.6*mh,.2+.6*hs(mi+9.)))*vec2(1.,.8)),mo=smoothstep(.13,.02,md)*step(.62,mh)*smoothstep(1.3,.6,ax);o+=mix(c2,vec3(1.),.5)*mo*2.4;al+=(1.-al)*mo*.6;}vec3 gl=mix(c1,wh,.18+.5*ha)*ha*(.34+1.5*st*st)*mix(1.,.7,slow);o+=gl;al+=(1.-al)*(ha*ha*.55+.05*ha);
 /* the threads */
 if(f.z>.01){float n9=lo>.5?1.:3.;for(float i=0.;i<n9;i++){float tk=floor(T*mix(15.,5.,calm)+i*.37),h1=hs(vec2(tk,i+sd*9.)),h2=hs(vec2(i*3.7,tk+sd)),ph=i*2.09+h1*2.6+up*(.50+.30*h2),jx=(sin(ph)*w*1.06+(N(vec2(up*.12+h1*7.,h2),.12).r-.5)*1.05+(N(vec2(up*.52+h2*5.,h1),.52).r-.5)*.46)*mix(.66,1.,step(.5,f.x)),dd=abs(x-jx)*.66,sg=smoothstep(.44,.60,N(vec2(up*.050+h1*3.,h2*5.+i*.31),.05).b)*(cos(ph)>0.?1.:.42),lw=max(.016,px*.75),b=smoothstep(lw,lw*.2,dd)*2.6;float gw=smoothstep(lw*7.,.0,dd);b*=sg*f.z;gw*=gw*sg*f.z*.55;o+=mix(c2,vec3(1.,.96,.9),.75)*b*1.8+mix(c1,c2,.6)*gw;al+=(1.-al)*min(1.,b*.55+gw*.25);}}
 /* both ends, the way down, and soft where it meets the ground */
 float g=mix(1.,smoothstep(-.02,.42,p.z),smoothstep(.0,.9,abs(x-x0)-cw*1.4))*smoothstep(.45,.27,abs(p.w)),top=f.x>.9?1.-smoothstep(.50,1.,y/LL):smoothstep(LL+1.0,LL-.3,y),hd=LL*(1.-l.y);top*=f.x>.9||slow>.5?smoothstep(-1.5,-.3,y):smoothstep(-.75,-.05,y);o*=1.+1.2*smoothstep(3.5,.0,abs(y-hd-1.5))*step(.01,hd);g*=top*smoothstep(hd-.3,hd+2.2,y);o*=g;al*=g;}
else{/* the crown: a wreath of flames that lean outwards, with thin threads of light in it. Thin at the outline, or it looks like a glass */
 float v=p.y,fr=p.z,af=abs(fr);LD=log2(max(fwidth(p.x),1e-5)*256.);float Fc=floor(3.*l.z+.5);vec2 u=vec2(p.x*Fc+sd+T*.03,v*.34-T*.80);vec4 m=N(u*vec2(1.,.5)+.37,Fc);u+=(m.rb-.5)*vec2(.34,.22);vec4 n=N(u,Fc),g=N(u*vec2(2.,1.2)+vec2(.2,-T*.3),Fc*2.),h=N(vec2(p.x*floor(8.*l.z)+sd+m.r*.5,v*.16-T*.45),8.*l.z);float q=n.r*.86+g.r*.34+.46*(1.-v)*(1.-v)-.60*v,dn=q-.60-(1.-e.x)*.4,bd=smoothstep(.0,.16,dn),ed=bd*(1.-smoothstep(.03,.22,dn)),fo=pow(h.g,2.6)*smoothstep(1.,.1,v)*smoothstep(-.10,.15,dn);
 vec3 kc=mix(c1,c2,smoothstep(.25,.75,n.b+.40*v));o=mix(kc*kc*(mix(.60,.30,nt)+1.8*max(dn,0.)),mix(kc,hw(kc),.40*(1.-v))*2.3,smoothstep(.22,.75,dn*(1.3-v)))+mix(kc,hw(kc),mix(.20,.30,nt))*fo*2.8+kc*ed*1.1;float a=min(1.,bd*mix(.72,.92,nt)+fo*.5)*smoothstep(.02,.42,af)*(fr>0.?mix(1.,e.z,smoothstep(.0,.5,fr)):1.)*smoothstep(-.02,.20,v)*smoothstep(1.,.72,v);o*=a;al=a*mix(.9,.97,nt);}
/* whoever stands in a beam between two points, or behind it, can still be seen. How wide it is stays the same */
if(f.x<.9&&slow<.5){vec3 v9=wp-cameraPosition,m9=me.xyz+vec3(0.,me.w*.28,0.)-cameraPosition;float z9=length(v9);v9/=z9;float y9=dot(m9,v9),k9=smoothstep(1.45,.55,length(m9-v9*y9)/me.w)*smoothstep(-1.4,-.4,(y9-z9)/me.w);k9=1.-k9*mix(.70,.42,co9);o*=k9;al*=k9;}
o*=c.w;al=min(1.,al*min(1.,c.w*1.6));if(al<.004&&max(o.r,max(o.g,o.b))<.004)discard;gl_FragColor=vec4(o,al);}`;

/* ---- 2: the ground. A round net that lies on the land, and a low wall of flames on the front of the ring ----
   iA: x, z, radius of the net, a number of its own. iC: colour, light on the ground. iD: second colour, radius of the ring. iE: strength of the ring, height of its flames, radius of the cracks (-1: the spot under a beam between two points), how far they have come. iF: heat of the cracks, how much of them is left, glowing veins, radius of the crater */
const VS2 = `attribute vec4 iA,iC,iD,iE,iF;varying vec4 p;varying float nf,wd;flat varying vec4 c,d,e,f;flat varying vec2 l;uniform sampler2D nz;uniform float t;${GROUND}
void main(){c=iC;d=iD;e=iE;f=iF;float a=position.x*6.2832,b=.03,R;vec2 w=vec2(cos(a),sin(a)),P;l=vec2(iA.w,iA.z);
 if(position.z<.5){R=position.y*iA.z;P=iA.xy+w*R;p=vec4(w*R,position.x,0.);}
 else{if(iE.x<.01||iE.y<.01){gl_Position=vec4(2.,2.,2.,1.);return;}float j=textureLod(nz,vec2(position.x*3.+iA.w,.31),0.).r-.5,k=textureLod(nz,vec2(position.x*9.+iA.w,t*.9),0.).r;float a9=textureLod(nz,vec2(position.x*4.+iA.w,.7),0.).a;R=iD.w*(1.+.07*j+.09*max(0.,.45-abs(2.*a9-1.)))+position.y*iE.y*.60;P=iA.xy+w*R;b=position.y*iE.y*(.35+1.3*k);p=vec4(w*R,position.x,1.+position.y);}
 float g0=gr(P),g1=wy(P);wd=g1-g0;vec4 m=viewMatrix*vec4(P.x,max(g0,g1)+b,P.y,1.);nf=smoothstep(.5,3.2,-m.z);m.z+=position.z<.5?.10+.004*length(m.xyz):.05;gl_Position=projectionMatrix*m;}`;
const FS2 = `varying vec4 p;varying float nf,wd;flat varying vec4 c,d,e,f;flat varying vec2 l;uniform sampler2D ck;${COMMON}
void main(){float sd=l.x,al=0.,we=smoothstep(.02,.16,wd),dry=1.-we;vec3 o=vec3(0.),c1=c.rgb,c2=d.rgb,fm=vec3(.62,.70,.72)*mix(1.,.40,nt)+.30*c1;float R=d.w,r=length(p.xy),px=max(fwidth(r),1e-4),T=t*mix(1.,.6,calm);LD=log2(px*256.);float th=p.z,j=N(vec2(th*3.+sd,.31),3./max(r,.3)*.16).r-.5;
if(p.w<.5){
 /* light that lies on the ground */
 float gl=c.w*mix(.55,1.,nt)*exp(-r*r/(l.y*l.y*.085))*(.70+.6*N(p.xy*.07+sd,.07).r);o+=c1*gl;al+=min(.30,gl*.30);if(e.z<-.5){float sp=r/(l.y*.10)*(1.+.9*(N(p.xy*.22+vec2(T*.6,-T*.4),.22).r-.5)),h9=exp(-sp*sp*4.2)*e.w,h8=exp(-sp*sp*.42)*e.w*(.45+1.1*N(p.xy*.35-T*.5,.35).g);o+=hw(c1)*h9*2.6+mix(c1*c1,c1,.4)*h8*1.8;al+=(1.-al)*min(1.,h9*.85+h8*.35);}
 /* the ring: a jagged front, tongues behind it, and faint streaks. The middle stays free */
 if(e.x>.01){float Re=R*(1.+.07*j+.09*max(0.,.45-abs(2.*N(vec2(th*4.+sd,.7),.6/max(r,.3)).a-1.))),D=r-Re,wd=.035+.020*R,sk=N(vec2(th*7.+sd,r*.05-T*.5),1.1/max(r,.3)).g,s2=N(vec2(th*18.,r*.09-T*.8),2.9/max(r,.3)).g,ln=exp(-abs(D)/wd)*smoothstep(wd*2.,.0,D)*(.80+1.2*smoothstep(.12,.62,s2+.5*sk)),tl=D<0.?exp(D/(.10*R+.12))*(.30+1.7*sk):0.,fa=D<0.?exp(D/(.34*R+.1))*sk*sk*s2*2.4:0.;vec3 kr=mix(c1,c2,smoothstep(.44,.54,N(vec2(th*4.+sd,.77),.6/max(r,.3)).b));kr=mix(kr,kr*kr*1.3,.65);vec3 q=mix(kr,hw(kr),.02+.20*ln*ln)*ln*mix(1.55,2.4,nt)+mix(c1,c2,smoothstep(.2,.8,sk))*tl*1.9+mix(c1,c2,s2)*fa*1.3;q=mix(q,fm*(ln*1.1+tl*.8+fa*.3),we);float a=min(1.,ln*.8+tl*.45+fa*.30)*e.x;o=o*(1.-a)+q*e.x;al+=(1.-al)*a;}
 /* the crater: black crust, and thin veins that glow in it */
 if(f.w>.05&&r<f.w*1.5&&dry>.01){float u=r/f.w;vec4 n=N(p.xy*.13+sd,.13),g=N(p.xy*.17+n.rb*.20+sd*2.,.17),h=N(p.xy*.33+g.rb*.12,.33);float ed=u+(n.r-.5)*.75+(g.a-.5)*.30,in9=smoothstep(1.02,.62,ed),v=smoothstep(.48,.92,g.g)*(1.15-.55*u)+smoothstep(.62,.98,h.g)*.30,H=f.z*(v*1.05*smoothstep(1.15,.70,ed)+.26*exp(-u*u*6.)*f.z*f.z*(.4+1.2*g.r));vec3 q=fire(clamp(H,0.,1.))*in9;float a=max(in9*.80,smoothstep(1.28,.80,ed)*.40)*min(1.,f.y*1.4)*dry;q*=dry;o=o*(1.-a)+q*f.y;al+=(1.-al)*max(a*mix(1.,.30,nt),min(1.,max(q.r,q.g)*1.4)*f.y);}
 /* the cracks */
 if(f.y>.01&&e.z>.1&&dry>.01){float ca=cos(sd*6.2832),sa=sin(sd*6.2832);vec2 u=mat2(ca,sa,-sa,ca)*p.xy/e.z;if(max(abs(u.x),abs(u.y))<.99){vec4 k=texture2D(ck,u*.5+.5);vec2 q=fract(sd*7.)<.5?k.rg:k.ba;float dd=q.x*${FARD}+(N(p.xy*1.1,1.1).a-.5)*.006,s=q.y*1.3,on=smoothstep(e.w,e.w-.06,s)*dry,pw=max(.0048,px/e.z*.8),ln=smoothstep(pw*1.5,pw*.25,dd)*on,gw=exp(-max(dd,0.)*125.)*on,ht=clamp(f.x*(1.32-.70*s)+.12*(N(p.xy*.3+T*.1,.3).r-.5),0.,1.),tip=smoothstep(.10,.0,abs(e.w-s))*step(e.w,1.25);vec3 h=fire(ht)*(1.+tip);float dk=smoothstep(.015,.004,dd)*on*.82*f.y;o=o*(1.-dk)+(h*ln*1.2+mix(fire(ht*.55),c1*ht,.35)*gw*.62*ht)*f.y;al+=(1.-al)*max(dk*mix(.96,.35,nt),(ln*ht+gw*ht*.35)*f.y);}}
}else{float v=p.w-1.;vec2 u=vec2(th*6.+sd,v*.22-T*1.5);vec4 n=N(u,1./max(r,.3)),g=N(u*vec2(3.,1.)+n.rb*.2,3./max(r,.3));float q=n.r*.6+g.r*.5-v*.75,b=smoothstep(.22,.50,q)*smoothstep(1.,.7,v);vec3 kw=mix(c1,c2,smoothstep(.44,.56,n.b));o=mix(mix(kw,kw*kw*1.25,.45),hw(kw),.22*(1.-v)*(1.-v))*b*mix(.88,1.,nt)*(1.1+1.5*(1.-v)*(1.-v)+1.8*g.g*g.g)*e.x*nf;o=mix(o,fm*b*1.3*e.x*nf,we);al=b*mix(.88,.93,nt)*min(1.,e.x*1.4)*nf;}
if(p.w<.5){float q=mix(.35,1.,nf);o*=q;al*=q;}al=min(al,1.);if(al<.004&&max(o.r,max(o.g,o.b))<.004)discard;gl_FragColor=vec4(o,al);}`;

/* ---- 3: the ball. A dome of white fire that tears open into clouds with holes, or a black sun with a burning rim ----
   iA: middle, radius. iC: colour, light. iD: second colour, a number of its own. iE: age 0 to 1, 0 dome 1 black sun, height of the ground, how much it covers */
const VS3 = `attribute vec4 iA,iC,iD,iE;varying vec4 p;flat varying vec4 c,d,e;flat varying vec3 X,Y,Z;
void main(){c=iC;d=iD;e=iE;vec3 C=iA.xyz,z=normalize(cameraPosition-C),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);X=x;Y=y;Z=z;vec2 q=position.xy*2.35;vec3 P=C+(x*q.x+y*q.y)*iA.w;p=vec4(q,iA.w,P.y);vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;if(iE.y>.5)gl_Position.z=min(gl_Position.z,gl_Position.w*.99998);}`;
const FS3 = `varying vec4 p;flat varying vec4 c,d,e;flat varying vec3 X,Y,Z;${COMMON}
float arch(vec2 q,float a,float w,float h){vec2 k=vec2(cos(a),sin(a)),b=vec2(dot(q,vec2(-k.y,k.x)),dot(q,k)-.97);float s=length(b/vec2(w,h))-1.;return b.y>-.05?abs(s)*min(w,h):1.;}
void main(){vec2 q=p.xy;float r=length(q),sd=d.w,u=e.x,sun=e.y,T=t*mix(1.,.5,calm)*mix(1.,.30,sun),a=atan(q.y,q.x)*.15915,al=0.,px=max(fwidth(r),1e-5);LD=log2(px*256.);vec3 o=vec3(0.),c1=c.rgb,c2=d.rgb,hot=hw(c1)*vec3(1.,.99,.94);
 /* the edge is never a clean circle */
 float un=(N(vec2(a*3.+sd,T*.10),.5).r-.5)*.26*(1.-sun)*(.5+u)+(N(vec2(a*8.+sd,T*.3),1.3).r-.5)*.05*(1.-sun),rr=r/(1.+un),uf=u*.75,gone=mix(1.-smoothstep(.34,.70,uf),1.,sun);
 /* flames that stand off the edge */
 vec4 n=N(vec2(a*4.+sd,r*.20-T*.42),.7),g=N(vec2(a*9.+sd+n.r*.3,r*.34-T*.75),1.5);float ol=(rr-.965)/mix(.62,1.05,sun),fl=mix(n.r*.62+g.r*.45+g.g*.22,n.r*1.05+g.r*.50+g.g*.30-.42,sun)-ol*mix(1.05,1.25,sun)-uf*uf*.45*(1.-sun),bd=smoothstep(.10,.55,fl)*smoothstep(.90,.99,rr)*gone,ha=exp(-max(rr-1.,0.)*mix(3.0,2.6,sun))*smoothstep(.93,1.02,rr)*smoothstep(2.32,1.5,r);
 o=mix(mix(c1*.9,c2*1.5,smoothstep(.1,.5,fl)),mix(hot,c1,.34)*3.4,smoothstep(.40,.95,fl))*bd;al=bd*.85;float hk=ha*mix(.42*(1.-uf),.95,sun);o+=mix(c1*vec3(1.,.72,.6),c2,ha*.5)*hk;al+=(1.-al)*hk*mix(.50,.22,sun);
 o*=mix(1.,1.45*(1.-u),sun);al*=mix(1.,1.-u,sun);al=mark(o*c.w,al);
 /* fire that arches out of the edge of the sun */
 if(sun>.5){float b=0.,w=max(.0045,px);for(float i=0.;i<4.;i++){float h1=hs(vec2(i,floor(sd*9.))),h2=hs(vec2(i+5.,floor(sd*9.))),gr=.72+.28*sin(T*.7+i*2.),dd=arch(q+(n.rb-.5)*.10+(g.rb-.5)*.05,i*1.57+h1*1.2+.35,(.07+.12*h2)*gr,(.13+.26*h1)*gr);b+=smoothstep(w*2.4,w*.3,dd)+smoothstep(.06,.0,dd)*.30;}b*=smoothstep(.96,1.03,r)*(.35+1.1*g.r)*(1.-u);o+=mix(c2,hot,.45)*b*3.0;al+=(1.-al)*min(1.,b*.8);}
 if(sun<.5){if(rr<1.03){vec3 nn=vec3(q/(1.+un),sqrt(max(0.,1.-rr*rr))),W=X*nn.x+Y*nn.y+Z*nn.z;vec2 v=W.xz/(1.25+W.y)*mix(.62,.50,u)+sd;vec4 m=N(v*.8+vec2(T*.03,0.),.5);v+=(m.rb-.5)*.08;vec4 k=N(v*.9+vec2(0.,T*.05),.6),j=N(v*2.3+.3+k.r*.05-vec2(0.,T*.08),1.5),i=N(v*5.1+j.r*.05,3.3);
   float x=k.b*.50+j.r*.34+i.b*.16,fi=i.g*.6+j.g*.4,h=1.50-1.90*smoothstep(0.,.66,u)+(x-.50)*3.0*(.35+.65*smoothstep(.02,.25,u))+.50*smoothstep(.45,1.,rr)*smoothstep(.18,.6,u)+(fi-.35)*.35*smoothstep(.1,.3,u);
   /* it cools like hot matter: white, its own colour, deep and dark, soot. Blue fire has a blue black soot */
   float cb=smoothstep(.10,.45,c1.b-c1.r);vec3 f=mix(vec3(.060,.046,.040),vec3(.026,.036,.064),cb)*(.6+.9*j.r);f=mix(f,c1*c1*mix(vec3(1.,.62,.5),vec3(.45,.60,1.1),cb)*.40,smoothstep(-.45,.25,h));f=mix(f,mix(c1*c1,c1,.40)*1.7,smoothstep(.05,.75,h));f=mix(f,hot*4.6,smoothstep(.70,1.15,h));
   float s=smoothstep(1.03,.96,rr)*(1.-smoothstep(.60,.95,u+(.5-x)*.5));/* at night it tears with a sharper edge and never gets thin: a thin cloud would say that the ground behind it is light */
   s=mix(s,smoothstep(.25,.75,s),nt);o=mix(o,f,s);al=max(al*(1.-s),s*mix(.98,.70,smoothstep(.4,.9,u)*(1.-nt)));}}
 else{float in9=smoothstep(1.012,.985,r);o*=1.-in9;al=mix(al,1.,in9);float rm=exp(-abs(r-1.004)/(r<1.004?.0065:.014+.050*n.r*n.r))*(.45+1.6*n.g+.8*n.b*n.b)*(1.-u);o+=mix(c2,hot,.62)*rm*6.0;al+=(1.-al)*min(1.,rm*1.4);}
 /* its foot is round and torn, never a straight cut */
 float gd=1.;if(sun<.5){vec4 z9=N(vec2(q.x*.75+sd,q.y*.45-T*.12),.75),y9=N(vec2(q.x*2.1+sd+z9.r*.2,q.y*1.2-T*.25),2.1);gd=smoothstep(-.09,.14,(p.w-e.z)/p.z-.20*q.x*q.x+(z9.r-.5)*.27+(y9.r-.5)*.15);}o*=c.w*gd;al*=min(1.,c.w)*mix(gd,smoothstep(.30,.60,gd),nt)*e.w;if(sun<.5)al=mix(al,mix(mark(o,al),al,smoothstep(.90,.975,al)),nt);if(al<.004&&max(o.r,max(o.g,o.b))<.004)discard;gl_FragColor=vec4(o,min(al,1.));}`;

/* ---- the pools ---- */
const NB = 8, NG = 10, NO = 4, SHARE = { me: U.me, hT: { value: null }, pond: { value: new T.Vector4(0, 0, -99, 0) }, sea: { value: 0 }, nz: { value: null }, ck: { value: null }, t: { value: 0 }, nt: { value: 0 }, lo: { value: 0 }, calm: { value: 0 } };
let E, fx, B, F, O, on = 0, nb = 0, ng = 0, no = 0;
const geo = (P, I, names, n) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.a9 = names.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = 1; return g; };
const net = (P, I, nx, ny, f, part) => { const o = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(...f(i / nx, j / ny), part); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } };
function mesh(g, vs, fs, order) { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, uniforms: SHARE, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; E.scene.add(m); return m; }
export function init(e, f, hT) {
  E = e; fx = f; q0 = 7; SHARE.hT.value = hT; SHARE.nz.value = noise9(); SHARE.ck.value = cracks9();
  let P = [], I = []; net(P, I, 4, 26, (x, y) => [x * 2 - 1, y], 0); net(P, I, 30, 5, (x, y) => [x, y], 1); B = mesh(geo(P, I, ['iA', 'iB', 'iC', 'iD', 'iE', 'iF'], NB), VS1, FS1, 5);
  P = []; I = []; net(P, I, 56, 22, (x, y) => [x, y ** 1.25], 0); net(P, I, 96, 2, (x, y) => [x, y], 1); F = mesh(geo(P, I, ['iA', 'iC', 'iD', 'iE', 'iF'], NG), VS2, FS2, .5);
  P = []; I = []; net(P, I, 1, 1, (x, y) => [x * 2 - 1, y * 2 - 1], 0); O = mesh(geo(P, I, ['iA', 'iC', 'iD', 'iE'], NO), VS3, FS3, 5);
}
export const parts = () => [B, F, O];
const put = (a, i, x, y, z, w) => { const o = i * 4, r = a.array; r[o] = x; r[o + 1] = y; r[o + 2] = z; r[o + 3] = w; };
/* one beam in this picture */
const gold = c => (c[0] > c[1] + .05 && c[1] > .5 ? c[1] * .84 : c[1]);
function addB(ax, ay, az, r, bx, by, bz, down, c1, k, c2, s, w, crown, front, slow, sky, torn, thread, core) { if (nb >= NB) return; const g = B.geometry.a9, i = nb++; put(g[0], i, ax, ay, az, r); put(g[1], i, bx, by, bz, down); put(g[2], i, c1[0], gold(c1), c1[2], k); put(g[3], i, c2[0], gold(c2), c2[2], s); put(g[4], i, w, crown, front, slow); put(g[5], i, sky, torn, thread, core); }
function addF(x, z, R, s, c1, glow, c2, ring, rk, rh, cr, grow, heat, left, vein, crater) { if (ng >= NG) return; const g = F.geometry.a9, i = ng++; put(g[0], i, x, z, R, s); put(g[1], i, c1[0], gold(c1), c1[2], glow); put(g[2], i, c2[0], gold(c2), c2[2], ring); put(g[3], i, rk, rh, cr, grow); put(g[4], i, heat, left, vein, crater); }
function addO(x, y, z, r, c1, k, c2, s, u, sun, gy, cover) { if (no >= NO) return; const g = O.geometry.a9, i = no++; put(g[0], i, x, y, z, r); put(g[1], i, c1[0], gold(c1), c1[2], k); put(g[2], i, c2[0], gold(c2), c2[2], s); put(g[3], i, u, sun, gy, cover); }

/* ---- what is going on ---- */
export const GOLD = [1, .60, .12], PALE = [1, .86, .42], CORN = [1, .78, .24], FALL = .055;
/* a second colour for the torn edges when there is none: white on blue, gold on everything else */
export const rim = c => (c[2] > .8 && c[0] < .55 ? [.72, .92, 1] : c[1] > .5 && c[0] > .9 ? CORN : [1, .74, .26]);
const AZUR = [.16, .50, 1], steady = () => document.body.classList.contains('steady'), GAP = .10, BALL = 1.0, dark = [.085, .070, .064];
/* c1 c2: the two colours. r: half the width of the flames. h: how high. life: seconds it stands. k: light. ring, cracks, dome: how far each goes, 0 is none. cool: seconds until the cracks are dark. crown: flames at the foot, front: how much of them stands in front of what is inside. back, behind: how far the beam and the ball stand behind the middle, seen from the lens (in their own radius). stones, dust, sparks: how much flies up. lamp: light on everything near. torn, threads: 0 to 1 */
const DEF = { c1: GOLD, c2: CORN, r: .8, h: 40, life: .9, k: 1, ring: 5, cracks: 4, dome: 0, cool: 5, crown: 1, front: .35, back: 0, behind: 0, stones: 14, dust: 1, sparks: 1, lamp: 220, torn: 1, threads: 1, mark: 1, only: 0, up: 0 };
const pool = Array.from({ length: 8 }, () => ({ on: 0 })), lines = Array.from({ length: 5 }, () => ({ on: 0, id: null, hot: 0, a: V(), b: V(), o: null, t: 0, s: 0, k: 0 }));
/* a free place, or the one that is missed the least: nearly over, then small */
function take() { let e = pool[0], m = 1e9; for (const q of pool) { if (!q.on) return q; const v = max(0, q.last - q.t) * 100 + (q.end - q.t) * (1 + q.dome * 2 + q.ring + q.cracks); if (v < m) { m = v; e = q; } } return e; }
/* the ground, or the water that stands on it */
const top9 = (x, z) => height(x, z) + max(0, wet(x, z));
function start(x, z, o, t0) { const e = take(); free(e); for (const k in DEF) e[k] = o[k] ?? DEF[k]; e.c3 = e.c1[2] > .8 && e.c1[0] < .55 ? AZUR : rim(e.c1); e.on = 1; e.wt = wet(x, z) > .15; e.x = x; e.z = z; e.y = top9(x, z); e.t = t0; e.s = rnd(); e.hit = e.burst = 0; e.calm = steady() ? 1 : 0; e.last = e.dome ? e.life + GAP + BALL : e.life + .5; e.end = e.cracks || e.dome ? max(e.last, e.life + e.cool) : e.last; on = 1; return e; }
/* a beam from the sky. Returns the effect: x and z may be moved, stop(e) ends it early */
export const beam = (x, z, o = {}) => (B ? start(x, z, o, 0) : null);
/* the ball of fire alone, with its ring, its crater and its cracks */
export const dome = (x, z, r, o = {}) => (B ? start(x, z, { ring: 0, crown: 0, ...o, dome: r, life: -GAP, only: 1 }, -GAP + GAP) : null);
/* only a ring of fire, only cracks */
export const ring = (x, z, r, o = {}) => (B ? start(x, z, { cracks: 0, stones: 0, dust: 0, lamp: 0, mark: 0, ...o, ring: r, life: 0, only: 1 }, FALL) : null);
export const cracks = (x, z, r, o = {}) => (B ? start(x, z, { ring: 0, stones: 0, dust: 0, lamp: 0, mark: 0, ...o, cracks: r, life: 0, only: 1 }, FALL) : null);
export const stop = e => { if (e?.on && e.t < e.life) e.life = e.t; };
/* the same beam between two points, a is where it hits. Ask for it again on every step, it goes out by itself. id: anything that stays the same */
export function line(id, a, b, o) { if (!B) return; let q = null; for (const l of lines) if (l.on && l.id === id) q = l; if (!q) { for (const l of lines) if (!l.on) { q = l; break; } if (!q) return; q.on = 1; q.id = id; q.t = 0; q.s = rnd(); q.k = 0; } q.a.copy(a); q.b.copy(b); q.o = o; q.hot = 3; on = 1; return q; }
/* a slow column of light, as long as somebody asks for it. k: how strong, r: how wide, h: how high */
const PIL = { slow: 1 }, pa = V(), pb = V(); export function column(id, x, y, z, k, r, h, c1 = GOLD, c2 = PALE) { if (k < .01 || !B) return; const c = E.cam.position, w = 1 + smooth(20, 90, hyp(c.x - x, c.z - z)); const q = line(id, pa.set(x, y, z), pb.set(x, y + h * (.5 + .5 * w), z), PIL); if (q) { q.r = r * w; q.kk = k; q.c1 = c1; q.c2 = c2; } }
/* a black sun with a burning rim. dir: where in the sky. size: as a share of the distance. k: 0 none, 1 full. Ask for it on every step */
const sun9 = { on: 0, d: V(), k: 0, s: .1, out: 0, dim: 0, was: 0, c1: [1, .42, .10], c2: [1, .72, .30] }; export function eclipse(dir, size, k, c1, c2) { if (!B) return; sun9.on = 2; sun9.d.copy(dir).normalize(); if (k !== sun9.k) sun9.out = k < sun9.k; sun9.k = k; sun9.s = size; if (c1) sun9.c1 = c1; if (c2) sun9.c2 = c2; on = 1; }
/* while it stands there the land gets up to 45 percent less sunlight. Whoever changes the sun in the meantime is respected */
function shade(k) { const s = E.sun; if (s.intensity !== sun9.dim) sun9.was = s.intensity; s.intensity = sun9.dim = k > 0 ? sun9.was * (1 - .45 * k) : sun9.was; if (!(k > 0)) sun9.dim = 0; }
export function clear() { if (sun9.dim) shade(0); sun9.on = sun9.k = 0; U.hot.value.w = 0; for (const e of pool) { free(e); e.on = 0; } for (const q of lines) q.on = 0; sun9.on = 0; U.sun.value = SUN; if (B) { B.visible = F.visible = O.visible = false; } on = 0; }

/* the light on everything near: one of the two lamps of vfx.js is held as long as it is needed */
function free(e) { const l = e.lm; if (l && l.own9 === e) { l.own9 = null; l.t = min(l.t, .3); l.d = .3; } e.lm = null; }
function shed(e, x, y, z, c, k) { let l = e.lm; if (!l || l.own9 !== e) { l = null; for (const q of fx.lamps) if (!q.own9 && (!l || q.t < l.t)) l = q; if (!l) return; l.own9 = e; e.lm = l; } l.t = l.d = 1.2; l.k = k; U.flc.value[l.i].set(c[0], c[1], c[2]); U.fl.value[l.i].set(x, e.y + y, z, k * .32); }

const spit = (x, y, z, v, up, c, n, r, s = .012) => { while (n-- > 0) { const a = rnd(6.28), q = v * rnd(.35, 1.1); SH.bit(x + cos(a) * r, y + rnd(.1, .5), z + sin(a) * r, cos(a) * q, up * rnd(.4, 1.15), sin(a) * q, s * rnd(.7, 1.5), c, SH.TRACER, 0, rnd(.45, 1.1), 26); } };
const hot9 = (c, w) => [mix(c[0], 1, w), mix(c[1], .86, w), mix(c[2], .55, w)];
/* stones that fly out all round. When the lens is close (evolving) none of them comes towards it */
const rocks = (e, n, v, up, size, r, g, life) => { const c = E.cam.position, a0 = e.behind ? Math.atan2(c.z - e.z, c.x - e.x) : 0; for (let i = 0; i < n; i++) { const a = e.behind ? a0 + 1.25 + rnd(3.78) : rnd(6.2832), q = g ? r * rnd(.5, 1) : r; DS.chips(e.x + cos(a) * q, e.y, e.z + sin(a) * q, 1, { v: g ? .15 : .4, up, size, r: .1, c: dark, g, life, dx: cos(a) * v * rnd(.4, 1), dz: sin(a) * v * rnd(.4, 1) }); } };
/* on water: drops and steam, no stones and no marks */
const wash = (e, r) => { for (let i = 0; i < 9; i++) { const a = rnd(6.28), q = r * rnd(.4, 1.1), v = r * rnd(.5, 1.1); DS.put(e.x + cos(a) * q, e.y + r * rnd(.05, .3), e.z + sin(a) * q, cos(a) * v, rnd(.6, 1.7), sin(a) * v, [.60, .64, .66], r * rnd(.26, .46), rnd(1.0, 1.9), DS.DUST, -999, 1.5, .25); } for (let i = 0; i < 26; i++) { const a = rnd(6.28), q = r * rnd(.3, 1); fx.spark(e.x + cos(a) * q, e.y + .1, e.z + sin(a) * q, [.62, .72, .76], { v: 1.4, up: rnd(3, 5 + 2 * r), g: 10, size: rnd(.10, .24), life: 1.1, k: .8, dx: cos(a) * r, dz: sin(a) * r }); } };
/* the moment it reaches the ground */
function land(e) {
  const { x, z, y, r } = e, c = hot9(e.c1, .45), m = r / .8; if (e.dust) { DS.puff(x, z, (E.high ? 42 : 26) * e.dust, { out: .9 * r, v: 9 + 3.2 * e.ring, size: .75 + .5 * m, l: 1.1 }); DS.puff(x, z, 10 * e.dust, { s: r, v: 2.4, size: .7 + .5 * m }); }
  if (e.up) { const f = V().setFromMatrixColumn(E.cam.matrixWorld, 0), k = 18; for (let i = 0; i < k; i++) { const a = i / k * 6.2832, v = e.up * 2.6; DS.put(x + f.x * cos(a) * r, y + 1 + sin(a) * r + r, z + f.z * cos(a) * r, f.x * cos(a) * v, sin(a) * v, f.z * cos(a) * v, [.62, .55, .47], .55 * m, rnd(.38, .55), DS.DUST, -999, 1.5, 0); } }
  if (e.wt) wash(e, 1.5 * r); else if (e.stones) { rocks(e, e.stones * .6, 2.6 + 1.6 * m, 5.5, .02 + .038 * m, r * 1.3); rocks(e, e.stones * .7, .35 * m, 2.6 + .5 * m, .015 + .040 * m, r * 1.9, 1.7, e.life + .65); /* these hang in the light */ }
  if (e.sparks) spit(x, y, z, 5 + 2 * m, 7, c, 16 * e.sparks, r * .6); if (e.mark && !e.wt) fx.mark?.(x, z, r * 1.5, 'burn', rnd(6.28), .8);
}
function blow(e) { const { x, z, y, dome: D } = e, c = hot9(mix3(e.c1, e.c2, .3), .45); if (e.dust) { DS.puff(x, z, 34 * e.dust, { out: D * .8, v: 8 + 3 * D, size: 1.0 + .22 * D, l: 1.2 }); for (let i = 0, n = 7 + D * 2 | 0; i < n; i++) { const a = rnd(6.28), v = D * rnd(.3, .9); DS.put(x + cos(a) * D * .45, y + D * rnd(.2, .7), z + sin(a) * D * .45, cos(a) * v, rnd(1.2, 2.4), sin(a) * v, [.12, .105, .10], D * rnd(.30, .48), rnd(1.4, 2.3), DS.DUST, -999, 1.6, .45); } } if (e.dust) DS.puff(x, z, 22 * e.dust, { out: D * .95, v: 1.5, size: .45 + .13 * D, l: 1.15 }); /* its foot stands in dust and rubble */ if (e.wt) wash(e, D * .8); else if (e.stones) { rocks(e, e.stones * .9, 3 + D * .9, 6 + D * .6, .03 + .017 * D, D * .5); rocks(e, e.stones * .8, .5, 1.3, .03 + .020 * D, D * .80); } if (e.sparks) spit(x, y + D * .3, z, D * 2.1, 8, c, 20 * e.sparks, D * .5, .015); if (e.mark && !e.wt) { fx.mark?.(x, z, D * .82, 'burn', rnd(6.28), .9); fx.mark?.(x, z, D * .62, 'crater', rnd(6.28), .8); } }
const m3 = [0, 0, 0], mix3 = (a, b, k) => { for (let i = 0; i < 3; i++) m3[i] = mix(a[i], b[i], k); return m3; };

const show = (m, n) => { m.visible = n > 0; if (!n) return; m.geometry.instanceCount = n; for (const a of m.geometry.a9) a.needsUpdate = true; };
export function step(dt) {
  if (!on || !B) return; const U0 = SHARE; U0.t.value = (U0.t.value + dt) % 1000; U0.nt.value = min(1, U.night.value); U0.lo.value = E.high ? 0 : 1; U0.sea.value = SEA.y; U0.pond.value.set(POND.x, POND.z, POND.y, POND.r + 4); nb = ng = no = 0; let any = 0, cm = 0;
  for (const e of pool) {
    if (!e.on) continue; e.t += dt; const { t, x, z, r, life, c1, c2 } = e; if (t > e.end) { free(e); e.on = 0; continue; } any = 1; cm = e.calm; const y = e.y = top9(x, z), K = e.k * (cm ? .62 : 1), sh = cm ? 0 : 1, s1 = t - FALL;
    if (!e.hit && s1 >= 0) { e.hit = 1; if (!e.only) land(e); } let gl = 0, rR = 1, rk = 0, rh = 0, vein = 0;
    if (!e.only && t < life + .05) { /* it comes down, swells, trembles, and thins to a thread */
      const v = V9.subVectors(E.cam.position, V8.set(x, y, z)), q = hyp(v.x, v.z) || 1, bk = e.back * r, X = x - v.x / q * bk, Z = z - v.z / q * bk, dn = smooth(0, FALL, t), th = smooth(life - .24, life - .02, t), kick = exp(-max(0, s1) * 8), w = (1 + .32 * kick) * (1 - .93 * th), kk = K * (1 + .55 * kick + sh * .10 * sin(t * 61) * sin(t * 23)) * (1 - smooth(life - .03, life + .05, t)) * smooth(-.03, .02, t), jx = sh * .035 * r * sin(t * 71), jz = sh * .035 * r * sin(t * 83 + 1);
      addB(X + jx, y - .05, Z + jz, r * (1 + .10 * kick), X, y + e.h, Z, dn, c1, kk, c2, e.s, w, e.crown * smooth(0, .07, s1) * (1 + .35 * kick) * (1 - .85 * th), e.front, 0, 1, e.torn, e.threads * (1 - th), 1);
      gl = kk * .85 * dn * (1 - .6 * th); if (e.lamp && s1 >= 0) shed(e, X, 1.1 + 1.6 * r, Z, mix3(c1, c2, .25), e.lamp * kk * (1 - .8 * th)); if (e.sparks && s1 > 0 && th < .5 && rnd() < dt * 34) spit(x, y, z, 3.2, 6.5, hot9(c1, .5), 1, r * 1.1); }
    if (e.ring && s1 >= 0 && s1 < .62) { const a = s1 / .62; rR = max(.3, e.ring * (1 - (1 - a) ** 2.5)); rk = K * (1 - a) ** 1.25; rh = (.34 + .07 * e.ring) * (1 - a); }
    if (e.dome) { const u = (t - life - GAP) / BALL; if (u >= 0) { if (!e.burst) { e.burst = 1; blow(e); } if (u < 1) { const D = e.dome, g = 1 - (1 - min(1, u * 1.25)) ** 3, R = D * mix(.30, 1, g), v = V9.subVectors(E.cam.position, V8.set(x, y, z)), q = hyp(v.x, v.z) || 1, bk = e.behind * R; addO(x - v.x / q * bk, y + R * .12, z - v.z / q * bk, R, c1, K * smooth(0, .04, u), e.only ? c2 : e.c3, e.s, u, 0, y, 1); if (e.lamp) shed(e, x - v.x / q * bk, D * .7, z - v.z / q * bk, mix3(c1, GOLD, .5), e.lamp * 1.5 * K * (1 - u) ** 1.4); gl = K * 1.1 * (1 - u) ** 2; if (u < .7) { const a = u / .7; rR = max(.3, D * 2.5 * (1 - (1 - a) ** 2.4)); rk = K * (1 - a) ** 1.2; rh = (.4 + .13 * D) * (1 - a); } } else free(e); vein = 1; } else if (u > -.12) gl = 0; }
    else if (t > life + .05) free(e);
    if (t > life + GAP && !e.dome) free(e);
    const cs = e.dome ? max(0, t - life - GAP) : max(0, t - life), ch = clamp(1 - cs / max(.1, e.cool)), cr = max(e.cracks, .01), wide = max(e.cracks, e.ring * 1.28, e.dome * 1.7, rR * 1.3, gl > 0 ? r * 6 : 0);
    if ((e.cracks || e.dome || rk > .005 || gl > .005) && s1 >= 0) addF(x, z, wide, e.s, c1, gl, c2, rR, rk, rh, e.cracks ? cr : 0, smooth(-.02, .30, s1) * 1.4, ch ** 1.7, smooth(0, .22, ch), vein * ch, e.dome * .80);
  }
  for (const q of lines) { if (!q.on) continue; const o = q.o, S = o.slow, live = q.hot-- > 0; q.t += dt; q.k = live ? min(1, q.k + dt * (S ? 60 : 16)) : q.k - dt * (S ? 60 : 9); if (q.k <= 0) { q.on = 0; q.id = null; continue; } any = 1; const a = q.a, b = q.b;
    if (S) { const k = min(1, q.kk * 2.4) * .95; addB(a.x, a.y - .15, a.z, q.r, b.x, b.y, b.z, 1, q.c1, k, q.c2, q.s, .15 + .85 * smooth(0, .85, q.kk), 0, 1, 1, .92, .55, 0, 1); /* it opens from a thread and closes to one */ addF(a.x, a.z, q.r * 5, q.s, q.c1, k * .8, q.c2, 1, 0, 0, 0, 0, 0, 0, 0, 0); }
    else { const c = steady() ? 1 : 0; cm = c; const k = (o.k ?? 1) * (c ? .62 : 1) * (1 + (c ? 0 : .10 * sin(q.t * 63) * sin(q.t * 29))); addB(a.x, a.y, a.z, o.r, b.x, b.y, b.z, 1, o.c1, k * q.k, o.c2, q.s, mix(.2, 1, q.k), o.crown ?? .35, o.front ?? .6, 0, o.thin ?? .45, o.torn ?? .8, o.threads ?? .8, o.core ?? 1); addF(a.x, a.z, o.r * 6, q.s, o.c1, k * q.k * .8, o.c2, 1, 0, 0, -1, k * q.k, 0, 0, 0, 0); /* -1: the white spot where it hits */ if (dt && rnd() < dt * 26) spit(a.x, a.y, a.z, 8, 1.7, hot9(o.c1, .5), 1, o.r * .5); /* low sparks where it hits */ } }
  if (sun9.on > 0) { sun9.on--; any = 1; const p = E.cam.position, L = 1500, d = sun9.d, k = smooth(0, .92, sun9.k), h = hyp(d.x, d.z) || 1, f = (1 - k) * 1.8 * sun9.s * (sun9.out ? -1 : 1); addO(p.x + (d.x + d.z / h * f) * L, p.y + (d.y + abs(f) * .25) * L, p.z + (d.z - d.x / h * f) * L, sun9.s * L, sun9.c1, 1, sun9.c2, .37, 1 - smooth(.45, 1, k), 1, 0, min(1, sun9.k * 6)); /* it slides over the sun from one side and leaves on the other, and burns when it covers it */ shade(sun9.k); }
  else if (sun9.dim) { shade(0); sun9.k = 0; }
  U0.calm.value = cm; show(B, nb); show(F, ng); show(O, no); on = any;
}
const V8 = V(), V9 = V();
/* for the tests */
export const info = () => ({ on, beams: nb, grounds: ng, balls: no, tris: [B, F, O].reduce((s, m) => s + (m.visible ? m.geometry.index.count / 3 * m.geometry.instanceCount : 0), 0) });
