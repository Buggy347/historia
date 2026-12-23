// save.js - part of Historia (see DESIGN.md for how the files fit together).
//  Saving and loading: where saves are kept, and turning the game into
//  plain data and back. (The save version and upgrading old saves:
//  save-migrations.js.)

const SAVE_KEY = 'historia-save-1';   // the first manual save slot (see SAVE_SLOTS)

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

// SAVE SLOTS: the manual slots (the Save page, each with a name the player
// gives it: saveName in the save) and the autosave slots.
// Autosaves take turns (the oldest one is written over), so one bad write
// can never destroy every copy of a long game. The first manual slot keeps
// the old key, so saves from before autosaves still load.
const SAVE_SLOTS = [{ key: 'manual', name: 'Saved Game', storageKey: SAVE_KEY }];
for (let i = 2; i <= SAVE_GAMES.slots; i++) {
  SAVE_SLOTS.push({ key: 'manual' + i, name: 'Saved Game ' + i, storageKey: 'historia-save-slot-' + i });
}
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

  if (Array.isArray(save.animals)) {
    save.animals = save.animals.filter((a) => a && (ANIMALS[a.kind] || LIVESTOCK[a.kind] || (drop('animal ' + a.kind), false)));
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
    if (v.buryTarget && !v.buryTarget.prison && !BURIAL_STYLES[v.buryTarget.style]) {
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

// What's in each slot, for the Save and Load lists: [{ key, auto, empty, ok,
// name, saveName, villageName, text, savedAt, size }]. "name" is the player's
// name for it (or "Autosave 1"), with the village's name if that's another;
// "text" is the game date and the real time it was saved, or why it can't
// be loaded. (This reads every save in full. Fine while saves are small;
// see the IndexedDB to-do in DESIGN.md.)
function saveSlotInfo() {
  return SAVE_SLOTS.map((slot) => {
    const result = readSaveData(slot.key);
    if (result.error) {
      return { key: slot.key, auto: !!slot.auto, empty: readSaveText(slot.key) === null, ok: false, name: slot.name,
        saveName: null, villageName: null, text: result.error, savedAt: 0, size: 0 };
    }
    const save = result.save;
    const size = saveTextSize(slot.key);
    const when = save.savedAt
      ? new Date(save.savedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'saved earlier';
    const village = typeof save.villageName === 'string' ? save.villageName : '';
    const own = slot.auto ? slot.name : typeof save.saveName === 'string' && save.saveName ? save.saveName : village || slot.name;
    return { key: slot.key, auto: !!slot.auto, empty: false, ok: true,
      name: own + (village && village !== own ? '  ·  ' + village : ''),
      saveName: save.saveName || null, villageName: village, savedAt: save.savedAt || 0, size: size,
      text: [save.dateText, when, formatSize(size), save.upgradedFrom ? 'v' + save.upgradedFrom : ''].filter((t) => t).join('  ·  ') };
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
        item: v.job.item, duration: v.job.duration,   // (writing or reading: which copy, how long)
        animalId: v.job.animalId } : null,   // (hunting, herding: which animal)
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
        style: v.buryTarget.style, prison: v.buryTarget.prison } : null,   // (prison: a fallen raider to a prison bed)
      herdTarget: v.herdTarget ? { ...v.herdTarget } : null,   // the animal of ours they work with (see herding.js). Version 48 saves: none.
      huntTargetId: v.huntTargetId,   // the animal they hunt, by id (see hunting.js). Version 47 saves: none.
      queue: v.queue.map((o) => ({ type: o.type, x: o.x, y: o.y })),
      bed: tile(v.bed),        // their own bed, see rooms.js (older saves: none, they take a free one)
      guest: v.guest, guestLeaving: v.guestLeaving,   // a guest: their quest's id (see quests.js). Version 52 saves: none.
      prisoner: v.prisoner ? { ...v.prisoner } : null,   // (see prisoners.js). Version 54 saves: none.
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
  // their x and y. saveName: the player's name for this save (autosaves: none).
  makeSaveData(saveName) {
    const cam = this.cameras.main;
    return {
      version: SAVE_VERSION,
      saveName: saveName || null,   // for the Save and Load lists only (version 44 saves: none)
      place: this.registry.get('place') || DEFAULT_PLACE,
      era: this.registry.get('era') || DEFAULT_ERA,
      storyteller: this.storytellerKey,   // (see STORYTELLERS; version 19 saves: Steady)
      spoiled: { ...this.spoiled },   // food spoiled so far this season (see noteSpoiled). Version 46 saves: none.
      quietUntil: this.quietUntil,   // the day a quiet spell ends (see checkEvents)
      villageName: this.villageName,   // (older saves: one is made up, see SAVE_MIGRATIONS)
      // The map as 60 lines of 80 letters (see TILE_LETTERS).
      map: this.map.map((row) => row.map((kind) => TILE_LETTERS[kind]).join('')),
      // What the stockpile holds: { food: 12, wood: 3, seeds: 0 } (see ITEMS).
      // (Older saves have storedFood, wood and seeds instead: see create().)
      stock: { ...this.stock },
      growing: this.growing.map((g) => ({ x: g.x, y: g.y, plant: g.plant, timeLeft: g.timeLeft })),
      // Fields (see farming.js): [{ x, y, crop: 'barley', sown: true, growth: 5, soil: 80, last: 'wheat', next: null }]. Older saves: none.
      cropsSafeUntil: this.cropsSafeUntil,   // (version 57 saves: see SAVE_MIGRATIONS)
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
      // Wild animals and carcasses (see animals.js): [{ id, kind, herd, tileX, tileY, health, marked, dead, diedDay }]. Version 47 saves: none.
      // (Livestock too, with born, ready, hungry, strayDay and homing. Version 48 saves: none.)
      animals: this.animalsToSave(),
      // The pasture's tiles [{ x, y }], how many to keep of each kind, and until when
      // a new village's animals need no pasture (see livestock.js). Version 48 saves: none.
      pasture: this.pastureToSave(),
      livestockKeep: { ...this.livestockKeep },
      freeGrazeUntil: this.freeGrazeUntil,
      // A raid going on: { killed, escaped, stolen, captives }, or null.
      eventsDone: [...this.eventsDone],   // one-off events that already happened
      // The chronicle (see chronicle.js): [{ date, year, season, title, text, kind, line, chosen }], and the run's numbers.
      chronicle: this.chronicle.map((e) => ({ date: e.date, year: e.year, season: e.season, title: e.title, text: e.text,
        kind: e.kind, line: e.line, ...(e.chosen ? { chosen: e.chosen } : {}) })),
      chronicleStats: { ...this.chronicleStats, firstBuilt: { ...this.chronicleStats.firstBuilt } },
      eventsPending: this.eventsPending === true,   // today's events still to come (an autosave, see nextDay)
      // Effects going on (see EFFECTS): [{ key: 'warNearby', until: a day number }]. Older saves: none.
      effects: this.effects.map((e) => ({ key: e.key, until: e.until })),
      // The gathering spot, today's gathering, and who gets a funeral (see gathering.js). Version 53 saves: none.
      ...this.gatheringToSave(),
      // Quests going on (see quests.js): [{ id, key, title, until, ... }], and the next one's id. Version 52 saves: none.
      quests: this.quests.map((q) => JSON.parse(JSON.stringify(q))),
      nextQuestId: this.nextQuestId,
      tension: this.tension,   // how troubled the times are, 0 to 100 (see tension.js). Version 51 saves: none.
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
      // Research (see research.js): the projects, points per tech. (What's
      // known is with each villager, "knows". Version 2 saves had "known",
      // the whole village's: see SAVE_MIGRATIONS.)
      researchProjects: [...this.researchProjects],   // (version 49 saves: researchCurrent, just one)
      researchProgress: { ...this.researchProgress },
      hearthFuel: { ...this.hearthFuel },   // wood in each hearth and campfire, { "x,y": 4.5 } (see warmth.js). Older saves: none.
      // A fire out of hand (see makeBlaze in blaze.js). Version 43 saves: none.
      blaze: { tiles: { ...this.blaze.tiles }, burned: { ...this.blaze.burned }, village: this.blaze.village },
      craftKeep: { ...this.craftKeep },   // stock targets per recipe (see crafting.js). Older saves: the defaults.
      raid: this.raid ? { killed: this.raid.killed, fallen: this.raid.fallen, escaped: this.raid.escaped, stolen: { ...this.raid.stolen },
        captives: this.raid.captives || 0,   // (version 18 saves: no captives)
        taken: [...this.raid.taken], lost: [...this.raid.lost],   // who was carried off, and the knowledge with them (see CAPTIVES)
        hurt: [...this.raid.hurt], dead: [...this.raid.dead] } : null,   // villagers hit (ids) and killed (names). Version 45 saves: none.
      // A raid seen from a watchtower, on its way: { who, count, captives, x, y, timeLeft, event }, or null.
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
      // kinds: what a tile takes (keys of STOCK_KINDS), null = everything;
      // first: filled first. Version 55 saves: neither.
      stockpile: this.stockpileTiles().map((t) => {
        const s = this.stockpileZone[t.x + ',' + t.y];
        return { x: t.x, y: t.y, kinds: s.kinds.length < ALL_STOCK_KINDS.length ? [...s.kinds] : null, first: s.first };
      }),
      // Burials (see burial.js). Version 15 saves: none.
      // Bodies waiting to be laid to rest (a carried one at its carrier's tile,
      // with the carrier's id): [{ id, name, side, color, x, y, diedDay, ... }].
      bodies: this.bodies.map((b) => ({
        id: b.id, name: b.name, side: b.side, color: b.color, x: b.x, y: b.y,
        diedDay: b.diedDay, diedText: b.diedText, cause: b.cause, disease: b.disease,
        bornYear: b.bornYear, carrierId: b.carrierId, guest: b.guest,
        alive: b.alive,   // a fallen raider: ms left, or null (see prisoners.js). Version 54 saves: none.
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
      shelter: this.shelter ? { x: this.shelter.x, y: this.shelter.y } : null,   // a tile of the shelter's room (version 50 saves: none)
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

  // The Save page: snapshot -> text -> storage, into this slot (a key of
  // SAVE_SLOTS) under this name (none: the village's). Returns true if it worked.
  saveGame(slotKey, saveName) {
    const ui = this.scene.get('UI');
    if (this.gameOver) {
      ui.showNote('Nothing to save: the village is gone');
      return;
    }
    const name = saveName || this.villageName;
    const ok = this.writeSave(slotKey || 'manual', name);
    if (ok) {
      ui.showNote(savesNearlyFull() ? 'Game saved, but saves are nearly full (' + saveSizeText() + ')' : 'Saved as "' + name + '"');
    } else {
      ui.showNote('Could not save: your earlier save is still there');
    }
    ui.saveFailed = !ok;   // the pause menu shows a warning
    return ok;
  },

  // Write the game into a slot. Returns false if the browser refused.
  // (The dev tools can make the next write fail, to test the warnings.)
  writeSave(slotKey, saveName) {
    if (this.devFailNextSave) {
      this.devFailNextSave = false;
      return false;
    }
    return writeSaveText(JSON.stringify(this.makeSaveData(saveName)), slotKey);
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
        + saveSizeText() + ').\n\nYour earlier saves are still there. Try Save in the menu (Esc).',
        false, null, null, undefined, false);   // (always pauses)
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
