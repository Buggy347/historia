# Historia: progress summary (handoff for a new Claude session)

*Last updated: 11 December 2026, after the stockpile hover change. Everything is committed and pushed.*

## What this project is

**Historia** is a top-down 2D colony sim in the browser, in the spirit of RimWorld, made by a **beginner** with **JavaScript and Phaser 3**. The player picks a continent and an era (five eras, Prehistory to Modern), and historical events hit the village (so far only Europe has real history). The player keeps the village alive: villagers look after themselves only with what the player has had them gather and store.

- **GitHub:** https://github.com/Buggy347/historia (branch `main`)
- **Run it:** double-click `index.html` (works offline: Phaser 3.80.1 is in `libs/`). No build tools, no npm, no server.
- **The docs:**
  - **DESIGN.md:** the idea, a summary of what's built, the code layout (every file), the plans (High priority, Next step, Later ideas), the decision log and the rules. Read it first.
  - **HISTORY.md:** every step in detail, each with a "To test" line.
  - **CLAUDE.md:** read DESIGN.md every session, keep docs short, save usage.
- **REVIEW.md:** a full code review (risks, duplications, save safety, how place-specific the game is), with fix IDs like S1, C1, H5.
- **Size:** 53 script files in `js/` and `js/data/`, about 15,900 lines, with lots of beginner-friendly comments.

## How the user works

The rules are in DESIGN.md and CLAUDE.md. Also good to know:
- The user tests every feature in the game and replies something like "commit and push" when happy. Commit and push only then.
- Real design choices: ask first, with a recommended option, then build exactly what was chosen. Small clear requests: build straight away.
- End commit messages with the `Co-Authored-By` line the session asks for.
- Before committing, check that test values weren't left in (the user once left `DAY_LENGTH = 2000` in; it should be `60000`).

## Where things stand

