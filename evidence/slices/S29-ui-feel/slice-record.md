# Slice S29 — UI feel: toasts, skeleton loaders, transitions (wave 2, feature #5)

| Field | Value |
|---|---|
| Slice ID | S29 |
| Requirement(s) | NFR-04 (usable on phone + laptop); no behaviour change, so no PRD entry |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (the team reviews the look) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S29-ui-feel` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Criteria: S29-1 success messages appear as a toast at the bottom, close with ✕ or by themselves after 6 s, errors stay inline; S29-2 skeleton placeholders instead of "Loading…" text on the main pages; S29-3 pages fade in on route change; S29-4 buttons press down slightly; S29-5 all motion off under prefers-reduced-motion; no new library.

## Build
- `components/Notice.jsx` → toast via a React portal with auto-close (all 17 existing notices become toasts with one change; every use was checked to be a short success message).
- `components/Loading.jsx` skeleton (page or inline) replacing "Loading…" in 10 files (script, imports added).
- `App.jsx`: route wrapper keyed by path with a fade-in class.
- Styles section S29 (toast, skeleton shimmer, route fade, button press), all inside `prefers-reduced-motion: no-preference`.

## Checks (fast mode)
- Client build OK. Browser: saving Sara's profile shows the "Profile saved." toast (`test-output/toast-profile-saved.jpg`).
- AI slip: a shell one-liner for the import edits failed on escaping and changed nothing; redone as a script file.

## Gate 3 (PASS)
Client only; no rule moved; no library; accessibility: role=status/aria-live on toasts, reduced motion respected.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
Client-only; browser checks. Note: the route fade-in was later found (in S23 loop 3) to break `position: fixed` children and was fixed (`animation-fill-mode: backwards`).
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
