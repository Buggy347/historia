// save.js - part of Historia (see DESIGN.md for how the files fit together).
//  Saving and loading: where saves are kept, and turning the game into
//  plain data and back.

// ----- SAVING -----
// A save is plain data (numbers, text, lists), never Phaser objects. See
// ColonyScene.makeSaveData() for what's in it. If the format of a save
// changes, raise SAVE_VERSION and add a step to SAVE_MIGRATIONS (below), so
// old saves are upgraded when they're loaded instead of breaking.
const SAVE_VERSION = 44;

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
const SAVE_KEY = 'historia-save-1';   // the manual save slot (see SAVE_SLOTS)

// Each map tile is saved as one letter, so the whole map is just text.
// ('r' = a wall marked to be taken down. Older saves simply don't have any
// 'r' in them, so they still load the same, and SAVE_VERSION stays 1.)
// (Doors, step 32: 'd' door, 'o' door plan, 'v' wall that will become a door,
// 'x' door marked to be taken down. Again, older saves just don't have them.)
// The letters come from the "letter" of each entry in TILES (settings.js), so
// a new tile only needs its entry there. (Older saves just don't have the
// newer tiles in them.)
// A letter can be any one character (a sign or an accented letter too, so
// they never run out), as long as it's a single one: the map is read back
// one character at a time.
const TILE_LETTERS = {};
const LETTER_TILES = {};
for (const [kind, tile] of Object.entries(TILES)) {
  if (typeof tile.letter !== 'string' || tile.letter.length !== 1) {
    console.error('The tile ' + kind + ' needs a save letter of exactly one character, not ' + JSON.stringify(tile.letter));
  }
  if (LETTER_TILES[tile.letter] !== undefined) {
    console.error('Two tiles share the save letter ' + tile.letter + ': ' + LETTER_TILES[tile.letter] + ' and ' + kind);
  }
  TILE_LETTERS[kind] = tile.letter;
  LETTER_TILES[tile.letter] = kind;
}

// SAVE SLOTS: the manual slot (the Save button) and the autosave slots.
// Autosaves take turns (the oldest one is written over), so one bad write
// can never destroy every copy of a long game. The manual slot keeps the
// old key, so saves from before autosaves still load.
const SAVE_SLOTS = [{ key: 'manual', name: 'Saved game', storageKey: SAVE_KEY }];
for (let i = 1; i <= AUTOSAVE.slots; i++) {
  SAVE_SLOTS.push({ key: 'auto' + i, name: 'Autosave ' + i, storageKey: 'historia-autosave-' + i, auto: true });
}
function saveSlot(key) {
  return SAVE_SLOTS.find((s) => s.key === key) || SAVE_SLOTS[0];
}

// STORAGE: the only three functions that know WHERE a save is kept. Right
// now that's the browser's "local storage" (a small notebook the browser
// keeps for this page). When the game becomes an .exe, only these three need
// to change, to read and write a real file instead.
function writeSaveText(text, slotKey) {
  try {
    localStorage.setItem(saveSlot(slotKey).storageKey, text);
    return true;
  } catch (e) {
    return false;   // the browser refused (for example, storage is full or turned off)
  }
}
function readSaveText(slotKey) {
  try {
    return localStorage.getItem(saveSlot(slotKey).storageKey);   // null if there's no save
  } catch (e) {
    return null;
  }
}
function hasSave() {
  return SAVE_SLOTS.some((s) => readSaveText(s.key) !== null);
}

// SIZES: how big a save is (in letters of text), and all of them together.
function saveTextSize(slotKey) {
  const text = readSaveText(slotKey);
  return text === null ? 0 : text.length;
}
function totalSaveSize() {
  return SAVE_SLOTS.reduce((sum, s) => sum + saveTextSize(s.key), 0);
}
// A size as short text: "240 KB" or "1.2 MB".
function formatSize(size) {
  if (size < 1024 * 1024) {
    return Math.max(1, Math.round(size / 1024)) + ' KB';
  }
  return (size / (1024 * 1024)).toFixed(1) + ' MB';
}
// "Saves use 1.2 MB of about 5 MB" (the pause menu shows it).
function saveSizeText() {
  return 'Saves use ' + formatSize(totalSaveSize()) + ' of about ' + formatSize(SAVE_STORAGE.limit);
}
function savesNearlyFull() {
  return totalSaveSize() > SAVE_STORAGE.limit * SAVE_STORAGE.warnAt;
}

