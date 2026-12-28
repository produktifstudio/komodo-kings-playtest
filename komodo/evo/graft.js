// Puts the parts of eaten animals on a komodo body. A part is drawn once at full size and shared by every body that wears it.
//
// A part lives in komodo/evo/parts/*.js and looks like this:
//   export const antler = { slot: 'crown', grow(p) { p.mesh('head', 'antlerL', () => geometry, material, [x, y, z], size, [rx, ry, rz]); p.live((t, a) => { }); } };
// Positions are in the plain komodo, nose at +z, feet on y = 0, in metres (head joint 0,.41,.93, chest 0,.36,.42, tail tip 0,.07,-1.62). The body's own
// proportions are applied by the bone, so a part follows a long neck or a fat tail by itself.
//   p.k     .3 .. 1.15  how grown up the body is. Multiply sizes with it: a nub on a Juvenile, huge on an Elder Dragon
//   p.tier  1 .. 3      how often this bloodline was fed again. More points, more layers, more spread
//   p.c     THREE.Color of the strongest element (storm, ember ...) or null. A hint in tips and membranes, never the whole part
//   p.top(z, x) height of the skin on the back at z    p.body: goliath | raptor | hydra | drake | null
import * as T from 'three';
import { top } from '../gear.js';
import { BASE, SLOTS } from './genes.js';
import { roof } from './flesh.js';
import * as wings from './parts/wings.js';
import * as horn from './parts/horn.js';
import * as soft from './parts/soft.js';
import * as skin from './parts/skin.js';
import * as armor from './parts/armor.js';
import * as steel from './parts/helm.js';
export const PARTS = { ...wings, ...horn, ...soft, ...skin, ...armor, helm: steel.helm };
const pool = {}, geo = (key, make) => pool[key] ||= make();
export function graft(b, genes, id, k, c = null) {
  const own = BASE[id] || {};
  for (const slot of SLOTS) {
    const mine = genes?.on[slot], part = mine || own[slot], P = PARTS[part], up = genes?.bud9?.[slot]; if (!P || up === 0) continue; const tier = Math.min(id === 'hydra' && part === 'antler' || id === 'goliath' && part === 'tusk' ? 2 : 3, mine ? genes.tier[slot] || 1 : 1), // the widest antlers of neighbouring heads would cross, and the longest tusks hide a Goliath's face
       size = genes?.nub === slot ? k * genes.nubK : (mine || up && part === 'leather' && k > .6 ? k : k * .75) * (up ?? 1); // the small part a breed is born with stays small
    (b.wears ||= {})[slot] = part; if (genes?.lvl9) b.wears.lvl9 = 1;
    P.grow({ b, k: size, tier, c, body: id, slot, top: (z, x = 0) => b.mesh.geometry.attributes.paint ? roof(b.mesh.geometry, z, x) : top('komodo', z, x), live: f => b.organs.push(f),
      mesh(bone, key, make, mat, at = [0, 0, 0], s = 1, r = [0, 0, 0]) { const m = new T.Mesh(geo(part + key, make), mat); m.castShadow = true; return this.add(bone, m, at, s, r); },
      add(bone, o, at = [0, 0, 0], s = 1, r = [0, 0, 0]) { const q = b.rest0[bone]; o.position.set(at[0] - q.x, at[1] - q.y, at[2] - q.z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.set(r[0], r[1], r[2], 'YXZ'); b.b[bone].add(o); b.limbs.push(o); return o; } });
  }
}
