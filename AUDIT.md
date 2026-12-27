# Audit: all systems and how they work together

**All of it is done** (2026-12-27, see the end of HISTORY.md). The line numbers below are from before the fixes.

*27 December 2026. A report only: no game code was changed.*

**How it was done.** I read the code of every system (all the colony files, plus the tables they use). Then I ran the real game code in Node with a stand-in for Phaser (no screen), in small set-up scenes and in longer runs.

**What the labels mean**
- **Confirmed:** I made it happen by running the game's own code, or, where it says "by reading", the code allows no other result.
- **Suspected:** it looks wrong in the code, but I didn't run it.

**Not covered:** the drawing of the screens (UI files), the dev tools, and whether the texts and history in the events are right. My runs have no real Phaser, so please look at a bug once in the game before fixing it.

---

## A. Bugs

### High

**A1. People block the door of a school, a place of worship or a warm room** · confirmed
- **What goes wrong:** the first to arrive stops just inside the door, and the rest can't get past. They queue outside, give up and try again. Classes teach 1 or 2 people, services are nearly empty, and in winter people freeze in front of a warm room.
- **Measured:**

| Scene | Now | If people waiting step aside (a trial, not in the game) |
|---|---|---|
| School, 10 pupils: in the room when a class ends | 1–2 | 5–6 |
| Worship, 10 villagers: in the room when the service ends | 1 | 6 |
| One shared warm room, 12 villagers, 8 winter days: time spent at zero warmth | 30–37% | about 4% |

- **When it's not a problem:** in a house where everyone has a bed next to the hearth, nobody froze.
- **To see it:** a closed room with one door and a lectern, a Teacher, and several children or idle villagers. Watch the door.
- **Where:** `joinGathering` (facilities.js:265), `goWarmUp` (warmth.js:292), `canStepAside` (movement.js:77). Only wandering, stopped, sheltering and feasting villagers step aside. "In class", "At the service" and "Warming up" are missing.
- **Size of the fix:** small.

### Medium

**A2. Brothers and sisters can marry** · confirmed
- **What goes wrong:** `canPair` checks age, mood and whether they're single, never family. In my test 6 of 12 brother-and-sister pairs became couples within 25 days. A parent and child at most 15 years apart could too. This matters most in the long game, where most villagers are born in the village.
- **Where:** family.js:165. `parentIds` already holds what's needed. **Fix:** small.

**A3. Nobody tends wounds at night** · confirmed
- **What goes wrong:** at night everyone goes to bed before looking for work, and tending counts as work. By day a wound was bandaged in 3 to 9 seconds. In the evening it waited until morning (17 to 22 seconds) and cost about 14 more health. I found no note that this is on purpose.
- **To see it:** wound someone just after dark (dev tools).
- **Where:** `nextAction` (villagers.js, sleep comes before `findWork`), `findTendWork` (health.js:68). **Fix:** small.

**A4. The game ends while villagers are still away** · confirmed
- **What goes wrong:** if the last villager at home dies while others are away (soldiers, workers), the game says "Nobody is left", though they were due back.
- **Where:** `killVillager` (health.js:131) counts only those at home. `headcount()` already counts both. **Fix:** small to medium, because an empty village must be able to wait. If nobody can come back, it should still end.

### Low

| | What goes wrong | Where | Status |
|---|---|---|---|
| A5 | One berry fills a villager completely (a normal meal is 5). In a famine the last scraps feed people too well. | eating.js:83 | confirmed |
| A6 | A child born while the father is away or dead gets the mother's surname and has no father on record. | family.js:299 | confirmed |
| A7 | Unhappy grown-ups can all leave and keep only orphans behind. The game goes on with nobody able to work. | politics.js:299 | confirmed |
| A8 | A starving or sick prisoner or guest counts as a villager: a starving prisoner costs power and unlocks "Eat the Seed Grain". | politics.js:586–594, 659–663 | confirmed |
| A9 | The Trade button can send a sick villager. The code doesn't check for sleep, a mood break or a strike either. | merchants.js:133 | confirmed (sick), suspected (the rest) |
| A10 | A drafted villager keeps their sickbed, so another patient can't use it. | facilities.js:311 | confirmed |
| A11 | Fields can be drawn inside a school or other room. | farming.js:23 | confirmed |
| A12 | The same gap for graveyards, and for buildings on some zones. | burial.js:145, map.js:17 | suspected |
| A13 | A newborn or newcomer can get the first name of someone who is away. | family.js:100 | confirmed by reading |
| A14 | "On strike" is shown when the villager is really drafted or a child (fetching a stray). | herding.js:155 | confirmed by reading |
| A15 | A Teacher may start a class for someone who is sick or told to stay put, and who won't come. | facilities.js:226 | suspected |
| A16 | Hunters carry on into the night. | villagers.js, `nextAction` | suspected |

