// animals.js - part of Historia (see DESIGN.md for how the files fit together).
//  Wild animals (ANIMALS in data/animals.js, HUNT in settings.js): making and
//  drawing them, grazing, running away, charging a hunter, dying, and new
//  ones each spring. Hunting them is in hunting.js. The village's own animals
//  (tame: true) are in the same list and share the drawing and walking here;
//  the rest of theirs is in livestock.js. (Methods of the colony scene.)
//
//  They have their own list, this.animals, apart from the villagers and the
//  fighters: nobody flees from them, and they are never in anyone's way (a
//  villager may walk over an animal's tile). One animal:
//    { id, kind (a key of ANIMALS), herd (a number: those who keep together),
//      tileX, tileY, health, marked (to hunt),
//      dead, diedDay (a carcass, until it's butchered or rots),
//      circle: its picture on the map (called circle like a villager's body,
//        so floatText, lunge and alerts work for animals too),
//      timer, fleeLeft, fleeFrom, charge (what it's doing now: not saved) }

Object.assign(ColonyScene.prototype, {

  // ----- MAKING THEM -----

  // The animals of a saved game, or (a new game, or a save from before there
  // were animals) the first herds.
  makeAnimals(save) {
    this.animals = [];
    if (save && !save.addAnimals) {
      for (const s of save.animals || []) {
        this.addAnimal(s);
      }
      return;
    }
    for (const kind of this.animalKinds()) {
      this.addHerds(kind, ANIMALS[kind].count);
    }
    if (!save) {
      this.addStartLivestock();   // (a new village has a few of its own, see livestock.js)
    }
  },

  // The entry of a kind, wild or tame.
  animalInfo(kind) {
    return ANIMALS[kind] || LIVESTOCK[kind];
  },

  // The kinds that live in this place in this era.
  animalKinds() {
    return Object.keys(ANIMALS).filter((kind) => placeSeverity(ANIMALS[kind], this.placeKey) > 0 &&
      inEraRange(ANIMALS[kind].eras, this.placeKey, this.calendar.year));
  },

  // One animal, from plain data (a save, or { kind, herd, tileX, tileY }).
  addAnimal(s) {
    const info = this.animalInfo(s.kind);
    const picture = this.add.graphics();
    drawShapes(picture, info.art, 0, 0);
    const ring = this.add.circle(0, 0, 15).setStrokeStyle(2, ACTIONS.hunt.color).setVisible(!!s.marked);
    const animal = {
      id: s.id != null ? s.id : this.nextVillagerId++,   // (numbered together with villagers and fighters)
      kind: s.kind, herd: s.herd, tileX: s.tileX, tileY: s.tileY,
      health: s.health != null ? s.health : info.health,
      marked: !!s.marked, dead: !!s.dead, diedDay: s.dead ? s.diedDay || 0 : null,
      circle: this.add.container(this.tileCenter(s.tileX), this.tileCenter(s.tileY), [picture, ring]).setDepth(4.4),   // (under the villagers)
      picture: picture, ring: ring,
      timer: null, moving: false, fleeLeft: 0, fleeFrom: null, charge: null,
    };
    if (LIVESTOCK[s.kind]) {   // (what these are: see livestock.js)
      Object.assign(animal, { tame: true,
        born: typeof s.born === 'number' ? s.born : this.todayNumber() - PASTURE.growDays,
        ready: s.ready || 0, hungry: s.hungry || 0, strayDay: typeof s.strayDay === 'number' ? s.strayDay : null, homing: s.homing === true });
    }
    if (Math.random() < 0.5) {
      picture.scaleX = -1;   // looking left
    }
    this.sizeAnimal(animal);
    if (animal.dead) {
      this.layDown(animal);
    } else {
      this.restAnimal(animal);
    }
    this.animals.push(animal);
    return animal;
  },

  // Herds of one kind, "count" animals in all, away from the middle of the map
  // and where a villager can get to. Returns how many found a spot.
  addHerds(kind, count) {
    const goals = this.stockpileTiles();
    let made = 0;
    for (let tries = 0; made < count && tries < 300; tries++) {
      const x = Phaser.Math.Between(0, MAP_WIDTH - 1);
      const y = Phaser.Math.Between(0, MAP_HEIGHT - 1);
      const far = Math.max(Math.abs(x - MAP_WIDTH / 2), Math.abs(y - MAP_HEIGHT / 2)) >= HUNT.awayFromMiddle;
      if (far && this.canAnimalStand(x, y) && (goals.length === 0 || this.canReach(x, y, goals))) {
        const size = Phaser.Math.Between(ANIMALS[kind].herd[0], ANIMALS[kind].herd[1]);
        made += this.addHerdAt(kind, Math.min(size, count - made), x, y);
      }
    }
    return made;
  },

  // A herd of "count" animals on and around the tile (x, y). Returns how many
  // fitted. herd (optional): the herd's number, to add young to one that's
  // there. extra (optional): more for each animal's data (see addAnimal).
  addHerdAt(kind, count, x, y, herd, extra) {
    const number = herd !== undefined ? herd : this.animals.reduce((most, a) => Math.max(most, a.herd), 0) + 1;
    let made = 0;
    for (let r = 0; r <= 3 && made < count; r++) {
      for (let ty = y - r; ty <= y + r && made < count; ty++) {
        for (let tx = x - r; tx <= x + r && made < count; tx++) {
          // (Only the ring at distance r: the closer tiles have had their turn.
          // And not behind a wall or a river from the rest.)
          if (Math.max(Math.abs(tx - x), Math.abs(ty - y)) === r && this.canAnimalStand(tx, ty) &&
              this.canReach(tx, ty, [{ x: x, y: y }])) {
            this.addAnimal({ kind: kind, herd: number, tileX: tx, tileY: ty, ...extra });
            made++;
          }
        }
      }
    }
    return made;
  },

  // Take an animal (or its carcass) off the map.
  removeAnimal(animal) {
    this.stopAnimal(animal);
    animal.circle.destroy();   // (its picture and ring too)
    this.animals.splice(this.animals.indexOf(animal), 1);
    animal.gone = true;
    if (animal.marked) {
      this.registry.set('gatherSummary', this.gatherSummary());
    }
  },

  // ----- FINDING THEM -----

  animalById(id) {
    return this.animals.find((a) => a.id === id) || null;
  },

  // The animal under map position (worldX, worldY), in pixels, or null.
  animalNear(worldX, worldY) {
    return this.animals.find((a) =>
      Phaser.Math.Distance.Between(worldX, worldY, a.circle.x, a.circle.y) < TILE_SIZE / 2) || null;
  },

  // The living ones of a kind.
  livingAnimals(kind) {
    return this.animals.filter((a) => a.kind === kind && !a.dead);
  },

  // For hover info: "Wild boar (health 60%, dangerous, marked to hunt)".
  animalText(animal) {
    const info = this.animalInfo(animal.kind);
    if (animal.tame && !animal.dead) {
      return this.livestockText(animal);
    }
    if (animal.dead) {
      return 'Dead ' + (animal.tame ? info.one.replace(/^an? /, '') : info.name.toLowerCase()) + ' (' + (animal.marked ? 'waiting to be butchered' : 'not marked: nobody fetches it') + ', rots soon)';
    }
    const notes = [];
    if (animal.health < info.health) notes.push('health ' + Math.ceil(animal.health / info.health * 100) + '%');
    if (info.danger) notes.push('dangerous');
    if (animal.marked) notes.push('marked to hunt');
    return info.name + (notes.length > 0 ? ' (' + notes.join(', ') + ')' : '');
  },

  // ----- WHERE THEY WALK -----

  // May an animal stand on this tile? Open to walk, but not through doors,
  // into rooms, onto the stockpile or into a fire, nor where someone is.
  // from (optional): the animal, so one that got shut into a room can still
  // move about in there.
  canAnimalStand(x, y, from) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.walkable || tile.villageOnly || this.isInStockpile(x, y) || this.isOnFire(x, y)) {
      return false;
    }
    if (this.roomOf(x, y) && !(from && this.roomOf(from.tileX, from.tileY))) {
      return false;
    }
    return !this.occupantOf(x, y, null) &&
      !this.animals.some((a) => a !== from && !a.dead && a.tileX === x && a.tileY === y);
  },

  // The steps (see STEPS) this animal could take now.
  animalSteps(animal) {
    return STEPS.map((d) => ({ x: animal.tileX + d.dx, y: animal.tileY + d.dy })).filter((t) =>
      this.canStep(animal.tileX, animal.tileY, t.x, t.y, (x, y) => this.canAnimalStand(x, y, animal)));
  },

  // ----- WHAT THEY DO -----
  // Each animal's loop: graze a while (restAnimal), then think: a step, and
  // graze again. Running or charging, it thinks again right after each step.

  restAnimal(animal, time) {
    animal.timer = this.time.delayedCall(time || Phaser.Math.Between(HUNT.graze[0], HUNT.graze[1]), () => {
      animal.timer = null;
      this.animalThink(animal);
    });
  },

  // Stop its timer and its step.
  stopAnimal(animal) {
    if (animal.timer) {
      animal.timer.remove();
      animal.timer = null;
    }
    this.tweens.killTweensOf(animal.circle);
    animal.moving = false;
  },

  animalThink(animal) {
    if (animal.dead || animal.gone) {
      return;
    }
    if (animal.charge) {
      this.chargeStep(animal);
      return;
    }
    if (animal.tame && this.livestockThink(animal)) {
      return;   // (grazing on the pasture, or walking home; a stray goes on below)
    }
    const steps = this.animalSteps(animal);
    if (steps.length === 0) {
      animal.fleeLeft = 0;   // boxed in
      this.restAnimal(animal);
      return;
    }
    const info = this.animalInfo(animal.kind);
    if (animal.fleeLeft > 0) {
      // Running: the step that gets furthest from what scared it. (A bit of
      // chance, so a herd doesn't run in one line.)
      animal.fleeLeft--;
      const score = (t) => Phaser.Math.Distance.Between(t.x, t.y, animal.fleeFrom.x, animal.fleeFrom.y) + Math.random() * 0.8;
      this.moveAnimal(animal, this.bestOf(steps, score), info.run);
      return;
    }
    // Grazing: a step anywhere, or back toward the herd when it has strayed.
    const mates = animal.tame ? [] : this.animals.filter((a) => a !== animal && !a.dead && a.herd === animal.herd && a.kind === animal.kind);
    let step = Phaser.Utils.Array.GetRandom(steps);
    if (mates.length > 0) {
      const mx = mates.reduce((sum, a) => sum + a.tileX, 0) / mates.length;
      const my = mates.reduce((sum, a) => sum + a.tileY, 0) / mates.length;
      if (Phaser.Math.Distance.Between(animal.tileX, animal.tileY, mx, my) > HUNT.herdRadius) {
        step = this.bestOf(steps, (t) => -Phaser.Math.Distance.Between(t.x, t.y, mx, my));
      }
    }
    this.moveAnimal(animal, step, info.walk);
  },

  // The entry of a list with the highest score.
  bestOf(list, score) {
    let best = null;
    let most = -Infinity;
    for (const entry of list) {
      const n = score(entry);
      if (n > most) {
        best = entry;
        most = n;
      }
    }
    return best;
  },

  // One step to the tile "to", "time" ms long (a diagonal: longer).
  moveAnimal(animal, to, time) {
    const duration = this.stepTime(time, animal.tileX, animal.tileY, to.x, to.y);
    this.faceAnimal(animal, to.x);
    animal.tileX = to.x;
    animal.tileY = to.y;
    animal.moving = true;
    this.tweens.add({
      targets: animal.circle, x: this.tileCenter(to.x), y: this.tileCenter(to.y), duration: duration, ease: 'Linear',
      onComplete: () => {
        animal.moving = false;
        if (animal.fleeLeft > 0 || animal.charge || (animal.homing && animal.way && animal.way.length > 0)) {
          this.animalThink(animal);
        } else {
          this.restAnimal(animal);
        }
      },
    });
  },

  // Look left or right, toward tile column x.
  faceAnimal(animal, x) {
    if (x !== animal.tileX) {
      animal.picture.scaleX = Math.abs(animal.picture.scaleX) * (x > animal.tileX ? 1 : -1);
    }
  },

  // Draw it as big as it is ("size" in LIVESTOCK, young ones smaller), still
  // looking the same way.
  sizeAnimal(animal) {
    const size = (this.animalInfo(animal.kind).size || 1) * (this.isYoung(animal) ? PASTURE.youngSize : 1);
    animal.picture.setScale(animal.picture.scaleX < 0 ? -size : size, size);
  },

  // It thinks again right now, instead of grazing on. (In the middle of a step:
  // when that's done.)
  wakeAnimal(animal) {
    if (!animal.dead && !animal.moving) {
      if (animal.timer) {
        animal.timer.remove();
        animal.timer = null;
      }
      this.animalThink(animal);
    }
  },

  // Someone (with tileX, tileY) scared this animal: it runs, and so does its
  // herd close by.
  scareHerd(animal, who) {
    for (const a of [...this.animals]) {
      if (!a.dead && !a.charge && (a === animal || (a.herd === animal.herd && a.kind === animal.kind &&
          this.tilesApart(a, animal) <= HUNT.scareRange))) {
        a.fleeLeft = Phaser.Math.Between(HUNT.fleeSteps[0], HUNT.fleeSteps[1]);
        a.fleeFrom = { x: who.tileX, y: who.tileY };
        this.wakeAnimal(a);
      }
    }
  },

  // ----- FIGHTING BACK -----

  // A dangerous animal goes for the hunter: up to HUNT.chargeSteps steps, then
  // one blow. ({ id: the villager, left: steps })
  startCharge(animal, villager) {
    animal.charge = { id: villager.id, left: HUNT.chargeSteps };
    animal.fleeLeft = 0;
    this.wakeAnimal(animal);
  },

  chargeStep(animal) {
    const danger = ANIMALS[animal.kind].danger;
    const villager = this.villagers.find((v) => v.id === animal.charge.id);
    if (villager && !villager.dead && !villager.carriedBy && this.tilesApart(animal, villager) <= 1) {
      animal.charge = null;   // one blow, then it runs
      this.faceAnimal(animal, villager.tileX);
      this.lunge(animal, villager.tileX, villager.tileY);
      if (Math.random() < HUNT.chargeHit) {
        const damage = Phaser.Math.Between(danger.damage[0], danger.damage[1]);
        this.floatText(villager, '-' + damage, COLORS.danger);
        this.hurt(villager, damage, danger.killer);
        this.wound(villager, damage);   // (they may start bleeding)
      } else {
        this.floatText(villager, 'miss', '#c7dcd0');
      }
      animal.fleeLeft = HUNT.fleeSteps[0];
      animal.fleeFrom = { x: villager.tileX, y: villager.tileY };
      this.restAnimal(animal, 400);   // (the blow first, then away)
      return;
    }
    const steps = villager && !villager.dead && animal.charge.left > 0 ? this.animalSteps(animal) : [];
    if (steps.length === 0) {
      animal.charge = null;   // they got away
      this.restAnimal(animal);
      return;
    }
    animal.charge.left--;
    const near = (t) => -Phaser.Math.Distance.Between(t.x, t.y, villager.tileX, villager.tileY);
    this.moveAnimal(animal, this.bestOf(steps, near), ANIMALS[animal.kind].run);
  },

  // ----- DYING -----

  // It dies: the carcass stays where it fell, until someone butchers it or it
  // rots. The last one of its kind here: the player is told.
  killAnimal(animal) {
    this.stopAnimal(animal);
    animal.dead = true;
    animal.health = 0;
    animal.diedDay = this.todayNumber();
    animal.charge = null;
    animal.fleeLeft = 0;
    this.layDown(animal);
    if (!animal.tame && this.livingAnimals(animal.kind).length === 0) {
      const many = ANIMALS[animal.kind].many;
      this.alert('No ' + many + ' are left here', animal, ALERTS.warning);
      this.addChronicle('Hunted out', 'The last of the ' + many + ' here was killed.', 'event', this.lineFor('huntedOut', { animals: many }));
    }
  },

  // A carcass: on its back, a bit faded, on its tile.
  layDown(animal) {
    animal.circle.setPosition(this.tileCenter(animal.tileX), this.tileCenter(animal.tileY)).setDepth(2.5).setAlpha(0.8);
    animal.picture.setAngle(180);
  },

  // Each day (see nextDay): carcasses left too long rot away.
  rotCarcasses() {
    for (const animal of this.animals.filter((a) => a.dead && this.todayNumber() - a.diedDay > HUNT.rotDays)) {
      if (animal.marked) {
        this.alert('Nobody fetched ' + this.animalInfo(animal.kind).one + ' in time: it rotted away', animal, ALERTS.warning);
      }
      this.removeAnimal(animal);
    }
  },

  // ----- NEW ONES EACH SPRING -----

  // The first day of HUNT.season (see nextDay): each kind has young, a share of
  // how many are left, up to a full map. A kind that's (nearly) gone only comes
  // back now and then: a few walk in from the edge of the map.
  breedAnimals() {
    for (const kind of this.animalKinds()) {
      const info = ANIMALS[kind];
      const alive = this.livingAnimals(kind);
      if (alive.length < 2) {
        const edge = Math.random() < HUNT.returnChance ? this.edgeStart() : null;
        if (edge && this.addHerdAt(kind, Math.max(2, info.herd[0]), edge.start.x, edge.start.y) > 0) {
          this.alert(info.name + ' have come back to these lands', { tileX: edge.start.x, tileY: edge.start.y }, THEME.color.title);
        }
        continue;
      }
      // (A part of an animal, like 2.5: a chance of one more.)
      const young = Math.floor(alive.length * HUNT.growth + Math.random());
      for (let i = Math.min(young, info.count - alive.length); i > 0; i--) {
        const mother = Phaser.Utils.Array.GetRandom(alive);
        this.addHerdAt(kind, 1, mother.tileX, mother.tileY, mother.herd);
      }
    }
  },

  // For a save: plain data only.
  animalsToSave() {
    return this.animals.map((a) => ({ id: a.id, kind: a.kind, herd: a.herd, tileX: a.tileX, tileY: a.tileY,
      health: a.health, marked: a.marked, dead: a.dead, diedDay: a.diedDay,
      ...(a.tame ? { born: a.born, ready: a.ready, hungry: a.hungry, strayDay: a.strayDay, homing: a.homing } : {}) }));   // (livestock, see livestock.js)
  },

  // ----- DEV TOOLS (see the World tab in dev-panel.js) -----

  // A herd of a random kind that lives here, at the middle of the screen.
  devHerdHere() {
    const view = this.cameras.main.worldView;
    const kind = Phaser.Utils.Array.GetRandom(this.animalKinds());
    const cx = Math.floor(view.centerX / TILE_SIZE);
    const cy = Math.floor(view.centerY / TILE_SIZE);
    for (let r = 0; r <= 6; r++) {
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (this.canAnimalStand(x, y)) {
            this.addHerdAt(kind, ANIMALS[kind].herd[1], x, y);
            return 'A herd of ' + ANIMALS[kind].many;
          }
        }
      }
    }
    return 'No open ground at the middle of the screen';
  },
  devKillMarkedAnimals() {
    const marked = this.animals.filter((a) => a.marked && !a.dead);
    marked.forEach((a) => this.killAnimal(a));
    return marked.length > 0 ? null : 'No animals are marked (Actions, G > Animals)';
  },
  devRemoveAnimals() {
    this.animals.filter((a) => !a.tame).forEach((a) => this.removeAnimal(a));
  },
  // "12 red deer, 4 wild boar": the living ones, per kind.
  devAnimalCounts() {
    const kinds = Object.keys(ANIMALS).filter((kind) => this.animalKinds().includes(kind) || this.livingAnimals(kind).length > 0);
    return kinds.map((kind) => this.livingAnimals(kind).length + ' ' + ANIMALS[kind].many).join(', ');
  },
});
