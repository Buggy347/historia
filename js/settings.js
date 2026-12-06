// settings.js - part of Historia (see DESIGN.md for how the files fit together).
//  All the numbers you can change to experiment, the places and eras,
//  the kinds of job, the villagers, and small helper functions.



// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels (at normal zoom)
const MAP_WIDTH = 80;      // how many tiles across
const MAP_HEIGHT = 60;     // how many tiles down

// The game window. It's smaller than the map, so it works like a camera
// looking at one part of the map at a time.
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 576;
const BOTTOM_BAR_HEIGHT = 34;   // the bar along the bottom of the screen (Villagers, Build)
const GOOD_COLOR = '#2ecc71';   // text colour for good numbers (+10 mood...)
const BAD_COLOR = '#e74c3c';    // text colour for bad numbers (-15 mood...)

const CAMERA_SPEED = 500;  // how fast the camera moves, in pixels per second
const MIN_ZOOM = 0.5;      // most zoomed out (see more of the map)
const MAX_ZOOM = 2;        // most zoomed in (see things bigger)

// The places you can found your village in, chosen on the start screen.
// France is split into regions, so events can differ by region (the war is
// in Périgord and Brittany in 1345, in Normandy in 1346...). They share one
// land, FRANCE_LAND; the list FRANCE holds them all, for EVENTS and TECHS.
// Adding a place is one more entry here.
// Each place has its own land:
//   groundName:   what the open ground is called (shown by hover info)
//   groundColors: two shades, in a checkerboard so you can see the tiles
//   leafColor:    the color of tree tops
//   treeChance / bushChance: how much of the land is trees / berry bushes
//                            (0.12 = 12% of tiles)
//   temperature: how warm it is outdoors by day in each season, in °C
//   names: names for newcomers who join the village (and later children),
//          women's and men's names
// (What an event does in each place is in that event's byPlace, see EVENTS.)
// name, description: shown on the start screen (and the name top-left).
const FRANCE_LAND = {
  groundName: 'Grass', groundColors: [0x6aad4a, 0x62a542], leafColor: 0x336b2a,
  treeChance: 0.10, bushChance: 0.05,
  temperature: [12, 21, 12, 1],   // °C outdoors by day: spring, summer, autumn, winter (see COLD)
  names: {
    female: ['Marie', 'Jeanne', 'Perrette', 'Aalis', 'Isabeau', 'Agnès', 'Guillemette', 'Alips'],
    male: ['Jehan', 'Pierre', 'Guillaume', 'Colin', 'Thomas', 'Robin', 'Martin', 'Gautier'],
  },
};
// (Île-de-France comes first: it's the default, and old saves from before
// the regions, with place 'france', load as Île-de-France.)
const PLACES = {
  ileDeFrance: { ...FRANCE_LAND, name: 'Île-de-France',
    description: 'The king\'s own lands around Paris: rich grain fields, far from the fighting' },
  normandy: { ...FRANCE_LAND, name: 'Normandy',
    description: 'Farms and orchards in the north, facing the English across the sea' },
  brittany: { ...FRANCE_LAND, name: 'Brittany',
    description: 'Woods, moors and hedged fields, torn by a war over who will be duke' },
  perigord: { ...FRANCE_LAND, name: 'Périgord',
    description: 'Wooded hills on the edge of English Gascony, where the war is close' },
  languedoc: { ...FRANCE_LAND, name: 'Languedoc',
    description: 'The warm south of vines and olives, on the trade roads from the sea' },
};
const FRANCE = ['ileDeFrance', 'normandy', 'brittany', 'perigord', 'languedoc'];

// The same data for each of these places, for an event's byPlace:
// byPlace: forPlaces(FRANCE, { chance: 1 }) gives every French region { chance: 1 }.
function forPlaces(places, data) {
  const byPlace = {};
  for (const place of places) {
    byPlace[place] = data;
  }
  return byPlace;
}

// The eras you can choose. startYear is the year the village is founded,
// where the calendar starts. (Only 1345 for now: one more entry adds an era.
// Years BC would be negative numbers: -500 means 500 BC.)
// raidSize: times the number of raiders in a raid (see RAID).
const ERAS = {
  medieval: { name: 'Medieval', startYear: 1345, raidSize: 1 },
};

// What a new game starts with, and what a save from a place or era that's
// no longer in the tables falls back to: the first entry of each table.
const DEFAULT_PLACE = Object.keys(PLACES)[0];
const DEFAULT_ERA = Object.keys(ERAS)[0];

// ----- CALENDAR -----
const DAY_LENGTH = 60000;    // ms: one game day lasts 1 minute (at 1× speed)
const DAYS_PER_SEASON = 10;   // so a season is 10 minutes, and a year 40
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;   // 40

// ----- AGE ----- (see family.js)
// Ages are real years of the calendar (a year is 40 minutes at 1x speed;
// the 10x button makes them pass quickly).
//   adult:            grown up at this age (children don't work or fight)
//   startMin/Max:     the age range of newcomers (and of villagers in older saves)
//   oldAt:            from this age, they may die of old age
//   oldDeathPerYear:  the chance of dying of old age in a year, at oldAt...
//   oldDeathRise:     ...plus this much for each year older (rolled every day)
const AGE = {
  adult: 14,
  startMin: 18, startMax: 40,
  oldAt: 60,
  oldDeathPerYear: 0.05,
  oldDeathRise: 0.01,
};
const SEX_NAMES = { f: 'Woman', m: 'Man' };   // what the info window calls them

// ----- FAMILY ----- (see family.js)
//   coupleMinAge:       old enough to become a couple
//   coupleMaxGap:       at most this many years apart
//   coupleChancePerDay: the chance, each day, that two single villagers who
//                       fit (a woman and a man, neither unhappy) become a couple
//   motherMinAge/MaxAge: a woman can have a child between these ages
//   pregnancyChancePerDay: the chance, each day, that a couple who live
//                       together (and have food to spare) expect a child
//   pregnancyDays:      days until the child is born (30 = 3 seasons)
//   cradleAge:          younger children have no bed of their own: they
//                       sleep in a parent's bed (and don't miss a bed)
const FAMILY = {
  coupleMinAge: 16,
  coupleMaxGap: 15,
  coupleChancePerDay: 0.05,   // about once in 20 days (half a year)
  motherMinAge: 16,
  motherMaxAge: 45,
  pregnancyChancePerDay: 0.04,   // about once in 25 days
  pregnancyDays: 30,
  cradleAge: 6,
  smallestBody: 0.55,         // a newborn's size (1 = grown up), see bodyScale
};

// Turn a year number into text: 1200 -> "1200 AD", -500 -> "500 BC".
function formatYear(year) {
  return year < 0 ? (-year) + ' BC' : year + ' AD';
}

// The year after this one. There was no year 0: 1 BC was followed by 1 AD.
function nextYear(year) {
  return year === -1 ? 1 : year + 1;
}

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree
const HARVEST_TIME = 2000;    // ms it takes to pick a berry bush (2 seconds)
const CLEAR_BUSH_TIME = 3000; // ms it takes to dig up a berry bush for good (Actions: Clear bushes)
const BERRIES_PER_BUSH = 5;   // food you get from each bush in a normal year
const GOOD_HARVEST_BERRIES = 8;   // ...in a good harvest year
// (In a bad year it depends on the place: see badBerries in EVENTS.harvest.)

// Building. Walls are planned as blueprints; idle villagers build them.
const WALL_COST = 5;          // wood one wall needs
const BUILD_TIME = 3000;      // ms it takes to build one wall (3 seconds)
// Taking a wall down (after marking it in build mode with a right-click).
const DECONSTRUCT_TIME = 2000;  // ms it takes to take one wall down (2 seconds)
const WALL_REFUND = 3;          // wood you get back (about half of WALL_COST)
// Doors: villagers can walk through them. A door can be planned on open
// ground, or on a finished wall (the wall's wood counts toward the door).
const DOOR_COST = 8;            // wood one door needs
const DOOR_REFUND = 4;          // wood you get back when a door is taken down
// How much damage walls and doors take before raiders break them.
const WALL_HEALTH = 120;
const DOOR_HEALTH = 80;
// How well they keep a room warm: °C warmer than outdoors (see COLD).
// (Later, stone walls can keep more warmth in than wood.)
const WALL_INSULATION = 12;
const DOOR_INSULATION = 8;
// Beds: one tile each, built on open ground. Villagers can walk over them.
// (They don't sleep in them yet: sleep comes later.)
const BED_COST = 10;            // wood one bed needs
const BED_REFUND = 5;           // wood you get back when a bed is taken down
// Rooms (see rooms.js): an area closed in all round by walls and doors.
const ROOM = {
  maxSize: 60,           // bigger than this many tiles = a walled yard, still outdoors
  floorColor: 0xc8a06a,  // the light wooden floor drawn inside a room...
  floorAlpha: 0.35,      // ...this see-through (0 = invisible, 1 = solid)
};
// Research tables: one tile each. An idle villager researches next to one
// (see research.js and TECHS). More tables, more researchers at once.
const RESEARCH_TABLE_COST = 15;    // wood one research table needs
const RESEARCH_TABLE_REFUND = 7;   // wood you get back when it's taken down
const RESEARCH = {
  sessionTime: 5000,     // ms one research session lasts (at normal speed)
  pointsPerSession: 1,   // research points one session adds to the project
};

