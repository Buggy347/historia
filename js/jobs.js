// jobs.js - part of Historia (see DESIGN.md for how the files fit together).
//  Jobs: carrying and delivering, gathering, planting, and starting and
//  finishing a job (startJob, finishJob). (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- JOBS -----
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

  // How much the villager carries, all items together (see CARRY.limit).
  carriedTotal(villager) {
    return ITEM_ORDER.reduce((sum, item) => sum + Math.max(0, this.carriedOf(villager, item)), 0);
  },

  // May this villager do work of this group (a key of JOB_GROUPS, like
  // 'gather') on their own right now? Not on strike; one of their own jobs
  // (see hasJob in work.js), or a job nobody able has. (The same rules as findWork.)
  mayDoGroup(villager, group) {
    if (this.onStrike(villager)) {
      return false;
    }
    return !group || this.hasJob(villager, group) || !this.isCovered(group);
  },

  // ----- CARRYING (fewer trips to the stockpile, see CARRY) -----
  // A villager with something in their hands and no orders: use it for the
  // next job (seed for a field, wood for a plan), or keep gathering close by
  // while their hands aren't full, or bring it all to the stockpile. Not when
  // they're hungry, cold, tired or in a mood break: then straight to the
  // stockpile. Returns false if the stockpile can't be reached, so nextAction
  // goes on to eating, warming up and sleeping. (A child only goes on picking
  // close by, up to CHORES.carry, and not when there's a class to go to.)
  carryOn(villager) {
    const urgent = (villager.food < HUNGRY_AT && this.eatableFood() > 0) || this.wantsWarmth(villager) ||
      this.wantsSleep(villager) || villager.moodBreak;
    if (!urgent && this.doesChores(villager) && !this.wantsGathering(villager) && !this.classFor(villager) &&
        this.carriedTotal(villager) < CHORES.carry && this.findGatherWork(villager, CARRY.nearby)) {
      return true;
    }
    if (!urgent && !this.noWork(villager) && !this.wantsGathering(villager)) {   // (off to a feast: just put it away)
      if (this.useCarried(villager)) {
        return true;
      }
      if (this.carriedTotal(villager) < CARRY.limit && this.keepGathering(villager)) {
        return true;
      }
    }
    return this.deliverGoods(villager);
  },

  // Use what the villager carries for the next job, before taking it to the
  // stockpile: seeds for a field or ground marked for planting, wood or stone
  // for a building plan. Returns true if they took a job on.
  // (Not for mills, ovens or hearths yet: they fetch from the stockpile.)
  useCarried(villager) {
    const keys = Object.keys(this.fields).concat(Object.keys(this.gatherMarks));
    for (const item of ITEM_ORDER) {
      if (this.carriedOf(villager, item) < 1) {
        continue;
      }
      // Seed: a tile that needs it (a field: farm work; marked ground: gather).
      if (this.takeClosestPlanting(villager, keys, item)) {
        return true;
      }
      // Wood, stone...: a plan built from it.
      if (this.mayDoGroup(villager, 'build') && this.findBuildWork(villager, item)) {
        return true;
      }
    }
    return false;
  },

  // Gathering or reaping close by (within CARRY.nearby tiles): marked trees,
  // bushes, rocks and animals, livestock with something to collect, and ripe fields. Returns true if they took one on.
  keepGathering(villager) {
    const near = (x, y) => Math.abs(x - villager.tileX) + Math.abs(y - villager.tileY) <= CARRY.nearby;
    const targets = [];
    // Marked animals close by (see hunting.js): a Hunter first, others last.
    const hunt = () => this.mayDoGroup(villager, 'hunt') && this.findHuntWork(villager, CARRY.nearby);
    if (villager.trade === 'hunt' && hunt()) {
      return true;
    }
    // The same for the village's own animals (see herding.js): a Herder goes on to the next one.
    const herd = () => this.mayDoGroup(villager, 'herd') && this.findHerdWork(villager, CARRY.nearby);
    if (villager.trade === 'herd' && herd()) {
      return true;
    }
    if (this.mayDoGroup(villager, 'gather')) {
      for (const key of Object.keys(this.gatherMarks)) {
        const [x, y] = key.split(',').map(Number);
        const entry = this.markedEntry(x, y);
        if (near(x, y) && entry && entry.job && !this.jobSupply(entry.job)) {
          targets.push({ type: entry.job, x: x, y: y });
        }
      }
    }
    if (this.mayDoGroup(villager, 'farm')) {
      for (const key of Object.keys(this.fields)) {
        const [x, y] = key.split(',').map(Number);
        if (near(x, y) && this.canReap(x, y)) {
          targets.push({ type: 'reap', x: x, y: y });
        }
      }
    }
    return (targets.length > 0 && this.takeClosestJob(villager, targets)) ||
      (villager.trade !== 'herd' && herd()) || (villager.trade !== 'hunt' && hunt());
  },

  // Look for work, in the order of the WORK table. Returns true if this
  // villager took some on (the first finder that has something wins).
  // First everyone's work (no "group") and their main job, then their side
  // jobs (see work.js); with the Trades policy's workOrder 'any' all of those
  // together, the most needed first. Last, jobs that nobody able has (they
  // cover for them, slowly). Work that never runs out ("endless": research)
  // waits until after that, unless it's their main job. (Orders don't come
  // through here, so they're always obeyed.)
  findWork(villager) {
    // (On strike, or while the village gathers: only what's marked
    // duringStrike, see politics.js and gathering.js.)
    const striking = this.onStrike(villager) || this.wantsGathering(villager);
    const tryWork = (list) => list.some((work) => (work.duringStrike || !striking) &&
      (!work.group || this.tradeUnlocked(work.group)) && this[work.find](villager));
    if (this.isNight() && this.isNightGuard(villager)) {
      return tryWork(WORK.filter((work) => !work.group || work.group === 'guard'));   // (the night watch, see raids.js)
    }
    const main = (work) => !work.group || work.group === villager.trade;
    const helps = this.activeHelps(villager);
    const side = (work) => helps.includes(work.group);
    const inOrder = this.workOrder() === 'any'
      ? tryWork(WORK.filter((work) => main(work) || (side(work) && !work.endless)))
      : tryWork(WORK.filter(main)) || tryWork(WORK.filter((work) => side(work) && !work.endless));
    return inOrder ||
      tryWork(WORK.filter((work) => !main(work) && !side(work) &&
        !TRADES[work.group].optional && !this.isCovered(work.group))) ||
      tryWork(WORK.filter((work) => side(work) && work.endless));
  },

  // Bring everything carried to the stockpile: put down what this tile takes
  // (see canStoreAt in stockpile.js), and walk on to an area for the rest. If
  // no such area can be reached, any stockpile tile will do. Returns false if
  // the stockpile can't be reached (then nothing is done here, and the
  // player is told once).
  deliverGoods(villager) {
    const held = () => ITEM_ORDER.filter((item) => this.carriedOf(villager, item) > 0);
    // (The registry tells the UI and redraws the stacks.)
    const putDown = (items) => {
      for (const item of items) {
        this.addStock(item, this.carriedOf(villager, item));
        delete villager.carried[item];
      }
    };
    const inside = this.isInStockpile(villager.tileX, villager.tileY);
    if (inside) {
      putDown(held().filter((item) => this.canStoreAt(item, villager.tileX, villager.tileY)));
    }
    let path = null;
    for (const item of held()) {
      const way = this.shortestPath(villager, this.storeTiles(item));
      if (way !== null && way.length > 0) {
        path = way;
        break;
      }
    }
    if (inside && path === null) {
      // Nothing left to carry, or nowhere better for it: all of it stays here.
      putDown(held());
      villager.carried = {};
      villager.stuckAlerted = false;
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return true;
    }

    path = path || this.shortestPath(villager, this.stockpileTiles());
    if (path === null) {
      // Can't reach the stockpile right now (walled in?): the caller goes
      // on (eat, warm up, sleep, wander) and we try again after the next step.
      this.noteStuck(villager);
      return false;
    }
    villager.stuckAlerted = false;

    // Walk there. Show the marker on the stockpile tile we're heading to.
    villager.task = 'Carrying ' + held().map((item) => ITEMS[item].unit).join(' and ');
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // Can't reach the stockpile: tell the player, once until they can again
  // (stuckAlerted, not saved).
  noteStuck(villager) {
    if (villager.stuckAlerted) {
      return;
    }
    villager.stuckAlerted = true;
    this.alert(this.stockpileTiles().length > 0
      ? villager.name + " can't reach the stockpile"
      : villager.name + ' has nowhere to put things: draw a stockpile (Z)', villager, ALERTS.warning);
  },

  // The tiles other villagers (not "villager") have claimed, as a set of
  // "x,y" keys: the tile of their job, and the plan they build or the tile
  // they plant (also while still fetching for it). Every "is someone already
  // on it?" check asks this, so they all agree. Worked out once per search.
  claimedTiles(villager) {
    const claimed = new Set();
    for (const v of this.villagers) {
      if (v === villager) {
        continue;
      }
      for (const t of [v.job, v.buildTarget, v.plantTarget]) {
        if (t) {
          claimed.add(t.x + ',' + t.y);
        }
      }
    }
    return claimed;
  },

  // Of a list of jobs on tiles, like [{ type: 'chop', x: 5, y: 3 }], take the
  // closest one (as the crow flies) that no other villager has claimed (see
  // claimedTiles) and that we can walk next to. Returns true if this villager
  // took one on: they walk there, then start the job (see JOBS).
  takeClosestJob(villager, targets) {
    const claimed = this.claimedTiles(villager);
    const free = targets.filter((t) => !claimed.has(t.x + ',' + t.y));
    const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
    free.sort((a, b) => distance(a) - distance(b));
    for (const target of free) {
      const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
      if (path !== null) {
        villager.path = path;
        // The job: its type and tile, plus anything else the target says
        // (a book's item, the time it takes...).
        villager.job = { ...target };
        villager.task = JOBS[target.type].going;
        villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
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
  // tile. A child only takes the jobs marked "children" in JOBS (berries).
  // within (optional): only marks at most this many tiles away.
  findGatherWork(villager, within = Infinity) {
    const child = this.isChild(villager);
    const targets = [];
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      const entry = this.markedEntry(x, y);
      const type = entry && entry.job && !this.jobSupply(entry.job) ? entry.job : null;
      const near = Math.abs(x - villager.tileX) + Math.abs(y - villager.tileY) <= within;
      if (type && near && (!child || JOBS[type].children)) {
        targets.push({ type: type, x: x, y: y });
      }
    }
    return this.takeClosestJob(villager, targets);
  },

  // The work at (x, y) that uses up an item: { job, item }, or null. That's a
  // field waiting to be sown (see farming.js), or ground marked in the
  // Actions panel for a job that uses a seed (Plant tree).
  plantWorkAt(x, y) {
    if (this.canSow(x, y)) {
      return { job: 'sow', item: CROPS[this.fields[x + ',' + y].crop].seed };
    }
    const entry = this.markedEntry(x, y);
    const item = entry && entry.job ? this.jobSupply(entry.job) : null;
    return item ? { job: entry.job, item: item } : null;
  },

  // The item the work at (x, y) uses up (the seed), or null.
  supplyAt(x, y) {
    const work = this.plantWorkAt(x, y);
    return work ? work.item : null;
  },

  // Look for ground marked for work that uses up an item (Actions: Plant
  // tree). Returns true if this villager took it on.
  findPlantWork(villager) {
    return this.takeClosestPlanting(villager, Object.keys(this.gatherMarks));
  },

  // Of some tiles ("x,y" keys), take the closest one with work that uses up
  // an item (planting a tree, sowing a field). Only if one of the item (a
  // seed) in the stockpile is free: items not yet fetched by other planters
  // are "promised" to them (like wood for builders, see findBuildWork).
  // With carriedItem: only tiles that need that item, which the villager
  // already carries (see useCarried), so the stockpile doesn't matter; the
  // Trades policy and strikes are checked here (a field is farm work, marked
  // ground gather work).
  takeClosestPlanting(villager, keys, carriedItem) {
    const free = [];
    const claimed = this.claimedTiles(villager);
    for (const key of keys) {
      const [x, y] = key.split(',').map(Number);
      const item = this.supplyAt(x, y);
      if (!item || (carriedItem && (item !== carriedItem ||
          !this.mayDoGroup(villager, this.canSow(x, y) ? 'farm' : 'gather')))) {
        continue;
      }
      if (!claimed.has(key) && (carriedItem || this.stock[item] > this.promisedSeed(item, villager))) {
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

  // How many of a seed in the stockpile other planters (not "villager") will
  // still fetch: one each, for those who have none in hand yet.
  promisedSeed(item, villager) {
    return this.villagers.filter((v) => v !== villager && v.plantTarget &&
      this.supplyAt(v.plantTarget.x, v.plantTarget.y) === item && this.carriedOf(v, item) < 1).length;
  },

  // How many tiles still need this seed (fields to sow, ground marked for
  // planting) that nobody else is going to.
  tilesWantingSeed(item, villager) {
    let count = 0;
    const claimed = this.claimedTiles(villager);
    for (const key of Object.keys(this.fields).concat(Object.keys(this.gatherMarks))) {
      const [x, y] = key.split(',').map(Number);
      if (this.supplyAt(x, y) === item && !claimed.has(key)) {
        count++;
      }
    }
    return count;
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
      if (!this.isAtStock(villager, item)) {
        const path = this.shortestPath(villager, this.stockTiles(item));
        if (path === null) {
          this.releaseBuild(villager);
          villager.marker.setVisible(false);
          this.waitThenStep(villager, 'can\'t reach the stockpile');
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
      // A handful at once (see CARRY.seeds): no more than the stockpile can
      // spare after other planters, the tiles that still need it, and room
      // in their hands. At least one. (The rest go to the next tiles, see
      // useCarried; any left over back to the stockpile.)
      const n = Math.max(1, Math.min(CARRY.seeds, CARRY.limit - this.carriedTotal(villager),
        this.stock[item] - this.promisedSeed(item, villager), this.tilesWantingSeed(item, villager)));
      const take = Math.min(n, this.stock[item]);
      this.addStock(item, -take);
      this.addCarried(villager, item, take);
    }
    // 2. Got a seed: walk next to the tile and plant it.
    const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
    if (path === null) {
      this.releaseBuild(villager);
      this.nextAction(villager);
      return;
    }
    villager.path = path;
    const jobType = this.plantWorkAt(target.x, target.y).job;
    villager.job = { type: jobType, x: target.x, y: target.y };
    villager.task = JOBS[jobType].going;
    villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // Start the villager's job: show the bar and fill it up.
  startJob(villager) {
    const job = villager.job;
    const jobInfo = JOBS[job.type];
    if (job.type === 'trade') {
      this.arriveToTrade(villager);   // next to the merchant (see merchants.js)
      return;
    }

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
      // Starving and exhausted villagers work slower too.
      // (And stability: in a stable village everyone works faster, in unrest
      // slower; and policies, see politics.js.)
      // (A job can bring its own time, like writing a book: see RECORDS.)
      duration: (job.duration || jobInfo.duration) * (this.isStarving(villager) ? STARVING_SLOWDOWN : 1) *
        (this.isExhausted(villager) ? SLEEP.exhaustedSlowdown : 1) * this.stabilityWorkFactor() *
        this.weatherWorkFactor(villager, jobInfo) *   // (heavy rain or snow: slower outdoors, see calendar.js)
        this.traitFactor(villager, 'work') *   // (hard-working: faster, see TRAITS)
        this.workTimeFactor(villager, jobInfo) *   // (main job and calling: faster, not their job: slower, see work.js)
        (jobInfo.group ? this.villageFactor(factorGroup(jobInfo.group)) : 1),   // (building faster... see JOB_GROUPS)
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
        this.heal(patient, WOUND.tendHeal * (villager.trade === 'heal' ? HOSPITAL.healerTend : 1));   // (a Healer's bandage heals more)
        this.floatText(patient, 'bandaged', '#91db69');
      }
    } else if (JOBS[job.type].learner) {
      // A lesson: the learner gets its points (see research.js).
      if (this.isJobTile(job)) {
        this.finishLesson(villager, job);
      }
    } else if (JOBS[job.type].research) {
      // A research session at the table: points for one of the village's projects
      // (see research.js). The map doesn't change, so no redraw.
      if (this.isJobTile(job)) {
        this.finishResearch(villager, job);
      }
    } else if (this.isJobTile(job)) {
      if (JOBS[job.type].done) {
        // A job with its own finishing method (plow, sow, reap: see farming.js).
        this[JOBS[job.type].done](villager, job);
      } else if (job.type === 'uproot') {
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
        // (They grow back next summer, see regrowBerries.)
        this.clearGatherMark(job.x, job.y);    // harvested once: the mark goes away
      } else if (BUILD_PLANS[JOBS[job.type].tile]) {
        // A wall or a door: the plan becomes the real thing...
        const plan = BUILD_PLANS[JOBS[job.type].tile];
        this.map[job.y][job.x] = plan.becomes;
        const item = plan.item || 'wood';
        this.addCarried(villager, item, -Math.min(plan.cost, this.carriedOf(villager, item)));   // ...using up the wood (or stone) they carried
        // (Never more than they have: the cost may have gone up while they built, see updateBuildCosts.)
        this.noteBuilt(plan.becomes);   // the first of its kind goes into the chronicle
        if (plan.giveBack) {
          this.addCarried(villager, plan.giveBack.item, plan.giveBack.amount);   // a door in a stone wall: some stone back
        }
      } else if (TAKE_DOWN[JOBS[job.type].tile]) {
        // A wall or a door taken down: open ground again...
        const takeDown = TAKE_DOWN[JOBS[job.type].tile];
        this.map[job.y][job.x] = 'grass';
        this.addCarried(villager, takeDown.item || 'wood', takeDown.refund);   // ...and some wood (or stone) back
      }
      if (!JOBS[job.type].sameMap) {
        this.drawMap();   // the map changed, so repaint it
      }
    }
    if (BUILD_PLANS[JOBS[job.type].tile]) {
      this.releaseBuild(villager);   // done (or the plan was removed)
    }

    // What next? If they're carrying berries or wood, that means the stockpile.
    this.nextAction(villager);
  },

  // Healing herbs picked (the 'pickHerbs' job): the plant is gone, and new
  // ones come up somewhere else next spring (see growHerbs).
  finishPickHerbs(villager, job) {
    this.map[job.y][job.x] = 'grass';
    this.addCarried(villager, 'herbs', HERBS.perPlant);
    this.clearGatherMark(job.x, job.y);
  },

  // A rock broken up (the 'mine' job, see finishJob): open ground, and the
  // villager carries what it gave (its "mined" in TILES: stone, and iron ore
  // from an ore rock) to the stockpile (see nextAction).
  finishMine(villager, job) {
    const mined = TILES[this.map[job.y][job.x]].mined || {};
    this.map[job.y][job.x] = 'grass';
    for (const [item, amount] of Object.entries(mined)) {
      const n = Array.isArray(amount) ? Phaser.Math.Between(amount[0], amount[1]) : amount;
      this.addCarried(villager, item, n);
      if (item !== 'stone') {
        this.floatText(villager, '+' + n + ' ' + ITEMS[item].unit, '#c7dcd0');
      }
    }
    this.clearGatherMark(job.x, job.y);
  },

  // Is the right thing still on the job's tile (its JOBS tile, or its "also" tile)?
  isJobTile(job) {
    const info = JOBS[job.type];
    if (info.patient) {
      // Tending: the patient must still be alive and bleeding.
      return this.villagers.some((p) => p.id === job.patientId && !p.dead && p.bleeding);
    }
    if (info.learner) {
      // Teaching: the learner must still be alive and not know it yet (see research.js).
      return this.villagers.some((l) => l.id === job.learnerId && !l.dead && !l.knows.includes(job.tech));
    }
    if (info.check && !this[info.check](job.x, job.y, job)) {
      return false;   // the job's own check says no (a field that's no longer ripe...)
    }
    if (info.check && !info.tile) {
      return true;    // a job with only a check (reading, see research.js): the check decides
    }
    return this.isTile(job.x, job.y, info.tile) || [].concat(info.also || []).some((t) => this.isTile(job.x, job.y, t));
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
