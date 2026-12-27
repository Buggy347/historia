// prisoners.js - part of Historia (see DESIGN.md for how the files fit together).
//  Raiders taken alive (PRISON in settings.js). A raider beaten by a villager
//  may fall instead of dying. Once the raid is over, villagers carry the
//  fallen to a free bed in a Prison (a zone for a room's use, see
//  facilities.js: one prisoner per bed). There they heal, get meals brought,
//  and wait until the player lets them go or they agree to join. They only
//  escape if their room is broken open, or if they are left to starve.
//  (Methods of the colony scene.)
//
//  A fallen raider is an entry in this.bodies (see burial.js) with "alive":
//    the ms they have left, or null once they're dead. Whoever carries one
//    has a buryTarget with prison: true: { bodyId, x, y, prison }, x, y = the bed.
//  A prisoner is a villager with "prisoner" (saved):
//    { since, goodDays, askedDay, hungry, starved, sure, badDays }
//    since: the day number they were locked up; goodDays: days they were fed;
//    askedDay: when they were last asked to join (or null); hungry: ms they
//    have been starving now; starved: did they starve today? sure: they'll say
//    yes (dev tools); badDays: days they starved. Let go, they have guestLeaving, like a guest going home.
//  An escaped prisoner is a raider again (a fighter with goal 'escape').

