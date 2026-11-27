# S01 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Server: config, infrastructure (DB, clock, mail boundary), auth module (models, validation, service, controller, middleware, routes), 31 Jest tests | First test run: 31/31 pass, but Mongoose 9 printed deprecation warnings for `findOneAndUpdate({ new: true })` (AI, reading test output) | Switched to `returnDocument: 'after'` | 31/31 pass, no warnings | (S01 commit) |
| 2 | 2026-11-23 | Mail-failure test | Expected `console.error` from the simulated failure cluttered the test output (AI) | Test spies on `console.error`, asserts it was called, then restores it | Clean output | (S01 commit) |
| 3 | 2026-11-23 | `requireRole` middleware first called `requireAuth` with a dummy `next` | Code review by AI before tests: awkward and easy to misuse | Extracted one `authenticate(req)` used by both `requireAuth` and `requireRole` | Clearer; tests unchanged | (S01 commit) |
| 4 | 2026-11-23 | README "Setup and run" section | AI's own edit command used backticks inside a shell string; the shell ran them as commands (all failed harmlessly) and the README text came out garbled (AI, on re-reading the file) | Rewrote the section with a direct file edit; checked git status for stray files (none) | README correct | (S01 commit) |
| 6 | 2026-11-23 | S01 `slice-record.md` steps 5–6 | Same backtick-in-shell mistake as #4 blanked file names in the record (AI, on reading the diff) | Fixed with direct file edits; rule for the rest of the project: no inline shell scripts for text containing backticks | Record correct | (S01 commit) |
| 5 | 2026-11-23 | S01 `tests.md` results | AI's regex fill-in put the results at the top of the file instead of the table (AI, on reading the diff) | Rewrote `tests.md` cleanly | Correct table | (S01 commit) |
