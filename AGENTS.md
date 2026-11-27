# AGENTS.md

**Project:** Verified Student Platform for Compatibility Matching and Student-Life Services
**Audience:** AI coding agents working on this repository
**Based on:** `PRD.md` v1.8 (see Appendix D for D4 implementation decisions D-01…D-24), `architecture.md`, ADR-001 to ADR-005 in `docs/adr/` (all Accepted), `docs/ASR_Analysis.md` (D3, 11 November 2026; updated 23 November 2026 for D4 Stage 2 decisions)

This file tells you what the team has already decided and where you must not improvise. It summarises the approved architecture and does not replace it. If this file and a source document differ, the source document wins; tell a human.

**Golden rule:** if a task conflicts with the PRD or an Accepted ADR, or needs a decision the documents do not make, **stop and ask**. Never choose silently.

---

## 1. Project Overview

- **Purpose:** a website where verified students of COMSATS, FAST and NUST (Islamabad campuses) find compatible friends, study partners and roommates by Match Score, and organise Room Listings, Ride Offers and Shared Expenses with people they can trust.
- **Users:**
  - **Verified Student:** registered with an official university email and entered the correct one-time code. Seeker, lister, rider, Ride Offer owner and payer are *roles in a flow*, not account types.
  - **Admin:** one role. Reviews and dismisses Reports, removes accounts, resolves Ride Disputes, manages allowed email endings.
- **Stack (MERN):** MongoDB, Express.js, React.js, Node.js.
- **Delivery:** a website only, working on a 360 px phone and a laptop of 1366×768 or larger, in the latest Chrome.

## 2. Reference Documents

| Document | Use it for |
|---|---|
| `PRD.md` v1.8 | **Product requirements:** FR, NFR, BR, edge cases, acceptance criteria, glossary, constraints. Appendix A (Match Score examples) and Appendix B (ride walk-throughs) are test data. |
| `architecture.md` | **Approved architecture:** modules, levels, boundaries, data ownership, and every `[Open]` / `[Assumption]` item (Section 13). |
| `ADR-001` to `ADR-005` | **Accepted decisions** behind `architecture.md`: style and client (001), persistence and ownership (002), authentication and visibility (003), dependencies, transactions and notifications (004), matching and time processing (005). |
| `ASR_Analysis.md` | **Why** the architecture looks this way (ASR-01 to ASR-11, DRV-01 to DRV-06). Section 8 is a review checklist. |
| `Architectural_Decisions.md` | Supporting history only, **not available in this repository** (HD-17). The ADRs win anyway. |
| `plan.md` | **Current implementation plan:** vertical slices, order, status, open issues. Work only on the slice you are given. |
| `evidence/stage2-validate-plan/human-decisions-*.md` | Team decisions (HD-xx) that resolved open items. Cite them when relevant. |

**Conflict rules**

- Product behaviour: **the PRD wins.** Architecture: **the Accepted ADRs win** (`architecture.md` summarises them). `Architectural_Decisions.md` loses to both.
- Known example: `Architectural_Decisions.md` lists the Contact Visibility policy at Level 1. ADR-004 and `architecture.md` put it at **Level 0**. Follow ADR-004.
- If the PRD and an ADR seem to conflict, or two sources disagree, **do not pick one silently.** Flag it: name the documents and sections, say what you would propose, and wait for a human.
- If the documents are silent, that is also a question for a human, not permission to invent.

## 3. Approved Architecture

- **Backend:** a **modular monolith**: one Node.js/Express application, one deployable, in-process calls between modules (ADR-001).
- **Inside each module:** layered: route/controller → service → data access. This is internal organisation, not a separate deployment style.
- **Frontend:** **one React single-page app**, the only client, talking to Express over **HTTPS, HTTP/JSON (REST)**. It presents data and collects input. It holds no business rules.
- **Database:** **MongoDB Atlas** (a replica set, so transactions work), database `verified_student_platform`; tests use `verified_student_platform_test`. Connection string only from `.env` (`MONGO_URL`), never hard-coded or committed.
- **External service:** only an email service, reached through one mail boundary.
- **Do not introduce** microservices, server-rendered pages, a native app, a separate mobile API, a second data store, or any other architecture or deployment style without team approval.
- Boundaries are enforced by convention and review, not by the network. **You are part of the enforcement.**

