// data/livestock.js - part of Historia (see DESIGN.md for how the files fit together).
//  The animals a village can own (LIVESTOCK): what they need and what they
//  give. The numbers they share (straying, starving, growing up) are in
//  PASTURE (settings.js). See livestock.js and herding.js. Loads after
//  data/animals.js (it borrows its pictures) and data/crops.js.

// ----- LIVESTOCK -----
// One entry per kind. Adding one is adding an entry here. Plain data only.
//   name:   as a heading; one: in a sentence ("a sheep"); many: more of them
//           (unit: the same, for the trade lists)
//   places: where villages have them from the start (keys of PLACES); merchants
//           can bring them elsewhere (see "animals" in MERCHANTS)
//   start:  how many a new village there begins with (left out = none)
//   startFrom: (optional) not before this year (one, or a year per place, see
//           placeValue): a village founded earlier starts without them, and
//           merchants don't have them as 'local' yet (see livestockHasCome)
//   keep:   how many to keep, until the player changes it (Production > Livestock)
//   tiles:  pasture tiles one needs to graze (young ones: half)
//   feed:   food from the stores a day in winter, or without room to graze (young: half)
//   young:  born each spring for every grown one (0.5 = one for every two)
//   meat, hides: what butchering one gives
//   gives:  (optional) what a Herder collects from a living one: { item, perDay
//           (not in winter), most: it stops when this much is waiting }, or
//           { item, yearly: { season, amount } } (wool)
//   worth:  what one is worth in barter
//   health, walk, run: like ANIMALS. size: how big it's drawn (left out = 1)
//   art:    its picture (see data/animals.js)
// The keys are kept in saves: never rename one, and never use a key of
// ANIMALS or ITEMS (they share lists).
const LIVESTOCK = {
  sheep: {
    name: 'Sheep', one: 'a sheep', many: 'sheep', places: { europe: 1, asia: 1, northAmerica: 1, southAmerica: 1, oceania: 1 },
    start: { europe: 2, oceania: 2 }, startFrom: { northAmerica: 1776, southAmerica: 1540, oceania: 1788 }, keep: 8,   // (with the settlers and the Spanish)
    tiles: 4, feed: 0.6, young: 0.6, meat: 8, hides: 1, worth: 14, health: 20, walk: 1000, run: 220,
    gives: { item: 'wool', yearly: { season: 'Summer', amount: 2 } },
    art: [
      ...[-6, -3, 3, 6].map((x) => ({ shape: 'line', x1: x, y1: 4, x2: x, y2: 10, color: 0x3e3546, width: 2 })),
      ...[[-6, -1], [0, -3], [5, -1], [-3, 2], [3, 2]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 4.5, color: 0xffffff, outline: 0xc7dcd0 })),
      { shape: 'circle', x: 10, y: -3, r: 3.2, color: 0x3e3546 },
    ],
  },
  cattle: {
    name: 'Cattle', one: 'a cow', many: 'cattle', places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1, oceania: 1 },
    startFrom: { northAmerica: 1776, southAmerica: 1540, oceania: 1788 }, keep: 4,
    tiles: 8, feed: 2, young: 0.4, meat: 30, hides: 4, worth: 45, health: 60, walk: 1200, run: 240,
    gives: { item: 'milk', perDay: 1, most: 3 },
    art: [
      ...[-9, -5, 4, 8].map((x) => ({ shape: 'line', x1: x, y1: 4, x2: x, y2: 12, color: 0x4c3e24, width: 2.5 })),
      { shape: 'rect', x: -12, y: -6, w: 21, h: 12, color: 0xcd683d, outline: 0x4c3e24 },
      { shape: 'rect', x: -6, y: -6, w: 7, h: 6, color: 0xffffff },
      { shape: 'circle', x: 11, y: -4, r: 4.5, color: 0xcd683d, outline: 0x4c3e24 },
      { shape: 'line', x1: 9, y1: -8, x2: 8, y2: -11, color: 0xfdcbb0, width: 2 },
      { shape: 'line', x1: 13, y1: -8, x2: 14, y2: -11, color: 0xfdcbb0, width: 2 },
    ],
  },
  goat: {
    name: 'Goats', one: 'a goat', many: 'goats', places: { africa: 1 }, start: { africa: 2 }, keep: 8,
    tiles: 3, feed: 0.8, young: 0.6, meat: 8, hides: 1, worth: 14, health: 20, walk: 900, run: 200, size: 0.85,
    gives: { item: 'milk', perDay: 0.6, most: 2 },
    art: [...deerArt(0xc7dcd0, 0x625565, 0xffffff, false),
      { shape: 'line', x1: 9, y1: -12, x2: 5, y2: -15, color: 0x625565, width: 2 },
      { shape: 'line', x1: 11, y1: -7, x2: 11, y2: -4, color: 0x9babb2, width: 2 }],
  },
  pig: {
    name: 'Pigs', one: 'a pig', many: 'pigs', places: { europe: 1, asia: 1, northAmerica: 1, southAmerica: 1, oceania: 1 },
    // (The islands: with the Lapita people or after them, about 1000 BC.)
    start: { asia: 2, northAmerica: 2, oceania: 2 }, startFrom: { northAmerica: 1776, southAmerica: 1540, oceania: -1000 }, keep: 5,
    tiles: 3, feed: 1, young: 1.2, meat: 14, hides: 1, worth: 16, health: 30, walk: 1000, run: 220,
    art: boarArt(0xf5a097, 0x9e4539, 0xf5a097),
  },
  hen: {
    name: 'Hens', one: 'a hen', many: 'hens', places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1, oceania: 1 },
    start: { europe: 3, asia: 3, africa: 3, northAmerica: 3, oceania: 3 },
    // (Hens spread from south-east Asia: China about 1300 BC, Europe 800 BC, West Africa 500 AD.)
    startFrom: { europe: -800, asia: -1300, africa: 500, northAmerica: 1776, southAmerica: 1540, oceania: -1000 }, keep: 10,
    tiles: 1, feed: 0.2, young: 0.8, meat: 1, hides: 0, worth: 4, health: 5, walk: 700, run: 170, size: 0.8,
    gives: { item: 'eggs', perDay: 0.2, most: 2 },
    art: birdArt(0xffffff, 0x9babb2, 0xea4f36),
  },
  llama: {
    name: 'Llamas', one: 'a llama', many: 'llamas', places: { southAmerica: 1 }, start: { southAmerica: 2 }, keep: 6,
    tiles: 5, feed: 0.8, young: 0.4, meat: 14, hides: 2, worth: 22, health: 30, walk: 1100, run: 220,
    gives: { item: 'wool', yearly: { season: 'Summer', amount: 2 } },
    art: [...deerArt(0xfdcbb0, 0x966c6c, 0xffffff, false),
      { shape: 'line', x1: 6, y1: -4, x2: 9, y2: -13, color: 0xfdcbb0, width: 4 },
      { shape: 'circle', x: 10, y: -13, r: 2.8, color: 0xfdcbb0, outline: 0x966c6c },
      { shape: 'rect', x: -5, y: -6, w: 8, h: 5, color: 0xea4f36 }],   // a woven blanket
  },
  guineaPig: {
    name: 'Guinea pigs', one: 'a guinea pig', many: 'guinea pigs', places: { southAmerica: 1 }, start: { southAmerica: 4 }, keep: 10,
    tiles: 1, feed: 0.1, young: 1.6, meat: 1, hides: 0, worth: 3, health: 4, walk: 700, run: 170, size: 0.9,
    art: [
      { shape: 'circle', x: -3, y: 4, r: 4.5, color: 0xffffff, outline: 0x966c6c },
      { shape: 'circle', x: 3, y: 4, r: 4.5, color: 0xcd683d, outline: 0x966c6c },
      { shape: 'circle', x: 5, y: 3, r: 1, color: 0x2e222f },
    ],
  },
  // (Not "turkey": that's the wild one in ANIMALS. Tame flocks came to the
  // eastern woodlands with the settlers.)
  farmTurkey: {
    name: 'Turkeys', one: 'a turkey', many: 'turkeys', places: { northAmerica: 1 }, start: { northAmerica: 4 }, startFrom: 1776, keep: 10,
    tiles: 1, feed: 0.2, young: 0.8, meat: 4, hides: 0, worth: 6, health: 8, walk: 800, run: 180, size: 0.9,
    gives: { item: 'eggs', perDay: 0.12, most: 2 },
    art: birdArt(0x966c6c, 0x4c3e24, 0xea4f36),
  },
};
for (const [kind, info] of Object.entries(LIVESTOCK)) {
  info.unit = info.many;
  if (ANIMALS[kind] || ITEMS[kind]) console.warn('LIVESTOCK.' + kind + ': this key is already an animal or an item');
}

// Has this kind of livestock come to this place by this year?
function livestockHasCome(kind, place, year) {
  return placeSeverity(LIVESTOCK[kind], place) > 0 && !(year < placeValue(LIVESTOCK[kind].startFrom, place));
}

// What livestock eats from the stores: what the fields grow.
const FEED_ITEMS = [...new Set(Object.values(CROPS).map((crop) => crop.item))];

// Something that can be traded: an item, or a kind of livestock (see merchants.js).
function tradeInfo(key) {
  return ITEMS[key] || LIVESTOCK[key];
}
