# Historia: 50 feature ideas (Hearts of Iron 4 and RimWorld)

*Written 13 December 2026. Ideas only: nothing here is started.*

What I read: DESIGN.md (built list, High priority, Later ideas, decision log), HISTORY.md, PROGRESS.md, UPDATE.md, PLAN-UI.md, the code tables (`POLICIES`, `DECISIONS`, `STABILITY_CAUSES`, `POWER_CAUSES`, `EFFECTS`, `EVENTS`, `CHOICE_OUTCOMES`, `MOOD_CAUSES`, `WORK`, `JOBS`, `RECIPES`, `TECHS`, `DISEASES`, `TILES`, `ITEMS`), and REVIEW.md from git history (it was removed on 12 Dec). **IDEAS.md doesn't exist, and DESIGN.md has no Skipped list**, so only the built list and Later ideas were checked for repeats.

Note: burials are already built (graveyard, styles, bodies), so ideas that use them don't count as needing something new.

**Tags:**
- **[DATA]** can be done as pure data in the existing tables, no new code.
- **[NEEDS: …]** needs a system that isn't built yet.
- **[EXTENDS: …]** builds on something already built or already in Later ideas.

---

## Part 1: Hearts of Iron 4 (25 ideas)

**H1. Village path (a focus tree)** · Large · ★4
The player sees a second tree beside Research, with long village projects ("Clear the woods", "Raise a church", "Charter a market") that take weeks and give lasting bonuses.
Reuses: `research-window.js` (tabs, auto layout, scrolling), a `FOCUSES` table shaped like `TECHS`, outcomes from `CHOICE_OUTCOMES`, `EFFECTS`. [EXTENDS: research tree]

**H2. Village spirits (national spirits)** · Small–medium · ★4
Lasting traits of the village shown as icons in the Politics panel ("Plague-scarred", "Hardy folk", "Pious"), given by events and choices, some for decades.
Reuses: `EFFECTS` (a spirit = an effect with no end or a very long `lasts`), modifiers read like `policyFactor`, a new `spirit` outcome in `CHOICE_OUTCOMES`. [EXTENDS: EFFECTS]

**H3. Law groups** · Small–medium · ★4
Policies come in groups where only one can be on at a time ("Land: common fields / strips / enclosure", "Grain: free / rationed"), and switching costs power.
Reuses: `POLICIES` (a new `group` field), `enactPolicy` repeals the other one, the Politics panel. [EXTENDS: POLICIES]

**H4. More everyday policies** · Small · ★3 · [DATA]
New policies built only from the existing modifiers: "Fast days" (meal 0.85, stability −3), "Rise at dawn" (work 0.92, tiring 1.15, stability −3), "Easy pace" (work 1.05, tiring 0.85, stability +3).
Reuses: `POLICIES` with `work`, `meal`, `tiring`. Wording must fit every era, since policies have no era lock yet.

**H5. Village council (advisors)** · Medium · ★4 · [NEEDS: leaders]
The player appoints villagers to seats (Elder, Reeve, Priest or Shaman by era) for power; each gives a bonus while they live and the seat empties when they die.
Reuses: `POLICIES`-style modifiers, villager `id`s in the save, `removeVillager` (health.js) to empty the seat, `ERAS` for seat names.

