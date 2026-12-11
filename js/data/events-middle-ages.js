// data/events-middle-ages.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Middle Ages after the Black Death (1349-1453).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means.

Object.assign(EFFECTS, {
  // The plague comes back now and then after 1348 (see EVENTS.plagueReturns,
  // which only happens while this lasts). Started by the news of a new wave.
  plagueNearby: {
    name: 'Plague in the country', chance: { plagueReturns: 3 },
    text: 'While it lasts, the plague may reach the village. Those who caught it before and lived ' +
      'will not catch it again, but the children born since have no such luck.',
    endNote: 'The plague seems to have passed the village by, for now.',
  },
  // Soldiers out of work after the peace of 1360, living off the land.
  freeCompanies: {
    name: 'A Great Company nearby', chance: { raid: 3 }, raiders: 'Routiers of a Great Company',
    text: 'While the company is near, raids are three times as likely.',
    endNote: 'The company has moved on, to plague some other country.',
  },
  // The same in the 1430s and 1440s.
  ecorcheurs: {
    name: 'Écorcheurs nearby', chance: { raid: 3 }, raiders: 'Écorcheurs',
    text: 'While they are near, raids are three times as likely.',
    endNote: 'The écorcheurs have moved on.',
  },
  // After the Jacquerie of 1358, the nobles took their revenge on the villages.
  jacquerieReprisals: {
    name: 'The lords\' revenge', chance: { raid: 2 }, raiders: 'Knights and their men',
    text: 'For a while, raids are twice as likely, even if your village had no part in it.',
    endNote: 'The lords\' anger has cooled.',
  },
});

