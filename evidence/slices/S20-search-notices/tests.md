# S20 — Test evidence

Automated: `server/tests/matching.search.test.js`. Per-test report: `../../test-runs/2026-11-23-full-suite-after-S20.md` (suite `matching.search.test.js`).

| # | Requirement | Test type | Input / Condition | Expected | Actual | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | D-22 | Functional / EP | "ay", "NOOR", "  noor  " | Matching names only, any case, trimmed | as expected | **Pass** |
| T02 | D-22 / BR-20 | Functional | Search vs no search | Same score | same | **Pass** |
| T03 | Security | Negative | "(Ali)", ".*" | Literal match; ".*" finds nothing | as expected | **Pass** |
| T04 | BR-21 / BR-05 | Negative | Incomplete profile and a blocker whose names match | Not listed | not listed | **Pass** |
| T05 | D-22 | BVA | empty, spaces, 60 chars, 61 chars | all / all / none / 400 | as expected | **Pass** |
| T06 | HD-36 | Manual | ✕ on notices (Matches after block, Connections, profile saved, admin) | Closes; new message reappears | _Pending — human_ | Pending |
| T07 | D-22 | Manual | Matches search bar while typing; clear button | Results narrow after a short pause | _Pending — human_ | Pending |

**Run log:** 2026-11-23 — `npm test` **196/196**; build OK; dev smoke test OK.
