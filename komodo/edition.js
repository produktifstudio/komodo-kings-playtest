// Which build this is. The demo is the same game, cut off at the second evolution.
export const STEAM = ''; // the store page address goes here once it exists
export const DEMO = { evolutions: 1, days: 4, eggs: 62 };
// RELEASE is true in the build that players get: it hides the owner's edition switch and the 'keep playing' button, and EDITION alone decides what they own.
// Never edit this line by hand: tools/build.mjs writes both into the copy it makes. The browser build is always 'demo', the desktop build 'full'.
export const RELEASE = true, EDITION = 'full';
export const DESK = location.protocol === 'app:'; // running in the desktop shell?
let v = EDITION; if (!RELEASE) try { v = localStorage.getItem('komodo-edition') || EDITION; } catch { }
export const Ed = { get demo() { return v === 'demo'; }, set(x) { if (RELEASE) return; v = x; try { localStorage.setItem('komodo-edition', x); } catch { } } };
if (RELEASE) document.documentElement.classList.add('release');
// The owner's page on claude.ai can hand over the one file that is too big to copy out by other means: the tree models.
if (!RELEASE && window.claude?.use) window.claude.use('downloads').then(d => {
  const box = document.getElementById('edl'); if (!d || !box) return;
  const b = document.createElement('button'), s = document.createElement('span'); b.textContent = 'Save tree file'; s.textContent = 'For your source folder: put it in assets/ as world_1.png'; box.append(b, s);
  b.onclick = async () => { b.disabled = true; try { const r = await fetch('assets/world_1.png'); if (!r.ok) throw 0; await d.save({ filename: 'world_1.png', data: await r.blob() }); s.textContent = 'Saved. Put it in assets/ as world_1.png'; } catch (e) { s.textContent = e?.code === 'declined' ? 'Not saved. Press again when you want it.' : 'That did not work. Try again in a minute.'; } b.disabled = false; };
}).catch(() => { });
