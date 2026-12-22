// combat.js - part of Historia (see DESIGN.md for how the files fit together).
//  Fighters: characters on a side (raiders, ...) that are not villagers.
//  They appear at the edge, go for the nearest enemy and hit them, can be
//  hurt and die. One fight routine for all sides. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {

  // ----- FIGHTERS -----

  // Make the fighters from a save ("saved" is the saved list). A new game, or
  // a save from before fighters, has none.
  makeFighters(saved) {
    return (saved || [])
      .filter((s) => SIDES[s.side])   // skip any side the game doesn't know
      .map((s) => this.makeFighter(s));
  },

  // Make one fighter from plain data "s" (a new one, or one from a save).
  makeFighter(s) {
    const side = SIDES[s.side];
    // The body: a circle in the side's color with a thick black outline, so
    // it doesn't look like a villager.
    const circle = this.add.circle(this.tileCenter(s.tileX), this.tileCenter(s.tileY), 10, side.color)
      .setStrokeStyle(3, 0x2e222f)
      .setDepth(5);
    // Eyes, drawn every frame by drawEyes (the same as villagers').
    const eyes = this.add.graphics().setDepth(5.5);
    const fighter = {
      id: s.id,            // their own number (shared counter with villagers,
                           // so a fighter and a villager never have the same id)
      side: s.side,        // a key of SIDES, like 'raiders'
      name: s.name || side.name,
      health: s.health,    // 100 = healthy, 0 = dead (see hurt in villagers.js)
      tileX: s.tileX,
      tileY: s.tileY,
      facing: s.facing ? { dx: s.facing.dx, dy: s.facing.dy } : { dx: 0, dy: 1 },
      weapon: WEAPONS[s.weapon] ? s.weapon : side.weapon,   // a key of WEAPONS
      circle: circle,
      eyes: eyes,
      fightTimer: null,    // the wait before their next look around (see fightStep)
      // What they're here for: 'fight' (attack the nearest enemy) or 'raid'
      // (go for the stockpile, steal, run; see raidStep).
      goal: s.goal || 'fight',
      fleeing: s.fleeing || false,   // running off the map (see leaveStep)
      loot: s.loot ? { ...s.loot } : {},   // what they stole: { berries: 6, wood: 4 }
      captiveId: s.captiveId != null ? s.captiveId : null,   // the villager they carry off (see CAPTIVES)
      // A merchant (goal 'trade', see merchants.js): their kind (a key of
      // MERCHANTS), the goods they still have, a rare good ({ tech, label }
      // or null) and how long they still stay (ms of game time).
      merchant: s.merchant || null,
      goods: s.goods ? { ...s.goods } : {},
      rare: s.rare ? { tech: s.rare.tech, label: s.rare.label } : null,
      stayLeft: s.stayLeft || 0,
      dead: false,
    };
    // Peaceful ones (merchants) can be clicked: a card with a Trade button.
    if (side.peaceful) {
      circle.setInteractive({ useHandCursor: true });
      circle.on('pointerdown', (pointer) => {
        if (pointer.leftButtonDown() && !this.buildMode && !this.gatherMode && !this.zoneMode) {
          this.scene.get('UI').openTraderCard(fighter);
        }
      });
    }
    return fighter;
  },

  // Start every fighter's fight routine (after making them, or after a load).
  // A short random delay, so a group doesn't move in lockstep. (After a
  // load: whoever they were carrying off is held again, see holdCaptive.)
  startFighters(fighters) {
    for (const fighter of fighters) {
      const captive = this.captiveOf(fighter);
      if (captive) {
        this.holdCaptive(captive, fighter);
      } else {
        fighter.captiveId = null;
      }
      this.fightLater(fighter, Phaser.Math.Between(0, COMBAT.thinkTime));
    }
  },


  // ----- FIGHTING -----
  // One routine for everyone who fights, whatever their side: raiders now,
  // drafted villagers later (step 3). A "fighter" here is anything with
  // tileX, tileY, circle, facing and health (villagers have all of these).

  // Which side someone is on. Villagers are the village's side.
  sideOf(who) {
    return who.side || 'village';
  },

  // Is this someone nobody fights (a merchant, see "peaceful" in SIDES)?
  isPeaceful(who) {
    return !!(who.side && SIDES[who.side] && SIDES[who.side].peaceful);
  },

  // Is anyone hostile on the map (raiders...; merchants don't count)?
  hostilesHere() {
    return this.fighters.some((f) => !this.isPeaceful(f));
  },

  // Their weapon (from WEAPONS). A fighter's "weapon" is a key of WEAPONS; a
  // villager's is the item they hold (a key of ITEMS, like 'spear'), or
  // null: fists.
  weaponOf(who) {
    const key = who.side ? who.weapon : (ITEMS[who.weapon] && ITEMS[who.weapon].weapon);
    return WEAPONS[key] || WEAPONS[COMBAT.defaultWeapon];
  },

  // ----- ARMING VILLAGERS -----
  // Someone took, lost or was given a weapon: tell the screens (the registry
  // key "weapons", how many weapons villagers hold; see the Production panel).
  weaponsChanged() {
    this.registry.set('weapons', this.villagers.filter((v) => !v.dead && v.weapon).length);
  },

  // Work (see WORK): a villager with no weapon, or a weaker one than the best
  // in stock (a wooden spear, with iron spears in stock), walks to the
  // stockpile and takes the best one (an item with "weapon" in ITEMS),
  // putting their old one back. They keep it, also while they work; drafted,
  // they fight with it. Returns true if they took this on.
  findArmWork(villager) {
    const strength = (i) => WEAPONS[ITEMS[i].weapon].damage[1];
    const item = ITEM_ORDER.filter((i) => ITEMS[i].weapon && WEAPONS[ITEMS[i].weapon] && this.stock[i] > 0)
      .sort((a, b) => strength(b) - strength(a))[0];
    if (!item || (villager.weapon && strength(item) <= this.weaponOf(villager).damage[1])) {
      return false;
    }
    const name = ITEMS[item].name.toLowerCase();
    const aName = (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name;   // "a spear", "an iron spear"
    if (this.isInStockpile(villager.tileX, villager.tileY)) {
      // We're there: put back the old one (if any) and take it.
      if (villager.weapon) {
        this.addStock(villager.weapon, 1);
      }
      this.addStock(item, -1);
      villager.weapon = item;
      this.weaponsChanged();
      this.floatText(villager, 'took ' + aName, '#c7dcd0');
      villager.marker.setVisible(false);
      this.waitThenStep(villager);
      return true;
    }
    const path = this.shortestPath(villager, this.stockpileTiles());
    if (path === null || path.length === 0) {
      return false;
    }
    // Walk there; when they arrive, nextAction looks for work again, and
    // this takes it (if nobody took the last one first).
    villager.task = 'Going to take ' + aName;
    villager.path = path;
    const goal = path[path.length - 1];
    villager.marker.setPosition(this.tileCenter(goal.x), this.tileCenter(goal.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // Everyone alive on a different side. (Not a villager being carried off:
  // they can't fight, or run. Peaceful ones, merchants, have no enemies and
  // are nobody's enemy.)
  enemiesOf(who) {
    if (this.isPeaceful(who)) {
      return [];
    }
    const side = this.sideOf(who);
    return [...this.villagers, ...this.fighters]
      .filter((other) => !other.dead && !other.carriedBy && this.sideOf(other) !== side && !this.isPeaceful(other));
  },

  // The nearest enemy, as the crow flies (or null if there's none).
  nearestEnemy(who) {
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of this.enemiesOf(who)) {
      const d = Phaser.Math.Distance.Between(who.tileX, who.tileY, enemy.tileX, enemy.tileY);
      if (d < bestDistance) {
        best = enemy;
        bestDistance = d;
      }
    }
    return best;
  },

  // How many tiles apart two characters are (diagonal counts as 1, like a
  // king in chess), to check if they're in range.
  tilesApart(a, b) {
    return Math.max(Math.abs(a.tileX - b.tileX), Math.abs(a.tileY - b.tileY));
  },

  // Run fightStep again after "ms" (game time: stops while paused).
  fightLater(fighter, ms) {
    fighter.fightTimer = this.time.delayedCall(ms, () => {
      fighter.fightTimer = null;
      this.fightStep(fighter);
    });
  },

  // A raider's (or other non-villager's) fight routine: find the nearest
  // enemy and do one fight action against them (see fightAction), then again.
  // Looking again after every step means they follow a moving enemy, and
  // switch to a closer one.
  // Raiders on a raid: run off the map when fleeing; fight only villagers
  // within RAID.engageRange; otherwise go for the stockpile (see raidStep).
  fightStep(fighter) {
    if (fighter.dead || this.gameOver) {
      return;
    }
    if (fighter.goal === 'trade') {
      this.tradeStep(fighter);   // a merchant (see merchants.js)
      return;
    }
    if (fighter.goal === 'raid' && !fighter.fleeing && fighter.health <= RAID.fleeHealth) {
      fighter.fleeing = true;   // too hurt: give up and run
    }
    if (fighter.fleeing) {
      this.leaveStep(fighter);
      return;
    }
    const enemy = this.nearestEnemy(fighter);
    if (fighter.goal === 'raid' && (!enemy || this.tilesApart(fighter, enemy) > RAID.engageRange)) {
      this.raidStep(fighter);
      return;
    }
    if (!enemy) {
      this.fightLater(fighter, COMBAT.thinkTime);   // nobody to fight: wait
      return;
    }
    if (this.tilesApart(fighter, enemy) <= 1 && this.canCarryOff(fighter, enemy) && Math.random() < RAID.grabChance) {
      this.grabCaptive(fighter, enemy);   // grab them instead of hitting (see CAPTIVES)
      this.fightLater(fighter, COMBAT.thinkTime);
      return;
    }
    const result = this.fightAction(fighter, enemy, () => this.fightStep(fighter));
    if (result === 'hit') {
      this.fightLater(fighter, this.weaponOf(fighter).cooldown);
    } else if (result === 'stuck') {
      this.breakThrough(fighter, [{ x: enemy.tileX, y: enemy.tileY }]);   // walled out: break a way in
    }
  },

  // Walk one step toward the nearest of the goal tiles by this fighter's own
  // walking rules; if walled out, break a way in (see breakThrough).
  stepToward(fighter, goals) {
    // (Round other people if there's a way, see pathAroundPeople in movement.js.)
    const path = this.pathAroundPeople(fighter, goals, (x, y) => this.canWalk(fighter, x, y));
    if (path && path.length > 0) {
      this.stepTo(fighter, path[0].x, path[0].y, () => this.fightStep(fighter));
    } else if (path) {
      this.fightLater(fighter, COMBAT.thinkTime);   // already there
    } else {
      this.breakThrough(fighter, goals);
    }
  },

  // ----- RAIDS -----
  // A raider on a raid: standing on the stockpile, steal; otherwise head there.
  raidStep(fighter) {
    if (this.isInStockpile(fighter.tileX, fighter.tileY)) {
      this.steal(fighter);
      fighter.fleeing = true;   // got it: now run
      this.fightLater(fighter, COMBAT.thinkTime);
      return;
    }
    this.stepToward(fighter, this.stockpileTiles());
  },

  // Take up to RAID.carry things from the stockpile (in ITEMS order).
  steal(fighter) {
    let room = RAID.carry;
    const taken = [];
    for (const item of ITEM_ORDER) {
      const amount = Math.min(room, this.stock[item]);
      if (amount > 0) {
        this.addStock(item, -amount);
        fighter.loot[item] = (fighter.loot[item] || 0) + amount;
        room -= amount;
        taken.push(amount + ' ' + ITEMS[item].unit);
      }
    }
    if (taken.length > 0) {
      this.alert('A raider stole ' + taken.join(', ') + '!', fighter, ALERTS.warning);
    }
  },

  // What a fighter carries, as text ("6 berries, 4 wood"), or '' for nothing.
  lootText(fighter) {
    return ITEM_ORDER.filter((item) => fighter.loot[item] > 0)
      .map((item) => fighter.loot[item] + ' ' + ITEMS[item].unit).join(', ');
  },

  // A fleeing raider: on the edge of the map, they're gone (with their loot);
  // otherwise one step toward the nearest edge tile they can stand on.
  leaveStep(fighter) {
    const x = fighter.tileX;
    const y = fighter.tileY;
    if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
      const loot = this.lootText(fighter);
      this.alert('A raider got away' + (loot ? ' with ' + loot : ''), { tileX: x, tileY: y }, ALERTS.warning);
      this.carryOffCaptive(fighter);   // whoever they carry is gone for good
      if (this.raid && fighter.goal === 'raid') {
        this.raid.escaped += 1;
        for (const item of Object.keys(fighter.loot)) {
          this.raid.stolen[item] = (this.raid.stolen[item] || 0) + fighter.loot[item];
        }
      }
      this.removeFighter(fighter);
      return;
    }
    const edges = [];
    for (let i = 0; i < MAP_WIDTH; i++) {
      edges.push({ x: i, y: 0 }, { x: i, y: MAP_HEIGHT - 1 });
    }
    for (let j = 1; j < MAP_HEIGHT - 1; j++) {
      edges.push({ x: 0, y: j }, { x: MAP_WIDTH - 1, y: j });
    }
    this.stepToward(fighter, edges);
  },

  // A fighter leaves the map alive (a raider got away).
  removeFighter(fighter) {
    fighter.dead = true;   // (not dead, but nothing should move them again)
    this.removeFighterShapes(fighter);
    this.fighters.splice(this.fighters.indexOf(fighter), 1);
    this.checkRaidOver();
  },

  // Once the last raider of a raid is dead or gone: a banner with how it
  // went, and which villagers were killed, wounded or carried off (see CAPTIVES).
  checkRaidOver() {
    if (!this.raid || this.fighters.some((f) => f.goal === 'raid')) {
      return;
    }
    const r = this.raid;
    this.raid = null;
    const lost = this.lootText({ loot: r.stolen });
    let text = r.killed + ' raider' + (r.killed === 1 ? '' : 's') + ' killed, ' +
      r.escaped + ' got away.';
    text += lost ? '\n\nThey took ' + lost + ' with them.' : '\n\nThey took nothing.';
    // What it cost the village. (Wounded: whoever was hit and is still here.)
    const wounded = this.villagers.filter((v) => !v.dead && r.hurt.includes(v.id)).map((v) => v.name);
    const toll = [['Killed', r.dead], ['Wounded', wounded], ['Carried off', r.taken]].filter(([, names]) => names.length > 0);
    text += '\n\n' + (toll.length > 0 ? toll.map(([what, names]) => what + ': ' + this.namesText(names) + '.').join('\n')
      : 'No villagers were hurt.');
    // The chronicler's words: beaten off or not, and who was carried off.
    let line = r.killed > 0 ? this.lineFor('raidBeaten', { killed: r.killed }) : this.lineFor('raidGone');
    if (r.taken.length > 0) {
      line += ' ' + this.lineFor('carriedOff', { names: this.namesText(r.taken), was: r.taken.length === 1 ? 'was' : 'were' });
      text += '\nThose carried off will not come back.' +
        this.awayKnowledgeText(r.lost.filter((key) => !this.knows(key)), AWAY.kinds.captive);
    }
    this.showEvent('The raid is over', text, false, null, null, line, 'danger');
  },

  // ----- CAPTIVES -----
  // Raids with "captives" (see startRaid: Vikings, slave raiders) carry
  // villagers off for real: a raider next to a villager who isn't drafted
  // may grab them (RAID.grabChance) instead of hitting, then runs for the
  // edge with them, slower (RAID.carrySlowdown). The villager rides along
  // (villager.carriedBy = the raider's id; fighter.captiveId = the
  // villager's id, saved) and does nothing else. If the raider gets away,
  // the villager is gone for good (AWAY.kinds.captive); if the raider is
  // killed first, they're free. At most raid.captives are grabbed, never
  // the leader or the last grown-ups (AWAY.keepHome).

  // The villager this fighter is carrying off, or null.
  captiveOf(fighter) {
    if (fighter.captiveId == null) {
      return null;
    }
    return this.villagers.find((v) => v.id === fighter.captiveId && !v.dead) || null;
  },

  // Can this raider grab this villager? Only on a raid with captives left
  // to take, with their hands free; a villager who isn't drafted or already
  // carried, not the leader, and not one of the last grown-ups.
  canCarryOff(fighter, v) {
    if (!this.raid || this.raid.captives <= 0 || fighter.goal !== 'raid' || fighter.captiveId != null ||
        v.side || v.carriedBy || !this.inAwayGroup(v, AWAY_GROUPS.anyone) || this.isLeader(v)) {
      return false;
    }
    if (this.isChild(v)) {
      return true;
    }
    const grownUps = this.villagers.filter((o) => !o.dead && !o.carriedBy && !this.isChild(o)).length;
    return grownUps - 1 >= AWAY.keepHome;
  },

  // The raider grabs the villager and runs for the edge.
  grabCaptive(fighter, v) {
    this.raid.captives -= 1;
    fighter.captiveId = v.id;
    fighter.fleeing = true;
    this.holdCaptive(v, fighter);
    this.alert(v.name + ' is being carried off!', fighter, ALERTS.danger);
  },

  // Stop everything this villager was doing (work, a step, a rest): they're
  // carried now (see updateCaptives), and nextAction leaves them alone.
  holdCaptive(v, fighter) {
    this.dropEverything(v);
    this.stopWorkBar(v);
    if (v.waitTimer) {
      v.waitTimer.remove();
      v.waitTimer = null;
    }
    this.tweens.killTweensOf(v.circle);
    v.sleeping = null;
    v.warming = false;
    v.carriedBy = fighter.id;
    v.task = 'Being carried off';
  },

  // Every frame (from update): a villager being carried stays on their
  // raider's tile, drawn a little above them. A raider whose captive died
  // on the way has empty hands again.
  updateCaptives() {
    for (const fighter of this.fighters) {
      if (fighter.captiveId == null) {
        continue;
      }
      const v = this.captiveOf(fighter);
      if (!v) {
        fighter.captiveId = null;
        continue;
      }
      v.tileX = fighter.tileX;
      v.tileY = fighter.tileY;
      v.circle.setPosition(fighter.circle.x, fighter.circle.y - 10);
    }
  },

  // The raider was killed (or removed): whoever they carried is free, on
  // the raider's tile, and goes back to their life.
  freeCaptive(fighter) {
    const v = this.captiveOf(fighter);
    fighter.captiveId = null;
    if (!v) {
      return;
    }
    v.carriedBy = null;
    v.tileX = fighter.tileX;
    v.tileY = fighter.tileY;
    v.circle.setPosition(this.tileCenter(v.tileX), this.tileCenter(v.tileY));
    v.task = '';
    this.alert(v.name + ' is free!', v);
    this.nextAction(v);
  },

  // The raider got away: whoever they carried is gone for good (see
  // takeAway), everyone mourns them, and the raid's banner will say so.
  carryOffCaptive(fighter) {
    const v = this.captiveOf(fighter);
    fighter.captiveId = null;
    if (!v) {
      return;
    }
    const name = v.name;
    v.carriedBy = null;
    const lost = this.takeAway([v], 'captive');
    for (const other of this.villagers) {
      this.addMemory(other, other.partnerId === v.id ? 'lostPartner' : 'mourning', name);
    }
    this.alert(name + ' has been carried off', { tileX: fighter.tileX, tileY: fighter.tileY }, ALERTS.danger);
    if (this.raid) {
      this.raid.taken.push(name);
      this.raid.lost.push(...lost.filter((key) => !this.raid.lost.includes(key)));
    }
  },

  // No way to the goal tiles (walls and closed doors in between): find the
  // shortest way as if walls and doors could be walked through, follow it,
  // and hit the first wall or door on it until it breaks.
  breakThrough(fighter, goals) {
    const path = this.findPathToAny(fighter.tileX, fighter.tileY, goals,
      (x, y) => this.canWalk(fighter, x, y) || this.isBreakable(x, y), true);   // true: straight steps only, one wall at a time
    if (!path || path.length === 0) {
      this.fightLater(fighter, COMBAT.thinkTime);   // no way at all (trees?): wait
      return;
    }
    const next = path[0];
    if (this.canWalk(fighter, next.x, next.y)) {
      this.stepTo(fighter, next.x, next.y, () => this.fightStep(fighter));
      return;
    }
    const weapon = this.weaponOf(fighter);
    this.attackTile(fighter, next.x, next.y, weapon);
    this.fightLater(fighter, weapon.cooldown);
  },

  // Can this character walk on tile (x, y)? Villagers: anything walkable.
  // Anyone else: not through tiles that are villageOnly (doors).
  canWalk(who, x, y) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.walkable) {
      return false;
    }
    return !tile.villageOnly || this.sideOf(who) === 'village';
  },

  // Can enemies break this tile (does it have health in TILES)?
  isBreakable(x, y) {
    const tile = this.tileInfo(x, y);
    return tile !== undefined && tile.health !== undefined;
  },

  // ----- DAMAGED WALLS AND DOORS -----
  // Damage is kept only for damaged tiles, by "x,y": { family, damage }.
  // "family" is the tile kind (wall, door; a wall marked to be taken down
  // counts as a wall), so if the tile turns into something else (taken down,
  // rebuilt), its old damage no longer counts.

  // The family of a tile kind: what it looks "like" (see TILES), or itself.
  tileFamily(kind) {
    return (TILES[kind] && TILES[kind].like) || kind;
  },

  // How much damage the tile at (x, y) has taken (0 if none).
  tileDamageAt(x, y) {
    const entry = this.tileDamage[x + ',' + y];
    if (!entry || !this.map[y] || entry.family !== this.tileFamily(this.map[y][x])) {
      return 0;
    }
    return entry.damage;
  },

  // Damage a wall or door. When its health runs out, it breaks: it becomes
  // its "breaksTo" tile (open ground).
  damageTile(x, y, amount) {
    const tile = this.tileInfo(x, y);
    if (!tile || !tile.health) {
      return;
    }
    const key = x + ',' + y;
    const damage = this.tileDamageAt(x, y) + amount;
    if (damage < tile.health) {
      this.tileDamage[key] = { family: this.tileFamily(this.map[y][x]), damage: damage };
    } else {
      delete this.tileDamage[key];
      this.alert(tile.name.replace(/ \(.*\)/, '') + ' broken!', { tileX: x, tileY: y });
      this.map[y][x] = tile.breaksTo;
      this.drawMap();
    }
    this.drawTileDamage();
  },

  // A small red bar under each damaged wall or door: how much health is left.
  drawTileDamage() {
    const g = this.tileDamageGraphics;
    g.clear();
    for (const key of Object.keys(this.tileDamage)) {
      const [x, y] = key.split(',').map(Number);
      const tile = this.tileInfo(x, y);
      const damage = this.tileDamageAt(x, y);
      if (!tile || !tile.health || damage <= 0) {
        delete this.tileDamage[key];   // gone or changed: forget it
        continue;
      }
      const left = x * TILE_SIZE + 3;
      const top = y * TILE_SIZE + TILE_SIZE - 6;
      const width = TILE_SIZE - 6;
      g.fillStyle(0x2e222f, 0.7);
      g.fillRect(left, top, width, 4);
      g.fillStyle(0xea4f36);
      g.fillRect(left, top, width * (1 - damage / tile.health), 4);
    }
  },

  // One swing at a wall or door: like attack(), but the target is a tile.
  attackTile(fighter, x, y, weapon) {
    this.faceToward(fighter, x, y);
    this.lunge(fighter, x, y);
    const spot = { circle: { x: this.tileCenter(x), y: this.tileCenter(y) } };
    if (Math.random() >= weapon.hitChance) {
      this.floatText(spot, 'miss', '#c7dcd0');
      return;
    }
    const damage = Phaser.Math.Between(weapon.damage[0], weapon.damage[1]);
    this.floatText(spot, '-' + damage, '#fbb954');
    this.damageTile(x, y, damage);
  },

  // ONE fight action against an enemy, the same for every side (raiders and
  // drafted villagers): if they're in range, hit them; otherwise take one
  // step toward them (by the shortest path, so walls are walked around).
  // Returns 'hit' (wait for the weapon's cooldown before the next action),
  // 'step' (onStepDone is called when the step is over) or 'stuck' (no way
  // to reach them).
  fightAction(who, enemy, onStepDone) {
    const weapon = this.weaponOf(who);
    if (this.tilesApart(who, enemy) <= weapon.range) {
      this.attack(who, enemy, weapon);
      return 'hit';
    }
    // (Each side walks by its own rules: raiders can't go through doors.)
    // (Round other people if there's a way, see pathAroundPeople in movement.js.)
    const path = this.pathAroundPeople(who, [{ x: enemy.tileX, y: enemy.tileY }],
      (x, y) => this.canWalk(who, x, y));
    if (!path || path.length === 0) {
      return 'stuck';
    }
    this.stepTo(who, path[0].x, path[0].y, onStepDone);
    return 'step';
  },

  // One step onto the next tile (x, y), sliding there; then onDone.
  // Someone already there: wait a moment instead (see movement.js).
  stepTo(who, x, y, onDone) {
    if (this.fighterWaitIfBlocked(who, x, y, onDone)) {
      return;
    }
    this.faceToward(who, x, y);
    const duration = this.stepTime(this.fightStepTime(who), who.tileX, who.tileY, x, y);   // diagonals take longer
    who.tileX = x;
    who.tileY = y;
    this.tweens.add({
      targets: who.circle,
      x: this.tileCenter(x),
      y: this.tileCenter(y),
      duration: duration,
      ease: 'Linear',
      onComplete: onDone,
    });
  },

  // A quick little lunge toward tile (x, y) and back: a swing.
  lunge(fighter, x, y) {
    const homeX = this.tileCenter(fighter.tileX);
    const homeY = this.tileCenter(fighter.tileY);
    this.tweens.add({
      targets: fighter.circle,
      x: homeX + Math.sign(x - fighter.tileX) * 6,
      y: homeY + Math.sign(y - fighter.tileY) * 6,
      duration: 90,
      yoyo: true,   // and back again
      onComplete: () => {
        // (Only if they haven't stepped away in the meantime.)
        if (!fighter.dead && this.tileCenter(fighter.tileX) === homeX && this.tileCenter(fighter.tileY) === homeY) {
          fighter.circle.setPosition(homeX, homeY);
        }
      },
    });
  },

  // How long one step takes in a fight: fighters use COMBAT.stepTime;
  // villagers walk as fast as on an order (slower when starving).
  fightStepTime(who) {
    if (who.side) {
      return COMBAT.stepTime * (who.captiveId != null ? RAID.carrySlowdown : 1);   // (carrying someone: slower)
    }
    return ORDER_STEP_TIME * (this.isStarving(who) ? STARVING_SLOWDOWN : 1);
  },

  // One hit: face the enemy, a little lunge toward them, and the damage
  // (through hurt(), like all damage).
  attack(fighter, enemy, weapon) {
    this.faceToward(fighter, enemy.tileX, enemy.tileY);
    this.lunge(fighter, enemy.tileX, enemy.tileY);
    // Does the swing land? (weapon.hitChance: 0.6 = 6 times out of 10.)
    if (Math.random() >= weapon.hitChance) {
      this.floatText(enemy, 'miss', '#c7dcd0');
      return;
    }
    // How hard: a random whole number in the weapon's damage range.
    // (A brave villager hits harder, see TRAITS; and a Guard, see WATCH.)
    const damage = Math.round(Phaser.Math.Between(weapon.damage[0], weapon.damage[1]) *
      (fighter.side ? 1 : this.traitFactor(fighter, 'damage') * (fighter.trade === 'guard' ? WATCH.guardDamage : 1)));
    this.floatText(enemy, '-' + damage, COLORS.danger);
    // How a death is told: "...died of wounds from a raider" or "(wounds from Ada)".
    const killer = fighter.side ? SIDES[fighter.side].killer : 'wounds from ' + fighter.name;
    // (For the banner at the end of the raid, see checkRaidOver.)
    if (this.raid && fighter.goal === 'raid' && !enemy.side && !this.raid.hurt.includes(enemy.id)) {
      this.raid.hurt.push(enemy.id);
    }
    this.hurt(enemy, damage, killer);
    if (!enemy.side) {
      this.wound(enemy, damage);   // a villager may start bleeding
    }
  },

  // A little text ("miss", "-7") that rises above someone and fades away.
  floatText(who, text, color) {
    const label = this.add.text(who.circle.x, who.circle.y - 14, text, mapStyle('small', { color: color })).setOrigin(0.5).setDepth(12);
    this.tweens.add({
      targets: label,
      y: label.y - 16,
      alpha: 0,
      duration: 700,
      onComplete: () => label.destroy(),
    });
  },

  // The fighter under map position (worldX, worldY), in pixels, or null.
  // (Used by the hover info and by right-click attack orders.)
  fighterNear(worldX, worldY) {
    return this.fighters.find((f) =>
      Phaser.Math.Distance.Between(worldX, worldY, f.circle.x, f.circle.y) < TILE_SIZE / 2) || null;
  },


  // ----- DRAFTED VILLAGERS (they fight) -----

  // The Draft button (or R): a drafted villager drops their work and orders
  // and only fights (and moves where you send them). Click again to let them
  // go back to work.
  toggleDraft(villager) {
    if (!villager.drafted && this.isChild(villager)) {
      this.scene.get('UI').showNote('Children don\'t fight (' + villager.name + ' grows up at ' + AGE.adult + ')');
      return;
    }
    villager.drafted = !villager.drafted;
    villager.attackTargetId = null;
    if (villager.drafted) {
      villager.held = false;          // drafted replaces "stopped"
      this.dropEverything(villager);
      this.hint('draft');
      // Falling sick undrafts a villager (see makeSick); drafting them again
      // is the player's choice: they fight while sick.
      if (this.isSick(villager)) {
        this.scene.get('UI').showNote(villager.name + ' is sick, but will fight');
      }
    }
    this.interrupt(villager);         // react now, not after the current rest or job
  },

  // Right-click on an enemy while drafted: go after that one, wherever they are.
  orderAttack(villager, enemy) {
    this.dropEverything(villager);
    villager.attackTargetId = enemy.id;   // an id, so it can be saved
    this.interrupt(villager);
  },

  // What a drafted villager does when they have no move order: fight their
  // attack target, or else the nearest enemy within COMBAT.engageRange tiles;
  // with nobody to fight, stand still and look again soon.
  draftedAction(villager) {
    let enemy = villager.attackTargetId !== null
      ? this.fighters.find((f) => f.id === villager.attackTargetId) : null;
    if (!enemy) {
      villager.attackTargetId = null;   // gone (dead): back to defending
      enemy = this.nearestEnemy(villager);
      if (enemy && this.tilesApart(villager, enemy) > COMBAT.engageRange) {
        enemy = null;
      }
    }
    villager.marker.setVisible(false);
    let wait = COMBAT.thinkTime;
    if (enemy) {
      villager.task = 'Fighting (' + enemy.name.toLowerCase() + ')';
      const result = this.fightAction(villager, enemy, () => this.nextAction(villager));
      if (result === 'step') {
        return;   // nextAction runs when the step is over
      }
      if (result === 'hit') {
        wait = this.weaponOf(villager).cooldown;
      }
    } else {
      villager.task = 'Drafted';
    }
    // Wait (weapon cooldown, or a moment), then decide again. Kept in
    // waitTimer, so an order or undrafting can cut it short.
    villager.waitTimer = this.time.delayedCall(wait, () => {
      villager.waitTimer = null;
      this.nextAction(villager);
    });
  },


  // ----- FLEEING (villagers who aren't drafted) -----

  // Should this villager run away? Yes if they aren't drafted, aren't on one
  // of the player's orders, and an enemy is within COMBAT.fleeRange tiles.
  // asleep (optional): true = they're asleep, and an enemy outside their
  // closed room doesn't wake them. (Once a wall or door is broken it's no
  // longer a room, so then they do wake up.)
  shouldFlee(villager, asleep) {
    if (villager.drafted || villager.hasOrder || !this.hostilesHere()) {
      return false;
    }
    const range = COMBAT.fleeRange * this.traitFactor(villager, 'fleeRange');   // (brave: closer)
    const room = asleep ? this.roomOf(villager.tileX, villager.tileY) : null;
    return this.enemiesOf(villager).some((enemy) => this.tilesApart(villager, enemy) <= range &&
      (!room || this.roomOf(enemy.tileX, enemy.tileY) === room));
  },

  // Take one step away from the enemies: to the neighboring tile that is
  // furthest from the closest enemy. With nowhere better to go, they're
  // cornered: wait a moment and look again. (Work is dropped; a wall they
  // were building or a tree they were planting is picked up again later.)
  flee(villager) {
    villager.path = [];
    villager.job = null;
    villager.marker.setVisible(false);
    const enemies = this.enemiesOf(villager);
    const safety = (x, y) => Math.min(...enemies.map((e) =>
      Phaser.Math.Distance.Between(x, y, e.tileX, e.tileY)));
    let best = null;
    let bestSafety = safety(villager.tileX, villager.tileY);
    for (const d of DIRECTIONS) {
      const x = villager.tileX + d.dx;
      const y = villager.tileY + d.dy;
      if (this.isWalkable(x, y) && !this.occupantOf(x, y, villager) && safety(x, y) > bestSafety) {
        best = { x: x, y: y };
        bestSafety = safety(x, y);
      }
    }
    if (!best) {
      villager.task = 'Cornered';
      villager.waitTimer = this.time.delayedCall(COMBAT.thinkTime, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
      return;
    }
    villager.task = 'Fleeing';
    villager.path = [best];
    this.takeStep(villager);   // one step, then nextAction decides again
  },

  // Every frame (from update): a villager who is busy with a job or resting
  // doesn't ask "what now?" until that's over, so if an enemy comes close,
  // cut it short so they can flee straight away.
  checkThreats() {
    if (!this.hostilesHere()) {
      return;
    }
    for (const villager of this.villagers) {
      if ((villager.workTween || villager.waitTimer) && villager.task !== 'Cornered' &&
          this.shouldFlee(villager, !!villager.sleeping)) {
        this.interrupt(villager);
      }
    }
  },

  // A group of "count" fighters of a side appears together at one edge of the
  // map (a spot with a way to the stockpile), looking toward the middle.
  // Returns how many appeared.
  // "goal": 'fight' (the default) or 'raid' (see makeFighter).
  // "at" (optional): where, { start: { x, y } } from edgeStart; none: anywhere.
  spawnFighters(sideKey, count, goal, at) {
    const edge = at || this.edgeStart();
    if (!edge) {
      return 0;
    }
    // The first one on the edge tile, the rest on free walkable tiles close by.
    const spots = [edge.start];
    const taken = (x, y) => spots.some((t) => t.x === x && t.y === y);
    for (let r = 1; r <= 3 && spots.length < count; r++) {
      for (let dy = -r; dy <= r && spots.length < count; dy++) {
        for (let dx = -r; dx <= r && spots.length < count; dx++) {
          const x = edge.start.x + dx;
          const y = edge.start.y + dy;
          if (this.isWalkable(x, y) && !taken(x, y) && !this.occupantOf(x, y)) {
            spots.push({ x: x, y: y });
          }
        }
      }
    }

    // Face the middle of the map: whichever direction (across or up/down) is
    // the bigger step.
    const midX = MAP_WIDTH / 2 - edge.start.x;
    const midY = MAP_HEIGHT / 2 - edge.start.y;
    const facing = Math.abs(midX) > Math.abs(midY)
      ? { dx: Math.sign(midX), dy: 0 }
      : { dx: 0, dy: Math.sign(midY) };

    const group = spots.map((spot) => this.makeFighter({
      id: this.nextVillagerId++, side: sideKey,
      tileX: spot.x, tileY: spot.y, health: 100, facing: facing, goal: goal || 'fight',
    }));
    this.fighters.push(...group);
    this.startFighters(group);
    return group.length;
  },

  // A fighter dies: remove them from the map and the list. A short note, not a
  // banner, so a whole group dying doesn't fill the screen with banners.
  killFighter(fighter, cause) {
    if (fighter.dead) {
      return;
    }
    fighter.dead = true;
    this.freeCaptive(fighter);   // whoever they were carrying off is free
    this.removeFighterShapes(fighter);
    this.fighters.splice(this.fighters.indexOf(fighter), 1);
    this.addBody(fighter, cause);   // their body stays where they fell (see burial.js)
    // Anything they stole goes back to the stockpile.
    const loot = this.lootText(fighter);
    for (const item of Object.keys(fighter.loot)) {
      if (ITEMS[item]) {
        this.addStock(item, fighter.loot[item]);
      }
    }
    this.scene.get('UI').showNote('A ' + fighter.name.toLowerCase() + ' has died (' + cause + ')' +
      (loot ? '. Got back ' + loot : ''));
    if (this.raid && fighter.goal === 'raid') {
      this.raid.killed += 1;
    }
    this.checkRaidOver();
  },

  // Stop a fighter's timer and movement, and take them off the map.
  removeFighterShapes(fighter) {
    if (fighter.fightTimer) {
      fighter.fightTimer.remove();
      fighter.fightTimer = null;
    }
    this.tweens.killTweensOf(fighter.circle);
    fighter.circle.destroy();
    fighter.eyes.destroy();
  },
});
