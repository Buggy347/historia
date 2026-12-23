// data/recipes.js - part of Historia (see DESIGN.md for how the files fit together).
//  What villagers make at work stations (RECIPES): flour at a mill, bread
//  in an oven, stew over a fire, dried food. See crafting.js. Loads after items.js and tiles.js.

// ----- RECIPES -----
// One entry per thing made. Its key is the item it makes. Idle villagers make
// it while the village has less of it than its stock target ("keep", which
// the player changes in the Production panel). Adding a recipe is adding an
// entry here (and the station's tile in TILES). Plain data only.
//   station: the tile they work next to (a key of TILES), or a list of tiles
//            that will do (['campfire', 'hearth'])
//   uses:    what they fetch from the stockpile first: { item, n } for one
//            item, or { group, n } for any items of a group (see "group" in
//            ITEMS), mixed, or { raw: true, n } for any raw food (all food
//            that isn't "safe" in ITEMS; no grain while the village can
//            bake, see usesItems), what spoils fastest first (and
//            spoiling: true: only food that spoils). Never the seed kept back
//            for the fields.
//   makes:   how many of the item one batch makes
//   time:    ms one batch takes (at normal speed)
//   keep:    the stock target a new game starts with
//   job, going, doing: the villager job (added to JOBS below) and what the
//            villager panel says while walking there / working
//   tech:    (optional) only made while the village knows this tech (TECHS)
//   trade:   (optional) whose work it is, a key of TRADES (none: 'craft')
//   places:  (optional) only made there (see placeSeverity)
// Some have another name (and flour or bread other words) in some places: see
// data/local-names.js.
const RECIPES = {
  flour: {
    station: 'mill', uses: [{ group: 'grain', n: 4 }], makes: 4, time: 4000, keep: 10,
    job: 'grind', going: 'Going to grind grain', doing: 'Grinding grain',
    places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1 },   // (no grain in Oceania)
  },
  bread: {
    station: 'oven', uses: [{ item: 'flour', n: 4 }, { item: 'wood', n: 1 }], makes: 5, time: 5000, keep: 20,
    job: 'bake', going: 'Going to bake', doing: 'Baking bread',
  },
  // (Before stew: stew is eaten as fast as it's cooked, and would leave
  // nothing to dry.)
  driedFood: {
    station: 'dryingRack', uses: [{ raw: true, spoiling: true, n: 6 }, { item: 'wood', n: 1 }], makes: 5, time: 6000, keep: 20,
    tech: 'drying',
    job: 'dryFood', going: 'Going to dry food', doing: 'Drying and smoking food',
  },
  stew: {
    station: ['campfire', 'hearth'], uses: [{ raw: true, n: 6 }, { item: 'wood', n: 1 }], makes: 6, time: 5000, keep: 20,
    job: 'cook', going: 'Going to cook', doing: 'Cooking stew',
  },
  cloth: {
    station: 'loom', uses: [{ item: 'wool', n: 3 }], makes: 1, time: 6000, keep: 5,
    job: 'weave', going: 'Going to weave', doing: 'Weaving cloth',
  },
  // (A weapon's target counts the ones villagers hold too: see craftAmount.)
  spear: {
    station: 'workbench', uses: [{ item: 'wood', n: 3 }], makes: 1, time: 6000, keep: 3,
    job: 'carveSpear', going: 'Going to make a spear', doing: 'Making a spear',
  },
  ironSpear: {
    station: 'workbench', uses: [{ item: 'wood', n: 2 }, { item: 'ironOre', n: 1 }], makes: 1, time: 8000, keep: 3,
    tech: 'smithing', trade: 'smith',
    job: 'forgeSpear', going: 'Going to forge a spear', doing: 'Forging an iron spear',
  },
};
// How much a target goes up or down with one click of + or −.
const RECIPE_KEEP_STEP = 5;

// The stations a recipe can be made at, as a list.
function recipeStations(recipe) {
  return [].concat(recipe.station);
}

// Whose work a recipe is (a key of TRADES).
function recipeTrade(recipe) {
  return recipe.trade || 'craft';
}

// One job per recipe, done next to its station (see finishCraft in crafting.js).
for (const [key, r] of Object.entries(RECIPES)) {
  JOBS[r.job] = {
    tile: recipeStations(r)[0], also: recipeStations(r), recipe: key, done: 'finishCraft', sameMap: true, group: recipeTrade(r),
    duration: r.time, going: r.going, doing: r.doing,
  };
}
