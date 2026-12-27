// data/events.js - part of Historia (see DESIGN.md for how the files fit together).
//  Effects that last a while (EFFECTS) and the events of history (EVENTS).
//  See calendar.js. The history of each era (beyond 1345-48) is added to both
//  tables from a file of its own (events-classical.js, events-middle-ages.js,
//  events-early-modern.js).

// ----- EFFECTS -----
// Things that hold for a while after an event, like a war close by (see
// addEffect in calendar.js). An event starts one with "effect" and
// "effectDays".
// Shown top-left while they last. Saved. Plain data only.
//   name:    shown top-left, with the days left
//   text:    added to the banner of the event that starts it: story words
//            only, no numbers (the rules are in the tooltip of the effect
//            lines top-left, see effectRules in calendar.js)
//   chance:  times the chancePerDay of these events (keys of EVENTS) while it
//            lasts. An event made more likely can also happen in the first
//            year (it ignores notFirstYear).
//   endNote: a note when it ends
//   harvest: { good, bad }: times the chance of a good / bad harvest (see
//            rollHarvest); such an effect ends when the harvest comes
//   cold:    °C colder outdoors while it lasts (see outdoorTemperature)
//   raiders: who raids the village while it lasts, for the banner (instead
//            of the era's, see startRaid)
//   work:    jobs take this many times as long while it lasts (1.15 = 15%
//            longer; see effectFactor and stabilityWorkFactor)
//   outdoorWork: jobs done outdoors take this many times as long (see
//            weatherWorkFactor)
//   walk:    every step outdoors takes this many times as long, for everyone:
//            villagers, raiders, animals (see stepTime in pathfinding.js)
//   fire:    fires outdoors spread this many times as easily; below 1 (rain,
//            snow) they may also go out (see weatherFireFactor in blaze.js)
//   tension: how troubled it makes the times while it lasts, 0 to 100 (see TENSION)
//   research: { tech: times }: research on these techs (keys of TECHS) goes
//            this many times as fast (see researchBoost in research.js)
//   days:    how long it lasts when it comes as an event's "lesson"
const EFFECTS = {
  wetYear: {
    name: 'A Wet Year', harvest: { good: 0.5, bad: 2 }, chance: { heavyRain: 3, heavyRainSahel: 3 },
    text: 'So much rain often means a poor harvest. Store what food you can now.',
  },
  // The same for the Sahel, where a bad year is a dry one (see lateRains in EVENTS).
  lateRains: {
    name: 'Late Rains', harvest: { good: 0.5, bad: 2 }, chance: { heavyRainSahel: 0.3 }, fire: 1.5,
    text: 'When the rains are late, the harvest is often poor. Store what food you can now.',
  },
  hardWinter: {
    name: 'A Hard Winter', cold: 8, chance: { heavySnow: 2 },
    text: 'Make sure your people have warm rooms and plenty of wood.',
    endNote: 'The hard winter is over.',
  },
  // The weather of a day or two (see startWeather in calendar.js).
  heavyRain: {
    name: 'Heavy Rain', outdoorWork: 1.3, walk: 1.25, fire: 0.2,
    text: 'The paths have turned to mud.',
    endNote: 'The rain has stopped.',
  },
  heavySnow: {
    name: 'Heavy Snow', outdoorWork: 1.5, walk: 1.5, fire: 0.3,
    text: 'The snow lies deep on the paths.',
    endNote: 'It has stopped snowing.',
  },
  warNearby: {
    name: 'War Nearby', tension: 30, chance: { raid: 2, flux: 2, merchants: 0.5 },
    research: { smithing: 1.5, plateArmour: 1.5, handCannon: 1.5 },
    text: 'Soldiers and deserters will be looking for food, and armies bring sickness with them.',
    endNote: 'The war has moved away from the village.',
  },
  armyNearby: {
    name: 'An Army Nearby', tension: 45, chance: { raid: 4, flux: 3, merchants: 0.5 },
    research: { smithing: 1.5, plateArmour: 1.5, handCannon: 1.5 },
    text: 'The army sends foragers to every farm along its way, and the flux travels with it.',
    endNote: 'The army has moved on.',
  },
  // What a plague teaches: the "lesson" of the plague events, for 5 years.
  plagueLessons: {
    name: 'Lessons of the Plague', days: 200, research: { herbalism: 2, medicine: 2, quarantine: 2 },
    endNote: 'People are forgetting what the plague taught them.',
  },
  // A prisoner was let go, and told the others how it was (see letPrisonerGo in prisoners.js).
  wordOfMercy: {
    name: 'Word of Your Mercy', chance: { raid: 0.5 },
    endNote: 'The raiders have forgotten your mercy.',
  },
  wordOfCruelty: {
    name: 'Word of Your Cruelty', chance: { raid: 1.5 },
    endNote: 'The raiders have forgotten how you treat prisoners.',
  },
  // A strike (see STRIKE in data/politics.js and checkStrike in politics.js).
  strike: {
    name: 'Strike',
    endNote: 'The strike is over: the villagers go back to work.',
  },
  defiedTheKing: {
    name: 'Defied the King\'s Men', chance: { raid: 2 },
    endNote: 'The king\'s men seem to have forgotten the village.',
  },
};

