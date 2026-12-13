// top-bar.js - part of Historia (see DESIGN.md for how the files fit together).
//  The bar along the top of the screen: on the left the Menu button, the
//  speed buttons and the date; on the right the stability, the political
//  power and how many days the food lasts. Methods of the UI scene.

Object.assign(UIScene.prototype, {

  // Make the bar and everything on it.
  makeTopBar() {
    // The bar itself: a dark strip across the top, like the bottom bar.
    // (Interactive, so clicks on it don't reach the map.)
    this.add.rectangle(0, 0, VIEW_WIDTH, TOP_BAR_HEIGHT, 0x2e222f, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.uiAreas.push({ x: 0, y: 0, width: VIEW_WIDTH, height: TOP_BAR_HEIGHT });

    const x = this.makeSpeedControls();
    this.makeDateText(x + 12);
    this.makeTopBarRight();
  },

  // ----- MENU AND SPEED BUTTONS (left) -----
  // The Menu button (the same as Esc), then five speed buttons: Pause, 1x,
  // 2x, 3x, 10x. The current one is yellow. (10x is for letting years go
  // by: villagers grow up and grow old.) Returns where the row ends.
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
      backgroundColor: '#625565', padding: { x: 6, y: 4 },
    };
    const y = TOP_BAR_HEIGHT / 2;

    // Menu: Save, Load, Controls, Settings and Quit are in it.
    const menuButton = this.add.text(8, y, '≡ Menu', buttonStyle)
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });
    menuButton.on('pointerdown', () => this.openMenu());

    // The speed buttons in a row, to the right of the Menu button.
    let x = 8 + menuButton.width + 8;
    this.speedButtons = choices.map((choice) => {
      const button = this.add.text(x, y, choice.label, buttonStyle)
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => this.colony.setSpeed(choice.speed));
      x += button.width + 4;   // the next button goes to the right of this one
      return { button: button, speed: choice.speed };
    });

    // A "PAUSED" sign just below the bar, shown only while paused. (Short, so
    // it fits between the cards on the left and the villager list.)
    this.pausedText = this.add.text(VIEW_WIDTH / 2, TOP_BAR_HEIGHT + 6, 'PAUSED  (Space)', {
      fontFamily: 'Arial', fontSize: '15px', color: '#f9c22b', fontStyle: 'bold',
      backgroundColor: '#000000aa', padding: { x: 8, y: 3 },
    }).setOrigin(0.5, 0);   // anchor at its top-center

    // Whenever the colony changes the speed, update the buttons and sign.
    this.listen('speed', (parent, value) => this.showSpeed(value));
    this.showSpeed(this.registry.get('speed'));
    return x - 4;
  },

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
  },

  // ----- DATE (left, after the speed buttons) -----
  // The colony writes a new 'date' in the registry each new day, and we show
  // it, short ("Autumn 10, 1345 AD"; hover it for the long one and the era).
  // In winter it's light blue, as a reminder that nothing grows.
  makeDateText(x) {
    const dateText = this.add.text(x, TOP_BAR_HEIGHT / 2, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    this.topBarDate = dateText;   // the texts on the right keep clear of it
    const showDate = (value) => {
      dateText.setText(value.replace(', Day ', ' '));
      dateText.setColor(value.startsWith('Winter') ? '#8fd3ff' : '#ffffff');
      this.layoutTopBarRight();
    };
    showDate(this.registry.get('date'));
    this.listen('date', (parent, value) => showDate(value));
    this.addTooltip(dateText, () => this.registry.get('date') + '\n' + this.colony.eraNow().name);
  },

  // ----- STABILITY, POWER AND FOOD (right) -----
  // Short texts; hover one for the details. Clicking the stability or the
  // power opens the Politics panel.
  makeTopBarRight() {
    const style = { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold' };
    const y = TOP_BAR_HEIGHT / 2;
    const stabilityText = this.add.text(0, y, '', style).setOrigin(1, 0.5);
    const powerText = this.add.text(0, y, '', style).setOrigin(1, 0.5);
    const foodText = this.add.text(0, y, '', style).setOrigin(1, 0.5);
    // Left to right as they show (placed right to left by layoutTopBarRight).
    this.topBarRight = [stabilityText, powerText, foodText];

    // The village's stability (see politics.js): green when stable, red in
    // unrest, with an arrow when it's rising or falling. Then the political
    // power, with how much it changes each day.
    const showStability = (s) => {
      if (!s) return;
      const arrow = s.trend > 0 ? ' ↑' : s.trend < 0 ? ' ↓' : '';
      const colors = { stable: COLORS.good, uneasy: '#ffffff', unrest: COLORS.danger };
      stabilityText.setText('Stability ' + s.value + arrow).setColor(colors[s.level]);
      // (Short, without the change a day, if the bar is too full: see layoutTopBarRight.)
      this.powerTexts = { full: 'Power ' + s.power + ' (' + (s.perDay >= 0 ? '+' : '') + s.perDay + ')',
        short: 'Power ' + s.power };
      powerText.setText(this.powerTexts.full);
      this.layoutTopBarRight();
    };
    showStability(this.registry.get('stability'));
    this.listen('stability', (parent, value) => showStability(value));

    for (const text of [stabilityText, powerText]) {
      text.setInteractive({ useHandCursor: true });
      text.on('pointerdown', () => this.togglePanel('politics'));
    }
    this.addTooltip(stabilityText, () => {
      const s = this.registry.get('stability');
      return s ? 'Stability: ' + s.value + ' (' + STABILITY.names[s.level] + ')' +
        (s.trend > 0 ? ', rising' : s.trend < 0 ? ', falling' : '') +
        '\nClick: the Politics panel (P)' : '';
    });
    this.addTooltip(powerText, () => {
      const s = this.registry.get('stability');
      return s ? 'Political power: ' + s.power + '\n' + (s.perDay >= 0 ? '+' : '') + s.perDay + ' a day' +
        '\nClick: the Politics panel (P)' : '';
    });

    // How many days the food in the stockpile lasts (see foodDaysLeft in
    // eating.js); red when it's running low. Hover it for the details.
    const showFood = () => {
      const days = this.colony.foodDaysLeft();
      foodText.setText(days === Infinity ? 'Food ' + this.colony.foodInStock() : 'Food ~' + Math.floor(days) + ' days')
        .setColor(days < FOOD_LOW_DAYS ? COLORS.danger : '#ffffff');
      this.layoutTopBarRight();
    };
    showFood();
    for (const item of FOOD_ITEMS) {
      this.listen(stockKey(item), showFood);
    }
    this.listen('date', showFood);   // (villagers come and go)
    this.addTooltip(foodText, () => this.foodTooltip());
  },

  // Place the texts on the right, from the right edge leftwards (their
  // widths change with the numbers). If they would run into the date, the
  // power drops its change a day (it's in its tooltip).
  layoutTopBarRight() {
    if (!this.topBarRight) {
      return;
    }
    const place = () => {
      let x = VIEW_WIDTH - 10;
      for (let i = this.topBarRight.length - 1; i >= 0; i--) {
        const text = this.topBarRight[i];
        text.setX(x);
        x -= text.width + 14;
      }
      return x + 14;   // the left edge of the first one
    };
    const power = this.topBarRight[1];
    if (this.powerTexts) {
      power.setText(this.powerTexts.full);
    }
    const dateEnd = this.topBarDate ? this.topBarDate.x + this.topBarDate.width + 12 : 0;
    if (place() < dateEnd && this.powerTexts) {
      power.setText(this.powerTexts.short);
      place();
    }
  },

  foodTooltip() {
    const colony = this.colony;
    const lines = ['Food in the stockpile:'];
    for (const item of FOOD_ITEMS) {
      if (colony.stock[item] > 0) {
        lines.push('  ' + ITEMS[item].name + ': ' + colony.stock[item]);
      }
    }
    if (lines.length === 1) {
      lines.push('  none');
    }
    const needs = colony.seedNeeds();
    const seed = Object.keys(needs).reduce((sum, item) => sum + Math.min(needs[item], colony.stock[item] || 0), 0);
    if (seed > 0) {
      lines.push('Kept back as seed: ' + seed);
    }
    lines.push('');
    const perDay = colony.foodPerDay();
    lines.push('Eaten per day: about ' + perDay.toFixed(1) + '  (' + colony.villagers.length + ' villagers)');
    const days = colony.foodDaysLeft();
    lines.push(days === Infinity ? 'No one to feed' : 'Lasts about ' + Math.floor(days) + ' days');
    lines.push('(Not counting spoiling.)');
    return lines.join('\n');
  },
});
