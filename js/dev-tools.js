// dev-tools.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dev tools (press `): shortcuts for testing. Methods of the colony
//  scene and the dev panel of the UI scene. All dev-only code lives here.

// A year plus (or minus) some years, skipping year 0 (1 BC is followed by 1 AD).
function devAddYears(year, years) {
  let result = year + years;
  if (year > 0 && result <= 0) result -= 1;
  if (year < 0 && result >= 0) result += 1;
  return result;
}

Object.assign(ColonyScene.prototype, {

  // ----- DEV TOOLS: TIME -----

  // Jump to the start of the next day (that day's events happen).
  devNextDay() {
    this.calendar.timeToday = 0;
    this.nextDay();
  },

  // Jump straight to a date. The days in between are skipped quietly (no
  // events); only the day you land on runs its events, like a normal new day.
  // season is a number: 0 = Spring ... 3 = Winter.
  devGoToDate(year, season, day) {
    const c = this.calendar;
    c.year = year;
    c.season = season;
    c.day = day;
    c.timeToday = 0;
    this.registry.set('date', this.dateText());
    this.endEffects();   // effects whose time is up by then end
    this.checkEvents();
  },

  // End every effect now (see EFFECTS).
  devEndEffects() {
    this.effects = [];
    this.showEffects();
  },

  // Day 1 of the next season (quietly).
  devNextSeason() {
    const c = this.calendar;
    const season = (c.season + 1) % SEASONS.length;
    this.devGoToDate(season === 0 ? nextYear(c.year) : c.year, season, 1);
  },

  // The same season and day, some years later (quietly).
  devAddYears(years) {
    const c = this.calendar;
    this.devGoToDate(devAddYears(c.year, years), c.season, c.day);
  },

  // ----- DEV TOOLS: EVENTS -----

  // Start an event right now, whatever its conditions (date, season, chance).
  // Its own method may still check things (the newcomer needs spare food).
  devRunEvent(key) {
    // A once-only event counts as done, so events "after" it can follow.
    if (EVENTS[key].once && !this.eventsDone.includes(key)) {
      this.eventsDone.push(key);
    }
    this[EVENTS[key].run](key);
  },

  // Forget which once-only events have happened, so they can happen again.
  devResetEvents() {
    this.eventsDone = [];
  },

  // ----- DEV TOOLS: VILLAGERS -----

  // The selected villagers, or everyone if nobody is selected.
  devTargets() {
    return [...(this.selection.length > 0 ? this.selection : this.villagers)];
  },

  // Set the food bar: 100 = full, 25 = hungry, 0 = starving.
  devSetHunger(level) {
    for (const villager of this.devTargets()) {
      villager.food = level;
    }
  },

  // Set a need ('rest', 'warmth') from 0 to 100.
  devSetNeed(need, level) {
    for (const villager of this.devTargets()) {
      villager[need] = level;
    }
  },

  // Set health. 0 kills them, through the normal hurt(), so the banner shows.
  devSetHealth(level) {
    for (const villager of this.devTargets()) {
      if (level <= 0) {
        this.hurt(villager, villager.health, 'mysterious causes (dev tools)');
      } else {
        villager.health = level;
      }
    }
  },

  // The selected villagers (or a random one) catch the plague.
  // Returns a note for the player, or nothing.
  devPlague() {
    const targets = this.selection.length > 0 ? this.selection
      : [Phaser.Utils.Array.GetRandom(this.villagers)];
    const caught = targets.filter((v) => v && this.makeSick(v, 'plague')).length;
    return caught === 0 ? 'Already sick or immune' : null;
  },

  // Make everyone well again (no immunity).
  devCureAll() {
    for (const v of this.villagers) {
      if (this.isSick(v)) {
        v.sickness = null;
        this.interrupt(v);
      }
    }
  },

  // A traveler asks to join right away (food doesn't matter here).
  devNewcomer() {
    if (this.villagers.length >= MAX_VILLAGERS) {
      return 'The village is full (' + MAX_VILLAGERS + ' villagers)';
    }
    this.offerNewcomer();
    return null;
  },

  // ----- DEV TOOLS: STOCKPILE -----

  // Add (or, with a negative amount, take away) stock of an item (a key of ITEMS).
  devAddStock(type, amount) {
    this.addStock(type, amount);
  },

  // Take everything out of the stockpile.
  devEmptyStock() {
    for (const item of ITEM_ORDER) {
      this.setStock(item, 0);
    }
  },

  // ----- DEV TOOLS: NATURE -----

  // Every picked bush gets its berries back right now (and nobody is
  // waiting to regrow any more).
  devRegrowAll() {
    this.regrowing = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.map[y][x] === 'emptyBush') {
          this.map[y][x] = 'bush';
        }
      }
    }
    this.drawMap();
  },

  // Every sapling grows into its plant right now.
  devGrowAll() {
    for (const g of this.growing) {
      const info = PLANTS[g.plant];
      if (info && this.isTile(g.x, g.y, info.sapling)) {
        this.map[g.y][g.x] = info.becomes;
      }
    }
    this.growing = [];
    this.drawMap();
  },

  // Every sown crop in the fields is ripe right now (see farming.js).
  devRipenCrops() {
    for (const field of Object.values(this.fields)) {
      if (field.sown) {
        field.growth = CROPS[field.crop].growDays;
      }
    }
    this.drawMap();
  },

  // Every field's soil is this rich right now (0 to 100, see ROTATION).
  devSetSoil(soil) {
    for (const field of Object.values(this.fields)) {
      field.soil = soil;
    }
    this.drawMap();
  },

  // ----- DEV TOOLS: RESEARCH -----

  // Points for the current project (all it still needs, with "finish").
  // Returns a note for the player, or nothing.
  devAddResearch(points, finish) {
    const key = this.researchCurrent;
    if (!key) {
      return 'Pick something to research first (T)';
    }
    this.addResearch(finish ? TECHS[key].cost - this.researchDone(key) : points);
    return null;
  },

  // Set what the village knows (a list of keys of TECHS), with no project
  // and no progress.
  devSetKnown(keys) {
    this.known = keys;
    this.researchCurrent = null;
    this.researchProgress = {};
    this.researchChanged();
  },

  // ----- DEV TOOLS: RAIDS AND FIGHTERS -----

  // A raid right now (the real event: banner, raiders after the stockpile).
  devRaid() {
    if (this.raid) {
      return 'A raid is already going on';
    }
    this.startRaid();
    return null;
  },

  // A few raiders at the edge (no banner).
  devSpawnRaiders() {
    if (this.spawnFighters('raiders', DEV_RAIDER_GROUP) === 0) {
      return 'No edge with a way to the stockpile';
    }
    return null;
  },

  // Hurt every fighter, through the normal hurt(), so the third click kills them.
  devHurtFighters() {
    for (const f of [...this.fighters]) {
      this.hurt(f, 40, 'dev tools');
    }
  },

  // Remove every fighter at once, without notes.
  devRemoveAllFighters() {
    for (const fighter of this.fighters) {
      fighter.dead = true;
      this.removeFighterShapes(fighter);
    }
    this.fighters = [];
    this.raid = null;
  },
});

