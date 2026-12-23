// quests.js - part of Historia (see DESIGN.md for how the files fit together).
//  Quests (QUESTS in data/quests.js): a messenger asks for help (the event
//  EVENTS.messenger, a banner with Accept and Decline), the quest runs for
//  some days (a line top-left, a card in quest-window.js), and ends well or
//  badly (outcomes, see choices.js). Also guests: strangers who stay for a
//  quest. (Methods of the colony scene.)
//
//  this.quests (saved): [{ id, key, title, until, ... }]
//    key:      a key of QUESTS; until: the day number its time is up
//    amount:   goods: how many are asked for; warned: the alert was shown
//    guestId, name: guest: who they are
//    names, cameBack: workers: who went, and how many are home again
//  A guest is a villager with "guest" (the quest's id): they eat, sleep and
//  are cared for, but don't work, fight, take orders or count as one of the
//  village (see noWork and ownVillagers). guestLeaving: their time is up,
//  they walk off the map. Villagers lent out are away (AWAY.kinds.lent, see
//  away.js), their entry has "quest" (the quest's id).

Object.assign(ColonyScene.prototype, {

  // From create(): the quests of a save (older saves: none; a quest that's
  // no longer in QUESTS is dropped, and its guest goes home).
  makeQuests(save) {
    this.quests = save && Array.isArray(save.quests)
      ? save.quests.filter((q) => q && QUESTS[q.key]).map((q) => JSON.parse(JSON.stringify(q))) : [];
    this.nextQuestId = save && typeof save.nextQuestId === 'number' ? save.nextQuestId : 1;
    this.questProblems = this.checkQuestTable();
  },

  // Check the QUESTS table once, like checkEventTable: a broken quest is
  // listed in the console and never asked. Returns { key: 'what is wrong' }.
  checkQuestTable() {
    const problems = {};
    for (const [key, info] of Object.entries(QUESTS)) {
      const wrong = [];
      if (!['goods', 'guest', 'workers'].includes(info.kind)) wrong.push('no kind ' + info.kind);
      if (info.kind === 'goods' && !QUEST_GOODS[info.want]) wrong.push('no goods ' + info.want);
      if (info.kind === 'guest' && info.guest.sick && !DISEASES[info.guest.sick]) wrong.push('no disease ' + info.guest.sick);
      for (const place of [...Object.keys(info.places), ...Object.keys(info.except || {})]) {
        if (!PLACES[place]) wrong.push('no place ' + place);
      }
      for (const era of [...(info.eras || []), ...Object.values(info.except || {}).flat()]) {
        if (!ERAS[era]) wrong.push('no era ' + era);
      }
      for (const list of [info.reward, info.fail]) {
        wrong.push(...this.checkOutcomes(list.filter((o) => o.staple === undefined)));   // (staple: see questOutcomes)
      }
      if (wrong.length > 0) {
        problems[key] = wrong.join(', ');
        console.error('QUESTS.' + key + ' is broken: ' + problems[key]);
      }
    }
    return problems;
  },

  // ----- GUESTS -----

  isGuest(v) {
    return !!v.guest;
  },

  // Children, guests and prisoners: they don't work, fight or lead.
  // (isOutsider: a guest or a prisoner, see prisoners.js.)
  noWork(v) {
    return this.isChild(v) || this.isOutsider(v);
  },

  // The villagers at home who belong to the village (not the guests or prisoners).
  ownVillagers() {
    return this.villagers.filter((v) => !this.isOutsider(v));
  },

  // A guest whose time is up walks to the edge of the map, and is gone (from
  // nextAction). Returns false if there's no way out now: they wait inside.
  guestLeaves(villager) {
    const edge = this.edgeTiles();
    if (edge.some((t) => t.x === villager.tileX && t.y === villager.tileY)) {
      this.scene.get('UI').showNote(villager.name + ' has gone on their way');
      this.removeVillager(villager);
      return true;
    }
    const path = this.shortestPath(villager, edge);
    if (!path || path.length === 0) {
      return false;
    }
    villager.path = path;
    villager.task = 'Going home';
    villager.marker.setVisible(false);
    this.takeStep(villager);
    return true;
  },

  // Send a guest home now (their quest is over).
  sendGuestHome(villager) {
    villager.guestLeaving = true;
    if (!villager.carriedBy) {
      this.dropEverything(villager);
      this.interrupt(villager);
    }
  },

  // ----- WHAT A QUEST SAYS AND DOES -----

  // A text of a quest in this era's words, filled in (see QUESTS).
  questText(text, values) {
    return this.voiced(text, values);
  },

  // The outcomes of a quest's list (reward or fail) that fit here and now
  // (see QUESTS). { staple: n }: n of this place's main crop.
  questOutcomes(list) {
    return list.filter((o) => placeSeverity(o, this.placeKey) > 0 && inEraRange(o.eras, this.placeKey, this.calendar.year) &&
      !(o.learnTech && (this.knows(o.learnTech) || this.techLock(o.learnTech)))).map((o) => {
      if (o.staple === undefined) return o;
      const crop = this.cropsHere().sort((a, b) => (CROPS[b].startSeed || 0) - (CROPS[a].startSeed || 0))[0];
      return { addItems: { [CROPS[crop].item]: o.staple } };
    });
  },

  // What the texts can fill in, for a quest going on or an "ask".
  questValues(q) {
    const info = QUESTS[q.key];
    return { days: info.days, count: info.count, amount: q.amount, name: q.name || (q.stranger && q.stranger.name),
      goods: info.want ? QUEST_GOODS[info.want].name : '', names: this.namesText(q.names || []) };
  },

  // ----- A MESSENGER -----

  // The quests a messenger could bring today (keys of QUESTS).
  questsHere() {
    const era = eraOfYear(this.placeKey, this.calendar.year);
    return Object.keys(QUESTS).filter((key) => {
      const info = QUESTS[key];
      return !this.questProblems[key] && placeSeverity(info, this.placeKey) > 0 &&
        inEraRange(info.eras, this.placeKey, this.calendar.year) &&
        !((info.except || {})[this.placeKey] || []).includes(era) &&
        (!info.seasons || info.seasons.includes(info.farmSeasons ? this.farmSeason() : SEASONS[this.calendar.season])) &&
        !this.quests.some((q) => q.key === key) && this.canStartQuest(key);
    });
  },

  // Could this quest start now? (Room for one more, and enough to lend.)
  canStartQuest(key) {
    const info = QUESTS[key];
    return this.quests.length < QUEST.max &&
      (info.kind !== 'workers' || this.pickAway('workers', info.count).length === info.count);
  },

  // The event (EVENTS.messenger): a banner with a quest that fits. Not while
  // the village is closed. Returns false if nobody came. questKey: a quest to
  // ask whatever the place or year (the dev tools).
  offerQuest(eventKey, questKey) {
    const key = questKey || (this.villageFactor('newcomers') === 0 ? null : Phaser.Utils.Array.GetRandom(this.questsHere()));
    const info = QUESTS[key];
    if (!info) {
      return false;
    }
    const ask = { kind: 'quest', key: key };
    if (info.kind === 'goods') {
      const wanted = Phaser.Math.Clamp(this.headcount() * info.perPerson, info.min, info.max);
      ask.amount = Math.round(wanted / QUEST.round) * QUEST.round;
    } else if (info.kind === 'guest') {
      ask.stranger = this.makeStranger(info.guest.sex);
    }
    const values = this.questValues(ask);
    this.showEvent(this.questText(info.title, values), this.questText(info.text, values) +
      '\n\nReward: ' + this.questListText(info.reward) + '\nIf you fail: ' + this.questListText(info.fail),
    false, ask, null, this.questText(info.chronicle.asked, values));
    return true;
  },

  // A list of outcomes in one line, for a banner.
  questListText(list) {
    return this.describeOutcomes(this.questOutcomes(list)).map((t) => t.replace(/\.$/, '')).join('; ') + '.';
  },

  // Accepted (ASKS.quest): it starts now.
  startQuest(ask) {
    const info = QUESTS[ask.key];
    const ui = this.scene.get('UI');
    const quest = { id: this.nextQuestId++, key: ask.key, title: this.questText(info.title),
      until: this.todayNumber() + info.days };
    if (info.kind === 'goods') {
      quest.amount = ask.amount;
      this.quests.push(quest);
    } else if (info.kind === 'guest') {
      const guest = this.welcomeGuest(quest, info.guest, ask.stranger);
      if (!guest) {
        ui.showNote('There is no way into the village for them');
        return;
      }
    } else {
      const people = this.pickAway('workers', info.count);
      if (people.length === 0) {
        ui.showNote('There was nobody the village could spare');
        return;
      }
      quest.names = people.map((v) => v.name);
      quest.cameBack = 0;
      this.quests.push(quest);
      this.sendAway(people, 'lent', { days: info.days, quest: quest.id });
    }
    this.showEffects();   // its line, top-left
    this.hint('quest');
  },

  // The guest walks in from the edge of the map, hurt or sick. Returns them,
  // or null if there's no way in.
  welcomeGuest(quest, how, stranger) {
    const edge = stranger ? this.edgeStart() : null;
    if (!edge) {
      return null;
    }
    quest.guestId = this.nextVillagerId++;
    quest.name = stranger.name;
    this.quests.push(quest);
    const guest = this.walkIn({
      id: quest.guestId, firstName: stranger.firstName, surname: stranger.surname, color: stranger.color,
      sex: stranger.sex, born: this.birthDateForAge(stranger.age),
      food: 60, health: how.health, bleeding: !!how.bleeding, knows: [], guest: quest.id,
    }, edge, ' is taken in as a guest', 'guestIn');
    if (how.sick) {
      this.makeSick(guest, how.sick);
      guest.path = this.shortestPath(guest, this.stockpileTiles()) || [];   // (falling sick stopped them at the edge: walk on in)
    }
    return guest;
  },

  // ----- GOODS -----

  // How many of what a "goods" quest asks for could be sent now: seed the
  // fields still need doesn't count (see seedNeeds in farming.js).
  questStock(quest) {
    const needs = this.seedNeeds();
    const have = {};
    for (const item of QUEST_GOODS[QUESTS[quest.key].want].items) {
      have[item] = Math.max(0, Math.floor(this.stock[item] - (needs[item] || 0)));
    }
    return have;
  },
  questHas(quest) {
    return Object.values(this.questStock(quest)).reduce((sum, n) => sum + n, 0);
  },

  // The card's Send button: the goods leave the stockpile (what there is the
  // most of first), and the quest is done.
  sendQuestGoods(id) {
    const quest = this.quests.find((q) => q.id === id);
    if (!quest || this.gameOver || this.questHas(quest) < quest.amount) {
      return;
    }
    let left = quest.amount;
    for (const [item, have] of Object.entries(this.questStock(quest)).sort((a, b) => b[1] - a[1])) {
      const n = Math.min(have, left);
      if (n > 0) {
        this.addStock(item, -n);
        left -= n;
      }
    }
    this.endQuest(quest, true);
  },

  // ----- HOW IT ENDS -----

  // Once a day (from nextDay, after checkAway), and when a guest is gone:
  // which quests are over?
  checkQuests() {
    const today = this.todayNumber();
    for (const quest of [...this.quests]) {
      if (this.gameOver) {
        return;
      }
      const kind = QUESTS[quest.key].kind;
      const timeUp = today >= quest.until;
      if (kind === 'goods') {
        if (timeUp) {
          this.endQuest(quest, false);
        } else if (quest.until - today <= QUEST.warnDays && !quest.warned) {
          quest.warned = true;
          this.alert(quest.title + ': ' + daysText(quest.until - today) + ' left', null, ALERTS.warning);
        }
      } else if (kind === 'guest') {
        const guest = this.villagers.find((v) => v.id === quest.guestId);
        if (!guest) {
          this.endQuest(quest, false);   // died, or carried off
        } else if (timeUp && !guest.carriedBy) {
          this.endQuest(quest, true);
        }
      } else if (!this.away.some((e) => e.quest === quest.id)) {
        this.endQuest(quest, quest.cameBack > 0);   // all home, or dead
      }
    }
    // (A guest whose quest is gone, like one from a newer game: home.)
    for (const v of this.villagers.filter((g) => this.isGuest(g) && !g.guestLeaving && !this.quests.some((q) => q.id === g.guest))) {
      this.sendGuestHome(v);
    }
  },

  // A guest died or was carried off (from removeVillager): their quest fails,
  // once the game runs again (after the banner that says what happened).
  guestGone() {
    this.time.delayedCall(1, () => this.checkQuests());
  },

  // Someone lent out is home again (from comeBack, away.js).
  questWorkerBack(questId) {
    const quest = this.quests.find((q) => q.id === questId);
    if (quest) {
      quest.cameBack++;
    }
  },

  // The card's Give up button: the same as failing.
  giveUpQuest(id) {
    const quest = this.quests.find((q) => q.id === id);
    if (quest && !this.gameOver) {
      this.endQuest(quest, false);
    }
  },

  // The quest is over: a banner, what comes of it, and a guest goes home.
  endQuest(quest, done) {
    const info = QUESTS[quest.key];
    this.quests = this.quests.filter((q) => q !== quest);
    const guest = this.villagers.find((v) => this.isGuest(v) && v.guest === quest.id);
    const gaveUpGuest = !done && guest;   // (they're fine, but have to go)
    const outcomes = this.questOutcomes(done ? info.reward : info.fail);
    const values = this.questValues(quest);
    const text = gaveUpGuest ? quest.name + ' has to leave before the time is up, and won\'t forget it.'
      : this.questText(done ? info.done : info.failed, values);
    const line = gaveUpGuest ? this.lineFor('guestOut', values)
      : this.questText(done ? info.chronicle.done : info.chronicle.failed, values);
    this.showEvent(quest.title + (done ? ': done' : ': failed'),
      text + '\n\n' + this.describeOutcomes(outcomes).join('\n'), false, null, null, line);
    this.runOutcomes(outcomes);
    if (guest) {
      this.sendGuestHome(guest);
    }
    this.showEffects();
  },

  // ----- SHOWN ON SCREEN -----

  // One line per quest top-left (see showEffects): { text, days }.
  questLines() {
    const today = this.todayNumber();
    return this.quests.map((q) => ({
      text: 'Quest: ' + q.title + (q.names ? ', ' + this.namesText(q.names) : ''),
      days: Math.max(0, q.until - today),
    }));
  },

  // What the card shows, one per quest, as plain data (see quest-window.js).
  // send: null (nothing to send), or can it be sent now?
  questCards() {
    const today = this.todayNumber();
    return this.quests.map((q) => {
      const info = QUESTS[q.key];
      const days = Math.max(0, q.until - today);
      let progress;
      let send = null;
      if (info.kind === 'goods') {
        const have = this.questHas(q);
        send = have >= q.amount;
        progress = 'In stock: ' + have + ' of ' + q.amount + ' ' + QUEST_GOODS[info.want].name +
          (info.want === 'grain' || info.want === 'food' ? ' (seed for the fields doesn\'t count)' : '');
      } else if (info.kind === 'guest') {
        const guest = this.villagers.find((v) => v.id === q.guestId);
        progress = guest ? q.name + ': health ' + Math.floor(guest.health) + '%' + (guest.bleeding ? ', bleeding' : '') +
          (this.isSick(guest) ? ', sick' : '') : q.name + ' is gone';
      } else {
        progress = 'Away: ' + this.away.filter((e) => e.quest === q.id).map((e) => e.villager.name).join(', ');
      }
      return { id: q.id, title: q.title, days: days, task: this.questText(info.task, this.questValues(q)), progress: progress,
        reward: this.questListText(info.reward), fail: this.questListText(info.fail),
        send: send, giveUp: info.kind !== 'workers' };
    });
  },

  // ----- DEV TOOLS (the Events tab in dev-panel.js) -----

  // A messenger with this quest, now, whatever the place or year.
  devOfferQuest(key) {
    if (this.questProblems[key]) return 'Broken: ' + this.questProblems[key];
    if (this.quests.some((q) => q.key === key)) return 'That quest is going on already';
    this.offerQuest(null, key);
    return null;
  },
  // The time of every quest is up now.
  devEndQuests() {
    if (this.quests.length === 0) return 'No quests are going on';
    const today = this.todayNumber();
    for (const q of this.quests) q.until = today;
    for (const e of this.away.filter((a) => a.quest)) e.back = today;
    this.checkAway();
    this.checkQuests();
    this.showEffects();
    return null;
  },
  // The stockpile gets what the "goods" quests ask for.
  devFillQuests() {
    const goods = this.quests.filter((q) => QUESTS[q.key].kind === 'goods');
    if (goods.length === 0) return 'No quest asks for goods';
    for (const q of goods) {
      const crop = this.cropsHere().map((c) => CROPS[c].item);
      const items = QUEST_GOODS[QUESTS[q.key].want].items;
      this.addStock(items.find((i) => crop.includes(i)) || items[0], Math.max(0, q.amount - this.questHas(q)));
    }
    return null;
  },
});
