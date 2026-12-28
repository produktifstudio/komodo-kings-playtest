// Every number and every rule that shapes the game, in one place.
export const TUNE = {
  walk: 3.0, sneak: 1.55, run: 7.2, lunge: 12.5, drain: 12, regain: 36, rest: .85, bite: 6, bite3: 11, whip: 14, dash: 20, shot: 8, tired: 38, hunger: .46, starve: .05, maxMut: 6, maxFuse: 3, hunt: 74, alpha: .09, mutant: .24, comboTime: 15, comboMin: 8, comboHit: 5, frenzyTime: 8, scentTime: 7, scentWait: 5, statMax: 25, maxLv: 20,
  day: 150, night: 65, kit: 75, podEvery: 290, // the second easy egg, and the time between two guarded ones
  levels: [35, 55, 90, 280, 480, 720, 1010, 1200, 1450, 1750, 2050, 2400, 2800, 3200, 3700, 4200, 4600, 5300, 6000, 6800, 7700, 8800],
};
// How often something wants to hurt you, for each body from 0 to 5. All of it in one place
export const PACE = {
  sky: [[100, 140], [85, 115], [75, 105], [65, 95], [60, 90], [60, 90]], // seconds between two attacks from the air, all birds together
  crowd: [[50, 70], [60, 80], [65, 85], [70, 90], [75, 95], [75, 95]], worth: .16, // seconds between two crowds of weak animals, and the part of a level all of them together are worth
  first: 60, hunt: 112, dot: 9, // the first group of hunters after you grew, seconds between two groups, less for each dot under the map
  dots: [0, 0, 2, 4, 5, 5], floor: [0, 0, 0, 1, 1, 2], // the most and the fewest dots for a body of this size
  truce: 150, camp: 150, lead: 9, // the peace after a top group fell, how long a camp waits for you, and the seconds from the word to the first of them on the island
  guest: 200, // how long the island has no strong visitor (the rival, the tank) after the last one left
};
// The forms you evolve through. at: the level you evolve at
export const FORMS = [
  { name: 'Hatchling', at: 1, size: .42, hp: 48, bite: 7, eats: 'rats, chicks and jungle fowl' },
  { name: 'Juvenile', at: 4, size: .60, hp: 82, bite: 13, eats: 'piglets and fawns' },
  { name: 'Prowler', at: 8, size: .84, hp: 130, bite: 22, eats: 'deer, wild boar and wild dogs' },
  { name: 'Stalker', at: 12, size: 1.10, hp: 195, bite: 36, eats: 'cows, eagles and adult komodos' },
  { name: 'Dragon', at: 17, size: 1.40, hp: 275, bite: 54, eats: 'water buffalo, and the King' },
  { name: 'Elder Dragon', at: 23, size: 1.70, hp: 370, bite: 78, eats: 'everything on the island' },
];
export const form = i => { const f = FORMS[Math.min(i, 5)], x = Math.max(0, i - 5); return x ? { ...f, name: f.name + ' ' + ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(9, x)], at: f.at + 6 * x, size: f.size + .25 * Math.min(4, x) + .06 * Math.max(0, x - 4), hp: f.hp * 1.36 ** x, bite: f.bite * 1.43 ** x } : f; };
// t: the form you need before you can really hunt it. hear: how far it notices you walking. n: how many live on the island, for each form you reach
export const KINDS = {
  rat: { name: 'Rat', t: 0, hp: 5, xp: 5, food: 7, walk: .7, run: 4.7, wind: 1.6, hear: 4.2, r: .10, stride: .30, gulp: 1, size: 1.7, cry: 'rat', n: [8, 6, 3, 2, 2, 2] },
  chick: { name: 'Chick', t: 0, hp: 4, xp: 4, food: 6, walk: .5, run: 3.6, wind: 1.5, hear: 4, r: .10, stride: 1, gulp: 1, size: .68, shape: 'chicken', geo: 'chick', bird: 1, cry: 'chick', mom: 'chicken', herd: 6, n: [4, 3, 2, 1, 0, 0] },
  chicken: { name: 'Jungle fowl', t: 0, hp: 12, xp: 9, food: 11, walk: .5, run: 5.7, wind: 2.2, hear: 6.5, r: .18, stride: 1, gulp: 1, size: 1.18, herd: 7, bird: 1, n: [6, 6, 4, 3, 3, 3] },
  piglet: { name: 'Piglet', t: 1, hp: 32, xp: 23, food: 19, walk: .7, run: 6.4, wind: 3, hear: 7, r: .25, stride: .4, size: .5, shape: 'boar', geo: 'piglet', cry: 'piglet', mom: 'boar', herd: 6, gz: [.75, .3], n: [1, 6, 4, 3, 2, 2] },
  fawn: { name: 'Fawn', t: 1, hp: 27, xp: 21, food: 18, walk: .8, run: 7.4, wind: 3, hear: 9, r: .22, stride: .55, size: .55, shape: 'deer', geo: 'fawn', cry: 'deer', mom: 'deer', herd: 8, gz: [1.75, .45], n: [1, 5, 4, 3, 2, 2] },
  deer: { name: 'Deer', t: 2, hp: 62, xp: 46, food: 30, walk: .8, run: 9.8, wind: 4.6, hear: 14, r: .4, stride: 1.0, herd: 9, gz: [1.75, .45], n: [2, 3, 6, 5, 4, 4] },
  boar: { name: 'Wild boar', t: 2, hp: 215, xp: 74, food: 34, walk: .7, run: 7.6, wind: 6, hear: 10, r: .45, stride: .72, dmg: 19, brave: 1, gz: [.75, .3], n: [1, 2, 5, 5, 4, 3] },
  dog: { name: 'Wild dog', t: 2, hp: 74, xp: 40, food: 22, walk: 1.6, run: 7.3, wind: 9, hear: 15, r: .32, stride: .75, size: 1.08, dmg: 11, hunts: 1, gz: [1.1, .3], tint: [1, .97, .94], n: [0, 0, 0, 0, 0, 0] },
  raptor: { name: 'Raptor', t: 2, hp: 90, xp: 52, food: 26, walk: 1.6, run: 9.3, wind: 9, hear: 18, r: .34, size: .55, dmg: 13, hunts: 1, rex: 1, raptor: 1, shape: 'trex', cry: 'raptor', n: [0, 0, 0, 0, 0, 0] },
  cow: { name: 'Cow', t: 3, hp: 700, xp: 150, food: 52, walk: .7, run: 7.3, wind: 7, hear: 12, r: .7, stride: 1.2, latch: 1, dmg: 24, kick: 1, herd: 12, gz: [1.25, .45], n: [2, 3, 4, 7, 6, 6] },
  eagle: { name: 'Sea eagle', t: 3, hp: 75, xp: 85, food: 24, walk: 0, run: 0, wind: 9, hear: 0, r: .35, dmg: 15, hunts: 1, sky: 1, size: 1.15, n: [1, 1, 2, 2, 0, 0] },
  ptero: { name: 'Pterodactyl', t: 4, hp: 175, xp: 260, food: 60, walk: 0, run: 0, wind: 9, hear: 0, r: .7, dmg: 40, hunts: 1, sky: 1, big: 1, size: 2.7, n: [0, 0, 0, 1, 2, 3] },
  rival: { name: 'Adult komodo', t: 3, hp: 270, xp: 150, food: 46, walk: 1.3, run: 6.3, wind: 9, hear: 15, r: .5, dmg: 24, body: 'komodo', hunts: 1, n: [1, 1, 2, 3, 3, 3] },
  buffalo: { name: 'Water buffalo', t: 4, hp: 3500, xp: 380, food: 85, walk: .6, run: 7.9, wind: 9, hear: 11, r: .9, stride: 1.25, latch: 1, dmg: 50, brave: 1, kick: 1, stomp: 1, herd: 9, gz: [1.15, .45], n: [0, 1, 2, 3, 5, 6] },
  bull: { name: 'Fighting bull', t: 3, isl: 2, hp: 3300, xp: 280, food: 74, walk: .8, run: 8.7, wind: 9, hear: 14, r: .8, stride: 1.15, latch: 1, dmg: 46, brave: 1, kick: 1, stomp: 1, herd: 9, gz: [1.15, .45], n: [0, 0, 2, 3, 4, 4] },
  tiger: { name: 'Tiger', t: 3, isl: 2, hp: 1500, xp: 260, food: 58, walk: 1.5, run: 8.8, wind: 9, hear: 18, r: .42, stride: 1.0, size: 1.32, dmg: 38, hunts: 1, cat: 1, gz: [1.0, .3], n: [0, 0, 1, 2, 2, 3] },
  lioness: { name: 'Lioness', t: 3, isl: 3, hp: 1000, xp: 190, food: 50, walk: 1.4, run: 8.9, wind: 9, hear: 17, r: .42, stride: 1.0, size: 1.22, dmg: 30, hunts: 1, cat: 1, pride: 1, herd: 14, gz: [1.0, .3], n: [0, 0, 2, 3, 3, 4] },
  lion: { name: 'Lion', t: 4, isl: 3, hp: 2500, xp: 420, food: 70, walk: 1.4, run: 8.4, wind: 9, hear: 17, r: .5, stride: 1.05, size: 1.42, dmg: 46, hunts: 1, cat: 1, pride: 1, herd: 14, mom: 'lioness', gz: [1.0, .3], n: [0, 0, 1, 1, 1, 2] },
  trex: { name: 'Tyrannosaur', t: 5, isl: 4, hp: 15000, xp: 2200, food: 100, walk: 2.2, run: 8.6, wind: 99, hear: 26, r: 1.15, size: 1.75, dmg: 90, hunts: 1, rex: 1, latch: 1, n: [0, 0, 0, 1, 1, 1] },
  jeep: { name: 'Hunter jeep', t: 3, hp: 1900, xp: 380, food: 0, walk: 6, run: 12, wind: 99, hear: 0, r: .95, dmg: 44, man: 1, car: 1, hunts: 1, n: [0, 0, 0, 0, 0, 0] },
  tank: { name: 'Hunter tank', t: 3, hp: 4000, xp: 2400, food: 0, walk: 3, run: 6, wind: 99, hear: 0, r: 1.5, dmg: 44, man: 1, car: 1, tank: 1, hunts: 1, n: [0, 0, 0, 0, 0, 0] },
  man: { name: 'Hunter', t: 2, hp: 105, xp: 64, food: 34, walk: 2.3, run: 5.1, wind: 9, hear: 0, r: .3, dmg: 21, man: 1, hunts: 1, n: [0, 0, 0, 0, 0, 0] },
  titan: { name: 'The Colossus', t: 4, hp: 210000, xp: 5000, food: 100, walk: 2, run: 5.6, wind: 99, hear: 99, r: 2.3, dmg: 62, body: 'komodo', geo: 'colossus', tint: [1, 1, 1], hunts: 1, boss: 1, n: [0, 0, 0, 0, 0, 0] },
  naga: { name: 'Naga Tiga', t: 4, hp: 225000, xp: 6500, food: 100, walk: 2, run: 5.8, wind: 99, hear: 99, r: 2.3, dmg: 66, body: 'komodo', geo: 'colossus', tint: [.62, .74, 1.05], hunts: 1, boss: 1, n: [0, 0, 0, 0, 0, 0] },
  mecha: { name: 'The Harvester', t: 4, hp: 205000, xp: 7000, food: 0, walk: 0, run: 0, wind: 99, hear: 99, r: 1.7, dmg: 58, tint: [1, 1, 1], hunts: 1, boss: 1, mech: 1, n: [0, 0, 0, 0, 0, 0] },
  cutter: { name: 'Cutter', t: 3, hp: 1600, xp: 240, food: 0, walk: 3, run: 3.7, wind: 99, hear: 99, r: .62, dmg: 26, tint: [1, 1, 1], shape: 'mecha', hunts: 1, mech: 1, n: [0, 0, 0, 0, 0, 0] },
  kraken: { name: 'The Kraken', t: 4, hp: 205000, xp: 6300, food: 0, walk: 0, run: 0, wind: 99, hear: 99, r: 1.7, dmg: 60, tint: [1, 1, 1], hunts: 1, boss: 1, n: [0, 0, 0, 0, 0, 0] },
  pango: { name: 'Giling', t: 4, hp: 205000, xp: 6500, food: 0, walk: 0, run: 0, wind: 99, hear: 99, r: 1.7, dmg: 62, tint: [1, 1, 1], hunts: 1, boss: 1, n: [0, 0, 0, 0, 0, 0] },
  ape: { name: 'Buto', t: 4, hp: 215000, xp: 6000, food: 100, walk: 2.4, run: 7.4, wind: 99, hear: 99, r: 2.0, dmg: 60, tint: [1, 1, 1], hunts: 1, boss: 1, n: [0, 0, 0, 0, 0, 0] },
  // one rare animal for each island, see natives.js. Its health and its reward are worked out from the player when it is born
  warden: { name: 'The Broken Horn', t: 2, hp: 1000, xp: 100, food: 100, walk: .9, run: 8.2, wind: 99, hear: 20, r: .95, stride: 1.25, size: 1.30, shape: 'buffalo', geo: 'warden', cry: 'warden', dmg: 50, nat: 1, gz: [1.15, .45], n: [0, 0, 0, 0, 0, 0] },
  calf: { name: 'Buffalo calf', t: 2, hp: 90, xp: 30, food: 24, walk: .8, run: 7.0, wind: 9, hear: 12, r: .4, stride: .8, size: .72, shape: 'buffalo', geo: 'calf', cry: 'cow', mom: 'warden', herd: 16, gz: [1.15, .45], n: [0, 0, 0, 0, 0, 0] },
  shade: { name: 'Night Tiger', t: 2, hp: 1000, xp: 100, food: 100, walk: 1.5, run: 9.4, wind: 99, hear: 20, r: .5, stride: 1.1, size: 1.62, shape: 'tiger', geo: 'shade', cry: 'shade', tint: [.030, .040, .072], dmg: 48, nat: 1, hunts: 1, gz: [1.0, .3], n: [0, 0, 0, 0, 0, 0] },
  rockback: { name: 'Rockback', t: 2, hp: 1000, xp: 100, food: 100, walk: .9, run: 7.4, wind: 99, hear: 14, r: .62, stride: .72, size: 1.75, shape: 'boar', geo: 'rockback', cry: 'rockback', dmg: 40, nat: 1, gz: [.75, .3], n: [0, 0, 0, 0, 0, 0] },
  cinder: { name: 'Cinder Dog', t: 2, hp: 400, xp: 40, food: 80, walk: 1.7, run: 8.0, wind: 99, hear: 18, r: .4, stride: .75, size: 1.42, shape: 'dog', geo: 'cinder', cry: 'cinder', tint: [1, 1, 1], dmg: 25, nat: 1, hunts: 1, gz: [1.1, .3], n: [0, 0, 0, 0, 0, 0] },
  snowbull: { name: 'Snow Bull', t: 2, hp: 1000, xp: 100, food: 100, walk: .8, run: 7.8, wind: 99, hear: 16, r: .9, stride: 1.15, size: 1.28, shape: 'bull', geo: 'snowbull', cry: 'snowbull', tint: [1, 1, 1], dmg: 46, nat: 1, gz: [1.15, .45], n: [0, 0, 0, 0, 0, 0] },
  reefcrab: { name: 'Reef Crab', t: 2, hp: 1000, xp: 100, food: 100, walk: .9, run: 6.6, wind: 99, hear: 9, r: .85, stride: 1, size: 1.45, shape: 'reefcrab', cry: 'reefcrab', tint: [1, 1, 1], dmg: 42, nat: 1, crab: 1, n: [0, 0, 0, 0, 0, 0] },
  king: { name: 'The King', t: 4, hp: 27000, xp: 900, food: 100, walk: 1.6, run: 7.2, wind: 99, hear: 40, r: .85, dmg: 46, body: 'komodo', hunts: 1, n: [0, 0, 0, 0, 0, 0] },
};
// Five stats. A point every level. One stat takes 25: 14% a point up to 15, 8% after that, see eff() in play.js. A life that ends with the first giant gives you about 24
export const STATS = {
  str: { n: 'Strength', c: '#ff7a55', t: 'Bites, Ember and Beast powers. Critical hits do 4% more', m: [[3, 'Bone breaker', 'Bites stagger anything your size or smaller'], [6, 'Giant killer', 'Hunt animals one size bigger'], [10, 'Finisher', 'Critical hits kill animals that have less than 15% health'], [15, 'Apex', 'A third bite is always a critical hit']] },
  spd: { n: 'Speed', c: '#7fd8ff', t: 'Storm powers. Move 3% faster and tire 7% slower', m: [[3, 'Long dash', 'Dash almost twice as far, for half the stamina'], [6, 'Second wind', 'You catch your breath twice as fast'], [10, 'Slipstream', 'Dashing through an enemy cuts it for 120% of your Speed'], [15, 'Blur', 'Dodging an attack gives your stamina back']] },
  ven: { n: 'Venom', c: '#a6e34a', t: 'Venom powers, and poison that burns 40% harder', m: [[3, 'Slow poison', 'Poisoned animals run at half speed'], [6, 'Feeding poison', 'Your poison heals you'], [10, 'Overdose', 'Five stacks of poison burst for 200% of your Venom'], [15, 'Epidemic', 'When a poisoned animal dies, everything near it is poisoned']] },
  tou: { n: 'Toughness', c: '#ffc65a', t: 'Frost powers. 9% more health, and hits hurt 3% less', m: [[3, 'Heavy body', 'Eagles cannot lift you and nothing throws you off'], [6, 'Last stand', 'Survive one killing blow every day'], [10, 'Barbed hide', 'Whatever hits you takes 120% of your Toughness'], [15, 'Unbroken', 'Below half health you take 35% less damage']] },
  sen: { n: 'Instinct', c: '#d0a8ff', t: 'Void and Spirit powers. 2.5% more critical chance, better ambushes', m: [[3, 'Sixth sense', 'Predators always show on the map, and eagles warn you sooner'], [6, 'Egg sense', 'Every power egg shows on the map'], [10, 'Weak points', 'Hits from behind are always critical'], [15, 'Fate', 'One more power in every egg, and better luck']] } };
