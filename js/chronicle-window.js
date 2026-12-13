// chronicle-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Chronicle panel (C, or Chronicle on the bottom bar): the summary of
//  the run at the top, then the village's story, newest first. The mouse
//  wheel scrolls it; pointing at an entry shows all of it; Copy puts the
//  whole chronicle on the clipboard. The chronicle itself is the colony's
//  (see chronicle.js). Methods of the UI scene.

// Where things go in the panel, in pixels. (Its width and height come from
// the UI size, and it shows as many rows as fit.)
const CHRONICLE_PANEL = { listTop: 66, rowHeight: 17, dateX: 10, textX: 190 };

Object.assign(UIScene.prototype, {

  // Make the panel: the summary, one text line per row, a scroll note, and Copy.
  makeChroniclePanel(barY) {
    const L = CHRONICLE_PANEL;
    const width = panelArea().full;    // over the villager list
    const height = panelArea().tall;
    const panel = this.makePanelFrame(barY, width, height, 'CHRONICLE');
    this.chroniclePanel = panel;
    panel.scroll = 0;   // how many of the newest entries are scrolled past
    panel.rowCount = Math.floor((height - L.listTop - 26) / L.rowHeight);
    panel.textWidth = width - L.textX - 10;   // longer entries are cut ("…")

    panel.summary = uiText(this, 10, 24, '', 'small', { color: THEME.color.text, lineSpacing: 3 });
    panel.container.add(panel.summary);

    // One row per line: the date and the entry. Pointing at a row shows the
    // whole entry (see refreshChroniclePanel for row.entry).
    panel.rows = [];
    for (let i = 0; i < panel.rowCount; i++) {
      const y = L.listTop + i * L.rowHeight;
      const row = {
        date: uiText(this, L.dateX, y, '', 'small', { color: THEME.color.dim }),
        text: uiText(this, L.textX, y, '', 'small'),
        hover: this.add.zone(L.dateX, y, width - 20, L.rowHeight).setOrigin(0, 0),
        entry: null,
      };
      this.addTooltip(row.hover, () => (row.entry
        ? row.entry.date + '\n' + row.entry.title + (row.entry.text ? ': ' + row.entry.text : '') : ''));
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
    const entries = colony.chronicle;
    const most = Math.max(0, entries.length - panel.rowCount);
    panel.scroll = Phaser.Math.Clamp(panel.scroll, 0, most);
    panel.rows.forEach((row, i) => {
      const e = entries[entries.length - 1 - panel.scroll - i] || null;   // newest first
      row.entry = e;
      row.date.setText(e ? e.date : '');
      fitText(row.text, e ? e.title + (e.text ? ': ' + e.text : '') : '', panel.textWidth);
    });
    panel.scrollText.setText(entries.length > panel.rowCount
      ? 'Entries ' + scrollLabel(panel.scroll, panel.rowCount, entries.length)
      : entries.length + (entries.length === 1 ? ' entry' : ' entries'));
  },

  // The mouse wheel over the open panel: scroll back in time (down) or forward (up).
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
