// building.js - part of Historia (see DESIGN.md for how the files fit together).
//  Building: building plans and taking things down. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- BUILDING -----
  // Where the building plans are, and the buildings marked to take down:
  // this.buildTiles = { plans: [{ x, y }], takeDown: [{ x, y }] }. Worked out
  // whenever the map changes (from drawMap), so idle villagers looking for
  // work don't each go through the whole map.
  findBuildTiles() {
    this.buildTiles = { plans: [], takeDown: [] };
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const kind = this.map[y][x];
        if (BUILD_PLANS[kind]) {
          this.buildTiles.plans.push({ x: x, y: y });
        } else if (TAKE_DOWN[kind]) {
          this.buildTiles.takeDown.push({ x: x, y: y });
        }
      }
    }
  },

  // What plans cost in this place and year ("costIn" in TILES: wood walls cost
  // more where trees are few). At the start, and each day in case a year with
  // another cost has come; tell: then the player hears about it.
  updateBuildCosts(tell) {
    for (const plan of Object.values(BUILD_PLANS)) {
      if (!plan.costIn) {
        continue;
      }
      const early = this.calendar.year < placeValue(plan.costFrom, this.placeKey);
      const cost = (!early && plan.costIn[this.placeKey]) || plan.usualCost;
      if (cost === plan.cost) {
        continue;
      }
      const dearer = cost > plan.cost;
      plan.cost = cost;
      if (tell) {
        this.registry.set('buildCosts', this.calendar.year);   // (the Build panel shows them)
        if (dearer) {
          this.alert('Good timber is getting scarce: a ' + TILES[plan.becomes].build.label.toLowerCase() + ' now needs ' + cost + ' ' +
            ITEMS[plan.item || 'wood'].unit + '.', null, ALERTS.warning);
        }
      }
    }
  },

  // Wood, stone... in the stockpile already promised to builders who haven't
  // fetched it yet, and wood to those fetching it for a fire: { wood: 15 }.
  // except (optional): { x, y }, a plan whose own builder doesn't count.
  promisedMaterials(except) {
    const promised = {};
    for (const v of this.villagers) {
      if (v.craftTarget && v.craftTarget.fuel && !v.craftTarget.took) {
        promised.wood = (promised.wood || 0) + v.craftTarget.n;
      }
      if (v.buildTarget && !(except && v.buildTarget.x === except.x && v.buildTarget.y === except.y)) {
        const cost = this.planCost(v.buildTarget.x, v.buildTarget.y);
        const item = this.planItem(v.buildTarget.x, v.buildTarget.y);
        if (this.carriedOf(v, item) < cost) {
          promised[item] = (promised[item] || 0) + cost;
        }
      }
    }
    return promised;
  },

  // Look for a wall blueprint to build. Returns true if this villager took
  // one on. Only if there's wood (or stone, see "item" on the plan) in the
  // stockpile for it: every builder who hasn't fetched theirs yet has their
  // plan's cost "promised" to them. What this villager carries counts too
  // (they only fetch the rest). With onlyItem: only plans built from that
  // item, and only if they carry some (see useCarried in jobs.js).
  findBuildWork(villager, onlyItem) {
    if (this.buildTiles.plans.length === 0) {
      return false;
    }
    const promised = this.promisedMaterials();

    // Every plan (wall, door, or wall-to-door; see BUILD_PLANS) that nobody
    // else is building yet, and that what's left over can pay for...
    const free = [];
    const claimed = this.claimedTiles(villager);
    for (const { x, y } of this.buildTiles.plans) {
      const plan = BUILD_PLANS[this.map[y][x]];
      if (!plan) {
        continue;
      }
      const item = plan.item || 'wood';
      if (onlyItem && item !== onlyItem) {
        continue;
      }
      const carried = this.carriedOf(villager, item);
      if (!claimed.has(x + ',' + y) && (carried >= plan.cost || this.stock[item] >= (promised[item] || 0) + plan.cost - carried)) {
        free.push({ x: x, y: y });
      }
    }
    // ...the numbered ones first (see BUILD ORDER below), lowest number
    // first, then the closest (as the crow flies). Take the first one we
    // can reach.
    const order = {};
    this.buildOrderNow().forEach((t, i) => { order[t.x + ',' + t.y] = i + 1; });
    const number = (b) => order[b.x + ',' + b.y] || Infinity;
    const distance = (b) => Math.abs(b.x - villager.tileX) + Math.abs(b.y - villager.tileY);
    free.sort((a, b) => (number(a) - number(b)) || (distance(a) - distance(b)));
    for (const blueprint of free) {
      if (this.shortestPath(villager, this.sidesOf(blueprint.x, blueprint.y)) !== null) {
        villager.buildTarget = blueprint;
        this.continueBuild(villager);
        return true;
      }
    }
    return false;
  },

  // ----- BUILD ORDER -----
  // The player can number plans (Shift + click in build mode) to have them
  // built first, in that order: this.buildOrder, a list of { x, y }, number
  // 1 first (saved). Builders take the lowest number they can pay for and
  // reach (see findBuildWork); Build comes before most work in WORK.

  // The numbered plans, leaving out any built or taken back since.
  buildOrderNow() {
    this.buildOrder = this.buildOrder.filter((t) => BUILD_PLANS[this.map[t.y][t.x]]);
    return this.buildOrder;
  },

  // The number of the plan at (x, y) (1 = built first), or 0 if it has none.
  buildNumber(x, y) {
    return this.buildOrderNow().findIndex((t) => t.x === x && t.y === y) + 1;
  },

  // Shift + click in build mode: the plan at (x, y) gets the next number,
  // or, if it has one, loses it (the ones after it move up). Returns false
  // if there's no plan there.
  toggleBuildOrder(x, y) {
    if (!BUILD_PLANS[this.map[y][x]]) {
      return false;
    }
    const list = this.buildOrderNow();
    const i = list.findIndex((t) => t.x === x && t.y === y);
    if (i >= 0) {
      list.splice(i, 1);
    } else {
      list.push({ x: x, y: y });
    }
    playSound(this, 'place');
    this.drawBuildOrder();
    return true;
  },

  // The numbers on the plans: one small label each (made as needed and
  // reused; see drawMap, which calls this whenever the map changes).
  drawBuildOrder() {
    const list = this.buildOrderNow();
    const labels = this.buildOrderLabels;
    while (labels.length < list.length) {
      labels.push(this.add.text(0, 0, '', mapStyle('body', { color: '#f9c22b' })).setOrigin(0.5, 0.5).setDepth(4.6));   // (over the plans, under the villagers)
    }
    labels.forEach((label, i) => {
      const t = list[i];
      label.setVisible(t !== undefined);
      if (t) {
        label.setText(String(i + 1)).setPosition(this.tileCenter(t.x), this.tileCenter(t.y));
      }
    });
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

    // 1. Not enough wood (or stone...) yet: fetch it from the stockpile.
    const item = plan.item || 'wood';
    if (this.carriedOf(villager, item) < plan.cost) {
      if (!this.isAtStock(villager, item)) {
        const path = this.shortestPath(villager, this.stockTiles(item));   // (where it lies, see stockpile.js)
        if (path === null) {
          this.releaseBuild(villager);   // can't reach the stockpile
          villager.marker.setVisible(false);
          this.waitThenStep(villager, 'can\'t reach the stockpile');
          return;
        }
        villager.task = 'Fetching ' + ITEMS[item].unit;
        villager.path = path;
        const goal = path[path.length - 1];
        villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // starts walking
        return;
      }
      // We're in the stockpile. Is it still there? (Someone else might have
      // used it in the meantime.)
      const needed = plan.cost - this.carriedOf(villager, item);
      if (this.stock[item] < needed) {
        this.releaseBuild(villager);
        this.nextAction(villager);
        return;
      }
      this.addStock(item, -needed);   // the counter and the stacks update
      this.addCarried(villager, item, needed);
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
    const targets = [];
    for (const { x, y } of this.buildTiles.takeDown) {
      // (Walls, doors, beds...: see TAKE_DOWN.)
      const takeDown = TAKE_DOWN[this.map[y][x]];
      if (takeDown) {
        targets.push({ type: takeDown.job, x: x, y: y });
      }
    }
    return this.takeClosestJob(villager, targets);
  },

  // Stop building, planting, hunting or herding (the plan or mark stays, so someone
  // else can take it on).
  releaseBuild(villager) {
    villager.buildTarget = null;
    villager.plantTarget = null;
    villager.craftTarget = null;   // (what they fetched for it goes back to the stockpile)
    this.dropHunt(villager);       // (see hunting.js)
    this.dropHerding(villager);    // (see herding.js)
    this.dropBody(villager);       // a burial: the body they carry is put down (see burial.js)
  },
});
