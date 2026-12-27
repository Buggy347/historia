// blaze.js - part of Historia (see DESIGN.md for how the files fit together).
//  Spreading fire (BLAZE in settings.js): a fire that got out of hand. (The
//  useful ones, hearths and campfires, are in warmth.js.) It starts from
//  sparks or lightning, burns a tile down after a while, and spreads to
//  burnable tiles right next to it: up, down, left and right, so one tile of
//  open ground or a stone wall stops it. Villagers close by drop what
//  they're doing and beat it out (the 'douse' job).
//  What burns: tiles with "burns" in TILES, sown fields, stacks in the
//  stockpile (not "fireproof" ITEMS).
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // The fire going on, from a save (older saves: none):
  //   tiles:   { "x,y": ms until that tile has burned down }
  //   burned:  what's lost so far, { 'wall': 3, 'wood': 12 }
  //   village: did it burn anything of the village's (not only wild plants)?
  makeBlaze(save) {
    const b = (save && save.blaze) || {};
    this.blaze = { tiles: { ...(b.tiles || {}) }, burned: { ...(b.burned || {}) }, village: !!b.village };
    this.blazeTick = 0;       // ms until it next spreads and calls for help
    this.blazeDrawn = 0;      // when the flames were last drawn (they flicker)
    this.blazeGraphics = this.add.graphics().setDepth(4.2);   // over the map, under the villagers
  },

  // Is the tile (x, y) on fire?
  isOnFire(x, y) {
    return !!this.blaze && this.blaze.tiles[x + ',' + y] !== undefined;
  },

  isBlazing() {
    return !!this.blaze && Object.keys(this.blaze.tiles).length > 0;
  },

  // How the tile (x, y) burns: { kind (an entry of BLAZE.kinds), name (what's
  // lost), stack, field }, or null if it can't.
  burnsAt(x, y) {
    const tile = this.tileInfo(x, y);
    if (!tile) {
      return null;
    }
    const base = TILES[this.tileFamily(this.map[y][x])];   // (marked to take down: the same)
    if (base.burns) {
      return { kind: BLAZE.kinds[base.burns], name: (base.build ? base.build.label : base.name.replace(/ \(.*\)/, '')).toLowerCase(),
        village: !!base.build };
    }
    const field = this.fieldAt(x, y);
    if (field && field.sown && this.isTile(x, y, 'field')) {
      return { kind: BLAZE.kinds.crops, name: 'field tiles of crops', village: true, field: field };
    }
    const stack = this.isInStockpile(x, y) ? this.stackAt(x, y) : null;
    if (stack && !ITEMS[stack.type].fireproof) {
      return { kind: BLAZE.kinds.stores, name: ITEMS[stack.type].unit, village: true, stack: stack };
    }
    return null;
  },

  // The burnable tiles right next to (x, y) that aren't burning yet.
  burnableNextTo(x, y) {
    return this.sidesOf(x, y).filter((t) => !this.isOnFire(t.x, t.y) && this.burnsAt(t.x, t.y));
  },

  // ----- STARTING -----

  // Set the tile (x, y) on fire. Returns false if it can't burn, or does already.
  ignite(x, y) {
    const burns = this.isOnFire(x, y) ? null : this.burnsAt(x, y);
    if (!burns) {
      return false;
    }
    this.blaze.tiles[x + ',' + y] = burns.kind.time;
    return true;
  },

  // A new fire breaks out at (x, y): with a banner, "text" says how it
  // started ({thing}: what's burning), "line" is for the chronicle (none: the
  // event's own words). Returns false if nothing burns there.
  startBlaze(x, y, text, line) {
    const burns = this.burnsAt(x, y);
    const more = this.isBlazing();
    if (!this.ignite(x, y)) {
      return false;
    }
    if (!more) {
      this.blaze.burned = {};
      this.blaze.village = false;
    }
    this.blazeTick = 0;   // call for help at once
    this.alert('Fire!', { tileX: x, tileY: y });
    this.hint('fire');
    this.showEvent('Fire!', fillIn(text, { thing: burns.stack ? 'the stockpile' : burns.field ? 'a field' : 'a ' + burns.name }) +
      '\n\nVillagers close by will try to put it out. It spreads to whatever burns right next to it.', false, null, null, line, 'danger');
    return true;
  },

  // Sparks from the burning hearths and campfires ("lit", "x,y" keys, from
  // burnHearths): now and then one sets fire to something burnable right next
  // to it. Not in the first year or a quiet spell, and as often as the
  // storyteller's bad events (see STORYTELLERS). Less often while a Guard
  // watches at night, and outdoors in heavy rain or snow.
  rollSparks(lit, ms) {
    if (lit.length === 0 || this.gameOver || this.isBlazing() || this.todayNumber() < this.quietUntil ||
        this.isFirstYear()) {
      return;
    }
    const watched = this.isNight() && this.villagers.some((v) => !v.dead && v.job && v.job.type === 'watch') ? WATCH.nightSparks : 1;
    for (const key of lit) {
      const [x, y] = key.split(',').map(Number);
      const kind = this.fireKind(x, y);
      if (!kind || Math.random() >= FIRES[kind].sparks * this.storyteller().badChance * watched * this.weatherFireFactor(x, y) * ms / DAY_LENGTH) {
        continue;
      }
      const near = this.burnableNextTo(x, y);
      if (near.length > 0) {
        const t = Phaser.Utils.Array.GetRandom(near);
        this.startBlaze(t.x, t.y, 'Sparks from a ' + kind + ' have set {thing} on fire!', this.lineFor('fireStarts'));
        return;
      }
    }
  },

  // The event "lightning" (see EVENTS): it strikes something burnable near
  // the village, a tree more often than a building.
  lightningStrike(key) {
    const middle = this.stockpileTiles()[0] || this.villagers[0] && { x: this.villagers[0].tileX, y: this.villagers[0].tileY };
    if (!middle) {
      return;
    }
    const range = BLAZE.lightningRange;
    const village = [];
    const wild = [];
    for (let y = middle.y - range; y <= middle.y + range; y++) {
      for (let x = middle.x - range; x <= middle.x + range; x++) {
        const burns = this.isOnFire(x, y) ? null : this.burnsAt(x, y);
        if (burns) {
          (burns.village ? village : wild).push({ x: x, y: y });
        }
      }
    }
    const list = village.length > 0 && (wild.length === 0 || Math.random() < BLAZE.lightningVillage) ? village : wild;
    if (list.length > 0) {
      const t = Phaser.Utils.Array.GetRandom(list);
      this.startBlaze(t.x, t.y, EVENTS[key].text);
    }
  },

  // ----- BURNING -----

  // Every frame: the burning tiles burn down, whoever stands in the flames
  // is hurt, and every BLAZE.tick ms the fire may spread and help is called.
  updateBlaze(delta) {
    if (this.isBlazing() && !this.gameOver) {
      const ms = delta * this.speed;
      const tiles = this.blaze.tiles;
      let changed = false;
      for (const key of Object.keys(tiles)) {
        const [x, y] = key.split(',').map(Number);
        const burns = this.burnsAt(x, y);
        tiles[key] -= ms;
        if (!burns) {
          delete tiles[key];   // nothing left there to burn (taken down, eaten...)
        } else if (tiles[key] <= 0) {
          delete tiles[key];
          this.burnDown(x, y, burns);
          changed = true;
        }
      }
      if (changed) {
        this.drawMap();
      }
      for (const who of [...this.villagers, ...this.fighters]) {
        if (!who.dead && this.isOnFire(who.tileX, who.tileY)) {
          this.hurt(who, BLAZE.hurtPerSecond * ms / 1000, 'burns');
        }
      }
      this.blazeTick -= ms;
      if (this.blazeTick <= 0 && ms > 0) {
        // (At high speed a frame can be longer than a tick: then a higher chance.)
        const ticks = Math.max(1, Math.round(ms / BLAZE.tick));
        this.blazeTick = BLAZE.tick;
        this.rainOnBlaze(ticks);
        this.spreadBlaze(ticks);
        this.callForDousing();
      }
      if (!this.isBlazing()) {
        this.endBlaze();
      }
    }
    this.drawBlaze();
  },

  // How the weather changes fire on this tile: outdoors less in heavy rain or
  // snow, more in a dry spell ("fire" in EFFECTS); in a room, no change.
  weatherFireFactor(x, y) {
    return this.roomOf(x, y) ? 1 : this.effectFactor('fire');
  },

  // Heavy rain or snow puts out burning tiles outdoors, by chance.
  rainOnBlaze(ticks) {
    for (const key of Object.keys(this.blaze.tiles)) {
      const [x, y] = key.split(',').map(Number);
      if (this.weatherFireFactor(x, y) < 1 && Math.random() < 1 - Math.pow(1 - BLAZE.rainOut, ticks)) {
        delete this.blaze.tiles[key];
      }
    }
  },

  // The fire jumps to burnable tiles next to it, by chance.
  spreadBlaze(ticks) {
    const chance = BLAZE.spreadChance * (this.climate().dry || BLAZE.season)[this.calendar.season];
    for (const key of Object.keys(this.blaze.tiles)) {
      const [x, y] = key.split(',').map(Number);
      for (const t of this.burnableNextTo(x, y)) {
        if (Object.keys(this.blaze.tiles).length >= BLAZE.most) {
          return;
        }
        const each = chance * this.burnsAt(t.x, t.y).kind.catch * this.weatherFireFactor(t.x, t.y);
        if (Math.random() < 1 - Math.pow(1 - each, ticks)) {
          this.ignite(t.x, t.y);
        }
      }
    }
  },

  // A tile has burned down: it's lost, and counted for the banner at the end.
  // (updateBlaze draws the map again.)
  burnDown(x, y, burns) {
    let count = 1;
    if (burns.stack) {
      count = Math.min(burns.stack.amount, this.stock[burns.stack.type]);
      this.addStock(burns.stack.type, -count);
    } else if (burns.field) {
      this.emptyField(burns.field);
    } else {
      this.map[y][x] = 'grass';
      this.clearGatherMark(x, y);
    }
    this.blaze.burned[burns.name] = (this.blaze.burned[burns.name] || 0) + count;
    this.blaze.village = this.blaze.village || burns.village;
  },

  // The last flame is out: a banner with what was lost, or only a note if it
  // was nothing of the village's.
  endBlaze() {
    const burned = Object.entries(this.blaze.burned).map(([name, n]) => n + ' × ' + name).join(', ');
    if (this.blaze.village) {
      this.addVillageMemory('burned');   // (see STABILITY_CAUSES)
      this.showEvent('The fire is out', 'Lost to the flames: ' + burned + '.', false, null, null, this.lineFor('fireEnds'), 'danger');
    } else {
      this.scene.get('UI').showNote('The fire is out' + (burned ? '. Burned: ' + burned : ': nothing was lost'));
    }
    this.blaze.burned = {};
    this.blaze.village = false;
  },

  // Draw the flames, a little different each time so they flicker.
  drawBlaze() {
    if (this.time.now - this.blazeDrawn < BLAZE.flicker) {
      return;
    }
    this.blazeDrawn = this.time.now;
    const g = this.blazeGraphics;
    g.clear();
    for (const key of Object.keys(this.blaze.tiles)) {
      const [x, y] = key.split(',').map(Number);
      const cx = this.tileCenter(x);
      const cy = this.tileCenter(y);
      const wave = () => Math.random() * 4 - 2;
      g.fillStyle(0xea4f36, 0.85).fillCircle(cx - 6 + wave(), cy + 5, 7).fillCircle(cx + 6 + wave(), cy + 5, 7);
      g.fillStyle(0xfb6b1d, 0.95).fillCircle(cx + wave(), cy - 1 + wave(), 9);
      g.fillStyle(0xf9c22b).fillCircle(cx + wave(), cy + 2, 6);
      g.fillStyle(0xfbff86).fillCircle(cx + wave() / 2, cy + 4, 3);
    }
  },

  // ----- PUTTING IT OUT -----

  // Can this villager help put out a fire now? (Those who can work, unless
  // they have an order from the player, are starving or carry a body.
  // Also during a strike.)
  canDouse(v) {
    return this.isBlazing() && this.isAble(v) && !v.carriedBy && !v.hasOrder && !v.buryTarget &&
      !this.isStarving(v) && !this.shouldFlee(v);
  },

  // The burning tiles nobody else is seeing to that someone could stand next
  // to, as 'douse' jobs: [{ type, x, y }].
  freeFires(villager) {
    const claimed = new Set(this.villagers.filter((v) => v !== villager && !v.dead && v.job && v.job.type === 'douse')
      .map((v) => v.job.x + ',' + v.job.y));
    return Object.keys(this.blaze.tiles).filter((key) => !claimed.has(key)).map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { type: 'douse', x: x, y: y };
    }).filter((t) => this.sidesOf(t.x, t.y).some((s) => this.isWalkable(s.x, s.y) && !this.isOnFire(s.x, s.y)));
  },

  // From nextAction (before eating, work and sleep): go and put out the
  // closest fire. Returns true if this villager took one on.
  findDouseWork(villager) {
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    const fires = this.freeFires(villager).filter((t) => distance(t) <= BLAZE.callRange)
      .sort((a, b) => distance(a) - distance(b));
    return this.takeClosestJob(villager, fires.slice(0, BLAZE.tries));
  },

  // Every tick: for each fire nobody is seeing to, the closest villager who
  // can help drops their work or rest (or wakes up) and goes. Those who are
  // walking look for themselves when they get there.
  callForDousing() {
    const called = new Set();
    for (const fire of this.freeFires(null).slice(0, BLAZE.calls)) {
      const distance = (v) => Math.abs(v.tileX - fire.x) + Math.abs(v.tileY - fire.y);
      const helpers = this.villagers.filter((v) => !called.has(v) && (v.workTween || v.waitTimer) && this.canDouse(v) &&
        !(v.job && v.job.type === 'douse') && distance(v) <= BLAZE.callRange).sort((a, b) => distance(a) - distance(b));
      const helper = helpers.slice(0, 2).find((v) => this.shortestPath(v, this.sidesOf(fire.x, fire.y)) !== null);
      if (helper) {
        called.add(helper);
        helper.job = null;
        this.interrupt(helper);
      }
    }
    // Whoever rests or sleeps in the flames gets out of them.
    for (const v of [...this.villagers]) {
      if (!v.dead && !v.carriedBy && v.waitTimer && this.isOnFire(v.tileX, v.tileY)) {
        this.interrupt(v);
      }
    }
  },

  // From nextAction: standing in the flames with nowhere to go, step out of
  // them. Returns true if they do.
  leaveFire(villager) {
    const free = STEPS.map((d) => ({ x: villager.tileX + d.dx, y: villager.tileY + d.dy }))
      .filter((t) => this.canStep(villager.tileX, villager.tileY, t.x, t.y) && !this.occupantOf(t.x, t.y, villager));
    const best = free.find((t) => !this.isOnFire(t.x, t.y)) || free[0];
    if (!best) {
      return false;
    }
    villager.job = null;
    villager.hasOrder = false;
    villager.marker.setVisible(false);
    villager.task = 'Getting out of the fire';
    villager.path = [best];
    this.takeStep(villager);
    return true;
  },

  // The fire on this tile is beaten out (the 'douse' job, see finishJob).
  finishDouse(villager, job) {
    delete this.blaze.tiles[job.x + ',' + job.y];
    this.floatText(villager, 'put out', '#8fd3ff');
    if (!this.isBlazing()) {
      this.endBlaze();
    }
  },

  // ----- WHAT THE PLAYER SEES -----

  // For hover info: a tile on fire, or a hearth or campfire with something
  // burnable right next to it.
  blazeText(x, y) {
    if (this.isOnFire(x, y)) {
      return ' · ON FIRE';
    }
    return this.fireKind(x, y) && this.burnableNextTo(x, y).length > 0 ? ' · fire risk: something that burns is right next to it' : '';
  },

  // ----- DEV TOOLS (see the World tab in dev-panel.js) -----

  // The burnable tile closest to the middle of the screen catches fire.
  devBlazeHere() {
    const view = this.cameras.main.worldView;
    const cx = Math.floor(view.centerX / TILE_SIZE);
    const cy = Math.floor(view.centerY / TILE_SIZE);
    let best = null;
    for (let y = cy - 8; y <= cy + 8; y++) {
      for (let x = cx - 8; x <= cx + 8; x++) {
        const far = Math.abs(x - cx) + Math.abs(y - cy);
        if ((!best || far < best.far) && !this.isOnFire(x, y) && this.burnsAt(x, y)) {
          best = { x: x, y: y, far: far };
        }
      }
    }
    return best && this.startBlaze(best.x, best.y, 'The dev tools have set {thing} on fire!', this.lineFor('fireStarts'))
      ? null : 'Nothing that burns near the screen centre';
  },

  // Every flame goes out.
  devEndBlaze() {
    if (this.isBlazing()) {
      this.blaze.tiles = {};
      this.endBlaze();
    }
  },
});
