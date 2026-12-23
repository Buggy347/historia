// modes.js - part of Historia (see DESIGN.md for how the files fit together).
//  Build, gather and zone modes: turning them on and off, what
//  they place, the line of walls and the dragged box. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Turn build mode on or off. (Build, gather and zone mode are never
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
        if (BUILD_PLANS[plan].cost > 0) {   // (an earth wall costs nothing)
          cost[item] = (cost[item] || 0) + BUILD_PLANS[plan].cost;   // a door on a wall costs less
        }
      }
    }
    const l = this.wallLine;
    const word = ' ' + TILES[this.buildChoice].build.label.toLowerCase() + (count === 1 ? ' · ' : 's · ');
    this.wallLineLabel
      .setText(count + word + (this.itemsText(cost) || (count > 0 ? 'no materials' : '0 wood')))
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

  // Why the village can't build this (a key of BUILDABLE) here and now: the
  // wrong place, too early, or a tech it doesn't know ("places", "fromYear"
  // and "tech" of its "build" in TILES). '' if it can.
  whyNotBuildable(kind) {
    const build = TILES[kind].build;
    if (placeSeverity(build, this.placeKey) <= 0) {
      return 'Not built in ' + this.place.name;
    }
    const from = placeValue(build.fromYear, this.placeKey);
    if (this.calendar.year < from) {
      return 'Not built here before ' + formatYear(from);
    }
    return this.isUnlocked(build.tech) ? '' : this.lockedNote(build.tech);
  },

  // Pick what build mode places: a key of BUILDABLE, like 'wall' or 'door'.
  // Not if it can't be built here now (see whyNotBuildable).
  setBuildChoice(choice) {
    const why = this.whyNotBuildable(choice);
    if (why) {
      this.scene.get('UI').showNote(why);
      return;
    }
    this.buildChoice = choice;
    this.registry.set('buildChoice', choice);   // the Build panel highlights it
    this.drawBuildGhost(this.input.activePointer);
  },

  // Pick which zone a drag draws (left) or removes (right) in zone mode: a
  // key of ZONES (settings.js).
  setZoneChoice(choice) {
    this.zoneChoice = choice;
    this.registry.set('zoneChoice', choice);   // the Areas and Zones panel highlights it
    if (this.zoneMode) {
      this.hint('zone:' + choice);   // (a tutorial hint for this zone, if there is one)
    }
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
    if (this.gatherMode) {
      this.hint('action:' + choice);   // (a tutorial hint for this action, if there is one)
    }
  },

  // Turn gather mode on or off. (Only one of build, gather and zone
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

  // Turn zone mode on or off (the Areas and Zones panel: stockpile,
  // graveyard, fields... see ZONES). Only one of build, gather and zone mode
  // is on at a time.
  setZoneMode(on) {
    if (on) {
      this.otherModesOff('zone');
    }
    this.zoneMode = on;
    this.registry.set('zoneMode', on);
    if (!on && this.gatherBox && this.gatherBox.kind === 'zone') {
      // Leaving zone mode in the middle of a drag: forget the box.
      this.gatherBox = null;
      this.gatherBoxGraphics.clear();
    }
  },

  // Only one of build, gather and zone mode is on at a time: turn off every
  // mode but "keep".
  otherModesOff(keep) {
    if (keep !== 'build' && this.buildMode) this.setBuildMode(false);
    if (keep !== 'gather' && this.gatherMode) this.setGatherMode(false);
    if (keep !== 'zone' && this.zoneMode) this.setZoneMode(false);
  },

  // Pick the crop the Fields zone draws: a key of CROPS, or FALLOW.
  setFarmChoice(choice) {
    this.farmChoice = choice;
    this.registry.set('farmChoice', choice);   // the Areas and Zones panel highlights it
  },

  // The tile under the mouse, kept inside the map.
  tileUnderPointer(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return {
      x: Phaser.Math.Clamp(Math.floor(world.x / TILE_SIZE), 0, MAP_WIDTH - 1),
      y: Phaser.Math.Clamp(Math.floor(world.y / TILE_SIZE), 0, MAP_HEIGHT - 1),
    };
  },

  // The mouse button went down in gather or zone mode (or the right button
  // in build mode): start a box on that tile. "kind" says which: 'gather'
  // (mark trees and bushes), 'zone' (the zone picked in the Areas and Zones
  // panel, see ZONES) or 'build' (take plans back). The left button makes a
  // "mark"/"add" box, the right button an "unmark"/"remove" box.
  startGatherBox(pointer, kind) {
    const tile = this.tileUnderPointer(pointer);
    this.gatherBox = {
      kind: kind || 'gather',
      startX: tile.x, startY: tile.y,   // where the drag started
      endX: tile.x, endY: tile.y,       // where the mouse is now
      unmark: pointer.rightButtonDown(),
      zone: kind === 'zone' ? this.zoneChoice : null,   // (a key of ZONES)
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

  // A right-drag with no mode on: a red box that cancels everything asked for
  // inside it: building plans, buildings marked to be taken down, and marks
  // from the Actions panel. Buildings themselves stay. It starts where the
  // button went down (rightPress, see input.js).
  startCancelBox(pointer) {
    const from = this.rightPress.tile;
    this.rightPress = null;
    const to = this.tileUnderPointer(pointer);
    this.gatherBox = { kind: 'cancel', how: 'cancel', unmark: true, zone: null,
      startX: from.x, startY: from.y, endX: to.x, endY: to.y };
    this.drawGatherBox();
  },

  // A build or cancel box's label at the mouse: what letting go will do, like
  // "Cancel 3 plans" or "Take down 4: +32 wood".
  showBuildBoxLabel(area) {
    const how = this.gatherBox.how;
    let plans = 0;
    let marks = 0;
    // Marks from the Actions panel, on tiles and on animals (a cancel box only).
    let actions = this.gatherBox.kind === 'cancel'
      ? this.animalsIn(area.left, area.top, area.right, area.bottom).filter((a) => a.marked).length : 0;
    const refund = {};
    for (let y = area.top; y <= area.bottom; y++) {
      for (let x = area.left; x <= area.right; x++) {
        if (this.gatherBox.kind === 'cancel' && this.isGatherMarked(x, y)) {
          actions++;
        }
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
    if (actions > 0) {
      parts.push('Unmark ' + actions);
    }
    const b = this.gatherBox;
    this.wallLineLabel
      .setText(parts.join('  \u00b7  ') || (b.kind === 'cancel' ? 'Nothing to cancel' : 'Nothing to remove'))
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

  // Draw the box: see-through, in the action's or the zone's colour (ZONES), red to
  // unmark or remove.
  drawGatherBox() {
    const g = this.gatherBoxGraphics;
    const area = this.gatherBoxArea();
    const kind = this.gatherBox.kind;
    let color = kind === 'zone' ? ZONES[this.gatherBox.zone].color : ACTIONS[this.actionChoice].color;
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
    if (kind === 'build' || kind === 'cancel') {
      this.showBuildBoxLabel(area);
    }
  },

  // The mouse button was let go: mark (or unmark) everything in the box, or
  // add (or remove) a zone (see ZONES).
  finishGatherBox() {
    const area = this.gatherBoxArea();
    const mark = !this.gatherBox.unmark;
    const kind = this.gatherBox.kind;
    const zoneKey = this.gatherBox.zone;
    const zone = ZONES[zoneKey];
    const how = this.gatherBox.how;   // (a build box, see startGatherBox)
    this.gatherBox = null;
    this.gatherBoxGraphics.clear();
    playSound(this, 'place');
    if (kind === 'build') {
      this.applyBuildBox(area, how);
      this.wallLineLabel.setVisible(false);
      this.drawBuildGhost(this.input.activePointer);
    } else if (kind === 'cancel') {
      this.applyBuildBox(area, how);
      this.markGatherArea(area.left, area.top, area.right, area.bottom, false);
      this.wallLineLabel.setVisible(false);
    } else if (kind === 'zone') {
      const done = this[zone.set](area.left, area.top, area.right, area.bottom, mark, zoneKey);   // (the zone's key: setUseZone serves several)
      if (done === false && zone.limitNote) {
        this.scene.get('UI').showNote(zone.limitNote);
      }
    } else {
      this.markGatherArea(area.left, area.top, area.right, area.bottom, mark, this.actionChoice);
    }
  },
});
