# ADR-002: Data Persistence and Data Ownership

**Status:** Accepted (the open items below are client questions, hosting and implementation details; they do not change the persistence decision)
**Date:** 11 November 2026
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Related:** ADR-001, ADR-003, ADR-004, ADR-005 | `PRD.md` v1.3 (v1.1 at D3) | `ASR_Analysis.md` | `Architectural_Decisions.md` Section 2


> **D4 note (23 November 2026):** this ADR's Context and Rationale is kept as written at D3 (history). Open items it mentions (OQ-17, OQ-21/23, OQ-24, removal email) were resolved in D4 Stage 2; the current decisions are in the "Open items" section below, `PRD.md` v1.3 and `architecture.md` §13–14.

---

## 1. Context

The system stores profiles, relationships, listings, rides, seat requests, expenses, reports and notifications. Several PRD rules say "first saved wins" and several invariants can be broken by two valid concurrent requests.

| Driver | Why it matters here |
|---|---|
| ASR-05 | Seat counts (BR-08, BR-18), one pending request per pair per category (BR-03), one active Room Listing per student (BR-06), no overlapping Ride Offers (BR-07). Multi-step changes must succeed or fail as a unit. |
| ASR-04 | Match results within 3 s; profiles load within 2 s (NFR-02). |
| ASR-07 | Cascades touch many collections; ownership must be clear. |
| ASR-09 | Reporter and rider identity must be stored but not reachable from student-facing views. |
| DRV-04 | Some data survives deletion (Shared Expenses as "Deleted student", removed-email list, report records). |
| DRV-05 / OQ-17 | Hosting is undefined. |

## 2. Alternatives considered

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **Document store (MongoDB)** | Flexible profile and preference documents; native fit with Node/Express; multi-document transactions and unique/partial indexes | Relationships need extra queries; consistency is the developer's job; **transactions need a replica set** | **Selected** |
| Relational store (e.g. PostgreSQL) | Strongest fit for constraints and joins (seat counts, uniqueness, overlap) | Outside the chosen MERN stack | Considered; not selected |
| Mixed (relational + document) | Best tool per data type | Two stores with no shared transaction boundary (ASR-05, DRV-01) | Rejected |

ASR-05 is the requirement that favours a relational store most. MongoDB is acceptable because the scale is small, transactions and unique indexes cover the invariants, and the team is committed to MERN. The cost is that the team must use those features deliberately.

## 3. Decision

**[Team decision]** Use **MongoDB**, one collection per concept, each **owned by exactly one module**. Match Scores are **not stored** (ADR-005).

| Collection | Data | Owning module |
|---|---|---|
| Users | University email, verification and account status | Authentication |
| Profiles | Degree, semester, interests, preferences, contact details | Profiles |
| ConnectionRequests | Sender, receiver, category, status | Connections |
| Connections | Connected students, category | Connections |
| RoomListings | Location, rent, places, status | Rooms |
| RideOffers | Owner, route, departure time, seats | Rides |
| SeatRequests | Rider, Ride Offer, status | Rides |
| SharedExpenses | Payer, amount, participant shares | Shared Expenses |
| Reports | Reporter, reported student, reason | Administration |
| Notifications | Recipient, details | Notifications |

**[Team decision]** Data the PRD requires that the first draft did not list. The *data* is required. Two separate matters apply to each item: **ownership** (which module owns it, decided below and relied on by ADR-004) and **storage form** (separate collection or fields inside an existing document). Where the table gives two options for the storage form, the final choice is an implementation detail that does not change ownership or the choice of MongoDB (Open item 6).

