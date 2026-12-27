// villagers.js - part of Historia (see DESIGN.md for how the files fit together).
//  The villagers: making them, newcomers, deciding what to do next (nextAction),
//  facing and walking. Health, eating, jobs and building are in their own files
//  (health.js, eating.js, jobs.js, building.js). (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- VILLAGERS -----
  // Make the villagers: from a save ("saved" is the saved list), or else the
  // usual three from VILLAGERS, on random spots near the middle of the map.
  // Their names come from the founding era in this place (see PLACES eras),
  // picked at random (no two alike), so each new game starts with new people.
  makeVillagers(saved) {
    if (saved) {
      return saved.map((s) => this.makeVillager(s));
    }
    const eraKey = ERAS[this.registry.get('era')] ? this.registry.get('era') : DEFAULT_ERA;
    const era = eraData(this.placeKey, eraKey);
    // Shuffled copies of the era's women's and men's names, taken in turn.
    const pools = {
      f: Phaser.Utils.Array.Shuffle([...era.names.female]),
      m: Phaser.Utils.Array.Shuffle([...era.names.male]),
    };
    const used = { f: 0, m: 0 };
    // Each a different surname: they are strangers, not family.
    const surnames = Phaser.Utils.Array.Shuffle([...(era.surnames || [])]);
    // (Jobs that need a tech come later: a new village has no work for them yet.)
    const firstTrades = Phaser.Utils.Array.Shuffle(Object.keys(TRADES).filter((key) => !TRADES[key].tech));
    return VILLAGERS.map((info, i) => {
      const list = pools[info.sex];
      const name = list[used[info.sex]++ % list.length];
      const surname = surnames.length > 0 ? surnames[i % surnames.length] : '';
      // Keep picking random tiles near the middle of the map (within 5 tiles
      // of the center) until we land on grass. The camera starts there too.
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      let x, y;
      do {
        x = Phaser.Math.Between(midX - 5, midX + 5);
        y = Phaser.Math.Between(midY - 5, midY + 5);
      } while (!this.isWalkable(x, y));

      return this.makeVillager({
        id: this.nextVillagerId++,   // a number that's theirs for good
        firstName: name, surname: surname, color: info.color, tileX: x, tileY: y,
        sex: info.sex, born: this.birthDateForAge(info.age),   // see family.js
        // Everyone starts a bit differently full (60 to 100), so they don't
        // all get hungry together.
        food: Phaser.Math.Between(60, 100), health: 100,
        knows: this.startingKnowledge(),   // what a village of this era knows (see research.js)
        calling: firstTrades[i % firstTrades.length],   // all different (see TRADES; also their main job)
      });
    });
  },

  // A calling (a key of TRADES, see CALLING): with parents (a child), half
  // the time a parent's main job, otherwise any at random. (Only jobs the
  // village can have now, see tradeUnlocked in work.js.)
  rollCalling(parents) {
    const fromParents = (parents || []).map((p) => p.trade).filter((t) => TRADES[t] && this.tradeUnlocked(t));
    return fromParents.length > 0 && Math.random() < 0.5
      ? Phaser.Utils.Array.GetRandom(fromParents) : Phaser.Utils.Array.GetRandom(Object.keys(TRADES).filter((t) => this.tradeUnlocked(t)));
  },

  // Called on the first day of spring, summer and autumn: if the village is
  // well fed (at least NEWCOMER_FOOD_PER_VILLAGER stored food per villager)
  // and not full, a traveler asks to join.
  checkNewcomer() {
    const enoughFood = this.spareFood() >= NEWCOMER_FOOD_PER_VILLAGER * this.villagers.length;
    if (!this.gameOver && this.headcount() < MAX_VILLAGERS && enoughFood) {
      this.offerNewcomer();
    }
  },

  // A stranger who might join: a woman or a man, with a name that fits the
  // place (one nobody has yet), a color nobody has yet, and a grown-up age
  // (see AGE). Not in the village yet (see addStranger). sexKey: 'f' or 'm'
  // (left out: either).
  makeStranger(sexKey) {
    const usedColors = this.villagers.map((v) => v.color);
    const sex = sexKey || (Math.random() < 0.5 ? 'f' : 'm');
    const firstName = this.freeName(sex);
    const surname = this.randomSurname();
    return {
      sex: sex, firstName: firstName, surname: surname,
      name: fullName(firstName, surname, this.placeKey),
      color: NEWCOMER_COLORS.find((c) => !usedColors.includes(c)) || Phaser.Utils.Array.GetRandom(NEWCOMER_COLORS),
      age: Phaser.Math.Between(AGE.startMin, AGE.startMax),
    };
  },

  // The stranger joins (see addNewcomer), arriving this fed (0 to 100) if
  // "food" is given. Returns the villager, or null if they couldn't.
  addStranger(p, food) {
    const villager = this.addNewcomer(p.firstName, p.color, p.sex, p.age, false, p.surname);
    if (villager && food !== undefined) {
      villager.food = food;
    }
    return villager;
  },

  // A traveler asks to join: a banner with "Welcome" and "Turn away" (see
  // EVENTS.newcomer for its texts and buttons).
  // "storyKey" (optional, for example a refugee, see offerRefugee): the key of
  // an event with its own { title, text, food, welcome, turnAway }. In the
  // title and text, {name}, {age}, {She}, {she}, {him} and {his} are filled
  // in. food: how fed they arrive (0 to 100). (The buttons: ASKS.newcomer.)
  offerNewcomer(storyKey) {
    if (this.villageFactor('newcomers') === 0) {
      return;   // the village is closed (see POLICIES.closeVillage)
    }
    const p = this.makeStranger();
    const s = (storyKey && EVENTS[storyKey]) || EVENTS.newcomer;
    const f = p.sex === 'f';
    const values = { name: p.name, age: p.age, She: f ? 'She' : 'He', she: f ? 'she' : 'he',
      him: f ? 'her' : 'him', his: f ? 'her' : 'his' };
    this.showEvent(fillIn(s.title, values), fillIn(s.text, values), false,
      { kind: 'newcomer', story: storyKey || null, stranger: p }, 'people', this.voiced(s.chronicle, values));
  },

  // The refugees event (see EVENTS.refugees): someone fleeing the war asks
  // to join, even when the village has no food to spare. Not when the village
  // is full.
  offerRefugee(key) {
    if (!this.gameOver && this.headcount() < MAX_VILLAGERS) {
      this.offerNewcomer(key);
    }
  },

  // The newcomer was welcomed: they appear at the edge of the map and walk
  // to the stockpile. Returns the new villager (or null if the village is
  // full, or there's no way in from any edge). ignoreCap: the dev tools may
  // go past MAX_VILLAGERS, to test big villages. "name" is the first name;
  // surname: their family name (a random one of this era if left out).
  addNewcomer(name, color, sex, age, ignoreCap, surname) {
    if (this.headcount() >= MAX_VILLAGERS && !ignoreCap) {
      return null;
    }
    // Pick a spot on the edge of the map that can reach the stockpile.
    const edge = this.edgeStart();
    if (!edge) {
      return null;
    }
    // Made just like any other villager (the same function the first three
    // and loaded villagers use).
    return this.walkIn({
      id: this.nextVillagerId++, firstName: name,
      surname: surname !== undefined ? surname : this.randomSurname(), color: color,
      food: 80, health: 100,
      sex: sex, born: age != null ? this.birthDateForAge(age) : null,
      knows: this.commonKnowledge(this.calendar.year),   // what people know these days (see research.js)
    }, edge, ' joins the village', 'joins');
  },

  // Someone walks into the village from the edge of the map (a newcomer, or
  // a villager back from away, see away.js): make them from plain data "s"
  // at edge.start (see edgeStart), give them a row in the panel, a free bed
  // and their knowledge, and send them to the stockpile. "joins": the
  // chronicle's title after their name; lineKey: the chronicler's words
  // (a key of CHRONICLE_LINES, with their {name}). Returns the villager.
  walkIn(s, edge, joins, lineKey) {
    const villager = this.makeVillager({ ...s, tileX: edge.start.x, tileY: edge.start.y });
    this.villagers.push(villager);
    this.addChronicle(villager.name + joins, '', 'people', this.lineFor(lineKey, { name: villager.name }));   // (also counts the peak, see chronicle.js)
    this.scene.get('UI').rebuildVillagerPanel();
    this.refreshHomes();   // a free bed, if there is one (see rooms.js)
    this.bringKnowledge(villager);
    if (villager.weapon) {
      this.weaponsChanged();   // they bring their spear (see combat.js)
    }

    // Off they go, to the stockpile.
    const path = edge.path;
    villager.path = path;
    villager.task = 'Arriving';
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
    return villager;
  },

  // Someone new in the village (a newcomer, or a prisoner who joins) may
  // bring knowledge the village had lost (on purpose: outsiders know what's
  // common in their time, see commonKnowledge in research.js; rare techs only
  // come back from a book or a villager back from away). The player is told,
  // and the chronicle notes it.
  bringKnowledge(villager) {
    const knownBefore = (this.known || []).slice();
    this.updateKnown();
    const regained = this.known.filter((key) => !knownBefore.includes(key));
    if (regained.length > 0) {
      const names = regained.map((key) => TECHS[key].name).join(', ');
      this.alert(villager.name + ' brings knowledge the village lacked: ' + names, villager);
      this.addChronicle('Knowledge gained: ' + names, villager.name + ' brought it to the village.', 'knowledge');
    }
    this.researchChanged();
  },

  // Make one villager from plain data "s" (a new one, or one from a save):
  // their shapes on the map, and the object with everything about them.
  // Names: s.firstName and s.surname (older saves only have s.name: that
  // becomes the first name, with no surname). villager.name is the full
  // name (see fullName in data/names.js), used everywhere it's shown.
  makeVillager(s) {
    const firstName = s.firstName || s.name;
    const surname = s.surname || '';
    const info = { name: fullName(firstName, surname, this.placeKey), color: s.color };
    const x = s.tileX;
    const y = s.tileY;
    // The job they'd like (a key of TRADES, see work.js): newcomers get one now.
    const calling = TRADES[s.calling] ? s.calling : this.rollCalling();
    {
      // The villager's body: a colored circle with a dark outline.
      const circle = this.add.circle(this.tileCenter(x), this.tileCenter(y), 10, info.color)
        .setStrokeStyle(2, 0x313638)
        .setDepth(5);

      // A ring in the villager's color, shown on the tile they've been sent to.
      const marker = this.add.circle(0, 0, 8)
        .setStrokeStyle(3, info.color)
        .setDepth(4)                 // under the villagers
        .setVisible(false);

      // A small bar shown above a tree or bush while this villager works on it.
      // Its origin is its LEFT edge, so when we stretch it (scaleX from
      // 0 to 1) it grows from left to right, like a loading bar.
      const workBar = this.add.rectangle(0, 0, 24, 4, 0xfdcbb0)
        .setOrigin(0, 0.5)
        .setDepth(6)
        .setVisible(false);

      // A small marker per kind of item (see ITEM_DOTS), shown while this
      // villager carries some of it: berries a red dot, wood a brown square...
      // (All books share one marker, so there aren't hundreds of them.)
      const carryDots = {};
      for (const [key, dot] of Object.entries(ITEM_DOTS)) {
        const marker = dot.shape === 'rect'
          ? this.add.rectangle(0, 0, dot.size, dot.size, dot.color)
          : this.add.circle(0, 0, dot.size, dot.color);
        carryDots[key] = marker.setStrokeStyle(1, 0x313638).setDepth(6).setVisible(false);
      }

      // Two little eyes, drawn on top of the body every frame, looking the
      // way the villager faces (see drawEyes).
      const eyes = this.add.graphics().setDepth(5.5);

      // Everything we need to know about one villager:
      // (Anything missing from "s", as for a brand-new villager, starts
      // empty: "s.path || []" means "the saved path, or else an empty one".)
      const villager = {
        id: s.id,          // their own number, used to point at them in a save
        name: info.name,       // the full name
        firstName: firstName,
        surname: surname,      // the family name ('' if none)
        color: info.color,
        // 'f' or 'm', and their birth date { year, season, day } (see
        // family.js). Older saves have neither: guessed from the name, and a
        // random grown-up age.
        sex: s.sex || this.guessSex(firstName),
        born: s.born ? { ...s.born } : this.birthDateForAge(Phaser.Math.Between(AGE.startMin, AGE.startMax)),
        partnerId: s.partnerId != null ? s.partnerId : null,   // their partner's id (see family.js)
        pregnant: s.pregnant ? { ...s.pregnant } : null,       // { fatherId, daysLeft } while expecting
        parentIds: s.parentIds ? [...s.parentIds] : [],         // their parents (ids and names; none
        parentNames: s.parentNames ? [...s.parentNames] : [],   // for the first villagers and newcomers)
        task: 'Wandering', // what they're doing, shown in the villager panel
        tileX: x,          // which tile they're on (or stepping onto)
        tileY: y,
        circle: circle,    // their body on screen
        marker: marker,    // where they've been told to go
        path: s.path || [],  // tiles still to walk to reach an order (empty = no order)
        waitTimer: null,   // the pause between wander steps, so we can cancel it
        job: s.job || null,  // the job to do when the path ends, like
                             // { type: 'chop', x: 5, y: 3 } (null = no job)
        workBar: workBar,  // the progress bar
        workTween: null,   // the bar's filling animation, so we can cancel a job
        food: s.food,        // 100 = full, 0 = starving
        health: s.health,    // 100 = healthy, 0 = dead (see hurt and heal)
        dead: false,         // set when they die, so nothing tries to move them again
        bleeding: s.bleeding || false,   // a wound that drains health (see WOUND)
        bleedTime: s.bleedTime || 0,     // ms it has been bleeding
        bandaged: s.bandaged || false,   // tended: heals faster until fully healed
        careLeft: s.careLeft || 0,       // ms a hospital treatment still helps (see facilities.js)
        herbsLeft: s.herbsLeft || 0,     // ms a herbal remedy still helps (see sickness.js)
        sickbed: null,                   // their hospital sickbed, { x, y } (taken again after loading)
        // A disease they have: { disease: 'plague', timeLeft, damagePerDay }
        // (see sickness.js), or null. immune: diseases they can't catch again.
        sickness: s.sickness ? { ...s.sickness } : null,
        immune: s.immune ? [...s.immune] : [],
        // Their traits (keys of TRAITS, see data/traits.js). New villagers
        // and older saves: rolled now.
        traits: Array.isArray(s.traits) ? s.traits.filter((k) => TRAITS[k]) : this.rollTraits(),
        // Their jobs (see work.js): the calling, the main job (the calling at
        // first), the side jobs (null: picked when they're first needed) and
        // the day number since when they're kept from their calling (or null).
        calling: calling,
        trade: TRADES[s.trade] ? s.trade : calling,
        helps: Array.isArray(s.helps) ? s.helps.filter((key) => TRADES[key] && key !== (TRADES[s.trade] ? s.trade : calling)) : null,
        offCallingSince: typeof s.offCallingSince === 'number' ? s.offCallingSince : null,
        // A mood break going on, { kind, timeLeft }, and ms until another can
        // come (see mood.js). Older saves: none.
        moodBreak: s.moodBreak && MOOD_BREAKS[s.moodBreak.kind] ? { kind: s.moodBreak.kind, timeLeft: s.moodBreak.timeLeft } : null,
        breakCooldown: s.breakCooldown || 0,
        // The techs they know (keys of TECHS, see research.js). Children are
        // born knowing nothing.
        knows: (s.knows || []).filter((key) => TECHS[key]),
        // Learning points per tech they're being taught: { masonry: 3 }.
        learning: { ...(s.learning || {}) },
        // What they're carrying to the stockpile: { berries: 3, wood: 5 } (see
        // ITEMS). Saves from before the item rework have carrying, carryingWood
        // and carryingSeeds instead.
        carried: s.carried ? this.renamedItems(s.carried)
          : { berries: s.carrying || 0, wood: s.carryingWood || 0, treeSeeds: s.carryingSeeds || 0 },
        carryDots: carryDots, // the markers that show what they're carrying
        plantTarget: s.plantTarget || null,    // the tile {x, y} they're going to plant
        // The mill or oven they're grinding or baking at: { x, y, recipe, took }
        // (see crafting.js), or null.
        craftTarget: s.craftTarget ? { ...s.craftTarget, took: s.craftTarget.took ? { ...s.craftTarget.took } : null } : null,
        // The body they're laying to rest: { bodyId, x, y, style } (the plot
        // and the burial style, see burial.js), or null. Older saves: none.
        buryTarget: s.buryTarget ? { ...s.buryTarget } : null,
        // The animal they're hunting or butchering (its id, see hunting.js), or
        // null. Version 47 saves: none.
        huntTargetId: s.huntTargetId != null ? s.huntTargetId : null,
        // The animal of ours they're working with: { id, type } (see
        // herding.js), or null. Version 48 saves: none.
        herdTarget: s.herdTarget && HERD_WORK.includes(s.herdTarget.type) ? { ...s.herdTarget } : null,
        eyes: eyes,          // their two eyes
        // Which way they face, as a step: { dx: 1, dy: 0 } is right, { dx: 0,
        // dy: -1 } is up... New villagers (and older saves) face down.
        facing: s.facing ? { dx: s.facing.dx, dy: s.facing.dy } : { dx: 0, dy: 1 },
        buildTarget: s.buildTarget || null, // the wall blueprint {x, y} they're building
        hasOrder: s.hasOrder || false,      // true while carrying out one of the player's orders
        orderTarget: s.orderTarget || null, // the tile {x, y} that order is about
        bed: s.bed ? { x: s.bed.x, y: s.bed.y } : null,   // their own bed {x, y}, or null (see rooms.js)
        rest: s.rest != null ? s.rest : 100,   // 100 = wide awake, 0 = exhausted (see sleep.js; older saves: 100)
        sleeping: null,      // 'bed' or 'ground' while asleep (not saved: they decide again on load)
        warmth: s.warmth != null ? s.warmth : 100,   // 100 = warm, 0 = freezing (see warmth.js; older saves: 100)
        warming: false,      // true while warming up (not saved)
        mood: s.mood != null ? s.mood : MOOD.base,   // 0 miserable .. 100 very happy (see mood.js)
        // Things that happened and still affect mood: [{ key, timeLeft, about }]
        memories: (s.memories || []).map((m) => ({ ...m })),
        // A guest: the id of their quest (see quests.js), or null; and are they
        // on their way home? Version 52 saves: none.
        guest: s.guest || null,
        guestLeaving: !!s.guestLeaving,
        // A prisoner: { since, goodDays, askedDay, hungry, starved, sure, badDays } (see
        // prisoners.js), or null. Version 54 saves: none.
        prisoner: s.prisoner ? { ...s.prisoner } : null,
        held: s.held || false,              // true while stopped with the Stop button
        drafted: s.drafted || false,        // true while drafted to fight (see combat.js)
        attackTargetId: s.attackTargetId != null ? s.attackTargetId : null,  // the id of the enemy they were sent after
        // The weapon item they hold, like 'spear' (see findArmWork in combat.js), or null: fists.
        weapon: s.weapon && ITEMS[s.weapon] && ITEMS[s.weapon].weapon ? s.weapon : null,
        queue: [],           // orders waiting their turn (Shift + right-click),
                             // like { type: 'chop', x: 5, y: 3, marker, label }
      };

      // A loaded villager: put back their queued orders (with new rings and
      // numbers), and their marker on whatever they were heading for.
      for (const o of s.queue || []) {
        const order = { type: o.type, x: o.x, y: o.y };
        this.makeQueueMarker(villager, order);
        villager.queue.push(order);
      }
      this.renumberQueue(villager);
      let markerTile = null;
      if (villager.hasOrder) {
        markerTile = villager.orderTarget;
      } else if (villager.job) {
        markerTile = villager.job;
      } else if (villager.path.length > 0) {
        markerTile = villager.path[villager.path.length - 1];
      }
      if (markerTile) {
        marker.setPosition(this.tileCenter(markerTile.x), this.tileCenter(markerTile.y));
        marker.setVisible(true);
      }

      // Children are smaller (see bodyScale in family.js). wasChild tells
      // checkAges when they grow up.
      circle.setScale(this.bodyScale(villager));
      villager.wasChild = this.isChild(villager);

      // Make the circle clickable. LEFT-click selects this villager.
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', (pointer) => {
        // (In build or gather mode, clicks are for placing walls or marking
        // trees and bushes, not selecting.)
        if (pointer.leftButtonDown() && !this.buildMode && !this.gatherMode && !this.zoneMode) {
          if (pointer.event.shiftKey) {
            this.toggleSelected(villager);   // Shift: add to (or take out of) the group
          } else {
            this.select(villager);
            if (this.isPrisoner(villager)) {
              this.scene.get('UI').openPrisonCard(villager.id);   // ask them to join, or let them go
            }
          }
        }
      });

      // (Their own loop of pause, step, pause, step... is started at the
      // end of create(), once the whole village exists.)
      return villager;
    }
  },

  // Each villager runs their own loop:
  //   waitThenStep -> takeStep -> nextAction -> waitThenStep -> takeStep -> ...
  // After every step, nextAction() decides what to do next.

  // "What should I do now?" - asked after every step and after an order.
  // The checks go in order of importance: the first one that fits wins.
  nextAction(villager) {
    if (villager.dead || villager.carriedBy) {
      return;   // (just in case a timer was already on its way; or being carried off, see combat.js)
    }
    // Asleep until now? They wake up to decide, and may go straight back to
    // sleep (see wantsSleep in sleep.js).
    villager.wasAsleep = !!villager.sleeping;
    villager.sleeping = null;
    villager.wasWarming = villager.warming;   // the same for warming up (see warmth.js)
    villager.warming = false;
    villager.attending = false;   // (in a class or at a service, see joinGathering in facilities.js)
    if (this.prisonerAction(villager)) {
      return;   // 0a. A prisoner: they do nothing of what follows (see prisoners.js)
    }
    if (this.wantsShelter(villager, villager.wasAsleep) && this.goShelter(villager)) {
      return;   // 0. Raiders are here (and they're not drafted): to the shelter, if there is one (see shelter.js)
    }
    if (this.shouldFlee(villager, villager.wasAsleep)) {
      // 0b. No shelter (or no way to it), and an enemy is close: run away (see shelter.js).
      this.flee(villager);
      return;
    }
    if (villager.path.length > 0) {
      // 1. Still walking somewhere: take the next step right away.
      this.takeStep(villager);
      return;
    }
    if (this.isOnFire(villager.tileX, villager.tileY) && this.leaveFire(villager)) {
      return;   // 1b. Standing in the flames: out of there (see blaze.js)
    }
    if (villager.job) {
      // 2. Arrived next to the tree or bush we were sent to: start the job.
      this.startJob(villager);
      return;
    }

    if (villager.guestLeaving && this.guestLeaves(villager)) {
      return;   // 2b. A guest whose time is up: off the map (see quests.js)
    }

    // No path and no job left, so any order we were carrying out is done.
    villager.hasOrder = false;

    if (villager.queue.length > 0 && this.startNextQueued(villager)) {
      // 3. More orders queued up: the next one has started. Get going.
      this.nextAction(villager);
    } else if (villager.drafted) {
      // (Before "sick", on purpose: falling sick undrafts a villager, so a
      // sick one is only drafted if the player drafted them again.)
      // Drafted: no work. Fight nearby enemies, or stand ready (see
      // combat.js). With no enemies on the map at all, they eat when hungry,
      // warm up when cold and sleep when tired (and stay drafted), so nobody
      // starves, freezes or wears out by accident after a raid. (Sleeping and
      // warming re-decide every half second, so they wake when raiders come.)
      const calm = !this.hostilesHere();   // (merchants don't count)
      villager.sickbed = null;             // (someone else may have it)
      if (calm && villager.food < HUNGRY_AT && this.eatableFood() > 0) {
        this.goEat(villager);
      } else if (calm && !this.tenderOf(villager) && this.findTendWork(villager)) {
        // the fight is over: bandage whoever bleeds (see health.js)
      } else if (calm && this.wantsWarmth(villager) && this.goWarmUp(villager)) {
        // on the way to somewhere warm, or warming up (see warmth.js)
      } else if (calm && this.wantsSleep(villager)) {
        this.goSleep(villager);
      } else {
        this.draftedAction(villager);
      }
    } else if (villager.held) {
      // Stopped (the Stop button): stay put and do nothing on their own,
      // except eat when hungry, warm up when cold and sleep, so nobody
      // starves, freezes or wears out by accident.
      villager.sickbed = null;   // (someone else may have it)
      if (villager.food < HUNGRY_AT && this.eatableFood() > 0 && !this.waitsForMeal(villager)) {
        this.goEat(villager);
      } else if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
        // on the way to somewhere warm, or warming up (see warmth.js)
      } else if (this.wantsSleep(villager)) {
        this.goSleep(villager);
      } else {
        this.holdStill(villager);
      }
    } else if (this.isSick(villager)) {
      // Sick: no work. Deliver, eat and rest (see sickness.js).
      this.sickAction(villager);
    } else if (this.canDouse(villager) && this.findDouseWork(villager)) {
      // 3a. Fire! Everyone who can helps to put it out, before eating, work
      // and sleep, also during a strike (see blaze.js).
    } else if (villager.food < HUNGRY_AT && !villager.buryTarget &&
               (this.eatableFood() > 0 || this.carriedFood(villager) > 0) && this.goEat(villager, false)) {
      // 3b. Hungry, and there's food in the stockpile (or in their hands): go
      // and eat, even in the middle of a job (they carry on afterwards: what
      // they carry and their build, planting or crafting stay theirs). Not
      // while carrying a body to the graveyard (4d). If the stockpile can't
      // be reached and their hands hold no food, they go on below.
    } else if (!this.wantsWarmth(villager) && this.wantsSickbed(villager) && this.goToSickbed(villager)) {
      // 3c. Badly hurt (or not healed yet after a sickness), and a hospital
      // has a free sickbed: lie there until they're better (see facilities.js).
    } else if (villager.buildTarget && !this.onStrike(villager)) {
      // 4. Busy building a wall: carry on with the next part of that.
      // (4 to 4c: not while on strike, except fuel for a hearth; 7 checks
      // the strike in findWork. See politics.js.)
      this.continueBuild(villager);
    } else if (villager.plantTarget && !this.onStrike(villager)) {
      // 4b. Busy planting: carry on (fetch a seed, then plant it).
      this.continuePlant(villager);
    } else if (villager.craftTarget && (villager.craftTarget.fuel || !this.onStrike(villager))) {
      // 4c. Busy grinding or baking: carry on (fetch what it needs, then
      // work at the mill or oven, see crafting.js).
      this.continueCraft(villager);
    } else if (villager.buryTarget) {
      // 4d. Laying someone to rest: fetch what it needs, then the body, then
      // to the graveyard (see burial.js). Also during a strike.
      this.continueBury(villager);
    } else if (villager.huntTargetId != null && !this.onStrike(villager)) {
      // 4e. Hunting: walk closer, throw, or butcher it (see hunting.js).
      this.continueHunt(villager);
    } else if (villager.herdTarget && !this.onStrike(villager)) {
      // 4f. Herding: walk to one of our animals, then milk it, lead it home... (see herding.js).
      this.continueHerd(villager);
    } else if (this.isCarrying(villager) && this.carryOn(villager)) {
      // 5. Carrying something and no orders left: use it for the next job,
      // keep gathering close by while their hands aren't full, or bring it
      // to the stockpile (see carryOn in jobs.js). If the stockpile can't be
      // reached, they go on below: warm up, sleep. (Eating comes first, 3b.)
    } else if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
      // 6b. Cold: on the way to somewhere warm, or warming up (see warmth.js).
    } else if (this.wantsSleep(villager) && this.wakesToTend(villager)) {
      // 6c. Bedtime, but someone is bleeding, and they're the one to go (see health.js).
    } else if (this.wantsSleep(villager) && (villager.wasAsleep || !this.tenderOf(villager))) {
      // 6c. Night, or tired: go to bed, or sleep where they are (see sleep.js).
      // (Not while someone is on the way to bandage them: they wait, 7b.)
      this.goSleep(villager);
    } else if (villager.moodBreak && this.moodBreakAction(villager)) {
      // 6d. A mood break (see mood.js): sulk, eat too much or kick the walls; no work.
    } else if (!this.noWork(villager) && !this.tenderOf(villager) && !this.teacherOf(villager) &&
               !this.isCarrying(villager) && this.findWork(villager)) {
      // 7. Work was found (see WORK: build, take down, gather, plant...) and
      // the villager is on the way to it. (Children and guests don't work, see noWork in quests.js.
      // Someone with a tender or a teacher coming waits for them instead.
      // Someone carrying things who can't reach the stockpile wanders, and
      // tries again after the next step.)
    } else if (this.tenderOf(villager) || this.teacherOf(villager)) {
      // 7b. Someone is coming to tend their wound (see health.js) or to teach
      // them (see research.js): stay put, then decide again.
      villager.marker.setVisible(false);
      villager.task = this.tenderOf(villager) ? 'Waiting to be tended'
        : 'Learning ' + TECHS[this.teacherOf(villager).job.tech].name;
      villager.waitTimer = this.time.delayedCall(1000, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
    } else if (this.goToGathering(villager)) {
      // 7c. A feast or a funeral: to the gathering spot or the meeting hall,
      // children too (see gathering.js). In 7 they only looked for urgent work.
    } else if (this.goToClass(villager) || this.goToService(villager)) {
      // 7d. A class is on in a school that they could learn from, or a
      // service in the church: go into the room and listen (children, and
      // grown-ups with nothing to do; see facilities.js).
    } else if (this.findChore(villager)) {
      // 7e. An older child helps with light work: picking berries, wood for
      // the fires (see CHORES in data/work.js, and findChore in work.js).
    } else {
      // 8. Nothing to do: hide the marker, rest a moment, then wander.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      villager.idle = true;   // (counted under the villager list, see status.js)
    }
  },

  // A stopped villager stands still. Every half second they ask "what now?"
  // again, so they notice when they get hungry or are let go. (The timer is
  // kept in waitTimer, so an order or Go can cut it short, like a rest.)
  holdStill(villager) {
    villager.task = 'Stopped';
    villager.marker.setVisible(false);
    villager.waitTimer = this.time.delayedCall(500, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
  },

  // Turn the villager to face the tile (x, y), seen from where they stand.
  // (Standing on it already: keep facing the same way.)
  faceToward(villager, x, y) {
    const dx = Math.sign(x - villager.tileX);
    const dy = Math.sign(y - villager.tileY);
    if (dx !== 0 || dy !== 0) {
      // Eyes look in 8 directions: straight, or diagonal when the tile is
      // about as far sideways as up/down (the smaller distance is at least
      // half the bigger one). Otherwise straight along the bigger one.
      const ax = Math.abs(x - villager.tileX);
      const ay = Math.abs(y - villager.tileY);
      villager.facing = {
        dx: ax * 2 >= ay ? dx : 0,
        dy: ay * 2 >= ax ? dy : 0,
      };
    }
  },

  // Draw the two eyes on the villager's body, looking the way they face.
  // Called every frame (from update), so they follow the body as it moves.
  drawEyes(villager) {
    const g = villager.eyes;
    // The facing as a direction of length 1 (a diagonal like dx 1, dy 1 is
    // longer than 1, so it's shrunk), so the eyes sit the same distance
    // from the middle whichever way they look.
    const length = Math.hypot(villager.facing.dx, villager.facing.dy) || 1;
    const f = { dx: villager.facing.dx / length, dy: villager.facing.dy / length };
    const s = villager.circle.scaleX;              // smaller for children (see bodyScale)
    const cx = villager.circle.x + f.dx * 4 * s;   // the eyes sit toward the facing side...
    const cy = villager.circle.y + f.dy * 4 * s;
    const sideX = -f.dy * 3.5 * s;                 // ...side by side, across that direction
    const sideY = f.dx * 3.5 * s;
    g.clear();
    if (villager.sleeping) {
      // Asleep: closed eyes, two short dark lines.
      g.lineStyle(1.5, 0x2e222f);
      for (const side of [-1, 1]) {
        const ex = cx + side * sideX;
        const ey = cy + side * sideY;
        g.lineBetween(ex - 2 * s, ey, ex + 2 * s, ey);
      }
      return;
    }
    for (const side of [-1, 1]) {
      const ex = cx + side * sideX;
      const ey = cy + side * sideY;
      g.fillStyle(0xffffff);
      g.fillCircle(ex, ey, 2.6 * s);                             // the white of the eye
      g.fillStyle(0x2e222f);
      g.fillCircle(ex + f.dx * 1.1 * s, ey + f.dy * 1.1 * s, 1.4 * s);   // the pupil, looking ahead
    }
  },

  // Pause for a random 0.5 to 2 seconds, then take a step. why: what stops
  // them from getting on, for the screen (see status.js), if something does.
  waitThenStep(villager, why) {
    villager.waitWhy = why || '';
    villager.idle = false;   // (nextAction says so when there's nothing to do)
    villager.task = this.onStrike(villager) ? 'On strike' : 'Wandering';   // resting between wander steps
    const waitTime = Phaser.Math.Between(500, 2000);
    // We keep the timer so giveOrder() can cancel the pause.
    villager.waitTimer = this.time.delayedCall(waitTime, () => {
      villager.waitTimer = null;
      this.takeStep(villager);
    });
  },

  // Take ONE step: the next tile of an order if there is one,
  // otherwise a random neighboring open tile (straight or diagonal).
  takeStep(villager) {
    if (villager.dead || villager.carriedBy) {
      return;   // (being carried off: they don't walk, see CAPTIVES in combat.js)
    }
    let nextTile;
    let duration;

    if (villager.path.length > 0) {
      // Following a path. A wall built in the way since? Find a new way
      // (or give up). Someone on the next tile? Wait a moment (and ask them
      // to step aside if they're idle). (See movement.js.)
      if (this.rerouteIfWalled(villager) || this.waitIfBlocked(villager)) {
        return;
      }
      // Free: take the first tile off the front of the path.
      nextTile = villager.path.shift();
      duration = ORDER_STEP_TIME;
    } else {
      // Wandering: any of the 8 ways (diagonals too), but only steps that
      // land on open ground inside the map without cutting a corner, and
      // not where someone else stands (one per tile, see movement.js).
      const goodSteps = STEPS.filter((d) =>
        this.canStep(villager.tileX, villager.tileY, villager.tileX + d.dx, villager.tileY + d.dy) &&
        !this.occupantOf(villager.tileX + d.dx, villager.tileY + d.dy, villager));

      // Boxed in? Just wait and try again later.
      if (goodSteps.length === 0) {
        this.waitThenStep(villager, 'no room to move');
        return;
      }

      const step = Phaser.Utils.Array.GetRandom(goodSteps);
      nextTile = { x: villager.tileX + step.dx, y: villager.tileY + step.dy };
      duration = WANDER_STEP_TIME;
    }

    if (this.isChild(villager) && (villager.task === 'Fleeing' || villager.task === SHELTER.going)) {
      // Children running from enemies are quick on their feet: faster than
      // any adult or raider, so raiders can't catch them (see AGE.childStepTime).
      duration = AGE.childStepTime;
    } else {
      // Starving villagers walk slower: each step takes longer.
      if (this.isStarving(villager)) {
        duration *= STARVING_SLOWDOWN;
      }
      // Exhausted ones too (see sleep.js).
      if (this.isExhausted(villager)) {
        duration *= SLEEP.exhaustedSlowdown;
      }
    }

    // Turn to face the way they're stepping.
    this.faceToward(villager, nextTile.x, nextTile.y);

    // A diagonal step is longer, so it takes longer (see stepTime in map.js).
    duration = this.stepTime(duration, villager.tileX, villager.tileY, nextTile.x, nextTile.y);

    // Remember the new tile, then slide the circle there smoothly (a "tween").
    // 'Linear' = the same speed all the way, so steps along a path join up
    // without slowing down at each tile.
    villager.tileX = nextTile.x;
    villager.tileY = nextTile.y;
    this.tweens.add({
      targets: villager.circle,
      x: this.tileCenter(villager.tileX),
      y: this.tileCenter(villager.tileY),
      duration: duration,
      ease: 'Linear',
      onComplete: () => this.nextAction(villager),  // step done: what next?
    });
  },
});
