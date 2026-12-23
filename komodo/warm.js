// Draws one of everything that first shows up in the middle of play, once, while still loading.
// The graphics card builds a shader the first time it needs one, and that freezes a frame. Three.js also throws a
// shader away when the last material using it is disposed, so the samples here are never disposed.
import * as T from 'three';
import { lit } from './engine.js';
import { Body } from './beasts.js';
import { dress } from './gear.js';
import { shape, PATHS } from './shapes.js';
import { egg } from './nest.js';
import { prep } from './evo/hydra.js';
import { fresh } from './evo/genes.js';
import { Car, outfit } from './elite.js';
const keep = [];
export default function warm(E, fx) {
  const t0 = performance.now(), box = new T.Group(), ball = new T.IcosahedronGeometry(.1, 1), add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; box.add(q); return q; }, bodies = [], was = [];
  try {
    const body = (kind, eaten) => { const b = new Body(kind); if (eaten) b.eat(.5); box.add(b.g); bodies.push(b); return b; };
    // one of each kind of skin: komodo, striped tiger, four legs, bird, ape. Whole and eaten are different shaders
    for (const kind of ['komodo', 'tiger', 'boar', 'chicken', 'ape']) { body(kind); body(kind, true); }
    for (const [a, b] of [['storm', 'ember'], ['venom', 'void'], ['beast', 'spirit'], ['frost', 'spirit']]) dress(body('komodo'), { [a]: 3, [b]: 3 });
    for (const id of [...Object.keys(PATHS), 'naga', 'colossus']) shape(body('komodo'), id, 1, id === 'hydra' ? 3 : 1);
    prep(bodies[0].j9);
    // every part an evolution can grow, once
    for (const [id, wings, crown, back, tail] of [['raptor', 'feather', 'mane', 'quills', 'blade'], ['drake', 'leather', 'horns', 'sail', 'stinger'], ['hydra', 'leather', 'hood', 'sacs', 'fan'], ['goliath', 'feather', 'tusk', 'plates', 'club'], ['raptor', 'feather', 'crest', 'plume', 'fan'], ['goliath', 'leather', 'antler', 'quills', 'club'], ['goliath', 'leather', 'bull', 'sail', 'blade']]) {
      const g = fresh(); Object.assign(g.on, { wings, crown, back, tail }); for (const s in g.on) { g.tier[s] = 2; g.line[s] = 'fang'; } const b = body('komodo'); shape(b, id, .86, id === 'hydra' ? 3 : 1, g, new T.Color(1, .5, .2), 3); b.lizard(.016, { time: 0, mv: 0, speed: 0 }); b.lizard(.016, { time: .1, mv: 0, speed: 0 }); }
    for (const [role, kind] of [['robo', 'exo'], ['wizard', 'wizard']]) outfit({ role, sp: 'ember', body: body(kind) });
    const car = new Car(); box.add(car.g); keep.push(car);
    const shot = fx.thing(ball, [1, 1, 1]); box.add(shot); // every spit, orb and rocket shares this one
    const e1 = egg('venom', 0), e2 = egg('void', 2); e2.material.userData.key = 'egg'; box.add(e1, e2); // nest eggs, pod eggs
    const beam = new T.BufferGeometry(); beam.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); beam.setAttribute('color', new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    add(beam, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); // the light over a pod
    add(ball, lit(new T.MeshStandardMaterial({ roughness: .5 }))); add(ball, lit(new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide }))); // scraps, shells
    add(ball, new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false })); // the white body while evolving
    keep.push(...box.children);
    // show everything, hidden or out of view, for one real frame: shadows and texture uploads only happen on a draw
    E.scene.add(box); E.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.count]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; });
    E.R.setRenderTarget(E.t.main); E.R.compile(E.scene, E.cam); // the target matters: the colour space is part of a shader
    const ray = E.p.ray.uniforms; ray.dep.value = E.t.main.depthTexture; ray.t.value = E.t.b[0].texture; E.run(E.p.ray, E.t.r1); // sun rays, only drawn when the sun is in view
    E.render();
  } catch (e) { console.warn('warm up skipped', e); }
  for (const [o, visible, culled, count] of was) { o.visible = visible; o.frustumCulled = culled; if (count !== undefined) o.count = count; }
  E.scene.remove(box); for (const b of bodies) b.g.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
  E.R.setRenderTarget(null); E.render();
  return Math.round(performance.now() - t0);
}
