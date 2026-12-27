# Historia: Design

This file loads in every session, so it stays short (under about 20 KB). The rest is in other files; open them only when needed:
- **CODE-MAP.md:** what every code file owns, and technical notes. Read it before changing code you don't know.
- **LATER.md:** later ideas, open questions and small known gaps. Read it when choosing or planning what comes next.
- **HISTORY.md:** every finished step in detail, with how to test it. Search it for one system; don't read it whole.
- **PROGRESS.md:** a short handoff: where things stand now.

## The core idea

Historia is a top-down 2D colony sim in the spirit of RimWorld. You look down on a small patch of land and watch a group of villagers live, work and try to survive.

At the start you pick a **place** and an **era** to found your village, for example medieval England, ancient Egypt or feudal Japan. That choice shapes everything that follows. Over time, **historical events** that fit your place and era hit the village: **plagues** that make villagers sick, **wars** and raids, and **harvests**, good and bad. Every place and era plays differently, and part of the fun is seeing how your village handles the history of its time.

**The long game: centuries.** Eventually a player can keep one village going for hundreds of years, almost like a grand strategy game, through one era into the next. This means, over time:
- **Generations:** villagers age, have children, grow old and die.
- **Eras that change:** new technology, buildings and events arrive, and old ones fade.
- **A village that grows:** from a few huts to a town; later maybe the wider region (neighbours, a lord, trade, wars).
- **Knowledge and a tech tree** (like Hearts of Iron 4): technologies are unlocked by **knowledge**, which lives in **villagers' heads** (they teach each other; if everyone who knows something dies, it's lost) and in **items** (clay tablet, scroll, book, later a computer: ordinary items that can be carried, stolen or burned). A plague can cause a "dark age", and writing things down protects against it.
- **Code that lasts:** systems must handle long games (many years, many villagers, big saves) without slowing down. See "Build for growth" in the rules.

**The player keeps the village alive.** Villagers look after themselves in small ways, but the village only survives through the player's decisions. For example, villagers eat on their own, but only food the player has had them harvest and store. If the player doesn't plan ahead, the village goes hungry.

The game runs in a web browser, made with JavaScript and the Phaser 3 game library. **To run it:** double-click `index.html` (no internet needed). **Backup:** https://github.com/Buggy347/historia

## What's built so far

One or two lines per system. Details: HISTORY.md; which file: CODE-MAP.md.

