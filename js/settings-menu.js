// settings-menu.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Settings page: volumes, UI size, fullscreen, colourblind colours,
//  tutorial hints.
//  The options themselves live in options.js. The page is used by the pause
//  menu (Esc) and the start screen.

const SETTINGS_PAGE = { width: 400, rowHeight: 46 };
// How long the page is, from its top to the bottom of the Back button.
const SETTINGS_PAGE_HEIGHT = SETTINGS_PAGE.rowHeight * 7 + 40;

// Fullscreen is remembered, but a browser only allows it after a click.
// So when it's on, the first click of the session goes fullscreen.
let fullscreenAsked = false;
function fullscreenOnFirstClick(scene) {
  if (fullscreenAsked) {
    return;
  }
  fullscreenAsked = true;
  // Leaving fullscreen with Esc or F11 turns the option off too.
  scene.game.scale.on('leavefullscreen', () => setOption('fullscreen', false));
  scene.game.scale.on('enterfullscreen', () => setOption('fullscreen', true));
  if (options.fullscreen) {
    scene.input.once('pointerup', () => {
      if (!scene.scale.isFullscreen) {
        scene.scale.startFullscreen();
      }
    });
  }
}

// Make the page as a container (centered on cx, starting at top).
// inGame: true in the pause menu, where changing the UI size asks before
// reloading the page (unsaved progress would be lost).
function makeSettingsPage(scene, cx, top, onBack, inGame) {
  const page = scene.add.container(0, 0);
  const left = cx - SETTINGS_PAGE.width / 2;
  const right = cx + SETTINGS_PAGE.width / 2;
  const rowH = SETTINGS_PAGE.rowHeight;
  const label = (y, text) => page.add(scene.add.text(left, y + 6, text, {
    fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', fontStyle: 'bold',
  }));
  const button = (x, y, text, width, action, onUp) => {
    const b = scene.add.text(x, y, text, {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#444444', padding: { x: 0, y: 6 }, fixedWidth: width, align: 'center',
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    b.on(onUp ? 'pointerup' : 'pointerdown', action);
    page.add(b);
    return b;
  };
  const pick = (b, on) => b.setBackgroundColor(on ? '#8a6d1a' : '#444444');

  // Volumes: - 60% +, in steps of 10%.
  const volumeRow = (y, text, key) => {
    label(y, text);
    const value = scene.add.text(right - 70, y + 6, '', {
      fontFamily: 'Arial', fontSize: '15px', color: '#f1c40f', fontStyle: 'bold',
      fixedWidth: 56, align: 'center',
    }).setOrigin(0.5, 0);
    page.add(value);
    const show = () => value.setText(Math.round(options[key] * 100) + '%');
    const change = (step) => {
      setOption(key, Math.round(Phaser.Math.Clamp(options[key] + step, 0, 1) * 10) / 10);
      show();
    };
    button(right - 125, y, '−', 34, () => change(-0.1));
    button(right - 15, y, '+', 34, () => change(0.1));
    show();
  };
  volumeRow(top, 'Master volume', 'master');
  volumeRow(top + rowH, 'Interface sounds', 'ui');

  // UI size: the size the game is drawn at (UI_SIZES). It takes a reload.
  const sizeY = top + rowH * 2;
  label(sizeY, 'UI size');
  const note = scene.add.text(cx, sizeY + 34, '', {
    fontFamily: 'Arial', fontSize: '12px', color: '#aaaaaa', align: 'center',
  }).setOrigin(0.5, 0);
  page.add(note);
  const reload = button(right - 40, sizeY + 32, 'Reload', 80, () => location.reload()).setVisible(false);
  const sizeButtons = {};
  const sizeKeys = Object.keys(UI_SIZES);
  const sizeWidth = 82;
  sizeKeys.forEach((key, i) => {
    const x = right - (sizeKeys.length - i) * (sizeWidth + 4) + sizeWidth / 2;
    sizeButtons[key] = button(x, sizeY, UI_SIZES[key].label, sizeWidth, () => {
      setOption('uiSize', key);
      if (!inGame) {
        location.reload();   // the start screen: nothing to lose
        return;
      }
      showSizes();
    });
  });
  const showSizes = () => {
    for (const key of sizeKeys) {
      pick(sizeButtons[key], key === options.uiSize);
    }
    const changed = UI_SIZES[options.uiSize].width !== VIEW_WIDTH;
    note.setText(changed ? 'Applies after a reload (unsaved progress is lost).' : '');
    note.setX(changed ? cx - 40 : cx);
    reload.setVisible(changed);
  };
  showSizes();

  // Fullscreen. Browsers only allow it from a click, so this button works
  // when the mouse button goes up.
  const fullY = top + rowH * 3 + 16;
  label(fullY, 'Fullscreen');
  const fullLabel = () => (scene.scale.isFullscreen ? 'On' : 'Off');
  const fullButton = button(right - 50, fullY, fullLabel(), 100, () => {
    scene.scale.toggleFullscreen();
  }, true);
  const showFull = () => fullButton.setText(fullLabel());
  scene.scale.on('enterfullscreen', showFull);
  scene.scale.on('leavefullscreen', showFull);
  page.once('destroy', () => {
    scene.scale.off('enterfullscreen', showFull);
    scene.scale.off('leavefullscreen', showFull);
  });

  // Colourblind colours (PALETTES in options.js).
  const colorY = top + rowH * 4 + 16;
  label(colorY, 'Colourblind colours');
  const colorLabel = () => (options.palette === 'colorblind' ? 'On' : 'Off');
  const colorButton = button(right - 50, colorY, colorLabel(), 100, () => {
    setOption('palette', options.palette === 'colorblind' ? 'normal' : 'colorblind');
    colorButton.setText(colorLabel());
    if (scene.colony) {
      scene.colony.drawMap();   // the "take down" marks
    }
  });

  // Tutorial hints (hints.js): on or off, and "Show again" to see every
  // hint from the start.
  const hintY = top + rowH * 5 + 16;
  label(hintY, 'Tutorial hints');
  const hintLabel = () => (options.hints ? 'On' : 'Off');
  const hintButton = button(right - 50, hintY, hintLabel(), 100, () => {
    setOption('hints', !options.hints);
    hintButton.setText(hintLabel());
  });
  button(right - 165, hintY, 'Show again', 110, () => {
    resetHints();   // (hints.js)
    hintButton.setText(hintLabel());
    if (scene.showNote) {
      scene.showNote('Every hint will show again');
    }
  });

  button(cx, top + rowH * 6 + 30, 'Back', 160, onBack);
  return page;
}
