# S03 — Meaningful AI prompts

## P1 — 2026-11-23 — Start the slice loop (steps 1–4)
**Context provided:** plan.md v07, PRD BR-20–BR-22 + Appendix A, architecture §5.2/§6.5/§9.5, ADR-005, S02 code.
**Prompt (human):** "ok" (go-ahead for S03 steps 1–4)

**AI response (summary):** Wrote 8 acceptance criteria and 17 planned tests with PRD Appendix A as test data; HITL mode. Raised two architecture points before coding: (1) the Contact Visibility policy must be created now as a Level-0 component with provider interfaces; (2) BR-22's "registration date" lives in Authentication, which Matching may not import, so the profile keeps a copy (`registeredAt`). Proposed exact arithmetic with a tiny rational helper instead of a new library, and a dev-only demo-data script.

**What we did with it:** human approved the design points and asked for a dark theme (reference screenshot) — see P2.

## P2 — 2026-11-23 — Implement (step 5, HITL)
**Prompt (human):** "in slice 2 profile pic should look like this in designing with some light color so our text will be more visible [reference screenshot] and build s03 now as well"
**AI response (summary):** Switched the design system to a dark theme from the reference (HD-30). Built: `policy/contactVisibility.js` (Level 0, provider registration, bulk filter); Profiles read interface for Matching (`findMatchCandidates` one query, `getProfileForMatching`, public profile + photo through the policy, `registeredAt`); Matching module with a pure engine (`rational.js`, `similarity.js`, `scoring.js`) and BR-20/21/22 exactly; weights in config; `seed:demo` script. Client: Matches page (category tabs, filters, score badges, empty states), match cards, student profile page, shared ProfileHeader. 30 new tests; 117/117; Gate 3 greps clean; smoke test on dev DB matches A.1.

**What we did with it:** awaiting human review (step 7).
