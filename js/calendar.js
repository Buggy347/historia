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

    // The first day of summer: time to find out how this year's harvest is.
    if (c.day === 1 && SEASONS[c.season] === 'Summer') {
      this.rollHarvest();
    }

    // The first day of spring, summer and autumn (nobody travels in winter):
    // maybe a newcomer asks to join (see checkNewcomer).
    if (c.day === 1 && SEASONS[c.season] !== 'Winter') {
      this.checkNewcomer();
    }
  },

  // ----- EVENTS -----
  // The harvest event: roll a good, normal or bad year, using the chances
  // of the place the village is in, and tell the player.
  rollHarvest() {
    const h = this.place.harvest;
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
    const h = this.place.harvest;
    this.harvest = kind;
    this.registry.set('harvest', this.harvest);   // the UI shows it

    const titles = { good: 'A good harvest!', normal: 'An ordinary harvest', bad: 'A bad harvest!' };
    const count = this.berriesPerBush();
    const berries = count + (count === 1 ? ' berry' : ' berries') + ' per bush this year.';
    this.showEvent(titles[this.harvest], h[this.harvest] + '\n\n' + berries);
  },

  // How many berries one bush gives right now, depending on the harvest.
  berriesPerBush() {
    if (this.harvest === 'good') {
      return GOOD_HARVEST_BERRIES;
    } else if (this.harvest === 'bad') {
      return this.place.harvest.badBerries;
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
