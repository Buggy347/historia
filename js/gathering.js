// gathering.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village comes together: on feast days (EVENTS with gather: true), and
//  for funerals (GATHERING in data/feasts.js). They meet at the gathering
//  spot, a zone on open ground, or in a working meeting hall: in winter,
//  heavy rain or heavy snow the hall comes first. (Methods of the colony scene.)
//
//  this.gatherSpot: { "x,y": true }: the zone's tiles (saved).
//  this.gathering: today's gathering, or null (saved):
//    { kind, about, day, from, to, open, came, dead }. kind: a key of
//    GATHERING.kinds. about: what's celebrated, or who is buried. day: its day
//    number; from, to: parts of the day. open: it has begun. came: the ids of
//    those who have been there. dead: a funeral's [{ name, day }].
//  this.awaitingFuneral: [{ name, day }]: villagers buried (on that day)
//    since the last funeral (saved).
//  this.lastFuneral: the day number of the last one, or null (saved).
//  villager.gatherWait: until when (this.time.now) not to look for a place
//    there again: it was full, or they couldn't get there (not saved).

Object.assign(ColonyScene.prototype, {

  // ----- SETTING UP -----
  // In create(), before the map is drawn: from the save, or nothing yet.
  setupGathering(save) {
    this.gatherSpot = {};
    for (const t of (save && save.gatherSpot) || []) {
      this.gatherSpot[t.x + ',' + t.y] = true;
    }
    const buried = (list) => (Array.isArray(list) ? list : []).filter((d) => d && d.name)
      .map((d) => ({ name: d.name, day: d.day }));
    const g = save && save.gathering;
    this.gathering = g && GATHERING.kinds[g.kind]
      ? { kind: g.kind, about: g.about, day: g.day, from: g.from, to: g.to, open: !!g.open,
          came: Array.isArray(g.came) ? g.came.slice() : [], dead: buried(g.dead) }
      : null;
    this.awaitingFuneral = buried(save && save.awaitingFuneral);
    this.lastFuneral = save && typeof save.lastFuneral === 'number' ? save.lastFuneral : null;
  },

  // For makeSaveData: the fields above, as plain data.
  gatheringToSave() {
    return {
      gatherSpot: Object.keys(this.gatherSpot).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y };
      }),
      gathering: this.gathering ? JSON.parse(JSON.stringify(this.gathering)) : null,
      awaitingFuneral: this.awaitingFuneral.map((d) => ({ ...d })),
      lastFuneral: this.lastFuneral,
    };
  },

  // ----- THE GATHERING SPOT -----
  // The Areas and Zones panel's box (see ZONES): open ground that isn't
  // stockpile, field, graveyard or pasture.
  setGatherSpotArea(left, top, right, bottom, add) {
    let changed = false;
    let indoors = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        if (add && !this.gatherSpot[key] && this.isOpenGround(x, y) && !this.isOpenAir(x, y)) {
          indoors = true;
        } else if (add && !this.gatherSpot[key] && this.isOpenGround(x, y) && !this.gatherSpotTaken(x, y)) {
          this.clearWildPlant(x, y);
          this.gatherSpot[key] = true;
          changed = true;
        } else if (!add && this.gatherSpot[key]) {
          delete this.gatherSpot[key];
          changed = true;
        }
      }
    }
    if (changed) {
      this.drawMap();
    }
    return changed || !indoors;   // (false: it was all indoors, see isOpenAir)
  },

  // Is another zone on this tile? (Then it's no part of the spot.)
  gatherSpotTaken(x, y) {
    return this.isInStockpile(x, y) || !!this.fieldAt(x, y) || this.isInGraveyard(x, y) || !!this.pasture[x + ',' + y];
  },

  // From drawMap: tiles that another zone was drawn over drop out, and the
  // panel's line is updated.
  findGatherSpot() {
    for (const key of Object.keys(this.gatherSpot)) {
      const [x, y] = key.split(',').map(Number);
      if (this.gatherSpotTaken(x, y)) {
        delete this.gatherSpot[key];
      }
    }
    const room = this.gatherSpotTiles().length;
    this.registry.set('gatherSpotInfo', room > 0 ? 'room for ' + room : 'none');
  },

  // Its tiles that someone can stand on (a campfire on it can't be): [{ x, y }].
  gatherSpotTiles() {
    return Object.keys(this.gatherSpot).map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { x: x, y: y };
    }).filter((t) => this.isWalkable(t.x, t.y));
  },

  // Draw it on the map (from drawMap), like the graveyard.
  drawGatherSpot(g) {
    const inSpot = (x, y) => this.gatherSpot[x + ',' + y] === true;
    g.fillStyle(GATHERING.color, 0.2);
    g.lineStyle(2, GATHERING.color);
    for (const key of Object.keys(this.gatherSpot)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (!inSpot(x, y - 1)) g.lineBetween(px, py, px + TILE_SIZE, py);   // top
      if (!inSpot(x, y + 1)) g.lineBetween(px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE);   // bottom
      if (!inSpot(x - 1, y)) g.lineBetween(px, py, px, py + TILE_SIZE);   // left
      if (!inSpot(x + 1, y)) g.lineBetween(px + TILE_SIZE, py, px + TILE_SIZE, py + TILE_SIZE);   // right
    }
  },

  // For hover info: " (gathering spot)", or ''.
  gatherSpotText(x, y) {
    return this.gatherSpot[x + ',' + y] ? ' (gathering spot)' : '';
  },

  // Where the village gathers now: { name, tiles: [{ x, y }] }, or null if
  // there's nowhere. The spot, or the biggest working meeting hall; in the
  // cold or heavy rain the hall comes first.
  gatherPlace() {
    const spotTiles = this.gatherSpotTiles();
    const spot = spotTiles.length > 0 ? { name: 'at the gathering spot', tiles: spotTiles } : null;
    const halls = this.facilities('hall')
      .map((h) => ({ name: 'in the ' + this.hallName().toLowerCase(), tiles: h.floor.filter((t) => this.isWalkable(t.x, t.y)) }))
      .filter((h) => h.tiles.length > 0)
      .sort((a, b) => b.tiles.length - a.tiles.length);
    const badWeather = this.isFrostSeason() || this.hasEffect('heavyRain') || this.hasEffect('heavySnow');
    return badWeather ? halls[0] || spot : spot || halls[0] || null;
  },

  // The tile closest to the middle of a place's tiles.
  gatherMiddle(tiles) {
    const mx = tiles.reduce((sum, t) => sum + t.x, 0) / tiles.length;
    const my = tiles.reduce((sum, t) => sum + t.y, 0) / tiles.length;
    const off = (t) => Math.hypot(t.x - mx, t.y - my);
    return tiles.reduce((best, t) => (off(t) < off(best) ? t : best));
  },

  // ----- CALLING A GATHERING -----
  // Today the village gathers: a feast (from showNews) or a funeral (from
  // checkFuneral). now (dev tools): at once, not at midday. Returns the
  // banner's line about it; this.gathering stays null if it can't be.
  callGathering(kind, about, dead, now) {
    this.updateGathering();   // (yesterday's, if the day was skipped, ends first)
    this.dropGathering();
    if (this.gatheringsStopped()) {
      return 'The village is closed, so nobody gathers.';
    }
    const place = this.gatherPlace();
    if (!place) {
      return 'There is nowhere to gather. Draw a Gathering Spot in the Areas and Zones panel (Z), and those who come ' +
        'will be happier still.';
    }
    const times = GATHERING.kinds[kind];
    const from = now ? this.dayPart() : Math.max(times.from, this.dayPart());
    if (times.to - from < GATHERING.least) {
      return 'It is too late in the day to gather.';
    }
    this.gathering = { kind: kind, about: about, day: this.todayNumber(), from: from, to: times.to,
      open: false, came: [], dead: dead || [] };
    this.showEffects();   // its line, top-left
    return 'From midday to dusk the village gathers ' + place.name + '. The more who come, the happier they will be.';
  },

  // At the end of the day's events (see checkEvents): a funeral today for
  // those buried since the last one? Not on a feast day, and not too often.
  // now (dev tools): at once. Returns true if there will be one.
  checkFuneral(now) {
    this.updateGathering();   // (yesterday's, if the day was skipped, ends first)
    const today = this.todayNumber();
    this.awaitingFuneral = this.awaitingFuneral.filter((d) => today - d.day <= GATHERING.forgetAfter);
    const busy = this.gathering && this.gathering.day === today;
    const tooSoon = !now && this.lastFuneral !== null && today - this.lastFuneral < GATHERING.funeralEvery;
    if (this.gameOver || busy || tooSoon || this.awaitingFuneral.length === 0) {
      return false;
    }
    const names = this.awaitingFuneral.map((d) => d.name);
    this.callGathering('funeral', names.length <= 2 ? this.namesText(names) : names[0] + ' and ' + (names.length - 1) + ' others',
      this.awaitingFuneral, now);
    if (!this.gathering) {
      return false;   // nowhere to hold it, or the village is closed: maybe tomorrow
    }
    this.awaitingFuneral = [];
    return true;
  },

  // A villager was buried (from buryBody): they get a funeral.
  noteBuried(name) {
    this.awaitingFuneral.push({ name: name, day: this.todayNumber() });
  },

  // "Easter", "Funeral of Jehan Martin".
  gatheringName(g) {
    return g.kind === 'funeral' ? 'Funeral of ' + g.about : g.about[0].toUpperCase() + g.about.slice(1);
  },

  // The line top-left (see showEffects): [] or one line.
  gatheringLines() {
    const g = this.gathering;
    return !g ? [] : [this.gatheringName(g) + (g.open ? ': ' + g.came.length + ' gathered' : ': gathering at midday')];
  },

  // ----- WHILE IT GOES ON -----
  // Every frame (from update): it begins, ends, or is broken up by raiders.
  updateGathering() {
    const g = this.gathering;
    if (!g) {
      return;
    }
    const part = this.dayPart();
    if (this.gameOver || g.day !== this.todayNumber() || part >= g.to) {
      if (g.open && !this.gameOver) {
        this.finishGathering();
      } else {
        this.dropGathering();
      }
      return;
    }
    if (part < g.from) {
      return;
    }
    if (this.hostilesHere()) {
      this.alert(this.gatheringName(g) + ': the raiders put an end to it', null, ALERTS.warning);
      this.dropGathering();
      return;
    }
    if (!g.open) {
      const place = this.gatherPlace();
      if (!place) {
        this.alert(this.gatheringName(g) + ': there is nowhere left to gather', null, ALERTS.warning);
        this.dropGathering();
        return;
      }
      g.open = true;
      const middle = this.gatherMiddle(place.tiles);
      this.alert(this.gatheringName(g) + ': the village gathers ' + place.name, { tileX: middle.x, tileY: middle.y }, COLORS.good);
      this.showEffects();
    }
  },

  // It's over, or doesn't happen: those on their way stop, and it's gone. The
  // dead of a funeral that wasn't held wait for the next one (held = false).
  dropGathering(held) {
    const g = this.gathering;
    if (!g) {
      return;
    }
    this.gathering = null;
    if (!held) {
      this.awaitingFuneral = g.dead.concat(this.awaitingFuneral);
    }
    for (const v of this.villagers) {
      if (v.task === GATHERING.kinds[g.kind].going && !v.hasOrder && !v.job) {
        v.path = [];   // (they decide again after this step)
        v.marker.setVisible(false);
      }
    }
    this.showEffects();
  },

  // Dusk (or a funeral's end): what it did for those who came. A feast: extra
  // mood, more the bigger the share of the village that was there. A funeral:
  // the rest of their mourning is shorter, and a small comfort.
  finishGathering() {
    const g = this.gathering;
    this.dropGathering(true);
    const guests = this.villagers.filter((v) => g.came.includes(v.id));
    const all = this.ownVillagers().length;
    const came = guests.filter((v) => !this.isOutsider(v)).length;
    const name = this.gatheringName(g);
    if (g.kind === 'funeral') {
      this.lastFuneral = g.day;
      const dead = g.dead.map((d) => d.name);
      for (const v of guests) {
        for (const m of v.memories) {
          if ((m.key === 'mourning' || m.key === 'lostPartner') && dead.includes(m.about)) {
            m.timeLeft *= GATHERING.mourningLeft;
          }
        }
        this.addMemory(v, 'saidGoodbye', g.about);
      }
      if (came > 0) {
        this.addChronicle(name, came + ' of ' + all + ' villagers came to say goodbye.', 'burial',
          this.lineFor('funeral', { names: g.about }));
      }
      this.alert(name + ': ' + came + ' of ' + all + ' came to say goodbye', null, COLORS.good);
      return;
    }
    const [least, most] = GATHERING.mood;
    // (The Feast Days policy: one more meal for each, if there's enough to
    // spare, and the feast cheers them more.)
    const more = this.villageFactor('feast');
    const wanted = guests.length * this.mealSize();
    const served = more > 1 && guests.length > 0 && this.spareFood() >= wanted;
    if (served) {
      guests.forEach(() => this.takeMeal());
    }
    const value = Math.round((least + (most - least) * Math.min(1, came / Math.max(1, all))) * (served ? more : 1));
    for (const v of guests) {
      this.addMemory(v, 'feastTogether', g.about, value);
    }
    const food = served ? ', ' + wanted + ' food shared' : more > 1 && came > 0 ? ', but there was no food to spare for a feast' : '';
    this.alert(name + ': ' + came + ' of ' + all + ' came' + (came > 0 ? ' (+' + value + ' mood' + food + ')' : ''), null, came > 0 ? COLORS.good : ALERTS.warning);
  },

  // ----- THE VILLAGERS -----
  // Should this villager be at the gathering? Not the sick, the drafted, the
  // stopped, or anyone on an order. (Food, warmth, sleep, fires, the wounded
  // and what they had in hand come first: see the order in nextAction. Of new
  // work they only take on what's marked duringStrike in WORK, see findWork.)
  wantsGathering(v) {
    return !!this.gathering && this.gathering.open && !v.drafted && !v.held && !v.hasOrder && !v.moodBreak &&
      !v.guestLeaving && !this.isSick(v) && !(v.gatherWait > this.time.now);
  },

  // Is this villager standing at the gathering? (Asked to step aside, they
  // stay on its tiles, see movement.js.)
  isGathered(v) {
    return !!this.gathering && v.task === GATHERING.kinds[this.gathering.kind].here;
  },
  isGatherTile(x, y) {
    const place = this.gatherPlace();
    return !!place && place.tiles.some((t) => t.x === x && t.y === y);
  },

  // A tile for this villager: free, nobody on their way to it, close to the
  // middle, and one they can get to. Every other tile first (like a
  // chessboard), so people can still get past each other. null: none.
  gatherTile(villager, tiles) {
    const taken = new Set();
    const going = GATHERING.kinds[this.gathering.kind].going;
    for (const who of [...this.villagers, ...this.fighters]) {
      if (who !== villager && !who.dead) {
        taken.add(who.tileX + ',' + who.tileY);
        if (who.task === going && who.path.length > 0) {
          const goal = who.path[who.path.length - 1];
          taken.add(goal.x + ',' + goal.y);
        }
      }
    }
    const middle = this.gatherMiddle(tiles);
    const order = (t) => (Math.abs(t.x - middle.x + t.y - middle.y) % 2) * 1000 + Math.hypot(t.x - middle.x, t.y - middle.y);
    return tiles.filter((t) => !taken.has(t.x + ',' + t.y)).sort((a, b) => order(a) - order(b))
      .find((t) => this.canReach(villager.tileX, villager.tileY, [t])) || null;
  },

  // From nextAction, before new work: go to the gathering, or stay there and
  // decide again every moment until it's over. Returns false if they don't go.
  goToGathering(villager) {
    if (!this.wantsGathering(villager)) {
      return false;
    }
    const g = this.gathering;
    const words = GATHERING.kinds[g.kind];
    const place = this.gatherPlace();
    if (place && place.tiles.some((t) => t.x === villager.tileX && t.y === villager.tileY)) {
      const middle = this.gatherMiddle(place.tiles);
      this.faceToward(villager, middle.x, middle.y);
      villager.marker.setVisible(false);
      villager.idle = false;
      villager.waitWhy = '';
      villager.task = words.here;
      if (!g.came.includes(villager.id)) {
        g.came.push(villager.id);
        this.showEffects();   // (the line top-left counts them)
      }
      villager.waitTimer = this.time.delayedCall(GATHERING.wait, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
      return true;
    }
    const spot = place && this.gatherTile(villager, place.tiles);
    const path = spot ? this.shortestPath(villager, [spot]) : null;
    if (!path || path.length === 0) {
      villager.gatherWait = this.time.now + GATHERING.lookAgain;   // full, or no way there: back to work for now
      return false;
    }
    villager.path = path;
    villager.idle = false;
    villager.waitWhy = '';
    villager.task = words.going;
    villager.marker.setPosition(this.tileCenter(spot.x), this.tileCenter(spot.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },
});
