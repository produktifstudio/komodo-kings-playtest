// The skin tells what you ate and how old you are. Eight patterns painted on the body (komodo/evo/hide.webp, made by tools/evo/hide_paint.py),
// ten rows of numbers for each bloodline, and one piece of shader that every komodo shares. No genes given: the skin stays exactly as scanned.
// A second bloodline takes over one region (tail, legs, or head and neck), and its marks grow out of the first one's where they meet.
import * as T from 'three';
import { LINES } from './genes.js';
// bars, plates, spots, tiger  |  frog, cracks, scars, baby
export const TEX = [0, 1].map(() => { const t = new T.DataTexture(new Uint8Array([0, 128, 0, 0]), 1, 1); t.wrapS = T.ClampToEdgeWrapping; t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
export function paint(im) { // eight grey tiles under each other become two pictures of four channels
  const w = im.width, h = im.height / 8, c = document.createElement('canvas'); c.width = w; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h * 8).data;
  TEX.forEach((t, n) => { const o = new Uint8Array(w * h * 4); for (let q = 0; q < 4; q++) for (let i = 0, s = (n * 4 + q) * w * h * 4; i < w * h; i++) o[i * 4 + q] = d[s + i * 4]; t.dispose(); t.image = { data: o, width: w, height: h }; t.needsUpdate = true; });
}
// the middle of the body, and how much of a corner belongs to a leg
const MID = [[-1.75, .05], [-1.6, .065], [-1.5, .08], [-1.4, .098], [-1.3, .116], [-1.2, .14], [-1.1, .16], [-1, .182], [-.9, .208], [-.8, .236], [-.7, .271], [-.6, .299], [-.5, .321], [-.4, .344], [-.3, .36], [-.2, .362], [-.1, .35], [0, .34], [.1, .336], [.2, .342], [.3, .354], [.4, .365], [.5, .375], [.6, .387], [.7, .404], [.8, .417], [.9, .42], [1, .424], [1.1, .42], [1.3, .40]];
export const mid = z => { let k = 1; while (k < MID.length - 1 && MID[k][0] < z) k++; const a = MID[k - 1], b = MID[k]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); }; // height of the middle of the animal
export function measure(j) {
  const g = j.geo; if (g.attributes.hid) return; const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, leg = j.bones.map(b => /^[fh][abf][LR]$/.test(b[0]) ? 1 : 0), o = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { let l = 0; for (let q = 0; q < 4; q++) l += leg[si.getComponent(i, q)] * sw.getComponent(i, q); const z = p.getZ(i); let k = 1; while (k < MID.length - 1 && MID[k][0] < z) k++; const a = MID[k - 1], b = MID[k]; o[i * 2] = l; o[i * 2 + 1] = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); }
  g.setAttribute('hid', new T.BufferAttribute(o, 2));
}
/* rows of a bloodline
   0 back colour, how much of the scanned detail stays   1 flank colour, where the back ends (0 spine .. 1 belly)   2 belly colour, where it starts
   3 mark colour, strength   4 5 which patterns make the mark   6 edge of the mark, softness, edge of its core, roughness   7 core colour, strength
   8 the mark lives from .. to, dark seams of the plates, dark cracks   9 relief, bristle, glow in the belly seams, dusty streaks */
