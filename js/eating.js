// eating.js - part of Historia (see DESIGN.md for how the files fit together).
//  Eating: going to the stockpile for a meal, and what food there is to eat.
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- EATING -----
  // Go and eat: start eating if we're standing where food lies in the
  // stockpile, otherwise walk there. (When we get there, nextAction()
  // asks again, sees we're still hungry, and calls this again to eat.)
  // Can't reach the stockpile, or nothing in it to eat, but food in their
  // hands: they eat that where they are.
  goEat(villager, wander = true) {
    const fromHands = this.carriedFood(villager) > 0;
    const foods = this.foodsInStock();
    if (this.eatableFood() > 0 ? this.isAtStock(villager, foods) : this.isInStockpile(villager.tileX, villager.tileY)) {
      this.startEating(villager, this.eatableFood() <= 0 && fromHands);
      return true;
    }

    const path = this.eatableFood() > 0 ? this.shortestPath(villager, this.stockTiles(foods)) : null;
    if (path === null) {
      if (fromHands) {
        this.startEating(villager, true);
        return true;
      }
      // Can't reach the stockpile right now: wander, try again later. (With
      // wander false: do nothing and return false, so the caller goes on.)
      this.noteStuck(villager);
      if (!wander) {
        return false;
      }
      villager.marker.setVisible(false);
      this.waitThenStep(villager, 'hungry, can\'t reach the food');
      return true;
    }
    villager.stuckAlerted = false;

    villager.task = 'Going to eat';
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // Eat a meal: show the work bar above the villager and fill it up.
  // It's the same bar and animation as chopping and harvesting, so a new
  // order from the player interrupts eating the same way.
  // fromHands: a meal from the food they carry, not the stockpile.
  startEating(villager, fromHands) {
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
      onComplete: () => this.finishEating(villager, fromHands),
    });
  },

  // The meal is over: use up stored food and fill the villager's food bar.
  finishEating(villager, fromHands) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);

    // Someone else may have eaten the last of the food while we were
    // eating. Then we don't get a meal.
    if (fromHands ? this.carriedFood(villager) > 0 : this.eatableFood() > 0) {
      this.mealEaten(villager, fromHands ? this.eatCarriedMeal(villager) : this.takeMeal());   // the UI shows it
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  },

  // This villager has eaten this: { bread: 3, peas: 2 }. A whole meal
  // (mealSize) fills them up, a part of one only that far.
  mealEaten(villager, meal) {
    const eaten = Object.keys(meal);
    const amount = eaten.reduce((sum, item) => sum + meal[item], 0);
    villager.food = Math.min(100, villager.food + 100 * amount / this.mealSize());
    // A meal with bread in it is a happy memory ("memory" in ITEMS).
    for (const item of eaten) {
      if (ITEMS[item].memory) {
        this.addMemory(villager, ITEMS[item].memory);
      }
    }
    this.checkBadFood(villager, eaten);
  },

  // Raw grain or food going off may make the eater sick (see BAD_FOOD):
  // the chance is the highest of the kinds eaten. Food going off: its
  // "spoils" share, faster in summer, slower under a roof, with salt or
  // Salting... (as in spoilFood).
  checkBadFood(villager, eaten) {
    let worst = 0;
    let why = '';
    for (const item of eaten) {
      const it = ITEMS[item];
      if (it.safe) continue;
      const raw = it.group === 'grain' ? BAD_FOOD.raw : 0;
      const off = it.spoils ? it.spoils * this.spoilSpeed(item) * BAD_FOOD.perSpoil : 0;
      if (Math.max(raw, off) > worst) {
        worst = Math.max(raw, off);
        why = raw >= off ? 'from eating raw ' + it.name.toLowerCase() : 'from ' + it.name.toLowerCase() + ' going off';
      }
    }
    if (worst > 0 && (this.devBadFood || Math.random() < worst) && this.makeSick(villager, BAD_FOOD.disease, why)) {
      this.hint('badFood');
    }
  },

  // The food a villager carries (every item with "food" in ITEMS).
  carriedFood(villager) {
    return FOOD_ITEMS.reduce((sum, item) => sum + Math.max(0, this.carriedOf(villager, item)), 0);
  },

  // A meal (mealSize) from the food the villager carries, what spoils
  // fastest first. Returns what was eaten: { bread: 3, peas: 2 }.
  eatCarriedMeal(villager) {
    const spoils = (item) => ITEMS[item].spoils || 0;
    const eaten = {};
    for (let bite = 0; bite < this.mealSize(); bite++) {
      const food = FOOD_ITEMS.filter((item) => this.carriedOf(villager, item) > 0);
      if (food.length === 0) {
        break;
      }
      food.sort((a, b) => spoils(b) - spoils(a) || this.carriedOf(villager, b) - this.carriedOf(villager, a));
      this.addCarried(villager, food[0], -1);
      eaten[food[0]] = (eaten[food[0]] || 0) + 1;
    }
    return eaten;
  },

  // The kinds of food in the stockpile: ['berries', 'barley'].
  foodsInStock() {
    return FOOD_ITEMS.filter((item) => this.stock[item] > 0);
  },

  // All the food in the stockpile (every item with "food" in ITEMS).
  foodInStock() {
    return FOOD_ITEMS.reduce((sum, item) => sum + this.stock[item], 0);
  },

  // About how much stored food the village eats in a day, worked out from
  // the hunger numbers in settings.js: a villager loses 100 food every
  // HUNGER_DRAIN_TIME, eats at HUNGRY_AT, and a meal (FOOD_PER_MEAL) fills
  // them back up to 100. (An estimate: spoiling is not counted.)
  foodPerDay() {
    const mealsEach = (DAY_LENGTH / HUNGER_DRAIN_TIME) * 100 / (100 - HUNGRY_AT);
    return this.villagers.length * mealsEach * this.mealSize();
  },

  // About how many days the food the villagers may eat lasts (Infinity: no one eats).
  foodDaysLeft() {
    const perDay = this.foodPerDay();
    return perDay > 0 ? this.eatableFood() / perDay : Infinity;
  },

  // The food villagers may eat: never the seed kept back for the fields,
  // unless the village eats its seed grain (a policy, POLICIES.eatSeedGrain).
  eatableFood() {
    return this.eatingSeedCorn() ? this.foodInStock() : this.spareFood();
  },

  // Food beyond the seed the fields need (see seedNeeds in farming.js): what
  // the village has to spare (for newcomers and children).
  spareFood() {
    const needs = this.seedNeeds();
    return FOOD_ITEMS.reduce((sum, item) => sum + Math.max(0, this.stock[item] - (needs[item] || 0)), 0);
  },

  // How much stored food one meal uses: FOOD_PER_MEAL, less under Rationing
  // (see POLICIES). At least 1.
  mealSize() {
    return Math.max(1, Math.round(FOOD_PER_MEAL * this.villageFactor('meal')));
  },

  // Take one meal (mealSize) out of the stockpile, one bite at a time.
  // Never the seed kept back for the fields, unless the village is eating
  // its seed grain (then only when nothing else is left); of the rest, what
  // spoils fastest first (see "spoils" in ITEMS), then safe plain food (dried
  // food) before raw grain and treats, then whatever there's most of.
  // Returns what was taken: { bread: 3, peas: 2 }.
  takeMeal() {
    const needs = this.seedNeeds();
    const spare = (item) => this.stock[item] - (needs[item] || 0);
    const spoils = (item) => ITEMS[item].spoils || 0;
    const plainSafe = (item) => (ITEMS[item].safe && !ITEMS[item].memory ? 1 : 0);
    const seedToo = this.eatingSeedCorn();
    const took = {};
    for (let bite = 0; bite < this.mealSize(); bite++) {
      const food = FOOD_ITEMS.filter((item) => this.stock[item] > 0 && (seedToo || spare(item) > 0));
      if (food.length === 0) {
        break;
      }
      food.sort((a, b) => (spare(b) > 0) - (spare(a) > 0) || spoils(b) - spoils(a) ||
        plainSafe(b) - plainSafe(a) || spare(b) - spare(a));
      this.addStock(food[0], -1);
      took[food[0]] = (took[food[0]] || 0) + 1;
    }
    return took;
  },
});
