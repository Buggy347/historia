// data/quests.js - part of Historia (see DESIGN.md for how the files fit together).
//  Quests (QUESTS): what messengers ask of the village, and what they give
//  for it. The code is in quests.js, the card in quest-window.js.

// The numbers for all quests.
//   max:       at most this many at once
//   warnDays:  an alert this many days before a "goods" quest runs out
//   round:     amounts of goods are rounded to this many
const QUEST = { max: 2, warnDays: 3, round: 5 };

// What a "goods" quest can ask for ("want" below): a name for the texts, and
// the items that count.
const QUEST_GOODS = {
  grain: { name: 'grain', items: itemsInGroup('grain') },
  food: { name: 'food', items: FOOD_ITEMS },
  wood: { name: 'wood', items: ['wood'] },
  warm: { name: 'hides, cloth or wool', items: ['hides', 'cloth', 'wool'] },
};

// The quests. A new one = a new entry here. (Never rename a key: saves keep
// it.) A text can differ by era and place, like the chronicle's (see
// voiceText in data/chronicle.js): 'text', or { prehistory: 'text', any:
// 'text' }. In the texts: {amount}, {goods}, {days}, {count}, {name}.
// These are everyday stories, not documented history.
//   kind:     'goods'   (send goods in time; the player presses Send),
//             'guest'   (shelter a stranger who may not die or be carried off)
//             'workers' (lend grown-ups; at least one must come back)
//   places, eras: where and when (see placeSeverity and inEraRange)
//   except:   { europe: ['medieval'] }: not there in these eras
//   seasons:  only asked in these (left out: whenever a messenger comes);
//             farmSeasons: true = they are the farming ones (see climate.js)
//   days:     how long it takes, or how long there is for it
//   want, perPerson, min, max: goods only: what (QUEST_GOODS), how many for
//             each villager, and never fewer or more than these
//   guest:    guests only: { health, bleeding, sick, sex }: how they arrive
//   count:    workers only: how many go
//   title, text: the messenger's banner
//   task:     what to do, in a line, for the card
//   reward, fail: lists of outcomes (see CHOICE_OUTCOMES in choices.js). An
//             outcome can have its own places and eras; a learnTech is left
//             out if the village knows the tech or can't have it yet; and
//             { staple: 20 } is 20 of the main crop of this place.
//   done, failed: the banner when it ends
//   chronicle: { asked, done, failed }: the chronicler's words
const QUESTS = {
  // ----- SEND GOODS -----
  abbeyGrain: {
    kind: 'goods', places: { europe: 1 }, eras: ['medieval', 'earlyModern'], days: 20,
    want: 'grain', perPerson: 3, min: 20, max: 90,
    title: 'Grain for the abbey',
    text: 'A lay brother rides in on a mule. The abbey feeds the poor at its gate, and its barns are nearly empty. ' +
      'The abbot asks you for {amount} grain within {days} days.',
    task: 'Send {amount} grain to the abbey.',
    reward: [{ power: 15 }, { stability: 3 }, { addItems: { honey: 6, wine: 6 } }],
    fail: [{ power: -5 }, { stability: -3 }],
    done: 'The carts reached the abbey, and the monks pray for your village. They sent back honey and wine.',
    failed: 'No grain reached the abbey. The poor were turned away at the gate, and people know whose promise was broken.',
    chronicle: {
      asked: 'The abbey asked us for grain.',
      done: 'We sent grain to the abbey, and the monks prayed for us.',
      failed: 'The grain promised to the abbey never came.',
    },
  },
  hungryTown: {
    kind: 'goods', places: { europe: 1, asia: 1, africa: 1, northAmerica: 1, southAmerica: 1 }, eras: ['classical', 'modern'], days: 20,
    want: 'grain', perPerson: 4, min: 25, max: 120,
    title: 'Grain for a hungry town',
    text: 'A rider comes from the nearest town. The stores there are low and prices climb every day. ' +
      'The town will pay well for {amount} grain, if it comes within {days} days.',
    task: 'Send {amount} grain to the town.',
    reward: [{ power: 10 }, { addItems: { salt: 8, cloth: 6 } }],
    fail: [{ power: -8 }],
    done: 'The town has its grain. The carts came back with salt and cloth.',
    failed: 'The grain never reached the town. They will remember that.',
    chronicle: {
      asked: 'A town in need asked us for grain.',
      done: 'Our grain fed a hungry town.',
      failed: 'We promised a hungry town grain, and sent none.',
    },
  },
  hungryNeighbours: {
    kind: 'goods', places: everywhere(), days: 12,
    want: 'food', perPerson: 3, min: 12, max: 80,
    title: 'Hungry neighbours',
    text: {
      prehistory: 'A runner comes from the people across the hills. The hunting has failed them, and their children cry at night. ' +
        'They ask for {amount} food within {days} days.',
      any: 'A messenger comes from a village nearby. Rot got into their stores, and they will soon have nothing left. ' +
        'They ask for {amount} food within {days} days.',
    },
    task: 'Send {amount} food (any kind) to the neighbours.',
    reward: [{ stability: 4 }, { addVillager: { food: 40 } }],
    fail: [{ stability: -3 }, { raid: { who: 'Hungry neighbours', size: 0.6, title: 'They come for the food',
      text: '{who} waited, and nothing came. Now they are on their way to take it ({count} {raiders}).' } }],
    done: 'The food arrived in time. One of them wants to live with the people who helped.',
    failed: 'The neighbours waited for food that never came.',
    chronicle: {
      asked: 'Hungry neighbours begged us for food.',
      done: 'We fed our neighbours in their need.',
      failed: 'We let our neighbours go hungry.',
    },
  },
  timber: {
    kind: 'goods', places: everywhere(), days: 20,
    want: 'wood', perPerson: 4, min: 25, max: 120,
    title: { prehistory: 'Wood for boats', modern: 'Wood for a bridge', any: { oceania: 'Wood for canoes', any: 'Wood for a bridge' } },
    text: {
      prehistory: 'A woman comes up from the river. Her people lost their boats in a flood, and good trees are far from them. ' +
        'They ask for {amount} wood within {days} days.',
      modern: 'A messenger comes from down the road. The bridge there was washed away. They ask for {amount} wood within {days} days.',
      any: {
        oceania: 'A canoe lands with a message: a storm broke the boats of the next village. They ask for {amount} wood within {days} days.',
        any: 'A messenger comes from down the road. The bridge there was washed away. They ask for {amount} wood within {days} days.',
      },
    },
    task: 'Send {amount} wood.',
    reward: [{ power: 12 }, { addItems: { salt: 6, stone: 15 } }],
    fail: [{ power: -6 }],
    done: 'The wood arrived, and the work has begun. They sent salt and good stone in return.',
    failed: 'The wood never came, and they had to look for help elsewhere.',
    chronicle: {
      asked: 'We were asked for wood.',
      done: 'Our wood went to those who needed it.',
      failed: 'The wood we promised was never sent.',
    },
  },
  warmClothes: {
    kind: 'goods', places: everywhere(), seasons: ['Summer', 'Autumn'], farmSeasons: true, days: 18,
    want: 'warm', perPerson: 0.5, min: 5, max: 25,
    title: { prehistory: 'Hides for the cold', any: 'Clothes for the cold' },
    text: {
      prehistory: 'A traveller comes from the high ground. A fire took their people\'s huts and everything in them. ' +
        'Before the cold nights come, they need {amount} hides, cloth or wool, within {days} days.',
      any: 'A messenger comes from a village up in the hills. A fire took their houses and everything in them. ' +
        'Before the cold nights come, they need {amount} hides, cloth or wool, within {days} days.',
    },
    task: 'Send {amount} hides, cloth or wool.',
    reward: [{ power: 10 }, { stability: 2 }, { addItems: { driedFood: 15 } }],
    fail: [{ stability: -3 }],
    done: 'They have something warm to wear. They sent dried food, the best they had.',
    failed: 'Nothing warm ever reached them. The nights in the hills are cold.',
    chronicle: {
      asked: 'People who had lost everything to fire asked us for warm clothes.',
      done: 'We clothed those who had lost everything to fire.',
      failed: 'Those who had lost everything got nothing from us.',
    },
  },

  // ----- SHELTER A GUEST -----
  woundedKnight: {
    kind: 'guest', places: { europe: 1 }, eras: ['medieval', 'medieval'], days: 5,
    guest: { health: 65, bleeding: true, sex: 'm' },
    title: 'A wounded knight',
    text: 'A squire gallops in. His master, the knight {name}, was cut down on the road and cannot ride further. ' +
      'He asks you to shelter {name} for {days} days, until his people come for him.',
    task: 'Keep {name} alive and safe.',
    reward: [{ power: 20 }, { addItems: { ironSpear: 2 } }, { learnTech: 'smithing', count: 1 }],
    fail: [{ power: -8 }, { raid: { who: 'The knight\'s men', size: 0.7, title: 'The knight\'s men',
      text: '{who} blame the village for their lord\'s fate, and ride against you ({count} {raiders}).' } }],
    done: '{name} can ride again. He leaves you two good spears and his word that he owes you a favour.',
    failed: 'The knight {name} came to harm under your roof.',
    chronicle: {
      asked: 'A wounded knight, {name}, was brought to us.',
      done: 'The knight {name} was healed, and rode away in friendship.',
      failed: 'The knight {name}, whom we had promised to protect, was lost.',
    },
  },
  woundedFighter: {
    kind: 'guest', places: everywhere(), except: { europe: ['medieval'] }, days: 5,
    guest: { health: 65, bleeding: true, sex: 'm' },
    title: { earlyModern: 'A wounded soldier', modern: 'A wounded soldier', any: 'A wounded warrior' },
    text: {
      earlyModern: 'A comrade comes ahead with a message. The soldier {name} was wounded and left behind. ' +
        'He asks you to shelter {name} for {days} days, until he can walk home.',
      modern: 'A comrade comes ahead with a message. The soldier {name} was wounded and left behind. ' +
        'He asks you to shelter {name} for {days} days, until he can walk home.',
      any: 'A runner comes ahead with a message. The warrior {name} was wounded in a fight and can hardly walk. ' +
        'His people ask you to shelter {name} for {days} days.',
    },
    task: 'Keep {name} alive and safe.',
    reward: [{ power: 15 }, { stability: 2 }, { addItems: { spear: 2 } }],
    fail: [{ power: -8 }, { stability: -2 }],
    done: '{name} is on his feet again and goes home. He leaves you two spears, and speaks well of you everywhere.',
    failed: '{name} came to harm under your roof, and his people will hear of it.',
    chronicle: {
      asked: 'A wounded man, {name}, was brought to us.',
      done: '{name} was healed among us, and went home.',
      failed: '{name}, whom we had promised to protect, was lost.',
    },
  },
  sickTraveller: {
    kind: 'guest', places: everywhere(), days: 6,
    guest: { health: 75, sick: 'flux' },
    title: 'A sick traveller',
    text: 'A messenger asks for help. The healer {name} fell sick on the road with the bloody flux, and nobody dares to take them in. ' +
      'Will you shelter {name} for {days} days?\n\nThe sickness may spread to your villagers.',
    task: 'Keep {name} alive and safe. Their sickness may spread.',
    reward: [{ power: 10 }, { addItems: { herbs: 6 } }, { learnTech: 'herbalism', count: 1 }],
    fail: [{ stability: -4 }],
    done: '{name} is well enough to travel on, and leaves a bundle of healing herbs.',
    failed: 'The healer {name} never got to travel on.',
    chronicle: {
      asked: 'A sick healer, {name}, asked for a roof.',
      done: 'The healer {name} left us in good health, with thanks.',
      failed: 'The healer {name}, whom we had taken in, was lost.',
    },
  },

  // ----- LEND WORKERS -----
  mendRoad: {
    kind: 'workers', places: everywhere(), days: 10, count: 2,
    title: { prehistory: 'Hands for a trackway', any: 'Hands for the road' },
    text: {
      prehistory: 'The people by the marsh are laying a path of logs across it, for everyone to use. ' +
        'They ask for {count} grown-ups for {days} days.',
      any: 'A messenger comes from the villages along the road. Rain has washed much of it away, and they are mending it together. ' +
        'They ask for {count} grown-ups for {days} days.',
    },
    task: '{names} must come home from the work.',
    reward: [{ power: 15 }, { addItems: { stone: 20 } }, { learnTech: 'masonry', count: 1, eras: ['classical', 'modern'] }],
    fail: [{ stability: -4 }],
    done: 'The work is finished, and everyone travels faster for it. Your share of the leftover stone came home too.',
    failed: 'None of the people you sent came home from the work.',
    chronicle: {
      asked: 'We were asked to help mend the way.',
      done: 'Our people helped to mend the way, and came home.',
      failed: 'Those we sent to mend the way never came home.',
    },
  },
  neighbourHarvest: {
    kind: 'workers', places: everywhere(), seasons: ['Summer', 'Autumn'], farmSeasons: true, days: 6, count: 2,
    title: 'Help with the harvest',
    text: 'A messenger comes from a village nearby. Many there are sick, and the crops will rot in the fields. ' +
      'They ask for {count} grown-ups for {days} days, and offer a share of the harvest.',
    task: '{names} must come home from the harvest.',
    reward: [{ stability: 3 }, { staple: 30 }],
    fail: [{ stability: -4 }],
    done: 'The neighbours\' harvest is in, and your share of it is in the stockpile.',
    failed: 'None of the people you sent came home from the harvest.',
    chronicle: {
      asked: 'Our neighbours asked for help with their harvest.',
      done: 'We brought in our neighbours\' harvest, and got our share.',
      failed: 'Those we sent to our neighbours\' harvest never came home.',
    },
  },
};
