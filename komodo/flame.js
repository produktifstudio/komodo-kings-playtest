// Fire that has a body: balls that bulge, roll and burn out, and hooked tongues that shoot out of them. In other colours the same pieces are the void.
// Two pictures, one draw call each. Every piece knows when it was born and where it flies, the graphics card moves it. Nothing is made during play, and nothing is drawn or computed while nothing burns.
// The steps of colour come from one noise that flows through all the pieces of a fire, so that many of them look like one body. Nothing here hurts anybody.
import * as T from 'three';
import { U, SKY } from './engine.js';
import { V, height, clamp, mix, rnd, SIZE, N as GN, POND, SEA } from './island.js';
import * as DS from './dust.js';
const { sin, cos, min, max, hypot: hyp, abs, floor, exp, sqrt, atan2 } = Math;
export const FIRE = 0, VOID = 2;

/* ---- noise in a small cube that repeats on all sides, always the same. r and g: soft, b: finer, a: round caps with folds between them, like a cauliflower ---- */
let q0 = 7; const lot = () => (q0 = (q0 * 16807) % 2147483647) / 2147483647;
function noise9() {
  const S = 48, n3 = S * S * S, soft = p => { /* p places on every side, a smooth curve through them: one direction after the other */
    let a = new Float32Array(p * p * p); for (let i = 0; i < a.length; i++) a[i] = lot() * 2 - 1;
    for (let k = 0; k < 3; k++) { const n = a.length / p, o = new Float32Array(n * S); for (let s = 0; s < S; s++) { const u = s / S * p, i = u | 0, f = u - i, g = 1 - f, w = [g * g * g / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, f * f * f / 6], c = [(i + p - 1) % p, i % p, (i + 1) % p, (i + 2) % p]; for (let j = 0, r = 0; j < n; j++, r += p) o[s * n + j] = a[r + c[0]] * w[0] + a[r + c[1]] * w[1] + a[r + c[2]] * w[2] + a[r + c[3]] * w[3]; } a = o; }
    let q = 0; for (let i = 0; i < n3; i++) q += a[i] * a[i]; q = 1 / sqrt(q / n3); for (let i = 0; i < n3; i++) a[i] *= q; return a; };
  const caps = p => { const o = new Float32Array(n3), w = S / p, R = w * 1.12, q = 1 / (R * R); for (let i = 0; i < p * p * p; i++) { const x = (i % p + lot()) * w, y = ((i / p | 0) % p + lot()) * w, z = ((i / p / p | 0) + lot()) * w; for (let c = Math.ceil(z - R); c <= z + R; c++) for (let b = Math.ceil(y - R); b <= y + R; b++) for (let a = Math.ceil(x - R); a <= x + R; a++) { const v = 1 - ((a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z)) * q; if (v > 0) { const j = (((c + S) % S) * S + (b + S) % S) * S + (a + S) % S; if (v > o[j]) o[j] = v; } } } return o; };
  const d = new Uint8Array(n3 * 4), a = soft(6), b = soft(12), c = soft(6), e = soft(12), f = soft(12), g = soft(24), h = caps(6), k = caps(13);
  for (let i = 0; i < n3; i++) { const o = i * 4; d[o] = clamp(.5 + .185 * (a[i] + .42 * b[i])) * 255; d[o + 1] = clamp(.5 + .185 * (c[i] + .42 * e[i])) * 255; d[o + 2] = clamp(.5 + .185 * (f[i] + .45 * g[i])) * 255; d[o + 3] = clamp(h[i] * .72 + k[i] * .28) * 255; }
  const t = new T.Data3DTexture(d, S, S, S); t.format = T.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/* ---- what both kinds of pieces share ---- */
const VERT = `attribute vec4 iA,iB,iC,iD,iE,iF;uniform float now,farOn,sea;uniform vec4 pond;uniform sampler2D hT,farMap;uniform highp sampler3D nz;uniform mat4 farMat;uniform vec4 at,aim;uniform vec3 kSun;
varying vec3 vQ,vN,vP,vW,vD;varying vec4 vK;flat varying vec4 vO;varying float vS;
float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${GN})),0).r;}
float gy(vec2 w){vec2 q=(w/${SIZE}.+.5)*${GN}.;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float h=mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+1),f.x),f.y);return max(h,max(sea,distance(w,pond.xy)<pond.w?pond.z:-99.));}
/* the noise that all pieces of one fire swim in. reach above 0: it streams out of a mouth, long streaks near it and wide rolls far away. Below 0: it bursts out of a middle. Below -99: it lies still, as wide as the ground. Below -199: it stands and climbs. 0: it runs backwards along something that flies */
vec3 flow(vec3 P){vec3 r=P-iE.xyz;float l=max(length(r),.02),R=iE.w;
/* long streaks from the side. For whoever looks along the jet they would be a star of rays: there the pattern is measured in metres across it, and turns */
if(R>0.){float g=-log(1.-min(l/(R*1.6),.9))/1.6,c=cos(iF.z),s=sin(iF.z),k=2.4*(1.-exp(-l/(R*.24))),x=atan(r.x*c-r.z*s,r.z*c+r.x*s),y=r.y/l,ck=cos(k),sk=sin(k),v9=smoothstep(.70,.95,abs(dot(vec3(s,0.,c),normalize(iE.xyz-cameraPosition))));return vec3(mix(vec2((iF.z+x*ck-y*sk)*2.8648,(y*ck+x*sk)*2.8648*(1.+.9*l/R)+l/R*.30),vec2(r.x*c-r.z*s,r.y)*.62+vec2(-sk,ck)*.35,v9),(now-g)*.95)+r*.16;}
float u=now-iF.w;if(R==0.){vec3 ax=normalize(iB.xyz);return r*iF.z-ax*(dot(r,ax)*iF.z*.80-u*1.1);}if(R<-99.){bool up=R<-199.;return r*(up?vec3(.92,.34,.92):vec3(.31))-vec3(0.,u*(up?.95:.15),0.)+fract(iE.xzy*.137);}R=-R;return r/l*vec3(1.6,.62,1.6)*clamp(R/3.6,.85,1.4)+r/(R*(1.-.72*exp(-9.*u)))*vec3(.40,.20,.40)-vec3(0.,u*.62,0.)+fract(iE.xzy*.137);}
/* 1 for what lies between the lens and your dragon: fire creeps over the ground there and never stands in the way */
float low9(vec3 p){return aim.w>0.?1.-smoothstep(.72,1.05,(viewMatrix*vec4(p,1.)).z/aim.z):0.;}
/* 1 close to you when the fire comes from somewhere else: it is small and fine there, so that you always see yourself */
float thin9(vec3 p){return aim.w>0.?smoothstep(1.8,3.2,length((viewMatrix*vec4(iE.xyz,1.)).xyz-aim.xyz))*(1.-smoothstep(1.2,3.4,length((viewMatrix*vec4(p,1.)).xyz-aim.xyz))):0.;}
float sunny(vec3 q){vec3 f=(farMat*vec4(q+vec3(0.,.25,0.),1.)).xyz*.5+.5;return farOn>.5&&f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.?step(f.z-.001,texture2D(farMap,f.xy).r):1.;}`;
const FRAG = `uniform float nt,calm,fogD,kClear,sgn;uniform vec3 lu,ls,kSun;uniform vec4 at,aim,sg[4];uniform highp sampler3D nz;varying vec3 vQ,vN,vP,vW,vD;varying vec4 vK;flat varying vec4 vO;varying float vS;${SKY}
/* a step between two colours, exactly as soft as one pixel */
float st(float e,float x){float w=max(fwidth(x)*.75,.004);return smoothstep(e-w,e+w,x);}
void out9(vec3 L,vec3 M){vec3 c=L+M,fw=vW-cameraPosition;float fd=length(fw);vec3 f3=fw/max(fd,1e-3);fd=max(fd-kClear,0.);float fa=1.-exp(-fd*fogD*(.4+.6*exp(-max(vW.y,0.)*.045)));f3.y=abs(f3.y)*.3+.015;
gl_FragColor=vec4(mix(c,skyCol(normalize(f3),kSun)*.88,fa),1.+max(L.r,max(L.g,L.b))*(1.-fa)/3.);}
/* open where the body would hide the animal you fight, or your own dragon */
void open9(float n){if(aim.w>0.&&length(vP)<length(aim.xyz)*(.66+n*.22))discard;if(at.w>0.&&vP.z>vO.z&&vP.z<-.1){float d=length(vP.xy*(vO.z/vP.z)-vO.xy);if(d<at.w*(1.05+n*1.5))discard;}
if(aim.w>0.){float u=clamp(dot(vP,aim.xyz)/dot(aim.xyz,aim.xyz),0.,1.),r=aim.w*1.7*mix(.35,1.,u);if(u<.96&&length(vP-aim.xyz*u)<r*(1.+n*.8))discard;}
/* the line of a red warning sign on the ground stays free: no fire where the eye goes through it to the line. sg: middle, how wide */
vec3 d9=vW-cameraPosition;if(sgn>0.&&d9.y<-.001)for(int i=0;i<4;i++){if(float(i)>=sgn)break;float t=(sg[i].y-cameraPosition.y)/d9.y;if(t>1.02&&abs(distance(cameraPosition.xz+d9.xz*t,sg[i].xz)-sg[i].w)<.19+n*.14)discard;}}
/* H: how hot, n: the noise, f: 1 in the middle of the piece and 0 at its outline, N: which way it looks */
void paint(float K,float H,float n,float f,vec3 N,float back,vec3 m){vec3 L=vec3(0.),M=vec3(0.);float d=dot(N,kSun);
if(K<.5){float w=1.-.45*calm;H-=.16*calm*step(.0,H);
 float s0=st(-.13,H),s1=st(.02,H),s2=st(.20,H),s3=st(.54,H+m.x),s4=st(.94,H+m.y);
 /* smoke: three tones under sun and sky, and a dark glow where the fire has just gone out */
 float e=d*.48+N.y*.40+.02+m.z+(1.-f)*max(0.,dot(normalize(vW-cameraPosition),kSun))*.30,t1=st(.06,e),t2=st(.44,e);vec3 al=mix(mix(vec3(.098,.082,.073),vec3(.158,.132,.115),t1),vec3(.262,.220,.187),t2);M=al*(ls*(.75+.25*t1)+(lu-ls)*vS*(.40*t1+.50*t2))*1.22*(1.-.40*back);
 L=mix(vec3(.17,.022,.006),vec3(1.05,.155,.010),s1);L=mix(L,vec3(2.0,.62,.038),s2);L=mix(L,vec3(3.1,1.68,.22),s3);L=mix(L,vec3(5.2,3.9,1.6)*w,s4);L*=s0;M*=1.-s0;L+=al*vec3(3.4,.95,.11)*st(.30,N.y*-.62+m.z*.8+.12)*(1.-s0)*smoothstep(-.75,-.10,vK.y)*mix(1.,.6,nt);}
else{float g9=1.-f+n*.15,r=smoothstep(.22,.80,g9),r2=smoothstep(.55,.98,g9),h=clamp(H,.10,1.); /* no hard glints, or it is a cut stone: the violet creeps in from the edge */M=vec3(.005,.003,.012)+vec3(.038,.024,.088)*(ls*.6+(lu-ls)*vS*st(.3,d*.6+N.y*.4+n*.4))*(1.-h);L=mix(vec3(.15,.032,.40)*r*r,vec3(1.05,.26,2.5),r2*r2)*max(h,.35*r2)*(1.-back);M*=1.-back;}
out9(L,M);}`;

/* ---- 1: the lobe. A finely divided ball ----
   iA: where it starts, when. iB: speed, seconds (below 0: it is held, from iA to iA + iB, and -iB.w is its age 0 to 1). iC: size, kind, its own number, drag. iD: how fast it rises, heat, how much of it is lost, how torn. iE: middle of the common noise, its reach. iF: how much of a tail it has at least, how much it grows, how fine the noise is (reach 0) or where a jet points (reach above 0), birth of the noise */
const VS1 = `${VERT}
vec3 C,D,Q9;float W,LF,LB,TL,AM,t9,FL,G9,HD,CO,TH,CD;
float cap9;vec3 shape(vec3 n){float z=dot(n,D);vec3 p=n-D*z,P=C+D*(z<0.?z*LB:z*LF)+p*W*mix(1.,sqrt(max(0.,z*.5+.5))*1.25,TL);vec4 m=textureLod(nz,n*.13+vec3(iC.z*7.,iC.z*3.-t9*.10,iC.z*5.),0.),o=textureLod(nz,flow(P)*.42,0.);
cap9=m.a;float s=min(W,LF);P+=n*s*AM*((o.r-.5)*1.4+(m.a-.60)*2.0);if(CO>0.)P+=n*s*CO*1.25*(textureLod(nz,n*.33+vec3(iC.z*5.,-t9*.07,iC.z*2.),0.).a-.58);if(HD>0.)P+=(textureLod(nz,vec3(z*.17+now*.95,iC.z+now*.23,iC.z*3.),0.).rgb-.5)*W*HD*1.7*pow(.5-.5*z,1.3);P=C+(P-C)*Q9;if(FL>0.)P.y+=(gy(P.xz)-G9)*FL;return P;}
void main(){float t=now-iA.w,a=t/iB.w,S=iC.x,K=iC.y,hot=iD.y,lw=0.;t9=t;FL=HD=CO=TH=CD=0.;Q9=vec3(1.);D=vec3(0.,1.,0.);
if(iB.w<0.){a=-iB.w;HD=iD.z;float l=length(iB.xyz);D=iB.xyz/max(l,1e-3);C=iA.xyz+iB.xyz*.5;LF=LB=l*.5;W=S*(iE.w>0.?1.:smoothstep(0.,1.,(distance(C+D*l*.4,cameraPosition)-1.)/(S*4.+.6)));TL=1.;}
else{if(t<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}hot-=iD.z*a;float cold=K<.5?smoothstep(.12,-.15,hot):0.;CD=cold;CO=K<.5?max(cold,.30):0.;
 float k=iC.w,e=exp(-k*t),u=(1.-e)/k;vec3 B=iB.xyz*e;B.y+=iD.x*(1.-e);C=iA.xyz+iB.xyz*u;C.y+=iD.x*(t-u);S*=mix(1.,.14,exp(-max(k,5.)*t))*(1.+iF.y*a)*(1.-mix(.22,.68,max(cold,step(1.5,K)))*smoothstep(mix(.60,.56,cold),1.,a));
 if(iE.w<0.&&iE.w>-99.)C.xz=mix(C.xz,iE.xz,.45*cold*smoothstep(.50,1.,a));S*=smoothstep(0.,1.,(distance(C,cameraPosition)-1.2)/(S*3.+.8));G9=gy(C.xz);float g=G9+S*.45;C.y=max(C.y,g);
 if(K<.5){TH=thin9(C);S*=1.-.52*TH;lw=low9(C)*smoothstep(.15,.45,S);if(lw>0.){S*=1.-.60*lw;C.y=mix(C.y,G9+S*.30,lw);FL=lw*.6;hot-=.14*lw;}}
 Q9=vec3(1.+.1*lw,1.-.35*lw,1.+.1*lw);
 float sp=length(B);if(sp>.1)D=B/sp;if(lw>0.){D.y*=1.-lw;D=normalize(D+vec3(0.,1e-3,0.));}float ht=smoothstep(.0,.5,hot),sr=max(iF.x,clamp(sp*.055+.30*ht,0.,1.5));if(iE.w>0.)sr*=1.-.80*smoothstep(.72,.96,abs(dot(D,normalize(C-cameraPosition))));TL=max(iF.x,clamp(sp*.06+.40*ht,0.,1.));W=S/sqrt(1.+sr*.7);LF=S*(1.+sr*.2);LB=S*(1.+sr*1.7);}
AM=iD.w;vec3 n=position,X=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),Y=cross(n,X),P=shape(n);float c9=cap9;vec3 PX=shape(normalize(n+X*.16)),PY=shape(normalize(n+Y*.16));
if(HD>0.){float z=HD*pow(.5-.5*dot(n,D),1.6);a+=z*.84;hot-=z*.36;}
vN=cross(PX-P,PY-P);vQ=flow(P);vD=flow(P+kSun*W*.30)-vQ;if(CD>0.){vQ=mix(vQ,(P-iE.xyz)*.40+fract(iE.xzy*.137)-vec3(0.,t*.22,0.),CD);vD=mix(vD,kSun*W*.13,CD);}vW=P;vS=sunny(P);vec4 m=viewMatrix*vec4(P,1.);vP=m.xyz;vO=vec4((viewMatrix*vec4(at.xyz,1.)).xyz,(iE.w==0.||iB.w<0.?.30:iE.w<0.?.60:1.)*(1.-.7*TH));vK=vec4(a,hot,c9,K);gl_Position=projectionMatrix*m;}`;
const FS1 = `${FRAG}
void main(){vec3 v=normalize(cameraPosition-vW),N=normalize(vN);float back=0.;if(!gl_FrontFacing){N=-N;back=1.;}float f=clamp(dot(N,v),0.,1.),a=vK.x,K=floor(vK.w+.5);
/* cold: 1 when it is smoke. near: small shapes come in when you stand close to it */
float cold=K<.5?smoothstep(.10,-.12,vK.y):0.,near=smoothstep(11.,4.5,-vP.z);
vec4 o=textureLod(nz,vQ*.47+.21,0.);vec3 w=(o.gbr-.5)*.30;vec4 p=textureLod(nz,vQ+w,0.);vec3 w2=(p.gbr-.5)*.30+.37;vec4 q=textureLod(nz,vQ*2.13+w2,0.),r=near+cold>0.?textureLod(nz,vQ*4.6+(q.gbr-.5)*.55,0.):vec4(.5);
float cap=p.a*.62+q.a*.38,sun=0.,n=(p.r-.5)*1.0+(q.r-.5)*.90-(cap-.58)*.55+(r.r-.5)*.42*near,h=(p.g-.5)*.9+(q.g-.5)*.75+(q.b-.5)*.35;if(cold>0.)sun=cap-textureLod(nz,vQ+vD+w,0.).a*.62-textureLod(nz,(vQ+vD)*2.13+w2,0.).a*.38;
open9((p.r-.5)*1.3);
/* it tears. Fire opens in wide holes. Smoke stays closed for long and then crumbles into small flakes, from the top. The black heart is closed too */
{float shut=K<.5?cold:1.,ho=smoothstep(mix(.34,.70,shut),1.,a);float s=(q.g-.5)*.9+(r.g-.5)*1.0+(p.g-.5)*.35;if(mix(h*.8+.45+N.y*.12,s*.95+.50-N.y*.30,K<.5?cold:0.)+back*.05<ho*1.10-.03||back*shut*ho>.12)discard;}
/* the edge of the black heart is eaten into, and the violet follows the bitten line */
if(K>1.5&&back<.5){float b9=.46*smoothstep(-.02,.20,(p.b-.5)*1.1+(o.r-.5)*.5+a*.10);if(f<b9)discard;f=(f-b9)/(1.-b9);}
/* licks: the outline of a hot piece that is close to you is bitten by the same noise, so nobody sees a ball */
if(K<.5&&back<.5&&f<.58*near*(1.-cold)*vO.w*smoothstep(.04,.42,(q.b-.5)*1.2+(r.b-.5)*.9))discard;
float H=vK.y;{H-=max(0.,.30-H)*1.6;H+=K<.5?(.60-vK.z)*.75:0.;H+=n*1.22+(f-.66)*.46*vO.w+back*.25;if(K<.5&&H<mix(-1.6,-.13,smoothstep(0.,.35,cold)))discard;/* what has burnt out is gone: the smoke is the soft one of dust.js */}paint(K,H,n,f,N,back,vec3((p.b-.5)*.7,(q.g-.5)*.9,(vK.z-.62)*.45+sun*1.25+(p.r-.5)*mix(.30,.10,cold)));}`;

/* ---- 2: the tongue. Tapered, along a bent spine with a hooked tip. It shoots out from root to tip and is eaten from the root ----
   iA: root, when. iB: which way and how long, seconds. iC: how thick, kind, above 0: from which part of its life the root is eaten, below 0: it falls, how far it bends. iD: where the hook turns, heat. iE: middle of the common noise, its reach. iF: how the whole piece drifts, birth of the noise */
const VS2 = `${VERT}
void main(){float t=now-iA.w,a=t/iB.w,s=position.x,K=floor(iC.y+.01),kd=2.4+(iC.y-K)*20.;if(t<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
float b=1.-pow(1.-min(1.,a/.45),2.6),e0=max(iC.z,.34),e=pow(clamp((a-e0)/(1.-e0),0.,1.),1.2),o=mix(e*.97,b,s),L=length(iB.xyz),bd=iC.w*(.45+.55*smoothstep(0.,.55,a));vec3 d=iB.xyz/L,h=iD.xyz-d*dot(d,iD.xyz);h/=max(length(h),1e-3);vec3 w=cross(d,h);
vec3 r=iA.xyz+iF.xyz*(1.-exp(-kd*t))/kd;r.y+=min(iC.z,0.)*t*t;float lw=K<.5?low9(r):0.,sc=smoothstep(0.,1.,(distance(r,cameraPosition)-1.)/(L*1.2+.5))*(1.-.6*lw)*(K<.5?1.-.5*thin9(r):1.);vec3 P=r;float ds=o/8.,g=0.;for(int i=0;i<8;i++){g=bd*pow((float(i)+.5)*ds,1.7);P+=(d*cos(g)+h*sin(g))*ds*L*sc;}g=bd*pow(o,1.7);vec3 nn=h*cos(g)-d*sin(g);
vec3 q0=flow(iA.xyz);vec4 m=textureLod(nz,q0+vec3(0.,0.,o*.22-t*.5),0.);P+=(nn*(m.g-.5)+w*(m.b-.5))*iC.x*sc*2.2*o;
/* thin at both ends: a pointed root where it comes out of a body, a round one where it stands on the ground. When the root is eaten a small flake is left */
float wd=iC.x*sc*pow(1.-s,.78)*1.22*smoothstep(0.,mix(iC.z>.5?.12:.30,.5,smoothstep(0.,.25,e)),s)*(.75+.5*m.r)*mix(1.,.70,a)*(1.-.55*e);
vec3 q=nn*position.y+w*position.z*.62;P+=q*wd;P.y=max(P.y,gy(P.xz)-.05);
vN=nn*position.y+w*position.z*1.6;vQ=q0+vec3(position.y*.17+o*.10,position.z*.17,o*.62-t*1.3);vW=P;vS=sunny(P);vec4 M=viewMatrix*vec4(P,1.);vP=M.xyz;vO=vec4((viewMatrix*vec4(at.xyz,1.)).xyz,1.);vK=vec4(a,iD.w-.30*a-.32*o,s,K);gl_Position=projectionMatrix*M;}`;
const FS2 = `${FRAG}
void main(){vec3 v=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,v)<0.)N=-N;float f=dot(N,v),a=vK.x,K=floor(vK.w+.5);
vec4 p=textureLod(nz,vQ,0.),q=textureLod(nz,vQ*2.4+(p.gbr-.5)*.35,0.);float n=(p.r-.5)*1.4+(p.b-.5)*.4+(q.r-.5)*.6,H=vK.y+n+(f-.75)*.85;open9((p.r-.5)*1.3);if((p.g-.5)*.9+(q.g-.5)*.4+.5<smoothstep(.70,1.,a)*.85-.05)discard;
paint(K,K<.5&&vK.y>-.6?max(H,.03):H,n,f,N,0.,(p.bgr-.5)*vec3(.5,.5,.8));}`;

/* ---- the pools: the living pieces always lie at the front, what somebody holds up on this step comes behind them ---- */
const W9 = 24, NL = 80, NC = 120, HOLD = 12, SH = { sg: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, sgn: { value: 0 }, now: { value: 0 }, nz: { value: null }, hT: { value: null }, sea: { value: 0 }, pond: { value: new T.Vector4(0, 0, -99, 0) }, at: DS.AT, aim: U.aim, nt: U.night, calm: { value: 0 }, fogD: { value: .003 }, kClear: U.clear, kSun: U.sun, kS: U.sky, lu: DS.LI, ls: null, farMap: U.farMap, farMat: U.farMat, farOn: U.farOn };
let E, fx, A, B, now = 0, on = 0, lab9 = 0;
class Pool {
  constructor(g, n, vs, fs) {
    this.max = n; this.n = this.h = 0; this.end = new Float32Array(n); this.held = new Float32Array(HOLD * W9); const a = this.a = new Float32Array((n + HOLD) * W9), b = this.b = new T.InstancedInterleavedBuffer(a, W9, 1).setUsage(T.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD', 'iE', 'iF'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(b, 4, i * 4))); this.g = g; this.now = 0; g.instanceCount = 1; this.dirty = 0;
    const m = this.m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: SH, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; m.visible = false; E.scene.add(m);
  }
  /* the place for a new piece. When all are taken the one that is nearly over makes room */
  add(t0, life) { let i = this.n; if (i < this.max) this.n++; else { i = 0; for (let j = 1; j < this.max; j++) if (this.end[j] < this.end[i]) i = j; } this.end[i] = t0 + life; this.dirty = 1; on = 1; return i * W9; }
  step() {
    const { a, end, g } = this; for (let i = 0; i < this.n; i++) if (end[i] <= now) { const l = --this.n; if (i < l) { a.copyWithin(i * W9, l * W9, l * W9 + W9); end[i] = end[l]; } i--; this.dirty = 1; }
    if (this.h || this.was) { a.set(this.h < HOLD ? this.held.subarray(0, this.h * W9) : this.held, this.n * W9); this.dirty = 1; } this.was = this.h; const k = this.n + this.h; this.h = 0; this.m.visible = k > 0; g.instanceCount = k;
    if (this.dirty && k) { const b = this.b; b.clearUpdateRanges(); b.addUpdateRange(0, k * W9); b.needsUpdate = true; } this.dirty = 0; return k;
  }
}
const put = (a, o, x, y, z, w) => { a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w; };
/* the common noise of the fire that is being made right now */
const F = { x: 0, y: 0, z: 0, R: 1, t: 0, w: 0 }, noise = (x, y, z, R, w = 0) => { F.x = x; F.y = y; F.z = z; F.R = R; F.t = now; F.w = w; };
function lobe(K, x, y, z, vx, vy, vz, S, life, drag, rise, heat, cool, torn, late = 0, grow = .15, tail = 0) { const a = A.a, o = A.add(now + late, life); put(a, o, x, y, z, now + late); put(a, o + 4, vx, vy, vz, life); put(a, o + 8, S, K, rnd(), drag); put(a, o + 12, rise, heat, cool, torn); put(a, o + 16, F.x, F.y, F.z, F.R); put(a, o + 20, tail, grow, F.w, F.t); }
/* kd: how soon it stops drifting. 9 moves its root like the balls of an explosion, so that it stays in the body it comes out of */
function curl(K, x, y, z, dx, dy, dz, W, life, bend, hx, hy, hz, heat, late = 0, vx = 0, vy = 0, vz = 0, root = .34, kd = 2.4) { const a = B.a, o = B.add(now + late, life); put(a, o, x, y, z, now + late); put(a, o + 4, dx, dy, dz, life); put(a, o + 8, W, K + (kd - 2.4) / 20, root, bend); put(a, o + 12, hx, hy, hz, heat); put(a, o + 16, F.x, F.y, F.z, F.R); put(a, o + 20, vx, vy, vz, F.t); }
/* a drop between two points that somebody holds up on this step: the pointed root of a jet, a ball of fire in flight. a to b, S: half its width, u: age, wild: how much its thin end whips about and tears */
export function drop(K, ax, ay, az, bx, by, bz, S, heat, torn, u = .001, fine = 0, wild = 0) { if (!A || A.h >= HOLD) return; const a = A.held, o = A.h++ * W9; put(a, o, ax, ay, az, now); put(a, o + 4, bx - ax, by - ay, bz - az, -u); put(a, o + 8, S, K, .5, 1); put(a, o + 12, 0, heat, wild, torn); put(a, o + 16, F.x, F.y, F.z, F.R); put(a, o + 20, 0, 0, fine || F.w, F.t); on = 1; }

export function init(e, f, hT) {
  E = e; fx = f; q0 = 7; SH.nz.value = noise9(); SH.hT.value = hT; SH.ls = DS.LS;
  { const s = new T.IcosahedronGeometry(1, 5), p = s.attributes.position, by = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(q => Math.round(q * 1e4)).join(); let j = by.get(k); if (j === undefined) { by.set(k, j = P.length / 3); P.push(...v); } I.push(j); } const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); A = new Pool(g, NL, VS1, FS1); }
  { const P = [], I = [], n = 13, m = 8; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = j / m * 6.2832; P.push(i / (n - 1), cos(u), sin(u)); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); B = new Pool(g, NC, VS2, FS2); }
}
/* the test page asks for everything twice on every step: once itself and once through vfx.js */
export const lab = L => { init(L.E, L.fx, L.hT); lab9 = 1; L.FL = L.M.flame; return 1; };
const steady = () => document.body.classList.contains('steady');

