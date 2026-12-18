// bottom-bar.js - part of Historia (see DESIGN.md for how the files fit together).
//  The bar along the bottom of the screen, with buttons that open and close
//  panels above it (BOTTOM_PANELS), the panels' frame (a title and a close
//  X), and the Build, Actions, Stockpile and Farm panels. (The Villagers
//  table is in villagers-window.js, the others have their own files.)
//  Methods of the UI scene.

// The bottom bar's panels, left to right. A new panel is one more line:
//   key:     its name (ui.panels[key], togglePanel(key))
//   label:   its name (in the bar button's tooltip)
//   icon:    the bar button's picture (a key of UI_ICONS, data/icons.js)
//   hotkey:  its key, for the button's tooltip (the key itself is in input.js)
//   about:   the button's tooltip
//   make:    the UI scene method that makes it (returns a panel, see makePanelFrame)
//   refresh: (optional) a method run whenever a panel opens or closes
//   mode:    (optional) the panel IS a mode of the colony: flag is the
//            colony's field and registry key, set the method that switches
//            it. The panel opens and closes with the mode.
const BOTTOM_PANELS = [
  { key: 'villagers', label: 'Villagers', icon: 'villagers', about: 'Every villager: what they do, food, health, Find and Follow',
    make: 'makeVillagersPanel', refresh: 'updateVillagersPanel' },
  { key: 'build', label: 'Build', icon: 'build', hotkey: 'B', about: 'Walls, doors, beds and workplaces',
    make: 'makeBuildPanel', mode: { flag: 'buildMode', set: 'setBuildMode' } },
  { key: 'gather', label: 'Actions', icon: 'gather', hotkey: 'G', about: 'Mark trees, bushes and rocks for villagers to work',
    make: 'makeGatherPanel', mode: { flag: 'gatherMode', set: 'setGatherMode' } },
  { key: 'zone', label: 'Stockpile', icon: 'zone', hotkey: 'Z', about: 'Stockpile and graveyard areas, stock targets',
    make: 'makeZonePanel', refresh: 'refreshZonePanel', mode: { flag: 'zoneMode', set: 'setZoneMode' } },
  { key: 'farm', label: 'Farm', icon: 'farm', hotkey: 'F', about: 'Fields and their crops',
    make: 'makeFarmPanel', mode: { flag: 'farmMode', set: 'setFarmMode' } },
  { key: 'research', label: 'Research', icon: 'research', hotkey: 'T', about: 'The research tree',
    make: 'makeResearchPanel', refresh: 'refreshResearchPanel' },
  { key: 'chronicle', label: 'Chronicle', icon: 'chronicle', hotkey: 'C', about: 'The village\'s story',
    make: 'makeChroniclePanel', refresh: 'refreshChroniclePanel' },
  { key: 'politics', label: 'Politics', icon: 'politics', hotkey: 'P', about: 'Stability, political power and policies',
    make: 'makePoliticsPanel', refresh: 'refreshPoliticsPanel' },
];

// The Build, Actions, Stockpile and Farm panels' width (they stay small, so
// the map shows while drawing on it).
const MODE_PANEL_WIDTH = 470;

// The Stockpile panel's tabs, left to right (see makeZonePanel).
const ZONE_TABS = [
  { key: 'areas', label: 'Areas' },            // draw or remove stockpile and graveyard
  { key: 'targets', label: 'Stock targets' },  // how much villagers make (RECIPES)
  { key: 'stock', label: 'In stock' },         // what the stockpile holds
  { key: 'flow', label: 'Gain & use' },        // what comes in and goes out each day (STOCK_FLOW)
];

