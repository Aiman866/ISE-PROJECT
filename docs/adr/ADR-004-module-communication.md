# ADR-004: Module Dependencies, Communication, Transactions and Notifications

**Status:** Accepted (the open items below are an email-reliability choice, a PRD gap and an assumption about roommate requests; none changes the communication, dependency or transaction decisions)
**Date:** 11 November 2026
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Related:** ADR-001, ADR-002, ADR-003, ADR-005 | `PRD.md` v1.3 (v1.1 at D3) | `ASR_Analysis.md` | `Architectural_Decisions.md` Section 4


> **D4 note (23 November 2026):** this ADR's Context and Rationale is kept as written at D3 (history). Open items it mentions (OQ-17, OQ-21/23, OQ-24, removal email) were resolved in D4 Stage 2; the current decisions are in the "Open items" section below, `PRD.md` v1.3 and `architecture.md` §13–14.

---

## 1. Context

Almost every feature raises notifications, and several user actions (block, delete account, admin removal, ride cancellation, listing filled) change data in many modules at once.

| Driver | Why it matters here |
|---|---|
| ASR-07 | Cascades touch connections, requests, listings, rides, seats, expenses and notifications. If modules reach into each other's data, the structure collapses. |
| ASR-05 | Multi-step changes (accept, reduce seats, cancel others, notify) must succeed or fail together. |
| ASR-08 | Notifications are produced by almost every module; the PRD implies pull delivery (shown at next sign-in, EC-23). |
| ASR-02 | Visibility depends on relationships owned by different modules, which raises a dependency-direction question. |
| DRV-01 / DRV-02 | No unjustified infrastructure; email is the one external side effect. |

## 2. Alternatives considered

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **Direct calls through defined service interfaces** | Simple, traceable, same process; callers can share one transaction | Coupling if interfaces are poor | **Selected** (primary) |
| In-process events | Producers do not know consumers | Events are lost if the process stops; harder to follow | Allowed only for work that can be lost (e.g. logging) |
| Shared database access across modules | Fewest lines of code | Modules edit each other's data; defeats ownership (ASR-07) | Rejected |
| External message broker | Reliable decoupled delivery | Unjustified infrastructure for this scope (DRV-01) | Rejected |

## 3. Decision

### 3.1 Communication

**[Team decision]**

- React talks to Express over HTTP APIs.
- Backend modules communicate through service functions and defined interfaces. A module reads or changes another module's data only through that module's interface. No cross-module collection access.
- Cross-feature actions use coordinated backend service operations. Blocking order: cancel pending requests, remove Connections, restrict visibility (by recording the Block; visibility is evaluated at read time, see 3.2), cancel upcoming accepted seats; Shared Expenses remain.
- MongoDB transactions where related updates must succeed or fail together.

### 3.2 Dependency rules

**[Team decision]** `A -> B` means: *module A may import and call B's service interface to read or change B's data.* B must not import A.

**Contact Visibility policy.** A small shared component at the lowest level (Level 0 below), answering `canViewProfile(viewer, target)`, `canViewContact(viewer, target)` and a bulk `filterVisible(viewer, targetIds)`. It owns no data and imports no feature module. It defines two provider interfaces that owning modules implement and register at start-up (dependency inversion, wired in the composition root):

- a *block provider*, implemented by Connections;
- a *contact-access provider*, implemented by Connections (accepted Connection) and Rides (accepted, non-cancelled Seat Request).

Modules call the policy; the policy reaches Connections and Rides only through registered interfaces. This avoids Rides <-> policy and Connections <-> policy cycles. Callers: Profiles, Matching, Connections, Rooms, Rides. Shared Expenses does **not** call it (blocking does not remove expenses, BR-11). Administration reads with admin authority and bypasses student visibility.

**Blocking and profile visibility.** Blocking writes only a Block record (owned by Connections) and triggers the cascade. **No module edits profile data to hide it**; visibility is restricted at read time.

**Lifecycle coordinator.** Block, account deletion and admin removal (BR-05, BR-11, BR-12, EC-25) are handled by an application-layer coordinator above the feature modules. The HTTP endpoints for *block*, *delete account* and *admin remove account* are served by the coordinator itself. **No feature module calls the coordinator.** Because it serves these endpoints, it enforces their resource authorization (a student acts only on their own account; removal requires the admin role), consistent with ADR-003; authentication stays in the central middleware. The coordinator orchestrates only: each consequence is implemented once, in the owning module's interface.

| Level | Module | May depend on | Why |
|---|---|---|---|
| 0 | Contact Visibility policy | none (provider interfaces only) | See above |
| 1 | Authentication | Mail boundary | Sends one-time codes; owns users, allowed email endings, removed emails |
| 1 | Profiles | Policy | Returns other students' profiles only if the policy allows |
| 1 | Notifications | none | Stores and serves notifications (references plus text snapshot) |
| 2 | Connections | Authentication, Policy, Notifications | Checks recipient is verified and active; contact via the policy; raises notifications |
| 2 | Matching | Profiles, Policy | Reads current profiles; drops students the viewer must not see |
| 3 | Rooms | Matching, Connections, Profiles, Policy, Notifications | Match Score for listings (FR-06); cancels pending roommate requests when filled (BR-06) |
| 3 | Rides | Profiles, Policy, Notifications | Owner/rider details; contact visibility; seat and outcome notifications |
| 3 | Shared Expenses | Connections, Notifications | Participants must be Connected (FR-12); notifies participants |
| 4 | Administration | Authentication, Profiles, Rooms, Rides, Notifications | Reviews reports; manages email endings; applies dispute decisions through Rides; notifies |
| 5 | Lifecycle coordinator | All of the above | Orchestrates block / delete / remove |

