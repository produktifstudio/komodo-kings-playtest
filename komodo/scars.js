// The ground remembers. Every footprint, crack, crater, burn and drop of blood is one line in a list on the graphics card, and two pictures
// are drawn from that list: a sharp one that travels with you (NEAR) and one of the whole island (FAR). Both are cut into 8 x 8 tiles. A tile is drawn
// again when something new lies on it, when it comes into view, and now and then so that old marks can fade. The land and the lawn read them (island.js).
// Picture 0 is colour that covers the ground (r g b, how much). Picture 1: height in metres, gloss, how flat the grass lies, how much bare earth.
import { PHONE, MARKS, MARKS_LOW } from './phone.js';
import * as T from 'three';
import { U } from './engine.js'; import { coals } from './shots.js';
import { SIZE, LAND, CUT, clamp, mix, smooth, rnd, height, wet, soil, hot as lava } from './island.js';
const { sin, cos, abs, max, min, floor, hypot: hyp, ceil, atan2 } = Math, ON = 8, ROOM = [3584, 1280, 1024, 768], FROM = [0, 3584, 4864, 5888], ALL = 6656, ages = new Float32Array(ALL);
export const K = { foot: 0, crack: 1, crater: 2, burn: 3, claw: 4, wet: 5, frost: 6, venom: 7, flat: 8, fan: 9, blood: 10, smear: 11, drag: 12, bfoot: 13 }, SHAPE = { lizard: 0, paw: 1, hoof: 2, bird: 3, rex: 4, boot: 5, ape: 6 };
/* the list has four parts, so that a long walk does not push out the blood: feet, tail lines, blood and other small things, large marks. Each part starts again at its
   beginning when it is full. What will be written over next fades early, so nothing ever vanishes at once */
