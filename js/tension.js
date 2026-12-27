// tension.js - part of Historia (see DESIGN.md for how the files fit together).
//  The times: how troubled the region around the village is (TENSION in
//  data/events.js). Wars, plagues and famines close by raise it, and it makes
//  raids and refugees more likely.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // this.tension: 0 (quiet) to 100, shown as a percent. A new game, and saves from before
  // version 52, start at what the effects going on add up to.
  makeTension(save) {
    this.tension = save && typeof save.tension === 'number' ? save.tension : this.tensionTarget();
    this.registry.set('tension', this.tension);   // the top bar shows it
  },

  // Where it's heading: the "tension" of every effect going on, added up.
  tensionTarget() {
    return Math.min(100, this.effects.reduce((sum, e) => sum + (EFFECTS[e.key].tension || 0), 0));
  },

  // Once a day: a step toward the target (up fast, down slowly).
  updateTension() {
    const target = this.tensionTarget();
    this.tension = this.tension < target
      ? Math.min(target, this.tension + TENSION.rise)
      : Math.max(target, this.tension - TENSION.fall);
    this.registry.set('tension', this.tension);
  },

  // News of a war, a plague or a famine: more troubled at once.
  addTension(amount) {
    this.tension = Phaser.Math.Clamp(Math.round(this.tension + amount), 0, 100);
    this.registry.set('tension', this.tension);
  },

  // How many times as likely it makes a random event with this "run" (see EVENTS).
  tensionChance(run) {
    const most = TENSION.chance[run];
    return most === undefined ? 1 : 1 + (most - 1) * this.tension / 100;
  },

  // The level of this tension: an entry of TENSION.levels.
  tensionLevel() {
    return TENSION.levels.filter((l) => this.tension >= l.from).pop();
  },

  // For its tooltip in the top bar: the times, why, and what they do.
  tensionText() {
    const target = this.tensionTarget();
    const lines = ['Tension: ' + this.tension + '% (' + this.tensionLevel().name.toLowerCase() + ')' +
      (target > this.tension ? ', rising' : target < this.tension ? ', calming down' : '')];
    for (const e of this.effects) {
      if (EFFECTS[e.key].tension) {
        lines.push('  • ' + EFFECTS[e.key].name + ': up to +' + EFFECTS[e.key].tension + '%');
      }
    }
    if (this.tension === 0) {
      return lines.concat('Wars, plagues and famines nearby raise it.').join('\n');
    }
    const more = (run) => '+' + Math.round((this.tensionChance(run) - 1) * 100) + '%';
    lines.push('Raids more likely: ' + more('checkRaid') + ', refugees: ' + more('offerRefugee'));
    lines.push('Merchants value food +' + Math.round(TENSION.prices.food * this.tension) + '%, weapons +' +
      Math.round(TENSION.prices.weapons * this.tension) + '%');
    return lines.join('\n');
  },
});
