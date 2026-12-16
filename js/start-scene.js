// start-scene.js - part of Historia (see DESIGN.md for how the files fit together).
//  The start screen: choose a place and an era, then Start (or Load).

// ---------------------------------------------------------------------
//  THE START SCREEN - choose a place and an era, then click Start
// ---------------------------------------------------------------------
class StartScene extends Phaser.Scene {

  constructor() {
    super('Start');
  }

  // Load the sound files and sprites (shared by all scenes; see sound.js
  // and sprites.js).
  preload() {
    loadSounds(this);
    loadSprites(this);
  }

  // Everything is made first, then stacked from a list (see "blocks" below)
  // and centred on the screen, so it fits any UI size, and more places or
  // eras just wrap onto another row.
  create() {
    clickSounds(this);   // buttons click
    fullscreenOnFirstClick(this);   // if the player keeps the game fullscreen
    // What's chosen right now. These are keys of PLACES and ERAS.
    this.chosenPlace = DEFAULT_PLACE;
    this.chosenEra = DEFAULT_ERA;
    this.chosenStoryteller = DEFAULT_STORYTELLER;   // a key of STORYTELLERS
    const centerX = VIEW_WIDTH / 2;
    const centred = (text) => text.setOrigin(0.5, 0).setX(centerX);
    const description = () => centred(uiText(this, 0, 0, '', 'big', { color: THEME.color.dim, fontStyle: 'italic' }));

    const title = centred(uiText(this, 0, 0, "Luke Huard's Historia", 'title', { fontSize: THEME.size.logo + 'px' }));

    // A row of buttons for the place, and the chosen place's description.
    const placeLabel = centred(uiText(this, 0, 0, 'Place', 'section'));
    this.placeButtons = this.makeButtonRow(PLACES, (key) => {
      this.chosenPlace = key;
      this.showChoices();
    });
    this.placeDescription = description();

    // A row of buttons for the era (the label shows the starting year), and
    // the chosen era's description.
    const eraLabel = centred(uiText(this, 0, 0, 'Era', 'section'));
    this.eraButtons = this.makeButtonRow(ERAS, (key) => {
      this.chosenEra = key;
      this.showChoices();
    });
    this.eraDescription = description();

    // A row of buttons for the storyteller (how often disasters come, see
    // STORYTELLERS), and the chosen one's description.
    const storytellerLabel = centred(uiText(this, 0, 0, 'Storyteller', 'section'));
    this.storytellerButtons = this.makeButtonRow(STORYTELLERS, (key) => {
      this.chosenStoryteller = key;
      this.showChoices();
    });
    this.storytellerDescription = description();

    // The village's name: the player types it in (see makeNameBox).
    const nameLabel = centred(uiText(this, 0, 0, 'Name your village', 'section'));
    const nameBox = this.makeNameBox(centerX);

    // The New game button. It saves the choice in the registry (the shared
    // notebook every scene can read) and switches to the colony.
    const startButton = uiButton(this, centerX, 0, 'New game', () => this.startGame(),
      { size: 'large', textSize: 'display', pad: { x: 30, y: 10 }, paint: 'go', origin: [0.5, 0] });

    // Load saved game: start the colony from the save instead. Greyed out
    // when there's no save yet.
    const canLoad = hasSave();
    const loadMessage = centred(uiText(this, 0, 0, '', 'body', { color: COLORS.danger }));
    const loadButton = uiButton(this, centerX, 0, 'Load saved game', () => this.openLoadList(loadMessage),
      { size: 'large', pad: { x: 16, y: 6 }, paint: canLoad ? 'normal' : 'locked', origin: [0.5, 0] });
    if (!canLoad) {
      loadButton.disableInteractive();
    }

    // Settings (volumes, UI size...), in the top right corner.
    uiButton(this, VIEW_WIDTH - 12, 12, 'Settings', () => this.openSettings(),
      { size: 'big', pad: { x: 12, y: 6 }, origin: [1, 0] });

    this.showChoices();

    // Stack it all, top to bottom: [what, the gap under it]. A row of
    // buttons is a block of its own (see rowBlock).
    const text = (t) => ({ get height() { return t.height; }, at: (y) => t.setY(y) });
    const blocks = [
      [text(title), 20],
      [text(placeLabel), 10], [this.rowBlock(this.placeButtons), 12], [text(this.placeDescription), 20],
      [text(eraLabel), 10], [this.rowBlock(this.eraButtons), 12], [text(this.eraDescription), 20],
      [text(storytellerLabel), 10], [this.rowBlock(this.storytellerButtons), 12], [text(this.storytellerDescription), 20],
      [text(nameLabel), 10], [nameBox, 16],
      [text(startButton), 12], [text(loadButton), 8], [text(loadMessage), 0],
    ];
    const sum = (part) => blocks.reduce((total, b) => total + part(b), 0);
    // Too tall for the screen (the Normal UI size): a smaller title, which
    // is clear of Settings (top right) so the stack can start higher, and
    // smaller gaps (never below 40% of their size).
    let top = 48;   // (clear of Settings)
    if (sum(([block, gap]) => block.height + gap) > VIEW_HEIGHT - top - 8) {
      title.setFontSize(Math.round(THEME.size.logo * 0.7) + 'px');
      top = 16;
    }
    const heights = sum(([block]) => block.height);
    const gaps = sum(([, gap]) => gap);
    const squeeze = Phaser.Math.Clamp((VIEW_HEIGHT - top - 8 - heights) / gaps, 0.4, 1);
    let y = Math.max(top, Math.round((VIEW_HEIGHT - heights - gaps * squeeze) / 2));
    for (const [block, gap] of blocks) {
      block.at(y);
      y += block.height + Math.round(gap * squeeze);
    }
    runStartShot(this);   // screenshot mode only (shots.js)
  }

