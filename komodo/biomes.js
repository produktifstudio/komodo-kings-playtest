// The kinds of island there are. All data: how each one looks, what grows, who lives there and its one house rule.
// sky: horizon away from the sun, horizon at the sun, middle away, middle at the sun, straight up, glow round the sun
const D = { // Komodo Isle, the first island. The others only name what they change
  name: 'Komodo Isle', text: 'Dry grass and a long evening sun. Once a day the whole herd runs', rule: 'Once a day the whole herd runs', css: '#e8b45a',
  sky: [[.46, .47, .60], [1.62, .80, .33], [.27, .38, .63], [.80, .56, .46], [.085, .185, .43], [1, .52, .20]], sun: [0xffb673, 7.2], dir: [-.70, .345, -.665], fog: .0030, bounce: [.34, .235, .14], env: 1.55, tone: [1, 1, 1], /* nt: how much brighter at night, nup: how much the darkest parts are lifted then, dusk: how red the evening */ nt: 1.18, nup: 1.1, dusk: 1,
  grass: [[1.18, 1, .66], [.74, .86, .42]], dirt: [1.08, .98, .84], sand: [1.72, 1.50, 1.18], rock: [1.28, 1.18, 1.05], snow: 0, lava: 0,
  blade: [[.60, .40, .155], [.74, .53, .23], [.20, .215, .055], [.33, .31, .09]], lawn: [1, 1, 0], tall: 0, // lawn: how much, how high, how green
  leaf: [1.75, 1.6, 1.05], stone: [1.22, 1.1, .95], palm: [1, 1, 1], trees: 58, shrubs: 230, palms: 26, bushes: 16, wood: .40, bare: 0,
  water: [[.19, .36, .31], [.010, .070, .105]], foam: [1.05, .86, .68], far: 0x7d7146, peaks: [[.72, .95, .55], [1.25, 1, .85], [.8, 0, 1.3]], /* the far hills: colour of the woods, of the rock, then how much wood, snow, and how rough */ map: { sand: [232, 204, 150], ground: [190, 150, 86], tall: [128, 130, 60], rock: [122, 98, 78], pond: [70, 120, 118] },
  cloud: 1, air: null, animals: {}, hunger: 1, breath: 1, eggs: 1, fire: 0 };