/* ---- small fires on the ground: tongues that lick up one after the other ---- */
const spots = Array.from({ length: 24 }, () => ({ t: 0, x: 0, y: 0, z: 0, r: 0, k: 0, s: 0 })); let si = 0;
export function burning(x, z, r, t, s = .5, up = 0) { if (!A) return; const q = spots[si = (si + 1) % spots.length]; q.x = x; q.z = z; q.y = height(x, z) + up; q.r = r; q.t = q.d = t; q.s = s; q.k = 0; on = 1; noise(x, q.y - .2, z, -1.2); F.t = now; lobe(FIRE, x, q.y + s * .3, z, 0, -.2, 0, s * .30, t, 5, -.3, .66, .30, .62, rnd(.1), 0, .85); }
/* burning ground, r wide, for t seconds. Where a fire stands already it lasts longer instead of getting a neighbour */
export function field(x, z, r, t) {
  if (!A) return; for (let i = 0, n = clamp(Math.round(r * 1.7), 1, 7) * (E.high ? 1 : .6); i < n; i++) { const a = i * 2.39996 + rnd(1), g = i ? r * sqrt(i / n) * rnd(.75, 1) : r * rnd(.3), X = x + cos(a) * g, Z = z + sin(a) * g; let q = null; for (const s of spots) if (s.t > 0 && hyp(s.x - X, s.z - Z) < .55 + r * .16) q = s; if (q) q.t = max(q.t, t * .6); else burning(X, Z, rnd(.18, .34), t * rnd(.75, 1), rnd(.45, .85)); }
}
function licks(dt) {
  let any = 0, crowd = 0; for (const q of spots) if (q.t > 0) crowd++; crowd = max(1, crowd / 6); for (const q of spots) { if (!(q.t > 0)) continue; q.t -= dt; any = 1; q.k -= dt; if (q.k > 0) continue; q.k = rnd(.035, .065) * (E.high ? 1 : 2) * crowd; const f = min(1, q.t / q.d * 2.2, (q.d - q.t) * 8 + .3), a = rnd(6.28), u = sqrt(rnd()), r = q.r * u, X = q.x + cos(a) * r, Z = q.z + sin(a) * r, s = q.s * rnd(.75, 1.25) * (1.15 - .6 * u) * f, l = rnd(-.10, .22) * s; noise(q.x, q.y - .2, q.z, -1.2); F.t = 0;
    curl(FIRE, X, height(X, Z) - .05, Z, cos(a) * l, s, sin(a) * l, s * rnd(.20, .28), rnd(.32, .48), rnd(.4, 1.5), cos(a + 1.2), 0, sin(a + 1.2), .74, 0, 0, 0, 0, .58); } return any;
}

