# architecture.md

**Project:** Verified Student Platform for Compatibility Matching and Student-Life Services
**Stack:** MongoDB, Express.js, React.js, Node.js (MERN)
**Deliverable:** 3 – Architectural Context for AI-Assisted Development (CLO-3)
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Date:** 11 November 2026 · **Updated:** 23 November 2026 (D4 Stage 2, team decisions HD-02 to HD-18; see `evidence/adr-and-context-changes/context-change-log.md`)

**Sources:** `PRD.md` v1.8 (product requirements; v1.1 at D3; D4 decisions in Appendix D), `ASR_Analysis.md` (ASRs and drivers), `Architectural_Decisions.md` and `ADR-001` to `ADR-005` (all Accepted).

This document describes the architecture the team has agreed. It introduces no new decisions. Where a point is genuinely unresolved, it is marked **[Open]** or **[Assumption]** and collected in Section 13.

| Label | Meaning |
|---|---|
| **[Assumption]** | A value or fact the PRD does not give. It is a team assumption, not a client requirement. |
| **[Open]** | A question or decision that is still unresolved. |

---

## 1. System Overview

### 1.1 Purpose
The platform is a website where verified students of COMSATS, FAST and NUST (Islamabad campuses) find compatible friends, study partners and roommates, and organise rooms, rides and shared bills with people they can trust (PRD 3.3).

### 1.2 Intended users
- **Verified Students.** Students who registered with an official university email and entered the correct one-time code. "Seeker", "lister", "rider", "Ride Offer owner" and "payer" are roles a Verified Student takes in a flow, not separate account types.
- **Admin.** A single admin role that reviews and dismisses reports, removes accounts, resolves Ride Disputes and manages allowed university email endings (PRD 5.2).

### 1.3 Main capabilities

| Capability | PRD |
|---|---|
| Registration and email verification | FR-01 |
| Profile management and account deletion | FR-02 |
| Compatibility matching by Match Score (friend, study partner, roommate) | FR-03 |
| Connection Requests, Connections, blocking and reporting | FR-04, FR-05 |
| Room Listing search and management | FR-06, FR-07 |
| Ride Offers, Seat Requests, ride completion, no-shows and ratings | FR-08 to FR-11 |
| Shared Expense recording and tracking (record only, no money moves) | FR-12, FR-13 |
| Notifications | FR-14 |
| Admin report and verification management | FR-15 |

### 1.4 Overall structure
The system has three parts:
1. **One React single-page app** that runs in the browser and works on a 360 px phone and a laptop (NFR-04).
2. **One Node.js/Express application** (a modular monolith) that exposes an HTTP/JSON API. It contains nine feature modules, two cross-cutting components (the Contact Visibility policy and the Lifecycle coordinator) and a small amount of shared infrastructure.
3. **One MongoDB database**, where each collection is owned by exactly one module.

Beyond the MongoDB database, the only external service is an **email service**, reached through a single mail boundary. Section 11 shows the structure.

### 1.5 Scope boundary
The platform has no payments, in-app messaging, location or ride tracking, societies or study-circle features, native mobile app, or universities other than COMSATS, FAST and NUST (NG1 to NG7, DRV-03). A Shared Expense is a record only.

---

## 2. Architectural Goals and Drivers

### 2.1 Architectural goals
These goals follow from the priority-H ASRs and the drivers in `ASR_Analysis.md`.

| Goal | Source |
|---|---|
| Only verified students (and the admin) can reach the system, with one enforced boundary | ASR-01 |
| Contact details are shared only through an accepted relationship, and access ends when the relationship ends | ASR-02 |
| Match Scores are deterministic, identical across features and testable against the PRD's worked examples | ASR-03 |
| Contested state changes (last seat, one active listing, one pending request) can never be violated by concurrent requests | ASR-05 |
| Time-driven ride rules produce correct and repeatable results | ASR-06 |
| Cascading actions (block, delete, remove, cancel) stay manageable because each module owns its own data | ASR-07 |
| The structure is the simplest one that meets the ASRs, for a three-person team in one semester | DRV-01 |

### 2.2 Architectural drivers

| ID | Driver | Effect on the architecture |
|---|---|---|
| DRV-01 | Three-person team, one semester (C-02) | Single deployable, no broker, no extra infrastructure without justification |
| DRV-02 | External email delivery (one-time codes, account-removal notice) | One mail boundary that can be stubbed in tests |
| DRV-03 | No payments, messaging, or ride/location verification | These component classes are excluded |
| DRV-04 | Some data is deleted with an account and some survives (Shared Expenses as "Deleted student", removed-email list, reports) | Ownership boundaries must state what survives and in what form |
| DRV-05 | Hosting (OQ-17), decided 23 Nov 2026: Atlas + app on team laptop (HD-08) | No hosting-specific features assumed; both prerequisites met (Atlas is a replica set; the app process runs during the demo) |
| DRV-06 | Fixed universities, campuses and option lists | Small closed domain; no multi-tenancy or internationalisation |

### 2.3 Sizing assumption
**[Team decision, PRD D-16]** The PRD did not answer OQ-13 (concurrent users). For design purposes the team assumes university-project scale: hundreds to a few thousand students and tens of concurrent users, on test data. This is a team estimate, not a client requirement. It underlies the choices to compute Match Scores on request, to run a single application instance, and to use one transaction for account deletion. It should be revisited if the client gives a larger figure.

---

## 3. Architecturally Significant Requirements (ASRs)

The test applied was: *if this were wrong or discovered late, would it force a structural change?* Priority H means a wrong decision is expensive to undo or breaks a core goal. Priorities are the team's judgement. Full detail is in `ASR_Analysis.md`.

