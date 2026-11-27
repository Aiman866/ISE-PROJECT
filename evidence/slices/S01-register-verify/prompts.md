# S01 — Meaningful AI prompts

## P1 — 2026-11-23 — Start the slice loop (steps 1–4)
**Context provided:** plan.md v04, finalprojectrequirement.md (Stage 3/4 text), S01 context list in slice-record.md step 2.
**Prompt (human):**
> "stage 2 is done and now go and do rest of — and ask from me after each small step"

**AI response (summary):** Selected S01 (first P1 slice), listed the exact context to load, wrote 5 acceptance criteria and 19 planned tests (functional, negative, EP on email domains, BVA on attempts/expiry/resend/password), chose HITL with reason, recorded Gate 1 PASS, generated Stage 3 artefacts for S01 (data-model, API contract, wireframes). Added one small rule not in the PRD: re-registering an *unverified* email replaces it, so students are never locked out — flagged for human review.

**What we did with it:** human approved wireframes and the re-register rule ("ok"), go-ahead for step 5.

## P2 — 2026-11-23 — Implement the slice (step 5)
**Context provided:** step 2 list in `slice-record.md`, approved wireframes/API/data model, AGENTS.md rules.
**Prompt (human):**
> "ok — and make a good folder and file architecture and follow good coding practice ok"

**AI response (summary):** Built the project skeleton only as far as S01 needs: `server/` (config, infrastructure, shared, `modules/auth` layered into routes → controller → service → models), `client/` (Vite + React Router: register, verify, sign-in, placeholder landing pages), root run scripts, README setup + code-structure section. Wrote 31 automated tests mapped to T01–T18. Ran tests, a client build, a Gate 3 grep check and a smoke test against the real Atlas dev DB and Gmail. Fixed 6 issues it found itself (see `iterations.md`).

**What we did with it:** awaiting human review (step 7).
