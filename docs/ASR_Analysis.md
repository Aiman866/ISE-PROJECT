> **D4 note (23 November 2026):** this analysis is the D3 record and is kept unchanged as history. Open questions it lists (OQ-17, OQ-21, OQ-23, OQ-24) have since been resolved; see `PRD.md` v1.3 §14.1 and Appendix D, and `architecture.md` §13–14.

# ASR_Analysis.md

**Project:** Verified Student Platform for Compatibility Matching and Student-Life Services
**Source document:** PRD.md v1.1 (client-confirmed, CD-01 to CD-12)
**Deliverable:** 3 – Architectural Context for AI-Assisted Development (CLO-3)
**Step covered:** 1 – Identify Architecture Significant Requirements (ASRs) and Architectural Drivers
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)

> **Status note.** This document identifies *what* shapes the architecture and *which concerns each driver creates*. It deliberately does **not** select the architecture. Selection happens in Step 2 (human decisions) and is recorded in the ADRs. Section 6 lists the decisions each ASR forces the team to make, with alternatives to explore.

---

## 1. Method

1. Read the whole PRD: FR-01 to FR-15, NFR-01 to NFR-04, BR-01 to BR-27, C-01 to C-03, A-01 to A-07, flows, edge cases (EC-01 to EC-35), open questions (OQ-01 to OQ-24).
2. Applied one test to every requirement: **if we got this wrong or discovered it late, would it force a structural change** (module boundaries, data ownership, communication style, technology class, deployment shape), rather than a local code change?
3. Requirements that pass the test become **ASRs**. Constraints and unresolved facts that limit the solution space but are not quality attributes are recorded as **architectural drivers** (Section 3).
4. Requirements that fail the test were **not** classified as ASRs (Section 4).
5. Open questions whose answer could change an ASR are listed in Section 5.

**Classification used**

| Tag | Meaning |
|---|---|
| ASR | Architecture Significant Requirement: a quality attribute or technically demanding requirement that shapes structure |
| DRV | Architectural driver: a constraint, assumption or external fact that limits or steers decisions |
| Priority H/M | H = a wrong decision is expensive to undo or breaks a core goal (G1–G3, G5); M = important but containable |

---

## 2. Architecture Significant Requirements (ASRs)

### 2.1 Summary

| ID | ASR (short name) | Type | Priority | Main sources |
|---|---|---|---|---|
| ASR-01 | Verified-only access boundary | Security | H | FR-01, C-03, BR-01, BR-15, NFR-03 |
| ASR-02 | Relationship-scoped, revocable contact visibility | Security / Privacy | H | NFR-03, BR-04, BR-05, FR-04, FR-10, EC-12, EC-16 |
| ASR-03 | Deterministic, shared Match Score engine | Technically demanding FR | H | FR-03, FR-06, BR-20 to BR-22, Appendix A |
| ASR-04 | Response-time targets for matching and profile loading | Performance | M | NFR-02, FR-03, FR-06 |
| ASR-05 | Atomic handling of contested state changes | Reliability / Consistency | H | BR-06 to BR-08, BR-18, EC-05, EC-15, EC-16, EC-21 |
| ASR-06 | Time-driven ride lifecycle | Technically demanding FR | H | FR-11, BR-19, BR-23 to BR-27, Appendix B |
| ASR-07 | Cascading side effects across features | Modifiability / Consistency | H | BR-05, BR-06, BR-09, BR-11, BR-12, EC-03, EC-07, EC-25 |
| ASR-08 | Cross-cutting notifications | Integration / Modifiability | M | FR-14, BR-23, FR-15, EC-23, EC-24 |
| ASR-09 | Role-based visibility and anonymity | Security / Privacy | M | BR-13, BR-25, FR-15, FR-05, 5.2 |
| ASR-10 | Responsive web-only delivery | Platform / Usability | M | C-01, NG7, NFR-04, NFR-01 |
| ASR-11 | Changeable client-set business rules | Maintainability | M | BR-20, BR-23, BR-26, A-06, Appendix C |

