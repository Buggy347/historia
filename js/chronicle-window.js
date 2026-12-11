// chronicle-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Chronicle panel (C, or Chronicle on the bottom bar): the summary of
//  the run at the top, then the village's story, newest first. The mouse
//  wheel scrolls it; Copy puts the whole chronicle on the clipboard. The
//  chronicle itself is the colony's (see chronicle.js). Methods of the UI scene.

// Where things go in the panel, in pixels.
const CHRONICLE_PANEL = { width: 760, listTop: 66, rowHeight: 17, dateX: 10, textX: 190, textChars: 92 };

Object.assign(UIScene.prototype, {

  // Make the panel: the summary, one text line per row, a scroll note, and Copy.
  makeChroniclePanel(barY) {
    const L = CHRONICLE_PANEL;
    const height = L.listTop + CHRONICLE.rows * L.rowHeight + 26;
    const panel = this.makePanelFrame(barY, L.width, height, 'CHRONICLE');
    this.chroniclePanel = panel;
    panel.scroll = 0;   // how many of the newest entries are scrolled past

    panel.summary = this.add.text(10, 24, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff', lineSpacing: 3,
    });
    panel.container.add(panel.summary);

    const dateStyle = { fontFamily: 'Arial', fontSize: '12px', color: '#999999' };
    const textStyle = { fontFamily: 'Arial', fontSize: '12px', color: '#dddddd' };
    panel.rows = [];
    for (let i = 0; i < CHRONICLE.rows; i++) {
      const y = L.listTop + i * L.rowHeight;
      const row = { date: this.add.text(L.dateX, y, '', dateStyle), text: this.add.text(L.textX, y, '', textStyle) };
      panel.container.add([row.date, row.text]);
      panel.rows.push(row);
    }
    panel.scrollText = this.add.text(L.width / 2, height - 20, '', dateStyle).setOrigin(0.5, 0);
    panel.container.add(panel.scrollText);

    // Copy: the whole chronicle as plain text (see chronicleText).
    const copy = this.add.text(L.width - 10, 5, 'Copy', {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#444444', padding: { x: 10, y: 3 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    copy.on('pointerdown', () => this.copyChronicle());
    panel.container.add(copy);

    // A new entry while the panel is open: show it.
    this.listen('chronicleCount', () => this.refreshChroniclePanel());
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
    const most = Math.max(0, entries.length - CHRONICLE.rows);
    panel.scroll = Phaser.Math.Clamp(panel.scroll, 0, most);
    const cut = (text) => (text.length > CHRONICLE_PANEL.textChars ? text.slice(0, CHRONICLE_PANEL.textChars - 1) + '…' : text);
    panel.rows.forEach((row, i) => {
      const e = entries[entries.length - 1 - panel.scroll - i];   // newest first
      row.date.setText(e ? e.date : '');
      row.text.setText(e ? cut(e.title + (e.text ? ': ' + e.text : '')) : '');
    });
    panel.scrollText.setText(entries.length > CHRONICLE.rows
      ? 'Entries ' + (panel.scroll + 1) + '-' + Math.min(entries.length, panel.scroll + CHRONICLE.rows)
        + ' of ' + entries.length + '   (mouse wheel to scroll)'
      : entries.length + (entries.length === 1 ? ' entry' : ' entries'));
  },

  // The mouse wheel over the open panel: scroll back in time (down) or forward (up).
  scrollChronicle(rows) {
    this.chroniclePanel.scroll += rows;
    this.refreshChroniclePanel();
  },

  // Is the screen position (x, y) on the Chronicle panel (while it's open)?
  isOverChronicle(x, y) {
    const a = this.openPanel === 'chronicle' && this.chroniclePanel ? this.chroniclePanel.area : null;
    return !!a && x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height;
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
