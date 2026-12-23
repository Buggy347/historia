// data/tiles.js - part of Historia (see DESIGN.md for how the files fit together).
//  Every kind of tile on the map (TILES), and the build and take-down
//  lists made from it. See map.js.

// ----- TILES -----
// Every kind of tile on the map, in one table. Adding a tile or a building
// is adding an entry here. Plain data only, so it can come from a mod file.
//   name:      the hover text. {ground} = grass or sand (the place), {cost} =
//              the wood a plan needs. winterName: the hover text in winter.
//   letter:    the one letter it is saved as (each tile needs its own). Any one
//              character will do once the letters and digits run out: a sign
//              like '#' or an accented letter like 'é' (see TILE_LETTERS in save.js)
//   walkable:  can a villager stand on it?
//   openGround: it counts as open ground: a building, field or zone can go on
//              it, and it's gone then (see isOpenGround in map.js)
//   art:       its picture, a list of shapes drawn from the tile's top-left
//              corner (see drawShapes). like: use another tile's picture.
//              overlay: more shapes drawn on top.
//   sprite:    (optional) a picture from the sprites/ folder, by file name
//              without ".png", drawn instead of art (see sprites.js). Grass's
//              sprite is the ground under every tile. Run pack-sprites.bat
//              after adding or changing a PNG. spriteTurns: (grass) each
//              tile's ground is turned and mirrored at random, so it doesn't
//              look repeated (only for pictures with no up or light direction).
//   plan:      (a plan, "blueprint") the job that builds it, the wood a
//              builder fetches, and the tile it becomes. (A door planned on a
//              wall only costs the difference: the wall is already there.)
//              item: what it's built from (a key of ITEMS; left out = wood).
//              giveBack: { item, amount } the builder gets back when done.
//              costIn: another cost in some places ({ africa: 10 }), from the
//              year costFrom has for that place, if any; usualCost: the cost
//              otherwise (updateBuildCosts in building.js sets cost to one of them)
//   takeDown:  (a tile marked to be taken down) the job, and the wood back
//              (item: what comes back instead of wood)
//   cancelTo:  what a plan turns back into if you take the plan back
//   build:     (a finished building) it shows up in the Build menu: its
//              label, the plan tile that is placed on open ground, and
//              onTile: other tiles it can be planned on, and the plan that
//              goes there (a door can go on a wall). group: its group in the
//              Build panel (a key of BUILD_GROUPS; left out = "Other"). Keys
//              1, 2, 3... pick them in menu order (buildMenuFor). tech: the tech
//              (a key of TECHS) the village must know to build it; left out =
//              always. about: one line for its Build button's tooltip.
//              places: where it's built (see placeSeverity; left out =
//              everywhere).
//              Some have another name and picture in some places: see
//              data/local-names.js.
//   removeAs:  the tile it becomes when you mark it to be taken down
//   restoreTo: what a marked tile turns back into if you unmark it
//   health:    (walls, doors) how much damage enemies must do to break it, and
//   breaksTo:  the tile it becomes when broken (see damageTile in combat.js)
//   villageOnly: only the village's own people can walk through it (a door is
//              closed to raiders: they have to break it)
//   encloses:  (walls, doors) it closes in a room (see rooms.js)
//   insulation: (walls, doors) °C warmer a room is than outdoors, if all its
//              walls were this (a room uses the average of its walls and doors)
//   joins:     tiles with the same "joins" melt into one shape: a dark edge is
//              drawn only where the neighbour isn't one of them (rocks in a hill)
//   mined:     (rocks) what mining it gives: { item: how many }, a number or
//              [lowest, highest] (see finishMine in jobs.js)
//   hidesInside: (rocks) deep inside a hill (rock all round, see isUnexplored
//              in map.js) it shows as UNEXPLORED_ROCK until mining comes close
//   factors:   (a finished building) village factors it changes, for each
//              one built (see villageFactor), up to factorsUpTo of them
//   burns:     it can catch fire: how (a key of BLAZE.kinds in settings.js;
//              also when marked to take down). Left out: it never burns
//   watch:     (a finished building) true: from it, raids are seen coming
//              (see WATCH in settings.js)
//   links:     (fences, gates) fences draw their rails to it, and to walls and
//              doors (see drawLinks in map.js)
//   gate:      (gates) livestock on its way home may walk through it (see
//              livestock.js), though it's villageOnly
//   turns:     its picture can be turned (see tileTurn in map.js): 'walls' =
//              it turns by itself to the walls next to it (doors), 'player' =
//              the player turns it with Q / E before placing it (beds). Its own
//              art and overlay are turned; art from "like" only if that tile turns.
const TS = TILE_SIZE;
// Picture of a plan: a see-through light blue square with an edge.
const PLAN_BOX = { shape: 'rect', x: 2, y: 2, w: TS - 4, h: TS - 4, color: 0x4d9be6, alpha: 0.35, outline: 0x8fd3ff };
// Marked to be taken down: a red X and a red edge on top (the colour comes
// from the palette, COLORS.mark in options.js).
const REMOVE_MARK = [
  { shape: 'line', x1: 6, y1: 6, x2: TS - 6, y2: TS - 6, get color() { return COLORS.mark; }, width: 3 },
  { shape: 'line', x1: TS - 6, y1: 6, x2: 6, y2: TS - 6, get color() { return COLORS.mark; }, width: 3 },
  { shape: 'rect', x: 1, y: 1, w: TS - 2, h: TS - 2, get outline() { return COLORS.mark; }, width: 2 },
];
const TILES = {
  grass: { name: '{ground}', letter: 'g', walkable: true, openGround: true, sprite: 'grass', spriteTurns: true },
  // Trees: a brown trunk with a round top (its green depends on the place).
  tree: {
    name: 'Tree', letter: 't', burns: 'tree', walkable: false,
    art: [
      { shape: 'rect', x: 13, y: 16, w: 6, h: 12, color: 0x4c3e24 },
      { shape: 'circle', x: 16, y: 14, r: 11, color: 'leaf' },
    ],
  },
  // Berry bushes: a low, round green bush with red berries.
  bush: {
    name: 'Berry bush', letter: 'b', burns: 'plant', walkable: false,
    art: [
      { shape: 'circle', x: 16, y: 18, r: 9, color: 0x165a4c },
      { shape: 'circle', x: 12, y: 16, r: 2, color: 0xe83b3b },
      { shape: 'circle', x: 19, y: 14, r: 2, color: 0xe83b3b },
      { shape: 'circle', x: 17, y: 21, r: 2, color: 0xe83b3b },
    ],
  },
  // A harvested bush: the same bush, but no berries (yet).
  emptyBush: {
    name: 'Berry bush (picked: it gives berries once a year)',
    letter: 'e', burns: 'plant', walkable: false,
    art: [{ shape: 'circle', x: 16, y: 18, r: 9, color: 0x165a4c }],
  },
  // Healing herbs: a small tuft with pale flowers (see HERBS and growHerbs).
  herbs: {
    name: 'Healing herbs', letter: '#', walkable: true, openGround: true,
    art: [
      { shape: 'line', x1: 16, y1: 24, x2: 10, y2: 14, color: 0x239063, width: 2 },
      { shape: 'line', x1: 16, y1: 24, x2: 16, y2: 11, color: 0x239063, width: 2 },
      { shape: 'line', x1: 16, y1: 24, x2: 22, y2: 14, color: 0x239063, width: 2 },
      { shape: 'circle', x: 10, y: 13, r: 3, color: 0xffffff, outline: 0xa884f3 },
      { shape: 'circle', x: 16, y: 10, r: 3, color: 0xffffff, outline: 0xa884f3 },
      { shape: 'circle', x: 22, y: 13, r: 3, color: 0xffffff, outline: 0xa884f3 },
    ],
  },
  // A young tree: a thin brown stem with two small green leaves.
  sapling: {
    name: 'Sapling (growing into a tree)', winterName: 'Sapling (waiting to grow)',
    letter: 's', burns: 'plant', walkable: true,
    art: [
      { shape: 'rect', x: 15, y: 14, w: 2, h: 9, color: 0x6e2727 },
      { shape: 'circle', x: 13, y: 13, r: 3, color: 'leaf' },
      { shape: 'circle', x: 19, y: 12, r: 3, color: 'leaf' },
    ],
  },
  // Rocks: solid grey blocks with a few cracks, in hills (see terrain.js).
  // Mined for stone (Actions: Mine rocks), then gone.
  rock: {
    name: 'Rock', letter: 'K', walkable: false, joins: 'rock', hidesInside: true, mined: { stone: STONE_PER_ROCK },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x9babb2 },
      { shape: 'rect', x: 3, y: 3, w: 12, h: 9, color: 0xc7dcd0 },          // lighter faces
      { shape: 'rect', x: 17, y: 18, w: 11, h: 10, color: 0xc7dcd0 },
      { shape: 'line', x1: 6, y1: 20, x2: 12, y2: 26, color: 0x625565 },    // cracks
      { shape: 'line', x1: 20, y1: 5, x2: 26, y2: 11, color: 0x625565 },
      { shape: 'line', x1: 26, y1: 11, x2: 26, y2: 15, color: 0x625565 },
    ],
  },
  // Rock with iron ore in it: the same block with rusty lumps. Mined for
  // stone and iron ore (iron spears need Smithing to forge it).
  ironRock: {
    name: 'Rock with iron ore', letter: 'I', walkable: false, joins: 'rock', hidesInside: true,
    mined: { stone: 3, ironOre: [2, 4] },
    like: 'rock',
    overlay: [
      { shape: 'circle', x: 9, y: 10, r: 3.5, color: 0xcd683d, outline: 0x2e222f },
      { shape: 'circle', x: 21, y: 13, r: 3, color: 0x9e4539, outline: 0x2e222f },
      { shape: 'circle', x: 13, y: 22, r: 3, color: 0x9e4539, outline: 0x2e222f },
      { shape: 'circle', x: 24, y: 24, r: 2, color: 0xcd683d, outline: 0x2e222f },
    ],
  },
  // A plowed field: brown soil with darker furrows (crops are drawn on top,
  // see CROPS and farming.js).
  field: {
    name: 'Plowed field', letter: 'f', walkable: true,
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x9e4539 },
      { shape: 'line', x1: 0, y1: 4,  x2: TS, y2: 4,  color: 0x6e2727, width: 2 },
      { shape: 'line', x1: 0, y1: 12, x2: TS, y2: 12, color: 0x6e2727, width: 2 },
      { shape: 'line', x1: 0, y1: 20, x2: TS, y2: 20, color: 0x6e2727, width: 2 },
      { shape: 'line', x1: 0, y1: 28, x2: TS, y2: 28, color: 0x6e2727, width: 2 },
    ],
  },

  // Walls: brown planks, with dark lines between them.
  blueprint: {
    name: 'Wood wall plan (needs {cost} wood)', letter: 'p', walkable: true,
    art: [PLAN_BOX], cancelTo: 'grass',
    plan: { job: 'build', cost: WALL_COST, usualCost: WALL_COST, costIn: WALL_COST_IN, costFrom: WALL_COST_FROM, becomes: 'wall' },
  },
  wall: {
    name: 'Wood wall', letter: 'w', burns: 'wood', walkable: false, removeAs: 'wallRemove',
    health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    build: { label: 'Wood wall', group: 'structure', plan: 'blueprint', about: 'Closes in rooms: shelter, warmth and homes.' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0xcd683d },
      { shape: 'line', x1: 0, y1: 8,  x2: TS, y2: 8,  color: 0x6e2727 },
      { shape: 'line', x1: 0, y1: 16, x2: TS, y2: 16, color: 0x6e2727 },
      { shape: 'line', x1: 0, y1: 24, x2: TS, y2: 24, color: 0x6e2727 },
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, outline: 0x6e2727 },
    ],
  },
  wallRemove: {
    name: 'Wood wall (marked to take down)', letter: 'r', walkable: false,
    like: 'wall', overlay: REMOVE_MARK, restoreTo: 'wall', health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    takeDown: { job: 'deconstruct', refund: WALL_REFUND },
  },

  // Doors: a dark frame around light planks, and a knob.
  doorBlueprint: {
    name: 'Door plan (needs {cost} wood)', letter: 'o', walkable: true, cancelTo: 'grass', turns: 'walls',
    art: [
      PLAN_BOX,
      { shape: 'rect', x: 8, y: 6, w: TS - 16, h: TS - 8, outline: 0x8fd3ff },
    ],
    plan: { job: 'buildDoor', cost: DOOR_COST, becomes: 'door' },
  },
  // A wall that will become a door: a light blue door shape on it.
  wallDoorPlan: {
    name: 'Wood wall, to become a door (needs {cost} more wood)', letter: 'v', walkable: false, turns: 'walls',
    like: 'wall', cancelTo: 'wall', health: WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: WALL_INSULATION,
    overlay: [
      { shape: 'rect', x: 8, y: 4, w: TS - 16, h: TS - 4, color: 0x4d9be6, alpha: 0.45, outline: 0x8fd3ff, width: 2 },
    ],
    plan: { job: 'convertDoor', cost: DOOR_COST - WALL_COST, becomes: 'door' },
  },
  door: {
    name: 'Wooden door', letter: 'd', burns: 'wood', walkable: true, removeAs: 'doorRemove', turns: 'walls',
    health: DOOR_HEALTH, breaksTo: 'grass', villageOnly: true, encloses: true, insulation: DOOR_INSULATION,
    build: { label: 'Door', group: 'structure', about: 'Lets villagers in and out of a room; raiders must break it.', plan: 'doorBlueprint', onTile: { wall: 'wallDoorPlan', stoneWall: 'stoneWallDoorPlan', earthWall: 'earthWallDoorPlan' }, tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x6e2727 },
      { shape: 'rect', x: 5, y: 3, w: TS - 10, h: TS - 3, color: 0xe6904e },
      { shape: 'line', x1: 12, y1: 3, x2: 12, y2: TS, color: 0x9e4539 },
      { shape: 'line', x1: 20, y1: 3, x2: 20, y2: TS, color: 0x9e4539 },
      { shape: 'circle', x: TS - 9, y: TS / 2 + 2, r: 1.8, color: 0xf9c22b },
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
    name: 'Bed plan (needs {cost} wood)', letter: 'l', walkable: true, cancelTo: 'grass', turns: 'player',
    art: [
      PLAN_BOX,
      { shape: 'rect', x: 6, y: 4,  w: TS - 12, h: 8,     outline: 0x8fd3ff },
      { shape: 'rect', x: 5, y: 13, w: TS - 10, h: TS - 17, outline: 0x8fd3ff },
    ],
    plan: { job: 'buildBed', cost: BED_COST, becomes: 'bed' },
  },
  bed: {
    name: 'Wooden bed', letter: 'k', burns: 'furniture', walkable: true, removeAs: 'bedRemove', turns: 'player',
    build: { label: 'Bed', group: 'furniture', about: "One villager's own bed; its room becomes their home.", plan: 'bedBlueprint', tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 3, y: 2,  w: TS - 6,  h: TS - 4,  color: 0x6e2727 },
      { shape: 'rect', x: 5, y: 13, w: TS - 10, h: TS - 17, color: 0xe83b3b },
      { shape: 'rect', x: 6, y: 4,  w: TS - 12, h: 8,      color: 0xffffff },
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
      { shape: 'rect', x: 4, y: 7, w: TS - 8, h: 18, outline: 0x8fd3ff },
    ],
    plan: { job: 'buildResearchTable', cost: RESEARCH_TABLE_COST, becomes: 'researchTable' },
  },
  researchTable: {
    name: 'Research table', letter: 'q', burns: 'furniture', walkable: false, removeAs: 'researchTableRemove',
    build: { label: 'Research table', group: 'production', plan: 'researchTablePlan', about: 'Idle villagers research new techs here.' },
    art: [
      { shape: 'rect', x: 5, y: 24, w: 3, h: 5, color: 0x4c3e24 },          // legs
      { shape: 'rect', x: TS - 8, y: 24, w: 3, h: 5, color: 0x4c3e24 },
      { shape: 'rect', x: 3, y: 7, w: TS - 6, h: 18, color: 0xcd683d, outline: 0x6e2727 },   // the top
      // One sheet with marks and a small bowl: hide, clay or paper, so it fits every era.
      { shape: 'rect', x: 7, y: 10, w: 13, h: 11, color: 0xc7dcd0, outline: 0x966c6c },      // the sheet
      { shape: 'line', x1: 9, y1: 13, x2: 17, y2: 13, color: 0x7f708a },                     // the marks
      { shape: 'line', x1: 9, y1: 16, x2: 15, y2: 16, color: 0x7f708a },
      { shape: 'circle', x: 25, y: 14, r: 3, color: 0x966c6c, outline: 0x4c3e24 },           // the bowl
    ],
  },
  researchTableRemove: {
    name: 'Research table (marked to take down)', letter: 'n', walkable: false,
    like: 'researchTable', overlay: REMOVE_MARK, restoreTo: 'researchTable',
    takeDown: { job: 'deconstructResearchTable', refund: RESEARCH_TABLE_REFUND },
  },

  // Lecterns: a slanted wooden stand with an open book. In a School zone, a
  // villager holds classes next to it (see SCHOOL and facilities.js).
  lecternPlan: {
    name: 'Lectern plan (needs {cost} wood)', letter: 'A', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 9, y: 6, w: TS - 18, h: 20, outline: 0x8fd3ff }],
    plan: { job: 'buildLectern', cost: LECTERN_COST, becomes: 'lectern' },
  },
  lectern: {
    name: 'Lectern', letter: 'D', burns: 'furniture', walkable: false, removeAs: 'lecternRemove',
    build: { label: 'Lectern', group: 'furniture', plan: 'lecternPlan',
      about: 'In a School zone in a closed room: a villager holds classes here.' },
    art: [
      { shape: 'rect', x: 14, y: 16, w: 4, h: 11, color: 0x4c3e24 },                         // the post
      { shape: 'rect', x: 9, y: 26, w: 14, h: 3, color: 0x4c3e24 },                          // its foot
      { shape: 'rect', x: 7, y: 6, w: 18, h: 11, color: 0xcd683d, outline: 0x6e2727 },       // the slanted top
      { shape: 'rect', x: 9, y: 8, w: 7, h: 7, color: 0xc7dcd0, outline: 0x966c6c },         // the open book
      { shape: 'rect', x: 16, y: 8, w: 7, h: 7, color: 0xc7dcd0, outline: 0x966c6c },
    ],
  },
  lecternRemove: {
    name: 'Lectern (marked to take down)', letter: 'E', walkable: false,
    like: 'lectern', overlay: REMOVE_MARK, restoreTo: 'lectern',
    takeDown: { job: 'deconstructLectern', refund: LECTERN_REFUND },
  },

  // Shrines: a small wooden house for the holy, on a post, with a candle.
  // In a Church zone, a villager holds services at it (see CHURCH).
  shrinePlan: {
    name: 'Shrine plan (needs {cost} wood)', letter: 'S', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 9, y: 5, w: TS - 18, h: 22, outline: 0x8fd3ff }],
    plan: { job: 'buildShrine', cost: SHRINE_COST, becomes: 'shrine' },
  },
  shrine: {
    name: 'Shrine', letter: 'U', burns: 'furniture', walkable: false, removeAs: 'shrineRemove',
    build: { label: 'Shrine', group: 'furniture', plan: 'shrinePlan',
      about: 'In a Place of Worship zone in a closed room: a villager holds a service here each day.' },
    art: [
      { shape: 'rect', x: 14, y: 18, w: 4, h: 10, color: 0x4c3e24 },                      // the post
      { shape: 'rect', x: 9, y: 9, w: 14, h: 10, color: 0xcd683d, outline: 0x6e2727 },    // the little house
      { shape: 'rect', x: 7, y: 5, w: 18, h: 5, color: 0x6e2727 },                        // its roof
      { shape: 'rect', x: 14, y: 12, w: 4, h: 6, color: 0xfdcbb0 },                       // the candle
      { shape: 'circle', x: 16, y: 11, r: 1.5, color: 0xf9c22b },                         // its flame
    ],
  },
  shrineRemove: {
    name: 'Shrine (marked to take down)', letter: '1', walkable: false,
    like: 'shrine', overlay: REMOVE_MARK, restoreTo: 'shrine',
    takeDown: { job: 'deconstructShrine', refund: SHRINE_REFUND },
  },

  // Altars: a stone block under a white cloth, with two candles. In a big
  // enough room it makes a church or a cathedral (see CHURCH).
  altarPlan: {
    name: 'Altar plan (needs {cost} stone)', letter: '2', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 3, y: 9, w: TS - 6, h: 18, outline: 0x8fd3ff }],
    plan: { job: 'buildAltar', cost: ALTAR_COST, item: 'stone', becomes: 'altar' },
  },
  altar: {
    name: 'Altar', letter: '3', walkable: false, removeAs: 'altarRemove',
    build: { label: 'Altar', group: 'furniture', plan: 'altarPlan',
      about: 'In a Place of Worship zone in a closed room of 16 tiles: a grander place for services than a shrine. A stone room of 40 tiles is the grandest.' },
    art: [
      { shape: 'rect', x: 3, y: 12, w: TS - 6, h: 16, color: 0x9babb2, outline: 0x3e3546 },   // the stone block
      { shape: 'rect', x: 3, y: 12, w: TS - 6, h: 5, color: 0xffffff },                     // the cloth
      { shape: 'rect', x: 15, y: 15, w: 2, h: 10, color: 0xf9c22b },                        // a gold cross on the front
      { shape: 'rect', x: 12, y: 18, w: 8, h: 2, color: 0xf9c22b },
      { shape: 'rect', x: 7, y: 5, w: 3, h: 7, color: 0xfdcbb0 },                           // the candles
      { shape: 'rect', x: TS - 10, y: 5, w: 3, h: 7, color: 0xfdcbb0 },
      { shape: 'circle', x: 8.5, y: 4, r: 1.5, color: 0xf9c22b },
      { shape: 'circle', x: TS - 8.5, y: 4, r: 1.5, color: 0xf9c22b },
    ],
  },
  altarRemove: {
    name: 'Altar (marked to take down)', letter: '4', walkable: false,
    like: 'altar', overlay: REMOVE_MARK, restoreTo: 'altar',
    takeDown: { job: 'deconstructAltar', refund: ALTAR_REFUND, item: 'stone' },
  },

  // Sickbeds: a plain bed with a white sheet and a green cross (never red: that sign is protected by law). Nobody's own:
  // in a Hospital zone, the sick and badly hurt lie in them (see HOSPITAL).
  sickbedPlan: {
    name: 'Sickbed plan (needs {cost} wood)', letter: 'F', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 5, y: 3, w: TS - 10, h: TS - 6, outline: 0x8fd3ff }],
    plan: { job: 'buildSickbed', cost: SICKBED_COST, becomes: 'sickbed' },
  },
  sickbed: {
    name: 'Sickbed', letter: 'N', burns: 'furniture', walkable: true, removeAs: 'sickbedRemove',
    build: { label: 'Sickbed', group: 'furniture', plan: 'sickbedPlan',
      about: 'In a Hospital zone in a closed room: the sick and badly hurt lie here and get better faster.' },
    art: [
      { shape: 'rect', x: 3, y: 2,  w: TS - 6,  h: TS - 4,  color: 0x6e2727 },        // the frame
      { shape: 'rect', x: 5, y: 13, w: TS - 10, h: TS - 17, color: 0xc7dcd0 },        // the sheet
      { shape: 'rect', x: 6, y: 4,  w: TS - 12, h: 8,      color: 0xffffff },         // the pillow
      { shape: 'rect', x: 14, y: 15, w: 4, h: 12, color: 0x239063 },                  // the green cross
      { shape: 'rect', x: 10, y: 19, w: 12, h: 4, color: 0x239063 },
    ],
  },
  sickbedRemove: {
    name: 'Sickbed (marked to take down)', letter: 'O', walkable: true,
    like: 'sickbed', overlay: REMOVE_MARK, restoreTo: 'sickbed',
    takeDown: { job: 'deconstructSickbed', refund: SICKBED_REFUND },
  },

  // Workbenches: a long plank table with a saw and shavings. Villagers make
  // spears at it (see RECIPES).
  workbenchPlan: {
    name: 'Workbench plan (needs {cost} wood)', letter: 'P', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 3, y: 9, w: TS - 6, h: 14, outline: 0x8fd3ff }],
    plan: { job: 'buildWorkbench', cost: WORKBENCH_COST, becomes: 'workbench' },
  },
  workbench: {
    name: 'Workbench (makes spears)', letter: 'B', burns: 'furniture', walkable: false, removeAs: 'workbenchRemove',
    build: { label: 'Workbench', group: 'production', about: 'Villagers make spears here (stock target in Stockpile).', plan: 'workbenchPlan', tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 5, y: 22, w: 3, h: 7, color: 0x4c3e24 },          // legs
      { shape: 'rect', x: TS - 8, y: 22, w: 3, h: 7, color: 0x4c3e24 },
      { shape: 'rect', x: 2, y: 9, w: TS - 4, h: 14, color: 0xe6904e, outline: 0x6e2727 },   // the top
      { shape: 'rect', x: 6, y: 12, w: 12, h: 4, color: 0xc7dcd0, outline: 0x9babb2 },       // the saw blade
      { shape: 'rect', x: 18, y: 12, w: 4, h: 4, color: 0x6e2727 },                          // its handle
      { shape: 'circle', x: 24, y: 19, r: 1.5, color: 0xfdcbb0 },                            // shavings
      { shape: 'circle', x: 20, y: 20, r: 1.5, color: 0xfdcbb0 },
    ],
  },
  workbenchRemove: {
    name: 'Workbench (marked to take down)', letter: 'R', walkable: false,
    like: 'workbench', overlay: REMOVE_MARK, restoreTo: 'workbench',
    takeDown: { job: 'deconstructWorkbench', refund: WORKBENCH_REFUND },
  },

  // Looms: a wooden frame with threads, and a strip of blue cloth.
  loomPlan: {
    name: 'Loom plan (needs {cost} wood)', letter: 'é', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 5, y: 4, w: TS - 10, h: TS - 8, outline: 0x8fd3ff }],
    plan: { job: 'buildLoom', cost: LOOM_COST, becomes: 'loom' },
  },
  loom: {
    name: 'Loom (weaves wool into cloth)', letter: 'è', burns: 'furniture', walkable: false, removeAs: 'loomRemove',
    build: { label: 'Loom', group: 'production', about: 'Villagers weave wool into cloth here (stock target in Production, X).', plan: 'loomPlan', tech: 'carpentry' },
    art: [
      { shape: 'rect', x: 4, y: 3, w: 3, h: TS - 6, color: 0x6e2727 },                        // the posts
      { shape: 'rect', x: TS - 7, y: 3, w: 3, h: TS - 6, color: 0x6e2727 },
      ...[10, 13, 16, 19, 22].map((x) => ({ shape: 'line', x1: x, y1: 6, x2: x, y2: 18, color: 0xffffff })),   // the threads
      { shape: 'rect', x: 8, y: 17, w: TS - 16, h: 8, color: 0x4d9be6, outline: 0x323353 },   // the cloth
      { shape: 'rect', x: 2, y: 4, w: TS - 4, h: 3, color: 0xe6904e, outline: 0x6e2727 },     // the beams
      { shape: 'rect', x: 2, y: 25, w: TS - 4, h: 3, color: 0xe6904e, outline: 0x6e2727 },
    ],
  },
  loomRemove: {
    name: 'Loom (marked to take down)', letter: 'ê', walkable: false,
    like: 'loom', overlay: REMOVE_MARK, restoreTo: 'loom',
    takeDown: { job: 'deconstructLoom', refund: LOOM_REFUND },
  },

  // Trading posts: a market stall with a striped awning. Merchants come more
  // often (see data/merchants.js): "factors" change a village factor for
  // each one built, up to "factorsUpTo" of them (see buildingFactor in rooms.js).
  tradingPostPlan: {
    name: 'Trading post plan (needs {cost} wood)', letter: 'J', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 4, y: 6, w: TS - 8, h: 8, outline: 0x8fd3ff }],
    plan: { job: 'buildTradingPost', cost: TRADING_POST_COST, becomes: 'tradingPost' },
  },
  tradingPost: {
    name: 'Trading post (merchants come more often)', letter: 'L', burns: 'wood', walkable: false, removeAs: 'tradingPostRemove',
    factors: { trade: 1.5 }, factorsUpTo: 2,
    build: { label: 'Trading post', group: 'production', plan: 'tradingPostPlan',
      about: 'Merchants come more often: 50% more for each, up to 2 trading posts.' },
    art: [
      { shape: 'rect', x: 5, y: 10, w: 2, h: 19, color: 0x4c3e24 },          // posts
      { shape: 'rect', x: TS - 7, y: 10, w: 2, h: 19, color: 0x4c3e24 },
      { shape: 'rect', x: 3, y: 4, w: 9, h: 7, color: 0xb33831 },             // the awning, in stripes
      { shape: 'rect', x: 12, y: 4, w: 8, h: 7, color: 0xffffff },
      { shape: 'rect', x: 20, y: 4, w: 9, h: 7, color: 0xb33831 },
      { shape: 'rect', x: 3, y: 4, w: TS - 6, h: 7, outline: 0x6e2727 },
      { shape: 'rect', x: 3, y: 19, w: TS - 6, h: 6, color: 0xe6904e, outline: 0x6e2727 },   // the counter
      { shape: 'circle', x: 11, y: 17, r: 2.5, color: 0xf9c22b },             // goods on it
      { shape: 'rect', x: 17, y: 14, w: 6, h: 5, color: 0x4d9be6 },
    ],
  },
  tradingPostRemove: {
    name: 'Trading post (marked to take down)', letter: 'Q', walkable: false,
    like: 'tradingPost', overlay: REMOVE_MARK, restoreTo: 'tradingPost',
    takeDown: { job: 'deconstructTradingPost', refund: TRADING_POST_REFUND },
  },

  // Watchtowers: a platform on four legs with a ladder and a small roof.
  // From it raids are seen coming (see WATCH in settings.js).
  watchtowerPlan: {
    name: 'Watchtower plan (needs {cost} wood)', letter: '!', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'rect', x: 7, y: 10, w: TS - 14, h: 6, outline: 0x8fd3ff },
      { shape: 'line', x1: 9, y1: 16, x2: 6, y2: TS - 3, color: 0x8fd3ff, width: 2 },
      { shape: 'line', x1: TS - 9, y1: 16, x2: TS - 6, y2: TS - 3, color: 0x8fd3ff, width: 2 }],
    plan: { job: 'buildWatchtower', cost: WATCHTOWER_COST, becomes: 'watchtower' },
  },
  watchtower: {
    name: 'Watchtower (raids are seen coming)', letter: '%', burns: 'wood', walkable: false, removeAs: 'watchtowerRemove',
    watch: true,
    build: { label: 'Watchtower', group: 'defence', plan: 'watchtowerPlan', tech: 'carpentry',
      about: 'Raids are seen coming ' + WATCH.hours + ' hours before they arrive, and ' + WATCH.moreHours +
        ' hours more for each tower after the first (up to ' + WATCH.upTo + ' towers).' },
    art: [
      { shape: 'line', x1: 9, y1: 15, x2: 5, y2: TS - 2, color: 0x6e2727, width: 3 },          // the legs
      { shape: 'line', x1: TS - 9, y1: 15, x2: TS - 5, y2: TS - 2, color: 0x6e2727, width: 3 },
      { shape: 'line', x1: 7, y1: 23, x2: TS - 7, y2: 23, color: 0x9e4539, width: 2 },         // a crossbeam
      { shape: 'line', x1: 14, y1: 17, x2: 14, y2: TS - 2, color: 0xe6904e, width: 1 },        // the ladder
      { shape: 'line', x1: 18, y1: 17, x2: 18, y2: TS - 2, color: 0xe6904e, width: 1 },
      { shape: 'line', x1: 14, y1: 20, x2: 18, y2: 20, color: 0xe6904e, width: 1 },
      { shape: 'line', x1: 14, y1: 26, x2: 18, y2: 26, color: 0xe6904e, width: 1 },
      { shape: 'rect', x: 8, y: 6, w: 2, h: 6, color: 0x6e2727 },                              // the roof's posts
      { shape: 'rect', x: TS - 10, y: 6, w: 2, h: 6, color: 0x6e2727 },
      { shape: 'rect', x: 6, y: 11, w: TS - 12, h: 6, color: 0xe6904e, outline: 0x6e2727 },    // the platform
      { shape: 'rect', x: 5, y: 2, w: TS - 10, h: 5, color: 0x9e4539, outline: 0x6e2727 },     // the roof
    ],
  },
  watchtowerRemove: {
    name: 'Watchtower (marked to take down)', letter: '&', walkable: false,
    like: 'watchtower', overlay: REMOVE_MARK, restoreTo: 'watchtower',
    takeDown: { job: 'deconstructWatchtower', refund: WATCHTOWER_REFUND },
  },

  // Hearths: a ring of grey stones with logs in the middle. The flames are
  // drawn on top while it burns (see drawFires in warmth.js).
  hearthPlan: {
    name: 'Hearth plan (needs {cost} wood)', letter: 'z', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'circle', x: TS / 2, y: TS / 2, r: 10, outline: 0x8fd3ff }],
    plan: { job: 'buildHearth', cost: HEARTH_COST, becomes: 'hearth' },
  },
  hearth: {
    name: 'Hearth', letter: 'H', walkable: false, removeAs: 'hearthRemove',
    build: { label: 'Hearth', group: 'furniture', plan: 'hearthPlan', about: 'Burns wood to warm its room when it would be cold. Villagers cook stew at it. Sparks may set fire to wood right next to it.' },
    art: [
      { shape: 'circle', x: TS / 2, y: TS / 2, r: 12, color: 0x9babb2, outline: 0x625565, width: 2 },   // the stones
      { shape: 'circle', x: TS / 2, y: TS / 2, r: 8, color: 0x3e3546 },                         // ash
      { shape: 'line', x1: 10, y1: 12, x2: 22, y2: 20, color: 0x6e2727, width: 3 },               // logs
      { shape: 'line', x1: 22, y1: 12, x2: 10, y2: 20, color: 0x6e2727, width: 3 },
    ],
  },
  hearthRemove: {
    name: 'Hearth (marked to take down)', letter: 'Z', walkable: false,
    like: 'hearth', overlay: REMOVE_MARK, restoreTo: 'hearth',
    takeDown: { job: 'deconstructHearth', refund: HEARTH_REFUND },
  },

  // Campfires: a small ring of stones with crossed logs, for outdoors (see
  // CAMPFIRE and warmth.js; the flames are drawn on top, as for hearths).
  campfirePlan: {
    name: 'Campfire plan (needs {cost} wood)', letter: '5', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'circle', x: TS / 2, y: TS / 2, r: 7, outline: 0x8fd3ff }],
    plan: { job: 'buildCampfire', cost: CAMPFIRE_COST, becomes: 'campfire' },
  },
  campfire: {
    name: 'Campfire', letter: '6', walkable: false, removeAs: 'campfireRemove',
    build: { label: 'Campfire', group: 'furniture', plan: 'campfirePlan',
      about: 'For outdoors: burns wood to warm the ground around it when it is cold. Villagers cook stew at it. Sparks may set fire to what burns right next to it: leave a tile free.' },
    art: [
      { shape: 'circle', x: TS / 2, y: TS / 2, r: 9, color: 0x3e3546 },                 // ash
      { shape: 'circle', x: 16, y: 6, r: 3, color: 0x9babb2, outline: 0x625565 },       // the ring of stones
      { shape: 'circle', x: 24, y: 11, r: 3, color: 0x9babb2, outline: 0x625565 },
      { shape: 'circle', x: 24, y: 21, r: 3, color: 0x9babb2, outline: 0x625565 },
      { shape: 'circle', x: 16, y: 26, r: 3, color: 0x9babb2, outline: 0x625565 },
      { shape: 'circle', x: 8, y: 21, r: 3, color: 0x9babb2, outline: 0x625565 },
      { shape: 'circle', x: 8, y: 11, r: 3, color: 0x9babb2, outline: 0x625565 },
      { shape: 'line', x1: 11, y1: 12, x2: 21, y2: 20, color: 0x6e2727, width: 3 },     // logs
      { shape: 'line', x1: 21, y1: 12, x2: 11, y2: 20, color: 0x6e2727, width: 3 },
    ],
  },
  campfireRemove: {
    name: 'Campfire (marked to take down)', letter: '7', walkable: false,
    like: 'campfire', overlay: REMOVE_MARK, restoreTo: 'campfire',
    takeDown: { job: 'deconstructCampfire', refund: CAMPFIRE_REFUND },
  },

  // Drying racks: poles with strips of food hanging over a smoky fire (see
  // RECIPES: dried food).
  dryingRackPlan: {
    name: 'Drying rack plan (needs {cost} wood)', letter: '8', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'line', x1: 5, y1: 9, x2: TS - 5, y2: 9, color: 0x8fd3ff, width: 2 }],
    plan: { job: 'buildDryingRack', cost: DRYING_RACK_COST, becomes: 'dryingRack' },
  },
  dryingRack: {
    name: 'Drying rack (dries and smokes food, so it keeps)', letter: '9', burns: 'furniture', walkable: false, removeAs: 'dryingRackRemove',
    build: { label: 'Drying rack', group: 'production', about: 'Dries and smokes food that would spoil, so it keeps for a long time.',
      plan: 'dryingRackPlan', tech: 'drying' },
    art: [
      { shape: 'circle', x: TS / 2, y: TS - 6, r: 4, color: 0x3e3546, outline: 0x625565 },     // the smoky fire
      { shape: 'circle', x: TS / 2, y: TS - 7, r: 2, color: 0xfb6b1d },
      { shape: 'line', x1: 5, y1: 5, x2: 5, y2: TS - 3, color: 0x6e2727, width: 3 },           // the posts
      { shape: 'line', x1: TS - 5, y1: 5, x2: TS - 5, y2: TS - 3, color: 0x6e2727, width: 3 },
      { shape: 'line', x1: 3, y1: 7, x2: TS - 3, y2: 7, color: 0x9e4539, width: 3 },           // the pole
      { shape: 'rect', x: 8, y: 9, w: 4, h: 9, color: 0xb33831, outline: 0x4c3e24 },           // food hanging from it
      { shape: 'rect', x: 14, y: 9, w: 4, h: 11, color: 0xcd683d, outline: 0x4c3e24 },
      { shape: 'rect', x: 20, y: 9, w: 4, h: 8, color: 0xb33831, outline: 0x4c3e24 },
    ],
  },
  dryingRackRemove: {
    name: 'Drying rack (marked to take down)', letter: '0', walkable: false,
    like: 'dryingRack', overlay: REMOVE_MARK, restoreTo: 'dryingRack',
    takeDown: { job: 'deconstructDryingRack', refund: DRYING_RACK_REFUND },
  },

  // Mills: a round millstone on a wooden frame, with a handle to turn it.
  // Villagers stand next to it to grind grain into flour (see RECIPES).
  millPlan: {
    name: 'Mill plan (needs {cost} wood)', letter: 'i', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'circle', x: TS / 2, y: TS / 2, r: 10, outline: 0x8fd3ff }],
    plan: { job: 'buildMill', cost: MILL_COST, becomes: 'mill' },
  },
  mill: {
    name: 'Mill (grinds grain into flour)', letter: 'j', burns: 'wood', walkable: false, removeAs: 'millRemove',
    build: { label: 'Mill', group: 'production', about: 'Grinds grain into flour, for bread.', plan: 'millPlan', tech: 'milling',
      places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1 } },   // (no grain in Oceania)
    art: [
      { shape: 'rect', x: 3, y: 3, w: TS - 6, h: TS - 6, color: 0xcd683d, outline: 0x6e2727 },   // the frame
      { shape: 'circle', x: TS / 2, y: TS / 2, r: 11, color: 0x9babb2, outline: 0x3e3546, width: 2 },   // the stone
      { shape: 'circle', x: TS / 2, y: TS / 2, r: 3, color: 0x3e3546 },                         // the hole for the grain
      { shape: 'line', x1: TS / 2 + 6, y1: TS / 2 - 6, x2: TS - 5, y2: 5, color: 0x6e2727, width: 3 },   // the handle
    ],
  },
  millRemove: {
    name: 'Mill (marked to take down)', letter: 'h', walkable: false,
    like: 'mill', overlay: REMOVE_MARK, restoreTo: 'mill',
    takeDown: { job: 'deconstructMill', refund: MILL_REFUND },
  },

  // Ovens: a clay dome with a dark mouth and the glow of the fire. Villagers
  // bake bread in it, burning wood (see RECIPES).
  ovenPlan: {
    name: 'Oven plan (needs {cost} wood)', letter: 'a', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'circle', x: TS / 2, y: TS / 2 + 2, r: 11, outline: 0x8fd3ff }],
    plan: { job: 'buildOven', cost: OVEN_COST, becomes: 'oven' },
  },
  oven: {
    name: 'Bread oven (bakes flour into bread)', letter: 'c', walkable: false, removeAs: 'ovenRemove',
    build: { label: 'Oven', group: 'production', about: 'Bakes flour into bread: more food and better mood.', plan: 'ovenPlan', tech: 'milling' },
    art: [
      { shape: 'rect', x: 3, y: TS - 10, w: TS - 6, h: 7, color: 0x9babb2, outline: 0x625565 },   // the stone base
      { shape: 'circle', x: TS / 2, y: TS / 2 + 2, r: 12, color: 0xcd683d, outline: 0x6e2727, width: 2 },   // the dome
      { shape: 'rect', x: TS / 2 - 5, y: TS / 2 + 2, w: 10, h: 9, color: 0x2e222f },            // the mouth
      { shape: 'circle', x: TS / 2, y: TS / 2 + 8, r: 3, color: 0xfb6b1d },                     // the fire
    ],
  },
  ovenRemove: {
    name: 'Bread oven (marked to take down)', letter: 'y', walkable: false,
    like: 'oven', overlay: REMOVE_MARK, restoreTo: 'oven',
    takeDown: { job: 'deconstructOven', refund: OVEN_REFUND },
  },

  // Stone walls (Masonry): grey blocks with light mortar lines, laid like
  // bricks. They keep a room warmer than wood and are harder to break.
  // item: what the plan is built from, and what taking it down gives back
  // (left out = wood).
  stoneWallPlan: {
    name: 'Stone wall plan (needs {cost} stone)', letter: 'T', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'line', x1: 4, y1: TS / 2, x2: TS - 4, y2: TS / 2, color: 0x8fd3ff }],
    plan: { job: 'buildStoneWall', cost: STONE_WALL_COST, item: 'stone', becomes: 'stoneWall' },
  },
  stoneWall: {
    name: 'Stone wall', letter: 'W', walkable: false, removeAs: 'stoneWallRemove',
    health: STONE_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: STONE_WALL_INSULATION,
    build: { label: 'Stone wall', group: 'structure', about: 'Warmer and tougher than a wood wall, and it doesn\'t burn.', plan: 'stoneWallPlan', tech: 'masonry' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x9babb2 },
      { shape: 'line', x1: 0, y1: 8,  x2: TS, y2: 8,  color: 0xc7dcd0 },
      { shape: 'line', x1: 0, y1: 16, x2: TS, y2: 16, color: 0xc7dcd0 },
      { shape: 'line', x1: 0, y1: 24, x2: TS, y2: 24, color: 0xc7dcd0 },
      { shape: 'line', x1: 16, y1: 0,  x2: 16, y2: 8,  color: 0xc7dcd0 },
      { shape: 'line', x1: 8,  y1: 8,  x2: 8,  y2: 16, color: 0xc7dcd0 },
      { shape: 'line', x1: 24, y1: 8,  x2: 24, y2: 16, color: 0xc7dcd0 },
      { shape: 'line', x1: 16, y1: 16, x2: 16, y2: 24, color: 0xc7dcd0 },
      { shape: 'line', x1: 8,  y1: 24, x2: 8,  y2: TS, color: 0xc7dcd0 },
      { shape: 'line', x1: 24, y1: 24, x2: 24, y2: TS, color: 0xc7dcd0 },
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, outline: 0x625565 },
    ],
  },
  stoneWallRemove: {
    name: 'Stone wall (marked to take down)', letter: 'X', walkable: false,
    like: 'stoneWall', overlay: REMOVE_MARK, restoreTo: 'stoneWall',
    health: STONE_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: STONE_WALL_INSULATION,
    takeDown: { job: 'deconstructStoneWall', refund: STONE_WALL_REFUND, item: 'stone' },
  },
  // A stone wall that will become a (wooden) door: the door costs all its
  // wood, and the builder gets some stone back from the wall (giveBack).
  stoneWallDoorPlan: {
    name: 'Stone wall, to become a door (needs {cost} wood)', letter: 'V', walkable: false, turns: 'walls',
    like: 'stoneWall', cancelTo: 'stoneWall', health: STONE_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: STONE_WALL_INSULATION,
    overlay: [
      { shape: 'rect', x: 8, y: 4, w: TS - 16, h: TS - 4, color: 0x4d9be6, alpha: 0.45, outline: 0x8fd3ff, width: 2 },
    ],
    plan: { job: 'convertStoneDoor', cost: DOOR_COST, becomes: 'door', giveBack: { item: 'stone', amount: STONE_WALL_REFUND } },
  },

  // Earth walls: where wood is scarce, walls were made of earth. Mud bricks in
  // the Sahel and the Andes; in Asia pounded earth (see data/local-names.js).
  // They cost only work. When people learned it: earthBuilding in TECHS.
  earthWallPlan: {
    name: 'Mud-brick wall plan', letter: 'ö', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'line', x1: 4, y1: 11, x2: TS - 4, y2: 11, color: 0x8fd3ff }, { shape: 'line', x1: 4, y1: 21, x2: TS - 4, y2: 21, color: 0x8fd3ff }],
    plan: { job: 'buildEarthWall', cost: 0, becomes: 'earthWall' },
  },
  earthWall: {
    name: 'Mud-brick wall', letter: 'ù', walkable: false, removeAs: 'earthWallRemove',
    health: EARTH_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: EARTH_WALL_INSULATION,
    build: { label: 'Mud-brick wall', group: 'structure', plan: 'earthWallPlan',
      places: { asia: 1, africa: 1, southAmerica: 1 }, tech: 'earthBuilding',
      about: 'Bricks of mud and straw, dried in the sun. Needs no wood, but takes longer to build. Tougher and a little warmer than wood, and it doesn\'t burn.' },
    art: [
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0xab947a },
      { shape: 'line', x1: 0, y1: 8,  x2: TS, y2: 8,  color: 0x966c6c, width: 2 },   // mud between the bricks
      { shape: 'line', x1: 0, y1: 16, x2: TS, y2: 16, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 0, y1: 24, x2: TS, y2: 24, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 11, y1: 0,  x2: 11, y2: 8,  color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 25, y1: 0,  x2: 25, y2: 8,  color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 4,  y1: 8,  x2: 4,  y2: 16, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 18, y1: 8,  x2: 18, y2: 16, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 11, y1: 16, x2: 11, y2: 24, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 25, y1: 16, x2: 25, y2: 24, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 4,  y1: 24, x2: 4,  y2: TS, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 18, y1: 24, x2: 18, y2: TS, color: 0x966c6c, width: 2 },
      { shape: 'line', x1: 14, y1: 4,  x2: 18, y2: 3,  color: 0xfbb954 },            // bits of straw
      { shape: 'line', x1: 23, y1: 13, x2: 27, y2: 12, color: 0xfbb954 },
      { shape: 'line', x1: 3,  y1: 20, x2: 7,  y2: 21, color: 0xfbb954 },
      { shape: 'line', x1: 9,  y1: 28, x2: 13, y2: 27, color: 0xfbb954 },
      { shape: 'rect', x: 0, y: 0, w: TS, h: TS, outline: 0x4c3e24 },
    ],
  },
  earthWallRemove: {
    name: 'Mud-brick wall (marked to take down)', letter: 'û', walkable: false,
    like: 'earthWall', overlay: REMOVE_MARK, restoreTo: 'earthWall',
    health: EARTH_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: EARTH_WALL_INSULATION,
    takeDown: { job: 'deconstructEarthWall', refund: 0 },
  },
  earthWallDoorPlan: {
    name: 'Mud-brick wall, to become a door (needs {cost} wood)', letter: 'ü', walkable: false, turns: 'walls',
    like: 'earthWall', cancelTo: 'earthWall', health: EARTH_WALL_HEALTH, breaksTo: 'grass', encloses: true, insulation: EARTH_WALL_INSULATION,
    overlay: [
      { shape: 'rect', x: 8, y: 4, w: TS - 16, h: TS - 4, color: 0x4d9be6, alpha: 0.45, outline: 0x8fd3ff, width: 2 },
    ],
    plan: { job: 'convertEarthDoor', cost: DOOR_COST, becomes: 'door' },
  },

  // Fences and gates: they keep animals in, but don't make a room (no
  // "encloses"). A fence is a post; its rails go to what's next to it
  // ("links"). Villagers walk through a gate; raiders must break it.
  fencePlan: {
    name: 'Fence plan (needs {cost} wood)', letter: 'à', walkable: true, cancelTo: 'grass',
    art: [PLAN_BOX, { shape: 'line', x1: 4, y1: 13, x2: TS - 4, y2: 13, color: 0x8fd3ff }, { shape: 'line', x1: 4, y1: 20, x2: TS - 4, y2: 20, color: 0x8fd3ff }],
    plan: { job: 'buildFence', cost: FENCE_COST, becomes: 'fence' },
  },
  fence: {
    name: 'Fence', letter: 'â', burns: 'wood', walkable: false, removeAs: 'fenceRemove', links: true,
    health: FENCE_HEALTH, breaksTo: 'grass',
    build: { label: 'Fence', group: 'structure', plan: 'fencePlan', about: 'Keeps animals in. It doesn\'t make a room.' },
    art: [{ shape: 'rect', x: 13, y: 8, w: 6, h: 17, color: 0xcd683d, outline: 0x6e2727 }],
  },
  fenceRemove: {
    name: 'Fence (marked to take down)', letter: 'ä', walkable: false, links: true,
    like: 'fence', overlay: REMOVE_MARK, restoreTo: 'fence', health: FENCE_HEALTH, breaksTo: 'grass',
    takeDown: { job: 'deconstructFence', refund: FENCE_REFUND },
  },
  gatePlan: {
    name: 'Gate plan (needs {cost} wood)', letter: 'ë', walkable: true, cancelTo: 'grass', turns: 'walls',
    art: [PLAN_BOX, { shape: 'rect', x: 5, y: 10, w: TS - 10, h: 12, outline: 0x8fd3ff }],
    plan: { job: 'buildGate', cost: GATE_COST, becomes: 'gate' },
  },
  // A fence that will become a gate.
  fenceGatePlan: {
    name: 'Fence, to become a gate (needs {cost} more wood)', letter: 'î', walkable: false, turns: 'walls', links: true,
    like: 'fence', cancelTo: 'fence', health: FENCE_HEALTH, breaksTo: 'grass',
    overlay: [{ shape: 'rect', x: 5, y: 10, w: TS - 10, h: 12, color: 0x4d9be6, alpha: 0.45, outline: 0x8fd3ff, width: 2 }],
    plan: { job: 'convertGate', cost: GATE_COST - FENCE_COST, becomes: 'gate' },
  },
  gate: {
    name: 'Gate', letter: 'ï', burns: 'wood', walkable: true, removeAs: 'gateRemove', turns: 'walls', links: true, gate: true,
    health: FENCE_HEALTH, breaksTo: 'grass', villageOnly: true,
    build: { label: 'Gate', group: 'structure', plan: 'gatePlan', onTile: { fence: 'fenceGatePlan' },
      about: 'Lets villagers through a fence, but not the animals. It can go on a fence.' },
    art: [
      { shape: 'rect', x: 1, y: 7, w: 4, h: 18, color: 0xcd683d, outline: 0x6e2727 },
      { shape: 'rect', x: TS - 5, y: 7, w: 4, h: 18, color: 0xcd683d, outline: 0x6e2727 },
      { shape: 'line', x1: 6, y1: 21, x2: TS - 6, y2: 12, color: 0x9e4539, width: 2 },
      { shape: 'line', x1: 5, y1: 12, x2: TS - 5, y2: 12, color: 0xe6904e, width: 3 },
      { shape: 'line', x1: 5, y1: 21, x2: TS - 5, y2: 21, color: 0xe6904e, width: 3 },
    ],
  },
  gateRemove: {
    name: 'Gate (marked to take down)', letter: 'ô', walkable: true, links: true, gate: true,
    like: 'gate', overlay: REMOVE_MARK, restoreTo: 'gate', health: FENCE_HEALTH, breaksTo: 'grass', villageOnly: true,
    takeDown: { job: 'deconstructGate', refund: GATE_REFUND },
  },

  // Graves (see BURIAL_STYLES and burial.js): one per burial style. Made by
  // laying someone to rest on a graveyard plot; the hover adds who lies there.
  // (They can't be taken down yet.)
  // A low, grassy mound of earth (Prehistory).
  graveMound: {
    name: 'Burial mound', letter: 'M', walkable: true,
    art: [
      { shape: 'circle', x: 16, y: 18, r: 11, color: 0x676633, outline: 0x4c3e24 },
      { shape: 'circle', x: 13, y: 15, r: 5, color: 0x92a984 },
      { shape: 'circle', x: 18, y: 20, r: 3, color: 0x547e64 },
    ],
  },
  // The ashes of a pyre, gathered in a clay urn on a stone (Classical Europe).
  graveUrn: {
    name: 'Urn of ashes from a pyre', letter: 'Y', walkable: true,
    art: [
      { shape: 'circle', x: 16, y: 18, r: 11, color: 0x3e3546, alpha: 0.5 },            // the burned ground
      { shape: 'rect', x: 9, y: 22, w: 14, h: 5, color: 0x9babb2, outline: 0x625565 },  // the stone
      { shape: 'circle', x: 16, y: 16, r: 6, color: 0xcd683d, outline: 0x6e2727 },      // the urn
      { shape: 'rect', x: 13, y: 8, w: 6, h: 4, color: 0xcd683d, outline: 0x6e2727 },   // its neck
    ],
  },
  // A plain grave: a heap of earth and a wooden post.
  graveMarker: {
    name: 'Grave', letter: 'G', walkable: true,
    art: [
      { shape: 'rect', x: 8, y: 12, w: 16, h: 17, color: 0x966c6c, outline: 0x4c3e24 },
      { shape: 'rect', x: 14, y: 3, w: 4, h: 12, color: 0x6e2727, outline: 0x4c3e24 },
    ],
  },
  // A churchyard grave: a heap of earth under a wooden cross.
  graveCross: {
    name: 'Churchyard grave', letter: 'C', walkable: true,
    art: [
      { shape: 'rect', x: 8, y: 12, w: 16, h: 17, color: 0x966c6c, outline: 0x4c3e24 },
      { shape: 'rect', x: 14, y: 2, w: 4, h: 15, color: 0x6e2727, outline: 0x4c3e24 },
      { shape: 'rect', x: 9, y: 6, w: 14, h: 4, color: 0x6e2727, outline: 0x4c3e24 },
    ],
  },
  // A chullpa: a small tower of fitted stones with a low door (the Andes, from about 1000).
  graveTower: {
    name: 'Stone tomb', letter: '$', walkable: true,
    art: [
      { shape: 'poly', points: [[10, 28], [8, 6], [24, 6], [22, 28]], color: 0x9babb2, outline: 0x3e3546 },
      { shape: 'rect', x: 7, y: 4, w: 18, h: 4, color: 0xc7dcd0, outline: 0x3e3546 },   // the rim
      { shape: 'line', x1: 9, y1: 14, x2: 23, y2: 14, color: 0x625565 },               // the rows of stones
      { shape: 'line', x1: 9, y1: 20, x2: 23, y2: 20, color: 0x625565 },
      { shape: 'line', x1: 16, y1: 8, x2: 16, y2: 14, color: 0x625565 },
      { shape: 'line', x1: 12, y1: 14, x2: 12, y2: 20, color: 0x625565 },
      { shape: 'line', x1: 20, y1: 14, x2: 20, y2: 20, color: 0x625565 },
      { shape: 'rect', x: 14, y: 22, w: 5, h: 6, color: 0x2e222f },                    // the door
    ],
  },
};

