# Slice S19 — Manage connections: blocked list, unblock, unfriend

| Field | Value |
|---|---|
| Slice ID | S19 (added in plan v12, ordered 7b — before S08) |
| Requirement(s) | FR-04, FR-05, PRD v1.6 D-20 (blocked list, unblock, re-block), D-21 (remove a Connection), NFR-03 |
| Lead member | Aakash Ijaz (requested the feature) |
| Other contributors | — |
| plan.md version at start | v12 |
| plan.md version at end | v13 |
| Git branch | `slice/S19-manage-connections` (branched from `slice/S07-admin`, which awaits review) |
| Status | **Accepted & integrated** (23 Nov 2026) |

---

## Step 1 — Select slice
**New slice from a human request during the S07 review (HD-35):** "make an option of block where the profiles blocked goes there same like Instagram and student can unblock them too and block again, same they can add friend and unfriend them too". It **reverses HD-33** (no unblock). Placed before S08 because it completes the trust/safety core (G3) and touches the same modules as S05/S06.

## Step 2 — Load context
- **PRD v1.6:** D-20, D-21 (new), FR-04, FR-05, BR-04, BR-05, NFR-03.
- **architecture.md:** §5.2 (policy evaluated at read time → unblock/unfriend take effect immediately; Lifecycle coordinator), §6.4 Connections, §6.2 Profiles, §6.12 dependency table.
- **AGENTS.md:** §5.2 ("do not give the coordinator further use cases without approval" → approved in HD-35), §4.3 (Connections must not read Profiles).
- **Prior code:** S05 (Connections), S06 (Blocks, block provider, coordinator), S07 (coordinator structure).

### Design decisions (AI; human review at step 7)
1. **Unblock** is served by the Lifecycle coordinator (the reverse of its block use case): deletes **my** Block record only. Visibility returns immediately (policy at read time). The Connection and the requests cancelled by the block are **not** restored (D-20) — the students connect again if they want.
2. **Blocked list** needs names of people the policy now hides. Connections may not read Profiles, and Profiles may not read Connections, so the **coordinator composes** it: block ids from Connections + a minimal **name/university-only** read from Profiles (no photo, no contact). Only the students *I* blocked are listed.
3. **Remove a Connection** ("unfriend") is a single-module use case in **Connections**, per category. Contact visibility ends immediately unless another Connection remains. No notification (D-21).
4. Block again later works because the Block record is gone after unblocking.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| S19-1 (D-20) | Blocked tab lists the students I blocked (name, university), never contact or photo, never people who blocked me. |
| S19-2 (D-20) | Unblock → both see each other again (profile, matches); the old Connection is not restored; a new request can be sent. |
| S19-3 (D-20) | After unblocking I can block the same student again. |
| S19-4 (D-20) | Only the blocker can undo their block; if both blocked each other they stay hidden until both unblock. |
| S19-5 (D-21) | Remove a Connection in one category → that category is gone, contact hidden immediately if no other Connection, other categories stay; a new request is possible. |
| S19-6 | Invalid cases: unblock someone not blocked, remove a Connection that does not exist, bad category → clear errors; signed-out → 401. |

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope  - [x] Linked requirements (PRD v1.6)  - [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL** (review at step 7). Reason: reverses an earlier human decision and changes who can see contact details.

## Step 5 — AI implementation
Prompts `prompts.md` P1; iterations `iterations.md`.
- **server:** Connections — `unblock`, `listBlockedBy`, `removeConnection` (+ `DELETE /api/connections/with/:userId/:category`); Profiles — `getBasicIdentities` (interface only, no route); coordinator — `unblock`, `blockedList` (`GET /api/students/blocked`, `DELETE /api/students/:userId/block`).
- **client:** Connections page — new **Blocked** tab with inline-confirmed Unblock; **Remove** on each connected category; Remove on connected badges on a profile; block wording now points to Connections → Blocked.

## Step 6 — Checks
Automated **188/188** (8 new). Dev smoke test OK. Manual T08 pending.

### ✅ Gate 2 — Functional Verification
- [x] D-20 (list, unblock, re-block, only-blocker, mutual)  - [x] D-21 (per category, contact follows)  - [x] negative + access
Result: **PASS** (T08 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Connections still never reads Profiles; the blocked list's names are composed by the coordinator (approved use, HD-35)
- [x] `getBasicIdentities` returns name + university only and has no HTTP route
- [x] Visibility changes come only from the policy at read time; no data copied
- [x] No new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All S01–S07 tests pass (180).
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Used block → notice on Matches; "accept both". Asked for a ✕ on notices and a search bar (new slice S20, HD-36; screenshot `test-output/review-matches-notice-and-search-request.png`). |

## Step 8 — Integration
Merged into `main` and pushed (git log "Merge slice S19").

## Step 9 — Context updates
- `plan.md` → **v13**: S19 Accepted; follow-up requests became slice S20.
- PRD v1.6 D-20/D-21 already recorded.
