# Slice S20 — Matches search + closable notices

| Field | Value |
|---|---|
| Slice ID | S20 (added in plan v13, ordered 7c — before S08) |
| Requirement(s) | FR-03, PRD v1.7 D-22 (name search), HD-36 (✕ on notices) |
| Lead member | Aakash Ijaz (requested) |
| plan.md version at start | v13 |
| plan.md version at end | v15 |
| Git branch | `slice/S20-search-notices` |
| Status | **Accepted & integrated** (23 Nov 2026) |

## Step 1 — Select slice
New slice from the S19 review (screenshot `../S19-manage-connections/test-output/review-matches-notice-and-search-request.png`): "make a cross with that notification so user can cross as well; second make a search bar where user can search". Small; done before S08 while the context is fresh.

## Step 2 — Load context
PRD FR-03, BR-21, D-22 (new); architecture §9.5 (pre-filter before scoring; filters never change scores); S03/S04 matching code; S05–S19 notice usages.

## Step 3 — Acceptance criteria
| # | Criterion |
|---|---|
| S20-1 (D-22) | Typing part of a name (any case) narrows the match results; empty search shows all. |
| S20-2 | Search never changes a score and never reveals students who would not be listed (incomplete, blocked). |
| S20-3 | Special characters are matched literally (no pattern injection); max 60 characters. |
| S20-4 (HD-36) | Every success notice has a ✕ that closes it; a new message shows again. |

### ✅ Gate 1 — PASS (23 Nov 2026)

## Step 4 — Mode
**AFK.** Small, low risk; the filter goes through the same Profiles candidate query.

## Step 5 — AI implementation
- **server:** `config.matching.searchMaxLength`; Matching `parseNameQuery`; Profiles `findMatchCandidates({ nameQuery })` with an escaped, case-insensitive name filter (`escapeRegExp`).
- **client:** `components/Notice.jsx` (closable, resets on a new message) used on every page that showed a success message; Matches search bar (debounced 300 ms, kept in the URL as `?q=`, clear button); empty state mentions the searched name.

## Step 6 — Checks
Automated **196/196** (8 new). Dev smoke test: "hir" → Hira Malik 70; "KHAN" → Bilal Khan 40.

### ✅ Gate 2 — search, case, literal special characters, BVA 60/61, no score change, no hidden students. PASS.
### ✅ Gate 3 — filter applied in the one candidate query before scoring; regex input escaped; no new library. PASS.
### ✅ Gate 4 — all earlier tests pass. PASS.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | "accept both" (S20 + S08). |

## Step 8 — Integration
Merged into `main` (git log "Merge slice S20").

## Step 9 — Context updates
- `plan.md` → **v15**.
