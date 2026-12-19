// warmth.js - part of Historia (see DESIGN.md for how the files fit together).
//  Cold and warmth (COLD in settings.js): how warm it is outdoors and inside
//  rooms, each villager's warmth, and going somewhere warm to warm up.
//  Hearths: fires that burn wood and warm their room.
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
  // it's inside a room (see findRooms in rooms.js), plus its fires.
  temperatureAt(x, y) {
    const room = this.roomOf(x, y);
    return this.outdoorTemperature() + (room ? room.warmth + this.fireHeat(room) : 0);
  },

  // ----- HEARTHS -----
  // A hearth holds wood (this.hearthFuel: { "x,y": 4.5 }). It burns only
  // when it's needed: in a room that would be colder than comfortable
  // without it. Then it uses up wood and warms the room (HEARTH).

  // The hearths' wood, from a save (older saves: none, so empty hearths).
  makeHearths(save) {
    this.hearthFuel = {};
    for (const [key, wood] of Object.entries((save && save.hearthFuel) || {})) {
      if (typeof wood === 'number') {
        this.hearthFuel[key] = wood;
      }
    }
    this.firesShown = null;   // which fires are drawn (see drawFires)
    // (After a Load the scene starts again with the same object, so the old
    // flames' graphics are gone: drawFires makes new ones.)
    this.fireGraphics = null;
  },

  // The wood in the hearth at (x, y).
  hearthWood(x, y) {
    return (this.hearthFuel && this.hearthFuel[x + ',' + y]) || 0;
  },

  // Would this room be colder than comfortable without a fire?
  needsFire(room) {
    return this.outdoorTemperature() + room.warmth < COLD.comfortable;
  },

  // Is the hearth at (x, y) burning? It has wood, and its room needs it.
  isBurning(x, y) {
    const room = this.roomOf(x, y);
    return !!room && this.hearthWood(x, y) > 0 && this.needsFire(room);
  },

  // °C the room's burning hearths add (less in a big room, see HEARTH).
  fireHeat(room) {
    if (!room.hearths || room.hearths.length === 0 || !this.needsFire(room)) {
      return 0;
    }
    const burning = room.hearths.filter((h) => this.hearthWood(h.x, h.y) > 0).length;
    return Math.round(burning * HEARTH.heat * Math.min(1, HEARTH.fullSize / room.size));
  },

  // Every frame: burning hearths use up wood. The flames are drawn again
  // when a fire starts or goes out.
  burnHearths(delta) {
    const ms = delta * this.speed;
    const lit = [];
    for (const h of this.hearths || []) {
      if (this.isBurning(h.x, h.y)) {
        const key = h.x + ',' + h.y;
        this.hearthFuel[key] = Math.max(0, this.hearthFuel[key] - ms / HEARTH.burnTime);
        if (this.hearthFuel[key] > 0) {
          lit.push(key);
        }
      }
    }
    const shown = lit.join(';');
    if (shown !== this.firesShown) {
      this.firesShown = shown;
      this.drawFires(lit);
    }
  },

  // Draw flames on the burning hearths ("x,y" keys).
  drawFires(lit) {
    if (!this.fireGraphics) {
      this.fireGraphics = this.add.graphics().setDepth(2.5);   // over the map, under the villagers
    }
    const g = this.fireGraphics;
    g.clear();
    for (const key of lit) {
      const [x, y] = key.split(',').map(Number);
      const cx = this.tileCenter(x);
      const cy = this.tileCenter(y);
      g.fillStyle(0xfb6b1d).fillCircle(cx, cy + 1, 7);
      g.fillStyle(0xf9c22b).fillCircle(cx, cy - 1, 4);
      g.fillStyle(0xfbff86).fillCircle(cx, cy - 2, 2);
    }
  },

  // For hover info on a hearth: " (wood 4/6, burning)".
  hearthText(x, y) {
    if (!this.map[y] || this.tileFamily(this.map[y][x]) !== 'hearth') {
      return '';
    }
    const room = this.roomOf(x, y);
    const wood = this.hearthWood(x, y);
    const state = !room ? 'outdoors: it warms nothing'
      : wood <= 0 ? 'out of wood'
      : this.needsFire(room) ? 'burning' : 'not lit: warm enough without it';
    return ' (wood ' + Math.ceil(wood) + '/' + HEARTH.maxWood + ', ' + state + ')';
  },

  // Work (see WORK): bring wood to the closest hearth that's low on it (and
  // that nobody else is seeing to). It uses the same fetch-then-work steps
  // as grinding and baking (see continueCraft). Returns true if this
  // villager took it on.
  findRefuelWork(villager) {
    const wood = this.stock.wood;
    if (wood < 1) {
      return false;
    }
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    const low = (this.hearths || []).filter((h) => this.isTile(h.x, h.y, 'hearth') && this.roomOf(h.x, h.y)
      && this.hearthWood(h.x, h.y) < HEARTH.refuelAt && this.isStationFree(h.x, h.y));
    low.sort((a, b) => distance(a) - distance(b));
    for (const h of low) {
      if (this.shortestPath(villager, this.sidesOf(h.x, h.y)) !== null) {
        const n = Math.min(Math.floor(HEARTH.maxWood - this.hearthWood(h.x, h.y)), wood);
        villager.craftTarget = { x: h.x, y: h.y, fuel: true, n: n, took: null };
        this.continueCraft(villager);
        return true;
      }
    }
    return false;
  },

  // The wood is on the fire (the 'refuel' job, see finishJob).
  finishRefuel(villager, job) {
    const target = villager.craftTarget;
    villager.craftTarget = null;
    if (!target || !target.fuel || !target.took) {
      return;
    }
    const n = Math.min(target.took.wood || 0, this.carriedOf(villager, 'wood'));
    this.addCarried(villager, 'wood', -n);
    const key = job.x + ',' + job.y;
    this.hearthFuel[key] = Math.min(HEARTH.maxWood, this.hearthWood(job.x, job.y) + n);
    this.floatText(villager, '+' + n + ' wood on the fire', '#f79617');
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
      villager.warmth = Math.max(0, villager.warmth - (ms / COLD.freezeTime) * 100 * howCold *
        this.villageFactor('cold'));   // (cloth in winter: slower, see supplyFactor)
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
