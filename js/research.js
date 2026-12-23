// research.js - part of Historia (see DESIGN.md for how the files fit together).
//  Research and knowledge: what the village knows (see TECHS in settings.js),
//  the project being researched (two with Writing and a school), and their
//  progress. (Methods of the colony scene.)
//
//  Knowledge lives in villagers' heads: each villager has "knows", a list
//  of keys of TECHS. The village can use a tech as long as at least one
//  living villager knows it (this.known, worked out by updateKnown). When
//  the last one who knows it dies, it's lost. Everything asks knows(), so
//  books (later) only change this file.

Object.assign(ColonyScene.prototype, {

  // Set up research when the colony is made (after the villagers, who
  // carry the knowledge itself).
  makeResearch(save) {
    // The projects picked (keys of TECHS), the oldest first. Only the first
    // researchSlots() of them are worked on (see activeProjects).
    this.researchProjects = ((save && save.researchProjects) || []).filter((key) => TECHS[key]);
    this.lastResearched = null;   // the project someone last sat down for (not saved, see nextProject)
    // Points done so far, per tech: { masonry: 12 }. Kept when switching.
    this.researchProgress = save && save.researchProgress ? { ...save.researchProgress } : {};
    this.known = [];
    this.updateKnown();
    this.researchProjects = this.researchProjects.filter((key) => !this.knows(key));
    this.researchChanged();
  },

  // The techs there are in this place ("places" in TECHS): the tree shows
  // only these.
  techsHere() {
    return Object.keys(TECHS).filter((key) => placeSeverity(TECHS[key], this.placeKey) > 0);
  },

  // What people already know in a year: every tech whose knownFrom year
  // has come, in this place (newcomers know this).
  commonKnowledge(year) {
    return this.techsHere().filter((key) => {
      const from = placeValue(TECHS[key].knownFrom, this.placeKey);   // (see placeValue)
      return from !== undefined && from <= year;
    });
  },

  // What the first villagers of a village founded in this era know.
  startingKnowledge() {
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    return this.commonKnowledge(era.startYear);
  },

  // Work out what the village knows: every tech at least one living
  // villager knows (in the order of TECHS). Returns the techs that were
  // known before and aren't now (lost).
  updateKnown() {
    const before = this.known || [];
    this.known = Object.keys(TECHS).filter((key) =>
      this.villagers.some((v) => !v.dead && v.knows.includes(key)));
    return before.filter((key) => !this.known.includes(key));
  },

  // Does the village know this tech? (The one place that decides.)
  knows(key) {
    return this.known.includes(key);
  },

  // A village factor from the techs the village knows ("factors" in TECHS),
  // multiplied together (1 = no change). See villageFactor.
  techFactor(kind) {
    return (this.known || []).reduce((f, key) => f * ((TECHS[key].factors || {})[kind] || 1), 1);
  },

  // The living villagers who know a tech.
  knowersOf(key) {
    return this.villagers.filter((v) => !v.dead && v.knows.includes(key));
  },

  // A villager learns a tech (research, teaching; books later).
  learn(villager, key) {
    if (!villager.knows.includes(key)) {
      villager.knows.push(key);
    }
    delete villager.learning[key];   // no more lessons needed
    this.updateKnown();
    this.researchProjects = this.researchProjects.filter((k) => !this.knows(k));   // (no need to work it out any more)
    this.researchChanged();
  },

  // Can the village use something that needs this tech? (No tech = always.)
  isUnlocked(tech) {
    return !tech || this.knows(tech);
  },

  // The names of what a tech unlocks: buildings ("tech" on their "build" in
  // TILES), actions ("tech" in ACTIONS), things made ("tech" in RECIPES)
  // and jobs ("tech" in TRADES).
  // Like ['Door', 'Bed'].
  techUnlocks(key) {
    const names = [];
    for (const kind of BUILDABLE) {
      if (TILES[kind].build.tech === key && placeSeverity(TILES[kind].build, this.placeKey) > 0) {
        names.push(TILES[kind].build.label);
      }
    }
    for (const action of Object.values(ACTIONS)) {
      if (action.tech === key) {
        names.push(action.label);
      }
    }
    for (const [item, recipe] of Object.entries(RECIPES)) {
      if (recipe.tech === key) {
        names.push(ITEMS[item].name);
      }
    }
    for (const trade of Object.values(TRADES)) {
      if (trade.tech === key) {
        names.push(trade.name + ' (a job)');
      }
    }
    return names;
  },

  // A note for something that needs a tech the village doesn't know yet.
  lockedNote(tech) {
    return 'Research ' + TECHS[tech].name + ' first (T)';
  },

  // Why the tech can't be researched yet ("From 1450 AD", "Needs Masonry"),
  // or null if nothing is in the way.
  techLock(key) {
    const tech = TECHS[key];
    if (placeSeverity(tech, this.placeKey) <= 0) {
      return 'Not in ' + this.place.name;
    }
    const from = placeValue(tech.fromYear, this.placeKey);
    if (this.calendar.year < from) {   // (undefined: no such year)
      return 'From ' + formatYear(from);
    }
    const missing = (tech.needs || []).filter((need) => !this.knows(need));
    if (missing.length > 0) {
      return 'Needs ' + missing.map((need) => TECHS[need].name).join(' and ');
    }
    return null;
  },

  // Where a tech stands: 'known', 'current' (being researched), 'available'
  // or 'locked'.
  techState(key) {
    if (this.knows(key)) {
      return 'known';
    }
    if (this.activeProjects().includes(key)) {
      return 'current';
    }
    return this.techLock(key) === null ? 'available' : 'locked';
  },

  // The techs that can be picked now (see techState).
  availableTechs() {
    return Object.keys(TECHS).filter((key) => this.techState(key) === 'available');
  },

  // What makes research on a tech faster now: the effects going on ("research"
  // in EFFECTS). { times: 2, name: the effect's name }; times 1 and no name
  // when nothing does. Effects don't add up: the strongest one counts.
  researchBoost(key) {
    let best = { times: 1, name: null };
    for (const e of this.effects) {
      const times = (EFFECTS[e.key].research || {})[key];
      if (times > best.times) {
        best = { times: times, name: EFFECTS[e.key].name };
      }
    }
    return best;
  },

  // An event taught the village something (its "lesson", a key of EFFECTS):
  // research on some techs is faster for a while. An alert names those the
  // village could research now.
  learnLesson(effectKey) {
    const effect = EFFECTS[effectKey];
    this.addEffect(effectKey, effect.days);
    const names = Object.keys(effect.research)
      .filter((key) => !this.knows(key) && this.techLock(key) === null)
      .map((key) => TECHS[key].name);
    if (names.length > 0) {
      this.alert(effect.name + ': faster research on ' + names.join(' and ') + ' (T)', null, COLORS.good);
    }
  },

  // ----- AHEAD OF ITS TIME -----
  // How much more a tech costs because it isn't common here yet (0.5 = half
  // as much again): more the longer until its knownFrom year in this place
  // (see RESEARCH). 0 from then on, or with no such year.
  aheadOfTime(key) {
    const from = placeValue(TECHS[key].knownFrom, this.placeKey);
    const years = from === undefined ? 0 : Math.max(0, from - this.calendar.year);
    return Math.min(RESEARCH.aheadMost, years / 100 * RESEARCH.aheadPerCentury);
  },

  // The research points a tech takes now. (Teaching goes by its plain cost.)
  researchCost(key) {
    return Math.round(TECHS[key].cost * (1 + this.aheadOfTime(key)));
  },

  // ----- PROJECTS -----
  // How many projects the village can work on at once (see RESEARCH.second).
  researchSlots() {
    const second = RESEARCH.second;
    return this.knows(second.tech) && this.facilities(second.facility).length > 0 ? 2 : 1;
  },

  // The projects being worked on. (With the school gone, the second waits.)
  activeProjects() {
    return this.researchProjects.slice(0, this.researchSlots());
  },

  // Is there room for one more project?
  hasFreeProject() {
    return this.activeProjects().length < this.researchSlots();
  },

  // The project the next researcher works on: the one with the fewest at it,
  // or else not the one someone last sat down for (so one villager takes
  // turns). null: no project.
  nextProject() {
    const working = (key) => this.villagers.filter((v) => !v.dead && v.job
      && v.job.type === 'research' && v.job.tech === key).length;
    return [...this.activeProjects()].sort((a, b) => (working(a) - working(b))
      || ((a === this.lastResearched) - (b === this.lastResearched)))[0] || null;
  },

  // Points done on a tech so far.
  researchDone(key) {
    return this.researchProgress[key] || 0;
  },

  // Pick a research project. With one at a time it replaces the last one
  // (whose points are kept). Returns a note for the player if it can't be
  // picked, or null.
  setResearch(key) {
    if (this.knows(key)) {
      return 'Already researched';
    }
    const lock = this.techLock(key);
    if (lock) {
      return lock;
    }
    const active = this.activeProjects();
    if (active.includes(key)) {
      return 'Already researching this';
    }
    const slots = this.researchSlots();
    if (slots > 1 && active.length >= slots) {
      return 'Already researching ' + slots + ' techs: click one of them to stop it first';
    }
    this.researchProjects = slots > 1 ? [...active, key] : [key];
    this.researchChanged();
    return null;
  },

  // Stop a project. Its points are kept.
  stopResearch(key) {
    this.researchProjects = this.researchProjects.filter((k) => k !== key);
    this.researchChanged();
  },

  // A villager's session at a research table is over: points for the project
  // they sat down for (or, if that was stopped, the next one).
  finishResearch(villager, job) {
    const key = this.activeProjects().includes(job.tech) ? job.tech : this.nextProject();
    if (key) {
      this.addResearch(key, RESEARCH.pointsPerSession * this.researchBoost(key).times, villager);
    }
  },

  // Research points for a project (from finishResearch, or the dev tools).
  // When it's full, the villager who finished it knows the tech.
  addResearch(key, points, villager) {
    this.researchProgress[key] = this.researchDone(key) + points;
    if (this.researchProgress[key] >= this.researchCost(key)) {
      this.completeResearch(key, false, villager);
    } else {
      this.researchChanged();
    }
  },

  // A villager has worked out a tech: they know it now. With no villager
  // (the dev tools): the selected one, or else the first adult. A banner
  // tells the player (unless quiet).
  completeResearch(key, quiet, villager) {
    const tech = TECHS[key];
    const who = villager || this.selection.find((v) => !v.dead)
      || this.villagers.find((v) => !v.dead && !this.noWork(v)) || this.villagers[0];
    delete this.researchProgress[key];
    this.researchProjects = this.researchProjects.filter((k) => k !== key);
    if (!who) {
      this.researchChanged();
      return;
    }
    this.learn(who, key);
    if (!quiet) {
      const unlocks = this.techUnlocks(key);
      const more = (unlocks.length > 0 ? '\n\nYou can now use: ' + unlocks.join(', ') + '.' : '') +
        (tech.does ? '\n\n' + tech.does + '.' : '') +
        (tech.later ? '\n\nComing later: ' + tech.later + '.' : '');
      const others = this.activeProjects();
      const next = (others.length > 0 ? 'The village goes on with ' + others.map((k) => TECHS[k].name).join(' and ') + '. ' : '') +
        'Pick the next research in the research tree (T).';
      const knowers = this.knowersOf(key);
      const only = knowers.length === 1
        ? '\n\nFor now only ' + who.name + ' knows it. If they die, it is lost.'
        : '';
      this.showEvent('Research complete',
        who.name + ' has worked out ' + tech.name + '. ' + tech.text + more + only +
        '\n\n' + next, false, null, 'knowledge',
        this.lineFor('research', { name: who.name, tech: tech.name }));
    }
  },

  // ----- TEACHING -----
  // Work (see WORK): teach a tech this villager knows that fewer than
  // teachWanted() villagers know (TEACH.wanted, more with a school; the rarest first), to the closest villager
  // who can learn it. The teacher walks over (like tending a wound) and
  // gives one lesson (the 'teach' job). Those whose main job needs the tech
  // are taught first, however many know it. Returns true if they took it on.
  findTeachWork(teacher) {
    if (this.teacherOf(teacher)) {
      return false;   // they're being taught themselves: they wait for it
    }
    const wanted = (key) => this.knowersOf(key).length < this.teachWanted();
    const techs = teacher.knows.filter((key) => TECHS[key] && (wanted(key) || this.jobLearners(key).length > 0));
    if (techs.length === 0) {
      return false;
    }
    techs.sort((a, b) => this.knowersOf(a).length - this.knowersOf(b).length);
    const distance = (v) => Math.abs(v.tileX - teacher.tileX) + Math.abs(v.tileY - teacher.tileY);
    for (const key of techs) {
      const forJob = this.jobLearners(key);
      const learners = (wanted(key) ? this.villagers : forJob).filter((v) => this.canLearn(v, key) && v !== teacher);
      learners.sort((a, b) => forJob.includes(b) - forJob.includes(a) || distance(a) - distance(b));
      for (const learner of learners) {
        const path = this.shortestPath(teacher, this.sidesOf(learner.tileX, learner.tileY));
        if (path !== null) {
          teacher.path = path;
          teacher.job = { type: 'teach', x: learner.tileX, y: learner.tileY, learnerId: learner.id, tech: key };
          teacher.task = JOBS.teach.going;
          teacher.marker.setPosition(this.tileCenter(learner.tileX), this.tileCenter(learner.tileY));
          teacher.marker.setVisible(true);
          this.nextAction(teacher);   // walks there, then starts the lesson
          return true;
        }
      }
    }
    return false;
  },

  // Who needs this tech for their main job and doesn't know it yet ("own" in
  // TRADES: a new Scribe who can't write).
  jobLearners(key) {
    return this.villagers.filter((v) => !v.dead && !this.noWork(v) && TRADES[v.trade].own &&
      TRADES[v.trade].tech === key && !v.knows.includes(key));
  },

  // Can this villager be taught a tech right now? Alive, old enough, awake,
  // not sick (they wouldn't wait, and the teacher could catch it), not
  // drafted, not teaching, nobody else teaching them, and they don't know it yet.
  canLearn(v, key) {
    return !v.dead && !this.isOutsider(v) && !v.knows.includes(key) && this.ageOf(v) >= TEACH.minAge && !this.isSick(v)
      && !v.drafted && !v.sleeping && !(v.job && v.job.type === 'teach') && !this.teacherOf(v);
  },

  // The villager on their way to teach this one, or giving them a lesson (or null).
  teacherOf(villager) {
    return this.villagers.find((t) => !t.dead && t.job && t.job.type === 'teach'
      && t.job.learnerId === villager.id) || null;
  },

  // Learning points it takes to learn a tech (TEACH.share of its cost).
  learnPointsNeeded(key) {
    return Math.ceil(TECHS[key].cost * TEACH.share);
  },

  // A lesson is over: if the learner is still close by, they get its points,
  // and once they have enough, they know the tech.
  finishLesson(teacher, job) {
    const learner = this.villagers.find((v) => v.id === job.learnerId && !v.dead);
    const key = job.tech;
    if (!learner || !TECHS[key] || learner.knows.includes(key)
        || Math.abs(learner.tileX - teacher.tileX) + Math.abs(learner.tileY - teacher.tileY) > 2) {
      return;   // they walked off, or already know it
    }
    this.addLearning(learner, key, TEACH.pointsPerLesson);
  },

  // Learning points for a tech (from a lesson or from reading). Once they
  // have enough, they know it. Floating text shows how far they are.
  addLearning(villager, key, points) {
    const need = this.learnPointsNeeded(key);
    villager.learning[key] = (villager.learning[key] || 0) + points;
    if (villager.learning[key] >= need) {
      this.learn(villager, key);
      this.floatText(villager, 'learned ' + TECHS[key].name, '#91db69');
    } else {
      this.floatText(villager, TECHS[key].name + ' ' + villager.learning[key] + '/' + need, '#8fd3ff');
    }
  },

  // ----- WRITTEN KNOWLEDGE (see RECORDS) -----
  // The medium the village writes in now (a key of RECORDS): the newest one
  // whose years (and places) fit, or null before writing exists.
  currentRecord() {
    const year = this.calendar.year;
    let best = null;
    for (const [key, r] of Object.entries(RECORDS)) {
      const from = placeValue(r.fromYear, this.placeKey);
      if ((r.fromYear !== undefined && (from === undefined || year < from)) || (r.toYear !== undefined && year > r.toYear)
          || placeSeverity(r, this.placeKey) <= 0) {
        continue;
      }
      const bestFrom = best === null ? undefined : placeValue(RECORDS[best].fromYear, this.placeKey);
      if (best === null || (from === undefined ? -Infinity : from) > (bestFrom === undefined ? -Infinity : bestFrom)) {
        best = key;
      }
    }
    return best;
  },

  // How many written copies of a tech the village has, in any medium: in
  // the stockpile, carried, and being written right now.
  recordCopies(tech) {
    let count = 0;
    for (const record of Object.keys(RECORDS)) {
      const item = recordItem(record, tech);
      count += this.stock[item] || 0;
      for (const v of this.villagers) {
        if (!v.dead) {
          count += v.carried[item] || 0;
          if (v.job && v.job.type === 'write' && v.job.item === item) {
            count += 1;
          }
        }
      }
    }
    return count;
  },

  // How many copies of each tech the village keeps: more with a Scribe.
  copiesWanted() {
    return this.villagers.some((v) => v.trade === 'scribe' && this.isAble(v) && this.knowsJob(v, 'scribe'))
      ? SCRIBE_COPIES : RECORD_COPIES;
  },

  // The techs this villager could write down now: they know them, there are
  // too few copies, and they know the medium's skill (Writing).
  techsToWrite(villager) {
    const record = this.currentRecord();
    if (!record || !villager.knows.includes(RECORDS[record].needs)) {
      return [];
    }
    // (Not the skill itself: a book of Writing can't be read without Writing.)
    const wanted = this.copiesWanted();
    return villager.knows.filter((key) => TECHS[key] && key !== RECORDS[record].needs && this.recordCopies(key) < wanted);
  },

  // Work (see WORK): write down a tech (see techsToWrite, the rarest first),
  // at the closest free research table. Returns true if they took it on.
  findWriteWork(villager) {
    const record = this.currentRecord();
    const techs = this.techsToWrite(villager);
    if (techs.length === 0) {
      return false;
    }
    techs.sort((a, b) => this.knowersOf(a).length - this.knowersOf(b).length);
    const item = recordItem(record, techs[0]);
    return this.takeClosestJob(villager, this.researchTables().map((t) =>
      ({ type: 'write', x: t.x, y: t.y, item: item, duration: RECORDS[record].writeTime })));
  },

  // Writing done: the writer carries the new copy (to the stockpile, as usual).
  finishWriting(villager, job) {
    if (!ITEMS[job.item]) {
      return;
    }
    this.addCarried(villager, job.item, 1);
    this.floatText(villager, 'wrote ' + ITEMS[job.item].name, '#f9c22b');
  },

  // Work (see WORK): read a tech this villager doesn't know that fewer than
  // teachWanted() know (the rarest first, so lost knowledge too), from a copy
  // in the stockpile in a medium they can read. They go to its stack.
  // Returns true if they took it on.
  findReadWork(villager) {
    const techs = Object.keys(TECHS).filter((key) => !villager.knows.includes(key)
      && this.knowersOf(key).length < this.teachWanted());
    techs.sort((a, b) => this.knowersOf(a).length - this.knowersOf(b).length);
    for (const tech of techs) {
      const targets = [];
      for (const [record, r] of Object.entries(RECORDS)) {
        const item = recordItem(record, tech);
        if (this.stock[item] > 0 && villager.knows.includes(r.needs)) {
          // At its stack (or, if the stockpile is too full to show it, at
          // the first stockpile tile).
          const tile = this.stackTileOf(item) || this.stockpileTiles()[0];
          if (tile) {
            targets.push({ type: 'read', x: tile.x, y: tile.y, item: item, duration: r.readTime });
          }
        }
      }
      if (targets.length > 0 && this.takeClosestJob(villager, targets)) {
        return true;
      }
    }
    return false;
  },

  // Can the reading still go on? (A copy must still be in the stockpile.)
  canRead(x, y, job) {
    return !!job && this.stock[job.item] > 0;
  },

  // A reading session done: learning points, like a lesson (see addLearning).
  finishReading(villager, job) {
    const info = ITEMS[job.item];
    if (!info || !TECHS[info.tech] || villager.knows.includes(info.tech)) {
      return;
    }
    this.addLearning(villager, info.tech, RECORDS[info.record].readPoints);
  },

  // ----- RESEARCHING AT A TABLE -----
  // Work (see WORK): if the village has a project (see nextProject), go to the
  // closest free research table and do one session there (the 'research' job). After
  // each session the villager decides again, so they still eat, and other
  // work comes first. Returns true if this villager took it on.
  findResearchWork(villager) {
    const tech = this.nextProject();
    if (!tech || !this.takeClosestJob(villager,
      this.researchTables().map((t) => ({ type: 'research', x: t.x, y: t.y, tech: tech })))) {
      return false;
    }
    this.lastResearched = tech;
    return true;
  },

  // Every research table on the map: [{ x, y }, ...] (from tilesByKind, see findRooms).
  researchTables() {
    return [...((this.tilesByKind && this.tilesByKind[JOBS.research.tile]) || [])];
  },

  // Something about research changed: tell the screens (the registry).
  //   research: the line shown top-left, like "Research: Masonry 40%"
  //   known:    the techs known (and by how many), so panels can update
  //   researchSlots: how many projects at once
  researchChanged() {
    // Knowledge lost (the last one who knew it died): a picked building or action
    // that is locked now goes back to the first one that isn't.
    if (this.buildChoice && this.whyNotBuildable(this.buildChoice)) {
      this.setBuildChoice(BUILDABLE.find((kind) => !this.whyNotBuildable(kind)));
    }
    if (this.actionChoice && !this.isUnlocked(ACTIONS[this.actionChoice].tech)) {
      this.setActionChoice(Object.keys(ACTIONS).find((name) => this.isUnlocked(ACTIONS[name].tech)));
    }
    // A second project became possible (or no longer is): tell, but not while
    // the game is being set up (nothing shown yet).
    const slots = this.researchSlots();
    if (slots !== this.researchSlotsShown) {
      if (this.researchSlotsShown !== null && slots > this.researchSlotsShown) {
        this.alert('With a school and Writing, the village can research two techs at once (T)', null, COLORS.good);
      }
      this.researchSlotsShown = slots;
      this.registry.set('researchSlots', slots);
    }
    const active = this.activeProjects();
    const percent = (key) => Math.min(100, Math.floor(this.researchDone(key) / this.researchCost(key) * 100));
    this.registry.set('research', active.length > 0
      ? 'Research: ' + active.map((key) => TECHS[key].name + ' ' + percent(key) + '%').join(', ')
      : 'Research: none (T to pick)');
    // (With how many know each one, so the tree also updates when someone
    // learns a tech the village already knew, or dies: "carpentry:3,...".)
    this.registry.set('known', this.known.map((k) => k + ':' + this.knowersOf(k).length).join(','));
  },
});
