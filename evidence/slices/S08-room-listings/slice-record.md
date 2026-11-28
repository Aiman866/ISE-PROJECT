# Slice S08 — Room Listings: list, manage, search and request (S09 merged in)

| Field | Value |
|---|---|
| Slice ID | S08 (absorbs S09 — plan v14) |
| Requirement(s) | FR-06, FR-07, BR-06, BR-14, BR-20–22 (roommate), BR-21.3, EC-09, EC-10, PRD D-03 (limits), D-06 (dates in PKT), D-08 (request records its listing) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v14 |
| plan.md version at end | v15 |
| Git branch | `slice/S08-room-listings` (from `slice/S20-search-notices`, awaiting review) |
| Status | **Accepted & integrated** (23 Nov 2026) |

---

## Step 1 — Select slice
First P2 slice (G4: find a room or roommate). **S09 merged in (plan v14):** AC-FR07-1 ("appears in other students' search") and AC-FR07-2 ("disappears from search", "no new request can be sent to it") cannot be shown without search and listing requests, so management alone would not be a testable vertical slice.

## Step 2 — Load context
- **PRD:** FR-06, FR-07, §11.6–11.7 (flows, EC-09, EC-10), BR-06, BR-14, BR-21.3 (listings without a score stay visible, "Match Score not available", last), BR-22 (roommate order), AC-FR06-1…4, AC-FR07-1…3, glossary 6.5, D-03, D-06, D-08.
- **architecture.md:** §6.6 Rooms (Level 3: depends on Matching, Connections, Profiles, Policy, Notifications; owns RoomListings; must not write Connection Requests directly), §6.5 Matching ("scoring for Room Listings"), §7.4 transaction table ("Mark a Room Listing filled").
- **ADRs:** ADR-002 (one active listing = partial unique index), ADR-004, ADR-005 Part A (same engine for FR-06).
- **Prior code:** Matching engine (S03/S04), Connections `sendRequest` (has `listingId`), policy, Notifications.

### Design decisions (AI; human review at step 7 per HD-34)
1. **New Rooms module (Level 3)** owning `roomListings`: location (area list), rent share (PKR 1,000–200,000), move-in date (today or later, Pakistan time), places available (1–10), status `active` / `filled`. **One active listing per student** enforced by a partial unique index (concurrency-safe).
2. **Search** (FR-06): filter by budget (rent share ≤ budget) and location, optional same-gender limit; never shows your own listing or listings of students hidden by the policy (blocks). **Order and scores come from the Matching engine** (`rankListers`), the same code as roommate matching: listers with a score first in BR-22 order, then listings with "Match Score not available" (seeker or lister incomplete), newest first.
3. **Request from a listing**: Rooms checks the listing is still active, then asks **Connections** to create a roommate request that records the listing (D-08). Rooms never writes requests itself.
4. **Mark filled / delete**: one transaction — listing filled (or deleted) + Connections cancels pending requests that came from this listing + Rooms notifies each requester ("This room listing is no longer available"). Deleting is treated like filling for its pending requests (EC-09).
5. Accepting a roommate request does not change places available; the lister edits them (glossary 6.5, D-B02).
6. A profile is required to create a listing (the search shows the lister's details).

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR07-1 | Create a listing → it appears in other students' Room Listing search. |
| AC-FR07-2 | Listing with a pending roommate request; lister marks it filled → gone from search, request cancelled with a notification to its sender, no new request possible. |
| AC-FR07-3 | Second active listing → refused: only one active listing allowed. |
| AC-FR06-1 | PKR 12,000 + 18,000 in area A, 12,000 in B; filter budget 15,000 + area A → only the 12,000 in A, with roommate details and score. |
| AC-FR06-2 | Same-gender limit → only listings from same-gender students. |
| AC-FR06-3 | Roommate request from a listing → lister has a pending roommate request from that seeker. |
| AC-FR06-4 | 85% listing first with its score; lister without roommate fields after it, "Match Score not available", still requestable. |
| S08-8 (D-03, D-06) | Limits: rent 999/1,000/200,000/200,001; places 0/1/10/11; move-in yesterday/today; area not in list. |
| S08-9 | Only the owner edits / fills / deletes; filled listings cannot be edited; deleted/filled listing → "no longer available" (EC-09). |

### ✅ Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
**AFK.** CRUD plus reuse of the already verified engine; the risky rules (one active listing, cancel on filled) are enforced at the data layer and in one transaction. Human reviews at step 7.

## Step 5 — AI implementation
Prompts `prompts.md` P1; iterations `iterations.md`.
- **server:** new `modules/rooms/` (model with one-active-listing index, validation with PKT dates, service, routes); Matching `rankListers` (same engine as roommate matching); Profiles `getProfilesForMatching` (bulk, one query); Connections `cancelPendingForListing` (takes the session); `config.rooms`; composition root wiring (L3); demo listings in `seed:demo`.
- **client:** `pages/rooms/` (RoomsPage tabs, FindRoomPanel with budget/area/same-gender, ListingCard with score or "Match Score not available", MyListingPanel with create/edit/filled/delete and inline confirmations); "Rooms" in the top bar.

## Step 6 — Checks
`rooms.test.js` **32/32**; full suite in the per-test report. Dev smoke test reproduces A.3 order with Rida last ("n/a"). Manual T15 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR07-1/2/3, AC-FR06-1/2/3/4  - [x] BVA/EP on rent, places, dates, area, filters  - [x] concurrency on one active listing  - [x] owner-only, EC-09
Result: **PASS** (T15 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Rooms (L3) uses only Matching, Connections, Profiles, policy, Notifications — all injected; never writes Connection Requests itself
- [x] Scores only from the shared engine (no scoring code in Rooms or the client)
- [x] Filled/delete + request cancellation + notifications in one transaction (ADR-004 table row)
- [x] One active listing enforced by a partial unique index (ADR-002)
- [x] Dates compared in Pakistan time from the injectable clock (D-06); no new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
Full suite (S01–S20 + S08) — see per-test report.
Result: **PASS** — full suite 228/228 (`../../test-runs/2026-11-23-full-suite-S08.md`).

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | "accept both" (S20 + S08). |

## Step 8 — Integration
Merged into `main` (git log "Merge slice S08").

## Step 9 — Context updates
- `plan.md` → **v15**.
