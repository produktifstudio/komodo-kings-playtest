// Elements answer each other. One rule, easy to remember: its own element does nothing to an enemy, and the opposite hits it hardest.
//   ember and frost, storm and venom, void and spirit. Beast is plain flesh and bone, it has no opposite.
// Teeth, claws and tail have no element and always work, so no build ever stands in front of an enemy it cannot hurt.
// A few enemies are proof against every power: the Bone King until you open him, and a warded alpha until it is stunned.
import { FAM } from './gear.js';
import * as A from './sound.js';
export const OPP = { ember: 'frost', frost: 'ember', storm: 'venom', venom: 'storm', void: 'spirit', spirit: 'void' };
/* WEAK: the opposite element. OWN: what a giant still feels of its own element, everybody else feels nothing */
export const WEAK = 1.6, OWN = .35;
/* who carries an element without being a mutant, and what the five Kings are made of: Bone, Storm, Rot, Pale, Hollow */
const KIND = { cinder: 'ember', snowbull: 'frost', shade: 'void', titan: 'ember', naga: 'storm' }, ROYAL = ['beast', 'storm', 'venom', 'frost', 'void'];
let G, W; export const init = (g, w) => { G = g; W = w; };
/* el9: a common animal of an element land, or somebody who changes his element */
export const of = b => b.el9 ?? (b.kind === 'king' ? ROYAL[b.king9 ?? 0] : b.role === 'wizard' ? b.sp || '' : b.mut || KIND[b.kind] || '');
export const warded = b => b.kind === 'king' && !(b.king9 > 0) || !!b.alpha?.includes('warded') || !!b.null9;
/* proof against every power right now. Open, stunned or on the ground he is not */
export const proof = b => warded(b) && !(b.op9 || b.state === 'down' || b.state === 'stun' && b.t > 0);
/* steel: poison does nothing to it, cold only slows its turret, lightning runs through all of it. The rest is in tank.js */
const STEEL = { venom: 0, frost: OWN, storm: WEAK };
/* how much of a hit with this element gets through */
export const factor = (b, el) => { if (!el) return 1; if ((b.K.tank || b.K.mech)) return STEEL[el] ?? 1; const own = of(b); return !own ? 1 : el === own && own !== 'beast' ? b.K.boss ? OWN : b.coat9 || 0 /* a hunter in a coat, see tactics.js */ : OPP[own] === el ? WEAK : 1; };
/* can its fire burn it, its cold freeze it? */
export const holds = (b, el) => !proof(b) && factor(b, el) > 0 && !((b.K.tank || b.K.mech) && el === 'frost');
/* how much of each stat still reaches this enemy, 0 to 1. A King gets his health from the best stat that hurts him: with the one he is immune to, a venom build bit the Rot King for seven minutes */
export const through = (b, q) => q === 'str' ? 1 : b.kind === 'king' && !b.king9 ? 0 : Math.min(1, factor(b, { ven: 'venom', spd: 'storm', tou: 'frost' }[q]));
const said = (b, t, c, s) => { const n = G.time(); if (n < (b.afT || 0)) return; b.afT = n + 2.2; G.say(b, t, c, s, 2); };
/* called for every hit with magic in it. Returns what is left of the damage */
export function take(b, d, o) {
  if (d <= 0) return d; const mine = o.by !== 'other' && !o.dot; if (proof(b)) { if (mine) { said(b, 'IMMUNE', '#cfc8bb', 24); A.click(.3); G.tip('afward', 'Powers slide off it', 'Bite it. Once it is open or stunned, everything works'); } return 0; }
  const k = factor(b, o.el); if (k === 1) return d; if (mine) { if ((b.K.tank || b.K.mech)) { said(b, k > 1 ? 'WEAK SPOT' : k ? 'RESISTED' : 'IMMUNE', '#cfc8bb', 24); G.tip('afsteel', 'Steel fears lightning', b.K.mech ? 'Storm powers hit machines hard. Venom does nothing' : 'Storm powers stop the tank for two seconds. Venom does nothing'); } else if (k < 1) { said(b, k ? 'RESISTED' : 'IMMUNE', '#cfc8bb', 24); if (!k) G.tip('afown', FAM[o.el].name + ' does nothing to ' + FAM[o.el].name.toLowerCase(), 'Bite it, or use a power of another element'); } else { if (!b.felt9) { b.felt9 = 1; G.event('weak'); } said(b, 'WEAK SPOT', FAM[o.el].css, 28); G.tip('afweak', FAM[o.el].name + ' is what it fears', 'The opposite element hits 60% harder'); } } return d * k;
}
/* what stands beside a name. css: the colour of its element. sign: 1 one of your powers is what it fears, -1 none of your powers can hurt it, 0 neither */
export function badge(b) { if ((b.K.tank || b.K.mech)) return { css: '#cfc8bb', sign: G.me.mut?.length && W.fams().storm ? 1 : 0 }; const own = of(b), f = G.me.mut?.length ? W.fams() : null, l = f ? Object.keys(f) : []; if (!own && !warded(b)) return null; return { css: own ? FAM[own].css : '#cfc8bb', sign: !l.length ? 0 : proof(b) ? -1 : l.some(q => OPP[own] === q) ? 1 : l.every(q => q === own && q !== 'beast') ? -1 : 0 }; }
/* the line under the name of a King or a giant */
export const line = b => { if ((b.K.tank || b.K.mech)) return `Immune to <b style="color:${FAM.venom.css}">Venom</b>, fears <b style="color:${FAM.storm.css}">Storm</b>`; const own = of(b), n = q => `<b style="color:${FAM[q].css}">${FAM[q].name}</b>`; return [warded(b) ? proof(b) ? 'Immune to powers' : 'Open to powers' : own && own !== 'beast' ? `${b.K.boss ? 'Shrugs off' : 'Immune to'} ${n(own)}` : '', OPP[own] ? `fears ${n(OPP[own])}` : ''].filter(Boolean).join(', '); };
