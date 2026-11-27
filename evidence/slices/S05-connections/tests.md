# S05 — Test evidence

Planned by the AI (step 3). Automated: `server/tests/connections.test.js` (HTTP + Atlas test DB, real MongoDB transactions). Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR04-1 | Functional | A sends friend request, B accepts | Friend Connection; each sees the other's number; no email anywhere | Connection listed; A sees B's number and B sees A's (single + bulk reads); no `@` in any response; A notified "accepted" | **Pass** |
| T02 | AC-FR04-2 | Functional | A sends, A withdraws | Gone for B; no Connection | B's incoming 1 → 0; 0 Connections | **Pass** |
| T03 | AC-FR04-3 | Functional | A sends, B rejects | No Connection; A notified; no contact | as expected | **Pass** |
| T04 | AC-FR14-1 | Functional | B opens notifications, clears | Listed, then gone | as expected | **Pass** |
| T05 | EC-24 | Functional | New notification arrives after the list was shown, then clear | Only shown ones cleared | the newer study-partner notification remains | **Pass** |
| T06 | NFR-03 | Negative | Profiles before acceptance | No contact number either way | none | **Pass** |
| T07 | BR-03 / D-09 | Negative | Duplicate pending (same + reverse direction) | 409 both | 409, 409 | **Pass** |
| T08 | EC-05 | Concurrency | A→B and B→A at the same moment | Exactly one pending request | statuses [201, 409]; 1 pending in DB (partial unique index) | **Pass** |
| T09 | BR-03 | Functional | Friend + study-partner requests, same pair | Both allowed | 2 incoming | **Pass** |
| T10 | BR-03 | Negative | Request again when connected in that category | 409; other category allowed | 409; roommate 201 | **Pass** |
| T11 | D-18 | Functional | Re-request after reject, after withdraw | Allowed | 201, 201 | **Pass** |
| T12 | Input | Negative / EP | Yourself; unknown id; malformed id; bad category; the admin account | 400; 404; 404; 400; 404 | as expected | **Pass** |
| T13 | S05-7 | Negative | Sender accepts; recipient withdraws; third student accepts; accept after reject | 403; 403; 404; 409 | as expected | **Pass** |
| T14 | Concurrency | Concurrency | Two accepts at the same moment | One Connection, one success | statuses [200, 409]; 1 Connection | **Pass** |
| T15 | ADR-004 | Integrity | Notification write fails during accept (simulated) | Nothing saved | 500; request still pending; 0 Connections; notification count unchanged; a retry then succeeds | **Pass** |
| T16 | NFR-03 | Negative | Signed out; admin | 401; 403 | as expected | **Pass** |
| T17 | Manual | Manual | Browser: Connect from a profile, accept from Requests, numbers visible, bell + clear, phone width | Works end to end | Aakash sent a study-partner request to Ayesha (demo) and accepted it from her account; contact + WhatsApp visible; found the empty error box (fixed in loop 1) | **Pass** (loop 2) |

Extra: clearing another student's notification ids does nothing; invalid ids → 400; relationship lookup reports pending direction and connected categories.

**Run log:**
- 2026-11-23 — `npm test`: **147 passed / 147** (22 new). Client build OK.
- 2026-11-23 — Dev server smoke test (demo students Kamran → Sara, study partner): before: no contact; Sara notified; accept 200; after: each sees the other's number.

**Team verification:** Aakash ran T17 (two browser sessions) and accepted after loop 1 fixes.
