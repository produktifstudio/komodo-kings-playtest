// Bodies for ice, wind and lightning: crystals that shoot out of the ground, stand and break to pieces, needles and flakes that fly, snow that is driven over the ground, frost that grows like feathers.
// Three meshes made once, each a ring of pieces that is written over. A piece knows when it was born and where it goes, the graphics card does the moving.
// Nothing here hurts anybody. The soft layers (sparks, chips, mist, flashes, marks) stay in vfx.js, shots.js, dust.js and scars.js: this is what they stand round.
import * as T from 'three';
import { U, SKY } from './engine.js';
import { V, height, clamp, smooth, rnd, SIZE, N as GN, POND, SEA, LAND as ISLE, tall } from './island.js';
import * as DS from './dust.js'; import * as BK from './block.js';
const { sin, cos, tan, min, max, abs, hypot: hyp, ceil, PI, sqrt } = Math, TAU = PI * 2, NS = 640, NW = 110, NG = 14, F = 16;
let E, fx, M = [], now = 0, own = false, hot = 0; const pool = n => ({ n, d: new Float32Array(n * F).fill(-99), i: 0, end: -1, top: 0, fresh: 0, b: null, m: null }), S = pool(NS), W = pool(NW), G = pool(NG);
const Q = { now: { value: 0 }, nz: { value: null }, fern: { value: null }, snow: { value: 0 }, kGl: U.gl, kGb: U.gb, hT: { value: null }, pond: { value: new T.Vector4(0, 0, -99, 0) }, sea: { value: 0 }, fog9: { value: .0045 }, calm: { value: 0 }, aa: { value: 1 }, me9: { value: new T.Vector3() }, at: DS.AT, lu: DS.LI, ls: DS.LS, nt: U.night, farMap: U.farMap, farMat: U.farMat, farOn: U.farOn, kS: U.sky, kSun: U.sun, kClear: U.clear, kAim: U.aim, kFoe: U.foe, sg: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, -9, 0)) } };

/* ---- what all three share ---- */
const HOLE = `/* open where it would stand between the lens and the player, or in front of the enemy you fight (lens.js, aside.js): 0 open, 1 closed */
float tube(vec4 A,vec3 p){float t=clamp(dot(p,A.xyz)/max(dot(A.xyz,A.xyz),.01),0.,1.),r=max(A.w*1.8*mix(.25,1.,t),.001);return max(smoothstep(.55,1.15,length(p-A.xyz*t)/r),smoothstep(.95,1.,t));}
float hole(vec3 p){return min(tube(kAim,p),tube(kFoe,p));}`, HEAD = `uniform float now,calm,nt;uniform vec4 kAim,kFoe,at;uniform vec3 me9;
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
${HOLE}`;
/* signs on the ground (fx.rings): how far outside of the nearest one, below 0 inside */
const SIGN = 'uniform vec4 sg[6];float sign9(vec2 p){float d=9.;for(int i=0;i<6;i++)d=min(d,distance(p,sg[i].xy)-sg[i].z);return d;}';
/* sun or shade at a place, the same way as in dust.js */
const LIT = 'uniform float farOn;uniform vec3 lu,ls;uniform sampler2D farMap;uniform mat4 farMat;varying vec3 li;void lit9(vec3 q){vec3 f=(farMat*vec4(q+vec3(0.,.25,0.),1.)).xyz*.5+.5;li=farOn>.5&&f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.?mix(ls,lu,step(f.z-.001,texture2D(farMap,f.xy).r)):lu;}';
const LAND = `uniform sampler2D hT;uniform vec4 pond;uniform float sea;float hx(ivec2 i){return texelFetch(hT,clamp(i,ivec2(0),ivec2(${GN})),0).r;}
float gy(vec2 w){vec2 q=(w/${SIZE.toFixed(1)}+.5)*${GN.toFixed(1)};ivec2 i=ivec2(floor(q));vec2 f=fract(q);float h=mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+ivec2(1,1)),f.x),f.y);return max(h,max(sea,distance(w,pond.xy)<pond.w?pond.z:-99.));}`;
/* the same haze as everything else, and the steps of colour: hard, with an edge of about one pixel. nz: r soft clouds, g the walls between cells, b other clouds, a one number for every cell */
const TAIL = `uniform float now,nt,calm,fog9,kClear,aa;uniform vec3 kSun;uniform sampler2D nz;varying vec3 li;${SKY}
vec3 haze(vec3 c,vec3 p){vec3 fw=p-cameraPosition;float fd=max(length(fw)-kClear,0.),wy=cameraPosition.y+fw.y,fa=1.-exp(-fd*fog9*(.4+.6*exp(-max(wy,0.)*.045)));vec3 d=fw;d.y=abs(d.y)*.3+.015;return mix(c,skyCol(normalize(d),kSun)*.88,fa);}
float st(float a,float q){float w=clamp(fwidth(q)*.8,.012,.09);return smoothstep(a-w,a+w,q);}
/* golden light on blue would be grey: cold things take the strength of the light and only a part of its colour */
vec3 cold(float warm){return mix(li,vec3(dot(li,vec3(.3,.45,.25))),1.-warm)*.70+.07+.10*nt;}`;

