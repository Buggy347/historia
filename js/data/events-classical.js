// data/events-classical.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Classical era: Roman Gaul (218 BC - 476 AD), the plagues
//  of Han China, and the steppe peoples in northern China (304-439).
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
    text: 'Deserters from the legions roam the country in bands, robbing farms and villages as they go.',
    endNote: 'The deserters have moved on.',
  },
  // Raids from across the Rhine in the troubled years of the third and
  // fourth centuries.
  barbarians: {
    name: 'Raiders from across the Rhine', chance: { raid: 3 }, raiders: 'Franks and Alamanni',
    text: 'War bands have crossed the Rhine, and they are burning and looting their way through the country.',
    endNote: 'The war bands have gone back across the Rhine, for now.',
  },
  // A great invasion: 275-276, 406-409, Attila in 451.
  invasion: {
    name: 'An invasion', chance: { raid: 4 }, raiders: 'Barbarian war bands',
    text: 'The invaders are in the country. Smoke rises from burned farms on every side.',
    endNote: 'The invaders have moved on.',
  },
  // Northern China overrun by the peoples of the steppe (304-439): the
  // Sixteen Kingdoms.
  steppeWars: {
    name: 'Horsemen from the steppe', chance: { raid: 3 }, raiders: 'Horsemen from the steppe',
    text: 'Horsemen from the steppe are in the country, and they take what they want.',
    endNote: 'The horsemen have ridden away, for now.',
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
    chronicle: 'The tax collector came for Rome\'s share.',
    text: 'The tax collector has come from the town with a clerk and two soldiers. Every field in the village is ' +
      'written down in the census, and Rome wants its share of the harvest: one measure in ten.',
    pay: 'Pay the tax', refuse: 'Hide the grain',
    refuseText: 'Hiding the grain keeps it, but the collector will not forget.',
    refuseEffect: 'defiedRome', refuseEffectDays: 20,
    nothing: 'He searches the granaries, finds nothing worth taking, and writes the village down as poor.',
  },
  // The pestilence: only while the pestilence effect is on (it makes this 3%
  // a day; there's no chance without it). Probably smallpox.
  romanPestilence: {
    places: { europe: 1, asia: 1 },   // (the Han empire too: see hanPestilence)
    run: 'startOutbreak', effects: ['pestilence'], seasons: ['Spring', 'Summer', 'Autumn'],
    lesson: 'plagueLessons',
    chancePerDay: 0.01, disease: 'smallpox', firstSick: 1,
    title: 'The pestilence',
    chronicle: 'Pestilence in the village.',
    text: '{Sick} {burns|burn} with fever, and now red spots are coming out on the face and hands. ' +
      'It is the pestilence the travelers spoke of.\n\nIt passes easily to those close by. Those who have had it ' +
      'and lived are safe from it.',
  },

  // ----- THE SECOND PUNIC WAR -----
  // Hannibal crosses southern Gaul on his way to Italy (autumn 218 BC): he
  // crosses the Rhône with his elephants, buying his way through the tribes
  // with silver where he can.
  hannibal: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: -218, season: 'Autumn', day: 1 },
    title: 'Hannibal\'s elephants',
    chronicle: 'Hannibal of Carthage crossed Gaul with his army and elephants.',
    text: 'An army from Carthage, in Africa, has crossed the mountains from Spain and is marching across the south ' +
      'of Gaul towards Italy, to make war on Rome: tens of thousands of men, horses, and even elephants, great grey ' +
      'beasts as tall as a house. Its general, Hannibal, pays the tribes in silver to let him pass, and fights ' +
      'those who will not.',
    effect: 'armyNearby', effectDays: 15,
  },
  // While his army is near, his officers ask for men and food.
  hannibalRecruits: {
    places: { europe: 1 },
    run: 'showChoice', once: true, after: 'hannibal', fromYear: -218, toYear: -218,
    effects: ['armyNearby'], people: 'men', chancePerDay: 0.2,
    title: 'Hannibal\'s officers',
    chronicle: 'Hannibal\'s officers came for food and men.',
    text: 'Officers from the Carthaginian army have come to the village with an interpreter. The army needs food, ' +
      'and young men to fight the Romans. Those who join will be paid in silver, they say, and share in the ' +
      'plunder of Italy.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Give them food', outcomes: [{ takeShare: { food: 0.25 } }] },
      { label: 'Refuse', outcomes: [{ raid: { who: 'Hannibal\'s foragers', size: 1.5 } }] },
    ],
  },

  // Caesar's war in Gaul (58-51 BC): it begins with the Helvetii on the move
  // (spring 58 BC)...
  caesarInGaul: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: -58, season: 'Spring', day: 3 },
    memory: 'badNews', about: 'the Romans in Gaul',
    title: 'The Romans are coming',
    chronicle: 'Caesar marched into Gaul with his legions.',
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
    chronicle: 'Alesia fell. Vercingetorix gave himself up to Caesar.',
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
    chronicle: 'The legions burned farms nearby.',
    text: 'The legions are in the country, burning the farms of those who will not submit and taking grain ' +
      'and cattle for the army. A whole village a day\'s walk away has been sold as slaves.',
    effect: 'warNearby', effectDays: 40,
  },
  // The legions forage while the war is close: grain and firewood, from
  // friend and enemy alike.
  legionsForage: {
    places: { europe: 1 },
    run: 'demandDues', effects: ['warNearby'], years: [[-58, -51]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.2, wood: 0.2 },
    title: 'Roman foragers',
    chronicle: 'Roman foragers took grain and wood.',
    text: 'A party of legionaries has come with carts and mules. Caesar\'s army must eat and keep warm, and its ' +
      'foragers take grain and firewood from every village on their way, friend or enemy.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'If you refuse, they will take it by force.',
    refuseRaid: { who: 'The Roman foragers', size: 1.5 },
    nothing: 'They search the village, find nothing worth taking, and march on.',
  },
  // The tribes raise war bands, for Caesar or against him (Vercingetorix
  // called up every tribe in 52 BC). About once in four years of the war.
  gallicLevy: {
    places: { europe: 1 },
    run: 'showChoice', years: [[-58, -51]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.006,
    title: 'The levy',
    chronicle: 'The chief of the tribe called for young men.',
    text: 'Riders have come from the chief of the tribe. The war needs every man who can hold a spear, and the ' +
      'village must send two of its young men to the war band. Whether they fight for Caesar or against him ' +
      'depends on what the chiefs decide this year.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Send grain instead', outcomes: [{ takeShare: { food: 0.3 } }] },
      { label: 'Hide them in the woods', outcomes: [{ raid: { who: 'The chief\'s warriors', size: 1 } }] },
    ],
  },
  // The Antonine plague (from 165-166): brought back by the army from the
  // war in the East, it spread across the whole Empire.
  antoninePlague: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 166, season: 'Autumn', day: 2 },
    title: 'A pestilence from the East',
    chronicle: 'The legions brought a pestilence from the East.',
    text: 'The legions have come back from their war in Parthia, and they have brought something with them: ' +
      'a pestilence, with fever and red sores, that is killing soldiers and townspeople by the thousand. ' +
      'It is in Rome, and travelers say it is coming north up the Rhône.',
    effect: 'pestilence', effectDays: 40,
  },
  // The same years in Han China: great epidemics in 161, 171, 173, 179, 182
  // and 185, perhaps the same disease.
  hanPestilence: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 171, season: 'Spring', day: 4 },
    title: 'A great pestilence',
    chronicle: 'A great pestilence through the empire.',
    text: 'A great pestilence is spreading through the empire, with fever and sores. The court has sent physicians ' +
      'and offered prayers, but in the towns along the river the dead are carried out every day.\n\n' +
      'It is the second time in ten years. People whisper that Heaven is angry with the Han.',
    effect: 'pestilence', effectDays: 40,
  },
  // The martyrs of Lyon (177): Christians killed in the amphitheatre,
  // among them the slave girl Blandina.
  martyrsLyon: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 177, season: 'Summer', day: 1 },
    title: 'The Christians of Lyon',
    chronicle: 'The Christians of Lyon put to death.',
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
    chronicle: 'Maternus and his deserters plundered Gaul.',
    text: 'A soldier called Maternus has gathered a band of deserters and runaway slaves, and they are plundering ' +
      'Gaul: villas, farms, even towns. The governors seem unable to catch them.',
    effect: 'deserters', effectDays: 40,
  },
  // The plague of Cyprian (249-262), named after the Bishop of Carthage
  // who described it.
  plagueCyprian: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 252, season: 'Summer', day: 2 },
    title: 'Pestilence again',
    chronicle: 'Pestilence again through the Empire.',
    text: 'Another pestilence is moving through the Empire, from Africa to the Rhine. In some towns, they say, ' +
      'half the people are dead, and there are not enough living to bury them.',
    effect: 'pestilence', effectDays: 40,
  },
  // The plague of Cyprian, as news across the desert: it was said to have
  // come out of Ethiopia, and it struck Carthage and Alexandria.
  cyprianAfrica: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 252, season: 'Summer', day: 2 },
    title: 'A sickness in the north',
    chronicle: 'Traders told of a sickness in Carthage and Alexandria.',
    text: 'Traders from across the desert say a sickness is killing people in the great cities by the northern sea, ' +
      'Carthage and Alexandria: fever, bleeding eyes, and death within days. Some say it came out of the lands ' +
      'south of Egypt.\n\nThe desert is wide. Perhaps it will not cross.',
  },
  // Raids from across the Rhine in the crisis of the third century
  // (253-276) and in the 350s. A few times in those years.
  barbariansCome: {
    places: { europe: 1 },
    run: 'showNews', years: [[253, 276], [352, 357]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['barbarians', 'invasion'],
    title: 'War bands from across the Rhine',
    chronicle: 'Franks and Alamanni crossed the Rhine to plunder.',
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
    chronicle: 'Postumus made emperor of Gaul by the Rhine army.',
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
    chronicle: 'Aurelian murdered. The Franks and Alamanni poured across the Rhine.',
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
    chronicle: 'The Christians allowed to worship freely.',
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
    chronicle: 'Julian beat the Alamanni at Strasbourg.',
    text: 'The young Caesar Julian, with only thirteen thousand men, has beaten a great host of the Alamanni ' +
      'at Strasbourg, and taken their king prisoner. The raids from across the Rhine may be over for a while.',
  },
  // The Huns drive the Goths across the Danube into the Empire (376): news
  // here, decades before the Huns reach Gaul.
  hunsGoths: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 376, season: 'Autumn', day: 4 },
    memory: 'badNews', about: 'the Huns',
    title: 'A people from the steppe',
    chronicle: 'The Goths fled the Huns to the Danube.',
    text: 'News from the far east of the Empire: a whole people, the Goths, has come to the Danube begging to be ' +
      'let in. They are fleeing a new people from the steppe, the Huns, horsemen who never seem to get off their ' +
      'horses and have beaten everyone who stood against them.\n\n' +
      'The Emperor has let the Goths cross. People wonder where the Huns will stop.',
  },
  // ----- NORTHERN CHINA AND THE STEPPE (304-439) -----
  // The Xiongnu take the capital, Luoyang (311): the north falls to the
  // peoples of the steppe, and families flee south across the Yangtze.
  luoyangSacked: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    date: { year: 311, season: 'Summer', day: 6 },
    memory: 'badNews', about: 'Luoyang burned',
    title: 'Luoyang has fallen',
    chronicle: 'Luoyang fell to the Xiongnu.',
    text: 'The capital, Luoyang, has fallen to the Xiongnu, horsemen from the northern steppe who once served the ' +
      'emperors as soldiers. The city has been burned, the emperor taken prisoner, and tens of thousands killed.\n\n' +
      'All across the north, families are packing what they can carry and fleeing south, across the Yangtze.',
    effect: 'steppeWars', effectDays: 40,
  },
  // The kingdoms of the steppe peoples at war in the north, now and then
  // until the Northern Wei unite it (439).
  steppeWarsNear: {
    places: { asia: 1 },
    run: 'showNews', years: [[304, 439]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.005, notDuring: ['steppeWars'],
    title: 'Horsemen in the north',
    chronicle: 'Horsemen of the north burned farms nearby.',
    text: 'The kingdoms of the northern peoples are at war again, with each other and with everyone else: Xiongnu, ' +
      'Xianbei, Jie, Di... Their horsemen are in the country, burning and taking what they want.',
    effect: 'steppeWars', effectDays: 40,
  },
  // While the horsemen are near, a family may flee south for good.
  fleeSouth: {
    places: { asia: 1 },
    run: 'showChoice', effects: ['steppeWars'], people: 'families',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.02,
    title: 'Flee south?',
    chronicle: 'A family wished to flee south across the Yangtze.',
    text: 'With the horsemen in the country, one family wants to do what so many have done: leave everything and go ' +
      'south across the Yangtze, where the old dynasty still rules and the land is safe.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'newLand', who: 'families', count: 1 }] },
      { label: 'Persuade them to stay (15 power)', needs: { power: 15 }, outcomes: [{ power: -15 }] },
    ],
  },
  // The Rhine crossing (31 December 406): Vandals, Alans and Suebi cross
  // the frozen Rhine and plunder Gaul for three years.
  rhineCrossing: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 406, season: 'Winter', day: 4 },
    memory: 'badNews', about: 'the Rhine crossing',
    title: 'The Rhine has been crossed',
    chronicle: 'Vandals, Alans and Suebi crossed the frozen Rhine.',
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
    chronicle: 'The Visigoths given land in Aquitaine.',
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
    chronicle: 'Attila and the Huns crossed the Rhine. Metz burned.',
    text: 'Attila, king of the Huns, has crossed the Rhine with a huge army of Huns, Ostrogoths and every people ' +
      'of the East. Metz has been burned, and its people killed in the streets. Paris is ready to flee, but a young ' +
      'woman called Genevieve tells them to stay and pray.',
    effect: 'invasion', effectDays: 20,
  },
  // While the Huns are in Gaul, their horsemen burn the fields and take the
  // grain (seed too). Hide, or fight.
  hunsBurnFields: {
    places: { europe: 1 },
    run: 'showChoice', once: true, after: 'attila', fromYear: 451, toYear: 451,
    effects: ['invasion'], seasons: ['Spring', 'Summer'], chancePerDay: 0.1,
    title: 'The Huns are coming',
    chronicle: 'Hun horsemen on the road, burning every farm.',
    text: 'Hun horsemen have been seen on the road, burning every farm they pass. There are too many to fight, ' +
      'say some: run for the woods with the children and what can be carried, and leave the fields to the Huns. ' +
      'Others want to stand and fight for the harvest.',
    choices: [
      { label: 'Hide in the woods', outcomes: [
        { sendAway: 'fled', who: 'families', count: 2 },
        { burnFields: 0.6 },
        { takeShare: { crops: 0.5 } },
      ] },
      { label: 'Stand and fight', outcomes: [{ raid: { who: 'Hun horsemen', size: 2 } }] },
    ],
  },
  // ...and is stopped on the Catalaunian Plains (20 June 451) by Aetius,
  // the Romans and the Visigoths.
  catalaunianPlains: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 451, season: 'Summer', day: 3 },
    memory: 'goodNews', about: 'the Huns beaten',
    title: 'Attila beaten',
    chronicle: 'Attila beaten on the Catalaunian Plains.',
    text: 'On the Catalaunian Plains, the Roman general Aetius and the Visigoths have fought Attila from the afternoon ' +
      'until dark. The Visigoth king is dead, and the field is covered with bodies, but the Huns are going back east.',
  },
  // Refugees of the invasions (the same choice as in the Middle Ages).
  refugeesClassical: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['barbarians', 'invasion', 'deserters', 'warNearby'],
    toYear: 476, chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    chronicle: 'A refugee, {name}, came with nothing.',
    text: '{name} has come down the road with a bundle and nothing else. Raiders burned the farm {she} lived on ' +
      'and drove off the animals, and {his} family is scattered, dead or carried off as slaves. {She} is {age} years old.\n\n' +
      'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
  },
});
