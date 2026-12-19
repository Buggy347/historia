// pause-menu.js - part of Historia (see DESIGN.md for how the files fit together).
//  The pause menu (Esc, or the Menu button): Resume, Save, Load, Controls,
//  Settings, Quit to start screen. One window (uiModal) with a page for
//  each; the window fits the page showing. Methods of the UI scene.

// The menu's layout, in pixels inside its window: its width, where pages
// start (under the title), the room under them, the gap between stacked
// things, and the width of the big buttons.
const MENU = { width: 460, top: 70, bottom: 24, gap: 14, buttonWidth: 210 };

// The Controls page shows CONTROLS (data/help.js); H opens it directly.
// A screen too short for all of them shows some, and the mouse wheel scrolls.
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
    const b = uiButton(scene, cx, top + i * LOAD_ROW_HEIGHT, name + '\n' + slot.text, () => onPick(slot.key),
      { size: 'big', bold: false, pad: { x: 0, y: 6 }, width: 360, origin: [0.5, 0], paint: slot.ok ? 'normal' : 'locked' });
    if (!slot.ok) {
      b.disableInteractive();
    }
    list.add(b);
  });
  return list;
}

// Put things one under the other, centred on cx, from y down, "gap" apart
// (their origin is set to their top centre). Returns the y under the last.
function stackCentred(items, cx, y, gap) {
  for (const item of items) {
    item.setOrigin(0.5, 0).setPosition(cx, y);
    y += item.height + gap;
  }
  return y - gap;
}

