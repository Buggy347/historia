// data/items.js - part of Historia (see DESIGN.md for how the files fit together).
//  Everything that can be stored and carried (ITEMS), food spoiling (SPOIL),
//  and drawing item pictures (drawShapes, drawItemIcon).

// ----- ITEMS -----
// Everything that can be stored in the stockpile and carried by villagers.
// One entry per item: adding an item to the game is adding a line here (plus
// whatever gets or uses it). Plain data only, so it can come from a mod file.
//   name:   shown in counters and hover text
//   unit:   what it's called when carried ("Carrying berries")
//   stack:  how many fit on one stockpile tile
//   from:   'start' or 'end': which side of the stockpile its stacks fill from
//   icon:   its picture, a list of shapes (see drawShapes)
//   dot:    the marker over a villager carrying it (shape, size, color, and
//           where it sits next to the villager's middle)
//   food:   true = villagers eat it (what spoils fastest first, but not the
//           seed kept back for the fields, see eatMeal)
//   safe:   true: eating it never makes anyone sick (see BAD_FOOD)
//   spoils: the share of it that rots each day in the stockpile (0.1 = a
//           tenth a day; left out = it keeps). See SPOIL.
//   group:  a kind it belongs to, that a recipe can ask for ("any grain"; 'roots': for
//           Oceania's earth oven, see data/local-names.js)
//   memory: a mood memory (a key of MOOD_CAUSES) for a meal with it in it
//   weapon: villagers without a weapon take it and fight with it (a key of WEAPONS)
//   supply: while the stockpile holds some, it changes a village factor
//           (see villageFactor in politics.js, supplyFactor in stockpile.js):
//           { factor: 'spoil', value: 0.6 (times), perDay: about this many
//           used up each day, seasons: only then (left out = always),
//           text: what it does, for its tooltip }
//   worth:  what it's worth in barter (set from ITEM_WORTH below)
//   store:  the kind of goods it is for a stockpile area (a key of STOCK_KINDS;
//           left out: worked out by stockKind below)
// Small pictures for crop items (see ITEMS): a sheaf of grain, a pile of three
// round things (peas, onions...), and the dot over a villager carrying one.
function sheafIcon(stalk, ear) {
  return [
    { shape: 'line', x1: -5, y1: 8, x2: -2, y2: -3, color: stalk, width: 2 },
    { shape: 'line', x1: 0,  y1: 8, x2: 0,  y2: -4, color: stalk, width: 2 },
    { shape: 'line', x1: 5,  y1: 8, x2: 2,  y2: -3, color: stalk, width: 2 },
    { shape: 'circle', x: -3, y: -5, r: 3, color: ear, outline: 0x676633 },
    { shape: 'circle', x: 3,  y: -5, r: 3, color: ear, outline: 0x676633 },
    { shape: 'circle', x: 0,  y: -7, r: 3, color: ear, outline: 0x676633 },
  ];
}
// Millet: three long spikes on their stalks.
function spikeIcon(spike) {
  return [
    { shape: 'line', x1: -5, y1: 9, x2: -4, y2: 1, color: 0x676633, width: 2 },
    { shape: 'line', x1: 0, y1: 9, x2: 0, y2: 0, color: 0x676633, width: 2 },
    { shape: 'line', x1: 5, y1: 9, x2: 4, y2: 1, color: 0x676633, width: 2 },
    { shape: 'rect', x: -7, y: -6, w: 4, h: 9, color: spike, outline: 0x676633 },
    { shape: 'rect', x: 3, y: -6, w: 4, h: 9, color: spike, outline: 0x676633 },
    { shape: 'rect', x: -2, y: -9, w: 4, h: 10, color: spike, outline: 0x676633 },
  ];
}
function pileIcon(color, outline, r) {
  return [
    { shape: 'circle', x: -r, y: r * 0.7,  r: r, color: color, outline: outline },
    { shape: 'circle', x: r,  y: r * 0.7,  r: r, color: color, outline: outline },
    { shape: 'circle', x: 0,  y: -r * 0.7, r: r, color: color, outline: outline },
  ];
}
function cropDot(color) {
  return { shape: 'circle', size: 4, color: color, dx: 8, dy: 8 };
}
const ITEMS = {
  berries: {
    name: 'Berries', unit: 'berries', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.1,
    // A little pile of berries: three red circles with dark outlines.
    icon: [
      { shape: 'circle', x: -4, y: 3,  r: 4, color: 0xb33831, outline: 0x6e2727 },
      { shape: 'circle', x: 4,  y: 3,  r: 4, color: 0xb33831, outline: 0x6e2727 },
      { shape: 'circle', x: 0,  y: -3, r: 4, color: 0xb33831, outline: 0x6e2727 },
    ],
    dot: { shape: 'circle', size: 4, color: 0xb33831, dx: 8, dy: -8 },
  },
  // Bread (see RECIPES): a brown loaf with cuts on top. It goes stale fast,
  // so it's eaten first. Eating it is a happy memory ("memory", see MOOD_CAUSES).
  bread: {
    name: 'Bread', unit: 'bread', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.12, memory: 'ateBread', safe: true,
    icon: [
      { shape: 'circle', x: -4, y: 1, r: 6, color: 0xe6904e, outline: 0x4c3e24 },
      { shape: 'circle', x: 4,  y: 1, r: 6, color: 0xe6904e, outline: 0x4c3e24 },
      { shape: 'rect', x: -4, y: -5, w: 8, h: 12, color: 0xe6904e },
      { shape: 'line', x1: -5, y1: -2, x2: -2, y2: 3, color: 0x676633, width: 2 },
      { shape: 'line', x1: 1, y1: -2, x2: 4, y2: 3, color: 0x676633, width: 2 },
    ],
    dot: cropDot(0xe6904e) },
  // Meat from hunting (see ANIMALS): it goes off fast, so cook or dry it. (A
  // little slower than stew, so villagers eat the stew first.)
  meat: {
    name: 'Meat', unit: 'meat', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.14,
    // A leg of meat: the bone sticks out.
    icon: [
      { shape: 'line', x1: -8, y1: 7, x2: 0, y2: 0, color: 0xfdcbb0, width: 3 },
      { shape: 'circle', x: -8, y: 7, r: 2, color: 0xfdcbb0, outline: 0x6e2727 },
      { shape: 'circle', x: 2, y: -2, r: 6.5, color: 0xb33831, outline: 0x6e2727 },
      { shape: 'circle', x: 4, y: -4, r: 2, color: 0xea4f36 },
    ],
    dot: cropDot(0xea4f36) },
  // Milk and eggs from livestock (see LIVESTOCK): milk is drunk as it is, but
  // goes off in days; eggs are raw food, for stew.
  milk: {
    name: 'Milk', unit: 'milk', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.25, safe: true,
    // A clay jug with milk in it.
    icon: [
      { shape: 'circle', x: 0, y: 2, r: 7, color: 0xab947a, outline: 0x4c3e24 },
      { shape: 'rect', x: -4, y: -8, w: 8, h: 6, color: 0xab947a, outline: 0x4c3e24 },
      { shape: 'rect', x: -3, y: -8, w: 6, h: 2, color: 0xffffff },
    ],
    dot: cropDot(0xffffff) },
  eggs: {
    name: 'Eggs', unit: 'eggs', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.06,
    icon: pileIcon(0xffffff, 0xab947a, 4), dot: cropDot(0xfdcbb0) },
  // Stew (see RECIPES): cooked from any raw food at a campfire or hearth. It
  // spoils fast, so it's eaten first; it never makes anyone sick.
  stew: {
    name: 'Stew', unit: 'stew', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.15, memory: 'ateStew', safe: true,
    // A dark pot of brown stew with bits in it.
    icon: [
      { shape: 'circle', x: 0, y: 2, r: 7, color: 0x3e3546, outline: 0x2e222f },
      { shape: 'rect', x: -7, y: -5, w: 14, h: 5, color: 0x9e4539, outline: 0x2e222f },
      { shape: 'circle', x: -3, y: -3, r: 1.5, color: 0xf9c22b },
      { shape: 'circle', x: 3, y: -2, r: 1.5, color: 0x91db69 },
    ],
    dot: cropDot(0x9e4539) },
  // Dried food (see RECIPES): made at a drying rack from food that spoils. It
  // keeps, so it's eaten last (food for the winter), and never makes anyone sick.
  driedFood: {
    name: 'Dried food', unit: 'dried food', stack: STACK_SIZE, from: 'start', food: true, safe: true,
    // Three dark strips tied together.
    icon: [
      { shape: 'rect', x: -7, y: -7, w: 4, h: 14, color: 0x9e4539, outline: 0x4c3e24 },
      { shape: 'rect', x: -2, y: -7, w: 4, h: 14, color: 0xcd683d, outline: 0x4c3e24 },
      { shape: 'rect', x: 3, y: -7, w: 4, h: 14, color: 0x9e4539, outline: 0x4c3e24 },
      { shape: 'line', x1: -8, y1: -2, x2: 8, y2: -2, color: 0xfbb954, width: 2 },
    ],
    dot: cropDot(0xcd683d) },
  // Grains (see CROPS): a sheaf each, in its own colours. Dry grain keeps.
  // group: 'grain': the mill grinds any of them (see RECIPES).
  barley: { name: 'Barley', unit: 'barley', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xfbb954, 0xfbb954), dot: cropDot(0xfbb954) },
  oats:   { name: 'Oats', unit: 'oats', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xa2a947, 0xb2ba90), dot: cropDot(0xb2ba90) },
  wheat:  { name: 'Wheat', unit: 'wheat', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xe6904e, 0xfbb954), dot: cropDot(0xfbb954) },
  rye:    { name: 'Rye', unit: 'rye', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x676633, 0xab947a), dot: cropDot(0xab947a) },
  // The staple grains of other continents (see PLACES): millet and rice (Asia), millet and sorghum
  // (Africa), maize (the Americas). The mill grinds them too.
  foxtailMillet: { name: 'Foxtail millet', unit: 'foxtail millet', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: spikeIcon(0xfbb954), dot: cropDot(0xfbb954) },
  rice:    { name: 'Rice', unit: 'rice', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xb2ba90, 0xc7dcd0), dot: cropDot(0xc7dcd0) },
  pearlMillet: { name: 'Pearl millet', unit: 'pearl millet', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: spikeIcon(0xb2ba90), dot: cropDot(0xb2ba90) },
  sorghum: { name: 'Sorghum', unit: 'sorghum', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x676633, 0xb33831), dot: cropDot(0xb33831) },
  maize:   { name: 'Maize', unit: 'maize', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: [
      { shape: 'rect', x: -3, y: -8, w: 6, h: 16, color: 0xf9c22b, outline: 0xe6904e },
      { shape: 'line', x1: -3, y1: 8, x2: -6, y2: -4, color: 0x91db69, width: 2 },
      { shape: 'line', x1: 3, y1: 8, x2: 6, y2: -4, color: 0x91db69, width: 2 },
    ],
    dot: cropDot(0xf9c22b) },
  // Fonio (Africa: the fastest grain) and quinoa (the Andes: it stands frost).
  fonio:   { name: 'Fonio', unit: 'fonio', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xa2a947, 0xfdcbb0), dot: cropDot(0xfdcbb0) },
  quinoa:  { name: 'Quinoa', unit: 'quinoa', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x9e4539, 0xe6904e), dot: cropDot(0xe6904e) },
  // North America's first crops: goosefoot, tiny dark seeds to pound like
  // grain, and sunflower seeds, eaten as they are.
  goosefoot: { name: 'Goosefoot', unit: 'goosefoot', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x676633, 0xa24b6f), dot: cropDot(0xa24b6f) },
  sunflower: { name: 'Sunflower seeds', unit: 'sunflower seeds', stack: STACK_SIZE, from: 'start', food: true,
    icon: [
      { shape: 'circle', x: 0, y: 0, r: 8, color: 0xf9c22b, outline: 0xe6904e },
      { shape: 'circle', x: 0, y: 0, r: 4.5, color: 0x4c3e24 },
    ],
    dot: cropDot(0x4c3e24) },
  // Peas and beans (dried, so they keep), and vegetables (they spoil): a little pile each.
  peas:    { name: 'Peas', unit: 'peas', stack: STACK_SIZE, from: 'start', food: true,
    icon: pileIcon(0x91db69, 0x676633, 3.5), dot: cropDot(0x91db69) },
  beans:   { name: 'Beans', unit: 'beans', stack: STACK_SIZE, from: 'start', food: true,
    icon: pileIcon(0x9e4539, 0x4c3e24, 3.5), dot: cropDot(0x9e4539) },
  cabbage: { name: 'Cabbage', unit: 'cabbage', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.04,
    icon: [
      { shape: 'circle', x: 0, y: 0, r: 8, color: 0x91db69, outline: 0x676633 },
      { shape: 'line', x1: 0, y1: -7, x2: 0, y2: 7, color: 0x676633 },
      { shape: 'line', x1: -5, y1: -4, x2: 0, y2: 2, color: 0x676633 },
      { shape: 'line', x1: 5, y1: -4, x2: 0, y2: 2, color: 0x676633 },
    ],
    dot: cropDot(0x91db69) },
  onions:  { name: 'Onions', unit: 'onions', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.01,
    icon: pileIcon(0xe6904e, 0x4c3e24, 4.5), dot: cropDot(0xe6904e) },
  turnips: { name: 'Turnips', unit: 'turnips', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.015,
    icon: [
      { shape: 'line', x1: -2, y1: -3, x2: -4, y2: -9, color: 0x91db69, width: 2 },
      { shape: 'line', x1: 2, y1: -3, x2: 4, y2: -9, color: 0x91db69, width: 2 },
      { shape: 'circle', x: 0, y: 2, r: 6, color: 0xffffff, outline: 0x905ea9 },
      { shape: 'rect', x: -5, y: -3, w: 10, h: 3, color: 0x905ea9 },
    ],
    dot: cropDot(0xffffff) },
  // Taro (Oceania): a brown root, it keeps a while.
  taro:    { name: 'Taro', unit: 'taro', stack: STACK_SIZE, from: 'start', food: true, group: 'roots', spoils: 0.015,
    icon: pileIcon(0xab947a, 0x4c3e24, 5), dot: cropDot(0xab947a) },
  // The fast crops and the ones that last the winter of the other continents
  // (see CROPS): roots and squash keep a while in store.
  yams:        { name: 'Yams', unit: 'yams', stack: STACK_SIZE, from: 'start', food: true, group: 'roots', spoils: 0.01,
    icon: pileIcon(0x6e2727, 0x4c3e24, 5), dot: cropDot(0x6e2727) },
  squash:      { name: 'Squash', unit: 'squash', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.01,
    icon: [
      { shape: 'circle', x: 0, y: 1, r: 7, color: 0xf79617, outline: 0x9e4539 },
      { shape: 'line', x1: 0, y1: -6, x2: 2, y2: -9, color: 0x239063, width: 2 },
    ],
    dot: cropDot(0xf79617) },
  sunchokes:   { name: 'Sunchokes', unit: 'sunchokes', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.015,
    icon: pileIcon(0xfdcbb0, 0xab947a, 4), dot: cropDot(0xfdcbb0) },
  potatoes:    { name: 'Potatoes', unit: 'potatoes', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.01,
    icon: pileIcon(0xab947a, 0x676633, 4.5), dot: cropDot(0xab947a) },
  sweetPotato: { name: 'Sweet potatoes', unit: 'sweet potatoes', stack: STACK_SIZE, from: 'start', food: true, group: 'roots', spoils: 0.015,
    icon: pileIcon(0xcd683d, 0x9e4539, 4.5), dot: cropDot(0xcd683d) },
  // The fruit of the islands' trees: bananas and breadfruit go soft within
  // days, coconuts keep for months in their shells. (Breadfruit goes into the
  // earth oven with the roots, so it's in their group.)
  bananas:     { name: 'Bananas', unit: 'bananas', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.08,
    icon: [
      { shape: 'poly', points: [[-7, -6], [-3, -7], [0, 2], [7, 5], [5, 8], [-3, 6]], color: 0xf9c22b, outline: 0x676633 },
      { shape: 'line', x1: -5, y1: -6, x2: -5, y2: -9, color: 0x676633, width: 2 },
    ],
    dot: cropDot(0xf9c22b) },
  breadfruit:  { name: 'Breadfruit', unit: 'breadfruit', stack: STACK_SIZE, from: 'start', food: true, group: 'roots', spoils: 0.08,
    icon: [
      { shape: 'circle', x: 0, y: 1, r: 7.5, color: 0xa2a947, outline: 0x676633 },
      ...[[-3, -2], [2, -3], [-4, 3], [1, 2], [4, 4]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 0.9, color: 0x676633 })),
      { shape: 'line', x1: 0, y1: -6, x2: 1, y2: -9, color: 0x239063, width: 2 },
    ],
    dot: cropDot(0xa2a947) },
  coconuts:    { name: 'Coconuts', unit: 'coconuts', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.005,
    icon: [
      { shape: 'circle', x: 0, y: 0, r: 7.5, color: 0x9e4539, outline: 0x4c3e24 },
      ...[[-2, -3], [2, -3], [0, 0]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 1.2, color: 0x2e222f })),
    ],
    dot: cropDot(0x9e4539) },
  // Flour (see RECIPES): a pale sack tied at the top. Not eaten as it is.
  flour: {
    name: 'Flour', unit: 'flour', stack: STACK_SIZE, from: 'end', store: 'dry',
    icon: [
      { shape: 'rect', x: -6, y: -4, w: 12, h: 12, color: 0xffffff, outline: 0xab947a },
      { shape: 'rect', x: -3, y: -8, w: 6, h: 4, color: 0xffffff, outline: 0xab947a },
      { shape: 'line', x1: -4, y1: -4, x2: 4, y2: -4, color: 0x4c3e24, width: 2 },
    ],
    dot: { shape: 'rect', size: 5, color: 0xffffff, dx: 8, dy: 8 },
  },
  // Spears (see RECIPES): a long shaft with a dark, hardened point. "weapon":
  // a villager without one takes it and fights with it (a key of WEAPONS).
  spear: {
    name: 'Spear', unit: 'spears', stack: 5, from: 'end', weapon: 'spear',
    icon: [
      { shape: 'line', x1: -8, y1: 8, x2: 6, y2: -6, color: 0x9e4539, width: 2 },
      { shape: 'line', x1: 5, y1: -5, x2: 9, y2: -9, color: 0x4c3e24, width: 3 },
    ],
    dot: { shape: 'rect', size: 3, color: 0x9e4539, dx: -8, dy: 8 },
  },
  // Iron spears (Smithing, see RECIPES): the same shaft with a grey iron head.
  ironSpear: {
    fireproof: true, name: 'Iron spear', unit: 'iron spears', stack: 5, from: 'end', weapon: 'ironSpear',
    icon: [
      { shape: 'line', x1: -8, y1: 8, x2: 5, y2: -5, color: 0x9e4539, width: 2 },
      { shape: 'line', x1: 4, y1: -4, x2: 9, y2: -9, color: 0x9babb2, width: 3 },
    ],
    dot: { shape: 'rect', size: 3, color: 0x9babb2, dx: -8, dy: 2 },
  },
  wood: {
    name: 'Wood', unit: 'wood', stack: STACK_SIZE, from: 'end', store: 'materials',
    // Two brown logs, one on top of the other, with lighter cut ends.
    icon: [
      { shape: 'rect',   x: -9, y: 1,    w: 16, h: 5, color: 0x9e4539 },
      { shape: 'circle', x: 7,  y: 3.5,  r: 2.5,      color: 0xe6904e },
      { shape: 'rect',   x: -9, y: -5,   w: 16, h: 5, color: 0x9e4539 },
      { shape: 'circle', x: 7,  y: -2.5, r: 2.5,      color: 0xe6904e },
    ],
    dot: { shape: 'rect', size: 7, color: 0x9e4539, dx: -8, dy: -8 },
  },
  // Stone, mined from rocks (Actions: Mine rocks): a pile of grey blocks.
  // Stone walls are built from it.
  stone: {
    fireproof: true, name: 'Stone', unit: 'stone', stack: STACK_SIZE, from: 'end', store: 'materials',
    icon: [
      { shape: 'rect', x: -9, y: 1,  w: 8, h: 6, color: 0x9babb2, outline: 0x625565 },
      { shape: 'rect', x: 1,  y: 1,  w: 8, h: 6, color: 0x9babb2, outline: 0x625565 },
      { shape: 'rect', x: -4, y: -6, w: 8, h: 6, color: 0x9babb2, outline: 0x625565 },
    ],
    dot: { shape: 'rect', size: 6, color: 0x9babb2, dx: 0, dy: 12 },
  },
  // Iron ore: mined from the ore veins in hills (ironRock in TILES). Iron
  // spears are made from it, once the village knows Smithing.
  ironOre: {
    fireproof: true, name: 'Iron ore', unit: 'iron ore', stack: STACK_SIZE, from: 'end', store: 'materials',
    // Rusty red-brown lumps.
    icon: [
      { shape: 'circle', x: -4, y: 3, r: 5, color: 0x9e4539, outline: 0x4c3e24 },
      { shape: 'circle', x: 4, y: 2, r: 4, color: 0x6e2727, outline: 0x4c3e24 },
      { shape: 'circle', x: 0, y: -4, r: 4, color: 0x9e4539, outline: 0x4c3e24 },
    ],
    dot: { shape: 'circle', size: 3, color: 0x9e4539, dx: 8, dy: 12 },
  },
  treeSeeds: {
    name: 'Tree seeds', unit: 'tree seeds', stack: STACK_SIZE, from: 'end',
    // A few small tan seeds.
    icon: [
      { shape: 'circle', x: -4, y: 2,  r: 3, color: 0xf9c22b, outline: 0x676633 },
      { shape: 'circle', x: 4,  y: 2,  r: 3, color: 0xf9c22b, outline: 0x676633 },
      { shape: 'circle', x: 0,  y: -3, r: 3, color: 0xf9c22b, outline: 0x676633 },
    ],
    dot: { shape: 'circle', size: 3, color: 0xf9c22b, dx: 0, dy: -12 },
  },
  // Healing herbs (picked wild, see HERBS): for remedies. Dried, so they keep.
  herbs: {
    name: 'Healing herbs', unit: 'herbs', stack: STACK_SIZE, from: 'end',
    // A tied bunch with pale flowers.
    icon: [
      { shape: 'line', x1: 0, y1: 8, x2: -5, y2: -4, color: 0x239063, width: 2 },
      { shape: 'line', x1: 0, y1: 8, x2: 0, y2: -5, color: 0x239063, width: 2 },
      { shape: 'line', x1: 0, y1: 8, x2: 5, y2: -4, color: 0x239063, width: 2 },
      { shape: 'circle', x: -5, y: -5, r: 2.5, color: 0xffffff, outline: 0xa884f3 },
      { shape: 'circle', x: 0, y: -7, r: 2.5, color: 0xffffff, outline: 0xa884f3 },
      { shape: 'circle', x: 5, y: -5, r: 2.5, color: 0xffffff, outline: 0xa884f3 },
    ],
    dot: { shape: 'circle', size: 4, color: 0x91db69, dx: -8, dy: -8 },
  },
  // ----- Trade goods (brought by merchants, see data/merchants.js) -----
  // Salt: a supply (see "supply" above): while the stockpile has some, food
  // spoils slower. A little is used up each day.
  salt: {
    fireproof: true, name: 'Salt', unit: 'salt', stack: STACK_SIZE, from: 'end',
    supply: { factor: 'spoil', value: 0.6, perDay: 0.2, text: 'Food spoils 40% slower' },
    // A small wooden bowl heaped with white salt.
    icon: [
      { shape: 'circle', x: -3, y: -1, r: 4, color: 0xffffff, outline: 0x9babb2 },
      { shape: 'circle', x: 3, y: -1, r: 4, color: 0xffffff, outline: 0x9babb2 },
      { shape: 'rect', x: -8, y: 1, w: 16, h: 6, color: 0x9e4539, outline: 0x4c3e24 },
    ],
    dot: { shape: 'rect', size: 4, color: 0xffffff, dx: -8, dy: -2 },
  },
  // Cloth: a supply in a winter with frost (whenCold, see climate.js): villagers
  // lose warmth slower outdoors (warm clothes). Some wears out each of those days.
  cloth: {
    name: 'Cloth', unit: 'cloth', stack: STACK_SIZE, from: 'end',
    supply: { factor: 'cold', value: 0.7, perDay: 0.35, whenCold: true, text: 'In the cold season, villagers lose warmth 30% slower outdoors' },
    // A folded bolt of blue cloth.
    icon: [
      { shape: 'rect', x: -8, y: -6, w: 16, h: 12, color: 0x4d9be6, outline: 0x323353 },
      { shape: 'line', x1: -8, y1: -1, x2: 8, y2: -1, color: 0x323353 },
      { shape: 'line', x1: -8, y1: 3, x2: 8, y2: 3, color: 0x323353 },
    ],
    dot: { shape: 'rect', size: 5, color: 0x4d9be6, dx: 8, dy: 2 },
  },
  // Wool from sheep and llamas (see LIVESTOCK): woven into cloth at a loom.
  wool: {
    name: 'Wool', unit: 'wool', stack: STACK_SIZE, from: 'end',
    // A fluffy white bundle.
    icon: [[-4, 1], [4, 1], [0, -4], [0, 4]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 4.5, color: 0xffffff, outline: 0x9babb2 })),
    dot: { shape: 'circle', size: 6, color: 0xffffff, dx: 8, dy: 2 },
  },
  // Hides from hunting (see ANIMALS): like cloth, but not as warm.
  hides: {
    name: 'Hides', unit: 'hides', stack: STACK_SIZE, from: 'end',
    supply: { factor: 'cold', value: 0.85, perDay: 0.3, whenCold: true, text: 'In the cold season, villagers lose warmth 15% slower outdoors' },
    // A stretched hide.
    icon: [
      { shape: 'poly', points: [[-8, -8], [-3, -5], [3, -5], [8, -8], [6, 0], [8, 8], [3, 5], [-3, 5], [-8, 8], [-6, 0]], color: 0xcd683d, outline: 0x4c3e24 },
      { shape: 'line', x1: 0, y1: -4, x2: 0, y2: 4, color: 0x9e4539 },
    ],
    dot: { shape: 'rect', size: 5, color: 0xcd683d, dx: 8, dy: 2 },
  },
  // Honey, maple sugar (North America) and wine: food that keeps and never makes anyone sick, and a
  // happy memory with the meal.
  honey: {
    name: 'Honey', unit: 'honey', stack: STACK_SIZE, from: 'start', food: true, safe: true, memory: 'ateTreat',
    // A round clay pot of golden honey.
    icon: [
      { shape: 'circle', x: 0, y: 2, r: 7, color: 0xf9c22b, outline: 0x9e4539 },
      { shape: 'rect', x: -4, y: -8, w: 8, h: 4, color: 0x9e4539 },
    ],
    dot: cropDot(0xf9c22b) },
  mapleSugar: {
    name: 'Maple sugar', unit: 'maple sugar', stack: STACK_SIZE, from: 'start', food: true, safe: true, memory: 'ateTreat',
    // A brown cake of sugar in a birch-bark box.
    icon: [
      { shape: 'rect', x: -8, y: -3, w: 16, h: 10, color: 0xab947a, outline: 0x4c3e24 },
      { shape: 'rect', x: -6, y: -7, w: 12, h: 6, color: 0xcd683d, outline: 0x6e2727 },
    ],
    dot: cropDot(0xcd683d) },
  wine: {
    name: 'Wine', unit: 'wine', stack: STACK_SIZE, from: 'start', food: true, safe: true, memory: 'ateTreat',
    // A dark red jug with a narrow neck.
    icon: [
      { shape: 'circle', x: 0, y: 3, r: 6, color: 0x6e2727, outline: 0x3e3546 },
      { shape: 'rect', x: -2, y: -8, w: 4, h: 6, color: 0x6e2727, outline: 0x3e3546 },
    ],
    dot: cropDot(0x6e2727) },
};
// What things are worth in barter (see data/merchants.js): a merchant asks
// for goods worth as much as what they give (times MERCHANT.markup). Items
// left out can't be traded.
const ITEM_WORTH = {
  berries: 1, bread: 2, driedFood: 1.5, flour: 1.5, wood: 1, stone: 1, ironOre: 2, treeSeeds: 1, herbs: 2,
  spear: 6, ironSpear: 12, salt: 4, cloth: 5, honey: 3, mapleSugar: 3, wine: 3, hides: 2, wool: 1.5,
};
for (const [item, worth] of Object.entries(ITEM_WORTH)) {
  ITEMS[item].worth = worth;
}
// Crops (grains, roots, peas...) are worth 1 each.
for (const item of Object.keys(ITEMS)) {
  if (ITEMS[item].food && ITEMS[item].worth === undefined) ITEMS[item].worth = 1;
}
// The order items are listed in (and who gets stockpile room first when
// there isn't enough).
const ITEM_ORDER = ['berries', 'milk', 'eggs', 'meat', 'bread', 'stew', 'driedFood', 'barley', 'oats', 'wheat', 'rye', 'peas', 'beans', 'cabbage', 'onions', 'turnips', 'foxtailMillet', 'rice', 'pearlMillet', 'sorghum', 'maize', 'fonio', 'quinoa', 'goosefoot', 'sunflower', 'taro', 'yams', 'squash', 'sunchokes', 'potatoes', 'sweetPotato', 'bananas', 'breadfruit', 'coconuts', 'flour', 'spear', 'ironSpear', 'wood', 'stone', 'ironOre', 'treeSeeds', 'herbs', 'honey', 'mapleSugar', 'wine', 'salt', 'cloth', 'hides', 'wool'];
// The kinds of goods a stockpile area can take (picked in the Areas and Zones
// panel; the rules are in stockpile.js). Every item is one kind (stockKind).
// The keys are in saves: never rename one. A new kind is one more entry, and
// "store" on its items.
//   label: its button    about: its tooltip    color: its dot on the tiles
const STOCK_KINDS = {
  fresh:     { label: 'Fresh food', about: 'Food that spoils: berries, meat, milk, cooked food, vegetables. It keeps longer under a roof.', color: 0xea4f36 },
  dry:       { label: 'Dry food', about: 'Food that keeps: grain, flour, peas, dried food, honey.', color: 0xf9c22b },
  materials: { label: 'Materials', about: 'Wood, stone and iron ore.', color: 0x9e4539 },
  goods:     { label: 'Other goods', about: 'Everything else: weapons, tree seeds, herbs, salt, cloth, wool, hides, books.', color: 0x4d9be6 },
};
const ALL_STOCK_KINDS = Object.keys(STOCK_KINDS);
function stockKind(item) {
  const it = ITEMS[item];
  return it.store || (it.spoils ? 'fresh' : it.food ? 'dry' : 'goods');
}
// The items in a group (see "group" above): itemsInGroup('grain').
function itemsInGroup(group) {
  return ITEM_ORDER.filter((item) => ITEMS[item] && ITEMS[item].group === group);
}
// The supplies: items that change a village factor while in stock (see "supply").
const SUPPLY_ITEMS = ITEM_ORDER.filter((item) => ITEMS[item].supply);
// The items villagers eat.
const FOOD_ITEMS = ITEM_ORDER.filter((item) => ITEMS[item].food);

