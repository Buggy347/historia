# Historia: history of what's built

Every step, in the order it was built, with what it does and how to test it. (DESIGN.md has the short version.)

**Step 1: the map and wandering villagers** (done)

- A map of 25 × 18 square tiles: grass, with trees scattered randomly. The layout is different every time you load the page.
- Three villagers drawn as colored circles: **Ada** (red), **Bram** (blue) and **Cora** (yellow).
- Each villager wanders on their own, pausing and then stepping one tile at a time. They never walk onto trees or off the edge of the map.
- Clicking a villager shows their name and a white ring that follow them around. Clicking the grass hides them.

**Step 2: send a villager to a tile** (done)

- Left-click a villager to select them, then **right-click** a grass tile to send them there.
- They find the shortest way around the trees and walk there a bit faster than when wandering.
- A ring in the villager's color marks where they're going. It disappears when they arrive, and they go back to wandering.
- Right-clicking a tree, or a spot that's walled in by trees, does nothing.
- To test: select Ada, right-click far away behind some trees, and watch her walk around them. Then send Bram and Cora somewhere too. They all walk at the same time.

**Step 3: chop trees for wood** (done)

- Left-click a villager, then **right-click a tree**. They walk to the closest side of the tree and start chopping.
- A small bar above the tree fills up over 3 seconds. Then the tree disappears (it becomes grass) and **Wood** at the top-left goes up by 5.
- A ring in the villager's color marks the tree they're chopping. Afterwards they go back to wandering.
- Giving a new order while they're chopping stops the chop, and the tree stays.
- If two villagers chop the same tree, you only get the wood once.
- *Changed in step 19: the wood is now carried to the stockpile first, and only counts once it's there.*
- To test: select Ada, right-click a tree, and watch Wood go from 0 to 5. Then right-click another tree and, while she's chopping, right-click some grass. She should stop and walk away, leaving the tree standing.

**Step 4: hunger and berry bushes** (done)

- The map now has **berry bushes** (green with red berries) on about 4% of tiles. Like trees, villagers walk around them.
- Every villager has **food** that goes from full to empty over about 3 minutes. Each one starts a bit differently full.
- Select a villager to see their **food bar** just below them: green when fed, yellow when hungry (below 30%, when they go to eat), red when nearly starving (below 10%).
- **Right-click a bush** with a villager selected. They walk next to it, eat for 2 seconds (a bar fills above the bush), the bush disappears, and their food bar is full again.
- What happens at empty: see step 9 (starving). (Eaten bushes grow their berries back: see step 6.)
- *Changed in step 7: right-clicking a bush now harvests it for the stockpile instead of eating it.*
- To test: select a villager and watch their food bar shrink slowly. Then right-click a bush and watch the bar jump back to full when they finish eating.

**Step 5: bigger map with a camera** (done)

- The map is now **80 × 60 tiles** (it was 25 × 18). The game window shows one part of it at a time, like a camera.
- **Arrow keys or W A S D** move the camera. The **mouse wheel** zooms in and out. The camera stops at the edges of the map.
- The villagers start near the middle of the map, and so does the camera.
- The counters (top-left) and a short controls reminder (bottom-left) stay in place on screen while the camera moves. *(Since step 25 the controls are in the pause menu instead.)*
- To test: move the camera all the way to each edge, zoom in and out, then right-click a tree while zoomed and check the villager goes to the right tree.

**Step 6: berries grow back** (done)

