// research-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The research tree (T, or Research on the bottom bar): one box per tech in
//  TECHS, joined by lines to the techs it needs, like a focus tree. Click a
//  blue box to research it. A panel of the bottom bar. Methods of the UI scene.

// Where the boxes go, in pixels inside the panel. (The tree must fit in the
// panel for now: a bigger tree will need scrolling.)
const TREE = { left: 22, top: 40, boxWidth: 170, boxHeight: 58, colGap: 190, rowGap: 92 };

// The colors of a box for each state of its tech (see techState in research.js).
const TECH_COLORS = {
  known:     { fill: 0x1e4d2b, get edge() { return COLORS.knownEdge; }, name: '#ffffff', get status() { return COLORS.knownText; } },
  current:   { fill: 0x4a3b0c, edge: 0xf1c40f, name: '#ffffff', status: '#f1c40f' },
  available: { fill: 0x22313f, edge: 0x5dade2, name: '#ffffff', status: '#d6eaf8' },
  locked:    { fill: 0x1a1a1a, edge: 0x555555, name: '#888888', status: '#888888' },
};

Object.assign(UIScene.prototype, {

  // Make the research panel: the lines, one box per tech, and a strip at the
  // bottom that tells about the tech under the mouse.
  makeResearchPanel(barY) {
    const width = VIEW_WIDTH - 16;
    const height = 440;
    const panel = this.makePanelFrame(barY, width, height, 'RESEARCH');
    this.researchPanel = panel;
    const colony = this.colony;

    // Top right: what's being researched.
    panel.header = this.add.text(width - 10, 6, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
    }).setOrigin(1, 0);
    panel.container.add(panel.header);

    // All the techs, and where each one's box goes.
    const keys = Object.keys(TECHS);
    const boxAt = (key) => ({
      x: TREE.left + TECHS[key].col * TREE.colGap,
      y: TREE.top + TECHS[key].row * TREE.rowGap,
    });

    // The lines first, so the boxes cover their ends. Each one goes down from
    // a needed tech, across just above the row of the tech that needs it, and
    // down into that box.
    const lines = this.add.graphics();
    lines.lineStyle(2, 0x777777);
    for (const key of keys) {
      const to = boxAt(key);
      const toX = to.x + TREE.boxWidth / 2;
      const midY = to.y - (TREE.rowGap - TREE.boxHeight) / 2;
      for (const need of TECHS[key].needs || []) {
        if (!keys.includes(need)) {
          continue;
        }
        const from = boxAt(need);
        const fromX = from.x + TREE.boxWidth / 2;
        lines.beginPath();
        lines.moveTo(fromX, from.y + TREE.boxHeight);
        lines.lineTo(fromX, midY);
        lines.lineTo(toX, midY);
        lines.lineTo(toX, to.y);
        lines.strokePath();
      }
    }
    panel.container.add(lines);

    // One box per tech: its name, how it stands, and a progress bar. The
    // colors and words are filled in by refreshResearchPanel.
    panel.boxes = keys.map((key) => {
      const at = boxAt(key);
      const background = this.add.rectangle(at.x, at.y, TREE.boxWidth, TREE.boxHeight, 0x000000)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      const name = this.add.text(at.x + 8, at.y + 6, TECHS[key].name, {
        fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
      });
      const status = this.add.text(at.x + 8, at.y + 25, '', {
        fontFamily: 'Arial', fontSize: '11px', fixedWidth: TREE.boxWidth - 16,
      });
      const barTop = at.y + TREE.boxHeight - 11;
      const barBack = this.add.rectangle(at.x + 8, barTop, TREE.boxWidth - 16, 5, 0x000000, 0.5).setOrigin(0, 0);
      const bar = this.add.rectangle(at.x + 8, barTop, TREE.boxWidth - 16, 5, 0xf1c40f).setOrigin(0, 0);
      background.on('pointerdown', (pointer) => {
        if (pointer.leftButtonDown()) {
          this.clickTech(key);
        }
      });
      background.on('pointerover', () => this.showTechDetails(key));
      background.on('pointerout', () => this.showTechDetails(null));
      panel.container.add([background, name, status, barBack, bar]);
      return { key, background, name, status, barBack, bar };
    });

    // The strip at the bottom: about the tech under the mouse.
    panel.container.add(this.add.rectangle(10, height - 118, width - 20, 1, 0x555555).setOrigin(0, 0));
    panel.detailTitle = this.add.text(12, height - 108, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#f1c40f', fontStyle: 'bold',
    });
    panel.detailText = this.add.text(12, height - 84, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#dddddd', lineSpacing: 3,
      wordWrap: { width: width - 24 },
    });
    panel.container.add([panel.detailTitle, panel.detailText]);
    this.showTechDetails(null);

    // Keep it up to date: progress, new knowledge, and a new day (a year
    // lock may have opened).
    for (const key of ['research', 'known', 'date']) {
      this.listen(key, () => this.refreshResearchPanel());
    }
    return panel;
  },

  // Fill in every box (only while the panel is open).
  refreshResearchPanel() {
    const panel = this.researchPanel;
    if (!panel || !panel.container.visible) {
      return;
    }
    const colony = this.colony;
    for (const box of panel.boxes) {
      const tech = TECHS[box.key];
      const state = colony.techState(box.key);
      const colors = TECH_COLORS[state];
      const done = Math.floor(colony.researchDone(box.key));
      box.background.setFillStyle(colors.fill).setStrokeStyle(state === 'current' ? 3 : 1.5, colors.edge);
      box.name.setColor(colors.name);
      let status;
      if (state === 'known') {
        // Who knows it (see research.js): it's lost if they all die.
        const knowers = colony.knowersOf(box.key);
        status = knowers.length === 1 ? 'Known by ' + knowers[0].name + ' only' : 'Known by ' + knowers.length;
      } else if (state === 'current') {
        status = 'Researching   ' + done + ' / ' + tech.cost;
      } else if (state === 'available') {
        status = done > 0 ? done + ' / ' + tech.cost + ' · click to go on' : tech.cost + ' points · click to start';
      } else {
        status = colony.techLock(box.key);
      }
      box.status.setText(status).setColor(colors.status);
      // The progress bar: while it's researched, or once it has been started.
      const showBar = state === 'current' || (state !== 'known' && done > 0);
      box.barBack.setVisible(showBar);
      box.bar.setVisible(showBar);
      box.bar.scaleX = Math.min(1, done / tech.cost);
    }
    const key = colony.researchCurrent;
    const project = key
      ? 'Researching: ' + TECHS[key].name + '   ' + Math.floor(colony.researchDone(key)) + ' / ' + TECHS[key].cost
      : 'Nothing being researched: click a blue box';
    const tables = colony.researchTables().length;
    panel.header.setText(project + '   ·   ' + (tables > 0
      ? 'Research tables: ' + tables
      : 'No research table: build one (B)'));
    panel.header.setColor(tables > 0 ? '#ffffff' : '#ff9f43');
  },

  // A tech box was clicked: research it, or say why not.
  clickTech(key) {
    const state = this.colony.techState(key);
    if (state === 'current') {
      this.showNote('Already researching this');
      return;
    }
    const note = this.colony.setResearch(key);   // (null if it worked)
    if (note) {
      this.showNote(note);
    }
  },

  // The strip at the bottom: about one tech (or, with null, how the tree works).
  showTechDetails(key) {
    const panel = this.researchPanel;
    if (!key) {
      panel.detailTitle.setText('The research tree');
      panel.detailText.setText(
        'Green: someone in your village knows it (lost if they all die).   Blue: you can research it (click to start).   Grey: not yet.\n' +
        'Villagers with nothing else to do research at a research table (Build panel, B). ' +
        'More tables, more researchers at once.\n' +
        'Point at a box to read about it. T or Esc closes the tree.');
      return;
    }
    const tech = TECHS[key];
    const lines = [tech.text];
    const unlocks = this.colony.techUnlocks(key);
    if (unlocks.length > 0) {
      lines.push('Unlocks: ' + unlocks.join(', ') + '.');
    }
    if (tech.does) {
      lines.push(tech.does + '.');
    }
    if (tech.later) {
      lines.push('Coming later: ' + tech.later + '.');
    }
    const locks = [];
    if (tech.needs && tech.needs.length > 0) {
      locks.push('needs ' + tech.needs.map((need) => TECHS[need].name).join(' and '));
    }
    if (tech.fromYear !== undefined) {
      locks.push('from ' + formatYear(tech.fromYear));
    }
    if (locks.length > 0) {
      const text = locks.join(', ');
      lines.push(text.charAt(0).toUpperCase() + text.slice(1) + '.');   // "Needs Writing, from 1450 AD."
    }
    // Who knows it, in the title (names when there are only a few).
    const knowers = this.colony.knowersOf(key);
    const known = knowers.length === 0 ? ''
      : '   ·   known by ' + (knowers.length <= 3 ? knowers.map((v) => v.name).join(', ') : knowers.length + ' villagers');
    // How many written copies the village has (see RECORDS).
    const copies = this.colony.recordCopies(key);
    const written = copies === 0 ? '' : '   ·   ' + copies + ' written ' + (copies === 1 ? 'copy' : 'copies');
    panel.detailTitle.setText(tech.name + '   ·   ' + tech.cost + ' points' + known + written);
    panel.detailText.setText(lines.join('\n'));
  },
});