## 4. Module Responsibilities and Data Ownership

### 4.1 The nine feature modules

| Module | Level | Responsibility | Owns |
|---|---|---|---|
| Authentication | 1 | Registration, verification codes, user accounts, allowed email endings, removed emails, sign-in | Users, verification codes, allowed email endings, removed emails |
| Profiles | 1 | Student profiles and contact details | Profiles |
| Notifications | 1 | Store, serve and clear in-app notifications | Notifications |
| Connections (incl. blocking) | 2 | Connection Requests, Connections, Blocks | ConnectionRequests, Connections, Blocks |
| Matching | 2 | Match Scores and ranked candidate search, computed on request | No collections |
| Rooms | 3 | Room Listings, search, management, saved room searches + alerts (HD-44 Q7) | RoomListings, RoomSavedSearches |
| Rides | 3 | Ride Offers, Seat Requests, seat allocation, completion, no-shows, ratings, disputes, saved ride searches + alerts (HD-44 Q7) | RideOffers, SeatRequests, ratings and rating challenges, ride disputes, RideSavedSearches |
| Shared Expenses | 3 | Expense records, splits, paid status | SharedExpenses |
| Administration | 4 | Reports, report review, admin functions | Reports |

Whether an item listed as "own collection or embedded" (verification codes, ratings, disputes) is a separate collection or embedded fields is an implementation detail. **Ownership is already fixed.**

### 4.2 Ownership rules

- **Every collection has exactly one owning module.** Only that module reads or writes it.
- **No direct cross-module collection access.** Never import another module's model, schema, repository or collection handle.
- A module reads or changes another module's data **only through that module's service interface**, and only where the dependency table allows it.
- Allowed email endings and removed emails belong to **Authentication**, not Administration.
- Reporter identity (Reports) and rider identity (ratings) are stored but must never reach student-facing responses.
- Account deletion keeps Shared Expenses (participants resolve to a "Deleted student" state) and the removed-email list. Everything else the PRD lists is deleted (BR-12, BR-15, BR-16).

### 4.3 Permitted dependencies (the only ones)

`A → B` means A may import and call B's service interface. B must not import A.

| Level | Component | May depend on |
|---|---|---|
| 0 | Contact Visibility policy | none (provider interfaces only) |
| 1 | Authentication | Mail boundary |
| 1 | Profiles | Policy |
| 1 | Notifications | none |
| 2 | Connections | Authentication, Policy, Notifications |
| 2 | Matching | Profiles, Policy |
| 3 | Rooms | Matching, Connections, Profiles, Policy, Notifications |
| 3 | Rides | Profiles, Policy, Notifications |
| 3 | Shared Expenses | Connections, Notifications |
| 4 | Administration | Authentication, Profiles, Rooms, Rides, Notifications; **count-only** Connections and Shared Expenses (admin overview, HD-40) |
| 5 | Lifecycle coordinator | All of the above |

- Dependencies point **only to a lower level**, only as listed. No cycles.
- A new arrow, or any dependency on the same or a higher level, is an architectural change that **needs human approval**.
- Easy mistakes: Connections does **not** depend on Profiles; Shared Expenses and Administration do **not** call the policy; Authentication does **not** depend on Administration; Notifications depends on nothing.
- Rooms → Connections rests on PRD D-08 (a roommate request records its originating listing).

## 5. Cross-Cutting Components

### 5.1 Contact Visibility policy (Level 0)

