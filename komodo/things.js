// Guns, blades and the staff: shapes without bones, made by tools/people/arms.py, all on one picture. The grip is at 0. kit.js fills THINGS while loading.
// The third picture holds: red how bright a spot glows, green how rough it is, blue how much metal. A standard material reads green and blue by itself.
import * as T from 'three';
import { lit } from './engine.js';
export const THINGS = {}; // name: { geo, tex, map, nmap, mmap, muz }
const M = {};
/* mist: things that turn to haze with their owner (Jaka) share one number for it, and need a material of their own */
export const skin = (t, mist) => M[t.tex + (mist ? '~' : '')] ||= (() => { const m = lit(new T.MeshStandardMaterial({ map: t.map, normalMap: t.nmap, roughnessMap: t.mmap, metalnessMap: t.mmap, roughness: 1, metalness: 1, envMapIntensity: 1.3 }), s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', 'radiance=mix(radiance,vec3(dot(radiance,vec3(.3,.59,.11))),.7*metalnessFactor);\n#include <lights_fragment_end>'); }); m.userData.key = 'thing'; if (mist) m.userData.mist = mist; return m; })();
export const thing = (name, mist) => { const t = THINGS[name]; if (!t) return null; const q = new T.Mesh(t.geo, skin(t, mist)); q.castShadow = q.receiveShadow = true; return q; };
/* one of the outfits a person has: another hat, another scarf */
export const dressed = B => { const l = B.j9.looks; if (l) B.mesh.geometry = l[Math.random() * l.length | 0]; };
export const warm = () => { const t = Object.values(THINGS)[0]; return t ? [thing(t.name)] : []; };
