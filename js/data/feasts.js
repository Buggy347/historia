// data/feasts.js - part of Historia (see DESIGN.md for how the files fit together).
//  The feast days of each continent, and the numbers for gatherings (feasts
//  and funerals, see gathering.js). Added to EVENTS (data/events.js, loaded
//  before this file; Europe's Christian feasts are there). See events.js for
//  what each field means. All of them are run: 'showNews' with gather: true:
//  everyone gets the "feast" mood, and the village gathers.
//
//  Days: a season is 10 game days, so a game day stands for about 9 real
//  ones. Feasts that move from year to year get one fixed day, as Easter has.
//  Seasons are the calendar's (June is summer), also south of the equator.
//  "Guess" below: no source gives this feast (or its day, or its first year)
//  for this place and time. The rest is documented.

// ----- GATHERINGS -----
// from, to:   when it is, as a part of the day (0 = dawn, NIGHT.start = dusk)
// going, here: what a villager is doing, on the way (other code checks it) and there
const GATHERING = {
  kinds: {
    feast: { from: 0.35, to: NIGHT.start, going: 'Going to the feast', here: 'At the feast' },
    funeral: { from: 0.35, to: 0.55, going: 'Going to the funeral', here: 'At the funeral' },
  },
  least: 0.08,          // called later in the day: it needs at least this much of the day
  mood: [2, 8],         // a feast's extra mood for those who came: when hardly anyone did, and when all did
  mourningLeft: 0.5,    // after a funeral, this share of their mourning is left for those who came
  funeralEvery: 2,      // days from one funeral to the next, at least
  forgetAfter: 6,       // days after a burial, with no funeral held: it's too late for one
  wait: 1000,           // ms between two looks at whether it's over
  lookAgain: 4000,      // ms before someone who found no free tile (or no way there) tries again
  color: 0xf04f78,      // the gathering spot on the map
};

