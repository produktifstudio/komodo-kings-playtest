// Molten rock: one look for all lava of the game. The streams and the lake of the volcano here, the trail of the dragon and the pools that enemies leave behind in melt.js.
// Three things lie over each other: the melt (a fast bright core, slower folded skin beside it), slabs of crust that drift on it, and the crust at the bank, which stands still.
// A slab has a thickness: the look runs on along the ground while it sinks to the melt, so between two slabs you see the glowing side of the farther one. No geometry is needed for that.
import * as T from 'three';
import { U } from './engine.js'; import { SHORE } from './shore.js'; import { UNDO } from './night.js';

/* Needs ns() (noise) and sh2() (two random numbers for a place).
   mol9: heat 0 to 1 as light: black, deep red, orange, pale gold. It stays below white after the last picture pass.
   nd9: noise and how it climbs along both axes
   cel9: stones. How far the next seam is from here (in cells), g: the way from the seam into this stone, id: a number for this stone and for the one behind the seam
   run9: the melt. u: metres along the stream, metres to its middle. m: 0 at the bank, 1 in the middle. t: time. f: 1 where it hardly moves (folds)
   rok9: the skin of cold crust: height and how it climbs, with small pores close up */
export const ROCK = `
  vec3 mol9(float h){return vec3(4.4,2.4,.56)*pow(vec3(clamp(h,0.,1.05)),vec3(1.9,3.3,6.))+vec3(.10,.012,.0)*h*h;}
  vec3 nd9(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),v=6.*f*(1.-f);float a=sh2(i).x,b=sh2(i+vec2(1,0)).x,c=sh2(i+vec2(0,1)).x,d=sh2(i+1.).x;return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,v*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
  float cel9(vec2 p,out vec2 g,out vec2 id){vec2 i=floor(p),f=p-i,A=vec2(9.),B=vec2(8.),C=vec2(7.);float a=99.,b=99.,c=99.;vec3 w=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),h=sh2(i+o+200.),r=o+h*.90-f;float d=dot(r,r),n=fract(h.x*7.13+h.y*3.7);if(d<a){c=b;C=B;b=a;B=A;a=d;A=r;w=vec3(n,w.xy);}else if(d<b){c=b;C=B;b=d;B=r;w=vec3(w.x,n,w.y);}else if(d<c){c=d;C=r;w.z=n;}}
    vec2 m=B-A,o=C-A;float l=max(length(m),.001),k=max(length(o),.001),x=(b-a)/(2.*l),y=(c-a)/(2.*k);id=w.xy;if(y<x){x=y;l=k;m=o;id.y=w.z;}g=-m/l;return x;} /* the third stone too: without it a seam breaks off at every corner */
  vec3 rok9(vec2 p,float px){vec3 a=nd9(p*5.2),b=nd9(p*12.7+a.x*1.4+3.);float e=2.*b.x-1.,s=sqrt(e*e+.014);float r9=.46*smoothstep(.075,.018,px);vec3 h=vec3(a.x*.55+s*r9+(.46-r9)*.5,a.yz*5.2*.55+e/s*b.yz*2.*12.7*r9);if(kHi>.5){vec3 d=nd9(p*34.+7.);h+=vec3(d.x,d.yz*34.)*.18*smoothstep(.022,.006,px);if(px<.009){float w=smoothstep(.009,.004,px),y=smoothstep(.22,.62,a.x);d=nd9(p*83.+a.x*3.);h+=vec3(d.x-.5,d.yz*83.)*.08*smoothstep(.006,.002,px);
    for(int n=0;n<2;n++){vec2 c=p*(n<1?14.:31.)+7.*float(n),i=floor(c),o=sh2(i+60.),r=c-i-.5-(o-.5)*.42;float R=fract(o.x*17.3+o.y*5.1);R=(.03+.31*R*R)*y*step(.42,fract(o.y*9.7+o.x*3.1));float l=max(length(r),.001),k=R>.012?smoothstep(R,R*.5,l)*w:0.;h.x-=k*.42;h.yz+=r/l*k*(w-k)*52.;}}} /* pores, as in every cold lava */
    return h;}
  float run9(vec2 u,float m,float t,float f,float px){
    vec2 w=vec2(ns(vec2(u.x*.7-t*.32,u.y*1.5)),ns(vec2(u.x*.7-t*.32+9.,u.y*1.5+5.)))-.5;
    vec2 a=vec2(u.x*.80-t*.76+w.x*1.0,u.y*6.0+w.y*3.6),b=vec2(u.x*.72-t*.35+w.y*1.1,u.y*5.6+w.x*3.8);
    float c1=ns(a),c2=ns(a*vec2(2.2,2.7)+7.),s1=ns(b+3.),s2=ns(b*vec2(2.4,2.6)+11.),x=c1*.58+c2*.42,y=s1*.56+s2*.44,k=smoothstep(.38,.86,m+(c1-.5)*.34+w.y*.26);
    float e=smoothstep(.030,.008,px);if(kHi>.5&&e>0.){float d=ns(mix(b*vec2(5.,6.4)+5.,a*vec2(4.6,7.)+17.,step(.5,k)));x+=(d-.5)*.42*e;y+=(d-.5)*.36*e;}
    float core=.45+.17*smoothstep(.22,.52,x)+.29*smoothstep(.48,.78,x),skin=.12+.60*smoothstep(.30,.80,y)*(.30+.70*y);
    float fo=abs(sin(u.x*4.6-t*2.1+(1.-m)*(1.-m)*4.5+w.y*7.+s1*2.));skin-=f*.22*smoothstep(.55,.0,fo)*smoothstep(.9,.4,m);
    float sc=ns(vec2(a.x*2.6+c2*.8,u.y*9.5+w.y*8.+s2*1.2)+31.),lo=ns(a*vec2(.55,.35)+50.);sc=smoothstep(.0,.06+px*2.,sc*.72+lo*.44-.70-.07*k)*smoothstep(.10,.03,px); /* scum: thin dark skin torn into threads, carried along */
    return mix(skin,core,k)*(1.-sc*.66);}`;

