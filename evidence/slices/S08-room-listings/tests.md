# S08 — Test evidence

Automated: `server/tests/rooms.test.js` (fake clock = 24 Nov 2026, Pakistan time). Per-test report: `../../test-runs/2026-11-23-full-suite-S08.md` (suite `rooms.test.js`).

| # | Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR07-1 | Functional | Farah creates a listing | Appears in the seeker's search with details + score; never in her own search | `[Farah, 12000, H-12, 85]`; own search empty | **Pass** |
| T02 | AC-FR07-2 | Functional | Pending request from the listing; Farah marks filled | Gone from search; request cancelled; seeker notified; new request → "no longer available" | as expected | **Pass** |
| T03 | AC-FR07-3 / EC-10 | Negative | Second active listing; then after filling | 409 "only one active listing"; then allowed | as expected | **Pass** |
| T04 | BR-06 | Concurrency | Two creates at the same moment | Exactly one | statuses [201, 409] (partial unique index) | **Pass** |
| T05 | FR-07 | Functional / Negative | Edit rent + places; other student edits / fills / deletes; edit or fill a filled listing | Saved; 404 ×3; 409 ×2 | as expected | **Pass** |
| T06 | EC-09 | Functional | Delete with a pending request | Request cancelled; "My listing" empty; listing 404 | as expected | **Pass** |
| T07 | D-08 | Functional | A roommate request **not** sent from the listing, then filled | That request stays pending | pending | **Pass** |
| T08 | D-03 / D-06 | BVA / EP | rent 999/1,000/200,000/200,001; places 0/1/10/11; move-in yesterday/today/30 Feb/"next week"; area "Lahore" | 400/201/201/400; 400/201/201/400; 400/201/400/400; 400 | as expected | **Pass** |
| T09 | AC-FR06-1 | Functional | 12k + 18k in H-12, 12k in G-13; budget 15,000 + H-12 | Only 12k in H-12, with roommate details + score; no contact/email | `[Cheap H-12, 12000, H-12, 85]` | **Pass** |
| T10 | AC-FR06-2 / BR-14 | Functional | Same-gender on | Only same-gender lister | as expected | **Pass** |
| T11 | AC-FR06-3 / D-08 | Functional | Request from a listing; own listing | Lister has the pending roommate request recording the listing; own → 400 | as expected | **Pass** |
| T12 | AC-FR06-4 / BR-21.3 | Functional | 85% lister + lister without roommate fields (listed first) | 85% first; other after it with no score; still requestable | `[[Eighty-five, 85], [No roommate fields, null]]` | **Pass** |
| T13 | Input | EP | budget 999 / "abc"; area "Lahore"; sameGender "maybe" | 400 | 400 ×4 | **Pass** |
| T14 | Access | Negative | Signed out | 401 | 401 | **Pass** |
| T15 | Manual | Manual | Browser: Rooms → Find a room (filters, request) and My listing (create, edit, filled, delete) | Works with inline confirmations | _Pending — human_ | Pending |

Extra (passing): profile required to list; seeker without roommate fields sees listings without scores; listings of a student who blocked me are hidden.

**Run log:**
- 2026-11-23 — `rooms.test.js`: 32/32 after fixing two test-data mistakes (iterations #2–#3).
- 2026-11-23 — Dev server as `mehak.demo` (A.3 searcher) with seeded listings: Farah 90 → Hamza 85 → Omar 68 → Laiba 67 → Rida "n/a" (no cleanliness, last, still listed). Filter 13,000 + H-12 + same gender → Farah, Laiba, Rida.
- Full suite: see per-test report.

**Team verification:** _pending — T15._
