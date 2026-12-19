// data/events-modern.js - part of Historia (see DESIGN.md for how the files fit together).
//  History of the Modern era (1789-1860): the French Revolution and Napoleon
//  (Europe), Haiti and Mexico as news, the gold rushes (North America,
//  Oceania), the wars of independence in Peru (South America), and the
//  Fulani jihad (Africa).
//  Added to EFFECTS and EVENTS (data/events.js, loaded before this file), the
//  same way the colony scene's files add methods to it. See events.js for
//  what each field means. (Dates: the calendar year turns in spring, so
//  January 1804 is Winter 1803.)

Object.assign(EFFECTS, {
  // The Fulani jihad in the Hausa lands (1804-1812).
  jihadWars: {
    name: 'War of the jihad', chance: { raid: 3 }, raiders: 'Fulani horsemen',
    text: 'The war of the jihad is close, and horsemen raid the villages that have not submitted.',
    endNote: 'The fighting has moved away from the village.',
  },
});

Object.assign(EVENTS, {
  // ----- THE FRENCH REVOLUTION (1789-1799) -----
  // The storming of the Bastille (14 July 1789).
  bastille: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1789, season: 'Summer', day: 4 },
    title: 'The Bastille has fallen',
    chronicle: 'The people of Paris stormed the Bastille.',
    text: 'In Paris, the people have stormed the Bastille, the old fortress where the king kept his prisoners, and ' +
      'carried its governor\'s head through the streets on a pike. The king has given in to the Assembly.\n\n' +
      'In the countryside, rumours fly that the lords are hiring brigands to burn the harvest. Nobody knows what will happen next.',
  },
  // The night of 4 August 1789: the Assembly abolishes the feudal dues and
  // the tithe (last collected in 1790).
  feudalDuesAbolished: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1789, season: 'Summer', day: 6 },
    memory: 'goodNews', about: 'the end of the feudal dues',
    title: 'The end of the dues',
    chronicle: 'The lords\' dues abolished in one night.',
    text: 'In one night, the National Assembly in Versailles has abolished the lords\' rights and dues, and the tithe ' +
      'is to end too. Nobles stood up one after another to give up their privileges, in tears.\n\n' +
      'In the village, people can hardly believe it.',
  },
  // The levée en masse (23 August 1793): every young man to the armies.
  leveeEnMasse: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1793, season: 'Summer', day: 7 },
    memory: 'badNews', about: 'the levée en masse',
    title: 'The levée en masse',
    chronicle: 'The levée en masse decreed.',
    text: 'The Republic is at war with half of Europe, and the Convention has decreed the levée en masse: "The young ' +
      'men shall go to battle; the married men shall forge arms and carry food; the women shall make tents and serve ' +
      'in the hospitals; the children shall turn old linen into bandages."',
  },
  // The Republic's levies (1793-1799).
  revolutionLevy: {
    places: { europe: 1 },
    run: 'showChoice', years: [[1793, 1799]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.008,
    title: 'The Republic needs soldiers',
    chronicle: 'The Republic called for our young men.',
    text: 'An official from the district has come with a tricolour sash and a list. The armies of the Republic need ' +
      'men, and the village must send two of its young men.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Hide them in the woods', outcomes: [{ raid: { who: 'The gendarmes', size: 1 } }] },
    ],
  },
  // The requisitions of grain and firewood for the armies and Paris (1793-1795).
  revolutionRequisition: {
    places: { europe: 1 },
    run: 'demandDues', years: [[1793, 1795]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    take: { crops: 0.2, wood: 0.1 },
    title: 'Requisition',
    chronicle: 'Commissioners requisitioned grain and wood.',
    text: 'Commissioners of the Republic have come with soldiers and a printed order: grain and firewood for the armies ' +
      'and for Paris, at the price the law fixes. Those who hide grain are enemies of the people.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'If you refuse, the soldiers will search the village and take it.',
    refuseRaid: { who: 'The National Guard', size: 1 },
    nothing: 'They search the barns, find nothing worth taking, and write the village down as poor.',
  },

  // ----- NAPOLEON (1804-1815) -----
  // Napoleon crowns himself Emperor at Notre-Dame (2 December 1804).
  napoleonEmperor: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1804, season: 'Winter', day: 1 },
    title: 'An emperor',
    chronicle: 'Napoleon crowned himself Emperor at Notre-Dame.',
    text: 'At Notre-Dame in Paris, before the Pope himself, Napoleon Bonaparte has taken the crown and put it on his ' +
      'own head. France has an emperor now.\n\nThe old soldiers in the village cheer. The mothers of young men are quieter.',
  },
  // The conscription: every year, the young men of twenty draw lots. A
  // family with money could pay a substitute.
  napoleonConscription: {
    places: { europe: 1 },
    run: 'showChoice', years: [[1804, 1814]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    title: 'The conscription',
    chronicle: 'Two of our young men drew bad numbers in the conscription.',
    text: 'The young men of the village have drawn their lots at the town hall, and two have drawn bad numbers. ' +
      'They must join the Emperor\'s army. A family with enough to sell can pay a substitute to go instead.',
    choices: [
      { label: 'Send them', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Pay substitutes with grain', outcomes: [{ takeShare: { food: 0.4 } }] },
      { label: 'Hide them in the woods', outcomes: [{ raid: { who: 'The gendarmes', size: 1 } }] },
    ],
  },
  // Soldiers billeted in the village, eating its food (1803-1815).
  billetedSoldiers: {
    places: { europe: 1 },
    run: 'demandDues', years: [[1803, 1815]], seasons: ['Autumn', 'Winter'], chancePerDay: 0.008,
    take: { food: 0.2, wood: 0.1 },
    title: 'Soldiers billeted',
    chronicle: 'A battalion billeted on the village.',
    text: 'A battalion on the march has stopped for the winter, and its quartermaster has chalked the number of ' +
      'soldiers on every door. They will eat your food and burn your wood until spring.',
    pay: 'Feed them', refuse: 'Bar the doors',
    refuseText: 'If you refuse, they will take what they want by force.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'But your stockpile is bare. They grumble and march on to the next village.',
  },
  // The retreat from Moscow (November-December 1812).
  retreatFromMoscow: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1812, season: 'Winter', day: 5 },
    memory: 'badNews', about: 'the Grand Army lost',
    title: 'The Grand Army is lost',
    chronicle: 'The Grand Army lost in the Russian snow.',
    text: 'The Emperor took six hundred thousand men into Russia this summer. Now the bulletins admit it: the army is ' +
      'retreating through the snow, starving and freezing, with the Cossacks at its heels. Few will come home.',
  },
  // Waterloo (18 June 1815): the end of the wars.
  waterloo: {
    places: { europe: 1 },
    run: 'showNews', once: true,
    date: { year: 1815, season: 'Summer', day: 3 },
    memory: 'goodNews', about: 'peace at last',
    title: 'Waterloo',
    chronicle: 'Napoleon beaten at Waterloo.',
    text: 'At Waterloo, in Belgium, the English and the Prussians have beaten the Emperor for the last time. Napoleon ' +
      'has given himself up to the English, and the king is coming back.\n\nAfter twenty-three years of war, there is peace.',
  },

  // ----- THE AMERICAS, AS NEWS -----
  // Haiti declares its independence (1 January 1804).
  haitiFree: {
    places: { northAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1803, season: 'Winter', day: 4 },
    title: 'Haiti',
    chronicle: 'The slaves of Saint-Domingue won their freedom: Haiti.',
    text: 'The newspapers from the coast are full of it: the slaves of Saint-Domingue, in the Caribbean, have beaten ' +
      'Napoleon\'s army and declared themselves free. Their new nation is called Haiti.\n\n' +
      'Some people talk of it with fear, others with wonder.',
  },
  // The Grito de Dolores (16 September 1810) starts Mexico's war of independence.
  grito: {
    places: { northAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1810, season: 'Autumn', day: 2 },
    title: 'A rising in Mexico',
    chronicle: 'Father Hidalgo called Mexico to rise against Spain.',
    text: 'Far to the south-west, in New Spain, a priest named Miguel Hidalgo has rung his church bell and called on ' +
      'his people to rise against the Spanish. Thousands of farmers with machetes and slings are following him.',
  },

  // ----- THE WARS OF INDEPENDENCE IN PERU (1820-1824) -----
  // San Martín lands at Paracas (September 1820)...
  sanMartinLands: {
    places: { southAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1820, season: 'Autumn', day: 1 },
    title: 'San Martín',
    chronicle: 'San Martín landed to free Peru.',
    text: 'General San Martín has landed on the coast with an army from Chile, to free Peru from Spain. The viceroy\'s ' +
      'army is gathering to meet him.\n\nBoth armies will need men, food and mules, and the valleys will pay for it.',
  },
  // ...and proclaims independence in Lima (28 July 1821).
  peruIndependence: {
    places: { southAmerica: 1 },
    run: 'showNews', once: true, after: 'sanMartinLands',
    date: { year: 1821, season: 'Summer', day: 6 },
    title: 'Peru is free',
    chronicle: 'Independence proclaimed in Lima.',
    text: 'In Lima, San Martín has proclaimed the independence of Peru. But the viceroy\'s army has only gone up into ' +
      'the mountains, and the war is not over.',
  },
  // Both armies take men...
  patriotLevy: {
    places: { southAmerica: 1 },
    run: 'showChoice', years: [[1820, 1824]], people: 'men',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    title: 'The recruiting officers',
    chronicle: 'Recruiting officers came with ropes for our young men.',
    text: 'Recruiting officers have come to the village, patriots or royalists depending on who holds the valley this ' +
      'month. They want two young men, and they have brought ropes in case they are not willing.',
    choices: [
      { label: 'Send two young men', outcomes: [{ sendAway: 'army', who: 'men', count: 2 }] },
      { label: 'Hide them in the hills', outcomes: [{ raid: { who: 'The recruiting soldiers', size: 1 } }] },
    ],
  },
  // ...and grain and animals (here, food).
  armyRequisitionSA: {
    places: { southAmerica: 1 },
    run: 'demandDues', years: [[1820, 1824]], seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    take: { food: 0.2 },
    title: 'An army on the march',
    chronicle: 'An army took grain and animals, for receipts.',
    text: 'An army is passing through the valley, and its officers want grain and animals. They write out receipts ' +
      'that a future government may one day pay.',
    pay: 'Hand it over', refuse: 'Refuse',
    refuseText: 'If you refuse, they will take it by force.',
    refuseRaid: { who: 'The soldiers', size: 1.5 },
    nothing: 'They find nothing worth taking, and march on.',
  },
  // Ayacucho (9 December 1824): the last Spanish army in South America surrenders.
  ayacucho: {
    places: { southAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1824, season: 'Winter', day: 1 },
    memory: 'goodNews', about: 'the end of the war',
    title: 'Ayacucho',
    chronicle: 'Sucre beat the viceroy\'s last army at Ayacucho.',
    text: 'On the plain of Ayacucho, high in the mountains, General Sucre has beaten the viceroy\'s last army, and the ' +
      'viceroy himself is a prisoner. Spain\'s rule in South America is over.',
  },

  // ----- THE SAHEL: THE FULANI JIHAD (1804-1812) -----
  // Usman dan Fodio declares a holy war against the Hausa kings (1804)...
  fulaniJihad: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 1804, season: 'Summer', day: 1 },
    memory: 'badNews', about: 'the jihad',
    title: 'The jihad',
    chronicle: 'Usman dan Fodio declared a holy war on the Hausa kings.',
    text: 'In the Hausa lands, a Fulani scholar named Usman dan Fodio has declared a holy war against the kings, whom ' +
      'he calls unjust and bad Muslims. Fulani herdsmen and poor farmers are flocking to his banner, and his horsemen ' +
      'have beaten the army of Gobir.',
    effect: 'jihadWars', effectDays: 40,
  },
  // ...the war comes close now and then...
  jihadNear: {
    places: { africa: 1 },
    run: 'showNews', years: [[1804, 1812]],
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.012, notDuring: ['jihadWars'],
    title: 'The war of the jihad',
    chronicle: 'The war of the jihad came close.',
    text: 'The war of the jihad is close again. Horsemen are in the country, driving off cattle, burning the grain ' +
      'stores of those who resist, and carrying off captives.',
    effect: 'jihadWars', effectDays: 40,
  },
  // ...and families want to flee to the hills until it passes (they come back).
  fleeJihad: {
    places: { africa: 1 },
    run: 'showChoice', effects: ['jihadWars'], people: 'families',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.02,
    title: 'Flee to the hills?',
    chronicle: 'Families wished to hide in the hills from the horsemen.',
    text: 'With horsemen in the country, some families want to take their children and hide in the rocky hills until ' +
      'the fighting has passed.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'fled', who: 'families', count: 2 }] },
      { label: 'Keep everyone together (15 power)', needs: { power: 15 }, outcomes: [{ power: -15 }] },
    ],
  },
  // Muhammad Bello founds Sokoto (1809), capital of the new caliphate.
  sokotoFounded: {
    places: { africa: 1 },
    run: 'showNews', once: true,
    date: { year: 1809, season: 'Spring', day: 5 },
    title: 'The Sokoto Caliphate',
    chronicle: 'The caliphate set up at Sokoto.',
    text: 'Usman dan Fodio\'s son, Muhammad Bello, has built a new walled city at Sokoto, the capital of a caliphate ' +
      'that now rules the Hausa lands from one end to the other. Its governors are sending out tax collectors, and ' +
      'the roads are safer than they have been for years.',
  },

  // ----- THE GOLD RUSHES -----
  // California (gold found in January 1848; the rush of 1849)...
  goldCalifornia: {
    places: { northAmerica: 1 },
    run: 'showNews', once: true,
    date: { year: 1849, season: 'Spring', day: 3 },
    title: 'Gold in California!',
    chronicle: 'Gold found in California.',
    text: 'The newspapers say it is true: there is gold in California, lying in the rivers for anyone to pick up. ' +
      'Farmers are selling everything they own, and whole villages in the east are emptying as the men head west.',
  },
  // ...and the colonies of the South Seas (Bathurst and Ballarat, 1851).
  goldAustralia: {
    places: { oceania: 1 },
    run: 'showNews', once: true,
    date: { year: 1851, season: 'Summer', day: 2 },
    title: 'Gold!',
    chronicle: 'Gold found at Ballarat.',
    text: 'Gold has been found at Bathurst, and now at Ballarat, and they say there is more there than in California. ' +
      'Shepherds are leaving their flocks, sailors their ships, and clerks their desks. There is hardly a man left to ' +
      'bring in the harvest.',
  },
  // Gold fever: villagers want to go and dig. Some come back, most no
  // richer; some never come back. (Labour runs short while they're gone.)
  goldFever: {
    places: { northAmerica: 1 },
    run: 'showChoice', years: [[1849, 1855]], notFirstYear: true, people: 'workers',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    title: 'Gold fever',
    chronicle: 'Gold fever took hold of two of our people.',
    text: 'Two of your people have caught gold fever. They talk of nothing but the goldfields, and they want to go ' +
      'and dig, whatever the village loses while they are away.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'goldfields', who: 'workers', count: 2 }] },
      { label: 'Persuade them to stay (20 power)', needs: { power: 20 }, outcomes: [{ power: -20 }] },
    ],
  },
  goldFeverOC: {
    places: { oceania: 1 },
    run: 'showChoice', years: [[1851, 1860]], notFirstYear: true, people: 'workers',
    seasons: ['Spring', 'Summer', 'Autumn'], chancePerDay: 0.01,
    title: 'Gold fever',
    chronicle: 'Gold fever took hold of two of our people.',
    text: 'Two of your people have caught gold fever. They talk of nothing but the diggings, and they want to go ' +
      'and dig, whatever the village loses while they are away.',
    choices: [
      { label: 'Let them go', outcomes: [{ sendAway: 'goldfields', who: 'workers', count: 2 }] },
      { label: 'Persuade them to stay (20 power)', needs: { power: 20 }, outcomes: [{ power: -20 }] },
    ],
  },
});
