// data/crops.js - part of Historia (see DESIGN.md for how the files fit together).
//  Farming data: the crops (CROPS), their pictures, crop rotation (ROTATION)
//  and the seed a new game starts with. See farming.js.

// Repeat some shapes at every point of a grid (xs across, ys down): a row of
// plants on a field tile. Gives plain shapes, like any other picture.
function gridShapes(xs, ys, shapes) {
  const out = [];
  for (const y of ys) {
    for (const x of xs) {
      for (const s of shapes) {
        const moved = { ...s };
        for (const k of ['x', 'x1', 'x2']) if (moved[k] !== undefined) moved[k] += x;
        for (const k of ['y', 'y1', 'y2']) if (moved[k] !== undefined) moved[k] += y;
        out.push(moved);
      }
    }
  }
  return out;
}
// What crops look like at each stage, made from a few colours, so a new crop
// doesn't need a whole picture of its own. (Each gives plain shapes.)
const SPROUT_ART = gridShapes([6, 15, 24], [7, 15, 23], [{ shape: 'rect', x: 0, y: 0, w: 2, h: 4, color: 0x91db69 }]);
// Grain: rows of stalks, ripe with ears of grain on top.
function grainArt(stalk, ear) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([5, 12, 19, 26], [4, 18], [{ shape: 'rect', x: 0, y: 0, w: 2, h: 11, color: 0x1ebc73 }]),
    ripe: gridShapes([5, 12, 19, 26], [6, 20], [
      { shape: 'rect', x: 0, y: 0, w: 2, h: 10, color: stalk },
      { shape: 'circle', x: 1, y: -1, r: 2.5, color: ear },
    ]),
  };
}
// Millet: tall stalks, ripe with a long, thick spike on top.
function spikeArt(stalk, spike) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([5, 12, 19, 26], [4, 18], [{ shape: 'rect', x: 0, y: 0, w: 2, h: 11, color: 0x1ebc73 }]),
    ripe: gridShapes([5, 12, 19, 26], [2, 17], [
      { shape: 'rect', x: 0, y: 7, w: 2, h: 7, color: stalk },
      { shape: 'rect', x: -1, y: 0, w: 4, h: 8, color: spike, outline: 0x676633 },
    ]),
  };
}
// Leafy heads (cabbage): four round heads, small and green, then big.
function headArt(color, outline) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([9, 23], [9, 23], [{ shape: 'circle', x: 0, y: 0, r: 4, color: 0x1ebc73 }]),
    ripe: gridShapes([9, 23], [9, 23], [{ shape: 'circle', x: 0, y: 0, r: 6.5, color: color, outline: outline }]),
  };
}
// Roots (onions, turnips): green tops, ripe with the root showing.
function rootArt(color, outline) {
  const leaves = [
    { shape: 'line', x1: 0, y1: 0, x2: -2, y2: -6, color: 0x1ebc73, width: 2 },
    { shape: 'line', x1: 0, y1: 0, x2: 2, y2: -6, color: 0x1ebc73, width: 2 },
  ];
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([8, 24], [12, 27], leaves),
    ripe: gridShapes([8, 24], [12, 27], [...leaves, { shape: 'circle', x: 0, y: 1, r: 4, color: color, outline: outline }]),
  };
}
// Pods (peas, beans): green vines, ripe with pods hanging on them.
function podArt(pod) {
  const vine = { shape: 'rect', x: 0, y: 0, w: 2, h: 12, color: 0x239063 };
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([6, 15, 24], [3, 17], [vine]),
    ripe: gridShapes([6, 15, 24], [3, 17], [vine,
      { shape: 'rect', x: 2, y: 3, w: 3, h: 6, color: pod },
      { shape: 'rect', x: -3, y: 6, w: 3, h: 5, color: pod }]),
  };
}