const SKIN = {
  plain: [[0x5b5442, .9], [0x80765c, .30], [0xbdb08e, .74], [0x3a3428, .35], [0, 0, 1, 0], [0, 0, 0, 0], [.78, .08, 1.2, .66], [0x3a3428, 0], [.05, .7, 0, .25], [.4, 0, 0, .3]],
  bird: [[0x2e4254, .95], [0x9c8e74, .40], [0xe6dbc4, .62], [0x2a2930, .72], [1, 0, 0, 0], [0, 0, 0, 0], [.60, .10, 1.2, .58], [0x2b2a30, 0], [.24, .70, 0, 0], [.2, .25, 0, .25]],
  dragon: [[0x74290f, .95], [0x482019, .44], [0xb98048, .70], [0x181014, .96], [0, 1, 0, 0], [0, 0, 0, 0], [.26, .16, 1.2, .42], [0x181014, 0], [-.1, .47, 1, 0], [3.0, 0, 1, .2]],
  stag: [[0x472b1a, .95], [0x7b5133, .36], [0xe3d3b4, .64], [0xe9dcc0, .84], [0, 0, 1, 0], [0, 0, 0, 0], [.74, .06, 1.2, .72], [0xffffff, 0], [.05, .62, 0, 0], [.2, 0, 0, .5]],
  bull: [[0x26272a, 1], [0x716c66, .36], [0x9a8772, .76], [0x141110, .85], [0, 0, 0, 0], [0, -1, 0, 0], [-.40, .20, 1.2, .86], [0, 0], [-.1, 1.2, 0, .9], [3.6, .2, 0, .6]],
  boar: [[0x1a1512, 1], [0x66503f, .31], [0xa8957c, .70], [0x231a16, .7], [.5, 0, 0, 0], [0, 0, 0, 0], [.30, .16, 1.2, .84], [0, 0], [.1, .42, 0, .12], [.8, 1, 0, .8]],
  fang: [[0x6e4526, 1], [0xa3764a, .30], [0xe8d8ba, .62], [0x17120f, .92], [0, 0, 0, 1], [0, 0, 0, 0], [.52, .07, 1.2, .60], [0x17120f, 0], [-.1, .74, 0, 0], [.3, 0, 0, .45]],
  venom: [[0x10181b, .9], [0x17302d, .42], [0x3c7d74, .78], [0xd9c81e, .96], [0, 0, 0, 0], [1, 0, 0, 0], [.52, .06, .86, .32], [0xd9741c, .5], [-.1, .80, 0, 0], [.6, 0, 0, .1]] };
