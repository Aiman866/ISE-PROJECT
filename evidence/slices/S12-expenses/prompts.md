# S12 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P1 — 2026-11-23 14:17 — built under the batch instruction (HD-38)
**Prompt (human, verbatim):** "accept both / and now do rest of all slices and all accpeted by me and i will tell u after u did all complete 20 slices and i willl manual test …" (shared with S10–S18; see `../S10-S11-rides/prompts.md` P0–P2 for the speed discussion that led to it).

**AI response (summary, 14:22–14:24):** Shared Expenses module (L3, Connections + Notifications only, no policy call); split maths checked against the PRD ("PKR 3,000 between 3 people gives 1,000 each (AC-FR12-1), and PKR 1,000 gives 334 / 333 / 333, with the payer taking the extra rupee (D-04)"); self-correction: a failed form save showed the error twice → form saves got their own handler; edit lock after payment (409) and payer-only marking checked by smoke run; merged `f053343`.

## P2 — 2026-11-23 14:44 — tests
**Prompt (human, verbatim):** "ok write now for the one left and update.md accoridngly"

**AI response (summary):** `expenses.test.js` — **12/12 pass** on first run.

## P3 — 2026-11-24 19:52 (UTC) — review
"ok done" (batch review, no Revise items) → **Accept** (HD-41). Source: `../../ai-sessions/2026-11-25_S17_final-validation-session.md`.
