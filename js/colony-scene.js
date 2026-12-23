// colony-scene.js - part of Historia (see DESIGN.md for how the files fit together).
//  The colony scene: the world. create() builds it, update() runs every
//  frame. Its other methods are added by map.js, villagers.js, orders.js,
//  calendar.js, save.js and dev-tools.js.

// ---------------------------------------------------------------------
//  THE COLONY - Phaser calls create() once, then update() every frame
// ---------------------------------------------------------------------
class ColonyScene extends Phaser.Scene {

  constructor() {
    super('Colony');   // the scene's name, so other code can refer to it
  }

  // "data" is whatever was passed when this scene was started. When loading
  // a saved game it's { save: ... }, and everything is built from the save
  // instead of randomly. (For a new game, data.save is missing.)
  create(data) {
    const save = data && data.save;

    // Things that must start fresh, even when the scene is restarted to load
    // a game (a restarted scene keeps its old fields otherwise).
    this.gameOver = save ? save.gameOver : false;
    // Counts up to the next time sickness may spread (see spreadSickness).
    this.sicknessTimer = save && save.sicknessTimer ? save.sicknessTimer : 0;
    this.pendingEvent = null;   // a banner to show once the UI is ready
    this.choicePending = false; // true while a banner asks a question (Welcome / Turn away)
    this.nextVillagerId = save ? save.nextVillagerId : 1;
    // Tiles marked in gather mode, for idle villagers to do something with:
    // { '12,30': 'chop', '14,30': 'clear', '5,7': 'plant' } (tile x,y, and
    // a key of ACTIONS). Saved as a list of {x, y, kind}. An older save has
    // kind 'gather' (before chop and harvest were split) or none: it is
    // sorted by tile once the map exists (see below).
    this.gatherMarks = {};
    for (const m of (save && save.gatherMarks) || []) {
      this.gatherMarks[m.x + ',' + m.y] = ACTIONS[m.kind] ? m.kind : 'gather';
    }
    // Which way beds (and other tiles the player turns) were placed: quarter
    // turns by tile, { '12,30': 1 } (see tileTurn in map.js). Version 16 saves: none.
    this.tileTurns = {};
    for (const t of (save && save.tileTurns) || []) {
      this.tileTurns[t.x + ',' + t.y] = t.turns;
    }
    this.buildTurn = 0;   // the turn build mode places with (Q / E)
    // Plans numbered to be built first (Shift + click in build mode): a list
    // of { x, y }, number 1 first (see BUILD ORDER in building.js), and the
    // numbers' labels on the map. Version 26 saves: none.
    this.buildOrder = ((save && save.buildOrder) || []).map((t) => ({ x: t.x, y: t.y }));
    this.buildOrderLabels = [];
    // Banners that were showing or waiting when the game was saved (questions
    // too): the UI shows them again after "Game loaded" (see bannersToSave).
    this.savedBanners = (save && save.banners) || [];

    // Registry listeners and keyboard keys outlive a scene restart, so
    // remove them when this scene shuts down (see listen()).
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A loaded game remembers its own place and era.
    // (A save from a place or era that's no longer in the game uses the
    // default one instead, see DEFAULT_PLACE.)
    if (save) {
      this.registry.set('place', PLACES[save.place] ? save.place : DEFAULT_PLACE);
      this.registry.set('era', ERAS[save.era] ? save.era : DEFAULT_ERA);
      this.registry.set('storyteller', STORYTELLERS[save.storyteller] ? save.storyteller : DEFAULT_STORYTELLER);
    }
    // The storyteller picked on the start screen (see STORYTELLERS).
    this.storytellerKey = STORYTELLERS[this.registry.get('storyteller')] ? this.registry.get('storyteller') : DEFAULT_STORYTELLER;

    // The place chosen on the start screen. It decides what the land looks
    // like. (If there's no choice, for example while testing, use the default.)
    this.placeKey = PLACES[this.registry.get('place')] ? this.registry.get('place') : DEFAULT_PLACE;
    this.place = PLACES[this.placeKey];
    // What things are called here, in this year (see data/local-names.js).
    useLocalNames(this.placeKey, save ? save.calendar.year : (ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA]).startYear);
    // The village's name (typed on the start screen; saved). In the registry
    // too, so the UI can show it.
    this.villageName = (save ? save.villageName : this.registry.get('villageName'))
      || randomVillageName(this.placeKey, this.registry.get('era') || DEFAULT_ERA);
    this.registry.set('villageName', this.villageName);

