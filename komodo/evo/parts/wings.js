// Wings: feathered ones from eating birds, leather ones from eating pterodactyls.
// Each wing is one skinned mesh on its own small skeleton: plane (shoulder joint), upper arm, forearm, hand, and one bone for every
// flight feather or three for every finger. A bone knows three poses: folded, open and threat. live() blends them and adds the beat,
// which starts at the shoulder and reaches the tip later. Inside the wing x runs from shoulder to tip, y is up, z is the leading edge.
import * as T from 'three';
import { lit } from '../../engine.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, PI = Math.PI;
const noise = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, jit = (i, a) => (noise(i) - .5) * 2 * a;
const eu = new T.Euler(), q1 = new T.Quaternion(), v1 = V();

/* ---------- building ---------- */
const FEATHER = 0, DOWN = .4, WEB = 1, SKIN = 2, HORN = 3; // what a corner belongs to, read by the shader
class Kit {
  constructor() { this.bones = []; this.P = []; this.C = []; this.W = []; this.S = []; this.si = []; this.sw = []; this.I = []; this.seed = 1; }
  // pose: [heading (positive is back), lift, twist] for folded, open and threat. The open pose is the one the shape is drawn in
  bone(up, at, fold, open, threat = open, o = {}) {
    const b = { up, at, fold, open, threat, lag: 0, flight: 0, ...o, i: this.bones.length }, m = new T.Matrix4().compose(V(...at), turn(b, open, new T.Quaternion()), V(1, 1, 1));
    b.m = up < 0 ? m : m.premultiply(this.bones[up].m); this.bones.push(b); return b.i;
  }
  at(b, x, y, z) { return V(x, y, z).applyMatrix4(this.bones[b].m); }
  // p is in the space of the whole wing. skin: [[bone, weight], ...]
  put(p, skin, c, w, s) { this.P.push(p.x, p.y, p.z); this.C.push(...c); this.W.push(...w); this.S.push(...s); skin = skin.filter(q => q[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4); const all = skin.reduce((n, q) => n + q[1], 0); for (let i = 0; i < 4; i++) { this.si.push(skin[i]?.[0] || 0); this.sw.push((skin[i]?.[1] || 0) / all); } return this.P.length / 3 - 1; }
  // a sheet of r by c quads. f(i, j) puts one corner
  sheet(r, c, f) { const at = []; for (let i = 0; i <= r; i++) for (let j = 0; j <= c; j++) at.push(f(i, j)); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { const a = at[i * (c + 1) + j], b = at[i * (c + 1) + j + 1], d = at[(i + 1) * (c + 1) + j], e = at[(i + 1) * (c + 1) + j + 1]; this.I.push(a, b, d, b, e, d); } }
  // one feather along the x axis of its bone: curved vane, narrow in front of the shaft and wide behind it
  feather(b, L, W, o = {}) {
    const { rows = 6, cols = 4, at = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, bend = .10, sweep = .06, cup = .16, lead = .36, notch = 0, tip = .26, type = FEATHER, col = [.2, .12, .06], root = .55, bar = 0, glow = 0, fringe = 0 } = o, blunt = rows < 5 ? .34 : .05, sd = this.seed++, m = new T.Matrix4().compose(V(...at), new T.Quaternion().setFromEuler(new T.Euler(roll, yaw, pitch, 'YZX')), V(1, 1, 1)), sh = 1 + jit(sd, .16), warm = jit(sd + 50, .06);
    this.sheet(rows, cols, (i, j) => {
      const v = (i / rows) ** .92 * .86 + (i / rows) ** 4 * .14, u = j / cols * 2 - 1, e = v > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((v - 1 + tip) / tip) ** 2)) : 1, w = W * mix(.22, 1, smooth(-.02, .24, v)) * Math.max(blunt, e) * (1 - notch * smooth(.40, .62, v)), z = u > 0 ? u * w * lead : u * w * (1 - lead), k = mix(root, 1, smooth(0, .4, v)) * sh;
      const p = V(v * L, -bend * L * v * v - cup * w * u * u + (j === cols / 2 ? .012 * W : 0), z - sweep * L * v * v).applyMatrix4(m); return this.put(p.applyMatrix4(this.bones[b].m), [[b, 1]], [col[0] * k * (1 + warm), col[1] * k, col[2] * k * (1 - warm)], [u, v, noise(sd + 9), type], [L, bar, glow, fringe]);
    });
  }
  // a limb, finger, claw: rings along a path. f(v) gives { p, r: [up, across], skin, x?: tilt }
  tube(rows, sides, type, col, f) {
    const sd = noise(this.seed++), q = []; let len = 0, round = 0; for (let i = 0; i <= rows; i++) { q.push(f(i / rows)); round = Math.max(round, 6.3 * q[i].r[1]); if (i) len += q[i].p.distanceTo(q[i - 1].p); } const X = V(), Y = V(), Z = V();
    this.sheet(rows, sides, (i, j) => { const a = q[Math.max(0, i - 1)].p, c = q[Math.min(rows, i + 1)].p, o = q[i]; X.copy(c).sub(a).normalize(); Z.copy(X).cross(o.up || V(0, 1, 0)).normalize(); Y.copy(Z).cross(X); const t = -PI / 2 - j / sides * 2 * PI, k = (o.shade ?? 1), p = o.p.clone().addScaledVector(Y, Math.sin(t) * o.r[0]).addScaledVector(Z, Math.cos(t) * o.r[1]); return this.put(p, o.skin, col.map(v => v * k), [j / sides, i / rows, sd, type], [len, round, 0, 0]); });
  }
  done() {
    const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); f('position', this.P, 3); f('color', this.C, 3); f('w9', this.W, 4); f('s9', this.S, 4); f('skinWeight', this.sw, 4); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.I); g.computeVertexNormals();
    // a tube starts and ends on the same line: give both sides the same normal there
    const n = g.attributes.normal, at = new Map(); for (let i = 0; i < n.count; i++) if (this.W[i * 4 + 3] >= SKIN) { const k = [0, 1, 2].map(q => this.P[i * 3 + q].toFixed(5)).join(); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); } for (const l of at.values()) if (l.length > 1) { v1.set(0, 0, 0); for (const i of l) v1.add(V(n.getX(i), n.getY(i), n.getZ(i))); v1.normalize(); for (const i of l) n.setXYZ(i, v1.x, v1.y, v1.z); }
    g.computeBoundingSphere(); return { g, bones: this.bones, inv: this.bones.map(b => b.m.clone().invert()) };
  }
}
const turn = (b, [h, l, t], q) => q.setFromEuler(b.plane ? eu.set(t, h, l, 'ZYX') : eu.set(t, h, l, 'YZX'));

