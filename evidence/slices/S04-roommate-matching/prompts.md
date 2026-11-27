# S04 — Meaningful AI prompts

## P1 — 2026-11-23 — Start the slice loop (steps 1–4)
**Context provided:** plan.md v08, PRD FR-03/BR-14/AC-FR03-3,5,6/Appendix A.3, S03 matching code.
**Prompt (human):** "accept move to next now"
**AI response (summary):** Closed S03 (merge + plan v08), then prepared S04: 5 acceptance criteria, 8 planned tests with A.3 as data, AFK mode (engine already verified), design notes (same-gender is a pre-filter that never changes scores; refused for non-roommate categories; gender not shown in results).

**What we did with it:** human go-ahead ("ok").

## P2 — 2026-11-23 — Implement (step 5, AFK)
**Prompt (human):** "ok"
**AI response (summary):** Enabled the roommate category in config, added `sameGenderCategories`; Matching parses and validates `sameGender` and passes the searcher's gender as a pre-filter to Profiles' one candidate query; roommate details (no gender/contact) added to results. Client: Roommates tab, toggle switch, roommate detail pills. Seeded A.3 students. 125/125; smoke test reproduces A.3.

**What we did with it:** awaiting human review (step 7).
