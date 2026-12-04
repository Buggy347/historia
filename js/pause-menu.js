// pause-menu.js - part of Historia (see DESIGN.md for how the files fit together).
//  The pause menu (Esc, or the Menu button): Resume, Save, Load, Controls,
//  Quit to start screen. Methods of the UI scene.

Object.assign(UIScene.prototype, {

  // Build the menu once (hidden). It has three "pages" that take turns:
  // the main buttons, the list of controls, and "are you sure?" for Quit.
  makePauseMenu() {
    this.menuOpen = false;
    const width = 320;
    const height = 360;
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
      button(cx, y + 128, 'Save', () => colony.saveGame()),
      button(cx, y + 176, 'Load', () => colony.loadGame()),
      button(cx, y + 224, 'Controls', () => this.showMenuPage('controls')),
      button(cx, y + 272, 'Quit to start screen', () => this.showMenuPage('quit')),
    ]);

    // Page 2: the controls (this used to be the hint at the bottom-left).
    const controls = this.add.container(0, 0);
    controls.add([
      this.add.text(x + 24, y + 70,
        'Arrows / WASD:  move the camera\n' +
        'Mouse wheel:  zoom\n' +
        'Left-click:  select a villager\n' +
        'Right-click:  order (walk, chop, harvest)\n' +
        'Shift + right-click:  queue an order\n' +
        '1 / 2 / 3:  find a villager\n' +
        'Space:  pause / carry on\n' +
        'B:  build mode (walls)\n' +
        'G:  gather mode (mark trees, bushes)\n' +
        'Z:  stockpile areas\n' +
        'Esc:  this menu\n' +
        '`:  dev tools', {
          fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', lineSpacing: 3,
        }),
      button(cx, y + 316, 'Back', () => this.showMenuPage('main')),
    ]);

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

    this.menu.add([main, controls, quit]);
    this.menuPages = { main: main, controls: controls, quit: quit };
    this.menuTitles = { main: 'PAUSED', controls: 'Controls', quit: 'Quit?' };

    // While the menu is open, its dark layer covers the whole screen, so the
    // map ignores clicks and hover info hides (see isOverUI).
    this.menuArea = { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT, hidden: true };
    this.uiAreas.push(this.menuArea);
  },

  // Show one page of the menu: 'main', 'controls' or 'quit'.
  showMenuPage(name) {
    for (const key of Object.keys(this.menuPages)) {
      this.menuPages[key].setVisible(key === name);
    }
    this.menuTitle.setText(this.menuTitles[name]);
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

  // Quit: stop the colony (it cleans up after itself) and go back to the
  // start screen. scene.start('Start') also stops this UI scene.
  quitToStart() {
    this.scene.stop('Colony');
    this.scene.start('Start');
  },
});
