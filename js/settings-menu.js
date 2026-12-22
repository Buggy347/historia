// settings-menu.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Settings page: volumes, UI size, fullscreen, colourblind colours,
//  tutorial hints, and a second page: which event banners pause the game.
//  The options themselves live in options.js. The page is used by the pause
//  menu (Esc) and the start screen.

// width: of the page; rowHeight: from one setting to the next.
const SETTINGS_PAGE = { width: 400, rowHeight: 46 };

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

// Make the page as a container (centered on cx, starting at top). Its
// height (from top to the bottom of the Back button) is page.pageHeight.
// inGame: true in the pause menu, where changing the UI size asks before
// reloading the page (unsaved progress would be lost).
// The settings are a list of rows (SETTINGS_ROWS below): a new setting is
// one more entry there. page.showRows() goes back to them from the second
// page (the banners).
function makeSettingsPage(scene, cx, top, onBack, inGame) {
  const page = scene.add.container(0, 0);
  const rows = scene.add.container(0, 0);                         // the settings
  const banners = scene.add.container(0, 0).setVisible(false);    // which banners pause
  page.add([rows, banners]);
  let into = rows;   // where the makers below put their things
  const left = cx - SETTINGS_PAGE.width / 2;
  const right = cx + SETTINGS_PAGE.width / 2;
  // A button of the page, centred on x. (onUp: it acts when the mouse
  // button goes up: fullscreen needs that.)
  const button = (x, y, text, width, action, onUp) => {
    const b = uiButton(scene, x, y, text, onUp ? null : action,
      { size: 'big', pad: { x: 0, y: 6 }, width: width, origin: [0.5, 0] });
    if (onUp) {
      b.on('pointerup', action);
    }
    into.add(b);
    return b;
  };
  // An On / Off button on the right of a row.
  const toggle = (y, isOn, action, onUp) => {
    const b = button(right - 50, y, '', 100, () => {
      action();
      show();
    }, onUp);
    const show = () => b.setText(isOn() ? 'On' : 'Off');
    show();
    return { button: b, show: show };
  };

  // Volumes: - 60% +, in steps of 10%.
  const volume = (y, key) => {
    const value = uiText(scene, right - 70, y + 6, '', 'heading', { color: THEME.color.title, fixedWidth: 56, align: 'center' })
      .setOrigin(0.5, 0);
    into.add(value);
    const show = () => value.setText(Math.round(options[key] * 100) + '%');
    const change = (step) => {
      setOption(key, Math.round(Phaser.Math.Clamp(options[key] + step, 0, 1) * 10) / 10);
      show();
    };
    button(right - 125, y, '−', 34, () => change(-0.1));
    button(right - 15, y, '+', 34, () => change(0.1));
    show();
  };

  // UI size: the size the game is drawn at (UI_SIZES). It takes a reload;
  // a note and a Reload button show under the row when it has changed.
  const uiSize = (y) => {
    const note = uiText(scene, cx, y + 34, '', 'small', { color: THEME.color.dim, align: 'center' }).setOrigin(0.5, 0);
    into.add(note);
    const reload = button(right - 40, y + 32, 'Reload', 80, () => location.reload()).setVisible(false);
    const sizeKeys = Object.keys(UI_SIZES);
    const sizeWidth = 82;
    const sizeButtons = {};
    const showSizes = () => {
      for (const key of sizeKeys) {
        paintButton(sizeButtons[key], key === options.uiSize ? 'picked' : 'normal');
      }
      const changed = UI_SIZES[options.uiSize].width !== VIEW_WIDTH;
      note.setText(changed ? 'Applies after a reload (unsaved progress is lost).' : '');
      note.setX(changed ? cx - 40 : cx);
      reload.setVisible(changed);
    };
    sizeKeys.forEach((key, i) => {
      const x = right - (sizeKeys.length - i) * (sizeWidth + THEME.gap) + sizeWidth / 2;
      sizeButtons[key] = button(x, y, UI_SIZES[key].label, sizeWidth, () => {
        setOption('uiSize', key);
        if (!inGame) {
          location.reload();   // the start screen: nothing to lose
          return;
        }
        showSizes();
      });
    });
    showSizes();
  };

  // Fullscreen. Browsers only allow it from a click, so this button works
  // when the mouse button goes up. (It also follows F11 and Esc.)
  const fullscreen = (y) => {
    const t = toggle(y, () => scene.scale.isFullscreen, () => scene.scale.toggleFullscreen(), true);
    scene.scale.on('enterfullscreen', t.show);
    scene.scale.on('leavefullscreen', t.show);
    page.once('destroy', () => {
      scene.scale.off('enterfullscreen', t.show);
      scene.scale.off('leavefullscreen', t.show);
    });
  };

  // Colourblind colours (PALETTES in options.js).
  const colorblind = (y) => toggle(y, () => options.palette === 'colorblind', () => {
    setOption('palette', options.palette === 'colorblind' ? 'normal' : 'colorblind');
    if (scene.colony) {
      scene.colony.drawMap();   // the "take down" marks
    }
  });

  // Tutorial hints (hints.js): on or off, and "Show again" to see every
  // hint from the start.
  const hints = (y) => {
    const t = toggle(y, () => options.hints, () => setOption('hints', !options.hints));
    button(right - 165, y, 'Show again', 110, () => {
      resetHints();   // (hints.js)
      t.show();
      if (scene.showNote) {
        scene.showNote('Every hint will show again');
      }
    });
  };

  // Which event banners pause the game: opens the second page.
  const pausing = (y) => {
    button(right - 50, y, 'Choose', 100, () => {
      rows.setVisible(false);
      banners.setVisible(true);
    });
  };

  // The rows, top to bottom: a label on the left, the controls on the
  // right; "more": extra room under the row.
  const SETTINGS_ROWS = [
    { label: 'Master volume', make: (y) => volume(y, 'master') },
    { label: 'Interface sounds', make: (y) => volume(y, 'ui') },
    { label: 'UI size', make: uiSize, more: 16 },
    { label: 'Fullscreen', make: fullscreen },
    { label: 'Colourblind colours', make: colorblind },
    { label: 'Tutorial hints', make: hints },
    { label: 'Banners that pause', make: pausing },
  ];
  let y = top;
  for (const row of SETTINGS_ROWS) {
    rows.add(uiText(scene, left, y + 6, row.label, 'heading'));
    row.make(y);
    y += SETTINGS_PAGE.rowHeight + (row.more || 0);
  }
  const back = button(cx, y + 14, 'Back', 160, onBack);
  page.pageHeight = back.y + back.height - top;

  // The second page: a row for each group of banners (BANNERS). Its Back
  // button is in the same place, so the window doesn't have to change.
  into = banners;
  banners.add(uiText(scene, cx, top, 'Off: the game goes on, and the event is a line on the left (click it to read).\nQuestions always pause.',
    'small', { color: THEME.color.dim, align: 'center' }).setOrigin(0.5, 0));
  const groups = Object.keys(BANNERS.groups);
  const step = Math.min(SETTINGS_PAGE.rowHeight, (back.y - top - 44) / groups.length);
  groups.forEach((key, i) => {
    const rowY = Math.round(top + 42 + i * step);
    banners.add(uiText(scene, left, rowY + 6, BANNERS.groups[key], 'heading'));
    toggle(rowY, () => !options.quietBanners.includes(key), () => {
      const quiet = options.quietBanners;
      setOption('quietBanners', quiet.includes(key) ? quiet.filter((k) => k !== key) : [...quiet, key]);
    });
  });
  page.showRows = () => {
    rows.setVisible(true);
    banners.setVisible(false);
  };
  button(cx, back.y, 'Back', 160, page.showRows);
  return page;
}
