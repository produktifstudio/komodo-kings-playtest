// The picture: renderer, sky light, long shadows, haze, and the finishing passes (shade in corners, glow, sun rays, colour).
import * as T from 'three';
export const SUN = new T.Vector3(-.70, .345, -.665).normalize();
const v6 = [[.46, .47, .60], [1.62, .80, .33], [.27, .38, .63], [.80, .56, .46], [.085, .185, .43], [1, .52, .20]].map(q => new T.Vector3(...q));
export const U = { sky: { value: v6 }, cloud: { value: 1 }, gnd: { value: new T.Vector3(.34, .235, .14) }, time: { value: 0 }, sun: { value: SUN }, farMap: { value: null }, farMat: { value: new T.Matrix4() }, farOn: { value: 0 }, me: { value: new T.Vector4(0, 0, 0, 1) }, wind: { value: 1 }, rain: { value: 0 }, clear: { value: 0 }, haze: { value: 0 }, storm: { value: 0 } /* haze per metre that a special weather adds to the air of the island: sea, far islands and sky ask for it, everything else has it in the fog */, night: { value: 0 }, lens: { value: new T.Vector4(.4, 2, 1.75, 0) }, hi: { value: 1 } /* 0 on the two lightest settings */, thin: { value: 0 } /* how much of the grass the setting leaves out */, gl: { value: null }, gb: { value: new T.Vector4(0, 0, 1 / 64, 0) }, aim: { value: new T.Vector4(0, 0, -1, 0) }, foe: { value: new T.Vector4(0, 0, -1, 0) }, own: { value: 1 }, slow: { value: 0 } /* slow time, 0 to 1 */, rock: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -999, 0, 1)) }, rocks: { value: 0 }, wood: { value: Array.from({ length: 8 }, () => new T.Vector3(0, 0, 1)) }, woods: { value: 0 } /* trunks near the lens: x, z, how solid, see trunks() in grove.js */, fl: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, flc: { value: Array.from({ length: 6 }, () => new T.Vector3()) }, fln: { value: 0 } /* the six lamps of vfx.js, and whether one of them is on */, hot: { value: new T.Vector4() }, hotP: { value: new T.Vector4(0, -999, 0, 1) }, s0: { value: null }, d0: { value: null }, s1: { value: null }, d1: { value: null }, sw: { value: new T.Vector4(0, 0, 18, 0) } }; // the last five: the marks on the ground, see scars.js

export const SKY = `
  uniform vec3 kS[6];
  vec3 skyCol(vec3 d,vec3 sun){float e=max(d.y,0.),q=.5+.5*dot(normalize(d.xz+1e-4),normalize(sun.xz)),s=max(dot(d,sun),0.);
  vec3 hor=mix(kS[0],kS[1],q*q*q),mid=mix(kS[2],kS[3],q*q*q),zen=kS[4];
  vec3 c=mix(mix(hor,mid,smoothstep(0.,.20,e)),zen,smoothstep(.10,.80,e));
  return c+kS[5]*(pow(s,8.)*.42+pow(s,80.)*1.1);}`;

/* every lit material learns three things: the island-wide shadow, sun-coloured haze, and light shining through leaves */
const C = T.ShaderChunk;
C.fog_pars_fragment = `
  #ifdef USE_FOG
  uniform float fogDensity,kClear;uniform vec3 fogColor;uniform vec3 kSun;
  ${SKY}
  #endif`;
C.fog_pars_vertex = ''; C.fog_vertex = '';
C.fog_fragment = `
  #ifdef USE_FOG
  { vec3 fw=transpose(mat3(viewMatrix))*(-vViewPosition);float fd=length(fw);vec3 fd3=fw/max(fd,1e-3);fd=max(fd-kClear,0.);float wy=cameraPosition.y+fw.y;
    float fa=1.-exp(-fd*fogDensity*(.4+.6*exp(-max(wy,0.)*.045)));fd3.y=abs(fd3.y)*.3+.015;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(normalize(fd3),kSun)*.88,fa); }
  #endif`;
