// How the ground looks from close by: rock in layers and gravel where it is steep, sand on the beach, dark earth under thick grass, a wet bank round the waterhole. Pieces of shader for the ground in island.js.
/* pictures laid on from three sides, so that nothing is stretched on a slope. Ready-made slopes (textureGrad), because these are read inside an if. A side that counts for less than 6 percent is left out */
export const HEAD = `vec3 P6x,P6y,A6;vec3 rd6(sampler2D t,vec2 u,vec2 a,vec2 b){return textureGrad(t,u,a,b).rgb;}
  vec3 sd6(sampler2D t,float s,float o){vec3 r=vec3(0.);if(A6.x>.06)r+=A6.x*rd6(t,vP.zy*s+o,P6x.zy*s,P6y.zy*s);if(A6.z>.06)r+=A6.z*rd6(t,vP.xy*s+o,P6x.xy*s,P6y.xy*s);if(A6.y>.06)r+=A6.y*rd6(t,vP.xz*s+o,P6x.xz*s,P6y.xz*s);return r;}
  vec3 bp6(sampler2D t,float s,float o){vec3 r=vec3(0.),a;if(A6.x>.06){a=rd6(t,vP.zy*s+o,P6x.zy*s,P6y.zy*s)*2.-1.;r+=A6.x*vec3(0.,a.y,a.x);}if(A6.z>.06){a=rd6(t,vP.xy*s+o,P6x.xy*s,P6y.xy*s)*2.-1.;r+=A6.z*vec3(a.x,a.y,0.);}if(A6.y>.06){a=rd6(t,vP.xz*s+o,P6x.xz*s,P6y.xz*s)*2.-1.;r+=A6.y*vec3(a.x,0.,a.y);}return r;}
  float bed6(float y){return ns(vec2(y*1.25,4.))*.6+ns(vec2(y*3.7,9.))*.4;}`;
/* rk: rock, sc9: gravel, rb9 and sb9: their bumps, rh9 and sh9: how high the stone stands there, sl9: how steep, st9: 0 to 1 how much of a wall it is, lay9: what the layers add. kHi 0 (the two lightest settings) leaves out the second size and the relief of the gravel. Flat ground skips all of it */
export const STEEP = `vec3 rk=vec3(.23,.146,.084),sc9=rk,rb9=vec3(0.),sb9=vec3(0.);float rh9=0.,sh9=1.,lay9=0.,sl9=length(vNw.xz)/max(vNw.y,.08),st9=smoothstep(.7,1.35,sl9);
  P6x=dFdx(vP);P6y=dFdy(vP);A6=max(an-.06,0.);A6/=A6.x+A6.y+A6.z;
  if(sl9>.30){
    if(st9<.98){sc9=sd6(tS,.21,.0);sh9=dot(sc9,vec3(.333))/.13;if(kHi>.5){sc9=mix(sc9,sd6(tS,.057,.37),mix(.2,.6,smoothstep(10.,60.,ds)));sb9=bp6(nS,.21,.0);}}
    vec3 A=sd6(tR,.12,.0);float la=dot(A,vec3(.333))/.154,lb=1.;rb9=bp6(nR,.12,.0)*1.25;if(kHi>.5){lb=dot(sd6(tR,.41,.3),vec3(.333))/.154;rb9+=bp6(nR,.41,.3)*.9;}rh9=(la-1.)*.7+(lb-1.)*.5;rk=A*clamp(.25+.75*la*lb,.25,1.5);
    float bw9=st9*(.35+.65*m2)*mix(1.,.45,smoothstep(25.,90.,ds)),y9=vP.y+(m1-.5)*6.+(m2-.5)*.9,b9=bed6(y9),b8=bed6(y9+.10);rk*=mix(1.,.55+.9*b9,bw9);lay9=clamp((b9-b8)*4.,-.7,.7)*bw9*smoothstep(.15,.7,ns(q*.21+5.));rb9.y+=lay9;rh9+=(b9-.5)*.8*bw9; // layers
    rk*=mix(1.,.72+.46*ns(vec2(dot(q,vec2(.8,.6))*1.9,vP.y*.25)),st9*.7); // where water ran down
    if(snow>.01){rk=mix(rk,vec3(dot(rk,vec3(.3,.45,.25)))*vec3(.92,.98,1.08),.72*snow);sc9=mix(sc9,vec3(dot(sc9,vec3(.3,.45,.25)))*vec3(.94,.98,1.06),.6*snow);}
  }`;
