// data/merchants.js - part of Historia (see DESIGN.md for how the files fit together).
//  Visiting merchants (MERCHANT, MERCHANTS): who comes where and when, what
//  they sell and what they take in return. See merchants.js (the visit) and
//  trade-window.js (the barter window). Barter only: money and prices may
//  come in a later era. Loads after the events files.

// How a visit works. A merchant walks onto the map (a peaceful fighter, see
// SIDES), waits by a trading post or the stockpile, and leaves after a while.
// Click them for a card with a Trade button: a villager walks over, and the
// barter window opens. How often they come is EVENTS.merchants (its
// chancePerDay, times the 'trade' village factor: trading posts, policies;
// and effects like war nearby).
const MERCHANT = {
  goods: 4,           // kinds of goods they bring (picked at random from "goods")
  animals: 2,         // kinds of livestock they bring (picked at random, see "animals")...
  animalCount: [1, 3],   // ...and how many of each: [fewest, most]
  rareChance: 0.6,    // the chance they bring a rare good too, if one is due
  rareWorth: 40,      // what a rare good is worth (see ITEM_WORTH in data/items.js)
  markup: 1.25,       // they ask this much more than their goods are worth
  stayTime: DAY_LENGTH,   // how long they wait before leaving (ms of game time: a day)
  waitTime: 1000,     // ms between two looks around while waiting
  unwellAt: 0.1,      // a sickness chance this high or more: the card says some look unwell
  tries: 5,           // a villager sent to trade follows a merchant who moved this many times
};

// The villager job of going to trade (see sendToTrade in merchants.js).
JOBS.trade = { going: 'Going to trade', doing: 'Trading' };

