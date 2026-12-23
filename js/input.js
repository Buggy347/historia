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

    // + and -: faster and slower, on the main keys and the number pad. (Key
    // codes: Firefox has its own for the main ones. Not with Ctrl, which is
    // the browser's own zoom.)
    for (const [codes, step] of [[[187, 61, 107], 1], [[189, 173, 109], -1]]) {
      for (const code of codes) {
        this.input.keyboard.addKey(code).on('down', (key, event) => {
          if (!event.ctrlKey && !event.metaKey) {
            this.stepSpeed(step);
          }
        });
      }
    }

    // N: the next idle villager (see status.js).
    this.input.keyboard.addKey('N').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {
        this.selectNextIdle();
      }
    });

    // Number keys 1, 2, 3: select that villager and slide the camera to
    // them, just like clicking their row in the panel. Key 1 is whoever is
    // FIRST in the list right now, key 2 the second, and so on. (So if
    // someone dies, the keys still match the numbers in the panel.)
    const buildKeys = buildMenuFor(this.placeKey).flatMap((group) => group.items);
    const numberKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    numberKeys.forEach((keyName, i) => {
      this.input.keyboard.addKey(keyName).on('down', () => {
        // In build mode, the keys pick what to build instead, in the Build
        // panel's order (buildMenuFor), and open that building's group.
        if (this.buildMode && buildKeys[i]) {
          this.setBuildChoice(buildKeys[i]);
          this.scene.get('UI').panels.build.openGroupOf(buildKeys[i]);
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
      const at = viewPoint(pointer);
      if (this.scene.get('UI').wheelScrollsHere(at.x, at.y)) {
        return;   // the wheel scrolls a villager list instead (see ui-scene.js)
      }
      // (setViewZoom keeps it between MIN_ZOOM and MAX_ZOOM.)
      this.setViewZoom(this.viewZoom() - deltaY * 0.001);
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
    this.nameLabel = this.add.text(0, 0, '', mapStyle('body', {
      fontStyle: 'normal',
      backgroundColor: '#000000aa',          // see-through black box
      padding: { x: 4, y: 2 },
    }))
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
      const at = viewPoint(pointer);
      if (this.scene.get('UI').isOverUI(at.x, at.y)) {
        return;
      }

      // In build mode, clicks place or remove wall blueprints instead.
      if (this.buildMode) {
        if (pointer.rightButtonDown()) {
          this.startGatherBox(pointer, 'build');   // right: a box that takes plans back
        } else if (pointer.event.shiftKey) {
          // Shift + click a plan: number it to be built first (see building.js).
          const tile = this.tileUnderPointer(pointer);
          this.toggleBuildOrder(tile.x, tile.y);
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
      // In zone mode the same kind of box draws (or removes) the picked zone.
      if (this.zoneMode) {
        this.startGatherBox(pointer, 'zone');
        return;
      }

      // RIGHT button: a click gives the selected villager(s) an order (when
      // it's let go, see finishDrag); a drag draws a box that cancels plans
      // and marks (see startCancelBox). It never changes the selection.
      if (pointer.rightButtonDown()) {
        this.rightPress = { x: at.x, y: at.y, tile: this.tileUnderPointer(pointer) };
        return;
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

    // ----- ZONE MODE -----
    // Z turns zone mode on and off: the Areas and Zones panel, drag boxes to
    // draw or remove the picked zone (a key of ZONES: stockpile, graveyard,
    // fields...). F opens it on Fields (or closes it if Fields shows).
    this.zoneMode = false;
    this.registry.set('zoneMode', false);   // the Areas and Zones panel follows this
    this.setZoneChoice(DEFAULT_ZONE);
    this.setStockChoice(this.stockSettings());   // what a drawn stockpile takes: everything
    // The crop the Fields zone draws: a key of CROPS, or FALLOW.
    this.setFarmChoice(this.cropsHere()[0] || FALLOW);
    this.input.keyboard.addKey('Z').on('down', () => {
      if (!this.scene.get('UI').menuOpen) {
        this.setZoneMode(!this.zoneMode);
      }
    });
    this.input.keyboard.addKey('F').on('down', () => {
      if (this.scene.get('UI').menuOpen) {
        return;
      }
      if (this.zoneMode && this.zoneChoice === 'field') {
        this.setZoneMode(false);
      } else {
        this.setZoneMode(true);
        this.setZoneChoice('field');
      }
    });

    // X opens (or closes) the Production panel (see production-window.js).
    this.input.keyboard.addKey('X').on('down', () => {
      const ui = this.scene.get('UI');
      if (!ui.menuOpen) {
        ui.togglePanel('production');
      }
    });

    // Esc: leave build, gather or zone mode if one is on, or close an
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
      } else if (ui.tradeOpen) {
        ui.closeTrade();   // the trade window (see trade-window.js)
      } else if (ui.menuOpen) {
        ui.closeMenu();
      } else if (ui.openPanel) {
        ui.setOpenPanel(null);   // a bottom-bar panel (Villagers, Research)
      } else {
        ui.openMenu();
      }
    });

    // Dragging: the box being dragged (gather, stockpile, farm mode, or a
    // right-drag in build mode) grows to wherever the mouse is; in build
    // mode a left-drag stretches the line of walls.
    this.input.on('pointermove', (pointer) => {
      if (this.rightPress) {
        const at = viewPoint(pointer);
        if (Phaser.Math.Distance.Between(this.rightPress.x, this.rightPress.y, at.x, at.y) <= RIGHT_DRAG) {
          return;   // still a click
        }
        if (this.buildMode || this.gatherMode || this.zoneMode) {
          this.rightPress = null;   // (a mode was turned on in between)
        } else {
          this.startCancelBox(pointer);
        }
      }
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
    });

    // Letting go of the mouse button (also outside the game window) finishes
    // a gather box (everything inside it gets marked or unmarked) or a line
    // of walls (the blueprints are placed).
    const finishDrag = (pointer) => {
      if (this.rightPress) {
        // The right button, not dragged: an order.
        this.rightPress = null;
        if (pointer.button === 2 && this.selection.length > 0 && !this.scene.get('UI').menuOpen &&
            !this.buildMode && !this.gatherMode && !this.zoneMode) {
          this.orderSelection(pointer);
        }
      }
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
    this.rightPress = null;  // the right button is down, not dragged yet: { x, y, tile } (null = no)
    // (Both drag previews are drawn under the villagers, at depth 4.5:
    // villagers are at 5, so they stay clearly visible on top.)
    this.gatherBoxGraphics = this.add.graphics().setDepth(4.5);   // draws it
    this.wallLine = null;    // the line of walls being dragged (null = none)
    this.wallLineGraphics = this.add.graphics().setDepth(4.5);
    this.wallLineLabel = titled(this.add.text(0, 0, '', mapStyle('small')))   // "6 walls · 30 wood"
      .setOrigin(0.5, 1).setDepth(8).setVisible(false);
  },
});
