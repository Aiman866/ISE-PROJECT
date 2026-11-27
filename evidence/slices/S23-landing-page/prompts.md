# S23 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-25_S17_final-validation-session.md` (verbatim, UTC).

## P1 — feature list → "build them all", plan first
**Prompts (human, verbatim):** "ok build them all / first make a plan.md that alreayd made update and work accpridn gto my req ok / dont rush to solve what i said dollow everything ok / and dont code make a list to yourslef in first phase …" → "wait / what about landing page is it in plan right?" → "best best / all recomend build all / and yes do all recommended ones"

**AI response (summary):** Gate 1 review of all 15 features before code (`../../stage2-validate-plan/wave2-feature-review-2026-11-25.md`), plan v17, HD-43/HD-44; confirmed the landing page is S23 and needs no decision; then built it as a static page because a public statistics endpoint would be a new public route (AGENTS §6).

## P2 — self-correction during checks
The 360 px check showed horizontal scroll on `/` with no element listed — traced to a decorative pseudo-element (`::before`, negative inset) that the element scan cannot see; fixed and re-checked.
