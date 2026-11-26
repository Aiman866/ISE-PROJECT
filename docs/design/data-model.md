# Data Model (Stage 3 artefact, grows per slice)

Each collection is owned by exactly one module (ADR-002). Field names are proposals (AGENTS §13).

## S01 — Authentication module

### `users`
| Field | Type | Notes |
|---|---|---|
| email | string, lowercase, **unique** | university email (or admin email) |
| passwordHash | string | bcrypt |
| role | `student` \| `admin` | admin seeded from `.env` (D-07) |
| university | `COMSATS` \| `FAST` \| `NUST` \| null | from the matched ending; null for admin |
| status | `unverified` \| `verified` \| `removed` | only `verified` students and the admin can sign in |
| verification.codeHash | string | bcrypt of the 6-digit code (never stored plain) |
| verification.expiresAt | date | sent time + 10 min (D-15) |
| verification.attempts | number | wrong attempts on the current code; 5 → new code required |
| verification.sentAt | date | for the 60 s resend wait |
| createdAt | date | used later for BR-22 tie-break (registration date) |

Re-registering an email that has only an **unverified** account replaces its password and sends a new code (subject to the 60 s wait), so a typo or lost code never locks a student out. A **verified** or admin account cannot be registered again (D-07).

### `allowedEndings`
| Field | Type | Notes |
|---|---|---|
| ending | string, lowercase, **unique** | e.g. `nu.edu.pk` |
| university | string | COMSATS / FAST / NUST |

Seeded from `option-lists.md` on first start; dev seed also adds `gmail.com` (HD-23). Admin edits it in S07.

### `removedEmails`
| Field | Type | Notes |
|---|---|---|
| email | string, lowercase, **unique** | written by admin removal (S07); read at registration (BR-15) |
| removedAt | date | |

## S02 — Profiles module

### `profiles`
| Field | Type | Notes |
|---|---|---|
| userId | ObjectId, **unique** | the student's account id (from the session; no import of Authentication) |
| university | string | copied from the session at creation; **never changes** (BR-02) |
| name | string, 2–60 | required |
| gender | `Female` \| `Male` | required (D-01) |
| degree | one of the degree list | required |
| semester | integer 1–8 | required |
| contactNumber | `03` + 9 digits | required; **never** returned in ordinary profile reads of other students (NFR-03) |
| interests | array of interest values | optional; friend matching |
| availability | array of slot values (`Mon-M` … `Sun-E`) | optional; friend + study partner matching |
| studyHabit | one of the study-habit list \| null | optional; study partner matching |
| roommate.budget | integer PKR 1,000–200,000 \| null | optional; roommate matching |
| roommate.preferredLocation | one of the areas \| null | optional |
| roommate.cleanliness | integer 1–5 \| null | optional |
| roommate.sleepHabit | `Early` \| `Flexible` \| `Late` \| null | optional |
| roommate.smoking | boolean \| null | optional |
| createdAt / updatedAt | date | |

The university email is not stored here; it stays in `users` (Authentication).

### S02 loop 2 — photo fields on `profiles` (HD-28)
| Field | Type | Notes |
|---|---|---|
| photo.data | Buffer, `select: false` | image bytes (≤ 200 KB); never loaded in ordinary reads |
| photo.contentType | `image/jpeg` \| `image/png` \| `image/webp`, `select: false` | must match the file signature |
| photoVersion | integer | 0 = no photo; increases on every change (used for cache busting in the photo URL) |

## S03 — Matching (owns no data)
- `profiles.registeredAt` (date): copied once from the account at profile creation (BR-22 tie-break step 4), because Matching may not import Authentication. Older profiles fall back to the account id's timestamp.
- Match Scores are **never stored** (ADR-005). Candidates are loaded in one query from Profiles (complete for the category + filters), then scored in memory.

## S05 — Connections module (Level 2) and Notifications module (Level 1)

### `connectionRequests` (Connections)
| Field | Type | Notes |
|---|---|---|
| senderId, recipientId | ObjectId | users |
| pairKey | string | the two user ids sorted and joined — the same for A→B and B→A (D-09) |
| category | `friend` \| `studyPartner` \| `roommate` | |
| status | `pending` \| `accepted` \| `rejected` \| `withdrawn` \| `cancelled` | `cancelled` used by block / listing filled / deletion (S06, S08, S13) |
| listingId | ObjectId \| null | set when sent from a Room Listing (D-08, S09) |
| respondedAt, createdAt | date | |

Index: **partial unique** `{ pairKey, category }` where `status = 'pending'` → at most one pending request per pair per category, even under concurrency (BR-03, EC-05).

### `connections` (Connections)
| Field | Type | Notes |
|---|---|---|
| userIds | [ObjectId, ObjectId] sorted | |
| pairKey, category | string | **unique** `{ pairKey, category }` |
| createdAt | date | |

