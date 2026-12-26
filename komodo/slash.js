// What a cut leaves in the air: the surface that Jaka's blade or a tail really swept, made of its own matter: steel light, dust, flames, ice, lightning, smoke, venom.
// One mesh for all surfaces, one for everything that comes loose. Both are rings that are written over, every piece knows when it was born, and the graphics card does the rest.
// Nothing here hurts anybody: contact.js and jaka.js decide what was hit.
import * as T from 'three';
import { U } from './engine.js';
import { height, wet, smooth, rnd } from './island.js';
import * as DS from './dust.js';
const { sin, cos, min, max, hypot: hyp, ceil, PI } = Math, NS = 340, SF = 40, NP = 420, PF = 16;
/* the matter of a cut. The first eight are the families of powers, see FAM in gear.js */
export const DUST = 0, FIRE = 1, ICE = 2, BOLT = 3, SMOKE = 4, VENOM = 5, CLAW = 6, GOLD = 7, STEEL = 8, SCRATCH = 9, TONGUE = 10, OF = { ember: FIRE, frost: ICE, storm: BOLT, void: SMOKE, venom: VENOM, beast: CLAW, spirit: GOLD };
/* h: how high it stands behind the edge, d: seconds, n: loose pieces for every body length of way, p: their kind, s size, v speed outwards, up, g weight, l their seconds, c their colour, e the colour of the edge if it is another one, lamp: light on the ground */
const GRIT = 0, EMBER = 1, SHARD = 2, SPARK = 3, PUFF = 4, DROP = 5, CHIP = 6, MOTE = 7, STAR = 8, FLAKE = 9, SPLIT = 10, HAZE = 11;
const LOOK = [
  { h: .56, d: .44, n: 2.6, p: GRIT, s: .030, v: 1.6, up: 1.9, g: 9, l: .50 },
  { h: .66, d: .40, n: 4.2, p: EMBER, s: .036, v: 1.3, up: 1.9, g: -1.2, l: .62, c: [1.9, .62, .11], lamp: [1, .42, .10, 22] },
  { h: .44, d: .44, n: 4.0, p: SHARD, s: .060, v: 1.9, up: 1.7, g: 9, l: .50, c: [.62, .85, 1], e: [.45, .80, 1], lamp: [.45, .62, 1, 8] },
  { h: .60, d: .38, n: 2.8, p: SPARK, s: .030, v: 2.6, up: 1.5, g: 3, l: .30, c: [.55, .85, 1.25], e: [.40, .80, 1.15], lamp: [.42, .58, 1, 18] },
  { h: .60, d: .48, n: 1.5, p: PUFF, s: .20, v: .5, up: .5, g: -.8, l: .52, c: [.42, .16, .85], e: [.46, .17, .92], lamp: [.42, .22, 1, 7] },
  { h: -.32, d: .42, n: 4.6, p: DROP, s: .034, v: 2.2, up: 1.6, g: 11, l: .55, c: [.40, .60, .055], lamp: [.55, .85, .12, 5] },
  { h: .40, d: .38, n: 2.6, p: CHIP, s: .030, v: 2.0, up: 1.8, g: 10, l: .48, c: [.30, .030, .02], e: [1.15, .16, .08], lamp: [1, .30, .12, 5] },
  { h: .62, d: .44, n: 2.6, p: MOTE, s: .040, v: .7, up: 1.0, g: -.9, l: .70, c: [1.45, .95, .32], lamp: [1, .74, .3, 14] },
  { h: 0, d: .56, n: 2.4, p: FLAKE, s: .085, v: 1.1, up: .7, g: 1.2, l: .54 },
  { h: 0, d: 2, n: 0 }, { h: 0, d: .7, n: 0 }];

