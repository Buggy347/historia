// =====================================================================
//  Historia - a tiny colony sim
//  A map of grass, trees and berry bushes with three villagers.
//  Left-click a villager to see their name and food bar. Then:
//    - right-click grass to send them there (they walk around obstacles)
//    - right-click a tree to have them chop it down for wood
//    - right-click a berry bush to have them eat from it
// =====================================================================


// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels on screen
const MAP_WIDTH = 25;      // how many tiles across
const MAP_HEIGHT = 18;     // how many tiles down
const TREE_CHANCE = 0.12;  // 12% of tiles become trees
const BUSH_CHANCE = 0.04;  // 4% of tiles become berry bushes

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree
const EAT_TIME = 2000;        // ms it takes to eat from a berry bush (2 seconds)

// Food goes from 100 (full) to 0 (starving). This is how long that takes.
const HUNGER_DRAIN_TIME = 180000;  // ms: 180000 = 3 minutes

// The four ways a villager can step: right, left, down, up.
// dx/dy mean "how much x and y change".
const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
  { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

// The kinds of job a villager can do next to a tile.
//   tile:     what must be on the tile for the job (a tree, a bush)
//   duration: how long the job takes, in ms
const JOBS = {
  chop: { tile: 'tree', duration: CHOP_TIME },
  eat:  { tile: 'bush', duration: EAT_TIME },
};

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
const VILLAGERS = [
  { name: 'Ada',  color: 0xe74c3c }, // red
  { name: 'Bram', color: 0x3498db }, // blue
  { name: 'Cora', color: 0xf1c40f }, // yellow
];


// ---------------------------------------------------------------------
//  THE SCENE - Phaser calls create() once, then update() every frame
// ---------------------------------------------------------------------
class ColonyScene extends Phaser.Scene {

  create() {
    this.map = this.makeMap();   // build the grid of 'grass' / 'tree' / 'bush'
    // One "Graphics" object (a drawing pen) for the whole map. We keep it so
    // we can wipe it and repaint the map when a tree or bush is used up.
    this.mapGraphics = this.add.graphics();
    this.drawMap();              // paint it on screen
    this.villagers = this.makeVillagers();

    // The village's wood, and the text at the top-left that shows it.
    this.wood = 0;
    this.woodText = this.add.text(8, 8, 'Wood: 0', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    }).setDepth(20);

    // Things used to show who is selected (hidden until a click).
    this.selected = null;
    this.selectionRing = this.add.circle(0, 0, 14)   // no fill = just a ring
      .setStrokeStyle(2, 0xffffff)
      .setVisible(false);
    this.nameLabel = this.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#000000aa',          // see-through black box
      padding: { x: 4, y: 2 },
    })
      .setOrigin(0.5, 1)                     // anchor at bottom-center
      .setDepth(10)                          // draw on top of everything
      .setVisible(false);

    // The selected villager's food bar, shown just below them: a dark
    // background, with a colored bar on top that gets shorter as they get
    // hungry. Origin (0, 0.5) means "measured from the left edge", so
    // shrinking the bar keeps it lined up on the left.
    this.foodBarBack = this.add.rectangle(0, 0, 30, 5, 0x000000, 0.6)
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setVisible(false);
    this.foodBar = this.add.rectangle(0, 0, 30, 5, 0x2ecc71)
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);

    // Stop the browser's own right-click menu from popping up over the game,
    // because we use right-click for orders.
    this.input.mouse.disableContextMenu();

    // This runs on every mouse click anywhere in the game.
    // "objectsUnderPointer" is the list of clickable things under the mouse.
    this.input.on('pointerdown', (pointer, objectsUnderPointer) => {
      // RIGHT-click: give the selected villager an order.
      if (pointer.rightButtonDown()) {
        if (this.selected) {
          // Turn the pixel position of the mouse into a tile position.
          const tileX = Math.floor(pointer.x / TILE_SIZE);
          const tileY = Math.floor(pointer.y / TILE_SIZE);
          if (this.isTile(tileX, tileY, 'tree')) {
            this.orderJob(this.selected, 'chop', tileX, tileY);  // a tree: chop it
          } else if (this.isTile(tileX, tileY, 'bush')) {
            this.orderJob(this.selected, 'eat', tileX, tileY);   // a bush: eat
          } else {
            this.orderMove(this.selected, tileX, tileY);         // grass: walk there
          }
        }
        return; // right-clicks never change the selection
      }

      // LEFT-click on empty ground (not on a villager): clear the selection.
      if (objectsUnderPointer.length === 0) {
        this.select(null);
      }
    });
  }

  // Phaser gives update() two numbers: "time" (ms since the game started)
  // and "delta" (ms since the last frame, about 16 at 60 frames a second).
  update(time, delta) {
    // Everyone gets a little hungrier every frame. Over HUNGER_DRAIN_TIME
    // these little bits add up to 100, from full to empty.
    for (const villager of this.villagers) {
      villager.food -= (delta / HUNGER_DRAIN_TIME) * 100;
      if (villager.food < 0) {
        villager.food = 0;   // can't go below empty
      }
    }

    // If someone is selected, move the ring, name and food bar to wherever
    // that villager is right now, and show how full they are.
    if (this.selected) {
      const circle = this.selected.circle;
      this.selectionRing.setPosition(circle.x, circle.y);
      this.nameLabel.setPosition(circle.x, circle.y - 16);
      this.foodBarBack.setPosition(circle.x - 15, circle.y + 17);
      this.foodBar.setPosition(circle.x - 15, circle.y + 17);

      // Bar length: food 100 = full width, 50 = half width, 0 = nothing.
      const food = this.selected.food;
      this.foodBar.scaleX = food / 100;
      // Color: green when fed, yellow when getting hungry, red when starving.
      if (food > 50) {
        this.foodBar.setFillStyle(0x2ecc71);   // green
      } else if (food > 20) {
        this.foodBar.setFillStyle(0xf1c40f);   // yellow
      } else {
        this.foodBar.setFillStyle(0xe74c3c);   // red
      }
    }
  }


  // ----- MAP ----------------------------------------------------------

  // Make a 2D array: map[y][x] is 'grass', 'tree' or 'bush'.
  makeMap() {
    const map = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Math.random() gives a number from 0 to 1. Below 0.12 is a tree
        // (12%), from 0.12 to 0.16 is a bush (4%), the rest is grass.
        const roll = Math.random();
        if (roll < TREE_CHANCE) {
          row.push('tree');
        } else if (roll < TREE_CHANCE + BUSH_CHANCE) {
          row.push('bush');
        } else {
          row.push('grass');
        }
      }
      map.push(row);
    }
    return map;
  }

  // Paint every tile. We wipe the old picture first (clear), so calling
  // this again after a tree or bush is used up shows the map as it is now.
  drawMap() {
    const g = this.mapGraphics;
    g.clear();

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Turn tile position into pixel position.
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const cx = px + TILE_SIZE / 2;   // center of the tile
        const cy = py + TILE_SIZE / 2;

        // Grass under everything. Two slightly different greens in a
        // checkerboard so you can see the individual tiles.
        const grassColor = (x + y) % 2 === 0 ? 0x5fa84f : 0x58a048;
        g.fillStyle(grassColor);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        if (this.map[y][x] === 'tree') {
          // Trees: a brown trunk with a dark green round top.
          g.fillStyle(0x6b4226);           // brown
          g.fillRect(cx - 3, cy, 6, 12);
          g.fillStyle(0x2e6b2e);           // dark green
          g.fillCircle(cx, cy - 2, 11);
        } else if (this.map[y][x] === 'bush') {
          // Berry bushes: a low, round green bush with red berries.
          g.fillStyle(0x3d8b3d);           // bush green
          g.fillCircle(cx, cy + 2, 9);
          g.fillStyle(0xc0392b);           // berry red
          g.fillCircle(cx - 4, cy, 2);
          g.fillCircle(cx + 3, cy - 2, 2);
          g.fillCircle(cx + 1, cy + 5, 2);
        }
      }
    }
  }

  // Is tile (x, y) inside the map and of this kind ('grass', 'tree', 'bush')?
  isTile(x, y, kind) {
    const insideMap = x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT;
    return insideMap && this.map[y][x] === kind;
  }

  // Can a villager stand on this tile? Only on grass.
  isWalkable(x, y) {
    return this.isTile(x, y, 'grass');
  }

  // Convert a tile coordinate to the pixel at the center of that tile.
  tileCenter(tileNumber) {
    return tileNumber * TILE_SIZE + TILE_SIZE / 2;
  }


  // ----- VILLAGERS ----------------------------------------------------

  makeVillagers() {
    return VILLAGERS.map((info) => {
      // Keep picking random tiles until we land on grass.
      let x, y;
      do {
        x = Phaser.Math.Between(0, MAP_WIDTH - 1);
        y = Phaser.Math.Between(0, MAP_HEIGHT - 1);
      } while (!this.isWalkable(x, y));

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

      // Everything we need to know about one villager:
      const villager = {
        name: info.name,
        tileX: x,          // which tile they're on (or stepping onto)
        tileY: y,
        circle: circle,    // their body on screen
        marker: marker,    // where they've been told to go
        path: [],          // tiles still to walk to reach an order (empty = no order)
        waitTimer: null,   // the pause between wander steps, so we can cancel it
        job: null,         // the job to do when the path ends, like
                           // { type: 'chop', x: 5, y: 3 } (null = no job)
        workBar: workBar,  // the progress bar
        workTween: null,   // the bar's filling animation, so we can cancel a job
        // Food: 100 = full, 0 = starving. Everyone starts a bit different
        // (somewhere from 60 to 100) so they don't all get hungry together.
        food: Phaser.Math.Between(60, 100),
      };

      // Make the circle clickable. LEFT-click selects this villager.
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', (pointer) => {
        if (pointer.leftButtonDown()) {
          this.select(villager);
        }
      });

      // Start this villager's own loop: pause, step, pause, step...
      this.waitThenStep(villager);
      return villager;
    });
  }

  // Each villager runs their own loop:
  //   waitThenStep -> takeStep -> nextAction -> waitThenStep -> takeStep -> ...
  // After every step, nextAction() decides what to do next.

  // "What should I do now?" - asked after every step and after an order.
  nextAction(villager) {
    if (villager.path.length > 0) {
      // Still walking somewhere: take the next step right away.
      this.takeStep(villager);
    } else if (villager.job) {
      // Arrived next to the tree or bush we were sent to: start the job.
      this.startJob(villager);
    } else {
      // Nothing to do: hide the marker, rest a moment, then wander.
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
    }
  }

  // Pause for a random 0.5 to 2 seconds, then take a step.
  waitThenStep(villager) {
    const waitTime = Phaser.Math.Between(500, 2000);
    // We keep the timer so giveOrder() can cancel the pause.
    villager.waitTimer = this.time.delayedCall(waitTime, () => {
      villager.waitTimer = null;
      this.takeStep(villager);
    });
  }

  // Take ONE step: the next tile of an order if there is one,
  // otherwise a random neighboring grass tile.
  takeStep(villager) {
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
  }


  // ----- ORDERS -------------------------------------------------------

  // Tell a villager to walk to grass tile (x, y).
  orderMove(villager, x, y) {
    const path = this.findPath(villager.tileX, villager.tileY, x, y);

    // No way to get there (off the map, or walled in), or already
    // standing there: ignore the order.
    if (path === null || path.length === 0) {
      return;
    }
    this.giveOrder(villager, path, null, x, y);
  }

  // Tell a villager to do a job ('chop' or 'eat') at the tile (x, y).
  // You can't stand ON a tree or bush, so we look for the closest grass tile
  // NEXT TO it (above, below, left or right) and walk there.
  orderJob(villager, type, x, y) {
    let bestPath = null;
    for (const d of DIRECTIONS) {
      const path = this.findPath(villager.tileX, villager.tileY, x + d.dx, y + d.dy);
      // Keep this path if it exists and is shorter than the best so far.
      // (An empty path means they're already standing next to it.)
      if (path !== null && (bestPath === null || path.length < bestPath.length)) {
        bestPath = path;
      }
    }

    // No way to reach any side of it: ignore the order.
    if (bestPath === null) {
      return;
    }
    this.giveOrder(villager, bestPath, { type: type, x: x, y: y }, x, y);
  }

  // Shared by all orders: remember the route (and the job, if any), put the
  // marker on the target, and stop whatever the villager was doing.
  giveOrder(villager, path, job, markerX, markerY) {
    villager.path = path;
    villager.job = job;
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
  }


  // ----- JOBS (chopping and eating) -----------------------------------

  // Start the villager's job: show the bar and fill it up.
  startJob(villager) {
    const job = villager.job;
    const jobInfo = JOBS[job.type];

    // Someone else may have used up this tree or bush already. Then carry on.
    if (!this.isTile(job.x, job.y, jobInfo.tile)) {
      villager.job = null;
      this.nextAction(villager);
      return;
    }

    // Put the empty bar just above the tree or bush.
    const bar = villager.workBar;
    bar.setPosition(this.tileCenter(job.x) - 12, job.y * TILE_SIZE - 3);
    bar.scaleX = 0;
    bar.setVisible(true);

    // Fill the bar over the job's duration. When it's full, the job is done.
    villager.workTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      duration: jobInfo.duration,
      onComplete: () => this.finishJob(villager),
    });
  }

  // The bar is full: the job is done.
  finishJob(villager) {
    villager.workTween = null;   // the animation has already finished
    this.stopWorkBar(villager);
    const job = villager.job;
    villager.job = null;

    // Only if the tree or bush is still there (two villagers might have
    // been sent to the same one, and only the first one gets it).
    if (this.isTile(job.x, job.y, JOBS[job.type].tile)) {
      this.map[job.y][job.x] = 'grass';   // it's used up: the tile becomes grass...
      this.drawMap();                      // ...so repaint the map

      if (job.type === 'chop') {
        this.wood += WOOD_PER_TREE;
        this.woodText.setText('Wood: ' + this.wood);
      } else if (job.type === 'eat') {
        villager.food = 100;               // a full belly
      }
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  }

  // Stop the job's animation and hide the bar.
  stopWorkBar(villager) {
    if (villager.workTween) {
      villager.workTween.stop();
      villager.workTween = null;
    }
    villager.workBar.setVisible(false);
  }


  // ----- PATHFINDING --------------------------------------------------
  //
  // How do we find a way around trees and bushes? Picture dropping a pebble
  // in a pond on the villager's tile. The ripple spreads out one tile at a
  // time in every direction, flowing around obstacles. Every tile the ripple
  // reaches remembers which tile it came from. When the ripple reaches the
  // target, we follow those "came from" notes backwards to the villager, and
  // that's the route. Because the ripple spreads evenly, the first route
  // found is always a shortest one. (Programmers call this "breadth-first
  // search".)
  //
  // Returns a list of tiles to walk, like [{x: 3, y: 4}, {x: 4, y: 4}, ...]
  // (not including the start tile), or null if there's no way there.
  findPath(startX, startY, goalX, goalY) {
    if (!this.isWalkable(goalX, goalY)) {
      return null;
    }

    // Tiles are stored by a name like "3,4" (x=3, y=4).
    const tileName = (x, y) => `${x},${y}`;

    // cameFrom: for every tile the ripple has reached, which tile it came from.
    // The start tile came from nowhere (null).
    const cameFrom = new Map();
    cameFrom.set(tileName(startX, startY), null);

    // The "edge of the ripple": tiles waiting to spread further, oldest first.
    const queue = [{ x: startX, y: startY }];

    while (queue.length > 0) {
      const current = queue.shift();

      // Reached the target? Follow the notes backwards to build the route.
      if (current.x === goalX && current.y === goalY) {
        const path = [];
        let tile = current;
        while (cameFrom.get(tileName(tile.x, tile.y)) !== null) {
          path.unshift(tile);   // add to the FRONT, since we're going backwards
          tile = cameFrom.get(tileName(tile.x, tile.y));
        }
        return path;
      }

      // Spread to each neighbor that is grass and not reached yet.
      for (const d of DIRECTIONS) {
        const nx = current.x + d.dx;
        const ny = current.y + d.dy;
        if (this.isWalkable(nx, ny) && !cameFrom.has(tileName(nx, ny))) {
          cameFrom.set(tileName(nx, ny), current);
          queue.push({ x: nx, y: ny });
        }
      }
    }

    // The ripple ran out of tiles without reaching the target.
    return null;
  }

  // Select a villager (or pass null to clear the selection).
  select(villager) {
    this.selected = villager;
    const show = villager !== null;
    this.selectionRing.setVisible(show);
    this.nameLabel.setVisible(show);
    this.foodBarBack.setVisible(show);
    this.foodBar.setVisible(show);
    if (show) {
      this.nameLabel.setText(villager.name);
    }
  }
}


// ---------------------------------------------------------------------
//  START THE GAME
// ---------------------------------------------------------------------
new Phaser.Game({
  type: Phaser.AUTO,                   // let Phaser pick the best renderer
  width: MAP_WIDTH * TILE_SIZE,        // 25 * 32 = 800 pixels
  height: MAP_HEIGHT * TILE_SIZE,      // 18 * 32 = 576 pixels
  backgroundColor: '#000000',
  scene: ColonyScene,
});
