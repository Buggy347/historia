// villagers-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Villagers panel (Villagers on the bottom bar), in two tabs
//  (VILLAGER_TABS): People (this file) and Work (who does which job, see
//  work-grid.js). The filters count for both. People: a table with one row
//  per villager: what they're doing, food, health, what they carry, and
//  Find, Follow and Draft buttons. As wide as the screen (over the villager
//  list); as many rows as fit (VILLAGER_TABLE_ROWS), and more scroll.
//  Filter buttons on the title line (VILLAGER_FILTERS), and the column
//  headings sort it (VILLAGER_SORTS). Sorting and filtering only change
//  what shows: colony.villagers keeps its order (the number keys).
//  Methods of the UI scene.

// The panel's tabs, left to right.
const VILLAGER_TABS = [
  { key: 'people', label: 'View Villagers' },
  { key: 'work', label: 'Click to Assign Jobs' },
];

// The People table's lines (y inside the panel): the column headings (with
// some room under the tabs and filters) and the first row. The room above and
// under the rows is counted in VILLAGER_TABLE_ROWS (settings.js).
const VILLAGER_TABLE = { heads: 38, rows: 62 };

// Where each column starts, in pixels inside a panel this wide: Name, Job,
// Food, Health and the buttons keep their width; Doing and Carrying share the rest.
function villagerTableColumns(width) {
  const c = { name: 10 };
  const spare = width - 464;   // (464: the fixed columns and the edges)
  c.trade = c.name + 140;
  c.doing = c.trade + 70;
  c.food = c.doing + Math.round(spare * 0.55);
  c.health = c.food + 45;
  c.carrying = c.health + 55;
  c.find = width - 10 - 134;
  c.follow = c.find + 46;
  c.draft = c.follow + 50;
  return c;
}

// The filter buttons, left to right: a villager shows when
// test(colony, villager) is true.
const VILLAGER_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'adults', label: 'Adults', test: (colony, v) => !colony.isChild(v) },
  { key: 'children', label: 'Children', test: (colony, v) => colony.isChild(v) },
  { key: 'drafted', label: 'Drafted', test: (colony, v) => !!v.drafted },
  { key: 'hurt', label: 'Sick or hurt', test: (colony, v) => colony.isSick(v) || !!v.bleeding || Math.floor(v.health) < 100 },
];

// The columns the table sorts by (their headings are buttons: click once
// for ▲, again for ▼). column: a key of villagerTableColumns ('#' and Name
// share the name column); value(ui, villager, number): what's compared.
const VILLAGER_SORTS = [
  { key: 'number', label: '#', column: 'name', value: (ui, v, n) => n },
  { key: 'name', label: 'Name', column: 'name', value: (ui, v) => v.name.toLowerCase() },
  { key: 'trade', label: 'Job', column: 'trade', value: (ui, v) => ui.mainJobName(v) },
  { key: 'doing', label: 'Doing', column: 'doing', value: (ui, v) => ui.villagerStatusText(v).toLowerCase() },
  { key: 'food', label: 'Food', column: 'food', value: (ui, v) => Math.round(v.food) },
  { key: 'health', label: 'Health', column: 'health', value: (ui, v) => Math.floor(v.health) },
];

