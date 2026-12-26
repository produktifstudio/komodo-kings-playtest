// Fire lights the world. Once a picture whoever burns says so with add(); all these lights are painted from above into one small picture
// (128 x 128, half a metre a dot) that lies in front of the lens. Ground and plants read it once a corner, bodies once a dot, see lit() in engine.js. Nothing burns: one switch, nothing is read.
import * as T from 'three';
import { U } from './engine.js';
const N = 192, SIZE = 64, RES = 128, B = U.gb.value, old = new T.Color(); let rt, scene, cam, geo, A, C, n = 0;
export function init(R) {
  rt = new T.WebGLRenderTarget(RES, RES, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); U.gl.value = rt.texture;
  geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  A = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage); C = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage); geo.setAttribute('iA', A); geo.setAttribute('iC', C); geo.instanceCount = 0;
  const m = new T.Mesh(geo, new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, uniforms: { box: U.gb },
    vertexShader: 'attribute vec4 iA;attribute vec3 iC;uniform vec4 box;varying vec2 q;varying vec4 c;void main(){q=position.xy;c=vec4(iC,iA.w);gl_Position=vec4(((iA.xy-box.xy)+q*iA.z)*box.z*2.,0.,1.);}',
    fragmentShader: 'varying vec2 q;varying vec4 c;void main(){float d=dot(q,q);if(d>=1.)discard;float f=(1.-d)*(1.-d)*(1.-d)/(1.+9.*d);gl_FragColor=vec4(c.rgb*f,max(c.r,max(c.g,c.b))*f*c.a);}' })); m.frustumCulled = false; // alpha: how high the light stands, weighed by its strength
  scene = new T.Scene(); scene.add(m); cam = new T.Camera(); add(B.x, 0, B.y, 1, [0, 0, 0], 1); draw(R); n = 0; B.w = 0; return m; // drawn once now, so that the first fire does not have to wait for its shader
}
/* the picture moves in whole dots, so that nothing swims */
export function begin(x, z) { const p = SIZE / RES; n = 0; B.x = Math.round(x / p) * p; B.y = Math.round(z / p) * p; }
/* one light for this picture. r: how far it reaches in metres, c: colour, k: how strong */
export function add(x, y, z, r, c, k = 1) { if (n >= N || k < .01 || Math.abs(x - B.x) > SIZE / 2 + r || Math.abs(z - B.y) > SIZE / 2 + r) return; A.array.set([x, z, r, y], n * 4); C.array.set([c[0] * k, c[1] * k, c[2] * k], n * 3); n++; }
export function draw(R) {
  B.w = n ? .28 + .72 * Math.min(1, U.night.value) : 0; if (!n) return; geo.instanceCount = n; A.needsUpdate = C.needsUpdate = true;
  const was = R.getRenderTarget(), a = R.getClearAlpha(); R.getClearColor(old); R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(true, false, false); R.render(scene, cam); R.setRenderTarget(was); R.setClearColor(old, a);
}
export const count = () => n;