let E, fx, SG, PG, M = [], now = 0, si = 0, pi = 0, sEnd = -1, jEnd = -1, pEnd = -1, sNew = 0, pNew = 0; const sb = new Float32Array(NS * SF).fill(-99), pb = new Float32Array(NP * PF).fill(-99), px = { value: 700 }, NOW = { value: 0 }, COOL = { value: new T.Vector3(1, 1, 1) };
/* sun or shade, the same way as in dust.js */
const LIT = 'uniform float farOn;uniform vec3 lu,ls;uniform sampler2D farMap;uniform mat4 farMat;varying vec3 li;void lit9(vec3 q){vec3 f=(farMat*vec4(q+vec3(0.,.25,0.),1.)).xyz*.5+.5;li=farOn>.5&&f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.?mix(ls,lu,step(f.z-.001,texture2D(farMap,f.xy).r)):lu;}';
const HEAT = 'vec3 heat(float h,float g){vec3 a=mix(vec3(.003,.018,.026),vec3(.012,.30,.35),smoothstep(.06,.30,h)),b=mix(vec3(.030,.004,.008),vec3(.52,.020,.030),smoothstep(.06,.28,h));a=mix(a,vec3(.13,1.02,1.04),smoothstep(.28,.58,h));b=mix(b,vec3(1.55,.40,.045),smoothstep(.30,.60,h));a=mix(a,vec3(1.75,2.0,1.72),smoothstep(.62,.96,h));b=mix(b,vec3(2.1,1.66,.86),smoothstep(.62,.96,h));return mix(a,b,g)*smoothstep(0.,.14,h);}';
const NOISE = 'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}';
/* every instance is the piece between two places of the blade (a earlier, b later). position: which of the two, the part (0 the swept surface, 1 what stands on its edge, 2 the edge itself, always turned to the camera), the place in it 0..1 */
const SV = `attribute vec4 a0,a1,a2,a3,b0,b1,b2,b3,ic,ie;uniform float now,px,own;varying vec4 vA,vB,vC;varying vec3 vD;${LIT}
void main(){float s=position.x,P=position.y,v=position.z,K=floor(ic.w+.01),life=ie.x,S=ie.y;if(now-b0.w>life||now<a0.w||own<1.5&&(K>7.5)!=(own>.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
vec4 p0=mix(a0,b0,s),p1=mix(a1,b1,s),p2=mix(a2,b2,s),p3=mix(a3,b3,s);float t=max(now-p0.w,0.),a=min(t/life,1.);vec3 q,tn=normalize(p3.xyz+1e-5),ou=normalize(p2.xyz-p1.xyz+1e-5),up=vec3(0.,1.,0.);float fs=1.;
if(K>9.5){ /* a tongue of flame: one piece, from its root over the middle to the point, always turned to the camera */
 if(P>.5){gl_Position=vec4(2.,2.,2.,1.);return;}float y=v*smoothstep(0.,.085,t)*(1.+.20*a);q=p0.xyz*(1.-y)*(1.-2.*y)+p1.xyz*4.*y*(1.-y)+p2.xyz*y*(2.*y-1.);vec3 ax=normalize(p0.xyz*(4.*y-3.)+p1.xyz*(4.-8.*y)+p2.xyz*(4.*y-1.)+1e-5);q+=normalize(cross(ax,cameraPosition-q)+1e-5)*(s-.5)*ie.w;q.y+=.22*S*a*a;}
else if(P<.5){float y=K==8.?mix(1.,v,smoothstep(0.,.045,t)):v;q=p0.xyz*(1.-y)*(1.-2.*y)+p1.xyz*4.*y*(1.-y)+p2.xyz*y*(2.*y-1.);vec3 n=normalize(cross(tn,ou));fs=abs(dot(n,normalize(cameraPosition-q)));if(K==1.||K==7.)q.y+=S*.16*a*v;if(K==4.)q-=ou*S*.22*a*v;if(K==5.)q.y=max(q.y-S*.5*a*a,p3.w+.03);}
else if(P<1.5){float g=K<.5||K==6.?1.:0.,gr=K==1.||K==7.||K==3.?smoothstep(-.02,.10,t):.25+.75*smoothstep(0.,.22,t);q=p2.xyz;fs=abs(dot(normalize(cross(tn,up*ie.w+ou*.2*abs(ie.w))+1e-5),normalize(cameraPosition-q))); /* seen edge on, a wall would be a hard line */ q.y=mix(q.y-(K==1.?.05*S:0.),min(q.y,p3.w+.02),g);q+=(up*ie.w+ou*(K==5.?.05:K==4.?-.10:.20)*abs(ie.w)*(.4+a)*2.)*v*S*gr;if(K==5.)q.y=max(q.y,p3.w+.02);}
else{q=p2.xyz;vec3 V=cameraPosition-q;float d=length(V);vec3 sd=normalize(cross(tn,V/d));float w=(K==8.?.026:K==1.?.085:K==4.?.090:K==3.?.075:K==5.?.050:K==0.?.075:.042)*S*(1.-.55*a);fs=abs(dot(normalize(cross(tn,ou)),V/d));q+=sd*(v*2.-1.)*max(w,1.6*d/px);if(K>8.5||K==4.)q=p2.xyz;}
lit9(p2.xyz);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;vA=vec4(p1.w,v,a,p2.w);vB=vec4(P,K,ie.z*19.7,t);vC=vec4(ic.rgb,ic.w-K);vD=vec3(fs,K==9.?ie.w/S:(q.y-p3.w)/S,smoothstep(.45,K>9.5?4.:1.5,-m.z));}`;
const SFR = `varying vec4 vA,vB,vC;varying vec3 vD;uniform float nt,mk,now;uniform vec3 cool;varying vec3 li;${NOISE}${HEAT}
vec3 L=vec3(0.);vec4 M=vec4(0.);void on(vec3 c,float a){a=clamp(a,0.,1.);M.rgb=mix(M.rgb,c,a);M.a+=a*(1.-M.a);}/* matter, laid over what is there already. L is light */
void main(){float u=vA.x,v=vA.y,k=vA.w,P=vB.x,K=vB.y,sd=floor(vB.z*256.+.5)/256.,t=vB.w,g9=vC.w*2.,x=v*2.-1.;vec3 c=vC.rgb;if(k<.004)discard;
/* where a cut is weak, at its two ends, it is torn and not faint: there it counts as older */
float h9=0.,a=min(1.,vA.z+(1.-k)*(K>8.5?0.:.45)),o1=1.-a,fd=smoothstep(0.,.22,k)*vD.z*(P>.5&&P<1.5?smoothstep(.02,.20,vD.x):1.);
float n1=ns(vec2(u*2.3+sd,v*3.2-t*1.2)),n2=ns(vec2(u*6.7-sd,v*9.)),nn=n1*.6+n2*.4,lim=mix(.02,.74,pow(max(a,0.),.62)),
 body=P<.5?smoothstep(lim,lim+.34,v+(nn-.5)*.62)*smoothstep(a*1.25-.30,a*1.25+.06,nn)*smoothstep(.015,.14,vD.x):1.,edge=exp(-x*x*6.),halo=max(0.,1.-abs(x)),hot=exp(-t*34.);if(P>1.5)edge*=mix(.22+.78*smoothstep(.28,.62,ns(vec2(u*2.3+sd,7.))),1.,exp(-t*18.));
if(K<.5){ /* dust and pressed air */
 vec3 sun=mix(li*vec3(1.08,.95,.78),c*li*.62,g9); /* on snow the dust is darker than the ground, everywhere else lighter */
 if(P<.5){vec2 w=vec2(u*1.3+sd,v*2.6);w+=(vec2(ns(w*1.7+4.),ns(w*1.7+9.))-.5)*.9;float d=ns(w*1.6)*.6+ns(w*4.1)*.4,s=smoothstep(.46,.80,ns(vec2(u*.9+d*1.2+sd,v*11.)));on(mix(c*li*1.30,c*li*1.85,d)*(1.-.35*g9),.92*body*smoothstep(.22,.56,d+.20*v)*smoothstep(.0,.60,v)*sqrt(o1));on(mix(c*li*2.1,sun,.35),.66*s*body*smoothstep(.15,.75,v)*o1);}
 else if(P<1.5){float tp=.20+.95*(ns(vec2(u*1.5+sd,t*1.1))*.55+ns(vec2(u*4.3-sd,t*2.+3.))*.45),y=v+(n2-.5)*.30,d=smoothstep(tp,tp-.42,y)*smoothstep(a*1.15-.35,a*1.15+.20,nn+.10*(1.-v)),cr=smoothstep(tp-.55,tp-.10,y);on(mix(c*li*1.30,c*li*1.75+sun*.10,cr)*(.86+.3*n2),d*.90*o1*smoothstep(0.,.05,t));}
 else{on(sun*1.45,edge*.92*o1*o1);L=vec3(.42,.50,.62)*edge*nt*.85*o1*o1;}}
else if(K<1.5){ /* flames: what is hot is bright, the cold edge is soot */
 float f=.5,q;if(P<.5){f=ns(vec2(u*2.4-t*2.+sd,v*4.2))*.58+ns(vec2(u*6.5+sd,v*11.-t*4.))*.42;q=v*1.25-.16-a*1.35+(f-.5)*1.7-smoothstep(.86,1.,v)*(.15+1.1*ns(vec2(u*4.5-sd,t*5.)));q=mix(-1.,q,smoothstep(.01,.10,vD.x));}
 else if(P<1.5){f=ns(vec2(u*3.3+sd,v*1.15-t*6.5))*.60+ns(vec2(u*8.7-sd,v*2.7-t*12.))*.40;q=.94-v*(1.15+.8*a)-smoothstep(.62,1.,v)*1.1-a*.95+(f-.5)*2.1-smoothstep(.17,.0,v)*(.10+1.25*ns(vec2(u*5.+sd,t*6.)));}
 else q=halo*1.5-a*2.6+(ns(vec2(u*8.,t*9.))-.5)*.9-.15;
 vec3 o=mix(vec3(.42,.035,.004),vec3(1.40,.36,.040),smoothstep(.03,.50,q));o=mix(o,vec3(2.15,1.22,.38),smoothstep(.55,1.15,q));L=o*smoothstep(0.,.11,q)*(.62+.76*smoothstep(.25,.75,f));on(vec3(.030,.014,.009),smoothstep(-.20,.05,q)*.62*o1);
 if(P>.5&&P<1.5)on(vec3(.105,.090,.080)*li,.26*smoothstep(.30,.75,a)*o1*2.*smoothstep(.30,.75,nn)*(1.-v));}
else if(K<2.5){ /* ice: splinters that stand on the edge, tall and small ones, and a skin that cracks into sheets */
 vec3 lt=mix(li,vec3(dot(li,vec3(.3,.45,.25))),.75)*.66+.08+.16*nt; /* golden light on blue would be grey */
 if(P<.5){vec2 g=vec2(u*3.6+sd,v*3.1);g.x+=g.y*.5;vec2 i=floor(g),f=fract(g);float tr=step(1.,f.x+f.y),h=hs(i+tr*.37+floor(sd)),e=min(min(f.x,f.y),abs(f.x+f.y-1.)*.7),q=body*step(a*1.30-.20,h);on(vec3(.020,.060,.135)*(li*.6+.25),body*.36*o1);on(mix(vec3(.12,.34,.60),vec3(.66,.90,1.05),h*.8+.15)*lt,q*(.24+.50*h*v));L=c*(smoothstep(.055,.0,e)*q*.45*o1);}
 else if(P<1.5){for(int j=0;j<2;j++){float J=float(j),X=u*(J<.5?4.1:7.7)+sd+J*.4,i=floor(X),f=fract(X)-.5,h=hs(vec2(i,sd+J*7.)),h2=hs(vec2(i,sd+3.+J)),H=(J<.5?.26+.74*h*h:.12+.32*h)*smoothstep(1.02,.70,a+.34*h2),w=v/max(H,.01),r=f-(h2-.35)*.95*w,q=smoothstep(0.,.06,(1.-w)*(.26+.16*h2)-abs(r))*step(w,1.)*step(.02,H),sg=smoothstep(-.03,.03,r+(h-.5)*.22*(1.-w));
  on(mix(vec3(.07,.25,.52),vec3(.60,.88,1.05),sg*(.72+.28*h))*lt*(.90+.7*w),q*.90);L=mix(L,vec3(.55,.85,1.)*(smoothstep(.06,.0,abs(r+(h-.5)*.22*(1.-w)))*.42+.36*w*w)*o1,q);}}
 else{on(vec3(.030,.085,.18)*(li*.6+.25),halo*.42*o1);on(vec3(.72,.93,1.05)*lt*1.3,edge*.7*o1);L=c*edge*.45*o1*o1+vec3(.8,.95,1.)*edge*hot*.5;}}
else if(K<3.5){ /* lightning: it jumps to another way about twenty times a second */
 float st=floor(now*21.)+floor(sd*64.),g=0.; /* the same step for the whole cut, or a hard line would run through it */
 if(P<.5){for(int i=0;i<3;i++){float f=float(i),y=.93-f*.25+(ns(vec2(u*1.5+f*7.,st*1.7+f))-.5)*.34+(ns(vec2(u*5.3-f*3.,st*2.3))-.5)*.17+(ns(vec2(u*17.,st*3.1+f))-.5)*.06,w=.012+.006*(2.-f);g+=(.85-.22*f)*w/(abs(v-y)+w*.6)*step(.30+.12*f,hs(vec2(floor(u*1.3+f*.4),st+f)))*smoothstep(.0,.25,v);}
  float X=u*1.9+(ns(vec2(v*7.,st))-.5)*.75+(ns(vec2(v*19.,st+4.))-.5)*.22,i=floor(X),h=hs(vec2(i,st));g+=.8*.014/(abs(fract(X)-.5+(v-.8)*(h-.5)*1.2)+.012)*step(.55,h)*smoothstep(.25+.4*h,.5+.4*h,v);g=min(g,1.9);}
 else if(P<1.5){float X=u*2.6+(ns(vec2(v*4.+sd,st))-.5)*1.05*v+(ns(vec2(v*13.,st+9.))-.5)*.30,i=floor(X),h=hs(vec2(i,st+2.));g=.020/(abs(fract(X)-.5)+.013)*step(.36,h)*smoothstep(.25+.9*h,.05+.5*h,v);g=min(g,1.9);}
 else g=edge*(.8+.9*hot)*(.35+.65*ns(vec2(u*7.,st)))*o1;
 float q=P<.5?body:o1;L=(c*g*.95+vec3(.80,.93,1.)*g*g*.42)*q*(.55+.45*hs(vec2(st,1.)))*mix(1.,o1,.6);if(P<.5)L+=c*body*.035;on(vec3(.010,.022,.062),(P<.5?body*.60:P<1.5?.34*smoothstep(1.,.15,v)*smoothstep(.25,.6,n1+.25*(1.-v)):halo*.40)*o1);}
else if(K<4.5){ /* dark smoke that swallows the light, only its rim is violet */
 vec2 z=vec2(u*1.7+sd,v*2.1+(P>.5?-t*2.4:t*1.1));z+=(vec2(ns(z*1.2+5.),ns(z*1.2+11.))-.5)*1.7;float f=ns(z)*.56+ns(z*2.4+t)*.29+ns(z*5.3)*.15,d=(P<.5?smoothstep(lim-.12,lim+.40,v)*smoothstep(.01,.10,vD.x)-smoothstep(.70,1.,v)*(.25+1.1*n1):1.04-v*1.10-smoothstep(.22,.0,v)*(.15+1.1*n1))-a*.90+(f-.5)*1.55-.12,s=smoothstep(.0,.46,d),r=smoothstep(.0,.12,d)*(1.-smoothstep(.10,.40,d));
 on(vec3(.010,.005,.017)+vec3(.050,.034,.066)*li*smoothstep(.15,.9,f)*(P<.5?1.:1.35),s*.84);L=c*r*(.10+.50*smoothstep(.42,.72,n1)*smoothstep(.30,.62,n2))*(.50+.50*o1);}
else if(K<5.5){ /* a sheet of slime that tears into strings and drops */
 float f,F;if(P<.5){f=ns(vec2(u*2.1+sd,v*3.6-t*1.3))*.62+ns(vec2(u*5.4-sd,v*8.))*.38;F=(f-.5)*1.7+v*.80-.20-a*1.05;F=mix(-1.,F,smoothstep(.01,.08,vD.x));}
 else if(P<1.5){float X=u*4.6+sd,i=floor(X),h=hs(vec2(i,sd)),l=.20+.80*h*h,w=v/l,r=mix(.34,.10,smoothstep(0.,.35,w))+.11*exp(-49.*(w-.86)*(w-.86));F=(r-abs(fract(X)-.5+.10*sin(v*9.+h*20.)))*1.1*step(w,1.02)-a*.32;}
 else F=halo*.5-a*.70+(ns(vec2(u*4.+sd,t))-.5)*.5-.05;
 float i1=smoothstep(.0,max(fwidth(F)*1.4,.012),F),th=smoothstep(.0,.38,F);vec2 G=vec2(dFdx(F),dFdy(F));G/=max(length(G),1e-4);float gl=smoothstep(.70,.99,dot(-G,vec2(-.42,.90)))*smoothstep(.0,.05,F)*smoothstep(.17,.05,F);
 on(mix(c*vec3(.80,.88,.60),c*vec3(.15,.18,.12),th)*(li*.80+.08+.10*nt)*(P<.5?mix(.62,1.,smoothstep(.35,.95,v)):1.),i1*mix(.76,.93,th));on(vec3(1.,.98,.80)*li,gl*i1*.50);L=c*i1*(.04+.08*th+.12*nt);}
else if(K<6.5){ /* three claws side by side: dark rents with a pale lip, and the earth they tore up */
 if(P<.5){float q=0.,e=0.;for(int i=0;i<3;i++){float f=float(i),y=.90-f*.24+(ns(vec2(u*1.1+sd,f*5.))-.5)*.20+(ns(vec2(u*5.,f*5.+sd))-.5)*.06,br=smoothstep(.34,.58,ns(vec2(u*1.7+f*3.7+sd,1.))+.34*(1.-a)-.30*a),w=(.052+.092*ns(vec2(u*2.6+f*9.,2.)))*(1.-.6*a)*br,r9=abs(v-y)/max(w,.003);q=max(q,smoothstep(1.,.55,r9)*br);e=max(e,smoothstep(2.1,1.05,r9)*smoothstep(.55,1.,r9)*br);}
  float ho=exp(-t*8.5);on(vec3(.050,.011,.008)*(li*.6+.2),q*.90*smoothstep(.0,.3,o1));on(vec3(.80,.62,.46)*li,e*.30*o1*(1.-ho));L=(c*(q*(.10+.55*ho)+e*(.14+.10*nt))+vec3(1.75,.58,.10)*(e*.85+q*q*.20)*ho)*o1;}
 else if(P<1.5){float tp=.20+.85*(ns(vec2(u*1.9+sd,t))*.6+ns(vec2(u*5.3-sd,t*2.))*.4),d=smoothstep(tp,tp-.42,v+(n2-.5)*.26)*smoothstep(a*1.15-.35,a*1.15+.2,nn);on(vec3(.40,.235,.150)*li*(1.25+.4*v),d*.62*o1);}
 else{L=c*edge*(.25+.9*hot)*o1*o1;on(vec3(.05,.008,.006),edge*.50*o1);}}
else if(K<7.5){ /* long barbs of gold light, like the vane of a feather */
 if(P<.5){float b=smoothstep(.40,.80,ns(vec2(u*3.6+v*3.0+sd,v*1.3))),s=smoothstep(.45,.9,ns(vec2(u*.9+sd,v*13.)));L=(c*(b*.34*v+s*.26*v+.05)+vec3(1.3,1.12,.8)*b*b*v*v*.28)*body*o1;on(vec3(.13,.060,.022),body*.46*o1);}
 else if(P<1.5){float X=u*3.9+ns(vec2(u*1.9+sd,1.))*1.5+v*(1.1+.5*n1)+sd,i=floor(X),h=hs(vec2(i,sd)),H=.30+.70*h,y=abs(fract(X)-.5)*2.,z=max(0.,1.-v/H),b=smoothstep(z*.62+.02,z*.10,y)*step(v,H)*smoothstep(0.,.25,z),q=o1*smoothstep(a*1.2-.3,a*1.2-.1,h);on(vec3(.13,.060,.022),.42*smoothstep(1.,.1,v)*smoothstep(1.05,.2,y)*o1);L=(c*b*(.45+.55*h)+vec3(1.35,1.18,.86)*smoothstep(z*.26+.01,0.,y)*b*.75)*q;}
 else L=c*edge*(.70+.9*hot)*pow(o1,2.4);}
else if(K<8.5){ /* the crescent of a blade: white at the blow, then his colour, then a dark rest that tears into shreds along its way */
 h9=1.18*exp(-t*mix(8.2,6.0,vC.r));
 if(P<.5){vec2 w=vec2(u*.62+sd,v);w.y+=(ns(vec2(u*.9+sd,v*1.7))-.5)*.30;float fw=fwidth(v),s0=ns(vec2(w.x*.9,w.y*4.6)),s1=ns(vec2(w.x*1.7-sd,w.y*11.+3.)),s2=mix(.5,ns(vec2(w.x*3.1+sd,w.y*29.)),smoothstep(.030,.010,fw)),f=s0*.46+s1*.34+s2*.20,er=smoothstep(.26,1.,a),F=v*1.42-.56+(f-.5)*1.55-er*1.80,q=smoothstep(.0,.20,F)*smoothstep(1.,.975,v)*smoothstep(.01,.09,vD.x);
  h9+=(s1-.5)*.62*min(1.,t*10.)+(s0-.5)*.30+.24*smoothstep(.45,.95,v)*exp(-t*3.5)-.42*smoothstep(.62,.10,v);h9=max(h9,.44*smoothstep(.30,.04,F)*exp(-t*3.2));
  on(mix(vec3(.010,.020,.028),vec3(.030,.010,.013),g9)+vec3(.045,.040,.042)*li*smoothstep(.45,.85,s2),q*mix(.95,.80,a));L=heat(h9,g9)*q*(.70+.62*s2);}
 else if(P>1.5){float e=exp(-x*x*6.)*o1*exp(-t*5.5);on(vec3(.012,.016,.020),halo*.45*o1);L=heat(h9+.26,g9)*e;}}
else if(K<9.5){ /* the crack that a great blow burns into the ground: thin, white for a tenth of a second, dark after two */
 float y=v-.5+(ns(vec2(u*1.3+sd,2.))-.5)*.42+(ns(vec2(u*4.6+sd,5.))-.5)*.20+(ns(vec2(u*15.,7.+sd))-.5)*.08,n3=ns(vec2(u*3.1-sd,3.)),fw=fwidth(y),w=max(vD.y*(.40+1.25*n3)*mix(.25,1.,k),fw*.55),r=abs(y)/w;
 h9=.85*exp(-t*6.)+.42*exp(-t*.95)+(n3-.5)*.34*smoothstep(0.,.25,t)*exp(-t*.8);on(vec3(.020,.014,.011),smoothstep(3.6,.8,r)*.80*smoothstep(1.,.80,a));L=heat(h9,g9)*exp(-r*r*1.1)*smoothstep(1.,.85,a)+heat(.50,g9)*exp(-abs(y)*8.)*.30*exp(-t*6.);}
else{ /* a torn tongue of flame round the place where the blade struck: white at the root, dark at its points */
 float X=u*2.-1.+(ns(vec2(v*1.9-t*2.6+sd,sd))-.5)*.95*v,nx=ns(vec2(X*2.3+sd*7.,v*1.5-t*2.2))*.58+ns(vec2(X*5.1+sd*3.,v*3.9-t*4.2))*.42,F=1.02-v*1.12-abs(X)*(.92+.62*v)+(nx-.5)*1.30-smoothstep(.20,1.,a)*(1.75-.55*v)-smoothstep(.72,1.,abs(u*2.-1.))-smoothstep(.80,1.,v),q=smoothstep(.0,.13,F);
 h9=1.16*exp(-t*3.6)+F*.30-v*.50+(nx-.5)*.45;h9=max(h9,.42*smoothstep(.24,.03,F)*exp(-t*2.4));on(mix(vec3(.010,.020,.028),vec3(.030,.010,.013),g9)+vec3(.030)*li*nx,q*.93);L=heat(h9,g9)*q;}
float cl=K<.5||K>1.5&&K<4.5?nt:K>7.5?nt*(1.-g9):0.;L*=mix(vec3(1.),cool,cl)*fd*(abs(K-3.)<.5?1.+.55*nt:1.);M*=fd;float l=max(L.r,max(L.g,L.b));if(M.a+l<.006)discard;L*=mix(1.,.78,nt);gl_FragColor=mk>.5?vec4(0.,0.,0.,.333*l*mix(1.,mix(.3,1.,smoothstep(.22,.85,l)),cl)):vec4(L+M.rgb*(1.-min(.65,l*.55)),min(1.,M.a+l*.10+(1.-M.a)*nt*.92*smoothstep(.10,.42,l))); /* at night the light covers what lies behind it: added to brown ground, blue would turn pink in the last pass of engine.js. For the same reason faint cold light is not marked as light in full */ }`;

