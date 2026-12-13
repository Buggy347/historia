// orders.js - part of Historia (see DESIGN.md for how the files fit together).
//  The player's orders (right-click) and the order queue (Shift + right-click).
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {


  // ----- ORDERS -------------------------------------------------------

  // Start an order right now. An order looks like { type, x, y } where type
  // is 'move', 'chop' or 'harvest'. Returns true if the villager took it,
  // false if it can't be done (so a queue can skip it).
  startOrder(villager, order) {
    if (order.type === 'move') {
      return this.orderMove(villager, order.x, order.y);
    }
    // On strike: no work orders, queued ones neither (see politics.js).
    if (this.onStrike(villager)) {
      return false;
    }
    // A job: the tree or bush must still be there (a queued one might have
    // been used up by someone else in the meantime).
    if (!this.canDoOrder(order)) {
      return false;
    }
    return this.orderJob(villager, order.type, order.x, order.y);
  },

  // Tell a villager to walk to grass tile (x, y). Returns true if they can.
  orderMove(villager, x, y) {
    const path = this.findPath(villager.tileX, villager.tileY, x, y);

    // No way to get there (off the map, or walled in), or already
    // standing there: ignore the order.
    if (path === null || path.length === 0) {
      return false;
    }
    this.giveOrder(villager, path, null, x, y);
    return true;
  },

  // Tell a villager to do a job ('chop' or 'harvest') at the tile (x, y).
  // You can't stand ON a tree or bush, so we look for the closest grass tile
  // NEXT TO it (above, below, left or right) and walk there.
  // Returns true if they can reach it.
  orderJob(villager, type, x, y) {
    const sides = DIRECTIONS.map((d) => ({ x: x + d.dx, y: y + d.dy }));
    const path = this.shortestPath(villager, sides);

    // No way to reach any side of it: ignore the order.
    if (path === null) {
      return false;
    }
    this.giveOrder(villager, path, { type: type, x: x, y: y }, x, y);
    return true;
  },


  // ----- ORDER QUEUE (Shift + right-click) ----------------------------

  // Add an order to the end of a villager's queue, with a faded, numbered
  // ring on the map so you can see the plan.
  // Shift + right-click on a spot that's ALREADY in the plan does the
  // opposite: it removes it (see the start of this function).
  queueOrder(villager, order) {
    const sameSpot = (t) => t && t.x === order.x && t.y === order.y;

    // Already queued? Then this click removes it from the queue.
    const index = villager.queue.findIndex(sameSpot);
    if (index !== -1) {
      this.removeQueueMarker(villager.queue[index]);
      villager.queue.splice(index, 1);   // take it out of the list
      this.renumberQueue(villager);
      return;
    }

    // It's what they're doing right now? Then cancel that order.
    if (villager.hasOrder && sameSpot(villager.orderTarget)) {
      this.cancelCurrentOrder(villager);
      return;
    }

    // Only queue orders that make sense right now. Otherwise the numbers
    // would count orders that just get skipped.
    if (!this.canDoOrder(order)) {
      return;
    }

    this.makeQueueMarker(villager, order);
    villager.queue.push(order);
    this.renumberQueue(villager);

    // Not busy with an order right now? Then start this one straight away.
    if (!villager.hasOrder) {
      this.startNextQueued(villager);
    }
  },

  // The faded ring and number on the map for a queued order. (Used when
  // queueing, and when loading a saved game.) renumberQueue fills in the number.
  makeQueueMarker(villager, order) {
    const cx = this.tileCenter(order.x);
    const cy = this.tileCenter(order.y);
    order.marker = this.add.circle(cx, cy, 8)
      .setStrokeStyle(2, villager.color, 0.6)   // 0.6 = a bit see-through
      .setDepth(4);
    order.label = this.add.text(cx, cy, '', {
      fontFamily: 'Arial', fontSize: '10px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#2e222f', strokeThickness: 3,   // a dark edge so it's readable
    }).setOrigin(0.5).setDepth(4);
  },

  // Could this order be done right now? A move needs a grass tile; a chop
  // needs a tree there; a harvest needs a bush with berries there.
  canDoOrder(order) {
    if (order.type === 'move') {
      return this.isWalkable(order.x, order.y);
    }
    return this.isTile(order.x, order.y, JOBS[order.type].tile);
  },

  // Cancel the order the villager is carrying out right now. They move on
  // to the next queued order, or back to their usual routine.
  cancelCurrentOrder(villager) {
    villager.path = [];
    villager.job = null;
    villager.hasOrder = false;
    villager.marker.setVisible(false);

    if (villager.workTween) {
      // In the middle of chopping or harvesting: stop (the tree or bush
      // stays), and decide what to do next straight away.
      this.stopWorkBar(villager);
      this.nextAction(villager);
    }
    // Otherwise they're mid-step. When the step finishes, nextAction() sees
    // no path and no job, and moves on by itself.
  },

  // The Stop / Go button. Stop: the villager drops everything (their order,
  // queue, job and the wall they were building) and stands still, until you
  // click Go or give them an order. (They still go and eat when hungry.)
  // Anything they carry stays with them, and is delivered after Go.
  toggleHold(villager) {
    if (villager.held) {
      // Go: back to their usual routine, straight away if they're standing.
      villager.held = false;
      if (villager.waitTimer) {
        villager.waitTimer.remove();
        villager.waitTimer = null;
        this.nextAction(villager);
      }
      return;
    }
    villager.held = true;
    villager.drafted = false;   // stopped replaces drafted
    villager.attackTargetId = null;
    this.dropEverything(villager);
    this.interrupt(villager);
  },

  // Drop the order, the queue, the job and the wall being built (used by
  // Stop, Draft and attack orders). What they carry stays with them.
  dropEverything(villager) {
    this.clearQueue(villager);
    this.releaseBuild(villager);
    villager.path = [];
    villager.job = null;
    villager.hasOrder = false;
    villager.marker.setVisible(false);
  },

  // Make a villager decide what to do next right now: stop a job in the
  // middle (the tree, bush or wall stays) or cut a rest short. If they're
  // mid-step, they finish that one step first, and then decide by themselves.
  interrupt(villager) {
    if (villager.workTween) {
      this.stopWorkBar(villager);
      this.nextAction(villager);
    } else if (villager.waitTimer) {
      villager.waitTimer.remove();
      villager.waitTimer = null;
      this.nextAction(villager);
    }
  },

  // Take orders off the front of the queue until one can be started.
  // Returns true if one started, false if the queue ran out.
  startNextQueued(villager) {
    while (villager.queue.length > 0) {
      const order = villager.queue.shift();   // take the first one off
      this.removeQueueMarker(order);
      if (this.startOrder(villager, order)) {
        this.renumberQueue(villager);
        return true;
      }
      // That one couldn't be done (tree gone, can't reach it): try the next.
    }
    return false;
  },

  // Forget every queued order (a plain right-click does this).
  clearQueue(villager) {
    for (const order of villager.queue) {
      this.removeQueueMarker(order);
    }
    villager.queue = [];
  },

  // Remove a queued order's ring and number from the map.
  removeQueueMarker(order) {
    order.marker.destroy();
    order.label.destroy();
  },

  // Number the queued rings 1, 2, 3... (1 = next up).
  renumberQueue(villager) {
    villager.queue.forEach((order, i) => order.label.setText(String(i + 1)));
  },

  // Shared by all orders: remember the route (and the job, if any), put the
  // marker on the target, and stop whatever the villager was doing.
  giveOrder(villager, path, job, markerX, markerY) {
    // A player order beats building: drop the wall (someone else can take
    // it on). Any wood they were carrying for it goes back to the stockpile.
    this.releaseBuild(villager);
    villager.held = false;   // an order also ends "stopped" (the Stop button)
    villager.attackTargetId = null;   // a drafted villager sent somewhere stops chasing
    villager.hasOrder = true;
    this.hint('order');
    villager.orderTarget = { x: markerX, y: markerY };   // the spot this order is about
    villager.path = path;
    villager.job = job;
    // For the panel: "Going to chop" / "Going to harvest", or just "Walking".
    villager.task = job ? JOBS[job.type].going : 'Walking';
    villager.marker.setPosition(this.tileCenter(markerX), this.tileCenter(markerY));
    villager.marker.setVisible(true);

    if (villager.workTween) {
      // They were in the middle of a job: stop it (the tree or bush stays),
      // and start the new order.
      this.stopWorkBar(villager);
      this.nextAction(villager);
    } else if (villager.waitTimer) {
      // They were resting: cut the rest short and start the new order now.
      villager.waitTimer.remove();
      villager.waitTimer = null;
      this.nextAction(villager);
    }
    // Otherwise they're mid-step. That step finishes first (under half a
    // second), and then nextAction() picks up the new order by itself.
  },
});
