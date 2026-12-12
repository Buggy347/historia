// map.js - part of Historia (see DESIGN.md for how the files fit together).
//  The map: tiles, drawing them, the stockpile, blueprints, berry regrowth
//  and pathfinding. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Plan a building (whatever is chosen in the Build panel) at (x, y).
  placeBlueprint(x, y) {
    this.placeBlueprints([{ x: x, y: y }]);
  },

  // The plan that would be placed at (x, y) with the current Build choice,
  // or null if it can't go there. On open ground, not in the stockpile or a
  // field, it's the building's plan. Some buildings can also go on another
  // tile (a door on a finished wall, which becomes a door): see "build" in TILES.
  planAt(x, y) {
    const build = TILES[this.buildChoice].build;
    if (this.isTile(x, y, 'grass') && !this.isInStockpile(x, y) && !this.fieldAt(x, y)) {
      return build.plan;
    }
    return (build.onTile && build.onTile[this.map[y][x]]) || null;
  },

  // Can the current choice (wall or door) be planned at (x, y)?
  canPlaceBlueprint(x, y) {
    return this.planAt(x, y) !== null;
  },

  // The wood (or stone...) the plan at (x, y) still needs (0 if there's no plan there).
  planCost(x, y) {
    const plan = BUILD_PLANS[this.map[y][x]];
    return plan ? plan.cost : 0;
  },

  // What the plan at (x, y) is built from (a key of ITEMS): its "item", or wood.
  planItem(x, y) {
    const plan = BUILD_PLANS[this.map[y][x]];
    return (plan && plan.item) || 'wood';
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
    const tile = this.tileInfo(x, y);
    if (tile && tile.cancelTo) {
      this.map[y][x] = tile.cancelTo;
      this.drawMap();
    }
  },

  // Mark a finished wall or door at (x, y) to be taken down. It stays what
  // it is (a wall still blocks walking, a door can still be walked through)
  // until an idle villager takes it down: see findDeconstructWork.
  markWallForRemoval(x, y) {
    const tile = this.tileInfo(x, y);
    if (tile && tile.removeAs) {
      this.map[y][x] = tile.removeAs;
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

  // Mark (mark = true) or unmark (mark = false) every tile in the box from
  // (left, top) to (right, bottom), corners included, that the action can
  // mark. This is what a dragged box in gather mode does. Other tiles in the
  // box are left alone. The map is redrawn only once at the end, so even a big
  // box is quick. "kind" is what the Actions panel has picked: a key of
  // ACTIONS ('gather', 'clear', 'plant'...), which says what it can mark.
  markGatherArea(left, top, right, bottom, mark, kind) {
    kind = kind || DEFAULT_ACTION;
    let changed = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const entry = ACTIONS[kind].tiles[this.map[y][x]];
        const canMark = entry !== undefined && !(entry.outsideStockpile && this.isInStockpile(x, y));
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

  // The ACTIONS entry for what the tile at (x, y) is marked for (see
  // ACTIONS "tiles"): its job and hover text. Undefined if it isn't marked,
  // or the tile has changed since.
  markedEntry(x, y) {
    const action = ACTIONS[this.gatherMarks[x + ',' + y]];
    return action && action.tiles[this.map[y][x]];
  },

  // How much is marked, as text for the Actions panel, made from the
  // "summary" of every action: "3 trees, 2 bushes, 1 to clear, 0 to plant".
  gatherSummary() {
    const parts = [];
    for (const [name, action] of Object.entries(ACTIONS)) {
      for (const part of action.summary) {
        let count = 0;
        for (const key of Object.keys(this.gatherMarks)) {
          const [x, y] = key.split(',').map(Number);
          if (this.gatherMarks[key] === name && (!part.tiles || part.tiles.includes(this.map[y][x]))) {
            count++;
          }
        }
        parts.push(count + ' ' + (count === 1 ? part.one : part.many));
      }
    }
    return parts.join(', ');
  },

  // Changed your mind: a marked wall or door goes back to normal.
  // (Anyone on their way to take it down notices and does something else.)
  unmarkWall(x, y) {
    const tile = this.tileInfo(x, y);
    if (tile && tile.restoreTo) {
      this.map[y][x] = tile.restoreTo;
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
        // Math.random() gives a number from 0 to 1. In France, below 0.10
        // is a tree (10%), from 0.10 to 0.15 is a bush (5%), the rest is
        // open ground. Each place has its own chances (see PLACES).
        // 'grass' means open ground you can walk on, even if it's sand.
        // The stockpile area is always open, so villagers can walk on it.
        const roll = Math.random();
        const treeChance = this.place.treeChance;
        const bushChance = this.place.bushChance;
        const rockChance = this.place.rockChance || 0;
        if (this.isInStockpile(x, y)) {
          row.push('grass');
        } else if (roll < treeChance) {
          row.push('tree');
        } else if (roll < treeChance + bushChance) {
          row.push('bush');
        } else if (roll < treeChance + bushChance + rockChance) {
          row.push('rock');
        } else {
          row.push('grass');
        }
      }
      map.push(row);
    }
    return map;
  },

  // Put rocks on open ground (a save from before rocks, or the dev tools):
  // about as many as a new map has (PLACES rockChance), but never on the
  // stockpile, a field, a room, a marked tile or under anyone standing there.
  scatterRocks() {
    const chance = this.place.rockChance || 0;
    const standing = new Set([...this.villagers, ...(this.fighters || [])].map((v) => v.tileX + ',' + v.tileY));
    let added = 0;
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const key = x + ',' + y;
        if (this.map[y][x] === 'grass' && Math.random() < chance && !this.isInStockpile(x, y)
            && !this.fields[key] && !this.roomOf(x, y) && !this.isGatherMarked(x, y) && !standing.has(key)) {
          this.map[y][x] = 'rock';
          added++;
        }
      }
    }
    if (added > 0) {
      this.drawMap();
    }
    return added;
  },

  // Paint every tile. We wipe the old picture first (clear), so calling
  // this again after a tree or bush is used up shows the map as it is now.
  drawMap() {
    const g = this.mapGraphics;
    g.clear();
    // The map changed: the damage bars on walls and doors too (see combat.js).
    if (this.tileDamageGraphics) {
      this.drawTileDamage();
    }
    // ...and maybe the rooms and beds: work them out again (see rooms.js).
    this.findRooms();
    this.updateHomes();

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Turn tile position into pixel position.
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Ground under everything (grass or sand, depending on the place).
        // Two slightly different shades in a checkerboard so you can see
        // the individual tiles.
        const colors = this.place.groundColors;
        g.fillStyle((x + y) % 2 === 0 ? colors[0] : colors[1]);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Inside a room: a light wooden floor over the ground (see ROOM).
        if (this.roomOf(x, y)) {
          g.fillStyle(ROOM.floorColor, ROOM.floorAlpha);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }

        // The tile's picture on top (see TILES): its own, or another tile's
        // ("like"), and then anything "overlay"ed, like the red X.
        const tile = TILES[this.map[y][x]];
        const art = tile.art || (tile.like && TILES[tile.like].art);
        if (art) {
          drawShapes(g, art, px, py, { leaf: this.place.leafColor });
        }
        if (tile.overlay) {
          drawShapes(g, tile.overlay, px, py);
        }
      }
    }

    // Fields: the crops growing on them (see farming.js).
    this.drawFields(g);

    // Tiles marked in the Actions panel: an outline around the tile, in the
    // color of its action (yellow to gather, orange to clear, green to plant).
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      g.lineStyle(2, ACTIONS[this.gatherMarks[key]].color);
      g.strokeRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    // Whose bed is whose: a dot in the owner's colour (see rooms.js).
    this.drawBedOwners(g);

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
        if (add && this.isTile(x, y, 'grass') && !this.stockpileZone[key] && !this.fields[key]) {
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

  // Pick a random walkable tile on the edge of the map that has a way to the
  // stockpile. Returns { start: {x, y}, path } (the path to the stockpile), or
  // null if no edge tile can get there. Used by newcomers and raiders.
  edgeStart() {
    for (let tries = 0; tries < 200; tries++) {
      const side = Phaser.Math.Between(0, 3);   // top, bottom, left, right
      const along = Phaser.Math.Between(0, side < 2 ? MAP_WIDTH - 1 : MAP_HEIGHT - 1);
      const x = side < 2 ? along : (side === 2 ? 0 : MAP_WIDTH - 1);
      const y = side < 2 ? (side === 0 ? 0 : MAP_HEIGHT - 1) : along;
      if (this.isWalkable(x, y)) {
        const path = this.shortestPath({ tileX: x, tileY: y }, this.stockpileTiles());
        if (path !== null) {
          return { start: { x: x, y: y }, path: path };
        }
      }
    }
    return null;
  },

  // Hover info: a short description of what's at map position (worldX,
  // worldY), in pixels. Villagers come first, then fighters, then the tile.
  describeSpot(worldX, worldY) {
    // A villager close to the mouse (within half a tile of their middle)?
    for (const v of this.villagers) {
      const distance = Phaser.Math.Distance.Between(worldX, worldY, v.circle.x, v.circle.y);
      if (distance < TILE_SIZE / 2) {
        // Health is only mentioned when it isn't full, to keep it short.
        const health = v.health < 100 ? ' (health ' + Math.floor(v.health) + '%)' : '';
        return v.name + ': ' + v.task + (this.isStarving(v) ? ' (starving)' : '') + (v.bleeding ? ' (bleeding)' : v.bandaged ? ' (bandaged)' : '') +
          (v.sickness ? ' (sick: ' + DISEASES[v.sickness.disease].name.toLowerCase() + ')' : '') + health;
      }
    }
    // A fighter (a raider...)? Their health is always shown.
    const f = this.fighterNear(worldX, worldY);
    if (f) {
      const loot = this.lootText(f);
      return f.name + ' (health ' + Math.floor(f.health) + '%' +
        (f.fleeing ? ', running away' : '') + (loot ? ', carrying ' + loot : '') + ')';
    }

    // Otherwise, the tile.
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    if (this.isInStockpile(tileX, tileY)) {
      // Only the stack on this tile (the whole list got too long): how much is
      // here and in all, and for food whether it spoils and how much is seed.
      const stack = this.stackAt(tileX, tileY);
      if (!stack) {
        return 'Stockpile (empty)' + this.roomText(tileX, tileY);
      }
      const item = ITEMS[stack.type];
      let notes = '';
      if (item.spoils) {
        notes += this.roomOf(tileX, tileY) ? ' (spoils; slower under a roof)' : ' (spoils)';
      } else if (item.food) {
        notes += ' (keeps)';
      }
      const seed = Math.min(this.seedNeeds()[stack.type] || 0, this.stock[stack.type]);
      if (seed > 0) {
        notes += ' (' + seed + ' kept as seed)';
      }
      return item.name + ': ' + stack.amount + ' (' + this.stock[stack.type] + ' total in stock)' +
        notes + this.roomText(tileX, tileY);
    }
    // The tile's name from TILES: {ground} is the place's groundName (Grass), {cost}
    // the wood (or stone...) a plan needs.
    const tile = this.tileInfo(tileX, tileY);
    const name = (this.isWinter() && tile.winterName ? tile.winterName : tile.name)
      .replace('{ground}', this.place.groundName)
      .replace('{cost}', tile.plan ? tile.plan.cost : '');
    // Marked in gather mode? Say so.
    let marked = '';
    const markedFor = this.markedEntry(tileX, tileY);
    if (markedFor) {
      marked = ' (' + markedFor.hover + ')';
    }
    // A plan: say whether there's enough wood (or stone...) in stock for it.
    const plan = BUILD_PLANS[this.map[tileY][tileX]];
    if (plan) {
      const item = this.planItem(tileX, tileY);
      const unit = ITEMS[item].unit;
      marked = this.stock[item] >= plan.cost ? ' (enough ' + unit + ' in stock)'
                                             : ' (not enough ' + unit + ': ' + this.stock[item] + ' in stock)';
    }
    // A damaged wall or door: how much is left (see damageTile in combat.js).
    if (tile.health && this.tileDamageAt(tileX, tileY) > 0) {
      marked += ' (health ' + Math.ceil(tile.health - this.tileDamageAt(tileX, tileY)) + '/' + tile.health + ')';
    }
    return name + marked + this.fieldText(tileX, tileY) + this.bedText(tileX, tileY) + this.hearthText(tileX, tileY) + this.roomText(tileX, tileY);
  },

  // The TILES entry for the tile at (x, y), or undefined if it's off the map.
  tileInfo(x, y) {
    return this.map[y] ? TILES[this.map[y][x]] : undefined;
  },

  // Can a villager stand on this tile? That's the "walkable" of its TILES
  // entry: open ground, plans (they're only plans until they're built),
  // doors, beds, saplings. Off the map: no.
  isWalkable(x, y) {
    const tile = this.tileInfo(x, y);
    return tile !== undefined && tile.walkable;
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
  // wood: 3, ... }. Returns a list with one entry per tile: { type: 'berries',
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

  // ----- SPOILING (once a day, from nextDay in calendar.js) -----
  // Food rots in the stockpile: each item loses its "spoils" share (ITEMS),
  // faster in summer and slower in winter (SPOIL.season), and slower for the
  // part of the stockpile that's under a roof (in a room). A share is rounded
  // up or down at random, so small piles spoil too. A note says what was lost.
  spoilFood() {
    const roofed = this.stockUnderRoof();
    const factor = SPOIL.season[this.calendar.season] * (1 - roofed + roofed * SPOIL.underRoof);
    const lost = [];
    for (const item of ITEM_ORDER) {
      const share = (ITEMS[item].spoils || 0) * factor;
      const amount = Math.min(this.stock[item], Math.floor(this.stock[item] * share + Math.random()));
      if (share > 0 && amount > 0) {
        this.addStock(item, -amount);
        lost.push(amount + ' ' + ITEMS[item].unit);
      }
    }
    if (lost.length > 0) {
      this.scene.get('UI').showNote('Spoiled in the stockpile: ' + lost.join(', '));
    }
  },

  // The share of stockpile tiles that are under a roof (inside a room): 0 to 1.
  stockUnderRoof() {
    const tiles = this.stockpileTiles();
    return tiles.length === 0 ? 0 : tiles.filter((t) => this.roomOf(t.x, t.y)).length / tiles.length;
  },

  // Draw the stacks: an item shape and a number on each tile that's used.
  // The stockpile tile {x, y} where an item's stack is drawn (the first one,
  // if it has several), or null if there's none of it (or no room for it).
  stackTileOf(item) {
    const tiles = this.stockpileTiles();
    const stacks = this.stockpileStacks(this.stock, tiles.length);
    const i = stacks.findIndex((s) => s !== null && s.type === item);
    return i < 0 ? null : { x: tiles[i].x, y: tiles[i].y };
  },

  // The stack drawn on stockpile tile (x, y): { type, amount }, or null if
  // the tile is empty (or not stockpile).
  stackAt(x, y) {
    const tiles = this.stockpileTiles();
    const i = tiles.findIndex((t) => t.x === x && t.y === y);
    return i < 0 ? null : this.stockpileStacks(this.stock, tiles.length)[i];
  },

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
  // can be reached. Goals nobody stands on come first (one per tile, see
  // movement.js): a free stockpile tile rather than the one someone eats on.
  shortestPath(villager, goals) {
    const free = goals.filter((g) => !this.occupantOf(g.x, g.y, villager));
    if (free.length > 0 && free.length < goals.length) {
      const path = this.findPathToAny(villager.tileX, villager.tileY, free);
      if (path) {
        return path;
      }
    }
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
  // How do we find a way around trees and walls? Picture water spreading
  // out from the walker's tile. It flows into the neighboring tiles, around
  // obstacles, and always spreads from the tile it reached soonest. Every
  // tile the water reaches remembers which tile it came from. When it
  // reaches the target, we follow those "came from" notes backwards to the
  // walker, and that's the route.
  //
  // Walkers can step diagonally (see STEPS in settings.js). A diagonal step
  // is longer (cost 14 instead of 10), so the water takes longer to get
  // there that way. Because the water always spreads from the tile with the
  // lowest total so far, the first route found is a shortest one.
  // (Programmers call this "Dijkstra's algorithm".)
  //
  // No cutting corners: a diagonal step is only allowed if both straight
  // tiles beside it are open too (see canStep), so nobody squeezes between
  // two walls that touch at a corner.
  //
  // Returns a list of tiles to walk, like [{x: 3, y: 4}, {x: 4, y: 5}, ...]
  // (not including the start tile), or null if there's no way there.
  findPath(startX, startY, goalX, goalY) {
    return this.findPathToAny(startX, startY, [{ x: goalX, y: goalY }]);
  },

  // The same search, but with several goal tiles: it stops at whichever goal
  // it reaches first, which is the closest one. (Much quicker than one search
  // per goal, for example to the nearest of many stockpile tiles.)
  // "canWalk" (optional) is a function (x, y) => true/false that says which
  // tiles may be walked on; without it, isWalkable (the villagers' rule).
  // Raiders use their own (see canWalk in combat.js: no going through doors).
  // "straight" (optional): true = only the four straight steps, no diagonals
  // (raiders breaking through walls use it, so they hit one wall at a time).
  findPathToAny(startX, startY, goals, canWalk, straight) {
    this.pathSearches = (this.pathSearches || 0) + 1;   // counted for the dev tools' speed readout
    const walkable = canWalk || ((x, y) => this.isWalkable(x, y));
    // Each tile has a number: y * MAP_WIDTH + x (like rooms.js). Numbers in
    // plain arrays of numbers ("typed arrays") are much quicker than names.
    const W = MAP_WIDTH;
    const H = MAP_HEIGHT;
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    if (!inside(startX, startY)) {
      return null;
    }

    // The goals we could stand on (a tree, for example, can't be a goal).
    const isGoal = new Uint8Array(W * H);
    let anyGoal = false;
    for (const g of goals) {
      if (inside(g.x, g.y) && walkable(g.x, g.y)) {
        isGoal[g.y * W + g.x] = 1;
        anyGoal = true;
      }
    }
    if (!anyGoal) {
      return null;
    }

    // Is each tile open? Asked at most once per tile, then remembered
    // (0 = not asked yet, 1 = open, 2 = blocked).
    const openCache = new Uint8Array(W * H);
    const open = (x, y) => {
      if (!inside(x, y)) {
        return false;
      }
      const i = y * W + x;
      if (openCache[i] === 0) {
        openCache[i] = walkable(x, y) ? 1 : 2;
      }
      return openCache[i] === 1;
    };

    // cameFrom: for every tile the water has reached, which tile it came
    // from. -2 = not reached yet, -1 = the start (came from nowhere).
    // cost: the shortest total found so far to get to each tile.
    const cameFrom = new Int32Array(W * H).fill(-2);
    const cost = new Int32Array(W * H).fill(0x7fffffff);
    const done = new Uint8Array(W * H);   // 1 = its shortest total is final
    const start = startY * W + startX;
    cameFrom[start] = -1;
    cost[start] = 0;

    // The "edge of the water": tiles waiting to spread further, kept in a
    // "heap" so the one with the lowest total is always quick to take out.
    // Each entry is one number: total * 8192 + tile (the map has fewer than
    // 8192 tiles), so comparing entries compares totals first.
    const heap = new MinHeap();
    heap.push(start);
    const steps = straight ? STEPS.slice(0, 4) : STEPS;

    while (heap.size > 0) {
      const current = heap.pop() % 8192;
      if (done[current]) {
        continue;   // an older, longer entry for a tile already finished
      }
      done[current] = 1;
      const x = current % W;
      const y = (current - x) / W;

      // Reached a goal? Follow the notes backwards to build the route.
      if (isGoal[current]) {
        const path = [];
        let tile = current;
        while (cameFrom[tile] !== -1) {
          const tx = tile % W;
          path.push({ x: tx, y: (tile - tx) / W });
          tile = cameFrom[tile];
        }
        return path.reverse();   // we went backwards, so turn it round
      }

      // Spread to each neighbor that's open, if this way there is shorter.
      for (const d of steps) {
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (!open(nx, ny)) {
          continue;
        }
        // Diagonal: both straight tiles beside it must be open too.
        if (d.dx !== 0 && d.dy !== 0 && !(open(x + d.dx, y) && open(x, y + d.dy))) {
          continue;
        }
        const next = ny * W + nx;
        const total = cost[current] + d.cost;
        if (!done[next] && total < cost[next]) {
          cost[next] = total;
          cameFrom[next] = current;
          heap.push(total * 8192 + next);
        }
      }
    }

    // The water ran out of tiles without reaching the target.
    return null;
  },

  // Is the step from (x0, y0) to the next tile (x1, y1) allowed? The tile
  // must be walkable, and a diagonal step must not cut a corner. "canWalk"
  // (optional) is the walking rule, like in findPathToAny.
  canStep(x0, y0, x1, y1, canWalk) {
    const walkable = canWalk || ((x, y) => this.isWalkable(x, y));
    if (!walkable(x1, y1)) {
      return false;
    }
    if (x0 !== x1 && y0 !== y1) {
      return walkable(x1, y0) && walkable(x0, y1);
    }
    return true;
  },

  // How long a step from (x0, y0) to (x1, y1) takes, when a straight step
  // takes "base" ms: a diagonal is about 1.4 times as far (the square root
  // of 2), so it takes that much longer.
  stepTime(base, x0, y0, x1, y1) {
    return (x0 !== x1 && y0 !== y1) ? base * Math.SQRT2 : base;
  },
});

// A "min-heap": a list of numbers that hands back the smallest one first,
// quickly, even with thousands in it. (Used by findPathToAny above.) It's
// kept as a tree squeezed into an array: the entry at i has its two
// children at 2i+1 and 2i+2, and is never bigger than them.
class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  // Add a number: put it at the end, then let it rise past bigger parents.
  push(value) {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent] <= value) {
        break;
      }
      a[i] = a[parent];
      i = parent;
    }
    a[i] = value;
  }

  // Take out the smallest number: the top. The last entry moves to the
  // top, then sinks past smaller children back into place.
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= a.length) {
          break;
        }
        const right = left + 1;
        const child = (right < a.length && a[right] < a[left]) ? right : left;
        if (a[child] >= last) {
          break;
        }
        a[i] = a[child];
        i = child;
      }
      a[i] = last;
    }
    return top;
  }
}
