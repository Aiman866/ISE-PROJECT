# Final Project Report — Verified Student Platform

**Course:** SE-1001 Introduction to Software Engineering · **Deliverable:** D4 (final product) · **Date:** 25 November 2026 (ownership and contribution sections updated 28 November 2026)
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606) · **Client:** Samia Ali
**Repository:** github.com/Aiman866/ISE-PROJECT · **Context:** `PRD.md` v1.8, `architecture.md`, `AGENTS.md`, ADR-001…005, `plan.md` v22

---

## 1. Product in one paragraph

A responsive website where **verified students of COMSATS, FAST and NUST (Islamabad)** find compatible friends, study partners and roommates ranked by an exact **Match Score**, connect safely (contact details only after mutual acceptance; block, unblock and report), and organise **Room Listings, Ride Offers (with confirmed completion, no-shows, ratings and disputes) and Shared Expenses** with people they trust. One admin keeps the platform safe (reports, account removal, ride disputes, allowed email endings, platform overview).

## 2. Implemented scope

All 15 functional requirements are implemented and were accepted by the team slice by slice. Nothing promised in `plan.md` was cut.

| FR | Capability | Slice(s) | Status |
|---|---|---|---|
| FR-01 | Register with a university email, one-time code, sign in | S01 | Accepted |
| FR-02 | Create/edit profile (+ optional photo), delete account | S02, S13 | Accepted |
| FR-03 | Friend / study-partner / roommate matching with Match Score, filters, name search, same-gender limit | S03, S04, S20, S21 | Accepted |
| FR-04 | Connection Requests, contact sharing, remove a Connection | S05, S19 | Accepted |
| FR-05 | Block (with cascade), Blocked list, unblock, report | S06, S19 | Accepted |
| FR-06 / FR-07 | Room Listing search ordered by Match Score; manage one active listing | S08 (S09 merged in) | Accepted |
| FR-08 / FR-09 / FR-10 | Ride Offers, ride search, Seat Requests with last-seat safety | S10 + S11 | Accepted |
| FR-11 | Ride completion, no-shows, ratings, corrections, rating challenges | S14–S16 | Accepted |
| FR-12 / FR-13 | Shared Expenses (equal/custom split), paid status | S12 | Accepted |
| FR-14 | In-app notifications (pull model) | S05 + every later slice | Accepted |
| FR-15 | Admin: reports, removal, email endings, ride disputes, overview | S07, S16, S22 | Accepted |
| — | UI polish, pagination | S18, S21 | Accepted |

**Wave 2 (S23–S35, requested by the team on 25 Nov, HD-43/44; accepted HD-49)** — every item checked against the PRD and AGENTS.md before coding (`evidence/stage2-validate-plan/wave2-feature-review-2026-11-25.md`), each recorded as a PRD Appendix D entry (D-25…D-36):

| Slice | Feature | PRD |
|---|---|---|
| S23 | Professional landing page: real campus photos (Wikimedia Commons, credited), honest marketing sections, a pinned intro that opens into the hero, a horizontal campus rail and a scroll-scrubbed effect per section — all without new libraries | D-25 |
| S24 | "Why this match?" per-field breakdown from the engine | D-26 |
| S25 | Profile strength ring and tips | D-27 |
| S26 | Trust badges (verified university, member since, BR-25 rating, completed rides — never no-shows) | D-28 |
| S27 | Settle-up per person | D-29 |
| S28 | Home dashboard | D-30 |
| S29 | Toasts, skeleton loaders, page transitions | — |
| S30 | Admin charts (counts only) | D-31 |
| S31 | Room amenities and girls-/boys-only listings | D-32 |
| S32 | Saved searches with in-app alerts (two new collections, HD-44 Q7) | D-33 |
| S33 | Return trip and repeating rides | D-34 |
| S34 | Optional "Best fit" room order (Match Score 70 % + budget 20 % + move-in 10 %) | D-35 |
| S35 | Suggested roommate groups of three (group = weakest pair) | D-36 |

Dropped on purpose: a ride fuel-cost split (conflicts with non-goal NG4 "no fares", HD-44 Q1).

Scope additions requested by the team during reviews (each recorded as a human decision and a plan version): profile photo (HD-28), Blocked list/unblock/unfriend (HD-35, S19), name search (HD-36, S20), pagination (HD-39, S21), admin overview (HD-40, S22). Explicitly kept out: in-app chat (HD-32, non-goal NG3), payments, tracking, push notifications.

