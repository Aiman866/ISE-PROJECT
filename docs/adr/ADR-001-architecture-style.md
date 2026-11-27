# ADR-001: Architecture Style and Client Delivery

**Status:** Accepted (the remaining open item is a deployment concern and does not change the style choice)
**Date:** 11 November 2026
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Related:** ADR-002, ADR-003, ADR-004, ADR-005 | `PRD.md` v1.3 (v1.1 at D3) | `ASR_Analysis.md` | `Architectural_Decisions.md` Section 1


> **D4 note (23 November 2026):** this ADR's Context and Rationale is kept as written at D3 (history). Open items it mentions (OQ-17, OQ-21/23, OQ-24, removal email) were resolved in D4 Stage 2; the current decisions are in the "Open items" section below, `PRD.md` v1.3 and `architecture.md` §13–14.

---

## 1. Context

The platform lets verified COMSATS, FAST and NUST students find compatible friends, study partners and roommates, and organise rooms, rides and shared bills. It is built by three people within one semester (DRV-01, C-02) and delivered as a website (C-01, NG7).

The following drivers force a decision on the overall structure:

| Driver | Why it matters here |
|---|---|
| DRV-01 | Three people, one semester. Operational complexity (many deployables, brokers, orchestration) costs time the scope does not justify. |
| ASR-05 | Seat allocation, one-active-listing and one-pending-request rules need atomic multi-step changes. |
| ASR-07 | Block, delete-account, admin removal and cancellations change data in four or five feature areas at once. Ownership must stay clear. |
| ASR-10 | One responsive web client for a 360 px phone and a 1366x768 laptop. No native app, no separate mobile API. |
| DRV-05 | Hosting is undefined (OQ-17), so the architecture should avoid hosting-specific dependencies where possible. Two deployment prerequisites remain and depend on OQ-17: a replica-set MongoDB (ADR-002) and an always-on Node process for the scheduled sweep (ADR-005). |

## 2. Alternatives considered

### 2.1 Backend style

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **Modular monolith** (one Node/Express application with enforced module boundaries) | One deployable; in-process calls; one database, so multi-step changes can share one transaction (ASR-05) and cascades can be coordinated in-process (ASR-07). This makes atomicity easier to implement but does not guarantee it: it still requires explicit transactions and conditional updates (ADR-002, ADR-004), and transactions require MongoDB to run as a replica set; easy to debug and test; fits a 3-person team | Deploys as a unit; modules can become coupled unless boundaries are enforced; no independent scaling | **Selected** |
| Microservices | Independent deployment and scaling | Network calls and distributed transactions for seat allocation and cascades (ASR-05, ASR-07); operational cost not justified by the scope (DRV-01) | Rejected |
| Layered application with no module boundaries | Simplest to start | Features share everything; cascades become tangled (ASR-07); weak ownership, which is risky with AI-generated code | Rejected as a standalone style |

### 2.2 Client delivery

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **React single-page app + REST API (Express)** | Matches MERN; one responsive client (ASR-10); UI separated from rules | Business rules must stay on the server | **Selected** |
| Server-rendered pages | Less client code | Not what the MERN stack provides | Not selected |

## 3. Decision

**[Team decision]**

- The backend is a **modular monolith** with **layered architecture inside each module** (route/controller, then service, then data access). Layering is internal organisation, not a separate deployment style.
- Feature modules: **Authentication, Profiles, Matching, Connections (including blocking), Rooms, Rides, Shared Expenses, Notifications, Administration.**
- The frontend is **one React app** talking to Express over HTTP/JSON. No native app and no separate mobile API.
- Two cross-cutting components exist besides the feature modules: the **Contact Visibility policy** and the **Lifecycle coordinator**. Their placement and rules are specified in ADR-004; their security role is in ADR-003.
- Ride completion, no-show handling and ratings belong to the **Rides module**, as a sub-component with its own seat state machine. This keeps seat counts, request status and completion state under one owner (ASR-05, ASR-06).

## 4. Rationale

- A single deployable with one database is the simplest structure that makes ASR-05 (shared transaction boundary) and ASR-07 (in-process cascade coordination) achievable. It does not by itself guarantee atomicity; that is provided by the transaction and conditional-update rules in ADR-002 and ADR-004.
- Enforced module boundaries answer the main weakness of a monolith. Each module owns its data and exposes a service interface; other modules never touch its collections (ADR-002, ADR-004).
- A client-side React app with a REST API keeps one responsive client for both viewport classes (ASR-10) and matches the agreed MERN stack. Because the rules live on the server, the UI never duplicates logic that belongs there (visibility, scoring).
- No component in the PRD calls for independent scaling, so the main benefit of microservices has no demand behind it.

## 5. Trade-offs and consequences

**Positive**
- One deployment unit; simple local setup and demo.
- In-process calls are traceable and testable; callers can share one transaction.

**Negative / risks**
- Boundaries are enforced by convention and review, not by the network. `AGENTS.md` must state them as rules, and reviews must check them.
- No independent scaling. Acceptable at the assumed project scale (ADR-002, sizing assumption).
- Rules must stay out of the React app. Any visibility, scoring or time logic in the client is a defect.

## 6. Open items

| # | Item | Handling |
|---|---|---|
| 1 | OQ-17 hosting | **Resolved 23 Nov 2026 (HD-08):** MongoDB Atlas + the app running on the team laptop for the demo. Style choice unchanged |

## 7. References

`ASR_Analysis.md` (ASR-05, ASR-07, ASR-10, DRV-01, DRV-05), `PRD.md` (C-01, C-02, NG7, NFR-04), `Architectural_Decisions.md` Section 1.
