// research.js - part of Historia (see DESIGN.md for how the files fit together).
//  Research and knowledge: what the village knows (see TECHS in settings.js),
//  the one project being researched, and its progress. (Methods of the
//  colony scene.)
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
    // The village's one project (a key of TECHS), or null.
    this.researchCurrent = save && TECHS[save.researchCurrent] ? save.researchCurrent : null;
    // Points done so far, per tech: { masonry: 12 }. Kept when switching.
    this.researchProgress = save && save.researchProgress ? { ...save.researchProgress } : {};
    this.known = [];
    this.updateKnown();
    this.researchChanged();
  },

  // What people already know in a year: every tech whose knownFrom year
  // has come (newcomers know this).
  commonKnowledge(year) {
    return Object.keys(TECHS).filter((key) => TECHS[key].knownFrom !== undefined
      && TECHS[key].knownFrom <= year);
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
    this.researchChanged();
  },

  // Can the village use something that needs this tech? (No tech = always.)
  isUnlocked(tech) {
    return !tech || this.knows(tech);
  },

  // The names of what a tech unlocks: buildings ("tech" on their "build" in
  // TILES) and actions ("tech" in ACTIONS). Like ['Door', 'Bed'].
  techUnlocks(key) {
    const names = [];
    for (const kind of BUILDABLE) {
      if (TILES[kind].build.tech === key) {
        names.push(TILES[kind].build.label);
      }
    }
    for (const action of Object.values(ACTIONS)) {
      if (action.tech === key) {
        names.push(action.label);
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
    if (tech.fromYear !== undefined && this.calendar.year < tech.fromYear) {
      return 'From ' + formatYear(tech.fromYear);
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
    if (this.researchCurrent === key) {
      return 'current';
    }
    return this.techLock(key) === null ? 'available' : 'locked';
  },

  // Points done on a tech so far.
  researchDone(key) {
    return this.researchProgress[key] || 0;
  },

  // Pick the village's research project. Returns a note for the player if
  // it can't be picked, or null.
  setResearch(key) {
    if (this.knows(key)) {
      return 'Already researched';
    }
    const lock = this.techLock(key);
    if (lock) {
      return lock;
    }
    this.researchCurrent = key;
    this.researchChanged();
    return null;
  },

  // Research points for the current project (from a villager at a research
  // table, or the dev tools). When it's full, the villager who finished it
  // knows the tech.
  addResearch(points, villager) {
    const key = this.researchCurrent;
    if (!key) {
      return;
    }
    this.researchProgress[key] = this.researchDone(key) + points;
    if (this.researchProgress[key] >= TECHS[key].cost) {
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
      || this.villagers.find((v) => !v.dead && !this.isChild(v)) || this.villagers[0];
    delete this.researchProgress[key];
    if (this.researchCurrent === key) {
      this.researchCurrent = null;
    }
    if (!who) {
      this.researchChanged();
      return;
    }
    this.learn(who, key);
    if (!quiet) {
      const unlocks = this.techUnlocks(key);
      const more = (unlocks.length > 0 ? '\n\nYou can now use: ' + unlocks.join(', ') + '.' : '') +
        (tech.later ? '\n\nComing later: ' + tech.later + '.' : '');
      const knowers = this.knowersOf(key);
      const only = knowers.length === 1
        ? '\n\nFor now only ' + who.name + ' knows it. If they die, it is lost.'
        : '';
      this.showEvent('Research complete',
        who.name + ' has worked out ' + tech.name + '. ' + tech.text + more + only +
        '\n\nPick the next research in the research tree (T).');
    }
  },

  // ----- TEACHING -----
  // Work (see WORK): teach a tech this villager knows that fewer than
  // TEACH.wanted villagers know (the rarest first), to the closest villager
  // who can learn it. The teacher walks over (like tending a wound) and
  // gives one lesson (the 'teach' job). Returns true if they took it on.
  findTeachWork(teacher) {
    if (this.teacherOf(teacher)) {
      return false;   // they're being taught themselves: they wait for it
    }
    const techs = teacher.knows.filter((key) => TECHS[key] && this.knowersOf(key).length < TEACH.wanted);
    if (techs.length === 0) {
      return false;
    }
    techs.sort((a, b) => this.knowersOf(a).length - this.knowersOf(b).length);
    const distance = (v) => Math.abs(v.tileX - teacher.tileX) + Math.abs(v.tileY - teacher.tileY);
    for (const key of techs) {
      const learners = this.villagers.filter((v) => this.canLearn(v, key) && v !== teacher);
      learners.sort((a, b) => distance(a) - distance(b));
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

  // Can this villager be taught a tech right now? Alive, old enough, awake,
  // not drafted, not teaching, nobody else teaching them, and they don't
  // know it yet.
  canLearn(v, key) {
    return !v.dead && !v.knows.includes(key) && this.ageOf(v) >= TEACH.minAge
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
    const need = this.learnPointsNeeded(key);
    learner.learning[key] = (learner.learning[key] || 0) + TEACH.pointsPerLesson;
    if (learner.learning[key] >= need) {
      delete learner.learning[key];
      this.learn(learner, key);
      this.floatText(learner, 'learned ' + TECHS[key].name, '#7bed9f');
    } else {
      this.floatText(learner, TECHS[key].name + ' ' + learner.learning[key] + '/' + need, '#9fd3ff');
    }
  },

  // ----- RESEARCHING AT A TABLE -----
  // Work (see WORK): if the village has a project, go to the closest free
  // research table and do one session there (the 'research' job). After
  // each session the villager decides again, so they still eat, and other
  // work comes first. Returns true if this villager took it on.
  findResearchWork(villager) {
    if (!this.researchCurrent) {
      return false;
    }
    return this.takeClosestJob(villager,
      this.researchTables().map((t) => ({ type: 'research', x: t.x, y: t.y })));
  },

  // Every research table on the map: [{ x, y }, ...].
  researchTables() {
    const tables = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.map[y][x] === JOBS.research.tile) {
          tables.push({ x: x, y: y });
        }
      }
    }
    return tables;
  },

  // Something about research changed: tell the screens (the registry).
  //   research: the line shown top-left, like "Research: Masonry 40%"
  //   known:    the techs known (and by how many), so panels can update
  researchChanged() {
    // Knowledge lost (the last one who knew it died): a picked building or action
    // that is locked now goes back to the first one that isn't.
    if (this.buildChoice && !this.isUnlocked(TILES[this.buildChoice].build.tech)) {
      this.setBuildChoice(BUILDABLE.find((kind) => this.isUnlocked(TILES[kind].build.tech)));
    }
    if (this.actionChoice && !this.isUnlocked(ACTIONS[this.actionChoice].tech)) {
      this.setActionChoice(Object.keys(ACTIONS).find((name) => this.isUnlocked(ACTIONS[name].tech)));
    }
    const key = this.researchCurrent;
    this.registry.set('research', key
      ? 'Research: ' + TECHS[key].name + ' ' + Math.floor(this.researchDone(key) / TECHS[key].cost * 100) + '%'
      : 'Research: none (T to pick)');
    // (With how many know each one, so the tree also updates when someone
    // learns a tech the village already knew, or dies: "carpentry:3,...".)
    this.registry.set('known', this.known.map((k) => k + ':' + this.knowersOf(k).length).join(','));
  },
});
