// The eyes of the animals: iris, pupil, a dark ring, lids and one wet light, painted by angle on a plain ball so that they are sharp from any distance.
import * as T from 'three';
import { lit, U } from './engine.js';
import { shut } from './fur.js';
const { sin, cos } = Math, C = h => new T.Color(h);
/* pupil: 0 round, 1 a lying bar, 2 a standing slit. size: of the pupil, 0 to 1. big: the ball against the one in the model. out, up: where it looks, seen from straight ahead. lids: [upper, lower] how much they cover. glow: how much light it throws back at night */
export const LOOK = {
  deer: { iris: 0x4a2a12, pupil: 1, size: .74, lids: [.42, .70], out: 1.12, white: 0 }, cow: { iris: 0x3a2212, pupil: 1, size: .74, lids: [.34, .62], out: 1.12 }, buffalo: { iris: 0x3c2413, pupil: 1, size: .72, lids: [.28, .60], out: 1.12 }, bull: { iris: 0x5a2a12, pupil: 1, size: .66, lids: [.18, .56], out: 1.05, glow: .10 },
  boar: { iris: 0x4e2c12, pupil: 0, size: .56, lids: [.26, .60], out: 1.0, glow: .12 }, piglet: { iris: 0x3c2210, pupil: 0, size: .66, lids: [.52, .74], out: 1.0 }, fawn: { iris: 0x3a2010, pupil: 1, size: .80, lids: [.56, .78], out: 1.05 }, chick: { iris: 0x1c100a, pupil: 0, size: .80, lids: [.72, .80], out: 1.25 },
  chicken: { iris: 0xc8641c, pupil: 0, size: .42, lids: [.62, .74], out: 1.35, big: 1.35 }, eagle: { iris: 0xd9a524, pupil: 0, size: .42, lids: [.34, .74], out: 1.0, big: 1.15 }, rat: { iris: 0x140b08, pupil: 0, size: .8, lids: [.72, .82], out: 1.15, big: 1.2 },
  dog: { iris: 0xb06c22, pupil: 0, size: .40, lids: [.46, .70], out: .62, glow: .30 }, lioness: { iris: 0xb8842e, pupil: 0, size: .38, lids: [.40, .66], out: .42, glow: .30 }, lion: { iris: 0xc08a32, pupil: 0, size: .38, lids: [.36, .64], out: .42, glow: .30 }, tiger: { iris: 0xb98a2c, pupil: 0, size: .40, lids: [.34, .64], out: .42, big: 1.22, glow: .30 },
  ape: { iris: 0xe08c22, pupil: 0, size: .36, lids: [.34, .66], out: .15, glow: .20, day: 1.3 }, trex: { iris: 0xe09a24, pupil: 2, size: .50, lids: [.34, .70], out: .95, big: 1.08, glow: .20, day: .55 }, man: { iris: 0x4a2c16, pupil: 0, size: .42, lids: [.44, .72], out: .06, white: 1 }
};
const SKIN = { deer: 0x8f5a2e, cow: 0x7c3f1e, buffalo: 0x352c26, bull: 0x33190f, boar: 0x3a281a, piglet: 0xa06a3a, fawn: 0x8f5628, chick: 0xdcb548, chicken: 0xb8482c, eagle: 0x8a7048, rat: 0x4a3c32, dog: 0x8f5e34, lioness: 0xb08450, lion: 0xb08450, tiger: 0xc8762e, ape: 0x2c2422, trex: 0x5c4c32, man: 0x9a6a4c }; // a closed lid
const made = {}, FACE = `vec3 p=normalize(vQ);float a=acos(clamp(p.z,-1.,1.)),r=a/.92,f=atan(p.y,p.x);
  float pu=uG.x<.5?a/(uG.y*.92):uG.x<1.5?length(vec2(p.x*.62,p.y*1.75))/(uG.y*.80):length(vec2(p.x*3.4,p.y*.74))/(uG.y*.80);
  float fib=.5+.5*sin(f*23.+sin(f*7.)*2.)*sin(f*41.);vec3 c=uI*mix(1.55,.60,smoothstep(.25,.95,r))*mix(.78,1.22,fib);
  c=mix(c,uG.z>.5?vec3(.60,.52,.44):uI*.16,smoothstep(.90,1.04,r));c*=1.-.75*exp(-pow(abs(r-.96)/.10,2.));c=mix(vec3(.006,.004,.004),c,smoothstep(.90,1.08,pu));
  float up=mix(mix(-.12,1.,uL.x),-.30,vK),lo=mix(-mix(-.12,1.,uL.y),-.30,vK),y=p.y+.10*p.x*p.x,w=fwidth(y)+.02,lid=max(smoothstep(up-w,up+w,y+max(0.,-p.z)),smoothstep(lo+w,lo-w,p.y-.06*p.x*p.x-max(0.,-p.z)));
  float rim=max(exp(-pow(abs(y-up)/.10,2.)),exp(-pow(abs(p.y-lo)/.09,2.)));c*=mix(1.,.28,smoothstep(up-.42,up,y));gl9=c;
  diffuseColor.rgb=mix(c,mix(uS,uF*(.56+.26*smoothstep(-.6,.7,p.y)),vK)*mix(1.,mix(.45,.16,vK),rim*rim),lid);ld9=lid;`;