| ID | Pri | What it means | Why it is architecturally significant | Architectural concern |
|---|---|---|---|---|
| **ASR-01** Verified-only access boundary | H | Only signed-in Verified Students (and the admin) may use any feature other than registration (FR-01, C-03, BR-01, BR-15, NFR-03). | The product's value is trust. A scattered or missing check exposes all data. It also creates the first external dependency (email). | One enforced authentication boundary; distinct identities (unverified, verified student, admin); allowed email endings as runtime data; removed emails surviving deletion; sign-in method undecided (OQ-14). |
| **ASR-02** Relationship-scoped, revocable contact visibility | H | Contact details are visible only to the two students of an accepted Connection or Seat Request, and stop being visible when it ends. The university email is never shown (NFR-03, BR-04, BR-05). | Visibility depends on a relationship that can change at any time and spans Connections and Seat Requests, so it cannot live in one feature module. | One authoritative place deciding visibility; contact data kept out of ordinary profile reads; revocation at read time; testable without the UI; dependency direction between modules. |
| **ASR-03** Deterministic, shared Match Score engine | H | Scores follow BR-20 to BR-22 exactly: weights, exact arithmetic, half-up rounding, missing-data handling, four-level tie-break. Candidate search and Room Listing search use the same rules. | The core differentiator and the most algorithmic requirement; two copies would diverge; rounding errors break the PRD's examples. | An isolated pure component, one implementation for FR-03 and FR-06; numeric precision strategy; output richer than the rounded score; per-category rules as configuration. |
| **ASR-04** Response-time targets | M | Match results within 3 s; profiles load and requests confirm within 2 s, on test data (NFR-02). | Where scoring and sorting run changes the data model. Load size is undefined (OQ-13). | Compute per request vs precompute; pre-filtering before scoring; no per-candidate queries; explicit sizing assumption; API payload size. |
| **ASR-05** Atomic handling of contested state changes | H | "First saved wins" for the last seat, simultaneous requests, one active listing, no overlapping rides, seats offered ≥ accepted (BR-03, 06, 07, 08, 18; EC-05, 15, 16, 21). | Two valid concurrent requests can break invariants. Correctness depends on the persistence layer. | Data store needs transactions and constraint enforcement; invariants enforced where the data lives; multi-step changes succeed or fail as a unit; one owner for seat counts and statuses. |
| **ASR-06** Time-driven ride lifecycle | H | The 48-hour confirmation window, outcomes, automatic dispute routing, departure and +24 h reminders, the 7-day rating window and the no-show count (FR-11, BR-19, BR-23 to BR-27). | The only part of the product driven by elapsed time rather than requests; the most complex state machine; several clocks per seat. | A time-trigger mechanism that survives downtime; an explicit seat state machine with one owner; injectable clock; idempotent transitions; blocking/deletion after departure settled in PRD v1.2 (OQ-24). |
| **ASR-07** Cascading side effects | H | Block, account deletion, admin removal, listing filled and ride cancellation each change data in several features at once (BR-05, 06, 09, 11, 12; EC-03, 07, 25). | If modules reach into each other's data, the structure collapses. Some data is deleted and some anonymised. | Who orchestrates a cascade; interfaces instead of shared tables; acyclic dependencies; each consequence implemented once, not once per trigger. |
| **ASR-08** Cross-cutting notifications | M | Almost every feature raises notifications; they are shown at next sign-in; the removal email is the one email event (FR-14, BR-23, FR-15, EC-23, EC-24). | Without one interface, coupling grows with each feature. The PRD implies a pull model. | A single raising interface; notification storage and display owned by one module; two channels (in-app, email); references that may later be deleted; no real-time push. |
| **ASR-09** Role-based visibility and anonymity | M | The same record is shown differently to rider, owner, other students and admin: reporter anonymity, owner's rating view without rider name, average only after three ratings (BR-13, BR-25, FR-15). | Anonymity breaks if the UI merely hides fields of a full record. | Role-specific views built on the server; admin separated from student capabilities; reporter and rider identity stored but unreachable from student-facing interfaces. |
| **ASR-10** Responsive web-only delivery | M | One website works on a 360 px phone and a 1366×768 laptop in Chrome, for all 15 FRs (C-01, NG7, NFR-04). | Fixes the client type and excludes a native app and a separate mobile API; responsiveness is structural, not per-screen polish. | One web front end; no duplication of server-side rules (visibility, scoring) in the UI. |
| **ASR-11** Changeable client-set business rules | M | Weights, time windows, thresholds and option lists have already changed once (v1.0 to v1.1) and some are still undefined (BR-20, 23, 25, 26, A-06, Appendix C). | A derived driver (the PRD has no maintainability NFR), but a real one. | Central, named configuration; option lists defined once; a changed value should touch one module; no magic numbers. |

Requirements deliberately **not** classified as ASRs (for example FR-02, FR-07 to FR-09, FR-12, FR-13 as plain CRUD) and the absence of availability, scalability, accessibility and audit requirements in the PRD are recorded in `ASR_Analysis.md` Section 4. No ASRs were invented for them.

---

## 4. Selected Architectural Style and Rationale

**Decision (ADR-001).**
- **Backend:** a **modular monolith**: one Node.js/Express application with enforced module boundaries.
- **Inside each module:** **layered architecture** (route/controller → service → data access). Layering is internal organisation, not a separate deployment style.
- **Frontend:** **one React single-page app** that talks to Express over **HTTP/JSON (REST)**. No native app and no separate mobile API.

### 4.1 Alternatives considered

| Alternative | Verdict | Main reason |
|---|---|---|
| **Modular monolith** | **Selected** | One deployable; in-process calls; one database so multi-step changes can share a transaction (ASR-05); cascades coordinated in-process (ASR-07); fits a three-person team (DRV-01) |
| Microservices | Rejected | Network calls and distributed transactions for seat allocation and cascades; operational cost the scope does not justify; no component needs independent scaling |
| Layered application with no module boundaries | Rejected as a standalone style | Features share everything; cascades become tangled; weak ownership, which is risky with AI-generated code |
| **React SPA + REST API** | **Selected** | Matches MERN; one responsive client (ASR-10); UI separated from rules |
| Server-rendered pages | Not selected | Not what the MERN stack provides |

