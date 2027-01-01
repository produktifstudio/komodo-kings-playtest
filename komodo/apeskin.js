// Buto's skin: coat, bare hide and basalt, painted by what tools/sculpt/buto.py says each corner is made of (uv: x fur or, on the mask, gold, y stone). beasts.js puts these pieces into its shader when the body is an ape.
// kH is the height every bump comes from. Cracks in the stone show the fire inside: ak9.x how much, asp its colour (aspects.js), hot: his rage (ape.js)
import * as T from 'three';
export const uniforms = () => ({ ak9: { value: new T.Vector2(.75, 0) } });
export const SRC = {
  vhead: 'varying vec2 vA;', vmain: 'vA=uv;',
  head: `varying vec2 vA;uniform vec2 ak9;float cr9=0.,rg9=.8,em9=0.;
    float h1(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z);}
    vec2 vo9(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;vec3 o=vec3(h1(c),h1(c+31.7),h1(c+73.1));o=g+.15+.7*o-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`,
  color: `{vec3 p=vR;float px=length(fwidth(p)),big=n3(p*5.),c9=n3(p*vec3(11.,3.5,11.)+big*2.);vec3 base=vT.rgb*vT.rgb;
    float up=vRn.y,mo=smoothstep(.52,.70,n3(p*3.3+9.)*.55+n3(p*13.)*.45+.20*up)*smoothstep(-.1,.55,up)*smoothstep(.75,1.2,p.y);
    /* fur: fine strands that run down in locks, dark between them, pale at the ends */
    vec3 q=p+vec3(c9-.5,0.,big-.5)*.10;float s1=n3(q*vec3(58.,6.,58.)),s2=n3(q*vec3(150.,11.,150.)+5.),k2=smoothstep(.012,.004,px),st=mix(s1,.55*s1+.45*s2,k2);
    vec3 fu=base*(.50+2.6*st*st+.5*(c9-.4));fu=mix(fu,fu*vec3(1.35,1.02,.72),smoothstep(.55,.8,big));fu=mix(fu,mix(vec3(.022,.034,.010),vec3(.125,.150,.040),st),mo*.75);
    /* hide: pores, folds, a little shine where it is stretched */
    float po=mix(n3(p*78.),.5*n3(p*78.)+.5*n3(p*160.),k2),fo=1.-abs(2.*n3(p*vec3(19.,34.,19.)+big*4.)-1.),hi9=.45*fo+.55*po,ve=smoothstep(.10,.0,abs(n3(p*vec3(8.,4.,8.)+2.)-.5))*(.5+.5*big);vec3 hd=base*(.35+1.9*hi9*hi9+.7*hi9);hd*=1.+.35*ve;hi9+=.25*ve;hd=mix(hd,hd*vec3(1.30,.92,.82),smoothstep(.5,.8,big)*.6);
    vec3 di=mix(hd,fu,vA.x);kH=mix(.45*hi9+.30,st,vA.x);rg9=mix(.50+.22*po,.86,vA.x);
    if(vA.y>.02){float s=min(1.,vA.y*1.25),mk=smoothstep(.84,.95,vA.y);vec3 w9=p+(n3(p*9.)-.5)*.10;vec2 vo=vo9(w9*mix(6.2,11.,mk));float e=vo.y-vo.x,fi=smoothstep(.040,.006,e)*smoothstep(.42,.62,n3(p*mix(2.7,7.,mk)+3.)),g1=n3(p*21.),g2=n3(p*95.),la=.5+.5*sin((p.y+.10*g1)*62.);vec3 sc=base*(.42+.70*g1+.62*g2*k2+.30*n3(p*48.))*mix(1.,.86,la*.6);
      sc=mix(sc,sc*1.45+.015,smoothstep(.62,.80,g1)*.5);sc=mix(sc,mix(vec3(.026,.038,.011),vec3(.145,.165,.045),n3(p*52.)),mo);float go=vA.x*mk;sc=mix(sc,mix(vec3(.42,.20,.035),vec3(.95,.62,.18),g1),go);sc*=1.-.86*fi*(1.-go);
      di=mix(di,sc,s);kH=mix(kH,.22+.34*g1+.30*g2*k2+.14*la-.42*fi,s);rg9=mix(rg9,mix(.88-.18*g1,.34,go),s);cr9=fi*s*(1.-go)*(1.-mo*.7);em9=smoothstep(.22,.0,e)*s*(1.-go);}
    diffuseColor.rgb=di*tint;}`,
  rough: 'roughnessFactor=rg9;', metal: 'float metalnessFactor=.55*vA.x*smoothstep(.84,.95,vA.y);',
  glow: `{float pu=.62+.38*sin(kTime*1.7+vR.y*4.+vR.x*3.);vec3 gc=asp.rgb;totalEmissiveRadiance+=gc*(cr9*2.2+em9*.045)*(ak9.x+1.5*hot)*pu;}` };