/* The streams, for the ground shader of the island (LAVA9 there). vV and vW: see pour() in flow.js. s9: how far a look runs along the ground while it sinks one metre, o9: the same as a step on the screen, px: half the size of a picture point on the ground, in metres.
   kBl: rings that run outwards where a blister has burst: place, radius, strength. kVt: the vents where the streams break out: place, radius (vent() in flow.js, vV.y: metres to its rim, from the corners). kCr: the lake in the crater: place and radius.
   Sets kL: heat, kLi: light of the melt that falls on the stones, sL: which way the ground leans, c: colour of the rock, kJ: burnt ground, kU: how much of the shine of the night this ground takes, kV: 0 where no mark can lie, in the melt and on its banks */
export const FLOW = `if(lava>.01){float W=vV.z,x0=abs(vV.x),E=W>.1?x0-W:9.,ve=0.,fa=.45;vec3 n0=normalize(vNw),v0=normalize(vP-cameraPosition);float c0=-dot(v0,n0),px=.5*max(length(d9),length(f9));
  vec2 s9=(v0.xz+c0*n0.xz)/max(c0,.3),gt=vW.zw,gx=vec2(-gt.y,gt.x)/max(length(gt),.001),gb=gx*sign(vV.x); /* gt, gx: how metres along and metres to the middle change on the map. From the corners, so that it is smooth: taken from the picture it jumps at every triangle and the melt is cut there. gb: away from the melt */
  /* the round vent of a spring. E: metres on the bank, less than nothing in the melt, ve: 1 where fresh melt wells up and does not run yet */
  if(vV.y<4.)for(int i=0;i<4;i++){vec3 e=vP-kVt[i].xyz;float l=length(e),b=l-kVt[i].w;if(b<2.7){float k=smoothstep(.45,-.45,b-E);gb=normalize(mix(gb,e.xz/max(length(e.xz),.01),k)+1e-5);ve=k;E=min(E,b);}}
  /* the shore of the lake: its walls get the same bank. fa: how far the melt lights the stones, a whole lake reaches further */
  if(kCr.w>0.){float l=distance(q,kCr.xz),b=(vP.y-kCr.y)/max(length(n0.xz),.25)+3.*max(0.,l-kCr.w*1.02);if(l<kCr.w*1.3&&b<E){E=b;ve=1.;fa=1.7;gb=-normalize(n0.xz+1e-5);}}
if(E<2.6){kC=0.;kF=0.;
  float n1=ns(q*.85)-.5,n2=ns(q*2.7+5.)-.5,cool=smoothstep(.05,1.1,hs),st=clamp(1.-n0.y,0.,1.)*3.4,flat9=smoothstep(.50,.05,st);
  float eb=E+.12+n1*.40+n2*.17;kV=smoothstep(1.2,2.3,eb+(m3-.5)*.5);
  const float tb=.15,ts=.075,tp=.055; /* how deep: from the bank to the melt, a seam between two stones, a drifting slab */vec2 du=vec2(dot(gt,s9),dot(gx,s9));float ge=dot(gb,s9);
  /* the bank: stones that stand still */
  vec2 wq=vec2(ns(q*3.1),ns(q*3.1+9.))*.62;if(kHi>.5)wq+=(vec2(ns(q*10.),ns(q*10.+4.))-.5)*.20;vec2 g,id;const float kb=2.05;float d=cel9(q*kb+wq,g,id)/kb;
  float gap=mix(.054,.004,smoothstep(-.1,.85,eb+n2*.6))*(.20+1.4*ns(q*1.9+21.)),D1=d-gap,D2=eb-(id.x*.36-.12),v=dot(g,s9);
  float D=min(D1,D2),top=smoothstep(-px,px,D),t1=D1<0.&&D2>=0.?v>0.?-D1/v:9.:0.,t2=D2<0.?-D2/ge:0.; /* a stone that has sunk has no seam any more */if(D2<0.&&ge<=0.)t2=9.;float tt=max(t1/ts,t2/tb);
  if(D2>0.&&v<0.)tt=min(tt,(d+gap)/(-v*ts));float aw=px/(tb*max(length(s9)*.6,.25)),side=(1.-top)*smoothstep(1.+aw,1.-aw,tt);
  vec3 rk=vec3(.5,0.,0.);if(top>.01)rk=rok9(q,px);vec2 ew=D1<D2?g:gb,nn=rk.yz*.050+ew*.75*smoothstep(.085,.0,D); /* how the top climbs: its rough skin and its worn edge */
  vec3 cr=vec3(.050,.045,.046)*(.28+1.7*rk.x*rk.x)*(.65+.8*id.x);
  float hot=0.,near9=exp(-max(eb,0.)/fa),sd9=clamp(.5+.95*dot(nn,gb),0.,1.),lk=near9*(.22+1.05*sd9); /* the melt lights the stones, most of all the sides that look at it. It is a wide lamp, so the change is soft */
  float li=max(.020,px*.8);hot=top*.36*.020/li*exp(-max(D,0.)/li)*smoothstep(.45,-.05,eb)*smoothstep(.34,.72,ns(q*6.3+9.)); /* the heat behind a thin edge, not all along it */
  if(top<.99){vec2 u=vec2(vW.x,vV.x);float ed=smoothstep(.12,.80,vW.y*clamp(vV.x/max(W,.2)*1.5,-1.,1.));if(ed>.0)u.x+=ed*((ns(q*1.05+kTime*.05)-.5)*2.4+(ns(q*2.6-kTime*.07)-.5)*.9); /* the outer side of a bend swirls */
    vec2 qs=q+s9*tt*(D2<0.?tb:ts);float melt=(1.-top)*(1.-side),gv=D2<0.?1.:smoothstep(.15,1.2,gap/px),co=D2<0.?1.:smoothstep(1.15,.15,eb)*gv*smoothstep(.0,3.,(2.*gap-abs(v)*ts)/px); /* gv: a seam finer than a picture point must not sparkle, nor the foot of a wall that shows for one point behind the nearer stone */hot+=gv*side*mix(.03,.62,tt*tt*(D2<0.?1.:smoothstep(1.,5.,abs(v)*ts/px)*(v<0.?smoothstep(.2,3.2,-D1/px):1.)))*mix(.9,.45+.95*ns(qs*8.),smoothstep(.045,.012,px))*smoothstep(1.1,.0,eb);nn=mix(vec2(0.),nn,top);cr=mix(vec3(.030,.020,.017),cr,top);
    if(melt>.01&&ve>.01){ /* fresh melt that wells up: no slab lies on it yet */
      vec2 a=vec2(ns(q*1.1+kTime*.17),ns(q*1.1+7.-kTime*.14))-.5;float b=1.-abs(2.*ns(q*2.1+a*3.4)-1.),k=1.-abs(2.*ns(q*5.3-a*4.6+kTime*.25)-1.),x=b*.62+k*.38;if(kHi>.5&&px<.02)x+=(ns(q*13.-a*9.)-.5)*.34*smoothstep(.02,.006,px);hot+=melt*ve*co*(.39+.20*smoothstep(.34,.90,x)+.17*smoothstep(.78,1.02,x)+.15*smoothstep(-.1,-.8,eb))*(1.-.07*kNi);cr=mix(cr,vec3(.02,.011,.009),melt*ve);}
    melt*=1.-ve;if(melt>.01){W=max(W,.2);
      vec2 up=u+du*(tb-tp),um=u+du*tb;float lean=vW.y*W*.42,xm=um.y-lean-(ns(vec2(um.x*.22-kTime*.03,3.))-.5)*W*.55,m=clamp(1.-abs(xm)/W,0.,1.),mp=clamp(1.-abs(up.y-lean)/W,0.,1.);
      
      /* slabs that drift */
      vec2 ks=vec2(1.05,1.75),pp=vec2(up.x-kTime*.30,up.y)*ks;pp+=vec2(ns(pp*1.9),ns(pp*1.9+9.))*.60;if(kHi>.5)pp+=(vec2(ns(pp*6.3),ns(pp*6.3+4.))-.5)*.20;vec2 g2,i2;float d2=cel9(pp,g2,i2);
      float cv=.50+.55*flat9-.45*st+.35*(1.-cool)-1.15*smoothstep(.35,.85,mp)+(ns(vec2(up.x*.45-kTime*.05,up.y*.8+7.))-.5)*1.1;
      vec2 gg=mix(vec2(.60),vec2(.055),smoothstep(vec2(.15),vec2(.85),vec2(cv)+(i2-.5)*.7));vec2 g3=g2*ks;float gl=max(length(g3),.01),v2=dot(g3/gl,du);
      float P=(d2-gg.x)/gl,pt=smoothstep(-px,px,P),t3=P<0.?(v2>0.?-P/v2:9.):0.;if(v2<0.)t3=min(t3,(d2+gg.y)/gl/-v2);t3/=tp;aw*=tb/tp;float ps=(1.-pt)*smoothstep(1.+aw,1.-aw,t3),op=(1.-pt)*(1.-ps),T=op>.01?run9(um,m,kTime,flat9,px)+.10*st-(1.-m)*.06:0.;if(op>.01)T+=ring9(q);
      vec3 rp=vec3(.5,0.,0.);if(pt>.01)rp=rok9(vec2(up.x-kTime*.30,up.y),px);vec2 np=rp.yz*.040+g3/gl*.65*smoothstep(.06,.0,P);np=gt*np.x+gx*np.y;
      hot+=melt*co*(T*(1.-.07*kNi)*op+ps*mix(.24,.66,t3)+pt*(.05+.42*.020/li*exp(-max(P,0.)/li)*smoothstep(.34,.74,ns(pp*3.3+5.))));
      nn+=melt*pt*np;cr=mix(cr,mix(vec3(.02,.011,.009),vec3(.046,.040,.040)*(.30+1.6*rp.x*rp.x)*(.75+.6*i2.x),pt),melt);
    }}
  float out9=smoothstep(1.55,.85,eb+(m3-.5)*.7+id.x*.25);
  vec3 ash=mix(vec3(.030,.027,.028),vec3(.085,.075,.072),smoothstep(.45,.8,m3)*smoothstep(.3,1.2,eb));kJ=smoothstep(1.55,.95,eb+(m3-.5)*.8+n2*.4);
  c=mix(c,ash,kJ*.94);c=mix(c,cr,out9);kL=lava*hot*out9*mix(.70,1.,cool)*smoothstep(-.75,-.05,hs);sL=-vec3(nn.x,0.,nn.y)*out9*smoothstep(34.,10.,ds);kLi=vec3(3.2,.92,.12)*cr*lk*top*out9*lava*(.35+.65*cool);kU=mix(mix(.38,1.,smoothstep(1.,2.6,eb)),.07+.34*clamp(.5+.95*dot(nn,gb),0.,1.),out9);
}}`;
/* the rings, needs the uniform kBl */
export const RING = 'float ring9(vec2 q){float h=0.;for(int i=0;i<2;i++)if(kBl[i].w>.01){float b=length(q-kBl[i].xy)-kBl[i].z;h+=kBl[i].w*(exp(-b*b*160.)-.5*exp(-(b+.16)*(b+.16)*90.));}return h;}';
/* A pan of melt with slabs on it: the lake, the trail, the pools. q: where the pattern sits, in metres, k: slabs per metre, op: 0 closed, 1 nothing but melt, th: how thick the slabs are, s: how far a look runs on while it sinks one metre, f: how hot the melt is.
   Gives the heat. nn: how the top climbs, cr: colour of the rock, sd: 1 on rock */
