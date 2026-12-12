// ui-scene.js - part of Historia (see DESIGN.md for how the files fit together).
//  The UI scene: everything that stays put on screen (counters, panel,
//  buttons, hover info, banners).

// ---------------------------------------------------------------------
//  THE UI SCENE - a see-through layer drawn on top of the game.
//  It has its own camera that never moves or zooms, so everything here
//  stays in the same place on screen, like a sticker on the camera lens.
// ---------------------------------------------------------------------
class UIScene extends Phaser.Scene {

  constructor() {
    super('UI');
  }

  create() {
    clickSounds(this);   // buttons click (see sound.js)
    const style = {
      fontFamily: 'Arial',
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    };

    // Night: a dark blue sheet over the whole map, under everything else on
    // this layer. How see-through it is follows the time of day (see sleep.js).
    this.nightShade = this.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, NIGHT.color)
      .setOrigin(0, 0).setAlpha(0).setDepth(-100);

    // Where and when the village is, top-left: its name, the place, and the
    // era of this year (it follows the calendar, see eraNow in calendar.js).
    const place = PLACES[this.registry.get('place')] || PLACES[DEFAULT_PLACE];
    const colony = this.scene.get('Colony');
    const placeText = this.add.text(8, 8, '', { ...style, fontSize: '14px' });
    const showPlace = () => placeText.setText(colony.villageName + ' · ' + place.name + ' · ' + colony.eraNow().name);
    showPlace();
    this.listen('date', showPlace);

    // The calendar date, just below. The colony writes a new 'date' in the
    // registry each new day, and we show it.
    const dateText = this.add.text(8, 34, this.registry.get('date'),
      { ...style, fontSize: '14px' });
    // In winter the date is light blue, as a reminder that nothing grows.
    const showDate = (value) => {
      dateText.setText(value);
      dateText.setColor(value.startsWith('Winter') ? '#8fd3ff' : '#ffffff');
    };
    showDate(this.registry.get('date'));
    this.listen('date', (parent, value) => showDate(value));

    // This year's harvest, below the date: green when good, red when bad.
    const harvestText = this.add.text(8, 60, '', { ...style, fontSize: '14px' });
    const showHarvest = (value) => {
      const names = { good: 'Good', normal: 'Normal', bad: 'Bad' };
      const colors = { good: COLORS.good, normal: '#ffffff', bad: COLORS.danger };
      harvestText.setText('Harvest: ' + names[value]).setColor(colors[value]);
    };
    showHarvest(this.registry.get('harvest'));
    this.listen('harvest', (parent, value) => showHarvest(value));

    // What the village is researching, below the harvest (see research.js).
    const researchText = this.add.text(8, 86, this.registry.get('research'), { ...style, fontSize: '14px' });
    this.listen('research', (parent, value) => researchText.setText(value));

    // How warm it is outdoors, below the research (see warmth.js). Light blue
    // when it's cold. Updated every frame (setText only redraws on a change).
    this.temperatureText = this.add.text(8, 112, '', { ...style, fontSize: '14px' });

    // The village's stability, below the temperature (see politics.js):
    // green when stable, red in unrest, with an arrow when it's rising or falling.
    const stabilityText = this.add.text(8, 138, '', { ...style, fontSize: '14px' });
    // Political power, below it, with how much it changes each day.
    const powerText = this.add.text(8, 164, '', { ...style, fontSize: '14px' });
    const showStability = (s) => {
      if (!s) return;
      const arrow = s.trend > 0 ? ' ↑' : s.trend < 0 ? ' ↓' : '';
      const colors = { stable: COLORS.good, uneasy: '#ffffff', unrest: COLORS.danger };
      stabilityText.setText('Stability: ' + s.value + ' (' + STABILITY.names[s.level] + ')' + arrow)
        .setColor(colors[s.level]);
      powerText.setText('Political power: ' + s.power + ' (' + (s.perDay >= 0 ? '+' : '') + s.perDay + '/day)');
    };
    showStability(this.registry.get('stability'));
    this.listen('stability', (parent, value) => showStability(value));

