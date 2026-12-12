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
    this.add.rectangle(0, barY, VIEW_WIDTH, BOTTOM_BAR_HEIGHT, 0x2e222f, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.uiAreas.push({ x: 0, y: barY, width: VIEW_WIDTH, height: BOTTOM_BAR_HEIGHT });

    // The buttons, left to right.
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#625565', padding: { x: 10, y: 6 },   // (narrow enough for all of them and the food counter)
    };
    this.barButtons = {};
    let x = 8;
    for (const [name, label] of [['villagers', 'Villagers'], ['build', 'Build'], ['gather', 'Actions'], ['zone', 'Stockpile'], ['farm', 'Farm'], ['research', 'Research'], ['chronicle', 'Chronicle'], ['politics', 'Politics']]) {
      const button = this.add.text(x, barY + BOTTOM_BAR_HEIGHT / 2, label, buttonStyle)
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.togglePanel(name));
      this.barButtons[name] = button;
      x += button.width + 4;
    }
    this.makeFoodCounter(barY);

    // The panels, sitting just above the bar (hidden until opened).
    this.panels = {
      villagers: this.makeVillagersPanel(barY),
      build: this.makeBuildPanel(barY),
      gather: this.makeGatherPanel(barY),
      zone: this.makeZonePanel(barY),
      farm: this.makeFarmPanel(barY),
      research: this.makeResearchPanel(barY),   // the research tree (see research-window.js)
      chronicle: this.makeChroniclePanel(barY),   // the village's story (see chronicle-window.js)
      politics: this.makePoliticsPanel(barY),     // stability (see politics-window.js)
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
    this.listen('farmMode', (parent, on) => {
      if (on) {
        this.setOpenPanel('farm');
      } else if (this.openPanel === 'farm') {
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
    if (name === 'farm') {
      // ...and for the Farm panel and farm mode.
      this.colony.setFarmMode(!this.colony.farmMode);
      return;
    }
    if (this.openPanel === name) {
      this.setOpenPanel(null);
    } else {
      // Leaving the Build, Gather, Stockpile or Farm panel = leaving that mode.
      this.colony.otherModesOff(null);
      this.setOpenPanel(name);
    }
  },

  // Show one panel (or none, with null), and color its button yellow.
  setOpenPanel(name) {
    const opening = name && name !== this.openPanel;
    if (opening) {
      playSound(this, 'open');
    }
    this.openPanel = name;
    this.hideTooltip();   // (a button that hides never says the mouse left it)
    for (const key of Object.keys(this.panels)) {
      const open = key === name;
      this.panels[key].container.setVisible(open);
      this.panels[key].area.hidden = !open;   // closed panels don't block the map
      this.barButtons[key]
        .setBackgroundColor(open ? '#f9c22b' : '#625565')
        .setColor(open ? '#2e222f' : '#ffffff');
    }
    this.updateVillagersPanel();   // fill the table straight away (if it's open)
    this.refreshResearchPanel();   // and the research tree
    this.refreshChroniclePanel();  // and the chronicle
    this.refreshPoliticsPanel(true);   // and politics
    // The tutorial hint (hints.js): a hint for this panel, and out of its way.
    if (opening) {
      this.showHint('panel:' + name);
    }
    this.layoutHint();
  },

  // A panel's frame: a dark box above the bar, with a title. Returns the
  // container to put things in, and its screen area (for isOverUI).
  makePanelFrame(barY, width, height, title) {
    const x = 8;
    const y = barY - height - 4;
    const container = this.add.container(x, y).setVisible(false);
    const background = this.add.rectangle(0, 0, width, height, 0x2e222f, 0.8)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x7f708a)
      .setInteractive();   // clicks on the panel don't fall through to the map
    container.add([
      background,
      this.add.text(10, 6, title, {
        fontFamily: 'Arial', fontSize: '13px', color: '#f9c22b', fontStyle: 'bold',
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
    this.layoutHint();   // the tutorial hint stays above it (hints.js)
  },

  // ----- VILLAGERS PANEL -----
  // A table: one row per villager, with what they're doing, food, health,
  // what they carry, and Find / Follow buttons. The panel's height fits the
  // number of villagers (see makeVillagerRows).
  makeVillagersPanel(barY) {
    const panel = this.makePanelFrame(barY, 664, 70, 'VILLAGERS');
    const head = { fontFamily: 'Arial', fontSize: '11px', color: '#9babb2' };
    this.villagerColumns = { name: 10, doing: 150, food: 285, health: 330, carrying: 385, find: 478, follow: 524, draft: 574 };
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
    // With more than VILLAGER_TABLE_ROWS villagers the table scrolls (mouse
    // wheel): "scroll" is the first row showing, and a line at the bottom
    // says which rows show.
    panel.scroll = 0;
    panel.scrollText = this.add.text(332, 0, '', head).setOrigin(0.5, 0);
    panel.container.add(panel.scrollText);
    return panel;
  },

  // Make the table rows again, for the villagers alive right now.
  makeVillagerRows() {
    const panel = this.panels.villagers;
    for (const row of panel.rows) {
      row.container.destroy();   // and everything in it
    }
    const c = this.villagerColumns;
    const text = { fontFamily: 'Arial', fontSize: '12px', color: '#ffffff' };
    const smallButton = {
      fontFamily: 'Arial', fontSize: '11px', color: '#ffffff',
      backgroundColor: '#625565', padding: { x: 6, y: 2 },
    };
    panel.rows = this.colony.villagers.map((villager, i) => {
      const y = 0;   // inside the row's container (layoutVillagerTable places it)
      // The row's background: click it to select the villager and find them.
      const background = this.add.rectangle(4, y - 2, 656, 22, 0xffffff, 0.06)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      background.on('pointerdown', () => {
        this.colony.select(villager);
        this.colony.panTo(villager);
      });
      const dot = this.add.circle(c.name + 6, y + 9, 5, villager.color);
      const name = this.add.text(c.name + 16, y + 2, (i + 1) + ' ' + villager.name,
        { ...text, fontStyle: 'bold', fixedWidth: c.doing - c.name - 20 });
      // fixedWidth cuts off text that's too long for its column.
      const doing = this.add.text(c.doing, y + 2, '', { ...text, fixedWidth: c.food - c.doing - 8 });
      const food = this.add.text(c.food, y + 2, '', text);
      const health = this.add.text(c.health, y + 2, '', text);
      const carrying = this.add.text(c.carrying, y + 2, '', { ...text, fixedWidth: c.find - c.carrying - 6 });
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
      // Draft, the same as the hand button in the panel on the right (and R).
      const draft = this.add.text(c.draft, y, 'Draft', { ...smallButton, fixedWidth: 38, align: 'center' })
        .setInteractive({ useHandCursor: true });
      draft.on('pointerdown', () => this.colony.toggleDraft(villager));
      const container = this.add.container(0, 0,
        [background, dot, name, doing, food, health, carrying, find, follow, draft]);
      panel.container.add(container);
      return { villager, doing, food, health, carrying, follow, draft, container };
    });
    panel.rowsFor = this.colony.villagers.map((v) => v.id).join(',');
    this.layoutVillagerTable();
  },

  // Put the table rows that show in their places (hiding the others), and
  // make the panel just tall enough for them (and the title and headings).
  layoutVillagerTable() {
    const panel = this.panels.villagers;
    const shown = Math.min(panel.rows.length, VILLAGER_TABLE_ROWS);
    panel.scroll = Phaser.Math.Clamp(panel.scroll, 0, panel.rows.length - shown);
    panel.rows.forEach((row, i) => {
      const place = i - panel.scroll;   // 0 = the top row showing
      const showing = place >= 0 && place < VILLAGER_TABLE_ROWS;
      // (Hidden rows also go far off screen, so they can't be clicked.)
      row.container.setVisible(showing).setY(showing ? 42 + place * 24 : -2000);
    });
    const scrolls = panel.rows.length > VILLAGER_TABLE_ROWS;
    panel.scrollText.setVisible(scrolls).setY(42 + shown * 24);
    panel.scrollText.setText((panel.scroll + 1) + '-' + (panel.scroll + shown) + ' of ' +
      panel.rows.length + '   (mouse wheel to scroll)');
    this.setPanelHeight(panel, 46 + Math.max(1, shown) * 24 + (scrolls ? 16 : 0));
  },

  // Scroll the Villagers table by "rows" (positive: down, negative: up).
  scrollVillagerTable(rows) {
    const panel = this.panels.villagers;
    panel.scroll += rows;
    this.layoutVillagerTable();   // (keeps it in range)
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
        .setColor(colorText(foodColor(v.food)));
      row.health.setText(Math.floor(v.health) + '%');
      const carried = [];
      for (const item of ITEM_ORDER) {
        const amount = this.colony.carriedOf(v, item);
        if (amount > 0) carried.push(amount + ' ' + ITEMS[item].unit);
      }
      row.carrying.setText(carried.length > 0 ? carried.join(', ') : '-');
      const followed = this.colony.following === v;
      row.follow.setBackgroundColor(followed ? '#f9c22b' : '#625565')
        .setColor(followed ? '#2e222f' : '#ffffff');
      row.draft.setBackgroundColor(v.drafted ? '#b33831' : '#625565');
    }
  },

  // A row of choice buttons for a panel (the Build and Actions panels): one
  // per entry of "choices", a list of { name, text }. The row wraps when it's
  // full, and the panel grows taller to fit. Clicking one calls onPick(name).
  // Returns { buttons: { name: button }, rows: how many extra rows }.
  makeChoiceButtons(panel, choices, onPick) {
    const style = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#625565', padding: { x: 10, y: 4 },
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
    this.setPanelHeight(panel, 66 + row * 30);   // taller if the buttons wrapped
    return { buttons: buttons, rows: row };
  },

  // Color the picked button yellow, the others grey. "isLocked" (optional)
  // says which ones need research first: those are dark, with dim text.
  highlightChoice(buttons, picked, isLocked) {
    for (const [name, button] of Object.entries(buttons)) {
      if (isLocked && isLocked(name)) {
        button.setBackgroundColor('#313638').setColor('#7f708a');
      } else {
        button.setBackgroundColor(name === picked ? '#f9c22b' : '#625565')
          .setColor(name === picked ? '#2e222f' : '#ffffff');
      }
    }
  },

  // ----- BUILD PANEL -----
  // Open = build mode. Shows what you can build (every building in TILES with
  // a "build", one button each) and the wood and stone you have (every item
  // a plan is built from).
  makeBuildPanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 66, 'BUILD');
    const woodText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const materials = [...new Set(Object.values(BUILD_PLANS).map((plan) => plan.item || 'wood'))];
    const showWood = () => woodText.setText('In stock: ' +
      materials.map((item) => this.colony.stock[item] + ' ' + ITEMS[item].unit).join(', '));
    showWood();
    for (const item of materials) {
      this.listen(stockKey(item), showWood);
    }
    // The choice of building: click one to pick it (the picked one is
    // yellow). One button per building, in a row that wraps when it's full.
    const { buttons: choices, rows: buttonRow } = this.makeChoiceButtons(panel,
      BUILDABLE.map((name) => {
        const build = TILES[name].build;
        const plan = TILES[build.plan].plan;
        return { name: name, text: build.label + '  (' + plan.cost + ' ' + ITEMS[plan.item || 'wood'].unit + ')' };
      }),
      (name) => this.colony.setBuildChoice(name));
    // (Buildings that need research first are greyed out, see "tech" in TILES.)
    const showChoice = () => this.highlightChoice(choices, this.registry.get('buildChoice'),
      (name) => !this.colony.isUnlocked(TILES[name].build.tech));
    showChoice();
    this.listen('buildChoice', showChoice);
    this.listen('known', showChoice);
    // Hover a button: what it costs, what it needs and what it's for.
    for (const name of BUILDABLE) {
      this.addTooltip(choices[name], () => this.buildTooltip(name));
    }
    panel.container.add([woodText, ...Object.values(choices)]);
    return panel;
  },

  // The tooltip of a Build button, made from the tables (TILES, TECHS,
  // RECIPES), so a new building gets one without new code here.
  buildTooltip(name) {
    const tile = TILES[name];
    const build = tile.build;
    const plan = TILES[build.plan].plan;
    const item = plan.item || 'wood';
    const lines = [build.label];
    if (build.about) {
      lines.push(build.about);
    }
    lines.push('');
    lines.push('Cost: ' + plan.cost + ' ' + ITEMS[item].unit + '   (you have ' + this.colony.stock[item] + ')');
    if (build.tech) {
      lines.push('Needs research: ' + TECHS[build.tech].name +
        (this.colony.isUnlocked(build.tech) ? ' (known)' : ' (not known yet)'));
    }
    // What villagers make at it (RECIPES with this station).
    for (const [key, recipe] of Object.entries(RECIPES)) {
      if (recipe.station === name) {
        const uses = recipe.uses.map((u) => u.n + ' ' + (u.item ? ITEMS[u.item].unit : 'any ' + u.group)).join(' + ');
        const locked = this.colony.isUnlocked(recipe.tech) ? '' : ' (needs ' + TECHS[recipe.tech].name + ')';
        lines.push('Makes: ' + recipe.makes + ' ' + ITEMS[key].name.toLowerCase() + ' from ' + uses + locked);
      }
    }
    if (tile.insulation) {
      lines.push('Room warmth: +' + tile.insulation + ' °C over outdoors');
    }
    if (tile.health) {
      lines.push('Strength: ' + tile.health + ' (against raiders)');
    }
    return lines.join('\n');
  },

  // ----- FOOD COUNTER (right end of the bar) -----
  // The food in the stockpile and about how many days it lasts. Hover it
  // for the details (see foodPerDay in eating.js).
  makeFoodCounter(barY) {
    const text = this.add.text(VIEW_WIDTH - 10, barY + BOTTOM_BAR_HEIGHT / 2, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(1, 0.5);
    const show = () => {
      const days = this.colony.foodDaysLeft();
      const daysText = days === Infinity ? '' : '  (~' + Math.floor(days) + ' days)';
      text.setText('Food: ' + this.colony.foodInStock() + daysText)
        .setColor(days < FOOD_LOW_DAYS ? COLORS.danger : '#ffffff');
    };
    show();
    for (const item of FOOD_ITEMS) {
      this.listen(stockKey(item), show);
    }
    this.listen('date', show);   // (villagers come and go)
    this.addTooltip(text, () => this.foodTooltip());
  },

  foodTooltip() {
    const colony = this.colony;
    const lines = ['Food in the stockpile:'];
    for (const item of FOOD_ITEMS) {
      if (colony.stock[item] > 0) {
        lines.push('  ' + ITEMS[item].name + ': ' + colony.stock[item]);
      }
    }
    if (lines.length === 1) {
      lines.push('  none');
    }
    const needs = colony.seedNeeds();
    const seed = Object.keys(needs).reduce((sum, item) => sum + Math.min(needs[item], colony.stock[item] || 0), 0);
    if (seed > 0) {
      lines.push('Kept back as seed: ' + seed);
    }
    lines.push('');
    const perDay = colony.foodPerDay();
    lines.push('Eaten per day: about ' + perDay.toFixed(1) + '  (' + colony.villagers.length + ' villagers)');
    const days = colony.foodDaysLeft();
    lines.push(days === Infinity ? 'No one to feed' : 'Lasts about ' + Math.floor(days) + ' days');
    lines.push('(Not counting spoiling.)');
    return lines.join('\n');
  },

  // ----- STOCKPILE PANEL -----
  // Open = stockpile mode: drag boxes to add or remove stockpile tiles.
  // Shows how big the stockpile is.
  makeZonePanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 66, 'STOCKPILE');
    const sizeText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const showSize = () => sizeText.setText('Stockpile: ' + this.registry.get('stockpileSize') + ' tiles');
    showSize();
    this.listen('stockpileSize', showSize);
    // Draw or remove: what a left-drag does (a right-drag always removes).
    const { buttons: choices, rows } = this.makeChoiceButtons(panel,
      [{ name: 'add', text: 'Draw stockpile' }, { name: 'remove', text: 'Remove stockpile' }],
      (name) => this.colony.setZoneChoice(name));
    const showChoice = () => this.highlightChoice(choices, this.registry.get('zoneChoice'));
    showChoice();
    this.listen('zoneChoice', showChoice);
    panel.container.add([sizeText, ...Object.values(choices)]);
    // Stock targets (see RECIPES): one line per recipe, with − and + buttons.
    // Idle villagers grind and bake while there's less than the target.
    const top = 62 + rows * 30;
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#625565', padding: { x: 8, y: 2 },
    };
    Object.keys(RECIPES).forEach((key, i) => {
      const y = top + i * 26;
      const line = this.add.text(10, y + 2, '', { fontFamily: 'Arial', fontSize: '13px', color: '#ffffff' });
      const show = () => {
        const keep = (this.registry.get('craftKeep') || {})[key];
        // (Weapons: the ones villagers hold count too.)
        const held = ITEMS[key].weapon ? ' + ' + this.colony.heldCount(key) + ' held' : '';
        // (Not made while the village doesn't know its tech: say so instead of the target.)
        const tech = RECIPES[key].tech;
        const target = this.colony.isUnlocked(tech) ? 'keep ' + keep : 'needs ' + TECHS[tech].name;
        line.setText(ITEMS[key].name + ': ' + this.registry.get(stockKey(key)) + ' in stock' + held + ', ' + target);
      };
      show();
      this.listen('craftKeep', show);
      this.listen('known', show);   // (a tech learned or lost)
      this.listen('weapons', show);   // (a weapon taken, lost or given)
      this.listen(stockKey(key), show);
      const minus = this.add.text(300, y, '−', buttonStyle).setInteractive({ useHandCursor: true });
      const plus = this.add.text(330, y, '+', buttonStyle).setInteractive({ useHandCursor: true });
      minus.on('pointerdown', () => this.colony.changeCraftKeep(key, -RECIPE_KEEP_STEP));
      plus.on('pointerdown', () => this.colony.changeCraftKeep(key, RECIPE_KEEP_STEP));
      panel.container.add([line, minus, plus]);
    });
    this.setPanelHeight(panel, top + Object.keys(RECIPES).length * 26 + 6);
    return panel;
  },

  // ----- FARM PANEL -----
  // Open = farm mode: drag boxes to draw fields of a crop (one button per
  // crop in CROPS, showing the seed in stock) or remove them (see farming.js).
  // A line at the bottom tells about the picked crop.
  makeFarmPanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 66, 'FARM');
    const sizeText = this.add.text(460, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    const showSize = () => sizeText.setText('Fields: ' + this.registry.get('fieldSize') + ' tiles');
    showSize();
    this.listen('fieldSize', showSize);
    const cropText = (crop) => CROPS[crop].name + ' (' + this.registry.get(stockKey(CROPS[crop].seed)) + ')';
    const { buttons: choices, rows } = this.makeChoiceButtons(panel,
      [...this.colony.cropsHere().map((crop) => ({ name: crop, text: cropText(crop) })),
       { name: FALLOW, text: 'Fallow' }, { name: 'remove', text: 'Remove field' }],
      (name) => this.colony.setFarmChoice(name));
    // Room for the info line under the buttons (see makeChoiceButtons).
    const infoY = 66 + rows * 30 - 6;
    this.setPanelHeight(panel, infoY + 52);   // up to three lines
    const infoText = this.add.text(10, infoY, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#c7dcd0', wordWrap: { width: 450 },
    });
    // The seed in stock on each crop's button stays up to date.
    for (const crop of this.colony.cropsHere()) {
      this.listen(stockKey(CROPS[crop].seed), () => choices[crop].setText(cropText(crop)));
    }
    const showChoice = () => {
      const picked = this.registry.get('farmChoice');
      this.highlightChoice(choices, picked);
      if (CROPS[picked]) {
        infoText.setText(CROPS[picked].name + ': ' + this.colony.cropInfo(picked) + '. (The number on a button is its seed in stock.)');
      } else if (picked === FALLOW) {
        infoText.setText('Fallow: nothing is sown, and the soil rests ' + (ROTATION.fallowPerDay / ROTATION.restPerDay) +
          ' times faster (sheep graze it and manure it). Rotate: grain, then peas or beans, then fallow.');
      } else {
        infoText.setText('Drag over fields to stop farming them (the soil turns back into grass).');
      }
    };
    showChoice();
    this.listen('farmChoice', showChoice);
    panel.container.add([sizeText, infoText, ...Object.values(choices)]);
    return panel;
  },

  // ----- ACTIONS PANEL -----
  // Open = gather mode: mark trees and bushes, and idle villagers chop,
  // harvest or clear them on their own. Pick the action, see how much is marked.
  makeGatherPanel(barY) {
    const panel = this.makePanelFrame(barY, 470, 66, 'ACTIONS');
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
    // (Actions that need research first are greyed out, see "tech" in ACTIONS.)
    const showChoice = () => this.highlightChoice(choices, this.registry.get('actionChoice'),
      (name) => !this.colony.isUnlocked(ACTIONS[name].tech));
    showChoice();
    this.listen('actionChoice', showChoice);
    this.listen('known', showChoice);
    panel.container.add([countText, ...Object.values(choices)]);
    return panel;
  },
});
