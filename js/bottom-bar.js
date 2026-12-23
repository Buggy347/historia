// bottom-bar.js - part of Historia (see DESIGN.md for how the files fit together).
//  The bar along the bottom of the screen, with buttons that open and close
//  panels above it (BOTTOM_PANELS), the panels' frame (a title and a close
//  X), and the Build, Actions and Areas and Zones panels. (The Villagers
//  table is in villagers-window.js, Production in production-window.js, the
//  others have their own files too.)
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
//   badge:   (optional) a dot on the button when there's something to do in
//            the panel: text is a UI scene method giving the words for its
//            tooltip (null = no dot), on the registry keys that may change it
const BOTTOM_PANELS = [
  { key: 'villagers', label: 'Villagers', icon: 'villagers', about: 'Your people and their jobs',
    make: 'makeVillagersPanel', refresh: 'updateVillagersPanel' },
  { key: 'build', label: 'Build', icon: 'build', hotkey: 'B', about: 'Place buildings and furniture',
    make: 'makeBuildPanel', mode: { flag: 'buildMode', set: 'setBuildMode' } },
  { key: 'gather', label: 'Actions', icon: 'gather', hotkey: 'G', about: 'Mark work on the map',
    make: 'makeGatherPanel', mode: { flag: 'gatherMode', set: 'setGatherMode' } },
  { key: 'zone', label: 'Areas and Zones', icon: 'areas', hotkey: 'Z', about: 'Choose what land and rooms are for',
    make: 'makeZonePanel', mode: { flag: 'zoneMode', set: 'setZoneMode' } },
  { key: 'production', label: 'Production', icon: 'zone', hotkey: 'X', about: 'Your goods and what to make',
    make: 'makeProductionPanel', refresh: 'refreshProductionPanel' },
  { key: 'research', label: 'Research', icon: 'research', hotkey: 'T', about: 'Discover new technologies',
    make: 'makeResearchPanel', refresh: 'refreshResearchPanel',
    badge: { text: 'researchBadge', on: ['research', 'known', 'date', 'researchSlots'] } },
  { key: 'chronicle', label: 'Chronicle', icon: 'chronicle', hotkey: 'C', about: 'The story of your village',
    make: 'makeChroniclePanel', refresh: 'refreshChroniclePanel' },
  { key: 'politics', label: 'Politics', icon: 'politics', hotkey: 'P', about: 'How your village is run',
    make: 'makePoliticsPanel', refresh: 'refreshPoliticsPanel' },
];

