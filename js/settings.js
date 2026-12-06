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

const CAMERA_SPEED = 500;  // how fast the camera moves, in pixels per second
const MIN_ZOOM = 0.5;      // most zoomed out (see more of the map)
const MAX_ZOOM = 2;        // most zoomed in (see things bigger)

// The places you can found your village in, chosen on the start screen.
// Each place has its own land:
//   groundName:   what the open ground is called (shown by hover info)
//   groundColors: two shades, in a checkerboard so you can see the tiles
//   leafColor:    the color of tree tops
//   treeChance / bushChance: how much of the land is trees / berry bushes
//                            (0.12 = 12% of tiles)
//   harvest: the harvest event at the start of each summer.
//     goodChance / badChance: how likely a good / bad year is (the rest is normal)
//     badBerries: berries per bush in a bad year
//     good / normal / bad: the message shown for each kind of year
//   names: names for newcomers who join the village
const PLACES = {
  england: {
    name: 'England', description: 'Green fields and woods',
    groundName: 'Grass', groundColors: [0x5fa84f, 0x58a048], leafColor: 0x2e6b2e,
    treeChance: 0.12, bushChance: 0.04,
    names: ['Edda', 'Hugh', 'Maud', 'Wat', 'Agnes', 'Osric', 'Alys', 'Godwin'],   // for newcomers
    harvest: {
      goodChance: 0.25, badChance: 0.25, badBerries: 2,
      good: 'A warm spring and gentle rain. The bushes are heavy with berries.',
      normal: 'An ordinary year. The bushes give what they usually give.',
      bad: 'A cold, wet summer. Most of the berries rot on the bushes.',
    },
  },
  egypt: {
    name: 'Egypt', description: 'Desert by the Nile: few trees, little food',
    groundName: 'Sand', groundColors: [0xd9c27a, 0xd2ba70], leafColor: 0x4f7f2a,
    treeChance: 0.03, bushChance: 0.02,
    names: ['Ahmose', 'Nefret', 'Kha', 'Meryt', 'Tiy', 'Senu', 'Ipi', 'Henut'],
    harvest: {
      goodChance: 0.30, badChance: 0.10, badBerries: 1,
      good: 'The Nile flooded just right. The land is rich this year.',
      normal: 'The Nile flood was ordinary. An ordinary harvest.',
      bad: 'The Nile flood failed! Almost nothing grows along the river.',
    },
  },
  japan: {
    name: 'Japan', description: 'Thick forests: lots of wood, hard to get around',
    groundName: 'Grass', groundColors: [0x4f9a4a, 0x48923f], leafColor: 0x1f5a2e,
    treeChance: 0.20, bushChance: 0.04,
    names: ['Haru', 'Kiku', 'Taro', 'Yuki', 'Sora', 'Hana', 'Ren', 'Aiko'],
    harvest: {
      goodChance: 0.20, badChance: 0.30, badBerries: 2,
      good: 'Calm weather all spring. The forest bushes are full.',
      normal: 'An ordinary year in the mountains.',
      bad: 'A typhoon swept through the valley. Most of the berries are lost.',
    },
  },
};

// The eras you can choose. startYear is the year the village is founded,
// where the calendar starts. Years BC are written as negative numbers
// (-500 means 500 BC), which makes counting forward easy. Later the
// historical events will use the era too.
const ERAS = {
  ancient:     { name: 'Ancient',      startYear: -500 },
  medieval:    { name: 'Medieval',     startYear: 1200 },
  earlyModern: { name: 'Early modern', startYear: 1600 },
};

// ----- CALENDAR -----
const DAY_LENGTH = 60000;    // ms: one game day lasts 1 minute (at 1× speed)
const DAYS_PER_SEASON = 10;   // so a season is 10 minutes, and a year 40
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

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
// (In a bad year it depends on the place: see badBerries in PLACES.)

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
// Beds: one tile each, built on open ground. Villagers can walk over them.
// (They don't sleep in them yet: sleep comes later.)
const BED_COST = 10;            // wood one bed needs
const BED_REFUND = 5;           // wood you get back when a bed is taken down

// Planting. A chopped tree sometimes drops a seed; planted (Actions: Plant
// tree), it becomes a sapling that grows into a tree. Growing stops in winter.
const SEED_DROP_CHANCE = 0.3;   // 30% of chopped trees drop a seed
const PLANT_TIME = 1500;        // ms it takes to plant a seed
// What can be planted. Each entry: the sapling tile it starts as, the tile it
// becomes, and how long it takes to grow (ms, random between min and max).
// (Later, farm crops can be added here as new entries.)
const PLANTS = {
  tree: { sapling: 'sapling', becomes: 'tree', growMin: 120000, growMax: 240000 },
};

// The stockpile: a square storage area in the middle of the map.
const STOCKPILE_SIZE = 3;     // 3 x 3 tiles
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

// A villager whose food reaches 0 is starving. They walk and work this many
// times slower (2 = half speed). Eating makes them normal again.
const STARVING_SLOWDOWN = 2;

