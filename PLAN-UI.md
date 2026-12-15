# UI overhaul

## Context
The UI has grown one panel at a time, and each file styles its own buttons. The grey button colour is typed 16 times in 10 files, and font sizes about 105 times. Every layout number was set for 800×576, so the Small and Smaller UI sizes don't use their extra room. The review found real bugs:
- Over a wide panel, the mouse wheel scrolls the villager list underneath it.
- The info window can run off the bottom of the screen.
- The Politics panel drops any lines past its pre-made rows.
- The Controls page overflows once there are 22 controls.
- Chronicle entries are cut at 92 characters, with no way to read the rest.

The user asked for:
- a review of all the UI, using screenshots
- more buttons on the panels: a close X, sort and filter buttons, tabs in big panels
- the dev tools in alphabetical order
- Build and Actions grouped by type, each group opening only when its button is clicked
- a UI made for scaling and future changes: one theme and shared makers, a layout that fits every UI size

This follows the project rules: one step at a time, stopping after each step so the user can test.

## Decisions taken (user answers)
- **Buttons:** a close X on every panel; sort and filter buttons; tabs in big panels. No extra buttons for actions that only have a key.
- **Alphabetical:** dev tools only. Build and Actions are grouped instead.
- **Scaling:** "layout fits any size". No separate UI-scale slider.
- **Screenshots:** the tool stays in `tools/`. After this overhaul, CLAUDE.md's "no screenshots unless asked" applies again.

## Shared rules for every step
- **Order never changes in game data:**
  - `EVENTS` key order, because `checkEvents` and `after` depend on it.
  - `ITEM_ORDER`, which sets stockpile priority.
  - `colony.villagers`, which is the saved order and what the number keys use.
  - `BUILDABLE`, `ACTIONS` and `CROPS`.
  
  Sorting only ever happens on a copy made for display.
- **Order kept on screen:** anything in time or step order (Timeline, Chronicle, seasons, speeds, eras, scales like Full→Starving), and dev-tool rows whose position carries meaning (headings, `{column}`, notes).
- **Splitting files:** a file that passes about 800 lines is split, with code moved unchanged and the `Object.assign` pattern kept.
- **After each step:**
  - `node --check` on the changed files.
  - Screenshots of the affected screens at all 3 sizes, which I look at and fix.
  - A short HISTORY.md entry, and the DESIGN.md file table and summary updated.
  - Then stop.

---

## Step 1: Screenshot tool and the review (done)
**Game side:** new file `js/shots.js`, loaded right after `options.js` and before `settings.js`, because the size must be set before `VIEW_WIDTH` is computed.
- It reads `?shot=NAME&size=normal|small|smaller&seed=N&villagers=N` from the URL. Without `shot`, nothing changes.
- **In shot mode, for that one page load and nothing stored:**
  - sets `options.uiSize`
  - turns hints off and the volume to 0
  - seeds `Math.random` (mulberry32), so the map is the same every time and before/after pictures compare
- **Hooks in existing code:**
  - `loadSounds` (sound.js) does nothing in shot mode, so headless Chrome can't hang on audio. `playSound` already ignores missing sounds.
  - `StartScene.create` calls `startGame()` at once unless the shot name is `start…`.
  - `UIScene.create` ends with `runShot(this)`.
- **`runShot` names are generic:**
  - `PANEL` and `PANEL:Tab`, through `togglePanel` and the panel's tab
  - `dev:Tab`, `menu:page`, `info:Tab`
  - `banner`, which runs the peddler event
  - `villagers=N`, which calls `devAddVillagers`

**Tool:** `tools/screenshots.js` (Node 18, no installs) and `screenshots.bat`.
- It finds Chrome (or Edge) in the usual places, or through `%CHROME%`.
- For each shot × size it runs:
  `chrome --headless=new --hide-scrollbars --window-size=W,H --user-data-dir=<temp> --virtual-time-budget=6000 --screenshot=… "file:///…/index.html?shot=…"`
  - It runs 4 at a time.
  - The output goes to `screenshots/<size>/<name>.png`. `screenshots/` is added to `.gitignore`.
