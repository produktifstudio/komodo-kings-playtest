// Draws one of everything that first shows up in the middle of play, once, while still loading.
// The graphics card builds a shader the first time it needs one, and that freezes a frame. Three.js also throws a
// shader away when the last material using it is disposed, so the samples here are never disposed.
import * as T from 'three';
import { lit, shine } from './engine.js'; import { sample as light } from './pods.js';
import { Body, KIN } from './beasts.js';
import { soles } from './gait.js';
import { girth } from './life.js';
import { dress } from './gear.js';
import { shape, PATHS } from './shapes.js';
import { egg } from './nest.js';
import { prep } from './evo/hydra.js';
import { fresh } from './evo/genes.js';
import { Car, outfit } from './elite.js';
import { hull } from './boat.js';
import { spots } from './contact.js';
import { sample } from './smash.js'; import { sample as slabs } from './kings.js';
import { royal } from './gaze.js';
import * as EN from './entry.js';
import * as RA from './raung.js'; import * as WN from './warn.js';
import * as NA from './natives.js'; import { LAND } from './island.js';
const keep = [];
export default function warm(E, fx) {
  const t0 = performance.now(), box = new T.Group(), ball = new T.IcosahedronGeometry(.1, 1), add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; box.add(q); return q; }, bodies = [], was = []; let away = () => { };
  try {
    const body = (kind, eaten) => { const b = kind === 'chick' ? new Body('chicken', 0xffffff, kind) : kind === 'fawn' ? new Body('deer', 0xffffff, kind) : kind === 'piglet' ? new Body('boar', 0xffffff, kind) : new Body(kind); if (eaten) b.eat(.5); box.add(b.g); bodies.push(b); return b; };
    // one of each kind of skin: komodo, striped tiger, four legs, bird, ape. Whole and eaten are different shaders
    for (const kind of ['komodo', 'tiger', 'boar', 'chicken', 'ape', 'chick', 'man', 'trex']) { body(kind); body(kind, true); } for (const k of ['lion', 'dog', 'deer', 'fawn', 'cow', 'bull', 'buffalo', 'piglet', 'rat', 'eagle']) body(k); // the hair of every kind grows here
    for (const [a, b] of [['storm', 'ember'], ['venom', 'void'], ['beast', 'spirit'], ['frost', 'spirit']]) dress(body('komodo'), { [a]: 3, [b]: 3 });
    for (const id of [...Object.keys(PATHS), 'naga', 'colossus']) shape(body('komodo'), id, 1, id === 'hydra' ? 3 : 1);
    prep(bodies[0].j9); for (const k in KIN) { soles(KIN[k]); girth(KIN[k]); spots({ j9: KIN[k] }, KIN[k].geo); } // measured once, so that no first animal of its kind stops a frame
    // every part an evolution can grow, once
    for (const [id, wings, crown, back, tail] of [['raptor', 'feather', 'mane', 'quills', 'blade'], ['drake', 'leather', 'horns', 'sail', 'stinger'], ['hydra', 'leather', 'hood', 'sacs', 'fan'], ['goliath', 'feather', 'tusk', 'plates', 'club'], ['raptor', 'feather', 'crest', 'plume', 'fan'], ['goliath', 'leather', 'antler', 'quills', 'club'], ['goliath', 'leather', 'bull', 'sail', 'blade']]) {
      const g = fresh(); Object.assign(g.on, { wings, crown, back, tail }); for (const s in g.on) { g.tier[s] = 2; g.line[s] = 'fang'; } const b = body('komodo'); shape(b, id, .86, id === 'hydra' ? 3 : 1, g, new T.Color(1, .5, .2), 3); b.lizard(.016, { time: 0, mv: 0, speed: 0 }); b.lizard(.016, { time: .1, mv: 0, speed: 0 }); }
    for (const [role, kind] of [['robo', 'exo'], ['wizard', 'wizard'], ['mutant', 'mutant']]) outfit({ role, sp: 'ember', body: body(kind) });
    for (const k of NA.kin()) { NA.wear(body(k), k); NA.wear(body(k, 1), k); } NA.ready(LAND.id); for (const m of NA.slabs()) add(ball, m); // the rare animal of this island
    box.add(...RA.warm(), ...WN.warm()); const car = new Car(); box.add(car.g, hull()); keep.push(car);
    const shot = fx.thing(ball, [1, 1, 1]); box.add(shot); // every spit, orb and rocket shares this one
    const pit = fx.hole(.5); box.add(pit);
    const e1 = egg('venom', 0), e2 = egg('void', 2); e2.material.userData.key = 'egg'; box.add(e1, e2); // nest eggs, pod eggs
    const beam = new T.BufferGeometry(); beam.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); beam.setAttribute('color', new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    { const hot = fx.thing(EN.ember(), [1, 1, 1]); hot.material.vertexColors = true; box.add(hot); } // burning stones
    add(beam, shine(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }))); box.add(light()); // veils on a body; the light over an egg
    add(ball, lit(new T.MeshStandardMaterial({ roughness: .5 }))); add(ball, lit(new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide }))); // scraps, shells
    add(ball, royal(0xffb030, 1)); { const q = bodies[0].mesh, e = new T.SkinnedMesh(q.geometry, royal(0xffb030, 1)); e.bind(q.skeleton, new T.Matrix4()); box.add(e); } // the eyes of Kings and rivals, also on the many heads of a hydra
    add(ball, new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false })); // the white body while evolving
    const a1 = sample(), a2 = slabs(); away = () => { a1(); a2(); }; // falling trees, splinters, stumps
    for (const m of [EN.birdMat(), EN.darkMat(), ...EN.woundMats()]) add(ball, m); // the giants: birds, a shadow on the ground, an open wound
    keep.push(...box.children);
    // show everything, hidden or out of view, for one real frame: shadows and texture uploads only happen on a draw
    E.scene.add(box); E.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.count]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; });
    E.R.setRenderTarget(E.t.main); E.R.compile(E.scene, E.cam); // the target matters: the colour space is part of a shader
    const ray = E.p.ray.uniforms; ray.dep.value = E.t.main.depthTexture; ray.t.value = E.t.b[0].texture; E.run(E.p.ray, E.t.r1); // sun rays, only drawn when the sun is in view
    E.render();
  } catch (e) { console.warn('warm up skipped', e); }
  for (const [o, visible, culled, count] of was) { o.visible = visible; o.frustumCulled = culled; if (count !== undefined) o.count = count; }
  away(); E.scene.remove(box); for (const b of bodies) b.g.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
  E.R.setRenderTarget(null); E.render();
  return Math.round(performance.now() - t0);
}
