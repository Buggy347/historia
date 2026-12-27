// movement.js - part of Historia (see DESIGN.md for how the files fit together).
//  Who may stand where: one character per tile (villagers and fighters alike),
//  waiting when the next tile is taken, idle villagers stepping aside, and
//  finding a way round the people in the way. (Methods of the colony scene.)
//
//  There is no separate list of "reserved" tiles: a character's tileX/tileY
//  is set to the next tile as soon as a step starts (see takeStep in
//  villagers.js and stepTo in combat.js), so it already says which tile they
//  hold. Nothing to save, nothing to keep in step.

Object.assign(ColonyScene.prototype, {

  // Who stands on (or is stepping onto) tile (x, y), apart from "who"?
  // Returns them, or null if nobody. Beds don't count: a little child sleeps
  // in a parent's bed (see sleepBedOf in family.js).
  occupantOf(x, y, who) {
    if (this.isBedAt(x, y)) {
      return null;
    }
    for (const list of [this.villagers, this.fighters]) {
      for (const other of list) {
        // (Someone being carried off is in their raider's arms: the raider
        // stands there, see CAPTIVES in combat.js.)
        if (other !== who && !other.dead && !other.carriedBy && other.tileX === x && other.tileY === y) {
          return other;
        }
      }
    }
    return null;
  },

  // A walking rule (like canWalk in combat.js) that also goes round other
  // people, except on the goal tiles (someone standing on the goal is waited
  // for, not walked round). For a path search: findPathToAny(..., rule).
  avoidingPeople(who, walkable, goals) {
    const W = MAP_WIDTH;
    const taken = new Uint8Array(W * MAP_HEIGHT);   // 1 = someone stands there
    for (const list of [this.villagers, this.fighters]) {
      for (const other of list) {
        if (other !== who && !other.dead && !this.isBedAt(other.tileX, other.tileY)) {
          taken[other.tileY * W + other.tileX] = 1;
        }
      }
    }
    for (const g of goals) {
      if (g.x >= 0 && g.y >= 0 && g.x < W && g.y < MAP_HEIGHT) {
        taken[g.y * W + g.x] = 0;
      }
    }
    return (x, y) => walkable(x, y) && !taken[y * W + x];
  },

  // A path to the nearest goal that goes round other people if it can, and
  // else straight through them (they may have moved by then). For fighters,
  // who look for a new path every step.
  pathAroundPeople(who, goals, walkable) {
    const around = this.findPathToAny(who.tileX, who.tileY, goals, this.avoidingPeople(who, walkable, goals));
    return around || this.findPathToAny(who.tileX, who.tileY, goals, walkable);
  },

  // Who blocks "who" from stepping onto (x, y) right now? The one standing
  // there, or null if it's free. Two villagers walking into each other head
  // on may pass (each one's next tile is where the other stands): otherwise
  // neither could ever move in a narrow passage.
  blockerAt(who, x, y) {
    const other = this.occupantOf(x, y, who);
    if (other && other.path && other.path.length > 0 &&
        other.path[0].x === who.tileX && other.path[0].y === who.tileY) {
      return null;   // swapping places
    }
    return other;
  },

  // Is this villager idle (resting between wander steps, or stopped), so they
  // can step aside for someone? Not when asleep, working, drafted, on an
  // order, or waiting to be tended or taught.
  canStepAside(v) {
    return this.sideOf(v) === 'village' && !v.dead && !v.sleeping && !v.drafted &&
      !v.hasOrder && !v.job && !v.workTween && v.waitTimer && v.path.length === 0 &&
      (v.task === 'Wandering' || v.task === 'Stopped' || v.task === SHELTER.inside || v.attending || v.warming || this.isGathered(v));
  },

  // Someone waiting in a place for a reason (the shelter, a class, a service,
  // warming up): may they step aside to (x, y)? Only in the same room, and to
  // warm up only where it's warm.
  staysPut(v, x, y) {
    if ((v.task === SHELTER.inside || v.attending) && this.roomOf(x, y) !== this.roomOf(v.tileX, v.tileY)) {
      return false;
    }
    return !v.warming || this.temperatureAt(x, y) >= COLD.comfortable;
  },

  // Step an idle villager to a free tile next to them, out of the way: not
  // onto any of the "avoid" tiles (where the one passing stands, and where
  // they go next), and not out of the place they wait in (see staysPut), or away from a gathering. Returns true if they moved.
  stepAside(v, avoid) {
    const free = STEPS.filter((d) => {
      const x = v.tileX + d.dx;
      const y = v.tileY + d.dy;
      return this.canStep(v.tileX, v.tileY, x, y) && !this.occupantOf(x, y, v) &&
        this.staysPut(v, x, y) &&
        (!this.isGathered(v) || this.isGatherTile(x, y)) &&
        !avoid.some((t) => t && t.x === x && t.y === y);
    });
    if (free.length === 0) {
      return false;
    }
    const d = Phaser.Utils.Array.GetRandom(free);
    v.waitTimer.remove();
    v.waitTimer = null;
    v.path = [{ x: v.tileX + d.dx, y: v.tileY + d.dy }];
    this.takeStep(v);   // one step; then nextAction, as usual
    return true;
  },

  // Before a villager's next path step: is the tile taken? If it's free,
  // returns false (go ahead). If it's taken, ask an idle villager there to
  // step aside, wait MOVE.blockWait and return true (nextAction tries
  // again then). After MOVE.blockTries waits in a row, look for a way round
  // the people in the way to the same goal.
  waitIfBlocked(villager) {
    const next = villager.path[0];
    const blocker = this.blockerAt(villager, next.x, next.y);
    if (!blocker) {
      villager.blockedTries = 0;
      villager.rerouted = false;   // moving again: a fresh start
      return false;
    }
    if (this.canStepAside(blocker)) {
      this.stepAside(blocker, [{ x: villager.tileX, y: villager.tileY }, villager.path[1]]);
    }
    villager.blockedTries = (villager.blockedTries || 0) + 1;
    villager.blockedBy = blocker;   // (for the screen, see status.js; not saved)
    if (villager.blockedTries > MOVE.blockTries) {
      // Waited long enough. The first time: try once to find a way round
      // the people in the way. The second time (or no way round): stuck.
      villager.blockedTries = 0;
      if (villager.rerouted) {
        this.giveUp(villager);
        return true;
      }
      villager.rerouted = true;
      const goal = villager.path[villager.path.length - 1];
      const around = this.findPathToAny(villager.tileX, villager.tileY, [goal],
        this.avoidingPeople(villager, (x, y) => this.isWalkable(x, y), [goal]));
      if (!around || around.length === 0) {
        this.giveUp(villager);
        return true;
      }
      villager.path = around;
    }
    // Kept in waitTimer, like a rest, so an order can cut it short.
    villager.waitTimer = this.time.delayedCall(MOVE.blockWait, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
    return true;
  },

  // Before a villager's next path step: can the tile still be walked to? A
  // wall may have been built on it (or a diagonal's corner closed) since the
  // path was found. Then find a new path to the same goal and return false
  // (go on with it); with no way there any more, give up and return true.
  rerouteIfWalled(villager) {
    const next = villager.path[0];
    if (this.canStep(villager.tileX, villager.tileY, next.x, next.y)) {
      return false;
    }
    const goal = villager.path[villager.path.length - 1];
    const path = this.findPath(villager.tileX, villager.tileY, goal.x, goal.y);
    if (path && path.length > 0) {
      villager.path = path;
      return false;
    }
    this.giveUp(villager);
    return true;
  },

  // Stuck: drop the path and the job, and decide again (the next queued
  // order starts, see nextAction). For one of the player's orders, a note
  // says so; automatic work is simply picked again. Counted for the dev
  // tools (stuckCount).
  giveUp(villager) {
    if (villager.hasOrder) {
      this.alert(villager.name + ' couldn\'t get there and gave up', villager, ALERTS.warning);
    }
    villager.path = [];
    villager.job = null;
    villager.blockedBy = null;
    villager.blockedTries = 0;
    villager.rerouted = false;
    villager.marker.setVisible(false);
    this.stuckCount = (this.stuckCount || 0) + 1;
    this.nextAction(villager);
  },

  // ----- PATH LINES -----
  // Every frame (from update): for each selected villager, a faint line in
  // their color along the path still to walk, then thinner lines on to each
  // queued order (Shift + right-click) in turn. Nothing when nobody is
  // selected. Only drawn, never saved.
  drawPathLines() {
    // (Made the first time; made again after a load restarts the scene,
    // which destroys it: a destroyed object has no .scene.)
    if (!this.pathLines || !this.pathLines.scene) {
      this.pathLines = this.add.graphics().setDepth(4.2);   // over the map, under the villagers
    }
    const g = this.pathLines;
    g.clear();
    for (const v of this.selection) {
      if (v.dead) {
        continue;
      }
      // From where they are right now (maybe halfway through a step), to the
      // tile they're stepping onto, then along the rest of the path.
      let endX = v.circle.x;
      let endY = v.circle.y;
      if (v.path.length > 0) {
        g.lineStyle(2, v.color, 0.35);
        g.beginPath();
        g.moveTo(endX, endY);
        g.lineTo(this.tileCenter(v.tileX), this.tileCenter(v.tileY));
        for (const t of v.path) {
          g.lineTo(this.tileCenter(t.x), this.tileCenter(t.y));
        }
        const last = v.path[v.path.length - 1];
        endX = this.tileCenter(last.x);
        endY = this.tileCenter(last.y);
        // A job order (chop, harvest...) ends next to its tree or bush: go
        // on to the thing itself, like the lines to queued orders do.
        const target = v.hasOrder ? v.orderTarget : null;
        if (target && (target.x !== last.x || target.y !== last.y)) {
          endX = this.tileCenter(target.x);
          endY = this.tileCenter(target.y);
          g.lineTo(endX, endY);
        }
        g.strokePath();
      }
      // On to each queued order, in turn.
      if (v.queue.length > 0) {
        g.lineStyle(1.5, v.color, 0.25);
        g.beginPath();
        g.moveTo(endX, endY);
        for (const order of v.queue) {
          g.lineTo(this.tileCenter(order.x), this.tileCenter(order.y));
        }
        g.strokePath();
      }
    }
  },

  // The same for a fighter's (or a drafted villager's) step in a fight
  // (stepTo in combat.js): if (x, y) is taken, ask an idle villager there to
  // step aside, wait MOVE.blockWait, then onDone (they look again, and find
  // a way round, see pathAroundPeople). Returns true if they wait.
  fighterWaitIfBlocked(who, x, y, onDone) {
    const blocker = this.blockerAt(who, x, y);
    if (!blocker) {
      return false;
    }
    if (this.canStepAside(blocker)) {
      this.stepAside(blocker, [{ x: who.tileX, y: who.tileY }]);
    }
    const timer = this.time.delayedCall(MOVE.blockWait, () => {
      if (who.side) {
        who.fightTimer = null;
      } else {
        who.waitTimer = null;
      }
      onDone();
    });
    if (who.side) {
      who.fightTimer = timer;   // (removed if they die, see killFighter)
    } else {
      who.waitTimer = timer;    // (an order can cut it short)
    }
    return true;
  },
});
