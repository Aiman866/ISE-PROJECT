# Stage 2 — AI Context Review (23 November 2026)

**Reviewer:** AI agent (Claude Code, Opus 5.5) at the team's request.
**Inputs reviewed:** `PRD.md` v1.1, `architecture.md`, `AGENTS.md`, `docs/ASR_Analysis.md`, ADR-001 to ADR-005 (D3 baseline, unchanged copies kept in `ISE_Deliverable3/`), plus human decisions HD-01 to HD-19 (`human-decisions-2026-11-23.md`).
**Task given:** find gaps, ambiguities, contradictions and missing decisions that would block or mislead implementation, and propose resolutions. The team decides.

**Overall verdict:** the context is strong and internally consistent at the architecture level (dependency table, ownership and transaction rules match across architecture.md, AGENTS.md and the ADRs). The remaining problems are (a) open questions the team has now answered but which are not yet in the documents, (b) product details the PRD never fixes but the code must decide (field limits, money rounding, gender field, timezone), and (c) demo/verification practicalities (time-based rules that span 48 h / 7 days).

Status key: **Resolved-HD** = resolved by a human decision already given · **Proposed** = AI proposal awaiting team approval · **Deferred** = consciously left out of D4 scope, nothing built.

---

## A. Open questions now answered by the team (apply to documents)

| # | Item | Finding | Resolution | Status |
|---|---|---|---|---|
| A1 | OQ-24 block/delete/removal after departure | Blocks ADR-005 seat state machine and ADR-004 Block/Delete rows. | HD-02, HD-10, HD-11: ride record kept; contact hidden at once; block does not stop confirmations/ratings/no-show/disputes; deleted student's unconfirmed seats → Not completed; ratings already given stay, shown as "Deleted student"; deleted owner → no new ratings. Admin removal follows deletion behaviour (EC-25). | Resolved-HD |
| A2 | OQ-21 overlap (BR-07) | Overlap guard mechanism depended on it. | HD-03: overlap = same departure date **and** time for the same owner (active offers only). Enforce with a partial unique index on (owner, departure) for active offers → concurrency-safe. | Resolved-HD |
| A3 | OQ-23 posting window | — | HD-12: past departure refused; no upper limit. | Resolved-HD |
| A4 | Removal-email reliability | ADR-004 open item 1. | HD-13: send once after commit, log failure, no retry. | Resolved-HD |
| A5 | OQ-17 hosting | ADR-001/002/005 prerequisite. | HD-08/HD-18: MongoDB Atlas (replica set by default); app runs locally on the team laptop during the demo (always-on for the sweep while running). | Resolved-HD |
| A6 | Email provider | architecture §8.2. | HD-07: Gmail SMTP via Nodemailer behind the mail boundary. | Resolved-HD |
| A7 | Libraries | AGENTS §11 requires approval. | HD-06: Mongoose, bcrypt, JWT library, Nodemailer, Vite, React Router, Jest, Supertest, fraction library if needed. | Resolved-HD |

## B. Gaps — the code must decide something the PRD does not fix

