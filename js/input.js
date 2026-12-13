// input.js - part of Historia (see DESIGN.md for how the files fit together).
//  The keyboard and mouse: what each key and click does (setupControls).
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Set up the keyboard and mouse (and the state they work on: the selection,
  // the modes). Runs once, from create().
  setupControls() {
    const cam = this.cameras.main;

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
        // In build mode, the keys pick what to build instead, in the Build
        // panel's order (BUILD_KEYS), and open that building's group.
        if (this.buildMode && BUILD_KEYS[i]) {
          this.setBuildChoice(BUILD_KEYS[i]);
          this.scene.get('UI').panels.build.openGroupOf(BUILD_KEYS[i]);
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
      if (this.scene.get('UI').wheelScrollsHere(pointer.x, pointer.y)) {
        return;   // the wheel scrolls a villager list instead (see ui-scene.js)
      }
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
    this.foodBarBack = this.add.rectangle(0, 0, 30, 5, 0x2e222f, 0.6)
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setVisible(false);
    this.foodBar = this.add.rectangle(0, 0, 30, 5, 0x1ebc73)
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    // ...and their health bar just below that, in pink. Same idea.
    this.healthBarBack = this.add.rectangle(0, 0, 30, 5, 0x2e222f, 0.6)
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

    // H opens (or closes) the help screen: all the controls (CONTROLS).
    this.input.keyboard.addKey('H').on('down', () => this.scene.get('UI').toggleHelp());

    // P opens (or closes) the Politics panel (see politics-window.js).
    this.input.keyboard.addKey('P').on('down', () => {
      const ui = this.scene.get('UI');
      if (!ui.menuOpen) {
        ui.togglePanel('politics');
      }
    });

    // C opens (or closes) the chronicle (see chronicle-window.js).
    this.input.keyboard.addKey('C').on('down', () => {
      const ui = this.scene.get('UI');
      if (!ui.menuOpen) {
        ui.togglePanel('chronicle');
      }
    });

    this.input.keyboard.addKey('B').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {   // (not while the pause menu is open)
        this.setBuildMode(!this.buildMode);
      }
    });
    // Q and E turn what build mode places (a bed: see "turns" in TILES),
    // a quarter turn left or right.
    this.input.keyboard.addKey('Q').on('down', () => this.turnBuild(-1));
    this.input.keyboard.addKey('E').on('down', () => this.turnBuild(1));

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
    this.setFarmChoice(this.cropsHere()[0] || FALLOW);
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
      if (this.buildMode) {
        this.drawBuildGhost(pointer);   // a bed under the mouse, turned (see modes.js)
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
      stroke: '#2e222f', strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(8).setVisible(false);
  },
});