### `notifications` (Notifications)
| Field | Type | Notes |
|---|---|---|
| recipientId | ObjectId | indexed with createdAt |
| type | string | e.g. `connection.requested`, `connection.accepted`, `connection.rejected` |
| text | string | snapshot shown in the list |
| link | string \| null | where the notification opens (record may no longer exist → page shows "no longer available", EC-23) |
| createdAt | date | |

## S06 — Blocks (Connections) and Reports (Administration)

### `blocks` (Connections)
| Field | Type | Notes |
|---|---|---|
| blockerId, blockedId | ObjectId | **unique** `{ blockerId, blockedId }` |
| createdAt | date | |
The block provider hides the two students from **each other** (both directions) at read time.

### `reports` (Administration, Level 4)
| Field | Type | Notes |
|---|---|---|
| reporterId | ObjectId | stored for the admin; **never** returned to students (BR-13) |
| reportedUserId | ObjectId | |
| reason | string 10–500 | D-03 |
| status | `open` \| `dismissed` \| `actioned` \| `closed` | S07 adds dismiss/remove; `closed` when the reported account is deleted (BR-17, S13) |
| createdAt, reviewedAt | date | |
Partial unique index `{ reporterId, reportedUserId }` where `status = 'open'` (one open report per pair).

> **S08–S22 sections added 25 Nov 2026** (S17 consistency pass), from the implemented Mongoose models.

## S08 — Rooms module (Level 3)

### `roomListings`
| Field | Type | Notes |
|---|---|---|
| ownerId | ObjectId | |
| location | string | from the area list |
| rentShare | int PKR | 1,000–200,000 |
| moveInDate | string YYYY-MM-DD | Pakistan time (D-06) |
| placesAvailable | int | 1–10; the lister edits it (accepting a request does not change it) |
| status | `active` \| `filled` | filledAt |
**Partial unique index** `{ ownerId }` where `status = 'active'` → one active listing per student (BR-06). Search index `{ status, location, rentShare }`.
Roommate Connection Requests store `listingId` (Connections, D-08) so filling/deleting can cancel them.

## S10–S16 — Rides module (Level 3)

### `rideOffers`
| Field | Type | Notes |
|---|---|---|
| ownerId | ObjectId | |
| from, to | string | area list |
| departureAt | date (UTC) | entered in PKT (D-06); past refused (HD-12) |
| seatsOffered | int | |
| acceptedSeats | int | changed only with an atomic conditional update in the same transaction as the seat (ADR-002, BR-08) |
| status | `active` \| `cancelled` | cancelledAt |
**Partial unique index** "no_overlapping_offers" on owner + departure where `status = 'active'` (BR-07, HD-03). Search index `{ status, to, departureAt }`.

### `seatRequests` (HD-26: completion, rating, challenge and dispute are fields here)
| Field | Type | Notes |
|---|---|---|
| rideId, ownerId, riderId | ObjectId | |
| status | `pending` \| `accepted` \| `rejected` \| `cancelled` | |
| open | boolean | true while pending/accepted; **partial unique index** `one_open_seat_per_rider` |
| ownerMark / riderMark | `rode` \| `noShow` / `rode` \| `didNotRide` \| `ownerNoShow` | 48 h window (BR-23) |
| outcome | `completed` \| `noShow` \| `disputed` \| `notCompleted` | set by the pure `seat.state.js` table; idempotent conditional update |
| completedAt | date | start of the 7-day rating window (BR-26) |
| departureNotified, reminderSent | boolean | time-triggered notices sent once (settle + 60 s sweep) |
| rating { stars, givenAt, correctedAt }, ratingRemoved | | one rating per seat; one correction within 24 h |
| dispute { status, decision, decidedAt } | | admin decision through Rides |
| challenge { status, ground, createdAt, decidedAt } | | grounds: notOnRide, outsideRules |

## S12 — Shared Expenses module (Level 3)

### `sharedExpenses`
| Field | Type | Notes |
|---|---|---|
| payerId, payerDeleted | ObjectId \| null, boolean | BR-16: a deleted payer's expense is frozen |
| title, total, date | string, int PKR, YYYY-MM-DD | PKR 1–1,000,000 (D-03) |
| splitType | `equal` \| `custom` | equal = floor, payer takes the remainder (D-04) |
| shares[] | { userId \| null, deleted, isPayer, amount, paid, paidAt } | references, not profile copies; `userId = null` + `deleted` = "Deleted student" (BR-12) |
| status | `open` \| `settled` | settledAt |
Index `{ shares.userId, createdAt }`. Edit/delete use a conditional update "only while no other share is paid" (BR-10).

## S19 — no new collection
Unblock deletes the `blocks` record; removing a Connection deletes the `connections` record for that category.

## S21 / S22 — no new collection
Paging is applied after ranking (page size in central configuration). The admin overview reads **counts only** through each owning module's `*.stats.js` (HD-40).