### 4.2 Rationale
- A single deployable with one database is the simplest structure that makes ASR-05 and ASR-07 achievable. It makes atomicity *easier*, but does not guarantee it: that is provided by explicit transactions and conditional updates (ADR-002, ADR-004).
- Enforced boundaries answer the main weakness of a monolith: each module owns its data and exposes a service interface, and other modules never touch its collections.
- Because rules live on the server, the React app never duplicates visibility, scoring or time logic. Any such logic in the client is a defect.

### 4.3 Consequences
- One deployment unit; simple local setup and demo; in-process calls are traceable and testable.
- Boundaries are enforced by convention and review, not by the network. `AGENTS.md` (next deliverable) must state them as rules.
- No independent scaling, which is acceptable at the assumed scale (Section 2.3).

---

## 5. Major Components / Modules

### 5.1 Feature modules
Nine feature modules make up the backend:

| Module | Purpose | PRD |
|---|---|---|
| Authentication | Registration, verification, user accounts, allowed email endings, removed emails | FR-01, FR-15 |
| Profiles | Student profiles and contact details | FR-02 |
| Matching | Match Score computation and ranked candidate search | FR-03 |
| Connections (including blocking) | Connection Requests, Connections and Blocks | FR-04, FR-05 |
| Rooms | Room Listings, search and management | FR-06, FR-07 |
| Rides | Ride Offers, Seat Requests, completion, no-shows, ratings and disputes | FR-08 to FR-11 |
| Shared Expenses | Shared Expense records and paid status | FR-12, FR-13 |
| Notifications | Storing and serving in-app notifications | FR-14 |
| Administration | Reports, report review, admin functions | FR-05, FR-15 |

### 5.2 Cross-cutting components

**Contact Visibility policy (Level 0).** One authoritative component that answers "may student A see student B's profile or contact details now?". Its capabilities are to decide whether a viewer may see a target student's profile, to decide whether a viewer may see a target student's contact details, and to filter a set of candidate students down to those the viewer may see (for search results). The ADRs fix these responsibilities, not method names or signatures, which are left to implementation. It **owns no data and imports no feature module**. It defines two provider interfaces that the owning modules implement and register at application start-up (dependency inversion, wired in the composition root):
- a **block provider**, implemented by Connections;
- a **contact-access provider**, implemented by Connections (accepted Connection) and by Rides (accepted, non-cancelled Seat Request).

Modules call the policy; the policy reaches Connections and Rides only through these registered interfaces. This avoids import cycles. Visibility is evaluated **at read time**, so revocation takes effect immediately. Blocking never edits profile data.

**Lifecycle coordinator (Level 5).** An application-layer component above the feature modules that handles the three use cases touching many modules: **block**, **delete account** and **admin remove account** (BR-05, BR-11, BR-12, EC-25). It serves those three HTTP endpoints itself and enforces their resource authorization (a student acts only on their own account; removal requires the admin role). It **only orchestrates**: each consequence is implemented once, in the owning module's interface. It starts the transaction for these use cases. **No feature module calls the coordinator.**

### 5.3 Shared infrastructure
The **mail boundary**, **central configuration**, **injectable clock** and **transaction helper** are infrastructure that any module may use. The central authentication middleware sits at the Express entry point (Section 7.2).

---

## 6. Component Responsibilities and Boundaries

Dependency levels and permitted dependencies are from ADR-004. `A → B` means module A may import and call B's service interface to read or change B's data. B must not import A.

The ADRs fix *who owns what* and *who may call whom*, not method signatures. The "exposes" lists below describe capabilities at that level, not final APIs.

