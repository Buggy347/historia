// calendar.js - part of Historia (see DESIGN.md for how the files fit together).
//  Time: days, seasons, winter, the harvest event and event banners.
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- CALENDAR -----
  // Move the calendar on by one day. After the last day of a season comes
  // day 1 of the next season, and after winter comes spring of a new year.
  nextDay() {
    const c = this.calendar;
    c.day += 1;
    if (c.day > DAYS_PER_SEASON) {
      c.day = 1;
      c.season += 1;
      if (c.season >= SEASONS.length) {
        c.season = 0;                // back to spring...
        c.year = nextYear(c.year);   // ...of the next year
      }
    }
    this.registry.set('date', this.dateText());   // the UI shows it

    // Crops in the fields grow (or die when winter comes), see farming.js,
    // and food in the stockpile spoils (see spoilFood in stockpile.js).
    // Yesterday's gain and use of each item are kept first (see rollStockFlow).
    this.rollStockFlow();
    this.growCrops();
    this.warnFrost();   // ripe crops the frost will kill (see farming.js)
    if (c.season >= SEASONS.indexOf('Autumn')) {
      this.hint('winter');   // (shows once)
    }
    if (c.day === 1) {
      this.noteSpoiled();   // last season's spoiled food, for the chronicle
    }
    this.spoilFood();
    this.useSupplies();   // salt, cloth... (see supplyFactor in stockpile.js)
    // The first day of summer: picked bushes have berries again (see regrowBerries).
    if (c.day === 1 && SEASONS[c.season] === BERRY_SEASON) {
      this.regrowBerries();
    }
    // The first day of spring: new healing herbs (see growHerbs).
    if (c.day === 1 && SEASONS[c.season] === HERBS.season) {
      this.growHerbs();
    }
    // Carcasses nobody fetched rot; in spring the wild animals have young (see animals.js).
    this.rotCarcasses();
    if (c.day === 1 && SEASONS[c.season] === HUNT.season) {
      this.breedAnimals();
    }
    this.livestockDay();   // the village's own animals: feed, milk, young, strays (see livestock.js)

    // The old may die of old age; two villagers may become a couple (see family.js).
    if (!this.gameOver) {
      this.checkAges();
    }
    if (!this.gameOver) {
      this.checkCouples();
    }
    if (!this.gameOver) {
      this.checkBirths();   // children on the way, and being born
    }
    if (!this.gameOver) {
      this.checkBodies();   // unburied bodies may spread sickness (see burial.js)
    }

    // Effects that have run their time end (see EFFECTS), and villagers away
    // whose time is up come back, or don't (see away.js).
    this.endEffects();
    if (!this.gameOver) {
      this.checkAway();
    }

    // The village's stability moves toward its target (see politics.js).
    if (!this.gameOver) {
      this.updateStability();
    }

    // A new year may begin a new era (see ERAS).
    if (!this.gameOver) {
      this.checkNewEra();
    }

    // Every few days the game saves itself (see AUTOSAVE). It saves BEFORE
    // the day's events, marked "events still to come": loading it runs them
    // then (see update), so a question an event asks is never lost.
    if (AUTOSAVE.everyDays > 0 && this.todayNumber() % AUTOSAVE.everyDays === 0) {
      this.eventsPending = true;
      this.autosave();
      this.eventsPending = false;
    }

    // A new day: whatever events fit today happen (see EVENTS).
    this.checkEvents();
  },

  // ----- ERAS -----
  // The era of this year (see ERAS and eraOfYear). It follows the calendar;
  // the era picked at the start (registry 'era') only set the founding year.
  eraNow() {
    return eraData(this.placeKey, eraOfYear(this.placeKey, this.calendar.year));
  },

  // On the first day of a year that begins a new era, tell the player.
  // (Worked out from the date alone, so there's nothing to save.)
  checkNewEra() {
    const c = this.calendar;
    if (c.season !== 0 || c.day !== 1) {
      return;
    }
    const lastYear = c.year === 1 ? -1 : c.year - 1;   // there was no year 0
    if (eraOfYear(this.placeKey, lastYear) !== eraOfYear(this.placeKey, c.year)) {
      const era = this.eraNow();
      const values = { era: era.name, year: formatYear(era.fromYear) };
      this.showEvent(fillIn(NEW_ERA.title, values), fillIn(NEW_ERA.text, values), false, null, null,
        this.voiced(NEW_ERA.chronicle, values));   // (see NEW_ERA)
    }
  },

  // ----- EVENTS -----
  // Go through the EVENTS table, and start every event that can happen today.
  checkEvents() {
    for (const key of Object.keys(EVENTS)) {
      if (this.gameOver) {
        return;
      }
      if (this.eventCanHappen(key)) {
        if (EVENTS[key].once) {
          this.eventsDone.push(key);   // never again (saved)
        }
        if (this.startEvent(key) === false) {
          continue;   // nothing came of it (raiders with no way in...): it doesn't count
        }
        this.chronicleStats.eventsWeathered++;   // for the chronicle's summary
        if (this.isBadEvent(key)) {
          // A disaster: a quiet spell follows (see STORYTELLERS). Saved.
          this.quietUntil = this.todayNumber() + this.storyteller().quietDays;
        }
        if (EVENTS[key].spirit) {
          this.addSpirit(EVENTS[key].spirit, EVENTS[key].spiritYears);   // a lasting mark (see SPIRITS)
        }
      }
    }
  },

  // Start an event: its method runs, and a banner it shows goes into the
  // chronicle in the event's own words (its "chronicle", see showEvent).
  // Returns false if nothing came of it (the method says so by returning
  // false: a raid with no way in, a sickness nobody can catch).
  startEvent(key) {
    let result;
    this.eventKey = key;
    try {
      result = this[EVENTS[key].run](key);
    } finally {
      this.eventKey = null;
    }
    if (result !== false && EVENTS[key].lesson) {
      this.learnLesson(EVENTS[key].lesson);   // research on some techs is faster for a while
    }
    return result !== false;
  },

  // An event that was counted never came after all (a raid seen from a
  // watchtower that found no way in): take it out of the count, and end the
  // quiet spell it began.
  uncountEvent(key) {
    if (!EVENTS[key]) {
      return;
    }
    this.chronicleStats.eventsWeathered = Math.max(0, this.chronicleStats.eventsWeathered - 1);
    if (this.isBadEvent(key)) {
      this.quietUntil = Math.min(this.quietUntil, this.todayNumber());
    }
  },

  // Does today fit everything the event asks for (see EVENTS)? The chance
  // is rolled last, so it's only rolled on days that fit.
  eventCanHappen(key) {
    if (this.eventBlocker(key)) return false;
    const chance = this.eventChanceToday(key);
    return chance === undefined || Math.random() < chance;
  },

  // Check the whole EVENTS table once, when the colony is made: every name
  // an event points at must exist (its method, effects, mood, item, disease,
  // the event it comes "after", its seasons). A broken event is listed in
  // the console and never happens (instead of stopping the day halfway), and
  // the dev tools show why. Returns { key: 'what is wrong' }.
  checkEventTable() {
    const problems = {};
    for (const [key, e] of Object.entries(EVENTS)) {
      const wrong = [];
      if (typeof this[e.run] !== 'function') wrong.push('no method ' + e.run);
      for (const x of [...(e.effects || []), ...(e.notDuring || []), e.effect, e.refuseEffect]) {
        if (x !== undefined && !EFFECTS[x]) wrong.push('no effect ' + x);
      }
      if (e.lesson !== undefined && !(EFFECTS[e.lesson] && EFFECTS[e.lesson].research && EFFECTS[e.lesson].days)) {
        wrong.push('no lesson ' + e.lesson + ' (an effect with research and days)');
      }
      for (const x of [e.memory, e.refuseMemory]) {
        if (x !== undefined && !MOOD_CAUSES[x]) wrong.push('no mood ' + x);
      }
      if (e.inStock !== undefined && !ITEMS[e.inStock]) wrong.push('no item ' + e.inStock);
      if (e.spirit !== undefined && !SPIRITS[e.spirit]) wrong.push('no spirit ' + e.spirit);
      if (e.people !== undefined && !AWAY_GROUPS[e.people]) wrong.push('no group ' + e.people);
      if (e.disease !== undefined && !DISEASES[e.disease]) wrong.push('no disease ' + e.disease);
      if (e.after !== undefined && !(EVENTS[e.after] && EVENTS[e.after].once)) wrong.push('after ' + e.after + ' (not a once event)');
      if (e.years && !(Array.isArray(e.years) && e.years.every((r) => Array.isArray(r) && r.length === 2))) {
        wrong.push('years must be a list of [from, to]');
      }
      for (const s of [...(e.seasons || []), e.date && e.date.season]) {
        if (s && !SEASONS.includes(s)) wrong.push('no season ' + s);
      }
      for (const [place, severity] of Object.entries(e.places || {})) {
        if (!PLACES[place]) wrong.push('no place ' + place);
        if (typeof severity !== 'number') wrong.push('severity for ' + place + ' must be a number');
      }
      if (e.eras && !(Array.isArray(e.eras) && e.eras.length === 2 && e.eras.every((x) => ERAS[x]))) {
        wrong.push('eras must be [first era, last era]');
      }
      if (e.run === 'showChoice') {
        wrong.push(...this.checkChoiceEvent(e));   // its choices (see choices.js)
      }
      if (wrong.length > 0) {
        problems[key] = wrong.join(', ');
        console.error('EVENTS.' + key + ' is broken: ' + problems[key]);
      }
      // (Not broken, but its chronicle entry would only be its title.)
      if (!e.chronicle) console.warn('EVENTS.' + key + ' has no chronicle words (see data/chronicle.js)');
    }
    // Effects that change the chance of an event that isn't there.
    for (const [key, effect] of Object.entries(EFFECTS)) {
      for (const event of Object.keys(effect.chance || {})) {
        if (!EVENTS[event]) console.error('EFFECTS.' + key + ' changes the chance of an unknown event: ' + event);
      }
      for (const tech of Object.keys(effect.research || {})) {
        if (!TECHS[tech]) console.error('EFFECTS.' + key + ' speeds up an unknown tech: ' + tech);
      }
    }
    return problems;
  },

  // An event's day in the season. A day past the end of a season (if
  // DAYS_PER_SEASON is made smaller) becomes its last day, so it still happens.
  eventDay(day) {
    return Math.min(day, DAYS_PER_SEASON);
  },

  // Why the event can't happen today (a short text, shown in the dev tools),
  // or null if today fits all its conditions (the chance isn't rolled here).
  eventBlocker(key) {
    const e = EVENTS[key];
    const c = this.calendar;
    const season = SEASONS[c.season];
    const era = ERAS[this.registry.get('era')] || ERAS[DEFAULT_ERA];
    if (this.eventProblems && this.eventProblems[key]) return 'broken: ' + this.eventProblems[key];
    if (this.eventSeverity(key) <= 0) return 'not in ' + this.place.name;
    if (!inEraRange(e.eras, this.placeKey, c.year)) return 'only in ' + e.eras.map((x) => ERAS[x].name).join(' to ');
    if (e.fromYear !== undefined && c.year < e.fromYear) return 'from ' + formatYear(e.fromYear);
    if (e.toYear !== undefined && c.year > e.toYear) return 'until ' + formatYear(e.toYear);
    if (e.years && !e.years.some(([from, to]) => c.year >= from && c.year <= to)) {
      return 'in ' + e.years.map(([from, to]) => formatYear(from) + '–' + formatYear(to)).join(', ');
    }
    if (e.seasons && !e.seasons.includes(season)) return 'not in ' + season;
    if (e.day !== undefined && c.day !== this.eventDay(e.day)) return 'on day ' + this.eventDay(e.day);
    const date = e.date;
    if (date && (c.year !== date.year || season !== date.season || c.day !== this.eventDay(date.day))) {
      return 'on ' + date.season + ' ' + this.eventDay(date.day) + ', ' + formatYear(date.year);
    }
    // (An event an effect makes more likely can happen in the first year too.)
    if (e.notFirstYear && c.year === era.startYear && this.effectChance(key) <= 1) return 'not in the first year';
    if (this.isBadEvent(key) && this.todayNumber() < this.quietUntil) {
      return 'quiet spell (' + (this.quietUntil - this.todayNumber()) + ' days)';
    }
    if (e.once && this.eventsDone.includes(key)) return 'done';
    if (e.after && !this.eventsDone.includes(e.after)) return 'after ' + e.after;
    if (e.effects && !this.effects.some((on) => e.effects.includes(on.key))) return 'needs ' + e.effects.join('/');
    if (e.notDuring && this.effects.some((on) => e.notDuring.includes(on.key))) return 'not during ' + e.notDuring.join('/');
    if (e.harvest && this.harvest !== e.harvest) return 'needs a ' + e.harvest + ' harvest';
    if (e.inStock && !(this.stock[e.inStock] > 0)) return 'needs ' + ITEMS[e.inStock].name.toLowerCase();
    if (e.people && this.pickAway(e.people, 1).length === 0) return 'needs ' + AWAY_GROUPS[e.people].name;
    return null;
  },

  // The event's chance today: its chancePerDay times the effects going on
  // and, for a bad event, the storyteller's badChance (undefined if it has
  // no chance: then it always happens on a day that fits).
  eventChanceToday(key) {
    const e = EVENTS[key];
    if (e.chancePerDay === undefined) return undefined;
    const storyteller = this.isBadEvent(key) ? this.storyteller().badChance : 1;
    const factor = e.factor ? this.villageFactor(e.factor) : 1;   // (the Newcomers policies, see POLICIES)
    return e.chancePerDay * this.effectChance(key) * this.eventSeverity(key) * storyteller * factor;
  },

  // ----- THE STORYTELLER -----
  // The one picked on the start screen (see STORYTELLERS; saved).
  storyteller() {
    return STORYTELLERS[this.storytellerKey] || STORYTELLERS[DEFAULT_STORYTELLER];
  },

  // A bad event, for the storyteller: a random one (with a chancePerDay)
  // whose run is a raid, an outbreak or dues (STORYTELLER_BAD_RUNS), or that
  // says bad: true. Dated history and yearly events are never bad here.
  isBadEvent(key) {
    const e = EVENTS[key];
    if (!e || e.chancePerDay === undefined || e.bad === false) return false;
    return e.bad === true || STORYTELLER_BAD_RUNS.includes(e.run);
  },

  // How strong the event is in this village's place (see placeSeverity):
  // 1 = as written, 0 = it doesn't happen here. It scales the chance, the
  // number who fall sick, the dues, the raiders and the days of an effect.
  // (No event, like the strike's outcomes: 1.)
  eventSeverity(key) {
    return EVENTS[key] ? placeSeverity(EVENTS[key], this.placeKey) : 1;
  },

  // An event's effect days, times its severity here.
  severityDays(key, days) {
    return Math.max(1, Math.round(days * this.eventSeverity(key)));
  },

  // ----- NEWS -----
  // A news event (run: 'showNews'): a banner with the entry's title and text.
  // If the entry has a "memory" (a key of MOOD_CAUSES), every villager gets it, with
  // "about" as the {name} in its text (for example a feast day's name). If it
  // has an "effect" (a key of EFFECTS), that starts for "effectDays" days, and
  // the banner says what it does.
  showNews(key) {
    const e = EVENTS[key];
    if (e.memory) {
      for (const v of this.villagers) {
        this.addMemory(v, e.memory, e.about);
      }
    }
    let text = e.text;
    if (e.effect) {
      this.addEffect(e.effect, this.severityDays(key, e.effectDays));
      text += '\n\n' + EFFECTS[e.effect].text;
    }
    this.showEvent(e.title, text);
  },

  // ----- DUES -----
  // Someone comes to take a share of the stockpile (run: 'demandDues'), like
  // the tithe or the king's purveyors. The banner says what they want, and
  // the player pays or refuses. All from the event's entry (see EVENTS.tithe).
  demandDues(key) {
    const e = EVENTS[key];
    const amounts = this.duesAmounts(e.take, this.eventSeverity(key));
    const items = Object.keys(amounts);
    if (items.length === 0) {
      this.showEvent(e.title, e.text + '\n\n' + e.nothing);   // nothing worth taking
      return;
    }
    const list = items.map((item) => amounts[item] + ' ' + ITEMS[item].unit).join(', ');
    let text = e.text + '\n\nThey want: ' + list + '.';
    if (e.refuseText) {
      text += '\n' + e.refuseText;
    }
    // Pay or refuse: the buttons are ASKS.dues (choices.js).
    this.showEvent(e.title, text, false, { kind: 'dues', key: key, amounts: amounts });
  },

  // How much of each item dues take: take is { group: share }, where a group
  // is 'crops' (what the fields give, see CROPS), 'food' (any food) or one
  // item. { crops: 0.1 } = a tenth of every crop in the stockpile.
  // "severity" (optional) multiplies every share (never more than all of it).
  duesAmounts(take, severity) {
    const cropItems = Object.keys(CROPS).map((crop) => CROPS[crop].item);
    const amounts = {};
    for (const group of Object.keys(take)) {
      const items = group === 'crops' ? cropItems : group === 'food' ? FOOD_ITEMS : [group];
      for (const item of items) {
        const share = Math.min(1, take[group] * (severity === undefined ? 1 : severity));
        const count = Math.floor((this.stock[item] - (amounts[item] || 0)) * share);
        if (count > 0) {
          amounts[item] = (amounts[item] || 0) + count;
        }
      }
    }
    return amounts;
  },

  // ----- EFFECTS -----
  // Something that holds for a while (see EFFECTS), like a war close by.
  // this.effects (saved): [{ key: 'warNearby', until: a day number }].
  // Starting one that's already on makes it last longer, never shorter.
  addEffect(key, days) {
    const until = this.todayNumber() + days;
    const old = this.effects.find((e) => e.key === key);
    if (old) {
      old.until = Math.max(old.until, until);
    } else {
      this.effects.push({ key: key, until: until });
    }
    this.showEffects();
  },

  // Is this effect going on?
  hasEffect(key) {
    return this.effects.some((e) => e.key === key);
  },

  // End an effect now (with its note), before its time is up.
  endEffect(key) {
    if (!this.hasEffect(key)) {
      return;
    }
    this.effects = this.effects.filter((e) => e.key !== key);
    if (EFFECTS[key].endNote) {
      this.scene.get('UI').showNote(EFFECTS[key].endNote);
    }
    this.showEffects();
  },

  // How many times more likely the effects going on make an event (1 = no change).
  effectChance(eventKey) {
    let times = 1;
    for (const e of this.effects) {
      const chance = EFFECTS[e.key].chance;
      if (chance && chance[eventKey] !== undefined) {
        times *= chance[eventKey];
      }
    }
    return times;
  },

  // One kind of modifier ('work') from every effect going on, multiplied
  // together (1 = no change). See EFFECTS.
  effectFactor(kind) {
    return this.effects.reduce((f, e) => f * (EFFECTS[e.key][kind] || 1), 1);
  },

  // Once a day: effects whose time is up end, with a note.
  endEffects() {
    const today = this.todayNumber();
    for (const e of this.effects) {
      if (e.until <= today && EFFECTS[e.key].endNote) {
        this.scene.get('UI').showNote(EFFECTS[e.key].endNote);
      }
    }
    this.effects = this.effects.filter((e) => e.until > today);
    this.showEffects();
  },

  // Tell the UI which effects are on, with the days left (shown top-left),
  // who is away (see awayLines in away.js), and a raid seen coming.
  showEffects() {
    const today = this.todayNumber();
    const daysText = (days) => ' (' + days + (days === 1 ? ' day)' : ' days)');
    this.registry.set('effects', [
      ...this.raidComingLines(),
      ...this.effects.map((e) => EFFECTS[e.key].name + daysText(e.until - today)),
      ...this.awayLines().map((line) => line.text + daysText(line.days)),
    ].join('\n'));
  },

  // An effect's rules in plain sentences, from its EFFECTS entry ("Raids
  // are 3 times as likely as usual."), for the tooltip of the effect lines
  // top-left. The banner's text tells the story; this tells the rules.
  effectRules(key) {
    const fx = EFFECTS[key];
    const rules = [];
    // "twice as", "half as", "3 times as" (times: 2, 0.5, 3).
    const asMuch = (times) => (times === 2 ? 'twice' : times === 0.5 ? 'half' : times + ' times') + ' as';
    for (const [eventKey, times] of Object.entries(fx.chance || {})) {
      const ev = EVENTS[eventKey] || {};
      const disease = DISEASES[ev.disease];
      const what = eventKey === 'raid' ? 'Raids are'
        : disease ? 'An outbreak of ' + disease.cause + ' is'
        : '"' + (ev.title || eventKey) + '" is';
      rules.push(times === 0 ? what + ' not possible while it lasts.' : what + ' ' + asMuch(times) + ' likely as usual.');
    }
    if (fx.harvest) {
      const { good, bad } = fx.harvest;
      if (good === 0) {
        rules.push('This summer\'s harvest can\'t be a good one.');
      } else if (good !== undefined && good !== 1) {
        rules.push('A good harvest this summer is ' + asMuch(good) + ' likely as usual.');
      }
      if (bad !== undefined && bad !== 1) {
        rules.push('A bad harvest this summer is ' + asMuch(bad) + ' likely as usual.');
      }
    }
    if (fx.cold) {
      rules.push('Outdoors it is ' + fx.cold + ' °C colder than usual.');
    }
    if (fx.work && fx.work !== 1) {
      rules.push('Every job takes ' + Math.round((fx.work - 1) * 100) + '% longer.');
    }
    for (const [tech, times] of Object.entries(fx.research || {})) {
      if (TECHS[tech]) {
        rules.push('Research on ' + TECHS[tech].name + ' is ' + asMuch(times) + ' fast as usual.');
      }
    }
    return rules;
  },

  // The tooltip of the effect lines top-left: each effect going on, with
  // its days left and its rules, one per line ('' when there are none).
  effectsTooltip() {
    const today = this.todayNumber();
    const raid = this.raidComingLines().map((line) => line + '\n  • ' + this.raidComing.count +
      (this.raidComing.count === 1 ? ' raider' : ' raiders') + ', seen from the watchtower. Draft villagers (R) before they arrive.');
    return raid.concat(this.effects.map((e) => {
      const days = e.until - today;
      const lines = [EFFECTS[e.key].name + ' (' + days + (days === 1 ? ' day' : ' days') + ' left)'];
      return lines.concat(this.effectRules(e.key).map((rule) => '  • ' + rule)).join('\n');
    })).join('\n\n');
  },

  // ----- RAIDS -----
  // A raid event fits today (see EVENTS.raid: its chance, no winter, not
  // in the first year). It starts unless a raid is still going on. Its own
  // entry says how many (size), who, the banner, and how many villagers they
  // may carry off (captives), so another raid event (Vikings...) can have its own.
  // Returns whether one started (or was seen coming).
  checkRaid(key) {
    const e = EVENTS[key];
    if (this.gameOver || this.raidOn()) {
      return false;
    }
    // (The storyteller makes it smaller or bigger, see STORYTELLERS.)
    this.startRaid({ size: (e.size || 1) * this.eventSeverity(key) * this.storyteller().raidSize,
      who: e.who, title: e.title, text: e.text, chronicle: e.chronicle,
      captives: e.captives });
    return this.raidOn();
  },

  // How many raiders come: a few, plus more for a richer stockpile (one more
  // per RAID.wealthPerRaider things stored), times this year's era's size
  // (and "times", for a bigger raid, like angry soldiers). poor (optional):
  // true = how many would come if the stockpile were empty.
  raidSize(times, poor) {
    const era = this.eraNow();
    const wealth = poor ? 0 : ITEM_ORDER.reduce((sum, item) => sum + this.stock[item], 0);
    const size = (RAID.baseSize + Math.floor(wealth / RAID.wealthPerRaider)) *
      (era.raidSize || 1) * (times || 1) * this.villageFactor('raidSize');   // (Watchmen: smaller)
    return Phaser.Math.Clamp(Math.round(size), 1, RAID.maxSize);
  },

  // Is there a raid now: going on, or seen coming (one at a time)?
  raidOn() {
    return !!(this.raid || this.raidComing);
  },

  // Every watchtower on the map: [{ x, y }, ...].
  watchtowers() {
    return WATCH_TILES.flatMap((kind) => (this.tilesByKind && this.tilesByKind[kind]) || []);
  },

  // Work (see WORK): keep watch by a watchtower, one guard at a time (the
  // 'watch' job). Returns true if they took it on.
  findWatchWork(villager) {
    if (this.villagers.some((v) => v !== villager && !v.dead && v.job && v.job.type === 'watch')) {
      return false;
    }
    return this.takeClosestJob(villager, this.watchtowers().map((t) => ({ type: 'watch', x: t.x, y: t.y })));
  },

  // A turn of watching is over: remember when (in days, like 1234.5).
  finishWatch() {
    this.lastWatch = this.todayNumber() + this.calendar.timeToday / DAY_LENGTH;
  },

  // Has anyone kept watch in the last day? (A guard sleeps and eats too.)
  isWatchKept() {
    const now = this.todayNumber() + this.calendar.timeToday / DAY_LENGTH;
    return this.lastWatch !== null && now >= this.lastWatch && now - this.lastWatch < 1;
  },

  // For the hover text of a watchtower: how far ahead raids are seen now.
  watchText(x, y) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.watch) {
      return '';
    }
    return ' · ' + this.watchHours() + ' hours ahead, ' + (this.isWatchKept() ? 'a guard keeps watch' : 'no guard');
  },

  // How many hours ahead a raid is seen: from the watchtowers built (see
  // WATCH; more with a guard keeping watch, and with the Watchmen policy, the
  // 'watch' factor). 0 without a tower.
  watchHours() {
    const towers = this.watchtowers().length;
    if (towers === 0) {
      return 0;
    }
    const hours = WATCH.hours + WATCH.moreHours * (Math.min(towers, WATCH.upTo) - 1);
    return Math.round(hours * (this.isWatchKept() ? WATCH.guard : 1) * this.villageFactor('watch'));
  },

  // A raid: a group of raiders appears at one edge, heading for the stockpile
  // (see raidStep in combat.js), and a banner warns the player. With a
  // watchtower the banner comes first, and the raiders some hours later
  // (raidComing, see updateRaidComing).
  // "options" (optional, from the event, see checkRaid and refuseRaid in demandDues):
  //   who: who they are, for the banner; size: times the number of raiders;
  //   title, text: the banner (else EVENTS.raid's), with {who}, {count}, {raiders};
  //   chronicle: the chronicle's words (else EVENTS.raid's), with {who};
  //   captives: raiders may grab up to this many villagers and carry them
  //   off for good if they get away (see CAPTIVES in combat.js).
  startRaid(options) {
    const o = options || {};
    const edge = this.edgeStart();
    if (!edge) {
      return;   // no edge with a way in: no raid
    }
    // Who: the event's, else an effect's (like the Great Companies), else the era's.
    const effect = this.effects.find((e) => EFFECTS[e.key].raiders);
    const who = o.who || (effect && EFFECTS[effect.key].raiders) || this.eraNow().raiders || 'Raiders';
    let count = this.raidSize(o.size);
    const ifPoor = this.raidSize(o.size, true);
    let warning = '';
    const hours = this.watchHours();
    if (hours > 0) {
      const { x, y } = edge.start;
      this.raidComing = { who: who, count: count, captives: o.captives || 0, x: x, y: y, timeLeft: hours * DAY_LENGTH / 24,
        event: this.eventKey || null };   // (event: the EVENTS key it was counted under, see uncountEvent)
      this.showEffects();   // the hours left, top-left
      this.alert('Raiders seen from the watchtower', { tileX: x, tileY: y });
      warning = '\n\nSeen from the watchtower: they come from the ' + this.edgeSide(x, y) + ' and will be here in about ' + hours + ' hours.';
    } else {
      count = this.landRaid(count, o.captives, edge);
      if (count === 0) {
        return;
      }
    }
    if (count > ifPoor) {
      warning = '\n\nYour full stockpile drew more of them: ' + (count - ifPoor) + ' more than would come to a poor village.' + warning;
    }
    this.hint('raid');
    const values = { who: who, count: count, raiders: count === 1 ? 'raider' : 'raiders' };
    this.showEvent(fillIn(o.title || EVENTS.raid.title, values), fillIn(o.text || EVENTS.raid.text, values) + warning, false, null, null,
      this.voiced(o.chronicle || EVENTS.raid.chronicle, values), 'danger');
  },

  // The raiders are here: they appear at the edge spot ("edge", from
  // edgeStart). Returns how many.
  landRaid(count, captives, edge) {
    const here = this.spawnFighters('raiders', count, 'raid', edge);
    if (here > 0) {
      this.alert('Raiders spotted', this.fighters[this.fighters.length - here]);
      // How it goes, for the banner at the end (see checkRaidOver).
      this.raid = { killed: 0, escaped: 0, stolen: {}, captives: captives || 0, taken: [], lost: [],
        hurt: [], dead: [] };   // (hurt: the ids of villagers hit; dead: the names of those killed)
      this.addVillageMemory('raided');   // it weighs on the village for a while (see politics.js)
    }
    return here;
  },

  // Every frame: a raid seen from a watchtower comes closer (the hours left
  // show top-left), and then it's here: where it was seen, or if that spot is
  // built over or cut off, from another edge.
  updateRaidComing(delta) {
    const r = this.raidComing;
    if (!r || this.gameOver) {
      return;
    }
    const hoursBefore = this.raidHoursLeft();
    r.timeLeft -= delta * this.speed;
    if (r.timeLeft > 0) {
      if (this.raidHoursLeft() !== hoursBefore) {
        this.showEffects();
      }
      return;
    }
    this.raidComing = null;
    this.showEffects();
    const open = this.isWalkable(r.x, r.y);
    const reaches = open && this.shortestPath({ tileX: r.x, tileY: r.y }, this.stockpileTiles()) !== null;
    // (No way in at all: they come to the spot anyway, and break their way in.)
    const edge = (reaches ? null : this.edgeStart()) || (open ? { start: { x: r.x, y: r.y } } : null);
    if (!edge || this.landRaid(r.count, r.captives, edge) === 0) {
      this.scene.get('UI').showNote(r.who + ' found no way in, and turned back');
      this.addChronicle(r.who + ' turned back', 'They found no way in.', 'event', this.lineFor('raidTurnedBack', { who: r.who }));
      this.uncountEvent(r.event);   // (no quiet spell after a raid that never came)
    }
  },

  // Whole hours until the raid seen coming is here (at least 1).
  raidHoursLeft() {
    return Math.max(1, Math.ceil(this.raidComing.timeLeft / DAY_LENGTH * 24));
  },

  // The side of the map an edge tile is on: 'north', 'south', 'west', 'east'.
  edgeSide(x, y) {
    return y === 0 ? 'north' : y === MAP_HEIGHT - 1 ? 'south' : x === 0 ? 'west' : 'east';
  },

  // The top-left line of a raid seen coming, or none.
  raidComingLines() {
    const r = this.raidComing;
    if (!r) {
      return [];
    }
    const hours = this.raidHoursLeft();
    return [r.who + ' from the ' + this.edgeSide(r.x, r.y) + ' (' + hours + (hours === 1 ? ' hour)' : ' hours)')];
  },

  // ----- THE HARVEST -----
  // The harvest event: roll a good, normal or bad year, using the chances
  // of the place the village is in (EVENTS.harvest), and tell the player.
  // An effect with "harvest" (like a wet year, see EFFECTS) changes the
  // chances, and ends once the harvest has come.
  rollHarvest() {
    const h = EVENTS.harvest;
    let good = h.goodChance;
    let bad = h.badChance;
    for (const e of this.effects) {
      const change = EFFECTS[e.key].harvest;
      if (change) {
        good *= change.good !== undefined ? change.good : 1;
        bad *= change.bad !== undefined ? change.bad : 1;
      }
    }
    bad = Math.min(bad, 1);
    good = Math.min(good, 1 - bad);
    this.effects = this.effects.filter((e) => !EFFECTS[e.key].harvest);
    this.showEffects();

    const roll = Math.random();
    if (roll < good) {
      this.setHarvest('good');
    } else if (roll < good + bad) {
      this.setHarvest('bad');
    } else {
      this.setHarvest('normal');
    }
  },

  // Make this year's harvest 'good', 'normal' or 'bad', and announce it.
  // (rollHarvest picks one at random; the dev tools can pick one directly.)
  setHarvest(kind) {
    const h = EVENTS.harvest;
    this.harvest = kind;
    this.registry.set('harvest', this.harvest);   // the UI shows it

    const count = this.berriesPerBush();
    const berries = count + (count === 1 ? ' berry' : ' berries') + ' per bush this year.';
    // Field crops too (see CROPS): "Per field tile: barley 5, oats 6, ..."
    const crops = 'Per field tile: ' + this.cropsHere().map((crop) =>
      CROPS[crop].name.toLowerCase() + ' ' + this.cropYield(crop)).join(', ') + '.';
    this.showEvent(h.titles[this.harvest], h[this.harvest] + '\n\n' + berries + '\n' + crops, false, null, null,
      this.voiced(h.chronicle[this.harvest]));
  },

  // How many berries one bush gives right now, depending on the harvest.
  berriesPerBush() {
    if (this.harvest === 'good') {
      return GOOD_HARVEST_BERRIES;
    } else if (this.harvest === 'bad') {
      return EVENTS.harvest.badBerries;
    }
    return BERRIES_PER_BUSH;
  },

  // Announce an event: pause the game and show a banner with the news.
  // The game carries on when the player clicks OK (or presses Space, or
  // picks a speed).
  // If "final" is true (everyone has died), there's no OK button: the game
  // stays paused for good.
  // "ask" (optional): a question, with buttons to pick from instead of OK.
  // It's plain data, like { kind: 'newcomer', ... }, and ASKS[kind] (see
  // choices.js) makes its buttons, so a saved game can ask it again.
  // Every banner also goes into the chronicle (see chronicle.js), as an
  // entry of "kind" (optional, a key of CHRONICLE.kinds; none: 'event'),
  // in the chronicler's words "line" (optional; none: the words of the
  // event being started, see startEvent, else the title; false: no entry).
  // "group" (optional): which setting decides if it pauses the game (see
  // BANNERS; none: from its kind; false: always pauses). When it doesn't, it's
  // a line on the left to click instead of a banner. Questions always pause.
  showEvent(title, text, final, ask, kind, line, group) {
    if (line !== false) {
      const own = this.eventKey && EVENTS[this.eventKey] ? this.voiced(EVENTS[this.eventKey].chronicle) : '';
      this.addChronicle(title, text, kind, line || own);
    }
    const setting = group === undefined ? BANNERS.ofKind[kind || 'event'] : group;
    if (!final && !ask && setting && options.quietBanners.includes(setting)) {
      this.scene.get('UI').showNews(title, text);
      return;
    }
    this.setSpeed(0);
    this.scene.get('UI').showBanner({ title: title, text: text, final: !!final, ask: ask || null });
  },

  // Is it winter right now?
  isWinter() {
    return SEASONS[this.calendar.season] === 'Winter';
  },

  // The date as text, for example "Spring, Day 3, 1200 AD".
  dateText() {
    const c = this.calendar;
    return SEASONS[c.season] + ', Day ' + c.day + ', ' + formatYear(c.year);
  },
});