- **World:** an 80 × 60 map with hills and ore veins, a camera, six continents and five eras; the era follows the calendar. Each place has its own land, names, crops, animals and farming year (`PLACES`, `ERAS`, climate.js).
- **Villagers:** needs (food, rest, warmth), mood, health, traits, ages, couples and children; they walk, carry and look after themselves, and follow orders and queues. Up to 60.
- **Jobs:** a main job, side jobs and a calling for each grown-up (`TRADES`, Work tab); limits come from politics; children from 10 do chores.
- **Building:** walls (wood, stone, earth), doors, beds, fences; closed rooms and homes; plans, build order, taking down.
- **Zones** (`ZONES`): stockpile areas (kinds of goods, fill first), graveyard, gathering spot, fields, pasture, shelter; and rooms with a use: school, hospital, place of worship, meeting hall, prison.
- **Farming and food:** crops by place and season, seed kept back, crop rotation, spoiling, bad food; mill, oven, stew and drying (`RECIPES`), with stock targets and gain and use in the Production panel.
- **Animals:** hunting wild herds; livestock with pasture, fences, a Herder, feed, milk, eggs, wool and young.
- **Cold and fire:** hearths and campfires that burn wood; fire that spreads and is put out by villagers (`BLAZE`).
- **Combat:** raids sized by wealth, watchtowers, drafting, spears, wounds, captives, a shelter, prisoners.
- **History:** dated, yearly and random events for every continent and era (`EVENTS`, `EFFECTS`), choices with outcomes, villagers away, a storyteller, weather, and the region's tension.
- **Sickness:** several diseases and the Black Death (1348); quarantine, hospital, herbs and remedies.
- **Research:** a tech tree by era (`TECHS`); knowledge in heads and books; teaching; up to two projects at once.
- **Politics:** stability, political power, policies in five groups, village spirits, a leader, ideologies, settlement tiers, leaving, strikes, mood breaks.
- **Merchants and quests:** barter with visiting traders; messengers who ask for goods, shelter or workers.
- **Gatherings and burials:** feasts and funerals; bodies, graves and burial styles by era.
- **Chronicle:** every notable moment in the voice of its era, with a summary of the run.
- **Interface:** one UI kit (`THEME`, ui-kit.js), top and bottom bars, panels with tabs, alerts, banners, hints, help, settings, 3 UI sizes, sounds, own fonts, PNG sprites, dev tools (`).
- **Saving:** 5 named slots and 3 rotating autosaves in the browser; older saves are upgraded.

## How the code is organized

Small files in `js/`, big data tables in `js/data/`, no build tools. `index.html` loads them with `<script>` tags, so **the order matters**: a file can only use things from files loaded above it, and `main.js` comes last. The files share their names with each other.

The colony scene and the UI scene are each one big class whose methods live in several files (`Object.assign(ColonyScene.prototype, { ... })`, the same for `UIScene`). A method defined twice silently replaces the first, so search for a name in `js/` before adding it.

**CODE-MAP.md lists what every file owns.** When a file is added, split or gets a new task, update it there. (Code comments that point to DESIGN.md for the files mean CODE-MAP.md; for the IndexedDB to-do, LATER.md.)

## What I want to build next

**High priority: clean-up and known risks.** These come before new features. When a new feature touches one of them, fix it in the same step.
1. **Old saves must still load.** `SAVE_VERSION` is 59. When the save format changes, raise it and add a step to `SAVE_MIGRATIONS` (`save-migrations.js`); new fields also get a default when missing. Check that an older save still loads after each save change.
2. **Events over the years.** History still has long gaps (the user's choice whether to fill them; list in LATER.md). Some texts may still sound medieval in other eras: check them when adding events.
3. **Combat is pulling focus.** Combat step 6 (war, invasion, battle) is **paused**. Raids are the only combat until the core loop is done.
4. **Big villages** run well (50 villagers at 10× speed: about 85 fps). Still slow-ish if needed later: `drawMap()` redraws everything on any change.
5. **Interactions between features.** Check them again when a new system arrives.
6. **Testing is syntax only.** Keep steps small and say what to test.
7. **Large files.** Split a file by topic when it passes about 800 lines: move the code unchanged and keep the `Object.assign` pattern. Over it now (27 Dec 2026): settings.js (1,838), combat.js (887), dev-panel.js (811), ui-scene.js (806).

**Roadmap** (the user's order, 2026-12-22), one step at a time. Ask about the choices before 2, 3 and 4 each start.
1. **Animals.** Hunting and livestock part A are done.
   - Livestock, part B: **paused** (2026-12-22): wait for the user, then plan it first. Raiders and events that drive animals off or kill them (armies, cattle plague), manure for fallow fields.
   - Horses: bought and sold with merchants, demanded by armies in events (no plowing, pack horses or riding).
2. **Natural disasters:** flood, earthquake, drought, storm (spreading fire exists: `blaze.js`); mostly more events.
3. **Religion:** spirits, then shrines, churches and schisms; leans on stability and burials. Shrines, churches, services, Pious and burials exist; new are the beliefs and the splits.
4. **Neighbouring settlements:** trade, alliance, fear, on top of merchants, power and "villagers away".

**Uprising** (the last step of Politics): rebels fight the loyal villagers. It waits until combat is unpaused.

**Everything else** is in LATER.md. None of it is picked; ask before starting one.

## Decision log

**World and history**
- **Six continents, no sub-regions** (2026-12-10), each one typical land: Europe = France, Asia = northern China, Africa = the Sahel, North America = the eastern woodlands, South America = an Andean valley, Oceania = a Pacific island. No Antarctica: no one lived there and nothing grows there.
- **Five eras that follow the calendar** (2026-12-07): Prehistory, Classical (from 600 BC), Middle Ages (476), Early Modern (1500), Modern (1789), starting in 2000 BC, 100 AD, 1345, 1600 and 1850. The era picked only sets the founding year. Dates, names and raiders belong to place + era, and every founding year falls in its own era on every continent. Middle Ages is the default.
- **History for every continent** (2026-12-15): real dates; full effects where an event really hit that land, news where it didn't, nothing where no news could reach. French history is Europe-only. Africa gets the Sahel's own history (Mali's decline, Ségou, the Fulani jihad) instead of Great Zimbabwe, the Ashanti and the Zulu. The Norse voyage takes villagers in Europe and North America (the user's choice, a gameplay guess).
- **Documented history is kept apart from gameplay guesses.** No bad harvest is scheduled for 1345 (there is no French record of one). The Black Death has one fixed date (Summer 5, 1348), never earlier. Dated national headlines stay; random war effects about 1–2 times a game are fine.
- **A farming year for each place** (2026-12-22): the calendar and its season names stay the same everywhere, because dated history needs them; `climate` says what a season means there. A new village starts when the sowing begins. Crops that can't ripen in time aren't sown. Feast days keep their real dates.
- **Storyteller** (2026-12-15): picked at the start; it only changes *random* bad events (raids, outbreaks, dues, bad weather). Dated history, yearly events and war news stay as written. Steady = the chances as written (old saves load as Steady).
- **Villagers away** (2026-12-15): they come back, die away or stay; captives and families who leave for new land are gone for good. They count toward `MAX_VILLAGERS`, keep their partner and take their knowledge along. At least `AWAY.keepHome` grown-ups stay. Usually the player chooses first (send them, pay, refuse and face a raid, or spend power).

**Villagers and work**
- **Houses are rooms made from walls and doors.** **Ages are real** calendar years (grown up at 14).
- **Knowledge lives in heads and books**, not in the village. A village starts knowing what was common before its founding year; newcomers bring back lost *common* knowledge on purpose.
- **Farming:** field zones, no watering, berries once a year, no weeding job. Grain can be eaten or baked. Seed is never eaten without the player's decision ("Eat the seed grain", only in famine).
- **Jobs** (2026-12-21): a grid with Main / Helps / – (not RimWorld's numbers). The calling is the villager's own; the player can't change it. Politics sets limits and costs, but a Hamlet is free. "–" means "not their job": idle villagers still cover it, slowly, when nobody able has it. Jobs never block the player's own orders.
- **Rooms with a use** need their zone and furniture; teaching and tending still work anywhere without them.
- **Livestock:** a new village starts with a few and buys more; pasture tiles per animal; in winter they eat from the stores.
- **No free-time need** (2026-12-22): it would slow all work and be a fifth bar to balance ("avoid" list in LATER.md).
- **Drafted and sick:** falling sick undrafts a villager, but the player may draft them again. **Fleeing children** run faster than raiders; otherwise they walk normally.
- **Iron veins** at a hill's edge are visible, and mined without Smithing.

**Politics**
- **Mood feeds stability** (2026-12-11): work speed comes from stability only (not counted twice); mood still decides couples and children. "Work" as a cause means overwork. A revolt is a strike first, an armed uprising later.
- **Policies:** one always in force per group; no separate one-off decisions (folded in, 2026-12-17).
- **Pious comes from services only** (2026-12-27): Day of Rest was merged into Holy Days, which makes services count double and no longer makes a village Pious by itself.
- **Leader and ideologies** (2026-12-16): leader traits have their own table; the succession follows the era or ideology, and the player picks when there's a choice. Support for ideologies grows over time (not adopted at once, not several at once).
- **Burials:** a graveyard zone, styles by era (a pyre costs wood), and bodies for raiders too.

**Look and text**
- **Art palette: Resurrect 64** (2026-12-12), for sprites, tiles, UI and villagers; the colourblind palette (Okabe–Ito) stays as it is, and each place's second ground shade is 7% darker, off-palette, for the checkerboard. Sprites are 32 × 32 (`TILE_SIZE`).
- **UI:** a close X on every panel, sort and filter buttons, tabs in big panels, Build and Actions in groups; A–Z order only in the dev tools; layouts fit every UI size, with no scale slider; no extra buttons for actions that only have a key.
- **Order never changes in game data** (`EVENTS`, `ITEM_ORDER`, `colony.villagers`, `BUILDABLE`, `ACTIONS`, `CROPS`): only copies made for display are sorted.
- **Effects are told in story words**, without numbers; the rules are in the tooltip. A stockpile tile's hover shows only its own stack. The chronicle has one voice per era.

**Keys that must never change** (saves keep them as text): place keys (`europe`, `asia`...; the old `france` loads as `europe`), era keys (`medieval` and the rest of `ERAS`), every `EVENTS` key (one-off events done, banners on screen, effects), the keys of `EFFECTS`, `SPIRITS`, `POLICIES`, `TECHS`, `ITEMS`, `CROPS`, `ANIMALS`, `LIVESTOCK` (no key of `ANIMALS` or `ITEMS` either), `ACTIONS`, `DISEASES`, `MOOD_CAUSES`, `TRAITS`, `TRADES`, `LEADER_TRAITS`, `IDEOLOGIES`, `SETTLEMENT.tiers`, `CHRONICLE.kinds`, `ZONES`, `QUESTS`, `STOCK_KINDS`, and each tile's save `letter` in `TILES`. Renaming one means a step in `SAVE_MIGRATIONS`; otherwise the loader drops what it doesn't know.

## Rules for working on this game

- Keep it simple.
- **Never add or split major content without asking first** (new places, regions, eras, big event chains, new systems). For a real design choice, ask with a recommended option, then build exactly what was chosen.
- Add one feature at a time. Stop after each feature so I can try it before moving on.
- Explain each step in plain language. I'm a beginner. Always tell me how to run and test the new feature.
- **Clean-up passes.** Every few features, stop and check how new and old features work together. Work through the High priority list first.
- **Dev tools with new features.** When a new feature would be easier to test with a shortcut (spawn, set a state, jump a date, trigger an event), add or update it in `dev-tools.js` (and its button in `dev-panel.js`) in the same step, and say in the final message what was added. Features that need no testing help skip this.
- **Dev tool rework reminder.** When a finished feature's step number in HISTORY.md ends in 0 or 5, add this line to the final message: "Reminder: you can ask for a whole dev tool rework when you want one." Don't start a rework unless the user asks.
- When a feature is finished, add a short entry to HISTORY.md (and update this file only if the summary or plans change).
- Testing by Claude: only a quick syntax check and the existing quick tests. No browser runs or screenshots unless I say something didn't work. I test in the game myself.
- Save to GitHub (commit and push) only when I ask. First check that no test values were left in (`DAY_LENGTH` should be `60000`).
- **Check the existing systems before building a new one.** Reuse what's there instead of making a parallel system: any damage goes through `hurt()`, any announcement through `showEvent()`, any new villager job through `JOBS` and `startJob`/`finishJob`, anything village-wide through `villageFactor()`, anything shown on screen through the registry and `listen()`. New colony methods go into the file that owns that area (CODE-MAP.md).
- **Text on screen is in title case** (labels, buttons, tooltips, status, alerts, dev tools), done by itself when it's drawn (`title-case.js`). A full sentence ends in a period, and then stays as written; a label has none. Stories (banners, hints, the chronicle) and names the player types are `plain: true`.
- **Game texts are plain, with some flavour:** say what happened in ordinary sentences. No quotable last lines, no villagers reacting on cue, no "Terrible news:" openings, no stock phrases that come back in every event. British spelling.
- **Build for growth (scalability).** Assume more of the same kind will come later (more items, buildings, plants, jobs, events). Put the kinds in one table in `settings.js` (or, for a big table, its own file in `js/data/`) and write the code to loop over it, so adding one more is a new line in the table, not new code in many files. If saving effort means taking a shortcut that doesn't scale, say so plainly and add it to LATER.md.
- **Every new feature must support saving.** Any new game state goes into `makeSaveData()` and is put back when a game is loaded. Saves hold plain data only (numbers, text, true/false, lists, simple objects), never Phaser objects. Anything that points at something else is saved as an ID (a villager's `id`, a tile's x and y). If the save format changes, raise `SAVE_VERSION` and add a step to `SAVE_MIGRATIONS` in `save-migrations.js` that upgrades older saves.
