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

  create() {
    clickSounds(this);   // buttons click
    fullscreenOnFirstClick(this);   // if the player keeps the game fullscreen
    // What's chosen right now. These are keys of PLACES and ERAS.
    this.chosenPlace = DEFAULT_PLACE;
    this.chosenEra = DEFAULT_ERA;

    const centerX = VIEW_WIDTH / 2;
    // The screen was laid out for 800 x 576; at a bigger UI size (options.js)
    // everything moves down by oy to stay in the middle.
    const oy = (VIEW_HEIGHT - 576) / 2;

    // Title and subtitle.
    this.add.text(centerX, oy + 100, "Luke Huard's Historia", {
      fontFamily: 'Georgia', fontSize: '56px', color: '#f9c22b', fontStyle: 'bold',
    }).setOrigin(0.5);

    // A row of buttons for the place, and the chosen place's description.
    this.add.text(centerX, oy + 170, 'Place', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.placeButtons = this.makeButtonRow(PLACES, oy + 203, (key) => {
      this.chosenPlace = key;
      this.showChoices();
    });
    this.placeDescription = this.add.text(centerX, oy + 243, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#9babb2', fontStyle: 'italic',
    }).setOrigin(0.5);

    // A row of buttons for the era (the label shows the starting year), and
    // the chosen era's description.
    this.add.text(centerX, oy + 278, 'Era', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.eraButtons = this.makeButtonRow(ERAS, oy + 318, (key) => {
      this.chosenEra = key;
      this.showChoices();
    });
    this.eraDescription = this.add.text(centerX, oy + 358, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#9babb2', fontStyle: 'italic',
    }).setOrigin(0.5);

    // The village's name: the player types it in (see makeNameBox).
    this.makeNameBox(centerX, oy + 395);

    // The New game button. It saves the choice in the registry (the shared
    // notebook every scene can read) and switches to the colony.
    const startButton = this.add.text(centerX, oy + 482, 'New game', {
      fontFamily: 'Arial', fontSize: '26px', color: '#2e222f', fontStyle: 'bold',
      backgroundColor: '#1ebc73', padding: { x: 30, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    startButton.on('pointerdown', () => this.startGame());

    // Load saved game: start the colony from the save instead. Greyed out
    // when there's no save yet.
    const canLoad = hasSave();
    const loadButton = this.add.text(centerX, oy + 528, 'Load saved game', {
      fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
      color: canLoad ? '#ffffff' : '#7f708a',
      backgroundColor: canLoad ? '#323353' : '#313638', padding: { x: 16, y: 6 },
    }).setOrigin(0.5);
    const loadMessage = this.add.text(centerX, oy + 556, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#f68181',
    }).setOrigin(0.5);
    if (canLoad) {
      loadButton.setInteractive({ useHandCursor: true });
      loadButton.on('pointerdown', () => this.openLoadList(loadMessage));
    }

    // Settings (volumes, UI size...), in the top right corner.
    const settingsButton = this.add.text(VIEW_WIDTH - 12, 12, 'Settings', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#625565', padding: { x: 12, y: 6 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    settingsButton.on('pointerdown', () => this.openSettings());

    this.showChoices();
  }

  // Start a new game: save the choices in the registry and switch to the
  // colony. (An empty name box: the suggestion is used.)
  startGame() {
    this.registry.set('place', this.chosenPlace);
    this.registry.set('era', this.chosenEra);
    this.registry.set('villageName', this.villageName.trim() || this.suggestedName);
    // scene.start closes this scene and starts the colony.
    this.scene.start('Colony');
  }

  // The "Name your village" box: the player types the name (letters, digits,
  // spaces, ' - and .; Backspace; up to VILLAGE_NAME_LENGTH). While it's empty
  // it shows a grey suggestion that fits the place and era (see showChoices).
  // Enter starts the game.
  makeNameBox(centerX, y) {
    this.villageName = '';
    this.add.text(centerX, y, 'Name your village', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.rectangle(centerX, y + 36, 300, 32, 0x313638).setStrokeStyle(2, 0xf9c22b);
    this.nameText = this.add.text(centerX, y + 36, '', {
      fontFamily: 'Georgia', fontSize: '18px', color: '#ffffff',
    }).setOrigin(0.5);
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
  }

  // Show the typed name with a caret, or the grey suggestion when empty.
  showName(caretOn) {
    if (!this.nameText) return;
    if (this.villageName.length === 0) {
      this.nameText.setText((caretOn ? '|' : ' ') + this.suggestedName).setColor('#7f708a');
    } else {
      this.nameText.setText(this.villageName + (caretOn ? '|' : ' ')).setColor('#ffffff');
    }
  }

  // The Settings window: a dark layer and a box with the settings page
  // (makeSettingsPage in settings-menu.js).
  openSettings() {
    const centerX = VIEW_WIDTH / 2;
    const boxH = SETTINGS_PAGE_HEIGHT + 90;
    const top = VIEW_HEIGHT / 2 - boxH / 2;
    const win = this.add.container(0, 0).setDepth(100);
    win.add([
      // Interactive, so clicks don't reach the buttons behind it.
      this.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 0x2e222f, 0.6).setOrigin(0, 0).setInteractive(),
      this.add.rectangle(centerX, top, SETTINGS_PAGE.width + 40, boxH, 0x2e222f, 0.97).setOrigin(0.5, 0).setStrokeStyle(2, 0xf9c22b),
      this.add.text(centerX, top + 18, 'Settings', {
        fontFamily: 'Georgia', fontSize: '24px', color: '#f9c22b', fontStyle: 'bold',
      }).setOrigin(0.5, 0),
      makeSettingsPage(this, centerX, top + 66, () => win.destroy(), false),
    ]);
  }

  // The Load window: a dark layer, a box with the save slots (see
  // makeLoadList in pause-menu.js) and a Back button.
  openLoadList(loadMessage) {
    const centerX = VIEW_WIDTH / 2;
    const listH = SAVE_SLOTS.length * LOAD_ROW_HEIGHT;
    const boxH = listH + 130;
    const top = VIEW_HEIGHT / 2 - boxH / 2;
    const win = this.add.container(0, 0).setDepth(100);
    const close = () => win.destroy();
    const back = this.add.text(centerX, top + 70 + listH + 10, 'Back', {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#625565', padding: { x: 0, y: 6 }, fixedWidth: 160, align: 'center',
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    back.on('pointerdown', close);
    win.add([
      // Interactive, so clicks don't reach the buttons behind it.
      this.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 0x2e222f, 0.6).setOrigin(0, 0).setInteractive(),
      this.add.rectangle(centerX, top, 420, boxH, 0x2e222f, 0.97).setOrigin(0.5, 0).setStrokeStyle(2, 0xf9c22b),
      this.add.text(centerX, top + 18, 'Load', {
        fontFamily: 'Georgia', fontSize: '24px', color: '#f9c22b', fontStyle: 'bold',
      }).setOrigin(0.5, 0),
      makeLoadList(this, centerX, top + 64, (key) => {
        const result = readSaveData(key);
        if (result.error) {
          close();
          loadMessage.setText(result.error);
        } else {
          this.scene.start('Colony', { save: result.save });
        }
      }),
      back,
    ]);
  }

  // Make a centered row of buttons, one for each entry in "options" (PLACES
  // or ERAS). Clicking one calls onChoose with its key ('europe', 'medieval'...).
  makeButtonRow(options, y, onChoose) {
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#625565', padding: { x: 12, y: 6 },
    };
    // Make the buttons in a row first, then center the whole row
    // (the same trick as the speed buttons).
    let x = 0;
    const buttons = Object.keys(options).map((key) => {
      const option = options[key];
      // Eras show their year too, on a second line (five in a row would be
      // too wide on one): "Middle Ages / 1345 AD".
      const label = option.startYear !== undefined
        ? option.name + '\n' + formatYear(option.startYear)
        : option.name;
      const button = this.add.text(x, y, label, { ...buttonStyle, align: 'center' })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => onChoose(key));
      x += button.width + 10;
      return { key: key, button: button };
    });
    const startX = VIEW_WIDTH / 2 - (x - 10) / 2;
    for (const b of buttons) {
      b.button.x += startX;
    }
    return buttons;
  }

  // Color the chosen buttons yellow and the rest gray, and show the
  // description of the chosen place.
  showChoices() {
    const paint = (buttons, chosenKey) => {
      for (const b of buttons) {
        if (b.key === chosenKey) {
          b.button.setBackgroundColor('#f9c22b').setColor('#2e222f');
        } else {
          b.button.setBackgroundColor('#625565').setColor('#ffffff');
        }
      }
    };
    paint(this.placeButtons, this.chosenPlace);
    paint(this.eraButtons, this.chosenEra);
    this.placeDescription.setText(PLACES[this.chosenPlace].description);
    // What the era is like in the chosen place (see PLACES eras).
    this.eraDescription.setText(eraData(this.chosenPlace, this.chosenEra).description);
    // A new suggested village name for this place and era (see makeNameBox).
    this.suggestedName = randomVillageName(this.chosenPlace, this.chosenEra);
    this.showName(true);
  }
}