Object.assign(EVENTS, {
  // The plague comes back: only while news of a new wave has started the
  // plagueNearby effect (it makes this 3% a day; there's no chance without it).
  plagueReturns: {
    places: { europe: 1 },
    run: 'startOutbreak', effects: ['plagueNearby'], seasons: ['Spring', 'Summer', 'Autumn'],
    chancePerDay: 0.01, disease: 'plague', firstSick: 1,
    title: 'The plague is back',
    text: 'One of your people has fallen sick with fever and the dark swellings everyone knows and dreads.\n\n' +
      'The sickness passes to those who stay close. Those who had it before and lived are safe from it.',
  },
  // The flagellants came into northern France in the summer of 1349, until
  // the Pope and the king forbade them (October 1349).
  flagellants: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1349, season: 'Summer', day: 8 },
    title: 'The flagellants',
    text: 'A strange procession has passed along the road: a hundred men in white, singing hymns, who stop ' +
      'in every village to whip their own bare backs until the blood runs. They say God sent the pestilence ' +
      'for the sins of the world, and that their blood will turn away His anger.\n\nSome of your people ' +
      'wanted to follow them. The priest shakes his head.',
  },
  // The Black Prince beats King John II at Poitiers and takes him prisoner
  // (19 September 1356).
  newsPoitiers: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1356, season: 'Autumn', day: 3 },
    memory: 'badNews', about: 'the king taken',
    title: 'The king is taken',
    text: 'Terrible news from Poitiers: the Black Prince, the English king\'s son, has beaten the French army, ' +
      'and King John himself has been taken prisoner, fighting with his young son at his side.\n\n' +
      'The kingdom has no king at home. Paris is in an uproar, and the roads are full of soldiers with no one to pay them.',
  },
  // The Jacquerie: the peasants of the Beauvaisis rise against the nobles
  // (28 May 1358), and are crushed at Mello (10 June). The nobles' revenge
  // falls on villages far and wide.
  jacquerie: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1358, season: 'Spring', day: 10 },
    title: 'The Jacquerie',
    text: 'The peasants of the Beauvaisis have risen against their lords. Tired of paying for a war the knights ' +
      'keep losing, and of being robbed by soldiers the knights cannot stop, they have burned castles and killed ' +
      'the nobles inside. People call them the "Jacques", after the name lords give to any peasant.\n\n' +
      'It cannot last. Word is that the nobles are gathering an army, and that they will not ask ' +
      'which villages took part before they take their revenge.',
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
    text: 'Peace at last! The kings of France and England have made peace at Brétigny. King Edward gets a third ' +
      'of the kingdom, and King John will come home for a ransom of three million gold crowns.\n\n' +
      'The ransom must be paid, and everyone knows who will pay it. And the soldiers the war no longer needs ' +
      'will not go home quietly.',
  },
  // The Great Companies: soldiers without a war, after Brétigny, living off
  // the land until Du Guesclin led them off to Spain (1366). A few times in
  // those years. Starts the freeCompanies effect.
  greatCompanies: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1360, toYear: 1366,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['freeCompanies'],
    title: 'A Great Company',
    text: 'A Great Company has come into the country: hundreds of soldiers, English, Gascons, Bretons and Germans, ' +
      'whom the peace left without pay. They have taken a castle nearby, and from there they ride out to rob, ' +
      'burn and hold people for ransom.',
    effect: 'freeCompanies', effectDays: 40,
  },
  // King John's ransom: from December 1360, a tax on everything sold (the
  // aides) and on every hearth, year after year, until the war began again.
  kingsRansom: {
    places: { europe: 1 },
    run: 'demandDues', seasons: ['Winter'], day: 2, fromYear: 1361, toYear: 1369,
    take: { food: 0.05 },
    title: 'The king\'s ransom',
    text: 'The collectors are here for the king\'s ransom: so much for every hearth, so much on every ' +
      'measure of grain and every barrel of wine. The king came home, but the kingdom is still paying for him.',
    pay: 'Pay', refuse: 'Refuse',
    refuseText: 'Refusing the king\'s men will make enemies: raids twice as likely for 20 days.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They find nothing worth taking, write the village down as poor, and ride on.',
  },
  // The plague's second great wave (1361), "the children's plague": it killed
  // most of all the young, born since 1348, who had never had it.
  plagueAgain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1361, season: 'Spring', day: 6 },
    title: 'The pestilence again',
    text: 'The pestilence has come back. In Paris they are dying by the hundreds again, and in the towns ' +
      'people say it takes the children above all: those born since the great death, who never had it.',
    effect: 'plagueNearby', effectDays: 30,
  },
  // Charles V renews the war (1369), and wins most of the land back by 1380.
  warAgain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1369, season: 'Spring', day: 8 },
    title: 'The war begins again',
    text: 'King Charles has broken the peace of Brétigny: the lords of Gascony have appealed to him against the ' +
      'Black Prince, and the war with England has begun again.\n\nThe king will not fight great battles, ' +
      'people say. His captains will take back the land castle by castle.',
  },
  // The plague's third wave (1374).
  plague1374: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1374, season: 'Summer', day: 2 },
    title: 'The plague comes back',
    text: 'Once more the plague is on the roads. Travelers say it is in the towns again, and that it will ' +
      'not be long before it reaches the villages.',
    effect: 'plagueNearby', effectDays: 20,
  },
  // King Charles VI goes mad in the forest of Le Mans (5 August 1392).
  madKing: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1392, season: 'Summer', day: 8 },
    memory: 'badNews', about: 'the mad king',
    title: 'The king has gone mad',
    text: 'Strange news from the west. King Charles was riding through the forest near Le Mans when he drew ' +
      'his sword and attacked his own men, crying that he was betrayed. He killed four before they could hold him.\n\n' +
      'The king is a young man, and his uncles will rule for him. Everyone fears what that will mean.',
  },
  // A plague wave at the turn of the century (1399-1400).
  plague1400: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1400, season: 'Summer', day: 3 },
    title: 'Plague in the towns',
    text: 'The plague has broken out again in the towns. The rich are leaving for the country, ' +
      'and the country is not glad to see them.',
    effect: 'plagueNearby', effectDays: 20,
  },
  // Louis of Orléans, the king's brother, is murdered on the orders of John
  // the Fearless, Duke of Burgundy (23 November 1407): the start of the civil
  // war between Armagnacs and Burgundians.
  orleansMurdered: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1407, season: 'Autumn', day: 10 },
    title: 'Murder in Paris',
    text: 'The Duke of Orléans, the king\'s own brother, has been murdered in a Paris street, and the Duke of ' +
      'Burgundy says openly that he ordered it.\n\nThe great lords are taking sides: Orléans\' friends, ' +
      'the Armagnacs, against the Burgundians. Soon Frenchmen will be fighting Frenchmen.',
  },
  // Henry V beats the French at Agincourt (25 October 1415).
  newsAgincourt: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1415, season: 'Autumn', day: 7 },
    memory: 'badNews', about: 'Agincourt',
    title: 'Disaster at Agincourt',
    text: 'The English king, Henry, landed in Normandy and took Harfleur. Now, at Agincourt in Artois, his small, ' +
      'sick, hungry army has destroyed a great French one. The knights charged through deep mud into the arrows, ' +
      'and thousands lie dead, among them half the great lords of the kingdom.',
  },
  // The Treaty of Troyes (21 May 1420): Henry V becomes the heir of France.
  treatyTroyes: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1420, season: 'Spring', day: 10 },
    memory: 'badNews', about: 'an English heir',
    title: 'An English heir',
    text: 'At Troyes, the queen and the Duke of Burgundy have signed the kingdom away. King Henry of England will ' +
      'marry the king\'s daughter and be king of France when poor mad Charles dies. The king\'s own son, the Dauphin, ' +
      'is disinherited.\n\nIn the south, the Dauphin\'s men say they will fight on.',
  },
  // Joan of Arc relieves Orléans (8 May 1429)...
  joanOrleans: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1429, season: 'Spring', day: 8 },
    memory: 'goodNews', about: 'the siege of Orléans raised',
    title: 'The Maid of Orléans',
    text: 'Astonishing news: the English have given up the siege of Orléans! A girl of seventeen from Lorraine, ' +
      'a peasant\'s daughter called Joan, came to the Dauphin saying God had sent her to drive the English out. ' +
      'In armour, with her banner, she led the attack herself, and the English are running.',
  },
  // ...and has the Dauphin crowned Charles VII at Reims (17 July 1429).
  joanReims: {
    places: { europe: 1 },
    run: 'showNews', once: true, after: 'joanOrleans',
    date: { year: 1429, season: 'Summer', day: 6 },
    memory: 'goodNews', about: 'the king crowned',
    title: 'The king crowned at Reims',
    text: 'The Maid has done what she promised. She led the Dauphin through English country to Reims, and there, ' +
      'in the cathedral, he has been anointed and crowned King Charles VII, as the kings of France have always been.',
  },
  // Joan is burned at Rouen (30 May 1431).
  joanBurned: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1431, season: 'Spring', day: 10 },
    memory: 'badNews', about: 'the Maid burned',
    title: 'The Maid is burned',
    text: 'The Maid was taken by the Burgundians last year, and sold to the English. Now, at Rouen, a court of ' +
      'churchmen has found her a heretic, and she has been burned in the market square.\n\n' +
      'People say an English soldier who watched cried out that they had burned a saint.',
  },
  // The Treaty of Arras (21 September 1435): Burgundy makes peace with
  // Charles VII. The soldiers this sets free become the écorcheurs.
  treatyArras: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1435, season: 'Autumn', day: 3 },
    memory: 'goodNews', about: 'peace with Burgundy',
    title: 'Peace at Arras',
    text: 'The Duke of Burgundy has made peace with King Charles at Arras. Frenchmen will no longer fight ' +
      'Frenchmen, and the English are alone.\n\nBut there are a great many soldiers in the kingdom, ' +
      'and fewer and fewer wars to pay them.',
  },
  // The écorcheurs ("flayers"): companies of soldiers who skinned the
  // countryside after Arras, until the king's standing army of 1445 took the
  // best of them in. A few times in those years. Starts the ecorcheurs effect.
  ecorcheursCome: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1435, toYear: 1444,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['ecorcheurs'],
    title: 'The écorcheurs',
    text: 'A band of écorcheurs is in the country. People call them that, the flayers, because they take ' +
      'everything, down to the shirts off people\'s backs. They are the king\'s own soldiers, between wars, ' +
      'and no one punishes them.',
    effect: 'ecorcheurs', effectDays: 40,
  },
  // Famine and plague together in northern France (1437-39).
  hunger1438: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1438, season: 'Spring', day: 5 },
    memory: 'badNews', about: 'hunger and plague',
    title: 'Hunger and plague',
    text: 'Two bad harvests in a row, and the war on top of them: in the towns the poor are dying of hunger in the ' +
      'streets, and wolves come into Paris at night. Now the plague has come back to finish what hunger began.',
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
    text: 'The collectors of the taille are here, with the list of what each household owes the king this year. ' +
      'The nobles and the clergy pay nothing: it is for peasants to pay.',
    pay: 'Pay the taille', refuse: 'Refuse',
    refuseText: 'Refusing the king\'s men will make enemies: raids twice as likely for 20 days.',
    refuseEffect: 'defiedTheKing', refuseEffectDays: 20,
    nothing: 'They find nothing worth taking, write the village down as poor, and ride on.',
  },
  // The battle of Castillon (17 July 1453): the end of the Hundred Years' War.
  endOfWar: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1453, season: 'Summer', day: 6 },
    memory: 'goodNews', about: 'the end of the war',
    title: 'The war is over',
    text: 'At Castillon, in Gascony, the king\'s cannon have destroyed the last English army, and old Talbot, ' +
      'their great captain, is dead. Normandy was won back three years ago, and Bordeaux cannot hold out for long.\n\n' +
      'Soon the English will keep only Calais. After more than a hundred years, the war is over.',
  },
  // Refugees in the later war years (see refugees above; the same choice).
  refugeesLater: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['warNearby', 'armyNearby', 'freeCompanies', 'ecorcheurs'],
    years: [[1365, 1453]], chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    text: '{name} has come down the road with a bundle and nothing else. Soldiers burned {his} village ' +
      'and drove off the animals, and {his} family is scattered or dead. English or Armagnac, Burgundian or ' +
      'a company serving no one: to {him} they were all the same. {She} is {age} years old.\n\n' +
      'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
  },
  // Soldiers living off the land in the later war years and with the
  // companies (see soldiers above; the same choice).
  routiersPatis: {
    places: { europe: 1 },
    run: 'demandDues', effects: ['warNearby', 'armyNearby', 'freeCompanies', 'ecorcheurs'],
    years: [[1360, 1453]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.03,
    take: { food: 0.25 },
    title: 'Soldiers at the gate',
    text: 'A company of armed men has stopped at the edge of the village. Their captain says the village is ' +
      'now under his protection, and protection must be paid for: food for his men, now, or they will help themselves.',
    pay: 'Give them food', refuse: 'Refuse',
    refuseText: 'If you refuse, they will come and take it.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is bare. They curse the village and ride on.',
  },
});
