# Slice S03 — Friend & study-partner matching

| Field | Value |
|---|---|
| Slice ID | S03 |
| Requirement(s) | FR-03 (friend + study partner), BR-20, BR-21, BR-22, BR-02, NFR-02, NFR-03, EC-04, EC-27, EC-28, EC-29 |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| Other contributors | — |
| plan.md version at start | v07 |
| plan.md version at end | v08 |
| Git branch | `slice/S03-matching` |
| Status | **Accepted & integrated** (23 Nov 2026, first review) |

---

## Step 1 — Select slice
Next in plan order (P1). Depends on S02 (profiles, accepted). It is the product's core differentiator (G2) and the most algorithmic requirement (ASR-03). The roommate category and the same-gender limit follow in S04 using the same engine.

## Step 2 — Load context
- **PRD:** FR-03, §11.3 (flow, EC-04, EC-27, EC-28, EC-29), BR-20 (weights, similarity rules, half-up rounding, exact arithmetic, symmetry), BR-21 (missing data), BR-22 (tie-break), AC-FR03-1, AC-FR03-2, AC-FR03-4, AC-FR03-6 (pattern), Appendix A.1 and A.2 (test data), NFR-02, NFR-03.
- **architecture.md:** §5.2 + §6.10 (Contact Visibility policy, Level 0, provider interfaces), §6.5 (Matching, Level 2: depends on Profiles + Policy; owns no data; scores not stored), §9.5 (engine design), §6.12 dependency table.
- **ADRs:** ADR-005 Part A (compute on request, pure engine, exact arithmetic, pre-filter, one query), ADR-003 (policy; contact never in ordinary reads), ADR-004 (dependency levels, provider registration).
- **AGENTS.md:** §5.1, §7, §13 self-check.
- **Prior code:** `modules/profiles` (S02: `categoryCompleteness`, own view), `modules/auth` (session user), design system (S02).
- **Supporting artefacts:** `docs/design/option-lists.md`; S03 sections of `data-model.md`, `api.md`, `wireframes.md`.

### Design decisions for this slice (AI proposals, flagged for review)
1. **Contact Visibility policy is created now** (`server/src/policy/`, Level 0). It owns no data, imports no module, and exposes `canViewProfile`, `canViewContact` and a bulk `filterVisible`. Block and contact providers are registered later by Connections (S05/S06) and Rides (S11). Until then every verified student may see every other student's *profile* (never contact details).
2. **Registration date for tie-break step 4 (BR-22).** Matching (Level 2) may not import Authentication, so the profile stores `registeredAt`, copied once from the signed-in account (like the university). Profiles created before this slice fall back to the account id's creation time.
3. **Exact arithmetic without a library:** a small pure rational-number helper (numerator/denominator integers) inside Matching. Scores are compared and rounded half-up exactly; no floating point in the decision.
4. **One query:** Matching asks Profiles for all candidates that are complete for the category and match the filters in a single query, then scores in memory.
5. **Opening a profile (FR-03 step 6):** a public profile view (no contact details, no email) at `/students/:userId`, guarded by the policy; a missing/removed profile shows "This profile is no longer available" (EC-04). The photo of another student is served through the same check.
6. **Demo data script** (`npm run seed:demo`, development database only) creates the PRD Appendix A students as verified accounts with profiles, so the human can try matching in the browser.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR03-4 | Friend: searcher + Appendix A.1 students → Daniyal 86%, Hira 70%, Sana 50%, Bilal 40%, Kamran 40%, Bilal above Kamran (BR-22). |
| AC-FR03-1 | Study partner: searcher + Appendix A.2 students → Usman 100%, Mariam 85%, Rayan 85%, Ali 80%, Sara 50%, Mariam above Rayan (BR-22). |
| AC-FR03-2 | Filtering by degree and semester shows only students with that degree and semester. |
| AC-FR03-6 pattern (BR-21.1) | A searcher missing a field of the chosen category sees no results or scores and is told which fields to complete. |
| S03-5 (BR-21.2) | A candidate missing a field of the category is not listed (never shown as 0%). |
| S03-6 (BR-20) | Score is symmetric, a whole percent, half-up rounded from an exact value; filters never change scores. |
| S03-7 (NFR-03) | Results and opened profiles never contain contact numbers or university emails; only signed-in students can search. |
| S03-8 (EC-04) | Opening a profile that no longer exists shows "This profile is no longer available". |

Planned checks: `tests.md`.

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (friend + study partner search, filters, open a profile; roommate + same-gender = S04; connect button = S05)
- [x] Linked requirement(s)
- [x] Acceptance criteria (with PRD worked examples as test data)
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL.** Reason: core algorithm with exact rules, the first use of the Contact Visibility policy (a security component), and two architecture decisions above that the human should see before coding.

## Step 5 — AI implementation
Human go-ahead 23 Nov 2026 with the design points approved (HD-31) and a dark-theme request (HD-30). Prompts `prompts.md` P1–P2; iterations `iterations.md` (5).

Built:
- **server:** `policy/contactVisibility.js` (Level 0); `modules/matching/` (`engine/rational.js`, `engine/similarity.js`, `engine/scoring.js`, `matching.service.js`, `index.js`); Profiles additions (`registeredAt`, public profile + photo via the policy, `findMatchCandidates`, `getProfileForMatching`, `missingFields`); weights + similarity parameters in `config.matching`; composition root wires policy → Profiles → Matching; `scripts/seedDemo.js`.
- **client:** dark design system; `pages/matches/` (MatchesPage, MatchCard), `pages/students/StudentProfilePage.jsx`, shared `components/ProfileHeader.jsx`; Matches link.
- **docs:** S03 sections in `data-model.md`, `api.md`, `wireframes.md`.

## Step 6 — Checks
Automated **117/117** (30 new). NFR-02: all 10 timed searches ≈ 0.22 s (limit 3 s). Dev-server smoke test reproduces A.1. Manual T17 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR03-1, AC-FR03-4 (PRD worked examples, exact)  - [x] AC-FR03-2 filters  - [x] BR-21 missing data both sides  - [x] BR-22 tie-break  - [x] negative/EP cases (bad category, filters, access)
Result: **PASS** (T17 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Policy (L0) imports no module (grep); providers registered, not imported
- [x] Matching (L2) imports only its engine, shared errors and config; reaches profiles only through the injected Profiles interface (grep)
- [x] Profile model not used outside `modules/profiles` in `src` (grep); the dev seed script is tooling, outside the modules
- [x] Scores computed on request, never stored; one candidate query; bulk visibility filter
- [x] No floating point in score decisions (grep: no `Math.round`/`toFixed`/`parseFloat` in matching); weights in config
- [x] No contact number or email in any matching or public-profile response (T11)
- [x] No new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01 and S02 tests still pass (87). My profile now uses the shared header; dark theme applied to all earlier screens.
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Tried matching in the browser on demo data and the new dark theme: "accept move to next now". |

Unnecessary functionality? None: roommate tab is visible but disabled until S04. Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S03-matching` merged into `main` and pushed (git log "Merge slice S03").

## Step 9 — Context updates
- `plan.md` v07 → **v08**: S03 Accepted; S04 next.
- Decisions HD-30 (dark theme), HD-31 (S03 design points) recorded; design docs updated (data model, API, wireframes).
- No ADR change. The Contact Visibility policy now exists as described in ADR-003/004; Connections (S05) will register the first real providers.
