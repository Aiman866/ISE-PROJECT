# S12 — Test evidence

Automated: `server/tests/expenses.test.js` (payer connected to Sara as friend and Ali as study partner). Written in the test phase (HD-37). Per-test report: `../../test-runs/2026-11-23-full-suite-after-S18.md` (suite `expenses.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR12-1 / D-05 | Functional | PKR 3,000 equal between 3 | 1,000 each; payer share paid; outstanding 2,000; both notified | as expected | **Pass** |
| T02 | D-04 | BVA | PKR 1,001 between 2 | 501 (payer) + 500; sum 1,001 | as expected | **Pass** |
| T03 | EC-20 | Negative / Functional | Custom 1,000 + 1,500 of 3,000; then 1,000 + 2,000 | 400 "must add up to the total"; 201 | as expected | **Pass** |
| T04 | EC-19 | Negative | Not-connected student; malformed id | 400 "connected"; 400 | as expected | **Pass** |
| T05 | D-03 | BVA / EP | Title 1 char; total 0 / 1,000,001 / 10.5; date `24/11/2026`; no participants; only yourself | 400 each | as expected | **Pass** |
| T06 | AC-FR13-1 | Functional / Security | Participant view; outsider list and GET | youOwe 1,000, canEdit false; outsider empty list, 404 | as expected | **Pass** |
| T07 | AC-FR13-2 | Functional | Payer marks Sara, then Ali paid | open/1,000 → settled/0; Sara notified | as expected | **Pass** |
| T08 | BR-10 | Negative | Participant marks own share; payer marks twice | 409; 200 then 409 | as expected | **Pass** |
| T09 | FR-12 | Functional | Edit before payment (add Ali, PKR 3,300) | 1,100 ×3; Ali notified `expense.updated` | as expected | **Pass** |
| T10 | BR-10 / EC-21 | Negative | One share paid; edit; delete | 409; 409; canEdit false | as expected | **Pass** |
| T11 | BR-10 | Negative / Functional | Participant edits / deletes; payer deletes unpaid | 409 ×2; 204; gone for Sara | as expected | **Pass** |
| T12 | BR-11 | Functional | Sara blocks payer | Expense kept and still markable; new expense with Sara 400 | as expected | **Pass** |
| T13 | Manual | Manual | Browser: Bills page (equal/custom, mark paid, edit lock, delete confirm) | Works | _Pending — human batch test_ | Pending |

**Run log:** first run 12/12 passed.
