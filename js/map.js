// map.js - part of Historia (see DESIGN.md for how the files fit together).
//  The map: tiles, drawing them, the stockpile, blueprints and berry
//  regrowth. (Making a new map: terrain.js; pathfinding: pathfinding.js.)
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Plan a building (whatever is chosen in the Build panel) at (x, y).
  placeBlueprint(x, y) {
    this.placeBlueprints([{ x: x, y: y }]);
  },

  // The plan that would be placed at (x, y) with the current Build choice,
  // or null if it can't go there. On open ground, not in the stockpile, a
  // field or the graveyard, it's the building's plan. Some buildings can also go on another
  // tile (a door on a finished wall, which becomes a door): see "build" in TILES.
  planAt(x, y) {
    const build = TILES[this.buildChoice].build;
    if (this.isTile(x, y, 'grass') && !this.isInStockpile(x, y) && !this.fieldAt(x, y) && !this.isInGraveyard(x, y)) {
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
        // A bed (turns: 'player'): remember which way it was turned (Q / E).
        if (TILES[plan].turns === 'player') {
          if (this.buildTurn) {
            this.tileTurns[t.x + ',' + t.y] = this.buildTurn;
          } else {
            delete this.tileTurns[t.x + ',' + t.y];
          }
        }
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
  // (Making a new map, and its hills: terrain.js.)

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

    // The picture is made in layers, bottom to top:
    //  1. the ground: grass's sprite (see sprites.js) repeated over the
    //     whole map, or, without one, the place's colours drawn below
    //  2. (pen) room floors and tile pictures drawn in code
    //  3. tile sprites (PNGs) for tiles that have one
    //  4. (pen) marks, rock edges, crops, the stockpile...
    const groundSprite = tileSprite(this, TILES.grass);
    const spriteTiles = [];   // [texture key, px, py] for layer 3
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Turn tile position into pixel position.
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Ground under everything (grass or sand, depending on the place).
        // Two slightly different shades in a checkerboard so you can see
        // the individual tiles.
        if (!groundSprite) {
          const colors = this.place.groundColors;
          g.fillStyle((x + y) % 2 === 0 ? colors[0] : colors[1]);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }

        // Inside a room: a light wooden floor over the ground (see ROOM).
        if (this.roomOf(x, y)) {
          g.fillStyle(ROOM.floorColor, ROOM.floorAlpha);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }

        // The tile's picture on top (see TILES): its sprite, or else its own
        // shapes or another tile's ("like"). (Grass is the ground: done.)
        // Rock deep in a hill: the unexplored look instead (see isUnexplored).
        // Doors and beds may be turned (see tileTurn; a sprite isn't, yet).
        const kind = this.map[y][x];
        const tile = TILES[kind];
        const unexplored = this.isUnexplored(x, y);
        const sprite = kind !== 'grass' && !unexplored && tileSprite(this, tile);
        let art = tile.art || (tile.like && TILES[tile.like].art);
        if (unexplored) {
          art = UNEXPLORED_ROCK.art;
        } else if (art && (tile.art ? tile.turns : tile.like && TILES[tile.like].turns)) {
          art = turnShapes(art, this.tileTurn(x, y));
        }
        if (sprite) {
          spriteTiles.push([sprite, px, py]);
        } else if (art) {
          drawShapes(g, art, px, py, { leaf: this.place.leafColor });
        }
      }
    }
    // Layers 1 to 3 into the picture; then the pen starts again for layer 4.
    this.mapPicture.clear();
    if (groundSprite) {
      this.mapPicture.draw(this.groundTexture(groundSprite), 0, 0);
    }
    this.mapPicture.draw(g);
    g.clear();
    if (spriteTiles.length) {
      this.mapPicture.beginDraw();
      for (const [key, px, py] of spriteTiles) {
        this.mapPicture.batchDrawFrame(key, undefined, px, py);
      }
      this.mapPicture.endDraw();
    }

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const tile = TILES[this.map[y][x]];
        // Anything "overlay"ed, like the red X (turned with the tile if it
        // turns; not on unexplored rock: its ore stays hidden).
        if (tile.overlay && !this.isUnexplored(x, y)) {
          drawShapes(g, tile.turns ? turnShapes(tile.overlay, this.tileTurn(x, y)) : tile.overlay, px, py);
        }
        // Tiles that join (rocks in a hill) melt into one shape: a dark edge
        // only on the sides where the neighbour isn't one of them.
        if (tile.joins) {
          const joined = (nx, ny) => { const t = this.tileInfo(nx, ny); return t && t.joins === tile.joins; };
          g.lineStyle(2, 0x3e3546);
          if (!joined(x, y - 1)) g.lineBetween(px, py + 1, px + TILE_SIZE, py + 1);   // top
          if (!joined(x, y + 1)) g.lineBetween(px, py + TILE_SIZE - 1, px + TILE_SIZE, py + TILE_SIZE - 1);   // bottom
          if (!joined(x - 1, y)) g.lineBetween(px + 1, py, px + 1, py + TILE_SIZE);   // left
          if (!joined(x + 1, y)) g.lineBetween(px + TILE_SIZE - 1, py, px + TILE_SIZE - 1, py + TILE_SIZE);   // right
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
    g.fillStyle(0xab947a, 0.6);            // tan, 60% see-through
    g.lineStyle(2, 0x966c6c);               // brown border, 2 pixels wide
    for (const t of this.stockpileTiles()) {
      const px = t.x * TILE_SIZE;
      const py = t.y * TILE_SIZE;
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (!this.isInStockpile(t.x, t.y - 1)) g.lineBetween(px, py, px + TILE_SIZE, py);   // top
      if (!this.isInStockpile(t.x, t.y + 1)) g.lineBetween(px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE);   // bottom
      if (!this.isInStockpile(t.x - 1, t.y)) g.lineBetween(px, py, px, py + TILE_SIZE);   // left
      if (!this.isInStockpile(t.x + 1, t.y)) g.lineBetween(px + TILE_SIZE, py, px + TILE_SIZE, py + TILE_SIZE);   // right
    }

    // The graveyard, drawn the same way in grey-purple (see burial.js).
    this.drawGraveyard(g);

    // Take the "photo": add the top layer to the picture.
    this.mapPicture.draw(g);
  },

  // The ground picture made from grass's sprite: the sprite on every tile,
  // each turned and maybe mirrored (if grass has spriteTurns, see TILES) so
  // the ground doesn't look like one stamp repeated. The turn comes from the
  // tile's position, so it's the same every time (nothing to save). Made once
  // and kept as a texture: the ground never changes, and drawMap runs often.
  groundTexture(spriteKey) {
    const key = 'ground:' + spriteKey;
    if (!this.textures.exists(key)) {
      const texture = this.textures.addDynamicTexture(key, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
      const turns = TILES.grass.spriteTurns;
      const stamp = this.make.image({ key: spriteKey }, false).setOrigin(0.5);
      texture.beginDraw();
      for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
          // A number from the position that looks random (0 to 7): the
          // position is mixed up by multiplying with big odd numbers.
          let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
          h = Math.imul(h ^ (h >>> 13), 1274126177);
          const n = turns ? ((h ^ (h >>> 16)) >>> 0) & 7 : 0;
          stamp.setAngle((n & 3) * 90).setFlipX(n >= 4);
          texture.batchDraw(stamp, x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2);
        }
      }
      texture.endDraw();
      stamp.destroy();
    }
    return key;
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
        if (add && this.isTile(x, y, 'grass') && !this.stockpileZone[key] && !this.fields[key] && !this.isInGraveyard(x, y)) {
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

    // Otherwise, the tile: first a body lying on it (see burial.js).
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    const body = this.bodyAt(tileX, tileY);
    if (body) {
      return this.bodyText(body);
    }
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
    // (Rock deep in a hill gives nothing away, not even ore: see isUnexplored.)
    const name = (this.isUnexplored(tileX, tileY) ? UNEXPLORED_ROCK.name
      : this.isWinter() && tile.winterName ? tile.winterName : tile.name)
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
    return name + marked + this.graveText(tileX, tileY) + this.fieldText(tileX, tileY) + this.bedText(tileX, tileY) +
      this.hearthText(tileX, tileY) + this.roomText(tileX, tileY);
  },

  // The TILES entry for the tile at (x, y), or undefined if it's off the map.
  tileInfo(x, y) {
    return this.map[y] ? TILES[this.map[y][x]] : undefined;
  },

  // Is (x, y) rock deep inside a hill, that nobody has mined close to yet?
  // That's a "hidesInside" tile with rock of its kind on all 8 sides (off the
  // map counts as rock). It's worked out from the map, so mining next to it
  // shows it at once, and nothing needs saving. (The dev tools can show all.)
  isUnexplored(x, y) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.hidesInside || this.devShowHills) {
      return false;
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const n = this.map[y + dy] ? this.map[y + dy][x + dx] : undefined;
        if (n !== undefined && TILES[n].joins !== tile.joins) {
          return false;
        }
      }
    }
    return true;
  },

  // How many quarter turns (0 to 3, clockwise) the picture at (x, y) is
  // turned (see "turns" in TILES): a door turns to the walls next to it
  // (walls, or plans of them, above or below and none left or right: a wall
  // going up and down), a bed the way the player placed it (tileTurns).
  tileTurn(x, y) {
    const tile = this.tileInfo(x, y);
    const turns = tile && (tile.turns || (tile.like && TILES[tile.like].turns));
    if (turns === 'player') {
      return this.tileTurns[x + ',' + y] || 0;
    }
    if (turns === 'walls') {
      const wall = (nx, ny) => {
        const t = this.tileInfo(nx, ny);
        return !!t && (t.encloses || (!!t.plan && !!TILES[t.plan.becomes].encloses));
      };
      const upDown = wall(x, y - 1) || wall(x, y + 1);
      const sides = wall(x - 1, y) || wall(x + 1, y);
      return upDown && !sides ? 1 : 0;
    }
    return 0;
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
  // up or down at random, so small piles spoil too. The seed kept back for
  // the fields (seedNeeds) is stored dry and keeps. A note says what was lost.
  spoilFood() {
    const roofed = this.stockUnderRoof();
    const factor = SPOIL.season[this.calendar.season] * (1 - roofed + roofed * SPOIL.underRoof);
    const needs = this.seedNeeds();
    const lost = [];
    for (const item of ITEM_ORDER) {
      const share = (ITEMS[item].spoils || 0) * factor;
      const spare = this.stock[item] - Math.min(this.stock[item], needs[item] || 0);
      const amount = Math.min(spare, Math.floor(spare * share + Math.random()));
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
        stroke: '#2e222f', strokeThickness: 3,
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
});
