// status.js - part of Historia (see DESIGN.md for how the files fit together).
//  What a villager is doing, in words, and why they're waiting or stuck
//  (statusText), and who has nothing to do (isWithoutWork, N: selectNextIdle).
//  (Methods of the colony scene.)
//
//  villager.task stays the plain task ("Wandering", "Going to chop"): other
//  code checks it. The reason is only added here, for the screen. Nothing
//  here is saved: it's all worked out from the game as it is now.

// How long a reason is kept before it's worked out again (ms, real time): it
// can take a path search, and the villager list asks every frame.
const STATUS_REFRESH = 2000;

Object.assign(ColonyScene.prototype, {

  // What this villager is doing, with the reason if they're waiting or stuck:
  // "Chopping", "Going to chop (blocked by Ada)", "Idle: not enough wood".
  statusText(v) {
    const why = this.whyWaiting(v);
    if (v.task !== 'Wandering') {
      return v.task + (why ? ' (' + why + ')' : '');
    }
    if (this.noWork(v)) {   // (children and guests don't work; a prisoner's task says it all)
      return (this.isGuest(v) ? 'Guest, resting' : 'Wandering') + (why ? ' (' + why + ')' : '');
    }
    return this.isWithoutWork(v) ? 'Idle: ' + why : 'Resting a moment';
  },

  // Is this a grown-up with nothing to do, or who can't get on with it?
  // (Not someone catching their breath between two jobs.)
  isWithoutWork(v) {
    return !v.dead && !v.carriedBy && v.task === 'Wandering' && !this.noWork(v) && !!(v.idle || v.waitWhy);
  },

  idleVillagers() {
    return this.villagers.filter((v) => this.isWithoutWork(v));
  },

  // N (or a click on "3 idle" under the villager list): select the next idle
  // villager in the list after the one selected, and go there.
  selectNextIdle() {
    const idle = this.idleVillagers();
    if (idle.length === 0) {
      this.scene.get('UI').showNote('Nobody is idle');
      return;
    }
    const at = this.villagers.indexOf(this.selected);   // (-1: nobody selected)
    const next = idle.find((v) => this.villagers.indexOf(v) > at) || idle[0];
    this.select(next);
    this.panTo(next);
  },

  // Why they're waiting or stuck, or '' if they aren't.
  whyWaiting(v) {
    if (v.path.length > 0 && v.blockedTries >= 2 && v.blockedBy && !v.blockedBy.dead) {
      return 'blocked by ' + v.blockedBy.name;   // (see waitIfBlocked in movement.js)
    }
    if (v.task === 'Wandering') {
      return v.waitWhy || (v.idle ? this.whyIdle(v) : '');
    }
    if (v.sleeping === 'ground') {
      const bed = this.sleepBedOf(v);
      return !bed ? 'no bed' : this.isOnFire(bed.x, bed.y) ? 'their bed is burning' : 'can\'t reach their bed';
    }
    if (v.task === 'Waiting to be tended') {
      const tender = this.tenderOf(v);
      return tender ? tender.name + ' is coming' : '';
    }
    return '';
  },

  // Why someone with nothing to do has nothing to do (kept for STATUS_REFRESH).
  whyIdle(v) {
    const now = performance.now();
    if (!v.idleWhy || now - v.idleWhy.at > STATUS_REFRESH) {
      v.idleWhy = { at: now, text: this.findIdleReason(v) };
    }
    return v.idleWhy.text;
  },

  // Worked out again: first what they need themselves, then the work.
  findIdleReason(v) {
    if (this.isCarrying(v)) {
      return this.stockpileTiles().length > 0 ? 'can\'t reach the stockpile' : 'no stockpile (Z)';
    }
    if (v.food < HUNGRY_AT) {
      return this.eatableFood() > 0 ? 'hungry, can\'t reach the food' : 'hungry, nothing to eat';
    }
    if (this.isCold(v)) {
      return 'cold, nowhere warm to go';
    }
    if (v.bleeding) {
      return 'bleeding, nobody free to help';
    }
    if (this.noWork(v)) {
      return '';
    }
    const waiting = this.workWaiting(v);
    if (waiting.length === 0) {
      return 'nothing to do';
    }
    const mine = waiting.filter((w) => this.mayDoGroup(v, w.group));
    if (mine.length === 0) {
      return 'the work isn\'t their job';
    }
    const ready = mine.filter((w) => !w.lacks);
    if (ready.length === 0) {
      return 'not enough ' + ITEMS[mine[0].lacks].unit;
    }
    return this.canReach(v.tileX, v.tileY, ready.flatMap((w) => this.sidesOf(w.x, w.y)))
      ? 'about to start' : 'can\'t reach the work';
  },

  // For the hover text of a tile with work waiting (a plan, a mark, a field
  // to work on): " (can't be reached)" if no grown-up can walk to it now.
  reachText(x, y) {
    const kind = this.map[y][x];
    const marked = this.markedEntry(x, y);
    if (!BUILD_PLANS[kind] && !TAKE_DOWN[kind] && !(marked && marked.job) &&
        !this.canReap(x, y) && !this.canPlow(x, y) && !this.canSow(x, y)) {
      return '';
    }
    const workers = this.villagers.filter((v) => !v.dead && !this.noWork(v));
    const sides = this.sidesOf(x, y);
    return workers.length > 0 && !workers.some((v) => this.canReach(v.tileX, v.tileY, sides)) ? ' (can\'t be reached)' : '';
  },

  // The work the player asked for on the map (plans, buildings to take down,
  // marks, fields) that nobody else is on: [{ group, x, y, lacks }]. group: a
  // key of JOB_GROUPS; lacks: the item the stockpile is short of for it, or null.
  // (Not crafting: the Production panel says why that waits.)
  workWaiting(v) {
    const list = [];
    const claimed = this.claimedTiles(v);
    const promised = this.promisedMaterials();
    const add = (group, x, y, lacks) => {
      if (!claimed.has(x + ',' + y)) {
        list.push({ group: group, x: x, y: y, lacks: lacks || null });
      }
    };
    for (const { x, y } of this.buildTiles.plans) {
      const item = this.planItem(x, y);
      add('build', x, y, this.stock[item] >= (promised[item] || 0) + this.planCost(x, y) ? null : item);
    }
    for (const { x, y } of this.buildTiles.takeDown) {
      add('build', x, y);
    }
    const seedLacking = (x, y) => {
      const item = this.supplyAt(x, y);
      return item && this.stock[item] <= this.promisedSeed(item, v) ? item : null;
    };
    for (const key of Object.keys(this.gatherMarks)) {
      const [x, y] = key.split(',').map(Number);
      const entry = this.markedEntry(x, y);
      if (entry && entry.job) {
        add('gather', x, y, seedLacking(x, y));
      }
    }
    for (const animal of this.animals.filter((a) => a.marked && !this.hunterOf(a, v))) {
      add('hunt', animal.tileX, animal.tileY);
    }
    for (const { animal } of this.herdWork(v)) {
      add('herd', animal.tileX, animal.tileY);
    }
    for (const key of Object.keys(this.fields)) {
      const [x, y] = key.split(',').map(Number);
      if (this.canReap(x, y) || this.canPlow(x, y)) {
        add('farm', x, y);
      } else if (this.canSow(x, y)) {
        add('farm', x, y, seedLacking(x, y));
      }
    }
    return list;
  },
});