// Read a save and turn its text back into data. Returns { save: ... } if
// it worked, or { error: 'a message for the player' } if it didn't.
function readSaveData(slotKey) {
  const text = readSaveText(slotKey);
  if (text === null) {
    return { error: 'No saved game yet' };
  }
  let save;
  try {
    save = JSON.parse(text);
  } catch (e) {
    return { error: 'The saved game is damaged' };
  }
  if (!save || typeof save.version !== 'number' || !Array.isArray(save.map)) {
    return { error: 'The saved game is damaged' };
  }
  if (save.version > SAVE_VERSION) {
    return { error: 'This save is from a newer version of the game' };
  }
  return upgradeSave(save);
}

// Upgrade an old save to SAVE_VERSION, one step at a time (see
// SAVE_MIGRATIONS). Returns { save } or { error }.
function upgradeSave(save) {
  const from = save.version;
  try {
    while (save.version < SAVE_VERSION) {
      const step = SAVE_MIGRATIONS[save.version];
      if (!step) {
        return { error: 'This save is too old to upgrade (version ' + save.version + ')' };
      }
      step(save);
      save.version += 1;
    }
  } catch (e) {
    console.error('Upgrading the save from version ' + from + ' failed:', e);
    return { error: 'This save could not be upgraded' };
  }
  if (from < SAVE_VERSION) {
    save.upgradedFrom = from;   // shown in the Load list
  }
  cleanSave(save);
  return { save: save };
}

// After the migrations: drop anything the game no longer knows (a disease,
// job, recipe, tile... that was renamed or removed), so loading never
// crashes. What was dropped is listed in the console (F12).
function cleanSave(save) {
  const dropped = [];
  const drop = (what) => dropped.push(what);

  // The map: an unknown letter becomes grass. A map of another size (an
  // older or broken save) is cut or filled with grass to MAP_WIDTH x
  // MAP_HEIGHT, so every tile exists.
  if (Array.isArray(save.map)) {
    if (save.map.length !== MAP_HEIGHT || save.map.some((line) => String(line).length !== MAP_WIDTH)) {
      drop('map size ' + (save.map[0] || '').length + ' x ' + save.map.length + ', fitted to ' + MAP_WIDTH + ' x ' + MAP_HEIGHT);
    }
    const lines = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      const line = String(save.map[y] || '').slice(0, MAP_WIDTH).padEnd(MAP_WIDTH, TILE_LETTERS.grass);
      lines.push(line.split('').map((letter) => {
        if (LETTER_TILES[letter] !== undefined) return letter;
        drop('map letter ' + letter);
        return TILE_LETTERS.grass;
      }).join(''));
    }
    save.map = lines;
  }

  // The stockpile: unknown items (a book of a renamed tech, too).
  // (Old names like food and seeds are renamed first, see renamedItems.)
  const renamed = ColonyScene.prototype.renamedItems;
  if (save.stock) {
    save.stock = renamed(save.stock);
    for (const key of Object.keys(save.stock)) {
      if (!ITEMS[key]) { drop('item ' + key); delete save.stock[key]; }
    }
  }
  if (Array.isArray(save.growing)) {
    save.growing = save.growing.filter((g) => PLANTS[g.plant] || (drop('plant ' + g.plant), false));
  }

  for (const v of save.villagers || []) {
    const who = v.name + ': ';
    if (v.sickness && !DISEASES[v.sickness.disease]) {
      drop(who + 'disease ' + v.sickness.disease);
      v.sickness = null;
    }
    if (Array.isArray(v.immune)) v.immune = v.immune.filter((d) => DISEASES[d]);
    if (Array.isArray(v.traits)) v.traits = v.traits.filter((t) => TRAITS[t] || (drop(who + 'trait ' + t), false));
    if (Array.isArray(v.memories)) v.memories = v.memories.filter((m) => MOOD_CAUSES[m.key]);
    if (v.job && (!JOBS[v.job.type] || (v.job.tech && !TECHS[v.job.tech]) || (v.job.item && !ITEMS[v.job.item]))) {
      drop(who + 'job ' + v.job.type);
      v.job = null;
      v.path = [];
    }
    if (v.craftTarget && v.craftTarget.recipe && !RECIPES[v.craftTarget.recipe]) {
      drop(who + 'recipe ' + v.craftTarget.recipe);
      v.craftTarget = null;
      v.path = [];
    }
    if (v.buryTarget && !BURIAL_STYLES[v.buryTarget.style]) {
      drop(who + 'burial style ' + v.buryTarget.style);   // (the body is put down, see moveCarriedBodies)
      v.buryTarget = null;
      v.job = null;
      v.path = [];
    }
    if (v.carried) {
      v.carried = renamed(v.carried);
      for (const key of Object.keys(v.carried)) {
        if (!ITEMS[key]) { drop(who + 'carried ' + key); delete v.carried[key]; }
      }
    }
    if (Array.isArray(v.queue)) {
      v.queue = v.queue.filter((o) => o.type === 'move' || JOBS[o.type] || (drop(who + 'order ' + o.type), false));
    }
  }

  if (dropped.length > 0) {
    console.warn('Loading: dropped things the game no longer knows:', dropped);
  }
}

