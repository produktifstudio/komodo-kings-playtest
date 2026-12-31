// Embers and sparks. Each one flies on its own: thrown out, slowed by the air, lifted by the heat, blown about, cooling from yellow to red.
// The game only says where one starts and how fast; where it is now, its colour and its length are worked out on the graphics card. One draw for all of them.
import * as T from 'three';
import { U, shine } from './engine.js';
import { height, rnd } from './island.js';
export const N = 2400;
let A, B, C, mesh, i = 0, lo = N, hi = 0, end = 0;
const VS = `attribute vec4 iA,iB,iC;uniform float t,h,wind,nt;varying vec2 q;varying vec3 c;varying float a;
vec3 at(float s,out float lie){float k=iC.w>.5?.7:2.1,e=(1.-exp(-k*s))/k,g=iC.w>1.5?-10.5:iC.w>.5?-7.5:.95,sd=iC.y*43.;vec3 p=iA.xyz+iB.xyz*e;p.y+=g*(s-e)/k*1.6;
  float w=smoothstep(.02,.9,s)*(iC.w>.5?.10:1.)*(.55+.9*fract(iC.y*17.3));p+=vec3(sin(s*3.3+sd)+.55*sin(s*8.3+sd*2.3+iA.z),.75*sin(s*4.1+sd*1.7)+.4*sin(s*9.7+sd*2.9),cos(s*2.9+sd*1.3)+.55*sin(s*7.7+sd*3.1+iA.x))*w*.40;p.xz+=vec2(.75,.35)*wind*s*s*(iC.w>.5?.02:.16);
  lie=step(p.y,iC.z+.03);if(iC.w>1.5){float b=max(iC.z+.03-p.y,0.);p.y=iC.z+.03+b*.42*exp(-b*1.3)*step(.001,b)+max(p.y-iC.z-.03,0.);}else p.y=max(p.y,iC.z+.03);return p;}
void main(){float s=t-iA.w,u=s/iB.w,l0,l1;if(u<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  float M9=step(1.5,iC.w);vec3 p=at(s,l0),o=at(max(s-mix(.030,.040,M9),0.),l1);l0*=1.-M9;vec4 m=viewMatrix*vec4(p,1.),n=viewMatrix*vec4(o,1.);if(m.z>-.25){gl_Position=vec4(2.,2.,2.,1.);return;}
  float r=iC.x*(1.-.55*u)*mix(.62,.78,min(nt,1.)),one=-m.z/h,w=max(min(r,-m.z*.0034),one*.75),sp=fract(iC.y*7.31);vec2 d=n.xy-m.xy;float L=length(d);d=L>1e-4?d/L:vec2(0.,1.);L=clamp(L*mix(.55,.85,min(nt,1.)),w*.6,w*(mix(7.,12.,min(nt,1.))+M9*16.));
  vec2 x=vec2(-d.y,d.x);q=vec2(position.x,position.y);m.xy+=x*position.x*w+d*(position.y*.5+.5)*L+d*position.y*w;gl_Position=projectionMatrix*m;
  float heat=clamp(1.10-u*(.80+.6*sp)-.30*l0,0.,1.2),f=.62+.38*sin(t*(21.+17.*sp)+iC.y*90.);c=mix(mix(vec3(.42,.018,.0),vec3(1.,.20,.018),smoothstep(.10,.50,heat)),vec3(1.,.50,.12),smoothstep(.62,1.05,heat))*(.30+1.0*heat)*f;
  c=mix(mix(vec3(2.4,.26,.01),vec3(3.6,1.05,.10),smoothstep(.45,1.,heat))*(.55+.75*heat)*f,c,min(nt,1.)); /* by day only what glows brighter than the sun on dry grass looks like fire: small, bright, no dark ones */
  if(M9>.5)c=mix(c*1.25,vec3(5.2,3.3,1.55),smoothstep(.42,.0,u));a=min(1.,r/w)*smoothstep(1.,.82,u)*smoothstep(.0,.02,u+.004)*mix(smoothstep(.16,.42,heat),1.,min(nt,1.));}`;
export const FS = 'varying vec2 q;varying vec3 c;varying float a;void main(){float w=mix(1.,.22,q.y*.5+.5),x=1.-q.x*q.x/(w*w),y=1.-q.y*q.y;if(x<=0.)discard;float f=x*smoothstep(0.,.45,y)*a;if(f<.01)discard;vec3 o=c*f*1.5;gl_FragColor=vec4(o,min(1.,max(.333*max(o.r,max(o.g,o.b)),.92*smoothstep(.0,.5,f))));}'; // covers what lies behind it, or it turns white against a bright sky
export function init(E, fx) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = n => { const q = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute(n, q); return q; }; A = at('iA'); B = at('iB'); C = at('iC'); for (let j = 0; j < N; j++) { A.array[j * 4 + 3] = -99; B.array[j * 4 + 3] = .01; }
  g.instanceCount = N; mesh = new T.Mesh(g, shine(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: U.time, h: fx.h, wind: U.wind, nt: U.night }, vertexShader: VS, fragmentShader: FS }))); mesh.material.blendDst = T.OneMinusSrcAlphaFactor; mesh.frustumCulled = false; mesh.renderOrder = 6.6; E.scene.add(mesh); return mesh;
}
/* one. kind 0: a glowing flake that the heat carries up, 1: a spark that falls like a stone, 2: white hot metal, a long streak that jumps up again from the ground */
export function one(x, y, z, vx, vy, vz, life, size, kind = 0, g = height(x, z)) { const j = i; i = (i + 1) % N; A.array.set([x, y, z, U.time.value], j * 4); B.array.set([vx, vy, vz, life], j * 4); C.array.set([size, Math.random(), g, kind], j * 4); lo = Math.min(lo, j); hi = Math.max(hi, j + 1); end = Math.max(end, U.time.value + life); }
/* n of them out of one place. o: v speed outwards, up, r: they start this far round it, life, size, hard: share of sparks that fall, dx dz */
export function burst(x, y, z, n, o = {}) {
  const v = o.v ?? 4, up = o.up ?? 4, r = o.r ?? .3, g = height(x, z); for (let k = 0; k < n; k++) { const a = rnd(6.2832), e = Math.random(), f = Math.sqrt(Math.random()), s = v * (.25 + 1.1 * e * e), hard = Math.random() < (o.hard ?? .3) ? 1 : 0; const q = o.fine ?? 1;
    one(x + Math.sin(a) * r * f, y + rnd(-.1, .3) * r, z + Math.cos(a) * r * f, Math.sin(a) * s + (o.dx || 0), up * rnd(.15, 1.25) * (hard ? 1.25 : 1), Math.cos(a) * s + (o.dz || 0), (o.life ?? 1.5) * rnd(.35, 1.25) * (hard ? .6 : 1), (o.size ?? .022) * (.45 + 1.5 * Math.random() ** 3) * q, hard, g); }
}
export function step() { mesh.visible = U.time.value < end; if (hi > lo) { for (const q of [A, B, C]) { if (q.updateRanges.length > 7) { q.clearUpdateRanges(); q.addUpdateRange(0, N * 4); } else q.addUpdateRange(lo * 4, (hi - lo) * 4); q.needsUpdate = true; } /* three.js empties the list once it has sent it: with two steps in one picture the sparks of the first one were lost here */ lo = N; hi = 0; } }

/* a new life: nothing of the old one goes on glowing */
export const clear = () => { if (!A) return; for (let j = 0; j < N; j++) A.array[j * 4 + 3] = -99; lo = 0; hi = N; end = 0; };
