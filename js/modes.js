// modes.js - part of Historia (see DESIGN.md for how the files fit together).
//  Build, gather, stockpile and farm modes: turning them on and off, what
//  they place, the line of walls and the dragged box. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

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
    if (!on && this.gatherBox && this.gatherBox.kind === 'build') {
      // ...or of a right-drag box: forget it.
      this.gatherBox = null;
      this.gatherBoxGraphics.clear();
      this.wallLineLabel.setVisible(false);
    }
    this.drawBuildGhost(this.input.activePointer);   // (or take it away)
  },

  // Q (step -1) or E (+1): turn what build mode places by a quarter turn.
  // Only for buildings the player turns (a bed: turns 'player' in TILES).
  turnBuild(step) {
    if (!this.buildMode || this.scene.get('UI').menuOpen) {
      return;
    }
    if (!this.buildTurns()) {
      this.scene.get('UI').showNote(TILES[this.buildChoice].build.label + ' can\'t be turned');
      return;
    }
    this.buildTurn = (this.buildTurn + step + 4) % 4;
    if (this.wallLine) {
      this.drawWallLine();
    } else {
      this.drawBuildGhost(this.input.activePointer);
    }
  },

  // Does the current Build choice turn by the player (Q / E)?
  buildTurns() {
    return TILES[TILES[this.buildChoice].build.plan].turns === 'player';
  },

  // In build mode, with nothing being dragged: for a building the player
  // turns, its plan drawn under the mouse the way it will be placed.
  drawBuildGhost(pointer) {
    const g = this.wallLineGraphics;
    if (this.wallLine || this.gatherBox || !g) {
      return;   // a line or box is being dragged (see drawWallLine), or not made yet
    }
    g.clear();
    if (!this.buildMode || !this.buildTurns() || !pointer ||
        this.scene.get('UI').isOverUI(viewPoint(pointer).x, viewPoint(pointer).y)) {
      return;
    }
    const t = this.tileUnderPointer(pointer);
    const plan = TILES[this.buildChoice].build.plan;
    g.setAlpha(this.canPlaceBlueprint(t.x, t.y) ? 0.8 : 0.35);
    drawShapes(g, turnShapes(TILES[plan].art, this.buildTurn), t.x * TILE_SIZE, t.y * TILE_SIZE);
  },

  // The mouse button went down: start a line on that tile.
  startWallLine(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.wallLine = { startX: tile.x, startY: tile.y, endX: tile.x, endY: tile.y };
    this.drawWallLine();
  },

  // The mouse moved: the line stretches toward it.
  updateWallLine(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.wallLine.endX = tile.x;
    this.wallLine.endY = tile.y;
    this.drawWallLine();
  },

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
  },

  // Draw the preview: light blue where a wall will be planned, faint red
  // where the tile is blocked (it gets skipped). Plus "6 walls · 30 wood".
  drawWallLine() {
    const g = this.wallLineGraphics;
    g.clear();
    g.setAlpha(1);
    let count = 0;
    const cost = {};   // { wood: 30 } or { stone: 36 }
    for (const t of this.wallLineTiles()) {
      const plan = this.planAt(t.x, t.y);   // what would be planned here (null = blocked)
      g.fillStyle(plan ? 0x4d9be6 : COLORS.mark, plan ? 0.45 : 0.25);
      g.fillRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      if (plan) {
        g.lineStyle(1, 0x8fd3ff);
        g.strokeRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        if (TILES[plan].turns === 'player') {
          // A bed: its outline the way it will face (Q / E turn it).
          drawShapes(g, turnShapes(TILES[plan].art, this.buildTurn), t.x * TILE_SIZE, t.y * TILE_SIZE);
        }
        count++;
        const item = BUILD_PLANS[plan].item || 'wood';
        cost[item] = (cost[item] || 0) + BUILD_PLANS[plan].cost;   // a door on a wall costs less
      }
    }
    const l = this.wallLine;
    const word = ' ' + TILES[this.buildChoice].build.label.toLowerCase() + (count === 1 ? ' · ' : 's · ');
    this.wallLineLabel
      .setText(count + word + (this.itemsText(cost) || '0 wood'))
      .setPosition(this.tileCenter(l.endX), l.endY * TILE_SIZE - 2)
      .setVisible(true);
  },

  // Amounts of items as text: { wood: 30, stone: 6 } -> "30 wood, 6 stone".
  itemsText(amounts) {
    return Object.keys(amounts).map((item) => amounts[item] + ' ' + ITEMS[item].unit).join(', ');
  },

  // The mouse button was let go: plan walls on every free tile of the line.
  finishWallLine() {
    const tiles = this.wallLineTiles();
    this.cancelWallLine();
    this.placeBlueprints(tiles);
    playSound(this, 'place');
  },

  // Forget the line and hide its preview.
  cancelWallLine() {
    this.wallLine = null;
    this.wallLineGraphics.clear();
    this.wallLineLabel.setVisible(false);
    this.drawBuildGhost(this.input.activePointer);
  },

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
    this.drawBuildGhost(this.input.activePointer);
  },

  // Pick what a left-drag does in stockpile mode: 'add' or 'remove' (the
  // stockpile), 'graveyard' or 'removeGraveyard' (see burial.js).
  setZoneChoice(choice) {
    this.zoneChoice = choice;
    this.registry.set('zoneChoice', choice);   // the Stockpile panel highlights it
  },

  // Is the Stockpile panel drawing the graveyard (not the stockpile)?
  isGraveyardChoice() {
    return this.zoneChoice === 'graveyard' || this.zoneChoice === 'removeGraveyard';
  },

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
  },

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
  },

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
  },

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
  },

  // Only one of build, gather, stockpile and farm mode is on at a time:
  // turn off every mode but "keep".
  otherModesOff(keep) {
    if (keep !== 'build' && this.buildMode) this.setBuildMode(false);
    if (keep !== 'gather' && this.gatherMode) this.setGatherMode(false);
    if (keep !== 'zone' && this.zoneMode) this.setZoneMode(false);
    if (keep !== 'farm' && this.farmMode) this.setFarmMode(false);
  },

  // Pick what a left-drag does in farm mode: a key of CROPS (draw a field of
  // it), or 'remove'.
  setFarmChoice(choice) {
    this.farmChoice = choice;
    this.registry.set('farmChoice', choice);   // the Farm panel highlights it
  },

  // The tile under the mouse, kept inside the map.
  tileUnderPointer(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return {
      x: Phaser.Math.Clamp(Math.floor(world.x / TILE_SIZE), 0, MAP_WIDTH - 1),
      y: Phaser.Math.Clamp(Math.floor(world.y / TILE_SIZE), 0, MAP_HEIGHT - 1),
    };
  },

  // The mouse button went down in gather, stockpile or farm mode (or the
  // right button in build mode): start a box on that tile. "kind" says
  // which: 'gather' (mark trees and bushes), 'zone' (stockpile tiles),
  // 'field' or 'build' (take plans back). The left button makes a
  // "mark"/"add" box, the right button an "unmark"/"remove" box.
  startGatherBox(pointer, kind) {
    const tile = this.tileUnderPointer(pointer);
    this.gatherBox = {
      kind: kind || 'gather',
      startX: tile.x, startY: tile.y,   // where the drag started
      endX: tile.x, endY: tile.y,       // where the mouse is now
      // Right button: always unmark/remove. In stockpile mode the left
      // button removes too if the Stockpile panel has "Remove" picked.
      unmark: pointer.rightButtonDown() ||
        (kind === 'zone' && (this.zoneChoice === 'remove' || this.zoneChoice === 'removeGraveyard')) ||
        (kind === 'field' && this.farmChoice === 'remove'),
      // (Stockpile mode: the stockpile, or the graveyard.)
      graveyard: kind === 'zone' && this.isGraveyardChoice(),
    };
    if (kind === 'build') {
      // Build mode (a right-drag): the tile it starts on says what the box
      // does (see buildBoxChange). On a building marked to be taken down:
      // keep them; on a finished building: take them down; anywhere else:
      // cancel plans and take-down marks. (Plans are taken back in both.)
      const start = this.tileInfo(tile.x, tile.y);
      this.gatherBox.how = start && start.restoreTo ? 'unmark' : start && start.removeAs ? 'takeDown' : 'cancel';
      this.wallLineGraphics.clear();   // (the bed under the mouse, see drawBuildGhost)
    }
    this.drawGatherBox();
  },

  // A build box's label at the mouse: what letting go will do, like
  // "Cancel 3 plans" or "Take down 4: +32 wood".
  showBuildBoxLabel(area) {
    const how = this.gatherBox.how;
    let plans = 0;
    let marks = 0;
    const refund = {};
    for (let y = area.top; y <= area.bottom; y++) {
      for (let x = area.left; x <= area.right; x++) {
        const after = this.buildBoxChange(x, y, how);
        if (after === undefined) {
          continue;
        }
        if (this.tileInfo(x, y).cancelTo) {
          plans++;
        } else {
          marks++;
          if (how === 'takeDown' && TAKE_DOWN[after]) {
            const item = TAKE_DOWN[after].item || 'wood';
            refund[item] = (refund[item] || 0) + TAKE_DOWN[after].refund;
          }
        }
      }
    }
    const parts = [];
    if (plans > 0) {
      parts.push('Cancel ' + plans + (plans === 1 ? ' plan' : ' plans'));
    }
    if (marks > 0 && how === 'takeDown') {
      const back = this.itemsText(refund);
      parts.push('Take down ' + marks + (back ? ': +' + back.replace(/, /g, ', +') : ''));
    } else if (marks > 0) {
      parts.push('Keep ' + marks + (marks === 1 ? ' building' : ' buildings'));
    }
    const b = this.gatherBox;
    this.wallLineLabel
      .setText(parts.join('  \u00b7  ') || 'Nothing to remove')
      .setPosition(this.tileCenter(b.endX), b.endY * TILE_SIZE - 2)
      .setVisible(true);
  },

  // The mouse moved while dragging: the box's far corner follows it.
  updateGatherBox(pointer) {
    const tile = this.tileUnderPointer(pointer);
    this.gatherBox.endX = tile.x;
    this.gatherBox.endY = tile.y;
    this.drawGatherBox();
  },

  // The box from corner to corner, whichever way it was dragged.
  gatherBoxArea() {
    const b = this.gatherBox;
    return {
      left: Math.min(b.startX, b.endX), right: Math.max(b.startX, b.endX),
      top: Math.min(b.startY, b.endY), bottom: Math.max(b.startY, b.endY),
    };
  },

  // Draw the box: see-through yellow to mark trees and bushes, tan to add
  // stockpile tiles, red to unmark or remove.
  drawGatherBox() {
    const g = this.gatherBoxGraphics;
    const area = this.gatherBoxArea();
    const kind = this.gatherBox.kind;
    let color = this.gatherBox.graveyard ? BURIAL.graveyardColor : kind === 'zone' ? 0xfdcbb0
      : kind === 'field' ? 0xfbb954 : ACTIONS[this.actionChoice].color;
    if (this.gatherBox.unmark) {
      color = COLORS.mark;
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
    if (kind === 'build') {
      this.showBuildBoxLabel(area);
    }
  },

  // The mouse button was let go: mark (or unmark) everything in the box, or
  // add (or remove) stockpile tiles.
  finishGatherBox() {
    const area = this.gatherBoxArea();
    const mark = !this.gatherBox.unmark;
    const kind = this.gatherBox.kind;
    const graveyard = this.gatherBox.graveyard;
    const how = this.gatherBox.how;   // (a build box, see startGatherBox)
    this.gatherBox = null;
    this.gatherBoxGraphics.clear();
    playSound(this, 'place');
    if (kind === 'build') {
      this.applyBuildBox(area, how);
      this.wallLineLabel.setVisible(false);
      this.drawBuildGhost(this.input.activePointer);
    } else if (kind === 'field') {
      this.setFieldArea(area.left, area.top, area.right, area.bottom, mark ? this.farmChoice : null);
    } else if (graveyard) {
      this.setGraveyardArea(area.left, area.top, area.right, area.bottom, mark);
    } else if (kind === 'zone') {
      const allDone = this.setStockpileArea(area.left, area.top, area.right, area.bottom, mark);
      if (!allDone) {
        this.scene.get('UI').showNote('The stockpile keeps at least 2 tiles');
      }
    } else {
      this.markGatherArea(area.left, area.top, area.right, area.bottom, mark, this.actionChoice);
    }
  },
});
