# Slice S04 — Roommate matching + same-gender limit

| Field | Value |
|---|---|
| Slice ID | S04 |
| Requirement(s) | FR-03 (roommate category), BR-14 (same-gender limit), BR-20/21/22 (roommate rules), PRD D-01 (gender) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| Other contributors | — |
| plan.md version at start | v08 |
| plan.md version at end | v09 |
| Git branch | `slice/S04-roommate-matching` |
| Status | **Accepted & integrated** (23 Nov 2026, first review) |

---

## Step 1 — Select slice
Next in plan order (last P1 matching slice). Depends on S03 (accepted). The engine already reproduces PRD A.3 in a unit test, so this slice is mainly: enabling the roommate category end to end, the same-gender limit (BR-14, first use; reused later by Room Listings S09 and Ride Offers S10), and roommate details on the card.

## Step 2 — Load context
- **PRD:** FR-03, BR-14, BR-20 (roommate weights/similarities), BR-21, BR-22 (roommate field order), AC-FR03-3, AC-FR03-5, AC-FR03-6, Appendix A.3, D-01 (gender).
- **architecture.md:** §6.5 Matching, §9.5 (pre-filter same-gender before scoring; filters never change scores).
- **ADRs:** ADR-005 Part A.
- **Prior code:** `modules/matching` (S03), Profiles `findMatchCandidates`, MatchesPage/MatchCard.

**Design notes:**
- The same-gender limit is a **filter applied in the candidate query** (pre-filter, ADR-005); it never changes a score (BR-20).
- It is only allowed for the roommate category here (FR-03: "for roommates"); sending it with friend / study partner is refused with a clear message rather than silently ignored.
- The candidate's gender is used for filtering only and is **not** shown in results (privacy; not needed for the decision).

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR03-5 | Roommate: A.3 searcher + 6 students → Farah 90, Hamza 85, Nida 68, Omar 68, Laiba 67; Nida above Omar although Omar registered earlier; Rida (no cleanliness) not listed. |
| AC-FR03-3 | Same-gender limit on → only students of the searcher's gender are listed. |
| AC-FR03-6 | Searcher missing any roommate field → no results or scores; asked to complete the missing fields. |
| S04-4 (BR-20) | Turning the limit on or off never changes anyone's score. |
| S04-5 | The limit is refused for friend / study-partner searches; invalid values refused. |

Planned checks: `tests.md`.

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (roommate category + same-gender toggle + roommate details on cards)
- [x] Linked requirement(s)
- [x] Acceptance criteria (with PRD A.3 data)
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**AFK (delegated).** Reason: the risky part (the scoring engine) is already verified against A.3; this slice reuses it with a filter and UI. Low uncertainty. The human reviews the result.

## Step 5 — AI implementation
Human go-ahead ("ok"). AFK. Prompts `prompts.md` P1–P2; iterations `iterations.md` (3).
- **server:** `config.matching.enabledCategories` + `sameGenderCategories`; `matching.service` parses/validates `sameGender`, passes the searcher's gender as a pre-filter, returns roommate details; Profiles `findMatchCandidates` gains the gender filter.
- **client:** Roommates tab enabled, "Same gender only" toggle (roommate tab only), roommate detail pills on cards.
- **demo data:** A.3 students (searcher `mehak.demo@nu.edu.pk`).

## Step 6 — Checks
Automated **125/125**. Smoke test on dev DB reproduces A.3 with and without the limit. Manual T08 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR03-5 (A.3 exact, incl. 67.5 tie and missing field)  - [x] AC-FR03-3  - [x] AC-FR03-6  - [x] scores unchanged by the limit  - [x] EP on misuse
Result: **PASS** (T08 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Matching still imports only engine/config/shared (grep); the filter goes through the Profiles interface
- [x] Same-gender is a pre-filter, never part of scoring (BR-20); gender never returned to the client
- [x] No new library; values in config
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01–S03 tests pass (one S03 case intentionally retired, iterations #3).
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Tried the Roommates tab and the same-gender switch with the A.3 demo data: "best now proceed further". |

Unnecessary functionality? None. Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S04-roommate-matching` merged into `main` and pushed (git log "Merge slice S04").

## Step 9 — Context updates
- `plan.md` v08 → **v09**: S04 Accepted; all matching (FR-03) complete; S05 next.
- API + wireframe docs updated for roommate search. No ADR change.
