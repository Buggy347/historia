// data/local-names.js - part of Historia (see DESIGN.md for how the files fit together).
//  What things are called, and how they look, on each continent (LOCAL_NAMES).
//  The tables (ITEMS, TILES, RECIPES, TECHS, MOOD_CAUSES) say it the European
//  way: a mill, an oven, bread. Elsewhere people steamed, boiled or baked their
//  food in other ways. The keys stay the same everywhere ('bread', 'oven'), so
//  saves and rules don't change: only the words and pictures do (and in Oceania,
//  which has no grain, what goes into the oven). Loads after recipes.js.

// A round pot on three stones over a fire, seen from above. pot: its colour;
// inside: the colour of what's in it; more: shapes on top (a spoon, loaves).
function potArt(pot, inside, more) {
  return [
    { shape: 'circle', x: 7, y: 24, r: 4, color: 0x9babb2, outline: 0x625565 },
    { shape: 'circle', x: 25, y: 24, r: 4, color: 0x9babb2, outline: 0x625565 },
    { shape: 'circle', x: 16, y: 26, r: 4.5, color: 0xfb6b1d },
    { shape: 'circle', x: 16, y: 25, r: 2.5, color: 0xf9c22b },
    { shape: 'circle', x: 16, y: 14, r: 10, color: pot, outline: 0x2e222f, width: 2 },
    { shape: 'circle', x: 16, y: 14, r: 7, color: inside },
    ...more,
  ];
}
// A mortar made from a log, with grain in it, and a long wooden pestle.
function mortarArt(grain) {
  return [
    { shape: 'circle', x: 15, y: 18, r: 11, color: 0x9e4539, outline: 0x4c3e24, width: 2 },
    { shape: 'circle', x: 15, y: 18, r: 7, color: 0x4c3e24 },
    { shape: 'circle', x: 15, y: 19, r: 5, color: grain },
    { shape: 'line', x1: 16, y1: 18, x2: 27, y2: 4, color: 0x6e2727, width: 5 },
    { shape: 'line', x1: 16, y1: 18, x2: 27, y2: 4, color: 0xab947a, width: 3 },
  ];
}

