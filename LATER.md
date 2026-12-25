# Historia: later ideas and open questions

Not loaded by itself. Read it when choosing or planning what comes next. **None of this is picked: ask before starting one.** The roadmap and what is paused are in DESIGN.md. Remove an entry when it is done or dropped.

## Later ideas, by area

- **Livestock** (kept simple in part A): animals don't age, there are no barns, and all pastures share one count (one closed in and one open count as one pasture for grazing).
- **Stockpiles** (kept simple): the stock is still one number per item, so goods aren't hauled between areas (changing what an area takes moves them at once), and areas with the same settings count as one. A recipe with two ingredients takes both where the first one lies.
- **Farming:** droughts as events; maybe a "Three-field system" tech (it would only matter for eras before about 800 AD). The daily "Spoiled..." note may need to be quieter (the chronicle gets one line a season).
- **Houses and families:** doors on stone walls (now only in a gap); furniture and warm homes for mood; family names carried on, inheritance; a faster "years pass" mode.
- **Knowledge and research:** more media (clay tablets, scrolls) as `RECORDS` entries (ask first); materials (parchment) and fire; maybe only villagers who know a tech can use it (everything asks `knows()` in `research.js`, the one place to change). Cheaper techs past their `knownFrom` year ("behind the times" in HOI4). A research queue; villager skill; real effects for the "coming later" techs (plate armour, printing, hand cannon).
- **Jobs:** job skill that grows; jobs shown in the hover or the villager list; a job filter in the Villagers table. Per-villager work priorities (on top of `WORK`).
- **Traits:** shown in the Villagers table; bad traits (lazy, cowardly); traits that can't go together; traits that only show at an age.
- **Prisoners** (kept simple): an escaped raider who is caught again counts as a new person; prisoners do no work; letting them go earns nothing.
- **Combat step 6 (paused):** war, battle and invasion with the same parts: *invasion* = a big group that wants to kill or capture; *battle* = two sides in the field (maybe allies); *war* = a chain of raids and battles tied to the era. Needs groups/factions and morale (flee when losing). More defences against raids (palisade, alarm bell, spike traps). Rules: reuse `hurt()`, `showEvent()`, `JOBS` and the registry; fighters are saved as plain data (targets as `id`s). Leftovers: raiders re-plan their path every step (fine for small groups, maybe slow for big battles); raiders don't pick the weaker door; villagers have fists or a spear (no bows or armour yet); soldiers are the `raiders` side under another name; raiders don't set fires.
- **Eras:** more events of their own for each era and continent; a mill and bread for the settlers of modern Oceania (for now their wheat is only cooked in stew or fed to animals); a medium for writing before 400 AD (a Classical village knows Writing, but books start in 400).
- **History gaps:** for example Europe 912–1344, Asia after 1650, Oceania before 1851. More history after 1348 (with `date`, `after`, `fromYear`/`toYear` and `EFFECTS`).
- **Events:** livestock in events ("cattle driven off"; until then, armies and raiders take food); more diseases; sending the sick to bed by day too (now only at night, when tired, or with Quarantine; in bed they lose health 15% slower, `BED_REST`). Dues, outbreaks and refugees still use their own code (could become `showChoice` events).
- **Politics:** events that push support for an ideology (the `support` outcome exists); policies locked by era (through `whyNotNeeds`); effects for the settlement tiers (now only a Hamlet differs: no limits on jobs).
- **Religion:** the church tied to Rule of the faithful; more names for places of worship outside Europe. (See also Religion on the roadmap.)
- **Burials:** graves can't be removed or moved yet; every villager's burial adds a chronicle entry; outside Europe the styles are mostly mound and plain grave (stone tombs in the Andes from 1000).
- **Trade:** roads that bring merchants (and faster walking); money and prices in a late era (barter until then); merchants selling seed for crops from other continents; more trade goods and supplies (`supply` in ITEMS).
- **Storyteller:** changing it mid-game (now only in the dev tools), showing it after the start, letting it change harvest chances.
- **Saves:** IndexedDB instead of localStorage (the 5 MB limit), compressing saves, deleting a named save (now only replaced), real save files when the game becomes an .exe.
- **Chronicle:** it is kept whole; over centuries it may grow large (a shortcut): then keep the last entries and fold older ones into the summary.
- **Sprites:** more PNGs (walls and rocks that join would need a set of pieces); a grass sprite per place (the grass now is only a test); item and villager sprites aren't supported yet. Tiles that turn (`turns` in `TILES`) are drawn turned only from code shapes: a sprite PNG for a door or bed would not turn yet (a shortcut).
- **Other:** more kinds of berries; goals or milestones (on hold: more basic features first).

## Small known gaps

