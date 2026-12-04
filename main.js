// =====================================================================
//  Historia - a tiny colony sim
//  It opens on a start screen where you pick a place and an era.
//  A map of grass, trees and berry bushes with three villagers.
//  Arrow keys or WASD move the camera; the mouse wheel zooms.
//  Left-click a villager to see their name and food bar. Then:
//    - right-click grass to send them there (they walk around obstacles)
//    - right-click a tree to have them chop it down for wood
//    - right-click a berry bush to have them harvest it; they carry the
//      berries to the food stockpile in the middle of the map
//  Hungry villagers walk to the stockpile and eat on their own,
//  as long as there's food stored there.
// =====================================================================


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
const PLACES = {
  england: {
    name: 'England', description: 'Green fields and woods',
    groundName: 'Grass', groundColors: [0x5fa84f, 0x58a048], leafColor: 0x2e6b2e,
    treeChance: 0.12, bushChance: 0.04,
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

// ----- SAVING -----
// A save is plain data (numbers, text, lists), never Phaser objects. See
// ColonyScene.makeSaveData() for what's in it. If the format of a save
// changes, raise SAVE_VERSION, so old saves are refused instead of breaking.
const SAVE_VERSION = 1;
const SAVE_KEY = 'historia-save-1';   // the one save slot

// Each map tile is saved as one letter, so the whole map is just text.
const TILE_LETTERS = { grass: 'g', tree: 't', bush: 'b', emptyBush: 'e', blueprint: 'p', wall: 'w' };
const LETTER_TILES = { g: 'grass', t: 'tree', b: 'bush', e: 'emptyBush', p: 'blueprint', w: 'wall' };

// STORAGE: the only three functions that know WHERE a save is kept. Right
// now that's the browser's "local storage" (a small notebook the browser
// keeps for this page). When the game becomes an .exe, only these three need
// to change, to read and write a real file instead.
function writeSaveText(text) {
  try {
    localStorage.setItem(SAVE_KEY, text);
    return true;
  } catch (e) {
    return false;   // the browser refused (for example, storage is full or turned off)
  }
}
function readSaveText() {
  try {
    return localStorage.getItem(SAVE_KEY);   // null if there's no save
  } catch (e) {
    return null;
  }
}
function hasSave() {
  return readSaveText() !== null;
}

// Read the save and turn its text back into data. Returns { save: ... } if
// it worked, or { error: 'a message for the player' } if it didn't.
function readSaveData() {
  const text = readSaveText();
  if (text === null) {
    return { error: 'No saved game yet' };
  }
  try {
    const save = JSON.parse(text);
    if (save.version !== SAVE_VERSION) {
      return { error: 'This save is from a different version of the game' };
    }
    return { save: save };
  } catch (e) {
    return { error: 'The saved game is damaged' };
  }
}

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree
const HARVEST_TIME = 2000;    // ms it takes to pick a berry bush (2 seconds)
const BERRIES_PER_BUSH = 5;   // food you get from each bush in a normal year
const GOOD_HARVEST_BERRIES = 8;   // ...in a good harvest year
// (In a bad year it depends on the place: see badBerries in PLACES.)

// The food stockpile: a square storage area in the middle of the map.
// Building. Walls are planned as blueprints; idle villagers build them.
const WALL_COST = 5;          // wood one wall needs
const BUILD_TIME = 3000;      // ms it takes to build one wall (3 seconds)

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
//   duration: how long the job takes, in ms
//   going / doing: what the villager panel says while walking there / working
const JOBS = {
  chop:    { tile: 'tree', duration: CHOP_TIME,    going: 'Going to chop',    doing: 'Chopping' },
  harvest: { tile: 'bush', duration: HARVEST_TIME, going: 'Going to harvest', doing: 'Harvesting' },
  build:   { tile: 'blueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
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

// Draw one item (a stack in the stockpile, or a counter icon) centered at
// (cx, cy), with the Graphics pen "g". type is 'food' or 'wood'.
// Both the stockpile and the counters use this, so they always look the same.
function drawItemIcon(g, type, cx, cy) {
  if (type === 'food') {
    // A little pile of berries: three red circles with dark outlines.
    g.fillStyle(0xc0392b);
    g.lineStyle(1, 0x5a1a12);
    for (const p of [{ x: -4, y: 3 }, { x: 4, y: 3 }, { x: 0, y: -3 }]) {
      g.fillCircle(cx + p.x, cy + p.y, 4);
      g.strokeCircle(cx + p.x, cy + p.y, 4);
    }
  } else if (type === 'wood') {
    // Two brown logs, one on top of the other, with lighter cut ends.
    for (const y of [cy + 1, cy - 5]) {
      g.fillStyle(0x8b5a2b);
      g.fillRect(cx - 9, y, 16, 5);
      g.fillStyle(0xd9a066);
      g.fillCircle(cx + 7, y + 2.5, 2.5);
    }
  }
}

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
const VILLAGERS = [
  { name: 'Ada',  color: 0xe74c3c }, // red
  { name: 'Bram', color: 0x3498db }, // blue
  { name: 'Cora', color: 0xf1c40f }, // yellow
];


// ---------------------------------------------------------------------
//  THE START SCREEN - choose a place and an era, then click Start
// ---------------------------------------------------------------------
class StartScene extends Phaser.Scene {

  constructor() {
    super('Start');
  }

  create() {
    // What's chosen right now. These are keys of PLACES and ERAS.
    this.chosenPlace = 'england';
    this.chosenEra = 'medieval';

    const centerX = VIEW_WIDTH / 2;

    // Title and subtitle.
    this.add.text(centerX, 80, 'HISTORIA', {
      fontFamily: 'Georgia', fontSize: '56px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(centerX, 135, 'Found your village', {
      fontFamily: 'Georgia', fontSize: '22px', color: '#cccccc',
    }).setOrigin(0.5);

    // A row of buttons for the place, and the chosen place's description.
    this.add.text(centerX, 200, 'Place', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.placeButtons = this.makeButtonRow(PLACES, 235, (key) => {
      this.chosenPlace = key;
      this.showChoices();
    });
    this.placeDescription = this.add.text(centerX, 280, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#aaaaaa', fontStyle: 'italic',
    }).setOrigin(0.5);

    // A row of buttons for the era. The label shows the starting year.
    this.add.text(centerX, 330, 'Era', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.eraButtons = this.makeButtonRow(ERAS, 365, (key) => {
      this.chosenEra = key;
      this.showChoices();
    });

    // The Start button. It saves the choice in the registry (the shared
    // notebook every scene can read) and switches to the colony.
    const startButton = this.add.text(centerX, 460, 'Start', {
      fontFamily: 'Arial', fontSize: '26px', color: '#000000', fontStyle: 'bold',
      backgroundColor: '#2ecc71', padding: { x: 30, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    startButton.on('pointerdown', () => {
      this.registry.set('place', this.chosenPlace);
      this.registry.set('era', this.chosenEra);
      // scene.start closes this scene and starts the colony.
      this.scene.start('Colony');
    });

    // Load saved game: start the colony from the save instead. Greyed out
    // when there's no save yet.
    const canLoad = hasSave();
    const loadButton = this.add.text(centerX, 520, 'Load saved game', {
      fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
      color: canLoad ? '#ffffff' : '#777777',
      backgroundColor: canLoad ? '#2c3e50' : '#222222', padding: { x: 16, y: 6 },
    }).setOrigin(0.5);
    const loadMessage = this.add.text(centerX, 552, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ff6b6b',
    }).setOrigin(0.5);
    if (canLoad) {
      loadButton.setInteractive({ useHandCursor: true });
      loadButton.on('pointerdown', () => {
        const result = readSaveData();
        if (result.error) {
          loadMessage.setText(result.error);   // for example a save from an old version
        } else {
          this.scene.start('Colony', { save: result.save });
        }
      });
    }

    this.showChoices();
  }

  // Make a centered row of buttons, one for each entry in "options" (PLACES
  // or ERAS). Clicking one calls onChoose with its key ('egypt', 'ancient'...).
  makeButtonRow(options, y, onChoose) {
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 12, y: 6 },
    };
    // Make the buttons in a row first, then center the whole row
    // (the same trick as the speed buttons).
    let x = 0;
    const buttons = Object.keys(options).map((key) => {
      const option = options[key];
      // Eras show their year too: "Medieval (1200 AD)".
      const label = option.startYear !== undefined
        ? option.name + ' (' + formatYear(option.startYear) + ')'
        : option.name;
      const button = this.add.text(x, y, label, buttonStyle)
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => onChoose(key));
      x += button.width + 10;
      return { key: key, button: button };
    });
    const startX = VIEW_WIDTH / 2 - (x - 10) / 2;
    for (const b of buttons) {
      b.button.x += startX;
    }
    return buttons;
  }

  // Color the chosen buttons yellow and the rest gray, and show the
  // description of the chosen place.
  showChoices() {
    const paint = (buttons, chosenKey) => {
      for (const b of buttons) {
        if (b.key === chosenKey) {
          b.button.setBackgroundColor('#f1c40f').setColor('#000000');
        } else {
          b.button.setBackgroundColor('#444444').setColor('#ffffff');
        }
      }
    };
    paint(this.placeButtons, this.chosenPlace);
    paint(this.eraButtons, this.chosenEra);
    this.placeDescription.setText(PLACES[this.chosenPlace].description);
  }
}


// ---------------------------------------------------------------------
//  THE COLONY - Phaser calls create() once, then update() every frame
// ---------------------------------------------------------------------
class ColonyScene extends Phaser.Scene {

  constructor() {
    super('Colony');   // the scene's name, so other code can refer to it
  }

  // "data" is whatever was passed when this scene was started. When loading
  // a saved game it's { save: ... }, and everything is built from the save
  // instead of randomly. (For a new game, data.save is missing.)
  create(data) {
    const save = data && data.save;

    // Things that must start fresh, even when the scene is restarted to load
    // a game (a restarted scene keeps its old fields otherwise).
    this.gameOver = save ? save.gameOver : false;
    this.pendingEvent = null;   // a banner to show once the UI is ready
    this.nextVillagerId = save ? save.nextVillagerId : 1;
    // Picked bushes counting down to growing their berries back: a plain
    // list like [{ x: 5, y: 3, timeLeft: 42000 }] (see regrowLater).
    this.regrowing = save ? save.regrowing.map((r) => ({ x: r.x, y: r.y, timeLeft: r.timeLeft })) : [];

    // Registry listeners and keyboard keys outlive a scene restart, so
    // remove them when this scene shuts down (see listen()).
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A loaded game remembers its own place and era.
    if (save) {
      this.registry.set('place', save.place);
      this.registry.set('era', save.era);
    }

    // The place chosen on the start screen. It decides what the land looks
    // like. (If there's no choice, for example while testing, use England.)
    this.place = PLACES[this.registry.get('place')] || PLACES.england;

    // Where the food stockpile is: its top-left tile and its size, in the
    // middle of the map. (We need this before making the map, so the map
    // can keep this area clear of trees and bushes.)
    const midX = Math.floor(MAP_WIDTH / 2);
    const midY = Math.floor(MAP_HEIGHT / 2);
    const half = Math.floor(STOCKPILE_SIZE / 2);   // 1 for a 3 x 3 stockpile
    this.stockpile = {
      x: midX - half,
      y: midY - half,
      size: STOCKPILE_SIZE,
    };

    // The grid of 'grass' / 'tree' / 'bush'...: random for a new game, or
    // turned back from letters for a loaded one.
    this.map = save ? this.mapFromLetters(save.map) : this.makeMap();
    // How the map gets on screen:
    //  - mapGraphics is a drawing pen. It's NOT shown directly, because a big
    //    drawing gets redrawn every frame, and that's slow for 4,800 tiles.
    //  - mapPicture is like a photo. We draw with the pen once, take a photo
    //    of the result, and only the photo is shown. That's fast. When a tree
    //    or bush is used up, drawMap() redraws and retakes the photo.
    this.mapGraphics = this.make.graphics({}, false);   // false = not shown
    this.mapPicture = this.add.renderTexture(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)
      .setOrigin(0, 0);         // position it by its top-left corner
    this.drawMap();              // paint it on screen

    // A small "Stockpile" label just above the stockpile area.
    this.add.text(this.stockpile.x * TILE_SIZE + 2, this.stockpile.y * TILE_SIZE - 2,
      'Stockpile', {
        fontFamily: 'Arial', fontSize: '10px', color: '#ffffff',
        stroke: '#3a2a18', strokeThickness: 3,   // a dark edge, readable on any ground
      })
      .setOrigin(0, 1)   // anchor at its bottom-left corner
      .setDepth(3);

    // What's stored, drawn as stacks on the stockpile tiles (see
    // drawStockpile). A pen for the shapes, and one number label per tile.
    this.stockGraphics = this.add.graphics().setDepth(2);
    this.stockNumbers = [];
    for (const tile of this.stockpileTiles()) {
      const number = this.add.text(
        (tile.x + 1) * TILE_SIZE - 2, (tile.y + 1) * TILE_SIZE - 1, '', {
          fontFamily: 'Arial', fontSize: '10px', color: '#ffffff', fontStyle: 'bold',
          stroke: '#000000', strokeThickness: 3,
        })
        .setOrigin(1, 1)   // bottom-right corner of the tile
        .setDepth(3);
      this.stockNumbers.push(number);
    }

    // The villagers: the usual three for a new game, or the saved ones.
    this.villagers = this.makeVillagers(save ? save.villagers : null);

    // The village's wood and stored food. We write them in the "registry",
    // a shared notebook that every scene can read. The UI scene shows them.
    this.wood = save ? save.wood : 0;
    this.registry.set('wood', this.wood);
    this.storedFood = save ? save.storedFood : 0;
    this.registry.set('storedFood', this.storedFood);

    // Whenever stored food or wood changes (a delivery, a meal), redraw the
    // stacks on the stockpile. Listening to the registry means we don't have
    // to remember to call drawStockpile() everywhere food or wood changes.
    this.listen('storedFood', () => this.drawStockpile());
    this.listen('wood', () => this.drawStockpile());
    this.drawStockpile();

    // The calendar. The village is founded on day 1 of spring, in the
    // starting year of the chosen era. "timeToday" counts how much of the
    // current day has passed, in ms. The UI shows the date (see dateText).
    const era = ERAS[this.registry.get('era')] || ERAS.medieval;
    this.calendar = save
      ? { day: save.calendar.day, season: save.calendar.season,
          year: save.calendar.year, timeToday: save.calendar.timeToday }
      : { day: 1, season: 0, year: era.startYear, timeToday: 0 };
    this.registry.set('date', this.dateText());

    // This year's harvest: 'good', 'normal' or 'bad'. The first year starts
    // normal; on the first day of each summer a new one is rolled.
    this.harvest = save ? save.harvest : 'normal';
    this.registry.set('harvest', this.harvest);

    // Game speed: 0 = paused, 1 = normal, 2 = double, 3 = triple.
    // lastSpeed remembers the speed to go back to when you unpause.
    this.lastSpeed = 1;
    this.setSpeed(save ? save.lastSpeed : 1);

    // Start the UI scene: a see-through layer on top of the game for
    // things that stay put on screen (the counters, the controls help).
    this.scene.launch('UI');

    // ----- CAMERA -----
    const cam = this.cameras.main;
    // The camera can't move past the edges of the map.
    cam.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
    // Start looking at the middle of the map, where the villagers are.
    cam.centerOn(MAP_WIDTH * TILE_SIZE / 2, MAP_HEIGHT * TILE_SIZE / 2);

    // Keyboard: the arrow keys, plus W A S D.
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');

    // Space bar: pause, or resume if already paused. ("cursors" from
    // createCursorKeys() includes the space bar too.) 'down' runs once
    // each time the key is pressed.
    this.cursors.space.on('down', () => this.togglePause());

    // Number keys 1, 2, 3: select that villager and slide the camera to
    // them, just like clicking their row in the panel. Key 1 is whoever is
    // FIRST in the list right now, key 2 the second, and so on. (So if
    // someone dies, the keys still match the numbers in the panel.)
    const numberKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    numberKeys.forEach((keyName, i) => {
      this.input.keyboard.addKey(keyName).on('down', () => {
        const villager = this.villagers[i];
        if (villager) {   // nobody in that slot (any more): do nothing
          this.select(villager);
          this.panTo(villager);
        }
      });
    });

    // Mouse wheel: zoom in and out. "deltaY" is how far the wheel turned:
    // positive when you roll it toward you (zoom out), negative away (zoom in).
    this.input.on('wheel', (pointer, objectsUnderPointer, deltaX, deltaY) => {
      const newZoom = cam.zoom - deltaY * 0.001;
      // Clamp = keep the number between MIN_ZOOM and MAX_ZOOM.
      cam.setZoom(Phaser.Math.Clamp(newZoom, MIN_ZOOM, MAX_ZOOM));
    });

    // Things used to show who is selected (hidden until a click).
    this.selected = null;
    this.following = null;   // the villager the camera is locked onto (if any)
    this.selectionRing = this.add.circle(0, 0, 14)   // no fill = just a ring
      .setStrokeStyle(2, 0xffffff)
      .setVisible(false);
    this.nameLabel = this.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#000000aa',          // see-through black box
      padding: { x: 4, y: 2 },
    })
      .setOrigin(0.5, 1)                     // anchor at bottom-center
      .setDepth(10)                          // draw on top of everything
      .setVisible(false);

    // The selected villager's food bar, shown just below them: a dark
    // background, with a colored bar on top that gets shorter as they get
    // hungry. Origin (0, 0.5) means "measured from the left edge", so
    // shrinking the bar keeps it lined up on the left.
    this.foodBarBack = this.add.rectangle(0, 0, 30, 5, 0x000000, 0.6)
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setVisible(false);
    this.foodBar = this.add.rectangle(0, 0, 30, 5, 0x2ecc71)
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    // ...and their health bar just below that, in pink. Same idea.
    this.healthBarBack = this.add.rectangle(0, 0, 30, 5, 0x000000, 0.6)
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setVisible(false);
    this.healthBar = this.add.rectangle(0, 0, 30, 5, HEALTH_COLOR)
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);

    // Stop the browser's own right-click menu from popping up over the game,
    // because we use right-click for orders.
    this.input.mouse.disableContextMenu();

    // This runs on every mouse click anywhere in the game.
    // "objectsUnderPointer" is the list of clickable things under the mouse.
    this.input.on('pointerdown', (pointer, objectsUnderPointer) => {
      // Clicks on the villager panel (top-right) are handled by the UI
      // scene. Ignore them here, so they don't also deselect or give orders.
      if (this.scene.get('UI').isOverUI(pointer.x, pointer.y)) {
        return;
      }

      // In build mode, clicks place or remove wall blueprints instead.
      if (this.buildMode) {
        this.buildModeClick(pointer);
        return;
      }

      // RIGHT-click: give the selected villager an order.
      if (pointer.rightButtonDown()) {
        if (this.selected) {
          // Turn the mouse position into a tile position. pointer.x/y is where
          // the mouse is in the game WINDOW. Because the camera may be moved
          // or zoomed, we ask the camera where that is ON THE MAP.
          const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
          const tileX = Math.floor(world.x / TILE_SIZE);
          const tileY = Math.floor(world.y / TILE_SIZE);

          // What kind of order is it? Depends on what was clicked.
          let type = 'move';                                     // grass: walk there
          if (this.isTile(tileX, tileY, 'tree')) {
            type = 'chop';                                       // a tree: chop it
          } else if (this.isTile(tileX, tileY, 'bush')) {
            type = 'harvest';                                    // a bush: pick berries
          }
          const order = { type: type, x: tileX, y: tileY };

          if (pointer.event.shiftKey) {
            // SHIFT held: add it to the end of the villager's queue.
            this.queueOrder(this.selected, order);
          } else {
            // Plain right-click: forget the queue and do this right now.
            this.clearQueue(this.selected);
            this.startOrder(this.selected, order);
          }
        }
        return; // right-clicks never change the selection
      }

      // LEFT-click on empty ground (not on a villager): clear the selection.
      if (objectsUnderPointer.length === 0) {
        this.select(null);
      }
    });

    // ----- BUILD MODE -----
    // B turns build mode on and off; Esc turns it off.
    this.buildMode = false;
    this.registry.set('buildMode', false);   // the UI shows a sign while it's on
    this.input.keyboard.addKey('B').on('down', () => this.setBuildMode(!this.buildMode));
    this.input.keyboard.addKey('ESC').on('down', () => this.setBuildMode(false));

    // Dragging: while a mouse button is held down in build mode, every tile
    // the mouse moves over gets a blueprint (or loses one).
    this.input.on('pointermove', (pointer) => {
      if (this.buildMode && pointer.isDown && !this.scene.get('UI').isOverUI(pointer.x, pointer.y)) {
        this.buildModeClick(pointer);
      }
    });

    // ----- A LOADED GAME: put the camera and selection back -----
    if (save) {
      cam.setZoom(save.camera.zoom);
      cam.setScroll(save.camera.scrollX, save.camera.scrollY);
      // Saved as villager IDs (not the villagers themselves): find them again.
      const byId = (id) => this.villagers.find((v) => v.id === id) || null;
      if (byId(save.selectedId)) {
        this.select(byId(save.selectedId));
      }
      if (byId(save.followingId)) {
        this.toggleFollow(byId(save.followingId));
      }
    }

    // Get every villager going. A new villager starts with a little rest;
    // a loaded one carries on from its saved state: nextAction() looks at
    // its path, job, build, what it carries and its hunger, and picks up
    // where it left off.
    for (const villager of this.villagers) {
      if (save) {
        this.nextAction(villager);
      } else {
        this.waitThenStep(villager);
      }
    }

    // After loading: pause, and tell the player (the UI scene shows this
    // banner as soon as it's ready). OK carries on at the saved speed.
    if (save) {
      if (this.gameOver) {
        this.pendingEvent = { title: 'Your village is gone',
          text: 'Nobody is left in this saved game. Reload the page to start again.', final: true };
      } else {
        this.pendingEvent = { title: 'Game loaded',
          text: 'Your village, ' + this.dateText() + '.\n\nClick OK to carry on.' };
      }
      this.setSpeed(0);
    }
  }

  // Listen for a change in the registry (the shared notebook), and stop
  // listening when this scene shuts down. (The registry outlives scenes, so
  // without this, loading a game would leave old listeners behind, and they
  // would run twice.)
  listen(key, fn) {
    this.registry.events.on('changedata-' + key, fn);
    this.events.once('shutdown', () => this.registry.events.off('changedata-' + key, fn));
  }

  // ----- SAVE AND LOAD -----
  // Make a snapshot of the game as plain data: only numbers, text, true/false,
  // lists and simple objects, never Phaser objects. Anything that points at
  // something else is saved as an ID: villagers by their id number, tiles by
  // their x and y.
  makeSaveData() {
    const tile = (t) => (t ? { x: t.x, y: t.y } : null);
    const cam = this.cameras.main;
    return {
      version: SAVE_VERSION,
      place: this.registry.get('place') || 'england',
      era: this.registry.get('era') || 'medieval',
      // The map as 60 lines of 80 letters (see TILE_LETTERS).
      map: this.map.map((row) => row.map((kind) => TILE_LETTERS[kind]).join('')),
      regrowing: this.regrowing.map((r) => ({ x: r.x, y: r.y, timeLeft: r.timeLeft })),
      storedFood: this.storedFood,
      wood: this.wood,
      calendar: {
        day: this.calendar.day, season: this.calendar.season,
        year: this.calendar.year, timeToday: this.calendar.timeToday,
      },
      harvest: this.harvest,
      lastSpeed: this.lastSpeed,
      gameOver: this.gameOver,
      nextVillagerId: this.nextVillagerId,
      // Only the living (the dead are already off the list), in panel order.
      villagers: this.villagers.map((v) => ({
        id: v.id, name: v.name, color: v.color,
        tileX: v.tileX, tileY: v.tileY,
        food: v.food, health: v.health,
        carrying: v.carrying, carryingWood: v.carryingWood,
        hasOrder: v.hasOrder, orderTarget: tile(v.orderTarget),
        path: v.path.map(tile),
        job: v.job ? { type: v.job.type, x: v.job.x, y: v.job.y } : null,
        buildTarget: tile(v.buildTarget),
        queue: v.queue.map((o) => ({ type: o.type, x: o.x, y: o.y })),
      })),
      selectedId: this.selected ? this.selected.id : null,
      followingId: this.following ? this.following.id : null,
      camera: { scrollX: cam.scrollX, scrollY: cam.scrollY, zoom: cam.zoom },
    };
  }

  // Save button: snapshot -> text -> storage.
  saveGame() {
    const ui = this.scene.get('UI');
    if (this.gameOver) {
      ui.showNote('Nothing to save: the village is gone');
      return;
    }
    const ok = writeSaveText(JSON.stringify(this.makeSaveData()));
    ui.showNote(ok ? 'Game saved' : 'Could not save (the browser refused)');
  }

  // Load button: storage -> text -> data, then restart this scene with it,
  // so create() builds everything from the save.
  loadGame() {
    const result = readSaveData();
    if (result.error) {
      this.scene.get('UI').showNote(result.error);
      return;
    }
    this.scene.stop('UI');                       // create() starts it again
    this.scene.restart({ save: result.save });
  }

  // Turn the saved letters back into the map grid.
  mapFromLetters(lines) {
    return lines.map((line) => line.split('').map((letter) => LETTER_TILES[letter]));
  }

  // Turn build mode on or off.
  setBuildMode(on) {
    this.buildMode = on;
    this.registry.set('buildMode', on);
  }

  // In build mode: the left button places a wall blueprint on the tile under
  // the mouse, the right button removes one.
  buildModeClick(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tileX = Math.floor(world.x / TILE_SIZE);
    const tileY = Math.floor(world.y / TILE_SIZE);
    if (pointer.rightButtonDown()) {
      this.removeBlueprint(tileX, tileY);
    } else {
      this.placeBlueprint(tileX, tileY);
    }
  }

  // Plan a wall at (x, y). Only on open ground, and not in the stockpile.
  placeBlueprint(x, y) {
    if (this.isTile(x, y, 'grass') && !this.isInStockpile(x, y)) {
      this.map[y][x] = 'blueprint';
      this.drawMap();
    }
  }

  // Take back a wall blueprint at (x, y). (Anyone on their way to build it
  // will notice it's gone and give up; see continueBuild.)
  removeBlueprint(x, y) {
    if (this.isTile(x, y, 'blueprint')) {
      this.map[y][x] = 'grass';
      this.drawMap();
    }
  }

  // Phaser gives update() two numbers: "time" (ms since the game started)
  // and "delta" (ms since the last frame, about 16 at 60 frames a second).
  update(time, delta) {
    this.moveCamera(delta);

    // Time passes on the calendar, at the game speed (stopped while paused).
    // Once a full day has gone by, it's the next day.
    this.calendar.timeToday += delta * this.speed;
    while (this.calendar.timeToday >= DAY_LENGTH) {
      this.calendar.timeToday -= DAY_LENGTH;
      this.nextDay();
    }

    // Picked bushes count down to growing their berries back.
    this.updateRegrowing(delta);

    // Everyone gets a little hungrier every frame. Over HUNGER_DRAIN_TIME
    // these little bits add up to 100, from full to empty.
    // ([...this.villagers] is a copy of the list, because someone might die
    // during this loop, and that removes them from the real list.)
    for (const villager of [...this.villagers]) {
      // (Multiplied by the game speed: no hunger while paused, and faster
      // hunger at 2x or 3x.)
      villager.food -= (delta * this.speed / HUNGER_DRAIN_TIME) * 100;
      if (villager.food < 0) {
        villager.food = 0;   // can't go below empty
      }

      // Health: starving hurts, a little every frame. Otherwise (once they've
      // eaten) they slowly heal. Same speed maths as hunger.
      if (this.isStarving(villager)) {
        this.hurt(villager, (delta * this.speed / HEALTH_LOSS_TIME) * 100, 'starvation');
        if (villager.dead) {
          continue;   // they've just died: nothing more to do for them
        }
      } else {
        this.heal(villager, (delta * this.speed / HEALTH_RECOVER_TIME) * 100);
      }

      // A starving villager gets a red outline, so you can spot them
      // without selecting them. Otherwise the outline is dark gray.
      if (this.isStarving(villager)) {
        villager.circle.setStrokeStyle(2, 0xff0000);
      } else {
        villager.circle.setStrokeStyle(2, 0x222222);
      }

      // The red "carrying berries" dot follows the villager, just above
      // and to the right of them, and only shows while they carry some.
      villager.carryDot.setPosition(villager.circle.x + 8, villager.circle.y - 8);
      villager.carryDot.setVisible(villager.carrying > 0);
      // The brown "carrying wood" square: the same, but above-left.
      villager.woodDot.setPosition(villager.circle.x - 8, villager.circle.y - 8);
      villager.woodDot.setVisible(villager.carryingWood > 0);
    }

    // If someone is selected, move the ring, name and food bar to wherever
    // that villager is right now, and show how full they are.
    if (this.selected) {
      const circle = this.selected.circle;
      this.selectionRing.setPosition(circle.x, circle.y);
      this.nameLabel.setPosition(circle.x, circle.y - 16);
      this.foodBarBack.setPosition(circle.x - 15, circle.y + 17);
      this.foodBar.setPosition(circle.x - 15, circle.y + 17);

      // The name says "(starving)" while they're starving. (Phaser only
      // redraws the text when it actually changes, so this is cheap.)
      if (this.isStarving(this.selected)) {
        this.nameLabel.setText(this.selected.name + ' (starving)');
      } else {
        this.nameLabel.setText(this.selected.name);
      }

      // Bar length: food 100 = full width, 50 = half width, 0 = nothing.
      const food = this.selected.food;
      this.foodBar.scaleX = food / 100;
      this.foodBar.setFillStyle(foodColor(food));

      // The health bar, just below the food bar.
      this.healthBarBack.setPosition(circle.x - 15, circle.y + 23);
      this.healthBar.setPosition(circle.x - 15, circle.y + 23);
      this.healthBar.scaleX = this.selected.health / 100;
    }
  }


  // Move the camera while arrow keys or WASD are held down.
  moveCamera(delta) {
    const cam = this.cameras.main;
    // Distance to move this frame. "delta / 1000" turns milliseconds into
    // seconds. We divide by the zoom so that, zoomed in or out, the camera
    // seems to move at the same speed on screen.
    const distance = CAMERA_SPEED * (delta / 1000) / cam.zoom;

    // Pressing any camera key unlocks the camera from a followed villager.
    const anyKey = this.cursors.left.isDown || this.cursors.right.isDown ||
      this.cursors.up.isDown || this.cursors.down.isDown ||
      this.wasd.A.isDown || this.wasd.D.isDown || this.wasd.W.isDown || this.wasd.S.isDown;
    if (anyKey) {
      this.stopFollowing();
    }

    if (this.cursors.left.isDown || this.wasd.A.isDown)  { cam.scrollX -= distance; }
    if (this.cursors.right.isDown || this.wasd.D.isDown) { cam.scrollX += distance; }
    if (this.cursors.up.isDown || this.wasd.W.isDown)    { cam.scrollY -= distance; }
    if (this.cursors.down.isDown || this.wasd.S.isDown)  { cam.scrollY += distance; }
    // (The camera's bounds stop it from going past the map edges.)
  }

  // ----- GAME SPEED -----

  // Set the game speed: 0 = paused, 1 = normal, 2 = double, 3 = triple.
  // Phaser has a "timeScale" for its timers (this.time: rests, berry
  // regrowth) and its animations (this.tweens: walking, work bars).
  // Setting both to 2 makes everything happen twice as fast, and 0 freezes
  // it all. The camera doesn't use either, so it keeps working while paused.
  setSpeed(speed) {
    if (this.gameOver) {
      speed = 0;   // everyone has died: the game stays paused
    }
    this.speed = speed;
    if (speed > 0) {
      this.lastSpeed = speed;   // remember it for unpausing
    }
    this.time.timeScale = speed;
    this.tweens.timeScale = speed;
    this.registry.set('speed', speed);   // the UI highlights the right button
  }

  // ----- CALENDAR -----
  // Move the calendar on by one day. After the last day of a season comes
  // day 1 of the next season, and after winter comes spring of a new year.
  nextDay() {
    const c = this.calendar;
    c.day += 1;
    if (c.day > DAYS_PER_SEASON) {
      c.day = 1;
      c.season += 1;
      if (c.season >= SEASONS.length) {
        c.season = 0;                // back to spring...
        c.year = nextYear(c.year);   // ...of the next year
      }
    }
    this.registry.set('date', this.dateText());   // the UI shows it

    // The first day of summer: time to find out how this year's harvest is.
    if (c.day === 1 && SEASONS[c.season] === 'Summer') {
      this.rollHarvest();
    }
  }

  // ----- EVENTS -----
  // The harvest event: roll a good, normal or bad year, using the chances
  // of the place the village is in, and tell the player.
  rollHarvest() {
    const h = this.place.harvest;
    const roll = Math.random();
    if (roll < h.goodChance) {
      this.setHarvest('good');
    } else if (roll < h.goodChance + h.badChance) {
      this.setHarvest('bad');
    } else {
      this.setHarvest('normal');
    }
  }

  // Make this year's harvest 'good', 'normal' or 'bad', and announce it.
  // (rollHarvest picks one at random; the dev tools can pick one directly.)
  setHarvest(kind) {
    const h = this.place.harvest;
    this.harvest = kind;
    this.registry.set('harvest', this.harvest);   // the UI shows it

    const titles = { good: 'A good harvest!', normal: 'An ordinary harvest', bad: 'A bad harvest!' };
    const count = this.berriesPerBush();
    const berries = count + (count === 1 ? ' berry' : ' berries') + ' per bush this year.';
    this.showEvent(titles[this.harvest], h[this.harvest] + '\n\n' + berries);
  }

  // ----- DEV TOOLS -----
  // Shortcuts for testing, used by the dev panel (press ` to open it).

  // Jump to the start of the next day.
  devNextDay() {
    this.calendar.timeToday = 0;
    this.nextDay();
  }

  // Jump to day 1 of the next season (one day at a time, so everything that
  // happens on a new day, like the summer harvest, still happens).
  devNextSeason() {
    do {
      this.devNextDay();
    } while (this.calendar.day !== 1);
  }

  // Add (or, with a negative amount, take away) stored food or wood.
  devAddStock(type, amount) {
    if (type === 'food') {
      this.storedFood = Math.max(0, this.storedFood + amount);
      this.registry.set('storedFood', this.storedFood);
    } else {
      this.wood = Math.max(0, this.wood + amount);
      this.registry.set('wood', this.wood);
    }
  }

  // Set the food bar of the selected villager (or everyone, if nobody is
  // selected): 100 = full, 25 = hungry, 0 = starving.
  devSetHunger(level) {
    const who = this.selected ? [this.selected] : this.villagers;
    for (const villager of who) {
      villager.food = level;
    }
  }

  // Set the health of the selected villager (or everyone, if nobody is
  // selected). 0 kills them, through the normal hurt(), so the banner shows.
  devSetHealth(level) {
    const who = this.selected ? [this.selected] : [...this.villagers];
    for (const villager of who) {
      if (level <= 0) {
        this.hurt(villager, villager.health, 'mysterious causes (dev tools)');
      } else {
        villager.health = level;
      }
    }
  }

  // Every picked bush gets its berries back right now (and nobody is
  // waiting to regrow any more).
  devRegrowAll() {
    this.regrowing = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.map[y][x] === 'emptyBush') {
          this.map[y][x] = 'bush';
        }
      }
    }
    this.drawMap();
  }

  // How many berries one bush gives right now, depending on the harvest.
  berriesPerBush() {
    if (this.harvest === 'good') {
      return GOOD_HARVEST_BERRIES;
    } else if (this.harvest === 'bad') {
      return this.place.harvest.badBerries;
    }
    return BERRIES_PER_BUSH;
  }

  // Announce an event: pause the game and show a banner with the news.
  // The game carries on when the player clicks OK (or presses Space, or
  // picks a speed).
  // If "final" is true (everyone has died), there's no OK button: the game
  // stays paused for good.
  showEvent(title, text, final) {
    this.setSpeed(0);
    this.scene.get('UI').showBanner(title, text, final);
  }

  // Is it winter right now? (Then berries don't grow back.)
  isWinter() {
    return SEASONS[this.calendar.season] === 'Winter';
  }

  // The date as text, for example "Spring, Day 3, 1200 AD".
  dateText() {
    const c = this.calendar;
    return SEASONS[c.season] + ', Day ' + c.day + ', ' + formatYear(c.year);
  }

  // Space bar: pause, or go back to the speed we had before pausing.
  togglePause() {
    if (this.speed === 0) {
      this.setSpeed(this.lastSpeed);
    } else {
      this.setSpeed(0);
    }
  }

  // Smoothly slide the camera over to a villager (used by the panel).
  panTo(villager) {
    this.stopFollowing();
    // pan(x, y, time in ms, easing): "Sine.easeInOut" starts slow, speeds
    // up, and slows down again at the end, so it feels smooth.
    this.cameras.main.pan(villager.circle.x, villager.circle.y, 600, 'Sine.easeInOut');
  }

  // Lock the camera onto a villager, or unlock it if it's already on them.
  toggleFollow(villager) {
    if (this.following === villager) {
      this.stopFollowing();
    } else {
      this.following = villager;
      // startFollow keeps the camera centered on this object as it moves.
      // The two 0.1s make the camera glide after it instead of jerking.
      this.cameras.main.startFollow(villager.circle, true, 0.1, 0.1);
    }
  }

  // Unlock the camera (if it's following someone).
  stopFollowing() {
    if (this.following) {
      this.cameras.main.stopFollow();
      this.following = null;
    }
  }


  // ----- MAP ----------------------------------------------------------

  // Make a 2D array: map[y][x] is 'grass', 'tree' or 'bush'.
  // (Later, harvested bushes become 'emptyBush' until their berries grow back.)
  makeMap() {
    const map = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Math.random() gives a number from 0 to 1. In England, below 0.12
        // is a tree (12%), from 0.12 to 0.16 is a bush (4%), the rest is
        // open ground. Other places have other chances (see PLACES).
        // 'grass' means open ground you can walk on, even if it's sand.
        // The stockpile area is always open, so villagers can walk on it.
        const roll = Math.random();
        const treeChance = this.place.treeChance;
        const bushChance = this.place.bushChance;
        if (this.isInStockpile(x, y)) {
          row.push('grass');
        } else if (roll < treeChance) {
          row.push('tree');
        } else if (roll < treeChance + bushChance) {
          row.push('bush');
        } else {
          row.push('grass');
        }
      }
      map.push(row);
    }
    return map;
  }

  // Paint every tile. We wipe the old picture first (clear), so calling
  // this again after a tree or bush is used up shows the map as it is now.
  drawMap() {
    const g = this.mapGraphics;
    g.clear();

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Turn tile position into pixel position.
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const cx = px + TILE_SIZE / 2;   // center of the tile
        const cy = py + TILE_SIZE / 2;

        // Ground under everything (grass or sand, depending on the place).
        // Two slightly different shades in a checkerboard so you can see
        // the individual tiles.
        const colors = this.place.groundColors;
        g.fillStyle((x + y) % 2 === 0 ? colors[0] : colors[1]);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        if (this.map[y][x] === 'tree') {
          // Trees: a brown trunk with a dark green round top.
          g.fillStyle(0x6b4226);           // brown
          g.fillRect(cx - 3, cy, 6, 12);
          g.fillStyle(this.place.leafColor);   // green, shade depends on the place
          g.fillCircle(cx, cy - 2, 11);
        } else if (this.map[y][x] === 'bush') {
          // Berry bushes: a low, round green bush with red berries.
          g.fillStyle(0x3d8b3d);           // bush green
          g.fillCircle(cx, cy + 2, 9);
          g.fillStyle(0xc0392b);           // berry red
          g.fillCircle(cx - 4, cy, 2);
          g.fillCircle(cx + 3, cy - 2, 2);
          g.fillCircle(cx + 1, cy + 5, 2);
        } else if (this.map[y][x] === 'emptyBush') {
          // A harvested bush: the same bush, but no berries (yet).
          g.fillStyle(0x3d8b3d);           // bush green
          g.fillCircle(cx, cy + 2, 9);
        } else if (this.map[y][x] === 'blueprint') {
          // A wall blueprint: a see-through light blue square with an edge.
          g.fillStyle(0x5dade2, 0.35);
          g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.lineStyle(1, 0x85c1e9);
          g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (this.map[y][x] === 'wall') {
          // A wooden wall: brown planks, with dark lines between them.
          g.fillStyle(0x8b5a2b);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.lineStyle(1, 0x5a3a1a);
          for (let i = 1; i < 4; i++) {
            g.lineBetween(px, py + i * 8, px + TILE_SIZE, py + i * 8);
          }
          g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // The food stockpile: a see-through tan square with a darker border.
    const sp = this.stockpile;
    const spPixels = sp.size * TILE_SIZE;
    g.fillStyle(0xd2b48c, 0.6);            // tan, 60% see-through
    g.fillRect(sp.x * TILE_SIZE, sp.y * TILE_SIZE, spPixels, spPixels);
    g.lineStyle(2, 0x8b6b3d);               // brown border, 2 pixels wide
    g.strokeRect(sp.x * TILE_SIZE, sp.y * TILE_SIZE, spPixels, spPixels);

    // Take the "photo": wipe the old picture and copy the new drawing onto it.
    this.mapPicture.clear();
    this.mapPicture.draw(g);
  }

  // Is tile (x, y) inside the map and of this kind ('grass', 'tree', 'bush')?
  isTile(x, y, kind) {
    const insideMap = x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT;
    return insideMap && this.map[y][x] === kind;
  }

  // Is tile (x, y) part of the food stockpile?
  isInStockpile(x, y) {
    const sp = this.stockpile;
    return x >= sp.x && x < sp.x + sp.size && y >= sp.y && y < sp.y + sp.size;
  }

  // Hover info: a short description of what's at map position (worldX,
  // worldY), in pixels. Villagers come first, then the tile under them.
  describeSpot(worldX, worldY) {
    // A villager close to the mouse (within half a tile of their middle)?
    for (const v of this.villagers) {
      const distance = Phaser.Math.Distance.Between(worldX, worldY, v.circle.x, v.circle.y);
      if (distance < TILE_SIZE / 2) {
        // Health is only mentioned when it isn't full, to keep it short.
        const health = v.health < 100 ? ' (health ' + Math.floor(v.health) + '%)' : '';
        return v.name + ': ' + v.task + (this.isStarving(v) ? ' (starving)' : '') + health;
      }
    }

    // Otherwise, the tile.
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    if (this.isInStockpile(tileX, tileY)) {
      return 'Stockpile (Food: ' + this.storedFood + ', Wood: ' + this.wood + ')';
    }
    const names = {
      grass: this.place.groundName,   // 'Grass', or 'Sand' in Egypt
      tree: 'Tree',
      bush: 'Berry bush',
      emptyBush: this.isWinter() ? 'Berry bush (waiting for spring)' : 'Berry bush (regrowing)',
      blueprint: 'Wall blueprint (needs ' + WALL_COST + ' wood)',
      wall: 'Wooden wall',
    };
    return names[this.map[tileY][tileX]];
  }

  // ----- HEALTH AND DEATH -----
  // The ONE way to hurt a villager. Starving uses it now; a plague or a raid
  // can use it later. "cause" is what goes in the message if they die, like
  // 'starvation' -> "Ada has died of starvation."
  hurt(villager, amount, cause) {
    if (villager.dead) {
      return;
    }
    villager.health = Math.max(0, villager.health - amount);
    if (villager.health <= 0) {
      this.killVillager(villager, cause);
    }
  }

  // Heal a villager a bit (never above 100).
  heal(villager, amount) {
    villager.health = Math.min(100, villager.health + amount);
  }

  // A villager dies: stop everything they were doing, remove them from the
  // map and the panel, and tell the player. What they carried is lost.
  killVillager(villager, cause) {
    if (villager.dead) {
      return;
    }
    villager.dead = true;

    // Stop whatever they were doing (walking, working, resting, orders,
    // building), so no timer or animation tries to move them later.
    this.tweens.killTweensOf(villager.circle);
    this.stopWorkBar(villager);
    if (villager.waitTimer) {
      villager.waitTimer.remove();
      villager.waitTimer = null;
    }
    this.clearQueue(villager);
    this.releaseBuild(villager);   // their blueprint is free for someone else
    villager.path = [];
    villager.job = null;
    villager.carrying = 0;
    villager.carryingWood = 0;

    // Let go of them before removing their body from the map.
    if (this.selected === villager) {
      this.select(null);
    }
    if (this.following === villager) {
      this.stopFollowing();
    }
    for (const thing of [villager.circle, villager.marker, villager.workBar,
                         villager.carryDot, villager.woodDot]) {
      thing.destroy();
    }

    // Take them off the list of villagers, and redo the panel without them.
    this.villagers.splice(this.villagers.indexOf(villager), 1);
    this.scene.get('UI').rebuildVillagerPanel();

    // The news. If that was the last villager, the game is over.
    const message = villager.name + ' has died of ' + cause + '.';
    if (this.villagers.length === 0) {
      this.gameOver = true;
      this.showEvent('Your village is gone',
        message + '\n\nNobody is left. Reload the page to start again.', true);
    } else {
      this.showEvent(villager.name + ' has died', message);
    }
  }

  // Is this villager starving? That's when their food has run out (0).
  isStarving(villager) {
    return villager.food <= 0;
  }

  // Can a villager stand on this tile? On open ground ('grass'), and on a
  // wall blueprint (it's only a plan until it's built).
  isWalkable(x, y) {
    return this.isTile(x, y, 'grass') || this.isTile(x, y, 'blueprint');
  }

  // Convert a tile coordinate to the pixel at the center of that tile.
  tileCenter(tileNumber) {
    return tileNumber * TILE_SIZE + TILE_SIZE / 2;
  }


  // ----- VILLAGERS ----------------------------------------------------

  // Make the villagers: from a save ("saved" is the saved list), or else the
  // usual three from VILLAGERS, on random spots near the middle of the map.
  makeVillagers(saved) {
    if (saved) {
      return saved.map((s) => this.makeVillager(s));
    }
    return VILLAGERS.map((info) => {
      // Keep picking random tiles near the middle of the map (within 5 tiles
      // of the center) until we land on grass. The camera starts there too.
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      let x, y;
      do {
        x = Phaser.Math.Between(midX - 5, midX + 5);
        y = Phaser.Math.Between(midY - 5, midY + 5);
      } while (!this.isWalkable(x, y));

      return this.makeVillager({
        id: this.nextVillagerId++,   // a number that's theirs for good
        name: info.name, color: info.color, tileX: x, tileY: y,
        // Everyone starts a bit differently full (60 to 100), so they don't
        // all get hungry together.
        food: Phaser.Math.Between(60, 100), health: 100,
      });
    });
  }

  // Make one villager from plain data "s" (a new one, or one from a save):
  // their shapes on the map, and the object with everything about them.
  makeVillager(s) {
    const info = { name: s.name, color: s.color };
    const x = s.tileX;
    const y = s.tileY;
    {
      // The villager's body: a colored circle with a dark outline.
      const circle = this.add.circle(this.tileCenter(x), this.tileCenter(y), 10, info.color)
        .setStrokeStyle(2, 0x222222)
        .setDepth(5);

      // A ring in the villager's color, shown on the tile they've been sent to.
      const marker = this.add.circle(0, 0, 8)
        .setStrokeStyle(3, info.color)
        .setDepth(4)                 // under the villagers
        .setVisible(false);

      // A small bar shown above a tree or bush while this villager works on it.
      // Its origin is its LEFT edge, so when we stretch it (scaleX from
      // 0 to 1) it grows from left to right, like a loading bar.
      const workBar = this.add.rectangle(0, 0, 24, 4, 0xf5deb3)
        .setOrigin(0, 0.5)
        .setDepth(6)
        .setVisible(false);

      // A small red dot that shows while this villager carries berries.
      const carryDot = this.add.circle(0, 0, 4, 0xc0392b)
        .setStrokeStyle(1, 0x222222)
        .setDepth(6)
        .setVisible(false);

      // A small brown square that shows while this villager carries wood.
      const woodDot = this.add.rectangle(0, 0, 7, 7, 0x8b5a2b)
        .setStrokeStyle(1, 0x222222)
        .setDepth(6)
        .setVisible(false);

      // Everything we need to know about one villager:
      // (Anything missing from "s", as for a brand-new villager, starts
      // empty: "s.path || []" means "the saved path, or else an empty one".)
      const villager = {
        id: s.id,          // their own number, used to point at them in a save
        name: info.name,
        color: info.color,
        task: 'Wandering', // what they're doing, shown in the villager panel
        tileX: x,          // which tile they're on (or stepping onto)
        tileY: y,
        circle: circle,    // their body on screen
        marker: marker,    // where they've been told to go
        path: s.path || [],  // tiles still to walk to reach an order (empty = no order)
        waitTimer: null,   // the pause between wander steps, so we can cancel it
        job: s.job || null,  // the job to do when the path ends, like
                             // { type: 'chop', x: 5, y: 3 } (null = no job)
        workBar: workBar,  // the progress bar
        workTween: null,   // the bar's filling animation, so we can cancel a job
        food: s.food,        // 100 = full, 0 = starving
        health: s.health,    // 100 = healthy, 0 = dead (see hurt and heal)
        dead: false,         // set when they die, so nothing tries to move them again
        carrying: s.carrying || 0,          // berries they're carrying to the stockpile
        carryDot: carryDot,  // the red dot that shows they're carrying berries
        carryingWood: s.carryingWood || 0,  // wood they're carrying to the stockpile
        woodDot: woodDot,    // the brown square that shows they're carrying wood
        buildTarget: s.buildTarget || null, // the wall blueprint {x, y} they're building
        hasOrder: s.hasOrder || false,      // true while carrying out one of the player's orders
        orderTarget: s.orderTarget || null, // the tile {x, y} that order is about
        queue: [],           // orders waiting their turn (Shift + right-click),
                             // like { type: 'chop', x: 5, y: 3, marker, label }
      };

      // A loaded villager: put back their queued orders (with new rings and
      // numbers), and their marker on whatever they were heading for.
      for (const o of s.queue || []) {
        const order = { type: o.type, x: o.x, y: o.y };
        this.makeQueueMarker(villager, order);
        villager.queue.push(order);
      }
      this.renumberQueue(villager);
      let markerTile = null;
      if (villager.hasOrder) {
        markerTile = villager.orderTarget;
      } else if (villager.job) {
        markerTile = villager.job;
      } else if (villager.path.length > 0) {
        markerTile = villager.path[villager.path.length - 1];
      }
      if (markerTile) {
        marker.setPosition(this.tileCenter(markerTile.x), this.tileCenter(markerTile.y));
        marker.setVisible(true);
      }

      // Make the circle clickable. LEFT-click selects this villager.
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', (pointer) => {
        // (In build mode, clicks are for placing walls, not selecting.)
        if (pointer.leftButtonDown() && !this.buildMode) {
          this.select(villager);
        }
      });

      // (Their own loop of pause, step, pause, step... is started at the
      // end of create(), once the whole village exists.)
      return villager;
    }
  }

  // Each villager runs their own loop:
  //   waitThenStep -> takeStep -> nextAction -> waitThenStep -> takeStep -> ...
  // After every step, nextAction() decides what to do next.

  // "What should I do now?" - asked after every step and after an order.
  // The checks go in order of importance: the first one that fits wins.
  nextAction(villager) {
    if (villager.dead) {
      return;   // (just in case a timer was already on its way)
    }
    if (villager.path.length > 0) {
      // 1. Still walking somewhere: take the next step right away.
      this.takeStep(villager);
      return;
    }
    if (villager.job) {
      // 2. Arrived next to the tree or bush we were sent to: start the job.
      this.startJob(villager);
      return;
    }

    // No path and no job left, so any order we were carrying out is done.
    villager.hasOrder = false;

    if (villager.queue.length > 0 && this.startNextQueued(villager)) {
      // 3. More orders queued up: the next one has started. Get going.
      this.nextAction(villager);
    } else if (villager.buildTarget) {
      // 4. Busy building a wall: carry on with the next part of that.
      this.continueBuild(villager);
    } else if (villager.carrying > 0 || villager.carryingWood > 0) {
      // 5. Carrying berries or wood and no orders left: bring it to the stockpile.
      this.deliverGoods(villager);
    } else if (villager.food < HUNGRY_AT && this.storedFood > 0) {
      // 6. Hungry, and there's food in the stockpile: go and eat.
      this.goEat(villager);
    } else if (this.findBuildWork(villager)) {
      // 7. A wall blueprint is waiting and there's wood: started building it.
    } else {
      // 8. Nothing to do: hide the marker, rest a moment, then wander.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
    }
  }

  // Bring carried berries and wood to the stockpile: drop them off if we're
  // standing in it, otherwise walk to the closest stockpile tile.
  deliverGoods(villager) {
    if (this.isInStockpile(villager.tileX, villager.tileY)) {
      // We're there: add the berries to the stored food, and the wood to
      // the stored wood. (The registry tells the UI and redraws the stacks.)
      this.storedFood += villager.carrying;
      this.registry.set('storedFood', this.storedFood);
      this.wood += villager.carryingWood;
      this.registry.set('wood', this.wood);
      villager.carrying = 0;
      villager.carryingWood = 0;
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    const path = this.shortestPath(villager, this.stockpileTiles());
    if (path === null) {
      // Can't reach the stockpile right now (walled in?): wander for a bit.
      // We'll try again after the next step.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    // Walk there. Show the marker on the stockpile tile we're heading to.
    if (villager.carrying > 0 && villager.carryingWood > 0) {
      villager.task = 'Carrying berries and wood';
    } else if (villager.carryingWood > 0) {
      villager.task = 'Carrying wood';
    } else {
      villager.task = 'Carrying berries';
    }
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
  }

  // ----- BUILDING -----
  // Look for a wall blueprint to build. Returns true if this villager took
  // one on. Only if there's wood in the stockpile for it: every builder who
  // hasn't fetched their wood yet has 5 wood "promised" to them.
  findBuildWork(villager) {
    const waitingBuilders = this.villagers.filter(
      (v) => v.buildTarget && v.carryingWood < WALL_COST).length;
    if (this.wood < WALL_COST * (waitingBuilders + 1)) {
      return false;   // not enough wood
    }

    // Every blueprint that nobody else is building yet...
    const free = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const taken = this.villagers.some(
          (v) => v.buildTarget && v.buildTarget.x === x && v.buildTarget.y === y);
        if (this.map[y][x] === 'blueprint' && !taken) {
          free.push({ x: x, y: y });
        }
      }
    }
    // ...closest first (as the crow flies). Take the first one we can reach.
    const distance = (b) => Math.abs(b.x - villager.tileX) + Math.abs(b.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const blueprint of free) {
      if (this.shortestPath(villager, this.sidesOf(blueprint.x, blueprint.y)) !== null) {
        villager.buildTarget = blueprint;
        this.continueBuild(villager);
        return true;
      }
    }
    return false;
  }

  // The next part of building a wall: first fetch wood from the stockpile,
  // then walk next to the blueprint, then build (a job, like chopping).
  continueBuild(villager) {
    const target = villager.buildTarget;

    // The blueprint has been removed: give up. (Any wood we're carrying
    // will be taken back to the stockpile by nextAction.)
    if (!this.isTile(target.x, target.y, 'blueprint')) {
      this.releaseBuild(villager);
      this.nextAction(villager);
      return;
    }

    // 1. No wood yet: fetch it from the stockpile.
    if (villager.carryingWood < WALL_COST) {
      if (!this.isInStockpile(villager.tileX, villager.tileY)) {
        const path = this.shortestPath(villager, this.stockpileTiles());
        if (path === null) {
          this.releaseBuild(villager);   // can't reach the stockpile
          villager.marker.setVisible(false);
          this.waitThenStep(villager);
          return;
        }
        villager.task = 'Fetching wood';
        villager.path = path;
        const goal = path[path.length - 1];
        villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // starts walking
        return;
      }
      // We're in the stockpile. Is the wood still there? (Someone else
      // might have used it in the meantime.)
      if (this.wood < WALL_COST) {
        this.releaseBuild(villager);
        this.nextAction(villager);
        return;
      }
      this.wood -= WALL_COST;
      this.registry.set('wood', this.wood);   // the counter and the stacks update
      villager.carryingWood += WALL_COST;
    }

    // 2. Got the wood: walk next to the blueprint and build it (a job).
    const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
    if (path === null) {
      this.releaseBuild(villager);   // can't get there any more
      this.nextAction(villager);     // (the wood goes back to the stockpile)
      return;
    }
    villager.path = path;
    villager.job = { type: 'build', x: target.x, y: target.y };
    villager.task = JOBS.build.going;
    villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);   // walks there, then starts the job
  }

  // Stop building (the blueprint stays, so someone else can take it on).
  releaseBuild(villager) {
    villager.buildTarget = null;
  }

  // The four tiles next to (x, y): where a villager stands to work on it.
  sidesOf(x, y) {
    return DIRECTIONS.map((d) => ({ x: x + d.dx, y: y + d.dy }));
  }

  // Go and eat: start eating if we're standing in the stockpile, otherwise
  // walk to the closest stockpile tile. (When we get there, nextAction()
  // asks again, sees we're still hungry, and calls this again to eat.)
  goEat(villager) {
    if (this.isInStockpile(villager.tileX, villager.tileY)) {
      this.startEating(villager);
      return;
    }

    const path = this.shortestPath(villager, this.stockpileTiles());
    if (path === null) {
      // Can't reach the stockpile right now: wander, try again later.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    villager.task = 'Going to eat';
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
  }

  // Eat a meal: show the work bar above the villager and fill it up.
  // It's the same bar and animation as chopping and harvesting, so a new
  // order from the player interrupts eating the same way.
  startEating(villager) {
    villager.task = 'Eating';
    villager.marker.setVisible(false);
    const bar = villager.workBar;
    bar.setPosition(villager.circle.x - 12, villager.circle.y - 16);
    bar.scaleX = 0;
    bar.setVisible(true);

    villager.workTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      duration: EAT_TIME,
      onComplete: () => this.finishEating(villager),
    });
  }

  // The meal is over: use up stored food and fill the villager's food bar.
  finishEating(villager) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);

    // Someone else may have eaten the last of the food while we were
    // eating. Then we don't get a meal.
    if (this.storedFood > 0) {
      this.storedFood = Math.max(0, this.storedFood - FOOD_PER_MEAL);
      this.registry.set('storedFood', this.storedFood);  // the UI shows it
      villager.food = 100;   // a full belly
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  }

  // ----- STOCKPILE STACKS -----
  // Work out what goes on each stockpile tile. Returns a list with one entry
  // per tile: { type: 'food', amount: 10 }, or null for an empty tile.
  // Each tile holds one stack of up to STACK_SIZE of one item. Food fills
  // from the first tile forwards, wood from the last tile backwards. If
  // there's more than fits, the last stack of that item just gets bigger.
  stockpileStacks(food, wood, tileCount) {
    let foodTiles = Math.ceil(food / STACK_SIZE);
    let woodTiles = Math.ceil(wood / STACK_SIZE);
    // Too many stacks for the tiles? Give each item at least one tile (if it
    // has any), then share out the rest, food first.
    if (foodTiles + woodTiles > tileCount) {
      woodTiles = wood > 0 ? Math.max(1, Math.min(woodTiles, tileCount - foodTiles)) : 0;
      foodTiles = tileCount - woodTiles;
    }

    const stacks = new Array(tileCount).fill(null);
    // Fill "count" tiles with stacks adding up to "total". Every stack is
    // full except the last one, which gets whatever is left (more than
    // STACK_SIZE if it had to squeeze in).
    const fill = (type, total, count, tileIndex) => {
      let left = total;
      for (let i = 0; i < count; i++) {
        const amount = i === count - 1 ? left : STACK_SIZE;
        stacks[tileIndex(i)] = { type: type, amount: amount };
        left -= amount;
      }
    };
    fill('food', food, foodTiles, (i) => i);                  // first, second, ...
    fill('wood', wood, woodTiles, (i) => tileCount - 1 - i);  // last, one before, ...
    return stacks;
  }

  // Draw the stacks: an item shape and a number on each tile that's used.
  drawStockpile() {
    const g = this.stockGraphics;
    g.clear();
    const tiles = this.stockpileTiles();
    const stacks = this.stockpileStacks(this.storedFood, this.wood, tiles.length);
    tiles.forEach((tile, i) => {
      const stack = stacks[i];
      const number = this.stockNumbers[i];
      if (stack === null) {
        number.setVisible(false);
        return;
      }
      drawItemIcon(g, stack.type, this.tileCenter(tile.x), this.tileCenter(tile.y) - 2);
      number.setText(stack.amount).setVisible(true);
    });
  }

  // A list of every tile in the stockpile, like [{x: 39, y: 29}, ...].
  stockpileTiles() {
    const tiles = [];
    const sp = this.stockpile;
    for (let y = sp.y; y < sp.y + sp.size; y++) {
      for (let x = sp.x; x < sp.x + sp.size; x++) {
        tiles.push({ x: x, y: y });
      }
    }
    return tiles;
  }

  // Pause for a random 0.5 to 2 seconds, then take a step.
  waitThenStep(villager) {
    villager.task = 'Wandering';   // resting between wander steps
    const waitTime = Phaser.Math.Between(500, 2000);
    // We keep the timer so giveOrder() can cancel the pause.
    villager.waitTimer = this.time.delayedCall(waitTime, () => {
      villager.waitTimer = null;
      this.takeStep(villager);
    });
  }

  // Take ONE step: the next tile of an order if there is one,
  // otherwise a random neighboring grass tile.
  takeStep(villager) {
    if (villager.dead) {
      return;
    }
    let nextTile;
    let duration;

    if (villager.path.length > 0) {
      // Following an order: take the first tile off the front of the path.
      nextTile = villager.path.shift();
      duration = ORDER_STEP_TIME;
    } else {
      // Wandering: keep only steps that land on grass inside the map.
      const goodSteps = DIRECTIONS.filter((d) =>
        this.isWalkable(villager.tileX + d.dx, villager.tileY + d.dy));

      // Boxed in? Just wait and try again later.
      if (goodSteps.length === 0) {
        this.waitThenStep(villager);
        return;
      }

      const step = Phaser.Utils.Array.GetRandom(goodSteps);
      nextTile = { x: villager.tileX + step.dx, y: villager.tileY + step.dy };
      duration = WANDER_STEP_TIME;
    }

    // Starving villagers walk slower: each step takes longer.
    if (this.isStarving(villager)) {
      duration *= STARVING_SLOWDOWN;
    }

    // Remember the new tile, then slide the circle there smoothly (a "tween").
    villager.tileX = nextTile.x;
    villager.tileY = nextTile.y;
    this.tweens.add({
      targets: villager.circle,
      x: this.tileCenter(villager.tileX),
      y: this.tileCenter(villager.tileY),
      duration: duration,
      onComplete: () => this.nextAction(villager),  // step done: what next?
    });
  }


  // ----- ORDERS -------------------------------------------------------

  // Start an order right now. An order looks like { type, x, y } where type
  // is 'move', 'chop' or 'harvest'. Returns true if the villager took it,
  // false if it can't be done (so a queue can skip it).
  startOrder(villager, order) {
    if (order.type === 'move') {
      return this.orderMove(villager, order.x, order.y);
    }
    // A job: the tree or bush must still be there (a queued one might have
    // been used up by someone else in the meantime).
    if (!this.canDoOrder(order)) {
      return false;
    }
    return this.orderJob(villager, order.type, order.x, order.y);
  }

  // Tell a villager to walk to grass tile (x, y). Returns true if they can.
  orderMove(villager, x, y) {
    const path = this.findPath(villager.tileX, villager.tileY, x, y);

    // No way to get there (off the map, or walled in), or already
    // standing there: ignore the order.
    if (path === null || path.length === 0) {
      return false;
    }
    this.giveOrder(villager, path, null, x, y);
    return true;
  }

  // Tell a villager to do a job ('chop' or 'harvest') at the tile (x, y).
  // You can't stand ON a tree or bush, so we look for the closest grass tile
  // NEXT TO it (above, below, left or right) and walk there.
  // Returns true if they can reach it.
  orderJob(villager, type, x, y) {
    const sides = DIRECTIONS.map((d) => ({ x: x + d.dx, y: y + d.dy }));
    const path = this.shortestPath(villager, sides);

    // No way to reach any side of it: ignore the order.
    if (path === null) {
      return false;
    }
    this.giveOrder(villager, path, { type: type, x: x, y: y }, x, y);
    return true;
  }


  // ----- ORDER QUEUE (Shift + right-click) ----------------------------

  // Add an order to the end of a villager's queue, with a faded, numbered
  // ring on the map so you can see the plan.
  // Shift + right-click on a spot that's ALREADY in the plan does the
  // opposite: it removes it (see the start of this function).
  queueOrder(villager, order) {
    const sameSpot = (t) => t && t.x === order.x && t.y === order.y;

    // Already queued? Then this click removes it from the queue.
    const index = villager.queue.findIndex(sameSpot);
    if (index !== -1) {
      this.removeQueueMarker(villager.queue[index]);
      villager.queue.splice(index, 1);   // take it out of the list
      this.renumberQueue(villager);
      return;
    }

    // It's what they're doing right now? Then cancel that order.
    if (villager.hasOrder && sameSpot(villager.orderTarget)) {
      this.cancelCurrentOrder(villager);
      return;
    }

    // Only queue orders that make sense right now. Otherwise the numbers
    // would count orders that just get skipped.
    if (!this.canDoOrder(order)) {
      return;
    }

    this.makeQueueMarker(villager, order);
    villager.queue.push(order);
    this.renumberQueue(villager);

    // Not busy with an order right now? Then start this one straight away.
    if (!villager.hasOrder) {
      this.startNextQueued(villager);
    }
  }

  // The faded ring and number on the map for a queued order. (Used when
  // queueing, and when loading a saved game.) renumberQueue fills in the number.
  makeQueueMarker(villager, order) {
    const cx = this.tileCenter(order.x);
    const cy = this.tileCenter(order.y);
    order.marker = this.add.circle(cx, cy, 8)
      .setStrokeStyle(2, villager.color, 0.6)   // 0.6 = a bit see-through
      .setDepth(4);
    order.label = this.add.text(cx, cy, '', {
      fontFamily: 'Arial', fontSize: '10px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3,   // a dark edge so it's readable
    }).setOrigin(0.5).setDepth(4);
  }

  // Could this order be done right now? A move needs a grass tile; a chop
  // needs a tree there; a harvest needs a bush with berries there.
  canDoOrder(order) {
    if (order.type === 'move') {
      return this.isWalkable(order.x, order.y);
    }
    return this.isTile(order.x, order.y, JOBS[order.type].tile);
  }

  // Cancel the order the villager is carrying out right now. They move on
  // to the next queued order, or back to their usual routine.
  cancelCurrentOrder(villager) {
    villager.path = [];
    villager.job = null;
    villager.hasOrder = false;
    villager.marker.setVisible(false);

    if (villager.workTween) {
      // In the middle of chopping or harvesting: stop (the tree or bush
      // stays), and decide what to do next straight away.
      this.stopWorkBar(villager);
      this.nextAction(villager);
    }
    // Otherwise they're mid-step. When the step finishes, nextAction() sees
    // no path and no job, and moves on by itself.
  }

  // Take orders off the front of the queue until one can be started.
  // Returns true if one started, false if the queue ran out.
  startNextQueued(villager) {
    while (villager.queue.length > 0) {
      const order = villager.queue.shift();   // take the first one off
      this.removeQueueMarker(order);
      if (this.startOrder(villager, order)) {
        this.renumberQueue(villager);
        return true;
      }
      // That one couldn't be done (tree gone, can't reach it): try the next.
    }
    return false;
  }

  // Forget every queued order (a plain right-click does this).
  clearQueue(villager) {
    for (const order of villager.queue) {
      this.removeQueueMarker(order);
    }
    villager.queue = [];
  }

  // Remove a queued order's ring and number from the map.
  removeQueueMarker(order) {
    order.marker.destroy();
    order.label.destroy();
  }

  // Number the queued rings 1, 2, 3... (1 = next up).
  renumberQueue(villager) {
    villager.queue.forEach((order, i) => order.label.setText(String(i + 1)));
  }

  // Of several possible goal tiles, find the shortest path to any of them.
  // Returns the path (empty if already standing on one), or null if none
  // can be reached.
  shortestPath(villager, goals) {
    let bestPath = null;
    for (const goal of goals) {
      const path = this.findPath(villager.tileX, villager.tileY, goal.x, goal.y);
      // Keep this path if it exists and is shorter than the best so far.
      if (path !== null && (bestPath === null || path.length < bestPath.length)) {
        bestPath = path;
      }
    }
    return bestPath;
  }

  // Shared by all orders: remember the route (and the job, if any), put the
  // marker on the target, and stop whatever the villager was doing.
  giveOrder(villager, path, job, markerX, markerY) {
    // A player order beats building: drop the wall (someone else can take
    // it on). Any wood they were carrying for it goes back to the stockpile.
    this.releaseBuild(villager);
    villager.hasOrder = true;
    villager.orderTarget = { x: markerX, y: markerY };   // the spot this order is about
    villager.path = path;
    villager.job = job;
    // For the panel: "Going to chop" / "Going to harvest", or just "Walking".
    villager.task = job ? JOBS[job.type].going : 'Walking';
    villager.marker.setPosition(this.tileCenter(markerX), this.tileCenter(markerY));
    villager.marker.setVisible(true);

    if (villager.workTween) {
      // They were in the middle of a job: stop it (the tree or bush stays),
      // and start the new order.
      this.stopWorkBar(villager);
      this.nextAction(villager);
    } else if (villager.waitTimer) {
      // They were resting: cut the rest short and start the new order now.
      villager.waitTimer.remove();
      villager.waitTimer = null;
      this.nextAction(villager);
    }
    // Otherwise they're mid-step. That step finishes first (under half a
    // second), and then nextAction() picks up the new order by itself.
  }


  // ----- JOBS (chopping and harvesting) -------------------------------

  // Start the villager's job: show the bar and fill it up.
  startJob(villager) {
    const job = villager.job;
    const jobInfo = JOBS[job.type];

    // Someone else may have used up this tree or bush already. Then carry on.
    if (!this.isTile(job.x, job.y, jobInfo.tile)) {
      villager.job = null;
      this.nextAction(villager);
      return;
    }

    villager.task = jobInfo.doing;   // "Chopping" or "Harvesting"

    // Put the empty bar just above the tree or bush.
    const bar = villager.workBar;
    bar.setPosition(this.tileCenter(job.x) - 12, job.y * TILE_SIZE - 3);
    bar.scaleX = 0;
    bar.setVisible(true);

    // Fill the bar over the job's duration. When it's full, the job is done.
    villager.workTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      // Starving villagers work slower too.
      duration: this.isStarving(villager) ? jobInfo.duration * STARVING_SLOWDOWN : jobInfo.duration,
      onComplete: () => this.finishJob(villager),
    });
  }

  // The bar is full: the job is done.
  finishJob(villager) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);
    const job = villager.job;
    villager.job = null;

    // Only if the tree or bush is still there (two villagers might have
    // been sent to the same one, and only the first one gets it).
    if (this.isTile(job.x, job.y, JOBS[job.type].tile)) {
      if (job.type === 'chop') {
        this.map[job.y][job.x] = 'grass';      // the tree is gone: now it's grass
        villager.carryingWood += WOOD_PER_TREE; // ...and the villager carries the wood
      } else if (job.type === 'harvest') {
        this.map[job.y][job.x] = 'emptyBush';  // the bush stays, the berries are gone
        villager.carrying += this.berriesPerBush(); // ...and now the villager carries them
        this.regrowLater(job.x, job.y);
      } else if (job.type === 'build') {
        this.map[job.y][job.x] = 'wall';       // the blueprint becomes a real wall
        villager.carryingWood -= WALL_COST;    // ...using up the wood they carried
      }
      this.drawMap();   // the map changed, so repaint it
    }
    if (job.type === 'build') {
      this.releaseBuild(villager);   // done (or the blueprint was removed)
    }

    // What next? If they're carrying berries or wood, that means the stockpile.
    this.nextAction(villager);
  }

  // After a random wait, the berries on bush (x, y) grow back. The wait is
  // kept as plain data in this.regrowing (so it can be saved), and
  // updateRegrowing() counts it down every frame.
  regrowLater(x, y) {
    const waitTime = Phaser.Math.Between(REGROW_MIN_TIME, REGROW_MAX_TIME);
    this.regrowing.push({ x: x, y: y, timeLeft: waitTime });
  }

  // Every frame: count down each picked bush's wait, at the game speed.
  // When a wait runs out, the berries grow back. Nothing grows in winter:
  // then the bush just gets a new random wait, and tries again later.
  updateRegrowing(delta) {
    let changed = false;
    const stillWaiting = [];
    for (const r of this.regrowing) {
      r.timeLeft -= delta * this.speed;
      if (r.timeLeft > 0) {
        stillWaiting.push(r);                   // not yet
      } else if (this.isWinter()) {
        r.timeLeft = Phaser.Math.Between(REGROW_MIN_TIME, REGROW_MAX_TIME);
        stillWaiting.push(r);                   // winter: wait again
      } else if (this.isTile(r.x, r.y, 'emptyBush')) {
        this.map[r.y][r.x] = 'bush';            // berries again!
        changed = true;
      }
    }
    this.regrowing = stillWaiting;
    if (changed) {
      this.drawMap();
    }
  }

  // Stop the job's animation and hide the bar.
  stopWorkBar(villager) {
    if (villager.workTween) {
      villager.workTween.stop();
      villager.workTween = null;
    }
    villager.workBar.setVisible(false);
  }


  // ----- PATHFINDING --------------------------------------------------
  //
  // How do we find a way around trees and bushes? Picture dropping a pebble
  // in a pond on the villager's tile. The ripple spreads out one tile at a
  // time in every direction, flowing around obstacles. Every tile the ripple
  // reaches remembers which tile it came from. When the ripple reaches the
  // target, we follow those "came from" notes backwards to the villager, and
  // that's the route. Because the ripple spreads evenly, the first route
  // found is always a shortest one. (Programmers call this "breadth-first
  // search".)
  //
  // Returns a list of tiles to walk, like [{x: 3, y: 4}, {x: 4, y: 4}, ...]
  // (not including the start tile), or null if there's no way there.
  findPath(startX, startY, goalX, goalY) {
    if (!this.isWalkable(goalX, goalY)) {
      return null;
    }

    // Tiles are stored by a name like "3,4" (x=3, y=4).
    const tileName = (x, y) => `${x},${y}`;

    // cameFrom: for every tile the ripple has reached, which tile it came from.
    // The start tile came from nowhere (null).
    const cameFrom = new Map();
    cameFrom.set(tileName(startX, startY), null);

    // The "edge of the ripple": tiles waiting to spread further, oldest first.
    const queue = [{ x: startX, y: startY }];

    while (queue.length > 0) {
      const current = queue.shift();

      // Reached the target? Follow the notes backwards to build the route.
      if (current.x === goalX && current.y === goalY) {
        const path = [];
        let tile = current;
        while (cameFrom.get(tileName(tile.x, tile.y)) !== null) {
          path.unshift(tile);   // add to the FRONT, since we're going backwards
          tile = cameFrom.get(tileName(tile.x, tile.y));
        }
        return path;
      }

      // Spread to each neighbor that is grass and not reached yet.
      for (const d of DIRECTIONS) {
        const nx = current.x + d.dx;
        const ny = current.y + d.dy;
        if (this.isWalkable(nx, ny) && !cameFrom.has(tileName(nx, ny))) {
          cameFrom.set(tileName(nx, ny), current);
          queue.push({ x: nx, y: ny });
        }
      }
    }

    // The ripple ran out of tiles without reaching the target.
    return null;
  }

  // Select a villager (or pass null to clear the selection).
  select(villager) {
    this.selected = villager;
    const show = villager !== null;
    this.selectionRing.setVisible(show);
    this.nameLabel.setVisible(show);
    this.foodBarBack.setVisible(show);
    this.foodBar.setVisible(show);
    this.healthBarBack.setVisible(show);
    this.healthBar.setVisible(show);
    if (show) {
      this.nameLabel.setText(villager.name);
    }
  }
}


