# Slice S21 — Pagination

| Field | Value |
|---|---|
| Slice ID | S21 |
| Requirement(s) | HD-39 (team request); supports FR-03, FR-06, FR-09 result lists and NFR-02 (smaller responses); BR-20–BR-22 unchanged |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 (S21 to be added in the next plan version) |
| Git branch | `slice/S21-pagination` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1 — Select slice
Raised by the team while testing (HD-39): 14+ matches on one page meant long scrolling; lists will grow with more students.

## Step 2 — Load context
FR-03 / FR-06 / FR-09 result lists; BR-21.3 (unscored listings last) and BR-22 (tie-break) — ordering must not change; AGENTS §7 (no scoring outside the engine), §11 (named config values).

### Design decisions (AI)
1. **Server-side** paging for the three searches: rank the **whole** candidate list first (engine unchanged), then slice. Page N therefore continues exactly where page N−1 ended; BR-21.3/BR-22 order is preserved. Profiles for room owners are loaded only for the returned page.
2. One shared helper `server/src/shared/pagination.js#paginate(items, rawPage, size)`: missing → page 1; not a whole number ≥ 1 → 400; beyond the end → last page (handles a list that shrank). Response gains `page: { number, size, total, totalPages }`.
3. `config.pagination.pageSize = 10` (named value).
4. **Client-side** paging for lists that are already loaded in full and personal (Connections ×4 tabs, Bills, Notifications, My seats, past rides, admin Reports open/reviewed, Ride disputes) — no new endpoints needed; `PagedList` wrapper + `usePaged` hook; jumps back to a valid page when an item is removed.
5. One `Pagination` component: Prev / Next, large page numbers with the current page highlighted, "…" gaps, and "Showing **1–10** of **14** students". On phones the Prev/Next words hide (arrows only). Matches keep the page in the URL (`?page=2`), so Back works; any filter or search change returns to page 1.
6. API change: `GET /api/rides` now returns `{ page, rides }` (was `{ rides }`); rooms and matches only gained `page`.

## Step 3 — Acceptance criteria
- AC-S21-1: more than 10 results → 10 per page with page controls; fewer → no controls.
- AC-S21-2: the order across pages equals the full ranked order (no repeats, no gaps).
- AC-S21-3: changing a filter or the search returns to page 1; a bad page is refused, a page past the end shows the last page.
- AC-S21-4: usable at 360 px.

### Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
AFK (small, UI + one shared helper); human reviews in the browser.

## Step 5 — AI implementation
- server: `shared/pagination.js`, `config.pagination`, `matching.service.js#findMatches`, `room.service.js#search`, `ride.service.js#search` (+ route returns the object).
- client: `components/Pagination.jsx` (`Pagination`, `usePaged`, `PagedList`), chevron icons, styles "Pagination (S21)"; pages: Matches, Find room, Find ride, Connections, Bills, Notifications, My rides, admin Reports, Ride disputes; API calls pass `page`.

## Step 6 — Checks
- Client build OK.
- Dev-server check (demo Zara, friends): page 1 = 10 results (scores 86 … 24), page 2 = 5 (12 … 10), total 15, `page=99` → last page, `page=abc` → 400; rooms and rides return page info.
- Automated: `server/tests/pagination.test.js` — 9/9 pass (see `tests.md`). Full regression: `evidence/test-runs/2026-11-23-full-suite-after-S21.md`.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "48d8961 Merge slice S21"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S21 added to the slice table; PRD v1.8 **D-23** (result lists paged, 10 per page).

### Full regression after S21 (`evidence/test-runs/2026-11-23-full-suite-after-S21.md`)
**316 passed, 2 failed, 318 total** (16 suites, 1,412 s). Both failures investigated:
1. `admin.test.js` T03 (removal email fails) — hit the 480 s limit once (an Atlas/network stall); passed on re-run in 5 s. Not a code defect.
2. `matching.api.test.js` T16 (NFR-02) — **expected consequence of S21**: it counted 50 results in one response; the server now returns 10 per page. Test updated to check `page.total = 50` and 10 results; re-run passes, timings 291–1,513 ms (all under 3 s).
AI slip during the re-run: started two suites without `--runInBand`, so they reset the shared test database under each other and many tests failed; re-run correctly in band.