  // Start a new game: save the choices in the registry and switch to the
  // colony. (An empty name box: the suggestion is used.)
  startGame() {
    this.registry.set('place', this.chosenPlace);
    this.registry.set('era', this.chosenEra);
    this.registry.set('storyteller', this.chosenStoryteller);
    this.registry.set('villageName', this.villageName.trim() || this.suggestedName);
    // scene.start closes this scene and starts the colony.
    this.scene.start('Colony');
  }

  // The "Name your village" box: the player types the name (letters, digits,
  // spaces, ' - and .; Backspace; up to VILLAGE_NAME_LENGTH). While it's empty
  // it shows a grey suggestion that fits the place and era (see showChoices).
  // Enter starts the game. Returns it as a block for create's stack.
  makeNameBox(centerX) {
    this.villageName = '';
    const box = this.add.rectangle(centerX, 0, 300, 32, 0x313638).setStrokeStyle(2, THEME.color.windowEdge);
    this.nameText = uiText(this, centerX, 0, '', 'section', { fontFamily: THEME.titleFont, fontStyle: 'normal' })
      .setOrigin(0.5);
    let caretOn = true;
    this.time.addEvent({ delay: 500, loop: true, callback: () => {
      caretOn = !caretOn;
      this.showName(caretOn);
    } });
    this.input.keyboard.on('keydown', (event) => {
      if (event.key === 'Enter') {
        this.startGame();
        return;
      }
      if (event.key === 'Backspace') {
        this.villageName = this.villageName.slice(0, -1);
      } else if (event.key.length === 1 && /[\p{L}\p{N} '\-.]/u.test(event.key)
        && this.villageName.length < VILLAGE_NAME_LENGTH) {
        this.villageName += event.key;
      } else {
        return;
      }
      event.preventDefault();
      caretOn = true;
      this.showName(true);
    });
    return { height: 32, at: (y) => {
      box.setY(y + 16);
      this.nameText.setY(y + 16);
    } };
  }

  // Show the typed name with a caret, or the grey suggestion when empty.
  showName(caretOn) {
    if (!this.nameText) return;
    if (this.villageName.length === 0) {
      this.nameText.setText((caretOn ? '|' : ' ') + this.suggestedName).setColor(THEME.color.faint);
    } else {
      this.nameText.setText(this.villageName + (caretOn ? '|' : ' ')).setColor(THEME.color.text);
    }
  }

  // The Settings window: a window over a dark layer (uiModal, ui-kit.js)
  // with the settings page (makeSettingsPage in settings-menu.js).
  openSettings() {
    const width = SETTINGS_PAGE.width + 40;
    const win = uiModal(this, { width: width, title: 'Settings', depth: 100 });
    const page = makeSettingsPage(this, width / 2, 66, () => win.layer.destroy(), false);
    win.container.add(page);
    win.fit(66 + page.pageHeight + 24);
  }

  // The Load window: the save slots (see makeLoadList in pause-menu.js) and
  // a Back button.
  openLoadList(loadMessage) {
    const width = 420;
    const win = uiModal(this, { width: width, title: 'Load', depth: 100 });
    const close = () => win.layer.destroy();
    const list = makeLoadList(this, width / 2, 64, (key) => {
      const result = readSaveData(key);
      if (result.error) {
        close();
        loadMessage.setText(result.error);
      } else {
        this.scene.start('Colony', { save: result.save });
      }
    });
    const back = uiButton(this, width / 2, 64 + SAVE_SLOTS.length * LOAD_ROW_HEIGHT + 10, 'Back', close,
      { size: 'large', pad: { x: 0, y: 6 }, width: 160, origin: [0.5, 0] });
    win.container.add([list, back]);
    win.fit(back.y + back.height + 24);
  }

  // Make a row of buttons, one for each entry in "options" (PLACES or ERAS).
  // Clicking one calls onChoose with its key ('europe', 'medieval'...).
  // Placed by rowBlock.
  makeButtonRow(options, onChoose) {
    return Object.keys(options).map((key) => {
      const option = options[key];
      // Eras show their year too, on a second line (five in a row would be
      // too wide on one): "Middle Ages / 1345 AD".
      const label = option.startYear !== undefined
        ? option.name + '\n' + formatYear(option.startYear)
        : option.name;
      const button = uiButton(this, 0, 0, label, () => onChoose(key),
        { size: 'large', bold: false, pad: { x: 12, y: 6 }, align: 'center' });
      return { key: key, button: button };
    });
  }

  // A row of buttons as a block for create's stack: centred rows that wrap
  // when they don't fit the screen.
  rowBlock(row) {
    const buttons = row.map((b) => b.button);
    const height = layoutFlow(buttons, { x: 20, y: 0, width: VIEW_WIDTH - 40, gap: 10, rowGap: 8, center: true });
    return { height: height, at: (y) => buttons.forEach((b) => b.setY(b.y + y)) };
  }

  // Color the chosen buttons yellow and the rest gray, and show the
  // description of the chosen place.
  showChoices() {
    const paint = (buttons, chosenKey) => {
      for (const b of buttons) {
        paintButton(b.button, b.key === chosenKey ? 'picked' : 'normal');
      }
    };
    paint(this.placeButtons, this.chosenPlace);
    paint(this.eraButtons, this.chosenEra);
    paint(this.storytellerButtons, this.chosenStoryteller);
    this.placeDescription.setText(PLACES[this.chosenPlace].description);
    this.storytellerDescription.setText(STORYTELLERS[this.chosenStoryteller].description);
    // What the era is like in the chosen place (see PLACES eras).
    this.eraDescription.setText(eraData(this.chosenPlace, this.chosenEra).description);
    // A new suggested village name for this place and era (see makeNameBox).
    this.suggestedName = randomVillageName(this.chosenPlace, this.chosenEra);
    this.showName(true);
  }
}