/* the loose pieces: they fly by themselves. p0 where and when, p1 speed and seconds, p2 size kind seed weight, p3 colour and the ground under them */
const PV = `attribute vec4 p0,p1,p2,p3;uniform float now,px;varying vec4 vA;varying vec3 vC;varying vec2 vP;${LIT}
void main(){float t=now-p0.w,a=t/p1.w,K=p2.y;if(t<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
float dr=K==4.||K==11.?3.2:K==1.||K==7.||K==9.?2.2:1.2,e=exp(-dr*t);vec3 q=p0.xyz+p1.xyz*(1.-e)/dr;q.y-=p2.w*t*t*.5;float lay=step(q.y,p3.w+.02);q.y=max(q.y,p3.w+.02);vec3 V=p1.xyz*e;V.y-=p2.w*t;V*=1.-lay;if(K==1.||K==7.)q.xz+=.06*vec2(sin(t*11.+p2.z*40.),cos(t*9.+p2.z*70.));
lit9(q);vec4 m=viewMatrix*vec4(q,1.);vec3 w=mat3(viewMatrix)*V;float z=max(-m.z,.1),sp;vec2 d=w.xy+m.xy*w.z/z;sp=length(d);vec2 y=sp>.05?d/sp:vec2(0.,1.);if(K==9.){float r=(p2.z-.5)*2.+t*(fract(p2.z*7.)-.5)*13.;y=mat2(cos(r),sin(r),-sin(r),cos(r))*y;}if(K==2.||K==6.||K==0.){float r=p2.z*6.283+t*(p2.z-.5)*30.*(1.-lay);y=vec2(sin(r),cos(r));}
float s=p2.x*(K==4.||K==11.?.55+1.3*sqrt(a):1.-.5*a*a),pm=z/px,W=max(s*(K==8.||K==3.?.5:K==2.?.42:K==6.?.55:K==10.?.30:K==9.?.62:1.),pm*.9),H=max(s*(K==2.?1.5:K==9.?1.7:1.),pm*.9)+sp*(K==8.?.022:K==10.?.018:K==3.?.026:K==5.?.016:K==1.?.008:0.);
m.xy+=(y*position.y*H+vec2(y.y,-y.x)*position.x*W);gl_Position=projectionMatrix*m;vA=vec4(a,K,p2.z,smoothstep(.4,1.2,z)*min(1.,s*1.6/pm));vC=p3.rgb;vP=position.xy;}`;
const PFR = `varying vec4 vA;varying vec3 vC;varying vec2 vP;uniform float nt,mk;uniform vec3 cool;varying vec3 li;${NOISE}${HEAT}
void main(){vec2 p=vP;float a=vA.x,K=vA.y,sd=floor(vA.z*256.+.5)/256.,k=vA.w,r=length(p),o1=1.-a;vec3 L=vec3(0.),c=vC;vec4 M=vec4(0.);
if(K<.5||K>5.5&&K<6.5){float q=step(abs(p.x)*(.8+.5*sd)+abs(p.y+p.x*(sd-.5)),.92);M=vec4(c*li*(p.x+p.y>0.?1.6:.85),1.)*q*smoothstep(1.,.7,a);}
else if(K<1.5||K>6.5&&K<7.5){float g=pow(max(0.,1.-r),1.8);L=c*g*(1.1+.8*step(r,.35))*o1*(.7+.3*sin(a*40.+sd*50.));}
else if(K<2.5){float q=step(abs(p.x)+abs(p.y),1.),f=step(0.,p.x*(sd>.5?1.:-1.));M=vec4(mix(vec3(.20,.44,.66),vec3(.90,.98,1.),f)*(li*.70+.12+.2*nt),1.)*q*.88*smoothstep(1.,.72,a);L=vec3(.8,.95,1.)*q*pow(max(0.,sin(a*17.+sd*60.)),14.)*1.1;}
else if(K<3.5){float y=(ns(vec2(p.y*2.4+sd*30.,floor(a*9.)))-.5)*1.3,g=smoothstep(.38,.0,abs(p.x-y))*(1.-abs(p.y));L=(c*g*1.2+vec3(.8,.95,1.)*g*g*.6)*o1;}
else if(K<4.5){float n=ns(p*1.5+sd*40.)*.6+ns(p*3.6-sd*30.)*.4,d=1.-r*1.05+(n-.5)*1.3-a*.75,s=smoothstep(.0,.40,d);M=vec4(vec3(.012,.005,.022)+vec3(.02,.01,.035)*li,1.)*s*.62*o1;L=c*s*(1.-smoothstep(.15,.65,d))*.26*o1;}
else if(K<5.5){float w=mix(.95,.30,smoothstep(.1,-1.,p.y)),q=smoothstep(1.,.80,length(vec2(p.x/w,p.y)));M=vec4(c*mix(.26,.85,smoothstep(.3,-.5,p.x+p.y*.3))*(li*.85+.1+.1*nt),1.)*q;float s=smoothstep(.34,.10,length(p-vec2(-.25,.30)));M.rgb+=vec3(1.,1.,.85)*li*s*q*.9;L=c*q*(.06+.10*nt);}
else if(K>8.5&&K<9.5){ /* a shred of the crescent that flies on and cools */
 float s1=fract(sd*7.3),s2=fract(sd*3.7),f=min(.70-abs(p.y+p.x*(s1-.5)*1.4),.26+.40*s2-abs(p.x+p.y*(s2-.5)*.9))+(ns(p*1.9+sd*20.)-.5)*.95+(ns(p*4.7-sd*20.)-.5)*.45-a*.20,q=smoothstep(0.,.09,f),h=.66*pow(o1,1.7)+.30*(f-.2);M=vec4(mix(vec3(.010,.020,.028),vec3(.030,.010,.013),c.r)+vec3(.030)*li,1.)*q*.95;L=heat(h,c.r)*q;}
else if(K>9.5&&K<10.5){ /* a splinter */
 float w=(1.-abs(p.y))*(.55+.45*step(0.,p.x)),q=step(abs(p.x),w),h=1.05*pow(o1,1.7)-.25*max(0.,-p.y);M=vec4(mix(vec3(.012,.022,.030),vec3(.032,.012,.014),c.r)+vec3(.05)*li,1.)*q*.95*smoothstep(1.,.8,a);L=heat(h,c.r)*q;}
else if(K>10.5){ /* low smoke */
 float n=ns(p*1.4+sd*40.)*.6+ns(p*3.3-sd*30.)*.4,d=1.-r*1.02+(n-.5)*1.2-a*.62,s=smoothstep(.0,.62,d);M=vec4(c*(li*.95+.05)*(.72+.5*n),1.)*s*.46*o1*smoothstep(0.,.10,a);}
else{float g=smoothstep(1.,.15,abs(p.x))*smoothstep(-1.,.55,p.y)*smoothstep(1.,.75,p.y);L=(c*g*1.25+vec3(1.4,1.1,.7)*g*g*g*.7)*o1;}
float cl=K>1.5&&K<4.5||K>7.5&&K<8.5?nt:K>8.5&&K<10.5?nt*(1.-c.r):0.;L*=mix(vec3(1.),cool,cl)*k;M*=k;float l=max(L.r,max(L.g,L.b));if(M.a+l<.01)discard;L*=mix(1.,.8,nt);gl_FragColor=mk>.5?vec4(0.,0.,0.,.333*l*mix(1.,mix(.3,1.,smoothstep(.22,.85,l)),cl)):vec4(L+M.rgb,min(1.,M.a+l*.08+(1.-M.a)*nt*.92*smoothstep(.10,.42,l)));}`;