// the back swells into a low mound that carries the joint. It turns only a little when the wing opens
const mound = (K, x, z, y, at = [0, 0, 0]) => { const b = K.bone(-1, at, [0, -.62, 0], [0, -.42, 0], [0, -.25, 0], { plane: 1, still: 1 }); K.tube(7, 10, SKIN, [1, 1, 1], v => { const s = Math.max(.03, 1 - (2 * v - 1) ** 2); return { p: K.at(b, mix(-x, x, v) * 1.1, -.036, -.03), r: [y * s, z * s], skin: [[b, 1]] }; }); return b; };

/* ---------- feathers ---------- */
const DARK = [.125, .076, .046], MID = [.25, .150, .080], GOLD = [.42, .275, .15], CREAM = [.60, .48, .33];
function plumage(K, o) { // o: P, S, U number of primaries, secondaries, tertials. L: how long. baby: short and downy. at: where the joint sits
  const { P, S, U, L, at, size: z = 1, baby = 0, wide = 1, drop = 0, second = 0, cr = [4, 3, 2] } = o, l1 = .34 * z, l2 = .44 * z, l3 = .25 * z, type = baby ? DOWN : FEATHER, n0 = -drop, perk = baby;
  const aF = perk ? [1.0, -.30, .95] : [2.26, -1.12, 1.46], aO = [.26, -.36, .14], aT = [.10, -.42, .20]; // headings of arm, forearm and hand in the wing's own plane
  const plane = K.bone(-1, at, [0, perk ? .45 : -.88 - drop, .30], [-.03, .20 - drop * .4, .10], [.18, .72 - drop, -.12], { plane: 1, lag: 0 });
  const arm = K.bone(plane, [0, 0, 0], [aF[0], .02, 0], [.26, .06, 0], [.10, .16, 0], { lag: .15 });
  const fore = K.bone(arm, [l1, 0, 0], [aF[1] - aF[0], .02, 0], [-.62, .02, 0], [-.52, .10, 0], { lag: .75 });
  const hand = K.bone(fore, [l2, 0, 0], [aF[2] - aF[1], -.03, 0], [.50, -.02, 0], [.62, .06, 0], { lag: 1.4 });
  const fly = (par, j, x, y, back, head, thr, L1, W, f) => K.bone(par, [x, y, -.012 * z], [back - aF[j], .012, .05], [head - aO[j], jit(K.seed, .012), -.05], [thr - aT[j], jit(K.seed, .03), -.12], { lag: 1.5 + f * .7, flight: 1, fan: f, soft: baby ? .3 : 0 });
  const limb = (b, l, r0, r1, bulge) => K.tube(4, 6, SKIN, [1, 1, 1], v => ({ p: K.at(b, mix(-.03 * z, l + .02 * z, v), -.012 * z, 0), r: [mix(r0, r1, v) * (1 + bulge * Math.sin(v * PI)) * (v < .02 || v > .98 ? .5 : 1), mix(r0, r1, v) * 1.2 * (1 + bulge * Math.sin(v * PI)) * (v < .02 || v > .98 ? .5 : 1)], skin: [[b, 1]] }));
  limb(arm, l1, .040 * z, .026 * z, .25); limb(fore, l2, .027 * z, .019 * z, .22); if (!second) limb(hand, l3, .019 * z, .008 * z, .1);
  // the skin of the back swells into the shoulder, under a collar of small feathers
  const base = second ? plane : mound(K, .125 * z, .17 * z, .06 * z, at);
  const top = [];
  for (let i = 0; i < P; i++) { const f = i / (P - 1), len = L * mix(.66, 1, Math.sin(Math.min(1, f * 1.22) * PI / 2)) * (f > .9 ? .93 : 1), W = (baby ? .18 : .125) * wide * mix(1.25, .95, f), b = fly(hand, 2, mix(.02, l3, f), n0 - .004 - i * .0030, mix(1.54, perk ? .80 : 1.30, f), mix(1.42, .10, f ** .92), mix(1.40, .02, f), len, W, f);
    K.feather(b, len, W, { rows: baby ? 5 : second ? 5 : 6, cols: second ? 2 : 4, type, col: baby ? CREAM : DARK, bend: mix(.05, -.09, f), sweep: mix(.02, .09, f), lead: mix(.42, .26, f), notch: baby ? 0 : mix(0, .42, f), tip: mix(.24, .30, f), bar: 1, glow: 1, roll: .10 }); top.push([b, len, W, f, 1]); }
  for (let i = 0; i < S; i++) { const f = i / (S - 1), len = L * mix(.52, .62, f) * (1 + jit(i + 3, .03)), W = (baby ? .19 : .135) * wide, b = fly(fore, 1, mix(.02, l2 * .97, f), n0 + .006 - i * .0010, mix(1.56, 1.44, f), mix(1.66, 1.45, f), mix(1.62, 1.42, f), len, W, 0);
    K.feather(b, len, W, { rows: 4, cols: baby ? 4 : 2, type, col: baby ? CREAM : DARK, bend: .08, sweep: .02, lead: .44, tip: .20, bar: .3, glow: .6, roll: .04 }); top.push([b, len, W, f, 0]); }
  for (let i = 0; i < U; i++) { const f = i / Math.max(1, U - 1), len = L * mix(.40, .50, f), W = .135 * wide, b = fly(arm, 0, mix(.10 * z, l1 * .92, f), n0 + .014 - i * .0015, 1.72, 1.72, 1.66, len, W, 0); K.feather(b, len, W, { rows: 4, cols: 2, type, col: baby ? GOLD : MID, bend: .10, lead: .46, tip: .24, bar: .5, fringe: .7 }); top.push([b, len, W, f, -1]); }
  // coverts ride on the flight feather below them: big ones, middle ones, then small scales up to the front edge
  const rows = baby ? [[.50, 1.15, GOLD, .000, .014], [.32, 1.1, CREAM, -.06, .026]] : [[.46, .95, MID, -.005, .009], [.28, .85, MID, -.030, .016], [.17, .78, GOLD, -.055, .021]];
  for (const [r, [l, w, col, x, y]] of rows.entries()) for (const [b, len, W, f, part] of second && r === 2 ? [] : top) { const n = part === 1 ? mix(1, .60, f) : part ? 1.05 : 1.08, ll = L * l * n; K.feather(b, ll, W * w * (r > 1 ? .9 : 1), { rows: baby ? 4 - (r > 1) : cr[r], cols: 2, type, at: [x * z, y * z + jit(K.seed, .003), jit(K.seed + 7, .008)], yaw: jit(K.seed + 11, .07), pitch: -.012, roll: .045 + jit(K.seed + 5, .03), bend: .10, cup: .11, lead: .46, tip: .42, col, bar: 0, fringe: r > 1 ? .55 : 1, glow: r ? 0 : .22, root: .6 }); }
  if (second) return; // the collar
  for (let i = 0; i < (baby ? 9 : 14); i++) { const f = (i % 7) / 6, r = i < 7 ? 0 : 1; K.feather(base, mix(.17, .24, Math.sin(f * PI)) * z, .10 * z, { rows: 3, cols: 2, type, at: [mix(-.10, -.01, r) * z, (.012 + .036 * r - Math.abs(f - .5) * .04) * z, (.11 - f * .21) * z], yaw: mix(.35, 1.25, f) + jit(i, .12), pitch: -.06, roll: .1, bend: .16, cup: .34, lead: .48, tip: .45, col: i % 3 ? MID : GOLD, fringe: .5, root: .45 }); }
}
const FEATHERS = { baby: k => { plumage(k, { P: 6, S: 5, U: 2, L: .44, at: [0, 0, 0], size: .66, baby: 1 }); }, 1: k => plumage(k, { P: 9, S: 9, U: 3, L: .92, at: [0, 0, 0] }), 2: k => plumage(k, { P: 10, S: 11, U: 4, L: 1.0, at: [0, 0, 0] }), 3: k => { plumage(k, { P: 10, S: 10, U: 3, L: 1.08, at: [0, 0, 0], cr: [3, 3, 2] }); plumage(k, { P: 6, S: 5, U: 0, L: .74, at: [-.01, -.03, -.34], size: .66, drop: .10, second: 1, cr: [3, 3, 2] }); } };