Object.assign(UIScene.prototype, {

  // Make the panel: the filters, the column headings (the rows are made
  // when it opens, see makeVillagerRows). The panel's height fits the number
  // of villagers showing.
  makeVillagersPanel(barY) {
    const width = panelArea().full;
    const panel = this.makePanelFrame(barY, width, 70, 'VILLAGERS');
    this.villagerColumns = villagerTableColumns(width);
    const c = this.villagerColumns;
    panel.filter = VILLAGER_FILTERS[0].key;
    panel.sort = { key: VILLAGER_SORTS[0].key, up: true };

    // The tabs and the filters, on the title line.
    const tabs = uiTabs(this, panel.container, 100, 4, VILLAGER_TABS.map((t) => t.label),
      (i) => panel.showTab(VILLAGER_TABS[i].key), { size: 'tab' });
    const lastTab = tabs.buttons[tabs.buttons.length - 1];
    const show = uiText(this, lastTab.x + lastTab.width + 24, 6, 'Show:', 'small', { color: THEME.color.dim });
    panel.container.add(show);
    const filters = uiTabs(this, panel.container, show.x + show.width + 6, 4, VILLAGER_FILTERS.map((f) => f.label), (i) => {
      panel.filter = VILLAGER_FILTERS[i].key;
      panel.scroll = 0;
      panel.work.scroll = 0;
      this.layoutVillagersTab();
    }, { size: 'small' });
    filters.select(0);

    // The column headings, on the line under the title: sort buttons, and
    // Carrying (just a heading).
    const look = { size: 'small', pad: { x: 3, y: 1 } };
    panel.sortButtons = VILLAGER_SORTS.map((sort) => uiButton(this, c[sort.column], VILLAGER_TABLE.heads, sort.label, () => {
      if (panel.sort.key === sort.key) {
        panel.sort.up = !panel.sort.up;
      } else {
        panel.sort = { key: sort.key, up: true };
      }
      this.showVillagerSort(panel);
      this.layoutVillagerTable();
    }, look));
    const carryingHead = uiText(this, c.carrying, VILLAGER_TABLE.heads + 1, 'Carrying', 'tiny');
    panel.container.add([...panel.sortButtons, carryingHead]);
    this.showVillagerSort(panel);

    panel.rows = [];
    panel.rowsFor = '';   // which villagers the rows were made for (their ids)
    panel.orderKey = '';  // which rows show, in order (their ids)
    // With more than VILLAGER_TABLE_ROWS villagers showing, the table
    // scrolls (mouse wheel): "scroll" is the first row showing, and a line
    // at the bottom says which rows show.
    panel.scroll = 0;
    panel.scrollText = uiText(this, width / 2, 0, '', 'tiny').setOrigin(0.5, 0);
    panel.emptyText = uiText(this, c.name + 16, VILLAGER_TABLE.rows + 2, 'Nobody here.', 'small', { color: THEME.color.dim }).setVisible(false);
    panel.container.add([panel.scrollText, panel.emptyText]);
    this.addWheelTarget((x, y) => this.openPanel === 'villagers' && rectContains(panel.area, x, y),
      (dx, dy) => this.scrollVillagerTable(dy), 10);

    // Show one tab (by its key or label; screenshots: "villagers:work").
    this.makeWorkGrid(panel);
    panel.showTab = (name) => {
      const tab = VILLAGER_TABS.find((t) => t.key === name || t.label.toLowerCase() === String(name).toLowerCase());
      if (!tab) {
        return;
      }
      panel.tab = tab.key;
      tabs.select(VILLAGER_TABS.indexOf(tab));
      const people = tab.key === 'people';
      [...panel.sortButtons, carryingHead].forEach((p) => p.setVisible(people));
      if (!people) {
        panel.rows.forEach((row) => row.container.setVisible(false).setY(-2000));
      }
      this.showWorkGrid(panel, !people);
      if (this.openPanel === 'villagers') {
        this.layoutVillagersTab();
        this.showHint('tab:' + tab.key);
      }
    };
    panel.tab = VILLAGER_TABS[0].key;
    tabs.select(0);
    return panel;
  },

  // Lay out the tab that shows.
  layoutVillagersTab() {
    if (this.panels.villagers.tab === 'work') {
      this.fillWorkGrid(true);
    } else {
      this.layoutVillagerTable();
    }
  },

  // A villager's main job by name (children have none yet, guests and prisoners none at all).
  mainJobName(v) {
    return this.colony.isPrisoner(v) ? 'Prisoner' : this.colony.isGuest(v) ? 'Guest' : this.colony.isChild(v) ? '' : TRADES[v.trade].name;
  },

  // The headings: the sorted one is yellow, with ▲ or ▼. ('#' and Name
  // share the name column: Name goes right of '#'.)
  showVillagerSort(panel) {
    const c = this.villagerColumns;
    let right = 0;
    VILLAGER_SORTS.forEach((sort, i) => {
      const button = panel.sortButtons[i];
      const on = panel.sort.key === sort.key;
      button.setText(sort.label + (on ? (panel.sort.up ? ' ▲' : ' ▼') : ''));
      paintButton(button, on ? 'picked' : 'normal');
      if (sort.column === 'name') {
        button.setX(Math.max(c.name + (i === 0 ? 0 : 16), right));
        right = button.x + button.width + 4;
      }
    });
  },

  // Make the table rows again, for the villagers alive right now (one per
  // villager, in the colony's order: "3 Ada" is Ada's number key).
  makeVillagerRows() {
    const panel = this.panels.villagers;
    for (const row of panel.rows) {
      row.container.destroy();   // and everything in it
    }
    const c = this.villagerColumns;
    const width = panel.area.width;
    const small = { size: 'small' };
    panel.rows = this.colony.villagers.map((villager, i) => {
      const y = 0;   // inside the row's container (layoutVillagerTable places it)
      const find = () => {
        this.colony.select(villager);
        this.colony.panTo(villager);
      };
      // The row's background: click it to select the villager and find them.
      const background = this.add.rectangle(4, y - 2, width - 8, 22, 0xffffff, 0.06)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      background.on('pointerdown', find);
      const dot = this.add.circle(c.name + 6, y + 9, 5, villager.color);
      // fixedWidth cuts off text that's too long for its column.
      const name = uiText(this, c.name + 16, y + 2, (i + 1) + ' ' + villager.name, 'small',
        { color: THEME.color.text, fontStyle: 'bold', fixedWidth: c.doing - c.name - 20, plain: true });
      const trade = uiText(this, c.trade, y + 2, '', 'small', { color: THEME.color.text, fixedWidth: c.doing - c.trade - 6 });
      const doing = uiText(this, c.doing, y + 2, '', 'small', { color: THEME.color.text, fixedWidth: c.food - c.doing - 8 });
      const food = uiText(this, c.food, y + 2, '', 'small', { color: THEME.color.text });
      const health = uiText(this, c.health, y + 2, '', 'small', { color: THEME.color.text });
      const carrying = uiText(this, c.carrying, y + 2, '', 'small',
        { color: THEME.color.text, fixedWidth: c.find - c.carrying - 6 });
      const findButton = uiButton(this, c.find, y, 'Find', find, small);
      const follow = uiButton(this, c.follow, y, 'Follow', () => {
        this.colony.select(villager);
        this.colony.toggleFollow(villager);
      }, small);
      // Draft, the same as the hand button in the list on the right (and R).
      const draft = uiButton(this, c.draft, y, 'Draft', () => this.colony.toggleDraft(villager), { ...small, width: 38 });
      const container = this.add.container(0, 0,
        [background, dot, name, trade, doing, food, health, carrying, findButton, follow, draft]);
      panel.container.add(container);
      return { villager, number: i + 1, trade, doing, food, health, carrying, follow, draft, container };
    });
    panel.rowsFor = this.colony.villagers.map((v) => v.id).join(',');
    this.layoutVillagerTable();
  },

  // The rows that show, in the order they show: the filter's villagers,
  // sorted (a copy: panel.rows keeps the colony's order). Equal values keep
  // the number order.
  villagerTableOrder() {
    const panel = this.panels.villagers;
    const filter = VILLAGER_FILTERS.find((f) => f.key === panel.filter) || VILLAGER_FILTERS[0];
    const sort = VILLAGER_SORTS.find((s) => s.key === panel.sort.key) || VILLAGER_SORTS[0];
    const rows = panel.rows.filter((row) => filter.test(this.colony, row.villager));
    const values = new Map(rows.map((row) => [row, sort.value(this, row.villager, row.number)]));
    const direction = panel.sort.up ? 1 : -1;
    return rows.sort((a, b) => {
      const x = values.get(a);
      const y = values.get(b);
      return (x < y ? -1 : x > y ? 1 : 0) * direction || a.number - b.number;
    });
  },

  // Put the table rows that show in their places (hiding the others), and
  // make the panel just tall enough for them (and the title and headings).
  layoutVillagerTable(order) {
    const panel = this.panels.villagers;
    const list = order || this.villagerTableOrder();
    panel.orderKey = list.map((row) => row.villager.id).join(',');
    const shown = Math.min(list.length, VILLAGER_TABLE_ROWS);
    panel.scroll = Phaser.Math.Clamp(panel.scroll, 0, list.length - shown);
    const places = new Map(list.map((row, i) => [row, i - panel.scroll]));   // 0 = the top row showing
    for (const row of panel.rows) {
      const place = places.has(row) ? places.get(row) : -1;
      const showing = place >= 0 && place < VILLAGER_TABLE_ROWS;
      // (Hidden rows also go far off screen, so they can't be clicked.)
      row.container.setVisible(showing).setY(showing ? VILLAGER_TABLE.rows + place * 24 : -2000);
    }
    const scrolls = list.length > VILLAGER_TABLE_ROWS;
    panel.scrollText.setVisible(scrolls).setY(VILLAGER_TABLE.rows + shown * 24);
    panel.scrollText.setText(scrollLabel(panel.scroll, shown, list.length));
    panel.emptyText.setVisible(list.length === 0).setY(VILLAGER_TABLE.rows + 2);
    const height = VILLAGER_TABLE.rows + 4 + Math.max(1, shown) * 24 + (scrolls ? 16 : 0);
    if (panel.area.height !== height) {
      this.setPanelHeight(panel, height);
    }
  },

  // Scroll the Villagers table by "rows" (positive: down, negative: up).
  scrollVillagerTable(rows) {
    const panel = this.panels.villagers;
    (panel.tab === 'work' ? panel.work : panel).scroll += rows;
    this.layoutVillagersTab();   // (keeps it in range)
  },

  // Every frame (while the panel is open): fill in the table, and put the
  // rows in order again when the sort or filter gives another order (food
  // drops, someone falls sick...).
  // opening: a panel just opened or closed (see setOpenPanel).
  updateVillagersPanel(opening) {
    const panel = this.panels.villagers;
    if (this.openPanel !== 'villagers') {
      return;
    }
    if (panel.tab === 'work') {
      this.fillWorkGrid(opening === true);
      return;
    }
    // Someone died (or the game was loaded): make the rows again.
    if (panel.rowsFor !== this.colony.villagers.map((v) => v.id).join(',')) {
      this.makeVillagerRows();
    }
    for (const row of panel.rows) {
      const v = row.villager;
      row.trade.setText(this.mainJobName(v));
      row.doing.setText(this.villagerStatusText(v));
      row.food.setText(Math.round(v.food) + '%')
        .setColor(colorText(foodColor(v.food)));
      row.health.setText(Math.floor(v.health) + '%');
      const carried = [];
      for (const item of ITEM_ORDER) {
        const amount = this.colony.carriedOf(v, item);
        if (amount > 0) carried.push(amount + ' ' + ITEMS[item].unit);
      }
      row.carrying.setText(carried.length > 0 ? carried.join(', ') : '-');
      paintButton(row.follow, this.colony.following === v ? 'picked' : 'normal');
      paintButton(row.draft, v.drafted ? 'danger' : 'normal');
    }
    const order = this.villagerTableOrder();
    if (order.map((row) => row.villager.id).join(',') !== panel.orderKey) {
      this.layoutVillagerTable(order);
    }
  },
});