const LEO = { 4: [0, 0, 1, 0], 0: [0x8a6238, 1], 1: [0xb08f5e, .30], 6: [.50, .06, .72, .60], 7: [0x8f6032, 1] }, SUN = [1, .30, .05];
const SPOT = { tail: 0, crown: 1, wings: 2, back: 2 }, OFF = Array.from({ length: 10 }, () => new T.Vector4()), col = new T.Color(), lerp = (a, b, k) => a + (b - a) * k, step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const uniforms = () => ({ hA: { value: OFF }, hB: { value: OFF }, hG: { value: new T.Vector4() }, hR: { value: new T.Vector4() }, hL: { value: new T.Vector3(...SUN) } });
/* the two bloodlines that show: what was eaten most, or what the parts came from */
export function blood(genes) {
  const n = {}; for (const l in genes.all) if (LINES[l]) n[l] = genes.all[l]; if (!Object.keys(n).length) for (const s in genes.line) if (LINES[genes.line[s]]) n[genes.line[s]] = (n[genes.line[s]] || 0) + 1;
  const o = Object.entries(n).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]), all = o.reduce((s, q) => s + q[1], 0); return { a: o[0]?.[0] || 'plain', b: o[1] && o[1][1] / all > .15 ? o[1][0] : null };
}
export function hide(b, genes, k = 0, c = null, path = null) { // k: 0 hatchling, .46 Juvenile .. 1.12 Elder Dragon. path: the tint of the chosen body
  const u = b.u; if (!u.hG) return; if (!genes) { u.hG.value.set(0, 0, 0, 0); return; }
  const { a, b: two } = blood(genes), young = 1 - step(.0, .84, k), old = step(.62, 1.1, k), fill = (L, id, out) => { const leo = id === 'fang' && genes.on?.back === 'sail'; SKIN[id].forEach((r0, i) => { const r = leo && LEO[i] || r0; if (r.length < 4) { col.setHex(r[0]); const m = i < 3 ? lerp(1.18, .74, old) * (i === 2 ? lerp(1, .86, old) : 1) : 1, t = path || [1, 1, 1], f = n => m / Math.pow(lerp(1, t[n], Math.min(1, k)), .8); out[i].set(col.r * f(0), col.g * f(1), col.b * f(2), r[1]); } else out[i].set(...r); }); out[3].w *= lerp(1, .8, young); out[6].x += (out[4].w + out[5].x + out[4].x > .5 ? .10 : 0) * young - .03 * old; out[0].w *= lerp(.8, 1.15, old); out[9].x *= lerp(.4, 1.2, step(.2, 1.1, k)); out[9].z *= step(.3, 1, k); };
  if (u.hA.value === OFF) { u.hA.value = OFF.map(v => v.clone()); u.hB.value = OFF.map(v => v.clone()); } fill(0, a, u.hA.value); fill(1, two || a, u.hB.value);
  let place = 0; if (two) { const s = Object.keys(genes.line || {}).find(q => genes.line[q] === two); place = s ? SPOT[s] : two.length % 3; } u.hR.value.set(two && place === 0 ? 1 : 0, two && place === 1 ? 1 : 0, two && place === 2 ? 1 : 0, two && place ? 1 : 0); // the tip of the tail repeats what the head or the legs show
  if (two) for (let i = 0; i < 4; i++) { const w = u.hB.value[i].w; u.hB.value[i].lerp(u.hA.value[i], i < 3 ? .42 : .12).w = w; } // one animal, not two sewn together
 
  u.hG.value.set(1, (k <= 0 ? 1 : young * .9) * (genes.young ?? 1), old, /* a special egg shows its own skin from the first day */ step(.2, .9, k)); const g = c && a !== 'plain' ? [c.r, c.g, c.b] : SUN; u.hL.value.set(...g);
}
export const VERT = ['attribute vec2 hid;varying vec2 vH;', 'vH=hid;'];
export const FRAG = {
  head: 'varying vec2 vH;uniform sampler2D hT1,hT2;uniform vec4 hA[10],hB[10],hG,hR;uniform vec3 hL;float kB=0.,kRo=.6,kVein=0.;vec3 kSeam=vec3(0.);',
  // al: scanned colour, kH: height of the small scales
  color: (al, gain) => `kB=kH;if(hG.x>.01){float sx=vR.x<0.?-1.:1.,ax=abs(vR.x),lg=smoothstep(.25,.85,vH.x),nz=kH-.5;
    float th=atan(vR.x,vR.y-vH.y)*.15915,lt=.25+(max(ax-.17,0.)+max(.36-vR.y,0.))*.8;th=mix(th,sx*lt,lg);
    vec2 uv=vec2((vR.z+1.80)/3.12,th+.5),ux=dFdx(uv),uy=dFdy(uv);ux.y-=floor(ux.y+.5);uy.y-=floor(uy.y+.5);vec4 a=textureGrad(hT1,uv,ux,uy),b=textureGrad(hT2,uv,ux,uy);
    float st=texture2D(sk,vec2(vR.z*9.,vR.y*1.1+vR.x*.9)).r-.5,inn=smoothstep(.15,-.55,vRn.x*sx);
    float t=mix(abs(th)*2.,.40+.34*inn+.12*smoothstep(.3,.05,vR.y),lg)+nz*.05+st*.03;
    float m=max(max(hR.x*smoothstep(-.34,-.56,vR.z+nz*.10+st*.08),hR.y*smoothstep(.56,.76,vR.z+nz*.10+st*.08)),max(hR.z*smoothstep(.05,.85,vH.x+st*.4+nz*.2),hR.w*smoothstep(-1.02,-1.28,vR.z+st*.1)));
    #define P(i) mix(hA[i],hB[i],m)
    vec4 p0=P(0),p1=P(1),p2=P(2),p6=P(6),p8=P(8),p9=P(9);
    float nk=smoothstep(.55,.85,vR.z),te=t+p9.y*(st*.55+.05*sin(vR.z*23.));
    vec3 q=mix(p0.rgb,p1.rgb,smoothstep(p1.w-mix(.20,.05,p9.y),p1.w+mix(.22,.09,p9.y),te));float be=smoothstep(p2.w-.15-nk*.18,p2.w+.10-nk*.12,t);q=mix(q,p2.rgb,be);
    q*=1.+p9.w*st*1.3;
    float vr=sin(vR.z*5.3+vR.x*7.)*sin(vR.y*8.+vR.z*2.7+1.);q*=1.+.20*vr;
    vec3 qa=q,qb=q;float mk=0.;
    #define MARK(h,o,g) {float f=dot(a,h[4])+dot(b,h[5])+nz*.07+vr*.07,w=smoothstep(h[8].x-.06,h[8].x+.10,t)*smoothstep(h[8].y+.08,h[8].y-.14,t),e=h[6].y,k9=smoothstep(h[6].x-e,h[6].x+e,f)*w*h[3].w;o=mix(mix(o,h[3].rgb,k9),h[7].rgb,smoothstep(h[6].z-e,h[6].z+e,f)*w*h[7].w);mk+=k9*(g);}
    MARK(hA,qa,1.-m) if(m>.003)MARK(hB,qb,m) q=mix(qa,qb,m);
    float ps=1.-smoothstep(.02,.40,a.g),cr=1.-smoothstep(.22,.88,b.g);q*=1.-.55*ps*p8.z*smoothstep(.36,.52,t)*(1.-be*.4);q*=1.-.62*cr*p8.w;
    float sc=smoothstep(.70,.98,abs(fract(vR.z*21.+.35*sin(vR.x*30.))*2.-1.))*smoothstep(.72,.86,t)*(1.-lg);q*=1.-sc*.45*(.35+.65*hG.w);
    float bw=hG.y*(1.-.3*lg),by=b.a+nz*.08-(1.-hG.y)*.22,bs=smoothstep(.46,.56,by),bd=smoothstep(.16,.34,by);
    vec3 bc=mix(mix(vec3(.21,.155,.055),vec3(.48,.36,.13),smoothstep(.18,.55,t)),vec3(.86,.76,.42),smoothstep(.55,.82,t+nk*.1));q=mix(q,bc,bw*bw);
    float bt=(1.-smoothstep(.70,.86,t))*bw*(1.-mk*(1.-hG.y)*.9);q=mix(q,q*.20,bd*(1.-bs)*bt*.75);q=mix(q,mix(vec3(.98,.72,.10),vec3(1.,.40,.06),smoothstep(.62,.84,b.a)*step(-.5,vR.z)),bs*min(1.,bt*1.2));
    float L=dot(${al},vec3(.2126,.7152,.0722))*${gain}*7.4;L=clamp(L,.12,2.1);q*=mix(1.,L,p0.w*.92)*mix(.86,1.14,kH);
    float ss=b.b*hG.z;q=mix(q,mix(q*1.6+vec3(.10,.055,.045),vec3(.42,.26,.21),.45),smoothstep(.20,.75,ss)*.85);
    float dk=max(max(${al}.r,${al}.g),${al}.b),mouth=smoothstep(.50,.66,1.-min(${al}.g,${al}.b)/max(dk,.001))*smoothstep(.70,.95,vR.z),am=hG.x*(1.-mouth);
    diffuseColor.rgb=mix(diffuseColor.rgb,min(q,vec3(.95))*tint,am);kRo=mix(p6.w,.5,bw*.6);kRo=mix(kRo,.42,mk*step(p6.w,.35)*.4);
    kB+=(p9.x*(a.g*p8.z+b.g*p8.w)-sc*1.3-smoothstep(.2,.8,ss)*1.6+mk*.25)*am;
    kSeam=hL*p9.z*ps*smoothstep(mix(.52,.36,hG.z),.78,t)*(1.-lg*.6)*(1.+hG.z)*am;kVein=(1.-smoothstep(.36,.62,b.g))*smoothstep(-.25,.55,vr);}`,
  rough: 'roughnessFactor=mix(roughnessFactor,clamp(kRo+(.5-kH)*.12,.08,1.),hG.x);',
  glow: 'totalEmissiveRadiance+=kSeam*(.85+.45*sin(kTime*1.7-vR.z*4.));if(hG.z>1.)totalEmissiveRadiance+=hL*(hG.z-1.)*kVein*kVein*(.75+.35*sin(kTime*2.3+vR.z*7.))*1.3;' }; // hG.z over 1: Elder II to V, see years.js