// Planting. A chopped tree sometimes drops a seed; planted (Actions: Plant
// tree), it becomes a sapling that grows into a tree. Growing stops in winter.
const SEED_DROP_CHANCE = 0.3;   // 30% of chopped trees drop a seed
const PLANT_TIME = 1500;        // ms it takes to plant a seed
// What can be planted. Each entry: the item that is planted (a key of ITEMS),
// the sapling tile it starts as, the tile it becomes, and how long it takes to grow (ms, random between min and max).
// (Later, farm crops can be added here as new entries.)
const PLANTS = {
  tree: { seed: 'treeSeeds', sapling: 'sapling', becomes: 'tree', growMin: 120000, growMax: 240000 },
};

// ----- FARMING ----- (see farming.js)
// Fields: drag an area in the Farm panel (F) and pick a crop. Idle villagers
// plow it, sow it with seed from the stockpile, and reap it when it's ripe.
const PLOW_TIME = 2000;   // ms to plow one field tile
const SOW_TIME = 1500;    // ms to sow one tile (uses one seed)
const REAP_TIME = 2000;   // ms to reap one ripe tile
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
const SPROUT_ART = gridShapes([6, 15, 24], [7, 15, 23], [{ shape: 'rect', x: 0, y: 0, w: 2, h: 4, color: 0x8fd16a }]);
// Grain: rows of stalks, ripe with ears of grain on top.
function grainArt(stalk, ear) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([5, 12, 19, 26], [4, 18], [{ shape: 'rect', x: 0, y: 0, w: 2, h: 11, color: 0x5fa843 }]),
    ripe: gridShapes([5, 12, 19, 26], [6, 20], [
      { shape: 'rect', x: 0, y: 0, w: 2, h: 10, color: stalk },
      { shape: 'circle', x: 1, y: -1, r: 2.5, color: ear },
    ]),
  };
}
// Leafy heads (cabbage): four round heads, small and green, then big.
function headArt(color, outline) {
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([9, 23], [9, 23], [{ shape: 'circle', x: 0, y: 0, r: 4, color: 0x5fa843 }]),
    ripe: gridShapes([9, 23], [9, 23], [{ shape: 'circle', x: 0, y: 0, r: 6.5, color: color, outline: outline }]),
  };
}
// Roots (onions, turnips): green tops, ripe with the root showing.
function rootArt(color, outline) {
  const leaves = [
    { shape: 'line', x1: 0, y1: 0, x2: -2, y2: -6, color: 0x5fa843, width: 2 },
    { shape: 'line', x1: 0, y1: 0, x2: 2, y2: -6, color: 0x5fa843, width: 2 },
  ];
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([8, 24], [12, 27], leaves),
    ripe: gridShapes([8, 24], [12, 27], [...leaves, { shape: 'circle', x: 0, y: 1, r: 4, color: color, outline: outline }]),
  };
}
// Pods (peas, beans): green vines, ripe with pods hanging on them.
function podArt(pod) {
  const vine = { shape: 'rect', x: 0, y: 0, w: 2, h: 12, color: 0x4e8f36 };
  return {
    sprout: SPROUT_ART,
    growing: gridShapes([6, 15, 24], [3, 17], [vine]),
    ripe: gridShapes([6, 15, 24], [3, 17], [vine,
      { shape: 'rect', x: 2, y: 3, w: 3, h: 6, color: pod },
      { shape: 'rect', x: -3, y: 6, w: 3, h: 5, color: pod }]),
  };
}

// Every crop that can be grown in a field. A new crop is one more entry
// (and its item in ITEMS). Plain data only. The first one is picked when the
// Farm panel opens. These are the crops of France around 1345 (the three-
// field system: winter grain, a spring crop, and a field left to rest).
//   name:       shown in the Farm panel and hover text
//   seed:       the item sown (one per tile), fetched from the stockpile
//   item:       the item the harvest gives
//   sowSeasons: when it can be sown (names from SEASONS)
//   growDays:   days of growing from sowing to ripe (nothing grows in winter)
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
  barley: { name: 'Barley', seed: 'barley', item: 'barley', sowSeasons: ['Spring'], growDays: 12, soil: -20, yield: 5,
    art: grainArt(0xb8902e, 0xe6c35c) },
  // Oats stand a wet, cold year better than the other grains.
  oats:   { name: 'Oats', seed: 'oats', item: 'oats', sowSeasons: ['Spring'], growDays: 14, soil: -15, yield: 6, badYear: 0.8,
    art: grainArt(0xbfae6a, 0xe8dca0) },
  // The winter grains: sown in autumn, they wait under the snow and are ripe
  // in early summer.
  wheat:  { name: 'Wheat', seed: 'wheat', item: 'wheat', sowSeasons: ['Autumn'], growDays: 20, winterHardy: true, soil: -25, yield: 6,
    art: grainArt(0xc08a2e, 0xd9a441) },
  // Rye gives less than wheat, but grows on poor soil and in bad years.
  rye:    { name: 'Rye', seed: 'rye', item: 'rye', sowSeasons: ['Autumn'], growDays: 18, winterHardy: true, soil: -20, yield: 5, badYear: 0.8,
    art: grainArt(0x8a7a50, 0x9c8a5e) },
  // Peas and beans: spring crops (later: they make the soil better, see crop rotation).
  peas:   { name: 'Peas', seed: 'peas', item: 'peas', sowSeasons: ['Spring'], growDays: 12, soil: 20, yield: 4,
    art: podArt(0x8bc34a) },
  beans:  { name: 'Beans', seed: 'beans', item: 'beans', sowSeasons: ['Spring'], growDays: 15, soil: 20, yield: 5,
    art: podArt(0x6b8e23) },
  // The garden: cabbages and onions in the warm months; turnips are sown in
  // summer and can stay in the ground through the winter.
  cabbage: { name: 'Cabbage', seed: 'cabbage', item: 'cabbage', sowSeasons: ['Spring', 'Summer'], growDays: 15, soil: -20, yield: 6,
    art: headArt(0x9ccc65, 0x5a8a2e) },
  onions:  { name: 'Onions', seed: 'onions', item: 'onions', sowSeasons: ['Spring'], growDays: 18, soil: -15, yield: 5,
    art: rootArt(0xc9955b, 0x7a5230) },
  turnips: { name: 'Turnips', seed: 'turnips', item: 'turnips', sowSeasons: ['Spring', 'Summer'], growDays: 10, winterHardy: true, soil: -10, yield: 6, badYear: 0.75,
    art: rootArt(0xf0e6f0, 0x8e5a9e) },
};
const DEFAULT_CROP = Object.keys(CROPS)[0];
// A field can also be left fallow (the Farm panel's "Fallow"): nothing is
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
// What a new game starts with in the stockpile: seed for the first year.
const STARTING_STOCK = {
  barley: 15, oats: 10, wheat: 15, rye: 10, peas: 10, beans: 10, cabbage: 5, onions: 5, turnips: 5,
};

// The stockpile: a square storage area in the middle of the map.
const STOCKPILE_SIZE = 4;     // 4 x 4 tiles
const STACK_SIZE = 10;        // how many items fit on one stockpile tile

// After a bush is harvested, its berries grow back after a random wait
// somewhere between these two times.
const REGROW_MIN_TIME = 30000;  // ms: 30 seconds
const REGROW_MAX_TIME = 90000;  // ms: 90 seconds

// Food goes from 100 (full) to 0 (starving). This is how long that takes.
const HUNGER_DRAIN_TIME = 180000;  // ms: 180000 = 3 minutes

const HUNGRY_AT = 30;         // below this food level, villagers go and eat
const EAT_TIME = 2000;        // ms it takes to eat a meal at the stockpile
const FOOD_PER_MEAL = 5;      // stored food one meal uses up

// Night and sleep (see sleep.js). A day starts at dawn; night is its last part.
const NIGHT = {
  start: 0.7,        // night falls at this part of the day (0 = dawn, 1 = the next dawn)
  fade: 0.05,        // dusk and dawn: how long the light takes to change (part of a day)
  darkness: 0.5,     // how dark the night gets (0 = not at all, 1 = black)
  color: 0x0b1033,   // the night's colour (a dark blue)
};
// Rest goes from 100 (wide awake) to 0 (exhausted).
const SLEEP = {
  awakeTime: 72000,       // ms awake for rest to go from 100 to 0 (1.2 days)
  bedTime: 15000,         // ms asleep in their own bed to go from 0 to 100
  groundTime: 36000,      // ...on the ground (no bed, or it can't be reached): slower
  tiredAt: 25,            // below this, they go to sleep even in the daytime
  exhaustedSlowdown: 1.5, // at 0 rest, they walk and work this many times slower
};

// Cold and warmth (see warmth.js). Warmth goes from 100 (warm) to 0 (freezing).
// Outdoors it's as warm as the place's temperature for the season (colder at
// night); inside a room, warmer by how well its walls keep the warmth in
// (the "insulation" of its walls and doors in TILES, on average).
const COLD = {
  comfortable: 10,       // °C: at or above this, villagers warm up; below, they get cold
  nightDrop: 5,          // °C colder at night
  freezeTime: 60000,     // ms to go from 100 warmth to 0 when it's 10 °C below comfortable
                         // (twice as cold = twice as fast)
  warmUpTime: 20000,     // ms to warm up from 0 to 100 somewhere comfortable
  seekAt: 40,            // below this warmth (and cold where they are), they go somewhere warm
  healthLossTime: 180000, // ms at 0 warmth to lose all health (dying of the cold)
  coldColor: 0x9fd3ff,   // light blue outline on a cold villager
};

