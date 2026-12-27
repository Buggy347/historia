// choices.js - part of Historia (see DESIGN.md for how the files fit together).
//  Choice events (run: 'showChoice'): a banner with buttons, where each button
//  has a list of outcomes, all from the event's entry in EVENTS. Then a new
//  question (hide or stay, a choice of history...) is data only.
//  (Methods of the colony scene.)

// "+5" or "-5", and "1 day" or "3 days", for the texts of "describe" below.
function withSign(n) {
  return (n > 0 ? '+' : '') + n;
}
function daysText(days) {
  return days + (days === 1 ? ' day' : ' days');
}

// What an outcome can do. Each kind has:
//   check(value): a list of what's wrong with it (for checkEventTable)
//   run(value, outcome, key): make it happen (called with the colony scene
//     as "this"; key = the event's key, for its severity)
//   describe(value, outcome, key): what it will do, in a few words, for the
//     tooltip of the button (called the same way; '' = nothing to say)
// Adding a kind of outcome = adding an entry here (and a line in the comment
// above EVENTS in data/events.js).
const CHOICE_OUTCOMES = {
  // { addItems: { wood: 10, bread: -5 } }: items gained (or lost, never below 0).
  addItems: {
    check: (items) => Object.keys(items).filter((item) => !ITEMS[item]).map((item) => 'no item ' + item),
    describe: (items) => Object.entries(items).map(([item, amount]) => withSign(amount) + ' ' + ITEMS[item].unit).join(', '),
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
    describe(take, outcome, key) {
      return this.loseText(this.duesAmounts(take, this.eventSeverity(key)));
    },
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
    describe(memory, outcome) {
      const cause = MOOD_CAUSES[memory];
      return "Everyone's mood " + withSign(cause.value) + ' for ' + daysText(cause.lasts / DAY_LENGTH) +
        ' (' + cause.text.replace('{name}', outcome.about || '') + ')';
    },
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
    describe(effect, outcome, key) {
      return [EFFECTS[effect].name + ' for ' + daysText(this.severityDays(key, outcome.days)) + '.', ...this.effectRules(effect)].join(' ');
    },
    run(effect, outcome, key) {
      this.addEffect(effect, this.severityDays(key, outcome.days));
    },
  },
  // { raid: { who, size, title, text } }: a raid starts (see startRaid), unless one is on.
  raid: {
    check: (raid) => typeof raid === 'object' ? [] : ['raid must be { who, size }'],
    describe(raid, outcome, key) {
      if (this.raidOn()) return 'No new raid: there is one already';
      const count = this.raidSize((raid.size || 1) * this.eventSeverity(key));
      return 'A raid by ' + count + (count === 1 ? ' raider' : ' raiders') + (raid.who ? ' (' + raid.who + ')' : '');
    },
    run(raid, outcome, key) {
      if (!this.raidOn() && !this.gameOver) {
        this.startRaid({ ...raid, size: (raid.size || 1) * this.eventSeverity(key) });
      }
    },
  },
  // { sick: 'flux', count: 1 }: villagers fall sick (DISEASES).
  sick: {
    check: (disease) => DISEASES[disease] ? [] : ['no disease ' + disease],
    describe(disease, outcome, key) {
      const count = Math.max(1, Math.round((outcome.count || 1) * this.eventSeverity(key)));
      return count + (count === 1 ? ' villager catches ' : ' villagers catch ') + DISEASES[disease].cause;
    },
    run(disease, outcome, key) {
      this.sickenSome(disease, Math.max(1, Math.round((outcome.count || 1) * this.eventSeverity(key))));
    },
  },
  // { addVillager: { food: 20 } }: a stranger joins (if the village isn't full).
  addVillager: {
    check: (who) => typeof who === 'object' ? [] : ['addVillager must be { food }'],
    describe() {
      return this.headcount() < MAX_VILLAGERS ? 'A stranger joins the village' : 'Nobody joins: the village is full';
    },
    run(who) {
      if (this.headcount() < MAX_VILLAGERS) {
        this.addStranger(this.makeStranger(), who.food);
      }
    },
  },
  // { learnTech: 'masonry', count: 1 }: grown-ups who don't know a tech learn it.
  learnTech: {
    check: (tech) => TECHS[tech] ? [] : ['no tech ' + tech],
    describe(tech, outcome) {
      const count = outcome.count || 1;
      return count + (count === 1 ? ' villager learns ' : ' villagers learn ') + TECHS[tech].name;
    },
    run(tech, outcome) {
      const learners = Phaser.Utils.Array.Shuffle(this.villagers.filter((v) =>
        !v.dead && !this.noWork(v) && !v.knows.includes(tech)));
      for (const v of learners.slice(0, outcome.count || 1)) {
        this.learn(v, tech);
      }
    },
  },
  // { power: 20 }: political power gained (or lost); see politics.js.
  power: {
    check: (amount) => typeof amount === 'number' ? [] : ['power must be a number'],
    describe: (amount) => 'Political power ' + withSign(amount),
    run(amount) {
      this.addPower(amount);
    },
  },
  // { stability: -5 }: stability gained (or lost) at once; see politics.js.
  stability: {
    check: (amount) => typeof amount === 'number' ? [] : ['stability must be a number'],
    describe: (amount) => 'Stability ' + withSign(amount),
    run(amount) {
      this.addStability(amount);
    },
  },
  // { sendAway: 'army', who: 'men', count: 2 }: villagers of a group go away
  // (AWAY, AWAY_GROUPS; see away.js). More of them where it's stronger.
  sendAway: {
    check: (kind, outcome) => [
      ...(AWAY.kinds[kind] ? [] : ['no away kind ' + kind]),
      ...(AWAY_GROUPS[outcome.who] ? [] : ['sendAway needs who: one of ' + Object.keys(AWAY_GROUPS).join(', ')]),
    ],
    describe(kind, outcome, key) {
      const away = AWAY.kinds[kind];
      const group = AWAY_GROUPS[outcome.who];
      const wanted = Math.max(1, Math.round((outcome.count || 1) * this.eventSeverity(key)));
      const people = this.pickAway(outcome.who, wanted).length;
      if (people === 0) return "Nobody goes: the village can't spare anyone";
      const count = group.families ? wanted : people;   // (a family is picked whole: count families, not heads)
      const who = count === 1 ? group.one : (group.families ? 'Up to ' : '') + count + ' ' + group.many;
      const goes = who + (count === 1 ? ' goes' : ' go');
      if (!away.days) return goes + ' away for good';
      const die = away.dieChance || 0;
      const stay = (1 - die) * (away.stayChance || 0);   // (rolled only for those who live, see checkAway)
      const risks = [[die, 'die there'], [stay, 'stay there for good']].filter(([chance]) => chance > 0)
        .map(([chance, what]) => Math.round(chance * 100) + '% ' + what);
      return goes + ' away for ' + away.days[0] + ' to ' + away.days[1] + ' days' + (risks.length > 0 ? ' (' + risks.join(', ') + ')' : '');
    },
    run(kind, outcome, key) {
      const count = Math.max(1, Math.round((outcome.count || 1) * this.eventSeverity(key)));
      this.sendAway(this.pickAway(outcome.who, count), kind);
    },
  },
  // { spirit: 'pious', years: 20 }: the village gets a lasting spirit
  // (SPIRITS in data/politics.js); years: optional, 0 = for good.
  spirit: {
    check: (spirit, outcome) => [
      ...(SPIRITS[spirit] ? [] : ['no spirit ' + spirit]),
      ...(outcome.years === undefined || typeof outcome.years === 'number' ? [] : ['spirit years must be a number']),
    ],
    describe(spirit, outcome) {
      const years = typeof outcome.years === 'number' ? outcome.years : SPIRITS[spirit].years || 0;
      return 'Village spirit: ' + SPIRITS[spirit].name + (years > 0 ? ' for ' + years + (years === 1 ? ' year' : ' years') : ' for good') + '. ' +
        this.scene.get('UI').politicsDoesText(SPIRITS[spirit]);
    },
    run(spirit, outcome) {
      this.addSpirit(spirit, outcome.years);
    },
  },
  // { support: { freeCommune: 10 } }: ideologies gain (or lose) support
  // (IDEOLOGIES in data/ideologies.js; only one the village supports already).
  support: {
    check: (support) => typeof support === 'object'
      ? Object.keys(support).filter((key) => !IDEOLOGIES[key]).map((key) => 'no ideology ' + key)
      : ['support must be { ideology: amount }'],
    describe: (support) => Object.entries(support).map(([key, amount]) =>
      'Support for ' + IDEOLOGIES[key].name + ' ' + withSign(amount) + '%').join(', '),
    run(support) {
      for (const [key, amount] of Object.entries(support)) {
        this.addSupport(key, amount);
      }
    },
  },
  // { burnFields: 0.6 }: this share of the sown field tiles is burned (see
  // farming.js). More where it's stronger.
  burnFields: {
    check: (share) => typeof share === 'number' ? [] : ['burnFields must be a share, like 0.5'],
    describe(share, outcome, key) {
      return Math.round(Math.min(1, share * this.eventSeverity(key)) * 100) + '% of the sown fields burn';
    },
    run(share, outcome, key) {
      this.burnFields(share * this.eventSeverity(key));
    },
  },
};

