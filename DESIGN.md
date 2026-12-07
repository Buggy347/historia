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

The full list of steps (1–34), with details and how to test each one, is in **HISTORY.md**. In short:

- **The world:** an 80 × 60 map (grass, trees, berry bushes) with a movable, zoomable camera; a start screen to pick the place and era (one place, France, in 1345; see the decision log); a calendar with seasons (no berries regrow in winter); a summer harvest event (good, normal or bad).
- **Villagers:** wander, follow orders (right-click: walk, chop, harvest; Shift for a queue), carry wood and berries to the stockpile, eat from it when hungry, starve and lose health without food, and can die. They have eyes that show which way they face. A Stop button holds them still. Newcomers ask to join when food is plentiful (Welcome or Turn away), up to 12 villagers.
- **Building and work:** build mode (B) for walls and doors (drag a line), marking walls and doors to take down; Actions menu (G) to box-mark trees and bushes to gather, or bushes to clear for good; stockpile mode (Z) to add or remove stockpile areas anywhere. Walls and doors closed all round make a room (wooden floor, shown in hover). Each villager owns a bed; its room is their home. Day and night: villagers sleep at night (rest need). Cold winters: rooms keep villagers warm (warmth need). A mood from many causes changes work speed. Villagers have real ages and can die of old age; couples form and share a home, and have children who grow up. Idle villagers do all of this on their own.
- **Interface:** villager panel (right), bottom bar (Villagers table, Build, Gather, Stockpile), pause and speed controls, hover info, event banners (with questions), pause menu (Esc: Save, Load, Controls, Quit), dev tools (`: tabs Time, Events, Timeline, Effects, Village, Stock, World, Research; events show live why they can or can't happen today).
- **Farming:** field zones (F) for a crop (`CROPS` in `data/crops.js`: nine crops of 1345 France, each with its sowing seasons): villagers plow, sow (seed from the stockpile, kept back from meals), and reap; crops grow by the day; in winter hardy ones wait, others die; the harvest event sets the yield. Food spoils in the stockpile (slower under a roof, grain keeps); villagers eat what spoils first. Crop rotation: soil per field tile, used up by grain, fed by peas and beans and fallow.
- **Research:** a tech tree like a focus tree (T): `TECHS` in `data/techs.js`, each locked by year, place and earlier techs; a village starts knowing what was common before its founding year. Villagers with nothing else to do research at research tables. Techs unlock buildings and actions (`tech` in `TILES` / `ACTIONS`). Knowledge lives in villagers' heads (`villager.knows`): the village can use a tech while one living villager knows it, and loses it when the last one dies. Villagers teach rare techs, write them down (books, `RECORDS`) and read them back.
- **Saving:** in the browser: one manual slot plus 3 rotating autosaves (every 5 days); Load shows a list of slots; every feature is saved.
- **Offline:** Phaser is included in `libs/`, so no internet is needed.

**How to run it:** double-click `index.html` in the project folder. It opens in your browser on the start screen. No internet needed.

**Files:** `index.html` (the web page), the game code in the `js/` folder (big data tables in `js/data/`) (see "How the code is organized" below), Phaser in the `libs/` folder (don't edit it), `CREDITS.md` (credits and licenses), and `HISTORY.md` (every step in detail).

**Backup:** the code is saved on GitHub at https://github.com/Buggy347/historia

## How the code is organized

The game code is split into small files in the `js/` folder. There are no build tools: `index.html` first loads Phaser from `libs/phaser.min.js`, then our files one after another with `<script>` tags. The files share their names with each other, so **the order of the script tags matters**. A file can only use things from files loaded above it, and `main.js`, which starts the game, comes last.

| File | What it owns |
|------|--------------|
| `settings.js` | All the numbers you can change to experiment, the places (`PLACES`) and eras (`ERAS`), the kinds of job (`JOBS`), the starting villagers, and small helpers (`foodColor`, `formatYear`) |
| `data/*.js` | The big data tables, one file per topic, loaded right after `settings.js`: `crops.js` (`CROPS`, `ROTATION`), `tiles.js` (`TILES`), `items.js` (`ITEMS`, `SPOIL`, `drawShapes`, `drawItemIcon`), `techs.js` (`TECHS`, `RECORDS`; after `items.js`), `events.js` (`EFFECTS`, `EVENTS`) |
| `start-scene.js` | The start screen: choosing a place and era, Start, Load saved game |
| `colony-scene.js` | The colony scene (the world): `create()` builds it, `update()` runs every frame |
| `input.js` | The keyboard and mouse: what each key and click does (`setupControls`, called from `create()`) |
| `modes.js` | Build, gather, stockpile and farm modes: on and off, choices, the line of walls, the dragged box, build-mode clicks |
| `camera.js` | The camera (moving, zoom bounds, following) and game speed and pause |
| `selection.js` | Selecting villagers (click, number keys, drag box) and right-click orders for the selection |
| `map.js` | The tiles: making and drawing the map, tile checks, hover descriptions, blueprints, gather marks, the stockpile areas and their stacks, berry regrowth, and pathfinding |
| `rooms.js` | Rooms: areas closed in by walls and doors (`findRooms`, `roomOf`), worked out from the map. Homes: each villager's own bed (`villager.bed`, `homeOf`, `assignBed`) |
| `villagers.js` | The villagers: making them, newcomers, deciding what to do next (`nextAction`), facing and walking |
| `health.js` | Health, wounds and tending, starving, death (`hurt`, `heal`, `killVillager`) |
| `eating.js` | Eating: going for a meal, the food in stock (`goEat`, `eatMeal`, `spareFood`) |
| `jobs.js` | Carrying and delivering, gathering, planting, starting and finishing jobs (`startJob`, `finishJob`) |
| `building.js` | Building plans and taking things down (`findBuildWork`, `continueBuild`) |
| `combat.js` | Fighters on other sides (raiders...): making them, spawning a group at the edge, the shared fight routine (`fightStep`, `attack`), their death (`killFighter`) |
| `sickness.js` | Diseases (`DISEASES` in `settings.js`): catching (`makeSick`), being sick, spreading to villagers close by, recovering and immunity |
| `sleep.js` | Night and sleep (`NIGHT`, `SLEEP` in `settings.js`): time of day, rest, going to bed and waking up |
| `warmth.js` | Cold and warmth (`COLD` in `settings.js`): temperatures outdoors and in rooms, warmth, warming up |
| `mood.js` | Mood (`MOOD`, `MOOD_CAUSES` in `settings.js`): causes, memories (`addMemory`), work speed |
| `family.js` | Ages and families (`AGE` in `settings.js`): birth dates as day numbers (`dateNumber`), `ageOf`, old age (`checkAges`), couples (`partnerOf`, `checkCouples`, `moveInTogether`), children (`checkBirths`, `giveBirth`, `isChild`, `sleepBedOf`) |
| `farming.js` | Farming (`CROPS` in `data/crops.js`): field zones (`setFieldArea`), plowing, sowing, reaping (`findFarmWork`), daily growth (`growCrops`), yields (`cropYield`) |
| `research.js` | Research (`TECHS` in `data/techs.js`): what the village knows (`knows`), locks, the research project and its progress |
| `orders.js` | The player's orders (right-click) and the order queue (Shift + right-click) |
| `calendar.js` | Days, seasons and winter, the events (`checkEvents` runs the `EVENTS` table each day: harvest, newcomers, raids), and event banners (`showEvent`) |
| `save.js` | Saving and loading: where the save is kept (the only code that knows), and turning the game into plain data and back |
| `ui-scene.js` | Everything that stays put on screen: counters, villager panel, speed and Save/Load buttons, hover info, banners and notes |
| `pause-menu.js` | The pause menu (Esc): Resume, Save, Load, Controls, Quit to start screen |
| `bottom-bar.js` | The bar along the bottom and its panels: Villagers (the table), Build, Gather and Stockpile |
| `dev-tools.js` | The dev tools (press `): the testing shortcuts and their panel |
| `villager-info.js` | The villager info window (I): its sections come from `VILLAGER_INFO` in `settings.js` |
| `research-window.js` | The research tree window (T, a bottom-bar panel) |
| `main.js` | Starts the game. It must stay last |

The UI scene works the same way: `pause-menu.js`, `bottom-bar.js`, `dev-tools.js`, `villager-info.js` and `research-window.js` add their methods to it with `Object.assign(UIScene.prototype, { ... })`.

The colony scene is one big class whose methods live in several files. `colony-scene.js` has the class itself (`create`, `update`), and `input.js`, `modes.js`, `camera.js`, `selection.js`, `map.js`, `rooms.js`, `villagers.js`, `health.js`, `eating.js`, `jobs.js`, `building.js`, `combat.js`, `sickness.js`, `sleep.js`, `warmth.js`, `mood.js`, `family.js`, `research.js`, `farming.js`, `orders.js`, `calendar.js`, `save.js` and `dev-tools.js` each add their methods to it with `Object.assign(ColonyScene.prototype, { ... })`. That means "add these functions to the colony scene, as if they were written inside the class". Inside them, `this` is the colony scene, as usual. A new colony method goes into whichever of these files it belongs to.

## What I want to build next

**High priority: clean-up and known risks.** These come before new features. When a new feature touches one of them, fix it in the same step.
1. **Old saves must still load.** `SAVE_VERSION` is 2. When the save format changes, raise it and add a step to `SAVE_MIGRATIONS` (`save.js`); new fields also get a default when missing. Check that an older save still loads after each save change. To do here (save safety):
   - **Autosave to a rotating set of slots: done.** 3 autosave slots every 5 days, plus the manual slot; Load shows a list.
   - **Version the save and add migrations: done.** `SAVE_MIGRATIONS` upgrades a save one version at a time; newer saves are refused.
   - **Show the save size and warn if a write fails: done.** The pause menu shows how much room saves take (`SAVE_STORAGE`); a failed autosave shows a banner.
   - Later: IndexedDB instead of localStorage (the 5 MB limit), compressing saves, and real files when the game becomes an .exe.
2. **Knowledge in heads and books** (`research.js`), in three steps: 1. heads (done), 2. teaching (done), 3. books (done). Later: more media (tablets, scrolls) as `RECORDS` entries (ask first). See "Knowledge in heads and books" below.
3. **Events over the years: checked.** `EVENTS` works in any year: dated and year-limited events stop on time, days can't be skipped, a broken entry is blocked and shown in the dev tools (`checkEventTable`), and a day past a season's end counts as its last day. Events tied to a period now have years (feasts from 500, tithe 779–1790, refugees and soldiers until 1364). Places: one place by decision (if more come back, events need a `places` condition, like `RECORDS`). Still to decide: (a) history after 1348: after it only everyday events remain (feasts, harvest, newcomers, raids, weather, tithe, flux); (b) eras that follow the calendar: the era picked at the start stays forever (raid size, the era label); (c) wording that changes with the years: raiders are "Bandits and routiers" in every year, newcomers' names stay medieval, the hard-winter text mentions Martinmas.
4. **Large files.** `settings.js` split: done (its big tables are in `js/data/`, it is now about 570 lines). `villagers.js` split: done (into `health.js`, `eating.js`, `jobs.js`, `building.js`; about 500 lines left). `colony-scene.js` split: done (into `input.js`, `modes.js`, `camera.js`, `selection.js`; about 400 lines left). All three done; split again when a file passes about 800 lines. Keep the `Object.assign` pattern.
5. **Combat is pulling focus.** Pause combat step 6 (war, invasion, battle). Raids are the only combat use until the core loop is done.
6. **Big villages are untested.** Every frame loops over villagers and the map. Check speed with a large village. The 12-villager cap should be revisited as the village grows.
7. **Interactions between features.** Check new systems against old ones, for example raids and food spoiling, sickness and mood, wounds and drafting, children and events.
8. **Testing is syntax only.** Keep steps small and say what to test, since you test in the game.

**Now: farming** (one step at a time). Historically, France in 1345 used the three-field system: winter grain (wheat, rye), a spring crop (barley, oats, peas, beans), and a fallow field; gardens grew cabbage, onions, leeks and turnips (orange carrots only came around 1600).
1. **Fields and barley (done).** Field zones (F), plow, sow with seed from the stockpile, grow, reap, eat (`farming.js`).
2. **More crops and seasons (done).** Barley, oats, wheat, rye, peas, beans, cabbage, onions, turnips; winter-hardy crops wait through winter; a sown field can get a next crop; seed for the fields is kept back from meals.
3. **Storing food for winter (done).** Food spoils per day (`spoils` in `ITEMS`, `SPOIL`): faster in summer, slower in winter and under a roof; grain, peas and beans keep. Villagers eat what spoils first. Some crops stand bad years better (`badYear`).
4. **Crop rotation (done).** Soil per field tile (`ROTATION`): crops use it up or feed it (`soil` in `CROPS`), the same crop twice costs more, empty and fallow fields rest; yield depends on it. Later maybe a "Three-field system" tech (it would only matter for eras before about 800 AD).
5. Later: a mill and an oven (bread), manure, droughts.


**Houses, rooms and families (done).** Houses are rooms made from walls and doors (RimWorld style: size = how big you draw it, material = the wall type). Ages are real (a child grows up at about 14).
1. **Rooms (done).** Areas closed in by walls and doors (`rooms.js`).
2. **Homes (done).** Each villager owns a bed (they take a free one, or right-click a bed to give it); their home is the room the bed is in.
3. **Night and sleep (done).** Day and night; a rest need; villagers sleep in their own bed (or on the ground, slower) (`sleep.js`).
4. **Winter cold and warmth (done).** Temperatures by place and season; rooms are warmer by their walls' insulation; a warmth need; cold villagers go into a warm room (`warmth.js`). Later: a hearth (burns wood) for warm nights, and stone walls (Masonry) warmer than wood.
5. **Happiness (done).** A mood from the `MOOD_CAUSES` table (checks like own room, cold, hunger; memories like slept in a bed, mourning); happy villagers work faster, unhappy ones slower (`mood.js`). Later: very unhappy villagers leave; warm (stone) homes and furniture add mood.
6. **Age, couples and children** (three parts, `family.js`):
   - **6a. Ages and old age (done).** Sex and birth date; real ages; death of old age from 60; a 10× speed button.
   - **6b. Couples (done).** Single adults pair up (`FAMILY`) and move into one room; mood for living together or apart, and for losing a partner.
   - **6c. Children (done).** Pregnancy, birth (a mixed color), children don't work or fight, sleep in a parent's bed until 6, grow up at 14. Up to 12 villagers.
   - Later: children learning (knowledge in heads), very unhappy villagers leaving.

**Next feature: the combat system** (planned, not built yet). It is the base for later raids, invasions, battles and wars, so it is built as small reusable parts, and the events come after.

Plan, in small steps (one at a time, test after each):
1. **Hostile fighters (done, step 45).** A new kind of character next to villagers: has an `id`, a `side` (`'village'` or a hostile side such as `'raiders'`), health, and a position. Drawn like villagers but in another colour. Saved in `makeSaveData()`. A dev tool spawns a few at the map edge. New file `js/combat.js` (adds methods to `ColonyScene`; loaded after `villagers.js`).
2. **Fighting rules (done, step 46).** One shared fight routine for both sides: find the nearest enemy, walk to it (existing pathfinding), hit in melee with a cooldown. Numbers (damage, speed, range, cooldown) go in `settings.js` in a `COMBAT` table, with a "weapon" per fighter so spears, bows and armour can be added later. All damage goes through `hurt()` and deaths through `killVillager` (or a shared death function), with a cause such as 'a raider'.
3. **Villagers fight back (done, step 47).** A **Draft** toggle on the villager panel / Villagers table (like RimWorld): drafted villagers stop working, can be ordered with right-click to move or attack, and fight when enemies come close. Undrafted villagers flee from enemies. Fits the existing order queue and Stop button.
4. **Walls and doors matter (done, step 50).** Enemies path around walls and doors; if there is no way in, they attack the wall or door (walls get health). Door open/closed rules for each side.
5. **Raid event (done, step 51)** (first real use). Through `showEvent()`: a group arrives at the edge, goes for the stockpile, steals food and wood, then flees. Size depends on the place, era and village wealth. Lives in `calendar.js` with the other events.
6. **Later: war, battle, invasion.** The same parts with different goals and sizes: *invasion* = a big group that wants to kill or capture; *battle* = two sides in the field (maybe allies); *war* = a longer chain of raids and battles tied to the era. Needs groups/factions, morale (flee when losing), and healing/wounds.

Rules for the combat code: reuse `hurt()`, `showEvent()`, `JOBS` and the registry; fighters are saved as plain data (target stored as an `id`); raise `SAVE_VERSION` (with a migration) when the save format changes.

**Drag-select: done (step 49).** Drag a box to select several villagers at once (to draft and order them as a group).

**Research: done (three steps).** The tech tree (T), research tables, and unlocks. To do later:
- **Knowledge in heads and books:** step 1 done: each villager knows techs (`knows`); only the one who finishes research learns it; newcomers know what's common in their year; children know nothing; the village loses a tech when the last knower dies. Step 2 done: idle adults teach a tech while fewer than 3 know it (`TEACH`), also to children from 6. Step 3 done: written knowledge (`RECORDS`: one medium per era, books for now): villagers who know Writing write one copy of each tech at a research table; copies are ordinary items (stockpile, carried, stolen); a villager learns a rare or lost tech by reading one. Later: materials (parchment), fire, more media. Later maybe: only villagers who know a tech can use it. Everything asks `knows()` in `research.js`, so that is the one place to change.
- **Scrolling the tree:** the tree window is a fixed size (3 rows fit). A bigger tree, over several eras, needs scrolling or panning. (A shortcut that doesn't scale yet.)
- Techs past their `knownFrom` year (common knowledge in the world) could cost less, like "behind the times" in HOI4.
- A queue of research projects; villager skill making research faster; real effects for the "coming later" techs (masonry, armour, quarantine, printing).

Other ideas:

**First: quality of life (small steps that make the game nicer to play)**
- Villager panel with status, and camera pan/follow: done (step 10).
- Pause and speed controls: done (step 11).
- Queue of orders (Shift + right-click): done (step 12).
- Number keys 1/2/3 to select a villager and jump the camera to them: done (step 13).
- Hover info (point at a tile to see what it is): done (step 14).

**Now: UI cleanup (three steps).**
- Pause menu (Esc): done (step 25).
- Bottom bar with Villagers and Build panels: done (step 26).
- Slim villager list on the right: done. Follow, Stop and Draft are in the Villagers table.

**Item rework: done (step 38).** All items (food, wood, seeds) are in one `ITEMS` table (now in `data/items.js`). The stockpile is `this.stock`, a villager's load is `villager.carried`, and stacks, counters, hover text, dot markers, dev tools and saving all loop over `ITEMS`. A new item is one entry (name, unit, stack, side, icon, dot).

**Other reworks for scalability (next, one at a time, tables in pure data so mods can add to them later):**
- **Tile types table (`TILES`): done (step 39).** Name, save letter, walkable, picture, plan and take-down data per tile, all in one table (now `data/tiles.js`).
- **Build menu from the table: done (step 40).** A building with a `build` entry in `TILES` appears in the Build panel, the number keys and the labels on its own.
- **Actions table: done (step 41).** `ACTIONS` in `settings.js`: what each Actions-panel choice marks, its job, colour, hover text and summary.
- **Work list for villagers: done (step 42).** `WORK` in `settings.js`; `nextAction` loops over it. Next idea on top of it: per-villager work priorities.

All five scalability reworks (items, tiles, build menu, actions, work list) are done.

**Dev tools rework (when the user asks).** The dev tool window (`dev-tools.js`) gets refined after each new feature. A whole rework tidies its tabs and shortcuts in one go (when the user asks). Last one: rework 2, events and effects (2026-12-06).

**Basic colony features.** The game needs more of the basics fleshed out before more events.
- A stockpile you can see, with wood carried there too: done (step 19).
- Building wooden walls from blueprints, built by idle villagers: done (step 21).
- Taking walls down (mark them in build mode): done (step 24).
- Doors (on open ground or on a wall): done (step 32).
- Building ideas for later: huts and rooms.
- Save and load (one slot in the browser): done (step 23). Later: a real save file when the game becomes an .exe, and more slots.
- Jobs without micromanaging (mark trees and bushes, idle villagers do them): done (step 27).
- Newcomers asking to join when food is plentiful (Welcome or Turn away): done (step 31).
- Other ideas: farming, sleep and day/night, winter cold and shelter.
- On hold for now: goals or milestones to aim for (more basic features come first).

**The big goals:**
- A start screen where you choose the place and era: done (step 15). (Right now the era is only shown. It starts to matter with the calendar and events.)
- A calendar with days, seasons and years: done (step 16).
- Seasons that matter: done (step 17). No berries regrow in winter.
- Historical events (plagues, wars, harvests) that depend on the place and era you chose. All events are entries in the `EVENTS` table in `data/events.js` (places, years, yearly days, one-off dates, daily chance, once-only, chains with `after`, effects, per-place data and dates in `byPlace`). Done: the harvest (step 18), raids, and the **historical events of France 1345–48** (ten steps): news banners and feast days, the plague rumours, effects that last a while (`EFFECTS`: war nearby, army nearby, wet year, hard winter), the war news of Gascony, Brittany and Normandy, refugees, the tithe and the king's purveyors, soldiers living off the land, bad weather, the bloody flux, Saint Anthony's fire, and the Black Death in 1348. Later: livestock losses, money and prices, a muster that takes villagers away, more years of history after 1348. Ideas for later:
  - **Sickness: done.** Diseases in `DISEASES` (sickness.js): sick villagers rest, lose health, spread it to those close by; survivors are immune. Disease events use `startOutbreak`. Later: more diseases, tending the sick, beds.
  - **Raid**: raiders steal part of the stockpile (later: defences). Needs the combat system first (see "Next feature" above).
  - **Era-specific events**: the Black Death (1348) is done; more timeline events can be added as `EVENTS` entries with a `date`.

## Decision log

- **One place: France, no sub-regions** (2026-12-06). The game has one place, France. Variety comes from eras and events, not regions. Events are defined once for France, with a fixed national date or a broad date range instead of per-region dates.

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