Object.assign(ColonyScene.prototype, {

  isPrisoner(v) {
    return !!v.prisoner;
  },

  // Someone in the village who isn't one of the village: a guest (see
  // quests.js) or a prisoner. They don't work, fight, lead or take orders,
  // aren't counted, and nobody mourns them.
  isOutsider(v) {
    return this.isGuest(v) || this.isPrisoner(v);
  },

  // ----- FALLING -----

  // Does this fighter, beaten now, fall instead of dying? Only by a
  // villager's hand (see attack in combat.js), and with some luck.
  fallsAlive(fighter, cause) {
    return !!SIDES[fighter.side].canFall && String(cause).startsWith('wounds from ') && Math.random() < PRISON.fallChance;
  },

  // Raiders lying wounded: the entries of this.bodies still alive.
  fallenRaiders() {
    return this.bodies.filter((b) => b.alive !== null);
  },

  // One has just fallen (from killFighter): tell the player if there's
  // nowhere to put them.
  noteFallen(body) {
    this.hint('fallen');
    if (this.freePrisonBeds().length < this.fallenRaiders().length) {
      this.alert('A raider lies wounded, and there is no free prison bed', { tileX: body.x, tileY: body.y }, ALERTS.warning);
    }
  },

  // Every frame (from update): the fallen nobody carries get weaker, and die
  // when their time is up; and prisoners break out if they can.
  updatePrisoners(delta) {
    const ms = delta * this.speed;
    for (const body of this.fallenRaiders()) {
      if (body.carrierId !== null) {
        continue;
      }
      body.alive -= ms;
      if (body.alive <= 0) {
        // An ordinary body from now on (see burial.js).
        body.alive = null;
        body.diedDay = this.todayNumber();
        body.diedText = this.dateText();
        this.drawBodyShape(body);
        this.scene.get('UI').showNote('A fallen raider has died of their wounds');
      }
    }
    if (this.gameOver) {
      return;
    }
    for (const v of this.villagers.filter((p) => this.isPrisoner(p) && !p.guestLeaving && !p.dead)) {
      const p = v.prisoner;
      p.hungry = this.isStarving(v) ? p.hungry + ms : 0;
      p.starved = p.starved || p.hungry > 0;
      if (!this.roomOf(v.tileX, v.tileY)) {
        this.escapePrisoner(v, 'The prison was broken open.');
      } else if (p.hungry >= PRISON.escapeAfter * DAY_LENGTH) {
        this.escapePrisoner(v, 'They were left to starve.');
      }
    }
  },

  // For hover info: a raider lying wounded (see bodyText in burial.js).
  fallenText(body) {
    const hours = Math.max(1, Math.ceil(body.alive / DAY_LENGTH * 24));
    let why = 'Villagers will bring them in';
    if (this.villagers.some((v) => v.buryTarget && v.buryTarget.bodyId === body.id)) {
      why = 'Someone is coming for them';
    } else if (this.hostilesHere()) {
      why = 'Will be brought in when the raiders are gone';
    } else if (this.freePrisonBeds().length === 0) {
      why = 'No free prison bed (Areas and Zones panel, Z)';
    }
    return 'A raider, badly wounded\nDies in about ' + hours + (hours === 1 ? ' hour' : ' hours') + '\n' + why;
  },

  // ----- THE PRISON -----

  // Is there a bed at (x, y) in a working prison? (Villagers don't sleep
  // there: see updateHomes in rooms.js.)
  isPrisonBed(x, y) {
    return this.isBedAt(x, y) && this.facilityAt('prison', x, y) !== null;
  },

  // The prison beds with no owner that nobody but "except" is bringing
  // someone to: [{ x, y }].
  freePrisonBeds(except) {
    return this.facilities('prison').flatMap((p) => p.furniture)
      .filter((b) => this.isBedAt(b.x, b.y) && !this.bedOwner(b.x, b.y)
        && !this.villagers.some((v) => v !== except && v.buryTarget && v.buryTarget.prison && v.buryTarget.x === b.x && v.buryTarget.y === b.y))
      .map((b) => ({ x: b.x, y: b.y }));
  },

  // ----- BRINGING THEM IN (work, see WORK in data/work.js) -----

  // Look for a fallen raider nobody is seeing to, and a free prison bed. Not
  // while there are still raiders about. Returns true if they took it on.
  findCaptureWork(villager) {
    const waiting = this.fallenRaiders().filter((b) => b.carrierId === null
      && !this.villagers.some((v) => v.buryTarget && v.buryTarget.bodyId === b.id));
    if (waiting.length === 0 || this.hostilesHere()) {
      return false;
    }
    const beds = this.freePrisonBeds(villager);
    if (beds.length === 0) {
      return false;
    }
    const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const here = { x: villager.tileX, y: villager.tileY };
    waiting.sort((a, b) => distance(a, here) - distance(b, here));
    for (const body of waiting) {
      if (this.shortestPath(villager, this.bodyGoals(body)) === null) {
        continue;   // can't get to them
      }
      beds.sort((a, b) => distance(a, body) - distance(b, body));
      const bed = beds.find((b) => this.shortestPath({ tileX: body.x, tileY: body.y }, this.sidesOf(b.x, b.y)) !== null);
      if (bed) {
        villager.buryTarget = { bodyId: body.id, x: bed.x, y: bed.y, prison: true };
        this.continueCapture(villager);
        return true;
      }
    }
    return false;
  },

  // The next part of it (from continueBury): walk to them and pick them up,
  // then carry them next to the bed (the lockUp job).
  continueCapture(villager) {
    const t = villager.buryTarget;
    const body = this.bodies.find((b) => b.id === t.bodyId);
    if (!body || body.alive === null || (body.carrierId !== null && body.carrierId !== villager.id)
        || !this.freePrisonBeds(villager).some((b) => b.x === t.x && b.y === t.y)) {
      this.giveUpBurial(villager);   // they died, or the bed is gone or taken
      return;
    }
    if (body.carrierId !== villager.id) {
      if (Math.max(Math.abs(body.x - villager.tileX), Math.abs(body.y - villager.tileY)) > 1) {
        this.walkForBurial(villager, this.bodyGoals(body), 'Going to fetch a wounded raider');
        return;
      }
      this.pickUpBody(villager, body);
    }
    const path = this.shortestPath(villager, this.sidesOf(t.x, t.y));
    if (path === null) {
      this.giveUpBurial(villager);
      return;
    }
    villager.path = path;
    villager.job = { type: 'lockUp', x: t.x, y: t.y };
    villager.task = JOBS.lockUp.going;
    villager.marker.setPosition(this.tileCenter(t.x), this.tileCenter(t.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // The lockUp job's check: a free prison bed, and someone carrying a fallen
  // raider to it.
  canLockUp(x, y) {
    const carrier = this.villagers.find((v) => v.buryTarget && v.buryTarget.prison && v.buryTarget.x === x && v.buryTarget.y === y
      && this.bodies.some((b) => b.id === v.buryTarget.bodyId && b.alive !== null && b.carrierId === v.id));
    return !!carrier && this.freePrisonBeds(carrier).some((b) => b.x === x && b.y === y);
  },

  // The job is done: they lie in the prison bed, bandaged.
  finishLockUp(villager, job) {
    const t = villager.buryTarget;
    villager.buryTarget = null;
    const body = t && this.bodies.find((b) => b.id === t.bodyId && b.carrierId === villager.id);
    if (!body) {
      return;
    }
    this.removeBody(body);
    this.addPrisoner(job.x, job.y);
  },

  // A new prisoner in the prison bed at (x, y). Returns them.
  addPrisoner(x, y) {
    const p = this.makeStranger();
    const v = this.makeVillager({
      id: this.nextVillagerId++, firstName: p.firstName, surname: p.surname, color: p.color, sex: p.sex,
      born: this.birthDateForAge(p.age), tileX: x, tileY: y, bed: { x: x, y: y },
      food: PRISON.food, health: PRISON.health, bandaged: true, knows: [],
      prisoner: { since: this.todayNumber(), goodDays: 0, askedDay: null, hungry: 0, starved: false, sure: false },
    });
    this.villagers.push(v);
    this.scene.get('UI').rebuildVillagerPanel();
    this.drawMap();   // (their dot on the bed)
    this.alert(v.name + ', a raider, is locked up. Click them to talk', v);
    this.addChronicle('Taken prisoner: ' + v.name, 'A raider was taken alive, and locked up.', 'event', this.lineFor('captured', { name: v.name }));
    this.nextAction(v);
    return v;
  },

  // ----- LIFE IN PRISON -----

  // From nextAction, before anything else: all a prisoner does, so that
  // nothing can send them out of the door. Returns false if this isn't one.
  prisonerAction(v) {
    if (!this.isPrisoner(v)) {
      return false;
    }
    v.job = null;
    if (v.path.length > 0) {
      this.takeStep(v);
      return true;
    }
    if (v.guestLeaving) {
      if (!this.guestLeaves(v)) {   // (off the map, like a guest: see quests.js)
        this.prisonerWaits(v, 'Free to go, but there is no way out');
      }
      return true;
    }
    if (this.isOnFire(v.tileX, v.tileY) && this.leaveFire(v)) {
      return true;
    }
    const room = this.roomOf(v.tileX, v.tileY);
    if (this.wantsSleep(v)) {
      const bed = v.bed;
      if (bed && (bed.x !== v.tileX || bed.y !== v.tileY) && room && this.roomOf(bed.x, bed.y) === room) {
        const path = this.shortestPath(v, [bed]);
        if (path && path.length > 0) {
          v.path = path;
          v.task = 'Going to bed';
          this.takeStep(v);
          return true;
        }
      }
      this.startSleeping(v, bed && bed.x === v.tileX && bed.y === v.tileY ? 'bed' : 'ground');
      return true;
    }
    // Now and then a step, but only inside the room.
    if (room && Math.random() < PRISON.stepChance) {
      const steps = STEPS.map((d) => ({ x: v.tileX + d.dx, y: v.tileY + d.dy }))
        .filter((t) => this.roomOf(t.x, t.y) === room && this.canStep(v.tileX, v.tileY, t.x, t.y)
          && !this.occupantOf(t.x, t.y, v) && !this.isOnFire(t.x, t.y));
      if (steps.length > 0) {
        v.task = 'Locked up';
        v.path = [Phaser.Utils.Array.GetRandom(steps)];
        this.takeStep(v);
        return true;
      }
    }
    this.prisonerWaits(v, 'Locked up' + (this.isSick(v) ? ', sick' : '') + (v.food < HUNGRY_AT ? ', hungry' : ''));
    return true;
  },

  // Stay put for a moment, then decide again.
  prisonerWaits(v, task) {
    v.task = task;
    v.marker.setVisible(false);
    v.waitTimer = this.time.delayedCall(PRISON.wait, () => {
      v.waitTimer = null;
      this.nextAction(v);
    });
  },

  // Once a day (from nextDay): each day with enough to eat makes a prisoner
  // more willing to join, each day of starving less.
  checkPrisoners() {
    for (const v of this.villagers.filter((p) => this.isPrisoner(p))) {
      const p = v.prisoner;
      p.goodDays = Math.max(0, p.goodDays + (p.starved ? -1 : 1));
      p.badDays = Math.max(0, (p.badDays || 0) + (p.starved ? 1 : -0.5));   // (starved days are forgotten slower than they came)
      p.starved = false;
    }
  },

  // They break out: a raider again, running for the edge of the map (see
  // leaveStep in combat.js). Drafted villagers can stop them.
  escapePrisoner(v, why) {
    const at = { tileX: v.tileX, tileY: v.tileY, health: v.health, facing: v.facing };
    this.alert(v.name + ' is escaping! ' + why, at, ALERTS.danger);
    this.addChronicle(v.name + ' escaped', why, 'event', this.lineFor('escaped', { name: v.name }));
    this.removeVillager(v);
    const fighter = this.makeFighter({ ...at, id: this.nextVillagerId++, side: 'raiders', name: 'Escaped prisoner',
      weapon: 'fists', goal: 'escape', fleeing: true });
    this.fighters.push(fighter);
    this.startFighters([fighter]);
  },

  // ----- THE PLAYER DECIDES (the card, see prison-window.js) -----

  // How likely they are to join when asked, 0 to 1.
  joinChance(v) {
    return v.prisoner.sure ? 1 : Math.min(PRISON.joinMost, PRISON.joinBase + PRISON.joinPerDay * v.prisoner.goodDays);
  },

  // Why they can't be asked now, or '' if they can.
  whyNotAsk(v) {
    if (this.headcount() >= MAX_VILLAGERS) {
      return 'The village is full';
    }
    const wait = v.prisoner.askedDay === null ? 0 : v.prisoner.askedDay + PRISON.askEvery - this.todayNumber();
    return wait > 0 ? 'Already asked: try again in ' + daysText(wait) : '';
  },

  // What the card shows, as plain data; null if they're no longer a prisoner.
  prisonerCard(id) {
    const v = this.villagers.find((p) => p.id === id && !p.dead);
    if (!v || !this.isPrisoner(v) || v.guestLeaving) {
      return null;
    }
    const p = v.prisoner;
    return { id: v.id, name: v.name,
      about: 'A raider, ' + this.ageOf(v) + ' years old, locked up ' +
        (this.todayNumber() > p.since ? 'for ' + daysText(this.todayNumber() - p.since) : 'today') + '.',
      state: 'Health ' + Math.floor(v.health) + '%, food ' + Math.floor(v.food) + '%' + (this.isSick(v) ? ', sick' : ''),
      chance: 'Willing to join: ' + Math.round(this.joinChance(v) * 100) + '% (more with each day they are fed)',
      word: this.letGoEffect(v) === 'wordOfMercy' ? 'Let go now: they speak well of you, and raids are half as likely for a year.'
        : this.letGoEffect(v) === 'wordOfCruelty' ? 'Let go now: they tell how you starved them, and raids are 1.5 times as likely for a year.'
        : 'Let go now: nothing comes of it. Feed them for ' + PRISON.mercyDays + ' days, and they will speak well of you.',
      whyNot: this.whyNotAsk(v) };
  },

  // Ask to join: yes makes them one of the village; no, and they can be asked
  // again some days later.
  askPrisoner(id) {
    const v = this.villagers.find((p) => p.id === id && this.isPrisoner(p) && !p.guestLeaving);
    if (!v || this.gameOver || this.whyNotAsk(v)) {
      return;
    }
    if (Math.random() >= this.joinChance(v)) {
      v.prisoner.askedDay = this.todayNumber();
      this.scene.get('UI').showNote(v.name + ' won\'t join, not yet');
      return;
    }
    v.prisoner = null;
    v.bed = null;   // (no longer a prison bed: they take another)
    v.knows = this.commonKnowledge(this.calendar.year);
    this.bringKnowledge(v);
    this.refreshHomes();
    this.drawMap();
    this.scene.get('UI').rebuildVillagerPanel();
    this.showEvent(v.name + ' joins the village',
      v.name + ' came as a raider, and stays as one of you. From today they work like everyone else. Their calling: ' +
      TRADES[v.calling].name + ' (see Villagers > Work).', false, null, 'people', this.lineFor('prisonerJoins', { name: v.name }));
    this.interrupt(v);
  },

  // What word they'd spread if they were let go now (a key of EFFECTS), or
  // null: well fed for some days, good; starved, bad (see PRISON).
  letGoEffect(v) {
    const p = v.prisoner;
    return this.isStarving(v) || p.starved || (p.badDays || 0) >= PRISON.cruelDays ? 'wordOfCruelty'
      : p.goodDays >= PRISON.mercyDays ? 'wordOfMercy' : null;
  },

  // Let go: they walk off the map, and tell the others how they were treated:
  // raids are less likely for a while, or more.
  letPrisonerGo(id) {
    const v = this.villagers.find((p) => p.id === id && this.isPrisoner(p) && !p.guestLeaving);
    if (!v || this.gameOver) {
      return;
    }
    const word = this.letGoEffect(v);
    if (word) {
      // (The newest word counts: the other one is forgotten.)
      this.effects = this.effects.filter((e) => e.key !== (word === 'wordOfMercy' ? 'wordOfCruelty' : 'wordOfMercy'));
      this.addEffect(word, PRISON.wordDays);
      this.scene.get('UI').showNote(v.name + (word === 'wordOfMercy' ? ' will speak well of you: raids are less likely for a year'
        : ' will not forget how you starved them: raids are more likely for a year'));
    }
    v.guestLeaving = true;
    v.bed = null;
    this.drawMap();
    this.addChronicle(v.name + ' was let go', 'A prisoner was set free.', 'event', this.lineFor('letGo', { name: v.name }));
    this.interrupt(v);
  },

  // ----- DEV TOOLS (World > Prisoners in dev-panel.js) -----

  // Every raider on the map falls, wounded.
  devRaidersFall() {
    const raiders = this.fighters.filter((f) => SIDES[f.side].canFall);
    for (const f of raiders) {
      this.killFighter(f, 'wounds', true);
    }
    return raiders.length > 0 ? null : 'No raiders on the map (Spawn some first)';
  },
  devAddPrisoner() {
    const bed = this.freePrisonBeds()[0];
    if (!bed) return 'No free prison bed (press Prison at screen centre first)';
    this.addPrisoner(bed.x, bed.y);
    return null;
  },
  // All prisoners: asked now, they say yes.
  devWillingPrisoners() {
    const all = this.villagers.filter((v) => this.isPrisoner(v));
    for (const v of all) {
      v.prisoner.sure = true;
      v.prisoner.askedDay = null;
    }
    return all.length > 0 ? null : 'No prisoners';
  },
  // All prisoners were fed for some days, or starved (what they tell when let go).
  devTreatPrisoners(well) {
    const all = this.villagers.filter((v) => this.isPrisoner(v));
    for (const v of all) {
      v.food = Math.max(v.food, 60);
      Object.assign(v.prisoner, { goodDays: well ? PRISON.mercyDays : 0, badDays: well ? 0 : PRISON.cruelDays + 1, starved: false });
    }
    return all.length > 0 ? null : 'No prisoners';
  },
  // All prisoners have starved for so long that they break out.
  devStarvePrisoners() {
    const all = this.villagers.filter((v) => this.isPrisoner(v));
    for (const v of all) {
      v.food = 0;
      v.prisoner.hungry = PRISON.escapeAfter * DAY_LENGTH;
    }
    return all.length > 0 ? null : 'No prisoners';
  },
});
