# S03 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Team asked (with the go-ahead) for a dark theme like a reference screenshot | Human design request (HD-30) | Rewrote the design tokens as a dark theme (dark navy-teal surfaces, light text, teal accents, outline pills); every screen updates from the tokens | Build OK | (S03 commit) |
| 2 | 2026-11-23 | Engine tie-break unit test T06 | First run: 9/10 engine tests pass; T06 failed. AI analysis: the **test's** expected order was wrong (an id starting with "u" sorts after "a"/"b"), not the engine | Rewrote T06 with explicit ids and a plain expected list | 10/10 | (S03 commit) |
| 3 | 2026-11-23 | API tests T10, T14 | 7 failures; cause: test data used the name "S", which the profile rules correctly reject (min 2 chars), so setup failed before the real assertion | Fixed the test data | 117/117 | (S03 commit) |
| 4 | 2026-11-23 | Match card "View profile" as a `<button>` inside a `<Link>` | AI review: nested interactive elements are invalid HTML / bad for accessibility | Link styled as a button (`a.button`) | Build OK | (S03 commit) |
| 5 | 2026-11-23 | Leftover clutter in one API test (unused agent, inline require) | AI review | Tidied | Tests pass | (S03 commit) |
