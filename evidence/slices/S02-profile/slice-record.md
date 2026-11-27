# Slice S02 — Create & edit profile

| Field | Value |
|---|---|
| Slice ID | S02 |
| Requirement(s) | FR-02 (create/edit), BR-02, NFR-03, PRD D-01 (gender), D-02 (required fields), D-03 (option lists, limits), D-12 (no photo) |
| Lead member | Aakash Ijaz (reviewer; team may reassign) |
| Other contributors | — |
| plan.md version at start | v05 |
| plan.md version at end | v07 |
| Git branch | `slice/S02-profile` |
| Status | **Accepted & integrated** (23 Nov 2026, after 3 Revise loops) |

---

## Step 1 — Select slice
Next in plan order (P1). Depends only on S01 (accepted). Matching (S03, S04), connections and every later feature read the profile, so it must exist first. Account deletion (the rest of FR-02) is slice S13.

## Step 2 — Load context
- **PRD:** FR-02, §11.2 (flow; EC-02 save fails), AC-FR02-1, AC-FR02-2, BR-02, NFR-03, BR-14 (why gender is needed), BR-20/BR-21 (which fields each category uses), Appendix D: D-01, D-02, D-03, D-12.
- **architecture.md:** §6.2 (Profiles module, Level 1: depends only on the policy; owns `Profiles`; must not put contact details in ordinary profile reads), §6.12 dependency table.
- **ADRs:** ADR-002 (ownership), ADR-003 (contact details never in ordinary reads).
- **AGENTS.md:** §4, §6, §11 (no magic numbers), §13, §14.
- **Supporting artefacts:** `docs/design/option-lists.md`; `data-model.md`, `api.md`, `wireframes.md` sections **S02** (new).
- **Prior code:** S01 (`server/src/modules/auth`, central middleware, `client/` structure).

**Design note (dependency rule):** Profiles is Level 1 and may **not** import Authentication. The student's fixed university comes from the signed-in session (`req.user`, set by the central middleware at the entry point) and is stored on the profile when it is first created. Nothing in Profiles imports the auth module.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR02-1 | A verified student fills the required fields and saves; later changes availability and saves again → the new availability appears on the profile (and is what matching will use in S03). |
| AC-FR02-2 | University and university email cannot be edited. |
| S02-3 (D-02) | Required to save: name, gender, degree, semester, contact number. Interests, availability, study habit and roommate fields are optional. |
| S02-4 (D-03) | Values outside the option lists or limits are refused with a clear message; nothing is saved (EC-02). |
| S02-5 (NFR-03) | Only the signed-in student can read or change their own profile; the admin and signed-out users cannot. |

Planned checks: `tests.md` (functional, negative, EP on option values and phone format, BVA on semester, name length, budget, cleanliness).

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (own profile: create, view, edit; no photo; no viewing other students — that is S03)
- [x] Linked requirement(s)
- [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**AFK (delegated).** Reason: mostly a form with validation and save, low risk, and the rules are fully fixed by the PRD and option lists. The AI implements and tests on its own; the human reviews the finished screens and test results at step 7.

## Step 5 — AI implementation
Human go-ahead 23 Nov 2026 ("ok", wireframe approved). Mode AFK: implemented and tested without step-by-step check-ins. Prompts: `prompts.md` P1–P2; iterations: `iterations.md` (3).

Built:
- **server:** option lists + profile limits in `config/`; `modules/profiles/` (model, validation, service, controller, routes, index); mounted in `app.js` behind `auth.middleware.requireStudent`.
- **client:** `pages/profile/` (ProfilePage, ProfileForm, ProfileView), `components/ChoiceInputs.jsx`, "My profile" link; student home is now `/profile`.
- **docs:** S02 sections in `data-model.md`, `api.md`, `wireframes.md`.

## Step 6 — Checks
Automated **77/77** (46 new + 31 S01). Client build OK. Dev server smoke test OK. Manual T15 pending (human).

### ✅ Gate 2 — Functional Verification
- [x] AC-FR02-1, AC-FR02-2 pass  - [x] Negative cases (missing fields, fixed fields, bad options, no session, admin)  - [x] EP (phone, options) and BVA (semester, name, budget, cleanliness) pass
Result: **PASS** (T15 manual pending).

### ✅ Gate 3 — Architecture / Constraint Check
- [x] Profiles (Level 1) imports no feature module (grep); university taken from the session set by the central middleware
- [x] Profile model not used outside `modules/profiles` (grep)
- [x] Option lists and limits only in server config; client loads them (grep: no hard-coded lists in `client/src`)
- [x] Own view only; no endpoint returns another student's profile or contact (that comes with the policy in S03/S05)
- [x] No new library
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
All 31 S01 tests still pass; sign-in now lands on `/profile` (create mode for new students).
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Revise** | Aakash Ijaz | Editing an existing profile failed ("University and university email cannot be changed") although nothing fixed was changed — a real defect the automated tests missed. Also asked for a professional, eye-catching UI now. Fix + redesign in `iterations.md` #4–#5; new tests T16, T17. |
| 2 | **Revise** | Aakash Ijaz | Edit now works. Two changes requested: (a) students should be able to add a profile photo — a scope change that reverses PRD D-12 (recorded as HD-28, PRD v1.5, plan v06); (b) the purple/pink gradient + emoji look "looks like AI" — replace with a professional palette (HD-29). Screenshot: `test-output/review2-profile-before-photo-and-palette.png`. Work in `iterations.md` #6–#7; tests T18–T22. |
| 3 | **Revise** (small) | Aakash Ijaz | Photo works. The "Remove photo" text link under the avatar is unnecessary: the camera button alone should change the photo. Screenshot: `test-output/review3-remove-photo-link.png`. `iterations.md` #8. |
| 4 | **Accept** | Aakash Ijaz | Re-tested after loop 3: create, edit, photo upload/replace and the new design all work ("ok so next move next"). |

Unnecessary functionality? The "Remove photo" link was removed at the human's request (loop 3). Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S02-profile` merged into `main` and pushed (see git log "Merge slice S02").

## Step 9 — Context updates
- `plan.md` v06 → **v07**: S02 Accepted & integrated; S03 next.
- PRD v1.5 (D-12 revised, photo), decisions HD-28/HD-29, design docs (data model, API, wireframes) updated during the loops.
- No ADR change; the design system (tokens + icon set) is now the base for every later slice.

## Step 8 — Integration

## Step 9 — Context updates
