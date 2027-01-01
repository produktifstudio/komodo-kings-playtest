// The adults you meet, and the five Kings. Each one has its own body, skin, name and way of fighting.
import * as T from 'three';
import { lit } from './engine.js';
import { weld } from './gear.js';
import { rnd } from './island.js';
import { royal as iris9 } from './gaze.js';
/* pat: 1 bands, 2 rings, 3 pale belly with a dark back, 4 old scars, 5 dark head and tail. mv: how often it uses each attack (1 is normal). from: the first form that meets it */
export const BREEDS = {
  plain: { name: 'Adult komodo', from: 0, size: [1.10, 1.22], tint: [.78, .74, .66], pat: [3, .12, .10, .08], mv: {}, eye: 0x2a1c0c },
  runner: { name: 'Banded Runner', from: 0, size: [1.04, 1.14], tint: [.62, .60, .56], pat: [1, .92, .40, .06], path: 'raptor', pk: .42, hp: .85, run: 1.18, mv: { pounce: 2.4, hop: 2, slam: 0, feint: 2 }, eye: 0xd9a020 },
  ring: { name: 'Ringback', from: 0, size: [1.14, 1.26], tint: [.70, .86, .74], pat: [2, .40, .86, .78], mv: { tail: 3, snap: .7, roll: 1 }, eye: 0x9ab83a },
  scar: { name: 'Old Scar', from: 2, size: [1.30, 1.42], tint: [.92, .82, .74], pat: [4, .72, .34, .30], path: 'goliath', pk: .38, hp: 1.35, run: .88, mv: { slam: 2.6, snap: 1.4, hop: 0, pounce: .6 }, eye: 0xc8c4b4 },
  night: { name: 'Nightskin', from: 1, size: [1.12, 1.22], tint: [.24, .24, .30], pat: [5, .50, .06, .05], path: 'raptor', pk: .8, run: 1.12, mv: { feint: 5, hop: 2, slam: 0, pounce: 1.6 }, eye: 0xff3a1c, lit: 1.6 },
  iron: { name: 'Ironback', from: 2, size: [1.28, 1.40], tint: [.66, .62, .60], pat: [3, .20, .13, .10], path: 'goliath', pk: 1, hp: 1.5, run: .92, mv: { charge: 4, slam: 2, hop: 0, tail: 1.2 }, eye: 0xd98a20 },
  mouths: { name: 'Two-Mouth', from: 2, size: [1.16, 1.28], tint: [.46, .80, .42], pat: [2, .10, .20, .07], path: 'hydra', pk: .9, hp: 1.1, mv: { snap: 2.2, roll: 2.4, pounce: .7 }, eye: 0xe8e040, lit: .7 },
  wing: { name: 'Redwing', from: 2, size: [1.18, 1.30], tint: [1.10, .40, .30], pat: [1, .16, .05, .05], path: 'drake', pk: .9, mv: { gust: 3, pounce: 3, slam: .5 }, eye: 0xffb030, lit: .8 },
  pale: { name: 'Pale Widow', from: 3, size: [1.16, 1.26], tint: [2.5, 2.3, 2.2], pat: [5, .62, .30, .34], path: 'raptor', pk: .55, hp: 1.15, run: 1.1, mv: { roll: 3, feint: 3, snap: 1.4 }, eye: 0xff1c2a, lit: 1.8 } };
export const KINGS = [
  { name: 'The Bone King', line: 'He runs you down. Let him hit a rock', size: 1.80, tint: [1.55, 1.40, 1.16], pat: [4, .26, .12, .10], path: 'goliath', pk: 1.1, fams: ['beast', 'ember'], mv: { charge: 1.4, slam: 2, tail: 1.6, hop: 0, feint: 0 }, eye: 0xff5a1c, lit: 2 },
  { name: 'The Storm King', line: 'When his wings open, shoot him or dash into the wind', size: 1.74, tint: [.40, .50, .78], pat: [1, .10, .16, .34], path: 'drake', pk: 1.1, fams: ['storm', 'void'], mv: { gust: 3, pounce: 2.6, slam: 1 }, eye: 0x7fe0ff, lit: 2.4 },
  { name: 'The Rot King', line: 'Three bites. Be gone for the last one', size: 1.76, tint: [.50, .74, .34], pat: [2, .10, .16, .05], path: 'hydra', pk: 1.1, heads: 3, soft: .6, fams: ['venom', 'void'], mv: { snap: 2.4, roll: 2.6, tail: 1.6 }, eye: 0xd4ff4a, lit: 2 },
  { name: 'The Pale King', line: 'He bites from the side. Dash at the last moment', size: 1.70, tint: [2.5, 2.6, 2.9], pat: [5, .30, .42, .66], path: 'raptor', pk: 1.1, soft: .75, fams: ['frost', 'spirit'], run: 1.1, mv: { feint: 5, pounce: 2, roll: 1.4, slam: .5 }, eye: 0xa8f0ff, lit: 2.4 },
  { name: 'The Hollow King', line: 'He sinks into the ground. Go to the hole that glows', size: 1.78, tint: [.30, .24, .46], pat: [2, .55, .10, .62], path: 'raptor', pk: 1.2, fams: ['void', 'spirit'], from: 2, run: 1.05, mv: { pounce: 2.2, tail: 1.8, feint: 2, slam: 1.2 }, eye: 0xffb648, lit: 3 } ];
