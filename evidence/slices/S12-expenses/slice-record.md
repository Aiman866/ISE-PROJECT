# Slice S12 — Shared Expenses

| Field | Value |
|---|---|
| Slice ID | S12 |
| Requirement(s) | FR-12, FR-13, BR-10, BR-11 (block keeps expenses), BR-16 (deleted payer — S13), EC-19 … EC-22, PRD D-04 (whole rupees, payer takes the remainder), D-05 (payer's own share counts as paid), D-03 (PKR 1–1,000,000) |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 |
| Git branch | `slice/S12-expenses` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 1 — Select slice
Next P2 slice (G6: split bills, see who owes what). Depends on Connections (participants must be connected).

## Step 2 — Load context
PRD FR-12, FR-13, §11.12–11.13, BR-10, BR-11, BR-16, EC-19…22, AC-FR12-1/2/3, AC-FR13-1/2, D-03/D-04/D-05; architecture §6.8 Shared Expenses (Level 3: Connections + Notifications only; must not call the policy; participants stored as references that can become "Deleted student").

### Design decisions (AI)
1. **Shared Expenses module (L3)** owns `sharedExpenses`: title, total (whole PKR), date, split type, shares `[ { userId, amount, paid, isPayer } ]`, status `open`/`settled`.
2. **Participants** must be connected to the payer (any category) **at save time** (EC-19): checked through a new Connections read (`connectedUserIds`). Blocking later does not remove the expense (BR-11).
3. **Equal split (D-04):** `floor(total / n)` each; the payer's share takes the remainder. **Custom split:** amounts must add up to the total (EC-20).
4. **Payer's share is paid from creation (D-05);** the expense is **settled** when every other share is paid. Only the payer marks shares paid (BR-10, EC-22).
5. **Edit / delete only while no other share is paid (BR-10, EC-21)** — enforced with a conditional update, so a simultaneous "mark paid" wins safely.
6. Names in the UI come from the bulk profile read (the module itself does not read Profiles, as the dependency table requires).

## Step 3 — Acceptance criteria
AC-FR12-1, AC-FR12-2, AC-FR12-3, AC-FR13-1, AC-FR13-2, EC-19 (non-connected participant refused), EC-21/22.

### Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
AFK (HD-37/HD-38).

## Step 5 — AI implementation
- **server:** `modules/expenses/` (model with share references, service, routes); Connections `connectedUserIds`; `config.expenses`; composition-root wiring (L3: Connections + Notifications only).
- **client:** `pages/expenses/` (ExpensesPage with "you owe / owed to you / settled" summary, share list with Mark paid, edit/delete while unlocked; ExpenseForm with connection chips, equal/custom split and a running sum); "Bills" in the top bar.

## Step 6 — Checks (HD-37: build + smoke only)
Client build OK. `node scripts/smoke.js expenses` (demo Kamran pays, Sara participates, Hira not connected):
non-connected participant 400 (EC-19) · custom amounts not adding up 400 with message (EC-20) · equal split PKR 1,001 → payer 501 (paid, D-05) + Sara 500 (D-04) · Sara sees she owes 500 (AC-FR13-1) · edit before payment 200 · mark paid → **settled** (AC-FR13-2) · edit after payment **409** (BR-10) · participant marking her own share 409 (only the payer).
Smoke-script slip fixed: its first "edit after payment" used a 1-letter title, which validation rejected (400) before the lock was reached; corrected and re-run → 409.
Automated tests (test phase, 23 Nov 2026): `server/tests/expenses.test.js` — **12/12 pass** on first run. Details: `tests.md`.
## Step 7 — Human review (batch, HD-38)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "f053343 Merge slice S12"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S12 row set to Accepted.