    // The stockpile: the tiles where the village keeps its food and wood, as
    // a list like { '39,29': { kinds, first }, ... } (tile x,y, and what it takes: see stockpile.js). The player can add and
    // remove tiles anywhere (Stockpile in the bottom bar). A new game starts
    // with a 3 x 3 square in the middle of the map; a loaded game has its own.
    // (We need this before making the map, so the map can keep it clear.)
    this.layoutNow = null;   // where everything lies, worked out when it's needed (see stockLayout)
    this.stockpileZone = {};
    if (save && save.stockpile) {
      for (const t of save.stockpile) {
        this.stockpileZone[t.x + ',' + t.y] = this.stockSettings(t.kinds, t.first);   // (version 55 saves: everything)
      }
    } else {
      // (Older saves without stockpile tiles get the starting square too.)
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      const half = Math.floor(STOCKPILE_SIZE / 2);   // 1 for a 3 x 3 stockpile
      for (let y = midY - half; y < midY - half + STOCKPILE_SIZE; y++) {
        for (let x = midX - half; x < midX - half + STOCKPILE_SIZE; x++) {
          this.stockpileZone[x + ',' + y] = this.stockSettings();
        }
      }
    }

    // Fields (see farming.js): { 'x,y': { crop, sown, growth } }. Saved as a
    // list of { x, y, crop, sown, growth, soil, last, next }; older saves have
    // none (and older fields have no soil yet: they start rich).
    this.fields = {};
    const knownCrop = (crop) => CROPS[crop] !== undefined || crop === FALLOW;
    for (const f of (save && save.fields) || []) {
      this.fields[f.x + ',' + f.y] = {
        crop: knownCrop(f.crop) ? f.crop : DEFAULT_CROP, sown: f.sown && CROPS[f.crop] !== undefined, growth: f.growth,
        soil: f.soil !== undefined ? f.soil : ROTATION.start, last: CROPS[f.last] ? f.last : null,
      };
      if (knownCrop(f.next)) {
        this.fields[f.x + ',' + f.y].next = f.next;   // the crop picked for after the reaping
      }
    }
    this.registry.set('fieldSize', Object.keys(this.fields).length);   // the Areas and Zones panel shows it
    // Until this day the frost or the dry season kills no crops (see growCrops
    // and SAVE_MIGRATIONS, 57). null: they do.
    this.cropsSafeUntil = save && typeof save.cropsSafeUntil === 'number' ? save.cropsSafeUntil : null;

    // The graveyard, the graves and the bodies waiting for burial (see
    // burial.js). Older saves have none.
    this.setupBurials(save);
    // The pasture and how many animals to keep (see livestock.js). Older saves have none.
    this.setupPasture(save);
    // Zones for a room's use: school... (see facilities.js). Older saves have none.
    this.setupFacilities(save);
    // The room marked as the shelter (see shelter.js). Older saves have none.
    this.setupShelter(save);
    // The gathering spot, today's feast or funeral (see gathering.js). Older saves have none.
    this.setupGathering(save);

    // The grid of 'grass' / 'tree' / 'bush'...: random for a new game, or
    // turned back from letters for a loaded one.
    this.areaAt = null;   // which tiles can be walked between (worked out when asked, see reachAreas in pathfinding.js)
    this.map = save ? this.mapFromLetters(save.map) : this.makeMap();
    // Old 'gather' marks: a tree is chopped, anything else harvested.
    for (const key of Object.keys(this.gatherMarks)) {
      if (this.gatherMarks[key] === 'gather') {
        const [mx, my] = key.split(',').map(Number);
        this.gatherMarks[key] = this.map[my][mx] === 'tree' ? 'chop' : 'harvest';
      }
    }
    // How the map gets on screen:
    //  - mapGraphics is a drawing pen. It's NOT shown directly, because a big
    //    drawing gets redrawn every frame, and that's slow for 4,800 tiles.
    //  - mapPicture is like a photo. We draw with the pen once, take a photo
    //    of the result, and only the photo is shown. That's fast. When a tree
    //    or bush is used up, drawMap() redraws and retakes the photo.
    this.mapGraphics = this.make.graphics({}, false);   // false = not shown
    this.mapPicture = this.add.renderTexture(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)
      .setOrigin(0, 0);         // position it by its top-left corner
    // Sharp pixels when zoomed in (pixel art sprites), not blurred.
    this.mapPicture.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.drawMap();              // paint it on screen

