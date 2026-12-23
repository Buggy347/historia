// rooms.js - part of Historia (see DESIGN.md for how the files fit together).
//  Rooms: areas closed in all round by walls and doors (tiles with "encloses"
//  in TILES). They are worked out from the map every time it changes, so
//  nothing about rooms needs saving: a loaded map gives the same rooms.
//  Later steps (warmth, happiness) ask roomOf() which room a tile is in.
//  Also homes: each villager's own bed, and the room it's in (homeOf).

Object.assign(ColonyScene.prototype, {

  // Find every room on the map. Each tile that doesn't close in a room is
  // grouped with its neighbours (up, down, left, right), like paint filling
  // an area. A group is a room unless it reaches the edge of the map (then
  // it's open land) or is bigger than ROOM.maxSize (a walled yard).
  // Afterwards:
  //   this.roomAt[y * MAP_WIDTH + x] = the room's number in this.rooms, or -1
  //   this.rooms = [{ size: 12, beds: 1, hearths: [{ x, y }], warmth: 11, stone: false }, ...]
  //   (stone: every wall around it is stone, doors aside: see CHURCH)
  //   (warmth: °C warmer than outdoors from its walls; a burning hearth adds more, see warmth.js)
  findRooms() {
    const group = new Array(MAP_WIDTH * MAP_HEIGHT).fill(-1);   // which group each tile is in
    this.roomAt = new Array(MAP_WIDTH * MAP_HEIGHT).fill(-1);
    this.rooms = [];
    this.hearths = [];   // every fire (FIRES) on the map, in a room or not: [{ x, y, kind }] (see warmth.js)
    // Where each kind of tile is (not walls and doors): { mill: [{ x, y }], ... }.
    // Work searches use it instead of looking at the whole map (see freeStations).
    // (Right for buildings: they only change through drawMap. Not for trees and
    // bushes, which regrow without a redraw.)
    this.tilesByKind = {};
    let groupCount = 0;

    for (let startY = 0; startY < MAP_HEIGHT; startY++) {
      for (let startX = 0; startX < MAP_WIDTH; startX++) {
        const start = startY * MAP_WIDTH + startX;
        if (group[start] !== -1 || this.enclosesAt(startX, startY)) {
          continue;   // already in a group, or a wall or door
        }
        // Fill this group: a list of tiles still to look at (a "stack").
        const id = groupCount++;
        const tiles = [];
        let touchesEdge = false;
        let beds = 0;
        const hearths = [];
        const around = new Set();   // the walls and doors around it (tile numbers)
        const stack = [start];
        group[start] = id;
        while (stack.length > 0) {
          const index = stack.pop();
          const x = index % MAP_WIDTH;
          const y = (index - x) / MAP_WIDTH;
          tiles.push(index);
          const kind = this.map[y][x];
          (this.tilesByKind[kind] = this.tilesByKind[kind] || []).push({ x: x, y: y });
          if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
            touchesEdge = true;
          }
          const family = this.tileFamily(this.map[y][x]);
          if (family === 'bed') {
            beds++;
          } else if (FIRES[family]) {
            hearths.push({ x: x, y: y, kind: family });
          }
          for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
            if (nx < 0 || ny < 0 || nx >= MAP_WIDTH || ny >= MAP_HEIGHT) {
              continue;
            }
            const next = ny * MAP_WIDTH + nx;
            if (this.enclosesAt(nx, ny)) {
              around.add(next);
            } else if (group[next] === -1) {
              group[next] = id;
              stack.push(next);
            }
          }
        }
        this.hearths.push(...hearths);
        // Closed in, and small enough: it's a room.
        if (!touchesEdge && tiles.length <= ROOM.maxSize) {
          const roomNumber = this.rooms.length;
          // How much warmer than outdoors: the average insulation of its
          // walls and doors (see COLD and warmth.js).
          let insulation = 0;
          let stone = true;
          for (const index of around) {
            const x = index % MAP_WIDTH;
            const wall = TILES[this.map[(index - x) / MAP_WIDTH][x]];
            insulation += wall.insulation || 0;
            if (!wall.villageOnly && (wall.insulation || 0) < STONE_WALL_INSULATION) {
              stone = false;   // a wooden or earth wall (doors don't count)
            }
          }
          this.rooms.push({ size: tiles.length, beds: beds, hearths: hearths.filter((h) => h.kind === 'hearth'),
                            warmth: around.size > 0 ? Math.round(insulation / around.size) : 0, stone: stone });
          for (const index of tiles) {
            this.roomAt[index] = roomNumber;
          }
        }
      }
    }
    // The wood in hearths that are gone (taken down, broken) is gone too.
    if (this.hearthFuel) {
      const here = new Set(this.hearths.map((h) => h.x + ',' + h.y));
      for (const key of Object.keys(this.hearthFuel)) {
        if (!here.has(key)) {
          delete this.hearthFuel[key];
        }
      }
    }
  },

  // A village factor from the buildings on the map (see "factors" in TILES):
  // each one built multiplies it, up to its factorsUpTo. 1 = no change.
  // (From tilesByKind: buildings only change through drawMap.)
  buildingFactor(kind) {
    let times = 1;
    for (const tile of FACTOR_TILES) {
      const t = TILES[tile];
      if (t.factors[kind] === undefined) continue;
      const count = ((this.tilesByKind && this.tilesByKind[tile]) || []).length;
      times *= Math.pow(t.factors[kind], Math.min(count, t.factorsUpTo || Infinity));
    }
    return times;
  },

  // Does the tile at (x, y) close in a room (a wall or a door)?
  enclosesAt(x, y) {
    const tile = this.tileInfo(x, y);
    return tile !== undefined && tile.encloses === true;
  },

  // The room the tile at (x, y) is in, or null if it's outdoors (or a wall).
  roomOf(x, y) {
    if (!this.roomAt || x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) {
      return null;
    }
    const number = this.roomAt[y * MAP_WIDTH + x];
    return number === -1 ? null : this.rooms[number];
  },

  // For hover info: " (in a room: 12 tiles, 1 bed, 13 °C, home of Jehan)", or "" outdoors.
  roomText(x, y) {
    const room = this.roomOf(x, y);
    if (!room) {
      return '';
    }
    const beds = room.beds === 0 ? 'no beds' : room.beds === 1 ? '1 bed' : room.beds + ' beds';
    const owners = this.roomOwners(room).map((v) => v.name);
    const home = owners.length > 0 ? ', home of ' + owners.join(', ') : '';
    return ' (in a room: ' + room.size + ' tiles, ' + beds + ', ' + this.temperatureAt(x, y) + ' °C' + home + ')';
  },


  // ----- HOMES -----
  // Each villager can own one bed: villager.bed = { x, y }, or null. Their
  // home is the room that bed is in (homeOf). A villager without a bed takes
  // a free one on their own (beds in rooms first); the player can give a bed
  // to someone else with a right-click (see orderSelection).

  // Is there a bed (or a bed marked to be taken down) at (x, y)?
  isBedAt(x, y) {
    return !!this.map[y] && this.tileFamily(this.map[y][x]) === 'bed';
  },

  // The villager who owns the bed at (x, y), or null.
  bedOwner(x, y) {
    return this.villagers.find((v) => v.bed && v.bed.x === x && v.bed.y === y) || null;
  },

  // The room a villager's bed is in (their home), or null.
  homeOf(villager) {
    return villager.bed ? this.roomOf(villager.bed.x, villager.bed.y) : null;
  },

  // The villagers whose bed is in this room.
  roomOwners(room) {
    return (this.villagers || []).filter((v) => this.homeOf(v) === room);
  },

  // Give the bed at (x, y) to this villager. Whoever had it before loses it
  // (and takes another free bed, if there is one).
  assignBed(villager, x, y) {
    const before = this.bedOwner(x, y);
    if (before === villager) {
      return;
    }
    if (before) {
      before.bed = null;
    }
    villager.bed = { x: x, y: y };
    this.updateHomes();
    this.drawMap();   // the owner dots on the beds
  },

  // Keep beds and owners in order: a bed that's gone (taken down, broken)
  // has no owner any more, and villagers without a bed take a free one.
  // Beds in a working prison are for prisoners only, and theirs only there
  // (see prisoners.js).
  // Returns true if anything changed. (Called by drawMap, so it only changes
  // the data; refreshHomes also redraws.)
  updateHomes() {
    if (!this.villagers) {
      return false;   // the map is drawn before the villagers are made
    }
    let changed = false;
    for (const v of this.villagers) {
      if (v.bed && (!this.isBedAt(v.bed.x, v.bed.y) || this.isPrisonBed(v.bed.x, v.bed.y) !== this.isPrisoner(v))) {
        v.bed = null;
        changed = true;
      }
    }
    // A prisoner without one: a free bed in the room they're locked up in.
    for (const v of this.villagers) {
      const room = this.isPrisoner(v) && !v.bed && !v.guestLeaving ? this.roomOf(v.tileX, v.tileY) : null;
      const bed = room && this.freePrisonBeds().find((b) => this.roomOf(b.x, b.y) === room);
      if (bed) {
        v.bed = bed;
        changed = true;
      }
    }
    // The free beds: no owner yet.
    const free = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.isBedAt(x, y) && !this.bedOwner(x, y) && !this.isPrisonBed(x, y)) {
          free.push({ x: x, y: y });
        }
      }
    }
    for (const v of this.villagers) {
      // (Little children sleep in a parent's bed instead, see family.js.)
      if (v.bed || free.length === 0 || this.isLittleChild(v) || this.isPrisoner(v)) {
        continue;
      }
      // A bed in their partner's home first (see family.js), then beds in a
      // room, then the closest one.
      const partner = this.partnerOf(v);
      const partnerHome = partner ? this.homeOf(partner) : null;
      const score = (b) => {
        const room = this.roomOf(b.x, b.y);
        return (partnerHome && room === partnerHome ? 0 : room ? 100000 : 200000) +
          Math.abs(b.x - v.tileX) + Math.abs(b.y - v.tileY);
      };
      free.sort((a, b) => score(a) - score(b));
      v.bed = free.shift();
      changed = true;
    }
    return changed;
  },

  // updateHomes, and redraw the map if beds changed hands. For times the map
  // itself didn't change (a newcomer arrives, a villager dies, a game loads).
  refreshHomes() {
    if (this.updateHomes()) {
      this.drawMap();
    }
  },

  // For hover info on a bed: " (Jehan's bed)" or " (nobody's bed)".
  bedText(x, y) {
    if (!this.isBedAt(x, y)) {
      return '';
    }
    const owner = this.bedOwner(x, y);
    return owner ? ' (' + owner.name + "'s bed)" : this.isPrisonBed(x, y) ? ' (free, for a prisoner)' : " (nobody's bed)";
  },

  // Small dots in the owner's colour on owned beds (drawn by drawMap).
  drawBedOwners(g) {
    for (const v of this.villagers || []) {
      if (v.bed) {
        // On the blanket's corner, turned with the bed (see tileTurn in map.js).
        let dx = TILE_SIZE - 8;
        let dy = TILE_SIZE - 8;
        for (let i = 0; i < this.tileTurn(v.bed.x, v.bed.y); i++) {
          [dx, dy] = [TILE_SIZE - dy, dx];   // a quarter turn clockwise
        }
        const cx = v.bed.x * TILE_SIZE + dx;
        const cy = v.bed.y * TILE_SIZE + dy;
        g.fillStyle(v.color, 1);
        g.fillCircle(cx, cy, 4);
        g.lineStyle(1, 0x313638);
        g.strokeCircle(cx, cy, 4);
      }
    }
  },
});
