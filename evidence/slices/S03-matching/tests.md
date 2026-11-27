# S03 — Test evidence

Planned by the AI (step 3); PRD Appendix A is the primary test data. Automated: `server/tests/matching.engine.test.js` (pure engine, no DB) and `server/tests/matching.api.test.js` (HTTP + Atlas test DB). Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR03-4 / A.1 | Functional | Friend search, A.1 searcher + 5 students (engine and API) | Daniyal 86, Hira 70, Sana 50, Bilal 40, Kamran 40 | Exactly this order and these scores in both the engine test and the API test (Kamran registered before Bilal, so only the BR-22 field tie-break can order them) | **Pass** |
| T02 | AC-FR03-1 / A.2 | Functional | Study-partner search, A.2 searcher + 5 students | Usman 100, Mariam 85, Rayan 85, Ali 80, Sara 50 | Exactly as expected (engine + API) | **Pass** |
| T03 | BR-20 | Unit | 67.5, 66.667, 74.5, 0.5, 0, 100; 0.1 + 0.2 | 68, 67, 75, 1, 0, 100; exactly 0.3 | as expected | **Pass** |
| T04 | BR-20 | Unit | Overlap ÷ union; semester same/±1/±3; budget, cleanliness, sleep, smoking | BR-20 values | as expected | **Pass** |
| T05 | BR-20 | Functional | Swap searcher and candidate (engine + API: Bilal searches the searcher) | Same score | Same | **Pass** |
| T06 | BR-22 | Unit | Identical field scores across universities, dates, ids | Same university first → earlier registration → lower id | as expected (after fixing a wrong expectation in the test itself, see iterations #2) | **Pass** |
| T07 | BR-21.1 / EC-27 | Negative | Searcher without interests (friend); without study habit (study partner); without a profile | 409, no results, `missingFields` | `['Interests']`, `['Study habit']`, `['Profile']` | **Pass** |
| T08 | BR-21.2 / EC-28 | Negative | Candidate without availability | Not listed (never 0%) | Not listed in friend or study-partner results; a complete candidate with no overlap is listed at 0% | **Pass** |
| T09 | AC-FR03-2 | Functional | Filter BSSE + semester 3 | Only that student, score unchanged | `[['BSSE 3', 100]]` | **Pass** |
| T10 | Input | EP | Unknown/missing category; roommate (not yet enabled); degree XYZ; semester 0/9 | 400 | 400 for all 6 | **Pass** |
| T11 | NFR-03 | Negative | Inspect results + opened profile | No phone number, no email | None found (regex over the whole response) | **Pass** |
| T12 | NFR-03 | Negative | Signed out; admin | 401; 403 | 401; 403 | **Pass** |
| T13 | FR-03 | Functional | Searcher in own results? | Never | Not listed | **Pass** |
| T14 | EC-04 | Negative | Unknown id; malformed id | 404 "This profile is no longer available." | as expected | **Pass** |
| T15 | FR-03 step 6 | Functional | Open a listed student's profile; photo of a student without one | Public view; 404 for missing photo | as expected | **Pass** |
| T16 | NFR-02 | Performance | 10 searches over 50 candidates (Atlas, from Islamabad) | ≥ 9 of 10 under 3 s | 284, 220, 219, 225, 219, 219, 218, 218, 220, 221 ms — all 10 under 0.3 s | **Pass** |
| T17 | Manual | Manual | Browser on demo data | Matches the wireframe; usable at 360 px | Aakash tried Friends/Study partners, filters and View profile on seeded demo data; accepted | **Pass** |

Extra: **policy check** — a student reported by the (test) block provider disappears from results and their profile returns 404; engine also reproduces PRD **A.3 roommate** (Farah 90, Hamza 85, Nida 68, Omar 68, Laiba 67) ahead of S04.

**Run log:**
- 2026-11-23 — `npm test`: **117 passed / 117** (S01 31 + S02 56 + S03 30). Client `vite build` OK.
- 2026-11-23 — Dev server smoke test as `zara.demo@nu.edu.pk` (seeded A.1 searcher): Daniyal 86 → Hira 70 → Sana 50 → Bilal 40 → Kamran 40 (real student Aakash 42 slots in between), response 0.22 s.

**Team verification:** Aakash ran T17 and accepted on 23 Nov 2026.
