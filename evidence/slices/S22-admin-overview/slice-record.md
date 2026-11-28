# Slice S22 — Admin overview (platform activity)

| Field | Value |
|---|---|
| Slice ID | S22 |
| Requirement(s) | HD-40 (team request); extends FR-15 admin role; privacy: BR-25 (rater identity), FR-05 reporter identity, contact details never shown |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 (S21, S22 to be added in the next plan version) |
| Git branch | `slice/S22-admin-overview` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1 — Select slice
Team request while testing (HD-40).

## Step 2 — Context and the architecture question
The overview needs counts from Connections and Shared Expenses; AGENTS §4.3 does not allow Administration to depend on them. **AI stopped and asked** (AGENTS §12). Team approved two count-only arrows (HD-40). Every count is computed by the **owning module** (its own collection) and returned as numbers; Administration only assembles them. No module reads another's collection.

### Design decisions (AI, proposals)
1. `GET /api/admin/overview` — totals: students (by status and university, with profile), connections per category, pending requests per category, blocks, reports per status, room listings (active / filled), rides (upcoming / departed / cancelled), seats (pending / accepted / cancelled / rejected), outcomes (completed / no-show / disputed / not completed), ratings (count, average), open ride disputes, bills (count, open / settled, PKR recorded, PKR outstanding).
2. `GET /api/admin/students?q=&page=` — paged (S21 helper) student table: name, email, university, status, joined, and per-student counts. Search by name or email. Removed accounts included with their status.
3. Each owning module exposes count-only functions (`countsOverview()`, `countsByUser(ids)`), aggregating in one query each (no per-student loops; NFR-02).
4. Not shown: who is connected to whom, who rode with whom, who owes whom, who rated whom, contact numbers.

## Step 3 — Acceptance criteria
- AC-S22-1: the Overview totals match the data (checked against seeded fixtures).
- AC-S22-2: the Students table shows each student's counts, searchable, 10 per page.
- AC-S22-3: students get 403 on both endpoints.
- AC-S22-4: responses contain no contact numbers, no relationship lists, no rater identities.

### Gate 1 — PASS (23 Nov 2026, after HD-40)

## Step 4 — Mode
AFK after the human decision (HD-40); human reviews in the browser.

## Step 5 — AI implementation
- **Count-only functions in each owning module** (separate `*.stats.js` files, merged into the module interface in its `index.js`): `auth.stats.js` (`countStudents`, `listStudentAccounts` — no passwords/codes), `profile.stats.js` (`countProfiles`), `connection.stats.js`, `room.stats.js`, `ride.stats.js`, `expense.stats.js` (`countsOverview`, `countsByUser(ids)` — one aggregation per collection for a whole page, no per-student queries).
- **Administration** `overview.js`: assembles the numbers (`overview()`, `students({ q, page })` using the S21 paginate helper; counts only for the students on the page) + its own Report counts. Routes `GET /api/admin/overview`, `GET /api/admin/students` (behind `requireAdmin`).
- `app.js`: Administration now receives Profiles, Rooms, Rides (already allowed) and Connections, Shared Expenses (HD-40).
- **client:** Admin tabs **Overview** (4 big hero numbers + sections: Students, Connections, Room listings, Rides, Shared bills, Reports) and **Students** (search by name/email, numbered cards with status and per-student counts, paged); Overview is the admin's landing tab.
- AGENTS.md §4.3 updated (logged in the context-change log).

## Step 6 — Checks
- Client build OK. Dev server: overview in 559 ms; `?q=zara` → 1 row with counts; student → 403.
- Automated: `server/tests/admin-overview.test.js` **6/6 pass** (`tests.md`). Regression of the suites touched by the interface change (admin, block-report, connections, delete-account, rides): **86/86 pass**.
- AI slips caught before running: an invented Mongoose helper (`Report.castObjectId`) replaced with `new mongoose.Types.ObjectId`; a stray line in the first test draft that would have created a 4th student; a client status key (`pending` → `unverified`). A shell heredoc for the six stats files failed to parse and wrote nothing; files were then written with the editor tool (project rule).

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (git log "6c6320d Merge slice S22"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S22 added to the slice table; PRD v1.8 **D-24** (admin overview, counts only); AGENTS §4.3 already updated (HD-40).
