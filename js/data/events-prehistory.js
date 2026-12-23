// data/events-prehistory.js - part of Historia (see DESIGN.md for how the files fit together).
//  History before writing: the Bronze Age collapse (Europe), farmers moving
//  on in West Africa, and news of Persia in Egypt (Africa).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means. Years BC are negative: -1200 is 1200 BC.
//  (Asia and Africa have no part in the Bronze Age collapse: no news of it
//  could reach northern China or the Niger, and the Sahel had no Bronze Age.)

Object.assign(EFFECTS, {
  // The Bronze Age collapse (about 1200-1150 BC): the long trade routes
  // that brought tin and copper break down, tools can't be replaced, and
  // war bands roam.
  tradeRoutesFail: {
    name: 'No More Bronze', tension: 30, work: 1.15, chance: { raid: 2, merchants: 0 }, raiders: 'Wandering war bands',
    text: 'Without tin and copper, worn-out tools cannot be replaced, and war bands are wandering the land.',
    endNote: 'The village has learned to do without bronze, and the roads are a little safer.',
  },
});

Object.assign(EVENTS, {
  // The Bronze Age collapse: the palaces and cities of the eastern
  // Mediterranean burn (about 1200 BC), and the trade in metal across Europe
  // falters. Bronze came to Gaul by long trade routes, so half strength here.
  bronzeCollapse: {
    places: { europe: 0.5 },
    run: 'showNews', once: true,
    date: { year: -1200, season: 'Summer', day: 4 },
    memory: 'badNews', about: 'the traders gone',
    title: 'The traders stop coming',
    chronicle: 'No traders came up the river with tin and copper.',
    text: 'Traders used to come up the rivers every summer with tin and copper, and the smith made bronze from them ' +
      'for axes and sickles. This year nobody came. A stranger says that great cities far to the south-east have ' +
      'burned, and that whole peoples are on the move.',
    effect: 'tradeRoutesFail', effectDays: 80,
  },
  // While the hard times last, a family may want to leave and look for new
  // land elsewhere (they never come back).
  seekNewLand: {
    places: { europe: 0.5 },
    run: 'showChoice', effects: ['tradeRoutesFail'], people: 'families',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.04,
    title: 'Looking for new land',
    chronicle: 'A family spoke of leaving to find new land.',
    text: 'Times are hard, and there are armed strangers on the roads. One family wants to pack up and look for new ' +
      'land, far from the war bands.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'newLand', who: 'families', count: 1 }] },
      { label: 'Persuade them to stay (15 power)', needs: { power: 15 }, outcomes: [{ power: -15 }] },
    ],
  },
  // The Bantu expansion (from about 1000 BC): farming families from the
  // edge of West Africa clear new land to the south and east, generation
  // after generation. Now and then a family of the village wants to go too.
  newLandSouth: {
    places: { africa: 0.5 },
    run: 'showChoice', years: [[-1100, -501]], notFirstYear: true, people: 'families',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.006,
    title: 'New land to the south',
    chronicle: 'A family spoke of going south to clear new land.',
    text: 'All over West Africa, farming families are moving into the forests and valleys to the south and east to ' +
      'clear new fields. They bring their crops, their pots and their languages, and one day Bantu languages will ' +
      'be spoken across half of Africa.\n\nNow a family of your village wants to go too.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'newLand', who: 'families', count: 1 }] },
      { label: 'Persuade them to stay (15 power)', needs: { power: 15 }, outcomes: [{ power: -15 }] },
    ],
  },
  // Cambyses of Persia conquers Egypt (525 BC), and an army he sends into
  // the western desert is lost in a sandstorm (so Herodotus tells). Only
  // news here: no Persian soldier came near the Niger.
  persiaInEgypt: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: -525, season: 'Autumn', day: 3 },
    title: 'A king from the east',
    chronicle: 'Traders told of a king from the east who had conquered Egypt.',
    text: 'Traders who crossed the great desert say that a king from the far east, Cambyses of Persia, has conquered ' +
      'Egypt. They also say that he sent an army into the desert, and that it was buried in the sand.\n\nNobody ' +
      'here expects him to come this far.',
  },
});
