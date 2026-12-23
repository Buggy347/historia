// warmth.js - part of Historia (see DESIGN.md for how the files fit together).
//  Cold and warmth (COLD in settings.js): how warm it is outdoors and inside
//  rooms, each villager's warmth, and going somewhere warm to warm up.
//  Fires that burn wood (FIRES): hearths warm their room, campfires the open
//  ground around them.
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
  // it's inside a room (see findRooms in rooms.js), plus its fires. In the
  // open: a campfire close by.
  temperatureAt(x, y) {
    const room = this.roomOf(x, y);
    return this.outdoorTemperature() + (room ? room.warmth + this.fireHeat(room) : this.campfireHeat(x, y));
  },

  // ----- HEARTHS -----
  // A hearth holds wood (this.hearthFuel: { "x,y": 4.5 }). It burns only
  // when it's needed: in a room that would be chilly without it
  // (HEARTH.lightBelow). Then it uses up wood and warms the room.

  // The hearths' wood, from a save (older saves: none, so empty hearths).
  makeHearths(save) {
    this.hearthFuel = {};
    for (const [key, wood] of Object.entries((save && save.hearthFuel) || {})) {
      if (typeof wood === 'number') {
        this.hearthFuel[key] = wood;
      }
    }
    this.hearthTold = {};     // for warnColdHearth: { "x,y": true once told, false while it has wood } (not saved: told again after loading)
    this.firesShown = null;   // which fires are drawn (see drawFires)
    // (After a Load the scene starts again with the same object, so the old
    // flames' graphics are gone: drawFires makes new ones.)
    this.fireGraphics = null;
  },

  // The wood in the hearth at (x, y).
  hearthWood(x, y) {
    return (this.hearthFuel && this.hearthFuel[x + ',' + y]) || 0;
  },

  // Would this room be chilly without a fire (so villagers light it)?
  needsFire(room) {
    return this.outdoorTemperature() + room.warmth < HEARTH.lightBelow;
  },

  // What kind of fire is on the tile (x, y) (a key of FIRES), or null.
  fireKind(x, y) {
    const family = this.map[y] ? this.tileFamily(this.map[y][x]) : null;
    return FIRES[family] ? family : null;
  },

  // Is the fire at (x, y) burning? It has wood, and it's needed: a hearth by
  // its room, a campfire (only in the open) when it's cold outdoors.
  isBurning(x, y) {
    if (this.hearthWood(x, y) <= 0) {
      return false;
    }
    const room = this.roomOf(x, y);
    if (this.fireKind(x, y) === 'campfire') {
      return !room && this.outdoorTemperature() < COLD.comfortable;
    }
    return !!room && this.needsFire(room);
  },

  // Is (x, y) close enough to this campfire to be warmed by it?
  isNearCampfire(fire, x, y) {
    const dx = x - fire.x;
    const dy = y - fire.y;
    return fire.kind === 'campfire' && dx * dx + dy * dy <= (CAMPFIRE.radius + 0.5) * (CAMPFIRE.radius + 0.5);
  },

  // °C a burning campfire adds on the open ground at (x, y).
  campfireHeat(x, y) {
    return (this.hearths || []).some((h) => this.isNearCampfire(h, x, y) && this.isBurning(h.x, h.y)) ? CAMPFIRE.heat : 0;
  },

  // The open tiles round burning campfires where this villager could warm up:
  // comfortable (not in the hardest cold), and nobody else on them. Not the
  // four tiles right next to the fire: they stay free for whoever brings wood
  // or cooks (or a ring of sleepers would let the fire go out).
  campfireSpots(villager) {
    const spots = [];
    for (const h of (this.hearths || []).filter((f) => f.kind === 'campfire' && this.isBurning(f.x, f.y))) {
      for (let y = h.y - CAMPFIRE.radius; y <= h.y + CAMPFIRE.radius; y++) {
        for (let x = h.x - CAMPFIRE.radius; x <= h.x + CAMPFIRE.radius; x++) {
          if (this.isNearCampfire(h, x, y) && Math.abs(x - h.x) + Math.abs(y - h.y) > 1 &&
              this.isWalkable(x, y) && !this.roomOf(x, y) &&
              this.temperatureAt(x, y) >= COLD.comfortable && !this.occupantOf(x, y, villager)) {
            spots.push({ x: x, y: y });
          }
        }
      }
    }
    return spots;
  },

  // °C the room's burning hearths add (less in a big room, and never more
  // than it takes to reach HEARTH.warmest).
  fireHeat(room) {
    if (!room.hearths || room.hearths.length === 0 || !this.needsFire(room)) {
      return 0;
    }
    const burning = room.hearths.filter((h) => this.hearthWood(h.x, h.y) > 0).length;
    const heat = Math.round(burning * HEARTH.heat * Math.min(1, HEARTH.fullSize / room.size));
    return Math.min(heat, HEARTH.warmest - this.outdoorTemperature() - room.warmth);
  },

  // Every frame: burning fires use up wood. The flames are drawn again
  // when a fire starts or goes out. (Someone cooking also makes flames, with
  // the wood of the recipe: that warms nothing.)
  burnHearths(delta) {
    const ms = delta * this.speed;
    const lit = [];
    const cooking = new Set(this.villagers
      .filter((v) => !v.dead && v.workTween && v.job && JOBS[v.job.type].recipe)
      .map((v) => v.job.x + ',' + v.job.y));
    for (const h of this.hearths || []) {
      const key = h.x + ',' + h.y;
      if (this.isBurning(h.x, h.y)) {
        this.hearthFuel[key] = Math.max(0, this.hearthFuel[key] - ms / FIRES[h.kind].burnTime);
      }
      if (cooking.has(key) || this.isBurning(h.x, h.y)) {
        lit.push(key);
      }
      if (ms > 0 && h.kind === 'hearth') {
        this.warnColdHearth(h, key);
      }
    }
    this.rollSparks(lit, ms);   // now and then sparks start a fire (see blaze.js)
    const shown = lit.join(';');
    if (shown !== this.firesShown) {
      this.firesShown = shown;
      this.drawFires(lit);
    }
  },

  // An alert, once, when a hearth has no wood while its room needs it: it ran
  // out, or it was empty and there's no wood to bring. (Not for a new hearth
  // that someone is about to fill.)
  warnColdHearth(h, key) {
    if (this.hearthWood(h.x, h.y) > 0) {
      this.hearthTold[key] = false;
      return;
    }
    const noWood = this.stock.wood < 1;
    if (this.hearthTold[key] === true || !(noWood || this.hearthTold[key] === false)) {
      return;
    }
    const room = this.roomOf(h.x, h.y);
    if (room && this.needsFire(room)) {
      this.hearthTold[key] = true;
      this.alert('A hearth is out of wood' + (noWood ? ', and so is the stockpile' : ''), { tileX: h.x, tileY: h.y }, ALERTS.warning);
    }
  },

  // Draw flames on the burning fires ("x,y" keys).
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

  // For hover info on a fire: " (wood 4/6, burning)".
  hearthText(x, y) {
    const kind = this.fireKind(x, y);
    if (!kind) {
      return '';
    }
    const wood = this.hearthWood(x, y);
    const state = !this.isFireInPlace(x, y) ? (kind === 'campfire' ? 'in a room: only for cooking, a hearth warms a room' : 'outdoors: only for cooking')
      : wood <= 0 ? 'out of wood'
      : this.isBurning(x, y) ? 'burning' : 'not lit: warm enough without it';
    return ' (wood ' + Math.ceil(wood) + '/' + FIRES[kind].maxWood + ', ' + state + ')';
  },

  // Is the fire at (x, y) where it can warm something: a hearth in a room, a
  // campfire in the open?
  isFireInPlace(x, y) {
    return (this.fireKind(x, y) === 'campfire') === !this.roomOf(x, y);
  },

  // Work (see WORK): bring wood to the closest fire that's low on it (and
  // that nobody else is seeing to). It uses the same fetch-then-work steps
  // as grinding and baking (see continueCraft). Returns true if this
  // villager took it on.
  findRefuelWork(villager) {
    const wood = this.stock.wood - (this.promisedMaterials().wood || 0);   // (not what builders are on their way to fetch)
    if (wood < 1) {
      return false;
    }
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    const low = (this.hearths || []).filter((h) => this.isTile(h.x, h.y, h.kind) && this.isFireInPlace(h.x, h.y)
      && this.hearthWood(h.x, h.y) < FIRES[h.kind].refuelAt && this.isStationFree(h.x, h.y));
    low.sort((a, b) => distance(a) - distance(b));
    for (const h of low) {
      if (this.shortestPath(villager, this.sidesOf(h.x, h.y)) !== null) {
        const n = Math.min(Math.floor(FIRES[h.kind].maxWood - this.hearthWood(h.x, h.y)), wood);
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
    this.hearthFuel[key] = Math.min(FIRES[this.fireKind(job.x, job.y) || 'hearth'].maxWood, this.hearthWood(job.x, job.y) + n);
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
    if (villager.warmth > COLD.seekAt) {
      villager.wasFreezing = false;   // (warm again: only then does a new alert make sense)
    } else if (villager.warmth <= 0 && ms > 0 && !villager.wasFreezing) {
      villager.wasFreezing = true;
      this.alert(villager.name + ' is freezing', villager);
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
  // the closest comfortable room tile or place by a campfire (their own home
  // first). Returns false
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
      path = this.shortestPath(villager, [...warmTiles(null), ...this.campfireSpots(villager)]);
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
