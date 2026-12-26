// Which build this is. The demo is the same game, cut off at the second evolution.
export const STEAM = ''; // the store page address goes here once it exists
export const DEMO = { evolutions: 1, days: 4 };
// RELEASE is true in the build that players get: it hides the owner's edition switch and the 'keep playing' button, and EDITION alone decides what they own.
// Never edit this line by hand: tools/build.mjs writes both into the copy it makes. 'web' is always the demo, 'beta' (the full game for itch.io) and the desktop build are 'full'.
export const RELEASE = true, EDITION = 'full';
export const BETA = '0.14.1'; // the beta build writes its version here. The menu shows it, so that a player can say which one broke
export const DESK = location.protocol === 'app:'; // running in the desktop shell?
let v = EDITION; if (!RELEASE) try { v = localStorage.getItem('komodo-edition') || EDITION; } catch { }
export const Ed = { get demo() { return v === 'demo'; }, set(x) { if (RELEASE) return; v = x; try { localStorage.setItem('komodo-edition', x); } catch { } } };
if (RELEASE) document.documentElement.classList.add('release');
