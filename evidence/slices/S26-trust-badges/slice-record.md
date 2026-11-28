# Slice S26 — Trust badges (wave 2, features #3 + safe parts of #15)

| Field | Value |
|---|---|
| Slice ID | S26 |
| Requirement(s) | FR-02, FR-11, BR-24, BR-25, NFR-03, PRD **D-28**; HD-44 Q2 (keep BR-24) |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| Mode | HITL (privacy) — fast mode, HD-45 |
| plan.md version | v18 |
| Git branch | `slice/S26-trust-badges` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Gate 1 (PASS, 25 Nov)
Context: BR-24 (no-show count only for the rider and an owner reviewing a seat request; no count for owners), BR-25 (average only from 3), AGENTS §4.3 (Profiles may not call Rides → ride data must come from Rides, which may call Profiles and the policy).
| # | Criterion |
|---|---|
| S26-1 | Badges: verified university, member since, BR-25 rating, completed rides. |
| S26-2 | No no-show or dispute data in the badge response (BR-24). |
| S26-3 | Reputation only for students the viewer may see (policy); unknown/malformed id → 404; signed out → 401. |
| S26-4 | Own profile and other students' profiles; 360 px. |

## Build
- Profiles: `memberSince` (registeredAt) in the public and own views.
- Rides: `reputation(user, userId)` → { rating (BR-25 via the existing ratingSummaries), completedRides (seats completed as owner or rider) }; policy check + profile existence; route `GET /api/rides/reputation/:userId`.
- client: `components/TrustBadges.jsx` on the student profile page and own profile; styles section S26. PRD v1.9 **D-28**.

## Checks (fast mode)
- API: self 200, another student 200 (rating {count 0, average null}, completedRides 0 on fresh demo data), malformed id 404, signed out 401.
- **Defect found and fixed during the smoke run:** a well-formed id of a student who does not exist returned 200 with empty badges (the policy only checks blocks) → now also requires the profile to exist → 404.
- Self-correction: first draft of the own-profile call had a placeholder prop (`account(user)`) — caught before building, fixed.
- Browser: badges under Daniyal's header (`test-output/student-profile-badges.jpg`). Automated tests: see "Test phase" below.

## Gate 3 (PASS)
No new dependency arrow (Rides → Profiles, Rides → policy already allowed); BR-24/BR-25 kept; read-only; no library.

## Step 7 — Human review (batch, HD-45)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49), after the wave-2 test phase. |

## Test phase (25 Nov 2026, HD-45 → HD-49)
`wave2.test.js` W26-1 (memberSince; reputation = BR-25 rating + completed rides; no no-show data), W26-2 (unknown/malformed/blocked both ways → 404, signed out 401, own badges 200) — **pass**.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).
