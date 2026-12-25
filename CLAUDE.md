# Historia

The game's design document is below. Read it at the start of every session and follow its rules.

@DESIGN.md

## Other docs (open them only when needed)

- **CODE-MAP.md:** what every code file owns, and technical notes. Read the part you need before changing code you don't know.
- **LATER.md:** later ideas, open questions, small known gaps. Read it when choosing or planning what comes next.
- **PROGRESS.md:** a short handoff. Read it when picking up work from an earlier session.
- **HISTORY.md:** every step in detail. Search it; never read it whole.

Don't put an @ in front of these names: then they would load in every session.

## Keeping the docs up to date (keep it short)

When a feature is finished:
- Add a **short** entry for it at the end of **HISTORY.md** (what it does, and a one-line "To test"). Don't read the whole file to do this.
- Update the short summary and "What I want to build next" in DESIGN.md only if they change.
- A new, split or changed code file: update its row in CODE-MAP.md.
- New ideas, shortcuts and leftovers go into LATER.md; remove what's done.
- Update PROGRESS.md **only when the user asks** (for example at the end of a session), and keep it at about 5 KB.

**Keep DESIGN.md under about 20 KB**, because it loads in every session. One or two lines per system; details go to HISTORY.md, CODE-MAP.md or LATER.md. If it grows past 20 KB, shorten it in the same step. Never drop a rule, a decision or an open to-do to save room: move it, or ask.

## Testing (to save usage)

- After a change: run `node --check` on the changed files, and the existing quick Node tests if there are any. That's all.
- **No headless browser runs, screenshots or new test scripts** unless the user says something didn't work (then test as much as needed to find the bug), or asks for them.
- The user tests every feature in the game themselves.

## Working style (to save usage)

- Keep replies short.
- Small features: build straight away when the request is clear; only ask when there's a real choice to make.
