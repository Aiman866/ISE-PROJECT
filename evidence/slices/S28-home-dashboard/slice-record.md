# Slice S28 — Home dashboard (wave 2, feature #6)

| Field | Value |
|---|---|
| Slice ID | S28 |
| Requirement(s) | FR-02…FR-14 (display only), NFR-01, NFR-04, PRD **D-30** |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | AFK — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S28-home-dashboard` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Decision from the wave-2 review: a server "dashboard" module would need new dependency arrows to six modules (AGENTS §4.3/§12) → the browser composes existing endpoints in parallel; it only displays. Criteria: S28-1 students land on /home after sign-in; S28-2 blocks: stats (requests, notifications, owed to you, you owe), strength, top 3 friend matches, next ride, requests; S28-3 each block hides gracefully if its endpoint fails (e.g. profile incomplete → matches message); S28-4 no profile → "Create my profile"; newly verified students still go straight to /profile (NFR-01); S28-5 360 px.

## Build
- client: `pages/DashboardPage.jsx` (Promise.all of profile, requests, rides/mine, settle-up, matches), route `/home`, "Home" first in the top bar, `homePathFor` → /home for students, VerifyPage → /profile for new students. Styles section S28. PRD v1.9 **D-30**.

## Checks (fast mode)
- Sara (demo): 0 requests, 14 notifications, owed PKR 0, owes PKR 750 (same as Bills), strength 45 %, top 3 friend matches, no upcoming ride — screenshot `test-output/dashboard-1366px.jpg`.
- 360 px: /home, /expenses, /profile no horizontal scroll; 1366 px OK.
- Self-correction: removed a 👋 emoji from the greeting (emoji were rejected in the S05 review, HD-29 line icons).
- Automated tests: see "Test phase" below.

## Gate 3 (PASS)
No server change; no new module or arrow; no business rule in the client. Self-check found the first version compared departure times with the browser clock (a time rule in the UI, AGENTS §13) → now uses the server's `departed` flag.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
Client-only composition of existing endpoints (each already tested); browser checks at 360/1366 px.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
