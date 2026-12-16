# Historia: update since the game summary

## 1. Date and last feature

16 December 2026. Last feature finished: **villager traits**.

## 2. What changed

Since burials and graves (12 December):

- **Playtest fixes:** a wider villager list, a top bar that fits, and a path line that reaches the tree.
- **Doors turn to fit their wall; beds turn with Q / E.**
- **The inside of hills is hidden** until mining comes close.
- **Questions survive a save:** a question on screen comes back after loading.
- **Sick villagers leave the fight:** a drafted villager who falls sick is undrafted.
- **Research tree (T):** a tab per era, and it scrolls.
- **New interface, the same look everywhere:**
  - Every panel has a close X.
  - Build and Actions show their choices in groups.
  - Politics, Stockpile and the villager window have tabs.
  - The Villagers table and the chronicle sort and filter.
  - The dev tools are in A–Z order.
- **Seed corn:** villagers never eat the seed kept for the fields. A free decision, "Eat the seed corn", lets the hungry eat it for 5 days.
- **History for every continent and era** (see section 5).
- **Villagers away:** events can send villagers away.
  - Who goes: conscripts, workers, people who flee, people on voyages, gold seekers.
  - Coming back: after a while they walk back in, or die away, or stay where they went.
  - Gone for good: families who leave for new land.
  - While they're away, the village loses what only they know. The top left shows who is away and for how long.
  - At least 2 grown-ups always stay home. Usually you choose first: send them, pay instead, refuse and face a raid, or spend power.
- **Raids that carry people off:** Vikings and slave raiders take villagers who weren't drafted, if any raider gets away.
- **Storyteller:** on the start screen you pick Gentle, Steady or Cruel.
  - It changes only random disasters: raids, sickness, soldiers or officials taking food, and bad weather.
  - Gentle: disasters half as often, smaller raids. Cruel: half again as often, bigger raids. Steady: as before.
  - After each disaster comes a quiet spell with no other disaster: 20 days (Gentle), 10 (Steady) or 3 (Cruel). A year is 40 days.
  - Dated history (like the Black Death) and the yearly tithe never change.
  - Older saves play as Steady.
- **Villager traits:** every villager has one or two traits, shown in the info window (I, Overview).
  - Hard-working: works faster. Glutton: gets hungry sooner and is unhappy when hungry. Night owl: goes to bed later and tires slower.
  - Brave: runs only when enemies are close, and hits harder. Sickly: catches sickness more easily and suffers more. Cheerful: in a better mood.
  - Children may take after a parent. Villagers in older saves get random traits.

## 3. Bugs fixed

- **A manual save lost an open question:** fixed. Questions come back after loading.
- **Drafted villagers kept fighting when sick:** fixed.
- **The research tree only fit three rows:** fixed. It scrolls and has a tab per era.
- **Villagers ate the seed corn, so farming died after a year:** fixed.
- **Too-long code file:** the dev tools file was split.

## 4. Corrections

- **Save version:** 21, up from 16. Older saves still load.
- **Controls:** Q / E turn a bed before placing it. In build mode, keys 1–9 follow the Build panel's order.
- **History dates:** a few events in your list use their real dates: the Second Punic War in 218 BC (not 175 BC), the Vikings in France from 799 (not 725), the Qing conquest in 1644 (not 1675), and Peru's independence wars in 1820–24 (not 1825). The Black Death stays on its fixed date in 1348.
- **Africa:** the game's Africa is the Sahel. Three events from far away were swapped for the Sahel's own history of the same time, with the same effects: Mali's decline for Great Zimbabwe, Ségou's wars for the Ashanti, and the Fulani jihad for the Zulu.
- **Livestock:** the game has no animals yet, so armies and raiders take food instead.

## 5. Continents

Every continent now has some real history. Where an event really hit that land, it has full effects. Where it didn't, it comes as news only.

- **Europe (France):** the Bronze Age collapse; Hannibal; Caesar's foragers and levies; the Huns and Attila burning the fields; the plague of Justinian; the Vikings; a Norse voyage to Vinland; the Mongols as news; then the Hundred Years' War and Early Modern France as before. The Modern era adds the Revolution and Napoleon.
- **Asia (northern China):** the Han pestilence; the steppe peoples (304–439); the Mongols (1211–1234); plague waves after 1348; the Qing conquest (1644).
- **Africa (the Sahel):** farmers moving on; news of Persia in Egypt and of two plagues; plague waves after 1348; Mali's decline; slave raids (1550–1850); Ségou; the Fulani jihad.
- **North America (eastern woodlands):** a Norse voyage; slave raids (1670–1715); the American Revolution; Haiti and Mexico as news; the gold rush.
- **South America (an Andes valley):** the Inca (the mita every spring, and a share of the harvest); news of the slave trade; the independence wars in Peru.
- **Oceania:** the gold rush (1851–60).

## 6. Known problems

- **History has long gaps,** for example Europe 912–1344, Asia after 1650, and Oceania before 1851.
- **Uprisings aren't built yet.** They wait until combat is unpaused.
- **Graves can't be removed or moved yet.** Outside Europe there are only mounds and plain graves.
- **The grass sprite is only a test.**
- **Some event text may sound medieval** in other eras or places.
- **Away shortcuts:** a pregnancy pauses while the mother is away. If nobody is left at home, the game ends, even with villagers still away.
- **The PAUSED sign** covers the end of a very long place name at the Normal UI size.
- **One code file (the map) is nearly too long** and should be split soon.
- **The storyteller is only shown on the start screen** (and in the dev tools). You can't change it during a game.
- **The start screen is tight at the Normal UI size:** it shrinks its gaps and title to fit the new row.

## 7. What to playtest next

1. **Traits.** Does each one feel noticeable but not too strong? Is Hard-working (jobs 20% quicker) or Cheerful (+8 mood) too good?
2. **Each storyteller for a few years.** Does Gentle feel calm enough, and Cruel hard but fair? Are the quiet spells the right length? Does the start screen look right at all three UI sizes?
3. **A long game outside Europe** (Asia or Africa). Do the history events feel right? Too many or too few?
4. **Villagers away over a few years.** Does losing men to the army hurt too much? Is the mita every spring too heavy in South America?
5. **Raids that take captives.** Is it fair? Does drafting everyone stop it?
6. **Farming with the seed rule** over a few years. Is about 20–25 field tiles per villager right?
7. **The new interface** at all three UI sizes.

## 8. Open questions

1. What comes next: filling the history gaps, or another area from the later ideas?
2. Should villagers back from the army bring something home, or come back changed?
3. Should newcomers bring back knowledge the village has lost, or should lost knowledge stay lost?
4. Should the storyteller also change how often bad harvests come? Should you see it during a game (for example in the chronicle) and be able to change it?
5. Should traits show in the Villagers table? Should there be bad traits too (lazy, cowardly), and traits that can't go together?
