# S07 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Auth: removeAccount / sendRemovalEmail / endings; Profiles, Connections, Notifications deletion steps; Administration: dismiss, getOpenReport, closeReportsAbout, endings routes; coordinator: admin removal (shared `removeStudentData` for S13); admin panel UI | First full run: **180/180 pass** | — | — | (S07 commit) |
| 2 | 2026-11-23 | Inline shell edits inserting code with quotes | AI re-read the inserted functions and loaded every module (`require`) before testing, because shell quoting had broken edits in S04/S05 | Verified correct — no fix needed | Modules load | — |
| 3 | 2026-11-23 | `ErrorMessage` (shared) | AI review: S05's fix relied on React dropping empty strings in `Children.toArray`, which it does not guarantee | Empty strings filtered explicitly | Build OK | (S07 commit) |
| 4 | 2026-11-23 | Gate 3 grep for Auth-owned data outside Auth | 2 hits; AI inspected: a config name (`devAllowedEndings`) and Administration calling Auth's **interface** — both allowed | No change | Gate 3 pass | — |
