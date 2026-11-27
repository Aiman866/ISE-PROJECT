# Slice S25 — Profile strength + tips (wave 2, feature #7)

| Field | Value |
|---|---|
| Slice ID | S25 |
| Requirement(s) | FR-02, FR-03, BR-21, PRD **D-27** |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | AFK — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S25-profile-strength` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: BR-21 (category fields, missing data), FR-02, AGENTS §13 (rules on the server). Criteria:
| # | Criterion |
|---|---|
| S25-1 | Own profile response has `strength` = { percent, items, tips } computed by Profiles. |
| S25-2 | percent = filled items / 11 (10 matching fields + photo), whole percent, half-up (integer arithmetic). |
| S25-3 | tips list the missing field names per category exactly as BR-21 uses them. |
| S25-4 | Shown only on the student's own profile; other students never see it; matching unchanged. |
| S25-5 | Works at 360 px and 1366 px. |

## Build
- `profiles/profile.service.js`: `profileStrength(doc)` next to the BR-21 field lists; added to the own-profile view only.
- client: `components/ProfileStrength.jsx` (SVG ring + tips + "Improve my profile"), on the profile page above the readiness cards; reused by the dashboard (S28). Styles section S25.
- PRD v1.9 **D-27**.

## Checks (fast mode)
- Zara (demo): 5 of 11 filled (no roommate fields, no photo) → **45 %** (5/11 = 45.45, half-up 45); tips: "Add budget, preferred area, cleanliness, sleep habit and smoking to unlock roommate matches" and the photo tip — screenshot `test-output/profile-strength-1366px.jpg`.
- Client build OK. Automated tests: see "Test phase" below.

## Gate 3 (PASS)
Rule in Profiles (owner of the BR-21 field lists); own view only; no new dependency; no library.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W25-1 (5/11 → 45 %, tips), W25-2 (10/11 → 91 %, no tips, never in another student's view) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
