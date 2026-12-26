// The crystals of the places where the mutants live: six sided, dark at the foot and bright at the tip, with broken pieces round them.
// All places share one shape and one material, the colour belongs to each crystal. The light they throw on the ground and the grass is painted by glow() in island.js.
import * as T from 'three';
import { U, lit } from './engine.js';
export const ROOM = 150; // crystals in one place
let geo, mat;
/* flat sides, so that every one of them takes the light in its own way. gm: how near an edge is, for the bright lines on the edges */
const shape = () => {
  const P = [], M = [], A = [.0, 1.12, 2.02, 3.20, 4.12, 5.30], W = [1.04, .90, 1.08, .94, 1.02, .88], at = (i, r, y, k = 0) => [Math.sin(A[i]) * r * W[i], y + k * [.10, -.14, .04, .13, -.10, -.03][i], Math.cos(A[i]) * r * W[i]], top = [.035, 1.76, -.02];
  const quad = (a, b, c, d) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); M.push(0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1); };
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; quad(at(i, .150, -.25), at(j, .150, -.25), at(j, .212, .18), at(i, .212, .18)); quad(at(i, .212, .18), at(j, .212, .18), at(j, .172, 1.22, 1), at(i, .172, 1.22, 1)); P.push(...at(i, .172, 1.22, 1), ...at(j, .172, 1.22, 1), ...top); M.push(0, 1, 1, 1, 0, 1, 1, 1, 0); }
  // gm of a corner: distance to the three sides of its triangle, where a side that lies inside a flat face counts as far away
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const gm = []; for (let t = 0; t < P.length / 9; t++) { const q = t % 5; for (let v = 0; v < 3; v++) gm.push(...(q === 4 ? [v === 0 ? 1 : 0, v === 1 ? 1 : 0, v === 2 ? 1 : 0] : q % 2 ? [v === 0 ? 1 : 0, 1, v === 2 ? 1 : 0] : [v === 0 ? 1 : 0, v === 1 ? 1 : 0, v === 2 ? 1 : 0])); }
  // which side of a triangle is only the diagonal of a face: for a,b,c it is a-c (corner b), for a,c,d it is a-c (corner d)
  for (let t = 0; t < P.length / 9; t++) { const q = t % 5; if (q === 4) continue; const k = q % 2 ? 2 : 1; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) gm[(t * 3 + v) * 3 + u] = u === k ? 1 : u === v ? 1 : 0; }
  g.setAttribute('gm', new T.Float32BufferAttribute(gm, 3)); g.computeVertexNormals(); return g;
};
const look = () => lit(new T.MeshStandardMaterial({ roughness: .2, envMapIntensity: .55 }), s => {
  s.uniforms.kNi = U.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gm;varying vec3 vGm,vGp;varying float vGs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGm=gm;vGp=position;vGs=0.;\n#ifdef USE_INSTANCING\nvGs=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.73);\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGm,vGp;varying float vGs;uniform float kNi,kTime;vec3 gC;float gE,gI,gH;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}')
    .replace('#include <color_fragment>', `vec3 fn=normalize(cross(dFdx(vGp),dFdy(vGp)));gC=vec3(.6);
      #ifdef USE_COLOR
      gC=vColor.rgb;
      #endif
      gH=clamp((vGp.y+.08)/1.8,0.,1.);float e=min(vGm.x,min(vGm.y,vGm.z)),w=max(fwidth(e),1e-4);gE=(1.-smoothstep(.3,1.5,e/w))*(.35+.65*gn(vGp.yx*9.+vGs*7.))*clamp(1.5-w*14.,0.,1.);float bev=smoothstep(.09,.02,e)*clamp(1.3-w*10.,0.,1.);
      vec2 in9=vGp.xy*vec2(7.,2.1)+fn.xz*5.+vGs*31.;gI=smoothstep(.30,.78,gn(in9)*.6+gn(in9*2.7+vec2(3.,vGp.z*6.))*.4); // clouds and cracks inside, other ones behind every side
      vec3 deep=gC*gC*.10+.006,sat=pow(gC,vec3(1.6)),mid=sat*.62+.006,tip=sat*.60+gC*.26+.05;diffuseColor.rgb=mix(mix(deep,mid,smoothstep(.0,.45,gH)),tip,smoothstep(.45,1.,gH))*(.55+.75*gI)+(bev*.10+gE*.12)*(gC*.5+.5)*(.35+.65*gH);`)
    .replace('#include <emissivemap_fragment>', `{float vw=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.5),beat=.86+.14*sin(kTime*1.15+vGs*20.),n9=min(kNi,1.);
      totalEmissiveRadiance+=pow(gC,vec3(1.+.8*n9))*beat*((.07+.36*gH*gH+.20*vw)*(.45+.9*gI)+gE*.25*gH)*(1.+n9*2.6)*(1.-n9*(.2*smoothstep(.45,.70,gC.g)+.4*max(gC.g-gC.r,0.)))*mix(1.,.62+.50*gH*gH,n9);}`) /* green, yellow and ice are brighter for the eye than red and violet: at night they get less, or they lose every shade and look like a flat sign */
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n{vec3 m9=totalEmissiveRadiance;gl_FragColor.a+=.333*max(m9.r,max(m9.g,m9.b))*min(kNi,1.);}'); // its own light keeps its colour at night, see shine() in engine.js
});
/* the crystals of one place. Keeps its mesh, so that nothing new is built during play */
export function cluster(q, E) { geo ||= shape(); mat ||= look(); if (q.im) return q.im; const m = q.im = new T.InstancedMesh(geo, mat, ROOM); m.castShadow = true; for (let i = 0; i < ROOM; i++) m.setColorAt(i, C.setRGB(1, 1, 1)); E.scene.add(m); return m; }
const C = new T.Color();
/* the colour of the place, a little different for every crystal */
export function paint(q, c) { for (let i = 0; i < q.im.count; i++) { const v = .86 + .28 * ((i * .618) % 1), w = .05 + .05 * ((i * .381) % 1); q.im.setColorAt(i, C.setRGB(c[0] * v + w * .5, c[1] * v + w * .5, c[2] * v + w * .5)); } q.im.instanceColor.needsUpdate = true; }
