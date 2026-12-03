// =====================================================================
//  Historia - a tiny colony sim (step 1)
//  A grass-and-trees map with three villagers who wander around.
//  Click a villager to see their name.
// =====================================================================


// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels on screen
const MAP_WIDTH = 25;      // how many tiles across
const MAP_HEIGHT = 18;     // how many tiles down
const TREE_CHANCE = 0.12;  // 12% of tiles become trees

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
    this.drawMap();              // paint it on screen
    this.villagers = this.makeVillagers();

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

    // Clicking empty ground (not on a villager) clears the selection.
    // "objectsUnderPointer" is the list of clickable things under the mouse.
    this.input.on('pointerdown', (pointer, objectsUnderPointer) => {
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

  // Paint every tile using one "Graphics" object (a drawing pen).
  drawMap() {
    const g = this.add.graphics();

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

      // A villager = their name, their tile position, and their circle.
      const villager = { name: info.name, tileX: x, tileY: y, circle: circle };

      // Make the circle clickable, and select this villager when clicked.
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', () => this.select(villager));

      // Start this villager's own wandering loop.
      this.wander(villager);
      return villager;
    });
  }

  // The wandering loop: wait a moment, step to a random neighbor tile,
  // then call wander() again. Each villager runs this on their own.
  wander(villager) {
    const waitTime = Phaser.Math.Between(500, 2000); // 0.5 to 2 seconds

    this.time.delayedCall(waitTime, () => {
      // The four possible steps: right, left, down, up.
      const steps = [
        { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
        { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
      ];

      // Keep only steps that land on grass inside the map.
      const goodSteps = steps.filter((s) =>
        this.isWalkable(villager.tileX + s.dx, villager.tileY + s.dy));

      // Boxed in by trees? Just wait and try again later.
      if (goodSteps.length === 0) {
        this.wander(villager);
        return;
      }

      // Pick one of the good steps at random and remember the new tile.
      const step = Phaser.Utils.Array.GetRandom(goodSteps);
      villager.tileX += step.dx;
      villager.tileY += step.dy;

      // Slide the circle smoothly to the new tile (a "tween"),
      // and when it arrives, start the loop again.
      this.tweens.add({
        targets: villager.circle,
        x: this.tileCenter(villager.tileX),
        y: this.tileCenter(villager.tileY),
        duration: 400,                 // milliseconds
        onComplete: () => this.wander(villager),
      });
    });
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
