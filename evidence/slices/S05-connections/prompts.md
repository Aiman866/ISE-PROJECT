# S05 — Meaningful AI prompts

## P1 — 2026-11-23 — Start the slice loop (steps 1–4)
**Context provided:** plan.md v09, PRD FR-04/FR-14/BR-03/BR-04/EC-05/06/23/24, architecture §5.2/§6.3/§6.4/§7.4/§7.5/§9.3, ADR-002/003/004, AGENTS §4.3/§8/§9, S03 policy + Profiles.
**Prompt (human):** "best now proceed further"
**AI response (summary):** Closed S04, prepared S05: 7 acceptance criteria, 17 planned tests (incl. concurrency and a rollback test), HITL. Six design decisions flagged: transaction helper; new Notifications module; contact numbers flow through the policy (Connections registers a provider and never reads Profiles — an easy-to-miss rule in AGENTS §4.3); bulk policy-guarded profile read for names; DB-level invariants (partial unique index); D-18 rules.

**What we did with it:** human approved the six design points ("ok").

## P2 — 2026-11-23 — Implement (step 5, HITL)
**Prompt (human):** "ok"
**AI response (summary):** Built `infrastructure/transaction.js`; `modules/notifications` (model, notify-with-session, list, clear-shown-only); `modules/connections` (models with partial unique index, service with conditional transitions in transactions, contact-access provider registered with the policy); policy `contactVisibleIds`; Profiles adds the contact number only when the policy allows and a bulk `GET /api/profiles?ids=`; Auth `isActiveStudent`. Client: Connect panel on profiles, Connections page (3 tabs, WhatsApp link), Notifications page, bell with count (pull, refreshed on navigation). 147/147; smoke test on dev DB; Gate 3 greps clean.

**What we did with it:** awaiting human review (step 7).