// How rock deep inside a hill looks before anyone has mined close to it
// ("hidesInside" in TILES, see isUnexplored in map.js): dark, plain rock that
// gives nothing away (no ore). name: its hover text.
const UNEXPLORED_ROCK = {
  name: 'Unexplored rock',
  art: [
    { shape: 'rect', x: 0, y: 0, w: TS, h: TS, color: 0x3e3546 },
    { shape: 'rect', x: 4, y: 5, w: 10, h: 7, color: 0x313638 },
    { shape: 'rect', x: 18, y: 19, w: 9, h: 8, color: 0x313638 },
  ],
};

// The kinds of plan villagers build, and of thing marked to be taken down, by
// tile type: gathered from TILES (see "plan" and "takeDown" there). BUILDABLE
// is what the Build menu offers, in order (see "build" there).
const BUILD_PLANS = {};
const TAKE_DOWN = {};
const BUILDABLE = [];
const FACTOR_TILES = [];   // buildings that change a village factor ("factors", see buildingFactor)
const WATCH_TILES = [];    // buildings that see raids coming ("watch", see watchHours in raids.js)
for (const [kind, tile] of Object.entries(TILES)) {
  if (tile.build) {
    BUILDABLE.push(kind);
  }
  if (tile.watch) {
    WATCH_TILES.push(kind);
  }
  if (tile.plan) {
    BUILD_PLANS[kind] = tile.plan;
  }
  if (tile.takeDown) {
    TAKE_DOWN[kind] = tile.takeDown;
  }
  if (tile.factors) {
    FACTOR_TILES.push(kind);
  }
}

// The groups of the Build panel, in order (see "group" in "build"). A new
// group is one more line here. buildMenuFor(place) is the panel's list there
// (groups, each with its buildings in table order); keys 1-9 pick in that order.
const BUILD_GROUPS = {
  structure: 'Structure',
  furniture: 'Furniture',
  production: 'Production',
  defence: 'Defence',
};
function buildMenuFor(place) {
  const kinds = BUILDABLE.filter((kind) => placeSeverity(TILES[kind].build, place) > 0);
  return menuGroups(BUILD_GROUPS, kinds.map((kind) => [kind, TILES[kind].build.group]));
}
