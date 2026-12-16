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
    }
  },

  // Every cause that fits this villager right now: [{ text, value }, ...].
  // Checks first (in table order), then memories.
  moodCauses(v) {
    const list = [];
    for (const cause of Object.values(MOOD_CAUSES)) {
      if (cause.check && this[cause.check](v)) {
        list.push({ text: cause.text, value: cause.value });
      }
    }
    for (const memory of v.memories) {
      const cause = MOOD_CAUSES[memory.key];
      if (cause) {
        list.push({ text: cause.text.replace('{name}', memory.about || ''), value: cause.value });
      }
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
  addMemory(v, key, about) {
    v.memories = v.memories.filter((m) => !(m.key === key && m.about === about));
    const memory = { key: key, timeLeft: MOOD_CAUSES[key].lasts };
    if (about) {
      memory.about = about;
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