/* an animal that burns: tongues along its back that lean against the way it runs. Ask for it on every step */
const p1 = V(), p2 = V();
export function alight(b, dt) {
  if (!A || rnd() > dt * (E.high ? 24 : 12) || hyp(b.x - E.cam.position.x, b.z - E.cam.position.z) > 45) return;
  const B = b.body?.b, r = max(.12, b.K.r * b.size), s = sin(b.yaw), c = cos(b.yaw), o = rnd(-.45, .45) * r, v = clamp(b.speed || 0, 0, 9), l = r ** .8 * rnd(.7, 1.3), k = rnd(-.25, .25) * l; if (B?.chest && B.pelvis) p1.copy(B.chest.getWorldPosition(p1)).lerp(B.pelvis.getWorldPosition(p2), rnd(-.3, 1.2)); else p1.set(b.x, height(b.x, b.z) + (b.air || 0) + .7 * b.size, b.z);
  noise(b.x, p1.y - .3, b.z, -1.2); F.t = 0; curl(FIRE, p1.x + c * o, p1.y - r * .15, p1.z - s * o, c * k - s * v * .09 * l, l, -s * k - c * v * .09 * l, l * rnd(.20, .28), rnd(.30, .46), rnd(.4, 1.5), -s + c * k, 0, -c - s * k, rnd(.72, .86), 0, s * v, 0, c * v, .60);
}

