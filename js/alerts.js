// alerts.js - part of Historia (see DESIGN.md for how the files fit together).
//  Alerts: small messages stacked on the left ("Cora is starving",
//  "Raiders spotted") that fade by themselves. Clicking one slides the camera
//  to where it happened. (Methods of the UI scene; settings in ALERTS.)
//  Not saved: they only last a few seconds, like notes.

Object.assign(UIScene.prototype, {

  makeAlerts() {
    this.alerts = [];   // newest first: { text, news, label, target, point, timeLeft }
  },

  // Show an alert. "target": a villager or fighter (the camera goes to where
  // they are when clicked), or a point in pixels { x, y }. "color": text colour
  // (ALERTS.danger by default). The same text while it still shows: its time
  // starts again instead of a copy being added.
  // "news": see showNews.
  showAlert(text, target, color, news) {
    if (!this.alerts) {
      return;   // the UI isn't made yet (the first frame after loading)
    }
    const same = this.alerts.find((a) => a.text === text && a.news === news);
    if (same) {
      this.removeAlert(same);
    }
    const label = uiText(this, 8, 0, shortMessage(text), 'body', {
      color: color || ALERTS.danger, backgroundColor: '#2e222fcc', padding: { x: 8, y: 4 },
    }).setDepth(THEME.depth.alert).setInteractive({ useHandCursor: true });
    const alert = { text: text, news: news, label: label, target: target, point: this.alertPoint(target),
      timeLeft: news ? ALERTS.newsTime : ALERTS.time };
    label.on('pointerdown', () => {
      if (alert.news) {
        if (!this.tradeOpen) {   // (the trade window has the game paused: read it after)
          this.removeAlert(alert);
          this.colony.setSpeed(0);
          this.showBanner({ title: alert.news.title, text: alert.news.text, final: false, ask: null, unsaved: true });
        }
        return;
      }
      const point = this.alertPoint(alert.target) || alert.point;
      if (point) {
        this.colony.panToPoint(point.x, point.y);
      }
      this.removeAlert(alert);
    });
    this.alerts.unshift(alert);   // (it stays a while, then fades: see tickAlerts)
    while (this.alerts.length > ALERTS.max) {
      this.removeAlert(this.alerts[this.alerts.length - 1]);
    }
    this.layoutAlerts();
  },

  // An event whose banner doesn't pause the game (see BANNERS in settings.js,
  // and showEvent in calendar.js): its title as an alert. Clicking it opens the
  // banner with the whole text. (It's in the chronicle too.)
  showNews(title, text) {
    this.showAlert(title + '  (click to read)', null, THEME.color.title, { title: title, text: text });
  },

  // Every frame (from update): the alerts' time runs out, and they fade. Only
  // while the game runs: nothing is missed behind a banner or while paused.
  // (Real time: a faster game speed doesn't make them go sooner.)
  tickAlerts(delta) {
    if (!this.colony.speed) {
      return;
    }
    for (const alert of this.alerts.filter((a) => a.timeLeft > 0)) {
      alert.timeLeft -= delta;
      if (alert.timeLeft <= 0) {
        this.tweens.add({
          targets: alert.label, alpha: 0, duration: 500,
          onComplete: () => this.removeAlert(alert),
        });
      }
    }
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
    return (this.alerts || []).some((a) => rectContains(a.label, x, y));
  },
});
