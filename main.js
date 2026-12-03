// =====================================================================
//  Historia - a tiny colony sim
//  A grass-and-trees map with three villagers who wander around.
//  Left-click a villager to see their name.
//  Then right-click grass to send them there (they walk around trees),
//  or right-click a tree to have them chop it down for wood.
// =====================================================================


// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels on screen
const MAP_WIDTH = 25;      // how many tiles across
const MAP_HEIGHT = 18;     // how many tiles down
const TREE_CHANCE = 0.12;  // 12% of tiles become trees

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree

// The four ways a villager can step: right, left, down, up.
// dx/dy mean "how much x and y change".
const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
  { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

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
    this.map = this.makeMap();   // build the grid of 'grass' / 'tree'
    // One "Graphics" object (a drawing pen) for the whole map. We keep it so
    // we can wipe it and repaint the map when a tree is chopped down.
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
          if (this.isTree(tileX, tileY)) {
            this.orderChop(this.selected, tileX, tileY);  // a tree: chop it
          } else {
            this.orderMove(this.selected, tileX, tileY);  // grass: walk there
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

  update() {
    // Every frame: if someone is selected, move the ring and the name
    // label to wherever that villager is right now.
    if (this.selected) {
      const circle = this.selected.circle;
      this.selectionRing.setPosition(circle.x, circle.y);
      this.nameLabel.setPosition(circle.x, circle.y - 16);
    }
  }


  // ----- MAP ----------------------------------------------------------

  // Make a 2D array: map[y][x] is either 'grass' or 'tree'.
  makeMap() {
    const map = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Math.random() gives a number from 0 to 1, so this is a coin flip
        // that comes up "tree" about 12% of the time.
        row.push(Math.random() < TREE_CHANCE ? 'tree' : 'grass');
      }
      map.push(row);
    }
    return map;
  }

  // Paint every tile. We wipe the old picture first (clear), so calling
  // this again after a tree is chopped shows the map as it is now.
  drawMap() {
    const g = this.mapGraphics;
    g.clear();

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Turn tile position into pixel position.
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Grass under everything. Two slightly different greens in a
        // checkerboard so you can see the individual tiles.
        const grassColor = (x + y) % 2 === 0 ? 0x5fa84f : 0x58a048;
        g.fillStyle(grassColor);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Trees: a brown trunk with a dark green round top.
        if (this.map[y][x] === 'tree') {
          const cx = px + TILE_SIZE / 2;   // center of the tile
          const cy = py + TILE_SIZE / 2;
          g.fillStyle(0x6b4226);           // brown
          g.fillRect(cx - 3, cy, 6, 12);
          g.fillStyle(0x2e6b2e);           // dark green
          g.fillCircle(cx, cy - 2, 11);
        }
      }
    }
  }

  // Is this tile inside the map and walkable (grass)?
  isWalkable(x, y) {
    const insideMap = x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT;
    return insideMap && this.map[y][x] === 'grass';
  }

  // Is this tile inside the map and a tree?
  isTree(x, y) {
    const insideMap = x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT;
    return insideMap && this.map[y][x] === 'tree';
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

      // A small bar shown above a tree while this villager chops it.
      // Its origin is its LEFT edge, so when we stretch it (scaleX from
      // 0 to 1) it grows from left to right, like a loading bar.
      const chopBar = this.add.rectangle(0, 0, 24, 4, 0xf5deb3)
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
        chopTarget: null,  // the tree {x, y} to chop when the path ends (null = none)
        chopBar: chopBar,  // the progress bar
        chopTween: null,   // the bar's filling animation, so we can cancel a chop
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
    } else if (villager.chopTarget) {
      // Arrived next to the tree we were sent to: start chopping.
      this.startChopping(villager);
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

      // Boxed in by trees? Just wait and try again later.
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

  // Tell a villager to chop down the tree at (treeX, treeY).
  // You can't stand ON a tree, so we look for the closest grass tile
  // NEXT TO the tree (above, below, left or right) and walk there.
  orderChop(villager, treeX, treeY) {
    let bestPath = null;
    for (const d of DIRECTIONS) {
      const path = this.findPath(villager.tileX, villager.tileY, treeX + d.dx, treeY + d.dy);
      // Keep this path if it exists and is shorter than the best so far.
      // (An empty path means they're already standing next to the tree.)
      if (path !== null && (bestPath === null || path.length < bestPath.length)) {
        bestPath = path;
      }
    }

    // No way to reach any side of the tree: ignore the order.
    if (bestPath === null) {
      return;
    }
    this.giveOrder(villager, bestPath, { x: treeX, y: treeY }, treeX, treeY);
  }

  // Shared by both orders: remember the route (and the tree to chop, if any),
  // put the marker on the target, and stop whatever the villager was doing.
  giveOrder(villager, path, chopTarget, markerX, markerY) {
    villager.path = path;
    villager.chopTarget = chopTarget;
    villager.marker.setPosition(this.tileCenter(markerX), this.tileCenter(markerY));
    villager.marker.setVisible(true);

    if (villager.chopTween) {
      // They were chopping: stop the chop (the tree stays), start the new order.
      this.stopChopBar(villager);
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


  // ----- CHOPPING -----------------------------------------------------

  // Start chopping the villager's target tree: show the bar and fill it up.
  startChopping(villager) {
    const tree = villager.chopTarget;

    // Someone else may have chopped this tree already. Then just carry on.
    if (!this.isTree(tree.x, tree.y)) {
      villager.chopTarget = null;
      this.nextAction(villager);
      return;
    }

    // Put the empty bar just above the tree.
    const bar = villager.chopBar;
    bar.setPosition(this.tileCenter(tree.x) - 12, tree.y * TILE_SIZE - 3);
    bar.scaleX = 0;
    bar.setVisible(true);

    // Fill the bar over CHOP_TIME. When it's full, the tree comes down.
    villager.chopTween = this.tweens.add({
      targets: bar,
      scaleX: 1,
      duration: CHOP_TIME,
      onComplete: () => this.finishChopping(villager),
    });
  }

  // The bar is full: the tree comes down and the village gets wood.
  finishChopping(villager) {
    villager.chopTween = null;   // the animation has already finished
    this.stopChopBar(villager);
    const tree = villager.chopTarget;
    villager.chopTarget = null;

    // Only if it's still a tree (two villagers might have chopped the same one).
    if (this.isTree(tree.x, tree.y)) {
      this.map[tree.y][tree.x] = 'grass';  // the tile becomes grass...
      this.drawMap();                       // ...so repaint the map
      this.wood += WOOD_PER_TREE;
      this.woodText.setText('Wood: ' + this.wood);
    }

    this.nextAction(villager);  // nothing left to do: rest, then wander
  }

  // Stop the chopping animation and hide the bar.
  stopChopBar(villager) {
    if (villager.chopTween) {
      villager.chopTween.stop();
      villager.chopTween = null;
    }
    villager.chopBar.setVisible(false);
  }


  // ----- PATHFINDING --------------------------------------------------
  //
  // How do we find a way around the trees? Picture dropping a pebble in a
  // pond on the villager's tile. The ripple spreads out one tile at a time
  // in every direction, flowing around trees. Every tile the ripple reaches
  // remembers which tile it came from. When the ripple reaches the target,
  // we follow those "came from" notes backwards to the villager, and that's
  // the route. Because the ripple spreads evenly, the first route found is
  // always a shortest one. (Programmers call this "breadth-first search".)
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