Object.assign(UIScene.prototype, {

  // Build the menu once (hidden). Its pages take turns: main, controls,
  // quit ("are you sure?"), load and settings.
  makePauseMenu() {
    this.menuOpen = false;
    // A window in the middle over a dark layer that catches every click
    // (ui-kit.js), drawn on top of all other UI. Pages go in its container.
    const win = uiModal(this, { width: MENU.width, title: '', depth: THEME.depth.menu });
    this.menuWindow = win;
    this.menu = win.layer.setVisible(false);
    this.menuTitle = win.title;
    const cx = MENU.width / 2;
    const colony = this.colony;
    // A menu button: the same width for all, text centred.
    const button = (label, action) => uiButton(this, 0, 0, label, action,
      { size: 'large', textSize: 'heading', pad: { x: 0, y: 7 }, width: MENU.buttonWidth });

    // How tall each page is (from the window's top), for fitting the window.
    this.menuPageBottom = {};

    // Page 1: the main buttons, and under them how much room the saves take
    // (see updateSaveSize), with a warning when the last Save failed.
    const main = this.add.container(0, 0);
    this.saveSizeLine = uiText(this, 0, 0, '', 'body', { color: THEME.color.dim, align: 'center' });
    const mainItems = [
      button('Resume', () => this.closeMenu()),
      button('Save', () => { colony.saveGame(); this.updateSaveSize(); }),
      button('Load', () => this.showMenuPage('load')),
      button('Controls', () => this.showMenuPage('controls')),
      button('Settings', () => this.showMenuPage('settings')),
      button('Quit to start screen', () => this.showMenuPage('quit')),
    ];
    stackCentred(mainItems, cx, MENU.top + 10, MENU.gap);
    main.add([...mainItems, this.saveSizeLine]);
    this.menuPageBottom.main = () => stackCentred([this.saveSizeLine], cx,
      mainItems[mainItems.length - 1].y + mainItems[mainItems.length - 1].height + 24, 0);

    // Page 2: the controls, as a table (a header, then one row per key).
    const controls = this.makeControlsPage(button);

    // Page 3: are you sure you want to quit?
    const quit = this.add.container(0, 0);
    const quitItems = [
      uiText(this, 0, 0, 'Go back to the start screen?\n\nAnything you haven\'t saved\nwill be lost.', 'large', { align: 'center' }),
      button('Quit', () => this.quitToStart()),
      button('Cancel', () => this.showMenuPage('main')),
    ];
    const quitBottom = stackCentred(quitItems, cx, MENU.top + 20, MENU.gap);
    quitItems[1].y += 16;   // (a little more room under the question)
    quitItems[2].y += 16;
    quit.add(quitItems);
    this.menuPageBottom.quit = () => quitBottom + 16;

    // Page 4: Load, a list of the save slots. It's filled each time it's
    // shown, since the saves change while playing.
    const load = this.add.container(0, 0);
    let loadBottom = MENU.top;
    this.fillLoadPage = () => {
      load.removeAll(true);
      const list = makeLoadList(this, cx, MENU.top + 10, (key) => colony.loadGame(key));
      const back = button('Back', () => this.showMenuPage('main'));
      loadBottom = stackCentred([back], cx, MENU.top + 10 + SAVE_SLOTS.length * LOAD_ROW_HEIGHT + 8, 0);
      load.add([list, back]);
    };
    this.menuPageBottom.load = () => loadBottom;

    // Page 5: Settings (volumes, UI size...; see settings-menu.js).
    const settings = makeSettingsPage(this, cx, MENU.top + 10, () => this.showMenuPage('main'), true);
    this.menuPageBottom.settings = () => MENU.top + 10 + settings.pageHeight;

    win.container.add([main, controls, quit, load, settings]);
    this.menuPages = { main: main, controls: controls, quit: quit, load: load, settings: settings };
    this.menuTitles = { main: 'PAUSED', controls: 'Controls', quit: 'Quit?', load: 'Load', settings: 'Settings' };

    // While the menu is open, its dark layer covers the whole screen, so the
    // map ignores clicks and hover info hides (see isOverUI).
    this.menuArea = { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT, hidden: true };
    this.uiAreas.push(this.menuArea);
  },

  // The Controls page: KEY and WHAT IT DOES, one row per entry of CONTROLS,
  // then Back. The window is as wide as the longest line needs. As many rows
  // show as the screen has room for; with more, the mouse wheel scrolls them
  // and a line says which show.
  makeControlsPage(button) {
    const page = this.add.container(0, 0);
    const keyX = 24;
    const head = { color: THEME.color.dim, fontStyle: 'bold' };
    const keys = CONTROLS.map(([key]) => uiText(this, keyX, 2, key, 'body', { color: THEME.color.title, fontStyle: 'bold' }));
    const whats = CONTROLS.map(([, what]) => uiText(this, 0, 2, what, 'body'));
    const actionX = keyX + Math.max(...keys.map((t) => t.width)) + 30;
    const width = Math.min(VIEW_WIDTH - 16, Math.max(MENU.width, actionX + Math.max(...whats.map((t) => t.width)) + 24));
    this.controlsWidth = width;
    page.add([
      uiText(this, keyX, MENU.top - 8, 'KEY', 'small', head),
      uiText(this, actionX, MENU.top - 8, 'WHAT IT DOES', 'small', head),
    ]);
    const rowsTop = MENU.top + 12;
    // Room for rows: the screen, less the title and header, the scroll
    // line, Back and the room under it.
    const room = VIEW_HEIGHT - 16 - rowsTop - 18 - 10 - 34 - MENU.bottom;
    const shown = Math.min(CONTROLS.length, Math.floor(room / CONTROLS_ROW));
    this.controlsShown = shown;
    this.controlsScroll = 0;
    this.controlsRows = CONTROLS.map((entry, i) => {
      const row = this.add.container(0, 0);
      if (i % 2 === 0) {
        row.add(this.add.rectangle(12, -2, width - 24, CONTROLS_ROW, 0xffffff, 0.06).setOrigin(0, 0));
      }
      row.add([keys[i], whats[i].setX(actionX)]);
      page.add(row);
      return row;
    });
    const bottom = rowsTop + shown * CONTROLS_ROW;
    this.controlsScrollText = uiText(this, width / 2, bottom + 2, '', 'tiny').setOrigin(0.5, 0)
      .setVisible(CONTROLS.length > shown);
    // Back: to the main page, or (when H opened the help) out of the menu.
    const back = button('Back', () => {
      if (this.helpOnly) {
        this.closeMenu();
      } else {
        this.showMenuPage('main');
      }
    });
    const backBottom = stackCentred([back], width / 2, bottom + (CONTROLS.length > shown ? 28 : 10), 0);
    page.add([this.controlsScrollText, back]);
    this.menuPageBottom.controls = () => backBottom;
    this.layoutControls();
    // The mouse wheel over the menu scrolls the controls (when they don't all fit).
    this.addWheelTarget(() => this.menuOpen && this.menuPage === 'controls' && CONTROLS.length > shown,
      (dx, dy) => this.scrollControls(dy), 110);
    return page;
  },

  // Put the control rows that show in their places, and hide the others.
  layoutControls() {
    const rowsTop = MENU.top + 12;
    this.controlsRows.forEach((row, i) => {
      const place = i - this.controlsScroll;
      const showing = place >= 0 && place < this.controlsShown;
      row.setVisible(showing).setY(showing ? rowsTop + place * CONTROLS_ROW : -1000);
    });
    this.controlsScrollText.setText(scrollLabel(this.controlsScroll, this.controlsShown, CONTROLS.length));
  },

  // Scroll the controls by "rows" (positive: down).
  scrollControls(rows) {
    const most = Math.max(0, CONTROLS.length - this.controlsShown);
    this.controlsScroll = Phaser.Math.Clamp(this.controlsScroll + rows, 0, most);
    this.layoutControls();
  },

  // Show one page of the menu: 'main', 'controls', 'quit', 'load' or
  // 'settings'. The window fits it.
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
    this.menuWindow.fit(this.menuPageBottom[name]() + MENU.bottom, name === 'controls' ? this.controlsWidth : MENU.width);
  },

  // The line under the main buttons: how much room the saves take, in red
  // when nearly full or when the last Save failed. (The window grows with it.)
  updateSaveSize() {
    const warn = this.saveFailed || savesNearlyFull();
    this.saveSizeLine.setText((this.saveFailed ? 'Could not save! The browser refused (its storage may be full).\nYour earlier save is still there.\n' : '')
      + saveSizeText() + (savesNearlyFull() ? ' (nearly full)' : ''));
    this.saveSizeLine.setColor(warn ? COLORS.danger : THEME.color.dim);
    if (this.menuPage === 'main' && this.menuOpen) {
      this.menuWindow.fit(this.menuPageBottom.main() + MENU.bottom);
    }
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