| # | Gap | Why it blocks / risk | Proposed resolution | Status |
|---|---|---|---|---|
| B1 | **Gender is never listed as a profile field**, but BR-14 (same-gender limit) needs it. AC-FR02-1's field list omits it. | FR-03, FR-06, FR-09 same-gender limit cannot work. | Add **gender** (Female / Male) as a required profile field, not editable after creation? → Proposed: required, editable like other fields (BR-02 only fixes university + email). | Proposed |
| B2 | **Which profile fields are required** for saving a profile vs. only for a category. AC-FR02-1 lists name, university, degree, semester, interests, study habits, availability, contact details; roommate fields are optional (11.2 step 2). | Determines validation and BR-21 completeness. | Required to save: name, gender, degree, semester, contact number. Category fields (interests, availability, study habits, roommate fields) optional at save time; BR-21 decides per category. **Note:** this relaxes AC-FR02-1's list slightly so that BR-21's "incomplete category" cases (AC-FR03-6) are reachable. | Proposed |
| B3 | **Fixed option lists** (A-06): interests, availability slots, study habits, areas, degrees. | Matching cannot run without them. | Supporting artefact `docs/design/option-lists.md` (generated in Stage 3, team approved "do like this"). Values in central configuration. | Proposed (team pre-approved) |
| B4 | **Input limits** not defined: semester range, budget, rent share, seats offered, places available, expense amount, name length, password length. | Needed for validation and BVA tests. | Semester 1–8; budget & rent PKR 1,000–200,000; cleanliness 1–5 (PRD); seats offered 1–6; places available 1–10; expense PKR 1–1,000,000 whole rupees; name 2–60 chars; password ≥ 8 chars; contact = Pakistani mobile `03XXXXXXXXX` (11 digits). All in central configuration. | Proposed |
| B5 | **Equal split rounding** — PKR 1,000 ÷ 3 is not whole. | FR-12 equal split. | Amounts are whole PKR; equal split gives each share `floor(total/n)` and the payer's share absorbs the remainder (others never owe a fraction). | Proposed |
| B6 | **Payer's own share.** AC-FR12-1 splits among "themselves and both Connections" (3 shares) but AC-FR13-2 talks of "two unpaid shares" and settles after the second is paid. | Contradiction unless the payer's own share is not owed. | Payer's own share is shown but counted as paid from creation; "settled" = every non-payer share paid. | Proposed |
| B7 | **Timezone** for departure date/time and windows. | Date filter (FR-09) and "same date and time" overlap. | Store UTC; display and date-filter in Asia/Karachi (PKT). | Proposed |
| B8 | **Admin account creation** — no FR covers how the admin exists. Admin email `i222606@nu.edu.pk` also matches an allowed student ending. | Admin login; possible clash with student registration of the same email. | Admin seeded at start-up from `.env` (ADMIN_EMAIL/ADMIN_PASSWORD). Registration refuses any email that already has an account (student or admin). Admin signs in on the same sign-in page; role decided by the account. | Proposed |
| B9 | **Sign-in token storage** (OQ-14 assumption = email + password, but token transport not decided). | Security vs simplicity — a CCP trade-off. | JWT in an **httpOnly, SameSite=Strict cookie** (not localStorage) to reduce XSS token theft; React served from the same origin (Vite proxy in dev, Express serves the build in demo) so no CORS library is needed. Cookie parsed with the small `cookie-parser` package → **new library, needs approval**. | Proposed (needs library approval) |
| B10 | **Roommate request origin** (architecture §13 item 10). | "Mark listing filled cancels *its* pending requests" (BR-06). | Connection Request has an optional `listingId`; marking filled cancels only pending roommate requests with that listingId. Roommate requests from matching (no listing) are unaffected. | Proposed |
| B11 | **Pending-request uniqueness is per unordered pair** (EC-05 "the other student sees it as an incoming request"). | Index design. | Store a normalised pair key (smaller id first) + category; partial unique index on status = pending. Sending is also refused if a Connection already exists in that category or either side blocked the other. | Proposed |
| B12 | **Mutual contact visibility on an accepted seat.** NFR-03 says "the two students" — AC-FR10-1 only states rider → owner. | Policy rule. | Mutual: rider sees owner's contact and owner sees rider's. | Proposed |
| B13 | **Re-registration after self-deletion** (OQ-10 partly). BR-15 only blocks *removed* emails. | Registration rule. | A self-deleted student may register again with the same email (fresh account). Only admin-removed emails are refused. | Proposed |
| B14 | **Profile photo** (11.2 "Photo is optional"). File upload adds storage infrastructure. | Scope/time. | Not built in D4 (optional in PRD; avoids file storage). | Proposed |
| B15 | **NFR-01 test group** (OQ-22). | Gate 5 needs a pass rule. | 3 first-time users (classmates); pass if all 3 finish within 10 min. | Proposed |
| B16 | **Sweep interval** not set. | ADR-005 sweep. | Every 60 s; value in central configuration. | Proposed |

## C. Ambiguities / minor contradictions

| # | Finding | Proposed handling | Status |
|---|---|---|---|
| C1 | ADR-003 §5 and ADR-004 §3.2 name methods (`filterVisible`, `canViewProfile`) while architecture.md §5.2 says names are not fixed. | Harmless; implementation may use these names and labels them as proposals. | Note only |
| C2 | architecture §7.1 and ADR-003 require HTTPS; the demo runs on `http://localhost`. | HTTPS applies to any hosted deployment; local demo over localhost is acceptable (no traffic leaves the machine except to Atlas/Gmail, which are TLS). Record in README. | Proposed |
| C3 | AGENTS.md says "Do not modify PRD/architecture/ADRs/AGENTS without explicit team approval". | Team approved Stage 2 updates (HD decisions). All edits are logged in `adr-and-context-changes/context-change-log.md`. | Note only |
| C4 | `Architectural_Decisions.md` is referenced by all docs but not available. | Treated as unavailable supporting history (HD-17); ADRs win anyway per AGENTS §2. | Note only |
| C5 | PRD open questions OQ-01, 03, 05, 06, 07, 08, 09, 11, 16 have no answer. | Not built (default behaviour only: requests never expire; listings never auto-expire; no reminders; no disagreement flag; no suspension). OQ-04: a new request after rejection is allowed simply because no rule forbids it (no pending request exists). | Deferred |

## D. Verification / demo risks

| # | Risk | Proposed handling | Status |
|---|---|---|---|
| D1 | Ride completion (48 h), rating window (7 days), correction (24 h) cannot be waited for live. | Verify with automated tests using the **injectable clock** against PRD Appendix B walk-throughs; for the live demo, a seed script creates rides whose departure is already in the past. No "time travel" feature in the product UI. | Proposed |
| D2 | One-time codes need real inboxes for 3+ demo students. | Admin adds `gmail.com` live during the demo (also demonstrates AC-FR15-2). Team pre-approved. | Proposed (team pre-approved) |
| D3 | Scope: 15 FRs / 50 ACs in ~4 days. | Prioritised slices (plan.md) so a demoable product exists after every slice; ride completion/ratings/disputes last. Any cut is recorded as a plan change, not silently dropped. | Proposed |
| D4 | Tests hitting Atlas could pollute demo data. | Tests use a separate database `verified_student_platform_test` on the same cluster (transactions still work, no new library). | Proposed |

---

## Outcome
- A1–A7 applied to the documents now (PRD v1.2, architecture.md, ADR-002/004/005, AGENTS.md), logged in `../adr-and-context-changes/context-change-log.md`.
- B, C2, C5, D items are listed in `plan.md` v01 as **Proposed** and need one team approval pass before Gate 1 of the affected slices. Once approved they move into the PRD/ADRs and plan v02.
