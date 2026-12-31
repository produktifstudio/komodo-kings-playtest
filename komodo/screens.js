// What the four big screens need besides their look (screens.css): the tips while loading, the posters of the islands, the way from island to island, the picture while you sail.
const $ = i => document.getElementById(i), art = land => `url(${new URL(`screens/${land}.webp`, import.meta.url).href})`;
const TIPS = ['Stay out of red circles. Something is about to land there.', 'Tall grass hides you, unless you run.', 'You can eat almost everything you kill.', 'What you eat decides what you turn into.', 'Wild dogs come in packs. Fight with your back to a rock.', 'Two powers of the right kind melt into a new one.', 'Dash at the last moment and time slows down.', 'Dead? Your bones pay for a better nest.', 'A column of black smoke on the horizon is a plantation.', 'Rotten animals burst after they die. Do not stand there.', 'When a digger misses, its bucket gets stuck. Bite it then.', 'Fire jumps from palm to palm.', 'An animal with fire on its coat laughs at your fire. Try ice.'];
let clock = 0, i = Math.random() * TIPS.length | 0;
const tip = () => { const e = $('ltip'); if (e) e.textContent = TIPS[i++ % TIPS.length]; };
export function begin() { tip(); clock = setInterval(() => { $('ltip').classList.add('sw'); setTimeout(() => { tip(); $('ltip').classList.remove('sw'); }, 380); }, 6000); }
export const part = f => { $('bar').firstElementChild.style.transform = `scaleX(${f})`; $('lpc').textContent = Math.min(99, Math.round(f * 100)) + '%'; $('turnl').textContent = 'Loading ' + $('lpc').textContent; };
/* the picture goes away when the island behind it is ready. After an error at once, or nobody could read what went wrong */
export function ready(bad) { clearInterval(clock); $('turnl').textContent = bad ? 'Could not load. Reload the page' : 'Ready to play'; if (!bad) { $('bar').firstElementChild.style.transform = 'none'; $('lpc').textContent = '100%'; } const l = $('load'); l.classList.add('off'); setTimeout(() => l.remove(), bad ? 0 : 1200); }

export const poster = (e, land) => { e.style.setProperty('--pic', art(land)); };
/* the pictures of the two islands on offer are fetched while you still choose your prize */
export const fetch9 = l => { for (const q of l) new Image().src = art(q).slice(4, -1); };
/* seven islands on one line. n: the one you have just left. Jaka waits on every third */
export function route(n) { let e = $('isles'); if (!e) { e = document.createElement('ol'); e.id = 'isles'; $('endp').after(e); } const a = Math.max(1, n - 2); e.innerHTML = Array.from({ length: 7 }, (_, k) => a + k).map(k => `<li class="${k <= n ? 'ok' : k === n + 1 ? 'nx' : ''}${k % 3 || k <= n ? '' : ' hunt'}">${k % 3 || k <= n ? k : '<em>Jaka</em>'}</li>`).join(''); }
/* the way over: the new island as a picture, its name and its rule. The island itself is built behind it, and the game waits */
export function sail(land, name, line, go) {
  const old = $('sail'); if (old) { if (!old.there) return; old.remove(); } /* a second click on the way does nothing, a new voyage after landing does */
  const e = document.createElement('div'); e.id = 'sail'; e.innerHTML = '<i class="art"></i><div><b></b><span></span></div>'; poster(e, land); e.querySelector('b').textContent = name; e.querySelector('span').textContent = line; document.body.append(e);
  setTimeout(() => { go(); e.there = 1; setTimeout(() => { e.classList.add('off'); setTimeout(() => e.remove(), 1200); }, 1500); }, 90); /* first the picture, then the work: building an island stops the page for a moment */
}
