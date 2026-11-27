# S23 — Tests (format of finalprojectrequirement.md §7.4)

Client-only slice (no server code changed). Method: Chrome on the running app; signed-out view via `http://127.0.0.1:4000` (no session cookie on that host), signed-in view via the existing session on `localhost:4000`; width checks with a same-origin iframe (`scrollWidth > clientWidth`).

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| 1 | S23-1 | Functional | Signed out, open `/` | Landing page with "Create account" and "Sign in" | As expected | Pass |
| 2 | S23-1 | Negative / EP | Signed out, open `/nowhere` | Redirect to `/` (landing) | Path `/`, landing shown | Pass |
| 3 | S23-2 | Functional | Signed-in student opens `/` | Own home page, no landing | Went to `/profile` | Pass |
| 4 | S23-3 | Privacy | API calls made by the landing page | Only `GET /api/auth/me` | `["/api/auth/me"]` | Pass |
| 5 | S23-4 | Compatibility | `/`, `/nowhere`, `/login`, `/register` at 360 px | No horizontal scroll | Run 1: `/` scrolled sideways (glow `::before` with negative inset); fixed (`inset: -12% 0`); run 2: none | Fail → fixed → Pass |
| 6 | S23-4 | Compatibility | Same pages at 1366 px | No horizontal scroll | None | Pass |
| 7 | S23-5 | Review | Every claim on the page vs PRD v1.8 | Three universities only; no payments (NG4); contact only after acceptance; reports anonymous | Matches | Pass |
| 8 | S23-6 | Regression | `npm run build` | Build passes | Passes | Pass |

Screenshots: `test-output/landing-1366px.jpg`, `test-output/landing-360px.png`.
