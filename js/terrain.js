// terrain.js - part of Historia (see DESIGN.md for how the files fit together).
//  Making the land: a new map (trees, bushes, open ground), and its rocky
//  hills with ore veins inside (HILLS in settings.js).
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {


  // ----- A NEW MAP ----------------------------------------------------

  // Make a 2D array: map[y][x] is 'grass', 'tree', 'bush', 'rock'...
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
    // Then the hills: about rockChance of the land, but none close to the
    // stockpile, where the villagers start.
    const near = this.nearStockpileTest(HILLS.clearAround);
    this.addHills(map, this.rockTarget(), (x, y) => !near(x, y));
    return map;
  },

  // How many rock tiles a whole map of this place has (PLACES rockChance).
  rockTarget() {
    return Math.round((this.place.rockChance || 0) * MAP_WIDTH * MAP_HEIGHT);
  },

  // Add hills to the map as it is now (a save from before rocks, or the dev
  // tools), about "target" rock tiles: on open ground only, never on or close
  // to the stockpile, on a field, a room, a marked tile or under anyone
  // standing there. Returns how many rock tiles were added.
  raiseHills(target) {
    const near = this.nearStockpileTest(HILLS.clearAround);
    const standing = new Set([...this.villagers, ...(this.fighters || [])].map((v) => v.tileX + ',' + v.tileY));
    const canPlace = (x, y) => {
      const key = x + ',' + y;
      return this.map[y][x] === 'grass' && !near(x, y) && !this.fields[key] && !this.roomOf(x, y)
        && !this.isGatherMarked(x, y) && !standing.has(key);
    };
    const added = this.addHills(this.map, target, canPlace);
    if (added > 0) {
      this.drawMap();
    }
    return added;
  },


  // ----- HILLS --------------------------------------------------------

  // Put hills on "map" until about "target" rock tiles are added (or the
  // HILLS tries run out). canPlace(x, y) says where rock may go. A hill never
  // cuts off part of the map: open ground it closes in becomes rock too (a
  // filled-in valley), and if it would close in something that can't become
  // rock, the hill is taken back and another one tried. Returns how many
  // rock tiles were added.
  addHills(map, target, canPlace) {
    let added = 0;
    for (let tries = 0; tries < HILLS.tries && added < target; tries++) {
      const hill = this.hillShape(map, canPlace);
      if (hill.length === 0) {
        continue;
      }
      const reachedBefore = this.reachableTiles(map);
      const before = hill.map((t) => map[t.y][t.x]);   // to take it back
      for (const t of hill) {
        map[t.y][t.x] = 'rock';
      }
      // What could be reached before, but not any more?
      const reachedAfter = this.reachableTiles(map);
      const closedIn = [];
      for (let i = 0; i < reachedBefore.length; i++) {
        const x = i % MAP_WIDTH;
        const y = Math.floor(i / MAP_WIDTH);
        if (reachedBefore[i] && !reachedAfter[i] && !this.isRockKind(map[y][x])) {
          closedIn.push({ x: x, y: y });
        }
      }
      if (closedIn.some((t) => !canPlace(t.x, t.y))) {
        hill.forEach((t, i) => { map[t.y][t.x] = before[i]; });   // take the hill back
        continue;
      }
      for (const t of closedIn) {
        map[t.y][t.x] = 'rock';
      }
      const rock = hill.concat(closedIn);
      this.addVeins(map, rock);
      added += rock.length;
    }
    return added;
  },

  // The tiles of one new hill, at a random spot: a stretched oval, turned a
  // random way, with a wobbly edge (a few waves around it), so hills look
  // natural and long ones look like ridges. Only tiles where canPlace says
  // yes and that aren't rock already (a hill next to another one joins it).
  hillShape(map, canPlace) {
    const radius = Phaser.Math.FloatBetween(HILLS.radius[0], HILLS.radius[1]);
    const stretch = Phaser.Math.FloatBetween(HILLS.stretch[0], HILLS.stretch[1]);
    const turn = Math.random() * Math.PI;   // which way its long side points
    const phases = [Math.random(), Math.random(), Math.random()].map((p) => p * Math.PI * 2);
    const cx = Phaser.Math.Between(0, MAP_WIDTH - 1);
    const cy = Phaser.Math.Between(0, MAP_HEIGHT - 1);
    const reach = Math.ceil(radius * stretch * (1 + HILLS.bumpiness)) + 1;
    const tiles = [];
    for (let y = Math.max(0, cy - reach); y <= Math.min(MAP_HEIGHT - 1, cy + reach); y++) {
      for (let x = Math.max(0, cx - reach); x <= Math.min(MAP_WIDTH - 1, cx + reach); x++) {
        if (this.isRockKind(map[y][x]) || !canPlace(x, y)) {
          continue;
        }
        // Turn the tile round the middle, so the long side lies along "along".
        const dx = x - cx;
        const dy = y - cy;
        const along = dx * Math.cos(turn) + dy * Math.sin(turn);
        const across = -dx * Math.sin(turn) + dy * Math.cos(turn);
        const distance = Math.hypot(along / stretch, across) / radius;   // 1 = on a smooth oval's edge
        const angle = Math.atan2(across, along);
        const edge = 1 + HILLS.bumpiness * (0.5 * Math.sin(2 * angle + phases[0])
          + 0.3 * Math.sin(3 * angle + phases[1]) + 0.2 * Math.sin(5 * angle + phases[2]));
        if (distance <= edge) {
          tiles.push({ x: x, y: y });
        }
      }
    }
    return tiles;
  },

  // Ore veins in a new hill ("rock": its tiles), one chance per kind of ore
  // (HILLS veins): a small vein that grows by random steps through the hill.
  addVeins(map, rock) {
    const inHill = new Set(rock.map((t) => t.x + ',' + t.y));
    for (const vein of HILLS.veins) {
      if (Math.random() >= vein.chance) {
        continue;
      }
      const size = Phaser.Math.Between(vein.size[0], vein.size[1]);
      let at = Phaser.Utils.Array.GetRandom(rock);
      let made = 0;
      for (let steps = 0; made < size && steps < size * 10; steps++) {
        if (map[at.y][at.x] === 'rock') {
          map[at.y][at.x] = vein.tile;
          made++;
        }
        const d = Phaser.Utils.Array.GetRandom(DIRECTIONS);
        if (inHill.has((at.x + d.dx) + ',' + (at.y + d.dy))) {
          at = { x: at.x + d.dx, y: at.y + d.dy };
        }
      }
    }
  },


  // ----- HELPERS ------------------------------------------------------

  // Is this kind of tile a rock (anything that can be mined, see "mined" in TILES)?
  isRockKind(kind) {
    return TILES[kind].mined !== undefined;
  },

  // A test (x, y) => true if (x, y) is within "distance" tiles of a stockpile
  // tile (a diagonal step counts as one).
  nearStockpileTest(distance) {
    const pile = this.stockpileTiles();
    return (x, y) => pile.some((t) => Math.abs(t.x - x) <= distance && Math.abs(t.y - y) <= distance);
  },

  // Which tiles of "map" can be reached from the stockpile, going the four
  // straight ways through anything but rock and walls (trees, bushes and
  // buildings count as open: they can be cleared). A list of 0s and 1s, one
  // per tile, by y * MAP_WIDTH + x (1 = reached).
  reachableTiles(map) {
    const W = MAP_WIDTH;
    const H = MAP_HEIGHT;
    const reached = new Uint8Array(W * H);
    const open = (x, y) => {
      const tile = TILES[map[y][x]];
      return tile.mined === undefined && (tile.walkable || !tile.encloses);
    };
    const todo = [];
    for (const t of this.stockpileTiles()) {
      if (open(t.x, t.y)) {
        reached[t.y * W + t.x] = 1;
        todo.push(t);
      }
    }
    while (todo.length > 0) {
      const t = todo.pop();
      for (const d of DIRECTIONS) {
        const x = t.x + d.dx;
        const y = t.y + d.dy;
        if (x >= 0 && y >= 0 && x < W && y < H && !reached[y * W + x] && open(x, y)) {
          reached[y * W + x] = 1;
          todo.push({ x: x, y: y });
        }
      }
    }
    return reached;
  },
});
