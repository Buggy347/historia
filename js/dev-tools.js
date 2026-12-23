// dev-tools.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dev tools (press `): the shortcuts for testing, as methods of the colony
//  scene. The panel that shows them is in dev-panel.js.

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
    // Jumping forward over the first day of summer: the berries come back,
    // as they would have (see regrowBerries).
    const before = dateNumber(c);
    const after = dateNumber({ year: year, season: season, day: day });
    const passes = (farmSeason) => after > before && (after - before >= DAYS_PER_YEAR || [c.year, year].some((y) => {
      const first = dateNumber({ year: y, season: this.climate().farming.indexOf(farmSeason), day: 1 });   // (its first day here, see climate.js)
      return first > before && first <= after;
    }));
    if (passes(BERRY_SEASON)) {
      this.regrowBerries();
    }
    if (passes(HERBS.season)) {
      this.growHerbs();
    }
    const newSeason = season !== c.season;
    c.year = year;
    c.season = season;
    c.day = day;
    if (newSeason) {
      this.noteSpoiled();   // (the spoiled food so far goes into the chronicle, as on a normal first day)
    }
    c.timeToday = 0;
    this.registry.set('date', this.dateText());
    this.updateBuildCosts(true);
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
    this.startEvent(key);
  },

  // A kind of merchant comes now, whatever the place or year (see MERCHANTS).
  // (One at a time: a merchant already here is sent off first.)
  devMerchant(key) {
    const here = this.traderHere();
    if (here) {
      this.scene.get('UI').closeTraderCard(here);
      this.removeFighter(here);
    }
    this.merchantVisit('merchants', key);
  },

  // Forget which once-only events have happened, so they can happen again.
  devResetEvents() {
    this.eventsDone = [];
  },

  // Switch the storyteller (see STORYTELLERS), for this game and its saves.
  devSetStoryteller(key) {
    this.storytellerKey = key;
    this.registry.set('storyteller', key);
  },

  // End the quiet spell after a disaster now.
  devEndQuietSpell() {
    this.quietUntil = 0;
  },

  // ----- DEV TOOLS: EFFECTS -----

  // How long an effect lasts when it's started from the dev tools: as long
  // as the event that starts it says (effectDays or refuseEffectDays).
  devEffectDays(key) {
    if (EFFECTS[key].days) return EFFECTS[key].days;   // (a lesson)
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

  // The times: more or less tension at once (see tension.js).
  devTension(amount) {
    this.addTension(amount);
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
    if (this.headcount() >= MAX_VILLAGERS) {
      return 'The village is full (' + MAX_VILLAGERS + ' villagers, those away count)';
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

  // A child old enough for chores comes to live here (see CHORES in
  // data/work.js), knowing nothing yet, so they go to class too.
  devAddChild() {
    const sex = Math.random() < 0.5 ? 'f' : 'm';
    const child = this.addNewcomer(this.freeName(sex), Phaser.Utils.Array.GetRandom(NEWCOMER_COLORS), sex, CHORES.fromAge, true);
    if (!child) {
      return 'No way in from the edge';
    }
    child.knows = [];
    this.updateKnown();
    this.select(child);
    return null;
  },

  // The selected villagers go away with the army for 1 day (see away.js), to
  // test coming back. Someone must stay home. (Bring them back: devBringBack.)
  devSendAway() {
    const going = this.selection.filter((v) => !v.dead && !this.isOutsider(v));
    if (going.length === 0) {
      return 'Select the villagers to send away first';
    }
    if (going.length >= this.ownVillagers().length) {
      return 'Someone must stay at home';
    }
    const before = this.away.length;
    this.sendAway(going, 'army');
    for (const e of this.away.slice(before)) {
      e.back = this.todayNumber() + 1;
    }
    this.showEffects();
    return null;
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

  // The selected villagers get new random traits (see TRAITS).
  // The selected villagers break down now (a key of MOOD_BREAKS), or their
  // break ends (null), whatever their mood. (Not children.)
  devMoodBreak(kind) {
    if (this.selection.length === 0) return 'Select a villager first';
    for (const v of this.selection.filter((s) => !this.isChild(s))) {
      if (kind) {
        v.moodBreak = null;
        this.startMoodBreak(v, kind);
      } else if (v.moodBreak) {
        this.endMoodBreak(v);
        this.interrupt(v);
      }
    }
    return null;
  },

  devRerollTraits() {
    if (this.selection.length === 0) return 'Select a villager first';
    for (const v of this.selection) v.traits = this.rollTraits();
    return null;
  },

  // The selected villagers get this trait (or lose it, if they have it).
  devGiveTrait(key) {
    if (this.selection.length === 0) return 'Select a villager first';
    for (const v of this.selection) {
      v.traits = v.traits.includes(key) ? v.traits.filter((t) => t !== key) : [...v.traits, key];
    }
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
      if (!this.noWork(v)) {
        v.weapon = item;
      }
    }
    this.weaponsChanged();
  },

  // Fill every hearth and campfire with wood, or empty them (see warmth.js).
  devSetHearths(full) {
    for (const h of this.hearths || []) {
      this.hearthFuel[h.x + ',' + h.y] = full ? FIRES[h.kind].maxWood : 0;
    }
  },

  // A campfire full of wood on the open tile closest to the middle of the
  // screen (looking up to 6 tiles away). Returns a note.
  devCampfireHere() {
    const at = this.devBuildHere('campfire');
    if (!at) {
      return 'No open ground at the screen centre';
    }
    this.hearthFuel[at.x + ',' + at.y] = CAMPFIRE.maxWood;
    return 'Campfire at the screen centre';
  },

  // A finished watchtower there (see WATCH).
  devWatchtowerHere() {
    return this.devBuildHere('watchtower')
      ? 'Raids are now seen ' + this.watchHours() + ' hours ahead' : 'No open ground at the screen centre';
  },

  // Put a finished building ("tile", a key of TILES) on the open ground
  // closest to the middle of the screen. Returns where, or null (no room).
  devBuildHere(tile) {
    const view = this.cameras.main.worldView;
    const cx = Math.floor(view.centerX / TILE_SIZE);
    const cy = Math.floor(view.centerY / TILE_SIZE);
    let best = null;
    for (let y = cy - 6; y <= cy + 6; y++) {
      for (let x = cx - 6; x <= cx + 6; x++) {
        const far = Math.abs(x - cx) + Math.abs(y - cy);
        if (this.isTile(x, y, 'grass') && !this.roomOf(x, y) && !this.isInStockpile(x, y) && !this.fieldAt(x, y)
            && !this.isInGraveyard(x, y) && !this.occupantOf(x, y, null) && (!best || far < best.far)) {
          best = { x: x, y: y, far: far };
        }
      }
    }
    if (best) {
      this.map[best.y][best.x] = tile;
      this.drawMap();
    }
    return best;
  },

  // ----- DEV TOOLS: FACILITIES (see facilities.js) -----

  // A finished room at the middle of the screen, ready to use as a "kind"
  // (a key of ZONES with "use"): 7 x 6 wooden walls with a door at the
  // bottom, the first thing it needs inside (a lectern for a school; for a
  // meeting hall what the era wants), and
  // its zone over the floor. (The shelter needs nothing inside.) Only on open ground.
  devFacilityHere(kind) {
    const view = this.cameras.main.worldView;
    const left = Math.floor(view.centerX / TILE_SIZE) - 3;
    const top = Math.floor(view.centerY / TILE_SIZE) - 3;
    const right = left + 6;
    const bottom = top + 5;
    if (left < 1 || top < 1 || right > MAP_WIDTH - 2 || bottom > MAP_HEIGHT - 2) {
      return 'Too close to the edge';
    }
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        if (!this.isOpenGround(x, y) || this.isInStockpile(x, y) || this.fieldAt(x, y) || this.isInGraveyard(x, y)
            || this.villagers.some((v) => v.tileX === x && v.tileY === y)) {
          return 'Needs 7 x 6 open, empty ground at the screen centre';
        }
      }
    }
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        this.clearWildPlant(x, y);
        if (x === left || x === right || y === top || y === bottom) {
          this.map[y][x] = 'wall';
        }
      }
    }
    this.map[bottom][left + 3] = 'door';
    if (ZONES[kind].needs) {
      this.map[top + 1][left + 3] = kind === 'hall' ? this.hallNow().furniture : ZONES[kind].needs[0];
    }
    if (kind === 'prison') {
      this.map[top + 1][left + 1] = this.map[top + 1][left + 5] = 'bed';   // (room for three)
    }
    this.drawMap();   // (the room is there now: the shelter needs that)
    this[ZONES[kind].set](left + 1, top + 1, right - 1, bottom - 1, true, kind);
    return ZONES[kind].label + ' built at the screen centre';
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
    for (const body of this.bodies.filter((b) => b.alive === null)) {
      body.diedDay -= BURIAL.rotDays;
    }
  },

  // Lay every body (not one being carried) to rest at once, on free plots.
  devBuryAll() {
    let buried = 0;
    for (const body of this.bodies.filter((b) => b.carrierId === null && b.alive === null)) {
      const plot = this.freePlots()[0];
      if (!plot) {
        break;
      }
      this.buryBody(body, plot.x, plot.y, this.burialStyleNow());
      buried++;
    }
    return buried > 0 ? 'Laid ' + buried + ' to rest' : 'No body, or no free graveyard plot';
  },

  // ----- DEV TOOLS: GATHERINGS (see gathering.js) -----

  // A 6 x 5 gathering spot around the middle of the screen (only open ground is added).
  devGatherSpotHere() {
    const view = this.cameras.main.worldView;
    const x = Math.floor(view.centerX / TILE_SIZE);
    const y = Math.floor(view.centerY / TILE_SIZE);
    const before = Object.keys(this.gatherSpot).length;
    this.setGatherSpotArea(Math.max(0, x - 3), Math.max(0, y - 2),
      Math.min(MAP_WIDTH - 1, x + 2), Math.min(MAP_HEIGHT - 1, y + 2), true);
    const added = Object.keys(this.gatherSpot).length - before;
    return added > 0 ? 'Added ' + added + ' tiles to the gathering spot' : 'No open ground there';
  },

  // A feast right now (it ends at dusk, like any other).
  devFeastNow() {
    const line = this.callGathering('feast', 'the feast', null, true);
    return this.gathering ? 'The village gathers ' + this.gatherPlace().name : line;
  },

  // A funeral right now, for those buried lately; nobody? For those the
  // villagers are mourning.
  devFuneralNow() {
    if (this.awaitingFuneral.length === 0) {
      const names = this.villagers.flatMap((v) => v.memories.filter((m) => m.key === 'mourning').map((m) => m.about));
      new Set(names).forEach((name) => this.noteBuried(name));
    }
    if (this.awaitingFuneral.length === 0) {
      return 'Nobody to bury: use Village > Mourn 5 dead first';
    }
    return this.checkFuneral(true) ? 'Funeral of ' + this.gathering.about
      : 'Not now: something else is on today, it is past midday, or there is nowhere to gather';
  },

  // ----- DEV TOOLS: NATURE -----

  // Raise one more hill on open ground (maybe with an ore vein, see HILLS).
  devAddHill() {
    const added = this.raiseHills(1);   // stops after the first hill that fits
    return added > 0 ? 'Added a hill of ' + added + ' rocks' : 'No room for a hill';
  },

  // Every picked bush gets its berries back right now (as on the first
  // day of summer, see regrowBerries).
  devRegrowAll() {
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

  // Points for each project being worked on (all it still needs, with "finish").
  // Returns a note for the player, or nothing.
  devAddResearch(points, finish) {
    const active = this.activeProjects();
    if (active.length === 0) {
      return 'Pick something to research first (T)';
    }
    for (const key of active) {
      this.addResearch(key, finish ? Math.max(0, this.researchCost(key) - this.researchDone(key)) : points);
    }
    return null;
  },

  // Set what every villager knows (a list of keys of TECHS), with no
  // project and no progress.
  devSetKnown(keys) {
    for (const v of this.villagers) {
      v.knows = [...keys];
    }
    this.researchProjects = [];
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

  // The selected villagers, or everyone, mourn five people at once, as in a
  // plague: to test the limit on mourning ("most" in MOOD_CAUSES).
  devMourn() {
    for (const v of this.devTargets()) {
      for (const name of ['Ada', 'Bren', 'Cora', 'Dun', 'Edda']) {
        this.addMemory(v, 'mourning', name);
      }
    }
  },

  // A raid that takes captives, like the Vikings' (with its banner): to
  // test raiders grabbing villagers and carrying them off (see CAPTIVES).
  devCaptiveRaid() {
    if (this.raidOn()) {
      return 'A raid is already going on, or on its way';
    }
    this.startRaid({ captives: 2, who: 'Slavers' });
    return this.raidOn() ? null : 'No edge with a way to the stockpile';
  },

  // A raid seen from a watchtower arrives now, without the wait.
  devRaidArrives() {
    if (!this.raidComing) {
      return 'No raid on its way (build a watchtower, then start a raid)';
    }
    this.raidComing.timeLeft = 0;   // (on the next frame, see updateRaidComing)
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
      this.freeCaptive(fighter);   // (anyone being carried off is let go)
      fighter.dead = true;
      this.removeFighterShapes(fighter);
    }
    this.fighters = [];
    this.raid = null;
    this.raidComing = null;
    this.showEffects();
  },
});