Architectural drivers (DRV-01 to DRV-06) are in Section 3.

---

### 2.2 ASR detail

Each row follows the format required by Deliverable 3: **source requirement → why it is architecturally significant → architectural concern created.**

#### ASR-01 – Verified-only access boundary (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | FR-01 (register and verify with official university email and one-time code); C-03 (verification must use university email and code); BR-01 (only Verified Students of COMSATS, FAST, NUST Islamabad); BR-15 (removed email cannot re-register); NFR-03 ("only signed-in Verified Students can view profiles, Room Listings and Ride Offers"); FR-15 (admin manages allowed email endings); G1 |
| **Why it is architecturally significant** | The whole product's value is trust ("genuine students only"). Every feature depends on a single question: is this caller a Verified Student? If that check is scattered or optional per feature, one forgotten check exposes all data. It also creates the platform's one security boundary and its first external dependency (email). |
| **Architectural concern created** | (a) A single, enforced authentication and authorization boundary in front of every non-registration operation, not per-feature checks. (b) A clear distinction between *registered-unverified*, *Verified Student* and *admin* identities (PRD 6.1, 5.2). (c) Allowed email endings must be **data managed by the admin at runtime** (FR-15, EC-26), not hard-coded. (d) A persistent list of removed emails must survive account deletion of the student's other data (BR-15). (e) Which module owns identity vs. profile data. (f) Sign-in method after verification is undecided (OQ-14). |

#### ASR-02 – Relationship-scoped, revocable contact visibility (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | NFR-03 (contact details visible only to the two students in an accepted Connection Request or Seat Request; stop being visible when Connection removed or seat/ride cancelled; university email never shown); BR-04; BR-05; FR-04; FR-10; EC-12; EC-16; G3; A-03 |
| **Why it is architecturally significant** | This is the main privacy promise ("contact shared only after both agree"). Visibility is not a property of the data alone; it depends on a **relationship that can change at any time** (accept, block, delete, cancel, ride cancelled). The rule applies in at least two feature areas (Connections and Seat Requests), so it cannot live inside one feature module. |
| **Architectural concern created** | (a) One authoritative place that answers "may student A see student B's contact details right now?", used by every module that returns people data. (b) Contact details and university email must be stored and exposed so that ordinary profile reads **cannot leak them** by accident. (c) Revocation must be evaluated at read time or propagated reliably on every relationship change. (d) The check must be testable independently of the UI. (e) The relationship sources (Connections, accepted Seat Requests) live in different modules, which creates a dependency-direction question. |

#### ASR-03 – Deterministic, shared Match Score engine (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | FR-03; FR-06; BR-20 (weighted sum, exact fractions or ≥4 decimals, half-up rounding, symmetric, filters never change score); BR-21 (missing-data handling); BR-22 (four-level tie-break including *unrounded* field contributions); BR-02 (always use current profile); Appendix A (worked examples); G2, G4 |
| **Why it is architecturally significant** | This is the core differentiator and the most algorithmically demanding requirement. The PRD fixes exact rules and numeric examples (e.g. 67.5 → 68, Nida above Omar) so behaviour is **verifiable**. The same scoring logic is needed in two places: candidate search (FR-03) and Room Listing search (FR-06, with a different missing-data rule). Divergent copies would produce inconsistent results. |
| **Architectural concern created** | (a) Scoring must be an **isolated, pure, side-effect-free component** with no dependency on UI, HTTP or storage, so Appendix A can be used directly as automated tests. (b) One implementation shared by FR-03 and FR-06. (c) Numeric precision strategy (exact fractions vs. floating point) is an architectural-level decision because rounding errors break the stated examples. (d) The sort/tie-break needs the unrounded per-field contributions, so the engine's output must carry more than the final percentage. (e) Because scores depend on *current* profile data and are symmetric, the team must decide whether to compute on demand or store scores (see ASR-04). (f) Per-category field sets and weights should be data/configuration (see ASR-11). |

