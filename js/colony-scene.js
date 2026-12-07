// colony-scene.js - part of Historia (see DESIGN.md for how the files fit together).
//  The colony scene: the world. create() builds it, update() runs every
//  frame. Its other methods are added by map.js, villagers.js, orders.js,
//  calendar.js, save.js and dev-tools.js.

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
    // Counts up to the next time sickness may spread (see spreadSickness).
    this.sicknessTimer = save && save.sicknessTimer ? save.sicknessTimer : 0;
    this.pendingEvent = null;   // a banner to show once the UI is ready
    this.choicePending = false; // true while a banner asks a question (Welcome / Turn away)
    this.nextVillagerId = save ? save.nextVillagerId : 1;
    // Picked bushes counting down to growing their berries back: a plain
    // list like [{ x: 5, y: 3, timeLeft: 42000 }] (see regrowLater).
    this.regrowing = save ? save.regrowing.map((r) => ({ x: r.x, y: r.y, timeLeft: r.timeLeft })) : [];
    // Tiles marked in gather mode, for idle villagers to do something with:
    // { '12,30': 'chop', '14,30': 'clear', '5,7': 'plant' } (tile x,y, and
    // a key of ACTIONS). Saved as a list of {x, y, kind}. An older save has
    // kind 'gather' (before chop and harvest were split) or none: it is
    // sorted by tile once the map exists (see below).
    this.gatherMarks = {};
    for (const m of (save && save.gatherMarks) || []) {
      this.gatherMarks[m.x + ',' + m.y] = ACTIONS[m.kind] ? m.kind : 'gather';
    }

    // Registry listeners and keyboard keys outlive a scene restart, so
    // remove them when this scene shuts down (see listen()).
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A loaded game remembers its own place and era.
    // (A save from a place or era that's no longer in the game uses the
    // default one instead, see DEFAULT_PLACE.)
    if (save) {
      this.registry.set('place', PLACES[save.place] ? save.place : DEFAULT_PLACE);
      this.registry.set('era', ERAS[save.era] ? save.era : DEFAULT_ERA);
    }

    // The place chosen on the start screen. It decides what the land looks
    // like. (If there's no choice, for example while testing, use the default.)
    this.place = PLACES[this.registry.get('place')] || PLACES[DEFAULT_PLACE];

    // The stockpile: the tiles where the village keeps its food and wood, as
    // a set like { '39,29': true, ... } (tile x,y). The player can add and
    // remove tiles anywhere (Stockpile in the bottom bar). A new game starts
    // with a 3 x 3 square in the middle of the map; a loaded game has its own.
    // (We need this before making the map, so the map can keep it clear.)
    this.stockpileZone = {};
    if (save && save.stockpile) {
      for (const t of save.stockpile) {
        this.stockpileZone[t.x + ',' + t.y] = true;
      }
    } else {
      // (Older saves without stockpile tiles get the starting square too.)
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      const half = Math.floor(STOCKPILE_SIZE / 2);   // 1 for a 3 x 3 stockpile
      for (let y = midY - half; y < midY - half + STOCKPILE_SIZE; y++) {
        for (let x = midX - half; x < midX - half + STOCKPILE_SIZE; x++) {
          this.stockpileZone[x + ',' + y] = true;
        }
      }
    }

    // Fields (see farming.js): { 'x,y': { crop, sown, growth } }. Saved as a
    // list of { x, y, crop, sown, growth, soil, last, next }; older saves have
    // none (and older fields have no soil yet: they start rich).
    this.fields = {};
    const knownCrop = (crop) => CROPS[crop] !== undefined || crop === FALLOW;
    for (const f of (save && save.fields) || []) {
      this.fields[f.x + ',' + f.y] = {
        crop: knownCrop(f.crop) ? f.crop : DEFAULT_CROP, sown: f.sown && CROPS[f.crop] !== undefined, growth: f.growth,
        soil: f.soil !== undefined ? f.soil : ROTATION.start, last: CROPS[f.last] ? f.last : null,
      };
      if (knownCrop(f.next)) {
        this.fields[f.x + ',' + f.y].next = f.next;   // the crop picked for after the reaping
      }
    }
    this.registry.set('fieldSize', Object.keys(this.fields).length);   // the Farm panel shows it

    // The grid of 'grass' / 'tree' / 'bush'...: random for a new game, or
    // turned back from letters for a loaded one.
    this.map = save ? this.mapFromLetters(save.map) : this.makeMap();
    // Old 'gather' marks: a tree is chopped, anything else harvested.
    for (const key of Object.keys(this.gatherMarks)) {
      if (this.gatherMarks[key] === 'gather') {
        const [mx, my] = key.split(',').map(Number);
        this.gatherMarks[key] = this.map[my][mx] === 'tree' ? 'chop' : 'harvest';
      }
    }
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

    // What's stored, drawn as stacks on the stockpile tiles (see
    // drawStockpile). A pen for the shapes, and number labels, made as
    // they're needed (the stockpile can grow).
    this.stockGraphics = this.add.graphics().setDepth(2);
    this.stockNumbers = [];
    this.registry.set('stockpileSize', this.stockpileTiles().length);   // the Stockpile panel shows it

    // The calendar. The village is founded on day 1 of spring, in the
    // starting year of the chosen era. "timeToday" counts how much of the
    // current day has passed, in ms. The UI shows the date (see dateText).
    // (Made before the villagers: their birth dates count back from today.)
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    this.calendar = save
      ? { day: save.calendar.day, season: save.calendar.season,
          year: save.calendar.year, timeToday: save.calendar.timeToday }
      : { day: 1, season: 0, year: era.startYear, timeToday: 0 };
    this.registry.set('date', this.dateText());

    // The villagers: the usual three for a new game, or the saved ones.
    this.villagers = this.makeVillagers(save ? save.villagers : null);
    this.refreshHomes();   // their beds (and the owner dots on them), see rooms.js
    // Fighters on other sides, like raiders (see combat.js). None in a new game.
    // Damaged walls and doors (see damageTile in combat.js): by "x,y".
    this.tileDamage = {};
    for (const d of (save && save.tileDamage) || []) {
      this.tileDamage[d.x + ',' + d.y] = { family: d.family, damage: d.damage };
    }
    this.tileDamageGraphics = this.add.graphics().setDepth(3);   // their red bars
    this.drawTileDamage();
    this.fighters = this.makeFighters(save ? save.fighters : null);
    // A raid going on right now (see startRaid): how it's going, or null.
    // The one-off events that have already happened (keys of EVENTS, see
    // checkEvents). Older saves have none.
    this.eventsDone = save && save.eventsDone ? [...save.eventsDone] : [];
    // Events whose entry points at something missing (see checkEventTable).
    this.eventProblems = this.checkEventTable();
    // Effects going on, like a war nearby (see EFFECTS and addEffect). Older
    // saves have none; one no longer in EFFECTS is dropped.
    this.effects = save && save.effects
      ? save.effects.filter((e) => EFFECTS[e.key]).map((e) => ({ key: e.key, until: e.until }))
      : [];
    this.raid = save && save.raid ? { killed: save.raid.killed, escaped: save.raid.escaped, stolen: { ...save.raid.stolen } } : null;
    this.startFighters(this.fighters);   // loaded fighters carry on fighting

    // The village's wood and stored food. We write them in the "registry",
    // a shared notebook that every scene can read. The UI scene shows them.
    // What the stockpile holds, one number per item (see ITEMS). Saves from
    // before the item rework have storedFood and wood (and maybe seeds) instead.
    // (A new game starts with STARTING_STOCK: seed for the first spring.)
    const saved = save ? (save.stock || { berries: save.storedFood, wood: save.wood, treeSeeds: save.seeds }) : { ...STARTING_STOCK };
    // Saves from before the rename have food and seeds: now berries and treeSeeds.
    if (saved.food !== undefined) { saved.berries = saved.food; }
    if (saved.seeds !== undefined) { saved.treeSeeds = saved.seeds; }
    this.stock = {};
    for (const item of ITEM_ORDER) {
      this.setStock(item, saved[item] || 0);
    }
    // Planted saplings growing (see growLater).
    this.growing = save && save.growing ? save.growing.map((g) => ({ x: g.x, y: g.y, plant: g.plant, timeLeft: g.timeLeft })) : [];

    // Whenever the stock of an item changes (a delivery, a meal), redraw the
    // stacks on the stockpile. Listening to the registry means we don't have
    // to remember to call drawStockpile() everywhere the stock changes.
    for (const item of ITEM_ORDER) {
      this.listen(stockKey(item), () => this.drawStockpile());
    }
    this.drawStockpile();

    // This year's harvest: 'good', 'normal' or 'bad'. The first year starts
    // normal; on the first day of each summer a new one is rolled.
    this.harvest = save ? save.harvest : 'normal';
    this.registry.set('harvest', this.harvest);
    this.showEffects();   // the effects going on, for the UI (see calendar.js)

    // What the village knows, and what it's researching (see research.js).
    this.makeResearch(save);

    // Game speed: 0 = paused, 1 = normal, 2 = double, 3 = triple.
    // lastSpeed remembers the speed to go back to when you unpause.
    this.lastSpeed = 1;
    this.setSpeed(save ? save.lastSpeed : 1);

    // Start the UI scene: a see-through layer on top of the game for
    // things that stay put on screen (the counters, the controls help).
    this.scene.launch('UI');

    // ----- CAMERA -----
    const cam = this.cameras.main;
    // The camera can't move past the edges of the map (see updateCameraBounds).
    this.updateCameraBounds();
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
        // In build mode, the keys pick what to build instead (see BUILDABLE).
        if (this.buildMode && BUILDABLE[i]) {
          this.setBuildChoice(BUILDABLE[i]);
          return;
        }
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
      this.updateCameraBounds();
    });

    // Things used to show who is selected (hidden until a click).
    // "selection" is everyone selected (one, or a group dragged with a box);
    // "selected" is the first of them (or null), for things about one villager.
    this.selection = [];
    this.selected = null;
    this.selectionRings = [];   // a white ring around each selected villager
    this.selectBox = null;      // the selection box being dragged (null = none)
    this.selectBoxGraphics = this.add.graphics().setDepth(4.5);
    this.following = null;   // the villager the camera is locked onto (if any)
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
        if (pointer.rightButtonDown()) {
          this.buildModeClick(pointer, true);   // true: the button just went down
        } else {
          this.startWallLine(pointer);          // left: drag a line of walls
        }
        return;
      }
      // In gather mode, pressing starts a box: drag it over trees and bushes,
      // and let go to mark (or, with the right button, unmark) them all.
      if (this.gatherMode) {
        this.startGatherBox(pointer, 'gather');
        return;
      }
      // In stockpile mode the same kind of box adds (or removes) stockpile tiles.
      if (this.zoneMode) {
        this.startGatherBox(pointer, 'zone');
        return;
      }
      // In farm mode the same kind of box draws (or removes) fields.
      if (this.farmMode) {
        this.startGatherBox(pointer, 'field');
        return;
      }

      // RIGHT-click: give the selected villager(s) an order.
      if (pointer.rightButtonDown()) {
        if (this.selection.length > 0) {
          this.orderSelection(pointer);
        }
        return; // right-clicks never change the selection
      }

      // LEFT-press on empty ground (not on a villager): start a selection box.
      // (A click without dragging clears the selection: see finishSelectBox.)
      if (objectsUnderPointer.length === 0) {
        this.startSelectBox(pointer);
      }
    });

    // ----- BUILD MODE -----
    // B turns build mode on and off; Esc turns it off.
    this.buildMode = false;
    this.registry.set('buildMode', false);   // the UI shows a sign while it's on
    // What build mode places: a key of BUILDABLE, like 'wall' (picked in the
    // Build panel).
    this.buildChoice = BUILDABLE[0];
    this.registry.set('buildChoice', this.buildChoice);
    // R drafts the selected villagers (or lets them go back to work). In a
    // group: if anyone isn't drafted yet, draft them all; else undraft them all.
    this.input.keyboard.addKey('R').on('down', () => {
      if (this.selection.length === 0 || this.scene.get('UI').menuOpen) {
        return;
      }
      const draft = this.selection.some((v) => !v.drafted);
      for (const villager of this.selection) {
        if (villager.drafted !== draft) {
          this.toggleDraft(villager);
        }
      }
    });

    // I opens (or closes) the info window of the selected villager.
    this.input.keyboard.addKey('I').on('down', () => {
      const ui = this.scene.get('UI');
      if (!ui.menuOpen) {
        ui.toggleInfo();
      }
    });

    // T opens (or closes) the research tree.
    this.input.keyboard.addKey('T').on('down', () => {
      const ui = this.scene.get('UI');
      if (!ui.menuOpen) {
        ui.togglePanel('research');
      }
    });

    this.input.keyboard.addKey('B').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {   // (not while the pause menu is open)
        this.setBuildMode(!this.buildMode);
      }
    });

    // ----- GATHER MODE -----
    // G turns gather mode on and off (mark trees and bushes for villagers).
    this.gatherMode = false;
    this.registry.set('gatherMode', false);   // the Gather panel follows this
    this.registry.set('gatherSummary', this.gatherSummary());
    // What a dragged box marks: a key of ACTIONS (picked in the Actions panel).
    this.actionChoice = DEFAULT_ACTION;
    this.registry.set('actionChoice', this.actionChoice);
    this.input.keyboard.addKey('G').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {
        this.setGatherMode(!this.gatherMode);
      }
    });

    // ----- STOCKPILE MODE -----
    // Z turns stockpile mode on and off (drag boxes to add or remove
    // stockpile tiles).
    this.zoneMode = false;
    this.registry.set('zoneMode', false);   // the Stockpile panel follows this
    // What a left-drag does in stockpile mode: 'add' (Draw) or 'remove'.
    this.setZoneChoice('add');
    this.input.keyboard.addKey('Z').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {
        this.setZoneMode(!this.zoneMode);
      }
    });

    // ----- FARM MODE -----
    // F turns farm mode on and off (drag boxes to draw or remove fields,
    // see farming.js). What a left-drag does: a key of CROPS, or 'remove'.
    this.farmMode = false;
    this.registry.set('farmMode', false);   // the Farm panel follows this
    this.setFarmChoice(DEFAULT_CROP);
    this.input.keyboard.addKey('F').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {
        this.setFarmMode(!this.farmMode);
      }
    });

    // Esc: leave build, gather, stockpile or farm mode if one is on, or close an
    // open panel; otherwise open or close the pause menu.
    this.input.keyboard.addKey('ESC').on('down', () => {
      const ui = this.scene.get('UI');
      if (ui.infoVillager) {
        ui.closeInfo();   // the villager info window first
      } else if (this.buildMode) {
        this.setBuildMode(false);
      } else if (this.gatherMode) {
        this.setGatherMode(false);
      } else if (this.zoneMode) {
        this.setZoneMode(false);
      } else if (this.farmMode) {
        this.setFarmMode(false);
      } else if (ui.menuOpen) {
        ui.closeMenu();
      } else if (ui.openPanel) {
        ui.setOpenPanel(null);   // a bottom-bar panel (Villagers, Research)
      } else {
        ui.openMenu();
      }
    });

    // Dragging: while a mouse button is held down in build mode, every tile
    // the mouse moves over gets a blueprint (or loses one). In gather mode,
    // the box being dragged grows to wherever the mouse is.
    this.input.on('pointermove', (pointer) => {
      if (this.selectBox) {
        this.updateSelectBox(pointer);
        return;
      }
      if (this.gatherBox) {
        this.updateGatherBox(pointer);
        return;
      }
      if (this.wallLine) {
        this.updateWallLine(pointer);   // the line of walls follows the mouse
        return;
      }
      if (!pointer.isDown || this.scene.get('UI').isOverUI(pointer.x, pointer.y)) {
        return;
      }
      if (this.buildMode && pointer.rightButtonDown()) {
        this.buildModeClick(pointer);   // right-drag: remove plans, mark walls
      }
    });

    // Letting go of the mouse button (also outside the game window) finishes
    // a gather box (everything inside it gets marked or unmarked) or a line
    // of walls (the blueprints are placed).
    const finishDrag = (pointer) => {
      if (this.selectBox) {
        this.finishSelectBox(pointer);
      }
      if (this.gatherBox) {
        this.finishGatherBox();
      }
      if (this.wallLine) {
        this.finishWallLine();
      } else if (this.wallLineLabel) {
        this.wallLineLabel.setVisible(false);   // hide the "+5 wood" take-down label
      }
    };
    this.input.on('pointerup', finishDrag);
    this.input.on('pointerupoutside', finishDrag);
    this.gatherBox = null;   // the box being dragged right now (null = none)
    // (Both drag previews are drawn under the villagers, at depth 4.5:
    // villagers are at 5, so they stay clearly visible on top.)
    this.gatherBoxGraphics = this.add.graphics().setDepth(4.5);   // draws it
    this.wallLine = null;    // the line of walls being dragged (null = none)
    this.wallLineGraphics = this.add.graphics().setDepth(4.5);
    this.wallLineLabel = this.add.text(0, 0, '', {   // "6 walls · 30 wood"
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(8).setVisible(false);

    // ----- A LOADED GAME: put the camera and selection back -----
    if (save) {
      cam.setZoom(save.camera.zoom);
      this.updateCameraBounds();
      cam.setScroll(save.camera.scrollX, save.camera.scrollY);
      // Saved as villager IDs (not the villagers themselves): find them again.
      const byId = (id) => this.villagers.find((v) => v.id === id) || null;
      // (Older saves have only selectedId: one villager.)
      const ids = save.selectedIds || (save.selectedId != null ? [save.selectedId] : []);
      this.selectMany(ids.map(byId).filter((v) => v !== null));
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
          text: 'Your village, ' + this.dateText() + '.'
            + (save.upgradedFrom ? '\n\nThis save was made by an older version of the game (v'
              + save.upgradedFrom + ') and has been upgraded.' : '')
            + '\n\nClick OK to carry on.' };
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

  // Turn build mode on or off. (Build, gather and stockpile mode are never
  // on together: turning one on turns the others off.)
  setBuildMode(on) {
    if (on) {
      this.otherModesOff('build');
    }
    this.buildMode = on;
    this.registry.set('buildMode', on);
    if (!on && this.wallLine) {
      this.cancelWallLine();   // leaving build mode in the middle of a drag
    }
  }

  // ----- THE LINE OF WALLS (left-drag in build mode) -----
  // The mouse button went down: start a line on that tile.
  startWallLine(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.wallLine = { startX: tile.x, startY: tile.y, endX: tile.x, endY: tile.y };
    this.drawWallLine();
  }

  // The mouse moved: the line stretches toward it.
  updateWallLine(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.wallLine.endX = tile.x;
    this.wallLine.endY = tile.y;
    this.drawWallLine();
  }

  // The tiles on the line. It goes straight across or straight up and down,
  // whichever way the mouse has moved further from where it started.
  wallLineTiles() {
    const l = this.wallLine;
    const tiles = [];
    if (Math.abs(l.endX - l.startX) >= Math.abs(l.endY - l.startY)) {
      const step = l.endX >= l.startX ? 1 : -1;   // across
      for (let x = l.startX; x !== l.endX + step; x += step) {
        tiles.push({ x: x, y: l.startY });
      }
    } else {
      const step = l.endY >= l.startY ? 1 : -1;   // up and down
      for (let y = l.startY; y !== l.endY + step; y += step) {
        tiles.push({ x: l.startX, y: y });
      }
    }
    return tiles;
  }

  // Draw the preview: light blue where a wall will be planned, faint red
  // where the tile is blocked (it gets skipped). Plus "6 walls · 30 wood".
  drawWallLine() {
    const g = this.wallLineGraphics;
    g.clear();
    let count = 0;
    let wood = 0;
    for (const t of this.wallLineTiles()) {
      const plan = this.planAt(t.x, t.y);   // what would be planned here (null = blocked)
      g.fillStyle(plan ? 0x5dade2 : 0xe74c3c, plan ? 0.45 : 0.25);
      g.fillRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      if (plan) {
        g.lineStyle(1, 0x85c1e9);
        g.strokeRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        count++;
        wood += BUILD_PLANS[plan].cost;   // a door on a wall costs less
      }
    }
    const l = this.wallLine;
    const word = ' ' + TILES[this.buildChoice].build.label.toLowerCase() + (count === 1 ? ' · ' : 's · ');
    this.wallLineLabel
      .setText(count + word + wood + ' wood')
      .setPosition(this.tileCenter(l.endX), l.endY * TILE_SIZE - 2)
      .setVisible(true);
  }

  // The mouse button was let go: plan walls on every free tile of the line.
  finishWallLine() {
    const tiles = this.wallLineTiles();
    this.cancelWallLine();
    this.placeBlueprints(tiles);
  }

  // Forget the line and hide its preview.
  cancelWallLine() {
    this.wallLine = null;
    this.wallLineGraphics.clear();
    this.wallLineLabel.setVisible(false);
  }

  // Pick what build mode places: a key of BUILDABLE, like 'wall' or 'door'.
  // Not if it needs a tech the village doesn't know (see research.js).
  setBuildChoice(choice) {
    const tech = TILES[choice].build.tech;
    if (!this.isUnlocked(tech)) {
      this.scene.get('UI').showNote(this.lockedNote(tech));
      return;
    }
    this.buildChoice = choice;
    this.registry.set('buildChoice', choice);   // the Build panel highlights it
  }

  // Pick what a left-drag does in stockpile mode: 'add' or 'remove'.
  setZoneChoice(choice) {
    this.zoneChoice = choice;
    this.registry.set('zoneChoice', choice);   // the Stockpile panel highlights it
  }

  // Pick what the Actions panel marks: a key of ACTIONS (not one that needs
  // a tech the village doesn't know).
  setActionChoice(choice) {
    const tech = ACTIONS[choice].tech;
    if (!this.isUnlocked(tech)) {
      this.scene.get('UI').showNote(this.lockedNote(tech));
      return;
    }
    this.actionChoice = choice;
    this.registry.set('actionChoice', choice);   // the Actions panel highlights it
  }

  // Turn gather mode on or off. (Only one of build, gather and stockpile
  // mode is on at a time.)
  setGatherMode(on) {
    if (on) {
      this.otherModesOff('gather');
    }
    this.gatherMode = on;
    this.registry.set('gatherMode', on);
    if (!on && this.gatherBox && this.gatherBox.kind === 'gather') {
      // Leaving gather mode in the middle of a drag: forget the box.
      this.gatherBox = null;
      this.gatherBoxGraphics.clear();
    }
  }

  // Turn stockpile mode on or off. (Only one of build, gather and stockpile
  // mode is on at a time.)
  setZoneMode(on) {
    if (on) {
      this.otherModesOff('zone');
    }
    this.zoneMode = on;
    this.registry.set('zoneMode', on);
    if (!on && this.gatherBox && this.gatherBox.kind === 'zone') {
      // Leaving stockpile mode in the middle of a drag: forget the box.
      this.gatherBox = null;
      this.gatherBoxGraphics.clear();
    }
  }

  // Turn farm mode on or off (draw fields, see farming.js).
  setFarmMode(on) {
    if (on) {
      this.otherModesOff('farm');
    }
    this.farmMode = on;
    this.registry.set('farmMode', on);
    if (!on && this.gatherBox && this.gatherBox.kind === 'field') {
      // Leaving farm mode in the middle of a drag: forget the box.
      this.gatherBox = null;
      this.gatherBoxGraphics.clear();
    }
  }

  // Only one of build, gather, stockpile and farm mode is on at a time:
  // turn off every mode but "keep".
  otherModesOff(keep) {
    if (keep !== 'build' && this.buildMode) this.setBuildMode(false);
    if (keep !== 'gather' && this.gatherMode) this.setGatherMode(false);
    if (keep !== 'zone' && this.zoneMode) this.setZoneMode(false);
    if (keep !== 'farm' && this.farmMode) this.setFarmMode(false);
  }

  // Pick what a left-drag does in farm mode: a key of CROPS (draw a field of
  // it), or 'remove'.
  setFarmChoice(choice) {
    this.farmChoice = choice;
    this.registry.set('farmChoice', choice);   // the Farm panel highlights it
  }

  // ----- THE GATHER BOX (drag to mark many at once) -----
  // The tile under the mouse, kept inside the map.
  tileUnderPointer(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return {
      x: Phaser.Math.Clamp(Math.floor(world.x / TILE_SIZE), 0, MAP_WIDTH - 1),
      y: Phaser.Math.Clamp(Math.floor(world.y / TILE_SIZE), 0, MAP_HEIGHT - 1),
    };
  }

  // The mouse button went down in gather or stockpile mode: start a box on
  // that tile. "kind" says which: 'gather' (mark trees and bushes) or 'zone'
  // (stockpile tiles). The left button makes a "mark"/"add" box, the right
  // button an "unmark"/"remove" box.
  startGatherBox(pointer, kind) {
    const tile = this.tileUnderPointer(pointer);
    this.gatherBox = {
      kind: kind || 'gather',
      startX: tile.x, startY: tile.y,   // where the drag started
      endX: tile.x, endY: tile.y,       // where the mouse is now
      // Right button: always unmark/remove. In stockpile mode the left
      // button removes too if the Stockpile panel has "Remove" picked.
      unmark: pointer.rightButtonDown() || (kind === 'zone' && this.zoneChoice === 'remove') ||
        (kind === 'field' && this.farmChoice === 'remove'),
    };
    this.drawGatherBox();
  }

  // The mouse moved while dragging: the box's far corner follows it.
  updateGatherBox(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.gatherBox.endX = tile.x;
    this.gatherBox.endY = tile.y;
    this.drawGatherBox();
  }

  // The box from corner to corner, whichever way it was dragged.
  gatherBoxArea() {
    const b = this.gatherBox;
    return {
      left: Math.min(b.startX, b.endX), right: Math.max(b.startX, b.endX),
      top: Math.min(b.startY, b.endY), bottom: Math.max(b.startY, b.endY),
    };
  }

  // Draw the box: see-through yellow to mark trees and bushes, tan to add
  // stockpile tiles, red to unmark or remove.
  drawGatherBox() {
    const g = this.gatherBoxGraphics;
    const area = this.gatherBoxArea();
    const kind = this.gatherBox.kind;
    let color = kind === 'zone' ? 0xd2b48c : kind === 'field' ? 0xe6c35c : ACTIONS[this.actionChoice].color;
    if (this.gatherBox.unmark) {
      color = 0xe74c3c;
    }
    const x = area.left * TILE_SIZE;
    const y = area.top * TILE_SIZE;
    const width = (area.right - area.left + 1) * TILE_SIZE;
    const height = (area.bottom - area.top + 1) * TILE_SIZE;
    g.clear();
    g.fillStyle(color, 0.2);
    g.fillRect(x, y, width, height);
    g.lineStyle(2, color, 0.9);
    g.strokeRect(x, y, width, height);
  }

  // The mouse button was let go: mark (or unmark) everything in the box, or
  // add (or remove) stockpile tiles.
  finishGatherBox() {
    const area = this.gatherBoxArea();
    const mark = !this.gatherBox.unmark;
    const kind = this.gatherBox.kind;
    this.gatherBox = null;
    this.gatherBoxGraphics.clear();
    if (kind === 'field') {
      this.setFieldArea(area.left, area.top, area.right, area.bottom, mark ? this.farmChoice : null);
    } else if (kind === 'zone') {
      const allDone = this.setStockpileArea(area.left, area.top, area.right, area.bottom, mark);
      if (!allDone) {
        this.scene.get('UI').showNote('The stockpile keeps at least 2 tiles');
      }
    } else {
      this.markGatherArea(area.left, area.top, area.right, area.bottom, mark, this.actionChoice);
    }
  }

  // In build mode: the left button places a wall blueprint on the tile under
  // the mouse. The right button removes a blueprint, or marks a finished
  // wall to be taken down, or unmarks a marked wall.
  // "isStart" is true when the button has just gone down (not while
  // dragging). The FIRST tile of a right-drag decides what the whole drag
  // does: starting on a marked wall unmarks walls, anything else marks them.
  // (Otherwise wiggling the mouse inside one tile would flip it back and forth.)
  buildModeClick(pointer, isStart) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tileX = Math.floor(world.x / TILE_SIZE);
    const tileY = Math.floor(world.y / TILE_SIZE);
    if (pointer.rightButtonDown()) {
      if (isStart) {
        const tile = this.tileInfo(tileX, tileY);
        this.dragUnmark = tile !== undefined && tile.restoreTo !== undefined;   // a marked tile
        this.dragRefund = 0;   // wood the tiles marked in this drag will give back
      }
      if (this.dragUnmark) {
        this.unmarkWall(tileX, tileY);
      } else {
        this.removeBlueprint(tileX, tileY);
        const before = this.map[tileY] ? this.map[tileY][tileX] : undefined;   // (undefined: off the map)
        this.markWallForRemoval(tileX, tileY);
        const after = before && this.map[tileY][tileX];
        if (after && after !== before && TAKE_DOWN[after]) {
          // Just marked: show the wood coming back, like "Take down: +8 wood".
          this.dragRefund += TAKE_DOWN[after].refund;
          this.wallLineLabel
            .setText('Take down: +' + this.dragRefund + ' wood')
            .setPosition(this.tileCenter(tileX), tileY * TILE_SIZE - 2)
            .setVisible(true);
        }
      }
    } else {
      this.placeBlueprint(tileX, tileY);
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
    this.updateGrowing(delta);

    // Everyone gets a little hungrier every frame. Over HUNGER_DRAIN_TIME
    // these little bits add up to 100, from full to empty.
    // ([...this.villagers] is a copy of the list, because someone might die
    // during this loop, and that removes them from the real list.)
    this.spreadSickness(delta);   // sick villagers may pass it on (see sickness.js)
    this.updateMoods(delta);      // moods drift, memories fade (see mood.js)
    for (const villager of [...this.villagers]) {
      // (Multiplied by the game speed: no hunger while paused, and faster
      // hunger at 2x or 3x.)
      villager.food -= (delta * this.speed / HUNGER_DRAIN_TIME) * 100;
      if (villager.food < 0) {
        villager.food = 0;   // can't go below empty
      }
      this.updateRest(villager, delta);   // tired while awake, rested while asleep (see sleep.js)
      this.updateWarmth(villager, delta); // cold outdoors in winter, warm in a room (see warmth.js)
      if (villager.dead) {
        continue;   // died of the cold
      }

      // Health: starving hurts, a little every frame. Otherwise (once they've
      // eaten) they slowly heal. Same speed maths as hunger.
      if (this.isStarving(villager)) {
        this.hurt(villager, (delta * this.speed / HEALTH_LOSS_TIME) * 100, 'starvation');
      }
      if (!villager.dead) {
        this.updateWound(villager, delta);   // bleeding, or healing (see villagers.js)
      }
      if (!villager.dead) {
        this.updateSickness(villager, delta);   // a disease (see sickness.js)
      }
      if (villager.dead) {
        continue;   // they've just died: nothing more to do for them
      }

      // A starving villager gets a red outline, so you can spot them
      // without selecting them. A drafted one a thick yellow outline.
      // Otherwise the outline is dark gray.
      if (this.isStarving(villager)) {
        villager.circle.setStrokeStyle(2, 0xff0000);
      } else if (villager.drafted) {
        villager.circle.setStrokeStyle(3, 0xf1c40f);
      } else if (villager.bleeding) {
        villager.circle.setStrokeStyle(3, WOUND.bleedColor);
      } else if (this.isSick(villager)) {
        villager.circle.setStrokeStyle(3, DISEASES[villager.sickness.disease].color);
      } else if (this.isCold(villager)) {
        villager.circle.setStrokeStyle(3, COLD.coldColor);
      } else {
        villager.circle.setStrokeStyle(2, 0x222222);
      }

      // A small marker for each kind of item (see ITEM_DOTS) follows the
      // villager, just above them, and only shows while they carry some of
      // it. (Items that share a dotKey, like all books, share one marker.)
      const carrying = {};
      for (const item of Object.keys(villager.carried)) {
        if (villager.carried[item] > 0 && ITEMS[item]) {
          carrying[ITEMS[item].dotKey || item] = true;
        }
      }
      for (const [key, dot] of Object.entries(villager.carryDots)) {
        dot.setPosition(villager.circle.x + ITEM_DOTS[key].dx, villager.circle.y + ITEM_DOTS[key].dy);
        dot.setVisible(carrying[key] === true);
      }
      // Their eyes, looking the way they face.
      this.drawEyes(villager);
    }
    // Fighters' eyes too.
    for (const fighter of this.fighters) {
      this.drawEyes(fighter);
    }
    // Busy villagers with an enemy close: cut the job short so they flee.
    this.checkThreats();

    // A white ring follows each selected villager.
    this.selection.forEach((v, i) => this.selectionRings[i].setPosition(v.circle.x, v.circle.y));

    // If ONE villager is selected, move the name and food bar to wherever
    // they are right now, and show how full they are.
    if (this.selection.length === 1) {
      const circle = this.selected.circle;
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

  // Set the game speed: 0 = paused, 1 = normal, 2 = double, 3 = triple,
  // 10 = years go by quickly. Phaser has a "timeScale" for its timers (this.time: rests, berry
  // regrowth) and its animations (this.tweens: walking, work bars).
  // Setting both to 2 makes everything happen twice as fast, and 0 freezes
  // it all. The camera doesn't use either, so it keeps working while paused.
  setSpeed(speed) {
    if (this.gameOver) {
      speed = 0;   // everyone has died: the game stays paused
    }
    if (this.choicePending) {
      speed = 0;   // a banner is asking a question: answer it first
    }
    this.speed = speed;
    if (speed > 0) {
      this.lastSpeed = speed;   // remember it for unpausing
    }
    this.time.timeScale = speed;
    this.tweens.timeScale = speed;
    this.registry.set('speed', speed);   // the UI highlights the right button
  }

  // Space bar: pause, or go back to the speed we had before pausing.
  togglePause() {
    if (this.scene.get('UI').menuOpen) {
      return;   // the pause menu is open: Esc or Resume carries on
    }
    if (this.speed === 0) {
      this.setSpeed(this.lastSpeed);
    } else {
      this.setSpeed(0);
    }
  }

  // The camera can't move past the edges of the map. At the bottom it may go
  // a little further, so the last row of the map can scroll up above the
  // bottom bar instead of hiding behind it. (The bar is BOTTOM_BAR_HEIGHT
  // pixels on screen; zoomed out, that covers more of the map, hence "/ zoom".)
  updateCameraBounds() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE + BOTTOM_BAR_HEIGHT / cam.zoom);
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

  // Select a villager (or pass null to clear the selection).
  select(villager) {
    this.selectMany(villager ? [villager] : []);
  }

  // Select a list of villagers (empty = nobody). Each gets a white ring; the
  // name and food and health bars only show when just one is selected.
  selectMany(list) {
    this.selection = list.filter((v) => !v.dead);
    this.selected = this.selection[0] || null;
    for (const ring of this.selectionRings) {
      ring.destroy();
    }
    this.selectionRings = this.selection.map((v) =>
      this.add.circle(v.circle.x, v.circle.y, 14).setStrokeStyle(2, 0xffffff));   // no fill = just a ring
    const one = this.selection.length === 1;
    for (const thing of [this.nameLabel, this.foodBarBack, this.foodBar, this.healthBarBack, this.healthBar]) {
      thing.setVisible(one);
    }
    if (one) {
      this.nameLabel.setText(this.selected.name);
    }
  }

  // Shift + click on a villager: add them to the selection, or take them out.
  toggleSelected(villager) {
    if (this.selection.includes(villager)) {
      this.selectMany(this.selection.filter((v) => v !== villager));
    } else {
      this.selectMany([...this.selection, villager]);
    }
  }

  // ----- SELECTION BOX (left-drag on the map) -----

  // The left button went down on empty ground: start a box there (in map
  // pixels, so it stays put if the camera moves).
  startSelectBox(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.selectBox = {
      startX: world.x, startY: world.y, endX: world.x, endY: world.y,
      screenX: pointer.x, screenY: pointer.y,   // to tell a click from a drag
    };
  }

  // The mouse moved: the far corner follows it. Drawn as a white box.
  updateSelectBox(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const b = this.selectBox;
    b.endX = world.x;
    b.endY = world.y;
    const g = this.selectBoxGraphics;
    g.clear();
    g.fillStyle(0xffffff, 0.1);
    g.fillRect(Math.min(b.startX, b.endX), Math.min(b.startY, b.endY),
      Math.abs(b.endX - b.startX), Math.abs(b.endY - b.startY));
    g.lineStyle(1, 0xffffff, 0.9);
    g.strokeRect(Math.min(b.startX, b.endX), Math.min(b.startY, b.endY),
      Math.abs(b.endX - b.startX), Math.abs(b.endY - b.startY));
  }

  // The button was let go: select every villager inside the box. (With Shift
  // held, add them to who was already selected.) A click without dragging
  // just clears the selection.
  finishSelectBox(pointer) {
    const b = this.selectBox;
    this.selectBox = null;
    this.selectBoxGraphics.clear();
    const shift = pointer && pointer.event && pointer.event.shiftKey;
    const dragged = pointer && Phaser.Math.Distance.Between(b.screenX, b.screenY, pointer.x, pointer.y) > 6;
    if (!dragged) {
      if (!shift) {
        this.select(null);
      }
      return;
    }
    const left = Math.min(b.startX, b.endX);
    const right = Math.max(b.startX, b.endX);
    const top = Math.min(b.startY, b.endY);
    const bottom = Math.max(b.startY, b.endY);
    const inside = this.villagers.filter((v) =>
      v.circle.x >= left && v.circle.x <= right && v.circle.y >= top && v.circle.y <= bottom);
    if (shift) {
      this.selectMany([...this.selection, ...inside.filter((v) => !this.selection.includes(v))]);
    } else {
      this.selectMany(inside);
    }
  }

  // ----- ORDERS FOR THE SELECTION (right-click) -----

  // Give everyone selected the order for the spot under the mouse: attack a
  // raider, walk somewhere, chop a tree or harvest a bush. A group sent to
  // walk somewhere spreads over the tiles around that spot instead of all
  // standing on one tile.
  orderSelection(pointer) {
    const ui = this.scene.get('UI');
    // Turn the mouse position into a tile position. pointer.x/y is where
    // the mouse is in the game WINDOW. Because the camera may be moved
    // or zoomed, we ask the camera where that is ON THE MAP.
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tileX = Math.floor(world.x / TILE_SIZE);
    const tileY = Math.floor(world.y / TILE_SIZE);
    const group = this.selection;

    // On an enemy: the drafted ones go after them (see combat.js).
    const enemy = this.fighterNear(world.x, world.y);
    if (enemy) {
      const drafted = group.filter((v) => v.drafted);
      if (drafted.length === 0) {
        ui.showNote('Draft first (R) to attack');
      }
      for (const villager of drafted) {
        this.orderAttack(villager, enemy);
      }
      return;
    }

    // On a bed: it becomes the selected villager's own bed (see rooms.js).
    // (Drafted villagers just walk there.)
    if (this.isBedAt(tileX, tileY) && !pointer.event.shiftKey && !group.some((v) => v.drafted)) {
      if (group.length > 1) {
        ui.showNote('Select one villager to give them this bed');
      } else {
        this.assignBed(group[0], tileX, tileY);
        const room = this.homeOf(group[0]);
        ui.showNote('This is now ' + group[0].name + "'s bed" +
          (room ? ', in a room of ' + room.size + ' tiles' : ' (outdoors: no room around it)'));
      }
      return;
    }

    // What kind of order is it? Depends on what was clicked.
    let type = 'move';                                   // grass: walk there
    if (this.isTile(tileX, tileY, 'tree')) {
      type = 'chop';                                       // a tree: chop it
    } else if (this.isTile(tileX, tileY, 'bush')) {
      type = 'harvest';                                    // a bush: pick berries
    }
    // Drafted villagers and children don't work: they can only be sent to
    // walk somewhere.
    const workers = type === 'move' ? group : group.filter((v) => !v.drafted && !this.isChild(v));
    if (workers.length < group.length) {
      ui.showNote(group.some((v) => this.isChild(v)) ? 'Children don\'t work: they can only be sent to walk'
        : 'Drafted villagers can only move or attack');
    }
    // Where each one goes: for a move, spread over nearby free tiles.
    const spots = type === 'move' ? this.spreadTiles(tileX, tileY, workers.length) : [];
    workers.forEach((villager, i) => {
      const spot = type === 'move' ? spots[i] : { x: tileX, y: tileY };
      if (!spot) {
        return;   // no tile for them (the spot can't be walked on)
      }
      const order = { type: type, x: spot.x, y: spot.y };
      if (pointer.event.shiftKey) {
        // SHIFT held: add it to the end of the villager's queue.
        this.queueOrder(villager, order);
      } else {
        // Plain right-click: forget the queue and do this right now.
        this.clearQueue(villager);
        this.startOrder(villager, order);
      }
    });
  }

  // Up to "count" walkable tiles, starting with (x, y) and then the closest
  // ones around it (reachable from it, so not behind a wall). Empty if (x, y)
  // itself can't be walked on.
  spreadTiles(x, y, count) {
    if (!this.isWalkable(x, y)) {
      return [];
    }
    const tiles = [{ x: x, y: y }];
    const seen = new Set([x + ',' + y]);
    for (let i = 0; i < tiles.length && tiles.length < count; i++) {
      for (const d of DIRECTIONS) {
        const nx = tiles[i].x + d.dx;
        const ny = tiles[i].y + d.dy;
        if (this.isWalkable(nx, ny) && !seen.has(nx + ',' + ny) && tiles.length < count) {
          seen.add(nx + ',' + ny);
          tiles.push({ x: nx, y: ny });
        }
      }
    }
    return tiles;
  }
}


