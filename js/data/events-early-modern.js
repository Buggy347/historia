// data/events-early-modern.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Early Modern era (1500-1788).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means.

Object.assign(EFFECTS, {
  // A year of hunger: a bad harvest is almost certain (it ends when the
  // harvest comes, see rollHarvest). For the great famines of 1661, 1693,
  // 1709, 1740 and 1788.
  famineYear: {
    name: 'A year of hunger', harvest: { good: 0, bad: 4 },
    text: 'This summer\'s harvest will almost surely be a bad one. Every bit of food stored now will count.',
  },
  // The Great Frost of 1709: far colder than an ordinary hard winter.
  // (Kept short: a room alone isn't warm enough for it.)
  greatFrost: {
    name: 'The Great Frost', cold: 14,
    text: 'For the next days it will be 14 °C colder than usual. Keep everyone inside, in the warmest rooms.',
    endNote: 'The great frost has broken at last.',
  },
});

Object.assign(EVENTS, {
  // Dates: the calendar year turns in spring, so January 1709 is Winter 1708.
  // Smallpox, now and then (about once in 15 years), until vaccination.
  smallpox: {
    places: { europe: 1 },
    run: 'startOutbreak', fromYear: 1500, toYear: 1800,
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.002,
    disease: 'smallpox', firstSick: 1,
    title: 'Smallpox',
    text: 'One of your people has a high fever and terrible pains in the back, and now red spots are coming out ' +
      'on the face and hands. It is the small pox.\n\nIt passes easily to those close by. Those who have had it ' +
      'before, and carry the scars, are safe.',
  },
  // The Wars of Religion: the massacre of Protestants at Wassy (1 March
  // 1562) starts thirty-six years of civil war.
  warsOfReligion: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1562, season: 'Spring', day: 1 },
    memory: 'badNews', about: 'war between Catholics and Huguenots',
    title: 'Massacre at Wassy',
    text: 'The Duke of Guise\'s men have fallen on the Protestants of Wassy as they sang their psalms in a barn, ' +
      'and killed dozens of them. The Huguenots, as people call the Protestants, are taking up arms.\n\n' +
      'Catholic against Protestant, neighbour against neighbour: France is going to war with itself.',
  },
  // Saint Bartholomew's Day (24 August 1572): the massacre of the Huguenots
  // in Paris, then in the towns of the provinces.
  saintBartholomew: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1572, season: 'Summer', day: 10 },
    memory: 'badNews', about: 'the massacre in Paris',
    title: 'Saint Bartholomew\'s Day',
    text: 'Horrible news from Paris. The Huguenot lords came to the capital for the wedding of the king\'s sister ' +
      'to their prince, Henri of Navarre. On Saint Bartholomew\'s Day, at dawn, the bells rang and the killing began. ' +
      'Thousands of Protestants have been murdered in the streets, and the killing is spreading to other towns.',
  },
  // The Edict of Nantes (April 1598): Henri IV ends the wars of religion.
  edictNantes: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1598, season: 'Spring', day: 5 },
    memory: 'goodNews', about: 'peace',
    title: 'The Edict of Nantes',
    text: 'King Henri has signed an edict at Nantes: the Huguenots may worship in their own way, in their own ' +
      'places, and live in peace. After thirty-six years, the wars of religion are over.\n\n' +
      'They say the king wants every peasant to have a chicken in the pot on Sundays.',
  },
  // The war comes close in the wars of religion (1562-98) and the Fronde
  // (1648-53). The same warNearby effect as in the Middle Ages.
  warNearbyLater: {
    places: { europe: 1 },
    run: 'showNews', years: [[1562, 1598], [1648, 1653]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['warNearby', 'armyNearby'],
    title: 'Soldiers in the country',
    text: 'Armed men are in the country. Whose side they are on hardly matters: unpaid soldiers live off ' +
      'the villages they pass, and villages a day\'s walk away have been plundered.',
    effect: 'warNearby', effectDays: 40,
  },
  // Refugees of the wars of religion, the war with Spain and the Fronde.
  refugeesEarlyModern: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['warNearby', 'armyNearby'],
    years: [[1562, 1598], [1635, 1659]], chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    text: '{name} has come down the road with a bundle and nothing else. Soldiers plundered {his} village ' +
      'and drove off the animals, and {his} family is scattered or dead. Catholic or Huguenot, the king\'s men ' +
      'or the enemy\'s: to {him} they were all the same. {She} is {age} years old.\n\n' +
      'Take {him} in, hungry as {she} is, or send {him} on to the next village?',
  },
  // Henri IV is murdered by Ravaillac in Paris (14 May 1610).
  henriKilled: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1610, season: 'Spring', day: 9 },
    memory: 'badNews', about: 'the good king killed',
    title: 'The king is murdered',
    text: 'King Henri is dead. His coach was stuck in a narrow street in Paris when a man jumped onto the wheel ' +
      'and stabbed him with a knife. The new king, Louis, is eight years old.\n\nThe village mourns the good king.',
  },
  // A great plague wave (1628-31), from Lyon across much of France.
  plagueLyon: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1628, season: 'Summer', day: 9 },
    title: 'Plague at Lyon',
    text: 'The plague has broken out at Lyon, brought by soldiers coming back from Italy, and it is spreading ' +
      'from town to town. The towns are shutting their gates and burning the houses of the sick.',
    effect: 'plagueNearby', effectDays: 40,
  },
  // La Rochelle, the Huguenots' stronghold, surrenders to Richelieu
  // (28 October 1628) after a siege of fourteen months.
  laRochelle: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1628, season: 'Autumn', day: 7 },
    title: 'La Rochelle has fallen',
    text: 'After fourteen months of siege, La Rochelle has surrendered to the king and Cardinal Richelieu. Of the ' +
      'town\'s people, four in five died of hunger. The Huguenots keep their faith, but no longer their towns or soldiers.',
  },
  // France declares war on Spain (May 1635), joining the Thirty Years' War.
  warWithSpain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1635, season: 'Spring', day: 9 },
    memory: 'badNews', about: 'war with Spain',
    title: 'War with Spain',
    text: 'A herald has declared war on the King of Spain. Cardinal Richelieu means to break the power of the ' +
      'Habsburgs, and France is joining the great war that has burned Germany for seventeen years.\n\n' +
      'There will be soldiers on the roads, and soldiers must be fed and housed somewhere.',
  },
  // The year of Corbie: a Spanish army comes out of the Netherlands, takes
  // Corbie (15 August 1636), and its cavalry raids to within a few days of
  // Paris (a 2 in 5 chance that summer).
  spanishInvasion: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1636, toYear: 1636,
    seasons: ['Summer'], chancePerDay: 0.05, once: true, notDuring: ['armyNearby'],
    title: 'The Spaniards are coming',
    text: 'A Spanish army has come out of the Netherlands and taken Corbie, on the Somme. Its Croat horsemen ' +
      'are burning villages far to the south, and in Paris people are packing their carts.',
    effect: 'armyNearby', effectDays: 15,
  },
  // Soldiers in winter quarters: in the war years, a village could be made
  // to house and feed soldiers (the logement des gens de guerre).
  soldiersQuartered: {
    places: { europe: 1 },
    run: 'demandDues', years: [[1635, 1659], [1672, 1678], [1688, 1697], [1701, 1714]],
    seasons: ['Autumn', 'Winter'], chancePerDay: 0.015,
    take: { food: 0.2, wood: 0.1 },
    title: 'Soldiers billeted',
    text: 'A company of the king\'s soldiers has arrived with an order: they are to spend the winter in the village. ' +
      'They will eat your food and burn your wood, and their officers make it clear that the order is not a request.',
    pay: 'Feed them', refuse: 'Bar the doors',
    refuseText: 'If you refuse, they will take what they want by force.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is bare. They curse the village and move on to the next one.',
  },
  // The Fronde: Paris rises against Mazarin (the barricades, 26 August 1648),
  // and five years of civil war follow.
  fronde: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1648, season: 'Summer', day: 10 },
    title: 'Barricades in Paris',
    text: 'Paris has risen against Cardinal Mazarin, who rules for the young King Louis and his mother. ' +
      'The streets are full of barricades, and the great princes are choosing sides.\n\n' +
      'People call it the Fronde, after the slings that the boys of Paris use against the watch. ' +
      'It may sound like a game, but there will be armies in the country again.',
  },
  // The famine of 1661-62, as Louis XIV began to rule (the crisis of the
  // accession), after a cold, wet year.
  hunger1661: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1661, season: 'Spring', day: 3 },
    title: 'A cold, wet spring',
    text: 'The rain has not stopped since the autumn. The grain is rotting in the fields, the price of bread ' +
      'has doubled, and in the towns the poor are already queuing at the convents for soup.',
    effect: 'famineYear', effectDays: 20,
  },
  // The Revocation of the Edict of Nantes (18 October 1685): Protestantism
  // is banned, and many Huguenots flee abroad.
  revocation: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1685, season: 'Autumn', day: 6 },
    title: 'The Edict of Nantes revoked',
    text: 'King Louis has revoked his grandfather\'s Edict of Nantes. The Protestant religion is forbidden in France: ' +
      'its temples are to be pulled down and its ministers banished. Dragoons are billeted in Huguenot houses ' +
      'until the families convert.\n\nMany Huguenots are leaving in secret for Holland, England or Prussia.',
  },
  // The great famine of 1693-94, after the wet summer of 1692 and a cold
  // spring: more than a million dead in France.
  greatFamine: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1693, season: 'Spring', day: 5 },
    memory: 'badNews', about: 'the famine',
    title: 'The great famine',
    text: 'Last year\'s harvest was poor, and this spring is cold and wet again. There is no grain left in the ' +
      'markets, and people are eating bread made of bran, ferns and nettles. In the towns, the dead lie in the streets.',
    effect: 'famineYear', effectDays: 20,
  },
  // The Great Frost of 1709 (from 6 January): the coldest winter in five
  // hundred years. Rivers froze, the vines and fruit trees died, and the
  // winter wheat froze in the ground...
  greatFrost: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1708, season: 'Winter', day: 5 },
    title: 'The Great Frost',
    text: 'On the night after Epiphany the cold came down like nothing anyone has ever known. The wine is freezing ' +
      'in the barrels, birds fall dead out of the sky, and travellers are found frozen on the roads.',
    effect: 'greatFrost', effectDays: 5,
  },
  // ...so the harvest of 1709 failed.
  frostKilledWheat: {
    places: { europe: 1 },
    run: 'showNews', once: true, after: 'greatFrost',
    date: { year: 1709, season: 'Spring', day: 2 },
    memory: 'badNews', about: 'the frozen wheat',
    title: 'The wheat is dead',
    text: 'The snow has melted, and underneath it the winter wheat is black. The frost killed it in the ground. ' +
      'Many are sowing barley in its place, but it will not be enough.',
    effect: 'famineYear', effectDays: 20,
  },
  // The plague of Marseille (from June 1720), the last great plague in
  // France: a wall was built across Provence to hold it in, and it held.
  plagueProvence: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1720, season: 'Summer', day: 5 },
    memory: 'badNews', about: 'the plague at Marseille',
    title: 'Plague at Marseille',
    text: 'A ship from the East has brought the plague to Marseille, and half the city is dying. The king has sent ' +
      'soldiers to close off Provence: no one may leave, on pain of death, and there is talk of a wall across ' +
      'the hills to keep it in.\n\nPeople pray that it holds.',
  },
  // The famine of 1740, after the bitter winter of 1739-40.
  famine1740: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1740, season: 'Spring', day: 2 },
    title: 'A late spring',
    text: 'The winter would not end. Snow lay into April, the autumn sowing has died, and what is coming up ' +
      'is thin and late. The price of bread is climbing every week.',
    effect: 'famineYear', effectDays: 20,
  },
  // The Flour War (April-May 1775): riots over the price of bread, after
  // the grain trade was set free.
  flourWar: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1775, season: 'Spring', day: 7 },
    title: 'The Flour War',
    text: 'The price of bread has doubled since the king set the grain trade free. In the markets around Paris, ' +
      'crowds are seizing grain and flour and selling it at what they call a fair price. The king has sent soldiers, ' +
      'and two of the rioters have been hanged.',
  },
  // The hailstorm of 13 July 1788 ruined the harvest across northern France
  // (here a little earlier, before the game's harvest at the start of
  // summer), and the dear bread of the next spring helped start the Revolution.
  hail1788: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1788, season: 'Spring', day: 10 },
    memory: 'badNews', about: 'the hailstorm',
    title: 'Hail',
    text: 'A storm came out of the west with hailstones as big as eggs. In an hour it flattened the grain, ' +
      'stripped the vines and killed animals in the fields, from the Loire almost to Flanders.\n\n' +
      'There will be little harvest this year, and people are angry. They say the king must do something.',
    effect: 'famineYear', effectDays: 10,
  },
});
