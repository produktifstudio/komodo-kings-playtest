// Is this a phone or a tablet? Then everything that lies on the graphics card is smaller: a phone closes a page that takes too much memory, and says nothing. Nothing here changes a computer.
// The first pointer is a finger: that is how it is known (a laptop with a touch screen has a mouse first). ?phone=1 or 0 decides by hand, for tests. The desktop shell never is one.
import { DESK } from './edition.js';
const by = /[?&]phone=([01])/.exec(location.search)?.[1];
export const PHONE = !DESK && (by ? by === '1' : !!globalThis.matchMedia?.('(pointer:coarse)').matches);
/* the smaller copy of a picture in assets/, written by tools/small.py. SAME: your own skin, the colours of the ground and what is small already stay as they are */
const SAME = /m_komodo|_m\.webp|(grass|rocks|_03|_02)_d\./;
export const small = u => PHONE && !SAME.test(u) ? u.replace(/^assets\/(?=[\w.]+$)/, 'assets/small/') : u;
/* how many dots wide: the shadow of the whole island, the sharp shadow round you, the marks on the ground (near, far) */
export const SHADE = PHONE ? 2048 : 4096, SHARP = PHONE ? 1536 : 2048, MARKS = PHONE ? [1024, 768] : [2048, 1536], MARKS_LOW = PHONE ? [1024, 768] : [1024, 1024];
