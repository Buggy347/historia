// data/techs.js - part of Historia (see DESIGN.md for how the files fit together).
//  The tech tree (TECHS) and written knowledge (RECORDS, the book items).
//  See research.js. Loads after items.js (it adds book items to ITEMS).

// ----- RESEARCH -----
// (How fast research goes is RESEARCH, near the top.)
// The tech tree: everything the village can know, in one table (see
// research.js and the research window, T). Adding a tech is adding an entry
// here. Plain data only, so it can come from a mod file.
//   name, text: shown in the tree
//   cost:       research points it takes
//   (Its tab in the tree is the era of the year it arrived in the village's
//   place: its fromYear, or else its knownFrom there. The boxes are laid out
//   by themselves: each under the techs it needs, left to right by year.)
//   era:        (only for a tech with no year there) its tab, a key of ERAS
//   needs:      techs that must be known first (lines join them in the tree;
//               one in another era's tab is named in its details instead)
//   fromYear:   it can't be researched before this year: one for everywhere, or
//               a year per place, with "any" for the rest ({ any: 1450, asia: 868 }).
//               (Another name, text or "needs" in one place: data/local-names.js)
//   knownFrom:  a village founded in or after this year already knows it:
//               one year for everywhere, or a year per place
//               ({ europe: -800, asia: -600 }; a place left out never starts with it).
//               Researched before it, a tech costs more (see researchCost)
//   places:     (optional) the only places it can be known (see placeSeverity)
//   does:       (optional) what knowing it does, besides what it unlocks
//               (like "The sick keep to their beds")
//   factors:    (optional) village factors it changes while the village knows
//               it (see villageFactor in politics.js): { spoil: 0.75 }. Say
//               what they do in "does".
//   later:      what it will do once that part of the game exists
// What a tech unlocks is written on the thing itself: "tech" on a building's
// "build" in TILES, or on an entry of ACTIONS or RECIPES.
const TECHS = {
  carpentry: {
    name: 'Carpentry', cost: 20, knownFrom: -3000,
    text: 'Sawing and joining planks into things that open, shut and hold weight.',
  },
  smithing: {
    name: 'Smithing', cost: 20, knownFrom: { europe: -800, asia: -600, africa: -500, northAmerica: 1650, southAmerica: 1550, oceania: 1800 },   // iron: Gaul, China, the Niger; elsewhere it came with the Europeans
    text: 'Working iron at the forge.',
  },
  writing: {
    name: 'Writing', cost: 20, knownFrom: { europe: -600, asia: -1200, africa: 1000, northAmerica: 1650, southAmerica: 1560, oceania: 1830 },   // Massalia; Shang China; Arabic script along the Niger; the rest with the Europeans
    text: 'Keeping words and numbers on parchment.',
    does: 'With a working school, the village can research two techs at once',   // (see RESEARCH.second)
    later: 'scrolls that keep knowledge safe',
  },
  forestry: {
    name: 'Woodland Care', cost: 15, knownFrom: -3000,
    text: 'Gathering seeds and planting new trees where old ones were felled.',
  },
  milling: {
    name: 'Milling and Baking', cost: 20, knownFrom: -4000,   // querns and bread ovens: since farming began
    text: 'Grinding grain into flour between stones, and baking it into bread in an oven.',
  },
  drying: {
    name: 'Drying and Smoking', cost: 15, knownFrom: -4000,   // far older than any village
    text: 'Hanging food in the sun and in the smoke of a slow fire, so it keeps for a long time.',
  },
  salting: {
    name: 'Salting and Pickling', cost: 25, needs: ['drying'],
    // About when salted and pickled food was common there (rough dates: the
    // salt mines of Hallstatt, pickles in Zhou China, salt over the Sahara,
    // the salt pans of the Andes; the rest with the Europeans).
    knownFrom: { europe: -800, asia: -1000, africa: 1000, northAmerica: 1650, southAmerica: 800, oceania: 1800 },
    text: 'Keeping food in salt, brine or sour juice, packed tight in jars and barrels.',
    does: 'Food in the stockpile spoils 25% slower', factors: { spoil: 0.75 },
  },
  canning: {
    name: 'Canning', cost: 40, needs: ['salting'], fromYear: 1810,   // Nicolas Appert's book, 1810
    text: 'Sealing food in jars and boiling them, as the French cook Nicolas Appert showed in 1810. No one yet knows why it works.',
    does: 'Food in the stockpile spoils 40% slower', factors: { spoil: 0.6 },
  },
  earthBuilding: {
    name: 'Earth Building', cost: 20, places: { asia: 1, africa: 1, southAmerica: 1 },
    // Pounded-earth houses on China's Loess Plateau, mud brick at Djenne-Djeno
    // on the Niger, adobe at Los Morteros in Peru (rough dates).
    knownFrom: { asia: -3000, africa: -250, southAmerica: -3100 },
    text: 'Shaping earth into walls: mud and straw dried into bricks in the sun, or earth pounded hard between boards.',
  },
  masonry: {
    name: 'Masonry', cost: 30, needs: ['carpentry'],
    // The Romans in Gaul; the stone shrines and tombs of the Eastern Han; the
    // stone buildings of Gao; Chavin in the Andes (rough dates); the rest with
    // the Europeans.
    knownFrom: { europe: -50, asia: 25, africa: 900, northAmerica: 1650, southAmerica: -900, oceania: 1830 },
    text: 'Cutting stone and laying it with mortar: walls that keep the cold out.',
  },
  plateArmour: {
    name: 'Plate Armour', cost: 30, needs: ['smithing'], fromYear: 1330,
    text: 'Plates of iron shaped to the body, over mail.', later: 'armour for fighters',
  },
  printing: {
    name: 'Printing Press', cost: 60, needs: ['writing'],
    fromYear: { any: 1450, asia: 868 },   // Gutenberg; the Diamond Sutra, printed from wood blocks
    text: 'Movable type: many copies of a book, quickly and cheaply.', later: 'books',
  },
  quarantine: {
    name: 'Quarantine', cost: 30, needs: ['writing'], fromYear: 1377,
    text: 'Keeping travellers and the sick apart: thirty days when Ragusa first did it in 1377, later forty.',
    does: 'The sick keep to their beds, meals are brought to them, and sickness no longer passes through walls',
  },
  herbalism: {
    name: 'Herbalism', cost: 20, knownFrom: -1000,   // (a gameplay guess: people always used plants; this is knowing them well)
    text: 'Knowing which plants help which ailment, and how to dry, brew and dose them.',
    does: 'Villagers bring the sick remedies made from healing herbs, wherever they are',
  },
  medicine: {
    name: 'Medicine', cost: 40, needs: ['writing', 'herbalism'],
    fromYear: { any: -400, asia: -200 },   // Hippocratic medicine; the Huangdi Neijing (roughly). Learned, so never known at the start
    text: 'Observing the sick, and treating them by diet, rest and remedies.',
    does: 'Patients treated in a hospital get better much faster',
  },
  handCannon: {
    name: 'Hand Cannon', cost: 40, needs: ['plateArmour'],
    fromYear: { any: 1380, asia: 1288 },   // (the hand cannon found in Heilongjiang)
    text: 'A small iron gun on a pole, fired with a burning match.', later: 'a new weapon',
  },
};

