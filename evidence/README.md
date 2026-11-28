# D4 Workflow Evidence

This folder holds the evidence that our product was built through the AI-native, slice-by-slice workflow (see `../finalprojectrequirement.md` §5). Evidence is recorded **as work happens**, never reconstructed at the end.

## Layout

| Path | What goes here |
|---|---|
| `workflow-evidence-log.md` | **Master log.** One row per slice (and per loop iteration of a slice), linking to everything below. Start here in the demo. |
| `stage2-validate-plan/` | Stage 2 evidence: human decisions on open questions, the AI gap/contradiction review of PRD/architecture/AGENTS/ADRs, and how each gap was resolved. |
| `plan-history/` | Frozen copies of every meaningful `plan.md` version: `plan-v01.md`, `plan-v02.md`, … The live file is `../plan.md`. Git history is the second record. |
| `adr-and-context-changes/` | Log of every change to PRD, architecture.md, AGENTS.md, ADRs or README, with reason and the slice that triggered it. |
| `slices/Sxx-<name>/` | One folder per vertical slice. Copy `slices/_template/`. Holds the slice record (all 9 loop steps + quality gates 1–4), prompts, iterations, tests and the human decision. |
| `slices/Sxx-<name>/test-output/` | Raw test runner output, screenshots, timing measurements. |
| `ai-sessions/` | Exported/quoted AI conversations that are referenced from slice records (named `YYYY-MM-DD_<slice>_<topic>.md`). |
| `final-validation/` | Stage 5 evidence: Gate 5 end-to-end checks, NFR measurements, CCP evaluation metrics. |
| `group-contribution-log.md` | Which member led/did what (slices, AI interactions, decisions, fixes, integration). Filled in by the team. |

## Rules

1. Every slice gets a folder **before** implementation starts (Gate 1 is recorded there).
2. Every `plan.md` change that matters → copy to `plan-history/plan-vNN.md` **and** commit to Git.
3. AI output is never "done" because the AI said so — the slice record must show the team ran the checks and made an Accept / Revise / Reject decision.
4. Revised or rejected AI output is **kept** (it is required demo evidence), not deleted.
5. Slice IDs, plan versions and commit hashes are cross-referenced so any slice can be traced end to end.
