// data/politics.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village as a whole (see politics.js): its stability, political
//  power, policies and decisions, and what happens in deep unrest (leaving,
//  strikes).

// Stability: how settled and content the village is, from 0 to 100. Each
// day it moves toward its target: the villagers' average mood (see mood.js)
// plus every cause in STABILITY_CAUSES that fits today.
const STABILITY = {
  start: 60,        // a new village
  perDay: 5,        // the most it moves toward its target in one day
  stableAt: 70,     // at or above: stable (work goes faster)
  unrestAt: 30,     // below: unrest (work goes slower)
  // How long jobs take at each level (0.85 = 15% faster, 1.25 = 25% slower).
  work: { stable: 0.85, uneasy: 1, unrest: 1.25 },
  names: { stable: 'stable', uneasy: 'uneasy', unrest: 'unrest' },
};

// Everything that makes the village more or less stable. Each entry:
//   text:  shown in the Politics panel (P)
//   value: how much it adds (or takes away)
//   check: the name of a colony method (in politics.js) that says whether it
//          fits right now: true / false, or a number n (n times the value)
//   most:  with a number from check, the most it can add or take away
//   lasts: a village memory instead (see addVillageMemory): how many days
//          it lasts after it happens
// A new cause is one more entry here (and its check method, if it has one).
const STABILITY_CAUSES = {
  // Food
  foodPlenty:  { text: 'Food for weeks in the stockpile', value: 5, check: 'stabilityFoodPlenty' },
  foodShort:   { text: 'Food running out', value: -10, check: 'stabilityFoodShort' },
  // Safety
  raidersHere: { text: 'Raiders in the village', value: -10, check: 'stabilityRaidersHere' },
  raided:      { text: 'Raided not long ago', value: -8, lasts: 10 },
  // A new ideology (see ideology.js)
  upheaval:    { text: 'A new order in the village', value: -10, lasts: 20 },
  // Plague fear
  sickness:    { text: 'Sickness in the village', value: -3, most: -15, check: 'stabilitySickCount' },
  // Work
  overwork:    { text: 'Villagers worn out', value: -2, most: -10, check: 'stabilityExhaustedCount' },
  // The leader (see leader.js)
  noLeader:    { text: 'No one leads the village', value: -5, check: 'stabilityNoLeader' },
};
// (How many days of food count as plenty, and as running out.)
const STABILITY_FOOD = { plentyDays: 20, shortDays: 5 };

// Political power: what the village's leaders can spend (later on policies
// and decisions). Each morning it goes up by the gain for the stability
// level, plus every cause in POWER_CAUSES that fits (see politics.js).
const POWER = {
  start: 0,         // a new village
  max: 200,         // it never goes above this
  gain: { stable: 2, uneasy: 1, unrest: 0.5 },   // earned each day at each level
};

// Crises the leaders let happen: they cost political power each day. The
// same fields as STABILITY_CAUSES (text, value, check, most; no "lasts").
const POWER_CAUSES = {
  starving: { text: 'Villagers starving', value: -0.5, most: -2, check: 'powerStarvingCount' },
  freezing: { text: 'Villagers freezing', value: -0.5, most: -2, check: 'powerFreezingCount' },
  bleeding: { text: 'Wounds left untended', value: -0.25, most: -1, check: 'powerUntendedCount' },
  strike:   { text: 'Villagers on strike', value: -1, check: 'isStrike' },
};

// Policies: standing rules the village lives by (the Politics panel, P).
// Enacting one costs political power once; while it's on it costs "upkeep"
// power each day and changes stability. Repealing is free (the cost is
// lost). Each entry:
//   name, text: shown in the panel
//   cost:       political power to enact it
//   upkeep:     political power it costs each day while it's on
//   stability:  how much it adds to (or takes from) stability's target
//   modifiers:  what it changes, as factors (1 = no change; several
//               policies multiply), see policyFactor in politics.js:
//                 work:   how long jobs take (0.9 = 10% faster)
//                 meal:   how much stored food a meal uses
//                 tiring: how fast villagers tire while awake
//                 catchChance: how easily villagers catch a sickness
//                 newcomers: 0 = no newcomers or refugees ask to join
//   seedCorn:   optional, true: the hungry may eat the seed kept back for
//               the fields (see eatableFood in eating.js)
//   when:       optional, a crisis policy: the name of a colony method (in
//               politics.js) that says whether the crisis is on (true /
//               false). It can only be enacted then, and is repealed by
//               itself when the crisis ends (see checkCrisisPolicies).
//   whenText:   ...and what the crisis is, for the panel
// A new policy is one more entry here (a new kind of modifier also needs
// the line of code that uses it).
const POLICIES = {
  rationing: {
    name: 'Rationing', text: 'Smaller meals: each meal uses 40% less stored food.',
    cost: 20, upkeep: 0.25, stability: -8, modifiers: { meal: 0.6 },
  },
  longWorkdays: {
    name: 'Long workdays', text: 'Work 15% faster, but villagers tire 30% faster.',
    cost: 25, upkeep: 0.25, stability: -6, modifiers: { work: 0.85, tiring: 1.3 },
  },
  dayOfRest: {
    name: 'Day of rest', text: 'One day in seven kept for rest: work 10% slower.',
    cost: 15, upkeep: 0.5, stability: 6, modifiers: { work: 1.1 },
  },
  // Crisis policies (see "when").
  closeVillage: {
    name: 'Close the village', text: 'No one comes in or goes out: no newcomers or refugees, and sickness spreads 30% less.',
    cost: 20, upkeep: 0.5, stability: -4, modifiers: { catchChance: 0.7, newcomers: 0 },
    when: 'crisisOutbreak', whenText: 'Only while a sickness that spreads is in the village.',
  },
  // Free: power drains while villagers starve, and this must stay possible then.
  eatSeedGrain: {
    name: 'Eat the seed grain', text: 'The hungry may eat the seed kept back for the fields. Fields left without seed stay empty.',
    cost: 0, upkeep: 0, stability: -5, modifiers: {}, seedCorn: true,
    when: 'crisisFamine', whenText: 'Only in famine: less than ' + STABILITY_FOOD.shortDays +
      ' days of food besides the seed, or someone starving, and some seed kept back.',
  },
};

