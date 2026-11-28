# S19 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | **Human scope change during S07 review** (HD-35) | Human asked for an Instagram-like blocked list, unblock/re-block and unfriend — reversing HD-33 | AI recorded the change before coding: HD-35, PRD v1.6 (D-20, D-21), plan v12 with new slice S19; flagged that two new coordinator uses need approval (AGENTS §5.2) | Scope documented first | (S19 commit) |
| 2 | 2026-11-23 | Server: unblock / listBlockedBy / removeConnection (Connections), getBasicIdentities (Profiles), coordinator unblock + blocked list; 8 tests | First run **188/188** | — | — | (S19 commit) |
| 3 | 2026-11-23 | "Remove" button on connected badges (ConnectPanel) via an inline shell edit | The shell swallowed the JSX template strings again, leaving `title={}` (AI, on reading the file after the edit — the script still printed "ok") | Fixed with a direct file edit; the broken version was never built because the verification step failed first. Reconfirmed rule: **no inline shell edits for code containing backticks** | Build OK | (S19 commit) |
