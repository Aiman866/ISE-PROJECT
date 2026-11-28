# S22 — Test evidence

Automated: `server/tests/admin-overview.test.js`. A known fixture: Ali–Sara friend + study partner, Hina's pending friend request to Ali, Hina blocks Sara, Sara reports Hina, Ali's active listing, Ali's ride with Sara's accepted seat, a PKR 900 bill Ali/Sara.

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-S22-1 | Functional | Overview of the fixture | Students 3 (FAST 2, NUST 1, 3 profiles); connections {1, 1, 0, total 2}; 1 friend request; 1 block; reports open 1; listings 1 active; rides 1 upcoming, 1 accepted seat; bills 1, PKR 900, PKR 450 still owed | as expected | **Pass** |
| T02 | AC-S22-1 | Functional | One registered but unverified account | total 4, verified 3, unverified 1 | as expected | **Pass** |
| T03 | AC-S22-2 | Functional | Student table | Ali: friend 1, study partner 1, 1 request, active listing, 1 ride, 1 bill; Sara: 1 seat, 1 bill; Hina: 1 report against, 1 block made, 1 request | as expected | **Pass** |
| T04 | AC-S22-2 | Functional / BVA | 12 students; page 2; "SARA"; "seecs"; page 0 | {1,10,12,2}; 2 rows; Sara by name; Sara by email domain; 400 | as expected | **Pass** |
| T05 | AC-S22-3 | Security | Student; signed out | 403 ×2; 401 | as expected | **Pass** |
| T06 | AC-S22-4 | Security / privacy | Full overview + table text | No contact number, password hash or reporter id; Ali's row has no Sara id | as expected | **Pass** |
| T07 | Manual | Manual | Browser: Admin → Overview and Students (search, pages, 360 px) | Readable big numbers; works | _Pending — human_ | Pending |

**Run log:** first run 6/6 passed. Affected-suite regression 86/86.