Object.assign(UIScene.prototype, {

  // Make the bar and its panels. Only one panel is open at a time.
  makeBottomBar() {
    const barY = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT;
    this.openPanel = null;   // which panel is open: a key of BOTTOM_PANELS, or null

    // The bar itself: a dark strip across the bottom. (Interactive, so clicks
    // on it don't reach the map.)
    this.add.rectangle(0, barY, VIEW_WIDTH, BOTTOM_BAR_HEIGHT, THEME.color.panel, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.uiAreas.push({ x: 0, y: barY, width: VIEW_WIDTH, height: BOTTOM_BAR_HEIGHT });

    // The buttons (pictures, their names in tooltips), left to right, and the
    // panels, just above the bar (hidden until opened), each with a close X
    // in its top right corner.
    this.barButtons = {};
    this.panels = {};
    let x = 8;
    for (const entry of BOTTOM_PANELS) {
      const button = uiIconButton(this, x, barY + BOTTOM_BAR_HEIGHT / 2, entry.icon, () => this.togglePanel(entry.key),
        { width: 36, height: BOTTOM_BAR_HEIGHT - 6, origin: [0, 0.5] });
      this.addTooltip(button, () => entry.label + (entry.hotkey ? '  (' + entry.hotkey + ')' : '') + '\n' + entry.about);
      this.barButtons[entry.key] = button;
      x += button.width + THEME.gap;
      const panel = this[entry.make](barY);
      panel.container.add(uiCloseButton(this, panel.area.width - 5, 5, () => this.togglePanel(entry.key)));
      this.panels[entry.key] = panel;
    }
    // (The food counter is in the top bar, see top-bar.js.)

    // The mouse wheel over an open panel never reaches what's under it (the
    // villager list, the map). Panels that scroll add their own, higher, target.
    this.addWheelTarget((px, py) => !!this.openPanel && rectContains(this.panels[this.openPanel].area, px, py),
      () => {}, 5);

    // A mode decides whether its panel is open, so the key (B...), Esc and the
    // button always agree: whatever turns the mode on or off, the panel follows.
    for (const entry of BOTTOM_PANELS.filter((p) => p.mode)) {
      this.listen(entry.mode.flag, (parent, on) => {
        if (on) {
          this.setOpenPanel(entry.key);
        } else if (this.openPanel === entry.key) {
          this.setOpenPanel(null);
        }
      });
    }
  },

  // A bar button (or a key, or a panel's X) was used: open that panel, or
  // close it if it's open.
  togglePanel(name) {
    const entry = BOTTOM_PANELS.find((p) => p.key === name);
    if (entry && entry.mode) {
      // A mode's panel is the mode: switch the mode, and the panel follows
      // (see the listeners in makeBottomBar).
      this.colony[entry.mode.set](!this.colony[entry.mode.flag]);
      return;
    }
    if (this.openPanel === name) {
      this.setOpenPanel(null);
    } else {
      // Leaving the Build, Actions, Stockpile or Farm panel = leaving that mode.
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
      paintButton(this.barButtons[key], open ? 'picked' : 'normal');
    }
    // Fill the panel straight away (each refresh does nothing for a closed
    // panel, or hides its extra parts, like the research tree's).
    for (const entry of BOTTOM_PANELS) {
      if (entry.refresh) {
        this[entry.refresh](true);
      }
    }
    // The tutorial hint (hints.js): a hint for this panel, and out of its way.
    if (opening) {
      this.showHint('panel:' + name);
    }
    this.layoutHint();
  },

  // A panel's frame: a dark box above the bar, with a title (the close X is
  // added by makeBottomBar). Returns the container to put things in, and
  // its screen area (for isOverUI). Panels draw over the villager list.
  makePanelFrame(barY, width, height, title) {
    const x = panelArea().x;
    const y = barY - height - 4;
    const container = this.add.container(x, y).setVisible(false).setDepth(THEME.depth.panel);
    const background = this.add.rectangle(0, 0, width, height, THEME.color.panel, THEME.panelAlpha)
      .setOrigin(0, 0)
      .setStrokeStyle(1, THEME.color.edge)
      .setInteractive();   // clicks on the panel don't fall through to the map
    container.add([background, uiText(this, 10, 6, title, 'panelTitle')]);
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

  // The x of a text in a panel's top right corner (setOrigin(1, 0)), left
  // of the close X.
  panelRight(panel) {
    return panel.area.width - 10 - THEME.closeRoom;
  },

  // A row of choice buttons for a panel (the Build and Actions panels): one
  // per entry of "choices", a list of { name, text }. The row wraps when it's
  // full, and the panel grows taller to fit. Clicking one calls onPick(name).
  // Returns { buttons: { name: button }, bottom: the y under the buttons }.
  makeChoiceButtons(panel, choices, onPick) {
    const buttons = {};
    for (const choice of choices) {
      buttons[choice.name] = uiButton(this, 0, 0, choice.text, () => onPick(choice.name));
    }
    const height = layoutFlow(Object.values(buttons), { x: 10, y: 28, width: panel.area.width - 20, gap: 10, rowGap: 7 });
    const bottom = 28 + height;
    this.setPanelHeight(panel, bottom + 15);   // taller if the buttons wrapped
    return { buttons: buttons, bottom: bottom };
  },

  // Color the picked button yellow, the others grey. "isLocked" (optional)
  // says which ones need research first: those are dark, with dim text.
  highlightChoice(buttons, picked, isLocked) {
    for (const [name, button] of Object.entries(buttons)) {
      paintButton(button, isLocked && isLocked(name) ? 'locked' : name === picked ? 'picked' : 'normal');
    }
  },


  // Grouped choice buttons for a panel (the Build and Actions panels): one
  // button per group of "menu" (made by menuGroups in settings.js). Clicking
  // a group shows its choices in a row underneath; clicking it again hides
  // them. Only one group is open at a time: it looks like a picked tab (see
  // uiTabs: yellow text, a yellow line under it). Under the buttons, a grey
  // line (the "hint").
  //   opts: text(name): a choice button's text; pick(name): it was clicked;
  //   picked(): the picked name; locked(name): it needs research first;
  //   tooltip(name): its tooltip; hint(): the grey line.
  // Returns { buttons: { name: button }, open(key), openGroupOf(name),
  // refresh() }: open(key) opens a group (null: none), refresh() repaints.
  makeGroupedChoices(panel, menu, opts) {
    const top = 28;
    const flow = { width: panel.area.width - 20, gap: 10, rowGap: 7 };
    const groupButtons = {};
    const buttons = {};
    let openKey = null;
    for (const group of menu) {
      groupButtons[group.key] = uiButton(this, 0, 0, group.label,
        () => grouped.open(openKey === group.key ? null : group.key));
      for (const name of group.items) {
        buttons[name] = uiButton(this, 0, 0, opts.text(name), () => opts.pick(name));
        this.addTooltip(buttons[name], () => opts.tooltip(name));
      }
    }
    const hint = uiText(this, 10, 0, '', 'small', { color: THEME.color.dim });
    // The groups look like tabs (see uiTabs): the line is under the open one.
    const line = uiTabLine(this, null, THEME.paint.tabOn.text);
    const placeLine = () => placeTabLine(line, openKey ? groupButtons[openKey] : null);
    panel.container.add([...Object.values(groupButtons), ...Object.values(buttons), hint, line]);
    // The groups in a row, the open group's choices (a little to the right)
    // under them, then the grey line; the panel fits around them.
    const layout = () => {
      let y = top + layoutFlow(Object.values(groupButtons), { ...flow, x: 10, y: top });
      for (const group of menu) {
        const shown = group.key === openKey;
        group.items.forEach((name) => buttons[name].setVisible(shown));
        if (shown) {
          y += 7 + layoutFlow(group.items.map((name) => buttons[name]), { ...flow, x: 26, width: flow.width - 16, y: y + 7 });
        }
      }
      hint.y = y + 9;
      this.setPanelHeight(panel, hint.y + hint.height + 9);
      placeLine();
    };
    const grouped = {
      buttons: buttons,
      open: (key) => {
        openKey = menu.some((group) => group.key === key) ? key : null;
        grouped.refresh();
        layout();
      },
      openGroupOf: (name) => {
        const group = menuGroupOf(menu, name);
        if (group) {
          grouped.open(group.key);
        }
      },
      refresh: () => {
        const picked = opts.picked();
        for (const group of menu) {
          // (▾ open, ▸ closed.)
          groupButtons[group.key].setText(group.label + (group.key === openKey ? '  \u25be' : '  \u25b8'));
          paintButton(groupButtons[group.key], group.key === openKey ? 'tabOn' : 'tab');
        }
        this.highlightChoice(buttons, picked, opts.locked);
        hint.setText(opts.hint());
        placeLine();
      },
    };
    grouped.open(null);
    return grouped;
  },


  // ----- BUILD PANEL -----
  // Open = build mode. Shows what you can build, in groups (BUILD_MENU, from
  // "build" in TILES), and in the header what's picked, its cost and that
  // material in stock.
  makeBuildPanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'BUILD');
    const planOf = (name) => TILES[TILES[name].build.plan].plan;
    const costText = (name) => planOf(name).cost + ' ' + ITEMS[planOf(name).item || 'wood'].unit;
    const pickText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    const showPick = () => {
      const name = this.registry.get('buildChoice');
      const item = planOf(name).item || 'wood';
      fitText(pickText, TILES[name].build.label + ' \u00b7 ' + costText(name) + '  (' + this.colony.stock[item] + ' in stock)',
        this.panelRight(panel) - 70);
    };
    showPick();
    this.listen('buildChoice', showPick);
    for (const item of new Set(Object.values(BUILD_PLANS).map((plan) => plan.item || 'wood'))) {
      this.listen(stockKey(item), showPick);
    }
    // Click a building to pick it (yellow). Buildings that need research
    // first are greyed out (see "tech" in TILES). Hover one: what it costs,
    // what it needs and what it's for.
    const grouped = this.makeGroupedChoices(panel, BUILD_MENU, {
      text: (name) => TILES[name].build.label + '  (' + costText(name) + ')',
      pick: (name) => this.colony.setBuildChoice(name),
      picked: () => this.registry.get('buildChoice'),
      locked: (name) => !this.colony.isUnlocked(TILES[name].build.tech),
      tooltip: (name) => this.buildTooltip(name),
      hint: () => 'Left-drag: place  \u00b7  Right-drag: cancel or take down' +
        (TILES[TILES[this.registry.get('buildChoice')].build.plan].turns === 'player' ? '  \u00b7  Q / E: turn' : '') +
        '\nShift + click a plan: build it first (1, 2, 3...; again: no number)',
    });
    this.listen('buildChoice', grouped.refresh);
    this.listen('known', grouped.refresh);
    panel.showTab = grouped.open;             // (screenshots: "build:production")
    panel.openGroupOf = grouped.openGroupOf;  // (keys 1-9, see input.js)
    panel.container.add(pickText);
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
    if (TILES[build.plan].turns === 'player') {
      lines.push('Q / E: turn it before placing.');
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

  // ----- STOCKPILE PANEL -----
  // Open = stockpile mode: drag boxes to add or remove stockpile tiles, or
  // graveyard tiles (see burial.js). The header shows how big both are. In
  // tabs (ZONE_TABS): Areas (what a drag does), Stock targets (how much
  // villagers make, see RECIPES) and In stock (what the stockpile holds).
  // Stockpile mode stays on whichever tab shows.
  makeZonePanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'STOCKPILE');
    const width = panel.area.width;
    const sizeText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    const showSize = () => sizeText.setText('Stockpile: ' + this.registry.get('stockpileSize') + ' tiles  ·  Graveyard: '
      + (this.registry.get('graveyardInfo') || 'none'));
    showSize();
    this.listen('stockpileSize', showSize);
    this.listen('graveyardInfo', showSize);
    panel.container.add(sizeText);

    // The tabs. Each tab is a page: { parts, bottom } (bottom: the panel's
    // height with it showing).
    const tabs = uiTabs(this, panel.container, 10, 28, ZONE_TABS.map((t) => t.label),
      (i) => panel.showTab(ZONE_TABS[i].key));
    const top = 28 + tabs.height + 10;
    const pages = {};

    // Areas: draw or remove, what a left-drag does (a right-drag always
    // removes the stockpile, or the graveyard when a graveyard button is picked).
    const choices = {};
    for (const c of [{ name: 'add', text: 'Draw stockpile' }, { name: 'remove', text: 'Remove stockpile' },
      { name: 'graveyard', text: 'Draw graveyard' }, { name: 'removeGraveyard', text: 'Remove graveyard' }]) {
      choices[c.name] = uiButton(this, 0, 0, c.text, () => this.colony.setZoneChoice(c.name));
    }
    const choicesHeight = layoutFlow(Object.values(choices), { x: 10, y: top, width: width - 20, gap: 10, rowGap: 7 });
    const areasHint = uiText(this, 10, top + choicesHeight + 9, 'Left-drag: the picked one  ·  Right-drag: remove',
      'small', { color: THEME.color.dim });
    const showChoice = () => this.highlightChoice(choices, this.registry.get('zoneChoice'));
    showChoice();
    this.listen('zoneChoice', showChoice);
    pages.areas = { parts: [...Object.values(choices), areasHint], bottom: areasHint.y + areasHint.height + 9 };

    // Stock targets (see RECIPES): one line per recipe, with − and + buttons.
    // Idle villagers grind, bake and make while there's less than the target.
    const targetParts = [];
    const look = { pad: { x: 8, y: 2 }, origin: [1, 0] };
    Object.keys(RECIPES).forEach((key, i) => {
      const y = top + i * 26;
      const plus = uiButton(this, width - 10, y, '+', () => this.colony.changeCraftKeep(key, RECIPE_KEEP_STEP), look);
      const minus = uiButton(this, plus.x - plus.width - 6, y, '−', () => this.colony.changeCraftKeep(key, -RECIPE_KEEP_STEP), look);
      const line = uiText(this, 10, y + 2, '', 'body');
      const show = () => {
        const keep = (this.registry.get('craftKeep') || {})[key];
        // (Weapons: the ones villagers hold count too.)
        const held = ITEMS[key].weapon ? ' + ' + this.colony.heldCount(key) + ' held' : '';
        // (Not made while the village doesn't know its tech: say so instead of the target.)
        const tech = RECIPES[key].tech;
        const target = this.colony.isUnlocked(tech) ? 'keep ' + keep : 'needs ' + TECHS[tech].name;
        fitText(line, ITEMS[key].name + ': ' + this.registry.get(stockKey(key)) + ' in stock' + held + ', ' + target,
          minus.x - minus.width - 20);
      };
      show();
      this.listen('craftKeep', show);
      this.listen('known', show);   // (a tech learned or lost)
      this.listen('weapons', show);   // (a weapon taken, lost or given)
      this.listen(stockKey(key), show);
      targetParts.push(line, minus, plus);
    });
    const targetsNote = uiText(this, 10, top + Object.keys(RECIPES).length * 26 + 4,
      'Idle villagers make more while there is less than the target.', 'small', { color: THEME.color.dim });
    pages.targets = { parts: [...targetParts, targetsNote], bottom: targetsNote.y + targetsNote.height + 9 };

    // In stock: every item the stockpile holds and how many, in columns,
    // sorted by name (A-Z) or amount (most first): a copy, ITEM_ORDER keeps
    // its order (it's the stockpile's priority).
    const columns = 3;
    const columnWidth = Math.floor((width - 20) / columns);
    let sortBy = 'name';
    const sortLabel = uiText(this, 10, top + 2, 'Sort:', 'small', { color: THEME.color.dim });
    const sortButtons = {
      name: uiButton(this, 0, 0, 'Name', () => { sortBy = 'name'; fillStock(); }, { size: 'small' }),
      amount: uiButton(this, 0, 0, 'Amount', () => { sortBy = 'amount'; fillStock(); }, { size: 'small' }),
    };
    layoutFlow(Object.values(sortButtons), { x: sortLabel.x + sortLabel.width + 6, y: top });
    const listTop = top + 26;
    const stockTexts = ITEM_ORDER.map(() => uiText(this, 0, 0, '', 'small'));
    const nothing = uiText(this, 10, listTop, 'Nothing in the stockpile yet.', 'small', { color: THEME.color.dim });
    pages.stock = { parts: [sortLabel, ...Object.values(sortButtons), ...stockTexts, nothing], bottom: listTop + 30 };
    const fillStock = () => {
      if (panel.tab !== 'stock' || this.openPanel !== 'zone') {
        return;
      }
      const stock = this.colony.stock;
      const byName = (a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name);
      const items = ITEM_ORDER.filter((item) => stock[item] > 0)
        .sort(sortBy === 'amount' ? (a, b) => Math.floor(stock[b]) - Math.floor(stock[a]) || byName(a, b) : byName);
      for (const [key, button] of Object.entries(sortButtons)) {
        paintButton(button, key === sortBy ? 'picked' : 'normal');
      }
      stockTexts.forEach((text, i) => {
        const item = items[i];
        text.setVisible(!!item);
        if (item) {
          fitText(text, ITEMS[item].name + ': ' + Math.floor(stock[item]), columnWidth - 8)
            .setPosition(10 + (i % columns) * columnWidth, listTop + Math.floor(i / columns) * 18);
        }
      });
      nothing.setVisible(items.length === 0);
      pages.stock.bottom = listTop + Math.max(1, Math.ceil(items.length / columns)) * 18 + 10;
      if (panel.area.height !== pages.stock.bottom) {
        this.setPanelHeight(panel, pages.stock.bottom);
      }
    };
    for (const item of ITEM_ORDER) {
      this.listen(stockKey(item), fillStock);
    }
    panel.fillStock = fillStock;   // (also when the panel opens, see refreshZonePanel)

    // Gain & use (see STOCK_FLOW): food's days left first (as on the top
    // bar), then each item that is in stock or came and went lately, with
    // its gain and use a day and the days it lasts, in two columns, soonest
    // gone first. Red when it runs out within STOCK_FLOW.warnDays.
    const flowColumns = 2;
    const flowWidth = Math.floor((width - 20) / flowColumns);
    const foodLine = uiText(this, 10, top, '', 'body', { fontStyle: 'bold' });
    const flowNote = uiText(this, 10, top + 22, '', 'small', { color: THEME.color.dim });
    const flowTop = top + 42;
    const flowTexts = ITEM_ORDER.map(() => uiText(this, 0, 0, '', 'small'));
    pages.flow = { parts: [foodLine, flowNote, ...flowTexts], bottom: flowTop + 30 };
    const perDay = (n) => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));
    const daysText = (d) => (d === Infinity ? 'not running out' : Math.floor(d) + (Math.floor(d) === 1 ? ' day left' : ' days left'));
    const fillFlow = () => {
      if (panel.tab !== 'flow' || this.openPanel !== 'zone') {
        return;
      }
      const colony = this.colony;
      const foodDays = colony.foodDaysLeft();
      foodLine.setText('Food: ' + daysText(foodDays))
        .setColor(foodDays < STOCK_FLOW.warnDays ? COLORS.danger : THEME.color.text);
      const counted = colony.stockFlow.days.length;
      flowNote.setText(counted === 0 ? 'Gain and use show after the first day.'
        : 'A day, on average over the last ' + (counted === 1 ? 'day' : counted + ' days') + ' (spoiling and dues count as use).');
      const moved = (item) => colony.stockFlow.days.some((d) => d[item]);
      const items = ITEM_ORDER.filter((item) => colony.stock[item] > 0 || moved(item))
        .sort((a, b) => colony.stockDaysLeft(a) - colony.stockDaysLeft(b) || ITEMS[a].name.localeCompare(ITEMS[b].name));
      flowTexts.forEach((text, i) => {
        const item = items[i];
        text.setVisible(!!item);
        if (!item) {
          return;
        }
        const flow = colony.stockFlowOf(item);
        const days = colony.stockDaysLeft(item);
        const rates = flow ? ': +' + perDay(flow.gain) + ' / -' + perDay(flow.use) + ', ' + daysText(days) : '';
        fitText(text, ITEMS[item].name + ' ' + Math.floor(colony.stock[item]) + rates, flowWidth - 8)
          .setColor(days < STOCK_FLOW.warnDays ? COLORS.danger : THEME.color.text)
          .setPosition(10 + (i % flowColumns) * flowWidth, flowTop + Math.floor(i / flowColumns) * 18);
      });
      pages.flow.bottom = flowTop + Math.max(1, Math.ceil(items.length / flowColumns)) * 18 + 10;
      if (panel.area.height !== pages.flow.bottom) {
        this.setPanelHeight(panel, pages.flow.bottom);
      }
    };
    for (const item of ITEM_ORDER) {
      this.listen(stockKey(item), fillFlow);
    }
    this.listen('stockFlowDay', fillFlow);
    panel.fillFlow = fillFlow;   // (also when the panel opens)

    // Show one tab (by its key or label; screenshots: "zone:stock").
    panel.showTab = (name) => {
      const tab = ZONE_TABS.find((t) => t.key === name || t.label.toLowerCase() === String(name).toLowerCase());
      if (!tab) {
        return;
      }
      panel.tab = tab.key;
      tabs.select(ZONE_TABS.indexOf(tab));
      for (const [key, page] of Object.entries(pages)) {
        page.parts.forEach((p) => p.setVisible(key === tab.key));
      }
      this.setPanelHeight(panel, pages[tab.key].bottom);
      fillStock();
      fillFlow();
    };
    for (const page of Object.values(pages)) {
      panel.container.add(page.parts);
    }
    panel.showTab(ZONE_TABS[0].key);
    this.zonePanel = panel;
    return panel;
  },

  // A panel opened or closed: the In stock tab fills in if it shows.
  refreshZonePanel() {
    if (this.zonePanel) {
      this.zonePanel.fillStock();
      this.zonePanel.fillFlow();
    }
  },

  // ----- FARM PANEL -----
  // Open = farm mode: drag boxes to draw fields of a crop (one button per
  // crop in CROPS, showing the seed in stock) or remove them (see farming.js).
  // A line at the bottom tells about the picked crop.
  makeFarmPanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'FARM');
    const sizeText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    const showSize = () => sizeText.setText('Fields: ' + this.registry.get('fieldSize') + ' tiles');
    showSize();
    this.listen('fieldSize', showSize);
    const cropText = (crop) => CROPS[crop].name + ' (' + this.registry.get(stockKey(CROPS[crop].seed)) + ')';
    const { buttons: choices, bottom } = this.makeChoiceButtons(panel,
      [...this.colony.cropsHere().map((crop) => ({ name: crop, text: cropText(crop) })),
       { name: FALLOW, text: 'Fallow' }, { name: 'remove', text: 'Remove field' }],
      (name) => this.colony.setFarmChoice(name));
    // Room for the info line under the buttons (see makeChoiceButtons).
    const infoY = bottom + 9;
    this.setPanelHeight(panel, infoY + 52);   // up to three lines
    const infoText = uiText(this, 10, infoY, '', 'small', { wordWrap: { width: panel.area.width - 20 } });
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
  // Open = gather mode: mark trees, bushes and rocks, and idle villagers chop,
  // harvest, clear or mine them on their own. Pick the action (in groups,
  // ACTION_MENU from "group" in ACTIONS); the header says what's picked and
  // how much is marked.
  makeGatherPanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'ACTIONS');
    const countText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    // (Cut to fit right of the title when the numbers grow; hover it for all of it.)
    const header = () => ACTIONS[this.registry.get('actionChoice')].label + '  \u00b7  Marked: ' + this.registry.get('gatherSummary');
    const showCount = () => fitText(countText, header(), this.panelRight(panel) - 90);
    showCount();
    this.addTooltip(countText, header);
    this.listen('gatherSummary', showCount);
    this.listen('actionChoice', showCount);
    // A button that shows a stock (the seeds, for planting) keeps it up to date.
    const actionText = (name) => ACTIONS[name].label + (ACTIONS[name].showStock
      ? ' (' + this.registry.get(stockKey(ACTIONS[name].showStock)) + ' ' + ITEMS[ACTIONS[name].showStock].name.toLowerCase() + ')'
      : '');
    // The picked action is yellow; actions that need research first are
    // greyed out (see "tech" in ACTIONS).
    const grouped = this.makeGroupedChoices(panel, ACTION_MENU, {
      text: actionText,
      pick: (name) => this.colony.setActionChoice(name),
      picked: () => this.registry.get('actionChoice'),
      locked: (name) => !this.colony.isUnlocked(ACTIONS[name].tech),
      tooltip: (name) => this.actionTooltip(name),
      hint: () => 'Left-drag: mark  \u00b7  Right-drag: unmark',
    });
    for (const [name, action] of Object.entries(ACTIONS)) {
      if (action.showStock) {
        this.listen(stockKey(action.showStock), () => grouped.buttons[name].setText(actionText(name)));
      }
    }
    this.listen('actionChoice', grouped.refresh);
    this.listen('known', grouped.refresh);
    panel.showTab = grouped.open;   // (screenshots: "gather:mining")
    panel.container.add(countText);
    return panel;
  },

  // The tooltip of an Actions button, made from ACTIONS (and TECHS).
  actionTooltip(name) {
    const action = ACTIONS[name];
    const lines = [action.label];
    if (action.about) {
      lines.push(action.about);
    }
    if (action.showStock) {
      lines.push(ITEMS[action.showStock].name + ' in stock: ' + this.colony.stock[action.showStock]);
    }
    if (action.tech) {
      lines.push('Needs research: ' + TECHS[action.tech].name +
        (this.colony.isUnlocked(action.tech) ? ' (known)' : ' (not known yet)'));
    }
    return lines.join('\n');
  },
});
