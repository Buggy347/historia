// shelter.js - part of Historia (see DESIGN.md for how the files fit together).
//  Getting out of the raiders' way: villagers who aren't drafted run to the
//  shelter (a room the player marked), or, without one, away from any enemy
//  that comes close. (Methods of the colony scene.)
//
//  this.shelter: { x, y }, a tile of the room marked as the shelter, or null
//    (saved). It's the room that counts, not the tile, so the room can be a
//    school, a church or a home as well.
//  this.shelterFloor: [{ x, y, depth }], the tiles in it someone can stand
//    on, the furthest from its doors first; empty when there's no shelter or
//    it isn't closed in now. Worked out whenever the map is drawn (findShelter).
//  villager.shelterWait: until when (this.time.now) not to look for a place in
//    it again: it was full, or they couldn't get there (not saved).

Object.assign(ColonyScene.prototype, {

  // ----- THE SHELTER -----
  // In create(), before the map is drawn: the saved one, or none.
  setupShelter(save) {
    const s = save && save.shelter;
    this.shelter = s && Number.isInteger(s.x) && Number.isInteger(s.y) ? { x: s.x, y: s.y } : null;
    this.shelterFloor = [];
  },

  // The Areas and Zones panel's box (see ZONES): the closed room with the
  // most tiles in it becomes the shelter (there's only one, so the last one
  // no longer is), or with add = false it stops being it. Returns false if
  // there's no closed room in the box.
  setShelterArea(left, top, right, bottom, add) {
    const counts = new Map();   // room -> { n: its tiles in the box, x, y: one of them }
    let onMark = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const room = this.roomOf(x, y);
        if (room) {
          const entry = counts.get(room) || { n: 0, x: x, y: y };
          entry.n++;
          counts.set(room, entry);
        }
        onMark = onMark || (!!this.shelter && this.shelter.x === x && this.shelter.y === y);
      }
    }
    if (!add) {
      if (this.shelter && (onMark || counts.has(this.roomOf(this.shelter.x, this.shelter.y)))) {
        this.shelter = null;
        this.drawMap();
      }
      return true;
    }
    const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
    if (!best) {
      return false;
    }
    this.shelter = { x: best.x, y: best.y };
    this.drawMap();   // works its floor out again (findShelter)
    return true;
  },

  // From drawMap, after findRooms: the shelter's floor, and the panel's line.
  findShelter() {
    this.shelterFloor = [];
    const room = this.shelter && this.roomOf(this.shelter.x, this.shelter.y);
    if (room) {
      const tiles = [];
      for (let i = 0; i < this.roomAt.length; i++) {
        if (this.roomAt[i] !== -1 && this.rooms[this.roomAt[i]] === room) {
          tiles.push({ x: i % MAP_WIDTH, y: Math.floor(i / MAP_WIDTH) });
        }
      }
      this.shelterFloor = this.fromTheBack(tiles);
    }
    this.registry.set('shelterInfo', !this.shelter ? 'none'
      : room ? 'room for ' + this.shelterFloor.length : 'not a closed room now');
  },

  // The walkable tiles of a room (tiles: all of them), the furthest from its
  // doors first: people fill it up from the back, so nobody blocks the way in.
  // (Also for a school and a church, see findFacilities in facilities.js.)
  fromTheBack(tiles) {
    const doors = tiles.flatMap((t) => DIRECTIONS.map((d) => ({ x: t.x + d.dx, y: t.y + d.dy })))
      .filter((t) => this.enclosesAt(t.x, t.y) && this.isWalkable(t.x, t.y));
    return tiles.filter((t) => this.isWalkable(t.x, t.y)).map((t) => ({ x: t.x, y: t.y,
      depth: doors.length > 0 ? Math.min(...doors.map((d) => Math.abs(d.x - t.x) + Math.abs(d.y - t.y))) : 0 }))
      .sort((a, b) => b.depth - a.depth);
  },

  // The first of these tiles that this villager can get to, with nobody on
  // it or on their way to it (another villager's path ends there). null: none.
  freeTileOf(villager, tiles) {
    const taken = new Set();
    for (const who of [...this.villagers, ...this.fighters]) {
      if (who !== villager && !who.dead) {
        taken.add(who.tileX + ',' + who.tileY);
        if (who.path && who.path.length > 0) {
          const goal = who.path[who.path.length - 1];
          taken.add(goal.x + ',' + goal.y);
        }
      }
    }
    return tiles.find((t) => !taken.has(t.x + ',' + t.y) &&
      this.canReach(villager.tileX, villager.tileY, [t])) || null;
  },

  // The shelter's room (see findRooms) while it's safe: closed in, not on
  // fire, and no enemy inside. Otherwise null.
  shelterRoom() {
    const room = this.shelter ? this.roomOf(this.shelter.x, this.shelter.y) : null;
    if (!room || this.enemyIn(room) || (this.isBlazing() && this.shelterFloor.some((t) => this.isOnFire(t.x, t.y)))) {
      return null;
    }
    return room;
  },
  enemyIn(room) {
    return this.fighters.some((f) => !f.dead && !this.isPeaceful(f) && this.roomOf(f.tileX, f.tileY) === room);
  },

  // Is this villager in the shelter (and is it safe)?
  inShelter(villager) {
    const room = this.shelterRoom();
    return !!room && this.roomOf(villager.tileX, villager.tileY) === room;
  },

  // Should this villager be in the shelter now? While raiders are on the map:
  // everyone who isn't drafted or on one of the player's orders. Those who
  // are stopped, sick, or asleep in a closed room ("asleep") only go when they
  // would run anyway (see shouldFlee). The starving may go out to eat.
  wantsShelter(villager, asleep) {
    if (villager.drafted || villager.hasOrder || !this.shelter || !this.hostilesHere() || !this.shelterRoom()) {
      return false;
    }
    const inside = this.inShelter(villager);
    const starving = this.isStarving(villager) && (this.eatableFood() > 0 || this.carriedFood(villager) > 0);
    if (inside) {
      return !starving;
    }
    if (starving || villager.held || this.isSick(villager) || (asleep && this.roomOf(villager.tileX, villager.tileY))) {
      if (!this.shouldFlee(villager, asleep)) {
        return false;
      }
    }
    if (villager.task === SHELTER.going && villager.path.length > 0) {
      return true;   // on their way: their place is kept
    }
    if (villager.shelterWait > this.time.now) {
      return false;
    }
    if (!this.shelterSpot(villager)) {
      villager.shelterWait = this.time.now + SHELTER.lookAgain;   // full, or no way in
      return false;
    }
    return true;
  },

  // A free tile in the shelter for this villager that they can get to: nobody
  // is on it or on their way to it. null: none.
  shelterSpot(villager) {
    const taken = new Set();
    for (const who of [...this.villagers, ...this.fighters]) {
      if (who !== villager && !who.dead) {
        taken.add(who.tileX + ',' + who.tileY);
        if (who.task === SHELTER.going && who.path.length > 0) {
          const goal = who.path[who.path.length - 1];
          taken.add(goal.x + ',' + goal.y);
        }
      }
    }
    return this.shelterFloor.find((t) => !taken.has(t.x + ',' + t.y) &&
      this.canReach(villager.tileX, villager.tileY, [t])) || null;
  },

  // From nextAction (see wantsShelter): run to the shelter, or stay in it.
  // Returns false if they should do something else first: run from an enemy
  // in the way, or bandage someone in there.
  goShelter(villager) {
    const onTheWay = villager.task === SHELTER.going && villager.path.length > 0;
    if (!onTheWay && this.inShelter(villager)) {
      return this.stayInShelter(villager);
    }
    if (!onTheWay) {
      const spot = this.shelterSpot(villager);
      const path = spot ? this.shortestPath(villager, [spot]) : null;
      if (!path || path.length === 0) {
        villager.shelterWait = this.time.now + SHELTER.lookAgain;
        return false;
      }
      // (Work is dropped, like when fleeing: picked up again later.)
      villager.job = null;
      villager.path = path;
      villager.task = SHELTER.going;
      villager.marker.setPosition(this.tileCenter(spot.x), this.tileCenter(spot.y));
      villager.marker.setVisible(true);
    }
    // An enemy right by the next step: get away from them first (flee).
    const next = villager.path[0];
    const near = (x, y) => Math.min(...this.enemiesOf(villager).map((e) =>
      Math.max(Math.abs(e.tileX - x), Math.abs(e.tileY - y))));
    if (this.shouldFlee(villager) && near(next.x, next.y) <= SHELTER.tooClose &&
        near(next.x, next.y) < near(villager.tileX, villager.tileY)) {
      return false;
    }
    this.takeStep(villager);
    return true;
  },

  // In the shelter: bandage whoever bleeds in there, sleep when tired, and
  // otherwise wait, deciding again every moment, until the raiders are gone.
  stayInShelter(villager) {
    const room = this.roomOf(villager.tileX, villager.tileY);
    const inHere = (v) => this.roomOf(v.tileX, v.tileY) === room;
    if (villager.job && villager.job.type === 'tend') {
      const patient = this.villagers.find((p) => p.id === villager.job.patientId && !p.dead);
      if (patient && inHere(patient)) {
        return false;   // go on with it (see nextAction)
      }
    }
    villager.path = [];
    villager.job = null;
    villager.marker.setVisible(false);
    if (!this.noWork(villager) && !this.isSick(villager) && !this.tenderOf(villager) && this.findTendWork(villager, inHere)) {
      return true;
    }
    if (this.wantsSleep(villager)) {
      const bed = this.sleepBedOf(villager);
      this.startSleeping(villager, bed && bed.x === villager.tileX && bed.y === villager.tileY ? 'bed' : 'ground');
      return true;
    }
    villager.task = SHELTER.inside;
    villager.waitTimer = this.time.delayedCall(SHELTER.wait, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
    return true;
  },

  // For hover info: " (the shelter: room for 14)", or "".
  shelterText(x, y) {
    if (!this.shelter) {
      return '';
    }
    const room = this.roomOf(this.shelter.x, this.shelter.y);
    if (room) {
      return this.roomOf(x, y) === room ? ' (the shelter: room for ' + this.shelterFloor.length + ')' : '';
    }
    return this.shelter.x === x && this.shelter.y === y ? ' (the shelter: needs a closed room)' : '';
  },

  // Draw the shelter on the map (from drawMap): a border around its room (or
  // only its marked tile while it isn't closed in).
  drawShelter(g) {
    if (!this.shelter) {
      return;
    }
    const room = this.roomOf(this.shelter.x, this.shelter.y);
    const isIt = (x, y) => (room ? this.roomOf(x, y) === room : x === this.shelter.x && y === this.shelter.y);
    g.lineStyle(3, ZONES.shelter.color, 0.9);
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (!isIt(x, y)) {
          continue;
        }
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const far = TILE_SIZE - 2;
        if (!isIt(x, y - 1)) g.lineBetween(px, py + 2, px + TILE_SIZE, py + 2);         // top
        if (!isIt(x, y + 1)) g.lineBetween(px, py + far, px + TILE_SIZE, py + far);     // bottom
        if (!isIt(x - 1, y)) g.lineBetween(px + 2, py, px + 2, py + TILE_SIZE);         // left
        if (!isIt(x + 1, y)) g.lineBetween(px + far, py, px + far, py + TILE_SIZE);     // right
      }
    }
  },

  // ----- FLEEING (villagers who aren't drafted) -----

  // Should this villager run away? Yes if they aren't drafted, aren't on one
  // of the player's orders, and an enemy is within COMBAT.fleeRange tiles.
  // asleep (optional): true = they're asleep, and an enemy outside their
  // closed room doesn't wake them. (Once a wall or door is broken it's no
  // longer a room, so then they do wake up.) The same in the shelter: raiders
  // outside its walls don't scare anyone out of it.
  shouldFlee(villager, asleep) {
    if (villager.drafted || villager.hasOrder || !this.hostilesHere()) {
      return false;
    }
    const range = COMBAT.fleeRange * this.traitFactor(villager, 'fleeRange');   // (brave: closer)
    const room = asleep || this.inShelter(villager) ? this.roomOf(villager.tileX, villager.tileY) : null;
    return this.enemiesOf(villager).some((enemy) => this.tilesApart(villager, enemy) <= range &&
      (!room || this.roomOf(enemy.tileX, enemy.tileY) === room));
  },

  // Take one step away from the enemies: to the neighboring tile that is
  // furthest from the closest enemy. With nowhere better to go, they're
  // cornered: wait a moment and look again. (Work is dropped; a wall they
  // were building or a tree they were planting is picked up again later.)
  flee(villager) {
    villager.path = [];
    villager.job = null;
    villager.marker.setVisible(false);
    const enemies = this.enemiesOf(villager);
    const safety = (x, y) => Math.min(...enemies.map((e) =>
      Phaser.Math.Distance.Between(x, y, e.tileX, e.tileY)));
    let best = null;
    let bestSafety = safety(villager.tileX, villager.tileY);
    for (const d of DIRECTIONS) {
      const x = villager.tileX + d.dx;
      const y = villager.tileY + d.dy;
      if (this.isWalkable(x, y) && !this.occupantOf(x, y, villager) && safety(x, y) > bestSafety) {
        best = { x: x, y: y };
        bestSafety = safety(x, y);
      }
    }
    if (!best) {
      villager.task = 'Cornered';
      villager.waitTimer = this.time.delayedCall(COMBAT.thinkTime, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
      return;
    }
    villager.task = 'Fleeing';
    villager.path = [best];
    this.takeStep(villager);   // one step, then nextAction decides again
  },

  // Every frame (from update): a villager who is busy with a job or resting
  // doesn't ask "what now?" until that's over, so if an enemy comes close,
  // cut it short so they can flee straight away. The same for everyone who
  // should run to the shelter (but not those on their way or in it).
  checkThreats() {
    if (!this.hostilesHere()) {
      return;
    }
    for (const villager of this.villagers) {
      if ((villager.workTween || villager.waitTimer) && villager.task !== 'Cornered' && villager.task !== SHELTER.going &&
          (this.shouldFlee(villager, !!villager.sleeping) ||
            (!this.inShelter(villager) && this.wantsShelter(villager, !!villager.sleeping)))) {
        this.interrupt(villager);
      }
    }
  },
});