## 3. Architecture and implementation summary

- **Style (ADR-001):** a **modular monolith** — one Node.js/Express application, one React SPA, one MongoDB Atlas database. Nine feature modules (Authentication, Profiles, Notifications, Connections, Matching, Rooms, Rides, Shared Expenses, Administration), each layered route → service → data access, each the **only owner** of its collections (ADR-002).
- **Dependency levels (ADR-004):** modules call only lower-level modules through their public `index.js`; the composition root (`server/src/app.js`) wires everything. Two cross-cutting parts:
  - **Contact Visibility policy (Level 0):** one place that decides who may see a profile or contact details; evaluated at read time, so a block or cancellation takes effect immediately. Connections and Rides plug in as providers, so the policy imports no feature module.
  - **Lifecycle coordinator (Level 5):** orchestrates block, unblock, delete account and admin removal in **one MongoDB transaction** across modules.
- **Matching (ADR-005):** a pure scoring engine with exact rational arithmetic and half-up rounding (PRD BR-20–BR-22); scores are computed on request, never stored. The same engine ranks roommate matches and Room Listings.
- **Time rules (ADR-005):** an injectable clock, lazy "settle" on every read/change of a seat, plus a 60-second sweep and a catch-up sweep at start-up — idempotent conditional transitions, so late processing gives the same outcome.
- **Data-level invariants:** partial unique indexes (one pending request per pair and category, one active listing, no two rides at the same departure) and an atomic conditional update for the last seat.
- **Security:** one central authentication middleware (httpOnly JWT cookie), role-specific views built on the server (rater and reporter identity never reach students), bcrypt for passwords, hashed and expiring codes, secrets only in `.env`.
- **Size:** ~9,900 lines of JS/JSX in `server/src` and `client/src`; 19 Jest suites.

## 4. How we worked (AI-native workflow)

- **Stage 2:** the AI reviewed PRD, architecture, AGENTS and ADRs → 16 gaps, 5 ambiguities, 4 demo risks (`evidence/stage2-validate-plan/context-review-2026-11-23.md`); the team resolved them (HD-01…HD-27) before any code.
- **Plan:** `plan.md` went through **22 versions** (`evidence/plan-history/plan-v01.md` … `plan-v21.md` + live v22), each with a recorded trigger (scope change, merge of S09 into S08, deferred testing, batch review).
- **Stage 4 loop:** every slice has a record with the 9 steps and Gates 1–4 (`evidence/slices/Sxx-*/slice-record.md`), its own branch, and a merge commit. Modes were chosen per slice (HITL for security, matching and transactions; AFK for CRUD and UI).
- **Revised / rejected AI output (examples):**
  - S02 went through **3 Revise loops** (an edit bug the tests had missed, the "AI-looking" palette replaced, a link removed).
  - S05 Revise: an empty error box and a silent emoji-edit failure found by the human.
  - The test phase found a **real defect** in S16 (an admin dispute decision before any settle returned 409); fixed with a regression test.
  - S22: the AI **stopped and asked** before adding new dependency arrows (AGENTS §12) instead of choosing silently.
  - S17: the 360 px check found that the Rooms/Rides filters overflowed the screen; fixed and re-checked (section 5.3).
- **AI conversation evidence:** the real Claude Code transcripts were exported (`server/scripts/exportSessions.js`, secrets redacted) to `evidence/ai-sessions/`; every slice folder has a `prompts.md` quoting the human prompts verbatim with timestamps.
- **Stage 3 artefacts:** `docs/design/api.md`, `data-model.md`, `wireframes.md` grew with the slices; the S17 consistency check found they stopped at S06 and brought them up to S22 from the implemented code.
  - S17 traceability check: 17 acceptance criteria for FR-08 … FR-12 were only partly covered and AC-FR11-7 not at all → a new acceptance test file now runs each as the PRD words it (section 5.5).
