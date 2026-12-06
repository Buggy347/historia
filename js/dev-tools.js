// dev-tools.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dev tools (press `): shortcuts for testing. Methods of the colony
//  scene and the dev panel of the UI scene.

Object.assign(ColonyScene.prototype, {

  // ----- DEV TOOLS -----
  // Shortcuts for testing, used by the dev panel (press ` to open it).

  // Jump to the start of the next day.
  devNextDay() {
    this.calendar.timeToday = 0;
    this.nextDay();
  },

  // Jump to day 1 of the next season (one day at a time, so everything that
  // happens on a new day, like the summer harvest, still happens).
  devNextSeason() {
    do {
      this.devNextDay();
    } while (this.calendar.day !== 1);
  },

  // Add (or, with a negative amount, take away) stock of an item (a key of ITEMS).
  devAddStock(type, amount) {
    this.addStock(type, amount);
  },

  // Set the food bar of the selected villager (or everyone, if nobody is
  // selected): 100 = full, 25 = hungry, 0 = starving.
  devSetHunger(level) {
    const who = this.selection.length > 0 ? this.selection : this.villagers;
    for (const villager of who) {
      villager.food = level;
    }
  },

  // Set the health of the selected villager (or everyone, if nobody is
  // selected). 0 kills them, through the normal hurt(), so the banner shows.
  devSetHealth(level) {
    const who = [...(this.selection.length > 0 ? this.selection : this.villagers)];
    for (const villager of who) {
      if (level <= 0) {
        this.hurt(villager, villager.health, 'mysterious causes (dev tools)');
      } else {
        villager.health = level;
      }
    }
  },

  // Every picked bush gets its berries back right now (and nobody is
  // waiting to regrow any more).
  devRegrowAll() {
    this.regrowing = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.map[y][x] === 'emptyBush') {
          this.map[y][x] = 'bush';
        }
      }
    }
    this.drawMap();
  },

  // Every sapling grows into its plant right now.
  devGrowAll() {
    for (const g of this.growing) {
      const info = PLANTS[g.plant];
      if (info && this.isTile(g.x, g.y, info.sapling)) {
        this.map[g.y][g.x] = info.becomes;
      }
    }
    this.growing = [];
    this.drawMap();
  },
});

Object.assign(UIScene.prototype, {

  // ----- DEV TOOLS PANEL (left side, opened with the ` key) ------------
  // Buttons that cheat, to make testing quicker. Hidden until you press `
  // (the key under Esc), so normal play looks the same.
  makeDevPanel() {
    const colony = this.colony;
    const x = 8;
    const y = 146;
    const rowHeight = 26;

    // Each row: a label, then buttons. Each button is [text, what it does].
    const rows = [
      ['Time', [
        ['+1 day', () => colony.devNextDay()],
        ['Next season', () => colony.devNextSeason()],
        ['10×', () => colony.setSpeed(10)],
      ]],
      // One row per item (see ITEMS): berries, wood, tree seeds...
      ...ITEM_ORDER.map((item) => [ITEMS[item].name, [
        ['-10', () => colony.devAddStock(item, -10)],
        ['+10', () => colony.devAddStock(item, 10)],
      ]]),
      ['Hunger', [
        ['Full', () => colony.devSetHunger(100)],
        ['Hungry', () => colony.devSetHunger(25)],
        ['Starving', () => colony.devSetHunger(0)],
      ]],
      ['Health', [
        ['Full', () => colony.devSetHealth(100)],
        ['Half', () => colony.devSetHealth(50)],
        ['10%', () => colony.devSetHealth(10)],
        ['0 (dies)', () => colony.devSetHealth(0)],
      ]],
      ['Harvest', [
        ['Good', () => colony.setHarvest('good')],
        ['Normal', () => colony.setHarvest('normal')],
        ['Bad', () => colony.setHarvest('bad')],
      ]],
      ['Nature', [
        ['Regrow all bushes', () => colony.devRegrowAll()],
        ['Grow saplings', () => colony.devGrowAll()],
      ]],
      ['Village', [
        ['Newcomer', () => {
          // A traveler asks to join right away (food doesn't matter here).
          if (colony.villagers.length >= MAX_VILLAGERS) {
            this.showNote('The village is full (' + MAX_VILLAGERS + ' villagers)');
          } else {
            colony.offerNewcomer();
          }
        }],
        // A raid right now (the real event: banner, raiders after the stockpile).
        ['Raid', () => {
          if (colony.raid) {
            this.showNote('A raid is already going on');
          } else {
            colony.startRaid();
          }
        }],
      ]],
      ['Sickness', [
        // The selected villagers (or a random one) catch the plague.
        ['Plague', () => {
          const targets = colony.selection.length > 0 ? colony.selection
            : [Phaser.Utils.Array.GetRandom(colony.villagers)];
          const caught = targets.filter((v) => colony.makeSick(v, 'plague')).length;
          if (caught === 0) {
            this.showNote('Already sick or immune');
          }
        }],
        ['Cure all', () => colony.cureAll()],
        // The Black Death event right now (it still happens on its date too).
        ['Black Death', () => colony.startOutbreak('blackDeath')],
      ]],
      ['Raiders', [
        ['Spawn ' + DEV_RAIDER_GROUP, () => {
          if (colony.spawnFighters('raiders', DEV_RAIDER_GROUP) === 0) {
            this.showNote('No edge with a way to the stockpile');
          }
        }],
        // Through the normal hurt(), so the third click kills them.
        ['Hurt all', () => {
          for (const f of [...colony.fighters]) {
            colony.hurt(f, 40, 'dev tools');
          }
        }],
        ['Remove all', () => colony.removeAllFighters()],
      ]],
    ];

    // Everything goes in a container, so it can be shown and hidden at once.
    this.devPanel = this.add.container(x, y);
    const width = 270;
    const height = 30 + rows.length * rowHeight + 22;
    const background = this.add.rectangle(0, 0, width, height, 0x000000, 0.75)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xe67e22)   // orange edge: "this is a dev thing"
      .setInteractive();             // clicks on it don't fall through to the map
    const title = this.add.text(8, 6, 'DEV TOOLS   (` to close)', {
      fontFamily: 'Arial', fontSize: '13px', color: '#e67e22', fontStyle: 'bold',
    });
    this.devPanel.add([background, title]);

    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 6, y: 3 },
    };
    rows.forEach(([label, buttons], i) => {
      const rowY = 30 + i * rowHeight;
      this.devPanel.add(this.add.text(8, rowY + 3, label, {
        fontFamily: 'Arial', fontSize: '12px', color: '#aaaaaa',
      }));
      let buttonX = 64;   // buttons start after the label
      for (const [text, action] of buttons) {
        const button = this.add.text(buttonX, rowY, text, buttonStyle)
          .setInteractive({ useHandCursor: true });
        button.on('pointerdown', action);
        this.devPanel.add(button);
        buttonX += button.width + 4;
      }
    });

    // A note under the buttons: who the Hunger buttons affect.
    this.devPanel.add(this.add.text(8, 30 + rows.length * rowHeight, 'Hunger, Health: the selected villager, or everyone', {
      fontFamily: 'Arial', fontSize: '11px', color: '#888888', fontStyle: 'italic',
    }));

    this.devPanel.setVisible(false);
    this.devArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.devArea);

    // The ` key opens and closes the panel.
    this.input.keyboard.addKey('BACKTICK').on('down', () => {
      const open = !this.devPanel.visible;
      this.devPanel.setVisible(open);
      this.devArea.hidden = !open;
    });
  },
});
