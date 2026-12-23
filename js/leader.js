// leader.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village's leader (the tables are in data/leaders.js): one grown-up
//  who leads, with leader traits (LEADER_TRAITS) that change the whole
//  village. When the leader is gone (died, left, carried off), a new one is
//  found the era's way (SUCCESSION): the player picks from the candidates
//  in a banner, or an heir leads at once.
//  Methods of the colony scene.

Object.assign(ColonyScene.prototype, {

  // At the start (or after loading): the leader, { id, name, traits, since }
  // (since = the day number they began), or null. Older saves: none (a
  // succession starts, see checkLeader). Traits no longer in the table are
  // dropped; a leader who isn't among the villagers means no leader.
  makeLeader(save) {
    const s = save && save.leader;
    this.leader = s && typeof s.id === 'number' && this.villagers.some((v) => v.id === s.id)
      ? { id: s.id, name: String(s.name || ''), since: typeof s.since === 'number' ? s.since : this.todayNumber(),
          traits: Array.isArray(s.traits) ? s.traits.filter((t) => LEADER_TRAITS[t]) : [],
          // The ideology they lean to (see IDEOLOGIES); none saved: rolled in makeIdeology.
          leaning: IDEOLOGIES[s.leaning] ? s.leaning : undefined }
      : null;
    // The last leader's id, for an heir (see heirCandidates).
    this.lastLeaderId = save && typeof save.lastLeaderId === 'number' ? save.lastLeaderId : null;
  },

  // The leader as a villager, or null.
  leaderVillager() {
    return this.leader ? this.villagers.find((v) => v.id === this.leader.id && !v.dead) || null : null;
  },

  isLeader(villager) {
    return !!this.leader && villager.id === this.leader.id;
  },

  // What the leader is called now: the ideology's title ("Lord"), or else
  // the one of the era and place ("Consul", see LEADER.titles).
  leaderTitle() {
    return this.ideologyTitle(this.ideology);
  },

  // ...and what they'd be called under this ideology, now and here.
  ideologyTitle(key) {
    const title = IDEOLOGIES[key] ? IDEOLOGIES[key].title : LEADER.titles;
    return voiceText(title, eraOfYear(this.placeKey, this.calendar.year), this.placeKey) || 'Leader';
  },

  // One kind of factor (see "factors" in LEADER_TRAITS) from the leader's
  // traits, multiplied together (1 = no change, or no leader).
  leaderFactor(kind) {
    return this.leader ? this.leader.traits.reduce((f, t) => f * ((LEADER_TRAITS[t].factors || {})[kind] || 1), 1) : 1;
  },

  // The leader's traits as causes, for stability or power ('stability' /
  // 'power'): [{ text, value }].
  leaderCauses(field) {
    return (this.leader ? this.leader.traits : []).filter((t) => LEADER_TRAITS[t][field])
      .map((t) => ({ text: 'Leader: ' + LEADER_TRAITS[t].name, value: LEADER_TRAITS[t][field] }));
  },

  // (see "check" in STABILITY_CAUSES) No one leads the village.
  stabilityNoLeader() {
    return this.villagers.length > 0 && !this.leaderVillager();
  },

  // ----- SUCCESSION -----

  // Once a day (from updateStability), when the UI starts, and soon after a
  // villager is taken out (see removeVillager): if the leader is gone, say
  // so, and find a new one, unless a banner is already asking.
  checkLeader() {
    if (this.gameOver) {
      return;
    }
    let lastId = null;
    if (this.leader && !this.leaderVillager()) {
      const name = this.leader.name;
      lastId = this.leader.id;
      this.leader = null;
      this.lastLeaderId = lastId;   // (for the heir)
      this.addChronicle('The village has lost its leader', name + ' no longer leads ' + this.villageName + '.', 'village',
        this.lineFor('leaderGone', { name: name }));
      this.showStability();
    }
    if (!this.leader && !this.scene.get('UI').hasAskBanner('leader')) {
      this.startSuccession();
    }
  },

  // The way a new leader is found now (a key of SUCCESSION): the ideology's,
  // or else the era's.
  successionWay() {
    const ideology = IDEOLOGIES[this.ideology];
    return ideology ? ideology.succession : LEADER.succession[eraOfYear(this.placeKey, this.calendar.year)] || 'elders';
  },

  // Find a new leader: the candidates of the way of succession (or its
  // fallback), each with leader traits rolled now. One candidate, or a way
  // that picks the first: they lead at once. Several: a banner asks.
  startSuccession() {
    let way = this.successionWay();
    let found = this[SUCCESSION[way].candidates]();
    while (found.length === 0 && SUCCESSION[way].fallback) {
      way = SUCCESSION[way].fallback;
      found = this[SUCCESSION[way].candidates]();
    }
    if (found.length === 0) {
      return;   // no grown-up to lead: try again tomorrow
    }
    const candidates = found.slice(0, LEADER.candidates).map((v) =>
      ({ id: v.id, traits: this.rollLeaderTraits(v), leaning: this.rollLeaning() }));
    if (candidates.length === 1 || SUCCESSION[way].pick === 'first') {
      const c = candidates[0];
      this.crownLeader(c.id, c.traits, SUCCESSION[way].name, c.leaning);
      return;
    }
    const title = this.leaderTitle();
    // Which ideology each one leans to (see IDEOLOGIES).
    const leanings = candidates.filter((c) => IDEOLOGIES[c.leaning]).map((c) =>
      this.villagers.find((v) => v.id === c.id).name + ' leans to ' + IDEOLOGIES[c.leaning].name + '.');
    this.showEvent('A new ' + title.toLowerCase(), 'The village needs ' + (/^[aeiou]/i.test(title) ? 'an ' : 'a ') + title.toLowerCase() + '. ' +
      SUCCESSION[way].text + (leanings.length ? '\n\n' + leanings.join('\n') : '') +
      '\n\nWho will lead ' + this.villageName + '?',
      false, { kind: 'leader', candidates: candidates }, 'village', this.lineFor('succession', { title: title.toLowerCase() }));
  },

  // A candidate's button label: "Ada Smith, 54: Builder, Shrewd".
  candidateLabel(villager, traits) {
    return villager.name + ', ' + this.ageOf(villager) + ': ' + traits.map((t) => LEADER_TRAITS[t].name).join(', ');
  },

  // The candidates of each way (see SUCCESSION), best first. Only grown-ups
  // at home (no guests).
  grownUpsHere() {
    return this.villagers.filter((v) => !v.dead && !this.noWork(v));
  },
  eldersCandidates() {
    return this.grownUpsHere().sort((a, b) => this.ageOf(b) - this.ageOf(a));
  },
  heirCandidates() {
    const last = this.lastLeaderId;
    return last == null ? [] : this.grownUpsHere().filter((v) => v.parentIds.includes(last))
      .sort((a, b) => this.ageOf(b) - this.ageOf(a));
  },
  electionCandidates() {
    return this.grownUpsHere().sort((a, b) => b.mood - a.mood);
  },

  // Roll a new leader's traits (LEADER.traitCount of them, none twice).
  // Each trait has 1 chance, plus its "from" for each of the villager's own
  // traits (see LEADER_TRAITS).
  rollLeaderTraits(villager) {
    const [fewest, most] = LEADER.traitCount;
    const count = Phaser.Math.Between(fewest, most);
    const chosen = [];
    for (let i = 0; i < count; i++) {
      const weights = Object.entries(LEADER_TRAITS).filter(([key]) => !chosen.includes(key)).map(([key, t]) =>
        [key, Math.max(0, 1 + villager.traits.reduce((sum, vt) => sum + ((t.from || {})[vt] || 0), 0))]);
      const total = weights.reduce((sum, [, w]) => sum + w, 0);
      let roll = Math.random() * total;
      for (const [key, w] of weights) {
        roll -= w;
        if (w > 0 && roll < 0) {
          chosen.push(key);
          break;
        }
      }
    }
    return chosen;
  },

  // This villager leads from now on, with these leader traits. how: the way
  // they came to lead, for the chronicle (optional). leaning: the ideology
  // they lean to (none given: rolled now, see rollLeaning).
  crownLeader(id, traits, how, leaning) {
    const v = this.villagers.find((x) => x.id === id && !x.dead);
    if (!v) {
      return false;
    }
    this.leader = { id: v.id, name: v.name, traits: traits.filter((t) => LEADER_TRAITS[t]), since: this.todayNumber(),
      leaning: leaning !== undefined && (leaning === null || IDEOLOGIES[leaning]) ? leaning : this.rollLeaning() };
    const title = this.leaderTitle();
    const traitText = this.leader.traits.map((t) => LEADER_TRAITS[t].name).join(', ');
    this.addChronicle(v.name + ' becomes ' + title.toLowerCase(), (how ? how + '. ' : '') +
      (traitText ? 'As leader: ' + traitText + '.' : ''), 'village', this.lineFor('leader', { name: v.name, title: title.toLowerCase() }));
    this.scene.get('UI').showNote(v.name + ' is the new ' + title.toLowerCase() + '.');
    this.showStability();
    return true;
  },

  // ----- DEV TOOLS -----
  // The selected villager leads (with new traits).
  devMakeLeader() {
    const v = this.selection[0];
    if (!v) return 'Select a villager first';
    if (this.noWork(v)) return 'Only a grown-up of the village can lead';
    this.crownLeader(v.id, this.rollLeaderTraits(v), 'Dev tools');
    return null;
  },
  // No leader: a succession starts.
  devRemoveLeader() {
    if (!this.leader) return 'There is no leader';
    this.lastLeaderId = this.leader.id;
    this.addChronicle('The village has lost its leader', this.leader.name + ' steps down (dev tools).', 'village',
      this.lineFor('leaderGone', { name: this.leader.name }));
    this.leader = null;
    this.showStability();
    this.checkLeader();
    return null;
  },
  // Give the leader a trait, or take it away.
  devToggleLeaderTrait(key) {
    if (!this.leader) return 'There is no leader';
    const traits = this.leader.traits;
    this.leader.traits = traits.includes(key) ? traits.filter((t) => t !== key) : [...traits, key];
    this.showStability();
    return null;
  },
});
