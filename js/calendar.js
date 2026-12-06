// calendar.js - part of Historia (see DESIGN.md for how the files fit together).
//  Time: days, seasons, winter, the harvest event and event banners.
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- CALENDAR -----
  // Move the calendar on by one day. After the last day of a season comes
  // day 1 of the next season, and after winter comes spring of a new year.
  nextDay() {
    const c = this.calendar;
    c.day += 1;
    if (c.day > DAYS_PER_SEASON) {
      c.day = 1;
      c.season += 1;
      if (c.season >= SEASONS.length) {
        c.season = 0;                // back to spring...
        c.year = nextYear(c.year);   // ...of the next year
      }
    }
    this.registry.set('date', this.dateText());   // the UI shows it

    // Crops in the fields grow (or die when winter comes), see farming.js,
    // and food in the stockpile spoils (see spoilFood in map.js).
    this.growCrops();
    this.spoilFood();

    // The old may die of old age; two villagers may become a couple (see family.js).
    if (!this.gameOver) {
      this.checkAges();
    }
    if (!this.gameOver) {
      this.checkCouples();
    }
    if (!this.gameOver) {
      this.checkBirths();   // children on the way, and being born
    }

    // A new day: whatever events fit today happen (see EVENTS).
    this.checkEvents();
  },

  // ----- EVENTS -----
  // Go through the EVENTS table, and start every event that can happen today.
  checkEvents() {
    for (const key of Object.keys(EVENTS)) {
      if (this.gameOver) {
        return;
      }
      if (this.eventCanHappen(key)) {
        if (EVENTS[key].once) {
          this.eventsDone.push(key);   // never again (saved)
        }
        this[EVENTS[key].run](key);
      }
    }
  },

  // Does today fit everything the event asks for (see EVENTS)? The chance
  // is rolled last, so it's only rolled on days that fit.
  eventCanHappen(key) {
    const e = EVENTS[key];
    const c = this.calendar;
    const season = SEASONS[c.season];
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    if (e.places && !e.places.includes(this.registry.get('place'))) return false;
    if (e.fromYear !== undefined && c.year < e.fromYear) return false;
    if (e.toYear !== undefined && c.year > e.toYear) return false;
    if (e.seasons && !e.seasons.includes(season)) return false;
    if (e.day !== undefined && c.day !== e.day) return false;
    if (e.date && (c.year !== e.date.year || season !== e.date.season || c.day !== e.date.day)) return false;
    if (e.notFirstYear && c.year === era.startYear) return false;
    if (e.once && this.eventsDone.includes(key)) return false;
    if (e.chancePerDay !== undefined) {
      const place = this.eventPlace(key);
      const times = place && place.chance !== undefined ? place.chance : 1;
      if (Math.random() >= e.chancePerDay * times) return false;
    }
    return true;
  },

  // The event's own numbers and texts for the village's place (its byPlace
  // entry in EVENTS), or null if it has none for this place.
  eventPlace(key) {
    const byPlace = EVENTS[key].byPlace;
    return (byPlace && byPlace[this.registry.get('place')]) || null;
  },

  // ----- RAIDS -----
  // The raid event fits today (see EVENTS.raid: its chance, no winter, not
  // in the first year). It starts unless a raid is still going on.
  checkRaid() {
    if (!this.gameOver && !this.raid) {
      this.startRaid();
    }
  },

  // How many raiders come: a few, plus more for a richer stockpile (one more
  // per RAID.wealthPerRaider things stored), times the place's and era's size.
  raidSize() {
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    const wealth = ITEM_ORDER.reduce((sum, item) => sum + this.stock[item], 0);
    const size = (RAID.baseSize + Math.floor(wealth / RAID.wealthPerRaider)) *
      (this.eventPlace('raid') || { size: 1 }).size * (era.raidSize || 1);
    return Phaser.Math.Clamp(Math.round(size), 1, RAID.maxSize);
  },

  // A raid: a group of raiders appears at one edge, heading for the stockpile
  // (see raidStep in combat.js), and a banner warns the player.
  startRaid() {
    const count = this.spawnFighters('raiders', this.raidSize(), 'raid');
    if (count === 0) {
      return;   // no edge with a way in: no raid
    }
    // How it goes, for the banner at the end (see checkRaidOver).
    this.raid = { killed: 0, escaped: 0, stolen: {} };
    this.showEvent('Raiders!',
      (this.eventPlace('raid') || { who: 'Raiders' }).who + ' are coming: ' + count + ' raider' + (count === 1 ? '' : 's') +
      ', after your stockpile.\n\nDraft your villagers (R) to fight them off, or let them take ' +
      'what they can carry. Villagers who aren\'t drafted will run.');
  },

  // ----- THE HARVEST -----
  // The harvest event: roll a good, normal or bad year, using the chances
  // of the place the village is in (EVENTS.harvest), and tell the player.
  rollHarvest() {
    const h = this.eventPlace('harvest');
    const roll = Math.random();
    if (roll < h.goodChance) {
      this.setHarvest('good');
    } else if (roll < h.goodChance + h.badChance) {
      this.setHarvest('bad');
    } else {
      this.setHarvest('normal');
    }
  },

  // Make this year's harvest 'good', 'normal' or 'bad', and announce it.
  // (rollHarvest picks one at random; the dev tools can pick one directly.)
  setHarvest(kind) {
    const h = this.eventPlace('harvest');
    this.harvest = kind;
    this.registry.set('harvest', this.harvest);   // the UI shows it

    const titles = { good: 'A good harvest!', normal: 'An ordinary harvest', bad: 'A bad harvest!' };
    const count = this.berriesPerBush();
    const berries = count + (count === 1 ? ' berry' : ' berries') + ' per bush this year.';
    // Field crops too (see CROPS): "Per field tile: barley 5, oats 6, ..."
    const crops = 'Per field tile: ' + Object.keys(CROPS).map((crop) =>
      CROPS[crop].name.toLowerCase() + ' ' + this.cropYield(crop)).join(', ') + '.';
    this.showEvent(titles[this.harvest], h[this.harvest] + '\n\n' + berries + '\n' + crops);
  },

  // How many berries one bush gives right now, depending on the harvest.
  berriesPerBush() {
    if (this.harvest === 'good') {
      return GOOD_HARVEST_BERRIES;
    } else if (this.harvest === 'bad') {
      return this.eventPlace('harvest').badBerries;
    }
    return BERRIES_PER_BUSH;
  },

  // Announce an event: pause the game and show a banner with the news.
  // The game carries on when the player clicks OK (or presses Space, or
  // picks a speed).
  // If "final" is true (everyone has died), there's no OK button: the game
  // stays paused for good.
  // "choices" (optional): buttons to pick from instead of OK, like
  // [{ label: 'Welcome', action: () => ... }, { label: 'Turn away', action: () => ... }].
  showEvent(title, text, final, choices) {
    this.setSpeed(0);
    this.scene.get('UI').showBanner(title, text, final, choices);
  },

  // Is it winter right now? (Then berries don't grow back.)
  isWinter() {
    return SEASONS[this.calendar.season] === 'Winter';
  },

  // The date as text, for example "Spring, Day 3, 1200 AD".
  dateText() {
    const c = this.calendar;
    return SEASONS[c.season] + ', Day ' + c.day + ', ' + formatYear(c.year);
  },
});