/* ---------- leather ---------- */
const HIDE = [.190, .086, .054], RIM = [.085, .042, .031], BONE = [1, 1, 1], CLAW = [.34, .27, .19];
function leatherwing(K, o) {
  const { fingers, perk = 0, l1 = .36, l2 = .50, fat = 1, claws = 1, over = .05, tear = 0, scallop = .20, rear = [-.02, -.06, -.62], R = 10, C = 6 } = o, n = fingers.length;
  const aF = perk ? [1.0, -.55, 1.25] : [1.35, -1.15, 1.70], plane = K.bone(-1, [0, 0, 0], [0, perk ? .80 : 1.22, -.06], [-.05, .24, .08], [.14, .74, -.10], { plane: 1 });
  const arm = K.bone(plane, [0, 0, 0], [aF[0], .02, 0], [.30, .10, 0], [.16, .16, 0], { lag: .15 });
  const fore = K.bone(arm, [l1, 0, 0], [aF[1] - aF[0], .02, 0], [-.80, -.04, 0], [-.66, .05, 0], { lag: .75 });
  const hand = K.bone(fore, [l2, 0, 0], [aF[2] - aF[1], .02, 0], [.62, -.04, 0], [.66, -.02, 0], { lag: 1.3 }), hF = aF[2], hO = .12;
  const root = K.bone(-1, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], { rear: 1 });
  // four fingers of three bones, each one curving back a little more
  const F = fingers.map(([len, open, back], i) => { const a = K.bone(hand, [.01, 0, 0], [back - hF, -.012 * i, 0], [open - hO, .02, 0], [open * .92 - hO, .02, 0], { lag: 1.5 + i * .12, flight: 1, fan: 1 - i / n }), s = len / 3, b = K.bone(a, [s, 0, 0], [.05, .02, 0], [.10, -.06, 0], [.13, -.10, 0], { lag: 1.9 }), c = K.bone(b, [s, 0, 0], [.07, .02, 0], [.14, -.09, 0], [.20, -.14, 0], { lag: 2.3 }); return { b: [a, b, c], s, len }; });
  const M = b => K.bones[b].m, cur = V(), at = (f, v) => { const x = clamp(v, 0, 1.4) * 3, w = [0, 0, 0], a = Math.min(2, x | 0), k = x - a; w[a] = 1; if (k < .3 && a) { w[a] = .5 + k / .6; w[a - 1] = 1 - w[a]; } else if (k > .7 && a < 2) { w[a] = 1 - (k - .7) / .6; w[a + 1] = 1 - w[a]; } const p = V(); f.b.forEach((b, i) => { if (w[i]) p.addScaledVector(cur.set((x - i) * f.s, 0, 0).applyMatrix4(M(b)), w[i]); }); return { p, skin: f.b.map((b, i) => [b, w[i]]) }; };
  // skin between two fingers. It hangs a little below them, so the bones stand out on top like ribs
  const web = (A, B, id) => K.sheet(R, C, (i, j) => { const u = j / C, v0 = i / R, v = v0 * (1 - scallop * (4 * u * (1 - u)) ** .8 - .02 * jit(id * 31 + j, 1)) + .015, a = at(A, v), b = at(B, v), p = a.p.lerp(b.p, u), wide = A.len * v * .22, hang = Math.sin(u * PI) * wide * (.55 + .12 * Math.sin(v * 9 + id)); p.y -= hang + .008; const sh = mix(.75, 1.1, Math.sin(u * PI)); return K.put(p, [...a.skin.map(q => [q[0], q[1] * (1 - u)]), ...b.skin.map(q => [q[0], q[1] * u])], HIDE.map((c, q) => mix(c, RIM[q], smooth(.75, 1, v0) * .7 + smooth(.25, 0, v0) * .5) * sh), [u, v0, id * .173 + .05, WEB], [A.len * v, tear, 1, id]); });
  for (let i = 0; i < n - 1; i++) web(F[i], F[i + 1], i + 1);
  // the last piece of skin runs from the last finger along the arm to the flank
  const Z = F[n - 1], end = V(...rear); K.sheet(R, C + 2, (i, j) => { const u = j / (C + 2), v = i / R, onF = at(Z, v), h = u < .55 ? u / .55 : (u - .55) / .45, A = u < .55 ? K.at(fore, l2 * (1 - h), 0, -.012) : K.at(arm, l1 * (1 - h), 0, -.012), E = at(Z, 1).p.lerp(end, u), sc = 1 - scallop * .75 * (4 * u * (1 - u)) ** .8, p = A.clone().lerp(E, v * sc), side = u < .2 ? 1 - u / .2 : 0; p.lerp(onF.p, side * side); p.y -= Math.sin(u * PI) * Math.sin(v * PI * .7) * .10 + .008; const w = (1 - v) ** 1.6, bow = (1 - w) * (1 - u); return K.put(p, u ? [[fore, u < .55 ? w * (1 - side) : 0], [arm, u >= .55 ? w : 0], ...onF.skin.map(q => [q[0], q[1] * (bow + side * w)]), [root, (1 - w) * u]] : onF.skin, HIDE.map((c, q) => mix(c, RIM[q], Math.max(smooth(.78, 1, v) * .7, smooth(.3, 0, v) * .55, smooth(.75, 1, u) * .8))), [u, v, .93, WEB], [.8 * v, tear * .6, 1, 9]); });
  // front skin from the shoulder to the wrist
  K.sheet(6, 4, (i, j) => { const f = i / 6, v = j / 4, a = f < .5 ? K.at(arm, l1 * f * 2, 0, .01) : K.at(fore, l2 * (f * 2 - 1), 0, .01), e = K.at(plane, .02, 0, .10).lerp(K.at(fore, l2, 0, .02), f); e.z += -.13 * Math.sin(f * PI); const p = a.clone().lerp(e, v); p.y -= .02 * Math.sin(v * PI) + .006; return K.put(p, f < .5 ? [[arm, 1 - v * (1 - f * 2)], [plane, v * (1 - f * 2)]] : [[fore, 1]], RIM.map((c, q) => mix(c, HIDE[q], .4 + .3 * v)), [f, v, .4, WEB], [.3, 0, 1, 8]); });
  // the arm: muscles, knobbly joints
  const limb = (b, l, r0, r1, belly) => K.tube(7, 8, SKIN, BONE, v => { const joint = Math.exp(-((v / .13) ** 2)) * .28 + Math.exp(-(((1 - v) / .13) ** 2)) * .30, r = (mix(r0, r1, v) * (1 + belly * Math.sin(v ** .7 * PI)) + joint * .036 * fat) * (v < .01 || v > .99 ? .45 : 1); return { p: K.at(b, mix(-.035, l + .035, v), 0, .012 * Math.sin(v * PI)), r: [r, r * 1.12], skin: [[b, 1]] }; });
  limb(arm, l1, .050 * fat, .030 * fat, .36); limb(fore, l2, .033 * fat, .021 * fat, .36);
  mound(K, .15 * fat, .20 * fat, .060 * fat); // the back swells into the shoulder
  for (const [i, f] of F.entries()) { const tipV = 1 + over * (1 - i * .16); K.tube(o.fr || 9, 6, SKIN, BONE, v0 => { const v = v0 * 1.0, a = at(f, v), k = v * 3 % 1, joint = v > .1 && v < .9 ? Math.exp(-((Math.min(k, 1 - k) / .12) ** 2)) * .007 : 0, r = (mix(.024 - i * .002, .007, v ** .8) + joint) * fat; return { p: a.p, r: [r, r], skin: a.skin, shade: mix(.9, .62, v) }; }); // the finger, then its nail
    K.tube(4, 5, HORN, CLAW, v => { const x = mix(.97, tipV, v), a = at(f, x); a.p.y -= v * v * over * .25; const r = .0125 * fat * (1 - v) ** .7 * (1 + over * 1.4); return { p: a.p, r: [Math.max(.0008, r), Math.max(.0008, r)], skin: a.skin }; }); }
  const claw = (b, x, len, r, out, z = .02) => K.tube(6, 6, HORN, CLAW, v => ({ p: K.at(b, x + out * Math.sin(v * 1.5) * len, .012 + (1 - Math.cos(v * 1.9)) * len * .32, z + Math.sin(v * 1.75) * len * .72), r: [r * (1 - v) ** .75 + .0008, r * .8 * (1 - v) ** .75 + .0008], skin: [[b, 1]], up: V(0, .3, 1) }));
  claw(hand, -.005, .17 * o.nail, .026 * fat, -.15); if (claws > 1) claw(hand, .045, .13 * o.nail, .021 * fat, .35); if (claws > 2) { claw(hand, .10, .10 * o.nail, .018, .6); claw(arm, l1 + .01, .16 * o.nail, .026, .5, -.03); }
}
const LEATHERS = { baby: k => leatherwing(k, { fingers: [[.50, .22, 1.02], [.48, .74, 1.42], [.38, 1.34, 1.86]], perk: 1, l1: .20, l2: .26, fat: 1.05, nail: .62, over: .04, scallop: .13, rear: [-.02, -.04, -.32], R: 7, C: 5, fr: 6 }),
  1: k => leatherwing(k, { fingers: [[1.16, .10, 1.66], [1.14, .52, 1.73], [.98, .98, 1.81], [.80, 1.48, 1.92]], nail: .8 }),
  2: k => leatherwing(k, { fingers: [[1.32, .06, 1.66], [1.28, .50, 1.73], [1.08, .97, 1.81], [.86, 1.48, 1.92]], l2: .54, nail: .95, claws: 2, over: .09, scallop: .23 }),
  3: k => leatherwing(k, { fingers: [[1.44, .02, 1.65], [1.42, .40, 1.71], [1.28, .78, 1.77], [1.06, 1.16, 1.84], [.86, 1.56, 1.94]], l2: .58, fat: 1.1, nail: 1.15, claws: 3, over: .24, scallop: .27, tear: 1, R: 9, C: 5 }) };