// ----- THE TIMES (TENSION) -----
// How troubled the region around the village is, 0 (quiet) to 100 (see
// tension.js; saved). Wars, plagues and famines close by raise it: effects
// going on ("tension" in EFFECTS) while they last, and news ("tension" in
// EVENTS) at once. Afterwards it slowly calms down. Shown in the top bar, as
// a percent.
//   rise, fall: the most it goes up / down in a day (toward what the effects add up to)
//   chance: times the chance of random events with this "run", at 100 (at 50:
//           halfway there, at 0: no change)
//   prices: how much more food (and livestock) and weapons are worth to
//           merchants, at 100 (0.6 = 60% more; see worthNow in merchants.js)
//   levels: its names, from this tension on (lowest first); color: a key of
//           COLORS for the number (none: the usual text colour)
const TENSION = {
  rise: 5, fall: 1,
  chance: { checkRaid: 1.6, offerRefugee: 2 },
  prices: { food: 0.6, weapons: 0.6 },
  levels: [
    { from: 0, name: 'Quiet times' },
    { from: 20, name: 'Uneasy times' },
    { from: 45, name: 'Troubled times', color: 'warning' },
    { from: 75, name: 'Dark times', color: 'danger' },
  ],
};

// ----- STORYTELLERS -----
// Picked on the start screen (see start-scene.js), saved with the game.
// They only change BAD random events (see isBadEvent in calendar.js): those
// with a chancePerDay whose run is in STORYTELLER_BAD_RUNS (raids, outbreaks,
// dues), or that say bad: true (bad: false leaves one out). Dated history and
// yearly events never change.
//   name, description: for the start screen
//   badChance: times the chancePerDay of every bad event
//   raidSize:  times the number of raiders in a raid event (see checkRaid)
//   quietDays: after a bad event, no other bad event for this many days (a
//              quiet spell; 40 days = a year)
const STORYTELLERS = {
  gentle: {
    name: 'Gentle', badChance: 0.5, raidSize: 0.7, quietDays: 20,
    description: 'Disasters come half as often, raids are smaller, and a long quiet spell follows each one.',
  },
  steady: {
    name: 'Steady', badChance: 1, raidSize: 1, quietDays: 10,
    description: 'Disasters come at their normal rate, with a short quiet spell after each one.',
  },
  cruel: {
    name: 'Cruel', badChance: 1.5, raidSize: 1.3, quietDays: 3,
    description: 'Disasters come half again as often, raids are bigger, and the quiet spells are very short.',
  },
};
const DEFAULT_STORYTELLER = 'steady';
const STORYTELLER_BAD_RUNS = ['checkRaid', 'startOutbreak', 'demandDues'];

// ----- AWAY -----
// Villagers an event sends away (the sendAway outcome, see away.js):
// conscripts, workers, people who flee... While away they are off the map
// and what they know is missing from the village. Saved. Plain data only.
//   keepHome: never send away the last this-many grown-ups at home
//   kinds: each kind of going away:
//     name:       shown top-left with who is away and the days left
//     title:      the banner when they go
//     went:       its text ({names} = who, {has} = "has" or "have")
//     days:       [shortest, longest] days away (40 days = a year). None:
//                 gone for good (they never come back)
//     dieChance:  the chance each one dies while away (when they'd be back)
//     stayChance: the chance each one who lives never comes back (settled
//                 elsewhere); optional
//     brings:     what those who come home may bring: { a key of
//                 AWAY_BRINGS: its chance }, each rolled on its own; optional
//     died, stayed: the banners' texts ({name}); back: the note when they return
//     chronicle: the chronicle's words when they go ({names}, {was}; see data/chronicle.js)
// What those who come home may bring ("brings" in AWAY.kinds; see comeBack
// in away.js), with the line added to the note:
//   scar: badly hurt, and bandaged (health: [least, most]); stories: a good
//   memory for everyone at home (awayStories in MOOD_CAUSES); sick: this
//   disease; tech: one that's common elsewhere by now ({tech}), if the
//   village lacks it
const AWAY_BRINGS = {
  scar:    { health: [45, 70], text: 'They were wounded, and need rest.' },
  stories: { text: 'They have many stories to tell.' },
  sick:    { disease: 'flux', text: 'They came home sick.' },
  tech:    { text: 'They learned something new: {tech}.' },
};
const AWAY = {
  keepHome: 2,
  kinds: {
    army: {
      name: 'With the army', title: 'Gone to the army', days: [40, 120], dieChance: 0.25,
      brings: { scar: 0.4, stories: 0.5, sick: 0.1, tech: 0.1 },
      chronicle: '{names} went off to the wars.',
      went: '{names} {has} gone to serve in the army, for a year or more. Some soldiers never come back.',
      died: '{name} died while serving in the army. A man from the same company brought the news.',
      back: '{name} is back from the army.',
    },
    militia: {
      name: 'With the militia', title: 'Called up', days: [10, 40], dieChance: 0.1,
      brings: { scar: 0.25, stories: 0.3, sick: 0.05 },
      chronicle: '{names} marched off with the militia.',
      went: '{names} {has} marched off with the militia. Their turn of service should be over in a season or so.',
      died: '{name} was killed while serving with the militia.',
      back: '{name} is back from the militia.',
    },
    labour: {
      name: 'At labour service', title: 'Gone to work for the state', days: [10, 20], dieChance: 0.05,
      brings: { tech: 0.15, stories: 0.2, sick: 0.05 },
      chronicle: '{names} went to do the village\'s labour service.',
      went: '{names} {has} gone to do the village\'s turn of labour, building roads and terraces far away. ' +
        'They should be back in a season or two.',
      died: '{name} died of exhaustion at the labour service.',
      back: '{name} is back from the labour service.',
    },
    // The mita of Potosí: a year in the mines. (How many died isn't known: the
    // chances are guesses. Some stayed on there to work for wages.)
    mines: {
      name: 'At the mines of Potosí', title: 'Gone to the mines', days: [38, 45], dieChance: 0.15, stayChance: 0.15,
      brings: { sick: 0.2, stories: 0.4, tech: 0.1 },
      chronicle: '{names} left for the silver mines of Potosí.',
      went: '{names} {has} gone to the silver mines of Potosí, weeks of walking from here, for a year.',
      died: '{name} died at the mines of Potosí. A man from the next valley brought the news home.',
      stayed: '{name} has stayed at Potosí to work for wages, and will not come back.',
      back: '{name} is back from the mines of Potosí.',
    },
    fled: {
      name: 'Hiding in the wild', title: 'Fled', days: [6, 15], dieChance: 0.05,
      brings: { sick: 0.1 },
      chronicle: '{names} fled to hide in the wild.',
      went: '{names} {has} fled to hide in the wild until the danger has passed.',
      died: '{name} never came back from hiding, and nobody knows what happened.',
      back: '{name} is back from hiding.',
    },
    voyage: {
      name: 'On a voyage', title: 'Gone on a voyage', days: [40, 80], dieChance: 0.25, stayChance: 0.15,
      brings: { stories: 0.9, tech: 0.25, sick: 0.1 },
      chronicle: '{names} sailed away on a voyage across the sea.',
      went: '{names} {has} gone on a voyage across the sea. It will take a year or two, and some ships are lost.',
      died: 'The ship came back without {name}. They died in the land across the sea.',
      stayed: '{name} has stayed in the land across the sea, and will not come back.',
      back: '{name} is back from the voyage.',
    },
    goldfields: {
      name: 'At the goldfields', title: 'Gone for gold', days: [40, 160], dieChance: 0.1, stayChance: 0.3,
      brings: { stories: 0.5, tech: 0.1, sick: 0.1 },
      chronicle: '{names} went off to dig for gold.',
      went: '{names} {has} gone to dig for gold. Few diggers get rich, and some never come home.',
      died: '{name} died at the goldfields, of fever or a fall in the diggings.',
      stayed: 'A letter came from {name}: they have settled near the goldfields, and will not come back.',
      back: '{name} is back from the goldfields, no richer than before.',
    },
    // For a quest (see QUESTS in data/quests.js, which sets the days).
    lent: {
      name: 'Helping neighbours', title: 'Gone to help', days: [6, 12], dieChance: 0.08,
      brings: { tech: 0.15, stories: 0.2 },
      chronicle: '{names} went to help our neighbours.',
      went: '{names} {has} gone to help, as you promised.',
      died: '{name} was killed in an accident while helping the neighbours.',
      back: '{name} is back from helping the neighbours.',
    },
    // Gone for good (no days):
    newLand: {
      title: 'Gone to find new land',
      chronicle: '{names} left to find new land far away.',
      went: '{names} {has} packed up and left to clear new land far away. They will not come back.',
    },
    captive: {
      title: 'Carried off',
      chronicle: '{names} {was} carried off.',
      went: '{names} {has} been carried off. They will not come back.',
    },
  },
};