/* the sand is made here, without a picture: grain that is turned a little on every layer (or it looks woven), soft waves, wind ripples that end before they get finer than a pixel, shells along the tide line, the dark band where waves have been. pw9: the waterhole, its mud stays free of sand. px9: how many metres one dot of the picture covers here: what is finer than two dots fades out, or the beach flickers. The wind blows the same way all over the island: a direction that changes from place to place closes the ripples into rings */
export const SANDS = `vec2 sn9=vec2(0.);ks*=smoothstep(pw9.w+5.,pw9.w+8.,length(vP.xz-pw9.xz));if(ks>.02){
    float px9=max(length(P6x.xz),length(P6y.xz)),n1=smoothstep(.6,.2,px9*67.),n2=smoothstep(.6,.2,px9*23.),n3=smoothstep(.6,.2,px9*7.3),mid9=smoothstep(70.,14.,ds),dry9=smoothstep(.75,1.25,hs+(m2-.5)*.5);
    vec2 qa=mat2(.80,.60,-.60,.80)*q,qb=mat2(.36,.933,-.933,.36)*q;float g3=mix(.5,ns(qb*7.3),n3),g0=ns(q*1.13+4.),g2=mix(.5,ns(qa*23.+g3*1.6),n2),g1=n1>0.?mix(.5,ns(qb*67.+g2*2.2),n1):.5;
    sa=mix(vec3(.236,.196,.150),vec3(.262,.187,.131),.45)*sK*1.13*(.88+.22*g0)*(1.+(g1-.5)*.30+(g2-.5)*.20+(g3-.5)*.14);
    const vec2 d9=vec2(.361,.9326);float w9=dot(q,d9)*34.+ns(q*.33)*15.+ns(q*1.3)*5.,fw9=34.*(abs(dot(P6x.xz,d9))+abs(dot(P6y.xz,d9))),rp9=dry9*smoothstep(1.9,.5,fw9)*smoothstep(20.,6.,ds)*smoothstep(.50,.74,ns(q*.31+7.)*.62+ns(q*1.3+2.)*.38);
    float b9=dot(q,d9)*4.8+m2*4.+g0*.9;sn9=-d9*(cos(w9)*.22+cos(w9*2.+.6)*.07)*rp9-d9*cos(b9)*.10*mid9*dry9;sa*=1.+.09*sin(w9)*rp9+.05*sin(b9)*mid9*dry9;
    if(n1>0.)sn9+=(vec2(g1,mix(.5,ns(qa*59.+g2*2.+9.),n1))-.5)*.17;sn9+=(vec2(g3,ns(qa*6.1+5.))-.5)*.20*mid9;
    float tl9=exp(-pow(abs(hs-1.02-(m2-.5)*.42-(m1-.5)*.3)/.055,2.));vec2 e9=q*3.4,i9=floor(e9);float h9=h21(i9+5.);
    if(h9>.60){float r9=.10+.16*h21(i9+17.),e7=px9*2.4,v9=step(mix(.965,.62,tl9),h9)*mid9*smoothstep(.9,.35,px9*3.4/r9);vec2 o9=fract(e9)-.5-(vec2(h21(i9+31.),h21(i9+47.))-.5)*.5;o9*=mat2(cos(h9*40.),sin(h9*40.),-sin(h9*40.),cos(h9*40.));o9.x*=1.5;
      float k9=v9*smoothstep(r9+e7,r9*.72-e7,length(o9));sa=mix(sa,mix(vec3(.62,.55,.47),vec3(.30,.24,.20),step(.5,h21(i9+71.)))*(.75+.5*g2)*mix(vec3(1.),sK*.6,.5),k9);sn9+=k9*o9/r9*1.1;sa*=1.-.45*v9*smoothstep(r9*1.5+e7,r9-e7,length(o9-vec2(.05)))*(1.-k9);}
    sa*=1.-.30*tl9*smoothstep(.42,.62,ns(q*4.1)*.6+g2*.4);float we9=smoothstep(.84,.26,hs+(m2-.5)*.34+(g0-.5)*.16);sa*=mix(vec3(1.),vec3(.40,.375,.36),we9);sn9*=1.-.85*we9;wetk=we9*.45;}
  c=mix(c,sa,ks);`;
