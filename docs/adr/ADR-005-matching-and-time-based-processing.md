# ADR-005: Matching Engine and Time-Based Processing

**Status:** Accepted (the open items in Section 6 are hosting, client questions and a PRD gap; they do not change the matching or hybrid time-processing decisions)
**Date:** 11 November 2026
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Related:** ADR-001, ADR-002, ADR-003, ADR-004 | `PRD.md` v1.3 (v1.1 at D3) | `ASR_Analysis.md` | `Architectural_Decisions.md` Sections 5 and 6


> **D4 note (23 November 2026):** this ADR's Context and Rationale is kept as written at D3 (history). Open items it mentions (OQ-17, OQ-21/23, OQ-24, removal email) were resolved in D4 Stage 2; the current decisions are in the "Open items" section below, `PRD.md` v1.3 and `architecture.md` §13–14.

---

## 1. Context

Two parts of the product are algorithmically or temporally demanding, and the AI agent is likely to get them subtly wrong without an explicit decision.

| Driver | Why it matters here |
|---|---|
| ASR-03 | Match Score has exact rules (BR-20 to BR-22) with worked examples in Appendix A. The same scoring is needed by candidate search (FR-03) and Room Listing search (FR-06). |
| ASR-04 | Results within 3 s (NFR-02). Load size is unspecified (OQ-13). |
| ASR-11 | Weights, windows and thresholds changed between PRD v1.0 and v1.1. |
| ASR-06 | The ride lifecycle must change state without any user action: 48 h window closing, automatic dispute routing, departure and +24 h reminders, correct no-show count (BR-23 to BR-27). |
| ASR-08 | Time-triggered notifications must not be duplicated. |
| OQ-17 / DRV-05 | Hosting decides whether an always-on background process is possible. |

---

## Part A: Matching

### A.1 Alternatives considered

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **Compute on request** | Always current (BR-02, BR-21.5); nothing to invalidate; simplest | Repeated work as users grow | **Selected** |
| Store scores, update on profile change | Fast reads | Pairwise storage grows; invalidation on every edit | Rejected |
| Cache with invalidation | Faster repeated searches | Complexity not justified at assumed scale | Not now |

### A.2 Decision

**[Team decision]**

- A Node.js **Matching module** computes Match Scores **on request** from current profile data, separately for friend, study partner and roommate.
- **One centralised scoring engine** is used for all scores, so rules, per-category criteria, incomplete-profile handling, descending sort and tie-breaking are consistent.

**Formula and input scale.** `Match Score = sum(w_i * m_i) / sum(w_i) * 100`, where each similarity `m_i` is in **[0, 1]**. With the category weights summing to 100 (BR-20) this equals BR-20's `sum(weight * similarity)` and gives 0 to 100. Similarities are **not percentages**; multiplying by 100 again with percentage inputs would be wrong. Weights and similarity rules are exactly those in BR-20 and are not changed here.

**[Team decision]**

1. **Pure scoring component** with no HTTP, UI or storage dependency, shared by FR-03 and FR-06. Appendix A of the PRD becomes its automated tests.
2. **Missing data follows BR-21, not partial scores.** Candidates lacking a category field are left out; a searcher lacking one sees no results; Room Listing search keeps the listing, shows "Match Score not available", and orders it last.
3. **Exact arithmetic.** BR-20 requires exact fractions or at least four decimals with half-up rounding (67.5 becomes 68). Plain floating point risks breaking this, so it is a design constraint.
4. **The engine returns more than the rounded score.** BR-22 needs unrounded per-field contributions, then same-university, then registration date and account ID.
5. **Pre-filter before scoring** (degree, semester, same-gender limit, completeness) and load candidates in **one query**, not one per candidate (ASR-04).
6. Matching reads profiles through the Profiles interface, filters through the Contact Visibility policy (bulk `filterVisible`), and never modifies profiles.
7. Weights, similarity parameters and option lists live in central configuration (ASR-11).

### A.3 Rationale and trade-offs

- Compute-on-request is always correct, which matters because BR-02 and BR-21.5 require current profile data. Stored or cached scores would add invalidation logic for little benefit at project scale.
- A pure shared engine makes Appendix A directly testable and prevents two copies diverging.
- Cost: work repeats per search and may slow as users grow. Acceptable at the assumed scale (ADR-002); revisit if OQ-13 is answered with a large number.

---

## Part B: Time-based processing

### B.1 Alternatives considered

