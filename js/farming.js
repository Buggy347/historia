// farming.js - part of Historia (see DESIGN.md for how the files fit together).
//  Fields and crops (CROPS in settings.js): the field zones drawn in the Areas
//  and Zones panel, plowing, sowing, growing and reaping. (Methods of the colony scene.)
//
//  this.fields holds every field tile, by "x,y":
//    { crop: 'barley', sown: false, growth: 0, soil: 80, last: 'wheat', next: 'oats' }
//  crop: what grows there (a key of CROPS, or FALLOW: left to rest);
//  sown: is a crop in the ground;
//  growth: days it has grown since sowing (ripe at CROPS growDays);
//  next: (optional) the crop the player picked for it while something else
//  was growing there: it's sown after this one is reaped;
//  soil: how rich the soil is, 0 to 100 (see ROTATION: crops use it up or
//  feed it, resting gives it back); last: the crop reaped there last time.
//  The ground itself is on the map: 'grass' until it's plowed, then 'field'.

Object.assign(ColonyScene.prototype, {

  // ----- FIELD ZONES (Fields in the Areas and Zones panel) -----
  // Make every open tile in the box from (left, top) to (right, bottom) a
  // field of "crop" (a key of CROPS), or, with crop = null, stop farming it
  // (plowed ground turns back into grass). Only grass and fields in the open
  // air (see isOpenAir), never the stockpile. Returns false if it was all
  // indoors; the map is redrawn once at the end.
  setFieldArea(left, top, right, bottom, crop) {
    let changed = false;
    let indoors = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        const field = this.fields[key];
        if (crop) {
          const open = this.isOpenGround(x, y) || this.isTile(x, y, 'field');
          if (!field && open && !this.isOpenAir(x, y)) {
            indoors = true;
          } else if (!field && open && !this.isInStockpile(x, y) && !this.isInGraveyard(x, y)) {
            this.clearWildPlant(x, y);
            this.fields[key] = { crop: crop, sown: false, growth: 0, soil: ROTATION.start, last: null };
            changed = true;
          } else if (field && field.crop !== crop && field.next !== crop) {
            // Another crop: an empty field changes now; a sown one after the reaping.
            if (field.sown) {
              field.next = crop;
            } else {
              field.crop = crop;
              delete field.next;
            }
            changed = true;
          } else if (field && field.crop === crop && field.next) {
            delete field.next;   // changed your mind: keep the crop that's there
            changed = true;
          }
        } else if (field) {
          delete this.fields[key];
          if (this.isTile(x, y, 'field')) {
            this.map[y][x] = 'grass';
          }
          changed = true;
        }
      }
    }
    if (changed) {
      this.registry.set('fieldSize', Object.keys(this.fields).length);   // the Areas and Zones panel shows it
      this.drawMap();
    }
    return changed || !indoors;
  },

  // The Fields zone (ZONES in settings.js): a dragged box draws fields of the
  // crop picked in the Areas and Zones panel (add), or removes them.
  setFieldZone(left, top, right, bottom, add) {
    return this.setFieldArea(left, top, right, bottom, add ? this.farmChoice : null);
  },

  // The field at (x, y), or undefined if it isn't one.
  fieldAt(x, y) {
    return this.fields[x + ',' + y];
  },

  // How far along a sown crop is: 'sprout', 'growing' or 'ripe' (or null if
  // nothing is sown). The picture and hover text follow this.
  cropStage(field) {
    if (!field || !field.sown) {
      return null;
    }
    const share = field.growth / CROPS[field.crop].growDays;
    return share >= 1 ? 'ripe' : share < 0.4 ? 'sprout' : 'growing';
  },

  // The crops grown in this village's place (keys of CROPS, see their "places").
  // One that comes later (startFrom) is only there from its year on, or once
  // the village has its seed or a field of it (an older save, for example).
  // all: true = of every year.
  cropsHere(all) {
    return Object.keys(CROPS).filter((key) => {
      const crop = CROPS[key];
      return placeSeverity(crop, this.placeKey) > 0 && (all === true || cropHasCome(crop, this.placeKey, this.calendar.year) ||
        this.stock[crop.seed] > 0 || Object.values(this.fields).some((f) => f.crop === key || f.next === key));
    });
  },

  // Can this crop be sown today? (Its sowSeasons, see CROPS: farming seasons,
  // see climate.js.) Never a fallow field, and not when it's too late.
  isSowingTime(crop) {
    return crop !== FALLOW && CROPS[crop].sowSeasons.includes(this.farmSeason()) && !this.isTooLate(crop);
  },

  // Sown today, would the frost (or the dry season) kill it before it's ripe?
  isTooLate(crop) {
    return !CROPS[crop].winterHardy && CROPS[crop].growDays >= this.growingDaysLeft();
  },

  // The seasons of the calendar in which it's sown here: "Spring or Summer".
  sowText(crop) {
    return this.calendarSeasons(CROPS[crop].sowSeasons).join(' or ');
  },

  // The name of a field's crop ("Wheat"), or "Fallow".
  cropName(crop) {
    return crop === FALLOW ? 'Fallow' : CROPS[crop].name;
  },

  // ----- THE JOB CHECKS (JOBS "check": can the job still be done here?) -----
  // Plow: grass in a field zone (not the stockpile).
  canPlow(x, y) {
    return this.fieldAt(x, y) !== undefined && this.isTile(x, y, 'grass') && !this.isInStockpile(x, y);
  },

  // Sow: plowed, nothing in the ground yet, and the right season.
  canSow(x, y) {
    const field = this.fieldAt(x, y);
    return field !== undefined && !field.sown && this.isTile(x, y, 'field') && this.isSowingTime(field.crop);
  },

  // Reap: the crop is ripe.
  canReap(x, y) {
    return this.isTile(x, y, 'field') && this.cropStage(this.fieldAt(x, y)) === 'ripe';
  },

  // ----- WORK (see WORK in settings.js) -----
  // Look for farm work, most urgent first: reap what's ripe, then sow (if
  // there's seed), then plow. Returns true if this villager took some on.
  findFarmWork(villager) {
    const keys = Object.keys(this.fields);
    const jobsWhere = (type, check) => keys
      .map((key) => key.split(',').map(Number))
      .filter(([x, y]) => this[check](x, y))
      .map(([x, y]) => ({ type: type, x: x, y: y }));
    return this.takeClosestJob(villager, jobsWhere('reap', 'canReap')) ||
      this.takeClosestPlanting(villager, keys) ||   // sowing: fetch a seed first (see villagers.js)
      this.takeClosestJob(villager, jobsWhere('plow', 'canPlow'));
  },

  // ----- FINISHING THE JOBS (JOBS "done") -----
  // Plowed: the grass becomes a field, ready to sow.
  finishPlow(villager, job) {
    this.map[job.y][job.x] = 'field';
  },

  // Sown: the seed the villager carried goes into the ground.
  finishSow(villager, job) {
    const field = this.fieldAt(job.x, job.y);
    this.addCarried(villager, CROPS[field.crop].seed, -1);
    field.sown = true;
    field.growth = 0;
    villager.plantTarget = null;
  },

  // Reaped: the villager carries the harvest to the stockpile (less on poor
  // soil), and the field waits to be sown again next sowing season. The crop
  // changes the soil (its "soil" in CROPS), more so the same crop twice in a row.
  finishReap(villager, job) {
    const field = this.fieldAt(job.x, job.y);
    const crop = CROPS[field.crop];
    this.addCarried(villager, crop.item, this.cropYield(field.crop, field.soil));
    const change = crop.soil + (field.last === field.crop ? ROTATION.sameCrop : 0);
    field.soil = Phaser.Math.Clamp(field.soil + change, 0, 100);
    field.last = field.crop;
    this.emptyField(field);
  },

  // Nothing grows in the field any more (reaped, or killed by the frost). It
  // waits to be sown again, with the next crop if the player picked one.
  emptyField(field) {
    field.sown = false;
    field.growth = 0;
    if (field.next) {
      field.crop = field.next;
      delete field.next;
    }
  },

  // Raiders burn the fields (the burnFields outcome, see choices.js): this
  // share (0 to 1) of the sown field tiles, picked at random, lose their crop.
  // Returns how many burned.
  burnFields(share) {
    const sown = Object.values(this.fields).filter((f) => f.sown);
    const count = Math.round(sown.length * Phaser.Math.Clamp(share, 0, 1));
    for (const field of Phaser.Utils.Array.Shuffle(sown).slice(0, count)) {
      this.emptyField(field);
    }
    if (count > 0) {
      this.drawMap();
      this.scene.get('UI').showNote('Burned: ' + count + (count === 1 ? ' field tile' : ' field tiles') + ' of crops');
    }
    return count;
  },

  // ----- SEED -----
  // How much of each item the fields still need as seed: one for every field
  // tile that isn't sown yet, like { barley: 25, wheat: 10 }. Villagers keep
  // this back and only eat it when there's no other food (see takeMeal).
  seedNeeds() {
    const needs = {};
    for (const field of Object.values(this.fields)) {
      if (!field.sown && field.crop !== FALLOW) {
        const seed = CROPS[field.crop].seed;
        needs[seed] = (needs[seed] || 0) + 1;
      }
    }
    // Seed already in a planter's hands is on its way to the fields: it
    // isn't needed from the stockpile any more (see CARRY.seeds).
    for (const v of this.villagers) {
      if (v.plantTarget && !v.dead) {
        for (const seed of Object.keys(needs)) {
          needs[seed] = Math.max(0, needs[seed] - this.carriedOf(v, seed));
        }
      }
    }
    return needs;
  },

  // How much one tile of this crop gives this year: its yield, times the
  // harvest's goodCrop or badCrop in a good or bad year (see EVENTS.harvest).
  // A crop that stands bad years better has its own badYear (see CROPS).
  // On poorer soil (0 to 100, left out = 100) it gives less: down to
  // ROTATION.poorYield of it on worn-out soil.
  cropYield(crop, soil) {
    const h = EVENTS.harvest;
    const bad = CROPS[crop].badYear !== undefined ? CROPS[crop].badYear : h.badCrop;
    const factor = this.harvest === 'good' ? h.goodCrop : this.harvest === 'bad' ? bad : 1;
    const soilFactor = ROTATION.poorYield + (1 - ROTATION.poorYield) * (soil === undefined ? 100 : soil) / 100;
    return Math.max(1, Math.round(CROPS[crop].yield * factor * soilFactor));
  },

  // ----- GROWING (once a day, from nextDay in calendar.js) -----
  // Every sown crop grows one day. In winter (or a dry season, see climate.js)
  // nothing grows: winter-hardy crops (wheat, rye, turnips) wait for spring,
  // the others die of the frost (in a dry season, only those not ripe yet).
  // Empty fields rest: their soil comes back a little (faster when fallow), but
  // not in that time. The map is redrawn only if a field looks different.
  // (cropsSafeUntil: a save from before places had their own farming year. Its
  // crops wait too, until that day.)
  growCrops() {
    const winter = this.nothingGrows();
    const rest = this.restInfo();
    const safe = this.cropsSafeUntil !== null && this.todayNumber() < this.cropsSafeUntil;
    let changed = false;
    const died = [];   // the tiles ("x,y") whose crop the frost killed
    for (const [key, field] of Object.entries(this.fields)) {
      if (!field.sown) {
        if (!winter && field.soil < 100) {
          const before = Math.floor(field.soil / 10);   // (the soil's colour changes every 10)
          field.soil = Math.min(100, field.soil + (field.crop === FALLOW ? ROTATION.fallowPerDay : ROTATION.restPerDay));
          changed = changed || Math.floor(field.soil / 10) !== before;
        }
        continue;
      }
      if (winter && !safe && !CROPS[field.crop].winterHardy && !(rest.keepsRipe && this.cropStage(field) === 'ripe')) {
        this.emptyField(field);
        died.push(key);
        changed = true;
      } else if (winter) {
        continue;   // waiting under the snow
      } else if (field.growth < CROPS[field.crop].growDays) {
        const before = this.cropStage(field);
        field.growth++;
        changed = changed || this.cropStage(field) !== before;
      }
    }
    if (died.length > 0) {
      const text = rest.killed + ' ' + died.length + (died.length === 1 ? ' field tile' : ' field tiles') + ' of crops';
      this.alert(text, this.fieldSpot(died[0]), ALERTS.warning);
      this.addChronicle(rest.title, text + '.', 'event', this.lineFor(rest.line));
    }
    if (changed) {
      this.drawMap();
    }
  },

  // Once a day (from nextDay): the frost is close (FROST.warnDays), and ripe
  // crops that won't survive it are still in the fields: an alert.
  warnFrost() {
    const days = this.growingDaysLeft() + 1;   // until the first day of winter
    if (this.nothingGrows() || days > FROST.warnDays || this.restInfo().keepsRipe) {
      return;
    }
    const ripe = Object.keys(this.fields).filter((key) =>
      this.cropStage(this.fields[key]) === 'ripe' && !CROPS[this.fields[key].crop].winterHardy);
    if (ripe.length > 0) {
      this.alert(this.restInfo().soon + ' ' + (days === 1 ? 'tomorrow' : 'in ' + days + ' days') + ': ' + ripe.length +
        (ripe.length === 1 ? ' ripe field tile' : ' ripe field tiles') + ' still to reap', this.fieldSpot(ripe[0]), ALERTS.warning);
    }
  },

  // A field's tile from its key ("x,y"), as the target of an alert.
  fieldSpot(key) {
    const [x, y] = key.split(',').map(Number);
    return { tileX: x, tileY: y };
  },

  // ----- DRAWING AND HOVER -----
  // Draw the fields with the map pen "g" (see drawMap): poor soil paler,
  // each sown crop's picture for its stage, and a thin golden edge on field
  // tiles not yet plowed.
  drawFields(g) {
    for (const [key, field] of Object.entries(this.fields)) {
      const [x, y] = key.split(',').map(Number);
      const stage = this.cropStage(field);
      if (this.isTile(x, y, 'field') && field.soil < 100) {
        g.fillStyle(0xab947a, (1 - field.soil / 100) * 0.5);   // tired, dusty soil
        g.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
      if (stage && this.isTile(x, y, 'field')) {
        drawShapes(g, CROPS[field.crop].art[stage], x * TILE_SIZE, y * TILE_SIZE);
      } else if (this.isTile(x, y, 'grass')) {
        g.lineStyle(1, 0xfbb954, 0.8);
        g.strokeRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }
  },

  // Hover text for a field tile, like " (Barley field: growing, 40%; soil
  // 75%, last: wheat)", or ''.
  fieldText(x, y) {
    const field = this.fieldAt(x, y);
    if (!field) {
      return '';
    }
    const crop = CROPS[field.crop];
    let state;
    if (this.isTile(x, y, 'grass')) {
      state = 'to plow';
    } else if (field.crop === FALLOW) {
      state = 'resting';
    } else if (!field.sown) {
      state = this.isSowingTime(field.crop) ? 'to sow' : crop.sowSeasons.includes(this.farmSeason())
        ? 'too late to sow this year' : 'sow in ' + this.sowText(field.crop);
    } else if (this.cropStage(field) === 'ripe') {
      state = 'ripe, to reap';
    } else {
      // "ripe in 6 days", and a warning if the frost comes first.
      const left = crop.growDays - field.growth;
      let when = ', ripe in ' + left + (left === 1 ? ' day' : ' days');
      if (left > this.growingDaysLeft()) {
        when += crop.winterHardy ? ' (after ' + this.climate().restName + ')' : ' (' + this.restInfo().first + ')';
      }
      state = 'growing, ' + Math.floor(100 * field.growth / crop.growDays) + '%' +
        (this.nothingGrows() ? ', waiting for ' + this.nextGrowingSeason() : when);
    }
    const next = field.next ? '; then ' + this.cropName(field.next).toLowerCase() : '';
    const soil = '; soil ' + Math.floor(field.soil) + '%' + (field.last ? ', last: ' + CROPS[field.last].name.toLowerCase() : '');
    return ' (' + this.cropName(field.crop) + ' field: ' + state + next + soil + ')';
  },

  // A short description of a crop, for the Areas and Zones panel (Fields):
  // "Sow in Autumn · ripe after 20 days · survives the winter · 6 per tile · keeps".
  cropInfo(crop) {
    const c = CROPS[crop];
    const spoils = ITEMS[c.item].spoils;
    const rest = this.restInfo();
    return 'Sow in ' + this.sowText(crop) + ' · ripe after ' + c.growDays + ' days · ' +
      (rest ? (c.winterHardy ? 'survives ' : 'dies in ') + this.climate().restName + ' · ' : '') + c.yield + ' per tile' +
      (c.badYear !== undefined ? ' (stands bad years)' : '') + ' · ' +
      (!spoils ? 'keeps in store' : spoils >= 0.03 ? 'spoils quickly' : 'spoils slowly') + ' · ' +
      (c.soil > 0 ? 'feeds the soil (+' + c.soil + ')' : 'uses up the soil (' + c.soil + ')');
  },
});