Since the last update (7 Dec, after the file splits):
- **Big villages:** cap 30, faster pathfinding, scrolling villager lists, dev speed readout.
- **Eras:** five eras that follow the calendar; history files for Classical, Middle Ages (1345–1453) and Early Modern.
- **Crafting:** mill, oven and bread (`RECIPES`, crafting.js); hearths that burn wood; spears made at a workbench.
- **Stone:** rocks mined for stone, stone walls (Masonry), doors in stone walls.
- **REVIEW.md fixes:** `cleanSave` on load (S1), drafted villagers sleep and warm up (C1), autosave before the day's events (S2).
- **Chronicle** (C): every banner and notable moment, with a run summary.
- **Continents** (2 steps): events, crops, techs and records carry `places: { europe: 1, asia: 0.8 }` (where, and how strong: `placeSeverity`); events can have an era range. Six continents (no Antarctica), each with its own land and its own era dates, names and raiders (`PLACES.x.eras`, `eraData`, `eraOfYear(place, year)`); local crops (rice, sorghum, maize, taro); per-place `knownFrom`. Europe is the old France. Save version 8 (old saves load as Europe); now 9 (village name).
- **Better movement** (4 steps, new `movement.js`): diagonal steps (cost 14 vs 10, no corner cutting; the path search is now Dijkstra with a `MinHeap` in map.js; `canStep`, `stepTime`); wandering and eyes use 8 directions. One character per tile for villagers and raiders (`occupantOf`; `tileX/tileY` is the reservation, so nothing is saved): walkers wait (`MOVE`), idle villagers step aside, head-on walkers swap, after a few tries one way round people, then `giveUp` (a note for the player's orders). `rerouteIfWalled` finds a new way when a wall goes up in the path. Faint path and queue lines for selected villagers (`drawPathLines`). Dev status line counts "gave up (stuck)".
- **Clickable alerts** (new `alerts.js`, `ALERTS` in settings.js): small red or orange messages stacked on the left (from y 260), max 5, fading after 8 s; clicking one pans the camera to the villager or spot. Raised by the colony's `alert(text, target, color)` (camera.js; target = villager/fighter or `{ tileX, tileY }`) for starving, bleeding, falling sick, raids starting, broken walls, stealing, escaping raiders and giving up on an order. Not saved. `showNote` stays for short UI feedback.
- **Hover tooltips** (`addTooltip` in ui-scene.js): Build buttons show purpose, cost, research and what's made there; a Food counter in the bottom bar with days left.
- **Interface sounds** (new `sound.js`, `SOUNDS` in settings.js, files in `sounds/`): clicks, opening panels, placing. HTML5 Audio so files load from `file://`.
- **Settings menu** (new `options.js` and `settings-menu.js`): master and interface volume, UI size, fullscreen, colourblind colours; in the Esc menu and on the start screen.
- **Tutorial hints and help** (new `data/help.js` with `CONTROLS` and `HINTS`, new `hints.js`): **H** opens the Controls page (paused); a hint box pops up once per hint the first time you do something (start, select, order, open a panel, draft, raid), via the colony's `hint(on)` (camera.js) or `showHint('panel:<name>')` in `setOpenPanel`. Seen hints and on/off live in options (`hintsSeen`, `hints`), not saves. The box sits bottom-right above the bar and moves away from open panels (`layoutHint`); placed from screenshots. Settings row and dev tools World > Hints.
- **Village name and surnames** (new `data/names.js`, which adds `villageNames` and `surnames` to `PLACES.x.eras` and `surnameFirst` to Asia; `fullName`, `randomVillageName`): the player types the name on the start screen (keyboard listener, grey era suggestion used only if left empty, Enter starts); `colony.villageName` (saved, registry `villageName`) shows top-left, in the chronicle, summary, Copy text and banners. Villagers store `firstName` + `surname`; `villager.name` is the full name built in `makeVillager`, so every existing use shows it. `freeName` compares first names; `randomSurname` (family.js); children take the father's surname. Save version 9 (old saves get a made-up village name; old villagers keep one name).
- **Choice events** (new `choices.js`): `run: 'showChoice'` with `choices: [{ label, outcomes, needs, then }]`; outcomes come from the `CHOICE_OUTCOMES` table (`addItems`, `takeShare`, `memory`, `effect`, `raid`, `sick`, `addVillager`, `learnTech`; each has `check` and `run`, so a new kind is one entry). `needs` hides buttons the stockpile can't pay for; `then` is a second banner; the choice goes into the chronicle; `checkChoiceEvent` (called from `checkEventTable`) blocks broken entries. Example: `peddler`. Helpers pulled out for it: `sickenSome` (sickness.js), `makeStranger` / `addStranger` (villagers.js). Also REVIEW.md H2 for raids (`checkRaid(key)` reads its own entry's `size`, `who`, `title`, `text`) and H3 (raid, newcomer and harvest texts in `EVENTS`, `NEW_ERA` in events.js, `fillIn(text, values)` in settings.js). No save change. Dues, outbreaks and refugees still use their own runs (could become showChoice later).
- **Quarantine and Smithing do something:** techs can have a `does` text (tree and "Research complete" banner); recipes can need a `tech`. Quarantine (`isQuarantined`, sickness.js): sick villagers with a catching disease rest in bed, and it only spreads within the same room (`roomOf`). Smithing: mining may give iron ore (`MINE_FINDS` in settings.js, read in jobs.js); the workbench makes iron spears (own stock target); a villager walks to the stockpile to swap for a stronger weapon (combat.js, strength = `WEAPONS[...].damage[1]`). Dev tools: Fighters → "Iron spear for all". No save change.
- **Fleeing children run fast:** in `takeStep` (villagers.js), a child whose task is 'Fleeing' steps at `AGE.childStepTime` (180 ms, no hunger or tiredness slowdown), faster than adults on orders (250) and raiders (`COMBAT.stepTime` 350), so raiders can't catch them. Wandering and walking stay normal (the user chose this). No save change.
- **Stockpile hover shows one stack:** the whole-stock list on stockpile tiles got too long, so `describeSpot` (map.js) now describes only the stack on the hovered tile, via `stackAt(x, y)`: "Berries: 10 (35 total in stock)", then "(spoils)" / "(spoils; slower under a roof)" / "(keeps)" for food and "(N kept as seed)" from `seedNeeds()`; an empty tile says "Stockpile (empty)". Wording chosen by the user. The bottom-bar food tooltip is unchanged. No save change.

**Next:** the user's choice (DESIGN.md, "Next step"): history for the other continents, history for the eras without any (Prehistory, early Middle Ages, Modern), or another area from the Later ideas. Other continents only have the everyday events so far.

## Technical notes (not written down elsewhere)

