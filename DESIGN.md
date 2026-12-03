# Historia: Design

## The core idea

Historia is a top-down 2D colony sim in the spirit of RimWorld. You look down on a small patch of land and watch a group of villagers live, work and try to survive.

At the start of a game you pick a **place** and an **era** to found your village, for example medieval England, ancient Egypt or feudal Japan. That choice shapes everything that follows. Over time, **historical events** that fit your place and era hit the village:

- **Plagues** that make villagers sick
- **Wars** and raids that threaten the village
- **Harvests**, good years and bad, that decide whether there's enough food

So every place and era plays differently, and part of the fun is seeing how your village handles the history of its time.

The game runs in a web browser. It's made with JavaScript and the Phaser 3 game library.

## What's built so far

**Step 1: the map and wandering villagers** (done)

- A map of 25 × 18 square tiles: grass, with trees scattered randomly. The layout is different every time you load the page.
- Three villagers drawn as colored circles: **Ada** (red), **Bram** (blue) and **Cora** (yellow).
- Each villager wanders on their own, pausing and then stepping one tile at a time. They never walk onto trees or off the edge of the map.
- Clicking a villager shows their name and a white ring that follow them around. Clicking the grass hides them.

**How to run it:** double-click `index.html` in the project folder. It opens in your browser. You need an internet connection, because the page downloads Phaser when it loads.

**Files:** `index.html` (the web page), `main.js` (the game code).

**Backup:** the code is saved on GitHub at https://github.com/Buggy347/historia

## What I want to build next

The next feature hasn't been picked yet. Ideas:

**Soon (small steps):**
- **Send a villager somewhere.** Select a villager, click a tile, and they walk there, going around trees. (Suggested first, because almost everything else needs villagers to find their way.)
- **Chop trees for wood.** Villagers cut down trees and a wood counter goes up.
- **Hunger.** Each villager has a hunger bar that slowly drops.
- **Bigger map with a movable camera.** Scroll around and zoom in and out.

**Later (the big goals):**
- A start screen where you choose the place and era.
- A calendar with days, seasons and years.
- Historical events (plagues, wars, harvests) that depend on the place and era you chose.

## Rules for working on this game

- Keep it simple.
- Add one feature at a time.
- Explain each step in plain language. I'm a beginner.
- Always tell me how to run and test the new feature.
- Stop after each feature so I can try it before moving on.
- Update this file whenever a feature is finished.
- Save to GitHub (commit and push) when I ask.
