// The voyage: islands without an end. A dead giant opens the sea: you take one of three prizes for the rest of this life and pick one of two islands, each with a rule of its own.
// Two islands out of three end with a last hunt. Island 2, 5, 8: the Harvester of Sawit Corp (mecha.js). Island 3, 6, 9: Jaka, who does not leave any more. Nobody has to lose against him, but he grows with every island.
import * as A from './sound.js';
import * as BE from './beam.js';
import * as RL from './relics.js';
import { FAM } from './gear.js';
import { rnd } from './island.js';
const $ = i => document.getElementById(i), { min, max } = Math;
/* [name, what it does, how many of it you can have, drawing, element of its light] */
export const CROWN = {
  slot: ['Wider mind', 'Carry one more power', 2, 'c_slot', 'void'],
  melt: ['Cauldron', 'Carry one more fusion', 2, 'c_melt', 'venom'],
  jaw: ['King\'s jaw', 'Bites hit 20% harder', 9, 'c_jaw', 'beast'],
  rage: ['Ember stone', 'Powers hit 20% harder', 9, 'c_rage', 'ember'],
  blood: ['Giant\'s blood', '25% more health', 9, 'c_blood', 'beast'],
  wind: ['Sea legs', 'Run 8% faster', 2, 'c_wind', 'frost'],
  yolk: ['Double yolk', 'One more card in every egg', 1, 'c_yolk', 'spirit'],
  hoard: ['Open chest', 'Two relics, right now', 9, 'c_hoard', 'ember'],
  life: ['Second heartbeat', 'Come back from death once on every island', 1, 'c_life', 'spirit'],
  grow: ['Bottomless belly', 'Grow 25% faster', 3, 'c_grow', 'venom'],
  trophy: ['Trophy shelf', 'Every champion drops a relic', 1, 'c_trophy', 'spirit'] };
/* the rule of an island: [name, what makes it hard, what it pays, drawing, element, the danger rules it switches on, its numbers] */
export const TWIST = {
  sky: ['Restless sky', 'Twice the storms', 'Each one leaves a relic', 't_sky', 'storm', [], { sky: .5, skyrelic: 1 }],
  champ: ['Champion ground', 'Champions keep coming, twice the usual', 'Every one of them drops a relic', 't_champ', 'ember', [], { champ: .5, trophy: 1 }],
  lean: ['Lean land', 'Meals are half as filling', 'You grow 35% faster', 't_lean', 'beast', [], { food: .5, xp: 1.35 }],
  sharp: ['Sharp teeth', 'Everything hits 25% harder', 'Power eggs come twice as often', 't_sharp', 'beast', [], { foe: 1.25, eggs: .5 }],
  night: ['Long nights', 'Bigger packs in the dark, and raptors with them', 'Double the power eggs', 't_night', 'void', [7], { eggs: .5 }],
  wanted: ['Wanted', 'Hunters come sooner and bring one more man', 'Some carry a relic, all carry Amber', 't_wanted', 'frost', [4], { manrelic: .2 }],
  old: ['Old blood', 'Twice as many herd leaders', 'They carry relics twice as often', 't_old', 'venom', [3], { alpharelic: .5 }],
  swift: ['Quick feet', 'Hunting animals are 15% faster', '35% more XP', 't_swift', 'spirit', [8], { xp: 1.35 }],
  /* the last word is what you hatch with. These five are only for the first island of a life, see again.js */
  hearts: ['Two hearts', 'Meals are 30% less filling', 'Come back from death once', 'c_life', 'spirit', [], { food: .7 }, 'life'],
  big: ['Big egg', 'You grow 15% slower', 'You hatch two levels older', 'n_start', 'venom', [], { xp: .85 }, 'old'],
  dark: ['Cursed shell', 'You hatch with a curse', 'You also hatch with a relic', 'f_curse', 'ember', [], {}, 'curse'],
  thin: ['Thin shell', '25% less health', 'Bites and powers hit 25% harder', 'shell', 'beast', [], { hp: .75, bite: 1.25, pow: 1.25 }],
  yolk: ['Double yolk', 'Power eggs are 40% rarer', 'One more card in every egg', 'c_yolk', 'spirit', [], { eggs: 1.4 }, 'yolk'] };
const LATER = ['sharp', 'night', 'wanted'], OWN = ['hearts', 'big', 'dark', 'thin', 'yolk'];
/* the rules an island further out can have, and the ones a hatchling can live with */
export const isles = () => Object.keys(TWIST).filter(k => !OWN.includes(k)), births = () => Object.keys(TWIST).filter(k => !LATER.includes(k));
/* what a rule puts into your egg */
export function gift(x) { const g = rule()?.[7]; if (g === 'life' || g === 'yolk') (me.crown ||= {})[g] = 1; else if (g === 'old') { x.older(); x.older(); } else if (g === 'curse') { x.curse(); RL.gift(RL.roll([], .5)); } }
let G, me, X, wait = 0; export const init = (g, x) => { G = g; me = g.me; X = x; };
export const fresh = () => ({ crown: {}, twist: '', prize9: null, slay9: 0, rose9: 0 });
export const n = k => me?.crown?.[k] || 0, rule = () => TWIST[me?.twist] || null;
/* a number of this island, or what it is without a rule */
export const K = (k, d = 1) => rule()?.[6][k] ?? d, dg = i => !!rule()?.[5].includes(i);
/* what the prizes add to your numbers */
export const bite = () => (1 + .20 * n('jaw')) * K('bite'), pow = () => (1 + .20 * n('rage')) * K('pow'), hp = () => (1 + .25 * n('blood')) * K('hp'), run = () => 1 + .08 * n('wind'), xp = () => (1 + .25 * n('grow')) * K('xp');
const some = (l, k) => { const o = []; l = [...l]; while (o.length < k && l.length) o.push(l.splice(rnd(l.length) | 0, 1)[0]); return o; };
/* two islands never have the same rule, and never the one you come from */
export const rules = (k = 2) => some(isles().filter(q => q !== me.twist), k);
export const medal = (art, el, r = 0) => `<s class="rl9 r${r}" style="--f:${FAM[el].css}">${RL.svg(art)}</s>`;

