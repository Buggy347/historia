// raids.js - part of Historia (see DESIGN.md for how the files fit together).
//  Raids (EVENTS.raid, RAID in settings.js): how many raiders come (more to a
//  rich village), seeing them from a watchtower, keeping watch, and the
//  raiders arriving. How they fight and steal is in combat.js.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // ----- RAIDS -----
  // A raid event fits today (see EVENTS.raid: its chance, no winter, not
  // in the first year). It starts unless a raid is still going on. Its own
  // entry says how many (size), who, the banner, and how many villagers they
  // may carry off (captives), so another raid event (Vikings...) can have its own.
  // Returns whether one started (or was seen coming).
  checkRaid(key) {
    const e = EVENTS[key];
    if (this.gameOver || this.raidOn()) {
      return false;
    }
    // (The storyteller makes it smaller or bigger, see STORYTELLERS.)
    this.startRaid({ size: (e.size || 1) * this.eventSeverity(key) * this.storyteller().raidSize,
      who: e.who, title: e.title, text: e.text, chronicle: e.chronicle,
      captives: e.captives });
    return this.raidOn();
  },

  // What raiders hear the village has: { stock: how many things are in the
  // stockpile, buildings: the wood and stone its buildings cost } (furniture
  // and workshops, see RAID.wealthGroups).
  villageWealth() {
    const stock = ITEM_ORDER.reduce((sum, item) => sum + this.stock[item], 0);
    let buildings = 0;
    for (const kind of BUILDABLE) {
      const build = TILES[kind].build;
      if (RAID.wealthGroups.includes(build.group)) {
        buildings += ((this.tilesByKind && this.tilesByKind[kind]) || []).length * BUILD_PLANS[build.plan].cost;
      }
    }
    return { stock: stock, buildings: buildings };
  },

  // How many raiders come: a few, plus more for a richer village (its
  // stockpile and buildings, see villageWealth and RAID), times this year's
  // era's size (and "times", for a bigger raid, like angry soldiers). poor
  // (optional): true = how many would come if the village had nothing.
  raidSize(times, poor) {
    const era = this.eraNow();
    const wealth = poor ? { stock: 0, buildings: 0 } : this.villageWealth();
    const more = Math.floor(wealth.stock / RAID.wealthPerRaider + wealth.buildings / RAID.buildingsPerRaider);
    const size = (RAID.baseSize + more) *
      (era.raidSize || 1) * (times || 1) * this.villageFactor('raidSize');   // (Watchmen: smaller)
    const most = Math.max(RAID.maxSize, Math.floor(this.headcount() * RAID.maxPerVillager));
    return Phaser.Math.Clamp(Math.round(size), 1, most);
  },

  // Is there a raid now: going on, or seen coming (one at a time)?
  raidOn() {
    return !!(this.raid || this.raidComing);
  },

  // Every watchtower on the map: [{ x, y }, ...].
  watchtowers() {
    return WATCH_TILES.flatMap((kind) => (this.tilesByKind && this.tilesByKind[kind]) || []);
  },

  // Work (see WORK): keep watch by a watchtower, one guard at a time (the
  // 'watch' job). Returns true if they took it on.
  findWatchWork(villager) {
    if (this.villagers.some((v) => v !== villager && !v.dead && v.job && v.job.type === 'watch')) {
      return false;
    }
    return this.takeClosestJob(villager, this.watchtowers().map((t) => ({ type: 'watch', x: t.x, y: t.y })));
  },

  // Does this villager keep the night watch? One main-job Guard who is able
  // to, while there's a watchtower (the first in the list). They're awake at
  // night and sleep in the morning (see wantsSleep in sleep.js); at night they
  // only watch, and do what can't wait (see findWork in jobs.js).
  isNightGuard(v) {
    return v.trade === 'guard' && this.tradeUnlocked('guard') && this.watchtowers().length > 0 &&
      this.villagers.find((o) => o.trade === 'guard' && this.isAble(o)) === v;
  },

  // A turn of watching is over: remember when (in days, like 1234.5).
  finishWatch() {
    this.lastWatch = this.todayNumber() + this.calendar.timeToday / DAY_LENGTH;
  },

  // Has anyone kept watch in the last day? (A guard sleeps and eats too.)
  isWatchKept() {
    const now = this.todayNumber() + this.calendar.timeToday / DAY_LENGTH;
    return this.lastWatch !== null && now >= this.lastWatch && now - this.lastWatch < 1;
  },

  // For the hover text of a watchtower: how far ahead raids are seen now.
  watchText(x, y) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.watch) {
      return '';
    }
    return ' · ' + this.watchHours() + ' hours ahead, ' + (this.isWatchKept() ? 'a guard keeps watch' : 'no guard');
  },

  // How many hours ahead a raid is seen: from the watchtowers built (see
  // WATCH; more with a guard keeping watch, and with the Watchmen policy, the
  // 'watch' factor). 0 without a tower.
  watchHours() {
    const towers = this.watchtowers().length;
    if (towers === 0) {
      return 0;
    }
    const hours = WATCH.hours + WATCH.moreHours * (Math.min(towers, WATCH.upTo) - 1);
    return Math.round(hours * (this.isWatchKept() ? WATCH.guard : 1) * this.villageFactor('watch'));
  },

  // A raid: a group of raiders appears at one edge, heading for the stockpile
  // (see raidStep in combat.js), and a banner warns the player. With a
  // watchtower the banner comes first, and the raiders some hours later
  // (raidComing, see updateRaidComing).
  // "options" (optional, from the event, see checkRaid and refuseRaid in demandDues):
  //   who: who they are, for the banner; size: times the number of raiders;
  //   title, text: the banner (else EVENTS.raid's), with {who}, {count}, {raiders};
  //   chronicle: the chronicle's words (else EVENTS.raid's), with {who};
  //   captives: raiders may grab up to this many villagers and carry them
  //   off for good if they get away (see CAPTIVES in combat.js).
  startRaid(options) {
    const o = options || {};
    const edge = this.edgeStart();
    if (!edge) {
      return;   // no edge with a way in: no raid
    }
    // Who: the event's, else an effect's (like the Great Companies), else the era's.
    const effect = this.effects.find((e) => EFFECTS[e.key].raiders);
    const who = o.who || (effect && EFFECTS[effect.key].raiders) || this.eraNow().raiders || 'Raiders';
    let count = this.raidSize(o.size);
    const ifPoor = this.raidSize(o.size, true);
    let warning = '';
    const hours = this.watchHours();
    if (hours > 0) {
      const { x, y } = edge.start;
      this.raidComing = { who: who, count: count, captives: o.captives || 0, x: x, y: y, timeLeft: hours * DAY_LENGTH / 24,
        event: this.eventKey || null };   // (event: the EVENTS key it was counted under, see uncountEvent)
      this.showEffects();   // the hours left, top-left
      this.alert('Raiders seen from the watchtower', { tileX: x, tileY: y });
      warning = '\n\nSeen from the watchtower: they come from the ' + this.edgeSide(x, y) + ' and will be here in about ' + hours + ' hours.';
    } else {
      count = this.landRaid(count, o.captives, edge);
      if (count === 0) {
        return;
      }
    }
    if (count > ifPoor) {
      warning = '\n\nYour village\'s wealth (its stores and buildings) drew more of them: ' + (count - ifPoor) + ' more than would come to a poor village.' + warning;
    }
    this.hint('raid');
    const values = { who: who, count: count, raiders: count === 1 ? 'raider' : 'raiders' };
    this.showEvent(fillIn(o.title || EVENTS.raid.title, values), fillIn(o.text || EVENTS.raid.text, values) + warning, false, null, null,
      this.voiced(o.chronicle || EVENTS.raid.chronicle, values), 'danger');
  },

  // The raiders are here: they appear at the edge spot ("edge", from
  // edgeStart). Returns how many.
  landRaid(count, captives, edge) {
    const here = this.spawnFighters('raiders', count, 'raid', edge);
    if (here > 0) {
      this.alert('Raiders spotted', this.fighters[this.fighters.length - here]);
      // How it goes, for the banner at the end (see checkRaidOver).
      this.raid = { killed: 0, fallen: 0, escaped: 0, stolen: {}, captives: captives || 0, taken: [], lost: [],
        hurt: [], dead: [] };   // (fallen: raiders beaten but alive; hurt: the ids of villagers hit; dead: the names of those killed)
      this.addVillageMemory('raided');   // it weighs on the village for a while (see politics.js)
    }
    return here;
  },

  // Every frame: a raid seen from a watchtower comes closer (the hours left
  // show top-left), and then it's here: where it was seen, or if that spot is
  // built over or cut off, from another edge.
  updateRaidComing(delta) {
    const r = this.raidComing;
    if (!r || this.gameOver) {
      return;
    }
    const hoursBefore = this.raidHoursLeft();
    r.timeLeft -= delta * this.speed;
    if (r.timeLeft > 0) {
      if (this.raidHoursLeft() !== hoursBefore) {
        this.showEffects();
      }
      return;
    }
    this.raidComing = null;
    this.showEffects();
    const open = this.isWalkable(r.x, r.y);
    const reaches = open && this.shortestPath({ tileX: r.x, tileY: r.y }, this.stockpileTiles()) !== null;
    // (No way in at all: they come to the spot anyway, and break their way in.)
    const edge = (reaches ? null : this.edgeStart()) || (open ? { start: { x: r.x, y: r.y } } : null);
    if (!edge || this.landRaid(r.count, r.captives, edge) === 0) {
      this.scene.get('UI').showNote(r.who + ' found no way in, and turned back');
      this.addChronicle(r.who + ' turned back', 'They found no way in.', 'event', this.lineFor('raidTurnedBack', { who: r.who }));
      this.uncountEvent(r.event);   // (no quiet spell after a raid that never came)
    }
  },

  // Whole hours until the raid seen coming is here (at least 1).
  raidHoursLeft() {
    return Math.max(1, Math.ceil(this.raidComing.timeLeft / DAY_LENGTH * 24));
  },

  // The side of the map an edge tile is on: 'north', 'south', 'west', 'east'.
  edgeSide(x, y) {
    return y === 0 ? 'north' : y === MAP_HEIGHT - 1 ? 'south' : x === 0 ? 'west' : 'east';
  },

  // The top-left line of a raid seen coming, or none.
  raidComingLines() {
    const r = this.raidComing;
    if (!r) {
      return [];
    }
    const hours = this.raidHoursLeft();
    return [r.who + ' from the ' + this.edgeSide(r.x, r.y) + ' (' + hours + (hours === 1 ? ' hour)' : ' hours)')];
  },
});
