# S10 + S11 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim human prompts, times UTC). Written up on 25 Nov 2026 from that transcript export; nothing here is reconstructed from memory.

## P0 — 2026-11-23 14:14 — the speed question that changed the process
**Prompt (human, verbatim, one expletive masked):** "i got a question why one feature implementing taking too long time / what u doing in pralalele? / like i just added the small search feature and u took 30m … if we do in this speed we cant complete our all slices … dont code only answer to my questions in short way and quickk"

**AI response (summary):** explained the time (7–8 min Atlas test runs ×3, ~40 % evidence paperwork, two shell-quoting mistakes, nothing parallel); recommended running only the slice's tests while building, batching slices for review, and **not** using parallel agents (they would edit the same shared files).

## P1 — 2026-11-23 14:16 — defer tests (HD-37)
**Prompt (human, verbatim):** "ok so leave teset for now, the one who did test done record and for now leave test and we will do test later after completion oka as this is taking too much time ok?"

**AI response (summary):** recorded HD-37; warned that Gate 2 expects testing before acceptance and that this must be presented as a conscious time trade-off with a later test phase; slices marked "built — tests pending".

## P2 — 2026-11-23 14:17 — build the rest, batch review (HD-38)
**Prompt (human, verbatim):** "accept both / and now do rest of all slices and all accpeted by me and i will tell u after u did all complete 20 slices and i willl manual test and then tell u then u will update to .md files accoridnlgy ok / lesgo now"

**AI response (summary):** merged S08 + S20, recorded HD-38 (nothing marked Accepted before the human's review), started S10 + S11 on one branch: Rides module (offers, overlap partial unique index, atomic last-seat update, contact-access provider for the policy), block now cancels upcoming shared seats, Rides screens; client build + `scripts/smoke.js rides`; merged `ab030d5`.

**What we did with it:** accepted the batch approach; later asked for the test phase (P3).

## P3 — 2026-11-23 14:43 / 14:44 — test phase
**Prompts (human, verbatim):** "ok do the automated test that u doing prev, do for the alllslices left / first tell which left in quick way" → "ok write now for the one left and update.md accoridngly"

**AI response (summary):** listed the untested slices, wrote `rides.test.js` — **22/22 pass** on first run.

## P4 — 2026-11-23 14:38 — integration evidence
**Prompt (human, verbatim):** "[Image #22] but why there are those branches still not new ones"

**AI response (summary):** admitted it had pushed only `main`, not the slice branches; pushed `slice/S10-S11-rides` and four others; from then on pushed branches with `main`. (AI process slip caught by the human.)

## P5 — 2026-11-24 19:52 (UTC) — batch review result
**Prompt (human, verbatim):** "You test S10–S22 and give Accept or Revise for each slice. / ok done / 2. I fix whatever comes back as Revise. / ok done" → recorded as **Accept** (HD-41). Source: `../../ai-sessions/2026-11-25_S17_final-validation-session.md`.
