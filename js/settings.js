// settings.js - part of Historia (see DESIGN.md for how the files fit together).
//  All the numbers you can change to experiment, the places and eras,
//  the kinds of job, the villagers, and small helper functions.
//  The big tables (crops, tiles, items, techs, events) are in js/data/.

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
// One place for now: France, with no sub-regions (see the decision log in
// DESIGN.md). Variety comes from eras and events.
// Each place has its own land:
//   groundName:   what the open ground is called (shown by hover info)
//   groundColors: two shades, in a checkerboard so you can see the tiles
//   leafColor:    the color of tree tops
//   treeChance / bushChance: how much of the land is trees / berry bushes
//                            (0.12 = 12% of tiles)
//   rockChance: how much of it is rocks (mined for stone)
//   temperature: how warm it is outdoors by day in each season, in °C
// (Names for newcomers and children are in ERAS.)
// name, description: shown on the start screen (and the name top-left).
// (Saves from before, with a region or 'france' as their place, load as France.)
const PLACES = {
  france: {
    name: 'France',
    description: 'A village in France',
    groundName: 'Grass', groundColors: [0x6aad4a, 0x62a542], leafColor: 0x336b2a,
    treeChance: 0.10, bushChance: 0.05, rockChance: 0.02,
    temperature: [12, 21, 12, 1],   // °C outdoors by day: spring, summer, autumn, winter (see COLD)
  },
};

// The eras, in the order of time. The one you pick at the start sets the
// year the village is founded; after that, the era follows the calendar
// (eraOfYear): a village founded in 1345 is in the Early Modern era by 1500.
// Years BC are negative numbers: -500 means 500 BC.
//   name, description: shown on the start screen (and the name top-left)
//   startYear: the year a new village of this era is founded
//   fromYear:  the year the era begins (in France); the first has none
//   raidSize:  times the number of raiders in a raid (see RAID)
//   raiders:   who raids the village, for the banner
//   names:     names for newcomers and children, women's and men's. (They
//              belong to the era because there's only one place, France. If
//              more places come back, names need both the place and the era.)
// The key 'medieval' must stay: saves remember their founding era by key.
const ERAS = {
  prehistory: {
    name: 'Prehistory', startYear: -2000, raidSize: 0.7,
    description: 'Farmers of the late Stone Age, before metal and writing reach Gaul',
    raiders: 'Raiders from another tribe',
    // No names are recorded from this time: these are made up.
    names: {
      female: ['Ama', 'Bela', 'Dana', 'Ena', 'Ila', 'Mara', 'Suna', 'Tala'],
      male: ['Aro', 'Bren', 'Doran', 'Ekko', 'Kar', 'Oru', 'Tal', 'Venn'],
    },
  },
  // From about 600 BC, when the Greeks founded Massalia and writing reached Gaul.
  classical: {
    name: 'Classical', startYear: 100, fromYear: -600, raidSize: 0.8,
    description: 'Roman Gaul, in the long peace of the Empire',
    raiders: 'Brigands',
    names: {
      female: ['Julia', 'Claudia', 'Secundina', 'Marcella', 'Lucilla', 'Prima', 'Severa', 'Vera'],
      male: ['Marcus', 'Lucius', 'Gaius', 'Sextus', 'Titus', 'Secundus', 'Togirix', 'Cintus'],
    },
  },
  // From 476, the fall of the Western Roman Empire.
  medieval: {
    name: 'Middle Ages', startYear: 1345, fromYear: 476, raidSize: 1,
    description: 'The kingdom of France, in the years of the war with England',
    raiders: 'Bandits and routiers',
    names: {
      female: ['Marie', 'Jeanne', 'Perrette', 'Aalis', 'Isabeau', 'Agnès', 'Guillemette', 'Alips'],
      male: ['Jehan', 'Pierre', 'Guillaume', 'Colin', 'Thomas', 'Robin', 'Martin', 'Gautier'],
    },
  },
  earlyModern: {
    name: 'Early Modern', startYear: 1600, fromYear: 1500, raidSize: 1,
    description: 'The France of Henri IV, at peace after the Wars of Religion',
    raiders: 'Deserters and brigands',
    names: {
      female: ['Marguerite', 'Catherine', 'Anne', 'Françoise', 'Madeleine', 'Louise', 'Marie', 'Jacqueline'],
      male: ['Jean', 'François', 'Nicolas', 'Antoine', 'Jacques', 'Louis', 'Étienne', 'Pierre'],
    },
  },
  // From 1789, the Revolution.
  modern: {
    name: 'Modern', startYear: 1850, fromYear: 1789, raidSize: 0.6,
    description: 'The French countryside as the railways arrive',
    raiders: 'Brigands',
    names: {
      female: ['Joséphine', 'Eugénie', 'Rosalie', 'Victorine', 'Céline', 'Augustine', 'Mathilde', 'Marie'],
      male: ['Joseph', 'Auguste', 'Victor', 'Eugène', 'Émile', 'Léon', 'Jules', 'Henri'],
    },
  },
};

