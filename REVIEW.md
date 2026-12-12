# Historia: project review (2026-12-10)

A read-only review of the whole project. Nothing in the game was changed. Each problem has a **risk** (High / Medium / Low) and a **suggested fix**. A summary of every problem, by risk, is at the end.

Note on "JSON data files": the game has no JSON files. Its data lives in plain JavaScript files in `js/data/` (and some in `js/settings.js`). That's on purpose: the game opens by double-clicking `index.html`, and browsers block a page opened that way from loading `.json` files. So in this report, "data files" means `js/data/*.js` and the tables in `settings.js`. Moving tables there (or keeping them "plain data only") gives the same benefit as JSON.

---

## 1. File sizes

13,117 lines of our own code (Phaser in `libs/` not counted).

| File | Lines | | File | Lines |
|---|---|---|---|---|
| dev-tools.js | 1068 | | farming.js | 281 |
| map.js | 766 | | villager-info.js | 258 |
| settings.js | 719 | | data/events-early-modern.js | 256 |
| combat.js | 707 | | orders.js | 248 |
| ui-scene.js | 614 | | rooms.js | 247 |
| villagers.js | 511 | | warmth.js | 247 |
| bottom-bar.js | 500 | | data/events-classical.js | 244 |
| calendar.js | 432 | | crafting.js | 219 |
| research.js | 414 | | data/items.js | 216 |
| colony-scene.js | 399 | | pause-menu.js | 213 |
| save.js | 397 | | research-window.js | 213 |
| jobs.js | 388 | | selection.js | 189 |
| data/tiles.js | 367 | | health.js | 171 |
| data/events.js | 359 | | start-scene.js | 166 |
| modes.js | 313 | | building.js | 140 |
| input.js | 308 | | data/crops.js | 134 |
| family.js | 308 | | sickness.js | 129 |
| data/events-middle-ages.js | 307 | | data/techs.js | 119 |
| | | | eating.js / mood.js | 107 each |
| | | | sleep.js | 101 |
| | | | camera.js | 99 |
| | | | data/recipes.js | 43 |
| | | | main.js | 25 |

**Over the 800-line split rule:** only `dev-tools.js` (1068). `map.js` (766) and `settings.js` (719) are close.

### Biggest functions

`main.js` is only 25 lines (the Phaser setup), so it has no big functions. The data files are almost all tables, not functions; their only code is small loops that build tables (`recordItem` items in `techs.js`, the recipe jobs in `recipes.js`, `BUILD_PLANS` in `tiles.js`) and art helpers (`drawShapes`, `gridShapes`). The biggest functions in the whole project:

| Lines | Function | File |
|---|---|---|
| 299 | `setupControls` | input.js |
| 290 | `devTabs` | dev-tools.js |
| 247 | `create` (colony scene) | colony-scene.js |
| 160 | `makeVillager` | villagers.js |
| 120 | `update` (colony scene) | colony-scene.js |
| 120 | `makeDevPanel` | dev-tools.js |
| 109 | `drawDevRows` | dev-tools.js |
| 107 | `makeSaveData` | save.js |
| 103 | `makePauseMenu` | pause-menu.js |
| 99 | `create` (UI scene) | ui-scene.js |
| 94 | `nextAction` | villagers.js |
| 91 | `makeResearchPanel` | research-window.js |
| 84 | `findRooms` | rooms.js |
| 83 | `finishJob` | jobs.js |

- **Low.** `setupControls`, `devTabs` and `create` are long but are mostly lists (one key after another, one tab after another). Fix: split by topic when next touched (`setupKeys`, `setupMouse`...; one function per dev tab).
- **Medium.** `nextAction` (94) and `finishJob` (83) are the heart of the villager AI, and every new system adds a branch. They're the most likely place for systems to clash (see section 5). Fix: keep them as short "dispatchers" and move each branch's logic into its own file (already mostly done).

---

## 2. Which systems talk to each other

Everything is one big colony scene, so any system *can* call any other. In practice:

