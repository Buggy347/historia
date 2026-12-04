# Historia: Design

## The core idea

Historia is a top-down 2D colony sim in the spirit of RimWorld. You look down on a small patch of land and watch a group of villagers live, work and try to survive.

At the start of a game you pick a **place** and an **era** to found your village, for example medieval England, ancient Egypt or feudal Japan. That choice shapes everything that follows. Over time, **historical events** that fit your place and era hit the village:

- **Plagues** that make villagers sick
- **Wars** and raids that threaten the village
- **Harvests**, good years and bad, that decide whether there's enough food

So every place and era plays differently, and part of the fun is seeing how your village handles the history of its time.

**The player keeps the village alive.** Villagers look after themselves in small ways, but the village only survives through the player's decisions. For example, villagers will eat on their own, but only food the player has had them harvest and store. If the player doesn't plan ahead, the village goes hungry.

The game runs in a web browser. It's made with JavaScript and the Phaser 3 game library.

## What's built so far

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

**How to run it:** double-click `index.html` in the project folder. It opens in your browser on the start screen. No internet needed.

**Files:** `index.html` (the web page), the game code in the `js/` folder (see "How the code is organized" below), Phaser in the `libs/` folder (don't edit it), and `CREDITS.md` (credits and licenses).

**Backup:** the code is saved on GitHub at https://github.com/Buggy347/historia

## How the code is organized

The game code is split into small files in the `js/` folder. There are no build tools: `index.html` first loads Phaser from `libs/phaser.min.js`, then our files one after another with `<script>` tags. The files share their names with each other, so **the order of the script tags matters**. A file can only use things from files loaded above it, and `main.js`, which starts the game, comes last.

| File | What it owns |
|------|--------------|
| `settings.js` | All the numbers you can change to experiment, the places (`PLACES`) and eras (`ERAS`), the kinds of job (`JOBS`), the starting villagers, and small helpers (`foodColor`, `drawItemIcon`, `formatYear`) |
| `start-scene.js` | The start screen: choosing a place and era, Start, Load saved game |
| `colony-scene.js` | The colony scene (the world): `create()` builds it, `update()` runs every frame. Also the camera, game speed, selecting a villager, and build-mode clicks |
| `map.js` | The tiles: making and drawing the map, tile checks, hover descriptions, blueprints, gather marks, the stockpile areas and their stacks, berry regrowth, and pathfinding |
| `villagers.js` | The villagers: making them, deciding what to do next (`nextAction`), walking, delivering, eating, jobs (chop, harvest, build), building work, health and death (`hurt`, `killVillager`) |
| `orders.js` | The player's orders (right-click) and the order queue (Shift + right-click) |
| `calendar.js` | Days, seasons and winter, the harvest event, and event banners (`showEvent`) |
| `save.js` | Saving and loading: where the save is kept (the only code that knows), and turning the game into plain data and back |
| `ui-scene.js` | Everything that stays put on screen: counters, villager panel, speed and Save/Load buttons, hover info, banners and notes |
| `pause-menu.js` | The pause menu (Esc): Resume, Save, Load, Controls, Quit to start screen |
| `bottom-bar.js` | The bar along the bottom and its panels: Villagers (the table), Build, Gather and Stockpile |
| `dev-tools.js` | The dev tools (press `): the testing shortcuts and their panel |
| `main.js` | Starts the game. It must stay last |

The UI scene works the same way: `pause-menu.js`, `bottom-bar.js` and `dev-tools.js` add their methods to it with `Object.assign(UIScene.prototype, { ... })`.

The colony scene is one big class whose methods live in several files. `colony-scene.js` has the class itself, and `map.js`, `villagers.js`, `orders.js`, `calendar.js`, `save.js` and `dev-tools.js` each add their methods to it with `Object.assign(ColonyScene.prototype, { ... })`. That means "add these functions to the colony scene, as if they were written inside the class". Inside them, `this` is the colony scene, as usual. A new colony method goes into whichever of these files it belongs to.

## What I want to build next

The next feature hasn't been picked yet. Ideas:

**First: quality of life (small steps that make the game nicer to play)**
- Villager panel with status, and camera pan/follow: done (step 10).
- Pause and speed controls: done (step 11).
- Queue of orders (Shift + right-click): done (step 12).
- Number keys 1/2/3 to select a villager and jump the camera to them: done (step 13).
- Hover info (point at a tile to see what it is): done (step 14).

**Now: UI cleanup (three steps).**
- Pause menu (Esc): done (step 25).
- Bottom bar with Villagers and Build panels: done (step 26).
- Still to do: **a slim villager list on the right**, with just the three villagers (dot, number, name, what they're doing, food and health bars). Follow and the details move to the Villagers panel.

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
- Historical events (plagues, wars, harvests) that depend on the place and era you chose. The harvest is done (step 18), and the banner can be reused for more events. **On hold** until more basic features are built. Ideas for later:
  - **Plague**: a villager falls sick and can't work for a few days (more likely in some eras). It can lower health with `hurt(villager, amount, 'the plague')` (step 22).
  - **Raid**: raiders steal part of the stockpile (later: defences).
  - **Era-specific events**, for example the Black Death in medieval England (1348).

## Rules for working on this game

- Keep it simple.
- Add one feature at a time.
- Explain each step in plain language. I'm a beginner.
- Always tell me how to run and test the new feature.
- Stop after each feature so I can try it before moving on.
- Update this file whenever a feature is finished.
- Save to GitHub (commit and push) when I ask.
- **Check the existing systems before building a new one.** Reuse what's there instead of making a parallel system. For example: any damage goes through `hurt()`, any announcement through `showEvent()`, any new villager job through `JOBS` and `startJob`/`finishJob`, anything shown on screen through the registry and `listen()`. New colony methods go into the file that owns that area (see "How the code is organized").
- **Every new feature must support saving.** Any new game state goes into `makeSaveData()` and is put back when a game is loaded. Saves hold plain data only (numbers, text, true/false, lists, simple objects), never Phaser objects. Anything that points at something else is saved as an ID (a villager's `id`, a tile's x and y). If the save format changes, raise `SAVE_VERSION`.