- **Wave 2 process:** plan first, no code (HD-43) → Gate 1 review of all 15 requested features, 8 open questions answered by the team (HD-44) → fast mode (HD-45: build + smoke per slice, tests afterwards) → test phase (27 new tests) → batch Accept (HD-49). Defects found by the smoke runs and the test phase: an unknown student id returned 200 (S26), a JSON boolean refused by a reused parser (S32), pre-S31 room listings hidden from search (S31 regression, found in S34), a time rule in the browser (S28), and a page-fade transform that broke every fixed-position element (S29, found in S23). The landing page went through 8 human Revise loops (HD-46…HD-48, HD-50); a request for six new 3D libraries was blocked by the AI tool's safety check and built without new libraries instead.
- **Process changes we chose consciously:** HD-37 deferred automated tests for S10–S16 to a test phase because a full Atlas run took ~8–24 min; HD-38 replaced per-slice human review with one batch review. The cost: defects were found later (S16 bug). The test phase then added 80 tests before acceptance.

## 5. Validation (Gate 5)

Details and raw output: `evidence/final-validation/gate5-final-check.md`.

### 5.1 Automated tests
Full regression suite on the Atlas test database, run in band, after wave 2: **368 passed, 0 failed, 368 total (19 suites, 1,500 s)** — `evidence/test-runs/2026-11-25-full-suite-wave2.md`. Before wave 2: 341 passed, 0 failed, 341 total (18 suites, 1,259 s) — `evidence/test-runs/2026-11-25-full-suite-S17-final.md` (the earlier S17 run, before the acceptance tests were added, was 324/324). The suites cover every FR's acceptance criteria, PRD Appendix A (Match Score) exactly, the Appendix B ride walk-throughs with a fake clock, negative cases, EP and BVA (password length, code attempts, rent/places limits, rating stars, 48 h / 24 h / 7-day boundaries), concurrency races (last seat, one pending request, one active listing) and transaction rollback.

### 5.2 NFR-02 performance (10 runs each, running app, demo data)
| Operation | Median | Max | Limit | Result |
|---|---|---|---|---|
| Matches (friend / study partner / roommate) | 289–295 ms | 872 ms | 3 s | Pass 10/10 |
| Room Listing search | 720 ms | 2,290 ms | 3 s | Pass 10/10 |
| Ride Offer search | 786 ms | 805 ms | 3 s | Pass 10/10 |
| Own profile / Connections / Notifications | 144–146 ms | 159 ms | 2 s | Pass 10/10 |
| Another student's profile | 431 ms | 448 ms | 2 s | Pass 10/10 |
| Confirm: send seat request | 444 ms | 775 ms | 2 s | Pass 10/10 |
| Confirm: accept seat (transaction) | 684 ms | 699 ms | 2 s | Pass 10/10 |
| Confirm: cancel accepted seat (transaction) | 513 ms | 1,099 ms | 2 s | Pass 10/10 |

The automated suite also times match search against 50 candidates (`matching.api.test.js` T16, all under 3 s). These are API times measured from a script; the click-to-display time in the browser adds rendering on top.

### 5.3 NFR-04 compatibility (360 px and 1366 × 768, Chrome)
Every guest page (sign in, register, verify) and every student page (profile, matches, connections, notifications, rooms, rides, bills) was loaded at both widths and checked for horizontal overflow. **First run: Rooms and Rides overflowed at 360 px** (the two-column filter grid could not shrink below the long "Max rent share (PKR / month)" label), and the listing card squeezed its price next to the score badge. Fixed in S17 (filters stack on phones, card wraps, hint text flows) and re-checked: **no overflow on any page at either width.** Screenshots: `evidence/final-validation/360px-rooms-before-fix.jpg`, `360px-rooms-after-fix.png`.

### 5.4 End-to-end dry run
The four API scenarios in `server/scripts/smoke.js` were run against the running app on the development database: rides (overlap 409, past 400, contact hidden → visible → hidden), expenses (EC-19/20, D-04/05, settled, lock 409), completion (BR-19, ratings, correction, admin queue after 48 h, no-show count, challenge, removal) and delete account (cascade, "Deleted student", notification). All results matched the acceptance criteria. Demo data was then reset with `npm run seed:demo`.

### 5.5 Requirements traceability
`evidence/final-validation/traceability-matrix.md` (generated by `server/scripts/traceability.js`): **all 50 PRD acceptance criteria are named by at least one automated test.** Before S17 this was 33 of 50: the ride and bill rules were tested, but 17 criteria were not run as the PRD words them, and AC-FR11-7 (owner changes "No-show" to "Rode" within 48 h) was not tested at all. `server/tests/acceptance.rides-expenses.test.js` closes that gap (17/17 pass; no product defect found).