Dependencies point **only to a lower level** and only as listed. A new arrow, or any dependency on the same or a higher level, is an architectural change needing human approval. The mail boundary, configuration, clock and transaction helper are infrastructure any module may use.

### 3.3 Transactions across modules

**[Team decision]**

- **The component that owns the use case starts the transaction.** Single-module use cases are started by the owning module's service; multi-module use cases (block, delete, remove) by the Lifecycle coordinator.
- A small shared **transaction helper** creates one context. Every module write interface accepts that context. A participant **never starts, commits or aborts** a transaction it was given. If a participant fails, the whole unit rolls back.

| Use case | Changes that commit or fail together |
|---|---|
| Accept a Seat Request | Request accepted; available seats reduced; if last seat, other pending requests cancelled; notifications written |
| Cancel a seat / ride | Seat or all requests cancelled; seats freed; contact access ends; notifications written |
| Mark a Room Listing filled | Listing status; pending roommate requests cancelled; notifications written |
| Block | Block record; pending requests cancelled; Connections removed; upcoming accepted seats between the two cancelled; notifications written (Shared Expenses unchanged) |
| Delete account / admin removal | Profile, requests, listings, rides, Connections removed; upcoming seats cancelled; expenses marked "Deleted student"; user disabled; removed email recorded (admin removal); notifications written |

Only actions that cannot be part of a database transaction, i.e. sending email, happen after commit.

### 3.4 Notification reliability

**[Team decision]** This replaces the earlier "raise after commit and retry" idea, because an in-process event raised after commit can be lost if the application stops in between.

- **In-app notifications are written inside the same transaction** as the change that causes them, through the Notifications interface. They live in the same database, so both are saved or neither is. No broker or retry mechanism is needed.
- **Time-triggered notifications** (departure, +24 h reminder) are written by the shared "settle" function in the same transaction as the state flag marking them sent; a unique index per seat and notification type prevents duplicates (ADR-005).
- **Pull model only** (EC-23): shown at next sign-in. No WebSockets or push services. Notifications hold references plus a text snapshot; the client shows "no longer available" when the referenced record is gone.
- **Email is the exception** (external side effect):
  - *One-time code email:* sent synchronously; on failure the student uses the resend flow (EC-01).
  - *Account-removal email (FR-15):* **unresolved.** Candidate: write a "pending email" record in the removal transaction and send it from the scheduled sweep, so it survives a crash. Alternative: accept a possible lost removal email at project scale. The team must choose. The candidate would need an owner and storage form for the record (ADR-002) and would widen the sweep beyond ride processing (ADR-005); neither is decided.
- Email is sent only through the single mail boundary (ADR-003).

## 4. Rationale

- Direct calls through interfaces keep the call graph readable and let callers share a transaction, which events and brokers cannot do (ASR-05).
- A levelled, downward-only dependency table keeps the graph acyclic and gives reviewers and the AI agent a checkable rule (ASR-07).
- Implementing each cascade consequence once, in its owning module, and having the coordinator only orchestrate, avoids implementing the same logic three times for block, delete and remove.
- Writing notifications in the same transaction removes a whole class of lost-notification failures with no new infrastructure (ASR-08, DRV-01).
- Provider interfaces for the policy invert the dependency, so the policy remains at the bottom of the graph.

## 5. Trade-offs and consequences

- Simple and debuggable, but needs strict discipline on interfaces and on passing the transaction context.
- Interface discipline is by convention; `AGENTS.md` must state the table and the "no new arrow" rule.
- One large transaction for account deletion is acceptable at the assumed scale (ADR-002).
- Email delivery cannot be made atomic with the database; the removal email needs the decision in "Open items".

## 6. Open items

| # | Item | Handling |
|---|---|---|
| 1 | Account-removal email reliability | **Resolved 23 Nov 2026 (HD-13):** accept possible loss: send once after commit and log failures. No pending-email record, so ADR-002 and ADR-005 are unchanged |
| 2 | "Rooms -> Connections" assumes a roommate request records the originating listing (BR-06) | Assumption on which the Rooms dependency rests |
| 3 | OQ-15 email for events other than removal | Client question unanswered. Working assumption (not a PRD requirement): in-app only, plus the account-removal email (FR-15) |
| 4 | OQ-24 blocking/deletion/removal after departure | **Resolved 23 Nov 2026 (HD-02, HD-10, HD-11; PRD v1.2 BR-11, BR-12, EC-36).** Block row: departed rides unchanged, contact visibility ends at read time. Delete/removal row: Rides also ends the student's open departed seats as Not completed and keeps their given ratings as "Deleted student" |

## 7. References

`ASR_Analysis.md` (ASR-02, 05, 07, 08), `PRD.md` (BR-05, 06, 09, 11, 12, EC-03, EC-07, EC-23, EC-25, FR-14), `Architectural_Decisions.md` Section 4.

## 8. Amendment notes (D4)

| Date | Change | Decision |
|---|---|---|
| 24 Nov 2026 | Two new **count-only** dependency arrows: Administration (L4) → Connections (L2) and Administration (L4) → Shared Expenses (L3), for the admin overview. Both point down (no cycle); only aggregate count functions are exposed, never records or who-with-whom. | HD-40 (team), AGENTS.md §4.3 |
