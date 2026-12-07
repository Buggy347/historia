# Historia: progress summary (handoff for a new Claude session)

*Last updated: 7 December 2026, after the three file splits (settings.js, villagers.js, colony-scene.js). Everything is committed and pushed.*

## What this project is

**Historia** is a top-down 2D colony sim in the browser, in the spirit of RimWorld, made by a **beginner** with **JavaScript and Phaser 3**. The player picks a place and an era (for now only France, 1345), and historical events hit the village. The player keeps the village alive: villagers look after themselves only with what the player has had them gather and store.

- **GitHub:** https://github.com/Buggy347/historia (branch `main`)
- **Run it:** double-click `index.html` (works offline: Phaser 3.80.1 is in `libs/`). No build tools, no npm, no server.
- **The docs:**
  - **DESIGN.md:** the idea, a summary of what's built, the code layout (every file), the plans (High priority, Next step, Later ideas), the decision log and the rules. Read it first.
  - **HISTORY.md:** every step in detail, each with a "To test" line.
  - **CLAUDE.md:** read DESIGN.md every session, keep docs short, save usage.
- **Size:** 37 script files in `js/` and `js/data/`, about 11,000 lines, with lots of beginner-friendly comments.

## How the user works

The rules are in DESIGN.md and CLAUDE.md. Also good to know:
- The user tests every feature in the game and replies something like "commit and push" when happy. Commit and push only then.
- Real design choices: ask first, with a recommended option, then build exactly what was chosen. Small clear requests: build straight away.
- End commit messages with the `Co-Authored-By` line the session asks for.
- Before committing, check that test values weren't left in (the user once left `DAY_LENGTH = 2000` in; it should be `60000`).

## Where things stand

Since the last update (6 Dec, after the historical events of 1345–48):
- **Save safety 1–3:** 3 rotating autosaves plus the manual slot, save versions with `SAVE_MIGRATIONS` (now version 4), the save size in the pause menu and a warning when a write fails.
- **Knowledge 1–3:** techs live in villagers' heads (`villager.knows`), idle villagers teach rare techs (`TEACH`), and books (`RECORDS`) keep them as items.
- **Event check:** `EVENTS` works in any year; `checkEventTable` blocks broken entries.
- **Start screen title:** "Luke Huard's Historia" (no subtitle).
- **Clean-up:** the three biggest files were split by topic (see DESIGN.md, "How the code is organized"); DESIGN.md and this file were tidied.

**Next:** High priority item 4 in DESIGN.md, big villages (measure speed, fix slow spots, revisit the 12-villager cap).

## Technical notes (not written down elsewhere)

- **Loading order:** `index.html` loads plain `<script>` files in order, and they share global names. ES modules aren't used (browsers block them on `file://`). A file that *uses* a name while loading (a table built from another table) must come after it; methods only run later, so their files can be in any order after the class they extend.
- **Three scenes:** `StartScene` ('Start') writes `place` and `era` to the registry and starts 'Colony'. `ColonyScene` ('Colony') is the world and launches 'UI'. `UIScene` ('UI') is everything that stays put on screen, with a fixed camera.
- **The registry** (data shared between scenes): `stock_<item>` (see `stockKey`), `speed`, `date`, `harvest`, `effects`, `place`, `era`, `research`, `known`, `buildMode`, `buildChoice`, `gatherMode`, `gatherSummary`, `actionChoice`, `zoneMode`, `zoneChoice`, `stockpileSize`, `farmMode`, `farmChoice`, `fieldSize`. Scenes use `listen(key, fn)`, which removes the listener when the scene shuts down (so nothing runs twice after a load).
- **`nextAction(villager)`** (villagers.js) runs after every step; the first rule that fits wins: flee from a close enemy → keep walking → start the job → next queued order → drafted (`draftedAction`) → held (eat or stand still) → sick (`sickAction`) → continue a build → continue a planting → deliver what they carry → eat if hungry → warm up if cold → sleep if night or tired → find work (`findWork` tries each `WORK` entry; not children) → wait for a teacher → wander.
- **Jobs:** `startJob` and `finishJob` (jobs.js) are generic, driven by `JOBS` (with optional `check` and `done` method names). Any damage goes through `hurt()` (health.js); death through `killVillager` (or `killFighter` for raiders).
- **Time:** `setSpeed()` sets `time.timeScale` and `tweens.timeScale` (0 = paused). Needs and the calendar use `delta * this.speed`. `nextDay()` runs `checkEvents()` and the daily checks (crops, ages, couples, births, spoiling, autosave).
- **The map:** `map[y][x]` holds a `TILES` key. It's drawn once into a RenderTexture (`drawMap()`), and redrawn only when tiles change; `findRooms()` runs inside it.
- **Save and load** (save.js):
  - `writeSaveText`, `readSaveText` and `hasSave` are the only code touching `localStorage` (so they can become real files in an .exe). Slots: `SAVE_SLOTS` (manual + `AUTOSAVE.slots`).
  - `makeSaveData()` builds a plain-data snapshot; the map is saved as letters (`TILE_LETTERS`, from each `TILES` entry's `letter`).
  - `readSaveData()` checks the version and runs `upgradeSave()` (the `SAVE_MIGRATIONS` steps). Newer saves are refused.
  - Loading in-game calls `scene.restart({ save })`; `create(data)` rebuilds everything from `data.save`, and fields added later get defaults there or in `makeVillager()`. `this.pendingEvent` holds the "Game loaded" banner until the UI exists.

## Testing approach that worked

*By default only `node --check` (see CLAUDE.md). The rest is for when the user reports a bug or asks for it.*

- **Logic tests in Node:** join the files listed in `index.html` in order into one bundle and load it with `vm` and a fake `Phaser` (`Scene`, `Game`, `Math.Between`, `Math.Distance`), then test functions on hand-made maps. The data files alone (`settings.js` + `js/data/*.js`) load in plain Node with no fake Phaser.
- **Screenshots:** a copy of `index.html` in the scratchpad with absolute `file:///` script paths, a `hook.js` before Phaser that wraps `Phaser.Game` to set `window.game`, and a `drive.js` that waits for the scenes and sets things up. Then headless Chrome: `chrome --headless=new --allow-file-access-from-files --window-size=800,576 --virtual-time-budget=10000 --screenshot=...`. Mouse and keys can't be simulated this way, so the user tests input.
- **Windows notes:** the shells are PowerShell 5.1 and Git Bash. Don't put double quotes inside a PowerShell here-string commit message. Read the `.js` files as UTF-8 (they contain "×" and "·"); they use CRLF line endings. PowerShell's `>` writes a BOM, so strip it before `JSON.parse`.
