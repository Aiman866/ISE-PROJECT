# S04 — Implementation iterations & correction loops

| # | Date | What the AI produced | Problem found (by whom / which check) | Correction | Outcome | Commit |
|---|---|---|---|---|---|---|
| 1 | 2026-11-23 | Server: roommate category enabled, same-gender pre-filter, roommate details in results; 9 new tests | First run: 125/125 pass | — | Accepted by checks | (S04 commit) |
| 2 | 2026-11-23 | Client edit script (tab, toggle, card details) | Script stopped at its first multi-line match: after the S03 merge git had rewritten the files with Windows (CRLF) line endings (AI, from the script error + `file` check). Nothing was half-written (script exits before saving) | Script normalises line endings before matching; a shell-escaping slip while patching the script was then fixed by a direct file edit | All three files updated; build OK | (S04 commit) |
| 3 | 2026-11-23 | S03 test "roommate category is refused" | Became wrong by design once S04 enabled roommate | Removed that single case, recorded here as an intended behaviour change | 125/125 | (S04 commit) |
