// work-grid.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Work tab of the Villagers panel (villagers-window.js): who does what.
//  One row per villager, one column per job (TRADES in data/work.js): Main,
//  Helps or –, with a star on their calling. Click a job: a side job on or
//  off; right-click: make it their main job. The rules are in work.js.
//  Only the rows that show are made, once; scrolling, sorting and filtering
//  fill them with other villagers (quick with a big village).
//  Methods of the UI scene.

// Rows at once (the Work tab has more lines above its rows than People).
const WORK_ROWS = VILLAGER_TABLE_ROWS - 3;
const WORK_GRID = {
  rules: 38, legend: 54,       // the lines at the top (y inside the panel)...
  heads: 76, counts: 94,       // ...the headings, and how many have each job...
  rows: 114, rowHeight: 24,     // ...and the rows
  number: 10, name: 26, calling: 134, jobs: 186, gap: 2,   // the columns (x); the jobs share the rest
  refresh: 500,                // ms between filling it in again while it's open
};

// How a job's cell looks: 'main', 'helps', 'waits' (a side job over the
// limit), 'none' or 'locked' (the village doesn't know the job's tech). (sort: the order when sorting by that job.)
const WORK_CELLS = {
  main:  { text: 'Main',    paint: 'picked', sort: 0 },
  helps: { text: 'Helps',   paint: 'normal', sort: 1 },
  waits: { text: '(Help)', paint: 'locked', sort: 2 },
  none:  { text: '–',       paint: 'locked', sort: 3 },
  locked: { text: '',       paint: 'locked', sort: 4 },
  child: { text: '',        paint: 'locked', sort: 5 },
};

