// ideology.js - part of Historia (see DESIGN.md for how the files fit together).
//  Ideologies (the tables are in data/ideologies.js): how the village is
//  run. It follows one at a time (this.ideology). Every ideology that fits
//  (era, place, needs) has support (this.ideologySupport, % adding up to
//  100) that moves a little each day toward its pull, helped by the leader's
//  leaning and, for the one followed now, by stability. One that reaches
//  IDEOLOGY.switchAt can take over: at once in unrest, otherwise a banner
//  asks (embrace or resist). The ideology sets the leader's title and the
//  way of succession (see leader.js), and changes the village (see
//  villageFactor in politics.js).
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // At the start (or after loading): the ideology, the support, and when
  // each ideology can be promoted again. Older saves: none, so the village
  // starts with the fitting ideology that pulls hardest. (After makeResearch:
  // the needs ask what the village knows.)
  makeIdeology(save) {
    this.ideologyProblems = this.checkIdeologyTable();
    const keys = this.ideologyKeys();
    this.ideology = save && keys.includes(save.ideology) ? save.ideology : null;
    this.ideologySupport = {};
    for (const [key, value] of Object.entries((save && save.ideologySupport) || {})) {
      if (keys.includes(key) && typeof value === 'number') {
        this.ideologySupport[key] = value;
      }
    }
    this.ideologyPromoteReady = {};
    for (const [key, day] of Object.entries((save && save.ideologyPromoteReady) || {})) {
      if (keys.includes(key) && typeof day === 'number') {
        this.ideologyPromoteReady[key] = day;
      }
    }
    if (!this.ideology) {
      this.startIdeology();
    }
    // A policy group with none saved (a new game, or a group newer than the
    // save) starts on the ideology's default (see makeStability).
    for (const group of this.policiesUnset || []) {
      if (this.policyIn(group) !== this.groupDefault(group)) this.setPolicy(this.groupDefault(group));
    }
    this.policiesUnset = null;
    // A leader from an older save leans somewhere now (see rollLeaning).
    if (this.leader && this.leader.leaning === undefined) {
      this.leader.leaning = this.rollLeaning();
    }
  },

  // Check the IDEOLOGIES table once (like checkEventTable): a broken
  // entry is listed in the console and never shown. Returns { key: 'what is wrong' }.
  checkIdeologyTable() {
    const problems = {};
    for (const [key, e] of Object.entries(IDEOLOGIES)) {
      const wrong = [];
      const needs = e.needs || {};
      if (typeof e.name !== 'string' || !e.title) wrong.push('needs a name and a title');
      if (!SUCCESSION[e.succession]) wrong.push('no succession ' + e.succession);
      if (!(Array.isArray(e.eras) && e.eras.length === 2 && e.eras.every((x) => ERAS[x]))) wrong.push('eras must be [first era, last era]');
      for (const [place, eras] of Object.entries(e.erasIn || {})) {
        if (!PLACES[place]) wrong.push('erasIn: no place ' + place);
        if (!(Array.isArray(eras) && eras.length === 2 && eras.every((x) => ERAS[x]))) wrong.push('erasIn must be [first era, last era]');
      }
      if (typeof e.pull !== 'number') wrong.push('pull must be a number');
      for (const place of Object.keys(e.places || {})) {
        if (!PLACES[place]) wrong.push('no place ' + place);
      }
      for (const tech of needs.techs || []) {
        if (!TECHS[tech]) wrong.push('no tech ' + tech);
      }
      for (const event of (needs.history && needs.history.events) || []) {
        if (!(EVENTS[event] && EVENTS[event].once)) wrong.push('history: ' + event + ' is not a once event');
      }
      for (const spirit of (needs.history && needs.history.spirits) || []) {
        if (!SPIRITS[spirit]) wrong.push('no spirit ' + spirit);
      }
      for (const [group, policy] of Object.entries(e.policies || {})) {
        if (!POLICY_GROUPS[group] || !POLICIES[policy] || POLICIES[policy].group !== group ||
            POLICIES[policy].when) wrong.push('policies: ' + policy + ' is not a policy of ' + group);
      }
      if (wrong.length > 0) {
        problems[key] = wrong.join('; ');
        console.warn('Ideology ' + key + ' is broken: ' + problems[key]);
      }
    }
    return problems;
  },

  // The ideologies that can be shown (not broken), in table order.
  ideologyKeys() {
    return Object.keys(IDEOLOGIES).filter((key) => !this.ideologyProblems[key]);
  },

  // Is it this ideology's time and place?
  ideologyInEra(key) {
    const e = IDEOLOGIES[key];
    const eras = (e.erasIn && e.erasIn[this.placeKey]) || e.eras;
    return inEraRange(eras, this.placeKey, this.calendar.year) && (!e.places || (e.places[this.placeKey] || 0) > 0);
  },

  // What the village still lacks for this ideology: a list of short texts
  // (see whyNotNeeds in politics.js).
  ideologyMissing(key) {
    return this.whyNotNeeds(IDEOLOGIES[key].needs);
  },

  // Can the village follow (and support) this ideology now?
  ideologyFits(key) {
    return !this.ideologyProblems[key] && this.ideologyInEra(key) && this.ideologyMissing(key).length === 0;
  },

  // The village starts following the fitting ideology that pulls hardest,
  // with the support shared out by pull. (None fits: none yet.)
  startIdeology() {
    const fits = this.ideologyKeys().filter((key) => this.ideologyFits(key));
    this.ideologySupport = {};
    if (fits.length === 0) {
      this.ideology = null;
      return;
    }
    this.followIdeology(fits.reduce((best, key) => IDEOLOGIES[key].pull > IDEOLOGIES[best].pull ? key : best));
    const total = fits.reduce((sum, key) => sum + Math.max(0, IDEOLOGIES[key].pull), 0) || 1;
    for (const key of fits) {
      this.ideologySupport[key] = 100 * Math.max(0, IDEOLOGIES[key].pull) / total;
    }
  },

  // Follow this ideology (or null). A policy group still on the old free
  // default moves to the new one's (see "policies" in IDEOLOGIES and
  // groupDefault in politics.js); a policy paid for stays. Returns the
  // groups that moved.
  followIdeology(key) {
    const onDefault = Object.keys(POLICY_GROUPS).filter((g) => this.policyIn(g) === this.groupDefault(g));
    this.ideology = key;
    return onDefault.filter((group) => {
      const now = this.groupDefault(group);
      if (this.policyIn(group) === now) return false;
      this.setPolicy(now);
      return true;
    });
  },

  // The ideology followed now, as its entry, or null.
  ideologyNow() {
    return this.ideology ? IDEOLOGIES[this.ideology] : null;
  },

  // One kind of factor from the ideology (1 = no change, or none).
  ideologyFactor(kind) {
    const e = this.ideologyNow();
    return e ? (e.factors || {})[kind] || 1 : 1;
  },

  // The ideology as a cause, for stability or power ('stability' / 'power').
  ideologyCauses(field) {
    const e = this.ideologyNow();
    return e && e[field] ? [{ text: 'Ideology: ' + e.name, value: e[field] }] : [];
  },

  // A leaning for a new leader: a fitting ideology, likelier the harder it
  // pulls; null if none fits.
  rollLeaning() {
    const fits = this.ideologyKeys().filter((key) => this.ideologyFits(key));
    const total = fits.reduce((sum, key) => sum + Math.max(1, IDEOLOGIES[key].pull), 0);
    let roll = Math.random() * total;
    for (const key of fits) {
      roll -= Math.max(1, IDEOLOGIES[key].pull);
      if (roll < 0) return key;
    }
    return fits[0] || null;
  },

  // ----- SUPPORT, EACH DAY -----

  // How strongly each ideology draws support today: { key: weight }. Its
  // pull, plus IDEOLOGY.leaderPull if the leader leans to it, plus, for the
  // one followed now, (stability - 50) x IDEOLOGY.inertia. One that no
  // longer fits (the one followed now) draws nothing, so it fades.
  ideologyWeights() {
    const weights = {};
    for (const key of Object.keys(this.ideologySupport)) {
      let w = 0;
      if (this.ideologyFits(key)) {
        w = IDEOLOGIES[key].pull;
        if (this.leader && this.leader.leaning === key) w += IDEOLOGY.leaderPull;
        if (key === this.ideology) w += (this.stability - 50) * IDEOLOGY.inertia;
      }
      weights[key] = Math.max(0, w);
    }
    return weights;
  },

  // Once a day (from updateStability): ideologies that now fit join the
  // support at 0, those that no longer fit (but the one followed now) leave;
  // each moves up to IDEOLOGY.perDay toward its share of the weights; then
  // maybe another takes over.
  updateIdeology() {
    if (!this.ideology) {
      this.startIdeology();
      return;
    }
    for (const key of this.ideologyKeys()) {
      const fits = this.ideologyFits(key);
      if (fits && this.ideologySupport[key] === undefined) {
        this.ideologySupport[key] = 0;
      } else if (!fits && key !== this.ideology) {
        delete this.ideologySupport[key];
      }
    }
    const weights = this.ideologyWeights();
    const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
    if (total > 0) {
      for (const key of Object.keys(this.ideologySupport)) {
        const target = 100 * weights[key] / total;
        const now = this.ideologySupport[key];
        this.ideologySupport[key] = now + Phaser.Math.Clamp(target - now, -IDEOLOGY.perDay, IDEOLOGY.perDay);
      }
    }
    this.normalizeSupport();
    this.checkTakeover();
  },

  // Make the support add up to 100 again.
  normalizeSupport() {
    const keys = Object.keys(this.ideologySupport);
    const sum = keys.reduce((s, key) => s + this.ideologySupport[key], 0);
    for (const key of keys) {
      this.ideologySupport[key] = sum > 0 ? 100 * this.ideologySupport[key] / sum : 100 / keys.length;
    }
  },

  // Add (or take away) support for one ideology; the others share the rest
  // as before. (Promote, resist, the "support" outcome, dev tools.)
  addSupport(key, amount) {
    if (this.ideologySupport[key] === undefined) {
      return;
    }
    const value = Phaser.Math.Clamp(this.ideologySupport[key] + amount, 0, 100);
    const others = Object.keys(this.ideologySupport).filter((k) => k !== key);
    const otherSum = others.reduce((s, k) => s + this.ideologySupport[k], 0);
    this.ideologySupport[key] = others.length === 0 ? 100 : value;
    for (const k of others) {
      this.ideologySupport[k] = otherSum > 0 ? this.ideologySupport[k] * (100 - value) / otherSum : (100 - value) / others.length;
    }
  },

  // ----- TAKING OVER -----

  // The ideology (not the one followed now) with the most support, if it
  // has reached IDEOLOGY.switchAt: in unrest it takes over at once, otherwise
  // a banner asks (ASKS.ideology in choices.js; not while one is asking).
  checkTakeover() {
    const rival = Object.keys(this.ideologySupport).filter((key) => key !== this.ideology)
      .sort((a, b) => this.ideologySupport[b] - this.ideologySupport[a])[0];
    if (!rival || this.ideologySupport[rival] < IDEOLOGY.switchAt || this.gameOver ||
        this.scene.get('UI').hasAskBanner('ideology')) {
      return;
    }
    const e = IDEOLOGIES[rival];
    const old = this.ideologyNow();
    if (this.stability < STABILITY.unrestAt) {
      this.switchIdeology(rival, true);
      this.showEvent('Upheaval: ' + e.name, 'In the unrest, the villagers have turned against the ' + (old ? old.name.toLowerCase() : 'old ways') +
        '. The village now follows ' + e.name + ': ' + e.text + '\n\n' + this.ideologyChangeText(rival), false, null, 'village',
        this.lineFor('upheaval', { ideology: e.name }));
      return;
    }
    this.showEvent('Calls for ' + e.name, Math.round(this.ideologySupport[rival]) + '% of the villagers want ' + e.name +
      ' instead of the ' + (old ? old.name.toLowerCase() : 'old ways') + ': ' + e.text + '\n\n' + this.ideologyChangeText(rival),
      false, { kind: 'ideology', key: rival }, 'village', this.lineFor('callsFor', { ideology: e.name }));
  },

  // What changes with an ideology, for its banners.
  ideologyChangeText(key) {
    const e = IDEOLOGIES[key];
    return 'The leader is called ' + this.ideologyTitle(key).toLowerCase() + ', and a new one is found by ' +
      SUCCESSION[e.succession].name.toLowerCase() + '. A change of order unsettles the village for a while (stability ' +
      STABILITY_CAUSES.upheaval.value + ').';
  },

  // The village follows this ideology from now on. An upheaval (a village
  // memory, see STABILITY_CAUSES) comes with it; the leader stays. quiet:
  // the chronicle is written by the banner instead.
  switchIdeology(key, quiet) {
    if (!IDEOLOGIES[key] || key === this.ideology) {
      return;
    }
    for (const group of this.followIdeology(key)) {
      this.scene.get('UI').showNote(POLICY_GROUPS[group].name + ': the village now goes by ' + POLICIES[this.policyIn(group)].name + '.');
    }
    if (this.ideologySupport[key] === undefined) {
      this.ideologySupport[key] = 0;
    }
    this.addVillageMemory('upheaval');
    if (!quiet) {
      this.addChronicle('The village turns to ' + IDEOLOGIES[key].name, IDEOLOGIES[key].text, 'village',
        this.lineFor('ideology', { ideology: IDEOLOGIES[key].name }));
    }
    this.showStability();
  },

  // The banner's "Resist": pay power, the rival loses support.
  resistIdeology(key) {
    if (this.power < IDEOLOGY.resist.power) {
      return;
    }
    this.power -= IDEOLOGY.resist.power;
    this.addSupport(key, -IDEOLOGY.resist.drop);
    this.addChronicle('The calls for ' + IDEOLOGIES[key].name + ' are put down', '', 'village',
      this.lineFor('putDown', { ideology: IDEOLOGIES[key].name }));
    this.showStability();
  },

  // ----- PROMOTE (the Ideology tab) -----

  promoteDaysLeft(key) {
    return Math.max(0, (this.ideologyPromoteReady[key] || 0) - this.todayNumber());
  },

  // Why this ideology can't be promoted now, or '' if it can.
  whyNotPromote(key) {
    const days = this.promoteDaysLeft(key);
    if (days > 0) return 'Again in ' + days + (days === 1 ? ' day' : ' days');
    if (this.ideologySupport[key] === undefined) return 'It has no support here yet';
    if (this.ideologySupport[key] >= 99.5) return 'It has all the support already';
    if (this.power < IDEOLOGY.promote.cost) return 'Not enough political power (needs ' + IDEOLOGY.promote.cost + ')';
    return '';
  },

  // Pay power: the ideology gains support, then waits its cooldown. Returns
  // '' if done, otherwise why not.
  promoteIdeology(key) {
    const why = this.whyNotPromote(key);
    if (why) {
      return why;
    }
    this.power -= IDEOLOGY.promote.cost;
    this.ideologyPromoteReady[key] = this.todayNumber() + IDEOLOGY.promote.cooldown;
    this.addSupport(key, IDEOLOGY.promote.amount);
    this.addChronicle('Promoted: ' + IDEOLOGIES[key].name, '', 'village', this.lineFor('promoted', { ideology: IDEOLOGIES[key].name }));
    this.showStability();
    this.checkTakeover();
    return '';
  },

  // ----- DEV TOOLS -----
  devSetIdeology(key) {
    if (this.ideologySupport[key] === undefined) this.ideologySupport[key] = 0;
    this.switchIdeology(key);
    return null;
  },
  devAddSupport(key) {
    if (this.ideologySupport[key] === undefined) this.ideologySupport[key] = 0;
    this.addSupport(key, 20);
    this.checkTakeover();
    return null;
  },
  devResetPromote() {
    this.ideologyPromoteReady = {};
    return null;
  },
});
