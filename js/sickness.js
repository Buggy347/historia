// sickness.js - part of Historia (see DESIGN.md for how the files fit together).
//  Sickness: villagers catching a disease (see DISEASES in settings.js), being
//  sick (no work, losing health), passing it to villagers close by, and
//  getting better (then immune). Methods of the colony scene.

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
    // (In a hospital sickbed it hurts less and passes sooner: careFactor in facilities.js.)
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
    } else if (villager.food < HUNGRY_AT && (this.eatableFood() > 0 || this.carriedFood(villager) > 0)) {
      this.goEat(villager);
    } else if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
      // cold: somewhere warm (see warmth.js)
    } else if (this.wantsSickbed(villager) && this.goToSickbed(villager)) {
      // in a hospital sickbed, day and night (see facilities.js)
    } else if (this.wantsSleep(villager)) {
      this.goSleep(villager);   // night or tired: to bed, like everyone (see sleep.js)
    } else if (this.isQuarantined(villager)) {
      if (this.sleepBedOf(villager)) {
        this.goSleep(villager);   // (to their bed, and lie down there)
        villager.task = villager.sleeping === 'bed' ? 'Sick (kept apart, in bed)'
          : villager.sleeping ? 'Sick (kept apart)' : 'Sick (going to bed, kept apart)';
      } else {
        this.holdStill(villager);
        villager.task = 'Sick (kept apart)';
      }
    } else {
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      villager.task = 'Sick (resting)';   // (after waitThenStep, which says "Wandering")
    }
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
      return;
    }
    // A choice to throw away what causes it (see EVENTS.ergotism): "throwAway"
    // is an item, with the labels of the two buttons.
    const text = this.outbreakText(event.text, sick.length);
    if (event.throwAway && this.stock[event.throwAway] > 0) {
      this.showEvent(event.title, text, false, { kind: 'throwAway', key: key });   // (see ASKS)
    } else {
      this.showEvent(event.title, text);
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
