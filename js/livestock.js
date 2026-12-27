// livestock.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village's own animals (LIVESTOCK in data/livestock.js, PASTURE in
//  settings.js): the pasture zone and whether it's fenced, grazing and winter
//  feed, what they give, young, straying, and how many to keep. The Herder's
//  work is in herding.js. (Methods of the colony scene.)
//
//  They are in this.animals like the wild ones (see animals.js), with
//  tame: true and a few things more (saved unless it says not):
//    born (a day number), ready (milk, eggs or wool waiting), hungry (days
//    without food), strayDay (the day it strayed, or null), homing (walking to
//    the pasture), way (its path there, not saved), noWay (it found none, not saved)
//
//  this.pasture: { "x,y": true }, the zone's tiles (saved). Worked out from it
//  each time the map is drawn (findPasture): this.pastureTiles and
//  this.pastureOpen (the tiles an animal can walk away from).
//  this.livestockKeep: { sheep: 8 }, how many to keep of each kind (saved).
//  this.freeGrazeUntil: until this day a new village's animals need no
//  pasture (a day number, or null; saved).

Object.assign(ColonyScene.prototype, {

  // ----- SETTING UP -----
  // In create(), before the map is drawn. Version 48 saves: no pasture yet.
  setupPasture(save) {
    this.pasture = {};
    for (const t of (save && save.pasture) || []) {
      this.pasture[t.x + ',' + t.y] = true;
    }
    this.livestockKeep = {};
    for (const [kind, info] of Object.entries(LIVESTOCK)) {
      const saved = save && save.livestockKeep ? save.livestockKeep[kind] : undefined;
      this.livestockKeep[kind] = typeof saved === 'number' ? saved : info.keep;
    }
    this.freeGrazeUntil = save && typeof save.freeGrazeUntil === 'number' ? save.freeGrazeUntil : null;
  },

  // A new village's first animals, by the stockpile. They graze freely for the
  // first season, so there's time to draw a pasture.
  addStartLivestock() {
    this.freeGrazeUntil = this.todayNumber() + DAYS_PER_SEASON;
    const at = this.villageMiddle();
    for (const [kind, info] of Object.entries(LIVESTOCK)) {
      if (!livestockHasCome(kind, this.placeKey, this.calendar.year)) continue;   // (none here yet)
      this.addLivestock(kind, (info.start && info.start[this.placeKey]) || 0, at.x, at.y);
    }
  },

  // Is it still that first season?
  grazesFreely() {
    return this.freeGrazeUntil !== null && this.todayNumber() < this.freeGrazeUntil;
  },

  // "count" animals of a kind on and around the tile (x, y). born (optional): a
  // day number (none: grown up). With no room around, they share the tile.
  addLivestock(kind, count, x, y, born) {
    const extra = { born: born !== undefined ? born : this.todayNumber() - PASTURE.growDays };
    for (let made = this.addHerdAt(kind, count, x, y, 0, extra); made < count; made++) {
      this.addAnimal({ kind: kind, herd: 0, tileX: x, tileY: y, ...extra });
    }
    this.livestockChanged();
  },

  // The middle of the stockpile (or of the map).
  villageMiddle() {
    const tiles = this.stockpileTiles();
    if (tiles.length === 0) {
      return { x: Math.floor(MAP_WIDTH / 2), y: Math.floor(MAP_HEIGHT / 2) };
    }
    return { x: Math.round(tiles.reduce((sum, t) => sum + t.x, 0) / tiles.length),
      y: Math.round(tiles.reduce((sum, t) => sum + t.y, 0) / tiles.length) };
  },

  // ----- WHO THEY ARE -----

  // The living livestock (of one kind).
  livestock(kind) {
    return this.animals.filter((a) => a.tame && !a.dead && (!kind || a.kind === kind));
  },

  // Still young (see PASTURE.growDays)? Then it's small, eats and grazes half
  // as much, and gives nothing.
  isYoung(animal) {
    return animal.tame && this.todayNumber() - animal.born < PASTURE.growDays;
  },
  halfIfYoung(animal) {
    return this.isYoung(animal) ? 0.5 : 1;
  },

  // For hover info: "Sheep (yours, 2 wool ready, hungry)".
  livestockText(animal) {
    const info = LIVESTOCK[animal.kind];
    const notes = [this.isYoung(animal) ? 'yours, young' : 'yours'];
    if (animal.health < info.health) notes.push('health ' + Math.ceil(animal.health / info.health * 100) + '%');
    if (animal.hungry > 0) notes.push('hungry');
    if (info.gives && animal.ready >= 1) notes.push(Math.floor(animal.ready) + ' ' + ITEMS[info.gives.item].unit + ' ready');
    if (animal.strayDay !== null) notes.push('strayed: right-click it to lead it home');
    if (animal.homing && animal.noWay) notes.push('finds no way into the pasture');
    if (this.surplusAnimals().includes(animal)) notes.push('to be butchered');
    return info.name + ' (' + notes.join(', ') + ')';
  },

  // ----- THE PASTURE (a zone, see ZONES) -----

  // Add (add = true) or remove (add = false) pasture tiles in the box from
  // (left, top) to (right, bottom). Only open ground that isn't stockpile,
  // field or graveyard. (Fences can be built on it afterwards.)
  setPastureArea(left, top, right, bottom, add) {
    let changed = false;
    let indoors = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        if (add && !this.pasture[key] && this.isOpenGround(x, y) && !this.isOpenAir(x, y)) {
          indoors = true;
        } else if (add && !this.pasture[key] && this.isOpenGround(x, y) && !this.isInStockpile(x, y) &&
            !this.fieldAt(x, y) && !this.isInGraveyard(x, y)) {
          this.pasture[key] = true;
          changed = true;
        } else if (!add && this.pasture[key]) {
          delete this.pasture[key];
          changed = true;
        }
      }
    }
    if (changed) {
      this.drawMap();   // (works the rest out again, see findPasture)
    }
    return changed || !indoors;   // (false: it was all indoors, see isOpenAir)
  },

  // From drawMap, after the rooms: the pasture tiles animals can stand on, and
  // which of them are open: an animal could walk from there to the edge of the
  // map (no closed fence, wall or hill around it).
  findPasture() {
    this.pastureTiles = [];
    this.pastureOpen = new Set();
    const canStand = (x, y) => { const t = this.tileInfo(x, y); return !!t && t.walkable && !t.villageOnly; };
    for (const key of Object.keys(this.pasture)) {
      const [x, y] = key.split(',').map(Number);
      if (this.isInStockpile(x, y) || this.fieldAt(x, y) || this.isInGraveyard(x, y)) {
        delete this.pasture[key];   // another zone was drawn over it
      } else if (canStand(x, y) && !this.roomOf(x, y)) {
        this.pastureTiles.push({ x: x, y: y });
      }
    }
    this.pastureAt = new Set(this.pastureTiles.map((t) => t.x + ',' + t.y));
    if (this.pastureTiles.length > 0) {
      // Like water flowing in from the edges of the map (see findRooms).
      const reached = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
      const stack = this.edgeTiles();
      while (stack.length > 0) {
        const t = stack.pop();
        if (canStand(t.x, t.y) && !reached[t.y * MAP_WIDTH + t.x]) {
          reached[t.y * MAP_WIDTH + t.x] = 1;
          stack.push(...this.sidesOf(t.x, t.y));
        }
      }
      for (const t of this.pastureTiles) {
        if (reached[t.y * MAP_WIDTH + t.x]) {
          this.pastureOpen.add(t.x + ',' + t.y);
        }
      }
    }
    this.livestockChanged();
  },

  // The pasture or the animals changed: the panels show it.
  livestockChanged() {
    if (this.animals) {
      this.registry.set('pastureInfo', this.pastureText());
    }
  },

  // "24 tiles, fenced, the animals need 14"
  pastureText() {
    const size = this.pastureTiles.length;
    if (size === 0) {
      return Object.keys(this.pasture).length > 0 ? 'no grass there (indoors)' : 'none';
    }
    return size + (size === 1 ? ' tile, ' : ' tiles, ') + (this.pastureOpen.size > 0 ? 'not closed in' : 'closed in') +
      ', the animals need ' + Math.ceil(this.pastureNeed());
  },

  // For the hover text of a pasture tile.
  pastureTileText(x, y) {
    return !this.pasture[x + ',' + y] ? '' : this.pastureOpen.has(x + ',' + y) ? ' (pasture, not closed in)' : ' (pasture)';
  },

  // The pasture tiles they need in all.
  pastureNeed() {
    return this.livestock().reduce((sum, a) => sum + LIVESTOCK[a.kind].tiles * this.halfIfYoung(a), 0);
  },

  // On the map (from drawMap): see-through green, with a border on the sides
  // that don't touch more pasture.
  drawPasture(g) {
    const color = ZONES.pasture.color;
    g.fillStyle(color, 0.18);
    g.lineStyle(2, color, 0.8);
    const S = TILE_SIZE;
    for (const key of Object.keys(this.pasture)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * S;
      const py = y * S;
      const more = (nx, ny) => this.pasture[nx + ',' + ny];
      g.fillRect(px, py, S, S);
      if (!more(x, y - 1)) g.lineBetween(px, py, px + S, py);
      if (!more(x, y + 1)) g.lineBetween(px, py + S, px + S, py + S);
      if (!more(x - 1, y)) g.lineBetween(px, py, px, py + S);
      if (!more(x + 1, y)) g.lineBetween(px + S, py, px + S, py + S);
    }
  },

  // ----- WHERE THEY WALK -----

  // Is this tile home for livestock? The pasture; with none drawn, the open
  // ground around the stockpile.
  isHomeTile(x, y) {
    if (this.pastureTiles.length > 0) {
      return this.pastureAt.has(x + ',' + y);
    }
    const at = this.villageMiddle();
    return Math.max(Math.abs(x - at.x), Math.abs(y - at.y)) <= PASTURE.looseRange && this.canLeadOver(x, y);
  },

  // May an animal walk over this tile on its way home? Also through a gate
  // (someone opens it), but not through doors, rooms or the stockpile.
  // (People and other animals don't matter: they make way.)
  canLeadOver(x, y) {
    const tile = this.tileInfo(x, y);
    return !!tile && tile.walkable && (!tile.villageOnly || tile.gate === true) && !this.isInStockpile(x, y) && !this.roomOf(x, y);
  },

  // What livestock does when it thinks (from animalThink): graze on the
  // pasture, or walk home. Returns false for a stray: that wanders like a wild one.
  livestockThink(animal) {
    if (animal.strayDay !== null && !animal.homing) {
      return false;
    }
    const info = LIVESTOCK[animal.kind];
    animal.fleeLeft = 0;
    if (this.isHomeTile(animal.tileX, animal.tileY)) {
      animal.homing = false;
      animal.strayDay = null;
      animal.way = null;
      const steps = this.animalSteps(animal).filter((t) => this.isHomeTile(t.x, t.y));
      if (steps.length > 0) {
        this.moveAnimal(animal, Phaser.Utils.Array.GetRandom(steps), info.walk);
      } else {
        this.restAnimal(animal);
      }
      return true;
    }
    animal.homing = true;
    if (!animal.way || animal.way.length === 0) {
      animal.way = this.wayHome(animal);
    }
    const next = animal.way && animal.way[0];
    animal.noWay = !next;
    if (!next || !this.canStep(animal.tileX, animal.tileY, next.x, next.y, (x, y) => this.canLeadOver(x, y))) {
      animal.way = null;   // no way (a fence with no gate?), or it changed: look again later
      this.restAnimal(animal, PASTURE.lookAgain);
      return true;
    }
    animal.way.shift();
    this.moveAnimal(animal, next, PASTURE.homeStep);
    return true;
  },

  // The path to the closest home tile that's free, or null.
  wayHome(animal) {
    let goals = this.pastureTiles;
    if (goals.length === 0) {
      goals = [];
      const at = this.villageMiddle();
      for (let y = at.y - PASTURE.looseRange; y <= at.y + PASTURE.looseRange; y++) {
        for (let x = at.x - PASTURE.looseRange; x <= at.x + PASTURE.looseRange; x++) {
          if (this.canLeadOver(x, y)) goals.push({ x: x, y: y });
        }
      }
    }
    const taken = new Set(this.animals.filter((a) => a !== animal && !a.dead).map((a) => a.tileX + ',' + a.tileY));
    const free = goals.filter((t) => !taken.has(t.x + ',' + t.y));
    return this.findPathToAny(animal.tileX, animal.tileY, free.length > 0 ? free : goals, (x, y) => this.canLeadOver(x, y));
  },

  // ----- EACH DAY (from nextDay, calendar.js) -----
  livestockDay() {
    const season = this.farmSeason();   // (the farming year of the place, see climate.js)
    const first = this.calendar.day === 1;
    for (const animal of this.livestock()) {
      this.sizeAnimal(animal);   // (grown up today?)
    }
    this.loseStrays();
    this.feedLivestock();
    this.livestockGives(season, first);
    this.checkStraying();
    if (first && season === PASTURE.season) {
      this.birthLivestock();
    }
    if (this.todayNumber() === this.freeGrazeUntil && this.pastureTiles.length === 0 && this.livestock().length > 0) {
      this.alert('The livestock have no pasture: draw one (Z), or they eat from the stores and stray', this.livestock()[0], ALERTS.warning);
    }
    this.livestockChanged();
  },

  // The animals that find grass today: none in a winter with frost (dry grass
  // will do, so a dry season is fine); else as many as the pasture has room for
  // (in the order they came). Strays find their own.
  grazingAnimals() {
    const all = this.livestock();
    if (this.isFrostSeason()) {
      return all.filter((a) => a.strayDay !== null);
    }
    if (this.grazesFreely()) {
      return all;
    }
    let room = this.pastureTiles.length;
    return all.filter((a) => {
      if (a.strayDay !== null) return true;
      const need = LIVESTOCK[a.kind].tiles * this.halfIfYoung(a);
      if (need > room) return false;
      room -= need;
      return true;
    });
  },

  // What these animals eat from the stores in a day.
  feedFor(animals) {
    return animals.reduce((sum, a) => sum + LIVESTOCK[a.kind].feed * this.halfIfYoung(a), 0);
  },

  // The crops in the stockpile that livestock may eat (never the seed).
  spareFeed() {
    const needs = this.seedNeeds();
    return FEED_ITEMS.reduce((sum, item) => sum + this.spareOf(item, needs), 0);
  },

  // Does the village need crops for its animals in winter? (Only where it freezes.)
  needsWinterFeed() {
    return this.climate().rest === 'frost';
  },

  // What all of them need for a whole winter.
  winterFeedNeed() {
    return this.feedFor(this.livestock()) * DAYS_PER_SEASON;
  },

  // For the warning (see WARNINGS): the crops left over once the livestock has
  // eaten for the rest of the winter (below 0: not enough). Only from autumn on.
  winterFeedLeft() {
    const autumn = this.farmSeason() === 'Autumn';
    if (!this.needsWinterFeed() || (!autumn && !this.isFrostSeason()) || this.livestock().length === 0) {
      return Infinity;
    }
    const days = this.isFrostSeason() ? DAYS_PER_SEASON - this.calendar.day : DAYS_PER_SEASON;
    return this.spareFeed() - this.feedFor(this.livestock()) * days;
  },

  // Take up to n food for the animals out of the stockpile, from what there's
  // most of first. Returns how much there was.
  takeFeed(n) {
    const needs = this.seedNeeds();
    let left = n;
    for (const item of [...FEED_ITEMS].sort((a, b) => this.spareOf(b, needs) - this.spareOf(a, needs))) {
      const take = Math.min(left, Math.floor(this.spareOf(item, needs)));
      if (take > 0) {
        this.addStock(item, -take);
        left -= take;
      }
    }
    return n - left;
  },

  // Those that find no grass eat from the stores. Not enough: some go hungry,
  // get weaker, and die after PASTURE.starveDays days.
  feedLivestock() {
    const grazing = new Set(this.grazingAnimals());
    const eaters = this.livestock().filter((a) => !grazing.has(a));
    grazing.forEach((a) => this.fedToday(a, true));
    if (eaters.length === 0) {
      return;
    }
    const need = this.feedFor(eaters);
    const wanted = Math.floor(need + Math.random());   // (a part, like 1.8: rounded up or down by chance)
    const got = wanted > 0 ? this.takeFeed(wanted) : 0;
    let share = wanted > 0 && got < wanted ? need * got / wanted : Infinity;
    const hadHungry = this.livestock().some((a) => a.hungry > 0);
    let died = 0;
    for (const animal of eaters) {
      const eats = LIVESTOCK[animal.kind].feed * this.halfIfYoung(animal);
      const fed = eats <= share;
      if (fed) share -= eats;
      this.fedToday(animal, fed);
      if (animal.dead) died++;
    }
    const hungry = this.livestock().filter((a) => a.hungry > 0);
    if (died > 0) {
      this.alert(died + ' of the livestock starved', this.animals.find((a) => a.tame && a.dead) || null, ALERTS.danger);
    } else if (hungry.length > 0 && !hadHungry) {
      this.alert('The livestock are hungry: no crops to spare in the stores', hungry[0], ALERTS.warning);
    }
  },

  // One animal's day: fed (it gets better), or not.
  fedToday(animal, fed) {
    const full = LIVESTOCK[animal.kind].health;
    animal.hungry = fed ? 0 : animal.hungry + 1;
    animal.health = Math.min(full, animal.health + (fed ? 1 : -1) * full / PASTURE.starveDays);
    if (animal.health <= 0.001) {
      this.killAnimal(animal);
      this.setAnimalMark(animal, true);   // (whoever hunts can still butcher it, see hunting.js)
      this.registry.set('gatherSummary', this.gatherSummary());
    }
  },

  // Milk, eggs and wool (see "gives" in LIVESTOCK): grown, fed animals that are home.
  livestockGives(season, first) {
    for (const animal of this.livestock()) {
      const gives = LIVESTOCK[animal.kind].gives;
      if (!gives || this.isYoung(animal) || animal.hungry > 0 || animal.strayDay !== null) {
        continue;
      }
      if (gives.yearly) {
        if (first && season === gives.yearly.season) {
          animal.ready = gives.yearly.amount;
        }
      } else if (!this.isFrostSeason()) {
        animal.ready = Math.min(gives.most, animal.ready + gives.perDay);
      }
    }
  },

  // Each spring: young, for every kind with at least two grown ones at home.
  birthLivestock() {
    let born = 0;
    for (const kind of Object.keys(LIVESTOCK)) {
      const grown = this.livestock(kind).filter((a) => !this.isYoung(a) && a.strayDay === null);
      if (grown.length < 2) {
        continue;
      }
      const young = Math.min(Math.floor(grown.length * LIVESTOCK[kind].young + Math.random()), PASTURE.most - this.livestock().length);
      for (let i = 0; i < young; i++) {
        const mother = Phaser.Utils.Array.GetRandom(grown);
        this.addLivestock(kind, 1, mother.tileX, mother.tileY, this.todayNumber());
        born++;
      }
    }
    if (born > 0) {
      this.alert(born + (born === 1 ? ' young animal was' : ' young animals were') + ' born to the livestock', this.livestock().pop(), THEME.color.title);
    }
  },

  // ----- STRAYING -----

  // An animal whose pasture isn't closed in may walk off (PASTURE.strayChance a day).
  checkStraying() {
    if (this.grazesFreely()) {
      return;
    }
    for (const animal of this.livestock()) {
      const open = this.pastureTiles.length === 0 || this.pastureOpen.has(animal.tileX + ',' + animal.tileY);
      if (animal.strayDay === null && !animal.homing && open && Math.random() < PASTURE.strayChance) {
        this.strayAway(animal);
      }
    }
  },

  // It walks off, away from the village; a Herder can lead it home (see herding.js).
  strayAway(animal) {
    const at = this.villageMiddle();
    animal.strayDay = this.todayNumber();
    animal.homing = false;
    animal.way = null;
    animal.fleeLeft = PASTURE.straySteps;
    animal.fleeFrom = { x: at.x, y: at.y };
    this.wakeAnimal(animal);
    this.alert(LIVESTOCK[animal.kind].one.replace(/^a/, 'A') + ' has strayed' +
      (this.pastureTiles.length > 0 ? ' (the pasture isn\'t closed in)' : ''), animal, ALERTS.warning);
  },

  // Strays nobody fetched in time are gone.
  loseStrays() {
    for (const animal of this.livestock()) {
      if (animal.strayDay !== null && !animal.homing && this.todayNumber() - animal.strayDay >= PASTURE.strayDays) {
        this.alert('The stray ' + LIVESTOCK[animal.kind].one.replace(/^an? /, '') + ' is gone for good', { tileX: animal.tileX, tileY: animal.tileY }, ALERTS.danger);
        this.removeAnimal(animal);
      }
    }
  },

  // ----- HOW MANY TO KEEP -----

  // The Production panel's + and −.
  changeLivestockKeep(kind, change) {
    this.livestockKeep[kind] = Math.max(0, this.livestockKeep[kind] + change);
  },

  // The animals above the number to keep: grown ones at home, the oldest first.
  surplusAnimals() {
    const list = [];
    for (const kind of Object.keys(LIVESTOCK)) {
      const grown = this.livestock(kind).filter((a) => !this.isYoung(a) && a.strayDay === null);
      const over = grown.length - this.livestockKeep[kind];
      if (over > 0) {
        list.push(...grown.sort((a, b) => a.born - b.born || a.id - b.id).slice(0, over));
      }
    }
    return list;
  },

  // Grown ones at home that could be sold (see spareForTrade in merchants.js),
  // and selling n of them: the oldest go.
  livestockToSell(kind) {
    return this.livestock(kind).filter((a) => !this.isYoung(a) && a.strayDay === null).sort((a, b) => a.born - b.born || a.id - b.id);
  },
  sellLivestock(kind, n) {
    this.livestockToSell(kind).slice(0, n).forEach((a) => this.removeAnimal(a));
    this.livestockChanged();
  },

  // For a save.
  pastureToSave() {
    return Object.keys(this.pasture).map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { x: x, y: y };
    });
  },

  // ----- DEV TOOLS (see the World tab in dev-panel.js) -----
  devAddLivestock(kind) {
    const view = this.cameras.main.worldView;
    const x = Phaser.Math.Clamp(Math.floor(view.centerX / TILE_SIZE), 0, MAP_WIDTH - 1);
    const y = Phaser.Math.Clamp(Math.floor(view.centerY / TILE_SIZE), 0, MAP_HEIGHT - 1);
    if (!this.isWalkable(x, y)) {
      return 'No open ground at the middle of the screen';
    }
    this.addLivestock(kind, 2, x, y);
    return 'Added 2 ' + LIVESTOCK[kind].many;
  },
  devFillLivestock() {
    for (const animal of this.livestock()) {
      const gives = LIVESTOCK[animal.kind].gives;
      if (gives) animal.ready = gives.yearly ? gives.yearly.amount : gives.most;
    }
  },
  devGrowLivestock() {
    for (const animal of this.livestock()) {
      animal.born = Math.min(animal.born, this.todayNumber() - PASTURE.growDays);
      this.sizeAnimal(animal);
    }
  },
  devStray() {
    const animal = Phaser.Utils.Array.GetRandom(this.livestock().filter((a) => a.strayDay === null));
    if (!animal) return 'No livestock';
    this.strayAway(animal);
    return null;
  },
  devHungryLivestock() {
    this.livestock().forEach((a) => this.fedToday(a, false));
  },
  devRemoveLivestock() {
    this.livestock().forEach((a) => this.removeAnimal(a));
    this.livestockChanged();
  },
  devLivestockCounts() {
    return Object.keys(LIVESTOCK).filter((kind) => this.livestock(kind).length > 0)
      .map((kind) => this.livestock(kind).length + ' ' + LIVESTOCK[kind].many).join(', ') || 'none';
  },
});
