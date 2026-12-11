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
//   col, row:   where its box sits in the tree (row 0 at the top)
//   needs:      techs that must be known first (lines join them in the tree)
//   fromYear:   it can't be researched before this year
//   knownFrom:  a village founded in or after this year already knows it
//   places:     where it can be known (see placeSeverity in settings.js)
//   later:      what it will do once that part of the game exists
// What a tech unlocks is written on the thing itself: "tech" on a building's
// "build" in TILES, or on an entry of ACTIONS.
const TECHS = {
  carpentry: {
    places: { france: 1 },
    name: 'Carpentry', col: 0, row: 0, cost: 20, knownFrom: -3000,
    text: 'Sawing and joining planks into things that open, shut and hold weight.',
  },
  smithing: {
    places: { france: 1 },
    name: 'Smithing', col: 1, row: 0, cost: 20, knownFrom: -800,   // iron reaches Gaul
    text: 'Working iron at the forge.', later: 'iron tools',
  },
  writing: {
    places: { france: 1 },
    name: 'Writing', col: 2, row: 0, cost: 20, knownFrom: -600,   // the Greeks at Massalia
    text: 'Keeping words and numbers on parchment.', later: 'scrolls that keep knowledge safe',
  },
  forestry: {
    places: { france: 1 },
    name: 'Woodland care', col: 3, row: 0, cost: 15, knownFrom: -3000,
    text: 'Gathering seeds and planting new trees where old ones were felled.',
  },
  milling: {
    places: { france: 1 },
    name: 'Milling and baking', col: 3, row: 2, cost: 20, knownFrom: -4000,   // querns and bread ovens: since farming began
    text: 'Grinding grain into flour between stones, and baking it into bread in an oven.',
  },
  masonry: {
    places: { france: 1 },
    name: 'Masonry', col: 0, row: 1, cost: 30, needs: ['carpentry'],
    text: 'Cutting stone and laying it with mortar: walls that keep the cold out.',
  },
  plateArmour: {
    places: { france: 1 },
    name: 'Plate armour', col: 1, row: 1, cost: 30, needs: ['smithing'], fromYear: 1330,
    text: 'Plates of iron shaped to the body, over mail.', later: 'armour for fighters',
  },
  printing: {
    places: { france: 1 },
    name: 'Printing press', col: 2, row: 1, cost: 60, needs: ['writing'], fromYear: 1450,
    text: 'Movable type: many copies of a book, quickly and cheaply.', later: 'books',
  },
  quarantine: {
    places: { france: 1 },
    name: 'Quarantine', col: 3, row: 1, cost: 30, needs: ['writing'], fromYear: 1377,
    text: 'Keeping travellers and the sick apart for forty days, as Ragusa first did in 1377.',
    later: 'sickness that spreads less',
  },
  handCannon: {
    places: { france: 1 },
    name: 'Hand cannon', col: 1, row: 2, cost: 40, needs: ['plateArmour'], fromYear: 1380,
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
//   fromYear:     used from this year (toYear: until)
//   places:       where it's used (see placeSeverity in settings.js)
//   needs:        the tech a villager must know to write or read one
//   writeTime:    ms to write one copy, at a research table
//   readTime:     ms one reading session lasts
//   readPoints:   learning points one reading session gives (see TEACH)
//   stack, icon, dot: as in ITEMS
const RECORDS = {
  book: {
    places: { france: 1 },
    name: 'Book', plural: 'books', fromYear: 400, needs: 'writing',
    writeTime: 30000, readTime: 5000, readPoints: 1, stack: 5,
    // A closed book: a dark red cover, pale page edges, a spine.
    icon: [
      { shape: 'rect', x: -7, y: -8, w: 14, h: 16, color: 0x8e2b2b, outline: 0x3d1010 },
      { shape: 'rect', x: 4, y: -6, w: 2, h: 12, color: 0xf2e6c9 },
      { shape: 'line', x1: -5, y1: -8, x2: -5, y2: 8, color: 0x3d1010, width: 2 },
    ],
    dot: { shape: 'rect', size: 6, color: 0x8e2b2b, dx: 8, dy: 0 },
  },
};
// How many copies of each tech villagers keep written down (see research.js).
const RECORD_COPIES = 1;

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