    // What's stored, drawn as stacks on the stockpile tiles (see
    // drawStockpile). A pen for the shapes, and number labels, made as
    // they're needed (the stockpile can grow).
    this.stockGraphics = this.add.graphics().setDepth(2);
    this.stockNumbers = [];
    this.stockpileChanged();   // the Areas and Zones panel shows its size

    // The calendar. The village is founded on day 1 of the season when the
    // farming year starts in its place (spring in Europe, see climate.js), in the
    // starting year of the chosen era. "timeToday" counts how much of the
    // current day has passed, in ms. The UI shows the date (see dateText).
    // (Made before the villagers: their birth dates count back from today.)
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    this.calendar = save
      ? { day: save.calendar.day, season: save.calendar.season,
          year: save.calendar.year, timeToday: save.calendar.timeToday }
      : { day: 1, season: this.climate().start, year: era.startYear, timeToday: 0 };
    this.registry.set('date', this.dateText());
    this.updateBuildCosts();   // what walls cost here and now (see building.js)

    // The villagers: the usual three for a new game, or the saved ones.
    this.villagers = this.makeVillagers(save ? save.villagers : null);
    this.setupChronicle(save);   // the village's story and its numbers (see chronicle.js)
    this.graveyardChanged();     // the graveyard's plots, for the Areas and Zones panel (see burial.js)
    this.refreshHomes();   // their beds (and the owner dots on them), see rooms.js
    // Fighters on other sides, like raiders (see combat.js). None in a new game.
    // Damaged walls and doors (see damageTile in combat.js): by "x,y".
    this.tileDamage = {};
    for (const d of (save && save.tileDamage) || []) {
      this.tileDamage[d.x + ',' + d.y] = { family: d.family, damage: d.damage };
    }
    this.tileDamageGraphics = this.add.graphics().setDepth(3);   // their red bars
    this.drawTileDamage();
    this.fighters = this.makeFighters(save ? save.fighters : null);
    // A save from before rocks (see SAVE_MIGRATIONS): raise hills on open ground.
    if (save && save.addRocks) {
      this.raiseHills(this.rockTarget());
    }
    // A new map, or a save from before healing herbs: the first ones.
    if (!save || save.addHerbs) {
      this.growHerbs();
    }
    // The wild animals (see animals.js): saved ones, or the first herds.
    this.makeAnimals(save);
    this.livestockChanged();   // (the pasture's line in the panels, see livestock.js)
    // A raid going on right now (see startRaid): how it's going, or null.
    // The one-off events that have already happened (keys of EVENTS, see
    // checkEvents). Older saves have none.
    this.eventsDone = save && save.eventsDone ? [...save.eventsDone] : [];
    // The day a quiet spell after a disaster ends (see STORYTELLERS and
    // checkEvents). Older saves: none.
    // (this.spoiled: the food that spoiled so far this season, { berries: 12 }, see noteSpoiled in stockpile.js.)
    this.spoiled = { ...((save && save.spoiled) || {}) };
    this.quietUntil = save && typeof save.quietUntil === 'number' ? save.quietUntil : 0;
    // An autosave made just before the day's events (see nextDay): they
    // happen on the first frame after loading (see update). Older saves: no.
    this.eventsPending = !!(save && save.eventsPending);
    // Events whose entry points at something missing (see checkEventTable).
    this.eventProblems = this.checkEventTable();
    // Effects going on, like a war nearby (see EFFECTS and addEffect). Older
    // saves have none; one no longer in EFFECTS is dropped.
    this.effects = save && save.effects
      ? save.effects.filter((e) => EFFECTS[e.key]).map((e) => ({ key: e.key, until: e.until }))
      : [];
    this.makeTension(save);   // how troubled the times are (see tension.js)
    this.makeQuests(save);   // quests going on (see quests.js)
    // Villagers away from home, like conscripts (see away.js): [{ villager,
    // kind, back, fate }]. Older saves: nobody; a kind no longer in AWAY is dropped.
    this.away = save && Array.isArray(save.away)
      ? save.away.filter((e) => e && e.villager && AWAY.kinds[e.kind]).map((e) => JSON.parse(JSON.stringify(e)))
      : [];
    this.raid = save && save.raid ? { killed: save.raid.killed, fallen: save.raid.fallen || 0, escaped: save.raid.escaped, stolen: { ...save.raid.stolen },
      captives: save.raid.captives || 0,
      taken: [...(save.raid.taken || [])], lost: [...(save.raid.lost || [])],   // (version 27 saves: nobody taken yet)
      hurt: [...(save.raid.hurt || [])], dead: [...(save.raid.dead || [])] } : null;   // (version 45 saves: not counted)
    // A raid seen from a watchtower, on its way (see startRaid): { who, count,
    // captives, x, y, timeLeft }, or null. Version 41 saves: none.
    this.raidComing = save && save.raidComing ? { ...save.raidComing } : null;
    // When a guard last kept watch (see finishWatch), or null. Version 42 saves: never.
    this.lastWatch = save && typeof save.lastWatch === 'number' ? save.lastWatch : null;
    this.startFighters(this.fighters);   // loaded fighters carry on fighting

