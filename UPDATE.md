# Historia: update since the game summary

## 1. Date and last feature

12 December 2026. Last feature finished: **burials and graves**.

## 2. What changed

Since stone walls and rocks (7 December):

- **Doors in stone walls.**
- **Chronicle (C):** a dated record of the village's story.
- **Continents:** six places instead of France (see section 5).
- **Better movement:** diagonal steps, one villager per tile, new routes round new walls.
- **Interface:** clickable alerts, tooltips, a food counter in days, sounds, a Settings menu, tutorial hints and a help screen (H).
- **Village names and surnames.**
- **Choice events:** events with buttons, like a travelling peddler.
- **Quarantine and Smithing work:** the sick stay in bed; iron spears.
- **Hills with iron ore** replace scattered rocks.
- **Fleeing children outrun raiders.**
- **New look:** a new colour palette and hand-drawn sprites.
- **Politics (P):** a stability number sets work speed. Political power pays for policies (Rationing, Long workdays, Day of rest) and decisions (a feast, a call for settlers). In deep unrest, families leave and villagers strike.
- **Top bar:** speed, date, stability, power and food.
- **Burials and graves:** the dead leave bodies. Draw a graveyard in the Stockpile panel (Z), and villagers bury the dead there. The grave depends on the era: a mound, a pyre (it costs wood), or a churchyard cross. Hover a grave to see who lies there. Burials go in the chronicle. Unburied bodies lower mood and spread sickness. Raiders get graves too, without names.

## 3. Bugs fixed

All three review fixes are done, and the code has them:

- **Cleaning saves on load:** done. Unknown names are dropped instead of crashing.
- **Drafted villagers sleeping and warming up:** done, when no enemies are on the map.
- **Autosave before events:** done for autosaves. A manual save made while a question is on screen still loses the question.

Also fixed: strikers still tend wounds and refuel hearths, and the Politics panel fits the screen. Long hover labels (on a grave, for example) no longer run off the screen.

## 4. Corrections

- **Places:** France is now "Europe", one of six continents. Old saves load as Europe.
- **Work speed:** stability sets it, not mood.
- **Controls:** new keys H, C and P. The Esc menu has Settings. Speed and date moved to the top bar. Z now also draws the graveyard.
- **Eras:** still five, but start dates depend on the continent.
- **Save version:** 16, up from 6.

## 5. Continents

Yes, the places tags are added. Events, crops, techs and books say where they happen.

France is no longer the only place. There are six continents, each with its own land, era dates, names, raiders and crops. But only Europe has real history. The others get everyday events, plus the Black Death in Asia and Africa.

## 6. Known problems

- No history outside Europe. In Europe, none for Prehistory, 476–1344, 1454–1561 or Modern.
- A manual save loses an open question.
- Uprisings aren't built yet. They wait until combat is unpaused.
- Graves can't be removed or moved yet. Outside Europe there are only mounds and plain graves.
- The grass sprite is only a test.
- Some event text may sound medieval in other eras or places.
- Drafted villagers keep fighting when sick.
- The research tree only fits three rows.
- Two code files are too long and should be split.

## 7. What to playtest next

1. **A full unrest cycle.** Lower stability in the dev tools. Watch a strike, try each answer, then watch a family leave.
2. **Politics over a few years.** Does power build up at a fair rate? Is each policy worth its cost?
3. **A start outside Europe.** Do the land, crops and names feel right? Is it too quiet without history?
4. **Burials.** Let a few villagers die without a graveyard, then draw one. Do the mood and sickness from unburied bodies feel fair? Try the pyre in Classical Europe.

## 8. Open questions

1. What comes next: history for a new place or era, or another area from the later ideas?
2. If history, which first: another continent, or a missing era in Europe?
3. Should newcomers bring back knowledge the village has lost, or should lost knowledge stay lost?
