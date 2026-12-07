# Historia: progress summary (handoff for a new Claude session)

*Last updated: 6 December 2026, after steps 74–83 (historical events of France, 1345–48), the merge back to one France (no regions, general events) and dev tools rework 2.*

## What this project is

**Historia** is a top-down 2D colony sim in the browser, in the spirit of RimWorld. It's made by a **beginner** with **JavaScript and Phaser 3**.

The long-term idea: the player picks a **place** and an **era** to found a village, and historical events (plagues, wars, harvests) that fit that choice hit the village. The guiding principle is that **the player keeps the village alive**. Villagers look after themselves in small ways (they eat on their own), but only with what the player has had them gather and store.

- **GitHub:** https://github.com/Buggy347/historia (branch `main`; everything up to dev tools rework 2 is pushed)
- **Run it:** double-click `index.html`. It works offline, because Phaser 3.80.1 is in the project at `libs/phaser.min.js` (MIT; its license is in `libs/phaser-LICENSE.md`, with credits in `CREDITS.md`). There are no build tools, no npm and no server.
- **Files:**
  - `index.html`: the page.
  - `js/`: the game code, split into 24 files (about 9,950 lines in total), with lots of beginner-friendly comments. See "How the code is organized" below.
  - `libs/`: `phaser.min.js` (the unmodified official 3.80.1 build) and `phaser-LICENSE.md`.
  - `CREDITS.md`: credits and licenses.
  - `DESIGN.md`: the design document: the idea, a short summary of what's built, the code layout, the plans and the rules.
  - `HISTORY.md`: every step in detail, each with a "To test" line.
  - `CLAUDE.md`: tells Claude to read DESIGN.md every session, and the rules for saving usage (below).

## How the user wants to work (important)

These rules come from DESIGN.md and the user's feedback:

