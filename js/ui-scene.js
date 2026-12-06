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
    const style = {
      fontFamily: 'Arial',
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    };

    // The counters have extra room on the left for an item icon, the same
    // shape as the stacks in the stockpile.
    const counterStyle = {
      ...style, fontSize: '16px',
      padding: { left: 28, right: 6, top: 3, bottom: 3 },
    };

    // A counter for every item that has one (see ITEMS), top-left, in the
    // order of their "counter" row. Each starts with whatever the registry
    // says, and whenever the colony writes a new number for the item in the
    // registry, Phaser tells us, and we update the text.
    const iconSpots = [];   // where each icon goes (drawn after the texts, so they sit on top)
    for (const item of ITEM_ORDER) {
      const row = ITEMS[item].counter;
      if (row === undefined) {
        continue;
      }
      const name = ITEMS[item].name;
      const text = this.add.text(8, 8 + row * 28, name + ': ' + this.registry.get(stockKey(item)), counterStyle);
      iconSpots.push({ item: item, y: 8 + row * 28 + text.height / 2 });
      this.listen(stockKey(item), (parent, value) => {
        text.setText(name + ': ' + value);
      });
    }
    // The icons, drawn on top of the counters' left side.
    const icons = this.add.graphics();
    for (const spot of iconSpots) {
      drawItemIcon(icons, spot.item, 8 + 15, spot.y);
    }

    // Where and when the village is, under Food (from the start screen).
    const place = PLACES[this.registry.get('place')] || PLACES.england;
    const era = ERAS[this.registry.get('era')] || ERAS.medieval;
    this.add.text(8, 64, place.name + ' · ' + era.name,
      { ...style, fontSize: '14px' });

    // The calendar date, just below. The colony writes a new 'date' in the
    // registry each new day, and we show it.
    const dateText = this.add.text(8, 90, this.registry.get('date'),
      { ...style, fontSize: '14px' });
    // In winter the date is light blue, as a reminder that nothing grows.
    const showDate = (value) => {
      dateText.setText(value);
      dateText.setColor(value.startsWith('Winter') ? '#9fd3ff' : '#ffffff');
    };
    showDate(this.registry.get('date'));
    this.listen('date', (parent, value) => showDate(value));

    // This year's harvest, below the date: green when good, red when bad.
    const harvestText = this.add.text(8, 116, '', { ...style, fontSize: '14px' });
    const showHarvest = (value) => {
      const names = { good: 'Good', normal: 'Normal', bad: 'Bad' };
      const colors = { good: '#2ecc71', normal: '#ffffff', bad: '#ff6b6b' };
      harvestText.setText('Harvest: ' + names[value]).setColor(colors[value]);
    };
    showHarvest(this.registry.get('harvest'));
    this.listen('harvest', (parent, value) => showHarvest(value));

    // (The list of controls is in the pause menu: Esc, then Controls.)

    // Rectangles on screen that belong to the UI (the panel, the speed
    // buttons). Clicks inside them are ignored by the map. See isOverUI().
    this.uiAreas = [];

    this.makeVillagerPanel();
    this.makeSpeedControls();
    this.makeHoverInfo();
    this.makeBanner();
    this.makeDevPanel();
    this.makeBottomBar();    // Villagers and Build (the Build panel explains build mode)
    this.makePauseMenu();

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
    const box = this.add.rectangle(0, 0, width, height, 0x1e1a14, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0xf1c40f)
      .setInteractive();   // so clicks on the box don't fall through to the map
    this.bannerTitle = this.add.text(width / 2, 20, '', {
      fontFamily: 'Georgia', fontSize: '24px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.bannerText = this.add.text(width / 2, 62, '', {
      fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', align: 'center',
      wordWrap: { width: width - 40 },   // wrap long lines inside the box
    }).setOrigin(0.5, 0);
    const okButton = this.add.text(width / 2, height - 22, 'OK', {
      fontFamily: 'Arial', fontSize: '18px', color: '#000000', fontStyle: 'bold',
      backgroundColor: '#f1c40f', padding: { x: 24, y: 6 },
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
        fontFamily: 'Arial', fontSize: '16px', color: '#000000', fontStyle: 'bold',
        backgroundColor: i === 0 ? '#2ecc71' : '#bdc3c7', padding: { x: 0, y: 7 },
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
    this.banner.setVisible(true);
    this.bannerArea.hidden = false;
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
    let x = pointer.x + 14;
    let y = pointer.y + 16;
    if (x + this.hoverText.width > VIEW_WIDTH) {
      x = pointer.x - 8 - this.hoverText.width;
    }
    if (y + this.hoverText.height > VIEW_HEIGHT) {
      y = pointer.y - 8 - this.hoverText.height;
    }
    this.hoverText.setPosition(x, y).setVisible(true);
  }

  // ----- SPEED CONTROLS (top-center) ----------------------------------
  // Four buttons: Pause, 1x, 2x, 3x. The current one is yellow.
  makeSpeedControls() {
    const choices = [
      { label: 'Pause', speed: 0 },
      { label: '1×', speed: 1 },
      { label: '2×', speed: 2 },
      { label: '3×', speed: 3 },
    ];
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 8, y: 4 },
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
      fontFamily: 'Arial', fontSize: '18px', color: '#f1c40f', fontStyle: 'bold',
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
        b.button.setBackgroundColor('#f1c40f').setColor('#000000');   // yellow
      } else {
        b.button.setBackgroundColor('#444444').setColor('#ffffff');   // gray
      }
    }
    this.pausedText.setVisible(speed === 0);
  }

  // ----- VILLAGER PANEL (top-right) -----------------------------------
  // One row per villager: color dot, name, what they're doing, food bar,
  // and a Follow button. Click a row to find them, Follow to lock on.
  makeVillagerPanel() {
    // The colony scene, so we can read its villagers and move its camera.
    this.colony = this.scene.get('Colony');
    const villagers = this.colony.villagers;

    const rowHeight = 44;
    const width = 210;
    const x = VIEW_WIDTH - width - 8;   // 8 pixels from the right edge
    const y = 8;                        // 8 pixels from the top
    // Remember where the panel is, so clicks on it can be ignored by the map.
    this.panel = { x: x, y: y, width: width, height: villagers.length * rowHeight + 4 };
    this.uiAreas.push(this.panel);

    // Everything in the panel goes in one container, so the whole panel can
    // be thrown away and made again when a villager dies.
    this.panelContainer = this.add.container(0, 0);

    // Dark see-through background. Making it interactive means clicks on
    // the panel "land" here instead of falling through to the map.
    this.panelContainer.add(this.add.rectangle(x, y, width, this.panel.height, 0x000000, 0.6)
      .setOrigin(0, 0)
      .setInteractive());

    // One row per villager, stacked downwards.
    this.rows = villagers.map((villager, i) =>
      this.makeRow(villager, x + 4, y + 4 + i * rowHeight, width - 8, rowHeight - 4));
  }

  // Throw the panel away and make it again (after someone has died, so the
  // panel only shows the living, numbered 1, 2... to match the number keys).
  rebuildVillagerPanel() {
    this.panelContainer.destroy();   // destroys everything inside it too
    this.uiAreas = this.uiAreas.filter((area) => area !== this.panel);
    this.makeVillagerPanel();
  }

  // Build one row of the panel at (x, y). Returns the parts we update later.
  makeRow(villager, x, y, width, height) {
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
    const dot = this.add.circle(x + 14, y + 20, 7, villager.color).setStrokeStyle(1, 0x222222);
    // The name starts with the number key that picks this villager ("1 Ada").
    const index = this.colony.villagers.indexOf(villager);
    const name = this.add.text(x + 28, y + 3, (index + 1) + ' ' + villager.name,
      { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold' });

    // What they're doing (filled in by update()). fixedWidth cuts off long
    // text, so it never runs under the Stop button.
    const status = this.add.text(x + 28, y + 21, '',
      { fontFamily: 'Arial', fontSize: '11px', color: '#cccccc', fixedWidth: width - 80 });

    // Two small bars: food on top, health (pink) below. Each is a dark back
    // with a colored bar on top.
    const foodBack = this.add.rectangle(x + 96, y + 8, 44, 5, 0x000000, 0.8).setOrigin(0, 0.5);
    const foodBar = this.add.rectangle(x + 96, y + 8, 44, 5, 0x2ecc71).setOrigin(0, 0.5);
    const healthBack = this.add.rectangle(x + 96, y + 15, 44, 5, 0x000000, 0.8).setOrigin(0, 0.5);
    const healthBar = this.add.rectangle(x + 96, y + 15, 44, 5, HEALTH_COLOR).setOrigin(0, 0.5);

    // The Follow button. Clicking it locks/unlocks the camera on them.
    // It's created after the background, so it sits on top and gets the
    // click instead of the row.
    const followButton = this.add.text(x + width - 4, y + 4, 'Follow',
      { fontFamily: 'Arial', fontSize: '11px', color: '#ffffff',
        backgroundColor: '#444444', padding: { x: 5, y: 2 } })
      .setOrigin(1, 0)   // anchor at its top-right corner
      .setInteractive({ useHandCursor: true });
    followButton.on('pointerdown', () => {
      this.colony.select(villager);
      this.colony.toggleFollow(villager);
    });

    // The Stop button, under Follow: the villager stops and stays put. While
    // they're stopped it says "Go" (in yellow); click it to let them go again.
    const stopButton = this.add.text(x + width - 4, y + 22, 'Stop',
      { fontFamily: 'Arial', fontSize: '11px', color: '#ffffff',
        backgroundColor: '#444444', padding: { x: 5, y: 2 }, fixedWidth: 38, align: 'center' })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    stopButton.on('pointerdown', () => this.colony.toggleHold(villager));

    // Put the whole row in the panel's container (in this order, so the
    // buttons stay on top of the row's background).
    this.panelContainer.add([background, dot, name, status, foodBack, foodBar,
                             healthBack, healthBar, followButton, stopButton]);

    return { villager, background, status, foodBar, healthBar, followButton, stopButton };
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
    return false;
  }

  // Every frame: refresh each row with the villager's latest state.
  update() {
    if (!this.rows) {
      return;
    }
    this.updateHoverInfo();
    this.updateVillagersPanel();
    for (const row of this.rows) {
      const v = row.villager;
      const starving = this.colony.isStarving(v);

      // Status line, in red with "(starving)" added when they're starving.
      // (setText only redraws when the text changes. Changing a color always
      // redraws, so we only do it when "starving" actually flips.)
      // "+2" means two more orders are waiting in their queue.
      const queued = v.queue.length > 0 ? ' +' + v.queue.length : '';
      row.status.setText(v.task + queued + (starving ? ' (starving)' : ''));
      if (row.wasStarving !== starving) {
        row.status.setColor(starving ? '#ff6b6b' : '#cccccc');
        row.wasStarving = starving;
      }

      // Food bar: length and color, same as the bar on the map.
      row.foodBar.scaleX = v.food / 100;
      row.foodBar.setFillStyle(foodColor(v.food));
      row.healthBar.scaleX = v.health / 100;

      // A white outline around the selected villager's row.
      if (this.colony.selected === v) {
        row.background.setStrokeStyle(1, 0xffffff);
      } else {
        row.background.setStrokeStyle();   // no outline
      }

      // The Follow button turns yellow while the camera follows them.
      // (Again, only change the colors when following actually changes.)
      const followed = this.colony.following === v;
      if (row.wasFollowed !== followed) {
        if (followed) {
          row.followButton.setBackgroundColor('#f1c40f').setColor('#000000');
        } else {
          row.followButton.setBackgroundColor('#444444').setColor('#ffffff');
        }
        row.wasFollowed = followed;
      }

      // The Stop button says "Go" (in yellow) while the villager is stopped.
      // (Only changed when "stopped" actually flips, like the colors above.)
      if (row.wasHeld !== v.held) {
        row.stopButton.setText(v.held ? 'Go' : 'Stop')
          .setBackgroundColor(v.held ? '#f1c40f' : '#444444')
          .setColor(v.held ? '#000000' : '#ffffff');
        row.wasHeld = v.held;
      }
    }
  }
}