// Food spoiling in the stockpile (see spoilFood in stockpile.js), once a day: each
// item loses its "spoils" share (ITEMS), times these.
const SPOIL = {
  season: [1, 1.5, 1, 0.25],   // spring, summer (heat: faster), autumn, winter (cold: slower)
  underRoof: 0.5,              // stockpile tiles inside a room spoil half as fast
  chronicleFrom: 10,           // a season that spoiled at least this much food goes into the chronicle
};

// Bad food: a meal of raw grain, or of food going off, may give the eater a
// sickness (see checkBadFood in eating.js). Bread, stew and food kept under a
// roof are safer, so cooking and good storage matter. Per meal, the chance is
// the highest of what was eaten:
const BAD_FOOD = {
  disease: 'flux',   // what they catch (a key of DISEASES)
  raw: 0.02,         // raw grain (items with group 'grain')
  // Other food: its "spoils" share (ITEMS) times the season and the roof
  // (as in SPOIL) times this. Berries in summer, out in the open: 0.15 x 0.1.
  // Items with "safe: true" (bread, stew, dried food) never make anyone sick.
  perSpoil: 0.1,
};

// Gain and use: how much of each item comes into the stockpile and goes out
// of it each day, on average over the last few days (see stockpile.js and
// the Production panel's "Gain & use" tab).
const STOCK_FLOW = {
  days: 5,       // the average is over this many days
  warnDays: 5,   // running out within this many days: shown in red
};

