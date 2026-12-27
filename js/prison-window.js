// prison-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The prisoner card: a small window at the top when you click a prisoner
//  (see prisoners.js): how they are, how willing to join, and the buttons
//  Ask to join and Let go. Methods of the UI scene.

// How often the open card looks for changes (ms, real time).
const PRISON_CARD_REFRESH = 500;

Object.assign(UIScene.prototype, {

  // Open it for the prisoner with this id (or draw it again: quiet, no sound).
  openPrisonCard(id, quiet) {
    const sure = !!(quiet && this.prisonCard && this.prisonCard.sure);   // (Let go was clicked once)
    this.closePrisonCard();
    this.closeTraderCard();   // (they share the same place)
    this.closeQuestCard();
    const colony = this.colony;
    const info = colony.prisonerCard(id);
    if (!info || this.tradeOpen) {
      return;
    }
    const width = 380;
    const x = Math.round((VIEW_WIDTH - width) / 2);
    const y = TOP_BAR_HEIGHT + 8;
    const win = uiWindow(this, {
      x: x, y: y, width: width, height: 100, title: info.name, titleAlign: 'left',
      alpha: THEME.panelAlpha, edge: THEME.color.edge, edgeWidth: 1, depth: THEME.depth.info,
      onClose: () => this.time.delayedCall(0, () => this.closePrisonCard()),
    });
    let top = 32;
    const add = (text, extra) => {
      const t = uiText(this, 10, top, text, 'small', { wordWrap: { width: width - 20 }, ...(extra || {}) });
      win.container.add(t);
      top += t.height + 4;
    };
    add(info.about);
    add(info.state);
    add(info.chance);
    add(info.word);
    if (info.whyNot) {
      add(info.whyNot, { color: THEME.color.dim });
    }
    // (Buttons act a moment later: the card is drawn again by what they do.)
    const later = (fn) => () => this.time.delayedCall(0, fn);
    const ask = uiButton(this, 10, top + 4, 'Ask to join', later(() => {
      if (info.whyNot) this.showNote(info.whyNot);
      else colony.askPrisoner(id);
      this.refreshPrisonCard();
    }), { paint: info.whyNot ? 'locked' : 'go' });
    win.container.add(ask);
    const go = uiButton(this, 18 + ask.width, top + 4, sure ? 'Really let go?' : 'Let go', later(() => {
      if (sure) colony.letPrisonerGo(id);
      else if (this.prisonCard) this.prisonCard.sure = true;
      this.refreshPrisonCard();
    }), { paint: sure ? 'danger' : 'normal' });
    win.container.add(go);
    win.resize(width, top + ask.height + 14);
    const area = { x: x, y: y, width: width, height: win.height };
    this.uiAreas.push(area);
    this.prisonCard = { win: win, area: area, id: id, shown: JSON.stringify(info), last: this.time.now, sure: sure };
    if (!quiet) {
      playSound(this, 'open');
    }
  },

  // Draw it again with what's true now (it closes when they're no prisoner any more).
  refreshPrisonCard() {
    if (this.prisonCard) {
      this.openPrisonCard(this.prisonCard.id, true);
    }
  },

  closePrisonCard() {
    const card = this.prisonCard;
    if (!card) {
      return;
    }
    card.win.container.destroy();
    this.uiAreas.splice(this.uiAreas.indexOf(card.area), 1);
    this.prisonCard = null;
  },

  // Every frame (from update): now and then, draw it again if something changed.
  tickPrisonCard() {
    const card = this.prisonCard;
    if (!card || this.time.now - card.last < PRISON_CARD_REFRESH) {
      return;
    }
    card.last = this.time.now;
    if (JSON.stringify(this.colony.prisonerCard(card.id)) !== card.shown) {
      this.refreshPrisonCard();
    }
  },
});
