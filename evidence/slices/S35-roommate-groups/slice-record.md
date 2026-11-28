# Slice S35 — Group roommate matching (wave 2, feature #12)

| Field | Value |
|---|---|
| Slice ID | S35 |
| Requirement(s) | FR-03, FR-04, BR-05, BR-14, BR-20, BR-21, PRD **D-36**; HD-44 Q6 (group score = lowest pair) |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (algorithm + privacy) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S35-roommate-groups` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Criteria: S35-1 candidates = searcher's top N roommate matches (config 10) under the same rules as roommate search; S35-2 pair scores by the same engine; group score = lowest of the three pairs (exact compare, display rounded); ordered by it, then total; S35-3 two candidates paired only if they can see each other (policy, blocks either way); S35-4 searcher incomplete → 409 with missing fields; bad same-gender flag → 400; S35-5 suggestion only, requests still one by one; 360 px.

## Build
- Matching: `findGroups(user, query)` (one candidate query, policy bulk filter for the searcher and per candidate, `scorePair` for the 45 pairs), route `GET /api/matches/groups`; config `matching.groups` (candidates 10, shown 5).
- client: `pages/matches/RoommateGroups.jsx` on the roommate tab (teaser → panel; weakest pair highlighted). PRD v1.9 **D-36**.

## Checks (fast mode)
- API (Mehak, demo A.3 data): **5 groups in 368 ms**; top: Farah + Hamza = **75 %** (pairs 90 / 85 / 75 — the Farah–Hamza pair is the weakest); same-gender → 3 groups; Zara (no roommate fields) → 409; `sameGender=maybe` → 400.
- Browser: groups panel (`test-output/groups-of-three.jpg`); 360 px: roommate matches with panel open, /home, /rooms, /rides — no horizontal scroll.
- Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Scores only from the engine; no storage; Matching uses only Profiles + policy (allowed); blocks respected for every pair.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W35-1 (group = lowest pair, ordered, blocked pair never grouped, incomplete 409, bad flag 400), W35-2 (same-gender limit) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
