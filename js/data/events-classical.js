// data/events-classical.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Classical era: Roman Gaul (58 BC - 476 AD).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means. Years BC are negative: -58 is 58 BC.

Object.assign(EFFECTS, {
  // Refusing the Roman tax collector (see EVENTS.tributum).
  defiedRome: {
    name: 'Defied the tax collector', chance: { raid: 2 },
    endNote: 'The tax collector seems to have forgotten the village.',
  },
  // A great pestilence in the Empire (see EVENTS.romanPestilence, which only
  // happens while this lasts). Started by the news of the Antonine plague
  // (165-180) and the plague of Cyprian (249-262).
  pestilence: {
    name: 'Pestilence in the Empire', chance: { romanPestilence: 3 },
    text: 'While it lasts, the pestilence may reach the village. Those who have had it and lived ' +
      'will not catch it again.',
    endNote: 'The pestilence seems to have passed the village by.',
  },
  // Maternus's deserters plundering Gaul (186-187).
  deserters: {
    name: 'Deserters in the country', chance: { raid: 3 }, raiders: 'Maternus\'s deserters',
    text: 'While they are near, raids are three times as likely.',
    endNote: 'The deserters have moved on.',
  },
  // Raids from across the Rhine in the troubled years of the third and
  // fourth centuries.
  barbarians: {
    name: 'Raiders from across the Rhine', chance: { raid: 3 }, raiders: 'Franks and Alamanni',
    text: 'While the war bands are about, raids are three times as likely.',
    endNote: 'The war bands have gone back across the Rhine, for now.',
  },
  // A great invasion: 275-276, 406-409, Attila in 451.
  invasion: {
    name: 'An invasion', chance: { raid: 4 }, raiders: 'Barbarian war bands',
    text: 'While the invaders are in the country, raids are four times as likely.',
    endNote: 'The invaders have moved on.',
  },
});

