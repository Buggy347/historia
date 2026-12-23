// data/help.js - part of Historia (see DESIGN.md for how the files fit together).
//  Help for new players: the list of controls (the H screen, also Esc >
//  Controls) and the tutorial hints that pop up the first time you do
//  something (shown by hints.js).

// The controls: one row per key, as [key, what it does]. A new key is one
// more line here; the help screen grows by itself.
const CONTROLS = [
  ['Arrows / WASD', 'Move the camera'],
  ['Mouse wheel', 'Zoom'],
  ['Left-click', 'Select a villager'],
  ['Left-drag', 'Select a group (Shift: add to it)'],
  ['Right-click', 'Order: walk, chop, harvest, pick herbs, hunt; on a bed: make it theirs'],
  ['Shift + right-click', 'Queue an order'],
  ['Right-drag', 'Cancel the plans and marks in the box'],
  ['1 - 9', 'Find a villager (in build mode: pick a building, in the Build panel\'s order)'],
  ['N', 'Find the next idle villager'],
  ['Space', 'Pause / carry on'],
  ['+ / -', 'Game speed: faster / slower'],
  ['B', 'Build mode (walls, doors, workplaces)'],
  ['Q / E', 'In build mode: turn a bed before placing it'],
  ['Shift + click', 'In build mode: number a plan to build it first (again: take the number off)'],
  ['G', 'Actions (chop, harvest, clear, mine, hunt)'],
  ['Z', 'Areas and Zones (stockpile, graveyard, gathering spot, fields, school, hospital, worship, meeting hall, shelter)'],
  ['F', 'Areas and Zones, on Fields'],
  ['X', 'Production (stock targets, what is in stock, gain and use)'],
  ['Click / right-click', 'In Villagers > Work: a side job on or off / make it their main job'],
  ['R', 'Draft / undraft (then right-click a raider)'],
  ['I', 'Info window of the selected villager'],
  ['T', 'Research tree'],
  ['C', 'Chronicle (the village story)'],
  ['P', "Politics (stability, political power, policies)"],
  ['H', 'This help screen'],
  ['Esc', 'Leave a mode, close a window, or the menu'],
  ['` (under Esc)', 'Dev tools'],
];

