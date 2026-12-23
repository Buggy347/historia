// selection.js - part of Historia (see DESIGN.md for how the files fit together).
//  Selecting villagers (click, number keys, the drag box) and giving the
//  selection orders with right-click. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Select a villager (or pass null to clear the selection).
  select(villager) {
    this.selectMany(villager ? [villager] : []);
  },

  // Select a list of villagers (empty = nobody). Each gets a white ring; the
  // name and food and health bars only show when just one is selected.
  selectMany(list) {
    this.selection = list.filter((v) => !v.dead);
    this.selected = this.selection[0] || null;
    if (this.selected) {
      this.hint('select');
    }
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
  },

  // Shift + click on a villager: add them to the selection, or take them out.
  toggleSelected(villager) {
    if (this.selection.includes(villager)) {
      this.selectMany(this.selection.filter((v) => v !== villager));
    } else {
      this.selectMany([...this.selection, villager]);
    }
  },

  // The left button went down on empty ground: start a box there (in map
  // pixels, so it stays put if the camera moves).
  startSelectBox(pointer) {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.selectBox = {
      startX: world.x, startY: world.y, endX: world.x, endY: world.y,
      screenX: viewPoint(pointer).x, screenY: viewPoint(pointer).y,   // to tell a click from a drag
    };
  },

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
  },

  // The button was let go: select every villager inside the box. (With Shift
  // held, add them to who was already selected.) A click without dragging
  // just clears the selection.
  finishSelectBox(pointer) {
    const b = this.selectBox;
    this.selectBox = null;
    this.selectBoxGraphics.clear();
    const shift = pointer && pointer.event && pointer.event.shiftKey;
    const dragged = pointer && Phaser.Math.Distance.Between(b.screenX, b.screenY, viewPoint(pointer).x, viewPoint(pointer).y) > 6;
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
  },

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
    // (Guests and prisoners don't take orders, see quests.js and prisoners.js.)
    const group = this.selection.filter((v) => !this.isOutsider(v));
    if (group.length === 0) {
      if (this.selection.length > 0) ui.showNote((this.isGuest(this.selection[0]) ? 'A guest' : 'A prisoner') + ': they don\'t take orders');
      return;
    }

    // On an enemy: the drafted ones go after them (see combat.js).
    const enemy = this.fighterNear(world.x, world.y);
    if (enemy && this.isPeaceful(enemy)) {
      ui.showNote('Left-click the merchant to trade');
      return;
    }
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

    // On a wild animal: hunt it (see hunting.js). (Only drafted villagers or
    // children selected: they just walk there.)
    // One of our own: fetch it if it has strayed (see herding.js), or else just walk there.
    const animal = this.animalNear(world.x, world.y);
    const ours = animal && animal.tame && !animal.dead;
    if (ours && this.needsHerding(animal, 'leadHome') && group.some((v) => !v.drafted && !this.isChild(v))) {
      this.orderLeadHome(group, animal);
      return;
    }
    if (animal && !ours && group.some((v) => !v.drafted && !this.isChild(v))) {
      this.orderHunt(group, animal, pointer.event.shiftKey);
      return;
    }

    // On a bed: it becomes the selected villager's own bed (see rooms.js).
    // (Drafted villagers just walk there.)
    const burning = this.isOnFire(tileX, tileY);
    if (!burning && this.isBedAt(tileX, tileY) && !pointer.event.shiftKey && !group.some((v) => v.drafted)) {
      if (group.length > 1) {
        ui.showNote('Select one villager to give them this bed');
      } else if (this.isPrisonBed(tileX, tileY)) {
        ui.showNote('A prison bed: villagers don\'t sleep there');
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
    if (burning) {
      type = 'douse';                                      // flames: put them out (see blaze.js)
    } else if (this.isTile(tileX, tileY, 'tree')) {
      type = 'chop';                                       // a tree: chop it
    } else if (this.isTile(tileX, tileY, 'bush')) {
      type = 'harvest';                                    // a bush: pick berries
    } else if (this.isTile(tileX, tileY, 'herbs') && this.knows('herbalism')) {
      type = 'pickHerbs';                                  // healing herbs: pick them
    }
    // Drafted villagers and children don't work: they can only be sent to
    // walk somewhere.
    // During a strike, grown-ups refuse work orders too (see politics.js).
    const workers = type === 'move' ? group : group.filter((v) => !v.drafted && !this.isChild(v) && !this.onStrike(v));
    if (workers.length < group.length) {
      ui.showNote(group.some((v) => this.isChild(v)) ? 'Children do their chores on their own: they can only be sent to walk'
        : group.some((v) => this.onStrike(v)) ? 'On strike: they won\'t work until it\'s over'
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
  },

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
  },
});