// Mood (see mood.js): 0 (miserable) to 100 (very happy). It drifts toward
// MOOD.base plus the values of every cause in MOOD_CAUSES that fits.
const MOOD = {
  base: 50,             // mood with nothing good or bad going on
  changeTime: 20000,    // ms for mood to drift all the way from 0 to 100
  checkTime: 1000,      // ms between working out the causes again
  happyAt: 70,          // at or above: happy (works faster)
  unhappyAt: 30,        // below: unhappy (works slower)
  happyWork: 0.85,      // happy: jobs take this long (0.85 = 15% faster)
  unhappyWork: 1.25,    // unhappy: jobs take this long (25% slower)
};
// Everything that makes a villager happier or sadder. Each entry:
//   text:  shown in the info window ({name} = who it's about, for memories)
//   value: how much it adds to (or takes off) mood
//   check: a method in mood.js that says whether it fits right now, or
//   lasts:  (a memory) ms it lasts after it happened (see addMemory)
// A new cause is one more entry (and its check method).
const MOOD_CAUSES = {
  ownRoom:       { text: 'A room of their own',          value: 6,   check: 'moodOwnRoom' },
  sharedRoom:    { text: 'Shares a room',                value: 2,   check: 'moodSharedRoom' },
  withPartner:   { text: 'Lives with their partner',     value: 4,   check: 'moodWithPartner' },
  apartFromPartner: { text: 'Lives apart from their partner', value: -4, check: 'moodApartFromPartner' },
  spacious:      { text: 'Spacious home',                value: 4,   check: 'moodSpacious' },
  cramped:       { text: 'Cramped home',                 value: -4,  check: 'moodCramped' },
  bedOutdoors:   { text: 'Bed outdoors, with no room',   value: -2,  check: 'moodBedOutdoors' },
  noBed:         { text: 'No bed of their own',          value: -5,  check: 'moodNoBed' },
  hungry:        { text: 'Hungry',                       value: -6,  check: 'moodHungry' },
  starving:      { text: 'Starving',                     value: -15, check: 'moodStarving' },
  tired:         { text: 'Tired',                        value: -5,  check: 'moodTired' },
  exhausted:     { text: 'Exhausted',                    value: -10, check: 'moodExhausted' },
  cold:          { text: 'Cold',                         value: -6,  check: 'moodCold' },
  freezing:      { text: 'Freezing',                     value: -12, check: 'moodFreezing' },
  sick:          { text: 'Sick',                         value: -8,  check: 'moodSick' },
  hurt:          { text: 'Hurt',                         value: -5,  check: 'moodHurt' },
  sleptInBed:    { text: 'Slept in their own bed',       value: 4,   lasts: DAY_LENGTH },
  sleptOnGround: { text: 'Slept on the ground',          value: -6,  lasts: DAY_LENGTH },
  mourning:      { text: 'Mourning {name}',              value: -10, lasts: 3 * DAY_LENGTH },
  newCouple:     { text: 'Together with {name}',         value: 8,   lasts: 5 * DAY_LENGTH },
  lostPartner:   { text: 'Lost {name}, their partner',   value: -20, lasts: 10 * DAY_LENGTH },
  newChild:      { text: '{name} was born',              value: 10,  lasts: 5 * DAY_LENGTH },
  feast:         { text: 'Celebrated {name}',            value: 8,   lasts: 2 * DAY_LENGTH },
  heldBackTithe: { text: 'Held back the tithe: afraid for their soul', value: -5, lasts: 5 * DAY_LENGTH },
};
const MOOD_SPACIOUS = 16;   // tiles per person in their home room for "spacious"...
const MOOD_CRAMPED = 6;     // ...and fewer than this for "cramped"

// A villager whose food reaches 0 is starving. They walk and work this many
// times slower (2 = half speed). Eating makes them normal again.
const STARVING_SLOWDOWN = 2;

// Health goes from 100 (healthy) to 0 (dead). It only drops when something
// hurts the villager. Right now that's starving; later, things like a plague.
const HEALTH_LOSS_TIME = 120000;     // ms of starving to lose all health (2 minutes)
const HEALTH_RECOVER_TIME = 240000;  // ms to heal from 0 back to full (4 minutes)
// Wounds (see wound() in villagers.js): a villager hurt in a fight may start
// bleeding, which drains health until it clots by itself or someone tends it.
const WOUND = {
  bleedChance: 0.5,       // chance a hit that lands makes a villager bleed
  minDamage: 5,           // ...only hits at least this hard
  bleedLossTime: 90000,   // ms of bleeding to lose all health (1.5 minutes)
  clotTime: 45000,        // ms until an untended wound stops bleeding by itself
  tendTime: 3000,         // ms for a villager to tend a wound
  tendHeal: 10,           // health a tended villager gets back at once
  bandagedRecoverTime: 120000,  // ms to heal 0 to full while bandaged (HEALTH_RECOVER_TIME otherwise)
  bleedColor: 0x9b1b30,   // outline of a bleeding villager
};
const HEALTH_COLOR = 0xe84393;      // pink, so the health bar doesn't look like the food bar