/* ---------- the prize on the win screen. done: it is taken, the islands may be shown ---------- */
export function prizes(done) {
  let e = $('crn'); if (!e) { e = document.createElement('div'); e.id = 'crn'; $('ends').before(e); }
  if (me.prize9 === null || me.prize9 === undefined) { const l = Object.keys(CROWN).filter(k => n(k) < CROWN[k][2]); me.prize9 = some(l, 3); }
  if (!me.prize9.length) { e.hidden = true; e.innerHTML = ''; done(); return false; }
  e.hidden = false; e.innerHTML = `<h3>Take one prize</h3>${me.prize9.map((k, i) => { const [a, t, , p, f] = CROWN[k]; return `<button data-c="${i}" style="--f:${FAM[f].css}">${medal(p, f, 2)}<b>${a}${n(k) ? ` ${n(k) + 1}` : ''}</b><span>${t}</span></button>`; }).join('')}`;
  e.onclick = q => { const b = q.target.closest('button'); if (!b || !me.prize9?.length) return; const k = me.prize9[+b.dataset.c]; if (!k) return; me.prize9 = []; (me.crown ||= {})[k] = n(k) + 1; if (k === 'hoard') for (let i = 0; i < 2; i++) RL.gift(RL.roll([], .5)); A.gong([0, 4, 7, 12, 16], .24); A.flip?.(4); X.recalc(); e.hidden = true; done(k); };
  e.querySelector('button').focus({ preventScroll: true }); return true;
}
/* what stands on an island's button */
export const say = t => { const q = TWIST[t]; return q ? `<i class="tw">${medal(q[3], q[4])}<span><em>${q[0]}</em>${q[1]}<u>${q[2]}</u></span></i>` : ''; };
/* a prize without the screen: from a night you lived through, or from the fog */
export const some1 = () => some(Object.keys(CROWN).filter(k => k !== 'hoard' && n(k) < CROWN[k][2]), 1)[0] || 'jaw', grant = k => { (me.crown ||= {})[k] = min(CROWN[k][2], n(k) + 1); X.recalc(); return k; };
export const lines = () => [...Object.keys(me.crown || {}).filter(k => CROWN[k] && n(k)).map(k => [CROWN[k][0] + (n(k) > 1 ? ` x${n(k)}` : ''), CROWN[k][1], '#ffc04d']), ...(rule() ? [[rule()[0], `${rule()[1]}. ${rule()[2]}`, '#ff8a5c']] : [])];

/* ---------- a heart that beats again ---------- */
export function rise() {
  if (me.lab || !n('life') || me.rose9 === me.world) return false; me.rose9 = me.world; up('SECOND HEARTBEAT', .6); return true;
}
export function up(t, k) { const p = me.pos, c = FAM.spirit.c; me.hp = me.max * k; me.inv = 3; me.stt = {}; me.held = null; me.netT = me.ice9 = me.stun = me.tumble = 0; me.stamina = 100; me.hunger = max(me.hunger, 40); G.say(p, t, '#fff3c4', 40, 2.4); BE.beam(p.x, p.z, { c1: BE.PALE, c2: BE.GOLD, r: 1.1, h: 40, life: 1.1, ring: 11, cracks: 6, cool: 3, dust: 1 }); G.explode(p.x, p.z, 9 + me.size, G.might() * 2, 'spirit', { idle: 1 }); for (const o of G.foes(p.x, p.z, 10)) if (!o.K.boss) G.stun(o, 1.8); G.fx.flash(p.x, p.y + 1, p.z, c, 160, .6); G.stop(.7); G.shake(1.2); A.gong([0, 4, 7, 11, 14], .26); }

/* ---------- the last hunt ---------- */
/* who ends an island: 1 nobody, 2 the machine of the company, 3 Jaka, and round again, each time a better one */
export const foe = () => [ 'jaka', '', 'mecha'][me.world % 3], due = () => !!foe() && me.slay9 !== 2, tier = () => min(9, Math.ceil(me.world / 3)), on = () => me.slay9 === 1;
/* the giant is dead, but the sea stays closed. True: the win screen has to wait */
export function hunt() { if (me.lab || !due()) return false; me.slay9 = 1; me.won = false; wait = 5; if (foe() === 'mecha') G.banner('Something is falling from the sky', 'Sawit Corp paid for this island. It wants it empty'); else G.banner('Jaka waited for this', 'He wants the dragon that killed the giant'); A.gong([5, 3, 1, 0], .26); return true; }
export function step(dt) { if (me.slay9 !== 1 || me.won || !G.playing()) return; const m = foe() === 'mecha'; if (m && X.titan()) return; const b = X.jaka(); if (b?.jaka?.fin9 && !m || b?.dead) return; if (b) { b.drop(); return; } if (wait > 5) wait = 5; if ((wait -= dt) > 0 || me.held || me.up > 0 || me.hp <= 0) return; wait = 3; if (m) X.mecha(tier()); else X.slayer(tier()); }
export function beaten() { me.slay9 = 2; X.win(); }
export const clearAll = () => { wait = 5; };
