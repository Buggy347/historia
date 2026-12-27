// burial.js - part of Historia (see DESIGN.md for how the files fit together).
//  The dead and their graves (BURIAL and BURIAL_STYLES in settings.js).
//  Whoever dies (a villager or a raider) leaves a body where they fell. An
//  idle villager carries it to a free plot in the graveyard (a zone drawn in
//  the Areas and Zones panel) and lays it to rest there, the way the era does it: a
//  mound, a pyre, a churchyard grave... Unburied bodies sadden the village
//  (see MOOD_CAUSES) and may spread sickness. (Methods of the colony scene.)
//
//  this.bodies: [{ id, name, side, color, x, y, diedDay, diedText, cause,
//    disease, bornYear, carrierId, guest, alive, shape }]. side: null for a villager, else
//    a key of SIDES (a raider). disease: a sickness that spreads, which they
//    had when they died (or null). carrierId: the villager carrying them to
//    the graveyard (or null). alive: a raider who fell but isn't dead: the ms
//    they have left (null = dead; see prisoners.js, everything here about the
//    dead skips them). shape: their picture (not saved).
//  this.graves: { "x,y": { name, bornYear, died, cause, style, raider } }:
//    who lies in each grave (the tile itself is on the map, see TILES).
//  this.graveyard: { "x,y": true }: the graveyard zone's tiles.
//  A villager laying someone to rest has buryTarget: { bodyId, x, y, style }:
//    the body, the plot and the style (a key of BURIAL_STYLES). (With prison:
//    true they bring a fallen raider to a prison bed, see prisoners.js.)