// Health goes from 100 (healthy) to 0 (dead). It only drops when something
// hurts the villager. Right now that's starving; later, things like a plague.
const HEALTH_LOSS_TIME = 120000;     // ms of starving to lose all health (2 minutes)
const HEALTH_RECOVER_TIME = 240000;  // ms to heal from 0 back to full (4 minutes)
const HEALTH_COLOR = 0xe84393;       // pink, so the health bar doesn't look like the food bar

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
  chop:    { tile: 'tree', duration: CHOP_TIME,    going: 'Going to chop',    doing: 'Chopping' },
  harvest: { tile: 'bush', duration: HARVEST_TIME, going: 'Going to harvest', doing: 'Harvesting' },
  uproot:  { tile: 'bush', also: 'emptyBush', duration: CLEAR_BUSH_TIME, going: 'Going to clear', doing: 'Clearing bush' },
  build:   { tile: 'blueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstruct: { tile: 'wallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildDoor:   { tile: 'doorBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  convertDoor: { tile: 'wallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructDoor: { tile: 'doorRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  plant:   { tile: 'grass', duration: PLANT_TIME, going: 'Going to plant', doing: 'Planting' },
  buildBed:    { tile: 'bedBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructBed: { tile: 'bedRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
};

// The kinds of plan (blueprint) villagers build, by tile type:
//   job:     which job in JOBS builds it
//   cost:    the wood a builder fetches for it
//   becomes: the tile it turns into when it's built
// A door planned on a wall only costs the difference: the wall is already there.
const BUILD_PLANS = {
  blueprint:     { job: 'build',       cost: WALL_COST,             becomes: 'wall' },
  doorBlueprint: { job: 'buildDoor',   cost: DOOR_COST,             becomes: 'door' },
  wallDoorPlan:  { job: 'convertDoor', cost: DOOR_COST - WALL_COST, becomes: 'door' },
  bedBlueprint:  { job: 'buildBed',    cost: BED_COST,              becomes: 'bed' },
};

// The kinds of thing marked to be taken down, by tile type: which job does
// it, and how much wood comes back.
const TAKE_DOWN = {
  wallRemove: { job: 'deconstruct',     refund: WALL_REFUND },
  doorRemove: { job: 'deconstructDoor', refund: DOOR_REFUND },
  bedRemove:  { job: 'deconstructBed',  refund: BED_REFUND },
};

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
//   counter: (optional) the row of its counter, top-left of the screen
//   icon:   its picture, a list of shapes (see drawShapes)
//   dot:    the marker over a villager carrying it (shape, size, color, and
//           where it sits next to the villager's middle)
const ITEMS = {
  food: {
    name: 'Food', unit: 'berries', stack: STACK_SIZE, from: 'start', counter: 1,
    // A little pile of berries: three red circles with dark outlines.
    icon: [
      { shape: 'circle', x: -4, y: 3,  r: 4, color: 0xc0392b, outline: 0x5a1a12 },
      { shape: 'circle', x: 4,  y: 3,  r: 4, color: 0xc0392b, outline: 0x5a1a12 },
      { shape: 'circle', x: 0,  y: -3, r: 4, color: 0xc0392b, outline: 0x5a1a12 },
    ],
    dot: { shape: 'circle', size: 4, color: 0xc0392b, dx: 8, dy: -8 },
  },
  wood: {
    name: 'Wood', unit: 'wood', stack: STACK_SIZE, from: 'end', counter: 0,
    // Two brown logs, one on top of the other, with lighter cut ends.
    icon: [
      { shape: 'rect',   x: -9, y: 1,    w: 16, h: 5, color: 0x8b5a2b },
      { shape: 'circle', x: 7,  y: 3.5,  r: 2.5,      color: 0xd9a066 },
      { shape: 'rect',   x: -9, y: -5,   w: 16, h: 5, color: 0x8b5a2b },
      { shape: 'circle', x: 7,  y: -2.5, r: 2.5,      color: 0xd9a066 },
    ],
    dot: { shape: 'rect', size: 7, color: 0x8b5a2b, dx: -8, dy: -8 },
  },
  seeds: {
    name: 'Seeds', unit: 'seeds', stack: STACK_SIZE, from: 'end',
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
const ITEM_ORDER = ['food', 'wood', 'seeds'];

// The name of an item's number in the registry (the shared notebook): the
// colony writes it, the screens listen to it.
function stockKey(item) {
  return 'stock_' + item;
}

// Draw a picture made of shapes, centered at (cx, cy), with the Graphics pen
// "g". Each shape is plain data: { shape: 'rect', x, y, w, h, color } or
// { shape: 'circle', x, y, r, color }, with x and y measured from the center,
// and an optional "outline" color. Item icons use this.
function drawShapes(g, shapes, cx, cy) {
  for (const s of shapes) {
    g.fillStyle(s.color);
    if (s.shape === 'rect') {
      g.fillRect(cx + s.x, cy + s.y, s.w, s.h);
    } else if (s.shape === 'circle') {
      g.fillCircle(cx + s.x, cy + s.y, s.r);
      if (s.outline !== undefined) {
        g.lineStyle(1, s.outline);
        g.strokeCircle(cx + s.x, cy + s.y, s.r);
      }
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
const MAX_VILLAGERS = 6;   // the village never grows bigger than this
// Each newcomer gets a color nobody else has: purple, orange, teal, pink,
// white, brown.
const NEWCOMER_COLORS = [0x9b59b6, 0xe67e22, 0x1abc9c, 0xff7eb6, 0xecf0f1, 0x8d6e63];

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
const VILLAGERS = [
  { name: 'Ada',  color: 0xe74c3c }, // red
  { name: 'Bram', color: 0x3498db }, // blue
  { name: 'Cora', color: 0xf1c40f }, // yellow
];