// Banners that ask a question (buttons instead of OK). Each is described by
// plain data, an "ask" like { kind: 'dues', key: 'tithe', amounts: {...} },
// so a saved game can show the question again (see bannersToSave in
// ui-scene.js). ASKS[kind](ask) makes its buttons, [{ label, action, can }],
// when the banner shows (called with the colony scene as "this"). can():
// optional, may it be picked now? If not, the button is grey (its label says
// the price). At least one button must always be possible. A new kind of
// question = a new entry here. (An ask that no longer fits, like an event
// that's gone, gives no buttons: the banner shows OK.)
// Each button can have "about": a function that lists what it does, one text
// per line, for its tooltip (see bannerChoiceTip in ui-scene.js).
const ASKS = {
  // A choice event (run: 'showChoice'): one button per choice, grey if the
  // village can't afford it. { kind: 'choice', key }
  choice(ask) {
    const e = EVENTS[ask.key];
    if (!e || !Array.isArray(e.choices)) return [];
    return e.choices.map((c) => ({
      label: this.choiceLabel(c),
      can: () => this.canAffordChoice(c),
      about: () => this.describeOutcomes(c.outcomes, ask.key),
      action: () => {
        this.runOutcomes(c.outcomes, ask.key);
        if (c.then) {
          this.showEvent(e.title, c.then, false, null, null, false, false);   // (no second chronicle entry; always pauses: it's the answer to a choice)
        }
      },
    }));
  },
  // Dues (run: 'demandDues', calendar.js): pay what they want, or refuse.
  // { kind: 'dues', key, amounts: { wheat: 4 } }
  dues(ask) {
    const e = EVENTS[ask.key];
    if (!e) return [];
    const key = ask.key;
    // (Never more than the banner asked for, nor than there is now.)
    const owed = () => {
      const now = this.duesAmounts(e.take, this.eventSeverity(key));
      return Object.fromEntries(Object.entries(ask.amounts || {}).map(([item, amount]) => [item, Math.min(amount, now[item] || 0)]));
    };
    return [
      { label: e.pay, about: () => [this.loseText(owed())], action: () => {
        // Worked out again now, from what's in stock when Pay is clicked (two
        // dues on one day: the second takes its share of what the first left),
        // but never more than the banner asked for.
        for (const [item, amount] of Object.entries(owed())) {
          this.addStock(item, -amount);
        }
      } },
      { label: e.refuse, about: () => this.describeOutcomes([
        ...(e.refuseMemory ? [{ memory: e.refuseMemory }] : []),
        ...(e.refuseEffect ? [{ effect: e.refuseEffect, days: e.refuseEffectDays }] : []),
        ...(e.refuseRaid ? [{ raid: e.refuseRaid }] : []),
      ], key), action: () => {
        if (e.refuseMemory) {
          for (const v of this.villagers) {
            this.addMemory(v, e.refuseMemory);
          }
        }
        if (e.refuseEffect) {
          this.addEffect(e.refuseEffect, this.severityDays(key, e.refuseEffectDays));
        }
        if (e.refuseRaid && !this.raidOn() && !this.gameOver) {
          // they come to take it anyway (more of them where it's stronger)
          this.startRaid({ ...e.refuseRaid, size: (e.refuseRaid.size || 1) * this.eventSeverity(key) });
        }
      } },
    ];
  },
  // A stranger asks to join (offerNewcomer, villagers.js). story: the key of
  // its own event (a refugee) or null; stranger: who (see makeStranger).
  // { kind: 'newcomer', story, stranger }
  newcomer(ask) {
    if (!ask.stranger) return [];
    const usual = EVENTS.newcomer;
    const s = (ask.story && EVENTS[ask.story]) || usual;
    return [
      { label: s.welcome || usual.welcome, about: () => ['They join the village: one more to work, and to feed.'], action: () => this.addStranger(ask.stranger, s.food) },
      { label: s.turnAway || usual.turnAway, about: () => ['They go on their way.'], action: () => {} },   // they go on their way
    ];
  },
  // A messenger asks for help (offerQuest, quests.js). amount: goods;
  // stranger: the guest. { kind: 'quest', key, amount, stranger }
  quest(ask) {
    const info = QUESTS[ask.key];
    if (!info) return [];
    return [
      { label: 'Accept', can: () => this.canStartQuest(ask.key), about: () => [
        this.canStartQuest(ask.key) ? 'It starts now, and runs for ' + daysText(info.days) + '.'
          : this.quests.length >= QUEST.max ? 'At most ' + QUEST.max + ' quests at once.' : 'The village can\'t spare ' + info.count + ' grown-ups.',
        'Reward: ' + this.questListText(info.reward), 'If you fail: ' + this.questListText(info.fail)], action: () => this.startQuest(ask) },
      { label: 'Decline', about: () => ['The messenger rides on. It costs you nothing.'], action: () => {} },
    ];
  },
  // An outbreak caused by something in the stockpile (startOutbreak,
  // sickness.js): throw it away or keep it. { kind: 'throwAway', key }
  throwAway(ask) {
    const e = EVENTS[ask.key];
    if (!e || !e.throwAway) return [];
    return [
      { label: e.throwLabel, about: () => [this.loseText({ [e.throwAway]: this.stock[e.throwAway] })], action: () => this.setStock(e.throwAway, 0) },
      { label: e.keepLabel, about: () => ['It stays in the stockpile, and the sickness may come back.'], action: () => {} },
    ];
  },
  // A strike (startStrike, politics.js): give in, break it (grey without the
  // power for it) or wait it out. { kind: 'strike' }
  strike() {
    return [
      { label: 'Give in', about: () => [
        ...this.strikePolicies().map((key) => 'No more ' + POLICIES[key].name + ' (Politics)'),
        ...this.describeOutcomes(STRIKE.giveIn), 'Everyone goes back to work.'], action: () => this.giveInToStrike() },
      { label: 'Break the strike (' + STRIKE.breakPower + ' power)', can: () => this.power >= STRIKE.breakPower,
        about: () => ['Political power ' + withSign(-STRIKE.breakPower), ...this.describeOutcomes(STRIKE.breakOutcomes),
          'Everyone goes back to work, and there is no new strike for ' + daysText(STRIKE.quietDays) + '.'],
        action: () => this.breakStrike() },
      { label: 'Wait it out', about: () => ['The strike lasts up to ' + daysText(STRIKE.days) + '.',
        'Political power ' + withSign(POWER_CAUSES.strike.value) + ' a day until then'], action: () => {} },
    ];
  },
  // A new leader (startSuccession, leader.js): one button per candidate still
  // here, with the leader traits rolled for them. Someone gone by the time of
  // the click: the succession starts over. { kind: 'leader', candidates: [{ id, traits }] }
  leader(ask) {
    return (ask.candidates || []).map((c) => ({ c: c, v: this.villagers.find((v) => v.id === c.id && !v.dead) }))
      .filter((x) => x.v).map(({ c, v }) => ({
        label: this.candidateLabel(v, c.traits),
        about: () => c.traits.map((t) => LEADER_TRAITS[t].name + ': ' + LEADER_TRAITS[t].text + ' ' +
          this.scene.get('UI').politicsDoesText(LEADER_TRAITS[t])),
        action: () => {
          if (!this.crownLeader(c.id, c.traits, 'Chosen by the village', c.leaning)) {
            this.checkLeader();
          }
        },
      }));
  },
  // Another ideology has the support to take over (checkTakeover,
  // ideology.js): embrace it, or resist (grey without the power for it).
  // { kind: 'ideology', key }
  ideology(ask) {
    const e = IDEOLOGIES[ask.key];
    if (!e || ask.key === this.ideology) return [];
    return [
      { label: 'Embrace ' + e.name, about: () => [this.ideologyChangeText(ask.key),
        e.name + ': ' + this.scene.get('UI').politicsDoesText(e)], action: () => this.switchIdeology(ask.key) },
      { label: 'Resist (' + IDEOLOGY.resist.power + ' power)', can: () => this.power >= IDEOLOGY.resist.power,
        about: () => ['Political power ' + withSign(-IDEOLOGY.resist.power),
          'Support for ' + e.name + ' ' + withSign(-IDEOLOGY.resist.drop) + '%'],
        action: () => this.resistIdeology(ask.key) },
    ];
  },
  // A child is born (giveBirth, family.js): the banner shows a name box with
  // the name offered (ask.name, see showBanner in ui-scene.js); the button
  // gives the child the name typed (or the one offered).
  // { kind: 'nameChild', childId, name }
  nameChild(ask) {
    const child = this.villagers.find((v) => v.id === ask.childId && !v.dead);
    if (!child) return [];
    return [{ label: child.sex === 'f' ? 'Name her' : 'Name him', action: (typed) => this.nameChild(child.id, typed) }];
  },
};

