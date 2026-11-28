# S21 — Meaningful AI prompts

Source: `../../ai-sessions/2026-11-23_main-session_stage2-to-S22.md` (verbatim, UTC). Written up 25 Nov 2026 from the transcript export.

## P1 — 2026-11-23 15:03 — the request (HD-39)
**Prompt (human, verbatim):** "ok add pagination / what if there will be too many list of ppl / too scrolling donw is bad ui practise"

**AI response (summary):** new slice S21; **design choice:** search results paged **on the server after ranking everyone** ("so the order across pages stays correct"), personal lists paged in the client with one shared control. Did not touch `server/` while the full regression run was reading it.

## P2 — 2026-11-23 15:09 — Revise during build
**Prompt (human, verbatim):** "[Image #23] 14 are showing where is pagination? / second display them some esthetically with some big numbers"

**AI response (summary):** explained the server half was not done yet (the AI had said so at 15:05); **stopped the out-of-date regression run**, built the shared server paging helper, enlarged the pager ("Showing 1–10 of 14"). `pagination.test.js` **9/9**.

## P3 — 2026-11-23 15:13 — serial numbers
**Prompt (human, verbatim):** "good also numbering like sr no 1 2 3 and inside a circel and display asethehically / with pplso we know ppl count …"

**AI response (summary):** one `Serial` badge pinned to each card, numbering continues across pages (page 2 starts at 11).

## P4 — regression
Full run 316/318: one Atlas stall (re-run passes) and the NFR-02 test still expecting 50 results on one page → updated. AI slip: ran two suites without `--runInBand`, which corrupted the shared test DB; re-run correctly. Merged `48d8961`.

## P5 — 2026-11-24 19:52 (UTC) — review
"ok done" → **Accept** (HD-41).