export function init(e, f) {
  E = e; fx = f; SG = new T.InstancedBufferGeometry(); const P = [], X = [], C = [[0, 0], [0, .40], [0, .74], [0, .90], [0, 1], [1, 0], [1, .45], [1, 1], [2, 0], [2, .5], [2, 1]]; for (const s of [0, 1]) for (const [p, v] of C) P.push(s, p, v); for (let i = 0; i < C.length - 1; i++) if (C[i][0] === C[i + 1][0]) { const a = i, b = i + C.length; X.push(a, a + 1, b, a + 1, b + 1, b); }
  SG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); SG.setIndex(X); const sB = SG.b9 = new T.InstancedInterleavedBuffer(sb, SF, 1).setUsage(T.DynamicDrawUsage); ['a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'b3', 'ic', 'ie'].forEach((n, i) => SG.setAttribute(n, new T.InterleavedBufferAttribute(sB, 4, i * 4))); SG.instanceCount = NS;
  PG = new T.InstancedBufferGeometry(); PG.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); PG.setIndex([0, 1, 2, 0, 2, 3]); const pB = PG.b9 = new T.InstancedInterleavedBuffer(pb, PF, 1).setUsage(T.DynamicDrawUsage); ['p0', 'p1', 'p2', 'p3'].forEach((n, i) => PG.setAttribute(n, new T.InterleavedBufferAttribute(pB, 4, i * 4))); PG.instanceCount = NP;
  /* drawn twice at night: the picture, and after it only how much of it is light, for the colours of the night (engine.js, end). By day the second time is left out */
  const draw = (g, v, f, mk, own) => { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: mk ? T.ZeroFactor : T.OneFactor, blendDst: mk ? T.OneFactor : T.OneMinusSrcAlphaFactor, blendSrcAlpha: mk ? T.OneFactor : T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { now: NOW, px, nt: U.night, cool: COOL, lu: DS.LI, ls: DS.LS, farMap: U.farMap, farMat: U.farMat, farOn: U.farOn, mk: { value: mk }, own: { value: own } }, vertexShader: v, fragmentShader: f })); m.frustumCulled = false; m.renderOrder = own ? 2.3 + mk * .2 + (g === PG ? .1 : 0) : .6; /* own: 0 the cuts of the tail, 1 those of Jaka, 2 both. The cuts of the tail come before every warning sign on the ground (they start at 1), so that none is ever covered, only at the edge of the water after it, see tail(). The crescents of Jaka stand high in the air, often in front of the sea, and the water (2) would be painted over them: they and all loose pieces come after it */ m.visible = false; E.scene.add(m); return m; };
  M = [draw(SG, SV, SFR, 0, 0), draw(SG, SV, SFR, 0, 1), draw(PG, PV, PFR, 0, 1), draw(SG, SV, SFR, 1, 2), draw(PG, PV, PFR, 1, 1)];
}
/* once per tick, before anybody moves */
export function step(dt) {
  if (!E) return; const s = sEnd > now || jEnd > now, p = pEnd > now; now += dt; if (!s && !p) { if (now > 60) { now = 0; sb.fill(-99); pb.fill(-99); sEnd = jEnd = pEnd = -1; SG.b9.needsUpdate = PG.b9.needsUpdate = true; for (const q of ALL) q.n = q.open = 0; } }
}
/* after everybody has moved: what is new goes to the graphics card */
export function show() {
  if (!E) return; const s = sEnd > now, j = jEnd > now, p = pEnd > now, n = (E.fx.night || 0) > .004; NOW.value = now; if (n && (s || j || p)) { const c = E.fx.tone, m = max(.4, min(c[0], c[1], c[2])); COOL.value.set(m / c[0], m / c[1], m / c[2]); } px.value = E.H * .5 / Math.tan(E.cam.fov * .00873); M[0].visible = s; M[1].visible = j; M[2].visible = p; M[3].visible = (s || j) && n; M[4].visible = p && n; if (sNew) { SG.b9.needsUpdate = true; sNew = 0; } if (pNew) { PG.b9.needsUpdate = true; pNew = 0; }
}
export function clear() { sb.fill(-99); pb.fill(-99); sEnd = jEnd = pEnd = -1; sNew = pNew = 1; for (const q of ALL) q.n = q.open = q.k = 0; }
export const cost = () => ({ surfaces: sEnd > now || jEnd > now, pieces: pEnd > now, draws: M.filter(m => m.visible).length });

