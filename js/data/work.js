// data/work.js - part of Historia (see DESIGN.md for how the files fit together).
//  Who does what: the groups of jobs (JOB_GROUPS), the jobs a villager can
//  have (TRADES), callings (CALLING), covering for missing jobs (COVER) and
//  the work idle villagers look for (WORK). See work.js. Loads right after
//  settings.js (JOBS); recipes.js adds its own jobs to the 'craft' group.

// Job groups: kinds of work that policies, spirits and leader traits can
// speed up or slow down together ("factors": { build: 0.8 } = building 20%
// faster; see villageFactor in politics.js). Each job here gets its "group".
// (Recipe jobs are 'craft', see data/recipes.js.) A job in no group is only
// changed by "work".
const JOB_GROUPS = {
  build: ['build', 'deconstruct', 'buildDoor', 'convertDoor', 'convertStoneDoor', 'deconstructDoor',
    'buildStoneWall', 'deconstructStoneWall', 'buildEarthWall', 'deconstructEarthWall', 'convertEarthDoor', 'buildBed', 'deconstructBed', 'buildResearchTable',
    'deconstructResearchTable', 'buildMill', 'deconstructMill', 'buildOven', 'deconstructOven',
    'buildWorkbench', 'deconstructWorkbench', 'buildHearth', 'deconstructHearth',
    'buildCampfire', 'deconstructCampfire', 'buildDryingRack', 'deconstructDryingRack',
    'buildWatchtower', 'deconstructWatchtower',
    'buildTradingPost', 'deconstructTradingPost', 'buildLectern', 'deconstructLectern',
    'buildSickbed', 'deconstructSickbed', 'buildShrine', 'deconstructShrine', 'buildAltar', 'deconstructAltar',
    'buildFence', 'deconstructFence', 'buildGate', 'convertGate', 'deconstructGate', 'buildLoom', 'deconstructLoom'],
  farm: ['plow', 'sow', 'reap'],
  hunt: ['hunt', 'butcher'],
  herd: ['collect', 'leadHome', 'slaughter'],
  gather: ['chop', 'harvest', 'pickHerbs', 'uproot', 'mine', 'plant'],
  research: ['research', 'read'],
  teach: ['teach', 'teachClass'],
  heal: ['treat', 'fetchHerbs', 'giveRemedy'],
  worship: ['service'],
  craft: [],
  smith: [],
  scribe: ['write'],
  guard: ['watch'],
};
for (const [group, jobs] of Object.entries(JOB_GROUPS)) {
  for (const job of jobs) {
    if (JOBS[job]) JOBS[job].group = group;
    else console.warn('JOB_GROUPS.' + group + ': no job ' + job);
  }
}

