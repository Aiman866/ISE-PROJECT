# S10 + S11 — Test evidence

Automated: `server/tests/rides.test.js` (fake clock = 24 Nov 2026 13:00 Pakistan time; ride departs 25 Nov 09:00 PKT = 04:00 UTC). Written in the test phase after the batch build (HD-37). Per-test report: `../../test-runs/2026-11-23-full-suite-after-S18.md` (suite `rides.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | FR-08, FR-09, D-06 | Functional | Owner offers G-13 → H-12, 25 Nov 09:00 PKT | Stored as 04:00 UTC; in the rider's search; not in the owner's | as expected | **Pass** |
| T02 | BR-07 / HD-03 | Negative | Second active offer, same date+time; then 10:00 | 409; 201 | as expected | **Pass** |
| T03 | BR-07 | Functional | Cancel, then offer the same date+time again | 201 (partial unique index on active only) | 201 | **Pass** |
| T04 | HD-12 / D-03 | BVA / EP | 1 min in the past; seats 0 / 7 / 6; unknown area | 400 / 400 / 400 / 201; 400 | as expected | **Pass** |
| T05 | FR-08 | Negative | No profile | 409 | 409 | **Pass** |
| T06 | EC-11 / BR-18 | Functional / BVA | 1 accepted seat; edit seats to 0, then to 1 + new destination | 400; 200 with freeSeats 0; rider notified `ride.updated` | as expected | **Pass** |
| T07 | Resource auth | Negative | Rider edits / cancels owner's ride | 404 ×2 | as expected | **Pass** |
| T08 | FR-08 | Negative | Edit / cancel at departure time | 409 ×2 | as expected | **Pass** |
| T09 | FR-09 | Functional | Filter by destination, by date; one ride departs | Only matching; departed hidden | as expected | **Pass** |
| T10 | BR-14 | Functional | Same-gender on (Male + Female owners) | Only the Female owner | as expected | **Pass** |
| T11 | ADR-003 | Security | Search results | No contact number, no email | as expected | **Pass** |
| T12 | FR-10 | Functional / Negative | Request a seat; request again | Owner notified `seat.requested`; 409 | as expected | **Pass** |
| T13 | FR-10 | Negative | Owner requests own ride | 400 | 400 | **Pass** |
| T14 | ADR-003 / D-10 / NFR-03 | Security | Contact before accept, after accept (both ways), after rider cancels | hidden → visible ×2 → hidden; owner notified | as expected | **Pass** |
| T15 | BR-08 | Functional | Accept the last seat with another request pending | Other cancelled + notified; ride gone from search | as expected | **Pass** |
| T16 | BR-08 / EC-15 | Concurrency | Two accepts on the last seat at the same moment | Exactly one 200, one 409; acceptedSeats 1 | [200, 409], 1 | **Pass** |
| T17 | FR-10 | Functional / Negative | Rider tries to accept; owner rejects; rider requests again | 403; rider notified `seat.rejected`; 201 | as expected | **Pass** |
| T18 | BR-09 / EC-12 | Functional | Owner cancels a ride with an accepted seat | Seat cancelled; rider notified; contact hidden | as expected | **Pass** |
| T19 | EC-13 | Negative | Request a cancelled ride | 404 "no longer available" | 404 | **Pass** |
| T20 | FR-10 | Negative | Accept / cancel / request at departure | 409 / 409 / 404 | as expected | **Pass** |
| T21 | BR-24 | Functional | Owner views requests | `noShows: 0`, rider name | as expected | **Pass** |
| T22 | BR-11 | Functional | Rider blocks the owner of an accepted upcoming seat | Seat cancelled; ride hidden from search; seat freed | as expected | **Pass** |
| T23 | Manual | Manual | Browser: Rides → Find / My offers / My seats | Works with inline confirmations | _Pending — human batch test_ | Pending |

**Run log:** first run 22/22 passed (no code change needed). Full suite: see report above.
