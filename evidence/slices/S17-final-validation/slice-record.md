# Slice S17 — Final validation & demo readiness

| Field | Value |
|---|---|
| Slice ID | S17 |
| Requirement(s) | NFR-01 … NFR-04, Gate 5, all ACs (regression), PRD D-13 |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v16 |
| Git branch | `slice/S17-final-validation` |
| Status | **Checks done — awaiting human Gate 5 sign-off** (NFR-01 user timing still to do by the team) |

## Step 1 — Select slice
Last slice in the plan: every other slice was accepted in the batch review (HD-41).

## Step 2 — Load context
`finalprojectrequirement.md` §2.4, §6, §7.3 (Gate 5), §10; PRD §8 (NFR-01…04), D-13; plan v16 S17 row; README run steps; existing scripts `seedDemo.js`, `smoke.js`, `testReport.js`.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| S17-1 | Full regression suite passes (all FR acceptance criteria, Appendix A/B). |
| S17-2 | NFR-02: matches ≤ 3 s, profile/lists ≤ 2 s, 9 of 10 runs. |
| S17-3 | NFR-04: every page usable at 360 px and 1366 px (no horizontal scroll). |
| S17-4 | Demo seed works and leaves clean data; end-to-end scenarios pass on the running app. |
| S17-5 | NFR-01: 3 first-time users finish registration + profile within 10 min (team, D-13). |

### Gate 1 — PASS (25 Nov 2026)

## Step 4 — Mode
HITL: the AI runs the automated and scripted checks; NFR-01 and the Gate 5 decision need humans.

## Step 5 — AI implementation
- New `server/scripts/nfrTimings.js` (NFR-02 timing script, 10 runs per operation).
- Iteration 1: the script failed on roommate search for Zara with 409 — **correct behaviour** (BR-21: she has no roommate fields); switched the roommate/rooms checks to Mehak.
- 360 px check found overflow on Rooms and Rides → CSS/markup fix (see `../../final-validation/gate5-final-check.md` §3).
- Consistency check found architecture.md missing the HD-40 dependency arrows already in AGENTS.md → fixed (context-change log).

### Loop 2 — gap closing (25 Nov, "make 81 to 100 … by actually doing all things and cover gaps")
- Real AI transcripts exported with `server/scripts/exportSessions.js` (secrets redacted — the transcript contained the Atlas URL, admin email and admin password) → `evidence/ai-sessions/`; `prompts.md` written for S10–S22 + S17 from them.
- Traceability (`server/scripts/traceability.js`): 33/50 ACs named by a test → found 17 FR-08…FR-12 criteria only partly covered and AC-FR11-7 untested → `server/tests/acceptance.rides-expenses.test.js` → **17/17** (first run 16/17: test mistake, wrong owner accepted a seat → 404, fixed) → **50/50**.
- NFR-02 extended to "requests are confirmed" (seat request/accept/cancel) and another student's profile: all 10/10.
- Design docs S07–S22, stale PRD references, README map, demo guide (`docs/demo-guide.md`).

## Step 6 — Checks
See `../../final-validation/gate5-final-check.md`: full suite, NFR-02 table, 360/1366 px table with before/after screenshots, smoke scenarios, demo seed.

### Gate 2 — Functional verification: PASS (automated + scripted parts)
### Gate 3 — Architecture: PASS — the fix is CSS/markup only; no rules moved to the client; one new dev script, no new library.
### Gate 4 — Regression: PASS — full suite 324/324 (`../../test-runs/2026-11-25-full-suite-S17.md`); the later 360 px fix is client CSS/markup only (client build OK).

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| | | | |

## Step 8 — Integration
Merge to `main` approved by the team ("ok", 25 Nov 2026); merged and pushed. Gate 5 sign-off still pending (NFR-01 user timing, admin pages on a phone).

## Step 9 — Context updates
plan.md v16 (S17 In progress); final report `docs/final-report.md`.
