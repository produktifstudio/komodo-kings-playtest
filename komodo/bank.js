// Recorded sounds: loading, takes, where a sound comes from, how many may play at once, ducking, island beds and the music decks.
// sound.js decides what is played and when. A recording that is missing or not loaded yet returns false, and sound.js then plays the old sound made by code.
import { LIST, BEDS, MUSIC } from './bank-list.js';
import { ask } from '../unpack.js';
import { PHONE } from './phone.js';
export const OLD = typeof location !== 'undefined' && /[?&]sound=old/.test(location.search); // ?sound=old plays the game as it was, to compare
const DIR = 'assets/sfx/', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), db = v => Math.pow(10, v / 20), rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- groups: loudness in dB, how many at once, and how far the pitch may wander in cents ---------- */
export const CAT = {
  warn: { g: 0, max: 3, cents: 0 }, body: { g: 0, max: 2, cents: 35 }, creature: { g: -3, max: 3, cents: 35 }, impact: { g: -2, max: 4, cents: 45 }, human: { g: -2, max: 3, cents: 30 },
  boss: { g: 1, max: 3, cents: 20 }, movement: { g: -9, max: 3, cents: 70 }, element: { g: -3, max: 3, cents: 40 }, ui: { g: -7, max: 2, cents: 10 },
};
let AC, N = null, buf = {}, last = {}, gap = {}, live = {}; export const has = id => !OLD && !!buf[id]?.length;

/* N: the nodes sound.js made. world: everything out there, own: inside your head (no muffling), music, beds */
export function init(ac, nodes) {
  AC = ac; N = nodes; if (OLD) return;
  const get = async (f, rate) => { const a = await ask(DIR + f + '.mp3', 'arrayBuffer', 1); return rate && typeof OfflineAudioContext !== 'undefined' ? new OfflineAudioContext(2, 1, rate).decodeAudioData(a) : AC.decodeAudioData(a); };
  Bank.get = get; const jobs = Object.entries(LIST).flatMap(([id, L]) => Array.from({ length: L.n }, (_, i) => async () => { try { (buf[id] ??= []).push(await get(id + '_' + (i + 1), L.late && PHONE ? 24000 : 0)); } catch { } }));
  const work = async () => { while (jobs.length) await jobs.shift()(); }; return Promise.all(Array.from({ length: 6 }, work)); // the list is in order of importance: warnings and bites first
}
const Bank = {}, NUM = new WeakMap(), num = b => { if (!NUM.has(b)) NUM.set(b, Bank.n = (Bank.n || 0) + 1); return NUM.get(b); };

/* ---------- where it comes from. play.js says from(b) before it moves an animal and from(null) after it, so whatever that animal does is heard from its place ---------- */
const ear = { x: 0, z: 0, fx: 0, fz: 1 }, SRC = new WeakMap(); let cur = null;
export const listen = (x, z, fx, fz) => { const l = Math.hypot(fx, fz) || 1; ear.x = x; ear.z = z; ear.fx = fx / l; ear.fz = fz / l; };
/* half of the fall with distance is done here, because most callers already lower the volume themselves */
const FALL = [[2, 0, 18000], [8, -3, 10000], [20, -7, 5000], [45, -13, 2500], [90, -20, 1400]];
export function place(x, z, reach = 1) {
  const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz), r = d / reach, side = d > .01 ? (dz * ear.fx - dx * ear.fz) / d : 0, back = d > .01 && dx * ear.fx + dz * ear.fz < 0; let i = 0; while (i < FALL.length - 2 && r > FALL[i + 1][0]) i++;
  const [a, ga, fa] = FALL[i], [b, gb, fb] = FALL[i + 1], k = clamp((r - a) / (b - a)); return { pan: .9 * side * clamp(d / 2.5), gain: db(ga + (gb - ga) * k), cut: fa * Math.pow(fb / fa, k) * (back ? .72 : 1), d };
}
function aim(c, b, now) { const p = place(b.x, b.z, b.K?.boss || b.K?.big ? 2 : 1), t = AC.currentTime, s = now ? 0 : .04, set = (q, v) => s ? q.setTargetAtTime(v, t, s) : q.setValueAtTime(v, t); if (c.pan) set(c.pan.pan, p.pan); set(c.g.gain, p.gain); set(c.f.frequency, p.cut); c.at = t; }
export function from(b) { cur = b && typeof b.x === 'number' ? b : null; if (!cur || !AC || !N) return; const c = SRC.get(cur); if (c && c.till > AC.currentTime && AC.currentTime - c.at > .03) aim(c, cur); }
export const who = () => cur;
/* the way out for a sound that starts now: through the place of the animal that makes it, or straight into the middle */
export function way(len = 1) {
  if (!cur || OLD || !N) return N ? N.world : null; let c = SRC.get(cur); const t = AC.currentTime;
  if (!c) { c = { f: AC.createBiquadFilter(), g: AC.createGain(), pan: AC.createStereoPanner?.(), till: 0, at: -1 }; c.f.type = 'lowpass'; c.f.Q.value = .3; c.f.connect(c.g); (c.pan ? c.g.connect(c.pan) : c.g).connect(N.world); SRC.set(cur, c); }
  if (c.till < t || t - c.at > .03) aim(c, cur, c.till < t); c.till = Math.max(c.till, t + len + .2); return c.f;
}
/* a sound that comes a little later still belongs to the animal that made it */
export const later = (ms, f) => { const c = cur; return setTimeout(() => { const o = cur; cur = c; try { f(); } finally { cur = o; } }, ms); };