C.lights_fragment_begin = C.lights_fragment_begin.replace(/(#if \( NUM_DIR_LIGHTS > 0 \)[\s\S]*?)(RE_Direct\( directLight)/, '$1directLight.color*=farSun(vNormal);\n\t\t$2');
const FAR = `
  uniform vec4 kFl[2];uniform vec3 kFc[2];uniform float kFn;vec3 fyr9=vec3(0.);
  uniform sampler2D farMap;uniform mat4 farMat;uniform float farOn;
  float farSun(vec3 vn){ if(farOn<.5)return 1.; vec3 nw=transpose(mat3(viewMatrix))*normalize(vn);vec3 w=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition)+nw*.16;
    vec4 q=farMat*vec4(w,1.);vec3 p=q.xyz*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 1.;
    vec2 sz=vec2(textureSize(farMap,0));vec2 t=p.xy*sz-.5,i=floor(t),f=t-i;float s=0.;
    float a[9];for(int y=0;y<3;y++)for(int x=0;x<3;x++)a[y*3+x]=step(p.z-.0009,texelFetch(farMap,ivec2(i)+ivec2(x,y),0).r);
    vec4 r=vec4(a[0]+a[1]+a[3]+a[4],a[1]+a[2]+a[4]+a[5],a[3]+a[4]+a[6]+a[7],a[4]+a[5]+a[7]+a[8])*.25;return mix(mix(r.x,r.y,f.x),mix(r.z,r.w,f.x),f.y);}`;
/* what comes too close to the lens fades, see lens.js. The ground and the grass do not. LOW: a stump, too low to hide anything */
const BARE = new Set(['land', 'lawn', 'hills']), PLANT = new Set(['leaf', 'bark', 'bush', 'palm']), WOOD = new Set(['bark', 'palm']), soft = (k, mist) => BARE.has(k) ? '' : `
    if(kLens.w>.5){vec3 p9=-vViewPosition;float l9=length(p9),t9=clamp(dot(p9,kAim.xyz)/dot(kAim.xyz,kAim.xyz),0.,1.),d9=length(p9-kAim.xyz*t9),a9=1.;
    ${k === 'stone' ? 'a9=vMist*smoothstep(kLens.x*.35,kLens.x,l9);' : PLANT.has(k) ? '\n#ifdef LOW\na9=smoothstep(kLens.z*.4,kLens.z*.7,l9);\n#else\na9=' + (WOOD.has(k) ? 'smoothstep(kLens.y*.4,kLens.y*.55,l9)' : 'smoothstep(kLens.y*.6,kLens.y*.85,l9)') + ';if(kAim.w>0.&&t9>0.&&t9<.999)a9*=smoothstep(.45,1.,d9/(kAim.w*mix(.55,1.,t9)));' + (WOOD.has(k) ? 'a9=min(a9,mix(vLv.z,1.,smoothstep(0.,1.5,l9-(kAim.w>0.?max(3.,length(kAim.xyz)):5.))));' : '') + '\n#endif\n' : 'a9=smoothstep(kLens.z*.58,kLens.z,l9);'}${mist ? 'a9=min(a9,see9(kMist));' : ''}
    if(a9<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=a9)discard;}`;
/* A plant has a near, a middle and a far version (grove.js). Where one takes over from the other both are drawn for a few metres and share the dots of the picture between them, so nothing pops. Trees of trees.js go over spray by spray and limb by limb instead (tv9.z: every branch has its own time, the trunk has 0): a crown never looks dotted, however long you stand there. Their trunk shares dots only near by. Beyond 30 m dots would be as large as the trunk, and there it changes at once, by about a pixel. lv9 is the same for a whole mesh: from how many metres it is there,
   up to how many, and half the way each change takes (the last one below 0: low plants without a trunk). Up to 2 means always, and that is what a mesh without lv9 gets (stumps, falling trees).
   WOOD: a trunk that touches the lens or stands between it and you goes as a whole, like a rock (vLv.z). Faded by its distance it would hang over the picture as a grid of dots for as long as you stand there. grove.js decides (trunks) and hands over the few it is about in kWood */
const LV = ['attribute vec4 lv9;varying vec3 vLv;\n#ifdef WOOD\nuniform vec4 kLens;uniform vec3 kWood[8];uniform int kWoods;\n#endif', `
  vLv=vec3(1.,0.,1.);
  #if defined(USE_INSTANCING) && !defined(LOW)
  {float e9=distance(instanceMatrix[3].xyz+vec3(0.,3.,0.),cameraPosition);if(lv9.x>2.)vLv.x=smoothstep(lv9.x-lv9.z,lv9.x+lv9.z,e9);if(lv9.y>2.)vLv.y=smoothstep(lv9.y-abs(lv9.w),lv9.y+abs(lv9.w),e9);if(vLv.x<=vLv.y)transformed*=0.;
  #ifdef TV9
  #ifdef WOOD
  if(tv9.z>0.||e9>30.){vec2 s9=tv9.z>0.?vec2(vLv.x-tv9.z,vLv.y-tv9.z):vLv.xy-.5;if(s9.x<=0.||s9.y>0.)transformed*=0.;vLv.xy=vec2(1.,0.);}
  #else
  if(tv9.z>=vLv.x||tv9.z<vLv.y)transformed*=0.;vLv.xy=vec2(1.,0.);
  #endif
  #endif
  }
  #ifdef WOOD
  if(lv9.w>0.&&lv9.x+lv9.y>0.)if(kLens.w>.5)for(int i=0;i<kWoods;i++)if(distance(instanceMatrix[3].xz,kWood[i].xy)<.05)vLv.z=kWood[i].z;
  #endif
  #endif`, 'varying vec3 vLv;', `
    if(vLv.x<.999||vLv.y>.001){float g9=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(g9>=vLv.x||g9<vLv.y)discard;}`];
// how solid an animal is here. s: 1 solid, 0 gone, 1 to 2: a window round you, in what stands between you and the lens. Above 3: your own body, the window is round the animal you fight (pane in aside.js). U.own is the same number for the plates, which all bodies share
const HOLE = 'float see9(float s){if(s<=1.||kLens.w<.5)return s;vec4 A=kAim;if(s>=3.){A=kFoe;s-=2.;}vec3 p=-vViewPosition;float t=clamp(dot(p,A.xyz)/dot(A.xyz,A.xyz),0.,1.),r=A.w*1.8*mix(.25,1.,t);return mix(1.,max(smoothstep(.55,1.15,length(p-A.xyz*t)/r),smoothstep(.95,1.,t)),s-1.);}';
/* Fire light. glow.js paints all lasting fires from above into kGl (kGb: middle x, middle z, 1 / size, how strong; 0 = nothing burns). Ground and plants read it once a corner: the ground has a corner every metre, and it holds 15 of 16 pictures already. Bodies read it three times a dot and get a bright side towards the fire. fyr9 adds up all light of fire, for the night colours: see end */
const CORNER = /^(land|lawn|hills|leaf|bark|bush|palm|stone)$/, FYRV = `uniform sampler2D kGl;uniform vec4 kGb;varying vec3 vFy;`,
  FYRC = `#include <fog_vertex>
  vFy=vec3(0.);if(kGb.w>0.){vec3 w9=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);vec2 g9=(w9.xz-kGb.xy)*kGb.z+.5;if(max(abs(g9.x-.5),abs(g9.y-.5))<.485){vec4 q9=textureLod(kGl,g9,0.);float l9=max(q9.r,max(q9.g,q9.b)),y9=q9.a/max(l9,1e-3)-w9.y;vFy=q9.rgb*(l9/(l9+.05))/(1.+y9*y9*.16)*kGb.w;}}`,
  FYRB = `if(kGb.w>0.){vec3 w9=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);vec2 g9=(w9.xz-kGb.xy)*kGb.z+.5;if(max(abs(g9.x-.5),abs(g9.y-.5))<.485){vec4 q9=texture2D(kGl,g9);float l9=max(q9.r,max(q9.g,q9.b));if(l9>.003){float y9=q9.a/l9-w9.y,k9=1./(1.+y9*y9*.30);
  vec4 a9=texture2D(kGl,g9+vec2(.012,0.)),b9=texture2D(kGl,g9+vec2(0.,.012));vec2 s9=(vec2(max(a9.r,max(a9.g,a9.b)),max(b9.r,max(b9.g,b9.b)))-l9)/l9;k9*=.30+1.15*max(dot(normal,normalize((viewMatrix*vec4(s9.x*2.2,.22+.25*clamp(y9,-1.,1.),s9.y*2.2,0.)).xyz)),0.);
  fyr9+=q9.rgb*(l9/(l9+.05))*k9*kGb.w*mix(vec3(dot(diffuseColor.rgb,vec3(.34))),diffuseColor.rgb,.5);}}}`;
/* a body that is white hot and cools: everything on it glows, skin, horns, eyes and crystals alike. U.hot: the colour it cools through and how hot it is, U.hotP: its middle and how far that reaches. The light is added and says so in the spare channel, or the night colours turn it blue */
const HEAT = ['uniform vec4 kHot,kHotP;', `
      vec3 ht9=vec3(0.);if(kHot.w>0.){vec3 a9=(viewMatrix*vec4(kHotP.xyz,1.)).xyz+vViewPosition;float d9=length(a9)/kHotP.w;if(d9<1.){vec3 w9=transpose(mat3(viewMatrix))*a9/kHotP.w,c9=kHot.rgb;c9-=.75*min(c9.r,min(c9.g,c9.b));c9/=max(c9.r,max(c9.g,c9.b))+.001;
        float n9=sin(w9.x*17.+sin(w9.y*13.)*1.7)*sin(w9.y*21.-w9.z*12.)*.6+sin(w9.z*29.+w9.x*33.)*sin(w9.y*37.+1.)*.4,f9=pow(max(abs(dot(normalize(nonPerturbedNormal*.72+normal*.28),normalize(vViewPosition))),.001),.7),q9=clamp(kHot.w*1.40-.06-.32*smoothstep(.08,.75,d9)-.15*n9*(1.-.6*kHot.w)-.62*(1.-f9)*(.35+.65*kHot.w),0.,1.);
        ht9=mix(c9*c9*c9*.75,c9*c9*1.35,smoothstep(.10,.36,q9));vec3 h9=mix(vec3(1.,.86,.58),vec3(.72,.92,1.),smoothstep(.2,.5,c9.b-c9.r));ht9=mix(ht9,mix(c9*c9,c9,.6)*1.9,smoothstep(.34,.54,q9));ht9=mix(ht9,mix(c9,h9,.45)*2.9,smoothstep(.52,.74,q9));ht9=mix(ht9,h9*4.4,smoothstep(.72,1.,q9));
        ht9*=smoothstep(0.,.24,q9)*(.56+.44*f9)*smoothstep(1.,.86,d9);diffuseColor.rgb*=1.-.85*smoothstep(.05,.5,q9)*smoothstep(1.,.86,d9);}}`, /* after the parts that set their own glow, such as horns */ `\ntotalEmissiveRadiance+=ht9;`, '\nif(kHot.w>0.&&gl_FragColor.a>.5)gl_FragColor.a=max(gl_FragColor.a,1.+.333*max(ht9.r,max(ht9.g,ht9.b)));'];
export function lit(m, patch, leafy = 0) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { const corner = CORNER.test(m.userData.key || ''), plant = PLANT.has(m.userData.key); /* the key is set after lit(): ask for it here */
    Object.assign(s.uniforms, { kS: U.sky, kSun: U.sun, farMap: U.farMap, farMat: U.farMat, farOn: U.farOn, kTime: U.time, kClear: U.clear, kMe: U.me, kFl: U.fl, kFc: U.flc, kFn: U.fln, kGl: U.gl, kGb: U.gb, kHot: U.hot, kHotP: U.hotP, kLens: U.lens, kAim: U.aim, kFoe: U.foe, kRock: U.rock, kRocks: U.rocks, kWood: U.wood, kWoods: U.woods, ...(m.userData.mist ? { kMist: m.userData.mist } : m.userData.key === 'hard' ? { kMist: U.own } : {}) }); // userData.mist: a number of its own, 1 solid to 0 gone
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + soft(m.userData.key, m.userData.mist || m.userData.key === 'hard')).replace('#include <common>', '#include <common>\nuniform vec4 kLens,kAim,kFoe;' + (m.userData.mist || m.userData.key === 'hard' ? 'uniform float kMist;' : '') + (BARE.has(m.userData.key) || PLANT.has(m.userData.key) || m.userData.key === 'stone' ? '' : HOLE) + (m.userData.key === 'stone' ? 'varying float vMist;' : ''));
    if (m.userData.key === 'stone') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 kRock[6];uniform int kRocks;varying float vMist;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMist=1.;for(int i=0;i<kRocks;i++)if(distance(instanceMatrix[3].xyz,kRock[i].xyz)<.02)vMist=kRock[i].w;'); // one boulder out of many, known by where it stands
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(kFn>.5){vec3 pw=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);for(int i=0;i<2;i++)if(kFl[i].w>0.){vec3 d=kFl[i].xyz-pw;float l2=dot(d,d);if(l2<300.){float w=max(dot(normal,normalize((viewMatrix*vec4(d,0.)).xyz)),0.)*.75+.25,q=1.-l2/300.;q*=q;q*=q;fyr9+=kFc[i]*diffuseColor.rgb*w*kFl[i].w*q/(1.2+l2);}}}
      ${corner ? 'fyr9+=vFy*mix(vec3(dot(diffuseColor.rgb,vec3(.34))),diffuseColor.rgb,.5)' + (m.userData.key === 'lawn' ? '*.62;' : ';') : FYRB}
      reflectedLight.directDiffuse+=fyr9;`);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n#ifdef OPAQUE\ngl_FragColor.a+=.333*max(fyr9.r,max(fyr9.g,fyr9.b));\n#endif'); // the light of a fire keeps its colour at night, see end
    if (corner) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FYRV).replace('#include <fog_vertex>', FYRC);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', FAR + (corner ? 'varying vec3 vFy;' : 'uniform sampler2D kGl;uniform vec4 kGb;') + '\n#include <lights_pars_begin>');
    if (!BARE.has(m.userData.key) && !PLANT.has(m.userData.key) && m.userData.key !== 'stone') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAT[0]).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + HEAT[1]).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + HEAT[2]).replace('#include <dithering_fragment>', '#include <dithering_fragment>' + HEAT[3]);
    if (leafy) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 sv=normalize((viewMatrix*vec4(kSun,0.)).xyz);float th=pow(max(dot(-sv,normalize(vViewPosition)),0.),4.)*1.1+.28*max(dot(-normal,sv),0.);
        reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.15,1.05,.55)*th*${leafy.toFixed(2)}; }`);
    if (patch) patch(s, r);
    if (plant) { s.vertexShader = (WOOD.has(m.userData.key) ? '#define WOOD\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + LV[0]).replace('#include <project_vertex>', LV[1] + '\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LV[2]).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + LV[3]); }
  };
  m.customProgramCacheKey = () => (patch ? patch.toString() : '') + leafy + (m.userData.key || '') + (m.userData.mist ? '~' : '');
  return m;
}

