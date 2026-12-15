// chronicle.js - part of Historia (see DESIGN.md for how the files fit together).
//  The chronicle: the village's story, one short entry per notable moment
//  (deaths, births, events, first buildings, new eras...), with its date.
//  Every banner (showEvent) adds an entry by itself, so new events need no
//  extra code. Also the run's numbers (chronicleStats) for the summary.
//  Shown in the Chronicle panel (C, see chronicle-window.js). Saved.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // Set up the chronicle in create(): the saved one, or a new one that
  // starts with the founding. (Saves from before the chronicle: a note that
  // it starts today, see SAVE_MIGRATIONS.)
  setupChronicle(save) {
    // (An entry without a kind, or with one no longer in CHRONICLE.kinds, is an event.)
    this.chronicle = save && Array.isArray(save.chronicle)
      ? save.chronicle.map((e) => ({ ...e, kind: CHRONICLE.kinds[e.kind] ? e.kind : 'event' })) : [];
    const s = (save && save.chronicleStats) || {};
    this.chronicleStats = {
      foundedYear: s.foundedYear !== undefined ? s.foundedYear : this.calendar.year,
      peakPopulation: s.peakPopulation || this.villagers.length,
      births: s.births || 0,
      deaths: s.deaths || 0,
      left: s.left || 0,   // villagers who left for good (see leaveVillage)
      buried: s.buried || 0,   // villagers laid to rest (see buryBody in burial.js)
      eventsWeathered: s.eventsWeathered || 0,
      firstBuilt: { ...(s.firstBuilt || {}) },
    };
    if (!save) {
      const names = this.villagers.map((v) => v.name);
      this.addChronicle(this.villageName + ' is founded',
        'Founded in ' + formatYear(this.calendar.year) + ' (' + this.eraNow().name + ') by '
        + names.slice(0, -1).join(', ') + (names.length > 1 ? ' and ' : '') + names[names.length - 1] + '.', 'village');
    } else if (this.chronicle.length === 0) {
      this.addChronicle('The chronicle begins', 'Nobody wrote down what came before.', 'village');
    }
  },

  // Add an entry: today's date, a title, the text up to its first line
  // (cut to CHRONICLE.textLength), and its kind (a key of CHRONICLE.kinds;
  // none: 'event'). Banners in CHRONICLE.skip are left out.
  addChronicle(title, text, kind) {
    if (!this.chronicle || CHRONICLE.skip.includes(title)) {
      return;
    }
    let line = String(text || '').split('\n')[0].trim();
    if (line.length > CHRONICLE.textLength) {
      line = line.slice(0, CHRONICLE.textLength - 1) + '…';
    }
    this.chronicle.push({ date: this.dateText(), title: title, text: line, kind: CHRONICLE.kinds[kind] ? kind : 'event' });
    this.notePopulation();
    this.registry.set('chronicleCount', this.chronicle.length);   // the panel refreshes
  },

  // The most villagers alive at once (for the summary).
  notePopulation() {
    if (this.chronicleStats) {
      this.chronicleStats.peakPopulation = Math.max(this.chronicleStats.peakPopulation, this.villagers.length);
    }
  },

  // A building was finished: the first of each kind goes into the chronicle
  // ("The first stone wall is raised"). Later ones don't, or walls would
  // flood it. "kind" is a key of TILES with a "build" entry.
  noteBuilt(kind) {
    const s = this.chronicleStats;
    if (!s || s.firstBuilt[kind] || !TILES[kind] || !TILES[kind].build) {
      return;
    }
    s.firstBuilt[kind] = true;
    const label = TILES[kind].build.label.toLowerCase();
    this.addChronicle('The first ' + label, 'The village builds its first ' + label + '.', 'building');
  },

  // The summary of the run so far, as lines of text.
  chronicleSummary() {
    const s = this.chronicleStats;
    const years = this.calendar.year - s.foundedYear;
    return [
      this.villageName + ' · founded ' + formatYear(s.foundedYear) + ' · ' + years + (years === 1 ? ' year' : ' years')
        + ' survived · now ' + this.dateText() + ' (' + this.eraNow().name + ')',
      'Villagers: ' + this.villagers.length + ' now, ' + s.peakPopulation + ' at the most · '
        + s.births + (s.births === 1 ? ' birth' : ' births') + ' · ' + s.deaths + (s.deaths === 1 ? ' death' : ' deaths')
        + (s.buried > 0 ? ' · ' + s.buried + ' laid to rest' : '')
        + (s.left > 0 ? ' · ' + s.left + ' left' : '') + ' · ' + s.eventsWeathered + ' events weathered',
    ];
  },

  // The whole chronicle as plain text (the Copy button).
  chronicleText() {
    return ['Chronicle of ' + this.villageName, ...this.chronicleSummary(), '']
      .concat(this.chronicle.map((e) => e.date + ' - ' + e.title + (e.text ? ': ' + e.text : '')))
      .join('\n');
  },
});