- **Arguments:** shot names (default: all), `--size normal|small|smaller|all`, `--out DIR`.
- **The shot list is a table at the top of the tool:** start, start:settings, colony, every bottom-bar panel and its tabs/groups, info and its tabs, menu pages, banner, and every dev tab.
- **If virtual time doesn't drive Phaser's frames:** fall back to `--timeout`. If that still fails, ask before adding `puppeteer-core`.

**Review:** I take "before" pictures of everything at all 3 sizes and look at each one. My final message gives the list of problems found (the bugs from the Context, plus anything the pictures show). Those feed into steps 2–7.

## Step 2: UI kit, and the in-game UI moved onto it (done)
**New `js/ui-kit.js`,** loaded after `options.js`/`shots.js` and before `settings-menu.js`, so the start screen and the Settings page can use it too. It holds:
- **`THEME`:** fonts (Arial; Georgia for titles), named sizes (tiny 11, small 12, body 13, big 14, heading 15, title 24), named colours, button paddings (small, normal, big) and gaps.
  - Named colours: panel `0x2e222f`, edge `0x7f708a`, text, soft `#c7dcd0`, dim `#9babb2`, title/picked `#f9c22b`, button `#625565`, locked `#3e3546`/`#7f708a`, drafted `#b33831`, winter `#8fd3ff`.
  - Meaningful colours stay in `COLORS`/`PALETTES` (options.js).
- **Global helpers that take the scene as their first argument:**
  - `uiStyle(kind, extra)` and `uiText(scene, x, y, text, kind, extra)`
  - `uiButton(scene, x, y, label, onClick, {size, width, align})`. It keeps `useHandCursor`, because `clickSounds` needs it.
  - `paintButton(btn, 'normal'|'picked'|'locked'|'danger')`, which replaces the 5 hand-written highlight copies and fixes the colours that don't match.
  - `layoutFlow(items, {x, y, width, gap})`, a wrapping row that returns its height. It replaces 6 copies.
  - `uiTabs(scene, container, x, y, labels, onPick)`, which returns `{buttons, select(i), height}`.
  - `uiCloseButton(...)`.
  - `uiWindow(scene, {width, height, title, onClose})`: a box, title and optional X, with `resize`. It replaces the banner, menu, start modals and info-window frames.
  - `rectContains(rect, x, y)`, which replaces 6 copies.
  - `scrollLabel(first, shown, total)`, which replaces 3 copies.
  - `fitText`, moved here from ui-scene.js.

**Panel registry (bottom-bar.js):**
- A `BOTTOM_PANELS` table in bar order, with entries like `{ key, label, hotkey, make, refresh, mode: {flag, set} }`.
- It replaces the hard-coded button list, the `panels` map, the four copied mode listeners and `togglePanel` branches, and the refresh calls in `setOpenPanel`.
- Bar buttons get a tooltip with their key.

**Wheel targets:**
- `addWheelTarget(isOver, scroll, priority)` replaces the `isOverX` chain (ui-scene.js:84-96) and `wheelScrollsHere`.
- An open panel comes before the villager list, which fixes the scroll-under bug.

**Close X:**
- `makePanelFrame` puts a `uiCloseButton` in every panel's top-right corner. It calls `togglePanel(key)`, so a mode panel also leaves its mode.
- The dev panel and the info window use the same X.

**Fits every size:**
- **Panel widths** come from `VIEW_WIDTH`. A new helper `panelArea()` gives the room left of the villager list and the full width.
- **Wide panels** (Villagers, Chronicle, Research) draw above the villager list.
- **The Villagers table and Chronicle** count their rows from the height they have, so Small and Smaller show more.
- **Chronicle text** is cut to the measured width (`fitText`), and hovering a row shows the full entry in a tooltip.
- **The info window** stays inside the screen.

