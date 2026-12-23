// data/events-middle-ages.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Middle Ages (476-1499): the plague of Justinian, the
//  Vikings, the Norse voyages to Vinland, the Mongols, the plague waves after
//  the Black Death (1349-1453 in France), Mali's decline and the Inca.
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means.

Object.assign(EFFECTS, {
  // The plague comes back now and then after 1348 (see EVENTS.plagueReturns,
  // which only happens while this lasts). Started by the news of a new wave.
  plagueNearby: {
    name: 'Plague in the Country', tension: 35, chance: { plagueReturns: 3 },
    text: 'The plague may reach the village while it lasts. Those who caught it before and lived will not catch it ' +
      'again, but children born since then can.',
    endNote: 'The plague seems to have passed the village by.',
  },
  // The winter of 1348 in the Sahel: the caravans cross the desert in the cool
  // season, and the sickness may cross with them (see pestilenceAfrica).
  pestilenceNorth: {
    name: 'Pestilence in the North', tension: 20,
    text: 'The caravans come from there at this time of year. The sickness may come with them.',
    endNote: 'The cool season is over, and the last caravans have gone home.',
  },
  // Soldiers out of work after the peace of 1360, living off the land.
  freeCompanies: {
    name: 'A Great Company Nearby', tension: 35, chance: { raid: 3 }, raiders: 'Routiers of a Great Company',
    text: 'As long as they are near, your village may be robbed too.',
    endNote: 'The company has moved on to another part of the country.',
  },
  // The same in the 1430s and 1440s.
  ecorcheurs: {
    name: 'Écorcheurs Nearby', tension: 35, chance: { raid: 3 }, raiders: 'Écorcheurs',
    text: 'They may come to your village too.',
    endNote: 'The écorcheurs have moved on.',
  },
  // After the Jacquerie of 1358, the nobles took their revenge on the villages.
  jacquerieReprisals: {
    name: 'The Lords\' Revenge', tension: 25, chance: { raid: 2 }, raiders: 'Knights and their men',
    text: 'The lords are punishing villages without asking which ones rose up.',
    endNote: 'The lords have stopped punishing the villages.',
  },
  // The Mongol conquest of the Jin in northern China (1211-1234).
  mongolWar: {
    name: 'The Mongols Nearby', tension: 45, chance: { raid: 3 }, raiders: 'Mongol horsemen',
    text: 'Mongol riders are raiding all over the country, and have killed everyone in some towns.',
    endNote: 'The Mongol horsemen have ridden on.',
  },
});