#### ASR-04 – Response-time targets for matching and profile loading (Priority M)

| Field | Content |
|---|---|
| **Source requirement** | NFR-02: match results within 3 s; profiles load and requests confirmed within 2 s; measured click-to-full-display, 9 of 10 attempts, on test data and an ordinary connection. Linked: FR-03, FR-06, BR-02, OQ-13 (concurrent users not specified) |
| **Why it is architecturally significant** | Matching compares the searcher against many candidates on multiple fields, sorted with tie-breaks. Whether this is done by loading all candidates into application memory, by the database, or from stored scores changes the data model and component split. The target is concrete and testable, but **load size is undefined** (OQ-13), so the team is making a sizing assumption. |
| **Architectural concern created** | (a) Where scoring and sorting run (application vs. data store) and whether results are computed per request or precomputed. (b) Precomputation conflicts with BR-02/BR-21.5 (scores must reflect current profile), so cache invalidation becomes a concern if chosen. (c) Pre-filtering by degree, semester, gender limit and completeness *before* scoring reduces work. (d) The team must state an explicit assumed data volume in architecture.md, since the PRD does not give one. (e) Full-page display time also depends on payload size and client rendering, so API response shape matters. |

> **Note:** We rate this M, not H, because the scale is a university-project scale (three campuses, test data). It becomes H if OQ-13 is answered with a large number.

#### ASR-05 – Atomic handling of contested state changes (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | BR-08 (first accepted Seat Request gets the last seat; others auto-cancelled); EC-15 (two riders want last seat: first saved acceptance wins); EC-16 (rider and owner cancel simultaneously: first saved applies); EC-05 (simultaneous Connection Requests: first saved kept); EC-21 (simultaneous expense changes); BR-06 (one active Room Listing per student); BR-07 (no overlapping Ride Offers); BR-18 (seats offered ≥ accepted); BR-03 (one pending request per pair per category) |
| **Why it is architecturally significant** | The PRD states "first saved wins" in many places. Several invariants (seat counts, uniqueness, overlaps) can be violated by two concurrent requests even if each request is individually valid. Correctness here depends on the persistence layer's ability to enforce transactions and uniqueness, so this **constrains the choice of data store**. |
| **Architectural concern created** | (a) The data store must support transactions and constraint enforcement. (b) Invariants must be enforced where the data lives, not only in application checks. (c) Multi-step changes (accept → decrement seats → cancel other pending requests → notify) must succeed or fail as a unit. (d) Defines a data-ownership rule: exactly one module may change seat counts, request status and listing status. (e) Rules out designs where state is spread over independent stores with no shared transaction boundary. |

#### ASR-06 – Time-driven ride lifecycle (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | FR-11; BR-19; BR-23 (48 h confirmation window, outcome table, exact-boundary acceptance, notifications at departure and reminder after 24 h); BR-24 (no-show count); BR-26 (7-day rating window, one correction within 24 h, exact boundaries accepted); BR-27 (disputes, new 7-day window after admin decision); BR-09; Appendix B (walk-throughs); EC-30 to EC-35 |
| **Why it is architecturally significant** | The system must change state **without any user action** at certain moments: when the 48-hour window closes, an outcome (Completed, No-show, Disputed, Not completed) is assigned and disputes are sent to the admin automatically; reminders fire at departure and +24 h. This is the only part of the product driven by elapsed time rather than requests. It is the most complex state machine in the system, with several overlapping clocks per seat. |
| **Architectural concern created** | (a) A mechanism for time-triggered work (scheduled job, or lazy evaluation on read) and how it behaves if the system was down at the deadline. (b) Explicit seat state machine with defined transitions, owned by one component. (c) Time must be an **injectable dependency** so boundary cases (exactly 48 h, exactly 24 h, exactly 7 days) are testable. (d) Time-triggered actions must be idempotent (no duplicate reminders, no double no-show count). (e) Outcome-setting must publish events that trigger notifications and disputes (links to ASR-08). (f) Interaction with blocking, deletion and removal after departure is **undefined** (OQ-24) and must be settled before the state machine is final. |

