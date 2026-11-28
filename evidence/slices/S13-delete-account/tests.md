# S13 — Test evidence

Automated: `server/tests/delete-account.test.js`. Written in the test phase (HD-37). Per-test report: `../../test-runs/2026-11-23-full-suite-after-S18.md` (suite `delete-account.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | FR-02 | Negative | Wrong password; no password | 400 ×2; profile still there | as expected | **Pass** |
| T02 | FR-02 | Functional | Delete | Session ends (401); sign-in 401; user gone | as expected | **Pass** |
| T03 | D-11 | Functional | Register the same email again | Allowed (unlike admin removal) | as expected | **Pass** |
| T04 | AC-FR02-3 / EC-03 | Functional | Connection, outgoing request, listing with a roommate request | All gone; requester notified `room.unavailable`; profile 404 | as expected | **Pass** |
| T05 | AC-FR02-3 / EC-36 | Functional | Upcoming own ride with a rider; accepted seat on a friend's ride | Ride cancelled + rider notified; seat freed + owner notified | as expected | **Pass** |
| T06 | BR-12 / BR-16 | Functional | Expense as participant and as payer | Kept; "Deleted student"; paid-by expense frozen, others still owe | as expected | **Pass** |
| T07 | BR-17 | Functional | Open report about the leaver | Status `closed`; admin sees it as history (account `deleted`); reporter not notified | as expected | **Pass** |
| T08 | D-19 | Functional | Friend had blocked the leaver | Blocked list empty | as expected | **Pass** |
| T09 | EC-25 / AC-FR15-1 / BR-15 | Functional | Admin removes a student with a listing and a ride | Listing and ride gone; rider notified; email cannot register again | as expected | **Pass** |
| T10 | Manual | Manual | Browser: Profile → Delete account | Works; sign-in page shows "Your account was deleted." | _Pending — human batch test_ | Pending |

**Run log:** first run 7/9. Both failures were **test mistakes**, not code defects:
- T01: the test helper's default parameter silently replaced `undefined` with the correct password → now sends `{}`.
- T07: assumed closed reports disappear from the admin list; they stay as history (S07 design) → now asserts status `closed`.
Second run 9/9.
