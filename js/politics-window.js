// politics-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Politics panel (P, or Politics on the bottom bar), in tabs
//  (POLITICS_TABS): Overview (the village's stability, what it does, and every
//  cause behind it, best first; then the political power and what changes it
//  each day), Policies (POLICIES, by group: adopt one) and Spirits (SPIRITS: the village's lasting traits). Stability and power are the colony's (see politics.js).
//  Methods of the UI scene.

// Where things go in the panel, in pixels. The panel fits left of the
// villager list; it is as tall as the tab showing needs, up to
// panelArea().tall, and a taller tab scrolls with the mouse wheel.
const POLITICS_PANEL = { width: 520, tabsY: 28, rowHeight: 17, valueX: 44, textX: 54, refreshMs: 500,
  policyColumns: 4,   // Policies tab: buttons side by side
  ideology: { barX: 160, percent: 40, button: 88, row: 30 } };   // Ideology tab: where the bar starts, the widths of the support and the button, a row's height

// The panel's tabs, left to right: make (the method that makes its blocks,
// see layoutBlocks in ui-kit.js) and fill (the one that fills them in).
const POLITICS_TABS = [
  { key: 'overview', label: 'Overview', make: 'makePoliticsOverview', fill: 'fillPoliticsOverview' },
  { key: 'policies', label: 'Policies', make: 'makePoliticsPolicies', fill: 'fillPoliticsPolicies' },
  { key: 'spirits', label: 'Spirits', make: 'makePoliticsSpirits', fill: 'fillPoliticsSpirits' },
  { key: 'leader', label: 'Leader', make: 'makePoliticsLeader', fill: 'fillPoliticsLeader' },
  { key: 'ideology', label: 'Ideology', make: 'makePoliticsIdeology', fill: 'fillPoliticsIdeology' },
];