/* ---------- the skin, one shader for everything ---------- */
const paint = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 w9,s9;varying vec4 vW,vS;varying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=w9;vS=s9;vB=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vW,vS;varying vec3 vB;uniform vec3 tint,el9;uniform float on9,fold9;float kh=0.,kt=0.,kr=.7,kv=1.;
    float h9(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h9(i),h9(i+vec2(1,0)),f.x),mix(h9(i+vec2(0,1)),h9(i+vec2(1,1)),f.x),f.y);}
    float ce9(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h9(i+g),h9(i+g+7.7))*.55+.22;float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float u=vW.x,v=vW.y,sd=vW.z,ty=vW.w,au=abs(u),far=smoothstep(5.,16.,length(vViewPosition));
      if(ty<.7){ // a feather
        bool dn=ty>.2;float q=v*vS.x-au*.030,nz=n9(vec2(q*60.,sd*90.)),br=sin(q*620.);
        float cut=dn?.50*n9(vec2(u*7.+sd*40.,sd*17.))+.25*n9(vec2(u*19.,sd*31.)):0.;
        if(dn&&(v>1.02-cut*.55||au>1.02-.55*nz))discard;
        if(!dn&&au>.55&&nz>.84&&au>1.-(nz-.84)*2.2*smoothstep(.2,.5,v))discard;
        vec3 c=diffuseColor.rgb;float bar=smoothstep(-.55,.75,sin(v*vS.x*25.+sd*5.-au*1.2+n9(vec2(u*2.,v*9.+sd*9.))*.9));
        c=mix(c,mix(c*2.1+vec3(.055,.04,.022),c*.72,bar),vS.y*(1.-smoothstep(.70,.86,v)));
        c*=mix(.86,1.12,nz)*(1.+.05*br*(1.-far));
        float ed=max(smoothstep(.70,1.,au)*smoothstep(.35,.9,v)*.8,smoothstep(.84,.97,v+au*au*.08));c=mix(c,vec3(.56,.43,.27),ed*vS.w*.62);
        c*=1.-.45*smoothstep(.20,.0,abs(au-.09))*(1.-smoothstep(.0,.05,.05-au));
        c=mix(c,vec3(.42,.33,.22),smoothstep(.085,.045,au)*(1.-v)*.8*(1.-float(dn)));
        if(!gl_FrontFacing)c=mix(c,vec3(.36,.29,.21),.55)*mix(1.,.62,bar*vS.y);
        float tp=vS.z*on9*smoothstep(.60,.96,v+.06*(nz-.5));c=mix(c,el9*.55+.02,tp*.85);kt=tp*.30;
        kh=(1.-au*au)*.010+br*.00012*(1.-far);kr=.62;diffuseColor.rgb=c;
      } else if(ty<1.5){ // skin of a leather wing
        float w=sin(u*3.1416),n=n9(vB.xz*9.),n2=n9(vB.xz*34.),tr=vS.y;
        if(v>1.-.05*n2*n2-tr*.13*smoothstep(.45,.75,n9(vec2(u*5.+sd*50.,sd*9.))))if(w>.12)discard;
        if(tr>.1){vec2 g=vec2(u*3.,v*4.5)+sd*37.;float ho=n9(g)+.25*n9(g*4.1);if(ho>1.02&&v>.42&&w>.35)discard;kr=.6;}
        vec2 vp=vec2(u*2.2+.35*sin(v*4.3+sd*30.)+.18*n,v*3.);float ve=pow(1.-abs(sin(vp.x*3.1416)),14.)*(1.-v*.45),v2=pow(1.-abs(sin((v*7.+u*2.6+n*1.3+sd*8.)*1.5)),16.)*.6,vv=clamp(ve+v2,0.,1.);
        float pl=mix(.5+.5*sin(u*25.+n*3.),.5+.5*sin(v*46.+n*5.+sin(u*7.)),.35);
        vec3 c=diffuseColor.rgb*mix(.70,1.30,n)*mix(.88,1.12,n2);c=mix(c,vec3(.045,.012,.012),vv*.55);
        c*=mix(1.,.55+.45*w,.55+.45*fold9);c=mix(c,vec3(.36,.24,.16),smoothstep(.955,1.,v+.03*n2)*.55);
        float tp=on9*(.16+.62*smoothstep(.45,1.,v));c=mix(c,el9*mix(.20,.50,v)*mix(.7,1.2,n),tp*.44);kt=tp*(.03+.40*vv*v);
        kv=(1.-.75*vv)*(.45+.75*w)*mix(.75,1.2,n);kh=vv*.0045+pl*.0022*(1.+fold9)+n2*.0012;kr=.56;diffuseColor.rgb=c;
      } else if(ty<2.5){ // scaly arm, the colour of the animal
        float ce=ce9(vec2(u*floor(vS.y*75.+3.),v*vS.x*58.+sd*9.)),sc=smoothstep(.0,.34,ce);diffuseColor.rgb*=vec3(.205,.172,.145)*tint*mix(.70,1.12,sc)*mix(.75,1.25,n9(vB.xz*21.));kh=sc*.0011;kr=.72;
      } else { // claw
        float st=n9(vec2(u*16.,v*3.+sd*9.));diffuseColor.rgb*=mix(vec3(.30,.24,.20),vec3(1.25,1.12,.95),smoothstep(.05,.75,v))*mix(.75,1.15,st);diffuseColor.rgb=mix(diffuseColor.rgb,el9*.6,on9*.35*smoothstep(.4,1.,v));kh=st*.0016;kr=.34;
      } }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kr;')
    .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float dt=dot(sx,a)*faceDirection;vec3 gr=sign(dt)*(dFdx(kh)*a+dFdy(kh)*b);normal=normalize(abs(dt)*normal-smoothstep(24.,3.,length(vViewPosition))*gr);}`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=el9*kt;')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if(vW.w<1.5){vec3 sv=normalize((viewMatrix*vec4(kSun,0.)).xyz);float web=step(.7,vW.w),th=max(dot(-normal,sv),0.),lk=pow(max(dot(-sv,normalize(vViewPosition)),0.),3.);
      reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*kv*mix(vec3(1.,.85,.62)*.14,vec3(1.45,.90,.62)*.32,web)*(th*(.55+1.6*lk)+.10*lk);}`);
};
const looks = p => { const m = lit(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .6 }), paint); m.userData.mist = p.b.u.seen; const u = m.userData.u = { tint: p.b.u.tint, el9: { value: p.c ? new T.Color().copy(p.c) : new T.Color(0, 0, 0) }, on9: { value: p.c ? 1 : 0 }, fold9: { value: 1 } }, old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { Object.assign(s.uniforms, u); old(s, r); }; return m; };