/* one loose piece. dl: it comes off so many seconds later */
function piece(K, x, y, z, vx, vy, vz, s, l, g, c, gy, dl = 0) { const o = (pi = (pi + 1) % NP) * PF; pb[o] = x; pb[o + 1] = y; pb[o + 2] = z; pb[o + 3] = now + dl; pb[o + 4] = vx; pb[o + 5] = vy; pb[o + 6] = vz; pb[o + 7] = l; pb[o + 8] = s; pb[o + 9] = K; pb[o + 10] = Math.random(); pb[o + 11] = g; pb[o + 12] = c[0]; pb[o + 13] = c[1]; pb[o + 14] = c[2]; pb[o + 15] = gy; pEnd = max(pEnd, now + dl + l); pNew = 1; }

/* ---- the way of an edge. It remembers its last three places and rounds the corners between them, so that a fast cut stays a curve at any frame rate ---- */
const ALL = [], trail = () => { const q = { P: new Float32Array(27), T: new Float64Array(3), A: new Float32Array(16), B: new Float32Array(16), c: [1, 1, 1], C: new Float64Array(4), n: 0, open: 0, u: 0, k: 0, v: 0, sd: 0 }; ALL.push(q); return q; };
const W = new Float32Array(9), D0 = new Float32Array(9), D1 = new Float32Array(9), G9 = new Float64Array(12), O = { K: 0, S: 1, seg: .15, far: 6, d: .3, h: 0, gold: 0, soft: 45, n: 0, pow: 1, x: 0, z: 0, sea: 0 }, WHITE = [0, 0, 0];
/* W: the inner end, the middle and the tip, now. on: how strongly it cuts, 0 to 1. turn: it swings round O.x, O.z, then the way between two pictures is a piece of a circle and right even at 15 pictures per second */
function run(q, on, turn) {
  const P = q.P, T9 = q.T, S = O.S; if (q.n && now <= T9[2]) { P.set(W, 18); return; } if (q.n && hyp(W[6] - P[24], W[7] - P[25], W[8] - P[26]) > O.far) q.n = q.open = q.k = 0;
  P.copyWithin(0, 9); T9[0] = T9[1]; T9[1] = T9[2]; P.set(W, 18); T9[2] = now; q.n = min(3, q.n + 1); const C = q.C; if (turn) { C[0] = C[2]; C[1] = C[3]; C[2] = O.x; C[3] = O.z; } if (q.n < 2) return;
  const h1 = T9[2] - T9[1], h0 = T9[1] - T9[0], k0 = q.k, k1 = q.k = k0 + (on - k0) * min(1, h1 * O.soft); if (k0 < .02 && k1 < .02) { q.open = 0; return; }
  /* how fast at both ends: from the last three places */
  let e = 0, f = 0; for (let i = 0; i < 9; i++) { const d1 = (P[18 + i] - P[9 + i]) / h1; if (q.n > 2) { const d0 = (P[9 + i] - P[i]) / h0; D0[i] = (h1 * d0 + h0 * d1) / (h0 + h1); D1[i] = (d1 - d0) * h1 / (h0 + h1); } else { D0[i] = d1; D1[i] = 0; } if (i > 5) { e += D1[i] * D1[i]; f += d1 * d1; } } f = e > .7 * f ? Math.sqrt(.7 * f / e) : 1; for (let i = 0; i < 9; i++) D1[i] = (P[18 + i] - P[9 + i]) / h1 + D1[i] * f;
  let way = hyp(P[24] - P[15], P[25] - P[16], P[26] - P[17]);
  if (turn) for (let i = 0; i < 3; i++) { const o = i * 3, x0 = P[9 + o] - C[0], z0 = P[11 + o] - C[1], x1 = P[18 + o] - C[2], z1 = P[20 + o] - C[3], a0 = Math.atan2(x0, z0), da = Math.atan2(x1, z1) - a0, g = i * 4; G9[g] = a0; G9[g + 1] = da > PI ? da - 2 * PI : da < -PI ? da + 2 * PI : da; G9[g + 2] = hyp(x0, z0); G9[g + 3] = hyp(x1, z1) - G9[g + 2]; if (i > 1) { way = max(way, Math.abs(G9[g + 1]) * G9[g + 2]); const e = G9[g + 1] / h1; D0[6] = cos(a0) * e * G9[g + 2]; D0[8] = -sin(a0) * e * G9[g + 2]; } }
  const n = min(14, max(1, ceil(way * 1.08 / O.seg))); let A = q.A, B = q.B;
  if (!q.open) { q.open = 1; q.u = 0; q.sd = Math.random(); for (let i = 0; i < 3; i++) { A[i] = P[9 + i]; A[4 + i] = P[12 + i]; A[8 + i] = P[15 + i]; A[12 + i] = D0[6 + i]; } A[3] = T9[1]; A[7] = 0; A[11] = 0; A[15] = height(A[8], A[10]); }
  for (let j = 1; j <= n; j++) {
    const s = j / n, s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * h1, c = 3 * s2 - 2 * s3, d = (s3 - s2) * h1; for (let i = 0; i < 9; i++) B[i < 3 ? i : i < 6 ? i + 1 : i + 2] = a * P[9 + i] + b * D0[i] + c * P[18 + i] + d * D1[i]; for (let i = 0; i < 3; i++) B[12 + i] = (6 * s2 - 6 * s) / h1 * (P[15 + i] - P[24 + i]) + (3 * s2 - 4 * s + 1) * D0[6 + i] + (3 * s2 - 2 * s) * D1[6 + i];
    if (turn) for (let i = 0; i < 3; i++) { const g = i * 4, w = G9[g] + G9[g + 1] * s, R = G9[g + 2] + G9[g + 3] * s, x = sin(w), z = cos(w), e = G9[g + 1] / h1; B[g] = C[0] + (C[2] - C[0]) * s + x * R; B[g + 1] = P[10 + i * 3] + (P[19 + i * 3] - P[10 + i * 3]) * s; B[g + 2] = C[1] + (C[3] - C[1]) * s + z * R; if (i > 1) { B[12] = z * e * R; B[13] = (P[25] - P[16]) / h1; B[14] = -x * e * R; } }
    B[3] = T9[1] + s * h1; q.u += hyp(B[8] - A[8], B[9] - A[9], B[10] - A[10]) / S; B[7] = q.u; B[11] = (k0 + (k1 - k0) * s) * min(1, .15 + q.u * 1.7) * min(1, O.pow); B[15] = height(B[8], B[10]); seg(A, B, q.c, q.sd); if (O.n) loose(A, B, q.c); const t = A; A = B; B = t;
  }
  q.A = A; q.B = B;
}
function seg(A, B, c, sd) { const o = (si = (si + 1) % NS) * SF; sb.set(A, o); sb.set(B, o + 16); sb[o + 32] = c[0]; sb[o + 33] = c[1]; sb[o + 34] = c[2]; sb[o + 35] = O.K + (O.gold ? .5 : 0); sb[o + 36] = O.d; sb[o + 37] = O.S; sb[o + 38] = sd; sb[o + 39] = O.h; if (O.K > 7) jEnd = max(jEnd, B[3] + O.d); else sEnd = max(sEnd, B[3] + O.d); sNew = 1; }
/* what comes off between two places */
function loose(A, B, c0) {
  const Q = LOOK[O.K], S = O.S, st = O.K === STEEL, m = (B[7] - A[7]) * O.n * B[11]; if (Math.random() > m) return; const w = rnd(st ? .25 : .55, 1.04), u = Math.random(), x = A[4] + (A[8] - A[4]) * (w * 2 - 1) + (B[8] - A[8]) * u, y = A[5] + (A[9] - A[5]) * (w * 2 - 1), z = A[6] + (A[10] - A[6]) * (w * 2 - 1) + (B[10] - A[10]) * u, gy = B[15];
  const ox = B[8] - B[4], oz = B[10] - B[6], l = hyp(ox, oz) || 1, sp = hyp(B[12], B[13], B[14]) || 1, go = min(sp, 16) / sp * (st ? .26 : .22), r = Math.sqrt(S) * rnd(.6, 1.35), v = Q.v * r; if (st) WHITE[0] = O.gold;
  piece(O.sea ? DROP : Q.p, x, max(y, gy + .03), z, B[12] * go + ox / l * v, B[13] * go * .5 + Q.up * r * rnd(.35, 1), B[14] * go + oz / l * v, Q.s * (.45 + .55 * S) * rnd(.6, 1.45), Q.l * rnd(.6, 1.2), Q.g, st ? WHITE : Q.c || c0, gy, st ? rnd(.02, .20) : 0);
}

