# plan.md — Implementation Plan

| Field | Value |
|---|---|
| Plan version | **v22** |
| Date | 28 November 2026 |
| Stage | Stage 5 — all slices S01–S16 and S18–S35 accepted (HD-41, HD-49); wave-2 test phase done; S17 re-run (Gate 5) and team items left |
| Deadline | 27 November 2026 (final demo & submission) |
| Context | `PRD.md` v1.8 (Appendix D) · `architecture.md` · `AGENTS.md` · `docs/adr/ADR-001..005` · `docs/design/option-lists.md` |
| Previous versions | `evidence/plan-history/plan-v01.md` … `plan-v21.md` |

---

## 1. Product objective

Deliver a responsive website where **verified COMSATS, FAST and NUST students** find compatible friends, study partners and roommates by Match Score, connect safely (contact details only after mutual acceptance; block and report), and organise **Room Listings, Ride Offers (with confirmed completion and ratings) and Shared Expenses** with people they trust. An admin keeps the platform safe (reports, removals, ride disputes, allowed email endings). Scope: PRD v1.8, FR-01 to FR-15 (+ D-20…D-24 added during development).

Success at the demo = the slices below are integrated, their acceptance criteria pass (Gates 1–4 per slice, Gate 5 for the whole product), and the evidence shows how each was built.

## 2. Implementation assumptions and open issues

### 2.1 Settled (human decisions — `evidence/stage2-validate-plan/human-decisions-2026-11-23.md`)
- **Stack/infra:** MERN; MongoDB Atlas (replica set) DB `verified_student_platform`, tests on `verified_student_platform_test`; Gmail SMTP via Nodemailer; app runs on the team laptop for the demo; Git + GitHub (`Aakashijaz786/ise-project`).
- **Libraries:** Mongoose, bcrypt, jsonwebtoken, cookie-parser, Nodemailer, Vite, React Router, Jest, Supertest, fraction library if needed (+ dotenv).
- **OQ-24, OQ-21, OQ-23, removal email** resolved → PRD v1.2 BR-07, BR-11, BR-12, EC-36.
- **Admin** account seeded from `.env`.
- **S01 specifics (HD-23 to HD-25):** development seed also allows `gmail.com` so the team tests with their own inboxes (not in the demo DB); automated tests stub the mail boundary; registration is one form (email + password + confirm) → code → profile creation; Aakash leads S01.
- **Former assumptions now team decisions (HD-26, PRD D-15/D-16):** sign-in = email + password after code verification; 6-digit code valid 10 min, 5 attempts, 60 s resend; email only for code + removal notice; single app instance; project scale.
- **Retention & storage (HD-26, PRD D-19):** immediate hard delete except what the PRD keeps; reports keep reason text only; code fields on Users; seat marks/outcome/rating/challenge/dispute as fields on SeatRequests.

### 2.2 Approved implementation decisions (HD-22, 23 Nov 2026)

All context-review proposals B1–B16, C2 and D1 were approved ("approve all"). Product-facing ones are now **PRD v1.3 Appendix D (D-01 to D-14)**; technical ones are in **architecture.md §14**.

| Review item | Now recorded as | Needed by slice |
|---|---|---|
| B1 gender field · B2 required fields · B14 no photo | PRD D-01, D-02, D-12 | S02 |
| B3/B4 option lists & input limits | PRD D-03, `docs/design/option-lists.md` | S02+ |
| B5/B6 whole-PKR split, payer share paid | PRD D-04, D-05 | S12 |
| B7 UTC storage, PKT display | PRD D-06 | S10 |
| B8 admin seeded, duplicate email refused | PRD D-07, arch §14 | S01 |
| B9 httpOnly cookie session + `cookie-parser` | PRD D-14, arch §14, AGENTS §11 | S01 |
| B10 roommate request records listing | PRD D-08 | S08/S09 |
| B11 unordered-pair pending rule | PRD D-09, arch §14 | S05 |
| B12 mutual seat contact | PRD D-10 | S11 |
| B13 re-registration after self-deletion | PRD D-11 | S13 |
| B15 NFR-01 with 3 users | PRD D-13 | S17 |
| B16 sweep every 60 s | arch §14 | S14 |
| C2 localhost demo | arch §14, README | S01 |
| D1 time windows proved by tests + seeded past rides | this plan §3 (S14–S16) | S14–S16 |

