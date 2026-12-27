# Historia: progress (a short handoff for a new Claude session)

*Last updated: 24 December 2026, after the accuracy fixes (`b88a9a5`). Save version 58. This docs clean-up came after it.*

Read DESIGN.md first (it loads by itself). CODE-MAP.md says what every code file owns and holds the technical notes; HISTORY.md has every step in detail; LATER.md has the ideas and open questions. Keep this file at about 5 KB: replace old news, don't add to it.

## Where things stand

- **Size:** 109 script files in `js/` and `js/data/`, about 37,000 lines without the packed fonts and sprites.
- **Built since 22 December** (each has a section in HISTORY.md, from "Animals, step 1"):
  - Hunting, and livestock part A.
  - Meeting hall, two research projects at once, and the early research penalty.
  - The shelter, weather, the region's tension, and raids by wealth.
  - Quests, feasts and funerals, children's chores, prisoners, stockpile filters.
  - Title case for all standalone text.
  - Accuracy fixes 1–6: real dates, crops, animals, techs, titles and a farming year for each place.
- **Next:** the user's choice; ask first. The roadmap is in DESIGN.md. **Livestock part B is paused** until the user says so (plan it first), and so are combat step 6 and the uprising.
- **Not confirmed as tested by the user:** livestock part A; warnings and hints (21 Dec); idle villagers, speed keys and named saves (21 Dec). The test lists are in HISTORY.md. For livestock, listen above all for: loading an older save, the 13 columns of the Work tab at the Normal UI size, and long lists in the trade window.
- **Large files** to split when next touched: see High priority 7 in DESIGN.md.

## Testing approach that worked

*By default only `node --check` (see CLAUDE.md). The rest is for when the user reports a bug or asks for it.*

- **Logic tests in Node:** join the files listed in `index.html` in order into one bundle and load it with `vm` and a fake `Phaser` (`Scene`, `Game`, `Math.Between`, `Math.Distance`), then test functions on hand-made maps. The data files alone (`options.js` + `settings.js` + `js/data/*.js`) load in plain Node with no fake Phaser.
- **Screenshots:** `node tools/screenshots.js <shots> --size all` (names from its `SHOTS` table, like `politics:policies`, `dev:Time`, `villagers?villagers=12`), into `screenshots/<size>/`. A new screen state is a new name in `runShot` (js/shots.js), or a `showTab` on its panel. About 6 s of game time per picture, 4 at a time; headless Chrome stops drawing after a second or so, so setup must happen while the scene is created. Mouse and keys can't be simulated, so the user tests input.

## Windows notes

- The shells are PowerShell 5.1 and Git Bash. `python` in Git Bash hung once (the Windows Store stub); `node -e` is the safe choice for scripted edits, and the Edit tool for multi-line ones.
- Some files are CRLF and some LF: a scripted replace must match the file's line ending. Check that each old text is found exactly once.
- Read the `.js` files as UTF-8 (they contain "×" and "·"). PowerShell's `>` writes a BOM: strip it before `JSON.parse`.
- In a Python heredoc, use a quoted `<<'EOF'` (a `\\n` got collapsed into real newlines once). No double quotes inside a PowerShell here-string commit message.

## Old notes in git

- The long version of this file, with a paragraph per step: `git show b88a9a5:PROGRESS.md`.
- Removed files, all finished or outdated: `git show b88a9a5:PLAN-UI.md` (UI overhaul), `b88a9a5:UPDATE.md`, `b88a9a5:IDEAS-50.md`, `518ef2f:REVIEW.md` (code review; IDs like S1 and H5 in old notes), and ACCURACY.md (see the commit before `c49a2c0`).
