// A life in progress, kept in the browser or the app, so closing the game does not end it.
// It holds what you are, not where every animal stood: you come back at the nest on the same island. Dying removes it.
import { sane } from './evo/genes.js';
const KEY = 'komodo-life', V = 1, F = 'form level xp score hunger stamina size st mut clock day world past event shiny path fuse curse souls danger t tint kings kord pity won evo grew past9 genes breed raung heat loot risen miss bonesT law nat goalN ess dawn9 been9 sk0 half even9 grud9 tankD jaka spy9'.split(' ');
const num = (...l) => l.every(n => typeof n === 'number' && isFinite(n)), list = (...l) => l.every(Array.isArray), whole = s => { const m = s.me; return !!m && !!m.st && !!s.stats && list(s.land, m.mut, m.fuse, m.curse) && num(s.hp, s.land[1], m.level, m.form, m.day, m.size, m.xp, m.hunger, m.stamina, m.world, m.kings, ...Object.values(m.st)) && m.level >= 1 && m.form >= 0 && m.form < 99 && m.mut.every(q => q && typeof q.id === 'string'); }; // a damaged save counts as no save
export const read = demo => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === V && !!s.demo === !!demo && whole(s) ? s : null; } catch { return null; } };
export const drop = () => { try { localStorage.removeItem(KEY); } catch { } };
export const write = (me, stats, more) => { const s = { v: V, me: {}, stats, hp: me.max ? me.hp / me.max : 1, ...more }; for (const k of F) s.me[k] = me[k]; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { } };
export const apply = (s, me, stats) => { const c = JSON.parse(JSON.stringify(s)); Object.assign(me, c.me); me.genes = sane(me.genes); Object.assign(stats, c.stats); for (const m of me.mut) m.cd = 0; };
/* the memory of all lives: whatever is not what it should be goes back to how it started. The rest is kept */
export const tidy = (d, first) => { for (const k in first) if (typeof d[k] !== typeof first[k] || d[k] === null || typeof d[k] === 'number' && !isFinite(d[k])) d[k] = first[k]; if (Array.isArray(d.tips)) d.tips = {}; d.open = Math.max(1, d.open); d.forms9 = Array.isArray(d.forms9) ? d.forms9.filter(q => typeof q === 'string') : []; return d; };
