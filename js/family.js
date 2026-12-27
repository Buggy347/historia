// family.js - part of Historia (see DESIGN.md for how the files fit together).
//  Ages and families: birth dates, how old someone is, dying of old age
//  (AGE in settings.js), couples, children being born and growing up
//  (FAMILY). Methods of the colony scene.

// ----- DATES AS DAY NUMBERS -----
// A date { year, season, day } as one number of days, so two dates can be
// subtracted. There was no year 0 (1 BC was followed by 1 AD), so years are
// counted from 1 AD = 0, 1 BC = -1.
function dateNumber(date) {
  const yearIndex = date.year > 0 ? date.year - 1 : date.year;
  return yearIndex * DAYS_PER_YEAR + date.season * DAYS_PER_SEASON + (date.day - 1);
}

// And back: a day number to { year, season, day }.
function dateFromNumber(number) {
  const yearIndex = Math.floor(number / DAYS_PER_YEAR);
  const rest = number - yearIndex * DAYS_PER_YEAR;
  return {
    year: yearIndex >= 0 ? yearIndex + 1 : yearIndex,
    season: Math.floor(rest / DAYS_PER_SEASON),
    day: (rest % DAYS_PER_SEASON) + 1,
  };
}

Object.assign(ColonyScene.prototype, {

  // ----- AGE -----

  // Today as a day number (see dateNumber).
  todayNumber() {
    return dateNumber(this.calendar);
  },

  // A birth date "days" days before today.
  bornDaysAgo(days) {
    return dateFromNumber(this.todayNumber() - days);
  },

  // A birth date for someone "age" years old today: a random day within
  // that year of their life, so not everyone has a birthday together.
  birthDateForAge(age) {
    return this.bornDaysAgo(age * DAYS_PER_YEAR + Phaser.Math.Between(0, DAYS_PER_YEAR - 1));
  },

  // How old they are, in whole years.
  ageOf(villager) {
    return Math.max(0, Math.floor((this.todayNumber() - dateNumber(villager.born)) / DAYS_PER_YEAR));
  },

  // Not grown up yet (see AGE.adult): no job and no fighting, only chores
  // from CHORES.fromAge (see doesChores in work.js).
  isChild(villager) {
    return this.ageOf(villager) < AGE.adult;
  },

  // Too young for a bed of their own (see FAMILY.cradleAge).
  isLittleChild(villager) {
    return this.ageOf(villager) < FAMILY.cradleAge;
  },

  // How big their body is drawn: small as a baby, full size when grown up.
  bodyScale(villager) {
    const grown = Math.min(1, this.ageOf(villager) / AGE.adult);
    return FAMILY.smallestBody + (1 - FAMILY.smallestBody) * grown;
  },

  // The bed they sleep in: their own, or (a little child) a parent's.
  sleepBedOf(villager) {
    if (villager.bed || !this.isLittleChild(villager)) {
      return villager.bed;
    }
    for (const id of villager.parentIds) {
      const parent = this.villagers.find((v) => v.id === id);
      if (parent && parent.bed) {
        return parent.bed;
      }
    }
    return null;
  },

  // 'f' or 'm' for a villager from a save that has none: from the name
  // lists if the name is there, otherwise at random.
  guessSex(name) {
    const starting = VILLAGERS.find((v) => v.name === name);
    if (starting) return starting.sex;
    for (const place of Object.keys(PLACES)) {
      for (const key of Object.keys(ERAS)) {
        const names = eraData(place, key).names;
        if (names.female.includes(name)) return 'f';
        if (names.male.includes(name)) return 'm';
      }
    }
    return Math.random() < 0.5 ? 'f' : 'm';
  },

  // A name for a new woman ('f') or man ('m') from the names of this year's
  // era in this place (see PLACES) that no living villager (at home or away) has yet. If all are taken: a name
  // with a number, like "Jehan 2".
  freeName(sex) {
    const used = [...this.villagers, ...(this.away || []).map((e) => e.villager)].map((v) => v.firstName);
    const names = this.eraNow().names[sex === 'f' ? 'female' : 'male'];
    const free = names.find((n) => !used.includes(n));
    if (free) {
      return free;
    }
    const base = Phaser.Utils.Array.GetRandom(names);
    let number = 2;
    while (used.includes(base + ' ' + number)) {
      number += 1;
    }
    return base + ' ' + number;
  },

  // A random surname from this year's era in this place ('' if it has none).
  randomSurname() {
    const list = this.eraNow().surnames || [];
    return list.length > 0 ? Phaser.Utils.Array.GetRandom(list) : '';
  },

  // ----- GROWING UP AND OLD AGE -----
  // Once a day (see nextDay): children grow (their body, and at AGE.adult a
  // banner); everyone past AGE.oldAt may die of old age. The chance grows
  // with every year (see AGE). Death goes through hurt(), like any other
  // death: the news, mourning, the free bed.
  checkAges() {
    for (const villager of [...this.villagers]) {
      const age = this.ageOf(villager);
      villager.circle.setScale(this.bodyScale(villager));
      const child = this.isChild(villager);
      if (villager.wasChild && !child) {
        this.showEvent(villager.name + ' has grown up',
          villager.name + ' is ' + age + ' now, and from today works like everyone else. Their calling: ' +
          TRADES[villager.calling].name + ' (see Villagers > Work).', false, null, 'people',
          this.lineFor('grownUp', { name: villager.name }));
      }
      villager.wasChild = child;
      if (age < AGE.oldAt) {
        continue;
      }
      const perYear = AGE.oldDeathPerYear + (age - AGE.oldAt) * AGE.oldDeathRise;
      if (Math.random() < perYear / DAYS_PER_YEAR) {
        this.hurt(villager, villager.health, 'old age');
      }
    }
    this.refreshHomes();   // a child old enough for their own bed takes a free one
  },

  // ----- COUPLES -----
  // villager.partnerId: the id of their partner, or null (saved). The partner
  // may have died or left: partnerOf then gives null, so they count as single.
  // A partner who is away (see away.js) is still their partner: partnerOf
  // gives null, but they can't pair with someone else (see canPair).

  // Their partner (a living villager), or null.
  partnerOf(villager) {
    if (villager.partnerId == null) {
      return null;
    }
    return this.villagers.find((v) => v.id === villager.partnerId) || null;
  },

  // Are they brother and sister (half too), or parent and child?
  areCloseKin(a, b) {
    return a.parentIds.includes(b.id) || b.parentIds.includes(a.id) || a.parentIds.some((id) => b.parentIds.includes(id));
  },

  // Could these two become a couple? Both single and old enough, a woman
  // and a man, not close family, not too far apart in age, and neither
  // unhappy (see FAMILY).
  canPair(a, b) {
    const ageA = this.ageOf(a);
    const ageB = this.ageOf(b);
    return a.sex !== b.sex && !this.isOutsider(a) && !this.isOutsider(b) && !this.partnerOf(a) && !this.partnerOf(b) &&
      !this.partnerAway(a) && !this.partnerAway(b) && !this.areCloseKin(a, b) &&
      ageA >= FAMILY.coupleMinAge && ageB >= FAMILY.coupleMinAge &&
      Math.abs(ageA - ageB) <= FAMILY.coupleMaxGap &&
      this.moodLevel(a) !== 'unhappy' && this.moodLevel(b) !== 'unhappy';
  },

  // Once a day (see nextDay): with a small chance (FAMILY), two villagers
  // who could pair up become a couple.
  checkCouples() {
    const pairs = [];
    for (const a of this.villagers) {
      for (const b of this.villagers) {
        if (a.sex === 'f' && this.canPair(a, b)) {
          pairs.push([a, b]);
        }
      }
    }
    if (pairs.length > 0 && Math.random() < FAMILY.coupleChancePerDay) {
      const [a, b] = Phaser.Utils.Array.GetRandom(pairs);
      this.makeCouple(a, b);
    }
  },

  // These two are now a couple: they're glad (a memory), they move in
  // together if there's a free bed in one of their rooms, and a banner tells
  // the player.
  makeCouple(a, b) {
    a.partnerId = b.id;
    b.partnerId = a.id;
    this.addMemory(a, 'newCouple', b.name);
    this.addMemory(b, 'newCouple', a.name);
    const together = this.moveInTogether(a, b);
    const home = together
      ? 'They now share a home.'
      : 'They have no home together yet: put two beds in one room, then right-click a bed to give it.';
    this.showEvent(a.name + ' and ' + b.name + ' are a couple',
      a.name + ' and ' + b.name + ' have fallen in love.\n\n' + home, false, null, 'people',
      this.lineFor('couple', { a: a.name, b: b.name }));
  },

  // Put a couple's beds in one room: one of them takes a free bed in the
  // other's home. Returns true if they live together (now or already).
  moveInTogether(a, b) {
    const homeA = this.homeOf(a);
    const homeB = this.homeOf(b);
    if (homeA && homeA === homeB) {
      return true;
    }
    for (const [mover, home] of [[a, homeB], [b, homeA]]) {
      const bed = home ? this.freeBedsIn(home)[0] : null;
      if (bed) {
        this.assignBed(mover, bed.x, bed.y);
        return true;
      }
    }
    return false;
  },

  // The beds in this room that nobody owns: [{ x, y }, ...].
  freeBedsIn(room) {
    const beds = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.roomOf(x, y) === room && this.isBedAt(x, y) && !this.bedOwner(x, y)) {
          beds.push({ x: x, y: y });
        }
      }
    }
    return beds;
  },

  // ----- CHILDREN -----
  // villager.pregnant: { fatherId, father, daysLeft } while expecting, or null
  // (father: what the child takes from him, in case he's gone by then).
  // villager.parentIds / parentNames: who their parents are (the names too,
  // so they're still known after the parents have died). All saved.

  // Once a day (see nextDay): expecting mothers get a day closer (and give
  // birth on the last day); couples may start expecting a child.
  checkBirths() {
    for (const mother of [...this.villagers]) {
      if (mother.pregnant) {
        mother.pregnant.daysLeft -= 1;
        if (mother.pregnant.daysLeft <= 0) {
          this.giveBirth(mother);
        }
      }
    }
    for (const mother of this.villagers) {
      if (this.canExpect(mother) && Math.random() < FAMILY.pregnancyChancePerDay) {
        this.startPregnancy(mother);
      }
    }
  },

  // Room for one more in the village? Children on the way, and villagers
  // away (see away.js), count too.
  villageHasRoom() {
    const expected = this.villagers.filter((v) => v.pregnant).length;
    return this.headcount() + expected < MAX_VILLAGERS;
  },

  // Could she start expecting a child? A woman of the right age (FAMILY),
  // living with her partner, with room in the village and food to spare
  // (the same rule as newcomers: NEWCOMER_FOOD_PER_VILLAGER each).
  canExpect(v) {
    const age = this.ageOf(v);
    const enoughFood = this.spareFood() >= NEWCOMER_FOOD_PER_VILLAGER * this.villagers.length;
    return v.sex === 'f' && !v.pregnant && age >= FAMILY.motherMinAge && age <= FAMILY.motherMaxAge &&
      this.moodWithPartner(v) && this.villageHasRoom() && enoughFood;
  },

  // For the banner and the chronicle when someone dies (v: a villager, or an
  // away villager's plain data): the child she was expecting is lost with
  // her. '' if she wasn't expecting.
  childLostText(v) {
    return v.pregnant ? '\n\nShe was expecting a child. The child is lost with her.' : '';
  },
  childLostLine(v) {
    return v.pregnant ? ' ' + this.lineFor('childLost') : '';
  },

  // She's expecting: a short note (no banner, the game carries on).
  startPregnancy(mother) {
    const f = this.partnerOf(mother);
    mother.pregnant = { fatherId: mother.partnerId, daysLeft: FAMILY.pregnancyDays,
      father: f ? { id: f.id, name: f.name, surname: f.surname, color: f.color, traits: [...f.traits], calling: f.calling } : null };
    this.scene.get('UI').showNote(mother.name + ' is expecting a child (in ' + FAMILY.pregnancyDays + ' days)');
  },

  // The child is born: a new villager (made like any other, see
  // makeVillager) on the mother's tile, 0 years old, a mix of the parents'
  // colors. The parents are glad (a memory), and a banner tells the player.
  giveBirth(mother) {
    // The father: at home, or away or dead (then only his data, see "pregnant" above).
    const expecting = mother.pregnant;
    const atHome = this.villagers.find((v) => v.id === expecting.fatherId) || null;
    const away = this.awayEntryOf(expecting.fatherId);
    const father = atHome || (away && away.villager) || expecting.father || null;
    mother.pregnant = null;
    const parents = father ? [mother, father] : [mother];
    const sex = Math.random() < 0.5 ? 'f' : 'm';
    // The child takes the father's surname (the mother's with no father).
    const child = this.makeVillager({
      id: this.nextVillagerId++, firstName: this.freeName(sex),
      surname: (father || mother).surname, color: this.childColor(mother, father),
      tileX: mother.tileX, tileY: mother.tileY, food: 100, health: 100,
      sex: sex, born: dateFromNumber(this.todayNumber()),
      parentIds: parents.map((p) => p.id), parentNames: parents.map((p) => p.name),
      traits: this.rollTraits(parents),   // may take after a parent (see TRAITS)
      calling: this.rollCalling(parents),   // the same (also their main job when they grow up, see work.js)
    });
    const name = child.name;
    this.villagers.push(child);
    this.chronicleStats.births++;   // (the banner below adds the entry, see chronicle.js)
    this.scene.get('UI').rebuildVillagerPanel();
    for (const parent of atHome ? [mother, atHome] : [mother]) {
      this.addMemory(parent, 'newChild', name);
    }
    this.nextAction(child);   // start their own loop, like a newcomer
    const who = parents.map((p) => p.name).join(' and ');
    this.showEvent('A child is born',
      (atHome ? who + ' have' : mother.name + ' has') + ' a ' + (sex === 'f' ? 'daughter' : 'son') + ', ' + name + '.' +
      (father && !atHome ? ' The father, ' + father.name + ', is not here to see it.' : '') + '\n\n' +
      'Children don\'t fight. They sleep in their parents\' bed until ' + FAMILY.cradleAge +
      ', help with light chores from ' + CHORES.fromAge + ', and grow up at ' + AGE.adult + '.\n\nGive the child a name, or keep the one offered.', false,
      { kind: 'nameChild', childId: child.id, name: child.firstName }, 'people',
      this.lineFor('born', { child: name, parents: who, son: sex === 'f' ? 'daughter' : 'son' }));
  },

  // The player names a newborn (the birth banner's name box, ASKS.nameChild
  // in choices.js): the child's first name becomes "typed" (nothing typed, or
  // the same: it stays). The parents' memory of the birth and the birth's
  // chronicle entry take the new name too.
  nameChild(id, typed) {
    const child = this.villagers.find((v) => v.id === id);
    const firstName = String(typed || '').trim().slice(0, FAMILY.nameLength);
    if (!child || !firstName || firstName === child.firstName) {
      return;
    }
    const oldName = child.name;
    child.firstName = firstName;
    child.name = fullName(firstName, child.surname, this.placeKey);
    for (const v of this.villagers) {
      for (const m of v.memories || []) {
        if (m.key === 'newChild' && m.about === oldName) m.about = child.name;
      }
    }
    const entry = [...this.chronicle].reverse().find((e) => e.title === 'A child is born' && e.text.includes(oldName));
    if (entry) {
      entry.text = entry.text.split(oldName).join(child.name);
      entry.line = entry.line.split(oldName).join(child.name);
      this.registry.set('chronicleCount', this.chronicle.length);   // the panel refreshes
    }
    this.scene.get('UI').rebuildVillagerPanel();
  },

  // A child's color: halfway between the parents' (a little to one side or
  // the other, so brothers and sisters differ). With no father: the
  // mother's, a bit lighter.
  childColor(mother, father) {
    const C = Phaser.Display.Color;
    const other = father ? father.color : 0xffffff;
    const mix = C.Interpolate.ColorWithColor(C.ValueToColor(mother.color), C.ValueToColor(other),
      100, father ? Phaser.Math.Between(35, 65) : 30);
    return C.GetColor(Math.round(mix.r), Math.round(mix.g), Math.round(mix.b));
  },

});