/* half the angle as seen from the mouth, when the hits are counted from a place o behind it */
export const fan = (o, half, R) => atan2((R + o) * sin(half), max(.3 * R, (R + o) * cos(half) - o));
/* ---- a breath of fire: call it on every step while it lasts. x y z: the mouth, half: half the angle, R: as far as it hurts, big: 0 a short puff, 1 the whole show, smoke: with soft dark smoke at the far end and small fires that stay on the ground ---- */
const jets = Array.from({ length: 6 }, () => ({ id: null, hot: 0, n: 0, m: 0, a: 0, b: 0, c: 0, t: 0 }));
export function breath(id, x, y, z, yaw, dip, half, R, dt, big = 1, smoke = 1) {
  if (!A) return; let j = null; for (const q of jets) if (q.hot > 0 && q.id === id) j = q; if (!j) { for (const q of jets) if (!(q.hot > 0)) { j = q; break; } if (!j) return; j.id = id; j.n = floor(rnd(50)); j.a = 1.2; j.b = .4; j.c = 0; j.d = 0; j.t = 0; } j.hot = 3; j.t += dt;
  /* the body opens round the enemy you breathe at (powers.js), and round an animal that breathes at you, so that you see whom to bite */
  if (id === 'me') hole = mine = 1; else if (id.K && mine < .9 && (hole <= 0 || own === id)) { own = id; hole = .3; DS.AT.value.set(id.x, y - .12 * id.size, id.z, .55 * id.K.r + .35 * id.size); }
  const K = FIRE, q = (E.high ? 1 : .5) * mix(.7, 1, big), foe = id.K ? 1 : 0, fr = 1 - exp(-4 * j.t), k = 4.0, v0 = R * 3.95, S = R * (smoke ? .112 : .094), dy = dip; noise(x, y, z, R, yaw);
  /* the root: a long point of white and yellow that stands at the mouth */
  { const l = R * (.42 + (steady() ? 0 : .03) * sin(now * 31)) * min(1, j.t * 9), f = sin(yaw), g = cos(yaw); drop(K, x - f * .05, y, z - g * .05, x + f * l, y + dy * l, z + g * l, R * .070, 1.02, .30); }
  /* yours stands highest in the middle of the far end, or it would be a flat row for whoever looks from behind. A jet that comes towards you stays low */
  for (j.a += dt * (foe ? 66 : 62) * (E.high ? q : q * 1.45); j.a > 1; j.a--) { const n = j.n++, u = ((n * .618034) % 1) * 2 - 1, w = yaw + u * half * .92, mid = smoke ? max(0, 1 - abs(u) * 1.7) : 0, up = mid * rnd(.10, .25) + (smoke ? rnd(-.05, .07) : rnd(-.06, .03)), slow = rnd(.78, 1.04), s = S * mix(.52, foe ? 1.18 : 1.04, rnd() ** 1.25) * (1 + .18 * mid);
    lobe(K, x, y, z, sin(w) * v0 * slow, (dy + up) * v0 * slow, cos(w) * v0 * slow, s, rnd(.62, .84), k, .9, .80, smoke ? .78 : .74, .80, -rnd(dt), .12); }
  /* the hooks: they rise out of the body beside, in the middle and above, and break forward like waves. The small ones lick along the outline */
  for (j.b += dt * 38 * q; j.b > 1; j.b--) { const i = j.m++, top = smoke && i % 5 === 0, big = top || i % 5 === 2, sd = i % 2 ? 1 : -1, low = foe && !big, r = R * fr * (top ? rnd(.55, .90) : big ? rnd(.42, .78) : rnd(.25, .95)), w = yaw + (top ? rnd(-.22, .22) : sd * rnd(foe ? .1 : big ? .35 : .55, big ? .86 : 1)) * half, sx = sin(w), sz = cos(w), l = R * (.35 + .65 * fr) * (big ? rnd(.16, .26) * (foe ? .75 : 1) : rnd(.07, .15)), up = top ? rnd(.95, 1.2) : rnd(.70, 1.0) * (smoke ? 1 : .7), so = (top ? rnd(-.25, .25) : rnd(.1, .6) * sd), X = x + sx * r, Z = z + sz * r, Y = low ? height(X, Z) - .06 : max(y + (dy + (top ? .12 : 0)) * r, height(X, Z) + S * .6) + S * rnd(-.2, .4), hf = rnd(.25, .8), hs = rnd(.5, 1) * (top ? rnd() < .5 ? 1 : -1 : sd);
    curl(K, X, Y, Z, (sx * .45 + sz * so) * l, up * l, (sz * .45 - sx * so) * l, l * rnd(.12, .17), rnd(.36, .54) * (big ? 1.2 : 1), rnd(1.6, 2.7), sx * hf + sz * hs, -.2, sz * hf - sx * hs, .70, 0, sx * R * .4 * fr, low ? 0 : .9, sz * R * .4 * fr, low ? .58 : .34); }
  /* what stays: small fires on the ground, over the whole width that burns */
  if (smoke && j.t > .25) for (j.d = (j.d || 0) + dt * 11 * q; j.d > 1; j.d--) { const w = yaw + rnd(-.6, .6) * half, r = R * rnd(.55, .95); DS.put(x + sin(w) * r, y + dy * r + S * rnd(.8, 1.6), z + cos(w) * r, sin(w) * 1.6, rnd(.9, 2.0), cos(w) * 1.6, [.115, .102, .094], R * rnd(.12, .22), rnd(1.6, 2.8), DS.DUST, -999, .8, .42); }
  if (smoke) for (j.c += dt * 5 * q; j.c > 1; j.c--) { const w = yaw + rnd(-.9, .9) * half, r = R * rnd(.28, .95); burning(x + sin(w) * r, z + cos(w) * r, rnd(.16, .34), rnd(1, 2.1), rnd(.38, .72)); }
}