**Small fixes found in review:**
- The effects card uses `COLORS.warning`.
- The info window reads `COLORS.good`/`bad` each time it fills, so the colourblind palette applies in game.
- One shared `villagerStatusText(v)` for the list and the table: today one adds "(sick)" and the other doesn't.
- `this.panel` is renamed `this.villagerListArea`, because it is too easily confused with `this.panels`.
- Tooltips on the draft hand and the food/health bars.

**Moved onto the kit:**
- ui-scene.js, top-bar.js, bottom-bar.js, villager-info.js, chronicle-window.js, politics-window.js, research-window.js, alerts.js, hints.js. Layouts stay as they are, apart from the fixes above.
- **Split:** the Villagers table moves out of bottom-bar.js into a new `villagers-window.js`, so bottom-bar.js has room for step 4.

**Test:** every panel opens and closes (button, key, X, Esc); the wheel over a wide panel scrolls that panel; colourblind colours work in the info window. Compare before/after pictures at all 3 sizes.

## Step 3: Menus and start screen on the kit (done)
- pause-menu.js, settings-menu.js and start-scene.js use `uiButton`, `uiWindow` and `paintButton`. This removes 3 near-copies of the centred button and makes the "picked" colour the same everywhere.
- **Positions are computed from lists**, instead of `y+80…y+320` and `top + rowH*n + 16`.
- **Start screen place/era rows wrap** (`layoutFlow`), so more places or eras still fit.
- **The Controls page fits any height:** when `CONTROLS` is taller than the screen, it scrolls with the wheel, through the same wheel targets.
- **Test:** start screen, Settings (start screen and Esc), Load, Controls (H), Quit, at all 3 sizes.

## Step 4: Build and Actions in groups (done)
**Data:**
- `BUILD_GROUPS` in data/tiles.js, with `group` on each `build`:
  - Structure: Wall, Stone wall, Door
  - Furniture: Bed, Hearth
  - Production: Research table, Workbench, Mill, Oven
- `ACTION_GROUPS` in settings.js, with `group` on each action:
  - Plants: Chop trees, Harvest berries, Clear bushes, Plant tree
  - Mining: Mine rocks
- An entry with no group goes into an "Other" group by itself. A new group is one line in the table.

**Panel:**
- One button per group. Clicking a group shows its choices underneath; clicking it again hides them. Only one group is open at a time.
- The group holding the current pick is marked, so B followed by a drag still builds a wall by default.
- The header line says what's picked ("Wall · 5 wood").
- A grey line explains the drag: "Left-drag: place · Right-drag: remove". Actions gets one too.
- Actions buttons get tooltips, like Build.

**Keys:** 1–9 in build mode pick the n-th building in menu order (groups, then items) and open its group. `BUILDABLE` stays as it is; a display list made from the groups is used. The CONTROLS text is updated to match.

**Test:** open Build: only the group buttons show. Click Production: Mill and Oven appear; Mill and Oven are greyed until Milling is learned. Press 3, then drag. Do the same in Actions.

## Step 5: Tabs in big panels (done)
- **Politics** gets three tabs:
  - Overview: stability, its causes, power and its causes
  - Policies
  - Decisions: why a decision can't be taken now shows as a tooltip on its greyed button
  - Each tab is one column, so the panel fits left of the villager list (516 px at Normal). A tab that is too long scrolls, which fixes the lines being dropped.
- **Stockpile** gets three tabs:
  - Areas: draw/remove stockpile and graveyard
  - Stock targets: the −/+ buttons
  - In stock: every item and its amount. This is new, and step 6 adds sorting to it.
  - Stockpile mode stays on whatever tab is showing.
- **Villager info window:** a `tab` field on each `VILLAGER_INFO` entry (settings.js) gives three tabs:
  - Overview: About, Doing, Needs, Health, Carrying
  - Home & mood: Home, Mood
  - Knows
  - This keeps the window short enough to fit on screen.
- **Test:** every tab of the three panels at all 3 sizes; enact a policy; set a stock target; switch info tabs while following a villager.