    // The village's wood and stored food. We write them in the "registry",
    // a shared notebook that every scene can read. The UI scene shows them.
    // What the stockpile holds, one number per item (see ITEMS). Saves from
    // before the item rework have storedFood and wood (and maybe seeds) instead.
    // (A new game starts with startingStock: seed for the first spring, see crops.js.)
    const saved = save ? (save.stock || { berries: save.storedFood, wood: save.wood, treeSeeds: save.seeds }) : startingStock(this.placeKey, this.calendar.year);
    // Saves from before the rename have food and seeds: now berries and treeSeeds.
    if (saved.food !== undefined) { saved.berries = saved.food; }
    if (saved.seeds !== undefined) { saved.treeSeeds = saved.seeds; }
    this.stock = {};
    for (const item of ITEM_ORDER) {
      this.setStock(item, saved[item] || 0);
    }
    this.makeStockFlow(save);   // the gain and use of each item per day (see stockpile.js)
    // Planted saplings growing (see growLater).
    this.growing = save && save.growing ? save.growing.map((g) => ({ x: g.x, y: g.y, plant: g.plant, timeLeft: g.timeLeft })) : [];

    // Whenever the stock of an item changes (a delivery, a meal), redraw the
    // stacks on the stockpile. Listening to the registry means we don't have
    // to remember to call drawStockpile() everywhere the stock changes.
    for (const item of ITEM_ORDER) {
      this.listen(stockKey(item), () => this.drawStockpile());
    }
    this.drawStockpile();

    // This year's harvest: 'good', 'normal' or 'bad'. The first year starts
    // normal; on the first day of each summer a new one is rolled.
    this.harvest = save ? save.harvest : 'normal';
    this.registry.set('harvest', this.harvest);
    this.showEffects();   // the effects going on, for the UI (see calendar.js)
    this.makeStability(save);   // the village's stability (see politics.js)
    this.makeLeader(save);      // the village's leader (see leader.js)

    // What the village knows, and what it's researching (see research.js).
    this.makeResearch(save);
    // The village's ideology and its support (see ideology.js; after research: its needs ask what's known).
    this.makeIdeology(save);
    // The stock targets for flour, bread... (see crafting.js).
    this.makeCrafting(save);
    // The wood in each hearth (see warmth.js).
    this.makeHearths(save);
    // A fire that got out of hand (see blaze.js).
    this.makeBlaze(save);

    // Game speed: 0 = paused, 1 = normal, 2 = double, 3 = triple.
    // lastSpeed remembers the speed to go back to when you unpause.
    this.lastSpeed = 1;
    this.setSpeed(save ? save.lastSpeed : 1);

    // Start the UI scene: a see-through layer on top of the game for
    // things that stay put on screen (the counters, the controls help).
    this.checkSettlement(true);   // the settlement's tier, without a banner (see politics.js)
    this.scene.launch('UI');

    // ----- CAMERA -----
    const cam = this.cameras.main;
    // The camera can't move past the edges of the map (see updateCameraBounds),
    // and starts at zoom 1 (setViewZoom also sets the bounds; see camera.js).
    this.setViewZoom(1);
    // Start looking at the middle of the map, where the villagers are.
    cam.centerOn(MAP_WIDTH * TILE_SIZE / 2, MAP_HEIGHT * TILE_SIZE / 2);

    // Keys, mouse, selection, and the build, gather, stockpile and farm
    // modes (see setupControls in input.js).
    this.setupControls();

