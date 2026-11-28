# Slice S24 — "Why this match" breakdown (wave 2, feature #2)

| Field | Value |
|---|---|
| Slice ID | S24 |
| Requirement(s) | FR-03, FR-06, BR-20, BR-22, PRD **D-26** |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (touches the engine's response) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S24-why-this-match` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 — scope, context, criteria (PASS, 25 Nov)
Context: PRD BR-20/21/22, FR-03, FR-06; AGENTS §7 (one engine, exact arithmetic, half-up, no scoring in the client, never stored); wave-2 review row #2. Privacy: the per-field values are already on the public profile.

| # | Criterion |
|---|---|
| S24-1 | Each match card (friend, study partner, roommate) has "Why this match?" with one row per category field: similarity %, points out of the weight. |
| S24-2 | The breakdown is computed by the engine from the exact contributions (rational arithmetic, half-up per field); the client computes nothing. |
| S24-3 | Scores, order (BR-22), filters and paging unchanged. |
| S24-4 | Scored Room Listings show the same breakdown; unscored listings show none. |
| S24-5 | Works at 360 px and 1366 px. |

## Build (step 5)
- `matching/engine/scoring.js`: new pure `explainScore(fields, score)` — `match = roundHalfUp(value × 100 / weight)`, `points = roundHalfUp(value)` from exact rationals.
- `matching/matching.service.js`: `breakdown` on each result and in `rankListers`; labels from Profiles (`fieldLabels`, new read-only member of the Profiles interface — Matching → Profiles is already allowed).
- `rooms/room.service.js`: passes the breakdown through to the listing view.
- client: `components/ScoreBreakdown.jsx` (collapsible, animated bars, reduced-motion respected), used in `MatchCard` and `ListingCard`; styles section S24.
- PRD v1.9 **D-26**.

## Checks (step 6, fast mode)
- Engine sanity: interests 2/4 + availability 1/2 → 35 + 15 = **50** = score.
- API on demo data: Daniyal **86** = Interests 56/70 + Availability 30/30 (PRD Appendix A.1); Hira 70 = 70 + 0; Mehak's top listing 90 = 25 + 20 + 15 + 15 + 15.
- Browser: 10 breakdowns on Matches; 360 px and 1366 px no horizontal scroll (Zara has no roommate fields, so Rooms correctly shows no scores/breakdowns for her).
- Self-correction: the first bar animation used `width: 0 !important` in a keyframe, which browsers ignore → changed to `transform: scaleX(0)`.
- Automated tests: see "Test phase" below.

## Gate 3 — Architecture (PASS)
Scoring stays in the engine; no new dependency arrow (Matching → Profiles exists); nothing stored; no library; client only displays.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`server/tests/wave2.test.js` W24-1 (friend breakdown rows, points add up to the score, labels), W24-2 (room listings: breakdown only when scored) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
