// data/politics.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village as a whole: its Stability and political power (see
//  politics.js). Later also
//  policies and decisions.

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
  // Plague fear
  sickness:    { text: 'Sickness in the village', value: -3, most: -15, check: 'stabilitySickCount' },
  // Work
  overwork:    { text: 'Villagers worn out', value: -2, most: -10, check: 'stabilityExhaustedCount' },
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
};
