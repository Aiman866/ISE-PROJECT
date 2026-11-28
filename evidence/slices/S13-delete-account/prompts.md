# S13 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P1 — 2026-11-23 14:17 — built under the batch instruction (HD-38)
Same human prompt as S10–S18 ("… now do rest of all slices …", see `../S10-S11-rides/prompts.md` P2).

**AI response (summary, 14:25–14:28):** extended the Lifecycle coordinator's existing removal cascade so **self-deletion and admin removal share one implementation** (rooms, rides, expenses now included); Delete account card with password confirmation; smoke run on demo Rida, demo data restored with the seed. Self-correction: removed `null` from Mongoose enum lists ("leaving it there risks validation quirks"). Merged `0ea16a9`.

## P2 — 2026-11-23 14:44 — tests
**Prompt (human, verbatim):** "ok write now for the one left and update.md accoridngly"

**AI response (summary, 14:50):** first run 7/9 — "Not a bug after all. The test helper gives `password` a default value, so passing `undefined` silently sent the *correct* password." Both test mistakes fixed → **9/9 pass**. (Example of the AI checking whether a failure is a product defect or a test defect before changing code.)

## P3 — 2026-11-24 19:52 (UTC) — review
"ok done" → **Accept** (HD-41).