// One entry per kind of merchant. On a visit, one kind that fits the place
// and the year comes (picked by weight). Plain data only. A new kind of
// merchant is one more entry here.
//   name:      for the dev tools
//   places:    where they come, and how strong (see placeSeverity); left
//              out = everywhere
//   eras:      [first era, last era] they come in (see inEraRange); left out = always
//   fromYear:  (optional) only from this year on
//   weight:    how likely, against the other kinds that fit (left out = 1)
//   title, text: the banner; chronicle: its line (one text, or one per era,
//              see voiced in chronicle.js)
//   wants:     what they take in return: items (keys of ITEMS with a worth)
//              or 'grain' (any grain). The village pays in the one it has
//              most of (never the seed kept back for the fields).
//   goods:     what they sell: [{ item, amount: [fewest, most] }]; with places,
//              only there, and with fromYear, only from that year on (one, or
//              a year per place, see placeValue)
//   animals:   livestock they bring (see LIVESTOCK): 'local' = the kinds of
//              this place, or a list of kinds ({ kind, fromYear }: only from
//              that year on). They also buy yours. Left out: none
//   rare:      rare goods that teach a tech: [{ tech, label }]. Offered only
//              when the village could research it now (see techLock) and
//              doesn't know it. One grown-up learns it.
//   sick:      { disease: chance }: the chance each trade leaves that
//              sickness in the village (see DISEASES)
const MERCHANTS = {
  // Honey and bread only where there were honeybees and bread (the rest: packTrader).
  peddler: {
    name: 'Peddler', places: { europe: 1, asia: 1, africa: 1 }, weight: 1,
    title: 'A peddler',
    chronicle: {
      prehistory: 'A trader came with goods from far away.',
      classical: 'A trader came with his pack.',
      any: 'A peddler came by with his pack.',
    },
    text: 'A peddler has come up the road with a heavy pack, and opens it by the stockpile.',
    wants: ['wood', 'stone', 'grain', 'hides'],
    animals: 'local',
    goods: [
      { item: 'salt', amount: [3, 6] }, { item: 'honey', amount: [4, 8] }, { item: 'cloth', amount: [2, 5] },
      { item: 'spear', amount: [1, 2] }, { item: 'bread', amount: [6, 10], places: { europe: 1 } },
      { item: 'driedFood', amount: [6, 12], places: { asia: 1, africa: 1 } },
      // (Seed: rice and sorghum for a village older than their coming, millet for one from an older save.)
      { item: 'foxtailMillet', amount: [10, 20], places: { asia: 1 } },
      { item: 'pearlMillet', amount: [10, 20], places: { africa: 1 } },
      { item: 'rice', amount: [10, 20], places: { africa: 1 }, fromYear: -250 },
      { item: 'sorghum', amount: [10, 20], places: { africa: 1 }, fromYear: 900 },
      { item: 'rye', amount: [8, 15], places: { europe: 1 }, fromYear: -200 },
      { item: 'oats', amount: [8, 15], places: { europe: 1 }, fromYear: -200 },
      { item: 'potatoes', amount: [10, 20], places: { europe: 1 }, fromYear: 1785 },
    ],
    sick: { flux: 0.03 },
  },

  // ...and the Americas and the Pacific have their own.
  packTrader: {
    name: 'Trader with a pack', places: { northAmerica: 1, southAmerica: 1, oceania: 1 }, weight: 1,
    title: 'A trader with a pack',
    chronicle: {
      prehistory: 'A trader came with goods from far away.',
      classical: 'A trader came with his pack.',
      any: 'A trader came by with his pack.',
    },
    text: 'A trader has come with a heavy pack, and opens it by the stockpile.',
    wants: ['wood', 'stone', 'grain', 'hides'],
    animals: 'local',
    goods: [
      { item: 'salt', amount: [3, 6] }, { item: 'driedFood', amount: [6, 12] }, { item: 'cloth', amount: [2, 5] },
      { item: 'spear', amount: [1, 2] },
      // (Seed: for a village from an older save, or older than the crop's coming, see startFrom in CROPS.)
      { item: 'goosefoot', amount: [8, 15], places: { northAmerica: 1 } },
      { item: 'sunflower', amount: [8, 15], places: { northAmerica: 1 } },
      { item: 'maize', amount: [10, 20], places: { northAmerica: 1 }, fromYear: 900 },
      { item: 'beans', amount: [8, 15], places: { northAmerica: 1 }, fromYear: 1300 },
      { item: 'yams', amount: [8, 15], places: { oceania: 1 } },
      { item: 'bananas', amount: [6, 12], places: { oceania: 1 } },
      { item: 'breadfruit', amount: [6, 12], places: { oceania: 1 } },
      { item: 'coconuts', amount: [6, 12], places: { oceania: 1 } },
      { item: 'sweetPotato', amount: [10, 20], places: { oceania: 1 }, fromYear: 1000 },
      { item: 'wheat', amount: [10, 20], places: { northAmerica: 1, southAmerica: 1, oceania: 1 },
        fromYear: { northAmerica: 1776, southAmerica: 1540, oceania: 1788 } },
      { item: 'barley', amount: [10, 20], places: { southAmerica: 1 }, fromYear: 1540 },
      { item: 'oats', amount: [8, 15], places: { northAmerica: 1, oceania: 1 }, fromYear: { northAmerica: 1776, oceania: 1788 } },
      { item: 'potatoes', amount: [10, 20], places: { northAmerica: 1, oceania: 1 }, fromYear: { northAmerica: 1776, oceania: 1788 } },
    ],
    sick: { flux: 0.03 },
  },

  // Europe.
  tinTraders: {
    name: 'Tin traders', places: { europe: 1 }, eras: ['prehistory', 'prehistory'], weight: 2,
    title: 'Traders from the rivers',
    chronicle: 'Traders came up the river with salt and metal.',
    text: 'Traders have come up the river in long boats, with salt from the coast and wool from the hills, ' +
      'and a little bronze and iron from the far south.',
    wants: ['grain', 'wood', 'stone', 'hides'],
    goods: [
      { item: 'salt', amount: [4, 8] }, { item: 'cloth', amount: [2, 4] }, { item: 'honey', amount: [3, 6] },
    ],
    rare: [{ tech: 'smithing', label: 'an iron knife' }],
    sick: { flux: 0.03 },
  },
  wineMerchants: {
    name: 'Wine merchants', places: { europe: 1 }, eras: ['classical', 'earlyModern'], weight: 2,
    title: 'Merchants with carts',
    chronicle: {
      classical: 'Merchants came with wine from the south.',
      any: 'Merchants came with carts of wine, salt and cloth.',
    },
    text: 'Merchants have come with two heavy carts: casks of wine from the south, salt from the coast, ' +
      'bolts of cloth and iron from the towns.',
    wants: ['grain', 'wood', 'stone', 'ironOre'],
    animals: 'local',
    goods: [
      { item: 'wine', amount: [4, 8] }, { item: 'salt', amount: [4, 8] }, { item: 'cloth', amount: [3, 6] },
      { item: 'ironOre', amount: [5, 10] },
    ],
    rare: [
      { tech: 'masonry', label: 'a mason\'s tools' }, { tech: 'writing', label: 'a written scroll' },
      { tech: 'printing', label: 'a printed book' }, { tech: 'quarantine', label: 'a physician\'s book' },
    ],
    sick: { flux: 0.04, plague: 0.01 },
  },

  // Asia. (Silk went west on this road, not east. It opened about 130 BC,
  // after Zhang Qian's journey.)
  silkRoad: {
    name: 'Silk Road caravan', places: { asia: 1 }, eras: ['classical', 'earlyModern'], fromYear: -130, weight: 2,
    title: 'A caravan from the west',
    chronicle: 'A caravan came along the long road from the west with wool, jade and grape wine.',
    text: 'A caravan of camels and carts has stopped by the village on the long road from the west, with woollen cloth ' +
      'and jade, grape wine, salt and good iron. They will take silk home with them.',
    wants: ['grain', 'wood', 'stone', 'hides'],
    animals: 'local',
    goods: [
      { item: 'cloth', amount: [3, 6] }, { item: 'salt', amount: [4, 8] }, { item: 'wine', amount: [4, 8] },
      { item: 'ironSpear', amount: [1, 2] },
    ],
    rare: [
      { tech: 'writing', label: 'a book of characters' }, { tech: 'smithing', label: 'an iron plough' },
      { tech: 'printing', label: 'a printed book' },
    ],
    sick: { flux: 0.04, plague: 0.01 },
  },

  // Africa. (Regular camel caravans over the desert: from about 750.)
  saltCaravan: {
    name: 'Salt caravan', places: { africa: 1 }, eras: ['medieval', 'modern'], weight: 2,
    title: 'A salt caravan',
    chronicle: 'A caravan came out of the desert with slabs of salt.',
    text: 'A caravan has come out of the desert with slabs of salt on its camels, and cloth and honey besides.',
    wants: ['grain', 'wood', 'stone', 'hides'],
    animals: 'local',
    goods: [
      { item: 'salt', amount: [5, 10] }, { item: 'cloth', amount: [2, 5] }, { item: 'honey', amount: [3, 6] },
    ],
    rare: [{ tech: 'writing', label: 'a scholar\'s writing board' }, { tech: 'smithing', label: 'an iron hoe' }],
    sick: { flux: 0.04 },
  },

  // North America.
  riverTraders: {
    name: 'River traders', places: { northAmerica: 1 }, eras: ['prehistory', 'medieval'], weight: 2,
    title: 'Traders by canoe',
    chronicle: 'Traders came by canoe with salt and maple sugar.',
    text: 'Traders have come down the river by canoe, with salt from the springs, maple sugar and woven cloth.',
    wants: ['grain', 'wood', 'stone', 'hides'],
    goods: [
      { item: 'salt', amount: [3, 6] }, { item: 'mapleSugar', amount: [3, 6] }, { item: 'cloth', amount: [2, 4] },
    ],
    sick: { flux: 0.02 },
  },
  furTraders: {
    name: 'Fur traders', places: { northAmerica: 1 }, eras: ['earlyModern', 'earlyModern'], weight: 2,
    title: 'Fur traders',
    chronicle: 'Fur traders came with iron, cloth and brandy.',
    text: 'Traders from the coast have come with iron tools, wool blankets and brandy. ' +
      'They sometimes bring sickness with them.',
    wants: ['grain', 'wood', 'hides'],
    animals: [{ kind: 'pig', fromYear: 1607 }],   // (with Jamestown, the first lasting colony; Native towns took up pigs first)
    goods: [
      { item: 'cloth', amount: [3, 6] }, { item: 'ironSpear', amount: [1, 2] }, { item: 'wine', amount: [3, 6] },
      { item: 'salt', amount: [3, 6] },
    ],
    rare: [{ tech: 'smithing', label: 'an iron axe' }, { tech: 'writing', label: 'a primer' }],
    sick: { smallpox: 0.15, flux: 0.03 },
  },
  frontierTraders: {
    name: 'Frontier traders', places: { northAmerica: 1 }, eras: ['modern', 'modern'], weight: 2,
    title: 'Traders with a wagon',
    chronicle: 'Traders came up the road with a wagon of iron, cloth and spirits.',
    text: 'Traders from the towns have come up the road with a wagon: iron tools, cloth, spirits and salt, with a few ' +
      'animals tied on behind. They sometimes bring sickness with them.',
    wants: ['grain', 'wood', 'hides'],
    animals: ['sheep', 'cattle', 'pig', 'hen'],
    goods: [
      { item: 'cloth', amount: [3, 6] }, { item: 'ironSpear', amount: [1, 2] }, { item: 'wine', amount: [3, 6] },
      { item: 'salt', amount: [3, 6] },
    ],
    rare: [{ tech: 'smithing', label: 'an iron axe' }, { tech: 'writing', label: 'a primer' }],
    sick: { smallpox: 0.15, flux: 0.03 },
  },

  // South America.
  llamaCaravan: {
    name: 'Llama caravan', places: { southAmerica: 1 }, eras: ['prehistory', 'medieval'], weight: 2,
    title: 'A llama caravan',
    chronicle: 'A llama caravan came down from the high passes.',
    text: 'A line of llamas has come down from the high passes, loaded with salt, alpaca wool and potatoes dried in the frost.',
    wants: ['grain', 'wood', 'stone'],
    animals: 'local',
    goods: [
      { item: 'salt', amount: [4, 8] }, { item: 'cloth', amount: [3, 6] }, { item: 'driedFood', amount: [4, 8] },
    ],
    sick: { flux: 0.02 },
  },
  spanishTraders: {
    name: 'Spanish traders', places: { southAmerica: 1 }, eras: ['earlyModern', 'modern'], weight: 2,
    title: 'Traders from the coast',
    chronicle: 'Traders from the coast came with wine, cloth and iron.',
    text: 'Traders have come up from the coast with mules: wine, cloth and iron from across the sea. ' +
      'People are wary of catching something from them.',
    wants: ['grain', 'wood', 'stone', 'hides'],
    animals: ['sheep', 'cattle', 'pig', 'hen'],   // (from Europe)
    goods: [
      { item: 'wine', amount: [4, 8] }, { item: 'cloth', amount: [3, 6] }, { item: 'ironOre', amount: [5, 10] },
      { item: 'ironSpear', amount: [1, 2] },
    ],
    rare: [{ tech: 'smithing', label: 'an iron plough' }, { tech: 'writing', label: 'a primer' }],
    sick: { smallpox: 0.15, flux: 0.04 },
  },

  // Oceania. (No canoes in Prehistory: that village lies in the highlands.)
  canoeTraders: {
    name: 'Canoe traders', places: { oceania: 1 }, eras: ['classical', 'earlyModern'], weight: 2,
    title: 'Canoes from another island',
    chronicle: 'Canoes came from another island with cloth and stone.',
    text: 'Great canoes have come from another island, with bark cloth, sea salt and good stone for tools.',
    wants: ['taro', 'yams', 'breadfruit', 'coconuts', 'wood'],
    animals: 'local',
    goods: [
      { item: 'cloth', amount: [2, 5] }, { item: 'salt', amount: [3, 6] }, { item: 'stone', amount: [8, 15] },
    ],
    sick: { flux: 0.02 },
  },
  whalers: {
    name: 'Whalers', places: { oceania: 1 }, eras: ['modern', 'modern'], weight: 2,
    title: 'A whaling ship',
    chronicle: 'A whaling ship put in to trade iron and cloth.',
    text: 'A whaling ship has put in at the bay. The crew want food and wood, and will give iron, cloth and ' +
      'spirits for them. Whalers often bring sickness with them.',
    wants: ['taro', 'yams', 'sweetPotato', 'bananas', 'coconuts', 'grain', 'wood'],
    animals: ['sheep', 'cattle', 'goat', 'pig'],   // (ships carried them for food)
    goods: [
      { item: 'cloth', amount: [3, 6] }, { item: 'ironSpear', amount: [1, 2] }, { item: 'wine', amount: [3, 6] },
      { item: 'salt', amount: [3, 6] },
    ],
    rare: [{ tech: 'smithing', label: 'an iron axe' }, { tech: 'writing', label: 'a primer' }],
    sick: { smallpox: 0.1, flux: 0.05 },
  },
};