export const PAN = `
  float sim9(vec2 p,float t,float px){vec2 w=vec2(ns(p*.9+t*.11),ns(p*.9+7.-t*.09))-.5;float a=ns(p*1.5+w*3.2+t*.07),b=ns(p*3.9-w*5.),x;a=1.-abs(2.*a-1.);b=1.-abs(2.*b-1.);x=a*.62+b*.38;if(kHi>.5&&px<.05){float c=ns(p*8.5-w*7.);x+=((ns(p*17.+w*9.)-.5)*.22+(.42-abs(2.*c-1.))*.24)*smoothstep(.05,.012,px);}float k=smoothstep(.40,.72,ns(p*.62+w*1.7-t*.05));return mix(.27,.16,k)+mix(.24,.19,k)*smoothstep(.36,.88,x)+mix(.38,.30,k)*smoothstep(.80,1.02,x);}
  float pan9(vec2 q,float k,float op,float th,vec2 s,float t,float f,float px,out vec2 nn,out vec3 cr,out float sd){
    vec2 p=q*k;p+=vec2(ns(p*1.7),ns(p*1.7+9.))*.62;if(kHi>.5)p+=(vec2(ns(p*5.1),ns(p*5.1+4.))-.5)*.24;vec2 g,id;float d=cel9(p,g,id)/k;
    vec2 gp=clamp(vec2(op)*1.4-.20+(id-.5)*.45,0.,1.);gp=(mix(vec2(.028),vec2(.27),gp*gp)+.55*smoothstep(.72,.95,gp))/k;float P=d-gp.x,v=dot(g,s),top=smoothstep(-px,px,P),tt=P<0.?(v>0.?-P/v:9.):0.;if(v<0.)tt=min(tt,(d+gp.y)/-v);tt/=th;
    float aw=px/(th*max(length(s)*.6,.25)),sf=(1.-top)*smoothstep(1.+aw,1.-aw,tt),on=(1.-top)*(1.-sf),h=0.;vec3 rk=vec3(.5,0.,0.);if(top>.01)rk=rok9(q*(k>1.?1.35:.8),px);
    if(on>.01)h=on*sim9(q+s*th,t,px)*f;h+=sf*mix(.06,.62,tt*tt)*mix(.9,.50+.85*ns((q+s*tt*th)*8.),smoothstep(.045,.012,px))*f;h+=top*.36*exp(-max(P,0.)/(.05*th+.015))*smoothstep(.30,.72,ns(q*5.7+9.))*f;
    nn=(rk.yz*.045+g*.8*smoothstep(.6*th+.03,.0,P))*top;cr=mix(vec3(.030,.020,.017),vec3(.050,.045,.046)*(.28+1.7*rk.x*rk.x)*(.65+.8*id.x),top);sd=top;return h;}`;