const B = (o) => ({ ...D, ...o });
export const BIOMES = {
  savanna: D,
  jungle: B({ nt: 1, nup: .6, name: 'Rain Isle', text: 'Tall grass everywhere. Hard rain comes every day, and then nobody hears you', rule: 'In hard rain nobody hears you', css: '#7ed07a',
    sky: [[.50, .60, .60], [1.10, .98, .62], [.30, .47, .58], [.62, .70, .60], [.09, .23, .40], [.95, .78, .44]], sun: [0xffe6b8, 6.4], dir: [-.52, .62, -.58], fog: .0052, bounce: [.16, .22, .10], cloud: 0.55, env: 1.5, tone: [.96, 1.03, .93], dusk: .7,
    grass: [[.62, .92, .40], [.40, .72, .26]], dirt: [.74, .66, .50], sand: [1.42, 1.30, 1.04], rock: [.86, .96, .78], blade: [[.22, .30, .07], [.34, .42, .11], [.085, .20, .035], [.17, .32, .06]], lawn: [2.2, 1.25, .3], tall: .11,
    leaf: [.95, 1.45, .62], stone: [.92, 1.02, .82], palm: [.84, .97, .80], trees: 92, shrubs: 300, palms: 44, bushes: 30, wood: .26, water: [[.13, .36, .27], [.008, .085, .085]], foam: [.92, .92, .84], far: 0x4c6a44, peaks: [[.60, .95, .45], [.95, 1, .90], [1, 0, 1.3]],
    map: { sand: [216, 200, 156], ground: [104, 140, 70], tall: [62, 108, 50], rock: [96, 104, 84], pond: [58, 118, 110] }, air: { n: 260, c: [1.0, 1.0, .55], size: .035, v: [.25, .06, .15], glow: 1.4 },
    animals: { boar: 1.5, piglet: 1.4, chicken: 1.4, chick: 1.4, deer: .8, cow: .5, tiger: 1.6 }, hunger: .92 }),
  mesa: B({ nt: 1.3, nup: 1.3, gl: .75, name: 'Red Mesa', text: 'More power eggs, but you get hungry faster. Once a day a wall of sand comes', rule: 'Once a day a wall of sand comes', css: '#e07a4a',
    sky: [[.66, .60, .56], [1.45, .96, .55], [.34, .48, .70], [.78, .68, .58], [.07, .21, .50], [1, .74, .42]], sun: [0xffdcb0, 7.6], dir: [-.55, .56, -.62], fog: .0027, bounce: [.42, .22, .12], cloud: 0.42, flip: -1, env: 1.45, tone: [1.05, .98, .92],
    grass: [[1.30, .78, .44], [1.12, .74, .40]], dirt: [1.42, .84, .56], sand: [1.86, 1.28, .84], rock: [1.72, .92, .62], blade: [[.62, .42, .17], [.80, .60, .28], [.36, .34, .12], [.46, .40, .16]], lawn: [.42, .8, -.25], tall: -.03,
    leaf: [1.5, 1.45, .85], stone: [1.66, .92, .66], palm: [1.05, 1.05, .8], trees: 24, shrubs: 150, palms: 20, bushes: 30, wood: .52, water: [[.20, .42, .38], [.010, .085, .13]], far: 0x9a5a3c, peaks: [[.8, 1, .7], [1.2, 1, .92], [.45, 0, 1.3]],
    map: { sand: [240, 190, 132], ground: [204, 122, 74], tall: [168, 140, 64], rock: [150, 78, 54], pond: [70, 130, 126] }, air: { n: 420, c: [1, .72, .45], size: .03, v: [2.6, .1, 1.6], glow: .5 },
    animals: { deer: 1.2, eagle: 1.6, ptero: 1.4, cow: .6, buffalo: .7, rival: 1.4, lioness: 1.3 }, hunger: 1.18, eggs: .72 }),
  ember: B({ name: 'Ember Isle', text: 'Fire falls from the sky, so watch for red rings. What burns here is roasted', rule: 'Fire falls. Stay out of red rings', css: '#ff6a3a',
    sky: [[.27, .21, .25], [1.30, .44, .18], [.17, .14, .20], [.55, .27, .21], [.055, .055, .10], [1, .34, .11]], sun: [0xff9c5e, 6.2], dir: [-.70, .36, -.62], fog: .0050, bounce: [.22, .10, .07], cloud: 0.9, white: .42, env: 2.5, tone: [1.70, 1.52, 1.49], nt: 1.6, nup: 1.2, dusk: .4, gl: .72 /* how strong the light of the crystals lies on the ground */,
    grass: [[.44, .37, .33], [.38, .34, .30]], dirt: [.42, .38, .37], sand: [.52, .47, .47], rock: [.50, .44, .44], lava: 1, blade: [[.34, .24, .15], [.44, .30, .17], [.19, .17, .09], [.26, .22, .11]], lawn: [.5, .85, -.3], tall: -.01,
    leaf: [.9, .62, .38], stone: [.50, .45, .45], palm: [.72, .50, .36], trees: 52, shrubs: 70, palms: 8, bushes: 24, wood: .36, bare: 1, water: [[.10, .15, .16], [.012, .035, .055]], foam: [.80, .66, .58], far: 0x4a3a38, peaks: [[.55, .50, .45], [.70, .55, .52], [.35, 0, 1.3]],
    map: { sand: [118, 104, 102], ground: [92, 78, 74], tall: [112, 94, 58], rock: [62, 50, 50], pond: [66, 92, 98] }, air: { n: 700, c: [1, .42, .12], size: .035, v: [.7, .55, .4], glow: 3.2 },
    animals: { cow: .5, deer: .7, fawn: .7, boar: 1.2, rat: 1.4, rival: 1.6, ptero: 1.6 }, eggs: .82, fire: 1 }),
  frost: B({ nt: 1, nup: .6, name: 'Frost Isle', text: 'Big deer herds. The white cold takes your breath, and the ice is thin', rule: 'The ice is thin in places', css: '#a8dcf5',
    sky: [[.60, .68, .80], [1.22, .96, .80], [.34, .47, .70], [.72, .70, .78], [.095, .22, .47], [1, .76, .56]], sun: [0xffe0c4, 6.0], dir: [-.68, .40, -.62], fog: .0042, bounce: [.50, .54, .62], cloud: 0.6, flip: -1, env: 1.25, tone: [.97, 1, 1.05],
    grass: [[.86, .82, .74], [.72, .76, .70]], dirt: [.80, .80, .82], sand: [1.20, 1.20, 1.22], rock: [.92, .96, 1.04], snow: 1, blade: [[.62, .56, .44], [.78, .74, .64], [.42, .46, .40], [.56, .58, .50]], lawn: [.55, .9, -.2], tall: 0,
    leaf: [1.55, 2.35, 3.9], stone: [.92, .97, 1.06], palm: [1, 1.1, 1.1], trees: 66, shrubs: 120, palms: 0, bushes: 10, wood: .34, bare: .5, water: [[.22, .36, .42], [.012, .060, .11]], foam: [.98, 1, 1.04], far: 0xa9b4c4, peaks: [[.42, .55, .50], [.50, .50, .55], [.5, 1, 1.3]],
    map: { sand: [196, 200, 208], ground: [226, 234, 242], tall: [176, 178, 150], rock: [128, 136, 150], pond: [120, 168, 190] }, air: { n: 1500, c: [1, 1, 1], size: .045, v: [.9, -1.5, .5], glow: .95 },
    animals: { deer: 1.7, fawn: 1.5, buffalo: 1.3, chicken: .7, chick: .7, piglet: .8 }, breath: .82 }),
  coral: B({ nt: 1, nup: .6, name: 'Coral Ring', text: 'Hardly any cover, and eagles know it. Once a day the sea goes out', rule: 'Once a day the sea goes out', css: '#5fd8d0',
    sky: [[.52, .68, .76], [1.08, .96, .76], [.26, .50, .74], [.52, .66, .76], [.055, .22, .54], [1, .84, .58]], sun: [0xffeed2, 7.0], dir: [-.50, .66, -.56], fog: .0024, bounce: [.40, .38, .30], cloud: 0.5, flip: -1, env: 1.45, tone: [1, 1, .98],
    grass: [[.98, 1.12, .60], [.62, .94, .42]], dirt: [1.50, 1.38, 1.12], sand: [2.10, 1.98, 1.70], rock: [1.30, 1.28, 1.18], blade: [[.46, .46, .16], [.60, .58, .24], [.17, .29, .07], [.29, .41, .11]], lawn: [1.05, .85, .15], tall: -.015,
    leaf: [1.15, 1.45, .75], stone: [1.32, 1.28, 1.16], palm: [.96, 1.0, .84], trees: 18, shrubs: 170, palms: 74, bushes: 20, wood: .46, water: [[.15, .62, .56], [.008, .15, .23]], foam: [1.08, 1.06, .98], far: 0x6d8a72, peaks: [[.70, 1.02, .55], [1.35, 1.10, .95], [1, 0, 1.3]],
    map: { sand: [250, 236, 200], ground: [170, 186, 104], tall: [108, 146, 70], rock: [150, 142, 124], pond: [80, 176, 170] }, air: null,
    animals: { chicken: 1.6, chick: 1.5, rat: 1.6, eagle: 1.7, cow: .7, deer: .8, buffalo: .8 }, eggs: .88 }) };
export const biomes = Object.keys(BIOMES);
