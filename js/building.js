// building.js - part of Historia (see DESIGN.md for how the files fit together).
//  Building: building plans and taking things down. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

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
    const targets = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // (Walls, doors, beds...: see TAKE_DOWN.)
        const takeDown = TAKE_DOWN[this.map[y][x]];
        if (takeDown) {
          targets.push({ type: takeDown.job, x: x, y: y });
        }
      }
    }
    return this.takeClosestJob(villager, targets);
  },

  // Stop building or planting (the plan or mark stays, so someone else can
  // take it on).
  releaseBuild(villager) {
    villager.buildTarget = null;
    villager.plantTarget = null;
    villager.craftTarget = null;   // (what they fetched for it goes back to the stockpile)
  },
});