- **Keep it simple. Add one feature at a time.**
- **Explain each step in plain language.** The user is a beginner.
- **Always say how to run and test** the new feature.
- **Stop after each feature** so the user can try it. They reply "it works, commit and push" when happy.
- **When a feature is finished:** add a short "Step N" entry at the end of **HISTORY.md** (with a "To test" line). Update DESIGN.md's summary and plans only if they change. Update this file only when asked.
- **Saving usage:** keep replies short; test only with `node --check` (no headless browser runs or screenshots unless something didn't work or the user asks); small clear requests are built straight away.
- **Commit and push only when asked.** End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Never add or split major content without asking first** (new places, regions, eras, big event chains, new systems). DESIGN.md has a decision log: one place, France, no sub-regions; variety comes from eras and events.
- **Ask first** about real design choices (with a recommended option). Then build exactly what was chosen.
- **Check the existing systems before building a new one.** Reuse `hurt()`, `showEvent()`, `JOBS`, the registry with `listen()`, and so on, and put new code in the file that owns that area.
- **Every new feature must support saving:** new state goes into `makeSaveData()` and is restored in `create(data)`, as plain data only. References are saved as IDs (villager `id`, tile x/y). If the format changes, raise `SAVE_VERSION`.
- Before committing, check that test values weren't left in. For example, the user once left `DAY_LENGTH = 2000` in from testing, and it should be `60000`.

## What's built (steps 1–83)

1. **Map:** grass and trees, plus 3 villagers (Ada red, Bram blue, Cora yellow) shown as circles that wander.
2. **Orders:** select a villager, then right-click a tile to send them there (breadth-first-search pathfinding around obstacles).
3. **Chopping:** right-click a tree (3 s, 5 wood).
4. **Hunger and berry bushes:** food runs from 100 to 0 over 3 minutes, with a food bar.
5. **Bigger map:** 80×60 tiles, with a camera (arrows/WASD to move, wheel to zoom 0.5–2).
6. **Regrowth:** picked bushes grow their berries back after 30–90 s.
7. **Stockpile:** a 3×3 area in the middle. Right-click a bush to harvest it, and the villager carries the berries there.
8. **Eating:** villagers eat from the stockpile on their own when food is below 30 (a meal costs 5 food).
9. **Starving:** at 0 food, villagers move and work at half speed, with a red outline. No death.
10. **Villager panel:** top-right, showing each villager's status and food, with click-to-pan and a Follow button.
11. **Speed:** Pause, 1×, 2× and 3× buttons, and Space to pause.
12. **Order queue:** Shift+right-click adds an order, and Shift+right-clicking it again removes or cancels it. Queued orders show as numbered rings.
13. **Number keys:** 1/2/3 select a villager and pan the camera to them.
14. **Hover info:** a label next to the mouse and an outline on the tile under it.
15. **Start screen:**
    - **Places:** only France for now (step 53; England, Egypt and Japan were removed, they are in git history).
    - **Eras:** only Medieval (1345 AD) for now (step 53).
16. **Calendar:** 1 day = 1 min at 1×, 10 days per season, 4 seasons. BC years count down, and there's no year 0.
17. **Winter:** no berries regrow.
18. **Harvest event:**
    - **When:** on the first day of each summer, the year is rolled as good, normal or bad. The odds and messages depend on the place.
    - **Berries per bush:** 8 in a good year, 5 in a normal year, 2 in a bad year (`badBerries` in `EVENTS.harvest`).
    - **Banner:** it shows the news and pauses the game.
19. **Visible stockpile:** wood is now carried to the stockpile too. Stacks of up to 10 per tile are drawn as shapes (berries and logs) with numbers, and the counters have matching icons.
20. **Dev tools panel (` key):** +1 day, next season, 10× speed, ±10 food or wood, set hunger, force a harvest, and regrow all bushes.
21. **Building walls:**
    - **Placing:** **B** turns on build mode. Left-click or drag places blueprints, and right-click removes them.
    - **Building:** idle villagers fetch 5 wood from the stockpile and build the wall (3 s). Walls block walking.
22. **Health and death:**
    - **Health:** 0–100, shown as a pink bar under the food bar (in the panel and on the map).
    - **Losing and regaining it:** starving lowers it (full to 0 in 2 min at 1×), and once fed it recovers (0 to full in 4 min).
    - **Dying:** at 0 the villager dies. They're removed from the map and panel, carried items are lost, their blueprint is freed, the panel renumbers, and a banner "X has died of starvation." pauses the game.
    - **Last villager:** the final banner "Your village is gone" has no OK button, and the game stays paused.
    - **Dev tools:** a Health row with Full, Half, 10% and 0 (dies).
23. **Save and load:**
    - **Where:** one slot in `localStorage`. Save and Load are in the pause menu (since step 25), and there's "Load saved game" on the start screen.
    - **After loading:** the game pauses with a "Game loaded" banner.
    - **What's saved:** the map (as letters), the regrowth countdowns, stock, the calendar, the harvest, the speed, the living villagers (position, food, health, carried items, order, path, job, queue, build target), the selection and follow (by ID), and the camera.
    - **Not saved:** work bar progress restarts.
24. **Taking walls down:**
    - **Marking:** in build mode, right-clicking a wall marks it (`'wallRemove'`, drawn with a red X) or unmarks it. A right-drag's action is decided by its first tile (`this.dragUnmark`).
    - **The job:** an idle villager takes it down via the normal job system (`JOBS.deconstruct`, 2 s), found by `findDeconstructWork` (after `findBuildWork` in `nextAction`). They get `WALL_REFUND` = 3 wood, delivered by `deliverGoods`.
    - **Walking:** a marked wall still blocks walking.
    - **Saving:** the tile letter is `'r'`, and `SAVE_VERSION` stays 1.
25. **Pause menu** (UI cleanup part 1 of 3):
    - **Opening:** Esc or the "≡ Menu" button at the top. Esc in build mode only leaves build mode.
    - **Buttons:** Resume, Save, Load, Controls (the full controls list, which used to be a hint at the bottom-left) and Quit to start screen (with a confirm).
    - **Pausing:** the menu pauses, and Resume restores the exact speed from before. Space and B are ignored while it's open.
    - **Code:** `js/pause-menu.js` (UIScene methods `makePauseMenu`, `openMenu`, `closeMenu`, `showMenuPage`, `quitToStart`). `ui.menuOpen` is checked by the colony's Esc, B and `togglePause`.
26. **Bottom bar** (UI cleanup part 2 of 3):
    - **The bar:** `js/bottom-bar.js` makes a bar of `BOTTOM_BAR_HEIGHT` with **Villagers** and **Build** buttons. One panel is open at a time (`togglePanel`, `setOpenPanel`), and each panel area is in `uiAreas` while open.
    - **Villagers panel:** a live table (task + queue, food %, health %, carried items, Find, Follow). Rows are rebuilt when the villager ids change (`makeVillagerRows`), and the panel height fits the rows (`setPanelHeight`).
    - **Build panel:** open = build mode. It follows the `buildMode` registry key via `listen()`, so B, Esc and the button agree. The old blue build sign is removed.
    - **Camera:** `ColonyScene.updateCameraBounds()` adds `BOTTOM_BAR_HEIGHT / zoom` below the map (called on create, zoom and load).
    - **Still to do (planned with the user):** a slim villager list on the right (dot, number, name, task, food and health bars). Follow and the details move to the Villagers panel.
27. **Mark trees and bushes (gather mode):**
    - **Gather mode:** the bottom-bar button **Gather** (or G). The open panel = gather mode (registry `gatherMode`, `setGatherMode`), and it's mutually exclusive with build mode. You **drag a box**: `startGatherBox`, `updateGatherBox` and `finishGatherBox` (in `colony-scene.js`, drawn on `gatherBoxGraphics`) cover pointerdown, move and up/upoutside. Left = mark, right = unmark. `markGatherArea` applies the box and redraws once.
    - **The marks:** `this.gatherMarks = { 'x,y': true }` (`markGatherArea`, `markGather`, `unmarkGather`, `clearGatherMark`, `isGatherMarked`, `gatherSummary` in `map.js`). They're drawn as a yellow outline and saved as `gatherMarks: [{x, y}]`. Older saves without them load fine, and `SAVE_VERSION` stays 1.
    - **The work:** `findGatherWork` in `villagers.js` comes after `findDeconstructWork` in `nextAction`. It gives the normal chop or harvest job to the nearest ripe mark nobody has a job on. Picked bushes wait until they regrow.
    - **One use:** `finishJob` clears the mark after a chop or harvest.
28. **Stop button per villager:**
    - **Where:** under Follow in the right panel (`makeRow` in `ui-scene.js`), and a Stop column in the Villagers table.
    - **Stop:** `toggleHold(v)` in `orders.js` sets `v.held`. It drops the order, queue, job and build claim, stops the work bar or rest, and keeps carried items.
    - **While stopped:** `nextAction` (after the queue) eats when hungry, and otherwise calls `holdStill`, a "Stopped" 0.5 s re-check timer in `waitTimer`.
    - **Ending it:** Go (toggle again) or any order (`giveOrder` sets `held = false`).
    - **Saving:** saved as `held` (always true or false). Older saves count as not stopped.
29. **Drag a line of walls (build mode):**
    - **Left-drag:** `startWallLine`, `updateWallLine` and `finishWallLine` / `cancelWallLine` (in `colony-scene.js`) make a straight row or column along the longer axis (`wallLineTiles`).
    - **Preview:** on `wallLineGraphics` (depth 4.5, under the villagers), blue for OK and faint red for blocked, plus the label "N walls · N×5 wood".
    - **Placing:** `placeBlueprints(tiles)` / `canPlaceBlueprint` in `map.js` redraw once.
    - **Unchanged:** right-drag still uses `buildModeClick`. Leaving build mode cancels the drag.
    - **Saving:** a drag isn't saved (it's only blueprints once you let go).
30. **Eyes and facing:**
    - **Facing:** each villager has `facing = { dx, dy }`, one of 4 directions, default down. `faceToward(v, x, y)` sets it from `takeStep` (each step) and `startJob` (toward the target).
    - **Drawing:** `drawEyes(v)` draws two eyes on a per-villager Graphics (`v.eyes`, depth 5.5) every frame from `update()`. `killVillager` destroys it.
    - **Saving:** saved as `facing: {dx, dy}`. Older saves face down.
31. **Newcomers ask to join:**
    - **When:** `nextDay` calls `checkNewcomer()` on day 1 of every season except winter. If there are fewer than `MAX_VILLAGERS` (6) and `storedFood >= NEWCOMER_FOOD_PER_VILLAGER (10) × villagers`, it calls `offerNewcomer()`.
    - **The question:** `offerNewcomer()` picks an unused name from `PLACES[...].names` and an unused color from `NEWCOMER_COLORS`, then asks via `showEvent(title, text, false, choices)` with **Welcome** and **Turn away**.
    - **Welcome:** `addNewcomer(name, color)` picks a reachable map-edge tile, calls `makeVillager({ id: nextVillagerId++, … })`, then `rebuildVillagerPanel()`, then sends them walking to the stockpile ("Arriving").
    - **Banner choices** (reusable for later events): `showBanner(..., choices)` shows up to 2 buttons instead of OK, and `chooseBanner(i)` runs the action. While a question is open, `colony.choicePending` keeps `setSpeed` at 0.
    - **Banner queue:** `ui.bannerQueue` holds banners that arrive while one is showing. `hideBanner` shows the next one and pauses again. The final banner clears the queue.
    - **Dev tools:** a Village row with Newcomer.
    - **Saving:** newcomers save as normal villagers. An open question isn't saved.
32. **Doors:**
    - **The tables:** `BUILD_PLANS` in `settings.js` maps plan tiles to job, cost and result: `blueprint` (wall 5), `doorBlueprint` (door 8), `wallDoorPlan` (wall to door 3). `TAKE_DOWN` maps `wallRemove` / `doorRemove` to job and refund (3 / 4). `JOBS` has `buildDoor`, `convertDoor` and `deconstructDoor`.
    - **Building:** `findBuildWork`, `continueBuild`, `findDeconstructWork` and `finishJob` all go through these tables.
    - **Placing:** `colony.buildChoice` is `'wall'` or `'door'` (registry `buildChoice`, the Build panel buttons). `planAt(x, y)` decides the plan for a tile, and `planCost(x, y)` gives a plan's cost.
    - **Walking:** `isWalkable` includes `doorBlueprint`, `door` and `doorRemove`.
    - **Saving:** the map letters are `d`, `o`, `v` and `x`.
    - **Known trap:** a fully walled-in stockpile means builders can't fetch wood. Mark a wall to take down (needs no wood) to get out.
    - **Testing note:** synthetic clicks need a mouse move between clicking a UI button and clicking the map, like a real mouse.
33. **Stockpile areas:**
    - **The tiles:** the stockpile is now `this.stockpileZone = { 'x,y': true }`, no longer the old `{x, y, size}`. A new game, or a save without it, gets a 3×3 in the middle. `isInStockpile` and `stockpileTiles()` (sorted in reading order) read it, so villager code is unchanged. `setStockpileArea(l, t, r, b, add)` adds open ground or removes tiles, keeps at least 2, and sets the registry `stockpileSize`.
    - **Drawing:** `drawMap` draws tan tiles with borders only on outside edges. `drawStockpile` grows its pool of number labels.
    - **Stockpile mode:** a bottom-bar button "Stockpile", or Z (`zoneMode`, `setZoneMode`). It's mutually exclusive with build and gather. The gather box code is shared, with `kind: 'gather' | 'zone'`.
    - **Pathfinding:** `shortestPath` now uses `findPathToAny`, one BFS to the nearest of many goals, and `findPath` is that with one goal.
    - **Saving:** `stockpile: [{x, y}]`.

34. **Actions menu:** the Gather button became **Actions** (G), with Clear bushes (dig a bush up for good).
35. **Beds:** a third Build choice (10 wood). Walkable; nobody sleeps yet.
36. **Build helpers:** keys 1/2/3 pick the building in build mode; hover a plan to see if there's wood; take-down drags show "+N wood".
37. **Tree seeds and planting:** chopping sometimes drops a seed; Actions > Plant tree marks ground, a villager plants a seed, a sapling grows into a tree (not in winter). `PLANTS` table, so crops can come later.
38. **Item rework:** every item is one entry in `ITEMS` (settings.js). Stock is `this.stock`, a villager's load is `villager.carried`; stacks, hover text, carry dots, dev tools and saving loop over `ITEMS`.
39. **Tile table:** every tile kind is one `TILES` entry (name, save letter, walkable, picture, plan, take-down).
40. **Build menu from the table:** a `TILES` entry with `build` appears in the Build panel and the number keys by itself.
41. **Actions table:** `ACTIONS` in settings.js says what each Actions choice marks, the job, colour, hover text and summary.
42. **Work list:** `WORK` in settings.js lists what idle villagers look for, in order; `nextAction` calls `findWork`, which tries each entry.
43. **Small fixes:**
    - The bottom panels have no control hints any more; the top-left item counters are gone (place, date and harvest sit top-left).
    - The window scales to fill the browser (`Phaser.Scale.FIT`, the game stays 800×576 inside).
    - Esc > Controls is a table made from the `CONTROLS` list in `pause-menu.js`.
    - Items renamed: `food` → `berries` ("Berries"), `seeds` → `treeSeeds` ("Tree seeds"). Old saves are converted on load (`renamedItems` in villagers.js, and in `create()` for the stock). The villager hunger stat is still `villager.food`.
    - Actions: Gather split into **Chop trees** (`chop`) and **Harvest berries** (`harvest`). Old `'gather'` marks load as chop on trees, harvest on bushes.
44. **Fixes:** the game was off-centre (the page and Phaser both centred it; now only Phaser does). The Stockpile panel has **Draw stockpile** / **Remove stockpile** buttons (`colony.zoneChoice`, registry `zoneChoice`): they set what a left-drag does; a right-drag always removes.

**The combat system (steps 45–52),** all in the new `js/combat.js` (loaded after `villagers.js`) unless said otherwise:

45. **Fighters:** `this.fighters`, characters on a side from `SIDES` (only `raiders` now). Made by `makeFighter(s)`, placed as a group at a map edge by `spawnFighters(side, count, goal)` (edge picking shared with newcomers: `edgeStart()` in map.js). IDs come from `nextVillagerId`, so fighters and villagers never share one. `hurt()` works on fighters too (→ `killFighter`, a short note, not a banner). Dev tools: Raiders row (Spawn 3, Hurt all, Remove all).
46. **Fighting rules:** `fightAction(who, enemy, onStepDone)` is the ONE fight action for every side: hit if in weapon range (`tilesApart`, diagonals count), else one step toward the enemy (`stepTo`), else 'stuck'. Raiders loop through `fightStep` with timers in `fighter.fightTimer`. `WEAPONS` (fists, club) and `COMBAT` (step time, think time, ranges) in settings.js. Death text from `SIDES[...].killer`.
47. **Drafting and fleeing:** `toggleDraft` (Draft button in both villager panels, or R), `orderAttack` (right-click a raider; `attackTargetId` saved as an id), `draftedAction` (a branch in `nextAction`: fight the target or anyone within `COMBAT.engageRange`, else stand ready). Drafted villagers don't work or eat on their own. Undrafted villagers without a player order `flee` from enemies within `COMBAT.fleeRange` (first check in `nextAction`); `checkThreats()` in `update()` cuts jobs and rests short so they flee at once. `dropEverything` and `interrupt` in orders.js are shared by Stop, Draft and attack.
48. **Hit chance and damage range:** each weapon has `hitChance` and `damage: [min, max]`. `floatText` shows "miss" or "-7" over the target.
49. **Group selection** (colony-scene.js): left-drag on empty ground (`startSelectBox` / `updateSelectBox` / `finishSelectBox`), Shift adds, Shift+click toggles one. `this.selection` is the list, `this.selected` its first villager. `orderSelection` gives right-click orders to all (moves spread out with `spreadTiles`; attacks go to the drafted ones). R drafts the group. Saved as `selectedIds` (older saves: `selectedId`).
50. **Walls and doors in fights:** `TILES` entries have `health`, `breaksTo` and `villageOnly` (doors are closed to raiders). `findPathToAny` takes an optional walking rule; raiders use `canWalk(who, x, y)`. With no way in, `breakThrough(fighter, goals)` follows a path as if walls were open and hits the first wall or door (`attackTile`, `damageTile`). Damage is in `this.tileDamage` (`'x,y'` → `{ family, damage }`, so it resets if the tile changes), drawn as red bars (`drawTileDamage`), shown on hover, saved as `tileDamage`. `WALL_HEALTH` 120, `DOOR_HEALTH` 80.
51. **The raid event** (calendar.js: `checkRaid`, `raidSize`, `startRaid`): a daily chance (now `EVENTS.raid.chancePerDay` × its `byPlace` `chance`, see step 54), never in the first year, winter or during a raid. Size from `RAID.baseSize` + stockpile wealth, × the place's `size` (`EVENTS.raid.byPlace`) × era `raidSize`. Raiders with `goal: 'raid'` go for the stockpile (`raidStep`), fight only villagers within `RAID.engageRange`, `steal` up to `RAID.carry`, then run off the nearest edge (`leaveStep`, `fleeing`); hurt below `RAID.fleeHealth` they run too. A killed raider's `loot` goes back to the stock. `this.raid = { killed, escaped, stolen }` feeds the "The raid is over" banner (`checkRaidOver`). Dev tools: Village > Raid.

52. **Wounds and healing** (villagers.js: `wound`, `updateWound`, `findTendWork`; `WOUND` table in settings.js): in `attack()`, a landed hit of at least `WOUND.minDamage` on a villager may set `bleeding` (50%). Bleeding drains health (`bleedLossTime`), stops healing, and clots by itself after `clotTime`; shown as a dark red outline and in hover text. `tend` is an ordinary job (`JOBS.tend`, with `patient: true`; job has a `patientId`) found by `findTendWork`, first entry in `WORK`: another idle villager walks next to the patient and, after `tendTime`, stops the bleeding, heals `tendHeal` and sets `bandaged` (heals at `bandagedRecoverTime` until full). `updateWound` replaced the old heal-when-not-starving code in `update()`. Saved per villager (`bleeding`, `bleedTime`, `bandaged`, job `patientId`); older saves still load, so `SAVE_VERSION` is unchanged. Nobody tends themselves.

**One place and one events table (steps 53–54):**

53. **Only France, 1345:** `PLACES` has only `france`, `ERAS` only `medieval` (1345). `DEFAULT_PLACE` / `DEFAULT_ERA` (first key of each table) replace all hard-coded England/Medieval fallbacks (start screen, colony, UI, calendar, save). A save from a removed place or era loads as the default (`create()` in colony-scene.js checks the key). The start screen keeps its button rows, one button each, so adding a place or era back is one table entry.
54. **The `EVENTS` table** (settings.js) and `checkEvents()` (calendar.js, called from `nextDay()`, replacing the hard-coded harvest, newcomer and raid checks). Each entry: `run` (the colony method, gets the key) and optional conditions, all must fit: `places`, `fromYear`/`toYear`, `seasons` + `day` (yearly), `date` (one-off), `notFirstYear`, `chancePerDay` (× `byPlace` `chance`), `once` (keys kept in `this.eventsDone`, saved; older saves: empty). `eventCanHappen(key)` checks them (chance rolled last); `eventPlace(key)` returns the event's `byPlace` entry for this place. Harvest odds/texts and raid chance/size/who moved from `PLACES` into `EVENTS.harvest` / `EVENTS.raid`; `RAID.chancePerDay` moved to `EVENTS.raid.chancePerDay`. Current events: `harvest` (`rollHarvest`, Summer day 1), `newcomer` (`checkNewcomer`, day 1 of spring/summer/autumn), `raid` (`checkRaid`, not winter, not first year). A new place needs its own `byPlace` entry in `harvest` (or the harvest would crash there).

**Villager info, sickness and the Black Death (steps 55–57):**

55. **Villager info window** (new `js/villager-info.js`, UIScene methods, loaded after `dev-tools.js`): select a villager and press **I** (I again, Esc or the X closes it; Esc closes it before anything else). It sits on the right below the villager list (`this.panel`), follows `colony.selected`, and closes when the villager dies. Its sections come from `VILLAGER_INFO` in settings.js: `{ title, lines }`, where `lines` names a UI method returning text lines (`infoStatus`, `infoNeeds`, `infoHealth`, `infoCarrying`). Later systems (age, knowledge, family) add a section there. `updateInfoWindow()` runs from `UIScene.update()`. I is in the Controls list.
56. **Sickness** (new `js/sickness.js`, ColonyScene methods, loaded after `combat.js`; `DISEASES` and `SICKNESS_CHECK_TIME` in settings.js). `makeSick(villager, key)` rolls `timeLeft` (from `days`) and `damagePerDay`, drops self-found work (`dropEverything`, not player orders) and `interrupt`s. `updateSickness` (per villager per frame) takes health through `hurt(..., disease.cause)` and, when over, cures and adds to `villager.immune` (`immuneAfter`). `spreadSickness(delta)` every `SICKNESS_CHECK_TIME`: each sick villager → each healthy one within `spreadRange` (Manhattan) with `spreadChance`. In `nextAction` a sick branch (`sickAction`: deliver, eat, rest as "Sick (resting)") comes before building, planting and work; `updateWound` doesn't heal the sick. Outline `disease.color` (after starving, drafted, bleeding), hover "(sick: …)", list status "(sick)", info window days left and "Immune to". Plague: 3–6 days, 10–30 health a day (about half die), range 2, chance 0.12. Saved: `sickness`, `immune` per villager, `sicknessTimer`. Dev tools: Sickness row (Plague on the selection or a random villager, Cure all).
57. **The Black Death** (`EVENTS.blackDeath`): France, `date` Summer day 1 of 1348, `once`. Runs `startOutbreak(key)` (sickness.js), a reusable disease event: the entry gives `disease`, `firstSick`, `title`, `text`; random villagers who can still catch it fall sick, then `showEvent`. Dev tools: Events > blackDeath (Run now, or Go to its date).

**Dev tools (step 58):**

58. **Bigger dev panel with tabs** (all dev-only code is in `js/dev-tools.js`; `cureAll` and `removeAllFighters` moved there as `devCureAll` / `devRemoveAllFighters`). The panel (` key) is 380 px wide, from y 88 down to the bottom bar, with tabs **Time / Events / Village / World**. `devTabs()` returns each tab as plain-data rows (`{ label, buttons }`, `{ label, text }`, `{ heading }`, `{ note }`; a label or text may be a function, kept live in `this.devLive` and refreshed every 250 ms while open by `refreshDevPanel`). `drawDevRows` wraps buttons that don't fit; `showDevTab` hides other tabs and disables their buttons. Time: `devGoToDate(year, season, day)` sets the calendar directly (quiet: no events on skipped days) then runs `checkEvents()` for the landing day; +1 day (not quiet), Next season, +1/+10 years (`devAddYears`, skips year 0), speed, and a "Go to a date" picker (`this.devTarget`, set to today when the panel opens). Events: one row per `EVENTS` key (Run now = `devRunEvent`, ignores conditions; "Go to <date>" for dated events; ✓ when in `eventsDone`), Reset once-only events (`devResetEvents`), harvest. Village: hunger, health, plague, cure, newcomer, stock −10/+10/+100 per item, Empty. World: bushes, saplings, raid, raiders. Status line: date, speed, villagers, selected, fighters. No save changes.

**The research tree (steps 59–61),** like a Hearts of Iron 4 focus tree. Decided with the user: knowledge belongs to the **whole village** for now (heads and books later, everything asks `knows()`), and a village starts knowing what was common before its founding year, so the things already in the game are "already researched" in 1345.

59. **The tech tree** (new `js/research.js`, ColonyScene methods, loaded after `sickness.js`; new `js/research-window.js`, UIScene methods, loaded after `villager-info.js`). `TECHS` in settings.js: `name`, `text`, `cost` (points), `col`/`row` (place in the tree), `needs`, `fromYear` (can't research before), `places` (other places' techs are hidden), `knownFrom` (founded in/after that year = known at start), `later` ("Coming later: ..." for techs with no effect yet). Now 9 techs: Carpentry, Smithing, Writing, Woodland care (known in 1345); Masonry, Plate armour (from 1330) available; Printing press (1450), Quarantine (1377), Hand cannon (1380, needs Plate armour) locked. State: `this.known` (keys), `this.researchCurrent` (one project, like a focus), `this.researchProgress` (`{ key: points }`, kept when switching). Methods: `makeResearch(save)`, `startingKnowledge()`, `knows`, `techShown`, `techLock` (reason text or null), `techState` ('known' / 'current' / 'available' / 'locked'), `researchDone`, `setResearch` (returns a note or null), `addResearch(points)`, `completeResearch(key, quiet)` (banner via `showEvent`), `researchChanged()` (registry `research` = the top-left text "Research: Masonry 40%", `known` = joined keys). The window is a bottom-bar panel (`research` in `this.panels`, button **Research**, key **T**; Esc now closes an open panel before the pause menu): boxes at `TREE` positions, elbow lines from each `needs`, colours from `TECH_COLORS`, a progress bar, a hover strip at the bottom; it refreshes on the `research`, `known` and `date` registry keys and when opened. The tree is a fixed size (3 rows fit): no scrolling yet. Saved: `known`, `researchCurrent`, `researchProgress` (older saves get `startingKnowledge()`; `SAVE_VERSION` unchanged). Dev tools: a **Research** tab (+10, Finish project, Learn all, Forget all, Starting; `devAddResearch`, `devSetKnown`).
60. **The research table:** `TILES` `researchTable` (letter `q`, not walkable), `researchTablePlan` (`u`, 15 wood, `RESEARCH_TABLE_COST`), `researchTableRemove` (`n`, refund 7). `JOBS` `buildResearchTable`, `deconstructResearchTable`, and `research` (`research: true`, `RESEARCH.sessionTime` 5 s). `WORK` ends with Research: `findResearchWork` (only with a project) sends an idle villager to the closest free table (`researchTables()` scans the map for `JOBS.research.tile`); `finishJob` has a `research` branch (before the tile branch, no redraw) that calls `addResearch(RESEARCH.pointsPerSession)`. Short sessions mean they decide again after each one (eat, other work first). One villager per table. New shared helper `takeClosestJob(villager, targets)` in villagers.js, also used by `findDeconstructWork` and `findGatherWork`. The tree's header shows the table count (orange if none).
61. **Unlocks:** the lock is written on the thing: `tech` on a `build` in `TILES` (door, bed: `carpentry`) and on an `ACTIONS` entry (plant: `forestry`). `isUnlocked(tech)`, `techUnlocks(key)` (names, for the hover strip "Unlocks: Door, Bed." and the banner "You can now use: ..."), `lockedNote(tech)`. `setBuildChoice` / `setActionChoice` refuse a locked choice with a note (so do number keys); `researchChanged` moves a now-locked choice back to the first free one. `highlightChoice(buttons, picked, isLocked)` greys locked buttons; the Build and Actions panels also listen to `known`. Plans and marks already placed still get done.

**Houses, rooms and families (steps 62–69;** in HISTORY.md as "Houses step 1" to "6c"). Decided with the user: houses are **rooms made from walls** (RimWorld style), ages are **real** (calendar years), houses first, then families. All optional save fields with fallbacks; `SAVE_VERSION` still 1.

62. **Rooms** (new `js/rooms.js`): `findRooms()` flood-fills the map inside `drawMap()` (runs on every map change): tiles with `encloses` in `TILES` (walls, doors and their plans/marks) close areas; a group touching the edge or bigger than `ROOM.maxSize` (60) is outdoors. `this.roomAt` (index per tile, -1 outdoors), `this.rooms = [{ size, beds, warmth }]`. `roomOf(x, y)`, `roomText` (hover, also on stockpile tiles). Room floors get a wooden tint.
63. **Homes:** `villager.bed = {x, y}` (saved). `updateHomes()` frees vanished beds and gives bedless villagers a free bed (partner's room first, then rooms, then closest; little children skip); `refreshHomes()` also redraws. `assignBed` (right-click a bed with one villager selected, in `orderSelection`). `homeOf`, `roomOwners`, `bedOwner`, `bedText`, owner dots (`drawBedOwners`). Info section Home.
64. **Night and sleep** (new `js/sleep.js`, `NIGHT`, `SLEEP`): night = last 30% of the day, UI `nightShade`. `villager.rest` (saved). `wantsSleep` / `goSleep` (to `sleepBedOf(v)`, else the ground) / `startSleeping` (500 ms `waitTimer` re-check, so orders and threats wake them; `wasAsleep` hysteresis set at the top of `nextAction`). Exhausted = slower walking and work. Closed eyes. Dev: Time > Dusk / Morning; Village > Rest.
65. **Winter cold** (new `js/warmth.js`, `COLD`, `PLACES.temperature` per season, `insulation` in `TILES`): `outdoorTemperature`, `temperatureAt` (rooms add their walls' average insulation), `villager.warmth` (saved), `wantsWarmth` / `goWarmUp` (closest warm room tile, home first) / `startWarming`; at 0 `hurt(..., 'the cold')`. Light-blue outline; "Outdoors: X °C" top-left. Dev: Village > Warmth.
66. **Mood** (new `js/mood.js`, `MOOD`, `MOOD_CAUSES`): mood 0–100 drifts toward 50 + causes. A cause is a `check` method (own room, shared, spacious, cramped, no bed, hungry, tired, cold, sick, hurt, with/apart from partner...) or a memory with `lasts` (`addMemory(v, key, about)`: slept in bed/on ground, mourning, new couple, lost partner, new child). Happy (70+) works 15% faster, unhappy (<30) 25% slower (`moodWorkFactor` in `startJob`). Saved `mood`, `memories`. Info section Mood.
67. **Ages and old age** (new `js/family.js`, `AGE`, `DAYS_PER_YEAR`): `villager.sex` ('f'/'m') and `born` ({year, season, day}), both saved. `dateNumber` / `dateFromNumber` (no year 0), `ageOf`, `birthDateForAge`. `PLACES.names` is now `{ female, male }`; `freeName(sex)`. Daily `checkAges()` (from `nextDay`): growing up, old-age death from 60 via `hurt(..., 'old age')`. The calendar is now made before the villagers in `create()`. A **10×** speed button. Info section About. Dev: Time > Older +10/+40 years. The dev panel is now 576 px wide with two columns per tab (`{ column: true }` rows; rows that overflow move right).
68. **Couples** (`FAMILY`): `partnerId` (saved), `partnerOf`, `canPair` (woman + man, 16+, ≤15 years apart, not unhappy), daily `checkCouples` (5%), `makeCouple` (banner, memory), `moveInTogether` (`freeBedsIn(room)`). A couple's room counts as their own room. A partner's death gives `lostPartner` instead of mourning. Dev: Village > Couple (Pair the 2 selected, Split up).
69. **Children:** daily `checkBirths`: `canExpect` (16–45, lives with partner, `villageHasRoom` with `MAX_VILLAGERS` now 12 and pregnancies counted, newcomer food rule), 4%/day → `pregnant = { fatherId, daysLeft: 30 }` (a note); `giveBirth` makes a villager with `makeVillager` (born today, `parentIds`/`parentNames` saved, `childColor` mix), banner, `newChild` memory. `isChild` (<14): no `findWork`, no drafting, only walk orders; `bodyScale` shrinks the circle and eyes; under `FAMILY.cradleAge` (6) they sleep in a parent's bed (`sleepBedOf`) and miss no bed. Growing up gives a banner (`wasChild`, not saved). The info window moves left of the villager list when it wouldn't fit below. Dev: Village > Child (Expecting, Give birth now).

**Farming (steps 70–73).** Plan in DESIGN.md ("Now: farming"). The user picked: field zones (not marking tiles), no watering (the harvest event is the weather), grain eaten as is (mill/oven later), seed kept back from the stockpile.

70. **Fields and barley** (new `js/farming.js`, `CROPS`): `this.fields = { 'x,y': { crop, sown, growth, soil, last, next } }` (saved as a list). Farm mode (F, bottom-bar **Farm** panel, `farmMode`/`farmChoice`/`fieldSize` in the registry): the drag box with kind `'field'` → `setFieldArea` (grass/field tiles only, not stockpile; removing turns `field` back to `grass`). `otherModesOff(keep)` in colony-scene keeps build/gather/zone/farm exclusive. New tile `field` (letter `f`; walkable). Jobs `plow`, `sow`, `reap` use new generic `JOBS` hooks: `check` (a method `isJobTile` asks) and `done` (a method `finishJob` calls). New `WORK` entry Farm (`findFarmWork`: reap, then sow, then plow), before Gather. Sowing reuses the tree-planting fetch flow: `plantWorkAt(x, y)` → `{ job, item }`, `supplyAt`, `takeClosestPlanting(villager, keys)` (shared with `findPlantWork`), `continuePlant`. `growCrops()` daily from `nextDay` (stage changes redraw); `drawFields(g)` in `drawMap`; `fieldText` in hover. `planAt` and `setStockpileArea` skip field tiles. Food is any `ITEMS` entry with `food: true` (`FOOD_ITEMS`; `foodInStock`, `eatMeal`). `cropYield(crop, soil)` uses the harvest's `goodCrop` / `badCrop` (in `EVENTS.harvest.byPlace`); the summer banner lists yields. `STARTING_STOCK` for new games. Dev: World > Ripen crops.
71. **Nine crops and seasons:** barley, oats (spring), wheat, rye (autumn, `winterHardy`), peas, beans (spring), cabbage (spring/summer), onions (spring), turnips (spring/summer, hardy); each is its own item. Art helpers `gridShapes`, `grainArt`, `headArt`, `rootArt`, `podArt`; icons `sheafIcon`, `pileIcon`, `cropDot`. In winter nothing grows; non-hardy crops die (`emptyField`). `next`: drawing another crop over a sown field applies after reaping. `seedNeeds()` (one per unsown tile); `eatMeal` keeps that seed back, `spareFood()` is used for newcomers and pregnancies. Farm panel: crop buttons with seed in stock, a wrapped info line (`cropInfo`). Starting stockpile now 4 × 4 (`STOCKPILE_SIZE`).
72. **Storing food:** `spoils` per item (berries 0.1/day, cabbage 0.04, turnips 0.015, onions 0.01; grain, peas, beans keep). `SPOIL.season` [1, 1.5, 1, 0.25] and `SPOIL.underRoof` 0.5 for the share of stockpile tiles in a room (`stockUnderRoof`). `spoilFood()` (map.js) daily from `nextDay`, random rounding, a note listing losses. `eatMeal` order: not the seed, then fastest-spoiling, then most spare. `badYear` per crop (oats, rye 0.8; turnips 0.75). Stockpile hover lists only what's there. Dev: Village > Spoil a day.
73. **Crop rotation:** `ROTATION` (start 100, `sameCrop` −10, `restPerDay` 0.5, `fallowPerDay` 2, `poorYield` 0.3) and `soil` per crop in `CROPS` (grains/vegetables negative, peas/beans +20). `finishReap` changes `field.soil` and sets `field.last`; `growCrops` rests unsown fields (not in winter; redraw per 10 points). `FALLOW` is a field "crop" (Farm panel button): never sown, rests 4× faster; `cropName`, `isSowingTime` and `seedNeeds` handle it. Poor soil is drawn paler; hover shows soil and last crop. Dev: World > Field soil (Worn out, Rich).

**Historical events of France, 1345–48 (steps 74–83).** Researched plan first (the user asked: documented history kept apart from gameplay readings; no bad harvest scheduled for 1345, as there's no French record; the Black Death never before 1348). In HISTORY.md as "Historical events step 1–10". Everything is entries in `EVENTS`, with a few generic run methods:

74. **News + feasts:** `showNews(key)` (calendar.js): banner from `title`/`text` (merged with `byPlace`), optional `memory`/`about` for everyone. Feasts Easter (Spring 4), Saint John's Eve (Summer 3), Martinmas (Autumn 8), Christmas (Winter 3), memory `feast` (+8, 2 days).
75. **Chains:** `after: key` condition (needs a `once` event; reads `eventsDone`). `plagueRumours` (Summer 8, 1347), `plagueMarseille` (Autumn 9, 1347). Dev Run now marks once-events done.
76. **Regions:** `PLACES` = ileDeFrance (first: default, and old `'france'` saves fall back to it), normandy, brittany, perigord, languedoc, sharing `FRANCE_LAND`; list `FRANCE`; helper `forPlaces(places, data)` for `byPlace`. `eventDate(key)`: a `byPlace.date` overrides `date` (Black Death per region: Languedoc Winter 5, 1347 … Brittany Autumn 5, 1348). `startOutbreak` merges `byPlace` too.
77. **Effects:** `EFFECTS` table; `this.effects = [{ key, until }]` (day number, saved; unknown keys dropped on load). `addEffect` (extends, never shortens), `effectChance(eventKey)` (product of `chance` maps; >1 also lifts `notFirstYear`), `endEffects` daily (+ in `devGoToDate`), `showEffects` → registry `effects`, shown orange top-left (y 138). News `effect`/`effectDays`. War news: newsBergerac, newsAuberoche (Périgord: warNearby), warCadoret/warSaintPol/warLaRocheDerrien (Brittany), englishLanding (Normandy: armyNearby), englishNearParis (Île-de-France), newsCrecy. Raid `who` per region. Dev panel: Events tab = repeating events of this place + End all effects; new **Timeline** tab = dated events of this place, sorted.
78. **Refugees:** `offerNewcomer(story)` takes `{ title, text, food }` with `{name} {age} {She} {she} {him} {his}`; `offerRefugee(key)` skips the food check. Condition `effects: [...]` (only while one is on). 4%/day, arrive with food 20.
79. **Dues:** `demandDues(key)` / `duesAmounts(take)` (groups `crops`, `food`, or an item; shares). Pay / refuse buttons from the entry; refuse can give `refuseMemory`, `refuseEffect`. `tithe` (Autumn 2, 10% of crops; memory `heldBackTithe`), `requisitionAiguillon` (Spring 6, 1346) and random `requisition` (1345–47) → effect `defiedTheKing`. The banner now grows to fit its text (`fitBanner` in ui-scene.js).
80. **Soldiers:** dues event `soldiers` (needs war effects, 25% of food); `refuseRaid: { who, size }` → `startRaid(options)` (`raidSize(times)`). A banner started from a choice action queues and shows after.
81. **Weather:** `wetSpring` (effect `wetYear`: `harvest: { good: 0.5, bad: 2 }`, used and ended by `rollHarvest`), `hardWinterComing` (Autumn 9, 20%; effect `hardWinter`: `cold: 8`, used by `outdoorTemperature`). Condition `notDuring: [...]`.
82. **Flux:** `DISEASES.flux` (no immunity, range 1) and event `flux` (Summer/Autumn 0.6%/day; `flux` chance ×2/×3 in the war effects).
83. **Saint Anthony's fire:** `DISEASES.ergotism` (doesn't spread); conditions `harvest: 'bad'` and `inStock: 'rye'`; `startOutbreak` can offer `throwAway` (Burn the rye / Keep the rye).

**One France, general events (after step 83; the user's decision, in DESIGN.md's decision log).** The regions of step 76 are gone. Steps 54 and 76–80 describe `places`, `byPlace`, `forPlaces`, `FRANCE` and `eventPlace`, which no longer exist:
- `PLACES` has one entry, `france` (the old `FRANCE_LAND` folded in). Saves from any region load as France via the `DEFAULT_PLACE` fallback in colony-scene.js. `SAVE_VERSION` is unchanged.
- Events have no `places`/`byPlace`. Code reads `EVENTS[key]` directly (`EVENTS.harvest`, `EVENTS.raid.size/who`). `eventDate(key)` is just `EVENTS[key].date`. Raid `chancePerDay` 0.044 (the old 0.04 × 1.1). The tech `places` filter and `techShown` are removed.
- 24 events. Merged: `requisition` (random, Spring–Autumn 1345–47; `requisitionAiguillon` gone); random `warNearby` event (1345–47, 1.5%/day, not during war effects, effect 40 days) and `armyNearby` event (Summer 1346, 5%/day, once, effect 15 days), which replace the regional war effects; national news on fixed dates: `warInBrittany` (Summer 2, 1345), `warInGascony` (Autumn 6, 1345), `englishInvasion` (Summer 6, 1346), `newsCrecy`. `blackDeath` on one fixed date, Summer 5, 1348. The refugee and soldier texts each have a line about the different wars.
- The user's choices: a fixed date for the Black Death (not a random window); random war effects about 1–2 times per game are fine; dated national headlines are kept.

**Dev tools rework 2 (after the one-France merge; replaces the tab list of step 58).**
- `calendar.js`: `eventCanHappen(key)` = `eventBlocker(key)` (a short reason like "not in Winter", "needs warNearby/armyNearby", "needs rye", or null; no roll) + a roll of `eventChanceToday(key)` (`chancePerDay × effectChance`). Game behaviour unchanged. `eventDate()` is removed: use `EVENTS[key].date`.
- `dev-tools.js` holds all dev methods (`devExpecting`, `devGiveBirth`, `devMakeCouple`, `devSplitCouples`, `devAge` moved from `family.js`). `devPlague` → `devMakeSick(disease)`; `devRaid` removed (Events > raid > Run). New: `devStartEffect` (days from the event's `effectDays`/`refuseEffectDays`, else `DEV_EFFECT_DAYS` 10), `devEndEffect`, `devFillStock`.
- Panel: 8 tabs: Time, Events (every year / now and then), Timeline (dated, in order), Effects (Start/End each, days left; harvest), Village (needs, health, one button per `DISEASES`, people, couple, child, older), Stock (per item with its amount), World (nature, soil, raiders), Research. Event rows show the live blocker (grey) or "today, N%" (green). `drawDevRows(rows)` returns pages: rows flow into two columns, then a new page (◀ ▶ bottom right, `showDevPage`). Row options: `labelWidth`, live `status` and `statusColor` (in `this.devLive` with `color`). Rows are 28 px; the tab bar wraps if full (`this.devTop`).

Known limits (also in DESIGN.md): no money/prices, no livestock, no villager "away" state (a muster), soldiers are the `raiders` side with another name.

## Ideas for next (the user hasn't picked yet)

- **Combat step 6 (later):** war, battle and invasion with the same parts (groups/factions, morale; wounds and healing are done, step 52). See DESIGN.md.
- Combat leftovers worth knowing: raiders re-plan their path every step (fine for small groups, maybe too slow for big battles); raiders don't prefer the weaker door when breaking in; villagers only have fists.
- More kinds of berries (the item rename prepared for this), and per-villager work priorities on top of `WORK`.
- Goals or milestones are **on hold**: the user wants more basic features first.
- (The slim villager list is done: it has a hand/draft button and bar icons; Follow is in the Villagers table. Stop was removed.)
- **Families, later:** family names carried on, inheritance, children learning (knowledge in heads), a faster "years pass" mode, very unhappy villagers leaving, a hearth that burns wood, stone walls (Masonry) that keep more warmth, furniture for mood.
- **Farming step 5 (later):** a mill and an oven (bread), manure from animals, droughts as events; maybe a "Three-field system" tech for eras before ~800 AD. The daily "Spoiled..." note may need to be quieter.
- Later: a real save file for the .exe, and more save slots.
- **Research, later** (also in DESIGN.md): knowledge in villagers' heads and in books (change `knows()`), scrolling the tree, cheaper techs past their `knownFrom`, a research queue, villager skill, real effects for the "coming later" techs (masonry → stone walls, plate armour, quarantine → slower plague, printing → books).
- **Next likely:** more history after 1348 (the timeline, with `date`, `after`, `fromYear`/`toYear` and `EFFECTS`; one France, no regions), livestock (for "cattle driven off"), a muster that takes a villager away, tending the sick, sick villagers resting in beds.

## How the code is organized (`js/` folder)

- **No build tools:** `index.html` loads 24 plain `<script>` files **in order**, and they share global names. ES modules aren't used, because browsers block them on `file://` (double-click).

  | File | Owns |
  |---|---|
  | `settings.js` | constants, `PLACES` (one entry, `france`), `ERAS` (+ `DEFAULT_PLACE`, `DEFAULT_ERA`), `EFFECTS`, `EVENTS`, `DISEASES`, `VILLAGER_INFO`, `TECHS`, `RESEARCH`, `JOBS`, `VILLAGERS`, `DIRECTIONS`, `SEASONS`, helpers |
  | `start-scene.js` | `StartScene` |
  | `colony-scene.js` | `class ColonyScene`: `create`, `update`, `listen`, camera, speed, `select`, build-mode input |
  | `map.js` | tiles, `drawMap`, `describeSpot`, blueprints, stockpile stacks, regrowth, `findPath`/`shortestPath` |
  | `rooms.js` | rooms (`findRooms`, `roomOf`) and homes (`villager.bed`, `homeOf`, `assignBed`, `updateHomes`) |
  | `villagers.js` | `makeVillager(s)`, `nextAction`, walking, delivering, eating, jobs, building, `hurt`/`heal`/`killVillager` |
  | `combat.js` | fighters, `fightStep`/`fightAction`/`attack`, walls and doors in fights, raiders' raid behaviour, drafting, fleeing |
  | `sickness.js` | `DISEASES` in action: `makeSick`, `updateSickness`, `spreadSickness`, `sickAction`, `startOutbreak` |
  | `sleep.js` | day and night, rest, `wantsSleep`, `goSleep`, `startSleeping` |
  | `warmth.js` | temperatures, warmth, `goWarmUp` |
  | `mood.js` | mood, `MOOD_CAUSES` checks, `addMemory`, `moodWorkFactor` |
  | `family.js` | dates as day numbers, `ageOf`, old age, couples, pregnancy and birth, children |
  | `farming.js` | `CROPS` in action: field zones (`setFieldArea`), `findFarmWork`, job checks/finishers (`canPlow`/`finishPlow`...), `growCrops`, `cropYield`, `seedNeeds`, `drawFields`, `fieldText`, `cropInfo` |
  | `research.js` | `TECHS` in action: `knows`, `techLock`, `techState`, `setResearch`, `addResearch`, `completeResearch`, `findResearchWork`, `isUnlocked`, `techUnlocks` |
  | `orders.js` | `startOrder` … `giveOrder`, the queue, `toggleHold`, `dropEverything`, `interrupt` |
  | `calendar.js` | `nextDay`, `checkEvents` / `eventCanHappen` / `eventBlocker` / `eventChanceToday`, news (`showNews`), dues (`demandDues`), effects (`addEffect`, `effectChance`, `endEffects`, `showEffects`), harvest, raids (`checkRaid`, `startRaid`), `showEvent`, `isWinter`, `dateText` |
  | `save.js` | storage functions, `SAVE_VERSION`, tile letters, `makeSaveData`, `saveGame`, `loadGame` |
  | `ui-scene.js` | `class UIScene` |
  | `pause-menu.js` | the pause menu (UIScene methods) |
  | `bottom-bar.js` | the bottom bar, the Villagers table, and the Build, Gather, Stockpile and Farm panels (UIScene methods) |
  | `dev-tools.js` | all dev-only code: the colony's `dev…` methods (date jumps, events, effects, villagers, families, stock, nature, research, fighters) and the UI's tabbed, paged dev panel (`makeDevPanel`, `devTabs`, `drawDevRows`, `showDevPage`) |
  | `villager-info.js` | the villager info window (I), UIScene methods; sections from `VILLAGER_INFO` |
  | `research-window.js` | the research tree panel (T), UIScene methods: `makeResearchPanel`, `refreshResearchPanel`, `clickTech`, `showTechDetails` |
  | `main.js` | `new Phaser.Game(...)`. It must be last |

- **ColonyScene spans several files:** `map.js`, `rooms.js`, `villagers.js`, `combat.js`, `sickness.js`, `sleep.js`, `warmth.js`, `mood.js`, `family.js`, `research.js`, `farming.js`, `orders.js`, `calendar.js`, `save.js` and `dev-tools.js` add methods with `Object.assign(ColonyScene.prototype, { … })` (and `dev-tools.js` adds `makeDevPanel` to `UIScene.prototype`; `pause-menu.js`, `bottom-bar.js`, `villager-info.js` and `research-window.js` add UIScene methods). Each file must be loaded after the class it extends.
- **The data tables (settings.js), the base of everything:** `ITEMS` (+ `ITEM_ORDER`, `FOOD_ITEMS`, `SPOIL`), `CROPS` (+ `DEFAULT_CROP`, `FALLOW`, `ROTATION`, `STARTING_STOCK`), `TILES` (giving `BUILD_PLANS`, `TAKE_DOWN`, `BUILDABLE`), `ACTIONS` (+ `DEFAULT_ACTION`), `WORK`, `JOBS`, `PLANTS`, `PLACES`, `ERAS`, `EVENTS`, `DISEASES`, `VILLAGER_INFO`, `WOUND`, `TECHS` (+ `RESEARCH`), `ROOM`, `NIGHT`, `SLEEP`, `COLD`, `MOOD`, `MOOD_CAUSES`, `AGE`, `FAMILY`, and for combat `SIDES`, `WEAPONS`, `COMBAT`, `RAID`. Adding one more of a kind = one more entry. Notes below this line about older names (`storedFood`, `carrying`, `'blueprint'`...) describe how it was before the reworks; the tables are the current truth.
- **Settings (`settings.js`):**
  - Tile size, map size, timings.
  - `PLACES` (land, colors, tree and bush chances, newcomer names) and `ERAS` (`startYear`, negative for BC). One place only: France.
  - `JOBS` (chop, harvest, build: the target tile, duration, and panel texts).
  - Helpers: `foodColor()`, `drawItemIcon()`, `formatYear()`, `nextYear()`.
- **Three scenes:**
  - `StartScene` ('Start'): place and era buttons. Start writes `place` and `era` to the registry and starts 'Colony'.
  - `ColonyScene` ('Colony'): the world. It launches 'UI'.
  - `UIScene` ('UI'): the HUD, with a fixed camera. It holds place/era, date and harvest (top-left), the villager panel, speed buttons, hover info, event banner, pause menu, bottom bar and dev panel.
- **The registry** is shared data between scenes. Keys include `stock_<item>` (see `stockKey`), `speed`, `date`, `harvest`, `buildMode`, `gatherMode`, `zoneMode`, `buildChoice`, `actionChoice`, `zoneChoice`, `gatherSummary`, `stockpileSize`, `farmMode`, `farmChoice`, `fieldSize`, `place`, `era`, `research`, `known`, `effects`. Scenes use `listen(key, fn)`. The colony listens to the stock keys to redraw the stockpile stacks.
- **The map:**
  - `map[y][x]` holds one of `'grass'` (open walkable ground, even when drawn as sand), `'tree'`, `'bush'`, `'emptyBush'`, `'blueprint'` (walkable) or `'wall'`.
  - It's drawn with an off-screen Graphics object copied into a RenderTexture (`drawMap()`), and redrawn only when tiles change.
- **Villager AI:**
  - Each villager is a plain object. Its fields include `tileX/Y`, `path`, `job`, `food`, `health`, `dead`, `carrying` (berries), `carryingWood`, `buildTarget`, `hasOrder`, `orderTarget`, `queue`, `task` (panel text), plus the circle, marker, work bar and carry markers.
  - **`nextAction(v)`** runs after every step. The first matching rule wins:
    0. An enemy close and not drafted (no player order): flee (`shouldFlee`, `flee`).
    1. Path left: take a step.
    2. Job: start it.
    3. Queued order.
    3a. Drafted: `draftedAction` (fight or stand ready).
    3b. Stopped (`held`): eat if hungry, otherwise stand still (`holdStill`).
    4. Continue a build (`continueBuild`), then a planting (`continuePlant`).
    5. Deliver carried goods (`deliverGoods`).
    6. Eat if hungry and there's food (`goEat`).
    7. Find work (`findWork`, trying each entry of `WORK` in order).
    8. Wander (`waitThenStep`).
  - **Player orders:** `startOrder`, `orderMove` and `orderJob` all go through `giveOrder`, which also releases a build claim.
  - **Jobs:** `startJob` and `finishJob` are generic, driven by `JOBS`, with a tween work bar.
  - **Health:**
    - **`hurt(v, amount, cause)`** is the only way to lose health. At 0 it calls `killVillager(v, cause)`, which stops tweens, timers, the queue and building, destroys the villager's shapes, removes them from `this.villagers`, calls the UI's `rebuildVillagerPanel()` (the panel is one container), and shows the banner.
    - `heal()` restores health.
    - `nextAction` and `takeStep` ignore dead villagers.
    - Number keys look up `this.villagers[i]` when pressed.
    - `this.gameOver` keeps the speed at 0.
- **Time:**
  - **Speed:** `setSpeed()` sets `this.time.timeScale` and `this.tweens.timeScale` (0 means paused). Hunger and the calendar use `delta * this.speed`.
  - **Calendar:** `nextDay()` calls `checkEvents()`, which runs every `EVENTS` entry that fits the day.
  - **Regrowth:** `regrowLater()` retries after another wait if it lands in winter.
- **Save and load:**
  - **Storage:** `writeSaveText`, `readSaveText` and `hasSave` are the only code touching `localStorage`, so they can be swapped for real file I/O in an .exe. `readSaveData()` parses the save and checks `SAVE_VERSION`.
  - **Snapshot:** `ColonyScene.makeSaveData()` builds the plain-data snapshot. The map is saved as letters (`TILE_LETTERS` / `LETTER_TILES`).
  - **Loading:**
    - **In-game,** `loadGame()` stops the UI and calls `this.scene.restart({ save })`. The start screen calls `scene.start('Colony', { save })`.
    - **Rebuilding:** `create(data)` builds from `data.save`: `makeVillagers(saved)`, then `makeVillager(s)` for each, with queue rings from `makeQueueMarker`. At the end every villager gets `nextAction()`.
    - **Banner:** `this.pendingEvent` holds the banner until the UI exists.
  - **Cleanup on restart:** both scenes register registry listeners via `listen(key, fn)`, which removes them on the scene's `'shutdown'`. Keyboard keys are removed on shutdown too, so nothing doubles after a load.
  - **Regrowth:** it's a plain list `this.regrowing = [{x, y, timeLeft}]`, counted down in `updateRegrowing()`, with no Phaser timers. The only Phaser timer left is the short rest between wander steps, which isn't saved.
- **Events:** `showEvent(title, text, final)` pauses the game and shows the UI banner. The banner hides when the speed goes above 0 again. When `final` is true, it has no OK button.

## Testing approach that worked

*Now: only `node --check` by default (see CLAUDE.md). The rest below is for when the user reports a bug or asks for it.*

- **Syntax:** run `node --check` on each file in `js/`.
- **Logic tests in Node:** the files listed in `index.html` are joined in order into one bundle, which is loaded with `vm` and a fake `Phaser` (`Scene`, `Game`, `Math.Between`, `Math.Distance`). Then functions like `findPath`, `finishJob`, `nextDay`, `stockpileStacks` and `findBuildWork` are tested on hand-made maps.
- **Visual checks:**
  - Copy `index.html`, `js/` and `libs/` into a temp folder, changing the copy of `js/main.js` to `window.game = new Phaser.Game({ fps: { forceSetTimeOut: true, target: 30 }, ...})`, plus a script that starts the colony and sets up a situation.
  - Then take a headless Microsoft Edge screenshot: `msedge --headless --disable-gpu --window-size=820,600 --virtual-time-budget=N --screenshot=...`.
  - A `<pre>` overlay can print values.
  - **Offline check:** add `--proxy-server="http://127.0.0.1:9"` to the Edge command. That blocks all web requests, while `file://` pages still load.
  - Mouse clicks and key presses can't be simulated this way, so the user tests input.
  - **Simpler (used for the dev panel, step 67):** a copy of `index.html` in the scratchpad with absolute `file:///` script paths, a `hook.js` before Phaser that wraps `Phaser.Game` to set `window.game`, and a `drive.js` that polls until the scenes exist, then sets things up. Screenshot with headless Chrome: `chrome --headless=new --allow-file-access-from-files --window-size=800,576 --virtual-time-budget=10000 --screenshot=...`.
- **Windows notes:**
  - The shell is PowerShell 5.1. Don't put double quotes inside a here-string commit message, because they break the arguments.
  - Read the `.js` files as UTF-8, because they contain "×" and "·".
  - PowerShell's `>` writes files with a BOM, so strip `﻿` before `JSON.parse`.
