// data/events-early-modern.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Early Modern era (1500-1788): France, the epidemics of the
//  Americas, the mines of Potosí (South America), the slave raids (Africa,
//  North America), the Qing conquest (Asia), the Bambara wars of Ségou
//  (Africa) and the American Revolution (North America).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means.

Object.assign(EFFECTS, {
  // A year of hunger: a bad harvest is almost certain (it ends when the
  // harvest comes, see rollHarvest). For the great famines of 1661, 1693,
  // 1709, 1740 and 1788.
  famineYear: {
    name: 'A Year of Hunger', tension: 30, harvest: { good: 0, bad: 4 },
    text: 'This summer\'s harvest will almost certainly be bad. Store as much food as you can.',
  },
  // The Great Frost of 1709: far colder than an ordinary hard winter.
  // (Kept short: a room alone isn't warm enough for it.)
  greatFrost: {
    name: 'The Great Frost', tension: 15, cold: 14, chance: { heavySnow: 2 },
    text: 'Keep everyone inside, in the warmest rooms.',
    endNote: 'The great frost is over.',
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
    chronicle: 'Smallpox in the village.',
    text: '{Sick} {has|have} a high fever and bad pains in the back, and red spots are coming out on the face and ' +
      'hands. It is smallpox.\n\nIt spreads easily to those close by. Those who have had it before are safe.',
  },
  // The Wars of Religion: the massacre of Protestants at Wassy (1 March
  // 1562) starts thirty-six years of civil war.
  warsOfReligion: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1562, season: 'Spring', day: 1 },
    memory: 'badNews', about: 'war between Catholics and Huguenots',
    tension: 20,
    title: 'Massacre at Wassy',
    chronicle: 'Protestants massacred at Wassy. The wars of religion began.',
    text: 'The Duke of Guise\'s men have attacked the Protestants of Wassy while they sang psalms in a barn, and ' +
      'killed dozens of them. The Protestants, whom people call Huguenots, are taking up arms.\n\nThere will be ' +
      'war between Catholics and Protestants in France.',
  },
  // Saint Bartholomew's Day (24 August 1572): the massacre of the Huguenots
  // in Paris, then in the towns of the provinces.
  saintBartholomew: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1572, season: 'Summer', day: 10 },
    memory: 'badNews', about: 'the massacre in Paris',
    tension: 15,
    title: 'Saint Bartholomew\'s Day',
    chronicle: 'The Huguenots murdered in Paris on Saint Bartholomew\'s Day.',
    text: 'The Huguenot lords had come to Paris for the wedding of the king\'s sister to their prince, Henri of ' +
      'Navarre. At dawn on Saint Bartholomew\'s Day the bells rang, and the killing began. Thousands of ' +
      'Protestants have been murdered in the streets, and it is spreading to other towns.',
  },
  // The Edict of Nantes (April 1598): Henri IV ends the wars of religion.
  edictNantes: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1598, season: 'Spring', day: 5 },
    memory: 'goodNews', about: 'peace',
    title: 'The Edict of Nantes',
    chronicle: 'The Edict of Nantes signed. Peace between the religions.',
    text: 'King Henri has signed an edict at Nantes that lets the Huguenots worship in their own way, in places of ' +
      'their own. After thirty-six years, the wars of religion are over.\n\nThe king is said to want every peasant ' +
      'to have a chicken in the pot on Sundays.',
  },
  // The war comes close in the wars of religion (1562-98) and the Fronde
  // (1648-53). The same warNearby effect as in the Middle Ages.
  warNearbyLater: {
    places: { europe: 1 },
    run: 'showNews', years: [[1562, 1598], [1648, 1653]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.015, notDuring: ['warNearby', 'armyNearby'],
    title: 'Soldiers in the country',
    chronicle: 'Soldiers plundered villages nearby.',
    text: 'There are armed men in the country. They are not being paid, so whichever side they are on, they live off ' +
      'the villages they pass. Some nearby have already been plundered.',
    effect: 'warNearby', effectDays: 40,
  },
  // Refugees of the wars of religion, the war with Spain and the Fronde.
  refugeesEarlyModern: {
    places: { europe: 1 },
    run: 'offerRefugee', effects: ['warNearby', 'armyNearby'],
    years: [[1562, 1598], [1635, 1659]], chancePerDay: 0.04, food: 20,
    title: '{name}, a refugee',
    chronicle: 'A refugee, {name}, came from a plundered village.',
    text: '{name} has walked for days to get here. Soldiers plundered {his} village and drove off the animals, and ' +
      '{his} family is scattered or dead. {She} is {age} years old.\n\nWill you take {him} in, hungry as {she} is, ' +
      'or send {him} on to the next village?',
  },
  // Henri IV is murdered by Ravaillac in Paris (14 May 1610).
  henriKilled: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1610, season: 'Spring', day: 9 },
    memory: 'badNews', about: 'the good king killed',
    title: 'The king is murdered',
    chronicle: 'King Henri murdered in Paris.',
    text: 'King Henri is dead. His coach was stuck in a narrow street in Paris when a man jumped onto the wheel and ' +
      'stabbed him with a knife. The new king, Louis, is eight years old.',
  },
  // A great plague wave (1628-31), from Lyon across much of France.
  plagueLyon: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1628, season: 'Summer', day: 9 },
    title: 'Plague at Lyon',
    chronicle: 'Plague at Lyon, brought by soldiers from Italy.',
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
    tension: 10,
    title: 'La Rochelle has fallen',
    chronicle: 'La Rochelle surrendered to the king after fourteen months.',
    text: 'After a siege of fourteen months, La Rochelle has surrendered to the king and Cardinal Richelieu. Four in ' +
      'five of its people died of hunger. The Huguenots may keep their faith, but they lose their towns and their ' +
      'soldiers.',
  },
  // France declares war on Spain (May 1635), joining the Thirty Years' War.
  warWithSpain: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1635, season: 'Spring', day: 9 },
    memory: 'badNews', about: 'war with Spain',
    tension: 15,
    title: 'War with Spain',
    chronicle: 'War declared on the King of Spain.',
    text: 'France has declared war on the King of Spain. Cardinal Richelieu wants to break the power of the ' +
      'Habsburgs, and is joining the great war that has gone on in Germany for seventeen years.\n\nSoldiers will ' +
      'be passing through, and villages will have to feed and house them.',
  },
  // The year of Corbie: a Spanish army comes out of the Netherlands, takes
  // Corbie (15 August 1636), and its cavalry raids to within a few days of
  // Paris (a 2 in 5 chance that summer).
  spanishInvasion: {
    places: { europe: 1 },
    run: 'showNews', fromYear: 1636, toYear: 1636,
    seasons: ['Summer'], chancePerDay: 0.05, once: true, notDuring: ['armyNearby'],
    title: 'The Spaniards are coming',
    chronicle: 'The Spaniards took Corbie. Their horsemen burned far to the south.',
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
    chronicle: 'Soldiers billeted on the village for the winter.',
    text: 'A company of the king\'s soldiers has arrived with orders to spend the winter in the village. They will ' +
      'eat your food and burn your wood.',
    pay: 'Feed them', refuse: 'Bar the doors',
    refuseText: 'If you refuse, they will take what they want by force.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is empty, and they move on to the next village.',
  },
  // The Fronde: Paris rises against Mazarin (the barricades, 26 August 1648),
  // and five years of civil war follow.
  fronde: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1648, season: 'Summer', day: 10 },
    tension: 20,
    title: 'Barricades in Paris',
    chronicle: 'Barricades in Paris against Cardinal Mazarin.',
    text: 'Paris has risen against Cardinal Mazarin, who rules for the young King Louis and his mother. The streets ' +
      'are full of barricades, and the great princes are choosing sides.\n\nPeople call it the Fronde, after the ' +
      'slings that the boys of Paris use against the watch. There will be armies in the country again.',
  },
  // The famine of 1661-62, as Louis XIV began to rule (the crisis of the
  // accession), after a cold, wet year.
  hunger1661: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1661, season: 'Spring', day: 3 },
    title: 'A cold, wet spring',
    chronicle: 'Rain since autumn. The grain rotted, and bread doubled in price.',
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
    chronicle: 'The Edict of Nantes revoked by King Louis.',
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
    chronicle: 'The great famine. People ate bread of bran and nettles.',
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
    chronicle: 'The Great Frost. The wine froze in the barrels.',
    text: 'On the night after Epiphany it turned colder than anyone can remember. The wine is freezing in the ' +
      'barrels, birds fall dead out of the sky, and travellers are found frozen on the roads.',
    effect: 'greatFrost', effectDays: 5,
  },
  // ...so the harvest of 1709 failed.
  frostKilledWheat: {
    places: { europe: 1 },
    run: 'showNews', once: true, after: 'greatFrost',
    date: { year: 1709, season: 'Spring', day: 2 },
    memory: 'badNews', about: 'the frozen wheat',
    title: 'The wheat is dead',
    chronicle: 'The winter wheat found dead under the snow.',
    text: 'The snow has melted, and the winter wheat underneath is black. The frost killed it in the ground. Many ' +
      'are sowing barley instead, but it will not be enough.',
    effect: 'famineYear', effectDays: 20,
    spirit: 'hardyFolk',   // (those who lived through the frost; a gameplay guess)
  },
  // The plague of Marseille (from June 1720), the last great plague in
  // France: a wall was built across Provence to hold it in, and it held.
  plagueProvence: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    lesson: 'plagueLessons',
    date: { year: 1720, season: 'Summer', day: 5 },
    memory: 'badNews', about: 'the plague at Marseille',
    tension: 10,
    title: 'Plague at Marseille',
    chronicle: 'Plague at Marseille. Provence closed off.',
    text: 'A ship from the East has brought the plague to Marseille, and half the city is dying. The king has sent ' +
      'soldiers to close off Provence. Anyone who tries to leave will be put to death, and there is talk of a wall ' +
      'across the hills.',
  },
  // The famine of 1740, after the bitter winter of 1739-40.
  famine1740: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1740, season: 'Spring', day: 2 },
    title: 'A late spring',
    chronicle: 'A late spring. The autumn sowing died.',
    text: 'Snow lay into April this year. The autumn sowing has died, and what is coming up is thin and late. The ' +
      'price of bread is climbing every week.',
    effect: 'famineYear', effectDays: 20,
  },
  // The Flour War (April-May 1775): riots over the price of bread, after
  // the grain trade was set free.
  flourWar: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1775, season: 'Spring', day: 7 },
    tension: 10,
    title: 'The Flour War',
    chronicle: 'Crowds seized grain in the markets: the Flour War.',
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
    chronicle: 'Hail as big as eggs flattened the grain.',
    text: 'A storm came out of the west with hailstones as big as eggs. In an hour it flattened the grain, stripped ' +
      'the vines and killed animals in the fields, from the Loire almost to Flanders.\n\nPeople are angry, and ' +
      'want the king to do something.',
    effect: 'famineYear', effectDays: 10,
  },

  // ----- THE SLAVE TRADE -----
  // Slave raids in West Africa, for the Atlantic trade and the trade across
  // the desert (at their worst in the 1700s; the Atlantic trade went on,
  // banned, until the 1850s). Anyone they catch is gone for good.
  slaveRaid: {
    places: { africa: 1 },
    run: 'checkRaid', years: [[1550, 1850]], seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true,
    chancePerDay: 0.006, size: 1, captives: 2, who: 'Slave raiders',
    title: 'Slave raiders!',
    chronicle: 'Slave raiders came hunting people.',
    text: '{who} are coming: {count} armed {raiders}, hunting people to sell to the traders on the coast and ' +
      'across the desert.\n\nDraft your villagers (R) to fight them off. Anyone they catch will be chained and ' +
      'marched away, never to come back. Villagers who aren\'t drafted will run.',
  },
  // The Indian slave trade of Carolina (1670-1715): war parties armed with
  // English guns raided the villages of the woodlands for captives, until
  // the Yamasee War.
  slaveRaidNA: {
    places: { northAmerica: 1 },
    run: 'checkRaid', years: [[1670, 1715]], seasons: ['Spring', 'Summer', 'Autumn'], notFirstYear: true,
    chancePerDay: 0.006, size: 1, captives: 2, who: 'Slave raiders',
    title: 'Slave raiders!',
    chronicle: 'Slave raiders came hunting people, armed with English guns.',
    text: '{who} are coming: {count} {raiders}, armed with guns bought from the English of Carolina. They hunt ' +
      'people to sell to the traders, who ship them to the sugar islands.\n\nDraft your villagers (R) to fight them ' +
      'off. Anyone they catch will never come back. Villagers who aren\'t drafted will run.',
  },
  // In the Andes, news only: Africans brought in chains to Peru (from the 1530s).
  slaveTradeSA: {
    places: { southAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1560, season: 'Summer', day: 3 },
    title: 'Ships from Africa',
    chronicle: 'Muleteers told of Africans brought in chains by the Spanish.',
    text: 'Muleteers from the coast say the Spanish have brought thousands of Africans across the sea in chains, to ' +
      'work in their houses, their sugar fields and their mines. In Lima, they say, there are now as many Africans ' +
      'as Spaniards, and some have run away into the hills.',
  },

  // ----- THE QING CONQUEST OF CHINA (1644-1650) -----
  // Li Zicheng's rebels take Beijing and the last Ming emperor hangs himself
  // (April 1644); then the Manchus come through the Shanhai Pass and take
  // Beijing in turn (June 1644).
  beijingFalls: {
    places: { asia: 1 },
    run: 'showNews', once: true,
    date: { year: 1644, season: 'Summer', day: 2 },
    memory: 'badNews', about: 'the fall of the Ming',
    title: 'The fall of the Ming',
    chronicle: 'The Ming fell. The Manchus took Beijing.',
    text: 'Rebels under Li Zicheng took Beijing this spring, and the last Ming emperor hanged himself on the hill ' +
      'behind the palace. Then the general guarding the Great Wall let the Manchus through, and their horsemen ' +
      'took Beijing in turn.\n\nThe Manchus now rule as a new dynasty, the Qing, and their armies are marching ' +
      'south.',
    effect: 'warNearby', effectDays: 40,
  },
  // The new dynasty's soldiers take grain and firewood...
  qingForage: {
    places: { asia: 1 },
    run: 'demandDues', years: [[1644, 1650]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    take: { food: 0.2, wood: 0.1 },
    title: 'Banner soldiers',
    chronicle: 'Banner soldiers came for grain.',
    text: 'Banner soldiers of the new dynasty have come to the village to collect food and firewood for the armies ' +
      'going south.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'If you refuse, they will take it by force.',
    refuseRaid: { who: 'The banner soldiers', size: 1.5 },
    nothing: 'They search the village, find no food or wood, and march on.',
  },
  // ...and raise Chinese troops (the Green Standard army) to finish the
  // conquest of the south.
  qingLevy: {
    places: { asia: 1 },
    run: 'showChoice', years: [[1644, 1650]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.006,
    title: 'Soldiers for the Qing',
    chronicle: 'The Qing demanded two young men for their army.',
    text: 'The new rulers are raising Chinese soldiers, the Green Standard army, to finish the conquest of the south. ' +
      'The village must send two young men.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Hide them', outcomes: [{ raid: { who: 'The banner soldiers', size: 1.5 } }] },
    ],
  },

  // ----- THE SAHEL: THE BAMBARA KINGDOM OF SÉGOU (1712-1755) -----
  // Biton Coulibaly makes himself king at Ségou, on the Niger (about 1712),
  // and builds an army, the tonjon, that raids and taxes the villages around.
  segouRises: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 1712, season: 'Spring', day: 4 },
    tension: 15,
    title: 'A king at Ségou',
    chronicle: 'Biton Coulibaly made himself king at Ségou.',
    text: 'Upriver, at Ségou, a hunter named Biton Coulibaly has made himself king. His army, the tonjon, made of ' +
      'captives and young men sworn to him, is raiding every village that will not pay him tribute, and his war ' +
      'canoes rule the river.',
  },
  // While Biton lives, his army wants young men...
  segouLevy: {
    places: { africa: 1 },
    run: 'showChoice', years: [[1712, 1755]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.006,
    title: 'Ségou wants men',
    chronicle: 'Ségou\'s messengers came for young men.',
    text: 'Messengers from Ségou have come. The king is at war again, and the tonjon needs young men: two from this ' +
      'village. Others have paid in grain instead.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Send grain instead', outcomes: [{ takeShare: { food: 0.3 } }] },
      { label: 'Hide them', outcomes: [{ raid: { who: 'Warriors of Ségou', size: 1.5 } }] },
    ],
  },
  // ...and food for the army.
  segouTribute: {
    places: { africa: 1 },
    run: 'demandDues', years: [[1712, 1755]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.008,
    take: { food: 0.15 },
    title: 'Tribute for Ségou',
    chronicle: 'The king of Ségou\'s men came for tribute.',
    text: 'The king of Ségou\'s men have come for tribute: grain for the army, as every village along the river must pay.',
    pay: 'Pay the tribute', refuse: 'Refuse',
    refuseText: 'If you refuse, the tonjon will come and take it.',
    refuseRaid: { who: 'Warriors of Ségou', size: 1.5 },
    nothing: 'They find the stores empty and paddle on.',
  },

  // ----- THE AMERICAN REVOLUTION (1775-1783) -----
  // The fighting at Lexington and Concord (19 April 1775).
  lexington: {
    places: { northAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1775, season: 'Spring', day: 7 },
    memory: 'badNews', about: 'war in the colonies',
    tension: 20,
    title: 'War in the colonies',
    chronicle: 'The colonists fought the King\'s soldiers at Lexington.',
    text: 'At Lexington and Concord, near Boston, the colonists\' militia has fought the King\'s soldiers and chased ' +
      'them all the way back to the city. The colonies are rising against the King.\n\nBoth sides will be looking ' +
      'for men and food.',
  },
  // A militia company wants men for a season's service. Refusing makes
  // enemies of the hotheads (on one side or the other). From 1776: until then
  // this is a Native town (see northAmerica in PLACES), as in armyForageNA.
  militiaCall: {
    places: { northAmerica: 1 },
    run: 'showChoice', years: [[1776, 1783]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.008,
    title: 'The militia',
    chronicle: 'A militia captain came with a drum, looking for men.',
    text: 'A militia captain has come with a drum and a list. He needs men for a season\'s service, and wants two ' +
      'from this village.',
    choices: [
      { label: 'Send two men', outcomes: [{ sendAway: 'militia', who: 'men', count: 2 }] },
      { label: 'Refuse', outcomes: [{ raid: { who: 'Angry militiamen', size: 1 } }] },
    ],
  },
  // Foragers of both armies take grain and cattle (here, food).
  armyForageNA: {
    places: { northAmerica: 1 },
    run: 'demandDues', years: [[1776, 1783]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.008,
    take: { food: 0.2 },
    title: 'Army foragers',
    chronicle: 'Army foragers took cattle and grain for paper money.',
    text: 'Foragers from one of the armies have come with wagons to take cattle and grain. They pay in paper money, ' +
      'which no one trusts.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'If you refuse, they will take it by force.',
    refuseRaid: { who: 'The foragers', size: 1.5 },
    nothing: 'They find the stockpile empty and drive on.',
  },
  // France allies with the Americans (February 1778): news in Europe.
  franceJoinsAmerica: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1778, season: 'Spring', day: 3 },
    title: 'An alliance with the Americans',
    chronicle: 'The King made an alliance with the American rebels.',
    text: 'The King has signed an alliance with the American rebels, who are fighting the King of England for their ' +
      'freedom. France is at war with England again, and the sailors of the coast are being called to the ' +
      'fleet.\n\nIn the village, people expect higher taxes.',
  },
});