// The tutorial hints. Each one shows once (remembered in the browser, see
// options.hintsSeen), the first time its "on" happens:
//   'start'          the game begins
//   'select'         a villager is selected
//   'order'          a villager is given a right-click order
//   'draft'          a villager is drafted
//   'raid'           raiders arrive
//   'fire'           a fire breaks out (see blaze.js)
//   'body'           someone dies and leaves a body (see burial.js)
//   'fallen'         a raider falls, but is alive (see prisoners.js)
//   'winter'         the cold season is close (or it's here already)
//   'drySeason'      the same where it's a dry season (see climate.js)
//   'sick'           a villager falls sick
//   'famine'         food for only a few days (see WARNINGS in data/politics.js)
//   'unrest'         stability is low enough for a strike (the same)
//   'panel:<name>'   a bottom-bar panel opens (build, gather, zone, production,
//                    villagers, research, chronicle, politics)
//   'tab:work'       the Work tab of the Villagers panel opens
//   'zone:<key>'     a zone is picked in the Areas and Zones panel (a key of ZONES)
//   'action:<key>'   an action is picked in the Actions panel (a key of ACTIONS)
// "after": only once that other hint has been shown (to chain them).
// A new hint is one more entry here.
const HINTS = [
  { id: 'welcome', on: 'start',
    text: 'Welcome! Left-click a villager to select them. Press H at any time to see all the controls.' },
  { id: 'select', on: 'select',
    text: 'Right-click a tree to chop it, or a berry bush to pick its berries. Shift + right-click queues more orders.' },
  { id: 'order', on: 'order',
    text: 'Villagers carry what they gather to the stockpile, and eat from it. To mark many trees or bushes at once, press G.' },
  { id: 'gather', on: 'panel:gather',
    text: 'Pick an action in the panel below, then drag a box over the map. Idle villagers do the work. Esc leaves.' },
  { id: 'hunt', on: 'action:hunt',
    text: 'Drag a box over wild animals to mark them, or right-click one with a villager selected. Meat goes off fast: cook or dry it. ' +
      'Hunt about a third of a herd each year and it stays as big. Give hunters spears (a workbench) before they go after boar.' },
  { id: 'build', on: 'panel:build',
    text: 'Drag a line to place walls. Walls and a door all round make a room: a home with a bed keeps villagers warm. Right-drag a box to cancel plans (start it on a building to take buildings down). Shift + click plans to number them: they are built first.' },
  { id: 'quest', on: 'quest',
    text: 'The quest is a line on the left, with the days you have. Click it to see what to do and the reward, to send goods, or to give up.' },
  { id: 'badFood', on: 'badFood',
    text: 'Raw grain and food going off can make villagers sick. Cook stew over a campfire or hearth, turn grain into bread (or what your people make instead: see Build > Production), and keep the stockpile under a roof.' },
  { id: 'zone', on: 'panel:zone',
    text: 'Pick a zone, then drag a box to draw it; right-drag removes it. The stockpile holds what villagers gather, the graveyard is where the dead are laid to rest, the village meets at the gathering spot on feast days, and Fields grow crops.' },
  { id: 'farm', on: 'zone:field',
    text: 'Pick a crop, then drag a box to make a field. Each crop is sown only in some seasons: hover a crop to see when.' },
  { id: 'pasture', on: 'zone:pasture',
    text: 'Drag a box to draw a pasture for your animals. Put a fence and a gate round it (Build, B), or they stray. ' +
      'Each kind needs its own room to graze; the ones that don\'t fit eat from your stores. Production (X) > Livestock shows it all.' },
  { id: 'winterFeed', on: 'winterFeed',
    text: 'In the cold season your animals eat crops from the stores (never the seed). Too few? Keep fewer animals (Production, X > Livestock): ' +
      'a Herder butchers the ones above the number to keep. Hungry animals die in about ' + PASTURE.starveDays + ' days.' },
  { id: 'production', on: 'panel:production',
    text: 'Set stock targets for what villagers make (food, spears...), see what the stockpile holds, and how fast each thing comes in and goes out.' },
  { id: 'research', on: 'panel:research',
    text: 'Pick a tech to research. Villagers with nothing else to do study at a research table (build one with B).' },
  { id: 'villagers', on: 'panel:villagers',
    text: 'All your villagers in one table. Click a row to find them; press I for one villager\'s full info. The "Click to Assign Jobs" tab says who does what.' },
  { id: 'work', on: 'tab:work',
    text: 'Click a job to have someone help with it, right-click to make it their main job. ★ is their calling: they are happier and faster at it. ' +
      'A hamlet has no limits; from 10 people on, the Trades policy (Politics, P) sets them.' },
  { id: 'chronicle', on: 'panel:chronicle',
    text: 'The chronicle writes down everything that happens to your village, with its date.' },
  { id: 'politics', on: 'panel:politics',
    text: "Stability is the whole village's mood: the average mood plus food, safety, sickness and overwork. A stable village works faster. " +
      'Stability earns political power, which pays for policies (one in force in each group).' },
  { id: 'draft', on: 'draft',
    text: 'Drafted villagers stop working and wait for orders. Right-click a raider to attack. Press R again to send them back to work.' },
  { id: 'raid', on: 'raid',
    text: 'Raiders! Select your villagers (drag a box) and press R to draft them, then right-click the raiders. The others run to the shelter, if you marked a room as one (Z).' },
  { id: 'fire', on: 'fire',
    text: 'Fire! Villagers put it out by themselves, or right-click the flames to send someone. Fire only spreads to things right next to it: ' +
      'a tile of open ground or a stone wall stops it. Keep campfires a tile away from wood.' },
  { id: 'body', on: 'body',
    text: 'Someone has died. Draw a graveyard in the Areas and Zones panel (Z): idle villagers carry the dead there and bury them. ' +
      'Unburied bodies sadden the village and spread sickness.' },
  { id: 'fallen', on: 'fallen',
    text: 'A raider has fallen, but is alive. Draw a Prison (Areas and Zones, Z) in a closed room with a bed: once the raiders are gone, villagers bring them in. ' +
      'Click a prisoner to ask them to join, or let them go. With no free prison bed they die within a day.' },
  { id: 'winter', on: 'winter',
    text: 'The cold season is coming. Reap your fields in time: the frost kills most crops, and nothing grows until it is over. Store food and wood, ' +
      'and give everyone a bed in a closed room with a hearth (villagers keep it burning from the wood in the stockpile).' },
  { id: 'drySeason', on: 'drySeason',
    text: 'The dry season is coming, and nothing grows until the rains come back. Crops that are not ripe by then wither; ripe ones can wait ' +
      'to be reaped. Your animals still find dry grass. Store enough food to last until the next harvest.' },
  { id: 'sick', on: 'sick',
    text: 'Someone is sick. The sick rest instead of working, and some sicknesses spread to people close by. ' +
      'They get better sooner in a hospital: a closed room with sickbeds, drawn in Areas and Zones (Z).' },
  { id: 'famine', on: 'famine', after: 'order',
    text: 'Food is running low. Mark berry bushes to pick (G), and cook stew at a campfire. In Politics (P) > Policies, Rationing makes meals smaller; ' +
      'in a famine you can also eat the seed grain, but then fields stay empty.' },
  { id: 'unrest', on: 'unrest',
    text: 'The village is in unrest: villagers may strike, and later leave for good. Politics (P) shows what drags stability down. ' +
      'Food, warm homes and burials help, and so do policies like Feast Days or Village Assemblies.' },
];
