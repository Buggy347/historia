// research-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The research tree (T, or Research on the bottom bar): one tab per era that
//  has techs (see "era" in TECHS), and in it one box per tech, joined by lines
//  to the techs it needs, like a focus tree. Click a blue box to research it.
//  A tree bigger than the window scrolls with the mouse wheel (Shift: sideways).
//  A panel of the bottom bar. Methods of the UI scene.

// The panel's layout, in pixels: the tabs' row (tabsY), the tree's window
// (from areaTop down to areaBottom pixels above the panel's bottom), and the
// boxes in it: the first one "pad" in from the corner, then colGap and rowGap
// apart. scrollStep: how far one turn of the mouse wheel scrolls.
const TREE = { tabsY: 28, areaTop: 58, areaBottom: 122, pad: 12, boxWidth: 170, boxHeight: 72,
  colGap: 190, rowGap: 92, scrollStep: 46 };

// The year a tech arrived in a place: its fromYear (when it was first made),
// or else its knownFrom there (see placeValue). null: no year there.
function techYear(key, place) {
  const tech = TECHS[key];
  const year = tech.fromYear !== undefined ? placeValue(tech.fromYear, place) : placeValue(tech.knownFrom, place);
  return typeof year === 'number' ? year : null;
}

// The era tab a tech is in, in a place: the era of the year it arrived there
// (so Smithing is Prehistory in Gaul, but Early Modern in North America,
// where iron came with the Europeans). With no year: its "era", or the first.
function techEra(key, place) {
  const year = techYear(key, place);
  if (year !== null) {
    return eraOfYear(place, year);
  }
  return ERAS[TECHS[key].era] ? TECHS[key].era : Object.keys(ERAS)[0];
}

// The colors of a box for each state of its tech (see techState in research.js).
const TECH_COLORS = {
  known:     { fill: 0x165a4c, get edge() { return COLORS.knownEdge; }, name: '#ffffff', get status() { return COLORS.knownText; } },
  current:   { fill: 0x4c3e24, edge: 0xf9c22b, name: '#ffffff', status: '#f9c22b' },
  available: { fill: 0x323353, edge: 0x4d9be6, name: '#ffffff', status: '#ffffff' },
  locked:    { fill: 0x2e222f, edge: 0x625565, name: '#7f708a', status: '#7f708a' },
};

