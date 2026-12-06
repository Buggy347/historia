// villagers.js - part of Historia (see DESIGN.md for how the files fit together).
//  The villagers: making them, what they do next, walking, delivering,
//  eating, jobs, building, health and death. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- HEALTH AND DEATH -----
  // The ONE way to hurt a villager. Starving uses it now; a plague or a raid
  // can use it later. "cause" is what goes in the message if they die, like
  // 'starvation' -> "Ada has died of starvation."
  hurt(villager, amount, cause) {
    if (villager.dead) {
      return;
    }
    villager.health = Math.max(0, villager.health - amount);
    if (villager.health <= 0) {
      // Fighters (raiders...) can be hurt the same way (see combat.js).
      if (this.fighters.includes(villager)) {
        this.killFighter(villager, cause);
      } else {
        this.killVillager(villager, cause);
      }
    }
  },

  // Heal a villager a bit (never above 100).
  heal(villager, amount) {
    villager.health = Math.min(100, villager.health + amount);
  },

  // A hit that landed on a villager: it may leave a bleeding wound (see WOUND).
  wound(villager, damage) {
    if (!villager.dead && !villager.bleeding && damage >= WOUND.minDamage && Math.random() < WOUND.bleedChance) {
      villager.bleeding = true;
      villager.bleedTime = 0;
      this.floatText(villager, 'bleeding', '#c0392b');
    }
  },

  // Every frame: a bleeding villager loses health and clots after a while;
  // otherwise they heal (faster when bandaged). Starving or sickness stops healing.
  updateWound(villager, delta) {
    const ms = delta * this.speed;
    if (villager.bleeding) {
      villager.bleedTime += ms;
      if (villager.bleedTime >= WOUND.clotTime) {
        villager.bleeding = false;   // it stopped by itself
      } else {
        this.hurt(villager, (ms / WOUND.bleedLossTime) * 100, 'bleeding');
      }
    } else if (!this.isStarving(villager) && !this.isSick(villager)) {
      const time = villager.bandaged ? WOUND.bandagedRecoverTime : HEALTH_RECOVER_TIME;
      this.heal(villager, (ms / time) * 100);
      if (villager.health >= 100) {
        villager.bandaged = false;   // fully healed: the bandage comes off
      }
    }
  },

  // Look for a bleeding villager nobody is tending yet. Returns true if this
  // villager took it on: an ordinary job (see JOBS) aimed at the patient.
  findTendWork(villager) {
    const patients = this.villagers.filter((p) => p !== villager && p.bleeding && !p.dead
      && !this.villagers.some((v) => v.job && v.job.patientId === p.id));
    const distance = (p) => Math.abs(p.tileX - villager.tileX) + Math.abs(p.tileY - villager.tileY);
    patients.sort((a, b) => distance(a) - distance(b));
    for (const patient of patients) {
      const path = this.shortestPath(villager, this.sidesOf(patient.tileX, patient.tileY));
      if (path !== null) {
        villager.path = path;
        villager.job = { type: 'tend', x: patient.tileX, y: patient.tileY, patientId: patient.id };
        villager.task = JOBS.tend.going;
        villager.marker.setPosition(this.tileCenter(patient.tileX), this.tileCenter(patient.tileY));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // walks there, then starts the job
        return true;
      }
    }
    return false;
  },

  // A villager dies: stop everything they were doing, remove them from the
  // map and the panel, and tell the player. What they carried is lost.
  killVillager(villager, cause) {
    if (villager.dead) {
      return;
    }
    villager.dead = true;

    // Stop whatever they were doing (walking, working, resting, orders,
    // building), so no timer or animation tries to move them later.
    this.tweens.killTweensOf(villager.circle);
    this.stopWorkBar(villager);
    if (villager.waitTimer) {
      villager.waitTimer.remove();
      villager.waitTimer = null;
    }
    this.clearQueue(villager);
    this.releaseBuild(villager);   // their blueprint is free for someone else
    villager.path = [];
    villager.job = null;
    villager.carried = {};

    // Let go of them before removing their body from the map.
    if (this.selection.includes(villager)) {
      this.selectMany(this.selection.filter((v) => v !== villager));
    }
    if (this.following === villager) {
      this.stopFollowing();
    }
    for (const thing of [villager.circle, villager.marker, villager.workBar,
                         villager.eyes, ...Object.values(villager.carryDots)]) {
      thing.destroy();
    }

    // Take them off the list of villagers, and redo the panel without them.
    this.villagers.splice(this.villagers.indexOf(villager), 1);
    this.scene.get('UI').rebuildVillagerPanel();

    // The news. If that was the last villager, the game is over.
    const message = villager.name + ' has died of ' + cause + '.';
    if (this.villagers.length === 0) {
      this.gameOver = true;
      this.showEvent('Your village is gone',
        message + '\n\nNobody is left. Reload the page to start again.', true);
    } else {
      this.showEvent(villager.name + ' has died', message);
    }
  },

  // Is this villager starving? That's when their food has run out (0).
  isStarving(villager) {
    return villager.food <= 0;
  },


  // ----- VILLAGERS ----------------------------------------------------

  // Make the villagers: from a save ("saved" is the saved list), or else the
  // usual three from VILLAGERS, on random spots near the middle of the map.
  makeVillagers(saved) {
    if (saved) {
      return saved.map((s) => this.makeVillager(s));
    }
    return VILLAGERS.map((info) => {
      // Keep picking random tiles near the middle of the map (within 5 tiles
      // of the center) until we land on grass. The camera starts there too.
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      let x, y;
      do {
        x = Phaser.Math.Between(midX - 5, midX + 5);
        y = Phaser.Math.Between(midY - 5, midY + 5);
      } while (!this.isWalkable(x, y));

      return this.makeVillager({
        id: this.nextVillagerId++,   // a number that's theirs for good
        name: info.name, color: info.color, tileX: x, tileY: y,
        // Everyone starts a bit differently full (60 to 100), so they don't
        // all get hungry together.
        food: Phaser.Math.Between(60, 100), health: 100,
      });
    });
  },

  // ----- NEWCOMERS -----
  // Called on the first day of spring, summer and autumn: if the village is
  // well fed (at least NEWCOMER_FOOD_PER_VILLAGER stored food per villager)
  // and not full, a traveler asks to join.
  checkNewcomer() {
    const enoughFood = this.stock.berries >= NEWCOMER_FOOD_PER_VILLAGER * this.villagers.length;
    if (!this.gameOver && this.villagers.length < MAX_VILLAGERS && enoughFood) {
      this.offerNewcomer();
    }
  },

  // A traveler asks to join: a banner with "Welcome" and "Turn away". Their
  // name fits the place, and their color is one nobody has yet.
  offerNewcomer() {
    const usedNames = this.villagers.map((v) => v.name);
    const usedColors = this.villagers.map((v) => v.color);
    const name = this.place.names.find((n) => !usedNames.includes(n)) ||
      'Newcomer ' + this.nextVillagerId;
    const color = NEWCOMER_COLORS.find((c) => !usedColors.includes(c)) || NEWCOMER_COLORS[0];
    this.showEvent(name + ' asks to join',
      'A traveler has heard that your village has food to spare, and asks to live with you.\n\n' +
      'One more pair of hands, and one more mouth to feed.', false, [
        { label: 'Welcome', action: () => this.addNewcomer(name, color) },
        { label: 'Turn away', action: () => {} },   // they go on their way
      ]);
  },

  // The newcomer was welcomed: they appear at the edge of the map and walk
  // to the stockpile. Returns the new villager (or null if the village is
  // full, or there's no way in from any edge).
  addNewcomer(name, color) {
    if (this.villagers.length >= MAX_VILLAGERS) {
      return null;
    }
    // Pick a spot on the edge of the map that can reach the stockpile.
    const edge = this.edgeStart();
    if (!edge) {
      return null;
    }
    const start = edge.start;
    const path = edge.path;

    // Make them just like any other villager (the same function the first
    // three and loaded villagers use), and give them a row in the panel.
    const villager = this.makeVillager({
      id: this.nextVillagerId++, name: name, color: color,
      tileX: start.x, tileY: start.y, food: 80, health: 100,
    });
    this.villagers.push(villager);
    this.scene.get('UI').rebuildVillagerPanel();

    // Off they go, to the stockpile.
    villager.path = path;
    villager.task = 'Arriving';
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
    return villager;
  },

  // Make one villager from plain data "s" (a new one, or one from a save):
  // their shapes on the map, and the object with everything about them.
  makeVillager(s) {
    const info = { name: s.name, color: s.color };
    const x = s.tileX;
    const y = s.tileY;
    {
      // The villager's body: a colored circle with a dark outline.
      const circle = this.add.circle(this.tileCenter(x), this.tileCenter(y), 10, info.color)
        .setStrokeStyle(2, 0x222222)
        .setDepth(5);

      // A ring in the villager's color, shown on the tile they've been sent to.
      const marker = this.add.circle(0, 0, 8)
        .setStrokeStyle(3, info.color)
        .setDepth(4)                 // under the villagers
        .setVisible(false);

      // A small bar shown above a tree or bush while this villager works on it.
      // Its origin is its LEFT edge, so when we stretch it (scaleX from
      // 0 to 1) it grows from left to right, like a loading bar.
      const workBar = this.add.rectangle(0, 0, 24, 4, 0xf5deb3)
        .setOrigin(0, 0.5)
        .setDepth(6)
        .setVisible(false);

      // A small marker per kind of item (see ITEMS), shown while this
      // villager carries some of it: berries a red dot, wood a brown square...
      const carryDots = {};
      for (const item of ITEM_ORDER) {
        const dot = ITEMS[item].dot;
        const marker = dot.shape === 'rect'
          ? this.add.rectangle(0, 0, dot.size, dot.size, dot.color)
          : this.add.circle(0, 0, dot.size, dot.color);
        carryDots[item] = marker.setStrokeStyle(1, 0x222222).setDepth(6).setVisible(false);
      }

      // Two little eyes, drawn on top of the body every frame, looking the
      // way the villager faces (see drawEyes).
      const eyes = this.add.graphics().setDepth(5.5);

      // Everything we need to know about one villager:
      // (Anything missing from "s", as for a brand-new villager, starts
      // empty: "s.path || []" means "the saved path, or else an empty one".)
      const villager = {
        id: s.id,          // their own number, used to point at them in a save
        name: info.name,
        color: info.color,
        task: 'Wandering', // what they're doing, shown in the villager panel
        tileX: x,          // which tile they're on (or stepping onto)
        tileY: y,
        circle: circle,    // their body on screen
        marker: marker,    // where they've been told to go
        path: s.path || [],  // tiles still to walk to reach an order (empty = no order)
        waitTimer: null,   // the pause between wander steps, so we can cancel it
        job: s.job || null,  // the job to do when the path ends, like
                             // { type: 'chop', x: 5, y: 3 } (null = no job)
        workBar: workBar,  // the progress bar
        workTween: null,   // the bar's filling animation, so we can cancel a job
        food: s.food,        // 100 = full, 0 = starving
        health: s.health,    // 100 = healthy, 0 = dead (see hurt and heal)
        dead: false,         // set when they die, so nothing tries to move them again
        bleeding: s.bleeding || false,   // a wound that drains health (see WOUND)
        bleedTime: s.bleedTime || 0,     // ms it has been bleeding
        bandaged: s.bandaged || false,   // tended: heals faster until fully healed
        // A disease they have: { disease: 'plague', timeLeft, damagePerDay }
        // (see sickness.js), or null. immune: diseases they can't catch again.
        sickness: s.sickness ? { ...s.sickness } : null,
        immune: s.immune ? [...s.immune] : [],
        // What they're carrying to the stockpile: { berries: 3, wood: 5 } (see
        // ITEMS). Saves from before the item rework have carrying, carryingWood
        // and carryingSeeds instead.
        carried: s.carried ? this.renamedItems(s.carried)
          : { berries: s.carrying || 0, wood: s.carryingWood || 0, treeSeeds: s.carryingSeeds || 0 },
        carryDots: carryDots, // the markers that show what they're carrying
        plantTarget: s.plantTarget || null,    // the tile {x, y} they're going to plant
        eyes: eyes,          // their two eyes
        // Which way they face, as a step: { dx: 1, dy: 0 } is right, { dx: 0,
        // dy: -1 } is up... New villagers (and older saves) face down.
        facing: s.facing ? { dx: s.facing.dx, dy: s.facing.dy } : { dx: 0, dy: 1 },
        buildTarget: s.buildTarget || null, // the wall blueprint {x, y} they're building
        hasOrder: s.hasOrder || false,      // true while carrying out one of the player's orders
        orderTarget: s.orderTarget || null, // the tile {x, y} that order is about
        held: s.held || false,              // true while stopped with the Stop button
        drafted: s.drafted || false,        // true while drafted to fight (see combat.js)
        attackTargetId: s.attackTargetId != null ? s.attackTargetId : null,  // the id of the enemy they were sent after
        queue: [],           // orders waiting their turn (Shift + right-click),
                             // like { type: 'chop', x: 5, y: 3, marker, label }
      };

      // A loaded villager: put back their queued orders (with new rings and
      // numbers), and their marker on whatever they were heading for.
      for (const o of s.queue || []) {
        const order = { type: o.type, x: o.x, y: o.y };
        this.makeQueueMarker(villager, order);
        villager.queue.push(order);
      }
      this.renumberQueue(villager);
      let markerTile = null;
      if (villager.hasOrder) {
        markerTile = villager.orderTarget;
      } else if (villager.job) {
        markerTile = villager.job;
      } else if (villager.path.length > 0) {
        markerTile = villager.path[villager.path.length - 1];
      }
      if (markerTile) {
        marker.setPosition(this.tileCenter(markerTile.x), this.tileCenter(markerTile.y));
        marker.setVisible(true);
      }

      // Make the circle clickable. LEFT-click selects this villager.
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', (pointer) => {
        // (In build or gather mode, clicks are for placing walls or marking
        // trees and bushes, not selecting.)
        if (pointer.leftButtonDown() && !this.buildMode && !this.gatherMode && !this.zoneMode) {
          if (pointer.event.shiftKey) {
            this.toggleSelected(villager);   // Shift: add to (or take out of) the group
          } else {
            this.select(villager);
          }
        }
      });

      // (Their own loop of pause, step, pause, step... is started at the
      // end of create(), once the whole village exists.)
      return villager;
    }
  },

  // Each villager runs their own loop:
  //   waitThenStep -> takeStep -> nextAction -> waitThenStep -> takeStep -> ...
  // After every step, nextAction() decides what to do next.

  // "What should I do now?" - asked after every step and after an order.
  // The checks go in order of importance: the first one that fits wins.
  nextAction(villager) {
    if (villager.dead) {
      return;   // (just in case a timer was already on its way)
    }
    if (this.shouldFlee(villager)) {
      // 0. An enemy is close (and they're not drafted): run away (see combat.js).
      this.flee(villager);
      return;
    }
    if (villager.path.length > 0) {
      // 1. Still walking somewhere: take the next step right away.
      this.takeStep(villager);
      return;
    }
    if (villager.job) {
      // 2. Arrived next to the tree or bush we were sent to: start the job.
      this.startJob(villager);
      return;
    }

    // No path and no job left, so any order we were carrying out is done.
    villager.hasOrder = false;

    if (villager.queue.length > 0 && this.startNextQueued(villager)) {
      // 3. More orders queued up: the next one has started. Get going.
      this.nextAction(villager);
    } else if (villager.drafted) {
      // Drafted: no work, no meals on their own. Fight nearby enemies, or
      // stand ready (see combat.js).
      this.draftedAction(villager);
    } else if (villager.held) {
      // Stopped (the Stop button): stay put and do nothing on their own,
      // except eat when hungry, so nobody starves by accident.
      if (villager.food < HUNGRY_AT && this.stock.berries > 0) {
        this.goEat(villager);
      } else {
        this.holdStill(villager);
      }
    } else if (this.isSick(villager)) {
      // Sick: no work. Deliver, eat and rest (see sickness.js).
      this.sickAction(villager);
    } else if (villager.buildTarget) {
      // 4. Busy building a wall: carry on with the next part of that.
      this.continueBuild(villager);
    } else if (villager.plantTarget) {
      // 4b. Busy planting: carry on (fetch a seed, then plant it).
      this.continuePlant(villager);
    } else if (this.isCarrying(villager)) {
      // 5. Carrying something and no orders left: bring it to the stockpile.
      this.deliverGoods(villager);
    } else if (villager.food < HUNGRY_AT && this.stock.berries > 0) {
      // 6. Hungry, and there's food in the stockpile: go and eat.
      this.goEat(villager);
    } else if (this.findWork(villager)) {
      // 7. Work was found (see WORK: build, take down, gather, plant...) and
      // the villager is on the way to it.
    } else {
      // 8. Nothing to do: hide the marker, rest a moment, then wander.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
    }
  },

  // ----- CARRYING -----
  // Old saves call the items food and seeds: now berries and treeSeeds.
  renamedItems(items) {
    const out = { ...items };
    if (out.food !== undefined) { out.berries = out.food; delete out.food; }
    if (out.seeds !== undefined) { out.treeSeeds = out.seeds; delete out.seeds; }
    return out;
  },

  // How much of one item (a key of ITEMS) this villager is carrying.
  carriedOf(villager, item) {
    return villager.carried[item] || 0;
  },

  // Pick up (or, with a negative amount, put down) some of an item.
  addCarried(villager, item, amount) {
    villager.carried[item] = this.carriedOf(villager, item) + amount;
  },

  // Is the villager carrying anything at all?
  isCarrying(villager) {
    return ITEM_ORDER.some((item) => this.carriedOf(villager, item) > 0);
  },

  // Look for work, in the order of the WORK table. Returns true if this
  // villager took some on (the first finder that has something wins).
  findWork(villager) {
    return WORK.some((work) => this[work.find](villager));
  },

  // Bring everything carried to the stockpile: drop it off if we're standing
  // in it, otherwise walk to the closest stockpile tile.
  deliverGoods(villager) {
    if (this.isInStockpile(villager.tileX, villager.tileY)) {
      // We're there: add what they carry to the stock. (The registry tells
      // the UI and redraws the stacks.)
      for (const item of ITEM_ORDER) {
        this.addStock(item, this.carriedOf(villager, item));
      }
      villager.carried = {};
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    const path = this.shortestPath(villager, this.stockpileTiles());
    if (path === null) {
      // Can't reach the stockpile right now (walled in?): wander for a bit.
      // We'll try again after the next step.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    // Walk there. Show the marker on the stockpile tile we're heading to.
    villager.task = 'Carrying ' + ITEM_ORDER
      .filter((item) => this.carriedOf(villager, item) > 0)
      .map((item) => ITEMS[item].unit).join(' and ');
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
  },

  // ----- BUILDING -----
  // Look for a wall blueprint to build. Returns true if this villager took
  // one on. Only if there's wood in the stockpile for it: every builder who
  // hasn't fetched their wood yet has 5 wood "promised" to them.
  findBuildWork(villager) {
    // Wood already promised to builders who haven't fetched theirs yet.
    let promised = 0;
    for (const v of this.villagers) {
      if (v.buildTarget) {
        const cost = this.planCost(v.buildTarget.x, v.buildTarget.y);
        if (this.carriedOf(v, 'wood') < cost) {
          promised += cost;
        }
      }
    }

    // Every plan (wall, door, or wall-to-door; see BUILD_PLANS) that nobody
    // else is building yet, and that the wood left over can pay for...
    const free = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const plan = BUILD_PLANS[this.map[y][x]];
        const taken = this.villagers.some(
          (v) => v.buildTarget && v.buildTarget.x === x && v.buildTarget.y === y);
        if (plan && !taken && this.stock.wood >= promised + plan.cost) {
          free.push({ x: x, y: y });
        }
      }
    }
    // ...closest first (as the crow flies). Take the first one we can reach.
    const distance = (b) => Math.abs(b.x - villager.tileX) + Math.abs(b.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const blueprint of free) {
      if (this.shortestPath(villager, this.sidesOf(blueprint.x, blueprint.y)) !== null) {
        villager.buildTarget = blueprint;
        this.continueBuild(villager);
        return true;
      }
    }
    return false;
  },

  // The next part of building a wall: first fetch wood from the stockpile,
  // then walk next to the blueprint, then build (a job, like chopping).
  continueBuild(villager) {
    const target = villager.buildTarget;
    const plan = BUILD_PLANS[this.map[target.y][target.x]];

    // The plan has been removed: give up. (Any wood we're carrying will be
    // taken back to the stockpile by nextAction.)
    if (!plan) {
      this.releaseBuild(villager);
      this.nextAction(villager);
      return;
    }

    // 1. Not enough wood yet: fetch it from the stockpile.
    if (this.carriedOf(villager, 'wood') < plan.cost) {
      if (!this.isInStockpile(villager.tileX, villager.tileY)) {
        const path = this.shortestPath(villager, this.stockpileTiles());
        if (path === null) {
          this.releaseBuild(villager);   // can't reach the stockpile
          villager.marker.setVisible(false);
          this.waitThenStep(villager);
          return;
        }
        villager.task = 'Fetching wood';
        villager.path = path;
        const goal = path[path.length - 1];
        villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // starts walking
        return;
      }
      // We're in the stockpile. Is the wood still there? (Someone else
      // might have used it in the meantime.)
      const needed = plan.cost - this.carriedOf(villager, 'wood');
      if (this.stock.wood < needed) {
        this.releaseBuild(villager);
        this.nextAction(villager);
        return;
      }
      this.addStock('wood', -needed);   // the counter and the stacks update
      this.addCarried(villager, 'wood', needed);
    }

    // 2. Got the wood: walk next to the plan and build it (a job).
    const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
    if (path === null) {
      this.releaseBuild(villager);   // can't get there any more
      this.nextAction(villager);     // (the wood goes back to the stockpile)
      return;
    }
    villager.path = path;
    villager.job = { type: plan.job, x: target.x, y: target.y };
    villager.task = JOBS[plan.job].going;
    villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);   // walks there, then starts the job
  },

  // Look for a wall marked to be taken down. Returns true if this villager
  // took it on. It's an ordinary job ('deconstruct', see JOBS): walk next to
  // the wall, then the work bar; finishJob does the rest. A marked wall is
  // "taken" if another villager already has that job, so two villagers never
  // go for the same wall. (A player order replaces the job, which frees it.)
  findDeconstructWork(villager) {
    const free = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // (Walls and doors both: see TAKE_DOWN.)
        const takeDown = TAKE_DOWN[this.map[y][x]];
        const taken = this.villagers.some((v) => v.job && v.job.x === x && v.job.y === y);
        if (takeDown && !taken) {
          free.push({ x: x, y: y, job: takeDown.job });
        }
      }
    }
    // Closest first (as the crow flies). Take the first one we can reach.
    const distance = (w) => Math.abs(w.x - villager.tileX) + Math.abs(w.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const wall of free) {
      const path = this.shortestPath(villager, this.sidesOf(wall.x, wall.y));
      if (path !== null) {
        villager.path = path;
        villager.job = { type: wall.job, x: wall.x, y: wall.y };
        villager.task = JOBS[wall.job].going;
        villager.marker.setPosition(this.tileCenter(wall.x), this.tileCenter(wall.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // walks there, then starts the job
        return true;
      }
    }
    return false;
  },

  // The item a job uses up, or null if it uses none: only planting does (the
  // seed of what it plants, see PLANTS).
  jobSupply(jobType) {
    const plant = JOBS[jobType].plant;
    return plant ? PLANTS[plant].seed : null;
  },

  // Look for a marked tile (gather mode) with work that needs nothing fetched:
  // chop a tree, harvest or clear a bush... Returns true if this villager took
  // one on. What to do comes from the ACTIONS table. It's the ordinary job, so
  // it works exactly like a right-click order (but without the order). A
  // picked bush that's still marked waits until its berries grow back. Like
  // the other work, a mark is "taken" if a villager already has a job on that
  // tile.
  findGatherWork(villager) {
    const free = [];
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      const entry = this.markedEntry(x, y);
      const type = entry && entry.job && !this.jobSupply(entry.job) ? entry.job : null;
      const taken = this.villagers.some((v) => v.job && v.job.x === x && v.job.y === y);
      if (type && !taken) {
        free.push({ type: type, x: x, y: y });
      }
    }
    // Closest first (as the crow flies). Take the first one we can reach.
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const target of free) {
      const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
      if (path !== null) {
        villager.path = path;
        villager.job = { type: target.type, x: target.x, y: target.y };
        villager.task = JOBS[target.type].going;
        villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // walks there, then starts the job
        return true;
      }
    }
    return false;
  },

  // Stop building or planting (the plan or mark stays, so someone else can
  // take it on).
  releaseBuild(villager) {
    villager.buildTarget = null;
    villager.plantTarget = null;
  },

  // ----- PLANTING -----
  // The item the work marked at (x, y) uses up (the seed), or null.
  supplyAt(x, y) {
    const entry = this.markedEntry(x, y);
    return entry && entry.job ? this.jobSupply(entry.job) : null;
  },

  // Look for ground marked for work that uses up an item (Actions: Plant
  // tree). Returns true if this villager took it on. Only if one of the item
  // (a seed) in the stockpile is free: items not yet fetched by other planters
  // are "promised" to them (like wood for builders, see findBuildWork).
  findPlantWork(villager) {
    const free = [];
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      const item = this.supplyAt(x, y);
      const promised = this.villagers.filter((v) =>
        v.plantTarget && this.supplyAt(v.plantTarget.x, v.plantTarget.y) === item && this.carriedOf(v, item) < 1).length;
      const taken = this.villagers.some((v) =>
        (v.plantTarget && v.plantTarget.x === x && v.plantTarget.y === y) || (v.job && v.job.x === x && v.job.y === y));
      if (item && this.stock[item] > promised && !taken) {
        free.push({ x: x, y: y });
      }
    }
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const spot of free) {
      if (this.shortestPath(villager, this.sidesOf(spot.x, spot.y)) !== null) {
        villager.plantTarget = spot;
        this.continuePlant(villager);
        return true;
      }
    }
    return false;
  },

  // The next part of planting: fetch a seed from the stockpile, then walk
  // next to the marked tile and plant it (the 'plant' job). Works like
  // continueBuild, with a seed instead of wood.
  continuePlant(villager) {
    const target = villager.plantTarget;
    const item = this.supplyAt(target.x, target.y);
    // The mark is gone, or something else is there now: give up. (A carried
    // seed goes back to the stockpile through nextAction.)
    if (!item) {
      this.releaseBuild(villager);
      this.nextAction(villager);
      return;
    }
    // 1. No seed yet: fetch one.
    if (this.carriedOf(villager, item) < 1) {
      if (!this.isInStockpile(villager.tileX, villager.tileY)) {
        const path = this.shortestPath(villager, this.stockpileTiles());
        if (path === null) {
          this.releaseBuild(villager);
          villager.marker.setVisible(false);
          this.waitThenStep(villager);
          return;
        }
        villager.task = 'Fetching ' + ITEMS[item].name.toLowerCase();
        villager.path = path;
        const goal = path[path.length - 1];
        villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);
        return;
      }
      if (this.stock[item] < 1) {   // someone else took the last one
        this.releaseBuild(villager);
        this.nextAction(villager);
        return;
      }
      this.addStock(item, -1);
      this.addCarried(villager, item, 1);
    }
    // 2. Got a seed: walk next to the tile and plant it.
    const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
    if (path === null) {
      this.releaseBuild(villager);
      this.nextAction(villager);
      return;
    }
    villager.path = path;
    const jobType = this.markedEntry(target.x, target.y).job;
    villager.job = { type: jobType, x: target.x, y: target.y };
    villager.task = JOBS[jobType].going;
    villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // Go and eat: start eating if we're standing in the stockpile, otherwise
  // walk to the closest stockpile tile. (When we get there, nextAction()
  // asks again, sees we're still hungry, and calls this again to eat.)
  goEat(villager) {
    if (this.isInStockpile(villager.tileX, villager.tileY)) {
      this.startEating(villager);
      return;
    }

    const path = this.shortestPath(villager, this.stockpileTiles());
    if (path === null) {
      // Can't reach the stockpile right now: wander, try again later.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return;
    }

    villager.task = 'Going to eat';
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
  },

  // Eat a meal: show the work bar above the villager and fill it up.
  // It's the same bar and animation as chopping and harvesting, so a new
  // order from the player interrupts eating the same way.
  startEating(villager) {
    villager.task = 'Eating';
    villager.marker.setVisible(false);
    const bar = villager.workBar;
    bar.setPosition(villager.circle.x - 12, villager.circle.y - 16);
    bar.scaleX = 0;
    bar.setVisible(true);

    villager.workTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      duration: EAT_TIME,
      onComplete: () => this.finishEating(villager),
    });
  },

  // The meal is over: use up stored food and fill the villager's food bar.
  finishEating(villager) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);

    // Someone else may have eaten the last of the food while we were
    // eating. Then we don't get a meal.
    if (this.stock.berries > 0) {
      this.addStock('berries', -FOOD_PER_MEAL);   // the UI shows it
      villager.food = 100;   // a full belly
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  },

  // A stopped villager stands still. Every half second they ask "what now?"
  // again, so they notice when they get hungry or are let go. (The timer is
  // kept in waitTimer, so an order or Go can cut it short, like a rest.)
  holdStill(villager) {
    villager.task = 'Stopped';
    villager.marker.setVisible(false);
    villager.waitTimer = this.time.delayedCall(500, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
  },

  // ----- FACING AND EYES -----
  // Turn the villager to face the tile (x, y), seen from where they stand.
  // (Standing on it already: keep facing the same way.)
  faceToward(villager, x, y) {
    const dx = Math.sign(x - villager.tileX);
    const dy = Math.sign(y - villager.tileY);
    if (dx !== 0 || dy !== 0) {
      // Mostly sideways or mostly up/down: eyes only look in 4 directions.
      villager.facing = Math.abs(x - villager.tileX) >= Math.abs(y - villager.tileY)
        ? { dx: dx, dy: 0 } : { dx: 0, dy: dy };
    }
  },

  // Draw the two eyes on the villager's body, looking the way they face.
  // Called every frame (from update), so they follow the body as it moves.
  drawEyes(villager) {
    const g = villager.eyes;
    const f = villager.facing;
    const cx = villager.circle.x + f.dx * 4;   // the eyes sit toward the facing side...
    const cy = villager.circle.y + f.dy * 4;
    const sideX = -f.dy * 3.5;                 // ...side by side, across that direction
    const sideY = f.dx * 3.5;
    g.clear();
    for (const side of [-1, 1]) {
      const ex = cx + side * sideX;
      const ey = cy + side * sideY;
      g.fillStyle(0xffffff);
      g.fillCircle(ex, ey, 2.6);                         // the white of the eye
      g.fillStyle(0x111111);
      g.fillCircle(ex + f.dx * 1.1, ey + f.dy * 1.1, 1.4);   // the pupil, looking ahead
    }
  },

  // Pause for a random 0.5 to 2 seconds, then take a step.
  waitThenStep(villager) {
    villager.task = 'Wandering';   // resting between wander steps
    const waitTime = Phaser.Math.Between(500, 2000);
    // We keep the timer so giveOrder() can cancel the pause.
    villager.waitTimer = this.time.delayedCall(waitTime, () => {
      villager.waitTimer = null;
      this.takeStep(villager);
    });
  },

  // Take ONE step: the next tile of an order if there is one,
  // otherwise a random neighboring grass tile.
  takeStep(villager) {
    if (villager.dead) {
      return;
    }
    let nextTile;
    let duration;

    if (villager.path.length > 0) {
      // Following an order: take the first tile off the front of the path.
      nextTile = villager.path.shift();
      duration = ORDER_STEP_TIME;
    } else {
      // Wandering: keep only steps that land on grass inside the map.
      const goodSteps = DIRECTIONS.filter((d) =>
        this.isWalkable(villager.tileX + d.dx, villager.tileY + d.dy));

      // Boxed in? Just wait and try again later.
      if (goodSteps.length === 0) {
        this.waitThenStep(villager);
        return;
      }

      const step = Phaser.Utils.Array.GetRandom(goodSteps);
      nextTile = { x: villager.tileX + step.dx, y: villager.tileY + step.dy };
      duration = WANDER_STEP_TIME;
    }

    // Starving villagers walk slower: each step takes longer.
    if (this.isStarving(villager)) {
      duration *= STARVING_SLOWDOWN;
    }

    // Turn to face the way they're stepping.
    this.faceToward(villager, nextTile.x, nextTile.y);

    // Remember the new tile, then slide the circle there smoothly (a "tween").
    villager.tileX = nextTile.x;
    villager.tileY = nextTile.y;
    this.tweens.add({
      targets: villager.circle,
      x: this.tileCenter(villager.tileX),
      y: this.tileCenter(villager.tileY),
      duration: duration,
      onComplete: () => this.nextAction(villager),  // step done: what next?
    });
  },


  // ----- JOBS (chopping and harvesting) -------------------------------

  // Start the villager's job: show the bar and fill it up.
  startJob(villager) {
    const job = villager.job;
    const jobInfo = JOBS[job.type];

    // Someone else may have used up this tree or bush already. Then carry on.
    if (!this.isJobTile(job)) {
      villager.job = null;
      this.nextAction(villager);
      return;
    }

    villager.task = jobInfo.doing;   // "Chopping" or "Harvesting"
    this.faceToward(villager, job.x, job.y);   // look at the tree, bush or wall

    // Put the empty bar just above the tree or bush.
    const bar = villager.workBar;
    bar.setPosition(this.tileCenter(job.x) - 12, job.y * TILE_SIZE - 3);
    bar.scaleX = 0;
    bar.setVisible(true);

    // Fill the bar over the job's duration. When it's full, the job is done.
    villager.workTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      // Starving villagers work slower too.
      duration: this.isStarving(villager) ? jobInfo.duration * STARVING_SLOWDOWN : jobInfo.duration,
      onComplete: () => this.finishJob(villager),
    });
  },

  // The bar is full: the job is done.
  finishJob(villager) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);
    const job = villager.job;
    villager.job = null;

    // Only if the tree or bush is still there (two villagers might have
    // been sent to the same one, and only the first one gets it).
    if (job.type === 'tend') {
      // Bandage the patient (if they're still bleeding and still close by).
      const patient = this.villagers.find((p) => p.id === job.patientId);
      if (patient && !patient.dead && patient.bleeding
          && Math.abs(patient.tileX - villager.tileX) + Math.abs(patient.tileY - villager.tileY) <= 2) {
        patient.bleeding = false;
        patient.bandaged = true;
        this.heal(patient, WOUND.tendHeal);
        this.floatText(patient, 'bandaged', '#7bed9f');
      }
    } else if (this.isJobTile(job)) {
      if (job.type === 'uproot') {
        // The bush is dug up for good. Any berries on it aren't wasted.
        if (this.isTile(job.x, job.y, 'bush')) {
          this.addCarried(villager, 'berries', this.berriesPerBush());
        }
        this.map[job.y][job.x] = 'grass';      // open ground: a wall can go here now
        this.clearGatherMark(job.x, job.y);
      } else if (job.type === 'chop') {
        this.map[job.y][job.x] = 'grass';      // the tree is gone: now it's grass
        this.addCarried(villager, 'wood', WOOD_PER_TREE); // ...and the villager carries the wood
        if (Math.random() < SEED_DROP_CHANCE) {
          this.addCarried(villager, 'treeSeeds', 1);   // sometimes the tree drops a seed too
        }
        this.clearGatherMark(job.x, job.y);    // done: no longer marked (gather mode)
      } else if (JOBS[job.type].plant) {
        // The seed goes in the ground: a sapling that grows into a tree (or
        // whatever the job plants, see PLANTS).
        const plant = PLANTS[JOBS[job.type].plant];
        this.map[job.y][job.x] = plant.sapling;
        this.addCarried(villager, plant.seed, -1);
        villager.plantTarget = null;
        this.growLater(job.x, job.y, JOBS[job.type].plant);
        this.clearGatherMark(job.x, job.y);
      } else if (job.type === 'harvest') {
        this.map[job.y][job.x] = 'emptyBush';  // the bush stays, the berries are gone
        this.addCarried(villager, 'berries', this.berriesPerBush()); // ...and now the villager carries them
        this.regrowLater(job.x, job.y);
        this.clearGatherMark(job.x, job.y);    // harvested once: the mark goes away
      } else if (BUILD_PLANS[JOBS[job.type].tile]) {
        // A wall or a door: the plan becomes the real thing...
        const plan = BUILD_PLANS[JOBS[job.type].tile];
        this.map[job.y][job.x] = plan.becomes;
        this.addCarried(villager, 'wood', -plan.cost);   // ...using up the wood they carried
      } else if (TAKE_DOWN[JOBS[job.type].tile]) {
        // A wall or a door taken down: open ground again...
        this.map[job.y][job.x] = 'grass';
        this.addCarried(villager, 'wood', TAKE_DOWN[JOBS[job.type].tile].refund);   // ...and some wood back
      }
      this.drawMap();   // the map changed, so repaint it
    }
    if (BUILD_PLANS[JOBS[job.type].tile]) {
      this.releaseBuild(villager);   // done (or the plan was removed)
    }

    // What next? If they're carrying berries or wood, that means the stockpile.
    this.nextAction(villager);
  },

  // Is the right thing still on the job's tile (its JOBS tile, or its "also" tile)?
  isJobTile(job) {
    const info = JOBS[job.type];
    if (info.patient) {
      // Tending: the patient must still be alive and bleeding.
      return this.villagers.some((p) => p.id === job.patientId && !p.dead && p.bleeding);
    }
    return this.isTile(job.x, job.y, info.tile) || (info.also !== undefined && this.isTile(job.x, job.y, info.also));
  },

  // Stop the job's animation and hide the bar.
  stopWorkBar(villager) {
    if (villager.workTween) {
      villager.workTween.stop();
      villager.workTween = null;
    }
    villager.workBar.setVisible(false);
  },
});