## 6. Key challenges

1. **Exact, explainable Match Scores.** Floating-point rounding would turn 67.5 into 67 in some cases; we built a small rational-number helper and verified against PRD Appendix A exactly.
2. **Last-seat race and other check-then-write rules.** Solved at the data layer (conditional update, partial unique indexes), proved with concurrent-request tests.
3. **Cross-module cascades without breaking ownership.** Block, delete and removal touch five modules; the Lifecycle coordinator calls each owner's interface inside one transaction, and each consequence lives in exactly one module.
4. **Time-based rules that must be testable.** 48 h confirmation, 24 h correction, 7-day rating window — injectable clock + idempotent settle, tested at exact boundaries.
5. **Working fast with AI without losing control.** The deadline pushed us to defer tests (HD-37) and batch reviews (HD-38); the deferred test phase caught a real defect, which showed why per-slice testing matters.
6. **Test speed on a shared cloud database.** A full run grew to 8–24 minutes and must run in band; running two suites in parallel once corrupted each other's data (recorded in S21).

## 7. Complex Computing Problem (CCP) analysis

| Element | Our analysis |
|---|---|
| **Problem statement** | Students looking for roommates, study partners and ride shares rely on open WhatsApp/Facebook groups: no proof that someone is a student, contact numbers shared with strangers, no way to compare compatibility, and no record of who paid or who did not show up. A standard CRUD site is not enough because trust (verification, visibility, blocking), fairness (a deterministic, explainable score) and consistency (seats, cascades, time windows) all interact. |
| **Complexity drivers** | (1) Visibility depends on several relationships at once (Connection, accepted seat, block in either direction) and must be revoked instantly. (2) One user action can change five modules (block, delete) and must be all-or-nothing. (3) Concurrent requests compete for the last seat. (4) Ride outcomes depend on two people's marks and on time windows that pass while nobody is using the app. (5) Scores must be exact and reproducible, with BR-21 missing-data rules and BR-22 tie-breaks. |
| **Trade-off** | **Privacy and safety vs convenience:** contact details stay hidden until a Connection or seat is accepted, and in-app chat was rejected (HD-32) — students have one extra step (WhatsApp hand-off with a pre-filled message) but the platform does not store conversations, needs no moderation, and avoids a real-time channel. Second trade-off: **speed vs early defect detection** (HD-37/HD-38): deferring tests let us finish all slices, but the S16 defect was found a day later than it would have been. |
| **Alternative approaches** | (a) **Microservices** — rejected: the seat allocation and the cascades would need distributed transactions; the operational cost does not fit a 3-person team (ADR-001). (b) **Plain layered app with shared collections** — rejected: modules would edit each other's data, which is risky with AI-generated code (ADR-001/004). (c) **Pre-computed, stored scores** — rejected: they go stale whenever a profile changes; computing on request met NFR-02 easily (ADR-005). (d) **A scheduler library or a message broker for ride deadlines** — rejected for a native timer plus lazy settle (ADR-005). Selected: modular monolith with an explicit dependency table and on-request scoring. |
| **System integration** | React SPA → REST over the central auth middleware → module services. Matching reads profiles in one query through Profiles, filters through the policy's bulk filter, scores with the pure engine; Rooms reuses the same engine. Rides and Connections register as providers of the Contact Visibility policy. Notifications are written inside the same transaction as the change that causes them. The coordinator ties five modules into one transaction for block/delete/removal. Email goes only through the mail boundary (Gmail SMTP). |
| **Solution evaluation** | Correctness: 368/368 automated tests pass and all 50 PRD acceptance criteria are traced to tests, including PRD Appendix A scores reproduced exactly and Appendix B walk-throughs. Performance: match results median ≈ 0.29 s against a 3 s limit and confirmations ≤ 1.1 s against 2 s (10/10 runs each). Compatibility: 0 pages with horizontal overflow at 360 px after the S17 fix. Process: 22 plan versions, 12 human Revise loops (S02 ×3, S05 ×1, S23 ×8), plus defects caught by the smoke runs and test phase (section 4). |
| **Scalability & feasibility** | Designed for project scale (hundreds to a few thousand students, tens at once — D-16). Limits: one application instance (the sweep and seat guards assume it), scoring loads candidates per request (fine for thousands, not millions), Atlas free tier latency dominates response time. At larger scale we would add a lease for the sweep or move it to a job runner, pre-filter candidates with indexes per category, cache option lists, and host behind HTTPS with several instances. |
| **Ethical / societal impact** | **Honest marketing:** the landing page uses no fake deadlines, scarcity, user numbers or testimonials; every number on it is true and the setup timer is labelled as an example. **Third-party content:** real campus photos come from Wikimedia Commons under free licences and are credited instead of copying the universities' copyrighted photos into a public repository; one photo labelled "NUST" was rejected because it showed NUST Zimbabwe. **Privacy:** contact details and the university email are never in ordinary profile responses; reporter and rater identities stay hidden; deleted accounts are hard-deleted except what fairness requires (expenses, ratings already given). **Safety:** verified university emails, block/report, ride no-show records, admin removal. **Fairness:** the Match Score is deterministic and explained per category; the same-gender limit is the student's own choice. **Risks we acknowledge:** the Atlas cluster allows any IP (HD-18, protected by the password only); Match Scores could be read as judgements of people, so we show them as compatibility on stated preferences only; the admin overview shows counts only, never who is connected to whom (HD-40). |

