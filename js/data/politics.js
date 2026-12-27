// data/politics.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village as a whole (see politics.js): its stability, political
//  power, policies (in groups), and what happens in deep unrest (leaving,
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
  burned:      { text: 'Fire burned part of the village', value: -5, lasts: 8 },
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
// and choices). Each morning it goes up by the gain for the stability
// level, plus every cause in POWER_CAUSES that fits (see politics.js).
const POWER = {
  start: 0,         // a new village
  max: 200,         // it never goes above this
  gain: { stable: 2, uneasy: 1, unrest: 0.5 },   // earned each day at each level
};

// Crises the leaders let happen: they cost political power each day. The
// same fields as STABILITY_CAUSES (text, value, check, most; no "lasts").
// (A meeting hall earns some: its check gives the amount, and "name" is the
// colony method that fills in {name}.)
const POWER_CAUSES = {
  starving: { text: 'Villagers starving', value: -0.5, most: -2, check: 'powerStarvingCount' },
  freezing: { text: 'Villagers freezing', value: -0.5, most: -2, check: 'powerFreezingCount' },
  bleeding: { text: 'Wounds left untended', value: -0.25, most: -1, check: 'powerUntendedCount' },
  strike:   { text: 'Villagers on strike', value: -1, check: 'isStrike' },
  hall:     { text: 'Meetings in the village: {name}', value: 1, check: 'hallPower', name: 'hallName' },   // (see HALL)
};

