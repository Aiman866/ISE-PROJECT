# S17 — Tests (format of finalprojectrequirement.md §7.4)

Automated: `server/tests/acceptance.rides-expenses.test.js` (fake clock, Atlas test DB). Scripted: `server/scripts/nfrTimings.js`, `smoke.js`, 360 px iframe check. Full run: `../../test-runs/2026-11-25-full-suite-S17-final.md`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| 1 | AC-FR08-1 | Functional | Offer G-13 → H-12, 25 Nov 09:00 PKT, 3 seats | In search with those details, 3 free | As expected | Pass |
| 2 | AC-FR08-2 | Functional | 1 accepted + 1 pending seat, owner cancels | Gone from search; both cancelled + notified; contact hidden | As expected | Pass |
| 3 | AC-FR09-1 | Functional / EP | Rides: wanted, other destination, other date, full, departed; filter H-12 + 25 Nov | Only the wanted ride | First run: test error (seat accepted by wrong owner → 404, correct API behaviour); after fixing the test: as expected | Pass |
| 4 | AC-FR09-2 | Functional / EP | Male + female owners, female rider, `sameGender=true` | Only the female owner's ride | As expected | Pass |
| 5 | AC-FR10-1 | Functional | 1 free seat, 2 pending, accept one | 0 free; contact shared; other cancelled | As expected | Pass |
| 6 | AC-FR10-2 | Functional | Rider cancels an accepted seat | Free seats 1 → 2; owner notified; contact ends | As expected | Pass |
| 7 | AC-FR10-3 | Negative | Owner rejects | Rider notified; seats unchanged; no contact either way | As expected | Pass |
| 8 | AC-FR11-2 | Negative | Ride cancelled before departure, opened after departure | No confirmation/rating; mark and rate 409 | As expected | Pass |
| 9 | AC-FR11-3 | Functional | Rider "I did not ride", window closes | No-show, no rating, count 0 → 1, later owner sees 1 | As expected (outcome at window close, per BR-23) | Pass |
| 10 | AC-FR11-4 | BVA | Rider "I rode", owner no mark; mark at 48 h exactly / 48 h + 1 ms | 48 h accepted, later 409; Not completed; count 0; rider notified | As expected | Pass |
| 11 | AC-FR11-5 | BVA | 4★ → 2★ within 24 h; second change; change at 24 h + 1 ms | One rating of 2; second change 409; late change 409 | As expected | Pass |
| 12 | AC-FR11-6 | Functional | Owner No-show + rider I rode, 48 h pass | Disputed; admin list with both marks; no rating | As expected | Pass |
| 13 | AC-FR11-7 | Functional | Same, owner changes to Rode at 47 h | Completed, rider can rate; no dispute | As expected (**previously untested**) | Pass |
| 14 | AC-FR11-8 | Negative / EP | Challenge with "I disagree" / "outsideRules" | 400 / 200; in admin list; rating still counts | As expected | Pass |
| 15 | AC-FR11-9 | BVA / EP | Ratings 5, 4 → then 0, 6, none, 3 | "New – 2", no average; 0/6/none 400; average 4.0 from 3 | As expected | Pass |
| 16 | AC-FR12-2 | Negative | Custom 1,500 + 1,000 + 400 ≠ 3,000 | 400 "must add up to the total"; nothing saved | As expected | Pass |
| 17 | AC-FR12-3 | Functional | Custom 1,500 / 1,000 / 500 of 3,000 | Saved with those shares | As expected | Pass |
| 18 | NFR-02 | Performance | 12 operations × 10 runs on the running app | ≥ 9/10 within 3 s (matches/search) or 2 s (profiles/confirmations) | 10/10 each; slowest 2,290 ms room search (limit 3 s), 1,099 ms seat cancel (limit 2 s) | Pass |
| 19 | NFR-04 | Compatibility | 10 pages × 360 px and 1366 px | No horizontal scroll | Run 1: Rooms, Rides overflow at 360 px → CSS fix → re-run all OK | Fail → fixed → Pass |
| 20 | Gate 4 | Regression | Full suite, 341 tests | All pass | Run 1: 326/341 (admin suite setup failed, environment; passes alone 15/15); run 2: **341/341** | Fail (env) → Pass |
