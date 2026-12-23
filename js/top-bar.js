// top-bar.js - part of Historia (see DESIGN.md for how the files fit together).
//  The bar along the top of the screen: on the left the Menu button, the
//  speed buttons and the date; on the right the settlement (hamlet,
//  village...), the stability, the political power, the tension and how many
//  days the food lasts. Methods of the UI scene.

// Room on the left of a top-bar number for its picture (see makeTopBarRight).
const TOP_ICON_ROOM = 24;

Object.assign(UIScene.prototype, {

  // Make the bar and everything on it.
  makeTopBar() {
    // After a Load this scene is the same object, still holding the last
    // game's (destroyed) texts: forget them, so nothing changes them.
    this.topBarRight = this.powerTexts = this.settlementTexts = null;

    // The bar itself: a dark strip across the top, like the bottom bar.
    // (Interactive, so clicks on it don't reach the map.)
    this.add.rectangle(0, 0, VIEW_WIDTH, TOP_BAR_HEIGHT, THEME.color.panel, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.uiAreas.push({ x: 0, y: 0, width: VIEW_WIDTH, height: TOP_BAR_HEIGHT });

    const x = this.makeSpeedControls();
    this.makeDateText(x + 12);
    this.makeTopBarRight();
  },

  // ----- MENU AND SPEED BUTTONS (left) -----
  // The Menu button (the same as Esc), then the speed buttons (GAME_SPEEDS in
  // settings.js: Pause, 1x, 2x...), as pictures (UI_ICONS) with their names in
  // tooltips. The current one is yellow. Returns where the row ends.
  makeSpeedControls() {
    const look = { width: 26, height: TOP_BAR_HEIGHT - 6, origin: [0, 0.5] };
    const y = TOP_BAR_HEIGHT / 2;

    // Menu: Save, Load, Controls, Settings and Quit are in it.
    const menuButton = uiIconButton(this, 8, y, 'menu', () => this.openMenu(), look);
    this.addTooltip(menuButton, () => 'Menu (Esc)\nSave, Load, Controls, Settings, Quit');

    // The speed buttons in a row, to the right of the Menu button.
    let x = 8 + menuButton.width + 8;
    this.speedButtons = GAME_SPEEDS.map((choice) => {
      const button = uiIconButton(this, x, y, choice.icon, () => this.colony.setSpeed(choice.speed), look);
      this.addTooltip(button, () => choice.name + (choice.speed > 0 ? '\n+ faster, − slower' : ''));
      x += button.width + THEME.gap;   // the next button goes to the right of this one
      return { button: button, speed: choice.speed };
    });

    // A "PAUSED" sign just below the bar, shown only while paused. (Short, so
    // it fits between the cards on the left and the villager list.)
    this.pausedText = uiText(this, VIEW_WIDTH / 2, TOP_BAR_HEIGHT + 6, 'PAUSED  (Space)', 'heading', {
      color: THEME.color.title, backgroundColor: '#000000aa', padding: { x: 8, y: 3 },
    }).setOrigin(0.5, 0);   // anchor at its top-center

    // Whenever the colony changes the speed, update the buttons and sign.
    this.listen('speed', (parent, value) => this.showSpeed(value));
    this.showSpeed(this.registry.get('speed'));
    return x - 4;
  },

  // Highlight the button for the current speed, and show/hide "PAUSED".
  showSpeed(speed) {
    for (const b of this.speedButtons) {
      paintButton(b.button, b.speed === speed ? 'picked' : 'normal');
    }
    this.pausedText.setVisible(speed === 0);
  },

  // ----- DATE (left, after the speed buttons) -----
  // The colony writes a new 'date' in the registry each new day, and we show
  // it, short ("Autumn 10, 1345 AD"; hover it for the long one and the era).
  // In winter it's light blue, as a reminder that nothing grows (in a dry
  // season: amber, see climate.js).
  makeDateText(x) {
    const dateText = uiText(this, x, TOP_BAR_HEIGHT / 2, '', 'big', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    this.topBarDate = dateText;   // the texts on the right keep clear of it
    const showDate = (value) => {
      dateText.setText(value.replace(', Day ', ' '));
      dateText.setColor(!this.colony.nothingGrows() ? THEME.color.text : this.colony.isFrostSeason() ? THEME.color.winter : COLORS.warning);
      this.layoutTopBarRight();
    };
    showDate(this.registry.get('date'));
    this.listen('date', (parent, value) => showDate(value));
    this.addTooltip(dateText, () => this.registry.get('date') + '\n' + this.colony.eraNow().name + '\n' + this.colony.farmSeasonText());
  },

  // ----- SETTLEMENT, STABILITY, POWER, TENSION AND FOOD (right) -----
  // A picture (UI_ICONS) and a short number each; hover one for its name and
  // the details. Clicking the stability or the power opens the Politics panel.
  // (Each text has room on its left for its picture: see layoutTopBarRight.)
  makeTopBarRight() {
    const style = uiStyle('big', { fontStyle: 'bold', padding: { left: TOP_ICON_ROOM } });
    const y = TOP_BAR_HEIGHT / 2;
    const settlementText = titled(this.add.text(0, y, '', style)).setOrigin(1, 0.5);
    const stabilityText = titled(this.add.text(0, y, '', style)).setOrigin(1, 0.5);
    const powerText = titled(this.add.text(0, y, '', style)).setOrigin(1, 0.5);
    const tensionText = titled(this.add.text(0, y, '', style)).setOrigin(1, 0.5);
    const foodText = titled(this.add.text(0, y, '', style)).setOrigin(1, 0.5);
    // Left to right as they show (placed right to left by layoutTopBarRight).
    this.topBarRight = [settlementText, stabilityText, powerText, tensionText, foodText];
    this.topBarIcons = ['settlement', 'stability', 'power', 'tension', 'food'].map((icon) => uiIcon(this, 0, y, icon));
    this.topBarPower = powerText;
    this.topBarSettlement = settlementText;

    // The settlement's tier and its headcount (see checkSettlement in
    // politics.js): "Village (12)", or just "Village" (or "12") if the bar is full.
    const showSettlement = (s) => {
      if (!s || !SETTLEMENT.tiers[s.tier]) return;
      const name = SETTLEMENT.tiers[s.tier].name;
      this.settlementTexts = { full: name + ' (' + s.count + ')', short: name, shortest: String(s.count) };
      settlementText.setText(this.settlementTexts.full);
      this.layoutTopBarRight();
    };
    showSettlement(this.registry.get('settlement'));
    this.listen('settlement', (parent, value) => showSettlement(value));
    this.addTooltip(settlementText, () => {
      const s = this.registry.get('settlement');
      if (!s || !SETTLEMENT.tiers[s.tier]) return '';
      const lines = [SETTLEMENT.tiers[s.tier].name + ': ' + s.count + ' people (at home and away)'];
      if (s.next) lines.push(SETTLEMENT.tiers[s.next].name + ' at ' + SETTLEMENT.tiers[s.next].from);
      if (s.shrinkBelow > 0) {
        const keys = Object.keys(SETTLEMENT.tiers);
        lines.push('Shrinks to ' + SETTLEMENT.tiers[keys[keys.indexOf(s.tier) - 1]].name + ' below ' + s.shrinkBelow);
      }
      return lines.join('\n');
    });

    // The village's stability (see politics.js): green when stable, red in
    // unrest, with an arrow when it's rising or falling. Then the political
    // power, with how much it changes each day.
    const showStability = (s) => {
      if (!s) return;
      const arrow = s.trend > 0 ? ' ↑' : s.trend < 0 ? ' ↓' : '';
      const colors = { stable: COLORS.good, uneasy: THEME.color.text, unrest: COLORS.danger };
      stabilityText.setText(s.value + arrow).setColor(colors[s.level]);
      // (Short, without the change a day, if the bar is too full: see layoutTopBarRight.)
      this.powerTexts = { full: s.power + ' (' + (s.perDay >= 0 ? '+' : '') + s.perDay + ')',
        short: String(s.power) };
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

    // How troubled the times are, 0% to 100% (see tension.js): orange in
    // troubled times, red in dark ones. Hover it for why, and what it does.
    const showTension = () => {
      const color = this.colony.tensionLevel().color;
      tensionText.setText(this.colony.tension + '%').setColor(color ? COLORS[color] : THEME.color.text);
      this.layoutTopBarRight();
    };
    showTension();
    this.listen('tension', showTension);
    this.addTooltip(tensionText, () => this.colony.tensionText());

    // How many days the food in the stockpile lasts (see foodDaysLeft in
    // eating.js); red when it's running low. Hover it for the details.
    const showFood = () => {
      const days = this.colony.foodDaysLeft();
      foodText.setText(days === Infinity ? String(this.colony.foodInStock()) : '~' + Math.floor(days) + ' days')
        .setColor(days < FOOD_LOW_DAYS ? COLORS.danger : THEME.color.text);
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
  // power drops its change a day, then the settlement its headcount, then its
  // name (it's all in their tooltips).
  layoutTopBarRight() {
    if (!this.topBarRight) {
      return;
    }
    const place = () => {
      let x = VIEW_WIDTH - 10;
      for (let i = this.topBarRight.length - 1; i >= 0; i--) {
        const text = this.topBarRight[i];
        text.setX(x);
        this.topBarIcons[i].setX(Math.round(x - text.width + TOP_ICON_ROOM / 2 - 1));   // in the text's left padding
        x -= text.width + 14;
      }
      return x + 14;   // the left edge of the first one
    };
    // [text, its forms, which one], made shorter in this order.
    const shorter = [[this.topBarPower, this.powerTexts, 'short'], [this.topBarSettlement, this.settlementTexts, 'short'],
      [this.topBarSettlement, this.settlementTexts, 'shortest']];
    for (const [text, forms] of shorter) {
      if (forms) text.setText(forms.full);
    }
    const dateEnd = this.topBarDate ? this.topBarDate.x + this.topBarDate.width + 12 : 0;
    for (const [text, forms, form] of shorter) {
      if (place() >= dateEnd) break;
      if (forms) {
        text.setText(forms[form]);
      }
    }
    place();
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
      lines.push(colony.eatingSeedCorn()
        ? '  (The village is eating its seed grain.)'
        : '  (Not eaten, unless in famine you eat the seed grain: Politics, P.)');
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