// Policies: standing rules the village lives by (the Politics panel, P),
// like the laws of Hearts of Iron 4. They come in groups (POLICY_GROUPS):
// each group always has exactly one policy in force, and starts on its
// default (free, no upkeep, no change). Adopting another policy of the
// group replaces the one in force: it costs political power once, then
// "upkeep" power each day, and changes stability. Going back to the default
// is free. Each entry:
//   group:      its group (a key of POLICY_GROUPS)
//   default:    true for the group's default (exactly one per group)
//   name, text: shown in the panel
//   cost:       political power to adopt it
//   upkeep:     political power it costs each day while it's in force
//   stability:  how much it adds to (or takes from) stability's target
//   modifiers:  what it changes, as factors (1 = no change; several
//               policies multiply), see policyFactor in politics.js:
//                 work:   how long jobs take (0.9 = 10% faster)
//                 meal:   how much stored food a meal uses
//                 tiring: how fast villagers tire while awake
//                 catchChance: how easily villagers catch a sickness
//                 newcomers: how often newcomers ask to join (0 = never,
//                   no refugees either)
//                 raidSize: how many raiders come
//                 watch:  how far ahead watchtowers see a raid coming
//                 strike, leaving: the chance of a strike, of someone leaving
//                 trade:  how often merchants come (0 = never)
//                 mainJob: how long jobs of a villager's main job take
//                 changeJob: what giving someone a new main job costs
//                 feast:  the extra mood of a feast for those who came, when
//                   the stores can give each of them one more meal (see
//                   finishGathering in gathering.js)
//                 piety:  how much each service counts toward Pious
//                 services: how much mood services give (see CHURCH)
//                 gatherings: 0 = no feasts, funerals, classes or services
//   workOrder:  (Trades) how idle villagers pick work among their own jobs,
//               see findWork in jobs.js: 'main' (their main job first, then
//               side jobs) or 'any' (the most needed first: the WORK order)
//   jobs:       (Trades) the limits on the Work tab, see jobRules in work.js:
//               { helps: how many side jobs each may have (null = any number),
//               cost: the power a new main job costs }. Not in a settlement
//               tier with freeWork (see SETTLEMENT)
//   The group's default (or the ideology's, see "policies" in IDEOLOGIES)
//   is always free, with no upkeep (see policyCost in politics.js).
//   seedCorn:   optional, true: the hungry may eat the seed kept back for
//               the fields (see eatableFood in eating.js)
//   withHall:   optional, { stability, upkeep }: what changes while the
//               village has a working meeting hall
//   when:       optional, a crisis policy: the name of a colony method (in
//               politics.js) that says whether the crisis is on (true /
//               false). It can only be adopted then, and the group goes back
//               to its default by itself when the crisis ends (see
//               checkCrisisPolicies).
//   whenText:   ...and what the crisis is, for the panel
// A new policy is one more entry here (a new kind of modifier also needs
// the line of code that uses it); a new group is one more line in
// POLICY_GROUPS and its policies.
const POLICY_GROUPS = {
  food:      { name: 'Food', text: 'How the village shares out its stores.' },
  work:      { name: 'Work', text: 'How long and how hard the village works.' },
  newcomers: { name: 'Newcomers', text: 'Who may come to live in the village.' },
  order:     { name: 'Order', text: 'How the village keeps the peace.' },
  trades:    { name: 'Trades', text: 'Who may do which jobs (see Villagers > Work). A hamlet has no limits.' },
};
const POLICIES = {
  // Food.
  ordinaryMeals: {
    group: 'food', default: true, name: 'Ordinary Meals', text: 'Everyone eats as usual.',
    cost: 0, upkeep: 0, stability: 0, modifiers: {},
  },
  rationing: {
    group: 'food', name: 'Rationing', text: 'Smaller meals: each meal uses 40% less stored food.',
    cost: 20, upkeep: 0.25, stability: -8, modifiers: { meal: 0.6 },
  },
  feastDays: {
    group: 'food', name: 'Feast Days', text: 'On feast days the stores are opened: everyone who comes to the gathering gets one more meal, ' +
      'and is 75% happier for it. (It needs a place to gather and food to spare.)',
    cost: 20, upkeep: 0.25, stability: 3, modifiers: { feast: 1.75 },
  },
  // Free: power drains while villagers starve, and this must stay possible then.
  eatSeedGrain: {
    group: 'food', name: 'Eat the Seed Grain', text: 'The hungry may eat the seed kept back for the fields. Fields left without seed stay empty.',
    cost: 0, upkeep: 0, stability: -5, modifiers: {}, seedCorn: true,
    when: 'crisisFamine', whenText: 'Only in famine: less than ' + STABILITY_FOOD.shortDays +
      ' days of food besides the seed, or someone starving, and some seed kept back.',
  },
  // Work.
  ordinaryDays: {
    group: 'work', default: true, name: 'Ordinary Days', text: 'Work from dawn to dusk, as always.',
    cost: 0, upkeep: 0, stability: 0, modifiers: {},
  },
  longWorkdays: {
    group: 'work', name: 'Long Workdays', text: 'Work 15% faster, but villagers tire 30% faster.',
    cost: 25, upkeep: 0.25, stability: -6, modifiers: { work: 0.85, tiring: 1.3 },
  },
  holyDays: {
    group: 'work', name: 'Holy Days', text: 'One day in seven, and the holy days, are kept for rest: work 8% slower. ' +
      'Services at a place of worship make the village Pious twice as fast.',
    cost: 20, upkeep: 0.25, stability: 6, modifiers: { work: 1.08, piety: 2 },
  },
  // Newcomers.
  openToAll: {
    group: 'newcomers', default: true, name: 'Open to All', text: 'Travellers may ask to join when there is food to spare.',
    cost: 0, upkeep: 0, stability: 0, modifiers: {},
  },
  welcomeSettlers: {
    group: 'newcomers', name: 'Welcome Settlers', text: 'Word goes out that the village wants hands: newcomers ask twice as often.',
    cost: 25, upkeep: 0.25, stability: 0, modifiers: { newcomers: 2 },
  },
  waryOfStrangers: {
    group: 'newcomers', name: 'Wary of Strangers', text: 'Strangers are kept at the edge of the village: newcomers ask and merchants come half as often, and sickness spreads 15% less.',
    cost: 15, upkeep: 0, stability: 0, modifiers: { newcomers: 0.5, trade: 0.5, catchChance: 0.85 },
  },
  closeVillage: {
    group: 'newcomers', name: 'Close the Village', text: 'No one comes in or goes out: no newcomers, refugees or merchants, no feasts, funerals, classes or services, and sickness spreads 30% less.',
    cost: 20, upkeep: 0.5, stability: -4, modifiers: { catchChance: 0.7, newcomers: 0, trade: 0, gatherings: 0 },
    when: 'crisisOutbreak', whenText: 'Only while a sickness that spreads is in the village.',
  },
  // Order.
  custom: {
    group: 'order', default: true, name: 'Leave It to Custom', text: 'Quarrels are settled the old way, among neighbours.',
    cost: 0, upkeep: 0, stability: 0, modifiers: {},
  },
  assemblies: {
    group: 'order', name: 'Village Assemblies', text: 'The village meets to talk things over. With a working meeting hall it works better: ' +
      'stability +8 in all, and half the upkeep.',
    cost: 20, upkeep: 1, stability: 5, modifiers: {}, withHall: { stability: 3, upkeep: -0.5 },
  },
  watchmen: {
    group: 'order', name: 'Watchmen', text: 'Villagers take turns keeping watch: raids 20% smaller, watchtowers warn 50% earlier, work 5% slower.',
    cost: 20, upkeep: 0.25, stability: 0, modifiers: { raidSize: 0.8, watch: 1.5, work: 1.05 },
  },
  strictRule: {
    group: 'order', name: 'Strict Rule', text: 'Troublemakers are punished: strikes and leaving the village are much less likely.',
    cost: 30, upkeep: 0.5, stability: -4, modifiers: { strike: 0.3, leaving: 0.3 },
  },
  // Trades (see TRADES in settings.js; the ideology may name another default,
  // see "policies" in IDEOLOGIES).
  preferTrade: {
    group: 'trades', default: true, name: 'Prefer Your Trade',
    text: 'Each has a main job and up to 3 side jobs. Main-job work is 10% faster. A new main job costs 5 power.',
    cost: 20, upkeep: 0.25, stability: 0, modifiers: { mainJob: 0.9 }, workOrder: 'main', jobs: { helps: 3, cost: 5 },
  },
  allHands: {
    group: 'trades', name: 'All Hands',
    text: 'Any number of side jobs, and new main jobs are free. Everyone does what is most needed first, and no one is faster at their main job.',
    cost: 20, upkeep: 0.25, stability: -3, modifiers: {}, workOrder: 'any', jobs: { helps: null, cost: 0 },
  },
  ownTradeOnly: {
    group: 'trades', name: 'Strict Trades',
    text: 'Each sticks to their main job, with one side job at most. Main-job work is 25% faster. A new main job costs 10 power.',
    cost: 25, upkeep: 0.25, stability: 0, modifiers: { mainJob: 0.75 }, workOrder: 'main', jobs: { helps: 1, cost: 10 },
  },
};
// The default policy of a group (see "default" above).
function defaultPolicy(group) {
  return Object.keys(POLICIES).find((key) => POLICIES[key].group === group && POLICIES[key].default);
}
// Every group must have exactly one default, and every policy a known group.
for (const group of Object.keys(POLICY_GROUPS)) {
  const defaults = Object.keys(POLICIES).filter((key) => POLICIES[key].group === group && POLICIES[key].default);
  if (defaults.length !== 1) console.error('Policy group ' + group + ' needs exactly one default policy');
}
for (const [key, p] of Object.entries(POLICIES)) {
  if (!POLICY_GROUPS[p.group]) console.error('Policy ' + key + ' has no known group');
}