/* the lake in the crater: big slabs that drift and turn over a few places where fresh melt wells up. For lit(), which gives it sun, shade, haze and night */
export const lake = s => {
  s.uniforms.kNi = U.night; s.uniforms.kHi = U.hi; s.uniforms.kBl = BL; s.uniforms.hT = HT;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position.xz;vP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vP;varying vec2 vL;uniform float kTime,kNi,kHi;uniform vec4 kBl[2];uniform sampler2D hT;float kL=0.;vec3 kLi=vec3(0.),sL=vec3(0.);${NOISE}${SHORE}${ROCK}${RING}${PAN}
    float gy9(vec2 w){vec2 u=(w/360.+.5)*float(textureSize(hT,0).x-1);ivec2 i=ivec2(floor(u));u=fract(u);return mix(mix(texelFetch(hT,i,0).r,texelFetch(hT,i+ivec2(1,0),0).r,u.x),mix(texelFetch(hT,i+ivec2(0,1),0).r,texelFetch(hT,i+1,0).r,u.x),u.y);} /* the ground, the island is 360 m wide */`)
    .replace('#include <color_fragment>', `vec2 q=vP.xz;float ds=distance(cameraPosition,vP);vec3 v0=normalize(vP-cameraPosition);vec2 s9=v0.xz/max(-v0.y,.2),nn;float px=.5*max(length(dFdx(q)),length(dFdy(q)));vec3 c;float sd;
      vec2 e=vec2(ns(q*.13+kTime*.021),ns(q*.13+5.-kTime*.017))-.5,qd=q+e*2.6+kTime*vec2(.055,-.04);
      vec2 b1=vec2(sin(kTime*.031+1.),cos(kTime*.027))*.30,b2=vec2(sin(kTime*.023+4.),cos(kTime*.029+2.))*.36;float up=max(smoothstep(.26,.05,length(vL-b1)),.85*smoothstep(.22,.04,length(vL-b2)));
      float dp=vP.y-gy9(q)+(ns(q*2.1+4.)-.5)*.16,sh=smoothstep(.10,.44,dp),op=mix(.16,clamp(.24+.38*smoothstep(.45,.75,ns(q*.21-kTime*.03))+.85*up,0.,1.),sh);kL=pan9(qd,.46,op,.20,s9,kTime*1.3,.92+.14*up,px,nn,c,sd);kL+=ring9(q)*(1.-sd);kL=max(kL,(.30+.34*ns(q*3.1+kTime*.12))*smoothstep(.075,.02,abs(dp-.05))*smoothstep(.25,.55,ns(q*1.3+kTime*.05)));
      if(sd>.02&&px<.12){vec2 g,id,p=qd*1.5;p+=vec2(ns(p*1.9),ns(p*1.9+9.))*.7;float d=cel9(p,g,id)/1.5,w9=.034*smoothstep(.35,.75,ns(qd*.7+3.))*(.25+1.2*ns(qd*2.3+8.)),k9=smoothstep(w9+px,w9-px,d)*smoothstep(.15,1.,w9/px)*step(.004,w9)*sd;kL=max(kL,k9*(.12+.44*smoothstep(.25,.75,ns(qd*1.7+kTime*.06))*(1.-.6*d/max(w9,.004))));nn+=g*.55*smoothstep(.09,.0,d-w9)*sd;c*=1.-.4*k9;}
      sL=-vec3(nn.x,0.,nn.y)*smoothstep(60.,20.,ds);kLi=vec3(3.2,.92,.12)*c*sd*(.25+.5*up);diffuseColor.rgb=c;`)
    .replace('#include <emissivemap_fragment>', GLOW).replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(vec3(0.,1.,0.)+sL),0.)).xyz);').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + SHOW);
};
/* the light of it, into the emissive part of a lit() material, and its share for the last picture pass, so that it keeps its colour at night (engine.js, end) */
export const GLOW = `if(kL>.001)kLi+=mol9(kL);totalEmissiveRadiance+=kLi;`;
export const SHOW = `gl_FragColor.a+=.333*max(kLi.r,max(kLi.g,kLi.b));`;
/* the height of the ground, a picture of island.js. The vents of the streams and the lake, for the ground shader */
export const HT = { value: null }, VT = { value: Array.from({ length: 4 }, () => new T.Vector4(0, -999, 0, 0)) }, CR = { value: new T.Vector4(0, 0, 0, 0) };
/* rings in the melt round a blister (melt.js): place, radius, strength */
export const BL = { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] };
export const NOISE = 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}';
/* a column that rises: a sheet that always faces you. Billows of the same size everywhere rise in it and push its edge in and out, the sun gives them a bright side, the melt lights the lowest ones from below.
   a, b: how wide at the foot and at the top, h: how high, f: where the foot begins and where it is whole, as a part of the height, x, z: how far the wind bends it, k: billows per metre, v: metres a second, w: how fast it sways, n, m: gone nearer than n metres, whole from m on, c: its colour, d: how thick */
const column = o => { const n = v => v.toFixed(4); return {
  vertexShader: `varying vec2 q;varying vec2 sl;varying float far,no;uniform vec3 kSun;void main(){q=uv;
    #ifdef USE_INSTANCING
    vec3 o=(modelMatrix*instanceMatrix[3]).xyz;
    #else
    vec3 o=modelMatrix[3].xyz;
    #endif
    no=fract(o.x*.137+o.z*.071)*40.;vec3 r=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));float w=mix(${n(o.a)},${n(o.b)},uv.y);vec3 p=o+r*position.x*w+vec3(uv.y*uv.y*${n(o.x)},uv.y*${n(o.h)},uv.y*uv.y*${n(o.z)});sl=vec2(dot(kSun,r),max(kSun.y,.15));sl/=length(sl);far=distance(p,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: NOISE + UNDO + `uniform float time,nt;uniform vec3 kS[6];varying vec2 q,sl;varying float far,no;
    void main(){float y=q.y,x=q.x*2.-1.,t=time*${n(o.w)};vec2 k=vec2(x*mix(${n(o.a / 2)},${n(o.b / 2)},y),y*${n(o.h)}-time*${n(o.v)})*${n(o.k)}+no;k+=vec2(ns(k*.9+3.),ns(k*.9+9.))*1.5-.75;float b=ns(k)*.52+ns(k*2.3+5.)*.30+ns(k*5.3+9.)*.18;
      float mid=(ns(vec2(y*3.2-t*.06,1.+no))-.5)*.55*(.25+y),e=1.-abs(x-mid)/(.44+.34*ns(vec2(y*7.-t*.14,(x>mid?7.:13.)+no)));
      float d=smoothstep(.02,.50,e+(b-.5)*1.5)*smoothstep(1.,.78,abs(x))*smoothstep(${o.f || '.03,.15'},y)*smoothstep(1.,.30,y)*smoothstep(${n(o.n)},${n(o.m)},far);if(d<.004)discard;
      float l=clamp(.5+1.7*(b-ns(k+sl*.32)*.52-ns((k+sl*.20)*2.3+5.)*.30-.09),0.,1.),u=clamp(.5+1.7*(b-ns(k-vec2(0.,.4))*.52-.24),0.,1.);
      vec3 c=${o.c};gl_FragColor=vec4(c,d*${n(o.d)});}` }; };