| Alternative | Advantages | Disadvantages |
|---|---|---|
| On-request validation only | Simple; no scheduler | State does not change while nobody uses the system |
| Scheduled jobs only | Automatic processing | Needs scheduling; a missed run leaves stale state |
| **Hybrid** (on-request validation + scheduled sweep) | Correct on every read and still handles idle periods | More moving parts |

### B.2 Why on-request alone is not enough

| PRD rule | What must happen with no user action |
|---|---|
| BR-23 | When the 48-hour window closes, the seat outcome (Completed, No-show, Disputed, Not completed) is set |
| BR-27 | A Disputed seat goes to the admin automatically at window close |
| BR-23 | Departure notification; reminder 24 hours later if a student has not marked |
| BR-24 | The no-show count must be correct whenever shown |

### B.3 Decision

**[Team decision]** Time rules are checked on request: Express services compare the current time with departure time and status when a student searches, requests, cancels, confirms or rates. Scheduled background jobs may be used for events needing automatic processing.

**[Team decision] Hybrid design:**

1. **One idempotent "settle" function** in the Rides module applies every time-based transition due for a seat. It is called **lazily** whenever a seat, ride, rating or the admin queue is read or changed, so results are right even if the scheduler is down.
2. **A periodic sweep** inside the Node app calls the same function for seats with passed deadlines and writes the due notifications.
3. **Injectable clock**, so exact boundaries (48 h, 24 h, 7 days, "exactly accepted") are testable.
4. Transitions are **conditional** ("move from state X to Y only if still in X"), and time-triggered notifications are protected by a unique index, so running the function twice changes nothing the second time.
5. The seat state machine is **owned by the Rides module** only (ADR-001).
6. Time-triggered notifications are written in the same transaction as the state flag (ADR-004).
7. Blocking, deletion or removal **after departure** (OQ-24): **resolved 23 Nov 2026** (PRD v1.2 BR-11, BR-12, EC-36): a block does not change seat state; deletion/removal ends the student's open seats as Not completed.

### B.4 Rationale and trade-offs

- Lazy evaluation gives **correctness**; the sweep gives **timeliness**. Together they avoid a heavier job system (DRV-01).
- Idempotent, conditional transitions make duplicate runs harmless for state.
- Lazy settling alone keeps seat state correct whenever it is read, but it does not deliver departure notifications or 24-hour reminders on time, or process an idle system automatically. Rules that require automatic processing therefore rely on the sweep, and so on an always-on process.
- Cost: one more component to test, and a hosting assumption (an always-on process for the sweep, OQ-17).

---

## 5. Consequences (both parts)

- `AGENTS.md` must state: scoring logic exists in one place with no HTTP/UI/storage dependency; time rules use an injectable clock and idempotent, conditional transitions; no scheduler library or push channel without approval.
- Tests: Appendix A (match scores) and Appendix B (ride walk-throughs) become the primary automated test data.

## 6. Time-processing questions and open items

| Question | Answer | Status |
|---|---|---|
| Do we add a scheduler dependency? | **No library.** Use a native Node timer for the sweep. A library only through the normal "new dependency" approval. | [Team decision] |
| Will the hosting keep the app running? | The sweep needs an always-on Node process. Sleeping or serverless hosts would stop it. For the demo, use an always-on machine or host. Without the sweep, lazy settling still keeps state correct on read, but notifications and automatic processing are no longer timely. | Resolved 23 Nov 2026 (HD-08): the app runs on the team laptop during the demo |
| What if the app is offline when an event is due? | Lazy settling fixes state on the next read, and a **catch-up sweep runs at start-up**. Outcomes use stored timestamps, so late processing gives the same result. Reminders may arrive late but are not sent twice. | [Team decision] |
| Could several instances run the same job? | **[Assumption]** A single application instance at project scale. Idempotent transitions make a duplicate run harmless for state, but do not stop two instances doing the same work. If more than one instance is ever deployed, a lease or claim mechanism is a new architectural decision. | Team assumption |

Remaining open item: **OQ-13** (sizing for Part A; client question unanswered). **OQ-17** resolved 23 Nov 2026 (HD-08: Atlas + app running on the team laptop, so the sweep runs while the app is up). **OQ-24** resolved 23 Nov 2026 (see B.3 item 7).

## 7. References

`ASR_Analysis.md` (ASR-03, 04, 06, 08, 11), `PRD.md` (FR-03, FR-06, FR-11, BR-20 to BR-27, Appendix A, Appendix B), `Architectural_Decisions.md` Sections 5 and 6.