    // Effects going on, like a war nearby (see EFFECTS), below the
    // political power, in orange: one line each, with the days left.
    const effectsText = this.add.text(8, 190,this.registry.get('effects') || '',
      { ...style, fontSize: '14px', color: '#fbb954' });
    this.effectsText = effectsText;   // alerts stack below it (see alerts.js)
    this.listen('effects', (parent, value) => {
      effectsText.setText(value);
      this.layoutAlerts();
    });
    this.makeAlerts();

    // (The list of controls, CONTROLS in data/help.js, is the help screen: H,
    // or Esc, then Controls.)

    // Rectangles on screen that belong to the UI (the panel, the speed
    // buttons). Clicks inside them are ignored by the map. See isOverUI().
    this.uiAreas = [];

    this.makeVillagerPanel();
    // The mouse wheel over the villager list (or the Villagers table in the
    // bottom bar) scrolls it (the map doesn't zoom then, see input.js).
    this.input.on('wheel', (pointer, objectsUnderPointer, deltaX, deltaY) => {
      if (this.isOverVillagerList(pointer.x, pointer.y)) {
        this.scrollVillagerList(Math.sign(deltaY));
      } else if (this.isOverVillagerTable(pointer.x, pointer.y)) {
        this.scrollVillagerTable(Math.sign(deltaY));
      } else if (this.isOverChronicle(pointer.x, pointer.y)) {
        this.scrollChronicle(Math.sign(deltaY));
      }
    });
    this.makeInfoWindow();  // the villager info window (I), see villager-info.js
    this.makeSpeedControls();
    this.makeHoverInfo();
    this.makeTooltip();
    this.makeBanner();
    this.makeDevPanel();
    this.makeBottomBar();    // Villagers and Build (the Build panel explains build mode)
    this.makePauseMenu();
    this.makeHintBox();      // tutorial hints (see hints.js)

    // A short note at the top ("Game saved"), which fades away by itself.
    this.note = this.add.text(VIEW_WIDTH / 2, 104, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#000000cc', padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0).setVisible(false).setDepth(1001);   // above the pause menu

    // Keyboard keys outlive a scene restart (when a game is loaded), so
    // remove them when this scene shuts down.
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A banner the colony asked for before this UI existed ("Game loaded").
    const pending = this.colony.pendingEvent;
    if (pending) {
      this.showBanner(pending.title, pending.text, pending.final);
      this.colony.pendingEvent = null;
    }
  }

  // Listen for a change in the registry, and stop listening when this scene
  // shuts down. (The same helper as in the colony; see there why.)
  listen(key, fn) {
    this.registry.events.on('changedata-' + key, fn);
    this.events.once('shutdown', () => this.registry.events.off('changedata-' + key, fn));
  }

  // Show a short note at the top of the screen for 2 seconds, then fade it.
  showNote(text) {
    this.tweens.killTweensOf(this.note);
    this.note.setText(text).setAlpha(1).setVisible(true);
    this.tweens.add({
      targets: this.note,
      alpha: 0,
      delay: 1500,     // stay for 1.5 seconds...
      duration: 500,   // ...then fade out over half a second
      onComplete: () => this.note.setVisible(false),
    });
  }

