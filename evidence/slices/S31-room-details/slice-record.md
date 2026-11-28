# Slice S31 — Room listing details + filters (wave 2, feature #8)

| Field | Value |
|---|---|
| Slice ID | S31 |
| Requirement(s) | FR-06, FR-07, BR-14, D-01, PRD **D-32**; HD-44 Q3 |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | AFK — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S31-room-details` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: FR-06/07, BR-14, Q3 answer (hide from the other gender, with a label), AGENTS §11 (lists in central configuration). Criteria: S31-1 amenities + who can apply on create/edit, validated against config lists, duplicates dropped; S31-2 search filter "must have" (all chosen); S31-3 girls/boys-only hidden from the other gender and requests refused; no profile → only "Anyone"; S31-4 labels on cards; S31-5 360 px.

## Build
- `config/optionLists.js`: `ROOM_AMENITIES`, `LISTING_FOR` (Anyone + GENDERS); sent with profile options.
- Rooms: model fields `amenities`, `listingFor`; validation; search filter (``) and gender visibility in the query; request guard.
- client: form chips + "Who can apply" segmented control; "Must have" chips in search; card tags ("Girls only" badge + amenities). PRD v1.9 **D-32**.

## Checks (fast mode)
- API (Sara F creates a "Girls only" listing with Wi-Fi, AC, Wi-Fi): stored [Wi-Fi, AC]; Mehak (F) sees it, Hassan (M) does not; Hassan's request → 404; Wi-Fi filter shows it, Parking hides it; unknown amenity (create and filter) → 400; unknown "who can apply" → 400; test listing deleted afterwards.
- 360 px: Find and My listing tabs no horizontal scroll; 1366 px OK.
- Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Inside Rooms (owner of roomListings); gender read through the Profiles interface (allowed); option lists in config; no library.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Later finding (during S34, 25 Nov) — regression fixed
The S31 search query required `listingFor` to be 'Anyone' or the seeker's gender, but **listings created before S31 have no `listingFor` field**, so they disappeared from every search (found when Mehak's room search returned 0 listings during the S34 smoke run; the S31 smoke run had only checked the newly created listing). Fix (in the S34 branch): a missing field counts as 'Anyone' (`$or` with `$exists: false`). Re-check: Mehak sees all 5 demo listings again in the PRD A.3 order. To be covered by an automated test in the test phase.

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W31-1 (validation, de-duplication), W31-2 (girls-only hidden from boys, request 404, must-have filter), **W31-3 regression** (listing without `listingFor` still visible) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
