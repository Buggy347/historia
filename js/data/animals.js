// data/animals.js - part of Historia (see DESIGN.md for how the files fit together).
//  The wild animals (ANIMALS): which live where, what hunting them gives, and
//  how they look. The numbers for hunting itself (ranges, times, breeding)
//  are in HUNT (settings.js). See animals.js and hunting.js. Loads after items.js.

// ----- ANIMAL PICTURES -----
// Shapes like the item pictures (see drawShapes in items.js), all looking to
// the right, with (0, 0) in the middle of the tile. These helpers draw a kind
// of body, so a new animal is often just new colours.
//   coat: the body, dark: legs and outlines, tail: the tail or belly
function deerArt(coat, dark, tail, antlers) {
  return [
    ...[-7, -4, 3, 6].map((x) => ({ shape: 'line', x1: x, y1: 3, x2: x, y2: 11, color: dark, width: 2 })),
    { shape: 'circle', x: -10, y: -3, r: 2.5, color: tail },
    { shape: 'rect', x: -9, y: -5, w: 16, h: 9, color: coat, outline: dark },
    { shape: 'line', x1: 5, y1: -3, x2: 9, y2: -9, color: coat, width: 4 },
    { shape: 'circle', x: 10, y: -10, r: 3, color: coat, outline: dark },
    ...(antlers ? [
      { shape: 'line', x1: 9, y1: -12, x2: 6, y2: -16, color: dark, width: 1.5 },
      { shape: 'line', x1: 10, y1: -12, x2: 12, y2: -16, color: dark, width: 1.5 },
      { shape: 'line', x1: 7, y1: -14, x2: 4, y2: -14, color: dark, width: 1.5 },
    ] : []),
  ];
}
function boarArt(coat, dark, tusk) {
  return [
    ...[-6, -3, 3, 6].map((x) => ({ shape: 'line', x1: x, y1: 4, x2: x, y2: 9, color: dark, width: 2 })),
    { shape: 'rect', x: -9, y: -5, w: 15, h: 10, color: coat, outline: dark },
    { shape: 'line', x1: -8, y1: -6, x2: 5, y2: -6, color: dark, width: 2 },   // the bristles on its back
    { shape: 'circle', x: 7, y: 0, r: 4.5, color: coat, outline: dark },
    { shape: 'line', x1: 10, y1: 3, x2: 12, y2: 0, color: tusk, width: 2 },
  ];
}
function hareArt(coat, dark) {
  return [
    { shape: 'circle', x: -7, y: 4, r: 2, color: 0xffffff },
    { shape: 'circle', x: -2, y: 4, r: 5, color: coat, outline: dark },
    { shape: 'circle', x: 5, y: 1, r: 3, color: coat, outline: dark },
    { shape: 'line', x1: 4, y1: -2, x2: 2, y2: -8, color: coat, width: 2 },
    { shape: 'line', x1: 6, y1: -2, x2: 6, y2: -8, color: coat, width: 2 },
  ];
}
function birdArt(coat, dark, head) {
  return [
    { shape: 'line', x1: -1, y1: 6, x2: -1, y2: 10, color: 0xe6904e, width: 1.5 },
    { shape: 'line', x1: 2, y1: 6, x2: 2, y2: 10, color: 0xe6904e, width: 1.5 },
    { shape: 'poly', points: [[-4, 2], [-11, -4], [-9, 4]], color: dark },   // the tail
    { shape: 'circle', x: 0, y: 2, r: 5.5, color: coat, outline: dark },
    { shape: 'line', x1: 4, y1: 0, x2: 6, y2: -6, color: coat, width: 2.5 },
    { shape: 'circle', x: 6, y: -7, r: 2.2, color: head },
    { shape: 'line', x1: 8, y1: -7, x2: 11, y2: -6, color: 0xf9c22b, width: 1.5 },
  ];
}