// Sunflowers: one tall stalk each, ripe with a big flower head.
function flowerArt(petals, heart) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([8, 24], [4, 18], [{ shape: 'rect', x: -1, y: 0, w: 2, h: 11, color: 0x1ebc73 }]),
    ripe: gridShapes([8, 24], [6, 21], [
      { shape: 'rect', x: -1, y: 0, w: 2, h: 10, color: 0x239063 },
      { shape: 'circle', x: 0, y: 0, r: 5, color: petals, outline: 0xe6904e },
      { shape: 'circle', x: 0, y: 0, r: 2.5, color: heart },
    ]),
  };
}
// Bananas and coconuts: one tall plant with long leaves, ripe with its fruit under them.
function palmArt(trunk, leaf, fruit, outline) {
  const leaves = (x, y, s) => [[-11, -4], [11, -4], [-9, 5], [9, 5], [0, -10]]
    .map(([dx, dy]) => ({ shape: 'line', x1: x, y1: y, x2: x + dx * s, y2: y + dy * s, color: leaf, width: 3 }));
  const tree = [{ shape: 'line', x1: 16, y1: 30, x2: 16, y2: 13, color: trunk, width: 4 }, ...leaves(16, 13, 1)];
  return {
    sprout: leaves(16, 22, 0.4),
    growing: [{ shape: 'line', x1: 16, y1: 28, x2: 16, y2: 19, color: trunk, width: 3 }, ...leaves(16, 19, 0.7)],
    ripe: [...tree, ...[[12, 16], [20, 16], [16, 19]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 3, color: fruit, outline: outline }))],
  };
}
// A round tree (breadfruit), ripe with fruit in its crown.
function crownArt(leaf, dark, fruit) {
  return {
    sprout: [{ shape: 'rect', x: 15, y: 20, w: 2, h: 7, color: 0x4c3e24 }, { shape: 'circle', x: 16, y: 18, r: 4, color: leaf, outline: dark }],
    growing: [{ shape: 'rect', x: 14, y: 20, w: 4, h: 9, color: 0x4c3e24 }, { shape: 'circle', x: 16, y: 16, r: 8, color: leaf, outline: dark }],
    ripe: [{ shape: 'rect', x: 14, y: 22, w: 4, h: 8, color: 0x4c3e24 }, { shape: 'circle', x: 16, y: 13, r: 11, color: leaf, outline: dark },
      ...[[10, 11], [21, 9], [16, 17]].map(([x, y]) => ({ shape: 'circle', x: x, y: y, r: 3, color: fruit, outline: dark }))],
  };
}