// ----- THE EPIDEMICS OF THE AMERICAS, AND SMALLPOX IN CHINA -----
// Sicknesses from across the sea, that nobody in the Americas had met before.
// They killed far more people than any war. In the game the ones who fall sick
// have the closest entry of DISEASES. Days and seasons are guesses.
// (Apart from the list above, because the last two are built on EVENTS.smallpox.)
Object.assign(EVENTS, {
  // 1616-1619: most of the people of the New England coast died. The colonists
  // called it a plague; which sickness it was is still disputed.
  epidemicNA1617: {
    places: { northAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1617, season: 'Summer', day: 3 },
    disease: 'plague', firstSick: 2,
    spirit: 'plagueScarred', lesson: 'plagueLessons', tension: 40,
    title: 'A sickness nobody knows',
    chronicle: 'A sickness nobody knew came up from the coast, and the towns by the sea fell silent.',
    text: 'Traders say that whole towns on the coast are empty, with nobody left to bury the dead. Now the sickness ' +
      'has come here: {sick} {has|have} fallen sick with a burning fever. Nobody has seen it before, and no healer knows ' +
      'what to do.\n\nIt spreads to those who stay close to the sick. The sick cannot work, and many of them will die.',
  },
  // 1633-1634: smallpox, from the coast to the Mohawk and the Great Lakes.
  epidemicNA1634: {
    places: { northAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1634, season: 'Autumn', day: 3 },
    disease: 'smallpox', firstSick: 2,
    lesson: 'plagueLessons', tension: 35,
    title: 'The spotted sickness',
    chronicle: 'Smallpox came from the coast. Half the Mohawk, they said, were dead.',
    text: 'It came from the strangers\' towns on the coast and followed the rivers inland. Among the Mohawk, people say, ' +
      'half have died of it. Now {sick} {has|have} a high fever, and red spots are coming out on the face and ' +
      'hands.\n\nIt is smallpox. It spreads easily to those close by. Those who live through it are safe from it.',
  },
  // The Andes: Cusco's chronicles tell of epidemics from about 1524, before the
  // Spanish came themselves. (Whether that first one was smallpox is disputed.)
  epidemicSA1525: {
    places: { southAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1525, season: 'Summer', day: 6 },
    disease: 'smallpox', firstSick: 2,
    spirit: 'plagueScarred', lesson: 'plagueLessons', tension: 40,
    title: 'A sickness from the north',
    chronicle: 'A sickness nobody knew came down the Inca\'s road from the north.',
    text: 'The runners on the Inca\'s road bring bad news from the north: a sickness that nobody knows is killing lords ' +
      'and farmers alike. It has come down the road as fast as they have. {Sick} {has|have} fallen sick with a burning ' +
      'fever and sores on the skin.\n\nIt spreads easily to those close by. Those who live through it are safe from it.',
  },
  epidemicSA1558: {
    places: { southAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1558, season: 'Autumn', day: 2 },
    disease: 'smallpox', firstSick: 1,
    lesson: 'plagueLessons', tension: 25,
    title: 'Smallpox in the valley',
    chronicle: 'Smallpox went through the valley again.',
    text: 'The sickness that killed so many in our parents\' time is in the towns again, and it is worst for the young, ' +
      'who have never had it. In the village, {sick} {has|have} a high fever and red spots on the face and hands.\n\n' +
      'It spreads easily to those close by. Those who have had it before are safe.',
  },
  epidemicSA1589: {
    places: { southAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1589, season: 'Autumn', day: 5 },
    disease: 'smallpox', firstSick: 2,
    lesson: 'plagueLessons', tension: 35,
    title: 'The great smallpox',
    chronicle: 'A great smallpox came over the mountains, from town to town.',
    text: 'A great sickness is crossing the mountains from town to town, and many have died in Cusco. Now {sick} ' +
      '{has|have} a high fever and red spots on the face and hands.\n\nIt is smallpox. It spreads easily to those close ' +
      'by. Those who have had it before are safe.',
  },
  // 1719-1720: the worst epidemic of the colonial Andes, from Potosí to Cusco.
  // (Perhaps influenza: disputed. The game has the plague for it, as deadly.)
  epidemicSA1720: {
    places: { southAmerica: 1 },
    run: 'startOutbreak', once: true,
    date: { year: 1720, season: 'Summer', day: 4 },
    disease: 'plague', firstSick: 2,
    spirit: 'plagueScarred', lesson: 'plagueLessons', tension: 40,
    title: 'The great pestilence',
    chronicle: 'The great pestilence came to the valley from Potosí.',
    text: 'The pestilence that emptied the streets of Potosí last year has reached the valleys of Cusco. {Sick} {has|have} ' +
      'fallen sick with a burning fever and pains in the head.\n\nIt spreads to those who stay close to the ' +
      'sick. The sick cannot work, and many of them will die.',
  },
  // After that, now and then, as in Europe (see smallpox above).
  smallpoxAmericas: {
    ...EVENTS.smallpox, places: { northAmerica: 1, southAmerica: 1 }, fromYear: 1641,
  },
  // China knew it long before: a common sickness of children by the Song (960).
  smallpoxAsia: {
    ...EVENTS.smallpox, places: { asia: 1 }, fromYear: 960,
  },

  // ----- THE ANDES: THE MINES OF POTOSÍ (1573-1812) -----
  // Viceroy Toledo made sixteen provinces send about one man in seven to the
  // silver mines each year. Ended by the Cortes of Cádiz in 1812. (The Inca's
  // own mita: see mita in events-middle-ages.js. Which provinces, the price of a
  // hired man and the corregidor's men at the door: simplified.)
  mitaPotosi: {
    places: { southAmerica: 1 },
    run: 'showChoice', years: [[1573, 1812]], seasons: ['Spring'], day: 6, people: 'men', notFirstYear: true,
    title: 'The mita of Potosí',
    chronicle: 'The village was called to send a man to the mines of Potosí.',
    text: 'It is time for the mita again. By the viceroy\'s order the villages of the mountains send men to the silver ' +
      'mines of Potosí, weeks of walking from here, to carry ore up the ladders in the dark. This village must send ' +
      'one, for a year. Not everyone comes back.',
    choices: [
      { label: 'Send one man', outcomes: [{ sendAway: 'mines', who: 'men', count: 1 }] },
      { label: 'Pay for a hired man', outcomes: [{ takeShare: { food: 0.25 } }] },
      { label: 'Refuse', outcomes: [{ raid: { who: 'The corregidor\'s men', size: 1.5 } }] },
    ],
  },
});