// The four ways a villager can step: right, left, down, up.
// dx/dy mean "how much x and y change".
const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
  { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

// The kinds of job a villager can do next to a tile.
//   tile:     what must be on the tile for the job (a tree, a bush)
//   also:     (optional) another tile the job works on too
//   duration: how long the job takes, in ms
//   going / doing: what the villager panel says while walking there / working
const JOBS = {
  tend:    { patient: true, duration: WOUND.tendTime, going: 'Going to tend wounds', doing: 'Tending wounds' },
  chop:    { tile: 'tree', duration: CHOP_TIME,    going: 'Going to chop',    doing: 'Chopping' },
  harvest: { tile: 'bush', duration: HARVEST_TIME, going: 'Going to harvest', doing: 'Harvesting' },
  uproot:  { tile: 'bush', also: 'emptyBush', duration: CLEAR_BUSH_TIME, going: 'Going to clear', doing: 'Clearing bush' },
  build:   { tile: 'blueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstruct: { tile: 'wallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildDoor:   { tile: 'doorBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  convertDoor: { tile: 'wallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructDoor: { tile: 'doorRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  plant:   { tile: 'grass', plant: 'tree', duration: PLANT_TIME, going: 'Going to plant', doing: 'Planting' },
  buildBed:    { tile: 'bedBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructBed: { tile: 'bedRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildResearchTable: { tile: 'researchTablePlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructResearchTable: { tile: 'researchTableRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  // One research session at a table (research: true): adds points to the project.
  research: { tile: 'researchTable', research: true, duration: RESEARCH.sessionTime, going: 'Going to research', doing: 'Researching' },
  // Farming (see farming.js). check: a colony method that says whether the
  // job can still be done there; done: the colony method that finishes it.
  plow: { tile: 'grass', check: 'canPlow', done: 'finishPlow', duration: PLOW_TIME, going: 'Going to plow', doing: 'Plowing' },
  sow:  { tile: 'field', check: 'canSow', done: 'finishSow', duration: SOW_TIME, going: 'Going to sow', doing: 'Sowing' },
  reap: { tile: 'field', check: 'canReap', done: 'finishReap', duration: REAP_TIME, going: 'Going to reap', doing: 'Reaping' },
};

// ----- TILES -----
// Every kind of tile on the map, in one table. Adding a tile or a building
// is adding an entry here. Plain data only, so it can come from a mod file.
//   name:      the hover text. {ground} = grass or sand (the place), {cost} =
//              the wood a plan needs. winterName: the hover text in winter.
//   letter:    the one letter it is saved as (each tile needs its own)
//   walkable:  can a villager stand on it?
//   art:       its picture, a list of shapes drawn from the tile's top-left
//              corner (see drawShapes). like: use another tile's picture.
//              overlay: more shapes drawn on top.
//   plan:      (a plan, "blueprint") the job that builds it, the wood a
//              builder fetches, and the tile it becomes. (A door planned on a
//              wall only costs the difference: the wall is already there.)
//   takeDown:  (a tile marked to be taken down) the job, and the wood back
//   cancelTo:  what a plan turns back into if you take the plan back
//   build:     (a finished building) it shows up in the Build menu: its
//              label, the plan tile that is placed on open ground, and
//              onTile: other tiles it can be planned on, and the plan that
//              goes there (a door can go on a wall). Keys 1, 2, 3... pick them
//              in the order they are in this table. tech: the tech (a key of
//              TECHS) the village must know to build it; left out = always.
//   removeAs:  the tile it becomes when you mark it to be taken down
//   restoreTo: what a marked tile turns back into if you unmark it
//   health:    (walls, doors) how much damage enemies must do to break it, and
//   breaksTo:  the tile it becomes when broken (see damageTile in combat.js)
//   villageOnly: only the village's own people can walk through it (a door is
//              closed to raiders: they have to break it)
//   encloses:  (walls, doors) it closes in a room (see rooms.js)
//   insulation: (walls, doors) °C warmer a room is than outdoors, if all its
//              walls were this (a room uses the average of its walls and doors)
const TS = TILE_SIZE;
// Picture of a plan: a see-through light blue square with an edge.
const PLAN_BOX = { shape: 'rect', x: 2, y: 2, w: TS - 4, h: TS - 4, color: 0x5dade2, alpha: 0.35, outline: 0x85c1e9 };
// Marked to be taken down: a red X and a red edge on top.
const REMOVE_MARK = [
  { shape: 'line', x1: 6, y1: 6, x2: TS - 6, y2: TS - 6, color: 0xe74c3c, width: 3 },
  { shape: 'line', x1: TS - 6, y1: 6, x2: 6, y2: TS - 6, color: 0xe74c3c, width: 3 },
  { shape: 'rect', x: 1, y: 1, w: TS - 2, h: TS - 2, outline: 0xe74c3c, width: 2 },
];
const TILES = {
  grass: { name: '{ground}', letter: 'g', walkable: true },
  // Trees: a brown trunk with a round top (its green depends on the place).
  tree: {
    name: 'Tree', letter: 't', walkable: false,
    art: [
      { shape: 'rect', x: 13, y: 16, w: 6, h: 12, color: 0x6b4226 },
      { shape: 'circle', x: 16, y: 14, r: 11, color: 'leaf' },
    ],
  },
  // Berry bushes: a low, round green bush with red berries.
  bush: {
    name: 'Berry bush', letter: 'b', walkable: false,
    art: [
      { shape: 'circle', x: 16, y: 18, r: 9, color: 0x3d8b3d },
      { shape: 'circle', x: 12, y: 16, r: 2, color: 0xc0392b },
      { shape: 'circle', x: 19, y: 14, r: 2, color: 0xc0392b },
      { shape: 'circle', x: 17, y: 21, r: 2, color: 0xc0392b },
    ],
  },
  // A harvested bush: the same bush, but no berries (yet).
  emptyBush: {
    name: 'Berry bush (regrowing)', winterName: 'Berry bush (waiting for spring)',
    letter: 'e', walkable: false,
    art: [{ shape: 'circle', x: 16, y: 18, r: 9, color: 0x3d8b3d }],
  },
  // A young tree: a thin brown stem with two small green leaves.
  sapling: {
    name: 'Sapling (growing into a tree)', winterName: 'Sapling (waiting for spring)',
    letter: 's', walkable: true,
    art: [
      { shape: 'rect', x: 15, y: 14, w: 2, h: 9, color: 0x6b4423 },
      { shape: 'circle', x: 13, y: 13, r: 3, color: 0x27ae60 },
      { shape: 'circle', x: 19, y: 12, r: 3, color: 0x27ae60 },
    ],
  },
  // A plowed field: brown soil with darker furrows (crops are drawn on top,
  // see CROPS and farming.js).
  field: {
    name: 'Plowed field', letter: 'f', walkable: true,
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x7a5230 },
      { shape: 'line', x1: 0, y1: 4,  x2: TS, y2: 4,  color: 0x5e3d22, width: 2 },
      { shape: 'line', x1: 0, y1: 12, x2: TS, y2: 12, color: 0x5e3d22, width: 2 },
      { shape: 'line', x1: 0, y1: 20, x2: TS, y2: 20, color: 0x5e3d22, width: 2 },
      { shape: 'line', x1: 0, y1: 28, x2: TS, y2: 28, color: 0x5e3d22, width: 2 },
    ],
  },

  // Walls: brown planks, with dark lines between them.
  blueprint: {
    name: 'Wall blueprint (needs {cost} wood)', letter: 'p', walkable: true,
    art: [PLAN_BOX], cancelTo: 'grass',
    plan: { job: 'build', cost: WALL_COST, becomes: 'wall' },
  },
  wall: {
    name: 'Wooden wall', letter: 'w', walkable: false, removeAs: 'wallRemove',
    health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    build: { label: 'Wall', plan: 'blueprint' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x8b5a2b },
      { shape: 'line', x1: 0, y1: 8,  x2: TS, y2: 8,  color: 0x5a3a1a },
      { shape: 'line', x1: 0, y1: 16, x2: TS, y2: 16, color: 0x5a3a1a },
      { shape: 'line', x1: 0, y1: 24, x2: TS, y2: 24, color: 0x5a3a1a },
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, outline: 0x5a3a1a },
    ],
  },
  wallRemove: {
    name: 'Wooden wall (marked to take down)', letter: 'r', walkable: false,
    like: 'wall', overlay: REMOVE_MARK, restoreTo: 'wall', health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    takeDown: { job: 'deconstruct', refund: WALL_REFUND },
  },

  // Doors: a dark frame around light planks, and a knob.
  doorBlueprint: {
    name: 'Door plan (needs {cost} wood)', letter: 'o', walkable: true, cancelTo: 'grass',
    art: [
      PLAN_BOX,
      { shape: 'rect', x: 8, y: 6, w: TS - 16, h: TS - 8, outline: 0x85c1e9 },
    ],
    plan: { job: 'buildDoor', cost: DOOR_COST, becomes: 'door' },
  },
  // A wall that will become a door: a light blue door shape on it.
  wallDoorPlan: {
    name: 'Wall, to become a door (needs {cost} more wood)', letter: 'v', walkable: false,
    like: 'wall', cancelTo: 'wall', health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    overlay: [
      { shape: 'rect', x: 8, y: 4, w: TS - 16, h: TS - 4, color: 0x5dade2, alpha: 0.45, outline: 0x85c1e9, width: 2 },
    ],
    plan: { job: 'convertDoor', cost: DOOR_COST - WALL_COST, becomes: 'door' },
  },
  door: {
    name: 'Wooden door', letter: 'd', walkable: true, removeAs: 'doorRemove',
    health: DOOR_HEALTH, breaksTo: 'grass', villageOnly: true, encloses: true, insulation: DOOR_INSULATION,
    build: { label: 'Door', plan: 'doorBlueprint', onTile: { wall: 'wallDoorPlan' }, tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x5a3a1a },
      { shape: 'rect', x: 5, y: 3, w: TS - 10, h: TS - 3, color: 0xb07a45 },
      { shape: 'line', x1: 12, y1: 3, x2: 12, y2: TS, color: 0x7a5230 },
      { shape: 'line', x1: 20, y1: 3, x2: 20, y2: TS, color: 0x7a5230 },
      { shape: 'circle', x: TS - 9, y: TS / 2 + 2, r: 1.8, color: 0xf1c40f },
    ],
  },
  doorRemove: {
    name: 'Wooden door (marked to take down)', letter: 'x', walkable: true,
    like: 'door', overlay: REMOVE_MARK, restoreTo: 'door',
    health: DOOR_HEALTH, breaksTo: 'grass', villageOnly: true, encloses: true, insulation: DOOR_INSULATION,
    takeDown: { job: 'deconstructDoor', refund: DOOR_REFUND },
  },

  // Beds: a wooden frame, a red blanket and a white pillow.
  bedBlueprint: {
    name: 'Bed plan (needs {cost} wood)', letter: 'l', walkable: true, cancelTo: 'grass',
    art: [
      PLAN_BOX,
      { shape: 'rect', x: 6, y: 4,  w: TS - 12, h: 8,     outline: 0x85c1e9 },
      { shape: 'rect', x: 5, y: 13, w: TS - 10, h: TS - 17, outline: 0x85c1e9 },
    ],
    plan: { job: 'buildBed', cost: BED_COST, becomes: 'bed' },
  },
  bed: {
    name: 'Wooden bed', letter: 'k', walkable: true, removeAs: 'bedRemove',
    build: { label: 'Bed', plan: 'bedBlueprint', tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 3, y: 2,  w: TS - 6,  h: TS - 4,  color: 0x6b4423 },
      { shape: 'rect', x: 5, y: 13, w: TS - 10, h: TS - 17, color: 0xc0392b },
      { shape: 'rect', x: 6, y: 4,  w: TS - 12, h: 8,      color: 0xf5f5f5 },
    ],
  },
  bedRemove: {
    name: 'Wooden bed (marked to take down)', letter: 'm', walkable: true,
    like: 'bed', overlay: REMOVE_MARK, restoreTo: 'bed',
    takeDown: { job: 'deconstructBed', refund: BED_REFUND },
  },

  // Research tables: a wooden desk with an open book and a candle. Villagers
  // stand next to it to research (it can't be walked over).
  researchTablePlan: {
    name: 'Research table plan (needs {cost} wood)', letter: 'u', walkable: true, cancelTo: 'grass',
    art: [
      PLAN_BOX,
      { shape: 'rect', x: 4, y: 7, w: TS - 8, h: 18, outline: 0x85c1e9 },
    ],
    plan: { job: 'buildResearchTable', cost: RESEARCH_TABLE_COST, becomes: 'researchTable' },
  },
  researchTable: {
    name: 'Research table', letter: 'q', walkable: false, removeAs: 'researchTableRemove',
    build: { label: 'Research table', plan: 'researchTablePlan' },
    art: [
      { shape: 'rect', x: 5, y: 24, w: 3, h: 5, color: 0x4a2f15 },          // legs
      { shape: 'rect', x: TS - 8, y: 24, w: 3, h: 5, color: 0x4a2f15 },
      { shape: 'rect', x: 3, y: 7, w: TS - 6, h: 18, color: 0x8b5a2b, outline: 0x5a3a1a },   // the top
      { shape: 'rect', x: 7, y: 10, w: 8, h: 11, color: 0xf5eedc, outline: 0x7a6a50 },       // the open book
      { shape: 'rect', x: 15, y: 10, w: 8, h: 11, color: 0xf5eedc, outline: 0x7a6a50 },
      { shape: 'line', x1: 9, y1: 13, x2: 13, y2: 13, color: 0x999999 },                     // lines of writing
      { shape: 'line', x1: 9, y1: 16, x2: 13, y2: 16, color: 0x999999 },
      { shape: 'line', x1: 17, y1: 13, x2: 21, y2: 13, color: 0x999999 },
      { shape: 'circle', x: 26, y: 12, r: 2, color: 0xf1c40f },                              // the candle
    ],
  },
  researchTableRemove: {
    name: 'Research table (marked to take down)', letter: 'n', walkable: false,
    like: 'researchTable', overlay: REMOVE_MARK, restoreTo: 'researchTable',
    takeDown: { job: 'deconstructResearchTable', refund: RESEARCH_TABLE_REFUND },
  },
};