// ---------------------------------------------------------------------
//  THE UI SCENE - a see-through layer drawn on top of the game.
//  It has its own camera that never moves or zooms, so everything here
//  stays in the same place on screen, like a sticker on the camera lens.
// ---------------------------------------------------------------------
class UIScene extends Phaser.Scene {

  constructor() {
    super('UI');
  }

  create() {
    const style = {
      fontFamily: 'Arial',
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    };

    // The counters have extra room on the left for an item icon, the same
    // shape as the stacks in the stockpile.
    const counterStyle = {
      ...style, fontSize: '16px',
      padding: { left: 28, right: 6, top: 3, bottom: 3 },
    };

    // Wood counter, top-left. Starts with whatever the registry says.
    const woodText = this.add.text(8, 8, 'Wood: ' + this.registry.get('wood'), counterStyle);

    // Whenever the colony writes a new 'wood' number in the registry,
    // Phaser tells us, and we update the text.
    this.listen('wood', (parent, value) => {
      woodText.setText('Wood: ' + value);
    });

    // Stored food counter, just below Wood. Works the same way.
    const foodText = this.add.text(8, 36, 'Food: ' + this.registry.get('storedFood'), counterStyle);

    // The icons, drawn on top of the counters' left side.
    const icons = this.add.graphics();
    drawItemIcon(icons, 'wood', 8 + 15, 8 + woodText.height / 2);
    drawItemIcon(icons, 'food', 8 + 15, 36 + foodText.height / 2);
    this.listen('storedFood', (parent, value) => {
      foodText.setText('Food: ' + value);
    });

    // Where and when the village is, under Food (from the start screen).
    const place = PLACES[this.registry.get('place')] || PLACES.england;
    const era = ERAS[this.registry.get('era')] || ERAS.medieval;
    this.add.text(8, 64, place.name + ' · ' + era.name,
      { ...style, fontSize: '14px' });

    // The calendar date, just below. The colony writes a new 'date' in the
    // registry each new day, and we show it.
    const dateText = this.add.text(8, 90, this.registry.get('date'),
      { ...style, fontSize: '14px' });
    // In winter the date is light blue, as a reminder that nothing grows.
    const showDate = (value) => {
      dateText.setText(value);
      dateText.setColor(value.startsWith('Winter') ? '#9fd3ff' : '#ffffff');
    };
    showDate(this.registry.get('date'));
    this.listen('date', (parent, value) => showDate(value));

    // This year's harvest, below the date: green when good, red when bad.
    const harvestText = this.add.text(8, 116, '', { ...style, fontSize: '14px' });
    const showHarvest = (value) => {
      const names = { good: 'Good', normal: 'Normal', bad: 'Bad' };
      const colors = { good: '#2ecc71', normal: '#ffffff', bad: '#ff6b6b' };
      harvestText.setText('Harvest: ' + names[value]).setColor(colors[value]);
    };
    showHarvest(this.registry.get('harvest'));
    this.listen('harvest', (parent, value) => showHarvest(value));

    // A small reminder of the controls, bottom-left.
    this.add.text(8, VIEW_HEIGHT - 8,
      // "\n" starts a new line, so the hint fits in two lines.
      'Arrows / WASD: camera   Wheel: zoom   1/2/3: find villager   Space: pause\n' +
      'Left-click: select   Right-click: order   Shift+Right-click: queue   B: build walls   `: dev tools',
      { ...style, fontSize: '12px' })
      .setOrigin(0, 1);   // anchor at its bottom-left corner

    // Rectangles on screen that belong to the UI (the panel, the speed
    // buttons). Clicks inside them are ignored by the map. See isOverUI().
    this.uiAreas = [];

    this.makeVillagerPanel();
    this.makeSpeedControls();
    this.makeHoverInfo();
    this.makeBanner();
    this.makeDevPanel();

    // A sign at the top while build mode is on (press B), saying how it works.
    const buildSign = this.add.text(VIEW_WIDTH / 2, 74,
      'BUILD MODE   Left-click/drag: place walls (' + WALL_COST + ' wood each)   ' +
      'Right-click/drag: remove   B or Esc: exit', {
        fontFamily: 'Arial', fontSize: '13px', color: '#000000', fontStyle: 'bold',
        backgroundColor: '#5dade2', padding: { x: 8, y: 4 },
      }).setOrigin(0.5, 0).setVisible(false);
    this.listen('buildMode', (parent, on) => buildSign.setVisible(on));

    // A short note at the top ("Game saved"), which fades away by itself.
    this.note = this.add.text(VIEW_WIDTH / 2, 104, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#000000cc', padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0).setVisible(false);

    // Keyboard keys outlive a scene restart (when a game is loaded), so
    // remove them when this scene shuts down.
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A banner the colony asked for before this UI existed ("Game loaded").
    const pending = this.colony.pendingEvent;
    if (pending) {
      this.showBanner(pending.title, pending.text, pending.final);
      this.colony.pendingEvent = null;
    }
  }

  // Listen for a change in the registry, and stop listening when this scene
  // shuts down. (The same helper as in the colony; see there why.)
  listen(key, fn) {
    this.registry.events.on('changedata-' + key, fn);
    this.events.once('shutdown', () => this.registry.events.off('changedata-' + key, fn));
  }

  // Show a short note at the top of the screen for 2 seconds, then fade it.
  showNote(text) {
    this.tweens.killTweensOf(this.note);
    this.note.setText(text).setAlpha(1).setVisible(true);
    this.tweens.add({
      targets: this.note,
      alpha: 0,
      delay: 1500,     // stay for 1.5 seconds...
      duration: 500,   // ...then fade out over half a second
      onComplete: () => this.note.setVisible(false),
    });
  }

  // ----- DEV TOOLS PANEL (left side, opened with the ` key) ------------
  // Buttons that cheat, to make testing quicker. Hidden until you press `
  // (the key under Esc), so normal play looks the same.
  makeDevPanel() {
    const colony = this.colony;
    const x = 8;
    const y = 146;
    const rowHeight = 26;

    // Each row: a label, then buttons. Each button is [text, what it does].
    const rows = [
      ['Time', [
        ['+1 day', () => colony.devNextDay()],
        ['Next season', () => colony.devNextSeason()],
        ['10×', () => colony.setSpeed(10)],
      ]],
      ['Food', [
        ['-10', () => colony.devAddStock('food', -10)],
        ['+10', () => colony.devAddStock('food', 10)],
      ]],
      ['Wood', [
        ['-10', () => colony.devAddStock('wood', -10)],
        ['+10', () => colony.devAddStock('wood', 10)],
      ]],
      ['Hunger', [
        ['Full', () => colony.devSetHunger(100)],
        ['Hungry', () => colony.devSetHunger(25)],
        ['Starving', () => colony.devSetHunger(0)],
      ]],
      ['Health', [
        ['Full', () => colony.devSetHealth(100)],
        ['Half', () => colony.devSetHealth(50)],
        ['10%', () => colony.devSetHealth(10)],
        ['0 (dies)', () => colony.devSetHealth(0)],
      ]],
      ['Harvest', [
        ['Good', () => colony.setHarvest('good')],
        ['Normal', () => colony.setHarvest('normal')],
        ['Bad', () => colony.setHarvest('bad')],
      ]],
      ['Nature', [
        ['Regrow all bushes', () => colony.devRegrowAll()],
      ]],
    ];

    // Everything goes in a container, so it can be shown and hidden at once.
    this.devPanel = this.add.container(x, y);
    const width = 270;
    const height = 30 + rows.length * rowHeight + 22;
    const background = this.add.rectangle(0, 0, width, height, 0x000000, 0.75)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xe67e22)   // orange edge: "this is a dev thing"
      .setInteractive();             // clicks on it don't fall through to the map
    const title = this.add.text(8, 6, 'DEV TOOLS   (` to close)', {
      fontFamily: 'Arial', fontSize: '13px', color: '#e67e22', fontStyle: 'bold',
    });
    this.devPanel.add([background, title]);

    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 6, y: 3 },
    };
    rows.forEach(([label, buttons], i) => {
      const rowY = 30 + i * rowHeight;
      this.devPanel.add(this.add.text(8, rowY + 3, label, {
        fontFamily: 'Arial', fontSize: '12px', color: '#aaaaaa',
      }));
      let buttonX = 64;   // buttons start after the label
      for (const [text, action] of buttons) {
        const button = this.add.text(buttonX, rowY, text, buttonStyle)
          .setInteractive({ useHandCursor: true });
        button.on('pointerdown', action);
        this.devPanel.add(button);
        buttonX += button.width + 4;
      }
    });

    // A note under the buttons: who the Hunger buttons affect.
    this.devPanel.add(this.add.text(8, 30 + rows.length * rowHeight, 'Hunger, Health: the selected villager, or everyone', {
      fontFamily: 'Arial', fontSize: '11px', color: '#888888', fontStyle: 'italic',
    }));

    this.devPanel.setVisible(false);
    this.devArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.devArea);

    // The ` key opens and closes the panel.
    this.input.keyboard.addKey('BACKTICK').on('down', () => {
      const open = !this.devPanel.visible;
      this.devPanel.setVisible(open);
      this.devArea.hidden = !open;
    });
  }

  // ----- EVENT BANNER (middle of the screen) --------------------------
  // A box with a title, some text and an OK button, for events like the
  // harvest. It's hidden until showBanner() is called.
  makeBanner() {
    const width = 440;
    const height = 220;
    const x = VIEW_WIDTH / 2 - width / 2;
    const y = VIEW_HEIGHT / 2 - height / 2;

    // A container groups things so they can be shown and hidden together.
    // Positions inside it are measured from its top-left corner.
    this.banner = this.add.container(x, y);
    const box = this.add.rectangle(0, 0, width, height, 0x1e1a14, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0xf1c40f)
      .setInteractive();   // so clicks on the box don't fall through to the map
    this.bannerTitle = this.add.text(width / 2, 20, '', {
      fontFamily: 'Georgia', fontSize: '24px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.bannerText = this.add.text(width / 2, 62, '', {
      fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', align: 'center',
      wordWrap: { width: width - 40 },   // wrap long lines inside the box
    }).setOrigin(0.5, 0);
    const okButton = this.add.text(width / 2, height - 22, 'OK', {
      fontFamily: 'Arial', fontSize: '18px', color: '#000000', fontStyle: 'bold',
      backgroundColor: '#f1c40f', padding: { x: 24, y: 6 },
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    // OK: carry on at the speed from before the event.
    okButton.on('pointerdown', () => this.colony.setSpeed(this.colony.lastSpeed));
    this.bannerOk = okButton;
    this.banner.add([box, this.bannerTitle, this.bannerText, okButton]);
    this.banner.setVisible(false);

    // While the banner is showing, clicks on it are ignored by the map.
    this.bannerArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.bannerArea);

    // As soon as the game runs again (OK, Space, or a speed button), the
    // banner goes away.
    this.listen('speed', (parent, value) => {
      if (value > 0) {
        this.hideBanner();
      }
    });
  }

  // "final" = the game is over: no OK button.
  showBanner(title, text, final) {
    this.bannerTitle.setText(title);
    this.bannerText.setText(text);
    this.bannerOk.setVisible(!final);
    this.banner.setVisible(true);
    this.bannerArea.hidden = false;
  }

  hideBanner() {
    this.banner.setVisible(false);
    this.bannerArea.hidden = true;
  }

  // ----- HOVER INFO ---------------------------------------------------
  // A small label next to the mouse saying what's under it ("Tree",
  // "Ada: Chopping"...), and a thin white outline around that tile.
  makeHoverInfo() {
    this.hoverText = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff',
      backgroundColor: '#000000cc', padding: { x: 5, y: 3 },
    }).setVisible(false);

    // The outline lives in the COLONY scene, because it sits on the map and
    // has to move and zoom with the camera.
    this.hoverBox = this.colony.add.rectangle(0, 0, TILE_SIZE, TILE_SIZE)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xffffff, 0.7)
      .setVisible(false);
  }

  // Every frame: work out what the mouse is pointing at and show it.
  updateHoverInfo() {
    const pointer = this.input.activePointer;

    // Hide everything if the mouse has left the game, or is over the UI.
    if (!this.input.isOver || this.isOverUI(pointer.x, pointer.y)) {
      this.hoverText.setVisible(false);
      this.hoverBox.setVisible(false);
      return;
    }

    // Same trick as for clicks: ask the camera where the mouse is on the map.
    const world = this.colony.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tileX = Math.floor(world.x / TILE_SIZE);
    const tileY = Math.floor(world.y / TILE_SIZE);
    if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) {
      this.hoverText.setVisible(false);
      this.hoverBox.setVisible(false);
      return;
    }

    // Outline the tile.
    this.hoverBox.setPosition(tileX * TILE_SIZE, tileY * TILE_SIZE).setVisible(true);

    // The label goes just below-right of the mouse. Near the right or bottom
    // edge of the window it flips to the other side, so it never goes off screen.
    this.hoverText.setText(this.colony.describeSpot(world.x, world.y));
    let x = pointer.x + 14;
    let y = pointer.y + 16;
    if (x + this.hoverText.width > VIEW_WIDTH) {
      x = pointer.x - 8 - this.hoverText.width;
    }
    if (y + this.hoverText.height > VIEW_HEIGHT) {
      y = pointer.y - 8 - this.hoverText.height;
    }
    this.hoverText.setPosition(x, y).setVisible(true);
  }

  // ----- SPEED CONTROLS (top-center) ----------------------------------
  // Four buttons: Pause, 1x, 2x, 3x. The current one is yellow.
  makeSpeedControls() {
    const choices = [
      { label: 'Pause', speed: 0 },
      { label: '1×', speed: 1 },
      { label: '2×', speed: 2 },
      { label: '3×', speed: 3 },
    ];
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 8, y: 4 },
    };

    // Make the buttons in a row first, then center the whole row.
    let x = 0;
    const y = 8;
    this.speedButtons = choices.map((choice) => {
      const button = this.add.text(x, y, choice.label, buttonStyle)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.colony.setSpeed(choice.speed));
      x += button.width + 4;   // the next button goes to the right of this one
      return { button: button, speed: choice.speed };
    });
    const rowWidth = x - 4;
    const startX = VIEW_WIDTH / 2 - rowWidth / 2;   // centered on screen
    for (const b of this.speedButtons) {
      b.button.x += startX;
    }
    this.uiAreas.push({ x: startX, y: y, width: rowWidth, height: this.speedButtons[0].button.height });

    // Save and Load, just to the left of the speed buttons.
    const loadButton = this.add.text(startX - 16, y, 'Load', buttonStyle)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    loadButton.on('pointerdown', () => this.colony.loadGame());
    const saveButton = this.add.text(loadButton.x - loadButton.width - 4, y, 'Save', buttonStyle)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    saveButton.on('pointerdown', () => this.colony.saveGame());
    const saveLoadLeft = saveButton.x - saveButton.width;
    this.uiAreas.push({ x: saveLoadLeft, y: y, width: startX - 16 - saveLoadLeft, height: saveButton.height });

    // A big "PAUSED" sign just below the buttons, shown only while paused.
    this.pausedText = this.add.text(VIEW_WIDTH / 2, y + 34, 'PAUSED   (Space to resume)', {
      fontFamily: 'Arial', fontSize: '18px', color: '#f1c40f', fontStyle: 'bold',
      backgroundColor: '#000000aa', padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0);   // anchor at its top-center

    // Whenever the colony changes the speed, update the buttons and sign.
    this.listen('speed', (parent, value) => this.showSpeed(value));
    this.showSpeed(this.registry.get('speed'));
  }

  // Highlight the button for the current speed, and show/hide "PAUSED".
  showSpeed(speed) {
    for (const b of this.speedButtons) {
      if (b.speed === speed) {
        b.button.setBackgroundColor('#f1c40f').setColor('#000000');   // yellow
      } else {
        b.button.setBackgroundColor('#444444').setColor('#ffffff');   // gray
      }
    }
    this.pausedText.setVisible(speed === 0);
  }

  // ----- VILLAGER PANEL (top-right) -----------------------------------
  // One row per villager: color dot, name, what they're doing, food bar,
  // and a Follow button. Click a row to find them, Follow to lock on.
  makeVillagerPanel() {
    // The colony scene, so we can read its villagers and move its camera.
    this.colony = this.scene.get('Colony');
    const villagers = this.colony.villagers;

    const rowHeight = 44;
    const width = 210;
    const x = VIEW_WIDTH - width - 8;   // 8 pixels from the right edge
    const y = 8;                        // 8 pixels from the top
    // Remember where the panel is, so clicks on it can be ignored by the map.
    this.panel = { x: x, y: y, width: width, height: villagers.length * rowHeight + 4 };
    this.uiAreas.push(this.panel);

    // Everything in the panel goes in one container, so the whole panel can
    // be thrown away and made again when a villager dies.
    this.panelContainer = this.add.container(0, 0);

    // Dark see-through background. Making it interactive means clicks on
    // the panel "land" here instead of falling through to the map.
    this.panelContainer.add(this.add.rectangle(x, y, width, this.panel.height, 0x000000, 0.6)
      .setOrigin(0, 0)
      .setInteractive());

    // One row per villager, stacked downwards.
    this.rows = villagers.map((villager, i) =>
      this.makeRow(villager, x + 4, y + 4 + i * rowHeight, width - 8, rowHeight - 4));
  }

  // Throw the panel away and make it again (after someone has died, so the
  // panel only shows the living, numbered 1, 2... to match the number keys).
  rebuildVillagerPanel() {
    this.panelContainer.destroy();   // destroys everything inside it too
    this.uiAreas = this.uiAreas.filter((area) => area !== this.panel);
    this.makeVillagerPanel();
  }

  // Build one row of the panel at (x, y). Returns the parts we update later.
  makeRow(villager, x, y, width, height) {
    // The row's background. Clicking it selects the villager and pans the
    // camera over to them.
    const background = this.add.rectangle(x, y, width, height, 0xffffff, 0.08)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    background.on('pointerdown', () => {
      this.colony.select(villager);
      this.colony.panTo(villager);
    });

    // Color dot and name.
    const dot = this.add.circle(x + 14, y + 20, 7, villager.color).setStrokeStyle(1, 0x222222);
    // The name starts with the number key that picks this villager ("1 Ada").
    const index = this.colony.villagers.indexOf(villager);
    const name = this.add.text(x + 28, y + 3, (index + 1) + ' ' + villager.name,
      { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold' });

    // What they're doing (filled in by update()).
    const status = this.add.text(x + 28, y + 21, '',
      { fontFamily: 'Arial', fontSize: '11px', color: '#cccccc' });

    // Two small bars: food on top, health (pink) below. Each is a dark back
    // with a colored bar on top.
    const foodBack = this.add.rectangle(x + 96, y + 8, 44, 5, 0x000000, 0.8).setOrigin(0, 0.5);
    const foodBar = this.add.rectangle(x + 96, y + 8, 44, 5, 0x2ecc71).setOrigin(0, 0.5);
    const healthBack = this.add.rectangle(x + 96, y + 15, 44, 5, 0x000000, 0.8).setOrigin(0, 0.5);
    const healthBar = this.add.rectangle(x + 96, y + 15, 44, 5, HEALTH_COLOR).setOrigin(0, 0.5);

    // The Follow button. Clicking it locks/unlocks the camera on them.
    // It's created after the background, so it sits on top and gets the
    // click instead of the row.
    const followButton = this.add.text(x + width - 4, y + 4, 'Follow',
      { fontFamily: 'Arial', fontSize: '11px', color: '#ffffff',
        backgroundColor: '#444444', padding: { x: 5, y: 2 } })
      .setOrigin(1, 0)   // anchor at its top-right corner
      .setInteractive({ useHandCursor: true });
    followButton.on('pointerdown', () => {
      this.colony.select(villager);
      this.colony.toggleFollow(villager);
    });

    // Put the whole row in the panel's container (in this order, so the
    // Follow button stays on top of the row's background).
    this.panelContainer.add([background, dot, name, status, foodBack, foodBar,
                             healthBack, healthBar, followButton]);

    return { villager, background, status, foodBar, healthBar, followButton };
  }

  // Is the screen position (x, y) on top of any UI (the villager panel or
  // the speed buttons)? The map uses this to ignore clicks on the UI.
  isOverUI(x, y) {
    if (!this.uiAreas) {
      return false;   // the UI hasn't been made yet
    }
    for (const a of this.uiAreas) {
      if (a.hidden) {
        continue;   // skip UI that isn't showing (like the hidden banner)
      }
      if (x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height) {
        return true;
      }
    }
    return false;
  }

  // Every frame: refresh each row with the villager's latest state.
  update() {
    if (!this.rows) {
      return;
    }
    this.updateHoverInfo();
    for (const row of this.rows) {
      const v = row.villager;
      const starving = this.colony.isStarving(v);

      // Status line, in red with "(starving)" added when they're starving.
      // (setText only redraws when the text changes. Changing a color always
      // redraws, so we only do it when "starving" actually flips.)
      // "+2" means two more orders are waiting in their queue.
      const queued = v.queue.length > 0 ? ' +' + v.queue.length : '';
      row.status.setText(v.task + queued + (starving ? ' (starving)' : ''));
      if (row.wasStarving !== starving) {
        row.status.setColor(starving ? '#ff6b6b' : '#cccccc');
        row.wasStarving = starving;
      }

      // Food bar: length and color, same as the bar on the map.
      row.foodBar.scaleX = v.food / 100;
      row.foodBar.setFillStyle(foodColor(v.food));
      row.healthBar.scaleX = v.health / 100;

      // A white outline around the selected villager's row.
      if (this.colony.selected === v) {
        row.background.setStrokeStyle(1, 0xffffff);
      } else {
        row.background.setStrokeStyle();   // no outline
      }

      // The Follow button turns yellow while the camera follows them.
      // (Again, only change the colors when following actually changes.)
      const followed = this.colony.following === v;
      if (row.wasFollowed !== followed) {
        if (followed) {
          row.followButton.setBackgroundColor('#f1c40f').setColor('#000000');
        } else {
          row.followButton.setBackgroundColor('#444444').setColor('#ffffff');
        }
        row.wasFollowed = followed;
      }
    }
  }
}


// ---------------------------------------------------------------------
//  START THE GAME
// ---------------------------------------------------------------------
new Phaser.Game({
  type: Phaser.AUTO,                   // let Phaser pick the best renderer
  width: VIEW_WIDTH,                   // the game window: 800 x 576 pixels
  height: VIEW_HEIGHT,
  backgroundColor: '#000000',
  // All the scenes. Only the first one (the start screen) starts by itself.
  // Its Start button starts the colony, which launches the UI on top.
  scene: [StartScene, ColonyScene, UIScene],
});
