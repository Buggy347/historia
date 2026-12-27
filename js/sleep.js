// sleep.js - part of Historia (see DESIGN.md for how the files fit together).
//  Night and sleep: the time of day (NIGHT in settings.js), each villager's
//  rest (SLEEP), going to bed and waking up. Methods of the colony scene.
//  (The dark screen at night is drawn by the UI scene, see nightShade.)

Object.assign(ColonyScene.prototype, {

  // ----- DAY AND NIGHT -----

  // How far through the day it is: 0 = dawn, 0.5 = halfway, 1 = the next dawn.
  dayPart() {
    return this.calendar.timeToday / DAY_LENGTH;
  },

  // Is it night? (Night is the last part of each day, see NIGHT.)
  isNight() {
    return this.dayPart() >= NIGHT.start;
  },

  // How dark the screen is right now: 0 by day, NIGHT.darkness at night,
  // and in between at dusk and dawn.
  nightDarkness() {
    const t = this.dayPart();
    if (t < NIGHT.fade) {
      return NIGHT.darkness * (1 - t / NIGHT.fade);            // dawn: getting lighter
    }
    if (t < NIGHT.start) {
      return 0;                                                  // day
    }
    return NIGHT.darkness * Math.min(1, (t - NIGHT.start) / NIGHT.fade);   // dusk, then night
  },

  // ----- REST -----

  // Every frame, for each villager: asleep, rest goes up (faster in their own
  // bed); awake, it goes down. Same speed maths as hunger.
  updateRest(villager, delta) {
    const ms = delta * this.speed;
    if (villager.sleeping) {
      const time = villager.sleeping === 'bed' || villager.sleeping === 'sickbed' ? SLEEP.bedTime : SLEEP.groundTime;   // (sickbed: see facilities.js)
      villager.rest = Math.min(100, villager.rest + (ms / time) * 100);
    } else {
      // (Long workdays tire them faster: see POLICIES.)
      villager.rest = Math.max(0, villager.rest - (ms / SLEEP.awakeTime) * 100 * this.villageFactor('tiring') * this.traitFactor(villager, 'tiring'));
    }
  },

  // Out of rest: they walk and work slower (see takeStep and startJob).
  isExhausted(villager) {
    return villager.rest <= 0;
  },

  // ----- SLEEPING -----

  // Should this villager sleep now? At night, when tired, or if they were
  // asleep and aren't fully rested yet. (wasAsleep is set by nextAction.)
  // (A night owl stays up a little later: bedLater in TRAITS. The Guard on
  // the night watch sleeps in the morning instead: see isNightGuard, WATCH.)
  wantsSleep(villager) {
    if (this.isNightGuard(villager)) {
      return villager.rest < SLEEP.tiredAt || (villager.wasAsleep && villager.rest < 100) ||
        (this.dayPart() < WATCH.sleepUntil && villager.rest < WATCH.restedAt);
    }
    const later = (villager.traits || []).reduce((sum, t) => sum + ((TRAITS[t] && TRAITS[t].bedLater) || 0), 0);
    return this.dayPart() >= NIGHT.start + later || villager.rest < SLEEP.tiredAt ||
      (villager.wasAsleep && villager.rest < 100);
  },

  // Go to bed: their own bed if they have one and can get there (a little
  // child: a parent's, see sleepBedOf in family.js), otherwise they lie down
  // on the ground where they are (which rests them slower).
  goSleep(villager) {
    const own = this.sleepBedOf(villager);
    const bed = own && !this.isOnFire(own.x, own.y) ? own : null;   // (not in a burning bed)
    if (bed && villager.tileX === bed.x && villager.tileY === bed.y) {
      this.startSleeping(villager, 'bed');
      return;
    }
    if (bed) {
      const path = this.shortestPath(villager, [bed]);
      if (path && path.length > 0) {
        villager.task = 'Going to bed';
        villager.path = path;
        villager.marker.setPosition(this.tileCenter(bed.x), this.tileCenter(bed.y));
        villager.marker.setVisible(true);
        this.takeStep(villager);
        return;
      }
    }
    this.startSleeping(villager, 'ground');
  },

  // Fall asleep ('bed' or 'ground'). Every half second they wake for a moment
  // to decide again (nextAction): hungry, morning, an enemy close... and
  // mostly go straight back to sleep. The timer is kept in waitTimer, so an
  // order from the player wakes them up, like a rest.
  startSleeping(villager, where) {
    villager.sleeping = where;
    villager.task = where === 'bed' ? 'Sleeping in bed' : 'Sleeping on the ground';
    // A memory for their mood (see mood.js): the latest night's sleep counts.
    const memory = where === 'bed' ? 'sleptInBed' : 'sleptOnGround';
    villager.memories = villager.memories.filter((m) => m.key !== 'sleptInBed' && m.key !== 'sleptOnGround');
    this.addMemory(villager, memory);
    villager.marker.setVisible(false);
    villager.waitTimer = this.time.delayedCall(500, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
  },
});