// The kinds of plan villagers build, and of thing marked to be taken down, by
// tile type: gathered from TILES (see "plan" and "takeDown" there). BUILDABLE
// is what the Build menu offers, in order (see "build" there).
const BUILD_PLANS = {};
const TAKE_DOWN = {};
const BUILDABLE = [];
for (const [kind, tile] of Object.entries(TILES)) {
  if (tile.build) {
    BUILDABLE.push(kind);
  }
  if (tile.plan) {
    BUILD_PLANS[kind] = tile.plan;
  }
  if (tile.takeDown) {
    TAKE_DOWN[kind] = tile.takeDown;
  }
}

// ----- ACTIONS -----
// What you can mark with a dragged box in the Actions panel (G). Idle
// villagers then do the marked ones by themselves. One entry per action:
// adding an action is adding an entry here. Plain data only.
//   label:     the button's name. showStock: an item whose stock the button
//              shows, like "Plant tree (3 seeds)"
//   color:     the color of the box and of the outline on marked tiles
//   tech:      the tech (a key of TECHS) the village must know to use it;
//              left out = always
//   tiles:     which tiles it can mark, and for each one:
//                job:  the villager job (in JOBS) done there. No job: the mark
//                      just waits (a picked bush waits for its berries).
//                      A job that plants (JOBS "plant") uses up a seed, which
//                      the villager fetches from the stockpile first.
//                hover: what hovering a marked tile says
//                outsideStockpile: the stockpile can't be marked
//   summary:   how the count of marks is written in the panel. Each part
//              counts the marks on "tiles" (all of them if not given), with
//              "one" or "many" as the word.
const ACTIONS = {
  chop: {
    label: 'Chop trees', color: 0xf1c40f,
    tiles: {
      tree: { job: 'chop', hover: 'marked to chop' },
    },
    summary: [{ one: 'tree', many: 'trees' }],
  },
  harvest: {
    label: 'Harvest berries', color: 0xe84393,
    tiles: {
      bush:      { job: 'harvest', hover: 'marked to harvest' },
      emptyBush: { hover: 'marked to harvest' },
    },
    summary: [{ one: 'bush', many: 'bushes' }],
  },
  clear: {
    label: 'Clear bushes', color: 0xe67e22,
    tiles: {
      bush:      { job: 'uproot', hover: 'marked to clear' },
      emptyBush: { job: 'uproot', hover: 'marked to clear' },
    },
    summary: [{ one: 'to clear', many: 'to clear' }],
  },
  plant: {
    label: 'Plant tree', showStock: 'treeSeeds', color: 0x2ecc71, tech: 'forestry',
    tiles: {
      grass: { job: 'plant', hover: 'marked to plant a tree', outsideStockpile: true },
    },
    summary: [{ one: 'to plant', many: 'to plant' }],
  },
};
const DEFAULT_ACTION = Object.keys(ACTIONS)[0];   // picked when the game starts

// ----- WORK -----
// The jobs an idle villager looks for on their own, in order of importance:
// the first one that finds something to do wins. Each entry: a name (for
// showing in the game later) and "find", the name of the colony method that
// looks for that work and returns true if the villager took it on. Adding a
// kind of work is adding an entry here, and the method (see villagers.js).
const WORK = [
  { name: 'Tend',      find: 'findTendWork' },         // someone is bleeding
  { name: 'Build',     find: 'findBuildWork' },        // a plan is waiting and there's wood
  { name: 'Take down', find: 'findDeconstructWork' },   // something is marked to be taken down
  { name: 'Farm',      find: 'findFarmWork' },         // a field to reap, sow or plow (see farming.js)
  { name: 'Gather',    find: 'findGatherWork' },        // a tree or bush is marked
  { name: 'Plant',     find: 'findPlantWork' },         // ground is marked for planting and there's a seed
  { name: 'Research',  find: 'findResearchWork' },      // a project is picked and a research table is free
];

// The color of a food bar: green when fed, yellow when hungry (below
// HUNGRY_AT, so yellow always means "going to eat if there's food"),
// red when nearly starving. Used by the bar on the map AND the panel.
function foodColor(food) {
  if (food >= HUNGRY_AT) {
    return 0x2ecc71;   // green
  } else if (food >= 10) {
    return 0xf1c40f;   // yellow: hungry
  } else {
    return 0xe74c3c;   // red: nearly starving
  }
}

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
  // Grains (see CROPS): a sheaf each, in its own colours. Dry grain keeps.
  barley: { name: 'Barley', unit: 'barley', stack: STACK_SIZE, from: 'start', food: true,
    icon: sheafIcon(0xb8902e, 0xe6c35c), dot: cropDot(0xe6c35c) },
  oats:   { name: 'Oats', unit: 'oats', stack: STACK_SIZE, from: 'start', food: true,
    icon: sheafIcon(0xbfae6a, 0xe8dca0), dot: cropDot(0xe8dca0) },
  wheat:  { name: 'Wheat', unit: 'wheat', stack: STACK_SIZE, from: 'start', food: true,
    icon: sheafIcon(0xc08a2e, 0xd9a441), dot: cropDot(0xd9a441) },
  rye:    { name: 'Rye', unit: 'rye', stack: STACK_SIZE, from: 'start', food: true,
    icon: sheafIcon(0x8a7a50, 0x9c8a5e), dot: cropDot(0x9c8a5e) },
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
const ITEM_ORDER = ['berries', 'barley', 'oats', 'wheat', 'rye', 'peas', 'beans', 'cabbage', 'onions', 'turnips', 'wood', 'treeSeeds'];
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

// Newcomers: on the first day of spring, summer and autumn, a traveler asks
// to join if the stockpile holds at least this much food per villager.
const NEWCOMER_FOOD_PER_VILLAGER = 10;
const MAX_VILLAGERS = 12;   // the village never grows bigger than this (newcomers and births)
// Each newcomer gets a color nobody else has: purple, orange, teal, pink,
// white, brown.
const NEWCOMER_COLORS = [0x9b59b6, 0xe67e22, 0x1abc9c, 0xff7eb6, 0xecf0f1, 0x8d6e63];

// ----- COMBAT -----
// The sides a fighter can be on (see combat.js). The village's own side comes
// later (step 3: drafted villagers). A new kind of enemy is one more entry.
//   name:   what one of them is called ("Raider")
//   color:  the color of their body
//   weapon: what they fight with (a key of WEAPONS)
//   killer: how a death they cause is told: "Ada has died of {killer}."
const SIDES = {
  raiders: { name: 'Raider', color: 0x8e2b2b, weapon: 'club', killer: 'wounds from a raider' },
};

// Weapons. Every fighter has one (villagers fight with fists for now). Spears,
// bows and armour will be more entries later.
//   damage:   health taken off by one hit that lands: [lowest, highest]
//   hitChance: how often a swing lands (0.6 = 60% of the time)
//   range:    how close (in tiles) they must be to hit; 1 = right next to them
//   cooldown: ms between two swings (at normal speed)
const WEAPONS = {
  fists: { name: 'Fists', damage: [4, 8],  hitChance: 0.7, range: 1, cooldown: 1200 },
  club:  { name: 'Club',  damage: [5, 10], hitChance: 0.6, range: 1, cooldown: 1500 },
};

// Other combat numbers.
const COMBAT = {
  stepTime: 350,        // ms for a fighter to walk one tile (villagers on an order: ORDER_STEP_TIME)
  thinkTime: 600,       // ms to wait before looking again, when there's no enemy or no way to one
  defaultWeapon: 'fists',  // for anyone with no weapon of their own
  engageRange: 8,       // tiles: a drafted villager goes after enemies this close by themselves
  fleeRange: 5,         // tiles: villagers who aren't drafted run from enemies this close
};
const DEV_RAIDER_GROUP = 3;   // how many raiders the dev tools spawn at once

// The raid event (see startRaid in calendar.js). Raiders come for the
// stockpile, steal what they can carry, and run back off the map.
const RAID = {
  baseSize: 2,          // raiders in a raid on a poor village...
  wealthPerRaider: 50,  // ...plus one for every 50 things in the stockpile
  maxSize: 8,           // never more than this
  carry: 10,            // how much one raider can carry away
  engageRange: 3,       // tiles: raiders fight villagers this close, and ignore the rest
  fleeHealth: 30,       // a raider hurt down to this health gives up and runs
};

// ----- DISEASES -----
// Every sickness a villager can catch (see sickness.js). Adding a disease is
// adding an entry here. Plain data only.
//   name:         shown in the info window and hover text
//   cause:        for the death message: "Ada has died of the plague."
//   days:         how long it lasts, in game days: [shortest, longest]
//   damagePerDay: health lost per day while sick, rolled once for each
//                 villager: [lowest, highest]
//   spreadRange:  tiles: healthy villagers this close can catch it
//   spreadChance: the chance, at each check, that one sick villager passes it
//                 to one healthy villager in range
//   immuneAfter:  true = someone who got better never catches it again
//   color:        the outline of a sick villager
const DISEASES = {
  // The plague. About half of those who catch it die (3 to 6 days at 10 to
  // 30 health a day, with no healing while sick).
  plague: {
    name: 'The plague', cause: 'the plague',
    days: [3, 6], damagePerDay: [10, 30],
    spreadRange: 2, spreadChance: 0.12,
    immuneAfter: true,
    color: 0x9aa84a,
  },
  // The bloody flux (dysentery): common everywhere, and worst where soldiers
  // and refugees pass. Milder than the plague: most get better (2 to 5 days
  // at 3 to 12 health a day), but you can catch it again.
  flux: {
    name: 'The bloody flux', cause: 'the bloody flux',
    days: [2, 5], damagePerDay: [3, 12],
    spreadRange: 1, spreadChance: 0.08,
    immuneAfter: false,
    color: 0x9c6b3c,
  },
  // St Anthony's fire (ergotism): poisoning from mouldy rye. It doesn't spread
  // (spreadChance 0). Slow and painful; the weak may die.
  ergotism: {
    name: 'Saint Anthony\'s fire', cause: 'Saint Anthony\'s fire',
    days: [3, 7], damagePerDay: [3, 9],
    spreadRange: 0, spreadChance: 0,
    immuneAfter: false,
    color: 0xc0392b,
  },
};
// How often (ms of game time) sick villagers may pass their disease on.
const SICKNESS_CHECK_TIME = 10000;

