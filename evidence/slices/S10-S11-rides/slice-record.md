# Slices S10 + S11 — Ride Offers & Seat Requests

| Field | Value |
|---|---|
| Slice IDs | S10 (offers: create, edit, cancel, search) + S11 (seat requests) — built together (plan v15) |
| Requirement(s) | FR-08, FR-09, FR-10, BR-07 (same date+time overlap, no past departures — HD-03, HD-12), BR-08 (last seat), BR-09, BR-11 (block cancels upcoming seats), BR-14, BR-18, BR-24 (owner sees no-show count), EC-11 … EC-16, NFR-03, PRD D-06 (Pakistan time), D-10 (mutual contact on an accepted seat) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 |
| Git branch | `slice/S10-S11-rides` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1 — Select slice
Next P2 slices (G5). Built together because seat requests are the only way to show most ride criteria (AC-FR08-2, AC-FR10-x), as with S08/S09.

## Step 2 — Load context
PRD FR-08…FR-10, §11.8–11.10, BR-07/08/09/11/14/18/24, AC-FR08-1/2, AC-FR09-1/2, AC-FR10-1/2/3, D-06, D-10, HD-03, HD-12; architecture §6.7 Rides (Level 3: Profiles, policy, Notifications; only Rides changes seats), §7.4 rows "Accept a Seat Request", "Cancel a seat / ride", "Block"; ADR-002 (atomic seat allocation, overlap guard = partial unique index), ADR-004.

### Design decisions (AI)
1. **Rides module (L3)** owns `rideOffers` and `seatRequests`. Departure is entered in Pakistan time (UTC+5, no daylight saving) and stored in UTC.
2. **BR-07 overlap** = same owner, same departure date+time, active offers → partial unique index (concurrency-safe). Past departures refused (HD-12).
3. **Atomic seat allocation (BR-08, EC-15):** accepting increments the ride's accepted count only if a seat is free (conditional update); request accepted; if that was the last seat, every other pending request is cancelled with a notice — one transaction.
4. **BR-18:** seats offered can never go below accepted seats. Editing notifies everyone with a request (EC-11/14).
5. **Cancel ride (BR-09)** only before departure: all requests cancelled, everyone notified, contact access ends.
6. **Contact (NFR-03, D-10):** Rides registers a contact-access provider: rider ↔ owner while the seat is accepted and the ride not cancelled.
7. **Block (BR-11):** the Lifecycle coordinator now also asks Rides to cancel open seat requests between the two students on rides that have not departed.
8. **No-show count (BR-24)** is shown to the owner on each request (0 until S14 records outcomes).

## Step 3 — Acceptance criteria
AC-FR08-1, AC-FR08-2, AC-FR09-1, AC-FR09-2, AC-FR10-1, AC-FR10-2, AC-FR10-3, plus BR-07 overlap / past departure, BR-18, EC-13 (full or departed ride not requestable), owner-only actions.

### Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
AFK (HD-34/HD-37/HD-38): build + smoke check; tests in the test phase.

## Step 5 — AI implementation
- **server:** `modules/rides/` (models with overlap + one-open-seat indexes, validation in Pakistan time, service, routes); contact-access provider registered with the policy; Lifecycle coordinator block now cancels upcoming seats (BR-11); `config.rides`; `scripts/smoke.js` (quick dev checks).
- **client:** `pages/rides/` (RidesPage tabs Find a ride / My rides / My seats, RideCard, FindRidePanel, MyRidesPanel with offer/edit/cancel and accept/reject showing "No-shows: n", RideDetailPage); "Rides" in the top bar; `utils/time.js`.

## Step 6 — Checks (HD-37: build + smoke only)
Client build OK. `node scripts/smoke.js rides` on the dev server (demo Omar offers, Mehak requests):
create 201 · same date+time 409 (BR-07) · past departure 400 (HD-12) · found by destination search · seat request 201 · contact before accept **hidden** · accept 200 · contact after accept **visible** · full ride hidden from search (BR-08) · owner cancels 200 · contact after cancel **hidden** (BR-09, NFR-03).
Automated tests (test phase, 23 Nov 2026): `server/tests/rides.test.js` — **22/22 pass** on first run. Details: `tests.md`.
## Step 7 — Human review (batch, HD-38)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "ab030d5 Merge slices S10+S11"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S10 + S11 rows set to Accepted; built together (recorded in v16 change history).
