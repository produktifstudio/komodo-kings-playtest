// The waterhole as a mirror: one small picture all round, taken from its middle when you land. The light of the island never changes (the night is laid over the finished picture), so it stays right all day.
import * as T from 'three';
export const EYE = { cb9: { value: null }, pc9: { value: new T.Vector4(0, 0, 0, 1) }, mi9: { value: 0 }, mu9: { value: new T.Vector4(0, 0, 0, 0) } }; // the picture, its middle and how wide the ball is it is laid on, 1 when there is one, how murky it is
/* on red ground clear shallow water cannot be seen, and its edge turns into a ring of chalk: there the water carries the colour of the ground from the first centimetre on */
const MURK = { mesa: [.135, .062, .030, 1], ember: [.080, .036, .024, 1], coral: [.215, .160, .090, .8] }; export const murk = id => { EYE.mu9.value.fromArray(MURK[id] || [0, 0, 0, 0]); };
let rt = null, cam = null;
/* hide: everything that must not be in it */
export function take(E, at, r, hide) {
  if (!rt) { rt = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); cam = new T.CubeCamera(.5, 1400, rt); EYE.cb9.value = rt.texture; }
  const R = E.R, S = R.shadowMap, au = S.autoUpdate, ac = R.autoClear, c = R.getClearColor(new T.Color()), a = R.getClearAlpha(), off = []; for (const q of hide) if (q.visible) { q.visible = false; off.push(q); }
  cam.position.set(at.x, at.y + .55, at.z); cam.updateMatrixWorld(true); S.autoUpdate = false; R.autoClear = true; R.setClearColor(0, 0); cam.update(R, E.scene); R.setClearColor(c, a); R.autoClear = ac; S.autoUpdate = au; R.setRenderTarget(null); for (const q of off) q.visible = true;
  EYE.pc9.value.set(at.x, at.y + .55, at.z, r); EYE.mi9.value = 1;
}
/* changes the shader of the water for the waterhole: banks and trees in it, clear at the edge, dark in the middle, calmer than the sea. The ray is bent to a ball round the pond, or the near bank would slide about */
export const look = f => {
  const r = (a, b) => { if (!f.includes(a)) throw new Error('pond: ' + a.slice(0, 40)); f = f.replace(a, () => b); };
  r('void main(){vec3 V=normalize(cameraPosition-p);', 'uniform samplerCube cb9;uniform vec4 pc9;uniform float mi9;uniform vec4 mu9;void main(){vec3 V=normalize(cameraPosition-p);');
  r('body=mix(body,vec3(.13,.12,.06),calm*.75)*(.45+.55*sh);', 'body=mix(mix(vec3(.105,.090,.050),mu9.rgb,mu9.w),mix(vec3(.026,.044,.034),mu9.rgb*.12+vec3(.004,.017,.017),mu9.w),smoothstep(.05,1.6,d))*(.45+.55*sh);float dx9=dFdx(d),dy9=dFdy(d);vec2 X9=dFdx(p.xz),Y9=dFdy(p.xz);float w9=d/clamp(length(vec2(dx9*Y9.y-dy9*X9.y,dy9*X9.x-dx9*Y9.x))/max(abs(X9.x*Y9.y-X9.y*Y9.x),1e-9),.05,1.);/* metres from the edge */F=mix(.05,.12,mu9.w)+mix(.95,.88,mu9.w)*F;F*=mix(1.,smoothstep(-.02,.30,d)*.40+.60,mu9.w);');
  r('vec3 c=mix(body,skyCol(r,sun)*mix(1.,.8,calm),F);', 'vec4 m9=vec4(0.);if(mi9>.5){vec3 e9=p-pc9.xyz;float b9=dot(e9,r),t9=-b9+sqrt(max(b9*b9-dot(e9,e9)+pc9.w*pc9.w,0.));m9=textureLod(cb9,e9+r*t9,mix(0.,2.,smoothstep(8.,60.,dist))+2.3*mu9.w);m9.a=clamp(m9.a,0.,1.);m9.rgb/=max(m9.a,.02);}vec3 c=mix(body,mix(skyCol(r,sun)*.94,min(m9.rgb,vec3(3.)),m9.a),F);float l9=smoothstep(-.02,.02,w9)*smoothstep(.14,.04,w9)*mu9.w*(.12+.88*smoothstep(.28,.72,ns(q*1.3+3.)*.62+ns(q*5.1)*.38));c=mix(c,skyCol(normalize(vec3(r.x,.30,r.z)),sun)*.9,.38*l9);/* where murky water touches the bank it stands up a little and mirrors the sky: a thin wet line, also in the shade */');
  r('(pow(g,900.)*46.+pow(g,120.)*1.6)*sh;', '(pow(g,900.)*46.+pow(g,120.)*1.6)*sh*(1.-m9.a);');
  r('mix(mix(.15,.45,calm),.97,smoothstep(.0,mix(2.6,.8,calm),d))', 'mix(mix(.08,.97,smoothstep(.0,.95,d)),mix(.22,.97,1.-exp(-max(d,0.)*5.5)),mu9.w)');
  r('*mix(.62,.16,calm)*shal', '*.085*shal'); r('float fo=calm*smoothstep(.14,.0,d)*.12;', 'float fo=calm*smoothstep(.14,.0,d)*.12*(1.-mu9.w);'); r('*smoothstep(-.02,.06,d));}', '*smoothstep(-.02,mix(.06,.02,mu9.w),d)+.35*l9*(1.-al));}'); return f;
};
