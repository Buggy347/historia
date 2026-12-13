# Historia: Design

## The core idea

Historia is a top-down 2D colony sim in the spirit of RimWorld. You look down on a small patch of land and watch a group of villagers live, work and try to survive.

At the start of a game you pick a **place** and an **era** to found your village, for example medieval England, ancient Egypt or feudal Japan. That choice shapes everything that follows. Over time, **historical events** that fit your place and era hit the village:

- **Plagues** that make villagers sick
- **Wars** and raids that threaten the village
- **Harvests**, good years and bad, that decide whether there's enough food

So every place and era plays differently, and part of the fun is seeing how your village handles the history of its time.

**The long game: centuries.** Eventually a player can keep one village going for hundreds of years, almost like a grand strategy game. The village lives through one era into the next (for example medieval England into the Tudor age), as history moves on around it. This means, over time:
- **Generations:** villagers age, have children, grow old and die.
- **Eras that change:** new technology, buildings and events arrive as the years pass, and old ones fade.
- **A village that grows:** from a few huts to a town; later maybe the wider region (neighbours, a lord, trade, wars).
- **Knowledge and a tech tree** (like Hearts of Iron 4): technologies (farming methods, buildings, tools, weapons) are locked in a tree and unlocked by **knowledge**. Knowledge lives in two places:
  - **In villagers' heads:** each villager knows some things. They can teach another villager (a job), who learns it. If everyone who knows something dies, the village loses it.
  - **In items:** knowledge can be written down and kept, depending on the era: clay tablet, scroll, book, later a computer. A villager learns by reading one. These are ordinary items (stockpile, carried, stolen, burned), so they use the item system.
  - This makes the long game interesting: a plague can wipe out knowledge (a "dark age"), and writing things down protects it.
- **Code that lasts:** systems must handle long games (many years, many villagers, big saves) without slowing down. See "Build for growth" in the rules.

**The player keeps the village alive.** Villagers look after themselves in small ways, but the village only survives through the player's decisions. For example, villagers will eat on their own, but only food the player has had them harvest and store. If the player doesn't plan ahead, the village goes hungry.

The game runs in a web browser. It's made with JavaScript and the Phaser 3 game library.

## What's built so far

Every step, with details and how to test it, is in **HISTORY.md**. In short:

