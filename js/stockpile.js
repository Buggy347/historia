// stockpile.js - part of Historia (see DESIGN.md for how the files fit together).
//  The stockpile: what it holds (setStock, addStock), what each area takes
//  (STOCK_KINDS, stockLayout), its stacks on the tiles, food spoiling, and the gain and use of each item per day (the
//  Production panel's "Gain & use" tab, see STOCK_FLOW). (Moved out of map.js.)
//  (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- WHAT AN AREA TAKES -----
  // this.stockpileZone (saved): { "x,y": { kinds, first } }. kinds: the kinds
  // of goods that tile takes (keys of STOCK_KINDS); first: goods go there
  // before anywhere else. this.stockChoice: the same, for what's drawn next.
  // The stock itself is one number per item, wherever it lies: these rules
  // say on which tiles it lies (stockLayout), so where villagers bring and
  // fetch it, how fast it spoils and what burns.

  // The settings of a tile, from anything (a save, say): no kinds = all of them.
  stockSettings(kinds, first) {
    const known = ALL_STOCK_KINDS.filter((k) => Array.isArray(kinds) && kinds.includes(k));
    return { kinds: known.length > 0 ? known : [...ALL_STOCK_KINDS], first: !!first };
  },

  // The panel's buttons: what the next drawn area takes. With everything on,
  // a click picks only that kind; after that clicks add or take away kinds
  // (taking the last one away: everything again).
  toggleStockKind(kind) {
    const now = this.stockChoice.kinds;
    const kinds = now.length === ALL_STOCK_KINDS.length ? [kind]
      : now.includes(kind) ? now.filter((k) => k !== kind) : [...now, kind];
    this.setStockChoice(this.stockSettings(kinds, this.stockChoice.first));
  },
  toggleStockFirst() {
    this.setStockChoice({ ...this.stockChoice, first: !this.stockChoice.first });
  },
  setStockChoice(choice) {
    this.stockChoice = choice;
    this.registry.set('stockChoice', choice);   // the Areas and Zones panel highlights it
  },

  // Two tiles with the same settings?
  sameStockSettings(a, b) {
    return !!a && !!b && a.first === b.first && a.kinds.join() === b.kinds.join();
  },

  // The tiles changed: the panel's line, like "9 tiles, no place for materials".
  stockpileChanged() {
    this.layoutNow = null;
    const zone = Object.values(this.stockpileZone);
    const missing = ALL_STOCK_KINDS.filter((k) => !zone.some((t) => t.kinds.includes(k)));
    this.registry.set('stockpileInfo', zone.length + ' tiles' +
      (missing.length > 0 ? ', no place for ' + missing.map((k) => STOCK_KINDS[k].label.toLowerCase()).join(', ') : ''));
  },

  // For hover info: what the tile takes, or '' if it's everything.
  stockTakesText(x, y) {
    const t = this.stockpileZone[x + ',' + y];
    const parts = [];
    if (t.kinds.length < ALL_STOCK_KINDS.length) {
      parts.push('takes ' + t.kinds.map((k) => STOCK_KINDS[k].label.toLowerCase()).join(', '));
    }
    if (t.first) parts.push('filled first');
    return parts.length > 0 ? ' (' + parts.join('; ') + ')' : '';
  },

  // On the map (from drawMap): a dot per kind on tiles that don't take
  // everything, and a small yellow arrow on those filled first.
  drawStockMarks(g, tile) {
    const t = this.stockpileZone[tile.x + ',' + tile.y];
    const px = tile.x * TILE_SIZE;
    const py = tile.y * TILE_SIZE;
    if (t.kinds.length < ALL_STOCK_KINDS.length) {
      t.kinds.forEach((k, i) => {
        g.fillStyle(0x2e222f);
        g.fillCircle(px + 6 + i * 7, py + 6, 3.5);
        g.fillStyle(STOCK_KINDS[k].color);
        g.fillCircle(px + 6 + i * 7, py + 6, 2.5);
      });
    }
    if (t.first) {
      g.fillStyle(0xf9c22b);
      g.fillTriangle(px + TILE_SIZE - 10, py + 9, px + TILE_SIZE - 3, py + 9, px + TILE_SIZE - 6.5, py + 3);
    }
  },

  // ----- STOCKPILE STACKS -----
  // Work out what lies on each stockpile tile, from the stock and what the
  // tiles take. Kept until the stock or the tiles change. Returns
  // { tiles, stacks, groups }:
  //   tiles:  every stockpile tile (as stockpileTiles)
  //   stacks: one entry per tile: { type: 'berries', amount: 10 }, or null (empty)
  //   groups: the tiles with the same settings together: { kinds, first,
  //           at: [places in "tiles"], tiles: [{ x, y }], holds: { wood: 3 stacks } },
  //           the ones to fill first in front: "first", then the ones that take
  //           fewer kinds.
  // Each tile holds one stack of up to the item's "stack" size. Items marked
  // from: 'start' fill a group from its first tile forwards, the others from
  // its last tile backwards (see ITEMS). If there's more than fits, the last
  // stack of that item just gets bigger. Goods that nothing takes (or that
  // have no tile at all) lie on any tile that's still free.
  stockLayout() {
    if (this.layoutNow) {
      return this.layoutNow;
    }
    const stock = this.stock;
    const tiles = this.stockpileTiles();
    const groups = [];
    tiles.forEach((t, i) => {
      const s = this.stockpileZone[t.x + ',' + t.y];
      let group = groups.find((g) => this.sameStockSettings(g, s));
      if (!group) {
        group = { kinds: s.kinds, first: s.first, at: [], tiles: [], holds: {} };
        groups.push(group);
      }
      group.at.push(i);
      group.tiles.push(t);
    });
    groups.sort((a, b) => (b.first - a.first) || (a.kinds.length - b.kinds.length));

    // How many tiles each item gets, in which group (holds). First one for
    // each item (if there's room), then the rest in ITEM_ORDER (food first).
    const items = ITEM_ORDER.filter((item) => (stock[item] || 0) > 0);
    const given = {};
    const room = (g) => g.at.length - Object.values(g.holds).reduce((sum, n) => sum + n, 0);
    const give = (item, n, from) => {
      for (const g of from) {
        const take = Math.min(n, room(g));
        if (take > 0) {
          g.holds[item] = (g.holds[item] || 0) + take;
          given[item] = (given[item] || 0) + take;
          n -= take;
        }
      }
    };
    const takes = (item) => groups.filter((g) => g.kinds.includes(stockKind(item)));
    items.forEach((item) => give(item, 1, takes(item)));
    items.forEach((item) => give(item, Math.ceil(stock[item] / ITEMS[item].stack) - (given[item] || 0), takes(item)));
    items.filter((item) => !given[item]).forEach((item) => give(item, 1, groups));

    // Put the stacks down: every one is full except an item's last, which
    // gets whatever is left (more than "stack" if it had to squeeze in).
    const stacks = new Array(tiles.length).fill(null);
    const ends = groups.map((g) => ({ front: 0, back: g.at.length - 1 }));
    for (const item of items) {
      let left = stock[item];
      let toPlace = given[item] || 0;
      groups.forEach((g, gi) => {
        for (let i = 0; i < (g.holds[item] || 0); i++) {
          const amount = --toPlace === 0 ? left : ITEMS[item].stack;
          const end = ends[gi];
          stacks[g.at[ITEMS[item].from === 'start' ? end.front++ : end.back--]] = { type: item, amount: amount };
          left -= amount;
        }
      });
    }
    this.layoutNow = { tiles: tiles, stacks: stacks, groups: groups };
    return this.layoutNow;
  },

  // ----- WHERE TO FETCH AND BRING THINGS -----
  // (Areas with the same settings count as one: what lies in one of them can
  // be fetched from, and brought to, all of them.)

  // The stockpile tiles to fetch from: where any of these items lie (a key of
  // ITEMS, or a list). All tiles if none is in stock, or it doesn't show.
  stockTiles(items) {
    const list = [].concat(items);
    const { tiles, groups } = this.stockLayout();
    const holding = groups.filter((g) => list.some((item) => g.holds[item]));
    return holding.length === 0 || holding.length === groups.length ? tiles : holding.flatMap((g) => g.tiles);
  },

  // Does this villager stand where they can take any of these items?
  isAtStock(villager, items) {
    return this.isInStockpile(villager.tileX, villager.tileY)
      && this.stockTiles(items).some((t) => t.x === villager.tileX && t.y === villager.tileY);
  },

  // The stockpile tiles to bring an item to: the first group that takes it
  // and has room (or, all full, one that takes it). All if nothing takes it.
  storeTiles(item) {
    const { tiles, stacks, groups } = this.stockLayout();
    const takes = groups.filter((g) => g.kinds.includes(stockKind(item)));
    const hasRoom = (g) => g.at.some((i) => !stacks[i] || (stacks[i].type === item && stacks[i].amount < ITEMS[item].stack));
    const group = takes.find(hasRoom) || takes.find((g) => g.holds[item]) || takes[0];
    return group ? group.tiles : tiles;
  },

  // Can this item be put down on the stockpile tile (x, y)? (If no tile takes
  // it: anywhere.)
  canStoreAt(item, x, y) {
    const kind = stockKind(item);
    const t = this.stockpileZone[x + ',' + y];
    return !!t && (t.kinds.includes(kind) || !Object.values(this.stockpileZone).some((o) => o.kinds.includes(kind)));
  },

  // Change what the stockpile holds of one item (a key of ITEMS). The
  // registry tells the counters and the stacks to update.
  setStock(item, amount) {
    this.stock[item] = amount;
    this.layoutNow = null;   // (the stacks are worked out again, see stockLayout)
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
  // part of it that lies under a roof (in a room, see spoilSpeed). A share is rounded
  // up or down at random, so small piles spoil too. The seed kept back for
  // the fields (seedNeeds) is stored dry and keeps. A note says what was lost.
  spoilFood() {
    const needs = this.seedNeeds();
    const lost = [];
    for (const item of ITEM_ORDER) {
      const share = (ITEMS[item].spoils || 0) * (ITEMS[item].spoils ? this.spoilSpeed(item) : 0);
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
    return this.stock[item] > 0 && (!supply.whenCold || this.isFrostSeason());   // (see climate.js)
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

  // How fast an item goes off now (1 = as in ITEMS): the season, the part of
  // it that lies under a roof, and salt and some techs (villageFactor).
  spoilSpeed(item) {
    const roofed = this.shareUnderRoof(item);
    const climate = this.climate();   // (its own numbers, or the farming season's: see climate.js)
    const season = climate.spoil ? climate.spoil[this.calendar.season] : SPOIL.season[SEASONS.indexOf(this.farmSeason())];
    return season * (1 - roofed + roofed * SPOIL.underRoof) * this.villageFactor('spoil');
  },

  // The share of an item that lies under a roof: 0 to 1, by its stacks. (What
  // is piled higher than a full stack, or has no tile, counts as spread over
  // the whole stockpile: one tile under a roof can't keep everything fresh.)
  shareUnderRoof(item) {
    const all = this.stockUnderRoof();
    const total = this.stock[item];
    if (!(total > 0)) {
      return all;
    }
    const { tiles, stacks } = this.stockLayout();
    let stacked = 0;
    let roofed = 0;
    stacks.forEach((s, i) => {
      if (s && s.type === item) {
        const n = Math.min(s.amount, ITEMS[item].stack);
        stacked += n;
        if (this.roomOf(tiles[i].x, tiles[i].y)) roofed += n;
      }
    });
    return (roofed + (total - stacked) * all) / total;
  },

  // The share of stockpile tiles that are under a roof (inside a room): 0 to 1.
  stockUnderRoof() {
    const tiles = this.stockpileTiles();
    return tiles.length === 0 ? 0 : tiles.filter((t) => this.roomOf(t.x, t.y)).length / tiles.length;
  },

  // The stockpile tile {x, y} where an item's stack is drawn (the first one,
  // if it has several), or null if there's none of it (or no room for it).
  stackTileOf(item) {
    const { tiles, stacks } = this.stockLayout();
    const i = stacks.findIndex((s) => s !== null && s.type === item);
    return i < 0 ? null : { x: tiles[i].x, y: tiles[i].y };
  },

  // The stack drawn on stockpile tile (x, y): { type, amount }, or null if
  // the tile is empty (or not stockpile).
  stackAt(x, y) {
    const { tiles, stacks } = this.stockLayout();
    const i = tiles.findIndex((t) => t.x === x && t.y === y);
    return i < 0 ? null : stacks[i];
  },

  // Draw the stacks: an item shape and a number on each tile that's used.
  drawStockpile() {
    const g = this.stockGraphics;
    g.clear();
    const { tiles, stacks } = this.stockLayout();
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