// Village spirits: lasting traits of the village, left by history (the
// Spirits tab of the Politics panel, P). Given by events ("spirit" and
// "spiritYears" on an EVENTS entry), by choices (the outcome
// { spirit: 'pious', years: 20 }, see CHOICE_OUTCOMES) and services (Pious, see CHURCH), and kept for years,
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
    name: 'Plague-Scarred', icon: 'Pl', years: 40,
    text: 'People still remember the great plague. They keep away from the sick, and they are easily frightened.',
    stability: -3, factors: { catchChance: 0.8 },
  },
  hardyFolk: {
    name: 'Hardy Folk', icon: 'H', years: 30,
    text: 'They lived through the worst winter anyone remembers, and they tire less easily.',
    stability: 2, factors: { tiring: 0.9 },
  },
  pious: {
    name: 'Pious', icon: 'P', years: 20,
    text: 'The village keeps its holy days, which cheers people but takes time from work. Services cheer them ' +
      'more, and they miss them when none are held.',
    stability: 5, factors: { work: 1.05 },
  },
};

// Leaving: when stability is very low, the unhappiest grown-up may give up
// on the village and leave for good, with their partner and their children
// (see checkLeaving in politics.js). Checked once a day.
// How big the settlement is, from its headcount (see headcount in away.js:
// villagers at home and away). It grows a tier as soon as it reaches that
// tier's "from", and shrinks only once it is shrinkMargin people below it,
// so one death at the edge doesn't flip it back and forth (see
// checkSettlement in politics.js). Shown in the top bar. grow / shrink:
// the banner's text when it grows or shrinks into this tier. freeWork: true:
// so small that the Trades policy's limits on jobs don't count (see jobRules
// in work.js). A new tier is one more
// entry (in order, smallest first). The keys are saved: never change them.
const SETTLEMENT = {
  shrinkMargin: 2,
  tiers: {
    hamlet:  { name: 'Hamlet',  from: 1, freeWork: true,   // (where every settlement starts: no grow text)
      shrink: 'So many people have gone that the village is only a hamlet again.' },
    village: { name: 'Village', from: 10,
      grow: 'The hamlet has grown into a village.',
      shrink: 'The town has shrunk back into a village.' },
    town:    { name: 'Town',    from: 25,
      grow: 'The village has grown into a town, the largest place in the area.',
      shrink: 'The city has shrunk back into a town.' },
    city:    { name: 'City',    from: 50,
      grow: 'The town has grown into a city, the largest for many days\' travel around.' },
  },
};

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
  quietDays: 10,        // however it ended, no new one for this many days
  // Give in: every policy that lowers stability goes back to its group's default (not the
  // crisis policies, "when" in POLICIES), and these outcomes happen (see CHOICE_OUTCOMES).
  giveIn: [{ takeShare: { food: 0.1 } }, { memory: 'feast', about: 'the end of the strike' }, { stability: 10 }],
  giveInText: 'share out a tenth of the food',
  // Break it: costs political power, and the village resents it.
  breakPower: 40,
  breakOutcomes: [{ stability: -10 }],
};