/* ---- 1. crystals. Three pieces that fit together, so that one can fall apart: foot, middle, tip. f: how far to the left and the right edge, which ring. g: height, piece, facet ---- */
function crystal() {
  const n = 6, A = [0, .92, 1.95, 3.0, 4.3, 5.2], K = [1, .84, .97, 1.08, .80, .98], Y = [[0, 0, 0, 0, 0, 0], [.30, .38, .33, .41, .29, .36], [.66, .58, .69, .60, .67, .57], [.76, .84, .88, .80, .71, .70]], R = [.86, 1, .86, .62], P = [], f = [], g = [];
  const at = (r, j) => { j %= n; return [cos(A[j]) * K[j] * R[r], Y[r][j], sin(A[j]) * K[j] * R[r]]; }, tip = [.16, 1, -.10], put = (p, a, b, w, c, k) => { P.push(...p); f.push(a, b, w); g.push(p[1], c, k); };
  for (let j = 0; j < n; j++) {
    for (let r = 0; r < 3; r++) { const a = at(r, j), b = at(r, j + 1), c = at(r + 1, j), d = at(r + 1, j + 1), k = j + r * 7; put(a, 0, 1, r, r, k); put(c, 0, 1, r + 1, r, k); put(b, 1, 0, r, r, k); put(b, 1, 0, r, r, k); put(c, 0, 1, r + 1, r, k); put(d, 1, 0, r + 1, r, k); }
    const a = at(3, j), b = at(3, j + 1); put(a, 0, 1, 3, 2, j + 21); put(tip, 0, 0, 4, 2, j + 21); put(b, 1, 0, 3, 2, j + 21);
  }
  /* the broken faces, seen only when it has fallen apart */
  for (const [r, c, up] of [[1, 0, 1], [1, 1, 0], [2, 1, 1], [2, 2, 0]]) for (let j = 1; j < n - 1; j++) { const t = [at(r, 0), at(r, j), at(r, j + 1)]; if (!up) t.reverse(); for (const p of t) put(p, .5, .5, r + .5, c, 30 + r * 2 + up); }
  return { P, f, g };
}
/* a0: place, birth. a1: where it points, length. a2: radius, seed, seconds until it breaks, kind (0 stands, 1 flies and tumbles, 2 flies like an arrow and sticks in the ground). a3: speed, ground; for one that stands: x how white hot it is born, y how much of a needle, z how much of it stays where the view must be free */
const SV = `attribute vec3 f,g;attribute vec4 a0,a1,a2,a3;varying vec3 vP,vF,vG;flat varying vec4 vI;${HEAD}${LIT}${SIGN}
mat3 rot(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){float t=now-a0.w,L=a2.z,K=a2.w,sd=a2.y,ln=a1.w,R=a2.x;if(t<0.||t>L+(K<.5?.62:0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 ax=a1.xyz,p=position,q,mid,v9=a3.xyz;float t2=0.,cr=0.,ho=0.;
if(K>.5){float lo=a3.w+(K<1.5?R*.5:.02),tl=(v9.y+sqrt(max(v9.y*v9.y+19.*max(a0.y-lo,0.),0.)))/9.5;t2=min(t,tl);if(K>1.5)ax=normalize(v9-vec3(0.,9.5*t2,0.));}
vec3 sx=normalize(cross(ax,vec3(.312,.201,.929))),sz=cross(sx,ax);float ro=sd*43.;vec3 X=sx*cos(ro)+sz*sin(ro),Z=sz*cos(ro)-sx*sin(ro);
p.x*=.78+.5*h1(sd+.1);p.z*=.78+.5*h1(sd+.7); /* no two alike */
if(K<.5){float nd=a3.y,sl=1.-nd*.62*smoothstep(0.,.8,p.y),big=smoothstep(.85,1.35,ln);p.x*=sl;p.z*=sl;p.x+=.34*(h1(sd+3.)-.5)*p.y*p.y;
 mid=a0.xyz+ax*ln*.55;vec3 mv=(viewMatrix*vec4(mid,1.)).xyz;float k=1.-pow(1.-clamp(t/.11,0.,1.),2.6),free=min(hole(mv),smoothstep(.6,1.7,-mv.z));k*=mix(a3.z,1.,free);if(a3.z<.33)k*=mix(.34,1.,smoothstep(-.1,.4,sign9(a0.xz))); /* a red ring stays readable. Not for fx.spike, which is a sign itself in some places */
 float r=R*mix(.4,1.,k)*mix(.5,1.,free);q=a0.xyz+ax*p.y*ln*k+(X*p.x+Z*p.z)*r;cr=smoothstep(L-.24,L-.03,t);ho=a3.x*exp(-t*9.);
 /* it falls to pieces. A long one is not thrown up: it drops at once, the tip melts first, and nothing stays in the air */
 float ch=g.y,b=t-L-h1(sd*7.+ch*1.7)*.05*(ch+1.)*.5;if(b>0.){vec3 c=a0.xyz+ax*ln*k*(ch<.5?.17:ch<1.5?.48:.80),d=q-c,v=vec3(h1(sd+ch*3.1)-.5,mix(.30+.45*h1(sd+ch),-.10,big),h1(sd+ch*5.3)-.5)*vec3(2.6,2.2,2.6)*sqrt(min(ln,1.5)+.1)+ax*mix(.7,.15,big);if(ch<.5)v*=.22;
  float G=mix(5.,8.6,big),lo=a3.w+R*.35,tl=(v.y+sqrt(v.y*v.y+4.*G*max(c.y-lo,0.)))/(2.*G),b2=min(b,tl),al=dot(d,ax),sp=smoothstep(0.,.07,b)*step(.5,ch);c+=v*b2-vec3(0.,G*b2*b2,0.);d=(d-ax*al)*mix(1.,.62,sp)+ax*al*mix(1.,1.16,sp); /* a splinter, not a lump */
  vec2 en=mix(vec2(.17,.52),ch<.5?vec2(.12,.46):ch<1.5?vec2(.06,.30):vec2(.03,.24),big);q=c+rot(normalize(vec3(h1(sd+ch)-.5,h1(sd+ch*2.)-.5,.3)),b2*(5.+7.*h1(sd+ch*4.))*mix(1.,.6,big))*d*(1.-smoothstep(en.x,en.y,b))*mix(1.,.84,smoothstep(0.,.05,b));}}
else{mid=a0.xyz+v9*t2-vec3(0.,4.75*t2*t2,0.);vec3 mv=(viewMatrix*vec4(mid,1.)).xyz;float s9=smoothstep(0.,.05,t)*(1.-smoothstep(L*.66,L,t))*smoothstep(.7,2.2,-mv.z);
 if(K<1.5)q=mid+rot(normalize(vec3(h1(sd)-.5,h1(sd+2.)-.5,h1(sd+4.)-.5)+.01),t2*(6.+9.*h1(sd+6.)))*(ax*(p.y-.5)*ln+(X*p.x+Z*p.z)*R)*s9;
 else{float sl=1.-.55*p.y;s9*=mix(.3,1.,hole(mv));q=mid+(ax*(p.y-.62)*ln+(X*p.x+Z*p.z)*R*sl)*s9;}
 ho=.8*exp(-t*6.);}
lit9(mid);vP=q;vF=f;vG=vec3(g.x,g.z,K<.5?(q.y-a3.w)/max(R,.02):9.);vI=vec4(sd,cr,ho,R);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const SF = `uniform float snow;varying vec3 vP,vF,vG;flat varying vec4 vI;${TAIL}
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vec3 Vw=normalize(vP-cameraPosition),N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,Vw)>0.)N=-N;float id=floor(vG.y+.5)+floor(vI.x*997.),h=hs(id),h2=hs(id+7.7),s=dot(N,kSun);
/* inside: clouds and walls that lie deeper than the skin, so that they slide when you move */
vec3 ip=vP+refract(Vw,N,.76)*vI.w*1.5;vec2 iq=vec2(ip.x*.8+ip.z*.6,ip.y*.55+ip.z*.3)*.55;float n=texture2D(nz,iq).r,ce=texture2D(nz,iq*1.7+vI.x).a,e=min(vF.x,vF.y);
float cut=step(.5,h2)*2.-1.,gem=cut*(vF.x-.5)*1.1+(fract(vF.z)-.5)*.9+(h-.5)*.8; /* a second tone across every facet, as in a cut stone */
/* dark and blue below, light at the tip, and every crystal a little different, so that a row of them does not melt into one pale wall */
float q=.43+.27*s+.10*N.y+.30*(h-.5)+.17*st(.02,gem)+(n-.5)*.60+(ce-.5)*.14+.42*(vG.x-.46)+.20*(hs(vI.x*31.7)-.5)+step(8.,vG.z)*step(vI.w,.07)*(mix(-.20,.40,vG.x)-.40*snow); /* the last part: a splinter in the air is deep blue at its tail and white at its tip, so it stands out against the dark earth and the pale sky. Over snow it is blue, or nobody sees it */
/* the sun behind it shines through */
float back=pow(max(dot(Vw,kSun),0.),3.)*(1.-.5*nt);q+=back*.26;
vec3 c=mix(vec3(.012,.120,.345),vec3(.050,.400,.745),st(.26,q));c=mix(c,vec3(.30,.79,1.01),st(.51,q));c=mix(c,vec3(.92,1.06,1.09),st(.76,q));
/* white edges, and the cracks before it breaks */
float fe=fwidth(e),wd=(.012+.075*h2*h2+.045*smoothstep(.1,.8,s))*(.35+1.3*n),ln=(1.-smoothstep(wd,wd+max(fe*1.1,.012),e))*(1.-.75*smoothstep(.10,.34,fe));float ring=vF.z>2.5&&vF.z<3.5?abs(vF.z-3.):9.;ln=max(ln,(1.-smoothstep(.03,.03+max(fwidth(vF.z)*1.1,.02),ring))*step(.35,h2));if(vF.x>.499&&vF.x<.501&&vF.y>.499&&vF.y<.501)ln=0.;ln*=.62+.38*smoothstep(-.3,.3,s);
float ck=min(abs(vF.z-1.),abs(vF.z-2.)),wl=texture2D(nz,vP.xy*.9+vP.z*.7).g,cr=vI.y*max(1.-smoothstep(.03,.03+fwidth(vF.z)*1.2+.03,ck),1.-smoothstep(.05,.13,wl));
float foot=1.-smoothstep(.02,.40,vG.z+(n-.5)*1.1); /* frost has settled on the foot */
c=mix(c,mix(vec3(.42,.72,.92),vec3(.86,1.02,1.08),st(.42,n+.25*s)),foot*.85);c=mix(c,vec3(.93,1.06,1.08),max(ln,cr)*.92);
/* the light that lives in it: strongest in the middle of a facet, a deep clear blue, so that it glows by day as well and the edges stay white */
float in9=smoothstep(.02,.42,e+.12*(n-.5))*(1.-foot);
vec3 lt=cold(.30+.35*smoothstep(.2,.9,s))*(.82+.34*max(s,0.)),Lg=mix(vec3(.16,.62,1.),vec3(.45,.88,1.05),nt)*(in9*(.13+.20*nt)*(.45+st(.26,q)+st(.51,q))+cr*.45+back*.50*st(.51,q))+vec3(.55,.90,1.05)*ln*(.16+.22*nt)+c*c*.12+vec3(.45,.90,1.1)*vI.z*(1.1-.5*calm);
/* a facet that throws the sun at the lens flashes, most of all on small pieces that tumble */
float sf=pow(max(dot(reflect(Vw,N),kSun),0.),14.);Lg+=vec3(1.05,.96,.80)*sf*(1.-.55*nt)*(1.-.5*calm)*(vG.z>8.?1.15:.30);
vec3 o=haze(c*lt+Lg,vP);gl_FragColor=vec4(o,1.+max(Lg.r,max(Lg.g,Lg.b))/3.);}`;

/* ---- 2. sheets: a strip of cloth without cloth. position: u from the tail to the head, v across. b0: place, birth. b3: seconds, seed, kind, and one more number
   kind 0 driven snow round an upright axis: b1 radius, angle, sweep, turn. b2 height, width, how much wider at the top, 1 when it goes with the player. b3.w how far its head climbs
   kind 1 snow that a cold breath drives over the ground: b1 direction, height of the mouth over the ground, how high it flies, length. b2 how much wider with every metre, reach, up or down at the mouth, tilt. b3.w how wide it begins
   kind 2 shell of a discharge: b1 radius, angle, sweep, twist. b2 lower and upper edge, turn, flatness
   kind 3 one stroke of a ball that whirls: b1 radius, angle, sweep, turn. b2 speed x, z, how far from the middle, how wide
   Kinds 0 and 1 are no cloth to look at: they only carry many small needles, streaks and flakes (dash in WF), whose size is given in metres. vW: how wide the strip is, how fast they run ---- */
const WV = `attribute vec4 b0,b1,b2,b3;varying vec3 vP,vN;varying vec4 vS,vU;varying vec3 vW;${HEAD}${LIT}${LAND}${SIGN}
void main(){float t=now-b0.w,L=b3.x,sd=b3.y,K=floor(b3.z+.01),u=position.x,v=position.y,x=v-.5;if(t<0.||t>L){gl_Position=vec4(2.,2.,2.,1.);return;}
float a=t/L,g9=0.;vec3 q,n;vec2 w;float bow=1.-4.*x*x,free=1.;vW=vec3(1.,0.,0.);
if(K<.5){vec3 C=b2.w>.5?me9:b0.xyz;float A=b1.y+b1.w*t+(u-1.)*b1.z,wd=b2.y,up=b3.w*(u-.4),y=b2.x+up+x*wd+.10*sin(A*2.3+sd*9.),r=b1.x+b2.z*y+.16*wd*bow+.30*sin(A*1.7+sd*5.);
 vec2 o=vec2(sin(A),cos(A)),cd=cameraPosition.xz-C.xz;float fr=dot(o,cd)/max(length(cd),.1);y*=mix(.75,1.35,smoothstep(.2,-.8,fr));q=C+vec3(o.x*r,0.,o.y*r);g9=max(gy(q.xz),C.y-1.2);q.y=g9+max(y,.05+.05*v);n=normalize(vec3(o.x,x*1.2-.2,o.y));w=vec2(A*b1.x,x*wd+sd*11.);vW=vec3(wd,b1.w*b1.x*.30,0.);
 free=1.-smoothstep(.10,.62,fr);if(y<1.4)free*=smoothstep(-.2,.6,sign9(q.xz));} /* never on the side of the lens, and never low over a red ring */
else if(K<1.5){vec3 f=vec3(sin(b1.x),0.,cos(b1.x)),r9=vec3(f.z,0.,-f.x);float hd=b2.y*(1.-exp(-t*4.4)),s=max(hd-(1.-u)*b1.w*(1.-exp(-t*9.)),0.),wd=b3.w+b2.x*s,far=s/b2.y;
 q=b0.xyz+f*s+r9*(x*wd+.12*sin(s*1.3+sd*20.)*far);g9=gy(q.xz);float fly=b0.y+b2.z*s+.0035*s*s,low=g9+b1.z*(.35+1.1*far)+.09*sin(s*1.9+sd*31.)*far+x*wd*b2.w;q.y=max(mix(fly,low,smoothstep(.4,2.6,s)),g9+.05+.05*v);n=normalize(vec3(0.,1.,0.)+r9*(x*.8+b2.w)-f*.12);w=vec2(s,x*wd);vW=vec3(wd,11.,s);
 free=smoothstep(-.1,.5,sign9(q.xz));}
else if(K<2.5){float ex=1.-exp(-t*13.),A=b1.y+(u-.5)*b1.z,la=mix(b2.x,b2.y,v),r=b1.x*(ex+.10*a);vec3 o=vec3(cos(la)*sin(A),sin(la)*b2.w,cos(la)*cos(A));q=b0.xyz+o*r*(1.+.05*sin(A*5.+la*7.));q.y+=gy(q.xz)-gy(b0.xz);n=vec3(la,0.,0.);w=vec2(A/6.2831853,la*.30)*floor(1.+b1.x/4.5);} /* the threads stay as thin in a large one */
else{vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),bk=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); /* strokes that lie on a round body and all turn the same way, always seen from the front */
 float R=b1.x*(1.-exp(-t*20.)),A=b1.y+b1.w*t+u*b1.z,pn=sin(3.1416*pow(u,.62)),r=R*(b2.z*mix(1.10,.86,u)+x*b2.w*pn);q=b0.xyz+vec3(b2.x,0.,b2.y)*t+(rt*cos(A)+up*sin(A))*r+bk*sqrt(max(R*R-r*r,0.))*.8;q.y=max(q.y,gy(q.xz)+.04+.04*v);n=vec3(r/b1.x,pn,0.);w=vec2(A*2.4-now*3.,r/b1.x*2.4);}
