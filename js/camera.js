// camera.js - part of Historia (see DESIGN.md for how the files fit together).
//  The camera (moving, zoom bounds, following a villager) and the game
//  speed and pause. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // Move the camera while arrow keys or WASD are held down.
  moveCamera(delta) {
    const cam = this.cameras.main;
    // Distance to move this frame. "delta / 1000" turns milliseconds into
    // seconds. We divide by the zoom so that, zoomed in or out, the camera
    // seems to move at the same speed on screen.
    const distance = CAMERA_SPEED * (delta / 1000) / this.viewZoom();

    // Pressing any camera key unlocks the camera from a followed villager.
    const anyKey = this.cursors.left.isDown || this.cursors.right.isDown ||
      this.cursors.up.isDown || this.cursors.down.isDown ||
      this.wasd.A.isDown || this.wasd.D.isDown || this.wasd.W.isDown || this.wasd.S.isDown;
    if (anyKey) {
      this.stopFollowing();
    }

    if (this.cursors.left.isDown || this.wasd.A.isDown)  { cam.scrollX -= distance; }
    if (this.cursors.right.isDown || this.wasd.D.isDown) { cam.scrollX += distance; }
    if (this.cursors.up.isDown || this.wasd.W.isDown)    { cam.scrollY -= distance; }
    if (this.cursors.down.isDown || this.wasd.S.isDown)  { cam.scrollY += distance; }
    // (The camera's bounds stop it from going past the map edges.)
  },

  // Set the game speed: 0 = paused, 1 = normal, 2 = double... 10 = years go
  // by quickly (GAME_SPEEDS). Phaser has a "timeScale" for its timers (this.time: rests, berry
  // regrowth) and its animations (this.tweens: walking, work bars).
  // Setting both to 2 makes everything happen twice as fast, and 0 freezes
  // it all. The camera doesn't use either, so it keeps working while paused.
  setSpeed(speed) {
    if (this.gameOver) {
      speed = 0;   // everyone has died: the game stays paused
    }
    if (this.choicePending) {
      speed = 0;   // a banner is asking a question: answer it first
    }
    this.speed = speed;
    if (speed > 0) {
      this.lastSpeed = speed;   // remember it for unpausing
    }
    this.time.timeScale = speed;
    this.tweens.timeScale = speed;
    this.registry.set('speed', speed);   // the UI highlights the right button
  },

  // + and -: one speed faster or slower (GAME_SPEEDS). Slower than 1× is a
  // pause; + carries on from a pause, at the speed from before.
  stepSpeed(step) {
    const ui = this.scene.get('UI');
    if (ui.menuOpen || ui.tradeOpen) {
      return;
    }
    if (this.speed === 0) {
      if (step > 0) {
        this.setSpeed(this.lastSpeed);
      }
      return;
    }
    const at = GAME_SPEEDS.findIndex((s) => s.speed === this.speed) + step;
    this.setSpeed(GAME_SPEEDS[Phaser.Math.Clamp(at, 0, GAME_SPEEDS.length - 1)].speed);
  },

  // Space bar: pause, or go back to the speed we had before pausing.
  togglePause() {
    if (this.scene.get('UI').menuOpen || this.scene.get('UI').tradeOpen) {
      return;   // the pause menu (or the trade window) is open: Esc or Resume carries on
    }
    if (this.speed === 0) {
      this.setSpeed(this.lastSpeed);
    } else {
      this.setSpeed(0);
    }
  },

  // The camera can't move past the edges of the map. At the top and bottom it
  // may go a little further, so the first and last rows of the map can scroll
  // clear of the top and bottom bars instead of hiding behind them. (The bars
  // are TOP_BAR_HEIGHT and BOTTOM_BAR_HEIGHT pixels on screen; zoomed out,
  // that covers more of the map, hence "/ zoom".)
  updateCameraBounds() {
    const cam = this.cameras.main;
    const top = TOP_BAR_HEIGHT / this.viewZoom();
    cam.setBounds(0, -top, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE + top + BOTTOM_BAR_HEIGHT / this.viewZoom());
  },

  // The player's zoom (1 = a tile is TILE_SIZE view pixels; MIN_ZOOM to
  // MAX_ZOOM). The camera's own zoom is this times SCREEN_ZOOM, because the
  // canvas is drawn at the screen's real size (see settings.js).
  viewZoom() {
    return this.cameras.main.zoom / SCREEN_ZOOM;
  },
  setViewZoom(zoom) {
    this.cameras.main.setZoom(Phaser.Math.Clamp(zoom, MIN_ZOOM, MAX_ZOOM) * SCREEN_ZOOM);
    this.updateCameraBounds();
  },

  // Smoothly slide the camera over to a villager (used by the panel).
  panTo(villager) {
    this.panToPoint(villager.circle.x, villager.circle.y);
  },

  // The same for any spot on the map, in pixels (used by alerts).
  panToPoint(x, y) {
    this.stopFollowing();
    // pan(x, y, time in ms, easing): "Sine.easeInOut" starts slow, speeds
    // up, and slows down again at the end, so it feels smooth.
    this.cameras.main.pan(x, y, 600, 'Sine.easeInOut');
  },

  // A clickable alert on the left (see alerts.js). "target": a villager or
  // fighter, or a tile { tileX, tileY }. "color": ALERTS.danger (default) or
  // ALERTS.warning.
  alert(text, target, color) {
    const t = target && !target.circle && target.tileX !== undefined
      ? { x: (target.tileX + 0.5) * TILE_SIZE, y: (target.tileY + 0.5) * TILE_SIZE }
      : target;
    this.scene.get('UI').showAlert(text, t, color);
  },

  // A tutorial hint for something that just happened (see HINTS in
  // data/help.js and hints.js): shown once, if hints are on.
  hint(on) {
    const ui = this.scene.get('UI');
    if (ui && ui.showHint) {
      ui.showHint(on);
    }
  },

  // Lock the camera onto a villager, or unlock it if it's already on them.
  toggleFollow(villager) {
    if (this.following === villager) {
      this.stopFollowing();
    } else {
      this.following = villager;
      // startFollow keeps the camera centered on this object as it moves.
      // The two 0.1s make the camera glide after it instead of jerking.
      this.cameras.main.startFollow(villager.circle, true, 0.1, 0.1);
    }
  },

  // Unlock the camera (if it's following someone).
  stopFollowing() {
    if (this.following) {
      this.cameras.main.stopFollow();
      this.following = null;
    }
  },
});
