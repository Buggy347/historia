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
    useViewCamera(this);   // lay out in view pixels (see ui-kit.js)
    clickSounds(this);   // buttons click (see sound.js)
    // The cards on the left: white text on a dark see-through box.
    const cardStyle = uiStyle('big', { backgroundColor: '#000000aa', padding: { x: 6, y: 3 } });

    // Night: a dark blue sheet over the whole map, under everything else on
    // this layer. How see-through it is follows the time of day (see sleep.js).
    this.nightShade = this.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, NIGHT.color)
      .setOrigin(0, 0).setAlpha(0).setDepth(-100);

    // The cards on the left, one under the other, below the top bar (the
    // date, stability, power and food are in the top bar, see top-bar.js).
    const lineY = (i) => TOP_BAR_HEIGHT + 8 + i * 26;

    // Where and when the village is: its name, the place, and the
    // era of this year (it follows the calendar, see eraNow in calendar.js).
    // (The other cards are in title case, see title-case.js; not this one:
    // the player typed the name.)
    const place = PLACES[this.registry.get('place')] || PLACES[DEFAULT_PLACE];
    const colony = this.scene.get('Colony');
    const placeText = this.add.text(8, lineY(0), '', cardStyle);
    const showPlace = () => placeText.setText(colony.villageName + ' · ' + place.name + ' · ' + colony.eraNow().name);
    showPlace();
    this.listen('date', showPlace);

    // This year's harvest, below the place: green when good, red when bad.
    const harvestText = titled(this.add.text(8, lineY(1), '', cardStyle));
    const showHarvest = (value) => {
      const names = { good: 'Good', normal: 'Normal', bad: 'Bad' };
      const colors = { good: COLORS.good, normal: THEME.color.text, bad: COLORS.danger };
      harvestText.setText('Harvest: ' + names[value]).setColor(colors[value]);
    };
    showHarvest(this.registry.get('harvest'));
    this.listen('harvest', (parent, value) => showHarvest(value));

    // What the village is researching, below the harvest (see research.js).
    const researchText = titled(this.add.text(8, lineY(2), this.registry.get('research'), cardStyle));
    this.listen('research', (parent, value) => researchText.setText(value));

    // How warm it is outdoors, below the research (see warmth.js). Light blue
    // when it's cold. Updated every frame (setText only redraws on a change).
    this.temperatureText = titled(this.add.text(8, lineY(3), '', cardStyle));

    // Effects going on, like a war nearby (see EFFECTS), below the
    // temperature, in orange: one line each, with the days left.
    // (Hidden when there are none: an empty text would still show its dark box.)
    const effectsText = titled(this.add.text(8, lineY(4), this.registry.get('effects') || '',
      { ...cardStyle, color: COLORS.warning }));
    effectsText.setVisible(effectsText.text !== '');
    this.effectsText = effectsText;   // alerts stack below it (see alerts.js)
    // Hover: the rules of each effect (the banners only tell the story, see
    // effectsTooltip in calendar.js).
    this.addTooltip(effectsText, () => this.colony.effectsTooltip());
    // Click, while a quest is among them: the quest card (see quest-window.js).
    const showHand = () => { effectsText.input.cursor = colony.quests.length > 0 ? 'pointer' : false; };
    showHand();
    effectsText.on('pointerdown', () => {
      if (this.colony.quests.length > 0) {
        this.toggleQuestCard();
      }
    });
    this.listen('effects', (parent, value) => {
      showHand();
      effectsText.setText(value).setColor(COLORS.warning).setVisible(!!value);
      effectsText.input.hitArea.setSize(effectsText.width, effectsText.height);   // (it grows with the lines)
      this.layoutAlerts();
    });
    this.makeAlerts();

    // (The list of controls, CONTROLS in data/help.js, is the help screen: H,
    // or Esc, then Controls.)

    // Rectangles on screen that belong to the UI (the panel, the speed
    // buttons). Clicks inside them are ignored by the map. See isOverUI().
    this.uiAreas = [];

    // The mouse wheel: the first wheel target under the mouse (the one on
    // top, see addWheelTarget) scrolls; over none, the map zooms (input.js).
    this.wheelTargets = [];
    this.input.on('wheel', (pointer, objectsUnderPointer, deltaX, deltaY) => {
      const at = viewPoint(pointer);
      const target = this.wheelTargetAt(at.x, at.y);
      if (target) {
        target.scroll(Math.sign(deltaX), Math.sign(deltaY), pointer);
      }
    });

    this.makeVillagerPanel();
    // The villager list scrolls under the mouse wheel (below everything else).
    this.addWheelTarget((x, y) => rectContains(this.villagerListArea, x, y),
      (dx, dy) => this.scrollVillagerList(dy), 0);
    this.makeInfoWindow();  // the villager info window (I), see villager-info.js
    this.makeTopBar();      // Menu, speed, date, stability, power, food (see top-bar.js)
    this.makeHoverInfo();
    this.makeTooltip();
    this.makeBanner();
    this.makeDevPanel();
    this.makeBottomBar();    // Villagers and Build (the Build panel explains build mode)
    this.makePauseMenu();
    this.makeHintBox();      // tutorial hints (see hints.js)
    // Windows on top of everything catch the mouse wheel, so nothing under
    // them scrolls (and the map doesn't zoom).
    this.addWheelTarget(() => this.menuOpen, () => {}, 100);
    this.addWheelTarget((x, y) => !this.bannerArea.hidden && rectContains(this.bannerArea, x, y), () => {}, 50);
    this.addWheelTarget((x, y) => !this.infoArea.hidden && rectContains(this.infoArea, x, y), () => {}, 40);
    this.addWheelTarget((x, y) => !this.devArea.hidden && rectContains(this.devArea, x, y), () => {}, 30);

    // A short note at the top ("Game saved"), which fades away by itself.
    this.note = uiText(this, VIEW_WIDTH / 2, 104, '', 'big', {
      fontStyle: 'bold', backgroundColor: '#000000cc', padding: { x: 10, y: 4 },
    }).setOrigin(0.5, 0).setVisible(false).setDepth(THEME.depth.note);   // above the pause menu

    // Keyboard keys outlive a scene restart (when a game is loaded), so
    // remove them when this scene shuts down.
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));

    // A banner the colony asked for before this UI existed ("Game loaded").
    const pending = this.colony.pendingEvent;
    if (pending) {
      this.showBanner({ title: pending.title, text: pending.text, final: pending.final, unsaved: true });
      this.colony.pendingEvent = null;
    }
    // ...then the banners of a loaded game that were showing or waiting when
    // it was saved, questions too (see bannersToSave). Not written in the
    // chronicle again: they're already in it.
    for (const b of this.colony.savedBanners || []) {
      if (!this.colony.gameOver && b && typeof b.title === 'string' && typeof b.text === 'string') {
        this.showBanner({ title: b.title, text: b.text, final: false, ask: b.ask || null });
      }
    }
    this.colony.savedBanners = [];
    // A village with no leader (a new game, an older save) asks for one now
    // (see leader.js), after the banners above. (Screenshot mode: the eldest
    // leads at once, so no banner covers the screen.)
    if (SHOT && !colony.leader && colony.eldersCandidates().length > 0) {
      const v = colony.eldersCandidates()[0];
      colony.crownLeader(v.id, colony.rollLeaderTraits(v));
    } else {
      colony.checkLeader();
    }
    runShot(this);   // screenshot mode only (shots.js)
  }

  // A place where the mouse wheel scrolls something instead of zooming the
  // map: isOver(x, y) says if the mouse is on it, scroll(dx, dy, pointer)
  // scrolls it (dx, dy: -1, 0 or 1). Where several overlap, the highest
  // priority wins (what's drawn on top: an open panel before the villager list).
  addWheelTarget(isOver, scroll, priority) {
    this.wheelTargets.push({ isOver, scroll, priority: priority || 0 });
    this.wheelTargets.sort((a, b) => b.priority - a.priority);
  }

  // The wheel target under the mouse, or null.
  wheelTargetAt(x, y) {
    return (this.wheelTargets || []).find((t) => t.isOver(x, y)) || null;
  }

  // Does the mouse wheel scroll something here (instead of zooming the map)?
  wheelScrollsHere(x, y) {
    return !!this.wheelTargetAt(x, y);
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
    this.note.setText(shortMessage(text)).setAlpha(1).setVisible(true);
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

    // A window (ui-kit.js): a box with a yellow edge and a big title. Things
    // inside its container are placed from its top-left corner. (Over panels.)
    const win = uiWindow(this, { x: x, y: y, width: width, height: height, title: '', depth: THEME.depth.banner });
    this.banner = win.container;
    this.bannerWindow = win;
    this.bannerTitle = win.title;
    // Long titles (two full names: "... and ... are a couple") wrap onto a
    // second line instead of running off the box (see fitBanner).
    this.bannerTitle.setWordWrapWidth(width - 40).setAlign('center');
    this.bannerText = uiText(this, width / 2, 62, '', 'heading', {
      fontStyle: 'normal', align: 'center', plain: true,   // (a story: not in title case)
      wordWrap: { width: width - 40 },   // wrap long lines inside the box
    }).setOrigin(0.5, 0);
    // OK: carry on at the speed from before the event.
    const okButton = uiButton(this, width / 2, height - 22, 'OK', () => this.colony.setSpeed(this.colony.lastSpeed),
      { size: 'large', pad: { x: 24, y: 6 }, paint: 'picked', origin: [0.5, 1] });
    this.bannerOk = okButton;
    // "(+2 more)" in the top right corner: banners waiting behind this one.
    this.bannerMore = uiText(this, width - 10, 6, '', 'small', { color: THEME.color.dim }).setOrigin(1, 0);
    this.banner.add([this.bannerText, okButton, this.bannerMore]);

    // Some events ask a question instead ("Welcome" or "Turn away"): then one
    // button per answer shows instead of OK (made as needed, see bannerButton).
    // Clicking one does what it says, then the game carries on, like OK.
    this.bannerChoices = [];
    this.bannerChoiceButtons = [];

    // A box to type a name in (a newborn's), shown for questions with a name
    // to offer (ask.name, see ASKS.nameChild). Enter = the first answer.
    this.bannerNameBox = uiTextBox(this, { x: width / 2, width: 260, maxLength: FAMILY.nameLength,
      active: () => !this.menuOpen,   // (not under the pause menu, which has a name box of its own)
      onEnter: () => { if (this.bannerChoices.length > 0) this.chooseBanner(0); } });
    this.bannerNameBox.setVisible(false);
    this.banner.add(this.bannerNameBox.objects);

    // Banners that are waiting their turn (when two events happen at once),
    // and the one showing: plain data { title, text, final, ask, unsaved },
    // so they can be saved (see bannersToSave).
    this.bannerQueue = [];
    this.bannerNow = null;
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
    // Power spent (or gained) while a question is open: what can be picked may change.
    this.listen('stability', () => this.paintBannerChoices());
  }

  // Show a banner: { title, text, final, ask, unsaved }. "final" = the game is
  // over: no OK button. "ask" (if given) is a question (see ASKS in
  // choices.js): its buttons show instead of OK. While a question is open,
  // the game can't be unpaused (see colony.setSpeed): the player has to pick
  // one. "unsaved": not kept in a save ("Game loaded"). If another banner is
  // already showing, this one waits its turn (except the final one, which
  // shows straight away).
  showBanner(banner) {
    if (this.banner.visible && !banner.final) {
      this.bannerQueue.push(banner);
      this.showBannerMore();
      return;
    }
    if (banner.final) {
      this.bannerQueue = [];   // nothing else matters once the village is gone
    }
    this.bannerNow = banner;
    this.showBannerMore();
    this.bannerTitle.setText(banner.title);
    this.bannerText.setText(banner.text);
    this.bannerChoices = this.colony.askChoices(banner.ask, banner.title);
    const asking = this.bannerChoices.length > 0;
    this.colony.choicePending = asking;
    this.bannerOk.setVisible(!banner.final && !asking);
    this.bannerChoiceButtons.forEach((button) => button.setVisible(false));
    this.bannerChoices.forEach((choice, i) => this.bannerButton(i, choice.label).setVisible(true));
    this.paintBannerChoices();
    this.showBannerNameBox(asking && banner.ask && banner.ask.name ? banner.ask.name : null);
    this.fitBanner();
    this.banner.setVisible(true);
    this.bannerArea.hidden = false;
  }

  // How many banners are waiting behind the one showing: "(+2 more)", or nothing.
  showBannerMore() {
    const n = this.bannerQueue.length;
    this.bannerMore.setText(n > 0 ? '(+' + n + ' more)' : '');
  }

  // Can this answer be picked now? (Its "can", see ASKS; none = always.)
  canChoose(choice) {
    return !choice.can || choice.can();
  }

  // Colour the answers: the first green, the others pale, and grey for one
  // the village can't afford now (it doesn't react to clicks: no hand
  // cursor, so no click sound either).
  paintBannerChoices() {
    this.bannerChoices.forEach((choice, i) => {
      const button = this.bannerChoiceButtons[i];
      const can = this.canChoose(choice);
      paintButton(button, !can ? 'locked' : i === 0 ? 'go' : 'pale');
      button.input.cursor = can ? 'pointer' : 'default';
    });
  }

  // The banner's answer button number i (made the first time), with this
  // label: as wide as its label, 120 pixels at least. (Its colour: see
  // paintBannerChoices.)
  bannerButton(i, label) {
    if (!this.bannerChoiceButtons[i]) {
      const button = uiButton(this, 0, 0, '', () => this.chooseBanner(i),
        { size: 'large', origin: [0.5, 1] });
      this.addTooltip(button, () => this.bannerChoiceTip(i));
      this.banner.add(button);
      this.bannerChoiceButtons[i] = button;
    }
    const button = this.bannerChoiceButtons[i];
    button.setPadding(14, 7).setText(label);
    if (button.width < 120) {
      button.setPadding((120 - (button.width - 28)) / 2, 7);   // (centred in 120)
    }
    return button;
  }

  // The tooltip of the banner's answer number i: what it does (its "about",
  // see ASKS), one line each, and why it's grey if it is.
  bannerChoiceTip(i) {
    const choice = this.bannerChoices[i];
    if (!choice) {
      return '';
    }
    const lines = choice.about ? choice.about() : [];
    return [...lines.map((line) => (lines.length > 1 ? '• ' : '') + line),
      ...(this.canChoose(choice) ? [] : ["You can't afford this now."])].join('\n');
  }

  // Show the banner's name box with this name offered (empty, ready to type),
  // or hide it (null). While it shows, the colony's keys are off, so typing
  // a "b" doesn't open the Build panel.
  showBannerNameBox(name) {
    const box = this.bannerNameBox;
    box.clear();
    box.setSuggestion(name || '');
    box.setVisible(!!name);
    this.updateColonyKeys();
  }

  // The colony's keys are off while there's a name to type (a newborn's, or a
  // save's in the pause menu).
  updateColonyKeys() {
    const typing = [this.bannerNameBox, this.saveNameBox].some((box) => box && box.box.visible);
    const keys = this.colony.input.keyboard;
    if (!typing && !keys.enabled) {
      keys.resetKeys();   // (no key left "held down" from before)
    }
    keys.enabled = !typing;
  }

  // Make the banner tall enough for its text (220 at least), still in the
  // middle of the screen, with the buttons at its bottom: in a row if they
  // fit side by side, else one under the other.
  fitBanner() {
    const width = this.bannerWindow.width;
    const buttons = this.bannerChoiceButtons.filter((b) => b.visible);
    const gap = 12;
    const rowWidth = buttons.reduce((sum, b) => sum + b.width, 0) + gap * Math.max(0, buttons.length - 1);
    const stacked = rowWidth > width - 40;
    const buttonHeight = buttons.length > 0 ? buttons[0].height : 0;
    const extra = stacked ? (buttons.length - 1) * (buttonHeight + 8) : 0;
    // The text starts under the title (62 for a one-line title).
    this.bannerText.y = Math.max(62, Math.ceil(this.bannerTitle.y + this.bannerTitle.height + 14));
    // The name box (if showing) goes under the text.
    const nameBox = this.bannerNameBox;
    const boxRoom = nameBox.box.visible ? nameBox.height + 14 : 0;
    nameBox.at(Math.ceil(this.bannerText.y + this.bannerText.height + 14));
    const height = Math.max(220, Math.ceil(this.bannerText.y + this.bannerText.height + boxRoom + 60 + extra));
    this.bannerWindow.resize(width, height);
    this.bannerOk.y = height - 22;
    let x = width / 2 - rowWidth / 2;
    buttons.forEach((button, i) => {
      if (stacked) {
        button.setPosition(width / 2, height - 22 - (buttons.length - 1 - i) * (buttonHeight + 8));
      } else {
        button.setPosition(x + button.width / 2, height - 22);
        x += button.width + gap;
      }
    });
    this.banner.y = VIEW_HEIGHT / 2 - height / 2;
    this.bannerArea.y = this.banner.y;
    this.bannerArea.height = height;
  }

  // The banners to keep in a save (see makeSaveData): the one showing, then
  // the ones waiting, as plain data. Not "unsaved" ones, nor the final one.
  bannersToSave() {
    const list = this.banner && this.banner.visible && this.bannerNow
      ? [this.bannerNow, ...this.bannerQueue] : [...(this.bannerQueue || [])];
    return list.filter((b) => !b.unsaved && !b.final)
      .map((b) => ({ title: b.title, text: b.text, ask: b.ask || null }));
  }

  // Is a banner showing or waiting that asks this kind of question (see ASKS)?
  hasAskBanner(kind) {
    const list = this.banner && this.banner.visible && this.bannerNow ? [this.bannerNow] : [];
    return [...list, ...(this.bannerQueue || [])].some((b) => b.ask && b.ask.kind === kind);
  }

  // A choice button was clicked: do what it says, then carry on (like OK).
  chooseBanner(i) {
    const choice = this.bannerChoices[i];
    if (!choice || !this.canChoose(choice)) {
      return;   // already answered (a very quick double-click), or it can't be afforded
    }
    this.colony.choicePending = false;   // the question is answered
    this.hideTooltip();
    this.bannerChoices = [];
    choice.action(this.bannerNameBox.value());   // (the name typed, for a question with a name box)
    this.colony.setSpeed(this.colony.lastSpeed);
  }

  // The game runs again: hide the banner. If another banner is waiting its
  // turn, show that one now, and pause again until it has been read.
  hideBanner() {
    this.banner.setVisible(false);
    this.bannerArea.hidden = true;
    this.bannerNow = null;
    this.showBannerNameBox(null);   // (the colony's keys back on)
    if (this.bannerQueue.length > 0) {
      this.showBanner(this.bannerQueue.shift());
      this.colony.setSpeed(0);
    }
  }

  // ----- HOVER INFO ---------------------------------------------------
  // A small label next to the mouse saying what's under it ("Tree",
  // "Ada: Chopping"...), and a thin white outline around that tile.
  makeHoverInfo() {
    // (A long label wraps onto more lines instead of running off the screen.)
    this.hoverText = uiText(this, 0, 0, '', 'small', {
      color: THEME.color.text, backgroundColor: '#000000cc', padding: { x: 5, y: 3 },
      wordWrap: { width: 380, useAdvancedWrap: true },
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
    if (!this.input.isOver || this.isOverUI(viewPoint(pointer).x, viewPoint(pointer).y)) {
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
  // (A label too wide for either side is pushed back inside the window.)
  placeNearPointer(label, pointer) {
    const at = viewPoint(pointer);
    let x = at.x + 14;
    let y = at.y + 16;
    if (x + label.width > VIEW_WIDTH) {
      x = at.x - 8 - label.width;
    }
    if (y + label.height > VIEW_HEIGHT) {
      y = at.y - 8 - label.height;
    }
    x = Phaser.Math.Clamp(x, 0, Math.max(0, VIEW_WIDTH - label.width));
    y = Phaser.Math.Clamp(y, 0, Math.max(0, VIEW_HEIGHT - label.height));
    label.setPosition(x, y).setVisible(true);
  }

  // ----- TOOLTIPS -----------------------------------------------------
  // A box of text next to the mouse while it's over a button (or other
  // thing on screen). addTooltip(thing, textFn): textFn is a function that
  // returns the text, so the numbers in it stay up to date while it shows.
  // (Long lines wrap, so a whole chronicle entry fits.) Labels in it are in
  // title case, sentences (with a period) stay as they are; plain: true for a
  // text that stays as written (see title-case.js).
  makeTooltip() {
    this.tooltip = uiText(this, 0, 0, '', 'small', {
      color: THEME.color.text, lineSpacing: 3, backgroundColor: '#000000dd', padding: { x: 7, y: 5 },
      wordWrap: { width: Math.min(440, VIEW_WIDTH - 40) },
    }).setVisible(false).setDepth(THEME.depth.tooltip);
    this.tooltipFn = null;   // the text of the tooltip showing (null: none)
    this.tooltipPlain = false;
  }

  addTooltip(thing, textFn, plain = false) {
    thing.setInteractive();   // (keeps its hand cursor if it already had one)
    thing.on('pointerover', () => { this.tooltipFn = textFn; this.tooltipPlain = plain; });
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
    const text = this.tooltipFn();
    if (!text) {
      this.tooltip.setVisible(false);   // (nothing to say here, like an empty row)
      return;
    }
    if (this.tooltipPlain) {
      this.tooltip.setPlain(text);
    } else {
      this.tooltip.setText(text);
    }
    this.placeNearPointer(this.tooltip, this.input.activePointer);
    this.hoverText.setVisible(false);   // no map label under it
  }

  // (The Menu and speed buttons are in the top bar, see top-bar.js.)

  // ----- VILLAGER LIST (top-right) ------------------------------------
  // One row per villager: color dot, name, what they're doing, food bar,
  // and health bar. Click a row to select them and find them.
  // At most VILLAGER_LIST_ROWS rows show at once (as many as fit the UI
  // size). With more villagers, the list scrolls with the mouse wheel. The line
  // at the bottom says which rows show ("1-12 of 20") and how many villagers
  // are idle (click it, or N: go to the next one).
  makeVillagerPanel() {
    // The colony scene, so we can read its villagers and move its camera.
    this.colony = this.scene.get('Colony');
    const villagers = this.colony.villagers;

    const rowHeight = 40;
    this.rowHeight = rowHeight;
    const width = VILLAGER_LIST_WIDTH;
    const x = VIEW_WIDTH - width - 8;   // 8 pixels from the right edge
    const y = TOP_BAR_HEIGHT + 8;       // just below the top bar
    const shown = Math.min(villagers.length, VILLAGER_LIST_ROWS);
    const scrolls = villagers.length > VILLAGER_LIST_ROWS;
    const footer = 18;   // room for the "1-12 of 20" and "3 idle" line
    // The first row showing (kept when the list is made again, if it still fits).
    this.villagerScroll = Phaser.Math.Clamp(this.villagerScroll || 0, 0, villagers.length - shown);
    // Remember where the list is, so clicks on it can be ignored by the map.
    this.villagerListArea = { x: x, y: y, width: width, height: shown * rowHeight + 4 + footer };
    this.uiAreas.push(this.villagerListArea);

    // Everything in the list goes in one container, so the whole list can
    // be thrown away and made again when a villager dies. (Under the panels.)
    this.panelContainer = this.add.container(0, 0).setDepth(THEME.depth.list);

    // Dark see-through background. Making it interactive means clicks on
    // the list "land" here instead of falling through to the map.
    this.panelContainer.add(this.add.rectangle(x, y, width, this.villagerListArea.height, THEME.color.panel, 0.6)
      .setOrigin(0, 0)
      .setInteractive());

    // One row per villager (each in its own container, placed by
    // layoutVillagerRows).
    this.rows = villagers.map((villager) => this.makeRow(villager, x + 4, width - 8, rowHeight - 4));
    this.scrollText = null;
    const footerY = y + shown * rowHeight + 5;
    if (scrolls) {
      this.scrollText = uiText(this, x + 8, footerY, '', 'tiny');
      this.panelContainer.add(this.scrollText);
    }
    this.idleText = uiText(this, x + width - 8, footerY, '', 'tiny').setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    this.idleText.on('pointerdown', () => this.colony.selectNextIdle());
    this.addTooltip(this.idleText, () => 'Grown-ups with nothing to do\nClick (or N): go to the next one');
    this.panelContainer.add(this.idleText);
    this.showIdleCount();
    this.layoutVillagerRows();
  }

  // Put the rows that show in their places, and hide the others.
  layoutVillagerRows() {
    const top = this.villagerListArea.y + 4;
    this.rows.forEach((row, i) => {
      const place = i - this.villagerScroll;   // 0 = the top row showing
      const showing = place >= 0 && place < VILLAGER_LIST_ROWS;
      // (Hidden rows also go far off screen, so they can't be clicked.)
      row.container.setVisible(showing).setY(showing ? top + place * this.rowHeight : -1000);
    });
    if (this.scrollText) {
      const first = this.villagerScroll;
      this.scrollText.setText((first + 1) + '-' + Math.min(this.rows.length, first + VILLAGER_LIST_ROWS) +
        ' of ' + this.rows.length + '  (scroll)');
    }
  }

  // "3 idle", under the list. (Checked every frame, redrawn when it changes.)
  showIdleCount() {
    const label = this.colony.idleVillagers().length + ' idle';
    if (this.idleText.rawText !== label) {
      this.idleText.setText(label);
      this.idleText.input.hitArea.setSize(this.idleText.width, this.idleText.height);
    }
  }

  // Scroll the list by "rows" (positive: down, negative: up).
  scrollVillagerList(rows) {
    const most = Math.max(0, this.rows.length - VILLAGER_LIST_ROWS);
    this.villagerScroll = Phaser.Math.Clamp(this.villagerScroll + rows, 0, most);
    this.layoutVillagerRows();
  }

  // Throw the list away and make it again (after someone has died, so the
  // list only shows the living, numbered 1, 2... to match the number keys).
  rebuildVillagerPanel() {
    this.panelContainer.destroy();   // destroys everything inside it too
    this.uiAreas = this.uiAreas.filter((area) => area !== this.villagerListArea);
    this.makeVillagerPanel();
  }

  // What a villager is doing, for the list and the Villagers table:
  // "Chopping +2 (starving) (sick)". "+2": two more orders wait in their queue.
  // Someone waiting or stuck also says why (statusText, status.js).
  villagerStatusText(v) {
    const queued = v.queue.length > 0 ? ' +' + v.queue.length : '';
    const starving = this.colony.isStarving(v) ? ' (starving)' : '';
    const sick = v.sickness && !v.task.startsWith('Sick') ? ' (sick)' : '';
    return this.colony.statusText(v) + queued + starving + sick;
  }

  // Build one row of the list, at x, in its own container (layoutVillagerRows
  // moves the container up and down). Returns the parts we update later.
  makeRow(villager, x, width, height) {
    const y = 0;   // inside the row's container
    // Click the row: select the villager and pan the camera over to them.
    const find = () => {
      this.colony.select(villager);
      this.colony.panTo(villager);
    };
    const background = this.add.rectangle(x, y, width, height, 0xffffff, 0.08)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    background.on('pointerdown', find);

    // Color dot and name.
    const dot = this.add.circle(x + 14, y + 18, 7, villager.color).setStrokeStyle(1, 0x313638);
    // The name starts with the number key that picks this villager ("1 Ada").
    const index = this.colony.villagers.indexOf(villager);
    const name = uiText(this, x + 28, y + 3, '', 'body', { fontStyle: 'bold', plain: true });
    fitText(name, (index + 1) + ' ' + villager.name, width - 28 - 86);   // (a very long name stops before the bars)

    // What they're doing (filled in by update()). fixedWidth cuts off long text.
    const status = uiText(this, x + 28, y + 22, '', 'tiny', { color: THEME.color.soft, fixedWidth: width - 60 });

    // Two small bars, each with a small icon: food (an apple) on top, health
    // (a pink heart) below.
    const barX = x + width - 72;
    const icons = this.add.graphics();
    icons.fillStyle(0xea4f36, 1).fillCircle(barX - 8, y + 8, 3.5);       // apple
    icons.fillStyle(0x1ebc73, 1).fillRect(barX - 7, y + 3, 3, 2);        // its leaf
    icons.fillStyle(HEALTH_COLOR, 1);                                    // heart: two circles and a point
    icons.fillCircle(barX - 10, y + 17.5, 2.3).fillCircle(barX - 6, y + 17.5, 2.3);
    icons.fillTriangle(barX - 12.2, y + 18.4, barX - 3.8, y + 18.4, barX - 8, y + 23);
    const foodBack = this.add.rectangle(barX, y + 8, 44, 5, THEME.color.panel, 0.8).setOrigin(0, 0.5);
    const foodBar = this.add.rectangle(barX, y + 8, 44, 5, 0x1ebc73).setOrigin(0, 0.5);
    const healthBack = this.add.rectangle(barX, y + 19, 44, 5, THEME.color.panel, 0.8).setOrigin(0, 0.5);
    const healthBar = this.add.rectangle(barX, y + 19, 44, 5, HEALTH_COLOR).setOrigin(0, 0.5);
    // Pointing at the bars says what they are (clicking finds the villager, like the row).
    const bars = this.add.zone(barX - 13, y + 1, 59, 24).setOrigin(0, 0);
    this.addTooltip(bars, () => 'Food: ' + Math.round(villager.food) + '%\nHealth: ' + Math.floor(villager.health) + '%');
    bars.on('pointerdown', find);

    // The hand button: drafts the villager (they stop working and fight; R
    // does the same). Red while drafted. Drafting also stops them, so there
    // is no separate Stop button any more.
    const bx = x + width - 24;
    const by = y + 4;
    const handButton = this.add.rectangle(bx, by, 20, 20, colorNumber(THEME.paint.normal.bg))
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
    this.addTooltip(handButton, () => (villager.drafted
      ? 'Drafted: fights, doesn\'t work\nClick to undraft (R)'
      : 'Draft: stop working and fight\n(then right-click a raider; R)'));

    // (Follow lives in the Villagers table in the bottom bar.)
    const container = this.add.container(0, 0, [background, dot, name, status, icons, foodBack,
                                                foodBar, healthBack, healthBar, bars, handButton, hand]);
    this.panelContainer.add(container);

    return { villager, container, background, status, foodBar, healthBar, handButton };
  }

  // Is the screen position (x, y) on top of any UI (the villager list, the
  // top and bottom bars, panels...)? The map uses this to ignore clicks on the UI.
  isOverUI(x, y) {
    if (!this.uiAreas) {
      return false;   // the UI hasn't been made yet
    }
    for (const a of this.uiAreas) {
      // (UI that isn't showing, like the hidden banner, doesn't count.)
      if (!a.hidden && rectContains(a, x, y)) {
        return true;
      }
    }
    // (The alerts and the quest lines on the left, see alerts.js and quest-window.js.)
    return this.isOverAlert(x, y) || this.isOverQuestLines(x, y);
  }

  // Every frame: refresh each row with the villager's latest state.
  update(time, delta) {
    if (!this.rows) {
      return;
    }
    this.tickAlerts(delta);
    this.nightShade.setAlpha(this.colony.nightDarkness());
    const outdoors = this.colony.outdoorTemperature();
    this.temperatureText.setText('Outdoors: ' + outdoors + ' °C' + (this.colony.isNight() ? ' (night)' : ''))
      .setColor(outdoors < COLD.comfortable ? THEME.color.winter : THEME.color.text);
    this.updateHoverInfo();
    this.updateTooltip();
    this.updateVillagersPanel();
    this.refreshPoliticsPanel();   // (every half second while it's open)
    this.tickProductionPanel();    // (the same)
    this.updateInfoWindow();
    this.tickQuestCard();          // (the same, see quest-window.js)
    this.tickPrisonCard();         // (the same, see prison-window.js)
    this.showIdleCount();
    for (const row of this.rows) {
      const v = row.villager;
      const starving = this.colony.isStarving(v);

      // Status line, in red when they're starving.
      // (setText only redraws when the text changes. Changing a color always
      // redraws, so we only do it when "starving" actually flips.)
      if (row.container.visible) {   // (not the rows scrolled out of sight)
        row.status.setText(this.villagerStatusText(v));
      }
      if (row.wasStarving !== starving) {
        row.status.setColor(starving ? COLORS.danger : THEME.color.soft);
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
        row.handButton.setFillStyle(colorNumber(v.drafted ? THEME.paint.danger.bg : THEME.paint.normal.bg));
        row.wasDrafted = v.drafted;
      }
    }
  }
}