- One authoritative place that decides: may viewer A see student B's **profile**? B's **contact details**? Plus a **bulk filter** for search results (needed for NFR-02).
- Owns no data. Imports no feature module.
- It defines **two provider interfaces**, implemented by the owning modules and registered at application start-up (composition root):
  - a **block provider**, implemented by Connections;
  - a **contact-access provider**, implemented by Connections (accepted Connection) and Rides (accepted, non-cancelled Seat Request).
- Callers: Profiles, Matching, Connections, Rooms, Rides. Administration reads with admin authority and bypasses student visibility.
- Visibility is evaluated **at read time**, so revocation is immediate. **Blocking only writes a Block record. No module edits profile data to hide it.**
- The documents fix these responsibilities, **not method names or signatures** (`architecture.md` §5.2). Names in ADR-004 are descriptive. Do not treat any name you choose as approved.

### 5.2 Lifecycle coordinator (Level 5)

- Handles exactly three use cases: **block**, **delete account**, **admin remove account**.
- It serves those three HTTP endpoints itself and enforces their resource authorization (a student acts only on their own account; removal requires the admin role).
- It **only orchestrates.** Each consequence is implemented **once**, in the owning module's interface, and the coordinator calls it. No module-specific business logic goes in the coordinator.
- It starts the transaction for these use cases.
- **No feature module calls it.** Do not give it further use cases without approval.

### 5.3 Shared infrastructure

Any module may use these four: **mail boundary** (all email, stubbable in tests), **central configuration** (named values), **injectable clock** (the source of "now" for time rules), and **transaction helper** (creates the transaction context). The central authentication middleware sits at the Express entry point.

## 6. Authentication and Authorization

- **One central authentication middleware** at the Express entry point authenticates every protected route and distinguishes a verified student from an admin (ADR-003). Do not replace it with per-module checks. Do not add public routes beyond those required by the PRD without human approval.
- **Only verified students** reach student features. Unverified users and anyone not signed in must not.
- **Admin-only functionality stays admin-only.** Admin routes are separate and tested separately.
- The middleware does not decide resource permissions. **The owning module enforces them:**
  - only owners edit their Room Listings and Ride Offers;
  - only the payer changes Shared Expense paid status;
  - the coordinator enforces its own endpoints (Section 5.2).
- **Never expose the university email or contact details through ordinary profile responses.** Contact details (phone or WhatsApp) appear only through the policy, only for an accepted Connection or accepted, non-cancelled Seat Request. The university email is never shown to other students.
- **Role-specific views are built on the server.** The owner's view of a rating omits the rider's name. The reported student never receives the reporter's identity. The average rating appears only after three ratings. Never rely on the UI to hide fields.
- Allowed email endings are **runtime data** edited by the admin through Authentication, never hard-coded. Removed emails persist and block re-registration (BR-15).
- Controls: input validation, HTTPS, restricted queries, secure credential storage; verification codes stored hashed and expiring.
- Team decision (PRD D-15): sign-in is email + password after one-time-code verification (OQ-14). Code values (10 minutes, 5 wrong attempts, 60 seconds before resend; OQ-12) live in central configuration. These are team decisions, **not client-confirmed requirements.** No third-party identity provider (OAuth).

## 7. Matching Rules

- **One shared, pure scoring engine** in Matching: no HTTP, UI or storage dependency. It serves candidate search (FR-03) and Room Listing search (FR-06).
- Follow **PRD BR-20, BR-21 and BR-22 exactly.** Do not change category weights, similarity rules, missing-data handling, rounding or tie-breaking. Read the PRD text itself, not a summary.
- Formula (ADR-005): `Σ(wᵢ·mᵢ) / Σwᵢ × 100`, with each similarity `mᵢ` in **[0, 1]** (not a percentage). With BR-20's weights this equals BR-20's result.
- **Exact arithmetic** (exact fractions or at least four decimals), then **half-up** rounding (67.5 → 68). Do not round with plain floating point.
- The engine returns **more than the rounded score:** unrounded per-field contributions and what BR-22 needs for tie-breaking.
- Missing data follows BR-21: no partial scores, candidates lacking a field are not listed, a searcher lacking one sees no results, and Room Listings stay visible as "Match Score not available", ordered last.
- **Never duplicate scoring logic** in controllers, other modules or the React app. The frontend only displays results.
- **Scores are calculated on request** from current profile data and are **not stored or cached.**
- Pre-filter before scoring (degree, semester, same-gender limit, completeness) and load candidates in **one query**, never one per candidate.
- Matching reads profiles through the Profiles interface, filters through the policy's bulk filter, and never modifies profiles.
- Weights, similarity parameters and option lists live in central configuration, with the values the PRD fixes. Rounding and the BR-22 tie-break order are fixed rules, not configuration.
- PRD Appendix A is the automated test data for the engine.