/* nothing lands beside the lens, it flies to the other side of the explosion instead. a: which way, D: how far */
const W = { x: 0, z: 0, far: 1 }, away = (a, D) => W.far < 1 && hyp(W.x + cos(a) * D - E.cam.position.x, W.z + sin(a) * D - E.cam.position.z) < 5.5 ? a + 3.1416 : a;
/* flames that run outwards over the ground in two rings, from r0 as far as it hurts: close to the lens a large explosion shows its size this way and not as a wall of fire */
function skirt(x, y, z, r0, r1, q, T) {
  const c = E.cam.position, a0 = rnd(6.28), run = (r1 - r0) * .40; for (let j = 0; j < 2; j++) for (let i = 0, m = Math.round((10 + 5 * j) * q); i < m; i++) {
    const a = a0 + j + (i + rnd(-.42, .42)) / m * 6.2832, X = cos(a), Z = sin(a), g = r0 + (r1 - r0) * (.44 * j + rnd(-.04, .06)), px = x + X * g, pz = z + Z * g, d = hyp(px + X * run - c.x, pz + Z * run - c.z); if (d < 4.6) continue;
    const u = clamp(d / 11, .35, 1.1), w = rnd(-.3, .3); for (let n = 0; n < 2; n++) { const s = n ? (rnd() < .5 ? -1 : 1) : 0, l = (n ? rnd(.35, .7) : rnd(.7, 1.5)) * u, X9 = px - Z * s * .22 * u, Z9 = pz + X * s * .22 * u; curl(FIRE, X9, max(height(X9, Z9) - .08, y - .5), Z9, (X * -.25 - Z * (w + s * .3)) * l, l, (Z * -.25 + X * (w + s * .3)) * l, l * rnd(.20, .28), T * rnd(.50, .72) + .06 * j, rnd(.9, 1.9), X, 0, Z, rnd(.72, .84), .07 * j + rnd(.06), X * run * 2.4, 0, Z * run * 2.4, .58); }
  }
}
/* the large ones that went off close to you a moment ago */
const booms = [-9, -9, -9, -9]; let bi = 0;
/* ---- something blows up. r: as far as it hurts ---- */
export function blast(x, y, z, r, K = FIRE, bare = 0) {
  if (!A) return; const q = E.high ? 1 : .5, k = 9; noise(x, y, z, -min(r, 5)); if (K === VOID) return swallow(x, y, z, r, q, bare);
  const c = E.cam.position, dc = hyp(x - c.x, y - c.y, z - c.z), far = clamp((dc - 7 - r) / 9), inn = dc < r + .1, /* the lens stands inside it */ big = clamp((dc - 3 - r) / 5), a0 = rnd(6.28); let more = 0;
  /* the second one in a row close to you is lower and shorter: you still have to see whom you fight */
  if (r > 1.6 && dc < 14 + r) { for (const t of booms) if (now >= t && now - t < 1.5) more++; booms[bi = (bi + 1) % 4] = now; }
  const V9 = mix(clamp(2.3 / r, .36, 1), 1, far), H9 = sqrt(V9), low = more ? .6 : 1, s9 = inn ? 3 : mix(min(r, 3.8), r, big), T9 = (.44 + .07 * r) * mix(.82, 1, V9) * (more ? .75 : 1); W.x = x; W.z = z; W.far = far; if (more > 2) bare = 1; /* the fourth in a row: rings, sparks and numbers say enough */
  if (inn) return around(x, y, z, r, q, T9, a0);
  /* never wider than its balls can cover, or you would see single balls */
  const n = Math.round((7 + r * 2.6) * q), S9 = s9 * .265 * H9 * (E.high ? 1 : 1.3), D9 = min(r * .68, S9 * min(3.6, sqrt(n / 1.8))), up = max(V9, .55) * low;
  if (!bare) lobe(K, x, y + r * .10 * V9, z, 0, .4, 0, max(s9 * .46 * mix(.62, 1, far * far), D9 * .64), T9 * .92, k, mix(.35, .8, far) * r * V9 * low, .66, .56, .42, 0, .1);
  if (!bare) for (let i = 0; i < n; i++) { const e = ((i * .7548) % 1) * 1.15 + .06, D = D9 * rnd(.58, 1), ce = cos(e), a = away(a0 + i * 2.39996, ce * D); lobe(K, x, y, z, cos(a) * ce * D * k, sin(e) * D * k * .85 * up, sin(a) * ce * D * k, S9 * mix(.62, 1.42, rnd() ** 1.3), T9 * rnd(.85, 1.15), k, .3 * r * V9 * low, .71, .62, .50, rnd(.03), .10); }
  if (D9 < r * .55 && !bare) skirt(x, y, z, D9 * .9, r, q, T9);
  /* the crown: tongues whose roots travel with the balls, large ones first and small ones last */
  const m = Math.round((12 + r * 2.4) * q); for (let i = 0; i < m; i++) { const a = away(a0 + (i + rnd(-.36, .36)) / m * 6.2832, r * .8), X = cos(a), Z = sin(a), e = rnd(.15, 1.15) * H9, sm = i % 5 > 1 ? 1 : 0, l = s9 * (sm ? rnd(.22, .42) : rnd(.42, .68)) * mix(.8, 1, V9), s = i % 2 ? 1 : -1, ce = cos(e), se = sin(e), g = D9 * (sm ? rnd(.78, 1.08) : rnd(.62, .9)) * 9; curl(K, x, y + r * .06, z, X * ce * l, se * l * (.6 + .4 * low), Z * ce * l, l * rnd(.105, .155), T9 * rnd(.62, .95), rnd(1.4, 2.5), -Z * s * .8, .55, X * s * .8, .69, sm ? rnd(.06, .30) : rnd(.02, .08), X * ce * g, se * g * .85 * up, Z * ce * g, .34, 9); }
  if (r > 1.4 && y < height(x, z) + 1.6) for (let i = 0, h = Math.round((1.5 + r * .35) * q); i < h; i++) { const a = a0 + i * 2.6, g = r * rnd(.25, .75); burning(x + cos(a) * g, z + sin(a) * g, rnd(.14, .24) + r * .02, rnd(.9, 1.9), rnd(.34, .5) + r * .05); }
}
/* round yourself: a closed ring of fire that rolls away from you and stays open in the middle, a crown that stands high beyond you and low in front of the lens, and rings that run as far as it hurts */
function around(x, y, z, r, q, T, a0) {
  F.R = -200; const K = FIRE, k = 9, c = E.cam.position, h = hyp(x - c.x, z - c.z) || 1, ux = (x - c.x) / h, uz = (z - c.z) / h, n9 = 44, D0 = min(r * .42, 2.45), n = 26, s = D0 * .15; let i; /* the balls are only the glowing foot. What stands up are tongues: tall balls looked like a row of pumpkins. The same number at every quality */
  for (i = 0; i < n; i++) { const a = a0 + (i + rnd(-.3, .3)) / n * 6.2832, X = cos(a), Z = sin(a), D = D0 * rnd(.74, 1.18), f = X * ux + Z * uz; if (f < -.30) continue; lobe(K, x + X * D * .4, y - .2, z + Z * D * .4, X * D * .6 * k, rnd(.2, 1.6), Z * D * .6 * k, s * rnd(.6, 1.15) * (1 + .30 * f), T * rnd(.62, 1.0), k, .7, .78, .70, .95, rnd(.05), .12, .5); }
  for (i = 0; i < n9; i++) { const a = a0 + (i + rnd(-.45, .45)) / n9 * 6.2832, X = cos(a), Z = sin(a), f = X * ux + Z * uz, l = mix(.55, 2.9, clamp(f * .55 + .5)) * (i % 3 ? rnd(.38, .72) : rnd(.80, 1.12)), t = i % 2 ? 1 : -1, g = D0 * rnd(.50, .72) * 9; curl(K, x + X * D0 * .4, y - .15, z + Z * D0 * .4, (X * .34 - Z * t * .24) * l, l, (Z * .34 + X * t * .24) * l, l * rnd(.15, .22), T * rnd(.60, 1.0), rnd(1.0, 2.2), X * .5 - Z * t * .8, -.1, Z * .5 + X * t * .8, .74, rnd(.02, .14), X * g, .6, Z * g, .34, 9); }
  skirt(x, y, z, D0 * 1.15, r, q, T); for (i = 0; i < 5 * q; i++) { const a = a0 + i * 2.6, g = r * rnd(.35, .75), X = x + cos(a) * g, Z = z + sin(a) * g; if (hyp(X - c.x, Z - c.z) > 5) burning(X, Z, .34, rnd(.9, 1.9), rnd(.5, .8)); }
}