- **Loading order:** `index.html` loads plain `<script>` files in order, and they share global names. ES modules aren't used (browsers block them on `file://`). A file that *uses* a name while loading (a table built from another table) must come after it; methods only run later, so their files can be in any order after the class they extend.
- **Player options** (`options.js`, loaded before `settings.js`): kept in `localStorage` under `historia-options`, apart from saves. UI size = the game's drawing size (`UI_SIZES` sets `VIEW_WIDTH`/`VIEW_HEIGHT`), so changing it needs a page reload; panels must be placed from `VIEW_WIDTH`/`VIEW_HEIGHT`, never fixed numbers (the start screen shifts its 800×576 layout down by `oy`). Meaningful colours (good/bad, alerts, food bars, take-down marks) come from `COLORS` (the chosen `PALETTES` entry), read when drawn; `ALERTS.danger/warning`, `REMOVE_MARK` and known techs use getters for this. Options also hold the tutorial hint state (`hints`, `hintsSeen`).
- **Three scenes:** `StartScene` ('Start') writes `place`, `era` and `villageName` to the registry and starts 'Colony'. `ColonyScene` ('Colony') is the world and launches 'UI'. `UIScene` ('UI') is everything that stays put on screen, with a fixed camera.
- **Messages:** banners (`showEvent`, big, pause the game, go in the chronicle), alerts (`alert`, clickable, things happening to someone or somewhere), notes (`showNote`, a line at the top for UI feedback).
- **The registry** (data shared between scenes): `stock_<item>` (see `stockKey`), `speed`, `date`, `harvest`, `effects`, `place` (a continent key), `era` (the founding era), `villageName`, `research`, `known`, `buildMode`, `buildChoice`, `gatherMode`, `gatherSummary`, `actionChoice`, `zoneMode`, `zoneChoice`, `stockpileSize`, `farmMode`, `farmChoice`, `fieldSize`. Scenes use `listen(key, fn)`, which removes the listener when the scene shuts down (so nothing runs twice after a load).
- **`nextAction(villager)`** (villagers.js) runs after every step; the first rule that fits wins: flee from a close enemy → keep walking → start the job → next queued order → drafted (`draftedAction`) → held (eat or stand still) → sick (`sickAction`) → continue a build → continue a planting → deliver what they carry → eat if hungry → warm up if cold → sleep if night or tired → find work (`findWork` tries each `WORK` entry; not children) → wait for a teacher → wander.
- **Jobs:** `startJob` and `finishJob` (jobs.js) are generic, driven by `JOBS` (with optional `check` and `done` method names). Any damage goes through `hurt()` (health.js); death through `killVillager` (or `killFighter` for raiders).
- **Place:** the colony has `this.placeKey` and `this.place` (from `PLACES`); `this.eraNow()` gives the merged era data of this year in this place. Anything place-specific goes through `placeSeverity` / `placeValue` (settings.js).
- **Time:** `setSpeed()` sets `time.timeScale` and `tweens.timeScale` (0 = paused). Needs and the calendar use `delta * this.speed`. `nextDay()` runs `checkEvents()` and the daily checks (crops, ages, couples, births, spoiling, autosave).
- **Movement:** villagers walk with one tween per tile (`takeStep`, ease 'Linear'); fighters with `stepTo` (combat.js). Both check `movement.js` first (blocked, wall in the way). `DIRECTIONS` (4-way) still means "next to" (work sides, flee); `STEPS` (8-way) is for walking. Raiders breaking walls search with straight steps only (`findPathToAny(..., straight)`).
- **The map:** `map[y][x]` holds a `TILES` key. It's drawn once into a RenderTexture (`drawMap()`), and redrawn only when tiles change; `findRooms()` runs inside it.
- **Save and load** (save.js):
  - `writeSaveText`, `readSaveText` and `hasSave` are the only code touching `localStorage` (so they can become real files in an .exe). Slots: `SAVE_SLOTS` (manual + `AUTOSAVE.slots`).
  - `makeSaveData()` builds a plain-data snapshot; the map is saved as letters (`TILE_LETTERS`, from each `TILES` entry's `letter`).
  - `readSaveData()` checks the version and runs `upgradeSave()` (the `SAVE_MIGRATIONS` steps). Newer saves are refused.
  - Loading in-game calls `scene.restart({ save })`; `create(data)` rebuilds everything from `data.save`, and fields added later get defaults there or in `makeVillager()`. `this.pendingEvent` holds the "Game loaded" banner until the UI exists.

## Testing approach that worked

*By default only `node --check` (see CLAUDE.md). The rest is for when the user reports a bug or asks for it.*

- **Logic tests in Node:** join the files listed in `index.html` in order into one bundle and load it with `vm` and a fake `Phaser` (`Scene`, `Game`, `Math.Between`, `Math.Distance`), then test functions on hand-made maps. The data files alone (`options.js` + `settings.js` + `js/data/*.js`) load in plain Node with no fake Phaser.
- **Screenshots:** for options like UI size, set `historia-options` in localStorage in a `<script>` before `options.js` loads. A copy of `index.html` in the scratchpad with absolute `file:///` script paths, a `hook.js` before Phaser that wraps `Phaser.Game` to set `window.game`, and a `drive.js` that waits for the scenes and sets things up. Then headless Chrome: `chrome --headless=new --allow-file-access-from-files --window-size=800,576 --virtual-time-budget=10000 --screenshot=...`. Mouse and keys can't be simulated this way, so the user tests input.
- **Windows notes:** the shells are PowerShell 5.1 and Git Bash. Don't edit JS strings through a Python heredoc in Bash: `\\n` got collapsed into real newlines once; use the Edit tool for multi-line edits. Don't put double quotes inside a PowerShell here-string commit message. Read the `.js` files as UTF-8 (they contain "×" and "·"); Git stores them with CRLF; Python/sed edits may write LF, which only gives harmless warnings. PowerShell's `>` writes a BOM, so strip it before `JSON.parse`.
