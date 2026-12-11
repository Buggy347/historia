// pause-menu.js - part of Historia (see DESIGN.md for how the files fit together).
//  The pause menu (Esc, or the Menu button): Resume, Save, Load, Controls,
//  Quit to start screen. Methods of the UI scene.

// The Controls page shows CONTROLS (data/help.js); H opens it directly.
const CONTROLS_ROW = 20;   // the height of one row

// The list of save slots to load from (one button each, see SAVE_SLOTS),
// used by the pause menu and the start screen. Empty or broken slots are
// grey. Clicking one calls onPick with its key ('manual', 'auto1'...).
const LOAD_ROW_HEIGHT = 56;
function makeLoadList(scene, cx, top, onPick) {
  const list = scene.add.container(0, 0);
  const slots = saveSlotInfo();
  const newest = Math.max(...slots.map((s) => s.savedAt));
  slots.forEach((slot, i) => {
    const name = slot.name + (slot.ok && slot.savedAt > 0 && slot.savedAt === newest ? '  (newest)' : '')
      + (slot.ok ? '  ·  ' + formatSize(slot.size) : '');
    const b = scene.add.text(cx, top + i * LOAD_ROW_HEIGHT, name + '\n' + slot.text, {
      fontFamily: 'Arial', fontSize: '14px', align: 'center',
      color: slot.ok ? '#ffffff' : '#777777',
      backgroundColor: slot.ok ? '#444444' : '#2a2a2a',
      padding: { x: 0, y: 6 }, fixedWidth: 360,
    }).setOrigin(0.5, 0);
    if (slot.ok) {
      b.setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => onPick(slot.key));
    }
    list.add(b);
  });
  return list;
}

