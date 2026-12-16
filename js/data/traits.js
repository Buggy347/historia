// data/traits.js - part of Historia (see DESIGN.md for how the files fit together).
//  Villager traits: each villager has one or two (rolled in makeVillager,
//  inherited in giveBirth). A new trait is one more entry here.
//
// Each entry:
//   name:     shown in the info window
//   text:     what it does, in a few words
//   factors:  multiplies something about the villager (see traitFactor in mood.js):
//               work        job time (0.8 = faster)
//               hunger      how fast food drops
//               tiring      how fast rest drops while awake
//               fleeRange   how close an enemy must be before they run
//               damage      how hard they hit
//               catchChance the chance to catch a disease from someone close by
//               sickDamage  how hard a disease hits them
//   bedLater: part of a day they stay up after night falls (see wantsSleep)
// Mood effects are MOOD_CAUSES entries (settings.js) with a check in mood.js.

const TRAIT_RULES = {
  twoChance: 0.4,       // chance of a second trait
  inheritChance: 0.5,   // a child: chance each trait comes from a parent
};

const TRAITS = {
  hardWorking: { name: 'Hard-working', text: 'Works faster', factors: { work: 0.8 } },
  glutton:     { name: 'Glutton',      text: 'Gets hungry sooner, grumpy when hungry', factors: { hunger: 1.3 } },
  nightOwl:    { name: 'Night owl',    text: 'Goes to bed late, tires slower', factors: { tiring: 0.85 }, bedLater: 0.1 },
  brave:       { name: 'Brave',        text: 'Flees only when enemies are close, hits harder', factors: { fleeRange: 0.5, damage: 1.2 } },
  sickly:      { name: 'Sickly',       text: 'Catches sickness easily, suffers more', factors: { catchChance: 1.5, sickDamage: 1.3 } },
  cheerful:    { name: 'Cheerful',     text: 'In a good mood more often' },
};
