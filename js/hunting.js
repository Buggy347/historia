// hunting.js - part of Historia (see DESIGN.md for how the files fit together).
//  Hunting (HUNT in settings.js, the animals in animals.js): marking animals in
//  the Actions panel, stalking, throwing, butchering, and the player's order to
//  hunt (right-click). (Methods of the colony scene.)
//
//  A hunter has villager.huntTargetId, the animal's id (saved). continueHunt
//  decides the next part each time (see nextAction, 4e): walk closer, throw
//  (the job 'hunt'), or butcher the carcass (the job 'butcher'). The mark is on
//  the animal itself, so it moves along, and taking it off calls the hunt off.

Object.assign(ColonyScene.prototype, {

  // ----- MARKING -----

  // Mark (or unmark) every animal in a box of tiles, as part of markGatherArea
  // (map.js). Returns true if anything changed. (Not the village's own living
  // animals: the Herder butchers those, see herding.js.)
  markAnimals(left, top, right, bottom, mark) {
    let changed = false;
    for (const animal of this.animalsIn(left, top, right, bottom)) {
      if (animal.marked !== mark && !(mark && animal.tame && !animal.dead)) {
        this.setAnimalMark(animal, mark);
        changed = true;
      }
    }
    return changed;
  },

  animalsIn(left, top, right, bottom) {
    return this.animals.filter((a) => a.tileX >= left && a.tileX <= right && a.tileY >= top && a.tileY <= bottom);
  },

  setAnimalMark(animal, mark) {
    animal.marked = mark;
    animal.ring.setVisible(mark);
  },

  // ----- FINDING WORK -----

  // Is there anything to hunt or butcher? (For the Hunter, see TRADES.)
  wantedHunt() {
    return this.animals.some((a) => a.marked);
  },

  // Is another villager already after this animal? (One lying in a sickbed doesn't count.)
  hunterOf(animal, except) {
    return this.villagers.find((v) => v !== except && !v.dead && !v.sickbed && v.huntTargetId === animal.id) || null;
  },

  // Too badly hurt to take on this animal? (Only the ones that fight back.)
  tooHurtToHunt(villager, animal) {
    return !animal.dead && !!this.animalInfo(animal.kind).danger && villager.health < HUNT.breakOffHealth;
  },

  // The WORK finder: the closest marked animal nobody is after yet (a carcass
  // too). within (optional): only this many tiles away (see keepGathering).
  // Returns true if this villager took one on.
  findHuntWork(villager, within) {
    const distance = (a) => Math.abs(a.tileX - villager.tileX) + Math.abs(a.tileY - villager.tileY);
    const free = this.animals.filter((a) => a.marked && !this.hunterOf(a, villager) &&
      !this.tooHurtToHunt(villager, a) && (within === undefined || distance(a) <= within) &&
      this.canReach(villager.tileX, villager.tileY, this.huntSpots(a)));
    if (free.length === 0) {
      return false;
    }
    this.startHunt(villager, this.bestOf(free, (a) => -distance(a)));
    this.continueHunt(villager);
    return true;
  },

  // Where to walk to for this animal: its tile (you can stand on it) or next to it.
  huntSpots(animal) {
    return [{ x: animal.tileX, y: animal.tileY }, ...this.sidesOf(animal.tileX, animal.tileY)];
  },

  startHunt(villager, animal) {
    villager.huntTargetId = animal.id;
    villager.huntAtNight = this.wantsSleep(villager);   // (only the player's order starts one that late: then it goes on)
    villager.huntTries = 0;   // (not saved: a loaded hunt starts counting again)
  },

  // Stop hunting (the mark stays, so someone else can go).
  dropHunt(villager) {
    if (villager.huntTargetId != null) {
      villager.huntTargetId = null;
      villager.marker.setVisible(false);
    }
  },

  // ----- THE HUNT -----

  // The next part of a hunt (see nextAction).
  continueHunt(villager) {
    const animal = this.animalById(villager.huntTargetId);
    // Gone (butchered, rotted), unmarked, or someone else is butchering it.
    const taken = animal && animal.dead && this.villagers.some((v) => v !== villager && v.job &&
      v.job.type === 'butcher' && v.job.animalId === animal.id);
    if (!animal || !animal.marked || taken) {
      this.dropHunt(villager);
      this.nextAction(villager);
      return;
    }
    if (this.tooHurtToHunt(villager, animal)) {
      this.alert(villager.name + ' is hurt and broke off the hunt', villager, ALERTS.warning);
      this.dropHunt(villager);
      this.nextAction(villager);
      return;
    }
    // Bedtime: the hunt waits until morning (the animal stays marked). One
    // that's down already is still butchered.
    if (!animal.dead && !villager.huntAtNight && this.wantsSleep(villager)) {
      this.dropHunt(villager);
      this.nextAction(villager);
      return;
    }
    // (Hunts can take a while: warm up first when it gets too cold.)
    if (this.wantsWarmth(villager) && this.goWarmUp(villager)) {
      return;
    }

    // 1. It's down: walk next to it and butcher it.
    if (animal.dead) {
      const path = this.shortestPath(villager, this.huntSpots(animal));
      if (path === null) {
        this.cannotHunt(villager);
        return;
      }
      villager.path = path;
      this.startHuntJob(villager, 'butcher', animal);
      return;
    }

    // 2. Close enough: throw.
    if (this.tilesApart(villager, animal) <= HUNT.range) {
      villager.path = [];
      this.startHuntJob(villager, 'hunt', animal);
      return;
    }

    // 3. Walk closer, a few steps at a time: the animal moves too. After many
    // tries without a hit they give it a rest and look for other work first.
    villager.huntTries = (villager.huntTries || 0) + 1;
    const one = this.animalInfo(animal.kind).one;
    if (villager.huntTries > HUNT.maxTries || !this.walkToAnimal(villager, animal, HUNT.range, 'Hunting ' + one)) {
      this.cannotHunt(villager, villager.huntTries > HUNT.maxTries ? one + ' got away' : undefined);
    }
  },

  // Walk a few steps closer to an animal that may move, to within "range"
  // tiles (also for herding, see herding.js). task: what they say they're
  // doing. Returns false if there's no way there.
  walkToAnimal(villager, animal, range, task) {
    const path = this.shortestPath(villager, this.huntSpots(animal));
    if (path === null || path.length === 0) {
      return false;
    }
    const steps = Phaser.Math.Clamp(this.tilesApart(villager, animal) - range, 1, HUNT.stepsAtOnce);
    villager.path = path.slice(0, steps);
    villager.task = task;
    villager.marker.setPosition(this.tileCenter(animal.tileX), this.tileCenter(animal.tileY));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // Take on a part of the hunt as a job (see JOBS), after the path there.
  // (Herding uses it too.)
  startHuntJob(villager, type, animal) {
    villager.job = { type: type, x: animal.tileX, y: animal.tileY, animalId: animal.id };
    villager.task = JOBS[type].going;
    villager.marker.setPosition(this.tileCenter(animal.tileX), this.tileCenter(animal.tileY));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // No way there, or it keeps getting away: let it go, and rest a moment.
  cannotHunt(villager, why) {
    this.dropHunt(villager);
    this.waitThenStep(villager, why || 'can\'t reach the animal');
  },

  // ----- THROWING (the job 'hunt') -----

  // Can the throw still be made: is the animal alive, marked and about there?
  canHunt(x, y, job) {
    const animal = this.animalById(job.animalId);
    return !!animal && !animal.dead && animal.marked &&
      Math.max(Math.abs(animal.tileX - x), Math.abs(animal.tileY - y)) <= 2;
  },

  // The throw: a spear, or stones with bare hands ("throwChance" and "damage"
  // in WEAPONS). Hit or miss, the herd runs, or the animal charges.
  finishThrow(villager, job) {
    const animal = this.animalById(job.animalId);
    const weapon = this.weaponOf(villager);
    this.faceToward(villager, animal.tileX, animal.tileY);
    this.lunge(villager, animal.tileX, animal.tileY);
    const chance = weapon.throwChance * (villager.trade === 'hunt' ? HUNT.hunterAim : 1);
    if (Math.random() < chance) {
      const damage = Math.round(Phaser.Math.Between(weapon.damage[0], weapon.damage[1]) * this.traitFactor(villager, 'damage'));
      animal.health -= damage;
      villager.huntTries = 0;
      this.floatText(animal, '-' + damage, COLORS.danger);
      if (animal.health <= 0) {
        this.killAnimal(animal);
        this.scareHerd(animal, villager);
        return;
      }
    } else {
      this.floatText(animal, 'miss', '#c7dcd0');
    }
    const danger = ANIMALS[animal.kind].danger;
    if (danger && !animal.charge && Math.random() < danger.chance) {
      this.startCharge(animal, villager);
    }
    this.scareHerd(animal, villager);   // (one that charges doesn't run)
  },

  // ----- BUTCHERING (the job 'butcher') -----

  canButcher(x, y, job) {
    const animal = this.animalById(job.animalId);
    return !!animal && animal.dead;
  },

  // The carcass is used up; the villager carries the meat and hides home (or
  // hunts on close by while their hands aren't full, see keepGathering).
  finishButcher(villager, job) {
    const animal = this.animalById(job.animalId);
    const info = this.animalInfo(animal.kind);
    this.addCarried(villager, 'meat', info.meat);
    if (info.hides > 0) {
      this.addCarried(villager, 'hides', info.hides);
    }
    this.floatText(villager, '+' + info.meat + ' meat', '#c7dcd0');
    this.removeAnimal(animal);
    this.dropHunt(villager);
  },

  // ----- THE PLAYER'S ORDER -----

  // Right-click on an animal: the villagers go after it together (it's marked,
  // so others help later). queue: Shift was held, then it's only marked.
  orderHunt(group, animal, queue) {
    const ui = this.scene.get('UI');
    if (!animal.marked) {
      this.setAnimalMark(animal, true);
      this.registry.set('gatherSummary', this.gatherSummary());
    }
    if (queue) {
      ui.showNote('Marked: a free villager will hunt it');
      return;
    }
    const hunters = group.filter((v) => !v.drafted && !this.noWork(v) && !this.onStrike(v));
    if (hunters.length < group.length) {
      ui.showNote(group.some((v) => this.isChild(v)) ? 'Children don\'t hunt'
        : group.some((v) => this.onStrike(v)) ? 'On strike: they won\'t work until it\'s over'
        : 'Drafted villagers can only move or attack');
    }
    for (const villager of hunters) {
      if (this.tooHurtToHunt(villager, animal)) {
        ui.showNote(villager.name + ' is too badly hurt to hunt ' + this.animalInfo(animal.kind).one);
        continue;
      }
      this.dropEverything(villager);
      villager.held = false;   // (an order also ends "stopped", like giveOrder)
      this.startHunt(villager, animal);
      this.interrupt(villager);
    }
  },
});
