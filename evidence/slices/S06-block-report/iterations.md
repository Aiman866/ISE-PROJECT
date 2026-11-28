# S06 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Blocks + block provider (Connections), Administration module (reports + admin list), Lifecycle coordinator (block in one transaction), Auth read for admin views, Safety card | First full run: **165/165 pass** (incl. rollback T05 and anonymity T07) | — | — | (S06 commit) |
| 2 | 2026-11-23 | Design (HITL) before coding | AI flagged scope gaps the PRD leaves open: unblock and block notifications | Human chose: no unblock, no block notification (both recorded in plan v11 as decisions) | Smaller, safer scope | (S06 commit) |
| 3 | 2026-11-23 | Smoke-test script | Second half (admin list, Gate 3 greps) ran from the wrong working directory and failed to find files | Re-ran those checks from the right directories | All checks pass | — |
