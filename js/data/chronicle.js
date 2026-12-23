// data/chronicle.js - part of Historia (see DESIGN.md for how the files fit together).
//  How the chronicle is written (see chronicle.js): a voice for each era
//  (how its chronicler dates an entry), and the chronicler's words for the
//  moments the code writes down (births, deaths, raids...). Events write
//  their own words: the "chronicle" of their entry in EVENTS.
//
//  A text here (or an event's "chronicle") is one sentence, in one of three
//  forms:
//    'A text.'                                     the same in every era
//    { medieval: 'A text.', any: 'Another.' }      by era (a key of ERAS; any: the rest)
//    { medieval: { europe: '...', any: '...' } }   and within an era, by place
//  {name} and the like are filled in by the code; {village} always works.
//  The line starts with a capital: after an opening that ends in a comma
//  ("In the year of Our Lord 1348, in summer, ...") its first word is made
//  small if it's one of CHRONICLE_LOWER (so names keep their capital).

// Each era's chronicler: "date" is the short date of the Chronicle panel,
// "opening" begins the full sentence (Copy). places: a place's own.
// {year} = 1348 or 52 BC, {fullYear} = 1348 AD or 52 BC, {season} =
// summer, {Season} = Summer, {nth} = 3rd (the village's 3rd year), {village}.
const CHRONICLE_VOICES = {
  // Told, not written: years are counted from the founding.
  prehistory: { date: '{nth} {season}', opening: 'In the {nth} {season} of {village}, ' },
  // Annals: the year, then what happened, in few words.
  classical: { date: '{fullYear}, {season}', opening: '{fullYear}, {season}. ' },
  // A monk's annals.
  medieval: {
    date: '{year}, {season}', opening: 'In the year {year}, in {season}, ',
    places: { europe: { date: 'A.D. {year}, {season}', opening: 'In the year of Our Lord {year}, in {season}, ' } },
  },
  // The parish register.
  earlyModern: {
    date: '{year}, {season}', opening: '{year}, {season}. ',
    places: { europe: { date: 'Anno {year}, {season}', opening: 'Anno {year}, {season}. ' } },
  },
  // A journal.
  modern: { date: '{Season} {year}', opening: '{Season} {year}. ' },
};

// First words made small after an opening that ends in a comma.
const CHRONICLE_LOWER = ['a', 'an', 'the', 'there', 'this', 'it', 'in', 'on', 'at', 'by', 'from', 'after', 'with',
  'our', 'we', 'all', 'many', 'some', 'no', 'one', 'two', 'every', 'word', 'news', 'raiders', 'strangers',
  'soldiers', 'armed', 'pagan', 'plague', 'pestilence', 'hunger', 'merchants', 'traders', 'peace', 'wandering',
  'families', 'talk', 'calls', 'here', 'died', 'born', 'baptised', 'married', 'decreed', 'new'];

