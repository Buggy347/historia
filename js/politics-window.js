// politics-window.js - part of Historia (see DESIGN.md for how the files fit together).
//  The Politics panel (P, or Politics on the bottom bar): the village's
//  stability, what it does, and every cause behind it, best first; then the
//  political power and what changes it each day. Both are the colony's (see
//  politics.js). Later: policies and decisions. Methods of the UI scene.

// Where things go in the panel, in pixels.
const POLITICS_PANEL = { width: 430, listTop: 72, rowHeight: 17, valueX: 44, textX: 54, refreshMs: 500 };

Object.assign(UIScene.prototype, {

  // Make the panel: two lines about the stability, then one row per cause
  // (as many rows as there could be: the average mood and the stability
  // causes, a gap, the power heading, the gain from stability and the
  // power causes).
  makePoliticsPanel(barY) {
    const L = POLITICS_PANEL;
    const rowCount = Object.keys(STABILITY_CAUSES).length + Object.keys(POWER_CAUSES).length + 4;
    const panel = this.makePanelFrame(barY, L.width, L.listTop + rowCount * L.rowHeight + 30, 'POLITICS');
    this.politicsPanel = panel;
    panel.nextRefresh = 0;

    panel.heading = this.add.text(10, 26, '', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
    });
    panel.effect = this.add.text(10, 46, '', { fontFamily: 'Arial', fontSize: '12px', color: '#c7dcd0' });
    panel.container.add([panel.heading, panel.effect]);

    const valueStyle = { fontFamily: 'Arial', fontSize: '12px', color: '#ffffff', fontStyle: 'bold' };
    const textStyle = { fontFamily: 'Arial', fontSize: '12px', color: '#c7dcd0' };
    panel.rows = [];
    for (let i = 0; i < rowCount; i++) {
      const y = L.listTop + i * L.rowHeight;
      const row = { value: this.add.text(L.valueX, y, '', valueStyle).setOrigin(1, 0), text: this.add.text(L.textX, y, '', textStyle) };
      panel.container.add([row.value, row.text]);
      panel.rows.push(row);
    }
    panel.note = this.add.text(10, 0, '', { fontFamily: 'Arial', fontSize: '11px', color: '#9babb2' });
    panel.container.add(panel.note);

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
    const colors = { stable: COLORS.good, uneasy: '#ffffff', unrest: COLORS.danger };
    panel.heading.setText('Stability: ' + value + ' (' + STABILITY.names[level] + ')' + heading).setColor(colors[level]);
    const percent = (factor) => Math.round(Math.abs(1 - factor) * 100) + '%';
    const effects = {
      stable: 'Stable: everyone works ' + percent(STABILITY.work.stable) + ' faster.',
      uneasy: 'Uneasy: work goes at its usual speed.',
      unrest: 'Unrest: everyone works ' + percent(STABILITY.work.unrest) + ' slower.',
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
        row.text.setX(10).setText(line.heading).setColor('#ffffff').setFontStyle('bold');
        return;
      }
      row.value.setText(line.mood ? String(line.value) : (line.value > 0 ? '+' : '') + line.value)
        .setColor(line.mood ? '#ffffff' : line.value > 0 ? COLORS.good : COLORS.danger);
      row.text.setX(L.textX).setText(line.text).setColor('#c7dcd0').setFontStyle('normal');
    });
    const shown = Math.min(lines.length, panel.rows.length);
    panel.note.setY(L.listTop + shown * L.rowHeight + 8)
      .setText('Each day stability moves up to ' + STABILITY.perDay + ' toward where it\'s heading.\n' +
        'Political power will pay for policies and decisions (coming later).');
    const height = L.listTop + shown * L.rowHeight + 44;
    if (panel.area.height !== height) {
      this.setPanelHeight(panel, height);
    }
  },
});