Object.assign(ColonyScene.prototype, {

  // ----- SETTING UP -----
  // In create(), before the map is drawn: the saved graveyard, graves and
  // bodies, or none (a new game, or a save from before burials). (The
  // Areas and Zones panel's count comes later, once the villagers are made: see
  // graveyardChanged.)
  setupBurials(save) {
    this.graveyard = {};
    for (const t of (save && save.graveyard) || []) {
      this.graveyard[t.x + ',' + t.y] = true;
    }
    this.graves = {};
    for (const g of (save && save.graves) || []) {
      this.graves[g.x + ',' + g.y] = {
        name: g.name, bornYear: g.bornYear != null ? g.bornYear : null, died: g.died, cause: g.cause,
        style: g.style, raider: !!g.raider,
      };
    }
    this.nextBodyId = (save && save.nextBodyId) || 1;
    this.bodies = ((save && save.bodies) || []).map((b) => this.makeBody(b));
  },

  // A body from plain data (a new one, or a saved one), with its picture.
  makeBody(b) {
    const shape = this.add.graphics();
    const body = {
      id: b.id, name: b.name, side: b.side || null, color: b.color,
      x: b.x, y: b.y, diedDay: b.diedDay, diedText: b.diedText, cause: b.cause,
      disease: DISEASES[b.disease] ? b.disease : null,
      bornYear: b.bornYear != null ? b.bornYear : null,
      carrierId: b.carrierId != null ? b.carrierId : null,
      guest: !!b.guest,   // a stranger (see quests.js): no funeral
      alive: typeof b.alive === 'number' ? b.alive : null,   // (version 54 saves: all dead)
      shape: shape,
    };
    this.drawBodyShape(body);
    this.placeBodyShape(body);
    return body;
  },

  // The picture of a body: a pale shroud lying on its side, with a band in
  // the colour of the one in it. A raider who fell but is alive: lying there
  // in their own colour, with a red wound.
  drawBodyShape(body) {
    const g = body.shape;
    const alive = body.alive !== null;
    g.clear();
    g.fillStyle(alive ? body.color : 0xc7dcd0);
    g.fillEllipse(0, 0, 24, 11);
    if (alive) {
      g.fillStyle(0xe6904e);
      g.fillCircle(-9, 0, 4.5);   // the head
      g.fillStyle(WOUND.bleedColor);
      g.fillCircle(4, 0, 2.5);
    } else {
      g.fillStyle(body.color);
      g.fillRect(-2, -5, 5, 10);
    }
    g.lineStyle(1.5, 0x3e3546);
    g.strokeEllipse(0, 0, 24, 11);
  },

  // A body lying on the ground: its picture on its tile. (While it's carried,
  // moveCarriedBodies moves it along with the carrier.)
  placeBodyShape(body) {
    body.shape.setDepth(2.5).setScale(1);
    body.shape.setPosition(this.tileCenter(body.x), this.tileCenter(body.y) + 4);
  },

  // ----- A DEATH -----
  // Someone died (a villager, or a fighter like a raider): their body stays
  // where they fell. alive: a raider who fell, but isn't dead (see
  // prisoners.js). Returns the body.
  addBody(who, cause, alive) {
    const side = who.side || null;
    const sickness = who.sickness && DISEASES[who.sickness.disease];
    const body = this.makeBody({
      id: this.nextBodyId++, name: who.name, side: side,
      color: side ? SIDES[side].color : who.color,
      x: who.tileX, y: who.tileY,
      diedDay: this.todayNumber(), diedText: this.dateText(), cause: cause,
      // (A sickness that spreads goes on spreading from the body.)
      disease: sickness && sickness.spreadChance > 0 ? who.sickness.disease : null,
      bornYear: who.born ? who.born.year : null,
      guest: this.isOutsider(who),   // (or a prisoner)
      alive: alive ? PRISON.fallenDays * DAY_LENGTH : null,
    });
    this.bodies.push(body);
    if (alive) {
      this.noteFallen(body);
      return body;
    }
    this.hint('body');
    if (this.freePlots().length === 0) {
      this.alert('The dead lie unburied: draw a graveyard (Z)', { tileX: body.x, tileY: body.y }, ALERTS.warning);
    }
    return body;
  },

  // For a death banner: a line when there's nowhere to bury them ('' if there is).
  burialNote() {
    return this.freePlots().length > 0 ? ''
      : '\n\nThere is no free graveyard plot. Draw a graveyard in the Areas and Zones panel (Z), so the dead can be laid to rest.';
  },

  // How a body is called: "Jehan Martin", or "a raider".
  bodyName(body) {
    return body.side ? this.fighterName(body) : body.name;
  },

  // Take a body away (it was buried): its picture too.
  removeBody(body) {
    body.shape.destroy();
    this.bodies.splice(this.bodies.indexOf(body), 1);
  },

  // ----- THE GRAVEYARD -----
  // Add (add = true) or remove (add = false) graveyard tiles in the box from
  // (left, top) to (right, bottom): a dragged box in the Areas and Zones panel. Only
  // open ground (or a grave) in the open air (see isOpenAir) that isn't
  // stockpile or field. Graves stay graves when their tile is taken out of
  // the graveyard. Returns false if it was all indoors.
  setGraveyardArea(left, top, right, bottom, add) {
    let changed = false;
    let indoors = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        const open = this.isOpenGround(x, y) || this.graves[key] !== undefined;
        if (add && !this.graveyard[key] && open && !this.isOpenAir(x, y)) {
          indoors = true;
        } else if (add && !this.graveyard[key] && open && !this.isInStockpile(x, y) && !this.fieldAt(x, y)) {
          this.clearWildPlant(x, y);
          this.graveyard[key] = true;
          changed = true;
        } else if (!add && this.graveyard[key]) {
          delete this.graveyard[key];
          changed = true;
        }
      }
    }
    if (changed) {
      this.graveyardChanged();
      this.drawMap();
    }
    return changed || !indoors;
  },

  // Is tile (x, y) part of the graveyard?
  isInGraveyard(x, y) {
    return this.graveyard[x + ',' + y] === true;
  },

  // A plot where a grave can go: a graveyard tile of open ground, with no
  // body lying on it, that no burier (other than "except") is heading for.
  isFreePlot(x, y, except) {
    return this.isInGraveyard(x, y) && this.isTile(x, y, 'grass')
      && !this.bodies.some((b) => b.carrierId === null && b.x === x && b.y === y)
      && !this.villagers.some((v) => v !== except && v.buryTarget && v.buryTarget.x === x && v.buryTarget.y === y);
  },

  // Every free plot: [{ x, y }].
  freePlots(except) {
    const plots = [];
    for (const key of Object.keys(this.graveyard)) {
      const [x, y] = key.split(',').map(Number);
      if (this.isFreePlot(x, y, except)) {
        plots.push({ x: x, y: y });
      }
    }
    return plots;
  },

  // The graveyard's size or graves changed: the Areas and Zones panel shows it.
  graveyardChanged() {
    const size = Object.keys(this.graveyard).length;
    this.registry.set('graveyardInfo', size + (size === 1 ? ' plot, ' : ' plots, ') + this.freePlots().length + ' free');
  },

  // Draw the graveyard on the map (from drawMap): see-through grey-purple,
  // with a border on the sides that don't touch more graveyard (like the
  // stockpile).
  drawGraveyard(g) {
    g.fillStyle(BURIAL.graveyardColor, 0.3);
    g.lineStyle(2, BURIAL.graveyardColor);
    for (const key of Object.keys(this.graveyard)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (!this.isInGraveyard(x, y - 1)) g.lineBetween(px, py, px + TILE_SIZE, py);   // top
      if (!this.isInGraveyard(x, y + 1)) g.lineBetween(px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE);   // bottom
      if (!this.isInGraveyard(x - 1, y)) g.lineBetween(px, py, px, py + TILE_SIZE);   // left
      if (!this.isInGraveyard(x + 1, y)) g.lineBetween(px + TILE_SIZE, py, px + TILE_SIZE, py + TILE_SIZE);   // right
    }
  },

  // ----- STYLES -----
  // How the village lays its dead to rest now (a key of BURIAL_STYLES): the
  // era's way, in this place (see ERAS and PLACES "burial" and "burialLater").
  burialStyleNow() {
    const { burial, burialLater } = this.eraNow();
    const key = burialLater && this.calendar.year >= burialLater.from ? burialLater.style : burial;
    return BURIAL_STYLES[key] ? key : DEFAULT_BURIAL;
  },

  // What a burial in this style needs from the stockpile: { wood: 5 }, or {}.
  burialNeeds(style) {
    return (BURIAL_STYLES[style] && BURIAL_STYLES[style].needs) || {};
  },

  // Is there enough in the stockpile for one more burial in this style? What
  // other buriers still have to fetch is "promised" to them (like wood for
  // builders).
  canAffordBurial(style, villager) {
    return Object.entries(this.burialNeeds(style)).every(([item, n]) => {
      let promised = 0;
      for (const v of this.villagers) {
        if (v !== villager && v.buryTarget) {
          promised += Math.max(0, (this.burialNeeds(v.buryTarget.style)[item] || 0) - this.carriedOf(v, item));
        }
      }
      return this.stock[item] - promised >= n - this.carriedOf(villager, item);
    });
  },

  // ----- WORK (see WORK in settings.js) -----
  // Look for a body to lay to rest: the closest one nobody is seeing to, on
  // the free plot closest to it. Only if the stockpile has what the style
  // needs (wood for a pyre), and the body and the plot can be reached.
  // Returns true if this villager took it on.
  findBuryWork(villager) {
    const waiting = this.bodies.filter((b) => b.carrierId === null && b.alive === null
      && !this.villagers.some((v) => v.buryTarget && v.buryTarget.bodyId === b.id));
    if (waiting.length === 0) {
      return false;
    }
    const style = this.burialStyleNow();
    if (!this.canAffordBurial(style, villager)) {
      return false;
    }
    const plots = this.freePlots(villager);
    if (plots.length === 0) {
      return false;
    }
    const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const here = { x: villager.tileX, y: villager.tileY };
    waiting.sort((a, b) => distance(a, here) - distance(b, here));
    for (const body of waiting) {
      if (this.shortestPath(villager, this.bodyGoals(body)) === null) {
        continue;   // can't get to it
      }
      plots.sort((a, b) => distance(a, body) - distance(b, body));
      const plot = plots.find((p) =>
        this.shortestPath({ tileX: body.x, tileY: body.y }, this.sidesOf(p.x, p.y)) !== null);
      if (plot) {
        villager.buryTarget = { bodyId: body.id, x: plot.x, y: plot.y, style: style };
        this.continueBury(villager);
        return true;
      }
    }
    return false;
  },

  // Where to stand to pick up a body: on its tile, or beside it.
  bodyGoals(body) {
    return [{ x: body.x, y: body.y }, ...this.sidesOf(body.x, body.y)];
  },

  // The next part of a burial (from nextAction, like continuePlant):
  //  1. fetch what the style needs from the stockpile (wood for a pyre),
  //  2. walk to the body and pick it up,
  //  3. carry it next to the plot, and lay it to rest there (the bury job).
  continueBury(villager) {
    const t = villager.buryTarget;
    if (t.prison) {
      this.continueCapture(villager);   // a wounded raider, to the prison (see prisoners.js)
      return;
    }
    const body = this.bodies.find((b) => b.id === t.bodyId);
    if (!body || !BURIAL_STYLES[t.style] || (body.carrierId !== null && body.carrierId !== villager.id)
        || !this.isFreePlot(t.x, t.y, villager)) {
      this.giveUpBurial(villager);   // buried by someone else, or the plot is gone
      return;
    }
    if (body.carrierId !== villager.id) {
      // 1. What the style needs, from the stockpile.
      for (const [item, n] of Object.entries(this.burialNeeds(t.style))) {
        const missing = n - this.carriedOf(villager, item);
        if (missing <= 0) {
          continue;
        }
        if (!this.isAtStock(villager, item)) {
          this.walkForBurial(villager, this.stockTiles(item), 'Fetching ' + ITEMS[item].name.toLowerCase() + ' for a pyre');
          return;
        }
        if (this.stock[item] < missing) {
          this.giveUpBurial(villager);   // someone else took it
          return;
        }
        this.addStock(item, -missing);
        this.addCarried(villager, item, missing);
      }
      // 2. The body: walk there, then pick it up.
      if (Math.max(Math.abs(body.x - villager.tileX), Math.abs(body.y - villager.tileY)) > 1) {
        this.walkForBurial(villager, this.bodyGoals(body), 'Going to fetch the body of ' + this.bodyName(body));
        return;
      }
      this.pickUpBody(villager, body);
    }
    // 3. Carry it next to the plot; the bury job starts when they get there.
    const path = this.shortestPath(villager, this.sidesOf(t.x, t.y));
    if (path === null) {
      this.giveUpBurial(villager);
      return;
    }
    villager.path = path;
    villager.job = { type: 'bury', x: t.x, y: t.y };
    villager.task = 'Carrying ' + this.bodyName(body) + ' to the graveyard';
    villager.marker.setPosition(this.tileCenter(t.x), this.tileCenter(t.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // Take up a body to carry it (moveCarriedBodies moves it along).
  pickUpBody(villager, body) {
    body.carrierId = villager.id;
    body.shape.setDepth(5.8).setScale(0.7);
  },

  // Walk toward one of the goals for a burial, saying what for. Can't get
  // there: give it up.
  walkForBurial(villager, goals, task) {
    const path = this.shortestPath(villager, goals);
    if (path === null) {
      this.giveUpBurial(villager);
      return;
    }
    villager.task = task;
    villager.path = path;
    const goal = path.length > 0 ? path[path.length - 1] : { x: villager.tileX, y: villager.tileY };
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.nextAction(villager);
  },

  // Stop a burial: put the body down, and wander a step before deciding
  // again (so it can't be taken on and given up over and over at once).
  // What they fetched goes back to the stockpile (see nextAction).
  giveUpBurial(villager) {
    const prison = villager.buryTarget && villager.buryTarget.prison;
    this.releaseBuild(villager);   // (puts the body down: see dropBody)
    villager.marker.setVisible(false);
    this.waitThenStep(villager, prison ? 'can\'t bring the raider in' : 'can\'t finish the burial');
  },

  // Forget the burial (from releaseBuild: an order, drafting, sickness,
  // death...). A body they carried is put down where they stand.
  dropBody(villager) {
    const t = villager.buryTarget;
    villager.buryTarget = null;
    if (!t || !this.bodies) {
      return;
    }
    const body = this.bodies.find((b) => b.id === t.bodyId && b.carrierId === villager.id);
    if (body) {
      body.carrierId = null;
      body.x = villager.tileX;
      body.y = villager.tileY;
      this.placeBodyShape(body);
    }
  },

  // The bury job's check (JOBS "check"): the plot is still a graveyard tile
  // of open ground, and someone carrying a body is heading for it.
  canBury(x, y) {
    return this.isInGraveyard(x, y) && this.isTile(x, y, 'grass')
      && this.villagers.some((v) => v.buryTarget && v.buryTarget.x === x && v.buryTarget.y === y
        && this.bodies.some((b) => b.id === v.buryTarget.bodyId && b.carrierId === v.id));
  },

  // The bury job is done (JOBS "done"): the body is laid to rest, using up
  // what the style needed.
  finishBury(villager, job) {
    const t = villager.buryTarget;
    villager.buryTarget = null;
    const body = t && this.bodies.find((b) => b.id === t.bodyId && b.carrierId === villager.id);
    if (!body) {
      return;
    }
    for (const [item, n] of Object.entries(this.burialNeeds(t.style))) {
      this.addCarried(villager, item, -Math.min(n, this.carriedOf(villager, item)));
    }
    this.buryBody(body, job.x, job.y, t.style);
  },

  // Lay a body to rest at (x, y) in a style: the grave goes on the map, with
  // who lies there; a villager's burial goes into the chronicle. (Also used
  // by the dev tools.)
  buryBody(body, x, y, style) {
    this.map[y][x] = BURIAL_STYLES[style].tile;
    this.graves[x + ',' + y] = {
      name: body.name, bornYear: body.bornYear, died: body.diedText, cause: body.cause,
      style: style, raider: !!body.side,
    };
    this.removeBody(body);
    if (!body.side) {
      const days = this.todayNumber() - body.diedDay;
      const when = days <= 0 ? ' the day they died, of ' : ', ' + days + (days === 1 ? ' day' : ' days') + ' after dying of ';
      const laid = body.name + ' was ' + BURIAL_STYLES[style].laid + when + body.cause + '.';
      this.addChronicle('Laid to rest: ' + body.name, laid, 'burial', laid);
      this.chronicleStats.buried = (this.chronicleStats.buried || 0) + 1;
      if (!body.guest) {
        this.noteBuried(body.name);   // they get a funeral (see gathering.js)
      }
    }
    this.drawMap();
    this.graveyardChanged();
  },

  // ----- EVERY FRAME AND EVERY DAY -----
  // Every frame (from update): a carried body follows its carrier. One whose
  // carrier is gone or has given up (after loading, say) is put down.
  moveCarriedBodies() {
    for (const body of this.bodies) {
      if (body.carrierId === null) {
        continue;
      }
      const carrier = this.villagers.find((v) => v.id === body.carrierId);
      if (!carrier || !carrier.buryTarget || carrier.buryTarget.bodyId !== body.id) {
        body.carrierId = null;
        this.placeBodyShape(body);
        continue;
      }
      body.x = carrier.tileX;
      body.y = carrier.tileY;
      body.shape.setPosition(carrier.circle.x + 7, carrier.circle.y - 9);
    }
  },

  // Once a day (from nextDay): a body that holds a sickness, or has lain
  // unburied for BURIAL.rotDays, may make someone close by sick (its own
  // sickness, or BURIAL.rotDisease). force (dev tools): no chance roll.
  checkBodies(force) {
    const today = this.todayNumber();
    for (const body of this.bodies) {
      if (body.carrierId !== null || body.alive !== null) {
        continue;   // on its way to the graveyard (or a wounded raider)
      }
      const disease = body.disease || (today - body.diedDay >= BURIAL.rotDays ? BURIAL.rotDisease : null);
      if (!disease || !DISEASES[disease] || (!force && Math.random() >= BURIAL.sicknessChance)) {
        continue;
      }
      const near = this.villagers.filter((v) => !this.isSick(v) && !v.immune.includes(disease)
        && Math.abs(v.tileX - body.x) + Math.abs(v.tileY - body.y) <= BURIAL.sicknessRange);
      if (near.length > 0 && this.makeSick(Phaser.Utils.Array.GetRandom(near), disease)) {
        // (Click it to go to the body; makeSick's own alert goes to the one who's sick.)
        this.alert('It spread from the unburied body of ' + this.bodyName(body), { tileX: body.x, tileY: body.y });
      }
    }
  },

  // For mood (see MOOD_CAUSES): has a villager's body (raiders = false) or a
  // raider's (raiders = true) lain unburied for BURIAL.moodAfterDays or more?
  // (Not one being carried to the graveyard.)
  unburiedFor(raiders) {
    const today = this.todayNumber();
    return this.bodies.some((b) => b.carrierId === null && b.alive === null && !!b.side === raiders
      && today - b.diedDay >= BURIAL.moodAfterDays);
  },

  // ----- HOVER INFO -----
  // A body lying on tile (x, y), or null.
  bodyAt(x, y) {
    return this.bodies.find((b) => b.carrierId === null && b.x === x && b.y === y) || null;
  },

  // Hover text for a body: who, how and when, and why it's still lying there.
  bodyText(body) {
    if (body.alive !== null) {
      return this.fallenText(body);   // (a wounded raider, see prisoners.js)
    }
    const days = this.todayNumber() - body.diedDay;
    const ago = days <= 0 ? 'today' : days + (days === 1 ? ' day ago' : ' days ago');
    let why = 'Waiting to be laid to rest';
    if (this.villagers.some((v) => v.buryTarget && v.buryTarget.bodyId === body.id)) {
      why = 'Someone is coming for it';
    } else if (this.freePlots().length === 0) {
      why = 'No free graveyard plot (Areas and Zones panel, Z)';
    } else {
      const style = this.burialStyleNow();
      const short = Object.entries(this.burialNeeds(style)).find(([item, n]) => this.stock[item] < n);
      if (short) {
        why = 'Needs ' + short[1] + ' ' + ITEMS[short[0]].unit + ' for the ' + BURIAL_STYLES[style].name.toLowerCase();
      }
    }
    // (On lines of their own, so the label stays narrow.)
    return 'Body of ' + this.bodyName(body) + '\nDied of ' + body.cause + ', ' + ago + '\n' + why
      + (body.disease ? '\nCarries ' + DISEASES[body.disease].name.toLowerCase() : '');
  },

  // For a tile's hover text: who lies in the grave there (on lines of their
  // own, so the label stays narrow), or that it's in the graveyard. '' otherwise.
  graveText(x, y) {
    const grave = this.graves[x + ',' + y];
    if (grave && Object.values(BURIAL_STYLES).some((s) => s.tile === this.map[y][x])) {
      if (grave.raider) {
        return '\nA raider\nDied ' + grave.died;
      }
      const born = grave.bornYear != null ? 'Born ' + formatYear(grave.bornYear) + ', died ' : 'Died ';
      return '\n' + grave.name + '\n' + born + grave.died + '\nOf ' + grave.cause;
    }
    return this.isInGraveyard(x, y) ? ' (graveyard)' : '';
  },
});
