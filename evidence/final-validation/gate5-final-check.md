# Gate 5 — Final Product Check (S17, 25 November 2026)

Branch `slice/S17-final-validation`, plan v16. Server: the running app on `http://localhost:4000` (current `main` code), development database with `npm run seed:demo` data. Tests: Atlas test database `verified_student_platform_test`.

## 1. Full regression suite
Command: `npm run test:report -- <file>` (Jest, in band).

| Run | Tests | Result | File |
|---|---|---|---|
| S17 run 1 (before the acceptance tests) | 324 | **324/324 pass** | `../test-runs/2026-11-25-full-suite-S17.md` |
| S17 final run 1 (with `acceptance.rides-expenses.test.js`) | 341 | **326/341** — all 15 failures in `admin.test.js`, each 0 ms (the suite's setup failed before any test ran); the same file passed 15/15 when run alone. Most likely an Atlas connection problem while the AI re-seeded the demo database on the same cluster; not proven, because the report did not keep error messages → `testReport.js` now records each failure's reason. | `../test-runs/2026-11-25-full-suite-S17-final-run1-failed.md` |
| **S17 final run 2** (nothing else touching Atlas) | 341 | **341/341 pass** (18 suites, 1,259 s) | `../test-runs/2026-11-25-full-suite-S17-final.md` |
| **Wave 2 full regression** (after S23–S35, incl. `wave2.test.js`) | 368 | **368/368 pass** (19 suites, 1,500 s; an earlier attempt hung overnight when the laptop slept and was restarted, no result kept) | `../test-runs/2026-11-25-full-suite-wave2.md` |
| **NFR-02 after wave 2** | 12 endpoints × 10 runs | **12/12 PASS** — match results ≈ 0.29 s (limit 3 s), confirmations ≤ 0.70 s (limit 2 s) | `nfr02-after-wave2.txt` |

## 2. NFR-02 performance — `server/scripts/nfrTimings.js`, 10 runs each
Raw output: `nfr02-raw.txt`. Zara (friend/study partner/rides/profiles) and Mehak (roommate/rooms — Zara has no roommate fields, so roommate search correctly answers 409 for her, BR-21).

**Run 1** (reads only) passed 10/10 for all 8 read operations. **Run 2** (below, current) adds another student's profile and three "confirmations" (seat request, accept, cancel — the last two are multi-collection transactions), because NFR-02 also says "requests are confirmed within 2 seconds". The run creates one demo ride, cancels it and clears the notifications it caused.

| Check | Request | Runs | Min ms | Median ms | Max ms | Limit ms | Within limit | Result |
|---|---|---|---|---|---|---|---|---|
| Matches: friend | `/api/matches?category=friend` | 10 | 289 | 295 | 622 | 3000 | 10/10 | PASS |
| Matches: study partner | `/api/matches?category=studyPartner` | 10 | 286 | 291 | 872 | 3000 | 10/10 | PASS |
| Matches: roommate (Mehak) | `/api/matches?category=roommate` | 10 | 285 | 289 | 316 | 3000 | 10/10 | PASS |
| Room Listing search (Mehak) | `/api/rooms` | 10 | 712 | 720 | 2290 | 3000 | 10/10 | PASS |
| Ride Offer search | `/api/rides` | 10 | 781 | 786 | 805 | 3000 | 10/10 | PASS |
| Own profile | `/api/profiles/me` | 10 | 143 | 144 | 157 | 2000 | 10/10 | PASS |
| Another student's profile | `/api/profiles/6b041fae602f142df5da5c27` | 10 | 429 | 431 | 448 | 2000 | 10/10 | PASS |
| Connections list | `/api/connections` | 10 | 143 | 146 | 157 | 2000 | 10/10 | PASS |
| Notifications | `/api/notifications` | 10 | 142 | 144 | 159 | 2000 | 10/10 | PASS |
| Confirm: send seat request | `POST /api/rides/:id/seats` | 10 | 431 | 444 | 775 | 2000 | 10/10 | PASS |
| Confirm: accept seat request (transaction) | `POST /api/rides/seats/:id/accept` | 10 | 670 | 684 | 699 | 2000 | 10/10 | PASS |
| Confirm: cancel accepted seat (transaction) | `POST /api/rides/seats/:id/cancel` | 10 | 502 | 513 | 1099 | 2000 | 10/10 | PASS |

PRD rule: at least 9 of 10 within the limit → **PASS for all 12 operations** (10/10 each). Measured at the API by a script on the same laptop and connection, not click-to-display; Atlas latency dominates (~140 ms per round trip).

## 3. NFR-04 compatibility — 360 px and 1366 px, Chrome
Method: each page loaded in a same-origin iframe of the given width; checked `scrollWidth > clientWidth` and listed elements extending past the right edge (outside scroll containers).

| Page | 360 px (run 1) | 360 px (after fix) | 1366 px |
|---|---|---|---|
| /login, /register, /verify | OK | OK | OK |
| /profile | OK | OK | OK |
| /matches | OK | OK | OK |
| /connections | OK | OK | OK |
| /notifications | OK | OK | OK |
| /rooms | **Overflow** (`.filters.room-filters`) | OK | OK |
| /rides | **Overflow** (`.filters.room-filters`) | OK | OK |
| /expenses | OK | OK | OK |

**Defect found and fixed (S17):** the Rooms/Rides filter grid used two `1fr` columns, which cannot shrink below the long "Max rent share (PKR / month)" label → horizontal scroll at 360 px. Also seen in the screenshot: the listing card squeezed the price beside the "Match Score not available" badge, and hint text containing a link split into columns. Fix (`client/src/styles.css`, `FindRoomPanel.jsx`, `SeatCompletion.jsx`): filters stack in one column on phones, the card wraps, hint text is one inline span. Re-check: all pages OK. Screenshots: `360px-rooms-before-fix.jpg`, `360px-rooms-after-fix.png`.

Not checked automatically: admin pages (needs the real admin password, which the AI does not use) and `/students/:id`, `/rides/:id` detail pages — **team to check on a phone**.

## 3b. Requirements traceability
`server/scripts/traceability.js` → `traceability-matrix.md`: **50 of 50** PRD acceptance criteria are named by at least one automated test.
The first check (before S17 added tests) found **17 criteria for FR-08 … FR-12 covered only in parts** (the rules were tested, but not each scenario as the PRD words it), and **AC-FR11-7** (owner changes "No-show" to "Rode" within 48 h → Completed) **not tested at all**. New file `server/tests/acceptance.rides-expenses.test.js` runs each of them with the PRD's own data: **17/17 pass** (first run 16/17 — a test mistake: the "full ride" seat was accepted by the wrong owner, so the API correctly answered 404; fixed). No product defect found. Interpretation recorded in the test: AC-FR11-3's No-show is set when the 48 h window closes, as BR-23 states.

## 4. End-to-end dry run — `server/scripts/smoke.js`
| Scenario | Checks (all as expected) |
|---|---|
| rides | create 201 · same date+time 409 (BR-07) · past 400 (HD-12) · found by search · seat 201 · contact hidden → visible after accept → hidden after cancel · full ride hidden |
| expenses | non-connected 400 (EC-19) · amounts not adding up 400 (EC-20) · 1001/2 → 501 payer (paid) + 500 (D-04/05) · settled after mark paid · edit after payment 409 (BR-10) · only payer marks 409 |
| completion | rate before completion 409 (BR-19) · completed → rate 3 → correct to 4 → 2nd correction 409 · after 48 h → admin queue · late mark 409 · admin decides once · no-show count 1 · owner sees rating without rider name · challenge rules · admin removes rating |
| deleteAccount | wrong password 400 · delete 200 · sign-in 401 · listing gone · requester notified · expense kept as "Deleted student" · Connection removed |

Afterwards `npm run seed:demo` → "Cleared 8 demo rides / seats / shared expenses (fresh start for a demo)".

## 5. Remaining for the team before the demo
- [ ] **NFR-01:** three first-time students register, verify and complete a profile, each within 10 minutes (PRD D-13). Record times here.
- [ ] Admin pages and detail pages on a real phone at 360 px.
- [ ] Demo rehearsal in the browser with the demo accounts (`zara.demo`, `hassan.demo`, `mehak.demo` @nu.edu.pk, password `demo12345`) + one real registration with a Gmail/university inbox.
- [ ] Human Gate 5 sign-off below.

## 6. Gate 5 decision
| Date | Decision | By | Reason |
|---|---|---|---|
| | | | |