// Warnings: an alert (and a tutorial hint) when things get close to a
// crisis (see checkWarnings in politics.js, once a day). Each entry:
//   value:  the name of a colony method that gives a number
//   below:  the alert shows when the number falls below this...
//   again:  ...and may show again once it has been back up to this
//   text:   the alert; {n} = the number, {days} = the number as days
//   hint:   the tutorial hint that goes with it ("on" in HINTS, data/help.js)
//   unless: (optional) a colony method: no warning while it's true
// A new warning is one more entry here.
const WARNINGS = {
  food:    { value: 'foodDaysLeft', below: STABILITY_FOOD.shortDays, again: STABILITY_FOOD.shortDays + 2, hint: 'famine',
             text: 'Food is running low: {days} left' },
  feed:    { value: 'winterFeedLeft', below: 0, again: 10, hint: 'winterFeed',   // (see livestock.js)
             text: 'Too few crops in store to feed the livestock through the cold season (Production, X)' },
  strike:  { value: 'stabilityNow', below: STRIKE.below, again: STRIKE.below + 5, hint: 'unrest', unless: 'isStrike',
             text: 'Unrest: the villagers may go on strike (stability {n})' },
  leaving: { value: 'stabilityNow', below: LEAVING.below, again: LEAVING.below + 5, hint: 'unrest',
             text: 'Deep unrest: villagers may leave for good (stability {n})' },
};