/* who may come on this island: the first one knows four, the fifth waits further out. From there on he is always one of the three */
export const order = world => { const l = [0, 1, 2, 3].sort(() => rnd() - .5); if (world > 1) l.splice(world === 2 ? 1 : rnd(3) | 0, 0, 4); return l; };
export const NEED = 3;
/* which adult walks in next: never one that is already here, and the newest ones first */
export function pick(form, alive) { const here = new Set(alive.filter(b => !b.dead && b.state !== 'gone').map(b => b.breed)), l = Object.keys(BREEDS).filter(k => BREEDS[k].from <= form && !here.has(k)), n = l.filter(k => BREEDS[k].from === Math.min(form, 3) || BREEDS[k].from === Math.min(form, 3) - 1), q = n.length && rnd() < .65 ? n : l; return q[Math.random() * q.length | 0] || 'plain'; }
export function opts(id) { const B = BREEDS[id]; return { breed: id, size: rnd(...B.size), tint: B.tint.map(v => v * rnd(.92, 1.08)), path: B.path, pk: B.pk, hp: B.hp }; }
export const royal = (k, rank) => { const B = KINGS[k]; return { king9: k, rank, size: B.size + .06 * rank, tint: B.tint, path: B.path, pk: B.pk, heads: B.heads, mut: B.fams[0], mut2: B.fams[1] }; };
const eyes = {}, eyeM = (c, k) => eyes[c + '|' + k] ||= lit(new T.MeshStandardMaterial({ color: c, roughness: .08, envMapIntensity: 2, ...(k ? { emissive: c, emissiveIntensity: k } : {}) }));
let gold; const cone = new T.ConeGeometry(1, 1, 7).translate(0, .5, 0);
export const look9 = (y, c, k) => { const g = y.eyes[0].geometry, m = g.attributes.color ? iris9(c, k) : eyeM(c, k); for (const e of y.eyes) e.material = m; for (const w of y.twins) for (const e of w.B.head.children) if (e.geometry === g) e.material = m; };
export function wear(b, o) {
  const B = o.breed ? BREEDS[o.breed] : KINGS[o.king9], y = b.body; b.breed = o.breed; b.moves = B.mv; b.title = B.name; b.legs9 = B.run || 1; y.u.pat.value.set(B.pat[1], B.pat[2], B.pat[3], B.pat[0]); look9(y, B.eye, B.lit || 0);
  if (o.king9 === undefined) return; b.rank = o.rank; b.king9 = o.king9; b.line9 = B.line; b.soft = B.soft; b.spells = B.fams; // a crown that grew out of the skull
  gold ||= lit(new T.MeshStandardMaterial({ color: 0xd9a53a, roughness: .28, metalness: .85, envMapIntensity: 1.6, emissive: 0x7a4408, emissiveIntensity: .35 })); const r = y.rest0.head, L = []; for (let i = -3; i <= 3; i++) { const a = i * .42, h = .20 - Math.abs(i) * .026; L.push([cone, new T.Matrix4().compose(new T.Vector3(Math.sin(a) * .098, .452 - .05 * (1 - Math.cos(a)) - r.y, .952 - Math.cos(a) * .028 - r.z), new T.Quaternion().setFromEuler(new T.Euler(-.62, 0, -a * .75, 'YXZ')), new T.Vector3(.017, h, .017))]); } const q = new T.Mesh(weld('crown', L), gold); q.castShadow = true; y.b.head.add(q); b.crown9 = q;
}