Object.assign(EVENTS, {
  // ----- ROMAN GAUL -----
  // The tribute: the Roman land tax, from Augustus's census of Gaul (27 BC)
  // to the end of the Empire in the West, paid in grain once a year.
  tributum: {
    places: { europe: 1 },
    run: 'demandDues', seasons: ['Autumn'], day: 4, fromYear: -27, toYear: 476,
    take: { crops: 0.1 },
    title: 'The tax collector',
    text: 'The tax collector has come from the town with a clerk and two soldiers. Every field in the village is ' +
      'written down in the census, and Rome wants its share of the harvest: one measure in ten.',
    pay: 'Pay the tax', refuse: 'Hide the grain',
    refuseText: 'Hiding the grain keeps it, but the collector will not forget: raids twice as likely for 20 days.',
    refuseEffect: 'defiedRome', refuseEffectDays: 20,
    nothing: 'He searches the granaries, finds nothing worth taking, and writes the village down as poor.',
  },
  // The pestilence: only while the pestilence effect is on (it makes this 3%
  // a day; there's no chance without it). Probably smallpox.
  romanPestilence: {
    places: { europe: 1 },
    run: 'startOutbreak', effects: ['pestilence'], seasons: ['Spring', 'Summer', 'Autumn'],
    chancePerDay: 0.01, disease: 'smallpox', firstSick: 1,
    title: 'The pestilence',
    text: 'One of your people burns with fever, and now red spots are coming out on the face and hands. ' +
      'It is the pestilence the travelers spoke of.\n\nIt passes easily to those close by. Those who have had it ' +
      'and lived are safe from it.',
  },

  // Caesar's war in Gaul (58-51 BC): it begins with the Helvetii on the move
  // (spring 58 BC)...
  caesarInGaul: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: -58, season: 'Spring', day: 3 },
    memory: 'badNews', about: 'the Romans in Gaul',
    title: 'The Romans are coming',
    text: 'A Roman governor, Julius Caesar, has marched north out of the Province with his legions. He says he has ' +
      'come to stop the Helvetii, who are moving west with all their people, and to protect Rome\'s friends in Gaul.\n\n' +
      'The old men say that when Rome comes to protect you, it stays.',
  },
  // ...and is decided at Alesia (autumn 52 BC), where Vercingetorix surrenders.
  alesia: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: -52, season: 'Autumn', day: 3 },
    memory: 'badNews', about: 'Alesia',
    title: 'Alesia has fallen',
    text: 'All of Gaul rose this year behind Vercingetorix, the young chief of the Arverni. Now it is over. ' +
      'Caesar shut him up in Alesia, beat off the great army that came to save him, and Vercingetorix has ' +
      'ridden out and laid his arms at Caesar\'s feet.\n\nGaul belongs to Rome.',
  },
  // The war comes close in Caesar's war (58-51 BC). The same warNearby
  // effect as in the Middle Ages.
  romanWar: {
    places: { europe: 1 },
    run: 'showNews', years: [[-58, -51]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['warNearby', 'armyNearby'],
    title: 'Legions in the country',
    text: 'The legions are in the country, burning the farms of those who will not submit and taking grain ' +
      'and cattle for the army. A whole village a day\'s walk away has been sold as slaves.',
    effect: 'warNearby', effectDays: 40,
  },
  // The Antonine plague (from 165-166): brought back by the army from the
  // war in the East, it spread across the whole Empire.
  antoninePlague: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 166, season: 'Autumn', day: 2 },
    title: 'A pestilence from the East',
    text: 'The legions have come back from their war in Parthia, and they have brought something with them: ' +
      'a pestilence, with fever and red sores, that is killing soldiers and townspeople by the thousand. ' +
      'It is in Rome, and travelers say it is coming north up the Rhône.',
    effect: 'pestilence', effectDays: 40,
  },
  // The martyrs of Lyon (177): Christians killed in the amphitheatre,
  // among them the slave girl Blandina.
  martyrsLyon: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 177, season: 'Summer', day: 1 },
    title: 'The Christians of Lyon',
    text: 'At Lyon, the crowd has turned on the Christians, the followers of a Jew executed in the East, who will ' +
      'not sacrifice to the gods. Dozens have been thrown to the beasts in the amphitheatre, among them their old ' +
      'bishop and a slave girl named Blandina, who would not give in however they tortured her.\n\n' +
      'In the village, people shrug. They have never met a Christian.',
  },
  // The war of the deserters (186-187): Maternus, a soldier, leads bands of
  // deserters and outlaws in plundering Gaul. A few times in those years.
  desertersCome: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 186, toYear: 187,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03, notDuring: ['deserters'],
    title: 'Maternus\'s deserters',
    text: 'A soldier called Maternus has gathered a band of deserters and runaway slaves, and they are plundering ' +
      'Gaul: villas, farms, even towns. The governors seem unable to catch them.',
    effect: 'deserters', effectDays: 40,
  },
  // The plague of Cyprian (249-262), named after the Bishop of Carthage
  // who described it.
  plagueCyprian: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 252, season: 'Summer', day: 2 },
    title: 'Pestilence again',
    text: 'Another pestilence is moving through the Empire, from Africa to the Rhine. In some towns, they say, ' +
      'half the people are dead, and there are not enough living to bury them.',
    effect: 'pestilence', effectDays: 40,
  },
  // Raids from across the Rhine in the crisis of the third century
  // (253-276) and in the 350s. A few times in those years.
  barbariansCome: {
    places: { europe: 1 },
    run: 'showNews', years: [[253, 276], [352, 357]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['barbarians', 'invasion'],
    title: 'War bands from across the Rhine',
    text: 'War bands of Franks and Alamanni have crossed the Rhine while the legions are away fighting each other. ' +
      'They are burning villas and carrying off people and cattle. People are burying their money and moving ' +
      'into the walled towns.',
    effect: 'barbarians', effectDays: 40,
  },
  // Postumus, governor on the Rhine, makes himself emperor of the West (260):
  // the Gallic Empire, until 274.
  gallicEmpire: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 260, season: 'Autumn', day: 1 },
    title: 'An emperor of Gaul',
    text: 'The Emperor Valerian has been captured by the Persians, and the Empire is falling apart. Here in the ' +
      'West, the army on the Rhine has made its general, Postumus, emperor of Gaul, Spain and Britain.\n\n' +
      'At least, people say, he is an emperor who will stay and defend them.',
  },
  // The great invasion (275-276): after Aurelian's murder, Franks and
  // Alamanni sack some sixty towns of Gaul.
  greatInvasion: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 275, season: 'Autumn', day: 5 },
    memory: 'badNews', about: 'the invasion',
    title: 'The great invasion',
    text: 'The Emperor Aurelian has been murdered by his own officers, and the Franks and Alamanni have poured ' +
      'across the Rhine as never before. Town after town has been sacked and burned. Those left are building ' +
      'walls in a hurry, out of the stones of their own temples and tombs.',
    effect: 'invasion', effectDays: 40,
  },
  // The Edict of Milan (313): Constantine and Licinius allow Christianity.
  edictMilan: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 313, season: 'Spring', day: 3 },
    title: 'The Christians allowed',
    text: 'The emperors Constantine and Licinius have decreed that everyone may worship as they please, ' +
      'and the Christians are to have back what was taken from them. Constantine himself, they say, ' +
      'prays to the Christians\' god.',
  },
  // Julian beats the Alamanni at Strasbourg (August 357).
  julianStrasbourg: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 357, season: 'Summer', day: 8 },
    memory: 'goodNews', about: 'victory at Strasbourg',
    title: 'Victory at Strasbourg',
    text: 'The young Caesar Julian, with only thirteen thousand men, has beaten a great host of the Alamanni ' +
      'at Strasbourg, and taken their king prisoner. The raids from across the Rhine may be over for a while.',
  },
  // The Rhine crossing (31 December 406): Vandals, Alans and Suebi cross
  // the frozen Rhine and plunder Gaul for three years.
  rhineCrossing: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 406, season: 'Winter', day: 4 },
    memory: 'badNews', about: 'the Rhine crossing',
    title: 'The Rhine has been crossed',
    text: 'On the last night of the year, whole peoples crossed the frozen Rhine: Vandals, Alans and Suebi, ' +
      'with their wives, children and wagons. Mainz is sacked, Trier is burning, and there is no army to stop them.\n\n' +
      'A poet writes that all of Gaul is smoking like a single funeral pyre.',
    effect: 'invasion', effectDays: 40,
  },
  // The Visigoths are settled in Aquitaine by treaty (418).
  visigoths: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 418, season: 'Autumn', day: 2 },
    title: 'The Goths in Aquitaine',
    text: 'The Emperor has given the Visigoths land in Aquitaine to live on, as allies of Rome. Their king rules ' +
      'at Toulouse now. Landowners must give up a share of their estates to the newcomers.\n\n' +
      'Rome still rules Gaul, people say. But it is the Goths who have the swords.',
  },
  // Attila invades Gaul (451): Metz is sacked (7 April)...
  attila: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 451, season: 'Spring', day: 4 },
    memory: 'badNews', about: 'the Huns',
    title: 'The Huns',
    text: 'Attila, king of the Huns, has crossed the Rhine with a huge army of Huns, Ostrogoths and every people ' +
      'of the East. Metz has been burned, and its people killed in the streets. Paris is ready to flee, but a young ' +
      'woman called Genevieve tells them to stay and pray.',
    effect: 'invasion', effectDays: 20,
  },
  // ...and is stopped on the Catalaunian Plains (20 June 451) by Aetius,
  // the Romans and the Visigoths.
  catalaunianPlains: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 451, season: 'Summer', day: 3 },
    memory: 'goodNews', about: 'the Huns beaten',
    title: 'Attila beaten',
    text: 'On the Catalaunian Plains, the Roman general Aetius and the Visigoths have fought Attila from the afternoon ' +
      'until dark. The Visigoth king is dead, and the field is covered with bodies, but the Huns are going back east.',
  },
  // Refugees of the invasions (the same choice as in the Middle Ages).
  refugeesClassical: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['barbarians', 'invasion', 'deserters', 'warNearby'],
    toYear: 476, chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    text: '{name} has come down the road with a bundle and nothing else. Raiders burned the farm {she} lived on ' +
      'and drove off the animals, and {his} family is scattered, dead or carried off as slaves. {She} is {age} years old.\n\n' +
      'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
  },
});
