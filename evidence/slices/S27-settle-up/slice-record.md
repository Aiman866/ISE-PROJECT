# Slice S27 — Settle-up per person (wave 2, feature #4)

| Field | Value |
|---|---|
| Slice ID | S27 |
| Requirement(s) | FR-13, BR-10, BR-16, NG4, PRD **D-29** |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | AFK — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S27-settle-up` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: FR-13, BR-10 (only the payer marks paid), BR-16 (Deleted student), Shared Expenses may not call the policy (AGENTS §4.3). Criteria: S27-1 per-person net over unpaid shares of open expenses; S27-2 deleted students grouped; S27-3 totals from the server; S27-4 read-only; S27-5 signed out 401.

## Build
- `expenses/expense.service.js`: `settleUp(userId)`; route `GET /api/expenses/settle-up` (declared before `/:id`).
- client: Bills page "Settle up" card (avatar, name, "owes you / you owe", bills, signed amount); the two summary totals now come from the server instead of being summed in the browser. Styles section S27. PRD v1.9 **D-29**.

## Checks (fast mode)
- API: Kamran pays PKR 1,500 split equally with Sara → Kamran {owedToYou 750, Sara net +750, 1 bill}; Sara {youOwe 750, Kamran net −750}; signed out 401.
- Browser: Sara's Bills page (`test-output/bills-settle-up.jpg`).
- **AI slip:** a shell one-liner swallowed the template strings of the new component (empty JSX expressions) — caught by reading the file before building, fixed with the editor (project rule: code via the editor, not shell).
- Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Inside Shared Expenses only; no policy call; no new dependency; no money movement.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W27-1 (net both ways, paid shares drop out, signed out 401), W27-2 (deleted participant grouped as "Deleted student") — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