Object.assign(ColonyScene.prototype, {

  // The buttons of a question banner (see ASKS): [] if it has none.
  // title: the banner's, so the chronicle notes the answer on its entry
  // (see noteChoice), whatever the question.
  askChoices(ask, title) {
    const choices = ask && ASKS[ask.kind] ? ASKS[ask.kind].call(this, ask) : [];
    return choices.map((c) => ({ ...c, action: (typed) => {
      this.noteChoice(title, c.label);
      c.action(typed);   // (typed: the banner's name box, see ASKS.nameChild)
    } }));
  },

  // A choice event (see EVENTS, run: 'showChoice'): a banner with one button
  // per choice, grey if the village can't afford it ("needs", see
  // ASKS.choice). The picked one's outcomes happen, the chronicle notes the
  // choice, and "then" (if any) follows as a second banner.
  showChoice(key) {
    const e = EVENTS[key];
    this.showEvent(e.title, e.text, false, { kind: 'choice', key: key });
  },

  // Make a list of outcomes happen (see CHOICE_OUTCOMES). key: the event's
  // key, for its severity (none, like the strike's: as written).
  runOutcomes(outcomes, key) {
    for (const outcome of outcomes) {
      const kind = Object.keys(outcome).find((k) => CHOICE_OUTCOMES[k]);
      CHOICE_OUTCOMES[kind].run.call(this, outcome[kind], outcome, key);
    }
  },

  // What a list of outcomes will do, for a button's tooltip: one text each.
  describeOutcomes(outcomes, key) {
    const texts = outcomes.map((outcome) => {
      const kind = Object.keys(outcome).find((k) => CHOICE_OUTCOMES[k]);
      return CHOICE_OUTCOMES[kind].describe.call(this, outcome[kind], outcome, key);
    }).filter((text) => text);
    return texts.length > 0 ? texts : ['Nothing changes'];
  },

  // "You lose 5 wheat, 3 berries", for amounts like { wheat: 5, berries: 3 }.
  loseText(amounts) {
    const list = Object.entries(amounts).filter(([, amount]) => amount > 0).map(([item, amount]) => amount + ' ' + ITEMS[item].unit);
    return list.length > 0 ? 'You lose ' + list.join(', ') : 'Nothing in the stockpile worth taking';
  },

  // What's wrong with a list of outcomes (for checkChoiceEvent): a list of
  // short texts, empty if it's fine.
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

  // Does the stockpile hold what a choice needs ({ wood: 20 }), and the
  // village the political power ({ power: 15 })?
  canAffordChoice(choice) {
    return Object.entries(choice.needs || {}).every(([item, amount]) =>
      (item === 'power' ? this.power : this.stock[item]) >= amount);
  },

  // A choice's button: its label, with what it needs added if the label
  // doesn't say so itself: "Pay them off (15 power, 20 wood)".
  choiceLabel(choice) {
    const price = Object.entries(choice.needs || {})
      .map(([item, amount]) => amount + ' ' + (item === 'power' ? 'power' : ITEMS[item].unit)).join(', ');
    return !price || choice.label.includes(price) ? choice.label : choice.label + ' (' + price + ')';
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
        if (item !== 'power' && !ITEMS[item]) wrong.push('no item ' + item);
      }
      wrong.push(...this.checkOutcomes(c.outcomes).map((w) => (c.label || 'a choice') + ': ' + w));
    }
    return wrong;
  },
});
