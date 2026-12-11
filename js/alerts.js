// alerts.js - part of Historia (see DESIGN.md for how the files fit together).
//  Alerts: small messages stacked on the left ("Cora is starving",
//  "Raiders spotted") that fade by themselves. Clicking one slides the camera
//  to where it happened. (Methods of the UI scene; settings in ALERTS.)
//  Not saved: they only last a few seconds, like notes.

Object.assign(UIScene.prototype, {

  makeAlerts() {
    this.alerts = [];   // newest first: { text, label, target, point, timer }
  },

  // Show an alert. "target": a villager or fighter (the camera goes to where
  // they are when clicked), or a point in pixels { x, y }. "color": text colour
  // (ALERTS.danger by default). The same text while it still shows: its time
  // starts again instead of a copy being added.
  showAlert(text, target, color) {
    if (!this.alerts) {
      return;   // the UI isn't made yet (the first frame after loading)
    }
    const same = this.alerts.find((a) => a.text === text);
    if (same) {
      this.removeAlert(same);
    }
    const label = this.add.text(8, 0, text, {
      fontFamily: 'Arial', fontSize: '13px', color: color || ALERTS.danger,
      backgroundColor: '#000000cc', padding: { x: 8, y: 4 },
    }).setDepth(900).setInteractive({ useHandCursor: true });
    const alert = { text: text, label: label, target: target, point: this.alertPoint(target) };
    label.on('pointerdown', () => {
      const point = this.alertPoint(alert.target) || alert.point;
      if (point) {
        this.colony.panToPoint(point.x, point.y);
      }
      this.removeAlert(alert);
    });
    // Stay a while (real time, not game time), then fade out.
    alert.timer = this.time.delayedCall(ALERTS.time, () => {
      this.tweens.add({
        targets: label, alpha: 0, duration: 500,
        onComplete: () => this.removeAlert(alert),
      });
    });
    this.alerts.unshift(alert);
    while (this.alerts.length > ALERTS.max) {
      this.removeAlert(this.alerts[this.alerts.length - 1]);
    }
    this.layoutAlerts();
  },

  // Where a target is now, in pixels, or null if it's gone.
  alertPoint(target) {
    if (!target) {
      return null;
    }
    if (target.circle) {
      return target.dead || !target.circle.active ? null : { x: target.circle.x, y: target.circle.y };
    }
    return { x: target.x, y: target.y };
  },

  removeAlert(alert) {
    const i = this.alerts.indexOf(alert);
    if (i < 0) {
      return;
    }
    this.alerts.splice(i, 1);
    alert.timer.remove();
    this.tweens.killTweensOf(alert.label);
    alert.label.destroy();
    this.layoutAlerts();
  },

  // Stack them from ALERTS.top down, newest on top (lower if many effects
  // lines reach that far).
  layoutAlerts() {
    const effects = this.effectsText;
    let y = ALERTS.top;
    if (effects && effects.text) {
      y = Math.max(y, effects.y + effects.height + 6);
    }
    for (const a of this.alerts) {
      a.label.setY(y);
      y += a.label.height + 4;
    }
  },

  // Is the mouse over an alert? (Then the map ignores the click, see isOverUI.)
  isOverAlert(x, y) {
    return (this.alerts || []).some((a) => {
      const l = a.label;
      return x >= l.x && x <= l.x + l.width && y >= l.y && y <= l.y + l.height;
    });
  },
});