// The era a year belongs to: the key of the last era that has begun by then.
function eraOfYear(year) {
  let found = Object.keys(ERAS)[0];
  for (const [key, era] of Object.entries(ERAS)) {
    if (era.fromYear === undefined || era.fromYear <= year) {
      found = key;
    }
  }
  return found;
}

// Where something belongs (an event, crop, tech or record): its "places" is
// { placeKey: severity }, for example { france: 1 }. The keys are the places
// it's in; the number is how strong it is there (1 = as written, 0.5 = half:
// for an event, half the chance, the sick, the dues, the raiders and the
// days of its effect). No "places" = everywhere, at 1. Returns 0 where it
// doesn't belong.
function placeSeverity(entry, place) {
  if (!entry.places) {
    return 1;
  }
  return entry.places[place] || 0;
}

// Is this year inside an era range ['medieval', 'earlyModern'] (from the
// first era to the last, both included)? No range = always.
function inEraRange(range, year) {
  if (!range) {
    return true;
  }
  const keys = Object.keys(ERAS);
  const now = keys.indexOf(eraOfYear(year));
  return now >= keys.indexOf(range[0]) && now <= keys.indexOf(range[1]);
}

// What a new game starts with, and what a save from a place or era that's
// no longer in the tables falls back to: the first place, and the Middle
// Ages (the era with the most history in the game so far).
const DEFAULT_PLACE = Object.keys(PLACES)[0];
const DEFAULT_ERA = 'medieval';

// ----- CALENDAR -----
const DAY_LENGTH = 60000;    // ms: one game day lasts 1 minute (at 1× speed)
const DAYS_PER_SEASON = 10;   // so a season is 10 minutes, and a year 40
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;   // 40

