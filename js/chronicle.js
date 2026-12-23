// chronicle.js - part of Historia (see DESIGN.md for how the files fit together).
//  The chronicle: the village's story, one short entry per notable moment
//  (deaths, births, events, first buildings, new eras...), with its date.
//  Every banner (showEvent) adds an entry by itself, so new events need no
//  extra code. Each entry has a line in the chronicler's words (the voice
//  of its era, see data/chronicle.js), and keeps the banner's own first line
//  and the choice made (for the tooltip). Also the run's numbers
//  (chronicleStats) for the summary.
//  Shown in the Chronicle panel (C, see chronicle-window.js). Saved.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // Set up the chronicle in create(): the saved one, or a new one that
  // starts with the founding. (Saves from before the chronicle: a note that
  // it starts today, see SAVE_MIGRATIONS.)
  setupChronicle(save) {
    // (An entry without a kind, or with one no longer in CHRONICLE.kinds, is an event.)
    this.chronicle = save && Array.isArray(save.chronicle)
      ? save.chronicle.map((e) => ({ ...e, kind: CHRONICLE.kinds[e.kind] ? e.kind : 'event', line: e.line || e.title })) : [];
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
      const names = this.namesText(this.villagers.map((v) => v.name));
      this.addChronicle(this.villageName + ' is founded',
        'Founded in ' + formatYear(this.calendar.year) + ' (' + this.eraNow().name + ') by ' + names + '.', 'village',
        this.lineFor('founded', { names: names }));
    } else if (this.chronicle.length === 0) {
      this.addChronicle('The chronicle begins', 'Nobody wrote down what came before.', 'village', this.lineFor('begins'));
    }
  },

  // Add an entry: today's date, a title, the text up to its first line
  // (cut to CHRONICLE.textLength), its kind (a key of CHRONICLE.kinds;
  // none: 'event') and the chronicler's line (none: the title). Banners in
  // CHRONICLE.skip are left out.
  addChronicle(title, text, kind, line) {
    if (!this.chronicle || CHRONICLE.skip.includes(title)) {
      return;
    }
    let first = String(text || '').split('\n')[0].trim();
    if (first.length > CHRONICLE.textLength) {
      first = first.slice(0, CHRONICLE.textLength - 1) + '…';
    }
    this.chronicle.push({
      date: this.dateText(), year: this.calendar.year, season: this.calendar.season,
      title: title, text: first, kind: CHRONICLE.kinds[kind] ? kind : 'event', line: line || title,
    });
    this.notePopulation();
    this.registry.set('chronicleCount', this.chronicle.length);   // the panel refreshes
  },

  // A text of data/chronicle.js (one for every era, by era, or by era and
  // place) in this year's voice, with its {values} filled in ('' if none).
  voiced(text, values) {
    const t = voiceText(text, eraOfYear(this.placeKey, this.calendar.year), this.placeKey);
    return t ? fillIn(t, { village: this.villageName, ...(values || {}) }) : '';
  },

  // The chronicler's words for a moment of CHRONICLE_LINES.
  lineFor(key, values) {
    return this.voiced(CHRONICLE_LINES[key], values);
  },

  // A question's answer (a banner's button, see showBanner in ui-scene.js):
  // noted on the newest entry with that title that has none yet.
  noteChoice(title, label) {
    for (let i = this.chronicle.length - 1; i >= 0 && i >= this.chronicle.length - 40; i--) {
      const e = this.chronicle[i];
      if (e.title === title && !e.chosen) {
        e.chosen = label;
        this.registry.set('chronicleCount', this.chronicle.length);   // the panel refreshes
        return;
      }
    }
  },

  // ----- THE CHRONICLER'S DATES -----
  // An entry's voice (see CHRONICLE_VOICES): its era's, with the place's own.
  chronicleVoice(e) {
    const voice = CHRONICLE_VOICES[eraOfYear(this.placeKey, e.year)] || CHRONICLE_VOICES.medieval;
    return { ...voice, ...((voice.places && voice.places[this.placeKey]) || {}) };
  },

  // The values a voice's date and opening use.
  chronicleDateValues(e) {
    const founded = this.chronicleStats.foundedYear;
    // (There was no year 0.)
    const years = e.year - founded + 1 - (founded < 0 && e.year > 0 ? 1 : 0);
    return {
      year: e.year < 0 ? (-e.year) + ' BC' : String(e.year), fullYear: formatYear(e.year),
      season: SEASONS[e.season].toLowerCase(), Season: SEASONS[e.season],
      nth: ordinal(Math.max(1, years)), village: this.villageName,
    };
  },

  // The short date of the panel ("A.D. 1348, summer"). Entries from before
  // the voices: as they were dated.
  chronicleDate(e) {
    if (typeof e.year !== 'number' || SEASONS[e.season] === undefined) {
      return e.date;
    }
    return fillIn(this.chronicleVoice(e).date, this.chronicleDateValues(e));
  },

  // The whole sentence, as the chronicler wrote it ("In the year of Our
  // Lord 1348, in summer, the great pestilence came to the village.").
  chronicleSentence(e) {
    if (typeof e.year !== 'number' || SEASONS[e.season] === undefined) {
      return e.date + ': ' + e.line;
    }
    const opening = fillIn(this.chronicleVoice(e).opening, this.chronicleDateValues(e));
    return opening + (opening.endsWith(', ') ? lowerStart(e.line) : e.line);
  },

  // What the tooltip shows: the date, the title, the line, the banner's
  // words (the numbers) and the choice made.
  chronicleDetails(e) {
    return [e.date, titleCase(e.title), e.line !== e.title ? e.line : '', e.text && e.text !== e.line ? e.text : '',
      e.chosen ? 'Chosen: ' + titleCase(e.chosen) : ''].filter((x) => x).join('\n');
  },

  // The most villagers alive at once (for the summary).
  notePopulation() {
    if (this.chronicleStats) {
      this.chronicleStats.peakPopulation = Math.max(this.chronicleStats.peakPopulation, this.ownVillagers().length);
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
    this.addChronicle('The first ' + label, 'The village builds its first ' + label + '.', 'building',
      this.lineFor('firstBuilt', { thing: label }));
  },

  // The summary of the run so far, as lines of text.
  chronicleSummary() {
    const s = this.chronicleStats;
    const years = this.calendar.year - s.foundedYear;
    return [
      this.villageName + ' · founded ' + formatYear(s.foundedYear) + ' · ' + years + (years === 1 ? ' year' : ' years')
        + ' survived · now ' + this.dateText() + ' (' + this.eraNow().name + ')',
      'Villagers: ' + this.ownVillagers().length + ' now, ' + s.peakPopulation + ' at the most · '
        + s.births + (s.births === 1 ? ' birth' : ' births') + ' · ' + s.deaths + (s.deaths === 1 ? ' death' : ' deaths')
        + (s.buried > 0 ? ' · ' + s.buried + ' laid to rest' : '')
        + (s.left > 0 ? ' · ' + s.left + ' left' : '') + ' · ' + s.eventsWeathered + ' events weathered',
    ];
  },

  // The whole chronicle as plain text (the Copy button): the chronicler's
  // sentences.
  chronicleText() {
    return ['Chronicle of ' + this.villageName, ...this.chronicleSummary(), '']
      .concat(this.chronicle.map((e) => this.chronicleSentence(e)))
      .join('\n');
  },
});
