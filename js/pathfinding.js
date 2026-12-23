// pathfinding.js - part of Historia (see DESIGN.md for how the files fit together).
//  Pathfinding: finding a way around trees, rocks and walls (findPath,
//  findPathToAny), step times, and the MinHeap it uses. Moved from map.js.
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {


  // ----- PATHFINDING --------------------------------------------------
  //
  // How do we find a way around trees and walls? Picture water spreading
  // out from the walker's tile. It flows into the neighboring tiles, around
  // obstacles, and always spreads from the tile it reached soonest. Every
  // tile the water reaches remembers which tile it came from. When it
  // reaches the target, we follow those "came from" notes backwards to the
  // walker, and that's the route.
  //
  // Walkers can step diagonally (see STEPS in settings.js). A diagonal step
  // is longer (cost 14 instead of 10), so the water takes longer to get
  // there that way. Because the water always spreads from the tile with the
  // lowest total so far, the first route found is a shortest one.
  // (Programmers call this "Dijkstra's algorithm".)
  //
  // No cutting corners: a diagonal step is only allowed if both straight
  // tiles beside it are open too (see canStep), so nobody squeezes between
  // two walls that touch at a corner.
  //
  // Returns a list of tiles to walk, like [{x: 3, y: 4}, {x: 4, y: 5}, ...]
  // (not including the start tile), or null if there's no way there.
  findPath(startX, startY, goalX, goalY) {
    return this.findPathToAny(startX, startY, [{ x: goalX, y: goalY }]);
  },

  // The same search, but with several goal tiles: it stops at whichever goal
  // it reaches first, which is the closest one. (Much quicker than one search
  // per goal, for example to the nearest of many stockpile tiles.)
  // "canWalk" (optional) is a function (x, y) => true/false that says which
  // tiles may be walked on; without it, isWalkable (the villagers' rule).
  // Raiders use their own (see canWalk in combat.js: no going through doors).
  // "straight" (optional): true = only the four straight steps, no diagonals
  // (raiders breaking through walls use it, so they hit one wall at a time).
  findPathToAny(startX, startY, goals, canWalk, straight) {
    if (!canWalk && !this.canReach(startX, startY, goals)) {
      return null;   // walled off: no need to search (see reachAreas below)
    }
    this.pathSearches = (this.pathSearches || 0) + 1;   // counted for the dev tools' speed readout
    const walkable = canWalk || ((x, y) => this.isWalkable(x, y));
    // Each tile has a number: y * MAP_WIDTH + x (like rooms.js). Numbers in
    // plain arrays of numbers ("typed arrays") are much quicker than names.
    const W = MAP_WIDTH;
    const H = MAP_HEIGHT;
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    if (!inside(startX, startY)) {
      return null;
    }

    // The goals we could stand on (a tree, for example, can't be a goal).
    const isGoal = new Uint8Array(W * H);
    let anyGoal = false;
    for (const g of goals) {
      if (inside(g.x, g.y) && walkable(g.x, g.y)) {
        isGoal[g.y * W + g.x] = 1;
        anyGoal = true;
      }
    }
    if (!anyGoal) {
      return null;
    }

    // Is each tile open? Asked at most once per tile, then remembered
    // (0 = not asked yet, 1 = open, 2 = blocked).
    const openCache = new Uint8Array(W * H);
    const open = (x, y) => {
      if (!inside(x, y)) {
        return false;
      }
      const i = y * W + x;
      if (openCache[i] === 0) {
        openCache[i] = walkable(x, y) ? 1 : 2;
      }
      return openCache[i] === 1;
    };

    // cameFrom: for every tile the water has reached, which tile it came
    // from. -2 = not reached yet, -1 = the start (came from nowhere).
    // cost: the shortest total found so far to get to each tile.
    const cameFrom = new Int32Array(W * H).fill(-2);
    const cost = new Int32Array(W * H).fill(0x7fffffff);
    const done = new Uint8Array(W * H);   // 1 = its shortest total is final
    const start = startY * W + startX;
    cameFrom[start] = -1;
    cost[start] = 0;

    // The "edge of the water": tiles waiting to spread further, kept in a
    // "heap" so the one with the lowest total is always quick to take out.
    // Each entry is one number: total * 8192 + tile (the map has fewer than
    // 8192 tiles), so comparing entries compares totals first.
    const heap = new MinHeap();
    heap.push(start);
    const steps = straight ? STEPS.slice(0, 4) : STEPS;

    while (heap.size > 0) {
      const current = heap.pop() % 8192;
      if (done[current]) {
        continue;   // an older, longer entry for a tile already finished
      }
      done[current] = 1;
      const x = current % W;
      const y = (current - x) / W;

      // Reached a goal? Follow the notes backwards to build the route.
      if (isGoal[current]) {
        const path = [];
        let tile = current;
        while (cameFrom[tile] !== -1) {
          const tx = tile % W;
          path.push({ x: tx, y: (tile - tx) / W });
          tile = cameFrom[tile];
        }
        return path.reverse();   // we went backwards, so turn it round
      }

      // Spread to each neighbor that's open, if this way there is shorter.
      for (const d of steps) {
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (!open(nx, ny)) {
          continue;
        }
        // Diagonal: both straight tiles beside it must be open too.
        if (d.dx !== 0 && d.dy !== 0 && !(open(x + d.dx, y) && open(x, y + d.dy))) {
          continue;
        }
        const next = ny * W + nx;
        const total = cost[current] + d.cost;
        if (!done[next] && total < cost[next]) {
          cost[next] = total;
          cameFrom[next] = current;
          heap.push(total * 8192 + next);
        }
      }
    }

    // The water ran out of tiles without reaching the target.
    return null;
  },

  // ----- WHAT CAN BE REACHED -----
  // Walls, hills and water split the open ground into areas you can't walk
  // between. Each open tile gets its area's number (a closed one -1), worked
  // out once and kept until the map changes (drawMap clears it). Then "can
  // they get there?" is only comparing two numbers. A path search that fails
  // is the slowest kind: it looks at every tile it can get to before it gives
  // up, and every idle villager tried again and again.
  // (A diagonal step needs both straight tiles beside it open, see canStep, so
  // the four straight directions are enough to find the areas.)
  reachAreas() {
    if (this.areaAt) {
      return this.areaAt;
    }
    const W = MAP_WIDTH;
    const H = MAP_HEIGHT;
    const areaAt = new Int32Array(W * H).fill(-1);
    let areas = 0;
    for (let start = 0; start < W * H; start++) {
      if (areaAt[start] !== -1 || !this.isWalkable(start % W, Math.floor(start / W))) {
        continue;
      }
      const area = areas++;
      const stack = [start];
      areaAt[start] = area;
      while (stack.length > 0) {
        const tile = stack.pop();
        const x = tile % W;
        for (const s of this.sidesOf(x, (tile - x) / W)) {
          const next = s.y * W + s.x;
          if (this.isWalkable(s.x, s.y) && areaAt[next] === -1) {
            areaAt[next] = area;
            stack.push(next);
          }
        }
      }
    }
    this.areaAt = areaAt;
    return areaAt;
  },

  // Can someone at (x, y) walk to any of these goal tiles? (The villagers'
  // walking rule, isWalkable; raiders have their own, see canWalk.) Someone
  // standing on a closed tile can step off it to any side.
  canReach(x, y, goals) {
    const areaAt = this.reachAreas();
    const areaOf = (tx, ty) => (tx >= 0 && ty >= 0 && tx < MAP_WIDTH && ty < MAP_HEIGHT ? areaAt[ty * MAP_WIDTH + tx] : -1);
    const own = areaOf(x, y);
    const from = own >= 0 ? [own] : this.sidesOf(x, y).map((s) => areaOf(s.x, s.y));
    return goals.some((g) => {
      const area = areaOf(g.x, g.y);
      return area >= 0 && from.includes(area);
    });
  },

  // Is the step from (x0, y0) to the next tile (x1, y1) allowed? The tile
  // must be walkable, and a diagonal step must not cut a corner. "canWalk"
  // (optional) is the walking rule, like in findPathToAny.
  canStep(x0, y0, x1, y1, canWalk) {
    const walkable = canWalk || ((x, y) => this.isWalkable(x, y));
    if (!walkable(x1, y1)) {
      return false;
    }
    if (x0 !== x1 && y0 !== y1) {
      return walkable(x1, y0) && walkable(x0, y1);
    }
    return true;
  },

  // How long a step from (x0, y0) to (x1, y1) takes, when a straight step
  // takes "base" ms: a diagonal is about 1.4 times as far (the square root
  // of 2), so it takes that much longer. Outdoors, heavy rain or snow slows
  // everyone down (the "walk" of an effect going on, see EFFECTS).
  stepTime(base, x0, y0, x1, y1) {
    const weather = this.roomOf(x1, y1) ? 1 : this.effectFactor('walk');
    return ((x0 !== x1 && y0 !== y1) ? base * Math.SQRT2 : base) * weather;
  },
});

// A "min-heap": a list of numbers that hands back the smallest one first,
// quickly, even with thousands in it. (Used by findPathToAny above.) It's
// kept as a tree squeezed into an array: the entry at i has its two
// children at 2i+1 and 2i+2, and is never bigger than them.
class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  // Add a number: put it at the end, then let it rise past bigger parents.
  push(value) {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent] <= value) {
        break;
      }
      a[i] = a[parent];
      i = parent;
    }
    a[i] = value;
  }

  // Take out the smallest number: the top. The last entry moves to the
  // top, then sinks past smaller children back into place.
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= a.length) {
          break;
        }
        const right = left + 1;
        const child = (right < a.length && a[right] < a[left]) ? right : left;
        if (a[child] >= last) {
          break;
        }
        a[i] = a[child];
        i = child;
      }
      a[i] = last;
    }
    return top;
  }
}