// ----- VILLAGER INFO -----
// The sections of the villager info window (select a villager, press I).
// Each entry: a title, and "lines", the name of the UI method that returns
// the section's text lines for a villager (see villager-info.js). A new
// system (age, knowledge, family...) adds a section here.
const VILLAGER_INFO = [
  { title: 'About',    lines: 'infoAbout' },
  { title: 'Doing',    lines: 'infoStatus' },
  { title: 'Needs',    lines: 'infoNeeds' },
  { title: 'Health',   lines: 'infoHealth' },
  { title: 'Carrying', lines: 'infoCarrying' },
  { title: 'Home',     lines: 'infoHome' },
  { title: 'Mood',     lines: 'infoMood' },
];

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
//   places:     only in these places (keys of PLACES); left out = everywhere.
//               Techs of other places don't show at all.
//   knownFrom:  a village founded in or after this year already knows it
//   later:      what it will do once that part of the game exists
// What a tech unlocks is written on the thing itself: "tech" on a building's
// "build" in TILES, or on an entry of ACTIONS.
const TECHS = {
  carpentry: {
    name: 'Carpentry', col: 0, row: 0, cost: 20, knownFrom: -3000,
    text: 'Sawing and joining planks into things that open, shut and hold weight.',
  },
  smithing: {
    name: 'Smithing', col: 1, row: 0, cost: 20, knownFrom: -1000,
    text: 'Working iron at the forge.', later: 'iron tools',
  },
  writing: {
    name: 'Writing', col: 2, row: 0, cost: 20, knownFrom: -3000,
    text: 'Keeping words and numbers on parchment.', later: 'scrolls that keep knowledge safe',
  },
  forestry: {
    name: 'Woodland care', col: 3, row: 0, cost: 15, knownFrom: -3000,
    text: 'Gathering seeds and planting new trees where old ones were felled.',
  },
  masonry: {
    name: 'Masonry', col: 0, row: 1, cost: 30, needs: ['carpentry'],
    text: 'Cutting stone and laying it with mortar.', later: 'stone walls',
  },
  plateArmour: {
    name: 'Plate armour', col: 1, row: 1, cost: 30, needs: ['smithing'], fromYear: 1330,
    text: 'Plates of iron shaped to the body, over mail.', later: 'armour for fighters',
  },
  printing: {
    name: 'Printing press', col: 2, row: 1, cost: 60, needs: ['writing'], fromYear: 1450,
    text: 'Movable type: many copies of a book, quickly and cheaply.', later: 'books',
  },
  quarantine: {
    name: 'Quarantine', col: 3, row: 1, cost: 30, needs: ['writing'], fromYear: 1377,
    text: 'Keeping travellers and the sick apart for forty days, as Ragusa first did in 1377.',
    later: 'sickness that spreads less',
  },
  handCannon: {
    name: 'Hand cannon', col: 1, row: 2, cost: 40, needs: ['plateArmour'], fromYear: 1380,
    text: 'A small iron gun on a pole, fired with a burning match.', later: 'a new weapon',
  },
};

// ----- EFFECTS -----
// Things that hold for a while after an event, like a war close by (see
// addEffect in calendar.js). An event starts one with "effect" and
// "effectDays" (usually in its byPlace, so only some regions get it).
// Shown top-left while they last. Saved. Plain data only.
//   name:    shown top-left, with the days left
//   text:    added to the banner of the event that starts it
//   chance:  times the chancePerDay of these events (keys of EVENTS) while it
//            lasts. An event made more likely can also happen in the first
//            year (it ignores notFirstYear).
//   endNote: a note when it ends
//   harvest: { good, bad }: times the chance of a good / bad harvest (see
//            rollHarvest); such an effect ends when the harvest comes
//   cold:    °C colder outdoors while it lasts (see outdoorTemperature)
const EFFECTS = {
  wetYear: {
    name: 'A wet year', harvest: { good: 0.5, bad: 2 },
    text: 'A bad harvest is now twice as likely this summer, and a good one half as likely. ' +
      'Food stored now may be needed.',
  },
  hardWinter: {
    name: 'A hard winter', cold: 8,
    text: 'This winter will be 8 °C colder than usual. Warm rooms and wood will matter.',
    endNote: 'The hard winter is over.',
  },
  warNearby: {
    name: 'War nearby', chance: { raid: 2, flux: 2 },
    text: 'While the fighting is close, raids are twice as likely, even in the first year, and sickness travels with the soldiers.',
    endNote: 'The war has moved away from the village.',
  },
  armyNearby: {
    name: 'An army nearby', chance: { raid: 4, flux: 3 },
    text: 'While the army is near, its foragers make raids four times as likely, and the flux follows armies.',
    endNote: 'The army has moved on.',
  },
  defiedTheKing: {
    name: 'Defied the king\'s men', chance: { raid: 2 },
    endNote: 'The king\'s men seem to have forgotten the village.',
  },
};