const EXT = [1.25, 1.1, 1.35, 1.3, 1.1, 1.3, 1.25, 1.32, 1.15, 1, 1.25, 1.2, 1, 1.1];
/* one mark: where, half width and length, turn, kind, strength, a number of its own, when, how long, height in metres, and one more number the kind knows */
const VERT = `precision highp float;in vec3 position;in vec4 a,b,c;uniform vec4 R;uniform float now,far;out vec2 p,w;out vec4 k;out vec3 h;flat out int kind;
void main(){float age=now-c.x,f=1.-smoothstep(.65,1.,age/c.y);kind=int(b.y+.5);
if(f<=0.||age<0.||c.y<=0.||far>.5&&max(a.z,a.w)<(kind==9||kind==10?.16:kind==0||kind==13||kind==12?.8:.3)){gl_Position=vec4(2.,2.,2.,1.);return;}
float s=sin(b.x),g=cos(b.x);p=position.xy*EXT(kind);vec2 l=p*a.zw;w=a.xy+vec2(g*l.x+s*l.y,-s*l.x+g*l.y);k=vec4(b.z*f,b.w,age,c.w);h=vec3(c.z*f,a.zw);gl_Position=vec4((w-R.xy)/R.zw*2.-1.,0.,1.);}`.replace('EXT(kind)', `float[14](${EXT.map(v => v.toFixed(2)).join(',')})[kind]`);
const FRAG = `precision highp float;in vec2 p,w;in vec4 k;in vec3 h;flat in int kind;uniform float far,snow;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
float h1(float n){return fract(sin(n)*43758.5453);}vec2 h2(vec2 q){return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453);}
float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+1.).x,f.x),f.y);}
float fb(vec2 v){return ns(v)*.55+ns(v*2.3+7.)*.28+ns(v*5.1+3.)*.17;}
float cap(vec2 q,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a,e=q-a;float t=clamp(dot(e,d)/dot(d,d),0.,1.);return length(e-d*t)-mix(r0,r1,t);}
float ell(vec2 q,vec2 r){float l=length(q/r);return (l-1.)*min(r.x,r.y);}
float su(float a,float b,float m){float t=clamp(.5+.5*(b-a)/m,0.,1.);return mix(b,a,t)-m*t*(1.-t);}
/* how far a point is outside a foot. The foot points up and is one long either way */
float foot(vec2 q,int s){float d=9.;
 if(s==0){d=su(ell(q-vec2(0.,-.26),vec2(.54,.46)),ell(q-vec2(-.05,-.58),vec2(.40,.36)),.14);for(int i=0;i<5;i++){float t=float(i)-2.,an=t*.33+.04,l=.90-.045*t*t-(i==4?.08:0.);vec2 v=vec2(sin(an),cos(an)),o=vec2(t*.20,-.18);d=su(d,cap(q,o,o+v*l*.70,.165,.105),.11);d=min(d,cap(q,o+v*l*.92,o+v*l*1.22,.038,.004));}}
 else if(s==1){d=su(ell(q-vec2(0.,-.34),vec2(.46,.40)),ell(q-vec2(0.,-.62),vec2(.56,.24)),.2);for(int i=0;i<4;i++){float t=float(i)-1.5;d=min(d,ell(q-vec2(t*.40,.52-.17*t*t),vec2(.185,.29)));}}
 else if(s==2){q.x=abs(q.x);vec2 v=q-vec2(.30+.05*q.y,-.05);float r=.27*sqrt(max(0.,1.-pow(max(v.y,0.)/.92,1.6)))*(v.y<0.?sqrt(max(0.,1.-pow(-v.y/.82,3.))):1.);d=max(abs(v.x)-r,max(v.y-.92,-v.y-.82));}
 else if(s==3){d=min(cap(q,vec2(0.,-.45),vec2(0.,.98),.10,.035),cap(q,vec2(0.,-.45),vec2(0.,-.95),.08,.03));q.x=abs(q.x);d=min(d,cap(q,vec2(0.,-.42),vec2(.62,.48),.09,.03));}
 else if(s==4){d=su(cap(q,vec2(0.,-.55),vec2(0.,.62),.27,.17),ell(q-vec2(0.,-.62),vec2(.30,.30)),.1);d=min(d,cap(q,vec2(0.,.72),vec2(0.,.99),.10,.015));q.x=abs(q.x);d=su(d,cap(q,vec2(.10,-.42),vec2(.60,.28),.22,.14),.10);d=min(d,cap(q,vec2(.68,.36),vec2(.82,.54),.09,.015));}
 else if(s==5){d=min(cap(q,vec2(.02,.10),vec2(.05,.68),.36,.32),cap(q,vec2(0.,-.66),vec2(0.,-.62),.29,.30));d=max(d,-(abs(fract(q.y*5.)-.5)-.10)*.12);}
 else{d=su(cap(q,vec2(0.,-.62),vec2(.06,.22),.34,.42),cap(q,vec2(-.2,-.2),vec2(-.86,.18),.17,.14),.14);for(int i=0;i<4;i++){float t=float(i);d=min(d,ell(q-vec2(-.24+t*.23,.78-.055*t*t),vec2(.115,.17)));}}
 return d;}
void main(){float s=k.x,sd=k.y,age=k.z,H=0.,gl=0.,fl=0.,dg=0.,A=0.;vec3 C=vec3(0.);float r=length(p),an=atan(p.x,p.y);
if(r>1.5||max(abs(p.x),abs(p.y))>1.36)discard;
if(kind==0||kind==13){int sh=int(k.w);vec2 q=p*vec2(sd<.5?-1.:1.,1.);if(sh==0)q.x*=.92;q*=1.04;float d=foot(q,sh),n=ns(w/h.y*3.)*.09-.045;d+=n;float in1=smoothstep(.05,-.07,d);
 if(kind==0){H=-in1*h.x*(.75+.25*smoothstep(0.,-.22,d))+h.x*.24*exp(-pow(abs(d-.13)/.10,2.))*(.2+1.5*ns(w/h.y*2.6+5.));fl=in1*.55*min(s*3.,1.);A=in1*mix(.30,.34,snow)*s;C=mix(vec3(.035,.026,.02),vec3(.36,.46,.66),snow);}
 else{float g=smoothstep(.02,-.05,d)*smoothstep(.18,.5,ns(w/h.y*5.+sd*9.)+s*.45);float dry=smoothstep(3.,14.,age);A=g*min(s*1.2,.92);C=mix(vec3(.15,.006,.004),vec3(.065,.010,.007),dry);gl=A*mix(.75,.1,dry);}}
else if(kind==1){vec2 u=w/h.y,wb=vec2(fb(u*2.6+sd*9.),fb(u*2.6+sd*9.+31.))-.5;float n=6.+floor(sd*3.),at=(1.-smoothstep(.0,.5,r))*.5+.5;vec2 pp=p+wb*.30*min(r*2.,1.)+(vec2(ns(u*6.+sd*5.),ns(u*6.+sd*5.+17.))-.5)*.05+(vec2(ns(u*15.+sd*3.),ns(u*15.+sd*3.+7.))-.5)*.024;float rr=max(length(pp),.07),aa=(atan(pp.x,pp.y)/6.28318+.5)*n,lr=log2(rr)*.95+sd*7.+(ns(normalize(pp+1e-4)*1.9+sd*11.)-.5)*1.5,reach=.62+.5*ns(vec2(aa*1.1,sd*40.));
 vec2 v=vec2(aa,lr),i=floor(v),f=fract(v),m0=vec2(0.),id=vec2(0.),id2=vec2(0.),nb=vec2(1.,0.);float d1=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),c=i+g;c.x=mod(c.x,n);vec2 o=g+.08+.84*h2(c+sd*17.)-f;float d=dot(o,o);if(d<d1){d1=d;m0=o;id=c;}}
 vec2 jx=dFdx(v),jy=dFdy(v);jx.x-=n*floor(jx.x/n+.5);jy.x-=n*floor(jy.x/n+.5);float e=9.,e2=9.,e5=9.,ek=0.;vec2 n2=nb;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=vec2(float(x),float(y)),c=i+g;c.x=mod(c.x,n);vec2 o=g+.08+.84*h2(c+sd*17.)-f,q=o-m0;if(dot(q,q)<1e-4)continue;float t=dot(.5*(m0+o),normalize(q));vec2 nn=normalize(q);if(t<e2){e2=t;n2=nn;}if(abs(nn.y)>.46&&h1(dot(id+c,vec2(3.7,9.1))+sd*5.)<.90){e5=min(e5,t);t+=.35;}if(t<e){e=t;nb=nn;ek=h1(dot(id+c,vec2(5.3,2.7))+sd*3.);}}
 e*=length(dFdx(p))/max(length(vec2(dot(nb,jx),dot(nb,jy))),1e-4);e2*=length(dFdx(p))/max(length(vec2(dot(n2,jx),dot(n2,jy))),1e-4);/* the true way to the crack, however much the pattern is bent here. e2: to the next edge of the plate, with a crack in it or without */float o1=smoothstep(reach,.12,r),wd=mix(.0030,.0195,o1*o1)*(.45+.85*ek)*(.6+.8*ns(u*7.+3.))*(.45+.55*smoothstep(.0,.32,r))*smoothstep(.0,.22,e5)/* e5: to the next edge without a crack, there it ends in a point */,tx=max((fwidth(p.x)+fwidth(p.y))*.42,.001),w1=max(wd,tx*1.25),en=smoothstep(reach,reach-.12,r)*smoothstep(.02,.24,r+(ns(u*7.+sd*3.)-.5)*.16)*min(1.,.2+wd/(tx*1.2))*smoothstep(.0,.07,e5)*(1.-k.w)/* k.w 1: a second blow on the same spot crushes the earth again, but it does not lay a second net over the first */,cr=smoothstep(w1*1.05,w1*.40,e)*en,cs=smoothstep(w1*1.15+tx*.5,0.,e)*en*smoothstep(.004,.015,wd);/* a thin one has no wall that catches light, or it looks like a rope. tx: one point of the picture of the marks. A line that is thinner gets weaker, not broken into teeth */float tl=(h2(id+sd).y-.5)*2.;
 H=-cs*cs*h.x*.36+h.x*.42*smoothstep(.62,.1,r)*smoothstep(.04,.25,r)*smoothstep(0.,tx*4.,e2)*(tl*.6+dot(m0,h2(id+9.)-.5)*1.5)*(1.-cs)*(1.-k.w)-h.x*.30*smoothstep(.42,.0,r)+h.x*.36*(ns(w*18.+sd*9.)*.55*ns(w*5.+sd*3.)*2.+ns(w*7.+sd*4.)-.95)*smoothstep(.34,.10,r+(ns(u*5.+sd)-.5)*.2);A=cr*.91*s;C=vec3(.011,.008,.006);dg=max(cr*.8,smoothstep(.55,.10,r+(fb(w*1.7)-.5)*.6)*.8)*s;fl=max(max(dg,cr),smoothstep(1.,.55,r+(fb(w*1.7)-.5)*.5)*s);}
else if(kind==2){float n=fb(vec2(cos(an),sin(an))*1.6+sd*20.)-.5,ou=smoothstep(.25,.95,r),R=r*(1.+n*.55*ou)+(fb(w*3.4/h.y+sd)-.5)*.20*ou,b=min(R/.70,1.),cl=fb(w*9./h.y+sd);float ray=pow(ns(vec2(an*5.+sd*9.,r*2.3)),2.)*2.;
 H=-h.x*(1.-b*b)*(1.-.35*b*b)+h.x*.40*exp(-pow(abs(R-.80)/mix(.13,.24,step(.8,R)),2.))*(.55+.9*cl)+h.x*.16*(cl-.5)*smoothstep(1.2,.75,R)*smoothstep(.1,.5,R);
 dg=max(smoothstep(.98,.70,R),smoothstep(1.30,.80,r)*smoothstep(.60,1.1,ray+.45*smoothstep(1.2,.8,r)))*s;fl=max(dg,smoothstep(1.3,1.,r));float ri=exp(-pow(abs(R-.84)/.15,2.))*smoothstep(.42,.75,cl);A=max(smoothstep(.55,.0,R)*.18,ri*.42)*s;C=mix(vec3(.05,.036,.026),vec3(.20,.145,.095),ri)*mix(1.,1.6,snow);}
else if(kind==3){float big=max(h.y,.6),n=fb(w*2.6/big+sd*13.),ray=pow(ns(vec2(an*4.4+sd*31.,r*.9+sd*7.)),2.2)*1.9,R=r+(n-.5)*.62,q9=fb(w*7.+sd*5.);
 float ash=smoothstep(.62,.30,R),ring=smoothstep(.34,.56,R)*smoothstep(.98,.66,R)*(.45+.75*smoothstep(.30,.62,fb(vec2(cos(an),sin(an))*2.3+sd*17.))),out1=smoothstep(1.28,.62,r)*smoothstep(.42,.95,ray)*smoothstep(.45,.7,r);
 vec2 g9=w*6.+1.7*vec2(n,q9),i9=floor(g9),o9=h2(i9+sd);float st=smoothstep(.15,.07,length(fract(g9)-.2-.6*o9.yx))*step(.80,o9.x)*smoothstep(.45,.6,R)*smoothstep(1.0,.8,R);
 C=mix(vec3(.112,.084,.062),vec3(.285,.226,.165)*(.72+.56*q9),ash*smoothstep(.22,.55,q9+.30*ash));C=mix(C,vec3(.104,.087,.074),max(ring*.92,st*.9)*(1.-ash*.8));A=max(max(ash*.90,min(ring,1.)*.88),max(out1*.70,st*.8))*s;fl=max(smoothstep(1.02,.74,R),out1*.5)*s;H=-h.x*ash*(.5+n)+h.x*1.9*st;
 if(k.w>.5){C=mix(vec3(.030,.024,.021),vec3(.062,.050,.042),smoothstep(.40,.75,q9));A=smoothstep(1.12,.62,R+(q9-.5)*.35)*(.60+.25*q9)*s;H=0.;}}
else if(kind==4){float m=0.,rim=0.;for(int i=0;i<4;i++){float t=float(i)-1.5,x=t*.46+.10*sin(p.y*1.7+sd*6.)+.05*(ns(vec2(p.y*4.,t+sd*9.))-.5),l=.96-.10*t*t+.06*h1(sd*9.+t),y=p.y+.05*t,tp=smoothstep(l,l*.35,abs(y))*(.65+.35*smoothstep(-1.,.6,y)),dd=abs(p.x-x),W=.068*tp+.003;m=max(m,smoothstep(W,W*.25,dd)*step(.02,tp));rim=max(rim,exp(-pow(abs(dd-W*1.7)/.040,2.))*tp);}
 H=-h.x*m*.7+h.x*.22*rim*(1.-m);dg=m*s;fl=max(m,rim*.6)*s;A=m*.35*s;C=vec3(.022,.016,.012);}
else if(kind==5){float m=smoothstep(1.,.6,r+(fb(w*2.6+sd*9.)-.5)*.7);A=m*.42*s;C=vec3(.028,.020,.014);gl=m*.50*s;}
else if(kind==6){float n=fb(w*2.4+sd*9.),R=r+(n-.5)*.6;vec2 v=w*7.5+n*2.5,i=floor(v),f=fract(v);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=g+h2(i+g)-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}float ed=smoothstep(.22,.0,sqrt(d2)-sqrt(d1))*.5+.5*ns(w*23.),star=pow(abs(cos(an*3.+sd*6.+n*2.)),7.)*smoothstep(1.1,.45,r);
 float m=max(smoothstep(.92,.45,R),star*.7);A=m*(.16+.34*ed+.46*smoothstep(.30,.72,fb(w*3.1+sd*4.)))*mix(1.,.55,smoothstep(.3,1.,R))*s;C=mix(vec3(.50,.68,.86),vec3(.86,.94,1.),ed);gl=m*.30*s;fl=m*.55*s;H=h.x*m*ed*.5;}
else if(kind==7){float n=fb(w*2.1+sd*11.),R=r+(n-.5)*.75,m=smoothstep(1.,.50,R),e=smoothstep(1.,.80,R)*smoothstep(.52,.74,R),b=0.;for(int i=0;i<2;i++){vec2 g=w*(i==0?4.3:8.1)+sd*float(7+i*5),o=h2(floor(g)),q=fract(g)-.5-(o-.5)*.45;float l=length(q)/(.10+.16*o.y);b=max(b,step(i==0?.80:.74,o.x)*smoothstep(1.15,.85,l)*(.45+.55*smoothstep(.45,.95,l)));}b*=smoothstep(.50,.80,m)*smoothstep(.52,.70,ns(w*1.1+sd*3.));C=mix(vec3(.034,.064,.009),vec3(.105,.185,.018),max(e*.75,b*.6));A=(m*.70+b*.12)*s;gl=(m*.26+e*.16+b*.3)*s;fl=m*.75*s;H=-h.x*(.7*e+.10*b);}
else if(kind==8){float m=smoothstep(1.12,.62,max(abs(p.x),abs(p.y)*1.02)+(ns(w*2.1)-.5)*.35),st=smoothstep(.45,.9,ns(vec2(p.x*h.y*6.,p.y*h.z*.7)+sd*7.));fl=m*s;dg=m*st*.22*s;H=-h.x*m*st*.4;}
else if(kind==9){float dry=smoothstep(6.,26.,age);int n=int(k.w);float sp=fract(k.w)*3.3;float d=9.;for(int i=0;i<16;i++){if(i>=n)break;float f=float(i),u=h1(sd*91.+f*7.3),v=h1(sd*57.+f*3.1),z=h1(sd*33.+f*5.7),l=.08+.86*pow(u,.8),t=(v-.5)*2.*sp*(.35+.65*(1.-u*.5));vec2 dr=vec2(sin(t),cos(t)),o=dr*l*2.;vec2 q=p-(o-vec2(0.,1.));float al=dot(q,dr),ac=dot(q,vec2(dr.y,-dr.x)),R=min(mix(.046,.020,u)*(.36+1.3*z*z*z)*min(h.x/.004,1.5)/h.y,.30),el=mix(1.05,2.3,u)*step(sp,2.)+1.05*step(2.,sp);al*=al<0.?.55:1.;d=min(d,length(vec2(al/el,ac))/R-1.);}
 float m=smoothstep(.16,-.22,d+(ns(w*60.)-.5)*.30+(ns(w*21.+sd*9.)-.5)*.5);C=mix(mix(vec3(.30,.013,.007),vec3(.080,.004,.003),smoothstep(.02,-.42,d)),mix(vec3(.058,.013,.008),vec3(.026,.008,.006),smoothstep(.02,-.42,d)),dry);A=m*mix(.66,.95,smoothstep(.10,-.30,d))*s;gl=m*mix(.9,.08,dry)*s;H=h.x*m*(1.-dry*.8);}
else if(kind==10){float gw=mix(1.,smoothstep(0.,1.,pow(clamp(age/2.6,0.,1.),.55)),k.w),n=fb(p/max(r,.001)*1.15+sd*23.)*.62+fb(mat2(.8,.6,-.6,.8)*w*(2.6/max(h.y,.25))+sd*13.)*.38,R=(r+(n-.5)*.80*smoothstep(0.,.5,r))/max(gw,.02),dry=smoothstep(10.,55.,age);float m=smoothstep(.86,.80,R),in1=smoothstep(.86,.35,R);float e=smoothstep(.70,.86,R);C=mix(mix(mix(vec3(.125,.005,.003),vec3(.062,.003,.002),in1),vec3(.24,.012,.007),smoothstep(.71,.80,R)),mix(vec3(.034,.010,.006),vec3(.020,.007,.005),e),dry);A=m*mix(.96,.86,dry)*mix(1.,.74,smoothstep(.73,.83,R))*s;gl=m*mix(.48,.10,dry)*s;H=h.x*smoothstep(.88,.66,R)*(1.-dry*.7);fl=m*.5*s;}
else if(kind==11){float dry=smoothstep(5.,24.,age),st=ns(vec2(p.x*9.+sd*7.,p.y*1.3+sd*3.)),m=smoothstep(1.,.55,abs(p.x)*1.05+(ns(vec2(p.y*3.,sd*9.))-.5)*.5)*smoothstep(1.15,.5,abs(p.y));m*=smoothstep(.30,.62,st+.25*(1.-abs(p.x)));C=mix(vec3(.14,.006,.004),vec3(.05,.009,.006),dry);A=m*.85*s;gl=m*mix(.7,.08,dry)*s;}
else{float x=abs(p.x),t=max(0.,1.-abs(p.y)),n=ns(vec2(dot(w,vec2(.7,.7)),dot(w,vec2(-.7,.7)))*9.);H=(-h.x*smoothstep(.72,.10,x)+h.x*.38*exp(-pow(abs(x-.80)/.17,2.))*(.4+.9*n))*t;A=smoothstep(.62,.2,x)*t*.16*s;C=mix(vec3(.035,.026,.02),vec3(.36,.46,.66),snow);fl=smoothstep(.8,.3,x)*t*.35*s;}
o0=vec4(C*A,A);fl=max(fl,.03*A);o1=vec4(H,gl,fl,dg);if(kind==0||kind==12)o1.a=0.;}`;
let G, me, fx, E, mesh, mat, ga, gb, gc, now = 0, lost = 0, lv = [], blood = true, hot = [];
const head = [0, 0, 0, 0], dirty = [0, 1, 2, 3].map(() => [1e9, -1, 1e9, -1]), touch = (i, l, g = 0) => { const d = dirty[l]; d[g] = min(d[g], i); d[g + 1] = max(d[g + 1], i); }; // new lines, and lines where only the time changed
const N0 = new T.Vector4(), pos9 = new Float32Array(ALL * 4), vp = new T.Vector4();
export const info = () => ({ head: [...head], lost, kinds: ages.reduce((o, v, i) => { if (v > now) { const k = gb.array[i * 4 + 1]; o[k] = (o[k] || 0) + 1; } return o; }, {}), live: ages.reduce((s, v) => s + (v > now ? 1 : 0), 0), near: lv[0]?.px, span: lv[0]?.span, rects: lv.map(l => l.rects), bytes: lv.reduce((s, l) => s + l.px * l.px * 12 * 1.34, 0) });
export const red = () => blood; export const gore = on => { blood = on; if (on || !mesh) return; pools.length = 0; hot = []; for (let i = 0; i < ALL; i++) { const k = gb.array[i * 4 + 1]; if (ages[i] > now && (k >= 9 && k < 12 || k === 13)) { ages[i] = 0; gc.array[i * 4 + 1] = 0; mark(pos9[i * 4], pos9[i * 4 + 1], pos9[i * 4 + 2]); touch(i, i < FROM[1] ? 0 : i < FROM[2] ? 1 : i < FROM[3] ? 2 : 3); } } }; // off: what lies there goes too
/* ---- the list ---- */
function add(kind, x, z, rx, rz, yaw, str = 1, life = 1e9, h = 0, p = 0, sd = rnd()) {
  if (!mesh) return; const R = max(rx, rz), l = kind === K.foot ? 0 : kind === K.drag ? 1 : R > .42 && kind !== K.fan && kind !== K.bfoot ? 3 : 2, n = ROOM[l], i = FROM[l] + (head[l] = (head[l] + 1) % n), j = FROM[l] + (head[l] + (n * .45 | 0)) % n, t = gc.array; if (ages[i] > now) { mark(pos9[i * 4], pos9[i * 4 + 1], pos9[i * 4 + 2]); if (now - t[i * 4] < t[i * 4 + 1] * .92) lost++; }
  if (ages[j] > now) { const o = j * 4, L = (now - t[o]) / .65; if (t[o + 1] > L) { t[o + 1] = L; ages[j] = t[o] + L; touch(j, l, 2); } } // from now on it fades, and is gone when its turn comes
  ga.array.set([x, z, rx, rz], i * 4); gb.array.set([yaw, kind, str, sd], i * 4); gc.array.set([now, life, h, p], i * 4); ages[i] = now + life; const e = R * EXT[kind] * (rx > rz * .7 && rz > rx * .7 ? 1.2 : 1.05); pos9.set([x, z, e, 0], i * 4); touch(i, l); mark(x, z, e); return i;
}
const mark = (x, z, e) => { for (const l of lv) { const q = l.span / ON; for (let i = floor((x - e) / q); i <= floor((x + e) / q); i++) for (let j = floor((z - e) / q); j <= floor((z + e) / q); j++) if (i >= l.i0 && i < l.i0 + ON && j >= l.j0 && j < l.j0 + ON) l.t[(j & 7) * 8 + (i & 7)] = l.new = 1; } };
/* ---- the two pictures ---- */
function level(px, span, far) {
  const rt = new T.WebGLRenderTarget(px, px, { count: 2, depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, anisotropy: PHONE ? 1 : far ? 2 : 4 }); rt.textures[1].type = T.HalfFloatType; const l = { rt, px, span, far, t: new Uint8Array(64).fill(1), at: new Float32Array(64), i0: -4, j0: -4, rr: 0, mip: 0, new: 1, rects: 0 }; return l;
}
const want = () => E.high ? MARKS : MARKS_LOW;
function size9() { const [a, b] = want(); if (lv[0]?.px === a && lv[1]?.px === b) return; for (const l of lv) l.rt.dispose(); lv = [level(a, 18, 0), level(b, SIZE, 1)]; for (const [i, l] of lv.entries()) { U['s' + i].value = l.rt.textures[0]; U['d' + i].value = l.rt.textures[1]; } }
const spanOf = S => S < .75 ? 18 : S < 1.25 ? 26 : 36; // how much ground the sharp picture shows: more when you are bigger and the camera farther away
function aim(l, cam) { const S = me.size || 1, s = spanOf(S); if (s !== l.span) { l.span = s; l.t.fill(1); l.i0 = 1e9; } const q = s / ON, d = cam.getWorldDirection(V9), k = hyp(d.x, d.z) || 1, f = clamp(.36 * s - 1, 0, 14), x = cam.position.x + d.x / k * f, z = cam.position.z + d.z / k * f, i0 = floor(x / q + .5) - 4, j0 = floor(z / q + .5) - 4; if (i0 !== l.i0 || j0 !== l.j0) { for (let j = j0; j < j0 + ON; j++) for (let i = i0; i < i0 + ON; i++) if (!(i >= l.i0 && i < l.i0 + ON && j >= l.j0 && j < l.j0 + ON)) l.t[(j & 7) * 8 + (i & 7)] = l.new = 1; l.i0 = i0; l.j0 = j0; } N0.set((i0 + 4) * q, (j0 + 4) * q, s, 1); U.sw.value.copy(N0); }
/* old marks fade: now and then a tile is drawn again, only where something lies that is on its way out */
function turn(l) { const q = l.span / ON, k = l.k = ((l.k ?? 0) + 1) & 63, i = l.i0 + ((k & 7) - l.i0 & 7), j = l.j0 + ((k >> 3) - l.j0 & 7), x = (i + .5) * q, z = (j + .5) * q; for (let a = 0; a < ALL; a++) { if (ages[a] <= l.at[k]) continue; const o = a * 4, e = pos9[o + 2] + q * .5; if (gc.array[o + 1] < 1e8 && abs(pos9[o] - x) < e && abs(pos9[o + 1] - z) < e) { l.t[k] = 1; l.at[k] = now; return; } } }
const V9 = new T.Vector3(), cc = new T.Color();
function draw(l) { // redraw every tile that asks for it, neighbours together
  const R = E.R, q = l.span / ON, n = l.px / ON, t = l.t; l.rects = 0; let any = 0; for (let k = 0; k < 64; k++) any |= t[k]; const need = l.new || l.mip > 0 && --l.mip === 0; if (!any && !need) return; const T0 = l.rt.textures; if (need) l.new = l.mip = 0; // the small copies for the distance: at once for something new, now and then while old marks fade
  const rects = []; for (let j = l.j0; j < l.j0 + ON; j++) for (let i = l.i0; i < l.i0 + ON; i++) { if (!t[(j & 7) * 8 + (i & 7)]) continue; let w = 1, h = 1; const ok = (a, b) => a < l.i0 + ON && b < l.j0 + ON && (a & 7) >= (i & 7) && (b & 7) >= (j & 7) && t[(b & 7) * 8 + (a & 7)]; while (ok(i + w, j)) w++; for (let g = 1; g;) { for (let a = 0; a < w; a++) if (!ok(i + a, j + h)) g = 0; if (g) h++; } for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) t[((j + b) & 7) * 8 + ((i + a) & 7)] = 0; rects.push([i, j, w, h]); }
  if (!rects.length) { rects.push([l.i0, l.j0, 0, 0]); } mat.uniforms.now.value = now; mat.uniforms.far.value = l.far; mat.uniforms.snow.value = LAND.b.snow > .4 ? 1 : 0; R.getClearColor(cc); const ca = R.getClearAlpha(); R.setClearColor(0, 0); l.rt.scissorTest = true; if (any && !need && !l.mip) l.mip = 16;
  rects.forEach(([i, j, w, h], c) => { const o = [(i & 7) * n, (j & 7) * n, max(1, w * n), max(1, h * n)], last = need && c === rects.length - 1; for (const x of T0) x.generateMipmaps = last; l.rt.viewport.set(...o); l.rt.scissor.set(...o); R.setRenderTarget(l.rt); if (w) R.clear(true, false, false); mesh.visible = w > 0; mat.uniforms.R.value.set(i * q, j * q, w * q || 1, h * q || 1); R.render(sc9, qc9); });
  l.rects = rects.length; for (const x of T0) x.generateMipmaps = true; R.setClearColor(cc, ca); R.setRenderTarget(null);
}
const sc9 = new T.Scene(), qc9 = new T.Camera(); sc9.matrixWorldAutoUpdate = false;
function paint() { // called by the engine just before it draws the island
  size9(); const cam = E.cam, sh = E.R.shadowMap.autoUpdate; if (dirty.some(d => d[1] >= 0 || d[3] >= 0)) { for (const g of [ga, gb, gc]) { g.clearUpdateRanges(); let n = 0; for (const [a, b, c, d] of dirty) { if (b >= 0) { n++; g.addUpdateRange(a * 4, (b - a + 1) * 4); } if (g === gc && d >= 0) { n++; g.addUpdateRange(c * 4, (d - c + 1) * 4); } } if (n) g.needsUpdate = true; } for (const d of dirty) { d[0] = d[2] = 1e9; d[1] = d[3] = -1; } }
  const [n, f] = lv; aim(n, cam); f.i0 = f.j0 = -4; n.rr = (n.rr + 1) % 128; if (!(n.rr & 1)) turn(n); f.rr = (f.rr + 1) % 32; if (!f.rr) turn(f); hot = hot.filter(h => { if (n.rr & 1) mark(...h.a); return h.t > now; }); E.R.shadowMap.autoUpdate = false; draw(n); draw(f); E.R.shadowMap.autoUpdate = sh;
}
/* ---- for everyone: G.scar(x, z, r, kind, yaw, strength, life). life: seconds until frost has melted, or until grass that was only pressed down stands again. -1 for the black ground under melt: no ashes, no glimmering coals, one runs into the next ---- */
const nets = []; // the nets of cracks that lie there. A blow that lands on one crushes the earth there, and that is all
const twice = []; // one blow, one mark: two powers that mark the same spot at the same moment do not paint over each other
export function scar(x, z, r, kind, yaw = 0, str = 1, life = 0) {
  if (kind === 'burn' || kind === 'venom' || kind === 'frost') { while (twice.length && now - twice[0].t > .3) twice.shift(); const o = twice.find(o => o.k === kind && hyp(o.x - x, o.z - z) < max(o.r, r) * .5); if (o && r <= o.r * 1.35) return; twice.push({ k: kind, x, z, r, t: now }); }
  const k = K[kind]; if (k === undefined || !(r > 0) || !mesh) return; const w = wet(x, z); if (w > .12 + r * .1 || abs(x) > SIZE / 2 || abs(z) > SIZE / 2) return; const s = clamp(str, 0, 1.5), S = min(1, s), [sand, rock, tl] = soil(x, z), long = r >= 2.2 ? 1e9 : 300;
  if (kind === 'foot') { const so = soft(x, z); if (so < .03) return; add(0, x, z, r * .8, r, yaw, S * so, r > .7 ? 600 : 240, min(.16, r * .11) * so * s, 0, rnd() > .5 ? 1 : 0); if (r > .7) cut(x, z, r * .8, 200); return; }
  if (kind === 'crack') { const o = nets.find(o => ages[o.i] > now + 4 && pos9[o.i * 4] === o.x && pos9[o.i * 4 + 1] === o.z && r < o.r * 1.35 && hyp(o.x - x, o.z - z) < .55 * max(o.r, r)), i = add(k, x, z, r, r, yaw || rnd(6.28), S, long, min(.34, .055 * r + .03) * s, o ? 1 : 0); if (!o && i !== undefined) { nets.push({ x: Math.fround(x), z: Math.fround(z), r, i }); if (nets.length > 24) nets.shift(); } cut(x, z, r * .5, 230); }
  if (r >= 1 && (kind === 'crack' || kind === 'crater')) G.debris?.(x, z, r, kind === 'crater', S);
  if (kind === 'crater') { G.smash?.(x, z, r * .95, 0, 0, { only: t => t.k === 'bush' || t.k === 'shrub' || t.k === 'stone' }); add(k, x, z, r, r, yaw, S, 1e9, min(1.3, .25 * r) * s * (1 - .5 * rock)); cut(x, z, r * .95, 255); }
  if (kind === 'burn') { add(k, x, z, r, r, yaw || rnd(6.28), S, long, .015, life < 0 ? 1 : 0); if (r > .4 && life >= 0 && !lava(x, z)) coals(x, z, r); if (S > .45) cut(x, z, r * .8, 255); }
  if (kind === 'claw') add(k, x, z, r * .62, r, yaw, S, long, min(.22, .06 * r + .02) * s * (1 - .5 * rock));
  if (kind === 'wet') add(k, x, z, r, r, yaw, S, 45, 0);
  if (kind === 'frost') { add(k, x, z, r, r, yaw || rnd(6.28), S, life || (LAND.b.snow ? 240 : 90), .02); }
  if (kind === 'venom') { add(k, x, z, r, r, yaw || rnd(6.28), S, 300, .02); }
  if (kind === 'flat') { add(k, x, z, r, r, yaw, S * (1 - rock), life || 300, .035 * (1 - rock)); if (!life) cut(x, z, r * .9, 200 * S); }
  if (kind === 'blood') spill(x, z, r, s);
}
/* how deep a foot goes in here: sand, snow and mud take it, grass a little, rock and water nothing */
export function soft(x, z) { const w = wet(x, z); if (w > .03) return 0; const [sand, rock, , dirt] = soil(x, z), sn = LAND.b.snow * smooth(.6, 1.6, height(x, z)) * (1 - .5 * dirt); return max(sand * (1 + .25 * smooth(-.9, -.1, w)), dirt * .72, sn * .95, .16) * (1 - smooth(.25, .7, rock)); }
/* tall grass that is gone no longer hides anyone. 255 stays for good, less grows back */
function cut(x, z, r, v) { const n = SIZE + 1, a = ceil(x - r + SIZE / 2), b = ceil(z - r + SIZE / 2); for (let j = b; j <= z + r + SIZE / 2; j++) for (let i = a; i <= x + r + SIZE / 2; i++) if (i >= 0 && j >= 0 && i < n && j < n && hyp(i - SIZE / 2 - x, j - SIZE / 2 - z) <= r) CUT[j * n + i] = max(CUT[j * n + i], v); }
/* ---- blood ---- */
export function spill(x, z, r, s = 1, grow = 0) { if (!blood || wet(x, z) > .02) return; const i = add(K.blood, x, z, r, r * rnd(.8, 1), rnd(6.28), min(1, s), 300, .012, grow); if (r >= .35) { pools.push({ x, z, r: r * .85, t: now }); if (pools.length > 40) pools.shift(); } if (grow) hot.push({ a: [x, z, r * 1.3], t: now + 2.8 }); return i; }
/* a piece of a tyre mark: half width, half length */
export const rut = (x, z, w, l, yaw, s = 1) => { if (wet(x, z) < .02) add(K.drag, x, z, w, l, yaw, s, 240, .03 * s); };
export function spray(x, z, yaw, len, n, spread, s = 1, q = 1) { // q: how big the drops are
  if (!blood || wet(x, z) > .02) return; add(K.fan, x + sin(yaw) * len * .5, z + cos(yaw) * len * .5, len * .5, len * .5, yaw, s, 240, .004 * q, min(16, n) + clamp(spread / 3.3, .01, .99)); }