// The jobs a villager can have (keys of JOB_GROUPS; the columns of the Work
// tab, work-grid.js). Each grown-up has one main job (villager.trade) and
// side jobs they help with (villager.helps). How many side jobs count, what a
// new main job costs and how much faster main-job work goes come from the
// Trades policy ("jobs" in POLICIES, data/politics.js). The WORK entries with
// that "group" are the job's work. Each entry:
//   name, about: shown in the game
//   column:      the heading of its column in the Work tab (short)
//   wanted:      a colony method (work.js): is there such work now?
//   tech:        (optional) the tech (a key of TECHS) the village must know
//                before anyone can have this job (none: always there)
//   own:         (optional) true: whoever does it must know that tech
//                themselves (they are taught it first, see jobLearners in research.js)
//   optional:    (optional) true: nobody covers it, it's never "missing", and
//                it isn't among the side jobs villagers start with
//   like:        (optional) the job group whose factors count for it too
//                (policies, leader traits: "crafting faster" = a smith too)
// A new job is one more line here (with its job group and WORK entries).
const TRADES = {
  build:    { name: 'Builder',  column: 'Build',   wanted: 'wantedBuild',    about: 'Builds and takes things down.' },
  farm:     { name: 'Farmer',   column: 'Farm',    wanted: 'wantedFarm',     about: 'Plows, sows and reaps the fields.' },
  gather:   { name: 'Gatherer', column: 'Gather',  wanted: 'wantedGather',   about: 'Chops trees, picks berries, mines rock and plants trees.' },
  hunt:     { name: 'Hunter',   column: 'Hunt',    wanted: 'wantedHunt',     like: 'gather', about: 'Hunts the marked animals for meat and hides, and as a main job hits more often.' },
  herd:     { name: 'Herder',   column: 'Herd',    wanted: 'wantedHerd',     like: 'farm', about: 'Fetches strays, collects milk, eggs and wool, and butchers the animals above the number to keep (Production, X).' },
  research: { name: 'Scholar',  column: 'Study',   wanted: 'wantedResearch', about: 'Researches and reads.' },
  craft:    { name: 'Crafter',  column: 'Craft',   wanted: 'wantedCraft',    about: 'Cooks, dries food, bakes, weaves, and carves wooden spears.' },
  teach:    { name: 'Teacher',  column: 'Teach',   wanted: 'wantedTeach',    about: 'Teaches what they know, and holds classes in a school.' },
  heal:     { name: 'Healer',   column: 'Heal',    wanted: 'wantedHeal',     about: 'Treats the sick in a hospital, brings herbal remedies, and as a main job bandages wounds better.' },
  worship:  { name: 'Priest',   column: 'Pray',    wanted: 'wantedWorship',  about: 'Holds the daily service at the place of worship.' },
  smith:    { name: 'Smith',    column: 'Smith',   wanted: 'wantedSmith',    tech: 'smithing', like: 'craft', about: 'Forges iron spears at the workbench.' },
  scribe:   { name: 'Scribe',   column: 'Scribe',  wanted: 'wantedScribe',   tech: 'writing', own: true, like: 'research',
              about: 'Writes down what they know, and as a main job keeps a second copy of each book.' },
  guard:    { name: 'Guard',    column: 'Guard',   wanted: 'wantedGuard',    tech: 'carpentry', optional: true,
              about: 'Keeps watch by a watchtower, so raids are seen earlier. As a main job hits harder in a fight, and one of them watches at night (and sleeps in the morning): sparks start fewer fires, and someone is awake for the wounded.' },
};
for (const key of Object.keys(TRADES)) {
  if (!JOB_GROUPS[key]) console.warn('TRADES.' + key + ': no job group ' + key);
}

// The job group whose village factors count for a job of this group (see "like").
function factorGroup(group) {
  return (TRADES[group] && TRADES[group].like) || group;
}

// Callings: the job each villager would like (villager.calling, a key of
// TRADES; the player can't change it). Their mood: "calling" and
// "offCalling" in MOOD_CAUSES (settings.js).
const CALLING = {
  work: 0.9,       // how long jobs of their calling take (0.9 = 10% faster)
  missAfter: 20,   // days without it (not their main job, nor a side job that counts) before they're unhappy (half a year)
};

// Work outside a villager's own jobs: covering for a job that nobody has, or
// the player's orders.
const COVER = {
  slow: 1.5,       // how long it takes (1.5 = 50% longer)
};

// Chores: light work older children do on their own, once there is nothing
// better to do: no feast, class or service (see findChore in work.js). Which
// work: the WORK entries and the JOBS with "children: true".
const CHORES = {
  fromAge: 10,     // from this age (until they grow up, see AGE.adult)
  slow: 1.5,       // how long a job takes them (1.5 = 50% longer than a grown-up)
  carry: 6,        // they gather until they carry this much, then bring it home (grown-ups: CARRY.limit)
};

// The side jobs a villager starts with are picked so that the village has
// some of everything (see autoHelps in work.js): this many of each one's
// side jobs are counted.
const AUTO_HELPS_COUNTED = 3;