/* the smoke above the crater, 16 to 64 m wide and 120 m high */
export const PLUME = column({ a: 16, b: 64, h: 120, x: 46, z: 30, k: .085, v: 3, w: 1, n: 5, m: 24, d: .88, f: '.0,.10', c: 'mix(vec3(.085,.068,.072),kS[0]*.75,y*.7)*(.40+1.15*l+.35*nt);{float h=max(y+(.5-b)*.06,0.),k=min(1.,exp(-h*10.)*smoothstep(.21,.08,h)*(.30+1.25*u));vec3 g=mix(vec3(1.25,.36,.05),vec3(.80,.15,.024),smoothstep(.0,.11,h))*(.55+.6*u);c=mix(c,mix(g*1.1,undo9(g,nt),smoothstep(.3,.8,nt)),k);}' });
/* the steam where a stream runs into the sea, as an instance for each of them (melt.js) */
export const STEAM = column({ a: 2.6, b: 7, h: 8.5, x: 3.2, z: 2.1, k: .80, v: 1.1, w: 5, n: 2.5, m: 9, d: .60, c: '(kS[0]*.80+vec3(.20,.19,.185)*(1.-.75*nt))*(.42+.95*l)+vec3(1.5,.46,.11)*u*(.22+.50*nt)*exp(-y*8.)' });