/* the void swallows: a black heart with a burning rim, torn pieces that turn round it and are drawn in, then rags of dark smoke */
function swallow(x, y, z, r, q, bare) {
  const a0 = rnd(6.28), T9 = .52 + .05 * r, m = Math.round((9 + r * 2) * q), s = rnd() < .5 ? -1 : 1; if (!bare) lobe(VOID, x, y + r * .14, z, 0, .3, 0, r * .42, T9, 7, .2, 1.1, .5, .30, 0, -.15);
  for (let i = 0; i < m; i++) { const a = a0 + (i + rnd(-.3, .3)) / m * 6.2832, X = cos(a), Z = sin(a), d = r * rnd(.72, 1.04), l = r * rnd(.55, .95), L = T9 * rnd(.60, .85); curl(VOID, x + X * d, y + r * rnd(-.05, .55), z + Z * d, (-Z * s * .95 - X * .35) * l, rnd(-.1, .3) * l, (X * s * .95 - Z * .35) * l, l * rnd(.085, .125), L, rnd(2.1, 3.1), -X, .1, -Z, 1, rnd(0, T9 * .28), -X * d * 2.6, 0, -Z * d * 2.6); }
  for (let i = 0, k = Math.round((4 + r * .8) * q); i < k; i++) { const a = a0 + i * 2.39996, v = r * rnd(1.0, 2.2), l = T9 * rnd(.55, .85); lobe(VOID, x, y + r * .15, z, cos(a) * v, r * rnd(.3, 1.6), sin(a) * v, r * rnd(.06, .12), l, 5, .3 + .1 * r, .55, .6, 1.15, T9 * rnd(.30, .50), .1); }
}

