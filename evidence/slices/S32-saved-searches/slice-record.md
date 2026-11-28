# Slice S32 — Saved searches + alerts (wave 2, feature #14)

| Field | Value |
|---|---|
| Slice ID | S32 |
| Requirement(s) | FR-06, FR-09, FR-14, BR-12, BR-14, D-16, PRD **D-33**; HD-44 Q7 (new collections owned by Rooms and Rides) |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (new collections, transactions, cascade) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S32-saved-searches` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: ADR-004 (notifications in the same transaction, pull model, no push), AGENTS §4 (one owner per collection → Q7), BR-12 (deleted with the account), BR-14, D-32, policy for blocks. Criteria: S32-1 save/list/delete per student, max 5 (config), duplicates 409, empty 400, other student's search 404; S32-2 creating a listing/ride alerts matching searches once per student, inside the create transaction; S32-3 visibility rules (blocks, gender-restricted listings, same-gender) apply; S32-4 deleted with the account (delete + admin removal cascade); S32-5 UI chips + "Save this search".

## Build
- Rooms: `room.savedSearch.js` (model `roomSavedSearches`, list/save/remove, `alertMatches`, `deleteForOwner`); listing create now runs in a transaction with the alerts; `deleteAllForOwner` removes saved searches; routes `/api/rooms/saved-searches` (before `/:id`).
- Rides: `ride.savedSearch.js` (same pattern, destination + optional PKT date); offer create in a transaction with the alerts; `removeUpcomingForUser` removes saved searches; routes `/api/rides/saved-searches`.
- config: `rooms.maxSavedSearches`, `rides.maxSavedSearches` = 5.
- AGENTS §4.1 + architecture ownership updated (context-change log). Client: `components/SavedSearches.jsx` on Find a room / Find a ride. PRD v1.9 **D-33**.

## Checks (fast mode)
- Run 1 found a **defect**: saving from the browser sent `sameGender: false` (JSON boolean) but the reused query parser expects "true"/"false" strings → 400 for every room save. Fixed by normalising booleans in both save functions; leftovers of run 1 cleaned up.
- Run 2: Mehak (F) and Hassan (M) save the same room search → 201/201; duplicate 409; empty 400; Sara creates a **girls-only** H-12 listing with Wi-Fi → Mehak +1 alert, Hassan 0 (D-32 respected); Hassan cannot delete Mehak's search (404); ride search to H-11 → Sara offers H-12 → H-11 → Hassan gets "A new ride H-12 → H-11 on 2026-11-28 matches your saved search."; ride search without destination 400. All test data removed.
- Cascade on account deletion: wired into the existing cascade functions; **to be proven in the test phase** (HD-45).

## Gate 3 (PASS)
Each collection has one owner (Q7); notifications only through the Notifications interface inside the causing transaction; no new dependency arrow; no push/email; limits in config.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W32-1 (save/list/delete, 409 duplicate, 400 empty, max 5, other student 404), W32-2 (one alert per student, gender rule, blocks, low budget, no alert on edit), W32-3 (ride alert by destination + day), **W32-4 cascade** (deleted with the account) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