## 8. Limitations and known issues

- Wave 2 (S23–S35) was built first and tested afterwards in one batch (HD-45), so its defects were found later than per-slice testing would have found them.
- The admin charts (S30) were not viewed by the AI (it does not use the admin password); the team should look once before the demo.
- **NFR-01 (usability, 3 first-time users within 10 minutes, D-13)** must be timed by the team with three real students before the demo; it cannot be automated.
- The admin pages were not part of the automated 360 px check (it would need the real admin password); the team should check them on a phone.
- NFR-02 times were measured at the API (reads and confirmations); browser rendering adds a little on top. Room search had one slow run (2.3 s, still under 3 s) caused by Atlas latency.
- Single application instance assumed (no multi-instance support).
- The local demo runs on `http://localhost`; a hosted deployment needs HTTPS.
- Atlas network access is open to all IPs (HD-18); after the demo, rotate the Atlas, Gmail and admin credentials.
- A full test run takes 8–24 minutes on Atlas and must run in band (`npm test`).

## 9. Group contribution summary

Slice ownership follows the team's agreed work division. **Aiman Noor:** S01–S04, S20, S23–S25, S28, S34, S35, plus project setup, requirements, design documentation and shared client code. **Minal Ali:** S05, S07, S18, S19, S21, S22, S26, S27, S29–S31, plus architecture decision records and evidence logs. **Aakash Ijaz:** S06, S08, S10–S17, S32, S33, plus the final report, shared server code, scripts and cross-cutting tests. Ownership was first recorded provisionally as Aakash Ijaz (HD-42) and was reassigned on 28 Nov 2026 in `plan.md` (v22), the slice records, `evidence/workflow-evidence-log.md` and `evidence/group-contribution-log.md`. Every member is expected to be able to explain the architecture, the plan history and the main decisions.

## 10. How to run

See `README.md` → *Setup and run*: copy `.env.example` to `.env`, `npm run install:all`, `npm run seed:demo`, `npm start`, open <http://localhost:4000>. Tests: `npm test`.

## 11. Evidence map

| What | Where |
|---|---|
| Plan history | `evidence/plan-history/plan-v01.md` … `plan-v21.md`, live `plan.md` (v22) |
| Workflow Evidence Log | `evidence/workflow-evidence-log.md` |
| Slice records (9 steps, Gates 1–4, decisions) | `evidence/slices/` |
| Human decisions HD-01…HD-50 | `evidence/stage2-validate-plan/human-decisions-2026-11-23.md` |
| Context changes (PRD, architecture, AGENTS) | `evidence/adr-and-context-changes/context-change-log.md` |
| Test runs | `evidence/test-runs/` |
| Gate 5 final check | `evidence/final-validation/` |
| Group Contribution Log | `evidence/group-contribution-log.md` |
| AI conversations (exported, redacted) | `evidence/ai-sessions/` + `evidence/slices/*/prompts.md` |
| Requirements traceability | `evidence/final-validation/traceability-matrix.md` |
| Design artefacts (API, data model, screens) | `docs/design/` |
| Demo guide and expected questions | `docs/demo-guide.md` |