- At the Normal UI size, the PAUSED sign (top-bar.js) covers the end of a very long place card (a long village name, like "Saint-Martin-des-Champs · North America · Middle Ages"): move it clear of the card. The start screen is tight at that size too.
- Carried items could be used for mills, ovens and hearths too (now only seeds and building materials, `useCarried` in jobs.js: a shortcut).
- A pregnancy waits while the mother is away. The game ends when nobody is home, even with villagers away.
- The tithe on crops skips flour, bread, stew and dried food. A spear is lost with its owner.
- `drawMap()` redraws everything on any change (slow-ish only in big villages).
- What a warning has already told isn't saved, so it's told again after loading.

## Open questions for the user

1. Fill the history gaps, or leave them?
2. Should villagers back from the army bring something home, or come back changed?
3. Should the storyteller also change bad harvests, and be visible or changeable during a game?
4. Traits: show them in the Villagers table? Add bad traits, and traits that can't go together?

**Balance to watch when playing** (from 16 December, maybe already answered):
- Traits: noticeable but not too strong? Is Hard-working or Cheerful too good?
- Each storyteller for a few years: are Gentle and Cruel right, and the quiet spells?
- A long game outside Europe: too many or too few history events?
- Villagers away and captives: too harsh? Is the yearly mita too heavy?
- Farming with the seed rule: is 20–25 field tiles per villager right? (A villager eats about 95 food a year.)

## Ideas from Hearts of Iron 4 and RimWorld

What's left of a list of 50 (13 December 2026); the rest is built. The full text of each: `git show b88a9a5:IDEAS-50.md` (same numbers). Stars are how well it seemed to fit, out of 5.

- **H1 Village path** (large, ★4): a second tree with long village projects ("Clear the woods", "Charter a market") that give lasting bonuses. Can reuse the research window.
- **H4 More policies** (small, ★3): "Fast days" (eat less), "Rise at dawn" (faster, more tiring), "Easy pace" (the other way). Only data.
- **H5 Village council** (medium, ★4): villagers appointed to seats (elder, reeve, priest) for power; each gives a bonus while they live.
- **H8 Event flags and chains** (small, ★4): choices leave marks that later events check.
- **H9 "What if" branches** (small, ★3, needs H8): the village's own answers lead to different follow-ups; real history stays fixed.
- **H10 Missions with a deadline** (medium, ★4): "Have 150 wood before the first frost". Quests now do a part of this.
- **H11 A choice at each new era** (small, ★4): the "new era" banner asks how the village meets it, for a spirit or a free tech.
- **H12 Summon a scholar** (small, ★3): spend power to speed up research. One-off decisions were folded into policies, so this needs a new place.
- **H13 More one-off acts** (small, ★3): "Beg the monastery for grain", "Day of mourning", "Send for kin". The same problem as H12.
- **H14 Neighbouring villages** (large, ★4): on the roadmap; an opinion bar per neighbour that changes what they send.
- **H15 The lord and autonomy** (medium, ★4): a bar for how free the village is; dues lower it, refusing raises it but brings soldiers.
- **H18 Practice at stations** (small, ★3): a mill or oven that keeps making the same thing gets faster.
- **H19 Building queue** (medium, ★4): partly built (Shift + click numbers plans); left is a list to reorder.
- **R4 Backstories** (small–medium, ★4): newcomers come with a line of past that gives a trait or a known tech.
- **R6 Inspirations** (small, ★4): a villager in a great mood works twice as fast for a day, or teaches a tech in one go.
- **R8 Room roles** (medium, ★4): partly built (school, hospital, worship, hall); left are workshops, dining rooms and bedrooms that give mood.
- **R10 Medicine by era** (medium, ★4): partly built (herbs, remedies, the Medicine tech); left are salves and modern medicine as items, and a herb plot.
- **R13 More travellers** (small, ★3): a pilgrim, a salt seller, a wandering healer, a tinker. Only data.
- **R18 Allowed areas** (medium, ★3): limit villagers to an area, like children inside the walls.
- **R21 Guests who bring knowledge** (medium, ★4): a monk or craftsman stays some nights and teaches a tech. Guests exist now.
- **R22 Ruins with a lost book** (medium, ★4): old ruins on the map can hold a book or tablet of a lost tech.

A bundle that fits together, "History remembers": H8 + H9, with the village spirits that are already built.

**Five to avoid** (they would swamp the game):
1. **R7 Opinions and friendships:** a number for every pair of villagers, a web the player can't follow or steer.
2. **R17 Village customs:** a second rule system on top of mood, eras and places.
3. **H7 Village assembly with elections every few years:** more banners with little real choice. (Electing a leader when one is needed is built.)
4. **R9 Dirt and cleaning:** busywork without history or decisions.
5. **R20 Recreation need:** a fifth need that slows work and makes balance harder.