// Every crop that can be grown in a field. A new crop is one more entry
// (and its item in ITEMS). Plain data only. The first one is picked when the
// Fields zone shows. The first nine are the crops of France around 1345 (the
// three-field system: winter grain, a spring crop, and a field left to
// rest); then a staple for each other continent.
//   places:     where it's grown (see placeSeverity in settings.js); every
//               place needs at least one crop
//   startSeed:  how much of its seed a new village there starts with
//   startFrom:  (optional) the year it comes to a place: one year, or a year
//               per place (see placeValue). Only a village founded then or later
//               starts with its seed. Until then it isn't in the Fields menu,
//               unless the village has it already (see cropsHere in farming.js)
//   name:       shown in the Areas and Zones panel (Fields) and hover text
//   seed:       the item sown (one per tile), fetched from the stockpile
//   item:       the item the harvest gives
//   sowSeasons: when it can be sown: farming seasons (names from SEASONS;
//               'Spring' is when the growing starts there, see climate.js). Not
//               when the frost or the dry season would come before it's ripe
//   growDays:   days of growing from sowing to ripe (nothing grows in winter).
//               Another number in one place: LOCAL_NAMES (data/local-names.js)
//   winterHardy: true = it waits through the winter in the field; otherwise a
//               crop still in the field when winter comes dies of the frost
//   yield:      how much one tile gives in a normal year (times goodCrop or
//               badCrop of the harvest event in a good or bad year)
//   badYear:    (optional) its own yield factor in a bad year, for crops that
//               stand a cold, wet summer better than the place's badCrop
//   soil:       how each harvest changes the field's soil (see ROTATION):
//               negative uses it up, positive feeds it (peas and beans)
//   art:        its picture at each stage, drawn over the plowed field
const CROPS = {
  // The spring grains: sown in spring, reaped in summer.
  // (The Spanish brought wheat and barley to the Andes; the settlers brought wheat, oats and potatoes over the sea.)
  barley: { places: { europe: 1, asia: 1, southAmerica: 1 }, startSeed: 15, startFrom: { southAmerica: 1540 }, name: 'Barley', seed: 'barley', item: 'barley', sowSeasons: ['Spring'], growDays: 12, soil: -20, yield: 5,
    art: grainArt(0xe6904e, 0xfbb954) },
  // Oats stand a wet, cold year better than the other grains.
  oats:   { places: { europe: 1, northAmerica: 1, oceania: 1 }, startSeed: 10, startFrom: { europe: -200, northAmerica: 1776, oceania: 1788 }, name: 'Oats', seed: 'oats', item: 'oats', sowSeasons: ['Spring'], growDays: 14, soil: -15, yield: 6, badYear: 0.8,
    art: grainArt(0xab947a, 0xfdcbb0) },
  // The winter grains: sown in autumn, they wait under the snow and are ripe
  // in early summer.
  wheat:  { places: { europe: 1, asia: 1, northAmerica: 1, southAmerica: 1, oceania: 1 }, startSeed: 15, startFrom: { northAmerica: 1776, southAmerica: 1540, oceania: 1788 }, name: 'Wheat', seed: 'wheat', item: 'wheat', sowSeasons: ['Autumn'], growDays: 20, winterHardy: true, soil: -25, yield: 6,
    art: grainArt(0xf79617, 0xf9c22b) },
  // Rye gives less than wheat, but grows on poor soil and in bad years.
  rye:    { places: { europe: 1 }, startSeed: 10, startFrom: -200, name: 'Rye', seed: 'rye', item: 'rye', sowSeasons: ['Autumn'], growDays: 18, winterHardy: true, soil: -20, yield: 5, badYear: 0.8,
    art: grainArt(0x676633, 0xa2a947) },
  // Peas and beans: spring crops (later: they make the soil better, see crop rotation).
  peas:   { places: { europe: 1 }, startSeed: 10, name: 'Peas', seed: 'peas', item: 'peas', sowSeasons: ['Spring'], growDays: 12, soil: 20, yield: 4,
    art: podArt(0x91db69) },
  // (They came to eastern North America last of the Three Sisters, about 1300.)
  beans:  { places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1 }, startSeed: 10, startFrom: { northAmerica: 1300 }, name: 'Beans', seed: 'beans', item: 'beans', sowSeasons: ['Spring'], growDays: 15, soil: 20, yield: 5,
    art: podArt(0x676633) },
  // The garden: cabbages and onions in the warm months; turnips are sown in
  // summer and can stay in the ground through the winter.
  cabbage: { places: { europe: 1, asia: 1 }, startSeed: 5, name: 'Cabbage', seed: 'cabbage', item: 'cabbage', sowSeasons: ['Spring', 'Summer'], growDays: 15, soil: -20, yield: 6,
    art: headArt(0x91db69, 0x239063) },
  onions:  { places: { europe: 1, asia: 1, africa: 1 }, startSeed: 5, name: 'Onions', seed: 'onions', item: 'onions', sowSeasons: ['Spring'], growDays: 18, soil: -15, yield: 5,
    art: rootArt(0xe6904e, 0x9e4539) },
  turnips: { places: { europe: 1, asia: 1 }, startSeed: 5, name: 'Turnips', seed: 'turnips', item: 'turnips', sowSeasons: ['Spring', 'Summer'], growDays: 10, winterHardy: true, soil: -10, yield: 6, badYear: 0.75,
    art: rootArt(0xeaaded, 0x905ea9) },
  // The staples of the other continents. Foxtail millet: the old staple of
  // northern China (since about 4000 BC). Quick, easy on the soil, and it
  // stands a dry year well.
  foxtailMillet: { places: { asia: 1 }, startSeed: 30, name: 'Foxtail millet', seed: 'foxtailMillet', item: 'foxtailMillet', sowSeasons: ['Spring', 'Summer'], growDays: 12, soil: -15, yield: 5, badYear: 0.85,
    art: spikeArt(0xa2a947, 0xfbb954) },
  // Rice: a summer grain of the wet fields, so only a small extra in the north
  // of China. Africa has a rice of its own, grown on the floods of the Niger
  // (found at Djenne-Djeno, from about 250 BC): see data/local-names.js.
  rice:    { places: { asia: 1, africa: 1 }, startSeed: 10, startFrom: { africa: -250 }, name: 'Rice', seed: 'rice', item: 'rice', sowSeasons: ['Spring'], growDays: 16, soil: -20, yield: 6,
    art: grainArt(0xb2ba90, 0xffffff) },
  // Pearl millet: the old staple of the Sahel (farmed in Mali since about 2500
  // BC). Quick, and no other grain stands a dry year so well.
  pearlMillet: { places: { africa: 1 }, startSeed: 30, name: 'Pearl millet', seed: 'pearlMillet', item: 'pearlMillet', sowSeasons: ['Spring', 'Summer'], growDays: 12, soil: -15, yield: 5, badYear: 0.9,
    art: spikeArt(0x239063, 0xb2ba90) },
  // Sorghum came to Mali later (found there from the 900s on): slower than
  // millet, but it gives more. It stands a dry, bad year better than most grains.
  sorghum: { places: { africa: 1 }, startSeed: 15, startFrom: 900, name: 'Sorghum', seed: 'sorghum', item: 'sorghum', sowSeasons: ['Spring', 'Summer'], growDays: 14, soil: -15, yield: 6, badYear: 0.8,
    art: grainArt(0xcd683d, 0xb33831) },
  // Maize: tall stalks, a big yield, hard on the soil (beans put it back). In
  // eastern North America it only became the main crop from about 900 on.
  maize:   { places: { northAmerica: 1, southAmerica: 1 }, startSeed: 30, startFrom: { northAmerica: 900 }, name: 'Maize', seed: 'maize', item: 'maize', sowSeasons: ['Spring'], growDays: 15, soil: -25, yield: 7,
    art: grainArt(0x239063, 0xf9c22b) },
  // Taro: a root of the island gardens. It can stay in the ground through the winter.
  taro:    { places: { oceania: 1 }, startSeed: 40, name: 'Taro', seed: 'taro', item: 'taro', sowSeasons: ['Spring', 'Summer', 'Autumn'], growDays: 20, winterHardy: true, soil: -10, yield: 6,
    art: headArt(0x239063, 0x165a4c) },
  // Yams, the other root of the islands: a bigger harvest than taro, harder on
  // the soil, and they keep in the ground too.
  yams:    { places: { oceania: 1 }, startSeed: 15, name: 'Yams', seed: 'yams', item: 'yams', sowSeasons: ['Spring', 'Summer'], growDays: 20, winterHardy: true, soil: -15, yield: 7,
    art: rootArt(0x6e2727, 0x4c3e24) },
  // A fast crop (ripe in 10 days or less) and one that lasts the winter for
  // the continents that had none. (Africa has none that lasts the winter.)
  // Africa: fonio, the fastest grain of the Sahel, that stands a dry year.
  fonio:   { places: { africa: 1 }, startSeed: 15, name: 'Fonio', seed: 'fonio', item: 'fonio', sowSeasons: ['Spring', 'Summer'], growDays: 8, soil: -10, yield: 4, badYear: 0.8,
    art: grainArt(0xa2a947, 0xfdcbb0) },
  // North America's own first crops, farmed there long before maize came (about
  // 1800 BC): goosefoot, a cousin of quinoa with tiny seeds to pound, and
  // sunflowers, whose seeds are eaten as they are.
  goosefoot: { places: { northAmerica: 1 }, startSeed: 25, name: 'Goosefoot', seed: 'goosefoot', item: 'goosefoot', sowSeasons: ['Spring', 'Summer'], growDays: 13, soil: -15, yield: 5,
    art: grainArt(0x676633, 0xa24b6f) },
  sunflower: { places: { northAmerica: 1 }, startSeed: 15, name: 'Sunflowers', seed: 'sunflower', item: 'sunflower', sowSeasons: ['Spring'], growDays: 13, soil: -20, yield: 5, badYear: 0.75,
    art: flowerArt(0xf9c22b, 0x4c3e24) },
  // Squash, one of the "Three Sisters" with maize and beans; sunchokes, a
  // native root that waits in the frozen ground.
  squash:  { places: { northAmerica: 1 }, startSeed: 15, name: 'Squash', seed: 'squash', item: 'squash', sowSeasons: ['Spring', 'Summer'], growDays: 9, soil: -10, yield: 5,
    art: headArt(0xf79617, 0x9e4539) },
  sunchokes: { places: { northAmerica: 1 }, startSeed: 15, name: 'Sunchokes', seed: 'sunchokes', item: 'sunchokes', sowSeasons: ['Spring', 'Summer'], growDays: 18, winterHardy: true, soil: -10, yield: 6,
    art: rootArt(0xfdcbb0, 0xab947a) },
  // South America: potatoes, the root of the Andes (grown in French fields
  // since the famine of 1785); quinoa, a grain that stands frost and a bad year.
  potatoes: { places: { southAmerica: 1, europe: 1, northAmerica: 1, oceania: 1 }, startSeed: 20, startFrom: { europe: 1785, northAmerica: 1776, oceania: 1788 }, name: 'Potatoes', seed: 'potatoes', item: 'potatoes', sowSeasons: ['Spring', 'Summer'], growDays: 10, soil: -15, yield: 7,
    art: rootArt(0xab947a, 0x676633) },
  quinoa:  { places: { southAmerica: 1 }, startSeed: 15, name: 'Quinoa', seed: 'quinoa', item: 'quinoa', sowSeasons: ['Spring', 'Autumn'], growDays: 16, winterHardy: true, soil: -15, yield: 5, badYear: 0.8,
    art: grainArt(0x9e4539, 0xe6904e) },
  // Oceania's trees, that the first voyagers brought along with taro and yams.
  // They grow slowly, give a lot, are easy on the soil and stand the winter.
  // (Kept simple: the game has no orchards, so they are fields like the rest,
  // planted again after each harvest.)
  bananas: { places: { oceania: 1 }, startSeed: 10, name: 'Bananas', seed: 'bananas', item: 'bananas', sowSeasons: ['Spring', 'Summer', 'Autumn'], growDays: 22, winterHardy: true, soil: -10, yield: 8,
    art: palmArt(0x239063, 0x1ebc73, 0xf9c22b, 0x676633) },
  breadfruit: { places: { oceania: 1 }, startSeed: 10, name: 'Breadfruit', seed: 'breadfruit', item: 'breadfruit', sowSeasons: ['Spring', 'Summer'], growDays: 25, winterHardy: true, soil: -5, yield: 9,
    art: crownArt(0x239063, 0x165a4c, 0xa2a947) },
  coconuts: { places: { oceania: 1 }, startSeed: 10, name: 'Coconuts', seed: 'coconuts', item: 'coconuts', sowSeasons: ['Spring', 'Summer', 'Autumn'], growDays: 28, winterHardy: true, soil: -5, yield: 7,
    art: palmArt(0xab947a, 0x239063, 0x9e4539, 0x4c3e24) },
  // Sweet potatoes (kumara), quick in the island gardens. They came across the
  // ocean from South America, about 1000.
  sweetPotato: { places: { oceania: 1 }, startSeed: 20, startFrom: { oceania: 1000 }, name: 'Sweet potatoes', seed: 'sweetPotato', item: 'sweetPotato', sowSeasons: ['Spring', 'Summer'], growDays: 10, soil: -10, yield: 6,
    art: rootArt(0xcd683d, 0x9e4539) },
};
// Every place must have a crop to grow (or a village there could never farm).
for (const [key, place] of Object.entries(PLACES)) {
  if (!Object.values(CROPS).some((crop) => placeSeverity(crop, key) > 0)) {
    console.error('No crop grows in ' + place.name + ': give one a place in CROPS');
  }
}
const DEFAULT_CROP = Object.keys(CROPS)[0];
// A field can also be left fallow (the Fields zone's "Fallow"): nothing is
// sown, and the soil rests faster (sheep graze it and manure it).
const FALLOW = 'fallow';

