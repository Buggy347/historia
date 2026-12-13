// dev-tools.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dev tools (press `): shortcuts for testing. Methods of the colony
//  scene and the dev panel of the UI scene. All dev-only code lives here.

// How many days an effect started from the dev tools lasts, if no event
// says (see devEffectDays).
const DEV_EFFECT_DAYS = 10;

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
  // Its own method may still check things (the newcomer needs spare food,
  // a raid waits until the last one is over).
  devRunEvent(key) {
    if (this.eventProblems[key]) {
      return 'Broken: ' + this.eventProblems[key];   // (see checkEventTable)
    }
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

  // ----- DEV TOOLS: EFFECTS -----

  // How long an effect lasts when it's started from the dev tools: as long
  // as the event that starts it says (effectDays or refuseEffectDays).
  devEffectDays(key) {
    for (const e of Object.values(EVENTS)) {
      if (e.effect === key && e.effectDays) return e.effectDays;
      if (e.refuseEffect === key && e.refuseEffectDays) return e.refuseEffectDays;
    }
    return DEV_EFFECT_DAYS;
  },

  // Start an effect (a key of EFFECTS) now, without a banner.
  devStartEffect(key) {
    this.addEffect(key, this.devEffectDays(key));
  },

  // End one effect now (without its end note).
  devEndEffect(key) {
    this.effects = this.effects.filter((e) => e.key !== key);
    this.showEffects();
  },

  // End every effect now.
  devEndEffects() {
    this.effects = [];
    this.showEffects();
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

  // A bleeding wound, as from a hit (see wound() in health.js), to test
  // tending without a raid.
  devSetBleeding() {
    for (const villager of this.devTargets()) {
      villager.bleeding = true;
      villager.bleedTime = 0;
      this.floatText(villager, 'bleeding', '#b33831');
    }
  },

  // The selected villagers (or a random one) catch a disease (a key of DISEASES).
  // Returns a note for the player, or nothing.
  devMakeSick(disease) {
    const targets = this.selection.length > 0 ? this.selection
      : [Phaser.Utils.Array.GetRandom(this.villagers)];
    const caught = targets.filter((v) => v && this.makeSick(v, disease)).length;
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

  // Many grown-ups join at once, without asking, even past MAX_VILLAGERS: to
  // see how fast the game runs with a big village. (Only the first rows fit
  // in the villager list on the right.)
  devAddVillagers(count) {
    let added = 0;
    for (let i = 0; i < count; i++) {
      const sex = Math.random() < 0.5 ? 'f' : 'm';
      const used = this.villagers.map((v) => v.color);
      const color = NEWCOMER_COLORS.find((c) => !used.includes(c)) || Phaser.Utils.Array.GetRandom(NEWCOMER_COLORS);
      const age = Phaser.Math.Between(AGE.startMin, AGE.startMax);
      if (this.addNewcomer(this.freeName(sex), color, sex, age, true)) {
        added++;
      }
    }
    return added < count ? 'Only ' + added + ' could come in (no way in from the edge?)' : null;
  },

  // The two selected villagers become a couple (any earlier partners are
  // single again). Returns a note if it can't be done.
  devMakeCouple() {
    if (this.selection.length !== 2) {
      return 'Select two villagers first (drag a box, or Shift-click)';
    }
    const [a, b] = this.selection;
    if (a.sex === b.sex) {
      return 'A couple is a woman and a man';
    }
    for (const v of [a, b]) {
      const old = this.partnerOf(v);
      if (old) old.partnerId = null;
      v.partnerId = null;
    }
    this.makeCouple(a, b);
    return null;
  },

  // The selected villagers (or everyone) are single again.
  devSplitCouples() {
    for (const v of this.devTargets()) {
      const old = this.partnerOf(v);
      if (old) old.partnerId = null;
      v.partnerId = null;
    }
  },

  // The selected women start expecting (no chance, food or home needed).
  // Returns a note if nobody could.
  devExpecting() {
    const women = this.selection.filter((v) => v.sex === 'f' && !v.pregnant && !this.isChild(v));
    if (women.length === 0) {
      return 'Select a grown-up woman who is not expecting yet';
    }
    for (const woman of women) {
      if (!this.villageHasRoom()) {
        return 'The village is full (' + MAX_VILLAGERS + ' villagers, children on the way count)';
      }
      this.startPregnancy(woman);
    }
    return null;
  },

  // The selected women who are expecting give birth now.
  devGiveBirth() {
    const mothers = this.selection.filter((v) => v.pregnant);
    if (mothers.length === 0) {
      return 'Select a woman who is expecting';
    }
    for (const mother of mothers) {
      this.giveBirth(mother);
    }
    return null;
  },

  // Make the selected villagers (or everyone) older.
  devAge(years) {
    for (const villager of this.devTargets()) {
      villager.born = dateFromNumber(dateNumber(villager.born) - years * DAYS_PER_YEAR);
    }
  },

  // ----- DEV TOOLS: STOCKPILE -----

  // Add (or, with a negative amount, take away) stock of an item (a key of ITEMS).
  devAddStock(type, amount) {
    this.addStock(type, amount);
  },

  // Add some of every item (not books: see devWriteAll).
  devFillStock(amount) {
    for (const item of ITEM_ORDER) {
      if (!ITEMS[item].record) {
        this.addStock(item, amount);
      }
    }
  },

  // Take everything out of the stockpile.
  devEmptyStock() {
    for (const item of ITEM_ORDER) {
      this.setStock(item, 0);
    }
  },

  // Give every grown-up villager this weapon item (null: back to fists).
  devSetWeapons(item) {
    for (const v of this.villagers) {
      if (!this.isChild(v)) {
        v.weapon = item;
      }
    }
    this.weaponsChanged();
  },

  // Put this much wood in every hearth (see warmth.js).
  devSetHearths(wood) {
    for (const h of this.hearths || []) {
      this.hearthFuel[h.x + ',' + h.y] = wood;
    }
  },

  // ----- DEV TOOLS: BURIALS (see burial.js) -----

  // A 4 x 3 graveyard around the middle of the screen (only open ground is added).
  devGraveyardHere() {
    const view = this.cameras.main.worldView;
    const x = Math.floor(view.centerX / TILE_SIZE);
    const y = Math.floor(view.centerY / TILE_SIZE);
    const before = Object.keys(this.graveyard).length;
    this.setGraveyardArea(Math.max(0, x - 2), Math.max(0, y - 1),
      Math.min(MAP_WIDTH - 1, x + 1), Math.min(MAP_HEIGHT - 1, y + 1), true);
    const added = Object.keys(this.graveyard).length - before;
    return added > 0 ? 'Added ' + added + ' graveyard plots' : 'No open ground there';
  },

  // Every body has lain unburied for BURIAL.rotDays more days (mood and sickness count it).
  devRotBodies() {
    for (const body of this.bodies) {
      body.diedDay -= BURIAL.rotDays;
    }
  },

  // Lay every body (not one being carried) to rest at once, on free plots.
  devBuryAll() {
    let buried = 0;
    for (const body of this.bodies.filter((b) => b.carrierId === null)) {
      const plot = this.freePlots()[0];
      if (!plot) {
        break;
      }
      this.buryBody(body, plot.x, plot.y, this.burialStyleNow());
      buried++;
    }
    return buried > 0 ? 'Laid ' + buried + ' to rest' : 'No body, or no free graveyard plot';
  },

  // ----- DEV TOOLS: NATURE -----

  // Raise one more hill on open ground (maybe with an ore vein, see HILLS).
  devAddHill() {
    const added = this.raiseHills(1);   // stops after the first hill that fits
    return added > 0 ? 'Added a hill of ' + added + ' rocks' : 'No room for a hill';
  },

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

  // Set what every villager knows (a list of keys of TECHS), with no
  // project and no progress.
  devSetKnown(keys) {
    for (const v of this.villagers) {
      v.knows = [...keys];
    }
    this.researchCurrent = null;
    this.researchProgress = {};
    this.updateKnown();
    this.researchChanged();
  },

  // The selected villagers forget everything (to test losing knowledge
  // when someone dies). Returns a note.
  devForgetSelected() {
    if (this.selection.length === 0) {
      return 'Select a villager first';
    }
    for (const v of this.selection) {
      v.knows = [];
    }
    this.updateKnown();
    this.researchChanged();
    return this.selection.map((v) => v.name).join(', ') + ' forgot everything';
  },

  // The selected villagers learn at once every tech they've had a lesson in
  // (see TEACH). Returns a note.
  // Put one written copy (in the medium used now) of every tech the village
  // knows that has none yet into the stockpile (see RECORDS). Returns a note.
  devWriteAll() {
    const record = this.currentRecord() || Object.keys(RECORDS)[0];
    let count = 0;
    for (const tech of this.known) {
      if (tech !== RECORDS[record].needs && this.recordCopies(tech) < RECORD_COPIES) {
        this.addStock(recordItem(record, tech), 1);
        count += 1;
      }
    }
    return count > 0 ? 'Wrote ' + count + ' ' + RECORDS[record].plural : 'Every known tech is written down already';
  },

  // Take every written copy out of the stockpile.
  devRemoveRecords() {
    for (const item of ITEM_ORDER) {
      if (ITEMS[item].record) {
        this.setStock(item, 0);
      }
    }
  },

  // How many written copies are in the stockpile (for the Research tab).
  devRecordsInStock() {
    return ITEM_ORDER.filter((item) => ITEMS[item].record)
      .reduce((sum, item) => sum + (this.stock[item] || 0), 0);
  },

  devFinishLearning() {
    if (this.selection.length === 0) {
      return 'Select a villager first';
    }
    let count = 0;
    for (const v of this.selection) {
      for (const key of Object.keys(v.learning)) {
        delete v.learning[key];
        if (TECHS[key]) {
          this.learn(v, key);
          count += 1;
        }
      }
    }
    return count > 0 ? 'Learned ' + count + ' tech(s)' : 'Nothing being learned';
  },

  // ----- DEV TOOLS: FIGHTERS -----
  // (A real raid, with its banner: Events > raid > Run.)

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
  //   { column: true }                            the rest goes in the next column
  // A label and buttons row can also have:
  //   labelWidth:  room for the label (80 if not given)
  //   status:      a small text after the buttons
  //   statusColor: its colour
  // A label, text, status or statusColor can be a function: then it's updated
  // while the panel is open. Rows flow into two columns; when both are full,
  // the tab gets another page (◀ ▶ at the bottom right).
  makeDevPanel() {
    const x = 8;
    const y = TOP_BAR_HEIGHT + 56;   // just under the place and harvest cards (it covers the lines below)
    // As wide as fits left of the villager list, so each tab has two columns.
    const width = VIEW_WIDTH - VILLAGER_LIST_WIDTH - 8 - x - 8;
    const height = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - y - 6;
    this.devWidth = width;
    this.devHeight = height;

    // The date picked in "Go to a date" (set to today when the panel opens).
    this.devTarget = { year: 0, season: 0, day: 1 };
    // Texts that change, with the function that gives their text (and colour).
    this.devLive = [];

    this.devPanel = this.add.container(x, y).setDepth(THEME.depth.dev);
    const background = this.add.rectangle(0, 0, width, height, THEME.color.panel, THEME.panelAlpha)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xf79617)   // orange edge: "this is a dev thing"
      .setInteractive();             // clicks on it don't fall through to the map
    const title = this.add.text(10, 7, 'DEV TOOLS   (` to close)', {
      fontFamily: 'Arial', fontSize: '14px', color: '#f79617', fontStyle: 'bold',
    });
    this.devPanel.add([background, title, uiCloseButton(this, width - 5, 5, () => this.toggleDevPanel())]);

    // The tab buttons along the top (on a second line if they don't fit).
    const tabs = this.devTabs();
    const names = Object.keys(tabs);
    this.devTabNames = names;
    this.devTabButtons = [];
    let tabX = 10;
    let tabY = 32;
    names.forEach((name, i) => {
      const button = this.add.text(0, 0, name, {
        fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
        backgroundColor: '#3e3546', padding: { x: 8, y: 4 },
      }).setInteractive({ useHandCursor: true });
      if (tabX > 10 && tabX + button.width > width - 10) {
        tabX = 10;
        tabY += button.height + 4;
      }
      button.setPosition(tabX, tabY);
      button.on('pointerdown', () => this.showDevTab(i));
      this.devPanel.add(button);
      this.devTabButtons.push(button);
      tabX += button.width + 4;
    });
    this.devTop = tabY + 34;   // the rows start under the tabs

    // Each tab's pages (containers), and the page each tab shows.
    this.devPages = names.map((name) => this.drawDevRows(tabs[name]));
    this.devPageOf = names.map(() => 0);
    this.devTab = 0;

    // A status line at the bottom, on every tab.
    const status = this.add.text(10, height - 40, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#c7dcd0', lineSpacing: 2,
    });
    this.devPanel.add(status);
    this.devLive.push({ text: status, fn: () => {
      const c = this.colony;
      return c.dateText() + '   ·   speed ' + c.speed + '×   ·   ' + this.devSpeedText() + '\n' +
        c.villagers.length + ' villagers · ' + c.selection.length + ' selected · ' +
        c.fighters.length + ' fighters' + (c.raid ? ' (raid on)' : '') +
        ' · ' + (c.stuckCount || 0) + ' gave up (stuck)';
    } });

    // How fast the game runs (for big villages): the slowest frame of each
    // quarter second, for the last 3 seconds, and how many paths were looked
    // for (see findPathToAny in map.js) in the last second.
    this.devFrameMax = 0;
    this.devSlowFrames = [];
    this.devSearches = [];
    const onFrame = (time, delta) => {
      this.devFrameMax = Math.max(this.devFrameMax, delta);
    };
    this.events.on('update', onFrame);
    this.events.once('shutdown', () => this.events.off('update', onFrame));

    // Page buttons at the bottom right, for a tab with more than one page.
    const pageStyle = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
      backgroundColor: '#625565', padding: { x: 7, y: 4 },
    };
    this.devPrev = this.add.text(width - 112, height - 36, '◀', pageStyle)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.showDevPage(this.devPageOf[this.devTab] - 1));
    this.devPageText = this.add.text(width - 62, height - 32, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#c7dcd0',
    }).setOrigin(0.5, 0);
    this.devNext = this.add.text(width - 36, height - 36, '▶', pageStyle)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.showDevPage(this.devPageOf[this.devTab] + 1));
    this.devPanel.add([this.devPrev, this.devPageText, this.devNext]);

    this.showDevTab(0);
    this.devPanel.setVisible(false);
    this.devArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.devArea);

    // Keep the changing texts up to date while the panel is open.
    this.time.addEvent({ delay: 250, loop: true, callback: () => {
      this.devSlowFrames.push(this.devFrameMax);
      this.devFrameMax = 0;
      this.devSearches.push(this.colony.pathSearches || 0);
      this.colony.pathSearches = 0;
      if (this.devSlowFrames.length > 12) this.devSlowFrames.shift();
      if (this.devSearches.length > 4) this.devSearches.shift();
      if (this.devPanel.visible) {
        this.refreshDevPanel();
      }
    } });

    // The ` key opens and closes the panel.
    this.input.keyboard.addKey('BACKTICK').on('down', () => this.toggleDevPanel());
  },

  // Open the dev panel, or close it if it's open.
  toggleDevPanel() {
    const open = !this.devPanel.visible;
    if (open) {
      this.devTargetToday();
    }
    this.devPanel.setVisible(open);
    this.devArea.hidden = !open;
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
    // A date like { year, season: 'Summer', day } as a day number, to sort by.
    const dayOf = (d) => dateNumber({ year: d.year, season: SEASONS.indexOf(d.season), day: d.day });

    // The events (see EVENTS), in three groups: one-offs on the timeline
    // (with a date, in date order), every year (on a fixed day), and now and
    // then (a chance on any day that fits). A new event shows up by itself.
    const eventKeys = Object.keys(EVENTS);
    const timeline = eventKeys.filter((key) => EVENTS[key].date)
      .sort((a, b) => dayOf(EVENTS[a].date) - dayOf(EVENTS[b].date));
    const yearly = eventKeys.filter((key) => !EVENTS[key].date && EVENTS[key].day !== undefined);
    const random = eventKeys.filter((key) => !EVENTS[key].date && EVENTS[key].day === undefined);

    // An event's status: why it can't happen today, or its chance today.
    const percent = (p) => (Math.round(Math.min(p, 1) * 1000) / 10) + '%';
    const eventStatus = (key) => {
      const why = colony.eventBlocker(key);
      if (why) return why;
      const chance = colony.eventChanceToday(key);
      if (chance === undefined) return 'today';
      const times = colony.effectChance(key);
      return 'today, ' + percent(chance) + (times !== 1 ? ' (×' + times + ')' : '');
    };
    // One row for an event: Run now, and Go to its date if it has one.
    const eventRow = (key) => {
      const e = EVENTS[key];
      const buttons = [['Run', withNote(() => colony.devRunEvent(key))]];
      if (e.date) {
        buttons.push(['Go', () => {
          if (e.once && colony.eventsDone.includes(key)) {
            this.showNote('Already happened: reset once-only events first');
            return;
          }
          colony.devGoToDate(e.date.year, SEASONS.indexOf(e.date.season), colony.eventDay(e.date.day));
        }]);
      }
      return {
        label: () => key + (colony.eventsDone.includes(key) ? ' ✓' : ''),
        labelWidth: 120,
        buttons: buttons,
        status: () => eventStatus(key),
        statusColor: () => (colony.eventProblems[key] ? COLORS.danger : colony.eventBlocker(key) ? '#7f708a' : COLORS.good),
      };
    };

    // One row for an effect (see EFFECTS): Start, End, and days left.
    const effectOn = (key) => colony.effects.find((e) => e.key === key);
    const effectRow = (key) => ({
      label: key,
      labelWidth: 110,
      buttons: [
        ['Start', () => colony.devStartEffect(key)],
        ['End', () => colony.devEndEffect(key)],
      ],
      status: () => {
        const on = effectOn(key);
        return on ? 'on, ' + (on.until - colony.todayNumber()) + ' days' : 'off';
      },
      statusColor: () => (effectOn(key) ? '#fbb954' : '#7f708a'),
    });

    return {
      Time: [
        { label: 'Today', text: () => colony.dateText() },
        { label: 'Place', text: () => {
          const era = colony.eraNow();
          return colony.place.name + ' · ' + era.name + (era.fromYear !== undefined ? ' (from ' + formatYear(era.fromYear) + ')' : '');
        } },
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
        { label: 'Autosave', buttons: [
          ['Autosave now', () => colony.autosave()],
          ['Fail next save', () => { colony.devFailNextSave = true; }],
        ] },
        { note: 'Skipping years ages everyone too.' },
        { column: true },
        { heading: 'Go to a date' },
        { label: 'Date', text: () => SEASONS[t.season] + ', Day ' + t.day + ', ' + formatYear(t.year) },
        { label: 'Year', buttons: [
          ['-10', () => { t.year = devAddYears(t.year, -10); }],
          ['-1', () => { t.year = devAddYears(t.year, -1); }],
          ['+1', () => { t.year = devAddYears(t.year, 1); }],
          ['+10', () => { t.year = devAddYears(t.year, 10); }],
        ] },
        // The first day of the era after the picked year's (see ERAS).
        { label: 'Era', buttons: [
          ['Next era', () => {
            const keys = Object.keys(ERAS);
            const nextKey = keys[keys.indexOf(eraOfYear(colony.placeKey, t.year)) + 1];
            if (nextKey) {
              Object.assign(t, { year: eraData(colony.placeKey, nextKey).fromYear, season: 0, day: 1 });
            }
          }],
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

      Events: [
        { heading: 'Every year' },
        ...yearly.map(eventRow),
        { column: true },
        { heading: 'Now and then' },
        ...random.map(eventRow),
        { note: 'Run starts it now, whatever the date or chance (the newcomer still needs spare food). ' +
          'Green: it can happen today, with its chance. Grey: why not.' },
      ],

      // In date order, with a heading for each era (see ERAS).
      Timeline: [
        ...timeline.flatMap((key, i) => {
          const era = eraOfYear(colony.placeKey, EVENTS[key].date.year);
          const newEra = i === 0 || era !== eraOfYear(colony.placeKey, EVENTS[timeline[i - 1]].date.year);
          return newEra ? [{ heading: ERAS[era].name }, eventRow(key)] : [eventRow(key)];
        }),
        { label: 'Once-only', text: () => colony.eventsDone.length + ' done' },
        { label: '', buttons: [['Reset once-only events', () => colony.devResetEvents()]] },
        { note: 'In date order. ✓ = it has happened. Go jumps there quietly; the event happens if it fits.' },
      ],

      Effects: [
        ...Object.keys(EFFECTS).map(effectRow),
        { label: '', buttons: [['End all effects', () => colony.devEndEffects()]] },
        { note: 'Start: as many days as the event that starts it (warNearby: 40), no banner. ' +
          'End: quietly, without its note.' },
        { column: true },
        { heading: 'This year\'s harvest' },
        { label: 'Harvest', text: () => colony.harvest },
        { label: 'Set', buttons: [
          ['Good', () => colony.setHarvest('good')],
          ['Normal', () => colony.setHarvest('normal')],
          ['Bad', () => colony.setHarvest('bad')],
        ] },
        { note: 'Set shows the harvest banner. Events > harvest > Run rolls one (and ends a wet year).' },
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
          ['Bleeding', () => colony.devSetBleeding()],
        ] },
        // One button per disease (see DISEASES).
        { label: 'Sickness', buttons: [
          ...Object.keys(DISEASES).map((d) => [d, withNote(() => colony.devMakeSick(d))]),
          ['Cure all', () => colony.devCureAll()],
        ] },
        { note: 'The selected villagers, or everyone. A disease: the selected, or one at random.' },
        { column: true },
        { label: 'People', buttons: [
          ['Newcomer asks to join', withNote(() => colony.devNewcomer())],
          ['Add 10 villagers', withNote(() => colony.devAddVillagers(10))],
        ] },
        { label: 'Couple', buttons: [
          ['Pair the 2 selected', withNote(() => colony.devMakeCouple())],
          ['Split up', () => colony.devSplitCouples()],
        ] },
        { label: 'Child', buttons: [
          ['Expecting', withNote(() => colony.devExpecting())],
          ['Give birth now', withNote(() => colony.devGiveBirth())],
        ] },
        { label: 'Older', buttons: [
          ['+10 years', () => colony.devAge(10)],
          ['+40 years', () => colony.devAge(40)],
        ] },
        { label: 'Chronicle', text: () => colony.chronicle.length + ' entries, ' + colony.chronicleStats.eventsWeathered + ' events' },
        { label: '', buttons: [['Add a test entry', () => colony.addChronicle('A test entry', 'Added with the dev tools.')]] },
        { note: 'Newcomer: no spare food needed. Pair: a woman and a man (drag a box, or Shift-click). ' +
          'Child: the selected women. Split up, Older: the selected, or everyone. ' +
          'Add 10: no questions, even past the ' + MAX_VILLAGERS + '-villager cap (speed test).' },
      ],

      // One row per item (see ITEMS), with the amount in the stockpile.
      Stock: [
        ...ITEM_ORDER.filter((item) => !ITEMS[item].record).map((item) => ({   // (books: Research tab)
          label: ITEMS[item].name,
          buttons: [
            ['-10', () => colony.devAddStock(item, -10)],
            ['+10', () => colony.devAddStock(item, 10)],
            ['+100', () => colony.devAddStock(item, 100)],
          ],
          status: () => String(Math.floor(colony.stock[item])),
        })),
        { label: 'All', buttons: [
          ['+100 each', () => colony.devFillStock(100)],
          ['Empty', () => colony.devEmptyStock()],
        ] },
        { label: 'Spoil', buttons: [['Spoil a day', () => colony.spoilFood()]] },
      ],

      World: [
        { label: 'Nature', buttons: [
          ['Regrow all bushes', () => colony.devRegrowAll()],
          ['Grow saplings', () => colony.devGrowAll()],
          ['Ripen crops', () => colony.devRipenCrops()],
          ['Add a hill', withNote(() => colony.devAddHill())],
        ] },
        // Rock deep inside hills is hidden (see isUnexplored in map.js).
        { label: 'Inside hills', buttons: [
          ['Show / hide', () => { colony.devShowHills = !colony.devShowHills; colony.drawMap(); }],
        ], status: () => (colony.devShowHills ? 'shown (dev)' : 'hidden until mined close') },
        { label: 'Hints', buttons: [
          ['Show all again', () => { resetHints(); this.showHint('start'); }],
          ['Hide', () => this.closeHint()],
        ], status: () => (options.hints ? 'on' : 'off') + ', ' + options.hintsSeen.length + ' of ' + HINTS.length + ' seen' },
        { label: 'Field soil', buttons: [
          ['Worn out (10%)', () => colony.devSetSoil(10)],
          ['Rich (100%)', () => colony.devSetSoil(100)],
        ] },
        { label: 'Hearths', buttons: [
          ['Fill', () => colony.devSetHearths(HEARTH.maxWood)],
          ['Empty', () => colony.devSetHearths(0)],
        ], status: () => (colony.hearths || []).filter((h) => colony.isBurning(h.x, h.y)).length + ' of ' +
          (colony.hearths || []).length + ' burning, ' + Math.round(colony.outdoorTemperature()) + ' °C outdoors' },
        { heading: 'Fighters' },
        { label: 'Raiders', buttons: [
          ['Spawn ' + DEV_RAIDER_GROUP, withNote(() => colony.devSpawnRaiders())],
          ['Hurt all', () => colony.devHurtFighters()],
          ['Remove all', () => colony.devRemoveAllFighters()],
        ] },
        { label: 'Villager weapons', buttons: [
          ['Spear for all', () => colony.devSetWeapons('spear')],
          ['Iron spear for all', () => colony.devSetWeapons('ironSpear')],
          ['Fists for all', () => colony.devSetWeapons(null)],
        ], status: () => colony.heldCount('spear') + ' spears, ' + colony.heldCount('ironSpear') +
          ' iron spears held (' + colony.villagers.length + ' villagers)' },
        { note: 'Spawned raiders come without a banner. Hurt all three times kills them. ' +
          'A real raid, with its banner: Events > raid > Run.' },
        { heading: 'Burials' },
        { label: 'Bodies', buttons: [
          ['Graveyard at screen centre', withNote(() => colony.devGraveyardHere())],
          ['Rot bodies', () => colony.devRotBodies()],
          ['Spread now', () => colony.checkBodies(true)],
          ['Bury all now', withNote(() => colony.devBuryAll())],
        ], status: () => colony.bodies.length + ' bodies (' + colony.bodies.filter((b) => b.side).length + ' raiders), '
          + Object.keys(colony.graves).length + ' graves, ' + colony.freePlots().length + ' free plots, style: '
          + colony.burialStyleNow() },
        { note: 'A body: Village > Health "0 (dies)", or kill raiders (Hurt all three times). Rot bodies: as if they had lain ' +
          BURIAL.rotDays + ' days longer (mood, sickness). Spread now: each body may make someone close by sick, without the chance roll. ' +
          'The style follows the era (Time > Era).' },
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
          ['Learn all', () => colony.devSetKnown(Object.keys(TECHS))],
          ['Forget all', () => colony.devSetKnown([])],
          ['Starting', () => colony.devSetKnown(colony.startingKnowledge())],
        ] },
        { label: 'Selected', buttons: [
          ['Forgets all', withNote(() => colony.devForgetSelected())],
          ['Finish learning', withNote(() => colony.devFinishLearning())],
        ] },
        { label: 'Books', buttons: [
          ['Write all', withNote(() => colony.devWriteAll())],
          ['Remove all', () => colony.devRemoveRecords()],
        ], status: () => colony.devRecordsInStock() + ' in stock' },
        { note: 'Pick a project in the research tree (T) first. Finish project: the selected villager learns it ' +
          '(or else the first adult). Learn all, Forget all and Starting are for every villager, and also drop ' +
          'the project and all progress. Starting = what a village founded in this era knows.' },
      ],

      // The village's stability (see politics.js and STABILITY_CAUSES).
      Politics: [
        { label: 'Stability', text: () => Math.round(colony.stability) + ' (' + colony.stabilityLevel() +
          '), heading for ' + colony.stabilityTarget() + ', mood ' + Math.round(colony.averageMood()) },
        { label: 'Change', buttons: [
          ['-10', () => colony.devSetStability(colony.stability - 10)],
          ['+10', () => colony.devSetStability(colony.stability + 10)],
          ['Set 10', () => colony.devSetStability(10)],
          ['Set 90', () => colony.devSetStability(90)],
          ["A day's move", () => colony.updateStability()],
        ] },
        // Political power (see POWER and POWER_CAUSES).
        { label: 'Power', buttons: [
          ['-50', () => colony.devSetPower(colony.power - 50)],
          ['+50', () => colony.devSetPower(colony.power + 50)],
          ['Set 0', () => colony.devSetPower(0)],
          ['Set max', () => colony.devSetPower(POWER.max)],
        ], status: () => Math.floor(colony.power) + ', ' + Math.round(colony.powerPerDay() * 100) / 100 + ' a day' },
        // Policies on and off for free (see POLICIES).
        { label: 'Policies', buttons: Object.keys(POLICIES).map((key) => [key, () => colony.devTogglePolicy(key)]),
          status: () => colony.policies.join(', ') || 'none' },
        // Decisions (see DECISIONS): all ready again.
        { label: 'Leaving', buttons: [['Someone leaves', () => colony.devSomeoneLeaves()]],
          status: () => (colony.stability < LEAVING.below ? 'may happen (stability below ' : 'not now (needs stability below ') + LEAVING.below + ')' },
        { label: 'Strike', buttons: [['Start / end', () => colony.devToggleStrike()]],
          status: () => (colony.isStrike() ? 'on strike' : 'none') + ' (may start below stability ' + STRIKE.below + ')' },
        { label: 'Decisions', buttons: [['All ready', () => colony.devResetDecisions()]],
          status: () => colony.decisionKeys().map((key) => key + ' ' + colony.decisionDaysLeft(key) + 'd').join(', ') },
        { label: 'Memories', buttons: [
          ...Object.keys(STABILITY_CAUSES).filter((key) => STABILITY_CAUSES[key].lasts)
            .map((key) => [key, () => colony.devAddVillageMemory(key)]),
          ['Clear', () => colony.devClearVillageMemories()],
        ], status: () => colony.villageMemories.map((m) => m.key + ' ' + (m.until - colony.todayNumber()) + 'd').join(', ') || 'none' },
        { note: "A day's move: stability moves toward its target and power changes, as they do each morning. " +
          'Policies turn one on or off without paying. All ready ends every decision\'s wait. Someone leaves: the unhappiest grown-up leaves now, with their family. Strike: start one (with its banner) or end it. Memories add a village memory (like after a raid). Open Politics (P) to see every cause.' },
      ],
    };
  },

  // Draw a tab's rows, in two columns per page, and return its pages (one
  // container each). A { column: true } row starts the next column; so does
  // a row that would run past the bottom. After the right column comes a new
  // page. Buttons that don't fit on a line go on to the next one.
  drawDevRows(rows) {
    const columnWidth = Math.floor((this.devWidth - 10) / 2);
    const lineHeight = 28;
    const top = this.devTop;                // under the tabs
    const bottom = this.devHeight - 46;     // above the status line
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
      backgroundColor: '#625565', padding: { x: 7, y: 4 },
    };
    const pages = [];
    let page = null;
    let column = 0;       // 0 = left, 1 = right
    let left = 0;         // where the current column starts
    let rowY = top;

    const newPage = () => {
      page = this.add.container(0, 0);
      this.devPanel.add(page);
      pages.push(page);
    };
    // On to the right column, or to a new page.
    const nextColumn = () => {
      if (column === 0) {
        column = 1;
        left = columnWidth + 10;
      } else {
        newPage();
        column = 0;
        left = 0;
      }
      rowY = top;
    };
    // Make a text (not yet on a page); if its words come from a function,
    // keep it updated (and its colour, if "color" is a function too).
    const makeText = (tx, ty, value, style, color) => {
      const text = this.add.text(tx, ty, typeof value === 'function' ? value() : value, style);
      if (typeof value === 'function') {
        this.devLive.push({ text: text, fn: value, color: color });
      }
      return text;
    };

    newPage();
    for (const row of rows) {
      if (row.column) {
        if (rowY > top) nextColumn();
        continue;
      }
      if (rowY + lineHeight > bottom) {
        nextColumn();
      }
      if (row.heading) {
        page.add(makeText(left + 10, rowY + 6, row.heading, {
          fontFamily: 'Arial', fontSize: '13px', color: '#f79617', fontStyle: 'bold',
        }));
        rowY += lineHeight;
        continue;
      }
      if (row.note) {
        const note = makeText(left + 10, rowY + 2, row.note, {
          fontFamily: 'Arial', fontSize: '11px', color: '#7f708a', fontStyle: 'italic',
          wordWrap: { width: columnWidth - 20 },
        });
        if (rowY > top && rowY + note.height + 2 > bottom) {
          nextColumn();
          note.setPosition(left + 10, rowY + 2);
        }
        page.add(note);
        rowY += note.height + 10;
        continue;
      }
      page.add(makeText(left + 10, rowY + 4, row.label, {
        fontFamily: 'Arial', fontSize: '13px', color: '#9babb2',
      }));
      const firstX = left + (row.labelWidth || 80);
      if (row.text) {
        page.add(makeText(firstX, rowY + 4, row.text, {
          fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
        }));
      }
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
      // A small status text after the buttons, in the room that's left
      // (two lines if it needs them).
      if (row.status) {
        const statusX = buttonX + 2;
        page.add(makeText(statusX, rowY + 12, row.status, {
          fontFamily: 'Arial', fontSize: '11px', color: '#7f708a',
          wordWrap: { width: Math.max(40, left + columnWidth - 6 - statusX) },
        }, row.statusColor).setOrigin(0, 0.5));
      }
      rowY += lineHeight;
    }
    return pages;
  },

  // Show one tab (at the page it was on).
  showDevTab(index) {
    this.devTab = index;
    this.devTabButtons.forEach((button, i) => {
      button.setBackgroundColor(i === index ? '#f79617' : '#3e3546');
    });
    this.showDevPage(this.devPageOf[index]);
  },

  // Show one page of the current tab and hide all the others (their buttons
  // can't be clicked).
  showDevPage(number) {
    const count = this.devPages[this.devTab].length;
    const shown = Phaser.Math.Clamp(number, 0, count - 1);
    this.devPageOf[this.devTab] = shown;
    this.devPages.forEach((pages, tab) => {
      pages.forEach((page, i) => {
        const visible = tab === this.devTab && i === shown;
        page.setVisible(visible);
        for (const child of page.list) {
          if (child.input) {
            child.input.enabled = visible;
          }
        }
      });
    });
    const several = count > 1;
    this.devPrev.setVisible(several);
    this.devNext.setVisible(several);
    this.devPrev.input.enabled = several;
    this.devNext.input.enabled = several;
    this.devPageText.setVisible(several).setText((shown + 1) + ' / ' + count);
    this.refreshDevPanel();
  },

  // Set the "Go to a date" picker to today's date.
  devTargetToday() {
    const c = this.colony.calendar;
    Object.assign(this.devTarget, { year: c.year, season: c.season, day: c.day });
    this.refreshDevPanel();
  },

  // Update every text on the panel that can change.
  // "60 fps, slowest frame 17 ms, 12 paths/s": frames per second (60 is
  // smooth), the slowest frame of the last 3 seconds (over about 50 ms you
  // see a stutter), and paths looked for in the last second.
  devSpeedText() {
    const slowest = Math.round(Math.max(0, ...this.devSlowFrames));
    const searches = this.devSearches.reduce((sum, n) => sum + n, 0);
    return Math.round(this.game.loop.actualFps) + ' fps, slowest frame ' + slowest + ' ms, ' +
      searches + ' paths/s';
  },

  refreshDevPanel() {
    for (const live of this.devLive) {
      live.text.setText(live.fn());
      if (live.color) {
        live.text.setColor(live.color());
      }
    }
  },
});
