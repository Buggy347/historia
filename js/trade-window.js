// trade-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  Trading with merchants (see merchants.js): the card that shows when you
//  click a merchant (with a Trade button), and the barter window that opens
//  when a villager reaches them: their goods and yours, with − and + buttons,
//  priced by "worth" (ITEMS; see worthNow in merchants.js) times MERCHANT.markup. Methods of the UI scene.

Object.assign(UIScene.prototype, {

  // ----- THE CARD (click a merchant) -----

  // A small window at the top: who they are, what they take, how long they
  // stay, who would go, and a Trade button.
  openTraderCard(trader) {
    this.closeTraderCard();
    this.closeQuestCard();   // (they share the same place)
    this.closePrisonCard();
    const colony = this.colony;
    const m = MERCHANTS[trader.merchant];
    if (!m || trader.fleeing || this.tradeOpen) {
      return;
    }
    const width = 380;
    const x = Math.round((VIEW_WIDTH - width) / 2);
    const y = TOP_BAR_HEIGHT + 8;
    const win = uiWindow(this, {
      x: x, y: y, width: width, height: 100, title: m.title, titleAlign: 'left',
      alpha: THEME.panelAlpha, edge: THEME.color.edge, edgeWidth: 1, depth: THEME.depth.info,
      onClose: () => this.time.delayedCall(0, () => this.closeTraderCard(trader)),
    });
    const wrap = { wordWrap: { width: width - 20 } };
    let top = 30;
    const add = (text, kind, extra) => {
      const t = uiText(this, 10, top, text, kind, { ...wrap, ...(extra || {}) });
      win.container.add(t);
      top += t.height + 6;
      return t;
    };
    add(m.text, 'small');
    add('They take ' + colony.merchantWantsText(m) + '. Leaving in about ' + colony.traderHoursLeft(trader) + ' hours.', 'small');
    if (Object.values(m.sick || {}).some((chance) => chance >= MERCHANT.unwellAt)) {
      add('Some of them look unwell.', 'small', { color: COLORS.danger });
    }
    const v = colony.traderVillager(trader);
    add(v ? 'Goes to trade: ' + v.name + (colony.selection.includes(v) ? ' (selected)' : ' (the nearest; select someone to send them)')
      : colony.noTraderText() + '.', 'small', { color: THEME.color.dim });
    const button = uiButton(this, 10, top + 2, 'Trade', () => {
      this.time.delayedCall(0, () => this.closeTraderCard(trader));   // (not while its button is being clicked)
      colony.sendToTrade(trader);
    }, { paint: v ? 'go' : 'locked' });
    win.container.add(button);
    win.resize(width, top + button.height + 12);
    const area = { x: x, y: y, width: width, height: win.height };
    this.uiAreas.push(area);
    this.traderCard = { win: win, trader: trader, area: area };
    playSound(this, 'open');
  },

  // Close the card (only if it's this merchant's, when one is given).
  closeTraderCard(trader) {
    const card = this.traderCard;
    if (!card || (trader && card.trader !== trader)) {
      return;
    }
    card.win.container.destroy();
    this.uiAreas.splice(this.uiAreas.indexOf(card.area), 1);
    this.traderCard = null;
  },

  // ----- THE BARTER WINDOW -----

  // Open it (the game pauses): villager has reached the merchant trader.
  openTrade(villager, trader) {
    this.closeTraderCard();
    this.closePrisonCard();
    this.closeTrade();
    this.trade = { villager: villager, trader: trader, get: {}, give: {}, rare: false, layer: null };
    this.tradeOpen = true;
    this.speedBeforeTrade = this.colony.speed;
    this.colony.setSpeed(0);
    this.tradeArea = { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT };   // (clicks don't reach the map)
    this.uiAreas.push(this.tradeArea);
    playSound(this, 'open');
    this.drawTrade();
  },

  // Close it (the X, Close or Esc) and carry on at the speed from before.
  closeTrade() {
    if (!this.tradeOpen) {
      return;
    }
    this.tradeOpen = false;
    if (this.trade.layer) {
      this.trade.layer.destroy();
    }
    this.trade = null;
    this.uiAreas.splice(this.uiAreas.indexOf(this.tradeArea), 1);
    this.colony.setSpeed(this.speedBeforeTrade);
  },

  // Draw the window again (after every click): two columns of rows, the
  // totals, and the buttons.
  drawTrade() {
    const t = this.trade;
    const colony = this.colony;
    const m = MERCHANTS[t.trader.merchant];
    if (t.layer) {
      t.layer.destroy();
    }
    const width = Math.min(660, VIEW_WIDTH - 16);
    const win = uiModal(this, { width: width, height: 200, title: m.title });
    t.layer = win.layer;
    win.container.add(uiCloseButton(this, width - 5, 5, () => this.time.delayedCall(0, () => this.closeTrade())));
    const put = (o) => { win.container.add(o); return o; };
    const colWidth = Math.floor((width - 30) / 2);
    let top = 56;
    const intro = put(uiText(this, 10, top, t.villager.name + ' trades with them. They take ' +
      colony.merchantWantsText(m) + ', and ask ' + Math.round((MERCHANT.markup - 1) * 100) +
      '% more than their goods are worth. ' + (colony.timesPriceText() ? colony.timesPriceText() + ' ' : '') + 'Shift + click: 10 at a time.', 'small', { wordWrap: { width: width - 20 } }));
    top += intro.height + 10;
    put(uiText(this, 10, top, 'Their goods', 'panelTitle'));
    put(uiText(this, 20 + colWidth, top, 'Your goods', 'panelTitle'));
    top += 24;

    // One row: the name, how many there are, its worth, and − count +.
    const row = (x, y, item, have, chosen) => {
      put(uiText(this, x, y + 3, tradeInfo(item).name + ' (' + have + ')', 'body'));
      const look = { size: 'small', origin: [1, 0], pad: { x: 8, y: 2 } };
      const step = (pointer) => (pointer && pointer.event && pointer.event.shiftKey ? 10 : 1);
      const change = (n) => {
        chosen[item] = Phaser.Math.Clamp((chosen[item] || 0) + n, 0, have);
        this.redrawTrade();
      };
      const plus = put(uiButton(this, x + colWidth, y, '+', (p) => change(step(p)), look));
      const count = put(uiText(this, plus.x - plus.width - 18, y + 3, String(chosen[item] || 0), 'body',
        { color: chosen[item] ? THEME.color.title : THEME.color.text }).setOrigin(0.5, 0));
      put(uiButton(this, count.x - 18, y, '−', (p) => change(-step(p)), look));
      put(uiText(this, plus.x - plus.width - 72, y + 4, 'worth ' + colony.worthNow(item), 'tiny').setOrigin(1, 0));
    };
    // What can go each way (items, then livestock). (Long lists: tighter rows.)
    const theirs = [...ITEM_ORDER, ...Object.keys(LIVESTOCK)].filter((i) => t.trader.goods[i] > 0);
    const yours = [...ITEM_ORDER.filter((i) => colony.traderWants(t.trader).includes(i)), ...colony.livestockWanted(t.trader)]
      .filter((i) => colony.spareForTrade(i) > 0);
    const rowHeight = Math.max(theirs.length, yours.length) > 9 ? 23 : 28;

    // Theirs: their goods left, and the rare good.
    let left = top;
    for (const item of theirs) {
      row(10, left, item, t.trader.goods[item], t.get);
      left += rowHeight;
    }
    const rare = t.trader.rare;
    if (rare && TECHS[rare.tech] && !colony.knows(rare.tech)) {
      const label = put(uiText(this, 10, left + 3, rare.label + ': teaches ' + TECHS[rare.tech].name +
        ' (worth ' + MERCHANT.rareWorth + ')', 'body', { wordWrap: { width: colWidth - 80 } }));
      put(uiButton(this, 10 + colWidth, left, t.rare ? 'Buying' : 'Buy', () => {
        t.rare = !t.rare;
        this.redrawTrade();
      }, { size: 'small', origin: [1, 0], paint: t.rare ? 'picked' : 'normal' }));
      left += Math.max(rowHeight, label.height + 10);
    }
    if (left === top) {
      put(uiText(this, 10, left + 3, 'They have nothing left to sell.', 'small'));
      left += rowHeight;
    }

    // Yours: what they take that the village can spare (not the seed kept back).
    let right = top;
    for (const item of yours) {
      row(20 + colWidth, right, item, colony.spareForTrade(item), t.give);
      right += rowHeight;
    }
    if (right === top) {
      put(uiText(this, 20 + colWidth, right + 3, 'You have nothing they want.', 'small'));
      right += rowHeight;
    }

    // The totals: what they ask, what you offer.
    let bottom = Math.max(left, right) + 8;
    const ask = colony.askingWorth(t.get, t.rare);
    const offer = colony.worthOf(t.give);
    const fair = ask > 0 && offer + 1e-9 >= ask;
    const totals = put(uiText(this, 10, bottom, 'They ask goods worth ' + Math.ceil(ask) + '. You offer ' + offer + '.' +
      (ask > 0 && !fair ? ' Not enough.' : fair ? ' A fair deal.' : ' Pick what you want from them.'), 'body',
      { color: fair ? COLORS.good : ask > 0 ? COLORS.danger : THEME.color.text, wordWrap: { width: width - 20 } }));
    bottom += totals.height + 12;

    // Balance (fill up what you give), Trade, Close.
    const balance = put(uiButton(this, 10, bottom, 'Balance', () => {
      this.balanceTrade();
      this.redrawTrade();
    }, { paint: ask > offer ? 'normal' : 'locked' }));
    const trade = put(uiButton(this, balance.x + balance.width + 10, bottom, 'Trade', () => {
      if (!fair) return;
      colony.makeTrade(t.trader, t.villager, t.get, t.give, t.rare);
      playSound(this, 'place');
      t.get = {};
      t.give = {};
      t.rare = false;
      this.redrawTrade();
    }, { paint: fair ? 'go' : 'locked' }));
    put(uiButton(this, trade.x + trade.width + 10, bottom, 'Close', () => this.time.delayedCall(0, () => this.closeTrade())));
    win.fit(bottom + balance.height + 14, width);
  },

  // Draw it again just after this click (not while the clicked button is
  // still being handled: drawing destroys it).
  redrawTrade() {
    this.time.delayedCall(0, () => {
      if (this.tradeOpen) this.drawTrade();
    });
  },

  // Balance: add to what you give until it's worth what they ask, from the
  // things they take that you have the most of (by worth). Never livestock:
  // that's for the player to pick.
  balanceTrade() {
    const t = this.trade;
    const colony = this.colony;
    let needed = colony.askingWorth(t.get, t.rare) - colony.worthOf(t.give);
    const free = (item) => colony.spareForTrade(item) - (t.give[item] || 0);
    const items = colony.traderWants(t.trader).filter((i) => free(i) > 0)
      .sort((a, b) => free(b) * colony.worthNow(b) - free(a) * colony.worthNow(a));
    for (const item of items) {
      if (needed <= 1e-9) break;
      const add = Math.min(free(item), Math.ceil(needed / colony.worthNow(item) - 1e-9));
      t.give[item] = (t.give[item] || 0) + add;
      needed -= add * colony.worthNow(item);
    }
  },
});
