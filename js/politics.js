// politics.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village as a whole (the tables are in data/politics.js):
//  - Stability (STABILITY, STABILITY_CAUSES): the villagers' average mood
//    plus causes that touch everyone (food, safety, sickness, overwork); it
//    changes how fast all villagers work.
//  - Political power (POWER, POWER_CAUSES): earned each day from stability,
//    lost to crises left alone.
//  - Policies (POLICIES, in POLICY_GROUPS: one in force per group), paid for with power.
//  - Village spirits (SPIRITS): lasting traits left by history.
//  - In deep unrest: leaving (LEAVING) and strikes (STRIKE).
//  Methods of the colony scene.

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
    this.missingTold = [];   // jobs the player was told nobody has (see checkWork in work.js; not saved)
    this.warningsTold = [];   // the WARNINGS given (see checkWarnings; not saved: given again after loading)
    // The settlement's tier (a key of SETTLEMENT.tiers). Older saves: none,
    // set from the headcount by the first checkSettlement (no banner).
    this.settlement = save && SETTLEMENT.tiers[save.settlement] ? save.settlement : null;
    // The policies in force (keys of POLICIES): one per group of
    // POLICY_GROUPS, in that order. A group with none saved (or one no longer
    // in the table) is on its default.
    const saved = save && Array.isArray(save.policies) ? save.policies : [];
    this.policies = Object.keys(POLICY_GROUPS).map((group) =>
      saved.find((key) => POLICIES[key] && POLICIES[key].group === group) || defaultPolicy(group));
    // (Groups with none saved: the ideology's default, once it's known; see makeIdeology.)
    this.policiesUnset = Object.keys(POLICY_GROUPS).filter((group) =>
      !saved.some((key) => POLICIES[key] && POLICIES[key].group === group));
    // After a strike: no new one before this day number (STRIKE.quietDays). Older saves: none.
    this.strikeQuietUntil = save && typeof save.strikeQuietUntil === 'number' ? save.strikeQuietUntil : 0;
    // Village spirits (see SPIRITS): [{ key, until }], until = a day number,
    // or null for good. Older saves: none; one no longer in the table is dropped.
    this.spirits = save && Array.isArray(save.spirits)
      ? save.spirits.filter((s) => SPIRITS[s.key]).map((s) => ({ key: s.key, until: typeof s.until === 'number' ? s.until : null }))
      : [];
    this.showStability();
  },

  // The villagers' average mood (see mood.js), 0 to 100. (Not the guests'.)
  averageMood() {
    const own = this.ownVillagers();
    if (own.length === 0) {
      return MOOD.base;
    }
    return own.reduce((sum, v) => sum + v.mood, 0) / own.length;
  },

  // Every cause that fits right now: [{ text, value }, ...]. Checks first
  // (in table order), then village memories. (The average mood is not in
  // the list: see stabilityTarget.)
  stabilityCauses() {
    const list = this.causesThatFit(STABILITY_CAUSES);
    for (const key of this.policies.filter((k) => POLICIES[k].stability)) {
      const hall = this.policyWithHall(key);
      list.push({ text: 'Policy: ' + POLICIES[key].name + (hall ? ' (in the ' + this.hallName().toLowerCase() + ')' : ''),
        value: POLICIES[key].stability + (hall ? hall.stability : 0) });
    }
    for (const s of this.spirits || []) {
      if (SPIRITS[s.key].stability) {
        list.push({ text: 'Spirit: ' + SPIRITS[s.key].name, value: SPIRITS[s.key].stability });
      }
    }
    list.push(...this.leaderCauses('stability'));   // the leader's traits (see leader.js)
    list.push(...this.ideologyCauses('stability'));   // the ideology (see ideology.js)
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
        const text = cause.name ? cause.text.replace('{name}', this[cause.name]()) : cause.text;
        list.push({ text: text + (n > 1 ? ' (' + n + ')' : ''), value: value });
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
    this.endSpirits();
    this.checkCrisisPolicies();

    const target = this.stabilityTarget();
    const step = STABILITY.perDay;
    this.stability = this.stability < target
      ? Math.min(target, this.stability + step)
      : Math.max(target, this.stability - step);
    this.updatePower();
    this.checkSettlement();   // a bigger or smaller settlement (hamlet, village...)
    this.checkWork();   // callings, and jobs nobody has (see work.js)
    this.updateIdeology();   // support moves, maybe a new ideology (see ideology.js)
    this.showStability();
    this.checkWarnings();   // food or stability getting low
    this.checkLeader();   // a new leader if the old one is gone (see leader.js)
    this.checkLeaving();
    this.checkStrike();
  },

  // ----- WARNINGS (see WARNINGS in data/politics.js) -----

  // Once a day (from updateStability): an alert when a number falls below
  // its line, once, until it has been back up to "again".
  checkWarnings() {
    for (const [key, w] of Object.entries(WARNINGS)) {
      const value = this[w.value]();
      if (value >= w.again) {
        this.warningsTold = this.warningsTold.filter((k) => k !== key);
      }
      if (value >= w.below || (w.unless && this[w.unless]())) {
        continue;
      }
      this.hint(w.hint);   // (every day it's low: it shows once)
      if (!this.warningsTold.includes(key)) {
        this.warningsTold.push(key);
        const n = Math.floor(value);
        this.alert(fillIn(w.text, { n: n, days: n < 1 ? 'less than a day' : n === 1 ? '1 day' : n + ' days' }), null, ALERTS.warning);
      }
    }
  },
  stabilityNow() {
    return this.stability;
  },

  // ----- SETTLEMENT TIERS (see SETTLEMENT in data/politics.js) -----

  // The tier a settlement of this many people reaches (the biggest whose
  // "from" it has; the first tier at the least).
  settlementFor(count) {
    const keys = Object.keys(SETTLEMENT.tiers);
    return keys.filter((key) => count >= SETTLEMENT.tiers[key].from).pop() || keys[0];
  },

  // Once a day (and quietly at the start): grow to a bigger tier as soon as
  // the headcount reaches it; shrink only once it is SETTLEMENT.shrinkMargin
  // below the tier's "from". A change shows a banner (and a chronicle line).
  // quiet: no banner, only set it if unset (at the start, or an older save).
  checkSettlement(quiet) {
    const keys = Object.keys(SETTLEMENT.tiers);
    const count = this.headcount();
    const before = this.settlement;
    let index = keys.indexOf(this.settlement);
    if (index < 0) {
      index = keys.indexOf(this.settlementFor(count));
    } else if (!quiet) {
      index = Math.max(index, keys.indexOf(this.settlementFor(count)));
      while (index > 0 && count < SETTLEMENT.tiers[keys[index]].from - SETTLEMENT.shrinkMargin) {
        index--;
      }
    }
    this.settlement = keys[index];
    if (before && before !== this.settlement && !quiet) {
      const tier = SETTLEMENT.tiers[this.settlement];
      const grew = keys.indexOf(before) < index;
      const title = (grew ? 'Now a ' : 'Only a ') + tier.name.toLowerCase();
      // (The limits on jobs start or end, see jobRules in work.js.)
      const wasFree = !!SETTLEMENT.tiers[before].freeWork;
      const jobsText = wasFree === this.workIsFree() ? ''
        : wasFree ? '\n\nFrom now on the Trades policy limits who does which jobs (Villagers > Work). ' + this.jobRulesText()
          : '\n\nThere are no limits on jobs any more (Villagers > Work).';
      const text = (grew ? tier.grow : tier.shrink) +
        '\n(' + count + ' people, at home and away.)' + jobsText;
      this.showEvent(title, text, false, null, 'village', grew ? tier.grow : tier.shrink);
    }
    this.showSettlement();
  },

  // Tell the UI the settlement: { tier, count, next, shrinkBelow } (next:
  // the next tier's key, or null; shrinkBelow: the headcount it shrinks
  // below, or 0), shown in the top bar.
  showSettlement() {
    const keys = Object.keys(SETTLEMENT.tiers);
    const index = keys.indexOf(this.settlement);
    this.registry.set('settlement', { tier: this.settlement, count: this.headcount(),
      next: keys[index + 1] || null,
      shrinkBelow: index > 0 ? SETTLEMENT.tiers[this.settlement].from - SETTLEMENT.shrinkMargin : 0 });
  },

  // ----- STRIKE (see STRIKE in data/politics.js) -----

  // Is the village on strike? (An effect: see EFFECTS.strike.)
  isStrike() {
    return this.hasEffect('strike');
  },

  // Is this villager on strike? Every grown-up is, during a strike.
  onStrike(villager) {
    return this.isStrike() && !this.noWork(villager);
  },

  // Once a day (from updateStability): in unrest, maybe a strike starts.
  checkStrike() {
    if (this.gameOver || this.isStrike() || this.todayNumber() < this.strikeQuietUntil || this.stability >= STRIKE.below ||
        Math.random() >= STRIKE.chancePerDay * this.villageFactor('strike')) {   // (Strict rule: less likely)
      return;
    }
    this.startStrike();
  },

  // The policies a strike wants gone: those that lower stability (they go
  // back to their group's default if the village gives in; not the default
  // itself, like All hands under a lord, nor a crisis policy: it's there
  // because of the crisis, and ends with it).
  strikePolicies() {
    return this.policies.filter((key) => POLICIES[key].stability < 0 && !POLICIES[key].when && !this.isGroupDefault(key));
  },

  // A strike starts: a banner with the demands and three answers. Waiting
  // it out: it ends by itself after STRIKE.days days.
  startStrike() {
    this.addEffect('strike', STRIKE.days);
    this.strikeQuietUntil = this.todayNumber() + STRIKE.days + STRIKE.quietDays;   // (sooner if it's settled sooner)
    const repeal = this.strikePolicies().map((key) => POLICIES[key].name);
    const demands = [...(repeal.length > 0 ? ['repeal ' + repeal.join(' and ')] : []), STRIKE.giveInText];
    const title = 'The villagers are on strike';
    // (The three buttons: ASKS.strike in choices.js.)
    this.showEvent(title,
      'Fed up with how things are in ' + this.villageName + ', the villagers have put down their tools. ' +
      'They won\'t work, and won\'t take work orders, until something is done.\n\n' +
      'Their demands: ' + demands.join('; ') + '.\n\n' +
      'Give in: their demands are met and stability rises by ' + STRIKE.giveIn.find((o) => o.stability).stability + '. ' +
      'Break the strike: it costs political power and stability falls. ' +
      'Wait it out: it lasts ' + STRIKE.days + ' days, and costs political power each day.', false, { kind: 'strike' }, 'village',
      this.lineFor('strike'));
  },

  // Give in to the strike: the harsh policies go, the outcomes happen, and
  // everyone goes back to work. (The chronicle notes the answer, see noteChoice.)
  giveInToStrike() {
    for (const key of this.strikePolicies()) {
      this.repealPolicy(key);
    }
    this.runOutcomes(STRIKE.giveIn);
    this.endEffect('strike');
    this.strikeQuietUntil = this.todayNumber() + STRIKE.quietDays;
    this.showStability();
  },

  // Break the strike: it costs political power, and stability falls.
  breakStrike() {
    this.power = Math.max(0, this.power - STRIKE.breakPower);
    this.runOutcomes(STRIKE.breakOutcomes);
    this.endEffect('strike');
    this.strikeQuietUntil = this.todayNumber() + STRIKE.quietDays;
    this.showStability();
  },

  // ----- LEAVING (see LEAVING in data/politics.js) -----

  // Once a day (from updateStability): in deep unrest, maybe the unhappiest
  // grown-up leaves with their family.
  checkLeaving() {
    if (this.gameOver || this.stability >= LEAVING.below ||
        Math.random() >= LEAVING.chancePerDay * this.villageFactor('leaving')) {   // (Strict rule: less likely)
      return;
    }
    const leaver = this.unhappiestLeaver();
    if (leaver) {
      this.leaveVillage(leaver);
    }
  },

  // The grown-up most likely to leave: the unhappiest one with a mood below
  // LEAVING.moodBelow, who can go (see canLeave). Or null.
  unhappiestLeaver() {
    const unhappy = this.villagers.filter((v) => !v.dead && !this.noWork(v) && v.mood < LEAVING.moodBelow)
      .sort((a, b) => a.mood - b.mood);
    return unhappy.find((v) => this.canLeave(v)) || null;
  },

  // Can this villager leave with their family? Only if a grown-up stays:
  // nobody walks off and leaves only children behind.
  canLeave(villager) {
    const family = this.familyOf(villager);
    return this.villagers.some((v) => !family.includes(v) && !v.dead && !this.noWork(v));
  },

  // A villager and those who'd go with them: their partner, and the children
  // of either.
  familyOf(villager) {
    const grownUps = [villager, ...this.villagers.filter((v) => v.id === villager.partnerId)];
    const ids = grownUps.map((v) => v.id);
    const children = this.villagers.filter((v) => this.isChild(v) && (v.parentIds || []).some((id) => ids.includes(id)));
    return [...grownUps, ...children];
  },

  // A villager gives up on the village and leaves for good, with their
  // family. What they carry (and their spears) goes with them.
  leaveVillage(villager) {
    const family = this.familyOf(villager);
    const lost = [];
    for (const v of family) {
      v.left = true;
      this.forgetAwayPartner(v.id);   // a partner who is away is single again (see away.js)
      for (const key of this.removeVillager(v)) {
        if (!lost.includes(key)) lost.push(key);
      }
    }
    this.chronicleStats.left += family.length;
    const others = family.slice(1).map((v) => v.name);
    const withText = others.length > 0
      ? ', taking ' + others.slice(0, -1).join(', ') + (others.length > 1 ? ' and ' : '') + others[others.length - 1] + ' with them'
      : '';
    this.showEvent(villager.name + ' has left',
      'Unhappy with how things are in ' + this.villageName + ', ' + villager.name + ' has packed up and gone' + withText +
      '. They won\'t come back.\n\nWhile stability stays below ' + LEAVING.below + ', more may follow.' +
      this.knowledgeLostText(lost), false, null, 'people', this.lineFor('left', { name: villager.name, with: withText }), 'deaths');
  },

  // ----- POLITICAL POWER -----

  // What changes political power each day: the gain for the stability level
  // first, then every crisis in POWER_CAUSES. [{ text, value }, ...]
  powerCauses() {
    const level = this.stabilityLevel();
    return [{ text: 'From stability (' + STABILITY.names[level] + ')', value: POWER.gain[level] },
      ...this.causesThatFit(POWER_CAUSES),
      ...this.leaderCauses('power'),   // the leader's traits (see leader.js)
      ...this.ideologyCauses('power'),   // the ideology (see ideology.js)
      ...this.policies.filter((key) => this.policyUpkeep(key))
        .map((key) => ({ text: 'Upkeep: ' + POLICIES[key].name, value: -this.policyUpkeep(key) }))];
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

  // How long jobs take because of stability, policies and effects (see
  // startJob in jobs.js): shorter when the village is stable, longer in
  // unrest, or with worn-out tools (an effect's "work", see EFFECTS).
  stabilityWorkFactor() {
    return STABILITY.work[this.stabilityLevel()] * this.villageFactor('work') * this.effectFactor('work');
  },

  // One kind of factor ('work', 'meal', 'tiring', 'catchChance', 'newcomers',
  // 'raidSize', 'watch' (warning from watchtowers), 'strike', 'leaving', 'trade' (merchants' visits), 'changeJob', 'spoil',
  // 'cold' (warmth lost outdoors), or a job group: 'build', 'farm'... see
  // JOB_GROUPS) from everything that changes the whole village: policies,
  // spirits, the leader's traits, the ideology, supplies in the stockpile
  // (see supplyFactor), buildings (see buildingFactor) and techs (see
  // techFactor), multiplied together (1 = no change).
  villageFactor(kind) {
    return this.policyFactor(kind) * this.spiritFactor(kind) * this.leaderFactor(kind) * this.ideologyFactor(kind) *
      this.supplyFactor(kind) * this.buildingFactor(kind) * this.techFactor(kind);
  },

  // What the village still lacks of a "needs" (see IDEOLOGIES): a list of
  // short texts ("Writing", "12 villagers"), empty if it has it all.
  //   techs: known (see knows); population: villagers, away ones too;
  //   stability: at least; history: { events, spirits }: lived through any
  //   one of these once-events, or has any one of these spirits.
  whyNotNeeds(needs) {
    const missing = [];
    if (!needs) {
      return missing;
    }
    for (const tech of needs.techs || []) {
      if (!this.knows(tech)) missing.push(TECHS[tech] ? TECHS[tech].name : tech);
    }
    if (needs.population && this.headcount() < needs.population) missing.push(needs.population + ' villagers');
    if (needs.stability !== undefined && this.stability < needs.stability) missing.push('stability ' + needs.stability);
    const h = needs.history;
    if (h && !(h.events || []).some((key) => this.eventsDone.includes(key)) && !(h.spirits || []).some((key) => this.hasSpirit(key))) {
      missing.push(needs.historyText || 'something in its past');
    }
    return missing;
  },

  // ----- VILLAGE SPIRITS (see SPIRITS in data/politics.js) -----

  // One kind of modifier ('work', 'meal', 'tiring', 'catchChance') from every
  // spirit the village has, multiplied together (1 = no change).
  spiritFactor(kind) {
    return (this.spirits || []).reduce((f, s) => f * ((SPIRITS[s.key].factors || {})[kind] || 1), 1);
  },

  hasSpirit(key) {
    return this.spirits.some((s) => s.key === key);
  },

  // The village gets a spirit for this many years (undefined: the spirit's
  // own "years"; 0: for good). One it has already lasts longer, never shorter.
  addSpirit(key, years) {
    if (!SPIRITS[key]) {
      return;
    }
    const y = typeof years === 'number' ? years : SPIRITS[key].years || 0;
    const until = y > 0 ? this.todayNumber() + Math.round(y * DAYS_PER_YEAR) : null;
    const old = this.spirits.find((s) => s.key === key);
    if (old) {
      old.until = old.until === null || until === null ? null : Math.max(old.until, until);
    } else {
      this.spirits.push({ key: key, until: until });
      const spirit = SPIRITS[key];
      this.addChronicle('A new village spirit: ' + spirit.name, spirit.text, 'village', this.lineFor('spirit', { spirit: spirit.name }));
      this.scene.get('UI').showNote('Village spirit: ' + spirit.name + ' (see Politics, P)');
    }
    this.showStability();
  },

  // Take a spirit away now (with a note).
  removeSpirit(key) {
    if (!this.hasSpirit(key)) {
      return;
    }
    this.spirits = this.spirits.filter((s) => s.key !== key);
    this.addChronicle('A village spirit fades: ' + SPIRITS[key].name, 'The village is no longer ' + SPIRITS[key].name + '.', 'village',
      this.lineFor('spiritFades', { spirit: SPIRITS[key].name }));
    this.scene.get('UI').showNote(SPIRITS[key].name + ' has faded from the village.');
    this.showStability();
  },

  // Once a day (see updateStability): spirits whose years are up fade.
  endSpirits() {
    const today = this.todayNumber();
    for (const s of this.spirits.filter((s) => s.until !== null && s.until <= today)) {
      this.removeSpirit(s.key);
    }
  },

  // Whole years left (rounded up), or null for good.
  spiritYearsLeft(s) {
    return s.until === null ? null : Math.max(0, Math.ceil((s.until - this.todayNumber()) / DAYS_PER_YEAR));
  },

  // Dev tools: give a spirit (for its own years), or take it away.
  devToggleSpirit(key) {
    if (this.hasSpirit(key)) {
      this.removeSpirit(key);
    } else {
      this.addSpirit(key);
    }
  },

  // ----- POLICIES (see POLICIES and POLICY_GROUPS in data/politics.js) -----

  // One kind of modifier ('work', 'meal', 'tiring'...) from every policy in
  // force, multiplied together (1 = no change).
  policyFactor(kind) {
    // (0 counts: Close the village lets nobody in.)
    return (this.policies || []).reduce((f, key) => {
      const m = POLICIES[key].modifiers[kind];
      return m === undefined ? f : f * m;
    }, 1);
  },

  hasPolicy(key) {
    return this.policies.includes(key);
  },

  // The policy in force in a group (a key of POLICY_GROUPS).
  policyIn(group) {
    return this.policies.find((key) => POLICIES[key].group === group) || this.groupDefault(group);
  },

  // A group's free default: the ideology's (see "policies" in IDEOLOGIES),
  // or the table's (see defaultPolicy in data/politics.js).
  groupDefault(group) {
    const e = this.ideologyNow ? this.ideologyNow() : null;
    const key = e && e.policies && e.policies[group];
    return key && POLICIES[key] && POLICIES[key].group === group ? key : defaultPolicy(group);
  },

  // Is this policy its group's free default now?
  isGroupDefault(key) {
    return key === this.groupDefault(POLICIES[key].group);
  },

  // What adopting a policy costs, and its upkeep each day (the default: nothing).
  policyCost(key) {
    return this.isGroupDefault(key) ? 0 : POLICIES[key].cost;
  },
  policyUpkeep(key) {
    const hall = this.policyWithHall(key);
    return this.isGroupDefault(key) ? 0 : (POLICIES[key].upkeep || 0) + (hall ? hall.upkeep : 0);
  },

  // What a working meeting hall changes for this policy ("withHall"), or null.
  policyWithHall(key) {
    return (POLICIES[key].withHall && this.useZones && this.facilities('hall').length > 0 && POLICIES[key].withHall) || null;
  },

  // How idle villagers pick work among their own jobs (the Trades policy's
  // "workOrder"): 'main' or 'any' (see findWork in jobs.js).
  workOrder() {
    return POLICIES[this.policyIn('trades')].workOrder || 'any';
  },

  // Can the village adopt this policy now? (Enough political power, and for
  // a crisis policy, the crisis is on: see "when" in POLICIES.)
  canEnactPolicy(key) {
    return !this.whyNotPolicy(key);
  },

  // Why this policy can't be adopted now, or '' if it can.
  whyNotPolicy(key) {
    const p = POLICIES[key];
    if (this.hasPolicy(key)) return '';
    if (p.when && !this.policyCrisisOn(key)) return p.whenText || 'Not possible now';
    if (this.power < this.policyCost(key)) return 'Not enough political power (needs ' + this.policyCost(key) + ')';
    return '';
  },

  // Is a crisis policy's crisis on? (Always true for other policies.)
  policyCrisisOn(key) {
    const when = POLICIES[key].when;
    return !when || (typeof this[when] === 'function' && this[when]());
  },

  // Once a day (see updateStability): a crisis policy whose crisis is over
  // goes back to its group's default by itself, with a note.
  checkCrisisPolicies() {
    for (const key of this.policies.filter((k) => !this.policyCrisisOn(k))) {
      this.repealPolicy(key);
      this.scene.get('UI').showNote('The crisis is over: ' + POLICIES[key].name + ' is repealed.');
    }
  },


  // Does a policy in force let the hungry eat the seed? (See eatableFood.)
  eatingSeedCorn() {
    return this.policies.some((key) => POLICIES[key].seedCorn);
  },

  // ----- CRISES (see "when" in POLICIES) -----
  // A sickness that spreads is in the village.
  crisisOutbreak() {
    return this.villagers.some((v) => this.isSick(v) && DISEASES[v.sickness.disease].spreadChance > 0);
  },
  // Famine: little food besides the seed, or someone starving; and some
  // seed kept back to eat. (Spare food only, so eating the seed doesn't end it.)
  crisisFamine() {
    const perDay = this.foodPerDay();
    const short = this.villagers.length > 0 && perDay > 0 && this.spareFood() / perDay < STABILITY_FOOD.shortDays;
    return (short || this.powerStarvingCount() > 0) && this.seedKept();
  },
  // Some seed is kept back in the stockpile (see seedNeeds in farming.js).
  seedKept() {
    const needs = this.seedNeeds();
    return Object.keys(needs).some((item) => (this.stock[item] || 0) > 0);
  },

  // Adopt a policy: pay its cost; it replaces the one in force in its group.
  // Returns false if it can't be adopted now.
  enactPolicy(key) {
    if (this.hasPolicy(key) || !this.canEnactPolicy(key)) {
      return false;
    }
    this.power -= this.policyCost(key);
    const old = this.setPolicy(key);
    this.addChronicle('Policy: ' + POLICIES[key].name, POLICIES[key].text +
      (this.isGroupDefault(old) ? '' : ' (Instead of ' + POLICIES[old].name + '.)'), 'village', this.lineFor('policy', { policy: POLICIES[key].name }));
    this.showStability();
    return true;
  },

  // A policy goes: its group goes back to the default (free; what it cost
  // is not given back). The strike and the end of a crisis do this.
  repealPolicy(key) {
    if (!this.hasPolicy(key) || this.isGroupDefault(key)) {
      return;
    }
    this.setPolicy(this.groupDefault(POLICIES[key].group));
    this.addChronicle('Policy repealed: ' + POLICIES[key].name, '', 'village', this.lineFor('policyEnds', { policy: POLICIES[key].name }));
    this.showStability();
  },

  // Put a policy in force in its group. Returns the one it replaced.
  setPolicy(key) {
    const group = POLICIES[key].group;
    const old = this.policyIn(group);
    this.policies = Object.keys(POLICY_GROUPS).map((g) => (g === group ? key : this.policyIn(g)));
    return old;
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
  // (trend: 1 rising, -1 falling, 0 steady), shown in the top bar and in the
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
  stabilityRaidersHere() { return this.hostilesHere(); },   // (merchants don't count)
  // (Guests and prisoners aren't the village's: see ownVillagers in quests.js.)
  stabilitySickCount()   { return this.ownVillagers().filter((v) => this.isSick(v)).length; },
  stabilityExhaustedCount() { return this.ownVillagers().filter((v) => this.isExhausted(v)).length; },
  // (see "check" in POWER_CAUSES)
  powerStarvingCount() { return this.ownVillagers().filter((v) => this.isStarving(v)).length; },
  powerFreezingCount() { return this.ownVillagers().filter((v) => v.warmth <= 0).length; },
  powerUntendedCount() { return this.ownVillagers().filter((v) => v.bleeding && !this.tenderOf(v)).length; },

  // ----- DEV TOOLS (see the Politics tab in dev-tools.js) -----
  devSetStability(value) {
    this.stability = Phaser.Math.Clamp(value, 0, 100);
    this.showStability();
  },
  devSetPower(value) {
    this.power = Phaser.Math.Clamp(value, 0, POWER.max);
    this.showStability();
  },
  // A policy in force now, free (no power paid, no chronicle entry); again:
  // back to its group's default.
  devTogglePolicy(key) {
    this.setPolicy(this.hasPolicy(key) ? this.groupDefault(POLICIES[key].group) : key);
    this.showStability();
  },

  // The unhappiest grown-up leaves now (whatever the stability and mood),
  // if anyone could without emptying the village.
  devSomeoneLeaves() {
    const candidates = this.villagers.filter((v) => !this.noWork(v)).sort((a, b) => a.mood - b.mood);
    const leaver = candidates.find((v) => this.canLeave(v));
    if (leaver) {
      this.leaveVillage(leaver);
    }
  },
  // A strike starts now (with its banner), or the one going on ends.
  devToggleStrike() {
    if (this.isStrike()) {
      this.endEffect('strike');
    } else {
      this.startStrike();
    }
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