// Which stat each family of powers grows with
export const SCALE = { storm: 'spd', ember: 'str', beast: 'str', venom: 'ven', void: 'sen', spirit: 'sen', frost: 'tou' };
// The islands, in order. Each one brings animals the last one did not have
export const ISLES = [['Komodo Isle', ''], ['Tiger Coast', 'Tigers hunt in the tall grass here, and the bulls do not run'], ['Sunburnt Plains', 'A pride of lions owns this place'], ['Rex Valley', 'Something very old is still alive here'], ['The Far Isles', 'Everything you have met, all at once']], isle = n => n > 4 ? [ISLES[4][0] + ' ' + (n - 4), ISLES[4][1]] : ISLES[n - 1];
// Who waits at the end of each island, once the Kings are dead
export const BOSSES = [
  { k: 'titan', name: 'The Colossus', line: 'It walks out of the sea. Break its legs to bring it down', dead: 'The Colossus is dead', won: 'You killed the Colossus', c: [1, .5, .12] },
  { k: 'ape', name: 'Buto', line: 'He threw the last dragon off this island. Break the mask', dead: 'Buto is dead', won: 'You killed Buto', c: [1, .75, .4] },
  { k: 'naga', name: 'Naga Tiga', line: 'Three heads that spit lightning. Stand between the beams', dead: 'Naga Tiga is dead', won: 'You killed Naga Tiga', c: [.35, .7, 1] },
  { k: 'kraken', name: 'The Kraken', line: 'It tears the sky open and drops on you. Bite the arms that hit the ground', dead: 'The Kraken is gone', won: 'You sent the Kraken back', c: [.42, 1, .22] },
  { k: 'pango', name: 'Giling', line: 'That hill is asleep. Bite the ball right before it hits you', dead: 'Giling is a hill again', won: 'You put Giling back to sleep', c: [1, .62, .22] } ];
