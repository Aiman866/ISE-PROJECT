# Slice S05 — Connection requests, contact sharing & notifications

| Field | Value |
|---|---|
| Slice ID | S05 |
| Requirement(s) | FR-04, FR-14 (base), BR-03, BR-04, NFR-03, EC-05, EC-06, EC-23, EC-24, PRD D-09 (unordered pair), D-18 (no expiry, re-request allowed) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| Other contributors | — |
| plan.md version at start | v09 |
| plan.md version at end | v10 |
| Git branch | `slice/S05-connections` |
| Status | **Accepted & integrated** (23 Nov 2026, after 1 Revise loop) |

---

## Step 1 — Select slice
Next in plan order (P1). Depends on S03 (profiles of other students + the policy). It delivers goal G3 ("connect safely: contact details only after both agree") and is the base for blocking (S06), roommate requests from listings (S09) and Shared Expenses (S12, needs Connections).

## Step 2 — Load context
- **PRD:** FR-04, FR-14, §11.4 (flow, EC-05, EC-06), §11.14 (EC-23, EC-24), BR-03, BR-04, NFR-03, AC-FR04-1/2/3, AC-FR14-1, glossary 6.2–6.3, D-09, D-18.
- **architecture.md:** §5.2 (policy providers), §6.3 Notifications (Level 1: one raising interface, accepts the caller's transaction, pull model, reference + text snapshot), §6.4 Connections (Level 2: depends on Authentication, Policy, Notifications; **not** on Profiles), §7.4 transactions, §7.5 notifications, §9.3 invariants at the data layer.
- **ADRs:** ADR-002 (indexes), ADR-003 (contact only through the policy), ADR-004 (dependency table, transaction helper, notifications in the same transaction).
- **AGENTS.md:** §4.3 (easy mistake: Connections does **not** depend on Profiles), §8, §9.
- **Prior code:** policy (S03), Profiles public view, Auth session/service.

### Design decisions for this slice (AI proposals, flagged for review)
1. **New shared infrastructure: transaction helper** (`withTransaction`), used for the first time here: accepting a request updates the request, creates the Connection and writes the notification in **one** MongoDB transaction (ADR-004).
2. **New module: Notifications** (Level 1). Other modules raise notifications only through its interface, inside their transaction. Pull model: the list is read when the student opens it; no push/WebSockets. Clearing removes only the notifications that were shown (EC-24).
3. **Contact details flow through the policy, not through Connections.** Connections registers a *contact-access provider* ("these two have a Connection"). The Profiles public view then includes the contact number **only if** `policy.canViewContact` says yes. Connections never reads Profiles.
4. **Names in lists without breaking the dependency rule:** Connections returns user ids; the page fetches the people through a new bulk, policy-guarded Profiles read (`GET /api/profiles?ids=…`). Notification texts are generic ("You have a new friend connection request") with a link, because Connections may not read names.
5. **Invariants in the database:** a partial unique index makes "one pending request per unordered pair per category" impossible to break even with simultaneous requests (BR-03, D-09, EC-05); a unique index on Connections prevents duplicates; accepting uses a conditional update (pending → accepted only once).
6. **Rules:** cannot request yourself, an unverified/removed account, or someone you are already connected with in that category; a new request after a rejection or withdrawal is allowed (D-18); requests never expire (D-18).

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR04-1 | Friend request sent and accepted → a friend Connection exists, both see each other's contact number, neither sees the other's university email. |
| AC-FR04-2 | Sender withdraws a pending request → it no longer appears for the recipient; no Connection. |
| AC-FR04-3 | Recipient rejects → no Connection, sender notified, no contact shared. |
| AC-FR14-1 | Recipient opens notifications (the request notification is there), clears them → gone. |
| S05-5 (BR-03, D-09, EC-05) | Only one pending request per pair per category, whichever direction; different categories are independent. |
| S05-6 (NFR-03) | Before acceptance, the profile never shows a contact number; after acceptance it does, for both. |
| S05-7 | Only the recipient may accept/reject; only the sender may withdraw; only pending requests can change. |

Planned checks: `tests.md`.

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (send / withdraw / accept / reject, connections list with contacts, notifications list + clear, Connect button on profiles; block = S06)
- [x] Linked requirement(s)
- [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL.** Reason: first cross-module transaction, first real policy provider (controls who sees phone numbers), concurrency rule at the data layer, and a new module. High importance for G3 and NFR-03.

## Step 5 — AI implementation
Human go-ahead ("ok", design points approved). HITL. Prompts `prompts.md` P1–P2; iterations `iterations.md`.

Built:
- **server:** `infrastructure/transaction.js`; `modules/notifications/` (L1); `modules/connections/` (L2: models + indexes, service, contact-access provider); `policy.contactVisibleIds`; Profiles: contact number via the policy, bulk `GET /api/profiles?ids=`; Auth: `isActiveStudent`; composition root wiring in dependency order.
- **client:** `pages/students/ConnectPanel.jsx`, `pages/connections/ConnectionsPage.jsx`, `pages/notifications/NotificationsPage.jsx`, `notifications/NotificationsContext.jsx` (bell count), top-bar links.
- **docs:** S05 data model, API, wireframes.

## Step 6 — Checks
Automated **147/147** (22 new: functional, negative, EP, 2 concurrency races, 1 rollback). Dev-server smoke test OK. Manual T17 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR04-1/2/3, AC-FR14-1  - [x] BR-03 incl. simultaneous requests  - [x] NFR-03 before/after acceptance  - [x] permissions, EP on inputs
Result: **PASS** (T17 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Connections imports only its models, shared errors, the transaction helper (grep) — **no Profiles**; Authentication, policy and Notifications are injected per the dependency table
- [x] Notifications (L1) imports no module; its model is used nowhere else (grep)
- [x] Invariants at the data layer: partial unique index (BR-03), unique Connection index, conditional status updates
- [x] Request + Connection + notification in one transaction; participants receive the session and never commit/abort (ADR-004) — proven by T15
- [x] Contact details only through the policy, evaluated at read time; no email in any response
- [x] Pull model, no push/WebSockets; no new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01–S04 tests pass (125). Profiles' public view unchanged for unconnected students.
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Revise** | Aakash Ijaz | Sent a study-partner request to demo student Ayesha and accepted it from her account. Found an empty red error box on the sign-in page; asked whether to add in-app chat. Fixes + WhatsApp intro message (HD-32) in `iterations.md` #4–#6. |
| 2 | **Accept** | Aakash Ijaz | "ok lestsgoooo" after the fixes. |

Unnecessary functionality? In-app chat deliberately **not** built (NG3, HD-32). Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S05-connections` merged into `main` and pushed (git log "Merge slice S05").

## Step 9 — Context updates
- `plan.md` v09 → **v10**: S05 Accepted; S06 next.
- Decision HD-32 (no in-app chat, WhatsApp intro message) recorded as a CCP trade-off. Design docs updated (data model, API, wireframes). No ADR change: the transaction helper, Notifications module and first real policy provider follow ADR-003/004 as written.
