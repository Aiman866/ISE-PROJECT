# S04 — Test evidence

Planned by the AI (step 3). PRD Appendix A.3 is the test data. Automated: `server/tests/matching.roommate.test.js`. Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR03-5 / A.3 | Functional (BVA: exact 67.5) | Roommate search, A.3 searcher + 6 students (Omar registered before Nida; Rida without cleanliness) | Farah 90, Hamza 85, Nida 68, Omar 68, Laiba 67; Rida not listed | Exactly as expected; Farah's roommate details returned | **Pass** |
| T02 | AC-FR03-3 | Functional | Same-gender limit on (female searcher) | Only female students | Farah 90, Nida 68, Laiba 67 | **Pass** |
| T03 | BR-20 | Functional | Limit off vs on | Identical scores | Identical for every student in both lists | **Pass** |
| T04 | AC-FR03-6 | Negative | Searcher without smoking | 409, no results, `missingFields` ['Smoking'] | as expected | **Pass** |
| T05 | S04-5 | EP | sameGender with friend / study partner; `sameGender=maybe` | 400, field sameGender | 400 ×3 | **Pass** |
| T06 | FR-03 | Functional | Roommate + same-gender + degree BSCS + semester 5 | Only the matching female BSCS-5 student | `[['Female BSCS 5', 100]]` | **Pass** |
| T07 | NFR-03 | Negative | Roommate results | No contact, email or gender | None present | **Pass** |
| T08 | Manual | Manual | Browser: Roommates tab, toggle, roommate details, phone width | Works and reads clearly | Aakash tried Roommates + same-gender switch with demo data; accepted | **Pass** |

Regression: the S03 check that expected "roommate" to be refused was intentionally removed (roommate is now enabled); all other S01–S03 tests pass.

**Run log:**
- 2026-11-23 — `npm test`: **125 passed / 125**. Client build OK.
- 2026-11-23 — Dev server smoke test as `mehak.demo@nu.edu.pk` (seeded A.3 searcher): all → Farah 90 | Hamza 85 | Nida 68 | Omar 68 | Laiba 67 (+ a real student at 27); same gender → Farah 90 | Nida 68 | Laiba 67.

**Team verification:** Aakash ran T08 and accepted on 23 Nov 2026.