  // ----- EVENT BANNER (middle of the screen) --------------------------
  // A box with a title, some text and an OK button, for events like the
  // harvest. It's hidden until showBanner() is called.
  makeBanner() {
    const width = 440;
    const height = 220;
    const x = VIEW_WIDTH / 2 - width / 2;
    const y = VIEW_HEIGHT / 2 - height / 2;

    // A container groups things so they can be shown and hidden together.
    // Positions inside it are measured from its top-left corner.
    this.banner = this.add.container(x, y);
    const box = this.add.rectangle(0, 0, width, height, 0x2e222f, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0xf9c22b)
      .setInteractive();   // so clicks on the box don't fall through to the map
    this.bannerBox = box;
    this.bannerTitle = this.add.text(width / 2, 20, '', {
      fontFamily: 'Georgia', fontSize: '24px', color: '#f9c22b', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.bannerText = this.add.text(width / 2, 62, '', {
      fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', align: 'center',
      wordWrap: { width: width - 40 },   // wrap long lines inside the box
    }).setOrigin(0.5, 0);
    const okButton = this.add.text(width / 2, height - 22, 'OK', {
      fontFamily: 'Arial', fontSize: '18px', color: '#2e222f', fontStyle: 'bold',
      backgroundColor: '#f9c22b', padding: { x: 24, y: 6 },
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    // OK: carry on at the speed from before the event.
    okButton.on('pointerdown', () => this.colony.setSpeed(this.colony.lastSpeed));
    this.bannerOk = okButton;
    this.banner.add([box, this.bannerTitle, this.bannerText, okButton]);

    // Some events ask a question instead ("Welcome" or "Turn away"): then
    // these two buttons show instead of OK. Clicking one does what it says,
    // then the game carries on, like OK.
    this.bannerChoices = [];
    this.bannerChoiceButtons = [0, 1].map((i) => {
      const button = this.add.text(width / 2 + (i === 0 ? -70 : 70), height - 22, '', {
        fontFamily: 'Arial', fontSize: '16px', color: '#2e222f', fontStyle: 'bold',
        backgroundColor: i === 0 ? '#1ebc73' : '#9babb2', padding: { x: 0, y: 7 },
        fixedWidth: 120, align: 'center',
      }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.chooseBanner(i));
      this.banner.add(button);
      return button;
    });

    // Banners that are waiting their turn (when two events happen at once).
    this.bannerQueue = [];
    this.banner.setVisible(false);

    // While the banner is showing, clicks on it are ignored by the map.
    this.bannerArea = { x: x, y: y, width: width, height: height, hidden: true };
    this.uiAreas.push(this.bannerArea);

    // As soon as the game runs again (OK, Space, or a speed button), the
    // banner goes away.
    this.listen('speed', (parent, value) => {
      if (value > 0) {
        this.hideBanner();
      }
    });
  }

  // Show a banner. "final" = the game is over: no OK button. "choices" (if
  // given) is a list of two buttons, like [{ label: 'Welcome', action: ... },
  // { label: 'Turn away', action: ... }], shown instead of OK. While a choice
  // is open, the game can't be unpaused (see colony.setSpeed): the player has
  // to pick one. If another banner is already showing, this one waits its
  // turn (except the final one, which shows straight away).
  showBanner(title, text, final, choices) {
    if (this.banner.visible && !final) {
      this.bannerQueue.push({ title: title, text: text, final: final, choices: choices });
      return;
    }
    if (final) {
      this.bannerQueue = [];   // nothing else matters once the village is gone
    }
    this.bannerTitle.setText(title);
    this.bannerText.setText(text);
    this.bannerChoices = choices || [];
    const asking = this.bannerChoices.length > 0;
    this.colony.choicePending = asking;
    this.bannerOk.setVisible(!final && !asking);
    this.bannerChoiceButtons.forEach((button, i) => {
      button.setVisible(asking && i < this.bannerChoices.length);
      if (asking && i < this.bannerChoices.length) {
        button.setText(this.bannerChoices[i].label);
      }
    });
    this.fitBanner();
    this.banner.setVisible(true);
    this.bannerArea.hidden = false;
  }

  // Make the banner tall enough for its text (220 at least), still in the
  // middle of the screen, with the buttons at its bottom.
  fitBanner() {
    const width = this.bannerBox.width;
    const height = Math.max(220, Math.ceil(62 + this.bannerText.height + 60));
    this.bannerBox.setSize(width, height);
    this.bannerOk.y = height - 22;
    for (const button of this.bannerChoiceButtons) {
      button.y = height - 22;
    }
    this.banner.y = VIEW_HEIGHT / 2 - height / 2;
    this.bannerArea.y = this.banner.y;
    this.bannerArea.height = height;
  }

  // A choice button was clicked: do what it says, then carry on (like OK).
  chooseBanner(i) {
    const choice = this.bannerChoices[i];
    if (!choice) {
      return;   // already answered (a very quick double-click)
    }
    this.colony.choicePending = false;   // the question is answered
    this.bannerChoices = [];
    choice.action();
    this.colony.setSpeed(this.colony.lastSpeed);
  }

  // The game runs again: hide the banner. If another banner is waiting its
  // turn, show that one now, and pause again until it has been read.
  hideBanner() {
    this.banner.setVisible(false);
    this.bannerArea.hidden = true;
    if (this.bannerQueue.length > 0) {
      const next = this.bannerQueue.shift();
      this.showBanner(next.title, next.text, next.final, next.choices);
      this.colony.setSpeed(0);
    }
  }

  // ----- HOVER INFO ---------------------------------------------------
  // A small label next to the mouse saying what's under it ("Tree",
  // "Ada: Chopping"...), and a thin white outline around that tile.
  makeHoverInfo() {
    this.hoverText = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff',
      backgroundColor: '#000000cc', padding: { x: 5, y: 3 },
    }).setVisible(false);

    // The outline lives in the COLONY scene, because it sits on the map and
    // has to move and zoom with the camera.
    this.hoverBox = this.colony.add.rectangle(0, 0, TILE_SIZE, TILE_SIZE)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xffffff, 0.7)
      .setVisible(false);
  }

  // Every frame: work out what the mouse is pointing at and show it.
  updateHoverInfo() {
    const pointer = this.input.activePointer;

    // Hide everything if the mouse has left the game, or is over the UI.
    if (!this.input.isOver || this.isOverUI(pointer.x, pointer.y)) {
      this.hoverText.setVisible(false);
      this.hoverBox.setVisible(false);
      return;
    }

    // Same trick as for clicks: ask the camera where the mouse is on the map.
    const world = this.colony.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tileX = Math.floor(world.x / TILE_SIZE);
    const tileY = Math.floor(world.y / TILE_SIZE);
    if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) {
      this.hoverText.setVisible(false);
      this.hoverBox.setVisible(false);
      return;
    }

    // Outline the tile.
    this.hoverBox.setPosition(tileX * TILE_SIZE, tileY * TILE_SIZE).setVisible(true);

    // The label goes just below-right of the mouse. Near the right or bottom
    // edge of the window it flips to the other side, so it never goes off screen.
    this.hoverText.setText(this.colony.describeSpot(world.x, world.y));
    this.placeNearPointer(this.hoverText, pointer);
  }