#### ASR-07 – Cascading side effects across features (Priority H)

| Field | Content |
|---|---|
| **Source requirement** | BR-05 (blocking cancels pending requests, removes Connection); BR-11 (blocking cancels upcoming seats between blocked students but keeps Shared Expenses); BR-06 (filled listing cancels pending requests); BR-09 / EC-12 (ride cancellation cancels all seat requests and ends contact visibility); BR-12 / EC-03 (account deletion removes profile, requests, listings, rides, Connections; expenses become "Deleted student"); EC-25 (admin removal follows deletion behaviour); BR-16; EC-19 |
| **Why it is architecturally significant** | A single user action (block, delete, remove, cancel) must change data in **four or five feature areas at once**: connections, requests, listings, rides, seats, expenses, notifications. The rules differ by area (some data is deleted, some is retained and anonymised). If modules reach into each other's data to do this, the structure collapses into one tangle. |
| **Architectural concern created** | (a) Who orchestrates a cascade and how other modules participate without direct data access (defined interface or event, not shared tables). (b) Whether the cascade is one transaction or a sequence of reactions (and what happens on partial failure). (c) Keeping dependency direction acyclic, since many modules would otherwise need to know about each other. (d) The behaviour is shared by three triggers (user deletion, admin removal, block), so it should be implemented once per consequence, not once per trigger. (e) Defines the "ownership vs. anonymised reference" rule for expenses (see DRV-04). |

#### ASR-08 – Cross-cutting notifications (Priority M)

| Field | Content |
|---|---|
| **Source requirement** | FR-14 (view notifications about requests, rides, expenses, reports); BR-23 (departure and +24 h reminders); BR-27 (both students notified of every dispute decision); FR-15 (removed student is emailed; reporter told report reviewed); EC-23 (recipient logged out, deleted or ineligible: shown at next sign-in); EC-24 (clearing while new ones arrive); OQ-15 (email for other events?) |
| **Why it is architecturally significant** | Almost every module produces notifications (FR-04, 05, 08, 10, 11, 12, 13, 15). If each module writes notifications its own way, or calls the notification feature directly, coupling grows with each new feature. The PRD also implies a **delivery model**: notifications are shown at next sign-in, so real-time push is not required. |
| **Architectural concern created** | (a) A single interface that other modules use to raise a notification, with the notification component owning storage, display and clearing. (b) Producers must not depend on how notifications are delivered. (c) Two channels exist (in-app and email), and email widens the external-integration surface (DRV-02). (d) Notifications reference records that may later be deleted ("no longer available"), so they must link by reference and resolve current state. (e) The pull-based model can be recorded as an explicit decision (no real-time push) to prevent an AI agent from adding WebSockets or push services. |

#### ASR-09 – Role-based visibility and anonymity (Priority M)

