# S06 — Test evidence

Planned by the AI (step 3). Automated: `server/tests/block-report.test.js` (HTTP + Atlas test DB, real transactions). Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR05-1 | Functional | Friend Connection + pending study-partner request; A blocks B | Connection removed; request cancelled; no contact; B gets 404 on A's profile; B's request refused | 0 Connections; request `cancelled`; B: profile 404, new request 404, bulk read empty | **Pass** |
| T02 | BR-05 two-way | Functional | After the block | Neither sees the other in profile / matches / connections / requests; no notification to B | as expected | **Pass** |
| T03 | S06-3 | Negative | Block again | 409 "already blocked" | 409 | **Pass** |
| T04 | Input | Negative / EP | Yourself; unknown id; malformed id; admin | 400; 404; 404; 404 | as expected | **Pass** |
| T05 | ADR-004 | Integrity | Failure after the Block record is written (simulated in cancelPendingBetween) | Nothing changes | 500; 0 Blocks, Connection and pending request intact; retry succeeds | **Pass** |
| T06 | AC-FR05-2 | Functional | A reports B with a reason | In the admin list with reason, reporter, reported | as expected | **Pass** |
| T07 | BR-13 | Negative | Reported student B | Not notified; still active; nothing exposes the report | 0 notifications; `/me` 200; admin list 403; no "report"/reason text in B's responses | **Pass** |
| T08 | D-03 | BVA | Reason 9 / 10 / 500 / 501 chars; 9 chars padded with spaces | 400 / 201 / 201 / 400 / 400 | as expected | **Pass** |
| T09 | Input | Negative | Report yourself; unknown student | 400; 404 | as expected | **Pass** |
| T10 | Anti-spam | Negative | Second open report A→B; another student reports B | 409; 201 | as expected | **Pass** |
| T11 | BR-17 / EC-08 | Functional | A reports B, then B blocks A | Report stays open | `open` | **Pass** |
| T12 | Access | Negative | Student reads admin list; signed-out block/report/list | 403; 401 ×3 | as expected | **Pass** |
| T13 | Manual | Manual | Browser: Safety card → Report (+ also block) and Block with inline confirmation | Works; after block, back on Matches with a notice and the student gone | Aakash reviewed the Safety card behaviour and where reports/blocks go; accepted | **Pass** |

Extra: a student can report someone they already blocked ("Block & report").

**Run log:**
- 2026-11-23 — `npm test`: **165 passed / 165** (18 new). Client build OK.
- 2026-11-23 — Dev server smoke test: demo Omer reports and blocks demo Fatima → report 201, block 200, Fatima gets 404 on Omer's profile; admin list shows the report `[open]`. (Left in the dev DB as review data for S07.)

**Team verification:** Aakash reviewed and accepted on 23 Nov 2026.
