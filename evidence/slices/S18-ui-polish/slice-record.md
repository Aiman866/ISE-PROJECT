# Slice S18 — UI polish

| Field | Value |
|---|---|
| Slice ID | S18 |
| Requirement(s) | NFR-05 (usable at 360 px), HD-27/HD-28 UI direction (dark theme, user feedback), demo readiness for S17 |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 |
| Git branch | `slice/S18-ui-polish` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1–3 — Scope and acceptance
With Bills and Rides added the top bar had 6 links + bell + sign-out, which wrapped into several rows on a phone.
- AC-S18-1: at ≤ 760 px the top bar is two rows — brand + bell + sign-out, then the page links in one row that scrolls sideways (no wrapping, no horizontal page scroll).
- AC-S18-2: `npm run seed:demo` gives the same clean demo state every time (rides, seats with outcomes/ratings/disputes, and shared expenses created by demo students are cleared; listings and profiles re-seeded).

### Gate 1 — PASS (23 Nov 2026)

## Step 5 — AI implementation
- `client/src/components/TopBar.jsx`: links from one list (`STUDENT_LINKS`), `nav.topbar-nav` + `div.topbar-actions`; CSS block "Top bar layout (S18)".
- `server/scripts/seedDemo.js`: `clearDemoActivity` (demo accounts only; development only, as before).
- README demo-data step updated (22 students, re-run before a demo).

## Step 6 — Checks
Client build OK. `npm run seed:demo` → "Cleared 9 demo rides / seats / shared expenses" (the leftovers from the S12–S16 smoke runs), Mehak's demo no-show gone.
360 px visual check of every page: **S17** (with the NFR timings).

## Step 7 — Human review (batch, HD-38)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "fed5ed8 Merge slice S18"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S18 row set to Accepted; 360 px check recorded in S17 (`evidence/final-validation/`).