Object.assign(UIScene.prototype, {

  // ----- DEV TOOLS PANEL (left side, opened with the ` key) ------------
  // Buttons that cheat, to make testing quicker. Hidden until you press `
  // (the key under Esc), so normal play looks the same.
  // The panel has tabs. Each tab is a list of rows (plain data, see
  // devTabs); each row is one of:
  //   { label, buttons: [[text, action], ...] }  a label and buttons
  //   { label, text }                             a label and some text
  //   { heading }                                 a small title
  //   { note }                                    a grey hint
  //   { column: true }                            the rest goes in the right column
  // A label or text can be a function: then it's updated while the panel is open.
  makeDevPanel() {
    const x = 8;
    const y = 88;                 // just under the date and harvest (it covers the research line)
    // As wide as fits left of the villager list, so each tab has two columns.
    const width = VIEW_WIDTH - 200 - 8 - x - 8;
    const height = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - y - 6;
    this.devWidth = width;
    this.devHeight = height;

    // The date picked in "Go to a date" (set to today when the panel opens).
    this.devTarget = { year: 0, season: 0, day: 1 };
    // Texts that change, with the function that gives their text.
    this.devLive = [];

    this.devPanel = this.add.container(x, y);
    const background = this.add.rectangle(0, 0, width, height, 0x000000, 0.8)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xe67e22)   // orange edge: "this is a dev thing"
      .setInteractive();             // clicks on it don't fall through to the map
    const title = this.add.text(10, 7, 'DEV TOOLS   (` to close)', {
      fontFamily: 'Arial', fontSize: '14px', color: '#e67e22', fontStyle: 'bold',
    });
    this.devPanel.add([background, title]);

    // The tab buttons along the top, and one container per tab.
    const tabs = this.devTabs();
    this.devTabButtons = [];
    this.devTabPages = [];
    let tabX = 10;
    Object.keys(tabs).forEach((name, i) => {
      const button = this.add.text(tabX, 32, name, {
        fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
        backgroundColor: '#333333', padding: { x: 10, y: 4 },
      }).setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.showDevTab(i));
      this.devPanel.add(button);
      this.devTabButtons.push(button);
      tabX += button.width + 4;

      const page = this.add.container(0, 0);
      this.drawDevRows(page, tabs[name]);
      this.devPanel.add(page);
      this.devTabPages.push(page);
    });

    // A status line at the bottom, on every tab.
    const status = this.add.text(10, height - 40, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#cccccc', lineSpacing: 2,
    });
    this.devPanel.add(status);
    this.devLive.push({ text: status, fn: () => {
      const c = this.colony;
      return c.dateText() + '   ·   speed ' + c.speed + '×\n' +
        c.villagers.length + ' villagers · ' + c.selection.length + ' selected · ' +
        c.fighters.length + ' fighters' + (c.raid ? ' (raid on)' : '');
    } });

    this.showDevTab(0);
    this.devPanel.setVisible(false);
    this.devArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.devArea);

    // Keep the changing texts up to date while the panel is open.
    this.time.addEvent({ delay: 250, loop: true, callback: () => {
      if (this.devPanel.visible) {
        this.refreshDevPanel();
      }
    } });

    // The ` key opens and closes the panel.
    this.input.keyboard.addKey('BACKTICK').on('down', () => {
      const open = !this.devPanel.visible;
      if (open) {
        this.devTargetToday();
      }
      this.devPanel.setVisible(open);
      this.devArea.hidden = !open;
    });
  },

  // What's on each tab (see makeDevPanel for the kinds of row).
  devTabs() {
    const colony = this.colony;
    const t = this.devTarget;
    // Run a colony dev method that may return a note, and show the note.
    const withNote = (fn) => () => {
      const note = fn();
      if (note) this.showNote(note);
    };
    const seasonDate = (d) => d.season + ' ' + d.day + ', ' + formatYear(d.year);
    // A date like { year, season: 'Summer', day } as a day number, to sort by.
    const dayOf = (d) => dateNumber({ year: d.year, season: SEASONS.indexOf(d.season), day: d.day });

    // The events that can happen in this place (see EVENTS), and one row for
    // an event: Run now, and Go to its date if it has one.
    const place = this.registry.get('place');
    const eventKeys = Object.keys(EVENTS).filter((key) => !EVENTS[key].places || EVENTS[key].places.includes(place));
    const eventRow = (key) => {
      const e = EVENTS[key];
      const buttons = [['Run now', () => colony.devRunEvent(key)]];
      const date = colony.eventDate(key);   // this place's date
      if (date) {
        buttons.push(['Go to ' + seasonDate(date), () => {
          if (e.once && colony.eventsDone.includes(key)) {
            this.showNote('Already happened: reset once-only events first');
            return;
          }
          colony.devGoToDate(date.year, SEASONS.indexOf(date.season), date.day);
        }]);
      }
      return {
        label: () => key + (colony.eventsDone.includes(key) ? ' ✓' : ''),
        buttons: buttons,
      };
    };

    return {
      Time: [
        { label: 'Today', text: () => colony.dateText() },
        { label: 'Skip', buttons: [
          ['+1 day', () => colony.devNextDay()],
          ['Next season', () => colony.devNextSeason()],
          ['+1 year', () => colony.devAddYears(1)],
          ['+10 years', () => colony.devAddYears(10)],
        ] },
        { label: 'Time of day', buttons: [
          ['Dusk', () => { colony.calendar.timeToday = NIGHT.start * DAY_LENGTH - 2000; }],
          ['Morning', () => colony.devNextDay()],
        ] },
        { label: 'Speed', buttons: [
          ['Pause', () => colony.setSpeed(0)],
          ['1×', () => colony.setSpeed(1)],
          ['3×', () => colony.setSpeed(3)],
          ['10×', () => colony.setSpeed(10)],
        ] },
        { label: 'Older', buttons: [
          ['+10 years', () => colony.devAge(10)],
          ['+40 years', () => colony.devAge(40)],
        ] },
        { note: 'Older: the selected villagers, or everyone. (Skipping years ages everyone too.)' },
        { column: true },
        { heading: 'Go to a date' },
        { label: 'Date', text: () => SEASONS[t.season] + ', Day ' + t.day + ', ' + formatYear(t.year) },
        { label: 'Year', buttons: [
          ['-10', () => { t.year = devAddYears(t.year, -10); }],
          ['-1', () => { t.year = devAddYears(t.year, -1); }],
          ['+1', () => { t.year = devAddYears(t.year, 1); }],
          ['+10', () => { t.year = devAddYears(t.year, 10); }],
        ] },
        { label: 'Season', buttons: SEASONS.map((name, i) => [name, () => { t.season = i; }]) },
        { label: 'Day', buttons: [
          ['-1', () => { t.day = Math.max(1, t.day - 1); }],
          ['+1', () => { t.day = Math.min(DAYS_PER_SEASON, t.day + 1); }],
          ['Day 1', () => { t.day = 1; }],
        ] },
        { label: '', buttons: [
          ['Go to this date', () => colony.devGoToDate(t.year, t.season, t.day)],
          ['Back to today', () => this.devTargetToday()],
        ] },
        { note: 'Skips are quiet: no events on the days in between. The day you land on has its events, like any new day.' },
      ],

      // One row per event in EVENTS that can happen in this place, so a new
      // event shows up here by itself: the ones that come again and again on
      // this tab, the one-offs with a date on the Timeline tab.
      Events: [
        ...eventKeys.filter((key) => !colony.eventDate(key)).map(eventRow),
        { label: 'Effects', buttons: [['End all effects', () => colony.devEndEffects()]] },
        { heading: 'This year\'s harvest' },
        { label: 'Harvest', buttons: [
          ['Good', () => colony.setHarvest('good')],
          ['Normal', () => colony.setHarvest('normal')],
          ['Bad', () => colony.setHarvest('bad')],
        ] },
        { note: 'Run now ignores the date, season and chance. ' +
          'The newcomer event still needs spare food (Village tab: Newcomer does not).' },
      ],

      Timeline: [
        ...eventKeys.filter((key) => colony.eventDate(key))
          .sort((a, b) => dayOf(colony.eventDate(a)) - dayOf(colony.eventDate(b)))
          .map(eventRow),
        { label: '', buttons: [['Reset once-only events', () => colony.devResetEvents()]] },
        { note: 'Only the events of this place, in date order. ✓ = it has happened.' },
      ],

      Village: [
        { label: 'Hunger', buttons: [
          ['Full', () => colony.devSetHunger(100)],
          ['Hungry', () => colony.devSetHunger(25)],
          ['Starving', () => colony.devSetHunger(0)],
        ] },
        { label: 'Rest', buttons: [
          ['Full', () => colony.devSetNeed('rest', 100)],
          ['Tired', () => colony.devSetNeed('rest', 20)],
          ['Exhausted', () => colony.devSetNeed('rest', 0)],
        ] },
        { label: 'Warmth', buttons: [
          ['Full', () => colony.devSetNeed('warmth', 100)],
          ['Cold', () => colony.devSetNeed('warmth', 30)],
          ['Freezing', () => colony.devSetNeed('warmth', 0)],
        ] },
        { label: 'Health', buttons: [
          ['Full', () => colony.devSetHealth(100)],
          ['Half', () => colony.devSetHealth(50)],
          ['10%', () => colony.devSetHealth(10)],
          ['0 (dies)', () => colony.devSetHealth(0)],
        ] },
        { label: 'Sickness', buttons: [
          ['Plague', withNote(() => colony.devPlague())],
          ['Cure all', () => colony.devCureAll()],
        ] },
        { label: 'People', buttons: [['Newcomer asks to join', withNote(() => colony.devNewcomer())]] },
        { label: 'Couple', buttons: [
          ['Pair the 2 selected', withNote(() => colony.devMakeCouple())],
          ['Split up', () => colony.devSplitCouples()],
        ] },
        { label: 'Child', buttons: [
          ['Expecting', withNote(() => colony.devExpecting())],
          ['Give birth now', withNote(() => colony.devGiveBirth())],
        ] },
        { note: 'Hunger, Health, Split up: the selected villagers, or everyone. Plague: the selected, or one at random. ' +
          'Pair: Shift-click two villagers (a woman and a man). Child: the selected women.' },
        { column: true },
        { heading: 'Stockpile' },
        // One row per item (see ITEMS): berries, wood, tree seeds...
        ...ITEM_ORDER.map((item) => ({
          label: ITEMS[item].name,
          buttons: [
            ['-10', () => colony.devAddStock(item, -10)],
            ['+10', () => colony.devAddStock(item, 10)],
            ['+100', () => colony.devAddStock(item, 100)],
          ],
        })),
        { label: '', buttons: [['Empty the stockpile', () => colony.devEmptyStock()], ['Spoil a day', () => colony.spoilFood()]] },
      ],

      World: [
        { label: 'Nature', buttons: [
          ['Regrow all bushes', () => colony.devRegrowAll()],
          ['Grow saplings', () => colony.devGrowAll()],
          ['Ripen crops', () => colony.devRipenCrops()],
        ] },
        { label: 'Field soil', buttons: [
          ['Worn out (10%)', () => colony.devSetSoil(10)],
          ['Rich (100%)', () => colony.devSetSoil(100)],
        ] },
        { heading: 'Raids and fighters' },
        { label: 'Raid', buttons: [['Start a raid', withNote(() => colony.devRaid())]] },
        { label: 'Raiders', buttons: [
          ['Spawn ' + DEV_RAIDER_GROUP, withNote(() => colony.devSpawnRaiders())],
          ['Hurt all', () => colony.devHurtFighters()],
          ['Remove all', () => colony.devRemoveAllFighters()],
        ] },
        { note: 'Spawned raiders come without a banner. Hurt all three times kills them.' },
      ],

      Research: [
        { label: 'Project', text: () => {
          const key = colony.researchCurrent;
          return key ? TECHS[key].name + '  ' + Math.floor(colony.researchDone(key)) + ' / ' + TECHS[key].cost : 'none';
        } },
        { label: 'Known', text: () => colony.known.length + ' of ' + Object.keys(TECHS).length + ' techs' },
        { label: 'Points', buttons: [
          ['+10', withNote(() => colony.devAddResearch(10))],
          ['Finish project', withNote(() => colony.devAddResearch(0, true))],
        ] },
        { label: 'Knowledge', buttons: [
          ['Learn all', () => colony.devSetKnown(Object.keys(TECHS).filter((key) => colony.techShown(key)))],
          ['Forget all', () => colony.devSetKnown([])],
          ['Starting', () => colony.devSetKnown(colony.startingKnowledge())],
        ] },
        { note: 'Pick a project in the research tree (T) first. Starting = what a village founded in this era knows. ' +
          'Learn all, Forget all and Starting also drop the project and all progress.' },
      ],
    };
  },

  // Draw a tab's rows into its container, in two columns. A { column: true }
  // row starts the right column; so does a row that would run past the
  // bottom. Buttons that don't fit on a line go on to the next one.
  drawDevRows(page, rows) {
    const columnWidth = Math.floor((this.devWidth - 10) / 2);
    const labelWidth = 80;
    const lineHeight = 30;
    const top = 66;                        // under the tabs
    const bottom = this.devHeight - 46;    // above the status line
    let left = 0;                          // where the current column starts
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 7, y: 4 },
    };
    // Make a text, and if its words come from a function, keep it updated.
    const addText = (tx, ty, value, style) => {
      const text = this.add.text(tx, ty, typeof value === 'function' ? '' : value, style);
      if (typeof value === 'function') {
        this.devLive.push({ text: text, fn: value });
      }
      page.add(text);
      return text;
    };

    let rowY = top;
    for (const row of rows) {
      // The right column: when asked, or when this row would not fit.
      if (left === 0 && (row.column || rowY + lineHeight > bottom)) {
        left = columnWidth + 10;
        rowY = top;
      }
      if (row.column) {
        continue;
      }
      if (row.heading) {
        addText(left + 10, rowY + 6, row.heading, {
          fontFamily: 'Arial', fontSize: '13px', color: '#e67e22', fontStyle: 'bold',
        });
        rowY += lineHeight;
        continue;
      }
      if (row.note) {
        const note = addText(left + 10, rowY + 2, row.note, {
          fontFamily: 'Arial', fontSize: '11px', color: '#888888', fontStyle: 'italic',
          wordWrap: { width: columnWidth - 20 },
        });
        rowY += note.height + 10;
        continue;
      }
      addText(left + 10, rowY + 4, row.label, {
        fontFamily: 'Arial', fontSize: '13px', color: '#aaaaaa',
      });
      if (row.text) {
        addText(left + labelWidth, rowY + 4, row.text, {
          fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
        });
      }
      const firstX = left + labelWidth;
      let buttonX = firstX;
      for (const [text, action] of row.buttons || []) {
        const button = this.add.text(buttonX, rowY, text, buttonStyle)
          .setInteractive({ useHandCursor: true });
        if (buttonX > firstX && buttonX + button.width > left + columnWidth - 8) {
          rowY += lineHeight;   // no room left on this line: start a new one
          buttonX = firstX;
          button.setPosition(buttonX, rowY);
        }
        button.on('pointerdown', () => {
          action();
          this.refreshDevPanel();
        });
        page.add(button);
        buttonX += button.width + 4;
      }
      rowY += lineHeight;
    }
  },

  // Show one tab and hide the others (their buttons can't be clicked).
  showDevTab(index) {
    this.devTabPages.forEach((page, i) => {
      page.setVisible(i === index);
      for (const child of page.list) {
        if (child.input) {
          child.input.enabled = i === index;
        }
      }
    });
    this.devTabButtons.forEach((button, i) => {
      button.setBackgroundColor(i === index ? '#e67e22' : '#333333');
    });
    this.refreshDevPanel();
  },

  // Set the "Go to a date" picker to today's date.
  devTargetToday() {
    const c = this.colony.calendar;
    Object.assign(this.devTarget, { year: c.year, season: c.season, day: c.day });
    this.refreshDevPanel();
  },

  // Update every text on the panel that can change.
  refreshDevPanel() {
    for (const live of this.devLive) {
      live.text.setText(live.fn());
    }
  },
});