// ----- RECORDS (written knowledge) -----
// The ways knowledge is written down (see research.js): one entry per
// medium. Which one a village uses depends on the year (and later the
// place): clay tablets, scrolls, books, one day computers... For now only
// books. Plain data only. A copy of a tech in a medium is an ordinary item
// (made below), so it's stored, carried and stolen like anything else.
//   name, plural: "Book of Masonry", "2 books of Masonry"
//   fromYear:     used from this year (toYear: until): one year, or a year
//                 per place like knownFrom in TECHS
//   places:       (optional) the only places it's used (see placeSeverity)
//   needs:        the tech a villager must know to write or read one
//   writeTime:    ms to write one copy, at a research table
//   readTime:     ms one reading session lasts
//   readPoints:   learning points one reading session gives (see TEACH)
//   stack, icon, dot: as in ITEMS
const RECORDS = {
  book: {
    name: 'Book', plural: 'books',
    // Books (codices, or bound paper in China); elsewhere they come with Islam or the Europeans.
    fromYear: { europe: 400, asia: 100, africa: 1000, northAmerica: 1650, southAmerica: 1560, oceania: 1830 }, needs: 'writing',
    writeTime: 30000, readTime: 5000, readPoints: 1, stack: 5,
    // A closed book: a dark red cover, pale page edges, a spine.
    icon: [
      { shape: 'rect', x: -7, y: -8, w: 14, h: 16, color: 0x9e4539, outline: 0x6e2727 },
      { shape: 'rect', x: 4, y: -6, w: 2, h: 12, color: 0xc7dcd0 },
      { shape: 'line', x1: -5, y1: -8, x2: -5, y2: 8, color: 0x6e2727, width: 2 },
    ],
    dot: { shape: 'rect', size: 6, color: 0x9e4539, dx: 8, dy: 0 },
  },
};
// How many copies of each tech villagers keep written down (see research.js).
const RECORD_COPIES = 1;
const SCRIBE_COPIES = 2;   // with a Scribe (as their main job)

// The item for a copy of a tech in a medium: 'book_masonry'.
function recordItem(record, tech) {
  return record + '_' + tech;
}
// Make those items: one per medium and tech, added to ITEMS and ITEM_ORDER
// (at the end: raiders take them last). "record" and "tech" say what's in
// it; "dotKey" makes all copies of a medium share one marker over a
// villager (see ITEM_DOTS).
for (const [record, r] of Object.entries(RECORDS)) {
  for (const [tech, t] of Object.entries(TECHS)) {
    const item = recordItem(record, tech);
    ITEMS[item] = {
      name: r.name + ' of ' + t.name, unit: r.plural + ' of ' + t.name,
      stack: r.stack, from: 'end', icon: r.icon, dot: r.dot,
      record: record, tech: tech, dotKey: record,
    };
    ITEM_ORDER.push(item);
  }
}
// The markers over a villager carrying something: one per dotKey (an item's
// own key, unless it shares one), with its shape.
const ITEM_DOTS = {};
for (const item of ITEM_ORDER) {
  const key = ITEMS[item].dotKey || item;
  if (!ITEM_DOTS[key]) {
    ITEM_DOTS[key] = ITEMS[item].dot;
  }
}
