// hints.js - part of Historia (see DESIGN.md for how the files fit together).
//  Tutorial hints: a small box at the top that pops up the first time you do
//  something (HINTS in data/help.js). It sits in the bottom-right corner,
//  above the bottom bar, and moves out of the way of open panels (layoutHint). Each hint shows once; what was seen is
//  kept in the browser (options.hintsSeen), apart from save games. Hints can
//  be turned off in Settings. Methods of the UI scene.

// width: of the box in the corner. When a tall panel (Research, Chronicle)
// leaves no room above it, the box goes to the top instead, wider (so it
// takes fewer lines): wideWidth fits between the status lines on the left
// and the villager list; topY is just under the top bar.
const HINT_BOX = { width: 300, wideWidth: 380, margin: 8, topY: TOP_BAR_HEIGHT + 6 };

Object.assign(UIScene.prototype, {

  // Build the hint box once (hidden), and show the welcome hint.
  makeHintBox() {
    const width = HINT_BOX.width;
    const x = VIEW_WIDTH / 2 - width / 2;
    this.hintBox = this.add.container(x, 0).setDepth(900).setVisible(false);
    this.hintBg = this.add.rectangle(0, 0, width, 60, 0x2e222f, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xf9c22b)
      .setInteractive();   // clicks on it don't fall through to the map
    const title = this.add.text(10, 6, 'HINT', {
      fontFamily: 'Arial', fontSize: '11px', color: '#f9c22b', fontStyle: 'bold',
    });
    this.hintText = this.add.text(10, 20, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
      wordWrap: { width: width - 20 },
    });
    const link = (text, action) => {
      const t = this.add.text(0, 4, text, {
        fontFamily: 'Arial', fontSize: '11px', color: '#9babb2', fontStyle: 'bold',
      }).setInteractive({ useHandCursor: true });
      t.on('pointerdown', action);
      t.on('pointerover', () => t.setColor('#ffffff'));
      t.on('pointerout', () => t.setColor('#9babb2'));
      return t;
    };
    this.hintClose = link('Got it ✕', () => this.closeHint());
    this.hintOff = link('No more hints', () => {
      setOption('hints', false);
      this.closeHint();
      this.showNote('Hints off (turn them back on in Settings)');
    });
    this.hintBox.add([this.hintBg, title, this.hintText, this.hintClose, this.hintOff]);

    this.hintArea = { x: x, y: 0, width: width, height: 60, hidden: true };
    this.uiAreas.push(this.hintArea);

    this.time.delayedCall(1200, () => this.showHint('start'));
  },

  // Something happened ("on", see HINTS): show the first hint for it that
  // hasn't been seen yet. Does nothing when hints are off.
  showHint(on) {
    if (!this.hintBox || !options.hints) {
      return;
    }
    const seen = options.hintsSeen || [];
    const hint = HINTS.find((h) => h.on === on && !seen.includes(h.id)
      && (!h.after || seen.includes(h.after)));
    if (!hint) {
      return;
    }
    setOption('hintsSeen', seen.concat(hint.id));
    this.hintText.setText(hint.text);
    this.hintArea.hidden = false;
    this.hintBox.setVisible(true);
    this.layoutHint();
    this.hintBox.setAlpha(0);
    this.tweens.add({ targets: this.hintBox, alpha: 1, duration: 250 });
  },

  // Place the box: bottom right, above the bottom bar; above an open panel
  // that reaches that far right; at the top (HINT_BOX.topY, centred) when
  // the panel is too tall to fit it above. Runs when a hint shows, a panel
  // opens or closes, or a panel changes height.
  layoutHint() {
    if (!this.hintBox || !this.hintBox.visible) {
      return;
    }
    const m = HINT_BOX.margin;
    let height = this.sizeHint(HINT_BOX.width);
    let x = VIEW_WIDTH - m - HINT_BOX.width;
    let bottom = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - m;
    const panel = this.openPanel && this.panels[this.openPanel];
    if (panel && panel.area.x + panel.area.width > x) {
      bottom = panel.area.y - m;
    }
    let y = bottom - height;
    // Too high: it would run into the villager list (its bottom, or
    // a third of the screen when the list is long). Go to the top, wider.
    const listBottom = this.panel ? Math.min(this.panel.y + this.panel.height, VIEW_HEIGHT / 3) : 140;
    if (y < listBottom + m) {
      height = this.sizeHint(HINT_BOX.wideWidth);
      x = VIEW_WIDTH / 2 - HINT_BOX.wideWidth / 2;
      y = HINT_BOX.topY;
    }
    this.hintBox.setPosition(x, y);
    this.hintArea.x = x;
    this.hintArea.y = y;
  },

  // Make the box this wide (the text wraps to fit) and as tall as its
  // text. Returns the height.
  sizeHint(width) {
    this.hintText.setWordWrapWidth(width - 20);
    const height = this.hintText.y + this.hintText.height + 7;
    this.hintBg.setSize(width, height);
    this.hintBg.input.hitArea.setSize(width, height);
    this.hintClose.setX(width - this.hintClose.width - 8);
    this.hintOff.setX(this.hintClose.x - this.hintOff.width - 14);
    this.hintArea.width = width;
    this.hintArea.height = height;
    return height;
  },

  // Hide the hint box.
  closeHint() {
    this.hintBox.setVisible(false);
    this.hintArea.hidden = true;
  },
});

// Show every hint again from the start (Settings, dev tools).
function resetHints() {
  setOption('hintsSeen', []);
  setOption('hints', true);
}
