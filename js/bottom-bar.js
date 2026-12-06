// bottom-bar.js - part of Historia (see DESIGN.md for how the files fit together).
//  The bar along the bottom of the screen, with buttons that open and close
//  panels above it: Villagers (a table with details) and Build. Methods of
//  the UI scene.

Object.assign(UIScene.prototype, {

  // Make the bar and its panels. Only one panel is open at a time.
  makeBottomBar() {
    const barY = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT;
    this.openPanel = null;   // which panel is open: 'villagers', 'build' or null

    // The bar itself: a dark strip across the bottom. (Interactive, so clicks
    // on it don't reach the map.)
    this.add.rectangle(0, barY, VIEW_WIDTH, BOTTOM_BAR_HEIGHT, 0x111111, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.uiAreas.push({ x: 0, y: barY, width: VIEW_WIDTH, height: BOTTOM_BAR_HEIGHT });

    // The buttons, left to right.
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#444444', padding: { x: 14, y: 6 },
    };
    this.barButtons = {};
    let x = 8;
    for (const [name, label] of [['villagers', 'Villagers'], ['build', 'Build'], ['gather', 'Actions'], ['zone', 'Stockpile']]) {
      const button = this.add.text(x, barY + BOTTOM_BAR_HEIGHT / 2, label, buttonStyle)
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.togglePanel(name));
      this.barButtons[name] = button;
      x += button.width + 6;
    }

    // The panels, sitting just above the bar (hidden until opened).
    this.panels = {
      villagers: this.makeVillagersPanel(barY),
      build: this.makeBuildPanel(barY),
      gather: this.makeGatherPanel(barY),
      zone: this.makeZonePanel(barY),
    };

    // Build mode decides whether the Build panel is open, so the B key, Esc
    // and the Build button always agree: whatever turns build mode on or off,
    // the panel follows. Gather mode and the Gather panel work the same way.
    this.listen('buildMode', (parent, on) => {
      if (on) {
        this.setOpenPanel('build');
      } else if (this.openPanel === 'build') {
        this.setOpenPanel(null);
      }
    });
    this.listen('gatherMode', (parent, on) => {
      if (on) {
        this.setOpenPanel('gather');
      } else if (this.openPanel === 'gather') {
        this.setOpenPanel(null);
      }
    });
    this.listen('zoneMode', (parent, on) => {
      if (on) {
        this.setOpenPanel('zone');
      } else if (this.openPanel === 'zone') {
        this.setOpenPanel(null);
      }
    });
  },

  // A bar button was clicked: open that panel, or close it if it's open.
  togglePanel(name) {
    if (name === 'build') {
      // The Build panel is build mode: switch build mode, and the panel
      // follows (see the listener in makeBottomBar).
      this.colony.setBuildMode(!this.colony.buildMode);
      return;
    }
    if (name === 'gather') {
      // The same for the Gather panel and gather mode...
      this.colony.setGatherMode(!this.colony.gatherMode);
      return;
    }
    if (name === 'zone') {
      // ...and for the Stockpile panel and stockpile mode.
      this.colony.setZoneMode(!this.colony.zoneMode);
      return;
    }
    if (this.openPanel === name) {
      this.setOpenPanel(null);
    } else {
      // Leaving the Build, Gather or Stockpile panel = leaving that mode.
      if (this.colony.buildMode) {
        this.colony.setBuildMode(false);
      }
      if (this.colony.gatherMode) {
        this.colony.setGatherMode(false);
      }
      if (this.colony.zoneMode) {
        this.colony.setZoneMode(false);
      }
      this.setOpenPanel(name);
    }
  },

  // Show one panel (or none, with null), and color its button yellow.
  setOpenPanel(name) {
    this.openPanel = name;
    for (const key of Object.keys(this.panels)) {
      const open = key === name;
      this.panels[key].container.setVisible(open);
      this.panels[key].area.hidden = !open;   // closed panels don't block the map
      this.barButtons[key]
        .setBackgroundColor(open ? '#f1c40f' : '#444444')
        .setColor(open ? '#000000' : '#ffffff');
    }
    this.updateVillagersPanel();   // fill the table straight away (if it's open)
  },

  // A panel's frame: a dark box above the bar, with a title. Returns the
  // container to put things in, and its screen area (for isOverUI).
  makePanelFrame(barY, width, height, title) {
    const x = 8;
    const y = barY - height - 4;
    const container = this.add.container(x, y).setVisible(false);
    const background = this.add.rectangle(0, 0, width, height, 0x000000, 0.8)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x666666)
      .setInteractive();   // clicks on the panel don't fall through to the map
    container.add([
      background,
      this.add.text(10, 6, title, {
        fontFamily: 'Arial', fontSize: '13px', color: '#f1c40f', fontStyle: 'bold',
      }),
    ]);
    const area = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(area);
    return { container: container, area: area, background: background, barY: barY };
  },

  // Make a panel taller or shorter, keeping its bottom just above the bar.
  setPanelHeight(panel, height) {
    panel.background.setSize(panel.area.width, height);
    panel.background.input.hitArea.setSize(panel.area.width, height);   // where it catches clicks
    panel.container.y = panel.barY - height - 4;
    panel.area.y = panel.container.y;
    panel.area.height = height;
  },

  // ----- VILLAGERS PANEL -----
  // A table: one row per villager, with what they're doing, food, health,
  // what they carry, and Find / Follow buttons. The panel's height fits the
  // number of villagers (see makeVillagerRows).
  makeVillagersPanel(barY) {
    const panel = this.makePanelFrame(barY, 620, 70, 'VILLAGERS');
    const head = { fontFamily: 'Arial', fontSize: '11px', color: '#999999' };
    this.villagerColumns = { name: 10, doing: 88, food: 268, health: 318, carrying: 378, find: 478, follow: 524, stop: 574 };
    const c = this.villagerColumns;
    // Column headings, on the line under the title.
    panel.container.add([
      this.add.text(c.name + 16, 24, 'Name', head),
      this.add.text(c.doing, 24, 'Doing', head),
      this.add.text(c.food, 24, 'Food', head),
      this.add.text(c.health, 24, 'Health', head),
      this.add.text(c.carrying, 24, 'Carrying', head),
    ]);
    panel.rows = [];
    panel.rowsFor = '';   // which villagers the rows were made for (their ids)
    return panel;
  },

  // Make the table rows again, for the villagers alive right now.
  makeVillagerRows() {
    const panel = this.panels.villagers;
    for (const row of panel.rows) {
      for (const thing of row.things) {
        thing.destroy();
      }
    }
    const c = this.villagerColumns;
    const text = { fontFamily: 'Arial', fontSize: '12px', color: '#ffffff' };
    const smallButton = {
      fontFamily: 'Arial', fontSize: '11px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 6, y: 2 },
    };
    panel.rows = this.colony.villagers.map((villager, i) => {
      const y = 42 + i * 24;
      // The row's background: click it to select the villager and find them.
      const background = this.add.rectangle(4, y - 2, 612, 22, 0xffffff, 0.06)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      background.on('pointerdown', () => {
        this.colony.select(villager);
        this.colony.panTo(villager);
      });
      const dot = this.add.circle(c.name + 6, y + 9, 5, villager.color);
      const name = this.add.text(c.name + 16, y + 2, (i + 1) + ' ' + villager.name,
        { ...text, fontStyle: 'bold' });
      // fixedWidth cuts off text that's too long for its column.
      const doing = this.add.text(c.doing, y + 2, '', { ...text, fixedWidth: 172 });
      const food = this.add.text(c.food, y + 2, '', text);
      const health = this.add.text(c.health, y + 2, '', text);
      const carrying = this.add.text(c.carrying, y + 2, '', { ...text, fixedWidth: 96 });
      const find = this.add.text(c.find, y, 'Find', smallButton)
        .setInteractive({ useHandCursor: true });
      find.on('pointerdown', () => {
        this.colony.select(villager);
        this.colony.panTo(villager);
      });
      const follow = this.add.text(c.follow, y, 'Follow', smallButton)
        .setInteractive({ useHandCursor: true });
      follow.on('pointerdown', () => {
        this.colony.select(villager);
        this.colony.toggleFollow(villager);
      });
      // Stop / Go, the same as the button in the panel on the right.
      const stop = this.add.text(c.stop, y, 'Stop', { ...smallButton, fixedWidth: 38, align: 'center' })
        .setInteractive({ useHandCursor: true });
      stop.on('pointerdown', () => this.colony.toggleHold(villager));
      const things = [background, dot, name, doing, food, health, carrying, find, follow, stop];
      panel.container.add(things);
      return { villager, doing, food, health, carrying, follow, stop, things };
    });
    panel.rowsFor = this.colony.villagers.map((v) => v.id).join(',');
    // Just tall enough for the rows (and the title and headings).
    this.setPanelHeight(panel, 46 + Math.max(1, panel.rows.length) * 24);
  },

  // Every frame (while the panel is open): fill in the table.
  updateVillagersPanel() {
    const panel = this.panels.villagers;
    if (this.openPanel !== 'villagers') {
      return;
    }
    // Someone died (or the game was loaded): make the rows again.
    if (panel.rowsFor !== this.colony.villagers.map((v) => v.id).join(',')) {
      this.makeVillagerRows();
    }
    for (const row of panel.rows) {
      const v = row.villager;
      const queued = v.queue.length > 0 ? ' +' + v.queue.length : '';
      const starving = this.colony.isStarving(v) ? ' (starving)' : '';
      row.doing.setText(v.task + queued + starving);
      row.food.setText(Math.round(v.food) + '%')
        .setColor('#' + foodColor(v.food).toString(16).padStart(6, '0'));
      row.health.setText(Math.floor(v.health) + '%');
      const carried = [];
      for (const item of ITEM_ORDER) {
        const amount = this.colony.carriedOf(v, item);
        if (amount > 0) carried.push(amount + ' ' + ITEMS[item].unit);
      }
      row.carrying.setText(carried.length > 0 ? carried.join(', ') : '-');
      const followed = this.colony.following === v;
      row.follow.setBackgroundColor(followed ? '#f1c40f' : '#444444')
        .setColor(followed ? '#000000' : '#ffffff');
      row.stop.setText(v.held ? 'Go' : 'Stop')
        .setBackgroundColor(v.held ? '#f1c40f' : '#444444')
        .setColor(v.held ? '#000000' : '#ffffff');
    }
  },

  // A row of choice buttons for a panel (the Build and Actions panels): one
  // per entry of "choices", a list of { name, text }. The row wraps when it's
  // full, and the panel grows taller to fit. Clicking one calls onPick(name).
  // Returns { buttons: { name: button }, rows: how many extra rows }.
  makeChoiceButtons(panel, choices, onPick) {
    const style = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#444444', padding: { x: 10, y: 4 },
    };
    const buttons = {};
    let x = 10;
    let row = 0;
    for (const choice of choices) {
      const button = this.add.text(0, 0, choice.text, style);
      if (x > 10 && x + button.width > 460) {
        x = 10;
        row++;
      }
      button.setPosition(x, 28 + row * 30);
      x += button.width + 10;
      button.setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => onPick(choice.name));
      buttons[choice.name] = button;
    }
    this.setPanelHeight(panel, 96 + row * 30);   // taller if the buttons wrapped
    return { buttons: buttons, rows: row };
  },

  // Color the picked button yellow, the others grey.
  highlightChoice(buttons, picked) {
    for (const [name, button] of Object.entries(buttons)) {
      button.setBackgroundColor(name === picked ? '#f1c40f' : '#444444')
        .setColor(name === picked ? '#000000' : '#ffffff');
    }
  },

  // ----- BUILD PANEL -----
  // Open = build mode. Shows what you can build (every building in TILES with
  // a "build", one button each), the wood you have, and how the clicks work.
  makeBuildPanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 96, 'BUILD');
    const woodText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const showWood = () => woodText.setText('Wood in stock: ' + this.colony.stock.wood);
    showWood();
    this.listen(stockKey('wood'), showWood);
    // The choice of building: click one to pick it (the picked one is
    // yellow). One button per building, in a row that wraps when it's full.
    const { buttons: choices, rows: buttonRow } = this.makeChoiceButtons(panel,
      BUILDABLE.map((name) => {
        const build = TILES[name].build;
        return { name: name, text: build.label + '  (' + TILES[build.plan].plan.cost + ' wood)' };
      }),
      (name) => this.colony.setBuildChoice(name));
    const showChoice = () => this.highlightChoice(choices, this.registry.get('buildChoice'));
    showChoice();
    this.listen('buildChoice', showChoice);
    const things = BUILDABLE.map((name) => TILES[name].build.label.toLowerCase() + 's');
    // "(a door can also go on a wall)", for buildings that can go on another tile.
    const onTileNote = BUILDABLE.filter((name) => TILES[name].build.onTile).map((name) =>
      ' (a ' + TILES[name].build.label.toLowerCase() + ' can also go on a ' + Object.keys(TILES[name].build.onTile).join(' or a ') + ')').join('');
    const help = this.add.text(10, 58 + buttonRow * 30,
      'Left-drag: a line     Right-click/drag: remove plans, mark ' + things.slice(0, -1).join(', ') + '\n' +
      'and ' + things[things.length - 1] + ' to take down' + onTileNote + '     B or Esc: close', {
        fontFamily: 'Arial', fontSize: '12px', color: '#cccccc', lineSpacing: 3,
      });
    panel.container.add([woodText, ...Object.values(choices), help]);
    return panel;
  },

  // ----- STOCKPILE PANEL -----
  // Open = stockpile mode: drag boxes to add or remove stockpile tiles.
  // Shows how big the stockpile is.
  makeZonePanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 80, 'STOCKPILE');
    const sizeText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const showSize = () => sizeText.setText('Stockpile: ' + this.registry.get('stockpileSize') + ' tiles');
    showSize();
    this.listen('stockpileSize', showSize);
    const help = this.add.text(10, 28,
      'Left-drag a box: add open ground to the stockpile     Right-drag: remove\n' +
      'Villagers use the nearest stockpile tile.     Z or Esc: close', {
        fontFamily: 'Arial', fontSize: '12px', color: '#cccccc', lineSpacing: 5,
      });
    panel.container.add([sizeText, help]);
    return panel;
  },

  // ----- ACTIONS PANEL -----
  // Open = gather mode: mark trees and bushes, and idle villagers chop,
  // harvest or clear them on their own. Pick the action, see how much is marked.
  makeGatherPanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 96, 'ACTIONS');
    const countText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const showCount = () => countText.setText('Marked: ' + this.registry.get('gatherSummary'));
    showCount();
    this.listen('gatherSummary', showCount);
    // The choice of action, like the Build panel's (the picked one is yellow):
    // one button per action in ACTIONS.
    const actionText = (action) => action.label + (action.showStock
      ? ' (' + this.registry.get(stockKey(action.showStock)) + ' ' + ITEMS[action.showStock].name.toLowerCase() + ')'
      : '');
    const { buttons: choices, rows: buttonRow } = this.makeChoiceButtons(panel,
      Object.entries(ACTIONS).map(([name, action]) => ({ name: name, text: actionText(action) })),
      (name) => this.colony.setActionChoice(name));
    // A button that shows a stock (the seeds, for planting) keeps it up to date.
    for (const [name, action] of Object.entries(ACTIONS)) {
      if (action.showStock) {
        this.listen(stockKey(action.showStock), () => choices[name].setText(actionText(action)));
      }
    }
    const showChoice = () => this.highlightChoice(choices, this.registry.get('actionChoice'));
    showChoice();
    this.listen('actionChoice', showChoice);
    const help = this.add.text(10, 58 + buttonRow * 30,
      'Left-drag a box: mark trees, bushes or ground for the action     Right-drag: unmark\n' +
      'Idle villagers do marked ones by themselves.     G or Esc: close', {
        fontFamily: 'Arial', fontSize: '12px', color: '#cccccc', lineSpacing: 3,
      });
    panel.container.add([countText, ...Object.values(choices), help]);
    return panel;
  },
});
