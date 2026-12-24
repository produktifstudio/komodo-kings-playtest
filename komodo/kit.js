// Loads the pictures and the scanned models that came with the original game, and turns them into three.js shapes.
import * as T from 'three';
import { unpack } from '../unpack.js';
import { paint } from './evo/hide.js';
import { load as necks } from './evo/hydra.js';
export const load = { done: 0, all: 0, say: () => { } };
const bump = () => { load.done++; load.say(load.done / load.all); };
const get = async u => { load.all++; const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
export const json = async u => { const j = await (await get(u)).json(); bump(); return j; };
export async function pic(u, o = {}) { // scanned models count their picture from the top, so those are not flipped
  const r = await get(u), b = await createImageBitmap(await r.blob(), { imageOrientation: o.scan ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(o.max ? { resizeWidth: o.max[0], resizeHeight: o.max[1] } : {}) });
  const t = new T.Texture(b); t.flipY = false; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 8; if (o.color) t.colorSpace = T.SRGBColorSpace; if (o.nomip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } t.needsUpdate = true; bump(); return t;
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
  for (const k of ['boulA', 'boulA1', 'boulB', 'rockA', 'rockB', 'rockA1', 'rockB1', 'stoneA1', 'stoneB1', 'stoneC1', 'cliffA', 'cliffA1', 'cliffB', 'cliffB1', 'cliffC', 'cliffC1', 'cliffD', 'cliffD1', 'bushB']) { const v = P[k]; out[k] = Object.values(shape(b, v.off, v.n, v.ioff, v.ni, () => 0))[0]; }
  return out;
}
export async function trees() { // the middle third of the world file holds every plant
  const [J, W] = await Promise.all([json('assets/packed.json'), json('assets/world.json')]), p = J.world, base = p.parts[1][1], size = p.parts[2][1] - base, b = await bytes('assets/world_1.png', p.parts[1][0], p.w, size), want = {}, offs = new Set();
  for (const k in W.mesh) if (/^(tree|shrub)\d+$/.test(k) && !/\d2$/.test(k)) { want[k] = W.mesh[k]; offs.add(W.mesh[k].off); offs.add(W.mesh[k].ioff); }
  unpack(b, p.plan.filter(e => offs.has(e[0])).map(e => [e[0] - base, ...e.slice(1)])); const out = {};
  for (const k in want) { const v = want[k]; out[k] = shape(b, v.off - base, v.n, v.ioff - base, v.ni, (a, o) => { const z = a[o + 8]; return z > 19.5 ? 'bark' + Math.round(z - 20) : 'leaf' + Math.max(0, Math.round(z - 10)); }); }
  return out;
}
// the sculpted animals: a gzipped header and the raw arrays, written by tools/beasts_file.py
async function sculpted(u) {
  const buf = await new Response((await get(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  for (const j of Object.values(J)) for (const k of ARRAYS) if (j[k]) j[k] = buf.slice(8 + n + j[k][0], 8 + n + j[k][0] + j[k][1]);
  bump(); return J;
}
const ARRAYS = ['p', 'nor', 'c', 'si', 'sw', 'i', 'uv'];
// the skin patterns of the evolutions
const marks = async () => { const r = await get('komodo/evo/hide.webp'); paint(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' })); bump(); };
export async function beasts() {
  const [J, M, H] = await Promise.all([sculpted('komodo/beasts.bin'), json('komodo/models.json'), /models=old/.test(location.search) ? {} : sculpted('komodo/herd.bin'), marks(), necks()]), d = (s, A) => new A(typeof s === 'string' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer : s); // models.json still carries text
  for (const k in H) { H[k].herd = 1; J[k] = H[k]; } // the herd of tools/sculpt/herd takes the place of the first shapes
  // the scanned komodo and tiger take the place of the sculpted ones, which stay as komodo0 and tiger0 (?models=old swaps them back)
  const old = /models=old/.test(location.search); await Promise.all(Object.keys(M).map(async k => { const m = M[k], u = 'assets/m_' + m.tex; J[old ? k : k + '0'] = J[k]; J[old ? k + '1' : k] = m; [m.map, m.nmap] = await Promise.all([pic(u + '_d.webp', { scan: 1, color: 1 }), pic(u + '_n.webp', { scan: 1 })]); }));
  for (const k in J) {
    const j = J[k], g = new T.BufferGeometry(), p = d(j.p, Int16Array), P = Float32Array.from(p, v => v * j.s); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(d(j.nor, Int8Array), 3, true)); g.setAttribute('tone', new T.BufferAttribute(d(j.c, Uint8Array), 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(d(j.si, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(d(j.sw, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(d(j.i, Uint16Array), 1)); if (j.uv) g.setAttribute('uv', new T.BufferAttribute(d(j.uv, Uint16Array), 2, true)); g.computeBoundingSphere(); j.geo = g; for (const q of ARRAYS) delete j[q];
  } return J;
}