// The name of an item's number in the registry (the shared notebook): the
// colony writes it, the screens listen to it.
function stockKey(item) {
  return 'stock_' + item;
}

// Draw a picture made of shapes, with the Graphics pen "g". Each shape is plain
// data, and x and y are measured from the point (ox, oy): the middle of an
// item icon, or the top-left corner of a tile.
//   { shape: 'rect', x, y, w, h }      a rectangle
//   { shape: 'circle', x, y, r }       a circle
//   { shape: 'line', x1, y1, x2, y2 }  a line
//   { shape: 'poly', points: [[x, y], ...] }  a shape with straight sides
// A rectangle, circle or poly is filled if it has a "color" (with "alpha" for
// see-through, 0 to 1), and has an edge if it has an "outline" color. "width"
// is the width of lines and edges (1 if not given). A color can also be a
// name, looked up in "names" (for example 'leaf' is the place's leaf color).
function drawShapes(g, shapes, ox, oy, names) {
  const pick = (color) => (typeof color === 'string' ? names[color] : color);
  for (const s of shapes) {
    if (s.shape === 'line') {
      g.lineStyle(s.width || 1, pick(s.color));
      g.lineBetween(ox + s.x1, oy + s.y1, ox + s.x2, oy + s.y2);
      continue;
    }
    if (s.color !== undefined) {
      g.fillStyle(pick(s.color), s.alpha === undefined ? 1 : s.alpha);
    }
    if (s.outline !== undefined) {
      g.lineStyle(s.width || 1, pick(s.outline));
    }
    if (s.shape === 'rect') {
      if (s.color !== undefined) g.fillRect(ox + s.x, oy + s.y, s.w, s.h);
      if (s.outline !== undefined) g.strokeRect(ox + s.x, oy + s.y, s.w, s.h);
    } else if (s.shape === 'circle') {
      if (s.color !== undefined) g.fillCircle(ox + s.x, oy + s.y, s.r);
      if (s.outline !== undefined) g.strokeCircle(ox + s.x, oy + s.y, s.r);
    } else if (s.shape === 'poly') {
      const points = s.points.map(([x, y]) => ({ x: ox + x, y: oy + y }));
      if (s.color !== undefined) g.fillPoints(points, true);
      if (s.outline !== undefined) g.strokePoints(points, true);
    }
  }
}