/* ---- the tail of the player. w: how far the strike is, 0 none. fam: the family of the strongest power, or nothing ---- */
const TL = trail(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), PALE = [.70, .58, .44], FOAM = [.72, .82, .84], COLD = [.25, .30, .40], ENDS = new WeakMap(), m4 = new T.Matrix4(), m5 = new T.Matrix4();
/* where the tail of this body really ends, seen from its last bone: measured once, from the point of the skin that lies furthest back */
function tailEnd(body) {
  const t5 = body.b.t5; let q = ENDS.get(t5); if (q) return q; q = new T.Vector3(); ENDS.set(t5, q); const sk = body.mesh?.skeleton, i = sk ? sk.bones.indexOf(t5) : -1, j = sk ? sk.bones.indexOf(body.b.t3) : -1; if (i < 0 || j < 0) { q.copy(t5.worldToLocal(body.b.t3.getWorldPosition(v2))).multiplyScalar(-.38); return q; }
  m4.multiplyMatrices(sk.boneInverses[i], body.mesh.bindMatrix); v1.setFromMatrixPosition(m5.copy(sk.boneInverses[j]).invert()).applyMatrix4(sk.boneInverses[i]).negate().normalize(); const P = body.mesh.geometry.attributes.position; let far = -1e9; for (let n = 0; n < P.count; n++) { v2.fromBufferAttribute(P, n).applyMatrix4(m4); const a = v2.dot(v1); if (a > far) { far = a; q.copy(v2); } } return q;
}
export function tail(me, body, w, fam) {
  if (!E) return; const S = me.size, tip = body.b.t5.localToWorld(v2.copy(tailEnd(body))), e = body.b.t5.getWorldPosition(v0), r = body.b.t3.getWorldPosition(v1), first = w && !TL.on, c = TL.c, l0 = e.distanceTo(r), l1 = tip.distanceTo(e), f = min(1, (l0 + l1) * .5 / (l0 || 1)); TL.on = w; O.x = me.pos.x; O.z = me.pos.z; O.S = S; O.far = 5 * S;
  W[0] = r.x; W[1] = r.y; W[2] = r.z; W[3] = r.x + (e.x - r.x) * f; W[4] = r.y + (e.y - r.y) * f; W[5] = r.z + (e.z - r.z) * f; W[6] = tip.x; W[7] = tip.y; W[8] = tip.z;
  /* between two strikes only its place is kept, so that the first step of a strike has a beginning */
  if (!w) { TL.open = TL.k = TL.n = 0; run(TL, 0, 1); return; }
  const K = first ? TL.K = OF[fam] ?? DUST : TL.K, Q = LOOK[K];
  if (first) { if (Q.lamp) fx?.flash(me.pos.x, me.pos.y + .55 * S, me.pos.z, Q.lamp, Q.lamp[3] * (.4 + .6 * S), .42); const q = Q.e || Q.c; TL.f = TL.sea = TL.pale = 0; { const V = E.cam.position, x = me.pos.x - V.x, z = me.pos.z - V.z, d = (4 + 4 * S) / (hyp(x, z) || 1); M[0].renderOrder = wet(me.pos.x, me.pos.z) > 0 || wet(me.pos.x + x * d, me.pos.z + z * d) > 0 ? 2.2 : .6; } if (q) { c[0] = q[0]; c[1] = q[1]; c[2] = q[2]; } }
  if (K === DUST && TL.f++ % 5 === 0) { TL.sea = wet(W[6], W[8]) > .02 ? 1 : 0; const q = TL.sea ? FOAM : DS.soil(W[6], W[8]), y = TL.sea ? 0 : smooth(.42, .60, q[0] * .3 + q[1] * .55 + q[2] * .15); TL.pale = y > .5 ? 1 : 0; for (let j = 0; j < 3; j++) c[j] = TL.sea ? q[j] : (q[j] * .45 + PALE[j] * .55) * (1 - y) + COLD[j] * y; }
  O.K = K; O.seg = .17 * S; O.d = Q.d; O.h = Q.h; O.gold = TL.pale; O.soft = 110; O.n = TL.sea ? 5 : Q.n; O.pow = 1; O.sea = TL.sea; run(TL, smooth(0, .02, w) * smooth(.93, .45, w), 1); O.sea = 0;
}
/* the clouds that contact.js raises at the end of the tail: with an element only every third, small and in its colour, otherwise they lie on the cut like beads */
let pf = null, pn = 0; const SOOT = [0, [.20, .15, .12], [.60, .70, .78], [.36, .38, .44], [.10, .07, .13], [.20, .22, .08], [.34, .22, .15], [.58, .46, .28]], thin = (x, z, n, o) => { if (TL.K && pn++ % 3) return; if (TL.K) { o.size *= .55; o.c = SOOT[TL.K]; } pf(x, z, n, o); };
export const dust = puff => { pf = puff; return thin; };
/* ---- Jaka's blade. a: the grip, d: where it points, r: how far the point is from the grip, on: he cuts, S: his size, look 0 to 3 (teal, from 2 on gold and crimson), pow: 1 a cut, up to 2 a great one, side: where the inner side of the crescent leans. Without leaning, a cut that comes straight at you would be a line. o: which way is outwards, if that is not the way the blade points ---- */
const BL = trail(), LAMP9 = [[.62, .95, 1], [1, .70, .34]];
/* His cuts are over in two or three pictures. So the way between two pictures is worked out from the grip and from where the blade points: it swings round the grip, and is round at every frame rate. How the way bends at its newest place is a guess until the next picture; then the last piece is written once more, and no corner stays where two pictures meet. The newest end always runs out into a point.
   One place, 16 numbers: grip, direction, outwards, side, width, reach, time, how strongly it cuts. bend: the whole light swings out to one side by how high the point is (v: which way, H: how high the highest point was, y: the ground) */
