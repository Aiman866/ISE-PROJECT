# S14–S16 — Test evidence

Automated: `server/tests/ride-completion.test.js`. Ride departs 25 Nov 2026 04:00 UTC; every time rule driven by the fake clock (ADR-005). Written in the test phase (HD-37). Per-test report: `../../test-runs/2026-11-23-full-suite-after-S18.md` (suite `ride-completion.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | BR-23 table | Decision table (12 cases) | Every rider × owner mark after the window | Exactly the PRD BR-23 table | 12/12 | **Pass** |
| T02 | BR-23 | Functional | Both rode at +1 ms; other marks at 48 h | completed; still open | as expected | **Pass** |
| T03 | BR-23 | BVA | −1 ms / 0 / 48 h / 48 h + 1 ms | false / true / true / false | as expected | **Pass** |
| T04 | BR-19 / BR-23 | Negative | Mark before departure; seat cancelled before departure | 409; 409 | as expected | **Pass** |
| T05 | AC-FR11-1 | Functional | Both mark "rode" | Completed at once, canRate; owner notified | as expected | **Pass** |
| T06 | BR-23 | Functional / Negative | Rider changes mark; owner uses a rider mark | Latest mark kept; 400 | as expected | **Pass** |
| T07 | BR-23 | BVA | Rider marks at exactly 48 h; owner at 48 h + 1 ms | 200; 409; outcome noShow (lazy settle) | as expected | **Pass** |
| T08 | BR-24 | Functional | Owner "No-show", rider silent, window closes | Count 1 for the rider and on the owner's next request view | as expected | **Pass** |
| T09 | BR-24 | Functional | "The owner did not show", owner silent | Not completed; count 0; rating 409 | as expected | **Pass** |
| T10 | ADR-005 / BR-23 | Idempotence | Sweep ×2 at departure; ×2 at 24 h after owner marked | 1 departure notice; 1 reminder to the rider only | as expected | **Pass** |
| T11 | ADR-005 | Functional | First sweep 30 days late | Same outcome as on time | notCompleted | **Pass** |
| T12 | BR-11 (OQ-24) | Functional | Block after departure | Confirmation continues → completed | as expected | **Pass** |
| T13 | HD-11 | Functional | Rider deletes account after departure | Seat Not completed | as expected | **Pass** |
| T14 | BR-19 | Negative / Functional | Rate before completed; owner rates | 409; 404; then rider 200, owner notified | as expected | **Pass** |
| T15 | BR-25 | EP | 0, 6, 2.5, "five"; 1 | 400 ×4; 200 | as expected | **Pass** |
| T16 | BR-26 | BVA | Correct at exactly 24 h; correct again | 200 (replaced, one rating); 409 | as expected | **Pass** |
| T17 | BR-26 | BVA | Correct at 24 h + 1 ms | 409 | 409 | **Pass** |
| T18 | BR-26 | BVA | First rating at exactly 7 days / 7 days + 1 ms | 200 / 409 | as expected | **Pass** |
| T19 | BR-25 | Functional / Security | 2 ratings, then 3 (5, 4, 4) | `{2, null}` → `{3, 4.3}`; owner's list has no rider identity | as expected | **Pass** |
| T20 | BR-27 | Functional | Rider "I rode" + owner "No-show", window closed | In admin queue with both marks and names | as expected | **Pass** |
| T21 | AC-FR15-4 | Functional / BVA | Confirm completed; decide again; rate 7 days after decision | 200; 409; both notified; rating 200 | as expected | **Pass** |
| T22 | BR-27 / BR-24 | Functional / Negative | Confirm no-show; unknown decision | Count 1; 400 | as expected | **Pass** |
| T23 | AC-FR15-5 | Negative / BVA | "tooLow" ground; challenge at exactly 7 days; second challenge | 400; 200; 409; rating still counted, in queue with ground | as expected | **Pass** |
| T24 | BR-27 | Functional | Remove rating; decide again; rider re-rates | 200; 409; 409; owner sees "removed"; rider notified | as expected | **Pass** |
| T25 | BR-27 | BVA | Challenge at 7 days + 1 ms | 409 | 409 | **Pass** |
| T26 | ADR-003 | Security | Student calls admin dispute routes | 403 ×2 | as expected | **Pass** |
| T27 | ADR-005 | Regression | Admin decides before any sweep/read; malformed ids | 200; 404 ×2 | as expected | **Pass** |
| T28 | Manual | Manual | Browser: confirm, rate, challenge; Admin → Ride disputes | Works | _Pending — human batch test_ | Pending |

**Run log:** first run 35/37. Both failures (T21, T22) were a **real defect**: an admin decision made before anything had settled the seat returned 409, because `decideConfirmation` did not settle on change (AGENTS.md §10 "settle on read or change"). Fixed in `ride.completion.js` (settle first; malformed id → 404 instead of a 500 CastError, also for challenges). T27 added as the regression test. Second run 37/37.