// What's in each slot, for the Load lists: [{ key, name, ok, text, savedAt, size }].
// "text" is the game date and the real time it was saved, or why it can't
// be loaded. (This reads every save in full. Fine while saves are small;
// see the IndexedDB to-do in DESIGN.md.)
function saveSlotInfo() {
  return SAVE_SLOTS.map((slot) => {
    const result = readSaveData(slot.key);
    if (result.error) {
      return { key: slot.key, name: slot.name, ok: false, text: result.error, savedAt: 0, size: 0 };
    }
    const save = result.save;
    const when = save.savedAt ? new Date(save.savedAt).toLocaleString() : 'saved earlier';
    const upgraded = save.upgradedFrom ? '  ·  old save (v' + save.upgradedFrom + ')' : '';
    return { key: slot.key, name: slot.name, ok: true, savedAt: save.savedAt || 0, size: saveTextSize(slot.key),
      text: (save.dateText ? save.dateText + '  ·  ' : '') + when + upgraded };
  });
}

// The autosave slot to write next: an empty or broken one, else the oldest.
// Only peeks at each save's time (savedAt, near the start of the text),
// without reading the whole save, so it stays quick as saves grow.
function nextAutosaveSlot() {
  const autos = SAVE_SLOTS.filter((slot) => slot.auto).map((slot) => {
    const text = readSaveText(slot.key);
    const found = text ? /"savedAt":(\d+)/.exec(text) : null;
    const broken = !text || text.charAt(0) !== '{' || text.charAt(text.length - 1) !== '}';
    return { key: slot.key, free: broken, savedAt: found ? Number(found[1]) : 0 };
  });
  const free = autos.find((s) => s.free);
  if (free) return free.key;
  return autos.reduce((a, b) => (b.savedAt < a.savedAt ? b : a)).key;
}

