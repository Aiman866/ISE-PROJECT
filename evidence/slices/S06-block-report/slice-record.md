# Slice S06 — Block & report

| Field | Value |
|---|---|
| Slice ID | S06 |
| Requirement(s) | FR-05, BR-05, BR-11 (seat part later, S11), BR-13, BR-17, NFR-03, EC-06, EC-07 (expense part later, S12), PRD D-03 (report reason 10–500 chars) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| Other contributors | — |
| plan.md version at start | v10 |
| plan.md version at end | v11 |
| Git branch | `slice/S06-block-report` |
| Status | **Accepted & integrated** (23 Nov 2026, first review) |

---

## Step 1 — Select slice
Next in plan order (P1). Depends on S05 (Connections, requests, policy provider). Completes goal G3 (withdraw/block/report). It introduces the **Lifecycle coordinator** (needed again for delete account S13 and admin removal S07) and the **Administration** module (reports; admin review is S07).

## Step 2 — Load context
- **PRD:** FR-05, §11.5 (flow, EC-07, EC-08), BR-05, BR-11, BR-13, BR-17, AC-FR05-1, AC-FR05-2, D-03.
- **architecture.md:** §5.2 Lifecycle coordinator (Level 5: serves the block endpoint, starts the transaction, only orchestrates; no module calls it), §6.4 Connections (owns Blocks; exposes cancel pending / remove Connections / record block), §6.9 Administration (Level 4: owns Reports; reporter identity never reaches the reported student), §7.4 transaction table (Block row), §6.12 dependency table.
- **ADRs:** ADR-003 (blocking writes only a Block record; visibility evaluated at read time; server-side role views), ADR-004 (coordinator rules; Block row; OQ-24 decided: departed rides unaffected except contact).
- **AGENTS.md:** §5.2 (coordinator), §4.2 (reporter identity never in student responses), §8.
- **Prior code:** Connections (S05), policy (block provider slot from S03), Notifications.

### Design decisions for this slice (AI proposals, flagged for review)
1. **Lifecycle coordinator** (`server/src/lifecycle/`, Level 5) serves `POST /api/students/:userId/block`. In **one transaction** it calls Connections to: record the Block, cancel pending requests between the two (all categories), remove their Connections. Upcoming shared ride seats are added to this same use case in S11 (BR-11); Shared Expenses are never touched (BR-11). The coordinator contains no business rules of its own.
2. **Connections registers the block provider** with the policy. A block hides the two students **from each other in both directions** (profiles, matches, requests, contact) — safer than one-way, and BR-05's "blocked student cannot see the blocker" is a subset of it.
3. **No notification for a block** (the PRD does not ask for one; telling someone they were blocked could cause conflict). Cancelled requests simply disappear.
4. **Unblocking is not provided** (the PRD does not mention it — same "not provided" treatment as D-17). Recorded as an assumption in plan v11 for the team to confirm.
5. **Reports** live in a new **Administration** module (Level 4). Students submit `POST /api/reports { reportedUserId, reason }` (10–500 characters). One open report per reporter → reported student (no spamming). A report can still be filed after blocking (the "Block & report" option does both). The admin list endpoint (`GET /api/admin/reports`, admin only) is added now so AC-FR05-2 can be verified; the admin **screens** and dismiss/remove come in S07.
6. **Anonymity (BR-13):** no student-facing endpoint ever returns reports; the reported student is not notified and their account stays active.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR05-1 | With a Connection and a pending study-partner request between them, A blocks B → Connection removed, request cancelled, contact no longer visible, B can no longer see A's profile or send A a request. |
| AC-FR05-2 | A reports B with a reason → the report (with the reason) is in the admin's report list; B cannot see who reported them. |
| S06-3 | After a block, neither student appears in the other's matches or Connections; blocking twice is refused clearly. |
| S06-4 (BR-13) | The reported student's account stays active; no student endpoint exposes reports. |
| S06-5 (D-03) | Report reason must be 10–500 characters; cannot report yourself or an unknown student. |
| S06-6 (ADR-004) | Block is all-or-nothing: if one step fails, nothing changes. |

Planned checks: `tests.md`.

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (block with cascade, report with reason, minimal admin report list API; admin screens = S07; seats = S11)
- [x] Linked requirement(s)
- [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL.** Reason: first Lifecycle-coordinator use case (cross-module transaction), privacy rules (anonymity, two-way hiding), and two scope decisions (no unblock, no block notification) the human should confirm.

## Step 5 — AI implementation
Human go-ahead ("ok": design approved, **no unblock**, no block notification). HITL. Prompts `prompts.md` P1–P2; iterations `iterations.md`.

Built:
- **server:** Connections — `Block` model, block cascade functions taking the session, two-way block provider; `modules/administration/` (L4) — Report model, submit report, admin report list; `lifecycle/` (L5) — block use case in one transaction; Auth `getAccountSummaries`; `config.reports`; routes `/api/students/:id/block`, `/api/reports`, `/api/admin/reports` (admin only).
- **client:** `pages/students/SafetyCard.jsx` (report with reason + "also block", inline block confirmation), notice on Matches after blocking.
- **docs:** S06 data model, API, wireframes.

## Step 6 — Checks
Automated **165/165** (18 new). Dev smoke test OK. Manual T13 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR05-1 (exact PRD scenario)  - [x] AC-FR05-2  - [x] BR-13 anonymity  - [x] BR-17  - [x] BVA on reason length  - [x] negative / access cases
Result: **PASS** (T13 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Coordinator imports no feature module; Auth and Connections are injected; it only orchestrates and starts the transaction; no module imports it (grep)
- [x] Each block consequence implemented once, in Connections, receiving the session (reusable by delete account S13)
- [x] Blocking writes only a Block record; visibility decided at read time by the policy (ADR-003)
- [x] Reports owned by Administration; models not used elsewhere (grep); reporter identity only in the admin view
- [x] Admin route behind `requireAdmin`; no new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01–S05 tests pass (147). Matching/Connections now honour real blocks through the same policy as before.
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Asked where reports and blocks go and who verifies them (answered: reports → admin review in S07; blocks take effect immediately, no review), then "ok move to next one". |

Unnecessary functionality? None; unblock and block notifications deliberately not built (human decision). Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S06-block-report` merged into `main` and pushed (git log "Merge slice S06").

## Step 9 — Context updates
- `plan.md` v10 → **v11**: S06 Accepted; decisions "no unblock" and "no block notification" recorded (HD-33); process decision HD-34 (build straight after Gate 1, human review at step 7).
- No ADR change: the Lifecycle coordinator and Administration module follow architecture §5.2/§6.9 as written.
