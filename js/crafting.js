// crafting.js - part of Historia (see DESIGN.md for how the files fit together).
//  Making things at work stations (RECIPES in data/recipes.js): grinding
//  grain into flour at a mill, baking bread in an oven, cooking. Idle villagers do it
//  while the village has less than the stock target. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // The stock targets, one per recipe: { flour: 10, bread: 20 }. A new game
  // (or an older save) starts with each recipe's "keep".
  makeCrafting(save) {
    this.craftKeep = {};
    for (const [key, r] of Object.entries(RECIPES)) {
      const saved = save && save.craftKeep ? save.craftKeep[key] : undefined;
      this.craftKeep[key] = typeof saved === 'number' ? saved : r.keep;
    }
    this.registry.set('craftKeep', { ...this.craftKeep });
  },

  // Is this recipe made in the village's place ("places" in RECIPES)?
  isMadeHere(key) {
    return placeSeverity(RECIPES[key], this.placeKey) > 0;
  },

  // Change a recipe's stock target by "change" (the Production panel's + and −).
  changeCraftKeep(key, change) {
    this.craftKeep[key] = Math.max(0, this.craftKeep[key] + change);
    this.registry.set('craftKeep', { ...this.craftKeep });
  },

  // How much of a recipe's item the village has or will soon have: in the
  // stockpile, carried, held as a weapon, and batches being made.
  craftAmount(key) {
    let amount = this.stock[key] || 0;
    for (const v of this.villagers) {
      if (!v.dead) {
        amount += this.carriedOf(v, key) + this.heldOf(v, key);
        if (v.craftTarget && v.craftTarget.recipe === key) {
          amount += RECIPES[key].makes;
        }
      }
    }
    return amount;
  },

  // 1 if this villager holds the item as their weapon (a spear), else 0.
  heldOf(v, item) {
    return ITEMS[item] && ITEMS[item].weapon && v.weapon === item ? 1 : 0;
  },

  // How many of an item villagers hold as their weapon.
  heldCount(item) {
    return this.villagers.reduce((sum, v) => sum + (v.dead ? 0 : this.heldOf(v, item)), 0);
  },

  // How much of an item the stockpile can spare: not the seed kept back
  // for the fields (see seedNeeds in farming.js).
  spareOf(item, needs) {
    return Math.max(0, (this.stock[item] || 0) - (needs[item] || 0));
  },

  // The items one "uses" line of a recipe can be: [item], the whole group, or
  // any raw food (spoiling: only what spoils). Raw food leaves out grain
  // while the village can bake: bread makes more of it.
  usesItems(use) {
    if (use.raw) {
      const baking = this.canBake();
      return FOOD_ITEMS.filter((item) => !ITEMS[item].safe && (!use.spoiling || ITEMS[item].spoils > 0) &&
        !(baking && ITEMS[item].group === 'grain'));
    }
    return use.group ? itemsInGroup(use.group) : [use.item];
  },

  // Does the village bake bread: a mill, an oven, and a bread target above 0?
  canBake() {
    const has = (kind) => !!this.tilesByKind && (this.tilesByKind[kind] || []).length > 0;
    return has('mill') && has('oven') && this.craftKeep.bread > 0;
  },

  // Is everything a recipe uses in the stockpile, to spare?
  hasCraftInputs(recipe) {
    const needs = this.seedNeeds();
    return recipe.uses.every((use) =>
      this.usesItems(use).reduce((sum, item) => sum + this.spareOf(item, needs), 0) >= use.n);
  },

  // Why a recipe isn't being made though there's less than its stock target:
  // a few words for the Production panel ("no oven", "no grain"), or '' if
  // nothing is in the way. (Not for a tech that's missing: the panel says that.)
  whyNotMade(key) {
    const recipe = RECIPES[key];
    if (!this.isUnlocked(recipe.tech) || this.craftAmount(key) >= this.craftKeep[key]) {
      return '';
    }
    const stations = recipeStations(recipe);
    if (!stations.some((kind) => this.tilesByKind && (this.tilesByKind[kind] || []).length > 0)) {
      return 'no ' + stations.map((kind) => TILES[kind].build.label.toLowerCase()).join(' or ');
    }
    const needs = this.seedNeeds();
    for (const use of recipe.uses) {
      const items = this.usesItems(use);
      const spare = items.reduce((sum, item) => sum + this.spareOf(item, needs), 0);
      if (spare >= use.n) {
        continue;
      }
      const what = use.raw ? (use.spoiling ? 'food that spoils' : 'raw food') : use.group || ITEMS[use.item].name.toLowerCase();
      if (spare > 0) {
        return 'not enough ' + what;
      }
      return items.some((item) => this.stock[item] > 0) ? 'only seed left' : 'no ' + what;
    }
    return this.isStrike() ? 'on strike' : '';
  },

  // Take what a recipe uses out of the stockpile (for a group, from what
  // there's most of first; raw food: what spoils fastest first). Returns what was taken, { wheat: 3, rye: 1 },
  // or null if there isn't enough (then nothing is taken).
  takeCraftInputs(recipe) {
    if (!this.hasCraftInputs(recipe)) {
      return null;
    }
    const needs = this.seedNeeds();
    const took = {};
    for (const use of recipe.uses) {
      let left = use.n;
      const spoils = (item) => (use.raw && ITEMS[item].spoils) || 0;
      const items = this.usesItems(use).sort((a, b) =>
        spoils(b) - spoils(a) || this.spareOf(b, needs) - this.spareOf(a, needs));
      for (const item of items) {
        const n = Math.min(left, this.spareOf(item, needs));
        if (n > 0) {
          this.addStock(item, -n);
          took[item] = (took[item] || 0) + n;
          left -= n;
        }
      }
    }
    return took;
  },

  // Is nobody else using the station at (x, y)?
  isStationFree(x, y) {
    return !this.villagers.some((v) =>
      (v.craftTarget && v.craftTarget.x === x && v.craftTarget.y === y) ||
      (v.job && v.job.x === x && v.job.y === y));
  },

  // Every station of a kind on the map that nobody else is using: [{ x, y }].
  // (From tilesByKind, see findRooms: no need to look at the whole map.)
  freeStations(kind) {
    return ((this.tilesByKind && this.tilesByKind[kind]) || []).filter((t) => this.isStationFree(t.x, t.y));
  },

  // What a villager's craftTarget needs: the station tiles that will do, what
  // to fetch ("uses", as in RECIPES), the job done there, and the "Fetching..."
  // text. That's a recipe, or wood for a fire (fuel: true, see warmth.js).
  // null if it's no longer known.
  craftPlan(target) {
    if (target.fuel) {
      return { stations: Object.keys(FIRES), uses: [{ item: 'wood', n: target.n }], job: 'refuel',
               fetching: 'Fetching wood for the fire' };
    }
    const r = RECIPES[target.recipe];
    return r ? { stations: recipeStations(r), uses: r.uses, job: r.job,
                 fetching: 'Fetching for ' + ITEMS[target.recipe].name.toLowerCase() } : null;
  },

  // Work (see WORK): a recipe the village knows (its "tech"), below its stock
  // target, with what it uses in the stockpile and a free station: take the
  // closest one we can reach. What's furthest below its target goes first (or
  // stew, eaten as fast as it's cooked, would keep spears from being made).
  // Only recipes of one job ("trade" in RECIPES: the crafter's or the smith's).
  // Returns true if this villager took it on.
  findSmithWork(villager) {
    return this.findCraftWork(villager, 'smith');
  },
  findCraftWork(villager, trade = 'craft') {
    const filled = {};
    for (const key of Object.keys(RECIPES)) {
      filled[key] = this.craftKeep[key] > 0 ? this.craftAmount(key) / this.craftKeep[key] : 1;
    }
    const recipes = Object.entries(RECIPES).filter(([, r]) => recipeTrade(r) === trade).sort((a, b) => filled[a[0]] - filled[b[0]]);
    for (const [key, recipe] of recipes) {
      if (!this.isUnlocked(recipe.tech) || !this.isMadeHere(key) ||
          this.craftAmount(key) >= this.craftKeep[key] || !this.hasCraftInputs(recipe)) {
        continue;
      }
      const distance = (t) => Math.abs(t.x - villager.tileX) + Math.abs(t.y - villager.tileY);
      const stations = recipeStations(recipe).flatMap((kind) => this.freeStations(kind)).sort((a, b) => distance(a) - distance(b));
      for (const s of stations) {
        if (this.shortestPath(villager, this.sidesOf(s.x, s.y)) !== null) {
          villager.craftTarget = { x: s.x, y: s.y, recipe: key, took: null };
          this.continueCraft(villager);
          return true;
        }
      }
    }
    return false;
  },

  // The next part of making something: fetch what it uses from the
  // stockpile, then walk next to the station and work there (the recipe's
  // job). Works like continuePlant. (Bringing wood to a fire uses this
  // too, see craftPlan.) When it can't go on, they give up, and
  // anything they carry goes back to the stockpile (nextAction).
  continueCraft(villager) {
    const target = villager.craftTarget;
    const recipe = this.craftPlan(target);   // (a recipe, or wood for a fire)
    const giveUp = () => {
      this.releaseBuild(villager);
      this.nextAction(villager);
    };
    // The station is gone (taken down, broken...): give up.
    if (!recipe || !recipe.stations.some((kind) => this.isTile(target.x, target.y, kind))) {
      giveUp();
      return;
    }
    // 1. Nothing fetched yet: go to the stockpile and take it.
    if (!target.took) {
      // (Where the first thing it uses lies; the rest is taken there too, even
      // if it lies in another area.)
      const wanted = this.usesItems(recipe.uses[0]).filter((item) => this.stock[item] > 0);
      if (!this.isAtStock(villager, wanted)) {
        const path = this.shortestPath(villager, this.stockTiles(wanted));
        if (path === null) {
          this.releaseBuild(villager);
          villager.marker.setVisible(false);
          this.waitThenStep(villager, 'can\'t reach the stockpile');
          return;
        }
        villager.task = recipe.fetching;
        villager.path = path;
        const goal = path[path.length - 1];
        villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
        villager.marker.setVisible(true);
        this.nextAction(villager);
        return;
      }
      const took = this.takeCraftInputs(recipe);
      if (!took) {   // someone else took it first
        giveUp();
        return;
      }
      for (const [item, n] of Object.entries(took)) {
        this.addCarried(villager, item, n);
      }
      target.took = took;
    }
    // They lost what they fetched (dropped it off somewhere?): give up.
    if (Object.entries(target.took).some(([item, n]) => this.carriedOf(villager, item) < n)) {
      giveUp();
      return;
    }
    // 2. Got it all: walk next to the station and work there.
    const path = this.shortestPath(villager, this.sidesOf(target.x, target.y));
    if (path === null) {
      giveUp();
      return;
    }
    villager.path = path;
    villager.job = { type: recipe.job, x: target.x, y: target.y };
    villager.task = JOBS[recipe.job].going;
    villager.marker.setPosition(this.tileCenter(target.x), this.tileCenter(target.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // A batch is done (the recipe's job, see finishJob): what they carried is
  // used up, and they carry what they made (to the stockpile, as usual).
  finishCraft(villager, job) {
    const target = villager.craftTarget;
    const key = JOBS[job.type].recipe;
    villager.craftTarget = null;
    if (!target || !target.took || target.recipe !== key) {
      return;
    }
    for (const [item, n] of Object.entries(target.took)) {
      this.addCarried(villager, item, -Math.min(n, this.carriedOf(villager, item)));
    }
    this.addCarried(villager, key, RECIPES[key].makes);
    this.floatText(villager, '+' + RECIPES[key].makes + ' ' + ITEMS[key].unit, '#fdcbb0');
  },
});