/* Light that is added on top of the picture. It says in the spare channel (alpha, 1 everywhere else) how much light it adds, so that the night colours leave it alone. For materials that add: use this instead of AdditiveBlending */
export const shine = m => { Object.assign(m, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }); m.userData.shine = 1; if (!m.isShaderMaterial) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;gl_FragColor.a=.333*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));'); }; return m; };

/* small helpers for full-screen passes */
const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); quad.frustumCulled = false;
const qs = new T.Scene(); qs.add(quad); const qc = new T.Camera();
const pass = (u, f) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + f });
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...o });

export class Engine {
  constructor(canvas) {
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); R.debug.checkShaderErrors = location.hostname === 'localhost'; /* asking every program for its faults makes the page wait for the graphics card each time: only while we work on the game */
    R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    this.scene = new T.Scene(); this.scene.fog = new T.FogExp2(0xffffff, .0030); this.cam = new T.PerspectiveCamera(58, 1, .12, 3000);
    const s = this.sun = new T.DirectionalLight(0xffb673, 7.2); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 200 }); s.shadow.bias = -.0003; s.shadow.normalBias = .035; s.shadow.radius = 2;
    this.scene.add(s, s.target); this.ratio = Math.min(devicePixelRatio || 1, 1.5); this.high = true;
    this.fx = { frenzy: 0, hurt: 0, blur: 0, fade: 1, sat: 1, night: 0, tone: [1, 1, 1], flash: 0, peril: 0, wide: 0, nt: 1, nup: .6, dusk: 1, dk: 0 };
    this.build(); this.size(); let rs; addEventListener('resize', () => { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); clearTimeout(rs); rs = setTimeout(() => this.size(), 120); });
  }
  air(b) { // the sky, sun and haze of one kind of island
    b.sky.forEach((c, i) => U.sky.value[i].set(...c)); U.gnd.value.set(...b.bounce); U.cloud.value = b.cloud; SUN.set(...b.dir).normalize(); this.sun.color.setHex(b.sun[0]); this.sun.intensity = b.sun[1]; this.scene.fog.density = b.fog; this.scene.environmentIntensity = b.env; Object.assign(this.fx, { tone: b.tone, nt: b.nt || 1, nup: b.nup ?? .6, dusk: b.dusk ?? 1 });
    const old = this.envT, p = new T.PMREMGenerator(this.R); this.envT = p.fromScene(this.env9, .02); this.scene.environment = this.envT.texture; p.dispose(); old?.dispose();
  }
  skyLight(tex) { // the sky itself lights the scene; a warm ground colour stands in for bounced light
    const s = this.env9 = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { sun: U.sun, kS: U.sky, gnd: U.gnd }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY + 'uniform vec3 sun,gnd;varying vec3 d;void main(){vec3 n=normalize(d);vec3 g=gnd*(.75+.5*max(-dot(n.xz,sun.xz),0.));gl_FragColor=vec4(mix(g,min(skyCol(n,sun),vec3(2.2)),smoothstep(-.04,.04,n.y)),1.);}' });
    s.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), m));
    const d = new T.Mesh(new T.SphereGeometry(2400, 64, 40), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: { kS: U.sky, cl: U.cloud, sun: U.sun, t: { value: tex }, time: U.time, night: U.night, stm: U.storm }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: SKY + `uniform vec3 sun;uniform sampler2D t;uniform float time,night,cl,stm;varying vec3 d;float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}void main(){vec3 n=normalize(d);vec3 c=skyCol(n,sun);float el=asin(clamp(n.y,-1.,1.))/.982,u=(atan(n.z,n.x)-atan(sun.z,sun.x))/6.28318+.0835+time*.00004;
        vec3 k=texture2D(t,vec2(fract(u),clamp(el,.012,.995))).rgb*2.;{float du=abs(fract(u-.0835+.5)-.5),sm=smoothstep(.30,.16,el)*smoothstep(.055,.028,du),lo=smoothstep(.13,.02,el);k=mix(k,vec3(1.),max(sm,lo*.85));float L=dot(k,vec3(.3,.45,.25));k=mix(vec3(L),k,L<1.?.30:.75);k=mix(vec3(1.),k,L<1.?.62:1.);}float s=max(max(dot(n,sun),dot(n,vec3(normalize(sun.xz)*.9386,.345).xzy)),0.);c*=mix(vec3(1.),pow(k,vec3(1.9*cl)),smoothstep(1.,.85,el)*smoothstep(-.01,.03,el)*(1.-mix(1.,.75,step(.99,cl))*pow(s,mix(9.,24.,step(.99,cl)))));
        c+=kS[5]*vec3(34.,38.5,40.)*smoothstep(.99962,.99988,dot(n,sun))*(1.-min(night,1.));float al=1.;if(night>.05&&n.y>.02){vec3 g=n*190.,i=floor(g),f=fract(g)-.5;float h=hs(i);c+=vec3(.85,.93,1.)*step(.986,h)*smoothstep(.42,.05,length(f))*(1.1+15.*pow(fract(h*913.),5.))*night*smoothstep(.02,.25,n.y)*(1.-smoothstep(.03,.13,abs(dot(k,vec3(.3333))-1.)))*(.72+.28*sin(time*(1.5+3.*fract(h*77.))+h*900.));}
        if(night>.01){vec3 e1=normalize(cross(vec3(0.,1.,0.),sun)),e2=cross(sun,e1);vec2 q=vec2(dot(n,e1),dot(n,e2))/.0255;float r=length(q),md=acos(clamp(dot(n,sun),-1.,1.)),kn=min(night,1.),dk=.24*smoothstep(.55,.10,length(q-vec2(-.28,.22)))+.20*smoothstep(.40,.05,length(q-vec2(.26,.30)))+.17*smoothstep(.36,.05,length(q-vec2(-.05,-.30)))+.10*smoothstep(.22,.04,length(q-vec2(.42,-.22))),disc=smoothstep(1.,.93,r)*step(0.,dot(n,sun))*kn;vec3 mc=vec3(3.,3.15,3.45)*(1.-dk)*(1.-.22*r*r);
        c+=vec3(1.,1.1,1.3)*(.20*exp(-md*15.)+.05*exp(-md*4.2))*kn*(1.-disc);c=mix(c,mc,disc);al=1.+.335*max(mc.r,max(mc.g,mc.b))*disc;}if(stm>1e-5){float f=1.-exp(-stm*16./(max(n.y,0.)+.02));c=mix(c,skyCol(normalize(vec3(n.x,abs(n.y)*.3+.015,n.z)),sun)*.88,f);al=mix(al,1.,f);}gl_FragColor=vec4(c,al);}` /* in a storm the sky has the colour of the haze, or the far islands stand in front of it like paper */
    })); d.frustumCulled = false; d.renderOrder = 90; /* last of all solid things, only where nothing hides it */ this.dome = d; this.scene.add(d);
  }
  /* one big shadow picture of everything that never moves */
  shade(o) { const l = this.shades ||= new Map(), p = o.userData.key === 'palm', k = o.alphaTest > 0 || p ? o.map : 0, id = p ? 'palm' : k; let m = l.get(id); if (!m) { m = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); if (k) { m.map = k; m.alphaTest = .4; m.colorWrite = true; } if (p) m.onBeforeCompile = o.userData.cut; /* trunk and leaves in one mesh: only the leaves are cut out */ l.set(id, m); } return m; } // kept, so that its shader is too
  bakeShadow(meshes, span) {
    const el = SUN.y, up = Math.max(span * .72, (span * el + 50 * Math.sqrt(1 - el * el)) * 1.1), S = 4096, m = this.far ||= new T.WebGLRenderTarget(S, S, { format: T.RedFormat, depthTexture: new T.DepthTexture(S, S, T.UnsignedShortType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }) /* only the depth is read: one byte of colour, and 16 bits are enough (8 mm a step, the shader allows 47 cm) */, sc = new T.Scene(), c = new T.OrthographicCamera(-span, span, up, -up, 1, 520);
    m.depthTexture.minFilter = m.depthTexture.magFilter = T.NearestFilter; c.position.copy(SUN).multiplyScalar(260); c.lookAt(0, 0, 0); c.updateMatrixWorld(); c.updateProjectionMatrix();
    for (const q of meshes) { const mm = this.shade(q.material); const k = q.isInstancedMesh ? new T.InstancedMesh(q.geometry, mm, q.count) : new T.Mesh(q.geometry, mm); if (q.isInstancedMesh) k.instanceMatrix = q.instanceMatrix.clone(); else { q.updateMatrixWorld(); k.matrixAutoUpdate = false; k.matrix.copy(q.matrixWorld); } k.frustumCulled = false; sc.add(k); }
    if (this.gone) this.gone.length = 0; this.farCam = c; m.scissorTest = false; this.R.setRenderTarget(m); this.R.clear(); this.R.render(sc, c); this.R.setRenderTarget(null); for (const k of sc.children) k.dispose?.();
    U.farMap.value = m.depthTexture; U.farMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.farOn.value = 1;
  }
  /* something that stood here is gone: draw only that part of the shadow picture again, with only what can fall on it. Waits a moment so that things that break together share one go */
  unshade(meshes, x, z, h, r, low = 1) { const q = this.gone ||= []; q.push([x, z, h, r, low]); this.goneOf = meshes; if (q.length === 1) this.goneT = 3; }
  mend() {
    if (!this.gone?.length || !this.far || --this.goneT > 0) return; const m = this.far, S = m.width, M = U.farMat.value, v = V3(), b = [9, 9, -9, -9]; for (const [x, z, h, r, low] of this.gone.splice(0)) for (let i = 0; i < 8; i++) { v.set(x + (i & 1 ? r : -r), h9(x, z) + (i & 2 ? h : -low), z + (i & 4 ? r : -r)).applyMatrix4(M); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); }
    const P = this.mends ||= new Map(), sc = this.mendS ||= new T.Scene(), c = this.farCam, sx = Math.hypot(M.elements[0], M.elements[4], M.elements[8]), sy = Math.hypot(M.elements[1], M.elements[5], M.elements[9]), im = new T.Matrix4(); sc.matrixWorldAutoUpdate = false; for (const k of sc.children) k.visible = false; if (P.size > this.goneOf.length + 4) { const on = new Set(this.goneOf.map(q => q.geometry)); for (const [q, k] of P) if (!on.has(k.geometry)) { sc.remove(k); k.dispose?.(); P.delete(q); } }
    for (const q of this.goneOf) { const g = q.geometry, o = q.material, key = g.uuid + (o.alphaTest > 0 ? 'a' : ''); let k = P.get(key); if (!k) { const mm = this.shade(o); k = q.isInstancedMesh ? new T.InstancedMesh(g, mm, 96) : new T.Mesh(g, mm); k.frustumCulled = false; k.matrixAutoUpdate = false; P.set(key, k); sc.add(k); }
      if (!q.isInstancedMesh) { k.visible = true; continue; } if (!g.boundingSphere) g.computeBoundingSphere(); const R0 = g.boundingSphere.radius + g.boundingSphere.center.length(), A = q.instanceMatrix.array; let n = 0; for (let i = 0; i < q.count && n < 96; i++) { const e = i * 16, s = Math.hypot(A[e], A[e + 1], A[e + 2]) * R0 * 1.1; if (!s) continue; v.set(A[e + 12], A[e + 13], A[e + 14]).applyMatrix4(M); if (v.x + s * sx < b[0] || v.x - s * sx > b[2] || v.y + s * sy < b[1] || v.y - s * sy > b[3]) continue; k.setMatrixAt(n++, im.fromArray(A, e)); } k.count = n; k.visible = n > 0; k.instanceMatrix.needsUpdate = true; }
    const X = Math.max(0, Math.floor((b[0] * .5 + .5) * S) - 2), Y = Math.max(0, Math.floor((b[1] * .5 + .5) * S) - 2), W = Math.min(S, Math.ceil((b[2] * .5 + .5) * S) + 2) - X, H = Math.min(S, Math.ceil((b[3] * .5 + .5) * S) + 2) - Y; if (W <= 0 || H <= 0) return; m.scissorTest = true; m.scissor.set(X, Y, W, H); const a = this.R.shadowMap.autoUpdate; this.R.shadowMap.autoUpdate = false; this.R.setRenderTarget(m); this.R.render(sc, c); this.R.setRenderTarget(null); this.R.shadowMap.autoUpdate = a; m.scissorTest = false;
  }
  build() {
    const N = { value: null }, res = this.res = { value: new T.Vector2() }, ip = { value: new T.Matrix4() }, pr = { value: new T.Matrix4() }; this.ip = ip; this.pr = pr;
    const Z = 'uniform sampler2D dep;uniform mat4 ip;vec3 at(vec2 u){vec4 p=ip*vec4(vec3(u,texture2D(dep,u).r)*2.-1.,1.);return p.xyz/p.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
    this.p = {
      ao: pass({ dep: { value: null }, ip, pr, res }, Z + `uniform mat4 pr;uniform vec2 res;void main(){float z=texture2D(dep,v).r;if(z>=.99999){gl_FragColor=vec4(1.,1e4,0.,1.);return;}vec3 P=at(v);vec2 e=2./res;
        vec3 l=at(v-vec2(e.x,0.)),r=at(v+vec2(e.x,0.)),d=at(v-vec2(0.,e.y)),u=at(v+vec2(0.,e.y));vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,dy=abs(u.z-P.z)<abs(P.z-d.z)?u-P:P-d;vec3 n=normalize(cross(dx,dy));
        float R=mix(.55,1.6,smoothstep(4.,40.,-P.z)),a=ign(gl_FragCoord.xy)*6.283,o=0.;for(int i=0;i<12;i++){float t=(float(i)+.5)/12.,g=a+float(i)*2.4;vec2 k=vec2(cos(g),sin(g))*sqrt(t)*R*pr[1][1]*.5/-P.z;k.x*=res.y/res.x;vec3 q=at(v+k)-P;float D=dot(q,q);o+=max(dot(q,n)-.02*-P.z*.12-.012,0.)/(D+.02)*smoothstep(R*R*1.6,0.,D);}
        gl_FragColor=vec4(clamp(1.-o*R*.34,0.,1.),-P.z,0.,1.);}`),
      blur: pass({ t: N, dir: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 dir;void main(){vec2 c=texture2D(t,v).rg;float s=c.r,w=1.;for(int i=1;i<4;i++)for(int k=-1;k<2;k+=2){vec2 q=texture2D(t,v+dir*float(i*k)).rg;float g=exp(-float(i*i)*.12)*step(abs(q.g-c.g),.06*c.g+.05);s+=q.r*g;w+=g;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`),
      down: pass({ t: N, px: { value: new T.Vector2() }, first: { value: 0 } }, `uniform sampler2D t;uniform vec2 px;uniform float first;vec4 g(vec2 o){vec4 c=texture2D(t,v+o*px);if(!(dot(c,c)<1e9))c=vec4(0.);c=min(c,vec4(40.));if(first>.5){c.a=3.*max(c.a-1.004,0.);float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,2.6,l)/(1.+l*.05);}return c;}void main(){vec4 c=g(vec2(0.))*.25+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;gl_FragColor=c;}`),
      up: pass({ t: N, b: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t,b;uniform vec2 px;void main(){vec4 c=vec4(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture2D(t,v+vec2(x,y)*px)*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=texture2D(b,v)+c/16.*1.05;}`),
      ray: pass({ t: N, dep: { value: null }, sp: { value: new T.Vector3() }, asp: { value: 1 }, first: { value: 1 }, len: { value: 1 } }, `uniform sampler2D t,dep;uniform vec3 sp;uniform float asp,first,len;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
        vec3 g(vec2 u){if(first<.5)return texture2D(t,u).rgb;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);float s=step(.99999,texture2D(dep,u).r);vec2 d=(u-sp.xy)*vec2(asp,1.);return min(texture2D(t,u).rgb,vec3(3.))*s*exp(-dot(d,d)*9.);}
        void main(){vec2 d=(sp.xy-v)*len/16.;vec2 u=v+d*ign(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.,k=0.;for(int i=0;i<16;i++){c+=g(u)*w;k+=w;w*=.94;u+=d;}gl_FragColor=vec4(c/k,1.);}`),
      end: pass({ t: N, ao: { value: null }, bl: { value: null }, ry: { value: null }, rayK: { value: 0 }, haze: U.haze, time: U.time, asp: { value: 1 }, fr: { value: 0 }, hurt: { value: 0 }, hd: { value: new T.Vector3() }, hole: { value: new T.Vector4(0, 0, 0, 0) }, blr: { value: 0 }, fade: { value: 1 }, sat: { value: 1 }, night: U.night, tone: { value: new T.Vector3(1, 1, 1) }, flash: { value: 0 }, pe: { value: new T.Vector3() }, sp: { value: new T.Vector3() }, dusk: { value: 0 }, nup: { value: .6 }, tn: { value: new T.Vector2(1, 1) }, Ln: { value: 0 }, La: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, Lb: { value: Array.from({ length: 6 }, () => new T.Vector4()) } }, `
        uniform vec4 La[6],Lb[6];uniform vec2 tn;uniform float Ln,dusk,nup;uniform sampler2D t,ao,bl,ry;uniform vec3 hd;uniform vec4 hole;uniform float haze,rayK,time,asp,fr,hurt,blr,fade,sat,night,flash;uniform vec3 pe;uniform vec3 tone;
        vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
        void main(){vec2 c0=v-.5,w9=v;if(hole.w>0.){vec2 d9=(v-hole.xy)*vec2(asp,1.);float r9=length(d9),q9=r9/hole.z;w9+=d9/max(r9,1e-4)/vec2(asp,1.)*-.030*hole.w*smoothstep(.9,1.25,q9)*exp(-(q9-1.)*.9);}vec3 c;if(blr>.002){c=vec3(0.);float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<10;i++)c+=texture2D(t,w9-c0*blr*(float(i)+jt)/10.*dot(c0,c0)*5.).rgb;c/=10.;}else c=texture2D(t,w9).rgb;
        if(!(dot(c,c)<1e9))c=vec3(.02);vec2 A=texture2D(ao,v).rg;float o=mix(A.r,1.,smoothstep(mix(60.,7.,haze),mix(160.,22.,haze),A.g));{float a9=texture2D(t,w9).a;o=mix(o,1.,clamp(max(3.*(a9-1.004),100.*(.99-a9)),0.,1.));}/* light that is added, whole leaves (above 1 by day, .98 at night), and their half covered edges (below 1): no shade */c*=mix(vec3(o),vec3(1.),vec3(.10,.05,.0)*(1.-o));
        float n8=clamp(night,0.,1.);vec4 b8=texture2D(bl,v);float m8=max(max(b8.r,max(b8.g,b8.b)),1e-4),w8=n8*clamp(b8.a/m8,0.,1.);c+=b8.rgb*.055*(1.-w8);c+=texture2D(ry,v).rgb*rayK*vec3(1.,.78,.5);
        c*=.86*tone;if(dusk>.003)c*=mix(vec3(1.),mix(vec3(.94,.80,1.16),vec3(1.34,.86,.60),smoothstep(.10,.75,dot(c,vec3(.2126,.7152,.0722)))),dusk);if(night>.003){vec3 raw=c;float L=dot(c,vec3(.2126,.7152,.0722)),mx=max(c.r,max(c.g,c.b)),hot=smoothstep(1.6,6.,mx);vec3 nc=mix(vec3(L),c,.42)*vec3(.21,.31,.55)*1.12;nc=mix(nc,mix(vec3(L)*vec3(.5,.62,.85),c*.8,smoothstep(.35,.8,(mx-min(c.r,min(c.g,c.b)))/max(mx,.01))),hot);float up7=1.+nup*exp(-L*9.)*(1.-smoothstep(.55,.85,(mx-max(min(c.r,min(c.g,c.b)),0.))/max(mx,.001)));nc*=up7;c=mix(c,nc,min(night,1.))*(1.-.55*max(0.,night-1.));float lit9=3.*max(texture2D(t,v).a-1.004,0.);if(lit9>0.){float lm=lit9*.86*max(tone.r,max(tone.g,tone.b));vec3 W=vec3(1.,.60,.34),q9=raw/W,s9=(raw-lm)/W,e9=raw-W*clamp(max(s9.r,max(s9.g,s9.b)),0.,min(q9.r,min(q9.g,q9.b)));e9=mix(e9,raw,smoothstep(.45,.75,lm/max(max(raw.r,max(raw.g,raw.b)),.001)));e9*=min(1.,lm/max(max(e9.r,max(e9.g,e9.b)),.001));vec3 g9=mix(vec3(dot(e9,vec3(.2126,.7152,.0722))),e9,.42)*vec3(.21,.31,.55)*1.12*up7;c+=mix(e9*.72-g9,max(raw*.72-c,vec3(0.))*min(1.,lit9*2.),hot)*min(night,1.);}
          c.b-=c.b*.40*clamp((raw.r-raw.b)*6.,0.,1.)*min(1.,lit9*3.)*n8;if(w8>.001)c+=m8*pow(max(b8.rgb/m8,vec3(0.)),vec3(.62))*.070*w8; /* the glow round fire keeps its colour at night, and what fire lights up does not turn pink */
          if(Ln>.5){vec3 d9=normalize(vec3(c0*2.*tn,-1.)),f9=vec3(0.);float L9=A.g/-d9.z;for(int i=0;i<6;i++){float R9=Lb[i].a;if(R9<=0.)continue;vec3 q9=La[i].xyz;float b9=dot(q9,d9),k9=max(dot(q9,q9)-b9*b9,0.),h9=sqrt(k9+La[i].w*La[i].w);f9+=Lb[i].rgb*(atan((L9-b9)/h9)+atan(b9/h9))/h9*pow(max(1.-k9/(R9*R9),0.),2.);}c+=f9*n8;}} /* the air round a fire: how much of its light lies along the line of sight has an exact formula */
        c=mix(c,c*vec3(1.18,.92,.72)+vec3(.03,.008,.0),fr);
        c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10*sat);c=mix(c,c*c*(3.-2.*c),.20);c=pow(max(c,0.),vec3(.97,1.,1.03));if(pe.z>.002){float e9=smoothstep(.22,1.05,length(c0*vec2(1.60,1.84)));c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.90,.80,1.20)+vec3(.022,.008,.050),pe.z*(.07+.66*e9));} /* slow time: the edges lose their colour and turn a little violet */
        float vg=dot(c0*vec2(asp*.62,1.),c0*vec2(asp*.62,1.));c*=1.-.45*smoothstep(.14,.85,vg);c=mix(c,vec3(.42,.02,.0),hurt*smoothstep(.05,.42,vg));if(pe.x>.001){vec2 p9=c0*c0*4.;p9*=p9;float d9=pow(p9.x*p9.x*p9.x+p9.y*p9.y*p9.y,1./12.)+.022*sin(c0.x*17.+2.)*sin(c0.y*13.+1.),b9=smoothstep(.70-.10*pe.y,1.07,d9);b9*=.35+.65*b9;c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.50,.085,.07)+vec3(.062,.004,.004)*(1.-.62*min(night,1.)),min(1.,b9*pe.x*3.2));}if(hd.z>.003){vec2 e9=c0*vec2(asp,1.);float l9=max(length(e9),1e-3);vec2 n9=e9/l9;float b9=.5*min(asp/max(abs(n9.x),1e-3),1./max(abs(n9.y),1e-3)),u9=smoothstep(.50,.97,l9/mix(b9,.5,.20*n9.x*n9.x))*mix(1.,1.15,hd.y<0.?-hd.y:0.);float k9=min(1.,hd.z*smoothstep(.45,.92,dot(n9,hd.xy))*u9);c=c*mix(vec3(1.),vec3(.95,.10,.06),k9)+vec3(.16,.0,.0)*k9;}
        c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(mix(c*fade,vec3(1.),flash),1.);}`)
    };
  }
  size() {
    const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.ratio); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const W = Math.max(2, Math.floor(w * this.ratio)), H = Math.max(2, Math.floor(h * this.ratio)); this.W = W; this.H = H; for (const k in this.t || {}) [].concat(this.t[k]).forEach(x => x.dispose());
    const main = rt(W, H, { depthBuffer: true, samples: this.high ? 4 : 0, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }); const h2 = [W >> 1, H >> 1], b = []; for (let i = 1; i < 7; i++) b.push(rt(Math.max(2, W >> i), Math.max(2, H >> i)));
    const two = { format: T.RGFormat }; /* shade and distance */ this.t = { main, ao: rt(...h2, two), ao2: rt(...h2, two), b, u: b.slice(0, -1).map(x => rt(x.width, x.height)), r1: rt(W >> 2, H >> 2), r2: rt(W >> 2, H >> 2) }; this.res.value.set(W, H);
  }
  run(m, out) { quad.material = m; this.R.setRenderTarget(out); this.R.render(qs, qc); }
  /* The graphics card builds its programs beside the page, all at once, and the page stays alive while it waits for them. Without this the first picture builds them one after the other and the page stands still. say(k): how many are ready, 0 to 1 */
  async ready(say) {
    const { R, p, t } = this; for (const k in p) { quad.material = p[k]; R.setRenderTarget(k === 'end' ? null : t.main); R.compile(qs, qc); } R.setRenderTarget(t.main); R.compile(this.scene, this.cam); R.setRenderTarget(null); /* the target matters: the colour space is part of a program */
    const l = R.info.programs || [], t0 = performance.now(); for (;;) { let n = 0; for (const q of l) if (q.isReady()) n++; say?.(l.length ? n / l.length : 1); if (n >= l.length || performance.now() - t0 > 4e4) return; await new Promise(f => setTimeout(f, 40)); }
  }
  render() {
    if (this.blind) return; const { R, scene, cam, t, p } = this; R.info.reset(); this.plants?.(cam); /* sorted for exactly this picture, see grove.js */ this.mend(); this.marks?.(); this.fires?.(R); R.setRenderTarget(t.main); R.clear(); U.lens.value.w = this.fx.lens || 0; R.render(scene, cam); U.lens.value.w = 0; R.shadowMap.autoUpdate = false;
    this.ip.value.copy(cam.projectionMatrixInverse); this.pr.value.copy(cam.projectionMatrix); const dep = t.main.depthTexture;
    p.ao.uniforms.dep.value = dep; this.run(p.ao, t.ao); const B = p.blur.uniforms; B.t.value = t.ao.texture; B.dir.value.set(1.3 / t.ao.width, 0); this.run(p.blur, t.ao2); B.t.value = t.ao2.texture; B.dir.value.set(0, 1.3 / t.ao.height); this.run(p.blur, t.ao);
    const D = p.down.uniforms; let src = t.main; t.b.forEach((x, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.first.value = i ? 0 : 1; this.run(p.down, x); src = x; });
    const Q = p.up.uniforms; for (let i = t.u.length - 1; i >= 0; i--) { Q.t.value = src.texture; Q.b.value = t.b[i].texture; Q.px.value.set(1 / src.width, 1 / src.height); this.run(p.up, t.u[i]); src = t.u[i]; }
    const s = U.sun.value.clone().multiplyScalar(1000).add(cam.position).project(cam), f = U.sun.value.dot(cam.getWorldDirection(new T.Vector3())), k = f > 0 ? Math.min(1, f * 1.6) * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) * 1.1) : 0, r = p.ray.uniforms; r.sp.value.set(s.x * .5 + .5, s.y * .5 + .5, 0); r.asp.value = cam.aspect;
    if (k > 0) { r.dep.value = dep; r.t.value = t.b[0].texture; r.t.value = t.main.texture; r.first.value = 1; r.len.value = .8; this.run(p.ray, t.r1); r.t.value = t.r1.texture; r.first.value = 0; r.len.value = .16; this.run(p.ray, t.r2); }
    const e = p.end.uniforms, F = this.fx; e.t.value = t.main.texture; e.ao.value = t.ao.texture; e.bl.value = t.u[0].texture; e.ry.value = t.r2.texture; e.rayK.value = k * .62 * (1 - .65 * Math.min(1, F.night)); e.asp.value = cam.aspect; e.fr.value = F.frenzy; e.hurt.value = F.hurt; if (F.dir) e.hd.value.set(...F.dir); if (F.hole && F.hole[4]-- > 0) e.hole.value.set(F.hole[0], F.hole[1], F.hole[2], F.hole[3]); else e.hole.value.w = 0; e.blr.value = F.blur; e.fade.value = F.fade; e.sat.value = F.sat; { const q = 1 + (F.nt - 1) * Math.min(1, F.night); e.tone.value.set(F.tone[0] * q, F.tone[1] * q, F.tone[2] * q); } e.nup.value = F.nup; e.dusk.value = F.dusk * F.dk; { const h = Math.tan(cam.fov * Math.PI / 360); e.tn.value.set(h * cam.aspect, h); e.Ln.value = F.air && this.high && F.night > .02 ? 1 : 0; if (e.Ln.value) U.fl.value.forEach((l, i) => { const a = e.La.value[i], c = U.flc.value[i], k = l.w * .0023; e.Lb.value[i].set(c.x * k, c.y * k, c.z * k, l.w > 0 ? 10 : 0); q9.set(l.x, l.y, l.z).applyMatrix4(cam.matrixWorldInverse); a.set(q9.x, q9.y, q9.z, .7); }); } e.flash.value = F.flash; e.pe.value.set(F.peril, F.wide, F.slow || 0); U.night.value = F.night; this.run(p.end, null); R.shadowMap.autoUpdate = true;
  }
  follow(p) { const s = this.sun, k = 22 * 2 / 2048 * 8, q = V3(Math.round(p.x / k) * k, p.y, Math.round(p.z / k) * k); s.target.position.copy(q); s.position.copy(q).addScaledVector(U.sun.value, 110); }
}
const V3 = (x, y, z) => new T.Vector3(x, y, z), q9 = V3(0, 0, 0);
let h9 = () => 0; export const groundOf = f => { h9 = f; };
