// away.js - part of Historia (see DESIGN.md for how the files fit together).
//  Villagers away from home (AWAY and AWAY_GROUPS in data/events.js):
//  conscripts, workers, people who flee or go on a voyage. An event sends
//  them away (the sendAway outcome, see choices.js); when their time is up
//  they come back, die far away, or stay where they went. Kinds with no days
//  (new land, captives) are gone for good. (Methods of the colony scene.)
//
//  this.away (saved): [{ villager, kind, back, fate }]
//    villager: the villager as plain data (see villagerData in save.js),
//              made again by makeVillager when they come back
//    kind:     a key of AWAY.kinds
//    back:     the day number their time away is up
//    fate:     'back' once it's decided they come back (they may wait a day
//              for a way in from the edge); none until then
//    quest:    the quest they were lent out for (see quests.js), if any
//  While away they are off the map: what they know is missing from the
//  village, but they still count toward MAX_VILLAGERS (see headcount), and
//  their partner stays their partner.
//  If nobody is left at home, the village stands empty and waits for them;
//  the game is only over when nobody is away either (see endVillage in health.js).
//  (A shortcut: a pregnancy waits while the mother is away.)

Object.assign(ColonyScene.prototype, {

  // Everyone in the village: at home and away (not guests). For MAX_VILLAGERS.
  headcount() {
    return this.ownVillagers().length + (this.away || []).length;
  },

  // The away entry of the villager with this id, or null.
  awayEntryOf(id) {
    return (this.away || []).find((e) => e.villager.id === id) || null;
  },

  // Is this villager's partner away (not single, just not here)?
  partnerAway(villager) {
    return villager.partnerId != null && !!this.awayEntryOf(villager.partnerId);
  },

  // ----- WHO GOES -----

  // Does this villager belong to a group (see AWAY_GROUPS)?
  inAwayGroup(v, group) {
    const age = this.ageOf(v);
    return !v.dead &&
      (!group.sex || v.sex === group.sex) &&
      (group.minAge === undefined || age >= group.minAge) &&
      (group.maxAge === undefined || age <= group.maxAge) &&
      (!group.healthy || (!this.isSick(v) && !v.bleeding)) &&
      (!group.free || !v.drafted);
  },

  // Pick up to "count" of a group to send away (a family counts as one), at
  // random, never leaving fewer than AWAY.keepHome grown-ups at home.
  // Those whose going would take the least knowledge with them go first, so
  // the last one who knows a tech stays if anyone else can go.
  // Returns the villagers (a family's members all in it).
  pickAway(groupKey, count) {
    const group = AWAY_GROUPS[groupKey];
    if (!group) {
      return [];
    }
    let grownUpsLeft = this.villagers.filter((v) => !v.dead && !this.noWork(v)).length;
    const chosen = [];
    // How many of those still at home know each tech: { masonry: 2 }.
    const knowers = {};
    const countKnowers = (people, by) => people.forEach((v) => v.knows.forEach((key) => { knowers[key] = (knowers[key] || 0) + by; }));
    countKnowers(this.villagers.filter((v) => !v.dead), 1);
    // How many techs nobody at home would know any more if these people went.
    const techsLost = (people) => [...new Set(people.flatMap((v) => v.knows))]
      .filter((key) => knowers[key] <= people.filter((v) => v.knows.includes(key)).length).length;
    const candidates = Phaser.Utils.Array.Shuffle(this.ownVillagers().filter((v) => this.inAwayGroup(v, group)));   // (guests aren't the village's to send)
    for (let picked = 0; picked < count; picked++) {
      let best = null;
      for (const v of candidates) {
        if (chosen.includes(v)) {
          continue;
        }
        const going = group.families ? this.familyOf(v).filter((m) => !chosen.includes(m)) : [v];
        const grownUps = going.filter((m) => !this.isChild(m)).length;
        // The leader stays (see leader.js), and so do the last grown-ups the village can't spare.
        if (going.some((m) => this.isLeader(m)) || grownUpsLeft - grownUps < AWAY.keepHome) {
          continue;
        }
        const lost = techsLost(going);
        if (!best || lost < best.lost) {
          best = { going: going, grownUps: grownUps, lost: lost };
        }
      }
      if (!best) {
        break;   // nobody (else) can go
      }
      chosen.push(...best.going);
      countKnowers(best.going, -1);
      grownUpsLeft -= best.grownUps;
    }
    return chosen;
  },

  // ----- GOING -----

  // Take these villagers off the map for a kind of going away (a key of
  // AWAY.kinds). A kind with days keeps them in this.away; one without is
  // gone for good. Everyone sent together comes back the same day. No
  // banner (see sendAway). Returns the techs the village no longer knows.
  // opts (optional): days: exactly this long instead of the kind's; quest:
  // the id of the quest they went for (see quests.js), kept in their entry.
  takeAway(people, kindKey, opts) {
    const o = opts || {};
    const kind = AWAY.kinds[kindKey];
    const back = kind.days ? this.todayNumber() + (o.days || Phaser.Math.Between(kind.days[0], kind.days[1])) : null;
    const lost = [];
    for (const v of people) {
      if (v.dead) {
        continue;
      }
      if (kind.days) {
        this.away.push({ villager: this.villagerData(v), kind: kindKey, back: back, ...(o.quest ? { quest: o.quest } : {}) });
      } else {
        v.left = true;
        if (!this.isOutsider(v)) this.chronicleStats.left++;
      }
      for (const key of this.removeVillager(v)) {
        if (!lost.includes(key)) lost.push(key);
      }
    }
    this.showEffects();   // who's away, top-left
    return lost;
  },

  // Send these villagers away (see takeAway), with a banner that says who
  // went and what knowledge went with them. Nobody: just a note.
  // opts: see takeAway.
  sendAway(people, kindKey, opts) {
    if (people.length === 0) {
      this.scene.get('UI').showNote('There was nobody the village could spare.');
      return;
    }
    const kind = AWAY.kinds[kindKey];
    const names = this.namesText(people.map((v) => v.name));
    const lost = this.takeAway(people, kindKey, opts);
    const text = fillIn(kind.went, { names: names, has: people.length === 1 ? 'has' : 'have' });
    this.showEvent(kind.title, text + this.awayKnowledgeText(lost, kind), false, null, 'people',
      this.voiced(kind.chronicle, { names: names, was: people.length === 1 ? 'was' : 'were' }));
  },

  // "Aro", "Aro and Bren", "Aro, Bren and Cora".
  namesText(names) {
    return names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  },

  // For a banner: the knowledge that went with those who left. Gone for
  // good: lost (see knowledgeLostText). Away: back when they are.
  awayKnowledgeText(lost, kind) {
    if (lost.length === 0) {
      return '';
    }
    if (!kind.days) {
      return this.knowledgeLostText(lost);
    }
    return '\n\nKnowledge gone with them: ' + lost.map((key) => TECHS[key].name).join(', ') +
      '. Nobody at home knows ' + (lost.length === 1 ? 'it' : 'them') + ' until they come back.';
  },

  // ----- COMING BACK -----

  // Once a day (from nextDay): those whose time away is up come back, or
  // died while away, or stayed where they went (see AWAY.kinds).
  checkAway() {
    const today = this.todayNumber();
    for (const entry of [...this.away]) {
      if (this.gameOver || entry.back > today) {
        continue;
      }
      const kind = AWAY.kinds[entry.kind];
      if (!entry.fate) {
        entry.fate = Math.random() < (kind.dieChance || 0) ? 'died'
          : Math.random() < (kind.stayChance || 0) ? 'stayed' : 'back';
      }
      if (entry.fate === 'died') {
        this.diedAway(entry);
      } else if (entry.fate === 'stayed') {
        this.stayedAway(entry);
      } else {
        this.comeBack(entry);
      }
    }
    // (Whatever else emptied the village: then it's over.)
    if (!this.gameOver && this.headcount() === 0) {
      this.endVillage('Nobody lives in ' + this.villageName + ' any more.');
    }
  },

  // Take an entry off the away list (and the top-left lines).
  endAway(entry) {
    this.away.splice(this.away.indexOf(entry), 1);
    this.showEffects();
  },

  // Their partner (at home or away) is single again.
  freePartnerOf(s) {
    const partner = this.villagers.find((v) => v.id === s.partnerId);
    if (partner) partner.partnerId = null;
    const away = s.partnerId != null ? this.awayEntryOf(s.partnerId) : null;
    if (away) away.villager.partnerId = null;
  },

  // Someone with this id has died or left for good: whoever away was their
  // partner is single again (see killVillager in health.js).
  forgetAwayPartner(id) {
    for (const e of this.away || []) {
      if (e.villager.partnerId === id) e.villager.partnerId = null;
    }
  },

  // They died while away: a banner, and everyone at home mourns them.
  diedAway(entry) {
    const s = entry.villager;
    const kind = AWAY.kinds[entry.kind];
    this.endAway(entry);
    this.chronicleStats.deaths++;   // for the chronicle's summary
    for (const other of this.villagers) {
      if (other.partnerId === s.id) {
        this.addMemory(other, 'lostPartner', s.name);
      } else {
        this.addMemory(other, 'mourning', s.name);
      }
    }
    this.freePartnerOf(s);
    const text = fillIn(kind.died, { name: s.name }) + this.childLostText(s);
    const line = this.lineFor('diedAway', { name: s.name }) + this.childLostLine(s);
    if (this.headcount() === 0) {
      this.endVillage(text, line);   // they were the last
    } else {
      this.showEvent(s.name + ' has died', text + this.emptyVillageText(), false, null, 'people', line, 'deaths');
    }
  },

  // They settled where they went, and won't come back.
  stayedAway(entry) {
    const s = entry.villager;
    const kind = AWAY.kinds[entry.kind];
    this.endAway(entry);
    this.chronicleStats.left++;
    this.freePartnerOf(s);
    const text = fillIn(kind.stayed, { name: s.name });
    const line = this.lineFor('stayedAway', { name: s.name });
    if (this.headcount() === 0) {
      this.endVillage(text, line);   // they were the last
    } else {
      this.showEvent(s.name + ' will not come back', text + this.emptyVillageText(), false, null, 'people', line, 'deaths');
    }
  },

  // They come home: they walk in from the edge of the map (see walkIn). With
  // no way in today, they try again tomorrow. Their old bed may have gone to
  // someone else: they take a free one.
  comeBack(entry) {
    const edge = this.edgeStart();
    if (!edge) {
      return;
    }
    const kind = AWAY.kinds[entry.kind];
    const s = entry.villager;
    this.endAway(entry);
    const brings = Object.keys(kind.brings || {}).filter((key) => Math.random() < kind.brings[key]);
    const tech = brings.includes('tech') ? this.techFromAway(s) : null;
    const scar = brings.includes('scar') && Phaser.Math.Between(AWAY_BRINGS.scar.health[0], AWAY_BRINGS.scar.health[1]);
    // Not what they were doing when they left (that's long gone), and fed.
    const villager = this.walkIn({
      ...s, path: [], job: null, queue: [], hasOrder: false, orderTarget: null,
      buildTarget: null, plantTarget: null, craftTarget: null, buryTarget: null,
      carried: {}, bed: null, held: false, drafted: false, attackTargetId: null,
      food: Math.max(s.food || 0, 60),
      knows: [...(s.knows || []), ...(tech ? [tech] : [])],   // (walkIn tells the player what's new)
      ...(scar ? { health: Math.min(s.health == null ? 100 : s.health, scar), bandaged: true } : {}),
    }, edge, ' comes back to the village', 'cameBack');
    if (entry.quest) {
      this.questWorkerBack(entry.quest);   // (see quests.js)
    }
    // What else they bring (see AWAY_BRINGS), told with the note.
    const told = [];
    if (scar) {
      told.push(AWAY_BRINGS.scar.text);
    }
    if (brings.includes('stories')) {
      this.villagers.filter((v) => v !== villager && !this.isOutsider(v)).forEach((v) => this.addMemory(v, 'awayStories', s.name));
      told.push(AWAY_BRINGS.stories.text);
    }
    if (tech) {
      told.push(fillIn(AWAY_BRINGS.tech.text, { tech: TECHS[tech].name }));
    }
    if (brings.includes('sick') && this.makeSick(villager, AWAY_BRINGS.sick.disease)) {
      told.push(AWAY_BRINGS.sick.text);
    }
    this.scene.get('UI').showNote(fillIn(kind.back, { name: s.name }) + (told.length > 0 ? ' ' + told.join(' ') : ''));
  },

  // A tech someone could have picked up while away: one the village could
  // research now, and that's common in this place by now. A key, or null.
  techFromAway(s) {
    const due = this.commonKnowledge(this.calendar.year)
      .filter((key) => !this.knows(key) && !this.techLock(key) && !(s.knows || []).includes(key));
    return due.length > 0 ? Phaser.Utils.Array.GetRandom(due) : null;
  },

  // Bring everyone away back now (the dev tools): their time is up today.
  // (Their fate is still rolled, so some may die or stay away.)
  devBringBack() {
    if (this.away.length === 0) {
      return 'Nobody is away';
    }
    for (const e of this.away) {
      e.back = Math.min(e.back, this.todayNumber());
    }
    this.checkAway();
    return null;
  },

  // ----- SHOWN TOP-LEFT -----

  // One line per group away (the same kind and the same day back), like
  // { text: 'With the army: Aro, Bren', days: 35 }. See showEffects.
  awayLines() {
    const today = this.todayNumber();
    const groups = [];
    for (const e of this.away || []) {
      if (e.quest && this.quests.some((q) => q.id === e.quest)) {
        continue;   // (their quest's line names them, see questLines)
      }
      let group = groups.find((g) => g.kind === e.kind && g.back === e.back);
      if (!group) {
        group = { kind: e.kind, back: e.back, names: [] };
        groups.push(group);
      }
      group.names.push(e.villager.firstName || e.villager.name);
    }
    return groups.map((g) => ({
      text: AWAY.kinds[g.kind].name + ': ' + g.names.join(', '),
      days: Math.max(0, g.back - today),
    }));
  },
});