| System | Main file(s) | Calls / reads | Called by |
|---|---|---|---|
| **Calendar** | calendar.js | farming (`growCrops`), spoiling, family (ages, couples, births), effects, eras, **events**, autosave | `update()` every frame |
| **Events** | calendar.js + data/events*.js | news, dues (stock, mood, effects, raids), raids, sickness (`startOutbreak`), newcomers, harvest, banners (`showEvent`) | `nextDay` |
| **Villagers (AI)** | villagers.js (`nextAction`) | combat (flee, drafted), orders/queue, sickness, building, planting, crafting, delivering, eating, warmth, sleep, **WORK** list, tending, teaching | after every step and job |
| **Jobs** | jobs.js, settings.js `JOBS` | map, stock, farming/crafting/research `done` methods, building plans | `nextAction`, orders, every `find...Work` |
| **Building** | building.js, data/tiles.js | stock (wood/stone), jobs, rooms, map redraw | `WORK` list |
| **Combat / raids** | combat.js, calendar.js (`startRaid`) | `hurt()`, wounds, stock (stealing), walls (damage), villagers (flee/draft), banners | raid event, dues refusal, dev tools |
| **Sickness (plague and others)** | sickness.js, `DISEASES` | `hurt()`, mood, `dropEverything`, banners | events (`startOutbreak`), spreading every frame |
| **Health** | health.js | death → family (partner, mourning), research (`updateKnown`: knowledge lost), homes, UI | starving, cold, wounds, sickness, combat |
| **Research and books** | research.js, data/techs.js | villagers' `knows`, items (books in stock), jobs (research, teach, write, read), tiles/actions locked by `tech` | `WORK` list, newcomers, births, deaths |
| **Crops and food** | farming.js, eating.js, crafting.js, data/crops.js, data/recipes.js | stock, seed kept back, harvest event (yields), spoiling, mood (bread) | `WORK` list, `nextDay`, eating in `nextAction` |
| **Rooms, warmth, sleep, mood** | rooms.js, warmth.js, sleep.js, mood.js | map (walls), beds, hearths (wood from stock), weather effects (`cold`) | `update()`, `nextAction` |
| **UI** | ui-scene.js, bottom-bar.js, villager-info.js, research-window.js, pause-menu.js | the **registry** (shared notebook) and direct calls into the colony (`this.colony.toggleDraft`...) | registry changes, banners |
| **Save / load** | save.js, colony-scene.js `create` | reads almost every system's state | Save button, autosave, Load |

**Note:** the UI mostly listens to the registry (good), but also calls colony methods directly, and the colony calls `this.scene.get('UI').showNote(...)` in many files. Low risk; fine for now.

---

## 3. Duplication: two things doing the same job