Object.assign(ColonyScene.prototype, {

  // ----- SAVE AND LOAD -----
  // One villager as plain data (for a save, and for a villager sent away,
  // see away.js): what makeVillager needs to make them again.
  villagerData(v) {
    const tile = (t) => (t ? { x: t.x, y: t.y } : null);
    return {
      id: v.id, name: v.name, color: v.color,
      firstName: v.firstName, surname: v.surname,   // (older saves: only name)
      sex: v.sex, born: { ...v.born },   // see family.js (older saves: none)
      partnerId: v.partnerId,            // their partner, by id (older saves: single)
      pregnant: v.pregnant ? { ...v.pregnant } : null,   // (older saves: none)
      parentIds: [...v.parentIds], parentNames: [...v.parentNames],
      tileX: v.tileX, tileY: v.tileY,
      food: v.food, health: v.health,
      rest: v.rest,   // see sleep.js (older saves: none, they start rested)
      warmth: v.warmth,   // see warmth.js (older saves: none, they start warm)
      mood: v.mood, memories: v.memories.map((m) => ({ ...m })),   // see mood.js (older saves: none)
      bleeding: v.bleeding, bleedTime: v.bleedTime, bandaged: v.bandaged,   // (older saves: none)
      careLeft: v.careLeft || 0,   // a hospital treatment (version 35 saves: none)
      herbsLeft: v.herbsLeft || 0,   // a herbal remedy (version 40 saves: none)
      sickness: v.sickness ? { ...v.sickness } : null, immune: [...v.immune],   // (older saves: none)
      traits: [...v.traits],   // see TRAITS (older saves: rolled when loaded)
      trade: v.trade,   // their main job, see TRADES (version 31 saves: rolled)
      calling: v.calling, helps: v.helps ? [...v.helps] : null, offCallingSince: v.offCallingSince,   // see work.js (version 38 saves: from trade)
      moodBreak: v.moodBreak ? { ...v.moodBreak } : null, breakCooldown: v.breakCooldown,   // see mood.js (older saves: none)
      knows: [...v.knows],   // the techs they know (see research.js; version 2 saves: the village's)
      learning: { ...v.learning },   // learning points per tech being taught (version 3 saves: none)
      carried: { ...v.carried },   // (older saves: carrying and carryingWood)
      hasOrder: v.hasOrder, orderTarget: tile(v.orderTarget),
      path: v.path.map(tile),
      job: v.job ? { type: v.job.type, x: v.job.x, y: v.job.y, patientId: v.job.patientId,
        learnerId: v.job.learnerId, tech: v.job.tech,   // (a lesson: who, and which tech)
        item: v.job.item, duration: v.job.duration } : null,   // (writing or reading: which copy, how long)
      buildTarget: tile(v.buildTarget),
      plantTarget: tile(v.plantTarget),
      // Grinding or baking (see crafting.js): the station, the recipe and
      // what they took from the stockpile for it. Older saves: none.
      // (Or wood for a fire: fuel true, n = how much, see warmth.js.)
      craftTarget: v.craftTarget ? { x: v.craftTarget.x, y: v.craftTarget.y, recipe: v.craftTarget.recipe,
        fuel: v.craftTarget.fuel, n: v.craftTarget.n,
        took: v.craftTarget.took ? { ...v.craftTarget.took } : null } : null,
      // A burial (see burial.js): the body (an id), the plot and the style. Version 15 saves: none.
      buryTarget: v.buryTarget ? { bodyId: v.buryTarget.bodyId, x: v.buryTarget.x, y: v.buryTarget.y,
        style: v.buryTarget.style } : null,
      queue: v.queue.map((o) => ({ type: o.type, x: o.x, y: o.y })),
      bed: tile(v.bed),        // their own bed, see rooms.js (older saves: none, they take a free one)
      held: v.held === true,   // stopped with the Stop button (older saves: not stopped)
      drafted: v.drafted === true,          // drafted to fight (older saves: not drafted)
      attackTargetId: v.attackTargetId,     // the enemy they were sent after (an id), or null
      weapon: v.weapon,                     // the weapon item they hold, or null (older saves: none)
      facing: v.facing ? { dx: v.facing.dx, dy: v.facing.dy } : { dx: 0, dy: 1 },   // which way they look
    };
  },

  // Make a snapshot of the game as plain data: only numbers, text, true/false,
  // lists and simple objects, never Phaser objects. Anything that points at
  // something else is saved as an ID: villagers by their id number, tiles by
  // their x and y.
  makeSaveData() {
    const cam = this.cameras.main;
    return {
      version: SAVE_VERSION,
      place: this.registry.get('place') || DEFAULT_PLACE,
      era: this.registry.get('era') || DEFAULT_ERA,
      storyteller: this.storytellerKey,   // (see STORYTELLERS; version 19 saves: Steady)
      quietUntil: this.quietUntil,   // the day a quiet spell ends (see checkEvents)
      villageName: this.villageName,   // (older saves: one is made up, see SAVE_MIGRATIONS)
      // The map as 60 lines of 80 letters (see TILE_LETTERS).
      map: this.map.map((row) => row.map((kind) => TILE_LETTERS[kind]).join('')),
      // What the stockpile holds: { food: 12, wood: 3, seeds: 0 } (see ITEMS).
      // (Older saves have storedFood, wood and seeds instead: see create().)
      stock: { ...this.stock },
      growing: this.growing.map((g) => ({ x: g.x, y: g.y, plant: g.plant, timeLeft: g.timeLeft })),
      // Fields (see farming.js): [{ x, y, crop: 'barley', sown: true, growth: 5, soil: 80, last: 'wheat', next: null }]. Older saves: none.
      fields: Object.keys(this.fields).map((key) => {
        const [x, y] = key.split(',').map(Number);
        const f = this.fields[key];
        return { x: x, y: y, crop: f.crop, sown: f.sown, growth: f.growth, soil: f.soil, last: f.last, next: f.next || null };
      }),
      // For the Load lists only: when it was saved, in real time and game time.
      savedAt: Date.now(),
      dateText: this.dateText(),
      calendar: {
        day: this.calendar.day, season: this.calendar.season,
        year: this.calendar.year, timeToday: this.calendar.timeToday,
      },
      harvest: this.harvest,
      lastSpeed: this.lastSpeed,
      gameOver: this.gameOver,
      sicknessTimer: this.sicknessTimer,
      nextVillagerId: this.nextVillagerId,
      // Only the living (the dead are already off the list), in panel order.
      villagers: this.villagers.map((v) => this.villagerData(v)),
      // Villagers away from home (see away.js): [{ villager, kind, back, fate }],
      // each villager as plain data like the ones above. Version 18 saves: none.
      away: this.away.map((e) => JSON.parse(JSON.stringify(e))),
      // Fighters (raiders...), see combat.js. Older saves have none.
      fighters: this.fighters.map((f) => ({
        id: f.id, side: f.side, name: f.name, health: f.health, weapon: f.weapon,
        tileX: f.tileX, tileY: f.tileY,
        facing: { dx: f.facing.dx, dy: f.facing.dy },
        goal: f.goal, fleeing: f.fleeing, loot: { ...f.loot },   // (older saves: fight, no loot)
        captiveId: f.captiveId,   // the villager they carry off, by id (version 27 saves: none)
        // A merchant's kind, goods, rare good and time left (see merchants.js; version 32 saves: none).
        ...(f.merchant ? { merchant: f.merchant, goods: { ...f.goods }, rare: f.rare ? { ...f.rare } : null, stayLeft: f.stayLeft } : {}),
      })),
      // A raid going on: { killed, escaped, stolen, captives }, or null.
      eventsDone: [...this.eventsDone],   // one-off events that already happened
      // The chronicle (see chronicle.js): [{ date, year, season, title, text, kind, line, chosen }], and the run's numbers.
      chronicle: this.chronicle.map((e) => ({ date: e.date, year: e.year, season: e.season, title: e.title, text: e.text,
        kind: e.kind, line: e.line, ...(e.chosen ? { chosen: e.chosen } : {}) })),
      chronicleStats: { ...this.chronicleStats, firstBuilt: { ...this.chronicleStats.firstBuilt } },
      eventsPending: this.eventsPending === true,   // today's events still to come (an autosave, see nextDay)
      // Effects going on (see EFFECTS): [{ key: 'warNearby', until: a day number }]. Older saves: none.
      effects: this.effects.map((e) => ({ key: e.key, until: e.until })),
      // The village's stability and its memories, like "raided" (see politics.js). Version 10 saves: none.
      stability: this.stability,
      villageMemories: this.villageMemories.map((m) => ({ key: m.key, until: m.until })),
      // Political power (see politics.js). Version 11 saves: none.
      power: this.power,
      // The settlement's tier: a key of SETTLEMENT.tiers. Version 33 saves: none.
      settlement: this.settlement,
      // The policies in force: keys of POLICIES, one per group (version 29 saves: any number).
      policies: [...this.policies],
      // The day each group's policy was adopted (see checkPolicySpirits). Version 29 saves: none.
      policySince: { ...this.policySince },
      // Village spirits: [{ key, until: a day number or null (for good) }]. Version 21 saves: none.
      spirits: this.spirits.map((s) => ({ key: s.key, until: s.until })),
      // The leader: { id, name, traits, since } or null, and the last one's id (for an heir). Version 24 saves: none.
      leader: this.leader ? { id: this.leader.id, name: this.leader.name, traits: [...this.leader.traits], since: this.leader.since,
        leaning: this.leader.leaning || null } : null,
      // The ideology (a key of IDEOLOGIES), the support of each (%), and the
      // day each can be promoted again. Version 25 saves: none.
      ideology: this.ideology,
      ideologySupport: { ...this.ideologySupport },
      ideologyPromoteReady: { ...this.ideologyPromoteReady },
      lastLeaderId: this.lastLeaderId == null ? null : this.lastLeaderId,
      // The gain and use of each item per day: { today, days } (see stockpile.js). Version 22 saves: none.
      stockFlow: JSON.parse(JSON.stringify(this.stockFlow)),
      // Research (see research.js): the project, points per tech. (What's
      // known is with each villager, "knows". Version 2 saves had "known",
      // the whole village's: see SAVE_MIGRATIONS.)
      researchCurrent: this.researchCurrent,
      researchProgress: { ...this.researchProgress },
      hearthFuel: { ...this.hearthFuel },   // wood in each hearth and campfire, { "x,y": 4.5 } (see warmth.js). Older saves: none.
      // A fire out of hand (see makeBlaze in blaze.js). Version 43 saves: none.
      blaze: { tiles: { ...this.blaze.tiles }, burned: { ...this.blaze.burned }, village: this.blaze.village },
      craftKeep: { ...this.craftKeep },   // stock targets per recipe (see crafting.js). Older saves: the defaults.
      raid: this.raid ? { killed: this.raid.killed, escaped: this.raid.escaped, stolen: { ...this.raid.stolen },
        captives: this.raid.captives || 0,   // (version 18 saves: no captives)
        taken: [...this.raid.taken], lost: [...this.raid.lost] } : null,   // who was carried off, and the knowledge with them (see CAPTIVES)
      // A raid seen from a watchtower, on its way: { who, count, captives, x, y, timeLeft }, or null.
      raidComing: this.raidComing ? { ...this.raidComing } : null,
      lastWatch: this.lastWatch,   // when a guard last kept watch (a day number with a fraction), or null. Version 42 saves: none.
      // Damaged walls and doors: [{ x, y, family: 'wall', damage: 40 }]. Older saves: none.
      tileDamage: Object.keys(this.tileDamage).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, family: this.tileDamage[key].family, damage: this.tileDamage[key].damage };
      }),
      selectedIds: this.selection.map((v) => v.id),   // (older saves: selectedId, just one)
      followingId: this.following ? this.following.id : null,
      // In view terms (see the loading in colony-scene.js): the same on any screen.
      camera: {
        scrollX: cam.scrollX + cam.width / 2 - VIEW_WIDTH / 2,
        scrollY: cam.scrollY + cam.height / 2 - VIEW_HEIGHT / 2,
        zoom: this.viewZoom(),
      },
      // The stockpile tiles: [{ x: 39, y: 29 }, ...] (older saves: the 3 x 3 square).
      stockpile: this.stockpileTiles().map((t) => ({ x: t.x, y: t.y })),
      // Burials (see burial.js). Version 15 saves: none.
      // Bodies waiting to be laid to rest (a carried one at its carrier's tile,
      // with the carrier's id): [{ id, name, side, color, x, y, diedDay, ... }].
      bodies: this.bodies.map((b) => ({
        id: b.id, name: b.name, side: b.side, color: b.color, x: b.x, y: b.y,
        diedDay: b.diedDay, diedText: b.diedText, cause: b.cause, disease: b.disease,
        bornYear: b.bornYear, carrierId: b.carrierId,
      })),
      nextBodyId: this.nextBodyId,
      // Who lies in each grave: [{ x, y, name, bornYear, died, cause, style, raider }].
      graves: Object.keys(this.graves).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, ...this.graves[key] };
      }),
      // The graveyard zone's tiles: [{ x, y }].
      // Zones for a room's use (see facilities.js): [{ x, y, kind }]. Version 34 saves: none.
      service: this.service ? { day: this.service.day, tier: this.service.tier } : null,   // the last church service (version 36 saves: none)
      piety: this.piety,   // services toward the Pious spirit (version 37 saves: none)
      useZones: Object.keys(this.useZones).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, kind: this.useZones[key] };
      }),
      graveyard: Object.keys(this.graveyard).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y };
      }),
      // Trees and bushes marked in the Actions panel, by tile:
      // [{ x: 12, y: 30, kind: 'gather' }, { x: 14, y: 30, kind: 'clear' }, ...].
      gatherMarks: Object.keys(this.gatherMarks).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, kind: this.gatherMarks[key] };
      }),
      // Beds turned by the player: [{ x, y, turns }] (only tiles that still
      // turn that way, see tileTurn in map.js). Version 16 saves: none.
      tileTurns: Object.keys(this.tileTurns).map((key) => {
        const [x, y] = key.split(',').map(Number);
        return { x: x, y: y, turns: this.tileTurns[key] };
      }).filter((t) => {
        const tile = this.tileInfo(t.x, t.y);
        return t.turns && tile && (tile.turns || (tile.like && TILES[tile.like].turns)) === 'player';
      }),
      // Plans numbered to be built first: [{ x, y }], number 1 first (see
      // BUILD ORDER in building.js). Version 26 saves: none.
      buildOrder: this.buildOrderNow().map((t) => ({ x: t.x, y: t.y })),
      // Banners showing or waiting (questions too), as plain data:
      // [{ title, text, final, ask }] (see bannersToSave). Version 16 saves: none.
      banners: this.scene.get('UI').bannersToSave(),
    };
  },

  // Save button: snapshot -> text -> storage.
  saveGame() {
    const ui = this.scene.get('UI');
    if (this.gameOver) {
      ui.showNote('Nothing to save: the village is gone');
      return;
    }
    const ok = this.writeSave('manual');
    if (ok) {
      ui.showNote(savesNearlyFull() ? 'Game saved, but saves are nearly full (' + saveSizeText() + ')' : 'Game saved');
    } else {
      ui.showNote('Could not save: your earlier save is still there');
    }
    ui.saveFailed = !ok;   // the pause menu shows a warning
    return ok;
  },

  // Write the game into a slot. Returns false if the browser refused.
  // (The dev tools can make the next write fail, to test the warnings.)
  writeSave(slotKey) {
    if (this.devFailNextSave) {
      this.devFailNextSave = false;
      return false;
    }
    return writeSaveText(JSON.stringify(this.makeSaveData()), slotKey);
  },

  // Autosave (every AUTOSAVE.everyDays game days, from nextDay): into the
  // oldest autosave slot, so the others stay safe.
  autosave() {
    if (this.gameOver || AUTOSAVE.slots <= 0) {
      return;
    }
    const ok = this.writeSave(nextAutosaveSlot());
    if (ok) {
      this.scene.get('UI').showNote(savesNearlyFull() ? 'Autosaved, but saves are nearly full (' + saveSizeText() + ')' : 'Autosaved');
    } else {
      // A banner, not just a note: the player must know their game isn't safe.
      this.showEvent('Autosave failed',
        'The browser refused to save the game. Its storage may be full ('
        + saveSizeText() + ').\n\nYour earlier saves are still there. Try Save in the menu (Esc).');
    }
  },

  // Load a slot ('manual', 'auto1'...): storage -> text -> data, then
  // restart this scene with it, so create() builds everything from the save.
  loadGame(slotKey) {
    const result = readSaveData(slotKey);
    if (result.error) {
      this.scene.get('UI').showNote(result.error);
      return;
    }
    this.scene.stop('UI');                       // create() starts it again
    this.scene.restart({ save: result.save });
  },

  // Turn the saved letters back into the map grid.
  mapFromLetters(lines) {
    return lines.map((line) => line.split('').map((letter) => LETTER_TILES[letter]));
  },
});
