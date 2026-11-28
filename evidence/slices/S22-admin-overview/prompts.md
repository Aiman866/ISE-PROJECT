# S22 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P1 — 2026-11-23 15:13 — the request
**Prompt (human, verbatim):** "… second admin should know each adn every behavuour going on / like how many friend studey partneers and all the … he should know" (one word masked)

**AI response (summary):** "The admin overview raises an architecture question that I'll need you to decide" — **the AI stopped instead of choosing** (AGENTS.md §12): Administration may not read Connections or Shared Expenses under the approved dependency table.

## P2 — 2026-11-23 15:14 → 15:32 — AI question and human decision (HD-40)
**AI question (verbatim options):**
- How to allow it? "Allow count-only reads (Recommended)" / "Put it in the Lifecycle coordinator" (rejected by the AI's own note: "it's meant only to orchestrate").
- How much should the admin see? "Totals + per-student counts (Recommended)" / "Totals only" / "Everything, incl. who-with-whom" ("exposes private relationships; not recommended").

**Human answer (verbatim):** "Allow count-only reads (Recommended)", "Totals + per-student counts (Recommended)".

**What we did with it:** AGENTS.md §4.3 updated with two count-only arrows (logged in the context-change log); architecture.md updated in S17 when the divergence was found.

## P3 — 15:41–15:51 — implementation and self-corrections
Count functions in a `*.stats.js` file per owning module; Administration only assembles them. Self-corrections: a shell heredoc wrote nothing → files rewritten with the editor tool; **invented Mongoose helper `Report.castObjectId`** replaced with a real ObjectId conversion; client status key `pending` → `unverified`; a stray line in the test that created a 4th student removed. `admin-overview.test.js` **6/6**, touched suites **86/86**. Merged `6c6320d`.

## P4 — 2026-11-24 19:52 (UTC) — review
"ok done" → **Accept** (HD-41).
