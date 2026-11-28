# S21 — Test evidence

Automated: `server/tests/pagination.test.js`. Per-test report: `../../test-runs/2026-11-23-full-suite-after-S21.md` (suite `pagination.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | HD-39 | Unit | 23 items, size 10; no page; page 3 | 1–10 with totals {1, 10, 23, 3}; 21–23 | as expected | **Pass** |
| T02 | HD-39 | BVA | Page 9 of 3; empty list | Last page (3); one empty page | as expected | **Pass** |
| T03 | HD-39 | EP | page 0, −1, 1.5, "abc" | 400 ×4 | as expected | **Pass** |
| T04 | AC-S21-1/2, FR-03 | Functional | 12 friend candidates with different scores | 10 + 2; scores non-increasing across pages; 12 distinct ids; page=0 → 400 | as expected | **Pass** |
| T05 | AC-S21-1/2, FR-09 | Functional | 11 upcoming rides | 10 + 1; soonest first across pages; destination filter → total 0 | as expected | **Pass** |
| T06 | FR-06 | Functional / EP | Room search; page=abc | Page info {1, 10, 0, 1}; 400 | as expected | **Pass** |
| T07 | AC-S21-3/4 | Manual | Browser: Matches page 2 → change filter; 360 px | Back to page 1; controls fit | _Pending — human_ | Pending |

**Run log:** first run 9/9 passed.
