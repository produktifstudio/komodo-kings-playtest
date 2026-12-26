// Lontar palms. Their three sorts are drawn in trees.js like every other tree (kind lontar). There are many of them, so here trunk and leaves become one mesh with one material (palmMat in trees.js): half the calls.
import * as T from 'three';
import { tree, INFO } from './trees.js';
export const SORTS = INFO.lontar.v;
/* sort k, v9: 0 near, 1 middle, 2 far. bk: 1 on the trunk and the stalks, metres up, nothing. The shader tells wood from leaves by it, and saw.js knows a lontar by it */
export function palm(k, v9 = 0) {
  const { bark, leaf } = tree('lontar', k, v9), n = bark.attributes.position.count, m = leaf.attributes.position.count, geo = new T.BufferGeometry(), bk = new Float32Array((n + m) * 3);
  for (const s of ['position', 'normal', 'uv', 'tv9', 'color']) { const a = bark.attributes[s].array, b = leaf.attributes[s].array, q = new Float32Array(a.length + b.length); q.set(a); q.set(b, a.length); geo.setAttribute(s, new T.BufferAttribute(q, bark.attributes[s].itemSize)); }
  for (let i = 0; i < n; i++) { bk[i * 3] = 1; bk[i * 3 + 1] = bark.attributes.position.getY(i); } geo.setAttribute('bk', new T.BufferAttribute(bk, 3)); geo.setIndex([...bark.index.array, ...Array.from(leaf.index.array, i => i + n)]); geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
}