// Crop rotation: every field tile has soil, from 0 (worn out) to 100 (rich).
//   start:        the soil of a new field
//   sameCrop:     extra soil lost when a tile grows the same crop as last time
//   restPerDay:   soil an empty field gets back each day (not in winter)
//   fallowPerDay: ...and a fallow field
//   poorYield:    the share of its yield a crop gives on soil 0 (100 = all of it)
const ROTATION = {
  start: 100,
  sameCrop: -10,
  restPerDay: 0.5,
  fallowPerDay: 2,
  poorYield: 0.3,
};
// The first day of winter kills the crops that aren't winterHardy (see
// growCrops in farming.js).
const FROST = {
  warnDays: 3,   // from this many days before, an alert each day while ripe ones aren't reaped
};

// Has this crop (an entry of CROPS) come to this place by this year?
function cropHasCome(crop, place, year) {
  return placeSeverity(crop, place) > 0 && !(year < placeValue(crop.startFrom, place));
}

// What a new game in a place, founded in this year, starts with in the
// stockpile: seed for the first year, of every crop grown there (its
// startSeed, from its startFrom year on).
function startingStock(place, year) {
  const stock = {};
  for (const crop of Object.values(CROPS)) {
    if (cropHasCome(crop, place, year)) {
      stock[crop.seed] = (stock[crop.seed] || 0) + (crop.startSeed || 0);
    }
  }
  return stock;
}