Object.assign(EVENTS, {
  // ----- THE PLAGUE OF JUSTINIAN (541-549) -----
  // From Egypt (541) and Constantinople (542) it reached Gaul in 543: Arles
  // and the Auvergne (Gregory of Tours).
  justinianPlague: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 543, season: 'Summer', day: 3 },
    memory: 'badNews', about: 'the pestilence',
    title: 'The pestilence in Gaul',
    chronicle: 'A pestilence came up from the south, with swellings in the groin.',
    text: 'A pestilence has come up from the ports of the south. In Arles and in the Auvergne, people fall sick with ' +
      'fever and swellings in the groin, and die within three days. There are so many dead that they are buried ' +
      'ten at a time.\n\nTravellers say it is the same sickness that struck Constantinople last year.',
    effect: 'plagueNearby', effectDays: 30,
  },
  // As news along the Silk Road...
  justinianAsia: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    date: { year: 543, season: 'Autumn', day: 2 },
    title: 'A sickness in the west',
    chronicle: 'Merchants told of a great sickness in the west.',
    text: 'Merchants who came along the long road from the west tell of a great sickness in the lands of the ' +
      'Persians and the Romans. They say whole cities are empty, and no one is left to bring in the harvest.',
  },
  // ...and across the desert.
  justinianAfrica: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 542, season: 'Summer', day: 4 },
    title: 'A great dying in Egypt',
    chronicle: 'Traders told of a great dying in Egypt.',
    text: 'Traders from across the desert say a great sickness has struck Egypt and the cities by the northern sea. ' +
      'People get a fever and black swellings and die in a few days. There are so many dead that some are thrown ' +
      'into the sea.',
  },

  // ----- THE VIKINGS (799-911) -----
  // The first raids on the coast of Aquitaine (799)...
  vikingsFirst: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 799, season: 'Summer', day: 5 },
    tension: 10,
    title: 'Northmen on the coast',
    chronicle: 'Pagan Northmen plundered the monasteries on the coast.',
    text: 'Pirates from the north have come in long ships and plundered the monasteries on the islands off ' +
      'Aquitaine. The monks call them Northmen, and say they are pagans. King Charles has ordered watch kept along ' +
      'the coasts.',
  },
  // ...then raids up the rivers until Normandy is granted to Rollo (911).
  // They take people too, to sell as slaves.
  vikingRaid: {
    places: { europe: 1 },
    run: 'checkRaid', years: [[799, 911]], seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true,
    chancePerDay: 0.008, size: 1.2, captives: 1, who: 'Northmen',
    title: 'Northmen!',
    chronicle: 'The Northmen came up the river in their long ships.',
    text: '{who} have come up the river in their long ships: {count} {raiders}, after your stockpile. They carry ' +
      'people off too, to sell as slaves.\n\nDraft your villagers (R) to fight them off. If any of them get away, ' +
      'they may take someone with them. Villagers who aren\'t drafted will run.',
  },
  // Ragnar sacks Paris on Easter Sunday, 845, and is paid 7,000 pounds of silver.
  parisSacked: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 845, season: 'Spring', day: 2 },
    memory: 'badNews', about: 'Paris sacked',
    tension: 20,
    title: 'Paris sacked',
    chronicle: 'The Northmen sacked Paris, and were paid silver to go.',
    text: 'On Easter Sunday, a fleet of Northmen under a chief called Ragnar sailed up the Seine and took Paris. ' +
      'King Charles has paid them seven thousand pounds of silver to leave.\n\nMany fear that they will come back ' +
      'for more.',
  },
  // The Treaty of Saint-Clair-sur-Epte (911): Rollo gets the land around Rouen.
  normandyGranted: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 911, season: 'Autumn', day: 5 },
    memory: 'goodNews', about: 'peace with the Northmen',
    title: 'Peace with the Northmen',
    chronicle: 'The king gave Rollo the Northman the land around Rouen.',
    text: 'King Charles the Simple has given Rollo, a chief of the Northmen, the land around Rouen. In return, Rollo ' +
      'will be baptised and keep other Northmen out of the Seine. People already call the land Normandy, after the ' +
      'Northmen.\n\nThis may be the end of the raids.',
  },
  // ----- THE NORSE VOYAGES TO VINLAND (about 1000-1020) -----
  // Some young people go along (a gameplay guess: no village in France or the
  // woodlands really did). They may come back, die there, or stay.
  norseVoyage: {
    places: { europe: 1 },
    run: 'showChoice', once: true, years: [[1000, 1020]], seasons: ['Spring'], chancePerDay: 0.02, people: 'workers',
    title: 'A voyage to the west',
    chronicle: 'Norse sailors sought strong arms for a voyage to the west.',
    text: 'Norse sailors have stopped at the river mouth with a great ship. Their captain is looking for strong arms ' +
      'for a voyage far to the west, past Iceland and Greenland, to a land of wild grapes and tall timber they call ' +
      'Vinland.\n\nTwo of your young people want to go.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'voyage', who: 'workers', count: 2 }] },
      { label: 'Keep them home', outcomes: [] },
    ],
  },
  norseVoyageNA: {
    places: { northAmerica: 1 },
    run: 'showChoice', once: true, years: [[1000, 1020]], seasons: ['Spring'], chancePerDay: 0.02, people: 'workers',
    title: 'Strangers from the sea',
    chronicle: 'Strangers with pale skin came from the sea in great boats.',
    text: 'Bearded strangers with pale skin and iron weapons have come ashore on the coast far to the north-east, in ' +
      'great wooden boats with a beast\'s head on the prow. They trade cloth for furs, and they want guides and strong ' +
      'arms for their voyages along the coast.\n\nTwo of your young people want to go with them.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'voyage', who: 'workers', count: 2 }] },
      { label: 'Keep them home', outcomes: [] },
    ],
  },

  // ----- THE MONGOLS (1211-1241) -----
  // Genghis Khan invades the Jin empire of northern China (1211)...
  mongolsInvade: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    date: { year: 1211, season: 'Autumn', day: 2 },
    memory: 'badNews', about: 'the Mongols',
    title: 'The Mongols',
    chronicle: 'The Mongols came over the wall under Genghis Khan.',
    text: 'Genghis Khan, the great khan of the Mongols, has come over the wall with his horsemen and destroyed the ' +
      'Jin emperor\'s armies at Badger Mouth. The Mongols are burning the towns that resist and driving off the ' +
      'herds.',
    effect: 'mongolWar', effectDays: 40,
  },
  // ...and takes the Jin capital, Zhongdu (today's Beijing), in 1215.
  zhongduFalls: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    date: { year: 1215, season: 'Summer', day: 5 },
    memory: 'badNews', about: 'Zhongdu burned',
    tension: 20,
    title: 'Zhongdu has fallen',
    chronicle: 'Zhongdu fell to the Mongols, and burned for a month.',
    text: 'After a long siege, the Jin capital, Zhongdu, has fallen to the Mongols. The emperor had fled south ' +
      'before the end. Travellers say the city has been burning for a month, and that there are heaps of bones ' +
      'outside the walls.',
  },
  // The war comes close now and then until the Jin fall (1234).
  mongolsNear: {
    places: { asia: 1 },
    run: 'showNews', years: [[1211, 1234]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01, notDuring: ['mongolWar'],
    title: 'Mongol horsemen',
    chronicle: 'Mongol horsemen were in the country.',
    text: 'Mongol horsemen are in the country again. They spare the towns that open their gates and burn those that ' +
      'don\'t. The villages give them whatever they ask for.',
    effect: 'mongolWar', effectDays: 40,
  },
  // While they are near, they take food (grain and herds: here, food)...
  mongolForage: {
    places: { asia: 1 },
    run: 'demandDues', effects: ['mongolWar'], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.25 },
    title: 'The Mongols want food',
    chronicle: 'Mongol horsemen came for grain and animals.',
    text: 'A troop of Mongol horsemen has ridden into the village. Through an interpreter, their officer demands ' +
      'grain and animals for the army.',
    pay: 'Give them food', refuse: 'Refuse',
    refuseText: 'If you refuse, they will attack the village and take it.',
    refuseRaid: { who: 'The Mongol horsemen', size: 1.5 },
    nothing: 'They find the stockpile empty and ride on.',
  },
  // ...and men: to fight, and to work their siege engines.
  mongolLevy: {
    places: { asia: 1 },
    run: 'showChoice', effects: ['mongolWar'], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    title: 'The Mongols want men',
    chronicle: 'The Mongols demanded our young men.',
    text: 'The Mongols take men from every village they conquer. The men have to fight, haul siege engines, and go ' +
      'first against the walls of the next city. They want two of your young men.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Hide them', outcomes: [{ raid: { who: 'The Mongol horsemen', size: 1.5 } }] },
    ],
  },
  // News in France: the Mongols ("Tartars") destroy the armies of Poland and
  // Hungary at Legnica and Mohi (April 1241). They never came further west.
  mongolsEurope: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1241, season: 'Summer', day: 2 },
    memory: 'badNews', about: 'the Tartars',
    tension: 10,
    title: 'The Tartars',
    chronicle: 'The Tartars destroyed the armies of Poland and Hungary.',
    text: 'Horsemen from the far east, called the Tartars, have destroyed the armies of Poland and Hungary in two ' +
      'battles in the same week. King Louis has told his mother that if they come here, he will send them back to ' +
      'Tartarus, where they came from.',
  },

  // The great pestilence outside Europe. China: great epidemics are recorded
  // from the 1330s to the 1350s, and one struck Datong, in the north, in 1353.
  // Which sickness it was, nobody knows (so no swellings here). The season is a guess.
  pestilenceChina: {
    places: { asia: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1353, season: 'Autumn', day: 4 },
    disease: 'plague', firstSick: 1,
    spirit: 'plagueScarred', lesson: 'plagueLessons', tension: 40,
    title: 'The great pestilence',
    chronicle: 'A great pestilence came to the village. In Datong, they said, half the people were dead.',
    text: 'For years there have been floods, hunger and rebels, and now a pestilence. In Datong, travellers say, every ' +
      'second house stands empty. It has reached the village: {sick} {has|have} fallen sick with a burning fever.\n\n' +
      'It spreads to those who stay close to the sick. The sick cannot work, and many of them will die.',
  },
  // Africa: it killed many in Tunis (from spring 1348) and Cairo (that autumn).
  // Whether it ever crossed the Sahara is disputed. So: news, and about one
  // chance in three that it comes while the caravans do.
  pestilenceNewsAfrica: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 1348, season: 'Winter', day: 2 },
    memory: 'badNews', about: 'the dead in the north',
    title: 'The dead in the north',
    chronicle: 'Traders told of the dead in Tunis and Cairo.',
    text: 'The first caravan of the season has crossed the desert, and it is a small one. The traders say a pestilence has ' +
      'come to Tunis and to Cairo, and that so many die there every day that the living can hardly bury them.',
    effect: 'pestilenceNorth', effectDays: 10,
  },
  pestilenceAfrica: {
    places: { africa: 1 },
    run: 'startOutbreak', once: true, effects: ['pestilenceNorth'], chancePerDay: 0.04, bad: false,   // (history, not the storyteller's)
    disease: 'plague', firstSick: 1,
    spirit: 'plagueScarred', lesson: 'plagueLessons', tension: 30,
    title: 'The pestilence from the north',
    chronicle: 'The pestilence of the north came to the village with the caravans.',
    text: 'What the traders told of has crossed the desert with them: {sick} {has|have} fallen sick with a burning ' +
      'fever.\n\nIt spreads to those who stay close to the sick. The sick cannot work, and many of them will die.',
  },
  // The plague comes back: only while news of a new wave has started the
  // plagueNearby effect (it makes this 3% a day; there's no chance without it).
  plagueReturns: {
    places: { europe: 1, asia: 0.8, africa: 0.7 },   // (Asia and Africa: see plagueWave, and local-names.js for their words)
    run: 'startOutbreak', effects: ['plagueNearby'], seasons: ['Spring', 'Summer', 'Autumn'],
    lesson: 'plagueLessons',
    chancePerDay: 0.01, disease: 'plague', firstSick: 1,
    title: 'The plague is back',
    chronicle: 'The plague came back to the village.',
    text: '{Sick} {has|have} fallen sick with fever and dark swellings. It is the plague again.\n\nIt spreads to ' +
      'those who stay close to the sick. Those who had it before and lived are safe from it.',
  },
  // Plague waves in Asia and Africa after the great pestilence (China: 1353),
  // now and then (France has its own, with dates: plagueAgain, plague1374...).
  plagueWave: {
    places: { asia: 0.8, africa: 0.7 },
    run: 'showNews', years: [[1355, 1450]],
    lesson: 'plagueLessons',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.0015, notDuring: ['plagueNearby'],
    title: 'The pestilence again',
    chronicle: 'The pestilence broke out again along the trade roads.',
    text: 'Travellers say the pestilence has broken out again in the towns along the trade roads.',
    effect: 'plagueNearby', effectDays: 20,
  },
  // The flagellants came into northern France in the summer of 1349, until
  // the Pope and the king forbade them (October 1349).
  flagellants: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1349, season: 'Summer', day: 8 },
    title: 'The flagellants',
    chronicle: 'The flagellants passed by, whipping themselves for the sins of the world.',
    text: 'A hundred men in white have passed along the road, singing hymns. They stop in every village to whip ' +
      'their own backs until they bleed. They say God sent the pestilence to punish the sins of the world, and ' +
      'that their blood will turn away His anger.\n\nSome of your people wanted to go with them, but the priest ' +
      'was against it.',
  },
  // The Black Prince beats King John II at Poitiers and takes him prisoner
  // (19 September 1356).
  newsPoitiers: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1356, season: 'Autumn', day: 3 },
    memory: 'badNews', about: 'the king taken',
    tension: 15,
    title: 'The king is taken',
    chronicle: 'King John was taken by the English at Poitiers.',
    text: 'The Black Prince, the English king\'s son, has beaten the French army at Poitiers. King John himself has ' +
      'been taken prisoner, fighting with his young son at his side.\n\nParis is in an uproar, and the roads are ' +
      'full of soldiers who are no longer paid.',
  },
  // The Jacquerie: the peasants of the Beauvaisis rise against the nobles
  // (28 May 1358), and are crushed at Mello (10 June). The nobles' revenge
  // falls on villages far and wide.
  jacquerie: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1358, season: 'Spring', day: 10 },
    title: 'The Jacquerie',
    chronicle: 'The peasants of the Beauvaisis rose against their lords.',
    text: 'The peasants of the Beauvaisis have risen against their lords. They are tired of paying for a war the ' +
      'knights keep losing, and of being robbed by soldiers the knights don\'t stop. They have burned castles and ' +
      'killed the nobles inside. People call them the "Jacques", the name lords give to any peasant.\n\nThe nobles ' +
      'are already gathering an army.',
    effect: 'jacquerieReprisals', effectDays: 15,
  },
  // The Treaty of Brétigny (8 May 1360): peace, a third of France to
  // England, and a ransom of three million gold écus for King John.
  treatyBretigny: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1360, season: 'Spring', day: 8 },
    memory: 'goodNews', about: 'peace',
    title: 'Peace at Brétigny',
    chronicle: 'Peace was made at Brétigny.',
    text: 'The kings of France and England have made peace at Brétigny. King Edward gets a third of the kingdom, and ' +
      'King John will come home for a ransom of three million gold crowns.\n\nThe ransom will have to come from ' +
      'taxes, and a great many soldiers are now without pay.',
  },
  // The Great Companies: soldiers without a war, after Brétigny, living off
  // the land until Du Guesclin led them off to Spain (1366). A few times in
  // those years. Starts the freeCompanies effect.
  greatCompanies: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1360, toYear: 1366,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['freeCompanies'],
    title: 'A Great Company',
    chronicle: 'A Great Company of soldiers took a castle nearby.',
    text: 'A Great Company has come into the country: hundreds of English, Gascon, Breton and German soldiers left ' +
      'without pay by the peace. They have taken a castle nearby, and ride out from it to rob, burn and hold ' +
      'people for ransom.',
    effect: 'freeCompanies', effectDays: 40,
  },
  // King John's ransom: from December 1360, a tax on everything sold (the
  // aides) and on every hearth, year after year, until the war began again.
  kingsRansom: {
    places: { europe: 1 },
    run: 'demandDues', seasons: ['Winter'], day: 2, fromYear: 1361, toYear: 1369,
    take: { food: 0.05 },
    title: 'The king\'s ransom',
    chronicle: 'The collectors came for the king\'s ransom.',
    text: 'The collectors have come for the king\'s ransom. There is a tax on every hearth, and on every measure of ' +
      'grain and barrel of wine. The king is home, but his ransom still has to be paid.',
    pay: 'Pay', refuse: 'Refuse',
    refuseText: 'Refusing will make enemies of the king\'s men.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They find the stockpile empty, list the village as poor, and ride on.',
  },
  // The plague's second great wave (1361), "the children's plague": it killed
  // most of all the young, born since 1348, who had never had it.
  plagueAgain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1361, season: 'Spring', day: 6 },
    title: 'The pestilence again',
    chronicle: 'The pestilence came back, and took the children above all.',
    text: 'The pestilence has come back. Hundreds are dying in Paris again. In the towns it is killing mostly ' +
      'children, those born since the great death, who never had it.',
    effect: 'plagueNearby', effectDays: 30,
  },
  // Charles V renews the war (1369), and wins most of the land back by 1380.
  warAgain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1369, season: 'Spring', day: 8 },
    tension: 15,
    title: 'The war begins again',
    chronicle: 'The war with England began again.',
    text: 'King Charles has broken the peace of Brétigny. The lords of Gascony appealed to him against the Black ' +
      'Prince, and the war with England has begun again.\n\nThe king is said to want no great battles. His ' +
      'captains will take back the land castle by castle.',
  },
  // The plague's third wave (1374).
  plague1374: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1374, season: 'Summer', day: 2 },
    title: 'The plague comes back',
    chronicle: 'The plague was on the roads once more.',
    text: 'The plague is in the towns again, and travellers expect it to reach the villages soon.',
    effect: 'plagueNearby', effectDays: 20,
  },
  // King Charles VI goes mad in the forest of Le Mans (5 August 1392).
  madKing: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1392, season: 'Summer', day: 8 },
    memory: 'badNews', about: 'the mad king',
    title: 'The king has gone mad',
    chronicle: 'King Charles went mad in the forest near Le Mans.',
    text: 'King Charles was riding through the forest near Le Mans when he drew his sword and attacked his own men, ' +
      'shouting that he had been betrayed. He killed four before they could hold him.\n\nThe king is still a young ' +
      'man. His uncles will rule for him.',
  },
  // A plague wave at the turn of the century (1399-1400).
  plague1400: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1400, season: 'Summer', day: 3 },
    title: 'Plague in the towns',
    chronicle: 'Plague in the towns. The rich fled to the country.',
    text: 'The plague has broken out again in the towns. The rich are leaving for the country, and people there are ' +
      'afraid they will bring it with them.',
    effect: 'plagueNearby', effectDays: 20,
  },
  // Louis of Orléans, the king's brother, is murdered on the orders of John
  // the Fearless, Duke of Burgundy (23 November 1407): the start of the civil
  // war between Armagnacs and Burgundians.
  orleansMurdered: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1407, season: 'Autumn', day: 10 },
    tension: 10,
    title: 'Murder in Paris',
    chronicle: 'The Duke of Orléans was murdered in Paris.',
    text: 'The Duke of Orléans, the king\'s brother, has been murdered in a Paris street. The Duke of Burgundy says ' +
      'openly that he ordered it.\n\nThe great lords are taking sides: the friends of Orléans, called the ' +
      'Armagnacs, against the Burgundians. It looks like civil war.',
  },
  // Henry V beats the French at Agincourt (25 October 1415).
  newsAgincourt: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1415, season: 'Autumn', day: 7 },
    memory: 'badNews', about: 'Agincourt',
    tension: 15,
    title: 'Disaster at Agincourt',
    chronicle: 'The French knights were destroyed at Agincourt.',
    text: 'King Henry of England landed in Normandy and took Harfleur. Now his small, sick and hungry army has ' +
      'destroyed a much larger French one at Agincourt, in Artois. The knights charged through deep mud into the ' +
      'arrows. Thousands are dead, among them many of the great lords of the kingdom.',
  },
  // The Treaty of Troyes (21 May 1420): Henry V becomes the heir of France.
  treatyTroyes: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1420, season: 'Spring', day: 10 },
    memory: 'badNews', about: 'an English heir',
    title: 'An English heir',
    chronicle: 'At Troyes the kingdom was promised to the King of England.',
    text: 'At Troyes, the queen and the Duke of Burgundy have agreed that King Henry of England will marry the ' +
      'king\'s daughter, and become king of France when the mad King Charles dies. The king\'s own son, the ' +
      'Dauphin, is disinherited.\n\nIn the south, the Dauphin\'s men say they will fight on.',
  },
  // Joan of Arc relieves Orléans (8 May 1429)...
  joanOrleans: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1429, season: 'Spring', day: 8 },
    memory: 'goodNews', about: 'the siege of Orléans raised',
    title: 'The Maid of Orléans',
    chronicle: 'Joan the Maid raised the siege of Orléans.',
    text: 'The English have given up the siege of Orléans. Joan, a peasant\'s daughter of seventeen from Lorraine, ' +
      'came to the Dauphin and said God had sent her to drive the English out. She led the attack herself, in ' +
      'armour and with her banner, and the English are retreating.',
  },
  // ...and has the Dauphin crowned Charles VII at Reims (17 July 1429).
  joanReims: {
    places: { europe: 1 },
    run: 'showNews', once: true, after: 'joanOrleans',
    date: { year: 1429, season: 'Summer', day: 6 },
    memory: 'goodNews', about: 'the king crowned',
    title: 'The king crowned at Reims',
    chronicle: 'The Dauphin was crowned at Reims, with the Maid beside him.',
    text: 'Joan the Maid has led the Dauphin through English country to Reims, as she promised. In the cathedral, ' +
      'where the kings of France are crowned, he has been anointed and crowned King Charles VII.',
  },
  // Joan is burned at Rouen (30 May 1431).
  joanBurned: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1431, season: 'Spring', day: 10 },
    memory: 'badNews', about: 'the Maid burned',
    title: 'The Maid is burned',
    chronicle: 'The Maid was burned at Rouen as a heretic.',
    text: 'The Burgundians captured the Maid last year and sold her to the English. At Rouen, a court of churchmen ' +
      'has found her a heretic, and she has been burned in the market square.\n\nAn English soldier who watched is ' +
      'said to have cried out that they had burned a saint.',
  },
  // The Treaty of Arras (21 September 1435): Burgundy makes peace with
  // Charles VII. The soldiers this sets free become the écorcheurs.
  treatyArras: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1435, season: 'Autumn', day: 3 },
    memory: 'goodNews', about: 'peace with Burgundy',
    title: 'Peace at Arras',
    chronicle: 'Burgundy made peace with the king at Arras.',
    text: 'The Duke of Burgundy has made peace with King Charles at Arras. The civil war is over, and the English ' +
      'have lost their ally.\n\nBut many of the kingdom\'s soldiers are now without work or pay.',
  },
  // The écorcheurs ("flayers"): companies of soldiers who skinned the
  // countryside after Arras, until the king's standing army of 1445 took the
  // best of them in. A few times in those years. Starts the ecorcheurs effect.
  ecorcheursCome: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1435, toYear: 1444,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['ecorcheurs'],
    title: 'The écorcheurs',
    chronicle: 'The écorcheurs came, and took everything.',
    text: 'A band of écorcheurs is in the country. The name means flayers, because they take everything, down to the ' +
      'shirts off people\'s backs. They are the king\'s own soldiers, between wars, and no one punishes them.',
    effect: 'ecorcheurs', effectDays: 40,
  },
  // Famine and plague together in northern France (1437-39).
  hunger1438: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1438, season: 'Spring', day: 5 },
    memory: 'badNews', about: 'hunger and plague',
    title: 'Hunger and plague',
    chronicle: 'Hunger and plague together. Wolves came into Paris at night.',
    text: 'After two bad harvests and years of war, the poor are dying of hunger in the streets of the towns, and ' +
      'wolves come into Paris at night. Now the plague has come back as well.',
    effect: 'plagueNearby', effectDays: 30,
  },
  // The taille: the king's tax, made yearly and permanent by the Ordinance of
  // Orléans (November 1439) to pay a standing army. Every year until the
  // Revolution (abolished in 1789).
  taille: {
    places: { europe: 1 },
    run: 'demandDues', seasons: ['Spring'], day: 3, fromYear: 1440, toYear: 1789,
    take: { food: 0.08 },
    title: 'The taille',
    chronicle: 'The collectors came for the taille.',
    text: 'The collectors of the taille have come with the list of what each household owes the king this year. The ' +
      'nobles and the clergy don\'t have to pay it.',
    pay: 'Pay the taille', refuse: 'Refuse',
    refuseText: 'Refusing will make enemies of the king\'s men.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'There is nothing to collect, so they make a note on their list and ride on.',
  },
  // The battle of Castillon (17 July 1453): the end of the Hundred Years' War.
  endOfWar: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1453, season: 'Summer', day: 6 },
    memory: 'goodNews', about: 'the end of the war',
    title: 'The war is over',
    chronicle: 'The English were beaten at Castillon, and the long war ended.',
    text: 'At Castillon, in Gascony, the king\'s cannon have destroyed the last English army. Talbot, its old ' +
      'commander, is dead. Normandy was won back three years ago, and Bordeaux cannot hold out for long.\n\nThe ' +
      'English will soon have only Calais left. The war has lasted more than a hundred years, and now it is over.',
  },
  // ----- THE SAHEL: MALI'S DECLINE (1433-1468) -----
  // The Tuareg take Timbuktu from Mali (1433), until Songhai takes it (1468).
  timbuktuFalls: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 1433, season: 'Spring', day: 6 },
    memory: 'badNews', about: 'Timbuktu lost',
    tension: 10,
    title: 'Timbuktu has fallen',
    chronicle: 'The Tuareg took Timbuktu.',
    text: 'The Tuareg of the desert have taken Timbuktu, and the Mansa of Mali sent no army to stop them. The great ' +
      'empire of Mansa Musa is falling apart. Its provinces are breaking away, and nobody guards the roads against ' +
      'raiders from the desert.',
  },
  // With the empire breaking up, families leave for safer lands.
  maliDeclines: {
    places: { africa: 1 },
    run: 'showChoice', years: [[1433, 1468]], people: 'families',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.004,
    title: 'Leaving for safer lands',
    chronicle: 'A family wished to leave for the safer lands downriver.',
    text: 'With the empire falling apart and the roads unsafe, one family wants to leave for the lands downriver, ' +
      'where the new power of Songhai keeps order.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'newLand', who: 'families', count: 1 }] },
      { label: 'Persuade them to stay (15 power)', needs: { power: 15 }, outcomes: [{ power: -15 }] },
    ],
  },

  // ----- THE INCA (1470-1532) -----
  // Topa Inca's conquests bring the central Andes under Cusco (1460s-70s).
  incaArrive: {
    places: { southAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1470, season: 'Spring', day: 5 },
    tension: 15,
    title: 'The Inca',
    chronicle: 'The Sapa Inca\'s officials came to count every household.',
    text: 'Messengers have come from Cusco. The Sapa Inca, the Son of the Sun, now rules this valley. His officials ' +
      'will count every household with their knotted cords, and every village will owe him a share of its work and ' +
      'harvest.\n\nIn return, the Inca\'s storehouses will feed the valley in hungry years.',
  },
  // The mita: every year, a village's turn of labour for the state (roads,
  // terraces, the army).
  mita: {
    places: { southAmerica: 1 },
    run: 'showChoice', years: [[1471, 1532]], seasons: ['Spring'], day: 6, people: 'workers',
    title: 'The mita',
    chronicle: 'The Inca\'s official came for the mita.',
    text: 'The Inca\'s official has come for the village\'s mita, its turn of labour for the state. Two workers must ' +
      'go to build roads and terraces far from home, and come back when their turn is done.',
    choices: [
      { label: 'Send two workers', outcomes: [{ sendAway: 'labour', who: 'workers', count: 2 }] },
      { label: 'Refuse', outcomes: [{ raid: { who: 'Inca soldiers', size: 1.5 } }] },
    ],
  },
  // What the village grew on the lands of the Inca and of the Sun goes to their
  // storehouses (people worked those fields, and mostly kept what grew on their
  // own). At the end of May, after the Andean harvest. The village has no such
  // fields on the map: a share of its crops stands for them.
  incaShare: {
    places: { southAmerica: 1 },
    run: 'demandDues', seasons: ['Spring'], day: 9, fromYear: 1471, toYear: 1532,
    take: { crops: 0.15 },
    title: 'The Inca\'s share',
    chronicle: 'The Inca\'s officials came for what grew on the lands of the Inca and of the Sun.',
    text: 'Part of the village\'s land belongs to the Inca, and part to the Sun, and the village works it for them. Now ' +
      'the Inca\'s officials have come with their khipu, the knotted cords, to count what grew there and take it to ' +
      'the storehouses. What grew on your own fields is yours.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'Refusing the Inca is rebellion, and his soldiers will come.',
    refuseRaid: { who: 'Inca soldiers', size: 1.5 },
    nothing: 'They find the storehouses empty, record it on their cords, and leave.',
  },

  // Refugees in the later war years (see refugees above; the same choice).
  refugeesLater: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['warNearby', 'armyNearby', 'freeCompanies', 'ecorcheurs'],
    years: [[1365, 1453]], chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    chronicle: 'A refugee, {name}, came fleeing the war.',
    text: '{name} has come to the village on foot, with one small bundle. Soldiers burned {his} village and drove ' +
      'off the animals, and {his} family is scattered or dead. {She} never found out whose soldiers they were. ' +
      '{She} is {age} years old.\n\nWill you take {him} in, hungry as {she} is, or send {him} on to the next ' +
      'village?',
  },
  // Soldiers living off the land in the later war years and with the
  // companies (see soldiers above; the same choice).
  routiersPatis: {
    places: { europe: 1 },
    run: 'demandDues', effects: ['warNearby', 'armyNearby', 'freeCompanies', 'ecorcheurs'],
    years: [[1360, 1453]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.25 },
    title: 'Soldiers at the gate',
    chronicle: 'Armed men demanded payment for their protection.',
    text: 'A company of armed men has stopped at the edge of the village. Their captain says the village is now ' +
      'under his protection, and must pay for it with food for his men.',
    pay: 'Give them food', refuse: 'Refuse',
    refuseText: 'If you refuse, they will come and take it.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is empty. They curse and ride on.',
  },
});
