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
//   spoils: the share of it that rots each day in the stockpile (0.1 = a
//           tenth a day; left out = it keeps). See SPOIL.
//   group:  a kind it belongs to, that a recipe can ask for ("any grain")
//   memory: a mood memory (a key of MOOD_CAUSES) for a meal with it in it
//   weapon: villagers without a weapon take it and fight with it (a key of WEAPONS)
// Small pictures for crop items (see ITEMS): a sheaf of grain, a pile of three
// round things (peas, onions...), and the dot over a villager carrying one.
function sheafIcon(stalk, ear) {
  return [
    { shape: 'line', x1: -5, y1: 8, x2: -2, y2: -3, color: stalk, width: 2 },
    { shape: 'line', x1: 0,  y1: 8, x2: 0,  y2: -4, color: stalk, width: 2 },
    { shape: 'line', x1: 5,  y1: 8, x2: 2,  y2: -3, color: stalk, width: 2 },
    { shape: 'circle', x: -3, y: -5, r: 3, color: ear, outline: 0x6b5a2a },
    { shape: 'circle', x: 3,  y: -5, r: 3, color: ear, outline: 0x6b5a2a },
    { shape: 'circle', x: 0,  y: -7, r: 3, color: ear, outline: 0x6b5a2a },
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
      { shape: 'circle', x: -4, y: 3,  r: 4, color: 0xc0392b, outline: 0x5a1a12 },
      { shape: 'circle', x: 4,  y: 3,  r: 4, color: 0xc0392b, outline: 0x5a1a12 },
      { shape: 'circle', x: 0,  y: -3, r: 4, color: 0xc0392b, outline: 0x5a1a12 },
    ],
    dot: { shape: 'circle', size: 4, color: 0xc0392b, dx: 8, dy: -8 },
  },
  // Bread (see RECIPES): a brown loaf with cuts on top. It goes stale fast,
  // so it's eaten first. Eating it is a happy memory ("memory", see MOOD_CAUSES).
  bread: {
    name: 'Bread', unit: 'bread', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.12, memory: 'ateBread',
    icon: [
      { shape: 'circle', x: -4, y: 1, r: 6, color: 0xc68a3e, outline: 0x6b4423 },
      { shape: 'circle', x: 4,  y: 1, r: 6, color: 0xc68a3e, outline: 0x6b4423 },
      { shape: 'rect', x: -4, y: -5, w: 8, h: 12, color: 0xc68a3e },
      { shape: 'line', x1: -5, y1: -2, x2: -2, y2: 3, color: 0x8a5a24, width: 2 },
      { shape: 'line', x1: 1, y1: -2, x2: 4, y2: 3, color: 0x8a5a24, width: 2 },
    ],
    dot: cropDot(0xc68a3e) },
  // Grains (see CROPS): a sheaf each, in its own colours. Dry grain keeps.
  // group: 'grain': the mill grinds any of them (see RECIPES).
  barley: { name: 'Barley', unit: 'barley', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xb8902e, 0xe6c35c), dot: cropDot(0xe6c35c) },
  oats:   { name: 'Oats', unit: 'oats', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xbfae6a, 0xe8dca0), dot: cropDot(0xe8dca0) },
  wheat:  { name: 'Wheat', unit: 'wheat', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xc08a2e, 0xd9a441), dot: cropDot(0xd9a441) },
  rye:    { name: 'Rye', unit: 'rye', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x8a7a50, 0x9c8a5e), dot: cropDot(0x9c8a5e) },
  // The staple grains of other continents (see PLACES): rice (Asia), sorghum
  // (Africa), maize (the Americas). The mill grinds them too.
  rice:    { name: 'Rice', unit: 'rice', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0xa8a060, 0xf0ead0), dot: cropDot(0xf0ead0) },
  sorghum: { name: 'Sorghum', unit: 'sorghum', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: sheafIcon(0x9a6a3a, 0xb5482e), dot: cropDot(0xb5482e) },
  maize:   { name: 'Maize', unit: 'maize', stack: STACK_SIZE, from: 'start', food: true, group: 'grain',
    icon: [
      { shape: 'rect', x: -3, y: -8, w: 6, h: 16, color: 0xf2c230, outline: 0xa07a10 },
      { shape: 'line', x1: -3, y1: 8, x2: -6, y2: -4, color: 0x6aa84f, width: 2 },
      { shape: 'line', x1: 3, y1: 8, x2: 6, y2: -4, color: 0x6aa84f, width: 2 },
    ],
    dot: cropDot(0xf2c230) },
  // Peas and beans (dried, so they keep), and vegetables (they spoil): a little pile each.
  peas:    { name: 'Peas', unit: 'peas', stack: STACK_SIZE, from: 'start', food: true,
    icon: pileIcon(0x8bc34a, 0x3e5f1c, 3.5), dot: cropDot(0x8bc34a) },
  beans:   { name: 'Beans', unit: 'beans', stack: STACK_SIZE, from: 'start', food: true,
    icon: pileIcon(0xa0522d, 0x4a2410, 3.5), dot: cropDot(0xa0522d) },
  cabbage: { name: 'Cabbage', unit: 'cabbage', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.04,
    icon: [
      { shape: 'circle', x: 0, y: 0, r: 8, color: 0x9ccc65, outline: 0x3e6b1f },
      { shape: 'line', x1: 0, y1: -7, x2: 0, y2: 7, color: 0x3e6b1f },
      { shape: 'line', x1: -5, y1: -4, x2: 0, y2: 2, color: 0x3e6b1f },
      { shape: 'line', x1: 5, y1: -4, x2: 0, y2: 2, color: 0x3e6b1f },
    ],
    dot: cropDot(0x9ccc65) },
  onions:  { name: 'Onions', unit: 'onions', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.01,
    icon: pileIcon(0xc9955b, 0x6b4423, 4.5), dot: cropDot(0xc9955b) },
  turnips: { name: 'Turnips', unit: 'turnips', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.015,
    icon: [
      { shape: 'line', x1: -2, y1: -3, x2: -4, y2: -9, color: 0x5fa843, width: 2 },
      { shape: 'line', x1: 2, y1: -3, x2: 4, y2: -9, color: 0x5fa843, width: 2 },
      { shape: 'circle', x: 0, y: 2, r: 6, color: 0xf0e6f0, outline: 0x8e5a9e },
      { shape: 'rect', x: -5, y: -3, w: 10, h: 3, color: 0x9b59b6 },
    ],
    dot: cropDot(0xf0e6f0) },
  // Taro (Oceania): a brown root, it keeps a while.
  taro:    { name: 'Taro', unit: 'taro', stack: STACK_SIZE, from: 'start', food: true, spoils: 0.015,
    icon: pileIcon(0x8a6a4a, 0x4a3420, 5), dot: cropDot(0x8a6a4a) },
  // Flour (see RECIPES): a pale sack tied at the top. Not eaten as it is.
  flour: {
    name: 'Flour', unit: 'flour', stack: STACK_SIZE, from: 'end',
    icon: [
      { shape: 'rect', x: -6, y: -4, w: 12, h: 12, color: 0xf2ead8, outline: 0x8a7a5a },
      { shape: 'rect', x: -3, y: -8, w: 6, h: 4, color: 0xf2ead8, outline: 0x8a7a5a },
      { shape: 'line', x1: -4, y1: -4, x2: 4, y2: -4, color: 0x6b4423, width: 2 },
    ],
    dot: { shape: 'rect', size: 5, color: 0xf2ead8, dx: 8, dy: 8 },
  },
  // Spears (see RECIPES): a long shaft with a dark, hardened point. "weapon":
  // a villager without one takes it and fights with it (a key of WEAPONS).
  spear: {
    name: 'Spear', unit: 'spears', stack: 5, from: 'end', weapon: 'spear',
    icon: [
      { shape: 'line', x1: -8, y1: 8, x2: 6, y2: -6, color: 0x8b5a2b, width: 2 },
      { shape: 'line', x1: 5, y1: -5, x2: 9, y2: -9, color: 0x3a2a1a, width: 3 },
    ],
    dot: { shape: 'rect', size: 3, color: 0x8b5a2b, dx: -8, dy: 8 },
  },
  // Iron spears (Smithing, see RECIPES): the same shaft with a grey iron head.
  ironSpear: {
    name: 'Iron spear', unit: 'iron spears', stack: 5, from: 'end', weapon: 'ironSpear',
    icon: [
      { shape: 'line', x1: -8, y1: 8, x2: 5, y2: -5, color: 0x8b5a2b, width: 2 },
      { shape: 'line', x1: 4, y1: -4, x2: 9, y2: -9, color: 0xb0b8bc, width: 3 },
    ],
    dot: { shape: 'rect', size: 3, color: 0xb0b8bc, dx: -8, dy: 2 },
  },
  wood: {
    name: 'Wood', unit: 'wood', stack: STACK_SIZE, from: 'end',
    // Two brown logs, one on top of the other, with lighter cut ends.
    icon: [
      { shape: 'rect',   x: -9, y: 1,    w: 16, h: 5, color: 0x8b5a2b },
      { shape: 'circle', x: 7,  y: 3.5,  r: 2.5,      color: 0xd9a066 },
      { shape: 'rect',   x: -9, y: -5,   w: 16, h: 5, color: 0x8b5a2b },
      { shape: 'circle', x: 7,  y: -2.5, r: 2.5,      color: 0xd9a066 },
    ],
    dot: { shape: 'rect', size: 7, color: 0x8b5a2b, dx: -8, dy: -8 },
  },
  // Stone, mined from rocks (Actions: Mine rocks): a pile of grey blocks.
  // Stone walls are built from it.
  stone: {
    name: 'Stone', unit: 'stone', stack: STACK_SIZE, from: 'end',
    icon: [
      { shape: 'rect', x: -9, y: 1,  w: 8, h: 6, color: 0x95a5a6, outline: 0x4d5656 },
      { shape: 'rect', x: 1,  y: 1,  w: 8, h: 6, color: 0x7f8c8d, outline: 0x4d5656 },
      { shape: 'rect', x: -4, y: -6, w: 8, h: 6, color: 0xaab7b8, outline: 0x4d5656 },
    ],
    dot: { shape: 'rect', size: 6, color: 0x95a5a6, dx: 0, dy: 12 },
  },
  // Iron ore: mined from the ore veins in hills (ironRock in TILES). Iron
  // spears are made from it, once the village knows Smithing.
  ironOre: {
    name: 'Iron ore', unit: 'iron ore', stack: STACK_SIZE, from: 'end',
    // Rusty red-brown lumps.
    icon: [
      { shape: 'circle', x: -4, y: 3, r: 5, color: 0x8a4b32, outline: 0x3d1f14 },
      { shape: 'circle', x: 4, y: 2, r: 4, color: 0x6e3b28, outline: 0x3d1f14 },
      { shape: 'circle', x: 0, y: -4, r: 4, color: 0x9c5a3c, outline: 0x3d1f14 },
    ],
    dot: { shape: 'circle', size: 3, color: 0x8a4b32, dx: 8, dy: 12 },
  },
  treeSeeds: {
    name: 'Tree seeds', unit: 'tree seeds', stack: STACK_SIZE, from: 'end',
    // A few small tan seeds.
    icon: [
      { shape: 'circle', x: -4, y: 2,  r: 3, color: 0xd4a017, outline: 0x6b4f0a },
      { shape: 'circle', x: 4,  y: 2,  r: 3, color: 0xd4a017, outline: 0x6b4f0a },
      { shape: 'circle', x: 0,  y: -3, r: 3, color: 0xd4a017, outline: 0x6b4f0a },
    ],
    dot: { shape: 'circle', size: 3, color: 0xd4a017, dx: 0, dy: -12 },
  },
};
// The order items are listed in (and who gets stockpile room first when
// there isn't enough).
const ITEM_ORDER = ['berries', 'bread', 'barley', 'oats', 'wheat', 'rye', 'peas', 'beans', 'cabbage', 'onions', 'turnips', 'rice', 'sorghum', 'maize', 'taro', 'flour', 'spear', 'ironSpear', 'wood', 'stone', 'ironOre', 'treeSeeds'];
// The items in a group (see "group" above): itemsInGroup('grain').
function itemsInGroup(group) {
  return ITEM_ORDER.filter((item) => ITEMS[item] && ITEMS[item].group === group);
}
// The items villagers eat.
const FOOD_ITEMS = ITEM_ORDER.filter((item) => ITEMS[item].food);

// Food spoiling in the stockpile (see spoilFood in map.js), once a day: each
// item loses its "spoils" share (ITEMS), times these.
const SPOIL = {
  season: [1, 1.5, 1, 0.25],   // spring, summer (heat: faster), autumn, winter (cold: slower)
  underRoof: 0.5,              // stockpile tiles inside a room spoil half as fast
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
// A rectangle or circle is filled if it has a "color" (with "alpha" for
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
    }
  }
}

// Draw one item (a stack in the stockpile, or a counter icon) centered at
// (cx, cy), with the Graphics pen "g". type is a key of ITEMS.
// Both the stockpile and the counters use this, so they always look the same.
function drawItemIcon(g, type, cx, cy) {
  drawShapes(g, ITEMS[type].icon, cx, cy);
}
