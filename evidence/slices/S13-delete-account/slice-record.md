# Slice S13 — Delete account (full cascade)

| Field | Value |
|---|---|
| Slice ID | S13 |
| Requirement(s) | FR-02 (delete), BR-12, BR-16, BR-17 (report closed when the reported account is deleted), EC-03, EC-25 (admin removal follows deletion), EC-36 / HD-11 (departed rides kept), PRD D-11 (self-deleted email may register again), D-19 (immediate hard delete except what the PRD keeps) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 |
| Git branch | `slice/S13-delete-account` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1 — Select slice
Last P2 slice; every module it touches now exists. Also completes AC-FR15-1's listing/ride part (admin removal uses the same cascade).

## Step 2 — Load context
PRD FR-02, §11.2 (steps 5–6, EC-03), BR-12, BR-16, BR-17, EC-25, EC-36, D-11, D-19, AC-FR02-3, AC-FR15-1; architecture §5.2 Lifecycle coordinator ("delete account"), §7.4 Delete/removal row, §9.4 (what survives deletion).

### Design decisions (AI)
1. **Delete account** is a Lifecycle-coordinator use case (`DELETE /api/students/me`, password re-entered as confirmation). One transaction, each step in its owning module:
   - Rooms: pending requests from the student's listings cancelled + requesters told; listings deleted.
   - Rides: upcoming offers cancelled (riders told); the student's open seats on upcoming rides cancelled and freed (owners told); **departed rides are kept** as history (EC-36).
   - Connections: pending requests cancelled, Connections removed, blocks involving the student removed.
   - Shared Expenses: the student's shares become **"Deleted student"**; expenses they paid are frozen (BR-16).
   - Administration: open reports **about** the student are **closed** (BR-17).
   - Notifications and Profile (incl. photo) deleted; finally the account itself is deleted, so the email may register again (D-11).
2. **Admin removal** now runs the **same** shared steps (EC-25), but keeps the account as `removed` with the email on the removed list (BR-15) and marks reports `actioned`.

## Step 3 — Acceptance criteria
AC-FR02-3 (Connection, pending request, Room Listing and Ride Offer → all gone; Shared Expense shows "Deleted student"); AC-FR15-1 listing/ride part; BR-16; BR-17; D-11.

### Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
AFK build (HD-37/HD-38); this is the largest transaction, so it reuses already-reviewed per-module steps.

## Step 5 — AI implementation
- **server:** coordinator `deleteOwnAccount` (`DELETE /api/students/me`, password confirmation, cookie cleared) and a full shared `removeStudentData` used by both deletion and admin removal; new owning-module steps: Rooms `deleteAllForOwner`, Rides `removeUpcomingForUser`, Expenses `anonymiseUser`, Auth `confirmPassword` / `deleteOwnAccount`, Connections now also deletes blocks; Administration closes reports about the student (BR-17).
- **client:** "Delete account" card on My profile (password confirmation, inline warning); sign-in page shows "Your account was deleted."

## Step 6 — Checks (HD-37: build + smoke only)
Client build OK. `node scripts/smoke.js deleteAccount` (demo Rida, who had a listing, a Connection and a shared expense):
wrong password 400 · delete 200 · sign-in afterwards 401 · listing gone from search · the student who had requested it told "no longer available" · expense kept with **"Deleted student"** · Connection removed. Demo data restored with `npm run seed:demo`.
Admin removal now runs the same steps, completing AC-FR15-1's listing/ride part (to be confirmed by the test phase).
Automated tests (test phase, 23 Nov 2026): `server/tests/delete-account.test.js` — **9/9 pass** (first run 7/9; both were test mistakes, see `tests.md`).
## Step 7 — Human review (batch, HD-38)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "0ea16a9 Merge slice S13"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S13 row set to Accepted; AC-FR15-1 listing/ride part re-checked by `admin.test.js` + `delete-account.test.js`.