// Who an event can send away (the "who" of sendAway, and the "people"
// condition of an event). Each group, all optional:
//   name:     for the dev tools ("needs young men")
//   one, many: for the buttons' tooltips ("A young man goes", "2 young men go")
//   sex:      'f' or 'm'; minAge / maxAge: in years
//   healthy:  not sick or bleeding
//   free:     not drafted (someone fighting can't be carried off)
//   families: a grown-up of the group and their family (partner and children)
//             go together, as one
const AWAY_GROUPS = {
  men: { name: 'young men', one: 'A young man', many: 'young men', sex: 'm', minAge: 16, maxAge: 40, healthy: true },
  workers: { name: 'grown-ups', one: 'A grown-up', many: 'grown-ups', minAge: 16, maxAge: 50, healthy: true },
  families: { name: 'a family', one: 'A family', many: 'families', minAge: AGE.adult, families: true },
  anyone: { name: 'villagers', one: 'A villager', many: 'villagers', free: true },
};

// ----- EVENTS -----
// Everything that can happen to the village on a given day, in one table
// (see checkEvents in calendar.js). Adding an event is adding an entry here,
// plus the colony method that starts it. Plain data only. Every condition is
// optional; all the ones given must fit for the event to happen that day:
//   run:          the colony method that starts it (it gets the event's key)
//   places:       where it happens, with its severity there: { europe: 1, asia: 0.5 }
//                 (see placeSeverity in settings.js; 0.5 = half as strong);
//                 everywhere() = every place. French history is { europe: 1 }.
//   eras:         only from the first era to the last: ['medieval', 'earlyModern']
//   fromYear / toYear: only in these years (for an event tied to a time)
//   years:        only in one of these spans of years, for an event that
//                 belongs to several wars: [[1345, 1347], [1369, 1380]]
//   seasons, day: only on these days, every year: seasons: ['Summer'], day: 1
//                 (a day past the end of a season counts as its last day)
//   farmSeasons:  true = the seasons above are the farming ones of the place, for
//                 weather and harvests: in the Andes 'Spring' is September to
//                 November (see "climate" in PLACES and climate.js)
//   date:         a one-off on the timeline: { year: 1348, season: 'Summer', day: 1 }
//   notFirstYear: never in the year the village was founded
//   chancePerDay: a random chance on each day that fits
//   chronicle:    the chronicle's words when it happens, one sentence (by era
//                 and place if wanted, see data/chronicle.js; {name} and the
//                 like as in its banner). Every event should have one (false:
//                 it isn't written down, like the weather).
//   tension:      how much more troubled the times are after it, at once
//                 (news of a war or plague in the region; see TENSION)
//   factor:       its chance is also times this village factor (see
//                 villageFactor in politics.js: 'newcomers' for the policies)
//   bad:          true = a bad event for the storyteller (see STORYTELLERS),
//                 false = not one, even if its run would make it one
//   once:         never again after it has happened (remembered in the save)
//   after:        only once this other event has happened (it must be a
//                 "once" event, as only those are remembered): a chain of news
//   effects:      only while one of these EFFECTS is going on
//   notDuring:    never while one of these EFFECTS is going on
//   minTension:   only when the times are at least this troubled (0 to 100, see TENSION)
//   harvest:      only when this year's harvest is this ('good', 'normal', 'bad')
//   inStock:      only when the stockpile has some of this item
//   people:       only when someone of this group can be sent away (a key
//                 of AWAY_GROUPS: 'men', 'workers', 'families'...)
//   spirit:       optional, any event: when it happens the village gets this
//                 lasting spirit (a key of SPIRITS in data/politics.js)...
//   spiritYears:  ...for this many years (default: the spirit's own; 0 = for good)
//   lesson:       optional, any event: what the village learns from it, an
//                 effect (a key of EFFECTS with "research" and "days") that
//                 makes research on some techs faster for a while
// A news event (run: 'showNews', see calendar.js) only needs:
//   title, text:  the banner
//   memory:       optional, a key of MOOD_CAUSES every villager gets...
//   about:        ...with this as its {name}
//   gather:       optional, true = a feast: the village gathers that day, and is
//                 happier the more who come (see gathering.js; needs memory
//                 and about). More feasts are in data/feasts.js.
//   effect:       optional, a key of EFFECTS that starts (or lasts longer)...
//   effectDays:   ...for this many days
// A choice event (run: 'showChoice', see choices.js) asks a question with
// buttons, and each button's outcomes happen when it's picked:
//   title, text:  the banner
//   choices:      [{ label, outcomes, needs, then }]
//     label:      the button
//     outcomes:   a list of what happens, each one of (see CHOICE_OUTCOMES):
//                 { addItems: { wood: 10, bread: -5 } }  items gained (or lost)
//                 { takeShare: { food: 0.2 } }   a share taken, like dues ('crops', 'food' or an item)
//                 { memory: 'feast', about: 'X' }   a MOOD_CAUSES memory for everyone
//                 { effect: 'warNearby', days: 20 }   an EFFECTS entry starts
//                 { raid: { who, size, title, text } }   a raid (see startRaid)
//                 { sick: 'flux', count: 1 }   villagers fall sick (a key of DISEASES)
//                 { addVillager: { food: 20 } }   a stranger joins (food: how fed)
//                 { learnTech: 'masonry', count: 1 }   grown-ups learn a tech
//                 { power: 20 }   political power gained (or lost, with a minus)
//                 { stability: -5 }   stability gained or lost at once
//                 { sendAway: 'army', who: 'men', count: 2 }   villagers go away (AWAY, AWAY_GROUPS)
//                 { burnFields: 0.6 }   this share of the sown field tiles is burned
//                 { spirit: 'pious', years: 20 }   a lasting village spirit (SPIRITS; years 0 = for good)
//                 { support: { freeCommune: 10 } }   an ideology gains (or loses) support (IDEOLOGIES)
//     needs:      optional, items the stockpile must hold to pick it:
//                 { wood: 20 }, or political power: { power: 15 }. Without
//                 them the button is grey (one choice must have no needs)
//     then:       optional, the text of a second banner after picking
// The amounts taken, raiders, sick, people sent away, fields burned and
// effect days scale with the severity.