## 8. Transactions and Data Integrity

- **The component that owns the use case starts the transaction.** Single-module use cases: the owning module's service. Multi-module use cases (block, delete account, admin removal): the Lifecycle coordinator.
- Use the shared **transaction helper.** Every module interface that **writes** accepts the transaction context. A participant **never starts, commits or aborts** a transaction it was given. If any participant fails, the whole unit rolls back.
- Changes that must commit or fail together (ADR-004):

| Use case | Together |
|---|---|
| Accept a Seat Request | Request accepted; available seats reduced; if last seat, other pending requests cancelled; notifications written |
| Cancel a seat / ride | Seat or all requests cancelled; seats freed; contact access ends; notifications written |
| Mark a Room Listing filled | Listing status; pending roommate requests cancelled; notifications written |
| Block | Block record; pending requests cancelled; Connections removed; upcoming accepted seats between the two cancelled; notifications written (Shared Expenses unchanged) |
| Delete account / admin removal | Profile, requests, listings, rides, Connections removed; upcoming seats cancelled; expenses marked "Deleted student"; user disabled; removed email recorded (admin removal); notifications written |

- The Block and Delete rows will change once **OQ-24** is settled. Do not extend them yourself.
- Only sending email happens after commit.
- **Enforce invariants where the data lives,** not only in application checks (ADR-002):
  - unique/partial indexes: one pending request per pair per category (BR-03); one active Room Listing per student (BR-06);
  - an **atomic conditional update** for seat allocation, so two simultaneous acceptances cannot take the last seat (BR-08). If an accepted-seat counter exists, update it in the same transaction as the Seat Request and guard capacity atomically;
  - the Ride Offer overlap rule (BR-07): overlap = same owner, same departure date and time, active offers; guard = **partial unique index** on (owner, departure) (HD-03).
- **Only Rides** may change seat counts, Seat Request status and seat outcomes. No other module, including Administration and the coordinator, does so directly.
- Shared Expense participants are references that can resolve to "Deleted student", not copies of profile data.

## 9. Notifications and External Services

- Raise every in-app notification through the **Notifications module's interface.** No module writes its own notification records.
- **Write required notifications inside the transaction that causes them.** Do not "raise after commit and retry".
- **Pull model only:** notifications are shown at the student's next sign-in. They hold references plus a text snapshot, so the client can show "no longer available".
- **Do not introduce** push notifications, WebSockets, a message broker or any real-time channel. In-process events are allowed only for work that can safely be lost (e.g. logging). Nothing the PRD requires may depend on them.
- **All email goes through the mail boundary.** No module calls an email library directly.
  - One-time code email: sent synchronously; failure is handled by the resend flow.
  - Team decision (OQ-15, PRD D-16): email is used only for the code and the account-removal notice. Everything else is in-app.
  - Account-removal email: send once after the removal transaction commits; log a failure; no retry or pending-email record (HD-13).
  - Provider: Gmail SMTP via Nodemailer, credentials only from `.env` (HD-07). Tests stub the mail boundary.

## 10. Ride Lifecycle