export function eyeMat(kind, iris, o = {}) {
  const K = LOOK[kind] || LOOK.dog, key = kind + '|' + (iris ?? '') + '|' + (o.lit || 0) + (o.glow ? '|' + o.glow : ''); if (made[key]) return made[key];
  const u = { uI: { value: C(iris ?? K.iris) }, uG: { value: new T.Vector4(K.pupil, K.size, K.white || 0, 0) }, uL: { value: new T.Vector2(...K.lids) }, uS: { value: C(o.skin ?? 0x1a100b) }, uF: { value: C(SKIN[kind] ?? 0x6a4a30) }, uN: { value: new T.Vector2((K.glow || 0) + (o.glow || 0), (K.day || 0) + (o.lit || 0)) }, uNight: U.night };
  const m = made[key] = lit(new T.MeshStandardMaterial({ roughness: .07, envMapIntensity: 1.5 }), s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;varying float vK;float sq9(){return length(modelMatrix[1].xyz)/length(modelMatrix[0].xyz);}').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.y*=sq9();').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;{float q=sq9();vK=smoothstep(.06,.94,1.-q);transformed.y/=max(q,.02);}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;varying float vK;uniform vec3 uI,uS,uF;uniform vec4 uG;uniform vec2 uL,uN;uniform float uNight;float ld9=0.;vec3 gl9=vec3(0.);').replace('#include <color_fragment>', FACE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,ld9);').replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=(gl9*(.10+uN.y)+(uI+.02)*uN.x*uNight*10.)*(1.-ld9);
        {vec3 v=normalize(vViewPosition),l=normalize((viewMatrix*vec4(kSun,0.)).xyz),h=normalize(normalize(mix(l,vec3(sign(l.x)*.5,.75,.4),.55))+v*1.15);float g=dot(normalize(vNormal),h);totalEmissiveRadiance+=vec3(1.,.95,.86)*(1.-ld9)*(smoothstep(.974,.989,g)*mix(1.4,.45,uNight));}`);
  }); m.userData.key = 'gaze'; m.userData.uF = u.uF; return m;
}
const Z = new T.Vector3(0, 0, 1), v = new T.Vector3(); let ball; const geos = {};
/* gives a body its eyes. The two meshes in b.eyes stay the same ones, life.js closes their lids: it squashes the ball, and the shader turns that into a lid coming down (sq9, vK) */
export function eyes(b, kind) {
  const K = LOOK[kind] || LOOK[b.kind]; if (!K || !b.eyes?.length) return; const j = b.j9, r = j.eye[1] * (K.big || 1), g = geos[r] ||= new T.SphereGeometry(r, 20, 14), m = eyeMat(LOOK[kind] ? kind : b.kind); if (j.herd) { const q = shut(j), s = m.userData.uF.value; s.setRGB(q.x * q.x * 1.5, q.y * q.y * 1.5, q.z * q.z * 1.5); } // a lid in the colour of the face
  b.eyes.forEach((e, i) => { const q = i ? -1 : 1; e.geometry = g; e.material = m; for (const c of [...e.children]) e.remove(c); if (K.big) e.position.addScaledVector(v.set(q * sin(K.out), 0, cos(K.out)), (K.big - 1) * j.eye[1] * -.45); e.quaternion.setFromUnitVectors(Z, v.set(q * sin(K.out), .04, cos(K.out)).normalize()); });
}
/* the eyes of Kings and other adults: the sculpted ball of evo/flesh.js keeps its lids and pupil and gets an iris of another colour */
export function royal(c, k) {
  const key = 'royal' + c + '|' + k; if (made[key]) return made[key]; const u = { uI: { value: C(c) }, uK: { value: k } };
  const m = made[key] = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .06, envMapIntensity: 1.6 }), s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uI;uniform float uK;float ir9=0.;').replace('#include <color_fragment>', 'vec3 k9=vColor;{float t=max(k9.r,max(k9.g,k9.b));ir9=smoothstep(.20,.32,t)*step(t,2.);k9=mix(k9,uI*clamp(t*1.5,.25,1.5),ir9);}diffuseColor.rgb*=k9;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=k9*k9*.30*(1.-ir9)+k9*ir9*(.12+uK*.55);'); }); m.userData.key = 'royal'; return m;
}