vec4 m=viewMatrix*vec4(q,1.);free*=hole(m.xyz)*smoothstep(1.2,K>1.5&&K<2.5?4.8:3.4,-m.z);if(at.w>0.&&K>.5&&K<1.5)free*=smoothstep(at.w*.65,at.w*1.25,distance(q,at.xyz));if(K<1.5)vW.z=q.y-g9;
lit9(q);vP=q;vN=n;vS=vec4(sd,a,K,free);vU=vec4(u,v,w);gl_Position=projectionMatrix*m;}`;
const WF = `varying vec3 vP,vN;varying vec4 vS,vU;varying vec3 vW;${TAIL}
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
/* pointed dashes that run along a strip in rows. p: along in metres, across in rows. W: metres from one row to the next, len: metres from one dash to the next, thin: how thick, many: how many of the places are taken. x: how far inside in metres, y: a number of its own, z: across from edge to edge */
vec3 dash(vec2 p,float W,float len,float thin,float many,float run,float sd){float j=floor(p.y),r=hs(j*3.7+sd*91.),X=(p.x-now*run*(.82+.36*r))/(len*(.75+.6*r))+r*37.,i=floor(X),f=fract(X)-.5,k=hs(i*1.3+j*7.1+sd*13.),l=.24+.25*hs(i*2.9+j*3.3),h=W*thin*(.55+.9*k*k)*(1.-f*f/(l*l)),y=(fract(p.y)-.5-(k-.5)*.5)*W;h=max(h,-1.);float on=step(hs(i*5.3+j*1.9+sd*29.),many);return vec3(on>.5?h-abs(y):-W,k,y/max(h,1e-3));}
void main(){float u=vU.x,v=vU.y,a=vS.y,K=vS.z,free=vS.w,m,q;vec2 w=vU.zw;vec3 c=vec3(0.),L=vec3(0.);
if(K>1.5&&K<2.5){ /* a skin of light that tears into a net, and the net into threads */
 float la=vN.x,j=texture2D(nz,w*vec2(3.,2.)).r-.5,wl=texture2D(nz,w+vec2(j*.10,j*.07)).g,th=mix(1.05,.05,pow(a,.55))-.22*la*smoothstep(0.,.4,a)+(1.-smoothstep(0.,.10,min(u,1.-u)))*-.25;
 m=th-wl-(1.-free);q=(th-wl)/max(th,.05);float he=exp(-a*2.2);L=mix(vec3(.05,.48,1.15),vec3(.22,1.05,1.6),st(.12,q));L=mix(L,vec3(1.6,2.15,2.3)*(1.-.38*calm),st(.55-.18*he,q))*(.70+.5*he*(1.-.6*calm));}
else if(K>2.5){ /* strokes of a brush on a ball of light: three blues and white, brightest near the middle */
 float n1=texture2D(nz,w*vec2(.075,.55)+vS.x).r,x=abs(v-.5)*2.;m=n1*.55+.62-x*x*.55-(1.-smoothstep(0.,.10,a))*.4-smoothstep(.60,1.,a)*1.1-(1.-free)*1.3-.35*smoothstep(.75,1.,abs(u-.5)*2.);q=n1*.75+.62*(1.-vN.x)+(vS.x-.5)*.42-.02;
 L=mix(vec3(.03,.30,.92),vec3(.08,.62,1.30),st(.30,q));L=mix(L,vec3(.38,1.25,1.75),st(.52,q));L=mix(L,vec3(1.5,2.1,2.25),st(.72,q))*(1.-.45*calm);}
else{ /* snow and splinters of ice in the wind */
 vec3 d,e;float die=smoothstep(.42,1.,a),many;
 if(K>.5){many=.62*smoothstep(0.,.20,u)*(1.-smoothstep(.70,1.,u))*(1.-die);float W=vW.x/9.;d=dash(vec2(w.x,v*9.),W,1.5,.10,many,vW.y,vS.x);e=dash(vec2(w.x,v*9.+.5),W,.36,.085,many*.9,vW.y*1.15,vS.x+.37);}
 else{many=.44*smoothstep(0.,.24,u)*(1.-smoothstep(.74,1.,u))*smoothstep(0.,.18,a)*(1.-smoothstep(.70,1.,a))*(1.-.6*smoothstep(.8,2.,vW.z));float N=max(4.,floor(vW.x/.13)),W=vW.x/N,wy=.55*sin(w.x*.9+vS.x*40.)+.35*sin(w.x*2.3-vS.x*70.);d=dash(vec2(w.x,v*N+wy),W,.62,.085,many*.8,vW.y,vS.x);e=dash(vec2(w.x,v*N+wy*1.4+.5),W,.24,.13,many,vW.y*1.3,vS.x+.37);}
 if(e.x>d.x)d=e;m=d.x*step(.02,free)-(1.-free)*.10;float px=fwidth(w.y)+fwidth(vP.y)*.5;m+=min(px*.25,.012)*step(0.,d.x+px*.25);
 vec3 N=normalize(vN);float s=dot(N,kSun);q=.62+.20*s+(d.y-.5)*.75-.10*d.z; /* most are white, about a third are a deep blue, so that they stand out against a pale sky and against dark earth */
 c=mix(K>.5?vec3(.07,.36,.74):vec3(.34,.56,.84),vec3(.52,.82,1.05),st(.42,q));c=mix(c,vec3(1.02,1.11,1.15),st(.60,q));c*=cold(.34)*(K>.5?1.16:1.10);L=vec3(.35,.80,1.05)*((K>.5?.10:.05)+.16*st(.60,q))*(1.+.6*nt);}
float cv=clamp(m/clamp(fwidth(m),1e-4,.10)+.5,0.,1.);if(cv<mix(.5,.22,aa))discard;
vec3 o=haze(c+L,vP);gl_FragColor=vec4(o,cv<.999?cv:1.+max(L.r,max(L.g,L.b))/3.);}`;

/* ---- 3. frost on the ground: it grows from the middle outwards, or along a breath, as feathers of ice, and melts back to its finest twigs. b0: x, z, radius, birth. b1: direction, half the angle, seconds, seed. b2.x: where it begins.
   A thin veil lies under it, it is thin at its edge, and the ground shows through everywhere, so that it never looks like a sticker ---- */
const TILE = 2.5; /* metres of one tile of feathers: they are as fine in a small patch as in a large one */
const GV = `attribute vec4 b0,b1,b2,b3;varying vec3 vP;flat varying vec4 vS;varying vec4 vU;${HEAD}${LIT}${LAND}
void main(){float t=now-b0.w,L=b1.z;if(t<0.||t>L){gl_Position=vec4(2.,2.,2.,1.);return;}float r=mix(b2.x,b0.z*1.10,pow(position.y,.8)),A=b1.x+(position.x*2.-1.)*b1.y;vec2 p=b0.xy+vec2(sin(A),cos(A))*r;vec3 q=vec3(p.x,gy(p)+.045,p.y);
lit9(q);vP=q;vU=vec4((position.x*2.-1.)*b1.y,b1.y,r,b2.x);vS=vec4(t,L,b1.w,b0.z);vec4 m=viewMatrix*vec4(q,1.);m.xyz*=1.-min(.2,.006+.22/max(-m.z,1.));gl_Position=projectionMatrix*m;}`; /* a hand's breadth nearer to the lens than the ground, or the two would flicker through each other */
const GF = `varying vec3 vP;flat varying vec4 vS;varying vec4 vU;uniform sampler2D fern,kGl;uniform vec4 kGb;${TAIL}${SIGN}
vec2 h2(vec2 q){return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453);}
void main(){float t=vS.x,L=vS.y,sd=vS.z,R=vS.w,r=vU.z,A=vU.x,half9=vU.y,r0=vU.w;vec2 p=vP.xz;float n=texture2D(nz,p*.15+sd).r,n2=texture2D(nz,p*.43+sd*3.).b,ca=cos(sd*6.),sa=sin(sd*6.);
vec2 tp=mat2(ca,sa,-sa,ca)*p/${TILE.toFixed(2)}+(vec2(n,n2)-.5)*.10;vec4 fr=texture2D(fern,tp);vec2 d1=dFdx(tp),d2=dFdy(tp);float l1=length(d1),l2=length(d2),fw=max(min(l1,l2),max(l1,l2)*.25)*256.,far=smoothstep(1.4,4.,fw);
/* ripe: how long the ice has been growing here. 0 nothing yet, 1 as thick as it gets */
float run=1.-exp(-t*(11./sqrt(max(R,1.)))),wv=(n-.5)*.9+(n2-.5)*.45,ripe=half9<3.?(r0+(R-r0)*run-r+wv*1.1)/min(2.4,R*.45):(R*run*1.03-r+wv*.42*sqrt(R))/(R*.52);
if(half9<3.)ripe=min(ripe,min(((half9-abs(A))*r+wv*.9)/1.0,(r-r0+wv*1.3)/1.1));else if(r0>0.)ripe=min(ripe,(r-r0+wv*.8)/.8);
ripe=clamp(ripe,0.,1.)*(.72+.42*n2);ripe=min(ripe,(sign9(p)-.05+(n2-.5)*.3)*1.4); /* it leaves the signs free */
ripe-=1.25*smoothstep(L*.40,L,t)*(.85+.4*n);if(ripe<.01)discard;
float m=ripe*.96-fr.r,e=clamp(fwidth(fr.r)*.8,.035,.30),ice=mix(smoothstep(-e,e,m),ripe*.62,far),veil=smoothstep(0.,.50,ripe)*(.10+.42*n2)*(.55+.45*n);
/* relief: twigs stand up a little, the side to the sun is white and the other one is blue */
float re=mix((fr.b-texture2D(fern,tp+mat2(ca,sa,-sa,ca)*normalize(kSun.xz)*.0065).b)*1.5,0.,far);
vec3 c=mix(vec3(.30,.54,.86),mix(vec3(.34,.62,.93),vec3(1.05,1.13,1.16),clamp(mix(.16+.74*fr.b,.72,far)+re+(n-.5)*.25,0.,1.))*(.92+.12*fr.g),ice);
/* light of flames and of ice nearby, see glow.js */
vec3 gl=vec3(0.);vec2 g9=(p-kGb.xy)*kGb.z+.5;if(kGb.w>0.&&max(abs(g9.x-.5),abs(g9.y-.5))<.485){gl=texture2D(kGl,g9).rgb;float l9=max(gl.r,max(gl.g,gl.b));gl*=l9/(l9+.05)*kGb.w/(1.+.4*l9);}
c*=cold(.34)*1.22+gl*.8;
/* the front glows while it runs, and grains of ice glint when sun, grain and eye fit together */
c+=vec3(.16,.62,1.)*exp(-t*3.2)*(1.-.4*calm)*ice*(.25+.75*(1.-smoothstep(.04,.30,m)));
float pw=max(length(dFdx(p)),length(dFdy(p))*.5),cs=.016*exp2(floor(max(log2(pw*2.6/.016),0.)));vec2 gp=p/cs,gi=floor(gp),h=h2(gi+sd);float gr=sqrt(h.x)*.9,ga=h.y*6.2832;vec3 gn=vec3(cos(ga)*gr,sqrt(1.-gr*gr),sin(ga)*gr),Hf=normalize(kSun-normalize(vP-cameraPosition));float glint=smoothstep(.9925,.998,dot(gn,Hf))*smoothstep(.45,.15,length(fract(gp)-.5));
c+=li*glint*2.2*(.25+.75*ice)*(1.-.4*calm);
gl_FragColor=vec4(haze(c,vP),(veil+(1.-veil)*ice*.94)*smoothstep(0.,.10,ripe));}`;

/* a small tile of noise: r and b clouds, g how far to the next wall between cells, a one number per cell */
function noise() {
  const n = 128, d = new Uint8Array(n * n * 4); let s = 12345; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, grid = c => Float32Array.from({ length: c * c }, R), sm = t => t * t * (3 - 2 * t);
  const val = (g, c, x, y) => { x *= c; y *= c; const i = x | 0, j = y | 0, f = sm(x - i), k = sm(y - j), a = (i + 1) % c, b = (j + 1) % c; return (g[j * c + i] * (1 - f) + g[j * c + a] * f) * (1 - k) + (g[b * c + i] * (1 - f) + g[b * c + a] * f) * k; };
  const A = [6, 12, 24].map(grid), B = [7, 14, 28].map(grid), C = 9, px = grid(C), py = grid(C), pv = grid(C);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, o = (y * n + x) * 4, f = (G, c) => val(G[0], c, u, v) * .55 + val(G[1], c * 2, u, v) * .29 + val(G[2], c * 4, u, v) * .16; let a = 9, b = 9, id = 0; const cx = u * C, cy = v * C;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const gx = Math.floor(cx) + i, gz = Math.floor(cy) + j, k = ((gz + C) % C) * C + (gx + C) % C, q = hyp(gx + px[k] - cx, gz + py[k] - cy); if (q < a) { b = a; a = q; id = pv[k]; } else if (q < b) b = q; }
    d[o] = clamp((f(A, 6) - .5) * 1.7 + .5, 0, 1) * 255; d[o + 1] = clamp((b - a) * 1.6, 0, 1) * 255; d[o + 2] = clamp((f(B, 7) - .5) * 1.7 + .5, 0, 1) * 255; d[o + 3] = id * 255;
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/* a tile of frost as it grows on a window: a few seeds, feathers that branch twice, and no feather grows into the ground of its neighbour. r: when the ice gets to a dot (0 the seed, 1 never), so that the shader only turns one number up to let it grow and down to let it melt. g: a number for every seed. b: how near the next twig is, which gives the ice its relief */
function fern() {
  const n = 256, A = new Float32Array(n * n).fill(1), B = new Float32Array(n * n).fill(9), d = new Uint8Array(n * n * 4), P = []; let s = 90210; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, W = v => { v %= n; return v > n / 2 ? v - n : v < -n / 2 ? v + n : v; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P.push([(i + .5 + (R() - .5) * .75) * n / 3, (j + .5 + (R() - .5) * .75) * n / 3, R()]);
  const near = (x, y) => { let b = 0, q = 1e9; for (let i = 0; i < P.length; i++) { const e = hyp(W(x - P[i][0]), W(y - P[i][1])); if (e < q) { q = e; b = i; } } return b; };
  const line = (x, y, X, Y, t0, t1, w) => { const l = hyp(X - x, Y - y) || 1, c = (X - x) / l, e = (Y - y) / l, m = 5; for (let j = Math.floor(min(y, Y)) - m; j <= max(y, Y) + m; j++) for (let i = Math.floor(min(x, X)) - m; i <= max(x, X) + m; i++) { const u = clamp((i - x) * c + (j - y) * e, 0, l), q = hyp(i - x - c * u, j - y - e * u), v = t0 + (t1 - t0) * u / l + max(0, q - w) * .27, o = ((j % n + n) % n) * n + (i % n + n) % n; if (v < A[o]) A[o] = v; if (q - w < B[o]) B[o] = q - w; } };
  const grow = (x, y, a, l, t, k, me) => { const st = k ? 5 : 7; for (let u = 0, i = 0; u < l; u += st, i++) { const X = x + cos(a) * st, Y = y + sin(a) * st, t1 = t + st * .0125; if (t1 > .92 || near(X, Y) !== me) return; line(x, y, X, Y, t, t1, k ? k > 1 ? .05 : .22 : .55); x = X; y = Y; t = t1; a += (R() - .5) * .16; if (k < 2 && u > 2) for (const z of [-1, 1]) if (R() < .86) grow(x, y, a + z * (.85 + R() * .30), (l - u) * (k ? .55 : .62) * (.65 + R() * .5), t + .015, k + 1, me); } };
  P.forEach((p, i) => { const m = 5 + (R() * 2 | 0), a0 = R() * TAU; for (let j = 0; j < m; j++) grow(p[0], p[1], a0 + (j + (R() - .5) * .5) / m * TAU, 40 + R() * 36, 0, 0, i); });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i; d[o * 4] = clamp(A[o], 0, 1) * 255; d[o * 4 + 1] = P[near(i, j)][2] * 255; d[o * 4 + 2] = clamp(1 - B[o] / 3.6, 0, 1) * 255; d[o * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function mesh(P, g, names, vs, fs, o) {
  const b = P.b = new T.InstancedInterleavedBuffer(P.d, F, 1).setUsage(T.DynamicDrawUsage); names.forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = P.n;
  const m = P.m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, alphaToCoverage: true, uniforms: Q, vertexShader: vs, fragmentShader: fs, ...o })); m.frustumCulled = false; m.visible = false; E.scene.add(m); M.push(m); return m;
}
const net = (nu, nv) => { const g = new T.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(i / nu, j / nv, 0); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
export function init(e, f, hT) {
  E = e; fx = f; Q.hT.value = hT; Q.nz.value = noise(); Q.fern.value = fern(); Q.snow.value = ISLE.id === 'frost' ? 1 : 0; Q.pond.value.set(POND.x, POND.z, POND.y, POND.r + 4); Q.sea.value = SEA.y ?? 0;
  const c = crystal(), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(c.P, 3)); g.setAttribute('f', new T.Float32BufferAttribute(c.f, 3)); g.setAttribute('g', new T.Float32BufferAttribute(c.g, 3));
  mesh(S, g, ['a0', 'a1', 'a2', 'a3'], SV, SF); mesh(W, net(22, 4), ['b0', 'b1', 'b2', 'b3'], WV, WF); mesh(G, net(48, 13), ['b0', 'b1', 'b2', 'b3'], GV, GF, { alphaToCoverage: false, transparent: true, depthWrite: false }).renderOrder = .5; /* a thin layer over the land and below the signs on the ground: a red ring always lies on top of the frost */
  BK.init(E, fx, hT, { Q, HEAD, HOLE, SIGN, LIT, LAND, TAIL, chips });
}
const put = (P, life, a, b, c, t, e, f, g, h, i, j, k, l, m, n, q, r) => { const o = P.i * F, d = P.d; d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = t; d[o + 4] = e; d[o + 5] = f; d[o + 6] = g; d[o + 7] = h; d[o + 8] = i; d[o + 9] = j; d[o + 10] = k; d[o + 11] = l; d[o + 12] = m; d[o + 13] = n; d[o + 14] = q; d[o + 15] = r; P.i = (P.i + 1) % P.n; P.top = max(P.top, P.i || P.n); P.end = max(P.end, t + life); P.fresh = 1; return o; }, ALL = [S, W, G];
/* circles that warn (hold: 1). A new one opens within a sixth of a second */
function signs() { const l = fx.rings, s = Q.sg.value; let n = 0; if (l) for (let i = l.length - 1; i >= 0 && n < 6; i--) { const r = l[i]; if (r.hold === 1 && r.r < 14) s[n++].set(r.x, r.z, r.r * min(1, (r.d - r.t) * 6), 0); } for (; n < 6; n++) s[n].z = -9; }
/* light that ice throws on the ground round it while it stands, painted by glow.js like the light of a fire. And small clouds of cold that come a moment later. Both are lists made once and written over */
const LT = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, r: 0, k: 0, t: 0, end: -1 })), DU = Array.from({ length: 12 }, () => ({ t: -1, x: 0, y: 0, z: 0, h: 0, s: 0 })), COLD = [0, .30, 1.1]; let li9 = 0, du9 = 0;
const lamp = (x, y, z, r, k, d) => { const o = LT[li9 = (li9 + 1) % 12]; o.x = x; o.y = y; o.z = z; o.r = r; o.k = k; o.t = now; o.end = now + d; }, later = (x, y, z, h, s, t) => { const o = DU[du9 = (du9 + 1) % 12]; o.x = x; o.y = y; o.z = z; o.h = h; o.s = s; o.t = now + t; };
export const fires = add => { for (const o of LT) if (o.end > now) { const u = now - o.t; add(o.x, o.y, o.z, o.r, COLD, o.k * (1 + (calm() ? .2 : .7) * Math.exp(-u * 7)) * min(1, u * 14 + .2) * min(1, (o.end - now) / .4)); } };
/* a tall crystal comes down: a breath of powder along it, and it sinks */
function dust(o) { for (let i = 0, n = E.high ? 6 : 3; i < n; i++) { const a = rnd(TAU), h = o.h * (i + .4) / n; DS.put(o.x + sin(a) * .15, o.y + h, o.z + cos(a) * .15, sin(a) * o.s, -1.2 - .9 * h, cos(a) * o.s, [.60, .80, 1.05], .42 + .10 * o.h, rnd(.40, .62), DS.DUST, o.y, 1.2, -1.5); } for (let i = E.high ? 10 : 5; i > 0; i--) fx.spark(o.x + rnd(-.2, .2), o.y + o.h * rnd(.15, 1), o.z + rnd(-.2, .2), [.5, .82, 1], { v: .9, g: 7, size: .07, life: .5, k: 2.4 }); }
/* vfx.js calls it (inner), once per picture */
export function step(dt, inner) {
  if (!E) return; if (inner) own = true; else if (own) return; now += dt; if (BR.on >= 0 && now - BR.on > 1) { BR.on = -9; DS.AT.value.w = 0; } /* the hole round the enemy you breathed at closes a second later */ let on = 0; if (HE.length) held(); if (LATE.length) late(); if (BK.step(dt, now)) on = 1; for (const o of DU) if (o.t >= 0 && now >= o.t) { o.t = -1; dust(o); }
  for (const P of ALL) { const a = P.end > now; if (a) { on = 1; P.m.geometry.instanceCount = P.top; if (P.fresh) { P.b.needsUpdate = true; P.fresh = 0; } } else if (P.top) P.i = P.top = 0; P.m.visible = a; }
  if (on) { signs(); Q.now.value = now; Q.sea.value = SEA.y; Q.pond.value.set(POND.x, POND.z, POND.y, POND.r + 4); /* another island has another waterhole */ Q.fog9.value = E.scene.fog?.density ?? .0045; Q.calm.value = calm() ? 1 : 0; Q.aa.value = E.high ? 1 : 0; } else if (now > 90) { clear(); now = 0; } /* nothing is on screen: the clock starts again, so that it never gets too long for the graphics card */
}
const calm = () => typeof document !== 'undefined' && !!document.body?.classList?.contains('steady');
export function clear() { for (const P of ALL) { P.d.fill(-99); P.i = P.top = 0; P.end = -1; P.fresh = 1; if (P.m) P.m.visible = false; } BR.on = BR.g = -9; for (const b of HE) b.rime9 = null; HE.length = LATE.length = 0; MY = null; BK.clear(); for (const o of LT) o.end = -1; for (const o of DU) o.t = -1; }
export const cost = () => ({ crystals: S.end > now ? S.top : 0, sheets: W.end > now ? W.top : 0, ground: G.end > now ? G.top : 0, draws: M.filter(m => m.visible).length + BK.cost().draws });
export const ready = () => !!E;

/* ---- pieces ---- */
/* one crystal that stands. (ax, ay, az): where it points. hold: seconds until it breaks. o: wait, hot, needle, free (how much of it stays where the view must be free) */
export function shard(x, y, z, ax, ay, az, len, r, hold, wait = 0, heat = 1, needle = 0, free = .3, ground = y) { const l = hyp(ax, ay, az) || 1; return put(S, hold + .62, x, y, z, now + wait, ax / l, ay / l, az / l, len, r, Math.random(), hold, 0, heat, needle, free, ground); }
/* one that flies and stays on the ground a moment */
export function chip(x, y, z, vx, vy, vz, len, r, life, wait = 0) { const a = rnd(TAU), b = rnd(-1, 1), c = sqrt(1 - b * b); put(S, life, x, y, z, now + wait, cos(a) * c, b, sin(a) * c, len, r, Math.random(), life, 1, vx, vy, vz, height(x + vx * .35, z + vz * .35)); }
export const chips = (x, y, z, n, v, up, size, life = .9, dx = 0, dz = 0, wait = 0) => { for (n = E.high ? n : ceil(n / 2); n-- > 0;) { const a = rnd(TAU), w = v * rnd(.35, 1), s = size * rnd(.5, 1.25); chip(x, y, z, sin(a) * w + dx, up * rnd(.5, 1.15), cos(a) * w + dz, s * rnd(1, 2.1), s * rnd(.42, .62), life * rnd(.7, 1.2), wait + rnd(.05)); } };
/* a splinter that flies like an arrow and sticks in the ground until it melts */
export function dart(x, y, z, vx, vy, vz, len, r, life, wait = 0) { const g = height(x, z), t = (vy + sqrt(max(0, vy * vy + 19 * max(0, y - g)))) / 9.5; put(S, life, x, y, z, now + wait, 0, 1, 0, len, r, Math.random(), life, 2, vx, vy, vz, height(x + vx * t, z + vz * t)); }
/* instead of the cone of fx.spike: the same place, height, foot, time. d: seconds until it is gone */
export function spike(x, z, s = 1, d = 1.5, lean = 0, yaw = 0) {
  if (!E) return; const y = height(x, z), a = rnd(-.35, .35), l = lean + a * .5; yaw = yaw || rnd(TAU); const ax = sin(yaw) * sin(l) * cos(a) - cos(yaw) * sin(a), az = cos(yaw) * sin(l) * cos(a) + sin(yaw) * sin(a), ay = cos(l) * cos(a), hold = max(.12, d - .36);
  shard(x, y - .10, z, ax, ay, az, 1.35 * s, .235 * s, hold, 0, 1, rnd(.15, .7), .34, y);
  const n = E.high ? s > .7 ? 2 : 1 : s > .7 ? 1 : 0; for (let i = 0; i < n; i++) { const b = rnd(TAU), k = rnd(.28, .55), q = .19 * s, X = x + sin(b) * q, Z = z + cos(b) * q; shard(X, height(X, Z) - .06, Z, ax * .6 + sin(b) * .55, ay, az * .6 + cos(b) * .55, 1.35 * s * k, .15 * s * (.6 + k * .5), hold * rnd(.86, 1), rnd(.02, .06), .8, rnd(.2, .9), .34); }
}
/* the line of Ice spikes breaks out of the ground group by group, each higher than the one before, and the last is one great crystal. i of n: which group, a: the way the line runs, s: how strong. Who is hit stays in powers.js */
export function ridge(x, z, a, i, n, s = 1) {
  if (!E) return; const u = i / (n - 1), last = i === n - 1, h = s * (last ? 4 : .95 + 2 * u ** 1.25), y = height(x, z), fx9 = sin(a), fz9 = cos(a), T9 = last ? 1.5 : 1.08 + .22 * u, w9 = i % 2 ? 1 : -1, l9 = last ? 0 : .20 + .16 * u;
  shard(x + fz9 * w9 * .22, y - .06 * h, z - fx9 * w9 * .22, fx9 * .26 + fz9 * w9 * l9 + rnd(-.08, .08), 1, fz9 * .26 - fx9 * w9 * l9 + rnd(-.08, .08), h, (last ? .10 : .125) * h, T9, 0, 1.25, last ? .72 : rnd(.35, .8), .4, y); /* the big ones lean to the left and to the right in turn: from behind you see them on both sides of your own animal */
  for (let j = 0, m = E.high ? last ? 9 : 4 : last ? 5 : 2; j < m; j++) { const b = last ? a + (j + rnd(-.3, .3)) / m * TAU : a + (j % 2 ? 1 : -1) * rnd(1, 1.9), q = last ? h * rnd(.10, .15) : rnd(.4, .75) + .75 * u * Math.random(), X = x + sin(b) * q, Z = z + cos(b) * q, l = h * (last ? rnd(.26, .60) : rnd(.30, .66)), g = height(X, Z), t = last ? rnd(.34, .78) : rnd(.45, .95); shard(X, g - .08 * l, Z, sin(b) * sin(t) + fx9 * .16, cos(t), cos(b) * sin(t) + fz9 * .16, l, l * rnd(.11, .17), T9 * rnd(.82, 1), rnd(.015, .06), 1, rnd(.2, .8), .4, g); }
  if (i % 2 === 0 || last) rime(x, z, last ? 2.6 : 1.1 + .75 * u, 1.9 + .6 * u); chips(x, y + .2, z, last ? 12 : 2 + 3 * u | 0, 1.1 + h * .5, 2.4 + h * .7, .035 + .016 * h, .9);
}
/* frost that runs over the ground: a full circle, or a part of it in the direction yaw that begins at r0 */
export function rime(x, z, r, life = 2.4, yaw = 0, half = PI, wait = 0, r0 = 0) { put(G, life, x, z, r, now + wait, yaw, half, life, Math.random(), r0, 0, 0, 0, 0, 0, 0, 0); }

/* ---- a) the crown of an ice explosion ---- */
const CR = { x: 0, z: 0, r: 0, y: 0, fx: 0, fz: 0, hold: 0 };
function tooth(a, R, len, rad, lean, w, nd, k = 1) { const X = CR.x + sin(a) * R, Z = CR.z + cos(a) * R, front = max(0, sin(a) * CR.fx + cos(a) * CR.fz), g = height(X, Z); if (Math.abs(g - CR.y) > CR.r * .8 + 1) return; len *= 1 - .42 * front * front; /* the side to the lens is lower: you see into it */ shard(X, g - .12 * len, Z, sin(a) * sin(lean), cos(lean), cos(a) * sin(lean), len, rad, CR.hold * rnd(.8, 1.15) * k, w, 1, nd, .3, g); }
export function crown(x, z, r) {
  if (!E) return; const H = E.high ? 1 : .55, c = E.cam.position, L = hyp(c.x - x, c.z - z) || 1, me = U.me.value, mine = hyp(me.x - x, me.z - z) < 1.3, y = height(x, z), n = max(4, Math.round((4 + r * 3.1) * H)), a0 = rnd(TAU);
  CR.x = x; CR.z = z; CR.r = r; CR.y = y; CR.fx = (c.x - x) / L; CR.fz = (c.z - z) / L; CR.hold = .34 + .17 * min(r, 7);
  for (let i = 0; i < n; i++) { const a = a0 + (i + rnd(-.32, .32)) / n * TAU, t = i % 3 ? rnd(.55, .95) : rnd(.95, 1.3), len = (.30 + .27 * r) * t; tooth(a, r * rnd(.50, .64), len, len * rnd(.13, .19), rnd(.55, .95), .03 + rnd(.07), rnd(.1, .55)); }
  if (!mine) for (let i = 0, m = ceil(n * (r < 1.6 ? .5 : .9)); i < m; i++) { const a = a0 + (i + rnd(.2, .8)) / m * TAU, len = (.16 + .115 * r) * rnd(.6, 1.2); tooth(a, r * rnd(.30, .47), len, len * rnd(.20, .30), rnd(.2, .7), rnd(.06), rnd(0, .4), .9); }
  if (r > 1.6) for (let i = 0, m = ceil(n * .35); i < m; i++) tooth(rnd(TAU), r * rnd(mine ? .5 : .35, .6), (.45 + .34 * r) * rnd(.8, 1.15), .020 + .010 * r, rnd(.7, 1.15), .05 + rnd(.06), 1, .8); /* long thin needles */
  if (r > 2.4 && !mine) {
    const X = x - CR.fx * r * .16, Z = z - CR.fz * r * .16, g = height(X, Z), h = min(5, .55 + .62 * r), T9 = CR.hold * 1.12; shard(X, g - .2, Z, rnd(-.07, .07), 1, rnd(-.07, .07), h, .085 * h, T9, .01, 1.3, .75, .3, g);
    for (let i = 0, m = E.high ? 5 : 3; i < m; i++) { const a = a0 + i / m * TAU + rnd(.5), q = .085 * h; shard(X + sin(a) * q, g - .15, Z + cos(a) * q, sin(a) * .22, 1, cos(a) * .22, h * rnd(.30, .62), .058 * h, CR.hold, .02 + rnd(.04), 1.1, rnd(.4, .9), .3, g); }
    later(X, g, Z, h * .8, .5, T9 + .03); for (let i = E.high ? 10 : 5; i > 0; i--) { const s = rnd(.03, .065), a = rnd(TAU), v = rnd(.3, 1.7); chip(X, g + h * rnd(.10, .85), Z, sin(a) * v, rnd(-2.2, -.2), cos(a) * v, s * 1.8, s, rnd(.8, 1.1), T9 + rnd(.06)); } /* small grains rain down where the needle stood */
  }
  chips(x, y + .3, z, 5 + r * 4 | 0, 1.6 + r * .75, 3.2 + r * .35, .045 + .014 * r, 1.0 + .06 * r); const life = .9 + .45 * min(r, 6);
  if (mine) rime(x, z, r * .95, life * .8, 0, PI, 0, .35 + .6 * me.w); else rime(x, z, r * 1.04, life); /* you stand in the middle of it: the ground at your own feet stays free */
  lamp(x, y + .5, z, 2 + r * 1.8, (mine ? .55 : 1) * min(6, 2 + .9 * r), CR.hold + .45);
  if (r > 1.6 && !mine) for (let i = 0, m = E.high ? 7 : 4; i < m; i++) { const a = a0 + i / m * TAU, q = r * rnd(.35, .7), X = x + sin(a) * q, Z = z + cos(a) * q, g = height(X, Z); DS.put(X, g + .14 * r ** .6, Z, sin(a) * r * .22, .02, cos(a) * r * .22, [.50, .74, 1], r * rnd(.34, .5), CR.hold + rnd(.5, .9), DS.HAZE, g, 1.1, 0); } /* cold air that creeps away from its feet */
}

/* ---- c) cold breath. Call it in every step while it lasts. p: the mouth. half: the angle that is hit, reach: how far. The body of it is soft: the mist of dust.js in the middle, cold air that rolls over the ground as wide as what hurts, and through both of them fly needles, splinters and flakes ---- */
const SIDE = [.74, .96, 1.08], BR = { on: -9, t: 0, w: 0, c: 0, s: 0, f: 0, m: 0, p: 0, yaw: 0, x: 0, z: 0, g: 0 };
export function breath(p, yaw, half, reach, dip, dt, size = 1) {
  if (!E) return; const H = E.high ? 1 : .5; if (now - BR.on > .25) { BR.t = BR.w = BR.c = BR.s = BR.f = BR.m = BR.p = 0; BR.g = -9; } BR.on = now; BR.t += dt; const bk = 1.5 * size, x0 = p.x - sin(yaw) * bk, z0 = p.z - cos(yaw) * bk, tn = tan(half) * (1 + bk / reach), fr = min(reach, BR.t * 15), A = DS.AT.value; /* the angle that hurts is measured from the middle of the body, a little behind the mouth */
  if (now - BR.g > .28 && (BR.g < 0 || Math.abs(sin((yaw - BR.yaw) / 2)) > .12 || hyp(p.x - BR.x, p.z - BR.z) > 1.4)) { BR.g = now; BR.yaw = yaw; BR.x = p.x; BR.z = p.z; rime(x0, z0, reach + bk, 3.3, yaw, half * 1.08, 0, bk + .5); }
  for (BR.w += dt * 34 * H; BR.w > 0; BR.w--) { /* snow that is driven over the ground, as wide as what hurts */
    const w = rnd(-1, 1), g = height(p.x, p.z); put(W, .66, p.x, p.y, p.z, now - rnd(dt), yaw + w * half * .86, p.y - g, rnd(.06, .42), rnd(3.4, 5.4), rnd(.15, .27), reach * 1.06, dip, rnd(-.22, .22), rnd(.52, .66), Math.random(), 1, .16 * size); }
  for (BR.c += dt * 165 * H; BR.c > 0; BR.c--) { /* needles that fly in a low bow and stick in the ground. You stand behind them: flat and fast ones would only be dots */
    const w = rnd(-1, 1), a = yaw + w * half * .96, d = reach * sqrt(rnd(.10, 1)), v = rnd(6.5, 12), T9 = d / v, g = height(p.x + sin(a) * d, p.z + cos(a) * d), l = rnd(.18, .48) * min(1.04, .55 + .4 * size); dart(p.x + sin(yaw) * .1, p.y + rnd(-.06, .10) * size, p.z + cos(yaw) * .1, sin(a) * v, clamp((g - p.y) / T9 + 4.75 * T9, -4, 5.1), cos(a) * v, l, l * rnd(.065, .115), T9 + rnd(.5, 1.3)); }
  for (BR.p += dt * 115 * H; BR.p > 0; BR.p--) { /* flakes that tumble and glint in the sun, thrown up out of the whole stream */
    const w = rnd(-1, 1), a = yaw + w * half * .9, s = rnd(.5, reach * .62), X = p.x + sin(a) * s, Z = p.z + cos(a) * s, v = rnd(2.5, 7), b = a + rnd(-.7, .7), l = rnd(.10, .27) * min(1.2, .6 + .35 * size); chip(X, max(p.y + s * dip, height(X, Z) + .12), Z, sin(b) * v, rnd(1.2, 4.7), cos(b) * v, l, .009 + l * rnd(.055, .12), rnd(.55, .95)); }
  const n9 = dt * 34 * H; DS.breath(p, yaw - half * .60, .19, 11, reach, SIDE, true, n9 + Math.random() | 0, dip); DS.breath(p, yaw + half * .60, .19, 11, reach, SIDE, true, n9 + Math.random() | 0, dip); /* the soft cloud is as wide as what hurts */
  for (BR.f += dt * 24 * H; BR.f > 0; BR.f--) { /* cold air that rolls over the ground, as wide as what hurts */
    const w = rnd(-1, 1), a = yaw + w * half * .92, s = rnd(1.0, 2.2), v = rnd(6.5, 10), X = x0 + sin(a) * (s + bk), Z = z0 + cos(a) * (s + bk), g = height(X + sin(a) * 3.4, Z + cos(a) * 3.4), z9 = rnd(.75, 1.25), i9 = Math.random() < .4; DS.put(X, max(height(X, Z), g) + .30, Z, sin(a) * v, .1, cos(a) * v, i9 ? SNOW : [.44, .70, 1.02], i9 ? z9 * .8 : z9, i9 ? rnd(.5, .85) : rnd(.75, 1.15), i9 ? DS.DUST : DS.HAZE, g, 1.25, -.05); }
  for (BR.m += dt * 60 * H; BR.m > 0; BR.m--) { const a = yaw + rnd(-half, half), v = rnd(5, 13); fx.spark(p.x, p.y, p.z, Math.random() < .5 ? [.55, .84, 1] : [.9, .97, 1], { v: .5, dx: sin(a) * v, dz: cos(a) * v, up: rnd(-.4, 2.0), size: rnd(.04, .085), life: .85, g: 1.6, k: 2.6 }); }
  for (BR.s += dt * 11 * H; BR.s > 0; BR.s--) { /* crystals grow out of the frozen ground, in groups, at its edges and its far end. They go when the frost goes */
    const side = Math.random() < .72, s = max(2.2, fr * (side ? sqrt(rnd(.12, 1)) : rnd(.86, 1))), w = side ? (Math.random() < .5 ? -1 : 1) * rnd(.74, 1) : rnd(-.8, .8), a = yaw + w * half, X = x0 + sin(a) * (s + bk), Z = z0 + cos(a) * (s + bk); if (height(X, Z) < SEA.y || A.w > 0 && hyp(X - A.x, Z - A.z) < A.w * 1.05 + .3) continue;
    const b = a + rnd(-.4, .4) + w * .5, l = rnd(.50, 1.0) * (.55 + .075 * s), end = max(.5, BR.g + rnd(1.5, 2.1) - now); for (let i = 0, m = E.high ? 3 : 2; i < m; i++) { const q = l * (i ? rnd(.32, .62) : 1), c = b + (i ? rnd(-1.6, 1.6) : 0), e = i ? l * rnd(.16, .26) : 0, x = X + sin(c) * e, z = Z + cos(c) * e, g = height(x, z); shard(x, g - .06, z, sin(c) * (.40 + .2 * i), 1, cos(c) * (.40 + .2 * i), q, q * rnd(.12, .17), end * rnd(.88, 1), i * .03, 1, rnd(.2, .7), .25, g); } }
  if ((BR.k = (BR.k || 0) - dt) < 0) { BR.k = .15; const j = BR.n = (BR.n || 0) + 1, a = yaw + (j * .7549 % 1 * 2 - 1) * half * .78, s = .9 + min(fr, reach * .84) * sqrt(j * .5698 % 1), X = p.x + sin(a) * s, Z = p.z + cos(a) * s; if (tall(X, Z) > .3) fx.mark?.(X, Z, .62 + .13 * s, 'frost', rnd(TAU), .8, 9); /* spread evenly over all that is hit, near and far. Only where grass grows: on bare earth such a mark is a flat patch, and rime() does it better */ lamp(p.x + sin(yaw) * s, p.y, p.z + cos(yaw) * s, 3.6, 1.1, .5); } /* grass takes the colour of the marks on the ground: it turns white where the cold went */
}

/* ---- d) the storm round you. k: 0 quiet, 1 somebody is in it. One closed ring of driven snow: low clouds that roll round, and strips of streaks above them that all turn the same way. It is open on the side of the lens, and there is nothing inside of it ---- */
const SNOW = [.52, .72, 1], ST = { w: 0, f: 0, n: 0, a: 0, k: 0 }, TURN = 1.25;
export function storm(x, y, z, R, k, dt) {
  if (!E) return; const m = Q.me9.value; if (hyp(m.x - x, m.z - z) > 6) m.set(x, y, z); else { const e = min(1, dt * 9); m.x += (x - m.x) * e; m.y += (y - m.y) * e; m.z += (z - m.z) * e; } if (k < .12) return; const H = E.high ? 1 : .6, f = min(1, k * 1.5), c = E.cam.position, ca = Math.atan2(c.x - x, c.z - z);
  for (ST.w += dt * 11 * f * H; ST.w > 0; ST.w--) { const i = ST.n++ % 5, l = rnd(1.0, 1.4); ST.a += 2.4; put(W, l, x, y, z, now, R * (.70 + .035 * i) + rnd(-.35, .35), ST.a, rnd(1.7, 2.7), TURN * rnd(.95, 1.08), .24 + .32 * i + rnd(-.10, .10), rnd(.75, 1.1), .26, 1, l, Math.random(), 0, rnd(.05, .4)); }
  for (ST.f += dt * 60 * f * H; ST.f > 0; ST.f--) { /* the clouds start where they will not drift in front of the lens */
    const l = rnd(.9, 1.4), a = ca + 1.05 + rnd(0, TAU - 2.1 - l * .95), q = R * rnd(.66, .92), X = x + sin(a) * q, Z = z + cos(a) * q, g = height(X, Z), v = q * TURN * .95, up = Math.random() < .74; if (g < SEA.y - .3) continue;
    DS.put(X, g + (up ? rnd(.5, 1.5) : rnd(.25, .5)), Z, cos(a) * v, up ? .15 : .05, -sin(a) * v, up ? [.52, .76, 1.02] : SNOW, up ? rnd(1.7, 3.0) : rnd(1.5, 2.3), l, up ? DS.MIST : DS.DUST, up ? -999 : g, .35, 0); }
}

/* ---- f) an animal that is frozen: the block of ice round it (block.js), and crystals and white ground at its foot. t: seconds. Called again while it lasts, the same ice stands longer. thaw(): it breaks now. from: who broke it, the pieces fly away from there.
   Nobody has to say when the ice is over: held() looks at every animal that is in it, and when it dies, thaws early or is gone the ice breaks at once ---- */
const HE = [], LATE = [];
export function hold(b, t, cap = 0) { /* cap: only a stump round the feet, as high as this part of the block */
  if (!E || (b.air || 0) > (b.K?.sky ? 2 : .5)) return; const o = BK.hold(b, t, 0, cap), I = b.rime9; if (I && I.end > now + .15 && still(I)) { if (now + t > I.end + .2) { I.end = now + t; for (let i = 0; i < I.l.length; i++) { const o = I.l[i]; if (S.d[o + 3] === I.t[i]) S.d[o + 10] = now + t - I.t[i] - rnd(.12); } S.end = max(S.end, now + t + .62); S.fresh = 1; } return o; }
  const s = b.size || 1, R = .50 * (b.K?.r || .4) + .50 * s, y = BK.land(b.x, b.z), x = b.x + (o?.dx || 0), z = b.z + (o?.dz || 0), l = feet(o, x, z, y, s, R, (o ? .14 + .42 * min(o.H, 2.4) : s ** .8) * (cap ? .6 : 1), t, b.K?.man ? 9 : (b.yaw || 0) + PI);
  b.rime9 = { l, t: l.map(o => S.d[o + 3]), n: l.length, end: now + t, x: b.x, z: b.z, o: !cap && E.high ? o : null, at: now + .15 }; if (!HE.includes(b)) HE.push(b); const hx = o ? min(o.hx, o.hz) : R, hz = o ? max(o.hx, o.hz) : R; rime(x, z, hz * 1.6 + .25 * s, t + .7, 0, PI, 0, hx * .85); if (!cap) lamp(x, y + .5 * s, z, 1.4 + 1.8 * R, 1.6, t); return o;
}
/* the crystals round a block: they stand in groups left and right of it and behind it, just outside the wall (in a pond on the water, as the block does), and lean away from it. None where the tail lies (back, 9 = no tail), and only low ones before it */
function feet(o, x, z, y, s, R, k, t, back) {
  const l = [], eye = Math.atan2(E.cam.position.x - x, E.cam.position.z - z), near9 = a => back < 9 && abs(Math.atan2(sin(a - back), cos(a - back))) < .6;
  const one = (a, q, w) => { if (near9(a)) return; const r = (o ? BK.wall(o, a, .04) : R) + q * .10, X = x + sin(a) * r, Z = z + cos(a) * r, g = BK.land(X, Z); if (abs(g - y) < s) l.push(shard(X, g - .06, Z, sin(w) * .8, 1.05, cos(w) * .8, q, q * rnd(.15, .23), t - rnd(.12), rnd(.16), 1, rnd(.05, .5), .6, g)); };
  for (const c of E.high ? [eye + rnd(1.0, 1.7), eye - rnd(1.0, 1.7), eye + PI + rnd(-.5, .5)] : [eye + 1.3, eye - 1.3]) { const n = E.high ? 2 + min(2, R * 1.6 | 0) : 2, m = rnd(n) | 0; for (let i = 0; i < n; i++) { const d = (i - m) * rnd(.20, .34) / max(.7, o?.M || 1); one(c + d, k * (i === m ? rnd(.52, .76) : rnd(.20, .42)), c + d * 2.6); } } if (E.high) for (let i = 0; i < 2; i++) { const a = eye + rnd(-.7, .7); one(a, k * rnd(.12, .20), a); } return l;
}
/* a small collar of ice where a tail, a neck or a wing comes out of the wall. A moment later, when the block has taken its last measure */
function collar(b, I) {
  const o = I.o; I.o = null; if (o.b !== b || o.d9 > 24) return;
  for (let e = 0; e < 4; e++) { const r = o.X[e * 4 + 3], x = o.x + o.X[e * 4], y = o.y + o.X[e * 4 + 1], z = o.z + o.X[e * 4 + 2], u = o.N[e * 3], v = o.N[e * 3 + 1], w = o.N[e * 3 + 2]; if (!(r > .02) || !(y > o.y + .06)) continue; const h = hyp(u, w), tx = h > .2 ? w / h : 1, tz = h > .2 ? -u / h : 0, sx = v * tz, sy = w * tx - u * tz, sz = -v * tx, a0 = rnd(TAU), n = r > .16 ? 6 : 4; /* (tx, 0, tz) and (sx, sy, sz) lie in the wall */
    for (let i = 0; i < n; i++) { const a = a0 + (i + rnd(-.25, .25)) / n * TAU, c = cos(a), k = sin(a), X = tx * c + sx * k, Y = sy * k, Z = tz * c + sz * k, q = clamp(r * rnd(.8, 1.5), .06 * o.M, .24 * o.M), g = r * .9, m = BK.back(o, x + X * g, y + Y * g, z + Z * g, u, v, w) + .04; if (m > .12 + .9 * r) continue; /* the wall ends before that: it would hang in the air */ I.l.push(shard(x + X * g - u * m, y + Y * g - v * m, z + Z * g - w * m, u + X * .7, v + Y * .7, w + Z * .7, q, q * rnd(.20, .30), I.end - now - rnd(.12), rnd(.1), 1, rnd(.05, .5), .6, BK.land(x, z))); I.t.push(S.d[I.l[I.l.length - 1] + 3]); } }
}
const still = I => I.l.length && S.d[I.l[0] + 3] === I.t[0]; /* a ring that is written over may have given its places away */
export function thaw(b, from, all) { const up = BK.burst(b, from, all), I = b.rime9; if (!I) return; melt(I, up ? I.n : 0); I.o = null; if (!up) b.rime9 = null; } /* up: only the upper part broke, the ice round its feet stays */
function held() {
  for (let i = HE.length - 1; i >= 0; i--) {
    const b = HE[i], I = b.rime9; if (!I) { BK.burst(b, null, 1); HE.splice(i, 1); continue; } const dx = b.x - I.x, dz = b.z - I.z, far = hyp(dx, dz) > .5 || b.hy > .05; /* pushed away, or thrown: only a throw lifts it */ if (I.o && now > I.at && now - I.o.tf > .12) collar(b, I);
    if (b.dead || b.state === 'gone' || (b.frozen !== undefined ? !(b.frozen > 0) : I.end < now) || far) { thaw(b, null, 1); HE.splice(i, 1); if (far && !b.dead && b.frozen > .5) LATE.push({ b, x: b.x, z: b.z, n: 0 }); }
  }
}
/* somebody threw it out of its ice, and it is still frozen: where it comes to rest the cold takes its feet again */
function late() { for (let i = LATE.length - 1; i >= 0; i--) { const q = LATE[i], b = q.b; if (b.dead || b.state === 'gone' || b.rime9 || !(b.frozen > .4)) { LATE.splice(i, 1); continue; } if (hyp(b.x - q.x, b.z - q.z) > .01 || b.hy > .05) { q.x = b.x; q.z = b.z; q.n = 0; } else if (++q.n > 3) { LATE.splice(i, 1); hold(b, b.frozen, BK.CAP); } } }

/* your own ice: the same crystals and white ground at its foot, and they break with it */
let MY = null; const melt = (I, i = 0) => { for (; i < I.l.length; i++) { const o = I.l[i]; if (S.d[o + 3] === I.t[i]) S.d[o + 10] = min(S.d[o + 10], max(.02, now - S.d[o + 3])); } S.fresh = 1; };
export function mine(me, body, left) {
  const o = BK.own(me, body, left); if (o && !MY) { const x = o.x + o.dx, z = o.z + o.dz, l = feet(o, x, z, o.y, o.M, o.M, .10 + .34 * min(o.H, 2.4), left, me.yaw + PI); MY = { l, t: l.map(o => S.d[o + 3]), x: o.x, z: o.z }; rime(x, z, max(o.hx, o.hz) * 1.5, left + .5, 0, PI, 0, min(o.hx, o.hz) * .85); }
  else if (MY && (!o || MY.l.length && hyp(o.x - MY.x, o.z - MY.z) > .4)) { melt(MY); if (o) MY.l.length = 0; else MY = null; } /* or you were pushed and left them behind */
}
export const tint = BK.tint, keep = BK.keep; /* the rime on a body that is frozen (it writes the colour and says how much), and ice that stays */

/* ---- e) lightning: a shell of light that tears ---- */
export function shell(x, y, z, r, n = 8) { if (!E) return; const g = height(x, z), a0 = rnd(TAU); for (let i = 0, m = E.high ? n : ceil(n / 2); i < m; i++) { const l = rnd(.28, .38); put(W, l + .05, x, g + .05, z, now + rnd(.02), r * rnd(.95, 1.03), a0 + (i + .5) / m * TAU, TAU / m * 1.12, 0, 0, rnd(1.35, 1.57), 0, min(.62, 3 / r), l, Math.random(), 2, 1); } } /* a large one stays flat, so that you still see over it */
/* strokes of a ball that flies: they all turn the same way and close to one whirl round its bright heart, inside of its ring. Call it in every step */
export function ball(o, x, y, z, vx, vz, r, dt) { if (!E) return; for (o.w9 = (o.w9 || 0) + dt * (E.high ? 46 : 24); o.w9 > 0; o.w9--) { const l = rnd(.26, .40), q = Math.random() ** .8; put(W, l, x, y, z, now - rnd(dt), r * rnd(.92, 1.0), rnd(TAU), rnd(2.1, 3.1) - .7 * q, rnd(9, 12), vx, vz, .22 + .46 * q, rnd(.13, .21), l, Math.random(), 3, 1); } }
