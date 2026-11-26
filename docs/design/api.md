# API Contract (Stage 3 artefact, grows per slice)

REST over HTTP/JSON, all under `/api`. Session = httpOnly, SameSite=Strict cookie (D-14). Errors: `{ "error": "<message>" }`. Paths are proposals (AGENTS §13).

## S01 — Authentication

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/auth/register` | public | `{ email, password }` | `201 { email, resendAvailableAt }` — code emailed | `400` invalid email / password < 8 · `400` ending not allowed (+ `supportedUniversities`) · `409` account already exists · `403` email was removed |
| `POST /api/auth/verify` | public | `{ email, code }` | `200 { user }` + session cookie | `400` wrong code (+ `attemptsLeft`) · `410` code expired · `429` too many attempts — request a new code |
| `POST /api/auth/resend` | public | `{ email }` | `200 { resendAvailableAt }` | `429` wait (+ seconds left) · `404` no unverified account |
| `POST /api/auth/login` | public | `{ email, password }` | `200 { user }` + session cookie | `401` wrong email or password · `403` email not verified yet |
| `POST /api/auth/logout` | any | — | `204`, cookie cleared | — |
| `GET /api/auth/me` | signed in | — | `200 { user: { id, email, role, university } }` | `401` |

`user` never contains passwordHash or verification fields.

## S02 — Profiles

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/profiles/options` | student | — | `200 { genders, degrees, semesters:{min,max}, interests, availabilitySlots, studyHabits, areas, sleepHabits, limits }` | `401`, `403` |
| `GET /api/profiles/me` | student | — | `200 { profile }` (includes own contact number) | `404` no profile yet · `401` · `403` admin |
| `PUT /api/profiles/me` | student | profile fields (see data model) | `200 { profile }` — creates on first save, updates after | `400` validation (message names the field) · `400` university/email cannot be changed · `401` · `403` |

### S02 loop 2 — photo (HD-28)
| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `PUT /api/profiles/me/photo` | student | `{ photo: "data:image/jpeg;base64,..." }` (≤ 300 KB request) | `200 { profile }` with `photoUrl` | `400` wrong type / not an image / > 200 KB · `404` no profile yet · `413` request too large |
| `GET /api/profiles/me/photo` | student | — | image bytes with its content type | `404` no photo |
| `DELETE /api/profiles/me/photo` | student | — | `200 { profile }` with `photoUrl: null` | `404` no profile |

Own profile responses also include `photoUrl` and `matchReadiness` (`{ friend, studyPartner, roommate }`, computed by the server from BR-21).

## S03 — Matching and public profiles

| Method & path | Auth | Query / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/matches?category=friend\|studyPartner&degree=&semester=` | student | category required; degree, semester optional filters | `200 { category, results: [{ userId, name, university, degree, semester, photoUrl, score, shared: { interests, availability } }] }` sorted by BR-22 | `400` bad category / filter · `409 { missingFields }` searcher incomplete for the category (BR-21.1) · `401` · `403` |
| `GET /api/profiles/:userId` | student | — | `200 { profile }` public view: no contact number, no email | `404` "This profile is no longer available" (EC-04) |
| `GET /api/profiles/:userId/photo` | student | — | image | `404` |

## S04 — Roommate matching
`GET /api/matches?category=roommate[&sameGender=true][&degree=][&semester=]`
- `sameGender`: `true` / `false` (default false); only allowed with `category=roommate` → otherwise `400`.
- Each roommate result also has `roommate: { budget, preferredLocation, cleanliness, sleepHabit, smoking }` (never contact, email or gender).
- Searcher missing roommate fields → `409 { missingFields }` (AC-FR03-6).

## S05 — Connections and notifications

| Method & path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| `POST /api/connections/requests` | student | `{ recipientId, category }` | `201 { request }` | `400` self / bad category · `404` recipient not available · `409` pending request already exists (either direction) or already connected |
| `GET /api/connections/requests` | student | — | `200 { incoming: [...], outgoing: [...] }` pending only, each `{ id, userId (the other student), category, createdAt }` | |
| `POST /api/connections/requests/:id/accept` | recipient | — | `200 { connection }` | `403` not the recipient · `404` · `409` no longer pending |
| `POST /api/connections/requests/:id/reject` | recipient | — | `200` | as above |
| `POST /api/connections/requests/:id/withdraw` | sender | — | `200` | `403` not the sender · `409` no longer pending |
| `GET /api/connections` | student | — | `200 { connections: [{ userId, categories: [...] }] }` | |
| `GET /api/connections/with/:userId` | student | — | `200 { categories: [...], pending: [{ id, category, direction }] }` (for the Connect button) | |
| `GET /api/profiles?ids=a,b,c` | student | ≤ 50 ids | `200 { profiles: [...] }` public views; **contactNumber only where the policy allows** | |
| `GET /api/notifications` | student | — | `200 { notifications: [...] }` newest first | |
| `POST /api/notifications/clear` | student | `{ ids: [...] }` (the ones shown) | `204` | |

## S06 — Block and report

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/students/:userId/block` | student (Lifecycle coordinator) | — | `200 { blocked: true }` | `400` yourself · `404` unknown · `409` already blocked |
| `POST /api/reports` | student | `{ reportedUserId, reason }` | `201 { report: { id, status } }` (no names returned) | `400` reason length / yourself · `404` unknown · `409` you already have an open report about this student |
| `GET /api/admin/reports` | **admin** | — | `200 { reports: [{ id, reason, status, createdAt, reporter: { id, email }, reported: { id, email } }] }` | `401` · `403` students |