**D1. Three ways of "claiming" work so two villagers don't take the same thing. (Medium)**
- Ordinary jobs: `v.job.x/y` (`takeClosestJob`, jobs.js).
- Building: `v.buildTarget` (`findBuildWork`, building.js).
- Planting/sowing: `v.plantTarget` and `v.job` (`takeClosestPlanting`, jobs.js).
- Crafting and hearth wood: `v.craftTarget` (crafting.js).
- Tending/teaching: `job.patientId` / `job.learnerId`.
And three separate "promised stock" sums (wood/stone for builders, seeds for planters, inputs for crafters). Each new system needs its own copy, and a mistake in one lets two villagers take the same tile or the same last seed.
*Fix:* one small helper in jobs.js: `isClaimed(x, y)` (checks every kind of target) and `promisedStock(item)` (adds up every villager's unfetched needs). The finders call those.

**D2. "Take the closest target I can reach" written three times. (Low)** `takeClosestJob`, `findBuildWork`, `takeClosestPlanting` each sort by distance and try paths one by one. *Fix:* one shared `closestReachable(villager, targets)`.

**D3. "Walk to the stockpile, take items, walk to the work" written three times. (Low)** `continueBuild`, `continuePlant`, `continueCraft`. crafting.js already has shared fetch steps (used by hearths too). *Fix:* make building and planting use those same steps.

**D4. Adding a building needs entries in several places. (Medium)** A new building needs: a plan tile, a finished tile and a "to remove" tile in `TILES`; a `buildX` and a `deconstructX` job in `JOBS` (settings.js); and `X_COST` / `X_REFUND` constants. Recipes already avoid this (`recipes.js` makes its jobs in a loop). *Fix:* make the build and take-down jobs in a loop from `TILES` (`plan` / `takeDown`), the same way, and put cost/refund in the tile entry.

**D5. Two scrolling villager lists. (Low)** The right-hand list (`ui-scene.js`: `makeRow`, `layoutVillagerRows`, `scrollVillagerList`) and the Villagers table (`bottom-bar.js`: `makeVillagerRows`, `layoutVillagerTable`, `scrollVillagerTable`) have parallel scrolling code. *Fix:* one small "scrolling list" helper used by both.

**D6. Two ways a job finishes. (Low)** `finishJob` has special code by name for chop, harvest, uproot, plant, build, take down, while mine, farming, crafting, reading and writing use a `done` method from `JOBS`. *Fix:* give chop/harvest/uproot a `done` method too, so `finishJob` only dispatches.

**D7. Slowdowns worked out in several places. (Low)** Starving / exhausted / mood speed is applied in `startJob` and `takeStep`, but `fightStepTime` (combat.js) only uses starving, not exhaustion. *Fix:* one `speedFactor(villager)`.

**D8. Fallback temperatures. (Low)** `warmth.js:15` has its own `[12, 20, 12, 2]` if a place has no temperature, next to the real ones in `PLACES`. *Fix:* require `temperature` in every place (or one default in settings.js).

---

## 4. Hard-coded things that should live in the data files

**H1. Item names inside the code. (Medium)** The code names some items directly:
- `'wood'` as the default material for plans (`building.js:33,69`, `jobs.js:333,338`) and hearth fuel (`warmth.js:156-157`, `crafting.js:111`).
- `'berries'` from bushes (`jobs.js:304,326`, `map.js:453`), `'wood'` and `'treeSeeds'` from trees (`jobs.js:310-312`), `'stone'` from rocks (`jobs.js:356`).
- `'bread'` for the bread memory (`eating.js:88`).
*Fix:* put what a tile gives in its `TILES` entry (`gives: { wood: 5 }`, `seedChance`), the hearth's fuel in `HEARTH.fuel`, and a `memory` on the bread item. Then other eras/continents can use other materials (peat, dung, reed) without code.

**H2. Raid and harvest settings read by name. (Low) — FIXED for raids (checkRaid(key)); harvest numbers still read EVENTS.harvest** `EVENTS.raid.size`, `EVENTS.raid.who` and `EVENTS.harvest` are read directly (calendar.js:327, 346, 359, 387, 405; farming.js:178). A second raid or harvest event can't have its own numbers. *Fix:* pass the event's key to `checkRaid` / `rollHarvest` and read *that* entry.

**H3. Banner texts in code. (Low) — FIXED (raid, newcomer, harvest titles in EVENTS; NEW_ERA; fillIn)** Harvest titles (`calendar.js:391`), the "new era" banner (`calendar.js:73`), the raid banner (`calendar.js:347`), the newcomer question and its Welcome / Turn away buttons (`villagers.js:61-76`), the outbreak buttons. These will sound wrong in some eras or continents. *Fix:* move them into the event entries (`EVENTS.raid.title/text`, `EVENTS.newcomer.title/text/welcome/turnAway`), with `{who}`, `{count}` fill-ins.

**H4. Numbers in settings.js that are really per-building data. (Low)** `WALL_COST`, `MILL_COST`, `OVEN_REFUND`, `BUILD_TIME`... are constants, then copied into `TILES` and `JOBS`. *Fix:* see D4.

**H5. Crops, techs and diseases have no era or place. (Medium, grows with continents)** `CROPS` is "the crops of France around 1345" with no `fromYear` or `places`, so a Prehistory village can grow buckwheat. `TECHS` `knownFrom` dates are French dates. `DISEASES` and `MOOD_CAUSES` live in settings.js, so an event that needs a new disease or memory means editing settings.js. *Fix:* give crops `fromYear`/`places`, give techs per-place `knownFrom`, and move `DISEASES` and `MOOD_CAUSES` into `js/data/`.

---

## 5. Places where systems can clash

**C1. Drafted villagers never sleep or warm up. (Medium) — FIXED** In `nextAction` the drafted branch comes before sleep and warmth, and only eating is allowed when no enemies are left. A villager left drafted after a raid stays awake until exhausted and can freeze in winter. Drafted is saved, so it survives a reload. *Fix:* when no enemies are on the map, let drafted villagers sleep and warm up too (like eating), or undraft everyone when the raid ends (`checkRaidOver`), with a note.

**C2. Sick villagers keep fighting. (Low-Medium)** `makeSick` doesn't drop the draft, and the drafted branch comes before the sick branch, so a plague victim keeps fighting raiders. Could be on purpose. *Fix (if not wanted):* undraft on falling sick, or check sickness first.

**C3. Plague and raid on the same day. (Low)** Checked: banners queue up one after another (`showBanner` keeps a queue), and the game stays paused. No clash. Sick villagers still flee from raiders (`shouldFlee` comes first). Fine.

**C4. A villager claimed by two jobs. (Low)** `takeClosestJob` only checks other villagers' `job` tile, not their `buildTarget`/`plantTarget`/`craftTarget`. Today the tile kinds don't overlap, so it works, but a future job on the same tile kind would clash. *Fix:* D1 (`isClaimed`).

**C5. A drafted villager sent to build. (Low)** Checked: work orders skip drafted villagers (`selection.js:144`), drafting drops all work (`dropEverything`), and drafted villagers never look for work. Fine. Only queued orders run while drafted (on purpose: move orders).

**C6. Busy villagers don't eat. (Low)** In `nextAction`, building / planting / crafting carry on before the "hungry" check. Each piece is short, so it's fine now; a long job (a big wall line) could make someone hungry. *Fix:* move the hungry check above "carry on" (keeping the target, so they come back).

**C7. Two "dues" events on one day. (Low)** If the tithe and the requisition both come the same day, both amounts are worked out from the same stock, before either is paid. Stock can't go below 0 (`addStock` clamps), so it's safe, just slightly more taken than "a tenth". *Fix:* work out the amount when the player clicks Pay.

**C8. Outbreak text vs. how many fell sick. (Low)** Saint Anthony's fire says "Two of your people..." even if only one could catch it. *Fix:* `{count}` in the text.

**C9. Newcomers bring back lost knowledge. (Low, design question)** Newcomers know everything common in the current year (`commonKnowledge(this.calendar.year)`), so a "dark age" after a plague is undone by the next traveler. Probably fine; worth deciding on purpose.

**C10. Many days in one frame. (Low)** At 10× speed, a slow frame can run several `nextDay`s in one go; a banner pauses the game but the remaining days still run. Rare. *Fix:* stop the day loop once speed is 0.

---

## 6. Saving and loading risks

What's already safe: unknown places, eras, effects, techs, crops, weapons, fighter sides and mood memories are dropped or replaced on load; migrations run one step at a time; there are 3 rotating autosaves; failed writes are warned.

**S1. Loading crashes if some names are renamed or removed. (High) — FIXED (cleanSave)** These are looked up on load with no check:
- a villager's `sickness.disease` (crashes in `update`: `DISEASES[...].color`),
- a villager's `job.type` (crashes in `startJob`: `JOBS[...]`),
- `craftTarget.recipe`, queued order types,
- map letters: a tile removed from `TILES` turns into `undefined` and `drawMap` crashes,
- items: a removed item silently disappears from stock (safe), but books of a renamed tech are lost.
Renames are likely when switching to continents. *Fix:* one `cleanSave(save)` step in save.js after the migrations that drops anything unknown (sickness → none, job → none, unknown map letter → grass) and lists what it dropped in the console.

**S2. A question on screen is not saved. (Medium) — FIXED for autosaves (a manual save with a question open still loses it)** The autosave runs right after the day's events (`nextDay`). If an event asked a question (tithe, newcomer, refugee, Burn the rye), the autosave doesn't include it. Loading that autosave loses the question, and a `once` event never comes back. Quitting with a question open does the same. *Fix:* autosave before `checkEvents` instead of after, and/or save the open and queued banners as event keys and show them again on load.

**S3. Map size and save letters. (Low)** The map is saved as one letter per tile. 36 tiles use 36 letters; single letters run out at about 60. A different `MAP_WIDTH`/`MAP_HEIGHT` also breaks old maps (no size check in `mapFromLetters`). *Fix:* when letters run low, save `kind` names once in a legend; check map size on load.

**S4. Some state is not saved, on purpose. (Low)** Sleeping/warming (re-decided), the speed, the banner queue (see S2). Fine apart from S2.

**S5. Save size and speed. (Low)** Every autosave reads and upgrades every slot in full (`saveSlotInfo` in `nextAutosaveSlot`) to find the oldest. Fine now; slow for big long games. *Fix:* keep a small index of slot dates. (IndexedDB is already on the to-do list.)

**S6. Keys that must never change. (Low, but remember)** `'medieval'` (era), `'france'` (place), and every key in `EVENTS` marked `once` (renaming one makes it happen again). *Fix:* write these in the save section of DESIGN.md; when a key must change, add a migration that renames it.

---

## 7. Adding a brand new event with data files only

**Already possible with no code, just a new entry in `EVENTS`** (in `events.js` or an era file):
- **News** (`run: 'showNews'`): a banner, a mood memory for everyone, and/or an effect that lasts (from `EFFECTS`).
- **Dues** (`run: 'demandDues'`): someone takes a share of crops, food or an item; pay or refuse; refusing can give a memory, an effect, or a raid.
- **Outbreak** (`run: 'startOutbreak'`): an existing disease, with an optional "throw away this item" choice.
- **Refugee** (`run: 'offerRefugee'`): someone asks to join, with your text.
- **New effects** in `EFFECTS`: change event chances, harvest odds, cold, who raids.
- Timing: dates, years, spans of years, seasons, days, chances, `once`, chains (`after`), during/not during effects, harvest, item in stock.
- Mistakes are caught: `checkEventTable` blocks a broken entry and the dev tools show why.

Of the 66 era events, all use these four runs. **This part is in good shape.**

**Still needs code (Medium):**
1. **A new disease or mood memory**: they're in `settings.js`, not `js/data/` (still data, but another file).
2. **Choices with other outcomes** — FIXED (run: showChoice, choices.js): only pay/refuse (dues) and keep/throw away (outbreak) exist. "Hide in the woods or stay", "give a villager to the muster", "gain an item", "lose a building" need a new method.
3. **A raid of its own** — FIXED (H2) (Vikings with their own size and name): `checkRaid` reads `EVENTS.raid`, not the new entry (H2). Today only possible through an effect with `raiders`.
4. **Place or era conditions**: there's no `places` or `eras` field (only years). Needed for continents.
5. **Gaining things** — FIXED for items, villagers and knowledge (showChoice; books not yet): no event can add items, villagers, knowledge or books.

*Fix (one step, scales well):* a generic `run: 'showChoice'` with `choices: [{ label, outcomes: [...] }]`, where an outcome is one of a small list (`addItems`, `takeShare`, `memory`, `effect`, `raid`, `sick`, `addVillager`, `learnTech`). Then nearly every future event is data only.

---

## 8. How France-specific is it? (for continents)

**The code itself is mostly place-free (good).** It only reads the place through `this.place` (land colors, tree/bush/rock chances, temperatures) and `RECORDS.places`. Most of the France-specific content is in data.

### Every place that refers to France or a fixed place

**Code and settings**
- `settings.js:25-47`: `PLACES` has one entry, `france` (name, description, land, temperatures). Comments at 26-27, 38.
- `settings.js:55-112`: `ERAS`: `fromYear` dates are France's (476 fall of Rome, 1500, 1789 Revolution), descriptions name Gaul/France/Henri IV, `raiders` names, and newcomer `names` (French and Gallo-Roman). Comments 55, 59-60 note names belong to the era only because there's one place.
- `settings.js:128-129`: `DEFAULT_PLACE` (first place), `DEFAULT_ERA = 'medieval'`.
- `settings.js:714-718`: the starting villagers Ada, Bram, Cora (not French, but fixed for every place/era).
- `colony-scene.js:50, 56`: falls back to `DEFAULT_PLACE` for unknown places.
- `save.js:234`: saves the place key.
- `start-scene.js:15, 29, 161`: place buttons (generic).
- `ui-scene.js:31`: shows the place name.
- `map.js:181-189, 211, 252, 267, 405`: land from `this.place` (generic; comment mentions France at 181).
- `warmth.js:12-15`: temperatures from the place, with its own fallback.
- `research.js:268-275`: `RECORDS` with `places`: the **only** place condition in the game.

**Data**
- `data/crops.js:69` and the whole `CROPS` table: "the crops of France around 1345" (rye, buckwheat...), with no place or year.
- `data/techs.js`: the `knownFrom` years are French dates (line 25: "iron reaches Gaul").
- `data/techs.js` `RECORDS.book`: `fromYear: 400` (a French/Western date).
- `data/events.js`: almost every entry is French: feast days from 500 ("Gaul had become Christian"), the tithe 779–1790 (Charlemagne to the Revolution), the king's purveyors, soldiers and refugees (Breton war), the Hundred Years' War news (Brittany, Gascony, Normandy, Crécy), the plague via Marseille, the Black Death date, Saint Anthony's fire (Dauphiné). Only the harvest, newcomer, raid, wet spring, hard winter and the flux are general.
- `data/events-classical.js` (36 mentions), `data/events-middle-ages.js` (27), `data/events-early-modern.js` (27): every entry is French history.
- `EFFECTS`: `defiedTheKing`, `freeCompanies`, `ecorcheurs`, `jacquerieReprisals` are French.

### What would need to change for continents (High, but planned)
1. **Places get a level and a link to history**: `PLACES` → continents (maybe with regions). *Risk:* High; touches eras, events, names, crops, techs.
2. **Events need a `places` condition** (like `RECORDS`), and `checkEventTable` should check it. Every current event gets `places: ['france']` (or `europe`). Without this, French history would happen in Africa.
3. **Eras are per place**: the Middle Ages don't begin in 476 everywhere, and names belong to place + era. *Fix:* era dates and names inside each place (`PLACES.europe.eras.medieval.fromYear`), with the global `ERAS` as defaults. `eraOfYear(year)` becomes `eraOfYear(place, year)`.
4. **Crops, techs, raiders, starting villagers per place** (see H5).
5. **Old saves**: add a migration `'france'` → the new continent key (and region), instead of falling back to the default place silently.
*Suggested order:* first add `places` to events/crops/techs with `france` as the only value (no gameplay change), then split `PLACES`.

---

## Summary by risk

**High**
- S1: loading crashes on renamed diseases, jobs, recipes, map tiles. Fix: `cleanSave` after migrations.
- Section 8: France is baked into eras, events, crops, techs and names; continents need `places` everywhere. Fix: add `places` conditions first, then split places.

**Medium**
- C1: drafted villagers never sleep or warm up.
- S2: an open question (tithe, newcomer...) isn't saved; autosave runs right after events.
- D1: three separate claim systems and "promised stock" sums.
- D4 / H4: a new building needs entries in 3 places.
- H1: item names (wood, berries, stone, bread) inside the code.
- H5: crops, techs and diseases have no era or place; diseases and moods live in settings.js.
- Section 7: events can't have their own choices, raids, place conditions or gains without code.
- `nextAction` / `finishJob` grow with every system.

**Low**
- C2 sick villagers fight; C4 job claims; C6 busy villagers eat late; C7 two dues in a day; C8 outbreak text; C9 newcomers restore knowledge; C10 many days in one frame.
- D2, D3, D5, D6, D7, D8: smaller duplications.
- H2, H3: raid/harvest read by name; banner texts in code.
- S3 map letters and size; S5 save speed; S6 keys that must never change.
- `dev-tools.js` is over 800 lines (split by tab); long `setupControls` and `create`.

**Recommended first fixes (small, safe):** S1 (`cleanSave`), C1 (drafted sleep/warm), S2 (autosave before events). Then, before continents: `places` on events, crops and techs.
