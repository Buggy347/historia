// choices.js - part of Historia (see DESIGN.md for how the files fit together).
//  Choice events (run: 'showChoice'): a banner with buttons, where each button
//  has a list of outcomes, all from the event's entry in EVENTS. Then a new
//  question (hide or stay, a trader's offer...) is data only.
//  (Methods of the colony scene.)

// What an outcome can do. Each kind has:
//   check(value): a list of what's wrong with it (for checkEventTable)
//   run(value, outcome, key): make it happen (called with the colony scene
//     as "this"; key = the event's key, for its severity)
// Adding a kind of outcome = adding an entry here (and a line in the comment
// above EVENTS in data/events.js).
const CHOICE_OUTCOMES = {
  // { addItems: { wood: 10, bread: -5 } }: items gained (or lost, never below 0).
  addItems: {
    check: (items) => Object.keys(items).filter((item) => !ITEMS[item]).map((item) => 'no item ' + item),
    run(items) {
      for (const [item, amount] of Object.entries(items)) {
        this.addStock(item, amount);
      }
    },
  },
  // { takeShare: { food: 0.2 } }: a share of the stock is taken, like dues
  // ('crops', 'food' or an item; see duesAmounts). Bigger where it's stronger.
  takeShare: {
    check: (take) => Object.keys(take).filter((g) => g !== 'crops' && g !== 'food' && !ITEMS[g])
      .map((g) => 'no item ' + g),
    run(take, outcome, key) {
      const amounts = this.duesAmounts(take, this.eventSeverity(key));
      for (const [item, amount] of Object.entries(amounts)) {
        this.addStock(item, -amount);
      }
    },
  },
  // { memory: 'feast', about: 'X' }: every villager gets a memory (MOOD_CAUSES).
  memory: {
    check: (memory) => MOOD_CAUSES[memory] ? [] : ['no mood ' + memory],
    run(memory, outcome) {
      for (const v of this.villagers) {
        this.addMemory(v, memory, outcome.about);
      }
    },
  },
  // { effect: 'warNearby', days: 20 }: an effect starts (EFFECTS).
  effect: {
    check: (effect, outcome) => [
      ...(EFFECTS[effect] ? [] : ['no effect ' + effect]),
      ...(typeof outcome.days === 'number' ? [] : ['effect ' + effect + ' needs days']),
    ],
    run(effect, outcome, key) {
      this.addEffect(effect, this.severityDays(key, outcome.days));
    },
  },
  // { raid: { who, size, title, text } }: a raid starts (see startRaid), unless one is on.
  raid: {
    check: (raid) => typeof raid === 'object' ? [] : ['raid must be { who, size }'],
    run(raid, outcome, key) {
      if (!this.raid && !this.gameOver) {
        this.startRaid({ ...raid, size: (raid.size || 1) * this.eventSeverity(key) });
      }
    },
  },
  // { sick: 'flux', count: 1 }: villagers fall sick (DISEASES).
  sick: {
    check: (disease) => DISEASES[disease] ? [] : ['no disease ' + disease],
    run(disease, outcome, key) {
      this.sickenSome(disease, Math.max(1, Math.round((outcome.count || 1) * this.eventSeverity(key))));
    },
  },
  // { addVillager: { food: 20 } }: a stranger joins (if the village isn't full).
  addVillager: {
    check: (who) => typeof who === 'object' ? [] : ['addVillager must be { food }'],
    run(who) {
      if (this.villagers.length < MAX_VILLAGERS) {
        this.addStranger(this.makeStranger(), who.food);
      }
    },
  },
  // { learnTech: 'masonry', count: 1 }: grown-ups who don't know a tech learn it.
  learnTech: {
    check: (tech) => TECHS[tech] ? [] : ['no tech ' + tech],
    run(tech, outcome) {
      const learners = Phaser.Utils.Array.Shuffle(this.villagers.filter((v) =>
        !v.dead && !this.isChild(v) && !v.knows.includes(tech)));
      for (const v of learners.slice(0, outcome.count || 1)) {
        this.learn(v, tech);
      }
    },
  },
  // { power: 20 }: political power gained (or lost); see politics.js.
  power: {
    check: (amount) => typeof amount === 'number' ? [] : ['power must be a number'],
    run(amount) {
      this.addPower(amount);
    },
  },
  // { stability: -5 }: stability gained (or lost) at once; see politics.js.
  stability: {
    check: (amount) => typeof amount === 'number' ? [] : ['stability must be a number'],
    run(amount) {
      this.addStability(amount);
    },
  },
};

Object.assign(ColonyScene.prototype, {

  // A choice event (see EVENTS, run: 'showChoice'): a banner with one button
  // per choice the village can afford ("needs"). The picked one's outcomes
  // happen, the chronicle notes the choice, and "then" (if any) follows as
  // a second banner.
  showChoice(key) {
    const e = EVENTS[key];
    const choices = e.choices.filter((c) => this.canAffordChoice(c));
    this.showEvent(e.title, e.text, false, choices.map((c) => ({
      label: c.label,
      action: () => {
        this.addChronicle(e.title + ': ' + c.label, '');
        this.runOutcomes(c.outcomes, key);
        if (c.then) {
          this.showEvent(e.title, c.then);
        }
      },
    })));
  },

  // Make a list of outcomes happen (see CHOICE_OUTCOMES). key: the event's
  // key, for its severity (none for a decision: as written).
  runOutcomes(outcomes, key) {
    for (const outcome of outcomes) {
      const kind = Object.keys(outcome).find((k) => CHOICE_OUTCOMES[k]);
      CHOICE_OUTCOMES[kind].run.call(this, outcome[kind], outcome, key);
    }
  },

  // What's wrong with a list of outcomes (for checkChoiceEvent and
  // checkDecisionTable): a list of short texts, empty if it's fine.
  checkOutcomes(outcomes) {
    if (!Array.isArray(outcomes)) {
      return ['outcomes must be a list'];
    }
    const wrong = [];
    for (const outcome of outcomes) {
      const kinds = Object.keys(outcome).filter((k) => CHOICE_OUTCOMES[k]);
      if (kinds.length !== 1) {
        wrong.push('an outcome must be one of ' + Object.keys(CHOICE_OUTCOMES).join(', '));
      } else {
        wrong.push(...CHOICE_OUTCOMES[kinds[0]].check(outcome[kinds[0]], outcome));
      }
    }
    return wrong;
  },

  // Does the stockpile hold what a choice needs ({ wood: 20 })?
  canAffordChoice(choice) {
    return Object.entries(choice.needs || {}).every(([item, amount]) => this.stock[item] >= amount);
  },

  // What's wrong with a choice event's entry (see checkEventTable): a list
  // of short texts, empty if it's fine.
  checkChoiceEvent(e) {
    const wrong = [];
    if (!Array.isArray(e.choices) || e.choices.length === 0) {
      return ['choices must be a list'];
    }
    if (!e.choices.some((c) => !c.needs)) {
      wrong.push('one choice must have no needs');
    }
    for (const c of e.choices) {
      if (!c.label) wrong.push('a choice has no label');
      for (const item of Object.keys(c.needs || {})) {
        if (!ITEMS[item]) wrong.push('no item ' + item);
      }
      wrong.push(...this.checkOutcomes(c.outcomes).map((w) => (c.label || 'a choice') + ': ' + w));
    }
    return wrong;
  },
});