| Field | Content |
|---|---|
| **Source requirement** | BR-13 (reported student never told who reported them); BR-25 (owner sees each rating with its ride but **not** the rider's name; admin sees both; others see only an average once ≥3 ratings); FR-15 (admin sees reason, reporter, reported profile, listings, rides); 5.2 (single admin role); EC-26 |
| **Why it is architecturally significant** | The same record is presented differently to different roles (rider, owner, other student, admin). Anonymity is a promise to users; if the data model or API returns full records and relies on the screen to hide fields, anonymity can be broken by any consumer. |
| **Architectural concern created** | (a) Role-specific projections of rating and report data, produced on the server side, not hidden in the UI. (b) Admin capabilities separated from student capabilities at the authorization boundary (ASR-01). (c) Identity of reporter and rider must be stored (admin needs it) but be unreachable from student-facing interfaces. (d) Aggregation rule (average shown only from three ratings) belongs to the component that owns ratings. |

#### ASR-10 – Responsive web-only delivery (Priority M)

| Field | Content |
|---|---|
| **Source requirement** | C-01 (website, not a mobile app); NG7; NFR-04 (all core FRs completable on a 360 px wide phone and on ≥1366×768 laptop, latest Google Chrome); NFR-01 (first-time verification and profile in 10 min) |
| **Why it is architecturally significant** | It fixes the client type (one browser-based client) and excludes a native app and a separate mobile API. NFR-04 applies to **all 15 FRs**, so responsiveness is a structural concern of the front end, not a per-screen polish task. |
| **Architectural concern created** | (a) A single web front end serving both viewport classes. (b) Choice between server-rendered pages and a client-side app (and whether there is a separate API) affects NFR-02 and team workload. (c) UI structure must not duplicate logic that belongs on the server (e.g. visibility, scoring). (d) Browser support is limited to Chrome, which keeps compatibility scope small. |

#### ASR-11 – Changeable client-set business rules (Priority M)

| Field | Content |
|---|---|
| **Source requirement** | BR-20 (weights, similarity rules); BR-21; BR-23 (48 h, 24 h reminder); BR-25 (minimum 3 ratings); BR-26 (7 days, 24 h); A-06 (option lists "set during design"); Appendix C (values proposed by the team and reported as confirmed; "if any value later changes, update this log"); OQ-12, OQ-21 (values still undefined) |
| **Why it is architecturally significant** | The PRD itself anticipates that numbers (weights, time windows, thresholds) and option lists (interests, areas, study habits) may change or are still undefined. The PRD has no explicit maintainability NFR, so this is a **derived** driver, but it is real: the client already changed these once (v1.0 → v1.1). |
| **Architectural concern created** | (a) Named, centrally defined constants/configuration for weights, windows and thresholds, not literals scattered in code. (b) Option lists defined in one place and consumed by profile forms and the scoring engine. (c) Changing a value should not require touching more than one module. (d) Keeps AI-generated code from embedding magic numbers. |

---

## 3. Architectural Drivers (constraints, assumptions and external facts)

These are not quality attributes, but they limit or steer architectural decisions.

| ID | Driver | Source | Why it matters architecturally | Concern created |
|---|---|---|---|---|
| DRV-01 | **Three-person team, single semester, demonstrated by the team** | C-02, D-B20 | The strongest limit on solution space. Operational complexity (many deployables, message brokers, container orchestration) costs team time that the product scope does not justify. | Prefer the simplest structure that still meets ASR-01 to ASR-11. Any added infrastructure needs a stated justification. Directly shapes ADR-001 (style). |
| DRV-02 | **External email delivery** (one-time codes, removal notice, possibly other notifications) | FR-01, FR-15, EC-01, A-01, OQ-12, OQ-15 | The only external system identified in the PRD. Verification (the core trust feature) depends on it. Code validity, attempt limit and resend wait are not defined. | An outbound email boundary, isolated so it can be replaced or stubbed in tests. Failure behaviour (delayed, missing, expired code, EC-01) must be designed. No other external services are justified by the PRD. |
| DRV-03 | **No payments, fares, messaging, or location/ride verification inside the platform** | NG3, NG4, NG5, A-02, A-07 | Removes entire categories of components (payment gateway, chat server, GPS tracking). Ride truth rests on mutual confirmation and admin judgement. | Explicit "out of scope" list for the AI agent. Shared Expense is a ledger/record only; no money moves. |
| DRV-04 | **Data retention and anonymisation rules** | BR-12, BR-15, BR-16, BR-17, EC-03, EC-08, OQ-10, OQ-18, OQ-24 | Some data is deleted with the account, some is kept (Shared Expenses as "Deleted student", removed-email list, report records). Retention of reported content and post-deletion data is unresolved. | Data-ownership boundaries must say which records survive deletion and in what form. Deleted-person references must be representable without a live account. |
| DRV-05 | **Hosting and deployment arrangement undefined** | OQ-17, C-01 | Affects choice of persistence, background-job mechanism (ASR-06) and email provider (DRV-02). | Decision to be made by the team and recorded; until then, architecture must not assume a platform feature. |
| DRV-06 | **Fixed university and campus scope; fixed option lists** | BR-01, NG6, A-06 | Small, closed domain: three universities, Islamabad campuses, fixed lists. Supports a simple model; no multi-tenancy or internationalisation concerns. | Universities and allowed email endings are data (ASR-01) but the set is small and known; no need for a general multi-tenant design. |

---

## 4. Requirements Considered and *Not* Classified as ASRs

Deliverable 3 asks us not to classify every requirement as an ASR. These were reviewed and excluded.

| Requirement | Why it is not an ASR |
|---|---|
| FR-02 profile create/edit | Standard CRUD. Its only structural impact (contact and email separation, edit-then-rescore) is already covered by ASR-02 and ASR-03. |
| FR-04 Connection Request flow (send/accept/reject/withdraw) | Straightforward state transitions. The parts that matter (concurrency, visibility, cascades) are captured in ASR-05, ASR-02 and ASR-07. |
| FR-07, FR-08, FR-09 listing/offer CRUD and search | Ordinary create/edit/filter. Uniqueness and overlap rules are covered by ASR-05. |
| FR-12, FR-13 Shared Expense recording and tracking | Simple record-keeping with validation (custom amounts equal total, no edit once paid). Impacts only the expense module; no cross-cutting concern beyond ASR-07 and DRV-04. |
| FR-05 Report submission | Simple write. Anonymity is covered by ASR-09. |
| NFR-01 Usability (10-minute first-time flow) | A UX outcome measured by testing, not by structure. Test size is itself unresolved (OQ-22). Influences screen design, not component boundaries. |
| BR-10, BR-14, BR-17, BR-18 (individual rules) | Local validation rules. BR-18 is only relevant as part of ASR-05; BR-14 (same-gender limit) is a filter parameter, not a structural issue. |
| Edge cases about display wording ("no longer available") | UI behaviour with no structural implication beyond "resolve by reference" (noted under ASR-08). |
| OQ-03, 04, 06, 07, 08, 09, 11, 16 (expiry, re-request, hiding profile, reminders, suspension, etc.) | Feature-level decisions. Their answers would add or alter small behaviours, not the structure. Revisit only if answers introduce scheduled behaviour (see Section 5). |
| **Not present in PRD:** availability/uptime, scalability targets, accessibility, audit logging | No requirement exists. We do not invent ASRs for them; any assumption is recorded in architecture.md rather than treated as client-approved. |

---

## 5. Open Questions with Architectural Impact

Open questions that could change an ASR or driver. These should be raised with the client/TA or resolved by an explicit team assumption recorded in architecture.md and an ADR.

| OQ | Question | Affects | Why it matters | Suggested handling |
|---|---|---|---|---|
| OQ-14 | Sign-in method after verification | ASR-01 | Determines the identity/authentication design (password, repeat one-time code, etc.). Blocks the authentication-boundary decision. | **Must be resolved** before the authentication ADR is accepted. |
| OQ-12 | Code validity, attempt limit, resend wait | ASR-01, DRV-02 | Affects stored verification state and abuse protection. | Team assumption + configuration value (ASR-11). |
| OQ-24 | Ride confirmations, ratings and no-show count when a student blocks, deletes or is removed after departure | ASR-06, ASR-07 | The ride state machine is incomplete without it. | **Must be resolved** before the ride lifecycle is finalised. |
| OQ-13 | How many concurrent students must be supported | ASR-04, ASR-05 | Sizing basis for performance and concurrency design. | State an explicit assumption in architecture.md. |
| OQ-17 | Hosting arrangement | DRV-05, ASR-06 | Constrains background-job mechanism and email provider. | Decide before technology ADRs are finalised. |
| OQ-18 / OQ-10 | Retention of reported content and post-deletion data | DRV-04, ASR-09 | Changes what the report and deletion modules must store. | Team assumption; document in ADR on data ownership. |
| OQ-15 | Email for events other than account removal | ASR-08 | Adds channel scope to the notification component. | Assume in-app only (+ removal email) unless confirmed. |
| OQ-21 / OQ-23 | Time gap for Ride Offer overlap; how far ahead rides may be posted | ASR-05 | Defines the overlap invariant. | Team assumption; record in architecture.md. |

---

## 6. ASR → Decisions the Team Must Make (inputs to Step 2 and the ADRs)

This table does **not** choose. It lists, for each major concern, the decision the team has to make, plausible alternatives to evaluate, and the ADR where the choice will be recorded. Final selections and trade-offs are to be written by the team.

| Decision to make | Driven by | Alternatives to evaluate | Candidate ADR |
|---|---|---|---|
| Overall architectural style and deployment shape | DRV-01, ASR-05, ASR-07, ASR-10, DRV-05 | Single deployable with enforced internal module boundaries · Multiple independently deployed services · Layered application without module boundaries | ADR-001-architecture-style |
| Persistence type and data ownership by module | ASR-05, ASR-04, ASR-07, DRV-04 | Relational store with transactions · Document store · Mixed | ADR-002-data-persistence |
| Authentication and authorization boundary, including where the visibility rule lives | ASR-01, ASR-02, ASR-09, OQ-14 | Central enforcement at one entry point · Per-module checks · Delegated third-party identity (constrained by C-03 and DRV-02) | ADR-003-authentication-boundary |
| How cross-module effects and notifications are triggered | ASR-07, ASR-08, ASR-06 | Direct calls through defined interfaces · Internal events/handlers · Shared database access (likely rejected by ASR-07) | ADR-004-module-communication |
| Where scoring and time-based work run | ASR-03, ASR-04, ASR-06 | Scoring on demand vs. stored · Scheduled job vs. lazy evaluation on access | ADR-005-matching-and-time-based-processing |
| Client delivery approach | ASR-10, ASR-04, DRV-01 | Server-rendered pages · Client-side app with API | Possibly folded into ADR-001 unless significant |

The brief recommends 3 to 5 meaningful ADRs. ADR-005 and the client-delivery decision may be merged or folded into other ADRs if the discussion does not warrant a separate record.

---

## 7. Traceability: ASR → PRD Requirements

| ASR / DRV | FR | NFR | BR | Other |
|---|---|---|---|---|
| ASR-01 | FR-01, FR-15 | NFR-03 | BR-01, BR-15 | C-03, A-01, EC-01, EC-26, OQ-12, OQ-14 |
| ASR-02 | FR-04, FR-10 | NFR-03 | BR-04, BR-05 | A-03, EC-12, EC-16 |
| ASR-03 | FR-03, FR-06 | NFR-02 | BR-02, BR-20, BR-21, BR-22 | Appendix A, EC-27 to EC-29 |
| ASR-04 | FR-03, FR-06 | NFR-02 | BR-02 | OQ-13 |
| ASR-05 | FR-04, FR-07, FR-08, FR-10, FR-13 | – | BR-03, BR-06, BR-07, BR-08, BR-18 | EC-05, EC-15, EC-16, EC-21, OQ-21 |
| ASR-06 | FR-11, FR-14, FR-15 | – | BR-09, BR-19, BR-23 to BR-27 | Appendix B, EC-17, EC-18, EC-30 to EC-35, OQ-24 |
| ASR-07 | FR-02, FR-05, FR-07, FR-08, FR-10, FR-15 | – | BR-05, BR-06, BR-09, BR-11, BR-12, BR-16 | EC-03, EC-07, EC-19, EC-25 |
| ASR-08 | FR-14 | – | BR-23, BR-27 | EC-23, EC-24, OQ-15 |
| ASR-09 | FR-05, FR-11, FR-15 | NFR-03 | BR-13, BR-25 | 5.2, EC-08 |
| ASR-10 | All FRs | NFR-01, NFR-04 | – | C-01, NG7 |
| ASR-11 | FR-03, FR-11 | – | BR-20, BR-21, BR-23, BR-25, BR-26 | A-06, Appendix C |
| DRV-01 | – | – | – | C-02 |
| DRV-02 | FR-01, FR-15 | – | – | A-01, EC-01, OQ-12, OQ-15 |
| DRV-03 | – | – | – | NG3, NG4, NG5, A-02, A-07 |
| DRV-04 | FR-02, FR-05 | – | BR-12, BR-15, BR-16, BR-17 | EC-03, EC-08, OQ-10, OQ-18 |
| DRV-05 | – | – | – | OQ-17 |
| DRV-06 | – | – | BR-01 | NG6, A-06 |

---

## 8. ASR Checklist for Evaluating the AI-Proposed Structure (Step 7)

Use this when the AI agent proposes an initial project structure. Each question maps to an ASR so findings can be recorded as evidence.

| ASR | Question to ask of the AI's proposal | Red flag |
|---|---|---|
| ASR-01 | Is there one enforced verified-user boundary for all non-registration operations? Are allowed email endings data, not constants? | Auth checks repeated per feature; hard-coded email domains |
| ASR-02 | Is there one place that decides contact visibility, used by Connections and Seat Requests? | Profile responses include contact/email by default; rule duplicated |
| ASR-03 | Is scoring an isolated component with no UI/storage dependency, shared by FR-03 and FR-06? | Scoring inside a controller or duplicated per feature; floating-point rounding |
| ASR-04 | Does the structure reduce candidates before scoring and avoid per-candidate queries? | N+1 data access; unstated size assumption |
| ASR-05 | Are seat/request/listing invariants enforced transactionally in the owning module? | Check-then-write without transaction; counters kept in two places |
| ASR-06 | Is there an explicit seat state machine, a time-trigger mechanism and an injectable clock? | Time logic in UI; no handling of missed deadlines |
| ASR-07 | Do cascades go through defined interfaces/events rather than direct table access across modules? | Block or delete code editing other modules' tables; circular imports |
| ASR-08 | Do modules raise notifications through one interface? | Each module writes its own notification records; real-time push added |
| ASR-09 | Are rating and report views shaped per role on the server? | Rider name or reporter identity returned and hidden only in the UI |
| ASR-10 | One responsive web client, no native app or extra mobile API? | Separate mobile project; Chrome-only assumptions beyond NFR-04 |
| ASR-11 | Are weights, windows and option lists defined centrally? | Magic numbers in logic |
| DRV-01 / DRV-03 | Is the structure no bigger than needed? Any payment, chat or tracking component? | Unjustified services, brokers, extra frameworks |
| DRV-02 | Is email isolated behind one boundary and stubbable? | Direct email calls from many modules |

---

## 9. Assumptions and Limitations of this Analysis

1. The PRD gives no availability, scalability, accessibility or audit requirements. None are invented here (see Section 4).
2. ASR-04 assumes university-project scale until OQ-13 is answered.
3. ASR-11 is a derived driver; the PRD does not state a maintainability NFR.
4. Appendix C records that CD-01 to CD-12 were *reported* as client-confirmed, with the channel and reply not recorded (A-05). ASR-03, ASR-06 and ASR-11 depend on those values. If any value changes, update this analysis as well as the PRD.
5. Priorities (H/M) are the team's judgement for this project's scope and should be confirmed by all members before the ADRs are finalised.