/* earth under thick grass is dark (the same sum as dens in the grass, which stands there). Where the quality leaves blades out (kThin) the ground carries their colour, in the pattern of the picture of grass, or a golden field turns into bare earth. And the bank of the waterhole is wet: on red ground (mu9, pond.js) darker and with little shine, wet red earth that mirrors a bright sky looks like chalk */
export const UNDER = `{float g8=clamp(.16+1.15*smoothstep(.36,.75,ns(q*.55)*.6+ns(q*.13+9.)*.5),0.,1.)*(1.-vK.x*.97)*(1.-smoothstep(.25,.7,vK.y))*(1.-vK.w*.93);g8=max(g8*bk9,vK.z)*(1.-clamp(s1.a*1.6+s1.b*.5,0.,1.))*(1.-vGl.a);float f8=smoothstep(46.,30.,ds);c*=mix(1.,mix(.50,.80,kThin),smoothstep(.35,1.,g8)*f8*(1.-.6*kW));
    if(kThin>.01){float u8=smoothstep(.16,.80,g8)*min(1.,kThin*1.3)*f8*(1.-.75*kW);if(u8>.01){float d8=clamp(lg/(dot(vec3(.426,.304,.202)*mix(gA,gB,clamp(vK.z*.8+m1*.7-.25,0.,1.)),vec3(.4))*(.78+.45*m2)+.01),.3,2.);vec3 b8=mix(mix(bA,bB,m3),mix(bC,bD,m3),clamp(vK.z*.62+ns(q*.21+3.)*.75-.42+bK.z,0.,1.));c=mix(c,b8*(.22+.50*d8)*mix(.80,1.,smoothstep(.75,1.05,b8.g/b8.r)),u8*.85);}}}
  {float rw9=smoothstep(mix(.42,.60,mu9.w),.03,vP.y-pw9.y+(m2-.5)*.30+(m1-.5)*.12)*smoothstep(pw9.w+7.,pw9.w+4.5,length(vP.xz-pw9.xz))*(1.-kW);c*=mix(vec3(1.),mix(vec3(.46,.43,.40),vec3(.33,.29,.27),mu9.w),rw9);kN*=1.-.5*rw9;kR=max(kR,rw9*mix(.55,.13,mu9.w));}`;
/* the foot of a blade of grass takes the colour of the earth it grows from: the middle colours of the pictures of grass and bare ground, tinted as on the ground */
export const FOOT = `{float c1=ns(o*.05),c2=ns(o*.31),kd=smoothstep(.25,.75,w.a),ks=smoothstep(.3,.7,w.r);vec3 gc=mix(vec3(.426,.304,.202)*mix(gA,gB,clamp(w.b*.8+c1*.7-.25,0.,1.))*(.78+.45*c2),vec3(.279,.187,.116)*dK*(.8+.4*c2),kd);gc=mix(gc,vec3(.262,.187,.131)*sK,ks);
    gc=mix(gc,vec3(.77,.83,.91),snow*smoothstep(.55,1.5,wp.y+(c2-.5)*1.1)*(1.-.55*kd)*(1.-.35*w.b));float dn=clamp(dens*1.15,0.,1.);gc*=mix(.96,mix(.42,.75,kThin),dn*dn*(1.-.75*thin));if(kThin>.01)gc=mix(gc,vG*.80,min(1.,kThin*1.3)*dn*.85);vG=mix(vG,gc,(1.-smoothstep(.0,.5,y))*.92);vG*=.86+.30*hh(bid*2.7);}
  vS9=position.x;vec2 sd9=vec2(-dr.y,dr.x)*position.x;`;