// One entry per place that differs from the tables (left out = as written there):
//   items:   { name, unit, icon }         tiles:   { label, name, about, art }
//   recipes: { going, doing, uses, makes } techs:   { name, text }
//   moods:   { text }
// A tile's label also names its plan and "marked to take down" tiles. Add a
// line here to give anything else a local name. Plain data only.
const LOCAL_NAMES = {
  // Northern China: grain was boiled and steamed, in pots made for it since the Stone Age.
  asia: {
    items: {
      bread: { name: 'Steamed cakes', unit: 'steamed cakes', icon: [
        { shape: 'circle', x: -4, y: 0, r: 5.5, color: 0xfdcbb0, outline: 0x9e4539 },
        { shape: 'circle', x: 4, y: 0, r: 5.5, color: 0xfdcbb0, outline: 0x9e4539 },
        { shape: 'rect', x: -9, y: 4, w: 18, h: 4, color: 0xe6904e, outline: 0x4c3e24 },   // the steamer tray
      ] },
    },
    tiles: {
      mill: { about: 'Grinds grain into flour, for steamed cakes.' },
      oven: { label: 'Steamer', name: 'Steamer (steams flour into cakes)',
        about: 'Steams flour into cakes: more food and better mood.',
        art: [
          { shape: 'rect', x: 5, y: 18, w: 22, h: 11, color: 0xcd683d, outline: 0x6e2727 },    // the clay stove
          { shape: 'rect', x: 12, y: 22, w: 8, h: 7, color: 0x2e222f },
          { shape: 'circle', x: 16, y: 27, r: 2.5, color: 0xfb6b1d },
          { shape: 'rect', x: 7, y: 14, w: 18, h: 4, color: 0xfbb954, outline: 0x9e4539 },     // two trays
          { shape: 'rect', x: 7, y: 10, w: 18, h: 4, color: 0xfbb954, outline: 0x9e4539 },
          { shape: 'poly', points: [[8, 10], [12, 6], [20, 6], [24, 10]], color: 0xe6904e, outline: 0x9e4539 },   // the lid
          { shape: 'line', x1: 13, y1: 5, x2: 11, y2: 1, color: 0xffffff },                    // steam
          { shape: 'line', x1: 19, y1: 5, x2: 21, y2: 1, color: 0xffffff },
        ] },
      earthWall: { label: 'Pounded-earth wall', name: 'Pounded-earth wall',
        about: 'Earth pounded hard between boards. Needs no wood, but takes longer to build. Tougher and a little warmer than wood, and it doesn\'t burn.',
        art: [
          { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0xab947a },
          { shape: 'rect', x: 0, y: 6, w: TS, h: 2, color: 0x966c6c },     // the layers
          { shape: 'rect', x: 0, y: 14, w: TS, h: 2, color: 0x966c6c },
          { shape: 'rect', x: 0, y: 22, w: TS, h: 2, color: 0x966c6c },
          { shape: 'circle', x: 8, y: 11, r: 1.5, color: 0x4c3e24 },       // holes left by the poles
          { shape: 'circle', x: 24, y: 11, r: 1.5, color: 0x4c3e24 },
          { shape: 'circle', x: 16, y: 27, r: 1.5, color: 0x4c3e24 },
          { shape: 'rect', x: 0, y: 0, w: TS, h: TS, outline: 0x4c3e24 },
        ] },
      earthWallDoorPlan: { name: 'Pounded-earth wall, to become a door (needs {cost} wood)' },
    },
    recipes: { bread: { going: 'Going to steam cakes', doing: 'Steaming cakes' } },
    techs: { milling: { name: 'Milling and Steaming', text: 'Grinding grain into flour between stones, and steaming it into cakes over a pot.' } },
    moods: { ateBread: { text: 'Ate fresh steamed cakes' } },
  },

  // The Sahel: grain pounded and stirred into a thick porridge.
  africa: {
    items: {
      bread: { name: 'Porridge', unit: 'porridge', icon: [
        { shape: 'circle', x: 0, y: -2, r: 6, color: 0xfdcbb0, outline: 0xab947a },
        { shape: 'poly', points: [[-9, -2], [9, -2], [5, 7], [-5, 7]], color: 0xcd683d, outline: 0x4c3e24 },   // the bowl
      ] },
    },
    tiles: {
      mill: { label: 'Mortar', name: 'Mortar (pounds grain into flour)', about: 'A wooden mortar and pestle: pounds grain into flour, for porridge.',
        art: mortarArt(0xfdcbb0) },
      oven: { label: 'Cooking pot', name: 'Cooking pot (cooks flour into porridge)',
        about: 'Cooks flour into a thick porridge: more food and better mood.',
        art: potArt(0x3e3546, 0xfdcbb0, [
          { shape: 'line', x1: 17, y1: 13, x2: 28, y2: 3, color: 0x9e4539, width: 3 },         // the spoon
        ]) },
    },
    recipes: {
      flour: { going: 'Going to pound grain', doing: 'Pounding grain' },
      bread: { going: 'Going to cook porridge', doing: 'Cooking porridge' },
    },
    techs: { milling: { name: 'Pounding Grain', text: 'Pounding grain into flour in a mortar, and stirring it into a thick porridge over the fire.' } },
    moods: { ateBread: { text: 'Ate warm porridge' } },
  },

  // The eastern woodlands: corn pounded in a hollow log, and boiled into loaves.
  northAmerica: {
    items: {
      flour: { name: 'Cornmeal', unit: 'cornmeal' },
      bread: { name: 'Corn bread', unit: 'corn bread', icon: [
        { shape: 'circle', x: 0, y: 0, r: 8, color: 0xf9c22b, outline: 0x9e4539 },
        { shape: 'circle', x: -3, y: -2, r: 1.5, color: 0xb33831 },                            // beans in the loaf
        { shape: 'circle', x: 3, y: -3, r: 1.5, color: 0xb33831 },
        { shape: 'circle', x: 1, y: 3, r: 1.5, color: 0xb33831 },
      ] },
    },
    tiles: {
      mill: { label: 'Corn mortar', name: 'Corn mortar (pounds corn into meal)', about: 'A hollowed log and a pestle: pounds corn into meal, for corn bread.',
        art: mortarArt(0xf9c22b) },
      oven: { label: 'Bread pot', name: 'Bread pot (boils cornmeal into corn bread)',
        about: 'Boils cornmeal into loaves of corn bread: more food and better mood.',
        art: potArt(0x4c3e24, 0x9babb2, [
          { shape: 'circle', x: 13, y: 12, r: 2.8, color: 0xf9c22b, outline: 0x9e4539 },       // the loaves
          { shape: 'circle', x: 19, y: 12, r: 2.8, color: 0xf9c22b, outline: 0x9e4539 },
          { shape: 'circle', x: 16, y: 17, r: 2.8, color: 0xf9c22b, outline: 0x9e4539 },
        ]) },
    },
    recipes: {
      flour: { going: 'Going to pound corn', doing: 'Pounding corn' },
      bread: { going: 'Going to make corn bread', doing: 'Boiling corn bread' },
    },
    techs: { milling: { name: 'Pounding Corn', text: 'Pounding corn into meal in a hollowed log, and boiling it into loaves of corn bread.' } },
    moods: { ateBread: { text: 'Ate fresh corn bread' } },
  },

  // The Andes: maize and quinoa ground under a rocking stone, and steamed in leaves.
  southAmerica: {
    items: {
      bread: { name: 'Steamed cakes', unit: 'steamed cakes', icon: [
        { shape: 'rect', x: -8, y: -7, w: 16, h: 6, color: 0x91db69, outline: 0x165a4c },      // wrapped in maize leaves
        { shape: 'rect', x: -8, y: 1, w: 16, h: 6, color: 0x91db69, outline: 0x165a4c },
        { shape: 'line', x1: 0, y1: -7, x2: 0, y2: -1, color: 0xf9c22b, width: 2 },            // tied up
        { shape: 'line', x1: 0, y1: 1, x2: 0, y2: 7, color: 0xf9c22b, width: 2 },
      ] },
    },
    tiles: {
      mill: { label: 'Grinding stone', name: 'Grinding stone (grinds grain into flour)', about: 'A heavy stone rocked on a slab: grinds maize and quinoa into flour, for steamed cakes.',
        art: [
          { shape: 'rect', x: 3, y: 5, w: TS - 6, h: TS - 8, color: 0xcd683d, outline: 0x6e2727 },   // the wooden stand
          { shape: 'rect', x: 5, y: 10, w: 22, h: 15, color: 0x9babb2, outline: 0x3e3546 },          // the slab
          { shape: 'circle', x: 9, y: 22, r: 1.5, color: 0xffffff },                                 // flour
          { shape: 'circle', x: 14, y: 23, r: 1.5, color: 0xffffff },
          { shape: 'circle', x: 22, y: 22, r: 1.5, color: 0xffffff },
          { shape: 'poly', points: [[7, 13], [10, 8], [22, 8], [25, 13], [21, 19], [11, 19]], color: 0xc7dcd0, outline: 0x3e3546 },   // the rocking stone
        ] },
      oven: { label: 'Steaming pot', name: 'Steaming pot (steams flour into cakes)',
        about: 'Steams cakes wrapped in leaves: more food and better mood.',
        art: potArt(0xcd683d, 0x4c3e24, [
          { shape: 'rect', x: 11, y: 10, w: 4, h: 8, color: 0x91db69, outline: 0x165a4c },      // the wrapped cakes
          { shape: 'rect', x: 17, y: 10, w: 4, h: 8, color: 0x91db69, outline: 0x165a4c },
        ]) },
    },
    recipes: { bread: { going: 'Going to steam cakes', doing: 'Steaming cakes' } },
    techs: { milling: { name: 'Grinding and Steaming', text: 'Grinding maize and quinoa into flour under a rocking stone, and steaming it wrapped in leaves.' } },
    moods: { ateBread: { text: 'Ate fresh steamed cakes' } },
  },

  // The Pacific: no grain, so no mill (see "places" in TILES and RECIPES).
  // Roots go straight into an earth oven: hot stones in a pit, under leaves.
  oceania: {
    items: {
      bread: { name: 'Baked roots', unit: 'baked roots', icon: [
        ...pileIcon(0x9e4539, 0x4c3e24, 4.5),
        { shape: 'line', x1: -6, y1: 2, x2: -3, y2: 4, color: 0xfbb954, width: 2 },            // split by the heat
        { shape: 'line', x1: 3, y1: 2, x2: 6, y2: 4, color: 0xfbb954, width: 2 },
        { shape: 'line', x1: -2, y1: -4, x2: 1, y2: -2, color: 0xfbb954, width: 2 },
      ] },
    },
    tiles: {
      oven: { label: 'Earth oven', name: 'Earth oven (bakes roots on hot stones)',
        about: 'A pit of hot stones under leaves: bakes roots, for more food and better mood.',
        art: [
          { shape: 'circle', x: 16, y: 17, r: 13, color: 0x966c6c, outline: 0x4c3e24, width: 2 },    // the pit
          { shape: 'circle', x: 7, y: 13, r: 3, color: 0x9babb2, outline: 0x3e3546 },                // hot stones
          { shape: 'circle', x: 25, y: 13, r: 3, color: 0x9babb2, outline: 0x3e3546 },
          { shape: 'circle', x: 8, y: 23, r: 3, color: 0x9babb2, outline: 0x3e3546 },
          { shape: 'circle', x: 24, y: 23, r: 3, color: 0x9babb2, outline: 0x3e3546 },
          { shape: 'circle', x: 16, y: 27, r: 3, color: 0xfb6b1d, outline: 0x3e3546 },
          { shape: 'poly', points: [[8, 18], [15, 9], [19, 17], [13, 23]], color: 0x239063, outline: 0x165a4c },   // leaves
          { shape: 'poly', points: [[14, 12], [23, 12], [24, 19], [17, 23]], color: 0x1ebc73, outline: 0x165a4c },
          { shape: 'line', x1: 13, y1: 6, x2: 11, y2: 1, color: 0xffffff },                          // steam
          { shape: 'line', x1: 19, y1: 6, x2: 21, y2: 1, color: 0xffffff },
        ] },
    },
    recipes: { bread: { going: 'Going to bake roots', doing: 'Baking roots', uses: [{ group: 'roots', n: 5 }, { item: 'wood', n: 1 }], makes: 6 } },
    techs: { milling: { name: 'Earth Ovens', text: 'Baking roots on hot stones in a pit, under leaves and earth.' } },
    moods: { ateBread: { text: 'Ate roots from the earth oven' } },
  },
};

