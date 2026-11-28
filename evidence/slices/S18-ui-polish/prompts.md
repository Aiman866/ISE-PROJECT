# S18 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P0 — 2026-11-23 09:38 — where S18 came from (S01 review)
**Prompt (human, verbatim):** "[Image #14] ok best everything working fine and lesgo / u have to work on its ui it should be user attention gathering but we can get it done later aft…" → new slice S18 (plan v05).

## P0b — 2026-11-23 10:16 — design direction (S02 review)
**Prompt (human, verbatim):** "good user can add pic as well rn there no pic … plus colorslook like ai make it well" → HD-28 / HD-29 (professional palette, line icons), so S18 shrank to final polish.

## P1 — 2026-11-23 14:17 — built under the batch instruction (HD-38)
Same human prompt as S10–S18.

**AI response (summary, 14:34–14:35):** "The top bar now has seven entries, so phone width (360 px) is the main risk" → two-row top bar with a sideways-scrolling link row on phones; `npm run seed:demo` now resets demo rides/seats/bills so smoke-test leftovers (e.g. Mehak's no-show) disappear; README demo section updated. Merged `fed5ed8`.

## P2 — 2026-11-24 19:52 (UTC) — review
"ok done" → **Accept** (HD-41). The 360 px check in S17 then found overflow on Rooms/Rides and fixed it (`../S17-final-validation/`).