- The **seat state machine and the shared "settle" function live in Rides.** Nothing else changes seat state. Admin dispute decisions are applied through Rides' interface.
- Behaviour follows PRD BR-19 and BR-23 to BR-27, with Appendix B as the test walk-throughs.
- **Hybrid processing (ADR-005):**
  - **lazy settling:** call settle whenever a seat, ride, rating or the admin queue is read or changed;
  - a **periodic sweep** inside the Node app calls the same function for seats with passed deadlines and writes due notifications;
  - a **catch-up sweep runs at start-up.**
- Transitions are **idempotent and conditional** ("move from X to Y only if still in X"). Time-triggered notifications are written in the same transaction as the state flag, with a unique index per seat and notification type, so running settle twice changes nothing.
- Use the **injectable clock** for every time rule, so exact boundaries (48 h, 24 h, 7 days, "exactly at the limit is accepted") are testable. Outcomes use stored timestamps, so late processing gives the same result.
- The sweep uses a **native Node timer.** **Do not add a scheduler library.**
- `[Assumption]` a **single application instance.** Do not add multi-instance support or a lease/claim mechanism.
- The sweep needs an always-on Node process: the app runs on the team laptop for the demo (HD-08). Do not assume a platform feature.
- **OQ-24 is resolved** (PRD v1.2 BR-11, BR-12, EC-36): a block after departure changes no seat state, only contact visibility; deletion/removal ends the student's open departed seats as Not completed, keeps ratings they gave (shown as "Deleted student"), and a deleted owner receives no new ratings.
- **Ride Offer overlap (BR-07):** same departure date and time only; guard = partial unique index on (owner, departure) for active offers. Past departures are refused; no upper limit (HD-03, HD-12).

## 11. Technology and Scope Restrictions

- **Do not add** frameworks, libraries, databases, external services or infrastructure that the documents do not approve. This includes a second database, cache, search engine, message broker, scheduler library, third-party identity provider, and any real-time or push service.
- **Approved libraries (HD-06, 23 Nov 2026):** Mongoose, bcrypt, a JWT library (`jsonwebtoken`), Nodemailer, Vite, React, React Router, Jest, Supertest, and a fraction library for exact Match Score arithmetic if needed. `dotenv` for loading `.env` is treated as part of this setup. `cookie-parser` approved 23 Nov 2026 (HD-22, session cookie). **Anything else** (UI kits, validation libraries, CORS, cookie parsing, date libraries, etc.) must be proposed with a one-line justification and approved first.
- **Excluded features. Do not build or scaffold:** payments, fares or money transfers; in-app messaging; location tracking; ride tracking or verification of a ride; native or mobile apps (and any separate mobile API); societies hub; study circles or shared notes; official or paid drivers; universities other than COMSATS, FAST and NUST.
- A Shared Expense is a **record only.** No money moves through the platform.
- **Do not hard-code** values that belong elsewhere:
  - **Central configuration (named values):** category weights, similarity parameters, option lists, the 48 h confirmation window, 24 h reminder and correction periods, the 7-day rating window, the three-rating minimum, verification-code values.
  - **Runtime data:** allowed university email endings (admin-edited).
  - **Fixed rules, implemented consistently, not configurable:** half-up rounding, the BR-22 tie-break order, the 1 to 5 star scale, the three categories, one rating per ride.
- No magic numbers in logic. Do not invent requirements the PRD lacks (uptime, scalability targets, accessibility, audit logging).

## 12. Handling Unresolved Questions

Respect every item below. **Never present an assumption as a confirmed client requirement, never invent an answer to an open item, and never "fix" one while implementing something else.**

| Status | Item |
|---|---|
| Decided | **OQ-10 / OQ-18** retention: PRD D-19 (hard delete; reports keep reason text only) |
| Decided | Storage form: code fields on Users; marks, outcome, rating, challenge, dispute as fields on SeatRequests (HD-26) |
| Team decision | **OQ-13** scale: hundreds to a few thousand students, tens of concurrent users |
| Team decision | **OQ-14** sign-in: email + password after one-time-code verification |
| Team decision | **OQ-12** code values: 10 minutes, 5 attempts, 60 seconds |
| Team decision | **OQ-15** email only for the code and the removal notice |
| Decided | A roommate Connection Request records its originating Room Listing (PRD D-08) |
| `[Assumption]` | Single application instance |

