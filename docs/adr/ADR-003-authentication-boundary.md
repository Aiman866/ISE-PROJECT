# ADR-003: Authentication Boundary, Authorization and Contact Visibility

**Status:** Accepted (the sign-in method is recorded as a team assumption pending the client's answer to OQ-14; this does not change the authentication-boundary decision)
**Date:** 11 November 2026
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606)
**Related:** ADR-001, ADR-002, ADR-004 | `PRD.md` v1.3 (v1.1 at D3) | `ASR_Analysis.md` | `Architectural_Decisions.md` Section 3


> **D4 note (23 November 2026):** this ADR's Context and Rationale is kept as written at D3 (history). Open items it mentions (OQ-17, OQ-21/23, OQ-24, removal email) were resolved in D4 Stage 2; the current decisions are in the "Open items" section below, `PRD.md` v1.3 and `architecture.md` §13–14.

---

## 1. Context

The product's value is trust: genuine verified students only, and contact details shared only after both sides agree.

| Driver | Why it matters here |
|---|---|
| ASR-01 | Every non-registration operation needs a verified-student check. One forgotten check would expose all data. |
| ASR-02 | Contact visibility depends on a relationship that can change at any time (accept, block, delete, cancel). The rule applies in Connections and Rides, so it cannot live in one feature module. |
| ASR-09 | The same record is shown differently to rider, owner, other student and admin. Anonymity must not rely on the UI hiding fields. |
| DRV-02 | Email delivery is the one external dependency, used for one-time codes and the account-removal notice. |
| C-03 | Verification must use an official university email and a one-time code. |
| OQ-14 | The sign-in method after verification is not specified. |

## 2. Alternatives considered

| Alternative | Advantages | Disadvantages | Verdict |
|---|---|---|---|
| **Central authentication at one entry point (Express middleware); modules enforce resource authorization** | One enforced authentication boundary (ASR-01); admin and student separated early | Resource-level rules still depend on each module being correct | **Selected** |
| Per-module authentication checks | No shared component | One missed check leaks data; duplicated logic | Rejected |
| Third-party identity (e.g. Google/OAuth) | Less code | C-03 requires university email plus one-time code; adds an external dependency (DRV-01, DRV-02) | Rejected |

Central middleware guarantees that **every protected route is authenticated** and distinguishes verified student from admin. It does **not** decide resource-level permissions (who may edit this listing, who may see this contact). Each module still enforces those, and the Contact Visibility policy centralises the rules that cross modules.

## 3. Decision

**[Team decision]**

- **Verification:** registration with an official COMSATS, FAST or NUST email, domain check against the allowed endings, a one-time code, and verified status on correct entry within its validity period.
- **Authentication is centralised in Express middleware.** Modules enforce resource permissions:
  - only verified students reach student features;
  - only owners edit their Room Listings and Ride Offers;
  - only the payer changes Shared Expense paid status;
  - only admins reach administrative functions.
- **Contact details** are shown only after an accepted Connection or accepted Seat Request. Access ends when the Connection is removed, a block occurs, or the seat or ride is cancelled. The university email is never shown to other students.
- Controls: backend authorization on protected routes, input validation, HTTPS, restricted queries, secure storage of credentials.
- Known limits: email verification does not guarantee trustworthy behaviour; a student may keep contact details seen before access was revoked.

**[Assumption]** Sign-in after verification (OQ-14): **email + password after one-time-code verification**. The PRD does not set this. It is a team-approved working assumption, not a PRD requirement, and stays labelled as such until the client answers OQ-14.

**[Team decision]**

1. **Contact Visibility policy** (ASR-02): one authoritative component answering "may A see B's profile or contact details now?". It owns no data and imports no feature module; it reaches Connections and Rides only through provider interfaces they register at start-up (placement and call direction in ADR-004).
2. **Contact details and university email never travel in ordinary profile reads.** Only the policy may allow contact details into a response.
3. **Role-specific views are built on the server** (ASR-09): the owner's view of a rating omits the rider's name; the reported student never receives reporter identity; the average rating is shown only after three ratings.
4. **Email delivery sits behind one mail boundary** (DRV-02) that can be stubbed in tests. No module calls an email library directly.
5. Allowed email endings are **runtime data** edited by the admin (FR-15), not constants. Removed emails persist after account removal (BR-15). Ownership by Authentication is set in ADR-002.

**[Assumption]** Verification-code values (OQ-12): code valid for **10 minutes**; **5** wrong attempts, then a new code is required; **60 seconds** wait before resending. These are team assumptions, not client-confirmed, and live in central configuration (ASR-11).

## 4. Rationale

- A single authentication boundary makes "forgot a check" a structural impossibility for authentication, which is the highest-priority security concern (ASR-01).
- Splitting authentication (central) from resource authorization (in modules) is honest about what middleware can and cannot know.
- A single visibility policy prevents the rule being duplicated and drifting between Connections and Rides (ASR-02), and it is testable independently of the UI.
- Evaluating visibility at read time means revocation takes effect immediately without a propagation step. Blocking never edits profile data.
- Server-side shaping is the only way to keep rider and reporter identity unreachable from student-facing interfaces (ASR-09).

## 5. Trade-offs and consequences

- Central middleware is safe by default but is a critical piece to test thoroughly.
- Read-time visibility checks add work to every endpoint that returns people. These must stay within NFR-02 limits, so the policy offers a bulk `filterVisible` for search results.
- Resource authorization remains each module's responsibility; reviews must check it.
- Two cross-module dependency directions must be handled with provider interfaces to avoid import cycles (ADR-004).
- Admin bypasses student visibility; admin routes must be tested separately.

## 6. Open items

| # | Item | Handling |
|---|---|---|
| 1 | **OQ-14** sign-in method | Client question unanswered. "Email + password" remains a labelled team assumption; revisit if the client answers differently |
| 2 | **OQ-12** code validity, attempts, resend wait | Client question unanswered. The values above are team assumptions held in central configuration |
| 3 | **OQ-15** email for events other than removal | Unanswered. Working assumption (not a PRD requirement): in-app notifications only, plus the account-removal email (FR-15) |

## 7. References

`ASR_Analysis.md` (ASR-01, 02, 09, DRV-02), `PRD.md` (FR-01, FR-15, NFR-03, BR-01, BR-04, BR-05, BR-13, BR-15, BR-25, C-03), `Architectural_Decisions.md` Section 3.
