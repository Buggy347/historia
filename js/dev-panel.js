// dev-panel.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dev tools panel (press `): tabs of rows with buttons that cheat, to make
//  testing quicker (the shortcuts themselves are colony methods, in
//  dev-tools.js and the files of their systems). Methods of the UI scene.

// The tab shown last (its name). Kept while the page is open, so the panel
// opens on it again, also after a game is loaded.
const DEV_PANEL = { tab: null };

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
  // The tabs are in A-Z order, and so are long lists in them (events,
  // effects, items...: sorted copies, the game's tables keep their order).
  // Rows whose place means something (headings, notes, a scale of buttons
  // like Full / Hungry / Starving) and the Timeline's date order stay as written.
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
      .setStrokeStyle(1, colorNumber(THEME.color.dev))   // orange edge: "this is a dev thing"
      .setInteractive();             // clicks on it don't fall through to the map
    const title = uiText(this, 10, 7, 'DEV TOOLS   (` to close)', 'big', { color: THEME.color.dev, fontStyle: 'bold' });
    this.devPanel.add([background, title, uiCloseButton(this, width - 5, 5, () => this.toggleDevPanel())]);

    // The tab buttons along the top, A-Z (on a second line if they don't
    // fit). The open one is orange.
    const tabs = this.devTabs();
    const names = Object.keys(tabs).sort();
    this.devTabNames = names;
    this.devTabRow = uiTabs(this, this.devPanel, 10, 32, names, (i) => this.showDevTab(i),
      { width: width - 20, picked: 'devTab' });
    this.devTop = 32 + this.devTabRow.height + 12;   // the rows start under the tabs

    // Each tab's pages (containers), and the page each tab shows.
    this.devPages = names.map((name) => this.drawDevRows(tabs[name]));
    this.devPageOf = names.map(() => 0);
    this.devTab = 0;

    // Three status lines at the bottom, on every tab (left of the page buttons).
    const status = uiText(this, 10, height - 44, '', 'tiny', { color: THEME.color.soft, lineSpacing: 1 });
    this.devPanel.add(status);
    this.devLive.push({ text: status, fn: () => {
      const c = this.colony;
      return c.dateText() + '   ·   speed ' + c.speed + '×\n' + this.devSpeedText() + '\n' +
        c.villagers.length + ' villagers · ' + c.selection.length + ' selected · ' +
        c.fighters.length + ' fighters' + (c.raid ? ' (raid on)' : c.raidComing ? ' (raid coming)' : '') +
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
    const pageLook = { pad: { x: 7, y: 4 }, bold: false };
    this.devPrev = uiButton(this, width - 112, height - 36, '◀',
      () => this.showDevPage(this.devPageOf[this.devTab] - 1), pageLook);
    this.devPageText = uiText(this, width - 62, height - 32, '', 'body', { color: THEME.color.soft }).setOrigin(0.5, 0);
    this.devNext = uiButton(this, width - 36, height - 36, '▶',
      () => this.showDevPage(this.devPageOf[this.devTab] + 1), pageLook);
    this.devPanel.add([this.devPrev, this.devPageText, this.devNext]);

    this.showDevTab(Math.max(0, names.indexOf(DEV_PANEL.tab)));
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
    // (Every year and now and then: A-Z. Copies: EVENTS keeps its order.)
    const yearly = eventKeys.filter((key) => !EVENTS[key].date && EVENTS[key].day !== undefined).sort();
    const random = eventKeys.filter((key) => !EVENTS[key].date && EVENTS[key].day === undefined).sort();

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
        statusColor: () => (colony.eventProblems[key] ? COLORS.danger : colony.eventBlocker(key) ? THEME.color.faint : COLORS.good),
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
      statusColor: () => (effectOn(key) ? '#fbb954' : THEME.color.faint),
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
          ['5×', () => colony.setSpeed(5)],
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
        { heading: 'Storyteller' },
        { label: 'Storyteller', buttons: Object.keys(STORYTELLERS).map((key) =>
          [STORYTELLERS[key].name, () => colony.devSetStoryteller(key)]),
          status: () => colony.storyteller().name, statusColor: () => '#fbb954' },
        { label: 'Quiet spell', buttons: [['End it', () => colony.devEndQuietSpell()]],
          status: () => {
            const days = colony.quietUntil - colony.todayNumber();
            return days > 0 ? days + (days === 1 ? ' day left' : ' days left') : 'none';
          },
          statusColor: () => (colony.quietUntil > colony.todayNumber() ? '#fbb954' : THEME.color.faint) },
        { heading: 'Merchants' },
        ...Object.keys(MERCHANTS).sort((a, b) => MERCHANTS[a].name.localeCompare(MERCHANTS[b].name))
          .reduce((rows, key, i) => {   // (3 buttons a row)
            if (i % 3 === 0) rows.push({ label: i === 0 ? 'Send now' : '', buttons: [] });
            rows[rows.length - 1].buttons.push([MERCHANTS[key].name, () => colony.devMerchant(key)]);
            return rows;
          }, []),
        { label: 'Here now', text: () => colony.merchantsHere().map((key) => MERCHANTS[key].name).join(', ') },
        { label: 'Visit chance', text: () => {
          const chance = colony.eventChanceToday('merchants');
          return (chance * 100).toFixed(1) + '% a day (in season), x' + colony.villageFactor('trade').toFixed(2) + ' trade';
        } },
        { note: 'Send now: that kind walks in at an edge, whatever the place or year (one already here goes).' },
        // Quests (see quests.js).
        { heading: 'Quests' },
        ...Object.keys(QUESTS).sort((a, b) => a.localeCompare(b)).reduce((rows, key, i) => {   // (3 buttons a row)
          if (i % 3 === 0) rows.push({ label: i === 0 ? 'Offer now' : '', buttons: [] });
          rows[rows.length - 1].buttons.push([key, withNote(() => colony.devOfferQuest(key))]);
          return rows;
        }, []),
        { label: 'Going on', buttons: [
          ['Fill the goods', withNote(() => colony.devFillQuests())],
          ['Time is up', withNote(() => colony.devEndQuests())],
        ], status: () => String(colony.quests.length) },
        // Feasts and funerals (see gathering.js).
        { heading: 'Gatherings' },
        { label: 'Now', buttons: [
          ['Gathering spot at screen centre', withNote(() => colony.devGatherSpotHere())],
          ['Feast now', withNote(() => colony.devFeastNow())],
          ['Funeral now', withNote(() => colony.devFuneralNow())],
        ], status: () => (colony.gatheringLines()[0] || 'none today') + ' · ' + colony.awaitingFuneral.length + ' waiting for a funeral' },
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
        ...Object.keys(EFFECTS).sort().map(effectRow),
        { label: '', buttons: [['End all effects', () => colony.devEndEffects()]] },
        { note: 'Start: as many days as the event that starts it (warNearby: 40), no banner. ' +
          'End: quietly, without its note.' },
        { column: true },
        { heading: 'The times' },
        { label: 'Tension', buttons: [
          ['+25', () => colony.devTension(25)],
          ['−25', () => colony.devTension(-25)],
        ], status: () => colony.tension + '%, heading for ' + colony.tensionTarget() + '%' },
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
          ...Object.keys(DISEASES).sort().map((d) => [d, withNote(() => colony.devMakeSick(d))]),
          ['Cure all', () => colony.devCureAll()],
        ] },
        { note: 'The selected villagers, or everyone. A disease: the selected, or one at random.' },
        { column: true },
        { label: 'People', buttons: [
          ['Newcomer asks to join', withNote(() => colony.devNewcomer())],
          ['Add 10 villagers', withNote(() => colony.devAddVillagers(10))],
        ] },
        { label: 'Mourning', buttons: [['Mourn 5 dead', () => colony.devMourn()]] },
        { label: 'Away', buttons: [
          ['Send selected away (1 day)', withNote(() => colony.devSendAway())],
          ['Bring everyone back now', withNote(() => colony.devBringBack())],
        ] },
        { label: 'Couple', buttons: [
          ['Pair the 2 selected', withNote(() => colony.devMakeCouple())],
          ['Split up', () => colony.devSplitCouples()],
        ] },
        { label: 'Child', buttons: [
          ['Add a child of ' + CHORES.fromAge, withNote(() => colony.devAddChild())],
          ['Expecting', withNote(() => colony.devExpecting())],
          ['Give birth now', withNote(() => colony.devGiveBirth())],
        ] },
        { label: 'Traits', buttons: [
          ['Reroll', withNote(() => colony.devRerollTraits())],
          ...Object.keys(TRAITS).sort().map((t) => [TRAITS[t].name, withNote(() => colony.devGiveTrait(t))]),
        ] },
        // Jobs (see work.js).
        { label: 'Work', buttons: [
          ['Reroll callings', withNote(() => colony.devRerollCallings())],
          ['Nobody farms', withNote(() => colony.devNobodyDoes('farm'))],
          ['Calling neglected (half a year)', withNote(() => colony.devNeglectCalling())],
        ] },
        // Mood breaks (see MOOD_BREAKS): the selected break down now, or stop.
        { label: 'Mood break', buttons: [
          ...Object.keys(MOOD_BREAKS).sort().map((k) => [MOOD_BREAKS[k].name, withNote(() => colony.devMoodBreak(k))]),
          ['End', withNote(() => colony.devMoodBreak(null))],
        ] },
        { label: 'Older', buttons: [
          ['+10 years', () => colony.devAge(10)],
          ['+40 years', () => colony.devAge(40)],
        ] },
        { label: 'Chronicle', text: () => colony.chronicle.length + (colony.chronicle.length === 1 ? ' entry, ' : ' entries, ') + colony.chronicleStats.eventsWeathered + ' events' },
        { label: '', buttons: [['Add a test entry', () => colony.addChronicle('A test entry', 'Added with the dev tools.')]] },
        { note: 'Newcomer: no spare food needed. Away: with the army; brought back, they may still die or stay away. ' +
          'Pair: a woman and a man (drag a box, or Shift-click). ' +
          'Child: the selected women. Split up, Older: the selected, or everyone. Traits: the selected (a trait: added, or taken away if they have it). ' +
          'Add 10: no questions, even past the ' + MAX_VILLAGERS + '-villager cap (speed test).' },
      ],

      // One row per item (see ITEMS), A-Z, with the amount in the stockpile.
      Stock: [
        // Bad food (see BAD_FOOD): every meal that isn't bread makes the eater sick.
        { label: 'Bad food', buttons: [['Always / normal', () => { colony.devBadFood = !colony.devBadFood; }]],
          status: () => colony.devBadFood ? 'every meal but bread makes the eater sick' : 'normal chances' },
        ...ITEM_ORDER.filter((item) => !ITEMS[item].record)   // (books: Research tab)
          .sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name)).map((item) => ({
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
          ['Grow herbs', () => colony.growHerbs()],
          ['Grow saplings', () => colony.devGrowAll()],
          ['Ripen crops', () => colony.devRipenCrops()],
          ['Add a hill', withNote(() => colony.devAddHill())],
        ] },
        // Wild animals (see animals.js).
        { label: 'Wild animals', buttons: [
          ['Herd at screen centre', withNote(() => colony.devHerdHere())],
          ['A spring of young', () => colony.breedAnimals()],
          ['Kill the marked', withNote(() => colony.devKillMarkedAnimals())],
          ['Remove all', () => colony.devRemoveAnimals()],
        ], status: () => colony.devAnimalCounts() },
        // The village's own animals (see livestock.js).
        { label: 'Add 2 livestock', buttons: Object.keys(LIVESTOCK).sort((a, b) => LIVESTOCK[a].name.localeCompare(LIVESTOCK[b].name))
          .map((kind) => [LIVESTOCK[kind].name, withNote(() => colony.devAddLivestock(kind))]), status: () => 'at the screen centre' },
        { label: 'Livestock', buttons: [
          ['Fill milk, eggs, wool', () => colony.devFillLivestock()],
          ['A spring of young', () => colony.birthLivestock()],
          ['Grow up', () => colony.devGrowLivestock()],
          ['One strays', withNote(() => colony.devStray())],
          ['Hungry for a day', () => colony.devHungryLivestock()],
          ['Remove all', () => colony.devRemoveLivestock()],
        ], status: () => colony.devLivestockCounts() },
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
        { label: 'Fires', buttons: [
          ['Campfire at screen centre', withNote(() => colony.devCampfireHere())],
          ['Fill', () => colony.devSetHearths(true)],
          ['Empty', () => colony.devSetHearths(false)],
          ['Set fire at screen centre', withNote(() => colony.devBlazeHere())],
          ['Put out the fire', () => colony.devEndBlaze()],
        ], status: () => (colony.hearths || []).filter((h) => colony.isBurning(h.x, h.y)).length + ' of ' +
          (colony.hearths || []).length + ' burning, ' + Math.round(colony.outdoorTemperature()) + ' °C outdoors' },
        { heading: 'Fighters' },
        { label: 'Raiders', buttons: [
          ['Spawn ' + DEV_RAIDER_GROUP, withNote(() => colony.devSpawnRaiders())],
          ['Captive raid', withNote(() => colony.devCaptiveRaid())],
          ['Hurt all', () => colony.devHurtFighters()],
          ['Remove all', () => colony.devRemoveAllFighters()],
          ['Raiders fall now', withNote(() => colony.devRaidersFall())],
        ], status: () => {
          const wealth = colony.villageWealth();
          return 'a raid now: ' + colony.raidSize(colony.storyteller().raidSize) + ' (wealth: stock ' + wealth.stock +
            ', buildings ' + wealth.buildings + ')';
        } },
        { label: 'Prisoners', buttons: [
          ['Prison at screen centre', withNote(() => colony.devFacilityHere('prison'))],
          ['Add a prisoner', withNote(() => colony.devAddPrisoner())],
          ['They will say yes', withNote(() => colony.devWillingPrisoners())],
          ['Starve them (they break out)', withNote(() => colony.devStarvePrisoners())],
        ], status: () => colony.fallenRaiders().length + ' lying wounded, ' + colony.villagers.filter((v) => colony.isPrisoner(v)).length +
          ' prisoners, ' + colony.freePrisonBeds().length + ' free prison beds' },
        { label: 'Watch', buttons: [
          ['Watchtower at screen centre', withNote(() => colony.devWatchtowerHere())],
          ['Raid arrives now', withNote(() => colony.devRaidArrives())],
        ], status: () => 'warning: ' + colony.watchHours() + ' hours' + (colony.isWatchKept() ? ' (watch kept)' : '') +
          (colony.raidComing ? ', a raid is here in ' + colony.raidHoursLeft() : '') },
        { label: 'Villager weapons', buttons: [
          ['Spear for all', () => colony.devSetWeapons('spear')],
          ['Iron spear for all', () => colony.devSetWeapons('ironSpear')],
          ['Fists for all', () => colony.devSetWeapons(null)],
        ], status: () => colony.heldCount('spear') + ' spears, ' + colony.heldCount('ironSpear') +
          ' iron spears held (' + colony.villagers.length + ' villagers)' },
        { note: 'Spawned raiders come without a banner. Captive raid: a real raid whose raiders may grab up to 2 villagers who aren\'t drafted. Hurt all three times kills them. ' +
          'A real raid, with its banner: Events > raid > Run.' },
        { heading: 'Facilities' },
        { label: 'Rooms', buttons: [
          ['School at screen centre', withNote(() => colony.devFacilityHere('school'))],
          ['Hospital at screen centre', withNote(() => colony.devFacilityHere('hospital'))],
          ['Place of worship at screen centre', withNote(() => colony.devFacilityHere('church'))],
          ['Meeting hall at screen centre', withNote(() => colony.devFacilityHere('hall'))],
          ['Shelter at screen centre', withNote(() => colony.devFacilityHere('shelter'))],
          ['Allow a service again today', () => { colony.service = { day: colony.todayNumber() - 1, tier: colony.service ? colony.service.tier : 0 }; }],
          ['Piety: one service short of Pious', () => { colony.piety = CHURCH.piousAfter - 1; }],
        ], status: () => USE_ZONES.map((k) => ZONES[k].label + ': ' + colony.registry.get(ZONES[k].size)).join(', ')
          + ' · teach until ' + colony.teachWanted() + ' know · last service: '
          + (colony.service ? colony.tierName(colony.service.tier) + ', day ' + colony.service.day + ' (today ' + colony.todayNumber() + ')' : 'none')
          + ' · piety ' + colony.piety + '/' + CHURCH.piousAfter + (colony.hasSpirit('pious') ? ' (Pious)' : '') },
        { note: 'A finished room with its furniture and zone, on open ground (a hospital gets one sickbed: build more; a place of worship a shrine: an altar in a bigger room makes a grander one). Make someone a Teacher, Healer or Priest in their info window (I). ' +
          'Patients: Village > Diseases, or Health 10% (below ' + HOSPITAL.hurtAt + '). Medicine: Research tab.' },
        { heading: 'Burials' },
        { label: 'Bodies', buttons: [
          ['Graveyard at screen centre', withNote(() => colony.devGraveyardHere())],
          ['Rot bodies', () => colony.devRotBodies()],
          ['Spread now', () => colony.checkBodies(true)],
          ['Bury all now', withNote(() => colony.devBuryAll())],
        ], status: () => colony.bodies.filter((b) => b.alive === null).length + ' bodies (' + colony.bodies.filter((b) => b.side && b.alive === null).length + ' raiders), '
          + Object.keys(colony.graves).length + ' graves, ' + colony.freePlots().length + ' free plots, style: '
          + colony.burialStyleNow() },
        { note: 'A body: Village > Health "0 (dies)", or kill raiders (Hurt all three times). Rot bodies: as if they had lain ' +
          BURIAL.rotDays + ' days longer (mood, sickness). Spread now: each body may make someone close by sick, without the chance roll. ' +
          'The style follows the era (Time > Era).' },
      ],

      Research: [
        { label: 'Projects', text: () => (colony.activeProjects().map((key) => TECHS[key].name + '  ' +
          Math.floor(colony.researchDone(key)) + ' / ' + colony.researchCost(key)).join(', ') || 'none') +
          '  (at most ' + colony.researchSlots() + ' at once)' },
        { label: 'Known', text: () => colony.known.length + ' of ' + colony.techsHere().length + ' techs' },
        { label: 'Points', buttons: [
          ['+10', withNote(() => colony.devAddResearch(10))],
          ['Finish projects', withNote(() => colony.devAddResearch(0, true))],
        ] },
        { label: 'Lessons', buttons: Object.keys(EFFECTS).filter((key) => EFFECTS[key].days && EFFECTS[key].research).sort()
          .map((key) => [EFFECTS[key].name, () => colony.learnLesson(key)]),
        status: () => Object.keys(TECHS).filter((key) => colony.researchBoost(key).times > 1)
          .map((key) => TECHS[key].name + ' ' + colony.researchBoost(key).times + '×').join(', ') || 'nothing faster' },
        { label: 'Knowledge', buttons: [
          ['Learn all', () => colony.devSetKnown(colony.techsHere())],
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
        // A policy in force for free (again: its group's default; see POLICIES),
        // and every policy 5 years older (Holy days: Pious, see checkPolicySpirits).
        { label: 'Policies', buttons: Object.keys(POLICIES).sort().map((key) => [key, () => colony.devTogglePolicy(key)]),
          status: () => colony.policies.join(', ') },
        { label: 'Policy years', buttons: [['+5 years', () => colony.devAgePolicies(5)]] },
        // Village spirits on and off (see SPIRITS).
        { label: 'Spirits', buttons: Object.keys(SPIRITS).sort().map((key) => [key, () => colony.devToggleSpirit(key)]),
          status: () => colony.spirits.map((s) => s.key + (s.until === null ? '' : ' ' + colony.spiritYearsLeft(s) + 'y')).join(', ') || 'none' },
        // The leader (see leader.js): the selected villager leads, no leader
        // (a succession starts), leader traits on and off.
        { label: 'Leader', buttons: [
          ['Make selected leader', withNote(() => colony.devMakeLeader())],
          ['Remove leader', withNote(() => colony.devRemoveLeader())],
        ], status: () => colony.leader ? colony.leaderTitle() + ' ' + colony.leader.name : 'none' },
        { label: 'Leader traits', buttons: Object.keys(LEADER_TRAITS).sort().map((key) => [key, withNote(() => colony.devToggleLeaderTrait(key))]),
          status: () => (colony.leader && colony.leader.traits.join(', ')) || 'none' },
        // Ideologies (see IDEOLOGIES): follow one now, +20 support for one,
        // Promote ready again.
        { label: 'Ideology', buttons: Object.keys(IDEOLOGIES).sort().map((key) => [key, withNote(() => colony.devSetIdeology(key))]),
          status: () => colony.ideology || 'none' },
        { label: 'Support +20', buttons: Object.keys(IDEOLOGIES).sort().map((key) => [key, withNote(() => colony.devAddSupport(key))]),
          status: () => Object.entries(colony.ideologySupport).map(([k, v]) => k + ' ' + Math.round(v) + '%').join(', ') || 'none' },
        { label: 'Promote', buttons: [['All ready', withNote(() => colony.devResetPromote())]] },
        { label: 'Leaving', buttons: [['Someone leaves', () => colony.devSomeoneLeaves()]],
          status: () => (colony.stability < LEAVING.below ? 'may happen (stability below ' : 'not now (needs stability below ') + LEAVING.below + ')' },
        { label: 'Strike', buttons: [['Start / end', () => colony.devToggleStrike()]],
          status: () => (colony.isStrike() ? 'on strike' : 'none') + ' (may start below stability ' + STRIKE.below + ')' },
        { label: 'Memories', buttons: [
          ...Object.keys(STABILITY_CAUSES).filter((key) => STABILITY_CAUSES[key].lasts).sort()
            .map((key) => [key, () => colony.devAddVillageMemory(key)]),
          ['Clear', () => colony.devClearVillageMemories()],
        ], status: () => colony.villageMemories.map((m) => m.key + ' ' + (m.until - colony.todayNumber()) + 'd').join(', ') || 'none' },
        { note: "A day's move: stability moves toward its target and power changes, as they do each morning. " +
          'Policies put one in force without paying (click again: back to its group\'s default). +5 years: as if every policy was adopted 5 years earlier (Holy Days then makes the village Pious the next morning). Spirits give one (for its own years) or take it away. Someone leaves: the unhappiest grown-up leaves now, with their family. Strike: start one (with its banner) or end it. Memories add a village memory (like after a raid). Open Politics (P) to see every cause.' },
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
    const buttonLook = { pad: { x: 7, y: 4 }, bold: false };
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
    // maxWidth (optional): longer texts are cut ("…").
    const makeText = (tx, ty, value, kind, extra, color, maxWidth) => {
      const text = uiText(this, tx, ty, '', kind, extra);
      const words = typeof value === 'function' ? value() : value;
      if (maxWidth) {
        fitText(text, words, maxWidth);
      } else {
        text.setText(words);
      }
      if (typeof value === 'function') {
        this.devLive.push({ text: text, fn: value, color: color, maxWidth: maxWidth });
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
        page.add(makeText(left + 10, rowY + 6, row.heading, 'body', { color: THEME.color.dev, fontStyle: 'bold' }));
        rowY += lineHeight;
        continue;
      }
      if (row.note) {
        const note = makeText(left + 10, rowY + 2, row.note, 'tiny',
          { color: THEME.color.faint, fontStyle: 'italic', wordWrap: { width: columnWidth - 20 } });
        if (rowY > top && rowY + note.height + 2 > bottom) {
          nextColumn();
          note.setPosition(left + 10, rowY + 2);
        }
        page.add(note);
        rowY += note.height + 10;
        continue;
      }
      page.add(makeText(left + 10, rowY + 4, row.label, 'body', { color: THEME.color.dim }));
      const firstX = left + (row.labelWidth || 80);
      if (row.text) {
        page.add(makeText(firstX, rowY + 4, row.text, 'body', { fontStyle: 'bold' }, null, left + columnWidth - 8 - firstX));
      }
      let buttonX = firstX;
      for (const [text, action] of row.buttons || []) {
        const button = uiButton(this, buttonX, rowY, text, () => {
          action();
          this.refreshDevPanel();
        }, buttonLook);
        if (buttonX > firstX && buttonX + button.width > left + columnWidth - 8) {
          rowY += lineHeight;   // no room left on this line: start a new one
          buttonX = firstX;
          button.setPosition(buttonX, rowY);
        }
        page.add(button);
        buttonX += button.width + 4;
      }
      // A small status text after the buttons, in the room that's left
      // (two lines if it needs them).
      if (row.status) {
        const statusX = buttonX + 2;
        page.add(makeText(statusX, rowY + 12, row.status, 'tiny',
          { color: THEME.color.faint, wordWrap: { width: Math.max(40, left + columnWidth - 6 - statusX) } },
          row.statusColor).setOrigin(0, 0.5));
      }
      rowY += lineHeight;
    }
    return pages;
  },

  // Show one tab (at the page it was on), and remember it.
  showDevTab(index) {
    this.devTab = index;
    DEV_PANEL.tab = this.devTabNames[index];
    this.devTabRow.select(index);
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
      if (live.maxWidth) {
        fitText(live.text, live.fn(), live.maxWidth);
      } else {
        live.text.setText(live.fn());
      }
      if (live.color) {
        live.text.setColor(live.color());
      }
    }
  },
});
