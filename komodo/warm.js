// Draws one of everything that first shows up in the middle of play, once, while still loading.
// The graphics card builds a shader the first time it needs one, and that freezes a frame. Three.js also throws a
// shader away when the last material using it is disposed, so the samples here are never disposed.
import * as T from 'three';
import { lit, shine } from './engine.js'; import { sample as light } from './pods.js';
import { Body, KIN } from './beasts.js';
import { soles } from './gait.js';
import { girth } from './life.js';
import { dress } from './gear.js';
import { shape, PATHS } from './shapes.js'; import { BREEDS, KINGS } from './breeds.js';
import { egg } from './nest.js';
import { prep } from './evo/hydra.js';
import { fresh } from './evo/genes.js';
import { Car, outfit } from './elite.js'; import * as BO from './bones.js'; import * as C0 from './titan.js';
import { hull } from './boat.js'; import * as TH from './things.js';
import { spots } from './contact.js'; import { skin } from './block.js';
import { sample } from './smash.js'; import { sample as slabs } from './kings.js'; import { warm as kin } from './kin.js'; import { warm as hollow } from './hollow.js';
import { royal } from './gaze.js';
import * as EN from './entry.js';
import * as RA from './raung.js'; import * as WN from './warn.js'; import * as JK from './jaka.js'; import * as WR from './wrath.js';
import * as TK from './tank.js'; import * as RL from './relics.js';
import * as RN9 from './reign.js'; import * as WO from './wonders.js'; import * as TRO from './troops.js'; import * as WF from './warfare.js'; import * as TC from './tactics.js'; import * as MC from './mecha.js'; import * as DG from './digger.js'; import * as SW from './sawit.js'; import * as KR from './kraken.js'; import * as PG from './pango.js'; import * as AR from './arca.js';
import * as GH from './ghost.js'; import * as SLO from './slow.js'; import * as TG from './tongue.js'; import * as MI from './mire.js'; import * as NA from './natives.js'; import { LAND } from './island.js';
const keep = [], idle9 = globalThis.requestIdleCallback, rest = () => new Promise(f => { if (idle9 && !document.hidden) return idle9(f, { timeout: 300 }); const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); f(); }; c.port2.postMessage(0); }); // when nobody else wants the thread. In a tab nobody looks at that takes minutes, and so does a timer
export default async function warm(E, fx, say, shown, may) { // say(k): how far the graphics card is, 0 to 1. shown: done when the title picture stands, until then nothing here touches the scene. may(): the title only waits for its pictures, so the card is free
  if (window.cold9) return 0; // only tests ask for this: a page that starts in a third of the time and builds its shaders when they are needed
  const t0 = performance.now(), box = new T.Group(), ball = new T.IcosahedronGeometry(.1, 1), add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; box.add(q); return q; }, bodies = [], was = []; let away = () => { }, sort = E.plants, sent = 0;
  let n9 = 0, stands = 0; shown?.then(() => { stands = 1; }, () => { }); const next = async () => { if (stands || may?.()) for (; sent < box.children.length; sent++) E.begin(box.children[sent]); say?.(.8 * ++n9 / (n9 + 40)); await rest(); if (E.pics) await shown; /* the title picture can be painted now: nothing else begins before it stands */ }; // the card starts with the programs of what stands there so far, and whoever waits gets a turn: a picture that has come, the title, the bar
  try {
    const body = (kind, eaten) => { const b = kind === 'chick' ? new Body('chicken', 0xffffff, kind) : kind === 'fawn' ? new Body('deer', 0xffffff, kind) : kind === 'piglet' ? new Body('boar', 0xffffff, kind) : kind === 'hind' ? new Body('deer', 0xffffff, kind) : new Body(kind); if (eaten) b.eat(.5); box.add(b.g); bodies.push(b); return b; };
    // one of each kind of skin: komodo, striped tiger, four legs, bird, ape. Whole and eaten are different shaders
    await next(); for (const kind of ['komodo', 'tiger', 'boar', 'chicken', 'ape', 'chick', 'man', 'trex']) { body(kind); await next(); body(kind, true); await next(); } for (const k of ['lion', 'lioness', 'dog', 'deer', 'hind', 'fawn', 'cow', 'bull', 'buffalo', 'piglet', 'rat', 'eagle', 'ptero']) { body(k, true); await next(); if (KIN[k].det) { body(k); await next(); } /* printed detail is a shader of its own, whole and eaten */ } // the hair of every kind grows here, and its skeleton is put together, or the first bite of a kind stops the picture
    for (const [a, b] of [['storm', 'ember'], ['venom', 'void'], ['beast', 'spirit'], ['frost', 'spirit']]) { dress(body('komodo'), { [a]: 3, [b]: 3 }); await next(); }
    for (const q of [{ storm: 3, venom: 3 }, { ember: 3, beast: 3 }, { venom: 3, void: 3 }]) { const b = body('komodo'); dress(b, q); shape(b, 'hydra', 1, 3); await next(); } /* what grows on the neck of the Hydra is drawn once for all its necks: programs of their own */
    for (const id of [...Object.keys(PATHS), 'naga', 'colossus']) { shape(body('komodo'), id, 1, id === 'hydra' ? 3 : 1); await next(); }
    prep(bodies[0].j9); for (const k in KIN) { soles(KIN[k]); girth(KIN[k]); spots({ j9: KIN[k] }, KIN[k].geo); skin(KIN[k]); await next(); } // measured once, so that no first animal of its kind stops a frame
    // every part an evolution can grow, once
    for (const [id, wings, crown, back, tail] of [['raptor', 'feather', 'mane', 'quills', 'blade'], ['drake', 'leather', 'hood', 'sail', 'stinger'], ['hydra', 'leather', 'horns', 'sacs', 'fan'], ['goliath', 'feather', 'tusk', 'plates', 'club'], ['raptor', 'feather', 'crest', 'plume', 'fan'], ['goliath', 'leather', 'antler', 'quills', 'club'], ['goliath', 'leather', 'bull', 'sail', 'blade']]) {
      const g = fresh(); Object.assign(g.on, { wings, crown, back, tail }); for (const s in g.on) { g.tier[s] = 2; g.line[s] = 'fang'; } const b = body('komodo'); shape(b, id, .86, id === 'hydra' ? 3 : 1, g, new T.Color(1, .5, .2), 3); b.lizard(.016, { time: 0, mv: 0, speed: 0 }); b.lizard(.016, { time: .1, mv: 0, speed: 0 }); await next(); }
    { const b = body('komodo'); shape(b, null, 0, 1, { ...fresh(), on: { crown: 'helm' }, tier: { crown: 1 }, kid9: true, nub: 'crown', nubK: 1 }, null, 0); await next(); } /* the helmet of the Tin Knight */
    for (const o of [...Object.values(BREEDS), ...KINGS]) if (o.path) { const b = body('komodo'); for (const f of o.fams || []) dress(b, { [f]: 2 }); shape(b, o.path, o.pk, o.heads ?? (o.path === 'hydra' ? 2 : 1)); await next(); } /* the grown body of every King and every kind of adult: the first one of its kind stopped the picture for 60 to 340 ms */
    for (const k of ['trapper', 'captain']) if (KIN[k]?.person) { const b = new Body('man', 0xffffff, k); box.add(b.g); bodies.push(b); } for (const q of TH.warm()) box.add(q); for (const [role, kind] of [['robo', 'exo'], ['wizard', 'wizard'], ['mutant', 'mutant'], ['jaka', 'jaka']]) { outfit({ role, sp: 'ember', body: body(kind) }); await next(); }
    for (const k of NA.kin()) { NA.wear(body(k), k); NA.wear(body(k, 1), k); await next(); } NA.ready(LAND.id); await next(); for (const m of NA.slabs()) add(ball, m); // the rare animal of this island
    box.add(...TC.warm(), ...TRO.warm(), ...WF.warm(), ...RN9.warm(), ...WO.warm()); await next(); // the hunters' traps, coats, coils and the warlock's circle
    box.add(...RA.warm(), ...WN.warm(), ...kin(bodies[0]), ...hollow(bodies[0]), ...JK.warm(), ...WR.warm()); await next(); const car = new Car(); box.add(car.g, hull()); keep.push(car); box.add(TK.warm()); await next(); for (const o of MC.warm()) box.add(o); await next(); for (const o of DG.warm()) box.add(o); for (const o of SW.warm()) box.add(o); await next(); for (const o of KR.warm()) box.add(o); { const b = body('kraken'); b.mesh.castShadow = true; box.add(KR.lids(b.mat)); const g = body('pango'); g.mesh.castShadow = true; for (const o of PG.warm(g.mat)) box.add(o); } await next(); while (!AR.bake()) await next(); for (const o of AR.warm(Body)) box.add(o); await next(); // the Harvester, the Kraken, its eyelids (his skin without bones) and the tear
    const shot = fx.thing(ball, [1, 1, 1]); box.add(shot); // every spit, orb and rocket shares this one
    const pit = fx.hole(.5); box.add(pit);
    const e1 = egg('venom', 0), e2 = egg('void', 2); e2.material.userData.key = 'egg'; box.add(e1, e2); // nest eggs, pod eggs
    const beam = new T.BufferGeometry(); beam.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); beam.setAttribute('color', new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    { const hot = fx.thing(EN.ember(), [1, 1, 1]); hot.material.vertexColors = true; box.add(hot); } // burning stones
    add(beam, shine(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }))); { const q = new T.InstancedMesh(beam, shine(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })), 1); q.setMatrixAt(0, new T.Matrix4()); q.castShadow = true; box.add(q); } /* the same on the heads of The Rot King */ box.add(light()); // veils on a body; the light over an egg
    add(ball, BO.warm()); /* old bones */ add(ball, C0.water()); /* the wave of the last giants */ add(KIN.mask.geo, bodies.find(b => b.kind === 'ape').mat); /* the stone mask of the ape: his skin without bones */ add(ball, lit(new T.MeshStandardMaterial({ roughness: .5 }))); add(ball, lit(new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide }))); // scraps, shells
    add(ball, royal(0xffb030, 1)); { const q = bodies[0].mesh, e = new T.SkinnedMesh(q.geometry, royal(0xffb030, 1)); e.bind(q.skeleton, new T.Matrix4()); box.add(e); } // the eyes of Kings and rivals, also on the many heads of a hydra
    add(ball, new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false })); // the white body while evolving
    for (const m of [EN.birdMat(), EN.darkMat(), ...EN.woundMats()]) add(ball, m); // the giants: birds, a shadow on the ground, an open wound
    { const l = GH.warm(bodies), white = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false }); box.add(...l, ...l.map(q => { const w = q.clone(); w.material = white; return w; })); } // you as a ghost and white while evolving, every kind of part once
    await next(); await shown; // from here on the scene itself is touched, so the title picture comes first
    const a1 = sample(), a2 = slabs(); away = () => { a1(); a2(); }; /* falling trees, splinters, stumps */ MI.warm(); SLO.warm(); TG.warm();
    for (const m of RL.sample()) add(m.geometry, m.material); /* relics on the ground */ keep.push(...box.children);
    // show everything, hidden or out of view, for one real frame: shadows and texture uploads only happen on a draw. The plants are not sorted for it, or most of them would be hidden again
    sort = E.plants; sort?.(E.cam); E.plants = null;
    E.scene.add(box); E.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.count]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; });
    await E.ready(say); // nothing else runs meanwhile: the main loop has not started and the menu does not take a click yet, see boot() in play.js
    const ray = E.p.ray.uniforms; ray.dep.value = E.t.main.depthTexture; ray.t.value = E.t.b[0].texture; E.run(E.p.ray, E.t.r1); // sun rays, only drawn when the sun is in view
    E.render();
  } catch (e) { console.warn('warm up skipped', e); }
  for (const [o, visible, culled, count] of was) { o.visible = visible; o.frustumCulled = culled; if (count !== undefined) o.count = count; }
  E.plants = sort; away(); MI.clear(); SLO.clear(); TG.hide(); E.scene.remove(box); for (const b of bodies) b.g.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
  { const here = new Set(); E.scene.traverse(o => { if (o.geometry) here.add(o.geometry); }); for (const o of box.children) o.traverse(q => { if (q.geometry && !here.has(q.geometry)) q.geometry.dispose(); }); } // the shapes of the samples leave the card again (35 MB). Only their shaders are dear: the shape of an animal is sent in less than a millisecond when the first one of its kind comes
  E.R.setRenderTarget(null); E.render();
  return Math.round(performance.now() - t0);
}