Object.assign(UIScene.prototype, {

  // Build the menu once (hidden). It has three "pages" that take turns:
  // the main buttons, the list of controls, and "are you sure?" for Quit.
  makePauseMenu() {
    this.menuOpen = false;
    const width = 460;
    const height = Math.max(480, 70 + CONTROLS_ROW * (CONTROLS.length + 1) + 56);
    const x = VIEW_WIDTH / 2 - width / 2;
    const y = VIEW_HEIGHT / 2 - height / 2;

    // Everything in one container, drawn on top of all other UI.
    this.menu = this.add.container(0, 0).setDepth(1000).setVisible(false);

    // A dark see-through layer over the whole screen. It's interactive, so
    // clicks land on it and never reach the buttons or the map behind it.
    const shade = this.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 0x000000, 0.55)
      .setOrigin(0, 0)
      .setInteractive();
    const box = this.add.rectangle(x, y, width, height, 0x1e1a14, 0.97)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0xf1c40f);
    this.menuTitle = this.add.text(VIEW_WIDTH / 2, y + 22, '', {
      fontFamily: 'Georgia', fontSize: '26px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.menu.add([shade, box, this.menuTitle]);

    // A menu button: same width for all, text centered.
    const button = (bx, by, label, action) => {
      const b = this.add.text(bx, by, label, {
        fontFamily: 'Arial', fontSize: '17px', color: '#ffffff', fontStyle: 'bold',
        backgroundColor: '#444444', padding: { x: 0, y: 7 },
        fixedWidth: 210, align: 'center',
      }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      b.on('pointerdown', action);
      return b;
    };
    const cx = VIEW_WIDTH / 2;
    const colony = this.colony;

    // Page 1: the main buttons.
    const main = this.add.container(0, 0);
    main.add([
      button(cx, y + 80, 'Resume', () => this.closeMenu()),
      button(cx, y + 128, 'Save', () => { colony.saveGame(); this.updateSaveSize(); }),
      button(cx, y + 176, 'Load', () => this.showMenuPage('load')),
      button(cx, y + 224, 'Controls', () => this.showMenuPage('controls')),
      button(cx, y + 272, 'Settings', () => this.showMenuPage('settings')),
      button(cx, y + 320, 'Quit to start screen', () => this.showMenuPage('quit')),
    ]);
    // How much room the saves take (see updateSaveSize), and a warning
    // when the last Save failed.
    this.saveSizeLine = this.add.text(cx, y + 378, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#aaaaaa', align: 'center',
    }).setOrigin(0.5, 0);
    main.add(this.saveSizeLine);

    // Page 2: the controls, as a table (a header, then one row per key).
    const controls = this.add.container(0, 0);
    const keyX = x + 24;
    const actionX = x + 190;
    const rowH = CONTROLS_ROW;
    const headStyle = { fontFamily: 'Arial', fontSize: '12px', color: '#999999', fontStyle: 'bold' };
    controls.add([
      this.add.text(keyX, y + 62, 'KEY', headStyle),
      this.add.text(actionX, y + 62, 'WHAT IT DOES', headStyle),
    ]);
    CONTROLS.forEach(([key, what], i) => {
      const ry = y + 82 + i * rowH;
      if (i % 2 === 0) {
        controls.add(this.add.rectangle(x + 12, ry - 2, width - 24, rowH, 0xffffff, 0.06).setOrigin(0, 0));
      }
      controls.add([
        this.add.text(keyX, ry + 2, key, { fontFamily: 'Arial', fontSize: '13px', color: '#f1c40f', fontStyle: 'bold' }),
        this.add.text(actionX, ry + 2, what, { fontFamily: 'Arial', fontSize: '13px', color: '#ffffff' }),
      ]);
    });
    // Back: to the main page, or (when H opened the help) out of the menu.
    controls.add(button(cx, y + 82 + CONTROLS.length * rowH + 10, 'Back', () => {
      if (this.helpOnly) {
        this.closeMenu();
      } else {
        this.showMenuPage('main');
      }
    }));

    // Page 3: are you sure you want to quit?
    const quit = this.add.container(0, 0);
    quit.add([
      this.add.text(cx, y + 90,
        'Go back to the start screen?\n\nAnything you haven\'t saved\nwill be lost.', {
          fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', align: 'center',
        }).setOrigin(0.5, 0),
      button(cx, y + 220, 'Quit', () => this.quitToStart()),
      button(cx, y + 268, 'Cancel', () => this.showMenuPage('main')),
    ]);

    // Page 4: Load, a list of the save slots. It's filled each time it's
    // shown, since the saves change while playing.
    const load = this.add.container(0, 0);
    this.fillLoadPage = () => {
      load.removeAll(true);
      load.add(makeLoadList(this, cx, y + 80, (key) => colony.loadGame(key)));
      load.add(button(cx, y + 80 + SAVE_SLOTS.length * LOAD_ROW_HEIGHT + 14, 'Back', () => this.showMenuPage('main')));
    };

    // Page 5: Settings (volumes, UI size...; see settings-menu.js).
    const settings = makeSettingsPage(this, cx, y + 80, () => this.showMenuPage('main'), true);

    this.menu.add([main, controls, quit, load, settings]);
    this.menuPages = { main: main, controls: controls, quit: quit, load: load, settings: settings };
    this.menuTitles = { main: 'PAUSED', controls: 'Controls', quit: 'Quit?', load: 'Load', settings: 'Settings' };

    // While the menu is open, its dark layer covers the whole screen, so the
    // map ignores clicks and hover info hides (see isOverUI).
    this.menuArea = { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT, hidden: true };
    this.uiAreas.push(this.menuArea);
  },

  // Show one page of the menu: 'main', 'controls', 'quit', 'load' or 'settings'.
  showMenuPage(name) {
    if (name === 'load') {
      this.fillLoadPage();
    }
    if (name === 'main') {
      this.updateSaveSize();
    }
    if (name !== 'controls') {
      this.helpOnly = false;
    }
    this.menuPage = name;
    for (const key of Object.keys(this.menuPages)) {
      this.menuPages[key].setVisible(key === name);
    }
    this.menuTitle.setText(this.menuTitles[name]);
  },

  // The line under the main buttons: how much room the saves take, in red
  // when nearly full or when the last Save failed.
  updateSaveSize() {
    const warn = this.saveFailed || savesNearlyFull();
    this.saveSizeLine.setText((this.saveFailed ? 'Could not save! The browser refused (its storage may be full).\nYour earlier save is still there.\n' : '')
      + saveSizeText() + (savesNearlyFull() ? ' (nearly full)' : ''));
    this.saveSizeLine.setColor(warn ? COLORS.danger : '#aaaaaa');
  },

  // Open the menu and pause the game. We remember the speed it had, so
  // Resume puts it back exactly (still paused if it was paused already).
  openMenu() {
    if (this.menuOpen) {
      return;
    }
    this.menuOpen = true;
    this.speedBeforeMenu = this.colony.speed;
    this.colony.setSpeed(0);
    playSound(this, 'open');
    this.showMenuPage('main');
    this.menu.setVisible(true);
    this.menuArea.hidden = false;
  },

  // Close the menu and carry on at the speed from before.
  closeMenu() {
    if (!this.menuOpen) {
      return;
    }
    this.menuOpen = false;
    this.menu.setVisible(false);
    this.menuArea.hidden = true;
    this.colony.setSpeed(this.speedBeforeMenu);
  },

  // H: the help screen (the Controls page of the menu, game paused). H again
  // (or Back) closes it; from another menu page it switches to the help.
  toggleHelp() {
    if (this.menuOpen && this.menuPage === 'controls') {
      if (this.helpOnly) {
        this.closeMenu();
      } else {
        this.showMenuPage('main');
      }
      return;
    }
    const opening = !this.menuOpen;
    this.openMenu();
    this.showMenuPage('controls');
    this.helpOnly = opening;
  },

  // Quit: stop the colony (it cleans up after itself) and go back to the
  // start screen. scene.start('Start') also stops this UI scene.
  quitToStart() {
    this.scene.stop('Colony');
    this.scene.start('Start');
  },
});