// What you are born with: two free points
export const BORN = { str: 'Born strong', spd: 'Born fast', ven: 'Born venomous', tou: 'Born tough', sen: 'Born sly' };
// One surprise a day, from the second day on
export const DAYS = {
  swarm: ['Rat plague', 'Rats all over the island. Eat as many as you can'], eagles: ['Eagle season', 'Twice as many predators in the sky'], bloom: ['Mutant bloom', 'Most animals are mutants today, and mutants grow you faster'], rain: ['Egg rain', 'Power eggs are falling from the sky'],
  feast: ['The feast', 'Everything you eat grows you 50% more'], famine: ['Famine', 'Few animals left. Each one is worth twice as much'], giants: ['Day of giants', 'Animals are bigger, tougher and worth more'],
  storm: ['Lightning day', 'Lightning hits the ground all day. Lead your enemies into it'], hunted: ['The hunt', 'Two angry adults are looking for you. One of them carries a power egg'], gold: ['Golden day', 'Golden animals all over the island'], manhunt: ['Hunting season', 'Every hunter is worth twice as much today'], alphas: ['Day of alphas', 'Alphas everywhere. Every third one you kill trains a power'], rush: ['Wild wind', 'Everything runs faster today, and so do you'] };
// The light on each island after the first
export const LIGHT = [[1, 1, 1], [1.20, .82, .78], [.86, 1.06, .90], [1.0, .84, 1.22], [.82, .98, 1.22]];
// What to tell someone who just died
export const TIPS = {
  'Jaka': 'Bite once from too far away and he rolls. After two or three rolls he is out of breath. Then go in.',
  'The Broken Horn': 'He is blind on the side without a horn. Stay there, and step aside when he runs.', 'Night Tiger': 'It stops when you look at it. Watch for the ring, then dash out of it.', 'Rockback': 'It cannot turn when it runs. Let it hit a rock and the stone comes off.', 'Cinder Dog': 'Lead them into the water. Without their fire they are only dogs.', 'Snow Bull': 'Dash through the cold wave. After that his feet are stuck in the ice.', 'Reef Crab': 'Its claws stop every bite from the front. Hit it from the side with your tail.',
  'the mountain': 'Every red ring on Ember Isle is a rock on its way down. Keep moving, or let it land on your dinner.', 'Hunter tank': 'Keep walking when the red line follows you. Bite the engine at its back.', 'Hunter captain': 'His grenades land where you were. Keep moving.', 'Trapper': 'Dash when he raises the net gun.', 'Sea eagle': 'Eagles only dive at what they can see. Tall grass hides you, a dash (tap Shift) makes them miss, and one ranged hit knocks them down.', 'Adult komodo': 'Adults eat young komodos. Break their line of sight in tall grass and sneak away with C.', 'Wild dog': 'Dogs hunt together. Keep a rock at your back, kill the leader first, or lose them in tall grass.', 'Tiger': 'A tiger crouches before it jumps. Leave the ring at the last moment.', 'Lioness': 'The pride takes turns. Fight at the edge, not in the middle.', 'Lion': 'His roar takes your breath away. Save stamina for it.', 'Fighting bull': 'It turns badly. Let it run past, then go for the legs.', 'Tyrannosaur': 'Stay behind its legs. In front of the mouth you last one bite.', 'Cow': 'A cow kicks behind and charges in front. Bite from the side.', 'Exo hunter': 'It has to land to cool down. That is when you bite. Lightning brings it down early.', 'Warlock': 'Bite him while he is casting. He hates being touched.', 'Raung': 'Start walking when the red ring locks and he always misses. Then bite: his fists are stuck in the ground.', 'Hunter jeep': 'Run sideways when its gun lights up.',
  'Wild boar': 'A boar runs in a straight line. Dash sideways and let it hit a rock.', 'Water buffalo': 'Leave buffalo alone until you are a Dragon.', 'Pterodactyl': 'It has two attacks. A red circle is a dive, so dash out late. A red line is a flyby, so step off the line. A ranged hit brings it down.', 'Hunter': 'Hunters aim before they shoot. When the red line locks on, run sideways, dash or get behind a rock.', 'The Colossus': 'Dash through the shockwaves, stay near its legs, shoot its mouth while it charges the beam, and keep stamina for when it falls.',
  'The Bone King': 'He runs in a straight line. Stand in front of a rock, then step aside.', 'The Storm King': 'When he stands up and opens his wings, dash into the wind.', 'The Rot King': 'Keep moving. He has a mouth for every direction you stand still in.', 'The Pale King': 'His first move is a lie. Wait for the second one.', 'Buto': 'Hit his rocks back with your tail. When he beats his chest, go in and bite.', 'Naga Tiga': 'Three beams leave two gaps. Stand in one.', 'The King': 'The King gets faster at half health. Keep a power ready for it.', hunger: 'Rats and jungle fowl are quick meals. Press Q to smell where they are.' };

// Alphas: tougher animals with a twist. Two twists from the third day on
export const TWIST = { swift: ['Swift', 'faster'], armor: ['Armored', 'takes less damage'], volatile: ['Volatile', 'explodes when it dies'], regen: ['Undying', 'heals itself'], thorns: ['Thorny', 'hurts you when you bite'], frenzied: ['Savage', 'hits harder'], warded: ['Warded', 'powers slide off it'] };
// Danger: extra rules you switch on yourself. Each level keeps the ones before it. Beating the last boss opens the next
export const DANGER = [['Easy', 'Enemies hit 40% softer and you grow a little faster'], ['Normal', 'The way it is meant to be played'], ['Danger 1', 'Enemies hit 20% harder'], ['Danger 2', 'Animals have 30% more health'], ['Danger 3', 'Twice as many alphas'], ['Danger 4', 'Hunters come sooner, with one more man'], ['Danger 5', 'Fewer power eggs'], ['Danger 6', 'Hunger drops 50% faster'], ['Danger 7', 'Longer nights, bigger packs'], ['Danger 8', 'Hunting animals are 15% faster'], ['Danger 9', 'The King comes with a guard, the last boss has 40% more health'], ['Danger 10', 'You hatch with a curse']];