- When a villager eats from a bush, the bush stays but its berries are gone (it's drawn plain green, with no red dots). It still blocks walking.
- After a random wait between 30 and 90 seconds, the berries grow back and the bush can be eaten from again. (Since step 23 the wait is a plain countdown, so it's saved too.)
- Right-clicking a bush with no berries does nothing.
- To test: have a villager eat from a bush and watch the red dots disappear. Then wait up to 90 seconds and the dots come back. (To test faster, make `REGROW_MIN_TIME` and `REGROW_MAX_TIME` smaller at the top of `main.js`.)

**Step 7: food stockpile and harvesting** (done; step 1 of the food plan)

- A 3 × 3 **stockpile** area in the middle of the map, drawn tan with a brown border and labelled "Stockpile". *(Since step 33 you can grow it, and add more areas, yourself.)* It's always clear of trees and bushes, and villagers can walk on it.
- **Right-click a berry bush** with a villager selected: they walk next to it and *harvest* it (2 seconds). The bush loses its berries (they grow back later, as in step 6), and the villager now **carries 5 berries**, shown as a small red dot next to them.
- A villager carrying berries walks to the stockpile **on their own** and drops them off. **Food** (top-left, under Wood) goes up by 5.
- If you give a carrying villager another order, they do that first and deliver the berries afterwards.
- To test: select a villager, right-click a bush, and watch them pick it, walk to the stockpile with the red dot, and Food go from 0 to 5.

**Step 8: eating from the stockpile** (done; step 2 of the food plan)

- When a villager's food drops below 30%, their food bar turns yellow and they walk to the stockpile **on their own**, but only if there's stored food.
- At the stockpile they eat for 2 seconds (a small bar fills above them). A meal uses **5 stored food** and fills their food bar back to full.
- **If the stockpile is empty, they go hungry** and keep wandering, so the player has to keep it stocked by ordering harvests.
- Player orders come first. Delivering carried berries comes before eating.
- To test: harvest a few bushes so Food is 10 or more. Then wait (up to about 2 minutes) until a villager's food bar turns yellow. Within a few seconds they should walk to the stockpile, eat, and Food goes down by 5. (To test faster, make `HUNGER_DRAIN_TIME` smaller at the top of `main.js`.)

**Step 9: starving** (done)

- When a villager's food reaches 0, they're **starving**: they walk and work (chop, harvest) at **half speed**.
- A starving villager gets a **red outline**, so you can spot them without clicking. When selected, their name shows **"(starving)"**.
- Eating is *not* slowed down, and one meal makes them completely normal again.
- Nobody dies from starving (yet).
- *Changed in step 22: starving now slowly lowers health, and at 0 health the villager dies.*
- To test: keep the stockpile empty and wait until a villager's food bar runs out. Their outline turns red, the name says "(starving)", and they move slowly. Then harvest a bush, and once they've eaten they're back to normal. (To test faster, make `HUNGER_DRAIN_TIME` smaller.)

**Step 10: villager panel and camera follow** (done; quality of life)

- A **panel in the top-right corner** with one row per villager: their color dot, name, a small food bar, and **what they're doing right now** (Wandering, Walking, Going to chop, Chopping, Going to harvest, Harvesting, Carrying berries, Going to eat, Eating). It says "(starving)" in red when they're starving.
- **Click a row** to select that villager. The camera smoothly slides over to them, and their row gets a white outline.
- **Click Follow** to lock the camera onto that villager, so it moves with them. The button turns yellow. Click it again, or press any camera key (arrows/WASD), to unlock.
- Clicks on the panel never give orders or deselect on the map underneath.
- To test: click each row and watch the camera slide to them. Click Follow on someone, give them an order far away, and watch the camera follow. Press an arrow key and the camera unlocks.

**Step 11: pause and speed controls** (done; quality of life)

- Four buttons at the **top-center: Pause, 1×, 2×, 3×**. The current speed is highlighted in yellow.
- **Space** pauses, and pressing it again resumes at the speed you had before.
- **While paused**, a "PAUSED" sign shows and the world freezes: villagers, hunger, jobs and berry regrowth all stop. The camera, selecting, the panel and giving orders still work, and orders are carried out when you resume.
- **At 2× or 3×**, everything in the world runs that much faster (walking, jobs, hunger, regrowth). The camera stays at normal speed.
- To test: press Space and check everything stops. Give an order while paused, then press Space again and watch it happen. Try 3× and watch the food bars drop three times as fast.

**Step 12: queue of orders** (done; quality of life)

- **Shift + right-click** adds an order to the end of the selected villager's **queue**, instead of replacing their current order. If they aren't busy with an order, they start it right away.
- **Plain right-click** works as before: it gives a new order straight away and **clears the queue**.
- Queued targets show on the map as **faded rings with numbers** (1 = next, 2 = after that…) in the villager's color.
- **Shift + right-click works as a toggle.** On a new spot it adds an order. On a **numbered ring** it **removes** that order, and the rest renumber. On the **spot they're working on right now** it **cancels** that order (a chop or harvest in progress stops, and the tree or bush stays), and they move on to the next queued order.
- Shift + right-clicks that can't be done (a picked bush, a blocked tile) are ignored, so the numbers always match the real tasks left.
- Each queued order is worked out when its turn comes. If its tree or bush has been used up by someone else in the meantime, or can't be reached, it's skipped.
- Queued orders come **before** delivering berries and eating. So queueing three bushes means: harvest all three, then carry 15 berries to the stockpile in one trip.
- The villager panel shows how many are waiting, for example "Harvesting +2".
- To test: select a villager, hold Shift and right-click three bushes. Watch the numbered rings, then watch them harvest each one in order and deliver 15 food at the end. Then queue a few more and Shift + right-click one of the rings: it disappears and the others renumber.

**Step 13: number keys to find villagers** (done; quality of life)

- Press **1**, **2** or **3** to select Ada, Bram or Cora. The camera smoothly slides over to them, the same as clicking their row in the panel.
- The panel rows now show the number in front of each name ("1 Ada", "2 Bram", "3 Cora"), so you can see which key is whose.
- The controls reminder (bottom-left) is now two lines and mentions the number keys.
- If more villagers are added later, keys 4 to 9 work for them automatically.
- To test: move the camera far away from everyone, then press 1, 2 and 3 in turn. Each time the camera should slide to that villager and their name, ring and food bar appear. Press 2, then right-click somewhere, and Bram should go there.

**Step 14: hover info** (done; quality of life)

- Point the mouse at the map and a **small label** next to it says what's there: **Grass**, **Tree**, **Berry bush**, **Berry bush (regrowing)**, or **Stockpile (Food: 15)**.
- Point at a villager and it shows their name and what they're doing, for example **"Ada: Chopping"** (plus "(starving)" if they are).
- A **thin white outline** marks the tile under the mouse, so you can see exactly which tile a right-click would hit.
- Near the right or bottom edge of the window the label flips to the other side of the mouse, so it never goes off screen.
- The label and outline hide over the panel and speed buttons, and when the mouse leaves the game.
- To test: move the mouse over a tree, a bush with berries, a picked bush, grass and the stockpile, and check each label. Hover over a villager while they walk around. Move the mouse onto the panel and the label should disappear.

**Step 15: start screen with place and era** (done; first big goal)

- The game now opens on a **start screen**: the title "HISTORIA", a row of **Place** buttons and a row of **Era** buttons. The chosen ones are yellow. Click **Start** to found the village. *(The button is now called **New game**, next to **Load saved game**.)*
- **Places** change the land:
  - **England**: green fields and woods (12% trees, 4% berry bushes, the same as before).
  - **Egypt**: sand, with few trees (3%) and few berry bushes (2%), so wood and food are scarce.
  - **Japan**: thick, dark green forests (20% trees, 4% bushes): lots of wood, but harder to walk around.
- **Eras**: Ancient (500 BC), Medieval (1200 AD), Early modern (1600 AD). For now the era is only shown. The calendar and historical events will use it later.
- During play, the choice is shown under Wood and Food, for example "Egypt · Ancient". (Since step 16, the year is shown in the calendar below it.)
- Hover info says "Sand" instead of "Grass" in Egypt.
- To start a new game with a different choice, reload the page.
- To test: pick Egypt and Ancient, click Start, and check the land is sandy with few trees and the label says "Egypt · Ancient". Reload, then try Japan (lots of dark trees) and England (like before). Check that orders, harvesting and eating still work.

**Step 16: calendar** (done)

- A **date** in the top-left, under the place and era, for example **"Spring, Day 3, 1200 AD"**.
- **One day lasts 1 minute** at normal speed. Each season has **10 days**, so a season lasts 10 minutes and a year 40 minutes. The seasons go Spring, Summer, Autumn, Winter, and then a new year starts.
- The village is founded on **Spring, Day 1** of the era's starting year: 500 BC, 1200 AD or 1600 AD.
- Years BC count down (500 BC, 499 BC…), and after 1 BC comes 1 AD (there was no year 0).
- Time follows the game speed: the calendar stops while paused and runs 2 or 3 times as fast at 2× and 3×.
- For now the seasons are **only shown**. They will get real effects later (for example berries not growing in winter).
- To test: start a game and watch the date go from Day 1 to Day 2 after a minute. Press 3× and a day passes every 20 seconds. Pause and the date stops. (To see seasons change quickly, make `DAY_LENGTH` smaller at the top of `main.js`, for example 2000 for 2-second days.)

**Step 17: winter (seasons that matter)** (done)

- **In winter, no berries grow back.** A bush picked in winter (or still waiting from autumn) stays empty until spring. In spring the berries come back after the usual random wait.
- Bushes that still have berries when winter starts **keep them**, so they can still be harvested in winter.
- Hover info shows **"Berry bush (waiting for spring)"** on a picked bush in winter.
- The date turns **light blue** in winter, as a reminder that nothing grows.
- So the stockpile has to carry the village through winter: harvest plenty in summer and autumn.
- To test: make `DAY_LENGTH` small at the top of `main.js` (for example 2000) to reach winter fast. In winter, harvest a bush and check it stays empty and the hover says "waiting for spring". When spring comes, it grows back within 30 to 90 seconds. Set `DAY_LENGTH` back to 60000 afterwards.

**Step 18: first historical event: the harvest** (done)

- On the **first day of every summer**, the year's harvest is decided: **good**, **normal** or **bad**. It lasts until the next summer. (The first spring is always normal.)
- It changes how many berries one bush gives when harvested: **8** in a good year, **5** in a normal year, **2** in a bad year (only **1** in Egypt).
- **The place decides the odds and the story:**
  - **England**: 25% good, 25% bad. A warm spring, or a cold wet summer that rots the berries.
  - **Egypt**: 30% good, 10% bad. It all depends on the Nile flood. Bad years are rare but very harsh.
  - **Japan**: 20% good, 30% bad. Typhoons can sweep the valley.
- **A banner** in the middle of the screen announces it, with the place's own message, and **the game pauses**. Click **OK** (or press Space, or pick a speed) to carry on.
- The current harvest is shown in the top-left, under the date: "Harvest: Good" in green, "Harvest: Bad" in red.
- To test: make `DAY_LENGTH` small (for example 2000) so summer comes in 20 seconds. The banner should appear on Summer, Day 1, and the game should pause. Click OK, harvest a bush, and check Food goes up by the number the banner said. Try each place to see their messages. Set `DAY_LENGTH` back to 60000 afterwards.

**Step 19: a stockpile you can see (and wood is carried too)** (done)

- **Wood is carried now**, just like berries. After chopping, the villager carries 5 wood (a small **brown square** next to them) to the stockpile, and **Wood** only goes up when they drop it off. A villager can carry berries and wood at the same time ("Carrying berries and wood").
- **Stored items are drawn on the stockpile** as simple shapes: **berry piles** (three red circles) and **logs** (two brown logs).
- Each stockpile tile holds **one stack of up to 10** of one item, with the number in its corner. For example, 25 food shows as stacks of 10, 10 and 5.
- **Food fills from the top-left, wood from the bottom-right**, so they stay apart. If the stockpile is full, the last stack of that item keeps growing (for example "34").
- When villagers eat, the food stacks shrink.
- The **Wood** and **Food** counters in the top-left show the same shapes as icons.
- The "Stockpile" label is now just above the stockpile, and hovering over it shows "Stockpile (Food: 15, Wood: 10)".
- To test: chop a tree and watch the villager carry the brown square to the stockpile. Wood goes up and logs appear in the bottom-right corner. Harvest a few bushes and watch the berry stacks fill from the top-left. Wait for a villager to eat and the food stack shrinks.

**Step 20: dev tools for testing** (done)

- Press **`** (the key under Esc) to open or close a **DEV TOOLS** panel on the left. It's hidden by default, so normal play looks the same.
- **Time**: **+1 day**, **Next season** (jumps to day 1 of the next season, so the summer harvest still happens), and **10×** speed (press 1×, 2× or 3× to go back).
- **Food / Wood**: **-10** and **+10** in the stockpile (never below 0).
- **Hunger**: **Full**, **Hungry** (25%) or **Starving** (0%), for the selected villager, or for everyone if nobody is selected.
- **Harvest**: force a **Good**, **Normal** or **Bad** harvest right now (with its banner).
- **Nature**: **Regrow all bushes** gives every picked bush its berries back at once.
- No more editing `DAY_LENGTH` and other numbers in `main.js` to test things: the older test instructions above still work, but the dev tools are quicker.
- To test: press `, click Next season twice to reach autumn, click +10 food and watch the stacks, select a villager and click Starving (red outline), then Full.

**Step 21: building wooden walls** (done)

- Press **B** for **build mode** (a blue sign at the top explains it; *since step 26 it's the Build panel in the bottom bar*). **Left-click or drag** on open ground to place **wall blueprints** (see-through blue squares). *(Since step 29, left-dragging makes a straight line.)* **Right-click or drag** removes them. **B** or **Esc** exits build mode.
- Blueprints can't go on the stockpile, trees, bushes or walls. In build mode, clicks don't select villagers or give orders.
- **Villagers build on their own.** A villager with nothing else to do takes the nearest free blueprint, if the stockpile has wood for it:
  1. **Fetching wood**: walks to the stockpile and takes 5 wood (the logs leave the stack, and the villager shows the brown square).
  2. **Going to build**: walks next to the blueprint.
  3. **Building**: 3 seconds, and the blueprint becomes a **wooden wall** (brown planks) that blocks walking, like a tree.
- Each wall costs **5 wood**. Without enough wood, blueprints just wait. Villagers don't set off for wood that another builder is already going to use.
- **Priorities**: player orders and the queue come first. Then finishing a wall they've started, delivering what they carry, eating when hungry, and only then new walls.
- Giving a builder an order, or removing their blueprint, makes them stop. The wood they carried goes back to the stockpile.
- Hover info says "Wall blueprint (needs 5 wood)" or "Wooden wall".
- Walls can't be taken down yet. *(Changed in step 24: they can now.)*
- To test: press B and drag a line of blueprints. With no wood, nothing happens. Press ` and click +10 wood: two villagers fetch logs and build two walls. Add more wood to finish the line. While someone is "Going to build", give them an order: they stop, and later bring the wood back.

**Step 22: health and death** (done)

- Every villager has **health** from 0 to 100. It's shown as a **pink bar** under the food bar, in the villager panel and under the selected villager on the map. Hover info says "(health 60%)" when it isn't full.
- Health stays full normally. **While a villager is starving, health drops**: from full to 0 in about **2 minutes** of starving (at 1×). **Once they've eaten, it slowly comes back**: from 0 to full in about **4 minutes**. Like hunger, it follows the game speed and stops while paused.
- **At 0 health the villager dies.** They're removed from the map and the panel, and a banner says, for example, **"Ada has died of starvation."** The game pauses until you click OK. Whatever they were carrying is lost, their orders are cleared, and their wall blueprint is freed for someone else.
- The panel renumbers the living villagers ("1 Bram", "2 Cora"), and the number keys follow the new numbers.
- **If the last villager dies**, the banner says "Your village is gone" with no OK button, and the game stays paused. Reload the page to start again.
- Everything that hurts a villager goes through one function, `hurt(villager, amount, cause)`. Starving uses it now, and a plague or a raid can use it later. The cause goes into the death message.
- **Dev tools**: a new **Health** row: **Full**, **Half**, **10%** and **0 (dies)**, for the selected villager or for everyone.
- To test: press `, select a villager and click Health **10%**, then Hunger **Starving**. Their pink bar shrinks, and after about 12 seconds (about 1 second at 10× speed) they die and the banner appears. Click OK: they're gone from the map and the panel, and the others are renumbered. For recovery: select someone, click Health **Half**, and watch the pink bar slowly fill (faster at 10×). For game over: with nobody selected, click **0 (dies)**.

**Step 23: save and load** (done)

- **Save** and **Load** buttons at the top, just left of the speed buttons. *(Since step 25 they're in the pause menu: press Esc.)* There's **one save slot**, kept in the browser's local storage, so it's still there after closing the page.
- **Save** shows a short "Game saved" note and doesn't pause the game.
- **Load** puts the whole village back the way it was saved. Then the game **pauses** with a "Game loaded" banner showing the date, and **OK** carries on at the speed you were playing at.
- The start screen has a **Load saved game** button, which is greyed out until there's a save.
- **What's saved:**
  - the place and era, and every tile of the map (trees, bushes, picked bushes, blueprints, walls)
  - how long each picked bush still has to wait before regrowing
  - stored food and wood, the date (down to the time of day), this year's harvest, and the game speed
  - every living villager: where they are, food, health, what they carry, their current order and path, their queued orders, and the wall they're building
  - who is selected or followed, and where the camera is
- **What isn't kept:** a job that was half done (chopping, harvesting, building or eating) starts its bar again from the beginning. Build mode and the dev panel start closed.
- Loading a save from a different version of the game is refused with a message instead of breaking.
- How it works: the save is **plain data only** (numbers, text, lists), never Phaser objects. Villagers have a permanent **ID number**, and anything that points at a villager uses that ID. Tiles are pointed at by their x and y. The code that decides *where* a save is kept is three small functions (`writeSaveText`, `readSaveText`, `hasSave`), so they can be changed to write a real file when the game becomes an .exe.
- To test: play for a bit (harvest, chop, queue a few orders, place blueprints, let a villager get hungry), then click **Save**. Change things (use the dev tools to add wood, skip a season), then click **Load**: everything should be back as it was, with the banner. Reload the page and click **Load saved game** on the start screen. After loading, press **B** and **Space** once each and check they toggle only once.

**Step 24: taking walls down** (done)

- In **build mode** (B), **right-click a finished wall** to mark it to be taken down. It gets a **red X** (blueprints are light blue, so you can tell them apart). Right-click a marked wall again to unmark it.
- **Right-drag** works too. If the drag starts on a marked wall it unmarks walls. Otherwise it marks walls (and removes blueprints, as before).
- A marked wall **still blocks walking** until it's actually gone.
- **An idle villager takes it down on their own:** they walk next to it ("Going to take down"), work for **2 seconds** ("Taking down"), and the wall becomes open ground. They get **3 wood back** (about half of the 5 it cost), which they carry to the stockpile like any other wood.
- Priorities: villagers do this after building walls, and only when they have nothing more important to do (orders, delivering, eating, building).
- If you unmark the wall or give the villager an order before they finish, the wall stays and someone else can take it on later.
- Hover info says "Wooden wall (marked to take down)". Marked walls are saved and loaded too.
- To test: press B, build a few walls (\` and +10 wood if needed), wait until they're built, then right-click one in build mode: a red X appears. Watch a villager walk over, the work bar fill for 2 seconds, the wall disappear, and the villager carry 3 wood to the stockpile (Wood goes up by 3). While a wall is still marked, check that villagers walk around it. Right-click a marked wall to unmark it.

**Step 25: pause menu** (done; part 1 of the UI cleanup)

- Press **Esc** (or click **≡ Menu** at the top, left of the speed buttons) to open the **pause menu**. The game pauses and the screen behind it goes dark. If build mode is on, Esc first just leaves build mode.
- The menu has **Resume**, **Save**, **Load**, **Controls** and **Quit to start screen**:
  - **Resume** (or Esc again) carries on at the speed you had. If you'd already paused with Space, it stays paused.
  - **Save** and **Load** work as before. They've moved here from the top bar.
  - **Controls** shows the list of all controls, with a Back button. The controls reminder that used to sit at the bottom-left of the screen is gone, so the screen is cleaner.
  - **Quit to start screen** asks first ("Anything you haven't saved will be lost"), then goes back to the start screen. From there you can start a new village or load your save.
- While the menu is open nothing else reacts: the map ignores clicks, Space doesn't unpause, and B doesn't toggle build mode.
- **Space** still pauses quickly without the menu.
- To test: press Esc, check the menu opens and everything has stopped. Press Space and B: nothing should happen. Press Esc again: the game carries on. Try Save, Load and Controls (then Back). Press B, then Esc: build mode ends, but no menu. Finally, Quit to start screen, then Load saved game, and check you're back where you saved.

**Step 26: bottom bar with Villagers and Build panels** (done; part 2 of the UI cleanup)

- A dark **bar along the bottom** of the screen with two buttons, **Villagers** and **Build** (*a third, **Gather**, was added in step 27*). Each opens its panel just above the bar. Click it again to close it. Only one panel is open at a time, and the open one's button is yellow.
- **Villagers panel**: a table with one row per villager.
  - The columns are: name, what they're doing (with "+2" if orders are queued, and "(starving)"), **food %** (in the food bar's color), **health %**, what they're **carrying** (for example "5 berries, 5 wood"), and **Find** and **Follow** buttons. Follow turns yellow while the camera follows them.
  - Click a row to select that villager and slide the camera to them.
  - The table updates live, and the panel shrinks when a villager dies.
- **Build panel**: opening it **is** build mode, and closing it ends build mode.
  - **B** and **Esc** open and close it too.
  - It shows the building you're placing (**Wall, 5 wood**, the only one for now), the **wood in stock**, and the click instructions.
  - The blue build-mode sign at the top is gone, so it no longer covers the villager list.
- Clicks on the bar or an open panel never reach the map.
- The camera can now scroll a little further down, so the bottom edge of the map shows above the bar instead of hiding behind it.
- To test: click **Villagers**, check the table and click Find and Follow, then click Villagers again to close it. Click **Build**: build mode turns on (place a few walls), then press Esc: the panel closes and build mode ends. Press **B**: the Build panel opens. Click **Villagers** while building: build mode ends and the Villagers panel opens instead. Scroll the camera to the bottom of the map: the last row shows above the bar.

**Step 27: mark trees and bushes (gather mode)** (done)

- A third button in the bottom bar, **Gather** (or press **G**), opens the Gather panel, and the open panel **is** gather mode, like Build:
  - **Left-drag a box** (like selecting files on a desktop): a see-through **yellow box** follows the mouse, and when you let go, every tree and berry bush inside it is **marked**. Marked tiles get a **yellow outline**. A simple click marks just that one tile.
  - **Right-drag a box** (it shows **red**) to unmark everything inside it.
  - **G** or **Esc** closes it. Gather mode and build mode never run at the same time: opening one closes the other.
  - The panel shows how much is marked, for example "Marked: 3 trees, 2 bushes".
- **Idle villagers chop and harvest marked trees and bushes by themselves**, with no orders needed. They take the nearest one nobody else is doing, use the normal chop or harvest job, and carry the wood or berries to the stockpile.
- **Each mark is used once:** when the tree is chopped or the bush harvested, the mark goes away. A picked bush can be marked too, and it's harvested once its berries have grown back.
- **Priorities:** orders, delivering and eating come first, then building and taking down walls, then gathering.
- Right-click orders still work as before. If you order someone to chop a marked tree, its mark goes away too.
- Hover info adds "(marked to chop)" or "(marked to harvest)". Marks are saved and loaded.
- To test: click **Gather** (or press G), drag a box around a few trees and bushes near the stockpile and let go, then press Esc. Without giving any orders, watch the villagers walk over, chop and harvest, and bring wood and berries to the stockpile. The yellow outlines disappear one by one. Try marking a picked bush: it's harvested after it regrows. Right-drag a box over some marks in gather mode to remove them.

**Step 28: Stop button for each villager** (done)

- Each villager has a **Stop** button: under **Follow** in the panel on the right, and as a column in the Villagers table (bottom bar).
- **Stop**: the villager drops everything (their current order, their queue, the job they're doing and the wall they were building) and **stands still** ("Stopped"). They don't pick up building, taking walls down or marked trees and bushes on their own while stopped. A job in progress stops, and the tree, bush or wall stays. Anything they carry stays with them, and gets delivered once they go again.
- While stopped, the button is a yellow **Go**. Click it to let them go back to their usual routine. A **right-click order** also lets them go: they do the order, then carry on as usual.
- **They still go and eat when they're hungry** (and there's food stored), so stopping someone never starves them by accident. After eating they stand still again.
- Who is stopped is saved and loaded.
- To test: mark a few trees in gather mode, then click **Stop** on one villager. They stop where they are ("Stopped"), while the others go chop. The button says **Go**. Click **Go**: they get back to work. Stop someone again and give them a right-click order: they do it, then go back to work. Try the Stop column in the Villagers table too. Stop someone, Save and Load: they're still stopped.

**Step 29: drag a line of walls** (done)

- In **build mode**, **left-drag** to plan a straight **line of walls**. The line goes across or up and down from where you pressed, whichever way you've dragged further.
- While you drag, a preview shows the line: **light blue** where a wall will be planned, **faint red** where the tile is blocked (a tree, bush, wall, existing blueprint or the stockpile), which is skipped. A label shows the total, for example **"8 walls · 40 wood"**.
- **When you let go**, the blueprints are placed, and idle villagers build them as before.
- A simple click still plans one wall. **Right-click / right-drag** works as before (remove plans, mark walls to take down). **Esc** in the middle of a drag cancels it.
- To test: press B (or click Build), hold the left button and drag across some open ground, and check the preview and the label. Let go: a row of blueprints appears. Drag up or down for a column. Drag across a tree: it's shown red and skipped. Start a drag and press Esc: nothing is placed. Add wood (\` then +10 wood) and watch the villagers build the line.

**Step 30: villagers look where they're going** (done)

- Every villager has **two little eyes** (white with dark pupils) on their circle, showing **which way they face**: up, down, left or right.
- **When they walk**, the eyes turn toward each step. **When they work** (chopping, harvesting, building, taking a wall down), they look at the tile they're working on.
- New villagers start facing down. Which way each villager faces is saved and loaded.
- To test: zoom in (mouse wheel) and watch a villager wander: the eyes follow each step. Order someone to chop a tree: while chopping they look at the tree. Save and Load: everyone still looks the same way.

**Step 31: newcomers ask to join** (done)

- On the **first day of spring, summer and autumn** (nobody travels in winter), if the stockpile holds at least **10 food per villager** (30 for 3 villagers, 40 for 4…) and the village has fewer than **6** villagers, **a traveler asks to join**.
- A banner pauses the game, for example "**Edda asks to join**", with two buttons: **Welcome** and **Turn away**. You have to pick one: Space, the speed buttons and the menu's Resume can't skip the question.
  - **Welcome**: they appear at a spot on the **edge of the map** and walk to the stockpile ("Arriving"). From then on they're a villager like any other: eating, gathering, building, orders, Stop, Follow, eyes.
  - **Turn away**: nothing changes. Someone may ask again next season if there's still enough food.
- Newcomers get a **name that fits the place** (England: Edda, Hugh, Maud…; Egypt: Ahmose, Nefret, Kha…; Japan: Haru, Kiku, Taro…) and their **own color** (purple, orange, teal, pink, white or brown). They arrive with food 80 and full health.
- The panel on the right and the Villagers table get a new row, and number keys **4–6** work for newcomers.
- **Banners now wait their turn.** If two things happen on the same day (like the summer harvest and a newcomer), the second banner shows after you've clicked OK on the first.
- Newcomers are saved like everyone else. (A question that's still open when you save isn't saved: the traveler just leaves.)
- **Dev tools**: a new **Village** row with a **Newcomer** button, which asks the question straight away (if the village isn't full).
- To test: press \`, click **Newcomer**, and try **Turn away** (nobody comes), then **Newcomer** and **Welcome**: the newcomer appears on the edge of the map and walks to the stockpile, and gets a row in the panel. Press 4 to find them. For the real rule: add food (+10 a few times, to 10 per villager), click **Next season**, and a traveler asks to join (on the first day of summer, after the harvest banner). Keep welcoming until there are 6: then nobody else asks.

**Step 32: doors** (done)

- The Build panel has two choices now: **Wall (5 wood)** and **Door (8 wood)**. Click one to pick it (the picked one is yellow). Placing works the same for both: click, or left-drag a line.
- **Villagers walk through doors**, so you can close off an area with walls and still get in and out.
- A door can go on **open ground** (a light blue plan with a door shape), or **on a finished wall**: the wall then gets a light blue door outline and still blocks until it's swapped. Because the wall is already there, swapping it for a door only needs **3 more wood** (8 − 5).
- Idle villagers build doors just like walls: fetch the wood from the stockpile, walk over, build for 3 seconds.
- In build mode, **right-click** removes door plans (a door planned on a wall goes back to being a plain wall), and marks a finished **door** to be taken down (red X). It can still be walked through until it's gone. Taking a door down gives back **4 wood**.
- The line label shows the cost, for example "4 doors · 27 wood" (a door on a wall counts only 3).
- Doors, door plans and marks are saved and loaded.
- Watch out: if you wall in the stockpile completely, builders can't fetch wood any more, even for a door. Then mark one wall to take down (that needs no wood) to open a gap, and put the door there.
- To test: press B, click **Door**, and click a finished wall: it gets a door outline. Add wood (\` then +10 wood): a villager swaps it for a door. Build a closed ring of walls with a door and watch villagers go in and out through it. Right-click the door in build mode to mark it, and watch it get taken down (+4 wood).

**Step 33: stockpile areas you place yourself** (done)

- A fourth button in the bottom bar, **Stockpile** (or press **Z**), opens the Stockpile panel, and the open panel **is** stockpile mode (like Build and Gather; only one of the three is on at a time, and Esc leaves it).
  - **Left-drag a box** (tan) to add every open-ground tile inside it to the stockpile. Trees, bushes, walls, doors and plans are skipped. It's free and instant.
  - **Right-drag a box** (red) to remove stockpile tiles. The stockpile always keeps at least **2 tiles**, and a note tells you if some had to stay.
  - The panel shows how big the stockpile is, for example "Stockpile: 21 tiles".
- Areas can be **anywhere**: make the stockpile bigger in any shape, or start a second one somewhere else, for example near a forest you're chopping. All stockpile tiles together hold the village's food and wood. **Villagers deliver to, eat at and fetch wood from whichever stockpile tile is closest.**
- Stockpile tiles are drawn tan, with a brown border only around the outside of each area, so a bigger area looks like one stockpile. The "Stockpile" text label is gone; hover over it to see "Stockpile (Food: 15, Wood: 10)".
- The stacks spread over all stockpile tiles (food from the top-left, wood from the bottom-right), so with a bigger stockpile, stacks no longer grow past 10.
- A new game starts with the same 3 × 3 stockpile in the middle. Stockpile areas are saved and loaded (older saves get the 3 × 3).
- Walls and doors still can't be planned on stockpile tiles.
- To test: click **Stockpile** (or press Z) and drag a box next to the stockpile: it grows, and the panel count goes up. Right-drag over part of it to remove it. Make a small second stockpile far away near some trees, mark a tree there (Gather), and watch the wood go to the near stockpile. Add lots of food and wood (dev tools) and watch the stacks spread over the bigger stockpile.

**Code cleanup: main.js split into files** (done; no change to how the game plays)

- The game code, which was one 2,500-line `main.js`, is now 11 smaller files in the `js/` folder. See "How the code is organized" below.
- Nothing about the game changed. Every method was moved unchanged, and this was checked after each file moved.

**Phaser included in the project: works offline** (done; no change to how the game plays)

- Phaser 3.80.1 is now a file in the project, `libs/phaser.min.js`, instead of being downloaded from the internet each time. The game **runs without internet**, and it's ready to be packaged as an .exe later.
- Phaser is MIT licensed. Its license is in `libs/phaser-LICENSE.md`, and `CREDITS.md` says where it came from. Keep both with any copy of the game you share.
- To test: turn off your internet (Wi-Fi off or unplug), then double-click `index.html`. The game should start and play as usual.

**Step 34: Actions menu, with Clear bushes** (done)

- The **Gather** button is now **Actions** (still G). The panel has two choices: **Gather (chop, harvest)**, as before, and **Clear bushes**: drag a box over berry bushes (orange outline) and an idle villager digs them up for good, leaving open ground where a wall can go. Any berries on the bush are carried to the stockpile. Saved with the game.
- To test: press G, pick Clear bushes, drag over some bushes, and watch a villager clear them ("Clearing bush"). Then build a wall on that spot.

**Planned: combat system** (not built yet)

- The next feature is a combat system, planned in DESIGN.md ("Next feature"). Six small steps: hostile fighters, fighting rules, drafting villagers, walls and doors that matter, the raid event, then war/battle/invasion. It is built as reusable parts so those events come easily later.

**Step 35: Beds** (done)

- The Build panel has a third choice, **Bed** (10 wood). Drag over open ground to plan beds (one per tile); idle villagers fetch wood and build them. Villagers can walk over beds. Right-click a bed in build mode to mark it for taking down (5 wood back). Saved with the game. Villagers don't sleep in them yet (sleep comes later).
- To test: press B, pick Bed, drag a few tiles, and watch a villager build them. Save, load, and right-click one to take it down.

**Step 36: Small build helpers** (done)

- In build mode, keys **1/2/3** pick Wall, Door, Bed. Hovering a plan says whether there's enough wood in stock. Right-dragging to mark things for take-down shows "Take down: +N wood". (Banner questions already pause the game: checked.)
- To test: press B, then 1/2/3; hover a plan; right-drag over some walls.

**Step 37: Tree seeds and planting** (done)

- Chopping a tree has a 30% chance to drop a **seed**, carried to the stockpile (hover the stockpile to see Seeds). In the Actions panel (G), **Plant tree (N seeds)** marks open ground (green outline); an idle villager fetches a seed, plants it, and it becomes a **sapling** that grows into a tree in 2–4 minutes (not in winter). Built as a planting system: the `PLANTS` table in settings.js, so farm crops can be added later. Saved with the game. Dev tools: +5 seeds, Grow saplings.
- To test: dev tools +5 seeds, press G, pick Plant tree, drag over grass; watch a villager plant; then Grow saplings (or wait). Save/load midway.

**Step 38: Item rework (one table for all items)** (done)

- Food, wood and seeds now live in one `ITEMS` table (settings.js). The stockpile is `this.stock`, what a villager carries is `villager.carried`, and stacks, counters, hover text, carry markers, the Carrying column, dev tools and saving all loop over the table, so a new item is one entry. Seeds now show as a stack in the stockpile and as a small tan marker over a villager carrying one. Old saves are converted when loaded. The game plays as before.
- To test: play normally (chop, harvest, build, eat); hover the stockpile (Food, Wood, Seeds); dev tools now have a row per item (use Seeds +10, then plant); save, load, and load an old save.

**Step 39: Tile table** (done)

- Every kind of tile (grass, tree, bush, walls, doors, beds, saplings, plans, "marked to take down") is now one entry in the `TILES` table in settings.js: hover name, save letter, walkable, its picture (a list of shapes), and for plans and take-downs the job, cost and refund. `drawMap`, `isWalkable`, the hover names, saving (letters), `BUILD_PLANS`, `TAKE_DOWN` and the plan/mark/unmark code all read from it, so a new tile or building is one entry. The game looks and plays the same, and saves are unchanged.
- To test: play as before; check the map looks the same (trees, bushes, walls, doors, beds, saplings, blueprints, red X on marked ones); villagers walk through doors and beds, not walls; hover names; build, mark, unmark and take down; save and load.

**Step 40: Build menu from the table** (done)

- A building shows up in the Build menu by having a `build` entry in `TILES` (label, the plan placed on open ground, and other tiles it can go on, like a door on a wall). The Build panel buttons (in a row that wraps and makes the panel taller when full), keys 1, 2, 3... in build mode, the "3 walls · 15 wood" label, the help text and `planAt` all come from `BUILDABLE`, so a new building appears on its own. The game plays the same.
- To test: press B; Wall, Door, Bed buttons with costs; keys 1/2/3 pick them; drag a line of each (door on a wall too); right-click to mark and unmark.

**Step 41: Actions table** (done)

- Gather, Clear bushes and Plant tree are now entries in the `ACTIONS` table (settings.js): button label, box and outline colour, which tiles each can mark and the job done there, hover text, and how the count is written. Marking, the "Marked: ..." summary, outlines, hover text, the Actions panel buttons (shared row-that-wraps code with the Build panel) and villagers' choice of work all read the table; `JOBS.plant` says what it plants (`PLANTS` has the seed item). A new action is one entry. The game plays the same.
- **Bug fixed:** loading a save turned "plant" marks into "gather" marks, so marked planting spots were lost on load. They now load as plant marks.
- To test: G, then Gather, Clear bushes and Plant tree work as before (colours, counts, hover text "marked to ..."); mark spots to plant with seeds, save, load: the green marks are still there.

**Step 42: Work list** (done)

- What an idle villager looks for is now the `WORK` table in settings.js, in order of importance: Build, Take down, Gather, Plant. `nextAction` just asks `findWork`, which tries each entry until one finds something. New work is one entry plus its finder method. (Per-villager work priorities, like RimWorld's table, can be built on this later.) The game plays the same.
- To test: play as before; with several things to do (a plan, a marked wall, a marked tree, a planting spot with seeds), villagers still do them in that order.

**Step 43: Small fixes** (done)

- Bottom panels (Build, Actions, Stockpile) lost their control hints and are slimmer. The top-left item counters are gone (date and place moved up). The window now scales to fill the browser (shape kept). Esc > Controls is a Key / What it does table. Items renamed: `food` is `berries`, `seeds` is `treeSeeds` ("Tree seeds"); old saves are converted when loaded. Actions: Gather is split into **Chop trees** and **Harvest berries** (old gather marks load as chop on trees, harvest on bushes).
- To test: resize the window; Esc > Controls; press G and see Chop trees / Harvest berries / Clear bushes / Plant tree (n tree seeds); load an old save.

**Step 44: Fixes** (done)

- The game was pushed to the right in the browser (the page and Phaser both centred it): now only Phaser centres it. The harvest text sits right under the date. The Stockpile panel has **Draw stockpile** and **Remove stockpile** buttons: they set what a left-drag does (a right-drag still removes).
- To test: open the game, it's centred; Z, pick Draw or Remove, drag a box; check the harvest line is under the date.

**Step 45: Combat step 1, hostile fighters** (done)

- New file `js/combat.js`: **fighters**, characters on a side from the `SIDES` table in `settings.js` (for now only raiders, dark red with a black outline). They stand still for now (walking and fighting come in step 2). `hurt()` works on them too; a dying raider shows a short note. Hover shows "Raider (health n%)". Saved with the game. The edge-picking code for newcomers is now `edgeStart()` in `map.js`, shared with raiders.
- To test: dev tools (`) > Raiders > Spawn 3; hover them; Hurt all three times (they die); spawn again, Save, Load: they're still there.

**Step 46: Combat step 2, fighting rules** (done)

- One fight routine for every side (`fightStep` in `combat.js`): find the nearest enemy, take one step toward them by the shortest path (around walls), and when in range hit them with their weapon, then wait for its cooldown. Numbers are in `settings.js`: `WEAPONS` (fists, club: damage, range, cooldown), `COMBAT` (step time, wait time) and each side's weapon and death text in `SIDES`. Damage goes through `hurt()` ("Ada has died of wounds from a raider."). Raiders now hunt villagers; villagers don't fight back yet (step 3). Raiders re-plan their path every step (fine for small groups; big battles may need something cheaper later).
- To test: dev tools > Raiders > Spawn 3; they walk to the nearest villager and hit them (a small lunge, health drops in hover); Save and Load mid-fight; Hurt all kills them.

**Step 47: Combat step 3, villagers fight back** (done)

- **Draft** button (villager panel and Villagers table) or **R**: a drafted villager (thick yellow outline, red button) drops work and orders, and fights any raider within 8 tiles with the same fight routine raiders use (`fightAction` in `combat.js`, fists for now). Right-click a raider: attack that one; right-click ground: walk there (other orders are refused). Drafted villagers don't eat on their own. Villagers who aren't drafted (and not on an order) **flee** from raiders within 5 tiles, cutting jobs short. Stop and Draft cancel each other. `dropEverything` / `interrupt` in `orders.js` are shared by Stop, Draft and attack orders. Saved (drafted, attack target as an id). Ranges in `COMBAT` in `settings.js`.
- To test: spawn raiders (dev tools); watch undrafted villagers run; select one, press R, right-click a raider; let them kill it; Save/Load while drafted.

**Step 48: Hit chance and damage range** (done)

- Each weapon in `WEAPONS` has a `hitChance` (fists 70%, club 60%) and a `damage` range (fists 4–8, club 5–10). A swing that misses shows "miss", a hit shows the damage ("-7"), floating up over the target.
- To test: spawn raiders, draft a villager, fight; see "miss" and numbers; fights are closer now.

**Step 49: Select a group (drag a box)** (done)

- Left-drag on empty ground draws a white box and selects every villager inside it (Shift + drag adds to the group, Shift + click a villager adds or removes them). Each selected villager has a white ring; name and bars only show for one. Right-click orders go to the whole group: a move spreads them over nearby tiles (`spreadTiles`), a raider is attacked by the drafted ones, chop/harvest go to the undrafted ones. R drafts the whole group (or undrafts it if all are drafted). `this.selection` is the list; `this.selected` is its first villager. Saved as `selectedIds`.
- To test: drag a box over two or three villagers, press R, right-click ground (they spread out), right-click a raider; Shift+click one to drop it; Save/Load keeps the group.

**Step 50: Combat step 4, walls and doors matter** (done)

- Doors are closed to raiders (`villageOnly` in `TILES`): raiders walk around walls and doors by their own rule (`canWalk` in `combat.js`; `findPathToAny` takes an optional walking rule). If there's no way in at all, they head for the enemy as if walls could be walked through and hit the first wall or door in the way (`breakThrough`, `attackTile`). Walls have 120 health, doors 80 (`health`, `breaksTo` in `TILES`; `WALL_HEALTH`, `DOOR_HEALTH`). A damaged one has a red bar and shows its health on hover; at 0 it breaks into open ground ("Wooden wall broken!"). Damage is saved.
- To test: wall in a villager (with a door), spawn raiders: they hit the door (or a wall), the bar shrinks, it breaks, they get in. Villagers still use the door. Save/Load keeps the damage.

**Step 51: Combat step 5, the raid event** (done)

- Each day (not in the first year, not in winter, not during a raid) there's a small chance of a **raid** (`RAID` in `settings.js`, times `raids.chance` of the place). A banner warns ("Outlaws from the woods are coming: 3 raiders"). Size: `RAID.baseSize` plus one per 50 things in the stockpile, times the place's `raids.size` and the era's `raidSize`, at most 8. Raiders (`goal: 'raid'`) head for the stockpile (breaking walls and doors if needed), fight only villagers within 3 tiles, steal up to 10 things each, then run to the nearest map edge and are gone. A raider hurt down to 30 health runs too. A killed raider's loot goes back to the stockpile. When the last raider is dead or gone, a banner sums up the raid (killed, got away, what was taken). Hover a raider to see what they carry. Saved (goal, fleeing, loot, raid summary).
- To test: dev tools > Village > Raid; watch them go for the stockpile, steal and run; or draft villagers and fight them; check the end banner; Save/Load mid-raid.

**Medieval starts in 1345, and France** (done)

- The Medieval era now starts in 1345 (three years before the Black Death reaches England), ready for the plague event. New place **France** in `PLACES`: green farmland, its own names, raiders ("Bandits and routiers") and harvest messages. It shows up on the start screen on its own.
- To test: start screen > France + Medieval shows "Medieval (1345 AD)"; start a game and check the year and the hover text.

**Slim villager list** (done)

- The right-hand panel is now slimmer: each row shows only dot, number, name, what they are doing, and food and health bars. Follow, Stop and Draft are in the Villagers table (bottom bar). Click a row to select and find a villager.
- To test: start a game; the right panel is narrower with no buttons; open Villagers in the bottom bar to Follow, Stop or Draft.

**Hand button and bar icons** (done)

- The right-hand list has a hand button next to the bars that drafts the villager (red while drafted; same as R). Drafting already stops work, so the Stop button is removed from the list and the Villagers table. The food bar has a small apple icon and the health bar a pink cross.
- To test: click the hand on a villager: they stop working and the hand turns red; click again to release. Check the icons by the bars.

**Wounds and healing** (done)

- A hit from a fighter that lands hard enough (5+) can make a villager bleed (dark red outline, "bleeding" text). Bleeding drains health and stops by itself after about 45 s. Idle villagers go and tend a bleeding villager (a normal job, `tend`, first in `WORK`): the bleeding stops, they get +10 health and are "bandaged", which heals twice as fast until full health. Numbers are in `WOUND` in `settings.js`; saved with the villager (old saves still load).
- To test: dev tools: spawn raiders and fight; when a villager starts bleeding, another idle one should walk over, tend them and show "bandaged". Hover shows "(bleeding)" or "(bandaged)".

**Only France, 1345** (done)

- England, Egypt and Japan, and the Ancient and Early modern eras, are removed for now (they're in git history), so development can focus on one place and start time. `DEFAULT_PLACE` and `DEFAULT_ERA` in `settings.js` are the first entry of `PLACES` and `ERAS`; they replace the old hard-coded England/Medieval fallbacks. A save from a removed place or era loads as France / Medieval. Adding a place or era back is one table entry.
- To test: the start screen shows only France and Medieval (1345 AD); a new game says "France · Medieval"; loading an older save still works.

**Events table** (done)

- All events live in one `EVENTS` table in `settings.js`. Each entry names the colony method that starts it (`run`) and optional conditions: `places`, `fromYear`/`toYear`, `seasons` + `day` (repeats every year), `date` (a one-off on the timeline), `notFirstYear`, `chancePerDay`, `once` (never again; remembered in the save as `eventsDone`). Place-specific numbers and texts are in the event's `byPlace` (read with `eventPlace(key)`), so `PLACES` no longer holds harvest and raid data. `checkEvents()` in `calendar.js` runs every new day and replaces the hard-coded harvest, newcomer and raid checks. No new events yet.
- To test: the harvest banner still comes on the first day of summer; newcomers still ask to join (with food to spare); raids still come after the first year, never in winter (or use dev tools > Raid). Save and load in between.

**Villager info window** (done)

- Select a villager and press **I** (or I again, Esc or X to close): a window on the right, below the villager list, shows their details, live. It follows the selection. Its sections come from the `VILLAGER_INFO` table in `settings.js` (Doing, Needs, Health, Carrying); each names a method in the new `js/villager-info.js` (UI scene) that returns the lines. Later systems (sickness, age, knowledge) add a section there.
- To test: click a villager, press I; watch food and health change; click another villager and the window follows; close with I, Esc or X.

**Sickness** (done)

- Diseases are in the `DISEASES` table in `settings.js` (now: the plague). New file `js/sickness.js`: `makeSick`, `updateSickness`, `spreadSickness`, `sickAction`. A sick villager doesn't work (they still deliver, eat and rest), doesn't heal, and loses health each day (rolled per villager: about half die of the plague). Every `SICKNESS_CHECK_TIME` a sick villager may pass it to healthy villagers within `spreadRange` tiles. When it's over they recover and are immune. Shown as a green-brown outline, in the hover text, the villager list and the info window. Saved (`sickness`, `immune`, `sicknessTimer`).
- To test: dev tools > Sickness > Plague (on the selected villagers, or a random one): they stop working and lose health; villagers close by may catch it; survivors show "Immune to: the plague" in the info window (I). Cure all makes everyone well.

**The Black Death** (done)

- The first one-off timeline event: `EVENTS.blackDeath` (France, Summer day 1 of 1348, `once`). It runs `startOutbreak(key)` (sickness.js), a reusable disease event: the entry names the disease (`plague`), how many fall sick first (`firstSick`), and the banner's title and text. Remembered in `eventsDone`, so it never comes back. Dev tools > Sickness > Black Death starts it right away.
- To test: dev tools > Sickness > Black Death: the banner shows and one villager falls sick (and can spread it). Or play to Summer 1348 (10× and Next season help).

**Bigger dev tools with tabs and date jumps** (done)

- The dev panel (`) is bigger and has tabs: **Time** (+1 day, next season, +1/+10 years, speed, and a "Go to a date" picker), **Events** (one row per `EVENTS` entry: Run now, and Go to its date for timeline events; Reset once-only events; the harvest), **Village** (hunger, health, plague, cure, newcomer, stockpile +/-10, +100, empty) and **World** (bushes, saplings, raid, raiders). A status line shows the date, speed, villagers and fighters. Date jumps are quiet: no events on the skipped days, only on the day you land on. All dev-only code is now in `js/dev-tools.js`.
- To test: press `, Time > +1 year (new year, no banners); Events > blackDeath > Go to Summer 1348 (the Black Death banner shows, then a ✓); Reset once-only events, then Go to it again.

**Research step 1: the tech tree** (done)

- A tech tree like a focus tree: the `TECHS` table in `settings.js` (cost, place in the tree, `needs`, `fromYear`, `places`, `knownFrom`, `later`). New `js/research.js`: what the village knows (`knows()`, the one place that decides, so heads and books can come later), the one research project, points per tech (kept when switching), `completeResearch` with a banner. A village starts knowing every tech whose `knownFrom` is before its founding year (in 1345: Carpentry, Smithing, Writing, Woodland care). New `js/research-window.js`: the Research button / T opens the tree (green = known, blue = can research, grey = locked with the reason), hover tells about a tech, click starts it. "Research: ..." shows top-left. Esc now also closes an open panel. Saved (`known`, `researchCurrent`, `researchProgress`). For now only the dev tools add points (Research tab).
- To test: T: four green techs, Masonry and Plate armour blue, Printing press "From 1450 AD", Quarantine "From 1377 AD", Hand cannon "Needs Plate armour". Click Masonry, dev tools > Research > +10 and Finish project (banner, Masonry green). Time > +10 years ×4: Quarantine turns blue. Save and Load: all still there.

**Research step 2: the research table** (done)

- A new building in `TILES`: the research table (15 wood, a desk with an open book; can't be walked over; take it down for 7 wood back). New jobs in `JOBS`: build, take down, and `research` (one 5-second session, `RESEARCH` in `settings.js`). `WORK` has a new last entry, Research (`findResearchWork` in `research.js`): when the village has a project, an idle villager goes to the closest free table and does a session; each adds 1 point (`addResearch`). After each session they decide again, so they still eat and do other work first. One villager per table: more tables, faster research. The tree's header shows the number of tables (orange "build one" if none). Also a small cleanup: `takeClosestJob` in `villagers.js` (shared by take-down, gather and research work).
- To test: B > Research table, place one near the stockpile (needs 15 wood). Press T and click Masonry. An idle villager walks next to the table, "Researching" with the work bar, and the progress goes up every 5 seconds. Build a second table: two villagers research at once. At 30 points the banner shows.

**Research step 3: unlocks** (done)

- What a tech unlocks is written on the thing itself: `tech: 'carpentry'` on the door's and bed's `build` in `TILES`, `tech: 'forestry'` on `ACTIONS.plant`. New in `research.js`: `isUnlocked(tech)`, `techUnlocks(key)` (the names, for the tree and the banner) and `lockedNote`. `setBuildChoice` and `setActionChoice` refuse a locked choice with a note ("Research Carpentry first (T)"), also for the number keys; if knowledge is lost, a locked choice goes back to the first free one. Locked buttons in the Build and Actions panels are dark with dim text. The tree's hover says "Unlocks: Door, Bed." and the banner "You can now use: ...". A 1345 village already knows them, so normal play doesn't change.
- To test: dev tools > Research > Forget all: Door, Bed (Build) and Plant tree (Actions) go dark; clicking them (or keys 2, 3) says "Research ... first". Research Carpentry (dev: pick it, Finish project): the banner lists Door and Bed, and they work again. Starting brings everything back.
**Houses step 1: rooms** (done)

- Any area closed in all round by walls and doors (tiles with `encloses` in `TILES`), up to `ROOM.maxSize` (60) tiles, is a room. New `js/rooms.js`: `findRooms()` (a flood fill, run by `drawMap()` every time the map changes), `roomOf(x, y)` (the one place later steps ask) and `roomText`. Room tiles get a light wooden floor; hover says "(in a room: 12 tiles, 1 bed)". A room that touches the map edge, or a big walled yard, is outdoors. Nothing new is saved: rooms come from the map.
- To test: build a closed square of walls with a door: the inside turns floor-coloured and hover says "in a room". Put a bed inside: "1 bed". Take one wall down: the floor goes. Save and Load: the room is still there.

**Houses step 2: homes** (done)

- Each villager can own one bed (`villager.bed = {x, y}`, saved; older saves: none). Their home is the room the bed is in (`homeOf` in `rooms.js`). A villager without a bed takes a free one on their own (beds in rooms first, then the closest) whenever the map changes, a newcomer arrives or someone dies; a bed that's gone frees its owner. Right-click a bed with one villager selected: it becomes theirs (the old owner takes another free bed). Owned beds show a dot in the owner's colour; hover says "(Jehan's bed)" and the room "home of Jehan". New "Home" section in the info window (I).
- To test: build two beds in a room: two villagers take them (coloured dots). Select the third, right-click one of the beds: the dot changes colour, the old owner gets nothing (or a free bed). Press I: "Own bed, in a room of 12 tiles". Take a bed down: its owner has no bed. Save and Load: same owners.

**Houses step 3: night and sleep** (done)

- Day and night: the last 30% of each day is night (`NIGHT` in `settings.js`); the screen fades to dark blue at dusk and back at dawn (`nightShade` in the UI scene). Each villager has **rest** (`SLEEP`): it drops while awake and fills while asleep, faster in their own bed than on the ground. New `js/sleep.js`: `isNight`, `nightDarkness`, `updateRest`, `wantsSleep`, `goSleep`, `startSleeping`. At night (or when rest is below 25) idle villagers walk to their own bed, or lie down where they are if they have none; they sleep until it's day and they're fully rested. Like a rest, an order or a threat wakes them; hunger too. Sleeping villagers close their eyes. At 0 rest they're exhausted: walk and work 1.5× slower. Shown in the info window ("Rest: 80% (asleep in bed)"). Saved (`rest`; older saves start rested). Dev tools > Time > Dusk / Morning.
- To test: dev tools > Time > Dusk: the screen darkens, villagers go to their beds ("Sleeping in bed", closed eyes); one without a bed sleeps on the ground. Press I: rest goes up. Right-click to send a sleeper somewhere: they wake. Morning: they get up and work.

**Houses step 4: winter cold and warmth** (done)

- Each place has a temperature per season (`temperature` in `PLACES`; France: 12, 21, 12, 1 °C), 5 °C colder at night. A room is warmer than outdoors by the average `insulation` of its walls and doors (`TILES`: wooden wall 12, door 8), so stone walls can be warmer later. Each villager has **warmth** (`COLD` in `settings.js`): below 10 °C it drops (the colder, the faster), at 10 °C or more it comes back; at 0 they lose health ("died of the cold", through `hurt()`). New `js/warmth.js`: `outdoorTemperature`, `temperatureAt`, `updateWarmth`, `wantsWarmth`, `goWarmUp`. A cold villager (below 40) goes to the closest warm room tile (their home first) and stands "Warming up" until fully warm; if there's none, they carry on. Cold villagers get a light blue outline. Shown top-left ("Outdoors: 1 °C"), in room hover ("13 °C") and in the info window. Saved (`warmth`; older saves start warm). Dev tools > Village > Rest and Warmth.
- To test: dev tools > Time > Next season until Winter: "Outdoors: 1 °C" in blue. Villagers outdoors get colder (I); at 40 they walk into a room and warm up. Hover a room: about 12 °C by day, 7 °C at night. With no rooms, villagers freeze and lose health.

**Houses step 5: happiness** (done)

- Each villager has a **mood** (0 to 100). It drifts toward `MOOD.base` (50) plus every cause in the new `MOOD_CAUSES` table in `settings.js` that fits. A cause is either a **check** (a method in the new `js/mood.js`: own room, shared room, spacious or cramped home, bed outdoors, no bed, hungry, starving, tired, exhausted, cold, freezing, sick, hurt) or a **memory** that lasts a while (`addMemory`: slept in their own bed, slept on the ground, mourning someone who died). Happy villagers (70+) work 15% faster, unhappy ones (below 30) 25% slower. The info window (I) has a Mood section listing every cause with its value. Saved (`mood`, `memories`; older saves start at 50).
- To test: press I on a villager with a bed in a room of their own: "+6 A room of their own", and after a night "+4 Slept in their own bed"; mood climbs. One with no bed: "-5 No bed of their own", "-6 Slept on the ground". Dev tools > Village > Hunger > Starving: "-15 Starving", mood falls. When a villager dies, the others are "Mourning" them for 3 days.

**Houses step 6a: ages and old age** (done)

- Every villager is a woman or a man (`sex`) and has a birth date (`born`), so their age is real and follows the calendar (a year is 40 minutes at 1×). New `js/family.js`: `dateNumber`, `ageOf`, `birthDateForAge`, `checkAges`. The first three are 24, 27 and 31; newcomers are 18 to 40 (the banner says how old), with a name of their sex (`PLACES.names` now has `female` and `male` lists). From 60 (`AGE` in `settings.js`) a villager may die of "old age" each day, more likely every year (through `hurt()`, so the others mourn). A new **10×** speed button lets years go by. The info window (I) has an About section: "Woman, 24 years old (born Spring 1321)". The calendar is now made before the villagers. Saved (`sex`, `born`; older saves get a random grown-up age). Dev tools > Time > Older: +10 / +40 years.
- To test: press I: About shows sex and age. Select a villager, dev tools > Time > Older > +40 years, then play at 10×: within a few years they die of old age and the others mourn them. Save and Load: the ages stay the same.
- Fix: the dev tools panel is wider (up to the villager list) and each tab has two columns (`{ column: true }` rows in `devTabs`; a row that would run past the bottom also moves to the right column), so the Time and Village tabs no longer run off the bottom.

**Houses step 6b: couples** (done)

- Villagers can become a couple (`partnerId`, saved; older saves: single). Once a day, `checkCouples` (in `family.js`) finds a single woman and man, both 16 or older, at most 15 years apart and not unhappy (`FAMILY` in `settings.js`); with a 5% chance a day they pair up: a banner, and "+8 Together with ..." for 5 days. They move in together: one takes a free bed in the other's room (`moveInTogether`); a villager without a bed now prefers a free bed in their partner's room. New mood causes: "+4 Lives with their partner", "-4 Lives apart from their partner"; a couple's room counts as "A room of their own". When a partner dies: "-20 Lost ..., their partner" for 10 days, and they're single again. The info window's About section shows "Partner: ..." or "Single". Dev tools > Village > Couple: Pair the 2 selected, Split up.
- To test: build a room with two beds. Shift-click Ada and Bram, dev tools > Village > Pair the 2 selected: a banner, and they share the room (hover it: "home of Ada, Bram"). Press I: "Partner: Bram", "+4 Lives with their partner". Kill one (Health > 0): the other gets "-20 Lost ..., their partner". Or just play at 10× and wait for a couple to form on its own.

**Houses step 6c: children** (done)

- Once a day, a woman aged 16 to 45 who lives with her partner may start expecting a child (4% a day), if the village has room (`MAX_VILLAGERS`, now 12; children on the way count) and food to spare (the newcomer rule). A note says so; 30 days later (`FAMILY.pregnancyDays`) the child is born on her tile: a new villager made by `makeVillager`, 0 years old, a name of their sex, a color mixed from the parents'. A banner, and "+10 ... was born" for both parents. Saved: `pregnant`, `parentIds`, `parentNames` (older saves: none). In `family.js`: `checkBirths`, `canExpect`, `giveBirth`, `childColor`, `bodyScale`, `sleepBedOf`.
- Children (under 14) don't work (no `findWork`), can't be drafted and only take walk orders. Their body (and eyes) is smaller, growing every year. Under 6 they have no bed of their own: they sleep in a parent's bed and don't miss one; from 6 they take a free bed. At 14 a banner says they have grown up, and they start working. Info window (About): child, expecting (days left), parents, children. If the villager list is too long, the info window opens to its left. Dev tools > Village > Child: Expecting, Give birth now.
- To test: pair Ada and Bram (they need a shared room), select Ada, dev tools > Village > Child > Expecting, then Give birth now: a banner, a small new villager. Press I on the child (parents, "Child"), on Ada ("Children: ..."). Right-click a tree with the child: "Children don't work". Night: the child sleeps in a parent's bed. Time > Older > +10 years twice on the child: the next day "... has grown up", full size, and they work.

**Farming step 1: fields and barley** (done)

- New `CROPS` table in `settings.js` (one crop for now: barley, sown in spring, ripe after 12 days, 5 per tile) and new `js/farming.js`. The **Farm** panel (F) draws field zones like the stockpile: pick "Barley field" and drag a box (or "Remove field" / right-drag). Idle villagers (new `WORK` entry, before Gather) reap ripe crops first, then sow, then plow. Plowing turns grass into a `field` tile. Sowing reuses the tree-planting flow: they fetch one barley from the stockpile as seed (`plantWorkAt` / `takeClosestPlanting` in `villagers.js`). Crops grow once a day (`growCrops` from `nextDay`); whatever is still in the field when winter comes dies of the frost. Reaped barley goes to the stockpile. The summer harvest event sets the yield too (`goodCrop` ×1.5, `badCrop` ×0.5) and its banner says "Barley: N per field tile". New games start with 20 barley.
- Food is now any item with `food: true` (`foodInStock`, `eatMeal`): berries are eaten first, then barley. So eating the seed grain in a hard winter leaves nothing to sow. Jobs can have their own `check` and `done` methods in `JOBS` (used by plow, sow and reap). Fields are saved (`fields`); older saves have none (and no barley). Dev tools > World > Ripen crops.
- To test: press F, drag a 5×5 Barley field near the stockpile: villagers plow it (brown soil), fetch barley and sow it (sprouts); the barley in stock goes down. Dev tools > World > Ripen crops: golden barley, villagers reap it and the barley in stock goes up. Hover a field tile to see its state. Save and Load: the fields are still there.

**Farming step 2: more crops and their seasons** (done)

- `CROPS` now has the crops of France around 1345: barley and oats (sown in spring), wheat and rye (sown in autumn, they wait through the winter and are ripe in early summer), peas and beans (spring), cabbage (spring or summer), onions (spring) and turnips (spring or summer, can stay in the ground through winter). Each crop is its own food item. New `winterHardy` in `CROPS`: in winter nothing grows; hardy crops wait ("waiting for spring" in the hover), the others die. Crop pictures and item icons come from small helpers (`grainArt`, `headArt`, `rootArt`, `podArt`, `sheafIcon`, `pileIcon`), so a new crop is a few lines.
- The Farm panel has one button per crop with its seed in stock, and a line about the picked crop ("Sow in Autumn · ripe after 20 days · survives the winter · 6 per tile"). Drawing another crop over a sown field sets it as the **next** crop: sown after the reaping (hover: "then oats"; saved as `next`).
- **Seed is kept back:** villagers eat the food there's most of, after the seed the unsown fields still need (`seedNeeds`); seed is only eaten when nothing else is left. Newcomers and children need food to spare beyond the seed (`spareFood`). New games start with seed of every crop, and a 4 × 4 stockpile so it all fits. The summer banner gives the yield of every crop on one line.
- To test: press F: ten buttons, the info line changes as you pick. Draw a Wheat field in spring: plowed, but hover says "sow in Autumn". Dev tools > Time > Next season to autumn (and wait a day): villagers sow it. Next season to winter: the wheat waits ("waiting for spring"), while a barley field sown in spring would have died. Draw Oats over a sown field: hover says "then oats".

**Farming step 3: storing food for winter** (done)

- Food spoils in the stockpile: each item has a `spoils` share it loses per day (`ITEMS`): berries 10%, cabbage 4%, turnips 1.5%, onions 1%; grain, peas and beans (dried) keep. `SPOIL` in `settings.js`: faster in summer (×1.5), much slower in winter (×0.25), and half as fast for the part of the stockpile that's under a roof (stockpile tiles inside a room), so a storehouse is worth building. `spoilFood` (map.js) runs once a day from `nextDay`; a note says what was lost. The stockpile hover lists only what's there, and says "under a roof" for a tile in a room.
- Villagers eat what spoils fastest first (still keeping seed back for the fields). Crops can stand bad years better (`badYear` in `CROPS`): oats and rye 0.8, turnips 0.75, the rest the place's 0.5. The Farm panel's info line says "stands bad years" and whether a crop keeps or spoils. Nothing new to save. Dev tools > Village > Spoil a day.
- To test: dev tools > Village > Berries +100, then Spoil a day: a note "Spoiled in the stockpile: 10 berries" (grain doesn't spoil). Build a room around part of the stockpile (or draw stockpile inside a room): hover says "under a roof", and less spoils. Hungry villagers eat berries and cabbage before grain.

**Farming step 4: crop rotation** (done)

- Every field tile has **soil**, 0 to 100 (`ROTATION` in `settings.js`; new fields start at 100). Each harvest changes it by the crop's `soil` in `CROPS`: grain and vegetables use it up (wheat -25, barley, rye and cabbage -20, oats and onions -15, turnips -10), peas and beans feed it (+20). The same crop twice in a row on a tile costs 10 more. Empty fields rest (+0.5 a day, not in winter). A crop gives less on poor soil: down to 30% of its yield at soil 0 (`cropYield`).
- New **Fallow** choice in the Farm panel (`FALLOW`): nothing is sown and the soil rests 4× faster (+2 a day): the third field of the three-field system. Like a crop, it can be set as the next use of a sown field. Tired soil looks paler; hover says "soil 75%, last: wheat"; the panel's info line says how a crop changes the soil. Saved (`soil`, `last` per field; older fields start rich). Dev tools > World > Field soil: Worn out / Rich.
- To test: draw a Barley field, dev tools > World > Ripen crops, let it be reaped: hover says "soil 80%, last: barley", and the soil is a little paler. Field soil > Worn out: the next harvest gives much less. Draw Fallow over it: "Fallow field: resting", and the soil comes back each day. Peas on worn-out soil raise it by 20.

**Historical events step 1: news events and feast days** (done)

- A new kind of event, **news** (`run: 'showNews'` in `EVENTS`, `showNews` in `calendar.js`): a banner with the entry's `title` and `text` (a `byPlace` entry can have its own). If the entry has a `memory` (a key of `MOOD_CAUSES`), every villager gets it, with `about` as its `{name}`. New news events are just table entries.
- Four **feast days** each year (France): Easter (Spring day 4), Saint John's Eve (Summer day 3), Martinmas (Autumn day 8), Christmas (Winter day 3). Each gives everyone the memory "Celebrated Easter" (+8 mood for 2 days). Memories were already saved, so nothing new to save.
- To test: dev tools (`) > Events > easter > Run now: the Easter banner; select a villager, press I: Mood shows "Celebrated Easter". Or jump to Summer day 3 and watch Saint John's Eve come on its own.

**Historical events step 2: news chains and the plague rumours** (done)

- New `EVENTS` condition **`after`**: an event only happens once another (once-only) event has happened (`eventCanHappen` checks `eventsDone`). Lets news come in order.
- Two news events before the Black Death (France): **A pestilence in the East** (Summer day 8, 1347: Constantinople) and **The pestilence at Marseille** (Autumn day 9, 1347, only after the first). The Black Death itself still comes in Summer 1348.
- Dev tools: Run now on a once-only event now counts it as done (a ✓), so the events after it can follow.
- To test: dev tools > Events > plagueMarseille > Go to Autumn 9, 1347: nothing happens (the rumours never came). Reset once-only events, plagueRumours > Run now (✓), then plagueMarseille > Go to its date: the Marseille banner.

**Historical events step 3: the regions of France** (done)

- France is now five places on the start screen (`PLACES` in `settings.js`): **Île-de-France, Normandy, Brittany, Périgord, Languedoc**. They share one land (`FRANCE_LAND`) for now; the list `FRANCE` holds them all for `places:` in `EVENTS`, and `forPlaces(FRANCE, {...})` gives them all the same `byPlace` data (harvest, raid).
- A `byPlace` entry can now have its own `date` (`eventDate` in `calendar.js`), and outbreaks read `byPlace` texts too. The **Black Death** comes at its historical time in each region: Languedoc Winter 1347 (January 1348, with its own text), Périgord Summer day 3 1348, Île-de-France Summer day 8, Normandy Autumn day 2, Brittany Autumn day 5.
- Old saves (place `france`) load as Île-de-France. Nothing new to save.
- To test: the start screen shows five regions with their descriptions; pick Languedoc, the name shows top-left. Dev tools > Events: blackDeath says "Go to Winter 5, 1347"; for Brittany it says Autumn 5, 1348.

**Historical events step 4: effects and the war news of 1345–47** (done)

- **Effects** (`EFFECTS` in `settings.js`, `addEffect` / `effectChance` / `endEffects` in `calendar.js`): something that holds for a number of days after an event. `warNearby` makes raids 2× as likely, `armyNearby` 4×; a raid made more likely can come in the first year too. Shown top-left in orange with the days left; a note when one ends. A news event starts one with `effect` and `effectDays` (often in `byPlace`). Saved (`effects`; older saves: none).
- **War news** (one-offs on the timeline, `showNews`): News from Gascony (Bergerac, Summer 9, 1345) and Defeat at Auberoche (Autumn 6, 1345) for all regions, with War nearby in Périgord; in Brittany, War in Brittany (Cadoret, 1345), Saint-Pol-de-Léon (1346), Charles of Blois taken (1347), each with War nearby; The English land in Normandy (Summer 5, 1346; An army nearby in Normandy), The English before Paris (Summer 9, 1346, Île-de-France only, An army nearby), Disaster at Crécy (Summer 10, 1346) for all. Raiders in Périgord and Brittany have their own names.
- Dev tools: the Events tab now has only the yearly events of this place (plus End all effects); a new **Timeline** tab has the one-offs of this place in date order. "Go to" buttons show the day too.
- To test: new game in Périgord, dev tools > Timeline > newsBergerac > Go to Summer 9, 1345: the banner, then "War nearby (40 days)" top-left. Raids can now come in 1345. Save, Load: still there. Events > End all effects clears it.

**Historical events step 5: refugees** (done)

- New event **refugees** (`offerRefugee` in `villagers.js`): while War nearby or An army nearby is on (new `EVENTS` condition **`effects`**), a refugee may ask to join (4% a day, any season), even when there's no food to spare (the village is still capped at 12). Welcome or Turn away. They arrive hungry (`food: 20`). Each war region has its own story (`byPlace`).
- `offerNewcomer(story)` takes an optional title and text, with `{name}`, `{age}`, `{She}`, `{she}`, `{him}`, `{his}` filled in. Nothing new to save.
- To test: new game in Périgord, dev tools > Timeline > newsBergerac > Go to: War nearby. Then Events > refugees > Run now: the refugee banner; Welcome: they walk in, hungry, and go to eat. Without an effect, refugees never come by themselves.

**Historical events step 6: the tithe and the king's purveyors** (done)

- New kind of event, **dues** (`demandDues` / `duesAmounts` in `calendar.js`): someone wants a share of the stockpile (`take: { crops: 0.1 }`: groups `crops`, `food`, or one item). The banner lists what they want; the player pays or refuses, and refusing can give a mood memory or start an effect. All from the event's entry.
- **The tithe** every Autumn day 2 (Michaelmas): a tenth of every field crop. Pay the tithe, or Hold it back (everyone: "Held back the tithe: afraid for their soul", -5 mood for 5 days).
- **The king's purveyors**: once in Spring day 6, 1346 (the army against Aiguillon, 20% of food and wood), and now and then in Summer and Autumn 1345–47 (1% a day, 15%). Refuse: new effect **Defied the king's men** (raids 2× for 20 days).
- The event banner now grows to fit long texts. Nothing new to save.
- To test: dev tools > Village: add some crops and wood. Events > tithe > Run now: the banner lists a tenth of each crop; Pay: the counters drop. Run it again, Hold it back: mood memory in the info window (I). Timeline > requisitionAiguillon > Run now, Refuse: "Defied the king's men (20 days)" top-left.

**Historical events step 7: soldiers living off the land** (done)

- New event **soldiers** (a dues event, `demandDues`): while War nearby or An army nearby is on, 3% a day (not in winter), a band of soldiers wants a quarter of the food "for the protection of the village". Give them food, or Refuse: then they raid the village (new `refuseRaid: { who, size }` in dues events), with 1.5× the usual number of raiders. Each war region has its own soldiers (Anglo-Gascons in Périgord, men-at-arms in Brittany, English foragers in Normandy and around Paris).
- `startRaid(options)` takes an optional `who` (for the banner) and `size` (times the raiders). Nothing new to save.
- To test: new game in Périgord, add food (dev tools > Village). Events > soldiers > Run now: the banner lists a quarter of the food. Give them food: counters drop. Run again, Refuse: "Raiders! The Anglo-Gascon soldiers are coming", a bigger group.

**Historical events step 8: bad weather** (done)

- **Rain, and more rain** (`wetSpring`, 2% a day in spring, not twice in one spring: new `EVENTS` condition **`notDuring`**): effect **A wet year** until the harvest: a bad harvest 2× as likely, a good one half as likely (`harvest` in `EFFECTS`, used by `rollHarvest`, which then ends the effect).
- **A hard winter coming** (`hardWinterComing`, Autumn day 9, 20% a year): effect **A hard winter** until spring: 8 °C colder outdoors (`cold` in `EFFECTS`, used by `outdoorTemperature` in `warmth.js`), so rooms and warmth matter more.
- Both are random, never scheduled: there's no good record of a failed harvest in France in 1345–47. Nothing new to save (effects were already saved).
- To test: dev tools > Events > wetSpring > Run now: "A wet year" top-left; harvest > Run now: the effect ends (bad years now more likely). hardWinterComing > Run now: "A hard winter", and the temperature top-left drops by 8 °C.

**Historical events step 9: the bloody flux** (done)

- New disease **flux** in `DISEASES` (dysentery): 2–5 days, 3–12 health a day, spreads only to villagers right next to the sick (range 1, 8%), no immunity after. Most get better; the hurt, hungry or weak may die.
- New event **flux** (`startOutbreak`, no new code): Summer and Autumn, 0.6% a day (about 1 year in 8), times 2 with War nearby and 3 with An army nearby (`chance` in `EFFECTS`). Nothing new to save.
- To test: dev tools > Events > flux > Run now: one villager falls sick (brown outline), the info window says "The bloody flux". They rest, and get better after a few days; a villager standing next to them may catch it.

**Historical events step 10: Saint Anthony's fire** (done)

- New disease **ergotism** in `DISEASES` (3–7 days, 3–9 health a day, doesn't spread) and event **ergotism**: only in a bad harvest year (new `EVENTS` condition **`harvest`**) while there's rye in the stockpile (new condition **`inStock`**), 3% a day in Autumn, Winter and Spring. Two villagers fall ill.
- Outbreaks can now offer a choice (`throwAway`, `throwLabel`, `keepLabel` in the event): **Burn the rye** (all of it, seed too: it stops more cases) or **Keep the rye**. Nothing new to save.
- To test: dev tools > Village: add rye; Events > harvest buttons: Bad. Events > ergotism > Run now: two villagers fall sick (red outline), with Burn the rye / Keep the rye. Burn: the rye counter goes to 0, and it can't happen again this year.

**Coloured mood numbers** (done)

- In the villager info window (I), good mood causes (+N) are green and bad ones (-N) are red (`GOOD_COLOR`, `BAD_COLOR` in `settings.js`). Any info line starting with + or - gets the colour.
- To test: select a villager, press I, look at the Mood section.

**One place: France** (done)

- The five regions are merged into one place, France (`PLACES.france`). Events no longer have `places` or `byPlace`: each is defined once, with the general French text. Raids keep their rate (`chancePerDay: 0.044`). The region-only war news (Brittany, the English near Paris) is removed for now; merged versions come in the next step. The Black Death comes in Summer 1348. Old saves from any region load as France.
- To test: the start screen shows only France; start a new game and load an old save; in the dev tools (`), the event list shows every event and Run now works.

**General events for France** (done)

- Events merged so each is defined once for all of France (24 events). The two requisitions are now one random event (Spring–Autumn, 1345–47). The war effects now come from two random events: `warNearby` ("Fighting nearby", 1345–47, about once or twice) and `armyNearby` ("An army on the road", Summer 1346, 2 in 5). The war news is four national headlines on fixed dates: Brittany (Summer 1345), Gascony (Autumn 1345), the English in Normandy (Summer 1346), Crécy. The Black Death comes on Summer 1348, day 5. The refugee and soldier texts gained a line about the different wars.
- To test: in the dev tools (`), Run now on warNearby, armyNearby (the effect shows top-left) and requisition; Go to the dated news and the Black Death.

**Dev tools rework 2: events and effects** (done)

- The dev panel (`) has 8 tabs: **Time**, **Events** (every-year events on the left, chance events on the right), **Timeline** (dated events in order, Reset once-only), **Effects** (Start / End each effect, days left; set the harvest), **Village** (needs, health, one button per disease, newcomer, couple, child, older), **Stock** (one row per item with its amount, +100 each, empty, spoil), **World** (nature, soil, raiders), **Research**.
- Each event row shows live why it can't happen today ("not in Winter", "needs warNearby/armyNearby", "needs rye") or, in green, its chance today. This comes from the new `eventBlocker(key)` and `eventChanceToday(key)` in `calendar.js` (`eventCanHappen` uses them; the game works as before). `eventDate()` is gone (use `EVENTS[key].date`).
- Tabs that don't fit get pages (◀ ▶ bottom right), so new events never run off the panel. All dev methods now live in `dev-tools.js` (the family ones moved from `family.js`); World > Start a raid is gone (Events > raid > Run).
- To test: press `, look at each tab; Events: `refugees` says "needs warNearby/armyNearby"; Effects > warNearby > Start; back on Events, `refugees` and `raid` turn green with their chance.

**Save safety 1: autosave slots** (done)
- The game saves itself every 5 game days (`AUTOSAVE` in `settings.js`: 3 slots, `everyDays`) into the oldest autosave slot, so one bad write can't destroy every copy. A note says "Autosaved" (or that it failed). The Save button keeps its own slot (the old key, so older saves still load).
- Load (pause menu and start screen) now shows a list of the slots (`SAVE_SLOTS`, `saveSlotInfo` in `save.js`; `makeLoadList` in `pause-menu.js`), with the game date and real time of each and "(newest)"; empty or broken slots are grey. Saves now hold `savedAt` and `dateText`.
- Dev tools: Time > Autosave now.
- To test: play to day 5 (or dev tools > Autosave now, three times), then Esc > Load: the slots show their dates; load one.

**Save safety 2: save versions and upgrades** (done)
- `SAVE_VERSION` is now 2. `SAVE_MIGRATIONS` in `save.js` holds one upgrade step per version; `upgradeSave` runs the missing steps in order when a save is loaded, so old saves are upgraded instead of refused. A save from a newer version is still refused.
- The first step (1 -> 2) fills in the game date for older saves. The Load list marks upgraded saves "old save (v1)", and the "Game loaded" banner says it was upgraded.
- To test: Esc > Load: your existing saves show "old save (v1)" and their date; load one (the banner says it was upgraded), Save, and Load again: no longer marked old.

**Save safety 3: save size and warnings** (done)
- The pause menu shows "Saves use 1.2 MB of about 5 MB" (`saveSizeText` in `save.js`, `SAVE_STORAGE` in `settings.js`), in red when nearly full (80%) or when the last Save failed. The Load list shows each save's size.
- A failed autosave shows a banner (and pauses); a failed Save shows a note and the red line. The earlier save stays. Saving when nearly full adds a warning to the note.
- Dev tools: Time > Fail next save (the next Save or autosave fails on purpose).
- To test: Esc: the size line is under the buttons. Dev tools > Fail next save, then Autosave now: a banner. Fail next save again, then Esc > Save: a red warning.

**Knowledge in heads, step 1** (done)
- Each villager knows techs (`villager.knows`). The village can use a tech while at least one living villager knows it (`this.known` is now worked out by `updateKnown()` in `research.js`). Only the villager who finishes a research project learns it. First villagers know the founding era's techs, newcomers what's common in their year (`commonKnowledge`), children nothing.
- When the last one who knows a tech dies, the death banner says the knowledge is lost, and the tech can be researched again.
- Villager info (I) has a Knows section ("only them" when nobody else knows it). The research tree shows "Known by 3" or "Known by Anne only", and the names in the strip at the bottom.
- `SAVE_VERSION` 3: the migration gives every villager of an older save what the village knew.
- Dev tools: Research > Finish project (the selected villager learns it), Learn all / Forget all / Starting for everyone, Selected > Forgets all.
- To test: select a villager, pick Masonry (T), dev tools > Finish project: the banner names them, the tree says "Known by ... only". Then Village > Health 0 on them: the death banner says Masonry is lost.

**Knowledge step 2: teaching** (done)
- New work `Teach` (before Research in `WORK`): an idle adult teaches a tech they know that fewer than `TEACH.wanted` (3) villagers know, the rarest first, to the closest villager who can learn it (from age 6, awake, not drafted). The teacher walks over like tending (`findTeachWork` in `research.js`, job `teach`).
- Each lesson gives learning points (`villager.learning`); at `TEACH.share` of the tech's cost they know it (Masonry: 8 lessons). Floating text shows "Masonry 3/8", then "learned Masonry". A villager with a teacher coming waits ("Learning Masonry") instead of taking new work.
- Villager info (I) > Knows shows "Learning Masonry 3 / 8". `SAVE_VERSION` 4 (learning points and lesson jobs are saved).
- Dev tools: Research > Selected > Finish learning.
- To test: research Masonry and Finish project with a villager selected; idle villagers soon teach it to others until 3 know it.

**Knowledge step 3: books** (done)
- `RECORDS` in `settings.js`: the ways knowledge is written down, one entry per medium with its years (only `book` for now, from 400 AD, needs Writing). The game makes one item per medium and tech (`book_masonry`, "Book of Masonry"), so copies are ordinary items: stockpile stacks, carried, stolen by raiders, saved. Carry markers are grouped (`ITEM_DOTS`), so all books share one.
- New work: **Write** (a villager who knows Writing writes one copy of each tech they know that has fewer than `RECORD_COPIES`, rarest first, at a research table, then carries it to the stockpile) and **Read** (a villager who knows Writing and not a tech that fewer than 3 know, or nobody knows, reads its copy at the stack; learning points like lessons). Order: Teach, Read, Write, Research.
- The death banner says when lost knowledge is written down. The research tree's strip shows "1 written copy". Jobs can bring their own time (`job.duration`).
- Dev tools: Research > Books: Write all, Remove all (the Stock tab hides books).
- To test: build a research table; villagers write books of Carpentry, Smithing and Woodland care. Finish Masonry (one villager), Books > Write all, then kill that villager: another reads the book and learns Masonry back.

**Event check: events over the years** (done)
- Checked `EVENTS` for later years: dated and year-limited events stop on time, nothing fires twice, days can't be skipped, and every name in the table exists. After 1348 only everyday events remain (see DESIGN.md, High priority 3, for what's still to decide).
- Year limits for events tied to a period: the four church feasts from 500, the tithe 779–1790, refugees and soldiers (their texts are about the Breton war) until 1364.
- `checkEventTable` (calendar.js) checks the table when the colony starts: an event that points at something missing is listed in the console, never happens, and shows in red in the dev tools Events tab ("broken: ..."). An event's day past the end of a season counts as its last day (`eventDay`), so a smaller `DAYS_PER_SEASON` can't silently drop events.
- To test: dev tools > Events: no red rows. Time > Go to a date: 1365, then Effects > warNearby > Start: Events shows refugees and soldiers "until 1364 AD".

**Clean-up: settings.js split into data files** (done)
- The big tables moved out of `settings.js` (now about 570 lines) into `js/data/`: `crops.js`, `tiles.js`, `items.js`, `techs.js`, `events.js`, loaded right after `settings.js` in `index.html`. The code was moved unchanged; nothing in the game is different.
- To test: start a new game and load an old save; the Build panel, the research tree (T), the fields (F) and the dev tools Events tab all work as before.

**Clean-up: villagers.js split by topic** (done)
- `villagers.js` (now about 500 lines: making villagers, newcomers, nextAction, walking) split into `health.js`, `eating.js`, `jobs.js` and `building.js`, loaded right after it. Whole methods were moved unchanged (checked line by line); nothing in the game is different.
- To test: play a few days: villagers eat, chop, harvest, plant, build and take down walls, get hurt and tended (dev tools raid), and an old save loads.

**Clean-up: colony-scene.js split by topic** (done)
- `colony-scene.js` (now about 400 lines: the class, `create`, `update`) split into `input.js` (the keyboard and mouse setup, moved out of `create` as `setupControls`), `modes.js`, `camera.js` and `selection.js`. Code moved unchanged (checked line by line); nothing in the game is different. High priority item 4 (large files) is done.
- To test: every key and click: B, G, Z, F, R, I, T, Esc, 1-9, Space, arrows/WASD, mouse wheel, drag-select, right-click orders, drawing walls and boxes; load an old save (camera and selection come back).

**Big villages, step 1: measuring speed** (done)
- Dev tools > Village > People: "Add 10 villagers" (no questions, even past the 12-villager cap). The status line at the bottom of the dev panel shows frames per second, the slowest frame of the last 3 seconds, and how many paths were looked for in the last second. Only the first ~12 villagers fit in the list on the right.
- To test: open dev tools (`), add 10 villagers a few times, mark trees and plans, and watch the speed at 1× and 3×.

**Big villages, step 2: faster paths, cap 30, scrolling lists** (done)
- Measured: 50 villagers at 10× still ran at about 85 fps, so only the cheap fix was done: pathfinding (`findPathToAny`) uses tile numbers and typed arrays instead of text names (same routes, quicker).
- `MAX_VILLAGERS` is now 30. The villager list on the right shows 12 rows (`VILLAGER_LIST_ROWS`) and the Villagers table 18 (`VILLAGER_TABLE_ROWS`); with more, the mouse wheel over them scrolls (the map doesn't zoom there). More newcomer colours (28), so villagers stay different.
- To test: dev tools > Add 10 villagers twice; scroll both lists with the wheel, click rows, draft; villagers still walk around walls and raiders still find their way.

**Clean-up: interactions between features** (done)
- Checked raids, spoiling, sickness, mood, wounds, drafting, children and events against each other. Three fixes: a bleeding villager waits for whoever is coming to tend them ("Waiting to be tended", `tenderOf`), like a learner waits for a teacher; sick villagers aren't taught (wasted lessons, and the teacher could catch it); drafted villagers eat when hungry while no enemies are on the map (they stay drafted).
- Dev tools: Village > Health > Bleeding.
- To test: Bleeding on one selected villager (they wait, someone bandages them); a sick villager gets no teacher; draft a villager, set Hungry: they eat, but during a raid they fight.

**Five eras that follow the calendar** (done)
- `ERAS` (settings.js) now has Prehistory (starts 2000 BC), Classical (100 AD), Middle Ages (1345, still the default), Early Modern (1600) and Modern (1850). Each era has a start year, the year it begins in France (`fromYear`: 600 BC, 476, 1500, 1789), its own raid size, raider name and newcomer names. The start screen shows all five, with a description.
- The era follows the calendar (`eraOfYear`, `eraNow`): the label top-left, newcomer and baby names, the raider name and raid size all come from the current year's era. A banner announces each new era. Nothing new is saved, so old saves load as before.
- Writing is now known from 600 BC and Smithing from 800 BC, so a Prehistory village has to research them. The hard winter text no longer mentions Martinmas.
- Dev tools: Time > Go to a date > Next era.
- To test: start each era from the start screen (year, label, newcomer names, raid banner). In Prehistory, Writing and Smithing are unknown (T). Dev tools > Time > Next era > Go to this date: a "new era" banner, and the label changes. An old save still loads.

**History for the Middle Ages after 1348** (done)
- About 25 new entries in `EVENTS` (data/events.js), 1349 to 1453: news on the timeline (the flagellants, Poitiers, the Jacquerie, Brétigny, the war again in 1369, the mad king, Orléans murdered, Agincourt, Troyes, Joan of Arc at Orléans, Reims and Rouen, Arras, hunger in 1438, Castillon and the end of the war). Some news gives everyone a short good or bad mood (`goodNews`, `badNews` in `MOOD_CAUSES`).
- The plague comes back in waves (1361, 1374, 1400, 1438): the news starts `plagueNearby`, which makes `plagueReturns` possible. Survivors are immune; children born since are not.
- Great Companies (1360–66) and écorcheurs (1435–44) come now and then, as effects that make raids likelier. Effects can now name the raiders (`raiders` in `EFFECTS`). New dues: the king's ransom (1361–69), the taille (yearly, 1440–1789), soldiers wanting food in the later war years. Later refugees too.
- New event condition `years` (several spans of years); `warNearby` now covers the war years up to 1444. The Breton-war refugees and soldiers start in 1341, Saint Anthony's fire in 1095, so they no longer show up in other eras.
- Dev tools: the Timeline tab has a heading for each era.
- To test: dev tools > Timeline > Go on an event (e.g. jacquerie, plagueAgain, joanOrleans); Effects > Start freeCompanies, then Events > raid > Run: the banner says "Routiers of a Great Company".

**History for the Early Modern era** (done)
- New file `data/events-early-modern.js`, 1562 to 1788: the wars of religion (Wassy, Saint Bartholomew, the Edict of Nantes), Henri IV killed, plague at Lyon (1628, a `plagueNearby` wave), La Rochelle, war with Spain and the Spaniards at Corbie (1636, maybe an army nearby), the Fronde, the revocation of the Edict of Nantes, the plague of Marseille (news only), the Flour War.
- Famines: 1661, 1693, 1709, 1740 and the hail of 1788 start `famineYear` (a bad harvest almost certain). The Great Frost (Winter 1708, i.e. January 1709) is 14 °C colder for 5 days (`greatFrost`).
- New disease: smallpox (`DISEASES.smallpox`, about one in five die, survivors immune), now and then from 1500 to 1800.
- Soldiers billeted for the winter in the war years (`soldiersQuartered`, food and wood), soldiers in the country in the wars of religion and the Fronde, and refugees of those wars.
- Clean-up: events.js had passed 800 lines, so the era history is now in its own files (`events-middle-ages.js`, `events-early-modern.js`) that add to `EFFECTS` and `EVENTS` with `Object.assign`.
- To test: start an Early Modern game; dev tools > Timeline > Go on greatFrost, greatFamine, saintBartholomew; Events > Run smallpox, soldiersQuartered. A Middle Ages save still loads and its events are all there.

**History for the Classical era** (done)
- New file `data/events-classical.js`, 58 BC to 451 AD: Caesar in Gaul and Alesia (with legions in the country in 58–51 BC), the Antonine plague (166) and the plague of Cyprian (252) as `pestilence` waves (the outbreak is smallpox), the martyrs of Lyon, Maternus's deserters (186–87), the Gallic Empire, the great invasion of 275, the Edict of Milan, Julian at Strasbourg, the Rhine crossing (406), the Goths in Aquitaine, Attila and the Catalaunian Plains (451).
- The Roman tax collector comes every autumn (`tributum`, 27 BC to 476): pay a tenth of the crops or hide the grain (raids likelier). War bands of Franks and Alamanni come now and then in 253–276 and 352–357; the raid banner names them. Refugees of the invasions.
- To test: start a Classical game (100 AD); the tax collector in autumn. Dev tools > Timeline > Go on antoninePlague, greatInvasion, attila; Effects > Start barbarians, then Events > Run raid: "Franks and Alamanni".

**Mill, oven and bread** (done)
- New buildings (Build menu, need the new tech "Milling and baking", known since 4000 BC): a **mill** (20 wood) and a **bread oven** (15 wood). Idle villagers fetch 4 grain (any kind, never the seed kept for the fields) and grind it into 4 flour at a mill, then fetch 4 flour and 1 wood and bake 5 bread in an oven.
- Bread is food: it goes stale fast (eaten first), and a meal with bread gives the memory "Ate fresh bread" (+4 mood for a day). Flour isn't eaten.
- Stock targets: the Stockpile panel (Z) shows flour and bread with − and + (5 at a time); villagers grind and bake while there's less than the target (start: 10 flour, 20 bread).
- New table `RECIPES` (`data/recipes.js`) and file `crafting.js`; adding a recipe is one entry. Save version 5: older saves get the new tech for everyone who knows anything.
- To test: dev tools > Stock: +100 wheat and +100 wood; build a mill and an oven (B); villagers grind, then bake; eat bread and check the mood in the info window (I). Change the targets in the Stockpile panel. An older save still loads and can build a mill.

**Hearths** (done)
- New building: a **hearth** (Build menu, 5 wood, no tech). Inside a room it holds up to 6 wood and burns when the room would be colder than comfortable without it (cold nights, winter): +10 °C to the room (less in rooms over 20 tiles), about 3 wood per day of burning. Flames show while it burns. Outdoors it does nothing.
- Idle villagers bring wood from the stockpile when a hearth in a room has less than 3 (new work "Fires", right after taking things down). It reuses the mill and oven's fetch-then-work steps (`craftPlan` in crafting.js).
- Hover a hearth: its wood and whether it's burning. The hearths' wood is saved (older saves: empty hearths).
- Dev tools > World > Hearths: Fill, Empty, and how many are burning.
- To test: build a room with a bed and a hearth; dev tools > Time > Next season until winter, or Dusk for a cold night; the hearth gets wood and burns, the room's hover temperature goes up, and villagers in it stay warm. Empty it and watch them get cold.

**Spears (defence against raids)** (done)
- New building: a **workbench** (Build menu, 15 wood, needs Carpentry). Idle villagers make a **spear** there from 3 wood (a new recipe in `RECIPES`), up to a stock target in the Stockpile panel (start: 3). The target counts the spears villagers hold too.
- A grown-up with no weapon walks to the stockpile and takes a spear (new work "Arm", before farming), and keeps it. Drafted, they fight with it: 8–14 damage instead of 4–8 with fists, and a reach of 2 tiles (also over a wall). The villager info window (I) shows their weapon. A spear is lost when its owner dies; raiders can steal spears from the stockpile.
- Saved with each villager (older saves: fists).
- Dev tools > World > Villager weapons: Spear for all, Fists for all.
- To test: dev tools > Stock: +100 wood; build a workbench; villagers make spears and take them (info window: "Weapon: Spear"). Spawn raiders (World tab), draft, and watch the spear hit from 2 tiles away.

**Clean-up: mill, hearth, spears** (done)
- Checked the three new features against drafting, orders, sickness, the Stop button, fleeing, death, children, raids, spoiling and old saves: they work together.
- Fixed: hearth flames vanished after loading a game. The Stockpile panel's "held" spear count now updates when a villager dies or the dev buttons change weapons.
- Faster: mills, ovens, workbenches, hearths and research tables are found from a list made when the map changes (`tilesByKind` in rooms.js), not by scanning the whole map.
- Noted, left as is: the tithe on crops doesn't touch flour or bread; a spear is lost when its owner dies.
- To test: a room with a burning hearth, Save, Load: the flames still show. Dev Spear for all: the Stockpile panel count updates. Mill, oven, workbench and research table still get used.

**Stone walls and rocks** (done)
- Rocks on the map (about 2% of tiles). Actions (G) > Mine rocks: villagers break them up and carry 6 stone each to the stockpile. Older saves get rocks on open ground when loaded (save version 6).
- Stone wall (Build, key 9; needs Masonry): 6 stone, slower to build, 300 health (wood: 120), and warmer: a stone room is 18 °C warmer than outdoors (wood: 12), so it stays comfortable on a normal winter night without a fire. Taking one down gives 3 stone back.
- Building plans can now cost any item (`item` on a plan or take-down in TILES; left out = wood).
- Doors can't be planned on a stone wall yet: leave a gap and plan the door there.
- Dev tools > World > Nature: Add rocks.
- To test: mark rocks with Mine rocks and watch the stone arrive. Research Masonry (dev Research: pick it, Finish project), build a closed stone room, and hover its floor on a winter night: warm without a hearth, a wooden room is not.

**Clean-up: loading never crashes on renamed things (review S1)** (done)
- `cleanSave` in save.js runs after the save upgrades and drops anything the game no longer knows: a disease (the villager is well again), a job, a recipe, a queued order, a map letter (becomes grass), a stock or carried item, a sapling's plant, a memory or immunity. What was dropped is listed in the browser console (F12).
- To test: load your saves (manual and autosaves); everything loads and plays as before, and the console shows no "dropped" warning.

**Clean-up: drafted villagers sleep and warm up (review C1)** (done)
- When no enemies are on the map, drafted villagers now warm up when cold and sleep when tired, as well as eat (they stay drafted). When raiders arrive they wake within half a second and fight.
- To test: draft a villager (R) and leave them drafted until night (or a cold winter day): they go to bed or warm up. Dev tools: spawn a raid while they sleep: they get up and fight.

**Clean-up: autosave before the day's events (review S2)** (done)
- The autosave now runs just before the day's events and is marked "events still to come" (`eventsPending`). Loading it runs that day's events right away, so a question (tithe, newcomer, refugees...) is no longer lost, and a dated event on an autosave day still happens. Random events are rolled again on load. Older saves: nothing pending.
- Still open: a manual Save while a question is on screen doesn't keep the question.
- To test: play until an "Autosaved" note, Load that autosave: any event of that day shows up again right after loading.

**Doors in stone walls** (done)
- A door can now be planned on a stone wall, like on a wooden one. The builder brings the door's full wood (8) and gets 3 stone back from the wall, which they carry to the stockpile. A table field `giveBack` on a plan does this. The door is still wooden (door styles by era could come later).
- To test: build a stone wall, choose Door in Build mode and drag over it: the wall shows a blue door shape; a villager brings wood, the wall becomes a door, and stone goes up by 3.

**Chronicle and end-of-run summary** (done)
- Every banner (deaths, births, events, raids, harvests, new eras, research...) is written into the village's chronicle with its date, plus the founding, newcomers joining and the first building of each kind. Press C (or Chronicle on the bottom bar): a summary (years survived, villagers now and at most, births, deaths, events weathered) and the entries, newest first (mouse wheel scrolls). Copy puts it all on the clipboard. When the last villager dies, the final banner shows the summary. Saved (save version 7; older saves start with "The chronicle begins").
- Dev tools, Village tab: Chronicle count and "Add a test entry".
- To test: start a game, press C ("The village is founded"); let a few events happen and build a first wall; Copy and paste into a text editor; save, load, press C again.

**Places tags (step 1 of continents)** (done)
- Every event, crop, tech and the book now say where they belong: `places: { france: 1 }`. The number is the severity there: 1 = as written, 0.5 = half the chance, half the sick, half the dues, half the raiders, half the effect days (`placeSeverity` in settings.js, `eventSeverity` in calendar.js). Events can also have an era range: `eras: ['medieval', 'earlyModern']`. Something not in the village's place doesn't happen (events), isn't shown (Farm panel) or is locked ("Not in ...", research). `checkEventTable` flags unknown places, non-number severities and bad era ranges. No gameplay change yet (France is the only place). Nothing new saved.
- To test: a new France game plays as before (all crops in the Farm panel, the tech tree the same); dev tools > Events: no event says "broken" or "not in France".

**Continents replace France (step 2 of continents)** (done)
- The start screen offers six continents: Europe, Asia, Africa, North America, South America, Oceania (no Antarctica: nobody lived there in any of the game's eras). Each has its own land (ground, trees, bushes, rocks, temperatures) and its own eras (`PLACES.x.eras`): when each era begins there, its description, raiders and names. `ERAS` keeps only the name, founding year and raid size; `eraData(place, era)` joins them and `eraOfYear(place, year)` works out the era. Europe is the old France, unchanged.
- The first three villagers are named from the place and founding era (Europe, Middle Ages: Marie, Jehan, Jeanne).
- Crops by continent, with four new staples: rice (Asia), sorghum (Africa), maize (the Americas), taro (Oceania). A new game starts with seed of every crop grown there (`startSeed`, `startingStock`).
- Techs' `knownFrom` and the book's `fromYear` can be a year per place (iron and writing arrive at different times; `placeValue`).
- Events: French history and feasts are Europe-only; harvest, newcomers, raids and the wet spring happen everywhere; the hard winter skips Africa and Oceania (half in South America); the flux is 1.5× in Africa; the Black Death also reaches Asia (0.8) and Africa (0.7).
- Save version 8: old saves (France) load as Europe. Dev tools, Time tab: a Place line (continent, era, when the era began there).
- To test: start a game on each continent and look at the land, the names, the Farm panel crops and the stockpile seed; dev tools > Events: French news says "not in ..." outside Europe; Time > Next era jumps to that continent's dates; load an old save: it says Europe.

**Diagonal steps (step 1 of better movement)** (done)
- Paths can now go diagonally (`STEPS` in settings.js). A diagonal costs about 1.4 straight steps and takes 1.4× as long to walk. No cutting corners: a diagonal is only taken if both straight tiles beside it are open, so nobody slips between two walls that touch at a corner. The search is now cheapest-first (Dijkstra, with a small `MinHeap` in map.js); new helpers `canStep` and `stepTime`. Steps use a linear tween, so a path is walked without slowing at each tile. Wandering steps can be diagonal too, and eyes look in 8 directions (`faceToward`, `drawEyes`). Raiders breaking in still go straight, one wall at a time. "Next to" (where villagers stand to work) is still the four sides. Nothing new saved.
- To test: send a villager across open ground and watch them walk diagonally; build two walls touching at a corner and send someone through the gap: they go round.

**One per tile (step 2 of better movement)** (done)
- No two characters (villagers or raiders) stand on the same tile. A character's `tileX/tileY` is set to the next tile when a step starts, so it doubles as the reservation (`occupantOf` in the new `movement.js`); nothing new is saved. Beds don't count (a little child sleeps in a parent's bed); characters already sharing a tile (a birth, an old save) simply move off.
- When the next tile of a path is taken: an idle villager there (wandering or Stopped) steps aside; otherwise the walker waits (`MOVE.blockWait`) and tries again, and after `MOVE.blockTries` tries looks for a way round the people in the way. Two villagers walking into each other head on swap places. Fighters look for a way round people first (`pathAroundPeople`). Wandering, fleeing and raider spawn spots skip taken tiles.
- To test: select several villagers and send them through a one-tile door: they go one at a time, nobody overlaps; walk someone into a wandering villager: the wanderer steps aside; watch a raid: raiders spread out instead of piling on one tile.

**Re-routing and the stuck check (step 3 of better movement)** (done)
- Before each path step, `rerouteIfWalled` checks the next tile can still be walked to (a wall built on it, or a diagonal's corner closed). If not, a new path to the same goal is found; with no way there any more, the villager gives up.
- Blocked by people: after `MOVE.blockTries` waits, one try at a way round them; blocked again (or no way round): stuck. `giveUp` drops the path and the job and decides again (the next queued order starts). A player's order shows a note ("Ada couldn't get there and gave up"); automatic work is just picked again. Multi-goal paths (stockpile, sides of a tree) prefer tiles nobody stands on (`shortestPath`). Dev tools: the status line counts "gave up (stuck)". Nothing new saved.
- To test: send a villager far away and build a wall across their path while they walk: they go round. Close a room off completely with someone heading inside: they give up with a note. Send a villager to a tile where another is working: after a few seconds, the note.

**Path lines (step 4 of better movement)** (done)
- Selected villagers show a faint line in their color along the path still to walk, then thinner lines on to each queued order in turn (`drawPathLines` in movement.js, every frame, only for the selection). Nothing saved.
- To test: select a villager, right-click far away: a faint line shows the route; Shift + right-click a few more spots: thinner lines join them in order; deselect: the lines go.

**Clickable alerts** (done)
- Small messages stack on the left under the effects (`alerts.js`, `ALERTS` in settings.js): "Cora is starving", "Bram is bleeding", "Ada has caught the plague", "Raiders spotted", walls broken, raiders stealing or getting away, a villager giving up on an order. Red for danger, orange for warnings; at most 5, each fades after 8 seconds; the same message again restarts its time. Click one: the camera slides to the villager (where they are now) or the spot. The colony calls `this.alert(text, target, color)` (camera.js). Not saved.
- To test: dev tools Village tab: set a villager's food to 0, give a wound, make someone sick; Events: a raid. Alerts appear on the left; click one and the camera goes there.

**Hover tooltips with real numbers** (done)
- A reusable tooltip (`addTooltip(thing, textFn)` in ui-scene.js; the text updates while it shows). Build buttons show what the building is for (`about` in each `build` of TILES), its cost and what you have, the research it needs, what's made at it (from `RECIPES`), and walls' warmth and strength. A new **Food** counter at the right of the bottom bar shows the food in stock and about how many days it lasts (red under `FOOD_LOW_DAYS`); hover it for each food, the seed kept back, food eaten per day (`foodPerDay` in eating.js, from the hunger numbers) and days left. Not saved (nothing new to store).
- To test: open Build (B) and hover each button; hover the Food counter, add food in dev tools > Village and watch the numbers change.

**Sound, step 1: interface sounds** (done)
- New `sound.js`: `loadSounds` (from the start screen's preload), `playSound(scene, key)`, and `clickSounds(scene)` so every button (hand cursor) clicks. Sounds are listed in `SOUNDS` (settings.js); files go in `sounds/` (click, open, place .ogg). Phaser uses HTML5 Audio (main.js) so files load from file://. "open" plays when a bottom-bar panel or the Esc menu opens, "place" when a wall line, box mark, stockpile or field is placed. Sound On/Off in the Esc menu, kept in the browser (not in saves). Missing files = silence, no errors.
- To test: put three .ogg files in sounds/, open index.html, click buttons, open panels, place walls; toggle Sound in Esc.

**Settings menu** (done)
- New `options.js` (loaded before settings.js): the player's options, kept in the browser apart from saves (`historia-options`; the old Sound Off carries over as master volume 0). New `settings-menu.js`: a Settings page (`makeSettingsPage`) in the Esc menu (replacing Sound On/Off) and on the start screen (top right). **Master volume** and **Interface sounds** (steps of 10%); **UI size** (`UI_SIZES`: Normal 800×576, Small 1000×720, Smaller 1200×864: the game's drawing size, so a smaller UI shows more map; needs a reload); **Fullscreen** (remembered: the first click goes fullscreen again); **Colourblind colours** (`PALETTES`: blue/orange instead of green/red). Meaningful colours now come from `COLORS` (good/bad text, alerts, food bars, starving, take-down marks, known techs).
- To test: Esc > Settings: change volumes, try Small UI + Reload, Fullscreen, Colourblind (look at food bars, mood lines in the info window, alerts, a wall marked to take down); reload the page and check everything is kept.

**Tutorial hints and the H help screen** (done)
- New `data/help.js`: `CONTROLS` (moved from pause-menu.js; added F and H) and `HINTS` (one line each: id, when it shows, text). New `hints.js`: a hint box at the top that pops up the first time you do something (start, select, order, open Build/Actions/Stockpile/Farm/Research/Villagers/Chronicle, draft, a raid). Each shows once; seen hints and on/off are kept in the browser (options), not in saves. "Got it" / "No more hints" on the box; Settings has Tutorial hints On/Off and Show again. **H** opens the Controls page directly (paused); H or Back closes it. Dev tools > World > Hints: show all again, hide.
- To test: start a game (welcome hint), select a villager, right-click a tree, press G, B, Z, F, T, R; press H twice; Esc > Settings > Tutorial hints.
- Placement fix (from screenshots): the hint box now sits in the bottom-right corner above the bottom bar (300 px wide), moves up above an open panel that reaches it (Villagers, Research, Chronicle), and when a panel is too tall it goes to the top, wider, between the status lines and the villager list (`layoutHint`, `sizeHint` in hints.js).

**Name your village, and surnames** (done)
- Start screen: a "Name your village" box. You type the name yourself; while the box is empty it shows a grey suggestion for the place and era (`villageNames`), used only if you leave it empty. Enter starts the game. The name shows top-left, in the founding chronicle entry, the Chronicle summary and Copy text ("Chronicle of …"), the load banner and the final banner. Saved (save version 9: older saves get a fitting name).
- Villagers have first names and surnames (`surnames` per place and era, new `data/names.js`; prehistory and before contact: made-up clan names like "of the Oak"; China writes the surname first). The full name shows everywhere. The first three and newcomers get unrelated surnames; children take the father's (the mother's with no father). Old saves keep their one-word names. Name columns in the villager list and table are wider.
- To test: type a name on the start screen and start; check top-left, the Chronicle (C) and Copy; change place/era to see the suggestion change; wait for a child (dev tools) and check its surname; save and load.

**Choice events, raids of their own, banner texts in the data** (done)
- New `run: 'showChoice'` (new `js/choices.js`): an event entry with `choices: [{ label, outcomes, needs, then }]`. Outcomes come from the `CHOICE_OUTCOMES` table: `addItems`, `takeShare`, `memory`, `effect`, `raid`, `sick`, `addVillager`, `learnTech`. `needs` hides a button the stockpile can't pay for; `then` shows a second banner; the choice goes into the chronicle. `checkEventTable` blocks a broken choice entry (shown in the dev tools). Example: the `peddler` (trade wood for bread, stone for a spear).
- A raid event uses its own `size`, `who`, `title` and `text` (`checkRaid(key)`), so a Viking raid can be one more entry.
- Banner texts moved into the data: raid, newcomer (with its Welcome / Turn away buttons), harvest titles, and the new-era banner (`NEW_ERA`), filled in with `fillIn` (settings.js).
- To test: dev tools (`) → Events → run `peddler` with and without 20 wood / 10 stone; run `raid`, `newcomer`, `harvest` (same texts as before).

**Quarantine and Smithing do something** (done)
- Techs can have a `does` text (shown in the tree and the "Research complete" banner); recipes can have a `tech` (only made while the village knows it, listed under "Unlocks").
- **Quarantine:** sick villagers with a catching disease rest in their bed (no bed: stand still) instead of wandering, and their sickness only passes to people in the same room (walls keep it in).
- **Smithing:** mining a rock may also give 1–2 iron ore (`MINE_FINDS` in settings.js). The workbench makes **iron spears** (2 wood + 1 iron ore; stronger than wooden spears), with their own stock target. Villagers with a wooden spear swap it for an iron one when one is in stock.
- Dev tools: Fighters → "Iron spear for all".
- To test: dev Research → Learn all, then Village → Sickness → plague: the sick go to bed and stay there. Mine some rocks (Middle Ages village): iron ore appears; with a workbench, iron spears get made and villagers swap. Load an older save.

**Children are fast** (done)
- Children fleeing from enemies run at `AGE.childStepTime` (180 ms a tile, settings.js), never slowed by hunger or tiredness. Faster than any adult (250 ms on an order) and any raider (350 ms), so a fleeing child can't be caught. Wandering and walking stay at the normal speed.
- To test: dev tools → have a child (or wait for one), start a raid: the child runs off faster than the raiders and stays unhurt.

**Stockpile hover shows one stack** (done)
- Hovering a stockpile tile no longer lists everything in stock. It describes only the stack on that tile: "Berries: 10 (35 total in stock)", whether that food spoils (slower under a roof) or keeps, and how much is kept back as seed. An empty tile says "Stockpile (empty)".
- To test: hover different stacks in the stockpile; hover an empty stockpile tile.

**Rocky hills with iron ore** (done)
- Rocks are solid grey squares that melt into one shape (a dark edge only where the hill ends: `joins` in TILES). They come in hills and ridges, not one by one (`HILLS` in settings.js, `terrain.js`): stretched ovals with ragged edges, never close to the stockpile, and a hill never cuts off part of the map (a closed-in valley becomes rock). `rockChance` per place is the share of the land that is rock (the Andes are the rockiest).
- Iron ore sits in veins inside some hills: "Rock with iron ore" (`ironRock`). Mining it gives 3 stone and 2–4 iron ore, with or without Smithing (Smithing is still needed to forge iron spears). What any rock gives is its `mined` in TILES; `MINE_FINDS` is gone. More ores later = one line in `HILLS.veins`.
- Old saves (version 10): their scattered rocks stay, and about 1 in 7 become iron ore rock. Clean-up: making the map moved to `terrain.js` and pathfinding to `pathfinding.js` (map.js was past 800 lines).
- Dev tools: World → "Add a hill" (replaces "Add rocks").
- To test: start new games (Europe, then the Andes) and look at the hills and ore. Mark a hill with Actions → Mine rocks: villagers mine it from the outside in, and ore tiles give iron ore. Load an older save.

**Stability (politics step 1)** (done)
- The village has one Stability number (0–100). It is the villagers' average mood plus causes that touch everyone: food for weeks (+5) or running out (−10), raiders in the village (−10), raided not long ago (−8 for 10 days), sickness (−3 per sick villager, at most −15), villagers worn out (−2 each, at most −10). The table is `STABILITY_CAUSES` in `data/politics.js`; a new cause is one line.
- Each morning it moves up to 5 toward its target. Stable (70+): everyone works 15% faster; unrest (below 30): 25% slower. This replaces mood's own work-speed effect (mood still decides couples and children).
- Shown top-left ("Stability: 62 (stable) ↑") and in the new Politics panel (P, or Politics on the bottom bar) with every cause. The bottom-bar buttons are a little narrower so all nine fit.
- Saved (save version 11: an old village starts at its villagers' average mood).
- Dev tools: Politics tab (change or set stability, a day's move, add a village memory).
- To test: press P and look at the causes; start a raid (dev tools) and watch "Raiders" and "Raided" appear; make villagers sick; Set 10 and see work slow down; save and load, and load an older save.

**Resurrect 64 palette for the map** (done)
- Tiles, crops, hearth flames, stockpile, room floors and each place's ground now use the Resurrect 64 palette, so the code-drawn map matches PNG sprites made with it. Saplings take their place's leaf colour. UI, villagers and items keep their old colours for now.
- To test: start a game on each continent and look at the ground, trees, bushes, hills, fields with crops, and built walls, doors, beds, tables, hearths, mills and ovens.

**Resurrect 64 for the interface, villagers and items** (done)
- Every other colour (panels, buttons, text, villagers, newcomers, items, raiders, dev tools, the page background) now uses Resurrect 64: each one moved to its nearest palette colour, with dark greys picked by hand so panels, buttons and hover states still differ, and 28 different newcomer colours. The colourblind palette is unchanged.
- To test: open every panel and menu (bottom bar, pause menu, settings, research, chronicle, politics, villager info, dev tools, start screen) and check text is readable and buttons show when they're on; let newcomers join; look at items in the stockpile.

**PNG sprites for tiles** (done)
- A tile in `TILES` can have `sprite: 'name'`: the PNG `sprites/name.png` (32 × 32) is drawn instead of its code-drawn shapes; without one, or if it's missing, the shapes are drawn as before. Grass's sprite is the ground under every tile (it replaces the place's ground colours). A test grass sprite (Resurrect 64 greens) is included.
- PNGs are packed into `js/data/sprite-files.js` by `pack-sprites.bat` (or `node tools/pack-sprites.js`), because a page opened by double-click can't load PNG files as textures. Loading: `sprites.js`. The map picture now uses sharp (nearest) pixels when zoomed.
- To test: start a game and see the speckled grass everywhere; zoom in (sharp pixels); edit `sprites/grass.png` in Aseprite, double-click `pack-sprites.bat`, reload. Delete or rename the PNG and pack again: the old ground colours come back.

**Turned grass** (done)
- With `spriteTurns` on grass (TILES), each tile's grass sprite is turned (0/90/180/270°) and maybe mirrored, picked from its position (always the same, nothing saved), so the ground doesn't look like one stamp repeated. The ground is drawn once into its own texture (`groundTexture` in map.js) and reused by every `drawMap`.
- To test: start a game and look at the grass: no repeating grid; it looks the same after saving and loading. Remove `spriteTurns: true` to compare.

**Political power (politics step 2)** (done)
- A second village number (`POWER`, `POWER_CAUSES` in `data/politics.js`): each morning political power goes up by 2 / 1 / 0.5 (stable / uneasy / unrest), and down for crises left alone: villagers starving, freezing (no warmth left), wounds untended. It stays between 0 and 200. Shown top-left under stability and in the Politics panel (P), with every cause. Choice outcomes `{ power: 20 }` and `{ stability: -5 }`. Nothing spends it yet (policies and decisions come next). Save version 12 (old saves start at 0). Dev tools, Politics tab: Power -50, +50, Set 0, Set max.
- To test: watch power rise each morning (Politics tab "A day's move" for a quick one); let villagers starve and see the per-day number drop; save and load; load an older save (power 0).

**Policies (politics step 3)** (done)
- `POLICIES` in `data/politics.js`: standing rules, enacted in the Politics panel (P, right side) for political power, with a daily upkeep in power and a stability change (both listed with the causes). Rationing (meals use 40% less food), Long workdays (work 15% faster, tire 30% faster), Day of rest (work 10% slower, stability +6). Modifiers multiply through `policyFactor` (politics.js). Repealing is free. Enacting and repealing go in the chronicle. Save version 13. Dev tools, Politics tab: Policies buttons turn one on or off for free.
- To test: dev tools Power "Set max", open Politics (P), Enact Rationing: power drops by 20, stability's target goes down 8, the food days count goes up; Repeal. Save and load with a policy on.

**Decisions (politics step 4)** (done)
- `DECISIONS` in `data/politics.js`: one-off acts in the Politics panel (P, right side, under Policies) that cost political power and then wait a cooldown. Their outcomes reuse `CHOICE_OUTCOMES` (shared `runOutcomes` / `checkOutcomes` in choices.js); optional `needs` (items) and `when` (a colony method). Hold a feast (a tenth of the food, a feast memory; 25, 60 days), Appeal for calm (stability +10; 30, 30 days), Call for settlers (a newcomer joins if there's room; 40, 90 days). Broken entries are warned in the console and hidden (`checkDecisionTable`). Taken decisions go in the chronicle. Save version 14. Dev tools, Politics tab: Decisions "All ready".
- To test: dev tools Power "Set max", Politics (P), Take "Appeal for calm": power drops 30, stability +10, the button shows "In 30 days"; "All ready" in the dev tools resets it. Try a feast and the settlers; save and load during a cooldown.

**Leaving (politics step 5)** (done)
- `LEAVING` in `data/politics.js`: each day while stability is below 20, a 30% chance that the unhappiest grown-up (mood below 35) leaves for good, with their partner and their children (`checkLeaving`, `leaveVillage` in politics.js). Never the whole village. A banner says who left (and any knowledge lost); the chronicle summary counts who left. `removeVillager` (health.js) is the shared clean-up for dying and leaving; `killVillager` uses it. The Politics panel warns in deep unrest. Save version 15. Dev tools, Politics tab: Leaving "Someone leaves".
- To test: dev tools "Someone leaves" (the unhappiest grown-up and family leave; a banner). Or Stability "Set 10" with unhappy villagers and let days pass. Save and load after someone left.

**Strike (politics step 6)** (done)
- `STRIKE` in `data/politics.js`: each day while stability is below 30, a 10% chance of a strike. It is an effect (`EFFECTS.strike`: shown top-left with days left, saved). Grown-ups do no work of their own and refuse work orders (they still eat, sleep, keep warm, tend wounds, fight when drafted; idle ones show "On strike"); it costs 1 power a day. The banner lists the demands: Give in (harsh policies repealed, a tenth of the food shared, a feast memory, stability +10), Break the strike (40 power, stability -10), or Wait it out (5 days). `hasEffect` / `endEffect` added to calendar.js. Dev tools, Politics tab: Strike "Start / end".
- To test: dev tools Strike "Start / end": the banner; villagers stop working, a right-click on a tree says "On strike"; try each answer. Save and load during a strike.

**Clean-up pass after politics** (done)
- Checked how power, policies, decisions, leaving and strikes work with the older systems. Fixed: during a strike villagers still tend wounds, refuel hearths and take spears (`duringStrike` in `WORK`), and queued work orders are refused too (`startOrder`); the Politics panel is 760 wide (it went past the screen at the Normal UI size), with policy and decision texts wrapping and stacked; outdated texts (panel note, the P control, the Politics hint, file comments).
- To test: start a strike (dev tools) and make someone bleed: a striker tends them; Shift-queue a chop: refused. Open Politics (P) at the Normal UI size: the whole panel shows.

**Top bar** (done)
- A bar along the top (`top-bar.js`, `TOP_BAR_HEIGHT` in settings.js): on the left Menu, the speed buttons and the date; on the right Stability, Power and Food (~days left, red when low; moved from the bottom bar). Hover them for details; click Stability or Power for the Politics panel. The other cards on the left (place and era, harvest, research, temperature, effects, alerts) and the villager list now start below the bar; the camera can scroll the top map row clear of it.
- To test: check the bar's buttons and tooltips, click Stability (Politics opens), scroll to the top edge of the map (the first row shows), and try the Small and Smaller UI sizes.

**Burials and graves (politics step 8)** (done)
- Whoever dies (a villager or a raider) leaves a body where they fell (`burial.js`). Draw a graveyard in the Stockpile panel (Z: Draw / Remove graveyard). An idle villager (also during a strike) carries the body to the nearest free plot and lays it to rest. The grave depends on the era (`burial` in `ERAS` and `PLACES` eras, `BURIAL_STYLES`): Europe has a mound in Prehistory, a pyre in Classical times (5 wood, fetched first; leaves an urn) and a churchyard cross from the Middle Ages on; other continents have mounds early on and plain graves later. Hover a grave to see who lies there. Each villager's burial goes into the chronicle ("Laid to rest"), and the summary counts them. Raiders get unnamed graves and no chronicle entry.
- A body left lying for a day lowers everyone's mood ("The dead lie unburied" −6; raiders −3). From day 2 (from day 1 for someone who died with a spreading sickness) a body may make someone within 8 tiles sick (`BURIAL`). With no free plot, the death banner, an alert and the hover say so. The new hint is 'body'. Save version 16.
- Dev tools, World tab, Burials: Graveyard at screen centre, Rot bodies, Spread now, Bury all now.
- To test: kill a villager (Village > Health "0 (dies)"), draw a graveyard and watch someone carry and bury them; try Classical (Time > Era) for the pyre and its wood; kill raiders; leave a body to see the mood and the sickness; save and load with a body being carried.

**Bug fixes: playtest round** (done)
- Villager list (top right): wider (`VILLAGER_LIST_WIDTH`, 260), so full names fit; a very long one is cut with "…".
- No more blank box top-left: the effects line hides when no effect is on.
- One order's path line now reaches the tree or bush itself, like queued orders' lines.
- Top bar: no overlap at Normal size. Shorter date ("Autumn 10, 1345 AD"; hover it for the full date and the era), narrower speed buttons, "Stability 55", "Power 120 (+1.5)", "Food ~12 days"; if it's still too full, the power drops its "(+1.5)". The PAUSED sign is shorter.
- To test: Normal UI size on day 10 or later with stability 10+: nothing overlaps; give one chop order: the line reaches the tree.

**Doors turn to walls, beds turn with Q / E** (done)
- `turns` in `TILES`: a door (and its plans) turns by itself to fit a wall running up and down; a bed (and its plan) is turned by the player with Q / E in build mode before placing it. The bed shows under the mouse the way it will face, and the owner dot turns with it. Turns are saved per tile (`tileTurns`, save version 17). (A turning tile with a sprite PNG isn't turned yet: none has one.)
- To test: build a door in a wall going up and down (it turns); pick Bed, press Q / E (the outline turns), place it, save and load (it keeps its turn).

**The inside of hills is hidden** (done)
- Rock with rock on all 8 sides (`hidesInside` in `TILES`) shows as dark "Unexplored rock" (`UNEXPLORED_ROCK`): no ore shows, and the hover says nothing more. Mining next to it reveals it at once. Worked out from the map, nothing saved.
- Dev tools, World tab: Inside hills, Show / hide.
- To test: look at a big hill (dark inside); mine into it (Actions, Mine rocks): the rock beside each mined tile shows, with its ore.

**Questions survive a save; banners with 3 answers** (done)
- Banners that are showing or waiting are saved (`banners`, save version 17), questions too: each question is plain data (an "ask", `ASKS` in choices.js: choice events, dues, newcomers and refugees, throwing away bad food, the strike), and loading shows them again after "Game loaded".
- Banners show as many answer buttons as needed (in a row, or one under the other): the strike's "Wait it out" was missing when "Break the strike" could be afforded.
- To test: when a newcomer asks to join, Save (Esc), then Load: the question comes back after "Game loaded". Start a strike with 40+ power (dev tools): three buttons.

**Sick villagers leave the fight** (done)
- A drafted villager who falls sick is undrafted ("... is too sick to fight") and goes to rest. Drafting them again is allowed (a note says they'll fight sick).
- To test: draft someone, make them sick (dev tools, Village > Sickness): undrafted with an alert; draft them again: they stay drafted.

**Research tree: era tabs and scrolling** (done)
- Each tech goes in the tab of the era when it arrived in the village's place, from its own dates (`fromYear`, else `knownFrom` there; `era` only for a tech with no date: Masonry, Classical). Europe: Prehistory: Milling and baking, Carpentry, Woodland care, Smithing; Classical: Writing, Masonry; Middle Ages: Plate armour, Hand cannon, Quarantine, Printing press. In North America, Smithing and Writing are Early Modern (they came with the Europeans). The boxes lay themselves out (each under the techs it needs, left to right by year), so `col`/`row` are gone. The tree has one tab per era with techs ("Classical 2/2": known of all) and opens on this year's era. A need in another tab is named in the details ("Needs Smithing (Classical tab)"). A tab bigger than the window scrolls with the mouse wheel (Shift: sideways).
- To test: open Research (T): Middle Ages tab in 1345; click the other tabs (Smithing is in Prehistory); point at Plate armour (needs Smithing, Prehistory tab); start a game in North America: Smithing and Writing are in Early Modern.

**UI overhaul, step 1: screenshot tool** (done)
- `tools/screenshots.js` (or `screenshots.bat`) takes pictures of every screen (start screen, every panel and research tab, info window, menu pages, a banner, every dev tab) with headless Chrome or Edge, at all 3 UI sizes, into `screenshots/<size>/` (not saved to GitHub). The game opens the screen itself when its address has `?shot=NAME` (`js/shots.js`: the size, no hints or sound, a seeded random so the map is the same each time; nothing is stored). Plan for the rest: `PLAN-UI.md`.
- To test: double-click `screenshots.bat` and look in the `screenshots` folder (`node tools/screenshots.js build --size small` for just one).

**UI overhaul, step 2: one UI kit, close buttons, layouts that fit every size** (done)
- New `js/ui-kit.js`: `THEME` (fonts, text sizes, colours, button looks, layers) and makers every screen now uses (`uiText`, `uiButton`, `paintButton`, `layoutFlow`, `uiTabs`, `uiCloseButton`, `uiWindow`, `fitText`, `panelArea`...). The in-game UI (cards, top and bottom bars, panels, info window, banner, alerts, hints) is moved onto it; the picked and greyed button colours are the same everywhere.
- Bottom-bar panels come from one table (`BOTTOM_PANELS` in bottom-bar.js); each bar button has a tooltip with its key. Every panel, the info window and the dev tools have a close X. Panels are solid and drawn over the villager list.
- The mouse wheel scrolls whatever is on top (`addWheelTarget`): over a panel it no longer scrolls the villager list under it, and over a window or panel the map doesn't zoom.
- Fits every UI size: the villager list, the Villagers table and the Chronicle show more rows at Small and Smaller; Villagers, Research and Chronicle panels are as wide as the screen; Research and Chronicle are taller at bigger sizes. Chronicle entries are cut to fit, and pointing at one shows all of it. The info window stays on screen (a second column when it's too tall).
- Also: the effects card and the info window's green and red lines follow the colourblind setting at once; the list and the table say "(sick)" the same way; tooltips on the draft hand and the food and health bars. The Villagers table moved to `js/villagers-window.js`.
- To test: open and close every panel (button, key, X, Esc); scroll the Chronicle or Villagers table with the wheel over the part that covers the villager list; turn on Colourblind colours and open a villager's info (I); try Small and Smaller UI sizes (Settings).

**UI overhaul, step 3: menus and start screen on the kit** (done)
- The pause menu, the Settings page and the start screen use the kit (`uiButton`, `uiModal`, `paintButton`): picked buttons are yellow everywhere (the UI size buttons were olive), empty save slots grey the same way.
- Positions come from lists instead of fixed numbers: the pause menu's window fits the page showing (no more tall empty box), the Settings rows are a list (`SETTINGS_ROWS`), and the start screen is stacked and centred, with place and era rows that wrap if more are added.
- The Controls page (H) is as wide as its longest line, and when the screen is too short for every control (the Normal size) it shows "1-19 of 21" and scrolls with the mouse wheel. The dev tools key reads "` (under Esc)".
- To test: the start screen, its Settings and Load; Esc in game: every page (Load, Controls, Settings, Quit); H at Normal size: scroll the list with the wheel. Try all 3 UI sizes.

**UI overhaul, step 4: Build and Actions in groups** (done)
- The Build and Actions panels show one button per group (Build: Structure, Furniture, Production; Actions: Plants, Mining). Click a group to show its choices under it, click it again to hide them; one group is open at a time. The group holding what's picked is yellow, so B and a drag still builds a wall.
- Groups are data: `BUILD_GROUPS` (data/tiles.js) with `group` on each `build`, `ACTION_GROUPS` (settings.js) with `group` on each action; one with no group goes into "Other" (`menuGroups`). The tables keep their order; `BUILD_MENU` / `ACTION_MENU` are display lists.
- The header says what's picked ("Wall · 5 wood (40 in stock)", "Chop trees · Marked: ..."), a grey line explains the drag (and Q / E for beds), and Actions buttons have tooltips (`about` in ACTIONS).
- Keys 1-9 in build mode pick in the panel's order (`BUILD_KEYS`: Wall, Door, Stone wall, Bed, Hearth, Research table, Workbench, Mill, Oven) and open that group.
- To test: B: only the groups show; open Production, then Structure; press 2 (Door), then drag on a wall; G: open Plants and Mining, hover the buttons.

**UI overhaul, step 5: tabs in big panels** (done)
- Politics (P) has three tabs: Overview (stability, power and their causes), Policies and Decisions. It now fits left of the villager list, the top right shows stability and power on every tab, a greyed button says why in its tooltip, and each decision shows its cost and wait. A tab too tall for the screen scrolls with the mouse wheel (`layoutBlocks` in ui-kit.js), and Overview makes more rows when there are more causes (no lines dropped).
- Stockpile (Z) has three tabs: Areas (draw or remove stockpile and graveyard), Stock targets (− / +) and In stock (new: every item the stockpile holds, in columns). Stockpile mode stays on whichever tab shows.
- The villager info window (I) has three tabs: Overview, Home & mood, Knows (`tab` on each `VILLAGER_INFO` entry, `VILLAGER_INFO_TABS` in settings.js). It is as wide as the villager list, and remembers its tab.
- To test: P: click each tab, enact a policy, hover a greyed button; Z: each tab, set a stock target, draw a stockpile from the In stock tab; I: switch tabs while clicking other villagers. Try all 3 UI sizes.

**UI overhaul, step 6: sort and filter buttons** (done)
- Villagers table: filter buttons on the title line (All, Adults, Children, Drafted, Sick or hurt: `VILLAGER_FILTERS`) and column headings that sort (#, Name, Doing, Food, Health: `VILLAGER_SORTS`; click once for ▲, again for ▼; the sorted one is yellow). Only what shows changes: "3 Ada" is still Ada's number key, and the order keeps up as food drops or someone falls sick.
- Chronicle: filter buttons by kind (All, Events, People, Village, Buildings, Burials, Knowledge: `CHRONICLE.kinds` in settings.js) and Newest first / Oldest first. `addChronicle` and `showEvent` take an optional kind (none: event); births, deaths, policies, first buildings, burials and research pass theirs.
- Stockpile, In stock tab: sort by Name or Amount.
- Save version 18: chronicle entries keep their kind; older saves load with every old entry as an event.
- To test: dev tools, Village, add 10 villagers; open Villagers: click Food twice, try each filter, draft someone and pick Drafted. Chronicle: click People, then Oldest first. Load your old save: its entries show under Events.

**UI overhaul, step 7: dev tools A–Z, and split** (done; the UI overhaul is finished)
- The dev tools tabs are in A–Z order (Effects, Events, Politics, Research, Stock, Time, Timeline, Village, World), and the panel opens on the last tab used (also after loading a game). Long lists inside are A–Z too (sorted copies): yearly and now-and-then events, effects, stock items, diseases (Cure all last), policies, memories (Clear last). The Timeline stays in date order, and scales of buttons (Full, Hungry, Starving) stay as they were.
- `dev-tools.js` was split: it keeps the shortcuts (colony methods), and the panel moved to the new `js/dev-panel.js`, now on the UI kit (its buttons, tabs and texts; the open tab is orange). The status lines at the bottom no longer run under the page buttons, and long texts (Time > Place) are cut to their column.
- To test: press `: the tabs are A–Z; Events, Effects and Stock lists are A–Z; Run an event, Start an effect, +10 an item; close and reopen: same tab. Load a game and press ` again: still that tab.

**Seed corn: the seed is kept for the fields**
- Villagers never eat the seed kept back for the fields (one per unsown field tile) on their own any more, even when nothing else is left. A new decision in Politics (P), **Eat the seed corn** (free, stability -5), lets the hungry eat it for 5 days (an effect shown top-left).
- The top bar's "Food ~N days" no longer counts the kept-back seed; its tooltip says how much is kept and how to eat it.
- Kept-back seed doesn't rot in the stockpile (only the food above it spoils).
- To test: draw a 10-tile barley field in winter; in dev tools Stock set all food to 0, then barley to 10: villagers go hungry but leave the barley. Politics → Eat the seed corn: they eat it.

**History for every era, step 1: villagers away, Prehistory and Classical** (done)
- Villagers can be sent away by events (`AWAY` and `AWAY_GROUPS` in data/events.js, new `js/away.js`): with the army, the militia, labour service, hiding, a voyage, the goldfields. When their time is up they walk back in from the edge, or die away, or stay; some kinds are gone for good (new land). Top-left shows who is away and the days left; their knowledge is missing until they return; partners stay partners; they count toward the 30-villager cap. Never fewer than 2 grown-ups stay home.
- New outcomes: `sendAway` and `burnFields`; choices can cost power (`needs: { power: 15 }`); events can need people (`people: 'men'`); effects can slow work (`work`). Save version 19.
- New history: Bronze Age collapse (Europe, 1200 BC: worn-out tools, war bands, families leaving), farmers moving on (Africa, from 1100 BC), Persia in Egypt (Africa news, 525 BC), Hannibal (218 BC), Caesar's foragers and levies, the Han pestilence (Asia, 171), Cyprian (Africa news), the Huns (Europe news, 376), the steppe peoples in northern China (304–439), the Huns burning the fields (451).
- Dev tools, Village: Away: "Send selected away (1 day)", "Bring everyone back now".
- To test: dev tools, Events, run `gallicLevy`, Send two young men: they go, top-left says "With the army"; Save, Load, then Village > Bring everyone back now. Run `hunsBurnFields` with a sown field: Hide in the woods.

**History for every era, step 2: raid captives and the Middle Ages** (done)
- Raids can take captives (`captives` on a raid event, a `raid` outcome or `refuseRaid`): when the raid is over, if any raiders got away, they carry off up to that many villagers who weren't drafted (one per raider who escaped), for good. The raid-over banner names them; everyone mourns. Never the last 2 grown-ups. Saved with the raid.
- New history: the plague of Justinian (Europe 543; news in Asia and Africa), the Vikings (799–911: news, and "Northmen!" raids with 1 captive), Norse voyages to Vinland (Europe and North America, about 1000–1020: young people may go on a voyage), the Mongols (northern China 1211–1234: news, raids, food and men taken; news in Europe 1241), plague waves in Asia and Africa (1350–1450), Mali's decline (Africa: Timbuktu 1433, families leaving), the Inca (South America from 1470: the yearly mita sends 2 workers away for a season, and a share of the harvest).
- To test: dev tools, Events, run `vikingRaid`; don't draft anyone, let a Northman escape: the raid-over banner says who was carried off. Run `mita` (Send two workers): they come back after 10–20 days. Run `norseVoyage`.

**History for every era, step 3: Early Modern and Modern** (done; the user's list of events is finished)
- Early Modern: slave raids with 2 captives (Africa 1550–1850; North America 1670–1715, the Carolina slave trade), news of Africans brought to Peru (South America); the Qing conquest (Asia, 1644: news, dues, a levy until 1650); the Bambara kingdom of Ségou (Africa, 1712–1755: news, a levy, tribute); the American Revolution (North America 1775–1783: news, militia call-ups for a season, army foragers; Europe: news of the French alliance, 1778).
- Modern (new `js/data/events-modern.js`): the French Revolution (the Bastille, the end of the dues, the levée en masse; levies 1793–99, requisitions 1793–95), Napoleon (emperor 1804, conscription 1804–14 with "pay substitutes", billeting 1803–15, Moscow 1812, Waterloo 1815), Haiti and Mexico as news (North America), the wars of independence in Peru (1820–24: news, levies, requisitions, Ayacucho), the Fulani jihad (Africa 1804–12: news, more raids, families fleeing to the hills and coming back; Sokoto 1809), and the gold rushes (North America 1849–55, Oceania 1851–60: villagers may go to the goldfields for 1–4 years).
- To test: dev tools, Events, run `slaveRaid` without drafting anyone: up to 2 are carried off. Run `goldFever` and Let them go: top-left "At the goldfields". Run `napoleonConscription`: three choices. Timeline: dated news in each place.

**Storyteller: Gentle, Steady, Cruel** (done)
- The start screen has a Storyteller row (`STORYTELLERS` in data/events.js). It only changes bad random events (`isBadEvent` in calendar.js): random raids, outbreaks and dues (`STORYTELLER_BAD_RUNS`), plus events marked `bad: true` (the wet spring and hard winter warnings). Dated history and yearly events never change.
- Gentle: bad events half as often, raids ×0.7, 20 quiet days after each one. Steady: as before, 10 quiet days. Cruel: ×1.5 as often, raids ×1.3, 3 quiet days. During a quiet spell no other bad random event comes.
- The start screen squeezes its gaps (and a smaller title) when it doesn't fit, so it still fits the Normal UI size.
- Saved (save version 20); older saves play as Steady. Dev tools, Events (top): switch the storyteller, see the quiet spell's days, End it.
- To test: pick Gentle, start; dev tools > Events: `raid` shows half its usual chance. Wait for a real raid (or set Cruel to get one sooner): bad events then show "quiet spell". Save, Load: same storyteller.

**Villager traits** (done)
- Each villager has one or two traits (`TRAITS` in new `js/data/traits.js`): Hard-working (works faster), Glutton (hungry sooner, unhappy when hungry), Night owl (to bed later, tires slower), Brave (flees only when enemies are close, hits harder), Sickly (catches sickness easily, suffers more), Cheerful (+8 mood). Shown in the info window (I, Overview).
- Children may take after a parent. Saved (save version 21); villagers in older saves get random traits.
- Dev tools, Village: Traits: Reroll, or one button per trait (adds it, or takes it away) for the selected.
- To test: select a villager, press I: Overview shows Traits. Dev tools > Village > Cheerful: the Mood tab shows "Cheerful by nature".

**Village spirits** (done)
- Lasting traits of the village (`SPIRITS` in `js/data/politics.js`), shown with a badge in a new Spirits tab of the Politics panel (P), with the years left. Plague-scarred (Black Death, 40 years: stability -3, sickness spreads 20% less), Hardy folk (after the Great Frost of 1709, 30 years: villagers tire 10% slower, stability +2), Pious (new decision "Raise a shrine", 20 years: stability +5, work 5% slower).
- Given by any event (`spirit`, `spiritYears`) or outcome (`{ spirit: 'pious', years: 20 }`); 0 years = for good. Their stability shows among the causes. Chronicle entries when one comes and fades. Saved (save version 22).
- Dev tools, Politics: Spirits: one button per spirit (gives it, or takes it away).
- To test: Politics (P) > Decisions > Raise a shrine (dev tools > Politics > Power +50 first); the Spirits tab shows Pious (20 more years), Overview shows "Spirit: Pious +5".

**Crisis policies** (done)
- Policies with `when` (a colony method) can only be enacted during a crisis, and are repealed by themselves (with a note) when it ends. Close the village (only during an outbreak that spreads: no newcomers or refugees, sickness spreads 30% less, stability -4, 20 power). Eat the seed grain (only in famine: under 5 days of food besides the seed, or someone starving; free, stability -5) replaces the "Eat the seed corn" decision.
- No save change (an old save eating its seed corn just stops).
- To test: dev tools > sickness: make a villager sick with a spreading disease; Politics (P) > Policies: Close the village can be enacted (before, its tooltip says why not). Cure everyone: next morning it's repealed with a note.

**Gain & use** (done)
- A new Stockpile panel tab (Z), "Gain & use": food's days left (as on the top bar), then each item with its gain and use a day, averaged over the last 5 days, and how many days it lasts, soonest gone first; red when it runs out within 5 days (`STOCK_FLOW` in `data/items.js`). Every change through `addStock` counts (deliveries, meals, spoiling, dues...).
- The stockpile code moved from `map.js` to a new `stockpile.js` (unchanged). Saved (save version 23).
- To test: play a few days, press Z, open Gain & use: wood and food show +gain / -use; with little food, it turns red.

**Bad food** (done)
- After a meal, raw grain or food going off may give the eater the flux (`BAD_FOOD` in `data/items.js`, `checkBadFood` in eating.js): raw grain 2% a meal; other food by how fast it spoils (faster in summer, half under a roof); bread (`safe: true`) never. The alert says why ("from eating raw rye"). A hint the first time.
- Dev tools, Stock: Bad food (Always / normal).
- To test: dev tools > Stock > Bad food: Always. Remove the bread, wait for a villager to eat: they catch the flux "from eating raw ...". Switch back to normal.

**Mood breaks** (done)
- A grown-up whose mood is below 15 may break down (half a chance a day; `MOOD_BREAK`, `MOOD_BREAKS` in `settings.js`, code in mood.js): for 0.5–1.5 days they do no work and instead sulk (wander), eat too much (a full meal whenever they're below 90 food), or kick a wall or door nearby (the `kick` job, damage through `damageTile` like raiders). An orange alert says so. Afterwards: "Let it all out" (+10 mood, 3 days) and no other break for 5 days. Not children, the sick or the drafted; player orders still work.
- Saved (save version 24).
- Dev tools, Village: Mood break: one button per kind for the selected villager, and End.
- To test: build a small room, select a villager next to it; dev tools > Village > Mood break > Kicking the walls: they walk to a wall and kick it (damage numbers, red bar). End: they go back to work, with "Let it all out" in their Mood tab (I).

**The leader** (done)
- One grown-up leads the village (`LEADER`, `LEADER_TRAITS`, `SUCCESSION` in `data/leaders.js`, code in leader.js). Their title follows the era (Elder, Headman, Reeve, Syndic, Mayor). Each leader has 1–2 leader traits that change the whole village (Builder: building 20% faster, stability -3; Taskmaster, Pious, Shrewd, Kindly, Frugal, Healer); the villager's own traits make some likelier.
- When the leader is gone (died, left, carried off), or in a new game, a new one is found the era's way: a council of elders (the 3 oldest) or an election (the 3 best-liked). A banner lets the player choose, showing each candidate's leader traits; an heir (for later) leads at once. No leader: stability -5. The leader is never sent away.
- Politics panel (P): a Leader tab. Villager info: "Leader of the village". The traits show in the stability and power causes.
- Clean-up: one `villageFactor(kind)` (policies × spirits × leader) everywhere; job groups (`JOB_GROUPS` in settings.js: build, farm, gather, research, craft) so factors can speed up one kind of work.
- Saved (save version 25; older saves ask for a leader when loaded).
- Dev tools, Politics: Make selected leader, Remove leader, Leader traits on and off.
- To test: start a new game: a banner asks who leads. Open P > Leader. Dev tools > Politics > Remove leader: a new banner. Save with the banner open, load: it asks again.

**Ideologies** (done)
- How the village is run (`IDEOLOGY`, `IDEOLOGIES` in `data/ideologies.js`, code in ideology.js). Each has an era range, optional places and needs (techs, population, stability, history: a once-event lived through or a spirit; `whyNotNeeds` in politics.js), and tradeoffs (stability, power a day, factors). Six to start: Council of elders (any era), Chiefdom, Lordship, Free commune, Rule of the faithful (after a great plague, or a Pious village), Republic.
- The village follows one. Every fitting one has support (%) that moves up to 1 a day toward its pull; the leader's leaning (+20) helps one, and stability holds on to the one followed now (unrest turns against it). One reaching 50% takes over: at once in unrest (an upheaval), otherwise a banner: Embrace or Resist (40 power, -20 support). A switch: stability -10 for 20 days. Promote (25 power, +10 support, every 30 days).
- The ideology sets the leader's title (Lord, Mayor...) and the way of succession (heir, elders, election). Each new leader leans to a fitting ideology (shown in the succession banner and the Ideology tab).
- Politics panel (P): an Ideology tab (support bars, needs, Promote); the Overview shows the ideology. New outcome `{ support: { freeCommune: 10 } }` for events and decisions.
- Saved (save version 26; older saves start with the best fitting one).
- Dev tools, Politics: Ideology (follow one now), Support +20, Promote: All ready.
- To test: P > Ideology shows the Council of elders at 100%. Dev tools > Politics > Support +20 on freeCommune (or Ideology to switch): past 50% a banner asks Embrace or Resist; with stability set to 10, it takes over at once. After a switch the leader's title changes.

**Long banner titles wrap** (done)
- A banner title that is too wide (two full names: "... and ... are a couple") wraps onto a second line, and the text below moves down (`makeBanner`, `fitBanner` in ui-scene.js).
- To test: select a man and a woman, Dev tools > Village > Couple > Pair the 2 selected: the long title stays inside the box.

**Tabs look like tabs** (done)
- Tabs no longer look like the yellow choices under them: a tab not picked is dark, the picked one has no fill, yellow text and a yellow line under it (`tab`, `tabOn` in `THEME.paint`; `uiTabs`, `uiTabLine`, `placeTabLine` in ui-kit.js). Choices (Draw stockpile, a wall...) keep the yellow fill. The Build and Actions groups (the open one is the picked tab) and the research era tabs look like tabs too; the dev tools' tabs use orange.
- To test: Z (Stockpile): the picked tab is underlined, "Draw stockpile" under it is filled yellow. B: open a group, it's underlined, the picked wall is yellow. Also P, T, C, I, the Villagers table filters and the dev tools.

**Cancel by dragging in build mode** (done)
- A right-drag in build mode is a red box, like in the Actions, Stockpile and Farm modes (they already removed with a right-drag box). The tile it starts on says what it does: anywhere else, it cancels plans and take-down marks; on a finished building, it marks buildings to take down (and cancels plans); on a building marked to take down, it unmarks them. A label shows what letting go will do ("Cancel 3 plans", "Take down 4: +32 wood"). (`startGatherBox` kind 'build', `showBuildBoxLabel` in modes.js; `buildBoxChange`, `applyBuildBox` in map.js.)
- To test: B, plan some walls, right-drag a box over them from open ground: the plans go. Right-drag from a finished wall: walls in the box get marked to take down; right-drag again from a marked one: they're kept.

**Build order** (done)
- Shift + click a plan in build mode to number it (1, 2, 3...); Shift + click it again to take the number off (the ones after move up). Builders take the lowest number they can pay for and reach, then the closest plan as before. Build already comes before most work (after tending and burials, see `WORK`). The numbers show on the plans and go when a plan is built or cancelled. (`buildOrder`, `toggleBuildOrder`, `drawBuildOrder` in building.js.)
- Saved (save version 27; older saves: no numbers).
- To test: B, plan walls in two places, Shift + click the far ones to number them: villagers build those first, in number order.

**Raiders really carry villagers off** (done)
- On raids with `captives` (Vikings, slave raiders), a raider next to a villager who isn't drafted may grab them (`RAID.grabChance`) instead of hitting, and runs for the edge with them, slower (`RAID.carrySlowdown`). The villager rides along above the raider and does nothing else. Kill the raider before the edge and the villager is free; if the raider gets away, the villager is gone for good. No more villagers vanishing at the end of the raid: the banner names who was really carried off. Never the leader or the last grown-ups. (CAPTIVES in combat.js.)
- Saved (save version 28: the raider's captive, and who was taken).
- Dev tools, World > Fighters: Captive raid (a real raid that may take 2).
- To test: dev tools > Captive raid, don't draft anyone: a raider grabs someone ("... is being carried off!") and walks off with them. Draft villagers and kill that raider: the villager is free. Let one get away: the raid banner says who was carried off.

**Farming balance 1: berries once a year** (done)
- Wild berries run out: a picked bush stays bare until the first day of summer (`BERRY_SEASON`, `regrowBerries` in map.js), when every bare bush has berries again. Wild bushes start full. 3 berries a bush (5 in a good year, 1 in a bad one). So berries carry a new village through its first months, and after that fields must feed it.
- Field hover: "growing, 40%, ripe in 6 days", with "(the frost comes first!)" for a crop that won't ripen before winter, or "(after the winter)" for a hardy one (`growingDaysLeft` in farming.js).
- Saved (save version 29: the old regrowth timers are dropped; bushes picked in an old save grow back next summer).
- To test: pick some bushes: they stay bare (hover: "berries again next summer"). Dev tools > Time > Next season until summer (or a date past the first day of summer): they have berries again. Hover a sown field: "ripe in N days".

**Farming balance 2: new crops** (done)
- A fast crop (ripe in 10 days or less) and one that lasts the winter for the continents that had none: Africa fonio (8 days, a grain) and yams (hardy); North America squash (9 days) and sunchokes (hardy); South America potatoes (10 days) and quinoa (a grain, hardy, sown in spring or autumn); Oceania sweet potatoes (10 days). Each is a line in `CROPS` (data/crops.js) and its item in `ITEMS` (data/items.js). Fonio and quinoa are grains: the mill grinds them.
- A new game starts with their seed. An old save has none: Dev tools > Stock to add some.
- To test: start a game in Africa, North America, South America or Oceania: the Farm panel (F) shows the new crops; sow one and hover the field for "ripe in N days".

**Policies in groups (decisions folded in)** (done)
- Policies come in 4 groups (`POLICY_GROUPS` in data/politics.js), like Hearts of Iron 4's laws: Food (Ordinary meals, Rationing, Feast days, Eat the seed grain), Work (Ordinary days, Long workdays, Day of rest, Holy days), Newcomers (Open to all, Welcome settlers, Wary of strangers, Close the village) and Order (Leave it to custom, Village assemblies, Watchmen, Strict rule). One policy is always in force per group; each group starts on its free default; adopting another replaces it (power cost, then upkeep). Crisis policies still only during their crisis, and the group goes back to its default when it ends; the strike's "give in" sends harsh ones back to the default.
- The decisions are gone, folded into policies: feast → Feast days, appeal for calm → Village assemblies, call for settlers → Welcome settlers, shrine → Holy days (the village becomes Pious after 5 years of it, `checkPolicySpirits`).
- New village factors: `newcomers` now scales a daily chance (the newcomer event is now about once a season on average, `factor` on an event), `raidSize` (Watchmen), `strike` and `leaving` (Strict rule).
- Politics panel (P): the Policies tab by group, with Adopt buttons; the Decisions tab is gone. Saved (save version 30: an old village keeps the first of its policies in each group, the rest on the default; decision waits are dropped).
- Dev tools, Politics: Policies (put one in force free; again: back to the default), Policy years +5 (to test Holy days → Pious).
- To test: P > Policies: each group shows one green "(in force)"; Adopt Rationing: Feast days or Ordinary meals stop being in force. Adopt Holy days, then Dev tools > Politics > Policy years +5 and wait a morning: the village becomes Pious.

## One chronicle voice

- The chronicle is written like a chronicler would write it, in the voice of each era: told in Prehistory ("3rd summer": years counted from the founding), annals in Classical ("52 BC, autumn"), a monk's annals in the Middle Ages ("A.D. 1348, summer"; "Our Lord" only in Europe), the parish register in Early Modern ("Anno 1612", Europe), a journal in Modern ("Spring 1851"). `CHRONICLE_VOICES` and `CHRONICLE_LINES` in the new `data/chronicle.js`.
- Every event has its own line (`chronicle` in its entry, by era where it happens in many: raids, harvests, newcomers...). Births, deaths, couples, raids, leaders, policies, research and the rest have theirs in `CHRONICLE_LINES`. An event without one warns in the console.
- The panel shows the era's date and the line. Pointing at an entry shows the exact date, the banner's words and numbers, and the answer picked (an answer no longer adds an entry of its own). Copy gives the whole sentences ("In the year of Our Lord 1348, in summer, the great pestilence came to the village.").
- Saved (save version 31: old entries keep their title as their line, dated from their old date).
- To test: start a Middle Ages Europe village, press C: "The village of ... was founded by ..., with God's help." Dev tools > Events: run a raid, a peddler (pick a trade), the Black Death; point at their entries for the numbers and the choice; press Copy and paste it somewhere. Try a Prehistory and a Modern village to hear the other voices.

## Naming newborns

- The "A child is born" banner has a name box with the name the game offers, in grey. Type another name (up to `FAMILY.nameLength`, 16) and press Enter or "Name her" / "Name him"; nothing typed keeps the offered name. The new name goes to the villager list, the parents' memory and the birth's chronicle entry. The game's keys are off while the box shows (typing "b" doesn't open Build). A question banner (`ASKS.nameChild`), so it's saved like the others.
- The text box is now one maker, `uiTextBox` (ui-kit.js), used by the start screen's village name too.
- To test: dev tools > Village > Give birth now (select a pregnant woman); type a name, press Enter: check the list, the info window (I) and the Chronicle (C). Again without typing: the offered name stays. Check the start screen's name box still works.

## Icons on the bars

- The top and bottom bars show pictures instead of words, drawn in code (`UI_ICONS` in the new `data/icons.js`; a new icon is one entry). Hover one for its name: Menu, Pause and the speeds (play arrows; 10× has a bar), stability (scales), power (a crown) and food (bread) with their numbers; Villagers, Build (hammer), Actions (axe), Stockpile (crate), Farm (sheaf), Research (book), Chronicle (scroll) and Politics (banner), with their keys in the tooltip.
- New in the UI kit: `uiIcon` and `uiIconButton` (ui-kit.js); `drawShapes` can draw `poly` shapes (a list of points).
- To test: start a game and hover every picture on both bars: each names itself; click them (the panels, speeds and Menu work as before, the open panel and current speed turn yellow). Try the three UI sizes.

## Story words, not numbers

- The banners of events that start an effect (war nearby, a Great Company, a hard winter, the Bronze Age collapse...) and the "if you refuse" lines of dues now tell it like a chronicle ("The company's men roam the roads, and no barn or byre is safe while they are near") instead of "raids are three times as likely".
- The rules moved to a tooltip, in plain sentences: hover the orange effect lines top-left ("War nearby (12 days left) • Raids are twice as likely as usual. • An outbreak of the bloody flux is twice as likely as usual."). Made from each effect's data (`effectRules`, `effectsTooltip` in calendar.js), so a new effect gets its tooltip for free.
- To test: dev tools > Events: start an event that brings an effect (a Great Company, war news, the king's purveyors and Refuse): the banner has no numbers; hover the orange lines top-left for the rules.

## Trades and the Trades policy

- Every villager has a trade (`TRADES` in settings.js): Builder, Farmer, Gatherer, Scholar or Crafter. The first three get different ones; newcomers get one at random, children half the time a parent's. Shown in the info window (Trade, with a **Change** button that picks the next one) and a sortable Trade column in the Villagers table. `WORK` entries carry their trade (`group`); tending, burying, fires and spears are everyone's work.
- A fifth policy group, **Trades** (Politics panel, P): *Prefer your trade* (own trade first, then the rest; 10% faster at it), *All hands* (everyone does what's most needed, the old way; stability -3), *Own trade only* (25% faster, but nothing else; other work waits). Your right-click orders are always obeyed.
- The ideology sets the free default (`policies` in `IDEOLOGIES`): Chiefdom and Lordship → All hands, Free commune → Own trade only, the rest → Prefer your trade. The default is free with no upkeep (`groupDefault`, `policyCost`, `policyUpkeep` in politics.js); when the ideology changes, a group on the old default moves to the new one (a note), a paid policy stays. Save version 32 (older villagers get a random trade).
- To test: P > Policies > Trades: adopt Own trade only, mark trees and see only Gatherers chop them; check I > Trade and Change, and the Trade column (Villagers panel); dev tools > Politics: set Lordship and see Trades move to All hands; load an older save and check everyone has a trade.

## Sharp text and new fonts

- **Sharp in full screen:** the canvas is drawn at the screen's real size (`SCREEN_ZOOM` in settings.js, 1 to 3) and the cameras zoom by the same amount, so layouts still use the UI size's numbers. Texts are drawn at that resolution (`TEXT_RESOLUTION`). Mouse checks against the UI go through `viewPoint(pointer)` (ui-kit.js); the map's zoom is `viewZoom()` / `setViewZoom()` (camera.js). Saves keep the zoom and scroll in view terms, so old saves look the same.
- **New fonts:** Alegreya Sans (body, map) and Alegreya (titles), bundled for offline play: files in `fonts/`, packed by `pack-fonts.bat` into `js/data/font-files.js`, added before the game starts (`FONT_FACES`, `loadFonts` in `js/fonts.js`). Fonts by role in `THEME.fonts` (body, title, map).
- **Fewer text sizes** (6: small 12, body 14, heading 16, section 18, title 24, logo 56) and 3 px between lines (`THEME.lineSpacing`).
- **Map labels** (plan numbers, stack counts, queue numbers, damage numbers, the wall-line label, the name label) all use `mapStyle()`: the map font, bold, with a dark outline.
- To test: play in full screen and in a window at each UI size: the text should be crisp; click buttons and tabs, scroll lists, drag boxes and walls, give orders and check they land where the mouse is; zoom with the wheel; load an older save (same view).

## Visiting merchants

- Merchants walk onto the map about once a year (Spring to Autumn, not in the first year; `EVENTS.merchants`, replacing the old peddler banner). They're a peaceful side (`traders` in `SIDES`, `peaceful: true`): raiders and drafted villagers ignore them, nobody flees from them. They wait next to a trading post (or on the stockpile) for about a day, then walk off. An alert says they've come; hover shows the hours left. Code in the new `merchants.js`.
- Who comes depends on the continent and era (`MERCHANTS` in the new `data/merchants.js`, 11 kinds: a peddler anywhere; tin traders and wine merchants in Europe, a Silk Road caravan in Asia, a salt caravan in Africa, river and fur traders in North America, llama caravans and Spanish traders in South America, canoe traders and whalers in Oceania).
- **Click a merchant**: a card with what they take, when they leave, who would go, and **Trade**. The selected grown-up (or the nearest) walks over (the job `trade`); next to them the **barter window** opens and the game pauses (new `trade-window.js`): their goods and yours (only what they take, never the seed kept for the fields) with − / + (Shift: 10), each item's worth (`ITEM_WORTH`), what they ask (worth × `MERCHANT.markup`) and what you offer. **Balance** fills in your side, **Trade** works when the deal is fair. Trade as often as you like while they're here.
- Rare goods ("an iron knife: teaches Smithing") are taught to the villager who trades, only for a tech the village could research now and doesn't know.
- Each trade may leave a sickness behind (`sick` per kind: the flux; smallpox from fur traders, Spanish traders and whalers; the card says when some look unwell).
- New items: **salt** (while in stock, food spoils 40% slower; a little is used each day), **cloth** (in winter, villagers lose warmth 30% slower outdoors), **honey** and **wine** (food that keeps, never sickens, a happy memory "Had a treat"). Salt and cloth are *supplies* (`supply` in ITEMS, `supplyFactor` / `useSupplies` in stockpile.js) that feed `villageFactor` (`spoil`, `cold`).
- **Trading post** (Build > Production, 25 wood): merchants come 50% more often for each, up to 2, and wait next to it. Buildings can now change a village factor (`factors` / `factorsUpTo` in TILES, `buildingFactor` in rooms.js).
- Wary of strangers halves visits, Close the village stops them; war nearby halves them; the Bronze Age collapse stops them.
- Save version 33 (merchants on the map are saved with their goods and time left).
- Dev tools > Events > Merchants: send any kind now; "Here now" lists the kinds that fit; "Visit chance" shows today's chance.
- To test: dev tools > Events > Merchants > send a kind; watch them walk in (alert), click them, press Trade; in the window pick goods, Balance, Trade; buy a rare good and check the villager knows it (I > Knows). Build a trading post first and see them wait by it. Raid while they're here (they're left alone). Save and load with a merchant on the map. Get salt and watch food spoil less; cloth before winter.

## Random names for the first villagers

- The three starting villagers get random names from the place and era (no two alike) instead of always the first names in the list, so each new game starts with new people. Surnames and trades were already random.
- To test: start two new games with the same place and era and compare the villagers' names.

## Fewer trips to the stockpile (and a simpler start screen)

- **One carry limit** (`CARRY` in settings.js: 20 items, all together). A villager carrying things keeps gathering or reaping within 8 tiles until their hands are full, then delivers (`carryOn`, `keepGathering` in jobs.js).
- **Seeds by the handful:** sowers and planters fetch up to 5 seeds at once (no more than the tiles still need) and sow tile after tile; leftovers go back.
- **Carried items used first:** seed in hand goes to the next field or planting mark, and wood or stone in hand goes to a building plan (it only fetches the rest) before anything goes to the stockpile (`useCarried`). Not yet for mills, ovens and hearths.
- **Can't reach the stockpile:** an alert (once), and the villager still eats (from the food they carry), warms up and sleeps instead of being stuck (`noteStuck`, `eatCarriedMeal`).
- Start screen: the place and era descriptions are gone; the headings say "Choose your starting continent" and "Choose your starting era".
- To test: mark 6 trees close together and watch one villager chop several before delivering; sow a big field and see a sower take a handful of seeds; chop trees next to a wall plan; wall in a villager carrying berries (alert, they eat them, sleep and warm up); look at the start screen.

## Areas and Zones panel, and a Production panel

- The Stockpile panel is now **Areas and Zones** (Z, new icon): one button per zone (`ZONES` in settings.js: Stockpile, Graveyard, Fields), left-drag draws the picked zone, right-drag removes it. A new zone is one more entry in `ZONES` (and its `set` method).
- **Fields moved in:** the Farm panel is gone; picking Fields shows the crop buttons (seed in stock) and Fallow, with the crop's info. F opens Areas and Zones on Fields. (Farm mode is now part of zone mode.)
- **Production panel** (X, the crate icon, `production-window.js`): the Stock targets, In stock and Gain & use tabs, moved over unchanged.
- To test: press Z, draw and right-drag-remove a stockpile, a graveyard and a field (try Fallow and a crop); press F; press X and look at all three tabs; Esc closes both.

## Review fixes (small risks from the review list)

- **Job claims:** one check for "is someone already on this tile?" (`claimedTiles` in jobs.js: a villager's job, the plan they build, the tile they plant), used by every work search, so two villagers never go for the same tile.
- **Busy villagers eat on time:** hunger now comes before carrying on a build, planting or craft and before carrying goods (step 3b in `nextAction`); they carry on afterwards. Not while carrying a body.
- **Two dues on one day:** what Pay takes is worked out when Pay is clicked (never more than the banner asked).
- **Outbreak texts** say how many really fell sick (`{Sick}`, `{has|have}`, `outbreakText` in sickness.js).
- **Lost knowledge brought back** by a newcomer (on purpose: common knowledge of their time) now shows an alert and a chronicle line.
- **Saves:** tile save letters can be any one character (they no longer run out); a saved map of another size is fitted to the map on load; a save without a map is "damaged"; choosing the autosave slot only peeks at each save's time.
- The keys that must never change are listed in DESIGN.md's decision log.
- To test: let a builder get hungry mid-build (they eat, then finish); trigger the flux or Saint Anthony's fire in the dev tools (the count fits); trigger two dues on one day and pay both; lose a common tech (dev tools), then welcome a newcomer; save, load, and let autosaves run.

## Settlement tiers: Hamlet, Village, Town, City

- The settlement has a tier from its headcount (at home and away): Hamlet, Village from 10, Town from 25, City from 50 (`SETTLEMENT` in data/politics.js; a new tier is one more line). Shown in the top bar left of stability, with a house icon ("Village (12)"; hover for the next tier and when it shrinks).
- It grows as soon as it reaches a threshold, and shrinks only once it is 2 below one (`shrinkMargin`), checked each morning; each change shows a banner and a chronicle line (Village kind). Only a label for now: no effects.
- The village cap is now 60 (was 30); past 28 villagers, newcomer colours are picked at random from the list.
- Saved (save version 34; older saves get the tier from their headcount).
- To test: start a game (Hamlet); dev tools, Village tab, Add 10, wait a day (Village banner); kill villagers down to 8 (still Village), then 7 (Hamlet); save and load (the tier stays).

## School (zones for a room's use, and the Teacher)

- New kind of zone (Areas and Zones panel, Z): **School**. It only works in a closed room that holds a **Lectern** (Build > Furniture, 10 wood). Hover says "School" or what it still needs; the panel says how many places work. Zones for a room's use are one table (`use` and `needs` in `ZONES`), code in the new `facilities.js`, so the hospital and church will be more lines in it.
- New trade **Teacher** (`teach` in `TRADES`, job group `teach`): teaching moved from Scholar to Teacher (anyone still teaches unless the Trades policy is "Own trade only").
- In a working school a villager holds a **class** at the lectern (`SCHOOL` in settings.js): everyone in the room who can learn the tech gets twice a lesson's points at once. Children with nothing to do, and idle grown-ups who could learn it, walk in and listen. With a working school, techs are taught until 5 villagers know them (3 without). One-on-one teaching stays as before.
- Saved (save version 35; older saves have no zones).
- Dev tools: World > Facilities, "School at screen centre" (a finished room with a lectern and the zone).
- To test: dev tools, School at screen centre (or build a room, a lectern and draw a School zone); make someone a Teacher (I); watch them hold a class and children come in; hover the zone; save and load.

## Hospital (sickbeds, the Healer and Medicine)

- New zone **Hospital** (Z): works in a closed room with a **Sickbed** (Build > Furniture, 10 wood; nobody's own bed).
- The sick, and grown-ups below 50 health (not from hunger), go to a free sickbed and lie there day and night (they rest as in a bed) until they're well (hurt: back to 90). Without a free sickbed: the old ways.
- Work **Treat** (new trade **Healer**, job group `heal`): a villager treats each patient in a sickbed; a treatment helps for half a day. A Healer treats quicker and their bandages heal twice as much, anywhere.
- In a sickbed, sickness hurts less and passes sooner, and health comes back faster: more when treated, and more again when the village knows the new tech **Medicine** (Classical, from 400 BC, needs Writing; never known at the start). Numbers in `HOSPITAL` (settings.js).
- Saved (save version 36: a treatment's time left; patients take a sickbed again after loading).
- Dev tools: World > Facilities, "Hospital at screen centre".
- To test: Hospital at screen centre, build a second sickbed in it; make someone a Healer; make a villager sick (Village > Diseases) or Health 10%; watch them go to bed, get "treated", and heal; learn Medicine and compare; save and load.

## Church (shrine, church, cathedral, and the Priest)

- New zone **Church** (Z): works in a closed room with a **Shrine** (Build > Furniture, 8 wood) or an **Altar** (10 stone).
- Its tier is the best its room fits (`CHURCH.tiers` in settings.js): **shrine** (a shrine or altar), **church** (an altar, a room of 16 tiles or more), **cathedral** (an altar, 40 tiles, every wall stone). Names follow the era: Shrine / Temple / Great temple, and in Europe from the Middle Ages Shrine / Church / Cathedral (`worship` in a place's era). The hover shows the name.
- Work **Service** (new trade **Priest**, job group `worship`): once a day a villager holds a service at the grandest church. Children and idle grown-ups come; everyone in the room gets "Prayed at the …" (+4 for a day), and for a day after it every villager gets "Services at the …" (+3 shrine, +5 church, +8 cathedral). The first service at each tier shows a banner and goes into the chronicle.
- Rooms now know whether all their walls are stone (`stone` in `this.rooms`). A mood cause's check can give its own value, and `name` fills in {name} (mood.js).
- Saved (save version 37: the last service).
- Dev tools: World > Facilities, "Church at screen centre" (with a shrine) and "Allow a service again today"; the status shows the last service.
- To test: Church at screen centre; make someone a Priest; watch the service, villagers coming in, and the banner; check mood (I) for both causes; build an altar in a room of 16+ tiles for a church, and a 40-tile stone room for a cathedral; save and load.

## The church and the Pious spirit

- A year of church services (40, one a day) makes the village **Pious** (the spirit from Holy days: stability +5, work 5% slower). Each service keeps it Pious for at least 5 more years, so it fades only once services stop (`piousAfter`, `piousYears` in `CHURCH`).
- A Pious village gets more from each service (mood +2 on top of the tier's), and is sad when no service has been held for more than 2 days ("Pious, but no services held", -4). This also counts for a village made Pious by Holy days.
- Saved (save version 38: `piety`, the services counted so far).
- Dev tools: World > Facilities, "Piety: one service short of Pious"; the status shows piety. "Allow a service again today" now counts the last service as yesterday's.
- To test: Church at screen centre, make someone a Priest; press "Piety: one service short", then let a service happen (Pious note, Politics > Spirits); check mood for the higher "Services at the …" value; stop services (no priest work) for 3 days and look for "Pious, but no services held"; save and load.

## Jobs: the Work tab, callings and limits from politics

- Villagers panel: two tabs, **People** (the old table) and **Work**: a row per villager, a column per job. Click a job: a side job on or off; right-click: make it their main job. ★ marks their calling. Villagers do main-job work first, then side jobs.
- **Callings** (`CALLING` in the new `data/work.js`): the old trade is now what each villager would like, and never changes. Work in it is 10% faster; mood +3 when it's their main job, -4 after half a year without it.
- **Limits from politics:** the Trades policy sets how many side jobs count and what a new main job costs: Prefer your trade 3 and 5 power, All hands any and free, Strict trades (was Own trade only) 1 and 10 power. Chiefdom and Lordship halve the cost, Free commune adds half. Their calling is always free. A Hamlet has no limits; the "Now a village" banner says they start. Side jobs over the limit wait, greyed.
- **Missing jobs:** when nobody able has a job, idle villagers cover it (work that isn't their own job takes 50% longer), its column turns red when there's such work, and an alert says so once.
- Fixed: Close the village now really keeps newcomers and merchants out; Wary of strangers no longer makes work faster, and Prefer your trade no longer makes merchants rarer.
- Saved (save version 39; in older saves the trade becomes the calling and the main job).
- Dev tools: Village > Work (Reroll callings, Nobody farms, Calling neglected).
- To test: new game, Villagers > Work, change jobs (free in a hamlet); Village > Add 10 and wait a day (banner, greyed side jobs, main jobs cost power); change the Trades policy (P) and look again; draw a field and press Nobody farms (red column, an alert, someone farms slowly); check mood (I); save and load.

## Research markers, and events that speed up research

- **Markers:** while nothing is being researched and something could be, a blue dot shows on the Research button (its tooltip says how many techs there are to pick from) and on each era tab that has one. Any bottom-bar panel can have such a dot (`badge` in `BOTTOM_PANELS`).
- **Faster research:** an effect can speed up research on some techs (`research` in `EFFECTS`; the strongest one counts), and an event can leave a `lesson`: such an effect, for its own `days`. Every plague event leaves **Lessons of the plague**: Medicine and Quarantine twice as fast for 5 years. War or an army nearby: Smithing, Plate armour and Hand cannon 1.5 times as fast while it lasts (a gameplay guess).
- Shown in the tech's box and details, in the tooltip of the effects top-left, and in an alert when a lesson starts.
- Saved with the other effects (no new save version).
- Dev tools: Research > Lessons.
- To test: new game, look for the dot on Research and in the tree (T), pick a tech (the dots go); dev tools, Research > Lessons of the plague (an alert, top-left line, "2× speed" on Medicine), research Medicine at a research table; End it in Effects; save and load while it's on.

## Fire and cooking: campfires and stew

- **Campfire** (Build > Furniture, 3 wood, no tech needed): an open fire for outdoors. When it's cold outdoors it burns wood (villagers bring it) and makes the open ground up to 2 tiles away 14 °C warmer (`CAMPFIRE` in settings.js). Cold villagers go to the closest warm place, a room or a campfire. In the hardest cold it isn't enough: build houses. Hearths and campfires are one table now (`FIRES`).
- **Stew** (a recipe, Crafter's work): 6 raw food + 1 wood make 6 stew at a campfire or a hearth, up to its stock target (20 at the start). It uses what spoils soonest first, never the seed. No extra food, but it never gives the flux, and a hot meal lifts mood (+2 for a day). It spoils fast, so it's eaten first.
- A recipe can have several stations, and use "any raw food" (`raw`).
- Saved with the map, the fires' wood and the stock targets (no new save version; older saves get the stew target of 20, and their hearths can cook).
- Dev tools: World > Fires (Campfire at screen centre, Fill, Empty).
- To test: build a campfire near the stockpile (B), give the village berries and wood (dev tools, Stock), watch someone cook, and look at Production (X) and at the mood (I) of someone who ate; set a target of 0 to stop it. Then skip to winter: hover the campfire ("burning"), and watch cold villagers without a home gather round it. Save and load while it burns.

## Preserving food: drying, salting, canning

- **Drying and smoking** (a tech every village starts with; it can be lost): the **Drying rack** (Build > Production, 10 wood). Crafters turn 6 raw food that spoils + 1 wood into 5 **dried food**, up to a stock target (20 at the start), what spoils soonest first. Dried food keeps, is eaten last and never gives the flux: the summer's berries can feed the winter.
- **Salting and pickling** (25 points, needs Drying): food in the stockpile spoils 25% slower. Known at the start where and when it was common (Europe from 800 BC, so not in Prehistory; rough dates per place in `TECHS`), else researched.
- **Canning** (40 points, needs Salting, from 1810): 40% slower. They multiply with each other, a roof and salt.
- A tech can now change any village factor (`factors` in `TECHS`, `techFactor` in research.js).
- Saved (save version 40: villagers in older saves know Drying, and Salting if it was common there by then).
- To test: build a drying rack (B), add berries and wood (dev tools, Stock), watch someone dry food, and see it in Production (X); wait some days: the berries rot, the dried food doesn't. Start in Prehistory and research Salting (T); start in Modern and research Canning. Load an older save: Drying is known.

## Herbalism: healing herbs and remedies

- **Healing herbs** grow wild on open ground (45 on a map, new ones each spring, `HERBS` in settings.js). Pick them with Actions > Pick herbs (G; needs Herbalism) or a right-click: 2 herbs a plant, and they keep. They never block anything: a building, field or zone simply goes over them (`openGround` in `TILES`).
- **Herbalism** (a tech, 20 points): known at the start from 1000 BC, so only Prehistory researches it. Medicine now needs it too, and the lessons of the plague speed it up.
- **Remedies:** for each sick villager, someone (a Healer first) takes a herb from the stockpile and brings it to them, wherever they are; the patient waits. For a day the sickness hurts 15% less and passes 15% faster. Weaker than a hospital, and it adds to a hospital's care.
- Saved (save version 41: older saves get herbs on the map when loaded, and villagers know Herbalism if it was common by then).
- Dev tools: World > Nature "Grow herbs".
- To test: find the pale flowers on the map, mark them (G, Pick herbs), and see herbs in Production (X); make a villager sick (dev tools, Village > Diseases) and watch someone bring a remedy ("remedy" over the patient, and a line in their info, I); build a wall over some herbs; start in Prehistory (the action is locked) and research Herbalism; load an older save.

## Clean-up: fire, food and herbs

How the last features work together (and with the older ones), checked in the code; fixed:

- **Campfires:** people warming up keep the four tiles next to the fire free, so wood can be brought and stew cooked (a ring of sleepers could let it go out).
- **Stew** leaves the grain alone while the village can bake (a mill, an oven, a bread target above 0): bread makes more food of it.
- **Making things:** what's furthest below its stock target is made first, so constant cooking no longer keeps spears from being made.
- **Eating:** dried food goes before raw grain, which can bring the flux.
- **Bad food:** food that spoils slower (salt, Salting, Canning) is also less likely to make anyone sick.
- **The sick:** remedies and hospital treatments go on during a strike, like bandaging; no remedies for drafted villagers or those being carried off; someone bringing a remedy no longer keeps a bleeding patient from being bandaged.
- The info window says "by a campfire"; the dev tools' rooms can go over wild herbs.
- Noted: turning crops into stew or dried food keeps them from the tithe, like flour and bread.
- To test: winter with several homeless villagers and one campfire (it stays lit); a village with a mill, an oven, only grain and a campfire (bread, no stew); start a strike with someone sick and herbs in stock (they still get a remedy).

## Watchtowers

- **Watchtower** (Build > Defence, 30 wood, needs Carpentry): a raid is seen 12 hours before it arrives, and 6 hours more for each tower after the first, up to 3 (`WATCH` in settings.js). It works from anywhere on the map, with nobody standing in it.
- The banner comes when the raid is seen: how many, from which side, and in how many hours. The hours left show top-left (hover for the number of raiders), and clicking the alert goes to the spot. An alert says when they're here.
- The **Watchmen** policy makes the warning 50% longer. Only one raid at a time, on its way or going on.
- Saved (save version 42; older saves have no raid on its way).
- Dev tools: World > Fighters "Watchtower at screen centre", "Raid arrives now".
- To test: build a watchtower, run Events > raid (dev tools) and close the banner: the countdown runs top-left, and the raiders appear on the side it said. Save and load during the countdown. Without a tower, raids come at once, as before.

## Jobs unlocked by tech: Smith, Scribe, Guard

- Three new jobs (`tech` in `TRADES`, data/work.js), each there once the village knows its tech; the first eight jobs are always open. In the Work tab a locked job's column is grey, and its tooltip says which tech it needs. The research tree lists the job under what a tech unlocks.
- **Smith** (Smithing): makes the iron spears (was the Crafter's work).
- **Scribe** (Writing): writes the books (was the Scholar's work). They must know Writing themselves: a new Scribe is taught it first. With a main-job Scribe the village keeps two copies of each book.
- **Guard** (Carpentry): keeps watch by a watchtower; if anyone did in the last day, raids are seen 50% earlier (hover the tower). A main-job Guard hits 25% harder in a fight. Nobody fills in for a Guard: only those you pick do it.
- If nobody is a Smith or a Scribe, others fill in slowly, as for other jobs. New villages start with the first eight jobs only; newcomers and children can be born to the new ones.
- Saved (save version 43; in older saves, Crafters also help as Smiths and Scholars as Scribes).
- The Priest's column is now called "Pray", so all 11 columns fit.
- To test: Villagers panel > Work: make someone a Guard with a watchtower built, wait until they've kept watch a while, and hover the tower; make someone a Scribe; start in Prehistory and see Smith and Scribe locked; load an older save.

## Spreading fire

- **How it starts** (from the second year on): sparks from a burning hearth or campfire, only if something that burns is right next to it (hover the fire: "fire risk"), or lightning in summer (`EVENTS.lightning`). The storyteller makes both rarer or more common.
- **What burns** (`burns` in `TILES`, `BLAZE` in settings.js): wooden walls, doors, furniture and buildings, trees and bushes, sown fields, and stacks in the stockpile (food, wood, books...). Not stone, stone walls, hearths, ovens, altars, iron or salt.
- **How it spreads:** only to things right next to it (not diagonally), more in summer, less in winter. A tile of open ground or a stone wall stops it. A burned tile is gone.
- **Putting it out:** villagers within 40 tiles drop their work, or wake up, and beat out the flames, one tile each; also during a strike. Not children, the sick, the drafted, or those on your orders. Or right-click the flames. Standing in the flames hurts.
- A banner when it starts and when it's out (what was lost); losing something of the village's lowers stability for a while.
- Saved (save version 44; nothing burns in older saves).
- Dev tools: World > Fires "Set fire at screen centre", "Put out the fire"; Events > lightning.
- To test: set fire to a wooden house with the dev tools and watch villagers come; again with a stone wall or a gap in between; at night; with everyone drafted (nobody helps); save and load while it burns.
- Not yet: raiders setting fires.

## Policies tab cleaned up

- The Policies tab (Politics panel, P) shows one row of buttons per group, with only each policy's name and price (or "In force", "Free", "Crisis only"). What a policy does, its upkeep, its stability change and why it can't be adopted are in its tooltip; what a group is about is in its heading's tooltip.
- To test: press P, open Policies, hover over policies and headings, and click one to adopt it (gold = in force, grey = not possible now).

## Ideology tab cleaned up

- The Ideology tab shows one row per ideology: its name, a support bar (white mark = where it can take over) and Promote; one without support yet shows what it needs instead. What an ideology does, its leader, its free policy and where its support is heading are in the row's tooltip; how support works is in the heading's.
- To test: press P, open Ideology, hover over the heading, the rows and the Promote buttons, and promote one.

## Fewer surprises: warnings, hints and reasons

- **Alerts** count down only while the game runs. Banners show "(+2 more)" in the corner when others are waiting.
- **Warnings** (`WARNINGS` in data/politics.js, checked each morning): food for less than 5 days; stability below 30 (a strike may start) and below 20 (villagers may leave). Also alerts when a villager starts freezing, and when a hearth is out of wood while its room needs it.
- **Frost:** in the last 3 days of autumn, an alert each day while ripe crops that won't survive are still in the fields. What the frost kills is an alert and a chronicle entry.
- **New hints:** winter (from the first day of autumn), sickness, famine, unrest.
- **Fires before Build** in `WORK`: hearths get their wood before building goes on.
- **Unburied bodies:** the alert names the body the sickness came from; click it to go there.
- **Strikes** no longer demand the end of crisis policies (Eat the seed grain, Close the village).
- **Answers you can't afford** (Break the strike, Resist, choices that cost power or items) show in grey with their price.
- **Stock targets** say in orange why nothing is made: "no oven", "no grain", "only seed left", "on strike"...
- Nothing new is saved: after loading, a warning that still holds is given again.
- To test: dev tools: Politics > Power "Set 0", then Strike "Start / end" (Break the strike is grey); Politics > Stability "Set 10", then "A day's move"; sow a field, ripen it and go to Autumn 8, then let the days run into winter; Production (X) without an oven; pause while alerts show.

## Event texts rewritten in plainer words

- About 200 texts reworded: nearly all event banners, plus a few lines for merchants, spirits, settlement tiers, leader traits, ideologies and the chronicle. No more dramatic last lines, and far fewer repeated phrases. Titles, buttons and rules are the same.
- Two history mistakes fixed: Charlemagne was still king in 799 (not emperor), and the bishop of Lyon wasn't killed in the amphitheatre (177).
- Nothing changes in saves; chronicle entries already written keep their old words.
- To test: dev tools > Events: start `caesarInGaul`, `newsCrecy`, `newcomer` and `tithe`, and read the banners.

## Idle villagers, speed keys, named saves and quieter banners

- **Speed:** a 5× button, and + / − for faster and slower (− at 1× pauses).
- **Idle villagers:** the line under the villager list counts them ("3 idle"); N or a click goes to the next one.
- **Why they wait:** the list, the map hover, the Villagers table and the info window say why someone is idle or stuck ("Idle: not enough wood", "Going to chop (blocked by Ada)", "Sleeping on the ground (no bed)"). See status.js.
- **Right-drag** with no mode on: a red box that cancels plans, take-down marks and action marks. Orders (right-click) are now given when the button is let go.
- **Banners that pause** (Settings): On / Off for 6 groups (`BANNERS`). One that doesn't pause is a line on the left for 30 seconds; click it to read. Questions always pause.
- **Save page:** 5 slots with names; a used slot asks for a second click. Load leaves out empty slots. Save version 45 (`saveName`); the upgrade steps moved to save-migrations.js.
- To test: press + and −; press N; hover an idle villager; mark trees (G), plan a wall (B), press Esc and right-drag over them; Settings > Banners that pause > Finished research Off, then finish a tech with the dev tools; Esc > Save, type a name, save, and Load it (also an older save).

## Mourning, raid results, what answers do, and a faster work search

- **Mourning** adds up to -15 mood at most, however many died (`most` in `MOOD_CAUSES`), and shows as one line ("Mourning Ada and 4 others"). Losing a partner still counts in full on top.
- **The raid's end banner** lists the villagers killed, wounded and carried off. Save version 46 (`raid.hurt`, `raid.dead`).
- **Raids that never start** (no way in, or a raid already on) no longer begin a quiet spell or count as an event weathered; nor does an outbreak nobody can catch. A raid seen coming that turns back is taken out of the count and written in the chronicle.
- **Answer buttons** on banners have a tooltip that says what they do: every outcome kind has a `describe` in `CHOICE_OUTCOMES`, and every question an `about` in `ASKS`.
- **Faster work search:** plans and take-down marks are kept in a list (`buildTiles`), and the open ground is split into areas you can walk between (`reachAreas`, until the map changes), so nobody searches for a way to something walled off. Hovering such a plan, mark or field says "(can't be reached)".
- **Sick in bed:** a sick villager lying in their own bed loses health 15% slower (`BED_REST`; shown in their info window).
- Dev tools: Village > Mourning > "Mourn 5 dead".
- To test: Mourn 5 dead, then I > mood (one line, -15); World > Captive raid, let them hit someone, and read the last banner; Events > start `norseVoyage` or `tithe` and hover the buttons; plan a wall inside a closed room with no door and hover it; make someone with a bed sick at night and open their info window; load an older save.

## Quarantine meals, promised wood, and small fixes from the review

- **Quarantine:** hungry villagers who are kept apart stay where they are, and a healthy villager brings them a meal (`Meals` in `WORK`, also in a strike; `SICK_MEALS`). Only if nobody has come by the time they're nearly starving do they walk to the food themselves. Whoever brings it is close for a moment, and may catch the sickness.
- **Stopped villagers** (the Stop button) also warm up when cold and sleep.
- **Wood:** hearths and campfires leave the wood that builders are on their way to fetch, and builders leave theirs. Hovering a plan counts it too ("not enough wood: 12 in stock, 10 promised to others").
- **Raids:** the banner says how many more raiders a full stockpile drew.
- **Asleep in a closed room:** raiders outside don't wake villagers. They do once a wall or door is broken.
- **Sending villagers away:** those whose going costs the village the least knowledge go first, so the last one who knows a tech stays if anyone else can go.
- **Chronicle:** one line a season when at least 10 food spoiled (`SPOIL.chronicleFrom`; the numbers are in the tooltip).
- **A mother-to-be who dies:** the banner and the chronicle say the child was lost too.
- Save version 47 (`spoiled`).
- To test: learn Quarantine (Research), make someone with a bed sick (Village > flux), set them Hungry and watch a meal come; Stop a villager in the evening; plan several walls with little wood and hover them; start a raid with lots in stock, at night with villagers in closed rooms; select a woman, Expecting, then health 0; Stock > Spoil a day a few times, then go to the next season; load an older save.

## Animals, step 1: hunting

- **Wild animals:** 15 kinds, each continent its own (`ANIMALS` in `data/animals.js`), graze in small herds. They stay off the stockpile and out of rooms. Hover one for its name and health.
- **Hunting:** Actions (G) > Animals > Hunt marks animals with a box, or right-click one with villagers selected (Shift: only mark it). A new job, **Hunter**: walk close, throw (stones, or better a spear), butcher, carry the meat and hides home. A hit or a miss makes the herd run. Numbers in `HUNT` (settings.js).
- **Danger:** wild boar, warthogs and aurochs may charge. Below 40 health a hunter breaks off.
- **Meat** spoils fast: stew and the drying rack use it. **Hides** keep villagers a bit warmer in winter, and some merchants want them.
- **Herds:** each spring a kind grows by half of what's left, up to a full map. Hunted out, it may come back from the edge (30% a spring). A carcass nobody fetches rots.
- The Work tab's columns are a bit closer together, to fit a 12th job.
- Save version 48 (animals, hunt targets). Older saves get herds, and whoever gathers also helps with hunting.
- Dev tools: World > Wild animals (a herd here, a spring of young, kill the marked, remove all, counts).
- To test: mark some deer and watch the hunt; mark a boar with and without a spear; unmark with a right-drag; Draft or Stop a hunter halfway; save during a hunt and load; load an older save; start a game on another continent; check the Work tab at each UI size.

## Animals, step 2: livestock (part A)

- **Animals of your own:** 8 kinds (`LIVESTOCK` in `data/livestock.js`). A new village starts with a few (Europe: 2 sheep, 3 hens); merchants who trade in animals sell and buy them, from Early Modern on also European ones in the Americas and Oceania.
- **Pasture** (Areas and Zones, Z), **fence** and **gate** (Build > Structure; a gate can also go on a fence). Without a closed fence animals stray (about 3% a day each); a **Herder** (new job) or a right-click fetches them; after 4 days they're gone for good. Numbers in `PASTURE` (settings.js).
- **Feed:** each kind needs some pasture tiles; those that don't fit, and all of them in winter, eat crops from the stores (never the seed). Without food they die in about 5 days. A new village's animals graze freely in the first season.
- **Milk, eggs, wool:** milk is drunk as it is and spoils fast, eggs are raw food, 3 wool make 1 cloth at the new **loom**.
- **Production > Livestock:** how many to keep of each kind, the pasture, and what a winter takes. The Herder butchers grown animals above that number. Young come each spring.
- Save version 49 (livestock, pasture, numbers to keep, herding targets). Older saves have no animals of their own, and whoever farms also helps with herding.
- Dev tools: World > Add 2 livestock, and World > Livestock (fill milk, eggs and wool, young, grow up, one strays, hungry for a day, remove all).
- To test: draw and fence a pasture with a gate; fill the products and watch the Herder; make cloth at a loom; open the fence and let one stray; set a number to keep to 1; go to winter with and without crops; trade animals with merchants; save and load, also an older save; start on another continent; check the Work tab at each UI size.

## Meeting hall

- A new zone (Z), **Meeting hall**, for a closed room: it gives a little political power each day. Only the best one counts.
- Its name, its furniture and how much it gives follow the era and the continent (`hall` in `ERAS` and `PLACES`): a Great hall with a hearth in medieval Europe (+0.5), an Ancestral hall with an altar in Ming China, a Mairie in modern France (+0.6). Other furniture from the list gives half (`HALL`).
- Shown in the hover and in Politics > Overview.
- Dev tools: World > Facilities > "Meeting hall at screen centre".
- To test: build one with the dev tools, hover its floor and look at the power causes (P); draw the zone in a room with only a lectern (half); change the era and look again.

## Two research projects

- With someone who knows **Writing** and a working **school**, the village researches two techs at once. Researchers split over them (one alone takes turns), so it takes more tables and villagers to go faster.
- Click a tech being researched to stop it (its points are kept). Without the school, the second project waits.
- Save version 50 (`researchProjects`, a list).
- To test: build a school with the dev tools, pick two techs (T), watch both fill up; try a third; take the lectern down; load an older save with a project going.

## Ahead of its time

- A tech researched before the year it's common in this place (`knownFrom`) costs more: 25% for each century too early, at most twice as much (`RESEARCH`). It gets cheaper as the years pass. Techs with no such year (Masonry) cost the same as before, and so does teaching.
- Shown on the tech's box ("Early research penalty +76%") and explained under the tree.
- To test: start in North America in the Middle Ages and look at Smithing and Writing (T); jump some years ahead and look again.

## A shelter for raids

- **Shelter** (Areas and Zones, Z): click a closed room to mark it. As soon as raiders are on the map, everyone who isn't drafted drops their work, runs there and stays until the raiders are gone. One shelter at a time, one person per tile; the room can be a home, school or church too.
- In there they bandage each other and sleep when tired. The starving go out to eat. Those on one of your orders carry on; the stopped, the sick and those asleep in a closed room only go when a raider comes close.
- Full, on fire, broken open, or a raider inside: they run from raiders close by, as before.
- The running-away code moved from `combat.js` to the new `shelter.js`. Numbers in `SHELTER` (settings.js).
- Save version 51 (`shelter`).
- Dev tools: World > Facilities > "Shelter at screen centre".
- To test: build one with the dev tools, spawn raiders far off and close by, and watch everyone run in and come out again; draft a few to fight; break a wall; a shelter that is too small; save during a raid and load; load an older save.

## Weather, troubled times, and raids by wealth

- **Weather:** heavy rain (spring to autumn) or heavy snow (winter, on the continents where it freezes) lasts a day or two. Outdoors, work takes 30% (snow: 50%) longer and walking 25% (snow: 50%) longer, for raiders and animals too. Inside a room nothing changes, and putting out a fire is never slowed. Shown in the effects list, with a short note and no banner. A wet year or a hard winter makes it more likely.
- **The times:** a tension from 0% to 100% for the region, in the top bar (crossed swords; hover it for the reasons): Quiet, Uneasy, Troubled or Dark times. Wars, plagues and famines close by raise it, it calms down by 1 a day. At 100, raids are 60% more likely and refugees twice as likely. Numbers in `TENSION` (data/events.js).
- **Raids by wealth:** besides the stockpile (1 raider per 50 things), furniture and workshops now draw raiders too (1 per 150 wood or stone they cost); walls, fences and watchtowers do not count. At most 8 raiders, or a quarter of the headcount in a village above 32. Numbers in `RAID`.
- The raid code moved from `calendar.js` to the new `raids.js`; the times are in `tension.js`.
- Save version 52 (`tension`).
- Dev tools: Effects > heavyRain / heavySnow, Effects > Tension, and World > Raiders shows how many would come now and the wealth.
- **Refugees on every continent:** a hungry stranger may ask to join whenever the tension is 5 or more, in any year (`refugeesTroubled` in `EVENTS`; `minTension` is a new condition for events). To test: Effects > Tension +25, then Events > refugeesTroubled (green: it can happen today) > Run.
- To test: start heavyRain and heavySnow and watch villagers in and out of rooms; hover the effect line and the date; start warNearby and skip some days; build beds and mills and look at the raid number; load an older save.

## Quests from messengers

- About once a year, from the second year and never in winter, a **messenger** asks for help. Accept or Decline (declining is free). At most 2 quests at once, and none under Close the village.
- Three kinds: **send goods** in time (the amount grows with the village; seed for the fields never counts), **shelter a guest** who arrives hurt or sick, and **lend workers** (at least one must come back). 10 quests, so that every continent and era has some of each (`QUESTS` in `data/quests.js`; everyday stories, not documented history).
- A quest is a line top-left with its days left. Click the lines for a card: what to do, how far along, the reward, the cost of failing, Send and Give up (the same as failing; not for workers, who are already away).
- **Guests** eat, take a free bed, get bandaged and treated, and run for the shelter. They don't work, fight, take orders or count as villagers, and nobody mourns them. When the time is up they walk off the map.
- Save version 53 (`quests`, `nextQuestId`, `guest` on a villager, `quest` on someone away).
- Dev tools: Events > Quests: offer any quest now, Fill the goods, Time is up.
- To test: offer `timber`, click the line top-left, Fill the goods, Send; offer `hungryNeighbours` and press Time is up (they come for the food); offer `woundedFighter` and watch him being bandaged, try to give him orders, then Time is up; `sickTraveller` the same; `mendRoad`, then Time is up; a guest during a raid; save and load with a guest here and with the messenger's banner open; load an older save.

## Feasts and funerals at a gathering spot

- **Gathering spot** (Areas and Zones, Z): a zone on open ground, one person per tile. Without one the village uses a working Meeting hall; in winter, heavy rain or heavy snow the hall comes first.
- **Feast days:** from midday to dusk everyone finishes what they have in hand and gathers, children too. Not the sick, the drafted, or anyone on your orders; food, warmth, sleep, the wounded and fires go first. Everyone still gets +8 mood, and those who came +2 to +8 more, by the share of the village that was there. With nowhere to gather, a feast works as before (the banner says so).
- **32 new feast days**, so every continent and era has at least one (`data/feasts.js`); Europe's four stay. Moving feasts have one fixed day. What is a guess (a day, a first year, or the feast itself) is marked "guess" in the file.
- **Funerals:** the day after a burial, a short gathering at midday for everyone buried since the last one. For those who come, what is left of their mourning is halved, and they get a small comfort. At most one every 2 days, never on a feast day; more than 6 days after a burial it's too late. Not for guests or raiders.
- Raiders end a gathering (a feast is then lost, a funeral is held later), and Close the village allows none.
- Numbers in `GATHERING` (data/feasts.js).
- Save version 54 (`gatherSpot`, `gathering`, `awaitingFuneral`, `lastFuneral`).
- Dev tools: Events > Gatherings: a gathering spot at the screen centre, Feast now, Funeral now (use them before the afternoon).
- To test: draw a spot, press Feast now, and watch the line top-left count who came; the same with only a meeting hall, and with neither; one in winter with both; a burial and its funeral the next midday; spawn raiders during a feast; run a feast of another continent; save and load in the middle of one; load an older save.

## Children's chores

- Children from 10 until they grow up (14) help on their own: they pick marked berry bushes, carry the berries home, and bring wood to hearths and campfires. It takes them 50% longer than a grown-up, and they carry 6 at a time.
- Food, warmth, sleep, feasts, class and church come first. They never chop, mine, build or hunt, take no work orders, and still don't count as workers.
- Numbers in `CHORES` (data/work.js); which work: `children: true` in `WORK` and `JOBS`. Nothing new in the save.
- Dev tools: Village > Child > "Add a child of 10".
- To test: add a child, mark berry bushes in summer (and some trees, which they leave alone) and watch them pick and carry; let a hearth run low in winter; hold a class and see them go there first; a feast day; a child under 10 does nothing.

## Raiders as prisoners

- **Falling:** a raider beaten by a villager falls instead of dying about half of the time, and lies there wounded. If nobody brings them in, they die within a day and become an ordinary body.
- **Prison** (Areas and Zones, Z): a zone in a closed room with beds, one prisoner per bed. Villagers don't sleep in prison beds. Once no raiders are left on the map, villagers carry the wounded there; with no free prison bed they stay where they fell, and an alert says so.
- **Prisoners** heal, sleep and stay in the room, and get meals brought. They don't work, fight, take orders or count as villagers. In a cold winter the room needs a hearth.
- **Click a prisoner** for a card. Ask to join: 10% at first, +5% for each day they were fed, at most 80%, once every 3 days, not when the village is full. Let go: they walk off the map.
- **Escape:** only if the room is broken open, or after half a day of starving. They run for the edge as a raider with bare fists; drafted villagers can stop them.
- Numbers in `PRISON` (settings.js). Save version 55 (`prisoner` on a villager, `alive` on a body, `prison` on a bury target, `fallen` on a raid).
- Dev tools: World > Prisoners: Prison at screen centre, Add a prisoner, They will say yes, Starve them; World > Raiders: Raiders fall now.
- To test: build a prison, spawn raiders, press Raiders fall now, and watch them carried in and fed; the same with no prison, and with every bed taken; ask to join (with and without They will say yes); let one go; take down a wall, and starve one, then stop them with drafted villagers; save and load with someone wounded, being carried, and locked up; load an older save.

## Stockpile filters and priority

- **What an area takes:** with Stockpile picked in Areas and Zones (Z), choose kinds of goods before drawing: Fresh food, Dry food, Materials, Other goods. With everything on, a click picks only that kind; more clicks add or take away kinds. Draw over an old area to change it. Small coloured dots on the tiles show the kinds; hover says it in words.
- **Fill first** (a small yellow arrow): goods go there before any other area that takes them. Without it, areas that take fewer kinds fill before those that take everything.
- Villagers bring goods to an area that takes them, and fetch and eat where the goods lie. If nothing takes a kind (the panel's header says so) or its area can't be reached, it goes on any stockpile tile.
- **Roofs count per item now:** only the food that lies under a roof spoils slower (before: the share of all stockpile tiles under a roof, for all food alike). Food piled higher than a full stack doesn't count as under that tile's roof.
- Fire burns what lies on the tile, as before. Raiders still steal from any part of the stockpile.
- Kinds in `STOCK_KINDS` (data/items.js; `store` on an item). Save version 56 (`kinds` and `first` on each stockpile tile; older stockpiles take everything).
- To test: draw an area for Fresh food in a room, and one for Materials outside; watch the stacks move, and villagers carry wood and berries to different places, eat in the room and fetch wood outside; hover both; Fill first on one of two areas; draw a stockpile where nothing takes materials (the header); draw over an area with everything on; save and load; load an older save.

## Villagers panel spacing, and the quest card in the middle

- The Villagers panel has more room between the tabs and filters, the column headings and the rows. The Work tab is now called "Click to Assign Jobs", and People "View Villagers".
- The quest card opens in the middle of the screen (before: at the top).
- To test: open Villagers, look at both tabs and scroll with many villagers; with a quest going on, click its line top-left.

## Title case

- All standalone text is in title case: buttons, tabs, headings, tooltips, hover and status lines, alerts, notes, the Controls list and the dev tools ("Going to Chop (Blocked by Ada)"). Full sentences end in a period and stay as they are; so do banner stories, hints, the chronicle and names you type.
- It's done when a text is drawn (`title-case.js`). Techs, policies, ideologies, spirits, traits, effects and zones also have their capitals in the tables, so they match inside sentences. Nothing changed in the save.
- To test: open every panel and hover some buttons; hover villagers, plans and the stockpile; the info window (I); an event banner (title in capitals, story not) and an alert; look for words cut off.

## Accuracy fixes 1: small data fixes, and warmer hearths

- **Winter and hearths:** a French winter is 4 °C by day (was 1). Walls keep out much less cold (wood +6 °C, stone +8), and the hearth does the warming (up to +16, never above 18 °C). It's lit when its room would be under 12 °C: day and night in a cold winter. One wood lasts longer (2 a day). Numbers in `HEARTH` and the `..._INSULATION` lines (settings.js).
- **In an old save,** a house without a hearth is colder in winter than before, stone houses too. A room of more than about 25 tiles needs two hearths in Asia and North America.
- **Small fixes** (rows marked Done in ACCURACY.md): names in the Americas, raiders and burials, dates of a few events, rain in the Sahel only in summer, no hard winter in the Andes, maple sugar, a trader with a pack in the Americas and Oceania, the text of Quarantine, the picture of the research table.
- The sickbed has a green cross, and the health bars a small heart. Save version unchanged (56).
- To test: load an older save; in Europe, jump to winter and compare a room with and without a hearth (hover both), by day and at night; look at a sickbed and the villager list; start a village in North or South America and in Oceania and call merchants from the dev tools.

## Accuracy fixes 2: millet, earth walls, and each continent's own bread

- **Pearl millet** (Africa) is the Sahel's starting crop: ripe in 12 days, and the best grain in a bad year. Sorghum is slower but gives more now (6 a tile); only villages founded from 900 on start with its seed. Peddlers in Africa sell seed of both, so an older save can get millet.
- **Earth walls** (Build > Structure): mud brick in Africa and South America, pounded earth in Asia. No materials, but 9 seconds of work (wood: 3). Between wood and stone in strength (160) and warmth (+7 °C), and they don't burn. A door can go on them. They don't count as stone for a cathedral.
- **Bread by continent:** Asia steams cakes in a steamer; Africa pounds grain in a mortar and cooks porridge; North America boils corn bread; South America steams cakes in leaves; Oceania has no mill and bakes roots straight in an earth oven (5 roots and 1 wood make 6). Same rules otherwise. All in `LOCAL_NAMES` (data/local-names.js).
- The saved keys stay (`bread`, `oven`, `mill`), so save version unchanged (56). An old mill in Oceania stays on the map, but does nothing.
- To test: a new village in each continent: Build > Structure and Production, and the Production panel (X); in Oceania build an earth oven and watch taro being baked; draw an earth wall with no wood in stock, and put a door on it; in Africa start in the Middle Ages (sorghum seed); then load an older save, and one from another continent right after it.

## Foxtail millet for northern China

- **Foxtail millet** (Asia) is the main starting crop there (30 seed): sown in spring or summer, ripe in 12 days, and good in a bad year. Rice is now a small extra (10 seed, was 30). Peddlers in Asia sell millet seed, so an older save can get it. Save version unchanged (56).
- To test: a new village in Asia: the crops in Areas and Zones (Z) > Fields, a millet field from sowing to ripe, and its stack in the stockpile; load an older Asian save and call a peddler from the dev tools (Events > Merchants).

## Wood walls: a new name, and dearer where trees are few

- The wall is called Wood Wall now. It costs 8 wood in Asia and 10 in Africa and South America, still 5 elsewhere. In Africa it stays 5 until 250 BC, when mud brick became common there; an alert says so.
- Turning a wood wall into a door still costs 3 more wood, and taking one down gives 3 back, everywhere. Walls and plans in old saves stay; plans not built yet cost the new price. Numbers: `WALL_COST_IN`, `WALL_COST_FROM` (settings.js). Save version unchanged (56).
- To test: the price in Build > Structure on each continent; in Africa start in Prehistory (5 wood), open Build, go to 250 BC with the dev tools (Time > Go to a date) and see the price and the alert; build one wood wall there and count the wood.

## Earth Building: a technology for earth walls

- **Earth walls need a tech now:** Earth Building (`TECHS`, cost 20). Villages in Asia and South America know it from the start, and in Africa those founded after 250 BC. A village in Africa's Prehistory can research it early, for up to twice the points. It's lost when the last villager who knows it dies; walls already built stay.
- Europe, North America and Oceania don't have it in their tree (`places` in `TECHS`, used for the first time: `techsHere`, research.js).
- Save version 57: villagers in older saves learn it where it was common by then.
- To test: in Africa start in Prehistory: the mud-brick wall is locked; research Earth Building (T, Classical tab; dev tools: Research) and build one. Asia, South America and Africa in the Middle Ages: known at the start. Europe: not in the tree. Load an older save from Asia, Africa or South America: the wall can still be built.

## Accuracy fixes 3: the medium rows that only needed data

- **Crops:** yams moved from Africa to Oceania; African rice in Africa (seed at the start from 250 BC on; peddlers sell it).
- **North America:** tame turkeys only from 1776 (`startFrom` in `LIVESTOCK`), and fur traders bring only pigs; from 1776 traders with a wagon (`frontierTraders`) bring the other animals.
- **Masonry** is known from a year in each place (`knownFrom`): at the start in Europe, Asia and South America from the Classical era on, in Africa from the Middle Ages, in North America and Oceania in the Modern era. Earlier it costs up to twice as much.
- **Places of worship:** the zone is called Place of Worship (key `church`). Mosques in Africa from 750; chapels, churches and churchyards in colonial and modern America and Oceania.
- **Ideologies:** Free Commune only in Europe, no Lordship in North America. An old village that follows one keeps it until another takes over.
- **Traders and events:** the caravan from the west no longer brings silk; salt caravans from 750 on; no canoes in Oceania's Prehistory, and other names there; the drying Sahara instead of the Bantu expansion; the Inca's share in late May.
- Someone who brings a tech the village never knew "brings knowledge the village lacked" (it said "lost").
- Save version unchanged (57). To test: a new village in Africa (Classical), Oceania and North America (Early Modern, then Modern): the crops in Areas and Zones (Z) > Fields and the animals; Masonry in Research (T); the Place of Worship zone; call merchants and run newLandSouth and incaShare from the dev tools; load an older save, best an African one with yam fields.

## Accuracy fixes 4: the high rows that only needed data

- **North America:** goosefoot (a grain to pound) and sunflowers are the first crops. Maize comes in 900 and beans in 1300 (`startFrom` in `CROPS`, a year per place): until then they aren't in the Fields menu, unless the village already has them. Before 900 the mortar pounds seeds (`before` in `LOCAL_NAMES`).
- **Oceania:** bananas, breadfruit and coconuts; sweet potatoes from 1000; kangaroos from 1788. Traders with a pack sell the seed of all these crops.
- **Epidemics:** the Black Death only in Europe. China has a great pestilence in 1353; Africa hears of the dead in Tunis and Cairo in winter 1348, and it comes about one time in three. The Americas: 1617 and 1634 (North), 1525, 1558, 1589 and 1720 (South). Smallpox now and then in the Americas from 1641 and in Asia from 960.
- **The mita of Potosí** (South America, every spring 1573–1812, not in the first year): send a man to the mines for a year, pay with food, or refuse and be raided.
- **The Sahel:** late rains instead of a wet spring, and a bad harvest is a drought (`events` in `LOCAL_NAMES`).
- Save version unchanged (57). To test: new villages in North America (Prehistory, then Middle Ages) and Oceania (Prehistory, then Modern): the Fields menu, a field of each new crop, the kangaroos; with the dev tools (Events) run lateRains and a bad harvest in Africa, pestilenceChina in Asia, epidemicNA1617, and mitaPotosi in South America with each answer; load an older save from North America or Oceania.

## Accuracy fixes 5: a farming year, crops, animals, techs and titles for each place

All rows of ACCURACY.md are done with this step. The file is removed; its last version, with the sources, is in the git history.

- **Farming year** (`climate` in `PLACES`, `RESTS`, new file js/climate.js): the calendar stays the same, but each place sows and rests at its own time. Africa: sowing from June, a dry season from December to May (it kills crops that aren't ripe; animals still graze). The Andes: sowing from September, frost from June to August. Oceania: crops all year. A new village starts when the sowing begins. Hover the date to see it.
- Crops that can't be ripe before the frost or the dry season aren't sown any more (everywhere). Berries, herbs, young animals, the harvest event, heavy rain and hard winters follow the place's own year.
- **Years for crops and animals** (`startFrom`, a year per place): hens, pigs, sheep and cattle, rye, oats, wheat, barley and potatoes come when they really came. Merchants sell the seed.
- **Techs:** in Asia Woodblock Printing from 868, the Hand Cannon from 1288, and its own Medicine.
- **Titles** for the leader by era and place (Consul, Village Head, Dugu-tigi, Sachem, Kuraka, Ariki...), an Imam in Africa, the Silk Road from 130 BC.
- **Burials:** Europe buries its dead from 250 on; stone tombs in the Andes from 1000.
- Save version 58: in older saves from Africa and the Andes, crops in the fields don't die for a year.
- To test: a new village on each continent: hover the date, the Fields menu (Z), the livestock (X), the leader's title (P); in Africa and the Andes play or jump (dev tools, Time) to the first day of the dry or cold season with crops in the fields; Asia's research tree (T); load an older save from Africa or South America.

## Accuracy fixes 6: the last three leftovers

- **Africa:** from 750 the altar is a **mihrab** (name, picture and texts; same cost and effect), because a mosque has no altar (`since` and `zones` in `LOCAL_NAMES`). A village that lives past 750 gets it the next time it's loaded.
- **North America:** fur traders bring pigs (and buy livestock) only from 1607, with the first lasting colony (`{ kind, fromYear }` in `animals` of `MERCHANTS`).
- **North America:** a Chiefdom can be followed until 1776, not only until 800 (`erasIn` in `IDEOLOGIES`).
- Save version unchanged (58). To test: Africa, Middle Ages: Build > Furniture shows Mihrab, and a room of 16 tiles with one is a Mosque (Africa, Prehistory still has the Altar). North America, Middle Ages, 8 villagers or more: Politics (P) > Ideology lists Chiefdom.

## Audit: bugs fixed, and systems that work together

Everything in AUDIT.md is done (16 bugs, 8 ideas, 5 overlaps).

- **Bugs:** people in class, at a service or warming up fill the room instead of blocking the door; brothers and sisters don't become couples; someone gets up at night to tend the bleeding; the village only ends when nobody is left at home or away; a meal fills by how much was eaten; a child gets its father's name also when he's away or dead; the last grown-up doesn't leave children behind; guests and prisoners don't count in the village's stability and power; the sick, sleeping or striking aren't sent to trade first; drafted or stopped villagers free their sickbed; hunters go home at bedtime; no fields, pastures, graveyards or gathering spots indoors.
- **Strikes:** 10 quiet days after one, however it ended.
- **Raiders** take what lies where they stand. Goods in the open go first; they break into a closed store only when nothing lies outside.
- **Fire:** heavy rain and snow hold it back outdoors and may put it out; late rains (Africa) make it spread more.
- **Feast Days** (policy): no more daily cost. Those who come to a feast get one more meal and 75% more mood from it, if there's food to spare.
- **Close the Village** also stops classes and services.
- **Back from away:** stories (mood for everyone), wounds, a sickness, or a tech.
- **Prisoners let go:** well fed (3 days), raids are half as likely for a year; starved, 1.5 times as likely. The card says which.
- **Night guard:** with a watchtower, one villager with Guard as their main job watches at night and sleeps in the morning. Sparks then start fewer fires.
- **Merchants:** food, livestock and weapons are worth up to 60% more in troubled times.
- **Merged:** Day of Rest is part of Holy Days (work 8% slower). Only services make a village Pious; Holy Days makes that twice as fast. A Pious leader makes services cheer people more. Village Assemblies work better with a meeting hall.
- Dev tools: World > Prisoners: Fed for 3 days, Starved for 2 days. "Policy years" is gone (nothing uses it).
- Save version 59 (Day of Rest becomes Holy Days; days under Holy Days count as services held).
- To test: load an older save. Put a school or church in a room with one door and watch a class fill it. Call a raid (dev tools) with one pile in the open and one behind walls. Start a fire during heavy rain. Bring villagers away back. Let go a fed and a starved prisoner. Make someone with a watchtower a Guard and watch them at night.