/* ---- feet ---- */
const HOOF = /deer|fawn|cow|buffalo|bull|boar|piglet/, PAW = /dog|tiger|lion/;
const shapeOf = b => b.fs9.sh ??= (n => HOOF.test(n) ? 2 : PAW.test(n) ? 1 : /trex/.test(n) ? 4 : /ape/.test(n) ? 6 : b.fs9.l.length === 4 ? 0 : /man|wizard|mutant|exo/.test(n) ? 5 : 3)(b.kind9 || b.kind || '');
const LONG = [.112, .062, .060, .056, .245, .145, .21], WIDE = [.92, .92, .80, .80, .95, .46, .80];
function prints(b, S, life, who, d = 0) {
  const s = b.fs9; if (!s) return; const sh = shapeOf(b), n = s.l.length, was = s.w9 ?? s.w, down = was < .5 && s.w >= .5; s.w9 = s.w; for (let i = 0; i < n; i++) { const L = s.l[i], land = L.u >= 1 && L.pu < 1 || down && L.pu !== undefined; L.pu = L.u; if (!land || s.w < .3) continue;
    const so = soft(L.x, L.z), hind = sh === 0 && (i === 1 || i === 2) ? 1.08 : 1, r = LONG[sh] * S * hind * (b.foot9 || 1), side = i === 0 || i === 3 ? 1 : 0; if (r < .012) continue; const x = L.x, z = L.z; if (so > .03 && (r > .055 || d < 20) && (r > .075 || so > .2)) add(0, x, z, r * WIDE[sh], r, L.a, min(1, so * (down ? 1.3 : 1)), life, min(.10, .010 + r * .13) * so * (down ? 1.35 : 1), sh, side);
    if (who.gory > 0) { if (wet(x, z) > .03) who.gory = 0; else { who.gory--; if (blood) add(K.bfoot, x, z, r * WIDE[sh], r, L.a, .35 + .11 * who.gory, 200, 0, sh, side); } }
    if (S > 1 && (sh === 0 || sh === 4) && so > .5 && r > .2) G.puff?.(x, z, 1, { size: S * .5, s: .2, v: .4 });
  }
}
/* the line a heavy tail draws between the footprints */
function tail(q, x, z, w, life) { const so = soft(x, z), d = q.x === undefined ? 99 : hyp(x - q.x, z - q.z), st = max(.14, w * 7); if (d > 4 + st * 4) { q.x = x; q.z = z; return; } if (d < st) return; const a = atan2(x - q.x, z - q.z); while (hyp(x - q.x, z - q.z) >= st) { q.x += sin(a) * st; q.z += cos(a) * st; if (so > .25) add(K.drag, q.x, q.z, w, st, a, so, life, min(.05, w * .22) * so); } }
/* a wound: drops fly the way the blow goes, a heavy one throws a fan. Machines do not bleed */
const dry = b => b.K.car || b.role === 'robo' || b.kind9 === 'robo' || b.K.boss, pools = [];
export function bleed(b, d, o = {}) {
  if (!blood || o.dot || dry(b) || b.K.sky && b.air > 2.5) return; const k = d / max(1, b.max), hard = o.big || o.crit || k > .3; if (o.magic && !hard) return; b.bled9 = 1; if ((b.bleedT9 || 0) > now) return; b.bleedT9 = now + .12; const R = b.K.r * b.size, a = o.by === 'other' ? rnd(6.28) : atan2(b.x - me.pos.x, b.z - me.pos.z) + rnd(-.25, .25), w = clamp(.35 + R * 1.3 + k, .3, 2.1), q = clamp(.32 + R * .9, .4, 1.1) * clamp(.62 + .4 * me.size, .75, 1); // small drops for small animals, and next to a small you
  if (R < .13) spray(b.x, b.z, a, .30 + R, 5, .7, 1, q); else if (hard) spray(b.x + sin(a) * R * .3, b.z + cos(a) * R * .3, a, w * 1.5, 12 + rnd(4) | 0, .62, 1, q); else spray(b.x, b.z, a, w, 7 + rnd(4) | 0, .55, 1, q);
}
const pool = b => { const R = b.K.r * b.size, w9 = hyp(b.dvx || 0, b.dvz || 0) > .1 ? atan2(b.dvx, b.dvz) : atan2(b.x - me.pos.x, b.z - me.pos.z); spray(b.x, b.z, w9, .6 + R * 1.5, 9 + rnd(4) | 0, .75, 1, clamp(.45 + R, .5, 1.15)); /* every kill throws drops the way the last blow went */ const r = clamp(.16 + R * .95, .16, 1.5), a = b.yaw + rnd(-.5, .5), x = b.x + sin(a) * R * .4, z = b.z + cos(a) * R * .4; const n = pools.length; if (spill(x, z, r, 1, 1) !== undefined && r < .35 && n < 40) pools.push({ x, z, r: r * .85, t: now }); };
const stepIn = (b, x, z, r) => { if (b.gory > 4) return; for (const p of pools) if (now - p.t > .8 && now - p.t < 40 && hyp(p.x - x, p.z - z) < p.r + r) { b.gory = 7; return; } };
/* a badly hurt animal leaves a trail that you can follow */
const drip = (b, x, z, S) => { if (hyp(x - (b.dx9 ?? 99), z - (b.dz9 ?? 99)) < (b.dn9 || 1)) return; b.dx9 = x; b.dz9 = z; b.dn9 = rnd(.75, 1.2); spray(x + rnd(-.1, .1) * S, z + rnd(-.1, .1) * S, rnd(6.28), .34 + .16 * S, 6 + rnd(5) | 0, 3.1, 1, clamp(.45 + .5 * S, .5, 1.1)); spill(x, z, rnd(.035, .06) + .035 * S, 1); };
const tb = {}, V8 = new T.Vector3();
function tailOf(body, S, life, q) { const b = body.b.t4 || body.b.tail3 || body.b.tail2 || body.b.tail1; if (!b) return; b.getWorldPosition(V8); const y = V8.y - height(V8.x, V8.z); if (y < .30 * S && y > -.4) tail(q, V8.x, V8.z, .042 * S, life); else q.x = undefined; }
export function clear() { G?.unbreak?.(); ages.fill(0); if (mesh) { gc.array.fill(0); ROOM.forEach((n, l) => { touch(FROM[l], l); touch(FROM[l] + n - 1, l); }); } head.fill(0); lost = 0; hot = []; twice.length = pools.length = 0; CUT.fill(0); for (const l of lv) { l.t.fill(1); } tb.x = undefined; }
export function init(g) {
  G = g; me = g.me; fx = g.fx; E = g.E; const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); const at = n => { const b = new T.InstancedBufferAttribute(new Float32Array(ALL * 4), 4); b.setUsage(T.DynamicDrawUsage); q.setAttribute(n, b); return b; }; ga = at('a'); gb = at('b'); gc = at('c'); q.instanceCount = ALL;
  mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { snow: { value: 0 }, R: { value: new T.Vector4() }, now: { value: 0 }, far: { value: 0 } } }); mesh = new T.Mesh(q, mat); mesh.frustumCulled = false; sc9.add(mesh);
  E.marks = paint; E.fresh = clear; Object.assign(g, { scar, spill, spray }); fx.scar = scar;
}
let row = 0, hp9 = 0;
export function step(dt) {
  now += dt; const n = SIZE + 1, o = row * n; row = (row + 1) % n; for (let i = o; i < o + n; i++) { const v = CUT[i]; if (v && v < 255) CUT[i] = v > 4 ? v - 4 : 0; }
  const body = G.body(), S = me.size; if (body.g.visible && !(me.air > .3 && !me.leap)) { prints(body, S, 200, me); if (me.speed > .3) tailOf(body, S, 200, tb); }
  if (hp9 - me.hp > me.max * .035 && me.sinceHit < .3 && blood) spray(me.pos.x, me.pos.z, hyp(me.vx, me.vz) > 1 ? atan2(me.vx, me.vz) : rnd(6.28), .5 + .5 * S, 5 + rnd(4) | 0, .7, 1, clamp(.45 + .5 * S, .5, 1.1)); hp9 = me.hp; if (blood) { if (me.low9 && me.speed > .5 && !(me.air > .3)) drip(me, me.pos.x, me.pos.z, S * .8); if (pools.length) stepIn(me, me.pos.x, me.pos.z, .3 * S); }
  if (blood) for (const b of G.beasts) { if (b.state === 'gone' || dry(b)) continue; if (b.dead) { if (!b.pool9 && b.bled9 && (b.hop === -99 || b.dead >= 1) && b.state !== 'gone') { b.pool9 = 1; pool(b); } continue; } if (b.hp < b.max * .3 && !b.K.sky && b.speed > .3) drip(b, b.x, b.z, b.size); if (pools.length && b.K.r > .1) stepIn(b, b.x, b.z, .2 * b.size); }
  for (const b of G.beasts) { if (b.K.boss || b.state === 'gone' || b.dead || !b.body?.fs9) continue; const d = hyp(b.x - me.pos.x, b.z - me.pos.z); if (d > 55) continue; const king = b.kind === 'king'; prints(b.body, b.size, king ? 420 : b.K.body ? 200 : b.K.man ? 300 : 75, b, d); if (b.K.body && b.speed > .3) tailOf(b.body, b.size, king ? 420 : 150, b.tb9 ||= {}); }
}