Object.assign(UIScene.prototype, {

  // Make the tab's parts (hidden until it's picked). Everything is kept in panel.work.
  makeWorkGrid(panel) {
    const G = WORK_GRID;
    const width = panel.area.width;
    const small = { size: 'small', pad: { x: 3, y: 1 } };
    const jobWidth = Math.floor((width - 10 - G.jobs) / Object.keys(TRADES).length);
    const work = { sort: { key: 'number', up: true }, scroll: 0, last: 0, heads: {}, counts: {}, rows: [], parts: [] };
    panel.work = work;

    work.rules = uiText(this, 10, G.rules, '', 'small', { color: THEME.color.text });
    const legend = uiText(this, 10, G.legend,
      'Click: a side job on or off. Right-click: make it their main job. ★ their calling. Red: needed, and nobody has it.', 'tiny');
    work.parts.push(work.rules, legend);

    // The headings sort (again: the other way round), like the People tab's.
    const head = (key, x, label, look) => {
      const button = uiButton(this, x, G.heads, label, () => {
        work.sort = { key: key, up: work.sort.key === key ? !work.sort.up : true };
        this.fillWorkGrid(true);
      }, { ...small, ...look });
      work.heads[key] = button;
      work.parts.push(button);
      return button;
    };
    head('number', G.number, '#');
    head('name', G.name, 'Name');
    head('calling', G.calling, 'Prefers');
    Object.keys(TRADES).forEach((key, i) => {
      const x = G.jobs + i * jobWidth;
      this.addTooltip(head(key, x, TRADES[key].column, { width: jobWidth - G.gap, pad: { x: 1, y: 1 } }), () => this.workHeadTip(key));
      work.counts[key] = uiText(this, x, G.counts, '', 'small', { fixedWidth: jobWidth - G.gap, align: 'center' });
      work.parts.push(work.counts[key]);
    });

    for (let i = 0; i < WORK_ROWS; i++) {
      const row = { villager: null, cells: {} };
      const find = () => {
        if (row.villager) {
          this.colony.select(row.villager);
          this.colony.panTo(row.villager);
        }
      };
      const background = this.add.rectangle(4, -2, width - 8, 22, 0xffffff, 0.06).setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      background.on('pointerdown', find);
      row.dot = this.add.circle(G.number + 6, 9, 5, 0xffffff);
      row.name = uiText(this, G.name, 2, '', 'small', { color: THEME.color.text, fontStyle: 'bold', fixedWidth: G.calling - G.name - 6, plain: true });
      row.calling = uiText(this, G.calling, 2, '', 'small', { color: THEME.color.text, fixedWidth: G.jobs - G.calling - 6 });
      const buttons = Object.keys(TRADES).map((key, j) => {
        const cell = uiButton(this, G.jobs + j * jobWidth, 0, '', (pointer) => this.clickWorkCell(row.villager, key, pointer.rightButtonDown()),
          { size: 'small', width: jobWidth - G.gap, pad: { x: 1, y: 2 } });
        this.addTooltip(cell, () => this.workCellTip(row.villager, key));
        row.cells[key] = cell;
        return cell;
      });
      row.container = this.add.container(0, -2000, [background, row.dot, row.name, row.calling, ...buttons]);
      work.rows.push(row);
    }
    work.parts.forEach((p) => p.setVisible(false));
    panel.container.add([...work.parts, ...work.rows.map((r) => r.container)]);
  },

  // Show or hide the tab's parts (its rows are placed by fillWorkGrid).
  showWorkGrid(panel, on) {
    panel.work.parts.forEach((p) => p.setVisible(on));
    if (!on) {
      panel.work.rows.forEach((r) => r.container.setVisible(false).setY(-2000));
    }
  },

  // The info window's Work section: open the Villagers panel on this tab.
  openWorkTab() {
    if (this.openPanel !== 'villagers') {
      this.togglePanel('villagers');
    }
    this.panels.villagers.showTab('work');
  },

  // What a villager has to do with a job: a key of WORK_CELLS.
  workCellState(v, key) {
    if (this.colony.noWork(v)) return 'child';   // (or a guest)
    if (v.trade === key) return 'main';
    if (!this.colony.tradeUnlocked(key)) return 'locked';
    if (this.colony.activeHelps(v).includes(key)) return 'helps';
    return this.colony.helpsOf(v).includes(key) ? 'waits' : 'none';
  },

  // A cell was clicked: change the job, or say why not.
  clickWorkCell(v, key, right) {
    if (!v || v.dead) {
      return;
    }
    const why = right ? this.colony.setMainJob(v, key) : this.colony.toggleSideJob(v, key);
    if (why) {
      this.showNote(why);
    }
    this.fillWorkGrid(true);
  },

  // Fill the tab in: the rules, the counts and the rows that show. Every
  // WORK_GRID.refresh ms while it's open, or now.
  fillWorkGrid(now) {
    const panel = this.panels.villagers;
    if (this.openPanel !== 'villagers' || panel.tab !== 'work' || (!now && this.time.now - panel.work.last < WORK_GRID.refresh)) {
      return;
    }
    const work = panel.work;
    const colony = this.colony;
    work.last = this.time.now;

    const cost = colony.jobRules().cost;
    fitText(work.rules, colony.jobRulesText() + (cost > 0 ? ' You have ' + Math.floor(colony.power) + '.' : ''), panel.area.width - 20);

    // How many have each job (grown-ups): main + helping. Red: needed, and nobody able has it.
    const grownUps = colony.villagers.filter((v) => !v.dead && !colony.noWork(v));
    work.missing = {};
    for (const key of Object.keys(TRADES)) {
      const main = grownUps.filter((v) => v.trade === key).length;
      const helping = grownUps.filter((v) => v.trade !== key && colony.activeHelps(v).includes(key)).length;
      work.missing[key] = colony.isMissing(key);
      const color = work.missing[key] ? COLORS.danger : THEME.color.soft;
      work.counts[key].setText(main + ' + ' + helping);
      if (work.counts[key].shownColor !== color) {
        work.counts[key].setColor(color).shownColor = color;
      }
    }
    for (const [key, button] of Object.entries(work.heads)) {
      const on = work.sort.key === key;
      const label = TRADES[key] ? TRADES[key].column : key === 'number' ? '#' : key === 'name' ? 'Name' : 'Prefers';
      button.setText(label + (on ? (work.sort.up ? '▲' : '▼') : ''));
      paintButton(button, on ? 'picked' : work.missing[key] ? 'danger' : TRADES[key] && !colony.tradeUnlocked(key) ? 'locked' : 'normal');
    }
    work.heads.name.setX(Math.max(WORK_GRID.name, work.heads.number.x + work.heads.number.width + 4));

    // The villagers that show: the filter's, sorted (equal ones by number).
    const filter = VILLAGER_FILTERS.find((f) => f.key === panel.filter) || VILLAGER_FILTERS[0];
    const value = (v, n) => work.sort.key === 'number' ? n : work.sort.key === 'name' ? v.name.toLowerCase()
      : work.sort.key === 'calling' ? TRADES[v.calling].name : WORK_CELLS[this.workCellState(v, work.sort.key)].sort;
    const list = colony.villagers.map((v, i) => ({ v: v, n: i + 1, value: value(v, i + 1) }))
      .filter((e) => filter.test(colony, e.v))
      .sort((a, b) => (a.value < b.value ? -1 : a.value > b.value ? 1 : 0) * (work.sort.up ? 1 : -1) || a.n - b.n);
    const shown = Math.min(list.length, WORK_ROWS);
    work.scroll = Phaser.Math.Clamp(work.scroll, 0, list.length - shown);

    work.rows.forEach((row, i) => {
      const entry = i < shown ? list[work.scroll + i] : null;
      row.villager = entry ? entry.v : null;
      row.container.setVisible(!!entry).setY(entry ? WORK_GRID.rows + i * WORK_GRID.rowHeight : -2000);
      if (!entry) {
        return;
      }
      const v = entry.v;
      row.dot.setFillStyle(v.color);
      row.name.setText(entry.n + ' ' + v.name);
      row.calling.setText(TRADES[v.calling].name);
      for (const [key, cell] of Object.entries(row.cells)) {
        const look = WORK_CELLS[this.workCellState(v, key)];
        cell.setText((v.calling === key ? '★' : '') + look.text);
        paintButton(cell, look.paint);
      }
    });

    // Under the rows, as on the People tab: which ones show.
    const bottom = WORK_GRID.rows + shown * WORK_GRID.rowHeight;
    const scrolls = list.length > WORK_ROWS;
    panel.scrollText.setVisible(scrolls).setY(bottom).setText(scrollLabel(work.scroll, shown, list.length));
    panel.emptyText.setVisible(list.length === 0).setY(WORK_GRID.rows + 2);
    const height = WORK_GRID.rows + 4 + Math.max(1, shown) * WORK_GRID.rowHeight + (scrolls ? 16 : 0);
    if (panel.area.height !== height) {
      this.setPanelHeight(panel, height);
    }
  },

  // A heading's tooltip: the job, and what red means.
  workHeadTip(key) {
    const work = this.panels.villagers.work;
    return TRADES[key].name + ': ' + TRADES[key].about +
      (this.colony.tradeUnlocked(key) ? '' : '\nLocked: the village must know ' + TECHS[TRADES[key].tech].name + ' first (T).') +
      (TRADES[key].own ? '\nWhoever does it must know ' + TECHS[TRADES[key].tech].name + ' themselves (they are taught it first).' : '') +
      (TRADES[key].optional ? '\nOnly those you pick do it: nobody fills in.' : '') +
      '\nBelow: main job + helping.' +
      (work.missing && work.missing[key]
        ? '\nNeeded, and nobody able has it: idle villagers fill in, ' + Math.round((COVER.slow - 1) * 100) + '% slower.' : '');
  },

  // A cell's tooltip: what it is now, and what a click would do.
  workCellTip(v, key) {
    if (!v) {
      return '';
    }
    const colony = this.colony;
    const job = TRADES[key].name;
    const lines = [v.name + ', ' + job + (v.calling === key ? ' (their calling)' : '')];
    const state = this.workCellState(v, key);
    if (state === 'child') {
      return colony.isOutsider(v) ? v.name + '\n' + colony.whyNoWork(v) + '.' : lines[0] + '\nChildren have no job yet. From ' + CHORES.fromAge +
        ' they pick marked berries and bring wood to the fires on their own.';
    }
    if (state === 'locked') {
      return lines[0] + '\n' + colony.whyNotTrade(key) + '.';
    }
    if (state === 'main') lines.push('Their main job: done first.');
    if (!colony.tradeUnlocked(key)) lines.push(colony.whyNotTrade(key) + '.');
    else if ((state === 'main' || state === 'helps') && !colony.knowsJob(v, key)) {
      lines.push('They don\'t know ' + TECHS[TRADES[key].tech].name + ' yet, so they can\'t do it' + (state === 'main' ? ': someone who knows it will teach them.' : '.'));
    }
    if (state === 'helps') lines.push('A side job: done when the main job has nothing to do.');
    if (state === 'waits') lines.push('Over the limit of side jobs: doesn\'t count now.');
    if (state === 'none') lines.push(TRADES[key].optional ? 'Not their job.' : 'Not their job (they only fill in when nobody has it).');
    if (state !== 'main') {
      const cost = colony.mainJobCost(v, key);
      lines.push('Right-click: main job (' + (cost > 0 ? cost + ' power' : 'free') + ')' +
        (colony.whyNotMain(v, key) ? '. ' + colony.whyNotMain(v, key) : ''));
    }
    return lines.join('\n');
  },
});
