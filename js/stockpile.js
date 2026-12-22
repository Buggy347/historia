// stockpile.js - part of Historia (see DESIGN.md for how the files fit together).
//  The stockpile: what it holds (setStock, addStock), its stacks on the
//  tiles, food spoiling, and the gain and use of each item per day (the
//  Production panel's "Gain & use" tab, see STOCK_FLOW). (Moved out of map.js.)
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- STOCKPILE STACKS -----
  // Work out what goes on each stockpile tile, from the stock: { food: 12,
  // wood: 3, ... }. Returns a list with one entry per tile: { type: 'berries',
  // amount: 10 }, or null for an empty tile. Each tile holds one stack of up
  // to the item's "stack" size. Items marked from: 'start' fill from the first
  // tile forwards, the others from the last tile backwards (see ITEMS). If
  // there's more than fits, the last stack of that item just gets bigger.
  stockpileStacks(stock, tileCount) {
    if (tileCount <= 0) {
      return [];
    }
    const items = ITEM_ORDER.filter((item) => (stock[item] || 0) > 0);
    const tiles = {};   // how many tiles each item gets
    let wanted = 0;
    for (const item of items) {
      tiles[item] = Math.ceil(stock[item] / ITEMS[item].stack);
      wanted += tiles[item];
    }
    // Too many stacks for the tiles? Give each item at least one tile (if
    // there's room), then share out the rest in ITEM_ORDER (food first).
    if (wanted > tileCount) {
      let room = tileCount;
      const given = {};
      for (const item of items) {
        given[item] = room > 0 ? 1 : 0;
        room -= given[item];
      }
      for (const item of items) {
        const extra = Math.min(tiles[item] - given[item], room);
        given[item] += extra;
        room -= extra;
      }
      for (const item of items) {
        tiles[item] = given[item];
      }
    }

    const stacks = new Array(tileCount).fill(null);
    let front = 0;
    let back = tileCount - 1;
    for (const item of items) {
      // Every stack is full except the last one, which gets whatever is left
      // (more than "stack" if it had to squeeze in).
      let left = stock[item];
      for (let i = 0; i < tiles[item]; i++) {
        const amount = i === tiles[item] - 1 ? left : ITEMS[item].stack;
        stacks[ITEMS[item].from === 'start' ? front++ : back--] = { type: item, amount: amount };
        left -= amount;
      }
    }
    return stacks;
  },

  // Change what the stockpile holds of one item (a key of ITEMS). The
  // registry tells the counters and the stacks to update.
  setStock(item, amount) {
    this.stock[item] = amount;
    this.registry.set(stockKey(item), amount);
  },

  // Add to (or, with a negative amount, take from) the stock of one item. It
  // never goes below 0.
  addStock(item, amount) {
    const before = this.stock[item];
    this.setStock(item, Math.max(0, before + amount));
    this.countStockFlow(item, this.stock[item] - before);
  },

  // ----- GAIN AND USE (see STOCK_FLOW) -----
  // this.stockFlow (saved): { today: { wood: [gain, use] }, days: [ the same
  // for each of the last STOCK_FLOW.days days, oldest first ] }. Every
  // change through addStock counts (deliveries, meals, spoiling, dues...).
  makeStockFlow(save) {
    const flow = save && save.stockFlow;
    const clean = (day) => {
      const out = {};
      for (const [item, pair] of Object.entries(day || {})) {
        if (ITEMS[item] && Array.isArray(pair)) out[item] = [Number(pair[0]) || 0, Number(pair[1]) || 0];
      }
      return out;
    };
    this.stockFlow = {
      today: clean(flow && flow.today),
      days: flow && Array.isArray(flow.days) ? flow.days.slice(-STOCK_FLOW.days).map(clean) : [],
    };
  },

  // Count a change in the stock (a gain if more, a use if less).
  countStockFlow(item, change) {
    if (!this.stockFlow || !change) {
      return;
    }
    const pair = this.stockFlow.today[item] || (this.stockFlow.today[item] = [0, 0]);
    pair[change > 0 ? 0 : 1] += Math.abs(change);
  },

  // Once a day (see nextDay): today's counts join the last days, the oldest drop off.
  rollStockFlow() {
    this.stockFlow.days.push(this.stockFlow.today);
    this.stockFlow.days = this.stockFlow.days.slice(-STOCK_FLOW.days);
    this.stockFlow.today = {};
    this.registry.set('stockFlowDay', this.todayNumber());   // (the panel shows it again)
  },

  // An item's average gain and use per day over the last days: { gain, use },
  // or null before the first day is over.
  stockFlowOf(item) {
    const days = this.stockFlow.days;
    if (days.length === 0) {
      return null;
    }
    const sum = (i) => days.reduce((s, d) => s + (d[item] ? d[item][i] : 0), 0);
    return { gain: sum(0) / days.length, use: sum(1) / days.length };
  },

  // How many days the stock of an item lasts at that rate (Infinity if it
  // isn't going down).
  stockDaysLeft(item) {
    const flow = this.stockFlowOf(item);
    if (!flow || flow.use <= flow.gain) {
      return Infinity;
    }
    return this.stock[item] / (flow.use - flow.gain);
  },

  // ----- SPOILING (once a day, from nextDay in calendar.js) -----
  // Food rots in the stockpile: each item loses its "spoils" share (ITEMS),
  // faster in summer and slower in winter (SPOIL.season), and slower for the
  // part of the stockpile that's under a roof (in a room). A share is rounded
  // up or down at random, so small piles spoil too. The seed kept back for
  // the fields (seedNeeds) is stored dry and keeps. A note says what was lost.
  spoilFood() {
    const roofed = this.stockUnderRoof();
    const factor = SPOIL.season[this.calendar.season] * (1 - roofed + roofed * SPOIL.underRoof) *
      this.villageFactor('spoil');   // (salt, some techs: slower)
    const needs = this.seedNeeds();
    const lost = [];
    for (const item of ITEM_ORDER) {
      const share = (ITEMS[item].spoils || 0) * factor;
      const spare = this.stock[item] - Math.min(this.stock[item], needs[item] || 0);
      const amount = Math.min(spare, Math.floor(spare * share + Math.random()));
      if (share > 0 && amount > 0) {
        this.addStock(item, -amount);
        this.spoiled[item] = (this.spoiled[item] || 0) + amount;
        lost.push(amount + ' ' + ITEMS[item].unit);
      }
    }
    if (lost.length > 0) {
      this.scene.get('UI').showNote('Spoiled in the stockpile: ' + lost.join(', '));
    }
  },

  // The first day of a season (from nextDay): the food that spoiled in the
  // season just past goes into the chronicle, if it was a good deal (one line
  // a season, not one a day), and the count starts again.
  noteSpoiled() {
    const items = ITEM_ORDER.filter((item) => this.spoiled[item] > 0);
    const total = items.reduce((sum, item) => sum + this.spoiled[item], 0);
    if (total >= SPOIL.chronicleFrom) {
      const season = SEASONS[(this.calendar.season + SEASONS.length - 1) % SEASONS.length].toLowerCase();
      this.addChronicle('Food spoiled', 'Spoiled in the stockpile this ' + season + ': ' +
        items.map((item) => this.spoiled[item] + ' ' + ITEMS[item].unit).join(', ') + '.', 'event',
        this.lineFor('spoiled', { season: season }));
    }
    this.spoiled = {};
  },

  // ----- SUPPLIES (see "supply" in ITEMS: salt, cloth) -----
  // Is this supply working now: some in the stockpile, and in its season?
  supplyWorking(item) {
    const supply = ITEMS[item].supply;
    return this.stock[item] > 0 && (!supply.seasons || supply.seasons.includes(SEASONS[this.calendar.season]));
  },

  // A village factor from the supplies in the stockpile (see villageFactor):
  // the value of each one working now, multiplied (1 = no change).
  supplyFactor(kind) {
    let times = 1;
    for (const item of SUPPLY_ITEMS) {
      if (ITEMS[item].supply.factor === kind && this.supplyWorking(item)) {
        times *= ITEMS[item].supply.value;
      }
    }
    return times;
  },

  // Once a day (see nextDay): supplies working are used up, about perDay a
  // day (one at a time, by chance, so nothing needs saving).
  useSupplies() {
    for (const item of SUPPLY_ITEMS) {
      if (this.supplyWorking(item) && Math.random() < ITEMS[item].supply.perDay) {
        this.addStock(item, -1);
      }
    }
  },

  // The share of stockpile tiles that are under a roof (inside a room): 0 to 1.
  stockUnderRoof() {
    const tiles = this.stockpileTiles();
    return tiles.length === 0 ? 0 : tiles.filter((t) => this.roomOf(t.x, t.y)).length / tiles.length;
  },

  // Draw the stacks: an item shape and a number on each tile that's used.
  // The stockpile tile {x, y} where an item's stack is drawn (the first one,
  // if it has several), or null if there's none of it (or no room for it).
  stackTileOf(item) {
    const tiles = this.stockpileTiles();
    const stacks = this.stockpileStacks(this.stock, tiles.length);
    const i = stacks.findIndex((s) => s !== null && s.type === item);
    return i < 0 ? null : { x: tiles[i].x, y: tiles[i].y };
  },

  // The stack drawn on stockpile tile (x, y): { type, amount }, or null if
  // the tile is empty (or not stockpile).
  stackAt(x, y) {
    const tiles = this.stockpileTiles();
    const i = tiles.findIndex((t) => t.x === x && t.y === y);
    return i < 0 ? null : this.stockpileStacks(this.stock, tiles.length)[i];
  },

  drawStockpile() {
    const g = this.stockGraphics;
    g.clear();
    const tiles = this.stockpileTiles();
    const stacks = this.stockpileStacks(this.stock, tiles.length);
    // Number labels: make more if the stockpile has grown, and hide them all
    // first (only the tiles with a stack show theirs).
    while (this.stockNumbers.length < tiles.length) {
      this.stockNumbers.push(this.add.text(0, 0, '', mapStyle('small')).setOrigin(1, 1).setDepth(3));   // anchored at the tile's bottom-right corner
    }
    for (const number of this.stockNumbers) {
      number.setVisible(false);
    }
    tiles.forEach((tile, i) => {
      const stack = stacks[i];
      if (stack === null) {
        return;
      }
      drawItemIcon(g, stack.type, this.tileCenter(tile.x), this.tileCenter(tile.y) - 2);
      this.stockNumbers[i]
        .setText(stack.amount)
        .setPosition((tile.x + 1) * TILE_SIZE - 2, (tile.y + 1) * TILE_SIZE - 1)
        .setVisible(true);
    });
  },

  // A list of every stockpile tile, like [{x: 39, y: 29}, ...], in reading
  // order: top row first, left to right. (Stacks fill them in this order.)
  stockpileTiles() {
    const tiles = Object.keys(this.stockpileZone).map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { x: x, y: y };
    });
    tiles.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    return tiles;
  },
});
