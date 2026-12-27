// herding.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Herder's work (the job group 'herd'): leading strays home, butchering
//  the animals above the number to keep, and collecting milk, eggs and wool.
//  The animals themselves are in livestock.js. (Methods of the colony scene.)
//
//  Someone at it has villager.herdTarget: { id: the animal, type: the job to do
//  there } (saved), with type 'leadHome', 'slaughter' or 'collect' (keys of
//  JOBS). continueHerd walks to the animal and starts that job (nextAction, 4f).

// The kinds of herding work, the most pressing first.
const HERD_WORK = ['leadHome', 'slaughter', 'collect'];

Object.assign(ColonyScene.prototype, {

  // Does this animal still need that work?
  needsHerding(animal, type) {
    if (!animal || animal.dead || !animal.tame) {
      return false;
    }
    if (type === 'leadHome') {
      return animal.strayDay !== null && !animal.homing;
    }
    if (type === 'slaughter') {
      return this.surplusAnimals().includes(animal);
    }
    return animal.ready >= 1 && animal.strayDay === null;
  },

  // All the herding work nobody else (than "villager") is on: [{ animal, type }].
  herdWork(villager) {
    const taken = new Set(this.villagers.filter((v) => v !== villager && !v.dead && !v.sickbed && v.herdTarget).map((v) => v.herdTarget.id));
    const surplus = this.surplusAnimals();
    const list = [];
    for (const animal of this.livestock()) {
      if (taken.has(animal.id)) {
        continue;
      }
      if (this.needsHerding(animal, 'leadHome')) list.push({ animal: animal, type: 'leadHome' });
      else if (surplus.includes(animal)) list.push({ animal: animal, type: 'slaughter' });
      else if (this.needsHerding(animal, 'collect')) list.push({ animal: animal, type: 'collect' });
    }
    return list;
  },

  // Is there any? (For the Herder, see TRADES.)
  wantedHerd() {
    return this.herdWork(null).length > 0;
  },

  // The WORK finder: the most pressing kind of work, and of that the closest
  // animal. within (optional): only this many tiles away (see keepGathering).
  // Returns true if this villager took it on.
  findHerdWork(villager, within) {
    const distance = (a) => Math.abs(a.tileX - villager.tileX) + Math.abs(a.tileY - villager.tileY);
    const list = this.herdWork(villager).filter((w) => (within === undefined || distance(w.animal) <= within) &&
      this.canReach(villager.tileX, villager.tileY, this.huntSpots(w.animal)));
    if (list.length === 0) {
      return false;
    }
    const best = this.bestOf(list, (w) => -HERD_WORK.indexOf(w.type) * 1000 - distance(w.animal));
    this.startHerding(villager, best.animal, best.type);
    this.continueHerd(villager);
    return true;
  },

  startHerding(villager, animal, type) {
    villager.herdTarget = { id: animal.id, type: type };
    villager.herdTries = 0;   // (not saved)
  },

  // Stop herding (someone else can take it on).
  dropHerding(villager) {
    if (villager.herdTarget) {
      villager.herdTarget = null;
      villager.marker.setVisible(false);
    }
  },

  // The next part of it (see nextAction): walk to the animal, then do the job.
  continueHerd(villager) {
    const type = villager.herdTarget.type;
    const animal = this.animalById(villager.herdTarget.id);
    if (!this.needsHerding(animal, type)) {
      this.dropHerding(villager);
      this.nextAction(villager);
      return;
    }
    if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
      return;
    }
    if (this.tilesApart(villager, animal) <= 1) {
      if (!animal.moving) {
        this.stopAnimal(animal);   // it stands still for them
        this.restAnimal(animal, JOBS[type].duration * 2);
      }
      villager.path = [];
      this.startHuntJob(villager, type, animal);
      return;
    }
    villager.herdTries = (villager.herdTries || 0) + 1;
    if (villager.herdTries > HUNT.maxTries || !this.walkToAnimal(villager, animal, 1, JOBS[type].going)) {
      this.dropHerding(villager);
      this.waitThenStep(villager, 'can\'t reach the animals');
    }
  },

  // ----- THE JOBS -----

  // Can the job still be done: the animal needs it, and is about there?
  canHerd(x, y, job) {
    const animal = this.animalById(job.animalId);
    return this.needsHerding(animal, job.type) && Math.max(Math.abs(animal.tileX - x), Math.abs(animal.tileY - y)) <= 2;
  },

  // Milk, eggs or wool: into the villager's hands (and on to the next animal
  // close by, see keepGathering).
  finishCollect(villager, job) {
    const animal = this.animalById(job.animalId);
    const item = LIVESTOCK[animal.kind].gives.item;
    const n = Math.floor(animal.ready);
    animal.ready -= n;
    this.addCarried(villager, item, n);
    this.floatText(villager, '+' + n + ' ' + ITEMS[item].unit, '#c7dcd0');
    this.dropHerding(villager);
  },

  // A stray is caught: it walks home by itself from here (see livestockThink).
  finishLeadHome(villager, job) {
    const animal = this.animalById(job.animalId);
    animal.homing = true;
    animal.fleeLeft = 0;
    this.wakeAnimal(animal);
    this.dropHerding(villager);
  },

  finishSlaughter(villager, job) {
    const animal = this.animalById(job.animalId);
    const info = LIVESTOCK[animal.kind];
    this.addCarried(villager, 'meat', info.meat);
    if (info.hides > 0) {
      this.addCarried(villager, 'hides', info.hides);
    }
    if (info.gives && animal.ready >= 1) {
      this.addCarried(villager, info.gives.item, Math.floor(animal.ready));
    }
    this.floatText(villager, '+' + info.meat + ' meat', '#c7dcd0');
    this.removeAnimal(animal);
    this.dropHerding(villager);
    this.livestockChanged();
  },

  // ----- THE PLAYER'S ORDER -----

  // Right-click on a stray: the closest of the selected villagers fetches it.
  orderLeadHome(group, animal) {
    const ui = this.scene.get('UI');
    const able = group.filter((v) => !v.drafted && !this.noWork(v) && !this.onStrike(v));
    if (able.length === 0) {
      ui.showNote(group.some((v) => this.onStrike(v) && !v.drafted) ? 'On strike: they won\'t work until it\'s over'
        : group.some((v) => v.drafted) ? 'Drafted villagers can only move or attack' : this.whyNoWork(group[0]));
      return;
    }
    const villager = this.bestOf(able, (v) => -this.tilesApart(v, animal));
    this.dropEverything(villager);
    villager.held = false;
    this.startHerding(villager, animal, 'leadHome');
    this.interrupt(villager);
  },
});