> **S07–S22 sections added 25 Nov 2026** (S17 consistency pass): written from the implemented routes. Every route below sits behind the central middleware (`requireStudent` or `requireAdmin`). Search lists return `{ ..., page: { number, size, total, pages } }` (S21, 10 per page; `page` not a whole number ≥ 1 → 400, past the end → last page).

## S07 — Admin: reports, removal, email endings

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/admin/reports/:id/dismiss` | admin | — | `200`; reporter notified | `404` · `409` not open |
| `POST /api/admin/reports/:id/remove-account` | admin (Lifecycle coordinator) | — | `200`; full cascade in one transaction, removed email recorded (BR-15), removal email sent **after commit** (HD-13) | `404` · `409` not open |
| `GET /api/admin/email-endings` | admin | — | `200 { endings: [{ ending, university }] }` | |
| `POST /api/admin/email-endings` | admin | `{ ending, university }` | `201 { ending }` | `400` not a domain / university not COMSATS·FAST·NUST · `409` exists |
| `DELETE /api/admin/email-endings/:ending` | admin | — | `204` (existing accounts keep working) | `404` |

## S08 — Room Listings (search + manage + request)

| Method & path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| `GET /api/rooms` | student | `?budget&location&sameGender&page` | `200 { listings: [{ ..., owner, score \| null }], seekerComplete, page }` scored listings first in BR-22 order, then "Match Score not available" newest first | `400` bad filter |
| `GET /api/rooms/mine` | student | — | `200 { listings }` | |
| `POST /api/rooms` | student with profile | `{ location, rentShare, moveInDate, placesAvailable }` | `201 { listing }` | `400` limits (rent 1,000–200,000, places 1–10, move-in today or later PKT, area in list) · `409` already one active listing (partial unique index) |
| `GET /api/rooms/:id` | student | — | `200 { listing }` | `404` / no longer available |
| `PUT /api/rooms/:id` | owner | as POST | `200 { listing }` | `403` · `409` filled |
| `POST /api/rooms/:id/filled` | owner | — | `200`; pending roommate requests from it cancelled + requesters notified (one transaction) | `403` · `409` |
| `DELETE /api/rooms/:id` | owner | — | `204`; same cancellation as filled (EC-09) | `403` |
| `POST /api/rooms/:id/request` | student | — | `201 { request }` roommate request that records the listing (D-08), created by Connections | `404` not active · `409` pending already |

## S10 + S11 — Ride Offers and Seat Requests

| Method & path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| `GET /api/rides` | student | `?to&date&sameGender&page` | `200 { rides: [{ ..., owner (with rating), mySeatStatus }], page }` upcoming, active, with a free seat, owner visible to you | `400` |
| `GET /api/rides/mine` | student | — | `200 { myNoShows, offers, seats }` (own offers with requests incl. each rider no-show count, own seat requests) | |
| `POST /api/rides` | student with profile | `{ from, to, departureAt (PKT local), seatsOffered }` | `201 { ride }` | `400` past departure (HD-12), areas not in list, from = to · `409` same owner + same departure (BR-07, partial unique index) |
| `GET /api/rides/:id` · `PUT /api/rides/:id` | student · owner | as POST | `200 { ride }` | `403` · `404` · `409` |
| `POST /api/rides/:id/cancel` | owner | — | `200`; all open seats cancelled, riders notified, contact access ends | `409` already cancelled |
| `POST /api/rides/:id/seats` | student | — | `201 { seat }` | `409` own ride / full / already requested |
| `POST /api/rides/seats/:seatId/accept` | owner | — | `200 { seat }`; atomic conditional seat update; last seat cancels other pending requests (BR-08) | `409` ride full |
| `POST /api/rides/seats/:seatId/reject` · `/cancel` | owner · rider | — | `200` | `403` · `409` |

## S12 — Shared Expenses

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/expenses` | student | — | `200 { expenses }` where you are payer or participant | |
| `POST /api/expenses` | student | `{ title, total, date, splitType: equal\|custom, participantIds, amounts? }` | `201 { expense }`; equal split floors, payer takes the remainder (D-04), payer's share paid (D-05) | `400` not connected (EC-19), amounts ≠ total (EC-20), limits |
| `GET /api/expenses/:id` · `PUT` · `DELETE` | participant · payer | as POST | `200` / `204` | `409` locked once any other share is paid (BR-10) |
| `POST /api/expenses/:id/shares/:userId/paid` | payer | — | `200 { expense }` (settled when all shares paid) | `409` not the payer / already paid |