    // ----- A LOADED GAME: put the camera and selection back -----
    if (save) {
      // (Saved in view terms: the zoom without SCREEN_ZOOM, and the scroll
      // as if the canvas were VIEW_WIDTH wide, so a save looks the same on
      // any screen; see makeSaveData.)
      this.setViewZoom(save.camera.zoom);
      cam.centerOn(save.camera.scrollX + VIEW_WIDTH / 2, save.camera.scrollY + VIEW_HEIGHT / 2);
      // Saved as villager IDs (not the villagers themselves): find them again.
      const byId = (id) => this.villagers.find((v) => v.id === id) || null;
      // (Older saves have only selectedId: one villager.)
      const ids = save.selectedIds || (save.selectedId != null ? [save.selectedId] : []);
      this.selectMany(ids.map(byId).filter((v) => v !== null));
      if (byId(save.followingId)) {
        this.toggleFollow(byId(save.followingId));
      }
    }

    // Get every villager going. A new villager starts with a little rest;
    // a loaded one carries on from its saved state: nextAction() looks at
    // its path, job, build, what it carries and its hunger, and picks up
    // where it left off.
    for (const villager of this.villagers) {
      if (save) {
        this.nextAction(villager);
      } else {
        this.waitThenStep(villager);
      }
    }

    // After loading: pause, and tell the player (the UI scene shows this
    // banner as soon as it's ready). OK carries on at the saved speed.
    if (save) {
      if (this.gameOver) {
        this.pendingEvent = { title: this.villageName + ' is gone',
          text: 'Nobody is left in this saved game. Reload the page to start again.', final: true };
      } else {
        this.pendingEvent = { title: 'Game loaded',
          text: this.villageName + ', ' + this.dateText() + '.'
            + (save.upgradedFrom ? '\n\nThis save was made by an older version of the game (v'
              + save.upgradedFrom + ') and has been upgraded.' : '')
            + '\n\nClick OK to carry on.' };
      }
      this.setSpeed(0);
    }
  }

  // Listen for a change in the registry (the shared notebook), and stop
  // listening when this scene shuts down. (The registry outlives scenes, so
  // without this, loading a game would leave old listeners behind, and they
  // would run twice.)
  listen(key, fn) {
    this.registry.events.on('changedata-' + key, fn);
    this.events.once('shutdown', () => this.registry.events.off('changedata-' + key, fn));
  }

  // Phaser gives update() two numbers: "time" (ms since the game started)
  // and "delta" (ms since the last frame, about 16 at 60 frames a second).
  update(time, delta) {
    this.moveCamera(delta);

    // Loaded an autosave made before the day's events: run them now (once
    // the UI is up, so their banners can show).
    if (this.eventsPending && this.scene.isActive('UI')) {
      this.eventsPending = false;
      this.checkEvents();
    }

    // Time passes on the calendar, at the game speed (stopped while paused).
    // Once a full day has gone by, it's the next day.
    this.calendar.timeToday += delta * this.speed;
    while (this.calendar.timeToday >= DAY_LENGTH) {
      this.calendar.timeToday -= DAY_LENGTH;
      this.nextDay();
    }

    this.updateGathering();   // a feast or a funeral begins or ends (see gathering.js)
    this.updateRaidComing(delta);   // a raid seen from a watchtower comes closer (see raids.js)

    // Planted trees and bushes grow (berries come back each summer: see regrowBerries).
    this.updateGrowing(delta);
    this.burnHearths(delta);      // fires use up wood and warm their rooms (see warmth.js)
    this.updateBlaze(delta);      // a fire out of hand burns and spreads (see blaze.js)

    // Everyone gets a little hungrier every frame. Over HUNGER_DRAIN_TIME
    // these little bits add up to 100, from full to empty.
    // ([...this.villagers] is a copy of the list, because someone might die
    // during this loop, and that removes them from the real list.)
    this.spreadSickness(delta);   // sick villagers may pass it on (see sickness.js)
    this.updateMoods(delta);      // moods drift, memories fade (see mood.js)
    this.updateCaptives();        // villagers being carried off ride with their raider (see combat.js)
    this.updatePrisoners(delta);  // wounded raiders weaken, prisoners may break out (see prisoners.js)
    for (const villager of [...this.villagers]) {
      // (Multiplied by the game speed: no hunger while paused, and faster
      // hunger at 2x or 3x.)
      villager.food -= (delta * this.speed / HUNGER_DRAIN_TIME) * 100 * this.traitFactor(villager, 'hunger');   // (a glutton: faster)
      if (villager.food < 0) {
        villager.food = 0;   // can't go below empty
      }
      this.updateRest(villager, delta);   // tired while awake, rested while asleep (see sleep.js)
      this.updateWarmth(villager, delta); // cold outdoors in winter, warm in a room (see warmth.js)
      if (villager.dead) {
        continue;   // died of the cold
      }

      // Health: starving hurts, a little every frame. Otherwise (once they've
      // eaten) they slowly heal. Same speed maths as hunger.
      const starving = this.isStarving(villager);
      if (starving && !villager.wasStarving) {
        this.alert(villager.name + ' is starving', villager);   // (see alerts.js)
      }
      villager.wasStarving = starving;
      if (starving) {
        this.hurt(villager, (delta * this.speed / HEALTH_LOSS_TIME) * 100, 'starvation');
      }
      if (!villager.dead) {
        this.updateWound(villager, delta);   // bleeding, or healing (see villagers.js)
      }
      if (!villager.dead) {
        this.updateSickness(villager, delta);   // a disease (see sickness.js)
      }
      if (villager.dead) {
        continue;   // they've just died: nothing more to do for them
      }

      // A starving villager gets a red outline, so you can spot them
      // without selecting them. A drafted one a thick yellow outline.
      // Otherwise the outline is dark gray.
      if (this.isStarving(villager)) {
        villager.circle.setStrokeStyle(2, 0xea4f36);
      } else if (villager.drafted) {
        villager.circle.setStrokeStyle(3, 0xf9c22b);
      } else if (villager.bleeding) {
        villager.circle.setStrokeStyle(3, WOUND.bleedColor);
      } else if (this.isSick(villager)) {
        villager.circle.setStrokeStyle(3, DISEASES[villager.sickness.disease].color);
      } else if (this.isCold(villager)) {
        villager.circle.setStrokeStyle(3, COLD.coldColor);
      } else if (this.isPrisoner(villager)) {
        villager.circle.setStrokeStyle(3, PRISON.color);
      } else {
        villager.circle.setStrokeStyle(2, 0x313638);
      }

      // A small marker for each kind of item (see ITEM_DOTS) follows the
      // villager, just above them, and only shows while they carry some of
      // it. (Items that share a dotKey, like all books, share one marker.)
      const carrying = {};
      for (const item of Object.keys(villager.carried)) {
        if (villager.carried[item] > 0 && ITEMS[item]) {
          carrying[ITEMS[item].dotKey || item] = true;
        }
      }
      for (const [key, dot] of Object.entries(villager.carryDots)) {
        dot.setPosition(villager.circle.x + ITEM_DOTS[key].dx, villager.circle.y + ITEM_DOTS[key].dy);
        dot.setVisible(carrying[key] === true);
      }
      // Their eyes, looking the way they face.
      this.drawEyes(villager);
    }
    // Fighters' eyes too.
    for (const fighter of this.fighters) {
      this.drawEyes(fighter);
    }
    // Bodies being carried to the graveyard follow their carriers (see burial.js).
    this.moveCarriedBodies();
    // Busy villagers with an enemy close: cut the job short so they flee.
    this.checkThreats();

    // A white ring follows each selected villager.
    this.selection.forEach((v, i) => this.selectionRings[i].setPosition(v.circle.x, v.circle.y));
    // Faint lines: where each selected villager is going, and their queued
    // orders (see movement.js).
    this.drawPathLines();

    // If ONE villager is selected, move the name and food bar to wherever
    // they are right now, and show how full they are.
    if (this.selection.length === 1) {
      const circle = this.selected.circle;
      this.nameLabel.setPosition(circle.x, circle.y - 16);
      this.foodBarBack.setPosition(circle.x - 15, circle.y + 17);
      this.foodBar.setPosition(circle.x - 15, circle.y + 17);

      // The name says "(starving)" while they're starving. (Phaser only
      // redraws the text when it actually changes, so this is cheap.)
      if (this.isStarving(this.selected)) {
        this.nameLabel.setText(this.selected.name + ' (Starving)');
      } else {
        this.nameLabel.setText(this.selected.name);
      }

      // Bar length: food 100 = full width, 50 = half width, 0 = nothing.
      const food = this.selected.food;
      this.foodBar.scaleX = food / 100;
      this.foodBar.setFillStyle(foodColor(food));

      // The health bar, just below the food bar.
      this.healthBarBack.setPosition(circle.x - 15, circle.y + 23);
      this.healthBar.setPosition(circle.x - 15, circle.y + 23);
      this.healthBar.scaleX = this.selected.health / 100;
    }
  }
}


