// start-scene.js - part of Historia (see DESIGN.md for how the files fit together).
//  The start screen: choose a place and an era, then Start (or Load).

// ---------------------------------------------------------------------
//  THE START SCREEN - choose a place and an era, then click Start
// ---------------------------------------------------------------------
class StartScene extends Phaser.Scene {

  constructor() {
    super('Start');
  }

  create() {
    // What's chosen right now. These are keys of PLACES and ERAS.
    this.chosenPlace = DEFAULT_PLACE;
    this.chosenEra = DEFAULT_ERA;

    const centerX = VIEW_WIDTH / 2;

    // Title and subtitle.
    this.add.text(centerX, 80, 'HISTORIA', {
      fontFamily: 'Georgia', fontSize: '56px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(centerX, 135, 'Found your village', {
      fontFamily: 'Georgia', fontSize: '22px', color: '#cccccc',
    }).setOrigin(0.5);

    // A row of buttons for the place, and the chosen place's description.
    this.add.text(centerX, 200, 'Place', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.placeButtons = this.makeButtonRow(PLACES, 235, (key) => {
      this.chosenPlace = key;
      this.showChoices();
    });
    this.placeDescription = this.add.text(centerX, 280, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#aaaaaa', fontStyle: 'italic',
    }).setOrigin(0.5);

    // A row of buttons for the era. The label shows the starting year.
    this.add.text(centerX, 330, 'Era', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.eraButtons = this.makeButtonRow(ERAS, 365, (key) => {
      this.chosenEra = key;
      this.showChoices();
    });

    // The New game button. It saves the choice in the registry (the shared
    // notebook every scene can read) and switches to the colony.
    const startButton = this.add.text(centerX, 460, 'New game', {
      fontFamily: 'Arial', fontSize: '26px', color: '#000000', fontStyle: 'bold',
      backgroundColor: '#2ecc71', padding: { x: 30, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    startButton.on('pointerdown', () => {
      this.registry.set('place', this.chosenPlace);
      this.registry.set('era', this.chosenEra);
      // scene.start closes this scene and starts the colony.
      this.scene.start('Colony');
    });

    // Load saved game: start the colony from the save instead. Greyed out
    // when there's no save yet.
    const canLoad = hasSave();
    const loadButton = this.add.text(centerX, 520, 'Load saved game', {
      fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
      color: canLoad ? '#ffffff' : '#777777',
      backgroundColor: canLoad ? '#2c3e50' : '#222222', padding: { x: 16, y: 6 },
    }).setOrigin(0.5);
    const loadMessage = this.add.text(centerX, 552, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ff6b6b',
    }).setOrigin(0.5);
    if (canLoad) {
      loadButton.setInteractive({ useHandCursor: true });
      loadButton.on('pointerdown', () => {
        const result = readSaveData();
        if (result.error) {
          loadMessage.setText(result.error);   // for example a save from an old version
        } else {
          this.scene.start('Colony', { save: result.save });
        }
      });
    }

    this.showChoices();
  }

  // Make a centered row of buttons, one for each entry in "options" (PLACES
  // or ERAS). Clicking one calls onChoose with its key ('normandy', 'medieval'...).
  makeButtonRow(options, y, onChoose) {
    const buttonStyle = {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#444444', padding: { x: 12, y: 6 },
    };
    // Make the buttons in a row first, then center the whole row
    // (the same trick as the speed buttons).
    let x = 0;
    const buttons = Object.keys(options).map((key) => {
      const option = options[key];
      // Eras show their year too: "Medieval (1200 AD)".
      const label = option.startYear !== undefined
        ? option.name + ' (' + formatYear(option.startYear) + ')'
        : option.name;
      const button = this.add.text(x, y, label, buttonStyle)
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
          b.button.setBackgroundColor('#f1c40f').setColor('#000000');
        } else {
          b.button.setBackgroundColor('#444444').setColor('#ffffff');
        }
      }
    };
    paint(this.placeButtons, this.chosenPlace);
    paint(this.eraButtons, this.chosenEra);
    this.placeDescription.setText(PLACES[this.chosenPlace].description);
  }
}


