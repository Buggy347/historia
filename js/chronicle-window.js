// chronicle-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Chronicle panel (C, or Chronicle on the bottom bar): the summary of
//  the run at the top, filter buttons (one per kind of entry, see
//  CHRONICLE.kinds) and Newest / Oldest first, then the village's story,
//  dated and told in the voice of each entry's era (see data/chronicle.js).
//  The mouse wheel scrolls it; pointing at an entry shows all of it (the
//  exact date, the banner's words and numbers, the choice made); Copy puts
//  the whole chronicle on the clipboard, as the chronicler's sentences. The chronicle itself is the
//  colony's (see chronicle.js). Methods of the UI scene.

// Where things go in the panel, in pixels. (Its width and height come from
// the UI size, and it shows as many rows as fit.)
const CHRONICLE_PANEL = { filtersY: 62, rowHeight: 17, dateX: 10, textX: 190 };

Object.assign(UIScene.prototype, {

  // Make the panel: the summary, the filters, one text line per row, a
  // scroll note, and Copy.
  makeChroniclePanel(barY) {
    const L = CHRONICLE_PANEL;
    const width = panelArea().full;    // over the villager list
    const height = panelArea().tall;
    const panel = this.makePanelFrame(barY, width, height, 'CHRONICLE');
    this.chroniclePanel = panel;
    panel.scroll = 0;            // how many entries are scrolled past
    panel.filter = 'all';        // 'all', or a key of CHRONICLE.kinds
    panel.newestFirst = true;
    panel.textWidth = width - L.textX - 10;   // longer entries are cut ("…")

    panel.summary = uiText(this, 10, 24, '', 'small', { color: THEME.color.text, lineSpacing: 3, plain: true });
    panel.container.add(panel.summary);

    // The order (right) and the filters (left of it; the row wraps if needed).
    const order = uiButton(this, width - 10, L.filtersY, '', () => {
      panel.newestFirst = !panel.newestFirst;
      showOrder();
      panel.scroll = 0;
      this.refreshChroniclePanel();
    }, { size: 'tab', origin: [1, 0] });
    const showOrder = () => order.setText(panel.newestFirst ? 'Newest first' : 'Oldest first');
    showOrder();
    const kinds = ['all', ...Object.keys(CHRONICLE.kinds)];
    const pickFilter = (i) => {
      filters.select(i);
      panel.filter = kinds[i];
      panel.scroll = 0;
      this.refreshChroniclePanel();
    };
    const filters = uiTabs(this, panel.container, 10, L.filtersY, kinds.map((k) => (k === 'all' ? 'All' : CHRONICLE.kinds[k])),
      pickFilter, { size: 'tab', width: width - 20 - 130 });
    filters.select(0);
    panel.container.add(order);
    // (Screenshots: "chronicle:people".)
    panel.showTab = (name) => kinds.includes(name) && pickFilter(kinds.indexOf(name));
    const listTop = L.filtersY + filters.height + 8;
    panel.rowCount = Math.floor((height - listTop - 26) / L.rowHeight);

    // One row per line: the chronicler's date and words. Pointing at a row
    // shows the whole entry (see refreshChroniclePanel for row.entry).
    // (plain: the chronicler's words stay as written.)
    panel.rows = [];
    for (let i = 0; i < panel.rowCount; i++) {
      const y = listTop + i * L.rowHeight;
      const row = {
        date: uiText(this, L.dateX, y, '', 'small', { color: THEME.color.dim, plain: true }),
        text: uiText(this, L.textX, y, '', 'small', { plain: true }),
        hover: this.add.zone(L.dateX, y, width - 20, L.rowHeight).setOrigin(0, 0),
        entry: null,
      };
      this.addTooltip(row.hover, () => (row.entry ? this.colony.chronicleDetails(row.entry) : ''), true);
      panel.container.add([row.date, row.text, row.hover]);
      panel.rows.push(row);
    }
    panel.scrollText = uiText(this, width / 2, height - 20, '', 'small', { color: THEME.color.dim }).setOrigin(0.5, 0);
    panel.container.add(panel.scrollText);

    // Copy: the whole chronicle as plain text (see chronicleText).
    const copy = uiButton(this, this.panelRight(panel), 5, 'Copy', () => this.copyChronicle(),
      { textSize: 'small', pad: { x: 10, y: 3 }, origin: [1, 0] });
    panel.container.add(copy);

    // A new entry while the panel is open: show it. The mouse wheel scrolls.
    this.listen('chronicleCount', () => this.refreshChroniclePanel());
    this.addWheelTarget((x, y) => this.openPanel === 'chronicle' && rectContains(panel.area, x, y),
      (dx, dy) => this.scrollChronicle(dy), 10);
    return panel;
  },

  // Fill the panel (only while it's open).
  refreshChroniclePanel() {
    const panel = this.chroniclePanel;
    const colony = this.colony;
    if (!panel || this.openPanel !== 'chronicle' || !colony.chronicle) {
      return;
    }
    panel.summary.setText(colony.chronicleSummary().join('\n'));
    // The entries of the kind picked (a copy; the chronicle keeps its order).
    const entries = panel.filter === 'all' ? colony.chronicle : colony.chronicle.filter((e) => e.kind === panel.filter);
    const most = Math.max(0, entries.length - panel.rowCount);
    panel.scroll = Phaser.Math.Clamp(panel.scroll, 0, most);
    panel.rows.forEach((row, i) => {
      const at = panel.newestFirst ? entries.length - 1 - panel.scroll - i : panel.scroll + i;
      const e = entries[at] || null;
      row.entry = e;
      row.date.setText(e ? colony.chronicleDate(e) : '');
      fitText(row.text, e ? e.line : '', panel.textWidth);
    });
    panel.scrollText.setText(entries.length > panel.rowCount
      ? 'Entries ' + scrollLabel(panel.scroll, panel.rowCount, entries.length)
      : entries.length === 0 ? 'No entries of this kind yet'
      : entries.length + (entries.length === 1 ? ' entry' : ' entries'));
  },

  // The mouse wheel over the open panel: down shows further down the list
  // (older entries when newest are first), up the other way.
  scrollChronicle(rows) {
    this.chroniclePanel.scroll += rows;
    this.refreshChroniclePanel();
  },

  // Put the whole chronicle on the clipboard. (The newer way first; if the
  // browser doesn't allow it, the older way with a hidden text box.)
  copyChronicle() {
    const text = this.colony.chronicleText();
    const oldWay = () => {
      const box = document.createElement('textarea');
      box.value = text;
      document.body.appendChild(box);
      box.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      box.remove();
      this.showNote(ok ? 'Chronicle copied' : 'Copy failed');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => this.showNote('Chronicle copied'), oldWay);
    } else {
      oldWay();
    }
  },
});