Object.assign(EVENTS, {

  // ----- EUROPE (France) -----
  // The solstices: passage tombs and circles of the time are lined up with
  // them (the feasts themselves are a guess).
  midwinterEU: {
    places: { europe: 1 }, eras: ['prehistory', 'prehistory'],
    run: 'showNews', gather: true, seasons: ['Winter'], day: 3,
    memory: 'feast', about: 'midwinter',
    title: 'Midwinter',
    chronicle: 'On the shortest day the people ate together, and called back the sun.',
    text: 'It is the shortest day of the year. From tomorrow the sun climbs again. The people share meat and beer, and ' +
      'tell the old stories.',
  },
  midsummerEU: {
    places: { europe: 1 }, eras: ['prehistory', 'prehistory'],
    run: 'showNews', gather: true, seasons: ['Summer'], day: 3,
    memory: 'feast', about: 'midsummer',
    title: 'Midsummer',
    chronicle: 'On the longest day the people danced until the sun went down.',
    text: 'It is the longest day of the year. The people light a fire and dance until the sun goes down.',
  },
  // The "three nights of Samonios" are on the Coligny calendar (2nd century).
  // Which season they fell in is disputed; early November follows its
  // likeness to the Irish Samhain (a guess). The years are a guess too.
  samonios: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 7, fromYear: -600, toYear: 380,
    memory: 'feast', about: 'the nights of Samonios',
    title: 'The nights of Samonios',
    chronicle: 'The three nights of Samonios were kept.',
    text: 'The three nights of Samonios have come. The herds are in, a new year begins, and the dead are said to be ' +
      'close. The village eats and drinks together.',
  },
  // The altar of the Three Gauls: the peoples of Gaul met there each 1
  // August from 12 BC (or 10 BC). Its last year is a guess.
  lugdunumFeast: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 7, fromYear: -12, toYear: 260,
    memory: 'feast', about: 'the feast of the Three Gauls',
    title: 'The feast of the Three Gauls',
    chronicle: 'The envoys of Gaul met at Lugdunum, and the village kept the day.',
    text: 'On the first of August the envoys of all Gaul meet at the great altar in Lugdunum, with games and speeches. ' +
      'The village keeps the day at home, with a feast of its own.',
  },
  // 17 December. In Gaul only once it was Roman; the pagan feasts were
  // forbidden in 391-392.
  saturnalia: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 2, fromYear: -50, toYear: 390,
    memory: 'feast', about: 'Saturnalia',
    title: 'Saturnalia',
    chronicle: 'Saturnalia was kept, with dice, wine and small gifts.',
    text: 'Io Saturnalia! For a few days nobody has to work. People throw dice, give each other candles and little ' +
      'figures of clay, and masters serve their slaves at table.',
  },
  // The law of 6 July 1880.
  bastilleDay: {
    places: { europe: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 5, fromYear: 1880,
    memory: 'feast', about: 'the 14th of July',
    title: 'The 14th of July',
    chronicle: 'The 14th of July was kept, with flags, a ball and fireworks.',
    text: 'It is the national holiday. Flags hang from the windows, the mayor gives a speech, and tonight there is ' +
      'dancing in the square.',
  },

  // ----- ASIA (northern China) -----
  // Offerings to ancestors are very old there; the feast's day is a guess.
  ancestorsFeast: {
    places: { asia: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 6, toYear: -105,
    memory: 'feast', about: 'the ancestors\' feast',
    title: 'The ancestors\' feast',
    chronicle: 'The new millet was offered to the ancestors.',
    text: 'The millet is in. The first bowl is set out for the ancestors, and then the living sit down to eat.',
  },
  // From the calendar of 104 BC, which fixed the first month of the year.
  lunarNewYear: {
    places: { asia: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 8, fromYear: -104,
    memory: 'feast', about: 'the New Year',
    title: 'The New Year',
    chronicle: 'The New Year was welcomed, and the old one sent off.',
    text: 'The first new moon of the year has come. Houses are swept, the ancestors get their offerings, and families ' +
      'eat together.',
  },
  // Sweeping the graves became an official custom under the Tang (an edict of 732).
  qingming: {
    places: { asia: 1 },
    run: 'showNews', gather: true, seasons: ['Spring'], day: 4, fromYear: 732,
    memory: 'feast', about: 'Qingming',
    title: 'Qingming',
    chronicle: 'At Qingming the graves were swept.',
    text: 'It is Qingming, the time of clear and bright weather. The graves of the family are swept, food is set out for ' +
      'the dead, and afterwards the living picnic in the spring sun.',
  },
  // The fifth day of the fifth month: kept under the Han (the first year is a guess).
  dragonBoat: {
    places: { asia: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 2, fromYear: 100,
    memory: 'feast', about: 'the Double Fifth',
    title: 'The Double Fifth',
    chronicle: 'The Double Fifth was kept, against sickness and bad luck.',
    text: 'It is the fifth day of the fifth month. Mugwort hangs over the doors to keep sickness out, people eat rice ' +
      'and millet wrapped in leaves, and in the south they race dragon boats.',
  },
  // A great feast from the Song on (960).
  midAutumn: {
    places: { asia: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 3, fromYear: 960,
    memory: 'feast', about: 'Mid-Autumn',
    title: 'Mid-Autumn',
    chronicle: 'The village sat up late under the Mid-Autumn moon.',
    text: 'The moon is at its roundest and the harvest is coming in. Families sit outside together, eat and drink, and ' +
      'look at the moon.',
  },

  // ----- AFRICA (the Sahel) -----
  // Feasts around sowing and harvest are widely known there from later
  // times; that they are this old, and their days, are guesses.
  sowingFeastAF: {
    places: { africa: 1 },
    run: 'showNews', gather: true, seasons: ['Spring'], day: 9,
    memory: 'feast', about: 'the sowing feast',
    title: 'The sowing feast',
    chronicle: 'Before the rains the village feasted, and asked for a good sowing.',
    text: 'The first rains are close. Before the millet is sown, the village shares a meal, drums and dances, and asks ' +
      'for a good year.',
  },
  harvestFeastAF: {
    places: { africa: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 5,
    memory: 'feast', about: 'the millet harvest',
    title: 'The millet harvest',
    chronicle: 'The first new millet was eaten together, with drums.',
    text: 'The millet is ripe. Nobody eats of the new grain alone: the first of it is cooked for the whole village, and ' +
      'the drums go on until dark.',
  },
  // Ibn Battuta saw both feasts at the court of Mali in 1352-53. The Muslim
  // year is 11 days shorter than ours, so they move through all the seasons;
  // here they stay about where they fell in that winter. 1300: a guess for
  // when villages kept them, and not only the towns and the court.
  endOfRamadan: {
    places: { africa: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 8, fromYear: 1300,
    memory: 'feast', about: 'the end of Ramadan',
    title: 'The end of Ramadan',
    chronicle: 'The new moon was seen, and the fast of Ramadan was over.',
    text: 'The new moon has been seen, and the month of fasting is over. Everyone puts on their best white clothes, prays ' +
      'together, and eats by daylight again.',
  },
  tabaski: {
    places: { africa: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 6, fromYear: 1300,
    memory: 'feast', about: 'Tabaski',
    title: 'Tabaski',
    chronicle: 'Tabaski was kept, and the meat shared with the poor.',
    text: 'It is Tabaski, the feast of the sacrifice. After the prayer rams are killed, as Abraham did, and the meat is ' +
      'shared with neighbours and the poor.',
  },

  // ----- NORTH AMERICA (the eastern woodlands) -----
  // The yearly ceremonies of the Haudenosaunee and their neighbours. How
  // old each one is, is a guess; Green Corn came with maize (900), and the
  // thanks for all three sisters with the beans (1300).
  midwinterNA: {
    places: { northAmerica: 1 }, eras: ['prehistory', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Winter'], day: 6,
    memory: 'feast', about: 'Midwinter',
    title: 'Midwinter',
    chronicle: 'At Midwinter the ashes were stirred, and the year began again.',
    text: 'The Seven Dancers stand high in the night sky, and the new moon has come: the year begins again. The people ' +
      'stir the ashes of their fires, give thanks, and tell their dreams.',
  },
  strawberryFeast: {
    places: { northAmerica: 1 }, eras: ['prehistory', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Summer'], day: 2,
    memory: 'feast', about: 'the strawberry feast',
    title: 'The strawberry feast',
    chronicle: 'The first strawberries were shared, with thanks.',
    text: 'The strawberries are red, the first fruit of the year. The people give thanks, and everyone drinks their juice.',
  },
  greenCorn: {
    places: { northAmerica: 1 }, eras: ['medieval', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Summer'], day: 8, fromYear: 900,
    memory: 'feast', about: 'the Green Corn',
    title: 'The Green Corn',
    chronicle: 'The Green Corn was kept: the fires were lit anew, and old quarrels dropped.',
    text: 'The first maize can be eaten. Nobody has touched it until today. Fires are lit anew, old quarrels are ' +
      'forgiven, and the people dance.',
  },
  harvestFeastNA: {
    places: { northAmerica: 1 }, eras: ['medieval', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 5, fromYear: 1300,
    memory: 'feast', about: 'the harvest thanksgiving',
    title: 'The harvest thanksgiving',
    chronicle: 'Thanks were given for the maize, the beans and the squash.',
    text: 'The maize, the beans and the squash are in. The people give thanks to the three sisters, who feed them.',
  },
  independenceDayNA: {
    places: { northAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 4, fromYear: 1777,
    memory: 'feast', about: 'Independence Day',
    title: 'Independence Day',
    chronicle: 'The Fourth of July was kept, with speeches and gunfire.',
    text: 'It is the Fourth of July. Someone reads the Declaration aloud, guns are fired into the air, and there is a ' +
      'picnic for everyone.',
  },
  // A national day from Lincoln's proclamation of 1863 (the last Thursday of November).
  thanksgivingNA: {
    places: { northAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 10, fromYear: 1863,
    memory: 'feast', about: 'Thanksgiving',
    title: 'Thanksgiving',
    chronicle: 'Thanksgiving was kept as a day of rest and plenty.',
    text: 'The President has asked the whole country to keep a day of thanks. The harvest is in, and there is a long table ' +
      'with room for everyone.',
  },

  // ----- SOUTH AMERICA (an Andean valley) -----
  // Before the Inca: many Andean sites follow the sun, but the feasts are a guess.
  solsticeFeastSA: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 3, toYear: 1437,
    memory: 'feast', about: 'the turning of the sun',
    title: 'The turning of the sun',
    chronicle: 'The sun stood still, and the people feasted until it turned back.',
    text: 'The sun has gone as far as it goes. The people light fires, drink maize beer, and ask it to come back.',
  },
  maizeFeastSA: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Spring'], day: 7, toYear: 1531,
    memory: 'feast', about: 'the maize harvest',
    title: 'The maize harvest',
    chronicle: 'The maize was brought home with songs.',
    text: 'The maize is dry and ready. It is carried home from the terraces with songs, and the best cobs are kept and ' +
      'honoured all year.',
  },
  // The Inca feast of the sun (June). The last with an Inca ruling was in
  // 1535; the viceroy forbade it in 1572. 1438: a guess for this valley.
  intiRaymi: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 3, fromYear: 1438, toYear: 1535,
    memory: 'feast', about: 'Inti Raymi',
    title: 'Inti Raymi',
    chronicle: 'Inti Raymi was kept, for the Sun, father of the Inca.',
    text: 'It is Inti Raymi, the feast of the Sun. In Cuzco the Inca himself lifts a golden cup to the rising sun. Here ' +
      'too the people wait for it, barefoot, and then they drink.',
  },
  // The Inca feast of December, when noble boys became men.
  capacRaymi: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 3, fromYear: 1438, toYear: 1532,
    memory: 'feast', about: 'Capac Raymi',
    title: 'Capac Raymi',
    chronicle: 'Capac Raymi was kept, and the boys had their ears pierced.',
    text: 'It is Capac Raymi, the great feast of the year. The boys of the Inca nobles become men, and every village ' +
      'dances and drinks.',
  },
  // Kept in Cuzco from about 1550. It moves (May to June); the second day of
  // summer keeps it off the harvest's day.
  corpusChristiSA: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 2, fromYear: 1550,
    memory: 'feast', about: 'Corpus Christi',
    title: 'Corpus Christi',
    chronicle: 'At Corpus Christi the saints were carried through the village.',
    text: 'It is Corpus Christi. The saints are carried round the village on people\'s shoulders, dressed in their finest. ' +
      'The old ones say that once it was the Inca\'s mummies.',
  },
  // Before Lent (February). Its first year here is a guess.
  carnivalSA: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Winter'], day: 9, fromYear: 1550,
    memory: 'feast', about: 'Carnival',
    title: 'Carnival',
    chronicle: 'Carnival was danced, and everyone was soaked.',
    text: 'It is Carnival, the last days before Lent. People dance in a long line through the fields and throw water and ' +
      'flour at each other.',
  },
  // Independence was proclaimed on 28 July 1821; kept from the next year on (a guess).
  fiestasPatrias: {
    places: { southAmerica: 1 },
    run: 'showNews', gather: true, seasons: ['Summer'], day: 7, fromYear: 1822,
    memory: 'feast', about: 'the 28th of July',
    title: 'The 28th of July',
    chronicle: 'The 28th of July was kept, for free Peru.',
    text: 'On this day General San Martín proclaimed that Peru was free. There are red and white flags, music, and roast ' +
      'meat for everyone.',
  },

  // ----- OCEANIA (Pacific islands) -----
  // Offerings of first fruits are known all over the Pacific (as in Tonga);
  // this early, and on this day, a guess.
  firstFruits: {
    places: { oceania: 1 }, eras: ['prehistory', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 5,
    memory: 'feast', about: 'the first fruits',
    title: 'The first fruits',
    chronicle: 'The first of the gardens was offered, and then everyone ate.',
    text: 'The gardens are ready. The first roots are given to the spirits and the elders, and then the earth ovens are ' +
      'opened for everyone.',
  },
  // The two halves of the Tahitian year: the Pleiades come up at dusk in
  // November (plenty), and go down with the sun in May (scarcity).
  pleiadesRise: {
    places: { oceania: 1 }, eras: ['medieval', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Autumn'], day: 9,
    memory: 'feast', about: 'the rising of the Pleiades',
    title: 'The Pleiades rise',
    chronicle: 'The Pleiades rose at dusk, and the season of plenty began.',
    text: 'At dusk the Pleiades came up out of the sea. The season of plenty begins: breadfruit and fish for everyone, ' +
      'games and dances.',
  },
  pleiadesSet: {
    places: { oceania: 1 }, eras: ['medieval', 'earlyModern'],
    run: 'showNews', gather: true, seasons: ['Spring'], day: 9,
    memory: 'feast', about: 'the setting of the Pleiades',
    title: 'The Pleiades set',
    chronicle: 'The Pleiades went down with the sun, and the lean season began.',
    text: 'The Pleiades have gone down with the sun, and will not be seen again for a while. The lean season begins. The ' +
      'village feasts once more on what is left of the plenty.',
  },
  // With the colonies and the missions.
  christmasOC: {
    places: { oceania: 1 }, eras: ['modern', 'modern'],
    run: 'showNews', gather: true, seasons: ['Winter'], day: 3,
    memory: 'feast', about: 'Christmas',
    title: 'Christmas',
    chronicle: 'Christmas was kept, far from any snow.',
    text: 'It is Christmas, in the heat of the year. Hymns are sung with the doors wide open, and dinner is eaten in the ' +
      'shade.',
  },
});
