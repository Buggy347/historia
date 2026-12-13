// politics-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Politics panel (P, or Politics on the bottom bar): the village's
//  stability, what it does, and every cause behind it, best first; then the
//  political power and what changes it each day. Both are the colony's (see
//  politics.js). On the right, the policies (POLICIES): enact or repeal;
//  and below them the decisions (DECISIONS): take one. Methods of the UI scene.

// Where things go in the panel, in pixels.
// (The panel fits the smallest view, 800 wide; the policies and decisions
// are a column from policyX.)
const POLITICS_PANEL = { width: 760, listTop: 72, rowHeight: 17, valueX: 44, textX: 54, refreshMs: 500, policyX: 420 };

Object.assign(UIScene.prototype, {

  // Make the panel: two lines about the stability, then one row per cause
  // (as many rows as there could be: the average mood and the stability
  // causes, a gap, the power heading, the gain from stability and the
  // power causes; each policy adds a row to both lists).
  makePoliticsPanel(barY) {
    const L = POLITICS_PANEL;
    const rowCount = Object.keys(STABILITY_CAUSES).length + Object.keys(POWER_CAUSES).length +
      Object.keys(POLICIES).length * 2 + 4;
    const panel = this.makePanelFrame(barY, Math.min(L.width, panelArea().full), L.listTop + rowCount * L.rowHeight + 30, 'POLITICS');
    this.politicsPanel = panel;
    panel.nextRefresh = 0;

    panel.heading = uiText(this, 10, 26, '', 'big', { fontStyle: 'bold' });
    panel.effect = uiText(this, 10, 46, '', 'small');
    panel.container.add([panel.heading, panel.effect]);

    const valueStyle = uiStyle('small', { color: THEME.color.text, fontStyle: 'bold' });
    const textStyle = uiStyle('small');
    panel.rows = [];
    for (let i = 0; i < rowCount; i++) {
      const y = L.listTop + i * L.rowHeight;
      const row = { value: this.add.text(L.valueX, y, '', valueStyle).setOrigin(1, 0), text: this.add.text(L.textX, y, '', textStyle) };
      panel.container.add([row.value, row.text]);
      panel.rows.push(row);
    }
    panel.note = uiText(this, 10, 0, '', 'tiny');
    panel.container.add(panel.note);

    // On the right: the policies, then the decisions, one block each (name
    // and button, what it does, what it costs). Texts wrap to the column,
    // and each block starts below the one above it.
    const wrapStyle = { ...textStyle, wordWrap: { width: L.width - L.policyX - 10 } };
    const button = (y, onClick) => uiButton(this, L.width - 10, y, '', onClick,
      { textSize: 'small', pad: { x: 8, y: 2 }, origin: [1, 0] });
    const sectionTitle = (y, text) => panel.container.add(uiText(this, L.policyX, y, text, 'big', { fontStyle: 'bold' }));
    let y = 26;
    sectionTitle(y, 'Policies');
    y += 22;
    panel.policies = Object.entries(POLICIES).map(([key, policy]) => {
      const block = {
        key: key,
        name: this.add.text(L.policyX, y, policy.name, { ...valueStyle, fontSize: '13px' }),
        text: this.add.text(L.policyX, y + 18, policy.text, wrapStyle),
        button: button(y, () => {
          const colony = this.colony;
          if (colony.hasPolicy(key)) {
            colony.repealPolicy(key);
          } else if (!colony.enactPolicy(key)) {
            this.showNote('Not enough political power');
          }
        }),
      };
      // (Filled in by refreshPoliticsPanel; its longest text for now, to measure it.)
      block.costs = this.add.text(L.policyX, block.text.y + block.text.height + 2, this.policyCostsText(policy, false),
        { ...wrapStyle, color: THEME.color.dim });
      y = block.costs.y + block.costs.height + 8;
      panel.container.add([block.name, block.text, block.costs, block.button]);
      return block;
    });

    y += 4;
    sectionTitle(y, 'Decisions');
    y += 22;
    panel.decisions = this.colony.decisionKeys().map((key) => {
      const decision = DECISIONS[key];
      const block = {
        key: key,
        name: this.add.text(L.policyX, y, decision.name, { ...valueStyle, fontSize: '13px' }),
        text: this.add.text(L.policyX, y + 18, decision.text, wrapStyle),
        button: button(y, () => {
          const why = this.colony.takeDecision(key);
          this.showNote(why || DECISIONS[key].name + ': done');
        }),
      };
      y = block.text.y + block.text.height + 8;
      panel.container.add([block.name, block.text, block.button]);
      return block;
    });
    panel.rightBottom = y + 4;

    this.listen('stability', () => this.refreshPoliticsPanel(true));
    return panel;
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

    const L = POLITICS_PANEL;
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
    panel.effect.setText(effects[level]);

    // The average mood first, then the causes, best first.
    const causes = colony.stabilityCauses().sort((a, b) => b.value - a.value);
    const lines = [{ value: Math.round(colony.averageMood()), text: 'Average mood of the villagers (see I)', mood: true }, ...causes];
    // Then political power: a heading, and what changes it each day.
    const perDay = Math.round(colony.powerPerDay() * 100) / 100;
    lines.push({ blank: true }, { heading: 'Political power: ' + Math.floor(colony.power) + ' (' +
      (perDay >= 0 ? '+' : '') + perDay + ' a day, at most ' + POWER.max + ')' }, ...colony.powerCauses());
    panel.rows.forEach((row, i) => {
      const line = lines[i];
      if (!line || line.blank) {
        row.value.setText('');
        row.text.setText('');
        return;
      }
      if (line.heading) {
        row.value.setText('');
        row.text.setX(10).setText(line.heading).setColor(THEME.color.text).setFontStyle('bold');
        return;
      }
      row.value.setText(line.mood ? String(line.value) : (line.value > 0 ? '+' : '') + line.value)
        .setColor(line.mood ? THEME.color.text : line.value > 0 ? COLORS.good : COLORS.danger);
      row.text.setX(L.textX).setText(line.text).setColor(THEME.color.soft).setFontStyle('normal');
    });
    const shown = Math.min(lines.length, panel.rows.length);
    panel.note.setY(L.listTop + shown * L.rowHeight + 8)
      .setText('Each day stability moves up to ' + STABILITY.perDay + ' toward where it\'s heading.\n' +
        'Political power pays for policies and decisions (right).');
    // The policies: in force (green) or not, and the button.
    for (const block of panel.policies) {
      const policy = POLICIES[block.key];
      const on = colony.hasPolicy(block.key);
      block.name.setText(policy.name + (on ? ' (in force)' : '')).setColor(on ? COLORS.good : THEME.color.text);
      block.costs.setText(this.policyCostsText(policy, on));
      block.button.setText(on ? 'Repeal' : 'Enact (' + policy.cost + ')');
      paintButton(block.button, on || colony.canEnactPolicy(block.key) ? 'normal' : 'locked');
    }
    // The decisions: the cost, or why not now (greyed).
    for (const block of panel.decisions) {
      const why = colony.whyNotDecision(block.key);
      const days = colony.decisionDaysLeft(block.key);
      block.button.setText(days > 0 ? 'In ' + days + (days === 1 ? ' day' : ' days') : 'Take (' + DECISIONS[block.key].cost + ')');
      paintButton(block.button, why ? 'locked' : 'normal');
    }
    const height = Math.max(L.listTop + shown * L.rowHeight + 44, panel.rightBottom);
    if (panel.area.height !== height) {
      this.setPanelHeight(panel, height);
    }
  },

  // A policy's costs, for the panel (on: in force, so no cost to enact).
  policyCostsText(policy, on) {
    return (on ? '' : 'Costs ' + policy.cost + ' power, then ') + policy.upkeep + ' power a day. Stability ' +
      (policy.stability > 0 ? '+' : '') + policy.stability + '.';
  },
});