**H6. A village head (the leader)** · Medium · ★4
One villager leads; the info window shows a crown, their mood moves stability more, and when they die a succession banner asks who's next.
Reuses: `STABILITY_CAUSES` (a cause from the head's mood), `ASKS` (a `succession` ask), `killVillager`, `villager-info.js`. This is the leaders system other ideas need.

**H7. Village assembly (elections)** · Medium · ★2 · [NEEDS: leaders]
Every few years a banner offers two candidates, each promising a policy; the winner becomes head and enacts it for free.
Reuses: `showChoice`, `POLICIES`, `enactPolicy`. (On the "avoid" list below.)

**H8. Event flags and chains** · Small · ★4
Choices leave marks that later events check, so hiding grain from the soldiers can bring them back angrier a season later.
Reuses: a `flag` outcome in `CHOICE_OUTCOMES`, a `needsFlag` / `notFlag` field read by `checkEvents`, `checkEventTable` to catch typos, flags saved as a plain list. [EXTENDS: `after` in EVENTS]

**H9. "What if" branches in history** · Small · ★3 · [DATA] once H8 is built
Real history stays fixed, but the village's own answers lead on to different follow-ups: refuse the tithe → the bishop's men come; pay → the priest blesses the fields.
Reuses: `EVENTS`, `choices`, `then`, H8's flags. Keeps documented history apart from gameplay guesses (decision log).

**H10. Missions with a deadline** · Medium · ★4
A banner sets a task ("Have 150 wood before the first frost"); a bar in the Politics panel counts down, and success or failure runs outcomes.
Reuses: `DECISIONS` (a `mission` entry with `goal` and `days`), `EFFECTS` for the timer, `runOutcomes`. [EXTENDS: goals or milestones in Later ideas (on hold)]

**H11. A choice at each new era** · Small · ★4
When the calendar crosses into a new era, the "new era" banner asks how the village meets it ("Keep the old ways" / "Take up the new"), giving a spirit or a free tech.
Reuses: `NEW_ERA` banner (calendar.js), `showChoice`, `CHOICE_OUTCOMES` (`learnTech`, `stability`, H2 spirits).

**H12. Summon a scholar** · Small · ★3
A decision spends power to speed up the current research project.
Reuses: `DECISIONS`, one new `research` outcome in `CHOICE_OUTCOMES` (adds progress via research.js).

**H13. More decisions** · Small · ★3 · [DATA]
New one-off acts from existing outcomes: "Beg the monastery for grain" (power for `addItems`), "Proclaim a day of mourning" (`memory`), "Send for kin" (`addVillager`), "Promise better times" (`stability`).
Reuses: `DECISIONS`, `CHOICE_OUTCOMES`, `when: 'decisionRoomForVillager'`.

**H14. Neighbouring villages** · Large · ★4 · [NEEDS: combat step 6 for their wars]
Two or three neighbours with an opinion bar each; events and choices raise or lower it, and opinion changes what they send (help in a famine, refugees, or raiders).
Reuses: `PLACES.x.eras` names for their names, `CHOICE_OUTCOMES`, raid size in `checkRaid`. [EXTENDS: "the wider region" in the core idea]

**H15. The lord and autonomy** · Medium · ★4
A bar shows how free the village is from its lord or chief; paying dues lowers it, refusing raises it but brings soldiers, and at the ends special events fire.
Reuses: the dues events (`tithe`, `requisition`, `soldiers`), `ASKS` `dues`, `EFFECTS` (`defiedTheKing`), `STABILITY_CAUSES`. [EXTENDS: dues events]

**H16. Unrest in the land (world tension)** · Small–medium · ★3
A regional mood shown in the top bar's tooltip ("Troubled times") that rises with wars, plagues and famines nearby and makes raids and refugees more likely.
Reuses: `EFFECTS` chance factors, `checkEvents`, event `places` severity (`placeSeverity`).

**H17. Production overview** · Small–medium · ★4
A tab in the Stockpile panel lists each item's rough gain and use per day ("Wood +12 / −18, 6 days left"), in red when running out.
Reuses: `addStock` (count changes by day), the registry and `listen()`, the food-days counter in `top-bar.js`. Fits the player as the planner.

**H18. Practice at stations (production efficiency)** · Small · ★3
A mill, oven or workbench that keeps making the same recipe gets faster, up to a limit, and loses it when switched.
Reuses: `RECIPES`, `continueCraft` / `finishCraft` (crafting.js), a number per station saved by tile x,y.

**H19. Building queue with priority** · Medium · ★4
A list of every building plan where the player drags the order or marks one urgent, and builders follow it.
Reuses: `findBuildWork` (building.js) sorts by priority first, bottom-bar panel style, plans saved by tile.

**H20. Weather slows outdoor work** · Small · ★3
In heavy rain or snow, outdoor jobs and walking slow down, shown in the effects list.
Reuses: `EFFECTS` (`wetYear`, `hardWinter`), `stepTime` (pathfinding.js), `startJob` time factors, `roomOf` to tell indoors from out.

**H21. A shelter room (defence plan)** · Small–medium · ★4
The player marks one room as the shelter; in a raid, undrafted villagers run there instead of just away.
Reuses: `rooms.js` (`roomOf`), the flee rule in `nextAction`, raids (raids are still allowed while combat step 6 is paused).

**H22. Too early to research** · Small · ★3
Researching a tech before its year in this place costs more ("ahead of its time"), shown on the tech box.
Reuses: `TECHS` dates per place (`placeValue`), research cost in research.js. [EXTENDS: "cheaper past knownFrom" in Later ideas, the other side of it]

**H23. A second research slot** · Small–medium · ★3
A tech (Writing, a school) lets the village work on two research projects at once.
Reuses: research.js project, `TECHS` `does`, research tables found with `tilesByKind`. Different from the research queue in Later ideas.

**H24. Power from a meeting place** · Small · ★3
A room with a research table or hearth marked as "the hall" gives a little political power each day.
Reuses: `POWER_CAUSES` (one new check), `rooms.js`, `tilesByKind`.

**H25. Crisis policies** · Small · ★4
Some policies can only be enacted during a crisis: "Close the village" in plague (no newcomers, slower spread), "Eat the seed grain" in famine.
Reuses: `POLICIES` (a `when` field, like `DECISIONS` has), `isQuarantined`-style check in sickness.js, `seedNeeds` (farming).

---

## Part 2: RimWorld (25 ideas)

**R1. Storyteller choice** · Small–medium · ★5
On the start screen the player picks a storyteller (Gentle, Steady, Cruel) that sets how often bad events come, and adds a quiet spell after each disaster.
Reuses: `checkEvents` chances, raid size in `checkRaid`, start-scene.js, saved like `placeKey`.

**R2. Raids sized by wealth** · Small · ★4
Raid size grows with the village's wealth (stock and buildings), not just the era, so a rich village draws bigger bands.
Reuses: `checkRaid` size, stock counts, `tilesByKind`.

**R3. Traits** · Medium · ★5
Each villager has one or two traits (Hard-working, Glutton, Night owl, Brave, Sickly, Cheerful) shown in the info window and changing needs and mood.
Reuses: a `TRAITS` table in `js/data/`, `MOOD_CAUSES`, the factors in `startJob` and needs, `villager-info.js` (`VILLAGER_INFO`), children may inherit one (family.js).

**R4. Backstories by era and place** · Small–medium · ★4 · [NEEDS: traits (R3) or villager skill (Later ideas)]
Newcomers come with a line of past ("Shepherd's son from the hills", "Former legionary") from their place and era, which gives a trait or a known tech.
Reuses: `PLACES.x.eras` like `names.js`, `villager.knows`, `addVillager`.

**R5. Mental breaks** · Medium · ★4
A villager at the bottom of their mood breaks for a while: sulks and wanders, eats too much from the stockpile, or kicks a door.
Reuses: mood.js, `hurt()` on walls (the raiders' wall damage), eating.js, alerts. [EXTENDS: Leaving and Strike, which are village-wide]

**R6. Inspirations** · Small · ★4
A villager in a great mood is sometimes inspired: works twice as fast for a day, teaches a tech in one go, or writes a book quickly.
Reuses: mood.js, `startJob` times, teaching and writing in research.js, alerts.

**R7. Opinions and friendships** · Large · ★2
Villagers like or dislike each other; friends work better together, rivals quarrel.
Reuses: mood.js, family.js couples. (On the "avoid" list below.)

**R8. Room roles** · Medium · ★4 · [NEEDS: furniture (Later ideas)]
A room is named by what's in it (Hall, Workshop, Chapel, Bedroom), and using a room for its role gives mood (eating in a hall, praying in a chapel).
Reuses: `findRooms`, `tilesByKind`, `MOOD_CAUSES`. [EXTENDS: "furniture and warm homes for mood" in Later ideas]

**R9. Dirt and cleaning** · Medium · ★2
Blood, mud and food scraps make tiles dirty; a cleaning job keeps rooms clean, and dirty rooms make sickness more likely.
Reuses: `JOBS`, `WORK`, sickness.js. (On the "avoid" list below.)

**R10. Herbs and medicine by era** · Medium · ★4
Healers use medicine from the stockpile when tending: herbs in Prehistory, salves in the Middle Ages, real medicine in Modern; better medicine heals faster.
Reuses: `ITEMS`, tending (health.js), `CROPS` for a herb plot, `RECIPES` for salves. [EXTENDS: "tending the sick" in Later ideas]

**R11. Food poisoning** · Small · ★4
Eating raw grain or food about to spoil can give a villager the flux, so the player has a reason to bake and store well.
Reuses: `eatMeal` (eating.js), `SPOIL`, `makeSick` with `DISEASES.flux`.

**R12. Pottage** · Small · ★3 · [DATA]
A new food item made at the oven from cabbage, turnips and grain: more meals than the raw crops and a small mood lift.
Reuses: `ITEMS` (a food entry), `RECIPES` (station oven), stock targets in the Stockpile panel, the item's `memory` field with a `MOOD_CAUSES` entry like `ateBread`.

**R13. More travellers** · Small · ★3 · [DATA]
New choice events like the peddler: a pilgrim asking for bread, a salt seller, a wandering healer, a tinker who fixes tools for wood.
Reuses: `EVENTS` with `run: 'showChoice'`, `CHOICE_OUTCOMES` (`addItems`, `takeShare`, `memory`, `learnTech`), `places` and era ranges.

**R14. Barter caravans** · Medium · ★4
A caravan camps at the edge for a few days; the player trades items at set rates in a small panel, and the caravan's goods depend on place and era.
Reuses: the peddler choice, `ITEMS`, stockpile counts, combat.js spawning at the edge (for walking in). [EXTENDS: peddler; "money and prices" in Later ideas]

**R15. Quests from messengers** · Medium · ★4
A rider offers a task with a reward ("Shelter a wounded knight for 5 days", "Send 30 grain to the abbey within 20 days"), shown with a timer.
Reuses: `showChoice`, `EFFECTS` (`lasts` as the timer), `runOutcomes`, `addVillager` for a guest. Shares code with H10.

**R16. Festivals at a gathering spot** · Medium · ★4
On a feast day, villagers stop work and gather at a marked spot or the hall; the more who come, the bigger the mood lift.
Reuses: feast-day events (`easter`, `martinmas`...), `holdFeast` decision, `MOOD_CAUSES` `feast`, a zone like the graveyard (modes.js). Funerals could use the same gathering. [EXTENDS: feast days and Hold a feast]

**R17. Village customs (precepts)** · Large · ★2
Each village picks customs (how the dead are honoured, food taboos, holy days without work) that change mood rules.
Reuses: `MOOD_CAUSES`, `BURIAL_STYLES`. (On the "avoid" list below.)

**R18. Allowed areas** · Medium · ★3
The player draws an area and limits villagers to it, for example keeping children inside the walls or the sick near home.
Reuses: zone modes (modes.js), pathfinding targets, saved like the graveyard (`"x,y": true`).

**R19. Stockpile filters and priority** · Medium · ★4
Each stockpile area can take only some items (food under a roof, wood near the hearths) and be marked high priority.
Reuses: stockpile areas and stacks (map.js), `ITEM_ORDER`, `SPOIL` (roofed food), delivering in jobs.js.

**R20. Recreation need** · Medium · ★2
Villagers need some free time each day (chatting, a walk, games), or their mood drops.
Reuses: the needs pattern in sleep.js, `MOOD_CAUSES`. (On the "avoid" list below.)

**R21. Guests who bring knowledge** · Medium · ★4
A travelling monk, scholar or craftsman asks for a bed for a few nights; while they stay they teach one villager a tech the village lacks.
Reuses: `addVillager`-style spawning, beds (`assignBed`), teaching in research.js (`learnTech`), `ASKS`. Fits "knowledge in heads".

**R22. Ruins with a lost book** · Medium · ★4
Some maps have old ruins; mining or clearing them can turn up a book or tablet of a lost tech.
Reuses: terrain.js `makeMap` (like the ore veins), `RECORDS` items, reading in research.js, `isUnexplored` for hidden rooms.

**R23. Hunting wild animals** · Large · ★4 · [NEEDS: animals]
Deer and boar roam the woods; the player marks them to hunt for meat and hides.
Reuses: `ACTIONS` (a Hunt action), combat.js `attack`, `ITEMS`, `addBody`-style carcass. [EXTENDS: livestock in Later ideas, the wild side]

**R24. Downed raiders as prisoners** · Medium · ★3 · [NEEDS: combat step 6 (a downed state)]
A beaten raider falls instead of dying; villagers carry them to a locked room, and later the player can let them go or ask them to join.
Reuses: `killFighter`, body carrying (`carrierId`, burial.js), rooms, the newcomer ask.

**R25. Children's chores** · Small · ★3
Children from about 10 do light work (carry berries, pick bushes, fetch wood), slower than grown-ups.
Reuses: `isChild` / `ageOf` (family.js), `WORK` (an `children: true` mark per entry, like `duringStrike`).

---

## Top 10 (in order)

1. **R1 Storyteller choice:** tunes every event the game already has, for little code, and lets players pick their own difficulty.
2. **R3 Traits:** turns villagers into people, and almost every system (needs, work, mood, family) can read them.
3. **H8 Event flags and chains:** small code that makes all the history data react to the player's own choices.
4. **H11 A choice at each new era:** gives the centuries-long game its turning points, using banners that already exist.
5. **H2 Village spirits:** lets history leave a lasting mark ("Plague-scarred"), which is the heart of the long game.
6. **H25 Crisis policies:** gives power a real use in plagues and famines, the moments that matter most.
7. **H17 Production overview:** the player is a manager who plans ahead, and this shows what they're running out of.
8. **R11 Food poisoning:** small, and makes baking and good storage matter in the core food loop.
9. **R5 Mental breaks:** a personal version of Leaving and Strike, so low mood shows on single villagers.
10. **R22 Ruins with a lost book:** ties the map to the knowledge system, the game's most unusual idea.

## Five to avoid (they would swamp the game)

1. **R7 Opinions and friendships:** every pair of villagers needs a number, and with 30 villagers over centuries that's a web the player can't follow or steer.
2. **R17 Village customs:** a second rule system on top of mood, eras and places, with many combinations to balance and test.
3. **H7 Village assembly:** elections every few years mean more banners with little real choice, on top of events, strikes and decisions.
4. **R9 Dirt and cleaning:** a chore job that adds busywork for villagers and the player without adding history or decisions.
5. **R20 Recreation need:** a fifth need on top of food, rest, warmth and mood, which slows work and makes balance harder.

## A bundle of three: "History remembers"

**H8 Event flags and chains + H9 "What if" branches + H2 Village spirits.**
Flags let a choice echo later; branches use them to give the history events consequences; spirits make the biggest outcomes last for generations. Together a refused tithe or a plague survived becomes part of the village's character over centuries, mostly with new data after two small pieces of code.
