# Historia

The game's design document is below. Read it at the start of every session and follow its rules.

@DESIGN.md

## Keeping the docs up to date (keep it short)

When a feature is finished:
- Add a **short** entry for it at the end of **HISTORY.md** (what it does, and a one-line "To test"). Don't read the whole file to do this.
- Update the short summary and "What I want to build next" in DESIGN.md only if they change.
- Update PROGRESS.md **only when the user asks** (for example at the end of a session).

## Testing (to save usage)

- After a change: run `node --check` on the changed files, and the existing quick Node tests if there are any. That's all.
- **No headless browser runs, screenshots or new test scripts** unless the user says something didn't work (then test as much as needed to find the bug), or asks for them.
- The user tests every feature in the game themselves.

## Working style (to save usage)

- Keep replies short.
- Small features: build straight away when the request is clear; only ask when there's a real choice to make.
