# S08 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Slice plan at Gate 1 | AI: AC-FR07-1/2 can only be shown through search (planned S09) — management alone is not testable end to end | **Merged S09 into S08** (plan v14) | One demoable vertical slice | (S08 commit) |
| 2 | 2026-11-23 | First test run: 13 validation tests failed | Test helper looked up the code email in the given case, but the app lowercases emails ("farah-rentShare-…") — a test-data bug, not a product bug | Helper now normalises the email like the app does | 31/32 | (S08 commit) |
| 3 | 2026-11-23 | One test still failed | The value "next week" put a space into the generated test email, which registration correctly refuses | Test builds a safe email local part | 32/32 | (S08 commit) |
| 4 | 2026-11-23 | Code edits | Following the S20 rule, every code change in this slice used the file editor (no inline shell) | — | No quoting slips in this slice | — |