// The banner when a new era begins (see checkNewEra): {era} = its name,
// {year} = the year it began. chronicle: the chronicle's words.
const NEW_ERA = {
  title: 'A new era: {era}',
  chronicle: 'A new age began: {era}.',
  text: 'A new era began in {year}: {era}. The world around your village is changing.',
};

const EVENTS = {
  // Feast days of the church year, the same days every year. Each gives every
  // villager a happy memory for a couple of days. (Easter moves from year to
  // year in real life; here it's always early spring.) From about 500, when
  // the countryside of Gaul had become Christian.
  easter: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Spring'], day: 4, fromYear: 500,
    memory: 'feast', about: 'Easter',
    title: 'Easter',
    chronicle: 'The village kept Easter, and broke the Lenten fast together.',
    text: 'Lent is over. After forty days without meat, eggs or butter, the village goes to Mass in its best clothes ' +
      'and then sits down to a proper meal.',
  },
  saintJohn: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 3, fromYear: 500,
    memory: 'feast', about: 'Saint John\'s Eve',
    title: 'Saint John\'s Eve',
    chronicle: 'The fires of Saint John were lit, and the young people danced.',
    text: 'It is midsummer. The young people have been gathering wood all day for the fires of Saint John. Tonight ' +
      'the village will dance around them and jump over the embers for luck.',
  },
  martinmas: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 8, fromYear: 500,
    memory: 'feast', about: 'Martinmas',
    title: 'Martinmas',
    chronicle: 'Martinmas was kept, and the new wine tasted.',
    text: 'It is the feast of Saint Martin. The autumn work is done, the new wine is ready, and the village has a ' +
      'good meal before the winter.',
  },
  christmas: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 3, fromYear: 500,
    memory: 'feast', about: 'Christmas',
    title: 'Christmas',
    chronicle: 'Christmas was kept, and what could be spared was shared.',
    text: 'The village goes to midnight Mass in the cold. For the twelve days of Christmas there is little work, and ' +
      'people share what food they can spare.',
  },
  // The harvest, at the start of each summer: a good, normal or bad year.
  //   goodChance / badChance: how likely a good / bad year is (the rest is normal)
  //   badBerries: berries per bush in a bad year
  //   goodCrop / badCrop: field crops give this many times their yield (see CROPS)
  //   badTension: a bad year makes the times this much more troubled (see TENSION)
  //   good / normal / bad: the message shown for each kind of year
  //   titles: the banner's title for each kind of year
  //   chronicle: the chronicle's words for each kind of year (see data/chronicle.js)
  harvest: {
    places: everywhere(),
    run: 'rollHarvest', seasons: ['Summer'], farmSeasons: true, day: 1,
    goodChance: 0.25, badChance: 0.25, badBerries: 1, goodCrop: 1.5, badCrop: 0.5, badTension: 10,
    titles: { good: 'A good harvest!', normal: 'An ordinary harvest', bad: 'A bad harvest!' },
    chronicle: {
      good: {
        prehistory: 'The earth gave plenty.',
        classical: 'A rich harvest.',
        medieval: { europe: 'By God\'s grace, a rich harvest.', any: 'A rich harvest.' },
        earlyModern: { europe: 'A plentiful harvest. Bread was cheap.', any: 'A plentiful harvest.' },
        modern: 'An excellent harvest.',
      },
      normal: {
        prehistory: 'The earth gave what it always gives.',
        medieval: 'A middling harvest.',
        any: 'An ordinary harvest.',
      },
      bad: {
        prehistory: 'The earth gave little, and the people went hungry.',
        medieval: { europe: 'The harvest failed. The Lord tries us.', any: 'The harvest failed.' },
        earlyModern: { europe: 'A poor harvest. The price of bread rose.', any: 'A poor harvest.' },
        any: 'The harvest failed.',
      },
    },
    // (Other places have their own words for a good and a bad year: data/local-names.js.)
    good: 'The spring was mild, with good rain. The bushes are full of berries and the grain is tall.',
    normal: 'It was an ordinary year. The bushes and fields give about as much as usual.',
    bad: 'The weather has been cold and wet. Most of the berries have rotted on the bushes, and the grain is lying ' +
      'in the mud.',
  },
  // A traveler may ask to join, on the first day of each season but winter
  // (only if the village has food to spare, see checkNewcomer).
  //   title, text: the question ({name}, {age}, {She}, {she}, {him}, {his}:
  //                see offerNewcomer); welcome, turnAway: the two buttons
  //                (also for refugees, unless their entry has its own)
  newcomer: {
    places: everywhere(),
    // (About once a season on average; the Newcomers policies change it.)
    run: 'checkNewcomer', seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.1, bad: false, factor: 'newcomers',
    title: '{name} asks to join',
    chronicle: {
      prehistory: 'A wanderer, {name}, came to our fires.',
      classical: 'A stranger, {name}, asked to settle.',
      medieval: 'A stranger named {name} came asking to live among us.',
      earlyModern: 'A stranger, {name}, asked to settle in the village.',
      modern: '{name}, a traveller, asked to settle here.',
    },
    text: 'A traveller has heard that your village has food to spare, and asks to live with you. {She} is {age} ' +
      'years old.\n\nAnother worker would help, but {she} will need to eat too.',
    welcome: 'Welcome', turnAway: 'Turn away',
  },
  // Raiders (see RAID and startRaid). Any day but in winter, after the first year.
  // Another raid event (Vikings...) can use run: 'checkRaid' with its own:
  //   size:   times the number of raiders
  //   who:    who the raiders are, for the banner (else an effect's
  //           "raiders", else this year's era's, see ERAS)
  //   title, text: the banner ({who}, {count}, {raiders} = "raider" or
  //           "raiders"); also used by raids from other events
  raid: {
    places: everywhere(),
    run: 'checkRaid', seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true,
    chancePerDay: 0.044, size: 1,
    title: 'Raiders!',
    chronicle: {
      prehistory: '{who} came for our stores.',
      classical: '{who} fell upon the village.',
      medieval: '{who} came to rob us.',
      earlyModern: '{who} came to plunder the village.',
      modern: '{who} raided the stores.',
    },
    text: '{who} are coming: {count} {raiders}, after your stockpile.\n\nDraft your villagers (R) to fight them off, ' +
      'or let them take what they can carry. Villagers who aren\'t drafted will run.',
  },
  // Merchants visit (see MERCHANTS in data/merchants.js and merchants.js):
  // their deals are the banner's buttons. About once a year, never in winter
  // or the first year; more often with trading posts ('trade', see
  // villageFactor), never while the village is closed.
  merchants: {
    places: everywhere(),
    run: 'merchantVisit', seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true, chancePerDay: 0.016,
    bad: false, factor: 'trade',
    title: 'Merchants',
    chronicle: 'Merchants came to trade.',   // (each kind has its own, see MERCHANTS)
  },

  // A messenger asks for help: a quest with a reward (QUESTS in
  // data/quests.js, offerQuest in quests.js). About once a year.
  messenger: {
    places: everywhere(),
    run: 'offerQuest', seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true, chancePerDay: 0.03, bad: false,
    title: 'A messenger',
    chronicle: 'A messenger came to ask for our help.',   // (each quest has its own)
  },

  // Refugees: while the war is close, people whose villages were burned ask
  // to join, even when there's no food to spare (see offerRefugee). They
  // arrive hungry. Any season. {name}, {age}, {She}, {she}, {him}, {his}:
  // see offerNewcomer.
  //   food: how fed they arrive (HUNGRY_AT is 30)
  // Its text is about the Breton war (Montfort or Blois), which ended in
  // 1364: a later war gets its own entry.
  refugees: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['warNearby', 'armyNearby'], fromYear: 1341, toYear: 1364,
    chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    chronicle: 'A refugee, {name}, came begging shelter from the Breton war.',
    text: '{name} has come down the road with a few belongings in a bundle. Soldiers burned {his} village and drove ' +
      'off the animals, and {his} family is scattered or dead. {She} doesn\'t know if the soldiers were for Montfort ' +
      'or for Blois. {She} is {age} years old.\n\nWill you take {him} in, hungry as {she} is, or send {him} on to the ' +
      'next village?',
  },

  // Refugees on every continent and in any year, whenever the times are
  // troubled (see TENSION): a war, a plague or a bad harvest close by. Its
  // text fits any of them. (Europe's wars have refugees of their own, so half
  // as often there; little raises the tension in Oceania, so twice as often.)
  refugeesTroubled: {
    places: { ...everywhere(), europe: 0.5, oceania: 2 },
    run: 'offerRefugee', minTension: 5, chancePerDay: 0.02, food: 20,
    title: '{name}, a refugee',
    chronicle: {
      prehistory: '{name} came to our fires, hungry and without a people.',
      classical: 'A refugee, {name}, came asking for shelter.',
      medieval: 'A refugee, {name}, came begging shelter in those hard times.',
      earlyModern: 'A refugee, {name}, came asking for shelter.',
      modern: '{name}, a refugee, asked for shelter here.',
    },
    text: '{name} has walked for days with a small bundle and nothing to eat. Times are bad where {she} comes from, ' +
      'and there is nobody left there to go back to. {She} is {age} years old.\n\nWill you take {him} in, hungry as ' +
      '{she} is, or send {him} on?',
  },

  // Bad weather, a warning a season ahead (random, any year). A wet spring
  // makes a bad harvest likelier (it ends when the harvest comes, see
  // rollHarvest); a hard winter is colder (from the end of autumn to spring).
  wetSpring: {
    places: { ...everywhere(), africa: 0 },   // (Africa: lateRains)
    run: 'showNews', seasons: ['Spring'], farmSeasons: true, chancePerDay: 0.02, notDuring: ['wetYear'], bad: true,
    title: 'Rain, and more rain',
    chronicle: {
      prehistory: 'The rains would not stop, and the young grain grew thin.',
      classical: 'Rain for weeks. The young grain thin.',
      any: 'It rained for weeks, and the young grain grew thin.',
    },
    text: 'It has rained for weeks. The fields are mud, and the young grain is yellow and thin.',
    effect: 'wetYear', effectDays: 20,
  },
  // The Sahel's own warning: it's the rain that doesn't come.
  lateRains: {
    places: { africa: 1 },
    run: 'showNews', seasons: ['Spring'], farmSeasons: true, chancePerDay: 0.02, notDuring: ['lateRains'], bad: true,
    title: 'No sign of rain',
    chronicle: {
      prehistory: 'The sky stayed empty, and the rains were late.',
      any: 'The rains were late, and the old people spoke of drought.',
    },
    text: 'The sky stays pale and empty. The first rains should have come by now, but the wind brings only dust, and the old ' +
      'people talk about the years when the rains failed.',
    effect: 'lateRains', effectDays: 20,
  },
  // Heavy rain or snow for a day or two: work and walking outdoors are slower
  // (run: 'startWeather': only a note, no banner, and not in the chronicle).
  // text: the note.
  heavyRain: {
    places: { ...everywhere(), africa: 0, oceania: 1.5 },   // (Africa: heavyRainSahel; the islands are wet)
    run: 'startWeather', seasons: ['Spring', 'Summer', 'Autumn'], farmSeasons: true, chancePerDay: 0.06,
    notDuring: ['heavyRain', 'heavySnow'], bad: false, chronicle: false,
    title: 'Heavy rain', text: 'Heavy rain: work and walking outdoors are slower',
    effect: 'heavyRain', effectDays: 2,
  },
  // The Sahel: nearly all its rain falls from June to September, and not much of it.
  heavyRainSahel: {
    places: { africa: 1 },
    run: 'startWeather', seasons: ['Summer'], chancePerDay: 0.03,
    notDuring: ['heavyRain', 'heavySnow'], bad: false, chronicle: false,
    title: 'Heavy rain', text: 'Heavy rain: work and walking outdoors are slower',
    effect: 'heavyRain', effectDays: 2,
  },
  heavySnow: {
    places: { europe: 1, asia: 1, northAmerica: 1 },   // (where winters freeze)
    run: 'startWeather', seasons: ['Winter'], chancePerDay: 0.12,
    notDuring: ['heavyRain', 'heavySnow'], bad: false, chronicle: false,
    title: 'Heavy snow', text: 'Heavy snow: work and walking outdoors are much slower',
    effect: 'heavySnow', effectDays: 2,
  },
  // Lightning sets something near the village on fire (see blaze.js).
  // text: {thing}: what it struck ("a tree", "the stockpile").
  lightning: {
    places: everywhere(),
    run: 'lightningStrike', seasons: ['Summer'], farmSeasons: true, notFirstYear: true, chancePerDay: 0.02, bad: true,
    notDuring: ['heavyRain'],   // (a dry storm)
    title: 'Lightning',
    chronicle: {
      prehistory: 'Fire fell from the sky in a summer storm.',
      classical: 'A storm. Lightning struck, and fire followed.',
      medieval: { europe: 'Lightning struck in a great storm, and men feared the wrath of God.', any: 'Lightning struck in a great storm, and there was fire.' },
      any: 'Lightning struck in a summer storm, and there was fire.',
    },
    text: 'A dry summer storm. Lightning has struck {thing}, and it burns!',
  },
  hardWinterComing: {
    // (No frost in the Sahel or the islands. The Andes have their own words for it: data/local-names.js.)
    places: { europe: 1, asia: 1, northAmerica: 1, southAmerica: 1 },
    run: 'showNews', seasons: ['Autumn'], farmSeasons: true, day: 9, chancePerDay: 0.2, bad: true,
    title: 'A hard winter coming',
    chronicle: {
      prehistory: 'The geese flew south early. The old ones foretold a hard winter.',
      classical: 'Early frost. A hard winter foretold.',
      any: 'The first frost came early, and a hard winter was foretold.',
    },
    text: 'The geese have flown south early, and the first frost came weeks before its time. Everyone expects a hard ' +
      'winter.',
    effect: 'hardWinter', effectDays: 12,
  },

  // Dues: someone takes a share of the stockpile (demandDues in calendar.js).
  //   take:       { group: share }: group 'crops' (field crops), 'food' (any
  //               food) or an item; share 0.1 = a tenth of what's stored
  //   pay, refuse: the two buttons
  //   refuseText: added to the banner: what refusing will cost
  //   refuseMemory: a MOOD_CAUSES memory everyone gets on refusing
  //   refuseEffect, refuseEffectDays: an EFFECTS entry that starts on refusing
