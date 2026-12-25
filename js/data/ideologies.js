// data/ideologies.js - part of Historia (see DESIGN.md for how the files fit together).
//  Ideologies: how the village is run (see ideology.js). The village follows
//  one at a time. Every ideology that fits (its era, place and needs) has
//  support among the villagers, which grows or shrinks a little each day;
//  one that passes IDEOLOGY.switchAt can take over.

// The numbers.
const IDEOLOGY = {
  switchAt: 50,      // support (%) at which another ideology can take over
  perDay: 1,         // the most an ideology's support moves in a day
  leaderPull: 20,    // pull added to the ideology the leader leans to
  // Stable villages hold on to the ideology they follow, unrest turns them
  // against it: the current one gets (stability - 50) x inertia pull.
  inertia: 0.5,
  // Promote (the Ideology tab): pay power, the ideology gains support.
  promote: { cost: 25, amount: 10, cooldown: 30 },
  // Resist a takeover (the banner): pay power, it loses support.
  resist: { power: 40, drop: 20 },
};

// The ideologies. Each entry:
//   name, text:  shown in the Politics panel (P)
//   title:       what the leader is called while the village follows it: one
//                text, or one by era and place (see voiceText in data/chronicle.js)
//   succession:  how a new leader is found (a key of SUCCESSION in data/leaders.js)
//   eras:        [first era, last era] when it can be followed (keys of ERAS)
//   erasIn:      optional, other eras in some places ({ place: [first era, last era] })
//   places:      optional, where it can be followed ({ europe: 1 }; none = everywhere)
//   needs:       optional, what the village must have:
//                  techs:      [tech keys] known (see TECHS)
//                  population: at least this many villagers (away ones too)
//                  stability:  at least this stability
//                  history:    { events: [once-event keys], spirits: [keys] }:
//                              lived through any one of these events, or has
//                              any one of these spirits (see SPIRITS)
//                  historyText: what "history" means, for the panel
//   pull:        how strongly it draws support (see updateIdeology)
//   stability:   how much it adds to (or takes from) stability's target
//   power:       political power it adds (or takes) each day
//   factors:     what it changes, as factors (see villageFactor in politics.js):
//                  work, meal, tiring, catchChance, and the job groups
//                  build, farm, gather, research, craft (see JOB_GROUPS);
//                  changeJob: what a new main job costs (see jobRules in work.js)
//   policies:    optional, { group: policy }: the free default of a policy
//                group while the village follows it (see POLICIES; none =
//                the table's default; see groupDefault in politics.js)
// A new ideology is one more entry here. Broken entries are listed in the
// console and never shown (see checkIdeologyTable).
const IDEOLOGIES = {
  eldersCouncil: {
    name: 'Council of Elders', title: LEADER.titles, succession: 'elders', eras: ['prehistory', 'modern'],
    text: 'The heads of the families meet and decide together, slowly.',
    pull: 30, stability: 5, factors: { work: 1.05 },
  },
  chiefdom: {
    name: 'Chiefdom', succession: 'heir', eras: ['prehistory', 'classical'],
    erasIn: { northAmerica: ['prehistory', 'earlyModern'] },   // (the Mississippian towns, then the sachems, until the settlers)
    title: { prehistory: { oceania: 'Big Man', any: 'Chief' }, any: { oceania: 'Ariki', any: 'Chief' } },
    text: 'One strong family rules, and its eldest child after it.',
    needs: { population: 8 },
    pull: 30, stability: -3, power: 0.5, factors: { build: 0.85, changeJob: 0.5 }, policies: { trades: 'allHands' },
  },
  lordship: {
    name: 'Lordship', succession: 'heir', eras: ['medieval', 'earlyModern'],
    title: { any: { southAmerica: 'Kuraka', oceania: 'Ariki', any: 'Lord' } },
    places: { europe: 1, asia: 1, africa: 1, southAmerica: 1, oceania: 1 },   // (North America: councils and chiefs)
    text: 'A lord holds the land; the villagers owe work and obedience.',
    needs: { population: 10, techs: ['carpentry'] },
    pull: 30, stability: -6, power: 1, factors: { work: 0.9, changeJob: 0.5 }, policies: { trades: 'allHands' },
  },
  freeCommune: {
    name: 'Free Commune', title: 'Mayor', succession: 'election', eras: ['medieval', 'modern'],
    places: { europe: 1 },   // (villages with a charter of their own: western Europe)
    text: 'The villagers keep their own charter and choose their own head.',
    needs: { population: 12, techs: ['writing'] },
    pull: 25, stability: 6, power: -0.5, factors: { craft: 0.9, changeJob: 1.5 }, policies: { trades: 'ownTradeOnly' },
  },
  ruleOfTheFaithful: {
    name: 'Rule of the Faithful', succession: 'elders', eras: ['classical', 'earlyModern'],
    title: { classical: 'Priest', any: { africa: 'Imam', any: 'Priest' } },
    text: 'After the great plague, the village turns to its priests for guidance.',
    needs: {
      history: {
        events: ['antoninePlague', 'plagueCyprian', 'justinianPlague', 'blackDeath', 'plagueAgain', 'plague1374',
          'plague1400', 'plagueLyon', 'plagueProvence', 'plagueMarseille', 'pestilenceChina', 'pestilenceAfrica',
          'epidemicNA1617', 'epidemicNA1634', 'epidemicSA1525', 'epidemicSA1558', 'epidemicSA1589', 'epidemicSA1720'],
        spirits: ['plagueScarred', 'pious'],
      },
      historyText: 'a great plague lived through, or a Pious or Plague-Scarred village',
    },
    pull: 25, stability: 8, factors: { research: 1.15, catchChance: 0.85 },
  },
  republic: {
    name: 'Republic', succession: 'election', eras: ['modern', 'modern'],
    title: { any: { asia: 'Village Head', any: 'Mayor' } },
    text: 'Citizens with equal rights, newspapers and votes.',
    needs: { population: 15, techs: ['printing'] },
    pull: 30, stability: -2, factors: { research: 0.85 },
  },
};