/* ---- a ball of fire in flight, asked for again on every step: a short hot head, a longer thin tail that whips and tears, and small tongues that come off it.
   d: which way it flies, w: the same a moment ago (the tail lags behind), r: how thick, L: how long the tail, t: how long it has been flying, rock: a stone flies in front (its radius), the fire closes round it and breaks backwards from its rim ---- */
const mq = { x: 0, y: 0, z: 0, t: 9 };
export function ball(x, y, z, dx, dy, dz, wx, wy, wz, r, L, t, dt, heat = .56, rock = 0, pace = 0) { // pace: how fast a stone flies, when several are in the air at once
  if (!A || A.h > HOLD - 3) return; const b = rock || r, f = (r > .8 ? .56 : .30) / r, n = rock ? rock * .42 : r; let sp = b * 14; noise(x, y, z, 0); F.t = now - t;
  if (pace) sp = pace; else if (rock) { const u = t - mq.t; sp = u > 0 && u < .2 ? min(60, hyp(x - mq.x, y - mq.y, z - mq.z) / u) * 1.12 : 0; mq.x = x; mq.y = y; mq.z = z; mq.t = t; }
  drop(FIRE, x - wx * L * .45, y - wy * L * .45, z - wz * L * .45, x + dx * n, y + dy * n, z + dz * n, r * .96, heat + .10, .62, .001, f, .35);
  drop(FIRE, x - wx * L * 1.3, y - wy * L * 1.3, z - wz * L * 1.3, x + dx * n * .1, y + dy * n * .1, z + dz * n * .1, r * (rock ? .80 : .70), heat, .75, .001, f, 1);
  if (rnd() < dt * (E.high ? 1 : .5) * (rock ? 72 : 26)) { const a = rnd(6.28), h = hyp(dx, dz) || 1, ca = cos(a), sa = sin(a), X = dz / h * ca - dx * dy / h * sa, Y = h * sa, Z = -dx / h * ca - dz * dy / h * sa, l = b * (rock ? rnd(1.9, 3.4) : rnd(1.6, 2.8)), g = b * (rock ? .95 : .5), o = rock ? .1 : .3, u = rock ? .30 : .55, v = sp; curl(FIRE, x + X * g - dx * b * o, y + Y * g - dy * b * o, z + Z * g - dz * b * o, (X * u - dx) * l, (Y * u - dy) * l, (Z * u - dz) * l, l * (rock ? .17 : .15), rnd(.2, .32), rnd(-1.4, -.6), X, Y, Z, .66, 0, dx * v, dy * v, dz * v); }
}

