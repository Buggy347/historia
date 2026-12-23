// sickness.js - part of Historia (see DESIGN.md for how the files fit together).
//  Sickness: villagers catching a disease (see DISEASES in settings.js), being
//  sick (no work, losing health), passing it to villagers close by, and
//  getting better (then immune). Herbal remedies (HERBS), brought to the sick.
//  villager.herbsLeft: ms their last remedy still helps.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // Is this villager sick right now?
  isSick(villager) {
    return villager.sickness !== null;
  },

  // A villager catches a disease (a key of DISEASES). How long it lasts and
  // how hard it hits them is rolled now, so it's different for everyone.
  // Returns true if they caught it (not if they're already sick or immune).
  // why: optional, said in the alert ("from eating raw rye").
  makeSick(villager, diseaseKey, why) {
    const disease = DISEASES[diseaseKey];
    if (villager.dead || this.isSick(villager) || villager.immune.includes(diseaseKey)) {
      return false;
    }
    const days = Phaser.Math.FloatBetween(disease.days[0], disease.days[1]);
    villager.sickness = {
      disease: diseaseKey,
      timeLeft: days * DAY_LENGTH,   // ms of game time until it's over
      damagePerDay: Phaser.Math.Between(disease.damagePerDay[0], disease.damagePerDay[1]) *
        this.traitFactor(villager, 'sickDamage'),   // (sickly: worse, see TRAITS)
    };
    this.floatText(villager, 'sick', '#cddf6c');
    this.alert(villager.name + ' has caught ' + disease.cause + (why ? ' ' + why : ''), villager);
    this.hint('sick');
    // Drafted: they leave the fight to rest. (On purpose, the player may draft
    // them again: then they fight while sick, see toggleDraft and nextAction.)
    if (villager.drafted) {
      villager.drafted = false;
      villager.attackTargetId = null;
      this.dropEverything(villager);
      this.alert(villager.name + ' is too sick to fight', villager, ALERTS.warning);
    }
    // Sick villagers don't work: drop the work they were doing (but not a
    // player's order), and decide again right now.
    if (!villager.hasOrder) {
      this.dropEverything(villager);
      villager.plantTarget = null;
      villager.craftTarget = null;
    }
    this.interrupt(villager);
    return true;
  },

  // Every frame, for each villager: a sick villager loses health (through
  // hurt, so death is told as "died of the plague"), and when the sickness
  // is over they get better and, for some diseases, can't catch it again.
  updateSickness(villager, delta) {
    if (!this.isSick(villager)) {
      return;
    }
    const ms = delta * this.speed;
    const s = villager.sickness;
    const disease = DISEASES[s.disease];
    // (In a hospital sickbed, or with a remedy, it hurts less and passes
    // sooner: careFactor in facilities.js.)
    if (villager.herbsLeft > 0) {
      villager.herbsLeft -= ms;
    }
    this.hurt(villager, (ms / DAY_LENGTH) * s.damagePerDay * this.careFactor(villager, 'damage'), disease.cause);
    if (villager.dead) {
      return;
    }
    s.timeLeft -= ms * this.careFactor(villager, 'recover');
    if (s.timeLeft <= 0) {
      villager.sickness = null;
      if (disease.immuneAfter) {
        villager.immune.push(s.disease);
      }
      this.floatText(villager, 'recovered', '#91db69');
      this.interrupt(villager);   // back to work
    }
  },

  // Does the village keep the sick apart (the Quarantine tech) from this
  // villager's disease? Only diseases that spread.
  isQuarantined(villager) {
    return this.isSick(villager) && DISEASES[villager.sickness.disease].spreadChance > 0
      && this.knows('quarantine');
  },

  // What a sick villager does when nothing else needs doing (see nextAction):
  // bring what they carry to the stockpile, eat when hungry, else rest.
  // With Quarantine they rest in their bed (or stand still, with no bed)
  // instead of wandering among the others.
  sickAction(villager) {
    if (this.isCarrying(villager) && this.deliverGoods(villager)) {
      // bringing it to the stockpile (if it can't be reached: on below)
    } else if (villager.food < HUNGRY_AT && (this.eatableFood() > 0 || this.carriedFood(villager) > 0) &&
               !this.waitsForMeal(villager)) {
      this.goEat(villager);
    } else if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
      // cold: somewhere warm (see warmth.js)
    } else if (this.remedyBringerOf(villager) && !villager.wasAsleep) {
      this.holdStill(villager);   // someone is bringing a remedy (someone lying in bed just stays there)
      villager.task = 'Sick (waiting for a remedy)';
    } else if (this.wantsSickbed(villager) && this.goToSickbed(villager)) {
      // in a hospital sickbed, day and night (see facilities.js)
    } else if (this.wantsSleep(villager)) {
      this.goSleep(villager);   // night or tired: to bed, like everyone (see sleep.js)
    } else if (this.isQuarantined(villager)) {
      const hungry = this.waitsForMeal(villager) ? ', waiting for a meal' : '';
      if (this.sleepBedOf(villager)) {
        this.goSleep(villager);   // (to their bed, and lie down there)
        villager.task = villager.sleeping === 'bed' ? 'Sick (kept apart, in bed' + hungry + ')'
          : villager.sleeping ? 'Sick (kept apart' + hungry + ')' : 'Sick (going to bed, kept apart)';
      } else {
        this.holdStill(villager);
        villager.task = 'Sick (kept apart' + hungry + ')';
      }
    } else {
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      villager.task = 'Sick (resting)';   // (after waitThenStep, which says "Wandering")
    }
  },

  // ----- HERBAL REMEDIES (see HERBS; needs the Herbalism tech) -----
  // Work (see WORK): bring the closest sick villager without a remedy one,
  // wherever they are. First a herb from the stockpile (the 'fetchHerbs'
  // job), then to them (the 'giveRemedy' job). Returns true if this villager
  // took it on.
  findRemedyWork(villager) {
    if (!this.isRemedyWanted(villager)) {
      return false;
    }
    return this.fetchForPatient(villager, 'fetchHerbs', this.villagers.filter((p) => p !== villager &&
      this.needsRemedy(p) && p.path.length === 0 && !this.remedyBringerOf(p)));
  },

  // Take on fetching something from the stockpile for the closest of these
  // patients they can reach (jobType: 'fetchHerbs' or 'fetchMeal'). Returns
  // true if this villager took it on.
  fetchForPatient(villager, jobType, patients) {
    const distance = (p) => Math.abs(p.tileX - villager.tileX) + Math.abs(p.tileY - villager.tileY);
    patients.sort((a, b) => distance(a) - distance(b));
    for (const patient of patients) {
      if (this.shortestPath(villager, this.sidesOf(patient.tileX, patient.tileY)) === null) {
        continue;
      }
      const path = this.shortestPath(villager, this.stockTiles(jobType === 'fetchHerbs' ? 'herbs' : this.foodsInStock()));
      if (path === null) {
        return false;
      }
      const goal = path.length > 0 ? path[path.length - 1] : { x: villager.tileX, y: villager.tileY };
      villager.path = path;
      villager.job = { type: jobType, x: goal.x, y: goal.y, patientId: patient.id };
      villager.task = JOBS[jobType].going;
      villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
      villager.marker.setVisible(true);
      this.nextAction(villager);   // walks there, then takes it
      return true;
    }
    return false;
  },

  // Sick, and no remedy helping them now? (Not someone drafted, who won't
  // wait for it, or being carried off by a raider.)
  needsRemedy(v) {
    return !v.dead && !v.drafted && !v.carriedBy && this.isSick(v) && !(v.herbsLeft > 0);
  },

  // Could someone (but "except") be brought a remedy now: the village knows
  // Herbalism, there's a herb nobody else is fetching, and someone sick?
  isRemedyWanted(except) {
    const fetching = this.villagers.filter((v) => !v.dead && v !== except && v.job && v.job.type === 'fetchHerbs').length;
    return this.knows('herbalism') && this.stock.herbs - fetching >= 1
      && this.villagers.some((p) => p !== except && this.needsRemedy(p));
  },

  // The villager bringing this one a remedy, or giving it (or null).
  remedyBringerOf(patient) {
    return this.villagers.find((t) => !t.dead && t.job && (t.job.type === 'fetchHerbs' || t.job.type === 'giveRemedy')
      && t.job.patientId === patient.id) || null;
  },

  // The 'fetchHerbs' job's check: a herb in the stockpile, and still needed.
  canFetchHerbs(x, y, job) {
    return this.stock.herbs >= 1 && this.villagers.some((p) => p.id === job.patientId && this.needsRemedy(p));
  },

  // A herb in hand: off to the patient, where they are now. (If they can't
  // be reached any more, the herb goes back to the stockpile, see nextAction.)
  finishFetchHerbs(villager, job) {
    this.addStock('herbs', -1);
    this.addCarried(villager, 'herbs', 1);
    this.bringToPatient(villager, 'giveRemedy', job.patientId);
  },

  // Off to the patient with what was fetched for them ('giveRemedy' or 'giveMeal').
  bringToPatient(villager, jobType, patientId) {
    const patient = this.villagers.find((p) => p.id === patientId);
    const path = this.shortestPath(villager, this.sidesOf(patient.tileX, patient.tileY));
    if (path !== null) {
      villager.path = path;
      villager.job = { type: jobType, x: patient.tileX, y: patient.tileY, patientId: patient.id };
      villager.task = JOBS[jobType].going;
      villager.marker.setPosition(this.tileCenter(patient.tileX), this.tileCenter(patient.tileY));
      villager.marker.setVisible(true);
    }
  },

  // The 'giveRemedy' job's check: the patient still needs it, and is still
  // about where they were.
  canGiveRemedy(x, y, job) {
    const patient = this.villagers.find((p) => p.id === job.patientId);
    return !!patient && this.needsRemedy(patient) && Math.abs(patient.tileX - x) + Math.abs(patient.tileY - y) <= 2;
  },

  // The remedy is given: it helps for HERBS.remedyTime.
  finishRemedy(villager, job) {
    if (this.carriedOf(villager, 'herbs') < 1) {
      return;   // (they lost it on the way)
    }
    const patient = this.villagers.find((p) => p.id === job.patientId);
    this.addCarried(villager, 'herbs', -1);
    patient.herbsLeft = HERBS.remedyTime;
    this.floatText(patient, 'remedy', '#91db69');
  },

  // ----- MEALS FOR THE SICK KEPT APART (see SICK_MEALS) -----
  // Walking to the stockpile to eat, a quarantined villager would pass the
  // sickness on to everyone there. So they wait, and a meal is brought.

  // Hungry, sick and kept apart: should a meal be brought to them?
  needsMeal(v) {
    return !v.dead && !v.drafted && !v.carriedBy && v.food < HUNGRY_AT &&
      (this.isQuarantined(v) || (this.isPrisoner(v) && !v.guestLeaving));   // (prisoners always, see prisoners.js)
  },

  // Do they stay where they are for it? Not if there's no food or nobody
  // healthy to bring it, nor once they're so hungry that they go themselves
  // (unless it's on its way, and they're not starving yet).
  waitsForMeal(v) {
    return this.needsMeal(v) && this.eatableFood() > 0 &&
      (v.food >= SICK_MEALS.selfBelow || (v.food > 0 && !!this.mealBringerOf(v))) &&
      this.villagers.some((o) => o !== v && !o.dead && !o.carriedBy && !o.drafted && !o.held && !this.noWork(o) && !this.isSick(o));
  },

  // The villager bringing this one a meal, or handing it over (or null).
  mealBringerOf(patient) {
    return this.villagers.find((t) => !t.dead && t.job && (t.job.type === 'fetchMeal' || t.job.type === 'giveMeal')
      && t.job.patientId === patient.id) || null;
  },

  // Work (see WORK): bring the closest one a meal: first to the stockpile
  // (the 'fetchMeal' job), then to them ('giveMeal'), like a remedy.
  findMealWork(villager) {
    if (this.eatableFood() <= 0) {
      return false;
    }
    return this.fetchForPatient(villager, 'fetchMeal', this.villagers.filter((p) => p !== villager &&
      this.needsMeal(p) && p.path.length === 0 && !this.mealBringerOf(p)));
  },

  // The 'fetchMeal' job's check: food in the stockpile, and still needed.
  canFetchMeal(x, y, job) {
    return this.eatableFood() > 0 && this.villagers.some((p) => p.id === job.patientId && this.needsMeal(p));
  },

  // A meal in hand: off to the patient. (Can't be reached any more: the food
  // goes back to the stockpile, see nextAction.)
  finishFetchMeal(villager, job) {
    for (const [item, n] of Object.entries(this.takeMeal())) {
      this.addCarried(villager, item, n);
    }
    this.bringToPatient(villager, 'giveMeal', job.patientId);
  },

  // The 'giveMeal' job's check: still hungry, and still about where they were.
  canGiveMeal(x, y, job) {
    const patient = this.villagers.find((p) => p.id === job.patientId);
    return !!patient && this.needsMeal(patient) && Math.abs(patient.tileX - x) + Math.abs(patient.tileY - y) <= 2;
  },

  // The patient eats what was brought.
  finishMeal(villager, job) {
    if (this.carriedFood(villager) <= 0) {
      return;   // (they lost it on the way)
    }
    const patient = this.villagers.find((p) => p.id === job.patientId);
    this.mealEaten(patient, this.eatCarriedMeal(villager));
    this.floatText(patient, 'fed', '#91db69');
  },

  // Once per frame: every SICKNESS_CHECK_TIME (game time), each sick villager
  // may pass their disease to each healthy villager close by. With
  // Quarantine (see isQuarantined), only to those in the same room as them
  // (or, outdoors, outdoors too): walls keep it in.
  spreadSickness(delta) {
    this.sicknessTimer += delta * this.speed;
    if (this.sicknessTimer < SICKNESS_CHECK_TIME) {
      return;
    }
    this.sicknessTimer -= SICKNESS_CHECK_TIME;
    const sick = this.villagers.filter((v) => this.isSick(v));
    for (const from of sick) {
      const disease = DISEASES[from.sickness.disease];
      const room = this.isQuarantined(from) ? this.roomOf(from.tileX, from.tileY) : undefined;
      for (const to of this.villagers) {
        const distance = Math.abs(to.tileX - from.tileX) + Math.abs(to.tileY - from.tileY);
        if (to !== from && !this.isSick(to) && distance <= disease.spreadRange
            && (room === undefined || this.roomOf(to.tileX, to.tileY) === room)
            && Math.random() < disease.spreadChance * this.traitFactor(to, 'catchChance') * this.villageFactor('catchChance')) {
          this.makeSick(to, from.sickness.disease);
        }
      }
    }
  },

  // Up to "count" random villagers who can still catch a disease fall sick
  // with it. Returns the ones who did.
  sickenSome(diseaseKey, count) {
    const healthy = Phaser.Utils.Array.Shuffle(this.villagers.filter((v) =>
      !v.dead && !this.isSick(v) && !v.immune.includes(diseaseKey)));
    const sick = healthy.slice(0, count);
    for (const v of sick) {
      this.makeSick(v, diseaseKey);
    }
    return sick;
  },

  // A disease event (see EVENTS, for example blackDeath): some villagers who
  // can still catch it fall sick, and a banner tells the player. Any disease
  // event can use this: the event's entry says which disease, how many and
  // the banner text.
  startOutbreak(key) {
    const event = EVENTS[key];
    // (More or fewer where the event is stronger or weaker, see eventSeverity.)
    const count = Math.max(1, Math.round((event.firstSick || 1) * this.eventSeverity(key)));
    const sick = this.sickenSome(event.disease, count);
    if (sick.length === 0) {
      return false;   // (it doesn't count as an event, see startEvent)
    }
    // A choice to throw away what causes it (see EVENTS.ergotism): "throwAway"
    // is an item, with the labels of the two buttons.
    const text = this.outbreakText(event.text, sick.length);
    if (event.throwAway && this.stock[event.throwAway] > 0) {
      this.showEvent(event.title, text, false, { kind: 'throwAway', key: key });   // (see ASKS)
    } else {
      this.showEvent(event.title, text, false, null, null, undefined, 'danger');
    }
  },

  // An outbreak's text for how many really fell sick: {Sick} = "One of your
  // people", "Two of your people"... ({sick} the same in small letters), and
  // {one|more} picks the first word for one sick villager, the second for
  // more ({has|have}).
  outbreakText(text, count) {
    const words = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
    const who = (words[count - 1] || String(count)) + ' of your people';
    return text
      .replace(/\{Sick\}/g, who)
      .replace(/\{sick\}/g, who.charAt(0).toLowerCase() + who.slice(1))
      .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (all, one, more) => count === 1 ? one : more);
  },
});