  // Put a label just below-right of the mouse. Near the right or bottom edge
  // of the window it flips to the other side, so it never goes off screen.
  placeNearPointer(label, pointer) {
    let x = pointer.x + 14;
    let y = pointer.y + 16;
    if (x + label.width > VIEW_WIDTH) {
      x = pointer.x - 8 - label.width;
    }
    if (y + label.height > VIEW_HEIGHT) {
      y = pointer.y - 8 - label.height;
    }
    label.setPosition(x, y).setVisible(true);
  }

  // ----- TOOLTIPS -----------------------------------------------------
  // A box of text next to the mouse while it's over a button (or other
  // thing on screen). addTooltip(thing, textFn): textFn is a function that
  // returns the text, so the numbers in it stay up to date while it shows.
  makeTooltip() {
    this.tooltip = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '12px', color: '#ffffff', lineSpacing: 3,
      backgroundColor: '#000000dd', padding: { x: 7, y: 5 },
    }).setVisible(false).setDepth(2000);
    this.tooltipFn = null;   // the text of the tooltip showing (null: none)
  }

  addTooltip(thing, textFn) {
    thing.setInteractive();   // (keeps its hand cursor if it already had one)
    thing.on('pointerover', () => { this.tooltipFn = textFn; });
    thing.on('pointerout', () => this.hideTooltip());
  }

  hideTooltip() {
    this.tooltipFn = null;
    this.tooltip.setVisible(false);
  }

  // Every frame: refresh the tooltip's text and follow the mouse.
  updateTooltip() {
    if (!this.tooltipFn) {
      return;
    }
    this.tooltip.setText(this.tooltipFn());
    this.placeNearPointer(this.tooltip, this.input.activePointer);
    this.hoverText.setVisible(false);   // no map label under it
  }

  // ----- SPEED CONTROLS (top-center) ----------------------------------
  // Five buttons: Pause, 1x, 2x, 3x, 10x. The current one is yellow.
  // (10x is for letting years go by: villagers grow up and grow old.)
  makeSpeedControls() {
    const choices = [
      { label: 'Pause', speed: 0 },
      { label: '1×', speed: 1 },
      { label: '2×', speed: 2 },
      { label: '3×', speed: 3 },
      { label: '10×', speed: 10 },
    ];
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff',
      backgroundColor: '#625565', padding: { x: 8, y: 4 },
    };

    // Make the buttons in a row first, then center the whole row.
    let x = 0;
    const y = 8;
    this.speedButtons = choices.map((choice) => {
      const button = this.add.text(x, y, choice.label, buttonStyle)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.colony.setSpeed(choice.speed));
      x += button.width + 4;   // the next button goes to the right of this one
      return { button: button, speed: choice.speed };
    });
    const rowWidth = x - 4;
    const startX = VIEW_WIDTH / 2 - rowWidth / 2;   // centered on screen
    for (const b of this.speedButtons) {
      b.button.x += startX;
    }
    this.uiAreas.push({ x: startX, y: y, width: rowWidth, height: this.speedButtons[0].button.height });

    // The Menu button (the same as pressing Esc), just left of the speed
    // buttons. Save, Load, Controls and Quit are in the menu.
    const menuButton = this.add.text(startX - 16, y, '≡ Menu', buttonStyle)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    menuButton.on('pointerdown', () => this.openMenu());
    this.uiAreas.push({ x: startX - 16 - menuButton.width, y: y, width: menuButton.width, height: menuButton.height });

    // A big "PAUSED" sign just below the buttons, shown only while paused.
    this.pausedText = this.add.text(VIEW_WIDTH / 2, y + 34, 'PAUSED   (Space to resume)', {
      fontFamily: 'Arial', fontSize: '18px', color: '#f9c22b', fontStyle: 'bold',
      backgroundColor: '#000000aa', padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0);   // anchor at its top-center

    // Whenever the colony changes the speed, update the buttons and sign.
    this.listen('speed', (parent, value) => this.showSpeed(value));
    this.showSpeed(this.registry.get('speed'));
  }

  // Highlight the button for the current speed, and show/hide "PAUSED".
  showSpeed(speed) {
    for (const b of this.speedButtons) {
      if (b.speed === speed) {
        b.button.setBackgroundColor('#f9c22b').setColor('#2e222f');   // yellow
      } else {
        b.button.setBackgroundColor('#625565').setColor('#ffffff');   // gray
      }
    }
    this.pausedText.setVisible(speed === 0);
  }

  // ----- VILLAGER PANEL (top-right) -----------------------------------
  // One row per villager: color dot, name, what they're doing, food bar,
  // and health bar. Click a row to select them and find them.
  // At most VILLAGER_LIST_ROWS rows show at once. With more villagers, the
  // list scrolls with the mouse wheel, and a line at the bottom says which
  // rows show ("1-12 of 20").
  makeVillagerPanel() {
    // The colony scene, so we can read its villagers and move its camera.
    this.colony = this.scene.get('Colony');
    const villagers = this.colony.villagers;

    const rowHeight = 40;
    this.rowHeight = rowHeight;
    const width = 200;
    const x = VIEW_WIDTH - width - 8;   // 8 pixels from the right edge
    const y = 8;                        // 8 pixels from the top
    const shown = Math.min(villagers.length, VILLAGER_LIST_ROWS);
    const scrolls = villagers.length > VILLAGER_LIST_ROWS;
    const footer = scrolls ? 18 : 0;    // room for the "1-12 of 20" line
    // The first row showing (kept when the panel is made again, if it still fits).
    this.villagerScroll = Phaser.Math.Clamp(this.villagerScroll || 0, 0, villagers.length - shown);
    // Remember where the panel is, so clicks on it can be ignored by the map.
    this.panel = { x: x, y: y, width: width, height: shown * rowHeight + 4 + footer };
    this.uiAreas.push(this.panel);

    // Everything in the panel goes in one container, so the whole panel can
    // be thrown away and made again when a villager dies.
    this.panelContainer = this.add.container(0, 0);

    // Dark see-through background. Making it interactive means clicks on
    // the panel "land" here instead of falling through to the map.
    this.panelContainer.add(this.add.rectangle(x, y, width, this.panel.height, 0x2e222f, 0.6)
      .setOrigin(0, 0)
      .setInteractive());

    // One row per villager (each in its own container, placed by
    // layoutVillagerRows).
    this.rows = villagers.map((villager) => this.makeRow(villager, x + 4, width - 8, rowHeight - 4));
    this.scrollText = null;
    if (scrolls) {
      this.scrollText = this.add.text(x + width / 2, y + shown * rowHeight + 5, '', {
        fontFamily: 'Arial', fontSize: '11px', color: '#9babb2',
      }).setOrigin(0.5, 0);
      this.panelContainer.add(this.scrollText);
    }
    this.layoutVillagerRows();
  }

  // Put the rows that show in their places, and hide the others.
  layoutVillagerRows() {
    const top = this.panel.y + 4;
    this.rows.forEach((row, i) => {
      const place = i - this.villagerScroll;   // 0 = the top row showing
      const showing = place >= 0 && place < VILLAGER_LIST_ROWS;
      // (Hidden rows also go far off screen, so they can't be clicked.)
      row.container.setVisible(showing).setY(showing ? top + place * this.rowHeight : -1000);
    });
    if (this.scrollText) {
      const last = Math.min(this.rows.length, this.villagerScroll + VILLAGER_LIST_ROWS);
      this.scrollText.setText((this.villagerScroll + 1) + '-' + last + ' of ' + this.rows.length +
        '   (mouse wheel to scroll)');
    }
  }

  // Scroll the list by "rows" (positive: down, negative: up).
  scrollVillagerList(rows) {
    const most = Math.max(0, this.rows.length - VILLAGER_LIST_ROWS);
    this.villagerScroll = Phaser.Math.Clamp(this.villagerScroll + rows, 0, most);
    this.layoutVillagerRows();
  }

  // Is the screen position (x, y) on the villager list?
  isOverVillagerList(x, y) {
    const p = this.panel;
    return !!p && x >= p.x && x <= p.x + p.width && y >= p.y && y <= p.y + p.height;
  }

  // Is it on the Villagers table in the bottom bar (while it's open)?
  isOverVillagerTable(x, y) {
    const a = this.panels && this.openPanel === 'villagers' ? this.panels.villagers.area : null;
    return !!a && x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height;
  }

  // Does the mouse wheel scroll a list here (instead of zooming the map)?
  wheelScrollsHere(x, y) {
    return this.isOverVillagerList(x, y) || this.isOverVillagerTable(x, y) || this.isOverChronicle(x, y);
  }

  // Throw the panel away and make it again (after someone has died, so the
  // panel only shows the living, numbered 1, 2... to match the number keys).
  rebuildVillagerPanel() {
    this.panelContainer.destroy();   // destroys everything inside it too
    this.uiAreas = this.uiAreas.filter((area) => area !== this.panel);
    this.makeVillagerPanel();
  }

  // Build one row of the panel, at x, in its own container (layoutVillagerRows
  // moves the container up and down). Returns the parts we update later.
  makeRow(villager, x, width, height) {
    const y = 0;   // inside the row's container
    // The row's background. Clicking it selects the villager and pans the
    // camera over to them.
    const background = this.add.rectangle(x, y, width, height, 0xffffff, 0.08)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    background.on('pointerdown', () => {
      this.colony.select(villager);
      this.colony.panTo(villager);
    });

    // Color dot and name.
    const dot = this.add.circle(x + 14, y + 18, 7, villager.color).setStrokeStyle(1, 0x313638);
    // The name starts with the number key that picks this villager ("1 Ada").
    const index = this.colony.villagers.indexOf(villager);
    const name = this.add.text(x + 28, y + 3, (index + 1) + ' ' + villager.name,   // (fixedWidth: a long name stops before the bars)
      { fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', fontStyle: 'bold', fixedWidth: width - 28 - 86 });

    // What they're doing (filled in by update()). fixedWidth cuts off long text.
    const status = this.add.text(x + 28, y + 22, '',
      { fontFamily: 'Arial', fontSize: '11px', color: '#c7dcd0', fixedWidth: width - 60 });

    // Two small bars, each with a small icon: food (an apple) on top, health
    // (a pink cross) below.
    const barX = x + width - 72;
    const icons = this.add.graphics();
    icons.fillStyle(0xea4f36, 1).fillCircle(barX - 8, y + 8, 3.5);       // apple
    icons.fillStyle(0x1ebc73, 1).fillRect(barX - 7, y + 3, 3, 2);        // its leaf
    icons.fillStyle(HEALTH_COLOR, 1);                                    // cross
    icons.fillRect(barX - 11, y + 18, 7, 3).fillRect(barX - 9, y + 16, 3, 7);
    const foodBack = this.add.rectangle(barX, y + 8, 44, 5, 0x2e222f, 0.8).setOrigin(0, 0.5);
    const foodBar = this.add.rectangle(barX, y + 8, 44, 5, 0x1ebc73).setOrigin(0, 0.5);
    const healthBack = this.add.rectangle(barX, y + 19, 44, 5, 0x2e222f, 0.8).setOrigin(0, 0.5);
    const healthBar = this.add.rectangle(barX, y + 19, 44, 5, HEALTH_COLOR).setOrigin(0, 0.5);

    // The hand button: drafts the villager (they stop working and fight; R
    // does the same). Red while drafted. Drafting also stops them, so there
    // is no separate Stop button any more.
    const bx = x + width - 24;
    const by = y + 4;
    const handButton = this.add.rectangle(bx, by, 20, 20, 0x625565)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    // The hand is drawn with shapes: four fingers, a palm and a thumb.
    const hand = this.add.graphics();
    hand.fillStyle(0xffffff, 1);
    hand.fillRect(bx + 5, by + 3, 2, 8).fillRect(bx + 8, by + 2, 2, 9)
        .fillRect(bx + 11, by + 2, 2, 9).fillRect(bx + 14, by + 4, 2, 7);
    hand.fillRoundedRect(bx + 5, by + 9, 11, 8, 3);
    hand.fillRect(bx + 3, by + 10, 3, 3);
    handButton.on('pointerdown', () => this.colony.toggleDraft(villager));

    // (Follow lives in the Villagers table in the bottom bar.)
    const container = this.add.container(0, 0, [background, dot, name, status, icons, foodBack,
                                                foodBar, healthBack, healthBar, handButton, hand]);
    this.panelContainer.add(container);

    return { villager, container, background, status, foodBar, healthBar, handButton };
  }

  // Is the screen position (x, y) on top of any UI (the villager panel or
  // the speed buttons)? The map uses this to ignore clicks on the UI.
  isOverUI(x, y) {
    if (!this.uiAreas) {
      return false;   // the UI hasn't been made yet
    }
    for (const a of this.uiAreas) {
      if (a.hidden) {
        continue;   // skip UI that isn't showing (like the hidden banner)
      }
      if (x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height) {
        return true;
      }
    }
    return this.isOverAlert(x, y);   // the alerts on the left (see alerts.js)
  }

  // Every frame: refresh each row with the villager's latest state.
  update() {
    if (!this.rows) {
      return;
    }
    this.nightShade.setAlpha(this.colony.nightDarkness());
    const outdoors = this.colony.outdoorTemperature();
    this.temperatureText.setText('Outdoors: ' + outdoors + ' °C' + (this.colony.isNight() ? ' (night)' : ''))
      .setColor(outdoors < COLD.comfortable ? '#8fd3ff' : '#ffffff');
    this.updateHoverInfo();
    this.updateTooltip();
    this.updateVillagersPanel();
    this.refreshPoliticsPanel();   // (every half second while it's open)
    this.updateInfoWindow();
    for (const row of this.rows) {
      const v = row.villager;
      const starving = this.colony.isStarving(v);

      // Status line, in red with "(starving)" added when they're starving.
      // (setText only redraws when the text changes. Changing a color always
      // redraws, so we only do it when "starving" actually flips.)
      // "+2" means two more orders are waiting in their queue.
      const queued = v.queue.length > 0 ? ' +' + v.queue.length : '';
      row.status.setText(v.task + queued + (starving ? ' (starving)' : '') + (v.sickness && !v.task.startsWith('Sick') ? ' (sick)' : ''));
      if (row.wasStarving !== starving) {
        row.status.setColor(starving ? COLORS.danger : '#c7dcd0');
        row.wasStarving = starving;
      }

      // Food bar: length and color, same as the bar on the map.
      row.foodBar.scaleX = v.food / 100;
      row.foodBar.setFillStyle(foodColor(v.food));
      row.healthBar.scaleX = v.health / 100;

      // A white outline around the selected villager's row.
      if (this.colony.selection.includes(v)) {
        row.background.setStrokeStyle(1, 0xffffff);
      } else {
        row.background.setStrokeStyle();   // no outline
      }

      // The hand button turns red while the villager is drafted.
      if (row.wasDrafted !== v.drafted) {
        row.handButton.setFillStyle(v.drafted ? 0xb33831 : 0x625565);
        row.wasDrafted = v.drafted;
      }
    }
  }
}