### 2.3 Not built / default behaviour (PRD D-17, D-18; HD-33)
No notification to a blocked student (HD-33). Unblock is now provided (HD-35, D-20). No alternative registration (OQ-01), no appeal (OQ-05), no profile hiding (OQ-06), no payment reminders (OQ-08), no expense-disagreement flag (OQ-09), no suspension (OQ-11), nothing special for unreachable participants (OQ-16). Requests never expire (OQ-03); re-request after rejection allowed (OQ-04); listings never auto-expire (OQ-07). **No open question remains that blocks a slice.**

### 2.4 Wave 2 — open decisions (HD-43, 25 Nov 2026)
The team asked for 15 more features ("build them all", plan first, no code, nothing that breaks the PRD). Each was checked against PRD v1.8, AGENTS.md and the ADRs **before** coding: `evidence/stage2-validate-plan/wave2-feature-review-2026-11-25.md`. Slices that depend on an open question do not start until it is answered.

| Q | Blocks | Question | AI recommendation |
|---|---|---|---|
| Q1 | #13 fuel split | Reverse non-goal **NG4** (no fares/money inside the platform)? | Drop #13 |
| Q2 | S26 | Show no-shows/disputes publicly (changes **BR-24**) or keep BR-24? | Keep BR-24; badges from data already public |
| Q3 | S31 | "Girls only / boys only" listing: label, hide from the other gender, or leave out? | Hide from the other gender, with a label |
| Q4 | S33 | Repeating ride clashes with an existing ride (BR-07): refuse all or skip clashing days? | Skip and list clashing days; max 4 weeks |
| Q5 | S34 | Optional "Best fit" room sort next to the PRD order (FR-06/BR-22 stays default)? | Yes, optional, parts shown, weights in config |
| Q6 | S35 | Group score = lowest pair score or average? | Lowest pair score |
| Q7 | S32 | New collection `savedSearches` owned by Rooms (and one by Rides)? | Yes, both |
| Q8 | all | Build in the order of §3 and cut from the bottom on 26 Nov evening? | Yes |

**Answered (HD-44, 25 Nov):** all eight recommendations accepted — see `evidence/stage2-validate-plan/human-decisions-2026-11-23.md`.

## 3. Vertical slices

Each slice is a user-visible capability built end to end (React screen → REST API → module service → MongoDB → checks). Infrastructure is built **only as far as the current slice needs it** (e.g. the mail boundary arrives in S01, the Notifications module in S05, the Lifecycle coordinator in S06).

Priority: **P1** = core trust + matching (must demo), **P2** = student-life services, **P3** = ride completion/ratings/disputes (most complex; last). Mode: proposed HITL/AFK; confirmed at slice start.

