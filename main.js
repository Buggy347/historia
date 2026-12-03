// =====================================================================
//  Historia - a tiny colony sim
//  A map of grass, trees and berry bushes with three villagers.
//  Arrow keys or WASD move the camera; the mouse wheel zooms.
//  Left-click a villager to see their name and food bar. Then:
//    - right-click grass to send them there (they walk around obstacles)
//    - right-click a tree to have them chop it down for wood
//    - right-click a berry bush to have them eat from it
// =====================================================================


// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels (at normal zoom)
const MAP_WIDTH = 80;      // how many tiles across
const MAP_HEIGHT = 60;     // how many tiles down

// The game window. It's smaller than the map, so it works like a camera
// looking at one part of the map at a time.
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 576;

const CAMERA_SPEED = 500;  // how fast the camera moves, in pixels per second
const MIN_ZOOM = 0.5;      // most zoomed out (see more of the map)
const MAX_ZOOM = 2;        // most zoomed in (see things bigger)
const TREE_CHANCE = 0.12;  // 12% of tiles become trees
const BUSH_CHANCE = 0.04;  // 4% of tiles become berry bushes

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree
const EAT_TIME = 2000;        // ms it takes to eat from a berry bush (2 seconds)

// After a bush is eaten, its berries grow back after a random wait
// somewhere between these two times.
const REGROW_MIN_TIME = 30000;  // ms: 30 seconds
const REGROW_MAX_TIME = 90000;  // ms: 90 seconds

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

  constructor() {
    super('Colony');   // the scene's name, so other code can refer to it
  }

  create() {
    this.map = this.makeMap();   // build the grid of 'grass' / 'tree' / 'bush'
    // How the map gets on screen:
    //  - mapGraphics is a drawing pen. It's NOT shown directly, because a big
    //    drawing gets redrawn every frame, and that's slow for 4,800 tiles.
    //  - mapPicture is like a photo. We draw with the pen once, take a photo
    //    of the result, and only the photo is shown. That's fast. When a tree
    //    or bush is used up, drawMap() redraws and retakes the photo.
    this.mapGraphics = this.make.graphics({}, false);   // false = not shown
    this.mapPicture = this.add.renderTexture(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)
      .setOrigin(0, 0);         // position it by its top-left corner
    this.drawMap();              // paint it on screen
    this.villagers = this.makeVillagers();

    // The village's wood. We write it in the "registry", a shared notebook
    // that every scene can read. The on-screen UI scene shows it.
    this.wood = 0;
    this.registry.set('wood', this.wood);

    // Start the UI scene: a see-through layer on top of the game for
    // things that stay put on screen (the Wood counter, the controls help).
    this.scene.launch('UI');

    // ----- CAMERA -----
    const cam = this.cameras.main;
    // The camera can't move past the edges of the map.
    cam.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
    // Start looking at the middle of the map, where the villagers are.
    cam.centerOn(MAP_WIDTH * TILE_SIZE / 2, MAP_HEIGHT * TILE_SIZE / 2);

    // Keyboard: the arrow keys, plus W A S D.
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');

    // Mouse wheel: zoom in and out. "deltaY" is how far the wheel turned:
    // positive when you roll it toward you (zoom out), negative away (zoom in).
    this.input.on('wheel', (pointer, objectsUnderPointer, deltaX, deltaY) => {
      const newZoom = cam.zoom - deltaY * 0.001;
      // Clamp = keep the number between MIN_ZOOM and MAX_ZOOM.
      cam.setZoom(Phaser.Math.Clamp(newZoom, MIN_ZOOM, MAX_ZOOM));
    });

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
          // Turn the mouse position into a tile position. pointer.x/y is where
          // the mouse is in the game WINDOW. Because the camera may be moved
          // or zoomed, we ask the camera where that is ON THE MAP.
          const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
          const tileX = Math.floor(world.x / TILE_SIZE);
          const tileY = Math.floor(world.y / TILE_SIZE);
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
    this.moveCamera(delta);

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


  // Move the camera while arrow keys or WASD are held down.
  moveCamera(delta) {
    const cam = this.cameras.main;
    // Distance to move this frame. "delta / 1000" turns milliseconds into
    // seconds. We divide by the zoom so that, zoomed in or out, the camera
    // seems to move at the same speed on screen.
    const distance = CAMERA_SPEED * (delta / 1000) / cam.zoom;

    if (this.cursors.left.isDown || this.wasd.A.isDown)  { cam.scrollX -= distance; }
    if (this.cursors.right.isDown || this.wasd.D.isDown) { cam.scrollX += distance; }
    if (this.cursors.up.isDown || this.wasd.W.isDown)    { cam.scrollY -= distance; }
    if (this.cursors.down.isDown || this.wasd.S.isDown)  { cam.scrollY += distance; }
    // (The camera's bounds stop it from going past the map edges.)
  }


  // ----- MAP ----------------------------------------------------------

  // Make a 2D array: map[y][x] is 'grass', 'tree' or 'bush'.
  // (Later, eaten bushes become 'emptyBush' until their berries grow back.)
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
        } else if (this.map[y][x] === 'emptyBush') {
          // An eaten bush: the same bush, but no berries (yet).
          g.fillStyle(0x3d8b3d);           // bush green
          g.fillCircle(cx, cy + 2, 9);
        }
      }
    }

    // Take the "photo": wipe the old picture and copy the new drawing onto it.
    this.mapPicture.clear();
    this.mapPicture.draw(g);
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
      // Keep picking random tiles near the middle of the map (within 5 tiles
      // of the center) until we land on grass. The camera starts there too.
      const midX = Math.floor(MAP_WIDTH / 2);
      const midY = Math.floor(MAP_HEIGHT / 2);
      let x, y;
      do {
        x = Phaser.Math.Between(midX - 5, midX + 5);
        y = Phaser.Math.Between(midY - 5, midY + 5);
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
      if (job.type === 'chop') {
        this.map[job.y][job.x] = 'grass';      // the tree is gone: now it's grass
        this.wood += WOOD_PER_TREE;
        this.registry.set('wood', this.wood);  // the UI scene shows the new total
      } else if (job.type === 'eat') {
        this.map[job.y][job.x] = 'emptyBush';  // the bush stays, the berries are gone
        villager.food = 100;                   // a full belly
        this.regrowLater(job.x, job.y);
      }
      this.drawMap();   // the map changed, so repaint it
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  }

  // Set a timer: after a random wait, the berries on bush (x, y) grow back.
  regrowLater(x, y) {
    const waitTime = Phaser.Math.Between(REGROW_MIN_TIME, REGROW_MAX_TIME);
    this.time.delayedCall(waitTime, () => {
      if (this.isTile(x, y, 'emptyBush')) {
        this.map[y][x] = 'bush';   // berries again!
        this.drawMap();
      }
    });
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
//  THE UI SCENE - a see-through layer drawn on top of the game.
//  It has its own camera that never moves or zooms, so everything here
//  stays in the same place on screen, like a sticker on the camera lens.
// ---------------------------------------------------------------------
class UIScene extends Phaser.Scene {

  constructor() {
    super('UI');
  }

  create() {
    const style = {
      fontFamily: 'Arial',
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    };

    // Wood counter, top-left. Starts with whatever the registry says.
    const woodText = this.add.text(8, 8, 'Wood: ' + this.registry.get('wood'),
      { ...style, fontSize: '16px' });

    // Whenever the colony writes a new 'wood' number in the registry,
    // Phaser tells us, and we update the text.
    this.registry.events.on('changedata-wood', (parent, value) => {
      woodText.setText('Wood: ' + value);
    });

    // A small reminder of the controls, bottom-left.
    this.add.text(8, VIEW_HEIGHT - 8,
      'Arrows / WASD: move camera   Wheel: zoom   Left-click: select   Right-click: order',
      { ...style, fontSize: '12px' })
      .setOrigin(0, 1);   // anchor at its bottom-left corner
  }
}


// ---------------------------------------------------------------------
//  START THE GAME
// ---------------------------------------------------------------------
new Phaser.Game({
  type: Phaser.AUTO,                   // let Phaser pick the best renderer
  width: VIEW_WIDTH,                   // the game window: 800 x 576 pixels
  height: VIEW_HEIGHT,
  backgroundColor: '#000000',
  // Both scenes. The first one (the colony) starts by itself, and it
  // launches the UI scene on top.
  scene: [ColonyScene, UIScene],
});