### 6.1 Authentication (Level 1)
- **Responsibilities:** register students and check the university email ending against the allowed endings; generate, hash, expire and verify one-time codes; hold verified and account status; support sign-in after verification (email + password, OQ-14, decided in PRD D-15); send code emails through the mail boundary.
- **Owns:** `Users`; one-time verification codes (own collection or fields on Users); allowed email endings (own collection, runtime data); removed emails (own collection, survives deletion of the student's other data).
- **Exposes:** checks that a recipient is a verified, active user (used by Connections); management of allowed email endings (used by Administration); recording a removed email and disabling a user (used by the Lifecycle coordinator).
- **Depends on:** the mail boundary only.
- **Must not:** depend on Administration; call any email library directly; hard-code allowed email endings.

### 6.2 Profiles (Level 1)
- **Responsibilities:** create and edit profiles (university and university email are fixed fields, BR-02); store contact details; return other students' profiles only if the policy allows.
- **Owns:** `Profiles`.
- **Exposes:** profile reads for Matching, Rooms, Rides and Administration; profile removal for the Lifecycle coordinator.
- **Depends on:** Contact Visibility policy.
- **Must not:** return contact details or the university email in ordinary profile reads; have its data edited by another module to hide it (blocking never edits profile data).

### 6.3 Notifications (Level 1)
- **Responsibilities:** store, serve and clear in-app notifications (FR-14). Notifications hold references plus a text snapshot, so the client can show "no longer available" when the referenced record is gone.
- **Owns:** `Notifications`.
- **Exposes:** one interface for other modules to raise a notification. It accepts the caller's transaction context.
- **Depends on:** nothing.
- **Must not:** depend on any other module; push to clients (no WebSockets or push services); be bypassed by modules writing their own notification records.

### 6.4 Connections, including blocking (Level 2)
- **Responsibilities:** Connection Requests (send, withdraw, accept, reject; one pending request per pair per category); Connections; Blocks; implement the block provider and the Connection side of the contact-access provider; raise notifications.
- **Owns:** `ConnectionRequests`, `Connections`, `Blocks`.
- **Exposes:** cancelling pending requests, removing Connections, recording a block (to the Lifecycle coordinator); cancelling pending roommate requests when a listing is filled (to Rooms); Connection lookups (to Shared Expenses).
- **Depends on:** Authentication, Contact Visibility policy, Notifications.
- **Must not:** depend on Profiles (contact details come through the policy-guarded profile read); call the Lifecycle coordinator; change seats or listings.

### 6.5 Matching (Level 2)
- **Responsibilities:** compute Match Scores **on request** from current profile data, separately for friend, study partner and roommate, using one centralised scoring engine (Section 9.5).
- **Owns:** no collections. Match Scores are **not stored**.
- **Exposes:** ranked candidate search (FR-03) and scoring for Room Listings (used by Rooms).
- **Depends on:** Profiles, Contact Visibility policy.
- **Must not:** modify profiles; put scoring in controllers or duplicate it; query candidates one at a time.

### 6.6 Rooms (Level 3)
- **Responsibilities:** Room Listing create, edit, mark filled and delete; search by budget and location with an optional same-gender limit; one active listing per student; show Match Score, or "Match Score not available" ordered last (BR-21).
- **Owns:** `RoomListings`; `RoomSavedSearches` (S32, HD-44 Q7 — a student's saved room filters; alerts written through Notifications in the listing-create transaction; deleted with the account).
- **Exposes:** listing reads and removal (to Administration and the Lifecycle coordinator).
- **Depends on:** Matching, Connections, Profiles, Contact Visibility policy, Notifications.
- **Must not:** write Connection Requests directly; the cancellation of pending roommate requests goes through Connections' interface. This dependency relies on a roommate request recording the originating listing (PRD D-08).

### 6.7 Rides (Level 3)
- **Responsibilities:** Ride Offer create, edit, cancel; ride search; Seat Requests; seat allocation; ride completion, no-shows, ratings and Ride Disputes, as a sub-component with its own **seat state machine**; the shared idempotent **settle** function (Section 9.6); the Seat Request side of the contact-access provider; role-specific rating views (BR-25).
- **Owns:** `RideSavedSearches` (S32, HD-44 Q7 — saved ride filters; alerts in the offer-create transaction; deleted with the account); `RideOffers`, `SeatRequests` (including confirmation marks, outcomes and no-show count); ratings and rating challenges (own collection or embedded); ride disputes (own collection or status on SeatRequests).
- **Exposes:** cancelling upcoming seats and rides (to the Lifecycle coordinator); applying admin dispute decisions (to Administration).
- **Depends on:** Profiles, Contact Visibility policy, Notifications.
- **Must not:** let any other module change seat counts, Seat Request status or seat outcomes. Only Rides does.

### 6.8 Shared Expenses (Level 3)
- **Responsibilities:** record and split expenses (equal or custom); payer marks shares as paid; edit or delete while no share is paid; require participants to be Connected (FR-12).
- **Owns:** `SharedExpenses`. Participants are stored as **references that can resolve to a "deleted student" state**, not copies of profile data.
- **Exposes:** marking expenses as "Deleted student" (to the Lifecycle coordinator).
- **Depends on:** Connections, Notifications.
- **Must not:** call the Contact Visibility policy (blocking does not remove expenses, BR-11); copy profile data.

### 6.9 Administration (Level 4)
- **Responsibilities:** hold and review Reports; dismiss reports; manage allowed email endings through Authentication; apply Ride Dispute decisions through Rides; notify affected students. Reads with admin authority and bypasses student visibility. The reporter's identity is stored but never reaches the reported student.
- **Owns:** `Reports`.
- **Exposes:** report data for admin views only.
- **Depends on:** Authentication, Profiles, Rooms, Rides, Notifications; **count-only** Connections and Shared Expenses for the admin overview (HD-40, 25 Nov 2026: aggregate counts only, no records).
- **Must not:** own allowed email endings or removed emails (Authentication owns them); change seat state directly (it goes through Rides).

### 6.10 Contact Visibility policy (Level 0)
See Section 5.2. **Owns** no data. **Depends on** nothing at compile time (provider interfaces only). **Callers:** Profiles, Matching, Connections, Rooms, Rides. **Must not** import any feature module, and Shared Expenses and Administration do not call it.

### 6.11 Lifecycle coordinator (Level 5)
See Section 5.2. **Owns** no data. **Depends on** all feature modules. **Must not** contain business logic that belongs to a module, and must not be called by any feature module.

### 6.12 Dependency table (the only permitted dependencies)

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
| 4 | Administration | Authentication, Profiles, Rooms, Rides, Notifications; **count-only** Connections and Shared Expenses (HD-40) |
| 5 | Lifecycle coordinator | All of the above |

Dependencies point **only to a lower level** and only as listed. A new arrow, or any dependency on the same or a higher level, is an architectural change that needs human approval.

---

## 7. Interfaces and Interactions

### 7.1 React frontend to Express backend
The React single-page app is the only client. It communicates with Express over **HTTPS using HTTP/JSON (REST)**. The UI presents data and collects input. It does not decide visibility, compute scores or apply time rules.

### 7.2 Authentication and authorization at the entry point
**Central authentication middleware** at the Express entry point authenticates every protected route and distinguishes a verified student from an admin (ADR-003). It does not decide resource-level permissions. Each module enforces those:
- only verified students reach student features;
- only owners edit their Room Listings and Ride Offers;
- only the payer changes Shared Expense paid status;
- only admins reach administrative functions.

The Lifecycle coordinator enforces resource authorization for the endpoints it serves.

### 7.3 Communication between backend modules
- Modules call each other's **service interfaces** in the same process, following the dependency table (Section 6.12). A module reads or changes another module's data only through that module's interface.
- **Direct calls through defined interfaces** are the primary mechanism. **In-process events** are allowed only for work that can safely be lost (for example logging); nothing the PRD requires may depend on them. A message broker and shared database access across modules are rejected.
- The Contact Visibility policy reaches Connections and Rides only through the registered provider interfaces (Section 5.2).

### 7.4 Cross-module coordination and transactions
- **The component that owns the use case starts the transaction.** Single-module use cases are started by the owning module's service. Multi-module use cases (block, delete account, admin removal) are started by the Lifecycle coordinator.
- A small shared **transaction helper** creates one transaction context. Every module interface that **writes** accepts that context. A participant **never starts, commits or aborts** a transaction it was given. If a participant fails, the whole unit rolls back.
- Only actions that cannot be part of a database transaction, i.e. sending email, happen after commit.

| Use case | Changes that commit or fail together |
|---|---|
| Accept a Seat Request | Request accepted; available seats reduced; if last seat, other pending requests cancelled; notifications written |
| Cancel a seat / ride | Seat or all requests cancelled; seats freed; contact access ends; notifications written |
| Mark a Room Listing filled | Listing status; pending roommate requests cancelled; notifications written |
| Block | Block record; pending requests cancelled; Connections removed; upcoming accepted seats between the two cancelled; notifications written (Shared Expenses unchanged) |
| Delete account / admin removal | Profile, requests, listings, rides, Connections removed; upcoming seats cancelled; expenses marked "Deleted student"; user disabled; removed email recorded (admin removal); notifications written |

OQ-24 is settled (HD-02, HD-10, HD-11; PRD BR-11, BR-12, EC-36): in the Block row, departed rides are untouched except that contact visibility ends (the policy already does this at read time); in the Delete/removal row, Rides additionally ends the deleted student's open departed seats as Not completed and keeps given ratings attributed to "Deleted student".

### 7.5 Notification interactions
- Modules raise notifications only through the **Notifications interface**. **In-app notifications are written inside the same transaction** as the change that causes them, so both are saved or neither is. No broker or retry mechanism is needed.
- **Time-triggered notifications** (departure, +24 h reminder) are written by the settle function in the same transaction as the state flag marking them sent. A unique index per seat and notification type prevents duplicates.
- **Pull model only** (EC-23): notifications are shown at the student's next sign-in. There are no WebSockets or push services.
- **Email is the exception**, because it is an external side effect (Section 8.2).

### 7.6 Time-based interactions
The Rides module's settle function is triggered in two ways: lazily on request, and by the periodic sweep (Section 9.6). Both call the same function.

---

## 8. External Systems and Services

### 8.1 MongoDB
The single database. Each collection is owned and accessed by exactly one module. Multi-step changes use MongoDB **transactions**, which require MongoDB to run as a **replica set**, including in local development. This prerequisite must appear in the setup instructions. MongoDB is hosted on **MongoDB Atlas** (HD-08), which runs as a replica set.

### 8.2 Email service (through the mail boundary)
- **Purpose:** send one-time verification codes (FR-01) and the account-removal notice (FR-15).
- **Interaction:** all email goes through **one mail boundary** that can be stubbed in tests. No module calls an email library directly. Only Authentication depends on it in the dependency table. Under the working assumption, email is used only for the two events above and all other notifications are in-app (OQ-15, decided in PRD D-16).
- **One-time code email:** sent synchronously. If it fails or is delayed, the student uses the resend flow (EC-01).
- **Account-removal email:** sent once after the removal transaction commits; a failure is logged and not retried (HD-13). No pending-email record.
- **Provider:** Gmail SMTP through Nodemailer, credentials in a git-ignored `.env` (HD-07).

### 8.3 Hosting
Decided (HD-08, HD-18): the database is **MongoDB Atlas** (free tier, a replica set, so transactions work); the Node application runs on the team's laptop for the demo, which keeps the sweep running while the app is up. Atlas network access allows any IP (`0.0.0.0/0`), so security relies on the database user's credentials. Tests use a separate database on the same cluster.

### 8.4 Not used
No message broker, cache, search engine, third-party identity provider (OAuth), scheduler library, payment service, chat service, tracking service or push service is part of this architecture.

---

## 9. Data Responsibilities

### 9.1 Database and ownership
MongoDB, one collection per concept, each **owned by exactly one module**. Match Scores are not stored.

| Collection / data | Contents | Owner |
|---|---|---|
| Users | University email, verification and account status | Authentication |
| One-time verification codes | Hashed, expiring codes. Own collection or fields on Users | Authentication |
| Allowed email endings | Runtime data edited by the admin. Own collection | Authentication |
| Removed emails | Survives deletion of the student's other data. Own collection | Authentication (written by the Lifecycle coordinator) |
| Profiles | Degree, semester, interests, preferences, contact details | Profiles |
| ConnectionRequests | Sender, receiver, category, status | Connections |
| Connections | Connected students, category | Connections |
| Blocks | Blocker and blocked student. Own collection | Connections |
| RoomListings | Location, rent, places, status, amenities, who can apply (D-32) | Rooms |
| RoomSavedSearches | Owner, budget, area, amenities, same-gender (D-33) | Rooms |
| RideOffers | Owner, route, departure time, seats | Rides |
| RideSavedSearches | Owner, destination, date, same-gender (D-33) | Rides |
| SeatRequests | Rider, Ride Offer, status; confirmation marks, outcomes, no-show count | Rides |
| Ratings and rating challenges | Own collection or embedded | Rides |
| Ride disputes | Own collection or status on SeatRequests | Rides (admin decision applied through Rides' interface) |
| SharedExpenses | Payer, amount, participant shares (references) | Shared Expenses |
| Reports | Reporter, reported student, reason | Administration |
| Notifications | Recipient, details (references plus text snapshot) | Notifications |

Where the table says "own collection or ...", the final storage form is an implementation detail. Ownership is already fixed. Allowed endings and removed emails belong to Authentication so that Authentication never depends on Administration.

### 9.2 Important data relationships
Relationships are held by reference, and the owning module's interface resolves them:
- ConnectionRequests, Connections and Blocks relate pairs of students (user identities).
- SeatRequests refer to a RideOffer and a rider; ratings and disputes relate to a seat.
- A roommate Connection Request records the originating Room Listing (PRD D-08).
- Shared Expense participants refer to students and can resolve to a **"Deleted student"** state.
- Notifications refer to the records that caused them and carry a text snapshot.
- Reports refer to the reporter and the reported student.

### 9.3 Invariants are enforced where the data lives
- **Unique/partial indexes:** one pending request per pair per category (BR-03); one active Room Listing per student (BR-06).
- **Atomic conditional update for seat allocation**, so two simultaneous acceptances cannot both take the last seat (BR-08, EC-15). Available seats are derived (seats offered minus accepted). If an accepted-seat counter is kept, it is updated in the same transaction as the Seat Request, and the update atomically guards the available capacity on the Ride Offer document.
- **Ride Offer overlap (BR-07):** with OQ-21 settled as "same departure date and time" (HD-03), the guard is a **partial unique index on (owner, departure time) for active Ride Offers**, which is concurrency-safe.
- **Multi-step changes** use transactions (Section 7.4).

### 9.4 Data access boundaries and handling constraints
- No module accesses another module's collections. All cross-module access goes through service interfaces.
- Only Rides changes seat counts, Seat Request status and seat outcomes.
- Contact details and the university email never travel in ordinary profile reads. Only the Contact Visibility policy may allow contact details into a response.
- Role-specific views (ratings, reports) are built on the server. The owner's view of a rating omits the rider's name; the reported student never receives the reporter's identity; the average rating appears only after three ratings.
- What survives account deletion: Shared Expenses (as "Deleted student"), the removed-email list. Deleted: profile, requests, listings, rides, Connections (BR-12, BR-15, BR-16). Retention (OQ-10, OQ-18) is decided in PRD D-19: immediate hard delete of everything BR-12 lists; Reports keep only the reason text (no snapshot of reported content).
- Secure storage of credentials, input validation, restricted queries and HTTPS apply (ADR-003). Verification codes are stored hashed and expiring.

### 9.5 Matching data processing
- Scores are computed on request from current profile data (BR-02, BR-21.5). Nothing is stored or cached.
- Formula: `Match Score = Σ(wᵢ·mᵢ) / Σwᵢ × 100`, with each similarity `mᵢ` in **[0, 1]** (not a percentage). With category weights summing to 100, this equals BR-20's `Σ(weight × similarity)` and gives 0 to 100. Weights and similarity rules are exactly those in BR-20:

| Category | Field weights |
|---|---|
| Friend | Interests 70, Availability 30 |
| Study partner | Study habits 35, Availability 30, Degree 20, Semester 15 |
| Roommate | Preferred location 25, Budget 25, Cleanliness 20, Sleep habits 15, Smoking 15 |

- A **pure scoring component** has no HTTP, UI or storage dependency. It is shared by FR-03 and FR-06, and PRD Appendix A becomes its automated tests.
- **Exact arithmetic** (exact fractions or at least four decimals) with half-up rounding (67.5 → 68).
- The engine returns **more than the rounded score**: BR-22 tie-breaking needs unrounded per-field contributions, then same university, then registration date and account ID.
- **Missing data follows BR-21**: candidates lacking a category field are left out; a searcher lacking one sees no results; Room Listing search keeps the listing and shows "Match Score not available", ordered last.
- **Pre-filter before scoring** (degree, semester, same-gender limit, completeness) and load candidates in **one query**, not one per candidate.
- Weights, similarity parameters and option lists live in central configuration.

### 9.6 Time-based processing (hybrid)
- Time rules are checked **on request**: services compare the current time with the departure time and status when a student searches, requests, cancels, confirms or rates.
- One **idempotent "settle" function** in the Rides module applies every time-based transition due for a seat. It is called **lazily** whenever a seat, ride, rating or the admin queue is read or changed, so results are correct even if the scheduler is down.
- A **periodic sweep** inside the Node app, using a **native Node timer** (no scheduler library), calls the same function for seats with passed deadlines and writes the due notifications. A **catch-up sweep runs at start-up**. Outcomes use stored timestamps, so late processing gives the same result. Reminders may arrive late but are not sent twice.
- Transitions are **conditional** ("move from X to Y only if still in X") and an **injectable clock** makes boundaries (48 h, 24 h, 7 days, exactly accepted) testable.
- **[Assumption]** A **single application instance** at project scale. If more than one instance is ever deployed, a lease or claim mechanism would be a new architectural decision.
- Lazy settling alone keeps seat state correct on read, but not departure notifications or 24-hour reminders on time. Those rely on the sweep, and so on the app process running (it runs on the team laptop during the demo, HD-08).
- Blocking, deletion or removal after departure (OQ-24) is settled (PRD BR-11, BR-12, EC-36): a block does not change seat state; a deletion/removal ends the deleted student's open seats as Not completed, keeps given ratings, and closes rating for a deleted owner.

---

## 10. Architectural Constraints

| # | Constraint | Source |
|---|---|---|
| 1 | **Technology stack:** MongoDB, Express.js, React.js, Node.js (MERN) | ADR-001, ADR-002 |
| 2 | **Responsive web only.** One React app for 360 px phone and ≥1366×768 laptop in the latest Chrome. No native app and no separate mobile API | C-01, NG7, NFR-04, ADR-001 |
| 3 | **Verified-student access.** Registration with an official COMSATS, FAST or NUST email and a one-time code; every protected route passes the central authentication middleware | C-03, BR-01, NFR-03, ADR-003 |
| 4 | **Authorization.** Resource-level permissions are enforced inside the modules; admin functions are admin-only | ADR-003 |
| 5 | **Contact visibility.** Contact details appear only after an accepted Connection or Seat Request, and only through the Contact Visibility policy, evaluated at read time. The university email is never shown to other students | NFR-03, ADR-003 |
| 6 | **Module boundaries and ownership.** One owning module per collection; no cross-module collection access; dependencies follow the levelled table and point downward only; no new arrow without human approval; feature modules never call the Lifecycle coordinator | ADR-002, ADR-004 |
| 7 | **Transactions.** The use-case owner starts the transaction; participants receive the context and never commit or abort it; MongoDB must run as a replica set | ADR-002, ADR-004 |
| 8 | **Invariants at the data layer.** Unique/partial indexes, atomic conditional seat updates and a concurrency-safe overlap guard | ADR-002 |
| 9 | **Notifications.** In-app only (working assumption), written inside the causing transaction, pull model, no push or WebSockets; email only through the mail boundary | ADR-004, ADR-003 |
| 10 | **Matching.** BR-20 to BR-22 exactly (weights, similarity rules, half-up rounding with exact arithmetic, missing data, tie-break); one pure shared engine; computed on request | PRD, ADR-005 |
| 11 | **Time-based processing.** Hybrid lazy settle + sweep; injectable clock; idempotent conditional transitions; native timer; seat state machine owned by Rides | ADR-005 |
| 12 | **Server-side role views.** Anonymity of reporter and rider is enforced on the server, never only in the UI | ASR-09, ADR-003 |
| 13 | **Configuration.** Changeable business rules (category weights, option lists, 48 h window, 24 h reminder and correction periods, 7-day rating window, three-rating minimum, verification-code values) are named values in central configuration. Allowed email endings are runtime data edited by the admin | ASR-11 |
| 14 | **Scope exclusions.** No payments, in-app messaging, location or ride tracking, societies or study circles | NG1 to NG5, DRV-03 |
| 15 | **No unapproved technology or infrastructure.** No additional database, framework, external service, message broker, scheduler library or real-time/push channel without an architectural decision approved by the team | DRV-01, ADR-001, ADR-004, ADR-005 |

---

## 11. Architecture Diagram

### 11.1 System structure and data ownership

```mermaid
flowchart TB
    subgraph CLIENT["Browser: latest Chrome, 360 px phone to laptop"]
        SPA["React single-page app<br/>presentation only, no business rules"]
    end

    SPA -->|"HTTPS, HTTP/JSON REST"| MW

    subgraph SERVER["Node.js / Express application: modular monolith, one deployable"]
        MW["Central authentication middleware<br/>verified student or admin"]

        LC["Lifecycle coordinator, Level 5<br/>serves block, delete account, admin remove<br/>orchestrates only, starts the transaction"]

        subgraph FEATURES["Feature modules: layered inside, route/controller, service, data access"]
            direction TB
            AUTH["Authentication<br/>owns: Users, verification codes,<br/>allowed email endings, removed emails"]
            PROF["Profiles<br/>owns: Profiles"]
            NOTI["Notifications<br/>owns: Notifications"]
            CONN["Connections incl. blocking<br/>owns: ConnectionRequests,<br/>Connections, Blocks"]
            MATCH["Matching<br/>owns: no data<br/>pure scoring engine"]
            ROOMS["Rooms<br/>owns: RoomListings"]
            RIDES["Rides<br/>owns: RideOffers, SeatRequests,<br/>ratings, disputes<br/>seat state machine, settle"]
            EXP["Shared Expenses<br/>owns: SharedExpenses"]
            ADMIN["Administration<br/>owns: Reports"]
        end

        POL["Contact Visibility policy, Level 0<br/>owns no data, provider interfaces only"]

        INFRA["Shared infrastructure<br/>transaction helper, injectable clock,<br/>central configuration, mail boundary"]

        SWEEP["Periodic sweep, native Node timer<br/>plus catch-up at start-up"]
    end

    MW --> FEATURES
    MW --> LC
    LC -->|"calls module interfaces"| FEATURES
    FEATURES -->|"each collection accessed only by its owning module"| DB[("MongoDB replica set<br/>transactions, unique and partial indexes")]
    SWEEP -->|"calls settle"| RIDES
    AUTH -->|"mail boundary"| MAIL(["Email service<br/>provider not selected"])
    PROF -->|"calls policy"| POL
    MATCH -->|"calls policy"| POL
    CONN -->|"calls policy"| POL
    ROOMS -->|"calls policy"| POL
    RIDES -->|"calls policy"| POL
    CONN -.->|"registers block provider and contact-access provider at start-up"| POL
    RIDES -.->|"registers contact-access provider at start-up"| POL

    classDef ext fill:#eee,stroke:#666,stroke-dasharray: 4 3;
    class MAIL ext;
```

### 11.2 Module dependencies and communication paths

An arrow `A --> B` means A may call B's service interface. Dotted arrows show provider registration at start-up. Shared infrastructure is omitted.

```mermaid
flowchart BT
    POL["L0 Contact Visibility policy"]

    AUTH["L1 Authentication"]
    PROF["L1 Profiles"]
    NOTI["L1 Notifications"]
    MAIL(["Mail boundary"])

    CONN["L2 Connections"]
    MATCH["L2 Matching"]

    ROOMS["L3 Rooms"]
    RIDES["L3 Rides"]
    EXP["L3 Shared Expenses"]

    ADMIN["L4 Administration"]
    LC["L5 Lifecycle coordinator"]

    AUTH --> MAIL
    PROF --> POL

    CONN --> AUTH
    CONN --> POL
    CONN --> NOTI

    MATCH --> PROF
    MATCH --> POL

    ROOMS --> MATCH
    ROOMS --> CONN
    ROOMS --> PROF
    ROOMS --> POL
    ROOMS --> NOTI

    RIDES --> PROF
    RIDES --> POL
    RIDES --> NOTI

    EXP --> CONN
    EXP --> NOTI

    ADMIN --> AUTH
    ADMIN --> PROF
    ADMIN --> ROOMS
    ADMIN --> RIDES
    ADMIN --> NOTI

    ALLF["All nine feature modules"]
    LC ==>|"orchestrates through their interfaces"| ALLF

    CONN -.->|"registers block provider and contact-access provider"| POL
    RIDES -.->|"registers contact-access provider"| POL
```

### 11.3 Reading the diagrams
- Modules never read another module's collections. The single arrow into MongoDB in 11.1 means "each collection is accessed only by its owner".
- Visibility flows through the policy. The policy never imports Connections or Rides; they register themselves with it.
- Rides' settle function is reached from the sweep and lazily on request. The sweep adds no other dependency.
- The coordinator is the only caller of the multi-module use cases, and no feature module points to it.

---

## 12. ADR References

| ADR | Title | Decisions documented |
|---|---|---|
| **ADR-001** | Architecture Style and Client Delivery | Modular monolith with layered architecture inside modules; React SPA with REST API; the nine feature modules; existence of the Contact Visibility policy and Lifecycle coordinator; ride completion, no-shows and ratings in Rides with its own seat state machine. Hosting (OQ-17) resolved 23 Nov 2026. |
| **ADR-002** | Data Persistence and Data Ownership | MongoDB; one owning module per collection; additional data required by the PRD (Blocks, codes, allowed endings, removed emails, seat marks and outcomes, ratings, disputes) and its owners; invariants enforced at the data layer; MongoDB transactions and the replica-set prerequisite; Shared Expense participants as references; sizing assumption. Open items: OQ-13, OQ-10/OQ-18, storage form of items with two options (OQ-17, OQ-21/OQ-23 and the overlap guard resolved 23 Nov 2026). |
| **ADR-003** | Authentication Boundary, Authorization and Contact Visibility | Central authentication middleware with resource authorization in modules; verification by university email and one-time code; Contact Visibility policy; contact details kept out of ordinary profile reads; server-side role views; single mail boundary; allowed endings as runtime data. Assumptions: sign-in method (OQ-14), verification-code values (OQ-12), email scope (OQ-15). |
| **ADR-004** | Module Dependencies, Communication, Transactions and Notifications | Direct calls through service interfaces; levelled downward-only dependency table; policy provider interfaces; Lifecycle coordinator rules; transaction ownership and shared transaction helper; transaction table per use case; in-transaction notifications, pull model, email as the exception. Open items: Rooms → Connections assumption (settled as PRD D-08), OQ-15 (assumption). Removal-email reliability and OQ-24 resolved 23 Nov 2026. |
| **ADR-005** | Matching Engine and Time-Based Processing | Compute-on-request Matching with one pure shared engine and the BR-20 formula, exact arithmetic and BR-21/22 rules; hybrid time processing (idempotent settle function, periodic sweep, injectable clock, conditional transitions); no scheduler library; single-instance assumption. Open item: OQ-13 (OQ-17 and OQ-24 resolved 23 Nov 2026). |

All five ADRs have status **Accepted**. Each notes open items that do not change the decision it records.

---

## 13. Open Questions and Assumptions

None of these is presented as settled elsewhere in this document.

| # | Item | Status | Where it matters |
|---|---|---|---|
| 1 | **OQ-17** Hosting | **Decided** (HD-08): Atlas + app on team laptop | ADR-001, 002, 005 |
| 2 | **OQ-24** Block/delete/removal after departure | **Decided** (HD-02, HD-10, HD-11; PRD BR-11, BR-12, EC-36) | ADR-004, 005 |
| 3 | Account-removal email reliability | **Decided** (HD-13): send once after commit, log failure | ADR-004 |
| 4 | **OQ-10 / OQ-18** Retention | **Decided** (PRD D-19): immediate hard delete except what the PRD keeps; reports keep reason text only | ADR-002 |
| 5 | **OQ-21 / OQ-23** Overlap and posting window | **Decided** (HD-03, HD-12): same date+time overlaps; past refused; no upper limit; partial unique index | ADR-002 |
| 6 | **OQ-13** Number of concurrent users | **Decided as team assumption** (PRD D-16) hundreds to a few thousand students, tens of concurrent users (Section 2.3) | ADR-002, 005 |
| 7 | **OQ-14** Sign-in method after verification | **Decided** (PRD D-15, D-14) email + password after one-time-code verification | ADR-003 |
| 8 | **OQ-12** Verification-code policy | **Decided** (PRD D-15) valid 10 minutes; 5 wrong attempts then a new code; 60 seconds before resend; held in central configuration | ADR-003 |
| 9 | **OQ-15** Email for events other than removal | **Decided** (PRD D-16) in-app only, plus the account-removal email | ADR-003, 004 |
| 10 | A roommate Connection Request records its originating listing (needed for Rooms → Connections, BR-06) | **Decided** (PRD D-08, HD-22) | ADR-004 |
| 11 | Single application instance | **[Assumption]** | ADR-005 |
| 12 | Storage form for items listed with two options | **Decided** (HD-26, simplest): verification code fields on `Users`; confirmation marks, outcome, rating, rating challenge and dispute status as fields on `SeatRequests` (one seat = at most one rating) | ADR-002 |

Not in the PRD and not invented: availability/uptime, scalability targets, accessibility and audit logging.

---

## 14. D4 Implementation Notes (23 November 2026)

Approved with HD-22; no ADR decision changes.
- **Session:** JWT in an httpOnly, SameSite=Strict cookie (parsed with `cookie-parser`). The React build is served from the same origin as the API (Vite dev proxy in development), so no CORS configuration is needed.
- **Admin seeding:** the Authentication module creates the admin account at start-up from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if it does not exist.
- **Connection Request index:** normalised unordered pair key + category, partial unique index where status is pending (PRD D-09).
- **Sweep interval:** 60 seconds, in central configuration (ADR-005).
- **Time zone:** UTC in storage; Asia/Karachi for display and date filters (PRD D-06).
- **Local demo:** served on `http://localhost`; HTTPS applies to any hosted deployment (Atlas and Gmail connections already use TLS).
- **Admin overview (HD-40, PRD D-24):** Administration reads aggregate counts from Connections and Shared Expenses through count-only functions; both arrows point down (L4 → L2, L4 → L3), so there is no cycle. No ADR decision changes.
- **Paging (HD-39, PRD D-23):** search results are ranked in full by the Matching engine first, then one page (size in central configuration, 10) is returned; ranking and scoring are unchanged.
