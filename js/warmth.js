// warmth.js - part of Historia (see DESIGN.md for how the files fit together).
//  Cold and warmth (COLD in settings.js): how warm it is outdoors and inside
//  rooms, each villager's warmth, and going somewhere warm to warm up.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // ----- TEMPERATURE -----

  // How warm it is outdoors right now, in °C: the place's temperature for
  // this season (see PLACES), a bit colder at night, and colder still in a
  // hard winter (the "cold" of an effect going on, see EFFECTS).
  outdoorTemperature() {
    const temps = this.place.temperature || [12, 20, 12, 2];
    let colder = 0;
    for (const e of this.effects) {
      colder += EFFECTS[e.key].cold || 0;
    }
    return temps[this.calendar.season] - (this.isNight() ? COLD.nightDrop : 0) - colder;
  },

  // How warm it is on the tile (x, y): outdoors, plus the room's warmth if
  // it's inside a room (see findRooms in rooms.js).
  temperatureAt(x, y) {
    const room = this.roomOf(x, y);
    return this.outdoorTemperature() + (room ? room.warmth : 0);
  },

  // Is it too cold where this villager stands?
  isColdWhere(villager) {
    return this.temperatureAt(villager.tileX, villager.tileY) < COLD.comfortable;
  },

  // ----- WARMTH -----

  // Every frame, for each villager: somewhere comfortable, they warm up;
  // somewhere cold, they get colder (the colder, the faster). At 0 they
  // lose health (through hurt, so a death says "died of the cold").
  updateWarmth(villager, delta) {
    const ms = delta * this.speed;
    const temp = this.temperatureAt(villager.tileX, villager.tileY);
    if (temp >= COLD.comfortable) {
      villager.warmth = Math.min(100, villager.warmth + (ms / COLD.warmUpTime) * 100);
    } else {
      const howCold = (COLD.comfortable - temp) / 10;   // 10 °C below comfortable = 1
      villager.warmth = Math.max(0, villager.warmth - (ms / COLD.freezeTime) * 100 * howCold);
    }
    if (villager.warmth <= 0) {
      this.hurt(villager, (ms / COLD.healthLossTime) * 100, 'the cold');
    }
  },

  // Is this villager cold (low warmth)?
  isCold(villager) {
    return villager.warmth < COLD.seekAt;
  },

  // Should they go and warm up? When they're cold, or if they were warming
  // up and aren't fully warm yet. (wasWarming is set by nextAction.)
  wantsWarmth(villager) {
    return this.isCold(villager) || (villager.wasWarming && villager.warmth < 100);
  },

  // Go somewhere warm: stay put if it's comfortable here, otherwise walk to
  // the closest comfortable room tile (their own home first). Returns false
  // if there's nowhere warm they can reach, so they do something else.
  goWarmUp(villager) {
    if (!this.isColdWhere(villager)) {
      this.startWarming(villager);
      return true;
    }
    const warmTiles = (only) => {
      const tiles = [];
      for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
          const room = this.roomOf(x, y);
          if (room && (!only || room === only) && this.isWalkable(x, y) &&
              this.temperatureAt(x, y) >= COLD.comfortable) {
            tiles.push({ x: x, y: y });
          }
        }
      }
      return tiles;
    };
    const home = this.homeOf(villager);
    let path = home ? this.shortestPath(villager, warmTiles(home)) : null;
    if (!path) {
      path = this.shortestPath(villager, warmTiles(null));
    }
    if (!path || path.length === 0) {
      return false;
    }
    villager.task = 'Going to warm up';
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // Stand and warm up. Every half second they decide again (nextAction),
  // like sleeping; an order cuts it short.
  startWarming(villager) {
    villager.warming = true;
    villager.task = 'Warming up';
    villager.marker.setVisible(false);
    villager.waitTimer = this.time.delayedCall(500, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
  },
});