/* ---------- one recorded sound ---------- */
/* v: how loud. o.rate: pitch, o.len: only the first part in seconds, o.skip: start later in the file, o.at: wait, o.own: inside your head, o.gap: seconds until the same sound may start again */
export function shot(id, v = 1, o = {}) {
  if (!AC || !N || !has(id)) return false; if (v < .01 || AC.state !== 'running') return true;
  const L = LIST[id], C = CAT[o.cat || L.cat], own = o.own || L.cat === 'warn', at = o.at || 0, t = AC.currentTime + at, key = own || !cur ? id : id + num(cur);
  if (t < (gap[key] ?? -1)) return true; gap[key] = t + (o.gap ?? L.gap ?? .055);
  const B = buf[id]; let i = Math.random() * B.length | 0; if (B.length > 1 && i === last[id]) i = (i + 1) % B.length; last[id] = i; const b = B[i];
  const rate = (o.rate || 1) * Math.pow(2, rnd(-C.cents, C.cents) / 1200), skip = Math.min(o.skip || 0, b.duration * .9), len = Math.min(o.len ? o.len / rate : 99, (b.duration - skip) / rate), far = cur && !own ? place(cur.x, cur.z).gain : 1, loud = v * db(C.g + (L.g || 0));
  /* too many of one group: the quietest one stops, or this one does not start */
  const on = live[o.cat || L.cat] ??= []; for (let k = on.length - 1; k >= 0; k--) if (on[k].end < t) on.splice(k, 1); if (on.length >= C.max) { let q = 0; on.forEach((a, k) => { if (a.v < on[q].v) q = k; }); if (on[q].v > loud * far * 1.05) return true; const x = on.splice(q, 1)[0]; try { x.g.gain.setTargetAtTime(0, AC.currentTime, .008); x.s.stop(AC.currentTime + .05); } catch { } }
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(loud, t); if (o.len) { g.gain.setValueAtTime(loud, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); }
  s.connect(g).connect(own ? N.own : way(at + len)); if (L.rev && !own) { const w = AC.createGain(); w.gain.value = L.rev; g.connect(w).connect(N.rev); } s.start(t, skip); s.stop(t + len + .02); on.push({ s, g, v: loud * far, end: t + len });
  if (L.duck) duck(...L.duck); return true;
}

/* ---------- room for what matters: the deepest cut wins, they are never added up ---------- */
const cuts = []; export function duck(music, beds, world, hold = .3) { if (!N) return; cuts.push({ m: music, b: beds, w: world, till: AC.currentTime + hold }); squeeze(); }
let was = ''; function squeeze() { const t = AC.currentTime; for (let i = cuts.length - 1; i >= 0; i--) if (cuts[i].till < t) cuts.splice(i, 1); let m = 0, b = 0, w = 0; for (const c of cuts) { m = Math.min(m, c.m); b = Math.min(b, c.b); w = Math.min(w, c.w); } const k = m + '|' + b + '|' + w; if (k === was) return; was = k; for (const [n, v] of [[N.musicD, m], [N.bedsD, b], [N.worldD, w]]) n.gain.setTargetAtTime(db(v), t, v < 0 ? .008 : .09); }

/* ---------- loops: a file holds the loop and a little of its start again, so the seam does not depend on how a browser cuts an mp3 ---------- */
const EDGE = .1; function loop(b, len, to, off = 0, rate = 1) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = EDGE + len; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g).connect(to); s.start(AC.currentTime + .02, EDGE + off % len); return { s, g, v: 0 }; }
const glide = (d, v, sec) => { if (d.v === v) return; d.v = v; const t = AC.currentTime, p = d.g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + sec); }, stop = (d, sec) => { glide(d, 0, sec); try { d.s.stop(AC.currentTime + sec + .1); } catch { } };