// Village spirits: lasting traits of the village, left by history (the
// Spirits tab of the Politics panel, P). Given by events ("spirit" and
// "spiritYears" on an EVENTS entry), by choices and decisions (the outcome
// { spirit: 'pious', years: 20 }, see CHOICE_OUTCOMES), and kept for years,
// or for good. Getting one the village already has makes it last longer.
// Saved (see spirits in politics.js). Each entry:
//   name, text: shown in the panel
//   icon:       a letter or two on the spirit's badge
//   years:      how long it lasts when the giver doesn't say (0 = for good)
//   stability:  how much it adds to (or takes from) stability's target
//   factors:    what it changes, as factors (1 = no change; see spiritFactor):
//                 work:        how long jobs take (1.05 = 5% slower)
//                 meal:        how much stored food a meal uses
//                 tiring:      how fast villagers tire while awake
//                 catchChance: how easily villagers catch a sickness
// A new spirit is one more entry here.
const SPIRITS = {
  plagueScarred: {
    name: 'Plague-scarred', icon: 'Pl', years: 40,
    text: 'The village remembers the great dying. Folk keep away from the sick, but the fear lingers.',
    stability: -3, factors: { catchChance: 0.8 },
  },
  hardyFolk: {
    name: 'Hardy folk', icon: 'H', years: 30,
    text: 'They lived through the worst winter anyone remembers, and little tires them now.',
    stability: 2, factors: { tiring: 0.9 },
  },
  pious: {
    name: 'Pious', icon: 'P', years: 20,
    text: 'The village keeps its holy days and finds comfort in them, though they take time from work.',
    stability: 5, factors: { work: 1.05 },
  },
};

// Decisions: one-off acts the leaders can take (the Politics panel, P).
// Each costs political power, then can't be taken again for a while. Each
// entry:
//   name, text: shown in the panel
//   cost:       political power it costs
//   cooldown:   days before it can be taken again
//   outcomes:   what happens, a list like a choice event's (see
//               CHOICE_OUTCOMES in choices.js: items, a share taken, a
//               memory, an effect, a villager joins, power, stability...)
//   needs:      optional, items the stockpile must hold: { wood: 20 }
//   when:       optional, the name of a colony method (in politics.js) that
//               says whether it can be taken now (true / false)
// A new decision is one more entry here. Broken entries are listed in the
// console and never shown (see checkDecisionTable).
const DECISIONS = {
  holdFeast: {
    name: 'Hold a feast', text: 'A tenth of the food is shared out; everyone is in good spirits.',
    cost: 25, cooldown: 60, outcomes: [{ takeShare: { food: 0.1 } }, { memory: 'feast', about: 'a feast' }],
  },
  appealForCalm: {
    name: 'Appeal for calm', text: 'The leaders speak to the village: stability +10 at once.',
    cost: 30, cooldown: 30, outcomes: [{ stability: 10 }],
  },
  callForSettlers: {
    name: 'Call for settlers', text: 'Word is sent out, and a newcomer arrives to join the village.',
    cost: 40, cooldown: 90, when: 'decisionRoomForVillager', outcomes: [{ addVillager: { food: 60 } }],
  },
  raiseShrine: {
    name: 'Raise a shrine', text: 'The village raises a shrine and keeps its holy days: it becomes Pious for 20 years ' +
      '(stability +5, work 5% slower).',
    cost: 60, cooldown: 400, outcomes: [{ spirit: 'pious', years: 20 }],
  },
};

// Leaving: when stability is very low, the unhappiest grown-up may give up
// on the village and leave for good, with their partner and their children
// (see checkLeaving in politics.js). Checked once a day.
const LEAVING = {
  below: 20,           // stability below this: someone may leave
  chancePerDay: 0.3,   // the chance each day that someone does
  moodBelow: 35,       // only someone this unhappy (their mood) leaves
};

// Strike: in unrest the villagers may stop working until something is done
// (see checkStrike in politics.js). A banner gives their demands and three
// answers. The strike itself is an effect (EFFECTS.strike in
// data/events.js), so it shows top-left with the days left and is saved.
// While it lasts, grown-ups do no work of their own and refuse work orders
// (they still eat, sleep, keep warm, tend wounds and fight when drafted).
const STRIKE = {
  below: 30,            // stability below this: a strike may start
  chancePerDay: 0.1,    // the chance each day that one does
  days: 5,              // how long it lasts if the village waits it out
  // Give in: every policy that lowers stability is repealed, and these
  // outcomes happen (see CHOICE_OUTCOMES).
  giveIn: [{ takeShare: { food: 0.1 } }, { memory: 'feast', about: 'the end of the strike' }, { stability: 10 }],
  giveInText: 'share out a tenth of the food',
  // Break it: costs political power, and the village resents it.
  breakPower: 40,
  breakOutcomes: [{ stability: -10 }],
};
