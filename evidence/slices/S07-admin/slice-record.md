# Slice S07 — Admin: reports & email endings

| Field | Value |
|---|---|
| Slice ID | S07 |
| Requirement(s) | FR-15 (report review, dismiss, remove account, manage allowed email endings), BR-15, BR-13, BR-17, EC-25, EC-26, HD-13 (removal email sent once after commit, failure logged) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| Other contributors | — |
| plan.md version at start | v11 |
| plan.md version at end | v13 |
| Git branch | `slice/S07-admin` |
| Status | **Accepted & integrated** (23 Nov 2026) |

---

## Step 1 — Select slice
Last P1 slice. Depends on S06 (reports, Lifecycle coordinator). Delivers goal G1 ("reports are acted on by an admin") and runtime management of allowed email endings. Ride-dispute review (also FR-15) is S16.

## Step 2 — Load context
- **PRD:** FR-15, §11.15 (flow, EC-25, EC-26), AC-FR15-1, AC-FR15-2, AC-FR15-3, BR-12 (deletion behaviour that removal follows), BR-13, BR-15, BR-17, HD-13.
- **architecture.md:** §5.2 Lifecycle coordinator ("admin remove account" use case, starts the transaction, admin role), §6.1 Authentication (owns allowed endings + removed emails, sends email through the mail boundary), §6.9 Administration, §7.4 Delete/removal row, §8.2 removal email.
- **ADRs:** ADR-003, ADR-004 (removal row; email after commit), ADR-002.
- **Prior code:** S06 (reports, coordinator), Auth (seed of endings, removed-email check), Profiles, Connections, Notifications.

### Design decisions (AI, recorded; reviewed by the human at step 7 per HD-34)
1. **Remove account** is served by the **Lifecycle coordinator** (`POST /api/admin/reports/:id/remove-account`, admin only). One transaction: Auth marks the account `removed` and records the email on the removed list (BR-15); Profiles deletes the profile and photo; Connections cancels every pending request and removes every Connection of that student; Notifications deletes their notifications (EC-23); Administration marks **every open report about that student** `actioned` and notifies each reporter "your report was reviewed". After commit, Auth sends the removal email once; a failure is logged, not retried (HD-13).
2. Room Listings, Ride Offers, seats and Shared Expenses don't exist yet; S13 (delete account) adds their steps to the **same** cascade, which then also serves this use case (EC-25: "removal follows deletion"). AC-FR15-1's listing/ride part is re-checked in S13.
3. **Dismiss** (Administration): report → `dismissed`, reporter notified, reported student unchanged (AC-FR15-3).
4. **Email endings** stay owned by Authentication; Administration calls its interface. Add (domain format check, university from the fixed list), remove; changes apply on the next registration (EC-26). Existing accounts are unaffected by removing an ending.
5. Sessions of a removed account stop working immediately (the session check already re-reads the account status — S01).

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR15-1 (S07 part) | Admin removes a reported account → it can no longer sign in (and an existing session stops working), the removed student is emailed, the reporter is told the report was reviewed, re-registering with the same email is refused. (Listing/ride part → S13.) |
| AC-FR15-2 | Admin adds an ending → a student registering with it is sent a code. |
| AC-FR15-3 | Admin dismisses a report → reported account unchanged; reporter told it was reviewed. |
| S07-4 | Removal deletes the profile, connections and pending requests; other open reports about the same student are closed and their reporters told. |
| S07-5 | Only the admin can use these functions; a report can only be acted on while open. |
| S07-6 (HD-13) | If the removal email fails, the removal still stands and the failure is logged. |
| S07-7 | Ending validation: bad format, unknown university, duplicate. |

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope  - [x] Linked requirements  - [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL** (human reviews the result at step 7, HD-34). Reason: account removal is irreversible and cross-module; it must be all-or-nothing and admin-only.

## Step 5 — AI implementation
Built straight after Gate 1 (HD-34). Prompts `prompts.md` P1; iterations `iterations.md`.
- **server:** Auth — `removeAccount` (status removed + removed-email list, in the session), `sendRemovalEmail` (after commit, logged on failure), allowed-ending list/add/remove; Profiles `deleteProfile`; Connections `removeAllForUser`; Notifications `deleteAllFor`; Administration — `dismissReport`, `getOpenReport`, `closeReportsAbout` (notifies reporters), ending routes; Lifecycle coordinator — `removeReportedAccount` + shared `removeStudentData` (reused by S13).
- **client:** `pages/admin/` (AdminPage tabs, ReportsPanel with inline remove confirmation, EndingsPanel); placeholder page removed.

## Step 6 — Checks
Automated **180/180** (15 new). Dev server: admin list and endings load. Manual T11 pending.

### ✅ Gate 2 — Functional Verification
- [x] AC-FR15-1 (S07 part), AC-FR15-2, AC-FR15-3  - [x] removal cascade + other reports closed  - [x] HD-13 failed email  - [x] EP on endings  - [x] admin-only
Result: **PASS** (T11 manual pending; listing/ride part of AC-FR15-1 → S13).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Coordinator (L5) imports no feature module; all are injected; it only orchestrates and starts the transaction (grep)
- [x] Each removal consequence lives in its owning module and takes the session; email only after commit, only through the mail boundary in Auth
- [x] Allowed endings + removed emails stay owned by Authentication; Administration uses its interface (grep hits explained, iterations #4)
- [x] Admin routes behind `requireAdmin`; reporter identity only in admin views
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01–S06 tests pass (165).
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Reviewed the admin panel; during the review requested the S19 features (HD-35); then "accept both". |

## Step 8 — Integration
Merged into `main` and pushed (git log "Merge slice S07").

## Step 9 — Context updates
- `plan.md` → **v13**: S07 Accepted. AC-FR15-1 listing/ride part stays scheduled for S13.
- No ADR change.