| Order | Slice | Capability (user-visible) | Requirements | Acceptance criteria | Depends on | Pri | Mode (proposed) | Lead | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **S01** Register, verify & sign in | Student registers with a university email, receives a real one-time code, verifies, sets a password, signs in/out; admin signs in | FR-01, BR-01, BR-15 (check), C-03, NFR-03 (auth boundary), EC-01 | AC-FR01-1, AC-FR01-2 + EC-01 checks (wrong/expired code, attempt limit, resend wait) | — | P1 | HITL — security boundary, first slice sets project structure | Aiman Noor | **Accepted & integrated** (23 Nov) |
| 2 | **S02** Create & edit profile (+ photo) | Verified student creates/edits profile, adds an optional photo; university & email fixed; contact details never in ordinary reads | FR-02 (part), BR-02, NFR-03, D-12 (revised, HD-28) | AC-FR02-1, AC-FR02-2; photo checks; NFR-01 timing (informal) | S01 | P1 | AFK — mostly CRUD, low risk | Aiman Noor | **Accepted & integrated** (23 Nov, 3 Revise loops) |
| 3 | **S03** Friend & study-partner matching | Choose friend / study partner, see ranked students with Match Score %, filter by degree & semester | FR-03, BR-20, BR-21, BR-22, NFR-02 | AC-FR03-1, AC-FR03-2, AC-FR03-4, (AC-FR03-6 pattern for these categories) — PRD Appendix A.1/A.2 as automated tests | S02 | P1 | HITL — core algorithm, exact arithmetic | Aiman Noor | **Accepted & integrated** (23 Nov) |
| 4 | **S04** Roommate matching + same-gender limit | Roommate category with same-gender toggle, missing-field handling | FR-03, BR-14, BR-20–22 | AC-FR03-3, AC-FR03-5, AC-FR03-6 — Appendix A.3 | S03 | P1 | AFK (changed from HITL: engine already verified against A.3 in S03) | Aiman Noor | **Accepted & integrated** (23 Nov) |
| 5 | **S05** Connection requests, contact sharing & notifications | Send / withdraw / accept / reject; contacts appear after accept; notification list with clear | FR-04, FR-14 (base), BR-03, BR-04, NFR-03, EC-05 | AC-FR04-1, AC-FR04-2, AC-FR04-3, AC-FR14-1 | S03 | P1 | HITL — Contact Visibility policy + concurrency index | Minal Ali | **Accepted & integrated** (23 Nov, 1 Revise loop) |
| 6 | **S06** Block & report | Block a student (cascade via Lifecycle coordinator); report with reason, reporter anonymous | FR-05, BR-05, BR-13, BR-17 | AC-FR05-1, AC-FR05-2 | S05 | P1 | HITL — first cross-module transaction | Aakash Ijaz | **Accepted & integrated** (23 Nov) |
| 7 | **S07** Admin: reports & email endings | Admin reviews/dismisses reports, removes accounts (email sent, re-registration refused), manages allowed endings | FR-15 (part), BR-15, EC-25, EC-26 | AC-FR15-1 (listing/ride parts re-checked after S13), AC-FR15-2, AC-FR15-3 | S06 | P1 | HITL — role separation, removal cascade | Minal Ali | **Accepted & integrated** (23 Nov) |
| 7b | **S19** Manage connections (added v12) | Blocked list (students I blocked), unblock, block again; remove a Connection per category ("unfriend") | FR-04, FR-05, D-20, D-21 (HD-35) | Unblock restores visibility not Connections; only the blocker unblocks; unfriend hides contact at once; re-request possible | S06, S07 | P1 | HITL — reverses an earlier decision, privacy | Minal Ali | **Accepted & integrated** (23 Nov) |
| 7c | **S20** Matches search + dismissible notices (added v13) | Search matches by name; ✕ to close success notices | FR-03, D-22 (HD-36) | Search narrows results only, never changes scores or reveals hidden students; notices can be closed | S03 | P1 | AFK — small, low risk | Aiman Noor | **Accepted & integrated** (23 Nov) |
| 8 | **S08** Room Listings — manage **+ search + request** (S09 merged in, v14) | Create, edit, update places, mark filled, delete; one active listing | FR-07, BR-06 | AC-FR07-1, AC-FR07-2, AC-FR07-3 **+ AC-FR06-1…4** | S05, S04 | P2 | AFK — CRUD + reuse of the verified engine | Aakash Ijaz | **Accepted & integrated** (23 Nov) |
| 9 | ~~**S09** Room Listing search with Match Score~~ — merged into S08 (v14) | Filter by budget & location, same-gender limit, ordered by roommate score, "Match Score not available" last; send roommate request | FR-06, BR-21.3, BR-22 | AC-FR06-1 … AC-FR06-4 | S04, S08 | P2 | HITL — reuses scoring engine | — | **Merged into S08** (v14) |
| 10 | **S10** Ride Offers: create, edit, cancel, search | Post/edit/cancel ride (no past, no same date+time overlap), search by destination & date, same-gender limit | FR-08, FR-09, BR-07, BR-09, BR-18 | AC-FR08-1, AC-FR09-1, AC-FR09-2 | S02 | P2 | AFK — CRUD + overlap index (built with S11) | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 11 | **S11** Seat Requests | Request seat, owner accepts/rejects (sees no-show count), last-seat race, rider cancels; contacts shared | FR-10, BR-08, BR-18, EC-15, EC-16 | AC-FR10-1, AC-FR10-2, AC-FR10-3, AC-FR08-2 | S10, S05 (policy) | P2 | HITL — atomic seat allocation | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 12 | **S12** Shared Expenses | Record expense with connected students (equal/custom), view who owes what, payer marks paid, edit/delete while unpaid | FR-12, FR-13, BR-10 | AC-FR12-1, AC-FR12-2, AC-FR12-3, AC-FR13-1, AC-FR13-2 | S05 | P2 | AFK — clear rules | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 13 | **S13** Delete account (full cascade) | Student deletes account; everything removed except Shared Expenses ("Deleted student"); admin removal uses the same cascade | FR-02 (delete), BR-12, BR-16, EC-03, EC-25 | AC-FR02-3; re-check AC-FR15-1 | S06–S12 | P2 | HITL — largest transaction | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 14 | **S14** Ride completion & no-shows | After departure both confirm; 48 h window; outcomes per BR-23 table; no-show count; reminders via settle + sweep | FR-11 (part), BR-19, BR-23, BR-24, EC-30–33, EC-36 | AC-FR11-2, AC-FR11-3, AC-FR11-4, AC-FR11-6, AC-FR11-7 — Appendix B | S11 | P3 | HITL — state machine + time (S14–S16 built together) | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 15 | **S15** Ratings & correction | Rate owner 1–5 within 7 days of completion; one correction within 24 h; "New – n ratings" / average | FR-11 (ratings), BR-25, BR-26, EC-18, EC-34 | AC-FR11-1, AC-FR11-5, AC-FR11-9 | S14 | P3 | HITL — boundary times | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 16 | **S16** Ride disputes & rating challenges | Disputed seats and rating challenges go to admin; admin decides; both notified | FR-11, FR-15, BR-27, EC-35 | AC-FR11-8, AC-FR15-4, AC-FR15-5 | S15, S07 | P3 | HITL | Aakash Ijaz | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 17 | **S18** UI design pass | Make the interface visually attractive and attention-grabbing (colours, hero/landing, cards, icons, empty states, consistent components) across all built screens, keeping 360 px + laptop support | NFR-01, NFR-04, client feedback on usability | No behaviour change: full regression suite still passes; screens reviewed by the team | S01–S16 (built screens) | P2 | HITL — the team reviews the look | Minal Ali | **Accepted & integrated** (25 Nov, batch review HD-41) (added v05 from S01 review) |
| 17b | **S21** Pagination (added v16, HD-39) | Long result lists split into pages of 10 with large page numbers; search results paged on the server after ranking, personal lists paged in the client | FR-03, FR-06, FR-09, NFR-02, D-23 | Ranking unchanged across pages; bad page → 400; past the end → last page; "Showing 1–10 of N" | S03, S08, S10 | P2 | AFK — presentation, ranking untouched | Minal Ali | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 17c | **S22** Admin overview (added v16, HD-40) | Admin Overview (platform totals) and Students tab (search, per-student counts) | FR-15, D-24 | Counts only (no who-with-whom, no contact details, no rater/reporter identity); student → 403 | S07, S12, S16 | P2 | HITL — two new count-only dependency arrows | Minal Ali | **Accepted & integrated** (25 Nov, batch review HD-41) |
| 20 | **S23** Landing page (wave 2, #1) | Signed-out visitors see what the platform is, the 3 universities, how it works and the safety promise | NFR-04, D-25 (proposed) | Static page; no public API or live numbers; 360 px + laptop | S01 | W2 | AFK | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| 21 | **S24** "Why this match" breakdown (#2) | Each match / listing card shows per-field bars from the engine | FR-03, FR-06, BR-20, D-26 (proposed) | Bars come from the server's exact contributions; client computes nothing; totals unchanged | S03, S08 | W2 | HITL — touches the engine response | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| 22 | **S25** Profile strength + tips (#7) | Ring + "add X to unlock Y" from the server's readiness | FR-02, BR-21, D-27 (proposed) | Missing fields named per category by the server | S02 | W2 | AFK | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| 23 | **S26** Trust badges (#3 + safe parts of #15) | Verified-university, member-since, ride rating (BR-25) and completed-rides badges | FR-02, FR-11, BR-24, BR-25, D-28 (proposed) | No public no-show count (BR-24) unless Q2 changes it | S14–S16 | W2 | HITL — privacy | Minal Ali | **Accepted & integrated** (25 Nov, HD-49) |
| 24 | **S27** Settle-up per person (#4) | "You owe Ali PKR 1,500 across 3 bills" summary | FR-13, BR-10, BR-16, D-29 (proposed) | Server-side net per person; "Deleted student" grouped; marking paid unchanged | S12 | W2 | AFK | Minal Ali | **Accepted & integrated** (25 Nov, HD-49) |
| 25 | **S28** Home dashboard (#6) | One screen: strength ring, requests, next ride, money, top matches, notices | FR-02–FR-14 (display), D-30 (proposed) | Client composes existing endpoints; no new server module | S25, S27 | W2 | AFK | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| 26 | **S29** UI feel: toasts, skeletons, transitions (#5) | Premium feel on every screen | NFR-04 | No new library; reduced motion respected; full regression | S23–S28 | W2 | HITL — team reviews the look | Minal Ali | **Accepted & integrated** (25 Nov, HD-49) |
| 27 | **S30** Admin charts (#10) | SVG charts on the admin Overview: per university, per category, sign-ups per day | FR-15, HD-40, D-31 (proposed) | Counts only; no chart library; admin only | S22 | W2 | AFK | Minal Ali | **Accepted & integrated** (25 Nov, HD-49) |
| 28 | **S31** Room listing details + filters (#8) | Amenity chips and filters; optional girls/boys-only | FR-06, FR-07, BR-14, D-32 (proposed) | Options in central configuration; gender rule per Q3 | S08 | W2 | AFK | Minal Ali | **Accepted & integrated** (25 Nov, HD-49) |
| 29 | **S32** Saved searches + alerts (#14) | "Tell me when a room/ride like this appears" → in-app alert | FR-06, FR-09, FR-14, BR-12, D-33 (proposed) | Alert written in the create transaction; once per item per search; removed on account deletion | S31, S10 | W2 | HITL — new collections + cascade | Aakash Ijaz | **Accepted & integrated** (25 Nov, HD-49) |
| 30 | **S33** Return trip + recurring commute (#9) | Offer the return ride in one click; repeat a ride on chosen weekdays | FR-08, BR-07, D-34 (proposed) | Each day a separate Ride Offer guarded by the BR-07 index; clash rule per Q4 | S10 | W2 | HITL — transactions | Aakash Ijaz | **Accepted & integrated** (25 Nov, HD-49) |
| 31 | **S34** "Best fit" room sort (#11) | Optional sort combining Match Score, budget fit and move-in closeness | FR-06, BR-22, D-35 (proposed) | Default order unchanged; computed in the engine; parts shown; weights in config | S31 | W2 | HITL — scoring rule | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| 32 | **S35** Group roommate matching (#12) | Suggested trios whose every pair is compatible | FR-03, BR-14, BR-21, D-36 (proposed) | Pairs scored by the engine; every pair visible to each other (policy); score per Q6 | S04 | W2 | HITL — algorithm + privacy | Aiman Noor | **Accepted & integrated** (25 Nov, HD-49) |
| — | ~~#13 Ride fuel-cost split~~ | — | Conflicts with NG4 and EC-19 | — | — | — | — | — | **Dropped** (Q1, HD-44: NG4 stays) |
| 18 | **S17** Final validation & demo readiness | Seed demo data, end-to-end run of main flows, NFR-02 timings (10 runs), NFR-04 (360 px & 1366×768), NFR-01 with 3 users, CCP metrics | NFR-01–04, Gate 5 | All ACs re-run; Gate 5 | all | — | HITL | Aakash Ijaz | Checks done 25 Nov (`evidence/final-validation/`); **re-run after wave 2** (full suite, NFR-02, 360 px of new screens); Gate 5 sign-off pending |

Lead = the member who owns the slice in the team's agreed work division (reassigned 28 Nov 2026 in plan v22; earlier versions show Aakash Ijaz provisionally, HD-42).

### 3.1 Dependency sketch
```
S01 → S02 → S03 → S04 ─────────────┐
              └→ S05 → S06 → S07   ├→ S09
                  ├→ S08 ──────────┘
                  ├→ S12
        S02 → S10 → S11 (+S05) → S14 → S15 → S16 (+S07)
        S06…S12 → S13 ;  S01–S16 → S18 (UI pass) → S21 (paging) → S22 (admin overview) → S17
  wave 2: S23 → S24 → S25 → S26 → S27 → S28 (dashboard: needs S25, S27) → S29 (polish) → S30
          → S31 (room details) → S32 (saved searches) → S33 (recurring rides) → S34 (best fit, needs S31) → S35 → S17 re-run
```

### 3.2 Timeline (target, revised as reality changes)
| Day | Target |
|---|---|
| Sun 23 Nov | Stage 2 complete (v02); S01 started |
| Mon 24 Nov | S01–S05 (P1 core) |
| Tue 25 Nov | S06–S07, S08–S10 |
| Wed 26 Nov | S11–S13, S14–S16 (P3, as far as time allows), S18 UI pass |
| Thu 27 Nov | S17 final validation, report, demo |

**Wave 2 (v17):** 25 Nov — answers to Q1–Q8, S23–S28; 26 Nov — S29–S35 in order; **26 Nov evening: scope cut** of anything not passing its gates; 27 Nov morning — S17 re-run, Gate 5, rehearsal.

**Actual:** Stage 2 and S01–S08, S19, S20 on 23 Nov; S10–S16, S18 built on 23 Nov (HD-37/HD-38), test phase + S21, S22 on 23 Nov; batch review 24–25 Nov (all Accept, HD-41); S17 + final documents 25 Nov. No slice was cut.

**Scope-cut rule:** if a P3 slice cannot pass its gates by Wed 26 Nov evening, it is removed from the demo scope via a recorded plan version (with reason), never left half-working.

## 4. Definition of Done (per slice)
1. Gate 1 recorded before coding (scope, requirement links, ACs).
2. Implemented on branch `slice/Sxx-…` by the AI agent under the chosen mode.
3. Gate 2: the slice's ACs + relevant negative/EP/BVA checks pass, results recorded in `evidence/slices/Sxx-…/tests.md`.
4. Gate 3: AGENTS.md §13 self-check passes (dependency table, no unapproved libs, no client-side rules, no open item silently resolved).
5. Gate 4: full regression suite passes.
6. Human decision (Accept / Revise / Reject) recorded with reason.
7. Merged to `main`; Workflow Evidence Log row completed.
8. `plan.md` status updated; new version saved if sequencing/scope/decisions changed.

## 5. Supporting artefacts (Stage 3, generated just in time)
| Artefact | When | Location |
|---|---|---|
| Option lists & input limits | Stage 2 (done, proposed) | `docs/design/option-lists.md` |
| API contract per slice | At slice start | `docs/design/api.md` (grows per slice) |
| Data model / indexes | At slice start | `docs/design/data-model.md` |
| UI wireframes (team may review) | S01/S02 start, then per new screen | `docs/design/wireframes.md` |
| Test ideas per slice | Step 3 of each loop | `evidence/slices/Sxx-…/tests.md` |

## 6. Slice status summary
| Status | Slices |
|---|---|
| Accepted & integrated | S01–S08 (S09 merged), S10–S16, S18–S22 |
| In progress | S17 re-run after wave 2; Gate 5 sign-off (team) |
| Accepted & integrated (wave 2) | S23–S35 (HD-49) |
| Cut | #13 fuel split (NG4, HD-44) |

## 7. Change history
| Version | Date | Change | Trigger |
|---|---|---|---|
| v22 | 28 Nov 2026 | Slice ownership (Lead column, workflow evidence log, slice records, final report, contribution log) reassigned to Aiman Noor, Minal Ali and Aakash Ijaz according to the team's agreed work division; no scope change. | HD-42 |
| v21 | 25 Nov 2026 | S23 landing page loops 5–8 (intro scene, pinned hero, campus rail, per-section scroll effects; no new libraries) accepted (HD-50). Wave-2 regression 368/368, NFR-02 12/12 after wave 2. | HD-50 |
| v20 | 25 Nov 2026 | **Wave 2 accepted (HD-49)** after the test phase: `server/tests/wave2.test.js` (27 tests for S24–S35, 27/27 after one test-data fix); S23 accepted after 4 revise loops (HD-46…HD-48: professional page, real campus photos, honest marketing). Full regression and S17 re-run recorded in `evidence/test-runs/` and `evidence/final-validation/`. | HD-49 |
| v19 | 25 Nov 2026 | **Wave 2 built:** S23–S35 implemented in plan order in fast mode (client build + API/browser smoke per slice, one combined record each), PRD v1.9 D-25…D-36, AGENTS/architecture ownership for the two saved-search collections (HD-44 Q7). Defects found during smoke runs and fixed: S26 unknown student id returned 200; S32 JSON boolean refused by the reused parser; **S31 regression** (pre-S31 listings hidden from search) found in S34; S28 client used the browser clock (AGENTS §13) → server `departed` flag. Next: test phase, batch review, S17 re-run. | Wave 2 build complete |
| v18 | 25 Nov 2026 | **Fast mode for wave 2 (HD-45):** waiting for full test runs (~21 min each on Atlas) was the main delay. While building S23–S35: client build + quick smoke check only, one combined slice record, each slice merged to main as "built — awaiting batch review". After all wave-2 slices: test phase (new automated tests for S23–S35, one full suite run) and the human batch review, before S17 re-run and the demo. Same trade-off as HD-37/HD-38. | HD-45 |
| v17 | 25 Nov 2026 | **Wave 2 planned (not started):** the team asked for 15 more features (HD-43). Gate 1 review of each against PRD/AGENTS/ADRs (`evidence/stage2-validate-plan/wave2-feature-review-2026-11-25.md`): 13 slices S23–S35 added; #13 fuel split blocked by NG4; #15 merged into S26; 8 open decisions Q1–Q8 (§2.4), all answered the same day with the recommendations (HD-44). PRD entries D-25…D-36 proposed, written only when each slice starts. Scope-cut rule applies on 26 Nov evening. | HD-43 |
| v16 | 25 Nov 2026 | Batch review done: S10–S16, S18, S21, S22 **Accepted** with no Revise items (HD-41). S21 (pagination, HD-39) and S22 (admin overview, HD-40) added to the table; PRD v1.8 D-23/D-24. Recorded that S10+S11 and S14–S16 were each built on one branch (same seat state machine). Slice leads recorded provisionally as Aakash (HD-42). Stage → 5; S17 started. | Human batch review, HD-41, HD-42 |
| v15 | 23 Nov 2026 | S08 and S20 Accepted. **Testing deferred** to a test phase before S17 because a full suite run takes ~8 min (HD-37). Remaining slices built back to back and reviewed in one batch by the human (HD-38); each merged as "built — awaiting batch review". S10 + S11 (rides) built together. | Human decisions HD-37, HD-38 |
| v14 | 23 Nov 2026 | **S09 merged into S08**: AC-FR07-1 and AC-FR07-2 can only be demonstrated through search, so building management without search would leave the slice untestable end to end; one vertical slice "list, manage, search and request a room" is smaller overall and fully demoable. S20 built, awaiting review. | AI proposal at S08 Gate 1 (time + testability) |
| v13 | 23 Nov 2026 | S07 and S19 Accepted (P1 core complete). Follow-up requests in review → new slice **S20** (search matches by name, ✕ on notices; HD-36, PRD v1.7 D-22). | S07/S19 human review |
| v12 | 23 Nov 2026 | Scope change during S07 review (HD-35): new slice **S19 Manage connections** — Blocked list, unblock/re-block (reverses HD-33), remove a Connection. PRD v1.6 D-20/D-21. Inserted before S08 because it completes the trust/safety core (G3). Two new coordinator uses approved by the human. | Human request in S07 review |
| v11 | 23 Nov 2026 | S06 Accepted on first review. Scope decisions: no unblock, no block notification (HD-33). Process: remaining slices go straight from Gate 1 to build; human review kept at step 7 (HD-34). S07 next. | S06 human review, HD-33, HD-34 |
| v10 | 23 Nov 2026 | S05 Accepted after one Revise loop (empty error box, leftover emoji, chat question → WhatsApp intro message, HD-32). In-app chat explicitly kept out of scope (NG3). S06 next. | S05 human review |
| v09 | 23 Nov 2026 | S04 Accepted on first review; mode changed HITL → AFK at slice start because the engine had already passed A.3. Matching (FR-03) complete. S05 next. | S04 human review |
| v08 | 23 Nov 2026 | S03 Accepted & integrated on first review (dark theme HD-30 delivered with it). S04 next; the engine already passes PRD A.3, so S04 is mainly the roommate category + same-gender limit. | S03 human review |
| v07 | 23 Nov 2026 | S02 Accepted & integrated after three Revise loops (edit bug, photo + palette, remove-photo link). S03 next. | S02 human review loop 4 |
| v06 | 23 Nov 2026 | S02 review: scope change — optional profile photo added (HD-28, reverses D-12; PRD v1.5); professional design system brought forward into S02 (HD-29), so S18 shrinks to final polish. S02 now in loop 3. | S02 human review loops 1–2 |
| v05 | 23 Nov 2026 | S01 Accepted & integrated (real Gmail test passed). Human review feedback "UI should be attention-grabbing, do it after the slices" → new slice **S18 UI design pass** before S17. S02 next. | S01 human review |
| v04 | 23 Nov 2026 | All remaining open items settled "for ease of development" (HD-26): former assumptions confirmed, deferred OQs fixed as not-built/defaults, retention and storage forms decided (PRD v1.4 D-15..D-19). §2.1 and §2.3 rewritten. Slices unchanged. | HD-26 |
| v03 | 23 Nov 2026 | S01 prepared: lead = Aakash (HD-24), dev-only `gmail.com` ending and stubbed mail in tests (HD-23), one-form registration flow (HD-25); S01 status Ready. Pre-coding consistency pass fixed stale [Open]/v1.1 references in architecture.md, AGENTS.md, ADRs. | HD-23..HD-25, validation pass |
| v02 | 23 Nov 2026 | All review proposals approved (HD-22): §2.2 converted from "Proposed" to "Approved" with pointers to PRD v1.3 Appendix D and architecture.md §14; cookie-parser added to libraries; stage set to ready for S01. Slices, order and priorities unchanged. | Team approval "approve all" |
| v01 | 23 Nov 2026 | First plan: objective, settled/proposed/deferred assumptions, 17 vertical slices with priorities, dependencies, ACs, modes, timeline, DoD | Stage 2 review + human decisions HD-01..HD-19 |