// The chronicler's words for moments the code writes down. Each one's
// {values} are listed with it.
const CHRONICLE_LINES = {
  // {animals}: the kind, "red deer" (the last one here was hunted, see killAnimal)
  huntedOut: {
    prehistory: 'The hunters killed the last of the {animals}. The land is quieter now.',
    medieval: 'In this season the last of the {animals} near {village} was taken.',
    any: 'The last of the {animals} near {village} was hunted down.',
  },
  // {names}: the first villagers
  founded: {
    prehistory: '{names} lit the first hearth at {village}.',
    classical: '{village} founded by {names}.',
    medieval: { europe: 'The village of {village} was founded by {names}, with God\'s help.',
      any: 'The village of {village} was founded by {names}.' },
    earlyModern: 'The village of {village} settled by {names}.',
    modern: '{names} founded {village}.',
  },
  begins: {
    prehistory: 'Here begins what the old ones remember.',
    any: 'Here the chronicle begins. What came before, nobody wrote down.',
  },
  // {child}, {parents} ("Ada and Bram"), {son} (son or daughter)
  born: {
    prehistory: 'A child came to {parents}: {child}.',
    classical: 'Born to {parents}: {child}.',
    medieval: 'A {son} was born to {parents}: {child}.',
    earlyModern: { europe: 'Baptised: {child}, {son} of {parents}.', any: 'Born: {child}, {son} of {parents}.' },
    modern: '{child} born to {parents}.',
  },
  // {name}, {cause}, {age}, {his}
  died: {
    prehistory: '{name} went to the ancestors, taken by {cause}. {He} had seen {age} summers.',
    classical: 'Died: {name}, of {cause}, aged {age}.',
    medieval: { europe: '{name} died of {cause}, aged {age}. God rest {his} soul.', any: '{name} died of {cause}, aged {age}.' },
    earlyModern: 'Died: {name}, {age} years, of {cause}.',
    modern: '{name} died of {cause}, aged {age}.',
  },
  villageGone: {
    prehistory: 'The last hearth of {village} went cold.',
    any: 'The last villager of {village} died, and the village stood empty.',
  },
  // {names}: a gathering for the newly buried (see gathering.js)
  funeral: {
    prehistory: 'The people sang for {names}, and let them go.',
    classical: 'The funeral rites were held for {names}.',
    medieval: { europe: 'All prayed together for {names}.', any: 'The village mourned {names} together.' },
    earlyModern: { europe: 'All prayed together for {names}.', any: 'The village mourned {names} together.' },
    any: 'A funeral was held for {names}.',
  },
  // {name}
  grownUp: {
    prehistory: '{name} was counted among the grown.',
    any: '{name} came of age.',
  },
  // {a}, {b}
  couple: {
    prehistory: '{a} and {b} came together.',
    classical: '{a} and {b} joined.',
    medieval: { europe: '{a} and {b} were betrothed.', any: '{a} and {b} came together.' },
    earlyModern: { europe: 'Married: {a} and {b}.', any: '{a} and {b} married.' },
    modern: '{a} and {b} married.',
  },
  // {name}
  joins: {
    prehistory: '{name} joined the people of {village}.',
    any: '{name} settled in {village}.',
  },
  cameBack: '{name} came home.',
  // Guests (see quests.js): {name}
  guestIn: '{name} was given a roof and a place by the fire.',
  guestOut: '{name} was sent away before the promised time.',
  // Prisoners (see prisoners.js): {name}
  captured: {
    prehistory: 'One of the strangers, {name}, was carried in alive, and held.',
    any: 'A raider, {name}, was taken alive and locked up.',
  },
  prisonerJoins: {
    prehistory: '{name}, who came to rob us, sat down at our fires.',
    any: '{name}, once a raider, became one of {village}.',
  },
  letGo: '{name} was set free, and went their way.',
  escaped: '{name} broke out and ran.',
  // {name}, {with} (", taking Bram and Cora" or nothing)
  left: {
    prehistory: '{name} turned away from our fires{with}, and did not come back.',
    any: '{name} left the village in anger{with}, and did not come back.',
  },
  // Villagers away (see AWAY in data/events.js; going away is each kind's own
  // "chronicle"): {name}
  diedAway: '{name} died far from home.',
  childLost: 'The child she carried was lost with her.',   // (added when a mother-to-be dies)
  stayedAway: '{name} stayed in a far land and never came home.',
  // {thing}: "stone wall"
  firstBuilt: {
    prehistory: 'We raised our first {thing}.',
    medieval: { europe: 'The first {thing} was raised in {village}.', any: 'The first {thing} was built.' },
    any: 'The first {thing} was built.',
  },
  // {name}, {tech}
  research: {
    prehistory: '{name} found the way of {tech}.',
    medieval: '{name} mastered {tech}.',
    any: '{name} worked out {tech}.',
  },
  // Raids (the start is EVENTS.raid's "chronicle"): {killed}
  raidBeaten: {
    prehistory: 'We drove the strangers off. {killed} of them fell.',
    any: 'The raiders were driven off, and {killed} of them lay dead.',
  },
  // (none killed, some lying wounded) {fallen}
  raidFelled: {
    prehistory: 'We drove the strangers off. {fallen} of them lay wounded.',
    any: 'The raiders were driven off, and {fallen} of them lay wounded.',
  },
  raidGone: {
    prehistory: 'The strangers went away with what they could carry.',
    any: 'The raiders went away with what they could carry.',
  },
  raidTurnedBack: '{who} found no way in, and turned back.',   // (one seen coming from a watchtower)
  // (added to raidBeaten or raidGone) {names}, {was}
  carriedOff: '{names} {was} carried off.',
  // Fires (see blaze.js; lightning has its own words in EVENTS)
  fireStarts: {
    prehistory: 'The fire got out of its ring and spread.',
    any: 'A fire broke out in {village}.',
  },
  fireEnds: {
    prehistory: 'We put out the fire, but it had burned much.',
    any: 'The fire was put out, but it had done much harm.',
  },
  // The first day of winter killed crops in the fields (see growCrops)
  frost: {
    prehistory: 'The cold came down, and took what still stood in our fields.',
    any: 'The frost killed the crops still standing in the fields.',
  },
  // ...or, where it's the dry season that ends the growing, the crops not ripe yet
  drought: {
    prehistory: 'The rains ended, and what was still green in our fields withered.',
    any: 'The rains ended, and the crops that were not yet ripe withered.',
  },
  // Food that spoiled in the season just past (see noteSpoiled): {season}
  spoiled: {
    prehistory: 'Much of our food went bad that {season}.',
    any: 'Much food spoiled in the stores that {season}.',
  },
  // The village: {policy}
  policy: {
    prehistory: 'The elders made a new custom: {policy}.',
    classical: 'Decreed: {policy}.',
    medieval: 'It was ordained: {policy}.',
    earlyModern: 'By order: {policy}.',
    modern: 'New policy: {policy}.',
  },
  policyEnds: '{policy} came to an end.',
  // {spirit}
  spirit: 'The village took on a new spirit: {spirit}.',
  spiritFades: 'The spirit of the village changed: no longer {spirit}.',
  // {name}, {title} ("chief")
  leaderGone: '{name} no longer led the village.',
  succession: 'The village had to choose a new {title}.',
  leader: {
    prehistory: '{name} became {title} of the people.',
    any: '{name} became {title}.',
  },
  // {ideology}
  upheaval: 'In the unrest, the old order was thrown off: the village turned to {ideology}.',
  callsFor: 'Many called for {ideology}.',
  ideology: 'The village turned to a new order: {ideology}.',
  putDown: 'The calls for {ideology} were put down.',
  promoted: 'Talk of {ideology} was encouraged.',
  strike: {
    prehistory: 'The people would not work.',
    any: 'The villagers laid down their tools.',
  },
};

// A text in one of the forms above, for this era and place ('' if none).
function voiceText(text, era, place) {
  let t = text;
  if (t && typeof t === 'object') t = t[era] !== undefined ? t[era] : t.any;
  if (t && typeof t === 'object') t = t[place] !== undefined ? t[place] : t.any;
  return typeof t === 'string' ? t : '';
}

// The line's first word made small if it's one of CHRONICLE_LOWER.
function lowerStart(line) {
  const first = String(line).split(/[\s,.:;]/)[0];
  return CHRONICLE_LOWER.includes(first.toLowerCase()) ? first.toLowerCase() + line.slice(first.length) : line;
}

// 1st, 2nd, 3rd, 4th... 11th, 12th, 13th, 21st.
function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const end = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th';
  return n + end;
}
