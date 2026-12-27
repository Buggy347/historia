// save-migrations.js - part of Historia (see DESIGN.md for how the files fit together).
//  The save version, and how to upgrade a save from an older version of the
//  game (SAVE_MIGRATIONS). Loaded right before save.js.

// ----- SAVING -----
// A save is plain data (numbers, text, lists), never Phaser objects. See
// ColonyScene.makeSaveData() for what's in it. If the format of a save
// changes, raise SAVE_VERSION and add a step to SAVE_MIGRATIONS (below), so
// old saves are upgraded when they're loaded instead of breaking.
const SAVE_VERSION = 59;

// MIGRATIONS: how to upgrade a save by one version. The step under 1
// turns a version 1 save into version 2, the step under 2 (later) turns
// 2 into 3, and so on. A save is upgraded one step at a time until it's
// the current version, so even a very old save gets every step it missed.
// Each step changes the plain save data in place. (The saved text itself
// stays as it was until the game is saved again.)
// Fields added before versions existed are still filled in where they're
// loaded ("older saves: ..." in create() and makeVillager()).
const SAVE_MIGRATIONS = {
  // 1 -> 2: saves now hold dateText and savedAt (for the Load list).
  1: (save) => {
    const c = save.calendar;
    if (save.dateText === undefined && c) {
      save.dateText = SEASONS[c.season] + ', Day ' + c.day + ', ' + formatYear(c.year);
    }
    if (save.savedAt === undefined) {
      save.savedAt = 0;   // unknown
    }
  },
  // 2 -> 3: knowledge moved from the whole village ("known") into each
  // villager's head ("knows"). Everyone gets what the village knew, so
  // nothing is lost. (Saves from before research had no "known": they get
  // the founding year's knowledge.)
  2: (save) => {
    let known = save.known;
    if (!Array.isArray(known)) {
      const era = ERAS[save.era] || ERAS[DEFAULT_ERA];
      // (Saves this old are all from France: Europe.)
      known = Object.keys(TECHS).filter((key) => placeValue(TECHS[key].knownFrom, 'europe') !== undefined
        && placeValue(TECHS[key].knownFrom, 'europe') <= era.startYear);
    }
    for (const v of save.villagers || []) {
      if (!Array.isArray(v.knows)) {
        v.knows = [...known];
      }
    }
    delete save.known;
  },
  // 3 -> 4: villagers can be taught (see research.js): learning points per tech.
  3: (save) => {
    for (const v of save.villagers || []) {
      if (!v.learning) {
        v.learning = {};
      }
    }
  },
  // 4 -> 5: a new tech, Milling and baking, known since long before any
  // founding year: everyone who knows anything knows it too (children who
  // know nothing yet stay that way).
  4: (save) => {
    for (const v of save.villagers || []) {
      if (Array.isArray(v.knows) && v.knows.length > 0 && !v.knows.includes('milling')) {
        v.knows.push('milling');
      }
    }
  },
  // 5 -> 6: rocks (mined for stone). Maps from before have none, so some
  // hills are raised on open ground when the game loads (see raiseHills, terrain.js).
  5: (save) => {
    save.addRocks = true;
  },
  // 6 -> 7: the chronicle (see chronicle.js). Older games start one with
  // "The chronicle begins", counted from today (see setupChronicle).
  6: (save) => {
    save.chronicle = [];
    save.chronicleStats = { foundedYear: save.calendar ? save.calendar.year : undefined };
  },
  // 7 -> 8: continents replace France. Every save from before was in
  // France (or one of its old regions): now Europe, which keeps France's
  // land, eras and history.
  7: (save) => {
    save.place = 'europe';
  },
  // 8 -> 9: the village has a name (picked on the start screen) and
  // villagers have surnames. Older villages get a name that fits their place
  // and founding era; their villagers keep their one name (no surname, see
  // makeVillager).
  8: (save) => {
    if (!save.villageName) {
      save.villageName = randomVillageName(save.place || DEFAULT_PLACE, save.era || DEFAULT_ERA);
    }
  },
  // 9 -> 10: iron ore is now in the rocks (ironRock in TILES) instead of a
  // lucky find when mining. Old maps keep their scattered rocks, and about
  // 1 in 7 of them get iron ore, so an old village isn't left without iron.
  9: (save) => {
    if (Array.isArray(save.map)) {
      save.map = save.map.map((line) => line.split('').map((letter) =>
        (letter === TILE_LETTERS.rock && Math.random() < 1 / 7 ? TILE_LETTERS.ironRock : letter)).join(''));
    }
  },
  // 10 -> 11: the village's stability (see politics.js). An old village
  // starts where its villagers' moods are, and with no village memories.
  10: (save) => {
    const moods = Array.isArray(save.villagers) ? save.villagers.map((v) => v.mood).filter((m) => typeof m === 'number') : [];
    if (typeof save.stability !== 'number') {
      save.stability = moods.length > 0 ? Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) : STABILITY.start;
    }
    if (!Array.isArray(save.villageMemories)) {
      save.villageMemories = [];
    }
  },
  // 11 -> 12: political power (see politics.js). An old village starts with none.
  11: (save) => {
    if (typeof save.power !== 'number') {
      save.power = POWER.start;
    }
  },
  // 12 -> 13: policies (see POLICIES). An old village has none in force.
  12: (save) => {
    if (!Array.isArray(save.policies)) {
      save.policies = [];
    }
  },
  // 13 -> 14: decisions (see DECISIONS). An old village can take them all now.
  13: (save) => {
    if (!save.decisionReady || typeof save.decisionReady !== 'object') {
      save.decisionReady = {};
    }
  },
  // 14 -> 15: villagers who left (see leaveVillage), counted in the
  // chronicle's summary. An old village: nobody has left.
  14: (save) => {
    if (save.chronicleStats && typeof save.chronicleStats.left !== 'number') {
      save.chronicleStats.left = 0;
    }
  },
  // 15 -> 16: bodies, graves and the graveyard (see burial.js). An old
  // village has none (its dead from before were never left lying).
  15: (save) => {
    if (!Array.isArray(save.bodies)) save.bodies = [];
    if (!Array.isArray(save.graves)) save.graves = [];
    if (!Array.isArray(save.graveyard)) save.graveyard = [];
    if (typeof save.nextBodyId !== 'number') save.nextBodyId = 1;
    if (save.chronicleStats && typeof save.chronicleStats.buried !== 'number') {
      save.chronicleStats.buried = 0;
    }
  },
  // 16 -> 17: beds can be turned (tileTurns, see tileTurn in map.js), and
  // banners on screen are saved (banners, see bannersToSave). An old save:
  // every bed the usual way, and no banners waiting.
  16: (save) => {
    if (!Array.isArray(save.tileTurns)) save.tileTurns = [];
    if (!Array.isArray(save.banners)) save.banners = [];
  },
  // 17 -> 18: chronicle entries have a kind (see CHRONICLE.kinds), for the
  // panel's filters. Old entries are all events.
  17: (save) => {
    for (const e of Array.isArray(save.chronicle) ? save.chronicle : []) {
      if (e && !e.kind) e.kind = 'event';
    }
  },
  // 18 -> 19: villagers away from home (see away.js), and raids that take
  // captives. Older saves: nobody away, no captives.
  18: (save) => {
    if (!Array.isArray(save.away)) save.away = [];
    if (save.raid && typeof save.raid.captives !== 'number') save.raid.captives = 0;
  },
  // 19 -> 20: the storyteller (see STORYTELLERS). Older saves play as
  // Steady (the chances they always had), with no quiet spell going on.
  19: (save) => {
    if (!STORYTELLERS[save.storyteller]) save.storyteller = DEFAULT_STORYTELLER;
    if (typeof save.quietUntil !== 'number') save.quietUntil = 0;
  },
  // 20 -> 21: villager traits (see TRAITS). Older saves: nothing to change,
  // villagers without traits get random ones in makeVillager.
  20: (save) => {},
  // 21 -> 22: village spirits (see SPIRITS). Older saves: none.
  21: (save) => {
    if (!Array.isArray(save.spirits)) save.spirits = [];
  },
  // 22 -> 23: the gain and use of each item per day (see STOCK_FLOW). Older
  // saves: nothing counted yet.
  22: (save) => {
    if (!save.stockFlow) save.stockFlow = { today: {}, days: [] };
  },
  // 23 -> 24: mood breaks (see MOOD_BREAKS). Older saves: nothing to change,
  // villagers without them get none in makeVillager.
  23: (save) => {},
  // 24 -> 25: the village's leader (see leader.js). Older saves: none, so a
  // succession starts when the game is loaded.
  24: (save) => {
    if (save.leader === undefined) save.leader = null;
  },
  // 25 -> 26: ideologies (see ideology.js). Older saves: none, so the village
  // starts with the one that fits best, and the leader's leaning is rolled.
  25: (save) => {},
  // 26 -> 27: plans numbered to be built first (see BUILD ORDER in
  // building.js). Older saves: none.
  26: (save) => {
    if (!Array.isArray(save.buildOrder)) save.buildOrder = [];
  },
  // 27 -> 28: raiders carry villagers off for real (see CAPTIVES in
  // combat.js). Older saves: nobody being carried, nobody taken yet.
  27: (save) => {
    if (save.raid) {
      if (!Array.isArray(save.raid.taken)) save.raid.taken = [];
      if (!Array.isArray(save.raid.lost)) save.raid.lost = [];
    }
  },
  // 28 -> 29: berries come back once a year, on the first day of summer
  // (see regrowBerries): the picked bushes' timers are dropped.
  28: (save) => {
    delete save.regrowing;
  },
  // 29 -> 30: policies come in groups, one in force per group, and the
  // decisions are gone (see POLICY_GROUPS). An old village keeps the first
  // of its policies in each group; the rest of each group is on its default
  // (see makeStability).
  29: (save) => {
    delete save.decisionReady;
    if (!save.policySince || typeof save.policySince !== 'object') save.policySince = {};
  },
  // 30 -> 31: chronicle entries in the chronicler's words (line, see
  // data/chronicle.js), with their year and season for the era's way of
  // dating, and the choice made. Old entries: the title as their line, and
  // the year and season read from their date ("Summer, Day 5, 1348 AD").
  30: (save) => {
    for (const e of Array.isArray(save.chronicle) ? save.chronicle : []) {
      if (!e) continue;
      if (!e.line) e.line = e.title;
      const m = /^(\w+), Day \d+, (\d+) (AD|BC)$/.exec(e.date || '');
      if (m && SEASONS.includes(m[1]) && typeof e.year !== 'number') {
        e.year = m[3] === 'BC' ? -Number(m[2]) : Number(m[2]);
        e.season = SEASONS.indexOf(m[1]);
      }
    }
  },
  // 31 -> 32: each villager has a trade (see TRADES), also those away.
  // Older villagers get a random one; the Trades policy group starts on the
  // ideology's default (see makeIdeology).
  31: (save) => {
    const keys = Object.keys(TRADES).filter((key) => !TRADES[key].tech);
    const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
      ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager).filter(Boolean) : [])];
    for (const v of all) {
      if (v && !TRADES[v.trade]) v.trade = keys[Math.floor(Math.random() * keys.length)];
    }
  },
  // 32 -> 33: merchants walk onto the map (fighters of the side 'traders',
  // with merchant, goods, rare and stayLeft). Older saves have none: nothing to change.
  32: () => {},
  // 33 -> 34: saves hold the settlement's tier (none: worked out from the headcount, see makeStability).
  33: () => {},
  // 34 -> 35: zones for a room's use (school..., see facilities.js): none yet.
  34: (save) => {
    if (!Array.isArray(save.useZones)) save.useZones = [];
  },
  // 35 -> 36: villagers have careLeft, a hospital treatment (none: 0 when missing).
  35: () => {},
  // 36 -> 37: the last church service (none: null when missing, see facilities.js).
  36: () => {},
  // 37 -> 38: piety, services held toward the Pious spirit (0 when missing, see facilities.js).
  37: () => {},
  // 38 -> 39: a calling, a main job and side jobs instead of one trade (see
  // work.js), also for those away. The old trade is both the calling and the
  // main job; the side jobs are picked after loading (see helpsOf).
  38: (save) => {
    const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
      ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager) : [])];
    for (const v of all) {
      if (v && !v.calling) v.calling = v.trade;
    }
  },
  // 39 -> 40: new techs, Drying and Salting. Villagers who know anything also
  // know these, if they were common in their place by the save's year.
  39: (save) => teachNewTechs(save, ['drying', 'salting']),
  // 40 -> 41: healing herbs (the first ones come up when the game loads, see
  // growHerbs) and Herbalism, known like the techs above. Remedies: none yet.
  40: (save) => {
    save.addHerbs = true;
    teachNewTechs(save, ['herbalism']);
  },
  // 41 -> 42: raids seen coming from a watchtower. An old save has none.
  41: (save) => {
    if (!save.raidComing) save.raidComing = null;
  },
  // 42 -> 43: new jobs, Smith, Scribe and Guard. Whoever did that work as a
  // Crafter or a Scholar (main or side job) goes on helping with it. Nobody
  // has kept watch yet (lastWatch: null when missing).
  42: (save) => {
    const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
      ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager) : [])];
    for (const v of all) {
      if (!v || !Array.isArray(v.helps)) continue;   // (none picked yet: see helpsOf)
      for (const [old, now] of [['craft', 'smith'], ['research', 'scribe']]) {
        if ((v.trade === old || v.helps.includes(old)) && !v.helps.includes(now)) v.helps.push(now);
      }
    }
  },
  // 43 -> 44: spreading fire (see makeBlaze in blaze.js): nothing burns when missing.
  43: () => {},
  // 44 -> 45: a save has the name the player gave it (saveName). None when
  // missing: the Load list shows the village's name.
  44: () => {},
  // 45 -> 46: a raid going on counts the villagers hit and killed, for its
  // last banner. An older save's raid starts counting now.
  45: (save) => {
    if (save.raid) {
      if (!Array.isArray(save.raid.hurt)) save.raid.hurt = [];
      if (!Array.isArray(save.raid.dead)) save.raid.dead = [];
    }
  },
  // 46 -> 47: the food that spoiled this season is counted. None yet.
  46: (save) => {
    if (!save.spoiled) save.spoiled = {};
  },
  // 47 -> 48: wild animals and hunting. The first herds come when it's loaded
  // (see makeAnimals), and whoever gathers (main or side job) helps with hunting.
  47: (save) => {
    save.addAnimals = true;
    const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
      ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager) : [])];
    for (const v of all) {
      if (!v || !Array.isArray(v.helps)) continue;   // (none picked yet: see helpsOf)
      if ((v.trade === 'gather' || v.helps.includes('gather')) && !v.helps.includes('hunt')) v.helps.push('hunt');
    }
  },
  // 48 -> 49: livestock. None yet (they come with merchants), no pasture; and
  // whoever farms (main or side job) helps with herding.
  48: (save) => {
    const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
      ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager) : [])];
    for (const v of all) {
      if (!v || !Array.isArray(v.helps)) continue;   // (none picked yet: see helpsOf)
      if ((v.trade === 'farm' || v.helps.includes('farm')) && !v.helps.includes('herd')) v.helps.push('herd');
    }
  },
  // 49 -> 50: a list of research projects instead of one.
  49: (save) => {
    save.researchProjects = save.researchCurrent ? [save.researchCurrent] : [];
    delete save.researchCurrent;
  },
  // 50 -> 51: the shelter. None marked yet.
  50: (save) => {
    save.shelter = null;
  },
  // 51 -> 52: how troubled the times are. None: worked out from the effects
  // going on (see makeTension).
  51: (save) => {
    save.tension = null;
  },
  // 52 -> 53: quests from messengers. None going on yet.
  52: (save) => {
    save.quests = [];
    save.nextQuestId = 1;
  },
  // 53 -> 54: feasts and funerals at a gathering spot (see gathering.js). None yet.
  53: (save) => {
    save.gatherSpot = [];
    save.gathering = null;
    save.awaitingFuneral = [];
    save.lastFuneral = null;
  },
  // 54 -> 55: raiders who fall alive, and prisoners (see prisoners.js). None yet.
  54: (save) => {
    for (const b of Array.isArray(save.bodies) ? save.bodies : []) {
      b.alive = null;
    }
    if (save.raid) {
      save.raid.fallen = 0;
    }
  },
  // 55 -> 56: stockpile areas that take only some goods. All take everything.
  55: (save) => {
    for (const t of Array.isArray(save.stockpile) ? save.stockpile : []) {
      t.kinds = null;
      t.first = false;
    }
  },
  // 56 -> 57: Earth Building, the tech for earth walls (they needed none
  // before), known like the techs above.
  56: (save) => teachNewTechs(save, ['earthBuilding']),
  // 57 -> 58: each place has its own farming year (climate in PLACES). The
  // crops already in the fields were sown for the old one: for a year, none die.
  57: (save) => {
    if ((save.place === 'africa' || save.place === 'southAmerica') && save.calendar) {
      save.cropsSafeUntil = dateNumber(save.calendar) + DAYS_PER_YEAR;
    }
  },
  // 58 -> 59: the policy Day of Rest became part of Holy Days, and only
  // services make a village Pious: days under Holy Days so far count as
  // services held (so with a place of worship it's soon there). New fields
  // get a default when missing: strikeQuietUntil, a pregnancy's father, a
  // prisoner's badDays.
  58: (save) => {
    if (Array.isArray(save.policies)) {
      const since = save.policySince && save.policySince.work;
      if (save.policies.includes('holyDays') && typeof since === 'number' && save.calendar) {
        const days = Math.max(0, dateNumber(save.calendar) - since);
        save.piety = Math.min(CHURCH.piousAfter - 1, Math.max(save.piety || 0, days));
      }
      save.policies = save.policies.map((key) => (key === 'dayOfRest' ? 'holyDays' : key));
    }
    delete save.policySince;
  },
};

// For a step that adds techs: villagers (also those away) who know anything
// learn those that were common in their place by the save's year.
function teachNewTechs(save, keys) {
  const place = save.place || DEFAULT_PLACE;
  const year = save.calendar && typeof save.calendar.year === 'number' ? save.calendar.year : ERAS[DEFAULT_ERA].startYear;
  const common = keys.filter((key) => {
    const from = placeValue(TECHS[key].knownFrom, place);
    return from !== undefined && from <= year;
  });
  const all = [...(Array.isArray(save.villagers) ? save.villagers : []),
    ...(Array.isArray(save.away) ? save.away.map((a) => a && a.villager) : [])];
  for (const v of all) {
    if (v && Array.isArray(v.knows) && v.knows.length > 0) {
      v.knows.push(...common.filter((key) => !v.knows.includes(key)));
    }
  }
}