//   refuseRaid: on refusing, a raid starts: { who, size } (see startRaid)
  //   nothing:    the text when there's nothing to take
  // The tithe: a tenth of the crops for the church, every year at Michaelmas
  // (29 September). Every household's duty from Charlemagne's law of 779
  // until the Revolution abolished it (last collected in 1790).
  tithe: {
    places: { europe: 1 },
    run: 'demandDues', seasons: ['Autumn'], day: 2, fromYear: 779, toYear: 1790,
    take: { crops: 0.1 },
    title: 'The tithe',
    chronicle: 'The priest\'s man came for the tithe.',
    text: 'It is Michaelmas, and the priest\'s man has come with his cart to collect the tithe: one sheaf in ten for ' +
      'the Church.',
    pay: 'Pay the tithe', refuse: 'Hold it back',
    refuseText: 'If you hold it back you keep the grain, but your villagers will fear for their souls.',
    refuseMemory: 'heldBackTithe',
    nothing: 'But the barns are empty, and he leaves without anything.',
  },
  // Requisition: the king's officers buy up or simply seize food and wood for
  // the army (the "prise"), now and then in the war years (as in spring 1346,
  // when the Duke of Normandy gathered a great army against Aiguillon).
  requisition: {
    places: { europe: 1 },
    run: 'demandDues', fromYear: 1345, toYear: 1347,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    take: { food: 0.15, wood: 0.15 },
    title: 'The king\'s purveyors',
    chronicle: 'The king\'s purveyors came for food and wood.',
    text: 'Royal sergeants have come with carts to collect food and wood for the king\'s garrisons and armies. They ' +
      'have a list of what each village owes.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'Refusing will make enemies of the king\'s men.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They search your stockpile, but it is empty, and they ride on.',
  },

  // Soldiers living off the land: while the war is close, a band of soldiers
  // wants food "for the protection" of the village (the pâtis of the
  // garrisons in Gascony and Brittany). Pay, or they take it by force.
  // Its text is about the Breton war, which ended in 1364: a later war gets
  // its own entry.
  soldiers: {
    places: { europe: 1 },
    run: 'demandDues', effects: ['warNearby', 'armyNearby'], fromYear: 1341, toYear: 1364,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.25 },
    title: 'Soldiers on the road',
    chronicle: 'Soldiers came demanding food for their protection.',
    text: 'A band of soldiers has stopped at the edge of the village. They may be from a garrison, English foragers, ' +
      'or men-at-arms from the Breton war. Their captain wants food for his men, "for the protection of the ' +
      'village". They are armed and impatient.',
    pay: 'Give them food', refuse: 'Refuse',
    refuseText: 'If you refuse, they will come and take it.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is empty. They curse and ride on.',
  },

  // ----- THE HUNDRED YEARS' WAR, 1345-47 -----
  // The war comes close: soldiers of one side or another in the country
  // (about once or twice a year in the war years). Starts the warNearby
  // effect. The years: 1345-47; the Black Prince's raids, the Navarrese and
  // the Reims campaign (1355-60); Charles V's war to win the land back
  // (1369-80); the civil war and the English conquest (1411-44).
  warNearby: {
    places: { europe: 1 },
    run: 'showNews', years: [[1345, 1347], [1355, 1360], [1369, 1380], [1411, 1444]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['warNearby', 'armyNearby'],
    title: 'Fighting nearby',
    chronicle: 'There was fighting in the country, and villages nearby were burned.',
    text: 'There are armed men in the country. They may be a garrison raiding its neighbours, a lord at war, or a ' +
      'company of routiers without a master. Villages less than a day away have been burned.',
    effect: 'warNearby', effectDays: 40,
  },
  // An army on the march passes near the village, as the English did in the
  // summer of 1346 (a 2 in 5 chance that summer). Starts the armyNearby effect.
  armyNearby: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1346, toYear: 1346,
    seasons: ['Summer'], chancePerDay: 0.05, once: true, notDuring: ['armyNearby'],
    title: 'An army on the road',
    chronicle: 'A great army passed near, burning as it went.',
    text: 'A great army is marching through the country, burning villages and driving off the cattle as it goes. Get ' +
      'the harvest in and keep your people close.',
    effect: 'armyNearby', effectDays: 15,
  },
  // News for all of France, on the timeline. Dates: a season is 10 days, so
  // Summer day 5 is about mid-July.
  // The War of the Breton Succession: Montfort's party, with English help,
  // against Charles of Blois, the French king's nephew (Cadoret, June 1345).
  warInBrittany: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1345, season: 'Summer', day: 2 },
    tension: 10,
    title: 'War in Brittany',
    chronicle: 'War broke out again in Brittany, over who should be duke.',
    text: 'The war over who will be Duke of Brittany has started again. John of Montfort has escaped from the French ' +
      'king\'s prison and come back with an English army. English soldiers under Thomas Dagworth have beaten ' +
      'Charles of Blois at Cadoret.\n\nThe English support Montfort and the French king supports Blois, so the war ' +
      'may go on for years.',
  },
  // The Earl of Derby's campaign in Gascony: Bergerac (August 1345) and
  // Auberoche (21 October 1345).
  warInGascony: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1345, season: 'Autumn', day: 6 },
    tension: 10,
    title: 'War in Gascony',
    chronicle: 'The English took Bergerac and routed the French at Auberoche.',
    text: 'An English army under the Earl of Derby has taken the town of Bergerac, in the southwest. Then, at ' +
      'Auberoche in the Périgord, it surprised and routed a much larger French army. Many lords were killed or ' +
      'taken for ransom.\n\nThe English are now taking town after town along the Garonne.',
  },
  // Edward III's campaign of 1346: he lands in the Cotentin (12 July) and
  // comes up the Seine almost to Paris (mid-August)...
  englishInvasion: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1346, season: 'Summer', day: 6 },
    tension: 15,
    title: 'The English in Normandy',
    chronicle: 'King Edward of England landed in Normandy with a great army.',
    text: 'King Edward of England has landed in the Cotentin with a great army. His soldiers are burning their way ' +
      'through Normandy, and they are said to be coming up the Seine towards Paris.',
  },
  // ...and beats the French king at Crécy (26 August 1346).
  newsCrecy: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1346, season: 'Summer', day: 10 },
    tension: 10,
    title: 'Disaster at Crécy',
    chronicle: 'The French host was destroyed by the English at Crécy.',
    text: 'The English have destroyed King Philip\'s army at Crécy, in Ponthieu. Their archers shot down the French ' +
      'knights in great numbers, and the blind King of Bohemia and many great lords are dead.\n\nKing Edward is ' +
      'marching north, towards Calais.',
  },
  // The pestilence comes closer, as news: a chain on the timeline. In 1347 it
  // reached Constantinople (summer) and Sicily (October), then the port of
  // Marseille in Provence (November 1347). Then the blackDeath event below.
  plagueRumours: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1347, season: 'Summer', day: 8 },
    title: 'A pestilence in the East',
    chronicle: 'Merchants told of a great pestilence in the East.',
    text: 'Merchants from the south say a great sickness has broken out in the lands of the Tartars and at ' +
      'Constantinople, and that whole towns are empty.\n\nIt is very far away, and few people here worry about it.',
  },
  plagueMarseille: {
    places: { europe: 1 },
    run: 'showNews', once: true, after: 'plagueRumours',
    date: { year: 1347, season: 'Autumn', day: 9 },
    tension: 10,
    title: 'The pestilence at Marseille',
    chronicle: 'The pestilence came by sea to Marseille.',
    text: 'Galleys from the East have brought the sickness to Sicily, and now to the port of Marseille. People there ' +
      'fall ill with fever and black swellings, and most of them die within days.\n\nVillagers have started to ' +
      'avoid travellers on the roads.',
  },
  // The bloody flux: now and then in the warm months (about 1 year in 8),
  // more often with the war nearby (see EFFECTS). Any year.
  flux: {
    places: { ...everywhere(), africa: 1.5 },   // (more often in the heat)
    run: 'startOutbreak', seasons: ['Summer', 'Autumn'], chancePerDay: 0.006,
    disease: 'flux', firstSick: 1,
    title: 'The bloody flux',
    chronicle: {
      prehistory: 'The bloody sickness of the bowels came among us.',
      classical: 'The bloody flux in the village.',
      any: 'The bloody flux broke out in the village.',
    },
    text: '{Sick} {has|have} the bloody flux: cramps, fever, and blood in the stool. It spreads through dirty hands ' +
      'and fouled water to those who live close by.\n\nThe sick cannot work. Most get better in a few days, but ' +
      'the weak may die.',
  },
  // St Anthony's fire (ergotism): after a bad, wet harvest, a mould grows on
  // the rye, and eating it poisons people. Only in a bad harvest year, while
  // there's rye in the stockpile (3% a day, not in summer, when the new
  // harvest is still in the fields). It doesn't spread. Throwing out the rye
  // ends it, but the rye is food (and seed). From 1095, when the Order of
  // Saint Anthony was founded in the Dauphiné to care for its victims (the
  // name came with it).
  //   throwAway, throwLabel, keepLabel: see startOutbreak
  ergotism: {
    places: { europe: 1 },
    run: 'startOutbreak', seasons: ['Autumn', 'Winter', 'Spring'], fromYear: 1095,
    harvest: 'bad', inStock: 'rye', chancePerDay: 0.03,
    disease: 'ergotism', firstSick: 2,
    title: 'Saint Anthony\'s fire',
    chronicle: 'Saint Anthony\'s fire struck the village, from the bad rye.',
    text: '{Sick} {has|have} burning, tingling hands and feet, and visions in the night. The priest calls it Saint ' +
      'Anthony\'s fire. The old women blame the black, swollen grains in this year\'s wet rye.\n\nIt does not ' +
      'spread from one person to another, but more will fall ill as long as the village eats that rye.',
    throwAway: 'rye', throwLabel: 'Burn the rye', keepLabel: 'Keep the rye',
  },
  // The Black Death reaches France: from Marseille (November 1347) it spread
  // through the whole kingdom in 1348. A one-off on the timeline.
  // An outbreak (startOutbreak in sickness.js) also needs:
  //   disease:   a key of DISEASES
  //   firstSick: how many villagers catch it at the start
  //   title, text: the banner ({Sick}, {has|have}: see outbreakText in sickness.js)
  blackDeath: {
    // (China and Africa: pestilenceChina and pestilenceAfrica in events-middle-ages.js.
    // It never reached the Americas or the Pacific.)
    places: { europe: 1 },
    run: 'startOutbreak',
    date: { year: 1348, season: 'Summer', day: 5 }, once: true,
    disease: 'plague', firstSick: 1,
    spirit: 'plagueScarred',   // (for 40 years: two generations remember it)
    lesson: 'plagueLessons',
    tension: 40,
    title: 'The Black Death',
    chronicle: 'The great pestilence came to the village.',
    text: 'For months, travellers have told of a great pestilence in the ports of the south. Now it has reached the ' +
      'village: {sick} {has|have} fallen sick with fever and dark swellings.\n\nIt spreads to those who stay close ' +
      'to the sick. The sick cannot work, and many of them will die.',
  },
};