Object.assign(UIScene.prototype, {

  // Make the panel: the tabs, each tab's blocks, a line for scrolling, and
  // in the top right the stability and power (for every tab).
  makePoliticsPanel(barY) {
    const L = POLITICS_PANEL;
    const width = Math.min(L.width, panelArea().left);
    const panel = this.makePanelFrame(barY, width, 100, 'POLITICS');
    this.politicsPanel = panel;
    panel.nextRefresh = 0;
    panel.textWidth = width - 20;
    panel.header = uiText(this, this.panelRight(panel), 6, '', 'body').setOrigin(1, 0);
    panel.container.add(panel.header);

    panel.tab = POLITICS_TABS[0].key;   // the tab showing
    panel.scroll = {};                  // per tab: how many blocks are scrolled past
    panel.tabs = uiTabs(this, panel.container, 10, L.tabsY, POLITICS_TABS.map((t) => t.label),
      (i) => this.showPoliticsTab(POLITICS_TABS[i].key), { width: width - 20 });   // (more lines when they don't fit)
    panel.top = L.tabsY + panel.tabs.height + 10;   // where the blocks start
    panel.blocks = {};
    for (const t of POLITICS_TABS) {
      panel.blocks[t.key] = this[t.make](panel);
    }
    panel.scrollText = uiText(this, width / 2, 0, '', 'small', { color: THEME.color.dim }).setOrigin(0.5, 0);
    panel.container.add(panel.scrollText);

    // Open a tab by its key or label (screenshots: "politics:policies").
    panel.showTab = (name) => {
      const tab = POLITICS_TABS.find((t) => t.key === name || t.label.toLowerCase() === String(name).toLowerCase());
      if (tab) {
        this.showPoliticsTab(tab.key);
      }
    };
    // The mouse wheel scrolls a tab too long for the screen.
    this.addWheelTarget((x, y) => this.openPanel === 'politics' && rectContains(panel.area, x, y), (dx, dy) => {
      panel.scroll[panel.tab] = (panel.scroll[panel.tab] || 0) + dy;
      this.layoutPoliticsPanel();
    }, 10);
    this.listen('stability', () => this.refreshPoliticsPanel(true));
    panel.tabs.select(0);
    return panel;
  },

  // Show one tab (a key of POLITICS_TABS).
  showPoliticsTab(key) {
    const panel = this.politicsPanel;
    panel.tab = key;
    panel.tabs.select(POLITICS_TABS.findIndex((t) => t.key === key));
    this.layoutPoliticsPanel();
    this.refreshPoliticsPanel(true);
  },

  // Fill the panel (only while it's open). Called every frame from update;
  // it only works it out again every POLITICS_PANEL.refreshMs, or at once
  // with now = true.
  refreshPoliticsPanel(now) {
    const panel = this.politicsPanel;
    const colony = this.colony;
    if (!panel || this.openPanel !== 'politics' || colony.stability === undefined) {
      return;
    }
    if (!now && this.time.now < panel.nextRefresh) {
      return;
    }
    panel.nextRefresh = this.time.now + POLITICS_PANEL.refreshMs;
    const perDay = Math.round(colony.powerPerDay() * 100) / 100;
    panel.header.setText('Stability ' + Math.round(colony.stability) + '  ·  Power ' + Math.floor(colony.power) +
      ' (' + (perDay >= 0 ? '+' : '') + perDay + ' a day)');
    this[POLITICS_TABS.find((t) => t.key === panel.tab).fill](panel);
    this.layoutPoliticsPanel();
  },

  // Show the open tab's blocks (the other tabs' hide), scrolled, and fit
  // the panel around them: as tall as they need, up to panelArea().tall.
  // Past that they scroll, with a line at the bottom that says so.
  layoutPoliticsPanel() {
    const panel = this.politicsPanel;
    for (const t of POLITICS_TABS) {
      if (t.key !== panel.tab) {
        panel.blocks[t.key].forEach((b) => b.parts.forEach((p) => p.setVisible(false)));
      }
    }
    const blocks = panel.blocks[panel.tab];
    const most = panelArea().tall;
    const pad = 10;
    let result = layoutBlocks(blocks, panel.scroll[panel.tab] || 0, panel.top, most - panel.top - pad);
    const scrolls = result.shown < result.count;
    if (scrolls) {
      // (Again, leaving room for the line under them.)
      result = layoutBlocks(blocks, panel.scroll[panel.tab] || 0, panel.top, most - panel.top - pad - 20);
    }
    panel.scroll[panel.tab] = result.first;
    const height = scrolls ? most : panel.top + result.height + pad;
    panel.scrollText.setVisible(scrolls).setY(height - 22).setText(scrollLabel(result.first, result.shown, result.count));
    if (panel.area.height !== height) {
      this.setPanelHeight(panel, height);
    }
  },

  // ----- OVERVIEW -----
  // Two lines about the stability, then one row per cause: the average mood
  // and the stability causes, a gap, the power heading and the power causes.
  // More rows are made when there are more lines (see addPoliticsRow).
  makePoliticsOverview(panel) {
    panel.heading = uiText(this, 10, 0, '', 'big', { fontStyle: 'bold' });
    panel.effect = uiText(this, 10, 0, '', 'small', { wordWrap: { width: panel.textWidth } });
    panel.note = uiText(this, 10, 0, '', 'tiny', { wordWrap: { width: panel.textWidth } });
    panel.container.add([panel.heading, panel.effect, panel.note]);
    panel.rows = [];
    const blocks = [
      { parts: [panel.heading, panel.effect], place: (y) => {
        panel.heading.setY(y);
        panel.effect.setY(y + 20);
        return 20 + panel.effect.height + 8;
      } },
      { parts: [panel.note], place: (y) => {
        panel.note.setY(y + 8);
        return 8 + panel.note.height;
      } },
    ];
    panel.blocks.overview = blocks;   // (so addPoliticsRow finds it now)
    const rowCount = Object.keys(STABILITY_CAUSES).length + Object.keys(POWER_CAUSES).length + 4;
    for (let i = 0; i < rowCount; i++) {
      this.addPoliticsRow(panel);
    }
    return blocks;
  },

  // One more row in the Overview tab (a value and a text), above the note.
  addPoliticsRow(panel) {
    const L = POLITICS_PANEL;
    const value = uiText(this, L.valueX, 0, '', 'small', { color: THEME.color.text, fontStyle: 'bold' }).setOrigin(1, 0);
    const text = uiText(this, L.textX, 0, '', 'small');
    const row = { value: value, text: text, blank: false, parts: [value, text], place: (y) => {
      value.setY(y);
      text.setY(y);
      return row.blank ? 8 : L.rowHeight;
    } };
    panel.container.add(row.parts);
    panel.rows.push(row);
    const blocks = panel.blocks.overview;
    blocks.splice(blocks.length - 1, 0, row);
    return row;
  },

  fillPoliticsOverview(panel) {
    const L = POLITICS_PANEL;
    const colony = this.colony;
    const level = colony.stabilityLevel();
    const target = colony.stabilityTarget();
    const value = Math.round(colony.stability);
    const heading = target > value ? ', rising to ' + target : target < value ? ', falling to ' + target : '';
    const colors = { stable: COLORS.good, uneasy: THEME.color.text, unrest: COLORS.danger };
    panel.heading.setText('Stability: ' + value + ' (' + STABILITY.names[level] + ')' + heading).setColor(colors[level]);
    const percent = (factor) => Math.round(Math.abs(1 - factor) * 100) + '%';
    const effects = {
      stable: 'Stable: everyone works ' + percent(STABILITY.work.stable) + ' faster.',
      uneasy: 'Uneasy: work goes at its usual speed.',
      unrest: 'Unrest: work ' + percent(STABILITY.work.unrest) + ' slower.' +
        (value < LEAVING.below ? ' The unhappiest may leave!' : ''),
    };
    const ideology = colony.ideologyNow();
    panel.effect.setText(effects[level] + (ideology ? '\nIdeology: ' + ideology.name + ' (see the Ideology tab).' : ''));

    // The average mood first, then the causes, best first.
    const causes = colony.stabilityCauses().sort((a, b) => b.value - a.value);
    const lines = [{ value: Math.round(colony.averageMood()), text: 'Average mood of the villagers (see I)', mood: true }, ...causes];
    // Then political power: a heading, and what changes it each day.
    const perDay = Math.round(colony.powerPerDay() * 100) / 100;
    lines.push({ blank: true }, { heading: 'Political power: ' + Math.floor(colony.power) + ' (' +
      (perDay >= 0 ? '+' : '') + perDay + ' a day, at most ' + POWER.max + ')' }, ...colony.powerCauses());
    while (panel.rows.length < lines.length) {
      this.addPoliticsRow(panel);
    }
    panel.rows.forEach((row, i) => {
      const line = lines[i];
      row.hidden = !line;
      row.blank = !!(line && line.blank);
      if (!line || line.blank) {
        row.value.setText('');
        row.text.setText('');
      } else if (line.heading) {
        row.value.setText('');
        row.text.setX(10).setText(line.heading).setColor(THEME.color.text).setFontStyle('bold');
      } else {
        row.value.setText(line.mood ? String(line.value) : (line.value > 0 ? '+' : '') + line.value)
          .setColor(line.mood ? THEME.color.text : line.value > 0 ? COLORS.good : COLORS.danger);
        fitText(row.text.setX(L.textX).setColor(THEME.color.soft).setFontStyle('normal'), line.text,
          panel.area.width - L.textX - 10);
      }
    });
    panel.note.setText('Each day stability moves up to ' + STABILITY.perDay + ' toward where it\'s heading. ' +
      'Political power pays for policies (see the Policies tab).');
  },

  // ----- POLICIES -----
  // A line on how it works, then one block per group (POLICY_GROUPS): its
  // name and a row of buttons, one per policy, with only the policy's name
  // and price. What a policy does is in its tooltip (policyTip), and what a
  // group is about in its heading's. One policy of each group is in force (picked).
  makePoliticsPolicies(panel) {
    const L = POLITICS_PANEL;
    const buttonWidth = Math.floor((panel.textWidth - THEME.gap * (L.policyColumns - 1)) / L.policyColumns);
    const hint = uiText(this, 10, 0, 'One policy of each group is in force. Hover over a policy to see what it does.', 'tiny',
      { wordWrap: { width: panel.textWidth } });
    panel.container.add(hint);
    const blocks = [{ parts: [hint], place: (y) => {
      hint.setY(y);
      return hint.height + 6;
    } }];
    for (const [group, info] of Object.entries(POLICY_GROUPS)) {
      const title = uiText(this, 10, 0, info.name, 'panelTitle');
      this.addTooltip(title, () => info.text);
      const buttons = {};   // policy key -> its button
      for (const key of Object.keys(POLICIES).filter((k) => POLICIES[k].group === group)) {
        buttons[key] = uiButton(this, 10, 0, '', () => {
          const colony = this.colony;
          if (!colony.hasPolicy(key) && !colony.enactPolicy(key)) {
            this.showNote(colony.whyNotPolicy(key) || 'Not possible now');
          }
        }, { textSize: 'small', pad: { x: 4, y: 3 }, bold: false, width: buttonWidth });
        this.addTooltip(buttons[key], () => this.policyTip(key));
      }
      const row = Object.values(buttons);
      panel.container.add([title, ...row]);
      blocks.push({ buttons: buttons, parts: [title, ...row], place: (y) => {
        title.setY(y);
        return 20 + layoutFlow(row, { x: 10, y: y + 20, width: panel.textWidth }) + 8;
      } });
    }
    return blocks;
  },

  // Each button: the policy's name, and under it "In force", its price, or
  // that it's only for a crisis. Greyed when it can't be adopted now.
  fillPoliticsPolicies(panel) {
    const colony = this.colony;
    for (const block of panel.blocks.policies.filter((b) => b.buttons)) {
      for (const [key, button] of Object.entries(block.buttons)) {
        const on = colony.hasPolicy(key);
        const cost = colony.policyCost(key);
        const price = on ? 'In force' : !colony.policyCrisisOn(key) ? 'Crisis only' : cost > 0 ? cost + ' power' : 'Free';
        button.setText(POLICIES[key].name + '\n' + price);
        paintButton(button, on ? 'picked' : colony.canEnactPolicy(key) ? 'normal' : 'locked');
      }
    }
  },

  // A policy's tooltip: what it does, what it costs, when a crisis policy
  // can be adopted, and what a click does (or why it can't be adopted now).
  policyTip(key) {
    const colony = this.colony;
    const policy = POLICIES[key];
    const on = colony.hasPolicy(key);
    const lines = [policy.name + (on ? ' (in force)' : ''), policy.text, this.policyCostsText(key, on)];
    if (policy.when) lines.push('Crisis policy: ' + policy.whenText);
    if (!on && colony.policyCrisisOn(key)) {
      lines.push(colony.whyNotPolicy(key) || 'Click: adopt it instead of ' + POLICIES[colony.policyIn(policy.group)].name);
    }
    return lines.join('\n');
  },

  // A policy's costs, for its tooltip (on: in force, so no cost to adopt).
  // (The group's default, the ideology's or the table's, is free.)
  policyCostsText(key, on) {
    const policy = POLICIES[key];
    const cost = this.colony.policyCost(key);
    const upkeep = this.colony.policyUpkeep(key);
    const parts = [];
    if (!on && cost > 0) parts.push('Costs ' + cost + ' power');
    if (upkeep) parts.push((parts.length ? 'then ' : '') + upkeep + ' power a day');
    if (policy.stability) parts.push('stability ' + (policy.stability > 0 ? '+' : '') + policy.stability);
    if (parts.length === 0) return this.colony.isGroupDefault(key) ? 'The usual way: free.' : 'Free.';
    const text = parts.join(', ');
    return text.charAt(0).toUpperCase() + text.slice(1) + '.';
  },

  // ----- SPIRITS -----
  // One block per spirit in SPIRITS (hidden unless the village has it): a
  // round badge (green if it adds to stability, red if it takes away), its
  // name and years left, what it is, and what it does. A line when there are none.
  makePoliticsSpirits(panel) {
    const textX = 48;
    const wrap = { wordWrap: { width: panel.textWidth - textX + 10 } };
    const none = uiText(this, 10, 0, 'The village has no spirits yet. History leaves them: plagues, great winters, ' +
      'choices and a year of services at a place of worship.', 'small', { wordWrap: { width: panel.textWidth }, color: THEME.color.dim });
    panel.container.add(none);
    panel.spiritsNone = { parts: [none], place: (y) => {
      none.setY(y);
      return none.height + 8;
    } };
    const blocks = Object.entries(SPIRITS).map(([key, spirit]) => {
      const color = colorNumber((spirit.stability || 0) >= 0 ? COLORS.good : COLORS.danger);
      const badge = this.add.circle(26, 0, 15, colorNumber(THEME.paint.normal.bg)).setStrokeStyle(2, color);
      const icon = uiText(this, 26, 0, spirit.icon, 'body', { fontStyle: 'bold' }).setOrigin(0.5);
      const name = uiText(this, textX, 0, spirit.name, 'body', { fontStyle: 'bold' });
      const text = uiText(this, textX, 0, spirit.text, 'small', wrap);
      const does = uiText(this, textX, 0, this.politicsDoesText(spirit), 'small', { ...wrap, color: THEME.color.dim });
      panel.container.add([badge, icon, name, text, does]);
      return { key: key, name: name, hidden: true, parts: [badge, icon, name, text, does], place: (y) => {
        badge.setY(y + 16);
        icon.setY(y + 16);
        name.setY(y);
        text.setY(y + 20);
        does.setY(text.y + text.height + 2);
        return Math.max(36, 20 + text.height + 2 + does.height) + 12;
      } };
    });
    return [panel.spiritsNone, ...blocks];
  },

  // What a spirit or leader trait does, for the panel: "Stability +5. Work
  // 5% slower." (Its stability, power each day, and factors.)
  politicsDoesText(spirit) {
    const percent = (f) => Math.round(Math.abs(1 - f) * 100) + '%';
    const jobs = (name) => (f) => name + ' ' + percent(f) + (f > 1 ? ' slower' : ' faster');
    const words = {
      work: jobs('Work'),
      build: jobs('Building'), farm: jobs('Farming'), gather: jobs('Gathering'),
      research: jobs('Research'), craft: jobs('Crafting'), teach: jobs('Teaching'),   // (see JOB_GROUPS)
      changeJob: (f) => 'A new main job costs ' + percent(f) + (f > 1 ? ' more' : ' less'),   // (see jobRules in work.js)
      meal: (f) => 'Meals use ' + percent(f) + (f > 1 ? ' more' : ' less') + ' food',
      tiring: (f) => 'Villagers tire ' + percent(f) + (f > 1 ? ' faster' : ' slower'),
      catchChance: (f) => 'Sickness spreads ' + percent(f) + (f > 1 ? ' more' : ' less') + ' easily',
      newcomers: (f) => f === 0 ? 'No newcomers' : 'Newcomers ' + percent(f) + (f > 1 ? ' more' : ' less') + ' likely',
      services: (f) => 'Services cheer people ' + percent(f) + (f > 1 ? ' more' : ' less'),
      piety: (f) => 'Services make the village Pious ' + percent(f) + (f > 1 ? ' faster' : ' slower'),
      trade: (f) => f === 0 ? 'No merchants' : 'Merchants come ' + percent(f) + (f > 1 ? ' more' : ' less') + ' often',
      spoil: (f) => 'Food spoils ' + percent(f) + (f > 1 ? ' faster' : ' slower'),
      cold: (f) => 'Villagers lose warmth ' + percent(f) + (f > 1 ? ' faster' : ' slower') + ' outdoors',
    };
    const parts = [];
    if (spirit.stability) {
      parts.push('Stability ' + (spirit.stability > 0 ? '+' : '') + spirit.stability);
    }
    if (spirit.power) {
      parts.push('Political power ' + (spirit.power > 0 ? '+' : '') + spirit.power + ' a day');
    }
    for (const [kind, f] of Object.entries(spirit.factors || {})) {
      parts.push(words[kind] ? words[kind](f) : kind + ' x' + f);
    }
    return parts.join('. ') + (parts.length ? '.' : '');
  },

  // Show the spirits the village has, with the years left.
  fillPoliticsSpirits(panel) {
    const colony = this.colony;
    let any = false;
    for (const block of panel.blocks.spirits) {
      if (!block.key) continue;
      const s = colony.spirits.find((x) => x.key === block.key);
      block.hidden = !s;
      if (s) {
        any = true;
        const years = colony.spiritYearsLeft(s);
        block.name.setText(SPIRITS[block.key].name + (years === null ? ' (for good)'
          : ' (' + years + (years === 1 ? ' more year)' : ' more years)')));
      }
    }
    panel.spiritsNone.hidden = any;
  },

  // ----- LEADER -----
  // One block: the leader's title and name, age and years in charge, their
  // leader traits and what they do; then the way of succession.
  makePoliticsLeader(panel) {
    const wrap = { wordWrap: { width: panel.textWidth } };
    const name = uiText(this, 10, 0, '', 'big', { fontStyle: 'bold' });
    const about = uiText(this, 10, 0, '', 'small', { ...wrap, color: THEME.color.soft });
    const traits = uiText(this, 10, 0, '', 'small', { ...wrap, lineSpacing: 4 });
    const way = uiText(this, 10, 0, '', 'small', { ...wrap, color: THEME.color.dim });
    panel.container.add([name, about, traits, way]);
    panel.leader = { name: name, about: about, traits: traits, way: way };
    return [{ parts: [name, about, traits, way], place: (y) => {
      name.setY(y);
      about.setY(y + 24);
      traits.setY(about.y + about.height + 10);
      way.setY(traits.y + traits.height + 12);
      return way.y + way.height - y + 4;
    } }];
  },

  fillPoliticsLeader(panel) {
    const colony = this.colony;
    const L = panel.leader;
    const v = colony.leaderVillager();
    const title = colony.leaderTitle();
    const way = SUCCESSION[colony.successionWay()];
    L.way.setText('When the ' + title.toLowerCase() + ' is gone: ' + way.name + '. ' + way.text);
    if (!v) {
      L.name.setText('No ' + title.toLowerCase()).setColor(COLORS.danger);
      L.about.setText('No one leads the village (stability -5). A new ' + title.toLowerCase() + ' is chosen soon.');
      L.traits.setText('');
      return;
    }
    const years = Math.floor((colony.todayNumber() - colony.leader.since) / DAYS_PER_YEAR);
    L.name.setText(title + ' ' + v.name).setColor(THEME.color.text);
    L.about.setText(colony.ageOf(v) + ' years old. ' + (years < 1 ? 'Leads since this year.'
      : 'Has led for ' + years + (years === 1 ? ' year.' : ' years.')));
    L.traits.setText(colony.leader.traits.length === 0 ? 'No leader traits.'
      : colony.leader.traits.map((t) => LEADER_TRAITS[t].name + ': ' + LEADER_TRAITS[t].text + ' ' +
        this.politicsDoesText(LEADER_TRAITS[t])).join('\n'));
  },

  // ----- IDEOLOGY -----
  // The ideology followed now and a line on taking over (how support works
  // is in the heading's tooltip), then one row per ideology (IDEOLOGIES):
  // its name, its support as a bar (with a mark where it can take over) and
  // a Promote button; or, without support, what it still needs. What an
  // ideology does is in its row's tooltip (ideologyTip). Hidden when it isn't
  // its time or place (and it has no support).
  makePoliticsIdeology(panel) {
    const L = POLITICS_PANEL.ideology;
    const name = uiText(this, 10, 0, '', 'big', { fontStyle: 'bold' });
    const about = uiText(this, 10, 0, '', 'tiny', { wordWrap: { width: panel.textWidth } });
    this.addTooltip(name, () => 'Each day the support of every ideology moves a little.\n' +
      'Stability holds on to the one followed now, unrest turns against it, and the leader\'s leaning helps another.\n' +
      'At ' + IDEOLOGY.switchAt + '% another one can take over: you are asked first, but in unrest it happens at once.');
    panel.container.add([name, about]);
    panel.ideology = { name: name, about: about };
    const head = { parts: [name, about], place: (y) => {
      name.setY(y);
      about.setY(y + 22);
      return 22 + about.height + 14;
    } };

    const right = 10 + panel.textWidth;
    const barWidth = right - L.button - L.percent - 10 - L.barX;
    panel.ideology.barWidth = barWidth;
    panel.ideology.needsWidth = right - L.barX;
    const blocks = this.colony.ideologyKeys().map((key) => {
      const title = uiText(this, 10, 0, IDEOLOGIES[key].name, 'body', { fontStyle: 'bold' });
      const back = this.add.rectangle(L.barX, 0, barWidth, 8, colorNumber(THEME.paint.normal.bg)).setOrigin(0, 0);
      const fill = this.add.rectangle(L.barX, 0, 0, 8, colorNumber(COLORS.good)).setOrigin(0, 0);
      const mark = this.add.rectangle(L.barX + barWidth * IDEOLOGY.switchAt / 100, 0, 2, 14, colorNumber(THEME.color.text)).setOrigin(0.5, 0);
      const percent = uiText(this, right - L.button - 10, 0, '', 'small').setOrigin(1, 0);
      const needs = uiText(this, L.barX, 0, '', 'tiny');
      const button = uiButton(this, right - L.button, 0, '', () => {
        const why = this.colony.promoteIdeology(key);
        this.showNote(why || IDEOLOGIES[key].name + ' gains support');
      }, { textSize: 'small', pad: { x: 4, y: 2 }, bold: false, width: L.button });
      this.addTooltip(button, () => this.colony.whyNotPromote(key) || 'Promote: pay ' + IDEOLOGY.promote.cost +
        ' power for ' + IDEOLOGY.promote.amount + '% more support (once every ' + IDEOLOGY.promote.cooldown + ' days)');
      // (Over the whole row, for its tooltip; the button is on top of it.)
      const hover = this.add.zone(10, 0, panel.textWidth, L.row - 2).setOrigin(0, 0);
      this.addTooltip(hover, () => this.ideologyTip(key));
      const withBar = [title, back, fill, mark, percent, hover, button];
      const withNeeds = [title, needs, hover];
      panel.container.add([title, back, fill, mark, percent, needs, hover, button]);
      return { key: key, title: title, fill: fill, percent: percent, needs: needs, button: button,
        withBar: withBar, withNeeds: withNeeds, parts: [...withBar, needs], place: (y) => {
          hover.setY(y - 5);
          title.setY(y);
          back.setY(y + 5);
          fill.setY(y + 5);
          mark.setY(y + 2);
          percent.setY(y + 1);
          needs.setY(y + 1);
          button.setY(y - 1);
          return L.row;
        } };
    });
    return [head, ...blocks];
  },

  fillPoliticsIdeology(panel) {
    const colony = this.colony;
    const I = panel.ideology;
    const now = colony.ideologyNow();
    const leaning = colony.leader ? IDEOLOGIES[colony.leader.leaning] : null;
    I.name.setText(now ? 'The village follows: ' + now.name : 'No ideology yet: none fits the village now')
      .setColor(now ? THEME.color.text : COLORS.danger);
    I.about.setText('Another one can take over at ' + IDEOLOGY.switchAt + '% support (the white mark).' +
      (leaning ? ' The ' + colony.leaderTitle().toLowerCase() + ' leans to: ' + leaning.name + '.' : '') +
      ' Hover over one to see what it does.');
    for (const block of panel.blocks.ideology) {
      if (!block.key) continue;
      const key = block.key;
      const support = colony.ideologySupport[key];
      const current = key === colony.ideology;
      block.hidden = !current && support === undefined && !colony.ideologyInEra(key);
      if (block.hidden) continue;
      const missing = colony.ideologyMissing(key);
      const onlyNeeds = support === undefined && missing.length > 0;   // no support yet: what it needs, no bar
      const all = [...block.withBar, block.needs];
      block.parts = onlyNeeds ? block.withNeeds : block.withBar;
      all.filter((p) => !block.parts.includes(p)).forEach((p) => p.setVisible(false));
      block.title.setColor(current ? COLORS.good : onlyNeeds ? THEME.color.dim : THEME.color.text);
      if (onlyNeeds) {
        fitText(block.needs, 'Needs ' + missing.join(', '), I.needsWidth);
        continue;
      }
      block.fill.setSize(I.barWidth * Math.min(100, support || 0) / 100, 8);
      block.percent.setText(Math.round(support || 0) + '%');
      const days = colony.promoteDaysLeft(key);
      block.button.setText(days > 0 ? 'In ' + days + (days === 1 ? ' day' : ' days') : 'Promote (' + IDEOLOGY.promote.cost + ')');
      paintButton(block.button, colony.whyNotPromote(key) ? 'locked' : 'normal');
    }
  },

  // An ideology's tooltip: what it is and does, its leader, the policies it
  // makes free, where its support is heading, and what it still needs.
  ideologyTip(key) {
    const colony = this.colony;
    const e = IDEOLOGIES[key];
    const lines = [e.name + (key === colony.ideology ? ' (followed now)' : ''), e.text, this.politicsDoesText(e),
      'Leader: ' + colony.ideologyTitle(key) + '. The next one: ' + SUCCESSION[e.succession].name.toLowerCase() + '.'];
    for (const [group, policy] of Object.entries(e.policies || {})) {
      lines.push('Free ' + POLICY_GROUPS[group].name + ' policy: ' + POLICIES[policy].name + '.');
    }
    const support = colony.ideologySupport[key];
    if (support !== undefined) {
      const weights = colony.ideologyWeights();
      const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
      const from = Math.round(support);
      const to = total > 0 ? Math.round(100 * weights[key] / total) : from;
      lines.push('Support: ' + from + '%' + (to > from ? ', rising to ' + to + '%' : to < from ? ', falling to ' + to + '%' : '') + '.');
    }
    if (colony.leader && colony.leader.leaning === key) {
      lines.push('The ' + colony.leaderTitle().toLowerCase() + ' leans to it.');
    }
    const missing = colony.ideologyMissing(key);
    if (missing.length > 0) lines.push('Needs: ' + missing.join(', ') + '.');
    return lines.filter((line) => line).join('\n');
  },
});
