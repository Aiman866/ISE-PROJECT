# S02 — Meaningful AI prompts

## P1 — 2026-11-23 — Start the slice loop (steps 1–4)
**Context provided:** plan.md v05, S01 code, step 2 list in `slice-record.md`.
**Prompt (human):**
> "ok gooooooooooooooooooo" (go-ahead for S02 steps 1–4)

**AI response (summary):** Selected S02, listed the context, wrote 5 acceptance criteria and 15 planned tests (EP on phone format and option values; BVA on semester, name length, budget, cleanliness), chose AFK with reason, recorded Gate 1 PASS. Generated S02 sections of the data model, API contract and wireframes. Flagged a dependency-rule point: Profiles (Level 1) may not import Authentication, so the fixed university is taken from the signed-in session and stored on the profile at creation.

**What we did with it:** human approved the wireframe ("ok") → step 5.

## P2 — 2026-11-23 — Implement (step 5, AFK)
**Prompt (human):** "ok"
**AI response (summary):** Added the option lists and profile limits to central configuration; built `modules/profiles` (model, validation, service, controller, routes, index) mounted behind the central `requireStudent` middleware; options served by the API so the client hard-codes nothing. Client: one `/profile` page (create mode → view with Edit), reusable `ChoiceInputs` (select, radio, chips, availability grid), "My profile" link. 46 new tests; full suite 77/77; Gate 3 greps clean. Three self-corrections (`iterations.md`).

**What we did with it:** awaiting human review (step 7).