// Put a place's names into the tables, after taking out the last place's (a new
// or loaded game may be somewhere else). Called first thing when a colony starts.
const localChanges = [];   // what was changed: [{ entry, old }], to put it back
function useLocalNames(place) {
  for (const { entry, old } of localChanges.splice(0).reverse()) {
    Object.assign(entry, old);
  }
  const change = (entry, values) => {
    const old = {};
    for (const key of Object.keys(values)) {
      old[key] = entry[key];
    }
    localChanges.push({ entry: entry, old: old });
    Object.assign(entry, values);
  };
  const names = LOCAL_NAMES[place] || {};
  for (const [key, values] of Object.entries(names.items || {})) change(ITEMS[key], values);
  for (const [key, values] of Object.entries(names.recipes || {})) change(RECIPES[key], values);
  for (const [key, values] of Object.entries(names.moods || {})) change(MOOD_CAUSES[key], values);
  for (const [key, values] of Object.entries(names.techs || {})) {
    change(TECHS[key], values);
    for (const [record, r] of Object.entries(RECORDS)) {   // (books are named after their tech)
      change(ITEMS[recordItem(record, key)], { name: r.name + ' of ' + values.name, unit: r.plural + ' of ' + values.name });
    }
  }
  for (const [key, { label, about, ...values }] of Object.entries(names.tiles || {})) {
    const tile = TILES[key];
    change(tile, values);
    if (label || about) {
      change(tile.build, { label: label || tile.build.label, about: about || tile.build.about });
    }
    if (label) {
      const plan = TILES[tile.build.plan];
      const item = ITEMS[plan.plan.item || 'wood'].unit;
      change(plan, { name: label + ' plan' + (plan.plan.cost > 0 ? ' (needs {cost} ' + item + ')' : '') });
      change(TILES[tile.removeAs], { name: label + ' (marked to take down)' });
    }
  }
  // The villager jobs of the recipes say the same as the recipes (see recipes.js).
  for (const r of Object.values(RECIPES)) {
    Object.assign(JOBS[r.job], { going: r.going, doing: r.doing });
  }
}