/* the bed of an island, and the night over it. Only what you hear now is kept in memory */
let isle = '', bed = null, dark = null, beds = {}, dim = 0;
const fetchBed = async id => { if (beds[id] !== undefined) return beds[id]; beds[id] = null; try { beds[id] = await Bank.get(BEDS[id].file, PHONE ? 22050 : 32000); } catch { } return beds[id]; };
export const bedded = () => !!bed;
export function island(id, night = 0, k = 1) { if (!AC || !N || OLD || !Bank.get) return; const q = BEDS[id];
  if (q && isle !== id) { isle = id; fetchBed(id).then(b => { if (!b || isle !== id) return; if (bed) stop(bed, 3); bed = loop(b, q.len, N.beds, Math.random() * q.len); bed.at = AC.currentTime; for (const o in beds) if (o !== id && o !== 'night') delete beds[o]; }); }
  if (night > .05 && !dark && beds.night === undefined) fetchBed('night').then(b => { if (b) dark = loop(b, BEDS.night.len, N.beds, Math.random() * BEDS.night.len); });
  if ((dim = (dim + 1) % 20)) return; if (bed) glide(bed, db(q?.g || 0) * k * (1 - .45 * night), 1.2); if (dark) glide(dark, db(BEDS.night.g + (id === 'frost' || id === 'ember' ? -6 : 0)) * k * night, 1.2);
}

/* ---------- music: whole pieces on one clock. Two decks at most, and changes on the beat ---------- */
const tune = {}; let deck = null, old = null, T0 = 0, want = '', since = 0, safe = 0, rest = 0, plays = 0, turnT = 0; export const M = { get now() { return deck?.id || ''; }, get ready() { return !!tune.calm || !!tune.fight || !!tune.hunt || !!tune.boss; } };
/* long pieces lie in memory unpacked. The music has next to nothing above 8000 Hz, so a phone keeps half of it */
const fetchTune = async id => { if (tune[id] !== undefined) return; tune[id] = null; if (MUSIC[id]) try { tune[id] = await Bank.get(MUSIC[id].file, PHONE ? 16000 : 32000); } catch { } };
const BEAT = 60 / 96, BAR = BEAT * 4, RANK = { calm: 0, hunt: 1, fight: 2, boss: 3 };
/* mood: calm, hunt, fight or boss. low: near death, then the music leaves and the heart stays */
export function score(mood, low, dt) {
  if (!AC || !N || OLD || !Bank.get || AC.state !== 'running') return false; { const t = AC.currentTime; for (const id of [mood, 'calm', 'fight', 'hunt']) if (tune[id] === undefined) { if (id === mood || t > turnT) { turnT = t + 7; fetchTune(id); } break; } } /* what is needed now at once, the others one by one: each is 10 to 20 MB unpacked, and all together made pictures late in the first seconds */ if (!M.ready) return false; squeeze(); if (!T0) T0 = AC.currentTime;
  /* up at once, down only after a while: a fight that pauses for a breath is still a fight */
  if (RANK[mood] >= RANK[want || 'calm']) { want = mood; safe = 0; } else if ((safe += dt) > (want === 'boss' ? 2.5 : want === 'fight' ? 5 : 8)) { want = want === 'fight' ? mood === 'calm' ? 'hunt' : mood : mood; safe = 0; }
  since += dt; let id = low ? '' : want; if (id && !tune[id]) id = tune[id === 'boss' ? 'fight' : 'calm'] ? id === 'boss' ? 'fight' : 'calm' : ''; if (id !== 'calm') rest = 0; else if (rest > 0) { rest -= dt; id = ''; }
  if (id === 'calm' && deck?.id === 'calm' && since > MUSIC.calm.len - 6.8) { rest = rnd(25, 50); id = ''; } // calm music plays once and then leaves the island to itself for a while. It goes before its first gong would come again
  if (id === (deck?.id || '')) return true; const now = AC.currentTime, fast = low || id === 'fight' || id === 'boss', grid = fast ? BEAT : BAR, wait = low ? 0 : grid - (now - T0) % grid; if (wait > Math.max(.05, dt * 1.5) && !low) return true; // the next frame is close enough to the beat
  if (old) stop(old, .2); old = deck; deck = null; since = 0; const sec = low ? .15 : id === 'fight' ? BEAT : id === 'boss' ? 1.25 : BAR; if (old) { stop(old, id ? sec : low ? .15 : 4); }
  if (id) { const q = MUSIC[id]; if (id === 'calm') T0 = now + .02; /* calm always begins at its first bar */ deck = loop(tune[id], q.len, N.music, Math.max(0, now + .02 - T0) % q.len); deck.id = id; glide(deck, db(q.g || 0), id === 'calm' ? .03 : sec); plays++; } return true;
}
export const state = () => ({ loaded: Object.keys(buf).length, takes: Object.values(buf).reduce((a, b) => a + b.length, 0), isle, bed: !!bed, night: !!dark, music: deck?.id || '', want, rest: Math.round(rest), heard: Object.keys(last), live: Object.fromEntries(Object.entries(live).map(([k, a]) => [k, a.length])) });