// ----- AUTOSAVE ----- (see save.js)
// The game saves itself every few days into its own slots, taking turns
// (the oldest is written over). The manual Save button has its own slot.
const AUTOSAVE = {
  slots: 3,       // how many autosaves are kept
  everyDays: 5,   // game days between autosaves (0 = off)
};
// How much the browser lets the game keep. Browsers allow about 5 MB
// (counted in letters of save text); past warnAt of that, a note warns.
const SAVE_STORAGE = {
  limit: 5 * 1024 * 1024,
  warnAt: 0.8,
};
// The chronicle (chronicle.js): every banner becomes an entry, except
// these titles. textLength: an entry keeps at most this many letters of
// the banner's first line. rows: entries shown at once in the panel.
const CHRONICLE = {
  skip: ['Autosave failed'],
  textLength: 140,
  rows: 16,
};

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
const WALL_INSULATION = 12;
const DOOR_INSULATION = 8;
// Stone walls (Masonry): built from stone (mined from rocks), slower to
// build, much harder to break, and warmer: a winter night of -4 °C is
// 14 °C in a stone room, comfortable without a fire (8 °C with wood).
const STONE_WALL_COST = 6;          // stone one stone wall needs
const STONE_WALL_REFUND = 3;        // stone you get back when it's taken down
const STONE_BUILD_TIME = 5000;      // ms it takes to build one (wood: BUILD_TIME)
const STONE_WALL_HEALTH = 300;
const STONE_WALL_INSULATION = 18;
// Rocks (see PLACES rockChance): mined for stone (Actions: Mine rocks).
const MINE_TIME = 4000;             // ms it takes to break up one rock
const STONE_PER_ROCK = 6;           // stone you get from it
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
// Mills and ovens: one tile each (see RECIPES in data/recipes.js and
// crafting.js). Villagers stand next to them to grind grain and bake bread.
const MILL_COST = 20;     // wood one mill needs
const MILL_REFUND = 10;   // wood you get back when it's taken down
const OVEN_COST = 15;     // wood one oven needs (for its frame and roof)
const OVEN_REFUND = 7;
// Hearths (see warmth.js): a fire on a ring of stones, built inside a room.
// While it has wood and the room would be cold without it, it burns and
// warms the room. Idle villagers bring it wood from the stockpile.
// Workbenches: one tile each. Villagers make spears at them (see RECIPES).
const WORKBENCH_COST = 15;
const WORKBENCH_REFUND = 7;
const HEARTH_COST = 5;    // wood one hearth needs (the rest is stones)
const HEARTH_REFUND = 2;
const HEARTH = {
  heat: 10,          // °C warmer its room is while it burns...
  fullSize: 20,      // ...in a room up to this many tiles; a bigger room gets less (heat × fullSize / size)
  maxWood: 6,        // wood a hearth holds
  refuelAt: 3,       // villagers bring wood when it has less than this
  burnTime: 20000,   // ms one wood lasts while it burns (a day is DAY_LENGTH)
  refuelTime: 1500,  // ms to put the wood on
};
const RESEARCH = {
  sessionTime: 5000,     // ms one research session lasts (at normal speed)
  pointsPerSession: 1,   // research points one session adds to the project
};
// Teaching (see research.js): an idle villager who knows a tech teaches it
// to one who doesn't, one lesson at a time, while fewer than "wanted"
// villagers know it.
const TEACH = {
  lessonTime: 5000,      // ms one lesson lasts (at normal speed)
  pointsPerLesson: 1,    // learning points one lesson gives
  share: 0.25,           // learning takes this share of the tech's research cost (Masonry 30: 8 lessons)
  wanted: 3,             // teach a tech while fewer than this many villagers know it
  minAge: 6,             // the youngest who can be taught (years)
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
  ateBread:      { text: 'Ate fresh bread',              value: 4,   lasts: DAY_LENGTH },
  feast:         { text: 'Celebrated {name}',            value: 8,   lasts: 2 * DAY_LENGTH },
  heldBackTithe: { text: 'Held back the tithe: afraid for their soul', value: -5, lasts: 5 * DAY_LENGTH },
  goodNews:      { text: 'Good news: {name}',            value: 4,   lasts: 2 * DAY_LENGTH },
  badNews:       { text: 'Worried by the news: {name}',  value: -3,  lasts: 2 * DAY_LENGTH },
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
  convertStoneDoor: { tile: 'stoneWallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructDoor: { tile: 'doorRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildStoneWall:       { tile: 'stoneWallPlan', duration: STONE_BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructStoneWall: { tile: 'stoneWallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  mine:    { tile: 'rock', done: 'finishMine', duration: MINE_TIME, going: 'Going to mine', doing: 'Mining' },
  plant:   { tile: 'grass', plant: 'tree', duration: PLANT_TIME, going: 'Going to plant', doing: 'Planting' },
  buildBed:    { tile: 'bedBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructBed: { tile: 'bedRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildResearchTable: { tile: 'researchTablePlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructResearchTable: { tile: 'researchTableRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildMill:       { tile: 'millPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructMill: { tile: 'millRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildOven:       { tile: 'ovenPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructOven: { tile: 'ovenRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildWorkbench:       { tile: 'workbenchPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructWorkbench: { tile: 'workbenchRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildHearth:      { tile: 'hearthPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructHearth: { tile: 'hearthRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  // Putting wood on a hearth (see warmth.js and crafting.js).
  refuel: { tile: 'hearth', done: 'finishRefuel', sameMap: true, duration: HEARTH.refuelTime,
            going: 'Going to tend the fire', doing: 'Putting wood on the fire' },
  // (Grinding and baking are added by data/recipes.js, one job per recipe.)
  // sameMap: the job doesn't change the map, so it isn't redrawn after it.
  // One research session at a table (research: true): adds points to the project.
  research: { tile: 'researchTable', research: true, duration: RESEARCH.sessionTime, going: 'Going to research', doing: 'Researching' },
  // One lesson (learner: true): aimed at another villager, like tend (see research.js).
  teach:   { learner: true, duration: TEACH.lessonTime, going: 'Going to teach', doing: 'Teaching' },
  // Written knowledge (see RECORDS and research.js). The job's own "duration"
  // (the medium's writeTime or readTime) is used instead of this one.
  write:   { tile: 'researchTable', done: 'finishWriting', sameMap: true, duration: 30000, going: 'Going to write', doing: 'Writing' },
  read:    { check: 'canRead', done: 'finishReading', sameMap: true, duration: 5000, going: 'Going to read', doing: 'Reading' },
  // Farming (see farming.js). check: a colony method that says whether the
  // job can still be done there; done: the colony method that finishes it.
  plow: { tile: 'grass', check: 'canPlow', done: 'finishPlow', duration: PLOW_TIME, going: 'Going to plow', doing: 'Plowing' },
  sow:  { tile: 'field', check: 'canSow', done: 'finishSow', duration: SOW_TIME, going: 'Going to sow', doing: 'Sowing' },
  reap: { tile: 'field', check: 'canReap', done: 'finishReap', duration: REAP_TIME, going: 'Going to reap', doing: 'Reaping' },
};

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
  mine: {
    label: 'Mine rocks', color: 0xbdc3c7,
    tiles: {
      rock: { job: 'mine', hover: 'marked to mine' },
    },
    summary: [{ one: 'rock', many: 'rocks' }],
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
  { name: 'Fires',     find: 'findRefuelWork' },        // a hearth is low on wood (see warmth.js)
  { name: 'Arm',       find: 'findArmWork' },           // no weapon, and one is in the stockpile (see combat.js)
  { name: 'Farm',      find: 'findFarmWork' },         // a field to reap, sow or plow (see farming.js)
  { name: 'Gather',    find: 'findGatherWork' },        // a tree or bush is marked
  { name: 'Plant',     find: 'findPlantWork' },         // ground is marked for planting and there's a seed
  { name: 'Craft',     find: 'findCraftWork' },         // grind or bake: below the stock target (see RECIPES)
  { name: 'Teach',     find: 'findTeachWork' },         // a tech fewer than TEACH.wanted know (see research.js)
  { name: 'Read',      find: 'findReadWork' },          // the same, but learning it from a book in the stockpile
  { name: 'Write',     find: 'findWriteWork' },         // a tech with fewer than RECORD_COPIES written copies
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

// Newcomers: on the first day of spring, summer and autumn, a traveler asks
// to join if the stockpile holds at least this much food per villager.
const NEWCOMER_FOOD_PER_VILLAGER = 10;
const MAX_VILLAGERS = 30;   // the village never grows bigger than this (newcomers and births)
const VILLAGER_LIST_ROWS = 12;   // rows shown at once in the villager list (right); more scroll
const VILLAGER_TABLE_ROWS = 18;  // the same for the Villagers table (bottom bar)
// Each newcomer gets a color nobody else has (the first free one in this
// list; enough for a full village): purple, orange, teal, pink, white,
// brown, then more.
const NEWCOMER_COLORS = [0x9b59b6, 0xe67e22, 0x1abc9c, 0xff7eb6, 0xecf0f1, 0x8d6e63,
  0xf4d03f, 0x5dade2, 0xa3e4d7, 0xc0392b, 0x7d3c98, 0x27ae60, 0xd35400, 0x85c1e9,
  0xf5b7b1, 0x2e4053, 0xb7950b, 0x48c9b0, 0xaf7ac5, 0x6e2c00, 0xd5dbdb, 0x1f618d,
  0xf8c471, 0x117864, 0xec7063, 0x95a5a6, 0x4a235a, 0xabebc6];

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

// Weapons. Every fighter has one. Villagers fight with fists until they take
// a weapon item from the stockpile (an item with "weapon", like the spear,
// see ITEMS and findArmWork in combat.js). Bows and armour can be more entries.
//   damage:   health taken off by one hit that lands: [lowest, highest]
//   hitChance: how often a swing lands (0.6 = 60% of the time)
//   range:    how close (in tiles) they must be to hit; 1 = right next to them
//   cooldown: ms between two swings (at normal speed)
const WEAPONS = {
  fists: { name: 'Fists', damage: [4, 8],  hitChance: 0.7, range: 1, cooldown: 1200 },
  club:  { name: 'Club',  damage: [5, 10], hitChance: 0.6, range: 1, cooldown: 1500 },
  // A wooden spear with a fire-hardened point: hits harder, and reaches
  // over one tile (so it also reaches over a wall).
  spear: { name: 'Spear', damage: [8, 14], hitChance: 0.65, range: 2, cooldown: 1400 },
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
  // Smallpox (la petite vérole): it spreads easily, and about one in five who
  // catch it die (4 to 7 days at 5 to 20 health a day). Those who live are
  // marked by its scars, and never catch it again.
  smallpox: {
    name: 'Smallpox', cause: 'smallpox',
    days: [4, 7], damagePerDay: [5, 20],
    spreadRange: 2, spreadChance: 0.1,
    immuneAfter: true,
    color: 0xd98c8c,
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
  { title: 'Knows',    lines: 'infoKnowledge' },
];

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
// sex: 'f' or 'm'; age: in years when the village is founded (see AGE).
const VILLAGERS = [
  { name: 'Ada',  color: 0xe74c3c, sex: 'f', age: 24 }, // red
  { name: 'Bram', color: 0x3498db, sex: 'm', age: 27 }, // blue
  { name: 'Cora', color: 0xf1c40f, sex: 'f', age: 31 }, // yellow
];

