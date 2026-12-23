// quest-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The quest card: a small window in the middle of the screen with every quest going on (see
//  quests.js), opened by a click on the lines top-left. For each: what to
//  do, how far along it is, the reward, the cost of failing, Send (goods)
//  and Give up. Methods of the UI scene.

// How often the open card looks for changes (ms, real time).
const QUEST_CARD_REFRESH = 500;

Object.assign(UIScene.prototype, {

  toggleQuestCard() {
    if (this.questCard) {
      this.closeQuestCard();
    } else {
      this.openQuestCard();
    }
  },

  // Open it (or draw it again: quiet, no sound).
  openQuestCard(quiet) {
    const giveUpId = quiet && this.questCard ? this.questCard.giveUpId : null;   // (Give up was clicked once)
    this.closeQuestCard();
    this.closeTraderCard();   // (one card at a time)
    this.closePrisonCard();
    const colony = this.colony;
    const quests = colony.questCards();
    if (quests.length === 0) {
      return;
    }
    const width = 400;
    const x = Math.round((VIEW_WIDTH - width) / 2);
    const win = uiWindow(this, {
      x: x, y: 0, width: width, height: 100, title: quests.length === 1 ? 'Quest' : 'Quests', titleAlign: 'left',
      alpha: THEME.panelAlpha, edge: THEME.color.edge, edgeWidth: 1, depth: THEME.depth.info,
      onClose: () => this.time.delayedCall(0, () => this.closeQuestCard()),
    });
    let top = 32;
    const add = (text, kind, extra) => {
      const t = uiText(this, 10, top, text, kind, { wordWrap: { width: width - 20 }, ...(extra || {}) });
      win.container.add(t);
      top += t.height + 4;
    };
    // (Buttons act a moment later: the card may be drawn again by what they do.)
    const later = (fn) => () => this.time.delayedCall(0, fn);
    for (const q of quests) {
      add(q.title + ' (' + daysText(q.days) + ' left)', 'body', { fontStyle: 'bold' });
      add(q.task, 'small');
      add(q.progress, 'small', { color: q.send ? COLORS.good : THEME.color.text });
      add('Reward: ' + q.reward, 'small', { color: THEME.color.dim });
      add('If you fail: ' + q.fail, 'small', { color: THEME.color.dim });
      let left = 10;
      const addButton = (label, fn, paint) => {
        const button = uiButton(this, left, top + 2, label, later(fn), { paint: paint });
        win.container.add(button);
        left += button.width + 8;
        return button;
      };
      let button = null;
      if (q.send !== null) {
        button = addButton('Send', () => {
          if (q.send) colony.sendQuestGoods(q.id);
          else this.showNote('Not enough in the stockpile yet');
          this.refreshQuestCard();
        }, q.send ? 'go' : 'locked');
      }
      if (q.giveUp) {
        const sure = giveUpId === q.id;
        button = addButton(sure ? 'Really give up?' : 'Give up', () => {
          if (sure) colony.giveUpQuest(q.id);
          else if (this.questCard) this.questCard.giveUpId = q.id;
          this.refreshQuestCard();
        }, sure ? 'danger' : 'normal');
      }
      top += (button ? button.height + 6 : 0) + 10;
    }
    win.resize(width, top);
    // In the middle of the screen, now its height is known (never over the top bar).
    const y = Math.max(TOP_BAR_HEIGHT + 8, Math.round((VIEW_HEIGHT - win.height) / 2));
    win.container.setY(y);
    const area = { x: x, y: y, width: width, height: win.height };
    this.uiAreas.push(area);
    this.questCard = { win: win, area: area, shown: JSON.stringify(quests), last: this.time.now, giveUpId: giveUpId };
    if (!quiet) {
      playSound(this, 'open');
    }
  },

  // Draw it again with what's true now (it closes when no quest is left).
  refreshQuestCard() {
    if (this.questCard) {
      this.openQuestCard(true);
    }
  },

  closeQuestCard() {
    const card = this.questCard;
    if (!card) {
      return;
    }
    card.win.container.destroy();
    this.uiAreas.splice(this.uiAreas.indexOf(card.area), 1);
    this.questCard = null;
  },

  // Every frame (from update): now and then, draw it again if something changed.
  tickQuestCard() {
    const card = this.questCard;
    if (!card || this.time.now - card.last < QUEST_CARD_REFRESH) {
      return;
    }
    card.last = this.time.now;
    if (JSON.stringify(this.colony.questCards()) !== card.shown) {
      this.refreshQuestCard();
    }
  },

  // Is the mouse over the lines top-left while a quest is among them? (A
  // click there opens the card, so the map ignores it, see isOverUI.)
  isOverQuestLines(x, y) {
    const t = this.effectsText;
    return !!t && t.visible && this.colony.quests.length > 0 &&
      rectContains({ x: t.x, y: t.y, width: t.width, height: t.height }, x, y);
  },
});