// The Build, Actions, Areas and Zones and Production panels' width (they
// stay small, so the map shows while drawing on it).
const MODE_PANEL_WIDTH = 470;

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
      this.addTooltip(button, () => {
        const todo = entry.badge ? this[entry.badge.text]() : null;
        return entry.label + (entry.hotkey ? '  (' + entry.hotkey + ')' : '') + '\n' + entry.about + (todo ? '\n' + todo : '');
      });
      this.barButtons[entry.key] = button;
      if (entry.badge) {
        const dot = uiBadge(this, x + button.width - 5, barY + 8);
        const update = () => dot.setVisible(this[entry.badge.text]() !== null);
        entry.badge.on.forEach((key) => this.listen(key, update));
        update();
      }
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
      // Leaving the Build, Actions or Areas and Zones panel = leaving that mode.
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
        for (const [name, button] of Object.entries(buttons)) {
          button.setText(opts.text(name));   // (a cost may have changed)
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
  // Open = build mode. Shows what you can build here, in groups (buildMenuFor,
  // from "build" in TILES), and in the header what's picked, its cost and that
  // material in stock.
  makeBuildPanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'BUILD');
    const planOf = (name) => TILES[TILES[name].build.plan].plan;
    const costText = (name) => planOf(name).cost > 0 ? planOf(name).cost + ' ' + ITEMS[planOf(name).item || 'wood'].unit : 'no materials';
    const pickText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    const showPick = () => {
      const name = this.registry.get('buildChoice');
      const item = planOf(name).item || 'wood';
      fitText(pickText, TILES[name].build.label + ' \u00b7 ' + costText(name) + (planOf(name).cost > 0 ? '  (' + this.colony.stock[item] + ' in stock)' : ''),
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
    const grouped = this.makeGroupedChoices(panel, buildMenuFor(this.colony.placeKey), {
      text: (name) => TILES[name].build.label + '  (' + costText(name) + ')',
      pick: (name) => this.colony.setBuildChoice(name),
      picked: () => this.registry.get('buildChoice'),
      locked: (name) => this.colony.whyNotBuildable(name) !== '',
      tooltip: (name) => this.buildTooltip(name),
      hint: () => 'Left-drag: place  \u00b7  Right-drag: cancel or take down' +
        (TILES[TILES[this.registry.get('buildChoice')].build.plan].turns === 'player' ? '  \u00b7  Q / E: turn' : '') +
        '\nShift + click a plan: build it first (1, 2, 3...; again: no number)',
    });
    this.listen('buildChoice', grouped.refresh);
    this.listen('known', grouped.refresh);
    this.listen('buildCosts', () => { showPick(); grouped.refresh(); });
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
    lines.push(plan.cost > 0 ? 'Cost: ' + plan.cost + ' ' + ITEMS[item].unit + '   (you have ' + this.colony.stock[item] + ')' : 'Cost: no materials, only work');
    if (build.tech) {
      lines.push('Needs research: ' + TECHS[build.tech].name +
        (this.colony.isUnlocked(build.tech) ? ' (known)' : ' (not known yet)'));
    }
    // What villagers make at it (RECIPES with this station).
    for (const [key, recipe] of Object.entries(RECIPES)) {
      if (recipeStations(recipe).includes(name)) {
        const uses = recipe.uses.map((u) => u.n + ' ' + (u.item ? ITEMS[u.item].unit : u.raw ? (u.spoiling ? 'raw food that spoils' : 'raw food') : 'any ' + u.group)).join(' + ');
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

  // ----- AREAS AND ZONES PANEL -----
  // Open = zone mode: pick a zone (one button per entry of ZONES: stockpile,
  // graveyard, fields...), then left-drag a box to draw it, right-drag to
  // remove it. A zone with options shows them in a row underneath (Fields:
  // the crop, with its seed in stock, and Fallow). Under them, a line about
  // the picked zone (or crop), then the grey hint. The header shows the
  // picked zone's size.
  makeZonePanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'AREAS AND ZONES');
    const flow = { width: panel.area.width - 20, gap: 10, rowGap: 7 };
    const picked = () => ZONES[this.registry.get('zoneChoice')] || ZONES[DEFAULT_ZONE];

    // The header: the picked zone's size (hover it for all of it).
    const sizeText = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    const header = () => picked().label + ': ' + picked().sizeText(this.registry.get(picked().size));
    const showSize = () => fitText(sizeText, header(), this.panelRight(panel) - 160);
    this.addTooltip(sizeText, header);

    // The zones, one button each (the picked one yellow).
    const zoneButtons = {};
    for (const [key, zone] of Object.entries(ZONES)) {
      zoneButtons[key] = uiButton(this, 0, 0, zone.label, () => this.colony.setZoneChoice(key));
    }

    // The crops (options: 'crops'): the crops that grow here now, and Fallow.
    const cropText = (crop) => CROPS[crop].name + ' (' + this.registry.get(stockKey(CROPS[crop].seed)) + ')';
    const cropButtons = {};
    for (const crop of this.colony.cropsHere(true)) {   // (every year's; only those of today show, see layout)
      cropButtons[crop] = uiButton(this, 0, 0, cropText(crop), () => this.colony.setFarmChoice(crop));
      this.addTooltip(cropButtons[crop], () => CROPS[crop].name + ': ' + this.colony.cropInfo(crop));
      // (The seed in stock on each crop's button stays up to date.)
      this.listen(stockKey(CROPS[crop].seed), () => {
        cropButtons[crop].setText(cropText(crop));
        layout();
      });
    }
    cropButtons[FALLOW] = uiButton(this, 0, 0, 'Fallow', () => this.colony.setFarmChoice(FALLOW));

    // What a drawn stockpile takes (options: 'stock', see STOCK_KINDS): the
    // kinds that are on are yellow, and so is Fill first.
    const stockButtons = {};
    for (const [key, kind] of Object.entries(STOCK_KINDS)) {
      stockButtons[key] = uiButton(this, 0, 0, kind.label, () => this.colony.toggleStockKind(key));
      this.addTooltip(stockButtons[key], () => kind.about);
    }
    stockButtons.first = uiButton(this, 0, 0, 'Fill first', () => this.colony.toggleStockFirst());
    this.addTooltip(stockButtons.first, () => 'Goods go there before any other area that takes them.');
    const showStockChoice = () => {
      const choice = this.registry.get('stockChoice');
      for (const [key, button] of Object.entries(stockButtons)) {
        paintButton(button, (key === 'first' ? choice.first : choice.kinds.includes(key)) ? 'picked' : 'normal');
      }
    };
    const optionButtons = {
      crops: () => [...this.colony.cropsHere(), FALLOW].map((crop) => cropButtons[crop]),
      stock: () => Object.values(stockButtons),
    };

    // The line about the picked zone (or crop), and the grey hint.
    const infoText = uiText(this, 10, 0, '', 'small', { wordWrap: { width: flow.width } });
    const hint = uiText(this, 10, 0, 'Left-drag: draw  \u00b7  Right-drag: remove', 'small', { color: THEME.color.dim });
    const info = () => {
      const zone = picked();
      if (zone.options !== 'crops') {
        return zone.aboutNow ? this.colony[zone.aboutNow]() : zone.about;
      }
      const crop = this.registry.get('farmChoice');
      if (CROPS[crop]) {
        return CROPS[crop].name + ': ' + this.colony.cropInfo(crop) + '. (The number on a button is its seed in stock.)';
      }
      return 'Fallow: nothing is sown, and the soil rests ' + (ROTATION.fallowPerDay / ROTATION.restPerDay) +
        ' times faster (sheep graze it and manure it). Rotate: grain, then peas or beans, then fallow.';
    };

    // Lay it all out from the top, and fit the panel around it.
    const layout = () => {
      const zone = picked();
      let y = 28 + layoutFlow(Object.values(zoneButtons), { ...flow, x: 10, y: 28 });
      [...Object.values(cropButtons), ...Object.values(stockButtons)].forEach((b) => b.setVisible(false));
      if (optionButtons[zone.options]) {
        const buttons = optionButtons[zone.options]();
        buttons.forEach((b) => b.setVisible(true));
        y += 7 + layoutFlow(buttons, { ...flow, x: 26, width: flow.width - 16, y: y + 7 });
      }
      infoText.setText(info()).setY(y + 9);
      hint.setY(infoText.y + infoText.height + 6);
      this.setPanelHeight(panel, hint.y + hint.height + 9);
    };
    const refresh = () => {
      this.highlightChoice(zoneButtons, this.registry.get('zoneChoice'));
      this.highlightChoice(cropButtons, this.registry.get('farmChoice'));
      showStockChoice();
      showSize();
      layout();
    };
    refresh();
    this.listen('zoneChoice', refresh);
    this.listen('farmChoice', refresh);
    this.listen('stockChoice', refresh);
    // (A line that follows the era, or a crop that comes: a new year may change it.)
    this.listen('date', () => {
      if (picked().aboutNow || picked().options === 'crops') {
        layout();
      }
    });
    for (const zone of Object.values(ZONES)) {
      this.listen(zone.size, showSize);
    }

    // Pick a zone by its key or label (screenshots: "zone:field").
    panel.showTab = (name) => {
      const key = Object.keys(ZONES).find((k) => k === name || ZONES[k].label.toLowerCase() === String(name).toLowerCase());
      if (key) {
        this.colony.setZoneChoice(key);
      }
    };
    panel.container.add([sizeText, ...Object.values(zoneButtons), ...Object.values(cropButtons), ...Object.values(stockButtons), infoText, hint]);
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