- **The world:** an 80 × 60 map (grass, trees, berry bushes, rocky hills with iron ore veins: `HILLS`, `terrain.js`; rock deep inside a hill stays dark and unexplored until mining comes close) with a movable, zoomable camera; a start screen to pick the place and era and type the village's name (six continents, each with its own land, era dates, names, raiders and crops; Europe is the old France; five eras from Prehistory to Modern, and the era follows the calendar as the years pass; see the decision log); a calendar with seasons (no berries regrow in winter); a summer harvest event (good, normal or bad).
- **Villagers:** walk paths with diagonal steps (no corner cutting), one per tile (they wait, go round, or idle ones step aside), find a new way when a wall goes up in their path, and give up when stuck; selected villagers show a faint line to where they're going and on to queued orders, wander, follow orders (right-click: walk, chop, harvest; Shift for a queue), carry things to the stockpile, eat from it when hungry, starve and lose health without food, and can die. They have eyes that show which way they face. They have first names and surnames (`data/names.js`); children take the father's. Newcomers ask to join when food is plentiful (Welcome or Turn away), up to 30 villagers (the lists scroll).
- **Building and work:** build mode (B) for walls and doors (drag a line; doors turn to fit their wall, beds turn with Q / E: `turns` in `TILES`), marking walls and doors to take down; stone walls (Masonry) built from stone, warmer and tougher than wood; Actions menu (G) to box-mark trees and bushes to gather, bushes to clear for good, or rocks to mine for stone; stockpile mode (Z) to add or remove stockpile areas anywhere. Walls and doors closed all round make a room (wooden floor, shown in hover). Each villager owns a bed; its room is their home. Day and night: villagers sleep at night (rest need). Cold winters: rooms keep villagers warm (warmth need), and a hearth burns wood to warm its room when it would be cold (villagers bring the wood). A mood from many causes feeds the village's stability. Villagers have real ages and can die of old age; couples form and share a home, and have children who grow up. Idle villagers do all of this on their own.
- **Combat:** raiders come in raids, go for the stockpile, steal and run off, and break walls and doors to get in. Draft villagers (R) to fight; drag a box to select a group; undrafted villagers flee; a drafted villager who falls sick is undrafted (they can be drafted again). Wounds bleed until someone tends them. Villagers make spears at a workbench (a stock target, like bread) and each grown-up takes one: more damage and a reach of 2 tiles. With Smithing, iron spears (from iron ore mined from veins in the hills) hit harder, and villagers swap up to them.
- **History and sickness:** events are entries in `EVENTS` (`data/events.js`): the harvest, newcomers, raids, feast days, the tithe, the war news and refugees of 1345–47, bad weather, effects that last a while (`EFFECTS`: war nearby, hard winter...), choice events made from data only (`run: 'showChoice'`, buttons with outcomes, like the peddler's trade), and diseases (`DISEASES`): the bloody flux, Saint Anthony's fire, and the Black Death in 1348. History for the Middle Ages runs from 1345 to 1453 (plague waves, the Jacquerie, the companies, Joan of Arc, the taille); for Early Modern from 1562 to 1788 (wars of religion, smallpox, billeted soldiers, famines, the Great Frost); for Classical from 58 BC to 451 (Caesar, the Roman tax, pestilences, raids across the Rhine, Attila).
- **Interface:** top bar (Menu, speed, date, stability, power, food days), villager list (right), bottom bar (Villagers table, Build, Actions, Stockpile, Farm, Research), villager info window (I), pause and speed controls, hover info, event banners (with questions), clickable alerts on the left (starving, bleeding, sick, raiders...: click to go there), pause menu (Esc: Save, Load, Controls, Settings, Quit), help screen (H: all controls, from `CONTROLS` in `data/help.js`), tutorial hints the first time you do something (`HINTS`), dev tools (`: tabs Time, Events, Timeline, Effects, Village, Stock, World, Research; events show live why they can or can't happen today).
- **Farming:** field zones (F) for a crop (`CROPS` in `data/crops.js`: nine crops of 1345 France, each with its sowing seasons): villagers plow, sow (seed from the stockpile, kept back from meals), and reap; crops grow by the day; in winter hardy ones wait, others die; the harvest event sets the yield. Food spoils in the stockpile (slower under a roof, grain keeps); villagers eat what spoils first. Crop rotation: soil per field tile, used up by grain, fed by peas and beans and fallow. A mill grinds grain into flour and an oven bakes it into bread (`RECIPES` in `data/recipes.js`), up to stock targets set in the Stockpile panel; bread stretches grain and lifts mood.
- **Research:** a tech tree like a focus tree (T), with a tab per era (each tech in the era it arrived in the village's place, from its dates; boxes laid out by themselves) that scrolls when it is bigger than the window: `TECHS` in `data/techs.js`, each locked by year, place and earlier techs; a village starts knowing what was common before its founding year. Villagers with nothing else to do research at research tables. Techs unlock buildings and actions (`tech` in `TILES` / `ACTIONS`). Knowledge lives in villagers' heads (`villager.knows`): the village can use a tech while one living villager knows it, and loses it when the last one dies. Villagers teach rare techs, write them down (books, `RECORDS`) and read them back. Some techs do things (`does`): Quarantine keeps the sick in bed and sickness inside rooms. Smithing makes iron spears from iron ore (recipes can need a `tech`).
- **Stability:** one village number (0–100): the average mood plus food, safety, sickness and overwork (`STABILITY_CAUSES` in `data/politics.js`). It moves a little each day toward its target and sets how fast everyone works (stable faster, unrest slower). Shown top-left and in the Politics panel (P). **Political power** (`POWER`, `POWER_CAUSES`): earned each day from stability, lost to crises left alone (starving, freezing, untended wounds); choices can give power or stability. **Policies** (`POLICIES`): enacted for power, with upkeep and a stability change: Rationing, Long workdays, Day of rest. **Decisions** (`DECISIONS`): one-off acts for power with a cooldown (feast, appeal for calm, call for settlers); outcomes reuse `CHOICE_OUTCOMES`. **Leaving** (`LEAVING`): in deep unrest the unhappiest grown-ups leave with their families. **Strike** (`STRIKE`): in unrest villagers stop working; a banner with demands (give in, break it, wait it out).
- **Burials:** whoever dies (villagers and raiders) leaves a body. You draw a graveyard in the Stockpile panel (Z), and idle villagers carry the dead there and lay them to rest in the era's way (`BURIAL_STYLES`, `burial` in `ERAS` / `PLACES` eras: mound, pyre with wood, churchyard, plain grave). Graves show who lies there, and burials go into the chronicle. Unburied bodies lower mood and may spread sickness (`BURIAL`).
- **Chronicle:** every banner and notable moment is written down with its date (C, a bottom-bar panel), with a summary of the run (years, peak population, births, deaths, events weathered), Copy to clipboard, and the summary on the final banner.
- **Saving:** in the browser: one manual slot plus 3 rotating autosaves (every 5 days); Load shows a list of slots; every feature is saved, also banners on screen and their questions (`ASKS` in `choices.js`).
- **Sprites:** a tile can use a 32 × 32 PNG from `sprites/` instead of its code-drawn picture (`sprite` in `TILES`); run `pack-sprites.bat` after changing a PNG (a page opened from a file can't load PNGs as textures, so they are packed into a script). A test grass sprite is the ground for every place.
- **Sound:** interface sounds (button clicks, opening panels, placing), files in `sounds/`.
- **Settings:** (Esc menu and start screen) master and interface volume, UI size (the game's drawing size), fullscreen, colourblind colours, tutorial hints; kept in the browser apart from saves.
- **Offline:** Phaser is included in `libs/`, so no internet is needed.

**How to run it:** double-click `index.html` in the project folder. It opens in your browser on the start screen. No internet needed.

**Files:** `index.html` (the web page), the game code in the `js/` folder (big data tables in `js/data/`) (see "How the code is organized" below), Phaser in the `libs/` folder (don't edit it), sprites in `sprites/` (packed by `pack-sprites.bat`, see `sprites.js`), `CREDITS.md` (credits and licenses), and `HISTORY.md` (every step in detail).

**Backup:** the code is saved on GitHub at https://github.com/Buggy347/historia

## How the code is organized

The game code is split into small files in the `js/` folder. There are no build tools: `index.html` first loads Phaser from `libs/phaser.min.js`, then our files one after another with `<script>` tags. The files share their names with each other, so **the order of the script tags matters**. A file can only use things from files loaded above it, and `main.js`, which starts the game, comes last.

| File | What it owns |
|------|--------------|
| `options.js` | The player's options (loaded before `settings.js`): volumes, UI size (`UI_SIZES`, sets `VIEW_WIDTH`/`VIEW_HEIGHT`), fullscreen, palettes (`PALETTES`, the meaningful colours in `COLORS`), `setOption` |
| `settings.js` | All the numbers you can change to experiment, the places (`PLACES`) and eras (`ERAS`), the kinds of job (`JOBS`), the starting villagers, and small helpers (`foodColor`, `formatYear`) |
| `data/*.js` | The big data tables, one file per topic, loaded right after `settings.js`: `names.js` (village names and surnames, `fullName`), `help.js` (`CONTROLS`, `HINTS`), `crops.js` (`CROPS`, `ROTATION`), `tiles.js` (`TILES`), `items.js` (`ITEMS`, `SPOIL`, `drawShapes`, `drawItemIcon`), `techs.js` (`TECHS`, `RECORDS`; after `items.js`), `recipes.js` (`RECIPES`: what mills and ovens make; adds their jobs to `JOBS`), `politics.js` (`STABILITY`, `STABILITY_CAUSES`), `events.js` (`EFFECTS`, `EVENTS`), then one file per era that adds its history to both (`events-classical.js`, `events-middle-ages.js`, `events-early-modern.js`) |
| `sprites.js` | Sprites: PNGs from `sprites/`, packed into `data/sprite-files.js` (`SPRITE_FILES`, made by `tools/pack-sprites.js` / `pack-sprites.bat`): loading (`loadSprites`), which tile uses which (`tileSprite`; `sprite` in `TILES`, drawn by `drawMap`) |
| `sound.js` | Sounds (`SOUNDS` in `settings.js`, files in `sounds/`): loading (`loadSounds`), playing (`playSound`), button clicks (`clickSounds`), mute |
| `settings-menu.js` | The Settings page (`makeSettingsPage`), used by the pause menu and the start screen |
| `start-scene.js` | The start screen: choosing a place and era, Start, Load saved game |
| `colony-scene.js` | The colony scene (the world): `create()` builds it, `update()` runs every frame |
| `input.js` | The keyboard and mouse: what each key and click does (`setupControls`, called from `create()`) |
| `modes.js` | Build, gather, stockpile and farm modes: on and off, choices, the line of walls, the dragged box, build-mode clicks |
| `camera.js` | The camera (moving, zoom bounds, following) and game speed and pause |
| `selection.js` | Selecting villagers (click, number keys, drag box) and right-click orders for the selection |
| `map.js` | The tiles: drawing the map, tile checks, hover descriptions, blueprints, gather marks, the stockpile areas and their stacks, berry regrowth |
| `terrain.js` | Making a new map (`makeMap`) and its hills with ore veins (`HILLS` in `settings.js`: `addHills`, `raiseHills`) |
| `pathfinding.js` | Pathfinding (`findPath`, `findPathToAny`), step times, the `MinHeap` |
| `rooms.js` | Rooms: areas closed in by walls and doors (`findRooms`, `roomOf`), worked out from the map. Homes: each villager's own bed (`villager.bed`, `homeOf`, `assignBed`) |
| `villagers.js` | The villagers: making them, newcomers, deciding what to do next (`nextAction`), facing and walking |
| `movement.js` | One character per tile (villagers and fighters): who stands where (`occupantOf`), waiting when blocked (`waitIfBlocked`), idle villagers stepping aside (`stepAside`), paths round people (`avoidingPeople`, `pathAroundPeople`), a new way when walls change (`rerouteIfWalled`), giving up when stuck (`giveUp`), path and queue lines for the selection (`drawPathLines`) |
| `health.js` | Health, wounds and tending, starving, death (`hurt`, `heal`, `killVillager`; `removeVillager`: taking a villager out, for death or leaving) |
| `eating.js` | Eating: going for a meal, the food in stock (`goEat`, `eatMeal`, `spareFood`) |
| `jobs.js` | Carrying and delivering, gathering, planting, starting and finishing jobs (`startJob`, `finishJob`) |
| `building.js` | Building plans and taking things down (`findBuildWork`, `continueBuild`) |
| `combat.js` | Fighters on other sides (raiders...): making them, spawning a group at the edge, the shared fight routine (`fightStep`, `attack`), their death (`killFighter`) |
| `sickness.js` | Diseases (`DISEASES` in `settings.js`): catching (`makeSick`), being sick, spreading to villagers close by, recovering and immunity |
| `sleep.js` | Night and sleep (`NIGHT`, `SLEEP` in `settings.js`): time of day, rest, going to bed and waking up |
| `warmth.js` | Cold and warmth (`COLD` in `settings.js`): temperatures outdoors and in rooms, warmth, warming up, hearths (`HEARTH`: burning wood, `findRefuelWork`) |
| `mood.js` | Mood (`MOOD`, `MOOD_CAUSES` in `settings.js`): causes, memories (`addMemory`) |
| `politics.js` | The village as a whole (`STABILITY`, `STABILITY_CAUSES` in `data/politics.js`): stability from the average mood and village causes (`stabilityCauses`, `stabilityTarget`), the daily move (`updateStability`), village memories (`addVillageMemory`), work speed (`stabilityWorkFactor`), political power (`POWER`: `powerCauses`, `updatePower`, `addPower`), policies (`POLICIES`: `policyFactor`, `enactPolicy`, `repealPolicy`), decisions (`DECISIONS`: `takeDecision`, `checkDecisionTable`), leaving (`LEAVING`: `checkLeaving`, `leaveVillage`), strikes (`STRIKE`: `checkStrike`, `startStrike`, `onStrike`) |
| `family.js` | Ages and families (`AGE` in `settings.js`): birth dates as day numbers (`dateNumber`), `ageOf`, old age (`checkAges`), couples (`partnerOf`, `checkCouples`, `moveInTogether`), children (`checkBirths`, `giveBirth`, `isChild`, `sleepBedOf`) |
| `farming.js` | Farming (`CROPS` in `data/crops.js`): field zones (`setFieldArea`), plowing, sowing, reaping (`findFarmWork`), daily growth (`growCrops`), yields (`cropYield`) |
| `crafting.js` | Making things at stations (`RECIPES` in `data/recipes.js`): stock targets (`craftKeep`), fetching inputs (also wood for hearths), grinding and baking (`findCraftWork`, `continueCraft`, `finishCraft`) |
| `research.js` | Research (`TECHS` in `data/techs.js`): what the village knows (`knows`), locks, the research project and its progress |
| `orders.js` | The player's orders (right-click) and the order queue (Shift + right-click) |
| `calendar.js` | Days, seasons and winter, the events (`checkEvents` runs the `EVENTS` table each day: harvest, newcomers, raids), and event banners (`showEvent`) |
| `choices.js` | Choice events (`run: 'showChoice'`): buttons whose outcomes come from `CHOICE_OUTCOMES` (run and checked by `runOutcomes` / `checkOutcomes`, also used by decisions) (items, a share taken, memory, effect, raid, sickness, a villager joins, a tech learned), and checking those entries; `ASKS`: every question banner described as plain data (an "ask"), which makes its buttons, so a save can ask it again (`askChoices`) |
| `chronicle.js` | The chronicle (`CHRONICLE` in `settings.js`): entries from every `showEvent` (`addChronicle`), first buildings (`noteBuilt`), the run's numbers (`chronicleStats`, `chronicleSummary`) |
| `burial.js` | Bodies, the graveyard and graves (`BURIAL`, `BURIAL_STYLES` in `settings.js`): a body where someone dies (`addBody`), the graveyard zone (`setGraveyardArea`), the burial work (`findBuryWork`, `continueBury`, `buryBody`), sickness from bodies (`checkBodies`) |
| `save.js` | Saving and loading: where the save is kept (the only code that knows), and turning the game into plain data and back |
| `ui-scene.js` | Everything that stays put on screen: counters, villager panel, speed and Save/Load buttons, hover info, banners and notes |
| `alerts.js` | Alerts: small clickable messages on the left that fade (`showAlert`; the colony calls `alert(text, target)`, in camera.js), click to pan there |
| `hints.js` | Tutorial hints (`HINTS` in `data/help.js`): the hint box, `showHint(on)` (the colony calls `hint(on)`, in camera.js), seen hints kept in options |
| `pause-menu.js` | The pause menu (Esc): Resume, Save, Load, Controls (also H: `toggleHelp`), Settings, Quit to start screen |
| `top-bar.js` | The bar along the top: Menu, speed buttons, date, stability, political power, food (days left) |
| `bottom-bar.js` | The bar along the bottom and its panels: Villagers (the table), Build, Actions, Stockpile and Farm |
| `dev-tools.js` | The dev tools (press `): the testing shortcuts and their panel |
| `villager-info.js` | The villager info window (I): its sections come from `VILLAGER_INFO` in `settings.js` |
| `research-window.js` | The research tree window (T, a bottom-bar panel): a tab per era, a tree that scrolls (mouse wheel) |
| `chronicle-window.js` | The Chronicle panel (C, a bottom-bar panel): summary, scrolling entries, Copy |
| `politics-window.js` | The Politics panel (P, a bottom-bar panel): stability, political power and their causes, policies, decisions |
| `main.js` | Starts the game. It must stay last |

The UI scene works the same way: `alerts.js`, `hints.js`, `pause-menu.js`, `top-bar.js`, `bottom-bar.js`, `dev-tools.js`, `villager-info.js`, `research-window.js`, `chronicle-window.js` and `politics-window.js` add their methods to it with `Object.assign(UIScene.prototype, { ... })`.

The colony scene is one big class whose methods live in several files. `colony-scene.js` has the class itself (`create`, `update`), and `input.js`, `modes.js`, `camera.js`, `selection.js`, `map.js`, `terrain.js`, `pathfinding.js`, `rooms.js`, `villagers.js`, `movement.js`, `health.js`, `eating.js`, `jobs.js`, `building.js`, `combat.js`, `sickness.js`, `sleep.js`, `warmth.js`, `mood.js`, `politics.js`, `family.js`, `research.js`, `farming.js`, `crafting.js`, `orders.js`, `calendar.js`, `choices.js`, `chronicle.js`, `burial.js`, `save.js` and `dev-tools.js` each add their methods to it with `Object.assign(ColonyScene.prototype, { ... })`. That means "add these functions to the colony scene, as if they were written inside the class". Inside them, `this` is the colony scene, as usual. A new colony method goes into whichever of these files it belongs to.

## What I want to build next

**High priority: clean-up and known risks.** These come before new features. When a new feature touches one of them, fix it in the same step.
1. **Old saves must still load.** `SAVE_VERSION` is 17. When the save format changes, raise it and add a step to `SAVE_MIGRATIONS` (`save.js`); new fields also get a default when missing. Check that an older save still loads after each save change. (Save safety is done: 3 rotating autosaves, versions with migrations, the save size shown and failed writes warned.)
2. **Events over the years.** `EVENTS` works in any year (checked: year limits, no skipped days, broken entries blocked by `checkEventTable`). Done: (b) eras follow the calendar (`eraOfYear`); (c) newcomer names, raider names and raid size come from the current era, and the hard-winter text fits any era. Still to decide (the user's choice): (a) history after 1348, and history for the other eras: outside 58 BC–451 AD, 1345–1453 and 1562–1788 only everyday events happen (Prehistory, 476–1344, 1454–1561 and Modern have no history yet) (feasts, harvest, newcomers, raids, weather, tithe, flux). Other wording may still sound medieval in other eras (check event texts when adding era events). Events, crops, techs and records carry `places` with a severity per place (`placeSeverity`); only Europe has history so far, the other continents get the everyday events (harvest, newcomers, raids, weather, flux; the Black Death in Asia and Africa).
3. **Combat is pulling focus.** Pause combat step 6 (war, invasion, battle). Raids are the only combat use until the core loop is done.
4. **Big villages.** Checked: 50 villagers at 10× run at about 85 fps (dev tools speed readout); pathfinding made quicker; cap raised to 30; stations and research tables are found from a list (`tilesByKind`, rooms.js) instead of scanning the map. Still slow-ish if needed later: work search runs one path search per target (`takeClosestJob`, `findBuildWork`), `drawMap()` redraws everything on any change.
5. **Interactions between features.** Checked (raids, spoiling, sickness, mood, wounds, drafting, children, events); fixed: patients wait to be tended, the sick aren't taught, drafted villagers eat when no enemies are around. Mill, oven, hearths and spears checked too (fixed: flames after loading, the held-spear count). Politics checked (2026-12-12; fixed: strikers still tend wounds, refuel hearths and take spears, queued work orders respect a strike, the Politics panel fits the Normal UI size). Noted: the tithe on crops skips flour and bread; a spear is lost with its owner. Check again when a new system arrives.
6. **Testing is syntax only.** Keep steps small and say what to test, since the user tests in the game.
7. **Large files.** Split a file by topic when it passes about 800 lines: move the code unchanged and keep the `Object.assign` pattern. (`settings.js`, `villagers.js`, `colony-scene.js` and `map.js` were split this way. `map.js` is at about 790 lines again: split it next time it grows.)

**Now: Stability and political power** (Hearts of Iron style; 2026-12-11), one step at a time. Steps 1–6 (Stability, Political power, Policies, Decisions, Leaving, Strike) and 8 (Graves and burials, 2026-12-12) are done. Still to come:
7. **Uprising** (only once combat is unpaused): rebels fight the loyal villagers.

Burial shortcuts, noted for later: graves can't be removed or moved yet; every villager's burial adds a chronicle entry (fine for now, part of the chronicle-size to-do); outside Europe the styles are only mound and plain grave.

History for other eras is done for Classical, Middle Ages (1345–1453) and Early Modern (2026-12-07). Still open (the user's choice): Modern, Prehistory, the early Middle Ages (476–1344).

**Later ideas, by area** (none picked yet; ask before starting one):
- **Farming:** manure from animals, droughts as events; maybe a "Three-field system" tech (it would only matter for eras before about 800 AD). The daily "Spoiled..." note may need to be quieter.
- **Houses and families:** doors on stone walls (now only in a gap); furniture and warm homes for mood; family names carried on, inheritance; a faster "years pass" mode.
- **Knowledge and research:** more media (clay tablets, scrolls) as `RECORDS` entries (ask first); materials (parchment) and fire; maybe only villagers who know a tech can use it (everything asks `knows()` in `research.js`, the one place to change). Cheaper techs past their `knownFrom` year ("behind the times" in HOI4). A research queue; villager skill; real effects for the "coming later" techs (plate armour, printing, hand cannon).
- **Combat step 6:** war, battle and invasion with the same parts: *invasion* = a big group that wants to kill or capture; *battle* = two sides in the field (maybe allies); *war* = a chain of raids and battles tied to the era. Needs groups/factions and morale (flee when losing). More defences against raids (palisade, alarm bell, spike traps; spears are done). Rules: reuse `hurt()`, `showEvent()`, `JOBS` and the registry; fighters are saved as plain data (targets as `id`s). Leftovers: raiders re-plan their path every step (fine for small groups, maybe slow for big battles); raiders don't pick the weaker door; villagers have fists or a spear (no bows or armour yet); soldiers are the `raiders` side under another name.
- **Eras:** events of their own for Prehistory, Classical, Early Modern and Modern; crops by era (no rye or buckwheat in some, potatoes in Modern); the starting three villagers (Ada, Bram, Cora) could take era names; a medium for writing before 400 AD (a Classical village knows Writing, but books start in 400).
- **Events and history:** more history after 1348 (with `date`, `after`, `fromYear`/`toYear` and `EFFECTS`); livestock (for "cattle driven off"); money and prices; a muster that takes a villager away (needs an "away" state); more diseases, tending the sick, sick villagers resting in beds.
- **Saves:** IndexedDB instead of localStorage (the 5 MB limit), compressing saves, real save files when the game becomes an .exe.
- **Chronicle:** it is kept whole; over centuries it may grow large (a shortcut): then keep the last entries and fold older ones into the summary.
- **Other:** at the Normal UI size, the PAUSED sign (top-bar.js) covers the end of a very long place card (a long village name, like "Saint-Martin-des-Champs · North America · Middle Ages"): move it clear of the card. Tiles that turn (`turns` in `TILES`) are drawn turned only from code shapes: a sprite PNG for a door or bed would not turn yet (a shortcut). Per-villager work priorities (on top of `WORK`); more kinds of berries; goals or milestones (on hold: more basic features first).

**Dev tools:** refined with each new feature (see the rules); a whole rework only when the user asks. Last one: rework 2, events and effects (2026-12-06).

## Decision log

- **Continents, no sub-regions** (2026-12-10, replacing "one place: France" of 2026-12-06): Europe, Asia, Africa, North America, South America, Oceania, each one typical land (Europe = France, Asia = northern China, Africa = the Sahel, North America = the eastern woodlands, South America = an Andean valley, Oceania = a Pacific island). **No Antarctica**: no one lived there in any of the game's eras and nothing grows there. Events carry `places: { europe: 1, asia: 0.8 }` (where, and how strong) and an optional era range; French history is Europe-only, with fixed national dates. Old saves load as Europe (save version 8). Keys that must never change: `europe` and the other place keys.
- **Five eras that follow the calendar** (2026-12-07): Prehistory, Classical (from 600 BC), Middle Ages (from 476), Early Modern (from 1500), Modern (from 1789), with quiet start years: 2000 BC, 100 AD, 1345, 1600, 1850. The era picked only sets the founding year; after that the era is worked out from the year. Era dates, descriptions, names and raiders belong to place + era (`PLACES.x.eras`, `eraData`, `eraOfYear(place, year)`); every founding year falls in its own era on every continent. Middle Ages stays the default.
- **Houses are rooms made from walls and doors** (RimWorld style: size = how big you draw it, material = the wall type). **Ages are real** calendar years (a child grows up at 14).
- **Knowledge lives in villagers' heads and in books**, not in the village as a whole: a tech is lost when the last villager who knows it dies, unless a book of it is kept. A village starts knowing what was common before its founding year.
- **Farming:** field zones (not single marked tiles); no watering (the harvest event is the weather); grain can be eaten as it is, or ground and baked into bread (more food, better mood); seed for the fields is kept back from meals.
- **Mood feeds Stability** (2026-12-11): each villager keeps their own mood; the village's stability is the average mood plus village causes. Work speed comes from stability only (not counted twice); mood still decides couples and children. "Work" as a cause means overwork. A revolt is a strike first; an armed uprising later. Burials come with graves, as their own step.
- **Art palette: Resurrect 64** (2026-12-12, chosen over Endesga 32): the user's own PNG sprites use it, and code-drawn tiles, crops and ground are recoloured to it (each place's second ground shade is 7% darker, off-palette, for the checkerboard). UI, villagers and items use it too (nearest colour, with a hand-picked dark-grey ramp for panels and buttons and 28 distinct newcomer colours); the colourblind palette (Okabe–Ito, `options.js`) is kept as it is. Sprites are 32 × 32 (`TILE_SIZE`).
- **History:** documented history is kept apart from gameplay guesses; no bad harvest is scheduled for 1345 (there's no French record of one); the Black Death has one fixed date (Summer 5, 1348), never earlier; dated national headlines are kept; random war effects about 1–2 times a game are fine.

## Rules for working on this game

- Keep it simple.
- **Never add or split major content without asking first** (new places, regions, eras, big event chains, new systems).
- Add one feature at a time.
- **Clean-up passes.** Every few features, stop and check how new and old features work together. Work through the High priority list first.
- **Dev tools with new features.** When a new feature is finished and would be easier to test with a shortcut (spawn, set a state, jump a date, trigger an event), add or update that shortcut in `dev-tools.js` in the same step, and say in the final message what was added. Features that need no testing help skip this.
- **Dev tool rework reminder.** When a finished feature's step number in HISTORY.md ends in 0 or 5, add this line to the final message: "Reminder: you can ask for a whole dev tool rework when you want one." Don't start a rework unless the user asks.
- Explain each step in plain language. I'm a beginner.
- Always tell me how to run and test the new feature.
- Stop after each feature so I can try it before moving on.
- When a feature is finished, add a short entry to HISTORY.md (and update this file only if the summary or plans change).
- Testing by Claude: only a quick syntax check and the existing quick tests. No browser runs or screenshots unless I say something didn't work. I test in the game myself.
- Save to GitHub (commit and push) when I ask.
- **Check the existing systems before building a new one.** Reuse what's there instead of making a parallel system. For example: any damage goes through `hurt()`, any announcement through `showEvent()`, any new villager job through `JOBS` and `startJob`/`finishJob`, anything shown on screen through the registry and `listen()`. New colony methods go into the file that owns that area (see "How the code is organized").
- **Build for growth (scalability).** When making a new system, assume more of the same kind will come later (more items, buildings, plants, jobs, events). Put the kinds in one table in `settings.js` (or, for a big table, its own file in `js/data/`) and write the code to loop over that table, so adding one more is a new line in the table, not new code in many files. If saving effort means taking a shortcut that doesn't scale, say so plainly and add it to the to-do list.
- **Every new feature must support saving.** Any new game state goes into `makeSaveData()` and is put back when a game is loaded. Saves hold plain data only (numbers, text, true/false, lists, simple objects), never Phaser objects. Anything that points at something else is saved as an ID (a villager's `id`, a tile's x and y). If the save format changes, raise `SAVE_VERSION` and add a step to `SAVE_MIGRATIONS` in `save.js` that upgrades older saves.
