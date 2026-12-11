// villager-info.js - part of Historia (see DESIGN.md for how the files fit together).
//  The villager info window: select a villager and press I to see everything
//  about them. What it shows comes from the VILLAGER_INFO table (settings.js):
//  one section per entry, each filled in by a method below. A new system adds
//  a section there (and its method here). Methods of the UI scene.

Object.assign(UIScene.prototype, {

  // Make the window (hidden until opened). It sits on the right, just below
  // the villager list.
  makeInfoWindow() {
    const width = 240;
    this.infoVillager = null;   // whose details are showing (null = closed)
    this.infoWindow = this.add.container(0, 0).setVisible(false).setDepth(50);

    // Dark background. Interactive, so clicks on it don't reach the map.
    this.infoBackground = this.add.rectangle(0, 0, width, 100, 0x000000, 0.85)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x666666)
      .setInteractive();
    // The villager's colour dot and name at the top.
    this.infoDot = this.add.circle(16, 16, 7, 0xffffff).setStrokeStyle(1, 0x222222);
    this.infoName = this.add.text(30, 7, '', {
      fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', fontStyle: 'bold',
    });
    // X closes it.
    const close = this.add.text(width - 8, 6, 'X', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#444444', padding: { x: 5, y: 1 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => this.closeInfo());
    this.infoWindow.add([this.infoBackground, this.infoDot, this.infoName, close]);

    // One title and one block of text for each section in VILLAGER_INFO.
    this.infoSections = VILLAGER_INFO.map((section) => {
      const title = this.add.text(10, 0, section.title, {
        fontFamily: 'Arial', fontSize: '12px', color: '#f1c40f', fontStyle: 'bold',
      });
      const body = this.add.text(10, 0, '', {
        fontFamily: 'Arial', fontSize: '12px', color: '#dddddd',
        wordWrap: { width: width - 20 },
      });
      // Lines that start with + or - go in these, in green and red.
      const good = this.add.text(10, 0, '', {
        fontFamily: 'Arial', fontSize: '12px', color: COLORS.good,
        wordWrap: { width: width - 20 },
      });
      const bad = this.add.text(10, 0, '', {
        fontFamily: 'Arial', fontSize: '12px', color: COLORS.bad,
        wordWrap: { width: width - 20 },
      });
      this.infoWindow.add([title, body, good, bad]);
      return { section, title, body, good, bad };
    });

    // Its screen area, so clicks on it are ignored by the map (see isOverUI).
    this.infoArea = { x: 0, y: 0, width: width, height: 100, hidden: true };
    this.uiAreas.push(this.infoArea);
  },

  // I: open the window for the selected villager, or close it if it's open.
  toggleInfo() {
    if (this.infoVillager) {
      this.closeInfo();
    } else if (this.colony.selected) {
      this.openInfo(this.colony.selected);
    }
  },

  // Show this villager's details.
  openInfo(villager) {
    this.infoVillager = villager;
    this.infoWindow.setVisible(true);
    this.infoArea.hidden = false;
    this.updateInfoWindow();
  },

  closeInfo() {
    this.infoVillager = null;
    this.infoWindow.setVisible(false);
    this.infoArea.hidden = true;
  },

  // Every frame (while open): fill in each section and fit the window around
  // them. It follows the selection, and closes if the villager has died.
  updateInfoWindow() {
    if (!this.infoVillager) {
      return;
    }
    const selected = this.colony.selected;
    if (selected && selected !== this.infoVillager && !selected.dead) {
      this.infoVillager = selected;
    }
    const v = this.infoVillager;
    if (v.dead) {
      this.closeInfo();
      return;
    }
    this.infoDot.setFillStyle(v.color);
    this.infoName.setText(v.name);

    // The sections, one under the other.
    let y = 32;
    for (const s of this.infoSections) {
      s.title.setY(y);
      // Plain lines first, then the good (+) ones in green, then the bad (-)
      // ones in red. Lines are sorted best first, so the order stays the same.
      const lines = this[s.section.lines](v);
      const good = lines.filter((l) => l.startsWith('+'));
      const bad = lines.filter((l) => l.startsWith('-'));
      const plain = lines.filter((l) => !l.startsWith('+') && !l.startsWith('-'));
      y += 15;
      for (const [text, part] of [[s.body, plain], [s.good, good], [s.bad, bad]]) {
        text.setY(y).setText(part.join('\n')).setVisible(part.length > 0);
        if (part.length > 0) y += text.height;
      }
      y += 8;
    }

    // Size and place: on the right, just below the villager list. If the
    // list is too long for it to fit there, next to the list instead.
    const height = y;
    let x = VIEW_WIDTH - this.infoArea.width - 8;
    let top = this.panel.y + this.panel.height + 8;
    if (top + height > VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 8) {
      x = this.panel.x - this.infoArea.width - 8;
      top = 40;   // under the speed buttons
    }
    this.infoWindow.setPosition(x, top);
    this.infoBackground.setSize(this.infoArea.width, height);
    this.infoBackground.input.hitArea.setSize(this.infoArea.width, height);
    Object.assign(this.infoArea, { x: x, y: top, height: height });
  },

  // ----- THE SECTIONS (see VILLAGER_INFO) -----
  // Each returns a list of text lines about the villager.

  // Who they are: woman or man, age and birth date (see family.js).
  infoAbout(v) {
    const age = this.colony.ageOf(v);
    const born = SEASONS[v.born.season] + ' ' + formatYear(v.born.year);
    const lines = [SEX_NAMES[v.sex] + ', ' + age + ' year' + (age === 1 ? '' : 's') + ' old (born ' + born + ')'];
    if (age >= AGE.oldAt) lines.push('Old: may die of old age');
    if (this.colony.isChild(v)) lines.push('Child: doesn\'t work or fight (grows up at ' + AGE.adult + ')');
    const partner = this.colony.partnerOf(v);
    if (partner) lines.push('Partner: ' + partner.name);
    else if (age >= FAMILY.coupleMinAge) lines.push('Single');
    if (v.pregnant) {
      const days = v.pregnant.daysLeft;
      lines.push('Expecting a child (in ' + days + ' day' + (days === 1 ? '' : 's') + ')');
    }
    if (v.parentNames.length > 0) lines.push('Parents: ' + v.parentNames.join(', '));
    const children = this.colony.villagers.filter((c) => c.parentIds.includes(v.id)).map((c) => c.name);
    if (children.length > 0) lines.push('Children: ' + children.join(', '));
    return lines;
  },

  // What they're doing right now.
  infoStatus(v) {
    const lines = [v.task];
    if (v.drafted) lines.push('Drafted (fights, does not work)');
    if (v.held) lines.push('Stopped');
    if (v.queue.length > 0) lines.push(v.queue.length + ' more order' + (v.queue.length === 1 ? '' : 's') + ' queued');
    return lines;
  },

  // Food.
  infoNeeds(v) {
    let note = '';
    if (this.colony.isStarving(v)) note = ' (starving!)';
    else if (v.food < HUNGRY_AT) note = ' (hungry)';
    let restNote = '';
    if (v.sleeping === 'bed') restNote = ' (asleep in bed)';
    else if (v.sleeping) restNote = ' (asleep on the ground)';
    else if (this.colony.isExhausted(v)) restNote = ' (exhausted!)';
    else if (v.rest < SLEEP.tiredAt) restNote = ' (tired)';
    let warmNote = '';
    if (v.warmth <= 0) warmNote = ' (freezing!)';
    else if (this.colony.isCold(v)) warmNote = ' (cold)';
    const here = this.colony.temperatureAt(v.tileX, v.tileY);
    const where = this.colony.roomOf(v.tileX, v.tileY) ? 'in a room' : 'outdoors';
    return ['Food: ' + Math.floor(v.food) + '%' + note, 'Rest: ' + Math.floor(v.rest) + '%' + restNote,
      'Warmth: ' + Math.floor(v.warmth) + '%' + warmNote + ' (' + here + ' °C ' + where + ')'];
  },

  // Health and wounds.
  infoHealth(v) {
    const lines = ['Health: ' + Math.floor(v.health) + '%'];
    if (v.bleeding) lines.push('Bleeding: needs tending');
    else if (v.bandaged) lines.push('Bandaged: healing faster');
    if (v.sickness) {
      const days = Math.ceil(v.sickness.timeLeft / DAY_LENGTH);
      lines.push('Sick: ' + DISEASES[v.sickness.disease].name + ' (about ' + days + ' day' + (days === 1 ? '' : 's') + ' left)');
    }
    if (v.immune.length > 0) {
      lines.push('Immune to: ' + v.immune.map((d) => DISEASES[d].name.toLowerCase()).join(', '));
    }
    return lines;
  },

  // What they're carrying (see ITEMS).
  infoCarrying(v) {
    const lines = ITEM_ORDER
      .filter((item) => this.colony.carriedOf(v, item) > 0)
      .map((item) => ITEMS[item].name + ': ' + this.colony.carriedOf(v, item));
    // The weapon they hold (see findArmWork in combat.js).
    const weapon = this.colony.weaponOf(v);
    lines.push('Weapon: ' + weapon.name + ' (' + weapon.damage[0] + '-' + weapon.damage[1] + ' damage' +
      (weapon.range > 1 ? ', reach ' + weapon.range : '') + ')');
    return lines;
  },

  // Mood and everything behind it (see mood.js), best first.
  infoMood(v) {
    const level = this.colony.moodLevel(v);
    const effect = { happy: ' (happy: works faster)', content: ' (content)', unhappy: ' (unhappy: works slower)' };
    const lines = ['Mood: ' + Math.round(v.mood) + '%' + effect[level]];
    const causes = this.colony.moodCauses(v).sort((a, b) => b.value - a.value);
    for (const c of causes) {
      lines.push((c.value > 0 ? '+' : '') + c.value + '  ' + c.text);
    }
    return lines;
  },

  // The techs they know (see research.js). "only them" when nobody else
  // does: the village loses it if they die.
  infoKnowledge(v) {
    const lines = Object.keys(TECHS).filter((key) => v.knows.includes(key)).map((key) =>
      TECHS[key].name + (this.colony.knowersOf(key).length === 1 ? '  (only them)' : ''));
    if (lines.length === 0) {
      lines.push('Nothing yet');
    }
    // What they're being taught (see TEACH): "Learning Masonry 3 / 8".
    for (const key of Object.keys(v.learning)) {
      if (TECHS[key]) {
        lines.push('Learning ' + TECHS[key].name + ' ' + v.learning[key] + ' / ' + this.colony.learnPointsNeeded(key));
      }
    }
    return lines;
  },

  // Their bed and home (see rooms.js).
  infoHome(v) {
    if (!v.bed) {
      return ['No bed of their own', 'Build a bed (B), or right-click one'];
    }
    const room = this.colony.homeOf(v);
    if (!room) {
      return ['Own bed, outdoors (no room around it)'];
    }
    const lines = ['Own bed, in a room of ' + room.size + ' tiles'];
    const others = this.colony.roomOwners(room).filter((o) => o !== v).map((o) => o.name);
    if (others.length > 0) {
      lines.push('Shares it with ' + others.join(', '));
    }
    return lines;
  },
});
