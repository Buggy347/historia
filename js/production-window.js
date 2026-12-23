// production-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Production panel (X, a bottom-bar panel): what the village makes and
//  holds, in tabs (PRODUCTION_TABS): Stock targets (how much villagers make,
//  see RECIPES), In stock (what the stockpile holds), Gain & use (what
//  comes in and goes out each day, see STOCK_FLOW) and Livestock (how many
//  animals to keep, the pasture and the winter feed, see livestock.js). (Moved out of the old
//  Stockpile panel; the zones are in the Areas and Zones panel, bottom-bar.js.)
//  Methods of the UI scene.

// The Production panel's tabs, left to right (see makeProductionPanel).
const PRODUCTION_TABS = [
  { key: 'targets', label: 'Stock targets' },  // how much villagers make (RECIPES)
  { key: 'stock', label: 'In stock' },         // what the stockpile holds
  { key: 'flow', label: 'Gain & use' },        // what comes in and goes out each day (STOCK_FLOW)
  { key: 'livestock', label: 'Livestock' },    // the village's animals: how many to keep, pasture, winter feed (LIVESTOCK)
];

Object.assign(UIScene.prototype, {

  makeProductionPanel(barY) {
    const panel = this.makePanelFrame(barY, MODE_PANEL_WIDTH, 66, 'PRODUCTION');
    const width = panel.area.width;

    // The tabs. Each tab is a page: { parts, bottom } (bottom: the panel's
    // height with it showing).
    const tabs = uiTabs(this, panel.container, 10, 28, PRODUCTION_TABS.map((t) => t.label),
      (i) => panel.showTab(PRODUCTION_TABS[i].key));
    const top = 28 + tabs.height + 10;
    const pages = {};

    // Stock targets (see RECIPES): one line per recipe made here, with − and + buttons.
    // Idle villagers grind, bake and make while there's less than the target.
    // In orange after it: why nothing is made ("no oven", see whyNotMade in
    // crafting.js), worked out only while the tab shows.
    const targetParts = [];
    const showTargets = [];   // one function per line, which fills it in
    const look = { pad: { x: 8, y: 2 }, origin: [1, 0] };
    const made = Object.keys(RECIPES).filter((key) => this.colony.isMadeHere(key));
    made.forEach((key, i) => {
      const y = top + i * 26;
      const plus = uiButton(this, width - 10, y, '+', () => this.colony.changeCraftKeep(key, RECIPE_KEEP_STEP), look);
      const minus = uiButton(this, plus.x - plus.width - 6, y, '−', () => this.colony.changeCraftKeep(key, -RECIPE_KEEP_STEP), look);
      const line = uiText(this, 10, y + 2, '', 'body');
      const why = uiText(this, 10, y + 2, ' ', 'body', { color: COLORS.warning });   // (not empty: it needs a size to catch the mouse)
      this.addTooltip(why, () => (why.text ? 'Not made now: ' + this.colony.whyNotMade(key) : ''));
      const show = () => {
        const keep = (this.registry.get('craftKeep') || {})[key];
        // (Weapons: the ones villagers hold count too.)
        const held = ITEMS[key].weapon ? ' + ' + this.colony.heldCount(key) + ' held' : '';
        // (Not made while the village doesn't know its tech: say so instead of the target.)
        const tech = RECIPES[key].tech;
        const target = this.colony.isUnlocked(tech) ? 'keep ' + keep : 'needs ' + TECHS[tech].name;
        fitText(line, ITEMS[key].name + ': ' + this.registry.get(stockKey(key)) + ' in stock' + held + ', ' + target,
          minus.x - minus.width - 20);
        const reason = panel.tab === 'targets' && this.openPanel === 'production' ? this.colony.whyNotMade(key) : '';
        why.setX(line.x + line.width + 8).setColor(COLORS.warning);
        fitText(why, reason, minus.x - minus.width - 10 - why.x);
        if (why.input) {
          why.input.hitArea.setSize(why.width, why.height);   // (it changes with the words)
        }
      };
      show();
      showTargets.push(show);
      this.listen('craftKeep', show);
      this.listen('known', show);   // (a tech learned or lost)
      this.listen('weapons', show);   // (a weapon taken, lost or given)
      this.listen(stockKey(key), show);
      targetParts.push(line, why, minus, plus);
    });
    panel.fillTargets = () => {
      if (panel.tab === 'targets' && this.openPanel === 'production') {
        showTargets.forEach((show) => show());
      }
    };
    const targetsNote = uiText(this, 10, top + made.length * 26 + 4,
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
      if (panel.tab !== 'stock' || this.openPanel !== 'production') {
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
    panel.fillStock = fillStock;   // (also when the panel opens, see refreshProductionPanel)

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
      if (panel.tab !== 'flow' || this.openPanel !== 'production') {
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

    // Livestock (see livestock.js): the pasture and the winter feed, then one
    // line per kind that lives here or that the village has, with − and + for
    // how many to keep.
    const pastureLine = uiText(this, 10, top, '', 'body', { wordWrap: { width: width - 20 } });
    const feedLine = uiText(this, 10, top, '', 'body', { wordWrap: { width: width - 20 } });
    const herdNote = uiText(this, 10, top, 'A Herder butchers grown animals above the number to keep. Two or more of a kind have young once a year. Hover a line for what they need and give.',
      'small', { color: THEME.color.dim, wordWrap: { width: width - 20 } });
    const herdRows = Object.keys(LIVESTOCK).map((kind) => {
      const plus = uiButton(this, width - 10, top, '+', () => { this.colony.changeLivestockKeep(kind, 1); fillLivestock(); }, look);
      const minus = uiButton(this, plus.x - plus.width - 6, top, '−', () => { this.colony.changeLivestockKeep(kind, -1); fillLivestock(); }, look);
      const line = uiText(this, 10, top, ' ', 'body');
      const info = LIVESTOCK[kind];
      const gives = info.gives && info.gives.item;
      this.addTooltip(line, () => info.name + ': each needs ' + info.tiles + (info.tiles === 1 ? ' pasture tile' : ' pasture tiles') + ', or ' + info.feed +
        ' food a day from the stores' + (this.colony.needsWinterFeed() ? ' (in the cold season always)' : '') + '. Young ones: half.\nButchered: ' + info.meat + ' meat' +
        (info.hides > 0 ? ', ' + info.hides + ' hides' : '') + '.' + (gives ? ' Gives ' + gives + '.' : ''));
      return { kind: kind, line: line, plus: plus, minus: minus };
    });
    pages.livestock = { parts: [pastureLine, feedLine, herdNote, ...herdRows.flatMap((r) => [r.line, r.minus, r.plus])], bottom: top + 60 };
    const fillLivestock = () => {
      if (panel.tab !== 'livestock' || this.openPanel !== 'production') {
        return;
      }
      const colony = this.colony;
      const need = Math.ceil(colony.winterFeedNeed());
      const spare = Math.floor(colony.spareFeed());
      pastureLine.setText('Pasture: ' + colony.pastureText() + (colony.pastureTiles.length === 0 ? ' (draw one in Areas and Zones, Z)' : ''))
        .setColor(colony.pastureNeed() > colony.pastureTiles.length && !colony.grazesFreely() ? COLORS.warning : THEME.color.text);
      feedLine.setText(colony.needsWinterFeed()
        ? 'The cold season takes ' + need + ' crops from the stores (' + spare + ' to spare now, without the seed).'
        : 'Your animals can graze all year here.')
        .setColor(colony.winterFeedLeft() < 0 ? COLORS.danger : THEME.color.text)
        .setY(pastureLine.y + pastureLine.height + 4);
      let y = feedLine.y + feedLine.height + 10;
      for (const row of herdRows) {
        const all = colony.livestock(row.kind);
        const show = all.length > 0 || livestockHasCome(row.kind, colony.placeKey, colony.calendar.year);
        [row.line, row.plus, row.minus].forEach((p) => p.setVisible(show));
        if (!show) {
          continue;
        }
        const young = all.filter((a) => colony.isYoung(a)).length;
        const strays = all.filter((a) => a.strayDay !== null).length;
        const notes = [young > 0 ? young + ' young' : '', strays > 0 ? strays + ' strayed' : ''].filter(Boolean).join(', ');
        fitText(row.line, LIVESTOCK[row.kind].name + ': ' + all.length + (notes ? ' (' + notes + ')' : '') + ', keep ' + colony.livestockKeep[row.kind],
          row.minus.x - row.minus.width - 20).setY(y + 2);
        if (row.line.input) {
          row.line.input.hitArea.setSize(row.line.width, row.line.height);   // (it changes with the words)
        }
        row.plus.setY(y);
        row.minus.setY(y);
        y += 26;
      }
      herdNote.setY(y + 4);
      pages.livestock.bottom = herdNote.y + herdNote.height + 9;
      if (panel.area.height !== pages.livestock.bottom) {
        this.setPanelHeight(panel, pages.livestock.bottom);
      }
    };
    panel.fillLivestock = fillLivestock;   // (twice a second, see tickProductionPanel)

    // Show one tab (by its key or label; screenshots: "production:stock").
    panel.showTab = (name) => {
      const tab = PRODUCTION_TABS.find((t) => t.key === name || t.label.toLowerCase() === String(name).toLowerCase());
      if (!tab) {
        return;
      }
      panel.tab = tab.key;
      tabs.select(PRODUCTION_TABS.indexOf(tab));
      for (const [key, page] of Object.entries(pages)) {
        page.parts.forEach((p) => p.setVisible(key === tab.key));
      }
      this.setPanelHeight(panel, pages[tab.key].bottom);
      panel.fillTargets();
      fillStock();
      fillFlow();
      fillLivestock();
    };
    for (const page of Object.values(pages)) {
      panel.container.add(page.parts);
    }
    panel.showTab(PRODUCTION_TABS[0].key);
    this.productionPanel = panel;
    return panel;
  },

  // Every frame (from update): while the Stock targets or Livestock tab shows, it fills in
  // again twice a second (a mill was built, the grain ran out...).
  tickProductionPanel() {
    const panel = this.productionPanel;
    if (panel && this.openPanel === 'production' && this.time.now >= (panel.nextRefresh || 0)) {
      panel.nextRefresh = this.time.now + 500;
      panel.fillTargets();
      panel.fillLivestock();
    }
  },

  // A panel opened or closed: the tab that shows fills in.
  refreshProductionPanel() {
    if (this.productionPanel) {
      this.productionPanel.fillTargets();
      this.productionPanel.fillStock();
      this.productionPanel.fillFlow();
      this.productionPanel.fillLivestock();
    }
  },
});
