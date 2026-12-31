// What took your health in the last seconds of a life. The death screen shows it, so a player can say why they died
const SPAN = 10, STATE = { rush: 'charge', pounce: 'pounce', swipe: 'swipe', dive: 'dive' }, NEAR = { chomp: 'bite', stomp: 'stomp', stamp: 'stomp', lash: 'tail', sweep: 'tail', swat: 'swipe', swipe: 'swipe', wheel: 'spin', drop: 'body slam', slam: 'slam', saw: 'saw', grab: 'grab', ram: 'charge', rush: 'charge', roll: 'roll' }, WORD = { fire: 'Burning', poison: 'Poison', hunger: 'Hunger', lightning: 'Lightning' };
/* the move, only when it is certain: a stone that lands late belongs to no move that runs now */
const how = (me, b) => { if (b.hk > 0 && b.kh) return 'horns'; const a = b.act; if (a && b.K?.boss) { if (a.k === 'beam') return a.t > 1.7 ? 'fire beam' : ''; return a.t > .35 && Math.hypot(b.x - me.pos.x, b.z - me.pos.z) < 2.2 * (b.size || 1) ? NEAR[a.k] || '' : ''; } return STATE[b.state] || ''; };
const put = (me, n, who, move) => { if (!(n > 0)) return; const l = me.hit9 ||= [], o = l.find(q => q.who === who && q.move === move && me.t - q.t < 3); if (o) { o.n += n; o.t = me.t; } else l.push({ who, move, n, t: me.t }); while (l.length > 12) l.shift(); };
export const blow = (me, n, b) => put(me, n, b.title || b.K?.name || '', how(me, b));
/* fire, poison, hunger: many small bits become one line */
export const drip = (me, n, by) => put(me, n, WORD[by] || by, '');
const up = s => s.charAt(0).toUpperCase() + s.slice(1);
export function html(me) { const m = {}; for (const q of me.hit9 || []) if (me.t - q.t < SPAN && q.who) { const k = up(q.who) + (q.move ? `, ${q.move}` : ''); m[k] = (m[k] || 0) + q.n; } return Object.entries(m).filter(q => q[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `<li><b>-${Math.round(n)}</b><span>${k}</span></li>`).join(''); }