// The same shapes turned clockwise by "turns" quarter turns (0 to 3) around
// the middle of a tile (for doors and beds, see "turns" in TILES). Made once
// per list and turn, then kept. (Colours are kept as they are, getters too.)
const TURNED_SHAPES = new Map();
function turnShapes(shapes, turns) {
  turns = ((turns || 0) % 4 + 4) % 4;
  if (turns === 0) {
    return shapes;
  }
  if (!TURNED_SHAPES.has(shapes)) {
    TURNED_SHAPES.set(shapes, []);
  }
  const cache = TURNED_SHAPES.get(shapes);
  if (!cache[turns]) {
    cache[turns] = shapes.map((s) => {
      let t = s;
      for (let i = 0; i < turns; i++) {
        t = turnShapeOnce(t);
      }
      return t;
    });
  }
  return cache[turns];
}

// One quarter turn clockwise: the point (x, y) goes to (TILE_SIZE - y, x).
// A copy that reads the same colours (getters stay live, like COLORS.mark).
function turnShapeOnce(s) {
  const t = Object.create(s);   // looks up colour, width... on the original
  const S = TILE_SIZE;
  if (s.shape === 'line') {
    t.x1 = S - s.y1; t.y1 = s.x1;
    t.x2 = S - s.y2; t.y2 = s.x2;
  } else if (s.shape === 'rect') {
    t.x = S - (s.y + s.h); t.y = s.x;
    t.w = s.h; t.h = s.w;
  } else if (s.shape === 'circle') {
    t.x = S - s.y; t.y = s.x;
  } else if (s.shape === 'poly') {
    t.points = s.points.map(([x, y]) => [S - y, x]);
  }
  return t;
}

// Draw one item (a stack in the stockpile, or a counter icon) centered at
// (cx, cy), with the Graphics pen "g". type is a key of ITEMS.
// Both the stockpile and the counters use this, so they always look the same.
function drawItemIcon(g, type, cx, cy) {
  drawShapes(g, ITEMS[type].icon, cx, cy);
}
