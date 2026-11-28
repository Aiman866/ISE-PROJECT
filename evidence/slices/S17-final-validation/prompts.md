# S17 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-25_S17_final-validation-session.md` (verbatim, UTC; 24 Nov 19:50 UTC = 25 Nov 00:50 PKT).

## P1 — 19:52 — review result and go for S17 + documents
**Prompt (human, verbatim):** "You test S10–S22 and give Accept or Revise for each slice. / ok done / 2. I fix whatever comes back as Revise. / ok done / 3. S17 final validation … ok / [Docs list] do and name aakash for now we will adjust later / rest do all"

**AI response (summary):** recorded HD-41 (batch Accept) and HD-42 (provisional owner); filled steps 7–9 of eight slice records; plan v16, PRD v1.8 (D-23, D-24); found and fixed architecture.md missing the HD-40 arrows; full suite **324/324**; new `nfrTimings.js` (NFR-02 10/10); 360 px check **found overflow on Rooms/Rides** → fixed and re-checked; four smoke scenarios; demo re-seeded; final report with CCP. Self-corrections: CRLF line endings broke the record-filling script's regex for three files → normalised and re-run; roommate timing for Zara returned 409 — correct per BR-21 → used Mehak.

**What we did with it:** "ok" → merged to `main` (`40fd640`).

## P2 — 20:11–20:12 — clarifications
"Add your Gate 5 sign-off line … wdym?" and "Have 3 first-time students … what dies that mean" → the AI explained Gate 5 is a human decision (the AI cannot approve its own work) and how to run the NFR-01 timing. Both left to the team.

## P3 — 20:15–20:25 — feature ideas (no code)
"can we add feature … isnt it basic / dont code only asking dor suggestion" → the AI disagreed ("It's not basic … the core is verified sign-up, exact Match Scores, contact privacy …"), listed in-scope ideas, and named the PRD exclusions (chat, payments, tracking, study circles, societies). Then asked "where we stand out of 100" → honest rubric estimate ~81 with the mandatory gaps first.

## P4 — 20:28 — close the gaps for real
**Prompt (human, verbatim):** "make 81 to 100 not by hard coding by actually doing all thigns and cover gaps"

**AI response (summary):** exported the real Claude Code transcripts (`server/scripts/exportSessions.js`, secrets redacted) instead of writing prompts from memory; wrote these prompts files from them; updated the Stage 3 design docs for S07–S22, stale PRD references, measured NFR-02 "confirmations", and wrote a demo guide.