/* ---------- on the body ---------- */
const made = {}, ball = new T.Sphere(V(1, 0, -.4), 3.4);
function wear(p, name, make, at) {
  const baby = p.k < .56, tier = baby ? 'baby' : p.tier, W = made[name + tier] ||= (() => { const K = new Kit(); make[tier](K); return K.done(); })(), { b } = p, cs = b.b.chest.scale, S = (baby ? 1.45 * p.k + .30 : 1.14 * p.k ** .9) * (baby ? 1 + .08 * p.tier : 1), mat = looks(p), yoke = new T.Group(), hip = b.b.hip, chest = b.b.chest, sides = [], hz = b.rest.hip.z - b.rest.chest.z, hy = Math.atan2(b.rest.hip.y - b.rest.chest.y, -hz);
  for (const q of [1, -1]) { const m = new T.SkinnedMesh(W.g, mat), bones = W.bones.map(() => new T.Bone()); m.castShadow = m.receiveShadow = true; m.boundingSphere = ball; W.bones.forEach((o, i) => { const e = bones[i]; e.position.set(...o.at); turn(o, o.open, e.quaternion); (o.up < 0 ? m : bones[o.up]).add(e); }); m.bind(new T.Skeleton(bones, W.inv), new T.Matrix4()); m.position.set(q * at[0] * Math.max(cs.x, 1) / S, 0, 0); m.scale.x = q; yoke.add(m); sides.push([m, bones, q]); }
  p.add('chest', yoke, [0, at[1], at[2]], [S / cs.x, S / cs.y, S / cs.z]);
  b.winged = true; const mine = sides.map(q => q[0]); (b.necks ||= []).push(...mine); yoke.addEventListener('removed', () => { for (const m of mine) m.skeleton.dispose(); b.winged = false; b.necks = b.necks.filter(m => !mine.includes(m)); }); // the bones live in a small texture, and Body.free() clears what is in necks
  const young = baby ? 1 : mix(.80, 1, smooth(.55, .95, p.k)), dir = V(), seed = Math.random() * 9; let thr = 0, ph = 0, busy = 0, sw = 0;
  p.live((t, a, dt) => {
    dt = Math.min(.05, dt || 0); const dead = a.dead || 0, fly = (a.fly || 0) * (1 - dead), run = a.run9 || 0, want = Math.max(a.rise || 0, smooth(.35, .9, a.gape || 0) * (a.bite ? .35 : 1)) * (1 - dead); thr += (want - thr) * Math.min(1, dt * 6); busy += (fly - busy) * Math.min(1, dt * 7); ph += dt * (4 + 6.5 * busy) * (baby ? 1.5 : 1);
    const open = clamp(Math.max((a.open || 0) * (1 - busy * .04), dead * .45, thr * .55, (b.ajar9 || 0) * (1 - run * .35) * (1 - dead))), T9 = thr * (1 - busy), fold = 1 - open, gust = Math.max(0, Math.sin(t * .47 + seed) - .93) * 14 * fold * (1 - run) * (1 - dead); mat.userData.u.fold9.value = fold;
    // a folded wing follows the back, which bends while walking
    dir.copy(hip.position).sub(chest.position).applyQuaternion(q1.copy(chest.quaternion).invert()); const yaw = clamp(Math.atan2(-dir.x, -dir.z), -.5, .5), pit = clamp(Math.atan2(dir.y, -dir.z) - hy, -.6, .6); sw += (yaw - sw) * Math.min(1, dt * 14); yoke.rotation.set(pit * fold * .8, sw * fold * .75, 0);
    for (let n = 0; n < 2; n++) {
      const bones = sides[n][1], q = sides[n][2], own = t * 1.35 + (n ? .35 : 0);
      for (let i = 0; i < bones.length; i++) {
        const o = W.bones[i], e = bones[i], A = o.fold, B = o.open, C = o.threat; let h, l, w;
        if (o.rear) { e.rotation.set(pit * open, sw * open * q, 0); continue; }
        // the hand opens after the arm
        const k = smooth(0, 1, clamp(open * 1.35 - o.lag * .15)); h = mix(mix(A[0], B[0], k), C[0], T9 * k); l = mix(mix(A[1], B[1], k), C[1], T9 * k); w = mix(mix(A[2], B[2], k), C[2], T9 * k);
        const beat = Math.sin(ph - o.lag), up = Math.max(0, Math.cos(ph - o.lag)); // up: 1 while the wing rises
        if (o.still) { }
        else if (o.plane) { l += busy * (beat > 0 ? beat * .50 : beat * .36) + Math.sin(own) * (.018 + .02 * open) + run * fold * (.05 + .05 * Math.abs(Math.sin(b.phase + n * PI))) * (A[1] > 0 ? 1 : -1) + gust * .10 - dead * (A[1] > 0 ? .75 : .2); w += busy * Math.cos(ph) * .16; h += gust * .05; }
        else if (o.flight) { l += busy * Math.sin(ph - o.lag) * .16 * (.4 + o.fan) + open * Math.sin(t * 2.6 + i * 1.7) * .010; h += busy * up * .10 * o.fan - gust * .10 * (o.fan - .3) + (1 - open) * Math.sin(own * .8 + i) * .004; w += gust * Math.sin(t * 31 + i) * .05; e.scale.x = young * mix(.88, 1, k); }
        else { l += busy * beat * (.10 + .12 * o.lag) + open * Math.sin(own - o.lag) * .02; h += busy * up * (i === 2 || i === 3 ? (i === 2 ? -.42 : .42) : 0) * .7; if (i === 1) h += gust * -.10; }
        e.quaternion.setFromEuler(o.plane ? eu.set(w, h, l, 'ZYX') : eu.set(w, h, l, 'YZX'));
      }
    }
  });
}
export const feather = { slot: 'wings', grow(p) { wear(p, 'f', FEATHERS, [.15, .525, .43]); } };
export const leather = { slot: 'wings', grow(p) { wear(p, 'l', LEATHERS, [.135, .505, .43]); } };