// ----- WILD ANIMALS -----
// One entry per kind. Adding an animal is adding an entry here. Plain data only.
//   name:   as a heading; one: in a sentence ("a red deer"); many: more of them
//   places: where it lives (keys of PLACES; see placeSeverity)
//   eras:   (optional) only in these eras: [first, last]
//   count:  how many live on a full map (hunting fewer than about a third a
//           year keeps them at that, see HUNT.growth)
//   herd:   how many keep together: [fewest, most]
//   meat, hides: what butchering one gives
//   health: how much it can take (a thrown stone does 4-8, a spear 8-14: WEAPONS)
//   walk, run: ms per tile, grazing and fleeing (a villager on an order: 250)
//   danger: (optional) it fights back: { chance: how often it charges after a
//           throw (0 to 1), damage: [lowest, highest], killer: how a death is told }
//   art:    its picture (see above)
// The keys are kept in saves: never rename one.
const ANIMALS = {
  redDeer: {
    name: 'Red deer', one: 'a red deer', many: 'red deer', places: { europe: 1 },
    count: 12, herd: [3, 5], meat: 10, hides: 2, health: 24, walk: 900, run: 170,
    art: deerArt(0x9e4539, 0x4c3e24, 0xfdcbb0, true),
  },
  sikaDeer: {
    name: 'Sika deer', one: 'a sika deer', many: 'sika deer', places: { asia: 1 },
    count: 12, herd: [3, 5], meat: 10, hides: 2, health: 22, walk: 900, run: 170,
    art: [...deerArt(0xcd683d, 0x4c3e24, 0xffffff, true),
      ...[[-6, -2], [-2, -3], [2, -2], [-4, 1], [1, 1]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 0.9, color: 0xfdcbb0 }))],
  },
  whiteTail: {
    name: 'White-tailed deer', one: 'a white-tailed deer', many: 'white-tailed deer', places: { northAmerica: 1, southAmerica: 1 },
    count: 10, herd: [2, 4], meat: 9, hides: 2, health: 22, walk: 900, run: 170,
    art: deerArt(0xab947a, 0x4c3e24, 0xffffff, true),
  },
  gazelle: {
    name: 'Gazelle', one: 'a gazelle', many: 'gazelles', places: { africa: 1 },
    count: 14, herd: [4, 6], meat: 7, hides: 1, health: 18, walk: 900, run: 140,
    art: [...deerArt(0xe6904e, 0x4c3e24, 0xffffff, false),
      { shape: 'line', x1: 10, y1: -12, x2: 8, y2: -17, color: 0x2e222f, width: 1.5 },
      { shape: 'line', x1: -8, y1: 2, x2: 6, y2: 2, color: 0x4c3e24, width: 2 }],
  },
  guanaco: {
    name: 'Guanaco', one: 'a guanaco', many: 'guanacos', places: { southAmerica: 1 },
    count: 12, herd: [4, 6], meat: 10, hides: 2, health: 26, walk: 900, run: 170,
    art: [...deerArt(0xcd683d, 0x4c3e24, 0xfdcbb0, false),
      { shape: 'line', x1: 6, y1: -4, x2: 9, y2: -13, color: 0xcd683d, width: 4 },
      { shape: 'circle', x: 10, y: -13, r: 2.8, color: 0x625565, outline: 0x4c3e24 }],
  },
  boar: {
    name: 'Wild boar', one: 'a wild boar', many: 'wild boar', places: { europe: 1, asia: 1 },
    count: 5, herd: [1, 3], meat: 12, hides: 1, health: 36, walk: 1000, run: 190,
    danger: { chance: 0.45, damage: [8, 15], killer: 'wounds from a wild boar' },
    art: boarArt(0x625565, 0x2e222f, 0xffffff),
  },
  warthog: {
    name: 'Warthog', one: 'a warthog', many: 'warthogs', places: { africa: 1 },
    count: 6, herd: [2, 3], meat: 10, hides: 1, health: 30, walk: 1000, run: 190,
    danger: { chance: 0.35, damage: [7, 13], killer: 'wounds from a warthog' },
    art: boarArt(0x966c6c, 0x4c3e24, 0xffffff),
  },
  // (Wild cattle: gone from most of Europe's west by the Middle Ages.)
  aurochs: {
    name: 'Aurochs', one: 'an aurochs', many: 'aurochs', places: { europe: 1 }, eras: ['prehistory', 'classical'],
    count: 4, herd: [2, 4], meat: 25, hides: 4, health: 70, walk: 1100, run: 200,
    danger: { chance: 0.5, damage: [12, 20], killer: 'wounds from an aurochs' },
    art: [
      ...[-9, -5, 4, 8].map((x) => ({ shape: 'line', x1: x, y1: 4, x2: x, y2: 12, color: 0x2e222f, width: 2.5 })),
      { shape: 'rect', x: -12, y: -7, w: 21, h: 13, color: 0x4c3e24, outline: 0x2e222f },
      { shape: 'circle', x: 11, y: -4, r: 5, color: 0x4c3e24, outline: 0x2e222f },
      { shape: 'line', x1: 9, y1: -8, x2: 12, y2: -14, color: 0xffffff, width: 2 },
      { shape: 'line', x1: 13, y1: -8, x2: 16, y2: -12, color: 0xffffff, width: 2 },
    ],
  },
  hare: {
    name: 'Hare', one: 'a hare', many: 'hares', places: { europe: 1, asia: 1 },
    count: 10, herd: [1, 2], meat: 2, hides: 0, health: 5, walk: 600, run: 120,
    art: hareArt(0xab947a, 0x4c3e24),
  },
  rabbit: {
    name: 'Rabbit', one: 'a rabbit', many: 'rabbits', places: { northAmerica: 1 },
    count: 10, herd: [2, 3], meat: 2, hides: 0, health: 5, walk: 600, run: 130,
    art: hareArt(0x966c6c, 0x4c3e24),
  },
  viscacha: {
    name: 'Viscacha', one: 'a viscacha', many: 'viscachas', places: { southAmerica: 1 },
    count: 8, herd: [2, 4], meat: 2, hides: 0, health: 5, walk: 600, run: 130,
    art: hareArt(0x9babb2, 0x625565),
  },
  turkey: {
    name: 'Wild turkey', one: 'a wild turkey', many: 'wild turkeys', places: { northAmerica: 1 },
    count: 10, herd: [3, 5], meat: 4, hides: 0, health: 8, walk: 800, run: 160,
    art: birdArt(0x4c3e24, 0x2e222f, 0xb33831),
  },
  guineaFowl: {
    name: 'Guinea fowl', one: 'a guinea fowl', many: 'guinea fowl', places: { africa: 1 },
    count: 12, herd: [3, 6], meat: 2, hides: 0, health: 5, walk: 700, run: 150,
    art: birdArt(0x625565, 0x2e222f, 0x4d9be6),
  },
  // Kangaroos: only once the village lies in Australia (see oceania in PLACES).
  kangaroo: {
    name: 'Kangaroo', one: 'a kangaroo', many: 'kangaroos', places: { oceania: 1 }, eras: ['modern', 'modern'],
    count: 12, herd: [3, 6], meat: 9, hides: 2, health: 22, walk: 800, run: 140,
    art: [
      { shape: 'line', x1: -4, y1: 5, x2: -14, y2: 11, color: 0x966c6c, width: 4 },            // the tail
      { shape: 'line', x1: -2, y1: 8, x2: 5, y2: 12, color: 0x4c3e24, width: 3 },              // a long foot
      { shape: 'circle', x: -2, y: 4, r: 6.5, color: 0x966c6c, outline: 0x4c3e24 },
      { shape: 'circle', x: 2, y: -3, r: 4.5, color: 0x966c6c, outline: 0x4c3e24 },
      { shape: 'circle', x: 1, y: 1, r: 3.5, color: 0xab947a },
      { shape: 'line', x1: 4, y1: -2, x2: 8, y2: 2, color: 0x4c3e24, width: 2 },               // a short arm
      { shape: 'line', x1: 5, y1: -12, x2: 4, y2: -17, color: 0x4c3e24, width: 2 },            // the ears
      { shape: 'line', x1: 7, y1: -12, x2: 8, y2: -17, color: 0x4c3e24, width: 2 },
      { shape: 'circle', x: 7, y: -10, r: 3.5, color: 0x966c6c, outline: 0x4c3e24 },
    ],
  },
  // The islands had no big game: only small animals, and little meat.
  wildFowl: {
    name: 'Wild fowl', one: 'a wild fowl', many: 'wild fowl', places: { oceania: 1 },
    count: 10, herd: [2, 4], meat: 2, hides: 0, health: 5, walk: 700, run: 150,
    art: birdArt(0xcd683d, 0x4c3e24, 0xea4f36),
  },
  fruitBat: {
    name: 'Fruit bat', one: 'a fruit bat', many: 'fruit bats', places: { oceania: 1 },
    count: 8, herd: [3, 5], meat: 1, hides: 0, health: 4, walk: 600, run: 130,
    art: [
      { shape: 'poly', points: [[0, -1], [-12, -7], [-8, 5]], color: 0x3e3546, outline: 0x2e222f },
      { shape: 'poly', points: [[0, -1], [12, -7], [8, 5]], color: 0x3e3546, outline: 0x2e222f },
      { shape: 'circle', x: 0, y: 0, r: 4, color: 0x9e4539, outline: 0x2e222f },
      { shape: 'circle', x: 3, y: -4, r: 2.5, color: 0x9e4539, outline: 0x2e222f },
    ],
  },
};