- All other PRD open questions are settled in PRD Appendix D (D-15 to D-19) as "not provided" or a stated default behaviour. Implement exactly that default and nothing more (e.g. no request expiry, no listing expiry, no reminders).
- When your work touches an open item: build only what the PRD and ADRs settle, keep the unresolved point isolated, mark it clearly (e.g. a comment citing the ID), and **tell the human.**
- **Ask for human approval before any decision that affects approved boundaries or an ADR,** for example: a new module or collection owner; a new dependency arrow or a same/higher-level dependency; a new coordinator use case; a change to transaction ownership; a new dependency, technology, service or hosting-specific feature; multi-instance deployment.
- How to ask: state the decision needed, why, the options, and which documents it touches. Then wait.

## 13. Development Guidelines

- Keep code **modular and layered** as in Section 3. Controllers handle HTTP only. Business rules live in services. Data access stays inside the owning module.
- **Business rules stay on the backend.** The React app must not decide visibility, compute scores, apply time rules or work out seat availability. Any such logic in the client is a defect.
- Prefer **clear, maintainable, testable** code. Keep it as simple as the requirements allow (DRV-01). Avoid speculative abstractions and extra dependencies.
- **Do not modify** the PRD, `architecture.md`, the ADRs or this file without explicit team approval. If a document looks wrong or incomplete, flag it.
- The documents fix **ownership and call direction, not signatures.** Route paths, function names, schema fields and folder layout are not decided. When you choose them, label them proposals and keep them consistent. Do not describe them as approved.
- Make it testable: PRD Appendix A (scoring) and Appendix B (rides) are the primary test data; stub the mail boundary; use the injectable clock; test the policy without the UI; test the central middleware and admin routes thoroughly.
- Keep performance in view (NFR-02: match results within 3 s, profiles and confirmations within 2 s): pre-filter, one query for candidates, no per-record lookups.
- Every PRD feature must work at 360 px and at laptop width (NFR-04).

**Self-check before you finish a task** (from `ASR_Analysis.md` §8). Stop and fix or flag if any is true:

- Authentication checks are repeated per feature, or allowed email endings are hard-coded.
- A profile response includes contact details or the university email by default.
- Scoring appears outside the engine, uses floating-point rounding, or is stored.
- Code touches another module's collection, adds an import against the dependency table, or creates a cycle.
- A check-then-write on seats, listings or requests has no transaction or data-level guard.
- A module writes its own notifications, uses an event for a required effect, or sends email directly.
- Time logic sits in the UI, reads the system clock directly, or is not idempotent.
- A new library, service, payment, chat, tracking or push component appeared.
- An open item was quietly resolved, or an assumption was written as a requirement.

## 14. D4 Workflow Rules (added 23 November 2026)

- **One vertical slice at a time,** as listed in `plan.md`. Never build several slices or the whole product in one task. A slice goes end to end (UI → API → service → data → checks) for one user-visible capability.
- Load only the context the slice needs (its PRD sections, the ADRs it touches, prior code it extends).
- **Branch per slice:** `slice/Sxx-<short-name>`; merge to `main` only after the human Accept decision.
- Run the slice's checks and the regression suite before reporting. Report actual results, including failures. "It works" without test output is not acceptable.
- Never mark a slice Accepted; only a human does (Gate 1–4, see `finalprojectrequirement.md` §7).
- Record evidence as you go in `evidence/slices/Sxx-<name>/` (prompts, iterations, tests); keep revised or rejected output.
- When a decision changes `plan.md`, save the previous meaningful version to `evidence/plan-history/plan-vNN.md` first. Log every change to PRD/architecture/ADRs/AGENTS/README in `evidence/adr-and-context-changes/context-change-log.md`.
- Secrets live only in `.env` (git-ignored). Never print, log, commit or copy them into evidence.
