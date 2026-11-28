# S14 + S15 + S16 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P1 — 2026-11-23 14:17 — built under the batch instruction (HD-38)
Same human prompt as S10–S18 (see `../S10-S11-rides/prompts.md` P2).

**AI response (summary, 14:28–14:32):** completion/rating/dispute logic in a separate Rides file (`seat state machine` stays in Rides); **checked the outcome table against the PRD wording before going further** ("The table matches BR-23 exactly"); shared confirmation/rating component for rider and owner. Self-corrections: removed a placeholder `_unused` stub left by an edit ("That's sloppy"); smoke script crash diagnosed (destination not in the option list). Note recorded for S17: smoke runs leave data → seed must clear it. Merged `93a5367`.

## P2 — 2026-11-23 14:40 — where is the admin tab?
**Prompt (human, verbatim):** "│ S16 Disputes │ Admin → Ride … where is this tan"

**AI response (summary):** explained it is on the admin account (Reports | Ride disputes | Email endings), hard refresh if cached, and that the demo queue is empty because the smoke script decides both cases; offered an "open dispute" scenario.

## P3 — 2026-11-23 14:44 — tests
**Prompt (human, verbatim):** "ok write now for the one left and update.md accoridngly"

**AI response (summary, 14:51–14:59):** `ride-completion.test.js` with the fake clock for the exact 48 h / 24 h / 7-day limits; then hardening: a malformed dispute id returned 500 → now 404. The test phase found a **real defect** (admin decision before any settle → 409), fixed with lazy settle on change + regression test T27; **38/38 pass** (commit `dd31a56`).

## P4 — 2026-11-24 19:52 (UTC) — review
"ok done" → **Accept** (HD-41).
