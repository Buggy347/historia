// mood.js - part of Historia (see DESIGN.md for how the files fit together).
//  Mood (MOOD and MOOD_CAUSES in settings.js): what makes each villager
//  happier or sadder, and their memories (slept well, mourning...). The
//  average mood feeds the village's stability (see politics.js), which sets
//  how fast everyone works. Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // Every MOOD.checkTime (game time): memories fade, and each villager's mood
  // drifts toward what their causes add up to.
  updateMoods(delta) {
    this.moodTimer = (this.moodTimer || 0) + delta * this.speed;
    if (this.moodTimer < MOOD.checkTime) {
      return;
    }
    const ms = this.moodTimer;
    this.moodTimer = 0;
    for (const v of this.villagers) {
      for (const memory of v.memories) {
        memory.timeLeft -= ms;
      }
      v.memories = v.memories.filter((m) => m.timeLeft > 0);
      const target = this.moodTarget(v);
      const step = (ms / MOOD.changeTime) * 100;
      v.mood = v.mood < target ? Math.min(target, v.mood + step) : Math.max(target, v.mood - step);
      this.checkMoodBreak(v, ms);
    }
  },

  // ----- MOOD BREAKS (see MOOD_BREAK and MOOD_BREAKS in settings.js) -----
  // v.moodBreak (saved): { kind, timeLeft } (ms of game time), or null.
  // v.breakCooldown (saved): ms until they can break again.

  // Every mood check: a break runs down and ends; or a grown-up at the
  // bottom of their mood may break (not children, the sick or the drafted).
  checkMoodBreak(v, ms) {
    if (v.moodBreak) {
      v.moodBreak.timeLeft -= ms;
      if (v.moodBreak.timeLeft <= 0) {
        this.endMoodBreak(v);
      }
      return;
    }
    if (v.breakCooldown > 0) {
      v.breakCooldown = Math.max(0, v.breakCooldown - ms);
      return;
    }
    if (this.gameOver || v.dead || v.mood >= MOOD_BREAK.below || this.noWork(v) || this.isSick(v) || v.drafted) {
      return;
    }
    if (Math.random() < MOOD_BREAK.chancePerDay * ms / DAY_LENGTH) {
      this.startMoodBreak(v);
    }
  },

  // Break down now: a kind of MOOD_BREAKS (picked by weight if not given).
  // Their own work is dropped (not a player's order), like falling sick.
  startMoodBreak(v, kind) {
    if (!MOOD_BREAKS[kind]) {
      const kinds = Object.keys(MOOD_BREAKS);
      let roll = Math.random() * kinds.reduce((sum, k) => sum + MOOD_BREAKS[k].weight, 0);
      kind = kinds.find((k) => (roll -= MOOD_BREAKS[k].weight) < 0) || kinds[0];
    }
    const days = Phaser.Math.FloatBetween(MOOD_BREAK.days[0], MOOD_BREAK.days[1]);
    v.moodBreak = { kind: kind, timeLeft: days * DAY_LENGTH };
    this.alert(v.name + ' has had enough: ' + MOOD_BREAKS[kind].name.toLowerCase(), v, ALERTS.warning);
    this.floatText(v, 'breaks down', '#fbb954');
    if (!v.hasOrder) {
      this.dropEverything(v);
      v.plantTarget = null;
      v.craftTarget = null;
    }
    this.interrupt(v);
  },

  // The break is over: they feel better for a while, and won't break again soon.
  endMoodBreak(v) {
    v.moodBreak = null;
    v.breakCooldown = MOOD_BREAK.cooldownDays * DAY_LENGTH;
    this.addMemory(v, 'catharsis');
  },

  // What a villager in a break does when nothing more urgent needs doing
  // (see nextAction: after eating, warmth and sleep, before work). Returns
  // true if it found something.
  moodBreakAction(v) {
    const kind = MOOD_BREAKS[v.moodBreak.kind];
    if (kind.does === 'binge' && v.food < MOOD_BREAK.bingeBelow && this.eatableFood() > 0) {
      this.goEat(v);   // (a whole meal from the stockpile, again and again)
      v.task = kind.task;
      return true;
    }
    if (kind.does === 'kick') {
      const r = MOOD_BREAK.kickRange;
      const targets = [];
      for (let y = v.tileY - r; y <= v.tileY + r; y++) {
        for (let x = v.tileX - r; x <= v.tileX + r; x++) {
          if (this.isBreakable(x, y)) {
            targets.push({ type: 'kick', x: x, y: y });
          }
        }
      }
      if (this.takeClosestJob(v, targets)) {
        return true;
      }
    }
    // Sulking (or nothing to eat or kick): wander about, doing nothing.
    this.waitThenStep(v);
    v.task = kind.task;
    return true;
  },

  // One kick at a wall or door (the job JOBS.kick): damage, as raiders do.
  finishKick(v, job) {
    const damage = Phaser.Math.Between(MOOD_BREAK.kickDamage[0], MOOD_BREAK.kickDamage[1]);
    this.floatText({ circle: { x: this.tileCenter(job.x), y: this.tileCenter(job.y) } }, '-' + damage, '#fbb954');
    this.damageTile(job.x, job.y, damage);
  },

  // Every cause that fits this villager right now: [{ text, value }, ...].
  // Checks first (in table order), then memories.
  moodCauses(v) {
    const list = [];
    // (A check may give a number: then that's the value. "name": a colony
    // method that fills in {name}, like the church's.)
    for (const cause of Object.values(MOOD_CAUSES)) {
      const got = cause.check && this[cause.check](v);
      if (got) {
        list.push({ text: cause.text.replace('{name}', cause.name ? this[cause.name](v) : ''),
                    value: typeof got === 'number' ? got : cause.value });
      }
    }
    const together = {};   // memories with a "most": { mourning: ['Ada', 'Bren'] }, the newest first
    for (const memory of v.memories) {
      const cause = MOOD_CAUSES[memory.key];
      if (cause && cause.most !== undefined) {
        (together[memory.key] = together[memory.key] || []).unshift(memory.about || '');
      } else if (cause) {
        list.push({ text: cause.text.replace('{name}', memory.about || ''), value: memory.value !== undefined ? memory.value : cause.value });
      }
    }
    // Those count together, but never for more than "most": "Mourning Ada and 4 others".
    for (const [key, names] of Object.entries(together)) {
      const cause = MOOD_CAUSES[key];
      const who = names.length <= 2 ? this.namesText(names) : names[0] + ' and ' + (names.length - 1) + ' others';
      list.push({ text: cause.text.replace('{name}', who), value: Math.max(cause.most, cause.value * names.length) });
    }
    return list;
  },

  // Where mood is heading: the base plus all the causes, from 0 to 100.
  moodTarget(v) {
    const total = this.moodCauses(v).reduce((sum, c) => sum + c.value, MOOD.base);
    return Phaser.Math.Clamp(total, 0, 100);
  },

  // A memory: something that happened and affects mood for a while (a key
  // of MOOD_CAUSES with "lasts"). about: a name, like who they're mourning.
  // The same memory again (about the same one) starts it over, not twice.
  // value: (optional) how much it's worth this time, instead of the cause's own.
  addMemory(v, key, about, value) {
    v.memories = v.memories.filter((m) => !(m.key === key && m.about === about));
    const memory = { key: key, timeLeft: MOOD_CAUSES[key].lasts };
    if (about) {
      memory.about = about;
    }
    if (value !== undefined) {
      memory.value = value;
    }
    v.memories.push(memory);
  },

  // 'happy', 'content' or 'unhappy'.
  moodLevel(v) {
    if (v.mood >= MOOD.happyAt) return 'happy';
    if (v.mood < MOOD.unhappyAt) return 'unhappy';
    return 'content';
  },

  // ----- THE CHECKS (see "check" in MOOD_CAUSES) -----

  // Their home, how many people share it, and how many of those are
  // others (not them or their partner): { room, people, others }, or null.
  moodHome(v) {
    const room = this.homeOf(v);
    if (!room) {
      return null;
    }
    const owners = this.roomOwners(room);
    const others = owners.filter((o) => o !== v && o.id !== v.partnerId).length;
    return { room: room, people: owners.length, others: others };
  },
  // A couple's room counts as a room of their own.
  moodOwnRoom(v)     { const h = this.moodHome(v); return !!h && h.others === 0; },
  moodSharedRoom(v)  { const h = this.moodHome(v); return !!h && h.others > 0; },
  moodWithPartner(v) { const p = this.partnerOf(v); return !!p && !!this.homeOf(v) && this.homeOf(v) === this.homeOf(p); },
  moodApartFromPartner(v) { return !!this.partnerOf(v) && !this.moodWithPartner(v); },
  moodSpacious(v)    { const h = this.moodHome(v); return !!h && h.room.size / h.people >= MOOD_SPACIOUS; },
  moodCramped(v)     { const h = this.moodHome(v); return !!h && h.room.size / h.people < MOOD_CRAMPED; },
  moodBedOutdoors(v) { return !!v.bed && !this.homeOf(v); },
  moodNoBed(v)       { return !this.sleepBedOf(v); },   // (a little child: a parent's bed counts)
  moodHungry(v)      { return v.food < HUNGRY_AT && !this.isStarving(v); },
  moodStarving(v)    { return this.isStarving(v); },
  moodTired(v)       { return v.rest < SLEEP.tiredAt && !this.isExhausted(v); },
  moodExhausted(v)   { return this.isExhausted(v); },
  moodCold(v)        { return this.isCold(v) && v.warmth > 0; },
  moodFreezing(v)    { return v.warmth <= 0; },
  moodSick(v)        { return this.isSick(v); },
  moodHurt(v)        { return v.bleeding || v.health < 50; },
  // A villager's body (or a raider's) left lying for a day or more (see burial.js).
  moodUnburied(v)        { return this.unburiedFor(false); },
  moodUnburiedRaiders(v) { return this.unburiedFor(true); },
  // Traits (see TRAITS in data/traits.js).
  moodCheerful(v)      { return this.hasTrait(v, 'cheerful'); },
  moodGluttonHungry(v) { return this.hasTrait(v, 'glutton') && v.food < HUNGRY_AT; },

  // ----- TRAITS (TRAITS in data/traits.js) -----

  hasTrait(v, key) {
    return !!v.traits && v.traits.includes(key);
  },

  // All of a villager's traits' factors for "key" multiplied (1 = no change).
  traitFactor(v, key) {
    let f = 1;
    for (const t of v.traits || []) {
      const factors = TRAITS[t] && TRAITS[t].factors;
      if (factors && factors[key] !== undefined) f *= factors[key];
    }
    return f;
  },

  // One trait, sometimes two (TRAIT_RULES.twoChance), all different. With
  // parents (a child): each may come from a parent (TRAIT_RULES.inheritChance).
  rollTraits(parents) {
    const all = Object.keys(TRAITS);
    const fromParents = [];
    for (const p of parents || []) {
      for (const t of p.traits || []) if (TRAITS[t] && !fromParents.includes(t)) fromParents.push(t);
    }
    const count = Math.random() < TRAIT_RULES.twoChance ? 2 : 1;
    const traits = [];
    while (traits.length < count) {
      const inherited = fromParents.filter((t) => !traits.includes(t));
      const pool = inherited.length > 0 && Math.random() < TRAIT_RULES.inheritChance
        ? inherited : all.filter((t) => !traits.includes(t));
      traits.push(Phaser.Utils.Array.GetRandom(pool));
    }
    return traits;
  },
});
