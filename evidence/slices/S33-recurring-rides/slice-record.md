# Slice S33 — Return trip + recurring commute (wave 2, feature #9)

| Field | Value |
|---|---|
| Slice ID | S33 |
| Requirement(s) | FR-08, BR-07, HD-12, PRD **D-34**; HD-44 Q4 (skip clashing days, max 4 weeks) |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (transactions) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S33-recurring-rides` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Criteria: S33-1 return trip prefills a new offer with from/to swapped; S33-2 repeat on chosen weekdays for 1–4 weeks creates one offer per day in one transaction (with S32 alerts); S33-3 clashing days (BR-07) and past days (HD-12) skipped and reported; nothing left → 409; S33-4 invalid weekdays/weeks → 400; S33-5 the partial unique index still guards races (duplicate → 409).

## Build
- Rides: `createSeries(user, body)` + `POST /api/rides/series`; `config.rides.seriesMaxWeeks` = 4; each day validated with the existing `validateOfferInput`; clashes found in one query.
- client: offer form "Repeat weekly (daily commute)" (weekday chips + 1–4 weeks), result notice lists skipped days; "Offer return trip" button on each upcoming ride. Styles section S33. PRD v1.9 **D-34**.

## Checks (fast mode)
- API (Sara): one existing ride on day 2 at 08:00; series every day × 1 week from tomorrow 08:00 → **6 created, 1 skipped** ("you already have a ride at that time"); weeks 5 → 400; no days → 400; unknown day → 400; same series again → 409 "Nothing to create". All 7 test rides cancelled afterwards (cleared by the demo seed).
- Self-corrections: skipped days came back in two formats (local text vs timestamp) → both timestamps; an unused variable removed; a shell one-liner on `config/index.js` was wrong (would have replaced a line with "x") but did not match because of CRLF line endings — caught on review and redone with the editor.
- Browser: repeat panel (`test-output/repeat-weekly-form.jpg`). Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Only Rides changes ride data; BR-07 index unchanged and still the guard; alerts via Notifications in the same transaction; limit in config.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W33-1 (weekdays → separate offers, clash skipped and listed), W33-2 (past day skipped, nothing left 409, bad weeks/days 400), W33-3 (4 weeks of weekdays = 20 offers, own seats) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
