// facilities.js - part of Historia (see DESIGN.md for how the files fit together).
//  Rooms with a use: zones drawn in the Areas and Zones panel (the ZONES
//  entries with "use": the school...). A zone only works in a closed room
//  (see rooms.js) that holds one of its "needs" (a lectern for a school).
//  Then it's a facility, and its work is done there: classes in a school.
//  (Methods of the colony scene.)
//  this.service: { day, tier }: the last church service (saved), see CHURCH.
//  this.piety: services held toward the Pious spirit (saved), see CHURCH.piousAfter.
//  A patient keeps their sickbed in villager.sickbed ({ x, y }, not saved:
//  taken again after loading); villager.careLeft: ms their last treatment
//  still helps (saved).
//
//  this.useZones: { "x,y": "school" }: the zone kind on each tile (saved).
//  this.facilityRooms: { school: [{ room, zoneTiles, furniture: [{ x, y }],
//    floor: [{ x, y }], works }] }: worked out from the map and the zones
//    every time the map is drawn (findFacilities), so not saved. room: its
//    number in this.rooms, or -1 for zone tiles outdoors (never works).

// The zone kinds that are a room's use (see ZONES), in table order.
const USE_ZONES = Object.keys(ZONES).filter((key) => ZONES[key].use);

Object.assign(ColonyScene.prototype, {

  // ----- SETTING UP -----
  // In create(), before the map is drawn: the saved zones, or none (a new
  // game, or a save from before facilities). Zones of a kind that's gone are left out.
  setupFacilities(save) {
    this.useZones = {};
    for (const z of (save && save.useZones) || []) {
      if (USE_ZONES.includes(z.kind)) {
        this.useZones[z.x + ',' + z.y] = z.kind;
      }
    }
    this.facilityRooms = {};
    this.researchSlotsShown = null;   // (nothing to tell until research is set up, see facilitiesChanged)
    this.hallShown = null;
    this.service = (save && save.service) || null;
    this.piety = save && typeof save.piety === 'number' ? save.piety : 0;
  },

  // ----- THE ZONES -----
  // Add (add = true) or remove (add = false) tiles of the zone "kind" in the
  // box from (left, top) to (right, bottom): a dragged box in the Areas and
  // Zones panel. Any floor tile (furniture too), but not walls and doors,
  // fields or the graveyard. A tile of another use zone becomes this one.
  setUseZone(left, top, right, bottom, add, kind) {
    let changed = false;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + ',' + y;
        if (add && this.useZones[key] !== kind && !this.enclosesAt(x, y)
            && !this.fieldAt(x, y) && !this.isInGraveyard(x, y)) {
          this.useZones[key] = kind;
          changed = true;
        } else if (!add && this.useZones[key] === kind) {
          delete this.useZones[key];
          changed = true;
        }
      }
    }
    if (changed) {
      this.drawMap();   // works the facilities out again (findFacilities)
    }
  },

  // May an open-air zone (field, graveyard, pasture, gathering spot) go here?
  // Not in a closed room, and not on a zone for a room's use.
  isOpenAir(x, y) {
    return !this.roomOf(x, y) && !this.useZoneAt(x, y);
  },

  // The use zone on tile (x, y) (a key of ZONES), or null.
  useZoneAt(x, y) {
    return this.useZones[x + ',' + y] || null;
  },

  // From drawMap, right after findRooms: which zones are working facilities.
  // Zone tiles are grouped by the room they're in; a group works if it's in
  // a closed room that holds something it needs. (A wall built over a zone
  // tile drops it from the zone.) Then the panel's lines are updated.
  findFacilities() {
    const groups = {};   // kind -> room number -> group
    for (const key of Object.keys(this.useZones)) {
      const [x, y] = key.split(',').map(Number);
      if (this.enclosesAt(x, y)) {
        delete this.useZones[key];
        continue;
      }
      const kind = this.useZones[key];
      const room = this.roomAt[y * MAP_WIDTH + x];
      const byRoom = groups[kind] = groups[kind] || {};
      byRoom[room] = byRoom[room] || { room: room, zoneTiles: 0, furniture: [], floor: [], works: false };
      byRoom[room].zoneTiles++;
    }
    // The furniture each kind needs, in rooms that have its zone.
    const roomsWanted = new Set();
    for (const kind of Object.keys(groups)) {
      for (const need of ZONES[kind].needs) {
        for (const t of (this.tilesByKind[need] || [])) {
          const group = groups[kind][this.roomAt[t.y * MAP_WIDTH + t.x]];
          if (group && group.room !== -1) {
            group.furniture.push({ x: t.x, y: t.y, kind: need });
          }
        }
      }
      for (const group of Object.values(groups[kind])) {
        group.works = group.room !== -1 && group.furniture.length > 0;
        if (group.works) {
          roomsWanted.add(group.room);
        }
      }
    }
    // The floor of each working room (where people go to it), in one look at the map.
    const floors = {};
    if (roomsWanted.size > 0) {
      for (let i = 0; i < this.roomAt.length; i++) {
        const room = this.roomAt[i];
        if (roomsWanted.has(room)) {
          (floors[room] = floors[room] || []).push({ x: i % MAP_WIDTH, y: Math.floor(i / MAP_WIDTH) });
        }
      }
    }
    this.facilityRooms = {};
    for (const kind of USE_ZONES) {
      this.facilityRooms[kind] = Object.values(groups[kind] || {});
      for (const group of this.facilityRooms[kind]) {
        group.floor = group.works ? this.fromTheBack(floors[group.room]) : [];   // (see shelter.js)
      }
    }
    this.facilitiesChanged();
  },

  // The working facilities of a kind: [{ room, furniture, floor, ... }].
  facilities(kind) {
    return ((this.facilityRooms && this.facilityRooms[kind]) || []).filter((group) => group.works);
  },

  // The working facility of a kind that the tile (x, y) is in, or null.
  facilityAt(kind, x, y) {
    const room = this.roomAt ? this.roomAt[y * MAP_WIDTH + x] : -1;
    return room === -1 || room === undefined ? null
      : this.facilities(kind).find((group) => group.room === room) || null;
  },

  // For hover info: " (School)", " (School: needs a lectern)", or "".
  // (A zone with "name" names a working place itself: a church by its tier.)
  facilityText(x, y) {
    const kind = this.useZoneAt(x, y);
    if (!kind) {
      return '';
    }
    const zone = ZONES[kind];
    const room = this.roomAt[y * MAP_WIDTH + x];
    const group = ((this.facilityRooms && this.facilityRooms[kind]) || []).find((g) => g.room === room);
    if (group && group.works) {
      return ' (' + (zone.name ? this[zone.name](group) : zone.label) + ')';
    }
    return ' (' + zone.label + ': needs ' + (room === -1 ? 'a closed room' : zone.needsText) + ')';
  },

  // The zones changed (or the map did): the Areas and Zones panel's line for
  // each, like "2 rooms, 1 working" (see "size" in ZONES). Then what follows
  // from them: a second research project (a school), power (a meeting hall).
  facilitiesChanged() {
    for (const kind of USE_ZONES) {
      const groups = this.facilityRooms[kind] || [];
      const working = groups.filter((g) => g.works).length;
      this.registry.set(ZONES[kind].size, groups.length === 0 ? 'none'
        : groups.length + (groups.length === 1 ? ' place, ' : ' places, ') + working + ' working');
    }
    if (this.researchSlotsShown === null) {
      return;   // the game is still being set up
    }
    if (this.researchSlots() !== this.researchSlotsShown) {
      this.researchChanged();
    }
    const hall = this.hallPower();
    if (hall !== this.hallShown) {
      this.hallShown = hall;
      this.showStability();   // (the power per day changed)
    }
  },

  // Draw the use zones on the map (from drawMap): each kind in its colour,
  // lightly, with a border on the sides that don't touch more of it.
  drawUseZones(g) {
    for (const key of Object.keys(this.useZones)) {
      const kind = this.useZones[key];
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const same = (nx, ny) => this.useZoneAt(nx, ny) === kind;
      g.fillStyle(ZONES[kind].color, 0.15);
      g.lineStyle(2, ZONES[kind].color, 0.8);
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (!same(x, y - 1)) g.lineBetween(px, py, px + TILE_SIZE, py);   // top
      if (!same(x, y + 1)) g.lineBetween(px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE);   // bottom
      if (!same(x - 1, y)) g.lineBetween(px, py, px, py + TILE_SIZE);   // left
      if (!same(x + 1, y)) g.lineBetween(px + TILE_SIZE, py, px + TILE_SIZE, py + TILE_SIZE);   // right
    }
  },

  // ----- SCHOOL -----
  // How many villagers should know each tech before teaching stops: more
  // with a working school (see SCHOOL), so knowledge is kept alive.
  teachWanted() {
    return this.facilities('school').length > 0 ? SCHOOL.wanted : TEACH.wanted;
  },

  // Work (see WORK): a working school with a free lectern, and a tech this
  // villager knows that fewer than SCHOOL.wanted know, with someone who'd
  // come to learn it (a child, or an idle grown-up). The rarest first. They
  // walk to the lectern and hold a class (the 'teachClass' job).
  findClassWork(teacher) {
    const schools = this.facilities('school');
    if (schools.length === 0 || this.teacherOf(teacher) || this.gatheringsStopped()) {
      return false;
    }
    const pupil = (v, key) => v !== teacher && this.canLearn(v, key) && ((this.isChild(v) && !v.held) || this.isIdle(v));
    const techs = teacher.knows.filter((key) => TECHS[key] && this.knowersOf(key).length < SCHOOL.wanted
      && this.villagers.some((v) => pupil(v, key)));
    if (techs.length === 0) {
      return false;
    }
    techs.sort((a, b) => this.knowersOf(a).length - this.knowersOf(b).length);
    const lecterns = schools.flatMap((s) => s.furniture).filter((t) => this.isStationFree(t.x, t.y));
    return this.takeClosestJob(teacher, lecterns.map((t) => ({ type: 'teachClass', x: t.x, y: t.y, tech: techs[0] })));
  },

  // Is this villager free to come to class? Nothing in hand and nothing to
  // do: no job, order, plan, craft, planting, burial, hunt or animal on the
  // go, and not sick or stopped.
  isIdle(v) {
    return !v.dead && !v.job && !v.hasOrder && !v.drafted && !v.held && !v.sleeping && !v.moodBreak && !this.isSick(v)
      && !v.buildTarget && !v.craftTarget && !v.plantTarget && !v.buryTarget && v.huntTargetId == null && !v.herdTarget
      && !this.isCarrying(v);
  },

  // A class is over (the 'teachClass' job's "done"): everyone in the school
  // room who can learn its tech gets the lesson, SCHOOL.pointsFactor times
  // as much as a lesson on their own.
  finishClass(teacher, job) {
    const school = this.facilityAt('school', teacher.tileX, teacher.tileY);
    if (!school || !TECHS[job.tech]) {
      return;
    }
    for (const v of this.villagers) {
      if (v !== teacher && this.roomAt[v.tileY * MAP_WIDTH + v.tileX] === school.room && this.canLearn(v, job.tech)) {
        this.addLearning(v, job.tech, TEACH.pointsPerLesson * SCHOOL.pointsFactor);
      }
    }
  },

  // The teacher holding (or on the way to) a class this villager could
  // learn from, or null.
  classFor(villager) {
    return this.villagers.find((t) => t !== villager && !t.dead && t.job && t.job.type === 'teachClass'
      && this.canLearn(villager, t.job.tech) && this.facilityAt('school', t.job.x, t.job.y)) || null;
  },

  // From nextAction, when there's nothing else to do: a class is on that
  // they could learn from, so go into the school room and wait there for
  // it (children, and idle grown-ups). Returns true if they're on it.
  goToClass(villager) {
    const teacher = this.gatheringsStopped() ? null : this.classFor(villager);
    return !!teacher && this.joinGathering(villager, this.facilityAt('school', teacher.job.x, teacher.job.y),
      'In class: ' + TECHS[teacher.job.tech].name, 'Going to class');
  },

  // Go into a facility's room (a class, a service) and wait there: "here"
  // is the task once in the room, "going" on the way. They fill the room from
  // the back, and step aside for others (see canStepAside), so nobody blocks
  // the door. Returns false if they're carrying things or can't get in.
  joinGathering(villager, place, here, going) {
    if (!place || this.isCarrying(villager)) {
      return false;
    }
    villager.marker.setVisible(false);
    if (this.roomAt[villager.tileY * MAP_WIDTH + villager.tileX] === place.room) {
      // In the room: stay, then decide again.
      villager.task = here;
      villager.attending = true;
      villager.waitTimer = this.time.delayedCall(1000, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
      return true;
    }
    const spot = this.freeTileOf(villager, place.floor);
    const path = spot && this.shortestPath(villager, [spot]);
    if (!path || path.length === 0) {
      return false;
    }
    villager.task = going;
    villager.path = path;
    this.takeStep(villager);
    return true;
  },

  // ----- HOSPITAL -----
  // Does this villager belong in a sickbed? Sick, or badly hurt (below
  // HOSPITAL.hurtAt; once there, until they're back to leaveAt). Not while
  // someone is coming to bandage them (they wait where they are), and not
  // when it's hunger that hurts them (lying down wouldn't feed anyone).
  needsSickbed(v) {
    if (this.tenderOf(v) || (this.isStarving(v) && !this.isSick(v))) {
      return false;
    }
    return this.isSick(v) || v.health < (v.sickbed ? HOSPITAL.leaveAt : HOSPITAL.hurtAt);
  },

  // From nextAction: needsSickbed, and if not, give back the sickbed they had.
  wantsSickbed(v) {
    if (!this.needsSickbed(v)) {
      v.sickbed = null;
      return false;
    }
    return this.facilities('hospital').length > 0;
  },

  // Sickbeds in working hospitals that nobody else (alive) has taken: [{ x, y }].
  freeSickbeds(except) {
    const taken = new Set(this.villagers.filter((v) => v !== except && !v.dead && v.sickbed)
      .map((v) => v.sickbed.x + ',' + v.sickbed.y));
    return this.facilities('hospital').flatMap((h) => h.furniture).filter((t) => !taken.has(t.x + ',' + t.y));
  },

  // Is this villager lying in their sickbed, in a working hospital?
  inSickbed(v) {
    return !!v.sickbed && v.tileX === v.sickbed.x && v.tileY === v.sickbed.y
      && !!this.facilityAt('hospital', v.tileX, v.tileY);
  },

  // From nextAction (sick, or badly hurt): go to their sickbed (taking the
  // closest free one first) and lie there. Returns false if there's no free
  // sickbed they can reach: then the old ways (their own bed, resting).
  goToSickbed(villager) {
    let bed = villager.sickbed;
    if (bed && !this.facilities('hospital').some((h) => h.furniture.some((t) => t.x === bed.x && t.y === bed.y))) {
      bed = villager.sickbed = null;   // taken down, or the hospital no longer works
    }
    if (!bed) {
      const path = this.shortestPath(villager, this.freeSickbeds(villager));
      if (path === null) {
        return false;
      }
      const goal = path.length > 0 ? path[path.length - 1] : { x: villager.tileX, y: villager.tileY };
      bed = villager.sickbed = { x: goal.x, y: goal.y };
      // (Their work waits: the plan, planting or craft goes to someone else.)
      this.releaseBuild(villager);
      villager.plantTarget = null;
      villager.craftTarget = null;
    }
    if (villager.tileX === bed.x && villager.tileY === bed.y) {
      // Lying there: they rest as in a bed, and decide again every half second.
      villager.sleeping = 'sickbed';
      villager.task = (this.isSick(villager) ? 'Sick in hospital' : 'Healing in hospital')
        + (villager.careLeft > 0 ? ' (treated)' : '');
      villager.marker.setVisible(false);
      villager.waitTimer = this.time.delayedCall(500, () => {
        villager.waitTimer = null;
        this.nextAction(villager);
      });
      return true;
    }
    const path = this.shortestPath(villager, [bed]);
    if (path === null) {
      villager.sickbed = null;
      return false;
    }
    villager.task = 'Going to hospital';
    villager.path = path;
    villager.marker.setPosition(this.tileCenter(bed.x), this.tileCenter(bed.y));
    villager.marker.setVisible(true);
    this.takeStep(villager);
    return true;
  },

  // How much lying in a hospital sickbed changes "what" (damage, recover or
  // heal, see HOSPITAL) for this villager: resting, treated, or treated with
  // Medicine (in their own bed: BED_REST; else 1), times what a herbal remedy does
  // (HERBS, see sickness.js), anywhere.
  careFactor(v, what) {
    const herbs = v.herbsLeft > 0 ? HERBS[what] || 1 : 1;
    if (!this.inSickbed(v)) {
      return herbs * (v.sleeping === 'bed' ? BED_REST[what] || 1 : 1);
    }
    const level = !(v.careLeft > 0) ? 'rest' : this.knows('medicine') ? 'medicine' : 'treated';
    return HOSPITAL[level][what] * herbs;
  },

  // Work (see WORK): a patient lying in a sickbed whose treatment has worn
  // off, and nobody else treating them: walk over and treat them (the
  // 'treat' job). The closest first.
  findTreatWork(villager) {
    if (this.facilities('hospital').length === 0) {
      return false;
    }
    const patients = this.villagers.filter((p) => p !== villager && !p.dead && this.inSickbed(p)
      && !(p.careLeft > 0) && !this.treaterOf(p));
    const distance = (p) => Math.abs(p.tileX - villager.tileX) + Math.abs(p.tileY - villager.tileY);
    patients.sort((a, b) => distance(a) - distance(b));
    for (const patient of patients) {
      const path = this.shortestPath(villager, this.sidesOf(patient.tileX, patient.tileY));
      if (path !== null) {
        villager.path = path;
        villager.job = { type: 'treat', x: patient.tileX, y: patient.tileY, patientId: patient.id };
        villager.task = JOBS.treat.going;
        villager.marker.setPosition(this.tileCenter(patient.tileX), this.tileCenter(patient.tileY));
        villager.marker.setVisible(true);
        this.nextAction(villager);   // walks there, then starts the job
        return true;
      }
    }
    return false;
  },

  // The villager on their way to treat this one, or treating them (or null).
  treaterOf(patient) {
    return this.villagers.find((t) => !t.dead && t.job && t.job.type === 'treat'
      && t.job.patientId === patient.id) || null;
  },

  // The 'treat' job's check: the patient is still lying in that sickbed, untreated.
  canTreat(x, y, job) {
    const patient = this.villagers.find((p) => p.id === job.patientId && !p.dead);
    return !!patient && patient.tileX === x && patient.tileY === y && this.inSickbed(patient) && !(patient.careLeft > 0);
  },

  // A treatment is done: it helps the patient for HOSPITAL.careTime.
  finishTreat(villager, job) {
    const patient = this.villagers.find((p) => p.id === job.patientId);
    patient.careLeft = HOSPITAL.careTime;
    this.floatText(patient, 'treated', '#91db69');
  },

  // ----- CHURCH -----
  // A working church's tier (an index of CHURCH.tiers): the best one its
  // room fits (an altar, the room's size, stone walls).
  churchTier(group) {
    const room = this.rooms[group.room];
    const altar = group.furniture.some((t) => t.kind === 'altar');
    let best = 0;
    CHURCH.tiers.forEach((tier, i) => {
      if ((!tier.altar || altar) && room.size >= tier.minSize && (!tier.stone || room.stone)) {
        best = i;
      }
    });
    return best;
  },

  // What a tier is called now: by the era here ("worship" in PLACES eras), or CHURCH.names.
  tierName(tier) {
    return (this.eraNow().worship || CHURCH.names)[tier] || CHURCH.names[tier];
  },

  // A working church's name, by its tier ("name" in ZONES: the hover).
  churchName(group) {
    return this.tierName(this.churchTier(group));
  },

  // The village's grandest working church (the highest tier), or null.
  bestChurch() {
    let best = null;
    for (const group of this.facilities('church')) {
      if (!best || this.churchTier(group) > this.churchTier(best)) {
        best = group;
      }
    }
    return best;
  },

  // Work (see WORK): no service yet today, and nobody holding one: hold it
  // at the grandest church's shrine or altar (the 'service' job).
  findServiceWork(priest) {
    const church = this.bestChurch();
    if (!church || this.gatheringsStopped() || (this.service && this.service.day === this.todayNumber())
        || this.villagers.some((v) => v.job && v.job.type === 'service')) {
      return false;
    }
    return this.takeClosestJob(priest, church.furniture.filter((t) => this.isStationFree(t.x, t.y))
      .map((t) => ({ type: 'service', x: t.x, y: t.y })));
  },

  // A service is over (the 'service' job's "done"): today's is held, at
  // this church's tier, everyone in the room has prayed, and the first of
  // each tier is told.
  finishService(priest, job) {
    const church = this.facilityAt('church', job.x, job.y);
    if (!church) {
      return;
    }
    const tier = this.churchTier(church);
    const name = this.tierName(tier).toLowerCase();
    this.service = { day: this.todayNumber(), tier: tier };
    for (const v of this.villagers) {
      if (!v.dead && this.roomAt[v.tileY * MAP_WIDTH + v.tileX] === church.room) {
        this.addMemory(v, 'prayed', name);
      }
    }
    this.floatText(priest, 'service held', '#f9c22b');
    // Piety: a year of services makes the village Pious (see SPIRITS), and
    // each service keeps it so for CHURCH.piousYears more. (Under Holy Days,
    // or a Pious leader, a service counts for more: "piety".)
    if (this.hasSpirit('pious')) {
      this.addSpirit('pious', CHURCH.piousYears);
    } else {
      this.piety += this.villageFactor('piety');
      if (this.piety >= CHURCH.piousAfter) {
        this.piety = 0;
        this.addSpirit('pious', CHURCH.piousYears);
      }
    }
    const s = this.chronicleStats;
    const key = 'worship:' + CHURCH.tiers[tier].key;
    if (s && !s.firstBuilt[key]) {
      s.firstBuilt[key] = true;
      this.showEvent('The first ' + name, 'The village holds its first service in its own ' + name + '. ' +
        'For a day after each service, everyone is happier (mood +' + CHURCH.tiers[tier].mood + ').',
        false, null, 'building', this.lineFor('firstBuilt', { thing: name }));
    }
  },

  // The service being held now, by a villager at a church, or null.
  serviceNow() {
    return this.villagers.find((t) => !t.dead && t.job && t.job.type === 'service'
      && this.facilityAt('church', t.job.x, t.job.y)) || null;
  },

  // From nextAction, when there's nothing else to do: a service is on, so
  // go into the church and pray (children, and idle grown-ups).
  goToService(villager) {
    const priest = this.serviceNow();
    if (!priest || priest === villager || this.gatheringsStopped() || (this.service && this.service.day === this.todayNumber())) {
      return false;
    }
    const church = this.facilityAt('church', priest.job.x, priest.job.y);
    return this.joinGathering(villager, church, 'At the service', 'Going to the service');
  },

  // Mood (MOOD_CAUSES "worship"): for a day after a service, its tier's mood,
  // more in a Pious village or under a Pious leader (else 0).
  moodWorship(v) {
    const tier = this.service && CHURCH.tiers[this.service.tier];
    return tier && this.todayNumber() - this.service.day <= 1
      ? Math.round((tier.mood + (this.hasSpirit('pious') ? CHURCH.piousMood : 0)) * this.villageFactor('services')) : 0;
  },
  // Mood (MOOD_CAUSES "noServices"): a Pious village with no service for
  // more than CHURCH.missedDays days (or none ever).
  moodNoServices(v) {
    return this.hasSpirit('pious') && (!this.service || this.todayNumber() - this.service.day > CHURCH.missedDays);
  },
  worshipName() {
    return this.service ? this.tierName(this.service.tier).toLowerCase() : '';
  },

  // Close the Village: no feasts, funerals, classes or services ("gatherings"
  // in POLICIES), so the sickness spreads less.
  gatheringsStopped() {
    return this.villageFactor('gatherings') === 0;
  },

  // ----- MEETING HALL (see HALL) -----
  // What it is here and now: { name, furniture, power } ("hall" in ERAS and PLACES eras).
  hallNow() {
    return this.eraNow().hall;
  },

  // The political power a working hall gives each day: all of it with the
  // furniture of this era and place, a share with something else.
  hallPowerOf(group) {
    const hall = this.hallNow();
    const fits = group.furniture.some((t) => t.kind === hall.furniture);
    return Math.round(hall.power * (fits ? 1 : HALL.otherShare) * 100) / 100;
  },

  // Power a day from the best working hall, or 0 (the "check" in POWER_CAUSES).
  hallPower() {
    return Math.max(0, ...this.facilities('hall').map((group) => this.hallPowerOf(group)));
  },
  hallName() {
    return this.hallNow().name;
  },

  // The furniture this era's hall wants, in words: "a hearth", "an altar".
  hallWants() {
    const name = TILES[this.hallNow().furniture].name.toLowerCase();
    return (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name;
  },

  // A working hall in the hover ("name" in ZONES): "Great hall: +0.5 power a day".
  hallText(group) {
    const hall = this.hallNow();
    const power = this.hallPowerOf(group);
    return hall.name + ': +' + power + ' power a day' +
      (power < hall.power ? ', +' + hall.power + ' with ' + this.hallWants() : '');
  },

  // The Areas and Zones panel's line ("aboutNow" in ZONES).
  hallAbout() {
    const hall = this.hallNow();
    return 'Draw it in a closed room where the village meets: it gives political power each day (only the best one counts). ' +
      'Here and now it is a place called "' + titleCase(hall.name) + '", with ' + this.hallWants() + ': +' + hall.power + ' a day. ' +
      'With another of these it gives half: ' + ZONES.hall.needs.filter((kind) => kind !== hall.furniture)
        .map((kind) => TILES[kind].name.toLowerCase()).join(', ') + '.';
  },
});
