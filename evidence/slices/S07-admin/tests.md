# S07 — Test evidence

Planned by the AI (step 3). Automated: `server/tests/admin.test.js` (HTTP + Atlas test DB, real transactions, stub mailer). Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR15-1 (S07 part), BR-15 | Functional | Admin removes a reported account | No sign-in; existing session ends; removal email; reporter told; re-registration refused | `/me` 401; login 403; email "…removed"; reporter `report.reviewed`; register 403; report `actioned` | **Pass** |
| T02 | EC-25 / BR-12 | Functional | Removed student had a Connection, a pending request, notifications, and a 2nd open report by someone else | Profile, connections, pending requests, notifications gone; both reports `actioned`; both reporters told | as expected | **Pass** |
| T03 | HD-13 | Negative | Removal email fails | Removal stands; failure logged; `emailSent: false` | as expected | **Pass** |
| T04 | ADR-004 | Integrity | Failure mid-removal (simulated in Profiles) | Nothing changes | 500; account active; report open; email not on removed list | **Pass** |
| T05 | AC-FR15-3 | Functional | Admin dismisses | Reported account unchanged; reporter told; reported student not told | as expected | **Pass** |
| T06 | S07-5 | Negative | Act on an already-reviewed report; unknown report | 409 (dismiss / remove); 404 | as expected | **Pass** |
| T07 | AC-FR15-2 | Functional | Admin adds `uni.example.pk` | Registration refused before, code sent after | 400 → 201 + 6-digit code | **Pass** |
| T08 | EC-26 | Functional | Admin removes endings | New registrations refused; existing accounts work; removing a missing ending → 404 | as expected | **Pass** |
| T09 | S07-7 | EP | Not a domain; no dot; unknown university; duplicate; "@Lab.Nu.Edu.Pk" | 400; 400; 400; 409; 201 (normalised) | as expected | **Pass** |
| T10 | S07-5 / NFR-03 | Negative | Student / signed-out on every admin route | 403 / 401 | as expected | **Pass** |
| T11 | Manual | Manual | Browser as admin: Reports tab (dismiss, remove with confirmation), Email endings tab (add/remove) | Works; messages shown | Aakash reviewed the admin panel (reports + endings); accepted | **Pass** |

Extra: after a dismissal the same student may report again. AC-FR15-1's Room Listing / Ride Offer part is re-checked in S13 (those features do not exist yet).

**Run log:**
- 2026-11-23 — `npm test`: **180 passed / 180** (15 new). Client build OK.
- 2026-11-23 — Dev server: admin list shows the S06 smoke-test report (open); endings list = 7 university endings + dev-only `gmail.com`.

**Team verification:** Aakash reviewed and accepted on 23 Nov 2026.
