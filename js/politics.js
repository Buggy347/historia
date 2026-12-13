// politics.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village as a whole: its Stability (STABILITY and STABILITY_CAUSES in
//  data/politics.js), and its political power (POWER, POWER_CAUSES), earned
//  each day from stability and lost to crises left alone. Built from the villagers' average mood plus causes
//  that touch everyone (food, safety, sickness, overwork), it changes how
//  fast all villagers work. Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // At the start (or after loading): the stability and the village memories.
  // Older saves: none, so it starts at STABILITY.start (see SAVE_MIGRATIONS).
  // A memory no longer in STABILITY_CAUSES is dropped.
  makeStability(save) {
    this.stability = save && typeof save.stability === 'number' ? save.stability : STABILITY.start;
    this.villageMemories = save && save.villageMemories
      ? save.villageMemories.filter((m) => STABILITY_CAUSES[m.key] && STABILITY_CAUSES[m.key].lasts)
        .map((m) => ({ key: m.key, until: m.until }))
      : [];
    this.power = save && typeof save.power === 'number' ? save.power : POWER.start;
    // The policies in force (keys of POLICIES). One no longer in the table is dropped.
    this.policies = save && Array.isArray(save.policies) ? save.policies.filter((key) => POLICIES[key]) : [];
    this.showStability();
  },

  // The villagers' average mood (see mood.js), 0 to 100.
  averageMood() {
    if (this.villagers.length === 0) {
      return MOOD.base;
    }
    return this.villagers.reduce((sum, v) => sum + v.mood, 0) / this.villagers.length;
  },

  // Every cause that fits right now: [{ text, value }, ...]. Checks first
  // (in table order), then village memories. (The average mood is not in
  // the list: see stabilityTarget.)
  stabilityCauses() {
    const list = this.causesThatFit(STABILITY_CAUSES);
    for (const key of this.policies) {
      list.push({ text: 'Policy: ' + POLICIES[key].name, value: POLICIES[key].stability });
    }
    for (const memory of this.villageMemories) {
      const cause = STABILITY_CAUSES[memory.key];
      list.push({ text: cause.text, value: cause.value });
    }
    return list;
  },

  // The causes in a table (STABILITY_CAUSES, POWER_CAUSES) whose check fits
  // right now: [{ text, value }, ...], in table order.
  causesThatFit(table) {
    const list = [];
    for (const cause of Object.values(table)) {
      if (!cause.check) {
        continue;
      }
      const n = Number(this[cause.check]());   // true = 1, false = 0
      if (n > 0) {
        let value = cause.value * n;
        if (cause.most !== undefined) {
          value = cause.most < 0 ? Math.max(value, cause.most) : Math.min(value, cause.most);
        }
        list.push({ text: cause.text + (n > 1 ? ' (' + n + ')' : ''), value: value });
      }
    }
    return list;
  },

  // Where stability is heading: the average mood plus all the causes (policies too), 0 to 100.
  stabilityTarget() {
    const total = this.stabilityCauses().reduce((sum, c) => sum + c.value, this.averageMood());
    return Phaser.Math.Clamp(Math.round(total), 0, 100);
  },

  // Once a day (see nextDay): village memories whose time is up end, and
  // stability moves toward its target, by at most STABILITY.perDay.
  updateStability() {
    const today = this.todayNumber();
    this.villageMemories = this.villageMemories.filter((m) => m.until > today);
    const target = this.stabilityTarget();
    const step = STABILITY.perDay;
    this.stability = this.stability < target
      ? Math.min(target, this.stability + step)
      : Math.max(target, this.stability - step);
    this.updatePower();
    this.showStability();
  },

  // ----- POLITICAL POWER -----

  // What changes political power each day: the gain for the stability level
  // first, then every crisis in POWER_CAUSES. [{ text, value }, ...]
  powerCauses() {
    const level = this.stabilityLevel();
    return [{ text: 'From stability (' + STABILITY.names[level] + ')', value: POWER.gain[level] },
      ...this.causesThatFit(POWER_CAUSES),
      ...this.policies.map((key) => ({ text: 'Upkeep: ' + POLICIES[key].name, value: -POLICIES[key].upkeep }))];
  },

  // How much political power changes in a day.
  powerPerDay() {
    return this.powerCauses().reduce((sum, c) => sum + c.value, 0);
  },

  // Once a day (from updateStability): political power goes up (or down),
  // and stays between 0 and POWER.max.
  updatePower() {
    this.addPower(this.powerPerDay());
  },

  // Add (or take away) political power, kept between 0 and POWER.max.
  addPower(amount) {
    this.power = Phaser.Math.Clamp(this.power + amount, 0, POWER.max);
    this.showStability();
  },

  // Add (or take away) stability, kept between 0 and 100 (a choice's outcome).
  addStability(amount) {
    this.stability = Phaser.Math.Clamp(this.stability + amount, 0, 100);
    this.showStability();
  },

  // 'stable', 'uneasy' or 'unrest'.
  stabilityLevel() {
    if (this.stability >= STABILITY.stableAt) return 'stable';
    if (this.stability < STABILITY.unrestAt) return 'unrest';
    return 'uneasy';
  },

  // How long jobs take because of stability and policies (see startJob in
  // jobs.js): shorter when the village is stable, longer in unrest.
  stabilityWorkFactor() {
    return STABILITY.work[this.stabilityLevel()] * this.policyFactor('work');
  },

  // ----- POLICIES (see POLICIES in data/politics.js) -----

  // One kind of modifier ('work', 'meal', 'tiring') from every policy in
  // force, multiplied together (1 = no change).
  policyFactor(kind) {
    return (this.policies || []).reduce((f, key) => f * (POLICIES[key].modifiers[kind] || 1), 1);
  },

  hasPolicy(key) {
    return this.policies.includes(key);
  },

  // Can the village enact this policy now? (Enough political power.)
  canEnactPolicy(key) {
    return !this.hasPolicy(key) && this.power >= POLICIES[key].cost;
  },

  // Enact a policy: pay its cost; it's in force from now on.
  enactPolicy(key) {
    if (!this.canEnactPolicy(key)) {
      return false;
    }
    this.power -= POLICIES[key].cost;
    this.policies.push(key);
    this.addChronicle('Policy enacted: ' + POLICIES[key].name, POLICIES[key].text);
    this.showStability();
    return true;
  },

  // Repeal a policy (free; what it cost is not given back).
  repealPolicy(key) {
    if (!this.hasPolicy(key)) {
      return;
    }
    this.policies = this.policies.filter((k) => k !== key);
    this.addChronicle('Policy repealed: ' + POLICIES[key].name, '');
    this.showStability();
  },

  // A village memory: something that happened and weighs on everyone for a
  // while (a key of STABILITY_CAUSES with "lasts"). The same one again
  // starts it over (it doesn't count twice).
  addVillageMemory(key) {
    const until = this.todayNumber() + STABILITY_CAUSES[key].lasts;
    this.villageMemories = this.villageMemories.filter((m) => m.key !== key);
    this.villageMemories.push({ key: key, until: until });
  },

  // Tell the UI the stability: { value, level, trend, power, perDay }
  // (trend: 1 rising, -1 falling, 0 steady), shown top-left and in the
  // Politics panel.
  showStability() {
    const target = this.stabilityTarget();
    const trend = target > this.stability ? 1 : target < this.stability ? -1 : 0;
    this.registry.set('stability', { value: Math.round(this.stability), level: this.stabilityLevel(), trend: trend,
      power: Math.floor(this.power), perDay: Math.round(this.powerPerDay() * 100) / 100 });
  },

  // ----- THE CHECKS (see "check" in STABILITY_CAUSES) -----
  stabilityFoodPlenty()  { return this.villagers.length > 0 && this.foodDaysLeft() >= STABILITY_FOOD.plentyDays; },
  stabilityFoodShort()   { return this.villagers.length > 0 && this.foodDaysLeft() < STABILITY_FOOD.shortDays; },
  stabilityRaidersHere() { return this.fighters.some((f) => this.sideOf(f) !== 'village'); },
  stabilitySickCount()   { return this.villagers.filter((v) => this.isSick(v)).length; },
  stabilityExhaustedCount() { return this.villagers.filter((v) => this.isExhausted(v)).length; },
  // (see "check" in POWER_CAUSES)
  powerStarvingCount() { return this.villagers.filter((v) => this.isStarving(v)).length; },
  powerFreezingCount() { return this.villagers.filter((v) => v.warmth <= 0).length; },
  powerUntendedCount() { return this.villagers.filter((v) => v.bleeding && !this.tenderOf(v)).length; },

  // ----- DEV TOOLS (see the Politics tab in dev-tools.js) -----
  devSetStability(value) {
    this.stability = Phaser.Math.Clamp(value, 0, 100);
    this.showStability();
  },
  devSetPower(value) {
    this.power = Phaser.Math.Clamp(value, 0, POWER.max);
    this.showStability();
  },
  // A policy on or off, free (no power paid, no chronicle entry).
  devTogglePolicy(key) {
    this.policies = this.hasPolicy(key) ? this.policies.filter((k) => k !== key) : [...this.policies, key];
    this.showStability();
  },
  devAddVillageMemory(key) {
    this.addVillageMemory(key);
    this.showStability();
  },
  devClearVillageMemories() {
    this.villageMemories = [];
    this.showStability();
  },
});
