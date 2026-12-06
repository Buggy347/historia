// map.js - part of Historia (see DESIGN.md for how the files fit together).
//  The map: tiles, drawing them, the stockpile, blueprints, berry regrowth
//  and pathfinding. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Plan a wall or a door (whatever is chosen in the Build panel) at (x, y).
  placeBlueprint(x, y) {
    this.placeBlueprints([{ x: x, y: y }]);
  },

  // The plan that would be placed at (x, y) with the current Build choice,
  // or null if it can't go there. A wall: only on open ground, not in the
  // stockpile. A door: the same, or on a finished wall (which becomes a door).
  planAt(x, y) {
    const open = this.isTile(x, y, 'grass') && !this.isInStockpile(x, y);
    if (this.buildChoice === 'bed') {
      return open ? 'bedBlueprint' : null;
    }
    if (this.buildChoice === 'door') {
      if (open) {
        return 'doorBlueprint';
      }
      return this.isTile(x, y, 'wall') ? 'wallDoorPlan' : null;
    }
    return open ? 'blueprint' : null;
  },

  // Can the current choice (wall or door) be planned at (x, y)?
  canPlaceBlueprint(x, y) {
    return this.planAt(x, y) !== null;
  },

  // The wood the plan at (x, y) still needs (0 if there's no plan there).
  planCost(x, y) {
    const plan = BUILD_PLANS[this.map[y][x]];
    return plan ? plan.cost : 0;
  },

  // Plan walls or doors on a list of tiles, like [{x: 5, y: 3}, ...] (a
  // dragged line). Tiles where it can't go are skipped. Redrawn once.
  placeBlueprints(tiles) {
    let changed = false;
    for (const t of tiles) {
      const plan = this.planAt(t.x, t.y);
      if (plan) {
        this.map[t.y][t.x] = plan;
        changed = true;
      }
    }
    if (changed) {
      this.drawMap();
    }
  },

  // Take back a wall or door plan at (x, y). A door planned on a wall goes
  // back to being a plain wall. (Anyone on their way to build it will notice
  // it's gone and give up; see continueBuild.)
  removeBlueprint(x, y) {
    if (this.isTile(x, y, 'blueprint') || this.isTile(x, y, 'doorBlueprint') || this.isTile(x, y, 'bedBlueprint')) {
      this.map[y][x] = 'grass';
      this.drawMap();
    } else if (this.isTile(x, y, 'wallDoorPlan')) {
      this.map[y][x] = 'wall';
      this.drawMap();
    }
  },

  // Mark a finished wall or door at (x, y) to be taken down. It stays what
  // it is (a wall still blocks walking, a door can still be walked through)
  // until an idle villager takes it down: see findDeconstructWork.
  markWallForRemoval(x, y) {
    if (this.isTile(x, y, 'wall')) {
      this.map[y][x] = 'wallRemove';
      this.drawMap();
    } else if (this.isTile(x, y, 'door')) {
      this.map[y][x] = 'doorRemove';
      this.drawMap();
    } else if (this.isTile(x, y, 'bed')) {
      this.map[y][x] = 'bedRemove';
      this.drawMap();
    }
  },

  // ----- GATHER MARKS (gather mode) -----
  // Mark a tree or berry bush at (x, y) for an idle villager to chop or
  // harvest (see findGatherWork). A picked bush can be marked too: it's
  // harvested once its berries have grown back.
  markGather(x, y) {
    this.markGatherArea(x, y, x, y, true);
  },

  // Take the mark off the tile at (x, y).
  unmarkGather(x, y) {
    this.markGatherArea(x, y, x, y, false);
  },

  // Mark (mark = true) or unmark (mark = false) every tree and bush in the
  // box from (left, top) to (right, bottom), corners included. This is what a
  // dragged box in gather mode does. Other tiles in the box are left alone.
  // The map is redrawn only once at the end, so even a big box is quick.
  // "kind" is what the Actions panel has picked: 'gather' (chop trees, harvest
  // bushes) or 'clear' (dig up bushes for good; trees are left alone).
  markGatherArea(left, top, right, bottom, mark, kind) {
    kind = kind || 'gather';
    let changed = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const isBush = this.isTile(x, y, 'bush') || this.isTile(x, y, 'emptyBush');
        let canMark = isBush || (kind === 'gather' && this.isTile(x, y, 'tree'));
        if (kind === 'plant') {
          // Planting: only open ground, not in the stockpile.
          canMark = this.isTile(x, y, 'grass') && !this.isInStockpile(x, y);
        }
        if (mark && canMark && this.gatherMarks[x + ',' + y] !== kind) {
          this.gatherMarks[x + ',' + y] = kind;   // (a marked bush can switch kind)
          changed = true;
        } else if (!mark && this.isGatherMarked(x, y)) {
          delete this.gatherMarks[x + ',' + y];
          changed = true;
        }
      }
    }
    if (changed) {
      this.registry.set('gatherSummary', this.gatherSummary());   // the Gather panel shows it
      this.drawMap();
    }
  },

  // Forget the mark at (x, y), without redrawing (used when a marked tree is
  // chopped or a marked bush harvested: the map gets redrawn then anyway).
  clearGatherMark(x, y) {
    if (this.isGatherMarked(x, y)) {
      delete this.gatherMarks[x + ',' + y];
      this.registry.set('gatherSummary', this.gatherSummary());
    }
  },

  // Is the tile at (x, y) marked in gather mode?
  isGatherMarked(x, y) {
    return this.gatherMarks[x + ',' + y] !== undefined;
  },

  // How much is marked, as text for the Actions panel: "3 trees, 2 bushes, 1 to clear".
  gatherSummary() {
    let trees = 0;
    let bushes = 0;
    let clear = 0;
    let plant = 0;
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      if (this.gatherMarks[key] === 'plant') {
        plant++;
      } else if (this.gatherMarks[key] === 'clear') {
        clear++;
      } else if (this.isTile(x, y, 'tree')) {
        trees++;
      } else {
        bushes++;
      }
    }
    return trees + (trees === 1 ? ' tree, ' : ' trees, ') + bushes + (bushes === 1 ? ' bush, ' : ' bushes, ') +
      clear + ' to clear, ' + plant + ' to plant';
  },

  // Changed your mind: a marked wall or door goes back to normal.
  // (Anyone on their way to take it down notices and does something else.)
  unmarkWall(x, y) {
    if (this.isTile(x, y, 'wallRemove')) {
      this.map[y][x] = 'wall';
      this.drawMap();
    } else if (this.isTile(x, y, 'doorRemove')) {
      this.map[y][x] = 'door';
      this.drawMap();
    } else if (this.isTile(x, y, 'bedRemove')) {
      this.map[y][x] = 'bed';
      this.drawMap();
    }
  },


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
  },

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
        } else if (this.map[y][x] === 'wall' || this.map[y][x] === 'wallRemove' ||
                   this.map[y][x] === 'wallDoorPlan') {
          // A wooden wall: brown planks, with dark lines between them.
          g.fillStyle(0x8b5a2b);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.lineStyle(1, 0x5a3a1a);
          for (let i = 1; i < 4; i++) {
            g.lineBetween(px, py + i * 8, px + TILE_SIZE, py + i * 8);
          }
          g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
          if (this.map[y][x] === 'wallDoorPlan') {
            // A wall that will become a door: a light blue door shape on it.
            g.fillStyle(0x5dade2, 0.45);
            g.fillRect(px + 8, py + 4, TILE_SIZE - 16, TILE_SIZE - 4);
            g.lineStyle(2, 0x85c1e9);
            g.strokeRect(px + 8, py + 4, TILE_SIZE - 16, TILE_SIZE - 4);
          }
        } else if (this.map[y][x] === 'door' || this.map[y][x] === 'doorRemove') {
          // A wooden door: a dark frame around light planks, and a knob.
          g.fillStyle(0x5a3a1a);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle(0xb07a45);
          g.fillRect(px + 5, py + 3, TILE_SIZE - 10, TILE_SIZE - 3);
          g.lineStyle(1, 0x7a5230);
          g.lineBetween(px + 12, py + 3, px + 12, py + TILE_SIZE);
          g.lineBetween(px + 20, py + 3, px + 20, py + TILE_SIZE);
          g.fillStyle(0xf1c40f);
          g.fillCircle(px + TILE_SIZE - 9, cy + 2, 1.8);
        } else if (this.map[y][x] === 'doorBlueprint') {
          // A door plan: a see-through light blue square with a door shape.
          g.fillStyle(0x5dade2, 0.35);
          g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.lineStyle(1, 0x85c1e9);
          g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.strokeRect(px + 8, py + 6, TILE_SIZE - 16, TILE_SIZE - 8);
        } else if (this.map[y][x] === 'sapling') {
          // A young tree: a thin brown stem with two small green leaves.
          g.fillStyle(0x6b4423);
          g.fillRect(cx - 1, cy - 2, 2, 9);
          g.fillStyle(0x27ae60);
          g.fillCircle(cx - 3, cy - 3, 3);
          g.fillCircle(cx + 3, cy - 4, 3);
        } else if (this.map[y][x] === 'bed' || this.map[y][x] === 'bedRemove') {
          // A bed: a wooden frame, a red blanket and a white pillow.
          g.fillStyle(0x6b4423);
          g.fillRect(px + 3, py + 2, TILE_SIZE - 6, TILE_SIZE - 4);
          g.fillStyle(0xc0392b);
          g.fillRect(px + 5, py + 13, TILE_SIZE - 10, TILE_SIZE - 17);
          g.fillStyle(0xf5f5f5);
          g.fillRect(px + 6, py + 4, TILE_SIZE - 12, 8);
        } else if (this.map[y][x] === 'bedBlueprint') {
          // A bed plan: a see-through light blue square with a bed shape.
          g.fillStyle(0x5dade2, 0.35);
          g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.lineStyle(1, 0x85c1e9);
          g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.strokeRect(px + 6, py + 4, TILE_SIZE - 12, 8);
          g.strokeRect(px + 5, py + 13, TILE_SIZE - 10, TILE_SIZE - 17);
        }
        if (this.map[y][x] === 'wallRemove' || this.map[y][x] === 'doorRemove' || this.map[y][x] === 'bedRemove') {
          // Marked to be taken down: a red X and a red edge on top.
          g.lineStyle(3, 0xe74c3c);
          g.lineBetween(px + 6, py + 6, px + TILE_SIZE - 6, py + TILE_SIZE - 6);
          g.lineBetween(px + TILE_SIZE - 6, py + 6, px + 6, py + TILE_SIZE - 6);
          g.lineStyle(2, 0xe74c3c);
          g.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        }
      }
    }

    // Trees and bushes marked in the Actions panel: an outline around the
    // tile, yellow to gather, orange to clear.
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      const kind = this.gatherMarks[key];
      g.lineStyle(2, kind === 'clear' ? 0xe67e22 : kind === 'plant' ? 0x2ecc71 : 0xf1c40f);
      g.strokeRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    // The stockpile: every stockpile tile see-through tan, with a brown
    // border only on the sides that don't touch another stockpile tile, so
    // each area looks like one big stockpile, whatever its shape.
    g.fillStyle(0xd2b48c, 0.6);            // tan, 60% see-through
    g.lineStyle(2, 0x8b6b3d);               // brown border, 2 pixels wide
    for (const t of this.stockpileTiles()) {
      const px = t.x * TILE_SIZE;
      const py = t.y * TILE_SIZE;
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (!this.isInStockpile(t.x, t.y - 1)) g.lineBetween(px, py, px + TILE_SIZE, py);   // top
      if (!this.isInStockpile(t.x, t.y + 1)) g.lineBetween(px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE);   // bottom
      if (!this.isInStockpile(t.x - 1, t.y)) g.lineBetween(px, py, px, py + TILE_SIZE);   // left
      if (!this.isInStockpile(t.x + 1, t.y)) g.lineBetween(px + TILE_SIZE, py, px + TILE_SIZE, py + TILE_SIZE);   // right
    }

    // Take the "photo": wipe the old picture and copy the new drawing onto it.
    this.mapPicture.clear();
    this.mapPicture.draw(g);
  },

  // Is tile (x, y) inside the map and of this kind ('grass', 'tree', 'bush')?
  isTile(x, y, kind) {
    const insideMap = x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT;
    return insideMap && this.map[y][x] === kind;
  },

  // Is tile (x, y) part of the stockpile (any stockpile area)?
  isInStockpile(x, y) {
    return this.stockpileZone[x + ',' + y] === true;
  },

  // Add (add = true) or remove (add = false) stockpile tiles in the box from
  // (left, top) to (right, bottom): what a dragged box in Stockpile mode does.
  // Only open ground can become stockpile (not trees, bushes, walls, doors or
  // plans). The stockpile always keeps at least 2 tiles, so the village has
  // somewhere to keep things. Returns false if some tiles had to stay.
  setStockpileArea(left, top, right, bottom, add) {
    let changed = false;
    let keptSome = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        if (add && this.isTile(x, y, 'grass') && !this.stockpileZone[key]) {
          this.stockpileZone[key] = true;
          changed = true;
        } else if (!add && this.stockpileZone[key]) {
          if (Object.keys(this.stockpileZone).length <= 2) {
            keptSome = true;   // the last 2 tiles stay
          } else {
            delete this.stockpileZone[key];
            changed = true;
          }
        }
      }
    }
    if (changed) {
      this.registry.set('stockpileSize', this.stockpileTiles().length);
      this.drawMap();
      this.drawStockpile();   // the stacks spread over the new tiles
    }
    return !keptSome;
  },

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
      return 'Stockpile (' + ITEM_ORDER.map((item) => ITEMS[item].name + ': ' + this.stock[item]).join(', ') + ')';
    }
    const names = {
      grass: this.place.groundName,   // 'Grass', or 'Sand' in Egypt
      tree: 'Tree',
      bush: 'Berry bush',
      emptyBush: this.isWinter() ? 'Berry bush (waiting for spring)' : 'Berry bush (regrowing)',
      blueprint: 'Wall blueprint (needs ' + WALL_COST + ' wood)',
      wall: 'Wooden wall',
      wallRemove: 'Wooden wall (marked to take down)',
      door: 'Wooden door',
      doorRemove: 'Wooden door (marked to take down)',
      doorBlueprint: 'Door plan (needs ' + DOOR_COST + ' wood)',
      wallDoorPlan: 'Wall, to become a door (needs ' + (DOOR_COST - WALL_COST) + ' more wood)',
      sapling: this.isWinter() ? 'Sapling (waiting for spring)' : 'Sapling (growing into a tree)',
      bed: 'Wooden bed',
      bedRemove: 'Wooden bed (marked to take down)',
      bedBlueprint: 'Bed plan (needs ' + BED_COST + ' wood)',
    };
    // Marked in gather mode? Say so.
    let marked = '';
    if (this.gatherMarks[tileX + ',' + tileY] === 'plant') {
      marked = ' (marked to plant a tree)';
    } else if (this.gatherMarks[tileX + ',' + tileY] === 'clear') {
      marked = ' (marked to clear)';
    } else if (this.isGatherMarked(tileX, tileY)) {
      marked = this.isTile(tileX, tileY, 'tree') ? ' (marked to chop)' : ' (marked to harvest)';
    }
    // A plan: say whether there's enough wood in stock for it.
    const plan = BUILD_PLANS[this.map[tileY][tileX]];
    if (plan) {
      marked = this.stock.wood >= plan.cost ? ' (enough wood in stock)'
                                            : ' (not enough wood: ' + this.stock.wood + ' in stock)';
    }
    return names[this.map[tileY][tileX]] + marked;
  },

  // Can a villager stand on this tile? On open ground ('grass'), on wall and
  // door plans on open ground (they're only plans until they're built), and
  // through doors (also ones marked to be taken down).
  isWalkable(x, y) {
    return this.isTile(x, y, 'grass') || this.isTile(x, y, 'blueprint') ||
      this.isTile(x, y, 'doorBlueprint') || this.isTile(x, y, 'door') || this.isTile(x, y, 'doorRemove') ||
      this.isTile(x, y, 'bedBlueprint') || this.isTile(x, y, 'bed') || this.isTile(x, y, 'bedRemove') ||
      this.isTile(x, y, 'sapling');
  },

  // Convert a tile coordinate to the pixel at the center of that tile.
  tileCenter(tileNumber) {
    return tileNumber * TILE_SIZE + TILE_SIZE / 2;
  },

  // The four tiles next to (x, y): where a villager stands to work on it.
  sidesOf(x, y) {
    return DIRECTIONS.map((d) => ({ x: x + d.dx, y: y + d.dy }));
  },

  // ----- STOCKPILE STACKS -----
  // Work out what goes on each stockpile tile, from the stock: { food: 12,
  // wood: 3, ... }. Returns a list with one entry per tile: { type: 'food',
  // amount: 10 }, or null for an empty tile. Each tile holds one stack of up
  // to the item's "stack" size. Items marked from: 'start' fill from the first
  // tile forwards, the others from the last tile backwards (see ITEMS). If
  // there's more than fits, the last stack of that item just gets bigger.
  stockpileStacks(stock, tileCount) {
    if (tileCount <= 0) {
      return [];
    }
    const items = ITEM_ORDER.filter((item) => (stock[item] || 0) > 0);
    const tiles = {};   // how many tiles each item gets
    let wanted = 0;
    for (const item of items) {
      tiles[item] = Math.ceil(stock[item] / ITEMS[item].stack);
      wanted += tiles[item];
    }
    // Too many stacks for the tiles? Give each item at least one tile (if
    // there's room), then share out the rest in ITEM_ORDER (food first).
    if (wanted > tileCount) {
      let room = tileCount;
      const given = {};
      for (const item of items) {
        given[item] = room > 0 ? 1 : 0;
        room -= given[item];
      }
      for (const item of items) {
        const extra = Math.min(tiles[item] - given[item], room);
        given[item] += extra;
        room -= extra;
      }
      for (const item of items) {
        tiles[item] = given[item];
      }
    }

    const stacks = new Array(tileCount).fill(null);
    let front = 0;
    let back = tileCount - 1;
    for (const item of items) {
      // Every stack is full except the last one, which gets whatever is left
      // (more than "stack" if it had to squeeze in).
      let left = stock[item];
      for (let i = 0; i < tiles[item]; i++) {
        const amount = i === tiles[item] - 1 ? left : ITEMS[item].stack;
        stacks[ITEMS[item].from === 'start' ? front++ : back--] = { type: item, amount: amount };
        left -= amount;
      }
    }
    return stacks;
  },

  // Change what the stockpile holds of one item (a key of ITEMS). The
  // registry tells the counters and the stacks to update.
  setStock(item, amount) {
    this.stock[item] = amount;
    this.registry.set(stockKey(item), amount);
  },

  // Add to (or, with a negative amount, take from) the stock of one item. It
  // never goes below 0.
  addStock(item, amount) {
    this.setStock(item, Math.max(0, this.stock[item] + amount));
  },

  // Draw the stacks: an item shape and a number on each tile that's used.
  drawStockpile() {
    const g = this.stockGraphics;
    g.clear();
    const tiles = this.stockpileTiles();
    const stacks = this.stockpileStacks(this.stock, tiles.length);
    // Number labels: make more if the stockpile has grown, and hide them all
    // first (only the tiles with a stack show theirs).
    while (this.stockNumbers.length < tiles.length) {
      this.stockNumbers.push(this.add.text(0, 0, '', {
        fontFamily: 'Arial', fontSize: '10px', color: '#ffffff', fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 3,
      }).setOrigin(1, 1).setDepth(3));   // anchored at the tile's bottom-right corner
    }
    for (const number of this.stockNumbers) {
      number.setVisible(false);
    }
    tiles.forEach((tile, i) => {
      const stack = stacks[i];
      if (stack === null) {
        return;
      }
      drawItemIcon(g, stack.type, this.tileCenter(tile.x), this.tileCenter(tile.y) - 2);
      this.stockNumbers[i]
        .setText(stack.amount)
        .setPosition((tile.x + 1) * TILE_SIZE - 2, (tile.y + 1) * TILE_SIZE - 1)
        .setVisible(true);
    });
  },

  // A list of every stockpile tile, like [{x: 39, y: 29}, ...], in reading
  // order: top row first, left to right. (Stacks fill them in this order.)
  stockpileTiles() {
    const tiles = Object.keys(this.stockpileZone).map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { x: x, y: y };
    });
    tiles.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    return tiles;
  },

  // Of several possible goal tiles, find the shortest path to any of them.
  // Returns the path (empty if already standing on one), or null if none
  // can be reached.
  shortestPath(villager, goals) {
    return this.findPathToAny(villager.tileX, villager.tileY, goals);
  },

  // After a random wait, the berries on bush (x, y) grow back. The wait is
  // kept as plain data in this.regrowing (so it can be saved), and
  // updateRegrowing() counts it down every frame.
  regrowLater(x, y) {
    const waitTime = Phaser.Math.Between(REGROW_MIN_TIME, REGROW_MAX_TIME);
    this.regrowing.push({ x: x, y: y, timeLeft: waitTime });
  },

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
  },

  // ----- GROWING (planted saplings) -----
  // A sapling at (x, y) grows into "plant" (a key of PLANTS) after a random
  // wait. Kept as plain data in this.growing so it can be saved, and counted
  // down by updateGrowing() like the berry regrowth above.
  growLater(x, y, plant) {
    const info = PLANTS[plant];
    this.growing.push({ x: x, y: y, plant: plant, timeLeft: Phaser.Math.Between(info.growMin, info.growMax) });
  },

  // Every frame: count down each sapling. Nothing grows in winter (the wait
  // just stops until spring). A sapling that's gone (dug up) is forgotten.
  updateGrowing(delta) {
    if (this.isWinter()) {
      return;
    }
    let changed = false;
    const stillGrowing = [];
    for (const g of this.growing) {
      const info = PLANTS[g.plant];
      if (!info || !this.isTile(g.x, g.y, info.sapling)) {
        continue;   // not there any more
      }
      g.timeLeft -= delta * this.speed;
      if (g.timeLeft > 0) {
        stillGrowing.push(g);
      } else {
        this.map[g.y][g.x] = info.becomes;   // fully grown!
        changed = true;
      }
    }
    this.growing = stillGrowing;
    if (changed) {
      this.drawMap();
    }
  },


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
    return this.findPathToAny(startX, startY, [{ x: goalX, y: goalY }]);
  },

  // The same ripple, but with several goal tiles: it stops at whichever goal
  // it reaches first, which is the closest one. (Much quicker than one ripple
  // per goal, for example to the nearest of many stockpile tiles.)
  findPathToAny(startX, startY, goals) {
    // Tiles are stored by a name like "3,4" (x=3, y=4).
    const tileName = (x, y) => `${x},${y}`;

    // The goals we could stand on (a tree, for example, can't be a goal).
    const goalNames = new Set();
    for (const g of goals) {
      if (this.isWalkable(g.x, g.y)) {
        goalNames.add(tileName(g.x, g.y));
      }
    }
    if (goalNames.size === 0) {
      return null;
    }

    // cameFrom: for every tile the ripple has reached, which tile it came from.
    // The start tile came from nowhere (null).
    const cameFrom = new Map();
    cameFrom.set(tileName(startX, startY), null);

    // The "edge of the ripple": tiles waiting to spread further, oldest first.
    const queue = [{ x: startX, y: startY }];

    while (queue.length > 0) {
      const current = queue.shift();

      // Reached a goal? Follow the notes backwards to build the route.
      if (goalNames.has(tileName(current.x, current.y))) {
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
  },
});
