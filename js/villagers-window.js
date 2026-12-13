// villagers-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Villagers panel (Villagers on the bottom bar): a table with one row
//  per villager: what they're doing, food, health, what they carry, and
//  Find, Follow and Draft buttons. As wide as the screen (over the villager
//  list); as many rows as fit (VILLAGER_TABLE_ROWS), and more scroll.
//  Methods of the UI scene.

// Where each column starts, in pixels inside a panel this wide: Name, Food,
// Health and the buttons keep their width; Doing and Carrying share the rest.
function villagerTableColumns(width) {
  const c = { name: 10 };
  const spare = width - 394;   // (394: the fixed columns and the edges)
  c.doing = c.name + 140;
  c.food = c.doing + Math.round(spare * 0.55);
  c.health = c.food + 45;
  c.carrying = c.health + 55;
  c.find = width - 10 - 134;
  c.follow = c.find + 46;
  c.draft = c.follow + 50;
  return c;
}

Object.assign(UIScene.prototype, {

  // Make the panel: the column headings (the rows are made when it opens,
  // see makeVillagerRows). The panel's height fits the number of villagers.
  makeVillagersPanel(barY) {
    const width = panelArea().full;
    const panel = this.makePanelFrame(barY, width, 70, 'VILLAGERS');
    this.villagerColumns = villagerTableColumns(width);
    const c = this.villagerColumns;
    // Column headings, on the line under the title.
    panel.container.add([
      uiText(this, c.name + 16, 24, 'Name', 'tiny'),
      uiText(this, c.doing, 24, 'Doing', 'tiny'),
      uiText(this, c.food, 24, 'Food', 'tiny'),
      uiText(this, c.health, 24, 'Health', 'tiny'),
      uiText(this, c.carrying, 24, 'Carrying', 'tiny'),
    ]);
    panel.rows = [];
    panel.rowsFor = '';   // which villagers the rows were made for (their ids)
    // With more than VILLAGER_TABLE_ROWS villagers the table scrolls (mouse
    // wheel): "scroll" is the first row showing, and a line at the bottom
    // says which rows show.
    panel.scroll = 0;
    panel.scrollText = uiText(this, width / 2, 0, '', 'tiny').setOrigin(0.5, 0);
    panel.container.add(panel.scrollText);
    this.addWheelTarget((x, y) => this.openPanel === 'villagers' && rectContains(panel.area, x, y),
      (dx, dy) => this.scrollVillagerTable(dy), 10);
    return panel;
  },

  // Make the table rows again, for the villagers alive right now.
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
        { color: THEME.color.text, fontStyle: 'bold', fixedWidth: c.doing - c.name - 20 });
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
        [background, dot, name, doing, food, health, carrying, findButton, follow, draft]);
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
    panel.scrollText.setText(scrollLabel(panel.scroll, shown, panel.rows.length));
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
  },
});
