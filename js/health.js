// health.js - part of Historia (see DESIGN.md for how the files fit together).
//  Health and death: hurting and healing, wounds and tending them, death
//  (hurt, killVillager). (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- HEALTH AND DEATH -----
  // The ONE way to hurt a villager. Starving uses it now; a plague or a raid
  // can use it later. "cause" is what goes in the message if they die, like
  // 'starvation' -> "Ada has died of starvation."
  hurt(villager, amount, cause) {
    if (villager.dead) {
      return;
    }
    villager.health = Math.max(0, villager.health - amount);
    if (villager.health <= 0) {
      // Fighters (raiders...) can be hurt the same way (see combat.js).
      if (this.fighters.includes(villager)) {
        this.killFighter(villager, cause);
      } else {
        this.killVillager(villager, cause);
      }
    }
  },

  // Heal a villager a bit (never above 100).
  heal(villager, amount) {
    villager.health = Math.min(100, villager.health + amount);
  },

  // A hit that landed on a villager: it may leave a bleeding wound (see WOUND).
  wound(villager, damage) {
    if (!villager.dead && !villager.bleeding && damage >= WOUND.minDamage && Math.random() < WOUND.bleedChance) {
      villager.bleeding = true;
      villager.bleedTime = 0;
      this.floatText(villager, 'bleeding', '#b33831');
      this.alert(villager.name + ' is bleeding', villager);
    }
  },

  // Every frame: a bleeding villager loses health and clots after a while;
  // otherwise they heal (faster when bandaged). Starving or sickness stops healing.
  updateWound(villager, delta) {
    const ms = delta * this.speed;
    if (villager.careLeft > 0) {
      villager.careLeft -= ms;   // a hospital treatment wearing off (see facilities.js)
    }
    if (villager.bleeding) {
      villager.bleedTime += ms;
      if (villager.bleedTime >= WOUND.clotTime) {
        villager.bleeding = false;   // it stopped by itself
      } else {
        this.hurt(villager, (ms / WOUND.bleedLossTime) * 100, 'bleeding');
      }
    } else if (!this.isStarving(villager) && !this.isSick(villager)) {
      const time = villager.bandaged ? WOUND.bandagedRecoverTime : HEALTH_RECOVER_TIME;
      this.heal(villager, (ms / time) * 100 * this.careFactor(villager, 'heal'));   // (faster in a hospital)
      if (villager.health >= 100) {
        villager.bandaged = false;   // fully healed: the bandage comes off
      }
    }
  },

  // Look for a bleeding villager nobody is tending yet. Returns true if this
  // villager took it on: an ordinary job (see JOBS) aimed at the patient.
  // only (optional): a function that says which patients count (in the shelter:
  // those in there, see shelter.js).
  findTendWork(villager, only) {
    const patients = this.villagers.filter((p) => p !== villager && p.bleeding && !p.dead
      && !this.tenderOf(p) && (!only || only(p)));
    const distance = (p) => Math.abs(p.tileX - villager.tileX) + Math.abs(p.tileY - villager.tileY);
    patients.sort((a, b) => distance(a) - distance(b));
    for (const patient of patients) {
      const path = this.shortestPath(villager, this.sidesOf(patient.tileX, patient.tileY));
      if (path !== null) {
        villager.path = path;
        villager.job = { type: 'tend', x: patient.tileX, y: patient.tileY, patientId: patient.id };
        villager.task = JOBS.tend.going;
        villager.marker.setPosition(this.tileCenter(patient.tileX), this.tileCenter(patient.tileY));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // walks there, then starts the job
        return true;
      }
    }
    return false;
  },

  // Bedtime (see nextAction): someone bleeds and nobody is on the way. Is
  // this villager the one to get up for them? The closest who can, a Healer
  // first. Returns true if they're on their way (see findTendWork).
  wakesToTend(villager) {
    const can = (v) => this.isAble(v) && !v.bleeding && !v.job && !v.carriedBy;
    if (!can(villager)) {
      return false;
    }
    const patients = this.villagers.filter((p) => p !== villager && p.bleeding && !p.dead && !this.tenderOf(p));
    return patients.some((p) => {
      const spots = this.sidesOf(p.tileX, p.tileY);
      const able = this.villagers.filter((v) => v !== p && can(v) && this.canReach(v.tileX, v.tileY, spots));
      able.sort((a, b) => (b.trade === 'heal') - (a.trade === 'heal') || this.tilesApart(a, p) - this.tilesApart(b, p) || a.id - b.id);
      return able[0] === villager && this.findTendWork(villager, (o) => o === p);
    });
  },

  // The villager on their way to tend this one's wound, or tending it (or
  // null). The patient waits for them (see nextAction), like a learner waits
  // for a teacher.
  tenderOf(villager) {
    return this.villagers.find((t) => !t.dead && t.job && t.job.type === 'tend'
      && t.job.patientId === villager.id) || null;
  },

  // A villager dies: they're taken out of the village (removeVillager),
  // everyone mourns, and the player is told. What they carried is lost.
  killVillager(villager, cause) {
    if (villager.dead) {
      return;
    }
    const guest = this.isOutsider(villager);   // (or a prisoner; a stranger: not counted, nor mourned, see quests.js)
    if (!guest) {
      this.chronicleStats.deaths++;   // for the chronicle's summary
    }
    // Killed by the raiders here now, or bled to death from their wounds: the
    // banner at the end of the raid says so (see checkRaidOver in combat.js).
    if (this.raid && this.raid.hurt.includes(villager.id) && (cause === SIDES.raiders.killer || cause === 'bleeding')) {
      this.raid.dead.push(villager.name);
    }
    const f = villager.sex === 'f';
    const line = this.lineFor('died', { name: villager.name, cause: cause, age: this.ageOf(villager),
      He: f ? 'She' : 'He', his: f ? 'her' : 'his' }) + this.childLostLine(villager);
    const lost = this.removeVillager(villager);
    this.addBody(villager, cause);   // their body stays where they fell (see burial.js)

    // Everyone mourns them (see mood.js); their partner takes it hardest,
    // and is single again (see family.js).
    for (const other of guest ? [] : this.villagers) {
      if (other.partnerId === villager.id) {
        this.addMemory(other, 'lostPartner', villager.name);
        other.partnerId = null;
      } else {
        this.addMemory(other, 'mourning', villager.name);
      }
    }
    this.forgetAwayPartner(villager.id);   // a partner who is away is single again (see away.js)

    // The news. If that was the last villager, at home or away, the game is over.
    const message = villager.name + ' has died of ' + cause + '.' + this.childLostText(villager);
    if (this.headcount() === 0) {
      this.endVillage(message, line);
    } else {
      this.showEvent(villager.name + ' has died',
        message + (this.ownVillagers().length > 0 ? this.knowledgeLostText(lost) + this.burialNote() : '') + this.emptyVillageText(),
        false, null, 'people', line, 'deaths');
    }
  },

  // Nobody is left, at home or away (see headcount in away.js): the game is
  // over. message: what happened last; line: the chronicler's words for it.
  endVillage(message, line) {
    this.gameOver = true;
    this.showEvent(this.villageName + ' is gone',
      message + '\n\nNobody is left. The story of ' + this.villageName + ':\n' + this.chronicleSummary().join('\n')
      + '\n\nPress C to read the chronicle. Reload the page to start again.', true, null, 'village',
      (line ? line + ' ' : '') + this.lineFor('villageGone'));
  },

  // For a banner: nobody is at home, but someone away may still come back
  // (the game goes on, and waits for them). '' if someone is at home.
  emptyVillageText() {
    if (this.ownVillagers().length > 0 || this.away.length === 0) {
      return '';
    }
    const days = Math.max(1, Math.min(...this.away.map((e) => e.back)) - this.todayNumber());
    return '\n\nNobody is at home now. ' + this.villageName + ' stands empty, and waits for ' +
      this.namesText(this.away.map((e) => e.villager.name)) + ' (back in about ' + days + (days === 1 ? ' day' : ' days') + ', if all goes well).';
  },

  // Take a villager out of the village, for good (they died, or left: see
  // leaveVillage in politics.js): stop everything they were doing, remove
  // them from the map and the panel. They count as "dead" from now on, so
  // nothing still pointing at them uses them. Returns the techs the village
  // no longer knows (see research.js).
  removeVillager(villager) {
    villager.dead = true;

    // Stop whatever they were doing (walking, working, resting, orders,
    // building), so no timer or animation tries to move them later.
    this.tweens.killTweensOf(villager.circle);
    this.stopWorkBar(villager);
    if (villager.waitTimer) {
      villager.waitTimer.remove();
      villager.waitTimer = null;
    }
    this.clearQueue(villager);
    this.releaseBuild(villager);   // their blueprint is free for someone else
    villager.path = [];
    villager.job = null;
    villager.carried = {};

    // Let go of them before removing their body from the map.
    if (this.selection.includes(villager)) {
      this.selectMany(this.selection.filter((v) => v !== villager));
    }
    if (this.following === villager) {
      this.stopFollowing();
    }
    for (const thing of [villager.circle, villager.marker, villager.workBar,
                         villager.eyes, ...Object.values(villager.carryDots)]) {
      thing.destroy();
    }

    // Take them off the list of villagers, and redo the panel without them.
    this.villagers.splice(this.villagers.indexOf(villager), 1);
    this.scene.get('UI').rebuildVillagerPanel();
    if (villager.weapon) {
      this.weaponsChanged();   // their spear is lost with them
    }
    this.drawMap();   // their bed is free now: no owner dot, someone else may take it

    // The leader is gone: a new one is found soon (see leader.js), once the
    // game runs again (after the banner that says what happened).
    if (this.isLeader(villager)) {
      this.time.delayedCall(1, () => this.checkLeader());
    }

    if (this.isGuest(villager)) {
      this.guestGone();   // their quest may have failed (see quests.js)
    }

    // What only they knew is lost (see research.js).
    const lost = this.updateKnown();
    this.researchChanged();
    return lost;
  },

  // For a banner: the knowledge the village lost (a list of TECHS keys), and
  // which of it is written down. '' if none.
  knowledgeLostText(lost) {
    if (lost.length === 0) {
      return '';
    }
    let text = '\n\nKnowledge lost: ' + lost.map((key) => TECHS[key].name).join(', ')
      + '. Nobody left in the village knows ' + (lost.length === 1 ? 'it' : 'them') + '.';
    // Written down? Then it can be read back (see RECORDS).
    const kept = lost.filter((key) => this.recordCopies(key) > 0);
    if (kept.length > 0) {
      text += '\n\nWritten down: ' + kept.map((key) => TECHS[key].name).join(', ')
        + '. Someone who can read can learn ' + (kept.length === 1 ? 'it' : 'them') + ' again from the stockpile.';
    }
    return text;
  },

  // Is this villager starving? That's when their food has run out (0).
  isStarving(villager) {
    return villager.food <= 0;
  },
});
