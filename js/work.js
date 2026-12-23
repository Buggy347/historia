// work.js - part of Historia (see DESIGN.md for how the files fit together).
//  Who does what (TRADES, CALLING, COVER in data/work.js; shown and changed
//  in the Villagers panel's Work tab, work-grid.js):
//  - villager.trade: their main job (a key of TRADES), looked for first.
//  - villager.helps: their side jobs, in order (null: not picked yet, see
//    helpsOf). Only the first few count: as many as the Trades policy allows
//    (activeHelps); the rest wait until the rules loosen.
//  - villager.calling: the job they'd like (never changes).
//  Some jobs need a tech the village knows ("tech" in TRADES, tradeUnlocked).
//  - villager.offCallingSince: the day number they were last kept from it, or null.
//  The limits come from the Trades policy (jobRules), but not in a hamlet.
//  Looking for the work itself is in jobs.js (findWork); children's chores
//  (CHORES) are here (findChore).
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // ----- THE RULES -----

  // Is the settlement so small that there are no limits (freeWork in SETTLEMENT)?
  workIsFree() {
    const tier = SETTLEMENT.tiers[this.settlement];
    return !!(tier && tier.freeWork);
  },

  // How many side jobs each villager may have now (null = any number).
  helpLimit() {
    const jobs = POLICIES[this.policyIn('trades')].jobs;
    return this.workIsFree() || !jobs || typeof jobs.helps !== 'number' ? null : jobs.helps;
  },

  // The rules now: { free (a hamlet), helps (null = any number), cost (the
  // power a new main job costs) }.
  jobRules() {
    const free = this.workIsFree();
    const jobs = POLICIES[this.policyIn('trades')].jobs || {};
    return { free: free, helps: this.helpLimit(),
      cost: free ? 0 : Math.round((jobs.cost || 0) * this.villageFactor('changeJob')) };
  },

  // The rules in one line, for the Work tab and the "Now a village" banner.
  jobRulesText() {
    const rules = this.jobRules();
    if (rules.free) {
      return SETTLEMENT.tiers[this.settlement].name + ': no limits. Any number of side jobs, and new main jobs are free.';
    }
    return POLICIES[this.policyIn('trades')].name + ': ' +
      (rules.helps === null ? 'any number of side jobs' : 'up to ' + rules.helps + ' side job' + (rules.helps === 1 ? '' : 's')) +
      (rules.cost > 0 ? ', a new main job costs ' + rules.cost + ' power (their calling: free).' : ', new main jobs are free.');
  },

  // ----- WHO HAS WHICH JOB -----

  // Can anyone have this job now: does the village know its tech ("tech" in TRADES)?
  tradeUnlocked(key) {
    const tech = TRADES[key] && TRADES[key].tech;
    return !tech || (this.known || []).includes(tech);
  },

  // Does this villager know what the job asks of them ("own" in TRADES)?
  knowsJob(v, key) {
    return !TRADES[key].own || v.knows.includes(TRADES[key].tech);
  },

  // Why nobody can have this job now, or '' if they can.
  whyNotTrade(key) {
    return this.tradeUnlocked(key) ? '' : TRADES[key].name + ': the village must know ' + TECHS[TRADES[key].tech].name + ' first (T)';
  },

  // A grown-up's side jobs, all of them (picked for them the first time, see
  // autoHelps). Children have none yet.
  helpsOf(v) {
    if (!v.helps && !this.noWork(v)) {
      v.helps = this.autoHelps(v);
    }
    return v.helps || [];
  },

  // The side jobs that count: the first ones, up to the limit. (Jobs whose
  // tech the village doesn't know don't take up a place.)
  activeHelps(v) {
    const limit = this.helpLimit();
    const helps = this.helpsOf(v).filter((key) => this.tradeUnlocked(key));
    return limit === null ? helps : helps.slice(0, limit);
  },

  // Is this one of the villager's own jobs (main, or a side job that counts)?
  hasJob(v, group) {
    return v.trade === group || this.activeHelps(v).includes(group);
  },

  // Can this villager work at all now? (A grown-up at home, not sick, in a
  // sickbed, drafted or stopped. Asleep or eating is fine.)
  isAble(v) {
    return !v.dead && !this.noWork(v) && !this.isSick(v) && !v.sickbed && !v.drafted && !v.held;
  },

  // Does anyone able have this job (and know how to do it)? If not, idle
  // villagers cover it (see findWork).
  isCovered(group) {
    return this.villagers.some((v) => this.isAble(v) && this.hasJob(v, group) && this.knowsJob(v, group));
  },

  // The side jobs a grown-up starts with: every other job, the ones the
  // fewest others have first, so any limit leaves the village a bit of everything.
  // (Jobs that need a tech come last, and "optional" ones only when the player picks them.)
  autoHelps(v) {
    const count = {};
    for (const key of Object.keys(TRADES)) count[key] = 0;
    for (const o of this.villagers || []) {
      if (o !== v && !o.dead && !this.noWork(o)) {
        for (const key of [o.trade, ...(o.helps || []).slice(0, AUTO_HELPS_COUNTED)]) count[key]++;
      }
    }
    // (Equal counts keep the order of TRADES.)
    const late = (key) => (TRADES[key].tech ? 1 : 0);
    return Object.keys(TRADES).filter((key) => key !== v.trade && !TRADES[key].optional)
      .sort((a, b) => late(a) - late(b) || count[a] - count[b]);
  },

  // ----- CHANGING JOBS (the Work tab) -----

  // What making this their main job costs in power now. Their calling is always free.
  mainJobCost(v, group) {
    return group === v.calling ? 0 : this.jobRules().cost;
  },

  // Why someone has no job at all (see noWork in quests.js).
  whyNoWork(v) {
    return this.isPrisoner(v) ? 'Prisoners don\'t work' : this.isGuest(v) ? 'Guests don\'t work' : 'Children have no job yet';
  },

  // Why this can't become their main job, or '' if it can.
  whyNotMain(v, group) {
    if (this.noWork(v)) return this.whyNoWork(v);
    if (!this.tradeUnlocked(group)) return this.whyNotTrade(group);
    const cost = this.mainJobCost(v, group);
    return this.power < cost ? 'Not enough political power (needs ' + cost + ')' : '';
  },

  // Give them a new main job. The old one takes its place among their side
  // jobs (or goes to the end). Returns why not, or '' if it's done.
  setMainJob(v, group) {
    if (v.trade === group || !TRADES[group]) {
      return '';
    }
    const why = this.whyNotMain(v, group);
    if (why) {
      return why;
    }
    const cost = this.mainJobCost(v, group);
    const helps = this.helpsOf(v).slice();
    const at = helps.indexOf(group);
    if (at >= 0) helps[at] = v.trade;
    else helps.push(v.trade);
    v.helps = helps;
    v.trade = group;
    if (cost > 0) {
      this.addPower(-cost);
    }
    this.noteCalling(v);
    return '';
  },

  // A side job on or off. Returns why not, or '' if it's done.
  toggleSideJob(v, group) {
    if (this.noWork(v)) return this.whyNoWork(v);
    if (!this.tradeUnlocked(group)) return this.whyNotTrade(group);
    if (v.trade === group) return 'That is their main job: right-click another job to change it';
    const active = this.activeHelps(v);
    const limit = this.helpLimit();
    if (active.includes(group)) {
      // (Side jobs waiting over the limit go too: the player picks now, so
      // another one shouldn't slip into the free place.)
      v.helps = active.filter((key) => key !== group);
    } else if (limit !== null && active.length >= limit) {
      return 'At most ' + limit + ' side job' + (limit === 1 ? '' : 's') + ' (' + POLICIES[this.policyIn('trades')].name + '): take one off first';
    } else {
      v.helps = [...active, group];
    }
    this.noteCalling(v);
    return '';
  },

  // ----- HOW LONG WORK TAKES -----

  // How long a job takes for this villager because of whose job it is (see
  // startJob): faster in their main job (the Trades policy) and in their
  // calling, slower outside their own jobs, and for a child. 1 = no change.
  workTimeFactor(v, jobInfo) {
    const group = jobInfo.group;
    if (this.isChild(v)) {
      return CHORES.slow;   // (a chore)
    }
    if (!group || !TRADES[group]) {
      return 1;
    }
    return (group === v.trade ? this.policyFactor('mainJob') : 1) *
      (group === v.calling ? CALLING.work : 1) *
      (this.hasJob(v, group) ? 1 : COVER.slow);
  },

  // ----- CALLINGS -----

  // Keep count of when they were last kept from their calling. (Not while
  // the village has no such job: its tech was lost.)
  noteCalling(v) {
    if (this.noWork(v) || this.hasJob(v, v.calling) || !this.tradeUnlocked(v.calling)) {
      v.offCallingSince = null;
    } else if (v.offCallingSince === null) {
      v.offCallingSince = this.todayNumber();
    }
  },

  // Mood (see MOOD_CAUSES): their calling is their main job; or they've been
  // kept from it for CALLING.missAfter days.
  moodCalling(v) {
    return !this.noWork(v) && v.trade === v.calling;
  },
  moodOffCalling(v) {
    return v.offCallingSince !== null && !this.noWork(v) &&
      this.todayNumber() - v.offCallingSince >= CALLING.missAfter && !this.hasJob(v, v.calling);
  },
  callingName(v) {
    return TRADES[v.calling].name;
  },

  // ----- CHORES (older children, see CHORES in data/work.js) -----

  // Is this a child old enough to help? (They still don't count as a worker:
  // see noWork in quests.js.)
  doesChores(v) {
    return this.isChild(v) && !this.isOutsider(v) && this.ageOf(v) >= CHORES.fromAge;
  },

  // From nextAction, when there's nothing better to do: light work for a
  // child (the WORK entries with "children"). Returns true if they took some on.
  findChore(v) {
    return this.doesChores(v) && WORK.some((work) => work.children && this[work.find](v));
  },

  // ----- MISSING JOBS -----

  // Is there work for a job that nobody able has? (The Work tab's red columns.)
  isMissing(group) {
    return !TRADES[group].optional && this.tradeUnlocked(group) && !this.isCovered(group) && this[TRADES[group].wanted]();
  },

  // Once a day (from updateStability): callings, and an alert for each job
  // that's needed and has nobody (once, until someone has it again).
  checkWork() {
    this.villagers.forEach((v) => this.noteCalling(v));
    const told = (this.missingTold || []).filter((key) => !this.isCovered(key));
    if (this.villagers.some((v) => this.isAble(v))) {
      for (const key of Object.keys(TRADES).filter((k) => !told.includes(k) && this.isMissing(k))) {
        told.push(key);
        this.alert('No ' + TRADES[key].name + ' able to work: others fill in, slowly (Villagers > Work)', null, ALERTS.warning);
      }
    }
    this.missingTold = told;   // (not saved: told again after loading)
  },

  // Is there such work now? (See "wanted" in TRADES.)
  wantedBuild() {
    return this.buildTiles.plans.length > 0 || this.buildTiles.takeDown.length > 0;   // (see findBuildTiles)
  },
  wantedFarm() {
    return Object.keys(this.fields).some((key) => {
      const [x, y] = key.split(',').map(Number);
      return this.canReap(x, y) || this.canPlow(x, y) ||
        (this.canSow(x, y) && this.stock[CROPS[this.fields[key].crop].seed] > 0);
    });
  },
  wantedGather() {
    return Object.keys(this.gatherMarks).some((key) => {
      const [x, y] = key.split(',').map(Number);
      const entry = this.markedEntry(x, y);
      return !!(entry && entry.job);
    });
  },
  wantedResearch() {
    return this.activeProjects().length > 0 && this.researchTables().length > 0;
  },
  wantedCraft(trade = 'craft') {
    return Object.entries(RECIPES).some(([key, r]) => recipeTrade(r) === trade && this.isUnlocked(r.tech) && this.isMadeHere(key) &&
      recipeStations(r).some((kind) => this.tilesByKind && (this.tilesByKind[kind] || []).length > 0) &&
      this.craftAmount(key) < this.craftKeep[key] && this.hasCraftInputs(r));
  },
  wantedSmith() {
    return this.wantedCraft('smith');
  },
  wantedScribe() {
    return this.researchTables().length > 0 && this.villagers.some((v) => !v.dead && this.techsToWrite(v).length > 0);
  },
  wantedGuard() {
    return this.watchtowers().length > 0;
  },
  wantedTeach() {
    return this.facilities('school').length > 0;
  },
  wantedHeal() {
    return this.villagers.some((v) => !v.dead && this.inSickbed(v)) || this.isRemedyWanted(null);
  },
  wantedWorship() {
    return this.bestChurch() !== null;
  },

  // ----- DEV TOOLS (see the Village tab in dev-panel.js) -----

  // The selected villagers (or everyone) get another calling at random.
  devRerollCallings() {
    for (const v of this.devTargets()) {
      v.calling = Phaser.Utils.Array.GetRandom(Object.keys(TRADES).filter((key) => key !== v.calling && this.tradeUnlocked(key)));
      v.offCallingSince = null;
      this.noteCalling(v);
    }
    return null;
  },
  // Nobody has this job any more.
  devNobodyDoes(group) {
    for (const v of this.villagers.filter((o) => !this.noWork(o))) {
      const helps = this.helpsOf(v).filter((key) => key !== group);
      if (v.trade === group) {
        v.trade = helps.shift() || Object.keys(TRADES).find((key) => key !== group);
      }
      v.helps = helps;
      this.noteCalling(v);
    }
    return null;
  },
  // The selected villagers (or everyone) were kept from their calling for long enough to mind.
  devNeglectCalling() {
    for (const v of this.devTargets().filter((o) => !this.noWork(o))) {
      const helps = this.helpsOf(v).filter((key) => key !== v.calling);
      if (v.trade === v.calling) {
        v.trade = helps.shift() || Object.keys(TRADES).find((key) => key !== v.calling);
      }
      v.helps = helps;
      v.offCallingSince = this.todayNumber() - CALLING.missAfter;
    }
    return null;
  },
});
