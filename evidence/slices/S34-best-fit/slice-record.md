# Slice S34 — "Best fit" room sort (wave 2, feature #11)

| Field | Value |
|---|---|
| Slice ID | S34 |
| Requirement(s) | FR-06, BR-20, BR-21.3, BR-22, PRD **D-35**; HD-44 Q5 (optional, 70/20/10, in the engine, default unchanged) |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (new scoring rule) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S34-best-fit` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: FR-06/BR-22 fix the default order; AGENTS §7 (scoring only in the engine, exact arithmetic, half-up, weights in config, never stored). Criteria: S34-1 default order unchanged; S34-2 `sort=bestFit` reorders scored listings by Best fit, ties keep BR-22 order, unscored last; S34-3 formula exact + half-up, parts shown; S34-4 budget = search budget or the seeker's own roommate budget; move-in days from the server clock (D-06); S34-5 bad sort → 400.

## Build
- Engine: `matching/engine/bestFit.js` (pure: `budgetFit`, `moveInFit`, `bestFit`), config `matching.bestFit` (weights 70/20/10, 14/90 days).
- Matching `rankListers(seekerId, listers, fit)` computes Best fit for scored listings and sorts only when asked (stable on BR-22 order).
- Rooms: `sort` query (match | bestFit), listing facts (rent, days to move-in from `todayIn` + clock) passed to Matching; response has `sort` and `bestFit` per listing.
- client: "Order" control (Best match / Best fit) and a Best-fit line with the three parts on each card. PRD v1.9 **D-35**.

## Checks (fast mode)
- Engine: 90 % / within budget / 7 days → **93** (63+20+10); 90 % / rent 18k vs budget 15k / 52 days → **84** (63+16+5); exact 67.5 % / no budget / 100 days → **67** (47.25 → 47 + 20 + 0).
- API (Mehak): default order 90, 85, 68, 67, n/a (PRD A.3) unchanged; Best fit 93, 90, 77, 77, n/a; bad sort → 400. Screenshot `test-output/best-fit-order.jpg`.
- **Regression from S31 found and fixed here** (pre-S31 listings without `listingFor` were hidden from all searches) — see the S31 record.
- Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Formula in the engine with exact rationals; weights/limits in config; Rooms only supplies facts it owns; nothing stored; default order untouched.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W34-1 ×4 (engine values incl. 89.5 → 90 half-up path via API), W34-2 (budget/move-in boundaries), W34-3 (default order unchanged, Best fit order, bad sort 400) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