// ----- EVENTS -----
// Everything that can happen to the village on a given day, in one table
// (see checkEvents in calendar.js). Adding an event is adding an entry here,
// plus the colony method that starts it. Plain data only. Every condition is
// optional; all the ones given must fit for the event to happen that day:
//   run:          the colony method that starts it (it gets the event's key)
//   places:       only in these places (keys of PLACES); left out = everywhere
//   fromYear / toYear: only in these years (for an event tied to a time)
//   seasons, day: only on these days, every year: seasons: ['Summer'], day: 1
//   date:         a one-off on the timeline: { year: 1348, season: 'Summer', day: 1 }
//                 (a byPlace entry can give its own date: the event comes to
//                 each region at a different time)
//   notFirstYear: never in the year the village was founded
//   chancePerDay: a random chance on each day that fits (times the place's
//                 chance in byPlace, if it has one)
//   once:         never again after it has happened (remembered in the save)
//   after:        only once this other event has happened (it must be a
//                 "once" event, as only those are remembered): a chain of news
//   effects:      only while one of these EFFECTS is going on
//   notDuring:    never while one of these EFFECTS is going on
//   harvest:      only when this year's harvest is this ('good', 'normal', 'bad')
//   inStock:      only when the stockpile has some of this item
//   byPlace:      the event's own numbers and texts for each place; the run
//                 method reads them with eventPlace(key)
// A news event (run: 'showNews', see calendar.js) only needs:
//   title, text:  the banner (a byPlace entry can give its own)
//   memory:       optional, a key of MOOD_CAUSES every villager gets...
//   about:        ...with this as its {name}
//   effect:       optional, a key of EFFECTS that starts (or lasts longer)...
//   effectDays:   ...for this many days
const EVENTS = {
  // Feast days of the church year, the same days every year. Each gives every
  // villager a happy memory for a couple of days. (Easter moves from year to
  // year in real life; here it's always early spring.)
  easter: {
    run: 'showNews', places: FRANCE, seasons: ['Spring'], day: 4,
    memory: 'feast', about: 'Easter',
    title: 'Easter',
    text: 'The bells ring out for Easter. Lent is over: after forty days without meat, eggs or butter, ' +
      'the village goes to Mass in its best clothes and breaks its fast together.',
  },
  saintJohn: {
    run: 'showNews', places: FRANCE, seasons: ['Summer'], day: 3,
    memory: 'feast', about: 'Saint John\'s Eve',
    title: 'Saint John\'s Eve',
    text: 'Midsummer. The young people have gathered wood all day for the fires of Saint John. ' +
      'Tonight the village dances around the flames, and leaps over the embers for luck.',
  },
  martinmas: {
    run: 'showNews', places: FRANCE, seasons: ['Autumn'], day: 8,
    memory: 'feast', about: 'Martinmas',
    title: 'Martinmas',
    text: 'The Feast of Saint Martin. The autumn work is done and the new wine is tasted. ' +
      'Before the long winter, the village eats well one last time.',
  },
  christmas: {
    run: 'showNews', places: FRANCE, seasons: ['Winter'], day: 3,
    memory: 'feast', about: 'Christmas',
    title: 'Christmas',
    text: 'The village walks through the cold to the midnight Mass. ' +
      'The twelve days of Christmas begin: little work, and what food can be spared is shared.',
  },
  // The harvest, at the start of each summer: a good, normal or bad year.
  //   goodChance / badChance: how likely a good / bad year is (the rest is normal)
  //   badBerries: berries per bush in a bad year
  //   goodCrop / badCrop: field crops give this many times their yield (see CROPS)
  //   good / normal / bad: the message shown for each kind of year
  harvest: {
    run: 'rollHarvest', seasons: ['Summer'], day: 1,
    byPlace: forPlaces(FRANCE, {
      goodChance: 0.25, badChance: 0.25, badBerries: 2, goodCrop: 1.5, badCrop: 0.5,
      good: 'A mild spring and good rain. The bushes are heavy with berries and the grain stands tall.',
      normal: 'An ordinary year. The bushes and fields give what they usually give.',
      bad: 'A cold, wet summer. Most of the berries rot on the bushes, and the grain lies flat in the mud.',
    }),
  },
  // A traveler may ask to join, on the first day of each season but winter
  // (only if the village has food to spare, see checkNewcomer).
  newcomer: {
    run: 'checkNewcomer', seasons: ['Spring', 'Summer', 'Autumn'], day: 1,
  },
  // Raiders (see RAID and startRaid). Any day but in winter, after the first year.
  //   chance: times chancePerDay (2 = twice as often)
  //   size:   times the number of raiders
  //   who:    who the raiders are, for the banner
  raid: {
    run: 'checkRaid', seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true,
    chancePerDay: 0.04,
    byPlace: {
      ...forPlaces(FRANCE, { chance: 1.1, size: 1, who: 'Bandits and routiers' }),
      perigord: { chance: 1.1, size: 1, who: 'Soldiers and bandits from the Gascon march' },
      brittany: { chance: 1.1, size: 1, who: 'Men-at-arms of the Breton war' },
    },
  },

  // Refugees: while the war is close, people whose villages were burned ask
  // to join, even when there's no food to spare (see offerRefugee). They
  // arrive hungry. Any season. {name}, {age}, {She}, {she}, {him}, {his}:
  // see offerNewcomer.
  //   food: how fed they arrive (HUNGRY_AT is 30)
  refugees: {
    run: 'offerRefugee', places: FRANCE, effects: ['warNearby', 'armyNearby'],
    chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    text: '{name} has come down the road with a bundle and nothing else. Soldiers burned {his} village ' +
      'and drove off the animals, and {his} family is scattered or dead. {She} is {age} years old.\n\n' +
      'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
    byPlace: {
      perigord: {
        text: '{name} has fled up the Dordogne with nothing but a bundle. Anglo-Gascon soldiers burned {his} ' +
          'village near Bergerac and drove off the cattle. {She} is {age} years old.\n\n' +
          'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
      },
      brittany: {
        text: '{name} has fled the fighting between the Montfort and Blois parties. Men of one side or the other ' +
          '(who can tell?) took everything {his} family had. {She} is {age} years old.\n\n' +
          'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
      },
      normandy: {
        text: '{name} has fled from the Cotentin, where the English army burned every village in its path. ' +
          '{She} is {age} years old, and has walked for days.\n\n' +
          'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
      },
      ileDeFrance: {
        text: '{name} has fled from the villages along the Seine that the English burned on their way to Paris. ' +
          '{She} is {age} years old.\n\n' +
          'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
      },
    },
  },

  // Bad weather, a warning a season ahead (random, any year). A wet spring
  // makes a bad harvest likelier (it ends when the harvest comes, see
  // rollHarvest); a hard winter is colder (from the end of autumn to spring).
  wetSpring: {
    run: 'showNews', places: FRANCE, seasons: ['Spring'], chancePerDay: 0.02, notDuring: ['wetYear'],
    title: 'Rain, and more rain',
    text: 'It has rained for weeks. The fields are mud, the young grain is yellow and thin, ' +
      'and the old people shake their heads and remember the hungry years of their childhood.',
    effect: 'wetYear', effectDays: 20,
  },
  hardWinterComing: {
    run: 'showNews', places: FRANCE, seasons: ['Autumn'], day: 9, chancePerDay: 0.2,
    title: 'A hard winter coming',
    text: 'The geese flew south early, the first frost came weeks before Martinmas, and the wind ' +
      'from the north has an edge to it. Everyone says the winter will be a hard one.',
    effect: 'hardWinter', effectDays: 12,
  },

  // Dues: someone takes a share of the stockpile (demandDues in calendar.js).
  //   take:       { group: share }: group 'crops' (field crops), 'food' (any
  //               food) or an item; share 0.1 = a tenth of what's stored
  //   pay, refuse: the two buttons
  //   refuseText: added to the banner: what refusing will cost
  //   refuseMemory: a MOOD_CAUSES memory everyone gets on refusing
  //   refuseEffect, refuseEffectDays: an EFFECTS entry that starts on refusing
//   refuseRaid: on refusing, a raid starts: { who, size } (see startRaid)
  //   nothing:    the text when there's nothing to take
  // The tithe: a tenth of the crops for the church, every year at Michaelmas
  // (29 September).
  tithe: {
    run: 'demandDues', places: FRANCE, seasons: ['Autumn'], day: 2,
    take: { crops: 0.1 },
    title: 'The tithe',
    text: 'It is Michaelmas, and the priest\'s man has come with his cart for the tithe: ' +
      'one sheaf in ten of everything the fields gave, for the Church.',
    pay: 'Pay the tithe', refuse: 'Hold it back',
    refuseText: 'Holding it back keeps the grain, but your villagers will fear for their souls.',
    refuseMemory: 'heldBackTithe',
    nothing: 'But your barns are empty, and he goes away with nothing.',
  },
  // Requisition: the king's officers buy up or simply seize food and wood for
  // the army (the "prise"). Once in spring 1346, when the Duke of Normandy
  // gathered a great army against Aiguillon, and now and then in the war years.
  requisitionAiguillon: {
    run: 'demandDues', places: FRANCE, once: true,
    date: { year: 1346, season: 'Spring', day: 6 },
    take: { food: 0.2, wood: 0.2 },
    title: 'The king\'s purveyors',
    text: 'Royal sergeants have come with carts and a sealed letter. The Duke of Normandy is gathering ' +
      'a great army to win back Aiguillon from the English, and the army must eat.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'Refusing the king\'s men will make enemies: raids twice as likely for 20 days.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They search your stockpile, find nothing worth taking, and ride on.',
  },
  requisition: {
    run: 'demandDues', places: FRANCE, fromYear: 1345, toYear: 1347,
    seasons: ['Summer', 'Autumn'], chancePerDay: 0.01,
    take: { food: 0.15, wood: 0.15 },
    title: 'The king\'s purveyors',
    text: 'Royal sergeants have come with carts. The king\'s garrisons and armies must be fed, ' +
      'and they have a list of what each village owes.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'Refusing the king\'s men will make enemies: raids twice as likely for 20 days.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They search your stockpile, find nothing worth taking, and ride on.',
  },

  // Soldiers living off the land: while the war is close, a band of soldiers
  // wants food "for the protection" of the village (the pâtis of the
  // garrisons in Gascony and Brittany). Pay, or they take it by force.
  soldiers: {
    run: 'demandDues', places: FRANCE, effects: ['warNearby', 'armyNearby'],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.25 },
    title: 'Soldiers on the road',
    text: 'A band of soldiers has stopped at the edge of the village. Their captain wants food for his men, ' +
      '"for the protection of the village", he says. They are armed, and in no mood to be refused.',
    pay: 'Give them food', refuse: 'Refuse',
    refuseText: 'If you refuse, they will come and take it.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is bare. They curse the village and ride on.',
    byPlace: {
      perigord: {
        text: 'A band of Anglo-Gascon soldiers from a garrison nearby has stopped at the edge of the village. ' +
          'Their captain wants food for his men, "for the protection of the village", he says. ' +
          'They are armed, and in no mood to be refused.',
        refuseRaid: { who: 'The Anglo-Gascon soldiers', size: 1.5 },
      },
      brittany: {
        text: 'Men-at-arms from one of the castles of the Breton war have stopped at the edge of the village. ' +
          'Their captain wants food for his men, "for the protection of the village", he says. ' +
          'Which duke they fight for hardly matters: they are armed, and in no mood to be refused.',
        refuseRaid: { who: 'The men-at-arms', size: 1.5 },
      },
      normandy: {
        text: 'A band of English foragers has found the village. Their sergeant wants food for the king\'s army, ' +
          'and his archers are already looking at your stores.',
        refuseRaid: { who: 'The English foragers', size: 1.5 },
      },
      ileDeFrance: {
        text: 'A band of English foragers has found the village. Their sergeant wants food for the king\'s army, ' +
          'and his archers are already looking at your stores.',
        refuseRaid: { who: 'The English foragers', size: 1.5 },
      },
    },
  },

  // ----- THE HUNDRED YEARS' WAR, 1345-47 (news on the timeline) -----
  // Every region hears the big news; where the fighting is, it brings an
  // effect (see EFFECTS) for a while. Dates: a season is 10 days, so Summer
  // day 5 is about mid-July.
  // The Earl of Derby's campaign in Gascony: Bergerac (late August 1345)...
  newsBergerac: {
    run: 'showNews', places: FRANCE, once: true,
    date: { year: 1345, season: 'Summer', day: 9 },
    title: 'News from Gascony',
    text: 'Merchants bring troubling news from the southwest. An English army under the Earl of Derby ' +
      'has come to Gascony and taken the town of Bergerac, scattering the French who held it.\n\n' +
      'The war is far from here, but at market people talk of little else.',
    byPlace: {
      perigord: {
        text: 'People fleeing up the Dordogne valley bring dreadful news: an English army under the Earl of Derby ' +
          'has taken Bergerac, a few days\' walk from here. Anglo-Gascon soldiers are spreading over the country, ' +
          'taking castles and driving off cattle.',
        effect: 'warNearby', effectDays: 40,
      },
    },
  },
  // ...and Auberoche (21 October 1345), then La Réole.
  newsAuberoche: {
    run: 'showNews', places: FRANCE, once: true,
    date: { year: 1345, season: 'Autumn', day: 6 },
    title: 'Defeat at Auberoche',
    text: 'More bad news from the southwest. A great French army besieging the castle of Auberoche, in the Périgord, ' +
      'was surprised by the Earl of Derby\'s much smaller force and routed. Many lords were killed or taken for ransom.\n\n' +
      'The English are taking town after town along the Garonne.',
    byPlace: {
      perigord: {
        text: 'Not far from here, the great French army besieging Auberoche was surprised by the Earl of Derby\'s ' +
          'small force and routed. With the French army scattered, nobody stands between the village and the ' +
          'Anglo-Gascon garrisons, and the English are taking town after town along the Garonne.',
        effect: 'warNearby', effectDays: 40,
      },
    },
  },
  // The War of the Breton Succession (Brittany only): Montfort's party, with
  // English help, against Charles of Blois, the French king's nephew.
  warCadoret: {
    run: 'showNews', places: ['brittany'], once: true,
    date: { year: 1345, season: 'Summer', day: 2 },   // 17 June 1345
    title: 'War in Brittany',
    text: 'The war over who shall be Duke of Brittany flares up again. John of Montfort has escaped from the ' +
      'French king\'s prison and come back with an English army, and English soldiers under Thomas Dagworth ' +
      'have beaten Charles of Blois at Cadoret.\n\nArmed men of both sides ride through the country, living off the villages.',
    effect: 'warNearby', effectDays: 40,
  },
  warSaintPol: {
    run: 'showNews', places: ['brittany'], once: true,
    date: { year: 1346, season: 'Summer', day: 2 },   // 9 June 1346
    title: 'Battle at Saint-Pol-de-Léon',
    text: 'News from the west of Brittany: Charles of Blois trapped Thomas Dagworth\'s small English force ' +
      'at Saint-Pol-de-Léon with a large army, and was beaten again.\n\nJohn of Montfort died last autumn, ' +
      'but his party fights on with English help, in the name of his young son.',
    effect: 'warNearby', effectDays: 40,
  },
  warLaRocheDerrien: {
    run: 'showNews', places: ['brittany'], once: true,
    date: { year: 1347, season: 'Summer', day: 3 },   // 20 June 1347
    title: 'Charles of Blois taken',
    text: 'Charles of Blois besieged La Roche-Derrien with a great army, and Thomas Dagworth fell on his camp ' +
      'before dawn. Blois was wounded and taken prisoner; he will be sent to England.\n\n' +
      'The war is not over: his wife, Jeanne de Penthièvre, carries on the fight.',
    effect: 'warNearby', effectDays: 40,
  },
  // Edward III's campaign of 1346: he lands in the Cotentin (12 July)...
  englishLanding: {
    run: 'showNews', places: FRANCE, once: true,
    date: { year: 1346, season: 'Summer', day: 5 },
    title: 'The English land in Normandy',
    text: 'Alarming news from the north: King Edward of England has landed in the Cotentin, in Normandy, ' +
      'with a great army. His soldiers are marching through the country, burning as they go.',
    byPlace: {
      normandy: {
        text: 'King Edward of England has landed with a great army at Saint-Vaast-la-Hougue, in the Cotentin. ' +
          'His soldiers burn villages and drive off the cattle as they march, and people say they are making for Caen.\n\n' +
          'Get the harvest in and keep your people close.',
        effect: 'armyNearby', effectDays: 15,
      },
    },
  },
  // ...comes up the Seine almost to Paris (mid-August)...
  englishNearParis: {
    run: 'showNews', places: ['ileDeFrance'], once: true,
    date: { year: 1346, season: 'Summer', day: 9 },
    title: 'The English before Paris',
    text: 'King Edward\'s army has come up the Seine almost to Paris. His soldiers burned Saint-Germain-en-Laye ' +
      'and Saint-Cloud, and the smoke could be seen from the walls of the city. The country is full of foragers.',
    effect: 'armyNearby', effectDays: 10,
  },
  // ...and beats the French king at Crécy (26 August 1346).
  newsCrecy: {
    run: 'showNews', places: FRANCE, once: true,
    date: { year: 1346, season: 'Summer', day: 10 },
    title: 'Disaster at Crécy',
    text: 'Terrible news: King Philip\'s army has been destroyed by the English at Crécy, in Ponthieu. ' +
      'The English archers shot down the French knights in heaps, and the blind King of Bohemia and many ' +
      'great lords lie dead.\n\nKing Edward is marching north, towards Calais.',
  },
  // The pestilence comes closer, as news: a chain on the timeline. In 1347 it
  // reached Constantinople (summer) and Sicily (October), then the port of
  // Marseille in Provence (November 1347). Then the blackDeath event below.
  plagueRumours: {
    run: 'showNews', places: FRANCE, once: true,
    date: { year: 1347, season: 'Summer', day: 8 },
    title: 'A pestilence in the East',
    text: 'Merchants coming up from the south tell strange stories. A great sickness has broken out ' +
      'in the lands of the Tartars and at Constantinople, and they say whole towns lie empty.\n\n' +
      'It is very far away. Most people cross themselves and go back to work.',
  },
  plagueMarseille: {
    run: 'showNews', places: FRANCE, once: true, after: 'plagueRumours',
    date: { year: 1347, season: 'Autumn', day: 9 },
    title: 'The pestilence at Marseille',
    text: 'The news is worse now. Galleys from the East brought the sickness to Sicily, ' +
      'and now to the port of Marseille. People there fall ill with fever and black swellings, ' +
      'and most of them die within days.\n\nTravelers on the roads are looked at with fear.',
  },
  // The bloody flux: now and then in the warm months (about 1 year in 8),
  // more often with the war nearby (see EFFECTS). Any year.
  flux: {
    run: 'startOutbreak', places: FRANCE, seasons: ['Summer', 'Autumn'], chancePerDay: 0.006,
    disease: 'flux', firstSick: 1,
    title: 'The bloody flux',
    text: 'One of your people has the bloody flux: cramps, fever, and blood in the stool. ' +
      'It passes by dirty hands and fouled water to those who live close by.\n\n' +
      'The sick cannot work. Most get better in a few days, but the weak may not.',
  },
  // St Anthony's fire (ergotism): after a bad, wet harvest, a mould grows on
  // the rye, and eating it poisons people. Only in a bad harvest year, while
  // there's rye in the stockpile (3% a day, not in summer, when the new
  // harvest is still in the fields). It doesn't spread. Throwing out the rye
  // ends it, but the rye is food (and seed).
  //   throwAway, throwLabel, keepLabel: see startOutbreak
  ergotism: {
    run: 'startOutbreak', places: FRANCE, seasons: ['Autumn', 'Winter', 'Spring'],
    harvest: 'bad', inStock: 'rye', chancePerDay: 0.03,
    disease: 'ergotism', firstSick: 2,
    title: 'Saint Anthony\'s fire',
    text: 'Two of your people burn with a fire no one can see: their hands and feet tingle and burn, ' +
      'and one cries out at visions in the night. The priest calls it Saint Anthony\'s fire. ' +
      'The old women blame the black, swollen grains in this year\'s wet rye.\n\n' +
      'It does not pass from one person to another, but as long as the village eats that rye, more will fall ill.',
    throwAway: 'rye', throwLabel: 'Burn the rye', keepLabel: 'Keep the rye',
  },
  // The Black Death reaches France: from Marseille (November 1347) it spread
  // through Languedoc by January 1348, to Bordeaux in the summer, Paris by
  // August, and Normandy and Brittany in the autumn. A one-off on the
  // timeline: each region has its own date (a "date" in byPlace).
  // (Winter 1347 is December 1347 to February 1348: the year turns in spring.)
  // An outbreak (startOutbreak in sickness.js) also needs:
  //   disease:   a key of DISEASES
  //   firstSick: how many villagers catch it at the start
  //   title, text: the banner (a byPlace entry can give its own)
  blackDeath: {
    run: 'startOutbreak', places: FRANCE,
    date: { year: 1348, season: 'Summer', day: 1 }, once: true,
    disease: 'plague', firstSick: 1,
    title: 'The Black Death',
    text: 'For months, travelers have told of a great pestilence in the ports of the south. ' +
      'Now it has reached the village: one of your people has fallen sick with fever and dark swellings.\n\n' +
      'The sickness passes to those who stay close. The sick cannot work, and many will not recover.',
    byPlace: {
      languedoc: {
        date: { year: 1347, season: 'Winter', day: 5 },
        text: 'Only weeks after the news from Marseille, the pestilence has come along the roads of the south. ' +
          'Now it is in the village: one of your people has fallen sick with fever and dark swellings.\n\n' +
          'The sickness passes to those who stay close. The sick cannot work, and many will not recover.',
      },
      perigord: { date: { year: 1348, season: 'Summer', day: 3 } },
      ileDeFrance: { date: { year: 1348, season: 'Summer', day: 8 } },
      normandy: { date: { year: 1348, season: 'Autumn', day: 2 } },
      brittany: { date: { year: 1348, season: 'Autumn', day: 5 } },
    },
  },
};

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
// sex: 'f' or 'm'; age: in years when the village is founded (see AGE).
const VILLAGERS = [
  { name: 'Ada',  color: 0xe74c3c, sex: 'f', age: 24 }, // red
  { name: 'Bram', color: 0x3498db, sex: 'm', age: 27 }, // blue
  { name: 'Cora', color: 0xf1c40f, sex: 'f', age: 31 }, // yellow
];


