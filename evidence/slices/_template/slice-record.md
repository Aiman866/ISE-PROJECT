# Slice Sxx — <name>

| Field | Value |
|---|---|
| Slice ID | Sxx |
| Requirement(s) | FR-xx, BR-xx, NFR-xx |
| Lead member | |
| Other contributors | |
| plan.md version at start | vNN |
| plan.md version at end | vNN |
| Git branch | `slice/Sxx-<name>` |
| Status | Planned / In progress / Accepted / Integrated |

---

## Step 1 — Select slice
Why this slice now (priority, dependencies satisfied):

## Step 2 — Load context
Context given to the agent (only what is relevant):
- PRD sections:
- architecture.md sections:
- ADRs:
- AGENTS.md sections:
- Prior code / supporting artefacts:

## Step 3 — Acceptance criteria & planned checks
| # | Acceptance criterion (PRD ref or refined text) |
|---|---|
| | |

Planned checks (functional / negative / EP / BVA — only where meaningful): see `tests.md`.

### ✅ Gate 1 — Slice Readiness
- [ ] Clear scope  - [ ] Linked requirement(s)  - [ ] Acceptance criteria
Result: PASS / FAIL — notes:

## Step 4 — Mode
HITL / AFK — reason:

## Step 5 — AI implementation
Prompt(s) used: see `prompts.md`.
Iterations: see `iterations.md`.

## Step 6 — Checks
Summary of results (details in `tests.md`, raw output in `test-output/`):

### ✅ Gate 2 — Functional Verification
- [ ] Core behaviour works  - [ ] Negative cases handled  - [ ] EP/BVA cases pass (where applicable)
Result: PASS / FAIL — notes:

### ✅ Gate 3 — Architecture / Constraint Check
Checked against AGENTS.md §13 self-check, dependency table, ADRs.
- [ ] No module boundary / dependency violation  - [ ] No unapproved library/tech  - [ ] No open item silently resolved
Result: PASS / FAIL — notes:

### ✅ Gate 4 — Regression / Integration Check
- [ ] Previously accepted slices' tests still pass  - [ ] Integrates with existing UI/API
Result: PASS / FAIL — notes:

## Step 7 — Human review
| Loop | Decision (Accept / Revise / Reject) | Reviewer | Reason |
|---|---|---|---|
| 1 | | | |

Unnecessary functionality removed? Architecture respected?

## Step 8 — Integration
Merge commit / PR:
Integration notes:

## Step 9 — Context updates
- plan.md: vNN → vNN (what changed)
- ADR / architecture / AGENTS / PRD / README changes (also logged in `../../adr-and-context-changes/`):
