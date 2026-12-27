// merchants.js - part of Historia (see DESIGN.md for how the files fit together).
//  Visiting merchants (MERCHANT, MERCHANTS in data/merchants.js). A merchant
//  walks onto the map like a raider, but peaceful (side 'traders' in SIDES,
//  goal 'trade'): they wait by a trading post or the stockpile, then leave.
//  Click one for a card with a Trade button (trade-window.js): a villager
//  walks over (the job 'trade'), and the barter window opens. Prices come
//  from "worth" in ITEMS (and LIVESTOCK). Traders may leave a sickness behind.
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- THE VISIT -----

  // The kinds of merchant that can come here this year (see MERCHANTS).
  merchantsHere() {
    return Object.keys(MERCHANTS).filter((key) => placeSeverity(MERCHANTS[key], this.placeKey) > 0 &&
      inEraRange(MERCHANTS[key].eras, this.placeKey, this.calendar.year) && !(this.calendar.year < MERCHANTS[key].fromYear));
  },

  // The merchant on the map who can still trade (not leaving), or null.
  traderHere() {
    return this.fighters.find((f) => f.goal === 'trade' && !f.dead && !f.fleeing) || null;
  },

  // The event (EVENTS.merchants): one kind that fits comes (picked by
  // weight), unless a merchant is here already. kindKey: a kind to send
  // whatever the place or year (the dev tools).
  merchantVisit(eventKey, kindKey) {
    if (this.traderHere()) {
      return;
    }
    let key = kindKey;
    if (!MERCHANTS[key]) {
      const kinds = this.merchantsHere();
      if (kinds.length === 0) return;
      const total = kinds.reduce((sum, k) => sum + (MERCHANTS[k].weight || 1), 0);
      let roll = Math.random() * total;
      key = kinds.find((k) => (roll -= MERCHANTS[k].weight || 1) < 0) || kinds[kinds.length - 1];
    }
    const m = MERCHANTS[key];
    if (this.spawnFighters('traders', 1, 'trade') === 0) {
      return;   // no way in from the edge
    }
    const trader = this.fighters[this.fighters.length - 1];
    trader.merchant = key;
    trader.stayLeft = MERCHANT.stayTime;
    // What they bring: some of their goods, and maybe a rare good that
    // teaches a tech the village could research now (see techLock).
    const goods = (m.goods || []).filter((g) => placeSeverity(g, this.placeKey) > 0 && !(this.calendar.year < placeValue(g.fromYear, this.placeKey)));
    for (const g of Phaser.Utils.Array.Shuffle(goods).slice(0, MERCHANT.goods)) {
      trader.goods[g.item] = Phaser.Math.Between(g.amount[0], g.amount[1]);
    }
    // ...and some livestock (see "animals" in MERCHANTS).
    for (const kind of Phaser.Utils.Array.Shuffle(this.merchantAnimals(m)).slice(0, MERCHANT.animals)) {
      trader.goods[kind] = Phaser.Math.Between(MERCHANT.animalCount[0], MERCHANT.animalCount[1]);
    }
    const due = (m.rare || []).filter((r) => TECHS[r.tech] && !this.knows(r.tech) && !this.techLock(r.tech));
    trader.rare = due.length > 0 && Math.random() < MERCHANT.rareChance ? { ...Phaser.Utils.Array.GetRandom(due) } : null;
    this.alert(m.title + ' came to trade: click them', trader, ALERTS.warning);
    this.addChronicle(m.title, m.text, null, this.voiced(m.chronicle));   // (no banner)
  },

  // A merchant's routine (from fightStep, combat.js): walk to a spot by a
  // trading post (or the stockpile) and wait there; when their time is up,
  // walk off the map. They never break anything: with no way, they wait.
  tradeStep(trader) {
    if (!MERCHANTS[trader.merchant]) {
      this.removeFighter(trader);   // (a kind that's gone from the table)
      return;
    }
    if (trader.stayLeft <= 0) {
      trader.fleeing = true;   // (time to go: they can't trade any more)
      this.scene.get('UI').closeTraderCard(trader);
    }
    const goals = trader.fleeing ? this.edgeTiles() : this.traderSpots();
    if (trader.fleeing && goals.some((g) => g.x === trader.tileX && g.y === trader.tileY)) {
      this.alert('The merchants have left', trader);
      this.removeFighter(trader);
      return;
    }
    // Stuck on the way out for too long: they're gone all the same.
    if (trader.fleeing && trader.stayLeft < -MERCHANT.stayTime) {
      this.removeFighter(trader);
      return;
    }
    const there = goals.length === 0 || goals.some((g) => g.x === trader.tileX && g.y === trader.tileY);
    const path = there ? null : this.pathAroundPeople(trader, goals, (x, y) => this.canWalk(trader, x, y));
    if (path && path.length > 0) {
      this.stepTo(trader, path[0].x, path[0].y, () => this.fightStep(trader));
      return;
    }
    trader.stayLeft -= MERCHANT.waitTime;   // waiting (there, or no way on)
    this.fightLater(trader, MERCHANT.waitTime);
  },

  // Where a merchant waits: next to a trading post, or else on the stockpile.
  traderSpots() {
    const posts = (this.tilesByKind && this.tilesByKind.tradingPost) || [];
    const spots = posts.flatMap((p) => DIRECTIONS.map((d) => ({ x: p.x + d.dx, y: p.y + d.dy })))
      .filter((t) => this.isWalkable(t.x, t.y));
    return spots.length > 0 ? spots : this.stockpileTiles();
  },

  // Every tile on the edge of the map.
  edgeTiles() {
    const edges = [];
    for (let i = 0; i < MAP_WIDTH; i++) {
      edges.push({ x: i, y: 0 }, { x: i, y: MAP_HEIGHT - 1 });
    }
    for (let j = 1; j < MAP_HEIGHT - 1; j++) {
      edges.push({ x: 0, y: j }, { x: MAP_WIDTH - 1, y: j });
    }
    return edges;
  },

  // The hover text over a merchant.
  traderHoverText(trader) {
    const m = MERCHANTS[trader.merchant];
    const title = m ? m.title : 'Merchants';
    return trader.fleeing ? title + ' (leaving)' : title + ' (leaving in about ' + this.traderHoursLeft(trader) +
      ' hours; click to trade)';
  },

  // About how many hours until the merchant leaves.
  traderHoursLeft(trader) {
    return Math.max(1, Math.ceil(trader.stayLeft / DAY_LENGTH * 24));
  },

  // ----- GOING TO TRADE -----

  // Who would go to trade: a selected grown-up (not drafted, sick or on
  // strike), or else the nearest one (someone awake first). null if no one can.
  traderVillager(trader) {
    const can = (v) => !v.dead && !this.noWork(v) && !v.drafted && !v.carriedBy && !this.isSick(v) && !this.onStrike(v) && !v.moodBreak;
    const picked = this.selection.find(can);
    if (picked) {
      return picked;
    }
    const near = this.villagers.filter((v) => can(v) && !v.held);
    near.sort((a, b) => !!a.sleeping - !!b.sleeping || this.tilesApart(a, trader) - this.tilesApart(b, trader));
    return near[0] || null;
  },
  // Why nobody can go, for the card and the note.
  noTraderText() {
    return this.isStrike() ? 'No one will go to trade during the strike'
      : 'No one can go to trade (children, the sick and drafted villagers can\'t)';
  },

  // The card's Trade button: that villager walks to the merchant (the job
  // 'trade'); next to them, the barter window opens (see arriveToTrade).
  sendToTrade(trader) {
    const ui = this.scene.get('UI');
    const v = this.traderVillager(trader);
    if (!v) {
      ui.showNote(this.noTraderText());
      return;
    }
    this.clearQueue(v);
    v.tradeTries = 0;
    // (Already next to them: an empty path, and the job starts at once.)
    if (this.orderJob(v, 'trade', trader.tileX, trader.tileY)) {
      ui.showNote(v.name + ' goes to trade with the merchants');
    } else {
      ui.showNote(v.name + ' can\'t reach the merchants');
    }
  },

  // A villager sent to trade has arrived (from startJob, jobs.js). Next to
  // the merchant: the barter window opens (the game pauses). The merchant
  // moved: follow them (a few times). Gone: never mind.
  arriveToTrade(v) {
    v.job = null;
    const ui = this.scene.get('UI');
    const trader = this.traderHere();
    if (!trader) {
      ui.showNote('The merchants have gone');
    } else if (this.tilesApart(v, trader) <= 1) {
      this.faceToward(v, trader.tileX, trader.tileY);
      v.tradeTries = 0;
      ui.openTrade(v, trader);
    } else {
      v.tradeTries = (v.tradeTries || 0) + 1;
      if (v.tradeTries > MERCHANT.tries || !this.orderJob(v, 'trade', trader.tileX, trader.tileY)) {
        ui.showNote(v.name + ' couldn\'t reach the merchants');
      }
    }
    this.nextAction(v);
  },

  // ----- TRADING -----

  // What a merchant takes in return: their "wants" (an item, or a group like
  // 'grain'), each with a worth. (Livestock too, see livestockWanted.)
  traderWants(trader) {
    const m = MERCHANTS[trader.merchant];
    return [...new Set((m ? m.wants : []).flatMap((w) => (ITEMS[w] ? [w] : itemsInGroup(w))))]
      .filter((item) => ITEMS[item] && ITEMS[item].worth);
  },

  // The kinds of livestock this merchant can bring this year (see "animals" in MERCHANTS).
  merchantAnimals(m) {
    const year = this.calendar.year;
    if (m.animals === 'local') {
      return Object.keys(LIVESTOCK).filter((k) => livestockHasCome(k, this.placeKey, year));
    }
    return (m.animals || []).filter((a) => !(year < a.fromYear)).map((a) => a.kind || a);
  },

  // The kinds of livestock this merchant buys: all of them, if they trade in animals.
  livestockWanted(trader) {
    const m = MERCHANTS[trader.merchant];
    return m && this.merchantAnimals(m).length > 0 ? Object.keys(LIVESTOCK) : [];
  },

  // "wood, stone or grain"
  merchantWantsText(m) {
    const names = m.wants.map((w) => (ITEMS[w] ? ITEMS[w].unit : w)).concat(this.merchantAnimals(m).length > 0 ? ['livestock'] : []);
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1] : names[0];
  },

  // How much of an item the village can trade away: its stock, less the seed
  // kept back for the fields (see seedNeeds). Livestock: the grown ones at home.
  spareForTrade(item) {
    if (LIVESTOCK[item]) {
      return this.livestockToSell(item).length;
    }
    return Math.max(0, (this.stock[item] || 0) - (this.seedNeeds()[item] || 0));
  },

  // What one of an item (or a kind of livestock) is worth now: its "worth",
  // more for food and weapons in troubled times (see "prices" in TENSION).
  worthNow(item) {
    const info = tradeInfo(item);
    const more = !info ? 0 : info.food || LIVESTOCK[item] ? TENSION.prices.food : WEAPONS[item] ? TENSION.prices.weapons : 0;
    return info && info.worth ? Math.round(info.worth * (1 + more * this.tension / 100) * 10) / 10 : 0;
  },

  // For the barter window: what the times do to prices, or ''.
  timesPriceText() {
    const percent = (share) => Math.round(share * this.tension);
    const food = percent(TENSION.prices.food);
    return food < 1 ? '' : 'The times are troubled: food is worth ' + food + '% more, and weapons ' + percent(TENSION.prices.weapons) + '%.';
  },

  // What a list of items is worth ({ salt: 2, wood: 5 }).
  worthOf(items) {
    return Math.round(Object.entries(items).reduce((sum, [item, n]) => sum + n * this.worthNow(item), 0) * 10) / 10;
  },

  // What the merchant asks for what they give: their goods (and the rare
  // good, if bought) times MERCHANT.markup.
  askingWorth(get, rare) {
    return (this.worthOf(get) + (rare ? MERCHANT.rareWorth : 0)) * MERCHANT.markup;
  },

  // A deal is made (the window's Trade button, see trade-window.js): the
  // goods change hands; the villager who came studies the rare good and
  // learns its tech; the traders may leave a sickness behind.
  makeTrade(trader, villager, get, give, rare) {
    const m = MERCHANTS[trader.merchant];
    const ui = this.scene.get('UI');
    for (const [item, n] of Object.entries(give)) {
      if (LIVESTOCK[item]) this.sellLivestock(item, n);
      else this.addStock(item, -n);
    }
    for (const [item, n] of Object.entries(get)) {
      if (!n) continue;
      if (LIVESTOCK[item]) this.addLivestock(item, n, trader.tileX, trader.tileY);   // (they walk to the pasture)
      else this.addStock(item, n);
      trader.goods[item] = Math.max(0, (trader.goods[item] || 0) - n);
    }
    const list = (items) => Object.entries(items).filter(([, n]) => n > 0)
      .map(([item, n]) => (LIVESTOCK[item] && n === 1 ? LIVESTOCK[item].one : n + ' ' + tradeInfo(item).unit)).join(', ');
    const got = [list(get)];
    if (rare && trader.rare) {
      const tech = trader.rare.tech;
      got.push(trader.rare.label);
      trader.rare = null;
      if (TECHS[tech] && !this.knows(tech)) {
        const learner = villager && !villager.dead && !villager.knows.includes(tech) ? villager : null;
        if (learner) {
          this.learn(learner, tech);
        } else {
          this.runOutcomes([{ learnTech: tech, count: 1 }]);
        }
        ui.showNote((learner ? learner.name : 'A villager') + ' learned ' + TECHS[tech].name + '.');
      }
    }
    this.noteChoice(m.title, 'Traded ' + list(give) + ' for ' + got.filter(Boolean).join(' and '));   // (the chronicle)
    for (const [disease, chance] of Object.entries(m.sick || {})) {
      if (DISEASES[disease] && Math.random() < chance && this.sickenSome(disease, 1).length > 0) {
        this.alert('The merchants left ' + DISEASES[disease].cause + ' behind', villager, ALERTS.danger);
      }
    }
  },
});