/* the line of a red warning sign stays free of fire: the four nearest to the lens (vfx.js, rings) */
const dg = [0, 0, 0, 0]; function signs() { const c = E.cam.position, l = SH.sg.value; let n = 0; for (const o of fx.rings) { if (!o.hold || !(o.r > .5)) continue; const d = hyp(o.x - c.x, o.z - c.z) - o.r; if (d > 20) continue; let i = -1; if (n < 4) i = n++; else for (let j = 0, m = d; j < 4; j++) if (dg[j] > m) { m = dg[j]; i = j; } if (i >= 0) { dg[i] = d; l[i].set(o.x, height(o.x, o.z) + .09, o.z, o.r); } } SH.sgn.value = n; }
/* the hole in the body (DS.AT) is closed a moment after the breath. mine: you breathe yourself, own: the animal that has it */
let hole = 0, mine = 0, own = null;
export function clear() { if (!A) return; for (const p of [A, B]) { p.n = p.h = p.was = 0; p.m.visible = false; } for (const q of jets) q.hot = 0; for (const q of spots) q.t = 0; booms.fill(-9); on = 0; now = 0; own = null; hole = mine = DS.AT.value.w = 0; }
export function step(dt) {
  if (lab9 && (lab9 = 3 - lab9) === 2) return; mine = max(0, mine - dt); if (hole > 0 && (hole -= dt) <= 0) { DS.AT.value.w = 0; own = null; } if (!on) { if (now > 90) { now = 0; booms.fill(-9); } return; }
  now += dt; const l = licks(dt); for (const q of jets) if (q.hot > 0) q.hot--; signs(); SH.now.value = now; SH.sea.value = SEA.y; SH.pond.value.set(POND.x, POND.z, POND.y, POND.r + 4); SH.fogD.value = E.scene.fog.density; SH.calm.value = steady() ? 1 : 0; const a = A.step(), b = B.step(); on = l || a || b ? 1 : 0;
}
export const info = () => ({ on, lobes: A?.g.instanceCount * A?.m.visible, curls: B?.g.instanceCount * B?.m.visible, tris: [A, B].reduce((s, p) => s + (p.m.visible ? p.g.index.count / 3 * p.g.instanceCount : 0), 0) });