Object.assign(UIScene.prototype, {

  // Make the research panel: the lines, one box per tech, and a strip at the
  // bottom that tells about the tech under the mouse.
  makeResearchPanel(barY) {
    const width = panelArea().full;    // over the villager list
    const height = panelArea().tall;   // (taller at the bigger UI sizes)
    const panel = this.makePanelFrame(barY, width, height, 'RESEARCH');
    this.researchPanel = panel;
    // Open a tab by its era key (used by screenshot mode, shots.js).
    panel.showTab = (era) => {
      if (panel.tabButtons[era]) {
        this.showResearchTab(era);
      }
    };
    const colony = this.colony;

    // Top right: what's being researched.
    panel.header = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    panel.container.add(panel.header);

    // (A tech with no year here and no good "era" goes in the first tab: say so.)
    const place = colony.placeKey;
    for (const key of colony.techsHere().filter((k) => techYear(k, place) === null && !ERAS[TECHS[k].era])) {
      console.warn('TECHS.' + key + ': no year in ' + place + ', and era "' + TECHS[key].era + '" is not a key of ERAS');
    }

    // The tree's window (in pixels inside the panel), where the boxes show.
    panel.treeArea = { x: 10, y: TREE.areaTop, width: width - 20, height: height - TREE.areaBottom - 4 - TREE.areaTop };
    panel.scrollX = 0;
    panel.scrollY = 0;

    // The tree: its lines and boxes in their own container, cut to the
    // window by a mask, so it can scroll. (Phaser only masks a container
    // that isn't inside another one, so it isn't in the panel's container:
    // it's shown and hidden with the panel, see refreshResearchPanel.)
    panel.tree = this.add.container(0, 0).setVisible(false).setDepth(THEME.depth.panel);
    const maskShape = this.make.graphics({}, false);
    maskShape.fillStyle(0xffffff).fillRect(panel.area.x + panel.treeArea.x, panel.area.y + panel.treeArea.y,
      panel.treeArea.width, panel.treeArea.height);
    panel.tree.setMask(maskShape.createGeometryMask());

    // The lines (drawn for the tab showing, see showResearchTab), under the boxes.
    panel.lines = this.add.graphics();
    panel.tree.add(panel.lines);

    // One box per tech of this place (only the open tab's show, where layoutResearchTab
    // puts them): its name, how it stands, and a progress bar, in a small
    // container of its own. The colors and words are filled in by
    // refreshResearchPanel. (A box scrolled out of the window can't be
    // clicked or pointed at: masks don't stop the mouse, see inResearchWindow.)
    panel.boxes = colony.techsHere().map((key) => {
      const background = this.add.rectangle(0, 0, TREE.boxWidth, TREE.boxHeight, 0x2e222f)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      const name = uiText(this, 8, 6, TECHS[key].name, 'body', { fontStyle: 'bold' });
      const status = uiText(this, 8, 25, '', 'tiny', { fixedWidth: TREE.boxWidth - 16 });
      const barTop = TREE.boxHeight - 11;
      const barBack = this.add.rectangle(8, barTop, TREE.boxWidth - 16, 5, 0x2e222f, 0.5).setOrigin(0, 0);
      const bar = this.add.rectangle(8, barTop, TREE.boxWidth - 16, 5, 0xf9c22b).setOrigin(0, 0);
      background.on('pointerdown', (pointer) => {
        const at = viewPoint(pointer);
        if (pointer.leftButtonDown() && this.inResearchWindow(at.x, at.y)) {
          this.clickTech(key);
        }
      });
      background.on('pointermove', (pointer) => {
        const at = viewPoint(pointer);
        this.showTechDetails(this.inResearchWindow(at.x, at.y) ? key : null);
      });
      background.on('pointerout', () => this.showTechDetails(null));
      const container = this.add.container(0, 0, [background, name, status, barBack, bar]);
      panel.tree.add(container);
      return { key, era: techEra(key, place), container, background, name, status, barBack, bar };
    });
    panel.layout = {};   // where each box of the open tab is: { key: { col, row } }

    // The tabs: one per era that has techs, in the order of ERAS, with how
    // many of its techs the village knows ("Classical 2/2"). In their own
    // container above the tree, so a box scrolled under them can't catch
    // their clicks. A note on the right when the tab is bigger than the window.
    panel.tabs = this.add.container(panel.area.x, panel.area.y).setVisible(false).setDepth(THEME.depth.panel);
    panel.tabButtons = {};
    for (const era of Object.keys(ERAS).filter((e) => panel.boxes.some((b) => b.era === e))) {
      const button = uiButton(this, 0, TREE.tabsY, '', () => this.showResearchTab(era));
      panel.tabButtons[era] = button;
      panel.tabs.add(button);
      button.badge = uiBadge(this, 0, TREE.tabsY + 2);   // something to pick there (see refreshResearchTabs)
      panel.tabs.add(button.badge);
    }
    panel.tabLine = uiTabLine(this, panel.tabs, THEME.paint.tabOn.text);   // (they look like tabs, see uiTabs)
    panel.scrollNote = uiText(this, width - 10, TREE.tabsY + 4, 'Mouse wheel: scroll (Shift: sideways)', 'tiny')
      .setOrigin(1, 0);
    panel.tabs.add(panel.scrollNote);
    panel.tab = null;
    panel.wasOpen = false;

    // The strip at the bottom: about the tech under the mouse.
    panel.container.add(this.add.rectangle(10, height - 118, width - 20, 1, colorNumber(THEME.paint.normal.bg)).setOrigin(0, 0));
    panel.detailTitle = uiText(this, 12, height - 108, '', 'big', { color: THEME.color.title, fontStyle: 'bold' });
    panel.detailText = uiText(this, 12, height - 84, '', 'body', {
      color: THEME.color.soft, lineSpacing: 3, wordWrap: { width: width - 24 },
    });
    panel.container.add([panel.detailTitle, panel.detailText]);
    this.showTechDetails(null);

    // Keep it up to date: progress, new knowledge, a new day (a year lock
    // may have opened), and effects (they can make research faster).
    for (const key of ['research', 'known', 'date', 'effects', 'researchSlots']) {
      this.listen(key, () => this.refreshResearchPanel());
    }
    // The mouse wheel over the tree scrolls it (Shift + wheel: sideways).
    this.addWheelTarget((x, y) => this.isOverResearchTree(x, y), (dx, dy, pointer) => {
      const sideways = pointer.event && pointer.event.shiftKey;
      this.scrollResearchTree(sideways ? dy : dx, sideways ? 0 : dy);
    }, 10);
    return panel;
  },

  // The words for the dot on the Research button (see "badge" in
  // BOTTOM_PANELS): there's room for a project, and something to pick.
  // null: no dot.
  researchBadge() {
    if (!this.colony.hasFreeProject()) {
      return null;
    }
    const count = this.colony.availableTechs().length;
    return count === 0 ? null
      : (this.colony.activeProjects().length > 0 ? 'Room for a second research project: ' : 'Nothing is being researched: ') + count + (count === 1 ? ' tech' : ' techs') + ' to pick from';
  },

  // Fill in every box (only while the panel is open). The tree and tabs
  // show and hide with the panel; opening it shows the tab of this era.
  refreshResearchPanel() {
    const panel = this.researchPanel;
    if (!panel) {
      return;
    }
    const open = panel.container.visible;
    panel.tree.setVisible(open);
    panel.tabs.setVisible(open);
    if (!open) {
      panel.wasOpen = false;
      return;
    }
    if (!panel.wasOpen) {
      panel.wasOpen = true;
      this.showResearchTab(this.defaultResearchTab());
    }
    this.refreshResearchTabs();
    const colony = this.colony;
    for (const box of panel.boxes) {
      const tech = TECHS[box.key];
      const state = colony.techState(box.key);
      const colors = TECH_COLORS[state];
      const done = Math.floor(colony.researchDone(box.key));
      box.background.setFillStyle(colors.fill).setStrokeStyle(state === 'current' ? 3 : 1.5, colors.edge);
      box.name.setColor(colors.name);
      const cost = colony.researchCost(box.key);
      const early = cost > tech.cost;   // (ahead of its time: it costs more, see researchCost)
      const boost = colony.researchBoost(box.key).times;   // (an effect going on: "2× speed")
      let status;
      if (state === 'known') {
        // Who knows it (see research.js): it's lost if they all die.
        const knowers = colony.knowersOf(box.key);
        status = knowers.length === 1 ? 'Known by ' + knowers[0].name + ' only' : 'Known by ' + knowers.length;
      } else if (state === 'current') {
        status = 'Researching   ' + done + ' / ' + cost + (boost > 1 ? '   ' + boost + '×' : '');
      } else if (state === 'available') {
        status = (done > 0 ? done + ' / ' + cost : cost + ' points') +
          (boost > 1 ? ' · ' + boost + '× speed now' : done > 0 ? ' · click to go on' : ' · click to start');
      } else {
        status = colony.techLock(box.key);
      }
      if (early && (state === 'current' || state === 'available')) {
        status += '\nEarly research penalty +' + Math.round(colony.aheadOfTime(box.key) * 100) + '%';
      }
      box.status.setText(status).setColor(colors.status);
      // The progress bar: while it's researched, or once it has been started.
      const showBar = state === 'current' || (state !== 'known' && done > 0);
      box.barBack.setVisible(showBar);
      box.bar.setVisible(showBar);
      box.bar.scaleX = Math.min(1, done / cost);
    }
    const active = colony.activeProjects();
    const project = active.length === 0 ? 'Nothing being researched: click a blue box'
      : 'Researching: ' + active.map((key) => TECHS[key].name + ' ' + Math.floor(colony.researchDone(key)) + ' / ' +
        colony.researchCost(key)).join(', ') + (colony.hasFreeProject() ? ' (room for one more)' : '');
    const tables = colony.researchTables().length;
    fitText(panel.header, project + '   ·   ' + (tables > 0
      ? 'Research tables: ' + tables
      : 'No research table: build one (B)'), this.panelRight(panel) - 120);
    panel.header.setColor(tables > 0 ? THEME.color.text : COLORS.warning);
  },

  // Where a tech's box goes in the open tab's tree, in pixels (see layoutResearchTab).
  techBoxAt(key) {
    const spot = this.researchPanel.layout[key] || { col: 0, row: 0 };
    return { x: TREE.pad + spot.col * TREE.colGap, y: TREE.pad + spot.row * TREE.rowGap };
  },

  // Lay out one tab's boxes by themselves: { key: { col, row } }. A tech goes
  // one row below the techs it needs in this tab (row 0 if none), under the
  // first of them if that spot is free, else in the next free column. Along
  // a row they go left to right by the year they arrived (see techYear).
  layoutResearchTab(era) {
    const place = this.colony.placeKey;
    const keys = this.researchPanel.boxes.filter((box) => box.era === era).map((box) => box.key);
    const inTab = (key) => keys.includes(key);
    const rows = {};
    const rowOf = (key, seen) => {
      if (rows[key] === undefined) {
        const needs = seen.includes(key) ? [] : (TECHS[key].needs || []).filter(inTab);   // (a loop: on top)
        rows[key] = needs.length > 0 ? 1 + Math.max(...needs.map((need) => rowOf(need, [...seen, key]))) : 0;
      }
      return rows[key];
    };
    keys.forEach((key) => rowOf(key, []));
    const year = (key) => (techYear(key, place) === null ? Infinity : techYear(key, place));
    const order = [...keys].sort((a, b) => (year(a) - year(b)) || (keys.indexOf(a) - keys.indexOf(b)));
    const layout = {};
    const taken = {};
    const lastRow = Math.max(0, ...keys.map((key) => rows[key]));
    for (let row = 0; row <= lastRow; row++) {
      for (const key of order.filter((k) => rows[k] === row)) {
        const need = (TECHS[key].needs || []).find((n) => layout[n]);
        let col = need ? layout[need].col : 0;
        while (taken[col + ',' + row]) {
          col++;
        }
        taken[col + ',' + row] = true;
        layout[key] = { col: col, row: row };
      }
    }
    return layout;
  },

  // The tab to open: the era of this year, or the latest one before it that
  // has techs (or the first tab).
  defaultResearchTab() {
    const tabs = Object.keys(this.researchPanel.tabButtons);
    const order = Object.keys(ERAS);
    const now = order.indexOf(eraOfYear(this.colony.placeKey, this.colony.calendar.year));
    let best = tabs[0] || null;
    for (const era of tabs) {
      if (order.indexOf(era) <= now) {
        best = era;
      }
    }
    return best;
  },

  // Show one era's tab: its boxes and the lines between them (a tech needed
  // from another tab has no line: its details name it), scrolled to the top.
  showResearchTab(era) {
    const panel = this.researchPanel;
    panel.tab = era;
    panel.scrollX = 0;
    panel.scrollY = 0;
    const boxes = panel.boxes.filter((box) => box.era === era);
    panel.layout = this.layoutResearchTab(era);
    for (const box of panel.boxes) {
      const at = this.techBoxAt(box.key);
      box.container.setVisible(box.era === era).setPosition(at.x, at.y);
    }
    // Each line goes down from a needed tech, across just above the row of
    // the tech that needs it, and down into that box.
    const g = panel.lines;
    g.clear();
    g.lineStyle(2, 0x7f708a);
    for (const box of boxes) {
      const to = this.techBoxAt(box.key);
      const toX = to.x + TREE.boxWidth / 2;
      const midY = to.y - (TREE.rowGap - TREE.boxHeight) / 2;
      for (const need of TECHS[box.key].needs || []) {
        if (!panel.layout[need]) {
          continue;   // (in another tab)
        }
        const from = this.techBoxAt(need);
        const fromX = from.x + TREE.boxWidth / 2;
        g.beginPath();
        g.moveTo(fromX, from.y + TREE.boxHeight);
        g.lineTo(fromX, midY);
        g.lineTo(toX, midY);
        g.lineTo(toX, to.y);
        g.strokePath();
      }
    }
    // How big this tab's tree is, for scrolling.
    const at = boxes.map((box) => this.techBoxAt(box.key));
    panel.treeWidth = Math.max(0, ...at.map((p) => p.x)) + TREE.boxWidth + TREE.pad;
    panel.treeHeight = Math.max(0, ...at.map((p) => p.y)) + TREE.boxHeight + TREE.pad;
    this.placeResearchTree();
    this.refreshResearchTabs();
    this.showTechDetails(null);
  },

  // The tabs' words ("Classical 2/2": known of all), side by side, the open
  // one with yellow text and a line under it (like uiTabs); a dot on each tab
  // with a tech to pick, while there's room for a project; and the scroll
  // note when the tab is bigger than the window.
  refreshResearchTabs() {
    const panel = this.researchPanel;
    let x = 10;
    for (const [era, button] of Object.entries(panel.tabButtons)) {
      const keys = panel.boxes.filter((box) => box.era === era).map((box) => box.key);
      const known = keys.filter((key) => this.colony.techState(key) === 'known').length;
      button.setText(eraData(this.colony.placeKey, era).name + '  ' + known + '/' + keys.length).setX(x);
      button.badge.setX(x + button.width - 2)
        .setVisible(this.colony.hasFreeProject() && keys.some((key) => this.colony.techState(key) === 'available'));
      x += button.width + 6;
    }
    for (const [era, button] of Object.entries(panel.tabButtons)) {
      paintButton(button, era === panel.tab ? 'tabOn' : 'tab');
    }
    placeTabLine(panel.tabLine, panel.tabButtons[panel.tab] || null);
    const a = panel.treeArea;
    panel.scrollNote.setVisible(panel.treeWidth > a.width || panel.treeHeight > a.height);
  },

  // Scroll the tree by whole steps (dx sideways, dy up and down), never past
  // its edges, and put it in place.
  scrollResearchTree(dx, dy) {
    const panel = this.researchPanel;
    panel.scrollX += dx * TREE.scrollStep;
    panel.scrollY += dy * TREE.scrollStep;
    this.placeResearchTree();
  },

  // Put the tree where its scroll says. Boxes outside the window can't be
  // clicked (the mask hides them, but doesn't stop the mouse).
  placeResearchTree() {
    const panel = this.researchPanel;
    const a = panel.treeArea;
    panel.scrollX = Phaser.Math.Clamp(panel.scrollX, 0, Math.max(0, panel.treeWidth - a.width));
    panel.scrollY = Phaser.Math.Clamp(panel.scrollY, 0, Math.max(0, panel.treeHeight - a.height));
    panel.tree.setPosition(panel.area.x + a.x - panel.scrollX, panel.area.y + a.y - panel.scrollY);
    for (const box of panel.boxes) {
      const at = this.techBoxAt(box.key);
      const left = at.x - panel.scrollX;
      const top = at.y - panel.scrollY;
      box.background.input.enabled = left < a.width && left + TREE.boxWidth > 0 &&
        top < a.height && top + TREE.boxHeight > 0;
    }
  },

  // Is the screen position (x, y) in the tree's window?
  inResearchWindow(x, y) {
    const panel = this.researchPanel;
    const left = panel.area.x + panel.treeArea.x;
    const top = panel.area.y + panel.treeArea.y;
    return rectContains({ x: left, y: top, width: panel.treeArea.width, height: panel.treeArea.height }, x, y);
  },

  // ...and is the research panel open there? (The mouse wheel scrolls the tree.)
  isOverResearchTree(x, y) {
    return this.openPanel === 'research' && !!this.researchPanel && this.inResearchWindow(x, y);
  },

  // A tech box was clicked: research it, or say why not. With two projects
  // possible, clicking one being researched stops it.
  clickTech(key) {
    const state = this.colony.techState(key);
    if (state === 'current' && this.colony.researchSlots() > 1) {
      this.colony.stopResearch(key);
      this.showNote('Stopped researching ' + TECHS[key].name + ' (its points are kept)');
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
        'Point at a box to read about it. The tabs above are the eras (a blue dot: something to pick there). T or Esc closes the tree.');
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
      // (One from another era's tab says which tab: there's no line to it.)
      const place = this.colony.placeKey;
      locks.push('needs ' + tech.needs.map((need) => TECHS[need].name +
        (techEra(need, place) !== techEra(key, place) ? ' (' + eraData(place, techEra(need, place)).name + ' tab)' : ''))
        .join(' and '));
    }
    if (tech.fromYear !== undefined) {
      locks.push('from ' + formatYear(placeValue(tech.fromYear, this.colony.placeKey)));
    }
    if (locks.length > 0) {
      const text = locks.join(', ');
      lines.push(text.charAt(0).toUpperCase() + text.slice(1) + '.');   // "Needs Writing, from 1450 AD."
    }
    // Who knows it, in the title (names when there are only a few).
    const knowers = this.colony.knowersOf(key);
    // Ahead of its time here: why it costs more.
    const cost = knowers.length > 0 ? tech.cost : this.colony.researchCost(key);
    if (cost > tech.cost) {
      lines.push('Early research penalty: not common here until ' + formatYear(placeValue(tech.knownFrom, this.colony.placeKey)) +
        ', so it costs ' + cost + ' points, not ' + tech.cost + ' (less as the years pass).');
    }
    const known = knowers.length === 0 ? ''
      : '   ·   known by ' + (knowers.length <= 3 ? knowers.map((v) => v.name).join(', ') : knowers.length + ' villagers');
    // How many written copies the village has (see RECORDS).
    const copies = this.colony.recordCopies(key);
    const written = copies === 0 ? '' : '   ·   ' + copies + ' written ' + (copies === 1 ? 'copy' : 'copies');
    // An effect that makes it faster ("2× speed: Lessons of the plague").
    const boost = this.colony.researchBoost(key);
    const faster = boost.times > 1 && knowers.length === 0 ? '   ·   ' + boost.times + '× speed: ' + boost.name : '';
    panel.detailTitle.setText(tech.name + '   ·   ' + cost + ' points' + faster + known + written);
    panel.detailText.setText(lines.join('\n'));
  },
});