// ----- WORK -----
// The jobs an idle villager looks for on their own, in order of importance:
// the first one that finds something to do wins. Each entry: a name (for
// showing in the game later) and "find", the name of the colony method that
// looks for that work and returns true if the villager took it on. Adding a
// kind of work is adding an entry here, and the method (see villagers.js).
// (duringStrike: still done during a strike, see politics.js: looking
// after people, not work for the village.)
// (group: the job whose work it is, see TRADES; none = everyone's work,
// done whatever their jobs and the Trades policy.)
// (children: older children do it too, see CHORES; of gathering, only the
// jobs marked "children" in JOBS.)
// (endless: it never runs out, so those who only help with it first cover
// the jobs nobody has, see findWork in jobs.js.)
const WORK = [
  { name: 'Tend',      find: 'findTendWork', duringStrike: true },   // someone is bleeding
  { name: 'Treat',     find: 'findTreatWork', group: 'heal', duringStrike: true },           // a patient in a hospital sickbed due a treatment (see facilities.js)
  { name: 'Remedy',    find: 'findRemedyWork', group: 'heal', duringStrike: true },          // someone is sick, and there are herbs (see sickness.js)
  { name: 'Meals',     find: 'findMealWork', duringStrike: true },   // a prisoner, or someone sick and kept apart, is hungry (see sickness.js)
  { name: 'Capture',   find: 'findCaptureWork', duringStrike: true },   // a wounded raider, and a free prison bed (see prisoners.js)
  { name: 'Bury',      find: 'findBuryWork', duringStrike: true },   // a body and a free graveyard plot (see burial.js)
  { name: 'Fires',     find: 'findRefuelWork', duringStrike: true, children: true },   // a hearth or campfire is low on wood (see warmth.js; before Build, or a big building site lets people freeze)
  { name: 'Build',     find: 'findBuildWork', group: 'build' },        // a plan is waiting and there's wood
  { name: 'Take down', find: 'findDeconstructWork', group: 'build' },   // something is marked to be taken down
  { name: 'Arm',       find: 'findArmWork', duringStrike: true },      // no weapon (or a weaker one), and a better one is in the stockpile (see combat.js)
  { name: 'Farm',      find: 'findFarmWork', group: 'farm' },         // a field to reap, sow or plow (see farming.js)
  { name: 'Herd',      find: 'findHerdWork', group: 'herd' },         // a stray, an animal too many, or milk, eggs or wool to collect (see herding.js)
  { name: 'Hunt',      find: 'findHuntWork', group: 'hunt' },         // an animal is marked, or lies there to be butchered (see hunting.js)
  { name: 'Gather',    find: 'findGatherWork', group: 'gather', children: true },        // a tree or bush is marked
  { name: 'Plant',     find: 'findPlantWork', group: 'gather' },         // ground is marked for planting and there's a seed
  { name: 'Smith',     find: 'findSmithWork', group: 'smith' },         // the smith's recipes ("trade" in RECIPES)
  { name: 'Craft',     find: 'findCraftWork', group: 'craft' },         // grind, bake, cook...: below the stock target (see RECIPES)
  { name: 'Service',   find: 'findServiceWork', group: 'worship' },      // a working church, and no service yet today (see facilities.js)
  { name: 'Class',     find: 'findClassWork', group: 'teach' },          // a working school with a free lectern, and a tech to teach (see facilities.js)
  { name: 'Teach',     find: 'findTeachWork', group: 'teach' },         // a tech fewer than TEACH.wanted know (see research.js)
  { name: 'Read',      find: 'findReadWork', group: 'research' },          // the same, but learning it from a book in the stockpile
  { name: 'Write',     find: 'findWriteWork', group: 'scribe' },         // a tech with too few written copies (see copiesWanted in research.js)
  { name: 'Research',  find: 'findResearchWork', group: 'research', endless: true },      // a project is picked and a research table is free
  { name: 'Watch',     find: 'findWatchWork', group: 'guard', endless: true },      // a watchtower where nobody keeps watch (see raids.js)
];