const Q9 = [0, 1, 2].map(() => new Float64Array(16)), M9 = [0, 1, 2].map(() => new Float64Array(6)), U9 = new Float64Array(3), R9 = { ok: 0, i0: 0, i1: 0, n: 0, u: 0, A: new Float32Array(16) }, BD = { on: 0, x: 0, z: 0, H: 1, y: 0 };
function at9(p, q, m, e, s, w) {
  const h = q[14] - p[14], s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * h, c = 3 * s2 - 2 * s3, d = (s3 - s2) * h, v = i => a * p[i] + b * m[i] + c * q[i] + d * e[i], l = i => p[i] + (q[i] - p[i]) * s; let x = v(0), y = v(1), z = v(2), X = v(3), Y = v(4), Z = v(5), n = hyp(X, Y, Z); if (n < .05) { X = q[3]; Y = q[4]; Z = q[5]; n = 1; } const R = l(13) / n; x += X * R; y += Y * R; z += Z * R;
  if (BD.on) { const u = max(0, y - BD.y) / BD.H, k = (.20 + .95 * (1 - u)) * u * BD.H; x -= BD.x * k; z -= BD.z * k; } let ox = l(6), oy = l(7), oz = l(8); n = hyp(ox, oy, oz) || 1; ox /= n; oy /= n; oz /= n; const wd = l(12), g = wd * .77, j = wd * .64;
  w[6] = x; w[7] = y; w[8] = z; w[0] = x - ox * g + l(9) * j; w[1] = y - oy * g + l(10) * j; w[2] = z - oz * g + l(11) * j; w[3] = (x + w[0]) * .5 + ox * wd * .09; w[4] = (y + w[1]) * .5 + oy * wd * .09; w[5] = (z + w[2]) * .5 + oz * wd * .09;
}
function row9(p, q, m, e, s, B) { const r = s < .5 ? .01 : -.01, h = (q[14] - p[14]) * r; at9(p, q, m, e, s + r, W); U9[0] = W[6]; U9[1] = W[7]; U9[2] = W[8]; at9(p, q, m, e, s, W); for (let i = 0; i < 9; i++) B[i < 3 ? i : i < 6 ? i + 1 : i + 2] = W[i]; for (let i = 0; i < 3; i++) B[12 + i] = (U9[i] - W[6 + i]) / h; B[3] = p[14] + (q[14] - p[14]) * s; B[15] = height(B[8], B[10]); }
function swing(p, q, m, e, n, first, free) {
  let A = BL.A, B = BL.B; if (first) { row9(p, q, m, e, 0, A); A[7] = A[11] = 0; }
  for (let j = 1; j <= n; j++) { const s = j / n; row9(p, q, m, e, s, B); BL.u += hyp(B[8] - A[8], B[9] - A[9], B[10] - A[10]) / O.S; B[7] = BL.u; B[11] = (p[15] + (q[15] - p[15]) * s) * min(1, .15 + BL.u * 1.7) * (free ? min(1, .10 + (n - j) * .34) : 1); seg(A, B, BL.c, BL.sd); if (free) loose(A, B, BL.c); const t = A; A = B; B = t; } BL.A = A; BL.B = B;
}
export function blade(a, d, r, on, S, look, pow, side, o = d, bend = null) {
  if (!E) return; const R = r + (.56 + .40 * (pow - 1)) * S, P = BL.P, q0 = Q9[2], h = now - q0[14], x = a.x + d.x * R, y = a.y + d.y * R, z = a.z + d.z * R, far = hyp(x - P[24], y - P[25], z - P[26]); if (h > 1e-4) BL.v = BL.n ? far / h / R : 0;
  /* every cut lights up the ground round him for a moment */
  if (on && !BL.on9) { snuff(); const e = R * .5; fx?.flash(a.x + d.x * e, a.y + d.y * e, a.z + d.z * e, LAMP9[look > 1 ? 1 : 0], (6 + 4 * min(2, look)) * pow * S, .17); } BL.on9 = on;
  /* where the blade is fast the crescent is broad, where it is slow it is thin: so it has a thick middle and two points, whatever the pose */
  const w = S * (.05 + (.62 + .09 * look) * (.74 + .26 * pow) * smooth(5.5, 24 - 4 * (pow - 1), BL.v) * (BL.open ? smooth(0, 1.1, BL.u) : 0));
  if (BL.n && (far > 9 || h < 0)) BL.n = BL.open = BL.k = 0; let q = q0; if (!BL.n || h > 1e-6) { Q9.push(q = Q9.shift()); M9.push(M9.shift()); BL.n = min(3, BL.n + 1); } P[24] = x; P[25] = y; P[26] = z; q[0] = a.x; q[1] = a.y; q[2] = a.z; q[3] = d.x; q[4] = d.y; q[5] = d.z; q[6] = o.x; q[7] = o.y; q[8] = o.z; q[9] = side.x; q[10] = side.y; q[11] = side.z; q[12] = w; q[13] = R; q[14] = now;
  BL.c[0] = min(1, pow - 1); BL.c[1] = BL.c[2] = 0; O.K = STEEL; O.S = S; O.d = .44 + .10 * pow; O.h = 0; O.gold = look > 1 ? 1 : 0; O.n = 2.1 + .5 * (pow - 1); O.pow = 1; if (q === q0) return;
  const [p0, p1] = Q9, [m0, m1, m2] = M9, k0 = BL.k, k1 = q[15] = BL.k = BL.n < 2 ? 0 : k0 + ((on || BL.open && BL.v > 5.5 && BL.u < 14 ? BL.open && BL.u > 1.2 ? smooth(.06, .15, w / S) : 1 : 0) - k0) * min(1, h * 55); if (BL.n < 2 || k0 < .02 && k1 < .02) { BL.open = R9.ok = 0; return; } /* it ends where the blade gets slow, so that it ends in a point */
  if (BD.on = bend ? 1 : 0) { BD.x = bend.v.x; BD.z = bend.v.z; BD.H = bend.H; BD.y = bend.y; }
  if (BL.n > 2 && w < p1[12] * .6) p1[12] = max(w, p1[12] * .22); /* he has stopped: then the piece before runs out into a point */
  const h1 = q[14] - p1[14], h0 = p1[14] - p0[14]; for (let i = 0; i < 6; i++) { const d1 = (q[i] - p1[i]) / h1, d0 = (p1[i] - p0[i]) / h0; m1[i] = BL.n > 2 ? (h1 * d0 + h0 * d1) / (h0 + h1) : d1; m2[i] = 2 * d1 - m1[i]; if (BL.n > 2 && R9.ok === 2) m0[i] = 2 * d0 - m1[i]; } /* a swing that has just begun has no earlier place: its first piece takes the plainest bend that fits */
  if (R9.ok && BL.open && BL.n > 2 && si === R9.i1) { si = R9.i0; BL.u = R9.u; BL.A.set(R9.A); swing(p0, p1, m0, m1, R9.n, R9.ok === 2, 0); }
  const first = !BL.open; if (first) { BL.open = 1; BL.u = 0; BL.sd = Math.random(); } R9.ok = first ? 2 : 1; R9.i0 = si; R9.u = BL.u; R9.A.set(BL.A); { const c = max(-1, min(1, p1[3] * q[3] + p1[4] * q[4] + p1[5] * q[5])); R9.n = min(22, max(1, ceil((Math.acos(c) * R + hyp(q[0] - p1[0], q[1] - p1[1], q[2] - p1[2])) / (.15 * S)))); } swing(p1, q, m1, m2, R9.n, first, 1); R9.i1 = si;
}
/* a crescent whose way is known beforehand, for his film: at(p, W) gives its inner end, its middle and its tip for p 0 to 1. So it is round at every frame rate and in slow motion, and pointed at both ends. p0 to p1: what has come since the last picture */
const AR = { A: new Float32Array(16), B: new Float32Array(16), t: 0, u: 0, sd: 0 };
export function arc(at, p0, p1, S, look, pow) {
  if (!E || p0 && p1 <= p0) return; const h = p0 ? min(.1, now - AR.t) : 0, n = max(1, ceil((p1 - p0) * 42)), g = look > 1 ? 1 : 0; AR.t = now; BL.c[0] = min(1, pow - 1); BL.c[1] = BL.c[2] = 0; O.K = STEEL; O.S = S; O.d = .44 + .10 * pow; O.h = 0; O.gold = g; O.n = 2.1 + .5 * (pow - 1);
  if (!p0) { AR.u = 0; AR.sd = Math.random(); at(.3, W); fx?.flash(W[0], W[1], W[2], LAMP9[g], (6 + 4 * min(2, look)) * pow * S, .17); BL.on9 = 1; }
  for (let j = p0 ? 1 : 0; j <= n; j++) {
    const p = p0 + (p1 - p0) * j / n, A = AR.A, B = AR.B; at(p + .004, W); const x = W[6], y = W[7], z = W[8]; at(p, W); for (let i = 0; i < 9; i++) B[i < 3 ? i : i < 6 ? i + 1 : i + 2] = W[i]; B[12] = (x - W[6]) / .0006; B[13] = (y - W[7]) / .0006; B[14] = (z - W[8]) / .0006;
    if (j) AR.u += hyp(B[8] - A[8], B[9] - A[9], B[10] - A[10]) / S; B[3] = now - h * (1 - j / n); B[7] = AR.u; B[11] = min(1, .15 + AR.u * 1.7); B[15] = height(B[8], B[10]); if (j) { seg(A, B, BL.c, AR.sd); loose(A, B, BL.c); } AR.A = B; AR.B = A;
  }
}
/* the tail strikes an animal: some of its matter flies off, along the way of the tail */
export function struck(b, me) {
  if (!E || !TL.on) return; const S = me.size, x = b.x - me.pos.x, z = b.z - me.pos.z, l = hyp(x, z) || 1, r = max(.3 * l, l - b.K.r * .75), X = me.pos.x + x / l * r, Z = me.pos.z + z / l * r, gy = height(X, Z), Y = max(gy, me.pos.y - .2) + .30 * S, a = TL.A, q = hyp(a[12], a[14]) || 1, v = 2.4 * Math.sqrt(S), Q = LOOK[TL.K], K = TL.sea ? DROP : Q.p;
  for (let i = 0; i < 9; i++) piece(K, X, Y + rnd(-.12, .2) * S, Z, (a[12] / q * rnd(.3, 1.5) + x / l * rnd(-.4, .9) + rnd(-.5, .5)) * v, rnd(.3, 1.5) * v * .8, (a[14] / q * rnd(.3, 1.5) + z / l * rnd(-.4, .9) + rnd(-.5, .5)) * v, Q.s * (.5 + .5 * S) * rnd(.7, 1.5), Q.l * rnd(.5, 1), Q.g, Q.c || TL.c, gy);
}
/* the blade strikes: sparks of steel along its way, a few in the colour of its light */
export function sparks(p, n, c) {
  if (!E) return; const a = BL.A, q = hyp(a[12], a[13], a[14]) || 1, gy = height(p.x, p.z); for (let i = 0; i < n; i++) { const v = rnd(2, 8.5), s = i % 3 ? 1 : 0, k = s ? 1 : 1.3; HOT[0] = s ? 1.7 : c[0] * k; HOT[1] = s ? 1.15 : c[1] * k; HOT[2] = s ? .52 : c[2] * k; piece(STAR, p.x, p.y, p.z, (a[12] / q * .8 + rnd(-.8, .8)) * v, (a[13] / q * .5 + rnd(-.1, .9)) * v * .8, (a[14] / q * .8 + rnd(-.8, .8)) * v, rnd(.013, .024), rnd(.18, .42), 9, HOT, gy); }
}
const HOT = [1, 1, 1], SA = new Float32Array(16), SB = new Float32Array(16);
/* a crack in the ground that glows and cools for two seconds, from x,z along yaw. th: how thick, wd: how far it wanders. It runs outwards in about a tenth of a second */
function crack(x, z, yaw, len, th, wd, g, dl) {
  const s = Math.sin(yaw), k = Math.cos(yaw), n = min(30, max(3, ceil(len / .5))); let A = SA, B = SB; O.K = SCRATCH; O.S = wd; O.d = 2; O.h = th; O.gold = g; const sd = Math.random();
  for (let i = 0; i <= n; i++) { const e = i / n, d = e * len; for (let j = 0; j < 3; j++) { const f = (j - 1) * wd * .5, o = j * 4; B[o] = x + s * d + k * f; B[o + 2] = z + k * d - s * f; B[o + 1] = height(B[o], B[o + 2]) + .06; } B[3] = now + dl + e * .012 * len; B[7] = d; B[11] = smooth(0, .05, e) * smooth(1, .50, e); B[12] = s; B[13] = 0; B[14] = k; B[15] = B[5]; if (i) seg(A, B, WHITE, sd); const t = A; A = B; B = t; }
}
/* a tongue of flame that stands at x,z and leans to yaw. h: how high, dl: seconds until it comes, y: where it starts, if not on the ground, l: its seconds */
function tongue(x, z, yaw, lean, h, g, dl, y = height(x, z) - .05, l = rnd(.46, .74)) {
  const s = Math.sin(yaw) * Math.sin(lean), k = Math.cos(yaw) * Math.sin(lean), u = Math.cos(lean), b = rnd(-.16, .22) * h, A = SA, B = SB; A[0] = x; A[1] = y; A[2] = z; A[3] = now + dl; A[4] = x + s * h * .5; A[5] = A[1] + u * h * .5 + .07 * h; A[6] = z + k * h * .5; A[7] = 0; A[8] = x + s * h + Math.sin(yaw) * b; A[9] = A[1] + u * h; A[10] = z + k * h + Math.cos(yaw) * b; A[11] = 1; A[12] = s; A[13] = u; A[14] = k; A[15] = A[1]; B.set(A); B[7] = 1;
  O.K = TONGUE; O.S = h; O.h = h * rnd(.34, .50); O.d = l; O.gold = g; seg(A, B, WHITE, Math.random());
}
const SMOKE9 = [.115, .105, .10];
/* a great blow lands: a crown of torn flames and splinters round the place, low smoke, cracks that cool. R: how far the crown reaches. len: with a line of light in the ground that runs so far along yaw */
export function crash(x, z, yaw, R, look, len = 0) {
  if (!E) return; const g = look > 1 ? 1 : 0, gy = height(x, z), S = Math.sqrt(R); fx?.flash(x, gy + 1.1, z, g ? [1, .60, .24] : [.35, .95, 1], 100, .42);
  for (let i = 0, a0 = rnd(6.28); i < 11; i++) { const a = a0 + (i + rnd(-.32, .32)) / 11 * 6.2832, o = R * rnd(.10, .34); tongue(x + Math.sin(a) * o, z + Math.cos(a) * o, a, i % 3 ? rnd(.42, .98) : rnd(.05, .35), R * (i % 3 ? rnd(.62, 1.02) : rnd(.95, 1.35)), g, rnd(0, .035)); }
  for (let i = 0; i < 13; i++) split(x, z, gy, rnd(6.28), S, g, 0);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(1); piece(HAZE, x + Math.sin(a) * R * .4, gy + .20 * R, z + Math.cos(a) * R * .4, Math.sin(a) * 1.5, .30, Math.cos(a) * 1.5, R * rnd(.42, .62), rnd(.95, 1.35), -.12, SMOKE9, gy, .05); }
  if (!len) { for (let i = 0, a0 = rnd(6.28); i < 5; i++) crack(x, z, a0 + i * 1.257 + rnd(-.35, .35), R * rnd(.95, 1.75), .030, .42, g, 0); return; }
  const s = Math.sin(yaw), k = Math.cos(yaw); crack(x - s * .5, z - k * .5, yaw, len, .042, 1.15, g, 0);
  for (let i = 0; i < 5; i++) { const d = len * (.10 + .155 * i) + rnd(-.3, .3), q = i % 2 ? 1 : -1; crack(x + s * d - k * q * .22, z + k * d + s * q * .22, yaw + q * rnd(.45, .95), rnd(1.1, 2.3) * (1 - .10 * i), .024, .42, g, d * .012); }
  for (let i = 0; i < 12; i++) { const d = len * (.08 + .050 * i) + rnd(-.25, .25), o = rnd(-.30, .30), X = x + s * d + k * o, Z = z + k * d - s * o; tongue(X, Z, yaw + rnd(-1.3, 1.3), rnd(.10, .75), R * rnd(.40, .78) * (1 - .05 * i), g, d * .013); if (i % 2) split(X, Z, height(X, Z), yaw + rnd(-1.4, 1.4), S, g, d * .013); }
}
const split = (x, z, gy, a, S, g, dl) => { const v = rnd(2.2, 6.2) * S; WHITE[0] = g; piece(SPLIT, x, gy + .10, z, Math.sin(a) * v, rnd(2.4, 6.4) * S, Math.cos(a) * v, rnd(.045, .10) * S, rnd(.38, .80), 9.5, WHITE, gy, dl); };
/* he gathers his strength: small flames lick up along the blade, one now and then at first, many at the end. a, d: grip and direction, r0 to r1: the steel, u: 0 to 1 */
let ga = 0;
export function gather(a, d, r0, r1, u, S, look, dt) {
  if (!E || u < .06) return; ga = min(4, ga + dt * (6 + 38 * u * u) * (.6 + (r1 - r0) / S * .7)); for (; ga >= 1; ga--) { const e = r0 + (r1 - r0) * rnd(.02, .92), h = S * (.15 + .38 * u) * rnd(.65, 1.25), o = rnd(-.035, .035) * S; tongue(a.x + d.x * e + o, a.z + d.z * e - o, rnd(6.28), rnd(.08, .50), h, look > 1 ? 1 : 0, 0, a.y + d.y * e - h * .15, rnd(.24, .36)); LICK[li9 = (li9 + 1) % 24] = si; }
}
/* the cut takes the flames with it: none stays in the air where the blade was */
const LICK = new Int16Array(24).fill(-1); let li9 = 0;
function snuff() { for (let i = 0; i < 24; i++) { const o = LICK[i] * SF; LICK[i] = -1; if (o >= 0 && (sb[o + 35] | 0) === TONGUE && now - sb[o + 3] < .4) { sb[o + 36] = min(sb[o + 36], max(.02, now - sb[o + 3] + .035)); sNew = 1; } } }
/* an edge that jumped to another body starts anew */
export const lift = () => { BL.n = BL.open = BL.k = BL.v = R9.ok = 0; };