## S13 — Delete account

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `DELETE /api/students/me` | student (Lifecycle coordinator) | `{ password }` | `200`; cascade in one transaction (same code as admin removal), session cleared; expenses keep "Deleted student" | `400` wrong password |

## S14–S16 — Ride completion, ratings, disputes

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/rides/seats/:seatId/mark` | owner or rider | owner `{ mark: rode\|noShow }`, rider `{ mark: rode\|didNotRide\|ownerNoShow }` | `200`; completed at once if both "rode", otherwise BR-23 table after 48 h | `409` before departure / after the window |
| `POST /api/rides/seats/:seatId/rating` | rider | `{ stars: 1–5 }` | `200`; one correction within 24 h (BR-26) | `400` stars · `409` not completed (BR-19), after 7 days, second correction, rating removed |
| `GET /api/rides/ratings/received` | owner | — | `200 { ratings }` **without rider identity** (BR-25) | |
| `POST /api/rides/seats/:seatId/challenge` | owner | `{ ground: notOnRide\|outsideRules }` | `200` | `400` no factual ground · `409` already challenged |
| `GET /api/admin/disputes` | admin | — | `200 { disputes, challenges }` (settles first) | |
| `POST /api/admin/disputes/:seatId/confirmation` | admin | `{ decision: completed\|noShow\|notDetermined }` | `200`; both notified | `404` malformed/unknown id · `409` decided |
| `POST /api/admin/disputes/:seatId/challenge` | admin | `{ decision: keep\|remove }` | `200` | `409` decided |

## S19 — Manage connections

| Method & path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/students/blocked` | student (coordinator) | — | `200 { blocked: [{ userId, name, university }] }` (never contact or photo) | |
| `DELETE /api/students/:userId/block` | blocker | — | `200`; visibility restored, Connection **not** restored (D-20) | `404` not blocked by you |
| `DELETE /api/connections/with/:userId/:category` | either student | — | `200`; contact hidden at once if nothing else grants it (D-21) | `404` |

## S20 / S21 — Matches query

`GET /api/matches?category=friend|studyPartner|roommate&degree&semester&sameGender&q&page` → `200 { category, results: [{ userId, ..., score }], page }`. `q` = name filter 1–60 chars, applied before ranking (D-22). Searcher missing a required field → `409` (BR-21).

## S22 — Admin overview (count-only, HD-40)

| Method & path | Auth | Query | Success |
|---|---|---|---|
| `GET /api/admin/overview` | admin | — | `200` platform totals (students by status/university, connections per category, requests, blocks, listings, rides/seats/no-shows/ratings/disputes, bills, reports) |
| `GET /api/admin/students` | admin | `?q&page` | `200 { students: [{ id, name, email, status, counts }], page }` — counts only, no who-with-whom |