| Data | Required by | Storage form | Owner |
|---|---|---|---|
| Blocks | FR-05, BR-05, BR-14 | Own collection | Connections |
| One-time verification codes (hashed, expiring) | FR-01, EC-01 | Own collection or fields on Users | Authentication |
| Allowed email endings | FR-15, EC-26, BR-01 | Own collection (runtime data, not constants) | Authentication (admin edits through its interface) |
| Removed emails | BR-15 | Own collection; survives deletion of the student's other data | Authentication (written by the Lifecycle coordinator) |
| Seat confirmation marks, outcomes, no-show count | BR-23, BR-24 | Fields on SeatRequests | Rides |
| Ratings and rating challenges | BR-25 to BR-27 | Own collection or embedded | Rides |
| Ride disputes | BR-27 | Own collection or status on SeatRequests | Rides (admin decision applied through Rides' interface) |

Allowed endings and removed emails are owned by Authentication, not Administration, so Authentication never depends on Administration (ADR-004).

**[Team decision] Invariants are enforced where the data lives**, not only in application checks:

- **Unique/partial indexes:** one pending request per pair per category (BR-03); one active Room Listing per student (BR-06).
- **Atomic conditional update for seat allocation** so two simultaneous acceptances cannot both take the last seat (BR-08, EC-15). Available seats are derived (seats offered minus accepted). If an accepted-seat counter is kept, it must be updated in the same transaction as the Seat Request, and the update must atomically guard the available capacity on the Ride Offer document.
- **Ride Offer overlap (BR-07)** cannot be a simple index. The check needs a concurrency-safe guard so simultaneous requests cannot create overlapping active offers for the same student.

**[Team decision]** Multi-step changes use **MongoDB transactions** (ADR-004, Section 3.1). **Deployment prerequisite:** transactions require MongoDB to run as a **replica set**, including in local development. This ties the decision to hosting (OQ-17) and must appear in the setup instructions.

**[Team decision]** Shared Expense participants are stored as **references that can resolve to a "deleted student" state**, not as copies of profile data (BR-12, DRV-04).

**[Assumption]** Sizing (OQ-13 unanswered): hundreds to a few thousand students and tens of concurrent users, on test data. This is a team estimate for design purposes, **not a client requirement**, and will be stated in `architecture.md`.

## 4. Rationale

- Flexible documents suit evolving profile fields and option lists (ASR-11).
- Single-owner collections make ASR-07 enforceable: cascades go through interfaces, never through shared tables.
- Putting invariants in indexes and atomic updates means correctness does not depend on every code path remembering a check (ASR-05).
- Collection sizes are expected to be small (sizing assumption above), so no extra store (cache, search engine) is justified (DRV-01).

## 5. Trade-offs and consequences

- Relationships and consistency need more care than in a relational store. The team must use transactions, unique indexes and conditional updates deliberately.
- **Transactions require a replica-set deployment, including local development** (deployment prerequisite, Section 3). Until OQ-17 is decided, this is an open deployment concern.
- Reports store reporter and reported identity (needed by the admin). Student-facing code must never read them; views are shaped per role on the server (ADR-003).
- One large transaction for account deletion is acceptable at the assumed scale.

## 6. Open items

| # | Item | Handling |
|---|---|---|
| 1 | OQ-17 hosting (replica-set MongoDB) | **Resolved 23 Nov 2026 (HD-08):** MongoDB Atlas free tier, which is a replica set |
| 2 | OQ-13 sizing | Client question unanswered. The sizing assumption in Section 3 stands as a team assumption, not a client requirement, and will be stated in `architecture.md`; revisit if the client gives a larger figure |
| 3 | OQ-10 / OQ-18 retention of reported content and post-deletion data | Client question unanswered. No assumption is recorded yet; any assumption the team sets is to be labelled as such in `architecture.md` |
| 4 | OQ-21 / OQ-23 overlap gap and how far ahead rides may be posted | **Resolved 23 Nov 2026 (HD-03, HD-12):** overlap = same departure date and time; past refused; no upper limit (PRD v1.2 BR-07) |
| 5 | Mechanism for the BR-07 overlap guard | **Resolved 23 Nov 2026:** partial unique index on (owner, departure time) for active Ride Offers |
| 6 | Final storage form (separate collection vs embedded fields) for items listed with two options | Implementation detail; ownership is already fixed |

## 7. References

`ASR_Analysis.md` (ASR-04, 05, 07, 09, DRV-04, DRV-05), `PRD.md` (BR-03, 06, 07, 08, 12, 15, 18, NFR-02), `Architectural_Decisions.md` Section 2.

## 8. Amendment notes (D4)

| Date | Change | Decision |
|---|---|---|
| 25 Nov 2026 | Two new collections for saved searches with in-app alerts: **RoomSavedSearches** owned by Rooms and **RideSavedSearches** owned by Rides (one owner each; deleted with the account). | HD-44 Q7 (team), PRD D-33, AGENTS.md §4.1 |
