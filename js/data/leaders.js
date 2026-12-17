// data/leaders.js - part of Historia (see DESIGN.md for how the files fit together).
//  The village's leader (see leader.js): one grown-up who leads, with
//  leader traits that change the whole village, and the ways a new leader
//  is found when the old one is gone (succession).

// The numbers.
//   candidates: how many the player can choose from (when there's a choice)
//   traitCount: [fewest, most] leader traits a new leader gets
//   titles:     what the leader is called in each era (keys of ERAS)
//   succession: the usual way a new leader is found in each era (keys of
//               SUCCESSION; later an ideology may have its own)
const LEADER = {
  candidates: 3,
  traitCount: [1, 2],
  titles: { prehistory: 'Elder', classical: 'Headman', medieval: 'Reeve', earlyModern: 'Syndic', modern: 'Mayor' },
  succession: { prehistory: 'elders', classical: 'elders', medieval: 'elders', earlyModern: 'election', modern: 'election' },
};

// Leader traits: what the leader brings to the whole village while they
// lead. A new leader gets LEADER.traitCount of them, rolled when they're
// put forward (so the player sees them before choosing). Each entry:
//   name, text: shown in the Politics panel (P) and the choice banner
//   stability:  how much it adds to (or takes from) stability's target
//   power:      political power it adds (or takes) each day
//   factors:    what it changes, as factors (1 = no change; see villageFactor
//               in politics.js), the same kinds as policies and spirits:
//                 work, meal, tiring, catchChance, newcomers, and one job
//                 group (see JOB_GROUPS in settings.js): build, farm,
//                 gather, research, craft (0.8 = those jobs 20% faster)
//   from:       optional, villager traits that make it likelier
//               ({ hardWorking: 3 }: 3 more chances for a hard-working one)
// A new leader trait is one more entry here.
const LEADER_TRAITS = {
  builder:    { name: 'Builder', text: 'Drives the village to build, and pushes hard.',
                stability: -3, factors: { build: 0.8 }, from: { hardWorking: 3 } },
  taskmaster: { name: 'Taskmaster', text: 'Everyone works harder, and resents it.',
                stability: -8, factors: { work: 0.85 }, from: { hardWorking: 2, brave: 1 } },
  pious:      { name: 'Pious', text: 'Keeps the holy days, which comforts folk but takes time.',
                stability: 5, factors: { work: 1.05 } },
  shrewd:     { name: 'Shrewd', text: 'Knows how to get things done.',
                power: 0.5, from: { nightOwl: 2 } },
  kindly:     { name: 'Kindly', text: 'Liked by all, but slow to give hard orders.',
                stability: 4, power: -0.25, from: { cheerful: 3 } },
  frugal:     { name: 'Frugal', text: 'Nothing is wasted at the table.',
                factors: { meal: 0.9 }, from: { glutton: -1 } },
  healer:     { name: 'Healer', text: 'Knows to keep the sick apart.',
                factors: { catchChance: 0.8 }, from: { sickly: 2 } },
};

// The ways a new leader is found (see startSuccession in leader.js). Each entry:
//   name, text: shown in the Politics panel
//   candidates: the name of a colony method (in leader.js) that gives the
//               villagers who can lead, best first
//   pick:       'player' (a banner lets the player choose) or 'first' (the
//               first candidate leads at once)
//   fallback:   optional, another way to use when this one finds no one
// A new way is one more entry here (and its candidates method).
const SUCCESSION = {
  elders:   { name: 'Council of elders', text: 'The eldest grown-ups are put forward, and one is chosen.',
              candidates: 'eldersCandidates', pick: 'player' },
  heir:     { name: 'Heir', text: 'The leader\'s eldest grown child leads next.',
              candidates: 'heirCandidates', pick: 'first', fallback: 'elders' },
  election: { name: 'Election', text: 'The best-liked grown-ups stand, and one is chosen.',
              candidates: 'electionCandidates', pick: 'player' },
};
