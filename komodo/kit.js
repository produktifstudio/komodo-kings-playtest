// Loads the pictures and the scanned models that came with the original game, and turns them into three.js shapes.
import * as T from 'three';
import * as MO from './motion.js';
import * as BO from './bones.js';
import { unpack } from '../unpack.js';
import { paint } from './evo/hide.js';
import { load as necks } from './evo/hydra.js';
import { THINGS } from './things.js';
export const load = { done: 0, all: 0, say: () => { } };
const bump = () => { load.done++; load.say(load.done / load.all); };
const get = async u => { load.all++; const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
export const json = async u => { const j = await (await get(u)).json(); bump(); return j; };
/* The graphics card has its own copy of every picture. Ours, four bytes a dot, would be another 343 MB in the main memory: a picture goes to the card as soon as it is unpacked, and is thrown away here at once. Only the files as they came stay (17 MB). If the card is lost, again() unpacks and sends all of them once more. So nobody can read `image` of these pictures. onto(): the renderer, from boot() */
let card = null; const sent = []; export const onto = R => { card = R; }, again = () => Promise.allSettled(sent.map(f => f()));
export async function pic(u, o = {}) { // scanned models count their picture from the top, so those are not flipped
  const file = await (await get(u)).blob(), how = { imageOrientation: o.scan ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(o.max ? { resizeWidth: o.max[0], resizeHeight: o.max[1], resizeQuality: 'high' } : {}) };
  const t = new T.Texture(); t.flipY = false; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 8; if (o.color) t.colorSpace = T.SRGBColorSpace; if (o.nomip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
  const send = async () => { t.version = 0; /* until it is there three.js takes an empty picture, and never the one that was thrown away: that would leave it empty for good */ const b = await createImageBitmap(file, how); t.image = b; t.needsUpdate = true; if (card) { card.initTexture(t); b.close(); } }; sent.push(send); await send(); bump(); return t;
}
// models are stored as pictures, three bytes a pixel; read the raw bytes back
async function bytes(u, rows, w, size) {
  const f = new Uint8Array(await (await get(u)).arrayBuffer()), D = new DataView(f.buffer), idat = []; for (let p = 8; p < f.length;) { const l = D.getUint32(p); if (D.getUint32(p + 4) === 0x49444154) idat.push(f.subarray(p + 8, p + 8 + l)); p += l + 12; }
  const o = new Uint8Array(Math.ceil(size / 4) * 4), row = w * 3 + 1, R = new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate')).getReader(); let q = 0;
  for (; ;) { const { done, value: v } = await R.read(); if (done) break; for (let k = 0; k < v.length;) { const c = q % row; if (!c) { k++; q++; continue; } const m = Math.min(row - c, v.length - k), to = Math.floor(q / row) * (row - 1) + c - 1; if (to < size) o.set(v.subarray(k, k + Math.min(m, size - to)), to); k += m; q += m; } }
  bump(); return o;
}
// one model: z was up, now y is. part() splits it by the picture each corner uses
function shape(buf, off, n, ioff, ni, layer) {
  const a = new Float32Array(buf.buffer, off, n * 10), ix = new Uint32Array(buf.buffer, ioff, ni), parts = {};
  for (let i = 0; i < ni; i += 3) { const l = layer(a, ix[i] * 10); (parts[l] ||= []).push(ix[i], ix[i + 1], ix[i + 2]); }
  const out = {};
  for (const l in parts) {
    const s = parts[l], map = new Map(), P = [], N = [], uv = [], ao = [], I = []; for (const v of s) { let k = map.get(v); if (k === undefined) { k = map.size; map.set(v, k); const o = v * 10; P.push(a[o], a[o + 2], -a[o + 1]); N.push(a[o + 3], a[o + 5], -a[o + 4]); uv.push(a[o + 6], a[o + 7]); ao.push(a[o + 9]); } I.push(k); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('ao', new T.Float32BufferAttribute(ao, 1)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); out[l] = g;
  }
  return out;
}
export async function rocks() {
  const [J, P] = await Promise.all([json('assets/packed.json'), json('assets/props.json')]), p = J.props, b = await bytes('assets/props_0.png', p.parts[0][0], p.w, p.size); unpack(b, p.plan); const out = {};
  for (const k of ['boulA', 'boulB', 'rockA', 'rockB', 'stoneA1', 'stoneB1', 'stoneC1', 'cliffA', 'cliffB', 'cliffC', 'cliffD', 'bushB']) { const v = P[k]; out[k] = Object.values(shape(b, v.off, v.n, v.ioff, v.ni, () => 0))[0]; }
  return out;
}
// the sculpted animals: a gzipped header and the raw arrays, written by tools/beasts_file.py
async function sculpted(u) {
  const buf = await new Response((await get(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  for (const j of Object.values(J)) for (const k of ARRAYS) if (j[k]) j[k] = buf.slice(8 + n + j[k][0], 8 + n + j[k][0] + j[k][1]);
  bump(); return J;
}
const ARRAYS = ['p', 'nor', 'c', 'si', 'sw', 'i', 'uv'];
// one skin holds several outfits. An outfit is a list of parts, each part a piece of the list of triangles; the points are shared
const outfit = (j, l) => { const g = new T.BufferGeometry(), I = j.geo.index.array, L = l.map(n => { const q = j.parts[n]; if (!q) throw new Error(j.name + ' has no part ' + n); return q; }), X = new I.constructor(L.reduce((a, q) => a + q[1], 0)); let at = 0; for (const [s, n] of L) { X.set(I.subarray(s, s + n), at); at += n; } for (const k in j.geo.attributes) g.setAttribute(k, j.geo.attributes[k]); g.setIndex(new T.BufferAttribute(X, 1)); g.boundingSphere = j.geo.boundingSphere; return g; };

// the skin patterns of the evolutions
const marks = async () => { const r = await get('komodo/evo/hide.webp'); paint(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' })); bump(); };
export async function beasts() {
  const [J, M, H, F] = await Promise.all([sculpted('komodo/beasts.bin'), json('komodo/models.json'), /models=old/.test(location.search) ? {} : sculpted('komodo/herd.bin'), /models=old/.test(location.search) ? {} : sculpted('komodo/people.bin'), marks(), necks(), MO.load(), BO.load()]), d = (s, A) => new A(typeof s === 'string' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer : s); // models.json still carries text
  for (const k in H) { H[k].herd = 1; J[k] = H[k]; } // the herd of tools/sculpt/herd takes the place of the first shapes
  // the scanned komodo and tiger take the place of the sculpted ones, which stay as komodo0 and tiger0 (?models=old swaps them back)
  const old = /models=old/.test(location.search); await Promise.all(Object.keys(M).map(async k => { const m = M[k], u = 'assets/m_' + m.tex; J[old ? k : k + '0'] = J[k]; J[old ? k + '1' : k] = m; [m.map, m.nmap] = await Promise.all([pic(u + '_d.webp', { scan: 1, color: 1 }), pic(u + '_n.webp', { scan: 1 })]); }));
  // the people of tools/people: one skin each and three pictures: colour, bumps, and one with glow, roughness and metal. The sculpted ones stay as man0, wizard0
  const sets = {}, phone = globalThis.matchMedia?.('(pointer:coarse)').matches ? { max: [1024, 1024] } : {}; // the weapons share one set of pictures, which is loaded once. A phone takes the colours at half size, six people at full size need 130 MB of its memory
  await Promise.all(Object.keys(F).map(async k => { const m = F[k], u = 'assets/m_' + m.tex; if (J[k]) J[k + '0'] = J[k]; J[k] = m; m.person = 1; m.gain ??= 1; [m.map, m.nmap, m.mmap] = await (sets[m.tex] ||= Promise.all([pic(u + '_d.webp', { color: 1, ...phone }), pic(u + '_n.webp'), pic(u + '_m.webp')])); }));
  for (const k in J) {
    const j = J[k], g = new T.BufferGeometry(), p = d(j.p, Int16Array), P = Float32Array.from(p, v => v * j.s); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(d(j.nor, Int8Array), 3, true)); g.setAttribute('tone', new T.BufferAttribute(d(j.c, Uint8Array), 4, true)); if (j.si) { g.setAttribute('skinIndex', new T.BufferAttribute(d(j.si, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(d(j.sw, Uint8Array), 4, true)); } g.setIndex(new T.BufferAttribute(d(j.i, Uint16Array), 1)); if (j.uv) g.setAttribute('uv', new T.BufferAttribute(d(j.uv, Uint16Array), 2, true)); g.computeBoundingSphere(); j.geo = g; for (const q of ARRAYS) delete j[q]; if (j.looks) { j.looks = j.looks.map(l => outfit(j, l)); j.geo = j.looks[0]; } if (j.thing) { THINGS[k.replace(/^t_/, '')] = j; delete J[k]; }
  } return J;
}
