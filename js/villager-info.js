// villager-info.js - part of Historia (see DESIGN.md for how the files fit together).
//  The villager info window: select a villager and press I to see everything
//  about them. What it shows comes from the VILLAGER_INFO table (settings.js):
//  one section per entry, each filled in by a method below, in tabs
//  (VILLAGER_INFO_TABS). A new system adds a section there (and its method
//  here). Methods of the UI scene.

// The width of one column of the window (as wide as the villager list above
// it). When a tab's sections are too tall for the screen, they flow into a
// second column beside the first.
const INFO_COLUMN_WIDTH = VILLAGER_LIST_WIDTH;

Object.assign(UIScene.prototype, {

  // Make the window (hidden until opened). It sits on the right, just below
  // the villager list.
  makeInfoWindow() {
    const width = INFO_COLUMN_WIDTH;
    this.infoVillager = null;   // whose details are showing (null = closed)
    // A window (ui-kit.js) with a close X; clicks on it don't reach the map.
    this.infoFrame = uiWindow(this, {
      width: width, height: 100, alpha: THEME.panelAlpha, edge: THEME.color.edge, edgeWidth: 1,
      depth: THEME.depth.info, onClose: () => this.closeInfo(),
    });
    this.infoWindow = this.infoFrame.container.setVisible(false);
    // The villager's colour dot and name at the top.
    this.infoDot = this.add.circle(16, 16, 7, 0xffffff).setStrokeStyle(1, 0x313638);
    this.infoName = uiText(this, 30, 7, '', 'heading', { plain: true });
    this.infoWindow.add([this.infoDot, this.infoName]);

    // The tabs under the name (the one showing stays picked when the window
    // closes and opens again).
    this.infoTab = VILLAGER_INFO_TABS[0].key;
    this.infoTabs = uiTabs(this, this.infoWindow, 10, 30, VILLAGER_INFO_TABS.map((t) => t.label),
      (i) => this.showInfoTab(VILLAGER_INFO_TABS[i].key),
      { size: 'tab', width: width - 20 });
    this.infoTabs.select(0);
    this.infoTop = 30 + this.infoTabs.height + 8;   // where the sections start

    // One title and one block of text for each section in VILLAGER_INFO.
    // (The colours of the good and bad lines are set when the window fills,
    // so the colourblind palette shows at once.)
    const wrap = { wordWrap: { width: width - 20 } };
    const tabKeys = VILLAGER_INFO_TABS.map((t) => t.key);
    this.infoSections = VILLAGER_INFO.map((section) => {
      const title = uiText(this, 10, 0, section.title, 'small', { color: THEME.color.title, fontStyle: 'bold' });
      const body = uiText(this, 10, 0, '', 'small', wrap);
      // Lines that start with + or - go in these, in green and red.
      const good = uiText(this, 10, 0, '', 'small', wrap);
      const bad = uiText(this, 10, 0, '', 'small', wrap);
      this.infoWindow.add([title, body, good, bad]);
      // A button beside the title (see "button" in VILLAGER_INFO): it calls
      // the UI method with the villager showing.
      let button = null;
      if (section.button) {
        button = uiButton(this, width - 10, 0, section.button.label, () => {
          if (this.infoVillager) this[section.button.open](this.infoVillager);
        }, { size: 'small', origin: [1, 0] });
        this.infoWindow.add(button);
      }
      const tab = tabKeys.includes(section.tab) ? section.tab : tabKeys[0];
      return { section, tab, title, body, good, bad, button };
    });
    this.infoPalette = null;   // the palette the good and bad colours are in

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

  // Show one tab (by its key or label; screenshots: "info:knows").
  showInfoTab(name) {
    const i = VILLAGER_INFO_TABS.findIndex((t) => t.key === name || t.label.toLowerCase() === String(name).toLowerCase());
    if (i < 0) {
      return;
    }
    this.infoTab = VILLAGER_INFO_TABS[i].key;
    this.infoTabs.select(i);
    this.updateInfoWindow();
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
    if (this.infoPalette !== options.palette) {
      this.infoPalette = options.palette;
      for (const s of this.infoSections) {
        s.good.setColor(COLORS.good);
        s.bad.setColor(COLORS.bad);
      }
    }

    // The open tab's sections, one under the other (the others hide). One
    // that would run past the bottom of the screen starts a second column
    // (only one more).
    const list = this.villagerListArea;
    const room = VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 8 - (TOP_BAR_HEIGHT + 8);
    const top = this.infoTop;   // under the name and the tabs
    let column = 0;
    let y = top;
    let tallest = top;
    for (const s of this.infoSections) {
      if (s.tab !== this.infoTab) {
        [s.title, s.body, s.good, s.bad, s.button].forEach((t) => t && t.setVisible(false));
        continue;
      }
      s.title.setVisible(true);
      if (s.button) s.button.setVisible(true);
      // Plain lines first, then the good (+) ones in green, then the bad (-)
      // ones in red. Lines are sorted best first, so the order stays the same.
      const lines = this[s.section.lines](v);
      const good = lines.filter((l) => l.startsWith('+'));
      const bad = lines.filter((l) => l.startsWith('-'));
      const plain = lines.filter((l) => !l.startsWith('+') && !l.startsWith('-'));
      const parts = [[s.body, plain], [s.good, good], [s.bad, bad]];
      let height = 15 + 8;
      for (const [text, part] of parts) {
        text.setText(part.join('\n')).setVisible(part.length > 0);
        if (part.length > 0) height += text.height;
      }
      if (column === 0 && y > top && y + height > room) {
        column = 1;
        y = top;
      }
      const x = 10 + column * INFO_COLUMN_WIDTH;
      s.title.setPosition(x, y);
      if (s.button) s.button.setPosition(x + INFO_COLUMN_WIDTH - 20, y - 2);
      let lineY = y + 15;
      for (const [text, part] of parts) {
        text.setPosition(x, lineY);
        if (part.length > 0) lineY += text.height;
      }
      y += height;
      tallest = Math.max(tallest, y);
    }

    // Size and place: on the right, just below the villager list. If the
    // list is too long for it to fit there, next to the list instead. Always
    // inside the screen.
    const width = INFO_COLUMN_WIDTH * (column + 1);
    const height = tallest;
    let x = VIEW_WIDTH - width - 8;
    let windowTop = list.y + list.height + 8;
    if (windowTop + height > VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 8) {
      x = list.x - width - 8;
      windowTop = TOP_BAR_HEIGHT + 8;   // under the top bar
    }
    x = Math.max(8, x);
    windowTop = Math.max(TOP_BAR_HEIGHT + 8, Math.min(windowTop, VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 8 - height));
    this.infoWindow.setPosition(x, windowTop);
    if (this.infoFrame.width !== width || this.infoFrame.height !== height) {
      this.infoFrame.resize(width, height);
    }
    Object.assign(this.infoArea, { x: x, y: windowTop, width: width, height: height });
  },

  // ----- THE SECTIONS (see VILLAGER_INFO) -----
  // Each returns a list of text lines about the villager.

  // Who they are: woman or man, age and birth date (see family.js).
  infoAbout(v) {
    const age = this.colony.ageOf(v);
    const born = SEASONS[v.born.season] + ' ' + formatYear(v.born.year);
    const lines = [SEX_NAMES[v.sex] + ', ' + age + ' year' + (age === 1 ? '' : 's') + ' old (born ' + born + ')'];
    if (this.colony.isLeader(v)) lines.push('Leader of the village (' + this.colony.leaderTitle() + ')');   // (see leader.js)
    if (age >= AGE.oldAt) lines.push('Old: may die of old age');
    if (this.colony.isGuest(v)) lines.push('Guest: doesn\'t work, fight or take orders');
    if (this.colony.isPrisoner(v)) lines.push('Prisoner: click them on the map to ask them to join, or let them go.');
    if (this.colony.isChild(v)) lines.push(this.colony.doesChores(v) ? 'Child: helps with chores, doesn\'t fight (grows up at ' + AGE.adult + ')'
      : 'Child: doesn\'t work or fight (grows up at ' + AGE.adult + ')');
    const partner = this.colony.partnerOf(v);
    const partnerAway = v.partnerId != null ? this.colony.awayEntryOf(v.partnerId) : null;   // (see away.js)
    if (partner) lines.push('Partner: ' + partner.name);
    else if (partnerAway) lines.push('Partner: ' + partnerAway.villager.name + ' (' + AWAY.kinds[partnerAway.kind].name.toLowerCase() + ')');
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
    const lines = [this.colony.statusText(v)];
    if (v.drafted) lines.push('Drafted (fights, does not work)');
    if (v.held) lines.push('Stopped');
    if (v.queue.length > 0) lines.push(v.queue.length + ' more order' + (v.queue.length === 1 ? '' : 's') + ' queued');
    return lines;
  },

  // Their main job, side jobs and calling (see work.js).
  infoWork(v) {
    const colony = this.colony;
    const calling = TRADES[v.calling].name;
    if (colony.isOutsider(v)) return [colony.isGuest(v) ? 'A guest: doesn\'t work' : 'A prisoner: doesn\'t work'];
    if (colony.isChild(v)) return ['Calling: ' + calling + ' (when grown up)',
      'Chores' + (colony.doesChores(v) ? '' : ' (from ' + CHORES.fromAge + ')') + ': picks marked berries, brings wood to the fires'];
    const helps = colony.activeHelps(v);
    const lines = ['Main job: ' + TRADES[v.trade].name + ' (' + TRADES[v.trade].about.replace(/\.$/, '').toLowerCase() + ')',
      'Helps as: ' + (helps.length > 0 ? helps.map((key) => TRADES[key].name).join(', ') : 'nothing else'),
      'Calling: ' + calling];
    const percent = (f) => Math.round((1 - f) * 100) + '%';
    const main = colony.policyFactor('mainJob');
    if (main < 1) lines.push('+' + percent(main) + ' faster at the main job (' + POLICIES[colony.policyIn('trades')].name + ')');
    if (colony.hasJob(v, v.calling)) lines.push('+' + percent(CALLING.work) + ' faster at their calling');
    else lines.push('-Kept from their calling');
    return lines;
  },

  // Their traits (see TRAITS).
  infoTraits(v) {
    return v.traits.map((t) => TRAITS[t].name + ': ' + TRAITS[t].text.toLowerCase());
  },

  // Food.
  infoNeeds(v) {
    let note = '';
    if (this.colony.isStarving(v)) note = ' (starving!)';
    else if (v.food < HUNGRY_AT) note = ' (hungry)';
    let restNote = '';
    if (v.sleeping === 'bed') restNote = ' (asleep in bed)';
    else if (v.sleeping === 'sickbed') restNote = ' (lying in a sickbed)';
    else if (v.sleeping) restNote = ' (asleep on the ground)';
    else if (this.colony.isExhausted(v)) restNote = ' (exhausted!)';
    else if (v.rest < SLEEP.tiredAt) restNote = ' (tired)';
    let warmNote = '';
    if (v.warmth <= 0) warmNote = ' (freezing!)';
    else if (this.colony.isCold(v)) warmNote = ' (cold)';
    const here = this.colony.temperatureAt(v.tileX, v.tileY);
    const where = this.colony.roomOf(v.tileX, v.tileY) ? 'in a room'
      : this.colony.campfireHeat(v.tileX, v.tileY) > 0 ? 'by a campfire' : 'outdoors';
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
      if (v.herbsLeft > 0) lines.push('A herbal remedy is helping');
      if (v.sleeping === 'bed') lines.push('Resting in bed: loses health ' + Math.round((1 - BED_REST.damage) * 100) + '% slower');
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
    const effect = { happy: ' (happy)', content: ' (content)', unhappy: ' (unhappy)' };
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