## Step 6: Sort and filter buttons (done)
- **Villagers table:**
  - The column headings (#, Name, Doing, Food, Health) become sort buttons. Click once for up, again for down, shown with ▲ or ▼.
  - Filter buttons along the top: All, Adults, Children, Drafted, Sick or hurt. They come from a small `VILLAGER_FILTERS` table.
  - Sorting works on a display copy. The number in "3 Ada" is still the villager's number key.
- **Chronicle:**
  - Filter buttons from a new `CHRONICLE.kinds` table (settings.js): All, Events, People, Village, Buildings, Burials, Knowledge.
  - A Newest/Oldest toggle.
  - `addChronicle(title, text, kind)` and `showEvent(..., kind)` take an optional kind, default `event`. Only the non-event callers pass one: family.js, health.js, villagers.js, politics.js, research.js, burial.js, and chronicle.js `noteBuilt`.
  - **Save:** `SAVE_VERSION` 18. A migration step gives old entries `kind: 'event'`, and a missing kind defaults to `event` too.
- **Stockpile "In stock" tab:** sort by Name or Amount.
- **Test:** sort and filter with about 20 villagers (dev Add 10); Chronicle filters; load an old save: its Chronicle shows under Events.

## Step 7: Dev tools, alphabetized and split (done)
- **Split** dev-tools.js (1170 lines):
  - `dev-tools.js` keeps the colony cheat methods (about 495 lines).
  - A new `dev-panel.js` gets the UIScene panel, `devTabs` and `drawDevRows` (about 680 lines), using the kit (`uiButton`, `uiTabs`, `uiCloseButton`).
- **Alphabetical:**
  - **Tabs:** Effects, Events, Politics, Research, Stock, Time, Timeline, Village, World. This sorts the `names` array (dev-tools.js:542). The panel reopens on the last tab used.
  - **Inside the tabs,** sorted on copies: the yearly and random event lists; effects; stock items by name; diseases, with Cure all last; policies; memories, with Clear last.
  - **Unchanged:** the Timeline stays in date order, rows keep their places, and the buttons of a scale stay in order.
- **DESIGN.md:** fix the dev-tab list, which says 8 tabs; there are 9, including Politics.
- **Test:** open dev tools (`): the tabs are A–Z; the Events, Effects and Stock lists are A–Z; Run, Start and +10 still work.

---

## Files
- **New:**
  - `js/shots.js`, `js/ui-kit.js`, `js/villagers-window.js`, `js/dev-panel.js`
  - `tools/screenshots.js`, `screenshots.bat`
- **Changed most:**
  - `js/bottom-bar.js`, `js/ui-scene.js`, `js/top-bar.js`, `js/villager-info.js`
  - `js/politics-window.js`, `js/chronicle-window.js`, `js/research-window.js`
  - `js/pause-menu.js`, `js/settings-menu.js`, `js/start-scene.js`, `js/dev-tools.js`
- **Smaller changes:**
  - `js/input.js` (number keys), `js/sound.js`
  - `js/data/tiles.js`, `js/settings.js` (groups, `VILLAGER_INFO` tabs, `CHRONICLE.kinds`)
  - `js/chronicle.js`, `js/calendar.js`, `js/save.js` (v18)
  - `index.html` (script order), `.gitignore`, `DESIGN.md`, `HISTORY.md`
- **Reused, not rewritten:**
  - `makePanelFrame`/`setPanelHeight` and `makeChoiceButtons`/`highlightChoice` (bottom-bar.js), now built on the kit
  - `addTooltip`/`placeNearPointer` (ui-scene.js), `listen()` and the registry, `drawDevRows`, `makeSettingsPage`, `makeLoadList`, `clickSounds`, `devAddVillagers`

## Verification (each step)
1. `node --check` on every changed `.js` file.
2. `node tools/screenshots.js <shots for this step> --size all`. I look at every picture: nothing cut off, overlapping or off screen, at 800×576, 1000×720 and 1200×864.
3. Step 6 only: load an older save (version 17). The game loads, and the Chronicle shows the old entries under Events.
4. The final message says how to run and test the step. The user plays it in the browser before the next step starts.
