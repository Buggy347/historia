// save.js - part of Historia (see DESIGN.md for how the files fit together).
//  Saving and loading: where saves are kept, and turning the game into
//  plain data and back.

// ----- SAVING -----
// A save is plain data (numbers, text, lists), never Phaser objects. See
// ColonyScene.makeSaveData() for what's in it. If the format of a save
// changes, raise SAVE_VERSION, so old saves are refused instead of breaking.
const SAVE_VERSION = 1;
const SAVE_KEY = 'historia-save-1';   // the one save slot

// Each map tile is saved as one letter, so the whole map is just text.
// ('r' = a wall marked to be taken down. Older saves simply don't have any
// 'r' in them, so they still load the same, and SAVE_VERSION stays 1.)
// (Doors, step 32: 'd' door, 'o' door plan, 'v' wall that will become a door,
// 'x' door marked to be taken down. Again, older saves just don't have them.)
const TILE_LETTERS = { grass: 'g', tree: 't', bush: 'b', emptyBush: 'e', blueprint: 'p', wall: 'w', wallRemove: 'r',
                       door: 'd', doorBlueprint: 'o', wallDoorPlan: 'v', doorRemove: 'x',
                       bed: 'k', bedBlueprint: 'l', bedRemove: 'm', sapling: 's' };   // beds: older saves just don't have them
const LETTER_TILES = { g: 'grass', t: 'tree', b: 'bush', e: 'emptyBush', p: 'blueprint', w: 'wall', r: 'wallRemove',
                       d: 'door', o: 'doorBlueprint', v: 'wallDoorPlan', x: 'doorRemove',
                       k: 'bed', l: 'bedBlueprint', m: 'bedRemove', s: 'sapling' };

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

Object.assign(ColonyScene.prototype, {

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
      // What the stockpile holds: { food: 12, wood: 3, seeds: 0 } (see ITEMS).
      // (Older saves have storedFood, wood and seeds instead: see create().)
      stock: { ...this.stock },
      growing: this.growing.map((g) => ({ x: g.x, y: g.y, plant: g.plant, timeLeft: g.timeLeft })),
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
        carried: { ...v.carried },   // (older saves: carrying and carryingWood)
        hasOrder: v.hasOrder, orderTarget: tile(v.orderTarget),
        path: v.path.map(tile),
        job: v.job ? { type: v.job.type, x: v.job.x, y: v.job.y } : null,
        buildTarget: tile(v.buildTarget),
        plantTarget: tile(v.plantTarget),
        queue: v.queue.map((o) => ({ type: o.type, x: o.x, y: o.y })),
        held: v.held === true,   // stopped with the Stop button (older saves: not stopped)
        facing: v.facing ? { dx: v.facing.dx, dy: v.facing.dy } : { dx: 0, dy: 1 },   // which way they look
      })),
      selectedId: this.selected ? this.selected.id : null,
      followingId: this.following ? this.following.id : null,
      camera: { scrollX: cam.scrollX, scrollY: cam.scrollY, zoom: cam.zoom },
      // The stockpile tiles: [{ x: 39, y: 29 }, ...] (older saves: the 3 x 3 square).
      stockpile: this.stockpileTiles().map((t) => ({ x: t.x, y: t.y })),
      // Trees and bushes marked in the Actions panel, by tile:
      // [{ x: 12, y: 30, kind: 'gather' }, { x: 14, y: 30, kind: 'clear' }, ...].
      gatherMarks: Object.keys(this.gatherMarks).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, kind: this.gatherMarks[key] };
      }),
    };
  },

  // Save button: snapshot -> text -> storage.
  saveGame() {
    const ui = this.scene.get('UI');
    if (this.gameOver) {
      ui.showNote('Nothing to save: the village is gone');
      return;
    }
    const ok = writeSaveText(JSON.stringify(this.makeSaveData()));
    ui.showNote(ok ? 'Game saved' : 'Could not save (the browser refused)');
  },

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
  },

  // Turn the saved letters back into the map grid.
  mapFromLetters(lines) {
    return lines.map((line) => line.split('').map((letter) => LETTER_TILES[letter]));
  },
});
