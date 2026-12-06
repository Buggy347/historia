// research.js - part of Historia (see DESIGN.md for how the files fit together).
//  Research and knowledge: what the village knows (see TECHS in settings.js),
//  the one project being researched, and its progress. (Methods of the
//  colony scene.)
//
//  For now knowledge belongs to the whole village. Everything asks knows(),
//  so moving knowledge into villagers' heads or books later only changes it.

Object.assign(ColonyScene.prototype, {

  // Set up research when the colony is made: from a save, or else what a
  // village founded in this era already knows. (Older saves: the same.)
  makeResearch(save) {
    const saved = save && save.known;
    this.known = saved ? save.known.filter((key) => TECHS[key]) : this.startingKnowledge();
    // The village's one project (a key of TECHS), or null.
    this.researchCurrent = save && TECHS[save.researchCurrent] ? save.researchCurrent : null;
    // Points done so far, per tech: { masonry: 12 }. Kept when switching.
    this.researchProgress = save && save.researchProgress ? { ...save.researchProgress } : {};
    this.researchChanged();
  },

  // What a village founded in this era's start year already knows: every
  // tech of this place whose knownFrom year has come.
  startingKnowledge() {
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    return Object.keys(TECHS).filter((key) => this.techShown(key)
      && TECHS[key].knownFrom !== undefined && TECHS[key].knownFrom <= era.startYear);
  },

  // Does the village know this tech? (The one place that decides.)
  knows(key) {
    return this.known.includes(key);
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

  // Is the tech part of this place's tree? (Techs of other places are hidden.)
  techShown(key) {
    const places = TECHS[key].places;
    return !places || places.includes(this.registry.get('place') || DEFAULT_PLACE);
  },

  // Why the tech can't be researched yet ("From 1450 AD", "Needs Masonry"),
  // or null if nothing is in the way.
  techLock(key) {
    const tech = TECHS[key];
    if (!this.techShown(key)) {
      return 'Not known in ' + this.place.name;
    }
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
  // table, or the dev tools). When it's full, the tech is known.
  addResearch(points) {
    const key = this.researchCurrent;
    if (!key) {
      return;
    }
    this.researchProgress[key] = this.researchDone(key) + points;
    if (this.researchProgress[key] >= TECHS[key].cost) {
      this.completeResearch(key);
    } else {
      this.researchChanged();
    }
  },

  // The village now knows a tech. A banner tells the player (unless quiet).
  completeResearch(key, quiet) {
    const tech = TECHS[key];
    if (!this.knows(key)) {
      this.known.push(key);
    }
    delete this.researchProgress[key];
    if (this.researchCurrent === key) {
      this.researchCurrent = null;
    }
    this.researchChanged();
    if (!quiet) {
      const unlocks = this.techUnlocks(key);
      const more = (unlocks.length > 0 ? '\n\nYou can now use: ' + unlocks.join(', ') + '.' : '') +
        (tech.later ? '\n\nComing later: ' + tech.later + '.' : '');
      this.showEvent('Research complete',
        'Your village now knows ' + tech.name + '. ' + tech.text + more +
        '\n\nPick the next research in the research tree (T).');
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
  //   known:    the techs known, so panels can update
  researchChanged() {
    // Knowledge lost (the dev tools, for now): a picked building or action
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
    this.registry.set('known', this.known.join(','));
  },
});