**A choice, not a bug:** after "Break the strike" a new strike can start the next day. With stability kept under 30, that happened within 10 days in 14 of 30 tries. A few quiet days would feel fairer.

### Checked across the groups, and fine
- **Random stress runs:** 8 runs of about 400 random actions each, on all six continents: killing, drafting, wounding and sending away villagers in the middle of work, raids, fires, strikes, merchants, quests, and saving and loading. No crash, no frozen villager, no impossible stock, no bed with two owners, no body carried by nobody. Only A10 turned up.
- **Longer runs:** 8 villages for up to about a year and a half each, with saving and loading on the way. No crash.
- **Saving and loading:** what was saved came back the same. The one difference was a few units of food eaten at the moment of loading.
- **Tables:** all events pass the game's own check on all 30 starts (6 continents, 5 eras). Merchants, recipes, crops and quests name only items that exist.

---

## B. Better interactions

Checked against DESIGN.md and IDEAS-50.md: none of these is already built, planned or rejected there.

| | Idea | What the player would notice | Joins | Size |
|---|---|---|---|---|
| **B1** | **Raiders take what lies where they stand** | A walled granary really protects the food, and an open pile of wood can be bait. Today raiders at any stockpile tile, even an empty one, take from the whole stock: in my test they stole barley that lay in a sealed room. HISTORY.md says this is how it was built, so it's a change, not a bug. | raids, stockpile areas, walls | small–medium |
| **B2** | **Rain and snow against fire** | Heavy rain slows a fire or puts it out; a dry spell is dangerous. Today fire looks only at the season. | fire, weather | small |
| **B3** | **The Feast Days policy makes real feasts bigger** | On a feast day the village eats more and is much happier. Today the policy only makes every meal bigger, and feasts don't know about it. | policies, feasts, food | small |
| **B4** | **Close the Village also stops classes and services** | In a plague you choose: keep the mood and the lessons, or keep people apart. Once A1 is fixed, rooms fill up and this matters more. | sickness, school, worship, policies | small |
| **B5** | **Those who come home bring something back** | A soldier returns with a scar and a story, a worker with a tech, or someone with a sickness. Sending people away becomes a gamble, not only a loss. | villagers away, knowledge, sickness, mood | small–medium |
| **B6** | **Letting a prisoner go has a point** | A well-fed prisoner who is freed makes the next raid less likely; one who starved makes it more likely. Today it earns nothing. | prisoners, raids, tension | small |
| **B7** | **Guards take the night watch** | A Guard sleeps by day and is awake at night, sees fires early and wakes a Healer for the wounded. | jobs, sleep, fire, wounds | medium |
| **B8** | **Prices follow the times** | In troubled times merchants ask more for food and pay more for weapons, so a full store is worth something. | tension, merchants | small |

---

## C. Redundant systems

| | What overlaps | My advice | What the player would lose | Risk to old saves |
|---|---|---|---|---|
| **C1** | **Day of Rest and Holy Days** (policies). Both: slower work, more stability, some upkeep. | **Merge** into Holy Days | One of two near-equal choices | Medium: a village with Day of Rest must be moved to Holy Days in a save step |
| **C2** | **Two ways to become Pious:** 5 years of Holy Days, or 40 services. With Holy Days and no place of worship, the village then gets −4 mood for missing services. | **Merge:** services make it Pious, and Holy Days makes that quicker | Becoming Pious without a place of worship | Low |
| **C3** | **"Pious" twice:** a village spirit and a leader trait with the same name and the same effect. They add up. | **Keep both, but change the leader's**, for example services give more mood | Nothing | Low, if the key stays the same |
| **C4** | **Feast Days policy and real feasts:** the same name, no link. | **Keep**, and join them (B3) | Nothing | None |
| **C5** | **Village Assemblies and the Meeting Hall:** the policy is +5 stability for 1 power a day; the hall gives power. | **Keep**, but let assemblies work better with a hall | Nothing | None |
| **C6** | **Two moods for one service:** "Services at the..." for all, "Prayed at the..." for those who came. | **Keep.** It rewards coming, once A1 is fixed | – | – |
| **C7** | **Watchtower, Guard and Watchmen:** all warn of raids. | **Keep.** They build on each other | – | – |
| **C8** | **Teaching one to one and school classes** | **Keep.** The first works before there's a school | – | – |

**Remove outright: nothing.** The only one I'd really take out is Day of Rest, by merging it (C1).

---

## Suggested order
1. A1 (the door), then A2, A3 and A4.
2. The small ones that change play: A5 to A10.
3. B1, B2 and B3, one at a time.
4. C1 and C2 together, because both change Holy Days.
